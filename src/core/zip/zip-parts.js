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
		if (!compressionLevel) return { writer: createStoreZipWriter({}), entries: [], bytes: 0, dirAdded: false };
		return { zip: new JSZip(), entries: [], bytes: 0, dirAdded: false };
	}

	function ensureDirEntry(part) {
		if (part.dirAdded || !dirName) return;
		if (!compressionLevel) part.writer.addDirectory(dirName + '/');
		else part.zip.folder(dirName);
		part.dirAdded = true;
	}

	function appendToPart(part, index, name, entry) {
		var fullName = dirName ? dirName + '/' + name : name;
		ensureDirEntry(part);
		if (!compressionLevel) part.writer.addEntry(fullName, entry.blob, entry.size, entry.crc32);
		else part.zip.file(fullName, entry.data);
		part.entries.push({ index: index, name: name, entry: entry });
		part.bytes += entry.size;
	}

	function buildPartBlob(part) {
		if (!compressionLevel) {
			var blob = part.writer.close();
			part.writer.dispose();
			return Promise.resolve(blob);
		}
		var zip = part.zip;
		return zip.generateAsync(generateConfig, onProgress).then(function (blob) {
			part.zip = null;
			return blob;
		});
	}

	function closeCurrentPart(isFinal) {
		var part = current;
		current = null;
		if (!part) return;
		var thisPartNumber = partNumber;
		partNumber++;
		partsClosed++;
		var indices = part.entries.map(function (item) { return item.index; });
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
		while (pending.has(nextIndex)) {
			var entry = pending.get(nextIndex);
			if (current && current.bytes > 0 && current.bytes + entry.size > budgetBytes) {
				closeCurrentPart(false);
			}
			if (!current) current = createPartState();
			var name = resolveEntryName(nextIndex, seen, usedNames, true);
			appendToPart(current, nextIndex, name, entry);
			pending.delete(nextIndex);
			nextIndex++;
		}
	}

	function add(index, rawEntry) {
		if (finalized) return false;
		if (index < nextIndex || pending.has(index)) return false;
		var entry = rawEntry;
		if (!entry || entry.zipEntry !== true) entry = createPageEntry(rawEntry, compressionLevel);
		if (!entry) return false;
		pending.set(index, entry);
		pump();
		return true;
	}

	function finalize() {
		if (finalizedPromise) return finalizedPromise;
		finalized = true;
		var indices = Array.from(pending.keys()).sort(function (a, b) { return a - b; });
		for (var i = 0; i < indices.length; i++) {
			var index = indices[i];
			var entry = pending.get(index);
			pending.delete(index);
			if (current && current.bytes > 0 && current.bytes + entry.size > budgetBytes) {
				closeCurrentPart(false);
			}
			if (!current) current = createPartState();
			var name = resolveEntryName(index, seen, usedNames, true);
			appendToPart(current, index, name, entry);
		}
		if (current && current.entries.length > 0) {
			closeCurrentPart(true);
		}
		else if (partsClosed === 0) {
			var emptyPart = createPartState();
			ensureDirEntry(emptyPart);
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
		if (current) {
			if (current.writer) {
				try { current.writer.dispose(); } catch (e) {}
			}
			current = null;
		}
		seen.clear();
		usedNames.clear();
	}

	return {
		compressionLevel: compressionLevel,
		add: add,
		finalize: finalize,
		snapshot: snapshot,
		dispose: dispose,
		getPartsClosed: function () { return partsClosed; },
		getPartNumber: function () { return partNumber; },
		getPendingCount: function () { return pending.size; }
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
