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

function parseImageLimits(html) {
	var text = String(html || '');
	if (text.indexOf('as your account has been suspended') >= 0) {
		return { suspended: true, ipBanned: false, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: null };
	}
	if (text.indexOf('Your IP address has been temporarily banned') >= 0) {
		return { suspended: false, ipBanned: true, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: parseBanExpirySeconds(text) };
	}
	var data = text.match(ehDownloadRegex.imageLimits);
	if (!data || data.length < 3) return null;
	var cur = +data[1].replace(/,/g, '');
	var total = +data[2].replace(/,/g, '');
	var donatorPower = text.match(ehDownloadRegex.donatorPower);
	if (!donatorPower || donatorPower.length < 2) {
		return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: null, complete: false, ipBanExpiresIn: null };
	}
	return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: +donatorPower[1], complete: true, ipBanExpiresIn: null };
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
