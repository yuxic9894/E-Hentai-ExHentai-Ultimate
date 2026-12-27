import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc } from './format.js';
import listingStyle from './listing-style.css';

function mountListingButtons(deps) {
	deps = deps || {};
	var doc = deps.document || (typeof document !== 'undefined' ? document : null);
	if (!doc) return null;
	var getRefs = deps.getRefs || function () { return []; };
	var isInList = deps.isInList || function () { return false; };
	var onToggle = deps.onToggle || function () {};
	var onAddAll = deps.onAddAll || function () {};
	var observer = null;
	var throttleTimer = null;
	var destroyed = false;

	function ensureStyle() {
		if (doc.getElementById('ehd-listing-style')) return;
		var style = doc.createElement('style');
		style.id = 'ehd-listing-style';
		style.textContent = listingStyle;
		(doc.head || doc.documentElement).appendChild(style);
	}

	function buttonLabel(added) {
		return added ? t('listing.added') : t('listing.addOne');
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

	function syncButton(btn, gid) {
		var added = !!isInList(gid);
		var label = buttonLabel(added);
		var pressed = added ? 'true' : 'false';
		if (btn.getAttribute('aria-pressed') !== pressed) {
			btn.setAttribute('aria-pressed', pressed);
			btn.innerHTML = icon(added ? 'check' : 'plus');
		}
		if (btn.getAttribute('aria-label') !== label) {
			btn.setAttribute('aria-label', label);
			btn.setAttribute('title', label);
		}
	}

	function ensureBar(table) {
		var existing = doc.querySelector('.ehD-listing-bar');
		if (existing) return existing;
		var bar = doc.createElement('div');
		bar.className = 'ehD-page-scope ehD-listing-bar';
		var btn = doc.createElement('button');
		btn.type = 'button';
		btn.className = 'ehD-page-addall';
		btn.setAttribute('data-ehd-addall', '');
		bar.appendChild(btn);
		if (table && table.parentNode) table.parentNode.insertBefore(bar, table);
		return bar;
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
		var table = doc.querySelector('table.itg');
		if (!table) return;
		ensureStyle();
		ensureBar(table);
		var refs = getRefs();
		var refByGid = {};
		refs.forEach(function (ref) { refByGid[ref.gid] = ref; });
		var rows = table.querySelectorAll('tr');
		for (var i = 0; i < rows.length; i++) {
			var row = rows[i];
			var link = row.querySelector('td.gl3c.glname a[href*="/g/"]') || row.querySelector('td.gl3c a[href*="/g/"]');
			if (!link) continue;
			var href = link.getAttribute('href') || '';
			var match = href.match(/\/g\/(\d+)\/([0-9a-f]{10})\/?/i);
			if (!match) continue;
			var gid = match[1];
			if (!refByGid[gid]) continue;
			var cell = link.closest('td.gl3c') || link.parentNode;
			if (!cell) continue;
			var existing = cell.querySelector('[data-ehd-add]');
			if (existing) {
				syncButton(existing, gid);
				continue;
			}
			var btn = createAddButton(gid);
			syncButton(btn, gid);
			cell.insertBefore(btn, cell.firstChild);
		}
		syncBar();
		if (typeof deps.onMount === 'function') deps.onMount();
	}

	function scheduleMount() {
		if (destroyed || throttleTimer !== null) return;
		throttleTimer = setTimeout(function () {
			throttleTimer = null;
			mount();
		}, 150);
	}

	function onClick(event) {
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var addBtn = target.closest('[data-ehd-add]');
		if (addBtn) {
			event.preventDefault();
			event.stopPropagation();
			onToggle(addBtn.getAttribute('data-ehd-add'));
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
		var buttons = doc.querySelectorAll('[data-ehd-add]');
		for (var i = 0; i < buttons.length; i++) {
			syncButton(buttons[i], buttons[i].getAttribute('data-ehd-add'));
		}
		syncBar();
	}

	function destroy() {
		destroyed = true;
		if (throttleTimer !== null) clearTimeout(throttleTimer);
		if (observer) observer.disconnect();
		doc.removeEventListener('click', onClick, true);
		var buttons = doc.querySelectorAll('[data-ehd-add]');
		for (var i = 0; i < buttons.length; i++) {
			if (buttons[i].parentNode) buttons[i].parentNode.removeChild(buttons[i]);
		}
		var bar = doc.querySelector('.ehD-listing-bar');
		if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
		var style = doc.getElementById('ehd-listing-style');
		if (style && style.parentNode) style.parentNode.removeChild(style);
	}

	doc.addEventListener('click', onClick, true);
	if (typeof MutationObserver !== 'undefined' && doc.body) {
		observer = new MutationObserver(function (mutations) {
			for (var i = 0; i < mutations.length; i++) {
				var target = mutations[i].target;
				if (target && target.closest && target.closest('.ehD-listing-bar')) continue;
				scheduleMount();
				break;
			}
		});
		observer.observe(doc.body, { childList: true, subtree: true });
	}
	mount();

	return {
		mount: mount,
		refresh: refresh,
		destroy: destroy
	};
}

export { mountListingButtons };
