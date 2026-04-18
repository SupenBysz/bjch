# 会话归档当前状态与主线回接说明 V1

更新时间：`2026-04-11`

## 1. 这条线当前完成到了哪里

当前 `feat/local-chat-archive-foundation` 已完成的是：

1. 本地桌面端后端的会话归档基础层
2. 文本消息事实落本地 SQLite
3. 原文/译文双存
4. 打开会话时优先复用历史译文
5. 只对缺少可复用译文的消息生成 gap-fill 请求
6. 提供稳定的本地查询/诊断接口

这条线当前**不是**：

1. UI 消费层接入完成
2. 全量历史回填完成
3. 附件真实上传执行链完成
4. 情绪/画像/推荐模型完成

## 2. 当前阶段的完成项

### 2.1 文本消息归档

已完成：

1. `ConversationEventV1` 进入 `desktop-main` 归档 runtime
2. 追加写入 `conversation_message_event`
3. 物化 `conversation_message`
4. 维护 `conversation_thread`
5. 支持消息新增、编辑、删除、发送态变化

### 2.2 翻译归档

已完成：

1. `translation.completed` 入库 `conversation_translation`
2. `conversation_message.translated_text_latest` 同步更新
3. 译文复用判定键已固定：
   - `platform`
   - `accountId`
   - `conversationId`
   - `messageId`
   - `sourceTextHash`
   - `targetLang`
   - `mode`

### 2.3 历史译文复用

已完成：

1. 打开会话时先做 archive hydration
2. hydration 优先于实时翻译链
3. 会话刚打开时，实时翻译会等待 hydration 完成后再决定是否翻译
4. 这样可以减少重复翻译
5. gap-fill 只针对 `incoming` 且仍无可复用译文的消息

### 2.4 查询与诊断接口

当前阶段冻结为 `V1` 的接口：

1. `getConversationArchiveSnapshot()`
2. `openConversationArchiveConversation()`
3. `queryConversationArchiveContext()`

这些接口已足够支撑：

1. 会话级历史原文/译文读取
2. gap-fill 诊断
3. 会话上下文查询
4. 历史译文复用命中判断

## 3. 当前阶段还没有完成的部分

### 3.1 不在本阶段范围内

以下内容当前没有完成，但也不属于这次后端基础阶段必须交付：

1. renderer/UI 层直接消费归档结果
2. 打开会话后把历史译文直接渲染到页面
3. 全量历史回填
4. 附件临时授权直传对象存储的真实执行链
5. 情绪/画像/推荐等分析链

### 3.2 已有基础但当前暂停

附件这条线已经有：

1. 附件元数据归档
2. 本地 staging / runtime / 诊断基础
3. 查询面上的附件状态富化

但当前暂停：

1. 临时授权申请执行
2. 直传对象存储执行
3. 资产登记完整接线

原因：

- 当前阶段聚焦文本消息与历史译文复用，不继续扩附件执行面

## 4. 当前阶段的关键假设

### 4.1 归档真相只在本地桌面端后端

这里的“后端”只指：

- `desktop-main`
- `desktop-preload`
- `packages/contracts`

不包括：

- renderer UI
- 远端 `kt4-*` 服务
- 云端对象存储本身

### 4.2 SQLite 不是实时翻译决策引擎

SQLite 当前只负责：

1. 归档事实
2. 查询历史原文/译文
3. 支撑会话再次打开时优先复用历史译文

实时翻译仍然发生在现有 live translation 链里。

### 4.3 客户语言字段只作为归档和分析参考

当前语义：

1. `customer_language_profile`
   - 表示客户资料层面的常用语言
   - 主要用于归档和后续分析参考

2. `source_lang_detected`
   - 表示具体消息当时的实际识别语言

3. `targetLang`
   - 表示当次翻译目标语言

4. `translatedText`
   - 表示当次翻译结果

### 4.4 附件二进制不进 SQLite

当前只归档附件元数据。  
二进制仍预期走对象存储，但真实执行链当前暂停。

## 5. 当前接口调用方式

以下都是**本地桌面端后端接口**，不是远端服务接口。

### 5.1 `getConversationArchiveSnapshot()`

用途：

1. 查看当前归档库整体状态
2. 看最近 append / openConversation 诊断
3. 看表计数和归档总体健康度

调用：

```ts
const snapshot = await window.kt4Desktop.getConversationArchiveSnapshot();
```

当前主要返回：

1. `status`
2. `storageVersion`
3. `relativePath`
4. `counts`
5. `lastAppend`
6. `lastOpenConversation`

适用场景：

1. 后端联调
2. 归档健康检查
3. 判断当前会话是否触发了 hydration

### 5.2 `openConversationArchiveConversation(args)`

用途：

1. 打开一个会话时读取最近消息
2. 读取当前会话的历史译文
3. 生成 gap-fill 请求
4. 返回线程摘要和会话级统计

调用：

```ts
const result = await window.kt4Desktop.openConversationArchiveConversation({
  platform: 'telegram',
  accountId: 'telegram:account-1',
  conversationId: 'conversation-1',
  recentMessageLimit: 50,
  targetLang: 'zh-CN',
  mode: 'translate'
});
```

当前关键输入：

1. `platform`
2. `accountId`
3. `conversationId`
4. `recentMessageLimit`
5. `targetLang`
6. `mode`

当前关键输出：

1. `thread`
2. `summary`
3. `recentMessages`
4. `historicalTranslations`
5. `items`
6. `gapFillRequests`

最关键的语义：

1. `items[].translationResolution`
   - `reused`
   - `message_latest`
   - `missing`

2. `items[].needsGapFill`
   - 是否需要对该消息继续补翻

3. `gapFillRequests`
   - 当前会话打开后真正需要补翻的消息清单

### 5.3 `queryConversationArchiveContext(args)`

用途：

1. 查询某会话最近 N 条上下文
2. 读取原文视图、译文视图
3. 给后续翻译增强、推荐或分析准备输入

调用：

```ts
const context = await window.kt4Desktop.queryConversationArchiveContext({
  platform: 'telegram',
  accountId: 'telegram:account-1',
  conversationId: 'conversation-1',
  messageLimit: 50,
  translatedMessageLimit: 50,
  attachmentLimit: 20,
  targetLang: 'zh-CN',
  mode: 'translate'
});
```

当前关键输出：

1. `thread`
2. `summary`
3. `messages`
4. `translatedMessages`
5. `sourceView`
6. `translatedView`
7. `attachmentView`

当前关键语义：

1. `messages[].translationResolution`
2. `messages[].resolvedTranslatedText`
3. `summary.reusedTranslationCount`
4. `summary.missingTranslationCount`

## 6. 当前后端主链的推荐调用顺序

如果下一步回到主线去做“收集对话记录 / 打开会话优先读历史译文 / 适时触发落库”，建议按这个顺序对接：

### 6.1 收集阶段

平台页观察到消息事件后：

1. runtime injection 产出 `ConversationEventV1`
2. `desktop-main` append 进 archive runtime
3. 文本消息、翻译结果、附件元数据落入本地库

### 6.2 打开会话阶段

用户或平台层打开某个会话时：

1. 调 `openConversationArchiveConversation(...)`
2. 先拿最近消息 + 历史译文
3. 识别 `gapFillRequests`
4. 只对这些缺口继续触发翻译 orchestrator

### 6.3 上下文查询阶段

如果后续要做：

1. 翻译增强
2. 推荐回复
3. 分析输入

则优先调用：

1. `queryConversationArchiveContext(...)`

而不是重新扫 DOM。

## 7. 出站翻译门禁发送增补

`2026-04-11` 已新增出站发送链路要求：

1. 发送前必须先完成翻译。
2. 翻译失败、译文为空、客户目标语言缺失时，禁止触发平台原生发送。
3. 翻译成功后，实际发给平台的内容必须是译文，不是操作员输入的原文。
4. 本地归档必须区分：
   - 操作员原文
   - 翻译结果
   - 平台实际发送文本
   - 被翻译或门禁阻断的失败尝试

该需求的当前 SSOT：

- `docs/outgoing-translation-gated-send-plan-v1.md`

实现边界：

1. 平台插件只负责读写 composer、拦截 native send、调用宿主准备发送、替换为译文后触发 native send、观察 sent echo。
2. `desktop-main` 负责翻译、send gate、归档事件、失败/阻断事实、`clientMessageId -> messageId` 提升。
3. 旧 `kt-desktop` 的 `_utils.translateAndSendMsg / sendAfterTrans / inputTranslate` 只作为行为参考，不作为 KT4 运行时兼容目标。
4. 不引入旧版 `sendToHost/sendToHostSync` 的宽权限插件模型。

当前完成状态：

1. 宿主 `outgoing.prepare` 契约和桥接已补齐。
2. `desktop-main` 的出站准备流水线已实现：
   - append `message.outgoing.draft`
   - 执行翻译
   - 翻译成功后再走 send gate
   - 返回译文作为 `sendText`
   - 失败时返回阻断并归档失败事实
3. 归档 current-message 字段已补齐：
   - `delivered_text`
   - `delivered_lang`
   - `translation_status_latest`
   - `delivery_status_latest`
4. Telegram send intercept 已从直接 `sendGate.evaluate` 切到 `outgoing.prepare`。
5. `google-local` 当前默认使用 `translate.googleapis.com/translate_a/single?client=dict-chrome-ex`，该 Web API 路径不做客户端并发限制；消息区可见译文 IPC 等待本轮队列完成后返回 `ready/skipped/failed`，Telegram runtime 只在 `ready/failed` 后创建可见译文块，`skipped` 不显示；Telegram 正文提取只读 `.content-inner .text-content`，不翻译昵称/标题/按钮/消息外壳；隐藏 Google Translate 浏览器面保留为非默认修正通道并由 surface manager 串行执行。
6. Saved Messages 已完成真实 Telegram 验证：
   - 翻译失败会阻断 native send
   - 翻译成功后 native replay 发送的是译文，不是原文
   - sent echo 已匹配并通过 `clientMessageId` 提升到真实 Telegram `messageId`
   - SQLite current-message 能读回原文、译文/送达文本、翻译状态和送达状态

推荐下一步：

1. 在未明确允许外部聊天实测前，不向客户/群聊扩大真实发送验证。
2. 继续做后台正确性收尾：
   - 强化 `queryConversationArchiveContext(...)` 对出站译文发送记录的读回覆盖
   - 确认 `sourceView` 保持操作员原文，`translatedView` 表达译文/送达文本
   - 保持 `messages[]` 暴露 `deliveredText / deliveredLang / translationStatusLatest / deliveryStatusLatest`
3. 外部聊天验证需要用户明确授权后再做。

## 8. 下一阶段如何回到主线

你已经明确下一步要回主线，去对接“从视角平台收集对话记录和对话历史，再在合适时机进行落库”。

按当前状态，回主线时建议这样展开：

### 8.1 先做平台侧接入，不先做 UI 展示

目标：

1. 把 Telegram / WhatsApp / 其它目标平台的消息观察链接稳
2. 保证 `ConversationEventV1` 产出完整
3. 保证 append 行为稳定

### 8.2 再做会话打开时的 archive 消费

目标：

1. 打开某个会话时，先调 `openConversationArchiveConversation(...)`
2. 已有译文直接复用
3. 缺口才补翻

### 8.3 最后再决定 UI 层怎么消费

这一层当前还没开始，回主线时要重新确认：

1. 是在平台页直接消费历史译文
2. 还是先只做后台正确性验证

建议先做后台正确性验证，再做 UI 接入。

## 9. 当前阶段的完成判断

如果按当前已经重新收口后的目标判断，这条后端基础线已经基本完成：

1. 归档真相已建立
2. 翻译结果已归档
3. 打开会话时可复用历史译文
4. gap-fill 边界已锁定并回归覆盖
5. 查询/诊断接口已形成 `V1`

所以现在最合理的动作不是继续深挖，而是：

1. 用这份文档做当前阶段 SSOT
2. 回主线确认平台侧对话记录收集与会话打开链的实际接入方式
