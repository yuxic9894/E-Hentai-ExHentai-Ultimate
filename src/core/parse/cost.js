import { RESOLUTION_COST } from '../constants.js';

function preCalculateCost(input) {
	var resolutionSetting = input.resolutionSetting || {};
	var size = input.size;
	var page = input.page;
	var perCost = RESOLUTION_COST[resolutionSetting.resolution || 0];
	if ((resolutionSetting.withoutHentaiAtHome || 0) > 1) {
		perCost += 10;
	}
	var leastCost = page * perCost;
	// 1 point per 0.1 MB since August 2019, less than 0.1 MB will also be counted, so asumme each image size has the extra < 100 KB
	var normalCost = Math.ceil((size / 1e5) + page * (1 + perCost));
	var cost = leastCost;
	var gp = Math.ceil(size / 1e5) * 2 + page;
	var isUsingGP = false;
	var isUsingOriginal = !input.forceResized && !input.isTor;

	// tor site don't have original image feature
	if (isUsingOriginal) {
		if (input.isGPRequired) {
			isUsingGP = true;
		}
		if (!isUsingGP) {
			cost = normalCost;
		} else {
			cost = leastCost + ' + ' + gp + ' GP';
		}
	}

	return {
		cost: cost,
		normalCost: normalCost,
		leastCost: leastCost,
		perCost: perCost,
		gp: gp,
		isUsingOriginal: isUsingOriginal,
		isUsingGP: isUsingGP
	};
}

export { preCalculateCost };
