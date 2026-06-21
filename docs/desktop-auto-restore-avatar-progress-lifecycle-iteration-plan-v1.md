# Desktop 自动恢复头像进度环生命周期修复迭代方案 V1

状态：已锁定
创建日期：2026-06-21
最近审阅日期：2026-06-21
锁定日期：2026-06-21

关联背景方案：`docs/desktop-workspace-browser-white-screen-recovery-requirements-v1.md`
关联实现区域：

1. `apps/desktop-renderer/src/App.tsx`
2. `apps/desktop-renderer/src/styles.css`
3. `apps/desktop-main/test/platform-auto-restore-prompt-window.test.js`
4. `apps/desktop-main/test/workspace-browser-recovery.test.js`

## 1. 背景

在 Workspace Browser 白屏恢复迭代中，客户端新增了自动恢复的真实状态区分：

1. `ready`：页面和平台信号已确认可用。
2. `unconfirmed`：页面已加载，但平台 ready 信号未完全确认。
3. `failed`：预热或恢复失败。
4. `skipped`：跳过恢复。

该设计解决了“隐藏预热失败却把头像误标成成功”的问题，但实际体验中出现了新的 UI 生命周期问题：

> mac 端 WhatsApp 已经登录成功、页面正常可用，但左侧端口头像仍显示黄色 100% 进度边框。

CDP 实查当前运行态：

```text
data-auto-restore-status="unconfirmed"
--platform-auto-restore-progress: 100%
::after = 黄色 conic-gradient
```

这说明黄色边框不是登录失败，也不是 WhatsApp 页面未加载，而是 renderer 内的自动恢复进度状态没有被及时清理。

## 2. 实锤根因

当前代码链路存在状态收口缺口：

1. `applyPlatformAutoRestoreSnapshot()` 收到主进程自动恢复快照后，会把每个账号状态写入 `autoRestoreProgressByInstanceId`。
2. 对 `ready` / `skipped`：
   - 会调用 `schedulePlatformAutoRestoreProgressClear(..., PLATFORM_AUTO_RESTORE_READY_CLEAR_MS)`。
3. 对 `failed`：
   - 会调用 `schedulePlatformAutoRestoreProgressClear(..., PLATFORM_AUTO_RESTORE_FAILED_CLEAR_MS)`。
4. 对 `unconfirmed`：
   - 只调用 `clearPlatformAutoRestoreVisualReady(instanceId)`。
   - 没有调用 `schedulePlatformAutoRestoreProgressClear()`。
5. 左侧端口头像渲染时，只要 `autoRestoreProgressByInstanceId[instanceId]` 仍存在，就会加上 `workspace-platform-auto-restore-avatar` class，并根据 `data-auto-restore-status="unconfirmed"` 显示黄色环。
6. 后续 WhatsApp runtime 已经上报 `authState: 'logged_in'`，但当前没有把“已认证的真实运行态”反向用于清理 `unconfirmed` 自动恢复进度。

一句话根因：

> `unconfirmed` 被设计成一个中间体验状态，但实现上没有结束条件，导致它在账号已登录后仍作为 100% 黄色进度环长期挂在头像上。

## 3. 设计原则

1. 自动恢复进度环只表达“恢复过程”，不能长期表达“登录态”。
2. `unconfirmed` 只能是短暂提示，不得在页面已登录可用后持续存在。
3. 登录态事实源仍以平台实例状态和 runtime `authState` 为准，不用 UI 进度状态反推业务状态。
4. 不清理端口 partition、cookie、localStorage、IndexedDB。
5. 不取消自动恢复，不取消保活，不降低保活上限。
6. 不把 `unconfirmed` 直接渲染成 `ready`，避免重新引入“未确认就显示成功”的误导。
7. 不引入高频轮询，使用现有快照、runtime summary、状态变化和一次性延迟清理完成收口。
8. React render 过程只允许做状态读取和展示，不得在列表渲染函数中直接触发 `setState`、timer 或清理副作用。

## 4. 目标

本轮目标是补齐自动恢复 UI 状态生命周期，让用户看到的头像状态与账号真实可用状态一致：

1. 自动恢复过程中仍显示环形进度。
2. `unconfirmed` 可以短暂显示黄色待确认，但必须自动收口。
3. 账号已登录成功后，黄色待确认环必须立即或短延迟消失。
4. 失败状态仍保留浅红色短期提示，便于用户识别需要手动打开。
5. 不影响自动恢复、BrowserView 保活、社交端口登录态和既有业务功能。

## 5. 范围

包含：

1. Renderer 自动恢复进度状态清理策略。
2. `unconfirmed` 状态的生命周期和收口条件。
3. runtime 已登录信号对待确认进度环的清理。
4. 左侧主导航和二级端口列表头像表现一致性。
5. 单测补齐，防止 `unconfirmed` 永久挂环回归。

不包含：

1. 不重做自动恢复主流程。
2. 不改 BrowserView 导航状态机。
3. 不修改 WhatsApp / Telegram 插件注入逻辑。
4. 不调整保活数量策略。
5. 不修改后端 API。
6. 不重新设计端口头像样式体系。

## 6. 状态生命周期要求

### 6.1 恢复中状态

以下状态属于恢复过程状态，应显示进度环：

1. `waiting`
2. `creating`
3. `loading`
4. `checking`

要求：

1. 恢复运行中可以持续显示。
2. 恢复结束后不得继续停留在这些状态。
3. 若收到新一轮恢复快照，可以覆盖旧状态。

### 6.2 ready 状态

`ready` 表示自动恢复已确认成功。

要求：

1. 可短暂显示 100% 成功环。
2. 按现有 `PLATFORM_AUTO_RESTORE_READY_CLEAR_MS` 自动清理进度环。
3. 可保留 30 秒彩色视觉 ready 状态，但不得依赖进度环表达成功。

### 6.3 skipped 状态

`skipped` 表示本轮未执行恢复。

要求：

1. 可短暂显示跳过状态。
2. 按 ready 类短延迟清理。
3. 不改变账号登录态和头像彩色状态。

### 6.4 failed 状态

`failed` 表示恢复失败。

要求：

1. 保留浅红色提示一段时间。
2. 使用现有 `PLATFORM_AUTO_RESTORE_FAILED_CLEAR_MS` 清理。
3. 用户手动打开端口后，如果 runtime 证实已登录，应清理失败进度，避免旧失败状态误导。

### 6.5 unconfirmed 状态

`unconfirmed` 表示恢复过程没有足够证据确认 ready，但也没有明确失败。

要求：

1. 允许短暂显示黄色 100% 环，用来提示“已完成预热，但需要打开确认”。
2. 必须按待确认专用短延迟自动清理，不能永久显示。
3. 如果该实例运行态变为 `authenticated` 或 observed `authState === 'logged_in'`，应立即清理 `unconfirmed` 进度环。
4. 如果用户点击端口并可见激活健康校验通过，应清理 `unconfirmed`。
5. 不得把 `unconfirmed` 直接升级为 `ready`，除非主进程或可见激活健康校验明确返回 ready。

## 7. 功能需求

### P0：补齐 unconfirmed 自动清理

任务：

1. 增加待确认专用清理常量，例如 `PLATFORM_AUTO_RESTORE_UNCONFIRMED_CLEAR_MS`，默认可与 ready 清理时长一致，但语义上不复用 success 命名。
2. 在 `applyPlatformAutoRestoreSnapshot()` 的 `unconfirmed` 分支中调用 `schedulePlatformAutoRestoreProgressClear(account.instanceId, PLATFORM_AUTO_RESTORE_UNCONFIRMED_CLEAR_MS)`。
3. 保持 `clearPlatformAutoRestoreVisualReady(account.instanceId)`，避免待确认状态误显示为 ready 彩色成功。
4. 确保重复收到同一账号 `unconfirmed` 快照时不会创建多个未清理 timer。
5. 保留 `message` tooltip 的短暂可见性。

退出标准：

1. `unconfirmed` 进度环最多短暂显示，不会长期挂在头像上。
2. 没有新增高频定时器。

### P1：登录成功后即时清理待确认进度

任务：

1. 在 renderer 可获得实例有效状态的位置，识别：
   - `effectiveStatus === 'authenticated'`
   - 或 observed runtime `authState === 'logged_in'`
2. 如果当前实例 `autoRestoreProgress.status === 'unconfirmed'`，立即清理该实例进度。
3. 如果当前实例 `autoRestoreProgress.status === 'failed'` 且 observed 已登录，也应清理旧失败提示。
4. 清理应通过统一 helper 完成，避免主导航和二级导航重复实现。
5. 清理动作必须放在 `useEffect` 或明确的状态同步函数中执行，不得在 JSX map/render 阶段调用清理函数。

退出标准：

1. WhatsApp 已登录成功后，头像不会继续显示黄色待确认环。
2. Telegram 等其他平台同样遵循该规则。
3. 不会把未登录、二维码页、错误页误判为成功。

### P2：抽象状态收口 helper

任务：

1. 新增或整理 renderer helper，例如：

```ts
function shouldClearAutoRestoreProgressAfterAuth(
  progress: PlatformAutoRestoreProgressState | null,
  effectiveStatus: DesktopPlatformInstanceV1['status'],
  observedAuthState?: string
) {
  return (
    progress?.status === 'unconfirmed' ||
    progress?.status === 'failed'
  ) && (effectiveStatus === 'authenticated' || observedAuthState === 'logged_in');
}
```

2. 主导航端口头像和二级端口头像共用同一判断。
3. helper 只负责 UI 进度清理，不改变业务实例状态。
4. helper 必须是纯函数；真正清理由 effect 统一遍历当前实例、observed state 和 progress state 后执行。

退出标准：

1. 状态判断集中，不散落在两个列表渲染块中。
2. 后续新增平台不需要复制逻辑。
3. React 控制台不出现 render 阶段 setState 警告。

### P3：测试覆盖

必须补齐测试：

1. `unconfirmed` 会调用待确认专用短延迟清理。
2. `unconfirmed` 不会设置 visual ready。
3. `authenticated/logged_in` 会清理 `unconfirmed` 进度。
4. `authenticated/logged_in` 会清理旧 `failed` 进度。
5. `checking/loading` 不会因为实例还未认证而被提前清理。
6. 主导航和二级导航都不会在进度清理后继续渲染 `workspace-platform-auto-restore-avatar`。
7. 源码治理测试应覆盖“不在 render/map 里调用清理函数”的关键结构，避免引入渲染副作用。

建议测试文件：

1. `apps/desktop-main/test/platform-auto-restore-prompt-window.test.js`
2. 或新增轻量 renderer 源码治理测试，检查关键 helper 和生命周期分支。

### P4：本地验证

验证场景：

1. mac 客户端启动，触发自动恢复。
2. WhatsApp 恢复进入 `unconfirmed` 时，黄色环短暂显示后自动消失。
3. WhatsApp 已登录成功后，黄色环立即或短延迟消失。
4. 用户切换端口后，已登录端口不再重新显示旧黄色环。
5. 恢复失败端口仍短暂显示浅红色，失败提示到期后消失。
6. 保活、登录态、客户列表标签、翻译、快捷输入不受影响。

## 8. 性能要求

1. 不新增常驻轮询。
2. 只使用现有一次性 `setTimeout` 清理机制和待确认专用短延迟常量。
3. 清理逻辑只在快照变化、runtime summary 更新、observed state 变化或 selected/visible 实例状态变化后由 effect 触发。
4. 不因头像状态清理触发 BrowserView reload。
5. 不触发平台 DOM 读写。

## 9. 风险与规避

| 风险 | 影响 | 规避 |
| --- | --- | --- |
| 太快清理 `unconfirmed`，用户看不到待确认提示 | 提示感降低 | 保留待确认专用短延迟清理，tooltip 短暂可见 |
| 把未确认误显示为成功 | 误导用户 | `unconfirmed` 不设置 visual ready，不改实例状态 |
| 登录态信号滞后 | 黄环短暂保留 | 同时依赖短延迟自动清理和 observed logged_in 清理 |
| 多个列表重复逻辑 | 后续难维护 | 抽 helper，主导航和二级导航复用 |
| 清理失败状态过早 | 用户不知道失败 | 仅在 observed 已登录时清理 failed，否则保留现有失败清理时长 |
| 在 render 阶段清理状态 | React 警告或重复渲染 | 清理动作统一放到 effect，render 只读 |

## 10. 验收标准

1. mac 端 WhatsApp 已登录成功后，左侧头像不再长期显示黄色进度边框。
2. `unconfirmed` 黄色环只短暂显示，不会永久保留。
3. `failed` 仍显示浅红色短期提示，未登录失败不会被隐藏。
4. 自动恢复完成后，只有正在恢复或短暂结果提示的端口带进度环。
5. 端口真实登录态、保活、BrowserView、插件注入均不受影响。
6. 不新增小于 1000ms 的常驻定时器。
7. focused tests 和 `npm run type-check:apps` 通过。
8. 编译并重启 mac 客户端后，CDP 验证 DOM 中已登录端口不再存在 `data-auto-restore-status="unconfirmed"`。
9. React 控制台无 render 阶段 setState 相关警告。

## 11. 实施顺序

1. P0：增加 `PLATFORM_AUTO_RESTORE_UNCONFIRMED_CLEAR_MS`，补齐 snapshot 中 `unconfirmed` 的短延迟清理。
2. P1：抽纯 `shouldClearAutoRestoreProgressAfterAuth()`。
3. P2：新增 effect，基于平台实例、observed auth state、auto restore progress 统一清理已登录实例的 `unconfirmed/failed`。
4. P3：补源码治理测试和 focused tests。
5. P4：编译并重启 mac 客户端，用 CDP 验证 DOM 状态。

## 12. 发布说明建议

面向用户不需要暴露技术细节，可归入：

```text
修复：优化社交账号自动恢复完成后的头像状态显示，避免已登录账号仍显示待确认进度提示。
```

## 13. 审阅记录

2026-06-21 第一轮审阅：

1. 通过：方案聚焦 UI 状态生命周期，不改变 BrowserView 导航事实源。
2. 补齐：`unconfirmed` 不复用 success 命名，增加待确认专用清理常量。
3. 补齐：清理动作不得写在 React render/map 阶段，必须通过 effect 或状态同步函数执行。
4. 补齐：验收增加 React 控制台无 render 阶段 setState 警告。

2026-06-21 第二轮审阅：

1. 状态生命周期完整：恢复中、ready、skipped、failed、unconfirmed 均有退出条件。
2. 风险边界完整：不清登录态、不改保活、不改 BrowserView 主状态机、不改后端 API。
3. 性能边界完整：不新增常驻轮询，只使用一次性清理 timer 和状态变化 effect。
4. 测试与验收可执行：源码治理、类型检查、focused tests、CDP DOM 验证均明确。

## 14. 锁定结论

本方案聚焦 UI 状态生命周期，不改变 BrowserView 导航事实源和自动恢复主流程。修复点小、风险低、可测试，适合作为当前白屏恢复迭代的跟进 P0 修复项。

结论：已达到可锁定标准，可以进入实现。

当前状态：已锁定，等待启动实现。
