import { requestFrame } from './raf.js';

function appendTextWithBreaks(parent, str) {
	var text = str == null ? '' : String(str);
	var lines = text.split('\n');
	for (var i = 0; i < lines.length; i++) {
		if (i > 0) parent.appendChild(document.createElement('br'));
		if (lines[i] !== '') parent.appendChild(document.createTextNode(lines[i]));
	}
}

function createDialogController(deps) {
	deps = deps || {};
	var getDialog = deps.getDialog || function () { return null; };
	var getPauseButton = deps.getPauseButton || function () { return null; };
	var frameRequest = deps.requestAnimationFrame || requestFrame;
	var stickToBottom = true;
	var scrollFrame = null;
	var boundDialog = null;

	function isNearBottom(dialog) {
		return dialog.clientHeight + dialog.scrollTop >= dialog.scrollHeight - 5;
	}

	function handleScroll() {
		var dialog = getDialog();
		if (!dialog) return;
		stickToBottom = isNearBottom(dialog);
	}

	function bindScroll() {
		var dialog = getDialog();
		if (!dialog || dialog === boundDialog) return;
		boundDialog = dialog;
		dialog.addEventListener('scroll', handleScroll, { passive: true });
	}

	function scrollToBottom() {
		var dialog = getDialog();
		if (!dialog) return;
		stickToBottom = true;
		dialog.scrollTop = dialog.scrollHeight;
	}

	function scheduleScrollToBottom() {
		if (scrollFrame !== null) return;
		scrollFrame = frameRequest(function () {
			scrollFrame = null;
			if (!stickToBottom) return;
			var dialog = getDialog();
			if (!dialog) return;
			dialog.scrollTop = dialog.scrollHeight;
		});
	}

	function appendNode(node) {
		var dialog = getDialog();
		if (!dialog || !node) return;
		var pauseButton = getPauseButton();
		var anchor = pauseButton && pauseButton.parentNode;
		if (anchor && anchor !== dialog && anchor.parentNode === dialog) {
			dialog.insertBefore(node, anchor);
		}
		else if (anchor === dialog) {
			dialog.insertBefore(node, pauseButton);
		}
		else {
			dialog.appendChild(node);
		}
	}

	function pushText(str) {
		var dialog = getDialog();
		if (!dialog) return;
		bindScroll();
		var span = document.createElement('span');
		appendTextWithBreaks(span, str);
		appendNode(span);
		scheduleScrollToBottom();
	}

	function pushHTML(html) {
		var dialog = getDialog();
		if (!dialog) return;
		bindScroll();
		var span = document.createElement('span');
		span.innerHTML = html == null ? '' : String(html);
		appendNode(span);
		scheduleScrollToBottom();
	}

	function resetScrollState() {
		stickToBottom = true;
	}

	bindScroll();

	return {
		pushText: pushText,
		pushHTML: pushHTML,
		appendNode: appendNode,
		scrollToBottom: scrollToBottom,
		scheduleScrollToBottom: scheduleScrollToBottom,
		resetScrollState: resetScrollState,
		isStickToBottom: function () { return stickToBottom; }
	};
}

export { appendTextWithBreaks, createDialogController };
