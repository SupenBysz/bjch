# 输入框翻译预览异步结算与发送门禁拆分迭代计划 v1

## 文档状态

- 创建日期：2026-05-11
- 文档类型：迭代计划
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 当前状态：已锁定
- 锁定日期：2026-05-11
- 锁定需求：`docs/desktop-composer-preview-async-settlement-send-gate-requirements-v1.md`
- 长程任务：`docs/desktop-composer-preview-async-settlement-send-gate-unattended-task-v1.md`
- 服务端关联：`kt4-translation-dispatch-service` 或当前 translation gateway 实际承载仓库，P0 阶段确认

## 执行状态入口

当前阶段：长程开发任务文档已创建，等待启动执行。本文只锁定文档并补齐执行入口，不改客户端或服务端实现。

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 需求文档已声明输入框预览异步结算、发送只走风控、历史翻译不走风控 |
| 迭代计划 | 已锁定 | 已通过一致性、可接力性、质量门槛审阅，可作为长程任务依据 |
| 长程任务 | 已创建 | `docs/desktop-composer-preview-async-settlement-send-gate-unattended-task-v1.md` |
| 客户端实现 | 未开始 | 不在本文阶段修改实现 |
| 服务端实现 | 未开始 | P0 需确认实际承载仓库与路由后再动手 |

下一步入口：

1. 审阅长程开发任务文档是否满足无人值守执行要求。
2. 若通过，启动长程任务并从 P0 开始执行。
3. 每个阶段完成后逐阶段更新状态和验证记录。

阻塞与确认项：

1. 必须在 P0 确认服务端 settle 接口实际落点，不能凭仓库名猜测。
2. 必须在 P0 记录真实源码 git 状态，禁止使用 `/data/Kt/repos/kt4-desktop-client` 作为实现依据。
3. 必须确认现有 prepare/complete、发送门禁、历史消息翻译的调用点后再改代码。

状态更新规则：每完成一个阶段，必须在长程任务文档中记录阶段状态、改动文件、验证命令、验证结果、遗留风险和下一阶段入口。

## 迭代目标

1. 输入框预览翻译优先返回译文，不再同步等待 prepare/complete 结算链路。
2. Google 与 GPT 输入框预览翻译成功后立即回填译文并生成 `preparedTranslation`，原生输入框延迟到发送前写入最终文本。
3. 预览成功后生成严格匹配当前输入的 `preparedTranslation`。
4. 点击发送不再触发翻译，只复用匹配的 `preparedTranslation` 并执行风控。
5. 历史消息展示翻译和历史消息手动翻译不进入发送风控。
6. 异步结算具备幂等、重试、去重和可观测状态，缓存命中不得重复扣量。
7. 无需翻译场景生成 no-op `preparedTranslation`，允许发送，不扣量。

## 范围约束

### 必须覆盖

1. 输入框预览翻译的 cache、inflight、latest-only 防旧结果覆盖。
2. 预览翻译前的轻量额度快照判断，避免欠费后继续产生可发送译文。
3. no-op 无需翻译的统一结果建模。
4. `preparedTranslation` 字段扩展与严格匹配规则。
5. 发送阶段移除翻译兜底，只保留已准备译文复用和风控。
6. 异步结算队列、幂等指纹、重试与失败可观测。
7. 服务端 settle 接口契约、扣量、归档、幂等处理。
8. Telegram 与 WhatsApp 两个平台行为一致。
9. 自动化测试、构建验证、CDP 运行态验证。

### 禁止超纲

1. 不重构历史消息展示翻译整体策略。
2. 不重构历史消息手动翻译性能方案。
3. 不改变右侧 AI 按钮的上下文生成回复能力。
4. 不改变风控规则体系和命中逻辑。
5. 不拆分 AI 独立计费体系。
6. 不切换 Google 官方付费 API。
7. 不调整默认目标语言、客户语言解析或客户档案写入规则。
8. 不使用 stale 工作目录实现或验证客户端行为。

## 建议改动落点

客户端真实源码只允许使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。

客户端候选文件：

- `apps/desktop-main/src/index.ts`
- `apps/desktop-main/src/conversation-translation-preview.ts`
- `apps/desktop-main/src/google-local-translation-api.ts`
- `apps/desktop-main/src/google-local-translation-driver.ts`
- `apps/desktop-main/src/outgoing-translation-gated-send.ts`
- `apps/desktop-main/src/message-display-translation-resolver.ts`
- `apps/desktop-main/src/telegram-runtime-injection.ts`
- `apps/desktop-main/src/whatsapp-runtime-injection.ts`
- `apps/desktop-main/src/local-plugin-artifacts.ts`
- `packages/contracts/src/runtime-bridge.ts`
- `packages/contracts/src/translation.ts`
- 相关单元测试与集成测试文件

服务端候选落点：

- translation gateway 或 dispatch service 的路由层
- usage deduction / quota snapshot / archive 逻辑
- settle 幂等存储与测试
- 部署环境变量与路由配置

P0 阶段必须确认实际服务端仓库和文件后，才允许把候选落点改为确认落点。

## 阶段计划

### P0 代码与接口盘点

目标：形成真实链路图和改动边界，避免凭记忆修改。

任务：

1. 记录真实源码 git 状态、分支和 HEAD。
2. 定位输入框预览翻译 prepare / provider / complete 调用点。
3. 定位发送阶段 `preparedTranslation` 复用、翻译兜底和风控调用点。
4. 定位历史消息展示翻译与手动翻译入口，确认是否误入发送风控。
5. 定位服务端 prepare / complete 实际接口仓库、路由和扣量归档逻辑。
6. 输出当前链路图和待替换节点。

强制门禁：

1. 未确认真实文件前不得改实现。
2. 未确认服务端接口落点前不得虚构 settle 路由。
3. 历史翻译入口必须单独标注，不能和发送门禁混为一谈。

验证记录：

1. 真实文件清单。
2. 当前接口清单。
3. 当前发送链路和预览链路图。

### P1 契约设计与类型扩展

目标：先锁定客户端与服务端之间的结构契约。

任务：

1. 扩展 `preparedTranslation`，补齐 source text、translated text、sourceLang、targetLang、provider、channel、fingerprint、createdAt、expiresAt、translationStatus、settlementStatus。
2. 定义 `translationStatus`：`ready`、`loading`、`failed`、`not_required`、`expired`。
3. 定义 `settlementStatus`：`pending`、`settled`、`retrying`、`failed`、`not_required`。
4. 定义 settle 请求与响应结构，包含 requestId、fingerprint、usage、provider、platform、conversationId、message/account 标识、result 摘要。
5. 定义同文同向同通道缓存指纹规则。

强制门禁：

1. 新字段必须向后兼容，旧状态不能导致发送错误。
2. 指纹必须覆盖文本、语言、通道、平台、账号、会话关键维度。
3. no-op 结果必须被显式建模，不允许用空译文代替。

验证记录：

1. 类型检查。
2. 契约单元测试。
3. 字段兼容性说明。

### P2 客户端预览翻译轻量化

目标：输入框预览翻译先产出结果，结算后移。

任务：

1. 从预览链路移除同步 prepare / complete 等待。
2. 保留 debounce、composition guard、latest-only 防旧结果覆盖。
3. 加入轻量额度快照判断：可用额度不足时不继续普通翻译并给出明确状态。
4. Google 通道与 GPT 默认通道均按预览轻量链路处理。
5. 译文回填后立即更新托管译文预览和 `preparedTranslation`，不得在预览阶段写原生输入框。
6. no-op 场景直接生成 `not_required` 结果。

强制门禁：

1. 预览链路不得同步等待 complete。
2. 旧请求返回不得覆盖新输入。
3. no-op 不得扣量，不得显示误导性翻译失败。
4. GPT 默认输入框翻译不带上下文，只处理当前输入文本润色翻译。

验证记录：

1. Google 预览翻译单测。
2. GPT 预览翻译单测。
3. cache hit / inflight / latest-only 单测。
4. no-op 场景单测。

### P3 异步结算队列与服务端 settle

目标：译文先可用，扣量归档异步完成且不会重复扣量。

任务：

1. 客户端建立 settlement queue，按 fingerprint 去重。
2. 队列支持 retry、failure state、diagnostic log。
3. 服务端新增 settle 接口，完成幂等扣量、归档、额度快照更新。
4. 缓存命中或相同 fingerprint 重复 settle 不得重复扣量。
5. 可用额度不足时按需求置 0，不把超出用量计入消费。
6. 结算失败不回滚已呈现译文，但发送阶段仍必须检查当前配额和风控状态。

强制门禁：

1. 相同 fingerprint 重复提交必须幂等。
2. 结算失败必须可观察，不得静默吞掉。
3. 欠费状态不得继续产出新的普通翻译可发送结果。
4. 不改变风险控制服务的判定逻辑。

验证记录：

1. 服务端首次 settle 成功测试。
2. 服务端重复 settle 幂等测试。
3. 额度不足测试。
4. 非计费 no-op 测试。
5. 客户端队列重试与去重测试。

### P4 发送阶段收口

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

验证记录：

1. ready 发送测试。
2. not_required 发送测试。
3. mismatch / loading / failed / expired 阻塞测试。
4. 发送阶段无翻译请求的网络日志验证。
5. 风控调用一次且文本正确的测试。

### P5 历史消息翻译风控边界确认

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

验证记录：

1. 历史展示翻译无风控调用测试。
2. 手动历史翻译无风控调用测试。
3. 历史翻译缓存与归档仍可用测试。

### P6 双平台运行态验证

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

验证记录：

1. CDP 截图。
2. 网络日志：预览有翻译，发送无翻译。
3. settlement 日志。
4. 风控日志。

### P7 自动化、构建与文档收口

目标：形成可交付状态并留下可追溯记录。

任务：

1. 运行客户端测试、类型检查和构建。
2. 运行服务端 settle 相关测试。
3. 更新长程任务文档中的执行状态与验证归档。
4. 记录未覆盖验证原因和残余风险。
5. 未经用户明确要求，不打包、不部署、不推送。

强制门禁：

1. 测试失败必须记录原因，不能标记完成。
2. 若服务端未部署，必须标注客户端仅完成本地链路。
3. 不得未经授权裁剪需求。

验证记录：

1. 测试命令与结果。
2. 构建命令与结果。
3. 服务端验证结果。
4. 最终 git status。

## 质量验收门槛

1. 输入框预览翻译不再同步等待 prepare / complete。
2. Google 与 GPT 输入框预览翻译能快速回填译文。
3. 输入过程中不丢焦、不跳动、不覆盖新输入。
4. 同文同向同通道缓存命中不重复翻译、不重复扣量。
5. 相同 fingerprint 重复 settle 不重复扣量。
6. 点击发送阶段没有翻译请求。
7. 点击发送阶段只执行一次风控，且检查最终发送文本。
8. 输入内容变化后旧译文不得被发送。
9. 同语言或无需翻译场景可发送、不扣量。
10. 历史消息展示翻译和手动翻译不触发风控。
11. 额度不足时禁止生成新的普通翻译可发送结果。
12. 异步结算失败不阻断输入，但必须可诊断。
13. Telegram / WhatsApp 行为一致。
14. 服务端 settle 接口幂等、可重试、可归档。
15. 所有失败提示使用产品化短文案，不暴露技术错误码。

## 验证命令建议

客户端：

```bash
npm run test:desktop-main
npm run type-check -w @kt4/desktop-main
npm run build -w @kt4/desktop-main
```

服务端：

```bash
# P0 确认实际服务端仓库后补齐
```

CDP 验证：

```bash
# P6 阶段记录实际 CDP 端口、页面、截图路径和网络日志
```

## 交付物

| 交付物 | 阶段 | 要求 |
| --- | --- | --- |
| 当前链路图 | P0 | 标明预览、发送、历史翻译三条链路 |
| 类型契约 | P1 | `preparedTranslation` 与 settle contract 可测试 |
| 客户端预览链路 | P2 | 先出译文，后结算 |
| 异步结算服务 | P3 | 幂等扣量与归档 |
| 发送门禁 | P4 | 不翻译，只风控 |
| 历史翻译边界 | P5 | 不走风控 |
| 双平台验证记录 | P6 | Telegram / WhatsApp 截图和日志 |
| 自动化与收口记录 | P7 | 测试、构建、残余风险 |

## 风险与回退

1. settle 接口未完整上线会阻塞最终闭环，P0 必须确认服务端落点。
2. 幂等指纹设计错误会导致重复扣量，P1 / P3 必须用测试锁住。
3. `preparedTranslation` 匹配不严会发送旧译文，P4 必须严格阻断 mismatch。
4. 结算队列若只存在内存，客户端退出可能丢失待结算记录，P3 必须确认是否需要本地持久化。
5. 回退方案是恢复同步 prepare / complete 链路，但会牺牲本次体验优化目标，只能作为紧急回滚。

## 后续迭代建议

1. 独立 AI token / 余额计费体系，避免 AI 与普通字符额度长期混用。
2. 翻译链路延时面板，分段展示 client、provider、settle、risk 耗时。
3. 机构级翻译 SLA 和通道健康监控。
4. Google 官方 API 或代理通道的灰度切换能力。
