# LINE Pilot Contract

## 目标

冻结 `kt3-desktop` 的第三个平台试点插件边界，让 LINE 成为 `remaining platforms` 的第一条受控迁移路径。

选择 LINE 的原因：
- 旧 `kt-desktop` 已有 `LineKT-Alpha` 和 preload 适配面
- 平台能力与 Telegram / WhatsApp 足够接近
- 适合验证第三个平台如何复用新宿主 seam，而不是继续复制旧脚本结构

## P8 决策结论

- `P8` 只要求 LINE 完成：
  - contract
  - manifest
  - host seam
  - first runtime loop closure
- `P8` 不要求 LINE 进入真实 runtime 注入实现
- post-`P8` 是否继续实现 LINE，取决于新的插件脚本方案冻结结果

## 插件职责

LINE 插件只负责：
- 识别 LINE 登录状态
- 识别当前账号
- 列出会话与当前会话
- 采集消息事实
- 执行发送、删除等平台动作
- 把平台事件转换成标准化 conversation events

LINE 插件不负责：
- 翻译实现
- 风控判断
- 私有化归档传输
- 代理选择
- 远程调试控制面

这些都通过宿主能力完成。

## 宿主接缝

LINE 插件依赖宿主提供：
- `emitConversationEvent`
- `requestTranslation`
- `requestSendGate`
- `log`

插件产生的核心对象：
- `LineAccountSnapshotV1`
- `LineConversationSnapshotV1`
- `LineMessageSnapshotV1`
- `LineOutgoingDraftV1`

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
- 复杂媒体处理
- 联系人同步
- 高级富文本

## 事件转换规则

LINE 插件必须把平台事件映射成统一事件：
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
3. 只有 `allowed=true` 时才允许插件真正发 LINE

## 私有化和翻译

LINE 插件不直接：
- 调 `kt3-private-service`
- 调 Google 翻译

而是：
- 向宿主发标准事件
- 宿主通过 translation / private-service gateway 处理

## 旧代码迁移原则

从旧 `LineKT-Alpha` 和 preload 提取能力时，只允许按以下顺序迁：
1. 登录状态识别
2. 会话识别
3. 消息采集
4. 发送动作
5. 删除动作
6. 私有化扩展能力

不允许整文件搬迁。
