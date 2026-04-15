# @kt4/translation

## 项目概述

`@kt4/translation` 是 `kt4-desktop-client` 的翻译模块骨架，负责本地 Google 翻译、P2P 翻译支援、后续 AI 上下文翻译以及统一计量。

## 当前状态

- 当前阶段：`P6-03 AI/context translation expansion`
- 已落地：
  - provider 接口
  - 多 provider orchestrator
  - mode-based provider chain
  - usage metering 边界
  - runtime snapshot
  - `google-local / remote-runtime / ai-context` provider 位点
- 未落地：
  - 真实 Google Web 逆向调用
  - 真实 remote runtime provider 接入
  - AI 上下文 provider 的真实服务接入
  - cache / retry / failure policy
