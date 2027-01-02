var DEFAULT_SETTINGS = {
	'thread-count': 5,
	'timeout': 300,
	'speed-detect': false,
	'speed-expired': 30,
	'speed-min': 5,
	'retry-count': 3,
	'number-images': false,
	'number-separator': '',
	'dir-name': '{subtitle} ',
	'file-name': '{subtitle} ',
	'compression-level': 0,
	'auto-favorite': false,
	'favorite-category': 0,
	'store-in-fs': false,
	'theme': 'auto',
	'language': 'auto',
	'gallery-title': 'default',
	'viewer-image': 'resample',
	'viewer-batch': 5,
	'viewer-zoom': true,
	'viewer-reading': 'single',
	'download-image': 'resample',
	'convert-image': 'none',
	'qr-filter': false,
	'panel-dock': 'br',
	'panel-expand-zoom': '1.25'
};
var SETTINGS_VERSION = 2;
var NUMERIC_SETTING_LIMITS = {
	'thread-count': { min: 1 },
	'timeout': { min: 0 },
	'speed-expired': { min: 1 },
	'speed-min': { min: 0 },
	'retry-count': { min: 1 },
	'compression-level': { min: 0, max: 9 },
	'favorite-category': { min: 0, max: 9 },
	'viewer-batch': { min: 1, max: 10 }
};
var FAVORITE_CATEGORY_MIN = 0;
var FAVORITE_CATEGORY_MAX = 9;
var DOWNLOAD_LIST_KEY = 'ehD-download-list';
var DOWNLOAD_LIST_VERSION = 1;
var DOWNLOAD_LIST_MAX_ITEMS = 200;
var DOWNLOAD_LIST_WRITE_THROTTLE = 250;
var PAGE_LIST_WINDOW_ROWS = 40;
var SPLIT_PAGE_WINDOW = 150;
var VIEWER_STRIP_WINDOW = 20;
var VIEWER_STRIP_ALL_LIMIT = 300;
var VIEWER_STRIP_LAZY_NEIGHBORS = 2;
var GALLERY_TITLE_MODES = ['default', 'japanese'];
var VIEWER_IMAGE_MODES = ['resample', 'full'];
var VIEWER_READING_MODES = ['single', 'continuous'];
var VIEWER_ZOOM_MIN = 1;
var VIEWER_ZOOM_MAX = 5;
var VIEWER_ZOOM_TOGGLE = 1.5;
var VIEWER_ZOOM_MIN_REACH = 2.5;
var VIEWER_ZOOM_WHEEL_K = 0.0015;
var VIEWER_SWIPE_THRESHOLD = 48;
var VIEWER_SWIPE_SLOP = 8;
var DOWNLOAD_IMAGE_MODES = ['resample', 'original'];
var IMAGE_CONVERT_MODES = ['none', 'jpeg', 'png'];
var PANEL_DOCK_MODES = ['tl', 'tr', 'bl', 'br'];
var PANEL_EXPAND_ZOOMS = ['1.25', '1.5'];
var IMAGE_CONVERT_JPEG_QUALITY = 0.92;
var VIEWER_IMAGE_CACHE_MAX_ENTRIES = 40;
var VIEWER_IMAGE_CACHE_MAX_BYTES = 100 * 1024 * 1024;
var VIEWER_IMAGE_CONCURRENCY = 3;
var VIEWER_IMAGE_MAX_AUTO_RETRIES = 2;
var VIEWER_IMAGE_RETRY_ATTEMPTS = 2;
var VIEWER_IMAGE_RETRY_DELAY_MS = 300;
var ACCOUNT_STRIP_AUTO_HIDE_MS = 7000;
var FS_STREAM_THRESHOLD_MB = 200;
var LARGE_GALLERY_WARN_MB = 300;
var LARGE_GALLERY_WARN_PAGES = 500;
var ESTIMATED_PAGE_SIZE_MB = 2.5;
var ZIP_PART_MAX_BYTES = 768 * 1024 * 1024;
var ZIP_PART_URL_REVOKE_MS = 60000;
var PAGE_LIST_CACHE_MAX_ENTRIES = 40;
var PAGE_THUMB_LOAD_DELAY_MS = 2000;
var QR_FILTER_MAX_DIMENSION = 1024;
var QR_FILTER_CHUNK_DELAY_MS = 120;

var IMAGE_MIME_PREFIXES = new Set(['image', 'jpg', 'jpeg', 'gif', 'png', 'bmp', 'tif', 'tiff', 'webp', 'apng']);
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
	FAVORITE_CATEGORY_MIN,
	FAVORITE_CATEGORY_MAX,
	DOWNLOAD_LIST_KEY,
	DOWNLOAD_LIST_VERSION,
	DOWNLOAD_LIST_MAX_ITEMS,
	DOWNLOAD_LIST_WRITE_THROTTLE,
	PAGE_LIST_WINDOW_ROWS,
	SPLIT_PAGE_WINDOW,
	VIEWER_STRIP_WINDOW,
	VIEWER_STRIP_ALL_LIMIT,
	VIEWER_STRIP_LAZY_NEIGHBORS,
	GALLERY_TITLE_MODES,
	VIEWER_IMAGE_MODES,
	VIEWER_READING_MODES,
	VIEWER_ZOOM_MIN,
	VIEWER_ZOOM_MAX,
	VIEWER_ZOOM_TOGGLE,
	VIEWER_ZOOM_MIN_REACH,
	VIEWER_ZOOM_WHEEL_K,
	VIEWER_SWIPE_THRESHOLD,
	VIEWER_SWIPE_SLOP,
	DOWNLOAD_IMAGE_MODES,
	IMAGE_CONVERT_MODES,
	PANEL_DOCK_MODES,
	PANEL_EXPAND_ZOOMS,
	IMAGE_CONVERT_JPEG_QUALITY,
	VIEWER_IMAGE_CACHE_MAX_ENTRIES,
	VIEWER_IMAGE_CACHE_MAX_BYTES,
	VIEWER_IMAGE_CONCURRENCY,
	VIEWER_IMAGE_MAX_AUTO_RETRIES,
	VIEWER_IMAGE_RETRY_ATTEMPTS,
	VIEWER_IMAGE_RETRY_DELAY_MS,
	ACCOUNT_STRIP_AUTO_HIDE_MS,
	FS_STREAM_THRESHOLD_MB,
	LARGE_GALLERY_WARN_MB,
	LARGE_GALLERY_WARN_PAGES,
	ESTIMATED_PAGE_SIZE_MB,
	ZIP_PART_MAX_BYTES,
	ZIP_PART_URL_REVOKE_MS,
	PAGE_LIST_CACHE_MAX_ENTRIES,
	PAGE_THUMB_LOAD_DELAY_MS,
	QR_FILTER_MAX_DIMENSION,
	QR_FILTER_CHUNK_DELAY_MS,
	IMAGE_MIME_PREFIXES,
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
