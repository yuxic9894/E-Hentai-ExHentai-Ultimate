# Changelog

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
