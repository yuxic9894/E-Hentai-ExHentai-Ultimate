import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, addListState } from './format.js';
import { createAddFlow } from './add-flow.js';
import { createLongPress } from './long-press.js';
import listingStyle from './listing-style.css';

function mountListingButtons(deps) {
	deps = deps || {};
	var doc = deps.document || (typeof document !== 'undefined' ? document : null);
	if (!doc) return null;
	var getRefs = deps.getRefs || function () { return []; };
	var isInList = deps.isInList || function () { return false; };
	var getItem = deps.getItem || function (gid) { return isInList(gid) ? { status: 'queued' } : null; };
	var onToggle = deps.onToggle || function () {};
	var onStart = deps.onStart || function () {};
	var onView = deps.onView || function () {};
	var onAddAll = deps.onAddAll || function () {};
	var onRangeRequest = deps.onRangeRequest || function () {};
	var win = deps.window || (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null);
	var observer = null;
	var throttleTimer = null;
	var destroyed = false;
	var addFlow = createAddFlow({
		onExpire: function () { refresh(); }
	});
	var longPress = createLongPress({
		document: doc,
		window: win,
		roots: [win, doc],
		scrollRoots: [win, doc],
		selector: '[data-ehd-add]',
		onTrigger: function (info) {
			var btn = info && info.target;
			var gid = btn && typeof btn.getAttribute === 'function' ? btn.getAttribute('data-ehd-add') : '';
			if (!gid) return;
			var anchorRect = null;
			if (btn && typeof btn.getBoundingClientRect === 'function') {
				var rect = btn.getBoundingClientRect();
				if (rect) anchorRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom };
			}
			onRangeRequest(gid, getItem(gid) || null, anchorRect);
		}
	});

	function ensureStyle() {
		if (doc.getElementById('ehd-listing-style')) return;
		var style = doc.createElement('style');
		style.id = 'ehd-listing-style';
		style.textContent = listingStyle;
		(doc.head || doc.documentElement).appendChild(style);
	}

	function createAddButton(gid) {
		var btn = doc.createElement('button');
		btn.type = 'button';
		btn.className = 'ehD-page-scope ehD-add-btn';
		btn.setAttribute('data-ehd-add', gid);
		btn.setAttribute('aria-pressed', 'false');
		btn.innerHTML = icon('plus');
		return btn;
	}

	function createViewButton(gid) {
		var btn = doc.createElement('button');
		btn.type = 'button';
		btn.className = 'ehD-page-scope ehD-view-btn';
		btn.setAttribute('data-ehd-view', gid);
		var label = t('viewer.title');
		btn.setAttribute('aria-label', label);
		btn.setAttribute('title', label);
		btn.innerHTML = icon('eye');
		return btn;
	}

	function syncButton(btn, gid) {
		var state = addListState(getItem(gid), 'listing.addOne', addFlow.isConfirming(gid));
		var pressed = state.pressed ? 'true' : 'false';
		if (btn.getAttribute('data-add-state') !== state.state) {
			btn.setAttribute('data-add-state', state.state);
			btn.setAttribute('aria-pressed', pressed);
			btn.innerHTML = icon(state.icon);
		}
		else if (btn.getAttribute('aria-pressed') !== pressed) {
			btn.setAttribute('aria-pressed', pressed);
		}
		if (btn.getAttribute('aria-label') !== state.label) {
			btn.setAttribute('aria-label', state.label);
			btn.setAttribute('title', state.label);
		}
	}

	function ensureBar(container) {
		var existing = doc.querySelector('.ehD-listing-bar');
		if (existing) {
			if (container && container.parentNode && existing.nextElementSibling !== container) {
				container.parentNode.insertBefore(existing, container);
			}
			return existing;
		}
		var bar = doc.createElement('div');
		bar.className = 'ehD-page-scope ehD-listing-bar';
		var btn = doc.createElement('button');
		btn.type = 'button';
		btn.className = 'ehD-page-addall';
		btn.setAttribute('data-ehd-addall', '');
		bar.appendChild(btn);
		if (container && container.parentNode) container.parentNode.insertBefore(bar, container);
		return bar;
	}

	function findContainer() {
		return doc.querySelector('table.itg, div.itg.gld, div.itg');
	}

	function findItemLink(item) {
		return item.querySelector('td.gl3c.glname a[href*="/g/"]') ||
			item.querySelector('td.gl3c a[href*="/g/"]') ||
			item.querySelector('td.gl3m.glname a[href*="/g/"]') ||
			item.querySelector('td.gl3m a[href*="/g/"]') ||
			item.querySelector('.gl4e a[href*="/g/"]') ||
			item.querySelector('.gl4t a[href*="/g/"]') ||
			item.querySelector('.gl3t a[href*="/g/"]') ||
			item.querySelector('a[href*="/g/"]');
	}

	function findButtonHost(item, link) {
		if (item.classList && item.classList.contains('gl1t')) {
			var thumb = item.querySelector('.gl3t');
			if (thumb) {
				thumb.classList.add('ehD-thumb-host');
				return thumb;
			}
		}
		var thumbCell = item.querySelector('td.gl1e > div');
		if (thumbCell) {
			thumbCell.classList.add('ehD-thumb-host');
			return thumbCell;
		}
		return link.closest('td.gl3c, td.gl3m') || link.parentNode;
	}

	function pruneAddFlow() {
		var present = {};
		var refs = getRefs();
		for (var i = 0; i < refs.length; i++) {
			if (getItem(refs[i].gid)) present[String(refs[i].gid)] = true;
		}
		var buttons = doc.querySelectorAll('[data-ehd-add]');
		for (var j = 0; j < buttons.length; j++) {
			var gid = String(buttons[j].getAttribute('data-ehd-add'));
			if (getItem(gid)) present[gid] = true;
		}
		addFlow.prune(present);
	}

	function syncBar() {
		var bar = doc.querySelector('.ehD-listing-bar');
		if (!bar) return;
		var btn = bar.querySelector('[data-ehd-addall]');
		if (!btn) return;
		var refs = getRefs();
		var remaining = 0;
		refs.forEach(function (ref) {
			if (!isInList(ref.gid)) remaining++;
		});
		var done = refs.length > 0 && remaining === 0;
		var label = done ? t('listing.addAllInlineDone') : t('listing.addAllInline', { n: remaining });
		if (btn.textContent !== label) {
			btn.innerHTML = icon(done ? 'check' : 'plus') + '<span>' + esc(label) + '</span>';
		}
		if (done) {
			if (!btn.disabled) btn.disabled = true;
		}
		else if (btn.disabled) {
			btn.disabled = false;
		}
	}

	function mount() {
		if (destroyed) return;
		var container = findContainer();
		if (!container) return;
		ensureStyle();
		ensureBar(container);
		if (typeof deps.onMount === 'function') deps.onMount();
		pruneAddFlow();
		var refs = getRefs();
		var refByGid = {};
		refs.forEach(function (ref) { refByGid[ref.gid] = ref; });
		var items = container.querySelectorAll('tr, .gl1t');
		for (var i = 0; i < items.length; i++) {
			var item = items[i];
			var link = findItemLink(item);
			if (!link) continue;
			var href = link.getAttribute('href') || '';
			var match = href.match(/\/g\/(\d+)\/([0-9a-f]{10})\/?/i);
			if (!match) continue;
			var gid = match[1];
			if (!refByGid[gid]) continue;
			var host = findButtonHost(item, link);
			if (!host) continue;
			var existingAdd = host.querySelector('[data-ehd-add]');
			var existingView = host.querySelector('[data-ehd-view]');
			if (existingAdd) {
				syncButton(existingAdd, gid);
				if (!existingView) {
					existingView = createViewButton(gid);
					host.insertBefore(existingView, existingAdd.nextSibling);
				}
				else if (existingAdd.nextSibling !== existingView) {
					host.insertBefore(existingView, existingAdd.nextSibling);
				}
				continue;
			}
			var btn = createAddButton(gid);
			syncButton(btn, gid);
			host.insertBefore(btn, host.firstChild);
			if (existingView) {
				if (existingView.previousSibling !== btn) host.insertBefore(existingView, btn.nextSibling);
			}
			else {
				host.insertBefore(createViewButton(gid), btn.nextSibling);
			}
		}
		syncBar();
	}

	function scheduleMount() {
		if (destroyed || throttleTimer !== null) return;
		throttleTimer = setTimeout(function () {
			throttleTimer = null;
			mount();
		}, 150);
	}

	function handleAddClick(gid) {
		var item = getItem(gid);
		var step = addFlow.click(gid, item);
		if (step === 'add' || step === 'remove') {
			onToggle(gid);
			refresh();
			return;
		}
		if (step === 'start') {
			onStart(gid, item);
			refresh();
			return;
		}
		refresh();
	}

	function onClick(event) {
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var addBtn = target.closest('[data-ehd-add]');
		if (addBtn) {
			event.preventDefault();
			event.stopPropagation();
			handleAddClick(addBtn.getAttribute('data-ehd-add'));
			return;
		}
		var viewBtn = target.closest('[data-ehd-view]');
		if (viewBtn) {
			event.preventDefault();
			event.stopPropagation();
			onView(viewBtn.getAttribute('data-ehd-view'));
			return;
		}
		var addAll = target.closest('[data-ehd-addall]');
		if (addAll) {
			event.preventDefault();
			event.stopPropagation();
			if (!addAll.disabled) onAddAll();
		}
	}

	function refresh() {
		if (destroyed) return;
		pruneAddFlow();
		var buttons = doc.querySelectorAll('[data-ehd-add]');
		for (var i = 0; i < buttons.length; i++) {
			syncButton(buttons[i], buttons[i].getAttribute('data-ehd-add'));
		}
		var viewLabel = t('viewer.title');
		var viewButtons = doc.querySelectorAll('[data-ehd-view]');
		for (var j = 0; j < viewButtons.length; j++) {
			if (viewButtons[j].getAttribute('aria-label') !== viewLabel) {
				viewButtons[j].setAttribute('aria-label', viewLabel);
				viewButtons[j].setAttribute('title', viewLabel);
			}
		}
		syncBar();
	}

	function destroy() {
		destroyed = true;
		addFlow.dispose();
		longPress.dispose();
		if (throttleTimer !== null) clearTimeout(throttleTimer);
		if (observer) observer.disconnect();
		doc.removeEventListener('click', onClick, true);
		var buttons = doc.querySelectorAll('[data-ehd-add], [data-ehd-view]');
		for (var i = 0; i < buttons.length; i++) {
			if (buttons[i].parentNode) buttons[i].parentNode.removeChild(buttons[i]);
		}
		var bar = doc.querySelector('.ehD-listing-bar');
		if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
		var hosts = doc.querySelectorAll('.ehD-thumb-host');
		for (var j = 0; j < hosts.length; j++) hosts[j].classList.remove('ehD-thumb-host');
		var style = doc.getElementById('ehd-listing-style');
		if (style && style.parentNode) style.parentNode.removeChild(style);
	}

	doc.addEventListener('click', onClick, true);
	var observeRoot = doc.documentElement || doc.body;
	if (typeof MutationObserver !== 'undefined' && observeRoot) {
		observer = new MutationObserver(function (mutations) {
			for (var i = 0; i < mutations.length; i++) {
				var target = mutations[i].target;
				if (target && target.closest && target.closest('.ehD-listing-bar')) continue;
				scheduleMount();
				break;
			}
		});
		observer.observe(observeRoot, { childList: true, subtree: true });
	}
	mount();

	return {
		mount: mount,
		refresh: refresh,
		destroy: destroy
	};
}

export { mountListingButtons };
