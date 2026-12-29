import { ehDownloadRegex } from '../regex.js';

function parseBanExpirySeconds(text) {
	var raw = String(text || '');
	var match = raw.match(ehDownloadRegex.IPBanExpires);
	if (match) {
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
	var localized = raw.match(/(\d+)\s*(?:小时|小時|时|時|時間|分钟|分鐘|分|秒)/g);
	if (!localized) return null;
	var localizedTotal = 0;
	localized.forEach(function (part) {
		var m = part.match(/(\d+)\s*(小时|小時|时|時|時間|分钟|分鐘|分|秒)/);
		if (!m) return;
		var n = Number(m[1]) || 0;
		var unit = m[2];
		if (unit === '小时' || unit === '小時' || unit === '时' || unit === '時' || unit === '時間') localizedTotal += n * 3600;
		else if (unit === '分钟' || unit === '分鐘' || unit === '分') localizedTotal += n * 60;
		else localizedTotal += n;
	});
	return localizedTotal > 0 ? localizedTotal : null;
}

function parseDonatorPower(text) {
	var raw = String(text || '');
	var match = raw.match(ehDownloadRegex.donatorPower) ||
		raw.match(/<td[^>]*>[^<]*(?:Donations|捐赠|捐贈|捐款)[^<]*<\/td>\s*<td[^>]*>([+-]?[\d.]+)<\/td>/i);
	return match && match.length >= 2 ? +match[1] : null;
}

function parseImageLimits(html) {
	var text = String(html || '');
	var plain = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
	var suspended = text.indexOf('as your account has been suspended') >= 0 ||
		/(?:account|账号|帳號|账户|帳戶)[^<]{0,30}(?:suspended|暂停|暫停|封禁|停用)/i.test(plain);
	if (suspended) {
		return { suspended: true, ipBanned: false, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: null, mode: null, restricted: false };
	}
	var ipBanned = text.indexOf('Your IP address has been temporarily banned') >= 0 ||
		/IP\s*(?:address|地址)?[^<]{0,30}(?:temporarily\s+)?(?:banned|封禁|禁用|禁止)/i.test(plain);
	if (ipBanned) {
		return { suspended: false, ipBanned: true, cur: null, total: null, donatorPower: null, complete: true, ipBanExpiresIn: parseBanExpirySeconds(text), mode: null, restricted: false };
	}
	var data = text.match(ehDownloadRegex.imageLimits);
	if (!data) {
		data = plain.match(/([\d,]+)[^\d]{0,40}(?:account\s+limit|账户限制|帳戶限制|账号限制|帳號限制|账户上限|帳戶上限|账号上限|帳號上限|上限|限制)[^\d]{0,20}([\d,]+)/i) ||
			plain.match(/(?:currently at|已使用|已用|当前|當前|目前)[^\d]{0,20}([\d,]+)[^\d]{1,20}([\d,]+)/i);
	}
	if (data && data.length >= 3) {
		var cur = +data[1].replace(/,/g, '');
		var total = +data[2].replace(/,/g, '');
		var donatorPower = parseDonatorPower(text);
		var accountFormat = /towards\s+(?:your\s+)?account\s+limit/i.test(text) ||
			/(?:account|账号|帳號|账户|帳戶)[^<]{0,20}(?:limit|上限|限制)/i.test(plain);
		if (donatorPower === null && !accountFormat) {
			return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: null, complete: false, ipBanExpiresIn: null, mode: 'account', restricted: false };
		}
		return { suspended: false, ipBanned: false, cur: cur, total: total, donatorPower: donatorPower, complete: true, ipBanExpiresIn: null, mode: 'account', restricted: false };
	}
	var ipBased = /IP-based limits/i.test(plain) || /No restrictions/i.test(plain) || /high-resolution images can be limited/i.test(plain) || /restricted to lower-resolution images/i.test(plain) || /currently restricted/i.test(plain) || /1280/i.test(plain) ||
		/IP\s*的?限制/i.test(plain) || /基于\s*IP/i.test(plain) || /无限制|無限制/.test(plain) || /没有任何限制|沒有任何限制/.test(plain) || /高分辨率|高解析度/.test(plain) || /低分辨率|低解析度/.test(plain) || /受限/.test(plain);
	if (ipBased) {
		var unrestricted = /No restrictions/i.test(plain) || /无限制|無限制/.test(plain) || /没有任何限制|沒有任何限制/.test(plain);
		var restricted = !unrestricted && (/restricted/i.test(plain) || /high-resolution/i.test(plain) || /1280/i.test(plain) || /受限/.test(plain) || /高分辨率|高解析度/.test(plain) || /低分辨率|低解析度/.test(plain) || /只能查看低分辨率|只能查看低解析度/.test(plain));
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
