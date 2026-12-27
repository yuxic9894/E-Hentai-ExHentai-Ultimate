import { describe, it, expect, vi } from 'vitest';
import { updateProgress, createProgressTable, createStatusUpdater } from '../src/ui/progress-table.js';

function createController(overrides = {}) {
  const onAbort = overrides.onAbort || vi.fn();
  const onNameClick = overrides.onNameClick || vi.fn();
  const onUpdate = overrides.onUpdate || vi.fn();
  const controller = createProgressTable({
    getRealIndex: overrides.getRealIndex,
    onAbort,
    onNameClick,
    onUpdate,
  });
  controller.init();
  return { controller, onAbort, onNameClick, onUpdate };
}

describe('progress table row cache (v2 row handles)', () => {
  it('creates a row handle with the expected fields and caches it', () => {
    const { controller } = createController();

    const row = controller.getRow(0, '#1: 001.jpg');

    expect(row.index).toBe(0);
    expect(row.current.className).toBe('ehD-page-row');
    expect(row.fileName.textContent).toBe('#1: 001.jpg');
    expect(row.progress.value).toBe(0);
    expect(row.progressText.textContent).toBe('');
    expect(row.statusText.textContent).toBe('等待中...');
    expect(row.abort.textContent).toBe('强制中止');

    const again = controller.getRow(0, '#ignored');
    expect(again).toBe(row);
    expect(again.fileName.textContent).toBe('#1: 001.jpg');
    expect(controller.rowCache.size).toBe(1);
    expect(controller.getCachedRow(0)).toBe(row);
    expect(controller.getCachedRow(1)).toBeUndefined();
  });

  it('uses the default real index name when no name is provided', () => {
    const { controller } = createController({ getRealIndex: (index) => index + 10 });
    const row = controller.getRow(2);
    expect(row.fileName.textContent).toBe('#12');
  });

  it('clears the cache on init and clear', () => {
    const { controller } = createController();
    const oldRow = controller.getRow(0, '#1');
    controller.init();
    expect(controller.rowCache.size).toBe(0);
    expect(controller.getCachedRow(0)).toBeUndefined();
    const newRow = controller.getRow(0, '#1');
    expect(newRow).not.toBe(oldRow);
    controller.clear();
    expect(controller.rowCache.size).toBe(0);
  });

  it('supports DOM-like attribute helpers on row fields', () => {
    const { controller } = createController();
    const row = controller.getRow(0, '#1');
    row.abort.setAttribute('data-inited-abort', '1');
    expect(row.abort.getAttribute('data-inited-abort')).toBe('1');
    expect(row.abort.getAttribute('missing')).toBeNull();
  });
});

describe('progress table event delegation', () => {
  function createDomRow(index) {
    const row = document.createElement('div');
    row.className = 'ehD-page-row';
    row.setAttribute('data-index', String(index));
    row.innerHTML = '<span class="ehD-page-name">#1</span><button class="ehD-page-abort">强制中止</button>';
    document.body.appendChild(row);
    return row;
  }

  it('routes abort clicks to onAbort with the row index and cached row', () => {
    const { controller, onAbort, onNameClick } = createController();
    const row = controller.getRow(3, '#4');
    const domRow = createDomRow(3);

    const abortBtn = domRow.querySelector('.ehD-page-abort');
    controller.handleClick({ target: abortBtn, type: 'click' });

    expect(onAbort).toHaveBeenCalledTimes(1);
    expect(onAbort.mock.calls[0][0]).toBe(3);
    expect(onAbort.mock.calls[0][1]).toBe(row);
    expect(onAbort.mock.calls[0][2].type).toBe('click');
    expect(onNameClick).not.toHaveBeenCalled();
    domRow.remove();
  });

  it('opens image links only on ctrl/alt clicks of the name cell', () => {
    const { controller, onAbort, onNameClick } = createController();
    const row = controller.getRow(5, '#6');
    const domRow = createDomRow(5);
    const name = domRow.querySelector('.ehD-page-name');

    controller.handleClick({ target: name, type: 'click' });
    expect(onNameClick).not.toHaveBeenCalled();

    controller.handleClick({ target: name, type: 'click', ctrlKey: true });
    expect(onNameClick).toHaveBeenCalledTimes(1);
    expect(onNameClick.mock.calls[0][0]).toBe(5);
    expect(onNameClick.mock.calls[0][1]).toBe(row);
    expect(onNameClick.mock.calls[0][2].ctrlKey).toBe(true);

    controller.handleClick({ target: name, type: 'click', altKey: true });
    expect(onNameClick).toHaveBeenCalledTimes(2);
    expect(onNameClick.mock.calls[1][2].altKey).toBe(true);
    expect(onAbort).not.toHaveBeenCalled();
    domRow.remove();
  });

  it('ignores clicks outside the abort and name cells', () => {
    const { controller, onAbort, onNameClick } = createController();
    controller.getRow(0, '#1');
    const domRow = createDomRow(0);
    controller.handleClick({ target: domRow, type: 'click', ctrlKey: true });
    expect(onAbort).not.toHaveBeenCalled();
    expect(onNameClick).not.toHaveBeenCalled();
    domRow.remove();
  });
});

describe('updateProgress', () => {
  it('updates all provided fields and prefixes the class', () => {
    const { controller, onUpdate } = createController();
    const row = controller.getRow(0, '#1');
    updateProgress(row, {
      name: '#3: 003.jpg',
      progress: 0.5,
      progressText: '12.34 KB/s',
      status: '下载中...',
      class: 'ehD-pt-warning',
      state: 'downloading',
    });
    expect(row.fileName.textContent).toBe('#3: 003.jpg');
    expect(row.progress.value).toBe(0.5);
    expect(row.progressText.textContent).toBe('12.34 KB/s');
    expect(row.statusText.textContent).toBe('下载中...');
    expect(row.current.className).toBe('ehD-page-row ehD-pt-warning');
    expect(onUpdate).toHaveBeenCalledWith(0, expect.objectContaining({ state: 'downloading' }));
  });

  it('ignores NaN progress and leaves unspecified fields untouched', () => {
    const { controller } = createController();
    const row = controller.getRow(0, '#1');
    row.progress.value = 0.25;
    row.statusText.textContent = '下载中...';
    updateProgress(row, { progress: NaN, status: undefined, name: null, progressText: null });
    expect(row.progress.value).toBe(0.25);
    expect(row.statusText.textContent).toBe('下载中...');
    expect(row.fileName.textContent).toBe('');
    expect(row.progressText.textContent).toBe('');
  });

  it('skips writes for unchanged values', () => {
    const { controller } = createController();
    const row = controller.getRow(0, '#1');
    let statusWrites = 0;
    let classWrites = 0;
    let statusValue = '';
    let classValue = 'ehD-page-row';
    Object.defineProperty(row.statusText, 'textContent', {
      get: () => statusValue,
      set: (value) => {
        statusWrites++;
        statusValue = value;
      },
    });
    Object.defineProperty(row.current, 'className', {
      get: () => classValue,
      set: (value) => {
        classWrites++;
        classValue = value;
      },
    });
    const data = { name: '#3: 003.jpg', progress: 0.5, progressText: '12.34 KB/s', status: '下载中...', class: 'ehD-pt-warning' };
    updateProgress(row, data);
    expect(statusWrites).toBe(1);
    expect(classWrites).toBe(1);
    updateProgress(row, { ...data });
    expect(statusWrites).toBe(1);
    expect(classWrites).toBe(1);
  });
});

describe('status updater', () => {
  function createUpdater() {
    const statusElement = document.createElement('div');
    document.body.appendChild(statusElement);
    const state = {
      totalCount: 4,
      inFlight: new Set([0, 1]),
      downloadedCount: 1,
      failedCount: 1,
    };
    const frames = [];
    const requestAnimationFrame = vi.fn((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const cancelAnimationFrame = vi.fn();
    const updateTitle = vi.fn();
    const updater = createStatusUpdater({
      getStatusElement: () => statusElement,
      getState: () => state,
      updateTitle,
      requestAnimationFrame,
      cancelAnimationFrame,
    });
    return { statusElement, state, frames, requestAnimationFrame, cancelAnimationFrame, updateTitle, updater };
  }

  it('coalesces multiple schedule calls into one animation frame', () => {
    const { statusElement, frames, requestAnimationFrame, updateTitle, updater } = createUpdater();
    updater.schedule();
    updater.schedule();
    updater.schedule();
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.length).toBe(1);
    expect(statusElement.textContent).toBe('');
    expect(updateTitle).not.toHaveBeenCalled();
    frames.shift()();
    expect(statusElement.textContent).toBe('总计：4 | 下载中：2 | 成功：1 | 失败：1');
    expect(updateTitle).toHaveBeenCalledTimes(1);
    expect(updater.isPending()).toBe(false);
  });

  it('renders again on the next frame after state changes', () => {
    const { statusElement, state, frames, requestAnimationFrame, updateTitle, updater } = createUpdater();
    updater.schedule();
    frames.shift()();
    state.downloadedCount = 2;
    state.inFlight.delete(0);
    updater.schedule();
    updater.schedule();
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    frames.shift()();
    expect(statusElement.textContent).toBe('总计：4 | 下载中：1 | 成功：2 | 失败：1');
    expect(updateTitle).toHaveBeenCalledTimes(2);
  });

  it('flushes a pending update immediately and cancels the queued frame', () => {
    const { statusElement, cancelAnimationFrame, updateTitle, updater } = createUpdater();
    updater.schedule();
    updater.flush();
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(statusElement.textContent).toBe('总计：4 | 下载中：2 | 成功：1 | 失败：1');
    expect(updateTitle).toHaveBeenCalledTimes(1);
    expect(updater.isPending()).toBe(false);
  });
});
