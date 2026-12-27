# Changelog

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
