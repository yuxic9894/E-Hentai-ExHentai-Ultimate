function requestFrame(callback) {
	if (typeof requestAnimationFrame === 'function') {
		return requestAnimationFrame(callback);
	}
	return setTimeout(function () {
		callback(Date.now());
	}, 16);
}

function cancelFrame(id) {
	if (typeof cancelAnimationFrame === 'function') {
		cancelAnimationFrame(id);
	}
	else {
		clearTimeout(id);
	}
}

export { requestFrame, cancelFrame };
