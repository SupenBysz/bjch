# @kt4/desktop-main

## 项目概述

`@kt4/desktop-main` 是 `kt4-desktop-client` 的 Electron 主进程最小脚手架，用于验证新宿主能以独立 main 进程承接窗口和基础运行时。

## 当前状态

- 当前阶段：`P8 skeleton + pilot host runtime`
- 已落地：
  - Electron 主入口
  - BrowserWindow 最小加载逻辑
  - 主窗口统一自绘窗口外壳
    - 主窗口当前统一使用 `frame: false`
  - preload 接入占位
  - `kt4-auth-service /api/auth/v1/login` 登录运行时
  - `kt4-entitlement-service /api/desktop/v1/entitlement` 额度快照同步
  - 本地 `kt4` 会话持久化
  - 本地持久化 `SQLite` runtime
    - metadata registry 边界
    - 稳定 `persist:` partition 规则
    - 启动恢复顺序
    - `secondaryNavMode` 工作区偏好持久化
    - `last_platform / last_instance_id` 持久化
    - `telegram / whatsapp` 隐藏 runtime container 已按选中平台端口绑定稳定 `partitionKey`
  - `host-core / plugin-host / module-host` 装配
  - Telegram / WhatsApp / LINE pilot host seam
  - runtime summary 输出
- 未落地：
  - 真正的 BrowserView / WebContents runtime 管理
  - Telegram / WhatsApp / LINE 真实 DOM/runtime 注入
  - 管理员登录和智能域名切换
  - 完整真实平台 session/auth/private sync 执行链
  - 平台端口最近选中项自动恢复
  - 单实例会话清理与失效标记
