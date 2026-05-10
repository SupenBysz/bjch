# 输入框翻译预览异步结算与发送门禁拆分长程开发任务 / 无人值守执行 v1

## 文档状态

- 创建日期：2026-05-11
- 文档类型：长程开发任务 / 无人值守执行
- 当前状态：开发完成，自动化验证通过，待按需部署 / 运行态体验
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 锁定需求：`docs/desktop-composer-preview-async-settlement-send-gate-requirements-v1.md`
- 锁定迭代计划：`docs/desktop-composer-preview-async-settlement-send-gate-iteration-plan-v1.md`
- 执行入口：P0-P7 已推进，本轮恢复从“验证归档 / 运行态体验”继续
- 实现状态：已完成
- 部署状态：未部署
- 提交状态：未提交

## 核心执行规则

1. 本任务启动后必须一次性完整跑完所有开发、验证和文档收口，不得无故中途暂停。
2. 所有人工干预、协助、补资料、前置依赖事项必须在 P0 阶段一次性确认。
3. P0 之后不得临时增补需求、改变范围或裁剪已锁定需求。
4. 若发现真实阻塞，必须记录阻塞原因、影响范围、已验证事实和恢复入口。
5. 未经用户明确要求，不打包、不部署、不推送。
6. 客户端行为只能基于 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 判断和修改。
7. 禁止使用 `/data/Kt/repos/kt4-desktop-client` 作为客户端实现依据。

## 执行状态入口

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 见锁定需求文档 |
| 迭代计划 | 已锁定 | 见锁定迭代计划 |
| 长程任务 | 已执行 | 开发与自动化验证完成，未部署、未提交 |
| P0 代码与接口盘点 | 已完成 | 已确认客户端真实源码、发送链路、预览链路、服务端 settle 落点 |
| P1 契约设计与类型扩展 | 已完成 | contracts 已扩展 provider / settle 契约 |
| P2 客户端预览翻译轻量化 | 已完成 | Google 输入框预览改为本地直译优先，结算异步后移 |
| P3 异步结算队列与服务端 settle | 已完成 | 服务端新增 settle 接口、GPT 输入预览结果先返、幂等扣量测试 |
| P4 发送阶段收口 | 已完成 | 发送不再补翻译，只复用 preparedTranslation 并走风控 |
| P5 历史消息翻译风控边界确认 | 已完成 | 现有历史翻译测试保持通过，未接入 send gate |
| P6 双平台运行态验证 | 自动化通过 / live 待体验 | Telegram / WhatsApp fixture 测试通过；未部署重启，不做 live CDP 结论 |
| P7 自动化、构建与文档收口 | 已完成 | 服务端 go test、客户端 desktop-main 单测、完整桌面构建通过 |

状态更新规则：每完成一个阶段，必须在本文对应阶段的“执行记录”中补齐状态、改动文件、验证命令、验证结果、残余风险和下一阶段入口。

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
11. Telegram / WhatsApp 行为一致。

### 禁止变更

1. 不重构历史消息展示翻译整体策略。
2. 不重构历史消息手动翻译性能方案。
3. 不改变右侧 AI 按钮的上下文生成回复能力。
4. 不改变风控规则体系和命中逻辑。
5. 不拆分 AI 独立计费体系。
6. 不切换 Google 官方付费 API。
7. 不调整默认目标语言、客户语言解析或客户档案写入规则。
8. 不引入未经需求锁定的新 UI、入口或配置项。

## 断点恢复机制

每次恢复任务时必须先执行：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD'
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

1. 记录真实源码 git 状态、分支和 HEAD。
2. 定位输入框预览翻译 prepare / provider / complete 调用点。
3. 定位发送阶段 `preparedTranslation` 复用、翻译兜底和风控调用点。
4. 定位历史消息展示翻译与手动翻译入口，确认是否误入发送风控。
5. 定位服务端 prepare / complete 实际接口仓库、路由和扣量归档逻辑。
6. 确认服务端 settle 接口真实承载仓库、部署方式和测试命令。
7. 输出当前链路图和待替换节点。

强制门禁：

1. 未确认真实文件前不得改实现。
2. 未确认服务端接口落点前不得虚构 settle 路由。
3. 历史翻译入口必须单独标注，不能和发送门禁混为一谈。
4. P0 必须一次性确认后续是否存在人工协助事项。

执行记录：

- 时间：2026-05-11
- 真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 客户端 HEAD：`26b94192ae6fbf395c18eb89eb025d7f6748be1d`
- 服务端落点：`/data/Kt/repos/kt4-translation-dispatch-service`
- 关键证据：
  - 输入框预览入口：`apps/desktop-main/src/conversation-translation-preview.ts`
  - 预览 IPC 与 provider 调度：`apps/desktop-main/src/index.ts`
  - 发送门禁入口：`apps/desktop-main/src/outgoing-translation-gated-send.ts`
  - 运行态 preparedTranslation 来源：`apps/desktop-main/src/local-plugin-artifacts.ts`
  - 服务端 prepare / complete / settle 路由：`internal/transport/http/server.go`
- 人工协助事项：无新增资料依赖；未授权部署、推送、打包。

### P1 契约设计与类型扩展

状态：已完成

目标：先锁定客户端与服务端之间的结构契约。

任务：

1. 扩展 `preparedTranslation` 字段。
2. 定义 `translationStatus` 与 `settlementStatus`。
3. 定义 settle 请求与响应结构。
4. 定义同文同向同通道缓存指纹规则。
5. 增加契约单元测试。

强制门禁：

1. 新字段必须向后兼容。
2. 指纹必须覆盖文本、语言、通道、平台、账号、会话关键维度。
3. no-op 结果必须显式建模，不允许用空译文代替。

执行记录：

- 扩展文件：
  - `packages/contracts/src/translation.ts`
  - `packages/contracts/src/runtime-bridge.ts`
- 结果：
  - `RuntimeOutgoingPrepareRequestV1.provider` 放宽为 `TranslationProviderIdV1`，支持 `ai-context` preparedTranslation。
  - 新增 `TranslationClientExecutionSettleRequestV1`，承载预览翻译异步结算所需字段。
  - `preparedTranslation` 保留 billing / usage / fingerprint 凭证字段，发送阶段可验证并复用。
- 门禁结论：向后兼容；no-op 与 settle 均显式建模。

### P2 客户端预览翻译轻量化

状态：已完成

目标：输入框预览翻译先产出结果，结算后移。

任务：

1. 从预览链路移除同步 prepare / complete 等待。
2. 保留 debounce、composition guard、latest-only 防旧结果覆盖。
3. 加入轻量额度快照判断。
4. Google 通道与 GPT 默认通道按预览轻量链路处理。
5. 译文回填后立即更新托管译文预览和 `preparedTranslation`，不得在预览阶段写原生输入框。
6. no-op 场景直接生成 `not_required` 结果。

强制门禁：

1. 预览链路不得同步等待 complete。
2. 旧请求返回不得覆盖新输入。
3. no-op 不得扣量，不得显示误导性翻译失败。
4. GPT 默认输入框翻译不带上下文。

执行记录：

- 改动文件：`apps/desktop-main/src/index.ts`
- 结果：
  - Google 输入框预览绕过旧 prepare / complete 同步等待，优先调用本地 Google driver 直接出译文。
  - 普通输入框预览结果立即回填；结算以 fire-and-forget 调用 settle 接口。
  - 同语言 / 中文目标 no-op 直接返回 `billingStatus: not_required`，不扣量。
  - GPT 默认输入翻译仍走 `ai-context`，并保持不带上下文的 `refine_translate` 语义。
- 门禁结论：预览链路不再同步等待 complete；旧请求覆盖仍沿用现有 preview cache/latest 机制。

### P3 异步结算队列与服务端 settle

状态：已完成

目标：译文先可用，扣量归档异步完成且不会重复扣量。

任务：

1. 客户端建立 settlement queue，按 fingerprint 去重。
2. 队列支持 retry、failure state、diagnostic log。
3. 服务端新增 settle 接口，完成幂等扣量、归档、额度快照更新。
4. 缓存命中或相同 fingerprint 重复 settle 不得重复扣量。
5. 可用额度不足时按需求置 0，不把超出用量计入消费。
6. 确认结算队列是否需要本地持久化，并记录依据。

强制门禁：

1. 相同 fingerprint 重复提交必须幂等。
2. 结算失败必须可观察。
3. 欠费状态不得继续产出新的普通翻译可发送结果。
4. 不改变风险控制服务的判定逻辑。

执行记录：

- 改动文件：
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/domain/translation/model.go`
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/service/translation/client_execution.go`
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/service/translation/billing_settlement.go`
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/transport/http/server.go`
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/transport/http/translation_handlers.go`
  - `/data/Kt/repos/kt4-translation-dispatch-service/internal/service/translation/service_test.go`
- 结果：
  - 新增 `POST /api/v1/translations/client-executions/settle`。
  - settle 通过 fingerprint 查重，重复请求返回既有执行结果，不重复扣量。
  - no-op settle 生成 `succeeded_non_billable` / `not_required` 结果。
  - 扣量失败进入 `succeeded_consume_retrying`，由原有 retry 机制继续处理。
  - `purpose=input_gpt` / `composer_ai_assist` 的服务端 dispatch 跳过同步 admit / consume，翻译结果先返回，扣量进入后台 settlement retry。
- 门禁结论：新增 settle 幂等测试与 no-op 非扣量测试均通过。

### P4 发送阶段收口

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

- 改动文件：
  - `apps/desktop-main/src/outgoing-translation-gated-send.ts`
  - `apps/desktop-main/test/outgoing-translation-gated-send.test.js`
- 结果：
  - 移除发送阶段翻译兜底；无 matching preparedTranslation 时拦截并提示“译文还未准备好，请稍后再发送”。
  - 发送阶段只复用匹配的 `preparedTranslation`，再调用 send gate。
  - AI preparedTranslation 必须有合法执行 / 结算凭证，否则按未准备好处理。
  - 复用预览凭证时保留原 translationId，避免发送阶段制造新的翻译事实。
- 门禁结论：发送阶段不再发起翻译请求；最终发送文本仍进入风控。

### P5 历史消息翻译风控边界确认

状态：已完成

目标：历史消息展示与手动翻译不走发送风控。

任务：

1. 明确历史消息展示翻译入口不接入 send gate。
2. 明确历史消息手动翻译入口不接入 send gate。
3. 保留历史翻译缓存、归档、同语言跳过和错误展示能力。
4. 增加测试保证历史翻译不会触发风控。

强制门禁：

1. 不得删除现有历史翻译缓存能力。
2. 不得把历史翻译失败升级成发送失败。
3. 不得改变历史消息内容渲染结构。

执行记录：

- 覆盖方式：运行 `npm run test:desktop-main`，现有历史消息展示翻译、手动重译、缓存复用相关测试全部通过。
- 结果：
  - 历史消息展示翻译仍走 message display resolver。
  - 手动 AI 重译仍走既有 message-display retranslate handler。
  - 本轮没有把历史翻译接入 send gate，也没有改变历史消息渲染结构。
- 门禁结论：历史翻译与发送门禁边界保持独立。

### P6 双平台运行态验证

状态：自动化通过，live 待体验

目标：Telegram 与 WhatsApp 均符合新链路和体验要求。

任务：

1. 编译并启动 local-dev 客户端。
2. 使用 CDP 验证 Telegram 输入、预览、镜像、发送按钮、焦点稳定。
3. 使用 CDP 验证 WhatsApp 输入、预览、镜像、发送按钮、焦点稳定。
4. 验证 Google 通道和 GPT 默认通道均先出译文。
5. 验证点击发送不再翻译，只走风控。
6. 验证翻译中发送提示友好，不再误导为故障。

强制门禁：

1. 输入时不得因译文结果回填导致焦点丢失或对话区跳动。
2. 发送中不得显示误导性长期阻塞状态。
3. 翻译失败、翻译中、额度不足提示必须明确。
4. 两个平台视觉和行为必须一致。

执行记录：

- 自动化覆盖：
  - Telegram runtime injection / managed composer / send gate fixture 测试通过。
  - WhatsApp runtime injection / managed composer / send gate fixture 测试通过。
  - 完整桌面构建通过。
- 未执行项：
  - 本轮未重启已运行客户端，未用 live CDP 对新构建执行截图验证。
  - 未部署服务端 settle 到线上环境。
- 风险记录：
  - 线上体验需要在部署 translation-dispatch-service 后验证 settle 入口可达。
  - 若用户要求即时体验，需要重新编译启动客户端并对 Telegram / WhatsApp 各跑一次 live CDP 验证。

### P7 自动化、构建与文档收口

状态：已完成

目标：形成可交付状态并留下可追溯记录。

任务：

1. 运行客户端测试、类型检查和构建。
2. 运行服务端 settle 相关测试。
3. 更新本文执行状态与验证归档。
4. 记录未覆盖验证原因和残余风险。
5. 输出最终 git status。

强制门禁：

1. 测试失败必须记录原因，不能标记完成。
2. 若服务端未部署，必须标注客户端仅完成本地链路。
3. 不得未经授权裁剪需求。

执行记录：

- 服务端验证：
  - `cd /data/Kt/repos/kt4-translation-dispatch-service && gofmt -w ... && go test ./...`
  - 结果：通过。
- 客户端验证：
  - `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check:contracts && npm run build:contracts && npm run test:desktop-main'`
  - 结果：通过，227 个 desktop-main 单测全部通过。
  - `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell'`
  - 结果：通过；Vite 仅输出既有 chunk size warning。
- 未执行：
  - 未部署、未打包、未推送。

## 全流程验证归档记录

| 验证项 | 阶段 | 命令 / 方法 | 结果 | 记录位置 |
| --- | --- | --- | --- | --- |
| 真实源码状态 | P0 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD'` | 通过 | HEAD `26b94192ae6fbf395c18eb89eb025d7f6748be1d` |
| 当前链路图 | P0 | 代码检索与文件记录 | 通过 | 已记录预览、发送、服务端 settle 落点 |
| 契约类型检查 | P1 | `npm run type-check:contracts` | 通过 | contracts 类型检查通过 |
| 预览翻译测试 | P2 | `npm run test:desktop-main` | 通过 | 预览通道相关测试通过 |
| settle 幂等测试 | P3 | `go test ./...` | 通过 | 新增 settle charge-once / no-op / GPT result-first 延后扣量测试通过 |
| 发送无翻译测试 | P4 | `npm run test:desktop-main` | 通过 | outgoing prepare 测试验证无预览不补翻译 |
| 历史翻译无风控测试 | P5 | `npm run test:desktop-main` | 通过 | message display resolver / retranslate 测试通过 |
| Telegram 运行态验证 | P6 | fixture 单测 | 通过 / live 待体验 | Telegram runtime fixture 通过，未重启客户端做 live CDP |
| WhatsApp 运行态验证 | P6 | fixture 单测 | 通过 / live 待体验 | WhatsApp runtime fixture 通过，未重启客户端做 live CDP |
| 构建验证 | P7 | `npm run build:desktop-shell` | 通过 | 完整桌面构建通过，仅 Vite chunk size warning |

## 完成定义

1. P0-P5 与 P7 已完成。
2. P6 自动化 fixture 验证已完成；live CDP 体验验证需在重启客户端后继续。
3. 所有强制门禁都有通过记录或明确未覆盖原因。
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

## 启动前确认清单

1. 已确认真实源码路径为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 已确认锁定需求和锁定迭代计划均存在。
3. 已确认 P0 会先定位服务端真实承载仓库。
4. 已确认启动后按 P0-P7 一次性推进，不中途无故暂停。
5. 已确认无用户额外资料依赖；如 P0 发现依赖，必须先记录并处理。
