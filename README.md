# E-Hentai Ultimate Downloader

简体中文 | [English](./README.en.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md)

E-Hentai / ExHentai 画廊打包下载油猴脚本（Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts）。

- **版本：** 2.0.39
- **脚本文件：** [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js)
- **仓库：** [yuxic9894/E-Hentai-Ultimate-Downloader](https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader)

## 简介

在 E-Hentai / ExHentai 的画廊页、首页与列表页注入右下角悬浮启动器与面板：把画廊加入下载清单，按顺序下载并打包为 Zip 保存到本地；列表页可直接添加单个画廊或整页画廊。支持四种界面语言、图片查看器、账号状态条、分栏视图与流式保存，详见 [CHANGELOG.md](./CHANGELOG.md)。

## 安装

1. 安装任一用户脚本管理器：
   - [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge / Firefox / Safari）
   - [Violentmonkey](https://violentmonkey.github.io/)（Chrome / Edge / Firefox）
   - GreaseMonkey（Firefox）
   - [Safari Userscripts](https://github.com/quoid/userscripts)（Safari）
2. 打开脚本安装地址并按扩展提示确认安装：

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. 打开任意 E-Hentai / ExHentai 页面（画廊页、首页或列表页），右下角会出现「EH 下载器」启动器 / 悬浮面板。

也可以把仓库中的 [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js) 拖入扩展管理页面，或在扩展的「实用工具 → 导入文件」中导入。

### Safari Userscripts 说明

- 通过特性检测兼容异步 `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info`，不依赖 `unsafeWindow` 或同步 `GM_*`。
- 需在扩展设置中允许访问 `e-hentai.org`、`*.e-hentai.org`、`exhentai.org`、`*.exhentai.org`、`hath.network`、`*.hath.network` 与 Tor onion 站点；升级后如无法加载请重新授权。
- `@connect` 仅包含上述具体域名，不请求任意域名的跨域权限。

## 功能

- **悬浮启动器与面板**：右下角启动器显示下载进度 / 队列 / 失败状态，点击展开面板；四个标签为「当前画廊 / 本页画廊 / 下载清单 / 设置」，第一个标签随页面类型自适应，面板打开 / 最小化与放大状态跨页面保持。
- **持久化下载清单**：跨刷新 / 页面 / 标签页保留（最多 200 项）；支持开始 / 暂停 / 继续 / 重试 / 移除 / 清除已完成 / 清空；状态行显示分类、总页数、筛选页数与预计成本；支持分栏视图与逐项内联详情。
- **页码范围**：支持 `-10`、`14-20`、`!8`、`30-40/2`、`70-` 等范围与逐页排除，选择按清单项持久化，只下载所选页，预计成本按所选页计算。
- **列表页支持**：首页、搜索、标签等列表页的缩略图 / 扩展 / 紧凑 / 精简四种视图均可注入「＋」、眼睛查看器与「添加本页全部」；点击眼睛打开查看器并让「本页画廊」平滑滚动、将正在查看的整条条目居中（首尾条目贴边停靠，不越界）。
- **缩略图与分页预读**：解析 CSS sprite 封面与逐页缩略图并按显示框缩放；大画廊先加载当前分页，再按 2 秒间隔预读下一页，翻页 / 跳转时按需加载。
- **图片查看器**：点击缩略图或列表页眼睛按钮打开全屏查看器；三档模式「缩略图 / 1280x 缩放图 / 原图」，底部胶片条、跨画廊切换（`↑/↓`、胶片条封面）、前后各预加载 1–10 张（默认 5），原图使用 40 项 / 100 MB LRU 缓存。
- **账号状态条**：显示图片配额、IP 状态与缓存更新时间，可手动刷新；默认展开，5 秒后自动收起，可通过标签栏右侧状态按钮重新展开。
- **打包下载**：并发下载全部或所选图片并打包为 Zip；默认按页流式写入 STORE Zip（峰值内存约 1×，无需 JSZip 整包复制），超过单包安全阈值（默认 768 MB，按设备内存调整）时自动拆分为 `名称.part1.zip`、`名称.part2.zip`… 分批保存并逐批释放；支持 Blob 输出与 File System Access 流式保存（压缩级别 > 0 时按批使用 JSZip DEFLATE）。
- **并发与重试**：可设置同时下载数量、超时时间、低速中止与重试次数；失败页自动重试，网络错误会重新获取节点。
- **编号与命名**：可为图片编号并设置分隔符；文件夹与 Zip 文件名支持 `{gid}`、`{token}`、`{title}`、`{subtitle}`、`{category}`、`{uploader}`，默认模板为 `{subtitle} `。
- **进度与恢复**：显示进度、速度、已下载大小、成功 / 失败 / 待处理计数与逐页列表；支持暂停 / 继续、取消并保存已下载图片、失败重试与单张中止。
- **设置与语言**：并发、超时、重试、编号、命名、压缩级别、流式保存、主题、语言、查看器与下载图片等设置修改后即时自动保存；界面语言支持「自动（跟随浏览器）/ 简体中文 / English / 日本語 / 한국어」。
- **主题与兼容性**：浅色 / 深色 / 跟随系统主题，Shadow DOM 隔离样式；兼容 Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts。

## 开发

需要 Node.js（CI 使用 Node 24）。

```bash
npm install
npm run build   # 由 esbuild 生成 e-hentai-ultimate-downloader.user.js
npm test        # Vitest（jsdom）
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
  ui/                  Shadow DOM 面板、列表页注入、查看器、缩略图与样式
  i18n/                zh-CN / en / ja / ko 语言表
  vendor/              Tampermonkey 请求补丁
tests/                 Vitest（jsdom）单元测试与冒烟测试
scripts/               check-userscript.mjs 元数据校验
```

## 致谢

- 功能参考自 [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader)，原作者 [864907600cc](https://github.com/ccloli)。
- 内置 [JSZip](https://github.com/Stuk/jszip) v3.10.2；文件保存使用原生 Blob 下载与 File System Access API。
- 下载面板部分参考了 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)。

## 许可证

本项目采用 [GPL-3.0](./LICENSE) 许可证，完整条款见 [LICENSE](./LICENSE)。

由于本脚本是 GPL-3.0 作品的衍生版本，分发或修改时请继续保留 GPL-3.0 许可与原作者署名。
