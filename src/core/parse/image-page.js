import { ehDownloadRegex } from '../regex.js';
import { replaceHTMLEntites } from '../html-entities.js';

function parseImagePage(html, opts) {
	opts = opts || {};
	var responseText = html;
	var imageURL = replaceHTMLEntites(
		(
			(opts.isLoggedIn || opts.forceAsLogin)
			&& ehDownloadRegex.imageURL[0].test(responseText)
			&& !opts.forceResized
		) ? responseText.match(ehDownloadRegex.imageURL[0])[1] : (
			responseText.indexOf('id="img"') > -1
				? responseText.match(ehDownloadRegex.imageURL[1])[1]
				: responseText.match(ehDownloadRegex.imageURL[2])[1]
		)
	);
	// append nl to original image in case it fails to load from H@H (wtf it's valid?!)
	if (ehDownloadRegex.originalImagePattern.test(imageURL)) {
		imageURL = imageURL + (
			(opts.prevNextNL && !opts.neverSendNL) ? (
				imageURL.indexOf('?') >= 0 ? '&' : '?'
			) + 'nl=' + opts.prevNextNL : ''
		);
	}
	var fileName = replaceHTMLEntites(responseText.match(ehDownloadRegex.fileName)[1]);
	var nextNL = ehDownloadRegex.nl.test(responseText) ? responseText.match(ehDownloadRegex.nl)[1] : null;
	return { imageURL: imageURL, fileName: fileName, nextNL: nextNL };
}

export { parseImagePage };
