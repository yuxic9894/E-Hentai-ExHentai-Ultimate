# E-Hentai Ultimate Downloader

E-Hentai / ExHentai 画廊打包下载油猴脚本（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）。

- **版本：** 2.0.19（基于上游 1.36.2）
- **脚本文件：** `e-hentai-ultimate-downloader.user.js`
- **基于：** [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader) v1.36.2（作者 [864907600cc](https://github.com/ccloli)，GPL-3.0）
- **本仓库：** 中文本地化与持续维护版本，项目信息与发布地址改为 yuxic9894

## 简介

在 E-Hentai / ExHentai 全站（画廊页、首页与列表页等）注入右下角悬浮启动器与面板：把画廊加入持久化下载清单，按顺序逐个下载并打包为 Zip 保存到本地；列表页（缩略图 / 扩展 / 紧凑 / 精简四种视图）可直接给每个画廊点「＋」、眼睛查看器或「添加本页全部」。本仓库基于上游 v1.36.2，保留原有下载流程与 GPL-3.0 署名，并在此基础上做了中文本地化 / 双语界面、Safari Userscripts 兼容、流式保存、安全修复、模块化重构、v2.0.0 悬浮组件 / 下载清单重设计、v2.0.1 缩略图 / 列表页修复、v2.0.2 预计成本 / GP 判定修复、v2.0.3 面板放大 / 设置与分栏精简、v2.0.4 分栏独立滚动 / 列表展开详情、v2.0.5 面板放大切换 / 分栏封面 / 图片查看器 / 本页画廊详情与分栏、v2.0.6 GP 成本文案 / 全部分页缩略图 / 当前画廊查看器 / 编号设置合并、v2.0.7 GP 成本官方术语 Image Limits、v2.0.8 当前画廊移除额度 chips、v2.0.9 移除剩余额度摘要、v2.0.10 列表页眼睛查看器 / 查看器加入清单 / 面板状态持久化、v2.0.11 查看器不自动展开面板 / 跨画廊切换提示、v2.0.12 Zip 生成 Blob 化 / 缓存上限 / 大画廊分批提示、v2.0.13 查看器 ↑/↓ 切换漫画 / 切换从第 1 页开始、v2.0.14 胶片条完整页列表 / 快速切换加载竞态修复 / sprite 预加载占位与 v2.0.15 真实 gt200 sprite 裁剪 / 安全占位回退 / 分页重试 / 加载完成前禁止切换漫画 / 胶片条 sprite 延迟加载、v2.0.16 查看器图片源设置（雪碧图 / 分辨率图）、v2.0.17 账号状态条（图片配额 / IP 状态 / 自动收起）、v2.0.18 适配新版 home.php 配额格式（账号制 / IP 制 / 1280x 受限）与面板容器悬停暂停、v2.0.19 进度更新稳定 DOM（不重建标签栏 / 保留焦点滚动悬停）/ 查看器原图固定舞台 / 下载清单已完成项后置排序 / 下载日志 / 逐页进度条，详见 [CHANGELOG.md](./CHANGELOG.md)。

## 安装

1. 安装以下任一用户脚本管理器：
   - [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge / Firefox / Safari）
   - [Violentmonkey](https://violentmonkey.github.io/)（Chrome / Edge / Firefox）
   - GreaseMonkey（Firefox）
   - [Safari Userscripts](https://github.com/quoid/userscripts)（Safari，需 macOS / iOS 上的 Userscripts 扩展）
2. 打开脚本安装地址，按扩展提示确认安装：

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. 打开任意 E-Hentai / ExHentai 页面（画廊页、首页、搜索/标签等列表页），右下角会出现「EH 下载器」启动器 / 悬浮面板。

也可以把本仓库的 `e-hentai-ultimate-downloader.user.js` 拖入扩展管理页面，或在扩展的「实用工具 → 导入文件」中导入。

### Safari Userscripts 说明

- 脚本通过特性检测兼容 Safari Userscripts 提供的异步 `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info`，不依赖 `unsafeWindow` 或同步 `GM_getValue` / `GM_setValue`。
- Safari Userscripts 需要在扩展设置中允许脚本访问以下域名（首次运行或下载时按提示授权）：`e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` 以及 Tor onion 站点。v2.0.0 将 `@include` 从 `/g/*` 扩展到 `/*`，首次升级后需在 Userscripts 扩展里重新允许 `exhentai.org` / `e-hentai.org`。
- 脚本的 `@connect` 已从 `*` 收窄到上述具体域名，不再请求任意域名的跨域权限；如无法加载图片或额度信息，请检查扩展的域名访问权限。

## 功能

- **悬浮组件**：右下角 40px 启动器胶囊（显示下载中百分比 / 已暂停 / 队列数 / 失败数）→ 点击展开 480px 悬浮面板；面板头部提供放大 / 还原按钮（放大为 `min(800px, calc(100% - 32px)) × min(85vh, calc(100% - 32px))`，仍锚定右下角；还原为 `480px × min(680px, calc(100% - 32px))`；移动端 ≤ 520px 始终全屏）；`−` 或 `Esc` 最小化回启动器；面板打开 / 最小化状态（`localStorage` 键 `ehd-panel-open`，首次访问默认打开）与放大状态（`ehd-panel-expanded`）跨页面导航保持：最小化后下一页面显示启动器胶囊，重新打开后保持打开，放大状态同样保持；面板四标签「当前画廊 / 本页画廊 / 下载清单 / 设置」，第一个标签随页面类型自适应；切换标签不再改变高度。
- **持久化下载清单**：任意页面把画廊加入清单，清单跨刷新 / 跨页面 / 跨标签页保留（`ehD-download-list`，最多 200 项）；支持开始 / 暂停 / 继续 / 重试 / 移除 / 清除已完成 / 清空（两步确认）；队列按顺序逐个下载（一次一个画廊，画廊内按 `thread-count` 并发）。
- **列表页支持（四种视图）**：首页、搜索、标签等列表页的缩略图视图（`div.itg.gld`）、扩展视图（`table.itg.glte`）、紧凑视图（`table.itg.gltc`）与精简视图（`table.itg.gltm`）均可解析：每个画廊注入「＋」与眼睛查看器按钮（视觉 `+ | 👁️`，带细分隔线）、列表上方注入「添加本页全部 (N)」胶囊；点击眼睛按钮打开查看器第 1 页（不自动展开面板：最小化时保持启动器胶囊，已打开时保持打开；面板标签同步切到「本页画廊」以便之后打开时定位），加载该画廊页面并支持跨本页画廊上一页 / 下一页；面板「本页画廊」与页面按钮即时同步；跨域抓取画廊页走 `GM_xmlhttpRequest`（携带登录 cookie）。
- **缩略图（CSS sprite）**：e-hentai 画廊页封面（`#gd1`）与逐页缩略图（`#gdt`）是 CSS sprite 背景 div，脚本解析 sprite URL、偏移与裁剪尺寸，按显示框缩放渲染（封面 cover、分栏页 contain）；当前画廊封面、下载清单条目封面、分栏导航封面（32×40）与分栏视图均正常显示。
- **全部分页缩略图**：画廊页 `#gdt` 只包含当前分页的缩略图（通常 20 页）；详情 / 分栏 / 查看器与当前画廊图片列表会并行抓取 `?p=N` 分页并按页序合并全部缩略图、图片名与 sprite 偏移，不再只显示前 20 页；分页抓取遇到单页失败会自动重试一次，仍失败时显示错误与重试按钮，不会让后续页面永久空白。
- **下载清单分栏模式**：清单标签可切换分栏视图——左侧队列项（带 32×40 封面缩略图），右侧所选画廊的图片列表（页码、图片名、64×80 缩略图、复选框）；两栏各自独立滚动并填满面板剩余高度，点击左侧底部条目时右侧详情回到顶部、左侧列表保持滚动位置；支持逐张勾选与页码范围输入（应用范围）；选择按清单项持久化并只下载所选页；`#gdt` 只含当前页缩略图时，其余页按总页数显示占位行。
- **下载清单逐项展开详情**：列表视图每个条目新增折叠按钮（chevron），展开后在条目下方内联显示页码范围输入 + 应用、逐页复选框 / 缩略图、成本与输出文件名；再次点击收起，保留原有「分栏模式」按钮。
- **本页画廊详情与分栏视图**：列表页的「本页画廊」标签每个画廊条目同样提供折叠按钮，展开后内联显示与下载清单相同的详情（页码范围输入 + 应用、逐页缩略图 / 复选框、成本、输出文件名）；头部提供分栏切换按钮，分栏视图左侧为带封面缩略图的画廊导航，右侧为详情，两栏独立滚动；未加入下载清单的画廊也可先选择页面，加入清单时自动带入选择并迁移已加载页面缓存。
- **页面图片查看器（Lightbox）**：点击当前画廊图片列表、分栏详情或内联详情中的逐页缩略图，或列表页画廊的眼睛按钮打开全屏查看器，放大显示该页缩略图（sprite 页复用裁剪放大，普通图片页复用同一缩略图 URL，不额外请求网络）；显示当前画廊标题、画廊序号（多画廊时）、页码 `第 n / total 页` 与页面名；头部关闭按钮旁提供加入清单切换按钮（`+` / `✓`，`aria-pressed`，提示「加入清单 / 已加入清单」），适用于本页画廊 / 当前画廊 / 下载清单三种查看器来源，点击添加或移除后保持当前页；支持「上一页 / 下一页」按钮与 `←/→` 翻页（在最后一页继续下一页会跳到当前列表顺序（下载清单或本页画廊）的下一个画廊第 1 页，在第一页继续上一页会跳到上一个画廊第 1 页），`↑/↓` 直接切换到上一个 / 下一个漫画（画廊）第 1 页，所有跨画廊切换始终从第 1 页开始并同步切换详情选中项；查看器底部新增横向缩略图胶片条：中间显示当前漫画页面缩略图（总页数 ≤ 300 时渲染全部页面，80+ 页画廊可完整滚动；超过 300 页时仅渲染当前页 ±20 页窗口，并在滚动到左右边缘时按 20 页增量扩展，2000+ 页画廊保持流畅），加载中显示加载状态，sprite 缩略图预加载完成前显示占位；胶片条 sprite 缩略图按需延迟加载（仅当前页附近与滚动可见的缩略图加载对应 sprite 表，不再一次性请求全部 sprite 表）；页面列表加载完成前禁止切换上一个 / 下一个漫画（`↑/↓`、边界 `←/→`、底部上一个 / 下一个画廊按钮与封面点击均显示「加载中…」提示，页内翻页与 `Esc` 仍可用）；快速切换画廊时按请求序号忽略过期响应，新画廊先显示加载状态，避免旧缩略图混入；当前页高亮并居中，每个缩略图下方显示页码（当前页页码高亮），点击缩略图跳转对应页；胶片条最左 / 最右显示上一个 / 下一个漫画封面（支持 sprite 封面），点击直接切换到对应漫画第 1 页；`Esc` 或点击遮罩 / 关闭按钮关闭；跨画廊切换时在查看器上方显示「下一个画廊：<标题>」/「上一个画廊：<标题>」提示（约 2 秒自动消失），边界按钮的提示 / 文案同步显示「下一个画廊」/「上一个画廊」；查看器底部提示为「←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭」；查看器覆盖层独立于面板打开状态渲染，关闭后回到启动器或原面板；设置页「查看器图片」可选择「雪碧图」（默认，复用裁剪缩略图）或「分辨率图」（按页抓取页面 HTML 解析真实图片地址并加载原图，带加载 / 失败重试状态与最多 4 页的 LRU 缓存，切换画廊 / 关闭查看器 / 切换模式时清空缓存；胶片条始终使用雪碧图缩略图）。
- **账号状态条**：面板标签栏下方新增紧凑状态条（位于标签栏与内容区之间，不遮挡内容），显示「图片配额」「IP 状态」、缓存更新时间与刷新按钮；适配 E-Hentai 2024-08-26 后的 `home.php` 格式：账号制显示 `cur/total（可用 available）` 与「IP 状态 正常」，IP 制显示「按 IP 计算（不显示具体数值）」与「IP 状态 正常 / 受限（1280x）」，并保留「受限（IP 被暂时封禁）」「账号被暂停」「加载中」「未知」状态；IP 被封禁时解析「The ban expires in ...」并显示剩余时间（如「受限 · 剩余 59 分钟」）；状态条默认展开，5 秒后自动收起，标签栏右侧的用户图标状态按钮（带状态色点）可重新展开；鼠标在面板容器内任意位置或焦点位于状态条内时暂停自动收起，移出面板 / 失焦后重新开始 5 秒倒计时；每次展开状态条、重新打开面板或点击刷新按钮都会强制刷新当前配额与 IP 状态。
- **当前画廊图片列表**：画廊页「当前画廊」标签下方显示「图片列表」区块（页码、图片名、64×80 缩略图 / sprite 裁剪、占位行、加载 / 失败重试 / 空状态、超过 150 页显示更多），点击缩略图直接打开图片查看器；真实 gt200 多格 sprite 表按每页偏移裁剪，若 sprite 元数据缺失则显示编号占位，绝不把整张共享 sprite 表当作普通图片显示。
- **输出文件名预览**：清单项显示按 `dir-name` / `file-name` 模板（或清单项自定义）计算出的输出路径；当前画廊标签不再重复显示文件名 / 文件夹名输入框（统一在设置中编辑）。
- **额度与预计成本**：界面只显示 `预计成本: [数字]` 与 `高峰时段` chip（不再显示 `额度` / `可用额度` / `总额度` chips；停用 / 封禁仍以警告条提示）；需要 GP 时显示 `预计成本: 35 Image Limits + 243 GP`（zh-CN / en 均使用 E-Hentai 官方术语 `Image Limits` 与 `GP`），tooltip 说明 `Image Limits` 是图片浏览额度、`GP`（Gallery Points）是下载原图所需；普通数字成本保持 `预计成本: 496` 不变；「本页画廊」与「下载清单」摘要行只显示画廊 / 页数统计，不再追加额度信息；每个画廊条目只显示一次预计成本（下载清单顶部显示待下载项合计预计成本）；已知画廊实际大小时按实际大小计算，否则按页数 × 2.5 MB 估算，页数未知时隐藏成本；`sizeKB` 与发布时间随清单持久化，访问 /g/ 后成本保持稳定；发布时间支持站点格式与 ISO 字符串，缺失 / 无效时间按近期画廊处理，避免高峰时段误判 GP。
- **打包下载**：并发下载全部（或所选）图片并打包为 Zip；支持页码范围（`-10`、`14-20`、`!8`、`30-40/2`、`70-` 等）与逐页排除。默认路径由 JSZip 直接生成 Blob 并立即释放 Zip 条目，避免 ArrayBuffer + Blob 二次拷贝，降低 Safari 等浏览器打包大画廊时的峰值内存；页面列表缓存最多保留 40 项（LRU）；不支持 File System Access 流式保存的浏览器在画廊估算大小 ≥ 300 MB 或页数 > 500 时提示按页码范围分批下载（如 `1-500`、`501-1000`）。
- **并发与重试**：可设置同时下载的图片数量、超时时间、低速中止、重试次数；失败页自动重试一次，网络错误重试会重新抓取 `/s/` 页面换取新的 H@H 节点。
- **图片编号与命名**：设置页「为图片编号添加分隔符」一行同时控制编号开关（复选框）与分隔符输入框；勾选即为图片编号，填写分隔符即使用该分隔符，留空则直接拼接编号（如 `00101.jpg`）；当前画廊标签不再单独提供编号复选框；文件夹名与 Zip 文件名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{tag}`、`{category}`、`{uploader}` 模板（设置页在文件夹名 / 文件名下方共享列出一次模板变量说明）。
- **流式保存**：支持 File System Access API（`showSaveFilePicker` + 分块写入，Chrome / Edge），≥ 200MB 的大画廊无需在内存中拼出完整 Blob；不支持时自动回退到 Blob 下载（Firefox / Safari），并在大画廊（估算 ≥ 300 MB 或 > 500 页）时提示分批下载。
- **进度与恢复**：任务区显示进度、速度、已下载大小、成功/失败/待处理计数与逐页列表（> 60 页窗口化）；支持暂停 / 继续、取消下载（自动保存已下载图片）、强制保存已下载图片、失败重试与强制中止单张图片。
- **设置裁剪**：只保留 13 个必要设置（并发、超时、低速中止、重试次数、编号与分隔符、文件夹/文件名、压缩级别、流式保存、主题、语言）；自动重试、取消自动保存、校验和、文件名可编辑、静音音频、额度/消耗/高峰/大型画廊提示均内置。
- **界面语言与主题**：简体中文（默认）/ English；浅色 / 深色 / 跟随系统，Shadow DOM 隔离样式，不污染 E-Hentai 页面。
- **脚本管理器兼容**：Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts；GM API 按异步 `GM.*` → 同步 `GM_*` → `localStorage` 顺序回退，不依赖 `unsafeWindow`。

## 与上游的关系 / 跟进上游

- **上游基线**：[ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader) v1.36.2（`upstream/master`，commit `48ce04f`，2026-05-12；作者 864907600cc，GPL-3.0）。
- **本地改动概览**（详见 [CHANGELOG.md](./CHANGELOG.md)）：
  - 中文本地化与 i18n 双语界面（`src/i18n/`，zh-CN 默认 / en）。
  - Safari Userscripts 兼容层（异步 `GM.*` → 同步 `GM_*` → `localStorage` 回退，移除 `unsafeWindow` 依赖）。
  - `@connect` 从 `*` 收窄为 7 个具体域名；`pass-cookies` 仅对 e-hentai.org / exhentai.org 及其子域名生效。
  - File System Access API 流式保存（Chrome / Edge）+ Blob 回退；移除已废弃的 FileSystem API 与 FileSaver.js。
  - JSZip 3.10.2（npm 依赖，由 esbuild 打包）与 Tampermonkey 序列化请求补丁。
  - 正确性与安全修复（取消/暂停竞态、404 处理、Zip Slip、HTML 转义、JSON 解析保护等）。
  - 模块化重构：`src/core/`、`src/ui/`、`src/i18n/`、`src/vendor/`，esbuild 构建、ESLint、Vitest 与 GitHub Actions CI；图片页解析优先使用 DOMParser 并保留正则回退。
  - v2.0.0 界面重设计：右下角悬浮启动器 / Shadow DOM 悬浮面板（当前画廊 / 本页画廊 / 下载清单 / 设置）、持久化下载清单与顺序队列、列表页（含缩略图视图）注入、分栏图片选择、设置裁剪与模板变量说明；1.36.2.13 的 Pawchive 卡片式界面已退役。
  - v2.0.1 修复：CSS sprite 缩略图解析与渲染（封面 / 分栏视图）、列表页四种视图解析与按钮注入、当前画廊移除重复的文件名 / 文件夹名字段、面板高度统一、分栏缩略图放大到 64×80、成本文案改为「预计成本: [数字]」。
  - v2.0.2 修复：下载清单条目不再重复显示预计成本；持久化 `sizeKB` / `posted` 并统一成本估算（实际大小优先，否则按页数估算；页数未知时隐藏成本）；修复 ISO / 缺失发布时间导致的 GP 误判；列表页解析补充发布时间。
  - v2.0.3 调整：移除下载清单底部「清单保存在本地…」说明（`list.footNote`）；悬浮面板放大到 `min(480px, calc(100% - 32px))` × `min(680px, calc(100% - 32px))`，移动端仍全屏；逐页列表 / 分栏图片列表最大高度分别增至 200px / 360px；设置页「可用模板」只在文件夹名 / 文件名下方共享显示一次；分栏视图移除全选 / 反选 / 取消选择按钮（保留页码范围输入与逐页复选框）。
  - v2.0.4 修复：分栏视图改为固定高度双栏独立滚动（左侧导航 / 右侧详情各自滚动，点击底部条目详情回到顶部，不再滚动整个面板）；下载清单列表视图每个条目新增折叠按钮，内联展开页码范围 / 逐页选择 / 成本 / 输出文件名详情。
  - v2.0.5 新增：面板头部放大 / 还原切换（`min(800px, calc(100% - 32px)) × min(85vh, calc(100% - 32px))`，移动端仍全屏）；分栏导航项显示 32×40 封面缩略图；逐页缩略图可点击打开图片查看器（上一页 / 下一页、`←/→`、`↑/↓`、`Esc`、画廊标题 + 页码，跨画廊翻页）；本页画廊支持内联详情与分栏视图（复用 `renderSplitDetail`，未加入清单的画廊可先选页并在加入时带入）。
  - v2.0.6 修复 / 新增：GP 成本文案改为 `35 图片额度 + 243 GP` / `35 quota + 243 GP` 并补充 tooltip（普通数字成本不变）；详情 / 分栏 / 查看器 / 当前画廊图片列表并行抓取 `?p=N` 分页加载全部缩略图；当前画廊标签下方新增图片列表与查看器入口；当前画廊「为图片编号」复选框并入设置页「为图片编号添加分隔符」一行，空分隔符表示不添加分隔符。
  - v2.0.7 调整：GP 成本文案改用 E-Hentai 官方术语 `Image Limits`（zh-CN / en 均为 `35 Image Limits + 243 GP`），tooltip 说明 `Image Limits` = 图片浏览额度、`GP` = Gallery Points；普通数字成本不变。
  - v2.0.8 调整：当前画廊移除 `额度` / `可用额度` / `总额度` 及停用 / 封禁 / 加载中额度 chips，保留 `预计成本` 与 `高峰时段`；移除对应未使用 i18n 键；本页画廊 / 下载清单摘要的 `总额度 · 可用额度` 保持不变。
  - v2.0.9 调整：移除本页画廊 / 下载清单摘要行的 `总额度 · 可用额度` 后缀，删除 `quotaSummaryText` 及 `quota.summary` / `list.quota` / `box.limit` i18n 键；界面额度显示仅保留 `预计成本` 与 `高峰时段`。
  - v2.0.10 新增：列表页每个画廊的 `+` 旁新增眼睛查看器按钮（`+ | 👁️`，四种列表视图与无限滚动均支持），点击打开面板「本页画廊」并进入查看器第 1 页；查看器头部关闭按钮旁新增加入清单 `+` / `✓` 切换按钮（本页画廊 / 当前画廊 / 下载清单来源均可用）；面板最小化 / 打开状态（`ehd-panel-open`）与放大状态（`ehd-panel-expanded`）通过 `localStorage` 跨页面导航保持。
  - v2.0.11 调整：查看器覆盖层不再自动展开面板（最小化时保持启动器胶囊，已打开时保持打开；`openViewer` 只同步标签与查看器状态）；跨画廊切换显示「下一个画廊：<标题>」/「上一个画廊：<标题>」提示（约 2 秒，显示在查看器上方），边界按钮提示 / 文案改为「下一个画廊」/「上一个画廊」。
  - v2.0.12 调整：Zip 默认生成路径改为 JSZip 直接输出 Blob（`type: 'blob'`）并传给 `downloadBlob`，不再经过 ArrayBuffer + `new Blob([abData])` 二次拷贝；Blob 创建后立即 `clearZip()` 释放 JSZip 条目；File System Access 流式路径保持 `type: 'arraybuffer'`；`pageListCache` 改为最多 40 项的 LRU 缓存；不支持 File System Access 流式保存的浏览器在画廊估算 ≥ 300 MB 或 > 500 页时提示按页码范围分批下载（如 `1-500`、`501-1000`）。
  - v2.0.13 调整：查看器 `←/→` 翻页（首页 / 末页仍跨画廊），`↑/↓` 直接切换到上一个 / 下一个漫画（画廊）；所有跨画廊切换（`↑/↓`、`←/→` 边界、底部按钮、封面点击）统一从第 1 页开始；查看器底部新增缩略图胶片条（当前页 ±20 页窗口、当前页高亮居中、缩略图下方页码、左右上一个 / 下一个漫画封面）；`viewer.hint` 更新为「←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭」。
  - v2.0.14 修复：查看器胶片条在总页数 ≤ 300 时渲染全部页面（80+ 页画廊可完整滚动），超过 300 页时保留当前页 ±20 页窗口并在滚动到左右边缘时按 20 页增量扩展；快速切换画廊时通过请求序号忽略过期页面响应，新画廊先显示加载状态，避免旧 / 混合缩略图；sprite 页面缩略图与封面预加载完成前显示占位层，加载后隐藏。
  - v2.0.15 修复：真实 gt200 多格 sprite 表（如 108 页 / 6 张 4000×300 表）解析时合并容器与子元素的样式声明并优先采用 sprite 元数据，避免整张 sprite 表被当作缩略图；sprite 元数据缺失时胶片条 / 查看器大图 / 当前画廊与分栏缩略图 / 封面统一显示编号占位或空封面，不再渲染共享 sprite 表 `<img>`；分页抓取单页失败自动重试一次，查看器错误状态提供重试按钮，缓存不完整时自动重新请求；查看器页面列表加载完成前禁止切换漫画（`↑/↓`、边界 `←/→`、底部画廊按钮、封面点击均提示「加载中…」，页内翻页与 `Esc` 仍可用）；胶片条 sprite 缩略图改为按需延迟加载（IntersectionObserver 监听胶片条轨道，仅加载当前页附近与可见缩略图，无 IntersectionObserver 时回退到当前页附近小窗口）。
  - v2.0.16 新增：设置页基础分组新增「查看器图片」分段选择（`viewer-image`：雪碧图 / 分辨率图，默认雪碧图，zh-CN / en 双语）；选择分辨率图后查看器按页抓取页面 HTML 解析真实图片地址并加载原图，加载中保留雪碧图占位与加载提示，失败显示原因与重试按钮并保留雪碧图回退；分辨率图使用最多 4 页的 LRU 缓存（Blob URL，淘汰 / 清空时释放），切换画廊 / 关闭查看器 / 切换模式时清空缓存；胶片条保持雪碧图缩略图。
  - v2.0.17 新增：面板标签栏下方新增紧凑账号状态条（图片配额 cur/total + 可用、IP 状态 正常 / 受限 / 账号被暂停 / 加载中、缓存更新时间、刷新按钮）；解析 `home.php` 的 IP 封禁剩余时间（如「受限 · 剩余 59 分钟」）；状态条默认展开 5 秒后自动收起，标签栏右侧状态按钮可重新展开；悬停或聚焦状态条时暂停倒计时，离开后重新计时；每次展开 / 重新打开面板 / 点击刷新按钮都会强制刷新当前配额与 IP 状态。
  - v2.0.18 修复 / 调整：适配新版 `home.php`（账号制数字配额 / IP 制无数字 + `No restrictions` 或受限 1280x 文本），保存并展示 `mode` 与 `restricted`，成功解析即保存时间戳不再显示「未更新」；状态条自动收起改为鼠标移出整个面板容器后才开始 5 秒倒计时（面板内任意位置悬停均暂停）；账号状态按钮改用用户图标 👤。
  - v2.0.19 修复 / 新增：进度更新改为稳定外壳 + DOM diff 局部更新，不再整块重建面板（标签栏 / 输入框 / 焦点 / 选区 / 滚动 / 悬停 / 查看器 / 状态条计时器保持稳定）；查看器舞台固定尺寸并限制原图最大宽高，原图始终完整显示在胶片条上方；下载清单已完成项稳定排到等待 / 下载 / 暂停 / 失败项之后（列表与分栏一致）；下载清单新增可折叠日志区（时间戳、级别配色、自动滚到最新、清空、200 条环形缓冲）；活动下载项显示逐页进度条（正常绿色 / 重连黄色 / 失败红色 + 红色感叹号）。
- **如何跟进上游**：本地仓库已配置 `upstream` remote（仅本地配置，不推送）：

  ```bash
  git fetch upstream
  git log --oneline -10 upstream/master
  git diff HEAD upstream/master -- e-hentai-downloader.user.js
  ```

  上游是单文件 `e-hentai-downloader.user.js`（由上游 `src/` 构建），本地是 `src/` 模块化源码 + 构建产物，且两边 Git 历史互不相关。跟进时建议：

  1. 先阅读上游 diff，把逻辑修复移植到对应的 `src/` 模块（不要直接覆盖 `src/main.js` 或手改产物）。
  2. 上游修 bug 时优先 `git cherry-pick <commit>`；如需整体合并，使用 `git merge --allow-unrelated-histories upstream/master`，并预期在 `src/main.js`、README、元数据处产生冲突。
  3. 冲突主要集中在 i18n 文案、UI 结构、元数据与 `src/main.js` 的编排代码；保留 `src/i18n/` 的 key、`src/meta.js` 的项目信息与 GPL-3.0 署名，新增界面文案同时补 zh-CN / en。
  4. 运行 `npm run check`，确认测试、lint、构建与元数据校验全部通过后提交。

  建议每季度或上游发布新版本时跟进一次。

## 界面与主题

- **悬浮组件**：右下角 40px 启动器胶囊（`EH 下载器` + 状态 meta）与 480px 悬浮面板（`right:16px; bottom:16px; width:min(480px, calc(100% - 32px))`；高度固定 `height:min(680px, calc(100% - 32px))`，≤ 520px 时 `calc(100% - 16px)`）；面板头部 48px（品牌标 + 标题 + `v2.0.19` + 放大 / 还原按钮 + `−`）、分段标签栏、可滚动内容区与固定页脚（设置页脚 / 下载清单控制栏）；放大状态 `.ehD-panel--expanded` 为 `width:min(800px, calc(100% - 32px))` × `height:min(85vh, calc(100% - 32px))`，移动端仍全屏。组件挂载在 `#ehd-root` 的 Shadow DOM 中，样式完全隔离；列表页注入的「＋」/ 眼睛查看器 /「添加本页全部」在 light DOM 中通过 `.ehD-page-scope` 作用域隔离（样式位于 `src/ui/listing-style.css`）。
- **下载清单固定控制栏**：下载清单的「清除已完成 / 清空清单」位于面板底部固定 footer（不随列表滚动，不再显示底部说明文字）；重渲染时保留面板与逐页列表的滚动位置，点击清单操作不会让长清单跳回顶部。
- **浅色 / 深色主题**：`theme` 设置支持 `auto`（跟随系统 `prefers-color-scheme`）、`light`、`dark`；`html[data-ehd-theme]` 控制列表页注入控件，Shadow host 的 `data-theme` 控制面板。
- **动效**：面板进入 200ms / 退出 160ms、启动器 180ms、Toast 220ms（`@starting-style` + `.is-leaving`）、按钮按压 `scale(0.97)`；悬停位移仅在 `@media (hover: hover) and (pointer: fine)` 下生效；`prefers-reduced-motion` 下仅保留透明度过渡。
- **无障碍**：`role="dialog"` / `role="tablist"` / `role="tabpanel"` / `role="progressbar"` / `role="status"`；`Esc` 最小化、`←/→` 切换标签、`:focus-visible` 2px 描边、重渲染后恢复焦点。

## 中文本地化说明

本仓库基于上游 v1.36.2，除中文本地化外还包含后续的兼容性、正确性与工程化改动（详见 [CHANGELOG.md](./CHANGELOG.md) 与「与上游的关系 / 跟进上游」）。中文本地化部分包括：

- 中文界面文案（现由 `src/i18n/` 的 zh-CN / en 语言表提供，默认 zh-CN，可在设置面板切换）。
- 脚本元数据、反馈链接与项目信息改为本仓库；保留原作者署名与 GPL-3.0 许可。

## 开发

需要 Node.js（CI 使用 Node 24）。

```bash
npm install
npm run build   # 由 esbuild 生成 e-hentai-ultimate-downloader.user.js
npm test        # Vitest（jsdom）
npm run lint    # ESLint
npm run check   # lint + test + build + 元数据校验 + 产物一致性检查
```

- 构建产物 `e-hentai-ultimate-downloader.user.js` 由 `esbuild.config.mjs` 从 `src/main.js` 打包生成，元数据块来自 `src/meta.js`，JSZip 3.10.2 从 npm 依赖打包；**不要手改产物**，修改源码后运行 `npm run build` 并提交产物。
- `npm run check` 会运行 `scripts/check-userscript.mjs` 校验元数据（`@version` 与 `package.json` 一致、`@connect` 7 条且不含 `*`、`@compatible safari`、GPL 署名与许可头等），并检查构建产物与源码一致。

### 项目结构

```text
src/
  meta.js              用户脚本元数据块（esbuild banner）
  main.js              入口、页面判定、引擎接线与队列运行器编排
  core/
    parse/             图片页、图片 URL、页码范围、响应、MPV、额度、消耗、列表页解析
    download/          调度器、图片抓取处理器、下载助手
    net/               GM 请求封装、页面抓取（xhr / gm）与并发池
    zip/               Zip 构建与保存（Blob / File System Access）
    fs/                File System Access API 封装
    download-list.js   持久化下载清单 store 与页面选择辅助
    queue-runner.js    顺序队列运行器
    gallery-context.js 画廊无关上下文加载（live DOM / 跨域抓取）
    settings.js / constants.js / state.js / gallery-meta.js / filename.js / ...
  ui/
    widget.js          Shadow DOM host、面板/启动器、标签、Toast、滚动与焦点恢复
    panel-current.js / panel-listing.js / panel-list.js / panel-settings.js
    listing-buttons.js 列表页 light DOM 注入（四种视图）
    thumb.js           CSS sprite 缩略图与封面渲染
    icons.js / format.js / progress-table.js / styles.css / listing-style.css
  i18n/                zh-CN / en 语言表
  vendor/              Tampermonkey 序列化请求补丁
tests/                 Vitest（jsdom）单元测试与冒烟测试
scripts/               check-userscript.mjs 元数据校验
```


## 致谢

- 原作者 [864907600cc](https://github.com/ccloli)，上游项目：[ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)。
- 脚本内置 [JSZip](https://github.com/Stuk/jszip) v3.10.2（通过 esbuild 打包）；文件保存使用原生 `downloadBlob` 与 File System Access API。
- 下载面板部分参考了 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)。

## 许可证

本项目沿用上游的 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。

由于本脚本是 GPL-3.0 作品的衍生版本，分发或修改时请继续保留 GPL-3.0 许可与原作者署名。
