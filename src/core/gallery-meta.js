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

function getGlobalDocument() {
	return typeof document !== 'undefined' ? document : null;
}

function readLoginState(globalDoc) {
	var cookieText = (globalDoc && globalDoc.cookie) || '';
	var cookieMatch = cookieText.match(/(?:^|;\s*)ipb_member_id=(\d+)/);
	var apiuid = cookieMatch ? Number(cookieMatch[1]) : -1;
	var loggedIn = apiuid !== -1;
	if (!loggedIn && globalDoc && typeof globalDoc.getElementById === 'function') {
		var nav = globalDoc.getElementById('nb');
		if (nav) {
			var navText = nav.textContent || '';
			if (navText.indexOf('Settings') >= 0 || navText.indexOf('Logout') >= 0 ||
				(typeof nav.querySelector === 'function' && nav.querySelector('a[href*="uconfig.php"]'))) {
				loggedIn = true;
			}
		}
	}
	return { apiuid: apiuid, loggedIn: loggedIn };
}

function readGalleryMeta(doc) {
	var globalDoc = getGlobalDocument();
	var target = doc || globalDoc;
	if (target && target !== globalDoc) {
		var login = readLoginState(globalDoc);
		var ratingEl = typeof target.getElementById === 'function' ? target.getElementById('rating_label') : null;
		var averageRating = ratingEl ? (ratingEl.textContent.match(/[\d.]+/) || [''])[0] : '';
		var pathMatch = (target.location && target.location.pathname || '').match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
		return {
			gid: pathMatch[1] || '',
			token: pathMatch[2] || '',
			apiuid: login.apiuid,
			loggedIn: login.loggedIn,
			averageRating: averageRating
		};
	}
	if (galleryMeta) return galleryMeta;
	var pathMatchLive = (typeof location !== 'undefined' && location.pathname || '').match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
	var loginLive = readLoginState(globalDoc);
	var ratingElLive = (globalDoc && typeof globalDoc.getElementById === 'function')
		? globalDoc.getElementById('rating_label')
		: null;
	var averageRatingLive = ratingElLive ? (ratingElLive.textContent.match(/[\d.]+/) || [''])[0] : '';
	galleryMeta = {
		gid: pathMatchLive[1] || '',
		token: pathMatchLive[2] || '',
		apiuid: loginLive.apiuid,
		loggedIn: loginLive.loggedIn,
		averageRating: averageRatingLive
	};
	return galleryMeta;
}

function getAverageRating(doc) {
	return readGalleryMeta(doc).averageRating;
}

function readPostedTimeFromDoc(doc) {
	var posted = '';
	if (!doc) return posted;
	var rows = typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll('#gdd tr') : [];
	for (var i = 0; i < rows.length; i++) {
		var labelNode = rows[i].querySelector('.gdt1');
		var valueNode = rows[i].querySelector('.gdt2');
		if (!labelNode || !valueNode) continue;
		var label = (labelNode.textContent || '').trim();
		if (/^(?:Posted|发布于|發佈於|发布时间|發佈時間|投稿日|投稿時間|Publicado|Publié|Veröffentlicht|Опубликовано|게시)[:：]?$/i.test(label)) {
			posted = (valueNode.textContent || '').trim();
			break;
		}
	}
	if (!posted) {
		var gdd = typeof doc.getElementById === 'function' ? doc.getElementById('gdd') : null;
		if (gdd) {
			var match = (gdd.innerHTML || '').match(ehDownloadRegex.postedTime) ||
				(gdd.innerHTML || '').match(/<td[^>]*>(?:Posted|发布于|發佈於|发布时间|發佈時間|投稿日|投稿時間|Publicado|Publié|Veröffentlicht|Опубликовано|게시)[:：]?<\/td>\s*<td[^>]*>(.*?)<\/td>/i);
			if (match) posted = match[1];
		}
	}
	return posted;
}

function getPostedTime(doc) {
	var globalDoc = getGlobalDocument();
	if (doc && doc !== globalDoc) return readPostedTimeFromDoc(doc);
	if (postedTimeCache !== null) return postedTimeCache;
	postedTimeCache = readPostedTimeFromDoc(globalDoc);
	return postedTimeCache;
}

function isRecentGallery(now, postedTime) {
	var current = now === undefined ? Date.now() : now;
	var posted = postedTime !== undefined ? postedTime : getPostedTime();
	return isRecentGalleryAt(posted, current);
}

function isAncientGallery(now, postedTime) {
	var current = now === undefined ? Date.now() : now;
	var posted = postedTime !== undefined ? postedTime : getPostedTime();
	return isAncientGalleryAt(posted, current);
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

function isGPRequired(now, postedTime) {
	var current = now === undefined ? Date.now() : now;
	var posted = postedTime !== undefined ? postedTime : getPostedTime();
	return isGPRequiredFrom({
		peak: isInPeakHours(now === undefined ? undefined : new Date(now)),
		recent: isRecentGalleryAt(posted, current),
		ancient: isAncientGalleryAt(posted, current),
		donator: isDonator(current)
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
