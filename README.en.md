# E-Hentai / ExHentai Ultimate

[简体中文](./README.md) | **English** | [日本語](./README.ja.md) | [한국어](./README.ko.md)

An all-in-one enhancement suite for E-Hentai and ExHentai, featuring a manga reader, image manager, and advanced download manager.

- **Version:** 2.0.95
- **Script file:** [e-hentai-exhentai-ultimate.user.js](./e-hentai-exhentai-ultimate.user.js)
- **Repository:** [yuxic9894/e-hentai-exhentai-ultimate](https://github.com/yuxic9894/e-hentai-exhentai-ultimate)
- **SleazyFork:** [E-Hentai / ExHentai Ultimate](https://sleazyfork.org/en/scripts/613964-e-hentai-exhentai-ultimate)

## Overview

Native E-Hentai / ExHentai browsing is page-by-page: reading means opening each image page, and managing a large gallery or a batch of galleries means jumping between tabs and tools. Traditional downloader scripts only cover the last step — downloading images.

E-Hentai / ExHentai Ultimate is a complete browser-side enhancement suite that adds a modern floating panel to gallery pages, the front page and listing pages. It integrates three modules in one interface: a **manga reader** for reading directly on the gallery page, an **image browser and manager** for browsing galleries and pages and choosing what to download, and a **smart download manager** for single-gallery and multi-gallery batch downloads with a persistent queue and streaming Zip output.

Unlike a simple downloader script, the three modules share the same gallery list, page selection and settings: browse a listing, preview pages in the reader, fine-tune the page range, then queue one gallery or every gallery on the page and follow the download progress in the same panel.

## Core Features

### Manga Reader

Read directly on the gallery page, listing pages and download list without opening each original image page.

- **In-page browsing overlay**: a non-blocking overlay (90vw wide, 16px top/bottom inset, transparent background; the page stays clickable; Esc or clicking outside closes it), opened from page thumbnails (current gallery, listing detail or download-list detail) or the eye button on listing pages; while a resample or original image loads, the page thumbnail is shown as a blurred placeholder background.
- **Page navigation**: ←/→ keys, side and footer buttons, page counter, and click-to-jump from the bottom filmstrip.
- **Image zoom**: zoom around the mouse pointer with the wheel (plain wheel in Single Page mode; Ctrl / ⌘ + wheel in Continuous mode), up to the larger of the original image resolution and 250% (1:1 pixels; at least 250% even when the resolution ratio is lower, capped at 5×); two-finger pinch zoom; double-click the image to toggle between 100% and 150% (zooms to 150% centered, otherwise returns to 100% and resets pan); drag to pan when zoomed, reset to 100% on page change in Single Page mode, and on by default; disable it in Settings → Browse.
- **Continuous mode**: Single Page by default; switch to Continuous in Settings → Browse to read pages vertically. Only pages near the viewport are loaded (reusing the browsing image loader and the shared 300-entry / 100 MB LRU cache) with aspect-ratio placeholders for stable scrolling; the page counter and filmstrip follow the scroll position, and ←/→ keys or filmstrip clicks jump to the previous/next page.
- **Two image modes**: 1280x resample by default — switch between 1280x resample and original image with one button; originals fall back to 1280x when quota is exhausted; loaded resample/original images share an 300-entry / 100 MB LRU cache (one entry per image and mode) that is kept across galleries and image-mode switches and cleared only when the page is refreshed, evicting the least recently used entries first.
- **Preloading**: 1–10 pages before and after the current page (default 5, adjustable in Settings → Browse) in resample and original modes.
- **Thumbnail filmstrip**: lazy-loaded page thumbnails (windowed for very large galleries) with prev/next gallery cover buttons; the current page stays centered; hovering a thumbnail or an adjacent gallery cover shows an enlarged preview above the strip (hover-capable devices only).
- **Cross-gallery switching**: ↑/↓ keys or filmstrip covers move between galleries in "This page" or the download list; ←/→ at the first/last page continues into the adjacent gallery; the header shows the gallery position, page n / total, the file name and the current page resolution (e.g. `1017 x 1430`).
- **Error handling**: failed resample/original loads show the reason and a retry button; the current gallery can be added to the download list from the browsing overlay.

### Image Browser & Manager

Browse the galleries on the current page and the pages of each gallery, choose pages, and manage the download list from one panel.

- **Current gallery tab**: cover, title, category, page count, selected pages and estimated cost, a page range input, and a page thumbnail list (click a page to open the reader; "Show more" for large galleries).
- **This page tab** (front page, search and tag listings): every detected gallery with cover, title, category, page count and estimated cost; add one gallery or "Add all on this page"; expand a gallery to see its page thumbnails, checkboxes, range input, estimated cost and output file name preview; split view for quick switching. On-page "＋", eye browsing and add-all buttons are injected into the Thumbnail / Extended / Compact / Minimal listing views.
- **Download list tab**: persistent queue with per-item status, progress, page counts, estimated cost and output preview; expand an item or use split view to see page thumbnails, checkboxes, range input and per-page progress; start / pause / resume / retry / remove items, or start all / pause all / resume all / clear completed / clear all.
- **Page selection**: per-page checkboxes plus range syntax (`-10`, `14-20`, `!8`, `30-40/2`, `70-`, ordered ranges with exclusions); the selection is saved per gallery and the estimated cost follows the selected pages.
- **Estimated cost & warnings**: shows Image Limits / GP estimates, plus peak-hour, old-gallery, quota, large-gallery and account-status warnings.
- **Account status strip**: image quota, IP status and cache update time with manual refresh; expanded by default and auto-collapses after 7 seconds. On exhentai.org, IP status is checked against exhentai.org itself while the image quota stays shared with e-hentai.org.

### Smart Download Manager

Single-gallery and multi-gallery batch downloads with a persistent queue, precise page selection, retries and streaming Zip output.

- **Queue & persistence**: start a gallery directly or add galleries from gallery and listing pages (up to 200 items, processed in order); the list survives reloads, page changes and tabs through userscript storage.
- **Progress & control**: active task panel with percentage, speed, downloaded size, success / failed / pending counts and a per-page list; queue item statuses; the launcher shows current progress, queue size and failures; pause (in-flight images finish, no new images start) and resume, cancel (saves already-downloaded pages as a partial archive when present), force save downloaded images, retry failed pages, per-page abort, and an operation log in Settings → Log (viewer opens, download-list additions / removals, list clears and more).
- **Reliability**: configurable concurrency (default 5), timeout, slow-speed abort and retry count (default 3); one automatic retry round for failed pages plus manual "retry failed pages"; page/node re-fetch on network errors; built-in SHA-1 checksum verification; quota, IP-ban and suspended-account prompts.
- **Zip packaging**: pages are streamed into a STORE Zip as they arrive (peak memory ≈ 1×, no full-archive JSZip copy); compression level 0–9 (0 = store, > 0 uses per-part JSZip DEFLATE); Blob download, plus File System Access streaming save where the browser supports it (Chrome / Edge provide this API; Safari falls back to Blob); output file and folder templates `{gid}`, `{token}`, `{title}`, `{subtitle}`, `{category}`, `{uploader}` (default `{subtitle} `); optional image numbering with separator; downloads 1280x resample images by default, switchable to original in Settings → Basic.
- **Gallery metadata**: in Settings → Advanced, the "Save gallery info" multi-select dropdown lets you pick one or more of: `txt format (info.txt)` (human-readable key/value lines inside the Zip), `json format (info.json)` (structured JSON with gid / token / URL / title / subtitle / category / uploader / posted / pages / tags / file size / selected pages / download time / script version) and `Archive comment` (a title, URL and tags summary written into the ZIP archive comment); all are unselected by default and apply to Blob downloads, File System Access streaming saves and split-part Zips.
- **Very large galleries**: when the estimated size exceeds the per-archive budget (768 MB by default; 384 MB on ≤2 GB devices, 512 MB on ≤4 GB, 1024 MB on ≥8 GB; Safari reports no device memory information and uses the default 768 MB), the archive splits automatically into `name.part1.zip`, `name.part2.zip`…; each part is saved and released before the next, file names stay unique across parts, and the output preview shows the part range.
- **Image format conversion**: converts downloaded images to JPEG or PNG (default: no conversion; adjustable in Settings → Basic); JPEG and PNG are the only target formats, transparent PNG backgrounds are flattened onto white when converting to JPEG, GIFs use the first frame, failed conversions keep the original image, and images already in the target format are left unchanged.
- **Auto-favorite**: optionally adds a gallery to the chosen category of your E-Hentai site favorites after its download completes (off by default; enable in Settings → Advanced; requires being logged in with readable favorite categories).

### Experience & Performance

- Modern Shadow DOM panel with light / dark / follow-system themes and four UI languages (简中 / English / 日本語 / 한국어) plus Auto (follow browser); settings save automatically on change. Drag the panel header to move it; release to dock to the nearest corner (top-left / top-right / bottom-left / bottom-right). The launcher follows the same corner and the position is remembered.
- Expanded panel: the header's expand button scales the panel content proportionally (text, icons, buttons, spacing and corners, keeping the 480px content layout width) at the zoom chosen in Settings → Basic — 1.25× by default or 1.5×. The expanded frame is 480 × zoom wide and min(680 × zoom, 85vh, viewport - 32px) tall; narrow viewports shrink it to fit and ≤520px keeps the full-screen layout.
- Gallery display title: choose the default title or the Japanese title (gallery subtitle) in Settings → Browse.
- Large-gallery handling: page thumbnails load page by page and keep loading every remaining thumbnail page at a 2-second interval until the whole gallery is loaded; page lists are windowed, and panel refreshes are coalesced.
- 3000-page × 300 KB benchmark (~900 MB of synthetic data): streaming Zip writing kept peak memory around 63 MB (vs ~1.8 GB for a full-archive JSZip copy) and split the output into two parts automatically.

## Installation

**Officially supported environment: Safari / Chrome / Edge + Tampermonkey.**

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Safari / Chrome / Edge.
2. Open the [SleazyFork script page](https://sleazyfork.org/en/scripts/613964-e-hentai-exhentai-ultimate) and click the install button at the top of the page; or open the install URL directly and confirm installation when prompted:

   https://update.sleazyfork.org/scripts/613964/E-Hentai%20%20ExHentai%20Ultimate.user.js

3. Open any E-Hentai / ExHentai page (gallery page, front page or listing page); the "EH Ultimate" launcher / floating panel appears in the bottom-right corner.

### Update Channels

- **Installed from SleazyFork**: future versions are published on the [SleazyFork script page](https://sleazyfork.org/en/scripts/613964-e-hentai-exhentai-ultimate), and Tampermonkey updates the script from that page's update URL.
- **Installed from source**: source and development builds live in the [GitHub repository](https://github.com/yuxic9894/e-hentai-exhentai-ultimate). Install from the raw URL `https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js`, or drag [e-hentai-exhentai-ultimate.user.js](./e-hentai-exhentai-ultimate.user.js) into Tampermonkey's management page / import it via "Utilities → Import File"; this channel updates from GitHub.
- Both channels share the same `@namespace` and script name, so installing again from the other channel is recognized by Tampermonkey as the same script and switches the update source.

### Browser Notes

- On Safari / Chrome / Edge, allow Tampermonkey to access `e-hentai.org`, `*.e-hentai.org`, `exhentai.org`, `*.exhentai.org`, `hath.network`, `*.hath.network` and the Tor onion site (in Tampermonkey settings / browser extension settings); re-authorize after upgrading if content fails to load.
- On Chrome / Edge, Tampermonkey 5.3+ requires enabling "Allow User Scripts" on the extension details page (the toggle is available in Chrome 138+; Developer Mode works on older Chrome versions).
- Uses only Tampermonkey's legacy `GM_*` APIs (`GM_getValue` / `GM_setValue` / `GM_xmlhttpRequest` / `GM_info`, the complete `@grant` list); it does not rely on `unsafeWindow`.
- `@connect` is limited to those specific domains and never requests cross-origin access to arbitrary domains.
- Existing installations from the old repository name or script name do not update automatically — install once from the installation address above.

## Usage

1. **Gallery page**: the "Current gallery" tab shows the cover, category, page count, estimated cost and page range; click "Download Archive" to start immediately or "Add to list" to queue it, and click any page thumbnail to open the reader.
2. **Front page / search / tag listings**: each gallery gets "＋" and eye buttons; the eye opens the reader and centers the matching entry in "This page"; "Add all on this page" queues every gallery on the page.
3. **Download list**: start, pause, resume, retry or remove items; expand an item or switch to split view to tick pages, enter a page range, and check estimated cost and output file name. Adjust Browse, concurrency, retry, naming, compression, theme and language in Settings.

## Development

Requires Node.js (CI uses Node 24).

```bash
npm install
npm run build   # esbuild generates e-hentai-exhentai-ultimate.user.js
npm test        # Vitest (jsdom)
npm run lint    # ESLint
npm run check   # lint + test + build + metadata check + artifact consistency check
```

- The build artifact is bundled from `src/main.js` by `esbuild.config.mjs`, metadata comes from `src/meta.js`, and JSZip 3.10.2 is bundled from npm dependencies; do not edit the artifact by hand — run `npm run build` and commit the artifact after changing source.
- `npm run check` runs `scripts/check-userscript.mjs` to verify metadata and artifact consistency.

### Project Structure

```text
src/
  meta.js              Userscript metadata block
  main.js              Entry point, page detection and queue orchestration
  core/                Parsing, scheduling, networking, Zip / streaming save, download list, settings, naming, etc.
  ui/                  Shadow DOM panel, listing injection, browsing, thumbnails and styles
  i18n/                zh-CN / en / ja / ko language tables
  vendor/              Tampermonkey request patch
tests/                 Vitest (jsdom) unit and smoke tests
scripts/               check-userscript.mjs metadata check
```

## Credits

- [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)
- [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)
- [JSZip](https://github.com/Stuk/jszip)

## License

Licensed under [GPL-3.0](./LICENSE); see [LICENSE](./LICENSE) for the full terms.
