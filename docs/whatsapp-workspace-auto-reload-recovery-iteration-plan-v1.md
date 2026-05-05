# WhatsApp Workspace 自动重载恢复治理迭代计划 V1

## 状态

- 文档状态：已锁定。
- 对应方案：`docs/whatsapp-workspace-auto-reload-recovery-plan-v1.md`。
- 长程执行：`docs/whatsapp-workspace-auto-reload-recovery-long-running-unattended-execution-v1.md`。
- 需求目标：修复 WhatsApp 使用过程中自动重新加载、输入中断、草稿可能丢失的问题。
- 执行状态：P1-P7 已完成，P8 运行态验证部分完成；8 保活实例切换、真实 L2/L3 恢复演练和打包未完成。
- 范围边界：只修改 workspace BrowserView 恢复检测、调度、动作分级和诊断，不改翻译、扣费、建档、主题、托管输入框发送闭环。

## 执行状态入口

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 方案锁定 | 已完成 | 方案文档已锁定，后续实现不得裁剪核心门槛 |
| 迭代计划锁定 | 已完成 | 当前文档为执行依据 |
| 长程执行文档 | 已完成 | 见 `docs/whatsapp-workspace-auto-reload-recovery-long-running-unattended-execution-v1.md` |
| 实现开发 | 已完成 | P1-P6 已实现 |
| 自动化验证 | 已完成 | 新增守护测试，desktop-main 全量测试通过 |
| 运行态验证 | 进行中 | WhatsApp 真实会话 5 分钟输入稳定性已通过；8 保活实例切换和 L2/L3 真实演练待补 |
| 打包验证 | 未开始 | 功能验证通过后再打包 |

执行接力时先查看本表，再查看每个阶段的“完成标记”和“验证记录”。每完成一个阶段，必须更新状态、变更文件、验证命令和结果。

## 阶段计划

### P0 锁定基线

目标：

- 确认方案和迭代计划均已锁定。
- 确认实现范围没有扩展到非目标模块。

完成标记：

- `docs/whatsapp-workspace-auto-reload-recovery-plan-v1.md` 状态为已锁定。
- 当前迭代计划状态为已锁定。

验证记录：

- 文档审阅通过。
- 未修改实现代码。

### P1 抽取检测快照

目标：

- 在 `apps/desktop-main/src/index.ts` 中抽取 workspace detector snapshot 结构。
- 统一读取 WhatsApp 正常信号、错误信号、弹窗信号和输入信号。
- 保持本阶段只读页面状态，不执行 reload / destroy。

必须覆盖的快照字段：

- `hasPaneSide`
- `hasMessageList`
- `hasComposer`
- `hasRuntimeInstalled`
- `hasConversationSnapshot`
- `hasVisibleDialog`
- `serviceWorkerState`
- `title`
- `url`
- `draftLength`
- `nativeDraftLength`
- `composing`
- `draftStateReadable`

完成标记：

- 原有分散检测逻辑开始向 snapshot 汇聚。
- 不改变现有恢复动作的触发时机，避免一次性大改导致定位困难。

验证记录：

- 新增或调整单元测试，证明正常 WhatsApp 页面文案不会被单独判定为错误。

### P2 增加恢复控制器

目标：

- 增加 instance 级 recovery state。
- 所有恢复 timer 绑定 generation。
- L2 / L3 恢复动作单飞执行。

必须实现：

- `generation`
- `inFlight`
- `timers`
- `lastAction`
- `lastReason`
- `lastDetectorSnapshot`
- `lastBlockedByDraftAt`

完成标记：

- `scheduleWorkspaceBrowserHardResync(...)` 不再允许多 timer 重复 destroy。
- `scheduleWorkspacePlatformErrorRecoveryProbe(...)` 不再产生多组并行恢复动作。
- destroy、登出、app shutdown 时清理 recovery state 和 timers。

验证记录：

- 覆盖旧 generation timer 不得操作新 handle。
- 覆盖一次异常最多一次 L2 或 L3。

### P3 收口 takeover / broken-login / platform-error 检测

目标：

- takeover 只检查可见 modal / dialog / overlay，不扫全页面文本。
- broken-login 不再把 `端到端加密`、`在手机上使用 WhatsApp` 等正常文案当作单独错误依据。
- platform error 必须有可见错误页主体，并且没有正常 WhatsApp 信号。

完成标记：

- 普通聊天消息包含 takeover 类文案时不会 reload。
- 正常已登录页面即使包含登录页常见文案，也不会触发 `loadURL()`。
- 侧栏短暂缺失但 composer 或消息区存在时，只进入 L0。

验证记录：

- 覆盖聊天文本误判。
- 覆盖正常页面文案误判。
- 覆盖窄布局或 DOM 短暂缺失。

### P4 接入输入保护

目标：

- L2 reload 和 L3 hard rebuild 前必须读取托管输入框、原生 composer 和 composition 状态。
- 有草稿或 IME 输入中时，恢复降级为 L0 / L1。

完成标记：

- `draftLength > 0` 时禁止 L2 / L3。
- `composing=true` 时禁止 L2 / L3。
- renderer 已崩溃且无法读取页面时，允许 L3，但必须记录 `draftStateReadable=false`。

验证记录：

- 托管输入框有草稿时不 reload。
- 原生 composer 有草稿时不 reload。
- composition 中不 reload。

### P5 按 L0 / L1 / L2 / L3 分级执行恢复

目标：

- 将恢复动作从“命中即清缓存或重建”改成分级执行。
- `did-fail-load` 的非 `-3` 错误不得直接 hard rebuild。
- 清缓存从默认动作中移除，只作为高风险独立动作保留。

完成标记：

- L0 只记录诊断。
- L1 只执行 autofix / reinject / theme / bounds。
- L2 只做非清缓存 delayed reload。
- L3 只在 renderer crash、空白页持续失败或 webContents 不可访问时 hard rebuild。
- `clearPlatformRuntimeCaches(...)` 不再是 broken-login / platform-error 默认动作。

验证记录：

- service worker 单次异常不 reload。
- 模拟真实 error 页无草稿时允许 L2。
- 模拟 renderer crash 时允许 L3。
- 非 `-3` 的 `did-fail-load` 进入分级判断。

### P6 补齐诊断日志

目标：

- 每次检测和恢复输出 `[workspace-browser] recovery:*` 日志。
- 日志必须能回答为什么触发、为什么阻止、执行了什么动作。

必须记录：

- `instanceId`
- `platform`
- `generation`
- `reason`
- `level`
- `action`
- `detectorSnapshot`
- `inputSnapshot`
- `blocked`
- `blockedReason`
- `timerCount`
- `inFlight`
- `cacheClearAllowed`

完成标记：

- 正常观察、被草稿阻止、L1、L2、L3 都有可查日志。

验证记录：

- 手动运行时能从日志定位恢复链路。

### P7 自动化验证

目标：

- 用测试固定误判、草稿保护、单飞去重和真实崩溃恢复。

必须覆盖：

1. takeover 文案出现在普通聊天消息中，不触发 `reloadIgnoringCache()`。
2. 正常已登录页面包含 `端到端加密` / `在手机上使用 WhatsApp`，不触发 `loadURL()`。
3. `#pane-side` 暂时缺失但 composer 存在时，不触发 reload。
4. service worker 单次异常，不触发 reload。
5. 有托管输入框草稿时，恢复动作降级为 L0 / L1。
6. hard resync 多 timer 只允许一次 destroy。
7. 旧 generation timer 不得 destroy 新 handle。
8. `render-process-gone` 仍允许 L3 hard rebuild。
9. `did-fail-load` 的非 `-3` 错误必须先进入分级判断。

完成标记：

- 测试命令通过。
- 测试结果记录在本文档。

### P8 运行态验证与打包

目标：

- 真实客户端验证 WhatsApp 不再输入中刷新。
- 验证 8 个保活实例切换不触发额外 destroy / loadURL。
- 通过后再重新编译打包。

必须执行：

- local-dev 启动客户端。
- 使用 WhatsApp 打字至少 5 分钟，不发生自动整页 reload。
- 切换多个工作区实例，观察没有旧 timer destroy 新 handle。
- 模拟或等待错误恢复，确认日志显示 L0/L1/L2/L3 的正确路径。

完成标记：

- WhatsApp 真实输入 5 分钟验证通过。
- 8 个保活实例切换验证通过。
- 真实错误恢复路径至少完成可追踪演练或明确记录无法演练的阻塞。
- 打包前确认没有环境域名或敏感配置被提交。

## 阶段门禁

1. 未完成 P1/P2，不得直接修改恢复动作。
2. 未完成输入保护，不得开启 L2 / L3 的新执行路径。
3. 未补齐 generation / inFlight，不得保留多 timer 恢复动作。
4. 未完成 P7 自动化验证，不得进入打包阶段。
5. 任何阶段发现需求冲突，先更新方案或计划并说明，不得私自裁剪需求。

## 质量门槛

每次实现提交前至少满足：

- 相关单元测试通过。
- TypeScript / desktop-main 构建检查通过。
- 没有新增 `location.reload`、无保护的 `reloadIgnoringCache`、无保护的 `clearPlatformRuntimeCaches`。
- 未修改非目标业务链路。
- 未提交真实域名、token、账号、密码或本地环境配置。

最终验收前必须满足：

- 自动化验收 9 项全部通过。
- WhatsApp 真实打字 5 分钟不刷新。
- 有草稿时恢复被阻止并有日志。
- 真实崩溃仍能恢复。
- 8 个保活实例切换无异常重建。

## 禁止事项

1. 禁止通过关闭全部恢复逻辑来掩盖问题。
2. 禁止未检查草稿就 reload / destroy。
3. 禁止把正常 WhatsApp 文案作为错误页单独依据。
4. 禁止旧 timer 操作新 handle。
5. 禁止默认清缓存、清 service worker、清 indexdb、清 localstorage、清 cookies。
6. 禁止修改翻译、扣费、建档、主题、发送闭环等非目标功能。

## 变更记录

| 时间 | 状态 | 说明 |
| --- | --- | --- |
| 2026-05-05 | 已锁定 | 新增迭代计划，等待按 P1 开始执行 |
| 2026-05-05 | P1-P7 已完成 | 完成实现与自动化验证，P8 运行态验证与打包待执行 |
| 2026-05-05 | P8 部分完成 | local-dev WhatsApp 真实会话 5 分钟输入稳定性通过；启动阶段重复 loadURL / 主题注入监听器堆积已修复；当前 supen 仅 2 个已认证实例，8 保活实例切换和打包待执行 |
