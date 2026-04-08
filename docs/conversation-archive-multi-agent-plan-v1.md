# 会话归档多 Agent 推进计划 V1

## 当前集成分支

- `feat/local-chat-archive-foundation`

当前 Wave 0 基线提交：

- `6d2c897` `chore: 冻结会话归档 Wave0 基线`

## 协同规则来源

主规则由以下 skill 冻结：

- `/Users/supen/.codex/skills/kt3-desktop-conversation-archive-governance/SKILL.md`
- `/Users/supen/.codex/skills/kt3-desktop-conversation-archive-multi-agent-delivery/SKILL.md`

## Wave 结构

### Wave 0

主控完成：

- 方案文档冻结
- 多 Agent 协同 skill 冻结
- 共享骨架文件冻结
- owned files 冻结

### Wave 1

4 个 worker 并行开发：

1. schema/runtime
2. write model
3. translation reuse
4. assets

### Wave 2

主控集成：

- 合并 worker 结果
- 处理共享热点文件
- 统一 host/preload/contracts 接线

### Wave 3

主控回归：

- 最终 build/test
- 风险复核
- 打包验证

## 当前 worker 分派

### Worker A1

- branch: `agent/archive-schema-runtime`
- worktree: `/Volumes/AiWorkSpace/KT/okt/_worktrees/kt3d-archive-schema-runtime`
- owned files:
  - `apps/desktop-main/src/conversation-archive-schema.ts`
  - `apps/desktop-main/src/conversation-archive-migrations.ts`
  - `apps/desktop-main/src/conversation-archive-runtime.ts`

### Worker A2

- branch: `agent/archive-write-model`
- worktree: `/Volumes/AiWorkSpace/KT/okt/_worktrees/kt3d-archive-write-model`
- owned files:
  - `apps/desktop-main/src/conversation-archive-write-model.ts`
  - `apps/desktop-main/src/conversation-message-materializer.ts`

### Worker A3

- branch: `agent/archive-translation-reuse`
- worktree: `/Volumes/AiWorkSpace/KT/okt/_worktrees/kt3d-archive-translation`
- owned files:
  - `apps/desktop-main/src/conversation-translation-archive.ts`
  - `apps/desktop-main/src/conversation-archive-query.ts`

### Worker A4

- branch: `agent/archive-assets`
- worktree: `/Volumes/AiWorkSpace/KT/okt/_worktrees/kt3d-archive-assets`
- owned files:
  - `apps/desktop-main/src/conversation-asset-runtime.ts`
  - `apps/desktop-main/src/conversation-asset-upload.ts`

## 主控保留热点文件

以下文件默认只由主控修改：

- `apps/desktop-main/src/index.ts`
- `apps/desktop-preload/src/index.ts`
- `packages/contracts/src/*`
- 根级 workspace/build 配置

## 当前目标

当前只推进到：

- `P1` 冻结完成
- `P2/P3/P5` 的代码骨架和切片开发启动

当前不推进：

- 云同步
- 全量历史回填
- 媒体正文 OCR/ASR
- 客户端长期对象存储凭证
- 分析模型本体
