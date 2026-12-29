import { preCalculateCost } from './parse/cost.js';
import { isGPRequired } from './gallery-meta.js';
import { ESTIMATED_PAGE_SIZE_MB } from './constants.js';

function estimateCost(input) {
	input = input || {};
	var pages = Number(input.pages) || 0;
	if (pages <= 0) return null;
	var totalPages = Number(input.totalPages) || 0;
	var hasSelection = typeof input.selectedPages === 'number' && isFinite(input.selectedPages) && totalPages > 0;
	var effectivePages = hasSelection ? input.selectedPages : pages;
	if (effectivePages <= 0) return null;
	var sizeKB = Number(input.sizeKB) || 0;
	var estimated = !(sizeKB > 0);
	var size = estimated ? effectivePages * ESTIMATED_PAGE_SIZE_MB * 1024 * 1024 : sizeKB * 1024;
	if (!estimated && hasSelection && input.selectedPages < totalPages) {
		size = size * input.selectedPages / totalPages;
	}
	var now = input.now;
	var posted = input.posted || new Date(now === undefined ? Date.now() : now).toISOString();
	var gpRequired = isGPRequired(now, posted);
	var result = preCalculateCost({
		resolutionSetting: input.resolutionSetting || {},
		size: size,
		page: effectivePages,
		forceResized: !!input.forceResized,
		isTor: !!input.isTor,
		isGPRequired: gpRequired
	});
	return {
		cost: result.cost,
		normalCost: result.normalCost,
		leastCost: result.leastCost,
		perCost: result.perCost,
		gp: result.gp,
		isUsingOriginal: result.isUsingOriginal,
		isUsingGP: result.isUsingGP,
		estimated: estimated
	};
}

export { estimateCost };
