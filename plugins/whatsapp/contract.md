# WhatsApp Pilot Contract

## 目标

冻结 `kt3-desktop` 的第二个平台试点插件边界，验证 Telegram 试点之外的第二条平台 contract 是否仍能复用同一套宿主和模块协议。

## 插件职责

WhatsApp 插件只负责：
- 识别 WhatsApp 登录状态
- 识别当前账号
- 列出会话与当前会话
- 采集消息事实
- 执行发送、删除等平台动作
- 把平台事件转换成标准化 conversation events

WhatsApp 插件不负责：
- 翻译实现
- 风控判断
- 私有化归档传输
- 代理选择
- 远程调试控制面

这些都通过宿主能力完成。

## 宿主接缝

WhatsApp 插件依赖宿主提供：
- `emitConversationEvent`
- `requestTranslation`
- `requestSendGate`
- `log`

插件产生的核心对象：
- `WhatsAppAccountSnapshotV1`
- `WhatsAppConversationSnapshotV1`
- `WhatsAppMessageSnapshotV1`
- `WhatsAppOutgoingDraftV1`

## 一期能力边界

必须支持：
- `session.identify`
- `session.list`
- `message.read`
- `message.send`
- `message.delete`
- `auth.state`
- `private.sync`

暂不要求：
- `message.edit`
- 联系人同步
- 媒体上传下载
- 复杂社区结构处理

## 事件转换规则

WhatsApp 插件必须把平台事件映射成统一事件：
- 收到消息 -> `message.incoming`
- 用户发送草稿 -> `message.outgoing.draft`
- 发送前校验 -> `message.outgoing.preflight`
- 成功发送 -> `message.outgoing.sent`
- 删除 -> `message.deleted`

这样 translation / private sync / risk / notification 都能挂在统一流水线上。

## 发送拦截

发送流程必须经过宿主 `send gate`：
1. 插件产生 `message.outgoing.draft`
2. 宿主决定 `assist / warn / strict`
3. 只有 `allowed=true` 时才允许插件真正发 WhatsApp

## 私有化和翻译

WhatsApp 插件不直接：
- 调 `kt3-private-service`
- 调 Google 翻译

而是：
- 向宿主发标准事件
- 宿主通过 translation / private-service gateway 处理

## 旧代码迁移原则

从旧 `WhatsAppKT-Alpha` 提取能力时，只允许按以下顺序迁：
1. 登录状态识别
2. 会话识别
3. 消息采集
4. 发送动作
5. 删除动作
6. 私有化扩展能力

不允许整文件搬迁。
