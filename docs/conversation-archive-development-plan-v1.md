# 会话归档开发计划 V1

## 阶段总览

```text
总P数：7
总体：P1..P4 主线已集成，P5/P6 已有附件元数据与查询基础，但当前不再继续扩附件执行面
当前：后端主链闭环测试与 V1 接口冻结
下一步：冻结归档查询/诊断接口，不扩 UI，不继续深挖附件控制面
```

## 当前收口范围

当前阶段只继续推进本地桌面端后端，不做 UI 侧接入和展示。

本轮收口只聚焦：

1. 文本消息归档
2. 原文/译文双存
3. 打开会话时优先复用历史译文
4. 只对缺口消息补翻
5. 归档查询/诊断接口冻结

当前明确不继续推进：

1. renderer UI 接入
2. 附件上传执行链继续扩展
3. 情绪/画像/推荐模型接入
4. 全量历史回填
5. 云同步、备份、导出

## P1 归档模型冻结

目标：

- 冻结 SQLite schema
- 冻结事件到表的映射关系
- 冻结附件上传状态机
- 冻结历史译文复用规则

交付：

- `docs/conversation-archive-foundation-v1.md`
- `docs/conversation-archive-development-plan-v1.md`
- 本地执行 skill
- 代码切入点清单

验收：

- 范围和边界不再反复改动
- 后续代码开发可直接按冻结模型推进

### P1 当前拆解

1. `P1-01` 冻结方案文档
2. `P1-02` 冻结 DDL / 索引 / 归档文件路径
3. `P1-03` 冻结事件映射和译文复用判定键
4. `P1-04` 冻结附件临时授权直传状态机与代码切入点

## P2 文本消息增量归档

范围：

- Telegram
- WhatsApp
- 先只做文本消息

实现：

- 新增 `conversation-archive-runtime.ts`
- 消费：
  - `message.incoming`
  - `message.outgoing.sent`
  - `message.outgoing.draft`
  - `message.edited`
  - `message.deleted`
- 写入：
  - `conversation_thread`
  - `conversation_message_event`
  - `conversation_message`

验收：

- 新文本消息能稳定落本地库
- 编辑/删除能反映到当前态
- 不依赖 renderer

## P3 历史译文优先读取 + 缺口补翻

目标：

- 打开会话先从 SQLite 读取历史译文
- 缺失部分再调用翻译 orchestrator

实现：

- 新增按会话读取最近消息 + 历史译文的查询接口
- 定义“译文可复用判定键”
- UI 打开会话时：
  - 先显示已有译文
  - 再后台补齐缺口

验收：

- 已翻译过的消息不重复翻译
- 同一会话再次打开时，已有译文直接显示
- 缺失消息可被补翻并回写本地库

## P4 翻译结果归档

范围：

- 接现有：
  - `translation.requested`
  - `translation.completed`

实现：

- 写入 `conversation_translation`
- 更新 `conversation_message.translated_text_latest`

验收：

- 同一消息的原文/译文都可查询
- 能按会话重建“原文视图 / 译文视图”

## P5 附件元数据归档 + 临时授权直传对象存储

范围：

- 图片
- 语音/音频
- 文件
- 视频可后置

实现：

- 新增 `conversation-asset-runtime.ts`
- 写入：
  - `conversation_asset`
  - `conversation_message_asset`
- 向 `kt4-asset-service` 申请临时上传/下载授权
- 客户端直连对象存储
- 回写远端资产引用

验收：

- 附件元数据稳定入库
- 上传成功后能拿到 `asset_service_asset_id/object_key`
- 不在客户端保存长期对象存储凭证

## P6 上下文查询接口

目标：

- 为后续翻译增强和推荐能力提供稳定上下文查询

实现：

- 最近 N 条消息查询
- 最近 N 条已翻译消息查询
- 会话原文视图
- 会话译文视图
- 附件元数据视图

验收：

- 翻译和推荐模块可以稳定拿到上下文
- 查询不依赖页面 DOM 重新扫描

### 当前阶段的 V1 冻结接口

当前按 V1 冻结的本地桌面端后端接口只有这 3 个：

1. `getConversationArchiveSnapshot()`
2. `openConversationArchiveConversation()`
3. `queryConversationArchiveContext()`

冻结要求：

1. 这 3 个接口作为当前阶段唯一对外查询/诊断入口
2. 新增字段必须服务于：
   - 历史译文复用
   - gap-fill 诊断
   - 会话级上下文查询
3. 不再为了附件控制面、UI 展示或未确认远端契约继续扩接口

## P7 分析结果预留

目标：

- 预留后续情绪/画像/风格推荐的写入位

实现：

- 落 `conversation_analysis_snapshot`
- 预留分析类型：
  - `sentiment`
  - `persona`
  - `style`
  - `reply_recommendation`

说明：

- 本阶段只建存储位和接口，不接入复杂模型

## 代码切入点

### 已有入口

- `packages/contracts/src/conversation-event.ts`
- `apps/desktop-main/src/index.ts`
- `apps/desktop-main/src/telegram-runtime-injection.ts`
- `apps/desktop-main/src/whatsapp-runtime-injection.ts`
- `apps/desktop-main/src/local-persistence-runtime.ts`

### 计划新增

- `apps/desktop-main/src/conversation-archive-runtime.ts`
- `apps/desktop-main/src/conversation-asset-runtime.ts`
- 对应的 host/preload 查询与控制 IPC

### 建议的主链路

`runtime injection -> processConversationEvent -> conversationPipeline.append(event) -> conversationArchiveRuntime.append(event)`

## 推荐执行顺序

1. `P1` 冻结模型与边界
2. `P2` 文本消息增量归档
3. `P3` 历史译文优先读取 + 缺口补翻
4. `P4` 翻译结果归档
5. `P5` 附件元数据 + 临时授权直传对象存储
6. `P6` 上下文查询接口
7. `P7` 分析预留

## 当前默认不做

- 全量历史回填
- 云同步 / 备份 / 导出 / 跨设备迁移
- 媒体正文 OCR / ASR / 内容理解
- 客户端长期持有对象存储密钥
- 让 SQLite 直接承担实时翻译决策
