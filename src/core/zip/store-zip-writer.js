var CRC32_TABLE = buildCrc32Tables();

var LOCAL_HEADER_SIGNATURE = 0x04034b50;
var CENTRAL_HEADER_SIGNATURE = 0x02014b50;
var EOCD_SIGNATURE = 0x06054b50;
var UTF8_FLAG = 0x0800;
var VERSION_NEEDED = 20;
var VERSION_MADE_BY = 0x0014;
var MAX_UINT32 = 0xffffffff;
var MAX_UINT16 = 0xffff;

function buildCrc32Tables() {
	var t0 = new Uint32Array(256);
	for (var i = 0; i < 256; i++) {
		var c = i;
		for (var k = 0; k < 8; k++) {
			c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
		}
		t0[i] = c >>> 0;
	}
	var t1 = new Uint32Array(256);
	var t2 = new Uint32Array(256);
	var t3 = new Uint32Array(256);
	for (var j = 0; j < 256; j++) {
		t1[j] = ((t0[j] >>> 8) ^ t0[t0[j] & 0xff]) >>> 0;
		t2[j] = ((t1[j] >>> 8) ^ t0[t1[j] & 0xff]) >>> 0;
		t3[j] = ((t2[j] >>> 8) ^ t0[t2[j] & 0xff]) >>> 0;
	}
	return { t0: t0, t1: t1, t2: t2, t3: t3 };
}

function crc32(bytes, seed) {
	var t0 = CRC32_TABLE.t0;
	var t1 = CRC32_TABLE.t1;
	var t2 = CRC32_TABLE.t2;
	var t3 = CRC32_TABLE.t3;
	var crc = ((seed === undefined ? 0 : seed) ^ 0xffffffff) >>> 0;
	var i = 0;
	var len = bytes.length;
	while (i + 4 <= len) {
		var one = (bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)) ^ crc;
		crc = (t3[one & 0xff] ^ t2[(one >>> 8) & 0xff] ^ t1[(one >>> 16) & 0xff] ^ t0[(one >>> 24) & 0xff]) >>> 0;
		i += 4;
	}
	while (i < len) {
		crc = ((crc >>> 8) ^ t0[(crc ^ bytes[i]) & 0xff]) >>> 0;
		i++;
	}
	return (crc ^ 0xffffffff) >>> 0;
}

var sharedTextEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
var sharedTextDecoder = null;

function encodeUtf8(str) {
	str = String(str == null ? '' : str);
	if (sharedTextEncoder) return sharedTextEncoder.encode(str);
	var out = [];
	for (var i = 0; i < str.length; i++) {
		var code = str.charCodeAt(i);
		if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
			var next = str.charCodeAt(i + 1);
			if (next >= 0xdc00 && next <= 0xdfff) {
				code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
				i++;
			}
		}
		if (code < 0x80) out.push(code);
		else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
		else if (code < 0x10000) out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
		else out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
	}
	return new Uint8Array(out);
}

function writeUint16(bytes, offset, value) {
	bytes[offset] = value & 0xff;
	bytes[offset + 1] = (value >>> 8) & 0xff;
}

function writeUint32(bytes, offset, value) {
	bytes[offset] = value & 0xff;
	bytes[offset + 1] = (value >>> 8) & 0xff;
	bytes[offset + 2] = (value >>> 16) & 0xff;
	bytes[offset + 3] = (value >>> 24) & 0xff;
}

function getDosDateTime(date) {
	date = date instanceof Date ? date : new Date();
	var year = date.getFullYear();
	if (year < 1980) year = 1980;
	var dosTime = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | (Math.floor(date.getSeconds() / 2) & 0x1f);
	var dosDate = (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
	return { dosTime: dosTime, dosDate: dosDate };
}

function createStoreZipWriter(options) {
	options = options || {};
	var now = typeof options.now === 'function' ? options.now : function () { return new Date(); };
	var parts = [];
	var entries = [];
	var names = new Set();
	var offset = 0;
	var dataBytes = 0;
	var closed = false;
	var blob = null;
	var commentBytes = null;

	function pushEntry(name, isDirectory, size, crc, dataBlob) {
		if (closed) throw new Error('Zip writer is already closed');
		if (typeof name !== 'string' || !name) throw new Error('Zip entry name must be a non-empty string');
		if (names.has(name)) throw new Error('Duplicate zip entry name: ' + name);
		if (!isDirectory) {
			if (!Number.isFinite(size) || size < 0 || size > MAX_UINT32) throw new Error('Zip entry is too large: ' + name);
			if (!Number.isFinite(crc)) throw new Error('Zip entry CRC is invalid: ' + name);
		}
		var nameBytes = encodeUtf8(name);
		if (nameBytes.length > MAX_UINT16) throw new Error('Zip entry name is too long: ' + name);
		var entrySize = isDirectory ? 0 : size;
		var headerLength = 30 + nameBytes.length;
		if (offset + headerLength + entrySize > MAX_UINT32) throw new Error('Zip archive is too large (ZIP64 is not supported)');
		var dt = getDosDateTime(now());
		var header = new Uint8Array(headerLength);
		writeUint32(header, 0, LOCAL_HEADER_SIGNATURE);
		writeUint16(header, 4, VERSION_NEEDED);
		writeUint16(header, 6, UTF8_FLAG);
		writeUint16(header, 8, 0);
		writeUint16(header, 10, dt.dosTime);
		writeUint16(header, 12, dt.dosDate);
		writeUint32(header, 14, isDirectory ? 0 : crc);
		writeUint32(header, 18, entrySize);
		writeUint32(header, 22, entrySize);
		writeUint16(header, 26, nameBytes.length);
		writeUint16(header, 28, 0);
		header.set(nameBytes, 30);
		parts.push(header);
		if (dataBlob) parts.push(dataBlob);
		names.add(name);
		entries.push({
			nameBytes: nameBytes,
			crc: isDirectory ? 0 : crc,
			size: entrySize,
			offset: offset,
			dosTime: dt.dosTime,
			dosDate: dt.dosDate,
			isDirectory: isDirectory
		});
		offset += headerLength + entrySize;
		dataBytes += entrySize;
	}

	function addEntry(name, data, size, crc) {
		var dataBlob = null;
		if (data instanceof Blob) {
			dataBlob = data;
		}
		else if (data && typeof data.byteLength === 'number') {
			dataBlob = data;
		}
		if (size > 0 && !dataBlob) throw new Error('Zip entry data is missing: ' + name);
		pushEntry(name, false, size, crc, dataBlob);
	}

	function addDirectory(name) {
		var dirName = name.charAt(name.length - 1) === '/' ? name : name + '/';
		pushEntry(dirName, true, 0, 0, null);
	}

	function setComment(comment) {
		if (closed) throw new Error('Zip writer is already closed');
		var bytes = encodeUtf8(comment == null ? '' : String(comment));
		if (bytes.length > MAX_UINT16) throw new Error('Zip comment is too long');
		commentBytes = bytes.length ? bytes : null;
		return bytes.length;
	}

	function close() {
		if (closed) return blob;
		closed = true;
		var centralParts = [];
		var centralSize = 0;
		for (var i = 0; i < entries.length; i++) {
			var entry = entries[i];
			var record = new Uint8Array(46 + entry.nameBytes.length);
			writeUint32(record, 0, CENTRAL_HEADER_SIGNATURE);
			writeUint16(record, 4, VERSION_MADE_BY);
			writeUint16(record, 6, VERSION_NEEDED);
			writeUint16(record, 8, UTF8_FLAG);
			writeUint16(record, 10, 0);
			writeUint16(record, 12, entry.dosTime);
			writeUint16(record, 14, entry.dosDate);
			writeUint32(record, 16, entry.crc);
			writeUint32(record, 20, entry.size);
			writeUint32(record, 24, entry.size);
			writeUint16(record, 28, entry.nameBytes.length);
			writeUint16(record, 30, 0);
			writeUint16(record, 32, 0);
			writeUint16(record, 34, 0);
			writeUint16(record, 36, 0);
			writeUint32(record, 38, entry.isDirectory ? 0x10 : 0);
			writeUint32(record, 42, entry.offset);
			record.set(entry.nameBytes, 46);
			centralParts.push(record);
			centralSize += record.length;
		}
		var eocd = new Uint8Array(22);
		writeUint32(eocd, 0, EOCD_SIGNATURE);
		writeUint16(eocd, 4, 0);
		writeUint16(eocd, 6, 0);
		writeUint16(eocd, 8, entries.length);
		writeUint16(eocd, 10, entries.length);
		writeUint32(eocd, 12, centralSize);
		writeUint32(eocd, 16, offset);
		writeUint16(eocd, 20, commentBytes ? commentBytes.length : 0);
		var allParts = parts.concat(centralParts, [eocd]);
		if (commentBytes) allParts.push(commentBytes);
		blob = new Blob(allParts, { type: 'application/zip' });
		return blob;
	}

	function getEntryNames() {
		return entries.map(function (entry) {
			return decodeEntryName(entry.nameBytes);
		});
	}

	function dispose() {
		parts = [];
		entries = [];
		names.clear();
		blob = null;
		commentBytes = null;
	}

	return {
		addEntry: addEntry,
		addDirectory: addDirectory,
		setComment: setComment,
		close: close,
		dispose: dispose,
		getEntryCount: function () { return entries.length; },
		getDataBytes: function () { return dataBytes; },
		getEntryNames: getEntryNames,
		isClosed: function () { return closed; }
	};
}

function decodeEntryName(nameBytes) {
	if (!sharedTextDecoder && typeof TextDecoder !== 'undefined') sharedTextDecoder = new TextDecoder();
	if (sharedTextDecoder) return sharedTextDecoder.decode(nameBytes);
	return String.fromCharCode.apply(null, nameBytes);
}

export { crc32, createStoreZipWriter, encodeUtf8 };
