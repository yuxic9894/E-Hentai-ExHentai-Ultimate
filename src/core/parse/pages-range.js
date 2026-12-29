import { ehDownloadRegex } from '../regex.js';

function parsePagesRange(text, lastPage) {
	var normalized = String(text || '').replace(/，/g, ',').trim();
	if (!normalized) return { pages: [], error: null };
	if (!ehDownloadRegex.pagesRange.test(normalized)) return { pages: [], error: '页码范围格式不正确。' };
	if (normalized[0] === '!') normalized = '1-,' + normalized;
	var result = [];
	var re = /!?(?:(\d*)-(\d*))(?:\/(\d+))?|!?(\d+)/g;
	var m;
	while ((m = re.exec(normalized))) {
		var selected = [];
		var single = Number(m[4]);
		if (!isNaN(single)) selected.push(single);
		else {
			var begin = Number(m[1]) || 1;
			var openEnded = m[2] === '';
			var end = openEnded ? (lastPage || begin) : (Number(m[2]) || begin);
			if (!end || end < 1) end = begin;
			if (openEnded && lastPage && begin > lastPage) {
				selected = [];
			}
			else {
				if (begin > end) {
					var t = begin;
					begin = end;
					end = t;
				}
				var step = Number(m[3]) || 1;
				for (var i = begin; i <= end; i += step) selected.push(i);
			}
		}
		if (m[0][0] === '!') {
			var exclude = new Set(selected);
			result = result.filter(function (e) { return !exclude.has(e); });
		}
		else {
			for (var k = 0; k < selected.length; k++) result.push(selected[k]);
		}
	}
	return { pages: Array.from(new Set(result)).sort(function (a, b) { return a - b; }), error: null };
}

export { parsePagesRange };
