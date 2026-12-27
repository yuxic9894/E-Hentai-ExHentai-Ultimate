import { describe, it, expect, vi } from 'vitest';
import { createDownloadHelpers, updateProgress } from '../src/core/download/helpers.js';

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

function createHelpers(overrides = {}) {
  const imageList = overrides.imageList || [
    { realIndex: 3, imageName: '003.jpg', imageURL: 'https://e-hentai.org/fullimg.php?gid=1' },
  ];
  const setting = overrides.setting || { 'retry-count': 3 };
  const retryCount = overrides.retryCount || [0];
  const dialog = overrides.dialog || document.createElement('div');
  const pauseButton = overrides.pauseButton || document.createElement('button');
  const helpers = createDownloadHelpers({
    getImageList: () => imageList,
    getSetting: () => setting,
    getRetryCount: () => retryCount,
    getDialog: () => dialog,
    getPauseButton: () => pauseButton,
  });
  return { helpers, imageList, setting, retryCount, dialog, pauseButton };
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
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-warning');
  });

  it('ignores NaN progress and leaves unspecified fields untouched', () => {
    const nodeList = createNodeList();
    nodeList.progress.value = 0.25;
    nodeList.statusText.textContent = '下载中...';
    updateProgress(nodeList, { progress: NaN, class: '' });
    expect(nodeList.progress.value).toBe(0.25);
    expect(nodeList.statusText.textContent).toBe('下载中...');
    expect(nodeList.current.className).toBe('ehD-pt-item');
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
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-warning');
  });

  it('markFailed defaults to the warning class', () => {
    const { helpers } = createHelpers();
    const nodeList = createNodeList();
    helpers.markFailed(nodeList, '失败！(MIME 错误)');
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-warning');
  });

  it('markSucceeded sets the image name, success status and full progress', () => {
    const { helpers } = createHelpers();
    const nodeList = createNodeList();

    helpers.markSucceeded(nodeList, 0);

    expect(nodeList.fileName.textContent).toBe('#3: 003.jpg');
    expect(nodeList.statusText.textContent).toBe('成功！');
    expect(nodeList.progress.value).toBe(1);
    expect(nodeList.progressText.textContent).toBe('100%');
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-succeed');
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
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-warning');
  });

  it('showPauseActions renders reset/continue/cancel buttons and wires callbacks', () => {
    const { helpers, dialog, pauseButton } = createHelpers();
    dialog.appendChild(pauseButton);
    const onContinue = vi.fn();
    const onCancel = vi.fn();

    const actions = helpers.showPauseActions({
      resetLink: 'https://e-hentai.org/home.php',
      onContinue,
      onCancel,
    });

    expect(dialog.contains(pauseButton)).toBe(false);
    expect(actions.resetButton).not.toBeNull();
    expect(actions.resetButton.getAttribute('href')).toBe('https://e-hentai.org/home.php');
    expect(actions.resetButton.getAttribute('target')).toBe('_blank');
    expect(actions.resetButton.querySelector('button').textContent).toBe('重置额度');
    expect(actions.continueButton.textContent).toBe('继续下载');
    expect(actions.cancelButton.textContent).toBe('取消下载');
    expect(dialog.contains(actions.resetButton)).toBe(true);
    expect(dialog.contains(actions.continueButton)).toBe(true);
    expect(dialog.contains(actions.cancelButton)).toBe(true);

    actions.continueButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.contains(actions.resetButton)).toBe(false);
    expect(dialog.contains(actions.continueButton)).toBe(false);
    expect(dialog.contains(actions.cancelButton)).toBe(false);
    expect(dialog.contains(pauseButton)).toBe(true);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('showPauseActions cancel removes actions without restoring the pause button', () => {
    const { helpers, dialog, pauseButton } = createHelpers();
    dialog.appendChild(pauseButton);
    const onContinue = vi.fn();
    const onCancel = vi.fn();

    const actions = helpers.showPauseActions({ onContinue, onCancel });
    expect(actions.resetButton).toBeNull();
    expect(dialog.querySelector('a')).toBeNull();

    actions.cancelButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.contains(actions.continueButton)).toBe(false);
    expect(dialog.contains(actions.cancelButton)).toBe(false);
    expect(dialog.contains(pauseButton)).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('showPauseActions works when the pause button is not in the dialog', () => {
    const { helpers, dialog } = createHelpers();
    const actions = helpers.showPauseActions({});
    expect(dialog.contains(actions.continueButton)).toBe(true);
    expect(dialog.contains(actions.cancelButton)).toBe(true);
  });
});
