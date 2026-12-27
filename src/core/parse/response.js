import { ehDownloadRegex } from '../regex.js';
import {
	FORBIDDEN_RESPONSE_BYTES,
	QUOTA_RESPONSE_BYTES,
	QUOTA_RESPONSE_PATTERNS,
	IP_BAN_PATTERN,
	ACCOUNT_SUSPENDED_PATTERN,
	IMAGE_MIME_PREFIXES
} from '../constants.js';

function classifyImageResponse(res, responseText, mime) {
	var response = res && res.response;
	if (!response) return { kind: 'empty' };
	var byteLength = response.byteLength;
	if (FORBIDDEN_RESPONSE_BYTES.has(byteLength)) {
		return {
			kind: 'forbidden',
			reason: byteLength === 925 ? 'access-denied' : 'error-403'
		};
	}
	var isText = !!(mime && mime[0] === 'text');
	var text = responseText || '';
	if (QUOTA_RESPONSE_BYTES.has(byteLength) ||
		(isText && QUOTA_RESPONSE_PATTERNS.some(function (pattern) {
			return text.indexOf(pattern) >= 0;
		}))) {
		return { kind: 'quota' };
	}
	if (isText && text.indexOf(IP_BAN_PATTERN) >= 0) {
		return { kind: 'ip-banned', expires: text.match(ehDownloadRegex.IPBanExpires) };
	}
	if (isText && text.indexOf(ACCOUNT_SUSPENDED_PATTERN) >= 0) {
		return { kind: 'suspended' };
	}
	if (res.status !== 200) {
		return { kind: 'bad-status', status: res.status };
	}
	if (!IMAGE_MIME_PREFIXES.has(mime && mime[0])) {
		return { kind: 'bad-mime' };
	}
	return { kind: 'ok' };
}

export { classifyImageResponse };
