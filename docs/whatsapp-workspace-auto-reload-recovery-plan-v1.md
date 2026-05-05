# WhatsApp Workspace 自动重载恢复治理方案 V1

## 状态

- 文档状态：已锁定。
- 需求来源：用户反馈 WhatsApp 使用过程中会自动重新加载，甚至打字过程中页面突然刷新。
- 修订目标：从代码和逻辑层面定位 reload / destroy / cache clear 的真实触发链路，形成可执行且不误伤现有功能的修复方案。
- 实现状态：未修改实现代码。
- 范围边界：只治理 workspace BrowserView 自动恢复链路，不重构翻译、建档、主题、托管输入框发送主流程。
- 迭代计划：`docs/whatsapp-workspace-auto-reload-recovery-iteration-plan-v1.md`。
- 长程执行：`docs/whatsapp-workspace-auto-reload-recovery-long-running-unattended-execution-v1.md`。

## 问题结论

当前自动重载不是 WhatsApp 托管输入框直接调用 `location.reload` 造成。仓库内 WhatsApp 注入脚本未发现直接 `location.reload` 或 `window.location` 重载行为。

已确认的重载来源集中在 `apps/desktop-main/src/index.ts` 的 workspace BrowserView 恢复链路：

1. takeover 检测命中后调用 `webContents.reloadIgnoringCache()`。
2. platform error / broken login 检测命中后调用 `clearPlatformRuntimeCaches(...)` 和 `webContents.loadURL(...)`。
3. hard resync 检测命中后调用 `destroyWorkspaceBrowserView(...)`，再重新 `syncWorkspaceBrowserView(...)`。
4. load watchdog 命中空白页或 chrome error 页后 destroy 并重建。

因此问题本质是：恢复检测条件过宽、恢复动作过重、恢复调度缺少单飞去重、恢复前缺少用户输入保护。

## 代码证据

### 1. takeover 检测扫全页面文本

入口：`apps/desktop-main/src/index.ts`

- `buildWorkspaceTakeoverDetectScript()` 读取 `document.body.innerText`。
- `maybeResetWorkspaceSessionForTakeover()` 命中后执行 `view.webContents.reloadIgnoringCache()`。

问题：

- 检测不是限制在可见 modal / dialog。
- 客户聊天内容、系统消息、列表文本只要包含类似“另一窗口 / open in another window”就可能触发 reload。
- reload 动作没有检查输入框是否有草稿。

### 2. broken-login 检测使用正常页面也可能出现的文案

入口：`apps/desktop-main/src/index.ts`

- `buildWorkspacePlatformErrorDetectScript()` 将以下文案作为登录页特征：
  - `在手机上使用 WhatsApp`
  - `use whatsapp on your computer`
  - `端到端加密`
  - `end-to-end encrypted`
- 真实 WhatsApp 已登录页面也会出现这些文案。

运行态证据：

- CDP 检测当前已登录 WhatsApp 页面时，`loginMatch` 命中了 `在手机上使用 WhatsApp` 和 `端到端加密`。
- 当前没有触发 reload 的原因只是 `hasPaneSide=true` 且 `serviceWorkerState=ok`。
- 如果 WhatsApp DOM 短暂重排、窄布局隐藏侧栏、加载中侧栏未挂载，存在误判空间。

### 3. broken-login / platform-error 恢复动作过重

入口：`apps/desktop-main/src/index.ts`

- `maybeRecoverWorkspacePlatformError()` 在 `hasError` 时执行：
  - `clearPlatformRuntimeCaches(...)`
  - `handle.view.webContents.loadURL(handle.binding.sourceUrl)`
- 在 `hasBrokenLogin` 时也执行同样的 reload 链路。

问题：

- 对用户来说这是整页重新加载。
- 对 WhatsApp 来说会重置 service worker / cache storage / shader cache / cache。
- 对输入体验来说，如果用户正在输入，草稿可能中断或丢失。

### 4. hard resync 多定时器没有单飞保护

入口：`apps/desktop-main/src/index.ts`

- `scheduleWorkspaceBrowserHardResync(instanceId, [160, 620, 1400], reason, details)`
- 每个 delay 都会重新读取当前 handle。
- 如果第一个 timer 已经 destroy 并重建成功，后续 timer 仍可能拿到新 handle 并再次 destroy。

问题：

- 一次异常可能造成多次重建。
- 恢复成功后没有 generation token 阻止旧 timer 继续操作新 handle。

### 5. error recovery probe 没有统一 timer 管理

入口：`apps/desktop-main/src/index.ts`

- `scheduleWorkspacePlatformErrorRecoveryProbe(handle, [300, 1200, 2800, 5200, 8600])`
- 在 `did-finish-load` 和 `did-stop-loading` 中都会调用。
- 当前没有 instance 级 timer map、generation、inFlight。

问题：

- 一次页面加载可能产生多组 probe。
- 多组 probe 会同时读取页面状态并可能重复触发恢复。

### 6. destroy 会清恢复状态，可能放大重复恢复

入口：`apps/desktop-main/src/index.ts`

- `destroyWorkspaceBrowserView()` 会删除：
  - `workspaceBrowserPlatformErrorRecoveryAttempts`
  - `workspaceBrowserBrokenLoginRecoveryAttempts`
  - `workspaceBrowserResetAttempts`

问题：

- 这些 attempt map 绑定在旧 handle 生命周期。
- 一旦 destroy 重建，下一轮误判又可重新从 0 开始触发恢复。
- 如果误判条件持续存在，会形成 reload / rebuild 反复。

## 修复目标

1. 正常聊天、打字、切换会话时，不允许自动 reload / hard rebuild。
2. 真实崩溃、真实空白页、真实 WhatsApp error 仍可以恢复。
3. 恢复动作必须按风险分级，不再一命中就清缓存和整页 reload。
4. 每次恢复必须可追踪，能看出触发原因、检测输入、动作级别和是否因草稿延后。
5. 一次异常最多触发一次恢复动作，旧 timer 不得 destroy 新 handle。
6. 修复范围限制在 workspace BrowserView 恢复治理，不扩大到其他业务。

## 恢复分级

### L0 observe only

只记录诊断，不改变页面。

适用：

- 可疑文案命中，但页面仍存在聊天列表、消息区域、composer、runtime installed 等正常信号。
- service worker 单次异常。
- DOM 暂时不可读。
- 用户正在输入或 composition 中。

### L1 soft autofix

只执行非破坏性动作。

允许动作：

- `applyWorkspaceAutofix(...)`
- 重新注入 KT4 runtime
- 重新应用主题
- 重新同步 bounds

禁止动作：

- `reloadIgnoringCache`
- `loadURL`
- `clearPlatformRuntimeCaches`
- `destroyWorkspaceBrowserView`

### L2 delayed reload

延迟整页 reload，只允许在页面被确认不可用且无草稿时触发。

允许动作：

- 普通 `loadURL(binding.sourceUrl)` 或等价的非清缓存 reload。
- 重新注入 KT4 runtime、重新应用主题、重新同步 bounds。

禁止动作：

- 默认禁止 `clearPlatformRuntimeCaches(...)`。
- 默认禁止清 service worker、cache storage、indexdb、localstorage 或 cookies。
- 默认禁止 `destroyWorkspaceBrowserView(...)`。

前置条件：

- 当前 instance 是 active workspace。
- 连续两次以上检测为不可用。
- 没有托管输入框草稿。
- 没有 IME composition。
- 页面没有正常 WhatsApp 信号。
- 当前没有 recovery inFlight。

清缓存只能作为单独的高风险恢复动作，并且必须满足：

- 已确认可见 WhatsApp error 页或 service worker / cache 损坏稳定复现。
- 连续多轮 detector snapshot 均无正常 WhatsApp 信号。
- 无草稿、无 composition。
- 诊断中记录 `cacheClearAllowed=true`、触发证据和执行结果。
- 不清 cookies 和用户登录态。

### L3 hard rebuild

销毁 BrowserView 并重建。

只允许：

- `render-process-gone`
- 主 frame 持续失败且当前 URL 是 `about:blank` 或 `data:text/html,chromewebdata/`
- BrowserView 已不可访问或 webContents 已销毁

禁止：

- 仅凭全页面文本匹配触发 hard rebuild。
- 仅凭 service worker 异常触发 hard rebuild。
- 有草稿时触发 hard rebuild，除非 webContents 已崩溃且无法读取页面。

## 检测条件收口

### takeover 检测

旧逻辑：

- 扫 `document.body.innerText`。

新逻辑：

1. 只检查可见 modal / dialog / overlay。
2. 候选容器必须满足：
   - `role="dialog"` 或可见 overlay 结构。
   - 尺寸达到弹窗阈值。
   - 有明确主按钮。
   - 文案在弹窗容器内，而不是全页面文本。
3. 命中后默认 L1 soft autofix。
4. 只有可见弹窗持续存在且无草稿时，才允许 L2 delayed reload。

### broken-login 检测

旧逻辑：

- `loginPatterns` 命中文案 + service worker 异常 + 无侧栏。

新逻辑：

必须同时满足：

1. 无 `#pane-side`。
2. 无消息列表主体。
3. 无 footer composer。
4. 无 KT4 runtime ready 状态。
5. 无当前 conversation snapshot。
6. 非 WhatsApp 同步加载文案。
7. 连续两轮以上检测稳定。
8. 无草稿、无 composition。

以下情况必须判定为正常或观察态：

- 页面包含 `端到端加密`。
- 页面包含 `在手机上使用 WhatsApp`。
- 页面只有 service worker 单次异常。
- 页面处于窄布局导致 `#pane-side` 暂时不存在，但有消息区或 composer。

### platform error 检测

`hasError` 不再只依赖 title 或全页文本。

需要同时满足：

- 可见错误页主体存在。
- 没有正常 WhatsApp 根容器。
- 没有 composer / message list。
- URL 仍是 WhatsApp 主域。
- 检测稳定超过阈值。

## 输入保护

恢复动作执行前必须读取输入状态。

输入状态来源：

1. 页面内托管输入框：
   - `.kt4-whatsapp-managed-composer-input`
   - `data-kt4-managed-composer-input="true"`
2. 页面内诊断：
   - `window.__kt4WhatsAppManagedComposerDrafts`
   - outgoing diagnostics 中的 managed composer state
3. 原生 composer 兜底：
   - 当前可见 WhatsApp composer 文本
4. composition 状态：
   - managed composer composing flag
   - active element IME 状态可用时读取

保护规则：

- `draftLength > 0` 时禁止 L2 reload 和 L3 hard rebuild。
- `composing=true` 时禁止 L2 reload 和 L3 hard rebuild。
- 输入中只允许 L0 / L1。
- 如果必须恢复，先记录 `recovery_blocked_by_draft`，等待草稿清空或用户手动刷新。
- renderer 已崩溃时无法读取草稿，才允许 L3，但必须记录 `draftStateReadable=false`。

## 单飞与去重

新增 instance 级 recovery controller。

建议状态：

```text
workspaceBrowserRecoveryStates[instanceId] = {
  generation,
  inFlight,
  lastAction,
  lastReason,
  timers,
  lastDetectorSnapshot,
  lastBlockedByDraftAt
}
```

规则：

1. 每个 BrowserView handle 创建时生成 `handle.generation`。
2. 所有 recovery timer 捕获 generation。
3. timer 执行前必须确认：
   - 当前 handle 仍存在。
   - 当前 handle.generation 等于 timer generation。
   - 当前 instance 没有 inFlight recovery。
4. 一次异常最多进入一次 L2 或 L3。
5. L2 / L3 完成后清理旧 timer。
6. 新 handle 创建后，旧 generation timer 不得操作新 handle。

## 诊断要求

每次检测和恢复必须记录：

- `instanceId`
- `platform`
- `generation`
- `reason`
- `level`: L0 / L1 / L2 / L3
- `action`: observe / autofix / delayed_reload / hard_rebuild
- `detectorSnapshot`
  - `hasPaneSide`
  - `hasMessageList`
  - `hasComposer`
  - `hasRuntimeInstalled`
  - `hasConversationSnapshot`
  - `hasVisibleDialog`
  - `serviceWorkerState`
  - `title`
  - `url`
- `inputSnapshot`
  - `draftLength`
  - `nativeDraftLength`
  - `composing`
  - `activeElement`
  - `draftStateReadable`
- `blocked`
- `blockedReason`
- `timerCount`
- `inFlight`

诊断输出目标：

1. console 日志保留 `[workspace-browser] recovery:*`。
2. 后续可扩展到 renderer 网络/诊断面板，但本方案第一版不强制做 UI。

## 验收标准

### 自动化验收

1. takeover 文案出现在普通聊天消息中，不触发 `reloadIgnoringCache()`。
2. 正常已登录页面包含 `端到端加密` / `在手机上使用 WhatsApp`，不触发 `loadURL()`。
3. `#pane-side` 暂时缺失但 composer 存在时，不触发 reload。
4. service worker 单次异常，不触发 reload。
5. 有托管输入框草稿时，恢复动作降级为 L0 / L1。
6. hard resync 多 timer 只允许一次 destroy。
7. 旧 generation timer 不得 destroy 新 handle。
8. `render-process-gone` 仍允许 L3 hard rebuild。
9. `did-fail-load` 的非 `-3` 错误不得直接 hard rebuild，必须先进入分级判断并受 generation / inFlight 去重约束。

### 真实运行态验收

1. WhatsApp 打字 5 分钟，不发生自动整页 reload。
2. 输入草稿存在时，切换聊天、等待恢复 probe，不丢草稿。
3. 模拟真实 takeover 弹窗时，只 soft autofix；有草稿时不 reload。
4. 模拟 WhatsApp error 页时，无草稿情况下允许 delayed reload。
5. 模拟 renderer crash 时允许 hard rebuild，并记录原因。
6. 最近 8 个保活实例切换不触发 destroy / loadURL。

## 非目标

1. 不修改翻译扣费逻辑。
2. 不修改客户档案建档逻辑。
3. 不重构 WhatsApp 托管输入框发送闭环。
4. 不修改 WhatsApp 账号内主题设置。
5. 不清理用户登录态。
6. 不扩大到 Telegram，除非后续发现相同恢复链路问题。

## 风险与控制

| 风险 | 影响 | 控制 |
| --- | --- | --- |
| 恢复收紧后真实错误无法自动恢复 | 用户停留在错误页 | 分级恢复保留 L2/L3，真实错误稳定命中后仍恢复 |
| 草稿读取失败 | 无法保护输入 | 记录 `draftStateReadable=false`，只在 renderer 崩溃等不可读场景允许 L3 |
| 检测条件过复杂 | 后续维护困难 | 封装 detector snapshot，不在多个事件里散落判断 |
| 单飞状态泄露 | 后续恢复被阻塞 | handle destroy / app shutdown / auth dispose 清理 recovery state |
| 误伤现有 8G 保活 | 切换变慢 | 不改变 keepalive limit，不改变 detach/attach 正常路径 |

## 锁定条件

本方案锁定依据：

1. root cause 和代码入口已确认完整。
2. 恢复分级保留真实错误恢复，没有一刀切禁用恢复。
3. 输入保护覆盖托管输入框、原生 composer 和 composition。
4. 单飞去重能阻断多 timer 重复 destroy。
5. 验收用例覆盖误判、草稿、真实错误、崩溃和 `did-fail-load`。
6. 实现范围不超出 workspace BrowserView 恢复治理。

## 锁定结论

本方案已锁定。后续实现必须按本文档执行，不得未经授权裁剪输入保护、恢复分级、单飞去重、诊断字段和验收门槛。
