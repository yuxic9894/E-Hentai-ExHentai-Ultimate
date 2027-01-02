function isExHentaiHost(host) {
	return host === 'exhentai.org';
}

function quotaFromData(data) {
	var mode = data.mode === 'account' || data.mode === 'ip' ? data.mode : null;
	if (mode === 'ip') return { mode: 'ip', cur: null, total: null, available: null };
	if (data.cur == null || data.total == null) return { mode: mode, cur: null, total: null, available: null };
	var cur = Number(data.cur) || 0;
	var total = Number(data.total) || 0;
	return { mode: mode || 'account', cur: cur, total: total, available: Math.max(0, total - cur) };
}

function createSingleHostView(data, loading, now) {
	var timestamp = Number(data.timestamp) || 0;
	var ipBanExpiresAt = Number(data.ipBanExpiresAt) || 0;
	var ipBanRemainingMs = ipBanExpiresAt > 0 ? Math.max(0, ipBanExpiresAt - now) : 0;
	var mode = data.mode === 'account' || data.mode === 'ip' ? data.mode : null;
	var restricted = !!data.restricted;
	var lastFetchOk = data.lastFetchOk === undefined ? timestamp > 0 : !!data.lastFetchOk;
	var lastError = typeof data.lastError === 'string' ? data.lastError : '';
	var base = { loading: loading, timestamp: timestamp, lastFetchOk: lastFetchOk, lastError: lastError };
	if (data.suspended) return Object.assign({ suspended: true, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: null, restricted: false }, base);
	if (data.ipBanned) return Object.assign({ suspended: false, ipBanned: true, cur: null, total: null, available: null, ipBanExpiresAt: ipBanExpiresAt, ipBanRemainingMs: ipBanRemainingMs, mode: null, restricted: false }, base);
	if (mode === 'ip') return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: 'ip', restricted: restricted }, base);
	if (data.cur == null || data.total == null) return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: mode, restricted: false }, base);
	var cur = Number(data.cur) || 0;
	var total = Number(data.total) || 0;
	return Object.assign({ suspended: false, ipBanned: false, cur: cur, total: total, available: Math.max(0, total - cur), ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: mode || 'account', restricted: false }, base);
}

function createExHentaiView(eData, exData, loading, now) {
	eData = eData || { timestamp: 0 };
	exData = exData || { timestamp: 0 };
	var eTimestamp = Number(eData.timestamp) || 0;
	var exTimestamp = Number(exData.timestamp) || 0;
	var timestamp = Math.max(eTimestamp, exTimestamp);
	var eLastFetchOk = eData.lastFetchOk === undefined ? eTimestamp > 0 : !!eData.lastFetchOk;
	var exLastFetchOk = exData.lastFetchOk === undefined ? exTimestamp > 0 : !!exData.lastFetchOk;
	var lastFetchOk = eLastFetchOk && exLastFetchOk;
	var lastError = '';
	if (!exLastFetchOk && typeof exData.lastError === 'string') lastError = exData.lastError;
	else if (!eLastFetchOk && typeof eData.lastError === 'string') lastError = eData.lastError;
	var base = { loading: loading, timestamp: timestamp, lastFetchOk: lastFetchOk, lastError: lastError };
	if (eData.suspended) {
		return Object.assign({
			suspended: true,
			ipBanned: false,
			cur: null,
			total: null,
			available: null,
			ipBanExpiresAt: 0,
			ipBanRemainingMs: 0,
			mode: null,
			restricted: false,
			ipState: 'suspended'
		}, base);
	}
	var exBanned = !!exData.ipBanned;
	var exMode = exData.mode === 'account' || exData.mode === 'ip' ? exData.mode : null;
	var exHasQuota = exData.cur != null && exData.total != null;
	var exFailed = !exLastFetchOk && !loading;
	var exCached = exTimestamp > 0 || exLastFetchOk;
	var ipState;
	if (exBanned) ipState = 'banned';
	else if (exMode === 'ip') ipState = exData.restricted ? 'restricted' : (exFailed ? 'stale' : 'normal');
	else if (exHasQuota) ipState = exFailed ? 'stale' : 'normal';
	else if (exCached) ipState = exFailed ? 'stale' : 'normal';
	else if (loading) ipState = 'loading';
	else if (exFailed) ipState = 'failed';
	else ipState = 'unknown';
	var quotaSource = (exMode === 'ip' || exHasQuota) ? exData : eData;
	var quota = quotaFromData(quotaSource);
	var exBanExpiresAt = Number(exData.ipBanExpiresAt) || 0;
	var exBanRemainingMs = exBanExpiresAt > 0 ? Math.max(0, exBanExpiresAt - now) : 0;
	return Object.assign({
		suspended: false,
		ipBanned: exBanned,
		cur: quota.cur,
		total: quota.total,
		available: quota.available,
		ipBanExpiresAt: exBanned ? exBanExpiresAt : 0,
		ipBanRemainingMs: exBanned ? exBanRemainingMs : 0,
		mode: quota.mode,
		restricted: ipState === 'restricted',
		ipState: ipState
	}, base);
}

function createLimitsView(options) {
	options = options || {};
	var loading = !!options.loading;
	var now = options.now === undefined ? Date.now() : Number(options.now);
	if (isExHentaiHost(options.host)) {
		return createExHentaiView(options.eData || { timestamp: 0 }, options.exData || { timestamp: 0 }, loading, now);
	}
	return createSingleHostView(options.eData || { timestamp: 0 }, loading, now);
}

export { createLimitsView, isExHentaiHost };
