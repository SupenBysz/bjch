# @kt3/private-mode

## 项目概述

`@kt3/private-mode` 是 `kt3-desktop` 的私有化模式模块骨架，负责把私有化镜像、风险意图、通知意图和发送前拦截策略收口到统一运行域。

## 当前状态

- 当前阶段：`P6-04 foundation`
- 已落地：
  - private mode 运行态模型
  - mirror / risk / notification intent 模型
  - send gate policy 模型
  - module skeleton
- 未落地：
  - private sync / risk / notification 的真实 outbox
  - 与服务端策略的双向同步
  - 严格模式下的完整发送阻断链
