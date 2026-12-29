import { countSelectedPages } from './download-list.js';
import { estimateCost } from './cost-estimate.js';
import { computeOutputName } from './filename.js';
import { isGPRequired } from './gallery-meta.js';

function optionsKey(options) {
	if (!options) return '';
	var excluded = Array.isArray(options.excludedPages) && options.excludedPages.length ? options.excludedPages.join(',') : '';
	return [options.range || '', excluded, options.fileName || '', options.dirName || ''].join('\u0000');
}

function envKey(env) {
	var res = env.resolutionSetting || {};
	return [
		env.forceResized ? 1 : 0,
		env.isTor ? 1 : 0,
		res.resolution || 0,
		res.withoutHentaiAtHome || 0,
		res.originalImages ? 1 : 0,
		res.mpvAvailable ? 1 : 0,
		(env.setting && env.setting['download-image']) || '',
		(env.setting && env.setting['file-name']) || '',
		(env.setting && env.setting['dir-name']) || ''
	].join('\u0000');
}

function createDerivedCache(deps) {
	deps = deps || {};
	var countSelected = deps.countSelectedPages || countSelectedPages;
	var estimate = deps.estimateCost || estimateCost;
	var outputName = deps.computeOutputName || computeOutputName;
	var gpRequired = deps.isGPRequired || isGPRequired;
	var cache = new WeakMap();

	function read(owner, key, compute) {
		var entry = cache.get(owner);
		if (entry && entry.key === key) return entry.value;
		var value = compute();
		cache.set(owner, { key: key, value: value });
		return value;
	}

	function buildKey(meta, options, total, sizeKB, env) {
		var posted = meta.posted || '';
		var now = env.now === undefined ? Date.now() : env.now;
		return [
			meta.gid || '',
			meta.token || '',
			meta.title || '',
			meta.subtitle || '',
			meta.category || '',
			meta.uploader || '',
			Number(sizeKB) || 0,
			posted,
			total,
			gpRequired(now, posted || new Date(now).toISOString()) ? 1 : 0,
			optionsKey(options),
			envKey(env)
		].join('\u0001');
	}

	function costOf(meta, total, sizeKB, selectedPages, env) {
		return estimate({
			pages: total,
			selectedPages: selectedPages,
			totalPages: total,
			sizeKB: sizeKB,
			posted: meta.posted,
			resolutionSetting: env.resolutionSetting,
			forceResized: env.forceResized,
			isTor: env.isTor,
			now: env.now
		});
	}

	function getItem(item, env) {
		var total = Number(item.totalPages || item.pages) || 0;
		var options = item.options;
		var key = buildKey(item, options, total, item.sizeKB, env);
		return read(item, key, function () {
			var selectedPages = countSelected(options, total);
			return {
				selectedPages: selectedPages,
				cost: costOf(item, total, item.sizeKB, selectedPages, env),
				outputName: outputName(item, options, env.setting)
			};
		});
	}

	function getListing(ref, options, env) {
		var total = Number(ref.pages) || 0;
		var key = buildKey(ref, options, total, ref.sizeKB, env);
		return read(ref, key, function () {
			var selectedPages = total > 0 ? countSelected(options || {}, total) : 0;
			return {
				selectedPages: selectedPages,
				cost: costOf(ref, total, ref.sizeKB, selectedPages, env),
				outputName: outputName(ref, options, env.setting)
			};
		});
	}

	function getCurrent(ctx, options, env) {
		var total = Number(ctx.pages) || 0;
		var key = buildKey(ctx, options, total, ctx.fileSizeKB, env);
		return read(ctx, key, function () {
			var selectedPages = countSelected(options, total);
			return {
				selectedPages: selectedPages,
				cost: costOf(ctx, total, ctx.fileSizeKB, selectedPages, env)
			};
		});
	}

	return {
		getItem: getItem,
		getListing: getListing,
		getCurrent: getCurrent
	};
}

export { createDerivedCache };
