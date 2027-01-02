import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseImageLimits, parseExHentaiStatus, parseResolutionSetting } from '../src/core/parse/limits.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');

describe('parseImageLimits', () => {
  it('parses limits and donator power', () => {
    expect(parseImageLimits(fixture('home-limits.html'))).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: 12.5,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses suspended accounts', () => {
    expect(parseImageLimits(fixture('home-suspended.html'))).toEqual({
      suspended: true,
      ipBanned: false,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: null,
      restricted: false,
    });
  });

  it('parses IP bans and their remaining expiry time', () => {
    expect(parseImageLimits(fixture('home-ip-banned.html'))).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 9000,
      mode: null,
      restricted: false,
    });
  });

  it('parses IP ban expiry in minutes and seconds', () => {
    const html = '<p>Your IP address has been temporarily banned. The ban expires in 59 minutes and 59 seconds.</p>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 3599,
      mode: null,
      restricted: false,
    });
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 45 seconds.').ipBanExpiresIn).toBe(45);
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 1 hour.').ipBanExpiresIn).toBe(3600);
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 1 hour, 2 minutes and 3 seconds.').ipBanExpiresIn).toBe(3723);
  });

  it('returns null expiry when an IP ban has no expiry text', () => {
    const html = '<p>Your IP address has been temporarily banned.</p>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: null,
      restricted: false,
    });
  });

  it('marks limits without donator power as incomplete', () => {
    const html = 'You are currently at <strong>10</strong> towards your limit of <strong>100</strong>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 10,
      total: 100,
      donatorPower: null,
      complete: false,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses new account-based limits without donator power as complete', () => {
    expect(parseImageLimits(fixture('home-account-limits.html'))).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 0,
      total: 50000,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses new account-based plain text limits with donator power', () => {
    const html = 'You are currently at 1,234 towards your account limit of 50,000.<table><tr><td>Donations</td><td>12.5</td></tr></table>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 50000,
      donatorPower: 12.5,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses IP-based limits without restrictions', () => {
    expect(parseImageLimits(fixture('home-ip-limits.html'))).toEqual({
      suspended: false,
      ipBanned: false,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'ip',
      restricted: false,
    });
  });

  it('parses IP-based restricted limits', () => {
    expect(parseImageLimits(fixture('home-ip-restricted.html'))).toEqual({
      suspended: false,
      ipBanned: false,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'ip',
      restricted: true,
    });
  });

  it('detects IP-based restrictions from 1280 or high-resolution text', () => {
    expect(parseImageLimits('You are currently using IP-based limits. Your IP is restricted to 1280x images.')).toMatchObject({ mode: 'ip', restricted: true });
    expect(parseImageLimits('Due to a high request rate, your IP is currently restricted to lower-resolution images.')).toMatchObject({ mode: 'ip', restricted: true });
    expect(parseImageLimits('No restrictions are currently in effect.').restricted).toBe(false);
    expect(parseImageLimits('No restrictions are currently in effect.').mode).toBe('ip');
  });

  it('parses translated account limits and donator power', () => {
    const html = '您当前已使用 <strong>1,234</strong>，上限为 <strong>5,000</strong>。<table><tr><td>捐赠</td><td>12.5</td></tr></table>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: 12.5,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses translated account limits without donator power as complete', () => {
    const html = '您当前已使用 1,234，账号上限为 5,000';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses translated IP-based limits', () => {
    expect(parseImageLimits('当前 IP 限制：无限制')).toMatchObject({ mode: 'ip', restricted: false });
    expect(parseImageLimits('您的 IP 当前受限，仅可查看 1280x 图片')).toMatchObject({ mode: 'ip', restricted: true });
  });

  it('parses translated suspended accounts and IP bans', () => {
    expect(parseImageLimits('您的账号已被暂停')).toMatchObject({ suspended: true, ipBanned: false });
    expect(parseImageLimits('您的 IP 地址已被暂时封禁。封禁将在 59 分钟 59 秒后解除。')).toMatchObject({
      suspended: false,
      ipBanned: true,
      ipBanExpiresIn: 3599,
    });
  });

  it('parses EhSyringe-translated account limits and donator power', () => {
    const html = '当前：<strong>1,234</strong>，账户限制为 <strong>5,000</strong>。<table><tr><td>捐赠</td><td>12.5</td></tr></table>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: 12.5,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
    expect(parseImageLimits('当前：1,234，账户限制为 5,000。')).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
    });
  });

  it('parses EhSyringe-translated IP limit phrases', () => {
    expect(parseImageLimits('您当前使用的是基于 IP 的限制，目前没有任何限制生效。')).toMatchObject({ mode: 'ip', restricted: false });
    expect(parseImageLimits('由于请求频率过高，您的 IP 目前只能查看低分辨率图像。')).toMatchObject({ mode: 'ip', restricted: true });
    expect(parseImageLimits('由于批量下载器的滥用，高分辨率图像可能会受到限制。')).toMatchObject({ mode: 'ip', restricted: true });
  });

  it('parses EhSyringe-translated IP ban text and expiry', () => {
    const html = '由于请求速率过高，此 IP 地址已被暂时封禁。这可能意味着您正在使用自动镜像/采集软件，或与某人共享 IP 地址。封禁将在 1 小时 2 分钟后解除。';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 3720,
      mode: null,
      restricted: false,
    });
  });

  it('parses translated suspended accounts with account wording', () => {
    expect(parseImageLimits('您的账户已被暂停')).toMatchObject({ suspended: true, ipBanned: false });
  });

  it('returns null when no limits are present', () => {
    expect(parseImageLimits('<html><body>nothing</body></html>')).toBeNull();
    expect(parseImageLimits('')).toBeNull();
    expect(parseImageLimits(undefined)).toBeNull();
  });

  it('prefers suspended over IP ban', () => {
    const html = 'as your account has been suspended. Your IP address has been temporarily banned.';
    expect(parseImageLimits(html).suspended).toBe(true);
    expect(parseImageLimits(html).ipBanned).toBe(false);
  });

  it('parses negative donator power', () => {
    const html =
      'You are currently at <strong>0</strong> towards your limit of <strong>100</strong>' +
      '<td>Donations</td><td>-2.5</td>';
    expect(parseImageLimits(html).donatorPower).toBe(-2.5);
  });

  it('parses "This IP address has been temporarily banned" ban text with remaining time', () => {
    const html = 'This IP address has been temporarily banned due to an excessive request rate. The ban expires in 23 hours and 45 minutes.';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 85500,
      mode: null,
      restricted: false,
    });
  });
});

describe('parseExHentaiStatus', () => {
  it('parses IP ban text from exhentai.org with remaining time', () => {
    const html = 'This IP address has been temporarily banned due to an excessive request rate. The ban expires in 23 hours and 45 minutes.';
    expect(parseExHentaiStatus(html)).toEqual({
      ok: true,
      ipBanned: true,
      ipBanExpiresIn: 85500,
      mode: null,
      restricted: false,
      cur: null,
      total: null,
      donatorPower: null,
    });
  });

  it('treats login pages and empty responses as fetch failures', () => {
    expect(parseExHentaiStatus('<html><body><p>This page requires you to log on.</p></body></html>')).toEqual({ ok: false, reason: 'login' });
    expect(parseExHentaiStatus('<form id="ipb_login_form"><input name="username"></form>')).toEqual({ ok: false, reason: 'login' });
    expect(parseExHentaiStatus('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseExHentaiStatus('   \n\t ')).toEqual({ ok: false, reason: 'empty' });
    expect(parseExHentaiStatus(undefined)).toEqual({ ok: false, reason: 'empty' });
  });

  it('treats a normal page without an Image Limits block as normal even if it mentions 1280 or restricted elsewhere', () => {
    const html = `<!DOCTYPE html><html><body>
      <div id="frontpage"><h1>ExHentai</h1>
        <div class="itg"><a href="/g/1/x/">1280x restricted gallery title</a></div>
        <div class="homebox"><h2>News</h2><p>High-resolution images can be limited, 1280x previews are currently restricted.</p></div>
      </div>
    </body></html>`;
    expect(parseExHentaiStatus(html)).toEqual({
      ok: true,
      ipBanned: false,
      ipBanExpiresIn: null,
      mode: null,
      restricted: false,
      cur: null,
      total: null,
      donatorPower: null,
    });
  });

  it('parses the Image Limits block on a normal page without false restrictions from the rest of the page', () => {
    const html = `<!DOCTYPE html><html><body>
      <div class="homebox"><h2>News</h2><p>1280x restricted notice outside the block</p></div>
      <div class="homebox"><h2>Image Limits</h2>
        <p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. No restrictions are currently in effect.</p>
      </div>
      <div class="homebox"><h2>Donations</h2><p>1280x restricted</p></div>
    </body></html>`;
    expect(parseExHentaiStatus(html)).toEqual({
      ok: true,
      ipBanned: false,
      ipBanExpiresIn: null,
      mode: 'ip',
      restricted: false,
      cur: null,
      total: null,
      donatorPower: null,
    });
  });

  it('parses IP restriction inside the Image Limits block', () => {
    const html = `<div class="homebox"><h2>Image Limits</h2><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. Due to a high request rate, your IP is currently restricted to lower-resolution images.</p></div>`;
    expect(parseExHentaiStatus(html)).toEqual({
      ok: true,
      ipBanned: false,
      ipBanExpiresIn: null,
      mode: 'ip',
      restricted: true,
      cur: null,
      total: null,
      donatorPower: null,
    });
  });

  it('parses account quota inside the Image Limits block including nested divs', () => {
    const html = `<div class="homebox"><h2>Image Limits</h2><div class="inner"><p>You are currently at <strong>1,234</strong> towards your account limit of <strong>5,000</strong>.</p></div></div>`;
    expect(parseExHentaiStatus(html)).toEqual({
      ok: true,
      ipBanned: false,
      ipBanExpiresIn: null,
      mode: 'account',
      restricted: false,
      cur: 1234,
      total: 5000,
      donatorPower: null,
    });
  });

  it('reports an incomplete account limits block as a parse failure', () => {
    const html = `<div class="homebox"><h2>Image Limits</h2><p>You are currently at <strong>10</strong> towards your limit of <strong>20</strong>.</p></div>`;
    expect(parseExHentaiStatus(html)).toEqual({ ok: false, reason: 'parse' });
  });
});

describe('parseResolutionSetting', () => {
  it('parses checked options and MPV availability', () => {
    expect(parseResolutionSetting(fixture('uconfig.html'))).toEqual({
      withoutHentaiAtHome: 1,
      resolution: 2,
      originalImages: 1,
      mpvAvailable: true,
    });
  });

  it('defaults to zeros and false when nothing is checked', () => {
    expect(parseResolutionSetting('<html><body></body></html>')).toEqual({
      withoutHentaiAtHome: 0,
      resolution: 0,
      originalImages: 0,
      mpvAvailable: false,
    });
  });

  it('handles empty and undefined input', () => {
    expect(parseResolutionSetting('')).toEqual({
      withoutHentaiAtHome: 0,
      resolution: 0,
      originalImages: 0,
      mpvAvailable: false,
    });
    expect(parseResolutionSetting(undefined).mpvAvailable).toBe(false);
  });

  it('detects MPV availability via name="qb"', () => {
    expect(parseResolutionSetting('<button name="qb">Queue</button>').mpvAvailable).toBe(true);
    expect(parseResolutionSetting('<button name="qbx">Queue</button>').mpvAvailable).toBe(false);
  });
});
