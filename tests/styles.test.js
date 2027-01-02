import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');
const listingCss = readFileSync(resolve(process.cwd(), 'src/ui/listing-style.css'), 'utf8');
const widgetSource = readFileSync(resolve(process.cwd(), 'src/ui/widget.js'), 'utf8');
const constantsSource = readFileSync(resolve(process.cwd(), 'src/core/constants.js'), 'utf8');
const mainSource = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');
const listingButtonsSource = readFileSync(resolve(process.cwd(), 'src/ui/listing-buttons.js'), 'utf8');
const panelSettingsSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-settings.js'), 'utf8');
const panelListSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-list.js'), 'utf8');
const panelDetailSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-detail.js'), 'utf8');
const panelCurrentSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-current.js'), 'utf8');
const panelListingSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-listing.js'), 'utf8');
const panelLogSource = readFileSync(resolve(process.cwd(), 'src/ui/panel-log.js'), 'utf8');
const iconsSource = readFileSync(resolve(process.cwd(), 'src/ui/icons.js'), 'utf8');
const saveSource = readFileSync(resolve(process.cwd(), 'src/core/zip/save.js'), 'utf8');
const addFlowSource = readFileSync(resolve(process.cwd(), 'src/ui/add-flow.js'), 'utf8');

describe('styles.css (v2 Shadow DOM widget)', () => {
  it('is imported as text by widget.js and injected into the shadow root', () => {
    expect(widgetSource).toContain("import ehDownloadStyle from './styles.css';");
    expect(widgetSource).toContain("shadow.innerHTML = '<style>' + ehDownloadStyle + '</style>");
    expect(mainSource).not.toContain('ehDownloadBox');
    expect(mainSource).not.toContain('ehDownloadDialog');
  });

  it('defines light/dark tokens on :host and :host([data-theme="dark"])', () => {
    expect(css).toContain('--bg-window: #ffffff;');
    expect(css).toContain('--bg-window: #1c1c1e;');
    expect(css).toContain('--accent: #0a66d8;');
    expect(css).toContain('--accent: #6baeff;');
    expect(css).toContain(':host([data-theme="dark"])');
    expect(css).toContain('--font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC"');
    expect(css).toContain('--font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;');
    expect(css).toContain('--ease-out: cubic-bezier(0.23, 1, 0.32, 1);');
    expect(css).toContain('--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);');
    expect(css).toContain('--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);');
    expect(css).toContain('--shadow-window:');
    expect(css).toContain('--shadow-control:');
  });

  it('keeps the panel geometry, uniform height and fixed footer outside the scroll area', () => {
    expect(css).toContain('width: min(480px, calc(100% - 32px));');
    expect(css).toContain('height: min(680px, calc(100% - 32px));');
    expect(css).toContain('max-height: calc(100% - 32px);');
    expect(css).toMatch(/\.ehD-panel-scroll\s*\{[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ehD-list-foot\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-panel-footer\s*\{[^}]*flex:\s*none/);
    expect(css).not.toContain('.ehD-list-foot .ehD-helper');
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{\s*\.ehD-panel\s*\{[^}]*width:\s*calc\(100% - 16px\);\s*height:\s*calc\(100% - 16px\);/);
    expect(widgetSource).toContain("footer = renderListFooter(ctx)");
    expect(widgetSource).toContain("var splitScrollActive = (ctx.tab === 'list' && ctx.splitMode) || (ctx.tab === 'current' && ctx.scenario === 'listing' && ctx.listingSplitMode);");
    expect(widgetSource).toContain("var galleryCurrent = ctx.tab === 'current' && ctx.scenario === 'gallery';");
    expect(widgetSource).toContain("var galleryList = ctx.tab === 'list' && ctx.scenario === 'gallery';");
    expect(widgetSource).toContain("var scrollClass = 'ehD-panel-scroll' + (splitScrollActive ? ' ehD-panel-scroll--split' : '') + (galleryCurrent ? ' ehD-panel-scroll--gallery' : '') + (galleryList ? ' ehD-panel-scroll--gallery-list' : '');");
    expect(widgetSource).toContain("'<div class=\"' + scrollClass + '\" id=\"ehd-tabpanel\"");
  });

  it('scales expanded panel contents proportionally instead of widening the layout', () => {
    expect(css).toMatch(/\.ehD-panel--expanded\s*\{[^}]*width:\s*min\(calc\(480px \* var\(--ehd-panel-zoom,\s*1\.25\)\),\s*calc\(100% - 32px\)\);[^}]*height:\s*min\(calc\(680px \* var\(--ehd-panel-zoom,\s*1\.25\)\),\s*85vh,\s*calc\(100% - 32px\)\);[^}]*border-radius:\s*calc\(12px \* var\(--ehd-panel-zoom,\s*1\.25\)\)/);
    expect(css).toMatch(/\.ehD-panel--expanded > \*\s*\{\s*zoom:\s*var\(--ehd-panel-zoom,\s*1\.25\);\s*\}/);
    expect(css).not.toContain('.ehD-panel--expanded .ehD-split');
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-panel--expanded\s*\{[^}]*width:\s*calc\(100% - 16px\);[^}]*height:\s*calc\(100% - 16px\);[^}]*border-radius:\s*12px/);
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-panel--expanded > \*\s*\{\s*zoom:\s*1;\s*\}/);
    expect(widgetSource).toContain("data-action=\"toggle-expand\"");
    expect(widgetSource).toContain("icon(ctx.panelExpanded ? 'restore' : 'maximize')");
    expect(widgetSource).toContain('--ehd-panel-zoom');
    expect(widgetSource).toContain('panelExpandZoom');
    expect(widgetSource).toContain("PANEL_EXPAND_ZOOMS.indexOf(el.dataset.value) >= 0 ? el.dataset.value : DEFAULT_SETTINGS['panel-expand-zoom']");
    expect(widgetSource).toContain("saveSettingsPatch({ 'panel-expand-zoom': expandZoomValue }, ['panel-expand-zoom'])");
    expect(panelSettingsSource).toContain("key: 'panel-expand-zoom'");
    expect(panelSettingsSource).toContain("action: 'set-panel-expand-zoom'");
    expect(panelSettingsSource).toContain("options: [['1.25', 's.panel-expand-zoom.1.25'], ['1.5', 's.panel-expand-zoom.1.5']]");
  });

  it('supports panel dragging and four-corner docking with matching launcher corners', () => {
    expect(css).toMatch(/\.ehD-panel\[data-dock="tl"\]\s*\{[^}]*left:\s*16px;[^}]*right:\s*auto;[^}]*top:\s*16px;[^}]*bottom:\s*auto;[^}]*transform-origin:\s*top left/);
    expect(css).toMatch(/\.ehD-panel\[data-dock="tr"\]\s*\{[^}]*left:\s*auto;[^}]*right:\s*16px;[^}]*top:\s*16px;[^}]*bottom:\s*auto;[^}]*transform-origin:\s*top right/);
    expect(css).toMatch(/\.ehD-panel\[data-dock="bl"\]\s*\{[^}]*left:\s*16px;[^}]*right:\s*auto;[^}]*top:\s*auto;[^}]*bottom:\s*16px;[^}]*transform-origin:\s*bottom left/);
    expect(css).toMatch(/\.ehD-panel\[data-dock="br"\]\s*\{[^}]*left:\s*auto;[^}]*right:\s*16px;[^}]*top:\s*auto;[^}]*bottom:\s*16px;[^}]*transform-origin:\s*bottom right/);
    for (const dock of ['tl', 'tr', 'bl', 'br']) {
      expect(css, dock).toMatch(new RegExp('\\.ehD-launcher\\[data-dock="' + dock + '"\\]\\s*\\{[^}]*transform-origin:'));
    }
    expect(css).toMatch(/\.ehD-panel-header\s*\{[^}]*cursor:\s*grab;[^}]*-webkit-user-select:\s*none;\s*user-select:\s*none;[^}]*touch-action:\s*none/);
    expect(css).toMatch(/\.ehD-panel--dragging\s*\{[^}]*animation:\s*none;[^}]*-webkit-user-select:\s*none;\s*user-select:\s*none;\s*cursor:\s*grabbing/);
    expect(css).toMatch(/\.ehD-panel--dragging \.ehD-panel-header,\s*\.ehD-panel--dragging \.ehD-panel-header \*\s*\{\s*cursor:\s*grabbing;\s*\}/);
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-panel\[data-dock="tl"\]\s*\{[^}]*left:\s*8px;[^}]*top:\s*8px/);
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-launcher\[data-dock="br"\]\s*\{[^}]*right:\s*8px;[^}]*bottom:\s*8px/);
    expect(widgetSource).toContain("data-dock=\"' + dock + '\"");
    expect(widgetSource).toContain("t('panel.drag')");
    expect(widgetSource).toContain("saveSettingsPatch({ 'panel-dock': dock }, ['panel-dock'])");
    expect(widgetSource).toContain('resolvePanelDock');
    expect(widgetSource).toContain('clampPanelPosition');
  });

  it('styles split nav cover thumbnails and the page viewer overlay', () => {
    expect(css).toMatch(/\.ehD-split-item-cover\s*\{[^}]*width:\s*32px;\s*height:\s*40px/);
    expect(css).toMatch(/\.ehD-split-item\s*\{[^}]*flex-direction:\s*row/);
    expect(css).toMatch(/\.ehD-split-thumb-btn\s*\{[^}]*cursor:\s*zoom-in/);
    for (const selector of ['.ehD-viewer', '.ehD-viewer-backdrop', '.ehD-viewer-panel', '.ehD-viewer-head', '.ehD-viewer-actions', '.ehD-viewer-mode', '.ehD-viewer-reading', '.ehD-viewer-add', '.ehD-viewer-immersive', '.ehD-viewer-immersive-exit', '.ehD-viewer--immersive', '.ehD-viewer-gallery', '.ehD-viewer-page', '.ehD-viewer-body', '.ehD-viewer-stage', '.ehD-viewer-img', '.ehD-viewer-nav', '.ehD-viewer-foot', '.ehD-viewer-hint', '.ehD-viewer-strip', '.ehD-viewer-strip-track', '.ehD-viewer-strip-page', '.ehD-viewer-strip-thumb', '.ehD-viewer-strip-thumb-loading', '.ehD-viewer-strip-num', '.ehD-viewer-strip-cover', '.ehD-viewer-strip-cover-sprite', '.ehD-viewer-strip-empty--loading', '.ehD-viewer-strip-empty--error', '.ehD-viewer-full-img', '.ehD-viewer-full-status', '.ehD-viewer-full-pill', '.ehD-viewer-full-status--error', '.ehD-viewer-fallback-badge', '.ehD-viewer-resolution']) {
      expect(css, selector).toContain(selector);
    }
    expect(css).toMatch(/\.ehD-viewer\s*\{[^}]*position:\s*fixed;[^}]*inset:\s*0;[^}]*z-index:\s*46/);
    expect(css).not.toContain('.ehD-viewer-sprite');
    expect(css).not.toContain('.ehD-viewer-flow-sprite');
    expect(widgetSource).not.toContain('ehD-viewer-sprite');
    expect(widgetSource).not.toContain('ehD-viewer-flow-sprite');
    expect(widgetSource).not.toContain('flowSpriteHtml');
    expect(widgetSource).not.toContain('syncViewerSpriteSize');
    expect(widgetSource).not.toContain("imageMode !== 'sprite'");
    expect(mainSource).not.toContain("mode === 'sprite'");
    expect(mainSource).not.toContain("viewerImageMode !== 'sprite'");
    expect(constantsSource).toContain("VIEWER_IMAGE_MODES = ['resample', 'full']");
    expect(css).toMatch(/\.ehD-viewer-add\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--accent-fill\)/);
    expect(css).toMatch(/\.ehD-toasts\s*\{[^}]*z-index:\s*50/);
    expect(css).toContain('.ehD-toasts--viewer');
    expect(widgetSource).toContain('data-action="toggle-gallery" data-gid=');
    expect(widgetSource).toContain('openViewer: openViewer');
    expect(widgetSource).toContain("toastsEl.classList.toggle('ehD-toasts--viewer', !!ui.viewer)");
    expect(widgetSource).toContain("t('viewer.nextGallery'");
    expect(css).toMatch(/\.ehD-viewer-img\s*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.ehD-viewer-strip-page\.is-current \.ehD-viewer-strip-thumb\s*\{[^}]*box-shadow:[^}]*var\(--accent\)/);
    expect(css).toMatch(/\.ehD-viewer-strip-page\.is-current \.ehD-viewer-strip-num\s*\{[^}]*color:\s*var\(--accent\)/);
    expect(widgetSource).toContain('VIEWER_STRIP_WINDOW');
    expect(widgetSource).toContain('VIEWER_STRIP_ALL_LIMIT');
    expect(widgetSource).toContain('VIEWER_STRIP_LAZY_NEIGHBORS');
    expect(widgetSource).toContain('data-sprite-url');
    expect(widgetSource).toContain('hydrateViewerStripSprites');
    expect(widgetSource).toContain('onViewerStripScroll');
    expect(widgetSource).toContain('IntersectionObserver');
    expect(widgetSource).toContain('activateStripSpriteThumb');
    expect(widgetSource).toContain('viewerPagesLoading');
    expect(widgetSource).toContain('blockViewerGallerySwitch');
    expect(widgetSource).toContain('data-action="viewer-pages-retry"');
    expect(widgetSource).toContain('data-action="viewer-full-retry"');
    expect(panelSettingsSource).toContain("action: 'set-viewer-image'");
    expect(panelSettingsSource).toContain("key: 'viewer-image'");
    expect(panelSettingsSource).toContain("default: 'resample'");
    expect(widgetSource).toContain("t('viewer.loadingSwitch')");
    expect(widgetSource).toContain("'viewer.full.loading'");
    expect(widgetSource).toContain("'viewer.resample.loading'");
    expect(widgetSource).toContain("'viewer.full.error'");
    expect(widgetSource).toContain("'viewer.resample.error'");
    expect(widgetSource).toContain("t('viewer.full.fallback')");
    expect(widgetSource).toContain('ehD-viewer-fallback-badge');
    expect(widgetSource).toContain('ehD-viewer-mode-label');
    expect(mainSource).toContain('createViewerImageCache');
    expect(mainSource).toContain('loadViewerFullImage');
    expect(mainSource).toContain('onViewerFullImageRetry');
    expect(mainSource).toContain('viewerImageCache');
    expect(constantsSource).toContain('VIEWER_IMAGE_CACHE_MAX_ENTRIES = 300');
    expect(constantsSource).toContain('VIEWER_IMAGE_CACHE_MAX_BYTES = 100 * 1024 * 1024');
    expect(mainSource).not.toContain('viewerImageCache.clear');
    expect(css).toMatch(/\.ehD-viewer-body\s*\{[^}]*justify-content:\s*space-between/);
    expect(css).toMatch(/\.ehD-viewer-stage\s*\{[^}]*position:\s*relative/);
    expect(css).toMatch(/\.ehD-viewer-stage\s*\{[^}]*flex:\s*none;[^}]*max-width:\s*100%;[^}]*max-height:\s*100%/);
    expect(css).toMatch(/\.ehD-viewer-full-img\s*\{[^}]*max-width:\s*100%;[^}]*max-height:\s*100%/);
    expect(widgetSource).toContain('<div class="ehD-viewer-stage" style="width:\' + stageW + \'px;height:\' + stageH + \'px">');
    expect(widgetSource).toContain('function estimateViewerStageSize()');
    expect(widgetSource).toContain('function measureViewerStageSize()');
    expect(widgetSource).toContain('function syncViewerStageSize()');
    expect(widgetSource).toContain('syncViewerStageSize();');
    expect(widgetSource).not.toContain('Math.min(720');
    expect(widgetSource).toContain('data-action="toggle-viewer-image"');
    expect(widgetSource).toContain("t('viewer.imageMode'");
    expect(widgetSource).toContain('VIEWER_IMAGE_MODES');
    expect(css).not.toMatch(/\.ehD-viewer-mode\[data-mode=/);
    expect(css).toMatch(/\.ehD-viewer-mode\s*\{[^}]*border:\s*1px solid var\(--border\)/);
    expect(css).toMatch(/\.ehD-viewer-mode\s*\{[^}]*background:\s*var\(--bg-window\)/);
    expect(css).toMatch(/\.ehD-viewer-mode:hover:not\(:disabled\)/);
    expect(css).toMatch(/\.ehD-icon-btn\s*\{[^}]*width:\s*32px;\s*height:\s*32px/);
    expect(css).toMatch(/\.ehD-viewer-mode\s*\{[^}]*width:\s*auto;\s*height:\s*32px;[^}]*padding:\s*0 8px;[^}]*border-radius:\s*999px/);
    expect(widgetSource).toContain('class="ehD-icon-btn ehD-viewer-mode"');
    expect(widgetSource).toContain('class="ehD-icon-btn ehD-viewer-add"');
    expect(widgetSource).toContain('class="ehD-icon-btn ehD-viewer-close"');
    expect(css).toMatch(/\.ehD-viewer-fallback-badge\s*\{[^}]*flex:\s*none;[^}]*display:\s*inline-flex;[^}]*white-space:\s*nowrap/);
    expect(css).not.toMatch(/\.ehD-viewer-fallback-badge\s*\{[^}]*position:\s*absolute/);
    expect(widgetSource).toContain('ehD-viewer-resolution');
    expect(css).toMatch(/\.ehD-viewer-resolution\s*\{[^}]*flex:\s*none;[^}]*white-space:\s*nowrap/);
    expect(css).toMatch(/\.ehD-viewer-resolution\s*\{[^}]*font-variant-numeric:\s*tabular-nums/);
    expect(css).toMatch(/\.ehD-viewer-name\s*\{[^}]*flex:\s*0 1 auto;[^}]*min-width:\s*0;[^}]*overflow:\s*hidden;[^}]*text-overflow:\s*ellipsis;[^}]*white-space:\s*nowrap/);
    expect(css).toMatch(/\.ehD-viewer--immersive \.ehD-viewer-head,\s*\.ehD-viewer--immersive \.ehD-viewer-strip,\s*\.ehD-viewer--immersive \.ehD-viewer-foot\s*\{\s*display:\s*none;\s*\}/);
    expect(css).toMatch(/\.ehD-viewer-immersive-exit\s*\{[^}]*position:\s*absolute;[^}]*top:\s*8px;[^}]*right:\s*8px/);
    expect(widgetSource).toContain('data-action="toggle-viewer-reading"');
    expect(widgetSource).toContain('data-action="toggle-viewer-immersive"');
    expect(widgetSource).toContain("saveSettingsPatch({ 'viewer-reading': nextReading }, ['viewer-reading'])");
    expect(widgetSource).toContain('ehD-viewer-immersive-exit');
    expect(widgetSource).toContain('ehD-viewer--immersive');
    expect(widgetSource).toContain('ehD-viewer-reading');
    expect(css).toMatch(/\.ehD-viewer-full-status\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.ehD-viewer-full-status--error \.ehD-viewer-full-pill\s*\{[^}]*flex-direction:\s*column/);
    expect(css).toMatch(/\.ehD-split-thumb--empty\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.ehD-viewer-strip-empty--error\s*\{[^}]*display:\s*inline-flex/);
    expect(css).toMatch(/\[data-sprite-url\]\.is-loaded \.ehD-viewer-strip-thumb-loading\s*\{[^}]*display:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-thumb-ph\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0/);
    expect(css).toMatch(/\.ehD-viewer-thumb-ph-bg\s*\{[^}]*filter:\s*blur\(14px\)/);
    expect(css).not.toMatch(/\.ehD-viewer-thumb-ph-bg\s*\{[^}]*transform:\s*scale/);
    expect(css).toMatch(/\.ehD-viewer-thumb-ph-bg img\s*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.ehD-viewer-strip-preview\s*\{[^}]*position:\s*fixed;[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-strip-preview-frame\s*\{[^}]*width:\s*160px;[^}]*height:\s*208px/);
    expect(widgetSource).toContain('viewerThumbPlaceholderHtml');
    expect(widgetSource).toContain('hydrateViewerThumbPlaceholders');
    expect(widgetSource).toContain('onStripPreviewOver');
    expect(widgetSource).toContain('onStripPreviewOut');
    expect(widgetSource).toContain('syncStripPreviewAfterRender');
    expect(widgetSource).toContain("shadow.addEventListener('mouseover', onStripPreviewOver)");
    expect(widgetSource).toContain("shadow.removeEventListener('mouseout', onStripPreviewOut)");
    expect(widgetSource).toContain('data-action="viewer-page"');
    expect(widgetSource).toContain('data-action="viewer-gallery-prev"');
    expect(widgetSource).toContain('data-action="viewer-gallery-next"');
    expect(widgetSource).toContain('centerViewerStrip');
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-viewer-hint\s*\{[^}]*display:\s*none/);
    expect(widgetSource).toContain("(ui.open ? renderPanelHtml(anim, ctx) : renderLauncherHtml(anim, ctx)) + renderViewerHtml(ctx)");
  });

  it('styles the double-click zoom layer and the continuous flow reader without zoom buttons', () => {
    for (const selector of ['.ehD-viewer-zoom-layer', '.ehD-viewer-foot-center', '.ehD-viewer-body--flow', '.ehD-viewer-flow', '.ehD-viewer-flow-page', '.ehD-viewer-flow-placeholder', '.ehD-viewer-flow-img']) {
      expect(css, selector).toContain(selector);
    }
    expect(css).toMatch(/\.ehD-viewer-zoom-layer\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0/);
    expect(css).toMatch(/\.ehD-viewer-zoom-layer\.is-zoomed\s*\{[^}]*cursor:\s*grab/);
    expect(css).toMatch(/\.ehD-viewer-zoom-layer\.is-dragging\s*\{[^}]*cursor:\s*grabbing/);
    expect(css).toMatch(/\.ehD-viewer-stage\s*\{[^}]*touch-action:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-flow\s*\{[^}]*overflow-y:\s*auto;[^}]*overflow-x:\s*auto/);
    expect(css).toMatch(/\.ehD-viewer-flow-page\s*\{[^}]*width:\s*calc\(100% \* var\(--ehd-viewer-zoom,\s*1\)\)/);
    expect(css).toMatch(/\.ehD-viewer-flow-img\s*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.ehD-viewer-body--flow\s*\{[^}]*padding:\s*0/);
    for (const selector of ['.ehD-viewer-zoom {', '.ehD-viewer-zoom-btn', '.ehD-viewer-zoom-toggle', '.ehD-viewer-zoom-value']) {
      expect(css, selector).not.toContain(selector);
    }
    expect(widgetSource).toContain('ehD-viewer-zoom-layer');
    expect(widgetSource).not.toContain('data-action="viewer-zoom-toggle"');
    expect(widgetSource).not.toContain('data-action="viewer-zoom-reset"');
    expect(widgetSource).not.toContain('data-action="viewer-zoom-in"');
    expect(widgetSource).not.toContain('data-action="viewer-zoom-out"');
    expect(widgetSource).not.toContain('ehD-viewer-zoom-value');
    expect(widgetSource).not.toContain('viewerZoomPercent');
    expect(widgetSource).toContain('function onViewerDblClick(event)');
    expect(widgetSource).toContain("shadow.addEventListener('dblclick', onViewerDblClick)");
    expect(widgetSource).toContain("shadow.removeEventListener('dblclick', onViewerDblClick)");
    expect(widgetSource).toContain("t('viewer.zoomHint')");
    expect(widgetSource).toContain('ehD-viewer-flow');
    expect(widgetSource).toContain('ehD-viewer-flow-page');
    expect(widgetSource).toContain('ehD-viewer-foot-center');
    expect(widgetSource).toContain('VIEWER_ZOOM_MIN');
    expect(widgetSource).toContain('VIEWER_ZOOM_MAX');
    expect(widgetSource).toContain('VIEWER_ZOOM_TOGGLE');
    expect(widgetSource).not.toContain('VIEWER_ZOOM_STEP');
    expect(widgetSource).toContain('VIEWER_ZOOM_WHEEL_K');
    expect(constantsSource).toContain('VIEWER_ZOOM_WHEEL_K');
    expect(widgetSource).toContain('onViewerWheel');
    expect(widgetSource).toContain("layerEl.addEventListener('wheel', onViewerWheel, { passive: false })");
    expect(widgetSource).toContain("layerEl.removeEventListener('wheel', onViewerWheel, { passive: false })");
    expect(widgetSource).not.toContain("shadow.addEventListener('wheel'");
    expect(widgetSource).not.toContain("shadow.removeEventListener('wheel'");
    expect(widgetSource).toContain("layerEl.addEventListener('touchstart', onViewerTouchStart, { passive: true })");
    expect(widgetSource).toContain("layerEl.addEventListener('touchmove', onViewerTouchMove, { passive: false })");
    expect(widgetSource).toContain("layerEl.addEventListener('touchend', onViewerTouchEnd, { passive: true })");
    expect(widgetSource).toContain("layerEl.addEventListener('touchcancel', onViewerTouchEnd, { passive: true })");
    expect(widgetSource).toContain("layerEl.addEventListener('touchmove', onListingUserScroll, { passive: true })");
    expect(widgetSource).toContain("layerEl.removeEventListener('touchstart', onViewerTouchStart, { passive: true })");
    expect(widgetSource).toContain("layerEl.removeEventListener('touchmove', onViewerTouchMove, { passive: false })");
    expect(widgetSource).toContain("layerEl.removeEventListener('touchend', onViewerTouchEnd, { passive: true })");
    expect(widgetSource).toContain("layerEl.removeEventListener('touchcancel', onViewerTouchEnd, { passive: true })");
    expect(widgetSource).toContain("layerEl.removeEventListener('touchmove', onListingUserScroll, { passive: true })");
    expect(widgetSource).not.toContain("shadow.addEventListener('touch");
    expect(widgetSource).not.toContain("shadow.removeEventListener('touch");
    expect(widgetSource).toContain('VIEWER_ZOOM_MIN_REACH');
    expect(constantsSource).toContain('VIEWER_ZOOM_MIN_REACH');
    expect(widgetSource).toContain('viewerZoomMaxScale');
    expect(widgetSource).toContain('onViewerTouchStart');
    expect(widgetSource).toContain('onViewerPointerDown');
    expect(widgetSource).toContain('syncViewerFlow');
    expect(widgetSource).toContain('captureFlowZoomAnchor');
    expect(widgetSource).toContain("action === 'set-viewer-reading'");
    expect(panelSettingsSource).toContain("key: 'viewer-reading'");
    expect(panelSettingsSource).toContain("key: 'viewer-zoom'");
    expect(panelSettingsSource).toContain("group: 'viewer'");
    expect(panelSettingsSource).toContain('settings.tab.viewer');
    expect(mainSource).toContain('getViewerFlowImages');
    expect(mainSource).toContain('viewer.flowImages');
  });

  it('styles the account status strip under the tabs with collapse animation and toggle', () => {
    for (const selector of ['.ehD-tabs-row', '.ehD-account-toggle', '.ehD-account-dot', '.ehD-account-strip', '.ehD-account-strip-inner', '.ehD-account-quota', '.ehD-account-ip', '.ehD-account-updated', '.ehD-account-refresh']) {
      expect(css, selector).toContain(selector);
    }
    expect(css).toMatch(/\.ehD-account-strip\s*\{[^}]*max-height:\s*32px;[^}]*transition:\s*max-height/);
    expect(css).toMatch(/\.ehD-account-strip\.is-collapsed\s*\{[^}]*max-height:\s*0;[^}]*opacity:\s*0/);
    expect(css).toMatch(/\.ehD-account-toggle\[aria-expanded="true"\]/);
    expect(css).toMatch(/\.ehD-account-toggle\s*\{[^}]*width:\s*34px;\s*height:\s*34px/);
    expect(css).toMatch(/\.ehD-account-toggle::before\s*\{[^}]*content:\s*'';[^}]*position:\s*absolute;[^}]*inset:\s*2px;[^}]*border-radius:\s*5px/);
    expect(css).toMatch(/\.ehD-account-toggle > \*\s*\{[^}]*position:\s*relative/);
    expect(css).toMatch(/\.ehD-account-toggle:hover::before\s*\{[^}]*background:\s*var\(--bg-hover\)/);
    expect(css).toMatch(/\.ehD-account-toggle\[aria-expanded="true"\]::before\s*\{[^}]*background:\s*var\(--accent-soft\)/);
    expect(css).toMatch(/\.ehD-account-toggle\[aria-expanded="true"\]:hover::before\s*\{[^}]*background:\s*var\(--accent-soft\)/);
    expect(css).not.toMatch(/\.ehD-account-toggle:hover\s*\{[^}]*background:\s*var\(--bg-hover\)/);
    expect(css).toMatch(/\.ehD-tab\s*\{[^}]*height:\s*28px/);
    expect(css).toMatch(/\.ehD-tabs\s*\{[^}]*padding:\s*2px;[^}]*border:\s*1px solid/);
    expect(css).toMatch(/\.ehD-account-ip\[data-tone="ok"\]/);
    expect(css).toMatch(/\.ehD-account-ip\[data-tone="warn"\]/);
    expect(css).toMatch(/\.ehD-account-ip\[data-tone="danger"\]/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.ehD-account-strip\s*\{[^}]*transition:\s*none/);
    expect(widgetSource).toContain('ACCOUNT_STRIP_AUTO_HIDE_MS');
    expect(constantsSource).toContain('ACCOUNT_STRIP_AUTO_HIDE_MS = 7000');
    expect(widgetSource).toContain('data-action="toggle-account-strip"');
    expect(widgetSource).toContain('data-action="refresh-limits"');
    expect(widgetSource).toContain('onRefreshLimits');
    expect(widgetSource).toContain('mouseenter');
    expect(widgetSource).toContain('focusin');
    expect(widgetSource).toContain("t('account.ip.bannedRemaining'");
    expect(widgetSource).toContain("t('account.quota.ip')");
    expect(widgetSource).toContain("t('account.ip.restricted')");
    expect(widgetSource).toContain("t('account.fetchFailedCache'");
    expect(widgetSource).toContain('accountFetchFailed');
    expect(css).toMatch(/\.ehD-account-fetch-error\s*\{[^}]*color:\s*var\(--warning\)/);
    expect(widgetSource).toContain("limits.mode === 'ip'");
    expect(widgetSource).toContain("panel.addEventListener('mouseenter'");
    expect(widgetSource).toContain("panel.addEventListener('mouseleave'");
    expect(widgetSource).toContain("icon('user')");
    expect(mainSource).toContain('ipBanExpiresAt');
    expect(mainSource).toContain('onRefreshLimits');
    expect(mainSource).toContain("mode: 'ip'");
    expect(mainSource).toContain('restricted');
    expect(mainSource).toContain('lastFetchOk');
    expect(mainSource).toContain('markLimitsFailure');
  });

  it('flushes settings and download list on page hide and re-syncs settings from storage', () => {
    expect(mainSource).toContain('flushSetting');
    expect(mainSource).toContain("addEventListener('pagehide'");
    expect(mainSource).toContain('flushPersistence');
    expect(mainSource).toContain('reloadSettingFromStorage');
    expect(mainSource).toContain('widget.syncSettings');
    expect(mainSource).toContain('changedKeys');
    expect(mainSource).toContain('downloadList.flush');
    expect(widgetSource).toContain('keepDraft');
    expect(widgetSource).toContain("deps.onSaveSettings(nextSaved, keys)");
    expect(widgetSource).toContain("saveSettingsPatch({ 'viewer-image': nextImageMode }, ['viewer-image'])");
  });

  it('gives split view fixed-height panes with independent scrolling', () => {
    expect(css).toMatch(/\.ehD-panel-scroll--split\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.ehD-split\s*\{[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\);[^}]*align-items:\s*stretch;[^}]*min-height:\s*0/);
    expect(css).toMatch(/\.ehD-split-list\s*\{[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ehD-split-detail\s*\{[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ehD-panel-scroll--split \.ehD-split-pages\s*\{[^}]*max-height:\s*none/);
    expect(css).toMatch(/\.ehD-queue-expand\[aria-expanded="true"\] \.ehD-icon\s*\{[^}]*transform:\s*rotate\(180deg\)/);
    expect(css).toContain('.ehD-queue-detail-panel');
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[\s\S]*?\.ehD-split\s*\{[^}]*grid-template-rows:\s*auto minmax\(0,\s*1fr\)/);
  });

  it('avoids banned motion patterns and keeps reduced-motion + hover gates', () => {
    expect(css).not.toMatch(/transition:\s*all/);
    expect(css).not.toMatch(/ease-in(?![-\w])/);
    expect(css).not.toMatch(/scale\(0\)/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (hover: hover) and (pointer: fine)');
    expect(css).toContain('@media (max-width: 520px)');
    expect(css).toContain('@starting-style');
    expect(css).toContain('@keyframes ehD-panel-in');
    expect(css).toContain('@keyframes ehD-launcher-in');
    expect(css).toContain('@keyframes ehD-fade-in');
  });

  it('removes legacy -moz-/-ms-/-o- prefixes and keeps only whitelisted -webkit- prefixes', () => {
    expect(css).not.toMatch(/-(moz|ms|o)-/i);
    const webkitTokens = Array.from(new Set(css.match(/-webkit-[a-z-]+/gi) || [])).sort();
    expect(webkitTokens).toEqual([
      '-webkit-appearance',
      '-webkit-box',
      '-webkit-box-orient',
      '-webkit-font-smoothing',
      '-webkit-line-clamp',
      '-webkit-scrollbar',
      '-webkit-scrollbar-thumb',
      '-webkit-tap-highlight-color',
      '-webkit-touch-callout',
      '-webkit-user-select',
    ]);
  });

  it('styles per-image progress bars, failed marks and the download log section', () => {
    for (const selector of ['.ehD-queue-pages', '.ehD-page-list--queue', '.ehD-split-progress', '.ehD-split-page-progress', '.ehD-page-fail-mark', '.ehD-log', '.ehD-log--tab', '.ehD-log-head', '.ehD-log-title', '.ehD-log-toggle', '.ehD-log-count', '.ehD-log-clear', '.ehD-log-body', '.ehD-log-row', '.ehD-log-time', '.ehD-log-text', '.ehD-log-empty']) {
      expect(css, selector).toContain(selector);
    }
    expect(css).toMatch(/\.ehD-log--tab \.ehD-log-body\s*\{[^}]*max-height:\s*none/);
    expect(css).toMatch(/\.ehD-page-track i\s*\{[^}]*background:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-page-row--done \.ehD-page-track i\s*\{[^}]*background:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-page-row--retrying \.ehD-page-track i\s*\{[^}]*background:\s*var\(--warning\)/);
    expect(css).toMatch(/\.ehD-page-row--failed \.ehD-page-track\s*\{[^}]*background:\s*var\(--danger-bg\)/);
    expect(css).toMatch(/\.ehD-page-row--failed \.ehD-page-track i\s*\{[^}]*background:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-page-fail-mark\s*\{[^}]*background:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-page-abort,\s*\.ehD-page-retry\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.ehD-page-abort\s*\{[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-page-retry\s*\{[^}]*color:\s*var\(--accent\)/);
    expect(css).toContain('.ehD-page-row:hover .ehD-page-abort, .ehD-page-row:hover .ehD-page-retry');
    expect(css).toContain('.ehD-page-abort:focus-visible, .ehD-page-retry:focus-visible');
    expect(css).toMatch(/\.ehD-log-body\s*\{[^}]*max-height:\s*160px;[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ehD-log-row--success \.ehD-log-text\s*\{[^}]*color:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-log-row--warn \.ehD-log-text\s*\{[^}]*color:\s*var\(--warning\)/);
    expect(css).toMatch(/\.ehD-log-row--error \.ehD-log-text\s*\{[^}]*color:\s*var\(--danger\)/);
    expect(panelLogSource).toContain('data-action="toggle-log"');
    expect(panelLogSource).toContain('data-action="clear-logs"');
    expect(panelLogSource).toContain('ehd-log-body');
    expect(panelListSource).not.toContain('renderLogSection');
    expect(panelSettingsSource).toContain('renderLogSection(ctx, { expanded: true })');
    expect(panelSettingsSource).toContain("['log', 'settings.tab.log']");
    expect(panelSettingsSource).toContain('data-action="feedback"');
    expect(panelSettingsSource).not.toContain('settings-save');
    expect(panelSettingsSource).not.toContain('settings-cancel');
    expect(css).not.toContain('.ehD-dirty-dot');
    expect(css).toContain('.ehD-settings-feedback');
    expect(widgetSource).toContain("action === 'toggle-log'");
    expect(widgetSource).toContain('ehd-log-body');
  });

  it('lets gallery-page current and list page lists flex with the panel, unifies range text size and styles the click info popover', () => {
    expect(css).toMatch(/\.ehD-panel-scroll--gallery\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery > \*\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery > \.ehD-current-pages\s*\{[^}]*flex:\s*1 1 0;[^}]*min-height:\s*180px/);
    expect(css).toMatch(/\.ehD-current-pages\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column/);
    expect(css).toMatch(/\.ehD-current-pages-head\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-current-pages \.ehD-split-pages\s*\{[^}]*flex:\s*1 1 0;[^}]*min-height:\s*0;[^}]*max-height:\s*none;[^}]*overflow-y:\s*auto/);
    expect(css).not.toMatch(/\.ehD-current-pages \.ehD-split-pages\s*\{[^}]*max-height:\s*240px/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery-list \.ehD-page-list--queue,\s*\.ehD-panel-scroll--gallery-list \.ehD-split-progress \.ehD-page-list--queue\s*\{[^}]*max-height:\s*none/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery-list \.ehD-split-pages\s*\{[^}]*max-height:\s*none;[^}]*overflow-y:\s*visible/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery \.ehD-field-top label\s*\{[^}]*font-size:\s*12\.5px/);
    expect(css).toMatch(/\.ehD-panel-scroll--gallery \.ehD-options \.ehD-text-input--mono\s*\{[^}]*font-size:\s*12\.5px/);
    expect(css).toMatch(/\.ehD-section-label\s*\{[^}]*font-size:\s*12\.5px/);
    expect(css).toMatch(/\.ehD-btn--md\s*\{[^}]*font-size:\s*12\.5px/);
    expect(css).toMatch(/\.ehD-info-btn\[aria-expanded="true"\]\s*\{[^}]*background:\s*var\(--accent-soft\);[^}]*color:\s*var\(--accent\)/);
    expect(css).toMatch(/\.ehD-info-popover\s*\{[^}]*border:\s*1px solid var\(--border\);[^}]*white-space:\s*pre-wrap;[^}]*overflow-wrap:\s*anywhere/);
    expect(widgetSource).toContain("action === 'toggle-info'");
    expect(widgetSource).toContain("ui.infoOpen = ui.infoOpen === infoKey ? null : infoKey;");
    expect(widgetSource).toContain("!target.closest('.ehD-info-popover')");
    expect(widgetSource).toContain("event.key === 'Escape' && ui.infoOpen");
  });

  it('includes the split view, token list, sprite thumbnail and quota styles', () => {
    for (const selector of ['.ehD-split', '.ehD-split-list', '.ehD-split-detail', '.ehD-split-pages', '.ehD-split-page', '.ehD-split-page-main', '.ehD-split-page-progress', '.ehD-token-list', '.ehD-queue-output', '.ehD-queue-cost', '.ehD-list-head > .ehD-helper .ehD-chip', '.ehD-sprite-inner']) {
      expect(css, selector).toContain(selector);
    }
    expect(css).toMatch(/\.ehD-split-thumb\s*\{[^}]*width:\s*64px;\s*height:\s*80px/);
    expect(css).toMatch(/\.ehD-split-thumb img\s*\{[^}]*object-fit:\s*contain/);
    expect(css).toMatch(/\.ehD-sprite-inner\s*\{[^}]*transform-origin:\s*top left/);
    expect(css).toMatch(/\.ehD-page-list\s*\{[^}]*max-height:\s*200px/);
    expect(css).toMatch(/\.ehD-split-pages\s*\{[^}]*max-height:\s*360px/);
  });

  it('styles the add states (none / added / done / confirm) and downloaded pill with accent, success and danger tokens', () => {
    expect(css).toMatch(/\.ehD-collect-btn\[data-add-state="added"\]\s*\{[^}]*background:\s*var\(--accent-soft\);[^}]*color:\s*var\(--accent\)/);
    expect(css).toMatch(/\.ehD-collect-btn\[data-add-state="done"\]\s*\{[^}]*background:\s*var\(--success-bg\);[^}]*color:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-add-toggle\[data-add-state="done"\]\s*\{[^}]*background:\s*var\(--success-bg\);[^}]*color:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-viewer-add\[data-add-state="done"\]\s*\{[^}]*background:\s*var\(--success-bg\);[^}]*color:\s*var\(--success\)/);
    expect(css).toMatch(/\.ehD-collect-btn\[data-add-state="confirm"\]\s*\{[^}]*border-color:\s*var\(--danger\);[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-collect-btn\[data-add-state="confirm"\]:hover:not\(:disabled\)\s*\{[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-add-toggle\[data-add-state="confirm"\]\s*\{[^}]*border-color:\s*var\(--danger\);[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-add-toggle\[data-add-state="confirm"\]:hover\s*\{[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-viewer-add\[data-add-state="confirm"\]\s*\{[^}]*border-color:\s*var\(--danger\);[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-viewer-add\[data-add-state="confirm"\]:hover:not\(:disabled\)\s*\{[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(css).toMatch(/\.ehD-add-toggle\[data-add-state="confirm"\] \.ehD-icon\s*\{[^}]*width:\s*17px;\s*height:\s*17px/);
    expect(css).toMatch(/\.ehD-viewer-add\[data-add-state="confirm"\] \.ehD-icon\s*\{[^}]*width:\s*18px;\s*height:\s*18px/);
    expect(css).toContain('--danger: #b42318;');
    expect(css).toContain('--danger: #ff8f86;');
    expect(css).toContain('--danger-bg: #fdecea;');
    expect(css).toContain('--danger-bg: #3a1b1a;');
    expect(iconsSource).toContain('trashQuestion:');
    expect(iconsSource).toMatch(/trashQuestion: '[^']*M3\.2 6\.3h10\.6[^']*M15\.9 5\.4[^']*'/);
    expect(css).toMatch(/\.ehD-state-pill--done::before\s*\{\s*display:\s*none;\s*\}/);
    expect(css).toMatch(/\.ehD-state-pill--done \.ehD-icon\s*\{[^}]*width:\s*11px/);
    expect(css).not.toContain('.ehD-split-title');
    expect(css).not.toContain('.ehD-split-head');
    expect(css).not.toContain('.ehD-split-count');
    expect(listingCss).toContain('--success: #176b36;');
    expect(listingCss).toContain('--success: #6fd894;');
    expect(listingCss).toContain('--success-bg: #e7f5eb;');
    expect(listingCss).toContain('--success-bg: #153321;');
    expect(listingCss).toMatch(/\.ehD-add-btn\[data-add-state="done"\]\s*\{[^}]*background:\s*var\(--success-bg\);[^}]*color:\s*var\(--success\)/);
    expect(listingCss).toContain('--danger: #b42318;');
    expect(listingCss).toContain('--danger: #ff8f86;');
    expect(listingCss).toContain('--danger-bg: #fdecea;');
    expect(listingCss).toContain('--danger-bg: #3a1b1a;');
    expect(listingCss).toContain('--danger-fill: #b84038;');
    expect(listingCss).toMatch(/\.ehD-add-btn\[data-add-state="confirm"\]\s*\{[^}]*border-color:\s*var\(--danger\);[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(listingCss).toMatch(/\.ehD-add-btn\[data-add-state="confirm"\]:hover\s*\{[^}]*border-color:\s*var\(--danger-fill\);[^}]*background:\s*var\(--danger-bg\);[^}]*color:\s*var\(--danger\)/);
    expect(listingCss).toMatch(/\.ehD-add-btn\[data-add-state="confirm"\] \.ehD-icon\s*\{[^}]*width:\s*16px;\s*height:\s*16px/);
    expect(listingButtonsSource).toContain("from './add-flow.js'");
    expect(listingButtonsSource).toContain('createAddFlow');
    expect(listingButtonsSource).toContain('onStart');
    expect(widgetSource).toContain("from './add-flow.js'");
    expect(widgetSource).toContain('createAddFlow');
    expect(addFlowSource).toContain('ADD_CONFIRM_MS = 3000');
    expect(addFlowSource).toContain("return 'confirm'");
    expect(addFlowSource).toContain("return 'remove'");
    expect(saveSource).toContain("a.setAttribute('data-ehd-save', '')");
    expect(widgetSource).toContain("clickTarget.closest('[data-ehd-save]')");
    expect(widgetSource).toContain("pathNode.hasAttribute('data-ehd-save')");
    expect(widgetSource).toContain('data-add-state');
    expect(widgetSource).toContain("addListState(viewerGid && ctx.queueByGid ? ctx.queueByGid[viewerGid] : null, 'listing.addOne', viewerAddConfirm)");
    expect(widgetSource).toContain('function handleAddListClick(action, el)');
    expect(widgetSource).toContain("deps.onAction('start-item', { id: item.id || null, gid: gid, page: null, tab: null })");
    expect(widgetSource).toContain('addConfirmGid');
    expect(panelCurrentSource).toContain("addListState(item, 'gallery.addToList', confirming)");
    expect(panelListingSource).toContain("addListState(item, 'listing.addOne', confirming)");
    expect(panelListSource).toContain('ehD-state-pill--done');
    expect(panelListSource).toContain("(item.status === 'done' ? icon('check') : '')");
    expect(panelListSource).not.toContain('outputLine');
    expect(panelDetailSource).not.toContain('ehD-split-title');
    expect(panelDetailSource).not.toContain('ehD-queue-cost');
    expect(panelDetailSource).not.toContain('ehD-split-head');
    expect(panelDetailSource).not.toContain('ehD-split-count');
    expect(panelDetailSource).toContain('ehD-queue-output');
    expect(panelListSource).toContain('ehD-queue-cost');
  });

  it('lays out paired setting segments side by side with narrow-screen wrapping', () => {
    expect(css).toMatch(/\.ehD-setting-row--pair\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.ehD-setting-row--inline\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*align-items:\s*center/);
    expect(panelSettingsSource).toContain("attachedTo: 'auto-favorite'");
    expect(panelSettingsSource).toContain("append: ['favorite-category']");
    expect(css).toMatch(/\.ehD-setting-field\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*min-width:\s*0;[^}]*max-width:\s*100%/);
    expect(css).toMatch(/\.ehD-setting-field \.ehD-seg\s*\{[^}]*max-width:\s*100%;[^}]*flex-wrap:\s*wrap/);
    expect(panelSettingsSource).toContain('ehD-setting-row--pair');
    expect(panelSettingsSource).toContain("action: 'set-convert-image'");
    expect(panelSettingsSource).toContain("key: 'convert-image'");
    expect(panelSettingsSource).toContain("row: 'download'");
    expect(panelSettingsSource).toContain("action: 'set-gallery-title'");
  });

  it('styles the favorite-category select and disabled setting rows', () => {
    expect(css).toMatch(/\.ehD-select\s*\{[^}]*height:\s*26px;[^}]*max-width:\s*100%;[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.ehD-select\s*\{[^}]*background-color:\s*var\(--bg-inset\);[^}]*color:\s*var\(--text\)/);
    expect(css).toMatch(/\.ehD-select:hover\s*\{[^}]*border-color:\s*var\(--border-strong\)/);
    expect(css).toMatch(/\.ehD-select:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--focus\)/);
    expect(css).toMatch(/\.ehD-select:disabled\s*\{[^}]*cursor:\s*not-allowed/);
    expect(css).toMatch(/\.ehD-setting-row--disabled label,\s*\.ehD-setting-row--disabled \.ehD-check-row\s*\{[^}]*cursor:\s*not-allowed/);
    expect(panelSettingsSource).toContain("key: 'auto-favorite'");
    expect(panelSettingsSource).toContain("key: 'favorite-category'");
    expect(panelSettingsSource).toContain("type: 'select'");
    expect(panelSettingsSource).toContain("disabledTitleKey: 's.auto-favorite.unavailable'");
    expect(mainSource).toContain('function refreshFavoriteCategories');
    expect(mainSource).toContain('function autoFavoriteAfterDone');
    expect(mainSource).toContain("logEvent('log.favorite.added'");
    expect(mainSource).toContain("logEvent('log.favorite.already'");
    expect(mainSource).toContain("logEvent('log.favorite.skipped'");
    expect(mainSource).toContain("logEvent('log.favorite.failed'");
    expect(mainSource).toContain("logEvent('log.viewer.open'");
    expect(mainSource).toContain("logEvent('log.list.add'");
    expect(mainSource).toContain("logEvent('log.list.addRange'");
    expect(mainSource).toContain("logEvent('log.list.remove'");
    expect(mainSource).toContain("logEvent('log.list.clear'");
    expect(mainSource).toContain("logEvent('log.list.clearDone'");
  });

  it('styles the save-meta dropdown multi-select and its fixed portal menu outside the scroll area', () => {
    expect(panelSettingsSource).toContain("key: 'save-meta'");
    expect(panelSettingsSource).toContain("type: 'multi-select'");
    expect(panelSettingsSource).toContain("['meta-txt', 's.save-meta.option.txt', 's.save-meta.short.txt']");
    expect(panelSettingsSource).toContain("['meta-json', 's.save-meta.option.json', 's.save-meta.short.json']");
    expect(panelSettingsSource).toContain("['meta-comment', 's.save-meta.option.comment', 's.save-meta.short.comment']");
    expect(panelSettingsSource).toContain('data-action="toggle-meta-menu"');
    expect(panelSettingsSource).toContain('function renderMetaMenu(ctx, position)');
    expect(css).toMatch(/\.ehD-setting-row--multi\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*justify-content:\s*flex-start/);
    expect(css).not.toMatch(/\.ehD-setting-row--multi\s*\{[^}]*justify-content:\s*space-between/);
    expect(css).toMatch(/\.ehD-setting-row--notes\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column/);
    expect(css).toMatch(/\.ehD-setting-row-head\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*justify-content:\s*space-between/);
    expect(css).toMatch(/\.ehD-notes-trigger\s*\{[^}]*width:\s*auto;[^}]*flex:\s*none/);
    expect(css).not.toContain('.ehD-notes {');
    expect(panelSettingsSource).not.toContain('ehD-disclosure ehD-notes');
    expect(panelSettingsSource).toContain('data-action="toggle-notes"');
    expect(panelSettingsSource).toContain('ehD-notes-body');
    expect(panelSettingsSource).toContain('ehD-notes-trigger');
    expect(css).toMatch(/\.ehD-multi-toggle\s*\{[^}]*height:\s*26px;[^}]*border:\s*1px solid var\(--border\);[^}]*border-radius:\s*6px;[^}]*background-color:\s*var\(--bg-inset\)/);
    expect(css).toMatch(/\.ehD-multi-toggle\[aria-expanded="true"\] \.ehD-multi-chevron\s*\{[^}]*transform:\s*rotate\(180deg\)/);
    expect(css).toMatch(/\.ehD-meta-menu\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*53;[^}]*max-width:\s*min\(240px,\s*calc\(100vw - 16px\)\);[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/\.ehD-meta-option\s*\{[^}]*display:\s*flex;[^}]*align-items:\s*center/);
    expect(widgetSource).toContain("import { renderSettingsTab, renderMetaMenu } from './panel-settings.js';");
    expect(widgetSource).toContain('renderMetaMenuHtml(ctx)');
    expect(widgetSource).toContain('positionMetaMenu()');
    expect(widgetSource).toContain('computeMetaMenuPosition');
    expect(widgetSource).toContain("if (action === 'toggle-meta-menu')");
    expect(widgetSource).toContain("if (event.key === 'Escape' && ui.metaMenuOpen)");
    expect(widgetSource).toContain('metaMenuOpen: false');
    expect(widgetSource).toContain('inMetaMenu');
  });

  it('scopes listing-page styles to .ehD-page-scope in a separate stylesheet', () => {
    expect(listingCss).toContain('.ehD-page-scope');
    expect(listingCss).toContain('.ehD-add-btn');
    expect(listingCss).toContain('.ehD-view-btn');
    expect(listingCss).toContain('.ehD-view-btn::before');
    expect(listingCss).toContain('.ehD-thumb-host > .ehD-view-btn');
    expect(listingCss).toContain('left: 36px');
    expect(listingButtonsSource).toContain("icon('eye')");
    expect(listingButtonsSource).toContain('data-ehd-view');
    expect(listingButtonsSource).toContain('onView');
    expect(listingCss).toContain('.ehD-page-addall');
    expect(listingCss).toContain('.ehD-listing-bar');
    expect(listingCss).toContain('.ehD-thumb-host');
    expect(listingCss).toContain('html[data-ehd-theme="dark"] .ehD-page-scope');
    expect(listingCss).toContain('@media (prefers-color-scheme: dark)');
    expect(listingCss).toContain('html:not([data-ehd-theme="light"]) .ehD-page-scope');
    expect(listingCss).not.toMatch(/transition:\s*all/);
    expect(listingCss).not.toMatch(/-(moz|ms|o)-/i);
    expect(css).not.toContain('.ehD-page-scope');
  });

  it('keeps the non-modal viewer above the panel and launcher and below toasts with 90vw / viewport-minus-32 geometry', () => {
    expect(css).toMatch(/\.ehD-viewer\s*\{[^}]*z-index:\s*46/);
    expect(css).toMatch(/\.ehD-panel\s*\{[^}]*z-index:\s*45/);
    expect(css).toMatch(/\.ehD-launcher\s*\{[^}]*z-index:\s*45/);
    expect(css).toMatch(/\.ehD-toasts\s*\{[^}]*z-index:\s*50/);
    expect(css).toMatch(/\.ehD-viewer-open \.ehD-panel,\s*\.ehD-viewer-open \.ehD-launcher\s*\{\s*pointer-events:\s*none;\s*\}/);
    expect(css).toMatch(/\.ehD-viewer-open \.ehD-panel:not\(\.ehD-panel--closing\) \[data-action="minimize"\]\s*\{\s*pointer-events:\s*auto;\s*\}/);
    expect(widgetSource).toContain("widgetEl.classList.toggle('ehD-viewer-open', !!ui.viewer)");
    expect(widgetSource).toContain("event.stopPropagation()");
    expect(css).toMatch(/\.ehD-viewer\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-backdrop\s*\{[^}]*background:\s*transparent;[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-panel\s*\{[^}]*pointer-events:\s*auto;[^}]*width:\s*90vw;\s*max-width:\s*94vw;\s*height:\s*calc\(100vh - 32px\);\s*height:\s*calc\(100dvh - 32px\);\s*max-height:\s*calc\(100vh - 32px\);\s*max-height:\s*calc\(100dvh - 32px\);/);
    expect(css).not.toContain('.ehD-panel, .ehD-launcher, .ehD-toasts, .ehD-viewer { pointer-events: auto; }');
    expect(css).not.toContain('min(90vh');
    expect(css).not.toContain('min(860px, calc(100% - 32px))');
    expect(css).not.toMatch(/\.ehD-panel \+ \.ehD-viewer/);
    expect(css).not.toMatch(/\.ehD-panel--expanded \+ \.ehD-viewer/);
    expect(css).not.toMatch(/\.ehD-viewer-panel\s*\{[^}]*calc\(100vw - 16px\)/);
    expect(css).toMatch(/\.ehD-viewer-head\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-strip\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-foot\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.ehD-viewer-body\s*\{[^}]*flex:\s*1 1 auto;[^}]*min-height:\s*0;[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.ehD-viewer-flow\s*\{[^}]*overflow-y:\s*auto/);
    expect(widgetSource).toContain('var panelW = vw * 0.9;');
    expect(widgetSource).toContain('var panelH = vh - 32;');
    expect(widgetSource).toContain('resolveViewerSwipe');
    expect(widgetSource).not.toContain('viewerPadRight');
    expect(widgetSource).not.toContain('aria-modal="true"');
    expect(widgetSource).toContain('<div class="ehD-viewer-backdrop" aria-hidden="true"></div>');
    expect(widgetSource).toContain('function onDocumentClick(event)');
    expect(widgetSource).toContain('event.composedPath()');
    expect(widgetSource).toContain("doc.addEventListener('click', onDocumentClick, true)");
    expect(widgetSource).toContain("doc.removeEventListener('click', onDocumentClick, true)");
    expect(widgetSource).toContain('isPanelKeyboardTarget');
    expect(widgetSource).toContain('onDocumentKeydown');
  });
});

describe('range dialog and long press styles', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');
  const listingCss = readFileSync(resolve(process.cwd(), 'src/ui/listing-style.css'), 'utf8');
  const widgetSource = readFileSync(resolve(process.cwd(), 'src/ui/widget.js'), 'utf8');
  const listingSource = readFileSync(resolve(process.cwd(), 'src/ui/listing-buttons.js'), 'utf8');
  const longPressSource = readFileSync(resolve(process.cwd(), 'src/ui/long-press.js'), 'utf8');

  it('places the range dialog as a fixed popover above the viewer and toasts inside the shadow widget', () => {
    expect(css).toMatch(/\.ehD-range-dialog\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*52/);
    expect(css).not.toMatch(/\.ehD-range-dialog\s*\{[^}]*left:\s*50%/);
    expect(css).not.toMatch(/\.ehD-range-dialog\s*\{[^}]*transform:\s*translate\(-50%/);
    expect(css).toMatch(/\.ehD-range-dialog\s*\{[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/\.ehD-range-dialog\s*\{[^}]*background:\s*var\(--bg-window\)/);
    expect(css).toMatch(/\.ehD-range-dialog\s*\{[^}]*box-shadow:\s*var\(--shadow-dialog\)/);
    expect(css).toContain('.ehD-range-dialog-input');
    expect(css).not.toContain('.ehD-range-dialog-hint');
    expect(css).toContain('.ehD-range-dialog-error');
    expect(widgetSource).toContain("node.classList.contains('ehD-range-dialog')");
    expect(widgetSource).toContain('renderRangeDialogHtml');
    expect(widgetSource).toContain('data-action="range-apply"');
    expect(widgetSource).toContain('data-action="range-cancel"');
    expect(widgetSource).toContain('data-range-input');
    expect(widgetSource).toContain('computeRangeDialogPosition');
    expect(widgetSource).toContain('positionRangeDialog');
    expect(widgetSource).toContain('readAnchorRect');
    expect(widgetSource).toContain('data-placement');
    expect(widgetSource).not.toContain('ehD-range-dialog-hint');
    expect(widgetSource).not.toContain("t('gallery.range.title')");
    expect(widgetSource).not.toContain('aria-modal="true"');
  });

  it('blocks text selection and touch callouts during long presses on both add buttons', () => {
    expect(css).toMatch(/\.ehD-viewer-add\s*\{[^}]*user-select:\s*none;[^}]*-webkit-touch-callout:\s*none/);
    expect(css).toContain('.ehD-viewer-add.ehD-longpress-pressing');
    expect(listingCss).toContain('.ehD-add-btn.ehD-longpress-pressing');
    expect(listingCss).toMatch(/\.ehD-add-btn\s*\{[^}]*-webkit-user-select:\s*none;[^}]*user-select:\s*none;[^}]*-webkit-touch-callout:\s*none/);
  });

  it('wires the shared 0.5s long-press controller into both add buttons', () => {
    expect(longPressSource).toContain('var LONG_PRESS_MS = 500;');
    expect(longPressSource).toContain('var LONG_PRESS_MOVE_PX = 10;');
    expect(longPressSource).toContain("['pointerdown', onPointerDown]");
    expect(longPressSource).toContain("['pointermove', onPointerMove]");
    expect(longPressSource).toContain("['pointerup', onPointerUp]");
    expect(longPressSource).toContain("['pointercancel', onPointerCancel]");
    expect(longPressSource).toContain("['pointerleave', onPointerLeave]");
    expect(longPressSource).toContain("['contextmenu', onContextMenu]");
    expect(longPressSource).toContain("['click', onClick]");
    expect(longPressSource).toContain("'scroll', onScroll");
    expect(longPressSource).toContain('event.preventDefault()');
    expect(longPressSource).toContain('event.stopImmediatePropagation()');
    expect(widgetSource).toContain("selector: '.ehD-viewer-add'");
    expect(widgetSource).toContain('rangeLongPress.dispose()');
    expect(widgetSource).toContain('openRangeDialog');
    expect(listingSource).toContain("selector: '[data-ehd-add]'");
    expect(listingSource).toContain('onRangeRequest');
    expect(listingSource).toContain('longPress.dispose()');
  });
});
