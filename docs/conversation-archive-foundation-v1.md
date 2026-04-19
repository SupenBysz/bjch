# 会话归档基础方案 V1

## 目标

`kt4-desktop` 需要为后续的翻译增强、上下文查询、客户情绪评估、性格画像和回复风格推荐建立稳定的数据底座。

本阶段先冻结一套本地会话归档方案，目标是：

1. 文本聊天记录稳定落本地 SQLite。
2. 历史原文与历史译文可查询、可复用，避免重复翻译。
3. 附件元数据可归档，附件二进制通过服务端下发的临时授权直连对象存储。
4. 后续分析模块只消费归档结果，不直接依赖页面即时 DOM。

## 硬边界

- `kt4-desktop` 只能调用 `kt4-*` 服务。
- 客户端不得持有长期对象存储/OSS 密钥。
- 客户端可以在拿到 `kt4-asset-service` 下发的临时上传/下载授权后直连对象存储。
- 本地归档属于 `desktop-main` 主进程职责，不属于 renderer，不允许放入 `localStorage`。
- 本阶段不做云同步、跨设备迁移、备份、导出。
- 本阶段不承诺一次性补齐历史全量聊天记录，只做“运行后持续增量归档”。
- 本阶段不做媒体正文解析，不把图片/音频/文件二进制写入 SQLite。
- SQLite 的职责是归档和查询，不替代实时翻译 orchestrator。

## 总体结构

### 1. 本地文本归档

采用：`1 个桌面用户 = 1 个会话归档 SQLite`

推荐文件：

- `state/conversation-archive.<userId>.sqlite`

逻辑上按以下维度分区和索引：

- `platform`
- `instance_id`
- `account_id`
- `conversation_id`

### 2. 附件二进制

附件二进制不入 SQLite，走对象存储。

链路：

1. `kt4-desktop -> kt4-asset-service` 申请临时上传/下载授权
2. `kt4-desktop -> object storage` 直传/直取
3. `kt4-desktop -> kt4-asset-service` 完成确认或登记
4. 本地 SQLite 仅保存附件元数据和远端资产引用

### 3. 实时翻译与历史译文

实时翻译仍然在对话过程中进行，不由 SQLite 决策。

SQLite 的职责是：

1. 保存当时的原文
2. 保存当时的目标语言
3. 保存当时的译文
4. 在再次打开会话时先把历史译文读出来
5. 对缺失译文再调用翻译 orchestrator 补齐

## 数据模型

### `conversation_thread`

会话主表。

建议字段：

- `user_id`
- `platform`
- `instance_id`
- `account_id`
- `conversation_id`
- `peer_id`
- `conversation_title`
- `contact_profile_contact_id`
- `customer_language_profile`
- `first_observed_at`
- `last_observed_at`
- `last_message_id`

### `conversation_message_event`

原始事件流水表，append-only。

建议字段：

- `event_id`
- `user_id`
- `platform`
- `instance_id`
- `account_id`
- `conversation_id`
- `message_id`
- `client_message_id`
- `event_type`
- `direction`
- `seq`
- `occurred_at`
- `observed_at`
- `payload_json`

### `conversation_message`

消息当前态快照表。

建议字段：

- `message_id`
- `client_message_id`
- `conversation_id`
- `direction`
- `sender_id`
- `sender_role`
- `source_text`
- `source_html`
- `source_lang_detected`
- `message_state`
- `sent_at`
- `updated_at`
- `translated_text_latest`
- `translated_target_lang_latest`

### `conversation_translation`

原文/译文归档表。

建议字段：

- `translation_id`
- `request_id`
- `conversation_id`
- `message_id`
- `source_text`
- `source_text_hash`
- `source_lang`
- `target_lang`
- `translated_text`
- `provider`
- `mode`
- `context_digest`
- `created_at`

说明：

- `source_text_hash` 用于判断已有译文是否还能复用。
- 同一条消息如果被编辑，原文变化后不得继续复用旧译文。

### `conversation_asset`

附件元数据表。

建议字段：

- `asset_local_id`
- `user_id`
- `platform`
- `instance_id`
- `account_id`
- `conversation_id`
- `message_id`
- `kind`
- `mime_type`
- `file_name`
- `size_bytes`
- `sha256`
- `source_url`
- `local_staging_path`
- `asset_service_asset_id`
- `object_key`
- `download_url_snapshot`
- `upload_status`
- `created_at`
- `uploaded_at`

### `conversation_message_asset`

消息和附件关系表。

建议字段：

- `conversation_id`
- `message_id`
- `asset_local_id`
- `sort_order`

### `conversation_analysis_snapshot`

后续分析结果快照表。

建议字段：

- `analysis_id`
- `scope_type`
- `scope_id`
- `analysis_type`
- `model_id`
- `version`
- `result_json`
- `computed_at`

本阶段只预留，不要求立即写入。

## 语言和翻译字段语义

### `customer_language_profile`

- 来源：客户附加信息/基础资料
- 含义：该客户通常使用什么语言
- 用途：归档和后续分析参考
- 不作为实时翻译的唯一决策条件

### `source_lang_detected`

- 来源：具体消息实际检测结果
- 含义：这条消息当前是什么语言
- 用途：归档事实和翻译结果评估

### `target_lang`

- 含义：当次翻译目标语言

### `translated_text`

- 含义：当次翻译结果

## 打开会话时的历史译文复用

打开会话时，建议流程如下：

1. 根据 `platform/account_id/conversation_id` 查询最近 N 条消息。
2. 直接读取这些消息已有的历史译文。
3. UI 先显示已存在的译文，避免重复翻译。
4. 对仍然缺失译文的消息，再异步调用翻译 orchestrator 补齐。
5. 补齐结果回写 `conversation_translation` 和 `conversation_message`。

### 可复用译文的最小判定键

建议至少包含：

- `platform`
- `account_id`
- `conversation_id`
- `message_id`
- `source_text_hash`
- `target_lang`
- `mode`

只有这些一致时，才认为历史译文可复用。

## 附件直连对象存储的流程

### 上传

1. 页面观察到附件消息
2. 本地先写 `conversation_asset`，状态 `pending_upload`
3. 向 `kt4-asset-service` 申请临时上传授权
4. 客户端直传对象存储
5. 上传完成后调用 `kt4-asset-service` 确认或登记
6. 回写：
   - `asset_service_asset_id`
   - `object_key`
   - `upload_status=uploaded`

### 下载

1. 从本地库查附件元数据
2. 向 `kt4-asset-service` 申请临时下载授权
3. 客户端直连对象存储读取

## 当前事件基础

当前代码中已存在这些基础：

- 消息事件契约：`packages/contracts/src/conversation-event.ts`
- Telegram/WhatsApp 消息观察：
  - `apps/desktop-main/src/telegram-runtime-injection.ts`
  - `apps/desktop-main/src/whatsapp-runtime-injection.ts`
- 主进程会话事件入口：`apps/desktop-main/src/index.ts`

本阶段不重写这些入口，只在其后补一层本地归档 runtime。

## 当前不做

- 历史全量回填
- 图片/音频内容解析
- 云同步、跨设备迁移、备份、导出
- 分析模型本体
- renderer 直接读写 SQLite

## 冻结后的下一步

冻结完成后，下一步只推进：

1. DDL 与索引草案
2. `ConversationEventV1 -> 表结构` 映射表
3. 附件上传状态机
4. `desktop-main` 代码切入点清单

不得在这一步提前扩展到：

- 云同步
- 历史全量补录
- 大模型分析流程
- 客户端长期对象存储凭证管理
