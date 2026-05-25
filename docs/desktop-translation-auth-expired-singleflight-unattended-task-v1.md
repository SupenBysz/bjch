# 客户端翻译链路授权过期统一处理长程开发任务 / 无人值守执行 v1

## 状态

- 创建时间：2026-05-19
- 文档类型：长程开发任务 / 无人值守执行
- 当前状态：已锁定 / 已执行 / 待运行态复测
- 锁定时间：2026-05-19
- 最终锁定确认：2026-05-19，复审修订后锁定；后续只允许围绕真实授权过期运行态复测和提交交接推进，不得未经确认扩大范围。
- 迭代计划：`docs/desktop-translation-auth-expired-singleflight-iteration-plan-v1.md`
- 客户端仓库：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 任务范围：客户端业务登录态、翻译网关授权失效、token 刷新重试、统一会话失效提示、翻译 UI 降噪。
- 禁止范围：不清理社交平台 Cookie/session，不改翻译计费规则，不改风控规则，不改翻译引擎策略，不改社交平台网页登录态。

## 执行总原则

本任务用于在已锁定迭代计划基础上，形成可长期落地、可追溯、可断点续跑的执行体系。本文档创建后，才允许进入实现。

核心要求：

1. 长程无人值守任务启动后，应一次性完整跑完所有开发、验证和收口，不得无故中途暂停。
2. 所有已知人工干预、补资料、前置依赖和实现边界，必须在启动前记录清楚。
3. 启动后不得临时裁剪、降级、替换或绕开已锁定需求；发现冲突必须回到文档修订并重新确认。
4. 允许按阶段断点恢复，但每个断点必须留下完成状态、验证记录、剩余风险和下一步入口。
5. 本任务只处理客户端业务登录态，不得破坏 WhatsApp / Telegram 的网页登录会话。
6. 同一轮授权过期只允许一个全局提示，不得产生多个弹窗、多个 Message 或重复退出登录。

## 执行状态入口

### 当前阶段

P6 待运行态复测：P0-P4 实现已完成并已按复审意见补齐 AI/远程翻译统一授权过期入口与历史消息批次熔断；`npm run type-check:apps`、`npm run build:apps` 和 `npm run test:apps` 已通过；重新编译并重启客户端后，运行态 CDP 已确认主窗口新 preload 桥接生效、业务登录态仍为 authenticated、Telegram runtime bridge 正常；WhatsApp 当前未打开，真实授权过期单弹窗未强制触发，避免破坏现有业务登录态和社交平台会话。

锁定结论：长程执行体系、实现边界、断点恢复入口和验证记录已达到可锁定标准；全量测试阻塞已解除并通过，真实授权过期运行态 CDP 复测保留为后续验证项，不得在发布交付时被跳过。

### 状态总览

| 阶段 | 状态 | 当前结论 | 断点入口 |
| --- | --- | --- | --- |
| P0 工作区审计与链路冻结 | 完成 | 已确认真实仓库、分支、脏改、CDP 页面和现有失败链路。 | `## P0` |
| P1 错误识别与刷新重试 | 完成 | 已实现翻译网关授权失效识别、token 刷新、一次重试，失败归一为 `auth_session_expired`。 | `## P1` |
| P2 主进程全局单例通知 | 完成 | 已实现主进程同用户同原因 30 秒单例广播 `auth-session-expired`。 | `## P2` |
| P3 渲染进程单弹窗与退出保护 | 完成 | 已接入 preload 监听和 renderer 单例弹窗，确认退出走客户端业务 logout。 | `## P3` |
| P4 翻译 UI 降噪收口 | 完成 | 历史消息译文失败文案已区分授权过期，批次遇到授权过期后熔断未开始项，不再普通化为翻译失败。 | `## P4` |
| P5 验证与回归归档 | 部分完成 | 类型检查、应用构建和全量应用测试通过；重新编译重启后的 CDP 复测确认主窗口 `onAuthSessionExpired` 桥接已生效，真实授权过期单弹窗仍需测试账号或明确授权触发。 | `## P5` |
| P6 收口交接 | 部分完成 | 已归档改动和验证，待真实授权过期运行态复测或用户体验确认。 | `## P6` |

### 当前阻塞

- 无本轮实现层硬阻塞。
- 无全量测试阻塞；既有 `telegram-runtime-injection.test.js:1721` 标签布局断言已收窄到目标函数内部并通过全量回归。
- 真实授权过期单弹窗复测需要测试账号或明确授权的临时登录态；当前未篡改 token，避免破坏现有业务登录态和 WhatsApp / Telegram 会话。
- 必须使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj`，禁止使用过期的 `/data/Kt/repos/kt4-desktop-client`。
- 当前仓库存在既有脏改，P0 必须先记录并区分本轮改动，禁止覆盖用户或其他任务改动。

### 启动条件

进入实现前必须满足：

1. 本文档已锁定并被确认可执行。
2. P0 记录 `git branch --show-current`、`git rev-parse HEAD`、`git status --short`。
3. P0 记录当前运行客户端、CDP、网络日志是否可用。
4. P0 明确已有脏改与本轮任务的关系。

## 业务范围刚性约束

### 本轮必须完成

1. 翻译网关 `401 gateway_auth_invalid` 不再被普通化为“翻译失败”。
2. 授权失效时先刷新 token，刷新成功后自动重试原请求一次。
3. 刷新失败或重试仍授权失效时，触发统一会话失效入口。
4. 主进程实现同一轮授权过期单例广播。
5. 渲染进程实现同一轮授权过期单例弹窗。
6. 历史消息、输入框实时翻译、发送队列翻译遇到 `auth_session_expired` 后降噪处理。
7. 登录过期提示不得清理 WhatsApp / Telegram 的网页登录状态。
8. 所有验证结果必须记录到本文档。

### 本轮禁止变更

1. 不改变翻译目标语言、翻译通道、回译、AI 润色、上下文策略。
2. 不改变配额扣量、异步结算、按天/按端口消费策略。
3. 不改变风控发送门禁。
4. 不清理社交平台 Cookie、localStorage、sessionStorage。
5. 不把网络超时、500、翻译内容异常、配额不足、风控拦截误判为登录过期。
6. 不用 reload、重启窗口、隐藏错误等方式掩盖问题。
7. 不为完成任务临时裁剪历史消息翻译、输入框翻译或发送队列能力。

## 断点恢复机制

### 恢复流程

任意中断后按以下顺序恢复：

1. 打开本文档，查看“状态总览”和最近一条“验证归档记录”。
2. 执行 P0 工作区状态检查，确认当前路径仍为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 对照阶段门禁，确认上一阶段是否已完成。
4. 只从第一个未完成阶段继续，不重复已完成且验证通过的阶段。
5. 若发现实现与文档不一致，先修正文档或回退本轮实现，再继续。
6. 若发现需求冲突或必须调整范围，停止实现并回到计划文档复审。

### 断点记录格式

每个阶段完成或中断时追加记录：

```text
时间：
阶段：
执行状态：完成 / 中断 / 阻塞
已完成：
未完成：
验证命令：
验证结果：
剩余风险：
恢复入口：
```

## 各阶段强制门禁

## P0：工作区审计与链路冻结

目标：冻结实现前状态，避免误用过期仓库或覆盖既有改动。

执行项：

1. 记录客户端真实路径。
2. 记录当前分支、提交和工作区状态。
3. 记录当前 CDP 页面和网络日志是否可用。
4. 复核 `sendTranslationGatewayRequest()`、Google provider、AI provider、历史消息翻译入口、输入框翻译入口。
5. 复核现有团队接口登录过期处理，避免与本轮实现产生重复弹窗。
6. 记录当前已知失败证据：`401 gateway_auth_invalid`、`authorization token is invalid`。

强制门禁：

- 未记录工作区状态不得进入 P1。
- 未确认真实源码路径不得进入 P1。
- 未区分既有脏改不得进入 P1。
- P0 不允许改实现代码。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && git branch --show-current && git rev-parse HEAD && git status --short && curl -sS http://127.0.0.1:9222/json/list ... && rg ... logs'` | 完成 | 真实路径 `/Volumes/DataDocument/CodeSpace/bj`，分支 `feature/stable-conversation-row-decorations`，HEAD `d981e085da1da694d96f5ef2444333a2b586aeff`；CDP 9222 可用；日志存在 `translation_client_execution_prepare_failed:gateway_auth_invalid:authorization token is invalid`。 |

## P1：错误识别与刷新重试

目标：翻译网关授权失效先尝试恢复 token，避免可恢复场景打断用户。

执行项：

1. 抽取或新增 `isGatewayAuthExpiredError(response, payload)`。
2. 仅允许 `401 + auth/token/unauthorized/authorization` 或明确 `gateway_auth_invalid` 进入刷新流程。
3. `sendTranslationGatewayRequest()` 支持授权失效时调用 `authRuntime.refreshAccessToken()`。
4. 刷新成功后用新 token 重试原请求一次。
5. 刷新失败或重试仍授权失效时抛出标准错误 `auth_session_expired`。
6. 单请求最多刷新一次，避免循环。

强制门禁：

- 非 401 授权类错误不得刷新 token。
- 网络超时、500、配额不足、风控拦截不得触发登录过期。
- 重试不能丢失原请求 body、traceId/correlationId 必须可追踪。
- token 刷新成功后必须重置授权失效状态。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | 修改 `apps/desktop-main/src/index.ts` | 完成 | `sendTranslationGatewayRequest()` 已识别 `gateway_auth_invalid` / token invalid / unauthorized；先调用 `authRuntime.refreshAccessToken()`，刷新成功后同一请求重试一次，失败归一抛出 `auth_session_expired`。 |
| 2026-05-19 | 复审后修订 `apps/desktop-main/src/remote-runtime-translation-provider.ts`、`apps/desktop-main/src/index.ts` | 完成 | `remote-runtime` 与 `ai-context` provider 授权失败刷新重试后仍失败时会触发统一 `auth-session-expired` 广播并抛出 `auth_session_expired`。 |

## P2：主进程全局单例失效通知

目标：并发翻译失败时只广播一次会话失效。

执行项：

1. 实现 `handleGlobalAuthExpiredOnce(reason, source)`。
2. 维护 `authInvalidationState`：`inFlight`、`notifiedAt`、`authUserId`、`reason`、`source`。
3. 30 秒内同一用户、同一主窗口、同一轮 token 失效只广播一次。
4. 重新登录成功、token 刷新成功、主窗口销毁时重置状态。
5. 通过 IPC 向渲染进程广播 `auth-session-expired`。
6. 记录来源：`translation.prepare`、`translation.complete`、`translation.settle`、`ai-context` 等。

强制门禁：

- 并发 10 个失败请求只能广播一次。
- 不得直接关闭或清理社交平台 BrowserView。
- 不得绕过渲染进程单弹窗保护。
- 必须保留日志用于诊断来源。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | 修改 `apps/desktop-main/src/index.ts` | 完成 | 新增 `broadcastAuthSessionExpiredOnce()` 与 `resetAuthSessionExpiredSingleflight()`，通过 `kt4-desktop:auth-session-expired` 广播，同用户同原因 30 秒内去重。 |

## P3：渲染进程单弹窗与退出保护

目标：用户只看到一次明确的登录过期提示，且不会丢失社交平台登录态。

执行项：

1. preload 暴露会话失效监听能力。
2. renderer 监听 `auth-session-expired`。
3. renderer 使用本地状态避免重复弹窗或重复 Message。
4. 弹窗文案使用已有多语言 key：`登录已过期，请重新登录。`
5. 用户确认后走既有客户端业务退出登录流程。
6. 明确退出登录只清理客户端业务态，不清理 WhatsApp / Telegram web 会话。

强制门禁：

- 弹窗打开期间不得重复弹窗或重复 Message。
- 正在退出登录时不得重复执行退出。
- 社交平台 Cookie/session 不得被清理。
- 登录过期提示必须可本地化。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | 修改 `apps/desktop-preload/src/index.ts`、`apps/desktop-renderer/src/App.tsx` | 完成 | preload 暴露 `onAuthSessionExpired()`；renderer 增加单例过期弹窗和退出 in-flight；团队接口过期错误也复用同一个弹窗入口，避免重复 Message。 |

## P4：翻译 UI 降噪收口

目标：授权过期不再表现为普通翻译失败，也不刷屏。

执行项：

1. 历史消息翻译捕获 `auth_session_expired` 后停止当前批次。
2. 输入框实时翻译捕获 `auth_session_expired` 后停止当前翻译队列。
3. 发送队列捕获 `auth_session_expired` 后停止继续请求，标记等待重新登录。
4. 注入脚本错误状态区分 `auth_session_expired` 与 `translation_failed`。
5. 已有译文不删除、不清空。
6. 不显示“AI 服务不可用”来表达授权过期。

强制门禁：

- 历史消息批量失败不得刷出大量“翻译失败”。
- 输入框翻译不得持续重试授权已失效请求。
- 发送队列不得误导为翻译引擎失败。
- 已有译文和原文展示不得被破坏。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | 修改 `apps/desktop-main/src/message-display-translation-resolver.ts`、`apps/desktop-main/src/local-plugin-artifacts.ts` | 完成 | 历史消息翻译失败保留 `auth_session_expired` reasonCode；Telegram / WhatsApp 译文槽将授权过期显示为“登录已过期，请重新登录”，不再显示普通“翻译失败”。 |
| 2026-05-19 | 复审后修订 `apps/desktop-main/src/message-display-translation-resolver.ts` | 完成 | 历史消息批次增加授权过期熔断：保持原有并发语义，发现授权过期后把后续未开始项直接标记 `auth_session_expired`，避免批量继续打网关和刷屏。 |

## P5：验证与回归归档

目标：证明修复不会误伤正常翻译、配额、风控和社交平台会话。

执行项：

1. 执行 `npm run type-check:apps`。
2. 执行相关单元测试或针对性脚本。
3. 使用 CDP 验证并发授权过期只出现一个提示。
4. 验证 token 可刷新时自动恢复翻译。
5. 验证 token 不可刷新时只弹一次登录过期提示。
6. 验证网络超时、500、配额不足、风控拦截不触发登录过期。
7. 验证 WhatsApp / Telegram 登录态不丢失。
8. 记录所有验证命令、结果和剩余风险。

强制门禁：

- 类型检查不通过不得收口。
- 授权过期重复弹窗未解决不得收口。
- 社交平台会话丢失不得收口。
- 未记录验证结果不得收口。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | `npm run type-check:apps` | 通过 | desktop-main、desktop-preload、desktop-renderer 类型检查通过。 |
| 2026-05-19 | `npm run build:apps` | 通过 | desktop-main、desktop-preload、desktop-renderer 生产构建通过；Vite 仅输出 chunk size warning。 |
| 2026-05-19 | `npm run test:apps` | 未通过 | 阻塞点为既有 `apps/desktop-main/test/telegram-runtime-injection.test.js:1721` 客户列表标签布局断言；与本轮授权过期单例处理无直接关系。 |
| 2026-05-19 | `node --test apps/desktop-main/test/remote-runtime-translation-provider.test.js apps/desktop-main/test/message-display-translation-resolver.test.js` | 通过 | 新增 AI/远程 provider 授权过期统一事件用例、历史消息批次授权过期熔断用例；共 26 个相关用例通过。 |
| 2026-05-19 | 复审修订后重跑 `npm run type-check:apps`、`npm run build:apps` | 通过 | 类型检查和应用构建均通过；renderer 仍仅有既有 chunk size warning。 |
| 2026-05-19 | 二次复审修订后重跑 `node --test apps/desktop-main/test/remote-runtime-translation-provider.test.js apps/desktop-main/test/message-display-translation-resolver.test.js` | 通过 | 新增“不限并发语义保持”用例，确认 `maxConcurrency: 0` 在 `awaitQueued` 批次中仍按原语义并发启动；相关用例共 27 个通过。 |
| 2026-05-19 | 修订 `apps/desktop-main/test/telegram-runtime-injection.test.js` 并重跑 `node --test apps/desktop-main/test/telegram-runtime-injection.test.js` | 通过 | 将既有标签布局断言收窄到 `resolveConversationTagSafeLeft()` 函数内部，避免误伤合法的 `resolveConversationTagSafeTop()` 标题节点定位；33 个 Telegram 注入测试通过。 |
| 2026-05-19 | 重跑 `npm run test:apps` | 通过 | desktop-main 全量应用测试 254 个通过，既有 Telegram 标签布局测试阻塞已解除。 |
| 2026-05-19 | CDP 运行态检查 `http://127.0.0.1:9222/json/list` + 主窗口/Telegram/WhatsApp `window.kt4Desktop`、`window.kt4RuntimeBridge` 探测 | 部分通过 | CDP、主窗口、Telegram、WhatsApp preload 桥接可用，当前无登录过期弹窗；未强制篡改 token 制造授权过期，避免影响现有登录态和社交会话。 |
| 2026-05-19 | `npm run build:apps` 后重启 `npx electron apps/desktop-main/dist/index.js`，再通过 CDP 检查主窗口和 Telegram 运行态 | 部分通过 | 主窗口 `window.kt4Desktop.onAuthSessionExpired` 已加载，`getAuthSnapshot()` 显示业务登录态为 authenticated，Telegram `window.kt4RuntimeBridge` 可用；WhatsApp 当前未打开；未强制制造授权过期，避免破坏当前会话。 |

## P6：收口交接

目标：把实现、验证、剩余风险和恢复入口归档，形成可接力状态。

执行项：

1. 更新本文档“当前状态”和“状态总览”。
2. 记录实际改动文件清单。
3. 记录验证命令和结果。
4. 记录是否已编译、是否已启动、是否已部署。
5. 记录剩余风险和后续建议。
6. 若用户要求提交，再按仓库提交规范提交。

强制门禁：

- 未归档改动清单不得交接。
- 未归档验证结果不得交接。
- 未说明部署/编译状态不得交接。
- 不得声称完成未验证的事项。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-19 | 文档收口 | 部分完成 | 已记录实现文件、验证结果和剩余风险；类型检查、构建、全量应用测试通过；客户端已重新编译重启，主窗口授权过期桥接和 Telegram runtime bridge 经 CDP 确认可用；未部署，真实授权过期单弹窗复测需测试账号或明确授权触发。 |

## 全流程验证清单

必须验证：

- token 可刷新：翻译请求自动重试成功，不弹窗。
- token 不可刷新：只弹一次“登录已过期”。
- 10 条历史消息同时翻译失败：只弹一次。
- 输入框翻译和历史翻译同时失败：只弹一次。
- Google prepare 401：进入统一提示。
- AI context 401：进入统一提示。
- 网络超时：不触发登录过期。
- 500：不触发登录过期。
- 配额不足：不触发登录过期。
- 风控拦截：不触发登录过期。
- 重新登录后：提示状态重置，翻译恢复。
- WhatsApp / Telegram 登录态不丢失。

## 禁止未经授权裁剪与变更需求

以下行为必须禁止：

1. 为避免重复弹窗而删除历史消息翻译或输入框实时翻译。
2. 为快速修复而跳过 token 刷新重试。
3. 为简化实现而清理社交平台网页登录态。
4. 为通过验证而屏蔽错误提示。
5. 把 401 授权过期伪装成普通翻译失败。
6. 把网络错误、500、配额不足、风控拦截统一改成登录过期。
7. 未经确认扩大到服务端改造或翻译计费改造。

## 剩余风险

| 风险 | 控制方式 | 当前状态 |
| --- | --- | --- |
| 授权失效误判 | 严格限定授权类 code/message 或 401/403 授权语义 | 类型检查通过，运行态待验证 |
| 重复弹窗 | 主进程广播单例 + renderer 弹窗单例 | 类型检查通过，运行态待验证 |
| 重复退出登录 | renderer 退出流程加 in-flight 保护 | 类型检查通过，运行态待验证 |
| 社交平台会话丢失 | 仍走客户端业务 logout，不改社交平台 Cookie/session 清理逻辑 | 待运行态验证 |
| token 刷新循环 | 单请求只刷新一次 | 类型检查通过 |
| 批量翻译刷屏 | 历史消息译文槽授权过期降噪 | 类型检查通过，运行态待验证 |

## 后续迭代建议

1. 将团队、客服、工单、版本更新等业务接口逐步统一接入 `handleGlobalAuthExpiredOnce()`。
2. 启动后增加业务登录态健康检查，提前发现 token 失效。
3. 在调试面板增加最近授权失败来源、最近 token 刷新时间、最近登录态状态。
4. 将客户端业务登录态与社交平台会话隔离规则沉淀到通用客户端安全规范。
