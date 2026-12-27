var DEFAULT_SETTINGS = {
	'thread-count': 5,
	'timeout': 300,
	'speed-detect': false,
	'speed-expired': 30,
	'speed-min': 5,
	'retry-count': 3,
	'delay-request': 0,
	'number-images': false,
	'number-separator': '：',
	'number-real-index': false,
	'number-auto-retry': false,
	'auto-download-cancel': true,
	'dir-name': '',
	'file-name': '',
	'recheck-file-name': false,
	'ignore-torrent': false,
	'status-in-title': 'never',
	'hide-image-limits': false,
	'hide-estimated-cost': false,
	'actions-sticky': true,
	'compression-level': 0,
	'file-descriptor': false,
	'force-resized': false,
	'never-new-url': false,
	'never-send-nl': false,
	'never-warn-peak-hours': false,
	'never-warn-limits': false,
	'never-warn-large-gallery': false,
	'store-in-fs': false,
	'fs-size': 200,
	'play-silent-music': false,
	'save-info': 'file',
	'save-info-list': ['title', 'metas', 'uploader-comment', 'page-links'],
	'replace-with-full-width': false,
	'force-pause': false,
	'save-as-cbz': false,
	'pass-cookies': false,
	'force-as-login': false,
	'original-download-domain': '',
	'checksum': true,
	'patch-tm-serialized-gm-xhr': false,
	'language': 'zh-CN',
	'theme': 'auto'
};
var SETTINGS_VERSION = 1;
var NUMERIC_SETTING_LIMITS = {
	'thread-count': { min: 1 },
	'timeout': { min: 0 },
	'speed-expired': { min: 1 },
	'speed-min': { min: 0 },
	'retry-count': { min: 1 },
	'delay-request': { min: 0 },
	'compression-level': { min: 0, max: 9 },
	'fs-size': { min: 0 }
};

var IMAGE_MIME_PREFIXES = new Set(['image', 'jpg', 'jpeg', 'gif', 'png', 'bmp', 'tif', 'tiff', 'webp', 'apng']);
var ERROR_RESPONSE_BYTES = {
	FORBIDDEN_ACCESS_DENIED: 925,
	FORBIDDEN_ERROR_403: 28,
	QUOTA_EXHENTAI: 142,
	QUOTA_G_E_HENTAI: 144,
	BANDWIDTH_EXCEEDED_509: 28658,
	QUOTA_NO_GP: 102,
	QUOTA_PEAK_GP: 93
};
var FORBIDDEN_RESPONSE_BYTES = new Set([925, 28]);
var QUOTA_RESPONSE_BYTES = new Set([142, 144, 28658, 102, 93]);
var QUOTA_RESPONSE_PATTERNS = [
	'You have exceeded your image viewing limits',
	'do not have sufficient GP to buy',
	'requires GP, and you do not have enough'
];
var IP_BAN_PATTERN = 'Your IP address has been temporarily banned';
var ACCOUNT_SUSPENDED_PATTERN = 'as your account has been suspended';
var RESOLUTION_COST = {
	0: 1,
	1: 1,
	2: 1,
	3: 1,
	4: 3,
	5: 5
};
var DAY_MS = 24 * 60 * 60 * 1000;
var RECENT_GALLERY_DAYS = 90;
var ANCIENT_GALLERY_DAYS = 365;
var LIMITS_CACHE_TTL = 30000;
var LIMITS_MAX_RETRIES = 1;
var RESOLUTION_CACHE_TTL = 3600e3;
var RESOLUTION_MAX_RETRIES = 1;

export {
	DEFAULT_SETTINGS,
	SETTINGS_VERSION,
	NUMERIC_SETTING_LIMITS,
	IMAGE_MIME_PREFIXES,
	ERROR_RESPONSE_BYTES,
	FORBIDDEN_RESPONSE_BYTES,
	QUOTA_RESPONSE_BYTES,
	QUOTA_RESPONSE_PATTERNS,
	IP_BAN_PATTERN,
	ACCOUNT_SUSPENDED_PATTERN,
	RESOLUTION_COST,
	DAY_MS,
	RECENT_GALLERY_DAYS,
	ANCIENT_GALLERY_DAYS,
	LIMITS_CACHE_TTL,
	LIMITS_MAX_RETRIES,
	RESOLUTION_CACHE_TTL,
	RESOLUTION_MAX_RETRIES
};
