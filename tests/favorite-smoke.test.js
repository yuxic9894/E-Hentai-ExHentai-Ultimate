import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">1 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 1 of 1 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
</body></html>`;

const galleryPageResponse = `<!DOCTYPE html><html><body>
<div id="gdt"><a href="https://e-hentai.org/s/aaa111/12345-1">https://e-hentai.org/s/aaa111/12345-1</a></div><div class="gtb"></div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td></tr></table>
</body></html>`;

const imagePageHtml = `<!DOCTYPE html><html><body>
<div id="i1"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>001.jpg :: 1017 x 1430 :: 105.0 KiB</div>
<script type="text/javascript">return nl('12345-67890');</script>
</body></html>`;

const LOGIN_HTML = '<!DOCTYPE html><html><head><title>E-Hentai.org Login</title></head><body><div class="ds"><p>This page requires you to log on.</p><form action="https://forums.e-hentai.org/index.php?act=Login&amp;CODE=01" method="post" name="ipb_login_form"></form></div></body></html>';

const CATEGORIES = ['Favorites 0', 'Action', 'RPG', 'Doujinshi', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'To Read'];

function favoritesHtml(names) {
	const blocks = names.map((name, index) => `<div class="fp${index === 0 ? ' fps' : ''}" onclick="document.location='https://e-hentai.org/favorites.php?favcat=${index}'" style="width:160px">
		<div style="font-weight:bold">${index + 2}</div>
		<div class="i" style="background-image:url(https://ehgt.org/g/fav.png)" title="${name}"></div>
		<div style="float:left">${name}</div>
	</div>`).join('\n');
	return `<!DOCTYPE html><html><head><title>E-Hentai Galleries</title></head><body>
		<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
		<div style="width:825px">${blocks}
			<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php'">Show All Favorites</div>
		</div>
	</body></html>`;
}

async function waitFor(predicate, timeout = 4000) {
	const start = Date.now();
	while (Date.now() - start < timeout) {
		if (predicate()) return;
		await new Promise((resolvePromise) => setTimeout(resolvePromise, 5));
	}
	throw new Error('waitFor timed out');
}

async function setupGallery(options = {}) {
	const dom = new JSDOM(galleryHtml, {
		url: 'https://e-hentai.org/g/12345/abcdef0123/',
		runScripts: 'dangerously',
		pretendToBeVisual: true,
		beforeParse(window) {
			Object.defineProperty(window.navigator, 'language', { value: 'zh-CN', configurable: true });
			Object.defineProperty(window.navigator, 'languages', { value: ['zh-CN'], configurable: true });
		},
	});
	const w = dom.window;
	const errors = [];
	w.console.error = (...args) => errors.push(args.map(String).join(' '));
	w.console.warn = () => {};
	w.console.log = () => {};
	w.console.info = () => {};
	w.alert = () => {};
	w.confirm = () => true;
	w.open = () => ({ focus() {} });
	w.TextDecoder = globalThis.TextDecoder;

	const stored = {};
	const settings = Object.assign({
		'store-in-fs': false,
		'thread-count': 1,
		'retry-count': 1,
		'checksum': false,
		'language': 'zh-CN',
		'theme': 'light'
	}, options.settings || {});
	stored['ehD-setting'] = JSON.stringify(settings);
	const writes = [];
	w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
	w.GM_getValue = (key) => stored[key];
	w.GM_setValue = (key, value) => {
		stored[key] = value;
		writes.push({ key, value });
	};

	const imageBytes = new w.Uint8Array(1024);
	for (let i = 0; i < imageBytes.length; i++) imageBytes[i] = i % 251;
	const gmRequests = [];
	const favoriteRequests = [];
	let favoritesResponse = options.favoritesResponse || { status: 200, responseText: favoritesHtml(options.categories || CATEGORIES) };
	const addResponses = Array.isArray(options.addResponses) ? options.addResponses.slice() : null;
	let addResponseIndex = 0;
	w.GM_xmlhttpRequest = vi.fn((details) => {
		const url = String(details && details.url ? details.url : '');
		gmRequests.push({ url, method: details.method, data: details.data, headers: details.headers, anonymous: details.anonymous });
		const finish = (res) => setTimeout(() => { if (typeof details.onload === 'function') details.onload(res); }, 0);
		const fail = (err) => setTimeout(() => { if (typeof details.onerror === 'function') details.onerror(err); }, 0);
		if (url.includes('/home.php')) return { abort() {} };
		if (url.includes('/favorites.php')) {
			favoriteRequests.push({ url, method: details.method, data: details.data, headers: details.headers, anonymous: details.anonymous });
			const res = typeof favoritesResponse === 'function' ? favoritesResponse() : favoritesResponse;
			if (res && res.error) fail({ error: res.error, status: 0 });
			else finish({ status: res.status, responseText: res.responseText, responseHeaders: 'content-type: text/html', finalUrl: url });
			return { abort() {} };
		}
		if (url.includes('/gallerypopups.php')) {
			favoriteRequests.push({ url, method: details.method, data: details.data, headers: details.headers, anonymous: details.anonymous });
			let res;
			if (addResponses) {
				res = addResponses[Math.min(addResponseIndex, addResponses.length - 1)];
				addResponseIndex++;
			}
			else {
				res = { status: 200, responseText: '<html><body>fi.title = \'Action\';</body></html>' };
			}
			if (typeof res === 'function') res = res();
			if (res && res.error) fail({ error: res.error, status: 0 });
			else finish({ status: res.status, responseText: res.responseText, responseHeaders: 'content-type: text/html', finalUrl: url });
			return { abort() {} };
		}
		finish({
			response: imageBytes.buffer.slice(0),
			responseHeaders: 'content-type: image/webp',
			status: 200,
			statusText: 'OK',
			readyState: 4,
			finalUrl: url,
			lengthComputable: true,
			loaded: imageBytes.byteLength,
			total: imageBytes.byteLength
		});
		return { abort() {} };
	});

	class FakeXHR {
		constructor() {
			this.status = 0;
			this.responseText = '';
			this.timeout = 0;
			this.onload = null;
			this.onerror = null;
			this.ontimeout = null;
		}
		open(method, url) {
			this.method = method;
			this.url = url;
		}
		send() {
			setTimeout(() => {
				this.status = 200;
				this.responseText = this.url && this.url.includes('/s/') ? imagePageHtml : galleryPageResponse;
				if (typeof this.onload === 'function') this.onload();
			}, 0);
		}
		abort() {}
	}
	w.XMLHttpRequest = FakeXHR;

	const clickedDownloads = [];
	w.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
	w.URL.revokeObjectURL = vi.fn();
	w.HTMLAnchorElement.prototype.click = function () {
		clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
	};

	if (typeof options.beforeEval === 'function') options.beforeEval(w);
	w.eval(script);
	await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
	await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));

	return {
		dom,
		w,
		errors,
		stored,
		writes,
		gmRequests,
		favoriteRequests,
		clickedDownloads,
		setFavoritesResponse(res) { favoritesResponse = res; }
	};
}

function getShadow(w) {
	const host = w.document.getElementById('ehd-root');
	return host ? host.shadowRoot : null;
}

function clickShadow(w, selector) {
	const shadow = getShadow(w);
	const el = shadow && shadow.querySelector(selector);
	if (!el) throw new Error('missing shadow element: ' + selector);
	el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function clickDownload(w) {
	const currentTab = getShadow(w).querySelector('[data-action="tab"][data-tab="current"]');
	if (currentTab && currentTab.getAttribute('aria-selected') !== 'true') {
		currentTab.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
	}
	clickShadow(w, '[data-action="start-current"]');
}

function waitForDone(w) {
	return waitFor(() => {
		const shadow = getShadow(w);
		return !!(shadow && shadow.querySelector('.ehD-task-well .ehD-state-pill--success'));
	});
}

function openAdvancedSettings(w) {
	clickShadow(w, '[data-action="tab"][data-tab="settings"]');
	clickShadow(w, '[data-action="settings-tab"][data-subtab="advanced"]');
}

function logEntries(w) {
	openAdvancedSettings(w);
	const toggle = getShadow(w).querySelector('[data-action="toggle-log"]');
	if (toggle && toggle.getAttribute('aria-expanded') === 'false') {
		toggle.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
	}
	return Array.from(getShadow(w).querySelectorAll('.ehD-log-row')).map((row) => ({
		level: (row.className.match(/ehD-log-row--(\w+)/) || [])[1] || '',
		text: row.querySelector('.ehD-log-text').textContent
	}));
}

function addFavoriteRequests(requests) {
	return requests.filter((req) => req.url.includes('/gallerypopups.php'));
}

describe('auto favorite smoke test', () => {
	it('does not send any add-favorite request when the setting is off', async () => {
		const ctx = await setupGallery();
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			openAdvancedSettings(ctx.w);
			const checkbox = getShadow(ctx.w).querySelector('[data-setting="auto-favorite"]');
			expect(checkbox.checked).toBe(false);
			expect(checkbox.disabled).toBe(false);
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
			expect(addFavoriteRequests(ctx.favoriteRequests)).toEqual([]);
			const logs = logEntries(ctx.w);
			expect(logs.some((entry) => entry.text.includes('收藏夹'))).toBe(false);
			expect(logs.some((entry) => entry.text.includes('下载完成：Sample Gallery Title'))).toBe(true);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('posts the selected favorite category after a successful download and logs the category name', async () => {
		const ctx = await setupGallery({ settings: { 'auto-favorite': true, 'favorite-category': 2 } });
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			openAdvancedSettings(ctx.w);
			const select = getShadow(ctx.w).querySelector('[data-setting="favorite-category"]');
			expect(Array.from(select.options).map((option) => option.textContent)).toEqual(CATEGORIES);
			expect(select.value).toBe('2');
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await waitFor(() => addFavoriteRequests(ctx.favoriteRequests).length === 1);
			const post = addFavoriteRequests(ctx.favoriteRequests)[0];
			expect(post.method).toBe('POST');
			expect(post.url).toBe('https://e-hentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
			expect(post.data).toBe('favcat=2&favnote=&apply=Add+to+Favorites&update=1');
			expect(post.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
			expect(post.anonymous).toBe(false);
			await waitFor(() => logEntries(ctx.w).some((entry) => entry.text.includes('已加入收藏夹')));
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'success', text: '已加入收藏夹：Sample Gallery Title → RPG' });
			expect(ctx.errors).toEqual([]);
			const list = JSON.parse(ctx.stored['ehD-download-list']);
			expect(list.items[0].status).toBe('done');
		} finally {
			ctx.dom.window.close();
		}
	});

	it('disables the controls and skips with a log entry when favorites.php requires login', async () => {
		const ctx = await setupGallery({
			settings: { 'auto-favorite': true, 'favorite-category': 3 },
			favoritesResponse: { status: 200, responseText: LOGIN_HTML }
		});
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));
			openAdvancedSettings(ctx.w);
			const shadow = getShadow(ctx.w);
			const checkbox = shadow.querySelector('[data-setting="auto-favorite"]');
			const select = shadow.querySelector('[data-setting="favorite-category"]');
			expect(checkbox.disabled).toBe(true);
			expect(select.disabled).toBe(true);
			expect(checkbox.closest('.ehD-setting-row').getAttribute('title')).toBe('未登录或无法读取收藏夹分类，暂不可用');
			expect(select.closest('.ehD-setting-row').getAttribute('title')).toBe('未登录或无法读取收藏夹分类，暂不可用');
			expect(Array.from(select.options).map((option) => option.textContent)).toEqual(['Favorites 0', 'Favorites 1', 'Favorites 2', 'Favorites 3', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
			expect(addFavoriteRequests(ctx.favoriteRequests)).toEqual([]);
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'warn', text: '已跳过加入收藏夹(未登录或无法读取收藏夹分类)：Sample Gallery Title' });
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('treats an already-favorited response as success and logs it once', async () => {
		const ctx = await setupGallery({
			settings: { 'auto-favorite': true, 'favorite-category': 1 },
			addResponses: [{ status: 200, responseText: '<html><body>This gallery is already in your favorites.</body></html>' }]
		});
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await waitFor(() => logEntries(ctx.w).some((entry) => entry.text.includes('已在收藏夹中')));
			expect(addFavoriteRequests(ctx.favoriteRequests).length).toBe(1);
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'success', text: '已在收藏夹中：Sample Gallery Title (Action)' });
			expect(logs.some((entry) => entry.text.includes('加入收藏夹失败'))).toBe(false);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('retries once on a network error and logs success when the retry succeeds', async () => {
		const ctx = await setupGallery({
			settings: { 'auto-favorite': true, 'favorite-category': 0 },
			addResponses: [
				{ error: 'network' },
				{ status: 200, responseText: '<html><body>ok</body></html>' }
			]
		});
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await waitFor(() => addFavoriteRequests(ctx.favoriteRequests).length === 2);
			await waitFor(() => logEntries(ctx.w).some((entry) => entry.text.includes('已加入收藏夹')));
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'success', text: '已加入收藏夹：Sample Gallery Title → Favorites 0' });
			expect(logs.some((entry) => entry.text.includes('加入收藏夹失败'))).toBe(false);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('logs a failure after the single retry also fails without blocking the download', async () => {
		const ctx = await setupGallery({
			settings: { 'auto-favorite': true, 'favorite-category': 4 },
			addResponses: [{ error: 'network' }, { error: 'network' }]
		});
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await waitFor(() => logEntries(ctx.w).some((entry) => entry.text.includes('加入收藏夹失败')), 5000);
			expect(addFavoriteRequests(ctx.favoriteRequests).length).toBe(2);
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'error', text: '加入收藏夹失败：Sample Gallery Title (网络错误)' });
			const list = JSON.parse(ctx.stored['ehD-download-list']);
			expect(list.items[0].status).toBe('done');
			expect(ctx.clickedDownloads.length).toBeGreaterThan(0);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('disables the controls when the add-favorite response returns the login page', async () => {
		const ctx = await setupGallery({
			settings: { 'auto-favorite': true, 'favorite-category': 2 },
			addResponses: [{ status: 200, responseText: LOGIN_HTML }]
		});
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			openAdvancedSettings(ctx.w);
			expect(getShadow(ctx.w).querySelector('[data-setting="auto-favorite"]').disabled).toBe(false);
			clickDownload(ctx.w);
			await waitForDone(ctx.w);
			await waitFor(() => logEntries(ctx.w).some((entry) => entry.text.includes('未登录，无法加入收藏夹')));
			const logs = logEntries(ctx.w);
			expect(logs).toContainEqual({ level: 'warn', text: '未登录，无法加入收藏夹：Sample Gallery Title' });
			openAdvancedSettings(ctx.w);
			const shadow = getShadow(ctx.w);
			expect(shadow.querySelector('[data-setting="auto-favorite"]').disabled).toBe(true);
			expect(shadow.querySelector('[data-setting="favorite-category"]').disabled).toBe(true);
			expect(addFavoriteRequests(ctx.favoriteRequests).length).toBe(1);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});

	it('saves auto-favorite checkbox and favorite-category select immediately from the advanced tab', async () => {
		const ctx = await setupGallery();
		try {
			await waitFor(() => ctx.favoriteRequests.some((req) => req.url.includes('/favorites.php')));
			await waitFor(() => {
				openAdvancedSettings(ctx.w);
				const select = getShadow(ctx.w).querySelector('[data-setting="favorite-category"]');
				return !!(select && !select.disabled);
			});
			const shadow = getShadow(ctx.w);
			const checkbox = shadow.querySelector('[data-setting="auto-favorite"]');
			checkbox.checked = true;
			checkbox.dispatchEvent(new ctx.w.Event('change', { bubbles: true }));
			await waitFor(() => ctx.writes.some((entry) => entry.key === 'ehD-setting' && JSON.parse(entry.value)['auto-favorite'] === true));
			const select = getShadow(ctx.w).querySelector('[data-setting="favorite-category"]');
			select.value = '7';
			select.dispatchEvent(new ctx.w.Event('change', { bubbles: true }));
			await waitFor(() => ctx.writes.some((entry) => entry.key === 'ehD-setting' && JSON.parse(entry.value)['favorite-category'] === 7));
			const saved = JSON.parse(ctx.stored['ehD-setting']);
			expect(saved['auto-favorite']).toBe(true);
			expect(saved['favorite-category']).toBe(7);
			expect(saved['compression-level']).toBe(0);
			expect(ctx.errors).toEqual([]);
		} finally {
			ctx.dom.window.close();
		}
	});
});
