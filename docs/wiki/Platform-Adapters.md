# 平台适配器

## 当前平台范围

当前仓库保留三个平台插件目录：

- Telegram：`plugins/telegram`
- WhatsApp：`plugins/whatsapp`
- LINE：`plugins/line`

主线运行态里 Telegram 和 WhatsApp 已有更多实际注入、托管输入框、译文展示、AI 辅助和会话恢复治理。LINE 当前更多是 descriptor、host seam 和候选适配方向。

## Telegram

相关文件：

- `plugins/telegram/manifest.example.json`
- `plugins/telegram/contract.md`
- `plugins/telegram/runtime-injection.md`
- `apps/desktop-main/src/telegram-pilot.ts`
- `apps/desktop-main/src/telegram-runtime-injection.ts`

职责：

- Telegram Web 登录态和账号身份识别。
- 会话列表、当前会话、消息观察。
- 托管输入框和发送前准备。
- 译文展示、AI 重译、快捷话术注入。
- 客户画像入口和语言胶囊。

## WhatsApp

相关文件：

- `plugins/whatsapp/manifest.example.json`
- `plugins/whatsapp/contract.md`
- `plugins/whatsapp/runtime-injection.md`
- `apps/desktop-main/src/whatsapp-pilot.ts`
- `apps/desktop-main/src/whatsapp-runtime-injection.ts`

职责：

- WhatsApp Web 登录态和账号身份识别。
- 会话列表、当前会话、消息观察。
- 托管输入框、原始发送拦截、发送后 echo 观察。
- 译文展示、AI 重译、快捷话术注入。
- 主题跟随和工作区恢复。

## LINE

相关文件：

- `plugins/line/manifest.example.json`
- `plugins/line/contract.md`
- `apps/desktop-main/src/line-pilot.ts`

当前状态：

- 已保留平台插件 contract 和 pilot seam。
- 尚未达到 Telegram / WhatsApp 的完整运行时注入程度。

## 平台适配边界

平台适配器可以做：

- DOM 选择器适配。
- 平台内部对象识别。
- 输入框读写。
- 会话和消息观察。
- 发起宿主 capability 请求。
- 在宿主允许后触发平台原生发送。

平台适配器不能做：

- 自己决定是否扣费。
- 自己决定是否绕过风控发送。
- 直接访问 KT4 服务。
- 直接写本地 SQLite。
- 自行发任意 IPC。
- 直接迁移旧客户端大脚本的宽权限模型。

## 兼容策略

旧 `KTAIorg/kt-desktop` 的平台脚本只作为行为参考。KT4 不以兼容旧脚本接口为目标，尤其不恢复 `sendToHost/sendToHostSync` 的任意调用能力。

