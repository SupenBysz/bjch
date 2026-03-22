# Development Plan

## 当前阶段

`P5-03 WhatsApp event pipeline + translation/private sync first closure`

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
- Telegram 试点宿主接线：
  - `desktop-main` 真实装配 `host-core / plugin-host / module-host`
  - preload 暴露 runtime summary
  - renderer 可读取 Telegram 试点 runtime 状态
- Telegram 第一条运行时闭环：
  - Telegram pilot 向 conversation pipeline 发第一条标准事件
  - translation.requested / translation.completed 通过统一 seam 流转
  - private-service mirror 通过统一 gateway best-effort 发起
- WhatsApp 试点 contract：
  - `whatsapp`
  - WhatsApp 试点 manifest 示例
  - WhatsApp 试点边界文档
- WhatsApp 试点宿主接线：
  - `desktop-main` 已装配 WhatsApp pilot plugin plan
  - renderer 可读取 WhatsApp 试点 runtime 状态

## 当前缺口

- 没有 Telegram runtime 注入与消息采集实现
- 没有 WhatsApp 事件流水线与 translation/private sync 第一条闭环

## 下一步

1. 让 WhatsApp 复用同一套 conversation pipeline / translation / private-service closure
2. 再决定 WhatsApp DOM/runtime 注入的最小实现切片
