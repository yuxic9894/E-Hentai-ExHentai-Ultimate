import { ehDownloadRegex } from '../regex.js';

function parseBanExpirySeconds(text) {
	var match = String(text || '').match(ehDownloadRegex.IPBanExpires);
	if (!match) return null;
	var parts = match[0].match(/\d+\s*(?:hours?|minutes?|seconds?)/gi) || [];
	var total = 0;
	parts.forEach(function (part) {
		var m = part.match(/(\d+)\s*(hours?|minutes?|seconds?)/i);
		if (!m) return;
		var n = Number(m[1]) || 0;
		var unit = m[2].toLowerCase();
		if (unit.indexOf('hour') === 0) total += n * 3600;
		else if (unit.indexOf('minute') === 0) total += n * 60;
		else total += n;
	});
	return total > 0 ? total : null;
}

function parseDonatorPower(text) {
	var match = String(text || '').match(ehDownloadRegex.donatorPower);
	return match && match.length >= 2 ? +match[1] : null;
}

function parseImageLimits(html) {
	var text = String(html || '');
	if (text.indexOf('as your account has been suspended') >= 0) {
		return { suspended: true, ipBanned: false, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: null, mode: null, restricted: false };
	}
	if (text.indexOf('Your IP address has been temporarily banned') >= 0) {
		return { suspended: false, ipBanned: true, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: parseBanExpirySeconds(text), mode: null, restricted: false };
	}
	var data = text.match(ehDownloadRegex.imageLimits);
	if (data && data.length >= 3) {
		var cur = +data[1].replace(/,/g, '');
		var total = +data[2].replace(/,/g, '');
		var donatorPower = parseDonatorPower(text);
		var accountFormat = /towards\s+(?:your\s+)?account\s+limit/i.test(text);
		if (donatorPower === null && !accountFormat) {
			return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: null, complete: false, ipBanExpiresIn: null, mode: 'account', restricted: false };
		}
		return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: donatorPower, complete: true, ipBanExpiresIn: null, mode: 'account', restricted: false };
	}
	var plain = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
	var ipBased = /IP-based limits/i.test(plain) || /No restrictions/i.test(plain) || /high-resolution images can be limited/i.test(plain) || /restricted to lower-resolution images/i.test(plain) || /currently restricted/i.test(plain) || /1280/i.test(plain);
	if (ipBased) {
		var unrestricted = /No restrictions/i.test(plain);
		var restricted = !unrestricted && (/restricted/i.test(plain) || /high-resolution/i.test(plain) || /1280/i.test(plain));
		return { suspended: false, ipBanned: false, cur: null, total: null, donatorPower: parseDonatorPower(text), complete: true, ipBanExpiresIn: null, mode: 'ip', restricted: restricted };
	}
	return null;
}

function parseResolutionSetting(html) {
	var responseText = String(html || '');
	return {
		withoutHentaiAtHome: +((responseText.match(/id="uh_(\d)" checked/) || [])[1] || 0),
		resolution: +((responseText.match(/id="xr_(\d)" checked/) || [])[1] || 0),
		originalImages: +((responseText.match(/id="oi_(\d)".*? checked/) || [])[1] || 0),
		mpvAvailable: responseText.indexOf('name="qb"') >= 0
	};
}

export { parseImageLimits, parseBanExpirySeconds, parseResolutionSetting };
