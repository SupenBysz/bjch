# 更新日志

本文件按版本维护，不再按日期段落记录。桌面客户端版本以根目录 `package.json` 为准。

## v4.2.1

- 更新时间：2026-05-25 08:54:49 +08:00（Asia/Shanghai）。

变更内容：
- 优化社交快捷话术图片和语音发送链路，双击图片/语音可直接发送到当前会话。
- 修复快捷话术分类 ID 为空导致的异常。
- 保持当前 Windows MSI 安装范围配置，并补充发布链路验证。

验证方式：
- `npm run type-check -w @kt4/desktop-main`
- `npm run type-check -w @kt4/desktop-preload`
- `npm run type-check -w @kt4/desktop-renderer`
- `npm run build:desktop-shell`

## v4.2.0

- 更新时间：2026-05-25 06:43:35 +08:00（Asia/Shanghai）。

变更内容：
- 发布桌面端 4.2.0 更新包和版本清单。
- 本地化翻译通道文案，支持“不翻译”等通道跟随客户端语言切换。
- 优化启动资源、打包体积和发布包构建流程。
- 快捷回复平台选择改为使用现有支持平台选择器，媒体上传入口正常展示。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`

## v4.1.6

- 更新时间：2026-05-25 03:03:04 +08:00（Asia/Shanghai）。

变更内容：
- 支持文本、图片和 OGG 语音快捷回复。
- 图片和语音支持上传、预览、备注、场景标签筛选和紧凑播放交互。
- 修复快捷话术保存语言类型时 JSON 请求体不合法的问题。
- 优化客户画像侧滑方案，避免悬浮侧滑遮挡聊天信息。

验证方式：
- `npm run verify:desktop-shell`
- `npm run test:desktop-main`

## v4.1.5

- 更新时间：2026-05-21 14:04:11 +08:00（Asia/Shanghai）。

变更内容：
- 优化更新窗口、工作区外框、首页分隔线和状态栏就绪图标。
- 稳定 Telegram 头部高度、话题列表标记和客户画像操作入口。
- 优化联系人列表标签标记性能和客户画像侧边栏表单。

验证方式：
- `npm run verify:desktop-shell`

## v4.1.2

- 更新时间：2026-05-18 02:51:33 +08:00（Asia/Shanghai）。

变更内容：
- 稳定会话译文展示和 Telegram 列表标签布局。
- 恢复单一客户画像工具入口。
- 处理翻译授权过期时的单次提示与恢复逻辑。

验证方式：
- `npm run verify:desktop-shell`
