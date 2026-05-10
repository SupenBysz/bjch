# 输入框翻译预览异步结算与发送门禁拆分需求方案 v1

## 文档状态

- 创建日期：2026-05-11
- 文档类型：需求方案
- 适用仓库：kt4-desktop-client
- 适用范围：Telegram / WhatsApp 对话输入框译文预览、发送前译文复用、发送风控、翻译异步结算
- 状态：已锁定
- 关联文档：`docs/desktop-translation-latency-optimization-requirements-v1.md`
- 关联文档：`docs/desktop-composer-source-language-same-language-bypass-requirements-v1.md`
- 迭代计划：`docs/desktop-composer-preview-async-settlement-send-gate-iteration-plan-v1.md`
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

### 本次不纳入

1. 不重构历史消息展示翻译的整体策略。
2. 不重构历史消息手动翻译的性能优化方案。
3. 不改变右侧 AI 按钮的上下文生成回复能力。
4. 不改变风控规则体系。
5. 不新增独立 AI token、余额或模型计费体系。
6. 不更换 Google 官方付费 API。
7. 不扩大到批量历史消息自动补译。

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

1. 客户端使用最新配额快照做轻量前置判断。
2. 已明确无可用额度时，禁止生成新的普通翻译译文。
3. 配额快照可用时，先生成译文并回填，再异步结算。
4. 异步结算失败不回滚已经生成的译文。
5. 若因配额快照滞后导致服务端结算发现额度不足，超出部分不计入消费。
6. 服务端返回额度不足后，客户端刷新额度为 0，并阻止后续新普通译文生成。
7. 当前 GPT 输入翻译仍暂时计入字符用量，后续再独立拆分 AI 结算体系。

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
billingStatus = non_billable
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
clientCreatedAt
```

服务端必须保证：

1. 相同 `fingerprint` 幂等，不重复扣量。
2. no-op `billingStatus = non_billable` 不扣量。
3. 额度不足时，超出部分不计入消费，并返回最新可用额度为 0。
4. 结算成功后可归档翻译执行记录。
5. 结算失败必须返回可诊断错误，不影响客户端已展示译文。

客户端必须保证：

1. 相同 `fingerprint` 只保留一条待结算任务。
2. 结算失败可重试，并能在诊断日志中定位。
3. 服务端返回额度不足后，后续普通翻译预览不得继续生成可发送译文。
4. 缓存命中不得重复提交可计费结算。

## 提示与交互

1. 翻译中点击发送，提示“译文生成中，请稍后发送”。
2. 翻译失败点击发送，提示“译文生成失败，请重试翻译”。
3. 输入内容变化导致译文过期，提示“内容已变化，请等待新译文”。
4. 额度不足时，提示“可用字符不足，暂不能生成译文”。
5. no-op 无需翻译时不展示失败态，不阻塞发送。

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

## 风险与约束

1. 若幂等指纹覆盖维度不足，可能导致重复扣量或错误复用译文，必须用测试锁定。
2. 若发送阶段仍保留翻译兜底，会破坏体验优化目标，必须移除或显式关闭。
3. 若历史消息翻译误接入发送风控，会造成展示行为被错误拦截，必须单独验证。
4. 若异步结算失败不可观测，会造成账务排查困难，必须有日志和状态。
5. 若客户端缓存与额度状态不同步，可能短时间允许展示译文但后续欠费，服务端必须以最终结算为准。

## 后续迭代建议

1. AI 输入翻译独立计费，避免长期占用普通字符额度。
2. 翻译链路分段耗时面板，便于定位 provider、结算、风控耗时。
3. 机构级翻译通道健康状态与降级策略。
4. Google 官方 API、代理通道、本地通道的灰度切换。

## 锁定结论

本方案锁定输入框预览翻译与发送门禁拆分：预览阶段快速产出译文并异步结算，发送阶段不再翻译，只复用已准备译文并执行风控。历史消息翻译属于展示行为，不进入发送风控。后续实现必须遵守本文范围边界，不得未经授权裁剪或扩大需求。
