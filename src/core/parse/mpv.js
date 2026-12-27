import { ehDownloadRegex } from '../regex.js';

function parseMpvResponse(text) {
	var listMatch = String(text || '').match(ehDownloadRegex.mpvKey);
	if (!listMatch) return { list: null, error: 'no-match', jsonError: null };
	var list;
	var jsonError = null;
	try {
		list = JSON.parse(listMatch[1]);
	}
	catch (e) {
		jsonError = e;
		list = [];
		var kRegex = /["']k["']\s*:\s*(?:"([^"]+)"|'([^']+)')/g;
		var kMatch;
		while ((kMatch = kRegex.exec(listMatch[1])) !== null) {
			list.push({ k: kMatch[1] !== undefined ? kMatch[1] : kMatch[2] });
		}
	}
	if (!Array.isArray(list) || list.length === 0) {
		return { list: null, error: 'empty', jsonError: jsonError };
	}
	return { list: list, error: null, jsonError: jsonError };
}

export { parseMpvResponse };
