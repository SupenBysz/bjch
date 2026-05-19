# 技术栈与运行环境

## 基础技术栈

- Runtime：Node.js + Electron。
- Main process：TypeScript，编译后由 Electron 启动。
- Preload：TypeScript，通过 `contextBridge` 和 `ipcRenderer` 暴露受控 API。
- Renderer：React + TypeScript + Vite。
- UI：Mantine，图标主要使用 `@tabler/icons-react`。
- 本地存储：Node 文件系统、Electron app data、`node:sqlite` / SQLite。
- 打包：`@electron/packager`，由仓内脚本封装 macOS / Windows 目录打包。

## 根 package

根 `package.json` 定义：

- `workspaces`: `apps/*`, `packages/*`
- `main`: `apps/desktop-main/dist/index.js`
- 产品名：`宝金出海`
- 版本：`4.0.0`

常用脚本：

```bash
npm run build:packages
npm run build:apps
npm run build:desktop-shell
npm run verify:desktop-shell
npm run start:desktop-shell
npm run package:mac:arm64:dir
npm run package:mac:x64:dir
npm run package:win:x64:dir
npm run package:win:arm64:dir
```

## 运行环境变量

默认入口通过 `.env.defaults` 和运行环境变量控制。常见变量：

```bash
KT4_BACKEND_BASE_URL
KT4_AUTH_SERVICE_URL
KT4_ORG_SERVICE_URL
KT4_RESOURCE_SERVICE_URL
KT4_PRIVATE_SERVICE_URL
KT4_RUNTIME_CONTROL_SERVICE_URL
KT4_PLUGIN_SERVICE_URL
KT4_GATEWAY_BASE_URL
KT4_CONTACT_PROFILE_SERVICE_URL
KT4_ASSET_SERVICE_URL
KT4_RELEASE_CHANNEL
KT4_RUNTIME_MODE
```

原则：

- 不把本地 `.env.local` 提交为源码。
- 不把真实 token、私有化客户配置、裸 IP 固化到仓库。
- 本地联调可以显式覆盖单个 `KT4_*_SERVICE_URL`。
- 普通用户不应依赖 localhost 默认入口。

## 桌面端平台

当前打包脚本覆盖：

- macOS ARM64
- macOS x64
- Windows x64
- Windows ARM64

图标和品牌资源在 `resources/icons`、`assets` 和 renderer assets 中维护。

