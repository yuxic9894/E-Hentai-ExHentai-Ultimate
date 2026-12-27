import { describe, it, expect, vi, afterEach } from 'vitest';
import { updateProgress, createProgressTable, createStatusUpdater } from '../src/ui/progress-table.js';

function createTable() {
  const table = document.createElement('table');
  table.className = 'ehD-pt';
  document.body.appendChild(table);
  return table;
}

function createController(overrides = {}) {
  const table = overrides.table || createTable();
  const onAbort = overrides.onAbort || vi.fn();
  const onNameClick = overrides.onNameClick || vi.fn();
  const controller = createProgressTable({
    getTable: () => (overrides.getTable ? overrides.getTable() : table),
    getRealIndex: overrides.getRealIndex,
    onAbort,
    onNameClick,
  });
  controller.init(table);
  return { table, controller, onAbort, onNameClick };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('progress table row cache', () => {
  it('creates a row with the expected DOM structure and caches it', () => {
    const { table, controller } = createController();

    const row = controller.getRow(0, '#1: 001.jpg');

    expect(row.current.tagName).toBe('TR');
    expect(row.current.className).toBe('ehD-pt-item');
    expect(row.current.getAttribute('data-index')).toBe('0');
    expect(row.fileName.tagName).toBe('TD');
    expect(row.fileName.className).toBe('ehD-pt-name');
    expect(row.fileName.textContent).toBe('#1: 001.jpg');
    expect(row.progress.tagName).toBe('PROGRESS');
    expect(row.progress.className).toBe('ehD-pt-progress');
    expect(row.progressText.className).toBe('ehD-pt-progress-text');
    expect(row.status.className).toBe('ehD-pt-status');
    expect(row.statusText.className).toBe('ehD-pt-status-text');
    expect(row.statusText.textContent).toBe('等待中...');
    expect(row.abort.className).toBe('ehD-pt-abort');
    expect(row.abort.textContent).toBe('强制中止');
    expect(row.current.children.length).toBe(3);
    expect(table.querySelectorAll('tr').length).toBe(1);

    const again = controller.getRow(0, '#ignored');
    expect(again).toBe(row);
    expect(again.fileName.textContent).toBe('#1: 001.jpg');
    expect(table.querySelectorAll('tr').length).toBe(1);
    expect(controller.rowCache.size).toBe(1);
    expect(controller.getCachedRow(0)).toBe(row);
    expect(controller.getCachedRow(1)).toBeUndefined();
  });

  it('uses the default real index name when no name is provided', () => {
    const { controller } = createController({ getRealIndex: (index) => index + 10 });
    const row = controller.getRow(2);
    expect(row.fileName.textContent).toBe('#12');
  });

  it('clears the cache and binds delegation to the new table on init', () => {
    const table = createTable();
    let currentTable = table;
    const onAbort = vi.fn();
    const controller = createProgressTable({
      getTable: () => currentTable,
      onAbort,
      onNameClick: vi.fn(),
    });
    controller.init(table);
    const oldRow = controller.getRow(0, '#1');
    const newTable = createTable();
    currentTable = newTable;

    controller.init(newTable);

    expect(controller.rowCache.size).toBe(0);
    expect(controller.getCachedRow(0)).toBeUndefined();

    table.remove();
    oldRow.abort.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onAbort).not.toHaveBeenCalled();

    const newRow = controller.getRow(0, '#1');
    expect(newRow).not.toBe(oldRow);
    expect(newTable.querySelectorAll('tr').length).toBe(1);
    newRow.abort.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onAbort).toHaveBeenCalledTimes(1);
    expect(onAbort.mock.calls[0][0]).toBe(0);
    expect(onAbort.mock.calls[0][1]).toBe(newRow);
    expect(table.querySelectorAll('tr').length).toBe(1);
  });
});

describe('progress table event delegation', () => {
  it('routes abort clicks to onAbort with the row index and row refs', () => {
    const { controller, onAbort, onNameClick } = createController();
    const row = controller.getRow(3, '#4');

    row.abort.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onAbort).toHaveBeenCalledTimes(1);
    expect(onAbort.mock.calls[0][0]).toBe(3);
    expect(onAbort.mock.calls[0][1]).toBe(row);
    expect(onAbort.mock.calls[0][2].type).toBe('click');
    expect(onNameClick).not.toHaveBeenCalled();
  });

  it('opens image links only on ctrl/alt clicks of the name cell', () => {
    const { controller, onAbort, onNameClick } = createController();
    const row = controller.getRow(5, '#6');

    row.fileName.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onNameClick).not.toHaveBeenCalled();

    row.fileName.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
    expect(onNameClick).toHaveBeenCalledTimes(1);
    expect(onNameClick.mock.calls[0][0]).toBe(5);
    expect(onNameClick.mock.calls[0][1]).toBe(row);
    expect(onNameClick.mock.calls[0][2].ctrlKey).toBe(true);

    row.fileName.dispatchEvent(new MouseEvent('click', { bubbles: true, altKey: true }));
    expect(onNameClick).toHaveBeenCalledTimes(2);
    expect(onNameClick.mock.calls[1][2].altKey).toBe(true);
    expect(onAbort).not.toHaveBeenCalled();
  });

  it('ignores clicks outside the abort and name cells', () => {
    const { controller, onAbort, onNameClick } = createController();
    const row = controller.getRow(0, '#1');

    row.progress.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
    row.statusText.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onAbort).not.toHaveBeenCalled();
    expect(onNameClick).not.toHaveBeenCalled();
  });
});

describe('updateProgress compare-write', () => {
  function createNodeList() {
    const tr = document.createElement('tr');
    tr.className = 'ehD-pt-item';
    tr.innerHTML =
      '<td class="ehD-pt-name"></td>' +
      '<td class="ehD-pt-progress-outer"><progress class="ehD-pt-progress"></progress><span class="ehD-pt-progress-text"></span></td>' +
      '<td class="ehD-pt-status"><span class="ehD-pt-status-text"></span><span class="ehD-pt-abort"></span></td>';
    return {
      current: tr,
      fileName: tr.getElementsByTagName('td')[0],
      status: tr.getElementsByTagName('td')[2],
      statusText: tr.getElementsByClassName('ehD-pt-status-text')[0],
      progress: tr.getElementsByTagName('progress')[0],
      progressText: tr.getElementsByTagName('span')[0],
      abort: tr.getElementsByClassName('ehD-pt-abort')[0],
    };
  }

  it('updates changed fields and skips writes for unchanged values', () => {
    const nodeList = createNodeList();
    const data = {
      name: '#3: 003.jpg',
      progress: 0.5,
      progressText: '12.34 KB/s',
      status: '下载中...',
      class: 'ehD-pt-warning',
    };
    updateProgress(nodeList, data);

    const textSpy = vi.spyOn(Node.prototype, 'textContent', 'set');
    const valueSpy = vi.spyOn(HTMLProgressElement.prototype, 'value', 'set');
    const classSpy = vi.spyOn(Element.prototype, 'className', 'set');

    updateProgress(nodeList, { ...data });
    expect(textSpy).not.toHaveBeenCalled();
    expect(valueSpy).not.toHaveBeenCalled();
    expect(classSpy).not.toHaveBeenCalled();

    updateProgress(nodeList, { ...data, progress: '0.50' });
    expect(valueSpy).not.toHaveBeenCalled();

    updateProgress(nodeList, { ...data, progress: '' });
    expect(valueSpy).toHaveBeenCalledTimes(1);
    expect(nodeList.progress.value).toBe(0);

    valueSpy.mockClear();
    updateProgress(nodeList, { ...data, progress: '' });
    expect(valueSpy).not.toHaveBeenCalled();

    updateProgress(nodeList, { status: '成功！' });
    expect(textSpy).toHaveBeenCalledTimes(1);
    expect(nodeList.statusText.textContent).toBe('成功！');
    expect(nodeList.fileName.textContent).toBe('#3: 003.jpg');
    expect(nodeList.progressText.textContent).toBe('12.34 KB/s');
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-warning');

    textSpy.mockClear();
    classSpy.mockClear();
    updateProgress(nodeList, { class: 'ehD-pt-succeed' });
    expect(classSpy).toHaveBeenCalledTimes(1);
    expect(textSpy).not.toHaveBeenCalled();
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-succeed');

    classSpy.mockClear();
    updateProgress(nodeList, { class: 'ehD-pt-succeed' });
    expect(classSpy).not.toHaveBeenCalled();
  });

  it('ignores NaN progress and null/undefined text values', () => {
    const nodeList = createNodeList();
    nodeList.progress.value = 0.25;
    nodeList.statusText.textContent = '下载中...';

    updateProgress(nodeList, { progress: NaN, status: undefined, name: null, progressText: null });

    expect(nodeList.progress.value).toBe(0.25);
    expect(nodeList.statusText.textContent).toBe('下载中...');
    expect(nodeList.fileName.textContent).toBe('');
    expect(nodeList.progressText.textContent).toBe('');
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

  it('skips status text writes when the rendered text is unchanged', () => {
    const { frames, updateTitle, updater } = createUpdater();
    updater.schedule();
    frames.shift()();

    const textSpy = vi.spyOn(Node.prototype, 'textContent', 'set');
    updater.schedule();
    frames.shift()();

    expect(textSpy).not.toHaveBeenCalled();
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
