import JSZip from 'jszip';

export var state = {
	downloadId: 0,
	isDownloading: false,
	isPausing: false,
	isSaving: false,
	results: new Map(),
	savedPages: new Set(),
	inFlight: new Set(),
	retryCount: [],
	failed: new Set(),
	userAborted: new Set(),
	imageList: [],
	pageURLs: [],
	pagesRange: [],
	totalCount: 0,
	downloadedCount: 0,
	failedCount: 0,
	dirName: '',
	fileName: '',
	zip: null,
	zipLegacy: false,
	progressTable: null,
	fetchThread: [],
	fetchPagesHandle: null,
	getAllPagesURLFin: false,
	pendingQueue: [],
	nextSlotTime: 0,
	limitsTimer: null,
	limitsLoading: false,
	limitsRequestHandle: null,
	resolutionSettingCache: null,
	resolutionLoading: false,
	sharedTextDecoder: null,
	cachedFileSize: null,
	pendingSaveHandlePromise: null,
	emptyAudio: null,
	serializedRequestPatched: false,
	visibleState: true,
	needNumberImages: false,
	isTor: false,
	autoRetryRounds: 0,
	autoRetried: new Set(),
	cancelRequested: false,
	currentItemId: null,
	currentContext: null,
	currentOptions: null,
	galleryInfo: null,
	zipMeta: null,
	legacyMetaNames: [],
	activity: { kind: 'idle' },
	pageStates: [],
	downloadedBytes: 0,
	speeds: {},
	pauseActions: null,
	get status() {
		if (this.isSaving) return 'saving';
		if (!this.isDownloading) return 'idle';
		return this.isPausing ? 'pausing' : 'downloading';
	}
};

export function resetDownloadState() {
	state.downloadId++;
	state.isDownloading = false;
	state.isPausing = false;
	state.isSaving = false;
	state.results.clear();
	state.savedPages.clear();
	state.inFlight.clear();
	state.retryCount = [];
	state.failed.clear();
	state.userAborted.clear();
	state.imageList = [];
	state.pageURLs = [];
	state.pagesRange = [];
	state.totalCount = 0;
	state.downloadedCount = 0;
	state.failedCount = 0;
	state.dirName = '';
	state.fileName = '';
	state.zip = new JSZip();
	state.zipLegacy = false;
	state.progressTable = null;
	state.fetchThread = [];
	state.fetchPagesHandle = null;
	state.getAllPagesURLFin = false;
	state.pendingQueue = [];
	state.nextSlotTime = 0;
	state.autoRetryRounds = 0;
	state.autoRetried.clear();
	state.cancelRequested = false;
	state.galleryInfo = null;
	state.zipMeta = null;
	state.legacyMetaNames = [];
	state.activity = { kind: 'idle' };
	state.pageStates = [];
	state.downloadedBytes = 0;
	state.speeds = {};
	state.pauseActions = null;
}

export function isActive() {
	return state.isDownloading;
}

export function isPageDone(index) {
	return state.results.has(index) || state.savedPages.has(index);
}
