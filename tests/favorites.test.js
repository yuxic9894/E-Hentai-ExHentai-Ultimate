import { describe, it, expect, vi } from 'vitest';
import {
	normalizeFavoriteHost,
	resolveFavoriteHost,
	normalizeFavoriteCategory,
	favoriteCategoryLabel,
	isFavoriteLoginPage,
	parseFavoriteCategories,
	classifyAddFavoriteResponse,
	buildAddFavoriteRequest,
	fetchFavoriteCategories,
	addGalleryToFavorites
} from '../src/core/favorites.js';

function favoritesHtml(names, options = {}) {
	const blocks = names.map((name, index) => {
		const titleAttr = options.omitTitle && options.omitTitle.includes(index) ? '' : ` title="${name}"`;
		const label = options.omitLabel && options.omitLabel.includes(index) ? '' : name;
		return `<div class="fp${index === 0 ? ' fps' : ''}" onclick="document.location='https://e-hentai.org/favorites.php?favcat=${index}'" style="width:160px; padding:2px 0 0; float:left">
			<div style="font-weight:bold; float:left; width:30px">${index + 2}</div>
			<div class="i" style="background-image:url(https://ehgt.org/g/fav.png)"${titleAttr}></div>
			<div style="float:left">${label}</div>
		</div>`;
	}).join('\n');
	return `<!DOCTYPE html><html><head><title>E-Hentai Galleries</title></head><body>
		<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
		<div style="width:825px; margin:10px auto">${blocks}
			<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php'" style="width:140px">Show All Favorites</div>
		</div>
	</body></html>`;
}

const TEN_NAMES = ['Favorites 0', 'Action', 'RPG', 'Doujinshi', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'To Read'];
const LOGIN_HTML = '<!DOCTYPE html><html><head><title>E-Hentai.org Login</title></head><body><div class="ds"><p>This page requires you to log on.</p><form action="https://forums.e-hentai.org/index.php?act=Login&amp;CODE=01" method="post" name="ipb_login_form"><input type="text" name="UserName" /></form></div></body></html>';

function makeItem(overrides = {}) {
	return {
		gid: '12345',
		token: 'abcdef0123',
		url: 'https://e-hentai.org/g/12345/abcdef0123/',
		host: 'e-hentai.org',
		...overrides
	};
}

describe('favorite host resolution', () => {
	it('maps E-Hentai hosts to e-hentai.org and ExHentai hosts to exhentai.org', () => {
		expect(normalizeFavoriteHost('e-hentai.org')).toBe('e-hentai.org');
		expect(normalizeFavoriteHost('g.e-hentai.org')).toBe('e-hentai.org');
		expect(normalizeFavoriteHost('r.e-hentai.org')).toBe('e-hentai.org');
		expect(normalizeFavoriteHost('E-Hentai.org')).toBe('e-hentai.org');
		expect(normalizeFavoriteHost('exhentai.org')).toBe('exhentai.org');
		expect(normalizeFavoriteHost('exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion')).toBe('exhentai.org');
		expect(normalizeFavoriteHost('')).toBe('e-hentai.org');
		expect(normalizeFavoriteHost(null)).toBe('e-hentai.org');
		expect(normalizeFavoriteHost(undefined)).toBe('e-hentai.org');
	});

	it('prefers the item host, then the item URL host, then the current location', () => {
		expect(resolveFavoriteHost(makeItem({ host: 'exhentai.org' }))).toBe('exhentai.org');
		expect(resolveFavoriteHost(makeItem({ host: '', url: 'https://exhentai.org/g/1/abcdef0123/' }))).toBe('exhentai.org');
		expect(resolveFavoriteHost(makeItem({ host: '', url: 'https://g.e-hentai.org/g/1/abcdef0123/' }))).toBe('e-hentai.org');
		expect(resolveFavoriteHost(makeItem({ host: '', url: '' }))).toBe('e-hentai.org');
		expect(resolveFavoriteHost(null)).toBe('e-hentai.org');
	});
});

describe('favorite category normalization', () => {
	it('normalizes categories to integers between 0 and 9', () => {
		expect(normalizeFavoriteCategory(0)).toBe(0);
		expect(normalizeFavoriteCategory(9)).toBe(9);
		expect(normalizeFavoriteCategory('4')).toBe(4);
		expect(normalizeFavoriteCategory(3.9)).toBe(3);
		expect(normalizeFavoriteCategory(-2)).toBe(0);
		expect(normalizeFavoriteCategory(99)).toBe(9);
		expect(normalizeFavoriteCategory('abc')).toBe(0);
		expect(normalizeFavoriteCategory(NaN)).toBe(0);
		expect(normalizeFavoriteCategory(null)).toBe(0);
		expect(normalizeFavoriteCategory(undefined)).toBe(0);
	});

	it('builds category labels from names with Favorites N fallbacks', () => {
		expect(favoriteCategoryLabel(1, TEN_NAMES)).toBe('Action');
		expect(favoriteCategoryLabel('9', TEN_NAMES)).toBe('To Read');
		expect(favoriteCategoryLabel(3, null)).toBe('Favorites 3');
		expect(favoriteCategoryLabel(5, [])).toBe('Favorites 5');
		expect(favoriteCategoryLabel(2, ['A', '', '  '])).toBe('Favorites 2');
		expect(favoriteCategoryLabel(12, TEN_NAMES)).toBe('To Read');
	});
});

describe('parseFavoriteCategories', () => {
	it('parses all ten category names from div.fp blocks and ignores Show All Favorites', () => {
		expect(parseFavoriteCategories(favoritesHtml(TEN_NAMES))).toEqual(TEN_NAMES);
	});

	it('decodes HTML entities and collapses whitespace in custom names', () => {
		const html = favoritesHtml(['Favorites 0', 'A &amp; B', 'Line\n  Break', '日本語', '한국어', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
		const parsed = parseFavoriteCategories(html);
		expect(parsed[1]).toBe('A & B');
		expect(parsed[2]).toBe('Line Break');
		expect(parsed[3]).toBe('日本語');
		expect(parsed[4]).toBe('한국어');
	});

	it('falls back to the label text when the .i title is missing and to Favorites N when empty', () => {
		const names = ['Favorites 0', 'From Label', '', 'Favorites 3', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9'];
		const html = favoritesHtml(names, { omitTitle: [1, 2, 3], omitLabel: [2] });
		const parsed = parseFavoriteCategories(html);
		expect(parsed[1]).toBe('From Label');
		expect(parsed[2]).toBe('Favorites 2');
		expect(parsed[3]).toBe('Favorites 3');
	});

	it('fills missing slots with Favorites N when only some categories are present', () => {
		const html = `<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php?favcat=0'"><div>1</div><div class="i" title="Reading"></div><div>Reading</div></div>
			<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php?favcat=3'"><div>1</div><div class="i" title="Later"></div><div>Later</div></div>`;
		expect(parseFavoriteCategories(html)).toEqual(['Reading', 'Favorites 1', 'Favorites 2', 'Later', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
	});

	it('returns null for login pages, empty input and pages without category blocks', () => {
		expect(parseFavoriteCategories(LOGIN_HTML)).toBeNull();
		expect(parseFavoriteCategories('')).toBeNull();
		expect(parseFavoriteCategories(null)).toBeNull();
		expect(parseFavoriteCategories(undefined)).toBeNull();
		expect(parseFavoriteCategories(123)).toBeNull();
		expect(parseFavoriteCategories('<html><body>Sad Panda</body></html>')).toBeNull();
		expect(parseFavoriteCategories('<div class="fp" onclick="document.location=\'https://e-hentai.org/favorites.php\'">Show All Favorites</div>')).toBeNull();
	});

	it('ignores out-of-range favcat values and duplicate slots', () => {
		const html = `<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php?favcat=10'"><div>1</div><div class="i" title="Too High"></div></div>
			<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php?favcat=1'"><div>1</div><div class="i" title="First"></div></div>
			<div class="fp" onclick="document.location='https://e-hentai.org/favorites.php?favcat=1'"><div>1</div><div class="i" title="Second"></div></div>`;
		const parsed = parseFavoriteCategories(html);
		expect(parsed[1]).toBe('First');
		expect(parsed[0]).toBe('Favorites 0');
	});
});

describe('isFavoriteLoginPage', () => {
	it('detects login pages and ignores regular pages', () => {
		expect(isFavoriteLoginPage(LOGIN_HTML)).toBe(true);
		expect(isFavoriteLoginPage('<p>This page requires you to log on.</p>')).toBe(true);
		expect(isFavoriteLoginPage('<form name="ipb_login_form"></form>')).toBe(true);
		expect(isFavoriteLoginPage('<a href="bounce_login.php?b=ds">x</a>')).toBe(true);
		expect(isFavoriteLoginPage(favoritesHtml(TEN_NAMES))).toBe(false);
		expect(isFavoriteLoginPage('')).toBe(false);
		expect(isFavoriteLoginPage(null)).toBe(false);
	});
});

describe('classifyAddFavoriteResponse', () => {
	it('treats a normal 200 page as success', () => {
		expect(classifyAddFavoriteResponse(200, '<html><body>fi.title = \'Action\'; fn.innerHTML = \'Note: \';</body></html>')).toMatchObject({ kind: 'ok', status: 200 });
	});

	it('treats already-favorited messages as success in all supported languages', () => {
		for (const text of [
			'<html><body>This gallery is already in your favorites.</body></html>',
			'<p>Gallery already added to your favourites</p>',
			'<p>This gallery has already been favorited.</p>',
			'<p>该画廊已在收藏夹中</p>',
			'<p>已经收藏过这个画廊</p>',
			'<p>すでにお気に入りに登録されています</p>',
			'<p>이미 즐겨찾기에 있습니다</p>'
		]) {
			expect(classifyAddFavoriteResponse(200, text), text).toMatchObject({ kind: 'already', status: 200 });
		}
	});

	it('detects login pages and empty ExHentai bodies as not logged in', () => {
		expect(classifyAddFavoriteResponse(200, LOGIN_HTML)).toMatchObject({ kind: 'not-logged-in', status: 200 });
		expect(classifyAddFavoriteResponse(200, '')).toMatchObject({ kind: 'not-logged-in', status: 200 });
		expect(classifyAddFavoriteResponse(200, '   \n ')).toMatchObject({ kind: 'not-logged-in', status: 200 });
		expect(classifyAddFavoriteResponse(200, null)).toMatchObject({ kind: 'not-logged-in', status: 200 });
	});

	it('classifies HTTP failures with retryability', () => {
		expect(classifyAddFavoriteResponse(500, '')).toMatchObject({ kind: 'error', reason: 'http', status: 500, retryable: true });
		expect(classifyAddFavoriteResponse(503, '')).toMatchObject({ kind: 'error', reason: 'http', status: 503, retryable: true });
		expect(classifyAddFavoriteResponse(429, '')).toMatchObject({ kind: 'error', reason: 'http', status: 429, retryable: true });
		expect(classifyAddFavoriteResponse(408, '')).toMatchObject({ kind: 'error', reason: 'http', status: 408, retryable: true });
		expect(classifyAddFavoriteResponse(0, '')).toMatchObject({ kind: 'error', reason: 'http', status: 0, retryable: true });
		expect(classifyAddFavoriteResponse(403, '')).toMatchObject({ kind: 'error', reason: 'http', status: 403, retryable: false });
		expect(classifyAddFavoriteResponse(404, '')).toMatchObject({ kind: 'error', reason: 'http', status: 404, retryable: false });
		expect(classifyAddFavoriteResponse(302, '')).toMatchObject({ kind: 'error', reason: 'http', status: 302, retryable: false });
	});

	it('classifies site error messages as non-retryable errors', () => {
		for (const text of [
			'<p>Your IP address has been temporarily banned for excessive pageloads.</p>',
			'<p>Access denied as your account has been suspended.</p>',
			'<p>You have reached the maximum number of favorites.</p>',
			'<p>Your favorites list is full.</p>'
		]) {
			expect(classifyAddFavoriteResponse(200, text), text).toMatchObject({ kind: 'error', reason: 'site', status: 200, retryable: false });
		}
	});
});

describe('buildAddFavoriteRequest', () => {
	it('builds the E-Hentai popup POST request with favcat, empty favnote and update', () => {
		const req = buildAddFavoriteRequest(makeItem(), 5);
		expect(req.host).toBe('e-hentai.org');
		expect(req.url).toBe('https://e-hentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
		expect(req.method).toBe('POST');
		expect(req.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
		expect(req.body).toBe('favcat=5&favnote=&apply=Add+to+Favorites&update=1');
	});

	it('uses the ExHentai host for ExHentai items and the URL host when item.host is missing', () => {
		expect(buildAddFavoriteRequest(makeItem({ host: 'exhentai.org', url: 'https://exhentai.org/g/12345/abcdef0123/' }), 1).url)
			.toBe('https://exhentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
		expect(buildAddFavoriteRequest(makeItem({ host: '', url: 'https://exhentai.org/g/12345/abcdef0123/' }), 1).url)
			.toBe('https://exhentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
		expect(buildAddFavoriteRequest(makeItem({ host: 'g.e-hentai.org' }), 1).url)
			.toBe('https://e-hentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
	});

	it('clamps invalid categories and encodes gid/token', () => {
		expect(buildAddFavoriteRequest(makeItem(), 99).body).toContain('favcat=9&');
		expect(buildAddFavoriteRequest(makeItem(), -4).body).toContain('favcat=0&');
		expect(buildAddFavoriteRequest(makeItem(), 'abc').body).toContain('favcat=0&');
		expect(buildAddFavoriteRequest(makeItem({ gid: '12 34', token: 'ab/cd' }), 0).url)
			.toBe('https://e-hentai.org/gallerypopups.php?gid=12%2034&t=ab%2Fcd&act=addfav');
	});
});

describe('fetchFavoriteCategories', () => {
	it('requests favorites.php on the current site host with cookies and parses category names', async () => {
		const request = vi.fn(async () => ({ status: 200, responseText: favoritesHtml(TEN_NAMES) }));
		const result = await fetchFavoriteCategories('e-hentai.org', { request });
		expect(result).toEqual({ ok: true, categories: TEN_NAMES, host: 'e-hentai.org' });
		expect(request).toHaveBeenCalledTimes(1);
		const details = request.mock.calls[0][0];
		expect(details.method).toBe('GET');
		expect(details.url).toBe('https://e-hentai.org/favorites.php');
		expect(details.anonymous).toBe(false);
		expect(details.timeout).toBeGreaterThan(0);
		expect(details.data).toBeUndefined();
	});

	it('uses exhentai.org for ExHentai hosts', async () => {
		const request = vi.fn(async () => ({ status: 200, responseText: favoritesHtml(TEN_NAMES) }));
		const result = await fetchFavoriteCategories('exhentai.org', { request });
		expect(result.ok).toBe(true);
		expect(request.mock.calls[0][0].url).toBe('https://exhentai.org/favorites.php');
	});

	it('reports not-logged-in for login pages and unavailable for pages without categories', async () => {
		const loginRequest = vi.fn(async () => ({ status: 200, responseText: LOGIN_HTML }));
		expect(await fetchFavoriteCategories('e-hentai.org', { request: loginRequest })).toMatchObject({ ok: false, reason: 'not-logged-in', status: 200 });
		const emptyRequest = vi.fn(async () => ({ status: 200, responseText: '<html><body>Sad Panda</body></html>' }));
		expect(await fetchFavoriteCategories('exhentai.org', { request: emptyRequest })).toMatchObject({ ok: false, reason: 'unavailable', status: 200 });
	});

	it('reports HTTP failures and network rejections without throwing', async () => {
		const httpRequest = vi.fn(async () => ({ status: 500, responseText: '' }));
		expect(await fetchFavoriteCategories('e-hentai.org', { request: httpRequest })).toMatchObject({ ok: false, reason: 'http', status: 500 });
		const networkRequest = vi.fn(async () => { throw Object.assign(new Error('offline'), { kind: 'error' }); });
		const result = await fetchFavoriteCategories('e-hentai.org', { request: networkRequest });
		expect(result).toMatchObject({ ok: false, reason: 'network' });
		expect(result.error.message).toBe('offline');
	});
});

describe('addGalleryToFavorites', () => {
	it('posts favcat, empty favnote, apply and update to the gallery popup endpoint', async () => {
		const request = vi.fn(async () => ({ status: 200, responseText: '<html><body>fi.title = \'Action\';</body></html>' }));
		const result = await addGalleryToFavorites(makeItem(), 3, { request });
		expect(result).toMatchObject({ kind: 'ok', status: 200 });
		expect(request).toHaveBeenCalledTimes(1);
		const details = request.mock.calls[0][0];
		expect(details.method).toBe('POST');
		expect(details.url).toBe('https://e-hentai.org/gallerypopups.php?gid=12345&t=abcdef0123&act=addfav');
		expect(details.headers).toEqual({ 'Content-Type': 'application/x-www-form-urlencoded' });
		expect(details.data).toBe('favcat=3&favnote=&apply=Add+to+Favorites&update=1');
		expect(details.anonymous).toBe(false);
		expect(details.timeout).toBeGreaterThan(0);
	});

	it('treats already-favorited responses as success without retrying', async () => {
		const request = vi.fn(async () => ({ status: 200, responseText: '<html><body>This gallery is already in your favorites.</body></html>' }));
		const result = await addGalleryToFavorites(makeItem(), 0, { request });
		expect(result).toMatchObject({ kind: 'already', status: 200 });
		expect(request).toHaveBeenCalledTimes(1);
	});

	it('does not retry login pages', async () => {
		const request = vi.fn(async () => ({ status: 200, responseText: LOGIN_HTML }));
		const result = await addGalleryToFavorites(makeItem(), 0, { request });
		expect(result).toMatchObject({ kind: 'not-logged-in', status: 200 });
		expect(request).toHaveBeenCalledTimes(1);
	});

	it('retries once on network errors and succeeds on the second attempt', async () => {
		let calls = 0;
		const request = vi.fn(async () => {
			calls++;
			if (calls === 1) throw Object.assign(new Error('offline'), { kind: 'error' });
			return { status: 200, responseText: '<html><body>ok</body></html>' };
		});
		const result = await addGalleryToFavorites(makeItem(), 2, { request, retryDelayMs: 0 });
		expect(result).toMatchObject({ kind: 'ok', status: 200 });
		expect(request).toHaveBeenCalledTimes(2);
		expect(request.mock.calls[1][0]).toEqual(request.mock.calls[0][0]);
	});

	it('fails after one retry when the network keeps failing', async () => {
		const request = vi.fn(async () => { throw Object.assign(new Error('timeout'), { kind: 'timeout' }); });
		const result = await addGalleryToFavorites(makeItem(), 2, { request, retryDelayMs: 0 });
		expect(result).toMatchObject({ kind: 'error', reason: 'network', network: true });
		expect(result.error.message).toBe('timeout');
		expect(request).toHaveBeenCalledTimes(2);
	});

	it('retries HTTP 5xx once and does not retry HTTP 4xx', async () => {
		let calls = 0;
		const flaky = vi.fn(async () => {
			calls++;
			if (calls === 1) return { status: 503, responseText: '' };
			return { status: 200, responseText: '<html><body>ok</body></html>' };
		});
		expect(await addGalleryToFavorites(makeItem(), 0, { request: flaky, retryDelayMs: 0 })).toMatchObject({ kind: 'ok' });
		expect(flaky).toHaveBeenCalledTimes(2);
		const serverError = vi.fn(async () => ({ status: 500, responseText: '' }));
		expect(await addGalleryToFavorites(makeItem(), 0, { request: serverError, retryDelayMs: 0 })).toMatchObject({ kind: 'error', reason: 'http', status: 500 });
		expect(serverError).toHaveBeenCalledTimes(2);
		const forbidden = vi.fn(async () => ({ status: 403, responseText: '' }));
		expect(await addGalleryToFavorites(makeItem(), 0, { request: forbidden, retryDelayMs: 0 })).toMatchObject({ kind: 'error', reason: 'http', status: 403 });
		expect(forbidden).toHaveBeenCalledTimes(1);
	});

	it('does not retry aborted requests or site errors', async () => {
		const aborted = vi.fn(async () => { throw Object.assign(new Error('aborted'), { kind: 'abort' }); });
		expect(await addGalleryToFavorites(makeItem(), 0, { request: aborted, retryDelayMs: 0 })).toMatchObject({ kind: 'error', reason: 'network', network: true });
		expect(aborted).toHaveBeenCalledTimes(1);
		const siteError = vi.fn(async () => ({ status: 200, responseText: '<p>You have reached the maximum number of favorites.</p>' }));
		expect(await addGalleryToFavorites(makeItem(), 0, { request: siteError, retryDelayMs: 0 })).toMatchObject({ kind: 'error', reason: 'site', retryable: false });
		expect(siteError).toHaveBeenCalledTimes(1);
	});

	it('honors maxRetries: 0', async () => {
		const request = vi.fn(async () => { throw Object.assign(new Error('offline'), { kind: 'error' }); });
		const result = await addGalleryToFavorites(makeItem(), 0, { request, maxRetries: 0, retryDelayMs: 0 });
		expect(result).toMatchObject({ kind: 'error', reason: 'network', network: true });
		expect(request).toHaveBeenCalledTimes(1);
	});
});
