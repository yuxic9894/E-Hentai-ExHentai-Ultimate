# Changelog

## [2.0.37] - 2026-12-29

- **队列派生数据缓存（性能审计 P0-3）**：`src/core/download-list.js` 新增并导出 `countSelectedPages(options, totalPages)` 计数版页码选择（不物化数组，语义与 `resolveSelectedPages(...).length` 一致），`src/ui/format.js` 的 `itemSelectedTotal` / `itemPageTotal` 回退路径改用计数版。新增 `src/core/derived-cache.js`（`createDerivedCache()`）：以 `WeakMap` 按条目 / 列表引用 / 当前画廊对象缓存 `{ selectedPages, cost, outputName }`，键由影响结果的字段值拼接（`gid`、`token`、`title`、`subtitle`、`category`、`uploader`、`sizeKB` / `fileSizeKB`、`posted`、总页数、`options.range`、`options.excludedPages`、`options.fileName`、`options.dirName`、`setting['download-image']`、`setting['file-name']`、`setting['dir-name']`、分辨率设置各字段、`state.isTor` 以及当前 GP 需求状态 `isGPRequired(now, posted)`），字段变化（含 `downloadList.update` 原地修改条目与列表引用原地补丁）即失效；GP 需求（高峰时段 / 新近 / 古早画廊 / 捐赠状态）翻转时同样失效，其余情况命中缓存。`src/main.js` 的 `getViewModel` 仅在面板可见且位于「下载清单」标签时计算队列全量 `itemCosts` / `itemSelectedPages` / `itemOutputs`，仅在「本页画廊」标签（列表页）计算 `listingCosts` / `listingSelectedPages`，仅对当前展开 / 分栏详情条目计算详情所需 cost / output；当前画廊成本与选中数走缓存计数；`queueByGid`、警告、启动器文本、清单底部统计与其余返回值保持不变。
- **实测（Playwright Chromium 无头，200 项 × 3000 页队列；同一台机器基线 v2.0.36 vs v2.0.37）**：`getViewModel` 每次渲染（CPU profile 子树）清单标签 13.27 → 0.31 ms、本页画廊标签 13.34 → 0.12 ms、当前画廊标签 15.53 → 0.14 ms；清单标签点击（含 455 KB HTML 解析与 morph）中位 27.9 → 14.2 ms，本页画廊标签点击 15.2 → 1.3 ms，当前画廊标签点击 18.0 → 1.8 ms；200×3000 队列上 40 页下载墙钟 267 → 80 ms（空队列 102 ms）、开始点击 110.5 → 22.4 ms、Long Task 2 个（最大 141 ms）→ 0 个；200×3000 队列 300 页下载并停留在清单标签 659 → 467 ms、Long Task 2 个（最大 161 ms）→ 1 个（61 ms，完成时同步渲染）；WebKit 200×3000 清单标签首次切换 82 → 69 ms、重复切换 31 → 21 ms。
- **工程与测试**：版本 2.0.37（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / 四个 README 版本行）；`tests/download-list.test.js` 新增 `countSelectedPages` 与 `resolveSelectedPages(...).length` 等价用例（含范围、排除、开放式范围 `2-` / `9-` / `!1` / `30-40/2`、非法范围、空页数及 0–12 页穷举组合）；新增 `tests/derived-cache.test.js` 9 项用例（命中不重复计算、字段值替换同值仍命中、范围 / 排除原地修改 / 文件名 / 目录名 / 标题 / sizeKB / posted / download-image / 分辨率设置 / isTor / GP 状态翻转失效、列表引用原地补丁失效、当前画廊字段失效、`downloadList.update` 原地修改失效、跨选项与旧实现结果一致）；`tests/format.test.js` 新增无预计算选中数时的回退计数用例；更新 `tests/widget.test.js` 与 `tests/userscript-smoke.test.js` 版本断言；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.36 → 2.0.37。

## [2.0.36] - 2026-12-29

- **下载进度渲染合并（性能审计 P0-1）**：`src/core/queue-runner.js` 新增并导出 `isProgressPatch(patch)`，用于识别 `reportProgress` 产生的仅进度补丁（`progress`、`downloaded`、`failed`、`totalPages`、`selectedPages`、`speed`、`sizeMB`、`pages`）；`src/main.js` 的 `downloadList.subscribe` 对仅进度 `item:updated` 改走 `scheduleWidgetRefresh()`（复用现有 120 ms 节流），`handleRunnerEvent` 对 `item:progress` 同样走节流刷新，不再每次进度上报同步 `refreshAll()`；`updateTotalStatus(immediate)` 在页面列表初始化（`finalizePages`）与失败页重试（`startGalleryDownload` 的 `retryFailed` 分支）时立即刷新。条目完成 / 失败 / 暂停 / 恢复 / 取消、队列开始 / 切换下一项等非进度状态变更与交互操作仍立即刷新；下载完成 / 失败结果的最终渲染不受合并影响。
- **实测（Playwright Chromium，1 KB 假图即时响应）**：3000 页下载渲染次数 12,017 → 25（4.01 → 0.01 次/页），墙钟 27.4 s → 1.67 s，DOM 解析 + morph 8.39 s → 23.9 ms；清单 tab（200 项）下 300 页下载墙钟 15.5 s → 0.51 s，清单渲染 1,233 → 35（其中下载阶段约 5 次，其余为测试夹具中后续排队条目）；隔离后续队列（200 项全部 done）时 14.56 s → 0.59 s、渲染 1,218 → 17（清单 1,194 → 8）。
- **工程与测试**：版本 2.0.36（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / 四个 README 版本行）；`tests/queue-runner.test.js` 新增 `isProgressPatch` 与 `reportProgress` 事件载荷用例；`tests/scheduler-behavior.test.js` 新增进度刷新合并（120 ms 节流、单窗口多次进度只渲染一次）与条目完成 / 失败立即渲染用例；更新版本断言；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.35 → 2.0.36。

## [2.0.35] - 2026-12-29

- **本页画廊居中滚动（用户 12:23–12:29 需求）**：查看器打开 / 切换画廊时，将正在查看的整条 `.ehD-pick-item[data-gid]`（行 + 展开详情）垂直居中到 `.ehD-panel-scroll` 视口中央；条目高于视口时按条目中心对齐（上下等量裁切）；即使条目已在视口内也重新居中。分栏模式居中选中的 `.ehD-split-item[data-gid]`（桌面垂直、≤520px 窄屏水平）。居中位置夹紧到 `[0, scrollHeight - clientHeight]`（水平为 `[0, scrollWidth - clientWidth]`），首尾条目贴边停靠、不越界。使用平滑滚动（`scrollTo({ behavior: 'smooth' })`，`prefers-reduced-motion` 时改为 `auto`；无 `scrollTo` 时回退为直接设置 `scrollTop`/`scrollLeft`），目标已在 0.5px 内时跳过。保留 v2.0.30 行为：最小化不强制打开（重新打开时应用待处理滚动）、详情异步加载变高后重新居中、页面翻页 / 高度不变的刷新不滚动、用户滚轮 / 触摸 / 点击 / 滚动键交互停止跟随；查看器 `↑/↓` 保持跟随。平滑滚动进行中若发生重新渲染，保留正在进行的动画不回退（滚动记忆保持目标值，详情变高时从当前位置平滑改道），仅当滚动容器被重建时才直接恢复到目标位置；通过 `scrollend`（校验已到达目标）+ 700ms 兜底定时器结束跟踪，用户交互时立即停止动画。`scrollIntoViewMinimal` 保留导出与测试但不再用于本页画廊。
- **工程与测试**：版本 2.0.35（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / 四个 README 版本行与列表页说明）；`tests/widget.test.js` 新增 `scrollIntoViewCenter` 单元测试与平滑滚动 / 中途渲染 / 用户交互停止 / 减少动态效果 / 高条目居中用例，更新本页画廊居中期望值（1196 / 1256 / 0 / 176 / 812 / 859 / 2616 / 2481）与窄屏分栏夹具宽度；更新 `tests/widget.test.js` 与 `tests/userscript-smoke.test.js` 版本断言；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.34 → 2.0.35。

## [2.0.34] - 2026-12-29

- **四语言 README 与语言切换（用户 11:17 需求）**：新增 `README.en.md`（English）、`README.ja.md`（日本語）与 `README.ko.md`（한국어），`README.md` 为简体中文；四个文件在标题下方第一行提供语言切换（当前语言加粗，其余三个为相对链接），章节结构、安装地址与命令完全一致，内容为自然翻译。
- **功能说明简化**：重写四个 README 的功能列表为 13 条面向用户的简洁要点（每条 1–2 行），覆盖悬浮启动器与面板、持久化下载清单、页码范围、列表页四种视图、sprite 缩略图与 2 秒分页预读、图片查看器三档模式与缓存、账号状态条、Zip / 流式保存、并发与重试、编号与命名模板（`{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}`，默认 `{subtitle} `）、进度与恢复、自动保存设置与四语言 / 主题、脚本管理器兼容性；移除原「界面与主题」「中文本地化说明」章节、像素级 CSS 描述与历史细节，保留致谢与 GPL-3.0 许可及原作者署名。
- **工程与测试**：版本 2.0.34（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / 四个 README）；更新 `tests/widget.test.js` 与 `tests/userscript-smoke.test.js` 版本断言；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.33 → 2.0.34。

## [2.0.33] - 2026-12-29

- **新增「自动」界面语言与日文 / 韩文界面（用户 11:17 需求）**：`src/i18n/index.js` 的 `LANGUAGES` 扩展为 `['zh-CN', 'en', 'ja', 'ko']`，新增 `AUTO_LANGUAGE = 'auto'` 与 `detectLanguage(navLangs)`（按 `navigator.languages` 顺序匹配 `zh*` → `zh-CN`、`ja*` → `ja`、`ko*` → `ko`、`en*` → `en`，无匹配回退 `en`）；`setLanguage('auto')` 读取浏览器语言并解析为具体语言，`getLanguage()` 仍返回解析后的具体语言代码，未知的非 auto 值保持回退 `zh-CN`。新增 `src/i18n/ja.js` 与 `src/i18n/ko.js` 完整翻译（各 417 个 key，与 `zh-CN.js` / `en.js` 键集、占位符、内联 HTML 一致）；`zh-CN.js` / `en.js` 新增 `settings.language.auto`（自动 / Auto / 自動 / 자동）。
- **默认语言与设置项**：`src/core/constants.js` 的 `DEFAULT_SETTINGS['language']` 改为 `'auto'`（新安装按浏览器语言显示，已保存的语言设置保持不变）；`src/core/settings.js` 的 `normalizeSetting` 接受 `'auto'` 与四种语言，非法值归一化为默认值 `'auto'`；`src/ui/panel-settings.js` 的 `LANGUAGE_OPTIONS` 扩展为 `auto`、`zh-CN`、`en`、`ja`、`ko`（「自动」标签在渲染时按当前界面语言解析，语言名称保持各自语言写法：简体中文 / English / 日本語 / 한국어）。
- **工程与测试**：版本 2.0.33（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / `README.md` 版本与「界面语言与主题」说明）；`tests/i18n.test.js` 增加四种语言键集 / 占位符 / 非空 / `settings.language.auto` 断言及 `detectLanguage` / `setLanguage('auto')` 用例；`tests/settings.test.js` 更新默认语言为 `'auto'`，覆盖各语言值保留、非法值归一化与 `applySetting` 自动解析；`tests/settings-panel.test.js` 更新语言分段为 5 个选项并断言各界面语言下的「自动」标签；`tests/widget.test.js` 增加选择「自动」并保存的断言；更新 `tests/widget.test.js` 与 `tests/userscript-smoke.test.js` 版本断言；JSDOM 冒烟测试夹具（`userscript-smoke`、`scheduler-behavior`、`image-fetch-smoke`、`net-limits`、`page-pool-smoke`、`streaming-save-smoke`）显式使用中文浏览器语言 / `language: 'zh-CN'` 以保留原有中文界面断言；`tests/net-limits.test.js` 将固定 `wait()` 改为条件轮询（`waitFor`），避免打包体积增大后 CI 时序抖动；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.32 → 2.0.33。

## [2.0.32] - 2026-12-29

- **模板变量只保留 `{category}`，`{tag}` 彻底移除（用户 11:24 / 11:32 需求）**：`src/i18n/zh-CN.js` 与 `src/i18n/en.js` 的 `settings.template.category` 改为 `<code>{category}</code> 画廊分类（输出大写，如 DOUJINSHI）` / `<code>{category}</code> Gallery category (uppercase, e.g. DOUJINSHI)`，`settings.template.category.title` 改为 `画廊分类名称，例如 Doujinshi、Manga、Non-H，输出为大写。` / `Gallery category name, e.g. Doujinshi, Manga, Non-H, output in uppercase.`；设置页模板变量列表不再显示 `{tag}`（仍为 6 项：`{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}`）；`README.md` 模板列表同步只列 `{category}`。`src/core/filename.js` 删除 `tag: category` 替换项并从模板正则中移除 `tag`，模板现在只支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}`；模板中残留的字面 `{tag}` 不再被替换（按字面保留，与其它未知占位符一致），取代 2.0.31 引入的别名说明。
- **账号状态按钮悬停填充改为内缩（用户 11:27 需求）**：`src/ui/styles.css` 的 `.ehD-account-toggle` 外框保持 34×34、1px 边框、7px 圆角与 `--bg-inset` 背景；悬停灰色（`--bg-hover`）改由 `::before` 伪元素绘制（`inset: 2px; border-radius: 5px`，即距外缘 3px），与 `.ehD-tabs` 内 `.ehD-tab` 的悬停填充（1px 边框 + 2px 内边距 + 5px 圆角）保持同样的间距；`[aria-expanded="true"]` 状态同样以 `::before` 绘制 `--accent-soft` 填充、按钮背景保持 `--bg-inset` 并保留强调色边框，悬停时保持强调色填充不变灰；`.ehD-account-toggle > * { position: relative; }` 保证图标与状态点绘制在伪元素之上；`--bg-hover` 颜色过渡移至伪元素；无 DOM / JS 改动。
- **工程与测试**：版本 2.0.32（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / `README.md`）；`tests/i18n.test.js` 与 `tests/settings-panel.test.js` 更新为仅 `{category}` 的文案断言并断言模板列表不含 `{tag}`；`tests/filename.test.js` 更新为断言 `{tag}` 不再被替换（`getReplacedName('{tag}', meta) === '{tag}'`、`getReplacedName('{title}-{subtitle}-{tag}-{uploader}', {}) === '--{tag}-'`）并保留 `{category}` 覆盖；`tests/styles.test.js` 新增账号按钮 `::before` 内缩填充（`inset: 2px`、`border-radius: 5px`、悬停 `--bg-hover`、展开 `--accent-soft`）断言；更新版本断言；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.31 → 2.0.32。

## [2.0.31] - 2026-12-29

- **默认文件夹 / Zip 名称改为 `{subtitle} `（用户 11:12 需求）**：`src/core/constants.js` 的 `DEFAULT_SETTINGS` 与 `src/ui/panel-settings.js` 的 `dir-name` / `file-name` 默认值由空字符串改为 `'{subtitle} '`（保留尾部空格，与用户已保存设置一致；`getSafeName` / `sanitizeZipPath` / `sanitizeZipFileName` 会去除首尾空格，输出文件名不受影响）；占位符 `{gid}_{token}` / `{title}` 不变；`src/core/filename.js` 的 `computeOutputName` 与 `src/main.js` 的回退值仍保留，仅在用户显式清空设置时生效；已保存的用户设置保持不变。
- **设置 → 高级的日志按钮元素顺序调整（用户 11:13 需求）**：`src/ui/panel-log.js` 的 `renderLogSection` 将 `.ehD-log-toggle` 子元素顺序改为 `span.ehD-log-count` → `span`（日志）→ 下拉箭头 `svg.ehD-icon.ehD-log-chevron`，与用户给出的 HTML 一致；保留类名、`data-action="toggle-log"`、`aria-expanded` 与全部既有样式（包括展开旋转），无 CSS 改动。
- **移除设置 → 高级中的 `(1)` / `(2)` 脚注标记（用户 11:12 需求）**：删除 `src/ui/panel-settings.js` 的 `sup` 标记与 `getNoteNumbers` / `noteKey` / `noteNumbers` 编号机制（`src/ui/settings-panel.js` 同步移除导出），修复 `(2)` 因复选框行 `label.ehD-check-row` 为块级弹性布局而单独占一行的问题；保留默认收起的「说明」折叠区与两段说明文字，并去掉 `n.compression` / `n.storeInFs` 文案开头的 `(1) ` / `(2) ` 前缀（zh-CN 与 en）。
- **解释模板 `{tag}` 并补全 token 提示（用户 11:13 需求）**：`src/i18n/zh-CN.js` 与 `src/i18n/en.js` 的 `settings.template.category` 改为「画廊分类（两者相同，如 DOUJINSHI）」/ `Gallery category (identical, e.g. DOUJINSHI)`，`settings.template.category.title` 说明 `{tag}` 与 `{category}` 完全等效及示例；新增缺失的 `settings.template.token.title`（画廊 token，可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/ / Gallery token, found in the address bar like exhentai.org/g/[GID]/[Token]/），修复 token 模板 chip 的 `title` 显示原始 key 的问题。
- **工程与测试**：版本 2.0.31（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / `README.md`）；`tests/settings.test.js` 更新默认模板断言；`tests/settings-panel.test.js` 替换脚注编号测试为无 `sup` / `(1)` / `(2)` 且保留两段说明的测试，新增默认模板与模板 chip 文案 / tooltip 断言、日志按钮子元素顺序断言；`tests/panels.test.js` 新增日志按钮子元素顺序（计数 → 日志 → 箭头）断言；`tests/i18n.test.js` 新增 `{tag}` 说明与 token tooltip 断言；更新版本断言与依赖旧默认空模板的冒烟测试夹具；重建 `e-hentai-ultimate-downloader.user.js`。
- 版本 2.0.30 → 2.0.31。

## [2.0.30] - 2026-12-29

- **本页画廊滚动到正在查看的整个展开条目（用户 10:05 反馈）**：`src/ui/widget.js` 的 `findListingScrollTarget` 在非分栏模式改为返回整个 `article.ehD-pick-item[data-gid]`（行 + 展开详情，不再只取 `.ehD-pick-row`）；`scrollListingItemIntoView` 使用既有 `scrollIntoViewMinimal(container, target, { padding: LISTING_SCROLL_PADDING })` 对整条做最近边缘最小滚动（整条已在 8px 内边距可视区域内则不动；顶部高于可视区域时上滚使其顶部对齐顶部内边距；底部低于可视区域时下滚使其底部对齐底部内边距；不强制置顶），保留缩放变换归一化与横向最小滚动；分栏模式仍滚动 `.ehD-split-list` 到 `.ehD-split-item[data-gid]`。
- **详情异步加载变高后继续跟随**：新增 `listingFollowGid` / `listingFollowHeight` 跟随状态——应用待滚动（或跟随滚动）时记录 gid 与条目当前布局高度（优先 `offsetHeight`，回退 `Math.round(getBoundingClientRect().height)`）；后续重渲染时若面板打开、位于列表页「本页画廊」标签且查看器仍显示同一列表页画廊，条目高度变化则按同样的最近边缘最小滚动重新滚动到完整可见并更新高度记录与 `ui.scrollByTab[ctx.tab]`；高度未变化时不动（翻页 / 进度刷新等无关重渲染保持不滚动）；查看器关闭或不再显示列表页画廊时清除跟随；在 Shadow DOM 上新增 `wheel` / `touchmove`（passive）、`pointerdown` 与滚动键（`ArrowUp` / `ArrowDown` / `PageUp` / `PageDown` / `Home` / `End` / `Space`）监听，仅当事件目标是 `.ehD-panel-scroll` 或 `.ehD-split-list` 内元素且未被 `preventDefault()` 时清除跟随（查看器 `↑/↓` 切换画廊仍保留跟随并切换到新画廊）；最小化面板行为不变（不强制展开，重新打开后应用待滚动并跟随）。`setPanelOpen(true)` 中先恢复账号状态条再触发 `onOpenChange`，避免账号状态条已自动收起后面板重开时同步重渲染在状态条展开动画期间按旧视口高度计算滚动。
- **工程与测试**：版本 2.0.30（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / `README.md`）；`tests/widget.test.js` 新增 7 项测试（`scrollIntoViewMinimal` 2 项：高于可视区域的目标在下方时底部对齐、顶部高于可视区域时顶部对齐；列表页查看器滚动 5 项新增 + 5 项更新：断言改为整条 `.ehD-pick-item` 及底部 / 顶部对齐滚动值（20 → 1200、21 → 1260、返回 20 → 1192、0 → 0、3 → 172）、适配时完整位于内边距可视区且底部对齐、详情加载变高后重新滚动、手动滚轮 / 指针操作后停止跟随、列表滚动键清除跟随而查看器切换键保留、关闭查看器清除跟随）；更新版本断言；全量 50 个测试文件 / 906 项测试通过；Playwright 真实浏览器验证 26 个画廊夹具（含 30 页高详情画廊与延迟加载异步变高）桌面 / 窄屏 / 短视口 / 分栏 / 最小化 / 异步变高跟随全部通过。
- 版本 2.0.29 → 2.0.30。

## [2.0.29] - 2026-12-29

- **列表页眼睛按钮 / 查看器切换画廊时自动滚动「本页画廊」到正在查看的画廊（用户 07:30 需求）**：`src/ui/widget.js` 新增 `pendingListingScrollGid` 待滚动目标与 `scrollIntoViewMinimal(container, target, options)` 最小滚动辅助函数（导出供单测；仅在容器对应轴存在溢出时按容器布局尺寸（`offsetHeight` / `offsetWidth` 与 `getBoundingClientRect` 的比例）归一化面板进入动画 `scale(.97)` 等祖先变换后计算内容坐标差值，目标已完整位于可视区域内不动，上方超出时上滚至顶部内边距、下方超出时下滚至底部内边距，起点钳制为 0，支持纵向与横向）：`openViewer`（列表页眼睛按钮、`source: 'listing'`）与 `selectViewerGallery`（查看器 `↑/↓`、胶片条上一个 / 下一个画廊封面按钮、边界 `←/→` / 上一页下一页按钮）设置待滚动 gid，`render()` 在现有 `ui.scrollByTab` / 分栏列表与详情滚动恢复之后应用，使恢复不会覆盖新滚动，并同步更新 `ui.scrollByTab[ctx.tab]`；仅在面板打开（`ui.open`）时滚动，面板最小化 / 关闭时不强制展开，待滚动目标保留到重新打开面板时应用；面板当前在「下载清单」或「设置」标签时点击眼睛仍切换到「本页画廊」并滚动；查看器内翻页（`←/→`）、进度刷新等无关重渲染不滚动；非分栏模式滚动 `.ehD-panel-scroll` 到展开条目的行（`.ehD-pick-row`，展开详情在条目内，行进入可视区域即可，不强制置顶），分栏模式（`ui.listingSplitMode`）滚动左侧 `.ehD-split-list` 到选中 `.ehD-split-item`（窄屏横向列表同样按横向最小滚动）；保留全部既有类名 / `data-*` / 交互与滚动位置恢复行为，无视觉变化。
- **工程与测试**：版本 2.0.29（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `src/ui/styles.css` 注释 / `README.md`）；`tests/widget.test.js` 新增 15 项测试（`scrollIntoViewMinimal` 10 项：下方 / 上方最小滚动、已可见不动、部分裁切、起点钳制、无溢出不动、横向列表、内边距大于容器回退、缩放变换归一化、空元素；列表页查看器滚动 5 项：打开与切换画廊滚动 / 翻页与刷新不滚动 / 回到上方画廊、从下载清单与设置标签跳转并滚动、分栏模式纵向滚动、窄屏分栏横向滚动、最小化不强制展开且重新打开后应用待滚动）；更新版本断言；全量 50 个测试文件 / 899 项测试通过；Playwright 真实浏览器验证列表页 26 个画廊夹具 28/28 项通过（眼睛按钮打开 / ↑↓ 切换 / 胶片条封面 / 边界按钮 / 翻页不滚动 / 从设置与下载清单标签跳转 / 分栏模式 / 最小化不强制展开且重新打开后滚动 / 窄屏横向分栏 / 关闭查看器后条目保持可见）。
- 版本 2.0.28 → 2.0.29。

## [2.0.28] - 2026-12-29

- **第三张缩略图分页（第 41–60 张）查看器一格多页（用户反馈：v2.0.26 在画廊 4440143 的 `?p=2` 分页仍出现多图挤进一张，切换页面再回来又正常）**：`src/core/gallery-context.js` 的 sprite 归一化重写为同时检测「宽高缩放」与「坐标缩放」——每张 sprite 表按 `#gdt` 尺寸类（`gt100` / `gt200` / `gt400`）确定基准格宽，`sheetPitch` 改为取相邻偏移步距的众数（忽略占位 0 与个别离群值），`widthScale = 最大单元格宽 / 基准宽度`、`pitchScale = 步距 / 基准宽度`；仅宽高被缩放（坐标未缩放，`pitch == base`）时按 `maxW / base` 还原宽高、坐标按未缩放网格取整；仅坐标被缩放时只还原坐标、保持原宽高；同表混合缩放与未缩放单元格时逐格按未缩放网格（`base`）与缩放网格（`base × sizeScale`）的贴合误差判断所属网格；占位 0 坐标按同表已定位单元格的序号偏移或页序补全（全 0 的缩放表按顺序分配单元格，未缩放的全 0 页面保持原样）；未缩放页面（`gt100` / `gt400`、窄页、无 `#gdt` 类）保持原样。`src/core/page-list-loader.js` 的按需抓取路径（`fetchThumb` → `parseGalleryPageDoc` → `parseGalleryPages`）使用被抓取文档自身的 `#gdt` 尺寸类归一化。
- **站点 Thumbnail Settings 与一格多页无关（用户询问）**：核对 E-Hentai 设置页与实测镜像——`lt`（On mouse-over / On page load）只控制首页 / 列表页 Minimal / Compact 模式下的悬停预览加载时机，`tp`（Thumbnail Scaling / Cover Scaling，75%–150%）只缩放列表视图封面，两者都不改变画廊页 `#gdt` 的 sprite 内联样式（用 `uconfig` 旧 cookie `lt_m` / `lt_p` / `ts_m` / `ts_l` / `tr_10` 抓取镜像 `?p=2`，`#gdt` 区块逐字节一致；设置自 2018 年起保存在账号侧）。画廊页只受 Thumbnail Settings 的 Size（`ts` → `gt100` / `gt200` / `gt400`）影响，归一化已按该尺寸类取基准格宽。
- **下载清单头部合计成本 chip 移入统计行（用户 08:28 反馈）**：`src/ui/panel-list.js` 的 `renderListTab` 把待下载项合计成本 chip（`.ehD-chip--accent`）从下方独立的 `.ehD-chips.ehD-list-chips` 行移入 `.ehD-list-head` 的 `.ehD-helper` 内、紧跟统计文字之后，同一行显示为 `3 个画廊 · 共 36 页 预计成本: 36`；删除 `.ehD-list-chips` 样式，`.ehD-list-head > .ehD-helper` 改为可换行的弹性布局使文字与 22px chip 垂直居中对齐（320px 窄屏自动换行，分栏模式同样生效）。
- **工程与测试**：版本 2.0.28（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；`tests/gallery-context.test.js` 新增 9 项缩放边界测试（仅宽高缩放、仅坐标缩放、同表混合缩放 / 未缩放、占位 0 坐标、全 0 缩放表、全 0 未缩放页面保持原样、无 `#gdt` 类仅宽高缩放、真实 4440143 未缩放表与窄页保持原样）；`tests/page-list-loader.test.js` 新增按需抓取分页（`?p=1` 为 `gt100` 1.5 倍缩放、`?p=2` 为 `gt200` 仅宽高 2.56 倍缩放）按各自抓取文档的 `#gdt` 尺寸类归一化的测试；更新 `tests/{panels,widget,userscript-smoke,styles}.test.js` 适配清单头部成本 chip 新位置。
- 版本 2.0.27 → 2.0.28。

## [2.0.27] - 2026-12-29

- **HTML DOM 结构审查与清理（用户 07:18 需求；严格无视觉变化）**：清理 Shadow DOM 组件中多余的嵌套层级与无语义容器——面板头部合并 `.ehD-panel-brand` / `.ehD-panel-title` 两层为单层 `.ehD-panel-title`（保留 `flex: 1; min-width: 0` 与 `strong` + `.ehD-panel-version` 结构）；下载清单 / 本页画廊头部移除 `.ehD-list-head-copy` 包装层，`.ehD-list-head` 改为三列两行网格（`title / helper / split / primary` 区域），标题与说明直接作为网格项，按钮垂直居中位置不变；移除当前画廊图片列表容器上无样式 / 无引用的 `ehD-current-pages-list` 标记类；本页画廊条目由 `div.ehD-pick-item` 改为与下载清单条目一致的 `article.ehD-pick-item`。
- **行内语义元素**：纯文本、状态、元数据与行内内容由 `div` 改为 `span`（并在样式中显式声明块级 / 弹性显示，保持布局与行高完全一致）：画廊标题与 meta（`.ehD-gallery-title` / `.ehD-gallery-meta`）、清单标题 / meta / 输出文件名 / 成本（`.ehD-queue-title` / `.ehD-queue-meta` / `.ehD-queue-output` / `.ehD-queue-cost`）、列表项标题与 meta（`.ehD-pick-title` / `.ehD-pick-meta`）、当前页标签（`.ehD-split-page-label`）、逐页进度行与页码提示（`.ehD-page-line` / `.ehD-page-list-note`）、任务标题 / 进度标题 / 指标组与指标值（`.ehD-task-title` / `.ehD-progress-head` / `.ehD-metric-group` / `.ehD-metric-values`）、错误文案（`.ehD-split-error`）、查看器头部信息行（`.ehD-viewer-info` / `.ehD-viewer-gallery-row` / `.ehD-viewer-sub`）与状态徽标（`.ehD-viewer-full-pill` / `.ehD-viewer-fallback-badge`）；清单 / 本页画廊头部的 `.ehD-section-label` / `.ehD-helper` 改为 `span` 并显式 `display: block`。保留封面 + 文案（`.ehD-gallery-copy` / `.ehD-pick-copy`）、分栏条目文案（`.ehD-split-item-copy`）等必要结构分组及全部既有类名 / `id` / `data-*` / `data-action` 选择器。
- **CSS 清理**：删除已无对应 DOM 的死样式规则（`.ehD-select-control`、`.ehD-disclosure-summary`、`.ehD-disclosure-body`、`.ehD-token`、`.ehD-check-group`、`.ehD-setting-inline`、`.ehD-setting-select`、`.ehD-setting-note`、`.ehD-settings-tabpane`）；保留 i18n 模板字符串实际使用的 `.ehD-token-list code` 样式。
- **工程与测试**：版本 2.0.27（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；`tests/panels.test.js` 新增 4 项 DOM 结构语义测试、`tests/widget.test.js` 新增 2 项面板头部 / 查看器结构测试并补充状态徽标标签断言；更新版本断言；全量 874 项测试通过；Playwright 对比 27 个视图（桌面 1440×1020 + 320×720 窄屏，含启动器、当前画廊 / 本页画廊 / 下载清单 / 设置、内联详情、分栏、查看器舞台与胶片条、列表页注入按钮）：除版本号文字 `v2.0.26 → v2.0.27` 外像素一致（非版本区域最大通道差 ≤ 5/255，属缩放 sprite 抗锯齿噪声；6592 个元素几何位置 0 偏移）。
- 版本 2.0.26 → 2.0.27。

## [2.0.26] - 2026-12-29

- **查看器页码 21 起缩略图裁切错位（用户反馈：第 22 页等第二张 sprite 表起一格里显示 3 页）**：`src/core/gallery-context.js` 的 `parseGalleryPages` 新增 sprite 几何归一化——读取 `#gdt` 尺寸类（`gt100` / `gt200` / `gt400`）作为 sprite 表基准单元格宽度，按同一张 sprite 表内相邻页的 `background-position` 步距（或单页表的最大宽度）检测样式缩放倍率，把被放大的内联宽高 / 偏移还原到 sprite 表格子（`x = 单元格序号 × 基准宽度`、`w/h = 原宽高 ÷ 缩放倍率`），保留窄页显示比例（如 189×300）；未缩放页面（含 `gt100`、窄页、无 `#gdt` 类页面）保持原样。修复了缩略图放大（站点 Thumbnail Scaling 或脚本放大内联样式，如 512×683 / `-512px`）时第二张及之后的 sprite 表在舞台、胶片条与详情列表里一格显示多页的问题。
- **分页缩略图预读下一页（用户反馈：426 页画廊打开查看器/详情时长时间停在「正在读取画廊页面…」）**：新增 `src/core/page-list-loader.js` 的 `createPageListLoader`——先加载当前分页（画廊页直接使用页面内缩略图，列表 / 清单画廊先抓取首页）并立即显示，再按 2 秒间隔（`PAGE_THUMB_LOAD_DELAY_MS`）预读下一页缩略图；查看器翻到下一页缩略图范围（如第 21 页）时继续加载其后一页，跳转到尚未加载的页（胶片条点击 / 翻页 / 打开查看器）时立即按需加载所在分页并预读其后一页；`isActive` 取消过期请求，页序按全局页码合并（支持直播页位于 `?p=N` 与末页推算每页数量）；预读失败保留已加载页面并在进入该分页时重试，首页 / 当前页失败显示错误与重试；`src/main.js` 的 `requestCurrentPages` / `requestSplitPages` 改用增量加载器（共享同一 `requestId` 的缓存条目同步更新，`getViewModel` 按查看器当前页调用 `ensure`），`src/ui/widget.js` 仅在尚无任何页面时禁止切换画廊，`src/ui/panel-detail.js` 在有页面时显示列表 + 加载提示而不是整块加载占位；未加载页在胶片条显示页码占位、在舞台显示「正在加载此页缩略图…」（新增 `viewer.pageLoading` 文案）、在详情列表显示编号占位，加载完成后自动补齐。
- **本页画廊 / 下载清单 meta 行合并筛选与成本（用户 06:53 反馈的精确结构）**：`src/ui/format.js` 新增 `galleryMetaHtml` / `metaFilterText` / `itemSelectedTotal`，`itemMeta(item, selectedPages)` 与 `itemDetail(item, progress, selectedPages)` 在有范围 / 排除页时显示「筛选N 页」（等待中条目详情）/「筛选N页」（meta）；`src/ui/panel-list.js` 的清单条目状态行改为 pill + `.ehD-queue-meta`（画廊总页数）+ `·` + `.ehD-queue-detail`（等待中且有筛选时为「筛选N 页」）+ `·` + `.ehD-queue-cost`（保持最后并保留成本 tooltip），移除状态行上方的独立 meta 行；`src/ui/panel-current.js` 的本页画廊 meta 行内联显示「分类 · 27 页 · 筛选14页 · 预计成本: 14」（无筛选时「分类 · 27 页 · 预计成本: 27」，成本 chip 不再单独显示，保留 tooltip）；`src/ui/panel-listing.js` 的列表项 meta 同样带筛选页数；`src/main.js` 传入 `listingSelectedPages` 与 `currentSelectedPages`；`src/i18n/{zh-CN,en}.js` 新增 `meta.filtered` 与 `list.detail.filtered`。
- **下载引擎审计 P0 #2（EHEN-28 报告第 2 项）**：`src/core/queue-runner.js` 的 `reportProgress` 不再把 `totalPages` 覆盖为所选页数——保留画廊总页数并写入 `selectedPages`（进度 / 已下载按所选页数），`reportDone` 用所选页数作为 `downloaded` 并保持 `totalPages` 为画廊总页数，`reportFailed` 把 `detail.total` 写入 `selectedPages`；`src/core/download-list.js` 的 `normalizeItem` 修复 `totalPages < pages` 的旧数据并保留 `selectedPages`；`src/main.js` 在开始下载时写入 `selectedPages`；预计成本 / 所选页数 / 分栏总数均按画廊总页数计算，范围 `7-20` / 27 页下载后不再变成 8 页。
- **工程与测试**：版本 2.0.26（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `tests/page-list-loader.test.js`（8 项：首页 + 预读 2 秒间隔、跳转按需加载并取消旧预读、全部加载完成、`isActive` 取消、预读失败保留页面并重试、首页 / 当前页失败、直播页 `?p=1` / 末页全局页码映射）；`tests/gallery-context.test.js` 新增 5 项缩放 sprite 归一化测试；`tests/widget.test.js` 新增 3 项增量加载占位测试；更新 `tests/{format,panels,userscript-smoke,widget}.test.js` 适配 06:53 结构；全量测试通过。
- 版本 2.0.25 → 2.0.26。

## [2.0.25] - 2026-12-29

- **下载清单条目显示所选页数（用户反馈：27 页画廊使用范围 `7-20` 选中 14 页，清单条目仍显示「27 页 · 等待开始」）**：`src/ui/format.js` 的 `itemMeta(item, selectedPages)` 与 `itemDetail(item, progress, selectedPages)` 支持所选页数（未传入时按 `item.options` 的 `range` / `excludedPages` 通过 `resolveSelectedPages` 计算，无选择时保持画廊总页数）；`src/main.js` 的 `getViewModel` 为每个清单项计算 `itemSelectedPages[item.id]` 并传入视图上下文；等待中 / 下载中 / 已暂停 / 失败条目的页数均显示所选页数（如「14 页 · 等待开始」「3/14 页 · 1.2 MB/s」「3/14 页 · 已暂停」「网络错误 · 已下载 3/14 页」），条目 meta 在有范围 / 排除页时显示所选页数（如 `Doujinshi · 14 页`），无选择时仍显示画廊总页数。
- **下载清单预计成本移入状态行（用户反馈：预计成本单独占一行，希望更紧凑）**：`src/ui/panel-list.js` 的 `renderQueueItem` 将 `.ehD-queue-cost` 从独立行移入 `.ehD-queue-status`，位于状态 pill 之后、详情文字之前，中间以 `.ehD-queue-sep`（`·`）分隔，显示为「等待中 预计成本: 14 · 14 页 · 等待开始」；保留成本 tooltip；`src/ui/styles.css` 移除 `.ehD-queue-cost` 的 `margin-top` 并新增 `.ehD-queue-sep`，状态行保持 flex 换行与 `tabular-nums`；分栏 / 内联详情中的成本位置不变。
- **工程与测试**：版本 2.0.25（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{format,panels,userscript-smoke,widget}.test.js`（新增所选页数 meta / 详情、状态行内联成本顺序与真实脚本范围 `7-20` / 27 页冒烟断言）；全量测试通过。
- 版本 2.0.24 → 2.0.25。

## [2.0.24] - 2026-12-29

- **预计成本跟随所选页码范围（用户反馈：使用页码范围筛选如 `9-` 后预计成本仍按整本画廊计算）**：`src/core/cost-estimate.js` 的 `estimateCost` 新增可选 `selectedPages` / `totalPages`：按所选页数计算页数成本（1280x 缩放图 `leastCost = 所选页数 × 每页额度`），原图按所选页数 / 总页数比例折算 `sizeKB`（无 `sizeKB` 时按所选页数 × 2.5 MB 估算），所选页数为 0 时返回 `null`（隐藏成本），未传 `selectedPages` / `totalPages` 时行为与返回结构不变；`src/main.js` 的 `getCurrentCost` / `getItemCost` / `getListingCost` 通过 `resolveSelectedPages` 计算所选页数并传入，本页画廊成本 chip、下载清单条目成本、分栏 / 内联详情成本、列表行成本、下载清单合计成本与额度警告均跟随页码范围与排除页；`onOptionChange` 在本页画廊草稿范围变化时立即刷新（成本 chip 实时更新）；列表行成本优先使用已加入清单项的范围，否则使用列表草稿范围；列表详情未加入清单时使用草稿范围。
- **查看器图片默认改为缩略图（用户反馈：全新安装默认使用缩略图）**：`src/core/constants.js` 的 `DEFAULT_SETTINGS['viewer-image']` 改为 `'sprite'`；`src/ui/panel-settings.js` 的 `viewer-image` 默认值、`src/core/settings.js` 非法值回退、`src/ui/widget.js` 与 `src/main.js` 的查看器模式回退均改为 `'sprite'`；已保存的 `viewer-image` 值保持不变（`normalizeSetting` 保留合法值），仅全新安装默认值变化；查看器三档循环顺序 `VIEWER_IMAGE_MODES = ['sprite', 'resample', 'full']` 不变。
- **设置「下载图片」选项顺序调整（用户反馈：1280x 缩放图放前面）**：`src/ui/panel-settings.js` 的 `download-image` 分段选项顺序改为「1280x 缩放图」在前、「原图」在后；默认值仍为 `'original'`；`DOWNLOAD_IMAGE_MODES` 同步为 `['resample', 'original']`，校验逻辑不变。
- **设置项文案「查看器图片」改为「图片查看器」（用户反馈：文案顺序反了）**：`src/i18n/zh-CN.js` 的 `s.viewer-image` 改为「图片查看器」、`viewer.imageMode` 提示改为「图片查看器：{mode}（点击切换为{next}）」；`src/i18n/en.js` 对应改为 `Image viewer` / `Image viewer: {mode} (click to switch to {next})`；README 同步。
- **账号状态按钮与标签栏等高（用户反馈：用户图标按钮比标签栏矮）**：`src/ui/styles.css` 的 `.ehD-account-toggle` 由 30×30 改为 34×34（与 `.ehD-tabs` 的 28px 标签 + 2px 内边距 + 1px 边框 × 2 等高），保留 7px 圆角、14px 图标与状态点。
- **工程与测试**：版本 2.0.24（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{cost-estimate,i18n,settings,settings-panel,styles,widget,userscript-smoke}.test.js`（新增所选页数成本、范围成本冒烟、默认缩略图、选项顺序、文案与 34×34 断言）；全量 49 个测试文件 / 845 项测试通过；Playwright 真实浏览器验证 26/26 项检查通过（全新安装默认缩略图查看器、已保存值保留、下载图片选项顺序、范围 `9-` / `!1` 下本页画廊 / 下载清单 / 分栏详情 / 列表行 / 合计成本与清除范围恢复、1280x 缩放图成本、账号按钮 34×34 与标签栏等高；截图见 `renders/EHEN-26/`）。
- 版本 2.0.23 → 2.0.24。

## [2.0.23] - 2026-12-29

- **EhSyringe 中文翻译兼容（用户反馈：安装 EhSyringe 自动翻译后，列表页 `52 pages` 被译成 `52 页`，页数与预计成本读不到）**：`src/core/parse/listing.js` 的 `PAGES_RE` / `PAGES_TEXT_RE` / `PAGES_LABEL_RE` 支持本地化页数单位（`页` / `頁` / `ページ` / `페이지` / `seiten` / `páginas` / `pagine` / `страниц` / `p`）与 `Pages: 52` 标签格式，`parsePagesText` 在 `allowBare` 时回退裸数字，`findPages` 保留 `.gl5t` 直接单元格回退并在无法解析时输出临时诊断日志（含 gid 与单元格文本）；`src/core/parse/file-size.js` 的 `parseFileSizeAndLength` 支持 `文件大小：` / `页数：` 等本地化标签、`GiB` / `MiB` / `KiB` 单位与 `1 - 40，共 120 张图像` 等本地化计数回退；`src/core/gallery-context.js` 的 `parsePageTitleName` 支持 `第 1 页：` / `第 1 頁：` / `1 ページ:` / `페이지 1:`；`src/core/gallery-meta.js` 的 `getPostedTime` 支持 `发布于：` 等本地化标签；`src/core/parse/limits.js` 的 `parseImageLimits` / `parseBanExpirySeconds` / `parseDonatorPower` 支持 EhSyringe 的 `当前：` / `账户限制为` / `基于 IP 的限制` / `没有任何限制` / `只能查看低分辨率图像` / `高分辨率图像可能会受到限制` / `此 IP 地址已被暂时封禁` / `封禁将在 1 小时 2 分钟后解除` / `捐赠` 等文案。
- **列表页刷新时机加固**：`src/ui/listing-buttons.js` 的 `mount` 先调用 `onMount` 刷新 refs 再注入按钮，`MutationObserver` 改为监听 `document.documentElement`（`doc.body` 未就绪时也可用）；`src/main.js` 的 `setupListing` 仅在画廊页跳过（非画廊页也挂载观察器），列表 DOM 延迟插入或重渲染后自动刷新页数 / 成本 / 按钮。
- **查看器布局与按钮高度（用户反馈：查看器舞台未居中 / 上一页下一页到边框距离不等 / 查看器图片按钮与加入清单、关闭按钮高度不一致）**：`src/ui/styles.css` 的 `.ehD-viewer-body` 改为 `justify-content: space-between`，舞台居中且上一页 / 下一页按钮到主体边框距离相等；`.ehD-viewer-mode` 高度由 26px 改为 32px（与 `.ehD-icon-btn` 的加入清单 / 关闭按钮一致，保留胶囊形状 `width: auto` / `padding: 0 8px` / `border-radius: 999px`，标签字号 11px、图标 14px）；`src/ui/widget.js` 的查看器舞台最小宽度从 240px 放宽到 100px，窄屏下舞台可适配 320px 视口。
- **README 精简**：移除「与上游的关系 / 跟进上游」整节与逐版本「本地改动概览」、顶部「基于上游 1.36.2」与「基于：」行、简介中的上游与逐版本叙述；版本历史仅保留在 CHANGELOG.md，底部致谢保留一行参考（功能参考自 ccloli/E-Hentai-Downloader，原作者 864907600cc）与 GPL-3.0 许可 / 原作者署名。
- **工程与测试**：版本 2.0.23（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{gallery-context,gallery-meta,listing-buttons,listing-parse,parse-file-size,parse-limits,styles,userscript-smoke,widget,image-fetch-smoke}.test.js`；全量测试通过；Playwright 真实浏览器验证（含 EhSyringe 翻译页面解析、查看器舞台居中 / 导航等距 / 三按钮等高 32px、窄屏布局）。
- 版本 2.0.22 → 2.0.23。

## [2.0.22] - 2026-12-29

- **下载清单分栏 / 内联详情页码范围修复（用户反馈：输入 `2-`、`9-`、`!1` 没有作用，本页画廊正常）**：`src/core/parse/pages-range.js` 修复开放范围起点超过末页时被错误交换为第 1 页的问题（`2-` 对 1 页、`9-` 对 5 页现在返回空）；`src/core/download-list.js` 的 `applyRangeSelection` 在已知总页数下解析结果为空时返回 `{ error: 'empty' }`，不再静默保存；`src/ui/widget.js` 对 `empty` 显示「未选择任何图片」并保留原选择与输入文本，`currentSplitTotal` 在 `splitTotal` 为 0 时回退到已加载页数；`src/main.js` 的 `getViewModel` 分栏总页数改为 `max(item.totalPages/pages, pages.length)`，`requestSplitPages` / `startGalleryDownload` 在 `ctx.pages` 缺失时用 `pageList.length` 补全 `pages` / `totalPages`，队列分栏优先复用 `listing:<gid>` 页面缓存。
- **范围应用同步下载清单（用户反馈：本页画廊应用范围应自动加入 / 更新下载清单）**：`src/main.js` 的 `onSplitSelectionChange` 在本页画廊详情应用范围时，若画廊尚未加入下载清单则自动加入并带入范围选择（复用 `addGalleryFromRef`，保留草稿中的编号 / 文件名 / 文件夹名选项），若已加入则更新该项选择；下载清单分栏 / 内联详情应用范围更新该项选择；再次应用范围会更新同一项；输入框保留范围文本，无效或零页范围仍显示错误。
- **本页画廊页数与预计成本直接来自列表行（用户反馈：打开加载详情才显示页数与成本）**：`src/core/parse/listing.js` 的 `findPages` 保留原有表格 / 扩展 / 精简视图路径，新增搜索 `.gl5t` 后代 `div / span / a` 的 `/(\d[\d,]*)\s*pages?/i`（不锚定，允许页数前后有额外文本），并回退到 `.gl5t > div:nth-child(2) > div:nth-child(2)`；ExHentai 缩略图视图列表行现在无需打开详情即可显示页数与预计成本。
- **缩略图分页加载节流（用户反馈：一次加载过快导致裁切不对，本页加载完过 2 秒再加载下一页）**：`src/core/constants.js` 新增 `PAGE_THUMB_LOAD_DELAY_MS = 2000`；`src/core/gallery-context.js` 的 `loadRemainingPages` 改为逐页顺序加载 `?p=N`，当前页缩略图加载完成后等待 2 秒再加载下一页，延迟期间通过 `isActive` 每 100ms 检查取消，保持合并页序与单页失败重试一次；适用于分栏详情 / 胶片条页面列表加载（`pageListCache` 路径）。
- **工程与测试**：版本 2.0.22（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{parse-pages-range,download-list,listing-parse,gallery-context,widget,userscript-smoke,image-fetch-smoke}.test.js`；全量 49 个测试文件 / 816 项测试通过；Playwright 真实浏览器验证 290 项检查全部通过（`verify-part1.mjs` 109 项 + `verify-part2.mjs` 181 项，含列表行页数 / 成本、本页画廊范围自动加入与更新、下载清单 `2-` / `9-` / `!1` 与零页范围错误、2 秒分页节流；截图见 `renders/EHEN-24/`，新增 `split-range-sync.png`）。
- 版本 2.0.21 → 2.0.22。

## [2.0.21] - 2026-12-29

- **查看器标题栏三档快捷按钮取消高亮（用户反馈：查看器内的查看器图片快捷方式不用高亮）**：`src/ui/styles.css` 移除 `.ehD-viewer-mode[data-mode="resample"]` / `[data-mode="full"]` 的强调边框 / 背景 / 文字色与 hover 高亮，保留普通按钮外观与 hover；循环顺序保持 1280x 缩放图 → 原图 → 缩略图 → 1280x 缩放图，默认 1280x 缩放图。
- **查看器前后批量预加载（用户反馈：加载 1280x 缩放图或原图太慢，要批量五张五张或十张加载，设置里可改 1 到 10）**：`src/core/constants.js` 新增 `DEFAULT_SETTINGS['viewer-batch'] = 5` 与 `NUMERIC_SETTING_LIMITS['viewer-batch'] = { min: 1, max: 10 }`；`src/ui/panel-settings.js` 基础分组新增「查看器前后各预加载 N 张图片（1–10）」数字设置；`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `s.viewer-batch`；`src/main.js` 新增 `viewerBatchSize` / `viewerPrefetchCandidates` / `scheduleViewerPrefetch` / `startViewerPrefetch`，在 1280x 缩放图 / 原图模式下按当前页向后 N 页、向前 N 页顺序逐张预加载（缩略图模式不预加载），预加载与当前页共用同一缓存与 pending 状态，切换模式 / 画廊 / 关闭查看器时通过 generation 与 abort 取消未完成预加载，预加载失败不写入页面错误状态。
- **查看器图片缓存扩大（用户反馈：加载完的图片要放缓存，重新回去看不要自动重新加载）**：`src/core/constants.js` 将 `VIEWER_IMAGE_CACHE_MAX_ENTRIES` 从 4 提升到 40，新增 `VIEWER_IMAGE_CACHE_MAX_BYTES = 100 * 1024 * 1024`；`src/core/viewer-image.js` 的 `createViewerImageCache` 同时按条目数与字节预算淘汰最旧项（至少保留 1 项），记录 `size`、暴露 `bytes()` / `maxBytes`，淘汰 / 删除 / 清空时继续 `revokeObjectURL`；`src/main.js` 使用 40 项 / 100 MB 初始化缓存，预加载结果写入同一缓存，翻页回看直接命中缓存不重新请求。
- **下载图片可选原图或 1280x 缩放图（用户反馈：为什么下载不是直接抓取看到的图片，是否可以设置下载原图还是抓取点击加载查看到的图片）**：`src/core/constants.js` 新增 `DEFAULT_SETTINGS['download-image'] = 'original'` 与 `DOWNLOAD_IMAGE_MODES = ['original', 'resample']`；`src/core/settings.js` 非法值回退 `'original'`；`src/ui/panel-settings.js` 基础分组新增「下载图片」分段选择（`download-image`：原图 / 1280x 缩放图，action `set-download-image`）；`src/ui/widget.js` 处理 `set-download-image`；`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `s.download-image` / `s.download-image.original` / `s.download-image.resample`；`src/main.js` 的 `getPageData` 向 `parseImagePage` 传入 `forceResized: setting['download-image'] === 'resample'`（原图保持解析真实原图地址，1280x 缩放图使用 `/s/` 页 `#img` 地址，与查看器图片设置相互独立）。
- **预计成本跟随下载图片设置**：`src/core/cost-estimate.js` 的 `estimateCost` 将 `forceResized: !!input.forceResized` 传入 `preCalculateCost`；`src/main.js` 的 `getCurrentCost` / `getItemCost` / `getListingCost` 均传入 `forceResized: setting['download-image'] === 'resample'`；1280x 缩放图按每页最低额度计算（`leastCost`），原图按大小 / GP 计算（`normalCost`）；切换下载图片设置后通过 `refreshAll` 立即刷新画廊 / 清单项 / 本页画廊成本。
- **设置改动即时自动保存并移除保存 / 取消底栏（用户反馈：设置自动保存，移除手动保存 / 取消与底栏）**：`src/ui/panel-settings.js` 移除 `renderSettingsFooter` / `settingsDirty` 与 `settings-save` / `settings-cancel` 动作；`src/ui/widget.js` 新增 `saveSettingsPatch`，分段按钮（主题 / 语言 / 查看器图片 / 下载图片）与复选框点击即保存，数字 / 文本输入在 `change`（失焦 / 回车）时保存，避免部分输入被保存；主题 / 语言预览直接使用保存值；移除未保存标记 `.ehD-dirty-dot` 与设置页脚；`src/ui/styles.css` 移除对应样式并新增 `.ehD-settings-feedback`。
- **反馈按钮与下载日志移到设置 → 高级**：新增 `src/ui/panel-log.js` 承载 `renderLogSection`（时间戳、级别配色、自动滚到最新、清空、200 条环形缓冲）；`src/ui/panel-list.js` 下载清单不再渲染日志区；`src/ui/panel-settings.js` 高级分组底部渲染日志区与「反馈」按钮（`data-action="feedback"`，external 图标 + `settings.feedback`）；`src/ui/widget.js` 保留 `toggle-log` / `clear-logs` 与日志自动滚动逻辑。
- **下载清单分栏详情逐页进度条移到图片下方（用户反馈：下载清单的图片详细进度条放在图片下面，例如 `data-split-page="1"` 代表第一张图片，下面代表它自己的进度条；当前画廊 tab 的 page-list 进度保持现状）**：`src/ui/panel-detail.js` 将活动下载项的逐页状态映射到对应 `.ehD-split-page[data-split-page="N"]` 行，在每行缩略图 / 名称下方渲染 `.ehD-split-page-progress`（`role="progressbar"`、`data-split-progress`、`.ehD-page-track` 填充与失败红色感叹号 `.ehD-page-fail-mark`，状态配色与当前画廊 / 列表逐页进度一致：正常 / 完成绿色、重连黄色、失败红色）；有缩略图时不再在缩略图上方显示独立 `pageProgress` 区块，仅在无缩略图时保留 `.ehD-split-progress` 回退；`src/ui/styles.css` 将 `.ehD-split-page` 改为纵向布局并新增 `.ehD-split-page-main` / `.ehD-split-page-progress` 样式；当前画廊 tab 的 page-list 进度不变。
- **工程与测试**：版本 2.0.21（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{settings,settings-panel,i18n,styles,widget,viewer-image,panels,userscript-smoke,image-fetch-smoke,cost-estimate}.test.js`；全量 49 个测试文件 / 808 项测试通过；Playwright 真实浏览器验证 280 项检查全部通过（含查看器快捷按钮不高亮、批量预加载与缓存、缩略图模式不预加载、下载图片原图 / 1280x 缩放图与成本更新、设置自动保存与高级日志 / 反馈、分栏逐页进度条；截图见 `renders/EHEN-24/`）。
- 版本 2.0.20 → 2.0.21。

## [2.0.20] - 2026-12-28

- **查看器图片三档模式（用户反馈：设置「雪碧图」改名「缩略图」、新增 1280x 缩放图并设为默认、查看器标题栏加三档循环快捷按钮）**：`src/core/constants.js` 将 `DEFAULT_SETTINGS['viewer-image']` 改为 `'resample'`、`VIEWER_IMAGE_MODES` 扩展为 `['sprite', 'resample', 'full']`；`src/core/settings.js` 非法值回退 `'resample'`；`src/ui/panel-settings.js` 设置项改为「缩略图 / 1280x 缩放图 / 原图」三档；`src/i18n/zh-CN.js` / `src/i18n/en.js` 同步文案（`s.viewer-image.sprite` 缩略图 / Thumbnail、`s.viewer-image.resample` 1280x 缩放图 / 1280x resized image、`s.viewer-image.full` 原图 / Original image、`viewer.imageModeShort.*`、`viewer.resample.loading` / `viewer.resample.error`、`viewer.full.fallback` 已回退为缩放图 / Fell back to 1280x image）。
- **1280x 缩放图与查看器快捷切换**：`src/core/viewer-image.js` 的 `loadViewerFullImage` 新增 `mode: 'resample'`，通过 `parseImagePage(..., { forceResized: true })` 取 `/s/` 页 `#img` 的 1280x 缩放图地址（基本不消耗图片配额）；`src/main.js` 按 `viewer-image` 三档加载并缓存（切换模式 / 画廊 / 关闭时清空缓存与中止请求）；`src/ui/widget.js` 查看器标题栏新增三档循环快捷按钮（`data-action="toggle-viewer-image"`，显示当前档位短标签 缩略图 / 1280x / 原图，点击按 缩略图 → 1280x 缩放图 → 原图 → 缩略图 循环并立即保存设置）；`src/ui/styles.css` 新增 `.ehD-viewer-mode` 胶囊按钮与档位配色。
- **原图配额失败自动回退缩放图与错误文案解释（用户反馈：IP 状态正常但原图报额度不足）**：`loadViewerFullImage` 在 `full` 模式遇到额度 / GP 不足响应时自动用 `forceResized: true` 重新解析并加载 1280x 缩放图，返回 `fallback: true`；查看器显示原图时叠加「已回退为缩放图」徽标（`.ehD-viewer-fallback-badge`），回退也失败时保留重试按钮；`viewer.full.error.quota` 文案解释原图消耗图片配额、共享 IP 节点配额由同节点用户共享可能已耗尽、站点普通浏览会自动降级 1280x 缩放图，可切换到「1280x 缩放图」继续查看；确认 `viewer-image` 设置不影响下载（下载仍使用 `parseImagePage(..., { forceResized: false })` 取原图），新增测试覆盖。
- **持久化修复（用户反馈：viewer-image 设置保存后刷新 / 切页变回旧值；清空下载清单后刷新 / 切页又回来）**：`src/core/settings.js` 的 `loadSetting` / `saveSetting` 在同步 `GM_getValue` / `GM_setValue` 可用时优先同步读写，新增 `flushSetting` 重试未完成的异步写入；`src/main.js` 在 `pagehide` / `beforeunload` 调用 `flushSetting` 与 `downloadList.flush`，面板打开、页面重新可见与 `storage` 事件时重新 `loadSetting` 并调用 `widget.syncSettings` 同步；`onSaveSettings(next, changedKeys)` 通过设置任务队列串行执行，先读取存储中的最新设置，只合并本次改动的键（无改动时传空数组只同步最新值，不会用旧值覆盖全部设置），避免旧标签页用旧值覆盖新设置；`src/core/download-list.js` 在每次变更时记录 `updatedAt`，写入前若无本地正在下载的条目则读取存储并按 `updatedAt` 合并（较新的存储状态优先），防止旧标签页覆盖已清空的清单；`src/ui/widget.js` 的 `syncSettings` 支持 `keepDraft` 保留未保存草稿，`settings-save` / `toggle-viewer-image` 传入改动键列表。
- **账号状态条获取失败提示（用户反馈：节点失灵连不上站，IP 状态仍显示正常）**：`src/main.js` 的 `loadImageLimits` 在请求失败、超时、空响应或解析失败时写入 `lastFetchOk: false` 与 `lastError`（保留缓存数据与时间戳），成功时写入 `lastFetchOk: true` 并清除 `lastError`；`getLimitsView` 返回 `lastFetchOk` / `lastError`；`src/ui/widget.js` 在获取失败时显示「获取失败 · 显示缓存（HH:MM）」（无缓存时显示「获取失败」），IP 状态改为「未知」（无缓存时「获取失败」）且状态点改为警告色，不再显示「正常」；`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `account.fetchFailed`、`account.fetchFailedCache`、`account.ip.fetchFailed`；`src/ui/styles.css` 新增 `.ehD-account-fetch-error`。
- **工程与测试**：版本 2.0.20（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；`src/core/download/scheduler.js` 的失败调试输出由 `console.error` 改为 `console.log`（不再被当作页面错误）；更新 `tests/{settings,settings-panel,i18n,styles,widget,viewer-image,download-list,net-limits,userscript-smoke,image-fetch-smoke,parse-image-page}.test.js`；全量 49 个测试文件 / 793 项测试通过；Playwright 真实浏览器验证 249 项检查全部通过（含默认 1280x 缩放图、原图配额回退缩放图与徽标、设置 / 清空清单刷新持久化、旧标签页合并 / 无改动保存与面板重同步、账号状态条获取失败提示、日志与逐页进度条；截图见 `renders/EHEN-24/`）。
- 版本 2.0.19 → 2.0.20。

## [2.0.19] - 2026-12-28

- **下载时面板标签栏闪烁 / 点击丢失修复（用户反馈：下载时鼠标指向标签栏一闪一闪无法点击）**：根因是进度更新每 120ms 触发 `render()` 整块替换 `widgetEl.innerHTML`，标签栏 / 按钮 / 输入框 / 查看器 / 状态条被反复重建。`src/ui/widget.js` 新增 `patchWidgetHtml` / `morphNode` / `morphChildren` / `morphAttributes` / `syncFormState`，以稳定外壳 + DOM diff 局部更新替代整块替换：保留面板、标签栏、账号状态条、滚动区、逐页行、队列项、查看器与胶片条节点，保留焦点 / 输入值 / 选区 / 滚动位置 / 悬停状态 / 下拉 / 状态条 5 秒自动收起计时器；`captureFocus` / `restoreFocus` 直接复用原节点；事件监听（面板悬停、胶片条滚动、状态条焦点、入场动画）按节点去重绑定；查看器仅在画廊 / 页变化时重新居中胶片条并重建 IntersectionObserver；日志打开时自动滚动到最新条目。
- **查看器原图超出框并被胶片条遮挡修复（用户反馈）**：`src/ui/widget.js` 的 `renderViewerHtml` 为 `.ehD-viewer-stage` 输出固定宽高（`stageW` / `stageH`，随视口计算并受面板尺寸约束），`src/ui/styles.css` 将 `.ehD-viewer-body` 设为 `overflow: hidden`、`.ehD-viewer-stage` 设为 `flex: none; max-width: 100%; max-height: 100%; overflow: hidden`，`.ehD-viewer-full-img` 限制 `width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain`，原图始终完整显示在胶片条上方。
- **下载清单排序（用户反馈：已完成的下载排到等待中 / 下载中后面）**：`src/ui/panel-list.js` 新增 `sortQueueForDisplay`，将 `done` 项稳定排到 `queued` / `downloading` / `paused` / `failed` 之后，组内保持原顺序；列表视图与分栏视图共用同一排序结果，队列实际启动顺序不变。
- **下载日志（用户反馈：要日志功能看下载到哪、失败 / 卡住 / 重连）**：新增 `src/core/download-log.js`（环形缓冲 200 条，带时间戳、事件键、参数与级别）；`src/main.js` 记录开始 / 重试 / 暂停 / 继续 / 完成 / 失败 / 取消、每页开始 / 完成 / 失败 / 重试 / 超时 / 卡住、额度 / GP、IP 封禁、账号暂停、网络错误与 Zip 生成 / 保存 / 失败事件；`src/ui/panel-list.js` 在下载清单顶部新增可折叠「日志」区（`data-action="toggle-log"`，显示条数、级别配色、时间 `HH:MM:SS`、清空按钮 `data-action="clear-logs"`），打开时自动滚动到最新条目；`src/ui/format.js` 新增 `formatClock`；`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `log.*` 文案。
- **下载清单逐页进度条（用户反馈：每个图片下方加小进度条，正常绿色 / 重连黄色 / 失败红色 + 小红色感叹号）**：`src/ui/panel-current.js` 抽出 `renderPageRows` / `renderQueuePageList`，`src/ui/panel-list.js` 在活动队列项（列表视图）与展开详情、`src/ui/panel-detail.js` 在分栏详情中渲染逐页进度条；`src/ui/styles.css` 将下载中 / 完成进度条设为绿色（`--success`）、重连为黄色（`--warning`）、失败为红色（`--danger`）并在失败进度条头显示红色感叹号 `.ehD-page-fail-mark`。
- **工程与测试**：版本 2.0.19（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `tests/download-log.test.js`；更新 `tests/{widget,panels,styles,i18n,download-helpers,image-fetcher,scheduler,settings-panel,userscript-smoke,image-fetch-smoke}.test.js`；全量 49 个测试文件 / 770 项测试通过；Playwright 真实浏览器验证 229/229 项通过（含进度更新期间标签栏 / 焦点 / 滚动 / 悬停稳定、点击切换标签、原图 1200×1800 完整显示在胶片条上方、已完成项排序、日志与逐页进度条；截图见 `renders/EHEN-23/`）。
- 版本 2.0.18 → 2.0.19。

## [2.0.18] - 2026-12-28

- **适配 E-Hentai 2024-08-26 后的 home.php 图片配额格式（用户反馈：状态条显示 图片配额 — · IP 状态 未知 · 未更新）**：`src/core/regex.js` 的 `imageLimits` 支持可选 `<strong>` 与「towards your account limit of」/「towards a limit of」；`src/core/parse/limits.js` 的 `parseImageLimits` 在数字格式时返回 `mode: 'account'`（新账号格式缺少 Donations 行时仍视为 `complete: true`），否则解析 homebox 文本：包含「No restrictions」→ `mode: 'ip', restricted: false`，包含 restricted / high-resolution / 1280 → `mode: 'ip', restricted: true`；保留 suspended / ipBanned 检测与封禁剩余时间解析；新增 `parseDonatorPower`。
- **保存并暴露配额模式与受限状态**：`src/main.js` 的 `loadImageLimits` 在成功解析后保存 `mode`（`account` / `ip`）与 `restricted` 标志，IP 制时清理旧 `cur` / `total`，账号制时清理封禁字段；`getLimitsView` 返回 `mode` 与 `restricted`；成功解析（含 IP 制）会保存 `timestamp`，状态条不再显示「未更新」。
- **状态条显示 IP 制配额与 1280x 受限**：`src/ui/widget.js` 的 `accountIpState` / `renderAccountStripHtml` 在 `mode === 'ip'` 时显示「图片配额 按 IP 计算（不显示具体数值）」与「IP 状态 正常」或「IP 状态 受限（1280x）」（警告色 + 状态点）；账号制保持「图片配额 cur/total（可用 available）· IP 状态 正常」；保留「受限（IP 被暂时封禁）」「账号被暂停」「加载中」「未知」状态；刷新中保留缓存的 IP 制配额与状态并显示刷新旋转图标。
- **状态条自动收起按整个面板容器判断（用户反馈：鼠标移出整个 E-Hentai Ultimate Downloader 容器才开始 5 秒倒计时）**：`src/ui/widget.js` 将悬停暂停监听从状态条改为 `.ehD-panel` 容器（`mouseenter` / `mouseleave`），鼠标在面板内任意位置时状态条保持展开，移出面板后才开始 5 秒倒计时；状态条内 `focusin` / `focusout` 仍暂停 / 重启倒计时；点击状态按钮重新展开并刷新。
- **账号状态按钮改用用户图标（用户反馈：图标应该是 👤）**：`src/ui/icons.js` 新增 `user` 图标（头部 + 肩部轮廓），`src/ui/widget.js` 的账号状态切换按钮改用 `icon('user')`。
- **i18n 与测试**：`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `account.quota.ip`（按 IP 计算（不显示具体数值）/ IP-based (no numbers)）与 `account.ip.restricted`（受限（1280x）/ Restricted (1280x)）；新增 fixtures `home-account-limits.html`、`home-ip-limits.html`、`home-ip-restricted.html`；`tests/parse-limits.test.js`、`tests/net-limits.test.js`、`tests/widget.test.js`、`tests/i18n.test.js`、`tests/styles.test.js`、`tests/userscript-smoke.test.js` 同步更新。
- **工程与测试**：版本 2.0.18（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；全量 48 个测试文件 / 748 项测试通过；Playwright 真实浏览器验证 210/210 项通过（含新 IP 制 / 受限 / 新账号制格式、面板容器悬停暂停、用户图标；截图见 `renders/EHEN-22/`，新增 `account-status-strip-ip.png`、`account-status-strip-ip-restricted.png`）。
- 版本 2.0.17 → 2.0.18。

## [2.0.17] - 2026-12-28

- **面板新增账号状态条（用户反馈：想查看当前图片配额与 IP 状态）**：`src/ui/widget.js` 在标签栏下方新增紧凑的账号状态条（`.ehD-account-strip`，位于标签栏与内容滚动区之间、不遮挡内容），显示「图片配额 cur/total（可用 available）」「IP 状态 正常 / 受限（IP 被暂时封禁）/ 账号被暂停 / 加载中」、缓存更新时间与刷新按钮；`src/ui/styles.css` 新增 `.ehD-tabs-row`、`.ehD-account-toggle`、`.ehD-account-dot`、`.ehD-account-strip` 等样式，状态条展开 / 收起使用 `max-height` + `opacity` 平滑过渡。
- **自动收起与悬停 / 聚焦暂停（用户反馈：5 秒后自动隐藏在标签栏后面，留按钮打开；悬停 / 聚焦不收起）**：`src/core/constants.js` 新增 `ACCOUNT_STRIP_AUTO_HIDE_MS = 5000`；状态条默认展开，5 秒后自动收起（`.is-collapsed`），标签栏右侧保留紧凑的账号状态按钮（`data-action="toggle-account-strip"`，带状态色点与 `aria-expanded`）可再次展开；鼠标悬停（`mouseenter` / `mouseleave`）或焦点位于状态条内（`focusin` / `focusout`）时暂停倒计时，离开后重新开始 5 秒倒计时；每次展开状态条（点击按钮、重新打开面板）都会调用 `loadImageLimits(true)` 重新获取当前配额与 IP 状态；状态条内刷新按钮（`data-action="refresh-limits"`）同样强制刷新并重置倒计时。
- **IP 封禁剩余时间解析**：`src/core/parse/limits.js` 新增 `parseBanExpirySeconds`，从 `home.php` 的「The ban expires in ...」文本解析小时 / 分钟 / 秒（支持 `2 hours and 30 minutes`、`59 minutes and 59 seconds`、`45 seconds` 等），`parseImageLimits` 返回 `ipBanExpiresIn`；`src/core/regex.js` 的 `IPBanExpires` 扩展为支持分钟 / 秒与单复数；`src/main.js` 在保存 IP 封禁状态时写入 `ipBanExpiresIn` 与 `ipBanExpiresAt`，`getLimitsView` 返回 `timestamp`、`ipBanExpiresAt`、`ipBanRemainingMs` 与 `loading`，状态条显示「受限 · 剩余 59 分钟」等剩余时间。
- **i18n 与测试**：`src/i18n/zh-CN.js` / `src/i18n/en.js` 新增 `account.*` 文案（配额、IP 状态、剩余时间、更新时间、刷新、时长单位）；`tests/parse-limits.test.js` 新增封禁剩余时间解析测试；`tests/net-limits.test.js` 新增保存 `ipBanExpiresAt` 与状态条剩余时间测试；`tests/widget.test.js` 新增状态条布局、5 秒自动收起、按钮重新展开并刷新、悬停 / 聚焦暂停、刷新按钮重置倒计时、IP 状态 / 剩余时间 / 加载中 / 未知、重新打开面板刷新 7 项测试；`tests/i18n.test.js`、`tests/styles.test.js`、`tests/userscript-smoke.test.js` 同步更新。
- **工程与测试**：版本 2.0.17（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；全量 48 个测试文件 / 737 项测试通过；Playwright 真实浏览器验证 206/206 项通过（含状态条布局不遮挡、配额 / IP 正常与封禁剩余时间、5 秒自动收起、悬停 / 聚焦暂停、重新展开刷新与刷新按钮；截图见 `renders/EHEN-22/`，新增 `account-status-strip.png`、`account-status-strip-banned.png`）。
- 版本 2.0.16 → 2.0.17。

## [2.0.16] - 2026-12-28

- **设置新增查看器图片源（用户反馈：在设置添加可以设置查看器查看的是雪碧图还是加载过的分辨率图）**：`src/core/constants.js` 新增 `DEFAULT_SETTINGS['viewer-image'] = 'sprite'`、`VIEWER_IMAGE_MODES = ['sprite', 'full']` 与 `VIEWER_IMAGE_CACHE_MAX_ENTRIES = 4`；`src/core/settings.js` 的 `normalizeSetting` 将非法值回退为 `'sprite'`；`src/ui/panel-settings.js` 在设置页基础分组首行新增「查看器图片」分段选择（`viewer-image`：雪碧图 / 分辨率图，zh-CN / en 文案 `s.viewer-image` / `s.viewer-image.sprite` / `s.viewer-image.full`），支持草稿、保存与脏标记。
- **查看器分辨率图加载**：新增 `src/core/viewer-image.js`（`createViewerImageCache` 有界 LRU 缓存，默认 4 项，淘汰 / 删除 / 清空时释放 Blob URL；`loadViewerFullImage` 通过 `fetchPageWithRetry` 抓取页面 HTML、`parseImagePage` 解析真实图片地址、`gmRequest` 携带 `Referer` / `X-Alt-Referer` 请求图片二进制并用 `classifyImageResponse` 校验，生成 Blob URL，支持 `abort()` 与依赖注入）；`src/main.js` 在查看器图片模式为 `full` 时按页加载并缓存分辨率图，切换画廊 / 关闭查看器 / 切换模式时清空缓存与进行中的请求，LRU 上限 4 页；加载中显示雪碧图占位与「正在加载分辨率图…」提示，失败显示「分辨率图加载失败：<原因>」与「重试」按钮（`viewer-full-retry`）并保留雪碧图回退；胶片条仍使用雪碧图缩略图。
- **样式与 i18n**：`src/ui/styles.css` 新增 `.ehD-viewer-full-img`、`.ehD-viewer-full-status`（加载 / 错误覆盖层）、`.ehD-viewer-full-pill` 等样式；`src/i18n/zh-CN.js` 与 `src/i18n/en.js` 新增 `viewer.full.loading`、`viewer.full.error` 及 `viewer.full.error.{network,timeout,quota,forbidden,parse,mime,http,unknown}`、`s.viewer-image*` 文案。
- **工程与测试**：版本 2.0.16（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `tests/viewer-image.test.js`；更新 `tests/{settings,settings-panel,widget,styles,i18n,userscript-smoke,image-fetch-smoke}.test.js`；全量 48 个测试文件 / 725 项测试通过；Playwright 真实浏览器验证 195/195 项通过（含设置切换、加载 / 缓存命中 / 失败重试与切换画廊清空缓存；截图见 `renders/EHEN-22/`，新增 `viewer-full-image.png`、`viewer-full-image-error.png`）。
- 版本 2.0.15 → 2.0.16。

## [2.0.15] - 2026-12-28

- **真实 gt200 多格 sprite 缩略图裁剪（用户反馈：漫画页未裁剪就被放进缩略图，一张缩略图里有多张漫画页，后面的都不加载）**：`src/core/gallery-context.js` 将背景样式解析拆为 `parseBackgroundStyle` / `parseStyledThumb`，合并容器与所有带 `style` 子元素的 URL、宽高与 `background-position`，优先采用完整 sprite 元数据而不是 `<img>` 回退，并优先读取带 `title="Page N: ..."` 的样式元素名称；真实 108 页 / 6 张 4000×300 sprite 表（每页 20 格、偏移 `-0px`..`-3800px`、尺寸 200×283/284）解析与分页合并全部保留 sprite 元数据。
- **sprite 元数据缺失时的安全回退**：`src/ui/thumb.js` 新增 `sharedThumbUrls` / `looksLikeSpriteSheetUrl` / `isSheetThumb`；`src/ui/widget.js` 的胶片条、查看器大图，`src/ui/panel-current.js` 与 `src/ui/panel-detail.js` 的逐页缩略图，以及 `renderCoverThumb` 封面在缺少有效 sprite 元数据时不再把共享 sprite 表渲染为 `<img>`，改为编号占位（`.ehD-viewer-strip-thumb--empty` / `.ehD-split-thumb--empty`）或空封面。
- **分页加载补全与重试**：`src/core/net/fetch-page.js` 的 `fetchPagesPool` 支持 `continueOnError`，单页失败不中断其他页；`src/core/gallery-context.js` 的 `loadRemainingPages` 对失败分页自动重试一次（中止错误立即抛出），全部成功后再按页序合并；`src/main.js` 在查看器缓存缺失或 `complete === false && !loading && !error` 时自动重新请求当前画廊 / 队列 / 本页画廊页面；查看器错误状态新增 `viewer-pages-retry` 重试按钮（当前画廊调用 `onCurrentPagesRequest(true)`，队列 / 本页画廊调用 `onSplitRequest(detailKey, { force: true })`）。
- **加载完成前禁止切换漫画（用户反馈：避免切换漫画过快）**：`src/ui/widget.js` 新增 `viewerPagesLoading` / `blockViewerGallerySwitch`，在页面列表 `loading` 时拦截 `↑/↓`、边界 `←/→`、底部「上一个画廊 / 下一个画廊」按钮与胶片条左右封面点击，并显示「加载中…」提示（`viewer.loadingSwitch`，zh-CN「加载中…」/ en「Loading…」，约 1.2 秒）；页内 `←/→` 翻页与 `Esc` 关闭始终可用，加载完成后恢复切换。
- **胶片条 sprite 缩略图延迟加载（用户反馈：加载缩略图不要过快）**：`src/core/constants.js` 新增 `VIEWER_STRIP_LAZY_NEIGHBORS = 2`；`src/ui/widget.js` 的 `stripPageThumbHtml` 默认只输出带 `data-sprite-url/x/y/w/h/state` 的占位节点，`hydrateViewerStripSprites` 仅激活当前页 ±2 邻居，并通过 `IntersectionObserver`（`root` 为胶片条轨道、`rootMargin: '0px 160px'`）在缩略图接近 / 进入可见区域时调用 `activateStripSpriteThumb` 插入裁剪层并预加载对应 sprite 表；无 `IntersectionObserver` 时回退到当前页 ±3 小窗口；`markStripSpritesLoaded` 仅标记已插入裁剪层的节点，未激活节点保持占位直到可见；封面 sprite 仍立即预加载。
- **工程与测试**：版本 2.0.15（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增真实 gt200 108 页 / 6 表解析与分页合并测试、分页重试测试、`fetchPagesPool` `continueOnError` 测试、胶片条延迟加载 / IntersectionObserver / 安全回退 / 切换门禁 / 重试按钮测试、面板安全回退测试；更新 `tests/{widget,panels,styles,i18n,userscript-smoke,image-fetch-smoke}.test.js`；全量 47 个测试文件 / 708 项测试通过；Playwright 真实浏览器验证 183/183 项通过（含真实 108 页 / 6 表 fixture 的裁剪、延迟加载与切换门禁验证；截图见 `renders/EHEN-22/`，新增 `viewer-real-sprite.png`、`viewer-real-sprite-end.png`、`gallery-real-pages.png`、`viewer-loading-gate.png`）。
- 版本 2.0.14 → 2.0.15。

## [2.0.14] - 2026-12-28

- **胶片条覆盖完整页列表（用户反馈：80+ 页只显示 20 多页）**：`src/core/constants.js` 新增 `VIEWER_STRIP_ALL_LIMIT = 300`；`src/ui/widget.js` 的 `renderViewerHtml` 在总页数 ≤ 300 时渲染全部页面缩略图（80+ / 191 页画廊可完整滚动），超过 300 页（如 2000+ 页）仍只渲染当前页 ±20 页窗口，并在胶片条滚动到左右边缘时按 20 页增量扩展（`onViewerStripScroll` / `expandViewerStrip`，保持滚动位置并补充 sprite 预加载），兼顾完整覆盖与大画廊性能；`centerViewerStrip` 继续在当前页变化时居中高亮。
- **快速切换画廊的加载竞态修复（用户反馈：未加载完就切下一个导致缩略图混乱 / 半张）**：`src/main.js` 新增 `pageListRequestSeq` 请求序号，`requestSplitPages` / `requestCurrentPages` 在缓存条目中记录 `requestId`，响应（成功 / 失败）仅在仍为当前请求时写入缓存与刷新；`src/core/gallery-context.js` 将 `isActive` 传入初始页与分页抓取，过期请求会被中止 / 忽略；`getViewModel` 在查看器尚无页面缓存时默认 `loading: true`；`renderViewerHtml` 在页面加载中且无页面时显示胶片条加载状态（`.ehD-viewer-strip-empty--loading`）与错误状态，不再显示旧 / 混合缩略图；`startGalleryDownload` 不再用仅含首页的上下文覆盖正在加载或更完整的页面缓存。
- **sprite 缩略图预加载占位**：`src/ui/widget.js` 为胶片条 sprite 页面缩略图与 sprite 封面添加 `data-sprite-url` 与 `.ehD-viewer-strip-thumb-loading` 占位层，`hydrateViewerStripSprites` 通过 `Image` 预加载 sprite 图片，加载完成后给对应节点加 `.is-loaded` 隐藏占位；`src/ui/styles.css` 新增 `.ehD-viewer-strip-thumb-loading`、`.ehD-viewer-strip-cover-sprite`、`.ehD-viewer-strip-empty--loading` 与 `[data-sprite-url].is-loaded` 规则。
- **工程与测试**：版本 2.0.14（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{widget,styles,userscript-smoke,image-fetch-smoke}.test.js`；全量 47 个测试文件 / 694 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 159/159 项通过（截图见 `renders/EHEN-22/`，新增 `viewer-filmstrip-long.png`，更新 `page-viewer.png` / `viewer-filmstrip.png`）。
- 版本 2.0.13 → 2.0.14。

## [2.0.13] - 2026-12-28

- **查看器方向键切换漫画（用户反馈）**：`src/ui/widget.js` 的查看器键盘处理改为 `←/→` 翻页（首页 / 末页仍切换上一个 / 下一个画廊），`↑/↓` 直接切换到上一个 / 下一个漫画（画廊），无论当前在第几页；新增 `stepViewerGallery(delta)` 处理 `↑/↓` 直接切换，边界没有上一个 / 下一个画廊时不动作。
- **切换漫画始终从第 1 页开始（用户反馈）**：`selectViewerGallery` 统一把 `ui.viewer.page` 设为 `1`；`←/→` 在首页 / 末页跨画廊、底部「上一个画廊 / 下一个画廊」按钮、`↑/↓` 直接切换均从第 1 页开始（此前上一个画廊会落在最后一页）；保留跨画廊切换 toast「上一个画廊：<title>」/「下一个画廊：<title>」。
- **查看器底部缩略图胶片条（用户反馈）**：`src/ui/widget.js` 在查看器底部新增 `.ehD-viewer-strip` 横向缩略图条（位于底部翻页栏上方）：中间为当前漫画的页面缩略图窗口（`VIEWER_STRIP_WINDOW = 20`，仅渲染当前页 ±20 页，2000+ 页画廊最多 41 个按钮），当前页高亮（accent 边框 + 蓝色页码）并在渲染后通过 `centerViewerStrip()` 滚动居中；每个缩略图下方显示 1-based 页码（当前页页码同步高亮）；点击缩略图跳转到对应页；胶片条最左 / 最右固定显示上一个 / 下一个漫画的封面（`renderCoverThumb`，支持 sprite 封面），点击直接切换到对应漫画第 1 页；`src/main.js` 的 `makeViewerTarget` 为 `viewer.prev` / `viewer.next` 补充 `thumb` / `thumbSprite`；新增 i18n `viewer.strip`（zh-CN「页面缩略图」/ en「Page thumbnails」），页面按钮复用 `viewer.open`，封面按钮复用 `viewer.prevGalleryLabel` / `viewer.nextGalleryLabel`。
- **查看器快捷键提示**：`viewer.hint` 更新为 zh-CN「←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭」/ en「←/→ flip pages · ↑/↓ previous/next manga · Esc to close」。
- **工程与测试**：版本 2.0.13（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{widget,i18n,styles,userscript-smoke,image-fetch-smoke}.test.js`；全量 47 个测试文件 / 689 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 150/150 项通过（截图见 `renders/EHEN-22/`，新增 `viewer-filmstrip.png`）。
- 版本 2.0.12 → 2.0.13。

## [2.0.12] - 2026-12-28

- **降低 Zip 生成峰值内存（用户反馈：Safari 提示内存过大页面已重启）**：`src/core/zip/zip-builder.js` 的 `createGenerateConfig(setting, type)` 默认输出 `type: 'blob'`，仅显式传入 `'arraybuffer'` 时输出 ArrayBuffer；`buildZipStream` 强制使用 `type: 'arraybuffer'` 配置生成流式分块（File System Access 路径）。`src/main.js` 的 `generateZip` 默认路径改为 `state.zip.generateAsync(blobConfig, onProgress)` 直接得到 Blob 并传给 `downloadBlob(blob, ...)`，不再经过 ArrayBuffer + `new Blob([abData])` 二次拷贝；`saveToBlob` 在 Blob 创建后、开始下载前立即 `clearZip()` 释放 JSZip 中所有文件与文件夹条目（`clearZip` 改为遍历 `zip.files` 全部移除）；File System Access 流式路径继续使用 `streamConfig`（`type: 'arraybuffer'`）与 `buildZipStream`，成功后同样 `clearZip()`。
- **释放图片缓冲引用**：`saveDownloaded` 在把每张图片加入 zip 后立即释放局部引用，非强制保存逐项 `state.results.delete(j)`；`scheduler.checkFailed` 在加入 zip 后清空 `normalized` / `data` 局部引用再调用 `generateZip()`；强制保存（`forceSaveCurrent`）为继续下载保留 `state.results`，但每次生成 Blob 后同样清空 JSZip 条目，避免重复占用。
- **页面列表缓存上限**：新增 `src/core/page-list-cache.js`（`createPageListCache(maxEntries)`，LRU：`get` / `set` 刷新最近使用，超过上限淘汰最旧条目），`src/core/constants.js` 新增 `PAGE_LIST_CACHE_MAX_ENTRIES = 40`；`src/main.js` 的 `pageListCache` 改为该有界缓存，浏览大量画廊 / 列表页时不再无限增长。
- **大画廊分批提示（非 File System Access 浏览器）**：`src/core/constants.js` 新增 `LARGE_GALLERY_WARN_PAGES = 500`；`src/main.js` 的 `getViewModel` 估算画廊大小（实际大小优先，否则按页数 × 2.5 MB），当估算大小 ≥ 300 MB 或页数 > 500 且 `isFileSystemAccessSupported()` 为 false（Safari / Firefox 等）时显示警告，建议在「页码范围」中分批下载（如 `1-500`、`501-1000`）以避免浏览器内存不足；支持 File System Access 的浏览器仍显示原有 `gallery.large.note`（提示可在设置中启用流式保存）。新增 i18n 键 `gallery.large.batchNote`（zh-CN / en，占位符 `{size}` / `{pages}`）。
- **工程与测试**：版本 2.0.12（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `tests/page-list-cache.test.js`；更新 `tests/{zip-builder,save,i18n,streaming-save-smoke,image-fetch-smoke,userscript-smoke,widget}.test.js`；全量 47 个测试文件 / 685 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 137/137 项通过（截图见 `renders/EHEN-22/`，新增 `large-gallery-warning.png`）。
- 版本 2.0.11 → 2.0.12。

## [2.0.11] - 2026-12-28

- **查看器不再自动展开面板（用户反馈）**：`src/ui/widget.js` 的 `render()` 改为无论面板是否打开都渲染 `renderViewerHtml(ctx)`（`(ui.open ? renderPanelHtml(...) : renderLauncherHtml(...)) + renderViewerHtml(ctx)`）；`openViewer()` 不再设置 `ui.open = true`、写入 `ehd-panel-open` 或调用 `onOpenChange(true)`，只保留 `ui.tab` 切换与查看器状态；点击列表页眼睛按钮时若面板已最小化则保持启动器胶囊（查看器覆盖其上），若面板已打开则保持打开；关闭查看器（Esc / × / 遮罩）后最小化状态不变，焦点回到启动器或查看器缩略图；查看器关闭按钮新增 `id="ehd-viewer-close"` 以保证异步加载后焦点仍保持在关闭按钮。
- **查看器跨画廊切换提示（用户反馈）**：`selectViewerGallery` 接收方向参数，在切换到下一个 / 上一个画廊时显示 toast「下一个画廊：<title>」/「上一个画廊：<title>」（约 2 秒自动消失，`toast` 支持自定义时长）；`renderViewerHtml` 在首页且存在上一个画廊时将上一页按钮的 `aria-label` / `title` / 文案改为「上一个画廊」，在末页且存在下一个画廊时将下一页按钮改为「下一个画廊」；新增 i18n 键 `viewer.nextGallery` / `viewer.prevGallery` / `viewer.nextGalleryLabel` / `viewer.prevGalleryLabel`（zh-CN / en）；`.ehD-toasts` 提升到 `z-index: 50` 并新增 `.ehD-toasts--viewer`（顶部居中）确保提示显示在查看器覆盖层之上。
- **工程与测试**：版本 2.0.11（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{widget,userscript-smoke,styles,i18n,image-fetch-smoke}.test.js`；全量 46 个测试文件 / 674 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 131/131 项通过（截图见 `renders/EHEN-22/`，新增 `viewer-gallery-hint.png`，更新 `viewer-add-button.png`）。
- 版本 2.0.10 → 2.0.11。

## [2.0.10] - 2026-12-28

- **列表页新增眼睛查看器按钮（用户反馈）**：`src/ui/listing-buttons.js` 在每个画廊的 `+` 按钮旁新增圆形眼睛按钮（`data-ehd-view="<gid>"`，`src/ui/icons.js` 新增 `eye` 图标，`listing-style.css` 新增 `.ehD-view-btn` 与细分隔线），视觉为 `+ | 👁️`；支持缩略图 / 扩展 / 紧凑 / 精简四种列表视图及无限滚动重挂载；点击后通过 `deps.onView` → `widget.openViewer({ source: 'listing', id: gid, page: 1, detailKey })` 打开面板并切到「本页画廊」，加载该画廊页面并打开查看器第 1 页，支持跨本页画廊上一页 / 下一页。
- **查看器头部新增加入清单按钮（用户反馈）**：`src/ui/widget.js` 的 `renderViewerHtml` 在关闭按钮旁新增 `+` / `✓` 切换按钮（`data-action="toggle-gallery"`、`data-gid`、`aria-pressed`，`aria-label` / `title` 使用 `listing.addOne` / `listing.added`），适用于 listing / current / queue 三种查看器来源；点击走 `main.js` 的 `toggle-gallery` → `toggleGallery`，添加 / 移除后查看器保持当前页；`main.js` 在移除已加入画廊时把页面缓存回迁到 `listing:<gid>`，保证从本页画廊打开的查看器在移除后仍能显示页面；焦点恢复限定在查看器内。
- **面板最小化 / 放大状态跨页面持久化（用户反馈）**：`src/ui/widget.js` 通过 `localStorage` 持久化 `ehd-panel-open`（默认打开）与 `ehd-panel-expanded`（默认关闭）；点击 `−` 最小化后下一页面显示启动器胶囊，点击启动器重新打开后状态保持；放大 / 还原状态同样跨页面保持；`openViewer` 打开面板时同步写入打开状态。
- **工程与测试**：版本 2.0.10（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `tests/listing-buttons.test.js`；更新 `tests/{widget,userscript-smoke,styles,image-fetch-smoke}.test.js`；全量 46 个测试文件 / 673 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 127/127 项通过（截图见 `renders/EHEN-22/`，新增 `listing-buttons.png`、`viewer-add-button.png`）。
- 版本 2.0.9 → 2.0.10。

## [2.0.9] - 2026-12-28

- **移除剩余额度显示（用户反馈）**：`src/ui/panel-listing.js` 的 `renderListingTab` 不再在「本页画廊」摘要行追加 `总额度 · 可用额度`；`src/ui/panel-list.js` 的 `renderListTab` 不再在「下载清单」摘要行追加额度；删除 `quotaSummaryText` 及其导出；界面额度显示仅保留 `预计成本`（`gallery.cost` / `gallery.quotaShort` / `list.cost`）与 `高峰时段`，停用 / 封禁仍以警告条提示。
- **清理未使用 i18n 键**：移除 `quota.summary`、`list.quota` 与遗留的 `box.limit`（zh-CN / en）。
- **修复 CI 偶发失败**：`tests/userscript-smoke.test.js` 分页测试改用 `waitFor` 轮询等待异步分页加载，替代固定 `setTimeout`，修复 v2.0.8 CI 中 `open-page-viewer` 偶发为空的问题。
- **工程与测试**：版本 2.0.9（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{panels,widget,i18n,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 663 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 111/111 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.8 → 2.0.9。

## [2.0.8] - 2026-12-28

- **当前画廊移除额度 chips（用户反馈）**：`src/ui/panel-current.js` 的 `renderChips` 不再渲染 `额度 {cur}/{total}`、`可用额度 {available}`、`总额度 {total}` 以及账号停用 / IP 封禁 / 加载中的额度 chip；保留 `预计成本` chip 与 `高峰时段` chip；停用 / 封禁提示仍由 `renderWarnings` 的警告条显示；「本页画廊」与「下载清单」摘要行的 `总额度 · 可用额度`（`quota.summary`）保持不变。
- **清理未使用 i18n 键**：移除 `gallery.limit`、`gallery.available`、`gallery.total`、`gallery.limit.title`、`gallery.available.title`、`box.limit.suspended`、`box.limit.ipBanned`（zh-CN / en）。
- **工程与测试**：版本 2.0.8（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{panels,widget,i18n,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 664 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 111/111 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.7 → 2.0.8。

## [2.0.7] - 2026-12-28

- **GP 成本文案改用官方术语 Image Limits（用户反馈）**：`cost.gp` 在 zh-CN 与 en 均改为 `{leastCost} Image Limits + {gp} GP`（如 `35 Image Limits + 243 GP`），与 E-Hentai 官方 `Image Limits` / `GP`（Gallery Points）术语一致；tooltip `cost.gp.title` 更新为 `预计成本：{leastCost} Image Limits（图片浏览额度）+ {gp} GP（Gallery Points，下载原图所需）` / `Estimated cost: {leastCost} Image Limits (image viewing quota) + {gp} GP (Gallery Points, for original images)`；`box.cost.tooltip.extra` 同步改为 `Image Limits + GP`；普通数字成本保持 `预计成本: 496` 不变。
- **工程与测试**：版本 2.0.7（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{format,i18n,panels,widget,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 664 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 111/111 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.6 → 2.0.7。

## [2.0.6] - 2026-12-28

- **GP 成本文案澄清（用户反馈）**：`src/ui/format.js` 新增 `parseGPCost` / `formatCostTitle`，`formatCost` 将 `leastCost + gp GP` 格式化为 zh-CN `35 图片额度 + 243 GP` / en `35 quota + 243 GP`（数字带千分位，如 `2,299 GP`）；普通数字成本保持 `预计成本: 496` 不变；新增 i18n `cost.gp` / `cost.gp.title`（`预计成本：35 图片额度（浏览图片所需额度）+ 243 GP（下载原图所需 GP）` / `Estimated cost: 35 image viewing quota + 243 GP (for original images)`）；当前画廊成本 chip、本页画廊条目 meta、下载清单条目 / 分栏详情 / 内联详情成本行均显示澄清文案与 tooltip；`box.cost.tooltip.extra` 同步使用「图片额度 / quota」措辞。
- **详情 / 分栏 / 查看器加载全部画廊分页缩略图（用户反馈）**：`src/core/gallery-context.js` 新增 `parseGalleryPageCount`（解析 `.ptt` 页码与 `?p=` 链接）与 `loadGalleryContext(ref, { allPages: true })`：除当前页外并行（并发 3）抓取 `?p=N` 分页，按页序合并 `#gdt` 缩略图 / 图片名 / sprite 偏移并重新编号；支持当前画廊位于 `?p=N` 时补齐其它页；`src/main.js` 的 `requestSplitPages` 使用 `allPages: true` 并记录缓存 `complete` 状态，下载清单 / 本页画廊的内联详情、分栏详情与查看器不再只显示前 20 页；当前画廊页新增 `current:` 页面缓存与 `requestCurrentPages`，自动加载全部分页。
- **当前画廊标签新增图片列表与查看器（用户反馈）**：`src/ui/panel-current.js` 新增 `renderCurrentPages`，在当前画廊标签下方显示「图片列表」区块（页码、图片名、64×80 缩略图 / sprite 裁剪、占位行、加载 / 失败重试 / 空状态、超过 150 页显示更多）；点击缩略图打开与详情相同的全屏图片查看器（`source: 'current'`，上一页 / 下一页、`←/→`、`↑/↓`、`Esc`、关闭按钮 / 遮罩、焦点恢复）；`src/ui/widget.js` 新增 `currentPageWindow` / `current-more` / `current-pages-retry` 与当前画廊查看器状态；`src/ui/styles.css` 新增 `.ehD-current-pages*` 样式。
- **图片编号与分隔符合并为设置项（用户反馈）**：移除当前画廊标签的「为图片编号」复选框（`#ehd-number`）与 `gallery.number` i18n 键；设置页「为图片编号添加分隔符」一行同时控制编号开关（复选框）与分隔符输入框；`DEFAULT_SETTINGS['number-separator']` 改为空字符串，`normalizeSetting` 保留空值，`renameImages` 在分隔符为空 / 缺失时直接拼接编号（如 `00101.jpg`），不再回退 `：`；`readSettingsPanel` 读取空分隔符为 `''`；`src/ui/panel-settings.js` 输入框 placeholder 仍为 `：` 作为示例。
- **工程与测试**：版本 2.0.6（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{gallery-context,panels,widget,settings,settings-panel,filename,i18n,gm-shim,userscript-smoke}.test.js`；全量 45 个测试文件 / 664 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 111/111 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.5 → 2.0.6。

## [2.0.5] - 2026-12-28

- **悬浮面板放大切换（用户反馈）**：面板头部新增放大 / 还原按钮（`toggle-expand`，`maximize` / `restore` 图标，`aria-pressed`）；放大状态 `.ehD-panel--expanded` 为 `width: min(800px, calc(100% - 32px))` × `height: min(85vh, calc(100% - 32px))`，仍锚定右下角；再次点击还原为 `480px × min(680px, calc(100% - 32px))`；移动端（≤ 520px）放大状态仍保持全屏 `calc(100% - 16px)`；放大时分栏左栏宽度 132px → 180px；新增 i18n `panel.expand` / `panel.restore`。
- **分栏导航封面缩略图（用户反馈）**：`renderSplitItem` 与新增的 `renderListingSplitItem` 在左侧导航项显示 32×40 封面缩略图（`renderCoverThumb(item.thumb, item.thumbSprite, 32, 40, 'ehD-split-item-cover')`，支持 CSS sprite 封面、普通图片与空占位），标题 / 状态包在 `.ehD-split-item-copy`；分栏左栏宽度 108px → 132px（放大 180px，移动端横向项 132px）；`.ehD-split-item` 改为横向布局。
- **页面图片查看器 / Lightbox（用户反馈）**：分栏详情与列表内联详情的逐页缩略图改为可点击按钮（`open-page-viewer`，`aria-label="查看第 N 页"`，占位页无按钮）；点击后打开全屏 `.ehD-viewer` 覆盖层（`role="dialog" aria-modal="true"`），头部显示画廊标题 + 画廊序号（多画廊时）+ 页码 `第 n / total 页` + 页面名，主体放大显示该页缩略图（sprite 页复用 `spriteInnerHtml(..., 'contain')` 放大裁剪，普通图片页复用同一 `thumb` URL，不额外请求网络），底部提供「上一页 / 下一页」按钮与快捷键提示，两侧提供箭头按钮；支持 `←/→` 与 `↑/↓` 翻页、`Esc` 关闭、点击遮罩 / 关闭按钮关闭；首尾页按钮禁用；加载 / 失败 / 无缩略图状态；打开时焦点移到关闭按钮，关闭后焦点回到对应缩略图；最小化面板 / 切换标签 / 切换详情项时关闭查看器；新增 i18n `viewer.*` 键。
- **查看器跨画廊翻页（用户反馈）**：在最后一页点击下一页 / `→` / `↓` 时跳到当前列表顺序（下载清单或本页画廊）的下一个画廊第 1 页；在第一页点击上一页 / `←` / `↑` 时跳到上一个画廊最后一页；跨画廊时同步更新当前详情选中项（分栏选中项 / 内联展开项）并懒加载目标画廊页面；首画廊首页 / 末画廊末页禁用对应按钮；查看器头部显示当前画廊标题与页码。
- **本页画廊支持内联详情与分栏视图（用户反馈）**：`renderListingTab` 每行新增折叠按钮（`toggle-listing-detail`，`chevronDown`，`aria-expanded`），展开后内联渲染与下载清单相同的 `renderSplitDetail`（页码范围输入 + 应用、逐页缩略图 / 复选框、成本、输出文件名）；头部新增分栏切换按钮（`toggle-listing-split`），分栏视图复用 `.ehD-split` 固定高度双栏独立滚动布局，左侧为带封面缩略图的画廊导航（`listing-split-select`），右侧为详情；未加入下载清单的画廊选择结果保存在 `listingDraftOptions`，加入清单时自动带入并迁移页面缓存；`main.js` 新增 `listingDetails` 合并（刷新列表不丢失已加载的标题 / 页数 / 缩略图 / 大小 / 发布时间）与 `listing:` 详情键支持；`renderSplitDetail` 抽到新模块 `src/ui/panel-detail.js` 供 `panel-list.js` 与 `panel-listing.js` 共用（`panel-list.js` 继续 re-export）。
- **工程与测试**：版本 2.0.5（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增 `src/ui/panel-detail.js`；更新 `tests/{styles,panels,widget,i18n,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 649 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 99/99 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.4 → 2.0.5。

## [2.0.4] - 2026-12-28

- **分栏视图改为固定高度双栏独立滚动（用户反馈）**：`.ehD-panel-scroll--split` 改为 `display:flex; flex-direction:column; overflow:hidden`，`.ehD-split` 使用 `grid-template-rows: minmax(0, 1fr); align-items: stretch; flex: 1 1 auto; min-height: 0` 填满剩余面板高度；`.ehD-split-list` 与 `.ehD-split-detail` 各自 `overflow-y: auto` 独立滚动，分栏模式下 `.ehD-split-pages` 取消内部滚动由详情面板统一滚动；点击左侧底部条目时详情面板回到顶部并保持左侧列表滚动位置（`render()` 保存 / 恢复 `.ehD-split-list` / `.ehD-split-detail` / `.ehD-split-pages` 的 `scrollTop`），分栏视图不再滚动整个面板；移动端（≤ 520px）改为上下布局（列表横向滚动 + 详情填充剩余高度）。
- **下载清单列表视图支持逐项展开详情（用户反馈）**：`renderQueueItem` 新增 `toggle-item-detail` 折叠按钮（`chevronDown`，`aria-expanded`，展开时旋转 180°），展开后在条目下方内联渲染 `renderSplitDetail`（页码范围输入 + 应用、逐页复选框 / 缩略图、成本、输出文件名）；`widget.js` 新增 `expandedItemId` 状态与 `toggle-item-detail` 处理（展开时调用 `onSplitRequest` 加载页面列表，再次点击收起，展开另一项自动切换）；`main.js` 的 `getViewModel` 在 `ui.expandedItemId` 时填充 `splitItem` / `splitPages` / `splitTotal` / `splitSelected`；保留原有 `open-split` 分栏按钮；新增 i18n `list.detail.expand` / `list.detail.collapse`。
- **工程与测试**：版本 2.0.4（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{styles,panels,widget,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 637 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 69/69 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.3 → 2.0.4。

## [2.0.3] - 2026-12-28

- **下载清单底部说明移除（用户反馈）**：`src/ui/panel-list.js` 的 `renderListFooter` 不再渲染「清单保存在本地，刷新或切换页面不会丢失」提示，为清单内容腾出空间；移除 `list.footNote` i18n 键（zh-CN / en）与 `.ehD-list-foot .ehD-helper` 样式。
- **悬浮面板放大（用户反馈）**：`.ehD-panel` 宽度 `min(392px, calc(100% - 32px))` → `min(480px, calc(100% - 32px))`，高度 `min(560px, calc(100% - 32px))` → `min(680px, calc(100% - 32px))`；`@media (max-width: 520px)` 仍保持全屏尺寸（`calc(100% - 16px)`）；逐页列表最大高度 128px → 200px、分栏图片列表最大高度 240px → 360px，利用更大面板展示更多内容；分栏视图 / 设置 / 逐页列表 / 下载清单在更大面板下布局正常（Playwright 验证）。
- **设置页模板变量只显示一次（用户反馈）**：`src/ui/panel-settings.js` 不再在「文件夹名」与「压缩包文件名」两行各渲染一次「可用模板」，改为在基础设置字段下方渲染一个共享的 `.ehD-setting-templates--shared` 块（`TEMPLATE_KEYS` 仍为 6 项）；移除 schema 的 `templates` 标记与行内模板渲染；`tests/settings-panel.test.js` 更新为断言仅一个 `.ehD-token-list` 且位于两行之后。
- **分栏视图移除全选 / 反选 / 取消选择（用户反馈）**：`renderSplitDetail` 移除 `.ehD-split-actions` 行（全选 / 反选 / 取消选择三个按钮），保留页码范围输入 + 应用按钮与逐页复选框；移除 `list.split.selectAll` / `list.split.invert` / `list.split.clear` i18n 键、widget 对应 action 处理与 `.ehD-split-actions` 样式；更新 `tests/{panels,widget,i18n}.test.js`。
- **工程与测试**：版本 2.0.3（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；更新 `tests/{styles,widget,panels,i18n,settings-panel,userscript-smoke,image-fetch-smoke}.test.js`；全量 45 个测试文件 / 633 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 60/60 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.2 → 2.0.3。

## [2.0.2] - 2026-12-28

- **下载清单条目不再重复显示预计成本（用户反馈）**：`src/ui/panel-list.js` 的队列条目此前在 meta 行（`itemMetaWithCost` 追加 `gallery.quotaShort`）与独立成本行（`list.cost`）各显示一次「预计成本: …」；现移除 meta 行中的成本，仅保留独立成本行（分栏详情与「本页画廊」条目仍各显示一次）。
- **预计成本在访问 /g/ 后保持稳定（用户反馈）**：`src/core/download-list.js` 的 `normalizeItem` / `add` / `update` 持久化 `sizeKB`（画廊实际大小）与 `posted`（发布时间）；`src/main.js` 在从画廊页加入、收藏当前画廊、开始下载与分栏加载时写入这两个字段；`src/core/parse/listing.js` 从列表页 `[id^="posted_"]` 解析发布时间并随 ref 传入清单；新增 `src/core/cost-estimate.js` 统一 `getCurrentCost` / `getItemCost` / `getListingCost` 的估算逻辑（已知 `sizeKB` 用实际大小，否则按页数 × 2.5 MB 估算；不再用下载后的 `sizeMB` 作为画廊大小回退）。
- **GP 判定修复（ISO 时间 / 缺失时间）**：`src/core/time.js` 新增 `parsePostedTime`，同时支持站点格式 `YYYY-MM-DD HH:MM`（按 UTC 解析）、ISO 字符串（含 `Z` / 偏移）、数字与数字字符串；缺失或无法解析的发布时间按「近期画廊」处理（`isRecentGallery` 返回 true、`isAncientGallery` 返回 false），避免高峰时段对所有画廊误判需要 GP；`src/core/gallery-meta.js` 的 `isGPRequired` 显式以 `(posted, current)` 调用 `isRecentGalleryAt` / `isAncientGalleryAt`。
- **页数未知时隐藏预计成本（用户反馈）**：`estimateCost` 在 `pages <= 0` 时返回 `null`，下载清单条目 / 分栏详情 / 本页画廊条目不再显示「预计成本: 0」；列表页解析补充紧凑视图测试，确认四种视图均能解析页数与发布时间。
- **工程与测试**：新增 `src/core/cost-estimate.js` 与 `tests/cost-estimate.test.js`；更新 `tests/{time,gallery-meta,download-list,listing-parse,panels,widget,userscript-smoke,image-fetch-smoke}.test.js`；版本 2.0.2（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；全量 45 个测试文件 / 633 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 55/55 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.1 → 2.0.2。

## [2.0.1] - 2026-12-28

- **CSS sprite 缩略图修复（封面 / 当前画廊 / 下载清单分栏视图）**：e-hentai 画廊页的封面（`#gd1 > div[style]`）与逐页缩略图（`#gdt a > div[title][style]`）不是 `<img>`，而是 CSS sprite 背景（`background:transparent url(...) -Xpx -Ypx no-repeat`，每页偏移 -200px，裁剪尺寸由 `width`/`height` 给出）。`src/core/gallery-context.js` 新增 `parseBackgroundThumb` / `parsePageTitleName` / `parseCoverThumb`：解析 sprite URL、背景偏移、裁剪宽高与 `Page N: filename` 文件名；`parseGalleryPages` 为 sprite 页返回 `sprite: { x, y, w, h }`（普通 `<img>` 页保持原结构），`createGalleryContext` 返回 `thumbSprite`（封面 sprite 几何）；`src/ui/thumb.js` 将 sprite 渲染为 `overflow:hidden` 容器 + `transform: scale()` 的内层背景 `<span>`（封面 cover 裁剪，分栏页缩略图 contain 完整显示）；下载清单项新增 `thumbSprite` 字段并持久化（`normalizeSprite`，`add` / `update` 均归一化），当前画廊封面、清单条目封面与分栏视图均正常显示。
- **列表页四种视图解析与按钮注入**：`src/core/parse/listing.js` 的 `parseListingRows` 除 `table.itg` 行外，支持缩略图视图 `div.itg.gld > div.gl1t`（`.gl4t.glname` 标题、`.gl3t img` 缩略图、`.gl5t .cs` 分类、`N pages` 页数）、扩展视图 `table.itg.glte`（`td.gl1e` 缩略图、`td.gl2e .cn` 分类 / 上传者 / 页数、`.gl4e .glink` 标题）、紧凑视图 `table.itg.gltc` 与精简视图 `table.itg.gltm`（`td.gl1m .cs`、`td.gl2m img`、`td.gl3m .glink`、`td.gl5m` 上传者、`.glthumb` 页数）；`isListingDoc` 识别 `div.itg.gld`；`src/ui/listing-buttons.js` 在缩略图视图把「＋」注入 `.gl3t`（`.ehD-thumb-host` 绝对定位左上角，不嵌进 `<a>`）、扩展视图注入 `td.gl1e > div`、紧凑 / 精简视图注入 `td.gl3c` / `td.gl3m`；「添加本页全部 (N)」胶囊插入当前列表容器之前。
- **当前画廊移除重复的文件名 / 文件夹名字段**：`renderOptions` 只保留页码范围与「为图片编号」；`dir-name` / `file-name` 与模板变量说明仅在设置页编辑；移除 `gallery.files` / `gallery.fileName` / `gallery.dirName` / `gallery.templates` i18n 键、`filesOpen` / `toggle-files` 状态与 `updateFilesSummary` / `updateOptionOutputPreview` 死代码。
- **面板高度统一**：`.ehD-panel` 固定 `height: min(560px, calc(100% - 32px))`（≤ 520px 时 `calc(100% - 16px)`），切换「当前画廊 / 下载清单 / 设置」不再改变面板高度，内容区在 `.ehD-panel-scroll` 内滚动。
- **分栏视图缩略图放大**：`.ehD-split-thumb` 从 30×40 放大到 64×80（`object-fit: contain`，sprite 使用 contain 缩放），`.ehD-split-pages` 最大高度 240px；`#gdt` 只包含当前页缩略图时，超出部分按总页数渲染占位行（`#NN`）。
- **成本文案改为「预计成本: [数字]」**：`gallery.cost`、`gallery.quotaShort`、`list.cost` 的 zh-CN 文案改为 `预计成本: {cost}`、en 改为 `Estimated cost: {cost}`（当前画廊 chip、本页画廊条目、下载清单条目 / 分栏详情 / 清单合计 chip 均生效）；`gallery.cost.title` 改为「预计成本：…」；`额度 {cur}/{total}`、`可用额度`、`总额度`、`quota.summary` 等图片额度文案保持不变。
- **工程与测试**：新增 `src/ui/thumb.js`；`styles.css` 移除与 `listing-style.css` 重复的列表页样式块（仅保留 `listing-style.css` 并在其中新增 `.ehD-thumb-host` 规则）；版本 2.0.1（`src/meta.js` / `package.json` / `package-lock.json` / `src/ui/widget.js` / `styles.css` 注释）；新增/更新 `tests/{gallery-context,listing-parse,panels,widget,styles,i18n,download-list,userscript-smoke}.test.js`（sprite 解析与渲染、四视图解析、占位行、成本文案、面板高度、分栏缩略图尺寸、`thumbSprite` 持久化、缩略图视图与 sprite 画廊冒烟测试）；全量 44 个测试文件 / 609 项测试通过，`npm run check` 通过；Playwright 真实浏览器验证 38/38 项通过（截图见 `renders/EHEN-22/`）。
- 版本 2.0.0 → 2.0.1。

## [2.0.0] - 2026-12-27

- **全新悬浮组件 UI（Shadow DOM）**：丢弃 1.36.2.x 的内嵌下载框 / 模态进度对话框 / 状态栏 / Pawchive 卡片，改为右下角 40px 启动器胶囊 + 392px 悬浮面板（`#ehd-root` Shadow DOM，样式隔离，不污染宿主页面）；面板四个标签「当前画廊 / 本页画廊 / 下载清单 / 设置」，第一个标签随页面类型自适应（画廊页 → 当前画廊；列表页 → 本页画廊；其他页 → 当前画廊空状态）；`−` 或 `Esc` 最小化回启动器；Pixiv Ultimate Downloader 视觉语言（浅/深 token、分段标签、任务区、状态胶囊、6px 进度条、Toast）；进入 200ms / 退出 160ms / 启动器 180ms / Toast 220ms（`@starting-style` + `.is-leaving`，无 keyframes）；`prefers-reduced-motion` 仅透明度；`:focus-visible` 2px；重渲染后恢复焦点；`←/→` 切换标签。
- **下载清单底部控制栏固定 + 滚动位置保留（用户反馈）**：下载清单的「清除已完成 / 清空清单」控制栏改为面板底部固定 footer（`.ehD-list-foot`，位于 `.ehD-panel-scroll` 之外，不随列表滚动、始终可见）；`renderWidget()` 在重渲染前保存 `.ehD-panel-scroll` 的 `scrollTop`、重渲染后恢复，并按标签记忆滚动位置（当前画廊 / 本页画廊 / 下载清单 / 设置）；逐页列表在活动页未变化时同样保留内部滚动位置；点击「清除已完成 / 清空清单」不再让长清单跳回顶部。
- **持久化下载清单 + 顺序队列**：新增 `src/core/download-list.js`（存储键 `ehD-download-list`，GM_getValue/GM_setValue → GM.getValue/GM.setValue → localStorage 回退；结构变化立即写、进度节流 250ms；加载时 `downloading → paused`；200 项上限；跨标签页按 `updatedAt` 合并，本页有下载中项时以本页为准回写）与 `src/core/queue-runner.js`（顺序执行，一次一个画廊；完成/失败/取消后自动开始下一个；开始/暂停/继续/重试/移除/全部暂停/全部继续/全部开始/清除已完成/清空清单；清空时先取消当前下载；忙碌拒绝与 Toast）；启动器 meta 显示下载中百分比 / 已暂停 / 队列数 / 失败数。
- **列表页支持（含缩略图视图）**：`@include` 9 条从 `/g/*` 扩展为 `/*`，`shouldMount()` 跳过弹窗/媒体/设置等页面；新增 `src/core/parse/listing.js` 解析 `table.itg` 行（缩略图视图 `gltc` 与精简视图 `gltm` 均支持：`td.gl2c` 缩略图、`td.gl3c.glname a[href*="/g/<gid>/<token>/"]` + `.glink`、`td.gl4c` 上传者与页数、`td.gl1c .cn` 分类），按 gid 去重、缺字段跳过；新增 `src/ui/listing-buttons.js` 在每行 `td.gl3c` 内注入 24px「＋」按钮（不嵌进 `<a>`，`float:left` 不破坏表格/缩略图布局）、在 `table.itg` 上方注入「添加本页全部 (N)」胶囊；MutationObserver 节流重扫 + 事件委托；面板「本页画廊」与页面按钮共享清单状态即时同步。
- **画廊无关上下文加载**：新增 `src/core/gallery-context.js`（当前画廊页直接读 DOM；其他页面通过 `fetchPageWithRetry` 抓取，跨域自动 `transport:'gm'` + `anonymous:false`，`DOMParser` 解析标题/副标题/分类/上传者/页数/大小/标签/封面/逐页列表 `#gdt`）；`fetch-page.js` 新增 `transport: 'xhr' | 'gm'` 与 `fetchPageViaGm`；`gallery-meta.js` 支持可选 `doc` 参数。
- **下载清单分栏模式（用户反馈）**：清单标签新增分栏视图（`toggle-split` / 条目上的分栏按钮）：左侧紧凑队列项，右侧所选画廊的图片列表（页码、图片名、缩略图、复选框）；支持逐张勾选/取消、页码范围输入（复用 `parsePagesRange`）、**全选 / 反选 / 取消选择**；选择结果按清单项持久化（`options.range` / `options.excludedPages`）并传入下载（仅下载所选页）；页数多时窗口化（150 行 + 显示更多）；加载/失败/重试/空状态。
- **下载清单显示输出文件名（用户反馈）**：每个清单项显示按 `dir-name` / `file-name` 模板（或清单项自定义）计算出的输出路径（`computeOutputName`，如 `4435713_394ebf9d8b/[Artist] Title.zip`），并保留画廊标题。
- **额度 / 消耗显示（用户反馈）**：当前画廊标签显示 `额度 {cur}/{total}`、`可用额度`、`总额度`、`下载要用的额度`、`高峰时段` chips；「本页画廊」与「下载清单」的摘要行追加 `总额度 · 可用额度`；每个画廊条目 meta 追加 `额度 {cost}`（本页画廊与下载清单均显示）；下载清单顶部显示待下载项合计额度；数据复用 `parseImageLimits` / `preCalculateCost` / `getFileSizeAndLength`。
- **设置裁剪与模板变量**：`SETTINGS_VERSION = 2`，`DEFAULT_SETTINGS` 只保留 13 个 KEEP 键（thread-count、timeout、speed-detect + speed-expired/speed-min、retry-count、number-images + number-separator、dir-name、file-name、compression-level、store-in-fs、theme、language）；内置项（自动重试失败图片一次、取消时自动保存、校验和、文件名始终可编辑、静音音频、额度/消耗/高峰/大型画廊提示）不再提供开关；18 个 DROP 键从设置、默认值、i18n 与读取分支移除；设置标签改为基础/高级子标签 + 主题/语言分段控件 + 内置说明 + 说明折叠区；文件夹名/文件名输入框下方列出可用模板变量及说明（`{gid}` `{token}` `{title}` `{subtitle}` `{tag}`/`{category}` `{uploader}`）；「为图片编号」行文案简化为「为图片编号添加分隔符 [输入框]」。
- **工程与测试**：新增 `src/ui/{icons,format,widget,panel-current,panel-listing,panel-list,panel-settings,listing-buttons}.js`、`src/ui/listing-style.css`、`src/core/{download-list,queue-runner,gallery-context,parse/listing}.js`；`styles.css` 重写为 Shadow DOM token + 组件样式；`progress-table.js` 改为轻量行句柄 + 窗口化逐页列表；`dialog.js` 模态对话框退役（保留导出）；`meta.js` / `package.json` / `package-lock.json` 版本 2.0.0，`check-userscript.mjs` 断言 9 条 `/*` @include 且不含 `/g/*`；新增 `tests/{listing-parse,download-list,queue-runner,gallery-context,widget,panels,format}.test.js`，更新全部既有测试；全量 44 个测试文件 / 595 项测试通过，`npm run check` 通过。
- 版本 1.36.2.14 → 2.0.0。

## [1.36.2.14] - 2026-12-27

- Zip 数据类型修复（Safari Userscripts 跨 realm ArrayBuffer）：升级 JSZip 3.10.1 → 3.10.2（`utils.getTypeOf` 改用 `Object.prototype.toString.call` 检测类型，修复跨 realm `ArrayBuffer` / `Uint8Array` 被判定为不支持类型导致的 `Can't read the data of '...'` 打包错误）；`src/core/zip/zip-builder.js` 新增 `normalizeZipData`（`ArrayBuffer.isView` → `Uint8Array` 视图、`[object ArrayBuffer]` → `new Uint8Array`、字符串 / `Blob` / `File` 原样返回、其他返回 `null`），`scheduler.checkFailed` 全量完成分支与 `main.saveDownloaded` 在 `zip.file()` 前统一归一化。
- 缺失/不支持数据保护：`checkFailed` 全量完成分支若发现结果缺失或类型不支持，不再静默写入空 Zip 条目，而是将该索引计入失败（`state.failed` / `failedCount++` / `downloadedCount--`、进度行标记为「失败！(数据缺失)」）并走既有失败流程（`number-auto-retry` 或确认后 `retryAllFailed`，否则失败页提示 + `saveDownloaded` / 关闭）；`saveDownloaded` 跳过无效数据；`storeRes` 增加 `state.results.has(index)` 防重复计数保护。
- 网络错误重试换节点：`failedFetching` 在 `retryCount < retry-count` 时改为重新入队 `{ index, mode: 'page' }`，重试会重新抓取 `/s/` 页面获取新的图片 URL（新的 H@H 节点），不再重复请求同一个失效节点；`forced`（403/404）仍不重试，`never-new-url` 仍由 `requestDownload` 的 `directImage` 判断保持直接重试；`retryCount` 与 `getPageData` 的 `remainingRetries` 共用同一重试预算，不会无限循环。
- 测试：`tests/zip-builder.test.js` 新增 `normalizeZipData` 与跨 realm `ArrayBuffer` / `Uint8Array` 打包测试；`tests/scheduler.test.js` 更新重试入队断言并新增 `never-new-url`、重试上限、跨 realm 打包、缺失数据失败 / 自动重试测试；`tests/scheduler-behavior.test.js` 与 `tests/image-fetch-smoke.test.js` 新增 `/s/` 页面重抓换新 URL、跨 realm ArrayBuffer 响应打包与 `storeRes` 防重复计数冒烟测试；全量测试通过。
- 版本 1.36.2.13 → 1.36.2.14。

## [1.36.2.13] - 2026-12-27

- UI 重设计（Pawchive 设计语言）：移植 Pawchive Ultimate Downloader 的设计 token（浅色默认 + 暗色 + `@media (prefers-color-scheme: dark)` + `html[data-ehd-theme]` 手动覆盖）、字体栈（`--font-sans` / `--font-mono`，13px 基准、1.45 行高）、按钮 / 输入框 / 下拉 / checkbox / 卡片 / chip / 进度条 / tab / task-row / setting-row 等组件样式；所有选择器限定在 `.ehD-*` 作用域内并做必要 reset，不污染 E-Hentai 页面。
- 下载框（`ehDownloadBox`）：改为 Pawchive 风格卡片（`--bg-window`、细边框、14px 圆角、`--shadow-window`），头部为 brand-mark + 标题 + 图片额度 / 预估消耗 chips（高峰 / 旧画廊提示为 warning chip）；「下载压缩包」为 accent 主按钮，编号 checkbox、页码范围输入框、设置按钮改为 Pawchive 控件风格；保留 `.ehD-box`、`.g2`、`a`、`input`、`.ehD-box-extend`、`.ehD-box-sticky` 等 DOM 钩子与全部事件绑定。
- 进度对话框（`ehDownloadDialog`）：改为 Pawchive 风格浮动面板（`--bg-window`、细边框、14px 圆角、`--shadow-dialog`），新增标题栏（brand-mark + 标题）；进度表行改为 task-row 风格（等宽文件名、accent 进度条、success / warning / danger 状态色、强制中止），底部粘性操作区使用 Pawchive 按钮（暂停 / 继续、取消下载），关闭 / 重新下载按钮统一为次要按钮；保留 `.ehD-dialog`、`.ehD-pause`、`.ehD-dialog-actions`、`.ehD-pt-*` 与滚动到底部、隐藏切换、强制保存提示等行为。
- 状态栏（`ehDownloadStatus`）：改为 Pawchive 风格状态条（`--bg-window`、细边框、圆角、轻阴影、等宽数字），保留点击 / Enter / Space 切换对话框行为。
- 设置面板（`ehDownloadSetting` / `src/ui/settings-panel.js`）：改为 Pawchive 风格浮动面板（`--bg-window`、14px 圆角、`--shadow-dialog` + overlay），标题栏包含 brand-mark、标题、关闭按钮（支持 Esc 关闭）；基础 / 高级切换改为 Pawchive segmented tab（`aria-selected`）；设置项使用 setting-row + setting-label + helper 说明，输入框 / 下拉 / checkbox 使用 Pawchive 控件风格；保留 schema 驱动渲染、全部 `data-ehd-setting` 属性、保存 / 取消 / 重置行为与语言下拉，新增主题下拉。
- 提示 / Toast：`ehD-force-download-tips` 与 `ehD-close-tips` 改为 Pawchive 卡片 / toast 风格。
- 主题设置：新增 `theme` 设置（`auto` 默认 / `light` / `dark`），同步更新 `DEFAULT_SETTINGS`、`normalizeSetting` 校验、`SETTINGS_SCHEMA`、i18n（zh-CN / en）与 `applySetting`（写入 `document.documentElement` 的 `data-ehd-theme`，保存后立即生效）；CSS 支持浅色默认、系统暗色媒体查询与手动覆盖。
- 测试：更新 `tests/styles.test.js`（Pawchive token / 主题选择器 / 允许的 webkit 前缀）、`tests/settings-panel.test.js`（主题下拉、基础页 18 行、aria-selected、关闭按钮与 Esc）、`tests/settings.test.js`（主题默认值 / 校验 / applyTheme / applySetting）与冒烟测试版本号；全量 499 项测试通过。
- 版本 1.36.2.12 → 1.36.2.13。

## [1.36.2.12] - 2026-12-27

- 图片页解析（P1-2）：`parseImagePage` 优先使用 `DOMParser` 解析 `/s/` 页面（`#img` 原图/缩放图链接、`#i3`/`#i6` 文件名、`nl(...)` 脚本），解析失败、`DOMParser` 不可用或元素缺失时回退现有正则；抽出 `parseImagePageWithDom` / `parseImagePageWithRegex` 便于测试，登录/未登录、`forceAsLogin`、`forceResized`、`prevNextNL`、`neverSendNL` 组合行为与正则路径保持一致。
- 上游跟进（EHEN-3 P1-10）：本地仓库新增 `upstream` remote（`ccloli/E-Hentai-Downloader`，基线 `upstream/master` v1.36.2 / `48ce04f`）；README 新增「与上游的关系 / 跟进上游」小节，记录上游基线、本地改动概览与跟进流程（`git fetch upstream` → 对比/移植或 `cherry-pick` / `merge --allow-unrelated-histories` → 冲突点 → 每季度一次）。
- 文档：README 更新功能列表（界面语言切换、File System Access API 流式保存、取消下载、并行抓页、Safari Userscripts 等），修正过时表述（不再声称「下载逻辑与上游保持一致」），新增开发小节（npm 命令、项目结构、构建产物由 esbuild 生成且不要手改）；版本 1.36.2.11 → 1.36.2.12。
- 测试：`tests/parse-image-page.test.js` 新增 11 项 DOMParser 路径与一致性测试（含 fixtures × 选项组合逐项对比、实体解码、`#i3` 文件名回退、属性顺序差异、`DOMParser` 不可用/抛错回退），全量 494 项测试通过。
- 版本 1.36.2.11 → 1.36.2.12。

## [1.36.2.11] - 2026-12-27

- 设置面板 schema 化（P1-12）：新增 `src/ui/settings-panel.js`，以 `SETTINGS_SCHEMA` 描述基础页与高级页全部设置项（数字/文本/下拉/checkbox/`save-info-list` 复选框组及内联子项），渲染、回填、读取、数字 min/max clamp、默认值与编号脚注均由 schema 驱动；标签/说明复用现有 i18n key（`t()`），保存后统一 `normalizeSetting` + `setLanguage`，`showSettings` 从约 230 行降至约 35 行；设置项 key、默认值、文案与保存行为保持不变。
- 样式抽取与清理（P1-14）：将内联 `ehDownloadStyle` 移至 `src/ui/styles.css`（esbuild `.css` text loader 内联进产物），移除 `-moz-`/`-ms-`/`-o-` 旧前缀与不必要的 `-webkit-`（保留 progress 伪元素、`appearance`、`text-fill-color`、`user-select`）；用 `--ehd-box-width`、`--ehd-dialog-height`、`--ehd-status-bottom` 等 CSS 变量替代魔法尺寸；修复 `bodyBackground` 为 `rgba(0, 0, 0, 0)` 时被当作有效背景色的问题（回退 `#34353b` 并通过 `--ehd-body-background` 注入）。
- 移动端交互（P1-16）：进度表 `.ehD-pt-abort` 在 `@media (hover: none), (pointer: coarse)` 下常显（状态文字与「强制中止」同时可见），桌面端保留 hover 切换；`.ehD-force-download-tips` 在触屏设备下常显且可点击；`ehDownloadStatus` 增加 `role="button"`、`tabindex="0"` 与 Enter/Space 键盘切换。
- 点击流程与取消下载（P1-15 部分）：点击下载时一次性读取 `readGalleryMeta()`、`isInPeakHours()`、`isRecentGallery()`、`isAncientGallery()`、`isDonator()` 并通过 `isGPRequiredFrom()` 复用 GP 判断，`preCalculateCost(gpRequired)` 复用结果，`resolveFileNames()` 结果传入 `initEHDownload` 避免重复计算；进度对话框新增「取消下载」按钮（`abortAllRequests()` + `isDownloading=false`，按 `auto-download-cancel` 或确认框保存已下载图片，否则显示关闭按钮），配额/IP ban 暂停操作会临时移除并恢复暂停/取消按钮；现有 confirm 顺序与文案保持不变。
- 测试：新增 `tests/settings-panel.test.js`（16 项：schema 覆盖/默认值/数字限制/i18n key、渲染、回填、读取、clamp、保存/取消、重复打开、标签切换）、`tests/styles.test.js`（8 项：CSS 抽取、前缀清理、CSS 变量、背景回退、移动端规则、状态栏可访问性）；`tests/scheduler-behavior.test.js` 增加取消下载、状态栏键盘操作与对话框操作区用例；`tests/gallery-meta.test.js` 增加 `isGPRequiredFrom` 用例；更新对话框操作区/按钮等待相关断言与 `tests/dialog.test.js` 的样式路径。
- 版本 1.36.2.10 → 1.36.2.11。

## [1.36.2.10] - 2026-12-27

- 进度表重构（P1-3）：新增 `src/ui/progress-table.js`，以 `rowCache`（`Map`）按索引缓存行引用 `{ current, fileName, status, statusText, progress, progressText, abort }`，`getRow(index, name)` 一次创建并复用行，合并 `fetchOriginalImage` 与 `getPageData` 两份重复的行创建代码；进度表改为单个 `click` 事件委托处理 `.ehD-pt-abort`（强制中止）与 `.ehD-pt-name`（Ctrl/Alt 打开图片），移除每行 2–3 个监听器；`updateProgress` 改为比较写（`textContent`/`value`/`className` 仅在变化时更新）；`updateTotalStatus` 用 `requestAnimationFrame` 合并多次状态更新；强制暂停循环改用 `rowCache` + `updateProgress`，`initProgressTable` 重建表时清空缓存并重新绑定委托。
- 对话框重构（P1-4）：`pushDialog` 拆分为 `pushDialogText`（`document.createTextNode` + `<br>` 节点，不再解析 HTML）与 `pushDialogHTML`（仅用于受信 HTML，如已转义的画廊信息）；新增 `src/ui/dialog.js` 管理对话框追加与滚动；暂停按钮改为 `position: sticky; bottom: 0` 的粘性底部按钮，新消息插入到暂停按钮之前，不再每次 `pushDialog` 重新移动按钮；自动滚动检查改为滚动事件跟踪 + `requestAnimationFrame` 合并，减少强制布局。
- 可见性与标题状态统一（P1-18）：`initVisibilityListener` 仅使用 `document.hidden` + `visibilitychange`，移除 `mozHidden`/`webkitHidden` 旧前缀分支与回退监听；`emptyAudio.play()` 的 Promise 拒绝被安全捕获；新增 `src/ui/visibility.js`，抽出纯函数 `shouldShowTitleStatus()` 与 `formatTitleStatus()`，统一 `focus`/`blur` 与 `visibilitychange` 的标题状态更新（`blur` 模式在下载完成但仍未聚焦时保留完成状态，聚焦后恢复原标题）；`state.needTitleStatus` 明确表示当前是否在标题栏显示状态，不再与设置派生值混用。
- 测试：新增 `tests/progress-table.test.js`（12 项：行缓存复用/重建、事件委托、`updateProgress` 比较写、`updateTotalStatus` rAF 合并）、`tests/dialog.test.js`（10 项：文本转义与换行、受信 HTML、暂停按钮位置/不重复移动、滚动合并与粘性样式）与 `tests/visibility.test.js`（17 项：`shouldShowTitleStatus`/`formatTitleStatus` 状态组合、标题更新器、可见性处理器与音频播放/暂停）；`tests/scheduler-behavior.test.js` 增加 rAF 刷新与标题/可见性/中止/打开图片/暂停按钮集成用例；`tests/image-fetch-smoke.test.js` 增加转义画廊信息与标题状态冒烟用例；`tests/userscript-smoke.test.js` 校验粘性暂停按钮样式。
- 版本 1.36.2.9 → 1.36.2.10。

## [1.36.2.9] - 2026-12-27

- 状态对象（P1-6）：新增 `src/core/state.js`，将 `src/main.js` 中散落的下载状态（`downloadId`、`status`、`results: Map`、`inFlight: Set`、`retryCount: []`、`failed: Set`、`imageList`、`pageURLs`、`pagesRange`、`totalCount`、`downloadedCount`、`failedCount`、`dirName`、`fileName`、`infoStr`、`zip`、`progressTable`、`fetchThread`、`fetchPagesHandle`、`getAllPagesURLFin`、`pendingQueue`、`nextSlotTime` 及额度/分辨率/保存等应用状态）收拢到单一 `state` 对象；`resetDownloadState()` 单点重置下载状态并递增 generation token（`downloadId`），补全此前 `initEHDownload` 漏重置的 `getAllPagesURLFin`、`pageURLs`、`pagesRange`、`totalCount`、`nextSlotTime`、`isSaving`、`progressTable` 等字段；`isActive()` 统一判断下载是否活跃；`retryCount` 固定为按索引数组，`imageData` 三态哨兵替换为 `results`（Map）+ `inFlight`（Set）+ `failed`（Set）。
- 队列式调度器（P1-7）：新增 `src/core/download/scheduler.js`（`createPendingQueue`、`createScheduler`），以 `pendingQueue`（初始 `[0..totalCount-1]`，按 `pagesRange` 映射）替代每次从 0 扫描 `imageData` 的 O(n) 补位；`requestDownload` 从队列取任务直到 `inFlight.size >= thread-count`；失败重试 push 回队列（图片重试直接复用 `imageList`，不重复抓取 `/s/` 页面）；`delay-request` 改用 `nextSlotTime` 计算延迟；移除 `ignoreFailed` 死参数；`checkFailed`、`failedFetching`、`retryAllFailed` 迁入调度器，保持并发上限、重试次数、失败计数、暂停/继续/取消、强制暂停、全部完成触发 `renameImages` + `generateZip`、部分失败保存/重试等行为不变。
- 竞态修复：所有异步回调（`gmXmlHttpRequest` 的 `onprogress`/`onload`/`onerror`/`ontimeout`、速度检测 `setTimeout`、`fetchPageWithRetry` 回调、页面/MPV 抓取回调、`delay-request` 定时器、强制暂停循环、`generateZip` 的 Promise/定时器回调、校验异步回调、配额/IP 封禁暂停按钮回调）开头检查 generation token（`downloadId` 不匹配即返回），取消/重启后旧请求回调不再污染新任务状态。
- 修复 404 quirk：`image-fetcher` 的 `bad-status` 分支先判断 `res.status === 404` 再 `releaseResponse(res)`，404 现在按强制失败立即计入失败（不再按 `retry-count` 重试）；同步更新 `tests/image-fetcher.test.js` 与 `tests/image-fetch-smoke.test.js` 的 404 断言。
- 测试：新增 `tests/scheduler-behavior.test.js`（重构前基线 13 项，覆盖并发上限、补位、失败计数与重试、暂停/继续、强制暂停、取消、`delay-request` 节流、页码范围映射、全部完成打包、部分失败、自动重试全部失败、页面抓取失败；重构前后均通过）与 generation token 重启竞态用例；新增 `tests/state.test.js`（3 项）与 `tests/scheduler.test.js`（15 项）覆盖状态重置/状态派生/调度器队列/重试/延迟/完成分支。
- 版本 1.36.2.8 → 1.36.2.9。

## [1.36.2.8] - 2026-12-27

- 下载核心可读性重构（P1-5）：新增 `src/core/download/helpers.js`，提取 `updateProgress`、`logImage`、`markFailed`、`markSucceeded`、`updateFinalURL`、`retryPageFetch`、`showPauseActions` 等重复逻辑；`fetchOriginalImage` 的日志、失败/成功状态、最终 URL 更新、配额/IP 封禁暂停按钮与 `getPageData` 重试/失败状态统一复用这些助手，行为与文案保持不变。
- 拆分 `fetchOriginalImage`（P1-8）：新增 `src/core/download/image-fetcher.js`，将 `onload` 的响应分类分支拆为 `empty` / `forbidden`（925 与 28 两种 reason）/ `quota` / `ip-banned` / `suspended` / `bad-status` / `bad-mime` / `ok`（文件名解析、SHA-1 校验、成功 `storeRes`）/ 未知错误处理器，由 `classifyImageResponse` 结果分发；`onload` 从约 407 行降至约 41 行，`fetchOriginalImage` 从约 668 行降至约 254 行。
- 测试：新增 `tests/download-helpers.test.js`（helper 单测）、`tests/image-fetcher.test.js`（各分类处理器单测）与 `tests/image-fetch-smoke.test.js`（mock GM_xhr 覆盖空响应、403 925/28、额度、IP 封禁、账号停用及切换缩放图、404/500、MIME 错误、网络错误/超时、校验匹配/不匹配与成功打包等分支）。
- 版本 1.36.2.7 → 1.36.2.8。

## [1.36.2.7] - 2026-12-27

- 网络层模块化：新增 `src/core/net/gm-request.js`（`gmXmlHttpRequest` GM API 兼容映射 + `gmRequest(details)` Promise 化助手，支持 `onprogress`/`onload`/`onerror`/`ontimeout`/`onabort`、超时与 abort 清理，保留 Tampermonkey gh_2215 补丁生效）与 `src/core/net/fetch-page.js`（同源 XHR `fetchPage`、`fetchPageWithRetry` 重试/校验、`fetchPagesPool` 并发池，支持 abort 与顺序结果）。
- 并行抓页池（P1-1）：`getAllPagesURL` 改为先抓 `?p=0` 解析页数，再以默认并发 3（`PAGE_FETCH_CONCURRENCY`）并行抓取其余页面，结果按页序拼接；单页失败保留每页重试与失败提示并中止其余在途请求；`abortAllRequests` 可中止在途页面/MPV 请求；`getPagesURLFromMPV` 与 `getAllPagesURL` 的重复 `wrongPages` 逻辑收敛为 `finalizePages()`。
- 页面抓取迁移：`getPagesURLFromMPV`、`getPageData` 改用 `fetchPageWithRetry`（保留 `isDownloading`/`isPausing` 守卫、重试计数、进度状态与 abort 语义）；`getPageData` 仍使用现有 `parseImagePage` 解析。
- 额度/分辨率请求（P1-19）：`getResolutionSetting` 尊重 1 小时缓存 TTL（`forced` 仅设置保存时使用，页面加载不再强制请求 `/uconfig.php`），分辨率设置增加内存缓存（`readResolutionSetting`/`writeResolutionSetting`，`isMPVAvailable`/`preCalculateCost` 复用）；`loadImageLimits` 保留 `limitsLoading` 防重入与 `onerror`/`ontimeout` 日志，两者均增加重试上限（`LIMITS_MAX_RETRIES`/`RESOLUTION_MAX_RETRIES`）并避免未捕获 Promise 拒绝；`stopLimitsPolling` 中止在途额度请求。
- 测试：新增 `tests/gm-request.test.js`、`tests/fetch-page.test.js`、`tests/net-limits.test.js`、`tests/page-pool-smoke.test.js`，覆盖 GM 请求回调/超时/abort/不可用、XHR 页面抓取与重试、并发池并发上限/顺序/部分失败/abort、额度与分辨率缓存 TTL/防重入/错误重试上限，以及并行抓页与取消中止冒烟。
- 版本 1.36.2.6 → 1.36.2.7。

## [1.36.2.6] - 2026-12-27

- 国际化（i18n）：新增 `src/i18n/zh-CN.js`、`src/i18n/en.js` 与 `src/i18n/index.js`，提供 `t(key, params)`（`{name}` 插值）、`setLanguage` / `getLanguage` 与 `LANGUAGES`；默认 `zh-CN`，缺失键回退 `zh-CN`；`src/main.js` 中全部界面文案改由 `t()` 提供（`main.js` 不再包含中文字符串）；设置面板新增界面语言选择，保存后通过 `refreshUiText` 即时更新静态标签、状态、额度链接与提示文案；中文界面输出与上一版本保持一致（仅「附带 Cookie」标签/说明因域名限制更新，并新增语言选项）。
- 设置模块整合：`src/core/settings.js` 导出 `SETTING_KEY`、`loadSetting`、`saveSetting`（异步 `GM.*` → 旧式 `GM_*` → `localStorage`，同步/异步保存失败均捕获并记录 `[EHD] Failed to save setting.`）、`normalizeSetting`（校验语言并写入 `__version`）、`migrateSetting` 与 `applySetting(setting, deps)`；`DEFAULT_SETTINGS` 新增 `language: 'zh-CN'`，新增 `SETTINGS_VERSION = 1`；`migrateSetting` 增加版本迁移字段 `__version`、`previousVersion`、`versionChanged`，保留原有 `changed` / `legacy` 语义；`initSetting` 在 `migrated.changed || migrated.versionChanged` 时保存设置。
- 画廊元数据模块（P1-13）：新增 `src/core/gallery-meta.js`，集中 `readGalleryMeta`、`getAverageRating`、`getPostedTime`、`isRecentGallery`、`isAncientGallery`、`isDonator`、`isGPRequired`、`resetGalleryMetaCache` 与 `invalidateDonatorCache`；缓存画廊元数据与发布时间，`isDonator` 保持布尔返回语义并缓存 60 秒，额度更新后失效缓存。
- 安全加固（P1-20）：新增 `src/core/security.js`（`COOKIE_ALLOWED_DOMAINS`、`isCookieAllowedHost`、`shouldPassCookies`），`pass-cookies` 仅对 `e-hentai.org` / `exhentai.org` 及其子域名的 http/https 请求附带 Cookie，不再向 H@H 等第三方域名泄露；`src/core/filename.js` 新增 `sanitizeZipFileName`，`resolveFileNames` / `toggleFilenameConfirmInput` 分别用 `sanitizeZipPath` 与 `sanitizeZipFileName` 清理目录名和文件名，`zip.folder` 与图片条目名同样清理，防止 Zip Slip 路径穿越。
- 测试：新增 `tests/i18n.test.js`（中英文键与占位符一致、插值、`main.js` 无中文字符串）、`tests/security.test.js`、`tests/gallery-meta.test.js`；扩展 `tests/settings.test.js`、`tests/filename.test.js` 与 `tests/streaming-save-smoke.test.js`（Zip Slip 冒烟用例）。
- 版本 1.36.2.5 → 1.36.2.6。

## [1.36.2.5] - 2026-12-27

- 大画廊流式保存：用 File System Access API（`showSaveFilePicker` + `createWritable` + `generateInternalStream`）替换已废弃的 FileSystem API；在点击「下载压缩包」的用户手势内选择保存位置，下载完成后分块流式写盘并 `close()`，写入失败时提示错误并回退到 Blob 下载；不支持 `showSaveFilePicker` 的浏览器（Firefox / Safari）继续使用 Blob 路径。
- 删除旧 FileSystem API 代码：移除 `ehDownloadFS`、`requestFileSystem`、`saveToFileSystem`、`streamHandle`、`fsErrorHandler`、`initSetting` 的临时包检查、`beforeunload` 清理与 `insertCloseButton` 的 FS 分支。
- 保存逻辑模块化：新增 `src/core/zip/zip-builder.js`（`createGenerateConfig`、`buildZipStream`、`clearZip`）、`src/core/zip/save.js`（`downloadBlob`、`saveWithFileSystemAccess`）与 `src/core/fs/file-system-access.js`（`isFileSystemAccessSupported`、`pickSaveFileHandle`、`createFileWriter`）。
- 移除 FileSaver.js：新增原生 `downloadBlob(blob, filename)`（`URL.createObjectURL` + `a[download]` + 60 秒后 `revokeObjectURL`），删除 `src/vendor/filesaver.js`。
- 升级 JSZip 3.1.5 → 3.10.1：改为 npm 依赖并由 esbuild 打包进单文件产物（保留未压缩 dist 与许可头），删除 `src/vendor/jszip.js`；`JSZip.defaults.date` 覆盖与 `generateAsync` / `generateInternalStream` / `streamFiles` / `comment` / STORE / DEFLATE 等行为保持兼容。
- 修复 JSZip 3.10.x 在 Tampermonkey 沙箱中挂起：新增 `src/core/set-immediate-shim.js`，在 JSZip 加载前提供基于 `MessageChannel`（回退 `setTimeout`）的 `setImmediate`，避免 `setimmediate` 依赖的 `event.source === global` 检查在沙箱中失败。
- 设置面板：`store-in-fs` 标签与说明更新为「使用 File System Access API 流式保存大型 Zip（Chrome / Edge）」，保留 `store-in-fs` 与 `fs-size` 键以兼容旧设置；300MB 大画廊警告文案同步更新。
- 测试：新增 `tests/zip-builder.test.js`、`tests/save.test.js` 与流式保存冒烟测试，覆盖真实 JSZip 3.10.1 打包、`downloadBlob`、分块写入、`close()`、取消/不可用/失败回退与状态复位。
- 版本 1.36.2.4 → 1.36.2.5。

## [1.36.2.4] - 2026-12-27

- Safari Userscripts 兼容：GM API 改为特性检测 shim，优先使用异步 `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest`（GreaseMonkey 4、Safari Userscripts、Tampermonkey、Violentmonkey），其次回退同步 `GM_getValue` / `GM_setValue` / `GM_xmlhttpRequest`，最后回退 `localStorage`（键 `ehD-setting`）。
- `GM_info` 访问统一保护：优先 `GM_info`，其次 `GM.info`，缺失时使用安全默认值；`GM_setValue` 调用统一封装为 `saveSetting()`，兼容同步返回值与 Promise 并捕获保存失败；`GM_xmlhttpRequest` 统一映射，缺失时记录错误并让下载流程优雅失败。
- 权限收窄：`@connect *` 替换为具体域名 `e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` 与 onion 域名。
- 元数据与文档：新增 `@compatible safari`；README 更新支持范围（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）与 Safari Userscripts 域名授权说明。
- 测试：新增 `tests/gm-shim.test.js` 覆盖 GM4 异步 API、旧式同步 GM API、`localStorage` 回退及 `GM.setValue` 拒绝处理；`tests/userscript-smoke.test.js` 增加仅异步 `GM.*` 环境冒烟。
- 版本 1.36.2.3 → 1.36.2.4。

## [1.36.2.3] - 2026-12-27

- 工程化基线：新增 `package.json`、`esbuild.config.mjs`、`eslint.config.mjs`、`vitest.config.mjs`、`scripts/check-userscript.mjs` 与 GitHub Actions CI；构建产物仍为单文件未压缩 userscript，保留 JSZip/FileSaver/Tampermonkey 补丁许可头与元数据块。
- 源码拆分：业务逻辑迁入 `src/main.js`，元数据块独立为 `src/meta.js`；JSZip 3.1.5、FileSaver.js、Tampermonkey gh_2215 补丁移入 `src/vendor/`；纯函数抽到 `src/core/`（`constants`、`regex`、`html-entities`、`filename`、`settings`、`time`、`checksum` 与 `parse/*`）。
- 单元测试：新增 Vitest + jsdom 测试，覆盖页码范围、图片 URL、文件名、HTML 实体、文件大小、图片页解析、响应分类、MPV、额度/分辨率、预估消耗、时间判断、设置归一化/迁移、SHA-1 校验与 zip 路径清理；使用真实页面片段 fixtures。
- 行为保持不变：未改动下载/暂停/取消/保存逻辑与 UI 文案；`@connect`/`@grant`/`@include` 不变；`@version` 1.36.2.2 → 1.36.2.3。

## [1.36.2.2] - 2026-12-27

- 取消/暂停状态机：取消或停止后统一 `abortAllRequests()` 中止全部在途请求，并为 `requestDownload`/`checkFailed`/`storeRes`/`getPageData`/`fetchOriginalImage`/MPV/页面抓取补 `isDownloading` 守卫，修复取消后下载「复活」；非强制暂停时失败重试释放槽位并保留重试计数，修复槽位泄漏导致的永久卡死；强制暂停释放所有活跃槽位。
- 页码范围：解析抽为纯函数 `parsePagesRange`（`Set` 去重/排除、`lastPage` 缺失回退），校验提前到点击与初始化前，格式错误不再让 `isDownloading` 卡在 `true`。
- 单页画廊与响应解析：无 `.ptt` 时 `pagesLength` 回退当前页，缺少 `#gdt` 时走重试/失败分支，不再因空指针卡死。
- Zip 生成：生成失败且用户取消时复位 `isSaving` 并显示关闭按钮（含 File System 分支），`initEHDownload` 重置 `isSaving`。
- 设置面板：防止重复打开；保存后经 `normalizeSetting` + `applySetting` 即时更新编号、标题状态、暂停文案、额度轮询与预估消耗；额度定时器可停止，`loadImageLimits` 增加防重入与 `onerror`/`ontimeout` 处理。
- 健壮性：localStorage JSON 读取统一走 `readJson`/`parseJson` 容错；`showImageLimits` 改用 DOM 构建；`getFileSizeAndLength` 拆出纯函数 `parseFileSizeAndLength` 并修正 KB 分支 `sizeMB`，结果缓存。
- 信息组装：`infoStr` 改用 `Set` 精确匹配，未选 `metas` 时不再遍历 `#gdd tr`，`gdt1`/`gdt2` 与标题等元素增加空值保护，改为行数组 `join`。
- 默认值与死代码：新增 `DEFAULT_SETTINGS` + `normalizeSetting` 统一默认值与数值 clamp；删除未用正则、`isSourceNexusEnabled`、`refetch`、`ignoreFailed`。
- 性能与清理：新增 `releaseResponse` 统一释放响应并移除 `onprogress` 热路径删除；`renameImages` 改为纯函数/幂等/`Map`，`imageData.shift()` 改索引，`zip.folder` 提升；`speed-detect` 在未知长度/0ms 间隔不再误触发，复用 `TextDecoder` 与 MIME `Set`；`gid`/`token` 从 URL 解析、`apiuid` 从 `ipb_member_id` cookie（含 `#nb` 回退）、评分从 `#rating_label` 读取，移除全部 `unsafeWindow`；`emptyAudio.play()` 处理拒绝、移除 `Blob.close` 死检查、新增 `clearZip`、SHA-1 改用 `padStart`、`getReplacedName` 单次正则、实体表/全角表提升、`fetchThread.length = 0`。

## [1.36.2.1] - 2026-12-27

- 正确性修复：修正速度检测条件优先级（`speed-min` 为 0/未设置时行为错误）；修复取消勾选全部「包含」项后保存导致 `save-info-list` 为 `undefined` 并在下载时崩溃；修复 MPV 重试路径 `curPage` 未定义、全局 `retryCount` 被覆盖、缺少 `onerror`/`ontimeout` 处理及首次请求未设置超时；修复 `parseImageUrl` 参数解析、`fsErrorHandler` 引用未定义变量、`initedClick` 优先级、`getPageData` 重复绑定中止监听、`initProgressTable` 重复追加表格、`getReplacedName` 空值回退、`.gm` 缺失时插入位置回退、强制保存重试未传 `forced`、数字设置未按 `min`/`max` 校验、`readEntries` 单次读取清理不全、HTML 实体码点解码（含十六进制实体）、压缩级别为 `undefined` 时产生 `NaN`、种子数量匹配空值判断。
- 设置读取容错：`JSON.parse` 失败时回退默认配置，`loadSetting()` 增加 `.catch` 兜底。
- 安全与权限：`pushDialog`/`infoStr` 对画廊标题、副标题、分类、元数据、上传者、标签、评论做 HTML 转义；MPV 响应解析移除 `new Function`，改为 `JSON.parse` + 正则回退；`beforeunload` 改用 `addEventListener` 并设置 `event.returnValue`，不再覆盖页面原有处理器；移除 `javascript:` 链接与 `unsafeWindow.getzip` 全局污染。
- 本地化与 UI：补翻预估消耗提示与 tooltip（HTML `title` 换行改用 `&#10;`）；修正 `</sapn>` 拼写；设置面板内容区高度调整为 335px 以匹配 720×420 面板；Tampermonkey 版本判断改用 `compareVersions`。

## [1.36.2] - 2026-12-27

- 基于上游 [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader) v1.36.2（作者 864907600cc，GPL-3.0）。
- 中文本地化：中文界面文案；设置面板尺寸 600×380 → 720×420；状态列宽度 130px → 160px。
- 项目信息改为 yuxic9894：脚本重命名为 `e-hentai-ultimate-downloader.user.js`；更新 `@name`、`@name:zh-CN`、`@namespace`、`@homepageURL`、`@supportURL`、`@updateURL`、`@downloadURL`、`@author`、`@license`、`@icon`；运行日志、反馈链接与打包说明指向新仓库，保留原作者署名与 GPL-3.0 许可。
- 新增 README、CHANGELOG、LICENSE（GPL-3.0）与 .gitignore。
