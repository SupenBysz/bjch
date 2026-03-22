# Development Plan

## 当前阶段

`P2-02 workspace skeleton`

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

## 当前缺口

- 没有 host-core / communication / plugin-host / debug-agent 骨架
- 没有 Electron + React 的最小运行脚手架

## 下一步

1. 建 `host-core / communication / plugin-host / debug-agent / conversation-pipeline` 空骨架
2. 建 Electron + React 最小运行脚手架
3. 再开始 Telegram 试点宿主落地
