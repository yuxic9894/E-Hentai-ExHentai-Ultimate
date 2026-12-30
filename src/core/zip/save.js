import { createFileWriter } from '../fs/file-system-access.js';
import { ZIP_PART_URL_REVOKE_MS } from '../constants.js';

var DEFAULT_REVOKE_DELAY_MS = ZIP_PART_URL_REVOKE_MS;
var REVOKE_DELAY_PER_MB_MS = 1000;

function resolveRevokeDelayMs(blob, options) {
	options = options || {};
	if (options.revokeDelayMs !== undefined) {
		var explicit = Number(options.revokeDelayMs);
		if (explicit > 0) return explicit;
	}
	var size = blob && typeof blob.size === 'number' && isFinite(blob.size) ? blob.size : 0;
	var scaled = Math.ceil(size / 1048576) * REVOKE_DELAY_PER_MB_MS;
	return Math.max(DEFAULT_REVOKE_DELAY_MS, scaled);
}

function downloadBlob(blob, filename, options) {
	var revokeDelay = resolveRevokeDelayMs(blob, options);
	var url = URL.createObjectURL(blob);
	var a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.setAttribute('data-ehd-save', '');
	a.style.display = 'none';
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function () {
		URL.revokeObjectURL(url);
	}, revokeDelay);
	return url;
}

function saveWithFileSystemAccess(stream, fileHandle, options) {
	options = options || {};
	var onProgress = options.onProgress;
	var onChunk = options.onChunk;

	return createFileWriter(fileHandle).then(function (writer) {
		return new Promise(function (resolve, reject) {
			var settled = false;
			var failed = false;
			var writeChain = Promise.resolve();

			function fail(error) {
				if (settled) return;
				settled = true;
				failed = true;
				try { stream.pause(); } catch (e) {}
				var abortResult = null;
				try {
					if (writer && typeof writer.abort === 'function') {
						abortResult = writer.abort();
					}
					else if (writer && typeof writer.close === 'function') {
						abortResult = writer.close();
					}
				}
				catch (e) {
					abortResult = null;
				}
				Promise.resolve(abortResult).catch(function () {}).then(function () {
					reject(error);
				});
			}

			stream.on('data', function (chunk, meta) {
				if (failed || settled) return;
				try { stream.pause(); } catch (e) {}
				if (onProgress) onProgress(meta);
				if (onChunk) onChunk(chunk, meta);
				writeChain = writeChain.then(function () {
					if (failed || settled) return;
					return writer.write(chunk);
				}).then(function () {
					if (failed || settled) return;
					stream.resume();
				}).catch(fail);
			});

			stream.on('error', function (error) {
				fail(error);
			});

			stream.on('end', function () {
				writeChain.then(function () {
					if (failed || settled) return;
					return writer.close();
				}).then(function () {
					if (settled) return;
					settled = true;
					resolve();
				}).catch(fail);
			});

			stream.resume();
		});
	});
}

export { downloadBlob, resolveRevokeDelayMs, saveWithFileSystemAccess };
