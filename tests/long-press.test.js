import { describe, it, expect, vi, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { createLongPress, LONG_PRESS_MS, LONG_PRESS_MOVE_PX } from '../src/ui/long-press.js';

const windows = [];

function setup(options = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body><button id="btn" data-gid="12345">Add</button><button id="other" data-gid="99999">Other</button><div id="scroll" style="overflow:auto"></div></body></html>', { url: 'https://e-hentai.org/' });
  windows.push(dom.window);
  const doc = dom.window.document;
  const win = dom.window;
  const btn = doc.getElementById('btn');
  const other = doc.getElementById('other');
  const triggered = [];
  const controller = createLongPress({
    document: doc,
    window: win,
    roots: [win, doc],
    scrollRoots: [win, doc],
    selector: '[data-gid]',
    onTrigger: (info) => triggered.push(info.target),
    ...options,
  });
  const pointer = (type, target, x, y, init = {}) => {
    const event = new win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init });
    if (init.isPrimary !== undefined) Object.defineProperty(event, 'isPrimary', { configurable: true, value: init.isPrimary });
    if (init.pointerId !== undefined) Object.defineProperty(event, 'pointerId', { configurable: true, value: init.pointerId });
    target.dispatchEvent(event);
    return event;
  };
  const down = (target = btn, x = 100, y = 100, init = {}) => pointer('pointerdown', target, x, y, init);
  const move = (target = btn, x = 100, y = 100, init = {}) => target.dispatchEvent(new win.MouseEvent('pointermove', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init }));
  const up = (target = btn, x = 100, y = 100, init = {}) => target.dispatchEvent(new win.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init }));
  const click = (target = btn) => {
    const event = new win.MouseEvent('click', { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };
  return { dom, doc, win, btn, other, triggered, controller, down, move, up, click };
}

afterEach(() => {
  vi.useRealTimers();
  while (windows.length) windows.pop().close();
});

describe('long press controller', () => {
  it('exposes 2s and 10px defaults', () => {
    expect(LONG_PRESS_MS).toBe(2000);
    expect(LONG_PRESS_MOVE_PX).toBe(10);
  });

  it('triggers after holding for 2 seconds and marks the button while pressing', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down();
    expect(h.triggered).toEqual([]);
    expect(h.btn.classList.contains('ehD-longpress-pressing')).toBe(true);
    expect(h.controller.isPressing()).toBe(true);
    vi.advanceTimersByTime(1999);
    expect(h.triggered).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(h.triggered).toEqual([h.btn]);
    expect(h.btn.classList.contains('ehD-longpress-pressing')).toBe(false);
    expect(h.controller.isPressing()).toBe(false);
    expect(h.controller.isTriggered()).toBe(true);
  });

  it('ignores non-primary buttons, ctrl-click and presses outside the selector', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down(h.btn, 100, 100, { button: 2 });
    vi.advanceTimersByTime(4000);
    expect(h.triggered).toEqual([]);
    h.down(h.btn, 100, 100, { ctrlKey: true });
    vi.advanceTimersByTime(4000);
    expect(h.triggered).toEqual([]);
    h.down(h.doc.body);
    vi.advanceTimersByTime(4000);
    expect(h.triggered).toEqual([]);
    h.down(h.btn, 100, 100, { isPrimary: false });
    vi.advanceTimersByTime(4000);
    expect(h.triggered).toEqual([]);
  });

  it('cancels on pointerup, pointercancel, pointerleave, movement over 10px and scroll', () => {
    vi.useFakeTimers();
    const cases = [
      ['pointerup', (h) => h.up()],
      ['pointercancel', (h) => h.btn.dispatchEvent(new h.win.MouseEvent('pointercancel', { bubbles: true, cancelable: true }))],
      ['pointerleave', (h) => h.btn.dispatchEvent(new h.win.MouseEvent('pointerleave', { bubbles: false, cancelable: false }))],
      ['move 11px', (h) => h.move(h.btn, 111, 100)],
      ['scroll', (h) => h.doc.dispatchEvent(new h.win.Event('scroll'))],
      ['window scroll', (h) => h.win.dispatchEvent(new h.win.Event('scroll'))],
    ];
    for (const [name, cancel] of cases) {
      const h = setup();
      h.down();
      expect(h.btn.classList.contains('ehD-longpress-pressing'), name).toBe(true);
      cancel(h);
      expect(h.controller.isPressing(), name).toBe(false);
      expect(h.btn.classList.contains('ehD-longpress-pressing'), name).toBe(false);
      vi.advanceTimersByTime(2000);
      expect(h.triggered, name).toEqual([]);
    }
  });

  it('keeps the press alive within the 10px movement threshold', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down(h.btn, 100, 100);
    h.move(h.btn, 106, 108);
    h.move(h.btn, 108, 100);
    vi.advanceTimersByTime(2000);
    expect(h.triggered).toEqual([h.btn]);
  });

  it('cancels when the pointer moves onto another element', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down();
    h.move(h.other, 101, 100);
    vi.advanceTimersByTime(2000);
    expect(h.triggered).toEqual([]);
  });

  it('prevents the context menu while pressing and leaves normal right clicks alone', () => {
    vi.useFakeTimers();
    const h = setup();
    const idleMenu = new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    h.btn.dispatchEvent(idleMenu);
    expect(idleMenu.defaultPrevented).toBe(false);
    h.down();
    const menu = new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    h.btn.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    h.up();
    const afterMenu = new h.win.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    h.btn.dispatchEvent(afterMenu);
    expect(afterMenu.defaultPrevented).toBe(false);
  });

  it('suppresses only the click generated after a long press and restores normal clicks', () => {
    vi.useFakeTimers();
    const h = setup();
    let bubbleClicks = 0;
    h.btn.addEventListener('click', () => { bubbleClicks++; });
    h.down();
    vi.advanceTimersByTime(2000);
    h.up();
    const suppressed = h.click();
    expect(suppressed.defaultPrevented).toBe(true);
    expect(bubbleClicks).toBe(0);
    expect(h.controller.isTriggered()).toBe(false);
    h.up();
    const normal = h.click();
    expect(normal.defaultPrevented).toBe(false);
    expect(bubbleClicks).toBe(1);
  });

  it('suppresses the release click even when pointerup happens off the button or a scroll fires after trigger', () => {
    vi.useFakeTimers();
    const h = setup();
    let bubbleClicks = 0;
    h.btn.addEventListener('click', () => { bubbleClicks++; });
    h.down();
    vi.advanceTimersByTime(2000);
    h.doc.dispatchEvent(new h.win.Event('scroll'));
    h.up(h.doc.body);
    const suppressed = h.click();
    expect(suppressed.defaultPrevented).toBe(true);
    expect(bubbleClicks).toBe(0);
  });

  it('passes short presses through as normal clicks and resets stale suppression on a new press', () => {
    vi.useFakeTimers();
    const h = setup();
    let bubbleClicks = 0;
    h.btn.addEventListener('click', () => { bubbleClicks++; });
    h.down();
    vi.advanceTimersByTime(1500);
    h.up();
    const shortClick = h.click();
    expect(shortClick.defaultPrevented).toBe(false);
    expect(bubbleClicks).toBe(1);
    h.down();
    vi.advanceTimersByTime(2000);
    h.up();
    expect(h.controller.isTriggered()).toBe(true);
    h.down();
    h.up();
    const nextClick = h.click();
    expect(nextClick.defaultPrevented).toBe(false);
    expect(bubbleClicks).toBe(2);
  });

  it('exposes consumeClick for manual click routing', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down();
    vi.advanceTimersByTime(2000);
    h.up();
    expect(h.controller.consumeClick(h.other)).toBe(false);
    expect(h.controller.consumeClick(h.btn)).toBe(true);
    expect(h.controller.consumeClick(h.btn)).toBe(false);
  });

  it('keeps the timer and click suppression when the button node is replaced mid-press', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down();
    const replacement = h.btn.cloneNode(true);
    h.btn.parentNode.replaceChild(replacement, h.btn);
    h.move(replacement, 104, 102);
    vi.advanceTimersByTime(1999);
    expect(h.triggered).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(h.triggered).toEqual([h.btn]);
    h.up(replacement);
    const suppressed = h.click(replacement);
    expect(suppressed.defaultPrevented).toBe(true);
    h.up();
    const normal = h.click();
    expect(normal.defaultPrevented).toBe(false);
  });

  it('triggers on pointerup when the hold elapsed the threshold even if the timer did not fire', () => {
    vi.useFakeTimers();
    const h = setup();
    h.down();
    vi.setSystemTime(Date.now() + 1999);
    h.up();
    expect(h.triggered).toEqual([]);
    h.down();
    vi.setSystemTime(Date.now() + 2000);
    h.up();
    expect(h.triggered).toEqual([h.btn]);
    expect(h.controller.isTriggered()).toBe(true);
    const suppressed = h.click();
    expect(suppressed.defaultPrevented).toBe(true);
  });

  it('ignores presses rejected by acceptTarget', () => {
    vi.useFakeTimers();
    const h = setup({ acceptTarget: (btn) => btn.id === 'other' });
    h.down(h.btn);
    expect(h.btn.classList.contains('ehD-longpress-pressing')).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(h.triggered).toEqual([]);
    h.down(h.other);
    vi.advanceTimersByTime(2000);
    expect(h.triggered).toEqual([h.other]);
  });

  it('supports custom durations, custom pressing class and dispose', () => {
    vi.useFakeTimers();
    const h = setup({ durationMs: 500, pressingClass: 'custom-pressing' });
    h.down();
    expect(h.btn.classList.contains('custom-pressing')).toBe(true);
    vi.advanceTimersByTime(500);
    expect(h.triggered).toEqual([h.btn]);
    h.up();
    h.click();
    h.down();
    h.controller.dispose();
    vi.advanceTimersByTime(1000);
    expect(h.triggered).toEqual([h.btn]);
    expect(h.btn.classList.contains('custom-pressing')).toBe(false);
  });
});
