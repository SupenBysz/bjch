# 整体架构

## 分层视图

```text
React Renderer
  |
  | preload bridge
  v
Electron Main
  |
  |-- BrowserWindow / BrowserView workspace runtime
  |-- local SQLite registry and conversation archive
  |-- plugin resolution and runtime injection
  |-- conversation pipeline and send gate
  |-- translation orchestrator
  |-- private runtime outbox and risk mirror
  |-- KT4 typed service clients
  v
KT4 services
```

## Renderer

Renderer 只负责用户界面和显式调用 preload API：

- 登录页、首页、平台工作台、团队、设置。
- 平台端口创建、编辑、释放、归档。
- 快捷话术、公告、支持反馈、重复粉检测、网络日志。
- 不直接访问服务端 token、数据库、平台 BrowserView internals。

## Preload

Preload 是 renderer 和 main 之间的能力边界：

- 暴露 auth、window、runtime、platform instance、team、quick phrase、contact profile、support、announcement 等 API。
- 通过 `contextBridge` 收口 renderer 可见能力。
- 不承担业务缓存和事实源。

## Main

Main 是桌面端运行时核心：

- 管 Electron 生命周期、主窗口、自绘窗口壳、子窗口。
- 管 BrowserView 生命周期、可见区域、保活、恢复、主题注入、缩放。
- 管本地 platform instance registry 和稳定 `persist:` partition。
- 管登录、刷新、强制下线、设备运行时。
- 管插件 resolve、artifact 校验、debug override、page runtime 注入。
- 管会话事件归档、译文复用、附件处理状态和风险镜像 outbox。
- 管 KT4 服务端 client 和数据面调用。

## Packages

Packages 是 main / renderer / preload 共用或主进程组合的基础能力：

- `contracts` 冻结类型边界。
- `communication` 封装服务端通讯。
- `host-core` 聚合宿主运行时状态。
- `plugin-host` 执行 host-runtime 插件或记录 page-runtime 生命周期。
- `module-host` 承接业务模块生命周期。
- `translation`、`private-mode`、`proxy` 等业务模块提供独立模型和测试边界。

## Plugin Runtime

新版插件运行时不再继承旧版宽权限模型。插件只负责平台事实采集和动作适配：

- 观察登录态、身份、会话、消息。
- 上报标准化 conversation event。
- 通过 `outgoing.prepare` 请求宿主完成翻译、风控和发送文本决策。
- 在宿主允许后触发平台原生发送。

业务策略保留在宿主和服务端，不下沉到平台脚本。

## 服务端边界

桌面端依赖 KT4 服务，但不成为服务端事实源：

- 认证、组织、资源、私有化、插件、画像、资产、公告、支持反馈、运行时控制均由服务端提供。
- 客户端只做本地运行时、缓存、离线 outbox 和用户操作界面。
- 写入服务端必须走 KT4-native typed client，不直连旧服务或数据库。

