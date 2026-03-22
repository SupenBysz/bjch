# Development Plan

## 当前阶段

`P2-01 仓库初始化`

目标是先把 `kt3-desktop` 作为独立新宿主仓收口，不把旧 `kt-desktop` 的历史耦合直接搬进来。

## 当前已具备

- 新仓初始化
- README 与边界定义
- 与 `kt3-plugin-admin / kt3-plugin-registry / kt3-plugin-control-service / kt3-private-service` 的职责关系已明确

## 当前缺口

- 没有 workspace skeleton
- 没有 shared contracts 包
- 没有 host-core / communication / plugin-host / debug-agent 骨架
- 没有 Electron + React 的最小运行脚手架

## 下一步

1. 建 workspace skeleton
2. 建 `contracts` 包
3. 建 `host-core / communication / plugin-host / debug-agent / conversation-pipeline` 空骨架
4. 再开始 Telegram 试点宿主落地
