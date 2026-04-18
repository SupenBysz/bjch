# WhatsApp Runtime Injection Minimal Slice

## 目标

把 WhatsApp 的最小 runtime 注入切片从规划文档推进到可运行的 `native-design` 注入框架：
- hidden fixture runtime window
- preload runtime bridge
- signal / send gate / log IPC
- 动态 runtime summary

## 当前已落地

- 宿主 runtime summary 已能暴露 WhatsApp runtime injection snapshot。
- 该 snapshot 已冻结并真实接通 6 个阶段：
  - `auth_detect`
  - `session_detect`
  - `input_runtime`
  - `send_gate`
  - `message_observer`
  - `checkpoint`
- 注入脚本运行在独立 fixture 页面里，经 `kt4RuntimeBridge` 回传信号。
- `send_gate` 已通过 IPC 请求宿主并回流到 `conversation pipeline`。

## 当前未落地

- 真实 WhatsApp 页面 DOM 注入
- 真实 Lexical / contenteditable 复杂编辑器桥接
- 真实账号环境下的消息观察与发送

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
- 明确用新 runtime bridge 验证宿主 seam，不迁移旧脚本

## 第一阶段不做什么

- moduleRaid / WWebJS 级能力抽取
- 媒体发送与下载
- 业务号和群组高级对象
- 翻译预览和 UI 工具条增强
- 历史兼容脚本整块搬运
