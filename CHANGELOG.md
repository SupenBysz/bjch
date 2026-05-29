# 更新日志

本文件按版本维护，不再按日期段落记录。桌面客户端版本以根目录 `package.json` 为准。

## v4.3.1

- 更新时间：2026-05-30 07:13:07 +08:00（Asia/Shanghai）。

变更内容：
- 修复 Telegram 快速发送队列翻译结果污染当前译文预览的问题。
- 修复 WhatsApp 队列发送回放时污染用户当前输入框草稿的问题。
- 优化 WhatsApp 队列发送回放保护，避免队列译文状态污染当前译文预览。
- 补充 Telegram 和 WhatsApp 队列发送隔离回归测试。

验证方式：
- `npm run build -w @kt4/desktop-main`
- `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js`
- `npm run build:desktop-shell`

## v4.2.3

- 更新时间：2026-05-26 19:35:34 +08:00（Asia/Shanghai）。

变更内容：
- 补齐客户端缅甸语本地默认语言包，减少离线或服务端语言包未命中时回退英文的问题。
- 完善客户端界面语言从服务端获取、缓存和覆盖本地语言的链路。
- 修复 WhatsApp 客户对话翻译通道和提供商菜单缺少图标的问题，保持与 Telegram 交互一致。
- 发布桌面端 4.2.3 更新包和稳定版更新清单。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs arm64`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs x64`
- `node scripts/package-windows-dir.mjs x64`
- `node scripts/package-windows-msi.mjs x64`
- `node scripts/package-windows-dir.mjs arm64`
- `node scripts/package-windows-msi.mjs arm64`

## v4.2.2

- 更新时间：2026-05-25 22:21:26 +08:00（Asia/Shanghai）。

变更内容：
- 将 Electron 从 38.8.6 升级到 42.2.0，运行底座同步到 Chromium 148。
- 完成 P0 依赖安全修复，`npm audit --audit-level=moderate` 已清零。
- 完成 P1 小版本升级：React、React DOM、Tabler Icons、Node/React 类型定义均升级到当前兼容版本。
- 完成 P2 打包工具链升级，将 `@electron/packager` 升级到 20.0.0。
- 修复 Packager 20 的 ESM 兼容问题，macOS 打包脚本不再依赖未导出的 bin 子路径，Windows 打包脚本改用命名导出。
- 更新客户端版本号到 4.2.2，并同步主进程和 preload 生成版本文件。
- 补齐 macOS x64/arm64 pkg 与 Windows x64/arm64 MSI 构建验证。
- 记录 Electron 42 首次运行二进制下载机制和 Windows 构建机验证结果。

验证方式：
- `npm audit --audit-level=moderate`
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- `npm run start:desktop-shell`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs arm64`
- `node scripts/package-windows-dir.mjs x64`
- `node scripts/package-windows-msi.mjs x64`
- Windows x64 MSI `msiexec /a` 抽取验证
- `node scripts/package-windows-dir.mjs arm64`
- `node scripts/package-windows-msi.mjs arm64`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs x64`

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
