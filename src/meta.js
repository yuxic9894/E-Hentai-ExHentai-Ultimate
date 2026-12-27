// ==UserScript==
// @name         E-Hentai Ultimate Downloader
// @name:zh-CN   E-Hentai Ultimate Downloader
// @namespace    https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader
// @homepageURL  https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader
// @supportURL   https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues
// @version      1.36.2.13
// @icon         https://e-hentai.org/favicon.ico
// @updateURL    https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js
// @description  Download E-Hentai archive as zip file
// @description:zh-CN  将 E-Hentai 画廊打包下载为 zip 文件
// @compatible   safari
// @author       yuxic9894
// @license      GPL-3.0
// @include      http://exhentai.org/g/*
// @include      http://e-hentai.org/g/*
// @include      http://g.e-hentai.org/g/*
// @include      http://r.e-hentai.org/g/*
// @include      http://exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion/g/*
// @include      https://exhentai.org/g/*
// @include      https://e-hentai.org/g/*
// @include      https://g.e-hentai.org/g/*
// @include      https://r.e-hentai.org/g/*
// @connect      e-hentai.org
// @connect      *.e-hentai.org
// @connect      exhentai.org
// @connect      *.exhentai.org
// @connect      hath.network
// @connect      *.hath.network
// @connect      exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @grant        GM.info
// ==/UserScript==

// Based on E-Hentai Downloader by 864907600cc (https://github.com/ccloli/E-Hentai-Downloader), licensed under GPL-3.0.
// Modified by yuxic9894 (https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader): Chinese localization / i18n, Safari Userscripts compatibility, streaming save, security fixes and modular refactor.

// This script uses JSZip.
