import { DAY_MS, RECENT_GALLERY_DAYS, ANCIENT_GALLERY_DAYS } from './constants.js';

function isInPeakHours(date) {
	// 2022-08-07
	// - Adjusted the "peak hours" used by original image downloading to better match the actual measured peak periods. It is now between 14:00 and 20:00 UTC Monday-Saturday, and between 05:00 and 20:00 UTC on Sundays.
	var d = date || new Date();
	var day = d.getUTCDay();
	var hour = d.getUTCHours();
	return (day === 0 ? hour >= 5 : hour >= 14) && hour < 20;
}

function parsePostedTime(postedTime) {
	if (typeof postedTime === 'number') return postedTime;
	var text = String(postedTime == null ? '' : postedTime).trim();
	if (!text) return NaN;
	if (/^\d+$/.test(text)) return Number(text);
	if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?$/.test(text)) {
		return Date.parse(text.replace(' ', 'T') + 'Z');
	}
	return Date.parse(text);
}

function isRecentGallery(postedTime, now) {
	// 2022-06-07
	// A couple of minor tweaks to the "Download source image" changes, since it dropped the utilization by a lot more than we needed it to:
	// - It no longer applies to galleries posted in the last ~~7~~ 30 days.
	// - It no longer applies for donators.
	// 2022-11-25
	// - One of two new image servers that replace the current oldest image server is now live. (The second one will probably go live in about a month.)
	// - Increased the cutoff for how old a gallery has to be before it charges GP for original file downloads during peak hours from 30 days to 90 days.
	var time = parsePostedTime(postedTime);
	var current = now === undefined ? Date.now() : now;
	if (!isFinite(time)) return true;
	return current - time < RECENT_GALLERY_DAYS * DAY_MS;
}

function isAncientGallery(postedTime, now) {
	// 2023-07-07
	// - Galleries posted more than 1 year ago now always require GP to use the "download original image" links. As before, galleries uploaded 3-12 months ago can still use this function with the image quota outside of peak hours, while galleries uploaded less than 3 months ago can do this even during peak hours.
	// (This still doesn't apply to donators, whose image limits are tied to account rather than IP address and thus cannot be "refreshed" just by switching IP)
	var time = parsePostedTime(postedTime);
	var current = now === undefined ? Date.now() : now;
	if (!isFinite(time)) return false;
	return current - time >= ANCIENT_GALLERY_DAYS * DAY_MS;
}

export { isInPeakHours, parsePostedTime, isRecentGallery, isAncientGallery };
