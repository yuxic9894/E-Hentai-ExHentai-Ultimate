function createGenerateConfig(setting, infoStr) {
	setting = setting || {};
	var level = Number(setting['compression-level']) || 0;
	return {
		type: 'arraybuffer',
		compression: level ? 'DEFLATE' : 'STORE',
		compressionOptions: {
			level: Math.min(Math.max(level, 1), 9)
		},
		streamFiles: setting['file-descriptor'] ? true : false,
		comment: setting['save-info'] === 'comment' ? (infoStr || '').replace(/\n/gi, '\r\n') : undefined
	};
}

function buildZipStream(zip, config, onProgress) {
	var stream = zip.generateInternalStream(config);
	if (typeof onProgress === 'function') {
		stream.on('data', function (data, meta) {
			onProgress(meta);
		});
	}
	return stream;
}

function clearZip(zip) {
	if (!zip) return;
	zip.file(/.*/).forEach(function (elem) {
		zip.remove(elem.name);
	});
}

function normalizeZipData(data) {
	if (typeof data === 'string') return data;
	if (ArrayBuffer.isView(data)) {
		return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
	}
	var tag = Object.prototype.toString.call(data);
	if (tag === '[object ArrayBuffer]') return new Uint8Array(data);
	if (tag === '[object Blob]' || tag === '[object File]') return data;
	return null;
}

export { createGenerateConfig, buildZipStream, clearZip, normalizeZipData };
