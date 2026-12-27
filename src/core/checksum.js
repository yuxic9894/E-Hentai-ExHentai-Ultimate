function getSha1Checksum(abData) {
	return new Promise(function(resolve, reject) {
		// requires Chrome >= 36, Firefox >= 34
		if (typeof crypto === 'undefined' || !crypto.subtle || !crypto.subtle.digest) {
			resolve(null);
			return;
		}
		crypto.subtle.digest('SHA-1', abData).then(function (res) {
			var result = Array.from(new Uint8Array(res), function(item) {
				return item.toString(16).padStart(2, '0');
			}).join('');
			resolve(result);
		}).catch(reject);
	});
}

export { getSha1Checksum };
