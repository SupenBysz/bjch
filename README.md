# kt4-desktop-client

## 项目概述

`kt4-desktop-client` 是桌面客户端主线仓，当前产品名为 `<productName>`，以 `Electron + React + TypeScript` 承载桌面工作台、社交平台 BrowserView、翻译预览、客户档案、风控镜像和私有化同步等客户端运行时能力。

当前实现已经从早期迁移验证进入产品化迭代阶段，README 以本仓 `package.json`、`apps/`、`packages/`、运行时注入脚本和打包脚本为准，不再引用旧实验工作区作为主线来源。

## 核心职责

- 提供 Electron 主进程、preload bridge 和 React renderer 工作台。
- 承接登录、会话恢复、资源资格、个人/机构额度展示和强制下线提示。
- 承接邀请码注册窗口，客户端只提交邀请码、账号、姓名和密码，机构归属由服务端解析。
- 承载 WhatsApp 与 Telegram 社交工作区、客户建档、语言解析、定制输入框和翻译预览。
- 维护本地会话归档、译文复用、风控双通道镜像、私有化同步与运行时恢复。
- 提供 macOS/Windows 桌面端目录打包、图标、应用名和安装包边界控制。

## 核心功能特性

- Electron 主进程统一管理 BrowserView 生命周期、工作区保活、主题桥和异常恢复。
- WhatsApp / Telegram 注入脚本支持客户列表附加信息、顶部胶囊信息、译文展示、AI 重译和定制输入框。
- 翻译链路支持本地 Google 通道、远端网关通道和 AI 上下文通道，并与额度归属、消费后刷新和译文缓存协作。
- 会话归档使用本地 SQLite append-only 事件模型，支持消息、译文、附件处理状态和风险镜像 outbox。
- 风控上报支持可读参与者身份、历史身份补全、消息方向归一和平台侧/私有化侧双通道镜像。
- 应用品牌支持 `<productName>` 应用名、macOS/Windows 图标、登录页品牌与用户偏好语言。

## 依赖关系

### 强依赖服务

- `kt4-auth-service`
- `kt4-org-service`
- `kt4-resource-service`
- `kt4-private-service`
- `kt4-runtime-control-service`

### 协作服务

- `kt4-gateway-service`
- `kt4-plugin-service`
- `kt4-admin-service`
- `kt4-admin-web`

### 基础设施与运行环境

- Electron
- React
- Node.js
- 本地文件系统与本地持久化存储

## 服务停止影响

- `KT4` 桌面客户端主线无法继续交付。
- 客户端无法完成对 `kt4-*` 服务的真实接入迁移。
- 后续桌面端平台运行时、私有化链路和插件执行链无法在 KT4 主线上验证。

## 多开与互斥说明

桌面端支持同一客户端内多社交平台账号工作区并行使用。账号级互斥登录由 `kt4-auth-service` 和 `kt4-runtime-control-service` 承接；社交工作区保活数量、恢复策略和内存占用由客户端运行时配置控制。

## 边界与非职责

- 不承担后台宿主、后台插件或服务端业务规则职责。
- 不直接改写账务、组织、风控规则、翻译模型等服务端事实源。
- 不把真实部署域名、token、私有化客户配置或本地 `.env.local` 固化进源码。
- 不在客户端绕过 `kt4-gateway-service`、`kt4-admin-service` 或各服务的鉴权与权限边界。
- 不通过自动恢复逻辑清理用户登录态、缓存或社交平台会话，除非后续需求明确授权。

## 当前开发状态

- 当前阶段：桌面客户端产品化主线。
- 当前实现重点：
  - 已接入认证、组织、资源/计费、翻译、客户属性、私有化数据面、运行时控制和风控镜像主链路。
  - 已接入客户端邀请码注册，支持邀请码校验、加入目标预览、注册提交和产品化错误提示。
  - 已完成 WhatsApp 与 Telegram 定制输入框、主题跟随、译文展示、客户默认语言和社交会话恢复等体验治理。
  - 已补齐会话归档、风险镜像 outbox、参与者身份补全和平台侧/私有化侧双通道上报。
  - 已支持 macOS Intel/ARM 与 Windows x64 目录或安装包构建，打包脚本负责应用名、图标和无关文件排除。

## 目录结构

```text
apps/        Electron main / preload / renderer
packages/    communication / contracts / host-core / module host / private-mode 等共享包
plugins/     平台 pilot 插件与 manifest 示例
docs/        迁移方案、开发计划、本地开发与历史阶段文档
scripts/     本地调试与构建脚本
```

## 实现对齐快照

> 本节按当前 `package.json` workspaces、`apps/`、`packages/` 和打包脚本维护，用于防止 README 与实现漂移。

- 仓库类型：Electron + React + TypeScript 桌面客户端 monorepo。
- 产品名：`<productName>`，应用版本：`4.0.5`。
- 应用入口：`desktop-main`、`desktop-preload`、`desktop-renderer`。
- 共享包：`automation`、`communication`、`contracts`、`conversation-pipeline`、`debug-agent`、`host-core`、`lead-gen`、`module-host`、`plugin-host`、`private-mode`、`proxy`、`translation`。
- 核心脚本：`test`、`verify:desktop-shell`、`build:desktop-shell`、`start:desktop-shell`、`package:mac:x64:dir`、`package:mac:arm64:dir`、`package:win:x64:dir`、`package:win:arm64:dir`。
- 图标资源：`bjch-macos-default.icns`、`bjch-macos-default.png`、`bjch.ico`。
- 打包边界：macOS/Windows 打包脚本会排除 `release`、`tmp`、`.git` 等无关目录；环境默认值只从受控配置文件进入安装包，不能把本地 `.env.local` 提交为源码。
- 运行边界：桌面端负责 Electron 主进程、preload bridge、React renderer、社交平台 BrowserView、翻译预览、风控镜像、私有化同步和本地会话归档，不承接后台宿主或服务端业务规则。

## 本地开发

1. 默认后端入口必须通过本地 `.env.local` 或环境变量显式提供 `KT4_BACKEND_BASE_URL`。
2. 安装依赖：`npm install`
3. 运行校验：`npm run verify:desktop-shell`
4. 启动桌面壳：`npm run start:desktop-shell`

如果需要本地联调某个服务，只使用显式 `KT4_*_SERVICE_URL` 覆盖对应服务；不要把 `localhost` 当成客户端业务默认入口。

## 更新包发布

桌面端在线更新使用 MinIO/S3 兼容对象存储托管安装包和版本清单。发布脚本只从环境变量或本地 `.env.local` 读取 MinIO 配置，禁止把访问密钥写入源码。

推荐对象目录：

```text
<bucket>/public/desktop-updates/stable/
  desktop-update-manifest.json
  desktop-update-manifest-<version>.json
  <version>/<productName>-<version>-darwin-arm64.pkg
  <version>/<productName>-<version>-darwin-x64.pkg
  <version>/<productName>-<version>-win-x64.msi
```

本地配置示例：

```bash
KT4_DESKTOP_UPDATE_CHANNEL=stable
KT4_DESKTOP_UPDATE_MANIFEST_URL=https://<asset-public-host>/<bucket>/public/desktop-updates/stable/desktop-update-manifest.json
KT4_DESKTOP_UPDATE_RELEASE_NOTES=优化更新体验；修复已知问题
KT4_DESKTOP_UPDATE_S3_ENDPOINT=https://<minio-s3-endpoint>
KT4_DESKTOP_UPDATE_S3_REGION=us-east-1
KT4_DESKTOP_UPDATE_S3_BUCKET=<bucket>
KT4_DESKTOP_UPDATE_S3_PREFIX=public/desktop-updates/stable
KT4_DESKTOP_UPDATE_S3_FORCE_PATH_STYLE=true
KT4_DESKTOP_UPDATE_PUBLIC_BASE_URL=https://<asset-public-host>/<bucket>/public/desktop-updates/stable
KT4_DESKTOP_UPDATE_S3_ACCESS_KEY_ID=<access-key-id>
KT4_DESKTOP_UPDATE_S3_SECRET_ACCESS_KEY=<secret-access-key>
```

打包脚本会把 `KT4_DESKTOP_UPDATE_CHANNEL` 和 `KT4_DESKTOP_UPDATE_MANIFEST_URL` 写入安装包内置 `.env.defaults`，使 pkg/msi 安装后可直接检测版本。正式发布打包建议增加 `KT4_DESKTOP_PACKAGE_RELEASE=1`，此时缺少 `KT4_DESKTOP_UPDATE_MANIFEST_URL` 或更新说明会直接失败，避免产出不可在线升级、缺少版本内容的安装包。真实域名只通过发布环境变量或未提交的本地配置注入，不写入源码。

发布前先 dry-run，确认文件、对象 key、manifest URL、版本号和更新说明。正式发布必须提供 `KT4_DESKTOP_UPDATE_RELEASE_NOTES`，也可以用 `--release-notes-file` 指向多行更新说明文件：

```bash
npm run publish:desktop-update:minio -- --dry-run
```

确认无误后执行发布：

```bash
npm run publish:desktop-update:minio
```

如果只需要补发或修正更新说明，可复用已上传安装包，仅刷新 manifest：

```bash
npm run publish:desktop-update:minio -- --manifest-only --release-notes-file <release-notes-file>
```

脚本会先上传当前版本目录下的 pkg/msi，再上传版本化清单，最后覆盖 `desktop-update-manifest.json`，避免客户端读到未上传完整的安装包。

更多说明见：

- [docs/wiki/Home.md](docs/wiki/Home.md)
- [docs/local-development.md](docs/local-development.md)
- [docs/development-plan.md](docs/development-plan.md)
- [docs/device-runtime-env-init.md](docs/device-runtime-env-init.md)

<!-- KT4_RECENT_ITERATION_START -->
## Recent Iteration Summary

_Last updated: 2026-05-25. Source window: 2026-05-18 to 2026-05-25._

Repository role: KT4 desktop client for social platform workspaces, translation, customer profile side panels, quick replies, and release packaging.

Current baseline: `main`.

Recent commit count: 31.

Recent focus:
- Released desktop versions 4.1.2, 4.1.5, 4.1.6, 4.2.0, and 4.2.1.
- Improved startup assets, release packaging, MSI packaging rules, and update publishing.
- Stabilized Telegram and WhatsApp conversation row decorations and customer profile side panels.
- Added multimedia quick replies with image and OGG voice upload, preview, tag filtering, and media sending.
- Localized translation channel labels and refined platform workspace chrome.

Documentation:
- See `CHANGELOG.md` for the commit-level iteration log.
<!-- KT4_RECENT_ITERATION_END -->
