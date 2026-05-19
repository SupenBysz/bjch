# KT4 Desktop Client Wiki

`kt4-desktop-client` 是 KT4 桌面客户端主线仓，当前产品名为 `宝金出海`。它以 `Electron + React + TypeScript` 承载桌面工作台、社交平台 BrowserView、平台运行时注入、翻译预览、客户画像、会话归档、风控镜像、私有化同步和桌面打包能力。

本 Wiki 是仓库级总览文档，用于让新成员快速理解这个仓库怎么组织、哪些模块负责什么、插件体系如何运行、客户端与 KT4 后端服务如何协作。更细的需求、迭代和验收记录仍保留在 `docs/` 下的专题文档中。

## 当前结论

- 当前主线仓库是 `kt4-0/kt4-desktop-client`。
- 当前不是旧版 `KTAIorg/kt-desktop` 的 Vue 客户端，也不是 `kt3-0/kt3-desktop` 的过渡仓。
- 当前是 Electron monorepo，根目录通过 npm workspaces 管理 `apps/*` 和 `packages/*`。
- 桌面端只负责客户端运行时，不承担组织、账务、插件发布、风控规则、翻译模型等服务端事实源。
- 插件体系已经从旧 `plugin.json + sendToHost/sendToHostSync` 模型收口为 manifest、capability、registry resolve 和 debug override 模型。

## 快速入口

- [仓库地图](Repository-Map.md)
- [技术栈与运行环境](Tech-Stack.md)
- [整体架构](Architecture.md)
- [桌面应用分层](Desktop-Apps.md)
- [共享包与业务模块](Shared-Packages.md)
- [插件体系](Plugin-System.md)
- [平台适配器](Platform-Adapters.md)
- [运行时关键链路](Runtime-Flows.md)
- [本地持久化与会话归档](Persistence-And-Archive.md)
- [后端服务集成](Service-Integration.md)
- [开发指南](Development-Guide.md)
- [构建与发布](Build-And-Release.md)
- [历史仓库关系](Repository-History.md)
- [文档索引](Reference-Index.md)

## 一句话架构

Renderer 提供 React 工作台壳；preload 暴露受控 bridge；main 进程管理 Electron 窗口、BrowserView、平台账号实例、本地持久化、插件解析、运行时注入和服务端通讯；packages 提供 contracts、communication、host-core、plugin-host、module-host、translation、private-mode 等共享能力；plugins 目录保留 Telegram、WhatsApp、LINE 等平台插件样例和契约。

## 本地启动

```bash
npm install
npm run verify:desktop-shell
npm run start:desktop-shell
```

更多环境变量和本地联调说明见 [开发指南](Development-Guide.md) 和 [docs/local-development.md](../local-development.md)。

