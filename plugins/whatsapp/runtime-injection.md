# WhatsApp Runtime Injection Minimal Slice

## 目标

把 WhatsApp 的最小 runtime 注入切片从规划文档落到 `kt3-desktop` 代码化 descriptor，作为后续真正实现 DOM/runtime 注入的第二条平台基线。

## 当前已落地

- 宿主 runtime summary 已能暴露 WhatsApp runtime injection snapshot。
- 该 snapshot 已冻结 6 个阶段：
  - `auth_detect`
  - `session_detect`
  - `input_runtime`
  - `send_gate`
  - `message_observer`
  - `checkpoint`

## 当前未落地

- 真实 webview DOM 注入
- 真实 contenteditable / lexical editor 桥接
- 真实消息观察、checkpoint 持久化与 dedupe 落库

## 旧代码提取锚点

- `WhatsAppKT-Alpha/script.js:initLoginQrSync`
- `WhatsAppKT-Alpha/script.js:onOpenRight`
- `WhatsAppKT-Alpha/script.js:listenInputEvents`
- `WhatsAppKT-Alpha/script.js:isSendButton`
- `WhatsAppKT-Alpha/script.js:watchMsg.observe`

## 第一阶段只做什么

- 扫码态和登录态识别
- 当前活动会话识别
- 输入区 seam 识别
- 发送前 send gate hook
- 最基础文本消息观察
- 最小 checkpoint / dedupe key

## 第一阶段不做什么

- moduleRaid / WWebJS 级能力抽取
- 媒体发送与下载
- 业务号和群组高级对象
- 翻译预览和 UI 工具条增强
- 历史兼容脚本整块搬运
