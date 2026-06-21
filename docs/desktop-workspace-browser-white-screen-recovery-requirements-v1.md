# Desktop Workspace Browser 白屏恢复需求方案 V1

状态：已锁定
创建日期：2026-06-21
最近审阅日期：2026-06-21
锁定日期：2026-06-21

关联迭代计划：`docs/desktop-workspace-browser-white-screen-recovery-iteration-plan-v1.md`
关联长程执行：`docs/desktop-workspace-browser-white-screen-recovery-unattended-task-v1.md`

## 背景

4.7.6-beta.1 发布后，多名客户反馈社交端口加载页出现白屏、长期停留加载页、恢复完成后再次打开端口仍需要重新加载等问题。该问题集中发生在 WhatsApp / Telegram 这类由 desktop main 进程 BrowserView 承载的平台页面上，且在启动自动恢复、保活数量提升、多个端口后台预热后更容易被用户感知。

本方案目标不是降低保活数量来绕过问题，也不是清理登录态让用户重新扫码，而是修复 BrowserView 导航状态和健康状态的事实源，让失败页、坏 WebContents、隐藏预热失败都能被识别并恢复。

## 实锤根因

当前问题不是单一平台页面偶发白屏，而是 BrowserView 生命周期状态机存在事实源不一致：

1. `apps/desktop-main/src/index.ts:19897` 的 `navigateWorkspaceBrowserView()` 在 `loadURL()` 成功前提前把 `handle.currentUrl` 写成目标地址。
2. 同函数中 `loadURL().catch()` 只打印错误，不把 handle 标记为失败，也不向调用方返回失败。
3. `syncWorkspaceBrowserView()` 只判断 `currentUrl !== binding.sourceUrl`、真实 URL 为空或 `about:blank` 时才重新导航，没有把 `data:text/html,chromewebdata`、`chrome-error://`、非允许主框架 URL、失败状态、crashed / stale WebContents 纳入强制恢复条件。
4. `warmWorkspaceBrowserView()` 在隐藏预热中等待 `navigationPromise` 后直接返回 `status: 'ready'`，没有校验最终真实 URL、页面健康状态和平台 ready 信号。
5. 自动恢复 worker 对 `warmWorkspaceBrowserView()` 的非 skipped 结果默认推进为 ready，导致左侧头像可能变彩色，但实际端口打开时是白屏或错误页。
6. `scheduleWorkspaceBrowserLoadWatch()` 只对当前可见且 desiredState 匹配的实例做恢复，隐藏预热失败不会被主动纠正。
7. 4.7.6-beta.1 前后提升保活和自动恢复能力后，坏 handle 被保留、复用和误判 ready 的概率上升，用户感知被放大。

一句话根因：

> BrowserView 当前用“期望 URL”冒充“已成功加载 URL”，隐藏预热失败又被误标 ready，导致坏 WebContents 被保活池长期复用，端口打开时就表现为白屏或长时间加载。

## 修复原则

1. 成功才更新事实源：`currentUrl` 只能表示最后一次已成功验证的主框架 URL，不允许表示“将要加载的目标 URL”。
2. 失败必须可观测：`loadURL` 失败、主框架失败、错误页、crash、destroy、非允许 URL 都必须进入 handle 健康状态。
3. 预热不能污染可见打开：隐藏预热失败不能把端口标记为 ready，也不能让坏 handle 在用户点击时直接复用。
4. 恢复优先于重建：能通过重新导航恢复的先重试，重复失败、crashed、destroyed、状态不可信时才销毁重建。
5. 保活不等于无条件保留：保活池保留的是健康或可恢复的 WebContents，失败 / crashed handle 必须优先淘汰或重建。
6. 不裁剪业务功能：不取消自动恢复、不取消保活、不清登录态、不移除插件注入、不裁剪翻译、客户信息、快捷输入、代理等功能。
7. 不引入高频轮询：恢复探测必须事件驱动和少量延迟校验，不能通过短间隔定时器兜底。

## 不裁剪范围

本修复不得做以下事情：

1. 不降低默认保活作为唯一修复手段。
2. 不清理端口 partition、cookie、localStorage、IndexedDB 或平台登录态。
3. 不删除用户端口、偏好设置、快捷输入、翻译设置、代理设置或本地数据库。
4. 不取消启动自动恢复入口和左侧头像恢复进度。
5. 不取消 WhatsApp / Telegram 插件注入、译文预览、历史译文、语音翻译、客户标签、重粉信息。
6. 不把平台重新扫码作为验收成功。
7. 不用全局 document 轮询、全局高频 setInterval 或粗暴 reload all 作为常态恢复策略。

## 状态模型

BrowserView handle 需要至少具备下列状态字段或等价能力：

```ts
type WorkspaceBrowserNavigationStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'unconfirmed'
  | 'failed'
  | 'crashed'
  | 'stale';
```

推荐字段：

```ts
type WorkspaceBrowserViewHealth = {
  navigationStatus: WorkspaceBrowserNavigationStatus;
  currentUrl: string | null;
  navigationTargetUrl: string | null;
  lastSuccessfulUrl: string | null;
  lastNavigationStartedAt: number | null;
  lastNavigationFinishedAt: number | null;
  lastNavigationFailedAt: number | null;
  lastNavigationError: string | null;
  consecutiveNavigationFailures: number;
};
```

语义：

1. `currentUrl` 和 `lastSuccessfulUrl` 只在主框架成功并通过 URL 健康校验后更新。
2. `navigationTargetUrl` 表示正在尝试加载的目标，不得替代 `currentUrl`。
3. `failed` 表示上次导航失败，但 WebContents 可能仍可复用。
4. `crashed` 表示需要销毁重建。
5. `unconfirmed` 表示页面 URL 看似正确，但平台 ready 信号未确认，自动恢复不能展示为完全成功。

## 健康判定

可判定为 ready 的最小条件：

1. WebContents 未 destroyed。
2. WebContents 未 crashed。
3. 主框架真实 URL 不为空。
4. 主框架真实 URL 不是 `about:blank`。
5. 主框架真实 URL 不是 `data:text/html,chromewebdata` 或同类 Chromium 错误页。
6. 主框架真实 URL 不是 `chrome-error://`。
7. 主框架真实 URL 与绑定的 `sourceUrl` 同源，或被明确允许。
8. 对 WhatsApp / Telegram，平台页面存在基本 ready 信号；如果 URL 正确但平台还未 ready，只能标记为 `unconfirmed`，不能标记为 `ready`。

需要恢复的条件：

1. URL 为空、`about:blank`、`chrome-error://`、`data:text/html,chromewebdata`。
2. 非同源主框架 URL，且不是允许的登录 / 跳转状态。
3. `navigationStatus` 为 `failed`、`crashed`、`stale`。
4. WebContents destroyed。
5. 连续多次导航失败。
6. 自动恢复标记 ready 但用户打开时实际 URL 不健康。

## 功能需求

### P0 导航事实源修复

1. `navigateWorkspaceBrowserView()` 不得在 `loadURL()` 前更新 `currentUrl`。
2. 导航开始时只更新 `navigationTargetUrl`、`navigationStatus: 'loading'` 和开始时间。
3. 主框架成功加载并通过健康校验后，才更新 `currentUrl` / `lastSuccessfulUrl`，并标记 `ready` 或 `unconfirmed`。
4. `loadURL()` catch、`did-fail-load`、`render-process-gone`、`destroyed` 必须标记失败或崩溃状态。
5. `navigateWorkspaceBrowserView()` 必须让调用方能知道本次导航成功、失败或未确认，不能吞掉失败后继续当成功。

### P0 可见激活恢复

1. `syncWorkspaceBrowserView()` 在 attach 前后必须读取真实 URL 和 handle 健康状态。
2. 如果真实 URL 不健康或状态为 failed / crashed / stale，必须重新导航或销毁重建。
3. 如果重复恢复失败，必须销毁旧 handle 并创建新 BrowserView。
4. 重建不得清理平台 session 数据。
5. 可见激活应优先保障用户看到可用页面，而不是复用一个状态不可信的保活实例。

### P0 隐藏预热修复

1. `warmWorkspaceBrowserView()` 只能在最终健康校验通过后返回 `ready`。
2. URL 正确但平台 ready 信号不足时返回 `unconfirmed`。
3. 导航失败、错误页、crash、destroy 时返回 `failed`，并记录原因。
4. 返回 `failed` 或 `unconfirmed` 时，自动恢复 UI 不得把头像渲染成完全成功的彩色状态。
5. 隐藏预热失败不得阻止用户后续手动打开端口时进行可见恢复。

### P0 自动恢复状态同步

1. 自动恢复 worker 必须使用 `warmWorkspaceBrowserView()` 的真实状态。
2. `ready`：头像进度完成并变彩色。
3. `unconfirmed`：进度完成但使用待确认状态，不得误导为完全成功。
4. `failed`：环形进度变浅红色，保留失败原因。
5. `skipped`：保持现有跳过语义。
6. 自动恢复结束不代表所有端口都已经可见可用；每次用户点击端口仍必须做可见激活健康校验。

### P0 保活池健康治理

1. 保活池不得把 crashed / destroyed / 连续失败 handle 当成健康热实例。
2. 池淘汰优先级应为 failed / crashed / stale，再到最久未使用非当前实例。
3. 当前可见实例不能被池淘汰。
4. 保活上限保持当前产品策略，不通过降低上限掩盖状态机问题。
5. 环境变量调试保活上限继续保留，但不得作为普通用户修复要求。

### P1 诊断和日志

1. 导航开始、成功、失败、错误页识别、crash、重建、预热结果、可见恢复都要有结构化日志。
2. 日志必须脱敏 URL、token、手机号、账号、代理密码等敏感信息。
3. 诊断快照中增加端口 BrowserView 健康状态、真实 URL 分类、失败次数、最后错误原因。
4. 支持用户反馈时快速判断是网络失败、平台错误页、进程崩溃、插件注入失败还是状态机误判。

### P1 测试覆盖

必须补齐回归测试：

1. `loadURL` 失败不会更新 `currentUrl`。
2. `loadURL` 失败后 `warmWorkspaceBrowserView()` 不返回 ready。
3. 真实 URL 为 `data:text/html,chromewebdata` 时可见激活会重新导航或重建。
4. 真实 URL 为 `about:blank` 时可见激活会重新导航。
5. 非允许 URL 不会被当成健康页面。
6. 自动恢复 `failed` / `unconfirmed` 不会被 UI 误渲染为 ready。
7. 保活池优先淘汰失败 handle。
8. 重建 BrowserView 不清理 session / partition。

## 验收标准

1. 模拟 `loadURL` 失败后，端口不会被标记 ready。
2. 模拟 `chrome-error://` 或 `data:text/html,chromewebdata` 后，用户点击端口能触发恢复。
3. 自动恢复完成后，只有真实可用端口头像变彩色。
4. 失败端口显示浅红色失败状态，不误导用户。
5. 覆盖安装和修复后，WhatsApp / Telegram 登录态不丢失。
6. 多端口恢复时，白屏端口不会长期停留坏 handle。
7. 不引入新的高频定时器。
8. 不裁剪既有翻译、客户信息、标签、重粉、快捷输入、代理和更新能力。
9. Windows 低配客户机上不会因为恢复逻辑导致 CPU 长时间满载。
10. 4.7.6-beta.2 或后续测试包验证通过后，才能作为白屏修复对外发布。

## 审阅结论

本方案已补齐以下原方案缺口：

1. 补齐 `currentUrl` 成功后更新的事实源约束。
2. 补齐隐藏预热失败不能标记 ready 的约束。
3. 补齐 `unconfirmed` 状态，避免 URL 正确但平台未 ready 时误导用户。
4. 补齐错误页、crash、destroyed、非允许 URL 的恢复判定。
5. 补齐保活池健康淘汰策略。
6. 补齐不清理登录态、不降低保活作为唯一修复、不裁剪功能的硬边界。
7. 补齐测试、诊断和发布验收门槛。

结论：需求方案已达到可锁定标准。
