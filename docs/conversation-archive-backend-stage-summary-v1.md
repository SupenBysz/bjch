# 会话归档后端阶段总结 V1

更新时间：`2026-04-09`

## 当前分支

- `feat/local-chat-archive-foundation`

## 当前阶段目标

本阶段只聚焦 `kt3-desktop` 本地桌面端后端：

1. 文本消息落本地 SQLite
2. 原文/译文双存
3. 打开会话时优先复用历史译文
4. 仅对缺失译文执行 gap-fill
5. 提供稳定的本地查询/诊断接口

本阶段不包含：

1. renderer/UI 接入
2. 云同步、备份、导出、跨设备迁移
3. 全量历史回填
4. 分析模型接入
5. 未确认远端契约下的附件直传执行链

## 已完成的后端能力

### 1. 文本消息归档

已完成：

1. `ConversationEventV1` 进入本地归档 runtime
2. 追加写入 `conversation_message_event`
3. 物化 `conversation_message` 当前态
4. 维护 `conversation_thread`
5. 支持：
   - `message.incoming`
   - `message.outgoing.sent`
   - `message.outgoing.draft`
   - `message.edited`
   - `message.deleted`

### 2. 翻译结果归档

已完成：

1. `translation.completed` 落入 `conversation_translation`
2. 同步更新 `conversation_message.translated_text_latest`
3. 译文复用键已冻结：
   - `platform`
   - `accountId`
   - `conversationId`
   - `messageId`
   - `sourceTextHash`
   - `targetLang`
   - `mode`

### 3. 历史译文复用

已完成：

1. 打开会话时执行 archive hydration
2. hydration 先于实时翻译链复用历史译文
3. 同会话实时翻译会等待 hydration，减少重复翻译
4. gap-fill 只针对缺少可复用译文的 `incoming` 消息

### 4. 查询与诊断

已完成并冻结为当前阶段 `V1` 的本地后端接口：

1. `getConversationArchiveSnapshot()`
2. `openConversationArchiveConversation()`
3. `queryConversationArchiveContext()`

这些接口当前已能提供：

1. 线程摘要
2. 最近消息
3. 原文视图
4. 译文视图
5. 会话摘要统计
6. gap-fill 请求结果
7. 历史译文复用命中情况
8. 最近 hydration 诊断

## 已完成的回归覆盖

当前已经补齐并验证通过的后端回归重点：

1. 新消息入库
2. `translation.completed` 入库
3. 打开会话优先命中历史译文
4. 只对缺口补翻
5. 编辑后旧译文失效
6. 替换译文可重新复用
7. 删除消息不再触发 gap-fill
8. latest translation fallback 仍可工作

## 当前阶段暂停项

以下内容已在计划中出现，但当前阶段明确暂停，不继续深挖：

### 1. 附件执行链

当前只保留：

1. 附件元数据归档
2. 附件本地状态/查询基础

当前暂停：

1. 临时授权真实上传执行链
2. 对象存储直传执行细节
3. 资产登记完整接线

原因：

- 这些不属于当前“文本归档 + 历史译文复用”核心闭环

### 2. UI 消费层

当前暂停：

1. renderer 消费归档结果
2. 可视化调试面板
3. 会话 UI 的历史译文直接显示接入

原因：

- 当前阶段只做本地桌面端后端，不做 UI

## 当前阶段的完成判断

如果按当前重新收口后的目标判断，本阶段已经基本完成：

1. 本地归档真相已建立
2. 翻译结果已可归档
3. 会话打开时已能优先复用历史译文
4. gap-fill 规则已被锁定并有回归
5. 查询/诊断接口已经形成 `V1`

当前仍可继续做，但不再属于“必须完成项”的只有：

1. 分支收尾与合并
2. 后续阶段重新确认后再恢复附件执行链或 UI 消费层

## 验证状态

当前已验证：

1. `@kt3/contracts` build
2. `@kt3/desktop-preload` type-check
3. `@kt3/desktop-main` build
4. archive targeted tests 全绿

说明：

- `verify:apps` 仍可能被现有 `desktop-renderer` 的历史类型漂移卡住
- 这不属于当前会话归档后端阶段的新增问题

## 后续建议

如果继续推进，推荐只在以下两个方向中二选一：

1. 分支收尾并准备合并
2. 明确重开下一个阶段：
   - 附件临时授权直传执行链
   - 或 renderer/UI 消费层接入

不建议在未重新确认阶段目标前继续扩范围。
