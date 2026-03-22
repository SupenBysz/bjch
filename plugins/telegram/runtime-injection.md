# Telegram Runtime Injection Minimal Slice

## 目标

把 Telegram 的最小 runtime 注入切片从规划文档落到 `kt3-desktop` 代码化 descriptor，作为后续真正实现 DOM/runtime 注入的第一条基线。

## 当前已落地

- 宿主 runtime summary 已能暴露 Telegram runtime injection snapshot。
- 该 snapshot 已冻结 6 个阶段：
  - `auth_detect`
  - `session_detect`
  - `input_runtime`
  - `send_gate`
  - `message_observer`
  - `checkpoint`

## 当前未落地

- 真实 webview DOM 注入
- 真实 `appImManager` 对接
- 真实消息观察与去重落库

## 旧代码提取锚点

- `TelegramKT-Alpha/script.js:initLoginQrSync`
- `TelegramKT-Alpha/script.js:watchInit`
- `TelegramKT-Alpha/script.js:watchChatList`
- `TelegramKT-Alpha/script.js:logined sendMessage hook`
- `TelegramKT-Alpha/script.js:getMsgs`

## 第一阶段只做什么

- 登录/二维码态识别
- 当前会话识别
- 输入框 seam 识别
- 发送前 send gate hook
- 最基础文本消息观察
- 最小 checkpoint / dedupe key

## 第一阶段不做什么

- 媒体发送与下载
- 回复链和复杂富文本
- UI 增强按钮
- 备注和头像增强
- 左侧列表 remark 逻辑
