import { ehDownloadRegex } from '../regex.js';
import { escapeHTML } from '../html-entities.js';
import { t } from '../../i18n/index.js';
import { updateProgress } from '../../ui/progress-table.js';

function createDownloadHelpers(deps) {
	deps = deps || {};
	var getImageList = deps.getImageList || function () { return []; };
	var getSetting = deps.getSetting || function () { return {}; };
	var getRetryCount = deps.getRetryCount || function () { return []; };
	var getDialog = deps.getDialog || function () { return null; };
	var getPauseButton = deps.getPauseButton || function () { return null; };

	function logImage(index, tag, res, requestURL) {
		var item = getImageList()[index] || {};
		console.log('[EHD] #' + (index + 1) + ': ' + tag);
		console.log('[EHD] #' + (index + 1) + ': RealIndex >', item['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
	}

	function markFailed(nodeList, text, cls) {
		updateProgress(nodeList, {
			status: text,
			progress: '0',
			progressText: '',
			class: cls || 'ehD-pt-warning'
		});
	}

	function markSucceeded(nodeList, index) {
		var item = getImageList()[index] || {};
		updateProgress(nodeList, {
			name: '#' + item['realIndex'] + ': ' + item['imageName'],
			status: t('progress.success'),
			progress: '1',
			progressText: '100%',
			class: 'ehD-pt-succeed'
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
		updateProgress(nodeList, {
			status: t('progress.retryingPage', { current: counts[index], max: getSetting()['retry-count'] }),
			progress: '',
			progressText: '',
			class: 'ehD-pt-warning'
		});
	}

	function showPauseActions(options) {
		options = options || {};
		var dialog = getDialog();
		var pauseButton = getPauseButton();
		var pauseParent = pauseButton && pauseButton.parentNode;
		var actionsNode = pauseParent && pauseParent !== dialog && pauseParent.parentNode === dialog
			? pauseParent
			: pauseButton;
		if (actionsNode && dialog.contains(actionsNode)) {
			dialog.removeChild(actionsNode);
		}

		var actionNodes = [];
		var resetButton = null;
		if (options.resetLink) {
			resetButton = document.createElement('a');
			resetButton.innerHTML = '<button>' + escapeHTML(t('dialog.resetLimits')) + '</button>';
			resetButton.setAttribute('href', options.resetLink);
			resetButton.setAttribute('target', '_blank');
			dialog.appendChild(resetButton);
			actionNodes.push(resetButton);
		}

		var continueButton = document.createElement('button');
		continueButton.textContent = t('dialog.continueDownload');
		continueButton.addEventListener('click', function () {
			actionNodes.forEach(function (node) {
				if (dialog.contains(node)) dialog.removeChild(node);
			});
			if (actionsNode) dialog.appendChild(actionsNode);
			if (typeof options.onContinue === 'function') options.onContinue();
		});
		dialog.appendChild(continueButton);
		actionNodes.push(continueButton);

		var cancelButton = document.createElement('button');
		cancelButton.textContent = t('dialog.cancelDownload');
		cancelButton.addEventListener('click', function () {
			actionNodes.forEach(function (node) {
				if (dialog.contains(node)) dialog.removeChild(node);
			});
			if (typeof options.onCancel === 'function') options.onCancel();
		});
		dialog.appendChild(cancelButton);
		actionNodes.push(cancelButton);

		return {
			resetButton: resetButton,
			continueButton: continueButton,
			cancelButton: cancelButton
		};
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
