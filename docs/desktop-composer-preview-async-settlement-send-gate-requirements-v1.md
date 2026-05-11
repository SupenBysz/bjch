# 输入框翻译预览异步结算与发送门禁拆分需求方案 v1

## 文档状态

- 创建日期：2026-05-11
- 文档类型：需求方案
- 适用仓库：kt4-desktop-client、kt4-translation-dispatch-service、kt4-billing-service；kt4-gateway-service 仅在需透传诊断字段或补身份时涉及
- 适用范围：Telegram / WhatsApp 对话输入框译文预览、历史消息翻译、发送前译文复用、发送风控、消费模式门禁、翻译异步结算
- 状态：已锁定
- 修订日期：2026-05-11
- 锁定日期：2026-05-11
- 关联文档：`docs/desktop-translation-latency-optimization-requirements-v1.md`
- 关联文档：`docs/desktop-composer-source-language-same-language-bypass-requirements-v1.md`
- 迭代计划：`docs/desktop-composer-preview-async-settlement-send-gate-iteration-plan-v1.md`
- 验收文档：`docs/desktop-composer-preview-async-settlement-send-gate-acceptance-v1.md`
- 长程任务：`docs/desktop-composer-preview-async-settlement-send-gate-unattended-task-v1.md`

## 背景

当前输入框翻译预览链路较重：输入内容进入桌面主进程后，会先请求服务端 prepare 票据和配额预校验，再调用 Google 或 GPT 翻译，最后通过服务端 complete 记账与归档，再回填译文。该链路用于点击发送时是可理解的，但用于输入框高频预览时会造成明显等待、输入卡顿、界面跳动和焦点干扰。

本需求锁定的核心调整是拆分两条链路：输入框预览翻译负责快速产出译文并异步结算；点击发送不再触发翻译，只复用已完成译文并执行风控。

## 当前链路问题

```text
客户端输入/消息
-> 桌面主进程
-> 服务器 prepare 票据/配额预校验
-> translate.googleapis.com / AI dispatch
-> 服务器 complete 记账/归档
-> 回填译文
```

该链路存在以下问题：

1. 输入框每次高频变化都可能被 prepare、provider、complete 三段网络链路拖慢。
2. 预览翻译还没有实际发送，不应承担发送风控职责。
3. 点击发送时如果再次触发翻译，会造成重复等待和旧译文/新输入错配风险。
4. 历史消息翻译属于展示行为，不应进入发送风控链路。
5. 无需翻译场景如果没有统一的可复用结果，会被发送阶段误判为译文未完成。
6. 消费模式切换到端口或按天后，客户端仍可能执行字符额度门禁，影响翻译速度。
7. 服务端翻译结算当前存在按字符资源结算的路径，如果不按 effective mode 决策，会导致端口或按天模式仍扣字符量。

## 目标

1. 输入框高频翻译不再同步等待服务端 prepare/complete。
2. 输入框翻译成功后立即回填译文并生成可发送复用结果；原生输入框只在发送前写入最终文本。
3. 输入框翻译成功后生成可发送复用的 `preparedTranslation`。
4. 预览翻译只做翻译、缓存、去重、异步结算，不走风控。
5. 点击发送不再触发翻译，只复用当前输入匹配的 `preparedTranslation`。
6. 点击发送只执行风控，风控只检查最终将发送出去的文本。
7. 历史消息展示翻译和历史消息手动翻译不走风控。
8. 无需翻译场景生成 no-op `preparedTranslation`，不扣量，不阻塞发送。
9. 异步结算具备幂等、重试和断点恢复能力，避免重复扣量。
10. Telegram / WhatsApp 行为一致。
11. 端口和按天模式下，客户端跳过字符额度预门禁，提升输入框预览翻译速度。
12. 服务端按当前 effective mode 做最终结算决策，端口和按天模式不得扣字符量。
13. 客户端观察到的消费模式与服务端 effective mode 不一致时，不得静默按字符扣量。

## 范围边界

### 本次纳入

1. 输入框上方译文预览链路优化。
2. Google 普通翻译通道的预览异步结算。
3. GPT 输入框默认翻译通道的预览异步结算。
4. `preparedTranslation` 结构与严格匹配规则。
5. 点击发送时复用已完成译文，只走风控。
6. no-op 无需翻译结果统一建模。
7. 异步结算接口契约与客户端队列要求。
8. 历史消息翻译不走风控的边界确认。
9. 消费模式为端口或按天时的客户端字符门禁跳过策略。
10. 服务端翻译结算按 effective mode 分流：字符扣量、端口/按天权益校验。
11. 模式不一致保护、刷新与重试提示。

### 本次不纳入

1. 不重构历史消息展示翻译的整体策略。
2. 不重构历史消息手动翻译的性能优化方案。
3. 不改变右侧 AI 按钮的上下文生成回复能力。
4. 不改变风控规则体系。
5. 不新增独立 AI token、余额或模型计费体系。
6. 不更换 Google 官方付费 API。
7. 不扩大到批量历史消息自动补译。
8. 不把端口资源改造成逐条消息消耗模型。
9. 不让客户端成为消费模式结算权威。
10. 不绕过发送风控或平台发送安全校验。

## 新链路

### 输入框预览翻译

```text
用户输入
-> 本地防抖
-> 本地缓存 / in-flight 去重
-> 配额快照轻量判断
-> Google / GPT 翻译
-> 立即回填译文并生成 preparedTranslation
-> 生成 preparedTranslation
-> 异步结算/归档
```

### 点击发送

```text
点击发送/回车
-> 校验 preparedTranslation 是否匹配当前输入
-> 匹配则取最终发送文本
-> 只走风控
-> 风控通过后发送
```

## 业务规则

### 输入框预览翻译

1. 输入框预览翻译不再同步调用旧的 `client-executions/prepare` 和 `client-executions/{id}/complete`。
2. 输入框预览翻译不走风控，因为没有实际发送行为。
3. 用户持续输入时只允许最新指纹的结果回填 UI。
4. 旧请求返回不得覆盖新输入、新译文、新 provider 或新目标语言。
5. 相同文本、源语言、目标语言、provider、channel、平台账号、会话命中缓存时，不重复翻译。
6. 相同指纹正在翻译时，后续请求复用 in-flight promise。
7. 翻译成功后立即写入译文面板，并生成当前输入匹配的 `preparedTranslation`；不得在预览阶段写原生输入框。
8. 翻译成功后生成 `preparedTranslation`，供发送阶段复用。
9. 翻译成功后再进入异步结算队列，结算状态不阻塞译文展示。
10. GPT 输入框默认翻译通道不带上下文，只对输入框原文做润色翻译。

### 配额规则

1. 客户端使用最新消费模式和配额快照做轻量前置判断。
2. `character` 模式下，已明确无可用字符额度时，禁止生成新的普通翻译译文。
3. `character` 模式下，配额快照可用时，先生成译文并回填，再异步结算。
4. `port` 和 `day` 模式下，客户端跳过字符余额前置判断、字符所有权版本门禁和字符不足阻断。
5. `port` 和 `day` 模式下，客户端仍必须保留登录鉴权、消费模式有效性刷新、服务端权益校验结果处理、发送风控。
6. 异步结算失败不回滚已经生成的译文。
7. 若因配额快照滞后导致服务端结算发现字符额度不足，超出部分不计入消费。
8. 服务端返回字符额度不足后，客户端刷新额度为 0，并仅在 `character` 模式下阻止后续新普通译文生成。
9. 当前 GPT 输入翻译仍暂时计入当前消费模式的翻译用量策略，后续再独立拆分 AI 结算体系。

### 消费模式门禁与结算规则

消费模式分为客户端体验门禁和服务端结算权威两个层级。

客户端职责：

1. 从消费模式策略或状态栏快照读取 `effectiveMode`，可选值为 `character`、`port`、`day`。
2. 模式未知、快照缺失或解析失败时，按 `character` 保守处理。
3. 提供统一判断函数 `shouldUseCharacterQuotaGate(effectiveMode, request)`：
   - `character`：启用字符额度轻量门禁。
   - `port`：跳过字符额度轻量门禁。
   - `day`：跳过字符额度轻量门禁。
   - no-op 无需翻译：跳过字符额度轻量门禁。
4. `port` 和 `day` 模式下，输入框预览翻译、历史消息展示翻译、历史消息手动翻译不得因字符余额不足而阻断。
5. 客户端请求可以携带 `observedConsumptionMode`；字符模式可继续携带 `expectedQuotaOwnershipVersion`，但不得用作服务端最终结算依据。
6. 服务端返回消费模式变化或权益不可用时，客户端必须刷新消费模式和状态栏，并使用短文案提示用户重试。

服务端职责：

1. 翻译服务在 prepare、settle、dispatch result、retry settlement 等所有结算入口，必须基于身份信息向 billing 解析当前 effective mode。
2. `character` 模式：
   - 使用字符资源结算。
   - 可沿用字符扣量、幂等、余额不足处理。
3. `port` 模式：
   - 不得调用逐条消息 `ConsumeUsage(resourceType=port)` 扣端口。
   - 应调用端口权益预检或 eligibility 校验，确认当前成员在当前机构/团队链路下具有可用端口权益。
   - 翻译 usage 归档为 `effectiveConsumptionMode=port`、`billingResourceType=port`、`chargedCharCount=0`、`billingStatus=prechecked`。
4. `day` 模式：
   - 不扣字符。
   - 校验按天权益有效期。
   - 翻译 usage 归档为 `effectiveConsumptionMode=day`、`billingResourceType=day`、`chargedCharCount=0`、`billingStatus=prechecked`。
5. no-op 无需翻译：
   - 不扣量。
   - 不要求端口/按天权益校验。
   - 归档为 `billingStatus=not_required`。
6. 异步重试不得继续使用固定 `translation:*:character:*` 幂等键，必须包含实际结算模式或 settlement decision 版本。

模式不一致保护：

1. 若客户端上报 `observedConsumptionMode=port/day`，服务端解析出的 effective mode 为 `character`，服务端不得静默按字符扣量。
2. 上述场景应返回 `translation consumption mode changed` 或等价业务错误，客户端刷新模式后重新发起翻译。
3. 若客户端上报 `character`，服务端解析为 `port/day`，服务端按 `port/day` 权益校验处理，并在响应中返回最新 effective mode，客户端刷新显示。
4. 若客户端未上报 observed mode，服务端按 effective mode 处理，但必须在响应中返回实际结算模式。
5. 所有模式变化错误必须可诊断，不得暴露技术栈错误给用户。

### no-op 无需翻译

以下场景不触发实际翻译，不扣量：

1. 目标语言和原文语言同属一个语言族。
2. 目标语言为中文且原文可明确判断为中文。
3. 翻译结果与原文一致。
4. 文本属于无需翻译内容。

no-op 场景也必须生成 `preparedTranslation`：

```text
translationStatus = not_required
settlementStatus = not_required
billingStatus = not_required
translatedText = sourceText
```

### preparedTranslation

`preparedTranslation` 至少包含：

```text
sourceText
translatedText
sourceLang
sourceMode
targetLang
provider
channel
mode
platform
accountId
conversationId
fingerprint
createdAt
expiresAt
translationStatus
settlementStatus
billingStatus
billingLedgerId?
reservationId?
usageVersion?
executionSide?
```

发送时必须严格校验：

```text
sourceText
sourceLang / sourceMode
targetLang
provider / channel
platform
accountId
conversationId
fingerprint
expiresAt
translationStatus
```

任一不匹配，禁止复用旧译文。

### 发送阶段

1. 点击发送不触发翻译。
2. 点击发送只读取当前匹配的 `preparedTranslation`。
3. `translationStatus = ready` 时，最终发送文本为 `translatedText`。
4. `translationStatus = not_required` 时，最终发送文本为 `sourceText`。
5. `translationStatus = loading` 时禁止发送，提示用户等待。
6. `translationStatus = failed` 时禁止发送，提示用户重试翻译。
7. 无匹配 `preparedTranslation` 时禁止发送，提示内容已变化。
8. 发送阶段只执行一次风控。

### 风控边界

风控只在“即将发送文本”时执行。

不走风控的场景：

1. 输入框上方译文预览翻译。
2. 输入框预览翻译后的异步结算。
3. 历史消息展示翻译。
4. 历史消息手动翻译。
5. no-op 无需翻译结果生成。

必须走风控的场景：

1. 点击发送按钮。
2. 按回车触发发送。
3. 任何通过托管输入框代理到社交平台原生发送动作的路径。

发送风控检查的文本必须是最终将进入社交平台输入框并被发送的文本，而不是原文草稿或过期译文。

## 异步结算接口要求

输入框预览翻译成功后，客户端进入异步结算队列，调用服务端 settle 接口完成扣量、归档和额度状态刷新。

建议接口：

```text
POST /api/v1/translations/client-executions/settle
```

请求至少包含：

```text
requestId
fingerprint
provider
channel
mode
platform
accountId
conversationId
sourceText
translatedText
sourceLang
targetLang
billingStatus
usage
observedConsumptionMode?
expectedQuotaOwnershipVersion?
clientCreatedAt
```

服务端必须保证：

1. 相同 `fingerprint` 幂等，不重复扣量。
2. no-op `billingStatus = not_required` 不扣量。
3. `character` 模式额度不足时，超出部分不计入消费，并返回最新可用额度为 0。
4. `port` 和 `day` 模式只做权益校验和归档，不扣字符量。
5. 客户端 observed mode 与服务端 effective mode 冲突时，不得静默扣量，必须返回刷新重试语义。
6. 结算成功后可归档翻译执行记录。
7. 结算失败必须返回可诊断错误，不影响客户端已展示译文。

客户端必须保证：

1. 相同 `fingerprint` 只保留一条待结算任务。
2. 结算失败可重试，并能在诊断日志中定位。
3. 服务端返回额度不足后，后续普通翻译预览不得继续生成可发送译文。
4. 缓存命中不得重复提交可计费结算。
5. `port` 和 `day` 模式下不得把字符余额不足视为翻译预览阻断条件。
6. 服务端返回模式变化或权益不可用后，必须刷新消费模式快照。

## 提示与交互

1. 翻译中点击发送，提示“译文生成中，请稍后发送”。
2. 翻译失败点击发送，提示“译文生成失败，请重试翻译”。
3. 输入内容变化导致译文过期，提示“内容已变化，请等待新译文”。
4. 额度不足时，提示“可用字符不足，暂不能生成译文”。
5. no-op 无需翻译时不展示失败态，不阻塞发送。
6. 端口权益不可用时，提示“当前端口权益不可用”。
7. 按天权益不可用时，提示“当前按天权益不可用”。
8. 消费模式已变化时，提示“消费模式已更新，请重试”。

提示文案必须短，不使用技术错误码直接面向用户。

## 验收标准

1. 输入框预览翻译不再同步等待旧 prepare / complete 链路。
2. 输入框预览翻译不触发风控。
3. 输入框预览翻译成功后能立即回填译文并生成可发送复用结果，且不会抢占输入焦点。
4. 点击发送不触发新的翻译请求。
5. 点击发送只复用当前匹配的 `preparedTranslation`。
6. 发送风控只检查最终发送文本。
7. 历史消息展示翻译不触发风控。
8. 历史消息手动翻译不触发风控。
9. 同语言或无需翻译场景不扣量，可发送。
10. 缓存命中不重复翻译、不重复扣量。
11. 异步结算重复请求不重复扣量。
12. 额度不足后阻止后续普通翻译预览继续生成可发送译文。
13. Telegram / WhatsApp 行为一致。
14. 输入过程中不丢焦、不跳动、不覆盖新输入。
15. 端口模式下翻译预览不因字符不足阻断，且不扣字符。
16. 按天模式下翻译预览不因字符不足阻断，且不扣字符。
17. 客户端 observed mode 与服务端 effective mode 不一致时，不发生静默扣字符。
18. 异步重试按实际 effective mode 处理，不复用固定 character 结算路径。

## 风险与约束

1. 若幂等指纹覆盖维度不足，可能导致重复扣量或错误复用译文，必须用测试锁定。
2. 若发送阶段仍保留翻译兜底，会破坏体验优化目标，必须移除或显式关闭。
3. 若历史消息翻译误接入发送风控，会造成展示行为被错误拦截，必须单独验证。
4. 若异步结算失败不可观测，会造成账务排查困难，必须有日志和状态。
5. 若客户端缓存与额度状态不同步，可能短时间允许展示译文但后续欠费，服务端必须以最终结算为准。
6. 若端口/按天模式只在客户端跳过门禁、服务端仍按字符结算，会再次发生误扣字符，必须服务端同步修复。
7. 若模式不一致时静默按服务端字符模式结算，用户会感知为切换无效，必须通过刷新重试保护兜底。
8. 若非字符权益校验不可观测，客服和后台无法解释为什么翻译被允许或拒绝，必须归档 effective mode 与校验结果。

## 后续迭代建议

1. AI 输入翻译独立计费，避免长期占用普通字符额度。
2. 翻译链路分段耗时面板，便于定位 provider、结算、风控耗时。
3. 机构级翻译通道健康状态与降级策略。
4. Google 官方 API、代理通道、本地通道的灰度切换。

## 锁定结论

本方案补齐输入框预览翻译与发送门禁拆分中的消费模式边界：预览阶段快速产出译文并异步结算，端口和按天模式客户端跳过字符额度门禁，服务端按 effective mode 做最终权益校验与归档，发送阶段不再翻译，只复用已准备译文并执行风控。历史消息翻译属于展示行为，不进入发送风控。后续实现必须遵守本文范围边界，不得未经授权裁剪或扩大需求。
