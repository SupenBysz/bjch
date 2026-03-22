# Development Plan

## 当前阶段

`P4-02 Telegram plugin host integration`

目标是先把 `kt3-desktop` 作为独立新宿主仓收口，不把旧 `kt-desktop` 的历史耦合直接搬进来。

## 当前已具备

- 新仓初始化
- README 与边界定义
- 与 `kt3-plugin-admin / kt3-plugin-registry / kt3-plugin-control-service / kt3-private-service` 的职责关系已明确
- npm workspace 根配置
- `@kt3/contracts` 包骨架
- 第一批共享 contracts：
  - plugin manifest
  - registry resolve
  - conversation event
  - translation
  - send gate
  - debug command
- 宿主基础 skeleton 包：
  - `@kt3/host-core`
  - `@kt3/communication`
  - `@kt3/plugin-host`
  - `@kt3/module-host`
  - `@kt3/debug-agent`
  - `@kt3/conversation-pipeline`
- 基础模块 skeleton 包：
  - `@kt3/translation`
  - `@kt3/proxy`
- 最小运行脚手架：
  - `@kt3/desktop-main`
  - `@kt3/desktop-preload`
  - `@kt3/desktop-renderer`
- 第一批 client gateways：
  - `registry client`
  - `plugin-control client`
  - `private-service client`
- Telegram 试点 contract：
  - `plugin-runtime`
  - `telegram`
  - Telegram 试点 manifest 示例
  - Telegram 试点边界文档

## 当前缺口

- 没有 Telegram 试点插件与宿主真正接线
- 没有 Telegram runtime 注入与消息采集实现

## 下一步

1. 让运行脚手架接上 host/plugin/module 基础装配
2. 补 Telegram plugin host integration seam
3. 再进入 Telegram 事件流水线、翻译与 private sync 第一条闭环
