import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import zhCN from '../src/i18n/zh-CN.js';
import en from '../src/i18n/en.js';
import ja from '../src/i18n/ja.js';
import ko from '../src/i18n/ko.js';
import { t, setLanguage, getLanguage, LANGUAGES, AUTO_LANGUAGE, detectLanguage } from '../src/i18n/index.js';

const tables = { 'zh-CN': zhCN, en, ja, ko };

function placeholders(str) {
  return Array.from(new Set(String(str).match(/\{(\w+)\}/g) || [])).sort();
}

afterEach(() => {
  vi.unstubAllGlobals();
  setLanguage('zh-CN');
});

describe('i18n tables', () => {
  it('has identical key sets in all four languages', () => {
    for (const [name, table] of Object.entries(tables)) {
      expect(Object.keys(table).sort(), name).toEqual(Object.keys(zhCN).sort());
    }
  });

  it('has identical placeholders for every key in all four languages', () => {
    for (const key of Object.keys(zhCN)) {
      for (const [name, table] of Object.entries(tables)) {
        expect(placeholders(table[key]), `${name} placeholders for ${key}`).toEqual(placeholders(zhCN[key]));
      }
    }
  });

  it('has no empty strings in all four languages', () => {
    for (const key of Object.keys(zhCN)) {
      for (const [name, table] of Object.entries(tables)) {
        expect(table[key], `${name} ${key}`).not.toBe('');
      }
    }
  });

  it('supports zh-CN, en, ja and ko languages', () => {
    expect(LANGUAGES).toEqual(['zh-CN', 'en', 'ja', 'ko']);
  });

  it('defines viewer reading mode and immersive labels in all four languages', () => {
    for (const [name, table] of Object.entries(tables)) {
      expect(table['viewer.readingMode'], name).toContain('{mode}');
      expect(table['viewer.readingMode'], name).toContain('{next}');
      expect(table['viewer.immersiveEnter'], name).toBeTruthy();
      expect(table['viewer.immersiveExit'], name).toBeTruthy();
    }
    expect(zhCN['viewer.readingMode']).toBe('阅读模式：{mode} (点击切换为{next})');
    expect(en['viewer.readingMode']).toBe('Reading mode: {mode} (click to switch to {next})');
    expect(ja['viewer.readingMode']).toBe('閲覧モード：{mode}（クリックで{next}に切り替え）');
    expect(ko['viewer.readingMode']).toBe('읽기 모드: {mode} (클릭하여 전환: {next})');
    expect(zhCN['viewer.immersiveEnter']).toBe('沉浸模式');
    expect(zhCN['viewer.immersiveExit']).toBe('退出沉浸');
    expect(en['viewer.immersiveEnter']).toBe('Immersive mode');
    expect(en['viewer.immersiveExit']).toBe('Exit immersive');
  });

  it('labels the image format conversion setting in all four languages', () => {
    const expected = {
      'zh-CN': ['图片格式转换', '不转换', 'JPEG', 'PNG'],
      en: ['Image format conversion', 'None', 'JPEG', 'PNG'],
      ja: ['画像形式の変換', '変換なし', 'JPEG', 'PNG'],
      ko: ['이미지 형식 변환', '변환 안 함', 'JPEG', 'PNG'],
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      expect(t('s.convert-image'), lang).toBe(labels[0]);
      expect(t('s.convert-image.none'), lang).toBe(labels[1]);
      expect(t('s.convert-image.jpeg'), lang).toBe(labels[2]);
      expect(t('s.convert-image.png'), lang).toBe(labels[3]);
    }
    setLanguage('zh-CN');
  });

  it('labels the auto-favorite settings and logs in all four languages', () => {
    const expected = {
      'zh-CN': {
        autoFavorite: '下载完成后加入收藏夹',
        unavailable: '未登录或无法读取收藏夹分类，暂不可用',
        category: '收藏夹分类',
        added: '已加入收藏夹：{title} → {category}',
        already: '已在收藏夹中：{title} ({category})',
        skipped: '已跳过加入收藏夹(未登录或无法读取收藏夹分类)：{title}',
        notLoggedIn: '未登录，无法加入收藏夹：{title}',
        failed: '加入收藏夹失败：{title} ({reason})',
        network: '网络错误',
        site: '站点返回错误',
      },
      en: {
        autoFavorite: 'Add to favorites after download completes',
        unavailable: 'Log in and load your favorite categories to use this',
        category: 'Favorite category',
        added: 'Added to favorites: {title} → {category}',
        already: 'Already in favorites: {title} ({category})',
        skipped: 'Skipped adding to favorites (not logged in or categories unavailable): {title}',
        notLoggedIn: 'Not logged in; cannot add to favorites: {title}',
        failed: 'Failed to add to favorites: {title} ({reason})',
        network: 'Network error',
        site: 'Site returned an error',
      },
      ja: {
        autoFavorite: 'ダウンロード完了後にお気に入りに追加',
        unavailable: 'ログインしてお気に入りカテゴリを取得すると利用できます',
        category: 'お気に入りカテゴリ',
        added: 'お気に入りに追加：{title} → {category}',
        already: 'すでにお気に入りに登録済み：{title}（{category}）',
        skipped: 'お気に入りへの追加をスキップ（未ログインまたはカテゴリ取得不可）：{title}',
        notLoggedIn: '未ログインのためお気に入りに追加できません：{title}',
        failed: 'お気に入りへの追加に失敗：{title}（{reason}）',
        network: 'ネットワークエラー',
        site: 'サイトがエラーを返しました',
      },
      ko: {
        autoFavorite: '다운로드 완료 후 즐겨찾기에 추가',
        unavailable: '로그인하고 즐겨찾기 카테고리를 불러와야 사용할 수 있습니다',
        category: '즐겨찾기 카테고리',
        added: '즐겨찾기에 추가됨: {title} → {category}',
        already: '이미 즐겨찾기에 있음: {title} ({category})',
        skipped: '즐겨찾기 추가 건너뜀(로그인하지 않았거나 카테고리를 불러올 수 없음): {title}',
        notLoggedIn: '로그인하지 않아 즐겨찾기에 추가할 수 없음: {title}',
        failed: '즐겨찾기 추가 실패: {title} ({reason})',
        network: '네트워크 오류',
        site: '사이트 오류',
      },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      const table = tables[lang];
      expect(table['s.auto-favorite'], `${lang} s.auto-favorite`).toBe(labels.autoFavorite);
      expect(table['s.auto-favorite.unavailable'], `${lang} s.auto-favorite.unavailable`).toBe(labels.unavailable);
      expect(table['s.favorite-category'], `${lang} s.favorite-category`).toBe(labels.category);
      expect(table['log.favorite.added'], `${lang} log.favorite.added`).toBe(labels.added);
      expect(table['log.favorite.already'], `${lang} log.favorite.already`).toBe(labels.already);
      expect(table['log.favorite.skipped'], `${lang} log.favorite.skipped`).toBe(labels.skipped);
      expect(table['log.favorite.notLoggedIn'], `${lang} log.favorite.notLoggedIn`).toBe(labels.notLoggedIn);
      expect(table['log.favorite.failed'], `${lang} log.favorite.failed`).toBe(labels.failed);
      expect(table['favorite.reason.network'], `${lang} favorite.reason.network`).toBe(labels.network);
      expect(table['favorite.reason.site'], `${lang} favorite.reason.site`).toBe(labels.site);
    }
    for (const [name, table] of Object.entries(tables)) {
      expect(table['s.favorite-category'], name).not.toContain('{select}');
      expect(table['s.favorite-category'], name).not.toContain('：');
      expect(table['log.favorite.added'], name).toContain('{title}');
      expect(table['log.favorite.added'], name).toContain('{category}');
      expect(table['log.favorite.failed'], name).toContain('{reason}');
    }
    expect(zhCN['s.favorite-category']).not.toContain('备注');
    expect(zhCN['log.favorite.already']).toContain('(');
    expect(zhCN['log.favorite.failed']).toContain('(');
    expect(zhCN['log.favorite.failed']).not.toContain('（');
  });

  it('labels the log subtab and gallery operation logs in all four languages', () => {
    const expected = {
      'zh-CN': {
        tab: '日志',
        viewerOpen: '打开图片浏览：{title}',
        listAdd: '加入下载清单：{title}',
        listAddRange: '加入下载清单：{title}（页码范围：{range}）',
        listRemove: '从下载清单移除：{title}',
        listClear: '清空下载清单（{count} 项）',
        listClearDone: '清除已完成的下载（{count} 项）',
      },
      en: {
        tab: 'Log',
        viewerOpen: 'Opened image browsing: {title}',
        listAdd: 'Added to download list: {title}',
        listAddRange: 'Added to download list: {title} (pages: {range})',
        listRemove: 'Removed from download list: {title}',
        listClear: 'Cleared download list ({count} items)',
        listClearDone: 'Cleared completed downloads ({count} items)',
      },
      ja: {
        tab: 'ログ',
        viewerOpen: '画像閲覧を開きました：{title}',
        listAdd: 'ダウンロードリストに追加：{title}',
        listAddRange: 'ダウンロードリストに追加：{title}（ページ範囲：{range}）',
        listRemove: 'ダウンロードリストから削除：{title}',
        listClear: 'ダウンロードリストをクリア（{count} 件）',
        listClearDone: '完了済みのダウンロードをクリア（{count} 件）',
      },
      ko: {
        tab: '로그',
        viewerOpen: '이미지 탐색 열기: {title}',
        listAdd: '다운로드 목록에 추가: {title}',
        listAddRange: '다운로드 목록에 추가: {title} (페이지 범위: {range})',
        listRemove: '다운로드 목록에서 제거: {title}',
        listClear: '다운로드 목록 비우기 ({count}개)',
        listClearDone: '완료된 다운로드 지우기 ({count}개)',
      },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      const table = tables[lang];
      expect(table['settings.tab.log'], `${lang} settings.tab.log`).toBe(labels.tab);
      expect(table['log.viewer.open'], `${lang} log.viewer.open`).toBe(labels.viewerOpen);
      expect(table['log.list.add'], `${lang} log.list.add`).toBe(labels.listAdd);
      expect(table['log.list.addRange'], `${lang} log.list.addRange`).toBe(labels.listAddRange);
      expect(table['log.list.remove'], `${lang} log.list.remove`).toBe(labels.listRemove);
      expect(table['log.list.clear'], `${lang} log.list.clear`).toBe(labels.listClear);
      expect(table['log.list.clearDone'], `${lang} log.list.clearDone`).toBe(labels.listClearDone);
    }
    setLanguage('zh-CN');
    expect(t('log.list.add', { title: 'Sample' })).toBe('加入下载清单：Sample');
    expect(t('log.list.addRange', { title: 'Sample', range: '2-3' })).toBe('加入下载清单：Sample（页码范围：2-3）');
    expect(t('log.list.clear', { count: 2 })).toBe('清空下载清单（2 项）');
    expect(t('log.viewer.open', { title: 'Sample' })).toBe('打开图片浏览：Sample');
  });

  it('labels the gallery display name setting in all four languages', () => {
    const expected = {
      'zh-CN': ['图库显示名称', '默认标题', '日文标题'],
      en: ['Gallery display name', 'Default title', 'Japanese title'],
      ja: ['ギャラリー表示名', 'デフォルトタイトル', '日本語タイトル'],
      ko: ['갤러리 표시 이름', '기본 제목', '일본어 제목'],
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      expect(t('s.gallery-title'), lang).toBe(labels[0]);
      expect(t('s.gallery-title.default'), lang).toBe(labels[1]);
      expect(t('s.gallery-title.japanese'), lang).toBe(labels[2]);
    }
    setLanguage('zh-CN');
  });

  it('labels the panel expand zoom setting in all four languages', () => {
    const expected = {
      'zh-CN': ['放大面板缩放比例', '1.25×', '1.5×'],
      en: ['Expanded panel zoom', '1.25×', '1.5×'],
      ja: ['拡大パネルの拡大率', '1.25×', '1.5×'],
      ko: ['확대 패널 배율', '1.25×', '1.5×'],
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      expect(t('s.panel-expand-zoom'), lang).toBe(labels[0]);
      expect(t('s.panel-expand-zoom.1.25'), lang).toBe(labels[1]);
      expect(t('s.panel-expand-zoom.1.5'), lang).toBe(labels[2]);
    }
    setLanguage('zh-CN');
  });

  it('defines the remove-confirmation label in all four languages', () => {
    expect(zhCN['listing.confirmRemove']).toBe('确认移除？');
    expect(en['listing.confirmRemove']).toBe('Confirm remove?');
    expect(ja['listing.confirmRemove']).toBe('削除しますか？');
    expect(ko['listing.confirmRemove']).toBe('삭제할까요?');
  });

  it('uses the downloaded label for list.status.done in all four languages', () => {
    expect(zhCN['list.status.done']).toBe('已下载');
    expect(en['list.status.done']).toBe('Downloaded');
    expect(ja['list.status.done']).toBe('ダウンロード済み');
    expect(ko['list.status.done']).toBe('다운로드됨');
  });

  it('labels the launcher as EH Ultimate in all four languages', () => {
    for (const [name, table] of Object.entries(tables)) {
      expect(table['launcher.label'], name).toBe('EH Ultimate');
    }
    expect(zhCN['launcher.open']).toBe('打开 EH Ultimate');
    expect(zhCN['launcher.aria']).toBe('EH Ultimate，{meta}');
    expect(en['launcher.open']).toBe('Open EH Ultimate');
    expect(en['launcher.aria']).toBe('EH Ultimate, {meta}');
    expect(ja['launcher.open']).toBe('EH Ultimate を開く');
    expect(ja['launcher.aria']).toBe('EH Ultimate、{meta}');
    expect(ko['launcher.open']).toBe('EH Ultimate 열기');
    expect(ko['launcher.aria']).toBe('EH Ultimate, {meta}');
    expect(en['panel.title']).toBe('E-Hentai / ExHentai Ultimate');
  });

  it('labels the panel drag hint in all four languages', () => {
    expect(zhCN['panel.drag']).toBe('拖动面板头部移动，松手自动停靠到最近的角');
    expect(en['panel.drag']).toBe('Drag the panel header to move; release to dock to the nearest corner');
    expect(ja['panel.drag']).toBe('パネルのヘッダーをドラッグして移動し、離すと最も近い角にドッキングします');
    expect(ko['panel.drag']).toBe('패널 헤더를 드래그해 이동하고, 놓으면 가장 가까운 모서리에 도킹됩니다');
  });

  it('labels the panel minimize button with neutral copy in all four languages', () => {
    expect(zhCN['panel.minimize']).toBe('最小化');
    expect(en['panel.minimize']).toBe('Minimize');
    expect(ja['panel.minimize']).toBe('最小化');
    expect(ko['panel.minimize']).toBe('최소화');
  });

  it('labels the gallery metadata multi-select and info fields in all four languages', () => {
    const expected = {
      'zh-CN': {
        label: '保存漫画信息',
        txt: 'txt 格式 (info.txt)',
        json: 'json 格式 (info.json)',
        comment: '压缩包注释',
        shortTxt: 'txt',
        shortJson: 'json',
        shortComment: '注释',
        none: '未选择',
        all: '全部',
        title: '标题',
        tags: '标签',
        separator: '：',
      },
      en: {
        label: 'Save gallery info',
        txt: 'txt format (info.txt)',
        json: 'json format (info.json)',
        comment: 'Archive comment',
        shortTxt: 'txt',
        shortJson: 'json',
        shortComment: 'Comment',
        none: 'None selected',
        all: 'All',
        title: 'Title',
        tags: 'Tags',
        separator: ': ',
      },
      ja: {
        label: 'ギャラリー情報を保存',
        txt: 'txt 形式 (info.txt)',
        json: 'json 形式 (info.json)',
        comment: 'ZIP コメント',
        shortTxt: 'txt',
        shortJson: 'json',
        shortComment: 'コメント',
        none: '未選択',
        all: 'すべて',
        title: 'タイトル',
        tags: 'タグ',
        separator: '：',
      },
      ko: {
        label: '갤러리 정보 저장',
        txt: 'txt 형식 (info.txt)',
        json: 'json 형식 (info.json)',
        comment: '압축 파일 주석',
        shortTxt: 'txt',
        shortJson: 'json',
        shortComment: '주석',
        none: '선택 안 함',
        all: '전체',
        title: '제목',
        tags: '태그',
        separator: ': ',
      },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      expect(t('s.save-meta'), lang).toBe(labels.label);
      expect(t('s.save-meta.option.txt'), lang).toBe(labels.txt);
      expect(t('s.save-meta.option.json'), lang).toBe(labels.json);
      expect(t('s.save-meta.option.comment'), lang).toBe(labels.comment);
      expect(t('s.save-meta.short.txt'), lang).toBe(labels.shortTxt);
      expect(t('s.save-meta.short.json'), lang).toBe(labels.shortJson);
      expect(t('s.save-meta.short.comment'), lang).toBe(labels.shortComment);
      expect(t('s.save-meta.summary.none'), lang).toBe(labels.none);
      expect(t('s.save-meta.summary.all'), lang).toBe(labels.all);
      expect(t('meta.title'), lang).toBe(labels.title);
      expect(t('meta.tags'), lang).toBe(labels.tags);
      expect(t('meta.separator'), lang).toBe(labels.separator);
    }
    for (const [name, table] of Object.entries(tables)) {
      expect(table['s.meta-txt'], name).toBeUndefined();
      expect(table['s.meta-json'], name).toBeUndefined();
      expect(table['s.meta-comment'], name).toBeUndefined();
    }
    setLanguage('zh-CN');
  });

  it('defines the auto language option in all four languages', () => {
    expect(AUTO_LANGUAGE).toBe('auto');
    expect(zhCN['settings.language.auto']).toBe('自动');
    expect(en['settings.language.auto']).toBe('Auto');
    expect(ja['settings.language.auto']).toBe('自動');
    expect(ko['settings.language.auto']).toBe('자동');
  });

  it('spells out the built-in SHA-1 image checksum in all four languages', () => {
    expect(zhCN['settings.builtin.list']).toContain('图片 SHA-1 校验 (对比 URL 里的校验值，可发现 H@H 传坏的图)');
    expect(en['settings.builtin.list']).toContain('Image SHA-1 checksum (against the hash in the image URL, catches corrupted H@H transfers)');
    expect(ja['settings.builtin.list']).toContain('画像の SHA-1 チェックサム (画像 URL のハッシュ値と照合し、H@H 転送による破損を検出)');
    expect(ko['settings.builtin.list']).toContain('이미지 SHA-1 체크섬 (이미지 URL의 해시 값과 비교하여 H@H 전송 중 손상된 이미지 감지)');
    for (const [name, table] of Object.entries(tables)) {
      expect(table['settings.builtin.list'], name).not.toContain('校验和校验');
      expect(table['settings.builtin.list'], name).toContain('SHA-1');
    }
  });

  it('includes the v2 product keys and drops removed settings keys', () => {
    for (const key of [
      'panel.title', 'panel.minimize', 'panel.expand', 'panel.restore', 'panel.drag', 'tab.current', 'tab.listing', 'tab.list', 'tab.settings',
      'account.toggle', 'account.quotaLabel', 'account.quotaValue', 'account.quota.ip', 'account.quota.loading', 'account.quota.empty', 'account.ip', 'account.ip.normal', 'account.ip.banned', 'account.ip.bannedRemaining', 'account.ip.restricted', 'account.ip.suspended', 'account.ip.loading', 'account.ip.unknown', 'account.ip.fetchFailed', 'account.fetchFailed', 'account.fetchFailedCache', 'account.updated', 'account.updated.never', 'account.refresh', 'account.duration.hm', 'account.duration.h', 'account.duration.m', 'account.duration.s',
      'viewer.title', 'viewer.page', 'viewer.prev', 'viewer.next', 'viewer.close', 'viewer.imageMode', 'viewer.imageModeShort.resample', 'viewer.imageModeShort.full', 'viewer.hint', 'viewer.strip', 'viewer.empty', 'viewer.open',
      'viewer.nextGallery', 'viewer.prevGallery', 'viewer.nextGalleryLabel', 'viewer.prevGalleryLabel', 'viewer.loadingSwitch', 'viewer.zoomHint', 'viewer.full.loading', 'viewer.resample.loading', 'viewer.full.error', 'viewer.resample.error', 'viewer.full.fallback', 'viewer.full.error.network', 'viewer.full.error.timeout', 'viewer.full.error.quota', 'viewer.full.error.forbidden', 'viewer.full.error.parse', 'viewer.full.error.mime', 'viewer.full.error.http', 'viewer.full.error.unknown', 's.viewer-image', 's.viewer-image.resample', 's.viewer-image.full', 's.viewer-batch', 's.viewer-zoom', 's.viewer-reading', 's.viewer-reading.single', 's.viewer-reading.continuous', 'settings.tab.viewer', 's.download-image', 's.download-image.original', 's.download-image.resample', 's.convert-image', 's.convert-image.none', 's.convert-image.jpeg', 's.convert-image.png', 's.gallery-title', 's.gallery-title.default', 's.gallery-title.japanese', 's.panel-expand-zoom', 's.panel-expand-zoom.1.25', 's.panel-expand-zoom.1.5',
      'log.title', 'log.empty', 'log.clear', 'log.gallery.start', 'log.gallery.pause', 'log.gallery.resume', 'log.gallery.done', 'log.gallery.failed', 'log.page.start', 'log.page.done', 'log.page.failed', 'log.page.retry', 'log.quota', 'log.network',
      'settings.tab.log', 'log.viewer.open', 'log.list.add', 'log.list.addRange', 'log.list.remove', 'log.list.clear', 'log.list.clearDone',
      'launcher.label', 'launcher.open', 'launcher.aria', 'launcher.active', 'launcher.paused', 'launcher.queued', 'launcher.failed',
      'gallery.cost', 'gallery.quotaShort', 'gallery.large.note', 'gallery.large.batchNote',
      'cost.gp', 'cost.gp.title',
      'listing.detected', 'listing.detected.one', 'listing.addAllInline',
      'list.summary.one', 'list.summary.g1', 'list.summary.p1', 'list.split',
      'list.output', 'list.cost',
      'progress.result.doneSummary', 'progress.result.failedSummary', 'progress.page.moreBefore', 'progress.page.retry',
      'settings.builtin.title', 'settings.template.gid', 'settings.template.token.title',
      'settings.template.category', 'settings.template.category.title',
      's.number-images', 's.dir-name', 's.file-name', 's.store-in-fs', 's.save-meta', 's.save-meta.option.txt', 's.save-meta.option.json', 's.save-meta.option.comment', 's.save-meta.short.txt', 's.save-meta.short.json', 's.save-meta.short.comment', 's.save-meta.summary.none', 's.save-meta.summary.all', 'meta.title', 'meta.tags', 'meta.separator', 'n.compression', 'n.storeInFs',
    ]) {
      expect(zhCN[key], `zh-CN ${key}`).toBeDefined();
      expect(en[key], `en ${key}`).toBeDefined();
    }
    for (const key of [
      'viewer.zoom', 'viewer.zoomIn', 'viewer.zoomOut', 'viewer.zoomReset',
      'viewer.imageModeShort.sprite', 's.viewer-image.sprite', 'status.total',
      's.delay-request', 's.number-real-index', 's.number-auto-retry', 's.auto-download-cancel',
      's.recheck-file-name', 's.ignore-torrent', 's.status-in-title', 's.hide-image-limits',
      's.hide-estimated-cost', 's.force-resized', 's.never-new-url', 's.never-send-nl',
      's.never-warn-peak-hours', 's.never-warn-limits', 's.never-warn-large-gallery',
      's.fs-size', 's.play-silent-music', 's.save-info', 's.save-info-list',
      's.replace-with-full-width', 's.force-pause', 's.save-as-cbz', 's.pass-cookies',
      's.force-as-login', 's.original-download-domain', 's.checksum', 's.patch-tm',
      'gallery.files', 'gallery.fileName', 'gallery.dirName', 'gallery.templates', 'gallery.number',
      'gallery.limit', 'gallery.available', 'gallery.total', 'gallery.limit.title', 'gallery.available.title',
      'box.limit', 'box.limit.suspended', 'box.limit.ipBanned', 'quota.summary', 'list.quota',
      'list.footNote', 'list.split.selectAll', 'list.split.invert', 'list.split.clear',
    ]) {
      expect(zhCN[key], `removed ${key}`).toBeUndefined();
      expect(en[key], `removed ${key}`).toBeUndefined();
    }
  });

  it('drops dead i18n keys removed in the 2A cleanup', () => {
    const removed = [
      'box.numberImages', 'box.range', 'box.settings', 'box.peakHint', 'box.ancientHint', 'box.fileName', 'box.dirName', 'box.cost', 'box.cost.tooltip',
      'pause.pause', 'pause.resume', 'pause.force', 'pause.normal',
      'progress.forcePaused', 'progress.pausedToast', 'progress.resumedToast', 'progress.result.dismiss',
      'dialog.blobError', 'dialog.blobErrorConfirm', 'dialog.downloadFinishedAt', 'dialog.generatingZip', 'dialog.generatingBlob', 'dialog.redownload',
      'dialog.zipArrayBufferError', 'dialog.zipArrayBufferErrorConfirm', 'dialog.writingFile', 'dialog.zipSavedToFile', 'dialog.writeFileError',
      'dialog.calculatingExtra', 'dialog.preparingSaveLocation', 'dialog.partialFailedConfirm', 'dialog.fetchImagesFailedConfirm', 'dialog.quotaConfirm',
      'dialog.quotaCancelConfirm', 'dialog.saveDownloadedConfirm', 'dialog.suspendedConfirm', 'dialog.wrongPages', 'dialog.noMatchingPages',
      'dialog.fetchingFromMpv', 'dialog.startDownloadingAt', 'dialog.largeGalleryConfirm', 'dialog.runningConfirm', 'dialog.notLoggedInConfirm',
      'dialog.ancientConfirm', 'dialog.peakConfirm', 'dialog.limitsConfirm', 'dialog.patchFailed', 'dialog.revertPatchFailed', 'dialog.close',
      'dialog.forceDownloadTips.before', 'dialog.forceDownloadTips.link', 'dialog.forceDownloadTips.after', 'dialog.forceDownloadTips.linkTitle',
      'dialog.closeTips.title', 'dialog.closeTips.detail',
      'info.page', 'info.downloadedAt', 'info.category', 'info.uploader', 'info.rating', 'info.tags', 'info.uploaderComment',
      'gallery.inList', 'gallery.startedToast',
      'listing.removeOne',
      'list.detail.queued', 'list.detail.queued.one', 'list.action.cancel', 'list.split.selected', 'list.split.excluded', 'list.split.noPages',
      'list.split.allExcluded', 'list.split.estimated',
      'log.retry',
      'settings.dirty', 'settings.save',
      'box.title', 'box.download', 'box.range.placeholder', 'dialog.torrentConfirm', 'settings.savedToast',
    ];
    for (const [name, table] of Object.entries(tables)) {
      for (const key of removed) expect(table[key], `${name} ${key}`).toBeUndefined();
    }
  });

  it('lists only {category} for the gallery category template and documents the token tooltip', () => {
    setLanguage('zh-CN');
    expect(t('settings.template.category')).toBe('<code>{category}</code> 画廊分类 (输出大写，如 DOUJINSHI)');
    expect(t('settings.template.category')).not.toContain('{tag}');
    expect(t('settings.template.category.title')).toBe('画廊分类名称，例如 Doujinshi、Manga、Non-H，输出为大写。');
    expect(t('settings.template.category.title')).not.toContain('{tag}');
    expect(t('settings.template.token.title')).toBe('画廊 token，可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/');
    setLanguage('en');
    expect(t('settings.template.category')).toBe('<code>{category}</code> Gallery category (uppercase, e.g. DOUJINSHI)');
    expect(t('settings.template.category')).not.toContain('{tag}');
    expect(t('settings.template.category.title')).toBe('Gallery category name, e.g. Doujinshi, Manga, Non-H, output in uppercase.');
    expect(t('settings.template.category.title')).not.toContain('{tag}');
    expect(t('settings.template.token.title')).toBe('Gallery token, found in the address bar like exhentai.org/g/[GID]/[Token]/');
  });

  it('uses the simplified number-images separator label', () => {
    setLanguage('zh-CN');
    expect(t('s.number-images', { input: '[ ]' })).toBe('为图片编号添加分隔符 [ ]');
    setLanguage('en');
    expect(t('s.number-images', { input: '[ ]' })).toBe('Add separator to image numbering [ ]');
  });

  it('labels per-gallery cost as 预计成本 / Estimated cost', () => {
    setLanguage('zh-CN');
    expect(t('gallery.cost', { cost: 424 })).toBe('预计成本: 424');
    expect(t('gallery.quotaShort', { cost: 424 })).toBe('预计成本: 424');
    expect(t('list.cost', { cost: 424 })).toBe('预计成本: 424');
    setLanguage('en');
    expect(t('gallery.cost', { cost: 424 })).toBe('Estimated cost: 424');
    expect(t('gallery.quotaShort', { cost: 424 })).toBe('Estimated cost: 424');
    expect(t('list.cost', { cost: 424 })).toBe('Estimated cost: 424');
  });

  it('formats viewer gallery switch hints in both languages', () => {
    setLanguage('zh-CN');
    expect(t('viewer.nextGallery', { title: 'Second' })).toBe('下一个画廊：Second');
    expect(t('viewer.prevGallery', { title: 'First' })).toBe('上一个画廊：First');
    expect(t('viewer.nextGalleryLabel')).toBe('下一个画廊');
    expect(t('viewer.prevGalleryLabel')).toBe('上一个画廊');
    expect(t('viewer.loadingSwitch')).toBe('加载中…');
    setLanguage('en');
    expect(t('viewer.nextGallery', { title: 'Second' })).toBe('Next gallery: Second');
    expect(t('viewer.prevGallery', { title: 'First' })).toBe('Previous gallery: First');
    expect(t('viewer.nextGalleryLabel')).toBe('Next gallery');
    expect(t('viewer.prevGalleryLabel')).toBe('Previous gallery');
    expect(t('viewer.loadingSwitch')).toBe('Loading…');
  });

  it('formats large-gallery auto-split warnings in all four languages', () => {
    setLanguage('zh-CN');
    const zh = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600', limit: '768.0 MB' });
    expect(zh).toContain('350.0 MB');
    expect(zh).toContain('600 页');
    expect(zh).toContain('768.0 MB');
    expect(zh).toContain('自动拆分');
    expect(zh).toContain('多个 Zip');
    setLanguage('en');
    const enText = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600', limit: '768.0 MB' });
    expect(enText).toContain('350.0 MB');
    expect(enText).toContain('600 pages');
    expect(enText).toContain('768.0 MB');
    expect(enText).toContain('split into multiple Zip');
    setLanguage('ja');
    const jaText = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600', limit: '768.0 MB' });
    expect(jaText).toContain('350.0 MB');
    expect(jaText).toContain('600 ページ');
    expect(jaText).toContain('768.0 MB');
    expect(jaText).toContain('複数の Zip');
    setLanguage('ko');
    const koText = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600', limit: '768.0 MB' });
    expect(koText).toContain('350.0 MB');
    expect(koText).toContain('600 페이지');
    expect(koText).toContain('768.0 MB');
    expect(koText).toContain('여러 Zip');
  });

  it('formats the account status strip in both languages', () => {
    setLanguage('zh-CN');
    expect(t('account.toggle')).toBe('账号状态');
    expect(t('account.quotaLabel')).toBe('图片配额');
    expect(t('account.quotaValue', { cur: '1,234', total: '5,000', available: '3,766' })).toBe('1,234/5,000 (可用 3,766)');
    expect(t('account.quota.ip')).toBe('按 IP 计算 (不显示具体数值)');
    expect(t('account.ip')).toBe('IP 状态');
    expect(t('account.ip.normal')).toBe('正常');
    expect(t('account.ip.banned')).toBe('受限 (IP 被暂时封禁)');
    expect(t('account.ip.bannedRemaining', { time: '59 分钟' })).toBe('受限 · 剩余 59 分钟');
    expect(t('account.ip.restricted')).toBe('受限 (1280x)');
    expect(t('account.ip.suspended')).toBe('账号被暂停');
    expect(t('account.ip.loading')).toBe('加载中');
    expect(t('account.updated', { time: '19:40' })).toBe('更新于 19:40');
    expect(t('account.duration.hm', { hours: 2, minutes: 30 })).toBe('2 小时 30 分钟');
    expect(t('account.duration.m', { minutes: 59 })).toBe('59 分钟');
    expect(t('account.duration.s', { seconds: 45 })).toBe('45 秒');
    setLanguage('en');
    expect(t('account.toggle')).toBe('Account status');
    expect(t('account.quotaLabel')).toBe('Image quota');
    expect(t('account.quotaValue', { cur: '1,234', total: '5,000', available: '3,766' })).toBe('1,234/5,000 (available 3,766)');
    expect(t('account.quota.ip')).toBe('IP-based (no numbers)');
    expect(t('account.ip')).toBe('IP status');
    expect(t('account.ip.normal')).toBe('Normal');
    expect(t('account.ip.banned')).toBe('Restricted (IP temporarily banned)');
    expect(t('account.ip.bannedRemaining', { time: '59m' })).toBe('Restricted · 59m left');
    expect(t('account.ip.restricted')).toBe('Restricted (1280x)');
    expect(t('account.ip.suspended')).toBe('Account suspended');
    expect(t('account.ip.loading')).toBe('Loading');
    expect(t('account.updated', { time: '19:40' })).toBe('Updated 19:40');
    expect(t('account.duration.hm', { hours: 2, minutes: 30 })).toBe('2h 30m');
    expect(t('account.duration.m', { minutes: 59 })).toBe('59m');
    expect(t('account.duration.s', { seconds: 45 })).toBe('45s');
  });

  it('labels the viewer image source setting and image states in both languages', () => {
    setLanguage('zh-CN');
    expect(t('s.viewer-image')).toBe('图片浏览');
    expect(zhCN['s.viewer-image.sprite']).toBeUndefined();
    expect(t('s.viewer-image.resample')).toBe('1280x 缩放图');
    expect(t('s.viewer-image.full')).toBe('原图');
    expect(t('viewer.title')).toBe('图片浏览');
    expect(t('viewer.imageMode', { mode: '1280x 缩放图', next: '原图' })).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
    expect(zhCN['viewer.imageModeShort.sprite']).toBeUndefined();
    expect(t('viewer.imageModeShort.resample')).toBe('1280x');
    expect(t('viewer.imageModeShort.full')).toBe('原图');
    expect(t('viewer.full.loading')).toBe('正在加载原图…');
    expect(t('viewer.resample.loading')).toBe('正在加载 1280x 缩放图…');
    expect(t('viewer.full.error', { reason: '网络错误' })).toBe('原图加载失败：网络错误');
    expect(t('viewer.resample.error', { reason: '网络错误' })).toBe('缩放图加载失败：网络错误');
    expect(t('viewer.full.fallback')).toBe('已回退为缩放图');
    expect(t('viewer.full.error.quota')).toContain('共享 IP 节点');
    expect(t('viewer.full.error.quota')).toContain('1280x');
    expect(t('viewer.full.error.http', { status: 403 })).toBe('HTTP 403');
    expect(t('s.viewer-batch', { input: '5' })).toBe('浏览前后各预加载 5 张图片 (1–10)');
    expect(t('s.download-image')).toBe('下载图片');
    expect(t('s.download-image.original')).toBe('原图');
    expect(t('s.download-image.resample')).toBe('1280x 缩放图');
    expect(t('account.fetchFailedCache', { time: '13:45' })).toBe('获取失败 · 显示缓存 (13:45)');
    setLanguage('en');
    expect(t('s.viewer-image')).toBe('Image browsing');
    expect(en['s.viewer-image.sprite']).toBeUndefined();
    expect(t('s.viewer-image.resample')).toBe('1280x resized image');
    expect(t('s.viewer-image.full')).toBe('Original image');
    expect(t('viewer.title')).toBe('Image browsing');
    expect(t('viewer.imageMode', { mode: '1280x resized image', next: 'Original image' })).toBe('Image browsing: 1280x resized image (click to switch to Original image)');
    expect(en['viewer.imageModeShort.sprite']).toBeUndefined();
    expect(t('viewer.imageModeShort.full')).toBe('Original');
    expect(t('viewer.full.loading')).toBe('Loading original image…');
    expect(t('viewer.resample.loading')).toBe('Loading 1280x image…');
    expect(t('viewer.full.error', { reason: 'Network error' })).toBe('Failed to load original image: Network error');
    expect(t('viewer.resample.error', { reason: 'Network error' })).toBe('Failed to load 1280x image: Network error');
    expect(t('viewer.full.fallback')).toBe('Fell back to 1280x image');
    expect(t('viewer.full.error.quota')).toContain('shared IP node');
    expect(t('s.viewer-batch', { input: '5' })).toBe('Prefetch 5 image(s) ahead and behind in Browse (1–10)');
    expect(t('s.download-image')).toBe('Download image');
    expect(t('s.download-image.original')).toBe('Original image');
    expect(t('s.download-image.resample')).toBe('1280x resized image');
    expect(t('account.fetchFailedCache', { time: '13:45' })).toBe('Fetch failed · showing cache (13:45)');
    expect(t('viewer.full.error.http', { status: 403 })).toBe('HTTP 403');
  });

  it('labels the failed page retry action in all four languages', () => {
    expect(zhCN['progress.page.retry']).toBe('继续下载');
    expect(en['progress.page.retry']).toBe('Resume');
    expect(ja['progress.page.retry']).toBe('ダウンロードを再開');
    expect(ko['progress.page.retry']).toBe('다운로드 계속');
  });

  it('labels browse, wheel and double-click zoom and reading mode controls in all four languages', () => {
    const expected = {
      'zh-CN': { zoomHint: '滚轮缩放 · 双击切换', tab: '浏览', reading: '阅读模式', single: '单页模式', continuous: '连续模式', browse: '图片浏览' },
      en: { zoomHint: 'wheel to zoom · double-click to toggle', tab: 'Browse', reading: 'Reading mode', single: 'Single Page', continuous: 'Continuous', browse: 'Image browsing' },
      ja: { zoomHint: 'ホイールでズーム · ダブルクリックで切替', tab: '閲覧', reading: '閲覧モード', single: '単ページモード', continuous: '連続モード', browse: '画像閲覧' },
      ko: { zoomHint: '휠로 확대/축소 · 더블 클릭으로 전환', tab: '탐색', reading: '읽기 모드', single: '단일 페이지 모드', continuous: '연속 모드', browse: '이미지 탐색' },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      expect(t('viewer.zoomHint'), lang).toBe(labels.zoomHint);
      expect(t('viewer.title'), lang).toBe(labels.browse);
      expect(t('s.viewer-image'), lang).toBe(labels.browse);
      expect(t('settings.tab.viewer'), lang).toBe(labels.tab);
      expect(t('s.viewer-reading'), lang).toBe(labels.reading);
      expect(t('s.viewer-reading.single'), lang).toBe(labels.single);
      expect(t('s.viewer-reading.continuous'), lang).toBe(labels.continuous);
      expect(t('s.viewer-zoom'), lang).toContain('100% ↔ 150%');
      expect(t('s.viewer-zoom'), lang).toMatch(/滚轮|wheel|ホイール|휠/i);
      expect(t('s.viewer-zoom'), lang).toMatch(/双击|double-click|ダブルクリック|더블 클릭/i);
      expect(t('s.viewer-zoom'), lang).not.toMatch(/缩放按钮|zoom button|ズームボタン|확대 버튼/i);
      for (const key of ['viewer.zoom', 'viewer.zoomIn', 'viewer.zoomOut', 'viewer.zoomReset']) {
        expect(tables[lang][key], `${lang} ${key}`).toBeUndefined();
      }
    }
    setLanguage('zh-CN');
  });

  it('documents viewer keyboard hints in both languages', () => {
    setLanguage('zh-CN');
    expect(t('viewer.hint')).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭');
    expect(t('viewer.zoomHint')).toBe('滚轮缩放 · 双击切换');
    expect(t('viewer.strip')).toBe('页面缩略图');
    setLanguage('en');
    expect(t('viewer.hint')).toBe('←/→ flip pages · ↑/↓ previous/next manga · Esc to close');
    expect(t('viewer.zoomHint')).toBe('wheel to zoom · double-click to toggle');
    expect(t('viewer.strip')).toBe('Page thumbnails');
  });

  it('uses the official Image Limits term for GP cost in both languages', () => {
    setLanguage('zh-CN');
    expect(t('cost.gp', { leastCost: '35', gp: '243' })).toBe('35 Image Limits + 243 GP');
    expect(t('cost.gp.title', { leastCost: '35', gp: '243' })).toBe('预计成本：35 Image Limits (图片浏览额度) + 243 GP (Gallery Points，下载原图所需)');
    setLanguage('en');
    expect(t('cost.gp', { leastCost: '35', gp: '243' })).toBe('35 Image Limits + 243 GP');
    expect(t('cost.gp.title', { leastCost: '35', gp: '243' })).toBe('Estimated cost: 35 Image Limits (image viewing quota) + 243 GP (Gallery Points, for original images)');
  });
});

describe('language detection', () => {
  it('detects supported browser languages in order', () => {
    expect(detectLanguage('zh-CN')).toBe('zh-CN');
    expect(detectLanguage('zh-TW')).toBe('zh-CN');
    expect(detectLanguage('zh')).toBe('zh-CN');
    expect(detectLanguage('ja')).toBe('ja');
    expect(detectLanguage('ja-JP')).toBe('ja');
    expect(detectLanguage('ko')).toBe('ko');
    expect(detectLanguage('ko-KR')).toBe('ko');
    expect(detectLanguage('en-US')).toBe('en');
    expect(detectLanguage('fr-FR')).toBe('en');
    expect(detectLanguage('de')).toBe('en');
    expect(detectLanguage('')).toBe('en');
    expect(detectLanguage(null)).toBe('en');
    expect(detectLanguage(undefined)).toBe('en');
    expect(detectLanguage(['fr-FR', 'ja-JP'])).toBe('ja');
    expect(detectLanguage(['fr-FR', 'de', 'ko-KR', 'ja-JP'])).toBe('ko');
    expect(detectLanguage(['fr-FR', 'de'])).toBe('en');
  });

  it('resolves setLanguage(auto) from navigator.languages', () => {
    vi.stubGlobal('navigator', { languages: ['zh-TW', 'en-US'], language: 'zh-TW' });
    expect(setLanguage('auto')).toBe('zh-CN');
    expect(getLanguage()).toBe('zh-CN');
    expect(t('tab.settings')).toBe('设置');

    vi.stubGlobal('navigator', { languages: ['ja-JP', 'en-US'], language: 'ja-JP' });
    expect(setLanguage('auto')).toBe('ja');
    expect(getLanguage()).toBe('ja');
    expect(t('tab.settings')).toBe('設定');

    vi.stubGlobal('navigator', { languages: ['ko-KR', 'en-US'], language: 'ko-KR' });
    expect(setLanguage('auto')).toBe('ko');
    expect(getLanguage()).toBe('ko');
    expect(t('tab.settings')).toBe('설정');

    vi.stubGlobal('navigator', { languages: ['en-US'], language: 'en-US' });
    expect(setLanguage('auto')).toBe('en');
    expect(getLanguage()).toBe('en');
    expect(t('tab.settings')).toBe('Settings');

    vi.stubGlobal('navigator', { languages: ['fr-FR'], language: 'fr-FR' });
    expect(setLanguage('auto')).toBe('en');
    expect(getLanguage()).toBe('en');
  });

  it('resolves setLanguage(auto) from navigator.language when languages is missing', () => {
    vi.stubGlobal('navigator', { language: 'ja-JP' });
    expect(setLanguage('auto')).toBe('ja');
    expect(getLanguage()).toBe('ja');
    vi.stubGlobal('navigator', { language: 'ko-KR' });
    expect(setLanguage('auto')).toBe('ko');
    expect(getLanguage()).toBe('ko');
  });

  it('falls back to en for auto when navigator is missing', () => {
    vi.stubGlobal('navigator', undefined);
    expect(setLanguage('auto')).toBe('en');
    expect(getLanguage()).toBe('en');
    expect(t('tab.settings')).toBe('Settings');
  });

  it('keeps the zh-CN fallback for unknown non-auto languages', () => {
    expect(setLanguage('fr')).toBe('zh-CN');
    expect(getLanguage()).toBe('zh-CN');
  });
});

describe('t()', () => {
  it('defaults to zh-CN', () => {
    expect(getLanguage()).toBe('zh-CN');
    expect(t('tab.settings')).toBe('设置');
    expect(t('list.heading')).toBe('下载清单');
  });

  it('interpolates named placeholders', () => {
    expect(t('account.quotaValue', { cur: '1,234', total: '5,000', available: '3,766' })).toBe('1,234/5,000 (可用 3,766)');
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('重试中 (2/3) ...');
    expect(t('list.summary', { count: 5, pages: 12 })).toBe('5 个画廊 · 共 12 页');
  });

  it('keeps missing placeholders and returns the key for unknown keys', () => {
    expect(t('progress.retrying', { current: 2 })).toBe('重试中 (2/{max}) ...');
    expect(t('missing.key')).toBe('missing.key');
  });

  it('switches language with setLanguage and falls back to zh-CN', () => {
    setLanguage('en');
    expect(getLanguage()).toBe('en');
    expect(t('tab.settings')).toBe('Settings');
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('Retrying (2/3) ...');
    setLanguage('fr');
    expect(getLanguage()).toBe('zh-CN');
    expect(t('tab.settings')).toBe('设置');
  });

  it('translates Japanese and Korean UI strings', () => {
    setLanguage('ja');
    expect(getLanguage()).toBe('ja');
    expect(t('tab.settings')).toBe('設定');
    expect(t('list.heading')).toBe('ダウンロードリスト');
    expect(t('viewer.title')).toBe('画像閲覧');
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('再試行中 (2/3) ...');
    setLanguage('ko');
    expect(getLanguage()).toBe('ko');
    expect(t('tab.settings')).toBe('설정');
    expect(t('list.heading')).toBe('다운로드 목록');
    expect(t('viewer.title')).toBe('이미지 탐색');
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('재시도 중 (2/3) ...');
  });

  it('does not interpolate when params are omitted', () => {
    expect(t('settings.template.gid')).toBe('<code>{gid}</code> 画廊 GID');
    expect(t('s.number-images')).toBe('为图片编号添加分隔符 {input}');
  });
});

describe('main.js UI text', () => {
  it('contains no hardcoded Chinese characters', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');
    const matches = source.match(/[\u4e00-\u9fff]+/g) || [];
    expect(matches).toEqual([]);
  });
});

describe('range dialog labels', () => {
  it('reuses the four-language page range labels for the long-press dialog', () => {
    const keys = ['gallery.range', 'gallery.range.placeholder', 'gallery.range.title', 'list.split.rangeApply', 'list.split.rangeInvalid', 'list.split.noSelection', 'settings.cancel'];
    for (const [name, table] of Object.entries(tables)) {
      for (const key of keys) expect(table[key], `${name} ${key}`).toBeTruthy();
    }
    expect(zhCN['gallery.range']).toBe('页码范围');
    expect(zhCN['gallery.range.placeholder']).toBe('例如 -10,!8,12,14-20,70-');
    expect(zhCN['list.split.rangeApply']).toBe('应用');
    expect(zhCN['settings.cancel']).toBe('取消');
    expect(zhCN['list.split.rangeInvalid']).toBe('页码范围格式不正确');
    expect(zhCN['list.split.noSelection']).toBe('未选择任何图片');
    expect(en['gallery.range']).toBe('Pages Range');
    expect(en['list.split.rangeApply']).toBe('Apply');
    expect(en['settings.cancel']).toBe('Cancel');
    expect(ja['gallery.range']).toBe('ページ範囲');
    expect(ja['settings.cancel']).toBe('キャンセル');
    expect(ko['gallery.range']).toBe('페이지 범위');
    expect(ko['settings.cancel']).toBe('취소');
  });
});
