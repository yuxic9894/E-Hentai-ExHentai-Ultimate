# E-Hentai Ultimate Downloader

E-Hentai / ExHentai 画廊打包下载油猴脚本（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）。

- **版本：** 1.36.2.14（基于上游 1.36.2）
- **脚本文件：** `e-hentai-ultimate-downloader.user.js`
- **基于：** [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader) v1.36.2（作者 [864907600cc](https://github.com/ccloli)，GPL-3.0）
- **本仓库：** 中文本地化与持续维护版本，项目信息与发布地址改为 yuxic9894

## 简介

在 E-Hentai / ExHentai 画廊页面（`e-hentai.org/g/...`、`exhentai.org/g/...` 等）注入下载面板，把画廊图片并发下载并打包为 Zip（或 CBZ）保存到本地。本仓库基于上游 v1.36.2，保留原有下载流程与 GPL-3.0 署名，并在此基础上做了中文本地化 / 双语界面、Safari Userscripts 兼容、流式保存、安全修复与模块化重构；下载核心与界面均有后续改动，详见 [CHANGELOG.md](./CHANGELOG.md)。

## 安装

1. 安装以下任一用户脚本管理器：
   - [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge / Firefox / Safari）
   - [Violentmonkey](https://violentmonkey.github.io/)（Chrome / Edge / Firefox）
   - GreaseMonkey（Firefox）
   - [Safari Userscripts](https://github.com/quoid/userscripts)（Safari，需 macOS / iOS 上的 Userscripts 扩展）
2. 打开脚本安装地址，按扩展提示确认安装：

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. 打开任意 E-Hentai / ExHentai 画廊页面，页面中会出现「E-Hentai 下载器」面板。

也可以把本仓库的 `e-hentai-ultimate-downloader.user.js` 拖入扩展管理页面，或在扩展的「实用工具 → 导入文件」中导入。

### Safari Userscripts 说明

- 脚本通过特性检测兼容 Safari Userscripts 提供的异步 `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info`，不依赖 `unsafeWindow` 或同步 `GM_getValue` / `GM_setValue`。
- Safari Userscripts 需要在扩展设置中允许脚本访问以下域名（首次运行或下载时按提示授权）：`e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` 以及 Tor onion 站点。
- 脚本的 `@connect` 已从 `*` 收窄到上述具体域名，不再请求任意域名的跨域权限；如无法加载图片或额度信息，请检查扩展的域名访问权限。

## 功能

- **打包下载**：在画廊页一键下载全部图片并打包为 Zip；支持保存为 CBZ。
- **并发与重试**：可设置同时下载的图片数量、超时时间、低速中止、重试次数与请求间隔。
- **并行抓页**：先抓取第 1 页解析总页数，再以默认 3 并发抓取其余页面列表，缩短大画廊的准备时间。
- **页码范围**：支持 `-10`、`14-20`、`!8`、`30-40/2`、`70-` 等范围与排除语法。
- **图片编号与命名**：可选为图片编号；文件夹名与 Zip 文件名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{tag}`、`{category}`、`{uploader}` 等模板。
- **画廊信息**：可将标题、元数据、标签、上传者评论、页面链接保存为 `info.txt` 或 Zip 注释。
- **额度与消耗提示**：显示图片浏览额度，预估下载消耗，并在高峰时段、旧画廊、额度不足或存在种子时给出提示。
- **流式保存**：支持 File System Access API（`showSaveFilePicker` + 分块写入，Chrome / Edge），大画廊无需在内存中拼出完整 Blob；不支持时自动回退到 Blob 下载（Firefox / Safari）。
- **高级选项**：压缩级别、强制缩放图、校验和校验、手动附带 Cookie（仅限 e-hentai.org / exhentai.org 及其子域名）、强制视为已登录、下载域名切换、后台静音音频防冻结、Tampermonkey 序列化请求修补等。
- **进度与恢复**：显示下载进度与速度，支持暂停 / 继续、取消下载（可按设置自动保存已下载图片）、强制保存已下载图片、失败重试与强制中止单张图片。
- **界面语言**：支持简体中文（默认）与 English，可在设置面板中切换并即时生效。
- **界面外观**：沿用 Pawchive Ultimate Downloader 的设计语言（浅色 / 深色主题，默认跟随系统，可在设置中切换）；下载框、进度对话框、状态栏、设置面板与提示 Toast 均采用卡片 / 细边框 / 轻阴影 / accent 主按钮的 Pawchive 风格，样式限定在 `.ehD-*` 作用域内，不污染 E-Hentai 页面。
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
  - 界面重设计：沿用 Pawchive Ultimate Downloader 的设计语言（设计 token、浅色 / 深色主题、`theme` 设置、卡片式下载框 / 进度对话框 / 设置面板 / 状态栏 / Toast），保持原有功能与 DOM 钩子不变。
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

- **设计语言**：沿用 Pawchive Ultimate Downloader 的视觉体系——13px 基准字号、`--font-sans` / `--font-mono` 字体栈、圆角 6–14px、细边框 + 轻阴影、accent 蓝主按钮、次要按钮浅灰、危险操作红色 ghost、胶囊 chip 与 task-row / setting-row 布局。
- **浅色 / 深色主题**：默认浅色；`theme` 设置支持 `auto`（跟随系统 `prefers-color-scheme`）、`light`、`dark`，保存后立即写入 `document.documentElement` 的 `data-ehd-theme` 属性并生效。
- **组件**：画廊页内联下载框（卡片 + brand-mark + 额度 / 消耗 chips + 主按钮 + 编号 / 页码范围 / 设置控件）、右下角进度对话框（标题栏 + task-row 进度行 + 粘性操作区）、状态栏、设置面板（基础 / 高级 segmented tab + setting-row + helper 说明 + 保存 / 取消 / 关闭）、强制保存提示与关闭提示 Toast。
- **作用域隔离**：所有样式均以 `.ehD-*` 为根作用域并做必要 reset，不修改 E-Hentai 页面自身样式；主题 token 定义在 `.ehD-box`、`.ehD-dialog`、`.ehD-status`、`.ehD-setting`、`.ehD-close-tips`、`.ehD-force-download-tips` 上。

## 中文本地化说明

本仓库基于上游 v1.36.2，除中文本地化外还包含后续的兼容性、正确性与工程化改动（详见 [CHANGELOG.md](./CHANGELOG.md) 与「与上游的关系 / 跟进上游」）。中文本地化部分包括：

- 中文界面文案（现由 `src/i18n/` 的 zh-CN / en 语言表提供，默认 zh-CN，可在设置面板切换）。
- 设置面板尺寸由 600×380 调整为 720×420。
- 状态列宽度由 130px 调整为 160px。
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
  main.js              入口与下载流程编排
  core/
    parse/             图片页、图片 URL、页码范围、响应、MPV、额度、消耗等解析
    download/          调度器、图片抓取处理器、下载助手
    net/               GM 请求封装、页面抓取与并发池
    zip/               Zip 构建与保存（Blob / File System Access）
    fs/                File System Access API 封装
    state.js           下载状态与重置
    settings.js        设置读取/保存/迁移/应用
    gallery-meta.js    画廊元数据与缓存
    security.js        Cookie 域限制等安全辅助
    ...                常量、正则、文件名、校验和、时间、HTML 实体等
  ui/                  设置面板、进度表、对话框、可见性、rAF、styles.css（Pawchive 风格 token 与组件样式）
  i18n/                语言表（zh-CN.js、en.js、index.js）
  vendor/              Tampermonkey 序列化请求补丁
tests/                 Vitest 测试与 fixtures
scripts/               check-userscript.mjs（元数据/产物校验）
e-hentai-ultimate-downloader.user.js   构建产物（勿手改）
```

## 致谢

- 原作者 [864907600cc](https://github.com/ccloli)，上游项目：[ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)。
- 脚本内置 [JSZip](https://github.com/Stuk/jszip) v3.10.2（通过 esbuild 打包）；文件保存使用原生 `downloadBlob` 与 File System Access API。
- 下载面板部分参考了 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)。

## 许可证

本项目沿用上游的 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。

由于本脚本是 GPL-3.0 作品的衍生版本，分发或修改时请继续保留 GPL-3.0 许可与原作者署名。
