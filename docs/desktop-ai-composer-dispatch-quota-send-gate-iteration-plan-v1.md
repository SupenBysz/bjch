# 客户端 AI 翻译调度、字符额度与发送门禁迭代计划 V1

状态：已锁定
创建日期：2026-05-07
最近修订日期：2026-05-07
锁定日期：2026-05-07

需求方案：`docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md`
长程执行：`docs/desktop-ai-composer-dispatch-quota-send-gate-unattended-task-v1.md`
前置需求：

- `docs/desktop-ai-composer-assist-requirements-v1.md`
- `docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`

关联仓库：

- 桌面客户端：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 翻译调度服务：`/data/Kt/repos/kt4-translation-dispatch-service`
- 网关服务：`/data/Kt/repos/kt4-gateway-service`
- 字符额度服务：`/data/Kt/repos/kt4-billing-service`

## Execution Status

当前阶段：`全部阶段已完成，P8 已部署并完成可用运行态 smoke`
当前执行入口：`docs/desktop-ai-composer-dispatch-quota-send-gate-unattended-task-v1.md`
需求锁定入口：`docs/desktop-ai-composer-dispatch-quota-send-gate-requirements-v1.md`
长程执行入口：`docs/desktop-ai-composer-dispatch-quota-send-gate-unattended-task-v1.md`

已完成：

1. 已锁定需求方案。
2. 已确认问题本质是客户端与翻译调度服务契约未闭环，不是 AI 随机不稳定。
3. 已确认本轮范围必须覆盖 `refine_translate`、能力探测、执行凭证、字符额度准入、异步扣量、pending admission、发送门禁和同文豁免。
4. 已确认当前阶段 AI 用量暂时计入字符用量，后续独立 AI 计费另起迭代。
5. 已制定本迭代计划。
6. 已完成需求方案与迭代计划最终复审。
7. 已锁定本迭代计划。
8. 已创建长程开发任务 / 无人值守执行文档。
9. 已补齐需求方案、迭代计划和长程执行文档之间的关联引用。
10. P0 跨仓库审计已完成，桌面端实现源头确认为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
11. P1 契约已补齐 `consume_pending / consume_retrying / consume_failed_final` 与 AI prepared usage 凭证字段。
12. P2 billing 已新增 usage admission、按 admission consume、release 与 overage forgiveness。
13. P3 translation-dispatch 已支持 `refine_translate / reply_suggest`、非消耗 capabilities、server/client admission、失败释放、consume retry worker 与 final failure。
14. P4-P7 桌面端已完成非消耗 AI capability 探测、prepared usage 凭证透传、AI prepared send gate 校验与同文豁免回归。
15. P8 已部署 billing、translation-dispatch、gateway 到 `jp50-temp-01`。
16. P8 服务端 smoke 已覆盖 capabilities、`refine_translate`、`reply_suggest`、client execution prepare/complete。
17. P8 Telegram 真实 CDP smoke 已覆盖托管输入框、AI 按钮、译文镜像到原生输入框和发送按钮状态。
18. P8 WhatsApp 真实 CDP smoke 已覆盖托管输入框、AI 按钮、译文镜像到 WhatsApp 原生输入框、AI 发送态按钮和发送按钮状态。

下一步：

1. 按发布流程提交、打包或发布客户端安装包。

阻塞项：

1. 无代码实现阻塞。
2. 无剩余运行态 smoke 阻塞。

最近一次验证：

1. 2026-05-07 已复审并锁定需求方案。
2. 2026-05-07 已确认桌面端源码以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准。
3. 2026-05-07 已确认相关服务仓库存在：`kt4-translation-dispatch-service`、`kt4-billing-service`、`kt4-gateway-service`。
4. 2026-05-07 已完成最终复审，结论为可锁定迭代计划。
5. 2026-05-07 已锁定迭代计划。
6. 2026-05-07 已创建长程开发任务 / 无人值守执行文档并完成回链。
7. 2026-05-07 billing `go test ./...` 已通过。
8. 2026-05-07 translation-dispatch `go test ./...` 已通过，覆盖 pending consume retry recovery。
9. 2026-05-07 gateway `go test ./...` 已通过。
10. 2026-05-07 桌面端 `npm run type-check:packages` 已通过。
11. 2026-05-07 桌面端 `npm run type-check:apps` 已通过。
12. 2026-05-07 桌面端 `npm run test:desktop-main -- outgoing-translation-gated-send remote-runtime-translation-provider telegram-runtime-injection whatsapp-runtime-injection` 已通过。
13. 2026-05-07 已部署 `kt4-billing-service`、`kt4-translation-dispatch-service`、`kt4-gateway-service` 到 `jp50-temp-01`，systemd 均为 `active`。
14. 2026-05-07 authenticated `GET https://api.bjch.cc/api/v1/translations/capabilities` 已返回 `refine_translate / reply_suggest` 和 billing admission 元数据。
15. 2026-05-07 `refine_translate` smoke 成功，request id `p8-smoke-refine-1778156452`，返回 `billingStatus=charged`。
16. 2026-05-07 `reply_suggest` 空输入 smoke 成功，request id `p8-smoke-reply-1778156461`，返回建议列表和 `billingStatus=charged`。
17. 2026-05-07 client execution prepare/complete smoke 成功，execution id `translation-execution-3`，prepare 返回 `consume_pending`，complete 返回 `succeeded_charged`。
18. 2026-05-07 Telegram CDP smoke 成功，AI 结果镜像到原生输入框且发送按钮状态正常。
19. 2026-05-07 WhatsApp CDP smoke 成功，页面 `https://web.whatsapp.com/`，会话 `whatsapp:<redacted>`，AI 结果镜像到原生输入框，AI 按钮切换为 `发`，发送按钮状态正常。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 接力执行者必须先阅读本节，再阅读锁定需求方案。
3. 如发现实现事实与锁定需求冲突，必须记录阻塞，不得自行裁剪需求。
4. 长程执行文档创建后，必须把当前执行入口更新为长程执行文档路径。

## 迭代目标

在不破坏现有普通翻译、AI Composer、托管输入框、风控和发送保护的前提下，完成 AI 翻译调度与字符额度契约升级：

1. 翻译调度服务支持 `refine_translate` 语义。
2. 客户端通过非消耗型能力探测识别服务能力。
3. 普通翻译和 AI 翻译都通过执行凭证进入可信可发送状态。
4. 字符额度从“成功前强扣”升级为“额度准入、先呈现、后异步扣量”。
5. billing 或 translation-dispatch 具备 pending admission 并发约束。
6. 扣量失败可幂等重试、可追溯、不会重复扣量。
7. 余额为 0 时阻止新消费请求，但不阻断已合法准入并成功返回的结果发送。
8. 译文与原文一致时，只跳过英文目标语言拦截，不绕过风控和发送保护。

## 范围约束

必须实现：

1. `refine_translate` 服务端契约和能力探测。
2. `executionSide=client | server` 执行侧模型。
3. 服务端执行凭证和客户端发送凭证校验。
4. billing 准入、pending admission、异步扣量和 outbox 重试。
5. `reply_suggest` 两段 usage 口径。
6. `consume_pending / consume_retrying / consume_failed_final` 门禁行为。
7. 同文豁免的可信凭证和归一化规则。
8. 桌面端 WhatsApp / Telegram 双平台回归。
9. 服务端、客户端、账务、运行态 smoke 验证。

禁止实现：

1. AI 独立计费、AI 套餐、token 余额。
2. 自动发送。
3. 使用普通直译冒充 `refine_translate`。
4. 使用客户端本地状态伪造执行凭证或扣量成功。
5. 失败、占位、回显、fallback 文本进入可发送成功态。
6. 绕过风控、发送保护、日志和诊断。
7. 改造客服、重粉、快捷回复、风控规则配置等无关模块。
8. 以本地 stale 仓库 `/data/Kt/repos/kt4-desktop-client` 作为桌面端实现依据。

## 建议落点

### 桌面客户端

源码来源：`local-dev:/Volumes/DataDocument/CodeSpace/bj`

可能涉及：

1. `apps/desktop-main/src/index.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`
4. `apps/desktop-main/src/local-plugin-artifacts.ts`
5. `apps/desktop-preload/src/index.ts`
6. `packages/contracts/src/translation.ts`
7. `packages/contracts/src/runtime-bridge.ts`
8. 相关 desktop-main 单测。

### 翻译调度服务

仓库：`/data/Kt/repos/kt4-translation-dispatch-service`

可能涉及：

1. mode request gate。
2. dispatch API contract。
3. AI context executor。
4. client execution prepare / complete / fail / cancel。
5. usage measurement。
6. outbox 或 consume retry。
7. API 文档与测试。

### 字符额度服务

仓库：`/data/Kt/repos/kt4-billing-service`

可能涉及：

1. quota admission。
2. pending admission。
3. idempotent consume。
4. overage forgiveness。
5. settlement pending / final failure 状态。

### 网关服务

仓库：`/data/Kt/repos/kt4-gateway-service`

可能涉及：

1. trusted actor 透传。
2. capability endpoint 代理。
3. Authorization / trace id / correlation id 透传。

说明：实际文件以 P0 审计结果为准，不得因计划列名强行修改无关文件。

## 阶段计划

### P0. 跨仓库现状审计与接口冻结

任务：

1. 确认桌面端最新源码路径和当前工作树状态。
2. 确认翻译调度服务当前支持的 mode、provider、usage 字段和失败码。
3. 确认 billing 服务是否已有 reservation / admission / idempotent consume 能力。
4. 确认 gateway 是否已有 translation dispatch 代理和 trusted actor 覆盖。
5. 冻结当前普通翻译、本地 Google prepare/complete、AI context dispatch、AI Composer 发送门禁入口。
6. 记录当前 `refine_translate` 400 的复现方式和 trace id 字段。

阶段门禁：

1. 不得从 stale 桌面端仓库判断客户端行为。
2. 未确认 billing 原子能力前，不得直接实现 pending admission。
3. 未确认旧 API 调用方前，不得破坏现有 dispatch / prepare / complete 兼容。
4. 必须记录各仓库当前分支、提交、未提交变更。

验证：

1. 输出跨仓库现状审计摘要。
2. 记录当前 API 支持 mode 列表。
3. 记录普通翻译和 AI 翻译现有计费路径。

### P1. 契约与类型收口

任务：

1. 定义 `translationExecution` 领域模型。
2. 定义 `executionSide=client | server`。
3. 定义 `consumeStatus=prepared | consume_pending | consumed | consume_retrying | consume_failed_final | cancelled | failed | expired`。
4. 定义 `translationExecutionId`、`idempotencyKey`、`usageFingerprint`、`sourceHash`、`contextHash`、`translatedHash`。
5. 定义非消耗型 capability endpoint 响应结构。
6. 定义 `refine_translate` 兼容语义和降级标识。
7. 定义同文豁免归一化规则和可信凭证字段。
8. 定义错误码：`mode_unsupported`、`quota_insufficient`、`quota_settlement_pending`、`context_insufficient`、`ai_unavailable`、`billing_unavailable` 等。

阶段门禁：

1. 不允许只在客户端新增字段，服务端不识别。
2. 不允许失败响应返回可发送凭证。
3. 不允许能力探测产生 usage 或 billing 记录。
4. 不允许 `refine_translate` 降级为普通直译后仍进入 AI 成功态。

验证：

1. contracts / API 文档更新。
2. 服务端 contract 单测覆盖成功、失败、capability。
3. 客户端类型检查通过。

### P2. Billing 准入、pending admission 与异步扣量

任务：

1. 优先复用 billing 服务实现原子 admission；如不具备，则由 translation-dispatch 持久化 pending admission 并与 billing 对账。
2. 准入成功时写入 pending admission。
3. pending admission 参与后续可用额度计算。
4. 异步扣量成功后冲正 pending admission。
5. 实际用量大于余额时只扣到 0，记录 `forgivenOverage`。
6. consume 使用幂等键，重复请求不得重复扣量。
7. 扣量失败进入 durable outbox 或等价重试队列。
8. 多次重试失败进入 `consume_failed_final`，阻断同额度账户新消费请求。

阶段门禁：

1. 不允许只在内存记录 pending。
2. 不允许 pending admission 不参与后续额度判断。
3. 不允许余额出现负数。
4. 不允许 outbox 重试重复扣量。
5. 不允许扣量失败丢失可追溯记录。

验证：

1. 单元测试覆盖 admission 成功 / 余额不足 / 并发准入。
2. 单元测试覆盖重复幂等 consume。
3. 单元测试覆盖 forgiven overage。
4. 单元测试覆盖 outbox retry 和 final failure。
5. 集成测试覆盖余额 1 字符并发多请求不会无限准入。

### P3. 翻译调度服务模式与执行凭证

任务：

1. request gate 支持 `refine_translate`。
2. `refine_translate` 走 AI 润色并翻译语义，不用普通直译冒充。
3. 历史上下文不足时，`refine_translate` 使用当前输入完成基础润色翻译。
4. `reply_suggest` 无可靠上下文时返回 `context_insufficient`，不扣量。
5. 服务端执行成功返回执行凭证、usagePreview、consumeStatus。
6. 服务端识别占位、回显、空结果和 fallback，不进入成功态。
7. `translate_with_context` 无上下文时可退化为普通语义翻译，并标记 `contextUsed=false`。
8. 服务端同文归一化结果写入执行凭证或响应元数据。

阶段门禁：

1. `refine_translate` 不能再返回 `mode is not supported`。
2. `reply_suggest` 不能在无上下文时硬生成。
3. AI provider 未配置时必须返回受控失败。
4. 成功响应必须能追踪 `translationExecutionId`。
5. 失败响应不得创建可发送凭证。

验证：

1. request gate 单测覆盖所有 mode。
2. AI executor 单测覆盖 `refine_translate` prompt 与禁止新增业务事实。
3. `reply_suggest` 上下文不足单测不扣量。
4. placeholder / echo / empty result 单测不进入成功态。
5. API smoke 覆盖 `refine_translate` 成功或受控失败。

### P4. 客户端本地执行链路改造

任务：

1. 保留本地 Google 执行能力，不改成服务端强制执行。
2. prepare 阶段创建执行凭证并完成额度准入。
3. 本地翻译完成后优先呈现结果。
4. complete 上报后服务端进入异步扣量。
5. fail / cancel / expired 不扣量，不生成可发送成功态。
6. 本地执行结果必须绑定 execution credential 才能进入发送门禁。
7. complete 失败或 settlement pending 时保留诊断状态，不把失败伪装成成功扣量。

阶段门禁：

1. 不得破坏现有本地 Google 翻译。
2. 不得跳过 prepare 直接发送本地译文。
3. 不得在 complete 指纹不一致时允许发送。
4. 不得因异步扣量短暂失败清空用户已得到的合法结果。

验证：

1. 单测覆盖 prepare -> local translate -> complete -> consume pending。
2. 单测覆盖 complete 重复调用幂等。
3. 单测覆盖 fail / cancel 不扣量。
4. 客户端回归普通翻译可正常预览和发送。

### P5. 桌面端 AI Composer 能力探测与凭证门禁

任务：

1. 增加或收口 AI capability probe。
2. capability 结果按服务版本短期缓存，可刷新。
3. `refine_translate` 不支持时，不继续发起该 mode。
4. AI Composer 请求绑定 request fingerprint。
5. 成功结果保存 execution credential。
6. 发送前校验会话、账号、语言、输入 hash、译文 hash、凭证状态。
7. 用户修改输入、译文、目标语言、会话、平台账号后旧凭证失效。
8. 同文豁免只在可信执行成功且归一化一致时生效。
9. 余额为 0 或 settlement pending 时阻断新 AI / 新翻译请求。

阶段门禁：

1. 能力探测不得扣量。
2. 不支持 mode 不得表现为“AI 随机失败”。
3. 无有效凭证不得进入发送 ready。
4. 同文豁免不得由客户端纯本地判断触发。
5. settlement pending 不得绕过新请求门禁。

验证：

1. 单测覆盖 capability 支持 / 不支持 / 刷新。
2. 单测覆盖凭证有效和失效。
3. 单测覆盖同文豁免仍触发风控。
4. 单测覆盖余额 0 阻断新请求。
5. 单测覆盖 settlement pending 提示短文案。

### P6. `reply_suggest` 两段 usage 与交互回归

任务：

1. `reply_suggest` 生成业务用户语言草稿。
2. 草稿写入托管输入框后触发现有翻译预览。
3. AI 草稿生成和草稿翻译形成两段独立 execution / usage。
4. 同一段文本不得重复计入两个 usage。
5. 用户在草稿返回前输入内容时丢弃草稿。
6. 草稿翻译成功后进入现有 AI 发送态和原生镜像链路。
7. 无上下文时返回 `context_insufficient`，不扣量。

阶段门禁：

1. 不允许自动发送。
2. 不允许把客户语言译文直接写成业务用户草稿。
3. 不允许无上下文硬生成回复。
4. 不允许一次 usage 同时代表草稿生成和草稿翻译。

验证：

1. 单测覆盖空输入分流。
2. 单测覆盖无上下文不扣量。
3. 单测覆盖两段 usage 可追踪。
4. 单测覆盖用户输入抢先时不覆盖。
5. WhatsApp / Telegram runtime 单测覆盖草稿写入。

### P7. 风控、发送保护与同文豁免回归

任务：

1. 发送链路继续复用现有风控、日志、发送保护。
2. 译文与原文一致时，只跳过英文目标语言拦截。
3. 同文豁免仍进入风控规则匹配。
4. 失败、占位、回显、fallback 不触发同文豁免。
5. 原生输入框镜像与实际发送内容一致。
6. Enter 误发保护不回退。

阶段门禁：

1. 不允许绕过风控。
2. 不允许绕过发送日志。
3. 不允许发送旧凭证内容。
4. 不允许因原生镜像恢复未翻译原文发送问题。

验证：

1. 单测覆盖同文豁免 + 风控命中。
2. 单测覆盖 fallback 不触发豁免。
3. Runtime 单测覆盖 Enter 不发送原文。
4. CDP smoke 覆盖 Telegram 原生输入镜像和发送按钮状态。

### P8. 跨服务集成与部署验证

任务：

1. 在测试环境部署 translation-dispatch、billing、gateway。
2. 验证 capability endpoint 不扣量。
3. 验证 `refine_translate` 不再返回 mode unsupported。
4. 验证余额大于 0 时先返回结果，再异步扣量。
5. 验证余额不足时阻断新请求。
6. 验证并发请求不会无限准入。
7. 验证 consume retry 和 final failure 状态。
8. 验证 gateway trusted actor 覆盖客户端自带 actor。
9. 验证桌面端 WhatsApp / Telegram 基本流程。

阶段门禁：

1. 未通过服务端集成测试不得部署生产。
2. 未通过桌面端双平台 smoke 不得发布客户端。
3. 未确认 billing 余额不出现负数不得上线。
4. 未确认旧普通翻译路径不破坏不得上线。

验证：

1. 服务端自动化测试通过。
2. 桌面端 `test:desktop-main`、packages/apps type-check 通过。
3. `git diff --check` 通过。
4. staging smoke 记录请求、响应、trace id、余额变化。
5. CDP 截图或日志归档。

### P9. 文档、运维与回滚

任务：

1. 更新 translation-dispatch API 文档。
2. 更新 billing 准入和异步扣量说明。
3. 更新桌面端诊断字段说明。
4. 增加 consume final failure 的后台或运维处理说明。
5. 增加发布和回滚步骤。
6. 记录已知风险和后续 AI 独立计费迭代入口。

阶段门禁：

1. 没有运维补偿说明不得上线 `consume_failed_final` 阻断逻辑。
2. 没有回滚步骤不得发布服务端契约变更。
3. 文档不得包含真实密钥、token、内部敏感凭证。

验证：

1. README / docs 更新完成。
2. 运维手册包含 settlement pending 与 final failure 处理。
3. 回滚验证路径清晰。

## 总体验收标准

1. 需求方案中的 19 条质量门槛全部有对应阶段任务和验证。
2. `refine_translate` 请求不再因 mode unsupported 被拒绝。
3. 能力探测不扣量、不创建任务、不写账本。
4. 普通翻译和 AI 翻译都能先呈现、后异步扣量。
5. 余额不足阻断新请求。
6. 已合法准入并成功返回的结果，在扣量后余额归 0 时仍可发送。
7. pending admission 持久化，并参与后续额度判断。
8. outbox retry 幂等，不重复扣量。
9. `reply_suggest` 两段 usage 可追踪，不重复扣同一段文本。
10. 同文豁免仍经过风控。
11. 客户端本地执行和服务端执行都能区分 `executionSide`。
12. WhatsApp / Telegram 普通翻译、AI 润色、AI 回复草稿、发送保护均回归通过。

## 破坏性控制

1. 所有服务端 API 变更必须保持旧客户端兼容，不能让旧普通翻译直接不可用。
2. 桌面端实现不得删除现有 Google 本地翻译能力。
3. AI 新模式不可影响普通 `translate` 和 `translate_with_context` 的已上线行为。
4. billing pending admission 必须先在测试环境验证并发，不得直接生产试错。
5. 风控和发送保护只能被复用，不得被绕过或弱化。
6. 所有变更必须可回滚，服务端新字段必须允许旧客户端忽略。

## 审阅记录

2026-05-07 最终复审结论：需求方案维持已锁定判断，迭代计划与原需求一致，任务可接力，对现有普通翻译、AI Composer、风控和发送保护的破坏性控制明确，范围在预期内，质量验收门槛和执行状态入口已补齐。结论：可正式锁定迭代计划。
