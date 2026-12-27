import { ehDownloadRegex } from '../regex.js';

function parseImageUrl(url) {
	var result = {};
	if (url.includes('/om/')) {
		result.serverType = 'om';
	} else if (url.includes('/h/')) {
		result.serverType = 'h';
	}

	if (result.serverType === 'h') {
		// H@H
		// https://lwhzxzy.nxgbghauhksz.hath.network:34587/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp
		var pattern = url.match(ehDownloadRegex.imageUrlParse.h);
		if (!pattern) {
			return result;
		}

		var signature = pattern[1], params = pattern[2], fileName = pattern[3];
		var parsedParams = params.split(';').reduce(function(res, item) {
			var i = item.split('=');
			res[i[0]] = i[1];
			return res;
		}, {});
		var parsedSignature = signature.match(ehDownloadRegex.imageUrlParse.signature) || [];

		result.sha1 = parsedSignature[1];
		result.fileSize = parsedSignature[2];
		result.width = parsedSignature[3];
		result.height = parsedSignature[4];
		result.fileType = parsedSignature[5];
		result.fileIndex = parsedParams.fileindex;
		result.xres = parsedParams.xres === 'org' ? '0' : parsedParams.xres;
		result.fileName = fileName;
	} else if (result.serverType === 'om') {
		// origin server
		pattern = url.match(ehDownloadRegex.imageUrlParse.om);
		if (!pattern) {
			return result;
		}

		var fileIndex = pattern[1], originalSignature = pattern[2], xres = pattern[4];
		signature = pattern[3];
		fileName = pattern[5];
		var parsedOriginalSignature = originalSignature.match(ehDownloadRegex.imageUrlParse.signature) || [];
		parsedSignature = signature === 'x' ? parsedOriginalSignature : signature.match(ehDownloadRegex.imageUrlParse.signature) || [];

		result.sha1 = parsedSignature[1];
		result.fileSize = parsedSignature[2];
		result.width = parsedSignature[3];
		result.height = parsedSignature[4];
		result.fileType = parsedSignature[5];
		result.originalSha1 = parsedOriginalSignature[1];
		result.originalFileSize = parsedOriginalSignature[2];
		result.originalWidth = parsedOriginalSignature[3];
		result.originalHeight = parsedOriginalSignature[4];
		result.originalFileType = parsedOriginalSignature[5];
		result.fileIndex = fileIndex;
		result.xres = xres;
		result.fileName = fileName;
	}
	return result;
}

export { parseImageUrl };
