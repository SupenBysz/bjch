# kt4-desktop-client

`kt4-desktop-client` 是 KT4 桌面客户端主线仓，当前产品名为 `宝金出海`，版本为 `4.2.1`。本仓以 Electron、React、TypeScript 和 npm workspaces 承载桌面工作台、社交平台工作区、翻译、客户画像、快捷回复、风控镜像、私有化同步和桌面端发布打包能力。

## 当前实现快照

- 仓库类型：Electron + React + TypeScript 桌面客户端 monorepo。
- 产品名称：`宝金出海`。
- 当前版本：`4.2.1`。
- 主进程入口：`apps/desktop-main/dist/index.js`。
- 工作区：`apps/*`、`packages/*`。
- 版本来源：根目录 `package.json`，构建前通过 `sync:desktop-version` 同步到桌面端应用元数据。

## 核心能力

- Electron 主进程统一管理桌面窗口、BrowserView、工作区保活、主题桥和异常恢复。
- `desktop-preload` 提供受控 IPC bridge，避免 renderer 直接访问主进程能力。
- React renderer 承载登录、主工作台、社交平台工作区、客户画像侧栏、快捷输入和状态栏。
- WhatsApp 与 Telegram 注入脚本支持客户列表标记、译文展示、定制输入框、媒体发送和客户画像联动。
- 翻译链路支持通道选择、本地化通道文案、译文缓存、额度消费后刷新和语言选择展示。
- 快捷回复支持文本、图片和 OGG 语音，支持标签筛选、备注搜索、语音播放/停止和双击发送。
- 会话归档、风控镜像、私有化同步和运行时恢复由客户端本地模块与服务端接口协同完成。
- macOS 和 Windows 打包脚本负责应用名、图标、版本清单、更新包和 MSI 产物边界。

## 依赖与运行环境

- 运行依赖：`@mantine/core@^8.3.18`、`@mantine/hooks@^8.3.18`、`@tabler/icons-react@^3.34.1`。
- 开发依赖：`@electron/packager@^18.4.4`、`@types/node@^24.5.2`、`@types/react@^19.1.13`、`@types/react-dom@^19.1.9`、`@vitejs/plugin-react@^5.0.2`、`electron@^38.1.0`、`react@^19.1.1`、`react-dom@^19.1.1`、`typescript@^5.9.2`、`vite@^7.1.5`。
- 本地开发需要 Node.js、npm、Electron 运行环境和可访问的 KT4 后端入口。
- Windows MSI 正式包必须在 `bjch-win-builder` 构建机生成；macOS 本地可用于开发运行和 macOS 目录包验证。

## 代码结构

```text
apps/desktop-main      Electron 主进程
apps/desktop-preload   preload bridge
apps/desktop-renderer  React renderer
packages/              contracts、host-core、translation、proxy、private-mode 等共享包
plugins/               平台 pilot 插件与 manifest 示例
docs/                  迁移、开发、发布和运行规范
scripts/               本地调试、版本同步、图标、打包和发布脚本
release/               本地产物输出目录
```

## 常用脚本

- `npm run dev:renderer`：启动 renderer 开发服务。
- `npm run start:desktop-shell`：构建并启动本地桌面壳。
- `npm run verify:desktop-shell`：构建共享包、类型检查并执行桌面主进程测试。
- `npm run build:desktop-shell`：构建共享包和桌面三端入口。
- `npm run package:mac:arm64:dir` / `npm run package:mac:x64:dir`：生成 macOS 目录包。
- `npm run package:win:x64:msi` / `npm run package:win:arm64:msi`：生成 Windows MSI；正式发布只能在 Windows 构建机执行。
- `npm run publish:desktop-update:minio`：发布桌面端更新包和版本清单。

## 本地开发

```bash
npm install
npm run verify:desktop-shell
npm run start:desktop-shell
```

本地后端入口必须通过 `.env.local` 或环境变量显式提供，例如 `KT4_BACKEND_BASE_URL`。不要把真实部署域名、token、MinIO 密钥或私有化客户配置提交到源码。

## 打包与发布约束

- Windows MSI 发布包必须在 `bjch-win-builder` 上构建，不能从临时 Linux 打包产物发布给客户。
- Windows MSI 当前采用用户级安装范围，默认安装到 `%LocalAppData%\Programs\BJCH`，避免默认触发 UAC。
- 桌面和开始菜单快捷方式使用品牌名 `宝金出海`。
- x64 与 arm64 MSI 需要使用独立构建输出目录，避免串包或复用旧产物。
- MSI 构建后需要执行安装包解包验证，确认包含版本化应用目录和 `bjch.exe`。
- 图标变更需要在 macOS 上执行 `sync:desktop-icons`，Windows 构建机不承担 macOS 图标生成。
- 在线更新发布只允许从环境变量或未提交的本地配置读取对象存储凭据。

## 边界说明

- 桌面客户端不直接维护组织、账务、权限、风控规则或翻译模型等服务端事实源。
- 客户端不得绕过服务端鉴权和权限控制，不在源码中固化真实环境地址和密钥。
- 侧滑、快捷回复、客户画像和社交平台注入能力由客户端实现，但数据事实仍以后端服务为准。
- 修改依赖、脚本、打包规则、版本号或发布方式时，必须同步更新 README 与 CHANGELOG。
