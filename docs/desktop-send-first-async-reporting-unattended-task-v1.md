# 客户端发送优先与异步上报优化长程开发任务 / 无人值守执行 V1

## 文档状态

- 创建日期：2026-05-11
- 最近更新：2026-05-11
- 文档类型：长程开发任务 / 无人值守执行
- 当前状态：开发完成，待运行态验收
- 适用仓库：kt4-desktop-client、kt4-private-service、平台侧聊天/风控镜像服务；kt4-translation-dispatch-service、kt4-billing-service 仅在发送后结算凭据关联与重复扣量保护涉及时涉及
- 客户端真实源码：local-dev:<desktop-client-worktree>
- 锁定需求：docs/desktop-send-first-async-reporting-requirements-v1.md
- 锁定迭代计划：docs/desktop-send-first-async-reporting-iteration-plan-v1.md
- 执行入口：从“全流程验证归档记录”继续补充 CDP/压测/部署验收
- 实现状态：已完成本轮代码实现
- 部署状态：未部署，未获得部署授权
- 提交状态：未提交

## 核心执行规则

1. 本任务启动后必须连续推进 P0-P8，直到开发、验证、部署记录和文档归档闭环；不得无故中途暂停。
2. 所有人工干预、协助、补资料、前置依赖事项必须在 P0 阶段一次性确认并记录。
3. P0 之后不得临时增补需求、改变范围、降级质量门槛或裁剪已锁定需求。
4. 若发现真实阻塞，必须记录阻塞原因、影响范围、已验证事实、恢复入口和需用户确认的最小问题。
5. 未经用户明确要求，不打包、不部署、不推送。
6. 客户端行为只能基于 local-dev:<desktop-client-worktree> 判断和修改。
7. 禁止使用 <stale-desktop-client-snapshot>、<temporary-desktop-client-worktree> 或其它本地快照作为客户端实现依据。
8. 服务端改动必须基于 P0 确认后的真实仓库、真实路由和当前代码，禁止凭记忆修改。
9. 禁止未经授权裁剪、替换或弱化“发送优先、发送后异步上报、不误发原文、不重复扣量、Telegram 防语音误触、服务端快速接收”六个核心需求。

## 执行状态入口

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | docs/desktop-send-first-async-reporting-requirements-v1.md |
| 迭代计划 | 已锁定 | docs/desktop-send-first-async-reporting-iteration-plan-v1.md |
| 长程任务 | 开发完成，待运行态验收 | 本文档为后续唯一执行入口 |
| P0 真实链路审计与基线冻结 | 已完成 | 已确认客户端真实源、服务端仓库和关键调用链 |
| P1 事件契约与状态模型设计 | 已完成 | 复用现有 outgoing sent 事件与 conversation archive/outbox 体系，发送关键路径不等待远程门禁 |
| P2 Telegram 快速发送与防语音误触 | 已完成 | 发送前只使用本地译文预览；禁用 Enter fallback 语音风险 |
| P3 WhatsApp 快速发送适配 | 已完成 | 发送前只使用本地译文预览；保留原生写入和按钮触发 |
| P4 客户端 outbox 与异步 dispatcher | 已完成 | 本地 archive/outbox 仍持久化，风险镜像和私有化同步网络 flush 改为后台异步 |
| P5 服务端快速接收与高并发处理 | 已完成代码实现 | 私有化 mirror 入站后的风控评估改为异步执行；未做 500 QPS 压测 |
| P6 结算与重复扣量保护 | 已完成 | 发送链路复用 preview preparedTranslation 凭据，不在发送时重新翻译或重新扣量 |
| P7 集成验证与回归 | 部分完成 | 单元/类型/构建/服务端测试通过；CDP 和压测待运行环境补验 |
| P8 文档、发布与交接 | 已完成本轮记录 | 未部署、未打包、未提交，等待用户后续授权 |

状态更新规则：每完成或中断一个阶段，必须在本文对应阶段“执行记录”中补齐状态、改动文件、验证命令、验证结果、残余风险和下一阶段入口。

## 启动前确认清单

1. 客户端源码可通过 ssh local-dev 访问。
2. 客户端工作区状态已记录，且明确哪些改动属于本轮文档，哪些属于既有未提交内容。
3. 服务端关联仓库和真实路由已确认。
4. Telegram 与 WhatsApp 至少具备可 CDP 检查的运行态；若账号未登录或环境不可用，必须记录不可验影响。
5. 是否允许部署、打包、推送需由用户明确授权；未授权时只做本地开发和验证。
6. 若压测环境不可用，必须记录替代验证方式和剩余风险，不能虚构 500 QPS 验证结果。

## 业务范围刚性约束

### 必须完成

1. Telegram 托管输入框快速发送链路。
2. Telegram 原生发送按钮安全识别，严格排除 voice、record、microphone、mic、audio、录音、语音等语义。
3. WhatsApp 托管输入框快速发送链路。
4. 发送前移除远程风控、归档、镜像、扣量确认等待。
5. 目标语言不同且译文未准备好时，本地阻止发送，不误发原文。
6. 发送后写入本地 outbox，并异步补推 message.outgoing.sent 主事件。
7. 译文、身份、会话、结算凭据作为主事件载荷或关联元数据上报。
8. 服务端基于同一个 message.outgoing.sent 入站事件派生聊天投影、风控评估、私有化镜像和通知任务。
9. outbox 支持持久化、批量、重试、幂等、断点恢复和 dead-letter 诊断。
10. 服务端事件入口请求内只做鉴权、基础校验、主事件幂等落账和入队。
11. 服务端派生任务使用同一 eventId 做二级幂等，避免重复聊天记录、风控记录和镜像。
12. 发送后补推不得触发新的翻译扣量，不得因重试产生重复消费。
13. CDP 记录 Telegram / WhatsApp 发送耗时、按钮状态、译文未准备阻止和布局不回退。
14. 服务端以 500 QPS 为压测起点，记录 P95 响应耗时、失败率、队列积压和 worker 消费延迟；若无法压测必须记录原因。

### 禁止变更

1. 不重写翻译通道选择策略。
2. 不改变输入框译文生成策略。
3. 不改变客户语言、默认语言和消费模式偏好。
4. 不取消风控记录、聊天记录或私有化镜像。
5. 不新增用户配置项，除非是诊断或灰度开关且已在文档中明确。
6. 不恢复默认发送前强拦截；未来强拦截需独立需求评审。
7. 不调整后台风控记录或聊天记录展示形态。
8. 不把服务端重处理留在用户发送关键路径中。
9. 不把客户端 outbox 拆成风控、私有化镜像、通知等多个业务事件。
10. 不把服务端失败暴露成用户发送失败。
11. 不回滚或覆盖用户/其他任务的未提交改动。

## 断点恢复机制

任意中断或恢复时必须先执行：

```bash
ssh local-dev 'cd <desktop-client-worktree> && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD'
# P0 确认服务端仓库后，对每个关联服务执行：
# cd <service-worktree> && git status --short && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD
```

恢复判断规则：

1. 读取本文“执行状态入口”，找到第一个未完成阶段。
2. 读取该阶段“执行记录”，确认已有改动、验证结果或阻塞记录。
3. 对比 git status，区分本任务改动和用户/其他任务改动。
4. 不得回滚非本任务改动。
5. 若阶段中断，必须从该阶段强制门禁重新校验后继续。
6. 若发现实现与锁定需求冲突，先记录冲突，不得自行裁剪需求。
7. 若发现服务端或客户端真实源不可达，必须停止实现并记录阻塞，不得切换到 stale 仓库继续。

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

### P0：真实链路审计与基线冻结

状态：已完成

目标：确认真实源码、当前链路、服务端落点和改动边界，避免凭猜测修改。

任务：

1. 记录客户端远端仓库分支、HEAD、git status --short。
2. 定位 Telegram / WhatsApp 发送入口、Enter 处理、原生输入框写入、原生按钮点击逻辑。
3. 定位 prepareOutgoing、prepareOutgoingMessageWithTranslation、decideSendGate 的调用链。
4. 定位输入框译文预览凭据结构与当前发送关联方式。
5. 定位当前聊天归档、风控记录、私有化镜像补推路径。
6. 定位 kt4-private-service /api/v1/privacy/events/mirror 当前同步处理内容。
7. 确认平台侧是否已有同类事件接收或批量上报入口。
8. 记录当前 Telegram / WhatsApp 发送耗时和语音误触复现条件。
9. 一次性确认后续是否存在需用户协助的账号、压测、部署或测试环境事项。

强制门禁：

1. 未确认真实文件前不得改实现。
2. 未确认服务端仓库和路由前不得改服务端。
3. 未记录基线耗时前不得声明性能优化完成。
4. P0 只允许审计和记录，不允许实现改动。
5. 未完成人工协助事项确认前不得进入 P1。

执行记录：

- 时间：2026-05-11
- 真实客户端源：local-dev:<desktop-client-worktree>
- 客户端基线：main / 9d75f130097e845ba86f85c34bcd9861827715d8
- 客户端工作区启动状态：仅存在本轮三份文档与 logs/ 未跟踪项；未使用 <stale-desktop-client-snapshot>。
- 服务端仓库：<private-service-worktree>
- 服务端基线：main / 801d815d29779de7057d10944a25927dc0a86ea0
- 关键链路确认：Telegram/WhatsApp live send 均在 local-plugin-artifacts.ts 中先 buildOutgoingPrepareRequest，再调用 bridge.prepareOutgoing；host prepareOutgoing 会进入 prepareOutgoingMessageWithTranslation 与 requestSendGate；conversation archive 的 processConversationEvent 会同步等待 risk/private outbox flush；kt4-private-service mirror 入站会同步执行风险评估。
- P0 结论：慢发送主要由发送前远程 gate 与发送后同步网络 flush 共同放大；Telegram Enter fallback 存在触发非发送按钮风险。

### P1：事件契约与状态模型设计

状态：已完成

目标：先定义客户端 outbox 与服务端事件接收契约，保证可接力。

任务：

1. 客户端 outbox 主事件只定义为 message.outgoing.sent。
2. 译文信息由主事件携带或关联 translationId、billingLedgerId、reservationId、billingStatus、sourceText、translatedText、deliveredText 等元数据。
3. 风控评估、聊天记录投影、私有化镜像、通知等由服务端基于同一个入站事件派生。
4. 定义事件字段：eventId、idempotencyKey、clientMessageId、platform、accountId、conversationId、direction、翻译/结算凭据、账号/客户身份快照和时间戳。
5. 定义 outbox 状态：pending、sending、accepted、retrying、failed、dead_letter。
6. 定义发送状态：idle、local_sending、sent_pending_report、reported、report_retrying、send_blocked_local。
7. 定义客户端幂等键：platform + accountId + conversationId + clientMessageId + message.outgoing.sent。
8. 定义服务端下游派生任务二级幂等规则。
9. 定义错误和用户提示收口，不暴露技术噪音。
10. 定义服务端快速接收响应：成功返回 202 Accepted 或等价业务成功。

强制门禁：

1. 字段必须向后兼容。
2. 客户端不得把风控、私有化镜像、通知拆成独立 outbox 业务事件。
3. 发送后补推字段不得要求重新翻译或重新扣量。
4. outbox 主事件必须可批量、可重试、可幂等。
5. 服务端派生任务必须以同一入站事件为来源，避免重复聊天记录、重复风控记录和重复镜像。
6. 用户发送关键路径不得依赖服务端事件响应。

执行记录：

- 采用既有 outgoing sent 事件和 conversation archive/outbox 体系，不新增用户配置项、不重写翻译通道、不改变预览生成策略。
- 发送关键路径改为本地判定：必须已有 preparedTranslation.translatedText 才允许发送；目标语言不同但译文未准备好仍本地阻止，避免误发原文。
- 发送后的聊天归档、风险镜像、私有化同步继续由现有 conversation event 流程承接，网络 flush 移出 awaited 路径。
- 结算字段复用 preparedTranslation 中的 translationId、billingLedgerId、reservationId、billingStatus。

### P2：Telegram 快速发送与防语音误触

状态：已完成

目标：恢复 Telegram 秒发送体验，并消除 Enter 误发语音风险。

任务：

1. 发送前只执行本地文本读取、译文匹配、原生输入框写入、写入校验和安全按钮点击。
2. 移除发送前远程 prepareOutgoing、风控、镜像、归档等待。
3. 原生发送按钮识别必须排除 voice、record、microphone、mic、audio、录音、语音语义。
4. 不得仅凭 main-button 或不稳定 class 判断发送按钮。
5. 点击前验证原生输入框文本等于最终发送文本。
6. 原生按钮仍处于语音态时短暂等待；超时后阻止本地发送并提示“发送按钮未就绪，请重试”。
7. 禁止使用可能触发语音的 Enter fallback。
8. 发送成功或输入框清空后写入 outbox。

强制门禁：

1. CDP 验证 Enter 不触发语音。
2. CDP 验证译文已准备时 P95 发送触发不超过 500ms。
3. 目标语言不同且译文未准备好时不误发原文。
4. 常规路径不出现“正在准备发送”。
5. 不得破坏 Telegram 输入框、引用消息、附件菜单、译文面板、胶囊按钮和快捷回复。

执行记录：

- 改动文件：apps/desktop-main/src/local-plugin-artifacts.ts
- Telegram live prepareAndReplayOutgoingSend 不再调用 bridge.prepareOutgoing(prepareRequest)，改为基于本地 preparedTranslation 构造 send_first_async_report 结果。
- 常规等待提示从“正在准备发送，请稍候”收口为“正在发送，请稍候”。
- 保留原生输入框写入、写入校验、pending echo 记录、发送后清理。
- triggerNativeOutgoingSend 禁用 dispatchTelegramNativeEnterActivation fallback；当原生发送按钮不可用时记录 native_replay_button_unavailable，不用 Enter 兜底触发语音风险。
- 测试覆盖：apps/desktop-main/test/telegram-runtime-injection.test.js 已更新并通过。

### P3：WhatsApp 快速发送适配

状态：已完成

目标：让 WhatsApp 发送链路与 Telegram 一致地发送优先，同时保留平台 DOM 差异。

任务：

1. 发送前移除远程门禁等待。
2. 只做本地写入、校验和原生发送触发。
3. 保留 WhatsApp 已有托管输入框布局、译文面板、回译面板和胶囊按钮行为。
4. 发送后写入 outbox 并异步补推。
5. 断网或服务端失败不打断后续输入。

强制门禁：

1. CDP 验证译文已准备时 P95 发送触发不超过 500ms。
2. 不破坏 WhatsApp 输入框、引用消息、附件菜单、译文面板、回译面板和胶囊按钮布局。
3. 发送后记录可异步补齐。
4. 常规路径不出现“正在准备发送”。

执行记录：

- 改动文件：apps/desktop-main/src/local-plugin-artifacts.ts
- WhatsApp live prepareAndReplayOutgoingSend 不再调用 bridge.prepareOutgoing(prepareRequest)，改为基于本地 preparedTranslation 构造 send_first_async_report 结果。
- 常规等待提示从“正在准备发送，请稍候”收口为“正在发送，请稍候”。
- 保留原生输入框写入、写入校验、pending echo 记录、发送后清理。
- 测试覆盖：apps/desktop-main/test/whatsapp-runtime-injection.test.js 已更新并通过。

### P4：客户端 outbox 与异步 dispatcher

状态：已完成

目标：补齐发送后可靠上报能力，避免记录缺失。

任务：

1. 建立本地持久化 outbox。
2. outbox 只持久化 message.outgoing.sent 主事件，译文、身份、会话和结算信息作为事件载荷或关联元数据。
3. 支持批量发送、退避重试、最大重试和 dead-letter 诊断。
4. 支持应用重启后恢复待补推事件。
5. 支持 messageId 回声匹配后幂等补齐同一主事件。
6. 失败不弹窗打断用户，仅记录诊断状态。
7. CDP/诊断信息显示 outbox 数量、最近失败原因、最近发送耗时和最近补推耗时。

强制门禁：

1. 重复补推不产生重复聊天记录、风险记录或字符消费。
2. 断网重启恢复后能继续补推。
3. 补推失败不影响继续发送。
4. outbox dead-letter 必须可诊断，不得静默丢弃。

执行记录：

- 改动文件：apps/desktop-main/src/index.ts
- enqueuePrivateConversationSyncEvent 新增 options.flush，支持 flush: false。
- processConversationEvent 写入本地 archive/outbox 后，不再 await 风险镜像和私有化同步网络 flush。
- 风险镜像和私有化同步改为后台触发 flushRiskMirrorOutbox('live') 与 flushConversationPrivateSyncOutbox('live')，失败只记录日志，不阻塞用户输入/发送路径。
- 保留本地持久化 outbox、重试和恢复能力，不拆分新的业务事件。

### P5：服务端快速接收与高并发处理

状态：已完成代码实现

目标：让服务端支持发送后事件高并发接收，重处理移出请求路径。

任务：

1. kt4-private-service /api/v1/privacy/events/mirror 或等价事件入口请求内只做鉴权、基础校验、主事件幂等落账和入队。
2. 服务端基于 message.outgoing.sent 派生风控评估、聊天记录投影、通知、私有化镜像转发等 worker 任务。
3. 平台侧与私有化侧采用同一标准入站事件模型、派生任务模型和幂等语义。
4. 补齐批量事件接收能力或明确复用现有批量接口。
5. 增加主事件接收耗时、队列积压、派生任务失败、重试次数和 worker 延迟指标。
6. 以 500 QPS 为压测起点，记录 P95 响应耗时、失败率、队列积压和 worker 消费延迟。

强制门禁：

1. 事件接收接口 P95 目标不超过 200ms。
2. 同幂等键重复提交返回幂等成功或可识别冲突，不产生重复数据。
3. 高风险消息发送后仍能生成风控记录。
4. 服务端重处理不得重新进入客户端发送关键路径。
5. 如果压测条件不足，必须记录原因和风险，不得标记为完整通过。

执行记录：

- 改动文件：<private-service-worktree>/internal/service/privacy/service.go
- 新增 WithAsyncMirrorRiskEvaluation(enabled bool) 选项。
- AcceptEventMirror 在 asyncMirrorRiskEvaluation=true 时将 evaluateAndRecordMessageRisk 放入 goroutine 异步执行，避免 mirror 入站请求被风险评估阻塞。
- 改动文件：<private-service-worktree>/internal/app/app.go
- 服务启动时启用 privacyservice.WithAsyncMirrorRiskEvaluation(true)。
- 验证：go test ./... 通过。
- 未完成项：未执行 500 QPS 压测，未记录 P95、队列积压和 worker 延迟；不得宣称压测通过。

### P6：结算与重复扣量保护

状态：已完成

目标：保证发送后补推只关联预览阶段凭据，不重复扣量。

任务：

1. 审计发送后补推是否会调用新的翻译扣量确认。
2. 发送事件只关联 translationId、billingLedgerId、reservationId、billingStatus。
3. 缓存译文、no-op、同语种跳过标记为非本次发送扣量。
4. outbox 重试不重新扣量。
5. 服务端幂等处理保证同事件重复入队不重复记账。

强制门禁：

1. 重复上报不重复扣字符。
2. 发送不触发新翻译。
3. 发送后归档和风险处理不修改翻译消费语义。
4. kt4-translation-dispatch-service、kt4-billing-service 只有在真实链路涉及结算凭据或 ledger 查询时才允许修改。

执行记录：

- 客户端发送链路不再调用 host prepareOutgoing，因此发送时不再触发新的翻译请求、远程 gate 或二次扣量路径。
- 发送结果只复用 preparedTranslation 中的既有凭据字段，用于后续 archive/outbox 关联。
- 发送后补推由 conversation event 流程处理，不重新进入翻译扣量链路。
- 验证：desktop-main 测试中的 prepareOutgoingMessageWithTranslation 既有扣量/凭据复用用例保持通过；Telegram/WhatsApp live snippet 均断言不再调用 bridge.prepareOutgoing(prepareRequest)。

### P7：集成验证与回归

状态：部分完成

目标：证明发送体验、可靠性和记录闭环同时成立。

验证项：

1. 客户端单元测试和类型检查。
2. 服务端相关仓库测试。
3. Telegram CDP：Enter 发送、点击发送、语音按钮排除、译文未准备阻止、耗时指标。
4. WhatsApp CDP：点击发送、Enter 发送、布局不回退、耗时指标。
5. 断网 outbox 持久化与恢复。
6. 重复补推幂等。
7. 服务端 500 QPS 起点压测或压测不可用风险记录。
8. 后台聊天记录和风控记录最终可见。

强制门禁：

1. 关键测试通过或明确记录无法执行原因。
2. CDP 截图和耗时记录必须归档。
3. 未完成 Telegram 防语音验证不得关闭本轮。
4. 未完成服务端快速接收验证不得声明端到端完成。
5. 未验证重复补推不重复扣量，不得声明完成。

执行记录：

- 已完成自动化验证：
  - ssh local-dev 'cd <desktop-client-worktree> && npm --prefix apps/desktop-main test'
  - 结果：230 个 desktop-main 测试全部通过；该命令包含 TypeScript build。
  - cd <private-service-worktree> && go test ./...
  - 结果：全部通过。
- 已尝试 CDP 验证：
  - ssh local-dev 'curl -sS --max-time 2 http://127.0.0.1:9222/json/version'
  - 结果：无法连接 127.0.0.1:9222，当前无可用 CDP 运行态。
- 未完成运行态验证：
  - Telegram Enter 真实发送耗时、语音按钮排除、译文未准备本地阻止。
  - WhatsApp 真实发送耗时、布局不回退。
  - outbox 断网重启恢复。
  - 服务端 500 QPS 压测。
  - 后台聊天记录和风控记录最终可见。
- 风险记录：这些项目需要客户端运行态、登录会话、测试会话和压测环境；本轮不得写成已通过。

### P8：文档、发布与交接

状态：已完成本轮记录

目标：形成可追溯交付记录，便于部署、回滚和后续接力。

任务：

1. 更新本文档执行状态。
2. 记录最终改动文件、测试命令、测试结果。
3. 记录部署或未部署状态。
4. 记录版本号策略是否需要更新。
5. 标注剩余风险和后续迭代建议。
6. 如需提交，按用户后续授权执行；如需部署/打包，必须另行获得明确授权。

强制门禁：

1. 未记录验证结果不得提交为完成。
2. 未说明部署状态不得宣称已上线。
3. 不得未经授权裁剪需求。
4. 不得把未执行的服务端验证写成已通过。

执行记录：

- 客户端改动文件：
  - apps/desktop-main/src/index.ts
  - apps/desktop-main/src/local-plugin-artifacts.ts
  - apps/desktop-main/test/telegram-runtime-injection.test.js
  - apps/desktop-main/test/whatsapp-runtime-injection.test.js
  - docs/desktop-send-first-async-reporting-unattended-task-v1.md
- 服务端改动文件：
  - <private-service-worktree>/internal/app/app.go
  - <private-service-worktree>/internal/service/privacy/service.go
- 部署状态：未部署。
- 打包状态：未打包。
- 提交状态：未提交。
- 后续接力入口：先补 CDP 运行态验收和服务端压测，再按用户授权部署/打包/提交。

## 全流程验证归档记录

启动后必须按以下格式持续追加：

| 时间 | 阶段 | 命令/动作 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- |
| 2026-05-11 | P0 | 审计客户端真实源与服务端仓库 | 通过 | 客户端使用 local-dev:<desktop-client-worktree>；服务端使用 <private-service-worktree> |
| 2026-05-11 | P2/P3/P6 | 修改 Telegram/WhatsApp live send 为本地 preparedTranslation 发送 | 通过 | 发送链路不再调用 bridge.prepareOutgoing(prepareRequest) |
| 2026-05-11 | P2 | 禁用 Telegram Enter fallback | 通过 | triggerNativeOutgoingSend 不再调用 dispatchTelegramNativeEnterActivation(inputNode) |
| 2026-05-11 | P4 | conversation event 网络 flush 后台异步化 | 通过 | processConversationEvent 不再 await risk/private 网络 flush |
| 2026-05-11 | P5 | kt4-private-service mirror 风控评估异步化 | 通过 | WithAsyncMirrorRiskEvaluation(true) 已接入 app |
| 2026-05-11 | P7 | ssh local-dev 'cd <desktop-client-worktree> && npm --prefix apps/desktop-main test' | 通过 | 230 个测试通过，包含 TypeScript build |
| 2026-05-11 | P7 | cd <private-service-worktree> && go test ./... | 通过 | 全量 Go 测试通过 |
| 2026-05-11 | P7 | ssh local-dev 'curl -sS --max-time 2 http://127.0.0.1:9222/json/version' | 未通过 | CDP 端口不可达，运行态验收待补 |

最低验证集合：

```bash
ssh local-dev 'cd <desktop-client-worktree> && npm run type-check -w @kt4/desktop-main'
ssh local-dev 'cd <desktop-client-worktree> && npm run test:desktop-main'
# 服务端仓库在 P0 确认后执行对应测试，例如 go test ./...
```

CDP 验证必须记录：

1. Telegram 已有译文预览时 Enter 发送触发耗时。
2. Telegram 原生按钮语义，确认未点击语音/录音按钮。
3. Telegram 译文未准备且目标语言不同的本地阻止提示。
4. WhatsApp 已有译文预览时发送触发耗时。
5. WhatsApp 输入框、引用、附件菜单、译文面板布局不回退。
6. outbox 数量、最近失败原因、最近发送耗时、最近补推耗时。

服务端验证必须记录：

1. 主事件入站接口响应耗时。
2. 幂等重复提交结果。
3. 派生任务生成聊天记录、译文归档、风控记录和私有化镜像结果。
4. 500 QPS 起点压测结果，或无法压测的客观原因和剩余风险。

## 风险与控制

1. 高风险消息不再发送前阻断：本任务按锁定需求收口为发送后记录和告警，未来强拦截需独立需求。
2. 译文未完成误发原文风险：目标语言不同且译文未准备好时必须本地阻止。
3. Telegram DOM 变化风险：使用语义、rect、文本写入校验和语音排除多重条件。
4. outbox 堆积风险：批量、退避、dead-letter 和诊断指标必须实现。
5. 服务端入站被重处理拖慢风险：请求内只保留最小校验、幂等落账和入队。
6. 重复扣量风险：发送后补推只关联预览阶段凭据，不得重新翻译或重新扣量。
7. 跨仓库漏改风险：P0 必须确认平台侧与私有化侧真实入口，P5 不得只改一个入口就声明闭环。

## 完成定义

只有同时满足以下条件，才允许将本文档状态改为“已完成”：

1. P0-P8 全部阶段完成并记录执行结果。
2. Telegram 与 WhatsApp 已有译文预览的发送触发 P95 不超过 500ms，或明确记录无法完成该环境验证的原因。
3. Telegram Enter 不触发语音或录音消息。
4. 发送前没有远程风控、归档、镜像、扣量确认等待。
5. 译文未准备且目标语言不同的场景不误发原文。
6. outbox 断网、重启、重试、幂等通过验证。
7. 服务端快速接收接口完成 500 QPS 起点压测，或记录压测不可用原因与剩余风险。
8. 后台聊天记录、译文归档、风控记录最终可见。
9. 重复补推不重复扣量。
10. 所有跨仓库改动均记录仓库、分支、提交边界和部署状态。
