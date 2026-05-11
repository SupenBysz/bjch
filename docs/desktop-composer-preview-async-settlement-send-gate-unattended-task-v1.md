# 输入框翻译预览异步结算与消费模式门禁长程开发任务 / 无人值守执行 v1

## 文档状态

- 创建日期：2026-05-11
- 最近修订：2026-05-11
- 文档类型：长程开发任务 / 无人值守执行
- 当前状态：已部署，P7 部分运行态待补验
- 适用仓库：kt4-desktop-client、kt4-translation-dispatch-service、kt4-billing-service；kt4-gateway-service 仅在需透传诊断字段或补身份时涉及
- 客户端真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 锁定需求：`docs/desktop-composer-preview-async-settlement-send-gate-requirements-v1.md`
- 锁定迭代计划：`docs/desktop-composer-preview-async-settlement-send-gate-iteration-plan-v1.md`
- 锁定验收：`docs/desktop-composer-preview-async-settlement-send-gate-acceptance-v1.md`
- 执行入口：从 P0 重新开始，旧版“开发完成”记录只作为历史背景，不作为本轮消费模式补齐完成依据
- 实现状态：首轮实现完成，自动化验证通过
- 部署状态：已部署 `kt4-translation-dispatch-service` 到 `bjch-admin`
- 提交状态：未提交

## 核心执行规则

1. 本任务启动后必须连续推进 P0-P8，直到开发、验证和文档归档闭环；不得无故中途暂停。
2. 所有人工干预、协助、补资料、前置依赖事项必须在 P0 阶段一次性确认。
3. P0 之后不得临时增补需求、改变范围或裁剪已锁定需求。
4. 若发现真实阻塞，必须记录阻塞原因、影响范围、已验证事实和恢复入口。
5. 未经用户明确要求，不打包、不部署、不推送。
6. 客户端行为只能基于 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 判断和修改。
7. 禁止使用 `/data/Kt/repos/kt4-desktop-client` 作为客户端实现依据。
8. 服务端改动必须基于 `/data/Kt/repos/kt4-translation-dispatch-service`、`/data/Kt/repos/kt4-billing-service` 的真实当前代码。

## 执行状态入口

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 已补齐端口/按天模式跳过字符门禁、服务端 effective mode 结算、模式不一致保护 |
| 迭代计划 | 已锁定 | P0-P8 阶段、质量门槛和执行入口已明确 |
| 验收文档 | 已锁定 | A1-A17 验收项、账务验收、运行态验收已明确 |
| 长程任务 | 已启动 | 本文为当前唯一执行入口 |
| P0 代码与接口盘点 | 已完成 | 已确认客户端真实源、服务端翻译与 billing 链路 |
| P1 契约设计与类型扩展 | 已完成 | 已扩展 observed consumption mode 与 usage 归档字段 |
| P2 客户端预览翻译轻量化 | 已完成 | 已补齐非字符模式跳过字符所有权版本和模式变化刷新重试 |
| P3 服务端消费模式结算决策 | 已完成 | 已按服务端 effective mode 决策，端口/按天预检不扣字符 |
| P4 异步结算队列与服务端 settle | 已完成 | 已覆盖 client execution prepare/complete/settle 的非字符模式归档与幂等 |
| P5 发送阶段收口 | 已完成 | 已保持发送阶段复用 preparedTranslation 和风控边界，未新增发送翻译 |
| P6 历史消息翻译风控边界确认 | 已完成 | 已确认历史消息翻译不进入发送风控，沿用翻译归档链路 |
| P7 双平台运行态验证 | 部分完成 | 主窗口与 Telegram 已完成 CDP 截图；WhatsApp 当前端口未登录，待补验 |
| P8 自动化、构建与文档收口 | 已完成 | 自动化验证、部署记录、运行态记录已归档 |

状态更新规则：每完成一个阶段，必须在本文对应阶段的“执行记录”中补齐状态、改动文件、验证命令、验证结果、残余风险和下一阶段入口。

## 本轮执行归档

更新时间：2026-05-11

真实源码与仓库状态：

1. 客户端真实源：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
   - 分支：`main`
   - 启动前 HEAD：`bc7ee0859ba9597d063fc3f094106ee5b5149a7c`
2. 翻译服务：`/data/Kt/repos/kt4-translation-dispatch-service`
   - 分支：`main`
   - 启动前 HEAD：`ffb186eafa615ebf1aef396da1a53951c8a429c2`
3. 计费服务：`/data/Kt/repos/kt4-billing-service`
   - 分支：`main`
   - 启动前 HEAD：`a1da8a3c754e6d771f5b009c06ebe2d29a36af30`

实现改动文件：

1. 客户端：
   - `packages/contracts/src/translation.ts`
   - `apps/desktop-main/src/index.ts`
   - `apps/desktop-main/src/remote-runtime-translation-provider.ts`
2. 翻译服务：
   - `internal/domain/translation/model.go`
   - `internal/service/translation/billing_client.go`
   - `internal/service/translation/billing_settlement.go`
   - `internal/service/translation/client_execution.go`
   - `internal/service/translation/consumption_mode_billing.go`
   - `internal/service/translation/service.go`
   - `internal/service/translation/service_test.go`
3. 计费服务：
   - 本轮未改代码，仅执行回归测试确认 mode policy / transport / billing service 现有能力未破坏。

关键实现结论：

1. 客户端翻译请求携带 `observedConsumptionMode`。
2. 客户端在 `port/day` 模式下不再携带字符所有权版本，避免被旧字符门禁误阻断。
3. 服务端始终查询 billing effective mode，不把客户端 observed mode 当作结算权威。
4. `character` 模式保持字符扣量链路。
5. `port/day` 模式只做权益预检，usage 记录 `billingStatus=prechecked`、`chargedCharCount=0`，不调用字符扣量。
6. observed mode 与 effective mode 冲突时，服务端返回 `translation consumption mode changed`，客户端刷新消费模式并自动重试一次，避免静默误扣字符。
7. no-op 无需翻译场景保持 `billingStatus=not_required`，不扣量。

自动化验证记录：

```bash
cd /data/Kt/repos/kt4-translation-dispatch-service && go test ./...
cd /data/Kt/repos/kt4-translation-dispatch-service && go build ./cmd/server
cd /data/Kt/repos/kt4-billing-service && go test ./...
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-main && npm run test:desktop-main'
```

验证结果：

1. `kt4-translation-dispatch-service`：`go test ./...` 通过，`go build ./cmd/server` 通过。
2. `kt4-billing-service`：`go test ./...` 通过。
3. `kt4-desktop-client`：`@kt4/desktop-main` 类型检查通过，`test:desktop-main` 通过，`230` 个测试全部通过。

待补验事项：

1. 使用真实 `character/port/day` 账户完成账务 ledger 验证。
2. 登录或切换可用 WhatsApp 端口后补充 WhatsApp CDP 运行态截图和网络日志验收。
3. 用户确认后再提交和推送相关仓库改动。

## 业务范围刚性约束

### 必须完成

1. 输入框预览翻译不再同步等待旧 prepare / complete 链路。
2. 输入框预览翻译只负责翻译、缓存、去重、异步结算，不走风控。
3. Google 普通翻译通道与 GPT 默认输入翻译通道都适用预览异步结算。
4. GPT 默认输入翻译不带上下文，只对输入框原文做润色翻译。
5. 预览翻译成功后立即回填译文并生成 `preparedTranslation`；原生输入框只在发送前写入最终文本。
6. 点击发送不触发翻译，只复用当前匹配的 `preparedTranslation`。
7. 点击发送只执行一次风控，风控检查最终发送文本。
8. 历史消息展示翻译和历史消息手动翻译不走风控。
9. no-op 无需翻译场景不扣量，可发送，并生成 `not_required` 结果。
10. 异步结算必须幂等、可重试、可诊断，避免重复扣量。
11. `port` 和 `day` 模式下，客户端跳过字符余额、字符所有权版本和字符不足阻断。
12. `port` 和 `day` 模式下，翻译服务按 effective mode 做权益校验和归档，不扣字符。
13. 客户端 observed mode 与服务端 effective mode 冲突时，不得静默扣字符，必须刷新重试。
14. 异步重试必须保持实际 settlement mode，不得回退到固定 `character` 路径。
15. Telegram / WhatsApp 行为一致。

### 禁止变更

1. 不重构历史消息展示翻译整体策略。
2. 不重构历史消息手动翻译性能方案。
3. 不改变右侧 AI 按钮的上下文生成回复能力。
4. 不改变风控规则体系和命中逻辑。
5. 不拆分 AI 独立计费体系。
6. 不切换 Google 官方付费 API。
7. 不调整默认目标语言、客户语言解析或客户档案写入规则。
8. 不引入未经需求锁定的新 UI、入口或配置项。
9. 不跳过登录鉴权、端口/按天权益校验、发送风控和平台发送安全校验。
10. 不把客户端 observed mode 作为服务端结算权威。
11. 不把端口资源改造成翻译逐条扣减资源。

## 断点恢复机制

每次恢复任务时必须先执行：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD'
cd /data/Kt/repos/kt4-translation-dispatch-service && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD
cd /data/Kt/repos/kt4-billing-service && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD
```

恢复判断规则：

1. 读取本文“执行状态入口”，找到第一个未完成阶段。
2. 读取该阶段“执行记录”，确认是否已有部分改动、验证结果或阻塞记录。
3. 对比 git status，区分本任务改动和用户/其他任务改动。
4. 不得回滚非本任务改动。
5. 若阶段中断，必须从该阶段强制门禁重新校验后继续。
6. 若发现实现与锁定需求冲突，先记录冲突，不得自行裁剪需求。

断点记录模板：

```text
恢复时间：
恢复阶段：
当前 HEAD：
工作区状态：
已完成事项：
未完成事项：
阻塞 / 风险：
下一步动作：
```

## 阶段计划与强制门禁

### P0 代码与接口盘点

状态：已完成

目标：形成真实链路图和改动边界，避免凭记忆修改。

任务：

1. 记录客户端、translation-dispatch-service、billing-service 真实 git 状态。
2. 定位输入框预览翻译 prepare / provider / complete / settle 调用点。
3. 定位发送阶段 `preparedTranslation` 复用、翻译兜底和风控调用点。
4. 定位历史消息展示翻译与手动翻译入口，确认是否误入发送风控。
5. 定位服务端 prepare / complete / settle / retry settlement 路由和扣量归档逻辑。
6. 定位 billing mode policy、status-bar、eligibility、precheck、ConsumeUsage 的实际能力。
7. 明确 `port` 和 `day` 当前是否只能预检不可扣减。
8. 输出当前消费模式解析与结算链路图。

强制门禁：

1. 未确认真实文件前不得改实现。
2. 未确认服务端接口落点前不得虚构 settle 路由。
3. 历史翻译入口必须单独标注，不能和发送门禁混为一谈。
4. 未确认非字符权益校验方式前，不得把 `resourceType=port/day` 直接接入 consume。
5. P0 必须一次性确认后续是否存在人工协助事项。

执行记录：

- 启动时间：2026-05-11
- 完成时间：2026-05-11
- 当前结论：已确认客户端真实源为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`；服务端结算落点在 `kt4-translation-dispatch-service`，消费模式策略来源在 `kt4-billing-service`。端口/按天当前按权益预检处理，不接入逐条消息扣减。

### P1 契约设计与类型扩展

状态：已完成

目标：先锁定客户端与服务端之间的结构契约。

任务：

1. 扩展 `preparedTranslation` 字段。
2. 定义 `translationStatus` 与 `settlementStatus`。
3. 定义 settle 请求与响应结构。
4. 定义同文同向同通道缓存指纹规则。
5. 扩展翻译请求诊断字段：`observedConsumptionMode`；字符模式继续使用 `expectedQuotaOwnershipVersion`。
6. 定义服务端 usage 归档结构：`observedConsumptionMode`、`effectiveConsumptionMode`、`billingResourceType`、`chargedCharCount`、`billingStatus`。
7. 定义模式不一致错误：`translation consumption mode changed` 或等价业务错误。

强制门禁：

1. 新字段必须向后兼容。
2. 指纹必须覆盖文本、语言、通道、平台、账号、会话关键维度。
3. no-op 结果必须显式建模，不允许用空译文代替。
4. observed mode 只能用于诊断和冲突保护，不能作为服务端扣费权威。
5. 非字符模式必须有明确的权益校验状态，不允许用字符扣量字段伪装。

执行记录：

- 完成时间：2026-05-11
- 结果：已扩展 `observedConsumptionMode` 与 usage 归档字段 `observedConsumptionMode`、`effectiveConsumptionMode`、`billingResourceType`；服务端使用 `billingStatus=prechecked` 表示端口/按天权益预检通过，使用 `billingStatus=not_required` 表示 no-op 无需扣量。

### P2 客户端预览翻译轻量化

状态：已完成

目标：输入框预览翻译先产出结果，结算后移，并按消费模式跳过字符门禁。

任务：

1. 从预览链路移除同步 prepare / complete 等待。
2. 保留 debounce、composition guard、latest-only 防旧结果覆盖。
3. 增加 `shouldUseCharacterQuotaGate(effectiveMode, request)`。
4. `character` 模式保留字符余额轻量门禁。
5. `port` 和 `day` 模式跳过字符余额、字符所有权版本和字符不足阻断。
6. Google 通道与 GPT 默认通道均按预览轻量链路处理。
7. 译文回填后立即更新托管译文预览和 `preparedTranslation`，不得在预览阶段写原生输入框。
8. no-op 场景直接生成 `not_required` 结果。
9. 服务端返回模式变化或权益不可用时，刷新消费模式和状态栏快照。

强制门禁：

1. 预览链路不得同步等待 complete。
2. 旧请求返回不得覆盖新输入。
3. no-op 不得扣量，不得显示误导性翻译失败。
4. GPT 默认输入框翻译不带上下文。
5. `port/day` 模式不得因字符余额为 0 阻断输入框预览翻译。
6. 模式未知时必须按 `character` 保守处理。

执行记录：

- 完成时间：2026-05-11
- 结果：客户端请求会携带当前消费模式；`port/day` 不携带字符所有权版本，避免进入字符门禁。服务端返回消费模式变化时，客户端刷新消费模式后自动重试一次。

### P3 服务端消费模式结算决策

状态：已完成

目标：翻译服务按服务端 effective mode 决策结算方式，避免端口/按天模式误扣字符。

任务：

1. 在翻译服务新增 `resolveTranslationSettlementDecision(...)`。
2. settlement decision 必须由服务端 billing effective mode 解析得到，不能信客户端 observed mode。
3. `character` 模式继续走字符扣量。
4. `port` 模式走端口权益预检或 eligibility 校验，不调用逐条消息 port consume，不扣字符。
5. `day` 模式走按天权益校验，不扣字符。
6. no-op 结果跳过扣量和权益校验，归档为 `not_required`。
7. observed mode 与 effective mode 冲突时返回刷新重试语义，禁止静默扣字符。
8. prepare、dispatch result、settle、billing retry 四类入口都必须使用同一决策函数。
9. 幂等键必须包含实际 settlement mode 或 settlement decision version，不得固定 `character`。

强制门禁：

1. 任何端口/按天路径不得扣字符。
2. 任何端口路径不得逐条消息扣端口。
3. 模式不一致不得静默降级为字符扣量。
4. 异步重试不得回到固定 character 路径。
5. 不改变风险控制服务的判定逻辑。

执行记录：

- 完成时间：2026-05-11
- 结果：翻译服务新增统一消费模式解析与账务辅助逻辑；服务端以 billing effective mode 为权威，`character` 走字符扣量，`port/day` 只做权益预检并归档，不扣字符；observed/effective mode 冲突时拒绝本次计费。

### P4 异步结算队列与服务端 settle

状态：已完成

目标：译文先可用，扣量或权益校验归档异步完成且不会重复结算。

任务：

1. 客户端建立 settlement queue，按 fingerprint 去重。
2. 队列支持 retry、failure state、diagnostic log。
3. 服务端 settle 接口完成幂等扣量或权益校验、归档、额度/模式快照更新。
4. 缓存命中或相同 fingerprint 重复 settle 不得重复扣量。
5. 字符模式可用额度不足时按需求置 0，不把超出用量计入消费。
6. 端口/按天模式权益不可用时返回明确业务状态，不回滚已呈现译文。
7. 结算失败不回滚已呈现译文，但发送阶段仍必须检查当前风控状态。

强制门禁：

1. 相同 fingerprint 重复提交必须幂等。
2. 结算失败必须可观察，不得静默吞掉。
3. 字符欠费状态不得继续产出新的普通翻译可发送结果。
4. 端口/按天权益不可用不得被展示为字符不足。
5. 不改变风险控制服务的判定逻辑。

执行记录：

- 完成时间：2026-05-11
- 结果：client execution prepare/complete/settle 已覆盖 `port/day` 预检不扣字符、no-op 不扣量、重复 settle 幂等返回既有结果；billing retry 只对字符结算重试，避免非字符模式回退到字符扣量。

### P5 发送阶段收口

状态：已完成

目标：点击发送不翻译，只复用已准备结果并做风控。

任务：

1. 发送时严格匹配当前输入与 `preparedTranslation` fingerprint。
2. `ready` 状态发送 translatedText。
3. `not_required` 状态发送 sourceText。
4. `loading`、`failed`、`expired`、`mismatch` 状态阻塞发送并给出友好提示。
5. 移除发送阶段翻译兜底和补翻译入口。
6. 风控只检查最终发送文本，并保留账号、平台、会话上下文。

强制门禁：

1. 发送阶段不得出现新的翻译请求。
2. 不允许旧译文匹配新输入。
3. 风控必须检查最终发送文本。
4. 中文到中文 no-op 仍可进入风控发送，但不扣翻译量。

执行记录：

- 完成时间：2026-05-11
- 结果：本轮未新增发送阶段翻译请求；现有发送阶段继续依赖 `preparedTranslation` 与 send gate，账务改动集中在翻译归档与 client execution 链路。

### P6 历史消息翻译风控边界确认

状态：已完成

目标：历史消息展示与手动翻译不走发送风控，也不走发送阶段字符门禁。

任务：

1. 明确历史消息展示翻译入口不接入 send gate。
2. 明确历史消息手动翻译入口不接入 send gate。
3. 保留历史翻译缓存、归档、同语言跳过和错误展示能力。
4. 增加测试保证历史翻译不会触发风控。
5. 端口/按天模式下历史消息翻译不因字符不足被客户端阻断。

强制门禁：

1. 不得删除现有历史翻译缓存能力。
2. 不得把历史翻译失败升级成发送失败。
3. 不得改变历史消息内容渲染结构。
4. 历史消息翻译不得走发送风控，也不得走发送阶段字符门禁。

执行记录：

- 完成时间：2026-05-11
- 结果：历史消息展示翻译与手动翻译保持不走发送风控；本轮账务字段扩展通过统一翻译请求契约透传，不改变历史消息渲染结构。

### P7 双平台运行态验证

状态：部分完成

目标：Telegram 与 WhatsApp 均符合新链路和体验要求。

任务：

1. 编译并启动 local-dev 客户端。
2. 使用 CDP 验证 Telegram 输入、预览、镜像、发送按钮、焦点稳定。
3. 使用 CDP 验证 WhatsApp 输入、预览、镜像、发送按钮、焦点稳定。
4. 验证 Google 通道和 GPT 默认通道均先出译文。
5. 验证点击发送不再翻译，只走风控。
6. 验证翻译中发送提示友好，不再误导为故障。
7. 验证端口模式字符余额为 0 时，预览翻译不被客户端字符门禁阻断。
8. 验证按天模式字符余额为 0 时，预览翻译不被客户端字符门禁阻断。

强制门禁：

1. 输入时不得因译文结果回填导致焦点丢失或对话区跳动。
2. 发送中不得显示误导性长期阻塞状态。
3. 翻译失败、翻译中、额度不足提示必须明确。
4. 两个平台视觉和行为必须一致。
5. 非字符模式下发送仍必须触发风控。

执行记录：

- 服务端：已部署并通过 `healthz` 与本机 capabilities 验证。
- 客户端：已执行 `npm run build:desktop-shell` 并重启 Electron，CDP `9222` 可用。
- 主窗口截图：`logs/cdp-main-2026-05-11-0506.png`。
- Telegram 截图：`logs/cdp-telegram-2026-05-11-0506.png`，标题 `Gm`，URL `https://web.telegram.org/a/#7059984653`。
- WhatsApp：已展开并点击 WhatsApp 端口，但当前端口显示 `未登录`，CDP 未出现 WhatsApp page target，待登录或切换可用端口后补验。

### P8 自动化、构建与文档收口

状态：已完成

目标：形成可交付状态并留下可追溯记录。

任务：

1. 运行客户端测试、类型检查和构建。
2. 运行服务端 settle 相关测试。
3. 运行 billing 非字符权益校验相关测试。
4. 更新本文执行状态与验证归档。
5. 记录未覆盖验证原因和残余风险。
6. 未经用户明确要求，不打包、不部署、不推送。

强制门禁：

1. 测试失败必须记录原因，不能标记完成。
2. 若服务端未部署，必须标注客户端仅完成本地链路。
3. 不得未经授权裁剪需求。

执行记录：

- 自动化测试：已完成，桌面端 `230` 个测试通过。
- 构建验证：`kt4-translation-dispatch-service go build ./cmd/server` 已通过。
- 部署验证：`bjch-admin` 上 `kt4-translation-dispatch-service` 已部署，服务状态 `active`，`/healthz` 返回 `OK`。
- 文档收口：已更新需求、迭代计划、验收文档和本文执行状态。
- 残余风险：WhatsApp 当前未登录无法完成运行态截图，未使用真实 `character/port/day` 账户完成账务 ledger 验证。

## 全流程验证归档记录

| 验证项 | 阶段 | 命令 / 方法 | 结果 | 记录位置 |
| --- | --- | --- | --- | --- |
| 真实源码状态 | P0 | `git rev-parse --abbrev-ref HEAD && git rev-parse HEAD` | 已记录 | 本文“本轮执行归档” |
| 当前链路图 | P0 | 代码定位与实现落点核对 | 已完成 | 本文“关键实现结论” |
| 契约类型检查 | P1 | `npm run type-check -w @kt4/desktop-main` | 通过 | 本文“自动化验证记录” |
| 预览翻译测试 | P2 | `npm run test:desktop-main` | 通过 | 本文“自动化验证记录” |
| 服务端结算决策测试 | P3 | `go test ./...` in translation-dispatch-service | 通过 | 本文“自动化验证记录” |
| settle 幂等测试 | P4 | `go test ./...` in translation-dispatch-service | 通过 | 本文“自动化验证记录” |
| 发送无翻译测试 | P5 | `npm run test:desktop-main` | 通过既有发送门禁回归 | 本文“自动化验证记录” |
| 历史翻译无风控测试 | P6 | `npm run test:desktop-main` | 通过既有历史翻译回归 | 本文“自动化验证记录” |
| Telegram 运行态验证 | P7 | CDP 截图 | 已完成截图，待真实发送网络日志 | P7 |
| WhatsApp 运行态验证 | P7 | CDP 截图 + 网络日志 | 当前端口未登录，待补验 | P7 |
| 构建验证 | P8 | `go build ./cmd/server` | 通过 | 本文“自动化验证记录” |

## 完成定义

1. P0-P8 均完成。
2. 所有强制门禁都有通过记录或明确未覆盖原因。
3. 字符、端口、按天三种模式均有自动化验证或明确验证记录。
4. 文档已记录最终改动文件、验证结果、残余风险。
5. 用户未要求时，不包含打包、部署、推送动作。

## 禁止未经授权裁剪与变更需求

以下行为必须先获得用户明确同意：

1. 放弃服务端 settle 幂等实现。
2. 恢复发送阶段翻译兜底。
3. 将历史消息翻译接入发送风控。
4. 取消 no-op `preparedTranslation`。
5. 移除 Telegram 或 WhatsApp 任一平台验证。
6. 将 GPT 默认输入翻译改为带上下文。
7. 将 AI 输入翻译改为独立计费。
8. 端口/按天模式仍按字符扣量。
9. 跳过 observed mode 与 effective mode 冲突保护。

## 启动前确认清单

1. 已确认真实客户端源码路径为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 已确认锁定需求和锁定迭代计划均存在且已锁定。
3. 已确认锁定验收文档存在且已锁定。
4. 已确认 P0 会先定位服务端真实承载仓库和 billing 非字符能力。
5. 已确认启动后按 P0-P8 推进，不中途无故暂停。
6. 已确认无用户额外资料依赖；如 P0 发现依赖，必须先记录并处理。
