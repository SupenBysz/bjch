# kt4-desktop-client

## 项目概述

`kt4-desktop-client` 是 `KT4` 的桌面客户端主线仓，当前以 `kt3-desktop` 的成熟宿主代码作为迁移基线，在 `Electron + React + TypeScript` 桌面宿主上逐步把客户端接入从 `kt3-*` 服务切到 `kt4-*` 服务。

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
- 当前仓身份已经切换为 `kt4-desktop-client`，但内部工作区包名仍暂时保留 `@kt3/*`，属于受控过渡态。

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

- 不继续把 `kt3-*` 服务作为正式客户端运行依赖。
- 不把私有化数据面塞进 `kt4-admin-service` 或 `kt4-runtime-control-service`。
- 不承担后台宿主或后台业务插件职责。
- 本轮不迁移 `plugin-registry / plugin-control / contact-profile / asset / bus` 到 `KT4` 第一刀。
- 本轮不直接执行远程 `kt4-desktop-client` 覆盖推送。

## 当前开发状态

- 当前阶段：`workspace checkout + repo rename accepted`
- 当前结论：
  - 本仓已从 `kt3-desktop` 干净 `main` 基线 checkout 到 `nkt` 工作空间，并完成仓级身份重命名。
  - `R6` 第一刀的方案、合同和验收文档已冻结，但代码尚未在这个新的本地主线仓里重新落地。
  - 当前仍是迁移过渡态：
    - 内部 workspace 包名保留 `@kt3/*`
    - 历史文档和部分内部描述仍会逐步清理
    - 远程替换 `kt4/kt4-desktop-client` 仍需走独立 runbook

## 目录结构

```text
apps/        Electron main / preload / renderer
packages/    communication / contracts / host-core / module host / private-mode 等共享包
plugins/     平台 pilot 插件与 manifest 示例
docs/        迁移方案、开发计划、本地开发与历史阶段文档
scripts/     本地调试与构建脚本
```

## 本地开发

1. 复制环境配置并按当前切片补齐 `KT4_*` 基础地址。
2. 安装依赖：`npm install`
3. 运行校验：`npm run verify:desktop-shell`
4. 启动桌面壳：`npm run start:desktop-shell`

更多说明见：

- [docs/local-development.md](docs/local-development.md)
- [docs/development-plan.md](docs/development-plan.md)
