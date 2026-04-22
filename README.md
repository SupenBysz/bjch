# kt4-desktop-client

## 项目概述

`kt4-desktop-client` 是 `KT4` 的桌面客户端主线仓，当前以 `kt4-desktop` 的成熟宿主代码作为迁移基线，在 `Electron + React + TypeScript` 桌面宿主上逐步把客户端接入从 `kt4-*` 服务切到 `kt4-*` 服务。

当前仓已经 checkout 到 `nkt` 工作空间，后续应在本仓继续推进，不再以 `nkt` 里旧的实验性 `kt4-desktop-client` 脚手架作为主线。

## 核心职责

- 提供 `KT4` 桌面客户端的 Electron 主宿主、preload bridge 和 React renderer 壳。
- 承接 `KT4` 的客户端认证、资源资格、私有化数据面和运行时控制第一刀接入。
- 继续承载 BrowserView / webview、plugin host、module host、本地持久化、translation、private-mode 等桌面宿主能力。
- 作为未来 `KT4` 平台运行时和业务插件的客户端执行载体。

## 核心功能特性

- macOS 优先的桌面宿主与 React 工作台。
- 已有成熟的多平台运行时骨架与 WhatsApp / Telegram / LINE pilot 能力基线。
- 已冻结 `KT4` 第一刀接入目标：
  - `kt4-auth-service`
  - `kt4-org-service`
  - `kt4-resource-service`
  - `kt4-private-service`
  - `kt4-runtime-control-service`
- 当前仓身份和内部工作区包名都已收口到 `kt4-desktop-client / @kt4/*`。
- 历史 `kt4-desktop / KT4_*` 运行时兼容标识仍处于受控清理阶段。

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

当前正式多开策略仍未冻结。第一刀只验证 `KT4` 登录、恢复、资源、私有化和 forced logout 主链路，不在本轮定义正式多实例发布策略。

## 边界与非职责

- 不继续把 `kt4-*` 服务作为正式客户端运行依赖。
- 不把私有化数据面塞进 `kt4-admin-service` 或 `kt4-runtime-control-service`。
- 不承担后台宿主或后台业务插件职责。
- 本轮不迁移 `plugin-registry / plugin-control / contact-profile / asset / bus` 到 `KT4` 第一刀。
- 本轮不直接执行远程 `kt4-desktop-client` 覆盖推送。

## 当前开发状态

- 当前阶段：`first-slice accepted + remote replacement completed`
- 当前结论：
  - 本仓第一刀已经把客户端接入切到：
    - `kt4-auth-service`
    - `kt4-org-service`
    - `kt4-resource-service`
    - `kt4-private-service`
    - `kt4-runtime-control-service`
  - `kt4/kt4-desktop-client` 远程 `main` 已完成受控替换，备份分支和标签已保留。
  - 当前第二刀已收口两条 lane：
    - `R8-S1 private-mode hardening` 已完成实现与验收
    - `R8-S2 plugin resolve / debug control` 已完成 KT4 第一批服务端与桌面端接入
    - `contact-profile / asset` 仍受 KT4 服务缺口阻断

## 目录结构

```text
apps/        Electron main / preload / renderer
packages/    communication / contracts / host-core / module host / private-mode 等共享包
plugins/     平台 pilot 插件与 manifest 示例
docs/        迁移方案、开发计划、本地开发与历史阶段文档
scripts/     本地调试与构建脚本
```

## 本地开发

1. 默认后端入口必须通过本地 `.env.local` 或环境变量显式提供 `KT4_BACKEND_BASE_URL`。
2. 安装依赖：`npm install`
3. 运行校验：`npm run verify:desktop-shell`
4. 启动桌面壳：`npm run start:desktop-shell`

如果需要本地联调某个服务，只使用显式 `KT4_*_SERVICE_URL` 覆盖对应服务；不要把 `localhost` 当成客户端业务默认入口。

更多说明见：

- [docs/local-development.md](docs/local-development.md)
- [docs/development-plan.md](docs/development-plan.md)
- [docs/device-runtime-env-init.md](docs/device-runtime-env-init.md)
