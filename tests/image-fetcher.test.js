import { describe, it, expect, vi } from 'vitest';
import { createImageResponseHandlers } from '../src/core/download/image-fetcher.js';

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

function createHarness(overrides = {}) {
  const imageList = overrides.imageList || [
    {
      realIndex: 1,
      imageName: '001.jpg',
      imageURL: 'https://e-hentai.org/fullimg.php?gid=1',
      pageURL: 'https://e-hentai.org/s/abcdef0123/1-1',
    },
  ];
  const setting = overrides.setting || {
    checksum: false,
    'auto-download-cancel': true,
    'force-resized': false,
  };
  const state = {
    isPausing: false,
    isDownloading: true,
    failedCount: 0,
    fetchCount: 1,
  };
  const deps = {
    getImageList: () => imageList,
    getSetting: () => setting,
    getIsPausing: () => state.isPausing,
    setIsPausing: vi.fn((value) => {
      state.isPausing = value;
    }),
    setIsDownloading: vi.fn((value) => {
      state.isDownloading = value;
    }),
    incrementFailedCount: vi.fn(() => {
      state.failedCount++;
    }),
    decrementFetchCount: vi.fn(() => {
      state.fetchCount--;
    }),
    getEmptyAudio: vi.fn(() => overrides.emptyAudio || null),
    logImage: vi.fn(),
    markFailed: vi.fn(),
    markSucceeded: vi.fn(),
    updateProgress: vi.fn(),
    releaseResponse: vi.fn(),
    failedFetching: vi.fn(),
    storeRes: vi.fn(),
    getPageData: vi.fn(),
    saveDownloaded: vi.fn(),
    insertCloseButton: vi.fn(),
    abortAllRequests: vi.fn(),
    loadImageLimits: vi.fn(),
    updateTotalStatus: vi.fn(),
    pushDialog: vi.fn(),
    initProgressTable: vi.fn(),
    checkFailed: vi.fn(),
    showPauseActions: vi.fn(),
    confirm: vi.fn(() => false),
    alert: vi.fn(),
    openWindow: vi.fn(),
    getSafeName: vi.fn((name) => name),
    getSha1Checksum: vi.fn(async () => 'abcdef0123456789abcdef0123456789abcdef01'),
    hasCrypto: vi.fn(() => true),
    ...(overrides.deps || {}),
  };
  const handlers = createImageResponseHandlers(deps);
  return { handlers, deps, imageList, setting, state, nodeList: createNodeList() };
}

function createResponse(overrides = {}) {
  return {
    status: 200,
    readyState: 4,
    statusText: 'OK',
    finalUrl: 'https://abc.hath.network/h/abcdef0123456789abcdef0123456789abcdef01-107516-1017-1430-wbp/keystamp=1;fileindex=1;xres=org/001.jpg',
    responseHeaders: 'content-type: image/jpeg',
    response: new ArrayBuffer(100),
    ...overrides,
  };
}

function createContext(harness, res, overrides = {}) {
  return {
    index: 0,
    nodeList: harness.nodeList,
    res,
    requestURL: 'https://request.example/001.jpg',
    response: res.response,
    responseText: undefined,
    mime: ['image', 'jpeg'],
    ...overrides,
  };
}

describe('image response handlers', () => {
  it('handles empty responses', () => {
    const harness = createHarness();
    const res = createResponse({ response: null });
    harness.handlers.handle({ kind: 'empty' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'Empty Response (See: https://github.com/ccloli/E-Hentai-Downloader/issues/16 )',
      res,
      'https://request.example/001.jpg'
    );
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(空响应)', 'ehD-pt-warning');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList);
  });

  it('handles 403 access denied responses with a forced failure', () => {
    const harness = createHarness();
    const res = createResponse({ status: 403 });
    harness.handlers.handle({ kind: 'forbidden', reason: 'access-denied' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, '403 Access Denied', res, 'https://request.example/001.jpg');
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(错误 403)', 'ehD-pt-warning');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList, true);
  });

  it('handles 403 error responses with a forced failure', () => {
    const harness = createHarness();
    const res = createResponse({ status: 403 });
    harness.handlers.handle({ kind: 'forbidden', reason: 'error-403' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'An error has occurred. (403)',
      res,
      'https://request.example/001.jpg'
    );
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(错误 403)', 'ehD-pt-warning');
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList, true);
  });

  it('handles quota responses, pauses, and wires continue/cancel actions', () => {
    const emptyAudio = { pause: vi.fn() };
    const harness = createHarness({ emptyAudio });
    const res = createResponse({ response: new ArrayBuffer(142) });
    harness.handlers.handle({ kind: 'quota' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'Exceed Image Viewing Limits / 509 Bandwidth Exceeded',
      res,
      'https://request.example/001.jpg'
    );
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(额度/GP 不足)', 'ehD-pt-failed');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.state.failedCount).toBe(1);
    expect(harness.state.fetchCount).toBe(0);
    expect(harness.deps.updateTotalStatus).toHaveBeenCalledTimes(2);
    expect(harness.deps.pushDialog).toHaveBeenCalledWith('已超出图片浏览额度，或需要 GP 才能下载。\n');
    expect(harness.state.isPausing).toBe(true);
    expect(emptyAudio.pause).toHaveBeenCalledTimes(1);
    expect(harness.deps.confirm).toHaveBeenCalledWith(expect.stringContaining('暂时达到了可浏览图片数量上限'));
    expect(harness.deps.openWindow).not.toHaveBeenCalled();
    expect(harness.deps.showPauseActions).toHaveBeenCalledTimes(1);

    const actions = harness.deps.showPauseActions.mock.calls[0][0];
    expect(actions.resetLink).toBe('https://e-hentai.org/home.php');
    actions.onContinue();
    expect(harness.state.isPausing).toBe(false);
    expect(harness.deps.initProgressTable).toHaveBeenCalledTimes(1);
    expect(harness.deps.checkFailed).toHaveBeenCalledTimes(1);

    harness.state.isPausing = true;
    actions.onCancel();
    expect(harness.state.isPausing).toBe(false);
    expect(harness.state.isDownloading).toBe(false);
    expect(harness.deps.abortAllRequests).toHaveBeenCalledTimes(1);
    expect(harness.deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(harness.deps.insertCloseButton).not.toHaveBeenCalled();
    expect(harness.deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('opens the home page when quota confirm is accepted', () => {
    const harness = createHarness({ deps: { confirm: vi.fn(() => true) } });
    const res = createResponse({ response: new ArrayBuffer(142) });
    harness.handlers.handle({ kind: 'quota' }, createContext(harness, res));

    expect(harness.deps.openWindow).toHaveBeenCalledWith('https://e-hentai.org/home.php');
  });

  it('quota cancel falls back to the close button when auto save is disabled', () => {
    const harness = createHarness({
      setting: { checksum: false, 'auto-download-cancel': false, 'force-resized': false },
    });
    const res = createResponse({ response: new ArrayBuffer(142) });
    harness.handlers.handle({ kind: 'quota' }, createContext(harness, res));

    const actions = harness.deps.showPauseActions.mock.calls[0][0];
    actions.onCancel();
    expect(harness.deps.confirm).toHaveBeenCalledWith('已超出图片浏览额度。是否保存已下载的图片？');
    expect(harness.deps.saveDownloaded).not.toHaveBeenCalled();
    expect(harness.deps.insertCloseButton).toHaveBeenCalledTimes(1);
  });

  it('quota responses do not show actions when already pausing', () => {
    const harness = createHarness();
    harness.state.isPausing = true;
    const res = createResponse({ response: new ArrayBuffer(142) });
    harness.handlers.handle({ kind: 'quota' }, createContext(harness, res));

    expect(harness.state.failedCount).toBe(1);
    expect(harness.state.fetchCount).toBe(0);
    expect(harness.deps.pushDialog).not.toHaveBeenCalled();
    expect(harness.deps.showPauseActions).not.toHaveBeenCalled();
  });

  it('handles IP ban responses with expiry alert and pause actions', () => {
    const harness = createHarness({
      setting: { checksum: false, 'auto-download-cancel': false, 'force-resized': false },
    });
    const res = createResponse({ response: new ArrayBuffer(100) });
    harness.handlers.handle(
      { kind: 'ip-banned', expires: ['The ban expires in 3 hours and 15 minutes'] },
      createContext(harness, res)
    );

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'IP address banned', res, 'https://request.example/001.jpg');
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(IP 被封)', 'ehD-pt-failed');
    expect(harness.state.failedCount).toBe(1);
    expect(harness.state.fetchCount).toBe(0);
    expect(harness.state.isPausing).toBe(true);
    expect(harness.deps.alert).toHaveBeenCalledTimes(1);
    expect(harness.deps.alert.mock.calls[0][0]).toContain('你的 IP 已被暂时封禁。');
    expect(harness.deps.alert.mock.calls[0][0]).toContain('\nThe ban expires in 3 hours and 15 minutes');
    expect(harness.deps.showPauseActions).toHaveBeenCalledTimes(1);

    const actions = harness.deps.showPauseActions.mock.calls[0][0];
    expect(actions.resetLink).toBeUndefined();
    actions.onCancel();
    expect(harness.deps.confirm).toHaveBeenCalledWith('是否保存已下载的图片？');
    expect(harness.deps.insertCloseButton).toHaveBeenCalledTimes(1);
    expect(harness.deps.saveDownloaded).not.toHaveBeenCalled();
    expect(harness.deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('IP ban alert omits the expiry line when no expiry matched', () => {
    const harness = createHarness();
    const res = createResponse({ response: new ArrayBuffer(100) });
    harness.handlers.handle({ kind: 'ip-banned', expires: null }, createContext(harness, res));

    expect(harness.deps.alert.mock.calls[0][0].endsWith('\n\n')).toBe(true);
  });

  it('handles suspended accounts by switching to resized images when confirmed', () => {
    const harness = createHarness({ deps: { confirm: vi.fn(() => true) } });
    const res = createResponse({ response: new ArrayBuffer(100) });
    harness.handlers.handle({ kind: 'suspended' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'Account Suspended', res, 'https://request.example/001.jpg');
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(账号已停用)', 'ehD-pt-failed');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.setting['force-resized']).toBe(true);
    expect(harness.deps.getPageData).toHaveBeenCalledWith(0);
    expect(harness.deps.abortAllRequests).not.toHaveBeenCalled();
    expect(harness.state.isDownloading).toBe(true);
  });

  it('handles suspended accounts by stopping and saving when declined', () => {
    const harness = createHarness({ deps: { confirm: vi.fn(() => false) } });
    const res = createResponse({ response: new ArrayBuffer(100) });
    harness.handlers.handle({ kind: 'suspended' }, createContext(harness, res));

    expect(harness.deps.getPageData).not.toHaveBeenCalled();
    expect(harness.state.isDownloading).toBe(false);
    expect(harness.deps.abortAllRequests).toHaveBeenCalledTimes(1);
    expect(harness.deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(harness.deps.insertCloseButton).not.toHaveBeenCalled();
    expect(harness.deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('handles suspended accounts with force-resized already enabled', () => {
    const harness = createHarness({
      setting: { checksum: false, 'auto-download-cancel': true, 'force-resized': true },
    });
    const res = createResponse({ response: new ArrayBuffer(100) });
    harness.handlers.handle({ kind: 'suspended' }, createContext(harness, res));

    expect(harness.deps.confirm).not.toHaveBeenCalled();
    expect(harness.deps.getPageData).toHaveBeenCalledWith(0);
  });

  it('handles bad status responses', () => {
    const harness = createHarness({
      deps: {
        releaseResponse: vi.fn((res) => {
          for (const key in res) delete res[key];
        }),
      },
    });
    const res404 = createResponse({ status: 404 });
    harness.handlers.handle({ kind: 'bad-status', status: 404 }, createContext(harness, res404));

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'Wrong Response Status (404)',
      res404,
      'https://request.example/001.jpg'
    );
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(状态 404)', 'ehD-pt-warning');
    // releaseResponse clears res.status before the 404 check, matching the pre-refactor behavior.
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList, false);

    harness.deps.failedFetching.mockClear();
    const res500 = createResponse({ status: 500 });
    harness.handlers.handle({ kind: 'bad-status', status: 500 }, createContext(harness, res500));
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(状态 500)', 'ehD-pt-warning');
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList, false);
  });

  it('handles bad MIME responses', () => {
    const harness = createHarness();
    const res = createResponse({ responseHeaders: 'content-type: application/octet-stream' });
    harness.handlers.handle({ kind: 'bad-mime' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'Wrong Content-Type', res, 'https://request.example/001.jpg');
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(MIME 错误)', 'ehD-pt-warning');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList);
  });

  it('parses the file name from response headers and stores the response', () => {
    const harness = createHarness();
    const res = createResponse({ responseHeaders: 'content-type: image/png\r\ncontent-disposition: filename="004.png"' });
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.getSafeName).toHaveBeenCalledWith('004.png');
    expect(harness.imageList[0].imageName).toBe('004.png');
    expect(harness.imageList[0]._imageName).toBe('004.png');
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
  });

  it('parses the file name from the final URL when headers have no filename', () => {
    const harness = createHarness();
    const res = createResponse({
      responseHeaders: 'content-type: image/webp',
      finalUrl: 'https://abc.hath.network/h/abc/keystamp=1;fileindex=1;xres=org/005.webp',
    });
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.getSafeName).toHaveBeenCalledWith('005.webp');
    expect(harness.imageList[0].imageName).toBe('005.webp');
  });

  it('keeps the existing file name for fullimg.php URLs', () => {
    const harness = createHarness();
    const res = createResponse({
      responseHeaders: 'content-type: image/jpeg',
      finalUrl: 'https://e-hentai.org/fullimg.php?gid=1&page=1',
    });
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.getSafeName).not.toHaveBeenCalled();
    expect(harness.imageList[0].imageName).toBe('001.jpg');
    expect(harness.imageList[0]._imageName).toBe('001.jpg');
  });

  it('logs and keeps the existing name when filename parsing throws', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const harness = createHarness();
    const res = createResponse({
      responseHeaders: {
        toString() {
          throw new Error('bad headers');
        },
      },
    });
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'Parse file name failed',
      res,
      'https://request.example/001.jpg'
    );
    expect(harness.imageList[0].imageName).toBe('001.jpg');
    expect(harness.imageList[0]._imageName).toBe('001.jpg');
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('skips checksum verification when disabled', () => {
    const harness = createHarness();
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.updateProgress).not.toHaveBeenCalled();
    expect(harness.deps.getSha1Checksum).not.toHaveBeenCalled();
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
  });

  it('verifies the checksum and stores the response when it matches', async () => {
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
    });
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.updateProgress).toHaveBeenCalledWith(harness.nodeList, {
      name: '#1: 001.jpg',
      status: '校验中...',
      progress: '1',
      progressText: '100%',
    });
    expect(harness.deps.getSha1Checksum).toHaveBeenCalledWith(res.response);

    await Promise.resolve();
    await Promise.resolve();

    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).not.toHaveBeenCalled();
  });

  it('uses the page URL sha1 segment when the image URL has no sha1', async () => {
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
      deps: { getSha1Checksum: vi.fn(async () => 'abcdef0123ffffffffffffffffffffffffffffffff') },
    });
    const res = createResponse({ finalUrl: 'https://e-hentai.org/fullimg.php?gid=1&page=1' });
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.getSha1Checksum).toHaveBeenCalledWith(res.response);
    await Promise.resolve();
    await Promise.resolve();
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
  });

  it('fails the image when the checksum mismatches', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
      deps: { getSha1Checksum: vi.fn(async () => 'ffffffffffffffffffffffffffffffffffffffff') },
    });
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    await Promise.resolve();
    await Promise.resolve();

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'Checksum mismatch', res, 'https://request.example/001.jpg');
    expect(harness.deps.markFailed).toHaveBeenCalledWith(
      harness.nodeList,
      '失败！(校验不匹配)',
      'ehD-pt-warning'
    );
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList);
    expect(harness.deps.markSucceeded).not.toHaveBeenCalled();
    expect(harness.deps.storeRes).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(
      '[EHD] #1: Expected Checksum >',
      'abcdef0123456789abcdef0123456789abcdef01',
      ' | Actual Checksum >',
      'ffffffffffffffffffffffffffffffffffffffff'
    );
  });

  it('fails the image when checksum verification rejects', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
      deps: { getSha1Checksum: vi.fn(() => Promise.reject(new Error('digest failed'))) },
    });
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'Checksum failed', res, 'https://request.example/001.jpg');
    expect(errorSpy).toHaveBeenCalled();
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(校验出错)', 'ehD-pt-failed');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList);
    expect(harness.deps.markSucceeded).not.toHaveBeenCalled();
  });

  it('still succeeds when the browser cannot compute a checksum', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
      deps: { getSha1Checksum: vi.fn(async () => null) },
    });
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    await Promise.resolve();
    await Promise.resolve();

    expect(harness.deps.logImage).toHaveBeenCalledWith(0, 'Checksum is empty', res, 'https://request.example/001.jpg');
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
    expect(logSpy).toHaveBeenCalledWith(
      '[EHD] #1: Expected Checksum >',
      'abcdef0123456789abcdef0123456789abcdef01',
      ' | Actual Checksum >',
      null
    );
  });

  it('skips checksum verification when crypto is unavailable', () => {
    const harness = createHarness({
      setting: { checksum: true, 'auto-download-cancel': true, 'force-resized': false },
      deps: { hasCrypto: vi.fn(() => false) },
    });
    const res = createResponse();
    harness.handlers.handle({ kind: 'ok' }, createContext(harness, res));

    expect(harness.deps.getSha1Checksum).not.toHaveBeenCalled();
    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
  });

  it('handles unknown errors', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const harness = createHarness();
    const res = createResponse();
    const error = new Error('boom');
    harness.handlers.handleUnknownError(createContext(harness, res), error);

    expect(harness.deps.logImage).toHaveBeenCalledWith(
      0,
      'Unknown Error (Please send feedback)',
      res,
      'https://request.example/001.jpg'
    );
    expect(errorSpy).toHaveBeenCalledWith(error);
    expect(harness.deps.markFailed).toHaveBeenCalledWith(harness.nodeList, '失败！(未知错误)', 'ehD-pt-failed');
    expect(harness.deps.releaseResponse).toHaveBeenCalledWith(res);
    expect(harness.deps.failedFetching).toHaveBeenCalledWith(0, harness.nodeList);
  });

  it('dispatches unknown kinds through the ok handler', () => {
    const harness = createHarness();
    const res = createResponse();
    harness.handlers.handle({ kind: 'something-new' }, createContext(harness, res));

    expect(harness.deps.markSucceeded).toHaveBeenCalledWith(harness.nodeList, 0);
    expect(harness.deps.storeRes).toHaveBeenCalledWith(res.response, 0);
  });
});
