import JSZip from 'jszip';
import { ZIP_PART_MAX_BYTES, resolveZipPartBudgetBytes, estimateZipPartCount, formatZipPartName } from './part-policy.js';
import { sanitizeZipFileName } from '../filename.js';
import { crc32, createStoreZipWriter } from './store-zip-writer.js';
import { createGenerateConfig, normalizeZipData } from './zip-builder.js';

function createPageEntry(data, compressionLevel) {
	var level = Number(compressionLevel) || 0;
	var normalized = normalizeZipData(data);
	if (normalized === null) return null;
	if (!level) {
		var bytes = null;
		if (typeof normalized === 'string') bytes = encodeText(normalized);
		else if (normalized instanceof Uint8Array) bytes = normalized;
		else if (ArrayBuffer.isView(normalized)) bytes = new Uint8Array(normalized.buffer, normalized.byteOffset, normalized.byteLength);
		else return null;
		var crc = crc32(bytes);
		var blob = new Blob([bytes], { type: 'application/octet-stream' });
		return { zipEntry: true, mode: 'store', blob: blob, size: bytes.byteLength, crc32: crc };
	}
	if (typeof normalized === 'string') {
		var encoded = encodeText(normalized);
		return { zipEntry: true, mode: 'deflate', data: encoded, size: encoded.byteLength };
	}
	if (normalized instanceof Uint8Array) {
		return { zipEntry: true, mode: 'deflate', data: normalized, size: normalized.byteLength };
	}
	if (ArrayBuffer.isView(normalized)) {
		var view = new Uint8Array(normalized.buffer, normalized.byteOffset, normalized.byteLength);
		return { zipEntry: true, mode: 'deflate', data: view, size: view.byteLength };
	}
	if (typeof normalized.size === 'number') {
		return { zipEntry: true, mode: 'deflate', data: normalized, size: normalized.size };
	}
	return null;
}

function encodeText(str) {
	if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
	var out = [];
	for (var i = 0; i < str.length; i++) {
		var code = str.charCodeAt(i);
		if (code < 0x80) out.push(code);
		else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
		else out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
	}
	return new Uint8Array(out);
}

function isPageEntry(value) {
	if (!value) return false;
	if (value.zipEntry === true) {
		if (value.mode === 'store') {
			return !!value.blob && typeof value.size === 'number' && typeof value.crc32 === 'number';
		}
		if (value.mode === 'deflate') {
			return value.data != null && typeof value.size === 'number';
		}
		return false;
	}
	return normalizeZipData(value) !== null;
}

function makeUniqueEntryName(name, usedLower) {
	var base = name || 'file';
	var candidate = base;
	var counter = 1;
	while (usedLower.has(candidate.toLowerCase())) {
		counter++;
		var dot = base.lastIndexOf('.');
		if (dot > 0) candidate = base.slice(0, dot) + ' (' + counter + ')' + base.slice(dot);
		else candidate = base + ' (' + counter + ')';
	}
	usedLower.add(candidate.toLowerCase());
	return candidate;
}

function cloneSeenMap(seen) {
	var copy = new Map();
	seen.forEach(function (value, key) {
		copy.set(key, { count: value.count });
	});
	return copy;
}

function createZipPartCollector(options) {
	options = options || {};
	var budgetBytes = Math.max(1, Math.floor(Number(options.budgetBytes) || ZIP_PART_MAX_BYTES));
	var compressionLevel = Math.max(0, Math.min(9, Math.floor(Number(options.compressionLevel) || 0)));
	var dirName = options.dirName || '';
	var getImageMeta = options.getImageMeta || function (index) { return { base: 'image-' + (index + 1), prefix: '' }; };
	var onNameAllocated = options.onNameAllocated || function () {};
	var onPart = options.onPart || function () {};
	var onRelease = options.onRelease || function () {};
	var onProgress = options.onProgress || null;
	var onError = options.onError || function () {};
	var generateConfig = createGenerateConfig({ 'compression-level': compressionLevel }, 'blob');
	var pending = new Map();
	var pendingBytes = 0;
	var skipped = new Set();
	var lateEntries = new Map();
	var live = new Set();
	var seen = new Map();
	var usedNames = new Set();
	var nextIndex = 0;
	var partNumber = 1;
	var partsClosed = 0;
	var current = null;
	var saveChain = Promise.resolve();
	var chainError = null;
	var finalized = false;
	var finalizedPromise = null;

	function allocateName(index, seenMap) {
		var meta = getImageMeta(index) || {};
		var base = meta.base || ('image-' + (index + 1));
		if (meta.prefix) return meta.prefix + base;
		var key = base.toLowerCase();
		var entry = seenMap.get(key);
		if (!entry) {
			seenMap.set(key, { count: 1 });
			return base;
		}
		entry.count++;
		var dot = base.lastIndexOf('.');
		return dot > 0 ? base.slice(0, dot) + ' (' + entry.count + ')' + base.slice(dot) : base + ' (' + entry.count + ')';
	}

	function resolveEntryName(index, seenMap, usedLower, notify) {
		var raw = allocateName(index, seenMap);
		if (notify) onNameAllocated(index, raw);
		var sanitized = sanitizeZipFileName(raw);
		if (!sanitized) sanitized = 'image-' + (index + 1);
		return makeUniqueEntryName(sanitized, usedLower);
	}

	function createPartState() {
		return { entries: [], bytes: 0 };
	}

	function appendToPart(part, index, name, entry) {
		part.entries.push({ index: index, name: name, entry: entry });
		part.bytes += entry.size;
	}

	function buildPartBlob(part) {
		var sorted = part.entries.slice().sort(function (a, b) { return a.index - b.index; });
		if (!compressionLevel) {
			var writer = createStoreZipWriter({});
			if (dirName) writer.addDirectory(dirName + '/');
			for (var i = 0; i < sorted.length; i++) {
				var item = sorted[i];
				writer.addEntry(dirName ? dirName + '/' + item.name : item.name, item.entry.blob, item.entry.size, item.entry.crc32);
			}
			var blob = writer.close();
			writer.dispose();
			return Promise.resolve(blob);
		}
		var zip = new JSZip();
		if (dirName) zip.folder(dirName);
		for (var j = 0; j < sorted.length; j++) {
			var defItem = sorted[j];
			zip.file(dirName ? dirName + '/' + defItem.name : defItem.name, defItem.entry.data);
		}
		return zip.generateAsync(generateConfig, onProgress).then(function (generated) {
			return generated;
		});
	}

	function closeCurrentPart(isFinal) {
		var part = current;
		current = null;
		if (!part) return;
		var thisPartNumber = partNumber;
		partNumber++;
		partsClosed++;
		var indices = part.entries.slice().sort(function (a, b) { return a.index - b.index; }).map(function (item) { return item.index; });
		var entryCount = part.entries.length;
		var bytes = part.bytes;
		var blobPromise;
		try {
			blobPromise = buildPartBlob(part);
		}
		catch (error) {
			blobPromise = Promise.reject(error);
		}
		blobPromise.catch(function () {});
		part.entries = null;
		var savedPart = {
			partNumber: thisPartNumber,
			multi: thisPartNumber > 1 || !isFinal,
			isFinal: !!isFinal,
			entryCount: entryCount,
			bytes: bytes,
			indices: indices,
			blob: null
		};
		saveChain = saveChain.then(function () {
			if (chainError) return null;
			return blobPromise.then(function (blob) {
				savedPart.blob = blob;
				return Promise.resolve(onPart(savedPart));
			}).then(function () {
				savedPart.blob = null;
				onRelease(indices);
			});
		}).catch(function (error) {
			if (!chainError) chainError = error;
			onError(error);
		});
	}

	function pump() {
		while (true) {
			if (pending.has(nextIndex)) {
				var entry = pending.get(nextIndex);
				if (current && current.bytes > 0 && current.bytes + entry.size > budgetBytes) {
					closeCurrentPart(false);
				}
				if (!current) current = createPartState();
				var name = resolveEntryName(nextIndex, seen, usedNames, true);
				appendToPart(current, nextIndex, name, entry);
				pending.delete(nextIndex);
				pendingBytes -= entry.size;
				nextIndex++;
				continue;
			}
			if (skipped.has(nextIndex)) {
				nextIndex++;
				continue;
			}
			break;
		}
	}

	function skip(index) {
		if (finalized) return false;
		index = Math.floor(Number(index));
		if (!isFinite(index) || index < 0) return false;
		if (index < nextIndex || pending.has(index) || skipped.has(index) || live.has(index) || lateEntries.has(index)) return false;
		skipped.add(index);
		pump();
		return true;
	}

	function add(index, rawEntry) {
		if (finalized) return false;
		index = Math.floor(Number(index));
		if (!isFinite(index) || index < 0) return false;
		if (live.has(index) || lateEntries.has(index)) return false;
		var entry = rawEntry;
		if (!entry || entry.zipEntry !== true) entry = createPageEntry(rawEntry, compressionLevel);
		if (!entry) return false;
		if (index < nextIndex) {
			if (!skipped.has(index)) return false;
			if (partsClosed === 0) {
				if (!current) current = createPartState();
				var lateName = resolveEntryName(index, seen, usedNames, true);
				appendToPart(current, index, lateName, entry);
			}
			else {
				lateEntries.set(index, { entry: entry });
			}
			live.add(index);
			return true;
		}
		if (skipped.has(index)) skipped.delete(index);
		if (pending.has(index)) return false;
		pending.set(index, entry);
		pendingBytes += entry.size;
		live.add(index);
		pump();
		return true;
	}

	function resume() {
		if (!finalized && !finalizedPromise) return true;
		finalized = false;
		finalizedPromise = null;
		return true;
	}

	function finalize() {
		if (finalizedPromise) return finalizedPromise;
		finalized = true;
		var batch = [];
		var indices = Array.from(pending.keys()).sort(function (a, b) { return a - b; });
		for (var i = 0; i < indices.length; i++) {
			var index = indices[i];
			var entry = pending.get(index);
			pending.delete(index);
			pendingBytes -= entry.size;
			batch.push({ index: index, entry: entry });
		}
		var lateIndices = Array.from(lateEntries.keys()).sort(function (a, b) { return a - b; });
		for (var j = 0; j < lateIndices.length; j++) {
			var lateIndex = lateIndices[j];
			var lateItem = lateEntries.get(lateIndex);
			lateEntries.delete(lateIndex);
			batch.push({ index: lateIndex, entry: lateItem.entry });
		}
		batch.sort(function (a, b) { return a.index - b.index; });
		for (var k = 0; k < batch.length; k++) {
			var item = batch[k];
			if (current && current.bytes > 0 && current.bytes + item.entry.size > budgetBytes) {
				closeCurrentPart(false);
			}
			if (!current) current = createPartState();
			var name = resolveEntryName(item.index, seen, usedNames, true);
			appendToPart(current, item.index, name, item.entry);
		}
		if (current && current.entries.length > 0) {
			closeCurrentPart(true);
		}
		else if (partsClosed === 0) {
			var emptyPart = createPartState();
			current = emptyPart;
			closeCurrentPart(true);
		}
		else {
			current = null;
		}
		finalizedPromise = saveChain.then(function () {
			if (chainError) throw chainError;
			return { saved: partsClosed > 0, parts: partsClosed };
		});
		return finalizedPromise;
	}

	function snapshot() {
		var seenCopy = cloneSeenMap(seen);
		var usedCopy = new Set(usedNames);
		var items = [];
		if (current) {
			for (var i = 0; i < current.entries.length; i++) {
				var item = current.entries[i];
				items.push({ index: item.index, name: item.name, entry: item.entry });
			}
		}
		var indices = Array.from(pending.keys()).sort(function (a, b) { return a - b; });
		for (var j = 0; j < indices.length; j++) {
			var index = indices[j];
			items.push({ index: index, name: resolveEntryName(index, seenCopy, usedCopy, false), entry: pending.get(index) });
		}
		var lateIndices = Array.from(lateEntries.keys()).sort(function (a, b) { return a - b; });
		for (var m = 0; m < lateIndices.length; m++) {
			var lateIndex = lateIndices[m];
			items.push({ index: lateIndex, name: resolveEntryName(lateIndex, seenCopy, usedCopy, false), entry: lateEntries.get(lateIndex).entry });
		}
		items.sort(function (a, b) { return a.index - b.index; });
		if (items.length === 0) return Promise.resolve(null);
		var totalBytes = items.reduce(function (sum, item) { return sum + item.entry.size; }, 0);
		var snapshotPartNumber = partNumber;
		var snapshotMulti = partsClosed > 0 || snapshotPartNumber > 1;
		var blobPromise;
		try {
			if (!compressionLevel) {
				var writer = createStoreZipWriter({});
				if (dirName) writer.addDirectory(dirName + '/');
				for (var k = 0; k < items.length; k++) {
					var storeEntry = items[k].entry;
					writer.addEntry(dirName ? dirName + '/' + items[k].name : items[k].name, storeEntry.blob, storeEntry.size, storeEntry.crc32);
				}
				blobPromise = Promise.resolve(writer.close());
			}
			else {
				var zip = new JSZip();
				if (dirName) zip.folder(dirName);
				for (var n = 0; n < items.length; n++) {
					zip.file(dirName ? dirName + '/' + items[n].name : items[n].name, items[n].entry.data);
				}
				blobPromise = zip.generateAsync(generateConfig);
			}
		}
		catch (error) {
			return Promise.reject(error);
		}
		return blobPromise.then(function (blob) {
			return {
				blob: blob,
				partNumber: snapshotPartNumber,
				multi: snapshotMulti,
				entryCount: items.length,
				bytes: totalBytes
			};
		});
	}

	function dispose() {
		pending.clear();
		pendingBytes = 0;
		skipped.clear();
		lateEntries.clear();
		live.clear();
		current = null;
		seen.clear();
		usedNames.clear();
	}

	return {
		compressionLevel: compressionLevel,
		add: add,
		skip: skip,
		resume: resume,
		finalize: finalize,
		snapshot: snapshot,
		dispose: dispose,
		has: function (index) { return live.has(index); },
		getPartsClosed: function () { return partsClosed; },
		getPartNumber: function () { return partNumber; },
		getPendingCount: function () { return pending.size; },
		getPendingBytes: function () { return pendingBytes; },
		getNextIndex: function () { return nextIndex; }
	};
}

export {
	ZIP_PART_MAX_BYTES,
	resolveZipPartBudgetBytes,
	estimateZipPartCount,
	formatZipPartName,
	createPageEntry,
	isPageEntry,
	createZipPartCollector
};
