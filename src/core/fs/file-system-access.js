function getWindow(win) {
	if (win !== undefined) return win;
	return typeof window !== 'undefined' ? window : null;
}

function isFileSystemAccessSupported(win) {
	var target = getWindow(win);
	return !!(target && typeof target.showSaveFilePicker === 'function');
}

function pickSaveFileHandle(suggestedName, win) {
	var target = getWindow(win);
	if (!target || typeof target.showSaveFilePicker !== 'function') {
		return Promise.resolve(null);
	}
	var pickerResult;
	try {
		pickerResult = target.showSaveFilePicker({ suggestedName: suggestedName });
	}
	catch (error) {
		console.warn('[EHD] showSaveFilePicker failed, fallback to Blob.', error);
		return Promise.resolve(null);
	}
	return Promise.resolve(pickerResult).catch(function (error) {
		if (!error || error.name !== 'AbortError') {
			console.warn('[EHD] showSaveFilePicker rejected, fallback to Blob.', error);
		}
		return null;
	});
}

function createFileWriter(fileHandle) {
	if (!fileHandle || typeof fileHandle.createWritable !== 'function') {
		return Promise.reject(new Error('FileSystemFileHandle.createWritable is not available.'));
	}
	try {
		return Promise.resolve(fileHandle.createWritable());
	}
	catch (error) {
		return Promise.reject(error);
	}
}

export { isFileSystemAccessSupported, pickSaveFileHandle, createFileWriter };
