var COOKIE_ALLOWED_DOMAINS = ['e-hentai.org', 'exhentai.org'];

function isCookieAllowedHost(hostname) {
	var host = String(hostname || '').toLowerCase().replace(/\.$/, '');
	if (!host) return false;
	return COOKIE_ALLOWED_DOMAINS.some(function (domain) {
		return host === domain || host.slice(-(domain.length + 1)) === '.' + domain;
	});
}

function shouldPassCookies(url) {
	try {
		var parsed = new URL(url, typeof location !== 'undefined' ? location.href : undefined);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
		return isCookieAllowedHost(parsed.hostname);
	}
	catch (e) {
		return false;
	}
}

export { COOKIE_ALLOWED_DOMAINS, isCookieAllowedHost, shouldPassCookies };
