var PAGES_TEXT_RE = /(\d[\d,]*)\s*(?:pages?|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)(?![a-z])/i;
var PAGES_LABEL_RE = /(?:pages?|页数|頁數|ページ数|페이지\s*수|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)\s*[:：]?\s*(\d[\d,]*)/i;
var IMAGE_COUNT_RE = /(\d[\d,]*)\s*(?:images?|张图片|張圖片|张图像|張圖像|张图|張圖|张|張|枚|장|画像|이미지|Bilder|imágenes|immagini|изображений)(?![a-z])/i;
var SIZE_TEXT_RE = /([\d.]+)\s*(Gi?B|Mi?B|Ki?B)/i;

function parseFileSizeAndLength(gddText, gpcText) {
	var gdd = String(gddText || '');
	var gpc = String(gpcText || '');
	var sizeText = ((gdd.split('File Size:')[1] || '').split('Length:')[0] || '').trim();
	var gddLengthText = ((gdd.split('Length:')[1] || '').split('page')[0] || '').trim();
	var gpcPageText = ((gpc.split('of').pop().split('images').shift() || '')).trim();
	var sizeKB;
	if (/Gi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024 * 1024;
	else if (/Mi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024;
	else sizeKB = parseFloat(sizeText);
	if (!isFinite(sizeKB) || !sizeKB) {
		var sizeMatch = gdd.match(SIZE_TEXT_RE);
		if (sizeMatch) {
			var sizeValue = parseFloat(sizeMatch[1]);
			var unit = sizeMatch[2].toLowerCase();
			if (unit === 'gib' || unit === 'gb') sizeKB = (sizeValue + 0.01) * 1024 * 1024;
			else if (unit === 'mib' || unit === 'mb') sizeKB = (sizeValue + 0.01) * 1024;
			else sizeKB = sizeValue;
		}
	}
	if (!isFinite(sizeKB)) sizeKB = 0;
	var page = Number(gddLengthText);
	if (!isFinite(page) || !page) {
		var gddPageMatch = gdd.match(PAGES_TEXT_RE) || gdd.match(PAGES_LABEL_RE);
		if (gddPageMatch) page = Number(gddPageMatch[1].replace(/,/g, ''));
	}
	if (!isFinite(page) || !page) page = Number(gpcPageText);
	if (!isFinite(page) || !page) {
		var gpcPageMatch = gpc.match(PAGES_TEXT_RE) || gpc.match(IMAGE_COUNT_RE);
		if (gpcPageMatch) page = Number(gpcPageMatch[1].replace(/,/g, ''));
	}
	if (!isFinite(page)) page = 0;
	return { sizeKB: sizeKB, sizeMB: sizeKB / 1024, size: sizeKB * 1024, page: page };
}

export { parseFileSizeAndLength };
