# 仓库地图

## 根目录

```text
apps/        Electron main / preload / renderer
packages/    contracts / communication / host-core / plugin-host / module-host / business modules
plugins/     Telegram / WhatsApp / LINE platform plugin examples and contracts
docs/        设计、需求、迭代、验收和专题交接文档
assets/      共享图片资源
resources/   桌面端图标和打包资源
scripts/     本地调试和 macOS / Windows 打包脚本
```

## apps

`apps/desktop-main`

- Electron 主进程入口。
- 负责窗口、BrowserView、IPC、登录态、本地持久化、插件解析、运行时注入、会话归档、私有化同步、服务端通讯。
- 主要入口：`apps/desktop-main/src/index.ts`。

`apps/desktop-preload`

- Electron preload bridge。
- 负责把 renderer 能调用的能力收窄为显式 API。
- 主要入口：`apps/desktop-preload/src/index.ts`。

`apps/desktop-renderer`

- React + Vite 工作台壳。
- 负责登录页、首页、平台端口、团队、设置、快捷话术、公告、支持反馈、网络日志等 UI。
- 主要入口：`apps/desktop-renderer/src/App.tsx`。

## packages

核心基础包：

- `contracts`：共享协议类型。
- `communication`：KT4 服务端 typed client。
- `host-core`：宿主运行时上下文和快照。
- `plugin-host`：插件加载、执行和生命周期。
- `module-host`：业务模块注册和生命周期。

业务能力包：

- `conversation-pipeline`：会话事件流水线和发送门禁入口。
- `translation`：翻译 provider、orchestrator 和计量边界。
- `private-mode`：私有化镜像、风控、通知和发送前策略。
- `proxy`：代理策略模型。
- `automation`：自动化任务和审批边界。
- `lead-gen`：接粉/获客模型。
- `debug-agent`：远程单点调试被控端骨架。

## plugins

当前保留三个平台目录：

- `plugins/telegram`
- `plugins/whatsapp`
- `plugins/line`

每个平台目录通常包含：

- `README.md`
- `contract.md`
- `manifest.example.json`
- `runtime-injection.md`，部分平台有

这些文件是平台插件契约和样例，不是旧客户端整包脚本的直接迁移目标。

## docs

`docs/` 下目前以专题文档为主，包括插件协议、运行时注入、会话归档、翻译、私有化、客户画像、快捷话术、公告、支持反馈、打包、品牌和多个迭代计划。

本 Wiki 只做导航和架构收口；专题细节见 [文档索引](Reference-Index.md)。

