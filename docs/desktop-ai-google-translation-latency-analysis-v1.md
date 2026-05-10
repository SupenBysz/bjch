# 客户端 AI 与 Google 翻译延迟优化记录 v1

## 状态

- 记录时间：2026-05-10
- 结论状态：AI 翻译优化方向已确认，Google 本地翻译链路已完成首轮核查。
- 适用范围：客户端对话输入框译文预览、右侧 AI 按钮、消息译文展示、发送前翻译校验。

## AI 翻译优化方案记录

### 已确认方向

AI 翻译优先保障客户操作链路体验，不以简单限频作为首选手段。服务端需要用队列分层和 worker pool 承接并发，而不是让所有 AI 任务挤在同一条串行队列内。

### 核心方案

1. 将 AI 请求拆成高优先级与低优先级两类。
   - 高优先级：输入框 AI 润色翻译、AI 生成回复、发送前必须完成的用户主动操作。
   - 低优先级：消息列表自动译文、历史上下文补译、后台批量刷新。
2. 服务端从单 worker 调整为可配置 worker pool。
   - 先支持配置并发数，按环境压测后扩容。
   - 目标是支撑高峰 500 QPS 的产品体验，但需要通过队列、超时、熔断保护服务稳定性。
3. 对低优先级自动译文增加让路策略。
   - 高优先级进入时，低优先级不得持续占满执行槽。
   - 同一会话同一消息的重复自动译文只保留最新有效请求。
4. 客户端输入侧继续保持 latest-only。
   - 用户连续输入时取消或忽略旧请求结果。
   - UI 立即进入处理态，避免等待服务端返回后才显示动效。
5. 增加可观测分段耗时。
   - queueWaitMs：排队耗时。
   - providerLatencyMs：模型/供应商耗时。
   - billingMs：字符扣量或计费耗时。
   - totalMs：端到端耗时。

### 服务端现状

`kt4-translation-dispatch-service` 当前在 `internal/service/translation/service.go` 中只启动一个 `runWorker()`；应用启动处 `internal/app/app.go` 使用 `NewMemoryMessageFlow(32)`。因此 AI 上下文翻译、润色翻译、回复建议会进入同一条串行消费链路，容易被自动译文或历史补译阻塞。

## Google 本地翻译链路分析

### 关键结论

当前 `google-local` 不是离线模型，也不是纯本机毫秒级计算。它是“客户端本地执行翻译请求”，但实际主路径会通过 Electron 主进程 `net.fetch` 请求 Google 公共接口：

`https://translate.googleapis.com/translate_a/single`

因此速度受 Google 网络连通性、DNS、代理、证书、地区路由、Electron 网络栈状态影响。

### 当前代码链路

1. 对话输入框请求翻译预览。
2. `apps/desktop-main/src/index.ts` 的 `kt4-desktop:runtime-request-translation-preview` 进入主进程。
3. 非 AI provider 时选择当前主翻译 provider，默认是 `google-local`。
4. `translationOrchestrator.translate(...)` 调用 `googleLocalTranslationProvider.translate(...)`。
5. Google provider 先调用平台侧 `prepareLocalTranslationExecution(...)`。
6. 然后调用 `googleLocalTranslationDriver.translate(...)`。
7. Driver 优先走 `googleLocalTranslationWebApiClient.translate(...)`。
8. Web API client 通过 Electron `net.fetch` 请求 `translate.googleapis.com`。
9. 成功后调用平台侧 `completeLocalTranslationExecution(...)` 提交结果和用量。
10. 最后返回预览译文并刷新用量状态。

### 容易误判的点

- “输入框内容直译”默认可走 `google-local`。
- “带上下文的消息译文展示”当前会走 `translate_with_context`，策略映射到 `ai-context`，不是 Google。
- 客户如果反馈消息区自动译文慢，大概率慢在 AI 队列或 AI 服务，而不是 Google 本地直译。

## 实测记录

### CDP 走客户端 google-local 预览

测试位置：local-dev 运行中的 Telegram Web 目标页。

| 样本 | 结果 | 端到端耗时 |
| --- | --- | ---: |
| 首次冷请求 | 成功 | 3183ms |
| 相同文本重复请求 | 命中预览缓存 | 1ms |
| 第二条冷请求 | 成功 | 1624ms |

结论：缓存命中时几乎无感；冷请求不是毫秒级，且存在 1.6s 到 3.2s 的波动。

### local-dev 系统层直连 Google

同一机器用 Node `fetch` 直连 `translate.googleapis.com`，5 次均约 10.5s 后失败；用 `curl` 直连和强制 IPv4 都在 5s connect timeout。Electron `net.fetch` 却能在 1.6s 到 3.2s 内成功，说明当前慢点和网络栈/代理/路由差异强相关。

## 优化建议

1. 给 google-local 增加分段耗时埋点。
   - prepareMs
   - googleApiMs
   - completeMs
   - cacheHit
   - fallbackSource
2. 明确 UI 展示当前 provider。
   - 输入框直译显示 Google 或 GPT 通道。
   - 上下文 AI 翻译不要让用户误以为走 Google。

## 输入框与历史手动翻译补充分析

### 实测补充

测试位置：local-dev 运行中的 Telegram Web 目标页，当前会话 `-5181715264`。

| 场景 | 通道/模式 | 端到端耗时 | 结论 |
| --- | --- | ---: | --- |
| 输入框冷请求直译 | `google-local / translate` | 2228ms | Google 冷请求有明显网络耗时，缓存命中可降到毫秒级。 |
| 输入框 GPT 润色翻译 | `ai-context / refine_translate` | 2938ms | 不带历史上下文，耗时可接受但仍需要 AI worker 优先级保障。 |
| 历史消息手动重翻 | `ai-context / translate_with_context`，默认上下文 | 16387ms | 明显过慢，主要耗时在 AI dispatch/model 阶段。 |
| 历史消息手动重翻 | `ai-context / translate_with_context`，短上下文 | 6146ms | 减少上下文后显著变快，说明 prompt/context 规模是关键变量。 |
| 归档上下文查询 | 本地归档查询 | 3ms | 不是主要瓶颈。 |

### 链路差异

- 输入框 Google 直译：180ms 输入防抖后，进入 `requestLocalTranslationPreview`，再走 `google-local` provider。该链路会先调用平台侧 `client-executions/prepare`，再由 Electron `net.fetch` 请求 Google，最后调用 `client-executions/complete`。
- 输入框 GPT 通道：同样进入 `requestLocalTranslationPreview`，但 provider 为 `ai-context` 且 `aiMode = input_refine_translate`，最终转为 `refine_translate`。该链路不带历史上下文，prompt 相对轻。
- 历史消息手动重翻：点击消息译文区域 AI 操作后进入 `requestAIMessageDisplayRetranslate`，会查当前消息和会话上下文，再调用 `requestTranslationWithPipeline`，最终以 `translate_with_context` 进入 AI dispatch。默认上下文最多 8 条，prompt 明显更重。

### 补充优化建议

1. 输入框翻译保持 debounce + latest-only。
   - 用户持续输入时只保留最后一次冷请求。
   - 重复同文优先读预览缓存。
2. 历史手动重翻默认降低上下文规模。
   - 手动重翻优先使用目标消息 + 最近 1 到 2 条关键上下文。
   - 只有用户明确选择“结合更多上下文”时再扩展到 8 条或更多。
3. 历史手动重翻增加缓存和同文复用。
   - 同一消息、同一目标语言、同一模式命中历史译文时直接返回。
   - 手动强制刷新才绕过缓存。
4. 服务端 AI dispatch 增加优先级。
   - 输入框 AI 与历史手动重翻属于用户主动操作，应高于自动消息译文。
5. Google 请求失败或过慢时给出可诊断错误。
   - 区分 connect timeout、HTTP 错误、解析失败、prepare/complete 失败。
6. 如果浏览器 surface fallback 后续启用，必须避免单 surface 串行阻塞。
   - 当前 browser surface manager 有串行执行特征，不能作为高并发路径。
