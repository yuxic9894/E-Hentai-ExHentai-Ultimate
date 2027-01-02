// ==UserScript==
// @name         E-Hentai / ExHentai Ultimate
// @name:zh-CN   E-Hentai / ExHentai Ultimate
// @name:ja   E-Hentai / ExHentai Ultimate
// @name:ko   E-Hentai / ExHentai Ultimate
// @name:en   E-Hentai / ExHentai Ultimate
// @namespace    https://github.com/yuxic9894/e-hentai-exhentai-ultimate
// @homepageURL  https://github.com/yuxic9894/e-hentai-exhentai-ultimate
// @supportURL   https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues
// @version      2.0.90
// @icon         https://e-hentai.org/favicon.ico
// @updateURL    https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js
// @description  All-in-one enhancement suite for E-Hentai and ExHentai: manga reader, image manager and smart download manager.
// @description:zh-CN  E-Hentai / ExHentai 一站式增强套件：漫画阅读器、图片管理与智能下载管理。！真实去感受一下，一千万以内最好的扩展👍👍👍！
// @description:ja   E-Hentai と ExHentai のためのオールインワン強化スイート。マンガリーダー、画像管理、高度なダウンロード管理をひとつにまとめました。
// @description:ko   E-Hentai와 ExHentai를 위한 올인원 강화 제품군으로, 만화 리더, 이미지 관리, 고급 다운로드 관리를 하나로 통합했습니다.
// @description:en   All-in-one enhancement suite for E-Hentai and ExHentai: manga reader, image manager and smart download manager.
// @compatible   safari
// @compatible   chrome
// @compatible   edge
// @author       yuxic9894
// @license      GPL-3.0
// @include      http://exhentai.org/*
// @include      http://e-hentai.org/*
// @include      http://g.e-hentai.org/*
// @include      http://r.e-hentai.org/*
// @include      http://exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion/*
// @include      https://exhentai.org/*
// @include      https://e-hentai.org/*
// @include      https://g.e-hentai.org/*
// @include      https://r.e-hentai.org/*
// @connect      e-hentai.org
// @connect      *.e-hentai.org
// @connect      exhentai.org
// @connect      *.exhentai.org
// @connect      ehgt.org
// @connect      hath.network
// @connect      *.hath.network
// @connect      exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// ==/UserScript==

// Based on E-Hentai Downloader by 864907600cc (https://github.com/ccloli/E-Hentai-Downloader), licensed under GPL-3.0.
// Modified by yuxic9894 (https://github.com/yuxic9894/e-hentai-exhentai-ultimate): Chinese localization / i18n, Safari compatibility, streaming save, security fixes and modular refactor.

// This script uses JSZip.
