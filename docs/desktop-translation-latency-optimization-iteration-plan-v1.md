# 客户端翻译延时优化迭代计划 v1

## 状态

- 创建时间：2026-05-10
- 文档类型：迭代计划
- 当前状态：已锁定
- 锁定时间：2026-05-10
- 需求方案：`docs/desktop-translation-latency-optimization-requirements-v1.md`
- 分析记录：`docs/desktop-ai-google-translation-latency-analysis-v1.md`
- 长程任务：`docs/desktop-translation-latency-optimization-unattended-task-v1.md`
- 客户端仓库：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 服务端关联仓库：`/data/Kt/repos/kt4-translation-dispatch-service`

## 执行状态入口

### 当前阶段

P0 待启动：迭代计划已锁定，长程执行文档已创建。未进入实现，未调整代码；下一步等待确认后从长程任务 P0 开始执行。

### 状态记录

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 已明确输入框 Google/GPT、历史手动翻译、AI dispatch 优先级与 worker pool 边界。 |
| 延时分析 | 已完成 | 已记录 AI、Google、本地归档、历史手动重翻等链路实测。 |
| 迭代计划 | 已锁定 | 本文档已通过评审，可作为长程执行文档的计划依据。 |
| 长程无人值守任务 | 已创建 | `docs/desktop-translation-latency-optimization-unattended-task-v1.md`，等待确认后启动执行。 |
| 实现开发 | 未开始 | 文档先行，禁止在计划锁定前改实现。 |

### 下一步

1. 等待用户确认启动长程执行。
2. 从 `docs/desktop-translation-latency-optimization-unattended-task-v1.md` 的 P0 开始记录双仓库状态和性能基线。
3. P0 门禁通过后，再进入跨仓库实现。

### 阻塞与前置条件

- 当前无实现层硬阻塞。
- 长程任务文档确认启动前不得修改客户端或服务端实现代码。
- 服务端 worker pool、优先级队列、服务端耗时指标属于跨仓库任务，必须在长程执行文档中单独列出门禁，不能被客户端任务隐式吞掉。
- 客户端源码以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准，禁止使用过期的 `/data/Kt/repos/kt4-desktop-client` 作为实现依据。

### 状态更新规则

- 每完成一个阶段，必须在长程任务文档中记录完成状态、验证命令、验证结果和剩余风险。
- 若发现需求与实现冲突，必须先回到文档修订并获得确认，不得直接裁剪需求。
- 若跨仓库依赖无法在同一轮完成，必须写明阻塞原因、影响范围和恢复入口。

## 迭代目标

本轮目标是降低输入框翻译与历史消息手动翻译的等待感，并补齐可诊断的分段耗时，形成可持续优化的翻译链路。优化重点按优先级排序：

1. 用户主动操作优先：输入框 GPT、右侧 AI、历史手动重翻、发送前必须完成的翻译校验。
2. 历史手动重翻默认短上下文，减少不必要的 prompt 规模。
3. 输入框翻译保持即时反馈、latest-only、缓存优先。
4. 服务端 AI dispatch 支持高低优先级和可配置 worker pool。
5. 延时指标可定位到客户端、防抖、缓存、归档、Google、AI 排队、模型执行、计量扣量等阶段。

## 范围约束

### 必须覆盖

- 输入框 Google 直译延时诊断和缓存命中体验。
- 输入框 GPT 通道直译/润色，不携带历史上下文。
- 右侧 AI 按钮保留上下文能力，不与 GPT 输入通道混淆。
- 历史消息手动重翻默认短上下文。
- “结合更多上下文重翻”作为显式入口，不默认扩大上下文。
- 客户端请求指纹、contextMode、contextDigest、cacheHit、purpose 等诊断字段。
- 服务端 AI dispatch 优先级、worker pool、queue/provider/billing/total 分段耗时。

### 禁止超纲

- 不做 AI 独立计费、token 余额或新扣费模型。
- 不强制切换 Google 官方付费 API 或新建代理基础设施。
- 不重构全部自动译文或历史补译策略。
- 不删除现有风控、发送校验、字符用量安全边界。
- 不用粗暴限频牺牲客户体验。
- 不把 500 QPS 当作本轮上线硬验收；它只作为后续压测规划目标。

## 设计原则

1. 文档先行：需求、计划、长程任务依次锁定后再实现。
2. 用户主动链路优先：主动触发的翻译不能被自动译文、后台补译长期阻塞。
3. 可回退：单 worker、旧字段、旧客户端在兼容范围内仍可工作。
4. 可诊断：所有慢请求必须能定位慢点，不只看总耗时。
5. 严格缓存隔离：provider、mode、targetLang、sourceText、contextMode、contextDigest 不一致不得复用译文。
6. 不裁剪需求：跨仓库依赖不能因为执行成本被省略，只能明确拆分和验收。

## 阶段计划

### P0：跨仓库审计与基线冻结

目标：冻结实现前基线，确认实际源码、现有脏改、当前链路和实测数据。

任务：

1. 确认客户端源码只使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 记录客户端 `git status --short`，区分既有改动和本轮改动。
3. 确认服务端仓库 `kt4-translation-dispatch-service` 当前分支、工作区状态和 worker 现状。
4. 复核输入框 Google、输入框 GPT、历史手动 AI、归档查询四类链路。
5. 固化当前延时基线，作为验收对比。

门禁：

- 未记录工作区状态不得进入实现。
- 不得使用 `/data/Kt/repos/kt4-desktop-client` 作为客户端实现仓库。
- P0 只允许审计与记录，不允许改实现。

### P1：契约与诊断字段设计

目标：先定义客户端和服务端可兼容的请求目的、优先级、上下文模式和分段耗时字段。

任务：

1. 定义客户端 `purpose`：`input_google`、`input_gpt`、`history_manual_ai`、`message_auto_ai`、`send_gate`。
2. 定义上下文模式：`none`、`short_context`、`expanded_context`。
3. 定义缓存 key 组成：provider、mode、targetLang、sourceText、contextMode、contextDigest。
4. 定义客户端分段耗时字段：debounceMs、cacheLookupMs、archiveQueryMs、prepareMs、providerMs、completeMs、totalMs。
5. 定义服务端分段耗时字段：queueWaitMs、providerLatencyMs、billingMs、totalMs。
6. 定义 Google 错误归一化：connect timeout、request timeout、HTTP 非 2xx、JSON parse failed、empty translation。

门禁：

- 字段必须向后兼容，不破坏旧客户端或旧服务端请求。
- 普通用户界面不得展示技术噪音。
- 诊断字段必须能被日志或调试面板读取。

### P2：客户端输入框翻译优化

目标：提升输入框翻译体感，保证状态立即可见、结果稳定、缓存优先。

任务：

1. 输入变更后立即进入轻量处理中态，不等待网络请求真正发出。
2. 保留 latest-only，旧请求返回不得覆盖新输入译文。
3. 同文同 provider 同语言命中缓存时直接返回。
4. Google 通道补齐分段耗时与错误归一化。
5. GPT 输入通道走 AI 润色直译，不携带历史上下文。
6. 回译模式维持高成本提示和处理中状态，不作为默认优化目标。

门禁：

- 连续输入不得出现旧译文闪回。
- 缓存命中目标小于 100ms。
- 不改变右侧 AI 按钮的上下文能力。
- 不影响发送前风控和字符额度校验。

### P3：客户端历史手动翻译优化

目标：降低历史消息手动重翻等待时间，并保留更多上下文能力。

任务：

1. 默认历史手动重翻使用短上下文。
2. 短上下文默认包含目标消息和最近 1 到 2 条关键上下文。
3. 在译文区域操作菜单增加“结合更多上下文重翻”。
4. 扩展上下文模式最多使用 8 条上下文。
5. 手动重翻优先查询可复用译文。
6. 命中缓存时不调用 AI。
7. 失败时保留原消息展示，不留下空白译文条。

门禁：

- 短上下文与扩展上下文缓存不得互相污染。
- 默认点击 AI 重翻不得直接使用 8 条上下文。
- 手动重翻失败不得破坏消息区已有译文和原文展示。
- 历史可复用译文目标返回小于 300ms。

### P4：服务端 AI dispatch 优先级与 worker pool

目标：服务端承接高优先级用户请求，避免自动译文或后台任务堵塞主动操作。

任务：

1. 在服务端仓库建立或补齐关联执行记录。
2. 增加 AI 任务优先级字段，或由 mode/purpose 推导优先级。
3. 将队列拆分为高低优先级消费策略。
4. worker pool 并发数通过配置控制。
5. 低优先级任务不得长期占满所有 worker。
6. 超时、失败、取消必须释放或回滚预占用量。
7. 输出 queueWaitMs、providerLatencyMs、billingMs、totalMs。

门禁：

- 单 worker 配置下功能仍可退化运行。
- 不得重复扣量。
- 高优先级任务在低优先级积压时仍能被消费。
- 500 QPS 只作为后续压测规划，不作为本轮上线硬门槛。

### P5：集成验证与回归

目标：证明优化闭环成立，并且不破坏现有翻译、发送、风控、用量链路。

验证项：

1. 客户端单元测试：翻译预览、Telegram runtime、WhatsApp runtime。
2. 客户端类型检查或项目既有构建检查。
3. 服务端 `go test ./...`。
4. CDP 实测输入框 Google、输入框 GPT、历史手动短上下文、历史手动扩展上下文。
5. 低优先级积压下高优先级 AI 请求的消费验证。
6. 超时、失败、取消场景不重复扣量。

门禁：

- 关键测试通过或明确记录无法执行原因。
- CDP 实测记录必须归档到长程任务文档。
- 所有剩余风险必须写明影响范围和后续处理建议。

### P6：文档收口与交接

目标：形成可追溯交付记录，便于后续接力、部署和回滚。

任务：

1. 更新长程任务执行状态。
2. 记录最终改动文件、测试命令、测试结果。
3. 记录部署或未部署状态。
4. 标注跨仓库提交边界。
5. 如 README 或运维文档需要同步，单独列为后续项，不在本轮隐式扩大范围。

门禁：

- 执行状态不可停留在“进行中”。
- 必须写清是否完成服务端联动。
- 必须写清是否已部署、已编译或仅完成代码。

## 交付物

| 类型 | 路径/仓库 | 说明 |
| --- | --- | --- |
| 需求方案 | `docs/desktop-translation-latency-optimization-requirements-v1.md` | 已锁定。 |
| 分析记录 | `docs/desktop-ai-google-translation-latency-analysis-v1.md` | 已记录实测与链路。 |
| 迭代计划 | `docs/desktop-translation-latency-optimization-iteration-plan-v1.md` | 本文档，已锁定。 |
| 长程任务 | `docs/desktop-translation-latency-optimization-unattended-task-v1.md` | 已创建，待启动执行。 |
| 客户端实现 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` | 实际文件由 P0 审计后确认。 |
| 服务端实现 | `/data/Kt/repos/kt4-translation-dispatch-service` | 只在长程任务明确跨仓库阶段后执行。 |

## 质量验收门槛

### 性能目标

| 场景 | 目标 |
| --- | --- |
| 输入框缓存命中 | 小于 100ms。 |
| 输入框 Google 冷请求 | Google 网络可达时 P50 小于 2s，P95 小于 4s。 |
| 输入框 GPT 润色直译 | P50 小于 3s，P95 小于 6s。 |
| 历史手动短上下文重翻 | P50 小于 4s，P95 小于 8s。 |
| 历史可复用译文 | 小于 300ms。 |

### 功能目标

- 输入框 latest-only 稳定，无旧请求覆盖。
- 历史手动翻译默认短上下文。
- 扩展上下文必须由用户显式触发。
- 缓存 key 严格区分上下文模式和上下文摘要。
- Google 慢或失败时文案简洁，日志可诊断。
- 服务端高优先级任务不会被低优先级长期阻塞。
- 失败、超时、取消不重复扣量。

### 兼容目标

- 不破坏现有 Google 通道。
- 不破坏 GPT 输入通道。
- 不破坏右侧 AI 上下文按钮。
- 不破坏消息区自动译文。
- 不破坏发送前翻译校验、风控和字符用量。
- 旧服务端或单 worker 配置下功能可退化运行。

## 风险与回滚

| 风险 | 影响 | 控制措施 |
| --- | --- | --- |
| Google 公共接口区域波动 | 冷请求耗时不稳定 | 增加错误归一化和分段诊断，不承诺离线毫秒级。 |
| AI worker pool 扩容过大 | 供应商压力或成本上升 | 配置化并发、超时、熔断、低优先级让路。 |
| 短上下文翻译质量下降 | 少量强上下文场景不够准确 | 保留“结合更多上下文重翻”。 |
| 缓存误命中 | 译文复用错误 | contextMode/contextDigest 必须纳入 key。 |
| 跨仓库任务遗漏 | 客户端优化无法完整闭环 | 长程任务必须单独列服务端阶段和门禁。 |

回滚策略：

1. 客户端可回退为原有上下文数量和原有缓存策略。
2. 服务端 worker pool 可配置为 1，恢复串行消费。
3. 优先级字段可保持可选，旧请求按默认优先级处理。
4. 诊断字段只增不破坏，必要时可关闭调试展示。

## 自审结论

- 与原需求一致：覆盖 AI、Google、输入框、历史手动翻译、服务端优先级与 worker pool。
- 可接力：阶段、门禁、交付物、仓库边界和状态入口已明确。
- 对现有功能无预期外破坏：明确禁止改动发送、风控、字符用量、右侧 AI 按钮能力。
- 范围可控：未把 500 QPS、AI 独立计费、Google 付费 API、新代理基础设施纳入本轮硬交付。
- 质量门槛明确：性能、功能、兼容、验证和回滚均有标准。
- 执行状态入口已补齐：当前阶段、下一步、阻塞、状态更新规则已写明。

结论：本迭代计划已锁定，可进入长程无人值守执行文档创建。
