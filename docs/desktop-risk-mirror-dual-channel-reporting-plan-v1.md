# 桌面客户端风控双轨镜像上报方案 V1

状态：已锁定
创建日期：2026-05-05
修订日期：2026-05-05
锁定日期：2026-05-05

关联迭代计划：`docs/desktop-risk-mirror-dual-channel-reporting-iteration-plan-v1.md`
关联长程任务：`docs/desktop-risk-mirror-dual-channel-reporting-unattended-task-v1.md`
执行状态入口：`docs/desktop-risk-mirror-dual-channel-reporting-execution-status-v1.md`

## 背景

当前排查 `supen` 账户时确认：客户端本地会话归档已有数据，但后台风控聊天记录无法查看。直接原因是当前上报链路依赖 `privateRuntime.enabled && runtimeMode === "private"`，当用户没有私有化运行时绑定时，平台侧镜像也没有入队。

这与业务预期不一致。风控能力应分为平台侧和私有化侧两条链路：

1. 平台侧风控：登录用户的会话事件必须至少镜像到平台侧，作为平台后台风控、聊天记录、风险记录的基础数据。
2. 私有化侧风控：机构启用私有化并存在可用运行时绑定时，在平台侧之外额外镜像到私有化侧。

## 现状问题

当前实现存在三个混淆点：

1. 将“私有化运行时是否启用”当成了“是否上报风控聊天记录”的总开关。
2. 平台侧镜像和私有化侧镜像没有在数据结构和调度状态中明确拆分。
3. 历史本地归档事件没有补报入口，修复后只能覆盖新事件，无法恢复已发生但未上报的数据。

## 锁定目标

1. 已登录用户的 Telegram、WhatsApp 会话事件必须至少镜像到平台侧。
2. 私有化运行时绑定可用时，额外镜像到私有化侧。
3. 平台侧和私有化侧互不阻塞，任一侧配置异常或发送失败只影响自身状态。
4. 本地会话归档仍是第一落点，镜像上报走持久化 outbox。
5. 后台风控管理的聊天记录至少能看到平台侧数据。
6. 支持从本地归档对指定用户执行历史补报。
7. 所有上报必须具备幂等保护，避免重试或补报造成重复记录。

## 非目标

1. 不强制所有用户配置私有化运行时绑定。
2. 不把私有化绑定失败作为平台侧不上报的理由。
3. 不重构风控规则、AI 风控模型或后台菜单体系。
4. 不改变聊天本地归档主模型。
5. 不改变翻译、配额、客户档案等业务逻辑。
6. 不删除现有私有化风控能力，只拆清其触发条件和失败边界。

## 双轨链路

会话事件处理链路锁定为：

```text
conversation event
  -> conversation local archive
  -> resolve risk mirror base context
  -> enqueue platform risk mirror target
  -> enqueue private risk mirror target, only when private runtime binding is usable
```

## 共同基础条件

共同基础条件只决定“当前事件是否具备镜像资格”，不决定具体目标是否可用。

共同基础条件：

1. 当前客户端已登录。
2. 可以解析出 `user_id`、`member_id`、`tenant_id`。
3. 当前事件属于可镜像事件类型。
4. 本地归档写入成功或事件已存在于本地归档。

共同基础条件失败时：

1. 不创建任何目标侧 outbox。
2. 必须记录诊断原因，例如 `risk_mirror_identity_missing`、`risk_mirror_event_not_supported`。
3. 不影响本地会话归档。

### 平台侧镜像

平台侧镜像是基础能力。

入队条件：

1. 共同基础条件满足。

发送条件：

1. 平台侧风控服务配置可用。

不允许依赖：

1. `privateRuntime.enabled`
2. `privateRuntime.runtimeMode === "private"`
3. `privateRuntime.mirrorBaseUrl`
4. 私有化绑定是否存在

平台侧配置异常时：

1. 共同基础条件满足后，必须创建平台侧 outbox。
2. 平台侧服务未配置时，平台侧 outbox 标记为 `failed`，错误原因使用 `risk_mirror_platform_config_missing` 或等价明确错误码。
3. 配置恢复后，平台侧 outbox 可按正常重试机制继续发送。
4. 平台侧配置异常不得让事件静默丢失。
5. 不影响私有化侧目标的计算和入队。

### 私有化侧镜像

私有化侧镜像是增强能力。

触发条件：

1. 共同基础条件满足。
2. `privateRuntime.enabled === true`。
3. `privateRuntime.runtimeMode === "private"`。
4. `privateRuntime.mirrorBaseUrl` 非空。
5. 私有化运行时绑定上下文可解析。

说明：

1. 私有化侧服务网络是否在线不作为入队前置条件。
2. 私有化侧服务网络失败应进入 outbox 失败重试，而不是跳过入队。
3. 只有绑定上下文无法解析、未启用或缺少发送目标时，才不创建私有化侧 outbox。

不允许依赖：

1. 平台侧风控服务配置是否可用。
2. 平台侧 outbox 是否入队成功。
3. 平台侧 flush 是否成功。

私有化侧失败不得回滚平台侧状态。

## 可镜像事件范围

首期锁定以下事件类型：

1. `message.incoming`
2. `message.outgoing.sent`
3. `message.outgoing.failed`
4. `message.deleted`
5. `message.edited`
6. `translation.completed`

说明：

1. `translation.requested` 暂不作为必须镜像事件，避免请求中间态造成后台噪声。
2. `message.outgoing.draft` 和 `message.outgoing.preflight` 属于发送前决策链路，不作为聊天记录主镜像事件。
3. 若后续需要审计发送前风险决策，应进入风险记录链路，而不是混入聊天记录主列表。

## Outbox 数据模型

锁定新增独立表，不复用或迁移现有 `conversation_private_sync_outbox`：

```text
conversation_risk_mirror_outbox
```

原因：

1. `conversation_private_sync_outbox` 命名已表达私有化语义，继续复用容易再次把平台侧镜像误接到私有化开关下。
2. 新增表可保留旧链路数据用于兼容和回滚，不破坏现有私有化 outbox。
3. 新表以 `target_type` 明确平台侧和私有化侧，便于测试、诊断和历史补报。

核心字段：

1. `sync_id`
2. `target_type`: `platform` / `private`
3. `target_key`: 稳定目标标识
4. `event_id`
5. `user_id`
6. `member_id`
7. `tenant_id`
8. `platform`
9. `account_id`
10. `conversation_id`
11. `event_type`
12. `occurred_at`
13. `payload_json`
14. `payload_hash`
15. `status`
16. `attempt_count`
17. `confirmation_id`
18. `confirmed_at`
19. `last_error`
20. `next_attempt_at`
21. `created_at`
22. `updated_at`

`target_key` 规则：

1. 平台侧固定为 `platform:risk-mirror`。
2. 私有化侧优先使用 `private:{customerId}:{instanceId}`。
3. 若 `customerId` 或 `instanceId` 缺失，则使用 `private:{tenantId}:{memberId}` 作为降级标识。
4. URL 只作为发送目标，不作为幂等唯一身份。

幂等唯一键：

```text
target_type + target_key + event_id + member_id + tenant_id
```

这样同一事件可以分别写平台侧和私有化侧，但同一目标不会重复入队或重复上报。

## 状态机

Outbox 状态锁定为：

1. `pending`: 已入队，等待发送。
2. `syncing`: 已被 worker 领取。
3. `synced`: 目标侧已确认。
4. `failed`: 可重试失败。
5. `conflict`: 幂等冲突或不可重试冲突。

重启恢复：

1. 启动时将长期停留在 `syncing` 的记录恢复为 `failed`。
2. `failed` 根据 `next_attempt_at` 重试。
3. `conflict` 不自动重试，但保留错误供诊断。

## 上报目标选择

平台侧：

1. 使用客户端默认平台服务配置。
2. 请求 `/api/v1/privacy/events/mirror`。
3. 请求体使用统一 payload 构造器。
4. `target_type=platform`。
5. `target_key=platform:risk-mirror`。

私有化侧：

1. 使用 `privateRuntime.mirrorBaseUrl`。
2. 请求私有化侧 `/api/v1/privacy/events/mirror`。
3. 请求体与平台侧保持同一语义结构。
4. `target_type=private`。
5. `target_key` 使用稳定私有化运行时标识，不使用 URL。

禁止把 `privateRuntime.mirrorBaseUrl` 作为平台侧上报前置条件。

## 后台查询口径

后台风控聊天记录查询口径锁定为“按数据源明确查询”，不做隐式合并。

平台后台：

1. 风控管理默认查询平台侧镜像数据。
2. `/risk/messages` 和平台侧 `/privacy/messages` 默认不得因为存在私有化 binding 而自动切到私有化侧。
3. 平台后台可后续增加数据源筛选，但本轮不新增主 UI 要求。

私有化后台或私有化代理：

1. 私有化门户默认查询私有化侧镜像数据。
2. 管理后台通过私有化 binding 代理访问 `/privacy/*` 时，必须明确这是私有化侧数据源。
3. 如果私有化 binding 不存在或不可用，不能用“私有化侧无数据”否定平台侧上报结果。

当存在私有化绑定时：

1. 平台后台默认仍可查看平台侧镜像。
2. 私有化后台查看私有化侧镜像。
3. 管理后台如通过私有化绑定代理到私有化侧，应在 UI 或接口层明确当前数据源，避免误以为平台侧无数据。

本轮不要求合并平台侧和私有化侧查询结果，避免扩大范围。

## 历史补报

必须提供历史补报能力，否则 `supen` 这类已发生但未入队的数据无法恢复。

补报范围：

1. 指定 `user_id`。
2. 必须显式指定时间范围。
3. 仅补报可镜像事件类型。
4. 默认补报平台侧。
5. 若私有化绑定可用，可选择补报私有化侧，但不得默认强制。

禁止：

1. 不允许隐式使用最近 7 天、最近 30 天等默认范围。
2. 不允许无时间范围全量扫描。
3. 不允许未指定用户时批量补报全部用户。

补报要求：

1. 基于本地 `conversation_message_event` 回放。
2. 入队仍走幂等唯一键。
3. 已 `synced` 的目标不重复发送。
4. 支持分页、进度记录、中断恢复。
5. 输出补报统计：扫描数、入队数、跳过数、成功数、失败数。
6. 补报命令或调试入口必须记录执行参数，便于中断后复核。

## 诊断与可观测性

客户端必须能输出或查看以下状态：

1. 平台侧 outbox 总数、待发送数、失败数、最近错误。
2. 私有化侧 outbox 总数、待发送数、失败数、最近错误。
3. 当前用户 `memberId`、`tenantId` 是否解析成功。
4. 私有化运行时状态：未绑定、已绑定、mirror 缺失、服务不可用。
5. 最近一次 flush 时间和结果。

后台或调试窗口中不应只显示“私有化未启用”，还要显示“平台侧镜像是否启用、是否成功”。

## 错误处理

1. 平台侧网络失败：平台侧记录为 `failed`，按退避重试；私有化侧不受影响。
2. 私有化侧网络失败：私有化侧记录为 `failed`，平台侧不受影响。
3. 目标侧 409 幂等冲突：优先按确认查询转为 `synced`；无法确认时记录为 `conflict`，不得无限重试。
4. 私有化未绑定：不创建私有化侧 outbox，不影响平台侧。
5. 身份缺失：不入队，记录明确错误，例如 `risk_mirror_identity_missing`。
6. 平台侧服务未配置：平台侧 outbox 必须存在并记录配置失败，配置恢复后可重试。
7. 私有化侧未绑定或绑定上下文不可解析：不创建私有化侧 outbox，并记录跳过原因。
8. 私有化侧服务网络不可用：私有化侧 outbox 记录为 `failed`，按退避重试。

## 验收标准

1. `supen` 未配置私有化 binding 时，新会话事件会进入平台侧 outbox。
2. 平台侧 outbox 成功出队后，后台风控聊天记录能看到对应会话。
3. `privateRuntime.enabled=false` 时，不再导致平台侧 outbox 为空。
4. 私有化 binding 可用时，同一事件平台侧和私有化侧各有独立 outbox 记录。
5. 私有化侧失败时，平台侧记录仍可成功。
6. 平台侧失败时，私有化侧记录仍可成功。
7. 重启后 `syncing` 状态能恢复并继续重试。
8. 历史补报可将 `usr_supen` 本地已归档事件补入平台侧。
9. 补报重复执行不会产生重复后台记录。
10. 调试信息能明确区分平台侧镜像状态和私有化侧镜像状态。
11. 平台侧服务未配置时仍能看到平台侧 outbox 失败记录，配置恢复后可重试。
12. 私有化侧服务网络不可用时，私有化侧 outbox 不丢失并进入失败重试。

## 测试与验证矩阵

必须覆盖以下测试或验证项：

1. 无私有化 binding：事件进入平台侧 outbox，不创建私有化侧 outbox。
2. 私有化 binding 可用：同一事件创建平台侧和私有化侧两条 outbox。
3. 平台侧服务配置异常：私有化侧可独立入队和发送。
4. 私有化侧服务异常：平台侧可独立入队和发送。
5. `privateRuntime.enabled=false`：平台侧不受影响。
6. 身份缺失：不入队并记录诊断错误。
7. 事件类型不支持：不入队并记录跳过原因。
8. 重启恢复：`syncing` 记录恢复为 `failed` 后可重试。
9. 重复入队：同一 `target_type + target_key + event_id + member_id + tenant_id` 不产生重复记录。
10. 历史补报：指定 `user_id + 时间范围` 后只补报范围内可镜像事件。
11. 补报幂等：重复执行补报不会重复上报。
12. 后台查询：平台后台默认查平台侧，私有化代理查私有化侧。
13. 平台侧服务未配置：平台侧 outbox 仍创建并标记配置失败。
14. 私有化绑定可解析但服务不可达：私有化侧 outbox 仍创建并标记发送失败。

## 风险与收口

1. 风险：继续复用私有化命名导致实现误判。
   - 收口：新增 `conversation_risk_mirror_outbox`，不再用 `private sync` 表达平台侧上报。
2. 风险：双写造成重复展示。
   - 收口：平台后台和私有化后台先按数据源隔离，不做结果合并。
3. 风险：历史补报一次性扫描过大。
   - 收口：按用户、时间范围、分页执行，记录进度。
4. 风险：身份缺失时误上报到错误成员。
   - 收口：`memberId`、`tenantId` 缺失时禁止上报，并记录诊断错误。
5. 风险：私有化失败拖慢主流程。
   - 收口：本地归档后异步 outbox 发送，失败只更新队列状态。

## 已收口决策

1. 历史补报必须显式传入 `user_id` 和时间范围，不设隐式默认范围。
2. 后台本轮不新增主 UI 数据源切换；平台后台默认查平台侧，私有化门户或私有化代理查私有化侧。
3. 新增 `conversation_risk_mirror_outbox`，不迁移复用 `conversation_private_sync_outbox`。
4. 私有化侧 `target_key` 使用稳定业务标识，不使用 mirror URL。
5. 平台侧和私有化侧以共同基础条件为前提，但目标可用性互不依赖。
6. 平台侧是必达链路，基础条件满足后必须入队；配置错误进入失败状态，不允许静默跳过。
7. 私有化侧以绑定上下文可解析作为入队前提；网络不可用进入失败重试，不作为入队前置条件。
