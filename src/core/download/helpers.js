import { ehDownloadRegex } from '../regex.js';
import { t } from '../../i18n/index.js';
import { updateProgress } from '../../ui/progress-table.js';

function createDownloadHelpers(deps) {
	deps = deps || {};
	var getImageList = deps.getImageList || function () { return []; };
	var getSetting = deps.getSetting || function () { return {}; };
	var getRetryCount = deps.getRetryCount || function () { return []; };
	var setPauseActions = deps.setPauseActions || function () {};
	var log = deps.log || function () {};

	function logImage(index, tag, res, requestURL) {
		var item = getImageList()[index] || {};
		console.log('[EHD] #' + (index + 1) + ': ' + tag);
		console.log('[EHD] #' + (index + 1) + ': RealIndex >', item['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
	}

	function markFailed(nodeList, text, cls) {
		var index = nodeList && nodeList.index !== undefined ? nodeList.index : -1;
		var item = index >= 0 ? (getImageList()[index] || {}) : {};
		log('log.page.failed', { page: item.realIndex || (index >= 0 ? index + 1 : '?'), reason: text }, 'error');
		updateProgress(nodeList, {
			status: text,
			progress: '0',
			progressText: '',
			class: cls || 'ehD-pt-warning',
			state: 'failed',
			error: text
		});
	}

	function markSucceeded(nodeList, index) {
		var item = getImageList()[index] || {};
		var alreadyDone = !!(nodeList && nodeList.current && nodeList.current.className && nodeList.current.className.indexOf('ehD-pt-succeed') >= 0);
		if (!alreadyDone) log('log.page.done', { page: item.realIndex || (index + 1), name: item.imageName || '' }, 'success');
		updateProgress(nodeList, {
			name: '#' + item['realIndex'] + ': ' + item['imageName'],
			status: t('progress.success'),
			progress: '1',
			progressText: '100%',
			class: 'ehD-pt-succeed',
			state: 'done'
		});
	}

	function updateFinalURL(index, res) {
		var list = getImageList();
		if (ehDownloadRegex.originalImagePattern.test(list[index]['imageURL']) && list[index]['imageURL'] !== res.finalUrl) {
			list[index]['imageFinalURL'] = res.finalUrl;
		}
	}

	function retryPageFetch(nodeList, index) {
		var counts = getRetryCount();
		counts[index]++;
		var item = getImageList()[index] || {};
		log('log.page.retry', { page: item.realIndex || (index + 1), current: counts[index], max: getSetting()['retry-count'] }, 'warn');
		updateProgress(nodeList, {
			status: t('progress.retryingPage', { current: counts[index], max: getSetting()['retry-count'] }),
			progress: '',
			progressText: '',
			class: 'ehD-pt-warning',
			state: 'retrying',
			retry: counts[index]
		});
	}

	function showPauseActions(options) {
		options = options || {};
		setPauseActions({
			resetLink: options.resetLink || '',
			message: options.message || '',
			onContinue: options.onContinue || function () {},
			onCancel: options.onCancel || function () {}
		});
	}

	return {
		logImage: logImage,
		markFailed: markFailed,
		markSucceeded: markSucceeded,
		updateFinalURL: updateFinalURL,
		retryPageFetch: retryPageFetch,
		showPauseActions: showPauseActions
	};
}

export { updateProgress, createDownloadHelpers };
