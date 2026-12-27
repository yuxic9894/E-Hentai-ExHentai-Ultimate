import { ehDownloadRegex } from './regex.js';
import { isInPeakHours, isRecentGallery as isRecentGalleryAt, isAncientGallery as isAncientGalleryAt } from './time.js';

var DONATOR_CACHE_TTL = 60 * 1000;
var galleryMeta = null;
var postedTimeCache = null;
var donatorCache = null;

function resetGalleryMetaCache() {
	galleryMeta = null;
	postedTimeCache = null;
	donatorCache = null;
}

function invalidateDonatorCache() {
	donatorCache = null;
}

function readGalleryMeta() {
	if (galleryMeta) return galleryMeta;
	var pathMatch = (location.pathname || '').match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
	var hasDocument = typeof document !== 'undefined' && document;
	var cookieText = (hasDocument && document.cookie) || '';
	var cookieMatch = cookieText.match(/(?:^|;\s*)ipb_member_id=(\d+)/);
	var apiuid = cookieMatch ? Number(cookieMatch[1]) : -1;
	var loggedIn = apiuid !== -1;
	if (!loggedIn && hasDocument && typeof document.getElementById === 'function') {
		var nav = document.getElementById('nb');
		if (nav) {
			var navText = nav.textContent || '';
			if (navText.indexOf('Settings') >= 0 || navText.indexOf('Logout') >= 0 ||
				(typeof nav.querySelector === 'function' && nav.querySelector('a[href*="uconfig.php"]'))) {
				loggedIn = true;
			}
		}
	}
	var ratingEl = (hasDocument && typeof document.getElementById === 'function')
		? document.getElementById('rating_label')
		: null;
	var averageRating = ratingEl ? (ratingEl.textContent.match(/[\d.]+/) || [''])[0] : '';
	galleryMeta = {
		gid: pathMatch[1] || '',
		token: pathMatch[2] || '',
		apiuid: apiuid,
		loggedIn: loggedIn,
		averageRating: averageRating
	};
	return galleryMeta;
}

function getAverageRating() {
	return readGalleryMeta().averageRating;
}

function getPostedTime() {
	if (postedTimeCache !== null) return postedTimeCache;
	var posted = '';
	if (typeof document !== 'undefined' && document) {
		var rows = typeof document.querySelectorAll === 'function' ? document.querySelectorAll('#gdd tr') : [];
		for (var i = 0; i < rows.length; i++) {
			var labelNode = rows[i].querySelector('.gdt1');
			var valueNode = rows[i].querySelector('.gdt2');
			if (!labelNode || !valueNode) continue;
			var label = (labelNode.textContent || '').trim();
			if (/^Posted:?$/i.test(label)) {
				posted = (valueNode.textContent || '').trim();
				break;
			}
		}
		if (!posted) {
			var gdd = typeof document.getElementById === 'function' ? document.getElementById('gdd') : null;
			if (gdd) {
				var match = (gdd.innerHTML || '').match(ehDownloadRegex.postedTime);
				if (match) posted = match[1];
			}
		}
	}
	postedTimeCache = posted;
	return postedTimeCache;
}

function isRecentGallery(now) {
	return isRecentGalleryAt(getPostedTime(), now === undefined ? Date.now() : now);
}

function isAncientGallery(now) {
	return isAncientGalleryAt(getPostedTime(), now === undefined ? Date.now() : now);
}

function isDonator(now) {
	var current = now === undefined ? Date.now() : now;
	if (donatorCache && current - donatorCache.timestamp < DONATOR_CACHE_TTL) {
		return donatorCache.value;
	}
	var value = false;
	try {
		if (typeof localStorage !== 'undefined' && localStorage) {
			value = Object.keys(localStorage).filter(function (elem) {
				return elem.indexOf('ehd-image-limits-') === 0;
			}).some(function (elem) {
				try {
					var curData = JSON.parse(localStorage.getItem(elem));
					return curData && curData.donatorPower;
				}
				catch (err) {
					console.error(err);
					return 0;
				}
			});
		}
	}
	catch (e) {
		value = false;
	}
	donatorCache = {
		value: value,
		timestamp: current
	};
	return value;
}

function isGPRequiredFrom(flags) {
	flags = flags || {};
	return !!(
		(flags.peak && !flags.recent && !flags.donator) ||
		(flags.ancient && flags.donator < 1)
	);
}

function isGPRequired(now) {
	return isGPRequiredFrom({
		peak: isInPeakHours(now === undefined ? undefined : new Date(now)),
		recent: isRecentGallery(now),
		ancient: isAncientGallery(now),
		donator: isDonator(now)
	});
}

export {
	DONATOR_CACHE_TTL,
	readGalleryMeta,
	getAverageRating,
	getPostedTime,
	isRecentGallery,
	isAncientGallery,
	isDonator,
	isGPRequired,
	isGPRequiredFrom,
	resetGalleryMetaCache,
	invalidateDonatorCache
};
