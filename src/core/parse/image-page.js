import { ehDownloadRegex } from '../regex.js';
import { replaceHTMLEntites } from '../html-entities.js';

function appendNL(imageURL, opts) {
	// append nl to original image in case it fails to load from H@H (wtf it's valid?!)
	if (ehDownloadRegex.originalImagePattern.test(imageURL)) {
		imageURL = imageURL + (
			(opts.prevNextNL && !opts.neverSendNL) ? (
				imageURL.indexOf('?') >= 0 ? '&' : '?'
			) + 'nl=' + opts.prevNextNL : ''
		);
	}
	return imageURL;
}

function findOriginalImageLink(doc) {
	var links = doc.querySelectorAll('a[href]');
	for (var i = 0; i < links.length; i++) {
		var href = links[i].getAttribute('href');
		if (href && !/\s/.test(href) && ehDownloadRegex.originalImagePattern.test(href)) return href;
	}
	return null;
}

function findPreviewImageLink(doc) {
	var img = doc.getElementById('img');
	if (!img) return null;
	var src = img.getAttribute('src');
	if (!src || /\s/.test(src)) return null;
	return src;
}

function parseResolution(infoHtml) {
	if (!infoHtml) return null;
	var parts = String(infoHtml).split(' :: ');
	for (var i = 1; i < parts.length; i++) {
		var text = parts[i].replace(/<[^>]*>/g, '').trim();
		var match = text.match(/^(\d+)\s*x\s*(\d+)$/i);
		if (!match) continue;
		var width = parseInt(match[1], 10);
		var height = parseInt(match[2], 10);
		if (width > 0 && height > 0) return { width: width, height: height };
	}
	return null;
}

function findImageInfo(doc) {
	var containers = [doc.getElementById('i6'), doc.getElementById('i3')];
	for (var i = 0; i < containers.length; i++) {
		var container = containers[i];
		if (!container) continue;
		var info = container.nextElementSibling;
		if (!info) continue;
		var html = info.innerHTML || '';
		var index = html.indexOf(' :: ');
		if (index > 0) return { fileName: html.slice(0, index), resolution: parseResolution(html) };
	}
	return null;
}

function findNextNL(doc) {
	var scripts = doc.querySelectorAll('script');
	for (var i = 0; i < scripts.length; i++) {
		var match = (scripts[i].textContent || '').match(ehDownloadRegex.nl);
		if (match) return match[1];
	}
	return null;
}

function parseImagePageWithDom(html, opts) {
	opts = opts || {};
	if (typeof DOMParser === 'undefined') return null;
	var doc;
	try {
		doc = new DOMParser().parseFromString(html, 'text/html');
	} catch (error) {
		return null;
	}
	if (!doc) return null;

	var imageURL = null;
	if ((opts.isLoggedIn || opts.forceAsLogin) && !opts.forceResized) {
		imageURL = findOriginalImageLink(doc);
	}
	if (!imageURL) imageURL = findPreviewImageLink(doc);
	if (!imageURL) return null;
	imageURL = appendNL(replaceHTMLEntites(imageURL), opts);

	var info = findImageInfo(doc);
	if (info === null) return null;
	var fileName = replaceHTMLEntites(info.fileName);

	var nextNL = findNextNL(doc);
	if (nextNL === null) {
		nextNL = ehDownloadRegex.nl.test(html) ? html.match(ehDownloadRegex.nl)[1] : null;
	}
	return { imageURL: imageURL, fileName: fileName, nextNL: nextNL, resolution: info.resolution };
}

function parseImagePageWithRegex(html, opts) {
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
	imageURL = appendNL(imageURL, opts);
	var fileName = replaceHTMLEntites(responseText.match(ehDownloadRegex.fileName)[1]);
	var infoMatch = responseText.match(ehDownloadRegex.imageInfo);
	var resolution = parseResolution(infoMatch ? infoMatch[1] : '');
	var nextNL = ehDownloadRegex.nl.test(responseText) ? responseText.match(ehDownloadRegex.nl)[1] : null;
	return { imageURL: imageURL, fileName: fileName, nextNL: nextNL, resolution: resolution };
}

function parseImagePage(html, opts) {
	opts = opts || {};
	return parseImagePageWithDom(html, opts) || parseImagePageWithRegex(html, opts);
}

export { parseImagePage, parseImagePageWithDom, parseImagePageWithRegex };
