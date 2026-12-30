var LONG_PRESS_MS = 2000;
var LONG_PRESS_MOVE_PX = 10;

function createLongPress(options) {
	options = options || {};
	var doc = options.document || (typeof document !== 'undefined' ? document : null);
	var win = options.window || (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null);
	var selector = options.selector || '[data-ehd-longpress]';
	var durationMs = typeof options.durationMs === 'number' && options.durationMs > 0 ? options.durationMs : LONG_PRESS_MS;
	var moveThreshold = typeof options.moveThreshold === 'number' && options.moveThreshold > 0 ? options.moveThreshold : LONG_PRESS_MOVE_PX;
	var pressingClass = options.pressingClass || 'ehD-longpress-pressing';
	var onTrigger = options.onTrigger || function () {};
	var onSuppressClick = options.onSuppressClick || function () {};
	var acceptTarget = options.acceptTarget || function () { return true; };
	var roots = [];
	function addRoot(root) {
		if (!root || typeof root.addEventListener !== 'function') return;
		if (roots.indexOf(root) < 0) roots.push(root);
	}
	if (Array.isArray(options.roots)) options.roots.forEach(addRoot);
	addRoot(win);
	addRoot(doc);
	var scrollRoots = [];
	function addScrollRoot(root) {
		if (!root || typeof root.addEventListener !== 'function') return;
		if (scrollRoots.indexOf(root) < 0) scrollRoots.push(root);
	}
	if (Array.isArray(options.scrollRoots)) options.scrollRoots.forEach(addScrollRoot);
	roots.forEach(addScrollRoot);
	addScrollRoot(win);
	addScrollRoot(doc);
	var active = null;
	var suppressTarget = null;
	var handled = typeof WeakSet === 'function' ? new WeakSet() : null;
	var disposed = false;

	function resolveTarget(event) {
		if (!event) return null;
		if (typeof event.composedPath === 'function') {
			var path = event.composedPath();
			if (path && path.length) return path[0];
		}
		return event.target || null;
	}

	function findButton(node) {
		if (!node || typeof node.closest !== 'function') return null;
		return node.closest(selector);
	}

	function buttonKey(node) {
		if (!node || typeof node.getAttribute !== 'function') return '';
		return node.getAttribute('data-gid') || node.getAttribute('data-ehd-add') || '';
	}

	function sameButton(a, b) {
		if (!a || !b) return false;
		if (a === b) return true;
		var key = buttonKey(a);
		return !!key && key === buttonKey(b);
	}

	function markHandled(event) {
		if (!handled) return false;
		if (handled.has(event)) return true;
		handled.add(event);
		return false;
	}

	function setPressing(button, on) {
		if (!button || !button.classList) return;
		if (on) button.classList.add(pressingClass);
		else button.classList.remove(pressingClass);
	}

	function clearActive() {
		if (!active) return;
		if (active.timer !== null) {
			clearTimeout(active.timer);
			active.timer = null;
		}
		setPressing(active.target, false);
		active = null;
	}

	function cancel() {
		clearActive();
		suppressTarget = null;
	}

	function trigger() {
		if (!active || disposed) return;
		var target = active.target;
		active.timer = null;
		active.triggered = true;
		suppressTarget = target;
		setPressing(target, false);
		onTrigger({ target: target });
	}

	function onPointerDown(event) {
		if (disposed) return;
		if (markHandled(event)) return;
		suppressTarget = null;
		if (event.button !== undefined && event.button !== 0) return;
		if (event.ctrlKey) return;
		if (event.isPrimary === false) return;
		var button = findButton(resolveTarget(event));
		if (!button || !acceptTarget(button, event)) return;
		clearActive();
		active = {
			target: button,
			pointerId: event.pointerId,
			startX: Number(event.clientX) || 0,
			startY: Number(event.clientY) || 0,
			timer: null,
			triggered: false,
			startedAt: Date.now()
		};
		setPressing(button, true);
		active.timer = setTimeout(trigger, durationMs);
	}

	function onPointerMove(event) {
		if (disposed || !active) return;
		if (markHandled(event)) return;
		if (active.pointerId !== undefined && event.pointerId !== undefined && active.pointerId !== event.pointerId) return;
		var dx = (Number(event.clientX) || 0) - active.startX;
		var dy = (Number(event.clientY) || 0) - active.startY;
		if (dx * dx + dy * dy > moveThreshold * moveThreshold) {
			clearActive();
			return;
		}
		var target = resolveTarget(event);
		if (target && typeof target.closest === 'function') {
			var overButton = findButton(target);
			if (!sameButton(active.target, overButton)) clearActive();
		}
	}

	function onPointerUp(event) {
		if (disposed || !active) return;
		if (markHandled(event)) return;
		if (active.pointerId !== undefined && event.pointerId !== undefined && active.pointerId !== event.pointerId) return;
		if (!active.triggered && Date.now() - active.startedAt >= durationMs) {
			trigger();
			clearActive();
			return;
		}
		clearActive();
	}

	function onPointerCancel(event) {
		if (disposed) return;
		if (markHandled(event)) return;
		cancel();
	}

	function onPointerLeave(event) {
		if (disposed || !active) return;
		if (markHandled(event)) return;
		if (active.pointerId !== undefined && event.pointerId !== undefined && active.pointerId !== event.pointerId) return;
		if (active.target && active.target.isConnected === false) return;
		var button = findButton(resolveTarget(event));
		if (sameButton(active.target, button)) clearActive();
	}

	function onScroll() {
		if (disposed) return;
		if (active) clearActive();
	}

	function onContextMenu(event) {
		if (disposed) return;
		if (!active && !suppressTarget) return;
		var button = findButton(resolveTarget(event));
		if (!button) return;
		if ((active && sameButton(active.target, button)) || (suppressTarget && sameButton(suppressTarget, button))) {
			event.preventDefault();
			if (typeof event.stopPropagation === 'function') event.stopPropagation();
		}
	}

	function onClick(event) {
		if (disposed || !suppressTarget) return;
		if (markHandled(event)) return;
		var button = findButton(resolveTarget(event));
		if (!button || !sameButton(suppressTarget, button)) return;
		suppressTarget = null;
		event.preventDefault();
		event.stopPropagation();
		if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
		onSuppressClick(event);
	}

	var listeners = [
		['pointerdown', onPointerDown],
		['pointermove', onPointerMove],
		['pointerup', onPointerUp],
		['pointercancel', onPointerCancel],
		['pointerleave', onPointerLeave],
		['contextmenu', onContextMenu],
		['click', onClick]
	];
	for (var r = 0; r < roots.length; r++) {
		for (var l = 0; l < listeners.length; l++) roots[r].addEventListener(listeners[l][0], listeners[l][1], true);
	}
	for (var s = 0; s < scrollRoots.length; s++) scrollRoots[s].addEventListener('scroll', onScroll, { capture: true, passive: true });

	function consumeClick(target) {
		if (!suppressTarget) return false;
		var button = findButton(target);
		if (!button || !sameButton(suppressTarget, button)) return false;
		suppressTarget = null;
		return true;
	}

	function dispose() {
		disposed = true;
		cancel();
		for (var i = 0; i < roots.length; i++) {
			for (var j = 0; j < listeners.length; j++) roots[i].removeEventListener(listeners[j][0], listeners[j][1], true);
		}
		for (var k = 0; k < scrollRoots.length; k++) scrollRoots[k].removeEventListener('scroll', onScroll, { capture: true, passive: true });
	}

	return {
		dispose: dispose,
		cancel: cancel,
		consumeClick: consumeClick,
		isPressing: function () { return !!(active && !active.triggered); },
		isTriggered: function () { return !!suppressTarget; }
	};
}

export { LONG_PRESS_MS, LONG_PRESS_MOVE_PX, createLongPress };
