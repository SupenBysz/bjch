# 桌面客户端风控双轨镜像上报迭代计划 V1

状态：已锁定
创建日期：2026-05-05
修订日期：2026-05-05
锁定日期：2026-05-05

关联锁定方案：`docs/desktop-risk-mirror-dual-channel-reporting-plan-v1.md`
关联长程任务：`docs/desktop-risk-mirror-dual-channel-reporting-unattended-task-v1.md`
执行状态入口：`docs/desktop-risk-mirror-dual-channel-reporting-execution-status-v1.md`

## 目标

按已锁定方案实现风控双轨镜像上报：平台侧作为登录后的基础必达链路，私有化侧作为绑定可解析时的增强链路。修复 `supen` 这类本地已有会话但后台看不到的问题，并为历史数据提供显式补报能力。

## 执行原则

1. 不裁剪已锁定方案中的平台侧必达、私有化增强、历史补报、幂等和诊断要求。
2. 不复用 `conversation_private_sync_outbox` 承载平台侧镜像。
3. 不把 `privateRuntime` 作为平台侧入队或发送前置条件。
4. 不做后台主 UI 数据源切换，后台查询口径只做验证和必要修正。
5. 每一阶段完成后必须记录验证结果，未验证项不得标记完成。

## 阶段 0：基线确认

目标：确认当前实现与问题证据，避免把新旧链路混淆。

任务：

1. 确认 `processConversationEvent` 当前写本地归档后才进入镜像逻辑。
2. 确认现有 `conversation_private_sync_outbox` 只作为旧私有化链路保留。
3. 确认 `supen` 本地 `conversation_message_event` 有可补报数据。
4. 确认平台侧 `/api/v1/privacy/events/mirror` 和 `/api/v1/privacy/messages` 可作为平台风控镜像入口与查询入口。

产出：

1. 基线排查记录。
2. 需要改动的文件清单。
3. 不改动的旧私有化链路清单。

阶段门禁：

1. 未确认身份解析来源前，不进入实现。
2. 未确认平台侧服务配置来源前，不进入 outbox dispatch。

## 阶段 1：新增 Risk Mirror Outbox

目标：建立独立的 `conversation_risk_mirror_outbox` 持久化模型。

任务：

1. 新增 SQLite migration，创建 `conversation_risk_mirror_outbox`。
2. 增加索引：
   - `user_id + target_type + status + next_attempt_at + updated_at`
   - `target_type + target_key + event_id + member_id + tenant_id` 唯一键
3. 增加 archive runtime API：
   - `enqueueRiskMirrorEvent`
   - `claimPendingRiskMirrorEvents`
   - `markRiskMirrorEventSynced`
   - `markRiskMirrorEventFailed`
   - `markRiskMirrorEventConflict`
   - `recoverAbandonedRiskMirrorEvents`
   - `getRiskMirrorSnapshot`
4. 不迁移旧 `conversation_private_sync_outbox` 数据。

阶段门禁：

1. migration 测试必须覆盖新表和索引。
2. 幂等测试必须证明重复入队不会生成重复记录。
3. `conflict` 状态必须有明确写入 API 或等价受控状态更新入口。
4. 旧私有化 outbox 测试不得回退。

## 阶段 2：目标解析与入队

目标：把会话事件按共同基础条件解析成平台侧和私有化侧目标。

任务：

1. 新增或抽取 `resolveRiskMirrorBaseContext(...)`。
2. 新增 `resolveRiskMirrorTargets(...)`：
   - 平台侧：共同基础条件满足后必须生成目标。
   - 私有化侧：绑定上下文可解析且发送目标存在时生成目标。
3. 平台侧 `target_key` 固定为 `platform:risk-mirror`。
4. 私有化侧 `target_key` 使用 `private:{customerId}:{instanceId}`，缺失时降级为 `private:{tenantId}:{memberId}`。
5. 修改事件处理链路：本地归档成功后入 `conversation_risk_mirror_outbox`。
6. 平台服务未配置时仍创建平台侧 outbox，并标记配置失败。

阶段门禁：

1. 无私有化 binding 时平台侧必须入队。
2. `privateRuntime.enabled=false` 时平台侧必须入队。
3. 私有化 binding 可用时同一事件必须双目标入队。
4. 事件类型不支持时必须记录跳过原因，不入队。

## 阶段 3：发送调度与错误处理

目标：实现平台侧和私有化侧独立 flush，不互相阻塞。

任务：

1. 新增 `flushRiskMirrorOutbox(reason)`。
2. 按 `target_type` 选择发送目标：
   - `platform` 使用平台侧默认服务配置。
   - `private` 使用私有化绑定的 mirror 地址。
3. 成功后按确认结果标记 `synced`。
4. 网络失败、5xx、超时标记 `failed` 并设置退避重试时间。
5. 409 幂等冲突优先查询确认，确认成功转 `synced`，无法确认转 `conflict`。
6. 启动时恢复长期停留在 `syncing` 的记录。

阶段门禁：

1. 平台侧失败不影响私有化侧。
2. 私有化侧失败不影响平台侧。
3. 平台服务未配置记录可见且可在配置恢复后重试。
4. 私有化服务网络不可用时 outbox 不丢失。

## 阶段 4：历史补报

目标：支持对指定用户和时间范围回放本地归档事件。

任务：

1. 新增显式补报入口，只接受 `user_id + started_at + ended_at`。
2. 默认只补报平台侧。
3. 私有化侧补报必须显式启用，且绑定上下文可解析。
4. 按分页扫描 `conversation_message_event`。
5. 只处理锁定方案中的可镜像事件类型。
6. 记录补报执行参数：
   - `user_id`
   - `started_at`
   - `ended_at`
   - 是否启用私有化侧补报
   - 触发人或触发来源
7. 记录分页进度和中断恢复检查点。
8. 记录补报统计：
   - 扫描数
   - 入队数
   - 跳过数
   - 已存在数
   - 成功数
   - 失败数

阶段门禁：

1. 不允许无时间范围补报。
2. 不允许未指定用户补报。
3. 重复执行补报不得重复上报。
4. 补报中断后必须能从最近检查点继续，不得全量重扫造成不可控重复。
5. 补报命令或调试入口必须能查询本次执行参数和进度。
6. `usr_supen` 补报验证必须能看到平台侧 outbox 或后台平台侧记录。

## 阶段 5：诊断与后台查询验证

目标：确保问题可观察，后台查询口径不会再次误判。

任务：

1. 扩展客户端诊断快照：
   - 平台侧 outbox 总数、待发、失败、最近错误
   - 私有化侧 outbox 总数、待发、失败、最近错误
   - 当前身份解析状态
   - 私有化绑定状态
2. 确认后台风控管理默认查询平台侧镜像。
3. 确认私有化门户或私有化代理查询私有化侧镜像。
4. 如果当前后台代理逻辑会把平台后台默认切到私有化侧，只做最小修正，禁止扩展主 UI 数据源切换。

阶段门禁：

1. 不能只显示“私有化未启用”，必须能看到平台侧镜像状态。
2. 平台后台默认查询平台侧的验证必须通过。
3. 私有化代理查询私有化侧的验证必须通过。

## 阶段 6：自动化测试与人工验证

目标：按锁定方案完成质量门槛。

必须覆盖：

1. 无私有化 binding：平台侧入队，私有化侧不入队。
2. 私有化 binding 可用：同一事件双目标入队。
3. 平台侧服务配置异常：平台侧 outbox 仍创建并标记失败。
4. 私有化侧服务不可达：私有化侧 outbox 创建并标记失败。
5. `privateRuntime.enabled=false`：平台侧不受影响。
6. 身份缺失：不入队并记录诊断错误。
7. 事件类型不支持：不入队并记录跳过原因。
8. 重启恢复：`syncing` 可恢复为 `failed` 并重试。
9. 幂等：重复入队不重复记录。
10. 冲突处理：409 确认成功转 `synced`，无法确认转 `conflict`。
11. 历史补报：指定用户和时间范围后只补报范围内事件。
12. 历史补报恢复：中断后可基于记录的参数和检查点继续。
13. 补报幂等：重复补报不重复上报。
14. 后台查询：平台后台查平台侧，私有化代理查私有化侧。

人工验证：

1. 使用 `supen` 新发或接收一条 WhatsApp/Telegram 消息，确认平台侧 outbox 和后台平台侧聊天记录。
2. 对 `usr_supen` 执行显式历史补报，确认补报统计和后台可见性。

## 回滚与兼容

1. 新表独立，不删除旧 `conversation_private_sync_outbox`。
2. 新 mirror 逻辑异常时，可以关闭新 flush 调度，保留本地 outbox 记录待修复后重试。
3. 旧私有化 outbox 不作为平台侧镜像依据。
4. 历史补报只入队，不直接改写本地会话归档。

## 执行状态记录要求

后续长程开发任务必须以 `docs/desktop-risk-mirror-dual-channel-reporting-unattended-task-v1.md` 为执行入口，并同步更新独立执行状态文件 `docs/desktop-risk-mirror-dual-channel-reporting-execution-status-v1.md`。

执行状态文件必须记录：

1. 当前阶段。
2. 已完成文件。
3. 未完成文件。
4. 已运行测试。
5. 未验证项。
6. 阻塞项。
7. 最近一次安全恢复点。

## 当前复审判断

本迭代计划已通过复审并锁定。需求一致性、可接力性、质量门槛和执行状态入口均已补齐。后续执行必须基于已锁定方案、本文档和长程无人值守任务文档，不得未经授权裁剪平台侧必达、私有化增强、历史补报、幂等、诊断或后台查询验证要求。
