function parseFileSizeAndLength(gddText, gpcText) {
	var sizeText = (((gddText || '').split('File Size:')[1] || '').split('Length:')[0] || '').trim();
	var pageText = (((gddText || '').split('Length:')[1] || '').split('page')[0] || '').trim() ||
		(((gpcText || '').split('of').pop().split('images').shift() || '')).trim();
	var sizeKB;
	if (/Gi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024 * 1024;
	else if (/Mi?B/.test(sizeText)) sizeKB = (parseFloat(sizeText) + 0.01) * 1024;
	else sizeKB = parseFloat(sizeText);
	if (!isFinite(sizeKB)) sizeKB = 0;
	var page = Number(pageText);
	if (!isFinite(page)) page = 0;
	return { sizeKB: sizeKB, sizeMB: sizeKB / 1024, size: sizeKB * 1024, page: page };
}

export { parseFileSizeAndLength };
