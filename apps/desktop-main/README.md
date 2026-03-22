# @kt3/desktop-main

## 项目概述

`@kt3/desktop-main` 是 `kt3-desktop` 的 Electron 主进程最小脚手架，用于验证新宿主能以独立 main 进程承接窗口和基础运行时。

## 当前状态

- 当前阶段：`P3-02 scaffold`
- 已落地：
  - Electron 主入口
  - BrowserWindow 最小加载逻辑
  - preload 接入占位
- 未落地：
  - view/runtime 管理
  - session/auth/private sync 接入
