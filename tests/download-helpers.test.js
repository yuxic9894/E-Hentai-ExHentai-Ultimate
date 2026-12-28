import { describe, it, expect, vi } from 'vitest';
import { createDownloadHelpers, updateProgress } from '../src/core/download/helpers.js';

function createNodeList() {
  const updates = [];
  return {
    current: { className: 'ehD-page-row' },
    fileName: { textContent: '' },
    status: { textContent: '' },
    statusText: { textContent: '' },
    progress: { value: 0 },
    progressText: { textContent: '' },
    abort: { textContent: '强制中止' },
    onUpdate: (data) => updates.push(data),
    updates,
  };
}

function createHelpers(overrides = {}) {
  const imageList = overrides.imageList || [
    { realIndex: 3, imageName: '003.jpg', imageURL: 'https://e-hentai.org/fullimg.php?gid=1' },
  ];
  const setting = overrides.setting || { 'retry-count': 3 };
  const retryCount = overrides.retryCount || [0];
  const setPauseActions = overrides.setPauseActions || vi.fn();
  const log = overrides.log || vi.fn();
  const helpers = createDownloadHelpers({
    getImageList: () => imageList,
    getSetting: () => setting,
    getRetryCount: () => retryCount,
    setPauseActions,
    log,
  });
  return { helpers, imageList, setting, retryCount, setPauseActions, log };
}

describe('updateProgress', () => {
  it('updates all provided fields and prefixes the class', () => {
    const nodeList = createNodeList();
    updateProgress(nodeList, {
      name: '#3: 003.jpg',
      progress: 0.5,
      progressText: '12.34 KB/s',
      status: '下载中...',
      class: 'ehD-pt-warning',
    });
    expect(nodeList.fileName.textContent).toBe('#3: 003.jpg');
    expect(nodeList.progress.value).toBe(0.5);
    expect(nodeList.progressText.textContent).toBe('12.34 KB/s');
    expect(nodeList.statusText.textContent).toBe('下载中...');
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-warning');
    expect(nodeList.updates.length).toBe(1);
  });

  it('ignores NaN progress and leaves unspecified fields untouched', () => {
    const nodeList = createNodeList();
    nodeList.progress.value = 0.25;
    nodeList.statusText.textContent = '下载中...';
    updateProgress(nodeList, { progress: NaN, class: '' });
    expect(nodeList.progress.value).toBe(0.25);
    expect(nodeList.statusText.textContent).toBe('下载中...');
    expect(nodeList.current.className).toBe('ehD-page-row');
  });
});

describe('download helpers', () => {
  it('markFailed sets failure status, resets progress and applies the class', () => {
    const { helpers } = createHelpers();
    const nodeList = createNodeList();
    nodeList.progress.value = 0.5;
    nodeList.progressText.textContent = '10 KB/s';

    helpers.markFailed(nodeList, '失败！(空响应)', 'ehD-pt-warning');

    expect(nodeList.statusText.textContent).toBe('失败！(空响应)');
    expect(nodeList.progress.value).toBe(0);
    expect(nodeList.progressText.textContent).toBe('');
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-warning');
    expect(nodeList.updates[0]).toMatchObject({ state: 'failed', error: '失败！(空响应)' });
  });

  it('markFailed defaults to the warning class', () => {
    const { helpers } = createHelpers();
    const nodeList = createNodeList();
    helpers.markFailed(nodeList, '失败！(MIME 错误)');
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-warning');
  });

  it('logs page failures, successes and retries with the real page index', () => {
    const { helpers, log } = createHelpers();
    const nodeList = createNodeList();
    nodeList.index = 0;
    helpers.markFailed(nodeList, '失败！(网络错误)', 'ehD-pt-warning');
    expect(log).toHaveBeenLastCalledWith('log.page.failed', { page: 3, reason: '失败！(网络错误)' }, 'error');
    helpers.markSucceeded(nodeList, 0);
    expect(log).toHaveBeenLastCalledWith('log.page.done', { page: 3, name: '003.jpg' }, 'success');
    helpers.markSucceeded(nodeList, 0);
    expect(log.mock.calls.filter((call) => call[0] === 'log.page.done').length).toBe(1);
    helpers.retryPageFetch(nodeList, 0);
    expect(log).toHaveBeenLastCalledWith('log.page.retry', { page: 3, current: 1, max: 3 }, 'warn');
  });

  it('markSucceeded sets the image name, success status and full progress', () => {
    const { helpers } = createHelpers();
    const nodeList = createNodeList();

    helpers.markSucceeded(nodeList, 0);

    expect(nodeList.fileName.textContent).toBe('#3: 003.jpg');
    expect(nodeList.statusText.textContent).toBe('成功！');
    expect(nodeList.progress.value).toBe(1);
    expect(nodeList.progressText.textContent).toBe('100%');
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-succeed');
    expect(nodeList.updates[0]).toMatchObject({ state: 'done' });
  });

  it('logImage writes the tag and response details lines', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { helpers } = createHelpers();
    const res = {
      readyState: 4,
      status: 200,
      statusText: 'OK',
      finalUrl: 'https://final.example/003.jpg',
      responseHeaders: 'content-type: image/jpeg',
    };

    helpers.logImage(0, 'Empty Response', res, 'https://request.example/003.jpg');

    expect(logSpy).toHaveBeenCalledTimes(2);
    expect(logSpy.mock.calls[0]).toEqual(['[EHD] #1: Empty Response']);
    expect(logSpy.mock.calls[1]).toEqual([
      '[EHD] #1: RealIndex >',
      3,
      ' | ReadyState >',
      4,
      ' | Status >',
      200,
      ' | StatusText >',
      'OK\nRequest URL >',
      'https://request.example/003.jpg',
      '\nFinal URL >',
      'https://final.example/003.jpg',
      '\nResposeHeaders >content-type: image/jpeg',
    ]);
  });

  it('updateFinalURL stores the final URL for original image links', () => {
    const { helpers, imageList } = createHelpers();
    helpers.updateFinalURL(0, { finalUrl: 'https://cdn.example/003.jpg' });
    expect(imageList[0].imageFinalURL).toBe('https://cdn.example/003.jpg');

    imageList[0].imageURL = 'https://e-hentai.org/fullimg/123/abc';
    helpers.updateFinalURL(0, { finalUrl: 'https://cdn.example/004.jpg' });
    expect(imageList[0].imageFinalURL).toBe('https://cdn.example/004.jpg');
  });

  it('updateFinalURL ignores non-original links and unchanged URLs', () => {
    const { helpers, imageList } = createHelpers({
      imageList: [{ realIndex: 1, imageName: '001.jpg', imageURL: 'https://hath.network/h/abc/001.jpg' }],
    });
    helpers.updateFinalURL(0, { finalUrl: 'https://cdn.example/001.jpg' });
    expect(imageList[0].imageFinalURL).toBeUndefined();

    imageList[0].imageURL = 'https://e-hentai.org/fullimg.php?gid=1';
    helpers.updateFinalURL(0, { finalUrl: 'https://e-hentai.org/fullimg.php?gid=1' });
    expect(imageList[0].imageFinalURL).toBeUndefined();
  });

  it('retryPageFetch increments retryCount and updates the retrying status', () => {
    const { helpers, retryCount } = createHelpers({ retryCount: [0] });
    const nodeList = createNodeList();

    helpers.retryPageFetch(nodeList, 0);

    expect(retryCount[0]).toBe(1);
    expect(nodeList.statusText.textContent).toBe('重试中 (1/3)...');
    expect(nodeList.progressText.textContent).toBe('');
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-warning');
    expect(nodeList.updates[0]).toMatchObject({ state: 'retrying', retry: 1 });
  });

  it('showPauseActions stores the actions for the panel', () => {
    const { helpers, setPauseActions } = createHelpers();
    const onContinue = vi.fn();
    const onCancel = vi.fn();
    helpers.showPauseActions({
      resetLink: 'https://e-hentai.org/home.php',
      message: 'quota',
      onContinue,
      onCancel,
    });
    expect(setPauseActions).toHaveBeenCalledTimes(1);
    const actions = setPauseActions.mock.calls[0][0];
    expect(actions.resetLink).toBe('https://e-hentai.org/home.php');
    expect(actions.message).toBe('quota');
    expect(actions.onContinue).toBe(onContinue);
    expect(actions.onCancel).toBe(onCancel);
  });

  it('showPauseActions fills defaults when options are omitted', () => {
    const { helpers, setPauseActions } = createHelpers();
    helpers.showPauseActions({});
    const actions = setPauseActions.mock.calls[0][0];
    expect(actions.resetLink).toBe('');
    expect(typeof actions.onContinue).toBe('function');
    expect(typeof actions.onCancel).toBe('function');
  });
});
