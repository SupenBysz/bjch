# @kt4/conversation-pipeline

## 项目概述

`@kt4/conversation-pipeline` 是 `kt4-desktop-client` 的统一会话事件流水线骨架，用于承接消息镜像、翻译、风控、通知和发送拦截的共同事件源。

## 当前状态

- 当前阶段：`P2-03 skeleton`
- 已落地：
  - conversation event 队列边界
  - send gate 决策入口
- 未落地：
  - 顺序队列实现
  - translation/risk/notification 派生任务
  - outbox 与重试
