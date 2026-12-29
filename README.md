# E-Hentai Ultimate Downloader

E-Hentai / ExHentai 画廊打包下载油猴脚本（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）。

- **版本：** 2.0.25
- **脚本文件：** `e-hentai-ultimate-downloader.user.js`
- **仓库：** 中文本地化与持续维护版本，项目信息与发布地址为 yuxic9894

## 简介

在 E-Hentai / ExHentai 全站（画廊页、首页与列表页等）注入右下角悬浮启动器与面板：把画廊加入持久化下载清单，按顺序逐个下载并打包为 Zip 保存到本地；列表页（缩略图 / 扩展 / 紧凑 / 精简四种视图）可直接给每个画廊点「＋」、眼睛查看器或「添加本页全部」。支持中文本地化 / 双语界面、Safari Userscripts 兼容、流式保存、图片查看器、账号状态条与下载清单分栏等完整功能，详见 [CHANGELOG.md](./CHANGELOG.md)。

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
- **持久化下载清单**：任意页面把画廊加入清单，清单跨刷新 / 跨页面 / 跨标签页保留（`ehD-download-list`，最多 200 项）；支持开始 / 暂停 / 继续 / 重试 / 移除 / 清除已完成 / 清空（两步确认）；队列按顺序逐个下载（一次一个画廊，画廊内按 `thread-count` 并发）；写入前若无本地正在下载的条目会按 `updatedAt` 合并存储中的较新状态，避免旧标签页覆盖已清空的清单；`pagehide` / `beforeunload` 会 flush 未完成的写入；条目页数与状态行显示所选页数（如 27 页画廊使用范围 `7-20` 显示 14 页），预计成本内联在状态 pill 之后（`等待中 预计成本: 14 · 14 页 · 等待开始`）。
- **列表页支持（四种视图）**：首页、搜索、标签等列表页的缩略图视图（`div.itg.gld`）、扩展视图（`table.itg.glte`）、紧凑视图（`table.itg.gltc`）与精简视图（`table.itg.gltm`）均可解析：每个画廊注入「＋」与眼睛查看器按钮（视觉 `+ | 👁️`，带细分隔线）、列表上方注入「添加本页全部 (N)」胶囊；点击眼睛按钮打开查看器第 1 页（不自动展开面板：最小化时保持启动器胶囊，已打开时保持打开；面板标签同步切到「本页画廊」以便之后打开时定位），加载该画廊页面并支持跨本页画廊上一页 / 下一页；面板「本页画廊」与页面按钮即时同步；跨域抓取画廊页走 `GM_xmlhttpRequest`（携带登录 cookie）。
- **缩略图（CSS sprite）**：e-hentai 画廊页封面（`#gd1`）与逐页缩略图（`#gdt`）是 CSS sprite 背景 div，脚本解析 sprite URL、偏移与裁剪尺寸，按显示框缩放渲染（封面 cover、分栏页 contain）；当前画廊封面、下载清单条目封面、分栏导航封面（32×40）与分栏视图均正常显示。
- **全部分页缩略图**：画廊页 `#gdt` 只包含当前分页的缩略图（通常 20 页）；详情 / 分栏 / 查看器与当前画廊图片列表会并行抓取 `?p=N` 分页并按页序合并全部缩略图、图片名与 sprite 偏移，不再只显示前 20 页；分页抓取遇到单页失败会自动重试一次，仍失败时显示错误与重试按钮，不会让后续页面永久空白；分页缩略图改为逐页顺序加载，当前页加载完成后等待 2 秒再加载下一页，避免一次加载过快导致裁切异常（`isActive` 可取消，保持合并页序）。
- **下载清单分栏模式**：清单标签可切换分栏视图——左侧队列项（带 32×40 封面缩略图），右侧所选画廊的图片列表（页码、图片名、64×80 缩略图、复选框）；两栏各自独立滚动并填满面板剩余高度，点击左侧底部条目时右侧详情回到顶部、左侧列表保持滚动位置；支持逐张勾选与页码范围输入（应用范围，`2-` / `9-` / `!1` 等开放与排除范围生效，零页范围显示「未选择任何图片」并保留原选择与输入）；选择按清单项持久化并只下载所选页；活动下载项的逐页进度条显示在每张图片下方（正常绿色 / 重连黄色 / 失败红色 + 红色感叹号）；`#gdt` 只含当前页缩略图时，其余页按总页数显示占位行。
- **下载清单逐项展开详情**：列表视图每个条目新增折叠按钮（chevron），展开后在条目下方内联显示页码范围输入 + 应用、逐页复选框 / 缩略图、成本与输出文件名；再次点击收起，保留原有「分栏模式」按钮。
- **本页画廊详情与分栏视图**：列表页的「本页画廊」标签每个画廊条目同样提供折叠按钮，展开后内联显示与下载清单相同的详情（页码范围输入 + 应用、逐页缩略图 / 复选框、成本、输出文件名）；头部提供分栏切换按钮，分栏视图左侧为带封面缩略图的画廊导航，右侧为详情，两栏独立滚动；未加入下载清单的画廊也可先选择页面，应用范围时自动加入下载清单并带入范围选择（已加入则更新该项选择）；列表行直接显示页数与预计成本，无需打开详情；加入清单时自动带入选择并迁移已加载页面缓存。
- **页面图片查看器（Lightbox）**：点击当前画廊图片列表、分栏详情或内联详情中的逐页缩略图，或列表页画廊的眼睛按钮打开全屏查看器，放大显示该页缩略图（sprite 页复用裁剪放大，普通图片页复用同一缩略图 URL，不额外请求网络）；显示当前画廊标题、画廊序号（多画廊时）、页码 `第 n / total 页` 与页面名；头部关闭按钮旁提供加入清单切换按钮（`+` / `✓`，`aria-pressed`，提示「加入清单 / 已加入清单」），适用于本页画廊 / 当前画廊 / 下载清单三种查看器来源，点击添加或移除后保持当前页；支持「上一页 / 下一页」按钮与 `←/→` 翻页（在最后一页继续下一页会跳到当前列表顺序（下载清单或本页画廊）的下一个画廊第 1 页，在第一页继续上一页会跳到上一个画廊第 1 页），`↑/↓` 直接切换到上一个 / 下一个漫画（画廊）第 1 页，所有跨画廊切换始终从第 1 页开始并同步切换详情选中项；查看器底部新增横向缩略图胶片条：中间显示当前漫画页面缩略图（总页数 ≤ 300 时渲染全部页面，80+ 页画廊可完整滚动；超过 300 页时仅渲染当前页 ±20 页窗口，并在滚动到左右边缘时按 20 页增量扩展，2000+ 页画廊保持流畅），加载中显示加载状态，sprite 缩略图预加载完成前显示占位；胶片条 sprite 缩略图按需延迟加载（仅当前页附近与滚动可见的缩略图加载对应 sprite 表，不再一次性请求全部 sprite 表）；页面列表加载完成前禁止切换上一个 / 下一个漫画（`↑/↓`、边界 `←/→`、底部上一个 / 下一个画廊按钮与封面点击均显示「加载中…」提示，页内翻页与 `Esc` 仍可用）；快速切换画廊时按请求序号忽略过期响应，新画廊先显示加载状态，避免旧缩略图混入；当前页高亮并居中，每个缩略图下方显示页码（当前页页码高亮），点击缩略图跳转对应页；胶片条最左 / 最右显示上一个 / 下一个漫画封面（支持 sprite 封面），点击直接切换到对应漫画第 1 页；`Esc` 或点击遮罩 / 关闭按钮关闭；跨画廊切换时在查看器上方显示「下一个画廊：<标题>」/「上一个画廊：<标题>」提示（约 2 秒自动消失），边界按钮的提示 / 文案同步显示「下一个画廊」/「上一个画廊」；查看器底部提示为「←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭」；查看器覆盖层独立于面板打开状态渲染，关闭后回到启动器或原面板；设置页「图片查看器」可选择「缩略图」（默认，复用裁剪缩略图）、「1280x 缩放图」（按页抓取 `/s/` 页面 HTML 解析 `#img` 缩放图地址，基本不消耗图片配额）或「原图」（解析真实原图地址并加载，带加载 / 失败重试状态与 40 项 / 100 MB 的 LRU 缓存，按字节预算淘汰并释放 Blob URL，切换画廊 / 关闭查看器 / 切换模式时清空缓存；原图遇到额度 / GP 不足自动回退 1280x 缩放图并显示「已回退为缩放图」徽标；胶片条始终使用雪碧图缩略图）；1280x 缩放图 / 原图模式下按设置「查看器前后各预加载 N 张图片（1–10，默认 5）」顺序预加载当前页前后各 N 页并写入同一缓存，翻页回看直接命中缓存不重新加载，缩略图模式不预加载，切换模式 / 画廊 / 关闭查看器时取消未完成预加载；查看器标题栏提供三档循环快捷按钮（默认 缩略图，点击依次切换 1280x 缩放图 → 原图 → 缩略图）并立即保存设置，按钮不高亮当前档位；下载流程不受图片查看器设置影响，由设置页「下载图片」单独控制：可选「1280x 缩放图」（使用 `/s/` 页 `#img` 的 1280x 缩放图地址，基本不消耗图片配额）或「原图」（默认，解析真实原图地址）；预计成本随该设置更新（1280x 缩放图按每页最低额度计算，原图按大小 / GP 计算）。
- **账号状态条**：面板标签栏下方新增紧凑状态条（位于标签栏与内容区之间，不遮挡内容），显示「图片配额」「IP 状态」、缓存更新时间与刷新按钮；适配 E-Hentai 2024-08-26 后的 `home.php` 格式：账号制显示 `cur/total（可用 available）` 与「IP 状态 正常」，IP 制显示「按 IP 计算（不显示具体数值）」与「IP 状态 正常 / 受限（1280x）」，并保留「受限（IP 被暂时封禁）」「账号被暂停」「加载中」「未知」状态；IP 被封禁时解析「The ban expires in ...」并显示剩余时间（如「受限 · 剩余 59 分钟」）；状态条默认展开，5 秒后自动收起，标签栏右侧的用户图标状态按钮（带状态色点）可重新展开；鼠标在面板容器内任意位置或焦点位于状态条内时暂停自动收起，移出面板 / 失焦后重新开始 5 秒倒计时；每次展开状态条、重新打开面板或点击刷新按钮都会强制刷新当前配额与 IP 状态；获取失败（网络错误 / 超时 / 空响应 / 解析失败）时显示「获取失败 · 显示缓存（HH:MM）」（无缓存时显示「获取失败」），IP 状态显示「未知」（无缓存时「获取失败」）并改为警告色，不再显示「正常」。
- **当前画廊图片列表**：画廊页「当前画廊」标签下方显示「图片列表」区块（页码、图片名、64×80 缩略图 / sprite 裁剪、占位行、加载 / 失败重试 / 空状态、超过 150 页显示更多），点击缩略图直接打开图片查看器；真实 gt200 多格 sprite 表按每页偏移裁剪，若 sprite 元数据缺失则显示编号占位，绝不把整张共享 sprite 表当作普通图片显示。
- **输出文件名预览**：清单项显示按 `dir-name` / `file-name` 模板（或清单项自定义）计算出的输出路径；当前画廊标签不再重复显示文件名 / 文件夹名输入框（统一在设置中编辑）。
- **额度与预计成本**：界面只显示 `预计成本: [数字]` 与 `高峰时段` chip（不再显示 `额度` / `可用额度` / `总额度` chips；停用 / 封禁仍以警告条提示）；需要 GP 时显示 `预计成本: 35 Image Limits + 243 GP`（zh-CN / en 均使用 E-Hentai 官方术语 `Image Limits` 与 `GP`），tooltip 说明 `Image Limits` 是图片浏览额度、`GP`（Gallery Points）是下载原图所需；普通数字成本保持 `预计成本: 496` 不变；「本页画廊」与「下载清单」摘要行只显示画廊 / 页数统计，不再追加额度信息；每个画廊条目只显示一次预计成本（下载清单顶部显示待下载项合计预计成本）；已知画廊实际大小时按实际大小计算，否则按页数 × 2.5 MB 估算，页数未知时隐藏成本；预计成本跟随实际选择的页码范围 / 排除页（原图按所选页数 / 总页数比例折算大小，1280x 缩放图按所选页数 × 每页最低额度，未选择任何页时隐藏成本）；`sizeKB` 与发布时间随清单持久化，访问 /g/ 后成本保持稳定；发布时间支持站点格式与 ISO 字符串，缺失 / 无效时间按近期画廊处理，避免高峰时段误判 GP。
- **打包下载**：并发下载全部（或所选）图片并打包为 Zip；支持页码范围（`-10`、`14-20`、`!8`、`30-40/2`、`70-` 等）与逐页排除。默认路径由 JSZip 直接生成 Blob 并立即释放 Zip 条目，避免 ArrayBuffer + Blob 二次拷贝，降低 Safari 等浏览器打包大画廊时的峰值内存；页面列表缓存最多保留 40 项（LRU）；不支持 File System Access 流式保存的浏览器在画廊估算大小 ≥ 300 MB 或页数 > 500 时提示按页码范围分批下载（如 `1-500`、`501-1000`）。
- **并发与重试**：可设置同时下载的图片数量、超时时间、低速中止、重试次数；失败页自动重试一次，网络错误重试会重新抓取 `/s/` 页面换取新的 H@H 节点。
- **图片编号与命名**：设置页「为图片编号添加分隔符」一行同时控制编号开关（复选框）与分隔符输入框；勾选即为图片编号，填写分隔符即使用该分隔符，留空则直接拼接编号（如 `00101.jpg`）；当前画廊标签不再单独提供编号复选框；文件夹名与 Zip 文件名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{tag}`、`{category}`、`{uploader}` 模板（设置页在文件夹名 / 文件名下方共享列出一次模板变量说明）。
- **流式保存**：支持 File System Access API（`showSaveFilePicker` + 分块写入，Chrome / Edge），≥ 200MB 的大画廊无需在内存中拼出完整 Blob；不支持时自动回退到 Blob 下载（Firefox / Safari），并在大画廊（估算 ≥ 300 MB 或 > 500 页）时提示分批下载。
- **进度与恢复**：任务区显示进度、速度、已下载大小、成功/失败/待处理计数与逐页列表（> 60 页窗口化）；支持暂停 / 继续、取消下载（自动保存已下载图片）、强制保存已下载图片、失败重试与强制中止单张图片。
- **设置裁剪与自动保存**：只保留必要设置（并发、超时、低速中止、重试次数、编号与分隔符、文件夹/文件名、压缩级别、流式保存、主题、语言、图片查看器与预加载数量、下载图片）；自动重试、取消自动保存、校验和、文件名可编辑、静音音频、额度/消耗/高峰/大型画廊提示均内置。设置改动即时自动保存（分段 / 复选框点击即存，数字 / 文本输入在 change / 失焦 / 回车时保存），不再有保存 / 取消底栏与未保存标记；「反馈」按钮与下载日志位于设置 → 高级；预计成本随「下载图片」设置更新。
- **界面语言与主题**：简体中文（默认）/ English；浅色 / 深色 / 跟随系统，Shadow DOM 隔离样式，不污染 E-Hentai 页面。
- **脚本管理器兼容**：Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts；GM API 按异步 `GM.*` → 同步 `GM_*` → `localStorage` 顺序回退，不依赖 `unsafeWindow`。

## 界面与主题

- **悬浮组件**：右下角 40px 启动器胶囊（`EH 下载器` + 状态 meta）与 480px 悬浮面板（`right:16px; bottom:16px; width:min(480px, calc(100% - 32px))`；高度固定 `height:min(680px, calc(100% - 32px))`，≤ 520px 时 `calc(100% - 16px)`）；面板头部 48px（品牌标 + 标题 + `v2.0.25` + 放大 / 还原按钮 + `−`）、分段标签栏、可滚动内容区与固定页脚（下载清单控制栏）；放大状态 `.ehD-panel--expanded` 为 `width:min(800px, calc(100% - 32px))` × `height:min(85vh, calc(100% - 32px))`，移动端仍全屏。组件挂载在 `#ehd-root` 的 Shadow DOM 中，样式完全隔离；列表页注入的「＋」/ 眼睛查看器 /「添加本页全部」在 light DOM 中通过 `.ehD-page-scope` 作用域隔离（样式位于 `src/ui/listing-style.css`）。
- **下载清单固定控制栏**：下载清单的「清除已完成 / 清空清单」位于面板底部固定 footer（不随列表滚动，不再显示底部说明文字）；重渲染时保留面板与逐页列表的滚动位置，点击清单操作不会让长清单跳回顶部。
- **浅色 / 深色主题**：`theme` 设置支持 `auto`（跟随系统 `prefers-color-scheme`）、`light`、`dark`；`html[data-ehd-theme]` 控制列表页注入控件，Shadow host 的 `data-theme` 控制面板。
- **动效**：面板进入 200ms / 退出 160ms、启动器 180ms、Toast 220ms（`@starting-style` + `.is-leaving`）、按钮按压 `scale(0.97)`；悬停位移仅在 `@media (hover: hover) and (pointer: fine)` 下生效；`prefers-reduced-motion` 下仅保留透明度过渡。
- **无障碍**：`role="dialog"` / `role="tablist"` / `role="tabpanel"` / `role="progressbar"` / `role="status"`；`Esc` 最小化、`←/→` 切换标签、`:focus-visible` 2px 描边、重渲染后恢复焦点。

## 中文本地化说明

本仓库提供完整的中文本地化界面与后续的兼容性、正确性与工程化改动（详见 [CHANGELOG.md](./CHANGELOG.md)）。中文本地化部分包括：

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

- 功能参考自 [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)，原作者 [864907600cc](https://github.com/ccloli)。
- 脚本内置 [JSZip](https://github.com/Stuk/jszip) v3.10.2（通过 esbuild 打包）；文件保存使用原生 `downloadBlob` 与 File System Access API。
- 下载面板部分参考了 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)。

## 许可证

本项目采用 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。

由于本脚本是 GPL-3.0 作品的衍生版本，分发或修改时请继续保留 GPL-3.0 许可与原作者署名。
