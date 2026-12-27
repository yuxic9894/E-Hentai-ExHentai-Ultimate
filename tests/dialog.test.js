import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { appendTextWithBreaks, createDialogController } from '../src/ui/dialog.js';

function createDialogEnv(options = {}) {
  const dialog = document.createElement('div');
  dialog.className = 'ehD-dialog';
  const pauseButton = document.createElement('button');
  pauseButton.className = 'ehD-pause';
  pauseButton.textContent = '暂停';
  document.body.appendChild(dialog);
  if (options.withPause !== false) dialog.appendChild(pauseButton);

  const frames = [];
  const requestAnimationFrame = vi.fn((callback) => {
    frames.push(callback);
    return frames.length;
  });
  const cancelAnimationFrame = vi.fn();
  const controller = createDialogController({
    getDialog: () => dialog,
    getPauseButton: () => pauseButton,
    requestAnimationFrame,
    cancelAnimationFrame,
  });
  return { dialog, pauseButton, controller, frames, requestAnimationFrame, cancelAnimationFrame };
}

function defineScrollMetrics(dialog, metrics) {
  let scrollTop = metrics.scrollTop || 0;
  Object.defineProperty(dialog, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: (value) => {
      scrollTop = value;
    },
  });
  Object.defineProperty(dialog, 'scrollHeight', {
    configurable: true,
    get: () => metrics.scrollHeight,
  });
  Object.defineProperty(dialog, 'clientHeight', {
    configurable: true,
    get: () => metrics.clientHeight,
  });
  return {
    get scrollTop() {
      return scrollTop;
    },
    set scrollTop(value) {
      scrollTop = value;
    },
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('appendTextWithBreaks', () => {
  it('splits newlines into text nodes and br elements', () => {
    const span = document.createElement('span');
    appendTextWithBreaks(span, 'first\nsecond\n\nthird');

    expect(span.childNodes.length).toBe(6);
    expect(span.childNodes[0].nodeType).toBe(Node.TEXT_NODE);
    expect(span.childNodes[0].nodeValue).toBe('first');
    expect(span.childNodes[1].tagName).toBe('BR');
    expect(span.childNodes[2].nodeValue).toBe('second');
    expect(span.childNodes[3].tagName).toBe('BR');
    expect(span.childNodes[4].tagName).toBe('BR');
    expect(span.childNodes[5].nodeValue).toBe('third');
    expect(span.textContent).toBe('firstsecondthird');
  });

  it('handles empty, null, and leading/trailing newlines', () => {
    const empty = document.createElement('span');
    appendTextWithBreaks(empty, '');
    expect(empty.childNodes.length).toBe(0);

    const nil = document.createElement('span');
    appendTextWithBreaks(nil, null);
    expect(nil.childNodes.length).toBe(0);

    const leading = document.createElement('span');
    appendTextWithBreaks(leading, '\na\n');
    expect(leading.childNodes.length).toBe(3);
    expect(leading.childNodes[0].tagName).toBe('BR');
    expect(leading.childNodes[1].nodeValue).toBe('a');
    expect(leading.childNodes[2].tagName).toBe('BR');
  });
});

describe('dialog controller pushText/pushHTML', () => {
  it('renders plain text without parsing HTML and converts newlines', () => {
    const { dialog, controller } = createDialogEnv();

    controller.pushText('<b>bold</b> & "quoted"\nsecond line');

    expect(dialog.querySelector('b')).toBeNull();
    const span = dialog.querySelector('span');
    expect(span).not.toBeNull();
    expect(span.textContent).toBe('<b>bold</b> & "quoted"second line');
    expect(span.childNodes.length).toBe(3);
    expect(span.childNodes[0].nodeValue).toBe('<b>bold</b> & "quoted"');
    expect(span.childNodes[1].tagName).toBe('BR');
    expect(span.childNodes[2].nodeValue).toBe('second line');
    expect(dialog.textContent).toContain('<b>bold</b>');
  });

  it('renders trusted HTML fragments with pushHTML', () => {
    const { dialog, controller } = createDialogEnv();

    controller.pushHTML('<a href="https://example.com/download">点此下载</a>');

    const link = dialog.querySelector('a');
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('https://example.com/download');
    expect(link.textContent).toBe('点此下载');
    expect(dialog.querySelector('span')).not.toBeNull();
  });

  it('keeps the pause button last without moving it on each push', () => {
    const { dialog, pauseButton, controller } = createDialogEnv();
    const appendSpy = vi.spyOn(dialog, 'appendChild');
    const insertSpy = vi.spyOn(dialog, 'insertBefore');
    const removeSpy = vi.spyOn(dialog, 'removeChild');

    controller.pushText('one');
    controller.pushText('two');
    controller.pushHTML('<i>three</i>');

    expect(dialog.lastElementChild).toBe(pauseButton);
    expect(pauseButton.parentNode).toBe(dialog);
    expect(dialog.children.length).toBe(4);
    expect(appendSpy.mock.calls.some(([node]) => node === pauseButton)).toBe(false);
    expect(removeSpy.mock.calls.some(([node]) => node === pauseButton)).toBe(false);
    expect(insertSpy.mock.calls.length).toBe(3);
    expect(insertSpy.mock.calls.every(([, reference]) => reference === pauseButton)).toBe(true);
    expect(dialog.children[0].textContent).toBe('one');
    expect(dialog.children[1].textContent).toBe('two');
    expect(dialog.children[2].querySelector('i').textContent).toBe('three');
  });

  it('appends at the end when the pause button is not in the dialog', () => {
    const { dialog, pauseButton, controller } = createDialogEnv({ withPause: false });

    controller.pushText('one');
    controller.pushText('two');

    expect(dialog.children.length).toBe(2);
    expect(dialog.lastElementChild.textContent).toBe('two');
    expect(dialog.contains(pauseButton)).toBe(false);
  });
});

describe('dialog controller scrolling', () => {
  it('coalesces scroll-to-bottom checks into one animation frame', () => {
    const { dialog, controller, frames, requestAnimationFrame } = createDialogEnv();
    const metrics = defineScrollMetrics(dialog, { scrollTop: 0, scrollHeight: 200, clientHeight: 100 });

    controller.pushText('one');
    controller.pushText('two');
    controller.pushText('three');

    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.length).toBe(1);
    expect(metrics.scrollTop).toBe(0);

    frames.shift()();

    expect(metrics.scrollTop).toBe(200);
  });

  it('does not auto-scroll after the user scrolls away from the bottom', () => {
    const { dialog, controller, frames } = createDialogEnv();
    const metrics = defineScrollMetrics(dialog, { scrollTop: 0, scrollHeight: 200, clientHeight: 100 });

    controller.pushText('one');
    frames.shift()();
    expect(metrics.scrollTop).toBe(200);

    metrics.scrollTop = 0;
    dialog.dispatchEvent(new Event('scroll'));
    expect(controller.isStickToBottom()).toBe(false);

    controller.pushText('two');
    frames.shift()();
    expect(metrics.scrollTop).toBe(0);

    metrics.scrollTop = 100;
    dialog.dispatchEvent(new Event('scroll'));
    expect(controller.isStickToBottom()).toBe(true);

    controller.pushText('three');
    frames.shift()();
    expect(metrics.scrollTop).toBe(200);
  });

  it('scrolls immediately with scrollToBottom and resets stickiness', () => {
    const { dialog, controller } = createDialogEnv();
    const metrics = defineScrollMetrics(dialog, { scrollTop: 0, scrollHeight: 200, clientHeight: 100 });

    metrics.scrollTop = 0;
    dialog.dispatchEvent(new Event('scroll'));
    expect(controller.isStickToBottom()).toBe(false);

    controller.scrollToBottom();
    expect(metrics.scrollTop).toBe(200);
    expect(controller.isStickToBottom()).toBe(true);

    metrics.scrollTop = 0;
    dialog.dispatchEvent(new Event('scroll'));
    expect(controller.isStickToBottom()).toBe(false);
    controller.resetScrollState();
    expect(controller.isStickToBottom()).toBe(true);
  });
});

describe('retired modal dialog', () => {
  it('is no longer imported by main.js (replaced by the floating panel)', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');
    expect(source).not.toContain("from './ui/dialog.js'");
    expect(source).not.toContain('ehDownloadDialog');
  });
});
