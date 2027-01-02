import { t, LANGUAGES, AUTO_LANGUAGE } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, round, fmtNum, formatTime, addListState } from './format.js';
import { createAddFlow } from './add-flow.js';
import { createLongPress } from './long-press.js';
import { renderCurrentTab } from './panel-current.js';
import { renderListingTab } from './panel-listing.js';
import { renderListTab, renderListItems, renderListFooter } from './panel-list.js';
import { renderSettingsTab, renderMetaMenu } from './panel-settings.js';
import { spriteInnerHtml, sharedThumbUrls, isSheetThumb, renderCoverThumb } from './thumb.js';
import { normalizeSetting, THEMES } from '../core/settings.js';
import { getGalleryDisplayTitle } from '../core/gallery-title.js';
import { applyRangeSelection, togglePageSelection } from '../core/download-list.js';
import { SPLIT_PAGE_WINDOW, VIEWER_STRIP_WINDOW, VIEWER_STRIP_ALL_LIMIT, VIEWER_STRIP_LAZY_NEIGHBORS, ACCOUNT_STRIP_AUTO_HIDE_MS, VIEWER_IMAGE_MODES, VIEWER_ZOOM_MIN, VIEWER_ZOOM_MAX, VIEWER_ZOOM_TOGGLE, VIEWER_ZOOM_MIN_REACH, VIEWER_ZOOM_WHEEL_K, VIEWER_SWIPE_THRESHOLD, VIEWER_SWIPE_SLOP, DOWNLOAD_IMAGE_MODES, IMAGE_CONVERT_MODES, PANEL_DOCK_MODES, PANEL_EXPAND_ZOOMS, DEFAULT_SETTINGS } from '../core/constants.js';
import ehDownloadStyle from './styles.css';
import { collectVisibleDetailPages } from './detail-visibility.js';

var VERSION = '2.0.95';
var LISTING_SCROLL_SETTLE_MS = 700;

function settingsEqual(a, b) {
	var keys = Object.keys(a);
	if (keys.length !== Object.keys(b).length) return false;
	for (var i = 0; i < keys.length; i++) {
		if (a[keys[i]] !== b[keys[i]]) return false;
	}
	return true;
}

function resolveViewerSwipe(dx, dy) {
	var absX = Math.abs(Number(dx) || 0);
	var absY = Math.abs(Number(dy) || 0);
	if (absX >= absY) {
		if (absX < VIEWER_SWIPE_THRESHOLD) return null;
		return dx < 0 ? 'next' : 'prev';
	}
	if (absY < VIEWER_SWIPE_THRESHOLD) return null;
	return dy < 0 ? 'nextGallery' : 'prevGallery';
}

var RANGE_DIALOG_MARGIN = 8;
var RANGE_DIALOG_GAP = 6;
var RANGE_DIALOG_MAX_WIDTH = 440;
var RANGE_DIALOG_ESTIMATE_HEIGHT = 80;
var RANGE_DIALOG_ESTIMATE_ERROR_HEIGHT = 100;

function normalizeAnchorRect(rect) {
	if (!rect) return null;
	var left = Number(rect.left);
	var top = Number(rect.top);
	if (!isFinite(left)) left = 0;
	if (!isFinite(top)) top = 0;
	var width = Number(rect.width);
	var height = Number(rect.height);
	var right = Number(rect.right);
	var bottom = Number(rect.bottom);
	if (!isFinite(width)) width = isFinite(right) ? right - left : 0;
	if (!isFinite(height)) height = isFinite(bottom) ? bottom - top : 0;
	if (!isFinite(right)) right = left + width;
	if (!isFinite(bottom)) bottom = top + height;
	return { left: left, top: top, width: width, height: height, right: right, bottom: bottom };
}

function readAnchorRect(el) {
	if (!el || typeof el.getBoundingClientRect !== 'function') return null;
	var rect;
	try {
		rect = el.getBoundingClientRect();
	}
	catch (e) {
		return null;
	}
	var normalized = normalizeAnchorRect(rect);
	if (!normalized) return null;
	if (normalized.width === 0 && normalized.height === 0 && normalized.left === 0 && normalized.top === 0) return null;
	return normalized;
}

function computeRangeDialogPosition(anchor, size, viewport, options) {
	options = options || {};
	var margin = typeof options.margin === 'number' ? options.margin : RANGE_DIALOG_MARGIN;
	var gap = typeof options.gap === 'number' ? options.gap : RANGE_DIALOG_GAP;
	var vw = Math.max(0, Number(viewport && viewport.width) || 0);
	var vh = Math.max(0, Number(viewport && viewport.height) || 0);
	var w = Math.max(0, Number(size && size.width) || 0);
	var h = Math.max(0, Number(size && size.height) || 0);
	if (!anchor) {
		var centerLeft = vw > 0 ? Math.max(margin, (vw - w) / 2) : margin;
		var centerTop = vh > 0 ? Math.max(margin, (vh - h) / 2) : margin;
		return { left: Math.round(centerLeft), top: Math.round(centerTop), placement: 'center' };
	}
	var a = normalizeAnchorRect(anchor);
	var left = a.left + a.width / 2 - w / 2;
	if (vw > 0) {
		var maxLeft = Math.max(margin, vw - margin - w);
		if (left < margin) left = margin;
		if (left > maxLeft) left = maxLeft;
	}
	else if (left < margin) {
		left = margin;
	}
	var belowTop = a.top + a.height + gap;
	var aboveTop = a.top - gap - h;
	var placement = 'bottom';
	var top = belowTop;
	if (vh > 0) {
		var maxTop = Math.max(margin, vh - margin - h);
		if (belowTop + h > vh - margin) {
			if (aboveTop >= margin) {
				placement = 'top';
				top = aboveTop;
			}
			else {
				var spaceBelow = (vh - margin) - belowTop;
				var spaceAbove = (a.top - gap) - margin;
				placement = spaceAbove > spaceBelow ? 'top' : 'bottom';
				top = placement === 'top' ? aboveTop : belowTop;
			}
		}
		if (top < margin) top = margin;
		if (top > maxTop) top = maxTop;
	}
	else if (top < margin) {
		top = margin;
	}
	return { left: Math.round(left), top: Math.round(top), placement: placement };
}

var META_MENU_MARGIN = 8;
var META_MENU_GAP = 4;
var META_MENU_ESTIMATE_WIDTH = 180;
var META_MENU_ESTIMATE_HEIGHT = 104;

function computeMetaMenuPosition(anchor, size, viewport) {
	var margin = META_MENU_MARGIN;
	var gap = META_MENU_GAP;
	var vw = Math.max(0, Number(viewport && viewport.width) || 0);
	var vh = Math.max(0, Number(viewport && viewport.height) || 0);
	var w = Math.max(0, Number(size && size.width) || 0);
	var h = Math.max(0, Number(size && size.height) || 0);
	if (!anchor) return { left: margin, top: margin, placement: 'bottom' };
	var left = anchor.right - w;
	if (vw > 0) {
		var maxLeft = Math.max(margin, vw - margin - w);
		if (left < margin) left = margin;
		if (left > maxLeft) left = maxLeft;
	}
	else if (left < margin) {
		left = margin;
	}
	var belowTop = anchor.bottom + gap;
	var aboveTop = anchor.top - gap - h;
	var placement = 'bottom';
	var top = belowTop;
	if (vh > 0) {
		var maxTop = Math.max(margin, vh - margin - h);
		if (belowTop + h > vh - margin) {
			if (aboveTop >= margin) {
				placement = 'top';
				top = aboveTop;
			}
			else {
				var spaceBelow = (vh - margin) - belowTop;
				var spaceAbove = (anchor.top - gap) - margin;
				placement = spaceAbove > spaceBelow ? 'top' : 'bottom';
				top = placement === 'top' ? aboveTop : belowTop;
			}
		}
		if (top < margin) top = margin;
		if (top > maxTop) top = maxTop;
	}
	else if (top < margin) {
		top = margin;
	}
	return { left: Math.round(left), top: Math.round(top), placement: placement };
}

var PANEL_DOCK_MARGIN = 16;
var PANEL_DRAG_MARGIN = 8;
var PANEL_EXPAND_ZOOM = 1.25;
var PANEL_EXPAND_BASE_WIDTH = 480;
var PANEL_COMPACT_MAX_WIDTH = 520;

function normalizePanelDock(value) {
	return PANEL_DOCK_MODES.indexOf(value) >= 0 ? value : DEFAULT_SETTINGS['panel-dock'];
}

function normalizePanelExpandZoom(value) {
	return PANEL_EXPAND_ZOOMS.indexOf(String(value)) >= 0 ? Number(value) : PANEL_EXPAND_ZOOM;
}

function panelExpandZoom(viewport, zoomSetting) {
	var vw = Math.max(0, Number(viewport && viewport.width) || 0);
	var base = normalizePanelExpandZoom(zoomSetting);
	if (vw > 0 && vw <= PANEL_COMPACT_MAX_WIDTH) return 1;
	if (vw <= 0) return base;
	return Math.min(base, Math.max(1, (vw - 32) / PANEL_EXPAND_BASE_WIDTH));
}

function resolvePanelDock(left, top, width, height, viewport) {
	var vw = Math.max(0, Number(viewport && viewport.width) || 0);
	var vh = Math.max(0, Number(viewport && viewport.height) || 0);
	var cx = (Number(left) || 0) + (Number(width) || 0) / 2;
	var cy = (Number(top) || 0) + (Number(height) || 0) / 2;
	var right = vw > 0 ? cx >= vw / 2 : true;
	var bottom = vh > 0 ? cy >= vh / 2 : true;
	return (bottom ? 'b' : 't') + (right ? 'r' : 'l');
}

function clampPanelPosition(left, top, width, height, viewport) {
	var vw = Math.max(0, Number(viewport && viewport.width) || 0);
	var vh = Math.max(0, Number(viewport && viewport.height) || 0);
	var w = Math.max(0, Number(width) || 0);
	var h = Math.max(0, Number(height) || 0);
	var margin = PANEL_DRAG_MARGIN;
	var x = Number(left) || 0;
	var y = Number(top) || 0;
	if (vw > 0) x = Math.min(Math.max(x, margin), Math.max(margin, vw - w - margin));
	else if (x < margin) x = margin;
	if (vh > 0) y = Math.min(Math.max(y, margin), Math.max(margin, vh - h - margin));
	else if (y < margin) y = margin;
	return { left: x, top: y };
}

function scrollIntoViewMinimal(container, target, options) {
	if (!container || !target) return false;
	if (typeof container.getBoundingClientRect !== 'function' || typeof target.getBoundingClientRect !== 'function') return false;
	options = options || {};
	var padding = typeof options.padding === 'number' && options.padding >= 0 ? options.padding : 8;
	var canScrollY = options.vertical !== false && container.scrollHeight > container.clientHeight;
	var canScrollX = options.horizontal !== false && container.scrollWidth > container.clientWidth;
	if (!canScrollY && !canScrollX) return false;
	var containerRect = container.getBoundingClientRect();
	var targetRect = target.getBoundingClientRect();
	if (!containerRect || !targetRect) return false;
	var offsetHeight = Number(container.offsetHeight) || 0;
	var offsetWidth = Number(container.offsetWidth) || 0;
	var scaleY = offsetHeight > 0 && containerRect.height > 0 ? containerRect.height / offsetHeight : 1;
	var scaleX = offsetWidth > 0 && containerRect.width > 0 ? containerRect.width / offsetWidth : 1;
	if (!(scaleY > 0)) scaleY = 1;
	if (!(scaleX > 0)) scaleX = 1;
	var moved = false;
	if (canScrollY) {
		var originTop = containerRect.top + (Number(container.clientTop) || 0) * scaleY;
		var viewHeight = Number(container.clientHeight) || 0;
		var top = padding;
		var bottom = viewHeight - padding;
		if (bottom < top) {
			top = 0;
			bottom = viewHeight;
		}
		var targetTop = (targetRect.top - originTop) / scaleY;
		var targetBottom = (targetRect.bottom - originTop) / scaleY;
		var currentTop = Number(container.scrollTop) || 0;
		var nextTop = currentTop;
		if (targetTop < top) nextTop -= top - targetTop;
		else if (targetBottom > bottom) nextTop += targetBottom - bottom;
		nextTop = Math.max(0, nextTop);
		if (Math.abs(nextTop - currentTop) > 0.01) {
			container.scrollTop = nextTop;
			moved = true;
		}
	}
	if (canScrollX) {
		var originLeft = containerRect.left + (Number(container.clientLeft) || 0) * scaleX;
		var viewWidth = Number(container.clientWidth) || 0;
		var left = padding;
		var right = viewWidth - padding;
		if (right < left) {
			left = 0;
			right = viewWidth;
		}
		var targetLeft = (targetRect.left - originLeft) / scaleX;
		var targetRight = (targetRect.right - originLeft) / scaleX;
		var currentLeft = Number(container.scrollLeft) || 0;
		var nextLeft = currentLeft;
		if (targetLeft < left) nextLeft -= left - targetLeft;
		else if (targetRight > right) nextLeft += targetRight - right;
		nextLeft = Math.max(0, nextLeft);
		if (Math.abs(nextLeft - currentLeft) > 0.01) {
			container.scrollLeft = nextLeft;
			moved = true;
		}
	}
	return moved;
}

function prefersReducedMotion(container) {
	try {
		var view = (container && container.ownerDocument && container.ownerDocument.defaultView) || (typeof window !== 'undefined' ? window : null);
		if (!view || typeof view.matchMedia !== 'function') return false;
		var query = view.matchMedia('(prefers-reduced-motion: reduce)');
		return !!(query && query.matches);
	}
	catch (e) {
		return false;
	}
}

function computeCenteredScroll(container, target) {
	if (!container || !target) return null;
	if (typeof container.getBoundingClientRect !== 'function' || typeof target.getBoundingClientRect !== 'function') return null;
	var canScrollY = container.scrollHeight > container.clientHeight;
	var canScrollX = !canScrollY && container.scrollWidth > container.clientWidth;
	if (!canScrollY && !canScrollX) return null;
	var containerRect = container.getBoundingClientRect();
	var targetRect = target.getBoundingClientRect();
	if (!containerRect || !targetRect) return null;
	var offsetHeight = Number(container.offsetHeight) || 0;
	var offsetWidth = Number(container.offsetWidth) || 0;
	var scaleY = offsetHeight > 0 && containerRect.height > 0 ? containerRect.height / offsetHeight : 1;
	var scaleX = offsetWidth > 0 && containerRect.width > 0 ? containerRect.width / offsetWidth : 1;
	if (!(scaleY > 0)) scaleY = 1;
	if (!(scaleX > 0)) scaleX = 1;
	var result = { axis: canScrollY ? 'y' : 'x', top: null, left: null, moved: false };
	if (canScrollY) {
		var originTop = containerRect.top + (Number(container.clientTop) || 0) * scaleY;
		var viewHeight = Number(container.clientHeight) || 0;
		var currentTop = Number(container.scrollTop) || 0;
		var targetCenterY = ((targetRect.top + targetRect.bottom) / 2 - originTop) / scaleY + currentTop;
		var maxTop = Math.max(0, (Number(container.scrollHeight) || 0) - viewHeight);
		var desiredTop = Math.min(maxTop, Math.max(0, targetCenterY - viewHeight / 2));
		result.top = desiredTop;
		result.moved = Math.abs(desiredTop - currentTop) > 0.5;
	}
	else {
		var originLeft = containerRect.left + (Number(container.clientLeft) || 0) * scaleX;
		var viewWidth = Number(container.clientWidth) || 0;
		var currentLeft = Number(container.scrollLeft) || 0;
		var targetCenterX = ((targetRect.left + targetRect.right) / 2 - originLeft) / scaleX + currentLeft;
		var maxLeft = Math.max(0, (Number(container.scrollWidth) || 0) - viewWidth);
		var desiredLeft = Math.min(maxLeft, Math.max(0, targetCenterX - viewWidth / 2));
		result.left = desiredLeft;
		result.moved = Math.abs(desiredLeft - currentLeft) > 0.5;
	}
	return result;
}

function scrollIntoViewCenter(container, target, options) {
	var computed = computeCenteredScroll(container, target);
	if (!computed || !computed.moved) return false;
	var behavior = options && options.smooth === false ? 'auto' : (prefersReducedMotion(container) ? 'auto' : 'smooth');
	if (typeof container.scrollTo === 'function') {
		if (computed.axis === 'y') container.scrollTo({ top: computed.top, behavior: behavior });
		else container.scrollTo({ left: computed.left, behavior: behavior });
	}
	else if (computed.axis === 'y') {
		container.scrollTop = computed.top;
	}
	else {
		container.scrollLeft = computed.left;
	}
	return true;
}

function mountWidget(deps) {
	deps = deps || {};
	var doc = deps.document || (typeof document !== 'undefined' ? document : null);
	if (!doc) throw new Error('mountWidget requires a document');
	var win = deps.window || (typeof window !== 'undefined' ? window : null);
	var initialRender = deps.initialRender !== false;
	var initialSettings = normalizeSetting(deps.getSettings ? deps.getSettings() : {});
	function readStoredBool(key, fallback) {
		try {
			var raw = win && win.localStorage ? win.localStorage.getItem(key) : null;
			if (raw === '1' || raw === 'true') return true;
			if (raw === '0' || raw === 'false') return false;
		}
		catch (e) {}
		return fallback;
	}
	function writeStoredBool(key, value) {
		try {
			if (win && win.localStorage) win.localStorage.setItem(key, value ? '1' : '0');
		}
		catch (e) {}
	}
	var ui = {
		open: readStoredBool('ehd-panel-open', true),
		tab: 'current',
		settingsTab: 'basic',
		notesOpen: false,
		logOpen: false,
		infoOpen: null,
		metaMenuOpen: false,
		confirmClearAll: false,
		addConfirmGid: null,
		addSteps: {},
		panelAnim: initialRender ? 'enter' : '',
		panelClosing: false,
		settingsDraft: Object.assign({}, initialSettings),
		settingsSaved: Object.assign({}, initialSettings),
		splitMode: false,
		splitSelectedId: null,
		expandedItemId: null,
		listingSplitMode: false,
		listingSplitSelectedGid: null,
		expandedListingGid: null,
		panelExpanded: readStoredBool('ehd-panel-expanded', false),
		accountStripOpen: true,
		viewer: null,
		viewerImmersive: false,
		viewerZoom: { scale: 1, tx: 0, ty: 0 },
		viewerFlowRange: null,
		splitRangeDraft: '',
		splitRangeError: '',
		rangeDialog: null,
		splitPageWindow: SPLIT_PAGE_WINDOW,
		currentPageWindow: SPLIT_PAGE_WINDOW,
		scrollByTab: {},
		resetScroll: false,
		lastTab: null,
		pageListScroll: { firstActive: null, scrollTop: 0 }
	};
	var addFlow = createAddFlow({
		state: ui,
		onExpire: function () { render(); }
	});
	var lastCtx = null;
	var loadedSpriteUrls = new Set();
	var pendingSpriteUrls = new Set();
	var stripObserver = null;
	var stripObserverTrack = null;
	var lastRenderedViewerKey = null;
	var lastZoomContextKey = null;
	var flowEl = null;
	var flowKey = '';
	var flowPages = [];
	var flowMounted = new Set();
	var flowSignatures = {};
	var flowRatios = {};
	var flowScrollTarget = null;
	var flowScrollRaf = null;
	var flowScrollRafType = '';
	var viewerDrag = null;
	var viewerTouch = null;
	var viewerSwipeTouch = null;
	var pendingListingScrollGid = null;
	var listingFollowGid = null;
	var listingFollowHeight = null;
	var listingScrollAnim = null;
	var lastLogId = null;
	var logOpenLast = false;
	var boundPanel = null;
	var boundStrip = null;
	var boundStripTrack = null;
	var stripPreviewEl = null;
	var stripPreviewButton = null;
	var stripPreviewState = null;
	var animBoundNodes = new WeakSet();
	var listItemHtmlCache = new WeakMap();
	var confirmTimer = null;
	var closingTimer = null;
	var accountStripTimer = null;
	var panelHover = false;
	var accountStripFocus = false;
	var destroyed = false;
	var visiblePagesFrame = null;
	var visiblePagesFrameType = '';
	var reportedVisibleKeys = {};
	var detailScrollNodes = new WeakSet();
	var pointerDownOrigin = null;
	var clickPointerOrigin = null;
	var panelDrag = null;

	var host = doc.createElement('div');
	host.id = 'ehd-root';
	host.setAttribute('data-theme', 'light');
	var shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : null;
	if (!shadow) throw new Error('Shadow DOM is not supported');
	shadow.innerHTML = '<style>' + ehDownloadStyle + '</style><div class="ehD-layer"><div id="ehd-widget"></div><div class="ehD-toasts" id="ehd-toasts" role="status" aria-live="polite"></div></div>';
	(doc.documentElement || doc.body).appendChild(host);
	var widgetEl = shadow.getElementById('ehd-widget');
	var toastsEl = shadow.getElementById('ehd-toasts');
	var layerEl = shadow.querySelector('.ehD-layer');
	ensureStripPreviewEl();
	doc.addEventListener('click', onDocumentClickCapture, true);
	var rangeLongPress = createLongPress({
		document: doc,
		window: win,
		roots: [win, doc, shadow],
		scrollRoots: [win, doc, shadow],
		selector: '.ehD-viewer-add',
		acceptTarget: function (target) {
			if (!target) return false;
			if (typeof target.getRootNode === 'function' && target.getRootNode() === shadow) return true;
			return !!(typeof shadow.contains === 'function' && shadow.contains(target));
		},
		onSuppressClick: function () {
			pointerDownOrigin = null;
			clickPointerOrigin = null;
		},
		onTrigger: function (info) {
			var target = info && info.target;
			var gid = target && typeof target.getAttribute === 'function' ? target.getAttribute('data-gid') : '';
			if (!gid) return;
			pointerDownOrigin = { inViewerPanel: true, inPanelChrome: false, inViewerMinimize: false, inRangeDialog: true };
			showRangeDialog(gid, 'viewer', readAnchorRect(target));
		}
	});

	function attrValue(node, attr) {
		return attr.namespaceURI ? node.getAttributeNS(attr.namespaceURI, attr.localName) : node.getAttribute(attr.name);
	}

	function hasNodeAttr(node, attr) {
		return attr.namespaceURI ? node.hasAttributeNS(attr.namespaceURI, attr.localName) : node.hasAttribute(attr.name);
	}

	function setNodeAttr(node, attr) {
		if (attr.namespaceURI) node.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
		else node.setAttribute(attr.name, attr.value);
	}

	function removeNodeAttr(node, attr) {
		if (attr.namespaceURI) node.removeAttributeNS(attr.namespaceURI, attr.localName);
		else node.removeAttribute(attr.name);
	}

	function morphAttributes(from, to) {
		var i;
		var attr;
		var fromAttrs = from.attributes;
		for (i = fromAttrs.length - 1; i >= 0; i--) {
			attr = fromAttrs[i];
			if (!hasNodeAttr(to, attr)) removeNodeAttr(from, attr);
		}
		var toAttrs = to.attributes;
		for (i = 0; i < toAttrs.length; i++) {
			attr = toAttrs[i];
			if (attrValue(from, attr) !== attr.value) setNodeAttr(from, attr);
		}
	}

	function isTextLikeInputType(type) {
		return type === 'text' || type === 'number' || type === 'search' || type === 'tel' || type === 'url' || type === 'password' || type === 'email';
	}

	function syncFormState(from, to) {
		var tag = from.tagName;
		var active = shadow.activeElement;
		if (tag === 'INPUT') {
			var type = (to.getAttribute('type') || 'text').toLowerCase();
			if (type === 'checkbox' || type === 'radio') {
				var checked = to.hasAttribute('checked');
				if (from.checked !== checked) from.checked = checked;
			}
			else if (type !== 'file') {
				var value = to.hasAttribute('value') ? to.getAttribute('value') : '';
				if (from.value !== value && !(active === from && isTextLikeInputType(type))) from.value = value;
			}
		}
		else if (tag === 'TEXTAREA') {
			if (from.value !== to.value && active !== from) from.value = to.value;
		}
		else if (tag === 'OPTION') {
			var selected = to.hasAttribute('selected');
			if (from.selected !== selected) from.selected = selected;
		}
		if ('disabled' in from) {
			var disabled = to.hasAttribute('disabled');
			if (from.disabled !== disabled) from.disabled = disabled;
		}
	}

	function morphNode(from, to, skipSelector) {
		if (from.nodeType !== to.nodeType) return false;
		if (from.nodeType === 3 || from.nodeType === 8) {
			if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
			return true;
		}
		if (from.nodeType !== 1) return false;
		if (from.tagName !== to.tagName || from.namespaceURI !== to.namespaceURI) return false;
		morphAttributes(from, to);
		if (!(skipSelector && typeof to.matches === 'function' && to.matches(skipSelector))) morphChildren(from, to, skipSelector);
		syncFormState(from, to);
		return true;
	}

	function morphChildren(fromParent, toParent, skipSelector) {
		var fromChild = fromParent.firstChild;
		var toChild = toParent.firstChild;
		while (toChild) {
			var nextTo = toChild.nextSibling;
			if (!fromChild) {
				fromParent.appendChild(toChild.cloneNode(true));
			}
			else {
				var nextFrom = fromChild.nextSibling;
				if (!morphNode(fromChild, toChild, skipSelector)) {
					fromParent.replaceChild(toChild.cloneNode(true), fromChild);
				}
				fromChild = nextFrom;
			}
			toChild = nextTo;
		}
		while (fromChild) {
			var next = fromChild.nextSibling;
			fromParent.removeChild(fromChild);
			fromChild = next;
		}
	}

	function patchWidgetHtml(html, skipSelector) {
		var template = doc.createElement('template');
		template.innerHTML = html;
		morphChildren(widgetEl, template.content || template, skipSelector);
	}

	function patchListItems(container, items, keyAttr) {
		if (!container || !items) return;
		var existing = new Map();
		var child = container.firstChild;
		while (child) {
			var nextChild = child.nextSibling;
			var key = child.nodeType === 1 ? child.getAttribute(keyAttr) : null;
			if (key !== null && !existing.has(key)) existing.set(key, child);
			else container.removeChild(child);
			child = nextChild;
		}
		var wanted = new Set();
		for (var w = 0; w < items.length; w++) wanted.add(String(items[w].id));
		existing.forEach(function (node, existingKey) {
			if (!wanted.has(existingKey)) {
				container.removeChild(node);
				existing.delete(existingKey);
			}
		});
		if (!existing.size) {
			var batchHtml = '';
			for (var b = 0; b < items.length; b++) batchHtml += items[b].html;
			var batchTemplate = doc.createElement('template');
			batchTemplate.innerHTML = batchHtml;
			var batchFragment = batchTemplate.content || batchTemplate;
			var batchNodes = [];
			var batchChild = batchFragment.firstChild;
			while (batchChild) {
				var nextBatch = batchChild.nextSibling;
				if (batchChild.nodeType === 1) batchNodes.push(batchChild);
				batchChild = nextBatch;
			}
			if (batchNodes.length === items.length && batchFragment.childNodes.length === items.length) {
				for (var n = 0; n < batchNodes.length; n++) listItemHtmlCache.set(batchNodes[n], items[n].html);
				container.appendChild(batchFragment);
				return;
			}
		}
		var template = null;
		function parseItem(html) {
			if (!template) template = doc.createElement('template');
			template.innerHTML = html;
			return (template.content || template).firstElementChild;
		}
		var nodes = [];
		for (var i = 0; i < items.length; i++) {
			var id = String(items[i].id);
			var html = items[i].html;
			var node = existing.get(id) || null;
			if (node) existing.delete(id);
			if (node && listItemHtmlCache.get(node) === html) {
				nodes.push(node);
				continue;
			}
			var fresh = parseItem(html);
			if (!fresh) {
				if (node) container.removeChild(node);
				continue;
			}
			if (node && morphNode(node, fresh)) {
				listItemHtmlCache.set(node, html);
				nodes.push(node);
			}
			else {
				listItemHtmlCache.set(fresh, html);
				if (node) container.replaceChild(fresh, node);
				nodes.push(fresh);
			}
		}
		var cursor = container.firstChild;
		for (var k = 0; k < nodes.length; k++) {
			var target = nodes[k];
			if (target === cursor) {
				cursor = cursor.nextSibling;
				continue;
			}
			container.insertBefore(target, cursor);
		}
		while (cursor) {
			var removeNext = cursor.nextSibling;
			container.removeChild(cursor);
			cursor = removeNext;
		}
	}

	function patchListDom(ctx) {
		var data = renderListItems(ctx);
		if (!data || !data.items.length) return;
		var container = shadow.querySelector(data.mode === 'split' ? '.ehD-split-list' : '.ehD-queue-list');
		if (container) patchListItems(container, data.items, data.keyAttr);
	}

	function getViewModel() {
		var ctx = deps.getViewModel ? deps.getViewModel(ui) : {};
		ctx = ctx || {};
		ctx.tab = ui.tab;
		ctx.settingsTab = ui.settingsTab;
		ctx.notesOpen = ui.notesOpen;
		ctx.logOpen = ui.logOpen;
		ctx.infoOpen = ui.infoOpen;
		ctx.metaMenuOpen = ui.metaMenuOpen;
		ctx.logs = Array.isArray(ctx.logs) ? ctx.logs : [];
		ctx.confirmClearAll = ui.confirmClearAll;
		var queueByGid = ctx.queueByGid || {};
		var presentGids = {};
		Object.keys(queueByGid).forEach(function (gid) { presentGids[String(gid)] = true; });
		if (ctx.currentItem && ctx.currentItem.gid !== undefined && ctx.currentItem.gid !== null) presentGids[String(ctx.currentItem.gid)] = true;
		addFlow.prune(presentGids);
		ctx.addConfirmGid = ui.addConfirmGid;
		ctx.splitMode = ui.splitMode;
		ctx.splitSelectedId = ui.splitSelectedId;
		ctx.expandedItemId = ui.expandedItemId;
		ctx.listingSplitMode = ui.listingSplitMode;
		ctx.listingSplitSelectedGid = ui.listingSplitSelectedGid;
		ctx.expandedListingGid = ui.expandedListingGid;
		ctx.panelExpanded = ui.panelExpanded;
		ctx.panelDock = panelDock();
		ctx.panelDrag = panelDrag ? { left: panelDrag.left, top: panelDrag.top } : null;
		ctx.accountStripOpen = ui.accountStripOpen;
		ctx.splitRangeDraft = ui.splitRangeDraft !== '' ? ui.splitRangeDraft : ((ctx.splitItem && ctx.splitItem.options && ctx.splitItem.options.range) || '');
		ctx.splitRangeError = ui.splitRangeError;
		ctx.splitPageWindow = ui.splitPageWindow;
		ctx.currentPageWindow = ui.currentPageWindow;
		ctx.settings = ui.settingsSaved;
		ctx.settingsDraft = ui.settingsDraft;
		ctx.version = VERSION;
		return ctx;
	}

	function reportVisibleDetailPages() {
		if (destroyed || typeof deps.onVisiblePages !== 'function') return;
		var entries = collectVisibleDetailPages(shadow, { window: win });
		var seen = {};
		for (var i = 0; i < entries.length; i++) {
			var entry = entries[i];
			if (!entry || !entry.key) continue;
			seen[entry.key] = true;
			deps.onVisiblePages(entry.key, entry.pages || []);
		}
		var previous = Object.keys(reportedVisibleKeys);
		for (var j = 0; j < previous.length; j++) {
			if (seen[previous[j]]) continue;
			deps.onVisiblePages(previous[j], []);
		}
		reportedVisibleKeys = seen;
	}

	function scheduleVisibleDetailPages() {
		if (destroyed || visiblePagesFrame !== null) return;
		if (win && typeof win.requestAnimationFrame === 'function') {
			visiblePagesFrameType = 'raf';
			visiblePagesFrame = win.requestAnimationFrame(function () {
				visiblePagesFrame = null;
				visiblePagesFrameType = '';
				reportVisibleDetailPages();
			});
			return;
		}
		visiblePagesFrameType = 'timeout';
		visiblePagesFrame = setTimeout(function () {
			visiblePagesFrame = null;
			visiblePagesFrameType = '';
			reportVisibleDetailPages();
		}, 16);
	}

	function onDetailScroll(event) {
		var target = event && event.target;
		if (target && typeof target.closest === 'function' && target.closest('.ehD-viewer')) return;
		if (ui.metaMenuOpen) {
			var anchor = metaMenuAnchor();
			var scrollEl = shadow.querySelector('.ehD-panel-scroll');
			var scrollRect = scrollEl && typeof scrollEl.getBoundingClientRect === 'function' ? scrollEl.getBoundingClientRect() : null;
			if (anchor && scrollRect && Number(scrollRect.height) > 0 && (anchor.bottom <= scrollRect.top || anchor.top >= scrollRect.bottom)) {
				ui.metaMenuOpen = false;
				render();
				return;
			}
			positionMetaMenu();
		}
		scheduleVisibleDetailPages();
	}

	function bindDetailScrollNodes() {
		var nodes = shadow.querySelectorAll('.ehD-split-pages, .ehD-split-detail, .ehD-panel-scroll, .ehD-pick-list');
		for (var i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (detailScrollNodes.has(node)) continue;
			detailScrollNodes.add(node);
			node.addEventListener('scroll', onDetailScroll, { passive: true });
		}
	}

	function captureFocus() {
		var el = shadow.activeElement;
		if (!el) return null;
		return {
			el: el,
			id: el.id || null,
			action: el.dataset ? el.dataset.action : null,
			setting: el.dataset ? el.dataset.setting : null,
			value: el.dataset ? el.dataset.value : null,
			page: el.dataset ? el.dataset.page : null,
			gid: el.dataset ? el.dataset.gid : null,
			itemId: el.dataset ? el.dataset.id : null,
			inViewer: !!(el.closest && el.closest('.ehD-viewer')),
			start: typeof el.selectionStart === 'number' ? el.selectionStart : null,
			end: typeof el.selectionEnd === 'number' ? el.selectionEnd : null
		};
	}

	function restoreFocus(focus) {
		if (!focus) return;
		var el = focus.el && shadow.contains(focus.el) ? focus.el : null;
		if (!el && focus.id) el = shadow.getElementById(focus.id);
		if (!el && focus.setting) el = shadow.querySelector('[data-setting="' + focus.setting + '"]');
		if (!el && focus.action) {
			var scope = focus.inViewer ? shadow.querySelector('.ehD-viewer') : shadow;
			el = (scope || shadow).querySelector('[data-action="' + focus.action + '"]' + (focus.value ? '[data-value="' + focus.value + '"]' : '') + (focus.page ? '[data-page="' + focus.page + '"]' : '') + (focus.gid ? '[data-gid="' + focus.gid + '"]' : '') + (focus.itemId ? '[data-id="' + focus.itemId + '"]' : ''));
		}
		if (el && typeof el.focus === 'function') {
			if (shadow.activeElement !== el) {
				try {
					el.focus({ preventScroll: true });
				}
				catch (e) {
					try { el.focus(); } catch (e2) {}
				}
			}
			if (focus.start !== null && typeof el.setSelectionRange === 'function') {
				try { el.setSelectionRange(focus.start, focus.end); } catch (e3) {}
			}
		}
	}

	function firstActivePageIndex(listEl) {
		if (!listEl) return null;
		var rows = listEl.querySelectorAll('.ehD-page-row');
		for (var i = 0; i < rows.length; i++) {
			if (!rows[i].classList.contains('ehD-page-row--done')) {
				return rows[i].getAttribute('data-page-row');
			}
		}
		return null;
	}

	function scrollPageListToActive() {
		var listEl = shadow.getElementById('ehd-page-list');
		if (!listEl) return;
		var row = listEl.querySelector('.ehD-page-row:not(.ehD-page-row--done)');
		if (row) {
			var top = row.offsetTop || 0;
			listEl.scrollTop = Math.max(0, top - 30);
		}
	}

	function findListingScrollTarget(gid) {
		if (gid === null || gid === undefined) return null;
		var container;
		var selector;
		if (ui.listingSplitMode) {
			container = shadow.querySelector('.ehD-split-list');
			selector = '.ehD-split-item';
		}
		else {
			container = shadow.querySelector('.ehD-panel-scroll');
			selector = '.ehD-pick-item';
		}
		if (!container) return null;
		var items = container.querySelectorAll(selector);
		for (var i = 0; i < items.length; i++) {
			if (String(items[i].getAttribute('data-gid')) !== String(gid)) continue;
			return { container: container, target: items[i] };
		}
		return null;
	}

	function listingItemHeight(target) {
		if (!target) return 0;
		var offsetHeight = Number(target.offsetHeight) || 0;
		if (offsetHeight > 0) return offsetHeight;
		if (typeof target.getBoundingClientRect === 'function') {
			var rect = target.getBoundingClientRect();
			if (rect && rect.height > 0) return Math.round(rect.height);
		}
		return 0;
	}

	function clearListingScrollTracking() {
		if (!listingScrollAnim) return;
		var anim = listingScrollAnim;
		listingScrollAnim = null;
		if (anim.timer !== null) clearTimeout(anim.timer);
		if (anim.onScrollEnd && anim.container && typeof anim.container.removeEventListener === 'function') {
			anim.container.removeEventListener('scrollend', anim.onScrollEnd);
		}
	}

	function stopListingScrollAnimation() {
		var anim = listingScrollAnim;
		if (!anim) return;
		clearListingScrollTracking();
		var container = anim.container;
		if (!container) return;
		var currentTop = Number(container.scrollTop) || 0;
		var currentLeft = Number(container.scrollLeft) || 0;
		if (typeof container.scrollTo === 'function') {
			if (anim.top === null && anim.left !== null) container.scrollTo({ left: currentLeft, behavior: 'auto' });
			else container.scrollTo({ top: currentTop, behavior: 'auto' });
		}
		else {
			container.scrollTop = currentTop;
			container.scrollLeft = currentLeft;
		}
	}

	function startListingScrollAnimation(gid, found, computed) {
		clearListingScrollTracking();
		if (typeof found.container.scrollTo !== 'function') return;
		var anim = {
			gid: String(gid),
			kind: ui.listingSplitMode ? 'split' : 'panel',
			container: found.container,
			top: computed.top,
			left: computed.left,
			timer: null,
			onScrollEnd: null
		};
		anim.onScrollEnd = function () {
			if (listingScrollAnim !== anim) return;
			var current = anim.top !== null ? (Number(found.container.scrollTop) || 0) : (Number(found.container.scrollLeft) || 0);
			var destination = anim.top !== null ? anim.top : anim.left;
			if (Math.abs(current - destination) <= 1) clearListingScrollTracking();
		};
		if (typeof found.container.addEventListener === 'function') {
			found.container.addEventListener('scrollend', anim.onScrollEnd);
		}
		anim.timer = setTimeout(function () {
			if (listingScrollAnim === anim) clearListingScrollTracking();
		}, LISTING_SCROLL_SETTLE_MS);
		listingScrollAnim = anim;
	}

	function scrollListingItemIntoView(gid) {
		var found = findListingScrollTarget(gid);
		if (!found) return null;
		var computed = computeCenteredScroll(found.container, found.target);
		if (!computed || !computed.moved) {
			clearListingScrollTracking();
			return found;
		}
		startListingScrollAnimation(gid, found, computed);
		scrollIntoViewCenter(found.container, found.target);
		return found;
	}

	function applyListingScroll(gid) {
		var found = scrollListingItemIntoView(gid);
		if (!found) return false;
		listingFollowGid = String(gid);
		listingFollowHeight = listingItemHeight(found.target);
		return true;
	}

	function listingFollowActive() {
		if (listingFollowGid === null) return false;
		if (ui.viewer && ui.viewer.source === 'listing' && String(ui.viewer.id) === listingFollowGid) return true;
		return !ui.listingSplitMode && ui.expandedListingGid !== null && String(ui.expandedListingGid) === listingFollowGid;
	}

	function clearListingFollow() {
		listingFollowGid = null;
		listingFollowHeight = null;
	}

	function syncListingScrollMemory(tab, scrollEl) {
		if (!scrollEl) return;
		if (listingScrollAnim && listingScrollAnim.container === scrollEl && listingScrollAnim.top !== null) {
			ui.scrollByTab[tab] = listingScrollAnim.top;
		}
		else {
			ui.scrollByTab[tab] = scrollEl.scrollTop;
		}
	}

	function onListingUserScroll(event) {
		if (!event || event.defaultPrevented) return;
		if (listingFollowGid === null && !listingScrollAnim) return;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		if (!target.closest('.ehD-panel-scroll, .ehD-split-list')) return;
		clearListingFollow();
		stopListingScrollAnimation();
	}

	function onListingScrollKeydown(event) {
		if (!event || event.defaultPrevented) return;
		var key = event.key;
		if (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'PageUp' && key !== 'PageDown' && key !== 'Home' && key !== 'End' && key !== ' ' && key !== 'Spacebar' && key !== 'Space') return;
		onListingUserScroll(event);
	}

	function renderLauncherHtml(anim, ctx) {
		var info = ctx.launcher || { text: '', tone: '' };
		var aria = info.text ? t('launcher.aria', { meta: info.text }) : t('launcher.open');
		var dock = normalizePanelDock(ctx.panelDock);
		return '<button class="ehD-launcher' + (anim === 'enter' ? ' ehD-launcher--enter' : '') + '" id="ehd-launcher" type="button" data-action="open-panel" data-dock="' + dock + '" aria-label="' + esc(aria) + '" title="' + esc(t('launcher.open')) + '">' +
			'<span class="ehD-brand-mark" aria-hidden="true">' + icon('download') + '</span>' +
			'<span class="ehD-launcher-label">' + esc(t('launcher.label')) + '</span>' +
			'<span class="ehD-launcher-meta"' + (info.tone ? ' data-tone="' + info.tone + '"' : '') + '>' + esc(info.text) + '</span>' +
		'</button>';
	}

	function formatBanRemaining(ms) {
		var total = Math.floor((Number(ms) || 0) / 1000);
		if (total <= 0) return '';
		var hours = Math.floor(total / 3600);
		var minutes = Math.floor((total % 3600) / 60);
		var seconds = total % 60;
		if (hours > 0) {
			if (minutes > 0) return t('account.duration.hm', { hours: hours, minutes: minutes });
			return t('account.duration.h', { hours: hours });
		}
		if (minutes > 0) return t('account.duration.m', { minutes: minutes });
		return t('account.duration.s', { seconds: seconds });
	}

	function accountFetchFailed(limits) {
		return limits.lastFetchOk === false && !limits.loading;
	}

	function accountIpState(limits) {
		var failed = accountFetchFailed(limits);
		if (limits.suspended) return { tone: 'danger', text: t('account.ip.suspended') };
		if (limits.ipBanned) {
			var remaining = formatBanRemaining(limits.ipBanRemainingMs);
			if (remaining) return { tone: 'warn', text: t('account.ip.bannedRemaining', { time: remaining }) };
			return { tone: 'warn', text: t('account.ip.banned') };
		}
		if (limits.ipState) {
			if (limits.ipState === 'restricted') return { tone: 'warn', text: t('account.ip.restricted') };
			if (limits.ipState === 'normal') return { tone: 'ok', text: t('account.ip.normal') };
			if (limits.ipState === 'loading') return { tone: 'muted', text: t('account.ip.loading') };
			if (limits.ipState === 'failed') return { tone: 'warn', text: t('account.ip.fetchFailed') };
			if (limits.ipState === 'stale') return { tone: 'warn', text: t('account.ip.unknown') };
			return { tone: 'muted', text: t('account.ip.unknown') };
		}
		if (limits.mode === 'ip') {
			if (limits.restricted) return { tone: 'warn', text: t('account.ip.restricted') };
			if (failed) return { tone: 'warn', text: t('account.ip.unknown') };
			return { tone: 'ok', text: t('account.ip.normal') };
		}
		if (limits.cur !== null && limits.cur !== undefined && limits.total !== null && limits.total !== undefined) {
			if (failed) return { tone: 'warn', text: t('account.ip.unknown') };
			return { tone: 'ok', text: t('account.ip.normal') };
		}
		if (limits.loading) return { tone: 'muted', text: t('account.ip.loading') };
		if (failed) return { tone: 'warn', text: t('account.ip.fetchFailed') };
		return { tone: 'muted', text: t('account.ip.unknown') };
	}

	function renderAccountStripHtml(ctx) {
		var limits = ctx.limits || {};
		var loading = !!limits.loading;
		var hasQuota = limits.cur !== null && limits.cur !== undefined && limits.total !== null && limits.total !== undefined;
		var quotaValue;
		if (hasQuota) quotaValue = t('account.quotaValue', { cur: fmtNum(limits.cur), total: fmtNum(limits.total), available: fmtNum(limits.available) });
		else if (limits.mode === 'ip') quotaValue = t('account.quota.ip');
		else if (loading) quotaValue = t('account.quota.loading');
		else quotaValue = t('account.quota.empty');
		var ipState = accountIpState(limits);
		var failed = accountFetchFailed(limits);
		var fetchErrorHtml = '';
		if (failed) {
			var failText = limits.timestamp ? t('account.fetchFailedCache', { time: formatTime(limits.timestamp) }) : t('account.fetchFailed');
			fetchErrorHtml = '<span class="ehD-account-sep" aria-hidden="true">·</span><span class="ehD-account-item ehD-account-fetch-error" data-tone="warn" title="' + esc(limits.lastError || '') + '">' + esc(failText) + '</span>';
		}
		var updatedText = limits.timestamp ? formatTime(limits.timestamp) : t('account.updated.never');
		var updatedTitle = limits.timestamp ? t('account.updated', { time: formatTime(limits.timestamp) }) : t('account.updated.never');
		var refreshLabel = t('account.refresh');
		var open = ctx.accountStripOpen !== false;
		return '<div class="ehD-account-strip' + (open ? '' : ' is-collapsed') + '" id="ehd-account-strip" aria-hidden="' + (open ? 'false' : 'true') + '">' +
			'<div class="ehD-account-strip-inner">' +
				'<span class="ehD-account-item ehD-account-quota" title="' + esc(t('account.quotaLabel') + ' ' + quotaValue) + '"><span class="ehD-account-label">' + esc(t('account.quotaLabel')) + '</span> <span class="ehD-account-value">' + esc(quotaValue) + '</span></span>' +
				'<span class="ehD-account-sep" aria-hidden="true">·</span>' +
				'<span class="ehD-account-item ehD-account-ip" data-tone="' + ipState.tone + '" title="' + esc(t('account.ip') + ' ' + ipState.text) + '"><span class="ehD-account-label">' + esc(t('account.ip')) + '</span> <span class="ehD-account-value">' + esc(ipState.text) + '</span></span>' +
				fetchErrorHtml +
				'<span class="ehD-account-spacer"></span>' +
				'<span class="ehD-account-updated" title="' + esc(updatedTitle) + '" aria-label="' + esc(updatedTitle) + '">' + icon('clock') + '<span>' + esc(updatedText) + '</span></span>' +
				'<button class="ehD-account-refresh" type="button" data-action="refresh-limits" aria-label="' + esc(refreshLabel) + '" title="' + esc(refreshLabel) + '"' + (loading ? ' disabled' : '') + '>' + icon('retry', loading ? 'is-spinning' : '') + '</button>' +
			'</div>' +
		'</div>';
	}

	function renderAccountToggleHtml(ctx) {
		var limits = ctx.limits || {};
		var ipState = accountIpState(limits);
		var dotTone = accountFetchFailed(limits) && ipState.tone !== 'danger' ? 'warn' : ipState.tone;
		var label = t('account.toggle');
		var open = ctx.accountStripOpen !== false;
		return '<button class="ehD-account-toggle" type="button" data-action="toggle-account-strip" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="ehd-account-strip" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon('user') + '<span class="ehD-account-dot" data-tone="' + dotTone + '" aria-hidden="true"></span></button>';
	}

	function renderPanelHtml(anim, ctx) {
		var scenario = ctx.scenario || 'none';
		var tabs = [
			{ id: 'current', label: scenario === 'listing' ? t('tab.listing') : t('tab.current') },
			{ id: 'list', label: t('tab.list'), count: (ctx.queue || []).length },
			{ id: 'settings', label: t('tab.settings') }
		];
		var tabHtml = tabs.map(function (tab) {
			return '<button class="ehD-tab" type="button" role="tab" id="ehd-tab-' + tab.id + '" data-action="tab" data-tab="' + tab.id + '" aria-selected="' + (ctx.tab === tab.id ? 'true' : 'false') + '" aria-controls="ehd-tabpanel">' +
				'<span>' + esc(tab.label) + '</span>' + (tab.count !== undefined ? '<span class="ehD-tab-count">' + tab.count + '</span>' : '') + '</button>';
		}).join('');
		var body = '';
		if (ctx.tab === 'list') body = renderListTab(ctx, { deferItems: true });
		else if (ctx.tab === 'settings') body = renderSettingsTab(ctx);
		else if (scenario === 'listing') body = renderListingTab(ctx);
		else body = renderCurrentTab(ctx);
		var footer = '';
		if (ctx.tab === 'list') footer = renderListFooter(ctx);
		var splitScrollActive = (ctx.tab === 'list' && ctx.splitMode) || (ctx.tab === 'current' && ctx.scenario === 'listing' && ctx.listingSplitMode);
		var galleryCurrent = ctx.tab === 'current' && ctx.scenario === 'gallery';
		var galleryList = ctx.tab === 'list' && ctx.scenario === 'gallery';
		var scrollClass = 'ehD-panel-scroll' + (splitScrollActive ? ' ehD-panel-scroll--split' : '') + (galleryCurrent ? ' ehD-panel-scroll--gallery' : '') + (galleryList ? ' ehD-panel-scroll--gallery-list' : '');
		var expandLabel = ctx.panelExpanded ? t('panel.restore') : t('panel.expand');
		var accountHtml = renderAccountStripHtml(ctx);
		var accountToggleHtml = renderAccountToggleHtml(ctx);
		var dock = normalizePanelDock(ctx.panelDock);
		var drag = ctx.panelDrag;
		var dragStyle = drag ? ' style="left:' + Math.round(drag.left) + 'px;top:' + Math.round(drag.top) + 'px;right:auto;bottom:auto"' : '';
		return '<section class="ehD-panel' + (ctx.panelExpanded ? ' ehD-panel--expanded' : '') + (drag ? ' ehD-panel--dragging' : '') + (anim === 'enter' ? ' ehD-panel--enter' : (anim === 'closing' ? ' ehD-panel--closing' : '')) + '" id="ehd-panel" role="dialog" aria-label="' + esc(t('panel.title')) + '" data-dock="' + dock + '"' + dragStyle + '>' +
			'<header class="ehD-panel-header" title="' + esc(t('panel.drag')) + '">' +
				'<span class="ehD-brand-mark" aria-hidden="true">' + icon('download') + '</span>' +
				'<div class="ehD-panel-title"><strong>' + esc(t('panel.title')) + '</strong><span class="ehD-panel-version">v' + esc(ctx.version || VERSION) + '</span></div>' +
				'<button class="ehD-icon-btn" type="button" data-action="toggle-expand" aria-pressed="' + (ctx.panelExpanded ? 'true' : 'false') + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon(ctx.panelExpanded ? 'restore' : 'maximize') + '</button>' +
				'<button class="ehD-icon-btn" type="button" data-action="minimize" aria-label="' + esc(t('panel.minimize')) + '" title="' + esc(t('panel.minimize')) + '">' + icon('minus') + '</button>' +
			'</header>' +
			'<div class="ehD-tabs-row"><div class="ehD-tabs" role="tablist" aria-label="' + esc(t('panel.title')) + '">' + tabHtml + '</div>' + accountToggleHtml + '</div>' +
			accountHtml +
			'<div class="' + scrollClass + '" id="ehd-tabpanel" role="tabpanel" aria-labelledby="ehd-tab-' + ctx.tab + '">' + body + '</div>' +
			footer +
		'</section>';
	}

	function stripPageThumbHtml(page, index, sharedThumbs) {
		if (page && page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
			var loaded = loadedSpriteUrls.has(page.thumb);
			var loading = !loaded && pendingSpriteUrls.has(page.thumb);
			var inner = (loaded || loading) ? spriteInnerHtml(page.thumb, page.sprite, 40, 52, 'contain') : '';
			return '<span class="ehD-viewer-strip-thumb' + (loaded ? ' is-loaded' : '') + '" data-sprite-url="' + esc(page.thumb) + '" data-sprite-x="' + (Number(page.sprite.x) || 0) + '" data-sprite-y="' + (Number(page.sprite.y) || 0) + '" data-sprite-w="' + (Number(page.sprite.w) || 0) + '" data-sprite-h="' + (Number(page.sprite.h) || 0) + '" data-sprite-state="' + (loaded ? 'loaded' : (loading ? 'loading' : 'pending')) + '">' + inner + '<span class="ehD-viewer-strip-thumb-loading" aria-hidden="true"></span></span>';
		}
		if (page && page.thumb && !isSheetThumb(page, sharedThumbs)) {
			return '<span class="ehD-viewer-strip-thumb"><img src="' + esc(page.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>';
		}
		return '<span class="ehD-viewer-strip-thumb ehD-viewer-strip-thumb--empty">' + index + '</span>';
	}

	function stripPageButtonHtml(index, page, current, sharedThumbs) {
		var label = esc(t('viewer.open', { n: index }));
		return '<button class="ehD-viewer-strip-page' + (current ? ' is-current' : '') + '" type="button" data-action="viewer-page" data-page="' + index + '" aria-label="' + label + '" title="' + label + '"' + (current ? ' aria-current="page"' : '') + '>' +
			stripPageThumbHtml(page, index, sharedThumbs) +
			'<span class="ehD-viewer-strip-num">' + index + '</span>' +
		'</button>';
	}

	function stripCoverThumbHtml(target) {
		var thumb = renderCoverThumb(target.thumb, target.thumbSprite, 40, 52, 'ehD-viewer-strip-cover-thumb');
		if (target.thumb && target.thumbSprite && Number(target.thumbSprite.w) > 0 && Number(target.thumbSprite.h) > 0) {
			var loaded = loadedSpriteUrls.has(target.thumb);
			thumb = '<span class="ehD-viewer-strip-cover-sprite' + (loaded ? ' is-loaded' : '') + '" data-sprite-url="' + esc(target.thumb) + '">' + thumb + '<span class="ehD-viewer-strip-thumb-loading" aria-hidden="true"></span></span>';
		}
		return thumb;
	}

	function markStripSpritesLoaded(url) {
		var nodes = shadow.querySelectorAll('[data-sprite-url]');
		for (var i = 0; i < nodes.length; i++) {
			if (nodes[i].getAttribute('data-sprite-url') !== url) continue;
			if (!nodes[i].querySelector('.ehD-sprite-inner')) continue;
			nodes[i].classList.add('is-loaded');
			nodes[i].setAttribute('data-sprite-state', 'loaded');
		}
	}

	function preloadStripSprite(url) {
		if (!url || loadedSpriteUrls.has(url) || pendingSpriteUrls.has(url)) return;
		if (!win || typeof win.Image !== 'function') {
			loadedSpriteUrls.add(url);
			markStripSpritesLoaded(url);
			return;
		}
		pendingSpriteUrls.add(url);
		var img = new win.Image();
		img.onload = function () {
			pendingSpriteUrls.delete(url);
			loadedSpriteUrls.add(url);
			markStripSpritesLoaded(url);
		};
		img.onerror = function () {
			pendingSpriteUrls.delete(url);
			loadedSpriteUrls.add(url);
			markStripSpritesLoaded(url);
		};
		img.src = url;
	}

	function activateStripSpriteThumb(node) {
		if (!node) return;
		var state = node.getAttribute('data-sprite-state');
		if (state === 'loading' || state === 'loaded') return;
		var url = node.getAttribute('data-sprite-url');
		var w = Number(node.getAttribute('data-sprite-w')) || 0;
		var h = Number(node.getAttribute('data-sprite-h')) || 0;
		if (!url || w <= 0 || h <= 0) {
			node.setAttribute('data-sprite-state', 'loaded');
			return;
		}
		node.setAttribute('data-sprite-state', 'loading');
		if (!node.querySelector('.ehD-sprite-inner')) {
			var inner = spriteInnerHtml(url, {
				x: Number(node.getAttribute('data-sprite-x')) || 0,
				y: Number(node.getAttribute('data-sprite-y')) || 0,
				w: w,
				h: h
			}, 40, 52, 'contain');
			var overlay = node.querySelector('.ehD-viewer-strip-thumb-loading');
			if (overlay) overlay.insertAdjacentHTML('beforebegin', inner);
			else node.insertAdjacentHTML('afterbegin', inner);
		}
		if (loadedSpriteUrls.has(url)) {
			node.classList.add('is-loaded');
			node.setAttribute('data-sprite-state', 'loaded');
		}
		else {
			preloadStripSprite(url);
		}
	}

	function disconnectStripObserver() {
		if (stripObserver) {
			try { stripObserver.disconnect(); } catch (e) {}
			stripObserver = null;
		}
		stripObserverTrack = null;
	}

	function hydrateViewerStripSprites() {
		var coverNodes = shadow.querySelectorAll('.ehD-viewer-strip-cover-sprite[data-sprite-url]');
		for (var c = 0; c < coverNodes.length; c++) {
			var coverUrl = coverNodes[c].getAttribute('data-sprite-url');
			if (!coverUrl) continue;
			if (loadedSpriteUrls.has(coverUrl)) {
				coverNodes[c].classList.add('is-loaded');
				coverNodes[c].setAttribute('data-sprite-state', 'loaded');
			}
			else preloadStripSprite(coverUrl);
		}
		var track = shadow.querySelector('.ehD-viewer-strip-track');
		if (!track) {
			disconnectStripObserver();
			return;
		}
		var thumbs = Array.prototype.slice.call(track.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]'));
		if (!thumbs.length) {
			disconnectStripObserver();
			return;
		}
		var currentPage = Number(ui.viewer && ui.viewer.page) || 0;
		var currentBtn = track.querySelector('.ehD-viewer-strip-page.is-current');
		if (currentBtn) currentPage = Number(currentBtn.getAttribute('data-page')) || currentPage;
		function pageOfThumb(thumb) {
			var button = thumb.parentElement;
			return button ? Number(button.getAttribute('data-page')) || 0 : 0;
		}
		for (var i = 0; i < thumbs.length; i++) {
			var page = pageOfThumb(thumbs[i]);
			if (currentPage && Math.abs(page - currentPage) <= VIEWER_STRIP_LAZY_NEIGHBORS) activateStripSpriteThumb(thumbs[i]);
		}
		if (win && typeof win.IntersectionObserver === 'function') {
			if (!stripObserver || stripObserverTrack !== track || !track.isConnected) {
				disconnectStripObserver();
				try {
					stripObserver = new win.IntersectionObserver(function (entries) {
						for (var e = 0; e < entries.length; e++) {
							if (entries[e].isIntersecting) activateStripSpriteThumb(entries[e].target);
						}
					}, { root: track, rootMargin: '0px 160px', threshold: 0.01 });
					stripObserverTrack = track;
				}
				catch (e) {
					stripObserver = null;
					stripObserverTrack = null;
				}
			}
			if (stripObserver) {
				for (var j = 0; j < thumbs.length; j++) {
					if (thumbs[j].getAttribute('data-sprite-state') !== 'loaded') stripObserver.observe(thumbs[j]);
				}
			}
		}
		else {
			disconnectStripObserver();
		}
		if (!stripObserver) {
			for (var k = 0; k < thumbs.length; k++) {
				var fallbackPage = pageOfThumb(thumbs[k]);
				if (currentPage && Math.abs(fallbackPage - currentPage) <= VIEWER_STRIP_LAZY_NEIGHBORS + 1) activateStripSpriteThumb(thumbs[k]);
			}
		}
	}

	function expandViewerStrip(track, from, to, prepend) {
		if (!track || !lastCtx || !lastCtx.viewer) return;
		var pages = lastCtx.viewer.pages && lastCtx.viewer.pages.pages ? lastCtx.viewer.pages.pages : [];
		var pageByIndex = {};
		for (var i = 0; i < pages.length; i++) pageByIndex[pages[i].index] = pages[i];
		var sharedThumbs = sharedThumbUrls(pages);
		var html = '';
		for (var index = from; index <= to; index++) html += stripPageButtonHtml(index, pageByIndex[index], false, sharedThumbs);
		if (!html) return;
		var oldScrollWidth = track.scrollWidth;
		var oldScrollLeft = track.scrollLeft;
		if (prepend) track.insertAdjacentHTML('afterbegin', html);
		else track.insertAdjacentHTML('beforeend', html);
		var currentStart = Number(track.getAttribute('data-strip-start')) || 0;
		var currentEnd = Number(track.getAttribute('data-strip-end')) || 0;
		track.setAttribute('data-strip-start', String(prepend ? from : currentStart));
		track.setAttribute('data-strip-end', String(prepend ? currentEnd : to));
		if (prepend) {
			var addedWidth = track.scrollWidth - oldScrollWidth;
			track.scrollLeft = oldScrollLeft + addedWidth;
		}
		hydrateViewerStripSprites();
	}

	function onViewerStripScroll(event) {
		hideStripPreview();
		var track = event.currentTarget;
		if (!track || !lastCtx || !lastCtx.viewer) return;
		if (track.getAttribute('data-strip-all') === '1') return;
		var total = Number(track.getAttribute('data-strip-total')) || 0;
		if (total <= VIEWER_STRIP_ALL_LIMIT) return;
		var start = Number(track.getAttribute('data-strip-start')) || 0;
		var end = Number(track.getAttribute('data-strip-end')) || 0;
		if (!start || !end) return;
		var threshold = 80;
		if (track.scrollLeft <= threshold && start > 1) {
			expandViewerStrip(track, Math.max(1, start - VIEWER_STRIP_WINDOW), start - 1, true);
		}
		else if (track.scrollLeft + track.clientWidth >= track.scrollWidth - threshold && end < total) {
			expandViewerStrip(track, end + 1, Math.min(total, end + VIEWER_STRIP_WINDOW), false);
		}
	}

	var VIEWER_THUMB_PLACEHOLDER_MIN_WIDTH = 240;
	var VIEWER_STRIP_PREVIEW_WIDTH = 160;
	var VIEWER_STRIP_PREVIEW_HEIGHT = 208;

	function viewerThumbPlaceholderHtml(page, index, sharedThumbs, boxW, boxH) {
		if (!page || !page.thumb) return '';
		var width = Number(boxW) > 0 ? Number(boxW) : VIEWER_THUMB_PLACEHOLDER_MIN_WIDTH;
		var height = Number(boxH) > 0 ? Number(boxH) : Math.round(width * 1.3);
		var inner = '';
		var attrs = '';
		var sprite = page.sprite;
		if (sprite && Number(sprite.w) > 0 && Number(sprite.h) > 0) {
			inner = spriteInnerHtml(page.thumb, sprite, width, height, 'contain');
			if (!inner) return '';
			attrs = ' data-ph-sprite="1" data-ph-url="' + esc(page.thumb) + '" data-ph-x="' + (Number(sprite.x) || 0) + '" data-ph-y="' + (Number(sprite.y) || 0) + '" data-ph-w="' + (Number(sprite.w) || 0) + '" data-ph-h="' + (Number(sprite.h) || 0) + '" data-ph-box-w="' + Math.round(width) + '" data-ph-box-h="' + Math.round(height) + '"';
		}
		else if (!isSheetThumb(page, sharedThumbs)) {
			inner = '<img src="' + esc(page.thumb) + '" alt="" referrerpolicy="no-referrer" draggable="false">';
		}
		if (!inner) return '';
		return '<div class="ehD-viewer-empty ehD-viewer-thumb-ph" aria-hidden="true"' + attrs + '>' +
			'<span class="ehD-viewer-thumb-ph-bg">' + inner + '</span>' +
			'<span class="ehD-viewer-thumb-ph-num">#' + index + '</span>' +
		'</div>';
	}

	function hydrateViewerThumbPlaceholders() {
		var nodes = shadow.querySelectorAll('.ehD-viewer-thumb-ph[data-ph-sprite]');
		for (var i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			var box = node.closest ? (node.closest('.ehD-viewer-flow-page') || node.closest('.ehD-viewer-stage')) : null;
			var width = box ? Number(box.clientWidth) || 0 : 0;
			var height = box ? Number(box.clientHeight) || 0 : 0;
			if (!(width > 0) || !(height > 0)) continue;
			if (Math.abs(width - (Number(node.getAttribute('data-ph-box-w')) || 0)) < 1 && Math.abs(height - (Number(node.getAttribute('data-ph-box-h')) || 0)) < 1) continue;
			var bg = node.querySelector('.ehD-viewer-thumb-ph-bg');
			if (!bg) continue;
			bg.innerHTML = spriteInnerHtml(node.getAttribute('data-ph-url'), {
				x: Number(node.getAttribute('data-ph-x')) || 0,
				y: Number(node.getAttribute('data-ph-y')) || 0,
				w: Number(node.getAttribute('data-ph-w')) || 0,
				h: Number(node.getAttribute('data-ph-h')) || 0
			}, width, height, 'contain');
			node.setAttribute('data-ph-box-w', String(Math.round(width)));
			node.setAttribute('data-ph-box-h', String(Math.round(height)));
		}
	}

	function stripPreviewHoverCapable() {
		if (!win || typeof win.matchMedia !== 'function') return true;
		try {
			var query = win.matchMedia('(hover: hover)');
			return !!(query && query.matches);
		}
		catch (e) {
			return true;
		}
	}

	function ensureStripPreviewEl() {
		if (stripPreviewEl && stripPreviewEl.parentNode === layerEl) return stripPreviewEl;
		stripPreviewEl = doc.createElement('div');
		stripPreviewEl.className = 'ehD-viewer-strip-preview';
		stripPreviewEl.setAttribute('aria-hidden', 'true');
		stripPreviewEl.setAttribute('hidden', '');
		layerEl.appendChild(stripPreviewEl);
		return stripPreviewEl;
	}

	function stripPagePreviewContent(page, pageIndex, total, sharedThumbs) {
		if (!page || !page.thumb) return null;
		var inner = '';
		if (page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
			inner = spriteInnerHtml(page.thumb, page.sprite, VIEWER_STRIP_PREVIEW_WIDTH, VIEWER_STRIP_PREVIEW_HEIGHT, 'contain');
		}
		else if (!isSheetThumb(page, sharedThumbs)) {
			inner = '<img src="' + esc(page.thumb) + '" alt="" referrerpolicy="no-referrer">';
		}
		if (!inner) return null;
		return { html: inner, caption: t('viewer.page', { n: pageIndex, total: total || '?' }) };
	}

	function stripCoverPreviewContent(target, isPrev) {
		if (!target) return null;
		var inner = '';
		if (target.thumb && target.thumbSprite && Number(target.thumbSprite.w) > 0 && Number(target.thumbSprite.h) > 0) {
			inner = spriteInnerHtml(target.thumb, target.thumbSprite, VIEWER_STRIP_PREVIEW_WIDTH, VIEWER_STRIP_PREVIEW_HEIGHT, 'contain');
		}
		else if (target.thumb && !isSheetThumb({ thumb: target.thumb }, null)) {
			inner = '<img src="' + esc(target.thumb) + '" alt="" referrerpolicy="no-referrer">';
		}
		if (!inner) return null;
		return { html: inner, caption: t(isPrev ? 'viewer.prevGalleryLabel' : 'viewer.nextGalleryLabel') };
	}

	function positionStripPreview(button, preview) {
		if (!button || !preview || typeof button.getBoundingClientRect !== 'function') return;
		var rect = button.getBoundingClientRect();
		var previewRect = typeof preview.getBoundingClientRect === 'function' ? preview.getBoundingClientRect() : null;
		var width = previewRect && previewRect.width > 0 ? previewRect.width : VIEWER_STRIP_PREVIEW_WIDTH + 14;
		var height = previewRect && previewRect.height > 0 ? previewRect.height : VIEWER_STRIP_PREVIEW_HEIGHT + 34;
		var viewportWidth = Number(win && win.innerWidth) || 1024;
		var viewportHeight = Number(win && win.innerHeight) || 768;
		var margin = 8;
		var gap = 10;
		var left = rect.left + rect.width / 2 - width / 2;
		left = Math.max(margin, Math.min(viewportWidth - width - margin, left));
		var top = rect.top - height - gap;
		if (top < margin) top = rect.bottom + gap;
		if (top + height > viewportHeight - margin) top = Math.max(margin, viewportHeight - height - margin);
		preview.style.left = Math.round(left) + 'px';
		preview.style.top = Math.round(top) + 'px';
	}

	function hideStripPreview() {
		stripPreviewButton = null;
		stripPreviewState = null;
		if (!stripPreviewEl) return;
		stripPreviewEl.setAttribute('hidden', '');
		stripPreviewEl.removeAttribute('data-page');
		stripPreviewEl.innerHTML = '';
	}

	function showStripPreview(button) {
		if (!ui.viewer || !lastCtx || !lastCtx.viewer || !button) return;
		var viewer = lastCtx.viewer;
		var pages = viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
		var total = Math.max(Number(viewer.total) || 0, pages.length);
		var content = null;
		var nextState = null;
		if (button.classList.contains('ehD-viewer-strip-page')) {
			var pageIndex = Number(button.getAttribute('data-page')) || 0;
			if (pageIndex <= 0) return;
			var page = null;
			for (var i = 0; i < pages.length; i++) {
				if (Number(pages[i].index) === pageIndex) {
					page = pages[i];
					break;
				}
			}
			if (!page) page = pages[pageIndex - 1] || null;
			content = stripPagePreviewContent(page, pageIndex, total, sharedThumbUrls(pages));
			nextState = { page: String(pageIndex), action: null };
		}
		else if (button.classList.contains('ehD-viewer-strip-cover')) {
			var action = button.getAttribute('data-action');
			var isPrev = action === 'viewer-gallery-prev';
			var target = isPrev ? viewer.prev : (action === 'viewer-gallery-next' ? viewer.next : null);
			content = stripCoverPreviewContent(target, isPrev);
			nextState = { page: null, action: action || null };
		}
		if (!content) {
			hideStripPreview();
			return;
		}
		var preview = ensureStripPreviewEl();
		stripPreviewButton = button;
		stripPreviewState = nextState;
		preview.innerHTML = '<div class="ehD-viewer-strip-preview-frame">' + content.html + '</div><span class="ehD-viewer-strip-preview-cap">' + esc(content.caption) + '</span>';
		if (nextState && nextState.page !== null) preview.setAttribute('data-page', nextState.page);
		else preview.removeAttribute('data-page');
		preview.removeAttribute('hidden');
		positionStripPreview(button, preview);
	}

	function syncStripPreviewAfterRender() {
		if (!stripPreviewState) return;
		if (!ui.viewer || !stripPreviewHoverCapable()) {
			hideStripPreview();
			return;
		}
		var state = stripPreviewState;
		var button = null;
		if (state.page !== null && state.page !== undefined) button = shadow.querySelector('.ehD-viewer-strip-page[data-page="' + state.page + '"]');
		else if (state.action) button = shadow.querySelector('.ehD-viewer-strip-cover[data-action="' + state.action + '"]');
		if (!button) {
			hideStripPreview();
			return;
		}
		showStripPreview(button);
		if (stripPreviewState) stripPreviewState = state;
	}

	function onStripPreviewOver(event) {
		if (!ui.viewer || !stripPreviewHoverCapable()) return;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		if (!target.closest('.ehD-viewer-strip')) return;
		var button = target.closest('.ehD-viewer-strip-page, .ehD-viewer-strip-cover');
		if (!button || button === stripPreviewButton) return;
		showStripPreview(button);
	}

	function onStripPreviewOut(event) {
		if (!stripPreviewButton) return;
		var target = event.target;
		var button = target && typeof target.closest === 'function' ? target.closest('.ehD-viewer-strip-page, .ehD-viewer-strip-cover') : null;
		if (button !== stripPreviewButton) return;
		var related = event.relatedTarget;
		if (related && button.contains(related)) return;
		hideStripPreview();
	}

	var FLOW_DEFAULT_RATIO_W = 200;
	var FLOW_DEFAULT_RATIO_H = 283;

	function viewerReadingMode() {
		return ui.settingsSaved && ui.settingsSaved['viewer-reading'] === 'continuous' ? 'continuous' : 'single';
	}

	function viewerZoomEnabled() {
		return !!(ui.settingsSaved && ui.settingsSaved['viewer-zoom'] === true);
	}

	function currentViewerImageState() {
		var viewer = lastCtx && lastCtx.viewer;
		if (!viewer) return null;
		if (viewerReadingMode() === 'continuous') {
			var pagesState = viewer.pages || {};
			var pages = pagesState.pages || [];
			var total = Math.max(Number(viewer.total) || 0, pages.length);
			var pageIndex = ui.viewer && ui.viewer.page === null ? (total || 1) : Math.max(1, Math.min(total || 1, Number(ui.viewer && ui.viewer.page) || 1));
			var flowImages = viewer.flowImages || null;
			var flowState = flowImages && flowImages[pageIndex] ? flowImages[pageIndex] : null;
			if (!flowState && Number(viewer.pageIndex) === pageIndex) flowState = viewer.fullImage || null;
			return flowState;
		}
		return viewer.fullImage || null;
	}

	function viewerZoomDisplayImage() {
		if (viewerReadingMode() === 'continuous') {
			var pageIndex = Math.max(1, Number(ui.viewer && ui.viewer.page) || 1);
			var node = flowPageNodeAt(pageIndex);
			return node ? node.querySelector('img.ehD-viewer-flow-img') : null;
		}
		var layer = shadow.querySelector('.ehD-viewer-zoom-layer');
		if (!layer) return null;
		var imgs = layer.querySelectorAll('img');
		for (var i = 0; i < imgs.length; i++) {
			if (imgs[i].closest && imgs[i].closest('.ehD-viewer-thumb-ph')) continue;
			return imgs[i];
		}
		return null;
	}

	function viewerZoomDisplaySize(img) {
		if (viewerReadingMode() === 'continuous') {
			var pageIndex = Math.max(1, Number(ui.viewer && ui.viewer.page) || 1);
			var node = flowPageNodeAt(pageIndex);
			if (!node) return null;
			var flow = flowEl || shadow.querySelector('.ehD-viewer-flow');
			var flowWidth = flow ? Number(flow.clientWidth) || 0 : 0;
			var nodeWidth = Number(node.offsetWidth) || 0;
			var nodeHeight = Number(node.offsetHeight) || 0;
			var scale = Number(ui.viewerZoom && ui.viewerZoom.scale) || 1;
			if (flowWidth > 0) {
				var flowHeight = 0;
				if (nodeWidth > 0 && nodeHeight > 0) flowHeight = flowWidth * (nodeHeight / nodeWidth);
				else if (nodeHeight > 0 && scale > 0) flowHeight = nodeHeight / scale;
				else {
					var ratioParts = String(node.getAttribute('data-flow-ratio') || '').split('/');
					var ratioWidth = parseFloat(ratioParts[0]) || 0;
					var ratioHeight = parseFloat(ratioParts[1]) || 0;
					if (ratioWidth > 0 && ratioHeight > 0) flowHeight = flowWidth * (ratioHeight / ratioWidth);
				}
				if (flowHeight > 0) return { width: flowWidth, height: flowHeight };
				return null;
			}
			if (nodeWidth > 0 && nodeHeight > 0) {
				var factor = Math.max(1, scale);
				return { width: nodeWidth / factor, height: nodeHeight / factor };
			}
			return null;
		}
		var imageWidth = img && Number(img.offsetWidth) > 0 ? Number(img.offsetWidth) : 0;
		var imageHeight = img && Number(img.offsetHeight) > 0 ? Number(img.offsetHeight) : 0;
		if (imageWidth > 0 && imageHeight > 0) return { width: imageWidth, height: imageHeight };
		var stage = shadow.querySelector('.ehD-viewer-stage');
		var stageWidth = stage ? (parseFloat(stage.style.width) || Number(stage.clientWidth) || 0) : 0;
		var stageHeight = stage ? (parseFloat(stage.style.height) || Number(stage.clientHeight) || 0) : 0;
		if (stageWidth > 0 && stageHeight > 0) return { width: stageWidth, height: stageHeight };
		return null;
	}

	function viewerZoomMaxScale() {
		var img = viewerZoomDisplayImage();
		var state = currentViewerImageState();
		var resolution = state && state.src ? state.resolution : null;
		var resWidth = resolution ? Number(resolution.width) : 0;
		var resHeight = resolution ? Number(resolution.height) : 0;
		if (!(resWidth > 0) || !(resHeight > 0)) {
			resWidth = img ? Number(img.naturalWidth) || 0 : 0;
			resHeight = img ? Number(img.naturalHeight) || 0 : 0;
		}
		if (!(resWidth > 0) || !(resHeight > 0)) return VIEWER_ZOOM_MAX;
		var display = viewerZoomDisplaySize(img);
		if (!display) return VIEWER_ZOOM_MAX;
		var ratio = Math.min(resWidth / display.width, resHeight / display.height);
		if (!isFinite(ratio) || !(ratio > 0)) return VIEWER_ZOOM_MAX;
		return Math.max(VIEWER_ZOOM_MIN, Math.min(VIEWER_ZOOM_MAX, Math.max(ratio, VIEWER_ZOOM_MIN_REACH)));
	}

	function clampViewerZoom(scale, maxScale) {
		var value = Number(scale);
		if (!isFinite(value)) value = VIEWER_ZOOM_MIN;
		var upper = maxScale === undefined ? viewerZoomMaxScale() : Number(maxScale);
		if (!isFinite(upper) || upper < VIEWER_ZOOM_MIN) upper = VIEWER_ZOOM_MIN;
		if (upper > VIEWER_ZOOM_MAX) upper = VIEWER_ZOOM_MAX;
		return Math.max(VIEWER_ZOOM_MIN, Math.min(upper, value));
	}

	function resetViewerZoomState() {
		ui.viewerZoom = { scale: VIEWER_ZOOM_MIN, tx: 0, ty: 0 };
	}

	function flowPageNodeAt(index) {
		return flowPages[index - 1] || null;
	}

	function flowNodeTop(node) {
		return Number(node && node.offsetTop) || 0;
	}

	function flowNodeHeight(node) {
		return Number(node && node.offsetHeight) || 0;
	}

	function flowPageRatio(page, measured) {
		if (measured && measured.w > 0 && measured.h > 0) return measured;
		if (page && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
			return { w: Number(page.sprite.w), h: Number(page.sprite.h) };
		}
		return { w: FLOW_DEFAULT_RATIO_W, h: FLOW_DEFAULT_RATIO_H };
	}

	function flowPageRatioStyle(ratio) {
		return round(ratio.w, 2) + ' / ' + round(ratio.h, 2);
	}

	function setFlowPageRatio(node, index, width, height) {
		if (!node || !(width > 0) || !(height > 0)) return;
		var next = flowPageRatioStyle({ w: width, h: height });
		if (node.getAttribute('data-flow-ratio') === next) return;
		var flow = flowEl;
		var oldHeight = flowNodeHeight(node);
		var oldTop = flowNodeTop(node);
		var scrollTop = flow ? Number(flow.scrollTop) || 0 : 0;
		node.setAttribute('data-flow-ratio', next);
		node.style.aspectRatio = next;
		if (flow && oldHeight > 0) {
			var newHeight = flowNodeHeight(node);
			if (oldTop + oldHeight <= scrollTop + 0.5) {
				flow.scrollTop = Math.max(0, scrollTop + (newHeight - oldHeight));
			}
		}
		if (index) flowRatios[index] = { w: width, h: height };
	}

	function buildFlowPages(flow, total) {
		if (!flow) return;
		if (!total) {
			flowPages = [];
			return;
		}
		var ratio = flowPageRatioStyle(flowPageRatio(null, null));
		var html = '';
		for (var i = 1; i <= total; i++) {
			html += '<div class="ehD-viewer-flow-page" data-flow-page="' + i + '" style="aspect-ratio:' + ratio + '"><div class="ehD-viewer-flow-placeholder">#' + i + '</div></div>';
		}
		flow.innerHTML = html;
		flowPages = Array.prototype.slice.call(flow.children);
	}

	function flowStatusHtml(pagesState, total) {
		if (pagesState.loading && !(pagesState.pages && pagesState.pages.length) && !total) {
			return '<div class="ehD-viewer-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
		}
		if (pagesState.error && !(pagesState.pages && pagesState.pages.length)) {
			return '<div class="ehD-viewer-empty"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-pages-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
		}
		if (!total) return '<div class="ehD-viewer-empty">' + esc(t('viewer.empty')) + '</div>';
		return '';
	}

	function computeFlowRange(flow, total) {
		if (!flow || !flowPages.length) return { start: 1, end: 0 };
		var clientHeight = Number(flow.clientHeight) || 0;
		if (clientHeight <= 0) {
			var current = Math.max(1, Math.min(total, Number(ui.viewer && ui.viewer.page) || 1));
			return { start: Math.max(1, current - 1), end: Math.min(total, current + 1) };
		}
		var scrollTop = Number(flow.scrollTop) || 0;
		var margin = clientHeight;
		var top = scrollTop - margin;
		var bottom = scrollTop + clientHeight + margin;
		var first = flowPages.length - 1;
		var lo = 0;
		var hi = flowPages.length - 1;
		while (lo <= hi) {
			var mid = (lo + hi) >> 1;
			if (flowNodeTop(flowPages[mid]) + flowNodeHeight(flowPages[mid]) > top) {
				first = mid;
				hi = mid - 1;
			}
			else lo = mid + 1;
		}
		var last = 0;
		lo = 0;
		hi = flowPages.length - 1;
		while (lo <= hi) {
			var mid2 = (lo + hi) >> 1;
			if (flowNodeTop(flowPages[mid2]) < bottom) {
				last = mid2;
				lo = mid2 + 1;
			}
			else hi = mid2 - 1;
		}
		if (last < first) last = first;
		return { start: first + 1, end: Math.min(total, last + 1) };
	}

	function computeFlowCurrentPage(flow, total) {
		if (!flow || !flowPages.length) return Math.max(1, Math.min(total || 1, Number(ui.viewer && ui.viewer.page) || 1));
		var clientHeight = Number(flow.clientHeight) || 0;
		if (clientHeight <= 0) return Math.max(1, Math.min(total, Number(ui.viewer && ui.viewer.page) || 1));
		var line = (Number(flow.scrollTop) || 0) + clientHeight * 0.4;
		var lo = 0;
		var hi = flowPages.length - 1;
		var idx = 0;
		while (lo <= hi) {
			var mid = (lo + hi) >> 1;
			if (flowNodeTop(flowPages[mid]) <= line) {
				idx = mid;
				lo = mid + 1;
			}
			else hi = mid - 1;
		}
		return Math.max(1, Math.min(total, idx + 1));
	}

	function captureFlowZoomAnchor(flow, pointer) {
		if (!flow || !flowPages.length) return null;
		var clientHeight = Number(flow.clientHeight) || 0;
		if (clientHeight <= 0) return null;
		var usePointer = !!(pointer && isFinite(Number(pointer.x)) && isFinite(Number(pointer.y)));
		var viewportX = 0;
		var viewportY = 0;
		var lineOffset;
		if (usePointer) {
			var rect = typeof flow.getBoundingClientRect === 'function' ? flow.getBoundingClientRect() : null;
			var rectLeft = rect && isFinite(Number(rect.left)) ? Number(rect.left) : 0;
			var rectTop = rect && isFinite(Number(rect.top)) ? Number(rect.top) : 0;
			viewportX = Number(pointer.x) - rectLeft;
			viewportY = Number(pointer.y) - rectTop;
			var clientWidth = Number(flow.clientWidth) || 0;
			if (clientWidth > 0) viewportX = Math.max(0, Math.min(clientWidth, viewportX));
			viewportY = Math.max(0, Math.min(clientHeight, viewportY));
			lineOffset = viewportY;
		}
		else {
			lineOffset = clientHeight * 0.4;
		}
		var line = (Number(flow.scrollTop) || 0) + lineOffset;
		var lo = 0;
		var hi = flowPages.length - 1;
		var idx = 0;
		while (lo <= hi) {
			var mid = (lo + hi) >> 1;
			if (flowNodeTop(flowPages[mid]) <= line) {
				idx = mid;
				lo = mid + 1;
			}
			else hi = mid - 1;
		}
		var node = flowPages[idx];
		var height = Math.max(1, flowNodeHeight(node));
		var fraction = Math.max(0, Math.min(1, (line - flowNodeTop(node)) / height));
		var leftFraction;
		if (usePointer) {
			var pageWidth = Math.max(1, Number(node.offsetWidth) || 0);
			var pageLeft = Number(node.offsetLeft) || 0;
			var contentX = (Number(flow.scrollLeft) || 0) + viewportX;
			leftFraction = Math.max(0, Math.min(1, (contentX - pageLeft) / pageWidth));
		}
		else {
			var maxLeft = Math.max(0, (Number(flow.scrollWidth) || 0) - (Number(flow.clientWidth) || 0));
			leftFraction = maxLeft > 0 ? (Number(flow.scrollLeft) || 0) / maxLeft : 0;
		}
		return {
			index: idx,
			fraction: fraction,
			leftFraction: leftFraction,
			lineOffset: lineOffset,
			pointerX: usePointer ? viewportX : null,
			pointerY: usePointer ? viewportY : null
		};
	}

	function restoreFlowZoomAnchor(flow, anchor) {
		if (!flow || !anchor || !flowPages.length) return;
		var node = flowPages[Math.min(flowPages.length - 1, Math.max(0, anchor.index))];
		if (!node) return;
		var top = flowNodeTop(node) + anchor.fraction * flowNodeHeight(node);
		flow.scrollTop = Math.max(0, top - anchor.lineOffset);
		var maxLeft = Math.max(0, (Number(flow.scrollWidth) || 0) - (Number(flow.clientWidth) || 0));
		if (anchor.pointerX !== null && anchor.pointerX !== undefined) {
			var pageWidth = Math.max(0, Number(node.offsetWidth) || 0);
			var pageLeft = Number(node.offsetLeft) || 0;
			var contentX = pageLeft + anchor.leftFraction * pageWidth;
			flow.scrollLeft = Math.max(0, Math.min(maxLeft, contentX - anchor.pointerX));
		}
		else {
			flow.scrollLeft = Math.max(0, Math.round(anchor.leftFraction * maxLeft));
		}
	}

	var VIEWER_STAGE_DESKTOP_CHROME = 218;
	var VIEWER_STAGE_NARROW_CHROME = 198;
	var VIEWER_STAGE_BODY_PADDING = 20;
	var VIEWER_STAGE_NAV_TOTAL = 72;
	var VIEWER_STAGE_GAP_TOTAL = 16;
	var VIEWER_STAGE_MIN_WIDTH = 100;
	var VIEWER_STAGE_MIN_HEIGHT = 120;

	function viewerCssPx(style, prop, fallback) {
		if (!style) return fallback;
		var raw = style[prop];
		if (raw === undefined || raw === null || raw === '') return fallback;
		var value = parseFloat(raw);
		return isFinite(value) ? value : fallback;
	}

	function viewerRectSize(el) {
		if (!el) return null;
		var rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
		var width = rect && Number(rect.width) > 0 ? Number(rect.width) : (Number(el.clientWidth) || 0);
		var height = rect && Number(rect.height) > 0 ? Number(rect.height) : (Number(el.clientHeight) || 0);
		if (!(width > 0) || !(height > 0)) return null;
		return { width: width, height: height };
	}

	function estimateViewerStageSize() {
		var vw = (win && win.innerWidth) || 1024;
		var vh = (win && win.innerHeight) || 768;
		var narrow = vw <= 520;
		var panelW = vw * 0.9;
		var panelH = vh - 32;
		var chrome = narrow ? VIEWER_STAGE_NARROW_CHROME : VIEWER_STAGE_DESKTOP_CHROME;
		return {
			width: Math.round(Math.max(VIEWER_STAGE_MIN_WIDTH, panelW - VIEWER_STAGE_BODY_PADDING - VIEWER_STAGE_NAV_TOTAL - VIEWER_STAGE_GAP_TOTAL) * 100) / 100,
			height: Math.round(Math.max(VIEWER_STAGE_MIN_HEIGHT, panelH - chrome) * 100) / 100
		};
	}

	function measureViewerStageSize() {
		var body = shadow.querySelector('.ehD-viewer-body');
		if (!body) return null;
		var bodySize = viewerRectSize(body);
		if (!bodySize) return null;
		var cs = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(body) : null;
		var applied = cs && cs.display === 'flex' ? cs : null;
		var padL = viewerCssPx(applied, 'paddingLeft', 10);
		var padR = viewerCssPx(applied, 'paddingRight', 10);
		var padT = viewerCssPx(applied, 'paddingTop', 10);
		var padB = viewerCssPx(applied, 'paddingBottom', 10);
		var gap = viewerCssPx(applied, 'columnGap', viewerCssPx(applied, 'gap', 8));
		var children = body.children || [];
		var navTotal = 0;
		for (var i = 0; i < children.length; i++) {
			var child = children[i];
			if (!child.classList || !child.classList.contains('ehD-viewer-nav')) continue;
			var navSize = viewerRectSize(child);
			navTotal += navSize ? navSize.width : 36;
		}
		var gapTotal = Math.max(0, children.length - 1) * gap;
		var width = bodySize.width - padL - padR - navTotal - gapTotal;
		var height = bodySize.height - padT - padB;
		if (!(width > 0) || !(height > 0)) return null;
		return {
			width: Math.round(width * 100) / 100,
			height: Math.round(height * 100) / 100
		};
	}

	function syncViewerStageSize() {
		if (!ui.viewer || viewerReadingMode() === 'continuous') return null;
		var stage = shadow.querySelector('.ehD-viewer-stage');
		if (!stage) return null;
		var size = measureViewerStageSize() || estimateViewerStageSize();
		var width = Math.max(1, Math.round(size.width * 100) / 100);
		var height = Math.max(1, Math.round(size.height * 100) / 100);
		var widthText = width + 'px';
		var heightText = height + 'px';
		if (stage.style.width !== widthText) stage.style.width = widthText;
		if (stage.style.height !== heightText) stage.style.height = heightText;
		return { width: width, height: height };
	}

	function singleZoomBounds() {
		var stage = shadow.querySelector('.ehD-viewer-stage');
		var layer = stage ? stage.querySelector('.ehD-viewer-zoom-layer') : null;
		var content = layer ? layer.firstElementChild : null;
		var stageW = stage ? (parseFloat(stage.style.width) || Number(stage.clientWidth) || 0) : 0;
		var stageH = stage ? (parseFloat(stage.style.height) || Number(stage.clientHeight) || 0) : 0;
		var contentW = content && Number(content.offsetWidth) > 0 ? Number(content.offsetWidth) : stageW;
		var contentH = content && Number(content.offsetHeight) > 0 ? Number(content.offsetHeight) : stageH;
		var scale = Number(ui.viewerZoom.scale) || 1;
		return {
			maxTx: Math.max(0, (contentW * scale - stageW) / 2),
			maxTy: Math.max(0, (contentH * scale - stageH) / 2)
		};
	}

	function clampSingleZoomPan() {
		var zoom = ui.viewerZoom;
		if (zoom.scale <= VIEWER_ZOOM_MIN + 0.0001) {
			zoom.tx = 0;
			zoom.ty = 0;
			return;
		}
		var bounds = singleZoomBounds();
		zoom.tx = Math.max(-bounds.maxTx, Math.min(bounds.maxTx, Number(zoom.tx) || 0));
		zoom.ty = Math.max(-bounds.maxTy, Math.min(bounds.maxTy, Number(zoom.ty) || 0));
	}

	function viewerZoomToggleOut(scale) {
		return (Number(scale) || 1) >= VIEWER_ZOOM_TOGGLE - 0.0001;
	}

	function applyViewerZoomDom() {
		var root = shadow.querySelector('.ehD-viewer');
		if (!root) return;
		var zoom = ui.viewerZoom;
		var scale = Number(zoom.scale) || 1;
		var tx = Number(zoom.tx) || 0;
		var ty = Number(zoom.ty) || 0;
		root.setAttribute('data-zoom', String(scale));
		var layer = root.querySelector('.ehD-viewer-zoom-layer');
		if (layer) {
			layer.style.transform = scale === 1 && tx === 0 && ty === 0 ? '' : 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
			layer.classList.toggle('is-zoomed', scale > 1.0001);
		}
		var flow = root.querySelector('.ehD-viewer-flow');
		if (flow) {
			flow.style.setProperty('--ehd-viewer-zoom', String(scale));
			flow.setAttribute('data-zoom', String(scale));
		}
	}

	function setSingleViewerZoomAtPoint(scale, clientX, clientY) {
		var stage = shadow.querySelector('.ehD-viewer-stage');
		if (!stage) return;
		var currentScale = Number(ui.viewerZoom.scale) || 1;
		var tx = Number(ui.viewerZoom.tx) || 0;
		var ty = Number(ui.viewerZoom.ty) || 0;
		if (scale <= VIEWER_ZOOM_MIN + 0.0001) {
			ui.viewerZoom = { scale: VIEWER_ZOOM_MIN, tx: 0, ty: 0 };
			applyViewerZoomDom();
			return;
		}
		var rect = typeof stage.getBoundingClientRect === 'function' ? stage.getBoundingClientRect() : null;
		var width = rect && Number(rect.width) > 0 ? Number(rect.width) : (parseFloat(stage.style.width) || Number(stage.clientWidth) || 0);
		var height = rect && Number(rect.height) > 0 ? Number(rect.height) : (parseFloat(stage.style.height) || Number(stage.clientHeight) || 0);
		var left = rect && isFinite(Number(rect.left)) ? Number(rect.left) : 0;
		var top = rect && isFinite(Number(rect.top)) ? Number(rect.top) : 0;
		var px = (Number(clientX) || 0) - (left + width / 2);
		var py = (Number(clientY) || 0) - (top + height / 2);
		var nextTx = px - ((px - tx) / currentScale) * scale;
		var nextTy = py - ((py - ty) / currentScale) * scale;
		ui.viewerZoom = { scale: scale, tx: nextTx, ty: nextTy };
		clampSingleZoomPan();
		applyViewerZoomDom();
	}

	function setViewerZoom(nextScale, options) {
		if (!ui.viewer || !viewerZoomEnabled()) return;
		options = options || {};
		var scale = clampViewerZoom(nextScale);
		if (viewerReadingMode() === 'continuous') {
			var flow = flowEl || shadow.querySelector('.ehD-viewer-flow');
			var pointer = options.pointer && isFinite(Number(options.pointer.x)) && isFinite(Number(options.pointer.y)) ? { x: Number(options.pointer.x), y: Number(options.pointer.y) } : null;
			var anchor = flow && !options.reset ? captureFlowZoomAnchor(flow, pointer) : null;
			ui.viewerZoom = { scale: scale, tx: 0, ty: 0 };
			applyViewerZoomDom();
			if (flow && anchor) restoreFlowZoomAnchor(flow, anchor);
			if (flow && options.reset) flow.scrollLeft = 0;
			if (flow) {
				if (syncViewerFlow(lastCtx)) render();
			}
		}
		else if (options.pointer) {
			setSingleViewerZoomAtPoint(scale, Number(options.pointer.x), Number(options.pointer.y));
		}
		else {
			ui.viewerZoom = { scale: scale, tx: options.reset ? 0 : (Number(ui.viewerZoom.tx) || 0), ty: options.reset ? 0 : (Number(ui.viewerZoom.ty) || 0) };
			clampSingleZoomPan();
			applyViewerZoomDom();
		}
	}

	function unmountFlowPage(node) {
		if (!node) return;
		var idx = Number(node.getAttribute('data-flow-page')) || 0;
		node.classList.remove('is-mounted');
		node.innerHTML = '<div class="ehD-viewer-flow-placeholder">#' + idx + '</div>';
		delete flowSignatures[idx];
		flowMounted.delete(idx);
	}

	function flowPageContentHtml(viewer, pagesState, imageMode, index, page, sharedThumbs, boxW, boxH) {
		var flowImages = viewer.flowImages || null;
		var state = flowImages && flowImages[index] ? flowImages[index] : null;
		if (!state && viewer.pageIndex === index) state = viewer.fullImage || null;
		if (state && state.src) {
			var imgHtml = '<img class="ehD-viewer-flow-img" src="' + esc(state.src) + '" alt="' + esc(page && page.name ? page.name : ('#' + index)) + '" referrerpolicy="no-referrer" draggable="false">';
			return { kind: 'img', html: imgHtml };
		}
		var placeholderHtml = viewerThumbPlaceholderHtml(page, index, sharedThumbs, boxW, boxH);
		if (state && state.error) {
			var errorKey = imageMode === 'full' ? 'viewer.full.error' : 'viewer.resample.error';
			return {
				kind: 'error',
				html: placeholderHtml + '<div class="ehD-viewer-full-status ehD-viewer-full-status--error"><span class="ehD-viewer-full-pill"><span class="ehD-split-error">' + esc(t(errorKey, { reason: state.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-full-retry" data-page="' + index + '">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></span></div>'
			};
		}
		if (state && state.unavailable) {
			return { kind: 'empty', html: placeholderHtml + '<div class="ehD-viewer-full-status"><span class="ehD-viewer-full-pill">#' + index + '</span></div>' };
		}
		if (state && state.loading) {
			var stateLoadingKey = imageMode === 'full' ? 'viewer.full.loading' : 'viewer.resample.loading';
			return { kind: 'loading', html: placeholderHtml + '<div class="ehD-viewer-full-status ehD-viewer-full-status--loading"><span class="ehD-viewer-full-pill">' + icon('loader', 'is-spinning') + '<span>' + esc(t(stateLoadingKey)) + '</span></span></div>' };
		}
		if (!page || !page.url) {
			if (pagesState.loading || pagesState.complete === false) {
				return { kind: 'loading', html: placeholderHtml + '<div class="ehD-viewer-full-status ehD-viewer-full-status--loading"><span class="ehD-viewer-full-pill">' + icon('loader', 'is-spinning') + '<span>' + esc(t('viewer.pageLoading')) + '</span></span></div>' };
			}
			return { kind: 'empty', html: placeholderHtml + '<div class="ehD-viewer-full-status"><span class="ehD-viewer-full-pill">#' + index + '</span></div>' };
		}
		var loadKey = imageMode === 'full' ? 'viewer.full.loading' : 'viewer.resample.loading';
		return { kind: 'loading', html: placeholderHtml + '<div class="ehD-viewer-full-status ehD-viewer-full-status--loading"><span class="ehD-viewer-full-pill">' + icon('loader', 'is-spinning') + '<span>' + esc(t(loadKey)) + '</span></span></div>' };
	}

	function mountFlowPage(node, index, ctx, page, pagesState, imageMode, sharedThumbs) {
		if (!node) return;
		var ratio = flowPageRatio(page, flowRatios[index]);
		var boxW = Number(node.clientWidth) || (flowEl && Number(flowEl.clientWidth)) || VIEWER_THUMB_PLACEHOLDER_MIN_WIDTH;
		var boxH = Number(node.clientHeight) || Math.round(boxW * ratio.h / ratio.w) || Math.round(boxW * 1.3);
		var content = flowPageContentHtml(ctx.viewer, pagesState, imageMode, index, page, sharedThumbs, boxW, boxH);
		var signature = imageMode + '|' + content.kind + '|' + content.html;
		if (flowSignatures[index] === signature && flowMounted.has(index)) return;
		node.innerHTML = content.html;
		node.classList.add('is-mounted');
		flowMounted.add(index);
		flowSignatures[index] = signature;
		var img = node.querySelector('img.ehD-viewer-flow-img');
		if (img && content.kind === 'img') {
			img.addEventListener('load', function () {
				if (!img.isConnected) return;
				if (img.naturalWidth > 0 && img.naturalHeight > 0) setFlowPageRatio(node, index, img.naturalWidth, img.naturalHeight);
			});
		}
	}

	function updateFlowPageRatios(pages) {
		if (!flowPages.length || !pages || !pages.length) return;
		for (var i = 0; i < pages.length; i++) {
			var page = pages[i];
			if (!page || !page.sprite) continue;
			var index = Number(page.index) || (i + 1);
			var node = flowPageNodeAt(index);
			if (!node) continue;
			var ratio = flowPageRatio(page, flowRatios[index]);
			var next = flowPageRatioStyle(ratio);
			if (node.getAttribute('data-flow-ratio') === next) continue;
			setFlowPageRatio(node, index, ratio.w, ratio.h);
		}
	}

	function resetFlowState() {
		if (flowScrollRaf !== null) {
			if (flowScrollRafType === 'raf' && win && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(flowScrollRaf);
			else clearTimeout(flowScrollRaf);
			flowScrollRaf = null;
			flowScrollRafType = '';
		}
		flowEl = null;
		flowKey = '';
		flowPages = [];
		flowMounted.clear();
		flowSignatures = {};
		flowRatios = {};
		flowScrollTarget = null;
		ui.viewerFlowRange = null;
	}

	function syncViewerFlow(ctx) {
		var flow = shadow.querySelector('.ehD-viewer-flow');
		if (!flow || !ui.viewer || !ctx || !ctx.viewer || viewerReadingMode() !== 'continuous') {
			if (flowEl) resetFlowState();
			return false;
		}
		var viewer = ctx.viewer;
		var pagesState = viewer.pages || {};
		var pages = pagesState.pages || [];
		var total = Math.max(Number(viewer.total) || 0, pages.length);
		var imageMode = VIEWER_IMAGE_MODES.indexOf(viewer.imageMode) >= 0 ? viewer.imageMode : 'resample';
		var key = ui.viewer.source + ':' + ui.viewer.id + ':' + imageMode + ':' + total;
		var rebuilt = false;
		if (flowEl !== flow || flowKey !== key) {
			flowEl = flow;
			flowKey = key;
			flowPages = [];
			flowMounted.clear();
			flowSignatures = {};
			flowRatios = {};
			buildFlowPages(flow, total);
			rebuilt = true;
			if (flow.__ehdFlowBound !== true) {
				flow.__ehdFlowBound = true;
				flow.addEventListener('scroll', onFlowScroll, { passive: true });
			}
		}
		if (!flowPages.length) {
			if (ui.viewerFlowRange !== null) ui.viewerFlowRange = null;
			return false;
		}
		updateFlowPageRatios(pages);
		var totalNodes = flowPages.length;
		var current = Math.max(1, Math.min(totalNodes, Number(ui.viewer.page) || 1));
		var scrollTarget = flowScrollTarget !== null ? flowScrollTarget : (rebuilt ? current : null);
		if (scrollTarget !== null) {
			var targetNode = flowPageNodeAt(Math.max(1, Math.min(totalNodes, scrollTarget)));
			if (targetNode) {
				var baseTop = flowNodeTop(flowPages[0]);
				flow.scrollTop = Math.max(0, flowNodeTop(targetNode) - baseTop);
				flow.scrollLeft = 0;
			}
			flowScrollTarget = null;
		}
		var range = computeFlowRange(flow, totalNodes);
		var rangeChanged = !ui.viewerFlowRange || ui.viewerFlowRange.start !== range.start || ui.viewerFlowRange.end !== range.end;
		if (rangeChanged) ui.viewerFlowRange = { start: range.start, end: range.end };
		var pageByIndex = {};
		for (var i = 0; i < pages.length; i++) pageByIndex[pages[i].index] = pages[i];
		var sharedThumbs = sharedThumbUrls(pages);
		Array.from(flowMounted).forEach(function (mountedIndex) {
			if (mountedIndex < range.start || mountedIndex > range.end) unmountFlowPage(flowPageNodeAt(mountedIndex));
		});
		for (var idx = range.start; idx <= range.end; idx++) {
			var node = flowPageNodeAt(idx);
			if (!node) continue;
			mountFlowPage(node, idx, ctx, pageByIndex[idx] || null, pagesState, imageMode, sharedThumbs);
		}
		return rangeChanged;
	}

	function scheduleFlowScrollFrame(callback) {
		if (win && typeof win.requestAnimationFrame === 'function') {
			flowScrollRafType = 'raf';
			return win.requestAnimationFrame(callback);
		}
		flowScrollRafType = 'timeout';
		return setTimeout(callback, 16);
	}

	function handleFlowScrollNow() {
		if (!flowEl || !ui.viewer || viewerReadingMode() !== 'continuous') return;
		var total = flowPages.length;
		if (!total) return;
		var current = computeFlowCurrentPage(flowEl, total);
		var range = computeFlowRange(flowEl, total);
		var pageChanged = current !== Number(ui.viewer.page);
		var rangeChanged = !ui.viewerFlowRange || ui.viewerFlowRange.start !== range.start || ui.viewerFlowRange.end !== range.end;
		if (pageChanged) ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: current };
		if (rangeChanged) ui.viewerFlowRange = { start: range.start, end: range.end };
		if (pageChanged || rangeChanged) render();
	}

	function onFlowScroll() {
		if (!flowEl || !ui.viewer || viewerReadingMode() !== 'continuous') return;
		if (flowScrollRaf !== null) return;
		flowScrollRaf = scheduleFlowScrollFrame(function () {
			flowScrollRaf = null;
			flowScrollRafType = '';
			handleFlowScrollNow();
		});
	}

	function touchDistance(t1, t2) {
		var dx = (Number(t1.clientX) || 0) - (Number(t2.clientX) || 0);
		var dy = (Number(t1.clientY) || 0) - (Number(t2.clientY) || 0);
		return Math.sqrt(dx * dx + dy * dy);
	}

	function handleViewerSwipe(startX, startY, endX, endY) {
		if (!ui.viewer || viewerReadingMode() !== 'single') return false;
		if ((Number(ui.viewerZoom.scale) || 1) > 1.0001) return false;
		var action = resolveViewerSwipe(endX - startX, endY - startY);
		if (!action) return false;
		if (action === 'next') stepViewer(1);
		else if (action === 'prev') stepViewer(-1);
		else if (action === 'nextGallery') stepViewerGallery(1);
		else if (action === 'prevGallery') stepViewerGallery(-1);
		return true;
	}

	function onViewerTouchStart(event) {
		if (!ui.viewer) return;
		var touches = event.touches;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var inFlow = !!target.closest('.ehD-viewer-flow');
		var inStage = !!target.closest('.ehD-viewer-stage');
		if (!inFlow && !inStage) return;
		if (touches && touches.length >= 2) {
			viewerSwipeTouch = null;
			if (viewerDrag && viewerDrag.mode === 'swipe') viewerDrag = null;
			if (!viewerZoomEnabled()) return;
			viewerTouch = { startDistance: Math.max(1, touchDistance(touches[0], touches[1])), startScale: Number(ui.viewerZoom.scale) || 1 };
			return;
		}
		if (!touches || touches.length !== 1) return;
		if (!inStage) return;
		if (viewerReadingMode() !== 'single') return;
		var scale = Number(ui.viewerZoom.scale) || 1;
		if (scale > 1.0001) return;
		if (viewerDrag && viewerDrag.mode === 'swipe') return;
		if (target.closest('button, a, input, select, textarea, [data-action]')) return;
		var touch = touches[0];
		var touchX = Number(touch.clientX) || 0;
		var touchY = Number(touch.clientY) || 0;
		viewerSwipeTouch = { startX: touchX, startY: touchY, lastX: touchX, lastY: touchY };
	}

	function onViewerTouchMove(event) {
		if (!ui.viewer) return;
		var touches = event.touches;
		if (viewerSwipeTouch) {
			if (!touches || touches.length !== 1) {
				viewerSwipeTouch = null;
			}
			else {
				var touch = touches[0];
				var touchX = Number(touch.clientX) || 0;
				var touchY = Number(touch.clientY) || 0;
				viewerSwipeTouch.lastX = touchX;
				viewerSwipeTouch.lastY = touchY;
				var swipeDx = touchX - viewerSwipeTouch.startX;
				var swipeDy = touchY - viewerSwipeTouch.startY;
				if ((Math.abs(swipeDx) > VIEWER_SWIPE_SLOP || Math.abs(swipeDy) > VIEWER_SWIPE_SLOP) && event.cancelable) event.preventDefault();
				return;
			}
		}
		if (!viewerTouch || !viewerZoomEnabled()) return;
		if (!touches || touches.length < 2) {
			viewerTouch = null;
			return;
		}
		if (event.cancelable) event.preventDefault();
		var distance = Math.max(1, touchDistance(touches[0], touches[1]));
		setViewerZoom(viewerTouch.startScale * (distance / viewerTouch.startDistance));
	}

	function onViewerTouchEnd(event) {
		if (!event.touches || event.touches.length < 2) viewerTouch = null;
		if (!viewerSwipeTouch) return;
		var touches = event.touches || [];
		if (touches.length !== 0) {
			viewerSwipeTouch = null;
			return;
		}
		var swipe = viewerSwipeTouch;
		viewerSwipeTouch = null;
		if (event.type === 'touchcancel') return;
		var endX = swipe.lastX;
		var endY = swipe.lastY;
		var changed = event.changedTouches;
		if (changed && changed.length) {
			if (typeof changed[0].clientX === 'number') endX = changed[0].clientX;
			if (typeof changed[0].clientY === 'number') endY = changed[0].clientY;
		}
		handleViewerSwipe(swipe.startX, swipe.startY, endX, endY);
	}

	function onViewerPointerDown(event) {
		if (!ui.viewer || viewerDrag) return;
		if (event.button !== undefined && event.button !== 0) return;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var scale = Number(ui.viewerZoom.scale) || 1;
		var zoomed = scale > 1.0001;
		if (viewerReadingMode() === 'continuous') {
			if (!zoomed || !viewerZoomEnabled()) return;
			var flow = target.closest('.ehD-viewer-flow');
			if (!flow || event.pointerType === 'touch') return;
			viewerDrag = { mode: 'flow', pointerId: event.pointerId, startX: Number(event.clientX) || 0, startY: Number(event.clientY) || 0, startLeft: Number(flow.scrollLeft) || 0, startTop: Number(flow.scrollTop) || 0, flow: flow };
			if (event.cancelable) event.preventDefault();
			return;
		}
		var stage = target.closest('.ehD-viewer-stage');
		if (!stage) return;
		if (zoomed) {
			if (!viewerZoomEnabled()) return;
			viewerDrag = { mode: 'single', pointerId: event.pointerId, startX: Number(event.clientX) || 0, startY: Number(event.clientY) || 0, startTx: Number(ui.viewerZoom.tx) || 0, startTy: Number(ui.viewerZoom.ty) || 0 };
			var layer = stage.querySelector('.ehD-viewer-zoom-layer');
			if (layer) layer.classList.add('is-dragging');
			if (event.cancelable) event.preventDefault();
			return;
		}
		if (event.pointerType === 'touch') return;
		if (viewerSwipeTouch) return;
		if (target.closest('button, a, input, select, textarea, [data-action]')) return;
		var startX = Number(event.clientX) || 0;
		var startY = Number(event.clientY) || 0;
		viewerDrag = { mode: 'swipe', pointerId: event.pointerId, startX: startX, startY: startY, lastX: startX, lastY: startY };
	}

	function onViewerPointerMove(event) {
		if (!viewerDrag) return;
		if (viewerDrag.pointerId !== undefined && event.pointerId !== undefined && event.pointerId !== viewerDrag.pointerId) return;
		var dx = (Number(event.clientX) || 0) - viewerDrag.startX;
		var dy = (Number(event.clientY) || 0) - viewerDrag.startY;
		if (viewerDrag.mode === 'flow') {
			var flow = viewerDrag.flow;
			if (!flow) return;
			flow.scrollLeft = viewerDrag.startLeft - dx;
			flow.scrollTop = viewerDrag.startTop - dy;
		}
		else if (viewerDrag.mode === 'swipe') {
			viewerDrag.lastX = Number(event.clientX) || 0;
			viewerDrag.lastY = Number(event.clientY) || 0;
			if ((Math.abs(dx) > VIEWER_SWIPE_SLOP || Math.abs(dy) > VIEWER_SWIPE_SLOP) && event.cancelable) event.preventDefault();
			return;
		}
		else {
			ui.viewerZoom.tx = viewerDrag.startTx + dx;
			ui.viewerZoom.ty = viewerDrag.startTy + dy;
			clampSingleZoomPan();
			applyViewerZoomDom();
		}
		if (event.cancelable) event.preventDefault();
	}

	function onViewerPointerUp(event) {
		if (!viewerDrag) return;
		var drag = viewerDrag;
		viewerDrag = null;
		if (drag.mode === 'single') {
			var layer = shadow.querySelector('.ehD-viewer-zoom-layer');
			if (layer) layer.classList.remove('is-dragging');
			return;
		}
		if (drag.mode === 'swipe') {
			if (event && (event.type === 'pointercancel' || event.type === 'touchcancel')) return;
			var endX = drag.lastX;
			var endY = drag.lastY;
			if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number' && (event.clientX !== 0 || event.clientY !== 0 || (drag.lastX === 0 && drag.lastY === 0))) {
				endX = event.clientX;
				endY = event.clientY;
			}
			handleViewerSwipe(drag.startX, drag.startY, endX, endY);
		}
	}

	function viewerWheelDeltaPx(event, pageSize) {
		var delta = Number(event.deltaY) || 0;
		var mode = Number(event.deltaMode) || 0;
		if (mode === 1) delta *= 16;
		else if (mode === 2) delta *= (Number(pageSize) > 0 ? Number(pageSize) : 800);
		return delta;
	}

	function onViewerWheel(event) {
		if (!ui.viewer || !viewerZoomEnabled()) return;
		if (!event) return;
		var deltaY = Number(event.deltaY) || 0;
		if (deltaY === 0) return;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var stage = target.closest('.ehD-viewer-stage');
		var flow = stage ? null : target.closest('.ehD-viewer-flow');
		if (!stage && !flow) return;
		if (flow && !event.ctrlKey && !event.metaKey) return;
		var currentScale = Number(ui.viewerZoom.scale) || 1;
		var pageSize = 0;
		if (stage) {
			var rect = typeof stage.getBoundingClientRect === 'function' ? stage.getBoundingClientRect() : null;
			pageSize = rect && Number(rect.height) > 0 ? Number(rect.height) : (parseFloat(stage.style.height) || Number(stage.clientHeight) || 0);
		}
		else {
			pageSize = Number(flow.clientHeight) || 0;
		}
		var factor = Math.exp(-viewerWheelDeltaPx(event, pageSize) * VIEWER_ZOOM_WHEEL_K);
		if (!isFinite(factor) || factor <= 0) return;
		if (event.cancelable) event.preventDefault();
		var nextScale = clampViewerZoom(currentScale * factor);
		if (Math.abs(nextScale - currentScale) < 0.00001) return;
		var clientX = Number(event.clientX) || 0;
		var clientY = Number(event.clientY) || 0;
		if (stage) setSingleViewerZoomAtPoint(nextScale, clientX, clientY);
		else setViewerZoom(nextScale, { pointer: { x: clientX, y: clientY } });
	}

	function onViewerDblClick(event) {
		if (!ui.viewer || !viewerZoomEnabled()) return;
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		if (!target.closest('.ehD-viewer-stage') && !target.closest('.ehD-viewer-flow')) return;
		if (event.cancelable) event.preventDefault();
		var maxScale = viewerZoomMaxScale();
		if (maxScale <= VIEWER_ZOOM_MIN + 0.0001) return;
		var current = Number(ui.viewerZoom.scale) || 1;
		var toggleOut = current >= maxScale - 0.0001 || viewerZoomToggleOut(current);
		setViewerZoom(toggleOut ? VIEWER_ZOOM_MIN : Math.min(VIEWER_ZOOM_TOGGLE, maxScale), { reset: true });
	}

	function onViewerResize() {
		hideStripPreview();
		scheduleVisibleDetailPages();
		syncPanelZoom();
		if (ui.rangeDialog) positionRangeDialog();
		if (ui.metaMenuOpen) positionMetaMenu();
		if (panelDrag) {
			var dragPanel = shadow.querySelector('.ehD-panel');
			if (dragPanel) {
				var dragSize = measurePanelBox(dragPanel);
				panelDrag.width = dragSize.width;
				panelDrag.height = dragSize.height;
			}
			var dragPos = clampPanelPosition(panelDrag.left, panelDrag.top, panelDrag.width, panelDrag.height, getRangeDialogViewport());
			panelDrag.left = dragPos.left;
			panelDrag.top = dragPos.top;
			applyPanelDragPosition(dragPanel, dragPos.left, dragPos.top);
		}
		if (!ui.viewer) return;
		if (viewerReadingMode() === 'continuous') {
			if (flowEl) {
				var range = computeFlowRange(flowEl, flowPages.length);
				if (!ui.viewerFlowRange || ui.viewerFlowRange.start !== range.start || ui.viewerFlowRange.end !== range.end) {
					ui.viewerFlowRange = { start: range.start, end: range.end };
					render();
				}
			}
		}
		else {
			syncViewerStageSize();
			var resizeMaxZoom = viewerZoomMaxScale();
			var resizeScale = Number(ui.viewerZoom.scale) || 1;
			var resizeClamped = resizeScale > resizeMaxZoom + 0.0001;
			if (resizeClamped) ui.viewerZoom.scale = resizeMaxZoom;
			if (resizeClamped || resizeScale > 1) {
				clampSingleZoomPan();
				applyViewerZoomDom();
			}
		}
		hydrateViewerThumbPlaceholders();
	}

	function renderViewerHtml(ctx) {
		var viewer = ctx.viewer;
		if (!ui.viewer || !viewer) return '';
		var pagesState = viewer.pages || {};
		var pages = pagesState.pages || [];
		var total = Math.max(Number(viewer.total) || 0, pages.length);
		var pageIndex = ui.viewer.page === null ? (total || 1) : Math.max(1, Math.min(total || 1, Number(ui.viewer.page) || 1));
		var pageByIndex = {};
		pages.forEach(function (page) { pageByIndex[page.index] = page; });
		var sharedThumbs = sharedThumbUrls(pages);
		var page = pageByIndex[pageIndex] || { index: pageIndex, name: '', thumb: '' };
		var name = page.name || ('#' + (pageIndex < 10 ? '0' : '') + pageIndex);
		var gallery = viewer.gallery || {};
		var galleryTitle = getGalleryDisplayTitle(gallery, ctx.galleryTitleMode) || ('#' + (gallery.gid || ''));
		var stageBox = estimateViewerStageSize();
		var stageW = stageBox.width;
		var stageH = stageBox.height;
		var imageMode = VIEWER_IMAGE_MODES.indexOf(viewer.imageMode) >= 0 ? viewer.imageMode : 'resample';
		var readingMode = viewerReadingMode();
		var zoomEnabled = viewerZoomEnabled();
		var zoom = ui.viewerZoom;
		var zoomScale = Number(zoom.scale) || 1;
		var zoomTx = Number(zoom.tx) || 0;
		var zoomTy = Number(zoom.ty) || 0;
		var fullImage = viewer.fullImage || null;
		var currentImageState = fullImage;
		if (readingMode === 'continuous') {
			var flowImageStates = viewer.flowImages || null;
			currentImageState = flowImageStates && flowImageStates[pageIndex] ? flowImageStates[pageIndex] : null;
			if (!currentImageState && Number(viewer.pageIndex) === pageIndex) currentImageState = fullImage;
		}
		var resolutionText = '';
		var resolution = currentImageState && currentImageState.src ? currentImageState.resolution : null;
		if (resolution) {
			var resolutionWidth = Number(resolution.width);
			var resolutionHeight = Number(resolution.height);
			if (isFinite(resolutionWidth) && isFinite(resolutionHeight) && resolutionWidth > 0 && resolutionHeight > 0 && Math.floor(resolutionWidth) === resolutionWidth && Math.floor(resolutionHeight) === resolutionHeight) {
				resolutionText = resolutionWidth + ' x ' + resolutionHeight;
			}
		}
		var resolutionHtml = resolutionText ? '<span class="ehD-viewer-resolution">' + esc(resolutionText) + '</span>' : '';
		var fallbackBadgeHtml = currentImageState && currentImageState.src && currentImageState.fallback
			? '<span class="ehD-viewer-fallback-badge">' + esc(t('viewer.full.fallback')) + '</span>'
			: '';
		var imageHtml;
		if (pagesState.loading && !pages.length) {
			imageHtml = '<div class="ehD-viewer-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
		}
		else if (pagesState.error) {
			imageHtml = '<div class="ehD-viewer-empty"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-pages-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
		}
		else {
			var baseImageHtml;
			if (fullImage && fullImage.src) {
				baseImageHtml = '<img class="ehD-viewer-img ehD-viewer-full-img" src="' + esc(fullImage.src) + '" alt="' + esc(name) + '" referrerpolicy="no-referrer" draggable="false">';
			}
			else if (page.thumb) {
				baseImageHtml = viewerThumbPlaceholderHtml(page, pageIndex, sharedThumbs, stageW, stageH) || ('<div class="ehD-viewer-empty">#' + pageIndex + '</div>');
			}
			else if (pagesState.complete === false) {
				baseImageHtml = '<div class="ehD-viewer-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('viewer.pageLoading')) + '</div>';
			}
			else {
				baseImageHtml = '<div class="ehD-viewer-empty">' + esc(t('viewer.empty')) + '</div>';
			}
			var fullOverlayHtml = '';
			if (fullImage && !fullImage.src) {
				if (fullImage.error) {
					var errorKey = imageMode === 'full' ? 'viewer.full.error' : 'viewer.resample.error';
					fullOverlayHtml = '<div class="ehD-viewer-full-status ehD-viewer-full-status--error"><span class="ehD-viewer-full-pill"><span class="ehD-split-error">' + esc(t(errorKey, { reason: fullImage.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-full-retry" data-page="' + pageIndex + '">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></span></div>';
				}
				else if (fullImage.loading) {
					var loadingKey = imageMode === 'full' ? 'viewer.full.loading' : 'viewer.resample.loading';
					fullOverlayHtml = '<div class="ehD-viewer-full-status ehD-viewer-full-status--loading"><span class="ehD-viewer-full-pill">' + icon('loader', 'is-spinning') + '<span>' + esc(t(loadingKey)) + '</span></span></div>';
				}
			}
			var zoomTransform = zoomScale !== 1 || zoomTx !== 0 || zoomTy !== 0 ? ' style="transform:translate(' + zoomTx + 'px, ' + zoomTy + 'px) scale(' + zoomScale + ')"' : '';
			var zoomLayerHtml = '<div class="ehD-viewer-zoom-layer' + (zoomScale > 1.0001 ? ' is-zoomed' : '') + '"' + zoomTransform + '>' + baseImageHtml + '</div>';
			imageHtml = zoomLayerHtml + fullOverlayHtml;
		}
		var hasPrev = pageIndex > 1 || !!viewer.prev;
		var hasNext = (total > 0 && pageIndex < total) || !!viewer.next;
		var prevDisabled = !hasPrev;
		var nextDisabled = !hasNext;
		var prevBoundary = pageIndex <= 1 && !!viewer.prev;
		var nextBoundary = (total === 0 || pageIndex >= total) && !!viewer.next;
		var prevLabel = prevBoundary ? t('viewer.prevGalleryLabel') : t('viewer.prev');
		var nextLabel = nextBoundary ? t('viewer.nextGalleryLabel') : t('viewer.next');
		var closeLabel = t('viewer.close');
		var viewerGid = gallery.gid || (viewer.source === 'listing' ? viewer.id : '');
		var viewerAddConfirm = !!viewerGid && ctx.addConfirmGid !== undefined && ctx.addConfirmGid !== null && String(ctx.addConfirmGid) === String(viewerGid);
		var viewerAddState = addListState(viewerGid && ctx.queueByGid ? ctx.queueByGid[viewerGid] : null, 'listing.addOne', viewerAddConfirm);
		var viewerAddButton = viewerGid
			? '<button class="ehD-icon-btn ehD-viewer-add" type="button" data-action="toggle-gallery" data-gid="' + esc(viewerGid) + '" data-add-state="' + viewerAddState.state + '" aria-pressed="' + (viewerAddState.pressed ? 'true' : 'false') + '" aria-label="' + esc(viewerAddState.label) + '" title="' + esc(viewerAddState.label) + '">' + icon(viewerAddState.icon) + '</button>'
			: '';
		var modeIndex = VIEWER_IMAGE_MODES.indexOf(imageMode);
		if (modeIndex < 0) modeIndex = 0;
		var nextImageMode = VIEWER_IMAGE_MODES[(modeIndex + 1) % VIEWER_IMAGE_MODES.length];
		var imageModeLabel = t('viewer.imageMode', {
			mode: t('s.viewer-image.' + imageMode),
			next: t('s.viewer-image.' + nextImageMode)
		});
		var viewerModeButton = '<button class="ehD-icon-btn ehD-viewer-mode" type="button" data-action="toggle-viewer-image" data-mode="' + imageMode + '" aria-label="' + esc(imageModeLabel) + '" title="' + esc(imageModeLabel) + '">' + icon('image') + '<span class="ehD-viewer-mode-label">' + esc(t('viewer.imageModeShort.' + imageMode)) + '</span></button>';
		var nextReadingMode = readingMode === 'continuous' ? 'single' : 'continuous';
		var readingModeLabel = t('viewer.readingMode', {
			mode: t('s.viewer-reading.' + readingMode),
			next: t('s.viewer-reading.' + nextReadingMode)
		});
		var viewerReadingButton = '<button class="ehD-icon-btn ehD-viewer-mode ehD-viewer-reading" type="button" data-action="toggle-viewer-reading" data-reading="' + readingMode + '" aria-label="' + esc(readingModeLabel) + '" title="' + esc(readingModeLabel) + '">' + icon(readingMode === 'continuous' ? 'layers' : 'columns') + '<span class="ehD-viewer-mode-label">' + esc(t('s.viewer-reading.' + readingMode)) + '</span></button>';
		var immersive = !!ui.viewerImmersive;
		var immersiveLabel = t('viewer.immersiveEnter');
		var viewerImmersiveButton = '<button class="ehD-icon-btn ehD-viewer-immersive" type="button" data-action="toggle-viewer-immersive" aria-pressed="' + (immersive ? 'true' : 'false') + '" aria-label="' + esc(immersiveLabel) + '" title="' + esc(immersiveLabel) + '">' + icon('maximize') + '</button>';
		var immersiveExitLabel = t('viewer.immersiveExit');
		var immersiveExitHtml = immersive
			? '<button class="ehD-viewer-mode ehD-viewer-immersive-exit" type="button" data-action="toggle-viewer-immersive" aria-label="' + esc(immersiveExitLabel) + '" title="' + esc(immersiveExitLabel) + '">' + icon('restore') + '<span>' + esc(immersiveExitLabel) + '</span></button>'
			: '';
		var galleryCount = viewer.count > 1 ? '<span class="ehD-viewer-gallery-count">' + ((Number(viewer.index) || 0) + 1) + '/' + viewer.count + '</span>' : '';
		var stripAll = total > 0 && total <= VIEWER_STRIP_ALL_LIMIT;
		var stripStart = stripAll ? 1 : Math.max(1, pageIndex - VIEWER_STRIP_WINDOW);
		var stripEnd = stripAll ? total : Math.min(total || pageIndex, pageIndex + VIEWER_STRIP_WINDOW);
		var stripPagesHtml = '';
		var stripRenderedStart = 0;
		var stripRenderedEnd = 0;
		if (pagesState.loading && !pages.length) {
			stripPagesHtml = '<span class="ehD-viewer-strip-empty ehD-viewer-strip-empty--loading">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</span>';
		}
		else if (pagesState.error && !pages.length) {
			stripPagesHtml = '<span class="ehD-viewer-strip-empty ehD-viewer-strip-empty--error"><span>' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span><button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="viewer-pages-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></span>';
		}
		else if (total > 0) {
			stripRenderedStart = stripStart;
			stripRenderedEnd = stripEnd;
			for (var stripIndex = stripStart; stripIndex <= stripEnd; stripIndex++) {
				stripPagesHtml += stripPageButtonHtml(stripIndex, pageByIndex[stripIndex], stripIndex === pageIndex, sharedThumbs);
			}
		}
		else {
			stripPagesHtml = '<span class="ehD-viewer-strip-empty">' + esc(t('viewer.empty')) + '</span>';
		}
		var prevCoverHtml = '';
		if (viewer.prev) {
			var prevCoverLabel = t('viewer.prevGalleryLabel');
			prevCoverHtml = '<button class="ehD-viewer-strip-cover" type="button" data-action="viewer-gallery-prev" aria-label="' + esc(prevCoverLabel) + '" title="' + esc(prevCoverLabel) + '">' + stripCoverThumbHtml(viewer.prev) + '</button>';
		}
		var nextCoverHtml = '';
		if (viewer.next) {
			var nextCoverLabel = t('viewer.nextGalleryLabel');
			nextCoverHtml = '<button class="ehD-viewer-strip-cover" type="button" data-action="viewer-gallery-next" aria-label="' + esc(nextCoverLabel) + '" title="' + esc(nextCoverLabel) + '">' + stripCoverThumbHtml(viewer.next) + '</button>';
		}
		var stripHtml = '<div class="ehD-viewer-strip" role="region" aria-label="' + esc(t('viewer.strip')) + '">' +
			prevCoverHtml +
			'<div class="ehD-viewer-strip-track" data-strip-start="' + stripRenderedStart + '" data-strip-end="' + stripRenderedEnd + '" data-strip-total="' + total + '" data-strip-all="' + (stripAll ? '1' : '0') + '">' + stripPagesHtml + '</div>' +
			nextCoverHtml +
		'</div>';
		var bodyHtml;
		if (readingMode === 'continuous') {
			var flowInitialHtml = flowStatusHtml(pagesState, total);
			bodyHtml = '<div class="ehD-viewer-body ehD-viewer-body--flow">' +
				'<div class="ehD-viewer-flow" data-flow-total="' + total + '" data-flow-page="' + pageIndex + '" data-zoom="' + zoomScale + '" style="--ehd-viewer-zoom:' + zoomScale + '">' + flowInitialHtml + '</div>' +
			'</div>';
		}
		else {
			bodyHtml = '<div class="ehD-viewer-body">' +
				'<button class="ehD-icon-btn ehD-viewer-nav ehD-viewer-nav--prev" type="button" data-action="viewer-prev"' + (prevDisabled ? ' disabled' : '') + ' aria-label="' + esc(prevLabel) + '" title="' + esc(prevLabel) + '">' + icon('chevronLeft') + '</button>' +
				'<div class="ehD-viewer-stage" style="width:' + stageW + 'px;height:' + stageH + 'px">' + imageHtml + '</div>' +
				'<button class="ehD-icon-btn ehD-viewer-nav ehD-viewer-nav--next" type="button" data-action="viewer-next"' + (nextDisabled ? ' disabled' : '') + ' aria-label="' + esc(nextLabel) + '" title="' + esc(nextLabel) + '">' + icon('chevronRight') + '</button>' +
			'</div>';
		}
		var viewerHint = zoomEnabled ? (t('viewer.hint') + ' · ' + t('viewer.zoomHint')) : t('viewer.hint');
		return '<div class="ehD-viewer' + (immersive ? ' ehD-viewer--immersive' : '') + '" role="dialog" aria-label="' + esc(t('viewer.title')) + '" data-reading="' + readingMode + '" data-zoom="' + zoomScale + '" data-immersive="' + (immersive ? 'true' : 'false') + '">' +
			'<div class="ehD-viewer-backdrop" aria-hidden="true"></div>' +
			'<div class="ehD-viewer-panel">' +
				'<div class="ehD-viewer-head">' +
					'<span class="ehD-viewer-info">' +
						'<span class="ehD-viewer-gallery-row"><span class="ehD-viewer-gallery" title="' + esc(galleryTitle) + '">' + esc(galleryTitle) + '</span>' + galleryCount + '</span>' +
						'<span class="ehD-viewer-sub">' +
							'<span class="ehD-viewer-page">' + esc(t('viewer.page', { n: pageIndex, total: total || '?' })) + '</span>' +
							'<span class="ehD-viewer-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
							resolutionHtml +
							fallbackBadgeHtml +
						'</span>' +
					'</span>' +
					'<div class="ehD-viewer-actions">' + viewerModeButton + viewerReadingButton + viewerAddButton + viewerImmersiveButton +
						'<button class="ehD-icon-btn ehD-viewer-close" id="ehd-viewer-close" type="button" data-action="close-viewer" aria-label="' + esc(closeLabel) + '" title="' + esc(closeLabel) + '">' + icon('x') + '</button>' +
					'</div>' +
				'</div>' +
				bodyHtml +
				stripHtml +
				'<div class="ehD-viewer-foot">' +
					'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm ehD-viewer-step" type="button" data-action="viewer-prev"' + (prevDisabled ? ' disabled' : '') + '>' + icon('chevronLeft') + '<span>' + esc(prevLabel) + '</span></button>' +
					'<div class="ehD-viewer-foot-center"><span class="ehD-viewer-hint">' + esc(viewerHint) + '</span></div>' +
					'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm ehD-viewer-step" type="button" data-action="viewer-next"' + (nextDisabled ? ' disabled' : '') + '>' + icon('chevronRight') + '<span>' + esc(nextLabel) + '</span></button>' +
				'</div>' +
				immersiveExitHtml +
			'</div>' +
		'</div>';
	}

	function centerViewerStrip() {
		var track = shadow.querySelector('.ehD-viewer-strip-track');
		var current = track ? track.querySelector('.ehD-viewer-strip-page.is-current') : null;
		if (!track || !current) return;
		var trackRect = track.getBoundingClientRect();
		var currentRect = current.getBoundingClientRect();
		if (!trackRect.width || !currentRect.width) return;
		var delta = (currentRect.left + currentRect.width / 2) - (trackRect.left + trackRect.width / 2);
		track.scrollLeft = Math.max(0, track.scrollLeft + delta);
	}

	function clearAccountStripTimer() {
		if (accountStripTimer !== null) {
			clearTimeout(accountStripTimer);
			accountStripTimer = null;
		}
	}

	function accountStripPaused() {
		return panelHover || accountStripFocus;
	}

	function applyAccountStripState() {
		var strip = shadow.getElementById('ehd-account-strip');
		if (strip) {
			strip.classList.toggle('is-collapsed', !ui.accountStripOpen);
			strip.setAttribute('aria-hidden', ui.accountStripOpen ? 'false' : 'true');
		}
		var toggle = shadow.querySelector('[data-action="toggle-account-strip"]');
		if (toggle) toggle.setAttribute('aria-expanded', ui.accountStripOpen ? 'true' : 'false');
	}

	function setAccountStripRefreshLoading(loading) {
		var btn = shadow.querySelector('.ehD-account-refresh');
		if (!btn) return;
		btn.disabled = !!loading;
		var svg = btn.querySelector('.ehD-icon');
		if (svg) svg.classList.toggle('is-spinning', !!loading);
	}

	function scheduleAccountStripAutoHide(reset) {
		if (!ui.accountStripOpen || !ui.open || accountStripPaused()) {
			clearAccountStripTimer();
			return;
		}
		if (!reset && accountStripTimer !== null) return;
		clearAccountStripTimer();
		accountStripTimer = setTimeout(function () {
			accountStripTimer = null;
			if (!ui.accountStripOpen || accountStripPaused()) return;
			ui.accountStripOpen = false;
			applyAccountStripState();
		}, ACCOUNT_STRIP_AUTO_HIDE_MS);
	}

	function refreshAccountStripData() {
		if (typeof deps.onRefreshLimits !== 'function') return;
		deps.onRefreshLimits();
		setAccountStripRefreshLoading(true);
	}

	function setAccountStripOpen(open, options) {
		var next = !!open;
		var wasOpen = ui.accountStripOpen;
		ui.accountStripOpen = next;
		applyAccountStripState();
		if (next) {
			if (!wasOpen || (options && options.refresh)) refreshAccountStripData();
			scheduleAccountStripAutoHide(true);
		}
		else {
			clearAccountStripTimer();
		}
	}

	function onPanelEnter() {
		panelHover = true;
		clearAccountStripTimer();
	}

	function onPanelLeave() {
		panelHover = false;
		scheduleAccountStripAutoHide(false);
	}

	function onAccountStripFocusIn() {
		accountStripFocus = true;
		clearAccountStripTimer();
	}

	function onAccountStripFocusOut(event) {
		var strip = shadow.getElementById('ehd-account-strip');
		if (strip && event.relatedTarget && strip.contains(event.relatedTarget)) return;
		accountStripFocus = false;
		scheduleAccountStripAutoHide(false);
	}

	function attachAccountStripListeners() {
		var panel = shadow.querySelector('.ehD-panel');
		if (panel && panel !== boundPanel) {
			boundPanel = panel;
			panel.addEventListener('mouseenter', onPanelEnter);
			panel.addEventListener('mouseleave', onPanelLeave);
		}
		var strip = shadow.getElementById('ehd-account-strip');
		if (strip && strip !== boundStrip) {
			boundStrip = strip;
			strip.addEventListener('focusin', onAccountStripFocusIn);
			strip.addEventListener('focusout', onAccountStripFocusOut);
		}
	}

	function render() {
		if (destroyed) return;
		if (ui.viewer && panelDrag) panelDrag = null;
		var focus = captureFocus();
		var hadViewer = !!shadow.querySelector('.ehD-viewer');
		var prevViewerPage = ui.viewer ? ui.viewer.page : null;
		var hadViewerStripCurrent = !!shadow.querySelector('.ehD-viewer-strip-page.is-current');
		var oldScroll = shadow.querySelector('.ehD-panel-scroll');
		if (oldScroll && ui.lastTab) {
			var oldScrollTop = oldScroll.scrollTop;
			if (listingScrollAnim && listingScrollAnim.container === oldScroll && listingScrollAnim.top !== null) oldScrollTop = listingScrollAnim.top;
			ui.scrollByTab[ui.lastTab] = oldScrollTop;
		}
		var oldPageList = shadow.getElementById('ehd-page-list');
		if (oldPageList) {
			ui.pageListScroll = {
				firstActive: firstActivePageIndex(oldPageList),
				scrollTop: oldPageList.scrollTop
			};
		}
		var oldSplitList = shadow.querySelector('.ehD-split-list');
		var oldSplitDetail = shadow.querySelector('.ehD-split-detail');
		var oldSplitPages = shadow.querySelector('.ehD-split-detail .ehD-split-pages');
		var oldCurrentPages = shadow.querySelector('.ehD-current-pages .ehD-split-pages');
		var currentPagesTop = oldCurrentPages ? oldCurrentPages.scrollTop : 0;
		var splitListTop = oldSplitList ? oldSplitList.scrollTop : 0;
		var splitListLeft = oldSplitList ? oldSplitList.scrollLeft : 0;
		if (oldSplitList && listingScrollAnim && listingScrollAnim.container === oldSplitList) {
			if (listingScrollAnim.top !== null) splitListTop = listingScrollAnim.top;
			if (listingScrollAnim.left !== null) splitListLeft = listingScrollAnim.left;
		}
		var splitScroll = {
			itemId: lastCtx && lastCtx.splitItem ? lastCtx.splitItem.id : null,
			listTop: splitListTop,
			listLeft: splitListLeft,
			detailTop: oldSplitDetail ? oldSplitDetail.scrollTop : 0,
			pagesTop: oldSplitPages ? oldSplitPages.scrollTop : 0
		};
		var ctx = getViewModel();
		lastCtx = ctx;
		if (ui.viewer && (!ctx.viewer || ctx.viewer.source !== ui.viewer.source || ctx.viewer.id !== ui.viewer.id)) {
			ui.viewer = null;
		}
		if (!ui.viewer) ui.viewerImmersive = false;
		if (ui.viewer && ctx.viewer) {
			var zoomReadingMode = viewerReadingMode();
			var zoomImageMode = VIEWER_IMAGE_MODES.indexOf(ctx.viewer.imageMode) >= 0 ? ctx.viewer.imageMode : 'resample';
			var zoomPageKey = zoomReadingMode === 'single' ? (':' + ui.viewer.page) : '';
			var nextZoomContextKey = ui.viewer.source + ':' + ui.viewer.id + ':' + zoomReadingMode + ':' + zoomImageMode + zoomPageKey;
			if (nextZoomContextKey !== lastZoomContextKey) {
				lastZoomContextKey = nextZoomContextKey;
				resetViewerZoomState();
				if (zoomReadingMode === 'continuous') {
					flowScrollTarget = null;
					ui.viewerFlowRange = null;
				}
			}
		}
		else if (!ui.viewer) {
			lastZoomContextKey = null;
		}
		if (!listingFollowActive()) clearListingFollow();
		if (ui.resetScroll) {
			ui.scrollByTab[ctx.tab] = 0;
			ui.resetScroll = false;
			clearListingScrollTracking();
		}
		var currentViewerKey = ui.viewer ? (ui.viewer.source + ':' + ui.viewer.id + ':' + ui.viewer.page) : null;
		var viewerKeyChanged = currentViewerKey !== lastRenderedViewerKey;
		if (viewerKeyChanged) {
			viewerSwipeTouch = null;
			if (viewerDrag && viewerDrag.mode === 'swipe') viewerDrag = null;
		}
		var anim = ui.panelClosing ? 'closing' : ui.panelAnim;
		var html = (ui.open ? renderPanelHtml(anim, ctx) : renderLauncherHtml(anim, ctx)) + renderViewerHtml(ctx) + renderRangeDialogHtml() + renderMetaMenuHtml(ctx);
		var deferList = !!(ui.open && ctx.tab === 'list');
		var skipSelectors = [];
		if (deferList) skipSelectors.push(ctx.splitMode ? '.ehD-split-list' : '.ehD-queue-list');
		if (ui.viewer && viewerReadingMode() === 'continuous') skipSelectors.push('.ehD-viewer-flow');
		patchWidgetHtml(html, skipSelectors.length ? skipSelectors.join(', ') : null);
		syncPanelZoom();
		positionRangeDialog();
		positionMetaMenu();
		if (ui.viewer && viewerReadingMode() !== 'continuous') {
			syncViewerStageSize();
			var singleMaxZoom = viewerZoomMaxScale();
			if ((Number(ui.viewerZoom.scale) || 1) > singleMaxZoom + 0.0001) {
				ui.viewerZoom.scale = singleMaxZoom;
				if (ui.viewerZoom.scale <= VIEWER_ZOOM_MIN + 0.0001) {
					ui.viewerZoom.tx = 0;
					ui.viewerZoom.ty = 0;
				}
			}
			if (Number(ui.viewerZoom.scale) > 1) clampSingleZoomPan();
		}
		if (deferList) patchListDom(ctx);
		if (listingScrollAnim && (!shadow.contains(listingScrollAnim.container) || ctx.scenario !== 'listing' || ctx.tab !== 'current' || (listingScrollAnim.kind === 'split') !== !!ui.listingSplitMode)) {
			clearListingScrollTracking();
		}
		attachAccountStripListeners();
		applyAccountStripState();
		scheduleAccountStripAutoHide(false);
		var stripTrack = shadow.querySelector('.ehD-viewer-strip-track');
		if (stripTrack && stripTrack !== boundStripTrack) {
			boundStripTrack = stripTrack;
			stripTrack.addEventListener('scroll', onViewerStripScroll, { passive: true });
		}
		if (ui.panelAnim) ui.panelAnim = '';
		var entering = widgetEl.querySelector('.ehD-panel--enter, .ehD-launcher--enter');
		if (entering && !animBoundNodes.has(entering)) {
			animBoundNodes.add(entering);
			entering.addEventListener('animationend', function () {
				entering.classList.remove('ehD-panel--enter', 'ehD-launcher--enter');
			}, { once: true });
		}
		if (ui.open) {
			var newScroll = shadow.querySelector('.ehD-panel-scroll');
			var panelScrollAnimating = !!(newScroll && newScroll === oldScroll && listingScrollAnim && listingScrollAnim.container === newScroll && listingScrollAnim.top !== null);
			if (newScroll && !panelScrollAnimating) newScroll.scrollTop = ui.scrollByTab[ctx.tab] || 0;
			ui.lastTab = ctx.tab;
			var newPageList = shadow.getElementById('ehd-page-list');
			if (newPageList) {
				var firstActive = firstActivePageIndex(newPageList);
				if (ui.pageListScroll.firstActive !== firstActive) {
					scrollPageListToActive();
				}
				else {
					newPageList.scrollTop = ui.pageListScroll.scrollTop || 0;
				}
			}
			var newSplitList = shadow.querySelector('.ehD-split-list');
			if (newSplitList) {
				var splitScrollAnimating = newSplitList === oldSplitList && !!listingScrollAnim && listingScrollAnim.container === newSplitList;
				if (!splitScrollAnimating) {
					newSplitList.scrollTop = splitScroll.listTop;
					newSplitList.scrollLeft = splitScroll.listLeft;
				}
			}
			var newSplitDetail = shadow.querySelector('.ehD-split-detail');
			var newSplitPages = shadow.querySelector('.ehD-split-detail .ehD-split-pages');
			var newSplitItemId = ctx.splitItem ? ctx.splitItem.id : null;
			if (newSplitDetail && newSplitItemId && newSplitItemId === splitScroll.itemId) newSplitDetail.scrollTop = splitScroll.detailTop;
			else if (newSplitDetail) newSplitDetail.scrollTop = 0;
			if (newSplitPages && newSplitItemId && newSplitItemId === splitScroll.itemId) newSplitPages.scrollTop = splitScroll.pagesTop;
			else if (newSplitPages) newSplitPages.scrollTop = 0;
			var newCurrentPages = shadow.querySelector('.ehD-current-pages .ehD-split-pages');
			if (newCurrentPages) newCurrentPages.scrollTop = currentPagesTop;
			var listingScrollApplied = false;
			if (pendingListingScrollGid !== null) {
				var pendingListingGid = pendingListingScrollGid;
				pendingListingScrollGid = null;
				if (ctx.scenario === 'listing' && ctx.tab === 'current') {
					applyListingScroll(pendingListingGid);
					syncListingScrollMemory(ctx.tab, newScroll);
					listingScrollApplied = true;
				}
			}
			if (!listingScrollApplied && ctx.scenario === 'listing' && ctx.tab === 'current' && listingFollowActive()) {
				var followFound = findListingScrollTarget(listingFollowGid);
				if (followFound) {
					var followHeight = listingItemHeight(followFound.target);
					if (followHeight !== listingFollowHeight) {
						scrollListingItemIntoView(listingFollowGid);
						syncListingScrollMemory(ctx.tab, newScroll);
						listingFollowHeight = followHeight;
					}
				}
			}
		}
		bindDetailScrollNodes();
		reportVisibleDetailPages();
		widgetEl.classList.toggle('ehD-viewer-open', !!ui.viewer);
		toastsEl.classList.toggle('ehD-toasts--raised', !ui.open);
		toastsEl.classList.toggle('ehD-toasts--viewer', !!ui.viewer);
		restoreFocus(focus);
		var logBody = shadow.getElementById('ehd-log-body');
		if (logBody) {
			var logEntries = ctx.logs || [];
			var newestLogId = logEntries.length ? logEntries[logEntries.length - 1].id : null;
			if (newestLogId !== lastLogId || !logOpenLast) logBody.scrollTop = logBody.scrollHeight;
		}
		var currentLogEntries = ctx.logs || [];
		lastLogId = currentLogEntries.length ? currentLogEntries[currentLogEntries.length - 1].id : null;
		logOpenLast = !!logBody;
		if (ui.viewer) {
			if (viewerKeyChanged) disconnectStripObserver();
			if (viewerKeyChanged || !hadViewerStripCurrent) centerViewerStrip();
			hydrateViewerStripSprites();
		}
		else {
			disconnectStripObserver();
		}
		lastRenderedViewerKey = currentViewerKey;
		if (ui.viewer && !hadViewer) {
			var viewerClose = shadow.querySelector('.ehD-viewer-close');
			if (viewerClose && typeof viewerClose.focus === 'function') {
				try { viewerClose.focus({ preventScroll: true }); } catch (e) {}
			}
		}
		else if (hadViewer && !ui.viewer) {
			var viewerThumb = prevViewerPage !== null ? shadow.querySelector('[data-action="open-page-viewer"][data-page="' + prevViewerPage + '"]') : null;
			if (viewerThumb && typeof viewerThumb.focus === 'function') {
				try { viewerThumb.focus({ preventScroll: true }); } catch (e) {}
			}
			else if (!ui.open) {
				var launcher = shadow.querySelector('.ehD-launcher');
				if (launcher && typeof launcher.focus === 'function') {
					try { launcher.focus({ preventScroll: true }); } catch (e) {}
				}
			}
		}
		if (ui.viewer && viewerReadingMode() === 'continuous') {
			if (syncViewerFlow(ctx)) {
				render();
				return;
			}
			var flowMaxZoom = viewerZoomMaxScale();
			if ((Number(ui.viewerZoom.scale) || 1) > flowMaxZoom + 0.0001) {
				ui.viewerZoom.scale = flowMaxZoom;
				if (ui.viewerZoom.scale <= VIEWER_ZOOM_MIN + 0.0001) {
					ui.viewerZoom.tx = 0;
					ui.viewerZoom.ty = 0;
				}
			}
		}
		else if (flowEl) {
			resetFlowState();
		}
		hydrateViewerThumbPlaceholders();
		syncStripPreviewAfterRender();
		applyViewerZoomDom();
	}

	function setPanelOpen(open) {
		if (open) {
			if (ui.open && !ui.panelClosing) return;
			if (closingTimer !== null) {
				clearTimeout(closingTimer);
				closingTimer = null;
			}
			ui.panelClosing = false;
			ui.open = true;
			ui.metaMenuOpen = false;
			panelDrag = null;
			panelHover = false;
			accountStripFocus = false;
			ui.panelAnim = 'enter';
			writeStoredBool('ehd-panel-open', true);
			setAccountStripOpen(true, { refresh: true });
			if (typeof deps.onOpenChange === 'function') deps.onOpenChange(true);
			render();
			return;
		}
		if (!ui.open || ui.panelClosing) return;
		ui.infoOpen = null;
		ui.metaMenuOpen = false;
		ui.panelClosing = true;
		panelDrag = null;
		panelHover = false;
		accountStripFocus = false;
		clearAccountStripTimer();
		writeStoredBool('ehd-panel-open', false);
		render();
		closingTimer = setTimeout(function () {
			closingTimer = null;
			if (!ui.panelClosing) return;
			ui.panelClosing = false;
			ui.open = false;
			ui.panelAnim = 'enter';
			if (typeof deps.onOpenChange === 'function') deps.onOpenChange(false);
			render();
		}, 160);
	}

	function toast(text, duration) {
		if (!text) return;
		var el = doc.createElement('div');
		el.className = 'ehD-toast';
		var span = doc.createElement('span');
		span.textContent = String(text);
		el.appendChild(span);
		toastsEl.appendChild(el);
		while (toastsEl.children.length > 3) toastsEl.removeChild(toastsEl.firstChild);
		var ttl = typeof duration === 'number' && duration > 0 ? duration : 2400;
		setTimeout(function () {
			el.classList.add('is-leaving');
			setTimeout(function () {
				if (el.parentNode) el.parentNode.removeChild(el);
			}, 240);
		}, ttl);
	}

	function saveSettingsPatch(patch, changedKeys) {
		var draftClean = settingsEqual(ui.settingsDraft, ui.settingsSaved);
		var nextSaved = normalizeSetting(Object.assign({}, ui.settingsSaved, patch || {}));
		var nextDraft = draftClean ? Object.assign({}, nextSaved) : normalizeSetting(Object.assign({}, ui.settingsDraft, patch || {}));
		var keys = (changedKeys || Object.keys(nextSaved)).filter(function (key) {
			return key !== '__version' && nextSaved[key] !== ui.settingsSaved[key];
		});
		ui.settingsSaved = nextSaved;
		ui.settingsDraft = nextDraft;
		if (keys.length && typeof deps.onSaveSettings === 'function') deps.onSaveSettings(nextSaved, keys);
		render();
	}

	function currentSplitItem() {
		if (!lastCtx) return null;
		return lastCtx.splitItem || null;
	}

	function currentSplitTotal() {
		if (!lastCtx) return 0;
		var total = Number(lastCtx.splitTotal) || 0;
		if (total <= 0 && lastCtx.splitPages && Array.isArray(lastCtx.splitPages.pages)) total = lastCtx.splitPages.pages.length;
		return total;
	}

	function currentDetailSource() {
		if (ui.tab === 'list') return 'queue';
		if (lastCtx && lastCtx.scenario === 'listing') return 'listing';
		return 'queue';
	}

	function viewerPagesLoading() {
		var pagesState = lastCtx && lastCtx.viewer && lastCtx.viewer.pages;
		if (!pagesState || !pagesState.loading) return false;
		return !(pagesState.pages && pagesState.pages.length);
	}

	function blockViewerGallerySwitch() {
		if (!viewerPagesLoading()) return false;
		toast(t('viewer.loadingSwitch'), 1200);
		return true;
	}

	function selectViewerGallery(target, direction) {
		if (!target) return;
		if (blockViewerGallerySwitch()) return;
		ui.viewer = { source: target.source, id: String(target.id), page: 1 };
		ui.viewerFlowRange = null;
		flowScrollTarget = null;
		if (target.source === 'listing') {
			if (ui.listingSplitMode) ui.listingSplitSelectedGid = String(target.id);
			else ui.expandedListingGid = String(target.id);
			pendingListingScrollGid = String(target.id);
		}
		else {
			if (ui.splitMode) ui.splitSelectedId = target.id;
			else ui.expandedItemId = target.id;
		}
		ui.splitRangeDraft = '';
		ui.splitRangeError = '';
		clearAddConfirm();
		if (typeof deps.onSplitRequest === 'function') deps.onSplitRequest(target.detailKey || target.id);
		render();
		var targetTitle = getGalleryDisplayTitle(target, lastCtx && lastCtx.galleryTitleMode) || String(target.id);
		if (direction === 'next') toast(t('viewer.nextGallery', { title: targetTitle }), 2000);
		else if (direction === 'prev') toast(t('viewer.prevGallery', { title: targetTitle }), 2000);
	}

	function openViewer(target) {
		if (!target || !target.source || target.id === undefined || target.id === null) return;
		clearAddConfirm();
		var source = target.source === 'listing' ? 'listing' : (target.source === 'current' ? 'current' : 'queue');
		var id = String(target.id);
		var page = Number(target.page) || 1;
		ui.tab = source === 'queue' ? 'list' : 'current';
		ui.viewer = { source: source, id: id, page: page };
		ui.viewerImmersive = false;
		ui.viewerFlowRange = null;
		flowScrollTarget = null;
		if (source === 'listing') {
			if (ui.listingSplitMode) ui.listingSplitSelectedGid = id;
			else ui.expandedListingGid = id;
			pendingListingScrollGid = id;
		}
		else if (source === 'queue') {
			if (ui.splitMode) ui.splitSelectedId = id;
			else ui.expandedItemId = id;
		}
		ui.splitRangeDraft = '';
		ui.splitRangeError = '';
		if (typeof deps.onSplitRequest === 'function') deps.onSplitRequest(target.detailKey || id);
		render();
	}

	function jumpViewerPage(page) {
		if (!ui.viewer || !lastCtx || !lastCtx.viewer) return;
		var viewer = lastCtx.viewer;
		var pages = viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
		var total = Math.max(Number(viewer.total) || 0, pages.length);
		if (total <= 0) return;
		var target = Math.max(1, Math.min(total, Number(page) || 1));
		if (viewerReadingMode() === 'continuous') {
			jumpViewerFlowPage(target);
			return;
		}
		if (Number(ui.viewer.page) === target) return;
		ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: target };
		render();
	}

	function jumpViewerFlowPage(page) {
		if (!ui.viewer) return;
		var viewer = lastCtx && lastCtx.viewer;
		var pages = viewer && viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
		var total = viewer ? Math.max(Number(viewer.total) || 0, pages.length) : 0;
		var target = Number(page) || 1;
		if (total > 0) target = Math.max(1, Math.min(total, target));
		flowScrollTarget = target;
		ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: target };
		render();
	}

	function stepViewer(delta) {
		if (!ui.viewer || !lastCtx || !lastCtx.viewer) return;
		var viewer = lastCtx.viewer;
		var pages = viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
		var total = Math.max(Number(viewer.total) || 0, pages.length);
		var current = ui.viewer.page === null ? (total || 1) : Math.max(1, Math.min(total || 1, Number(ui.viewer.page) || 1));
		if (viewerReadingMode() === 'continuous') {
			if (delta > 0) {
				if (total > 0 && current < total) {
					jumpViewerFlowPage(current + 1);
					return;
				}
				if (viewer.next) {
					if (blockViewerGallerySwitch()) return;
					selectViewerGallery(viewer.next, 'next');
				}
				return;
			}
			if (total > 0 && current > 1) {
				jumpViewerFlowPage(current - 1);
				return;
			}
			if (viewer.prev) {
				if (blockViewerGallerySwitch()) return;
				selectViewerGallery(viewer.prev, 'prev');
			}
			return;
		}
		if (delta > 0) {
			if (total > 0 && current < total) {
				ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: current + 1 };
				render();
				return;
			}
			if (viewer.next) {
				if (blockViewerGallerySwitch()) return;
				selectViewerGallery(viewer.next, 'next');
			}
			return;
		}
		if (total > 0 && current > 1) {
			ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: current - 1 };
			render();
			return;
		}
		if (viewer.prev) {
			if (blockViewerGallerySwitch()) return;
			selectViewerGallery(viewer.prev, 'prev');
		}
	}

	function stepViewerGallery(delta) {
		if (!ui.viewer || !lastCtx || !lastCtx.viewer) return;
		if (blockViewerGallerySwitch()) return;
		var viewer = lastCtx.viewer;
		if (delta > 0) {
			if (viewer.next) selectViewerGallery(viewer.next, 'next');
			return;
		}
		if (viewer.prev) selectViewerGallery(viewer.prev, 'prev');
	}

	function closeViewer() {
		ui.viewer = null;
		clearListingFollow();
		ui.viewerImmersive = false;
		ui.rangeDialog = null;
		viewerSwipeTouch = null;
		if (viewerDrag && viewerDrag.mode === 'swipe') viewerDrag = null;
		clearAddConfirm();
		render();
	}

	function currentSplitOptions() {
		var item = currentSplitItem();
		return item && item.options ? item.options : { range: '', excludedPages: [] };
	}

	function applySplitSelection(patch) {
		var item = currentSplitItem();
		if (!item || !patch) return;
		if (typeof deps.onSplitSelectionChange === 'function') deps.onSplitSelectionChange(item.id, patch);
	}

	function findAddItem(gid) {
		var ctx = lastCtx || {};
		if (ctx.queueByGid && ctx.queueByGid[gid]) return ctx.queueByGid[gid];
		if (ctx.currentItem && String(ctx.currentItem.gid) === String(gid)) return ctx.currentItem;
		return null;
	}

	function resolveRangeDialogInfo(gid) {
		var ctx = lastCtx || {};
		var targetGid = String(gid);
		var queueItem = ctx.queueByGid ? ctx.queueByGid[targetGid] : null;
		if (!queueItem && ctx.currentItem && String(ctx.currentItem.gid) === targetGid) queueItem = ctx.currentItem;
		var listingRef = null;
		var listing = ctx.listing || [];
		for (var i = 0; i < listing.length; i++) {
			if (String(listing[i].gid) === targetGid) {
				listingRef = listing[i];
				break;
			}
		}
		var viewer = ctx.viewer || null;
		var viewerMatches = false;
		if (viewer) {
			if (viewer.source === 'listing') viewerMatches = String(viewer.id) === targetGid;
			else if (viewer.source === 'current') viewerMatches = String(viewer.id) === targetGid || !!(viewer.gallery && String(viewer.gallery.gid) === targetGid);
			else viewerMatches = !!(viewer.gallery && String(viewer.gallery.gid) === targetGid) || !!(queueItem && String(viewer.id) === String(queueItem.id));
		}
		var gallery = ctx.gallery && String(ctx.gallery.gid) === targetGid ? ctx.gallery : null;
		var title = '';
		var total = 0;
		var range = '';
		if (queueItem) {
			title = queueItem.title || '';
			total = Math.max(Number(queueItem.totalPages) || 0, Number(queueItem.pages) || 0);
			if (queueItem.options && queueItem.options.range) range = queueItem.options.range;
		}
		if (viewer && viewerMatches && viewer.gallery) {
			if (!title) title = viewer.gallery.title || '';
			var viewerPages = viewer.pages && viewer.pages.pages ? viewer.pages.pages.length : 0;
			total = Math.max(total, Number(viewer.total) || 0, viewerPages, Number(viewer.gallery.pages) || 0);
			if (!range && viewer.gallery.options && viewer.gallery.options.range) range = viewer.gallery.options.range;
		}
		if (listingRef) {
			if (!title) title = listingRef.title || '';
			total = Math.max(total, Number(listingRef.pages) || 0);
			if (!range && listingRef.options && listingRef.options.range) range = listingRef.options.range;
		}
		if (gallery) {
			if (!title) title = gallery.title || '';
			total = Math.max(total, Number(gallery.pages) || 0);
		}
		if (!range && ctx.listingDraftOptions && ctx.listingDraftOptions[targetGid] && ctx.listingDraftOptions[targetGid].range) {
			range = ctx.listingDraftOptions[targetGid].range;
		}
		if (!range && gallery && ctx.options && ctx.options.range) range = ctx.options.range;
		return { title: title, total: total, range: range || '' };
	}

	function focusRangeInput(selectAll) {
		var input = shadow.querySelector('[data-range-input]');
		if (!input || typeof input.focus !== 'function') return;
		try { input.focus({ preventScroll: true }); } catch (e) { try { input.focus(); } catch (e2) {} }
		if (selectAll && typeof input.select === 'function') {
			try { input.select(); } catch (e3) {}
		}
	}

	function getRangeDialogViewport() {
		var width = win && typeof win.innerWidth === 'number' ? win.innerWidth : 0;
		var height = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
		if (!width && doc && doc.documentElement) width = Number(doc.documentElement.clientWidth) || 0;
		if (!height && doc && doc.documentElement) height = Number(doc.documentElement.clientHeight) || 0;
		return { width: width, height: height };
	}

	function panelDock() {
		return normalizePanelDock(ui.settingsSaved && ui.settingsSaved['panel-dock']);
	}

	function panelExpandZoomSetting() {
		return ui.settingsSaved && ui.settingsSaved['panel-expand-zoom'];
	}

	function syncPanelZoom() {
		var panel = shadow.querySelector('.ehD-panel');
		if (!panel || !panel.style) return;
		if (!ui.panelExpanded) {
			panel.style.removeProperty('--ehd-panel-zoom');
			return;
		}
		panel.style.setProperty('--ehd-panel-zoom', String(panelExpandZoom(getRangeDialogViewport(), panelExpandZoomSetting())));
	}

	function panelDefaultSize(viewport) {
		var vw = Math.max(0, Number(viewport && viewport.width) || 0);
		var vh = Math.max(0, Number(viewport && viewport.height) || 0);
		if (vw > 0 && vw <= PANEL_COMPACT_MAX_WIDTH) return { width: Math.max(0, vw - 16), height: Math.max(0, vh - 16) };
		if (ui.panelExpanded) {
			var zoom = panelExpandZoom(viewport, panelExpandZoomSetting());
			return {
				width: Math.min(PANEL_EXPAND_BASE_WIDTH * zoom, Math.max(0, vw - 32)),
				height: Math.min(680 * zoom, vh * 0.85, Math.max(0, vh - 32))
			};
		}
		return {
			width: Math.min(480, Math.max(0, vw - 32)),
			height: Math.min(680, Math.max(0, vh - 32))
		};
	}

	function measurePanelBox(panel) {
		var viewport = getRangeDialogViewport();
		var fallback = panelDefaultSize(viewport);
		var rect = null;
		try {
			rect = panel && typeof panel.getBoundingClientRect === 'function' ? panel.getBoundingClientRect() : null;
		}
		catch (e) {
			rect = null;
		}
		var hasRect = !!(rect && (Number(rect.width) > 0 || Number(rect.height) > 0));
		var width = hasRect && Number(rect.width) > 0 ? Number(rect.width) : (Number(panel && panel.offsetWidth) || fallback.width);
		var height = hasRect && Number(rect.height) > 0 ? Number(rect.height) : (Number(panel && panel.offsetHeight) || fallback.height);
		if (hasRect) return { left: Number(rect.left) || 0, top: Number(rect.top) || 0, width: width, height: height };
		var dock = panelDock();
		var margin = viewport.width > 0 && viewport.width <= 520 ? 8 : PANEL_DOCK_MARGIN;
		return {
			left: dock === 'tl' || dock === 'bl' ? margin : Math.max(margin, viewport.width - margin - width),
			top: dock === 'tl' || dock === 'tr' ? margin : Math.max(margin, viewport.height - margin - height),
			width: width,
			height: height
		};
	}

	function applyPanelDragPosition(panel, left, top) {
		if (!panel || !panel.style) return;
		panel.style.left = Math.round(left) + 'px';
		panel.style.top = Math.round(top) + 'px';
		panel.style.right = 'auto';
		panel.style.bottom = 'auto';
	}

	function clearPanelDrag(panel) {
		if (!panel) return;
		if (panel.classList) panel.classList.remove('ehD-panel--dragging');
		if (!panel.style) return;
		panel.style.left = '';
		panel.style.top = '';
		panel.style.right = '';
		panel.style.bottom = '';
	}

	function isPanelDragHandleTarget(target) {
		if (!target || typeof target.closest !== 'function') return false;
		if (!target.closest('.ehD-panel-header')) return false;
		return !target.closest('button, a, input, select, textarea, label, [data-action], [role="button"], [role="tab"], [contenteditable="true"]');
	}

	function onPanelPointerDown(event) {
		if (panelDrag || !ui.open || ui.panelClosing || ui.viewer) return;
		if (event.button !== undefined && event.button !== 0) return;
		if (event.isPrimary === false) return;
		if (!isPanelDragHandleTarget(event.target)) return;
		var panel = shadow.querySelector('.ehD-panel');
		if (!panel) return;
		panel.classList.add('ehD-panel--dragging');
		var box = measurePanelBox(panel);
		panelDrag = {
			pointerId: event.pointerId === undefined ? null : event.pointerId,
			startX: Number(event.clientX) || 0,
			startY: Number(event.clientY) || 0,
			originLeft: box.left,
			originTop: box.top,
			left: box.left,
			top: box.top,
			width: box.width,
			height: box.height,
			moved: false
		};
		try {
			if (panelDrag.pointerId !== null && typeof panel.setPointerCapture === 'function') panel.setPointerCapture(panelDrag.pointerId);
		}
		catch (e) {}
		applyPanelDragPosition(panel, box.left, box.top);
		if (event.cancelable) event.preventDefault();
	}

	function onPanelPointerMove(event) {
		if (!panelDrag) return;
		if (panelDrag.pointerId !== null && event.pointerId !== undefined && event.pointerId !== panelDrag.pointerId) return;
		if (ui.viewer) {
			panelDrag = null;
			clearPanelDrag(shadow.querySelector('.ehD-panel'));
			return;
		}
		var x = Number(event.clientX) || 0;
		var y = Number(event.clientY) || 0;
		var dx = x - panelDrag.startX;
		var dy = y - panelDrag.startY;
		if (!panelDrag.moved && dx === 0 && dy === 0) return;
		var pos = clampPanelPosition(panelDrag.originLeft + dx, panelDrag.originTop + dy, panelDrag.width, panelDrag.height, getRangeDialogViewport());
		panelDrag.left = pos.left;
		panelDrag.top = pos.top;
		panelDrag.moved = true;
		var panel = shadow.querySelector('.ehD-panel');
		if (panel) {
			panel.classList.add('ehD-panel--dragging');
			applyPanelDragPosition(panel, pos.left, pos.top);
		}
		if (event.cancelable) event.preventDefault();
	}

	function onPanelPointerUp(event) {
		if (!panelDrag) return;
		if (panelDrag.pointerId !== null && event.pointerId !== undefined && event.pointerId !== panelDrag.pointerId) return;
		var drag = panelDrag;
		panelDrag = null;
		var panel = shadow.querySelector('.ehD-panel');
		if (panel) {
			try {
				if (drag.pointerId !== null && typeof panel.releasePointerCapture === 'function') panel.releasePointerCapture(drag.pointerId);
			}
			catch (e) {}
		}
		if (!drag.moved) {
			clearPanelDrag(panel);
			return;
		}
		var dock = resolvePanelDock(drag.left, drag.top, drag.width, drag.height, getRangeDialogViewport());
		if (dock !== panelDock()) {
			saveSettingsPatch({ 'panel-dock': dock }, ['panel-dock']);
		}
		else {
			render();
		}
	}

	function rangeDialogEstimatedSize(dialog, viewport) {
		var vw = viewport && viewport.width ? viewport.width : 0;
		var width = vw > 0 && vw <= 520 ? Math.max(0, vw - 16) : Math.min(RANGE_DIALOG_MAX_WIDTH, vw > 0 ? Math.max(0, vw - 24) : RANGE_DIALOG_MAX_WIDTH);
		return { width: width, height: dialog && dialog.error ? RANGE_DIALOG_ESTIMATE_ERROR_HEIGHT : RANGE_DIALOG_ESTIMATE_HEIGHT };
	}

	function findRangeAnchor(gid, origin) {
		var targetGid = String(gid);
		if (origin === 'listing') {
			var buttons = doc.querySelectorAll('.ehD-add-btn[data-ehd-add]');
			for (var i = 0; i < buttons.length; i++) {
				if (buttons[i].getAttribute('data-ehd-add') === targetGid) return readAnchorRect(buttons[i]);
			}
			return null;
		}
		var viewerButtons = shadow.querySelectorAll('.ehD-viewer-add[data-gid]');
		for (var j = 0; j < viewerButtons.length; j++) {
			if (viewerButtons[j].getAttribute('data-gid') === targetGid) return readAnchorRect(viewerButtons[j]);
		}
		return null;
	}

	function positionRangeDialog() {
		if (!ui.rangeDialog) return;
		var el = shadow.querySelector('.ehD-range-dialog');
		if (!el) return;
		var viewport = getRangeDialogViewport();
		var estimate = rangeDialogEstimatedSize(ui.rangeDialog, viewport);
		var width = estimate.width;
		var height = estimate.height;
		var rect = null;
		try {
			rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
		}
		catch (e) {
			rect = null;
		}
		if (rect && Number(rect.width) > 0) width = Number(rect.width);
		else if (Number(el.offsetWidth) > 0) width = Number(el.offsetWidth);
		if (rect && Number(rect.height) > 0) height = Number(rect.height);
		else if (Number(el.offsetHeight) > 0) height = Number(el.offsetHeight);
		var pos = computeRangeDialogPosition(ui.rangeDialog.anchor, { width: width, height: height }, viewport);
		el.style.left = pos.left + 'px';
		el.style.top = pos.top + 'px';
		if (typeof el.setAttribute === 'function') el.setAttribute('data-placement', pos.placement);
	}

	function showRangeDialog(gid, origin, anchorRect) {
		gid = String(gid || '');
		if (!gid) return;
		var info = resolveRangeDialogInfo(gid);
		var normalizedOrigin = origin === 'listing' ? 'listing' : 'viewer';
		var anchor = normalizeAnchorRect(anchorRect) || findRangeAnchor(gid, normalizedOrigin);
		ui.rangeDialog = {
			gid: gid,
			origin: normalizedOrigin,
			title: info.title || '',
			total: info.total || 0,
			draft: info.range || '',
			error: '',
			anchor: anchor
		};
		render();
		focusRangeInput(true);
	}

	function cancelRangeDialog() {
		if (!ui.rangeDialog) return false;
		ui.rangeDialog = null;
		return true;
	}

	function applyRangeDialog() {
		var dialog = ui.rangeDialog;
		if (!dialog) return;
		var input = shadow.querySelector('[data-range-input]');
		var text = input ? input.value : dialog.draft;
		var info = resolveRangeDialogInfo(dialog.gid);
		var total = info.total || dialog.total || 0;
		var result = applyRangeSelection({}, text, total);
		if (result.error) {
			dialog.draft = text;
			dialog.error = result.error === 'empty' ? t('list.split.noSelection') : t('list.split.rangeInvalid');
			render();
			focusRangeInput(false);
			return;
		}
		var patch = { range: result.range, excludedPages: [] };
		var queueItem = findAddItem(dialog.gid);
		if (queueItem && queueItem.id) {
			if (typeof deps.onSplitSelectionChange === 'function') deps.onSplitSelectionChange(queueItem.id, patch);
		}
		else if (typeof deps.onRangeApply === 'function') {
			deps.onRangeApply(dialog.gid, patch, { origin: dialog.origin });
		}
		else if (typeof deps.onSplitSelectionChange === 'function') {
			deps.onSplitSelectionChange('listing:' + dialog.gid, patch);
		}
		ui.rangeDialog = null;
		render();
	}

	function metaMenuAnchor() {
		var trigger = shadow.querySelector('[data-action="toggle-meta-menu"]');
		return readAnchorRect(trigger);
	}

	function metaMenuSize() {
		var el = shadow.querySelector('.ehD-meta-menu');
		var width = META_MENU_ESTIMATE_WIDTH;
		var height = META_MENU_ESTIMATE_HEIGHT;
		if (!el) return { width: width, height: height };
		var rect = null;
		try {
			rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
		}
		catch (e) {
			rect = null;
		}
		if (rect && Number(rect.width) > 0) width = Number(rect.width);
		else if (Number(el.offsetWidth) > 0) width = Number(el.offsetWidth);
		if (rect && Number(rect.height) > 0) height = Number(rect.height);
		else if (Number(el.offsetHeight) > 0) height = Number(el.offsetHeight);
		return { width: width, height: height };
	}

	function renderMetaMenuHtml(ctx) {
		if (!ui.metaMenuOpen || !ui.open) return '';
		var pos = computeMetaMenuPosition(metaMenuAnchor(), metaMenuSize(), getRangeDialogViewport());
		return renderMetaMenu(ctx, pos);
	}

	function positionMetaMenu() {
		if (!ui.metaMenuOpen) return;
		var el = shadow.querySelector('.ehD-meta-menu');
		if (!el) return;
		var pos = computeMetaMenuPosition(metaMenuAnchor(), metaMenuSize(), getRangeDialogViewport());
		el.style.left = pos.left + 'px';
		el.style.top = pos.top + 'px';
		if (typeof el.setAttribute === 'function') el.setAttribute('data-placement', pos.placement);
	}

	function focusMetaTrigger() {
		var trigger = shadow.querySelector('[data-action="toggle-meta-menu"]');
		if (trigger && typeof trigger.focus === 'function') {
			try { trigger.focus({ preventScroll: true }); }
			catch (e) { try { trigger.focus(); } catch (e2) {} }
		}
	}

	function renderRangeDialogHtml() {
		var dialog = ui.rangeDialog;
		if (!dialog) return '';
		var title = dialog.title || '';
		var errorHtml = dialog.error ? '<div class="ehD-split-error ehD-range-dialog-error" role="alert">' + esc(dialog.error) + '</div>' : '';
		var viewport = getRangeDialogViewport();
		var estimate = rangeDialogEstimatedSize(dialog, viewport);
		var pos = computeRangeDialogPosition(dialog.anchor, estimate, viewport);
		return '<div class="ehD-range-dialog" role="dialog" aria-label="' + esc(t('gallery.range')) + '" data-range-dialog="' + esc(dialog.gid) + '" data-range-origin="' + esc(dialog.origin) + '" data-placement="' + esc(pos.placement) + '" style="left:' + pos.left + 'px;top:' + pos.top + 'px">' +
			'<div class="ehD-range-dialog-head">' +
				'<span class="ehD-range-dialog-title">' + esc(t('gallery.range')) + '</span>' +
				(title ? '<span class="ehD-range-dialog-gallery" title="' + esc(title) + '">' + esc(title) + '</span>' : '') +
			'</div>' +
			'<div class="ehD-range-dialog-row">' +
				'<input class="ehD-text-input ehD-text-input--mono ehD-range-dialog-input" type="text" data-range-input value="' + esc(dialog.draft || '') + '" placeholder="' + esc(t('gallery.range.placeholder')) + '" aria-label="' + esc(t('gallery.range')) + '" autocomplete="off" spellcheck="false">' +
				'<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="range-apply">' + esc(t('list.split.rangeApply')) + '</button>' +
				'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="range-cancel">' + esc(t('settings.cancel')) + '</button>' +
			'</div>' +
			errorHtml +
		'</div>';
	}

	function clearAddConfirm() {
		addFlow.clearConfirm();
	}

	function jumpToListFromAdd(gid) {
		var ctx = lastCtx || {};
		var item = findAddItem(gid);
		var title = item ? getGalleryDisplayTitle(item, ctx.galleryTitleMode) : '';
		if (title) toast(t('gallery.inListToast', { title: title }));
		ui.tab = 'list';
		ui.confirmClearAll = false;
		clearAddConfirm();
		render();
	}

	function handleAddListClick(action, el) {
		var ctx = lastCtx || {};
		var isCollect = action === 'collect-current';
		var isViewer = !isCollect && !!(el && typeof el.closest === 'function' && el.closest('.ehD-viewer-head'));
		var gid = isCollect
			? String((ctx.gallery && ctx.gallery.gid) || (ctx.currentItem && ctx.currentItem.gid) || '')
			: String((el && el.dataset && el.dataset.gid) || '');
		if (!gid) return true;
		var item = findAddItem(gid);
		var step = addFlow.click(gid, item);
		if (step === 'add') {
			if (typeof deps.onAction === 'function') deps.onAction(action, { id: null, gid: isCollect ? null : gid, page: null, tab: null });
			render();
			return true;
		}
		if (step === 'remove') {
			if (typeof deps.onAction === 'function') deps.onAction('toggle-gallery', { id: null, gid: gid, page: null, tab: null });
			render();
			return true;
		}
		if (step === 'confirm') {
			render();
			return true;
		}
		if (isViewer) {
			if (typeof deps.onAction === 'function') deps.onAction('start-item', { id: item.id || null, gid: gid, page: null, tab: null });
			render();
			return true;
		}
		jumpToListFromAdd(gid);
		return true;
	}

	function handleUiAction(action, el) {
		if (action === 'toggle-gallery' || action === 'collect-current') return handleAddListClick(action, el);
		if (action === 'range-apply') {
			applyRangeDialog();
			return true;
		}
		if (action === 'range-cancel') {
			if (cancelRangeDialog()) render();
			return true;
		}
		if (action === 'toggle-info') {
			var infoKey = el.dataset.info || '';
			ui.infoOpen = ui.infoOpen === infoKey ? null : infoKey;
			render();
			return true;
		}
		if (action === 'minimize') {
			setPanelOpen(false);
			return true;
		}
		if (action === 'open-panel') {
			setPanelOpen(true);
			return true;
		}
		if (action === 'toggle-expand') {
			ui.panelExpanded = !ui.panelExpanded;
			ui.metaMenuOpen = false;
			writeStoredBool('ehd-panel-expanded', ui.panelExpanded);
			render();
			return true;
		}
		if (action === 'toggle-meta-menu') {
			ui.metaMenuOpen = !ui.metaMenuOpen;
			render();
			if (ui.metaMenuOpen) {
				var firstMetaOption = shadow.querySelector('.ehD-meta-menu input');
				if (firstMetaOption && typeof firstMetaOption.focus === 'function') {
					try { firstMetaOption.focus({ preventScroll: true }); }
					catch (e) { try { firstMetaOption.focus(); } catch (e2) {} }
				}
			}
			return true;
		}
		if (action === 'open-page-viewer') {
			var viewerPage = Number(el.dataset.page) || 0;
			if (!viewerPage) return true;
			clearAddConfirm();
			if (ui.tab === 'current' && lastCtx && lastCtx.scenario === 'gallery' && lastCtx.gallery) {
				ui.viewer = { source: 'current', id: String(lastCtx.gallery.gid), page: viewerPage };
				render();
				return true;
			}
			if (!lastCtx || !lastCtx.splitItem) return true;
			var viewerSource = currentDetailSource();
			var viewerId = viewerSource === 'listing' ? String(lastCtx.splitItem.gid) : lastCtx.splitItem.id;
			ui.viewer = { source: viewerSource, id: viewerId, page: viewerPage };
			render();
			return true;
		}
		if (action === 'current-more') {
			ui.currentPageWindow += SPLIT_PAGE_WINDOW;
			render();
			return true;
		}
		if (action === 'current-pages-retry') {
			if (typeof deps.onCurrentPagesRequest === 'function') deps.onCurrentPagesRequest(true);
			render();
			return true;
		}
		if (action === 'close-viewer') {
			closeViewer();
			return true;
		}
		if (action === 'viewer-prev') {
			stepViewer(-1);
			return true;
		}
		if (action === 'viewer-next') {
			stepViewer(1);
			return true;
		}
		if (action === 'viewer-page') {
			var stripPage = Number(el.dataset.page) || 0;
			if (!stripPage || !ui.viewer) return true;
			var viewerCtx = lastCtx && lastCtx.viewer;
			var viewerTotal = viewerCtx ? Math.max(Number(viewerCtx.total) || 0, viewerCtx.pages && viewerCtx.pages.pages ? viewerCtx.pages.pages.length : 0) : 0;
			if (viewerTotal > 0) stripPage = Math.max(1, Math.min(viewerTotal, stripPage));
			if (viewerReadingMode() === 'continuous') flowScrollTarget = stripPage;
			ui.viewer = { source: ui.viewer.source, id: ui.viewer.id, page: stripPage };
			render();
			return true;
		}
		if (action === 'viewer-full-retry') {
			var fullRetryPage = Number(el.dataset.page) || (ui.viewer && ui.viewer.page) || 1;
			if (typeof deps.onViewerFullImageRetry === 'function') deps.onViewerFullImageRetry(fullRetryPage);
			render();
			return true;
		}
		if (action === 'viewer-pages-retry') {
			if (!ui.viewer || !lastCtx || !lastCtx.viewer) return true;
			var retryViewerCtx = lastCtx.viewer;
			if (retryViewerCtx.source === 'current') {
				if (typeof deps.onCurrentPagesRequest === 'function') deps.onCurrentPagesRequest(true);
			}
			else if (typeof deps.onSplitRequest === 'function') {
				deps.onSplitRequest(retryViewerCtx.detailKey || retryViewerCtx.id, { force: true });
			}
			render();
			return true;
		}
		if (action === 'viewer-gallery-prev') {
			stepViewerGallery(-1);
			return true;
		}
		if (action === 'viewer-gallery-next') {
			stepViewerGallery(1);
			return true;
		}
		if (action === 'toggle-account-strip') {
			setAccountStripOpen(!ui.accountStripOpen);
			return true;
		}
		if (action === 'refresh-limits') {
			refreshAccountStripData();
			scheduleAccountStripAutoHide(true);
			return true;
		}
		if (action === 'tab') {
			ui.tab = el.dataset.tab || 'current';
			ui.confirmClearAll = false;
			ui.metaMenuOpen = false;
			clearAddConfirm();
			render();
			return true;
		}
		if (action === 'settings-tab') {
			var settingsSubtab = el.dataset.subtab;
			ui.settingsTab = ['basic', 'viewer', 'advanced', 'log'].indexOf(settingsSubtab) >= 0 ? settingsSubtab : 'basic';
			ui.metaMenuOpen = false;
			render();
			return true;
		}
		if (action === 'toggle-notes') {
			ui.notesOpen = !ui.notesOpen;
			render();
			return true;
		}
		if (action === 'toggle-log') {
			ui.logOpen = !ui.logOpen;
			render();
			return true;
		}
		if (action === 'set-theme') {
			var rawTheme = el.dataset.value;
			var themeValue = THEMES.indexOf(rawTheme) >= 0 ? rawTheme : 'auto';
			if (typeof deps.onPreviewTheme === 'function') deps.onPreviewTheme(themeValue);
			saveSettingsPatch({ theme: themeValue }, ['theme']);
			return true;
		}
		if (action === 'set-lang') {
			var rawLang = el.dataset.value;
			var langValue = LANGUAGES.indexOf(rawLang) < 0 && rawLang !== AUTO_LANGUAGE ? DEFAULT_SETTINGS['language'] : rawLang;
			if (typeof deps.onPreviewLanguage === 'function') deps.onPreviewLanguage(langValue);
			saveSettingsPatch({ language: langValue }, ['language']);
			return true;
		}
		if (action === 'set-gallery-title') {
			var galleryTitleValue = el.dataset.value === 'japanese' ? 'japanese' : 'default';
			saveSettingsPatch({ 'gallery-title': galleryTitleValue }, ['gallery-title']);
			return true;
		}
		if (action === 'set-panel-expand-zoom') {
			var expandZoomValue = PANEL_EXPAND_ZOOMS.indexOf(el.dataset.value) >= 0 ? el.dataset.value : DEFAULT_SETTINGS['panel-expand-zoom'];
			saveSettingsPatch({ 'panel-expand-zoom': expandZoomValue }, ['panel-expand-zoom']);
			return true;
		}
		if (action === 'toggle-viewer-image') {
			var currentImageMode = lastCtx && lastCtx.viewer && VIEWER_IMAGE_MODES.indexOf(lastCtx.viewer.imageMode) >= 0 ? lastCtx.viewer.imageMode : 'resample';
			var nextImageMode = VIEWER_IMAGE_MODES[(VIEWER_IMAGE_MODES.indexOf(currentImageMode) + 1) % VIEWER_IMAGE_MODES.length];
			saveSettingsPatch({ 'viewer-image': nextImageMode }, ['viewer-image']);
			return true;
		}
		if (action === 'toggle-viewer-reading') {
			var currentReading = viewerReadingMode();
			var nextReading = currentReading === 'continuous' ? 'single' : 'continuous';
			saveSettingsPatch({ 'viewer-reading': nextReading }, ['viewer-reading']);
			return true;
		}
		if (action === 'toggle-viewer-immersive') {
			if (!ui.viewer) return true;
			ui.viewerImmersive = !ui.viewerImmersive;
			render();
			return true;
		}
		if (action === 'set-viewer-image') {
			var imageValue = VIEWER_IMAGE_MODES.indexOf(el.dataset.value) >= 0 ? el.dataset.value : 'resample';
			saveSettingsPatch({ 'viewer-image': imageValue }, ['viewer-image']);
			return true;
		}
		if (action === 'set-viewer-reading') {
			var readingValue = el.dataset.value === 'continuous' ? 'continuous' : 'single';
			saveSettingsPatch({ 'viewer-reading': readingValue }, ['viewer-reading']);
			return true;
		}
		if (action === 'set-download-image') {
			var downloadImageValue = DOWNLOAD_IMAGE_MODES.indexOf(el.dataset.value) >= 0 ? el.dataset.value : DEFAULT_SETTINGS['download-image'];
			saveSettingsPatch({ 'download-image': downloadImageValue }, ['download-image']);
			return true;
		}
		if (action === 'set-convert-image') {
			var convertImageValue = IMAGE_CONVERT_MODES.indexOf(el.dataset.value) >= 0 ? el.dataset.value : 'none';
			saveSettingsPatch({ 'convert-image': convertImageValue }, ['convert-image']);
			return true;
		}
		if (action === 'feedback') {
			if (win && typeof win.open === 'function') {
				try { win.open('https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues', '_blank'); } catch (e) {}
			}
			return true;
		}
		if (action === 'toggle-split') {
			ui.splitMode = !ui.splitMode;
			ui.expandedItemId = null;
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			ui.resetScroll = true;
			if (ui.splitMode) {
				var queue = (lastCtx && lastCtx.queue) || [];
				var activeId = lastCtx && lastCtx.activeId;
				var target = null;
				for (var i = 0; i < queue.length; i++) {
					if (queue[i].id === activeId) {
						target = queue[i];
						break;
					}
				}
				if (!target) target = queue[0] || null;
				ui.splitSelectedId = target ? target.id : null;
				if (target && typeof deps.onSplitRequest === 'function') deps.onSplitRequest(target.id);
			}
			render();
			return true;
		}
		if (action === 'open-split') {
			ui.splitMode = true;
			ui.expandedItemId = null;
			ui.splitSelectedId = el.dataset.id || null;
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			ui.resetScroll = true;
			if (ui.splitSelectedId && typeof deps.onSplitRequest === 'function') deps.onSplitRequest(ui.splitSelectedId);
			render();
			return true;
		}
		if (action === 'toggle-listing-split') {
			ui.listingSplitMode = !ui.listingSplitMode;
			ui.expandedListingGid = null;
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			ui.resetScroll = true;
			if (ui.listingSplitMode) {
				var listing = (lastCtx && lastCtx.listing) || [];
				var listingTarget = listing[0] || null;
				ui.listingSplitSelectedGid = listingTarget ? String(listingTarget.gid) : null;
				if (listingTarget && typeof deps.onSplitRequest === 'function') deps.onSplitRequest('listing:' + listingTarget.gid);
			}
			render();
			return true;
		}
		if (action === 'listing-split-select') {
			ui.listingSplitSelectedGid = el.dataset.gid || null;
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			if (ui.listingSplitSelectedGid && typeof deps.onSplitRequest === 'function') deps.onSplitRequest('listing:' + ui.listingSplitSelectedGid);
			render();
			return true;
		}
		if (action === 'toggle-listing-detail') {
			var listingDetailGid = el.dataset.gid || null;
			if (!listingDetailGid) return true;
			if (String(ui.expandedListingGid) === String(listingDetailGid)) {
				ui.expandedListingGid = null;
				if (listingFollowGid !== null && String(listingFollowGid) === String(listingDetailGid)) clearListingFollow();
			}
			else {
				ui.expandedListingGid = listingDetailGid;
				pendingListingScrollGid = listingDetailGid;
				if (typeof deps.onSplitRequest === 'function') deps.onSplitRequest('listing:' + listingDetailGid);
			}
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			render();
			return true;
		}
		if (action === 'toggle-item-detail') {
			var detailId = el.dataset.id || null;
			if (!detailId) return true;
			if (ui.expandedItemId === detailId) {
				ui.expandedItemId = null;
			}
			else {
				ui.expandedItemId = detailId;
				if (typeof deps.onSplitRequest === 'function') deps.onSplitRequest(detailId);
			}
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			render();
			return true;
		}
		if (action === 'split-select') {
			ui.splitSelectedId = el.dataset.id || null;
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			if (ui.splitSelectedId && typeof deps.onSplitRequest === 'function') deps.onSplitRequest(ui.splitSelectedId);
			render();
			return true;
		}
		if (action === 'split-apply-range') {
			var input = shadow.querySelector('[data-split-range]');
			var text = input ? input.value : ui.splitRangeDraft;
			var result = applyRangeSelection(currentSplitOptions(), text, currentSplitTotal());
			if (result.error) {
				ui.splitRangeError = result.error === 'empty' ? t('list.split.noSelection') : t('list.split.rangeInvalid');
				render();
				return true;
			}
			ui.splitRangeDraft = result.range;
			ui.splitRangeError = '';
			applySplitSelection(result);
			render();
			return true;
		}
		if (action === 'split-more') {
			ui.splitPageWindow += SPLIT_PAGE_WINDOW;
			render();
			return true;
		}
		if (action === 'split-retry') {
			var retryItem = currentSplitItem();
			if (retryItem && typeof deps.onSplitRequest === 'function') deps.onSplitRequest(retryItem.id, { force: true });
			render();
			return true;
		}
		if (action === 'clear-all') {
			if (!ui.confirmClearAll) {
				ui.confirmClearAll = true;
				render();
				if (confirmTimer !== null) clearTimeout(confirmTimer);
				confirmTimer = setTimeout(function () {
					confirmTimer = null;
					if (ui.confirmClearAll) {
						ui.confirmClearAll = false;
						render();
					}
				}, 3000);
				return true;
			}
			ui.confirmClearAll = false;
			ui.expandedItemId = null;
			if (confirmTimer !== null) {
				clearTimeout(confirmTimer);
				confirmTimer = null;
			}
			if (typeof deps.onAction === 'function') deps.onAction('clear-all', {});
			render();
			return true;
		}
		return false;
	}

	function onClick(event) {
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		if (ui.viewer && target.closest('.ehD-panel, .ehD-launcher')) {
			if (target.closest('[data-action="minimize"]')) {
				event.preventDefault();
				event.stopPropagation();
			}
			else {
				event.preventDefault();
				if (ui.infoOpen) ui.infoOpen = null;
				closeViewer();
				return;
			}
		}
		var el = target.closest('[data-action]');
		var action = el ? el.dataset.action : null;
		var closedInfo = false;
		if (ui.infoOpen && action !== 'toggle-info' && !target.closest('.ehD-info-popover')) {
			ui.infoOpen = null;
			closedInfo = true;
		}
		if (!el) {
			if (closedInfo) render();
			return;
		}
		if (action === 'split-toggle-page') {
			if (closedInfo) render();
			return;
		}
		if (handleUiAction(action, el)) {
			if (closedInfo && action !== 'toggle-info') render();
			if (action === 'open-page-viewer') event.preventDefault();
			return;
		}
		var payload = {
			id: el.dataset.id || null,
			gid: el.dataset.gid || null,
			page: el.dataset.page !== undefined ? Number(el.dataset.page) : null,
			tab: el.dataset.tab || null
		};
		if (action === 'remove-item' && payload.id && ui.expandedItemId === payload.id) ui.expandedItemId = null;
		if (action === 'remove-item' && payload.id && ui.viewer && ui.viewer.source === 'queue' && ui.viewer.id === payload.id) ui.viewer = null;
		if (typeof deps.onAction === 'function') deps.onAction(action, payload, event);
		render();
	}

	function onInput(event) {
		var el = event.target;
		if (!el || !el.dataset) return;
		if (el.dataset.option) {
			var key = el.dataset.option;
			var value = el.type === 'checkbox' ? !!el.checked : el.value;
			if (typeof deps.onOptionChange === 'function') deps.onOptionChange(key, value);
			return;
		}
		if (el.dataset.splitRange !== undefined) {
			ui.splitRangeDraft = el.value;
			return;
		}
		if (el.dataset.rangeInput !== undefined) {
			if (ui.rangeDialog) ui.rangeDialog.draft = el.value;
			return;
		}
		if (el.dataset.setting) {
			if (el.disabled) return;
			var settingKey = el.dataset.setting;
			if (el.type === 'checkbox') {
				ui.settingsDraft[settingKey] = !!el.checked;
			}
			else if (el.type === 'number') {
				var num = Number(el.value);
				ui.settingsDraft[settingKey] = isNaN(num) ? 0 : num;
			}
			else {
				ui.settingsDraft[settingKey] = el.value;
			}
		}
	}

	function onChange(event) {
		var el = event.target;
		if (!el || !el.dataset) return;
		if (el.dataset.action === 'split-toggle-page') {
			var page = Number(el.dataset.page);
			var total = currentSplitTotal();
			var patch = togglePageSelection(currentSplitOptions(), page, total);
			applySplitSelection(patch);
			ui.splitRangeDraft = '';
			ui.splitRangeError = '';
			render();
			return;
		}
		if (el.dataset.setting) {
			if (el.disabled) return;
			var key = el.dataset.setting;
			var settingPatch = {};
			settingPatch[key] = el.type === 'checkbox' ? !!el.checked : el.value;
			saveSettingsPatch(settingPatch, [key]);
		}
	}

	function isPanelKeyboardTarget(target) {
		if (!target || typeof target.closest !== 'function') return false;
		var tag = target.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
		if (target.isContentEditable) return true;
		return !!target.closest('.ehD-tab, .ehD-subtab');
	}

	function onKeydown(event) {
		if (event.defaultPrevented) return;
		var target = event.target;
		if (event.key === 'Escape' && ui.metaMenuOpen) {
			event.preventDefault();
			event.stopPropagation();
			ui.metaMenuOpen = false;
			render();
			focusMetaTrigger();
			return;
		}
		var panelTarget = isPanelKeyboardTarget(target);
		if (target && typeof target.closest === 'function' && target.closest('.ehD-range-dialog')) panelTarget = true;
		if (ui.rangeDialog) {
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				cancelRangeDialog();
				render();
				return;
			}
			if (event.key === 'Enter' && target && typeof target.closest === 'function' && target.closest('.ehD-range-dialog') && !target.closest('button')) {
				event.preventDefault();
				event.stopPropagation();
				applyRangeDialog();
				return;
			}
		}
		if (ui.viewer) {
			if (event.key === 'Escape') {
				event.preventDefault();
				if (ui.viewerImmersive) {
					ui.viewerImmersive = false;
					render();
				}
				else closeViewer();
				return;
			}
			if (!panelTarget) {
				if (event.key === 'ArrowLeft') {
					event.preventDefault();
					stepViewer(-1);
					return;
				}
				if (event.key === 'ArrowRight') {
					event.preventDefault();
					stepViewer(1);
					return;
				}
				if (event.key === 'ArrowUp') {
					event.preventDefault();
					stepViewerGallery(-1);
					return;
				}
				if (event.key === 'ArrowDown') {
					event.preventDefault();
					stepViewerGallery(1);
					return;
				}
				if ((event.key === 'Home' || event.key === 'End') && viewerReadingMode() === 'single') {
					var targetInPanel = !!(target && typeof target.closest === 'function' && target.closest('.ehD-panel, .ehD-launcher'));
					if (!targetInPanel) {
						var keyViewer = lastCtx && lastCtx.viewer;
						var keyPages = keyViewer && keyViewer.pages && keyViewer.pages.pages ? keyViewer.pages.pages : [];
						var keyTotal = keyViewer ? Math.max(Number(keyViewer.total) || 0, keyPages.length) : 0;
						if (keyTotal > 0) {
							event.preventDefault();
							jumpViewerPage(event.key === 'Home' ? 1 : keyTotal);
							return;
						}
					}
				}
			}
		}
		if (event.key === 'Escape' && ui.infoOpen) {
			event.preventDefault();
			ui.infoOpen = null;
			render();
			return;
		}
		if (event.key === 'Escape' && ui.open) {
			event.preventDefault();
			setPanelOpen(false);
			return;
		}
		if (!target || typeof target.closest !== 'function') return;
		var tab = target.closest('.ehD-tab');
		if (tab && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
			var ids = ['current', 'list', 'settings'];
			var idx = ids.indexOf(ui.tab);
			idx = (idx + (event.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
			ui.tab = ids[idx];
			ui.infoOpen = null;
			clearAddConfirm();
			render();
			var next = shadow.getElementById('ehd-tab-' + ui.tab);
			if (next && typeof next.focus === 'function') next.focus();
		}
	}

	function onDocumentKeydown(event) {
		if (event.target === host) return;
		var path = typeof event.composedPath === 'function' ? event.composedPath() : null;
		if (path && path.indexOf(shadow) >= 0) return;
		onKeydown(event);
	}

	function classifyInteractionTarget(event) {
		var flags = { inViewerPanel: false, inPanelChrome: false, inViewerMinimize: false, inRangeDialog: false };
		var path = event && typeof event.composedPath === 'function' ? event.composedPath() : [];
		for (var i = 0; i < path.length; i++) {
			var node = path[i];
			if (!node || !node.classList) continue;
			if (node.classList.contains('ehD-viewer-panel')) flags.inViewerPanel = true;
			else if (node.classList.contains('ehD-panel') || node.classList.contains('ehD-launcher')) flags.inPanelChrome = true;
			else if (node.classList.contains('ehD-range-dialog')) flags.inRangeDialog = true;
			if (node.getAttribute && node.getAttribute('data-action') === 'minimize') flags.inViewerMinimize = true;
		}
		if (!path.length) {
			var target = event ? event.target : null;
			if (target && typeof target.closest === 'function') {
				if (target.closest('.ehD-viewer-panel')) flags.inViewerPanel = true;
				else if (target.closest('.ehD-panel') || target.closest('.ehD-launcher')) flags.inPanelChrome = true;
				else if (target.closest('.ehD-range-dialog')) flags.inRangeDialog = true;
				if (target.closest('[data-action="minimize"]')) flags.inViewerMinimize = true;
			}
		}
		return flags;
	}

	function onDocumentPointerDown(event) {
		if (!ui.viewer && !ui.infoOpen && !ui.rangeDialog) {
			pointerDownOrigin = null;
			return;
		}
		if (event && event.button !== undefined && event.button !== 0) return;
		pointerDownOrigin = classifyInteractionTarget(event);
	}

	function onDocumentClickCapture() {
		clickPointerOrigin = pointerDownOrigin;
		pointerDownOrigin = null;
	}

	function onDocumentClick(event) {
		var path = typeof event.composedPath === 'function' ? event.composedPath() : [];
		var inMetaMenu = false;
		var inMetaTrigger = false;
		for (var m = 0; m < path.length; m++) {
			var metaNode = path[m];
			if (!metaNode || !metaNode.classList) continue;
			if (metaNode.classList.contains('ehD-meta-menu')) inMetaMenu = true;
			if (typeof metaNode.getAttribute === 'function' && metaNode.getAttribute('data-action') === 'toggle-meta-menu') inMetaTrigger = true;
		}
		var metaCancelled = false;
		if (ui.metaMenuOpen && !inMetaMenu && !inMetaTrigger) {
			ui.metaMenuOpen = false;
			metaCancelled = true;
		}
		if (!ui.viewer && !ui.infoOpen && !ui.rangeDialog) {
			clickPointerOrigin = null;
			if (metaCancelled) render();
			return;
		}
		var clickTarget = event.target;
		if (clickTarget && typeof clickTarget.closest === 'function' && clickTarget.closest('[data-ehd-save]')) {
			clickPointerOrigin = null;
			if (metaCancelled) render();
			return;
		}
		for (var p = 0; p < path.length; p++) {
			var pathNode = path[p];
			if (pathNode && typeof pathNode.hasAttribute === 'function' && pathNode.hasAttribute('data-ehd-save')) {
				clickPointerOrigin = null;
				if (metaCancelled) render();
				return;
			}
		}
		var flags = classifyInteractionTarget(event);
		if (clickPointerOrigin) flags = clickPointerOrigin;
		clickPointerOrigin = null;
		var inViewerPanel = flags.inViewerPanel;
		var inPanelChrome = flags.inPanelChrome;
		var inViewerMinimize = flags.inViewerMinimize;
		var inRangeDialog = flags.inRangeDialog;
		var dialogCancelled = false;
		if (ui.rangeDialog && !inRangeDialog) {
			ui.rangeDialog = null;
			dialogCancelled = true;
		}
		if (ui.viewer) {
			if (inViewerPanel || inRangeDialog) {
				if (dialogCancelled || metaCancelled) render();
				return;
			}
			if (inViewerMinimize) {
				if (dialogCancelled || metaCancelled) render();
				return;
			}
			if (inPanelChrome) {
				event.preventDefault();
				event.stopPropagation();
				if (ui.infoOpen) ui.infoOpen = null;
				closeViewer();
				return;
			}
			if (ui.infoOpen) ui.infoOpen = null;
			closeViewer();
			return;
		}
		if (inViewerPanel || inPanelChrome || inRangeDialog) {
			if (dialogCancelled || metaCancelled) render();
			return;
		}
		if (ui.infoOpen) {
			ui.infoOpen = null;
			render();
		}
		else if (dialogCancelled || metaCancelled) {
			render();
		}
	}

	shadow.addEventListener('click', onClick);
	shadow.addEventListener('input', onInput);
	shadow.addEventListener('change', onChange);
	shadow.addEventListener('keydown', onKeydown);
	shadow.addEventListener('scroll', onDetailScroll, { capture: true, passive: true });
	layerEl.addEventListener('wheel', onListingUserScroll, { passive: true });
	layerEl.addEventListener('wheel', onViewerWheel, { passive: false });
	layerEl.addEventListener('touchstart', onViewerTouchStart, { passive: true });
	layerEl.addEventListener('touchmove', onViewerTouchMove, { passive: false });
	layerEl.addEventListener('touchend', onViewerTouchEnd, { passive: true });
	layerEl.addEventListener('touchcancel', onViewerTouchEnd, { passive: true });
	layerEl.addEventListener('touchmove', onListingUserScroll, { passive: true });
	shadow.addEventListener('pointerdown', onListingUserScroll);
	shadow.addEventListener('pointerdown', onViewerPointerDown);
	shadow.addEventListener('pointerdown', onPanelPointerDown);
	shadow.addEventListener('pointermove', onViewerPointerMove);
	shadow.addEventListener('pointermove', onPanelPointerMove);
	shadow.addEventListener('pointerup', onViewerPointerUp);
	shadow.addEventListener('pointerup', onPanelPointerUp);
	shadow.addEventListener('pointercancel', onViewerPointerUp);
	shadow.addEventListener('pointercancel', onPanelPointerUp);
	shadow.addEventListener('dblclick', onViewerDblClick);
	shadow.addEventListener('mouseover', onStripPreviewOver);
	shadow.addEventListener('mouseout', onStripPreviewOut);
	shadow.addEventListener('keydown', onListingScrollKeydown);
	doc.addEventListener('keydown', onDocumentKeydown);
	doc.addEventListener('pointerdown', onDocumentPointerDown, true);
	doc.addEventListener('click', onDocumentClick, true);
	if (win && typeof win.addEventListener === 'function') win.addEventListener('resize', onViewerResize);

	function destroy() {
		destroyed = true;
		disconnectStripObserver();
		clearListingScrollTracking();
		resetFlowState();
		hideStripPreview();
		stripPreviewEl = null;
		viewerDrag = null;
		viewerTouch = null;
		viewerSwipeTouch = null;
		panelDrag = null;
		if (confirmTimer !== null) clearTimeout(confirmTimer);
		addFlow.dispose();
		rangeLongPress.dispose();
		if (closingTimer !== null) clearTimeout(closingTimer);
		clearAccountStripTimer();
		if (visiblePagesFrame !== null) {
			if (visiblePagesFrameType === 'raf' && win && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(visiblePagesFrame);
			else clearTimeout(visiblePagesFrame);
			visiblePagesFrame = null;
			visiblePagesFrameType = '';
		}
		shadow.removeEventListener('click', onClick);
		shadow.removeEventListener('input', onInput);
		shadow.removeEventListener('change', onChange);
		shadow.removeEventListener('keydown', onKeydown);
		shadow.removeEventListener('scroll', onDetailScroll, { capture: true, passive: true });
		layerEl.removeEventListener('wheel', onListingUserScroll, { passive: true });
		layerEl.removeEventListener('wheel', onViewerWheel, { passive: false });
		layerEl.removeEventListener('touchstart', onViewerTouchStart, { passive: true });
		layerEl.removeEventListener('touchmove', onViewerTouchMove, { passive: false });
		layerEl.removeEventListener('touchend', onViewerTouchEnd, { passive: true });
		layerEl.removeEventListener('touchcancel', onViewerTouchEnd, { passive: true });
		layerEl.removeEventListener('touchmove', onListingUserScroll, { passive: true });
		shadow.removeEventListener('pointerdown', onListingUserScroll);
		shadow.removeEventListener('pointerdown', onViewerPointerDown);
		shadow.removeEventListener('pointerdown', onPanelPointerDown);
		shadow.removeEventListener('pointermove', onViewerPointerMove);
		shadow.removeEventListener('pointermove', onPanelPointerMove);
		shadow.removeEventListener('pointerup', onViewerPointerUp);
		shadow.removeEventListener('pointerup', onPanelPointerUp);
		shadow.removeEventListener('pointercancel', onViewerPointerUp);
		shadow.removeEventListener('pointercancel', onPanelPointerUp);
		shadow.removeEventListener('dblclick', onViewerDblClick);
		shadow.removeEventListener('mouseover', onStripPreviewOver);
		shadow.removeEventListener('mouseout', onStripPreviewOut);
		shadow.removeEventListener('keydown', onListingScrollKeydown);
		doc.removeEventListener('keydown', onDocumentKeydown);
		doc.removeEventListener('pointerdown', onDocumentPointerDown, true);
		doc.removeEventListener('click', onDocumentClick, true);
		doc.removeEventListener('click', onDocumentClickCapture, true);
		if (win && typeof win.removeEventListener === 'function') win.removeEventListener('resize', onViewerResize);
		if (host.parentNode) host.parentNode.removeChild(host);
	}

	if (initialRender) render();

	return {
		open: function () { setPanelOpen(true); },
		close: function () { setPanelOpen(false); },
		setTab: function (tab) {
			ui.tab = tab;
			clearAddConfirm();
			render();
		},
		toast: toast,
		openViewer: openViewer,
		openRangeDialog: function (target) {
			if (target && typeof target === 'object') showRangeDialog(target.gid, target.origin, target.anchorRect || target.rect || target.anchor || null);
			else showRangeDialog(target, 'viewer');
		},
		refresh: render,
		destroy: destroy,
		getHost: function () { return host; },
		getShadow: function () { return shadow; },
		getUi: function () { return ui; },
		setTheme: function (resolved) {
			host.setAttribute('data-theme', resolved === 'dark' ? 'dark' : 'light');
		},
		syncSettings: function (setting, options) {
			var nextSaved = normalizeSetting(setting);
			if (options && options.keepDraft) {
				var prevSaved = ui.settingsSaved;
				var nextDraft = normalizeSetting(ui.settingsDraft);
				Object.keys(nextSaved).forEach(function (key) {
					if (key === '__version') return;
					if (ui.settingsDraft[key] === prevSaved[key]) nextDraft[key] = nextSaved[key];
				});
				ui.settingsSaved = nextSaved;
				ui.settingsDraft = nextDraft;
				return;
			}
			ui.settingsSaved = nextSaved;
			ui.settingsDraft = Object.assign({}, nextSaved);
		},
		render: render
	};
}

export { mountWidget, VERSION, scrollIntoViewMinimal, scrollIntoViewCenter, resolveViewerSwipe, computeRangeDialogPosition, computeMetaMenuPosition, resolvePanelDock, clampPanelPosition, panelExpandZoom };
