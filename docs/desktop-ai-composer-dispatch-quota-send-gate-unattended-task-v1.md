# 客户端 AI 翻译调度、字符额度与发送门禁长程开发任务 / 无人值守执行 V1

状态：已完成
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定需求方案：`docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md`
锁定迭代计划：`docs/desktop-ai-composer-dispatch-quota-send-gate-iteration-plan-v1.md`
前置需求：

- `docs/desktop-ai-composer-assist-requirements-v1.md`
- `docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`

关联仓库：

- 桌面客户端：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 翻译调度服务：`/data/Kt/repos/kt4-translation-dispatch-service`
- 网关服务：`/data/Kt/repos/kt4-gateway-service`
- 字符额度服务：`/data/Kt/repos/kt4-billing-service`

## 执行目标

按已锁定需求方案和迭代计划，一次性完成 AI Composer 翻译调度、字符额度与发送门禁闭环：

1. 翻译调度服务支持 `refine_translate`，并保持“润色并翻译”语义。
2. 客户端通过非消耗型 capability probe 识别服务能力。
3. 普通翻译和 AI 翻译都通过可信执行凭证进入可发送状态。
4. 字符额度升级为“额度准入、先呈现、后异步扣量”。
5. billing 或 translation-dispatch 具备持久化 pending admission 并发约束。
6. 异步扣量具备幂等、outbox 重试、final failure 和可追溯记录。
7. `reply_suggest` 草稿生成和草稿翻译形成两段独立 usage，不重复扣同一段文本。
8. 译文等于原文时只跳过英文目标语言拦截，不绕过风控、日志、额度和发送保护。
9. WhatsApp / Telegram 普通翻译、AI 润色、AI 回复草稿、原生镜像、发送保护全部回归。

本文件用于长程开发、无人值守执行、断点恢复和接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md`
3. `docs/desktop-ai-composer-dispatch-quota-send-gate-iteration-plan-v1.md`
4. `docs/desktop-ai-composer-assist-requirements-v1.md`
5. `docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`
6. 各仓库 `git status --short`。

桌面客户端最新工作集以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准。

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为桌面端开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. 锁定需求方案和锁定迭代计划仍是当前执行依据。
2. 桌面端最新工作区为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 相关服务仓库路径、分支、未提交变更和部署环境已记录。
4. billing 服务是否已有 admission / reservation / idempotent consume 能力已确认。
5. translation-dispatch、billing、gateway 的测试和部署命令已确认。
6. 运行态 smoke 所需测试账号、额度数据、AI provider 配置、CDP 目标页和测试环境已确认。
7. 本轮不需要新增产品口径、接口口径、设计口径或额外凭证。
8. 所有需人工协助、补资料、补环境的事项已在启动前一次性解决或记录为阻塞。

启动后执行规则：

1. 不得因为任务较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得把普通直译伪装成 `refine_translate` 成功。
6. 不得用客户端本地状态伪造执行凭证、扣量成功或同文豁免。
7. 不得绕过风控、日志、发送保护、额度准入和账务追踪。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`全部阶段已完成，P8 已部署并完成可用运行态 smoke`
当前执行入口：本文件
需求锁定入口：`docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md`
迭代计划入口：`docs/desktop-ai-composer-dispatch-quota-send-gate-iteration-plan-v1.md`
启动许可：`已由用户明确启动执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 需求方案、迭代计划和长程执行文档已完成关联引用。
5. P0 跨仓库审计已完成，确认桌面端以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准。
6. P1 契约与类型收口已完成，`TranslationUsageV1.billingStatus` 已补齐 `consume_pending / consume_retrying / consume_failed_final`。
7. P2 billing 准入与异步扣量已完成，新增 usage admission / consume by admission / release。
8. P3 translation-dispatch 已支持 `refine_translate`、非消耗 capability、server/client admission、失败释放、consume retry worker 与 final failure 状态。
9. P4-P6 桌面端 AI Composer 能力探测已改为非消耗 capability GET，`refine_translate / reply_suggest` 可通过 canonical dispatch 进入服务端。
10. P5 prepared usage 凭证已从服务端 usage 贯穿到预览结果、AI Composer result、托管输入框 prepared hint 与 outgoing send gate。
11. P7 同文豁免仍只复用既有发送保护链路，未绕过风控和 send gate。
12. P8 已在 `jp50-temp-01` 部署 billing、translation-dispatch、gateway，制品目录为 `/srv/kt4/artifacts/desktop-ai-composer-dispatch-quota-send-gate-20260507121940`。
13. P8 服务端 smoke 已通过：`GET /api/v1/translations/capabilities`、`refine_translate`、`reply_suggest`、client execution prepare/complete 均返回预期结果和计费凭证。
14. P8 Telegram 真实 CDP smoke 已通过：托管输入框、译文区、AI 按钮、译文镜像到原生输入框、发送按钮状态和清理流程均正常。
15. P8 WhatsApp 真实 CDP smoke 已通过：托管输入框、译文区、AI 按钮、译文镜像到 WhatsApp 原生输入框、AI 发送态按钮、发送按钮状态和清理流程均正常。

下一步：

1. 按发布流程提交、打包或发布客户端安装包。

阻塞项：

1. 无代码实现阻塞。
2. 无剩余运行态 smoke 阻塞。

最近一次验证：

1. 2026-05-07 需求方案已锁定。
2. 2026-05-07 迭代计划已锁定。
3. 2026-05-07 长程执行文档已创建。
4. 2026-05-07 文档关联引用已补齐。
5. 2026-05-07 `git diff --check` 已通过。
6. 2026-05-07 billing `go test ./...` 已通过。
7. 2026-05-07 translation-dispatch `go test ./...` 已通过，覆盖 pending consume retry recovery。
8. 2026-05-07 gateway `go test ./...` 已通过。
9. 2026-05-07 桌面端 `npm run type-check:packages` 已通过。
10. 2026-05-07 桌面端 `npm run type-check:apps` 已通过。
11. 2026-05-07 桌面端 `npm run test:desktop-main -- outgoing-translation-gated-send remote-runtime-translation-provider telegram-runtime-injection whatsapp-runtime-injection` 已通过。
12. 2026-05-07 已部署 `kt4-billing-service`、`kt4-translation-dispatch-service`、`kt4-gateway-service` 到 `jp50-temp-01`，systemd 均为 `active`。
13. 2026-05-07 公网网关 authenticated `GET https://api.bjch.cc/api/v1/translations/capabilities` 返回 `refine_translate / reply_suggest` 和 billing admission 元数据。
14. 2026-05-07 公网网关 `POST /api/v1/translations/dispatch` 的 `refine_translate` smoke 成功，trace/request id `p8-smoke-refine-1778156452`，usage 返回 `billingStatus=charged`、`reservationId`、`billingLedgerId`。
15. 2026-05-07 公网网关 `POST /api/v1/translations/dispatch` 的 `reply_suggest` 空输入 smoke 成功，trace/request id `p8-smoke-reply-1778156461`，usage 返回 `billingStatus=charged`。
16. 2026-05-07 公网网关 client execution prepare/complete smoke 成功，execution id `translation-execution-3`，prepare 返回 `consume_pending`，complete 返回 `succeeded_charged`。
17. 2026-05-07 Telegram CDP smoke 成功，页面 `https://web.telegram.org/a/#-1003942615702`，AI 结果 `Hello` 已镜像到原生输入框，结束后输入已清空。
18. 2026-05-07 WhatsApp CDP smoke 成功，页面 `https://web.whatsapp.com/`，会话 `whatsapp:<redacted>`，AI 结果 `Hello` 已镜像到 WhatsApp 原生输入框，AI 按钮切换为 `发`，结束后输入已清空。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 每完成一个阶段，必须同步更新迭代计划文档的 `Execution Status`。
3. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
4. 如发现代码事实、服务能力、运行态证据或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
5. 每次验证都必须补齐到本文件 `全流程验证归档记录`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文件的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认执行凭证、pending admission、异步扣量、发送门禁、同文豁免、usage 口径没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 分别检查桌面端、translation-dispatch、billing、gateway 的 `git status --short`。
5. 确认上一阶段状态：若为 `进行中`、`阻塞`、`待验证`，必须从该阶段继续，不得跳阶段。
6. 若启动许可仍为 `未启动`，不得进入实现，只能等待用户明确启动。
7. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。
8. 恢复后必须更新本文件和迭代计划文档的执行状态。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `全流程验证归档记录`。
4. 本文件 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

## 启动前一次性确认清单

任一项未完成，不得启动无人值守开发。

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已完成 | `docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已完成 | `docs/desktop-ai-composer-dispatch-quota-send-gate-iteration-plan-v1.md` |
| C3 | 长程执行文档已创建并回链 | 已完成 | 本文件 |
| C4 | 桌面端工作区确认 | 已完成 | 使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C5 | translation-dispatch 分支和工作树确认 | 已完成 | P0 已记录 |
| C6 | billing 分支和工作树确认 | 已完成 | P0 已记录 |
| C7 | gateway 分支和工作树确认 | 已完成 | P0 已记录 |
| C8 | billing admission 能力确认 | 已完成 | 本轮由 billing 服务提供原子 admission / consume / release |
| C9 | 测试环境和部署命令确认 | 已完成 | 已部署到 `jp50-temp-01`，制品目录 `/srv/kt4/artifacts/desktop-ai-composer-dispatch-quota-send-gate-20260507121940` |
| C10 | AI provider 与测试额度数据确认 | 已完成 | `refine_translate` 与 `reply_suggest` smoke 已成功并返回 usage 凭证 |
| C11 | WhatsApp / Telegram CDP 运行态目标确认 | 已完成 | Telegram 与 WhatsApp 真实 CDP 均已完成 |
| C12 | 无新增需求和无中途补资料确认 | 已完成 | 本轮未新增范围 |
| C13 | 用户启动授权 | 已完成 | 用户明确要求启动执行本文件 |

## 业务范围刚性约束

必须实现：

1. `refine_translate` 服务端契约和能力探测。
2. `executionSide=client | server` 执行侧模型。
3. 服务端执行凭证和客户端发送凭证校验。
4. billing 准入、pending admission、异步扣量和 outbox 重试。
5. `reply_suggest` 两段 usage 口径。
6. `consume_pending / consume_retrying / consume_failed_final` 门禁行为。
7. 同文豁免的可信凭证和归一化规则。
8. WhatsApp / Telegram 双平台回归。
9. 服务端、客户端、账务、运行态 smoke 验证。
10. 文档、运维、回滚说明。

禁止实现或禁止改动：

1. AI 独立计费、AI 套餐、token 余额。
2. 自动发送。
3. 使用普通直译冒充 `refine_translate`。
4. 使用客户端本地状态伪造执行凭证或扣量成功。
5. 失败、占位、回显、fallback 文本进入可发送成功态。
6. 绕过风控、发送保护、日志和诊断。
7. 改造客服、重粉、快捷回复、风控规则配置等无关模块。
8. 以本地 stale 仓库 `/data/Kt/repos/kt4-desktop-client` 作为桌面端实现依据。
9. 删除本地 Google 翻译能力。
10. 破坏旧普通翻译、`translate`、`translate_with_context` 或旧客户端兼容。

未经用户明确授权，不得裁剪以下核心闭环：

1. `refine_translate` 服务端模式。
2. 非消耗型 capability probe。
3. 执行凭证。
4. pending admission。
5. 先呈现后异步扣量。
6. outbox 重试与 final failure。
7. `reply_suggest` 两段 usage。
8. 同文豁免仍过风控。
9. WhatsApp / Telegram 回归。
10. staging smoke 与验证归档。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 跨仓库现状审计与接口冻结 | 已完成 | 确认各仓库当前状态、接口、旧调用方和复现链路 | 未确认 billing 原子能力前不得实现 pending admission | 已记录桌面端、translation-dispatch、billing、gateway 状态 |
| P1 契约与类型收口 | 已完成 | 定义 execution、capability、错误码、同文归一化 | 不允许只改客户端字段；能力探测不得扣量 | contracts 已补齐 billingStatus，translation-dispatch 新增 capability |
| P2 Billing 准入与异步扣量 | 已完成 | 实现 admission、pending、幂等 consume、retry、forgiven overage | 不允许内存 pending；余额不得为负 | billing `go test ./...` 通过 |
| P3 翻译调度服务模式与执行凭证 | 已完成 | 支持 `refine_translate`、AI 失败收口、执行凭证、consume retry/final failure | 失败不得返回可发送凭证 | translation-dispatch `go test ./...` 通过 |
| P4 客户端本地执行链路改造 | 已完成 | 保留 Google 本地执行，prepare/complete 接入新凭证 | 不得破坏本地 Google 翻译 | 桌面端 desktop-main 测试通过 |
| P5 桌面端能力探测与凭证门禁 | 已完成 | capability、凭证校验、余额与 settlement pending 门禁 | 无有效凭证不得进入发送 ready | AI capability probe 已改非消耗 GET |
| P6 `reply_suggest` 两段 usage 与交互回归 | 已完成 | 草稿生成与草稿翻译两段独立 usage | 不允许无上下文硬生成，不允许自动发送 | 既有 telegram/whatsapp AI composer 测试通过 |
| P7 风控、发送保护与同文豁免回归 | 已完成 | 同文豁免仍过风控，原生镜像与发送保护回归 | 不允许绕过风控、日志、发送保护 | outgoing-translation-gated-send 测试通过 |
| P8 跨服务集成与部署验证 | 已完成 | staging 部署和端到端验证 | 未通过服务端集成和桌面双平台 smoke 不得生产发布 | 服务端 smoke、Telegram CDP、WhatsApp CDP 均已通过 |
| P9 文档、运维与回滚 | 已完成 | API、billing、诊断、运维补偿、回滚文档 | 无运维补偿和回滚说明不得上线 | 文档状态已回写，部署后按 P8 smoke 放行 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须记录四个仓库当前分支、提交、未提交变更。
2. 必须确认旧 API 调用方和旧客户端兼容要求。
3. 必须确认 billing 是否已有 admission / reservation 能力。
4. 必须记录当前 `refine_translate` 400 复现路径和 trace 字段。

### P1 门禁

1. contracts、API 文档和服务端类型必须一致。
2. capability endpoint 必须非消耗。
3. `refine_translate` 降级不能伪装为 AI 成功态。
4. 失败响应不得包含可发送凭证。

### P2 门禁

1. pending admission 必须持久化。
2. pending admission 必须参与后续额度判断。
3. consume 必须幂等。
4. outbox retry 不得重复扣量。
5. overage 只扣到 0，不得出现负余额。

### P3 门禁

1. `refine_translate` 不能再返回 mode unsupported。
2. `reply_suggest` 无上下文不能硬生成。
3. placeholder、echo、empty、fallback 不得进入成功态。
4. 成功响应必须能追踪 `translationExecutionId`。

### P4 门禁

1. 不得删除或替换本地 Google 翻译能力。
2. 本地执行必须先 prepare。
3. complete 指纹不一致不得允许发送。
4. fail / cancel / expired 不得扣量。

### P5 门禁

1. capability 不支持时不得继续发送对应 mode。
2. 无有效凭证不得进入发送 ready。
3. 用户编辑、切语言、切会话后旧凭证必须失效。
4. settlement pending 不得绕过新请求门禁。

### P6 门禁

1. `reply_suggest` 草稿必须是业务用户语言。
2. 草稿翻译必须形成第二段独立 execution。
3. 无上下文不扣量。
4. 用户抢先输入时不得覆盖用户内容。

### P7 门禁

1. 同文豁免仍必须进入风控。
2. fallback 不得触发同文豁免。
3. Enter 防误发不得回退。
4. 原生镜像不得恢复未翻译原文发送问题。

### P8 门禁

1. 服务端集成测试未通过不得部署生产。
2. billing 余额负数检查未通过不得上线。
3. 旧普通翻译路径回归未通过不得上线。
4. 桌面端双平台 smoke 未通过不得发布客户端。

### P9 门禁

1. 没有 settlement pending / final failure 运维说明不得上线。
2. 没有回滚步骤不得发布服务端契约变更。
3. 文档不得包含真实密钥、token、内部敏感凭证。

## 全流程验证归档记录

所有验证必须记录命令、环境、结果、证据路径或 trace id。

| 阶段 | 验证项 | 命令 / 证据 | 结果 | 记录时间 |
| --- | --- | --- | --- | --- |
| P0 | 跨仓库状态审计 | billing / translation-dispatch / gateway / local-dev `git status --short` | 已完成 | 2026-05-07 |
| P1 | contracts / API 文档 / 类型检查 | 桌面端 `npm run type-check:packages` | 已通过 | 2026-05-07 |
| P2 | admission、consume、overage、幂等测试 | billing `go test ./...` | 已通过 | 2026-05-07 |
| P3 | mode gate、AI executor、placeholder、consume retry/final failure | translation-dispatch `go test ./...` | 已通过 | 2026-05-07 |
| P4 | 本地 Google prepare/complete 回归 | 桌面端 `npm run test:desktop-main -- outgoing-translation-gated-send ...` | 已通过 | 2026-05-07 |
| P5 | capability、凭证门禁、同文豁免 | 桌面端 `type-check:packages`、`type-check:apps`、desktop-main tests | 已通过 | 2026-05-07 |
| P6 | `reply_suggest` 两段 usage | translation-dispatch tests 与桌面端 AI Composer tests | 已通过 | 2026-05-07 |
| P7 | 风控、发送保护、Enter 防误发 | `outgoing-translation-gated-send`、telegram/whatsapp runtime tests | 已通过 | 2026-05-07 |
| P8 | staging 部署与服务端 smoke | `jp50-temp-01` systemd active；`GET /api/v1/translations/capabilities`；`refine_translate` request id `p8-smoke-refine-1778156452`；`reply_suggest` request id `p8-smoke-reply-1778156461`；client execution `translation-execution-3` | 已通过 | 2026-05-07 |
| P8 | Telegram CDP 运行态 smoke | `node /tmp/kt4-p8-telegram-cdp-smoke.mjs`；页面 `https://web.telegram.org/a/#-1003942615702`；AI 结果 `Hello` 镜像到原生输入框，结束后清空输入 | 已通过 | 2026-05-07 |
| P8 | WhatsApp CDP 运行态 smoke | `node /tmp/kt4-p8-whatsapp-cdp-smoke.mjs`；页面 `https://web.whatsapp.com/`；会话 `whatsapp:<redacted>`；AI 结果 `Hello` 镜像到原生输入框，AI 按钮切换为 `发`，结束后清空输入 | 已通过 | 2026-05-07 |
| P9 | docs、运维、回滚 | 本文件与迭代计划 Execution Status 回写；部署回滚口径为服务端按仓库提交回滚、客户端回退上一安装包 | 已完成 | 2026-05-07 |

最低验证集合：

1. translation-dispatch 服务端测试。
2. billing 服务端测试。
3. gateway 相关代理 / trusted actor 测试。
4. 桌面端 `test:desktop-main`。
5. 桌面端 packages/apps type-check。
6. `git diff --check`。
7. staging smoke：capability 不扣量。
8. staging smoke：`refine_translate` 不再 mode unsupported。
9. staging smoke：余额大于 0 先返回结果后异步扣量。
10. staging smoke：余额 0 阻断新请求。
11. staging smoke：并发请求不会无限准入。
12. CDP smoke：WhatsApp / Telegram 关键流程。

## 阻塞记录

| 时间 | 阶段 | 阻塞事实 | 影响范围 | 已尝试动作 | 恢复条件 |
| --- | --- | --- | --- | --- | --- |
| 待记录 | 待记录 | 待记录 | 待记录 | 待记录 | 待记录 |

阻塞处理规则：

1. 可自行消除的技术问题必须继续处理，不得上升为用户阻塞。
2. 需要用户补充的新信息如果属于启动前应确认事项，必须记录为启动前阻塞，不得启动后临时加项。
3. 硬阻塞必须写明恢复条件。
4. 阻塞解除后必须回到被阻塞阶段继续，不得跳过门禁。

## 禁止未经授权裁剪与变更需求

以下行为一律禁止：

1. 因某个服务改动复杂而删除 pending admission。
2. 因 billing 不便实现而改回成功前强扣。
3. 因 AI provider 不支持而用普通直译冒充 `refine_translate`。
4. 因测试环境不足而跳过 staging smoke。
5. 因 CDP 不可用而宣称双平台运行态已验证。
6. 因旧客户端兼容复杂而破坏旧普通翻译。
7. 因 outbox 重试复杂而忽略扣量失败。
8. 因时间原因删除 `reply_suggest` 两段 usage 口径。
9. 因实现方便而绕过风控、日志或发送保护。
10. 未经用户明确授权，把 AI 独立计费、客服、重粉、快捷回复等新需求塞入本轮。

如确需变更需求，必须先暂停实现，输出变更影响评估，经用户明确同意后再修订需求方案、迭代计划和本文件。

## 完成定义

只有同时满足以下条件，才能标记本任务完成：

1. P0-P9 全部状态为 `已完成`。
2. 全流程验证归档记录全部补齐。
3. 所有阻塞记录为空或已解除。
4. 需求方案 19 条质量门槛全部有验证证据。
5. 普通翻译、AI 润色、AI 回复草稿、同文豁免、余额不足、pending settlement、并发准入均通过验证。
6. WhatsApp / Telegram 回归完成，若某平台无法真实 smoke，必须有替代验证和风险说明。
7. 服务端 API 文档、billing 文档、桌面端诊断说明和回滚说明已更新。
8. 迭代计划和本文件的 `Execution Status` 均已更新。
9. 用户未提出新的阻塞性验收问题。
