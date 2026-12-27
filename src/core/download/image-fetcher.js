import { t } from '../../i18n/index.js';
import { ehDownloadRegex } from '../regex.js';
import { parseImageUrl } from '../parse/image-url.js';
import { getSha1Checksum as defaultGetSha1Checksum } from '../checksum.js';

function createImageResponseHandlers(deps) {
	deps = deps || {};
	var getImageList = deps.getImageList || function () { return []; };
	var getSetting = deps.getSetting || function () { return {}; };
	var getIsPausing = deps.getIsPausing || function () { return false; };
	var setIsDownloading = deps.setIsDownloading || function () {};
	var setIsPausing = deps.setIsPausing || function () {};
	var incrementFailedCount = deps.incrementFailedCount || function () {};
	var decrementFetchCount = deps.decrementFetchCount || function () {};
	var getEmptyAudio = deps.getEmptyAudio || function () { return null; };
	var logImage = deps.logImage || function () {};
	var markFailed = deps.markFailed || function () {};
	var markSucceeded = deps.markSucceeded || function () {};
	var updateProgress = deps.updateProgress || function () {};
	var releaseResponse = deps.releaseResponse || function () {};
	var failedFetching = deps.failedFetching || function () {};
	var storeRes = deps.storeRes || function () {};
	var getPageData = deps.getPageData || function () {};
	var saveDownloaded = deps.saveDownloaded || function () {};
	var insertCloseButton = deps.insertCloseButton || function () {};
	var abortAllRequests = deps.abortAllRequests || function () {};
	var loadImageLimits = deps.loadImageLimits || function () {};
	var updateTotalStatus = deps.updateTotalStatus || function () {};
	var pushDialog = deps.pushDialog || function () {};
	var initProgressTable = deps.initProgressTable || function () {};
	var checkFailed = deps.checkFailed || function () {};
	var showPauseActions = deps.showPauseActions || function () {};
	var confirmDialog = deps.confirm || function () { return false; };
	var alertDialog = deps.alert || function () {};
	var openWindow = deps.openWindow || function () {};
	var getSafeName = deps.getSafeName || function (name) { return name; };
	var getSha1Checksum = deps.getSha1Checksum || defaultGetSha1Checksum;
	var hasCrypto = deps.hasCrypto || function () { return typeof crypto !== 'undefined'; };
	var getDownloadId = deps.getDownloadId || function () { return 0; };

	function handleEmpty(ctx) {
		var res = ctx.res;
		logImage(ctx.index, 'Empty Response (See: https://github.com/ccloli/E-Hentai-Downloader/issues/16 )', res, ctx.requestURL);
		markFailed(ctx.nodeList, t('progress.failed.empty'), 'ehD-pt-warning');
		releaseResponse(res);
		return failedFetching(ctx.index, ctx.nodeList);
	}

	function handleForbidden(ctx, classification) {
		var res = ctx.res;
		var tag = classification.reason === 'access-denied' ? '403 Access Denied' : 'An error has occurred. (403)';
		logImage(ctx.index, tag, res, ctx.requestURL);
		markFailed(ctx.nodeList, t('progress.failed.403'), 'ehD-pt-warning');
		releaseResponse(res);
		return failedFetching(ctx.index, ctx.nodeList, true);
	}

	function handleQuota(ctx) {
		var res = ctx.res;
		var index = ctx.index;
		var nodeList = ctx.nodeList;
		var myId = ctx.downloadId !== undefined ? ctx.downloadId : getDownloadId();
		logImage(index, 'Exceed Image Viewing Limits / 509 Bandwidth Exceeded', res, ctx.requestURL);
		markFailed(nodeList, t('progress.failed.quota'), 'ehD-pt-failed');
		releaseResponse(res);

		incrementFailedCount(index);
		decrementFetchCount(index);
		updateTotalStatus();

		if (getIsPausing()) return;

		pushDialog(t('dialog.quotaExceeded'));
		setIsPausing(true);
		updateTotalStatus();
		var emptyAudio = getEmptyAudio();
		if (emptyAudio) {
			emptyAudio.pause();
		}

		if (confirmDialog(t('dialog.quotaConfirm'))) {
			openWindow('https://e-hentai.org/home.php');
		}

		showPauseActions({
			resetLink: 'https://e-hentai.org/home.php',
			onContinue: function () {
				if (myId !== getDownloadId()) return;
				setIsPausing(false);
				initProgressTable();
				checkFailed();
			},
			onCancel: function () {
				if (myId !== getDownloadId()) return;
				setIsPausing(false);
				setIsDownloading(false);
				abortAllRequests();
				if (getSetting()['auto-download-cancel'] || confirmDialog(t('dialog.quotaCancelConfirm'))) {
					saveDownloaded();
				}
				else {
					insertCloseButton();
				}
				loadImageLimits(true);
			}
		});
	}

	function handleIpBanned(ctx, classification) {
		var res = ctx.res;
		var index = ctx.index;
		var nodeList = ctx.nodeList;
		var myId = ctx.downloadId !== undefined ? ctx.downloadId : getDownloadId();
		logImage(index, 'IP address banned', res, ctx.requestURL);
		markFailed(nodeList, t('progress.failed.ipBanned'), 'ehD-pt-failed');
		releaseResponse(res);

		incrementFailedCount(index);
		decrementFetchCount(index);
		updateTotalStatus();

		if (getIsPausing()) return;

		pushDialog(t('dialog.ipBanned'));
		setIsPausing(true);
		updateTotalStatus();
		var emptyAudio = getEmptyAudio();
		if (emptyAudio) {
			emptyAudio.pause();
		}

		var expiredTime = classification.expires;
		alertDialog(t('dialog.ipBannedAlert') + (expiredTime ? '\n' + expiredTime[0] : ''));

		showPauseActions({
			onContinue: function () {
				if (myId !== getDownloadId()) return;
				setIsPausing(false);
				initProgressTable();
				checkFailed();
			},
			onCancel: function () {
				if (myId !== getDownloadId()) return;
				setIsPausing(false);
				setIsDownloading(false);
				abortAllRequests();
				if (getSetting()['auto-download-cancel'] || confirmDialog(t('dialog.saveDownloadedConfirm'))) {
					saveDownloaded();
				}
				else {
					insertCloseButton();
				}
				loadImageLimits(true);
			}
		});
	}

	function handleSuspended(ctx) {
		var res = ctx.res;
		var index = ctx.index;
		var nodeList = ctx.nodeList;
		logImage(index, 'Account Suspended', res, ctx.requestURL);
		markFailed(nodeList, t('progress.failed.suspended'), 'ehD-pt-failed');
		releaseResponse(res);

		if (getSetting()['force-resized'] || confirmDialog(t('dialog.suspendedConfirm'))) {
			getSetting()['force-resized'] = true;
			getPageData(index);
			return;
		}

		setIsDownloading(false);
		abortAllRequests();
		if (getSetting()['auto-download-cancel'] || confirmDialog(t('dialog.saveDownloadedConfirm'))) {
			saveDownloaded();
		}
		else {
			insertCloseButton();
		}
		loadImageLimits(true);
	}

	function handleBadStatus(ctx) {
		var res = ctx.res;
		var is404 = res.status === 404;
		logImage(ctx.index, 'Wrong Response Status (' + res.status + ')', res, ctx.requestURL);
		markFailed(ctx.nodeList, t('progress.failed.status', { status: res.status }), 'ehD-pt-warning');
		releaseResponse(res);
		return failedFetching(ctx.index, ctx.nodeList, is404);
	}

	function handleBadMime(ctx) {
		var res = ctx.res;
		logImage(ctx.index, 'Wrong Content-Type', res, ctx.requestURL);
		markFailed(ctx.nodeList, t('progress.failed.mime'), 'ehD-pt-warning');
		releaseResponse(res);
		return failedFetching(ctx.index, ctx.nodeList);
	}

	function handleOk(ctx) {
		var index = ctx.index;
		var nodeList = ctx.nodeList;
		var res = ctx.res;
		var requestURL = ctx.requestURL;
		var response = ctx.response;
		var imageList = getImageList();
		var setting = getSetting();
		var myId = ctx.downloadId !== undefined ? ctx.downloadId : getDownloadId();

		// logs in #80 shows sometimes it didn't match the regex, but cannot reproduce right now
		try {
			var imageName = imageList[index]['imageName'];
			if (ehDownloadRegex.resFileName.test(res.responseHeaders)) {
				imageName = getSafeName(res.responseHeaders.match(ehDownloadRegex.resFileName)[1].trim());
			} else {
				var fileNameFromUrl = (res.finalUrl || requestURL).split('/').pop().split('?').shift();
				// TODO: enum all image file extensions? at least blocks fullimg.php
				if (fileNameFromUrl.indexOf('.') > 0 && fileNameFromUrl.indexOf('.php') < 0) {
					imageName = getSafeName(fileNameFromUrl);
				} else {
					imageName = imageList[index]['imageName'];
				}
			}
			imageList[index]['_imageName'] = imageList[index]['imageName'] = imageName;
		}
		catch (error) {
			logImage(index, 'Parse file name failed', res, requestURL);
			imageList[index]['_imageName'] = imageList[index]['imageName'];
		}

		if (setting['checksum'] && hasCrypto()) {
			var parsedImageUrl = parseImageUrl(res.finalUrl || requestURL);
			// full sha1
			var checksum = parsedImageUrl.sha1;
			if (!checksum) {
				var parsedPageUrl = imageList[index]['pageURL'].match(ehDownloadRegex.pageUrlParse) || [];
				// segment sha1, only has the first 10 chars
				checksum = parsedPageUrl[1];
			}

			if (checksum) {
				updateProgress(nodeList, {
					name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
					status: t('progress.verifying'),
					progress: '1',
					progressText: '100%',
				});

				getSha1Checksum(response).then(function (hash) {
					if (myId !== getDownloadId()) {
						releaseResponse(res);
						response = null;
						return;
					}
					// required to be matched at start
					// hash may be null, which may because the browser doesn't support it
					if (!hash) {
						logImage(index, 'Checksum is empty', res, requestURL);
						console.log('[EHD] #' + (index + 1) + ': Expected Checksum >', checksum, ' | Actual Checksum >', hash);
						// do not throw error for such case?
					} else if (hash.indexOf(checksum) !== 0) {
						logImage(index, 'Checksum mismatch', res, requestURL);
						console.log('[EHD] #' + (index + 1) + ': Expected Checksum >', checksum, ' | Actual Checksum >', hash);

						markFailed(nodeList, t('progress.failed.checksumMismatch'), 'ehD-pt-warning');
						releaseResponse(res);
						response = null;
						return failedFetching(index, nodeList);
					}

					markSucceeded(nodeList, index);
					storeRes(response, index);
					releaseResponse(res);
					response = null;
				}).catch(function (error) {
					if (myId !== getDownloadId()) {
						releaseResponse(res);
						response = null;
						return;
					}
					logImage(index, 'Checksum failed', res, requestURL);
					console.error(error);

					markFailed(nodeList, t('progress.failed.checksumError'), 'ehD-pt-failed');
					releaseResponse(res);
					return failedFetching(index, nodeList);
				});
				return;
			}
		}

		markSucceeded(nodeList, index);
		storeRes(response, index);
		releaseResponse(res);
		response = null;
	}

	function handleUnknownError(ctx, error) {
		var res = ctx.res;
		logImage(ctx.index, 'Unknown Error (Please send feedback)', res, ctx.requestURL);
		console.error(error);
		markFailed(ctx.nodeList, t('progress.failed.unknown'), 'ehD-pt-failed');
		releaseResponse(res);
		return failedFetching(ctx.index, ctx.nodeList);
	}

	function handle(classification, ctx) {
		switch (classification.kind) {
			case 'empty':
				return handleEmpty(ctx);
			case 'forbidden':
				return handleForbidden(ctx, classification);
			case 'quota':
				return handleQuota(ctx);
			case 'ip-banned':
				return handleIpBanned(ctx, classification);
			case 'suspended':
				return handleSuspended(ctx);
			case 'bad-status':
				return handleBadStatus(ctx);
			case 'bad-mime':
				return handleBadMime(ctx);
			case 'ok':
			default:
				return handleOk(ctx);
		}
	}

	return {
		handle: handle,
		handleEmpty: handleEmpty,
		handleForbidden: handleForbidden,
		handleQuota: handleQuota,
		handleIpBanned: handleIpBanned,
		handleSuspended: handleSuspended,
		handleBadStatus: handleBadStatus,
		handleBadMime: handleBadMime,
		handleOk: handleOk,
		handleUnknownError: handleUnknownError
	};
}

export { createImageResponseHandlers };
