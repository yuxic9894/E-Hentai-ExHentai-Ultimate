import { ZIP_PART_MAX_BYTES } from '../constants.js';

var ZIP_PART_LOW_MEMORY_BYTES = 384 * 1024 * 1024;
var ZIP_PART_MEDIUM_MEMORY_BYTES = 512 * 1024 * 1024;
var ZIP_PART_HIGH_MEMORY_BYTES = 1024 * 1024 * 1024;

function resolveZipPartBudgetBytes(deviceMemory) {
	var dm = Number(deviceMemory);
	if (!isFinite(dm) || dm <= 0) return ZIP_PART_MAX_BYTES;
	if (dm <= 2) return ZIP_PART_LOW_MEMORY_BYTES;
	if (dm <= 4) return ZIP_PART_MEDIUM_MEMORY_BYTES;
	if (dm >= 8) return ZIP_PART_HIGH_MEMORY_BYTES;
	return ZIP_PART_MAX_BYTES;
}

function estimateZipPartCount(estimatedBytes, budgetBytes) {
	var bytes = Number(estimatedBytes) || 0;
	var budget = Number(budgetBytes) > 0 ? Number(budgetBytes) : ZIP_PART_MAX_BYTES;
	if (bytes <= budget) return 1;
	return Math.ceil(bytes / budget);
}

function formatZipPartName(fileName, partNumber) {
	return fileName + '.part' + partNumber + '.zip';
}

export {
	ZIP_PART_MAX_BYTES,
	ZIP_PART_LOW_MEMORY_BYTES,
	ZIP_PART_MEDIUM_MEMORY_BYTES,
	ZIP_PART_HIGH_MEMORY_BYTES,
	resolveZipPartBudgetBytes,
	estimateZipPartCount,
	formatZipPartName
};
