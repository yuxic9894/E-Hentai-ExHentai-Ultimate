# E-Hentai Ultimate Downloader

E-Hentai / ExHentai 画廊打包下载油猴脚本（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）。

- **版本：** 1.36.2.10（基于上游 1.36.2）
- **脚本文件：** `e-hentai-ultimate-downloader.user.js`
- **基于：** [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader) v1.36.2（作者 [864907600cc](https://github.com/ccloli)，GPL-3.0）
- **本仓库：** 中文本地化版本，项目信息与发布地址改为 yuxic9894

## 简介

在 E-Hentai / ExHentai 画廊页面（`e-hentai.org/g/...`、`exhentai.org/g/...` 等）注入下载面板，把画廊图片并发下载并打包为 Zip（或 CBZ）保存到本地。本仓库基于上游 v1.36.2 做了中文本地化，并更新了脚本元数据与项目信息；下载逻辑与上游保持一致。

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
- **页码范围**：支持 `-10`、`14-20`、`!8`、`30-40/2`、`70-` 等范围与排除语法。
- **图片编号与命名**：可选为图片编号；文件夹名与 Zip 文件名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{tag}`、`{category}`、`{uploader}` 等模板。
- **画廊信息**：可将标题、元数据、标签、上传者评论、页面链接保存为 `info.txt` 或 Zip 注释。
- **额度与消耗提示**：显示图片浏览额度，预估下载消耗，并在高峰时段、旧画廊、额度不足或存在种子时给出提示。
- **高级选项**：压缩级别、流式保存（File System Access API，Chrome / Edge）、强制缩放图、校验和校验、手动附带 Cookie、强制视为已登录、下载域名切换、后台静音音频防冻结、Tampermonkey 序列化请求修补等。
- **进度与恢复**：显示下载进度与速度，支持暂停 / 继续、取消时自动保存已下载图片、强制保存已下载图片。
- **界面语言**：支持简体中文（默认）与 English，可在设置面板中切换并即时生效。

## 中文本地化说明

本仓库基于上游 v1.36.2，除中文本地化外还包含后续的兼容性、正确性与工程化改动（详见 [CHANGELOG.md](./CHANGELOG.md)）。中文本地化部分包括：

- 中文界面文案（约 230 行改动）。
- 设置面板尺寸由 600×380 调整为 720×420。
- 状态列宽度由 130px 调整为 160px。
- 脚本元数据、反馈链接与打包说明中的项目信息改为本仓库；保留原作者署名与 GPL-3.0 许可。

## 致谢

- 原作者 [864907600cc](https://github.com/ccloli)，上游项目：[ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)。
- 脚本内置 [JSZip](https://github.com/Stuk/jszip) v3.10.1（通过 esbuild 打包）；文件保存使用原生 `downloadBlob` 与 File System Access API。
- 下载面板部分参考了 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)。

## 许可证

本项目沿用上游的 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。

由于本脚本是 GPL-3.0 作品的衍生版本，分发或修改时请继续保留 GPL-3.0 许可与原作者署名。
