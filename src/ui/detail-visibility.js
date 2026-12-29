function toRect(rect) {
	if (!rect) return null;
	var top = Number(rect.top) || 0;
	var bottom = Number(rect.bottom) || 0;
	var left = Number(rect.left) || 0;
	var right = Number(rect.right) || 0;
	var height = Number(rect.height) || 0;
	var width = Number(rect.width) || 0;
	if (bottom <= top && height > 0) bottom = top + height;
	if (right <= left && width > 0) right = left + width;
	return { top: top, bottom: bottom, left: left, right: right };
}

function hasArea(rect) {
	return !!rect && rect.bottom > rect.top && rect.right > rect.left;
}

function intersectRects(a, b) {
	return {
		top: Math.max(a.top, b.top),
		bottom: Math.min(a.bottom, b.bottom),
		left: Math.max(a.left, b.left),
		right: Math.min(a.right, b.right)
	};
}

function rectOf(el) {
	if (!el || typeof el.getBoundingClientRect !== 'function') return null;
	try {
		return toRect(el.getBoundingClientRect());
	}
	catch (e) {
		return null;
	}
}

function clipsOverflow(el, win) {
	if (!el || typeof win === 'undefined' || !win || typeof win.getComputedStyle !== 'function') return false;
	var style;
	try {
		style = win.getComputedStyle(el);
	}
	catch (e) {
		return false;
	}
	if (!style) return false;
	var overflow = style.overflow || 'visible';
	var overflowX = style.overflowX || overflow;
	var overflowY = style.overflowY || overflow;
	return (overflowX && overflowX !== 'visible') || (overflowY && overflowY !== 'visible');
}

function rowPageNumber(row) {
	if (!row || typeof row.hasAttribute !== 'function') return 0;
	if (row.hasAttribute('data-current-page')) return Math.round(Number(row.getAttribute('data-current-page')) || 0);
	if (row.hasAttribute('data-split-page')) return Math.round(Number(row.getAttribute('data-split-page')) || 0);
	return 0;
}

function visiblePagesForList(listRoot, win) {
	var pagesEl = null;
	if (listRoot && listRoot.classList && listRoot.classList.contains('ehD-split-pages')) pagesEl = listRoot;
	else if (listRoot && typeof listRoot.querySelector === 'function') pagesEl = listRoot.querySelector('.ehD-split-pages');
	if (!pagesEl) return [];
	var rows = pagesEl.querySelectorAll('[data-current-page], [data-split-page]');
	if (!rows.length) return [];
	var clip = rectOf(pagesEl);
	if (!hasArea(clip)) return [];
	var node = pagesEl.parentElement;
	while (node) {
		if (clipsOverflow(node, win)) {
			var ancestorRect = rectOf(node);
			if (hasArea(ancestorRect)) clip = intersectRects(clip, ancestorRect);
		}
		node = node.parentElement || (node.parentNode && node.parentNode.host) || null;
	}
	if (!hasArea(clip)) return [];
	var pages = [];
	var seen = {};
	for (var i = 0; i < rows.length; i++) {
		var row = rows[i];
		var rect = rectOf(row);
		if (!hasArea(rect)) continue;
		if (rect.bottom <= clip.top || rect.top >= clip.bottom || rect.right <= clip.left || rect.left >= clip.right) continue;
		var page = rowPageNumber(row);
		if (page < 1 || seen[page]) continue;
		seen[page] = true;
		pages.push(page);
	}
	pages.sort(function (a, b) { return a - b; });
	return pages;
}

function mergePages(a, b) {
	var seen = {};
	var merged = [];
	for (var i = 0; i < a.length; i++) {
		if (seen[a[i]]) continue;
		seen[a[i]] = true;
		merged.push(a[i]);
	}
	for (var j = 0; j < b.length; j++) {
		if (seen[b[j]]) continue;
		seen[b[j]] = true;
		merged.push(b[j]);
	}
	merged.sort(function (x, y) { return x - y; });
	return merged;
}

function collectVisibleDetailPages(root, options) {
	options = options || {};
	var entries = [];
	if (!root || typeof root.querySelectorAll !== 'function') return entries;
	var win = options.window || (root.ownerDocument && root.ownerDocument.defaultView) || (typeof window !== 'undefined' ? window : null);
	var lists = [];
	if (typeof root.matches === 'function' && root.matches('[data-page-list-key]')) lists.push(root);
	var found = root.querySelectorAll('[data-page-list-key]');
	for (var i = 0; i < found.length; i++) lists.push(found[i]);
	var byKey = {};
	var order = [];
	for (var j = 0; j < lists.length; j++) {
		var listRoot = lists[j];
		var key = listRoot.getAttribute ? (listRoot.getAttribute('data-page-list-key') || '') : '';
		if (!key) continue;
		var pages = visiblePagesForList(listRoot, win);
		if (!Object.prototype.hasOwnProperty.call(byKey, key)) {
			byKey[key] = pages;
			order.push(key);
		}
		else {
			byKey[key] = mergePages(byKey[key], pages);
		}
	}
	for (var k = 0; k < order.length; k++) entries.push({ key: order[k], pages: byKey[order[k]] });
	return entries;
}

export { collectVisibleDetailPages, visiblePagesForList };
