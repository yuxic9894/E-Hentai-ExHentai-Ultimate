# E-Hentai / ExHentai Ultimate

**简体中文** | [English](./README.en.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md)

面向 E-Hentai 与 ExHentai 的一站式增强套件，集漫画阅读器、图片管理与高级下载管理于一体。

- **版本：** 2.0.83
- **脚本文件：** [e-hentai-exhentai-ultimate.user.js](./e-hentai-exhentai-ultimate.user.js)
- **仓库：** [yuxic9894/e-hentai-exhentai-ultimate](https://github.com/yuxic9894/e-hentai-exhentai-ultimate)
- **SleazyFork：** [E-Hentai / ExHentai Ultimate](https://sleazyfork.org/zh-CN/scripts/613964-e-hentai-exhentai-ultimate)

## 简介

E-Hentai / ExHentai 原生浏览是逐页进行的：读图要逐张打开图片页，管理一个大型画廊或一批画廊则要在多个标签页和工具之间来回切换；而传统下载脚本通常只解决最后一步——把图片下载下来。

E-Hentai / ExHentai Ultimate 是一个完整的浏览器端增强套件，在画廊页、首页与列表页注入现代化的悬浮面板。它在同一个界面里集成三大模块：**漫画阅读器**，直接在画廊页阅读而无需逐张打开原图；**图片浏览与管理**，用于浏览画廊与页面、选择要下载的内容；**智能下载管理**，支持单画廊与多画廊批量下载、持久化队列与流式 Zip 输出。

与单纯的下载脚本不同，三个模块共用同一份画廊清单、页码选择与设置：你可以先在列表页浏览、在阅读器里预览页面、调整页码范围，再把单个画廊或整页画廊加入队列，并在同一个面板里查看下载进度。

## 核心功能

### 漫画阅读器

在画廊页、列表页和下载清单里直接打开阅读器，无需逐张打开原图页面。

- **页面内浏览浮层**：非阻断浮层 (上下留 16px、宽 90vw、透明背景，不拦截页面点击；`Esc` 或点击浮层外空白关闭)，可从当前画廊、列表详情或下载清单详情中的页面缩略图，以及列表页眼睛按钮打开。
- **翻页导航**：`←` / `→` 键、两侧与底部按钮、页码指示，以及底部胶片条点击跳转。
- **图片缩放**：鼠标滚轮以指针位置为中心缩放 (单页模式下直接滚轮；连续模式下按住 Ctrl / ⌘ 滚动滚轮)，最大放大到原图分辨率与 250% 中较大者 (1:1 原始像素；比例低于 250% 时仍可放大到 250%，上限 5×)；双指捏合缩放；双击图片在 100% 与 150% 之间切换 (放大到 150% 并居中，或回到 100% 并重置平移)；放大后可拖拽平移，单页模式下翻页时重置为 100%，默认开启，可在「设置 → 浏览」中关闭。
- **连续模式**：默认「单页模式」，可在「设置 → 浏览」切换为「连续模式」：页面纵向连续滚动，仅加载视口附近页面 (复用浏览图片加载器与 40 项 / 100 MB LRU 缓存)，按比例占位保持滚动稳定；页码与胶片条随滚动同步，`←` / `→` 键与胶片条点击跳到上一页 / 下一页。
- **两档图片模式**：默认 1280x 缩放图，可一键在 1280x 缩放图与原图之间切换；原图额度不足时自动回退为 1280x；已加载的缩放图 / 原图使用 40 项 / 100 MB LRU 缓存。
- **预加载**：在缩放图与原图模式下，前后各预加载 1–10 页 (默认 5 页，可在「设置 → 浏览」中调整)。
- **缩略图胶片条**：按需加载页面缩略图 (超大画廊分段加载)，两侧提供上一个 / 下一个画廊封面按钮，当前页保持居中。
- **跨画廊切换**：`↑` / `↓` 键或胶片条封面按钮在「本页画廊」或下载清单的画廊之间切换；位于首页 / 末页时，`←` / `→` 会继续进入相邻画廊；顶部显示画廊位置、「第 n / 总页数 页」、文件名与当前页分辨率 (格式如 `1017 x 1430`)。
- **错误处理**：缩放图 / 原图加载失败时显示原因与重试按钮；浏览界面内可直接把当前画廊加入下载清单。

### 图片浏览与管理

在同一个面板里浏览本页画廊与每个画廊的页面，选择要处理的页面并管理下载清单。

- **当前画廊标签**：显示封面、标题、分类、页数、已选页数与预计成本，提供页码范围输入框与页面缩略图列表 (点击任意页面打开阅读器；大画廊可「显示更多」)。
- **本页画廊标签** (首页、搜索与标签列表页)：列出检测到的每个画廊及其封面、标题、分类、页数与预计成本；可加入单个画廊或「添加本页全部」；展开画廊可查看页面缩略图、复选框、页码范围输入框、预计成本与输出文件名预览；支持分栏模式快速切换。页面上的「＋」、眼睛浏览按钮与「添加本页全部」按钮会注入缩略图 / 扩展 / 紧凑 / 精简四种列表视图。
- **下载清单标签**：持久化队列，逐项显示状态、进度、页数、预计成本与输出预览；展开条目或使用分栏模式可查看页面缩略图、复选框、页码范围输入框与逐页进度；支持单项开始 / 暂停 / 继续 / 重试 / 移除，以及全部开始 / 全部暂停 / 全部继续 / 清除已完成 / 清空清单。
- **页码选择**：逐页复选框与页码范围语法 (`-10`、`14-20`、`!8`、`30-40/2`、`70-`，按书写顺序生效并支持排除)；选择按画廊分别保存，预计成本随所选页面变化。
- **预计成本与提示**：显示 Image Limits / GP 预估，以及高峰时段、旧画廊、额度不足、大画廊与账号状态提示。
- **账号状态条**：显示图片配额、IP 状态与缓存更新时间，可手动刷新；默认展开，7 秒后自动收起。

### 智能下载管理

单画廊与多画廊批量下载，提供持久化队列、精确页码选择、失败重试与流式 Zip 输出。

- **队列与持久化**：直接开始当前画廊，或从画廊页 / 列表页把画廊加入清单 (最多 200 项，按顺序处理)；清单通过用户脚本存储跨刷新、页面切换与标签页保留。
- **进度与控制**：当前任务面板显示百分比、速度、已下载大小、成功 / 失败 / 待处理计数与逐页列表；清单显示每个条目的状态；启动器显示当前进度、队列数量与失败数量；支持暂停 (等待在途图片完成) 与继续、取消 (已下载页面存在时保存为部分压缩包)、强制保存已下载图片、重试失败页、单页强制中止，以及「设置 → 日志」中的操作记录 (打开图片浏览、加入 / 移除下载清单、清空清单等)。
- **可靠性**：可配置并发数 (默认 5)、超时时间、低速中止与重试次数 (默认 3)；失败页自动重试一轮，可手动「重试失败页」；网络错误会重新获取页面 / 节点；内置 SHA-1 校验和验证，以及额度不足、IP 被封、账号停用等提示。
- **Zip 打包**：页面到达即流式写入 STORE Zip (峰值内存约 1×，无需整包 JSZip 复制)；压缩级别 0–9 (0 表示仅存储，> 0 时按分卷使用 JSZip DEFLATE)；支持 Blob 下载，以及在浏览器支持时使用 File System Access API 流式保存 (Chrome / Edge 支持该 API，Safari 回退为 Blob)；文件名与文件夹名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}` (默认 `{subtitle} `)；可选图片编号与分隔符；默认下载 1280x 缩放图，可在「设置 → 基础」中切换为原图。
- **超大画廊**：估算体积超过单包预算时自动拆分为 `名称.part1.zip`、`名称.part2.zip`… (默认 768 MB；≤2 GB 设备 384 MB，≤4 GB 设备 512 MB，≥8 GB 设备 1024 MB；Safari 不提供设备内存信息，使用默认 768 MB)；每卷保存后立即释放再处理下一卷，跨分卷文件名保持唯一，输出预览会显示分卷范围。
- **图片格式转换**：可将下载的图片转换为 JPEG 或 PNG (默认不转换，可在「设置 → 基础」中调整)；仅支持 JPEG / PNG 两种目标格式，PNG 透明底转 JPEG 时垫白，GIF 取首帧，转换失败则保留原图，已是目标格式的图片保持原样。
- **自动收藏**：下载完成后可自动把画廊加入 E-Hentai 站内收藏夹的指定分类 (默认关闭，在「设置 → 高级」中开启；需已登录且能读取收藏夹分类)。

### 体验与性能

- 现代化 Shadow DOM 面板，支持浅色 / 深色 / 跟随系统主题与四种界面语言 (简体中文 / English / 日本語 / 한국어) 及「自动 (跟随浏览器)」；设置修改后即时自动保存。可拖动面板头部移动，松手自动停靠到最近的角 (左上 / 右上 / 左下 / 右下)；启动器跟随同一角，位置会被记住。
- 图库显示名称：可在「设置 → 浏览」中选择显示默认标题或日文标题 (画廊副标题)。
- 大画廊处理：页面缩略图按页加载并以 2 秒间隔持续加载直到整本漫画的全部缩略图页完成，页面列表分段显示，面板刷新合并渲染。
- 3000 页 × 300 KB 基准测试 (约 900 MB，合成数据)：流式写入把峰值内存控制在约 63 MB (整包 JSZip 方案约 1.8 GB)，并自动拆分为两个分卷。

## 安装

**正式支持环境：Safari / Chrome / Edge + Tampermonkey。**

1. 在 Safari / Chrome / Edge 中安装 [Tampermonkey](https://www.tampermonkey.net/)。
2. 打开 [SleazyFork 脚本页](https://sleazyfork.org/zh-CN/scripts/613964-e-hentai-exhentai-ultimate)，点击页面顶部的安装按钮；也可以直接打开安装地址并按扩展提示确认安装：

   https://update.sleazyfork.org/scripts/613964/E-Hentai%20%20ExHentai%20Ultimate.user.js

3. 打开任意 E-Hentai / ExHentai 页面 (画廊页、首页或列表页)，右下角会出现「EH Ultimate」启动器 / 悬浮面板。

### 更新渠道

- **从 SleazyFork 安装**：后续版本发布在 [SleazyFork 脚本页](https://sleazyfork.org/zh-CN/scripts/613964-e-hentai-exhentai-ultimate)，Tampermonkey 会按脚本页的更新地址自动更新。
- **从源码安装**：源码与开发版本位于 [GitHub 仓库](https://github.com/yuxic9894/e-hentai-exhentai-ultimate)，可从 raw 地址 `https://raw.githubusercontent.com/yuxic9894/e-hentai-exhentai-ultimate/main/e-hentai-exhentai-ultimate.user.js` 安装，或把仓库中的 [e-hentai-exhentai-ultimate.user.js](./e-hentai-exhentai-ultimate.user.js) 拖入 Tampermonkey 管理页面 / 在「实用工具 → 导入文件」中导入；该渠道随 GitHub 仓库更新。
- 两条渠道使用同一 `@namespace` 与脚本名，从另一渠道再次安装时 Tampermonkey 会识别为同一脚本并切换更新源。

### 浏览器说明

- Safari / Chrome / Edge 都需允许 Tampermonkey 访问 `e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` 与 Tor onion 站点 (在 Tampermonkey 设置 / 浏览器扩展设置中授权)；升级后如无法加载请重新授权。
- 在 Chrome / Edge 上，Tampermonkey 5.3+ 需在扩展详情页开启「允许用户脚本 (Allow User Scripts)」(该开关自 Chrome 138+ 提供；旧版 Chrome 可开启开发者模式)。
- 仅使用 Tampermonkey 的 legacy `GM_*` API (`GM_getValue` / `GM_setValue` / `GM_xmlhttpRequest` / `GM_info`，即全部 `@grant`)，不依赖 `unsafeWindow`。
- `@connect` 仅包含上述具体域名，不请求任意域名的跨域权限。
- 旧仓库名或旧脚本名下的已安装版本不会自动更新，请使用上面的安装地址重新安装一次。

## 使用

1. **画廊页**：「当前画廊」标签显示封面、分类、页数、预计成本与页码范围；点击「下载压缩包」直接开始，或「加入清单」稍后处理；点击任意页面缩略图打开阅读器。
2. **首页 / 搜索 / 标签列表页**：每个画廊都有「＋」与眼睛按钮；点击眼睛打开阅读器并在「本页画廊」中定位到对应条目；「添加本页全部」可一次把整页画廊加入清单。
3. **下载清单**：开始、暂停、继续、重试或移除条目；展开条目或切换到分栏模式可勾选页面、输入页码范围、查看预计成本与输出文件名；在「设置」中调整浏览、并发、重试、命名、压缩、主题与界面语言。

## 开发

需要 Node.js (CI 使用 Node 24)。

```bash
npm install
npm run build   # 由 esbuild 生成 e-hentai-exhentai-ultimate.user.js
npm test        # Vitest (jsdom)
npm run lint    # ESLint
npm run check   # lint + test + build + 元数据校验 + 产物一致性检查
```

- 构建产物由 `esbuild.config.mjs` 从 `src/main.js` 打包，元数据来自 `src/meta.js`，JSZip 3.10.2 从 npm 依赖打包；不要手改产物，修改源码后运行 `npm run build` 并提交产物。
- `npm run check` 会运行 `scripts/check-userscript.mjs` 校验元数据与构建产物一致性。

### 项目结构

```text
src/
  meta.js              用户脚本元数据块
  main.js              入口、页面判定与队列编排
  core/                解析、调度、网络、Zip / 流式保存、下载清单、设置、命名等
  ui/                  Shadow DOM 面板、列表页注入、浏览、缩略图与样式
  i18n/                zh-CN / en / ja / ko 语言表
  vendor/              Tampermonkey 请求补丁
tests/                 Vitest (jsdom) 单元测试与冒烟测试
scripts/               check-userscript.mjs 元数据校验
```

## 致谢

- [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)
- [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)
- [JSZip](https://github.com/Stuk/jszip)

## 许可证

本项目采用 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。
