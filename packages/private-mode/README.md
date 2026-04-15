# @kt4/private-mode

## 项目概述

`@kt4/private-mode` 是 `kt4-desktop-client` 的私有化模式模块骨架，负责把私有化镜像、风险意图、通知意图和发送前拦截策略收口到统一运行域。

## 当前状态

- 当前阶段：`P6-04 service-aligned send gate`
- 已落地：
  - private mode 运行态模型
  - mirror / risk / notification intent 模型
  - send gate policy 模型
  - module skeleton
  - 与 `private-service session/context` 的可选策略契约
  - runtime mode / send gate policy 的服务端覆盖与回退
  - 策略来源、服务端会话同步状态进入 runtime snapshot
- 未落地：
  - private sync / risk / notification 的真实 outbox
  - 风险 / 通知意图的真实服务端协议分发
  - 严格模式下的完整发送阻断确认链
