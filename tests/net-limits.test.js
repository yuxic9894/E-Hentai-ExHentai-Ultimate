import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { LIMITS_MAX_RETRIES, RESOLUTION_MAX_RETRIES } from '../src/core/constants.js';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');
const uconfigHtml = readFileSync(resolve(process.cwd(), 'tests/fixtures/uconfig.html'), 'utf8');
const homeLimitsHtml = readFileSync(resolve(process.cwd(), 'tests/fixtures/home-limits.html'), 'utf8');

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 40 of 120 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
<div id="comment_0">A comment<br>with a break</div>
<div id="gd5"><a onclick="gallerytorrents.php">Torrents: 0</a></div>
</body></html>`;

function wait(ms = 20) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function waitFor(predicate, timeout = 2000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return true;
    await wait(5);
  }
  return false;
}

function limitsRaw(env) {
  return env.w.localStorage.getItem('ehd-image-limits-e-hentai.org');
}

function exLimitsRaw(env) {
  return env.w.localStorage.getItem('ehd-image-limits-exhentai.org');
}

function createEnv(options = {}) {
  const dom = new JSDOM(options.html || galleryHtml, {
    url: options.url || 'https://e-hentai.org/g/12345/abcdef0123/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      Object.defineProperty(window.navigator, 'language', { value: 'zh-CN', configurable: true });
      Object.defineProperty(window.navigator, 'languages', { value: ['zh-CN'], configurable: true });
    },
  });
  const w = dom.window;
  const logs = { log: [], warn: [], error: [], info: [] };
  w.console.log = (...args) => logs.log.push(args.map(String).join(' '));
  w.console.warn = (...args) => logs.warn.push(args.map(String).join(' '));
  w.console.error = (...args) => logs.error.push(args.map(String).join(' '));
  w.console.info = (...args) => logs.info.push(args.map(String).join(' '));
  w.alert = vi.fn();
  w.confirm = vi.fn(() => true);
  w.open = vi.fn(() => ({ focus() {} }));
  w.TextDecoder = globalThis.TextDecoder;

  const settings = {
    'hide-estimated-cost': true,
    'never-warn-peak-hours': true,
    'never-warn-limits': true,
    ...(options.settings || {}),
  };
  const settingsJson = JSON.stringify(settings);
  Object.keys(options.storage || {}).forEach((key) => {
    w.localStorage.setItem(key, options.storage[key]);
  });

  const gmRequests = [];
  const gmAborts = [];
  const gmXmlHttpRequest = vi.fn((details) => {
    gmRequests.push(details);
    const abort = vi.fn();
    gmAborts.push(abort);
    if (typeof options.onGmRequest === 'function') {
      options.onGmRequest(details, abort);
    } else if (options.autoLimits !== false && /\/home\.php$/.test(details.url)) {
      setTimeout(() => {
        if (typeof details.onload === 'function') {
          details.onload({ status: 200, responseText: homeLimitsHtml });
        }
      }, 0);
    }
    return { abort };
  });

  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.14' } };
  w.GM_getValue = vi.fn(() => settingsJson);
  w.GM_setValue = vi.fn();
  w.GM_xmlhttpRequest = gmXmlHttpRequest;

  const xhrInstances = [];
  class FakeXHR {
    constructor() {
      this.status = 0;
      this.responseText = '';
      this.responseURL = '';
      this.timeout = 0;
      this.onload = null;
      this.onerror = null;
      this.ontimeout = null;
      this.onabort = null;
      this.method = null;
      this.url = null;
      this.aborted = false;
      xhrInstances.push(this);
    }
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader() {}
    send() {
      if (typeof options.onXhrSend === 'function') options.onXhrSend(this);
    }
    abort() {
      this.aborted = true;
      if (typeof this.onabort === 'function') this.onabort();
    }
    respond(status, responseText) {
      this.status = status;
      this.responseText = responseText;
      if (typeof this.onload === 'function') this.onload();
    }
    fail() {
      if (typeof this.onerror === 'function') this.onerror();
    }
    timeoutOut() {
      if (typeof this.ontimeout === 'function') this.ontimeout();
    }
  }
  w.XMLHttpRequest = FakeXHR;

  const intervals = [];
  w.setInterval = vi.fn((fn, ms) => {
    intervals.push({ fn, ms });
    return intervals.length;
  });
  w.clearInterval = vi.fn();

  w.eval(script);
  return { dom, w, logs, gmRequests, gmAborts, xhrInstances, intervals, settingsJson };
}

function openSettingsAndSave(w) {
  const shadow = w.document.getElementById('ehd-root').shadowRoot;
  const settingsTab = shadow.querySelector('[data-action="tab"][data-tab="settings"]');
  if (!settingsTab) throw new Error('settings tab not found');
  settingsTab.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  shadow.querySelector('[data-action="settings-tab"][data-subtab="viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const option = shadow.querySelector('[data-action="set-viewer-image"][data-value="full"]');
  if (!option) throw new Error('viewer image option not found');
  option.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

describe('resolution setting cache and error handling', () => {
  it('does not request /uconfig.php when cached resolution is fresh', async () => {
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: Date.now(), resolution: 2, mpvAvailable: false }),
      },
      settings: { 'hide-image-limits': false },
    });
    try {
      await wait(30);
      expect(env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php').length).toBe(0);
      expect(env.gmRequests.some((request) => /\/home\.php$/.test(request.url))).toBe(true);
    } finally {
      env.dom.window.close();
    }
  });

  it('requests /uconfig.php when cached resolution is stale and stores the result', async () => {
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: 0, resolution: 0, mpvAvailable: false }),
      },
      settings: { 'hide-image-limits': false },
    });
    try {
      await wait(20);
      const requests = env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php');
      expect(requests.length).toBe(1);
      requests[0].respond(200, uconfigHtml);
      await wait(20);
      const saved = JSON.parse(env.w.localStorage.getItem('ehd-resolution'));
      expect(saved).toMatchObject({
        withoutHentaiAtHome: 1,
        resolution: 2,
        originalImages: 1,
        mpvAvailable: true,
      });
      expect(saved.timestamp).toBeGreaterThan(0);
    } finally {
      env.dom.window.close();
    }
  });

  it('saves settings from the panel without re-requesting /uconfig.php', async () => {
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: Date.now(), resolution: 2, mpvAvailable: false }),
      },
      settings: { 'hide-image-limits': false },
    });
    try {
      await wait(20);
      expect(env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php').length).toBe(0);
      openSettingsAndSave(env.w);
      await wait(20);
      expect(env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php').length).toBe(0);
      expect(env.w.GM_setValue).toHaveBeenCalledWith('ehD-setting', expect.any(String));
    } finally {
      env.dom.window.close();
    }
  });

  it('does not start overlapping resolution requests', async () => {
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: 0 }),
      },
      settings: { 'hide-image-limits': false },
    });
    try {
      await wait(20);
      expect(env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php').length).toBe(1);
      openSettingsAndSave(env.w);
      await wait(20);
      expect(env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php').length).toBe(1);
      env.xhrInstances.find((xhr) => xhr.url === '/uconfig.php').respond(200, uconfigHtml);
      await wait(10);
    } finally {
      env.dom.window.close();
    }
  });

  it('logs resolution errors, caps retries, and avoids unhandled rejections', async () => {
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: 0 }),
      },
      settings: { 'hide-image-limits': false },
      onXhrSend: (xhr) => {
        if (xhr.url === '/uconfig.php') setTimeout(() => xhr.fail(), 0);
      },
    });
    try {
      await waitFor(() => env.logs.warn.filter((line) => line.includes('Failed to load resolution setting')).length >= 1 + RESOLUTION_MAX_RETRIES);
      const requests = env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php');
      expect(requests.length).toBe(1 + RESOLUTION_MAX_RETRIES);
      expect(
        env.logs.warn.filter((line) => line.includes('Failed to load resolution setting')).length
      ).toBe(1 + RESOLUTION_MAX_RETRIES);
      await wait(20);
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
      env.dom.window.close();
    }
  });

  it('logs resolution timeouts and caps retries', async () => {
    const env = createEnv({
      storage: {
        'ehd-resolution': JSON.stringify({ timestamp: 0 }),
      },
      settings: { 'hide-image-limits': false },
      onXhrSend: (xhr) => {
        if (xhr.url === '/uconfig.php') setTimeout(() => xhr.timeoutOut(), 0);
      },
    });
    try {
      await waitFor(() => env.logs.warn.filter((line) => line.includes('Failed to load resolution setting')).length >= 1 + RESOLUTION_MAX_RETRIES);
      const requests = env.xhrInstances.filter((xhr) => xhr.url === '/uconfig.php');
      expect(requests.length).toBe(1 + RESOLUTION_MAX_RETRIES);
      expect(
        env.logs.warn.filter((line) => line.includes('Failed to load resolution setting')).length
      ).toBe(1 + RESOLUTION_MAX_RETRIES);
    } finally {
      env.dom.window.close();
    }
  });
});

describe('image limits request guard and error handling', () => {
  it('prevents overlapping loadImageLimits requests and allows a later request', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
    });
    try {
      await wait(20);
      const homeRequests = () => env.gmRequests.filter((request) => /\/home\.php$/.test(request.url));
      expect(homeRequests().length).toBe(1);
      expect(env.intervals.length).toBe(1);

      env.intervals[0].fn();
      await wait(10);
      expect(homeRequests().length).toBe(1);

      homeRequests()[0].onload({ status: 200, responseText: '' });
      await wait(10);
      env.intervals[0].fn();
      await wait(10);
      expect(homeRequests().length).toBe(2);

      homeRequests()[1].onload({ status: 200, responseText: '' });
      await wait(10);
    } finally {
      env.dom.window.close();
    }
  });

  it('stores parsed image limits and updates donator cache', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null);
      const saved = JSON.parse(limitsRaw(env));
      expect(saved).toMatchObject({ cur: 1234, total: 5000, donatorPower: 12.5 });
      expect(saved.timestamp).toBeGreaterThan(0);
    } finally {
      env.dom.window.close();
    }
  });

  it('stores IP ban expiry from home.php and shows remaining time in the account strip', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onload({
            status: 200,
            responseText: '<p>Your IP address has been temporarily banned. The ban expires in 59 minutes and 59 seconds.</p>',
          }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null);
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.ipBanned).toBe(true);
      expect(saved.ipBanExpiresIn).toBe(3599);
      expect(saved.ipBanExpiresAt - saved.timestamp).toBe(3599000);
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      expect(shadow.querySelector('.ehD-account-ip').textContent).toContain('受限 · 剩余 59 分钟');
      expect(shadow.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
    } finally {
      env.dom.window.close();
    }
  });

  it('stores IP-based limits mode and unrestricted state and shows them in the account strip', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onload({
            status: 200,
            responseText: '<div class="homebox"><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. No restrictions are currently in effect.</p></div>',
          }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null);
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.mode).toBe('ip');
      expect(saved.restricted).toBe(false);
      expect(saved.cur).toBeUndefined();
      expect(saved.total).toBeUndefined();
      expect(saved.timestamp).toBeGreaterThan(0);
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('图片配额');
      expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
      expect(strip.textContent).toContain('IP 状态');
      expect(strip.textContent).toContain('正常');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.querySelector('.ehD-account-updated').textContent).not.toContain('未更新');
      expect(strip.querySelector('.ehD-account-updated').textContent).toMatch(/\d{2}:\d{2}/);
    } finally {
      env.dom.window.close();
    }
  });

  it('stores IP-based restricted state and shows 1280x restriction in the account strip', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onload({
            status: 200,
            responseText: '<div class="homebox"><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. Due to a high request rate, your IP is currently restricted to lower-resolution images.</p></div>',
          }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null);
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.mode).toBe('ip');
      expect(saved.restricted).toBe(true);
      expect(saved.timestamp).toBeGreaterThan(0);
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
      expect(strip.textContent).toContain('受限 (1280x)');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
    } finally {
      env.dom.window.close();
    }
  });

  it('stores new account-based limits without donator power and shows numeric quota', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onload({
            status: 200,
            responseText: '<div class="homebox"><p>You are currently at <strong>0</strong> towards your account limit of <strong>50,000</strong>.</p></div>',
          }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null);
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.mode).toBe('account');
      expect(saved.restricted).toBe(false);
      expect(saved.cur).toBe(0);
      expect(saved.total).toBe(50000);
      expect(saved.timestamp).toBeGreaterThan(0);
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('0/50,000');
      expect(strip.textContent).toContain('可用 50,000');
      expect(strip.textContent).toContain('正常');
      expect(strip.querySelector('.ehD-account-updated').textContent).not.toContain('未更新');
    } finally {
      env.dom.window.close();
    }
  });

  it('marks fetch failure and shows cached limits with failure notice', async () => {
    const cached = {
      cur: 1200,
      total: 5000,
      timestamp: new Date(2026, 11, 28, 13, 45, 0).getTime(),
      mode: 'account',
      restricted: false,
      lastFetchOk: true,
    };
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      storage: { 'ehd-image-limits-e-hentai.org': JSON.stringify(cached) },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onerror({ error: 'network', status: 0 }), 0);
        }
      },
    });
    try {
      await waitFor(() => {
        const raw = limitsRaw(env);
        return raw !== null && JSON.parse(raw).lastFetchOk === false;
      });
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.lastFetchOk).toBe(false);
      expect(saved.lastError).toBe('network');
      expect(saved.cur).toBe(1200);
      expect(saved.total).toBe(5000);
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('获取失败 · 显示缓存 (13:45)');
      expect(strip.textContent).toContain('1,200/5,000');
      expect(strip.querySelector('.ehD-account-fetch-error').dataset.tone).toBe('warn');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('未知');
      expect(strip.textContent).not.toContain('正常');
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
    } finally {
      env.dom.window.close();
    }
  });

  it('shows fetch failed without cache when the first limits request fails', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.ontimeout({ error: 'timeout', status: 0 }), 0);
        }
      },
    });
    try {
      await waitFor(() => {
        const raw = limitsRaw(env);
        return raw !== null && JSON.parse(raw).lastFetchOk === false;
      });
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.lastFetchOk).toBe(false);
      expect(saved.lastError).toBe('timeout');
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-fetch-error').textContent).toBe('获取失败');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('获取失败');
    } finally {
      env.dom.window.close();
    }
  });

  it('clears the failure flag after a later successful fetch', async () => {
    const cached = {
      cur: 1200,
      total: 5000,
      timestamp: new Date(2026, 11, 28, 13, 45, 0).getTime(),
      mode: 'account',
      restricted: false,
      lastFetchOk: false,
      lastError: 'network',
    };
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      storage: { 'ehd-image-limits-e-hentai.org': JSON.stringify(cached) },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onload({ status: 200, responseText: homeLimitsHtml }), 0);
        }
      },
    });
    try {
      await waitFor(() => {
        const raw = limitsRaw(env);
        return raw !== null && JSON.parse(raw).lastFetchOk === true;
      });
      const saved = JSON.parse(limitsRaw(env));
      expect(saved.lastFetchOk).toBe(true);
      expect(saved.lastError).toBeUndefined();
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      expect(shadow.querySelector('.ehD-account-fetch-error')).toBeNull();
    } finally {
      env.dom.window.close();
    }
  });

  it('logs image limits errors and caps retries', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.onerror({ error: 'network', status: 0 }), 0);
        }
      },
    });
    try {
      await waitFor(() => env.logs.warn.filter((line) => line.includes('Failed to load image limits')).length >= 1 + LIMITS_MAX_RETRIES);
      const homeRequests = env.gmRequests.filter((request) => /\/home\.php$/.test(request.url));
      expect(homeRequests.length).toBe(1 + LIMITS_MAX_RETRIES);
      expect(
        env.logs.warn.filter((line) => line.includes('Failed to load image limits')).length
      ).toBe(1 + LIMITS_MAX_RETRIES);
    } finally {
      env.dom.window.close();
    }
  });

  it('logs image limits timeouts and caps retries', async () => {
    const env = createEnv({
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (/\/home\.php$/.test(details.url)) {
          setTimeout(() => details.ontimeout({ error: 'timeout', status: 0 }), 0);
        }
      },
    });
    try {
      await waitFor(() => env.logs.warn.filter((line) => line.includes('Timeout loading image limits')).length >= 1 + LIMITS_MAX_RETRIES);
      const homeRequests = env.gmRequests.filter((request) => /\/home\.php$/.test(request.url));
      expect(homeRequests.length).toBe(1 + LIMITS_MAX_RETRIES);
      expect(
        env.logs.warn.filter((line) => line.includes('Timeout loading image limits')).length
      ).toBe(1 + LIMITS_MAX_RETRIES);
    } finally {
      env.dom.window.close();
    }
  });
});

describe('exhentai.org image limits and IP status', () => {
  const exUrl = 'https://exhentai.org/g/12345/abcdef0123/';
  const banText = 'This IP address has been temporarily banned due to an excessive request rate. The ban expires in 23 hours, 45 minutes and 30 seconds.';
  const accountQuota = '<div>You are currently at <strong>1,234</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></div>';
  const normalExPage = '<!DOCTYPE html><html><body><div id="frontpage"><h1>ExHentai</h1><a href="/g/1/x/">1280x restricted gallery</a></div></body></html>';

  function homeRequests(env) {
    return env.gmRequests.filter((request) => request.url === 'https://e-hentai.org/home.php');
  }

  function exRequests(env) {
    return env.gmRequests.filter((request) => request.url === 'https://exhentai.org/');
  }

  it('requests both e-hentai.org/home.php and exhentai.org and keeps the e-hentai ban off the exhentai status strip', async () => {
    const env = createEnv({
      url: exUrl,
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (details.url === 'https://e-hentai.org/home.php') {
          setTimeout(() => details.onload({ status: 200, responseText: banText }), 0);
        } else if (details.url === 'https://exhentai.org/') {
          setTimeout(() => details.onload({ status: 200, responseText: normalExPage }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null && exLimitsRaw(env) !== null);
      expect(homeRequests(env).length).toBe(1);
      expect(exRequests(env).length).toBe(1);
      expect(env.gmRequests.some((request) => request.url === 'https://exhentai.org/home.php')).toBe(false);

      const quota = JSON.parse(limitsRaw(env));
      expect(quota).toMatchObject({ ipBanned: true, ipBanExpiresIn: 85530, lastFetchOk: true });
      const status = JSON.parse(exLimitsRaw(env));
      expect(status).toMatchObject({ ipBanned: false, restricted: false, lastFetchOk: true });
      expect(status.mode).toBeUndefined();
      expect(status.timestamp).toBeGreaterThan(0);

      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('图片配额');
      expect(strip.textContent).toContain('—');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('正常');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.textContent).not.toContain('受限');
      expect(shadow.querySelector('.ehD-account-fetch-error')).toBeNull();
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('ok');
    } finally {
      env.dom.window.close();
    }
  });

  it('shows login/empty exhentai responses as fetch failures, then updates on refresh from exhentai ban and Image Limits block', async () => {
    let homeResponse = accountQuota;
    let exResponse = '<html><body><form id="ipb_login_form"><input name="username"></form></body></html>';
    const env = createEnv({
      url: exUrl,
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (details.url === 'https://e-hentai.org/home.php') {
          setTimeout(() => details.onload({ status: 200, responseText: homeResponse }), 0);
        } else if (details.url === 'https://exhentai.org/') {
          setTimeout(() => details.onload({ status: 200, responseText: exResponse }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null && exLimitsRaw(env) !== null && JSON.parse(exLimitsRaw(env)).lastFetchOk === false);
      let status = JSON.parse(exLimitsRaw(env));
      expect(status.lastError).toBe('login');
      expect(status.ipBanned).toBeUndefined();
      let shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      let strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('1,234/5,000');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('获取失败');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.textContent).not.toContain('受限');
      expect(strip.querySelector('.ehD-account-fetch-error').textContent).toContain('获取失败');

      exResponse = banText;
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new env.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const raw = exLimitsRaw(env);
        return raw !== null && JSON.parse(raw).ipBanned === true;
      });
      expect(homeRequests(env).length).toBe(2);
      expect(exRequests(env).length).toBe(2);
      status = JSON.parse(exLimitsRaw(env));
      expect(status).toMatchObject({ ipBanned: true, ipBanExpiresIn: 85530, lastFetchOk: true });
      shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('受限 · 剩余 23 小时 45 分钟');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.textContent).toContain('1,234/5,000');

      exResponse = '<div class="homebox"><h2>Image Limits</h2><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. Due to a high request rate, your IP is currently restricted to lower-resolution images.</p></div>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new env.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const raw = exLimitsRaw(env);
        return raw !== null && JSON.parse(raw).mode === 'ip' && JSON.parse(raw).restricted === true;
      });
      expect(homeRequests(env).length).toBe(3);
      expect(exRequests(env).length).toBe(3);
      status = JSON.parse(exLimitsRaw(env));
      expect(status).toMatchObject({ ipBanned: false, mode: 'ip', restricted: true, lastFetchOk: true });
      shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('受限 (1280x)');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
    } finally {
      env.dom.window.close();
    }
  });

  it('requests both URLs on polling ticks and writes failures to the matching host record', async () => {
    let exFails = false;
    const env = createEnv({
      url: exUrl,
      settings: { 'hide-image-limits': false },
      autoLimits: false,
      onGmRequest: (details) => {
        if (details.url === 'https://e-hentai.org/home.php') {
          setTimeout(() => details.onload({ status: 200, responseText: accountQuota }), 0);
        } else if (details.url === 'https://exhentai.org/') {
          if (exFails) setTimeout(() => details.onerror({ error: 'network', status: 0 }), 0);
          else setTimeout(() => details.onload({ status: 200, responseText: normalExPage }), 0);
        }
      },
    });
    try {
      await waitFor(() => limitsRaw(env) !== null && exLimitsRaw(env) !== null);
      expect(homeRequests(env).length).toBe(1);
      expect(exRequests(env).length).toBe(1);

      const expireCached = () => {
        ['ehd-image-limits-e-hentai.org', 'ehd-image-limits-exhentai.org'].forEach((key) => {
          const record = JSON.parse(env.w.localStorage.getItem(key));
          record.timestamp = 1;
          env.w.localStorage.setItem(key, JSON.stringify(record));
        });
      };
      expireCached();
      env.intervals[0].fn();
      await waitFor(() => homeRequests(env).length === 2 && exRequests(env).length === 2);
      await waitFor(() => JSON.parse(limitsRaw(env)).timestamp > 1 && JSON.parse(exLimitsRaw(env)).timestamp > 1);

      exFails = true;
      expireCached();
      env.intervals[0].fn();
      await waitFor(() => {
        const raw = exLimitsRaw(env);
        return raw !== null && JSON.parse(raw).lastFetchOk === false;
      });
      expect(homeRequests(env).length).toBe(3);
      expect(exRequests(env).length).toBe(3 + LIMITS_MAX_RETRIES);
      const quota = JSON.parse(limitsRaw(env));
      expect(quota.lastFetchOk).toBe(true);
      expect(quota.lastError).toBeUndefined();
      const status = JSON.parse(exLimitsRaw(env));
      expect(status.lastFetchOk).toBe(false);
      expect(status.lastError).toBe('network');
      const shadow = env.w.document.getElementById('ehd-root').shadowRoot;
      const strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('1,234/5,000');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('未知');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.querySelector('.ehD-account-fetch-error').textContent).toContain('获取失败');
    } finally {
      env.dom.window.close();
    }
  });
});
