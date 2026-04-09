# 会话归档 Wave 0 文件所有权冻结 V1

## 目标

在多 agent 并行开发前，先冻结共享骨架、worker owned files 和主控保留热点文件，避免并行开发时互相污染工作目录或重叠改文件。

## 集成分支

- `feat/local-chat-archive-foundation`

所有 worker 分支默认从这条分支切出。

## 主控保留热点文件

以下文件默认只允许主控 agent 修改：

- `apps/desktop-main/src/index.ts`
- `apps/desktop-preload/src/index.ts`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/conversation-archive.ts`
- 根级 workspace/build 配置文件

## Worker A1：schema/runtime

owned files:

- `apps/desktop-main/src/conversation-archive-schema.ts`
- `apps/desktop-main/src/conversation-archive-migrations.ts`
- `apps/desktop-main/src/conversation-archive-runtime.ts`
- 对应测试文件

职责：

- DDL
- migration versioning
- archive DB init
- archive runtime skeleton

## Worker A2：write model

owned files:

- `apps/desktop-main/src/conversation-archive-write-model.ts`
- `apps/desktop-main/src/conversation-message-materializer.ts`
- 对应测试文件

职责：

- raw event append
- current message materialization
- edited/deleted state handling

## Worker A3：translation reuse

owned files:

- `apps/desktop-main/src/conversation-translation-archive.ts`
- `apps/desktop-main/src/conversation-archive-query.ts`
- 对应测试文件

职责：

- translation archive
- historical translation lookup
- reuse key and gap-fill readiness

## Worker A4：assets

owned files:

- `apps/desktop-main/src/conversation-asset-runtime.ts`
- `apps/desktop-main/src/conversation-asset-upload.ts`
- 对应测试文件

职责：

- attachment metadata
- temporary-authorized direct object-storage upload state machine
- upload status persistence

## Worker 返回格式

每个 worker 必须返回：

1. 改了什么
2. 改了哪些文件
3. 跑了什么最小验证
4. 已知风险或未完成项
5. commit id

## 当前规则

- 不允许重叠写集合
- 不允许共享脏 worktree
- 不允许超出 `P1..P7` 冻结范围
- 最终合并和验收只由主控执行
