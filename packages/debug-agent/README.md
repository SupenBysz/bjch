# @kt4/debug-agent

## 项目概述

`@kt4/debug-agent` 是 `kt4-desktop-client` 的远程单点调试被控端骨架，后续承接调试会话、命令执行、日志流与诊断快照。

## 当前状态

- 当前阶段：`P7-05 injection diagnostics`
- 已落地：
  - 调试命令入口和状态快照边界
  - runtime injection diagnostics snapshot
  - expected / covered / missing platforms 诊断
  - 每个平台的 stage coverage / missing stages 诊断
- 未落地：
  - 实时日志流
  - 调试命令路由
  - 诊断导出
