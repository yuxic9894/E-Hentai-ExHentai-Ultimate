function createGenerateConfig(setting, type) {
	setting = setting || {};
	var level = Number(setting['compression-level']) || 0;
	return {
		type: type === 'arraybuffer' ? 'arraybuffer' : 'blob',
		compression: level ? 'DEFLATE' : 'STORE',
		compressionOptions: {
			level: Math.min(Math.max(level, 1), 9)
		}
	};
}

function buildZipStream(zip, config, onProgress) {
	var streamConfig = Object.assign({}, config || {}, { type: 'arraybuffer' });
	var stream = zip.generateInternalStream(streamConfig);
	if (typeof onProgress === 'function') {
		stream.on('data', function (data, meta) {
			onProgress(meta);
		});
	}
	return stream;
}

function clearZip(zip) {
	if (!zip) return;
	Object.keys(zip.files).forEach(function (name) {
		zip.remove(name);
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
