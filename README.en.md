# E-Hentai Ultimate Downloader

[简体中文](./README.md) | **English** | [日本語](./README.ja.md) | [한국어](./README.ko.md)

Userscript for downloading E-Hentai / ExHentai galleries as Zip archives (Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts).

- **Version:** 2.0.39
- **Script file:** [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js)
- **Repository:** [yuxic9894/E-Hentai-Ultimate-Downloader](https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader)

## Overview

Adds a floating launcher and panel to the bottom-right corner of E-Hentai / ExHentai gallery pages, the front page and listing pages: add galleries to the download list, then download and package them into a Zip archive in order; listing pages can add a single gallery or every gallery on the page. Includes four UI languages, an image viewer, an account status strip, split view and streaming save; see [CHANGELOG.md](./CHANGELOG.md) for details.

## Installation

1. Install any userscript manager:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome / Edge / Firefox / Safari)
   - [Violentmonkey](https://violentmonkey.github.io/) (Chrome / Edge / Firefox)
   - GreaseMonkey (Firefox)
   - [Safari Userscripts](https://github.com/quoid/userscripts) (Safari)
2. Open the script install URL and confirm installation when prompted:

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. Open any E-Hentai / ExHentai page (gallery page, front page or listing page); the "EH Downloader" launcher / floating panel appears in the bottom-right corner.

You can also drag [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js) from this repository into the extension's management page, or import it via "Utilities → Import File".

### Safari Userscripts Notes

- Feature-detects Safari Userscripts' async `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info`; does not rely on `unsafeWindow` or sync `GM_*`.
- Allow the extension to access `e-hentai.org`, `*.e-hentai.org`, `exhentai.org`, `*.exhentai.org`, `hath.network`, `*.hath.network` and the Tor onion site in its settings; re-authorize after upgrading if content fails to load.
- `@connect` is limited to those specific domains and never requests cross-origin access to arbitrary domains.

## Features

- **Floating launcher and panel**: the bottom-right launcher shows download progress / queue / failure status and opens the panel on click. Four tabs — Current gallery / This page / Download list / Settings — with the first tab adapting to the page type; open / minimized and expanded states persist across pages.
- **Persistent download list**: survives reloads, pages and tabs (up to 200 items); start / pause / resume / retry / remove / clear completed / clear all. Each status line shows category, total pages, filtered pages and estimated cost; supports split view and inline per-item details.
- **Page ranges**: supports `-10`, `14-20`, `!8`, `30-40/2`, `70-` and per-page exclusions; selection is saved per list item, only selected pages are downloaded, and the estimated cost follows the selection.
- **Listing pages**: injects "＋", an eye viewer button and "Add all on this page" into the Thumbnail / Extended / Compact / Minimal views of the front page, search and tag listings; clicking the eye opens the viewer and smoothly scrolls "This page" to center the whole viewed entry (the first and last entries stop at the edge without overscrolling).
- **Thumbnails and paginated lookahead**: parses CSS sprite covers and page thumbnails and scales them to the display box; large galleries load the current page of thumbnails first, then look ahead to the next page every 2 seconds, loading on demand when paging or jumping.
- **Image viewer**: open the full-screen viewer from a thumbnail or a listing eye button; three modes (Thumbnail / 1280x resample / Original), a bottom filmstrip, gallery switching (`↑/↓` and filmstrip covers), 1–10 images preloaded before and after (default 5), and a 40-entry / 100 MB LRU cache for originals.
- **Account status strip**: shows image quota, IP status and cache update time with a refresh button; expanded by default and auto-collapses after 5 seconds, reopenable via the status button on the right of the tab bar.
- **Zip download**: downloads all or selected images concurrently and packages them into a Zip; pages are streamed into a STORE Zip as they arrive (peak memory ≈ 1×, no full-archive JSZip copy), and galleries above the per-archive safety limit (768 MB by default, scaled by device memory) are split automatically into `name.part1.zip`, `name.part2.zip`… with each part released after saving; Blob output and File System Access streaming save are supported (compression level > 0 uses per-part JSZip DEFLATE).
- **Concurrency and retries**: configurable concurrent downloads, timeout, slow-speed abort and retry count; failed pages retry automatically and network errors re-fetch the node.
- **Numbering and naming**: optionally number images with a separator; folder and Zip file names support `{gid}`, `{token}`, `{title}`, `{subtitle}`, `{category}`, `{uploader}`, with `{subtitle} ` as the default template.
- **Progress and recovery**: shows progress, speed, downloaded size, success / failed / pending counts and a per-page list; supports pause / resume, cancel while saving downloaded images, retry failed pages and abort a single image.
- **Settings and language**: concurrency, timeout, retry, numbering, naming, compression level, streaming save, theme, language, viewer and download-image options save automatically on change; UI languages include Auto (follow browser) / 简体中文 / English / 日本語 / 한국어.
- **Theme and compatibility**: light / dark / follow-system themes with Shadow DOM style isolation; works with Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts.

## Development

Requires Node.js (CI uses Node 24).

```bash
npm install
npm run build   # esbuild generates e-hentai-ultimate-downloader.user.js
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
  ui/                  Shadow DOM panel, listing injection, viewer, thumbnails and styles
  i18n/                zh-CN / en / ja / ko language tables
  vendor/              Tampermonkey request patch
tests/                 Vitest (jsdom) unit and smoke tests
scripts/               check-userscript.mjs metadata check
```

## Credits

- Feature reference: [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader), original author [864907600cc](https://github.com/ccloli).
- Bundles [JSZip](https://github.com/Stuk/jszip) v3.10.2; file saving uses native Blob download and the File System Access API.
- Part of the download panel references [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader).

## License

Licensed under [GPL-3.0](./LICENSE); see [LICENSE](./LICENSE) for the full terms.

As a derivative of a GPL-3.0 work, redistributions or modifications must keep the GPL-3.0 license and the original author credit.
