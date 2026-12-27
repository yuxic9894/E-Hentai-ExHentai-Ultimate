import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');
const mainSource = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');

describe('styles.css extraction', () => {
  it('is imported as text by main.js instead of an inline CSS string', () => {
    expect(mainSource).toContain("import ehDownloadStyle from './ui/styles.css';");
    expect(mainSource).not.toContain('@-webkit-keyframes progress');
    expect(mainSource).not.toContain('.ehD-box { margin: 16px auto 20px');
    expect(mainSource).toContain('ehDownloadStylesheet.textContent = ehDownloadStyle;');
  });

  it('keeps the sticky pause button rule', () => {
    expect(css).toContain('.ehD-pause { position: sticky; bottom: 0; display: block; }');
  });

  it('removes legacy -moz-/-ms-/-o- prefixes and unnecessary -webkit- prefixes', () => {
    expect(css).not.toMatch(/-(moz|ms|o)-/i);
    const webkitTokens = Array.from(new Set(css.match(/-webkit-[a-z-]+/gi) || [])).sort();
    expect(webkitTokens).toEqual([
      '-webkit-appearance',
      '-webkit-font-smoothing',
      '-webkit-progress-bar',
      '-webkit-progress-value',
      '-webkit-tap-highlight-color',
      '-webkit-text-fill-color',
      '-webkit-user-select',
    ]);
  });

  it('defines Pawchive light/dark design tokens and theme selectors', () => {
    expect(css).toContain('--bg-window: #ffffff;');
    expect(css).toContain('--bg-window: #1c1c1e;');
    expect(css).toContain('--accent: #0a66d8;');
    expect(css).toContain('--accent: #6baeff;');
    expect(css).toContain('--font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC"');
    expect(css).toContain('--font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;');
    expect(css).toContain('html[data-ehd-theme="dark"] .ehD-box');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('html:not([data-ehd-theme="light"]) .ehD-box');
  });

  it('uses CSS variables for layout sizes and panel colors', () => {
    for (const variable of [
      '--ehd-box-width',
      '--ehd-setting-width',
      '--ehd-setting-height',
      '--ehd-setting-content-height',
      '--ehd-dialog-width',
      '--ehd-dialog-height',
      '--ehd-status-bottom',
      '--ehd-force-tips-bottom',
      '--ehd-progress-column-width',
      '--ehd-progress-width',
      '--ehd-panel-background',
      '--ehd-body-background',
    ]) {
      expect(css, `defines ${variable}`).toContain(`${variable}:`);
    }
    expect(css).toMatch(/\.ehD-dialog\s*\{[^}]*height:\s*var\(--ehd-dialog-height\)/);
    expect(css).toMatch(/\.ehD-box\s*\{[^}]*width:\s*var\(--ehd-box-width\)/);
    expect(css).toMatch(/\.ehD-status\s*\{[^}]*bottom:\s*var\(--ehd-status-bottom\)/);
    expect(css).toMatch(/\.ehD-dialog \.ehD-force-download-tips\s*\{[^}]*bottom:\s*var\(--ehd-force-tips-bottom\)/);
  });

  it('falls back to the default background when body background is transparent', () => {
    expect(mainSource).toContain("bodyBackground === 'transparent'");
    expect(mainSource).toContain('rgba\\(0,\\s*0,\\s*0,\\s*0\\)');
    expect(mainSource).toContain("ehDownloadBox.style.setProperty('--ehd-body-background', bodyBackground);");
  });
});

describe('mobile hover-only interactions', () => {
  it('shows the row abort action without hover on touch devices', () => {
    expect(css).toContain('@media (hover: none), (pointer: coarse)');
    expect(css).toContain('.ehD-pt-status[data-inited-abort] .ehD-pt-abort { display: inline; }');
    expect(css).toContain('.ehD-pt-status[data-inited-abort] .ehD-pt-status-text { display: inline; }');
  });

  it('keeps the force download tips visible and clickable on touch devices', () => {
    expect(css).toContain('.ehD-dialog .ehD-force-download-tips { opacity: 1; pointer-events: auto; }');
  });

  it('makes the status bar keyboard accessible', () => {
    expect(mainSource).toContain("ehDownloadStatus.setAttribute('role', 'button');");
    expect(mainSource).toContain("ehDownloadStatus.setAttribute('tabindex', '0');");
    expect(mainSource).toContain("event.key === 'Enter' || event.key === ' '");
  });
});
