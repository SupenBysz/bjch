# WhatsApp Workspace 自动重载恢复治理长程开发任务 V1

## 状态

- 文档状态：已创建，作为无人值守执行入口。
- 对应方案：`docs/whatsapp-workspace-auto-reload-recovery-plan-v1.md`。
- 对应迭代计划：`docs/whatsapp-workspace-auto-reload-recovery-iteration-plan-v1.md`。
- 当前执行阶段：P1-P7 已完成，P8 部分完成。
- 当前实现状态：已完成 workspace BrowserView 恢复治理实现、自动化验证、local-dev 真实 WhatsApp 5 分钟输入稳定性验证；8 个保活实例切换、真实 L2/L3 恢复演练和打包仍未完成。
- 目标：按已锁定方案和迭代计划修复 WhatsApp 自动重载、输入中断、草稿可能丢失的问题。
- 范围边界：只治理 workspace BrowserView 恢复检测、恢复调度、恢复动作分级和诊断，不改翻译、扣费、建档、主题、托管输入框发送闭环。

## 执行入口

无人值守或断点恢复时必须先读：

1. 本文档。
2. `docs/whatsapp-workspace-auto-reload-recovery-plan-v1.md`。
3. `docs/whatsapp-workspace-auto-reload-recovery-iteration-plan-v1.md`。
4. `git status --short`，确认当前工作区是否存在他人改动。

最新桌面客户端源以 local-dev 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

本地 `/data/Kt/repos/kt4-desktop-client` 只作为操作副本使用，执行前必须确认是否需要同步到 local-dev。

## 执行状态总表

| 阶段 | 状态 | 当前结论 | 下一步 |
| --- | --- | --- | --- |
| P0 锁定基线 | 已完成 | 方案、迭代计划、长程任务均已建立 | 从 P1 开始 |
| P1 抽取检测快照 | 已完成 | 已抽取 detector/input snapshot | P8 前可继续运行态复核 |
| P2 增加恢复控制器 | 已完成 | 已加入 generation / inFlight / timers | P8 前可继续运行态复核 |
| P3 收口检测条件 | 已完成 | 已收口 takeover / broken-login / platform-error | P8 前可继续运行态复核 |
| P4 接入输入保护 | 已完成 | 已用草稿和 composition 阻止 L2/L3 | P8 前可继续运行态复核 |
| P5 分级执行恢复 | 已完成 | 已落地 L0/L1/L2/L3，并移除默认清缓存 | P8 前可继续运行态复核 |
| P6 补齐诊断日志 | 已完成 | 已输出 `[workspace-browser] recovery:*` | P8 前可继续运行态复核 |
| P7 自动化验证 | 已完成 | 新增守护测试并通过 desktop-main 全量测试 | 进入 P8 |
| P8 运行态验证与打包 | 进行中 | local-dev WhatsApp 真实会话 5 分钟输入验证通过；启动阶段重复 loadURL / 主题注入监听器堆积已修复 | 补足 8 个保活实例切换、真实 L2/L3 恢复演练，通过后再打包 |

每完成一个阶段，必须更新本表状态、阶段验证记录和变更记录。

## 断点恢复协议

恢复执行时按以下顺序操作：

1. 读取本文档的“执行状态总表”和最后一条“变更记录”。
2. 读取迭代计划中对应阶段的目标、完成标记和验证记录。
3. 检查 `git status --short`，不得还原或覆盖非本任务改动。
4. 只处理当前阶段允许的文件和行为。
5. 每完成一个小阶段，记录：
   - 已改文件。
   - 执行命令。
   - 验证结果。
   - 未完成事项。
   - 是否存在阻塞。
6. 中断前必须把当前阶段状态写回本文档。

如果发现实际代码与文档假设冲突，先暂停实现，更新问题记录，不得自行扩大范围或裁剪需求。

## 范围约束

允许修改：

- `apps/desktop-main/src/index.ts` 中 workspace BrowserView 恢复检测、恢复调度、恢复动作和日志。
- 与上述逻辑直接相关的 desktop-main 测试文件。
- 必要的类型定义或测试辅助文件。
- 本任务相关文档。

默认禁止修改：

- 翻译扣费逻辑。
- 客户档案建档逻辑。
- WhatsApp 托管输入框发送闭环。
- WhatsApp / Telegram 主题治理逻辑。
- Telegram 功能。
- 账号、登录、token、域名、环境配置。
- keepalive 数量策略。

禁止通过删除现有功能、关闭全部恢复逻辑或跳过错误恢复来达成“不刷新”表象。

## 阶段门禁

1. P1/P2 未完成前，不得直接替换恢复动作。
2. 输入保护未接入前，不得开启新的 L2 reload 或 L3 hard rebuild。
3. generation / inFlight / timer 清理未完成前，不得保留多 timer 恢复链路。
4. P7 自动化验证未通过前，不得进入打包。
5. 任何默认清缓存行为必须被移除或改为高风险独立动作，并满足锁定方案的 `cacheClearAllowed=true` 证据要求。
6. 每个阶段必须保留真实崩溃恢复能力，不得一刀切禁用恢复。

## 阶段执行任务

### P1 抽取检测快照

任务：

- 统一构造 detector snapshot。
- 统一构造 input snapshot。
- 读取正常信号、错误信号、弹窗信号、草稿和 composition 状态。

门禁：

- 本阶段只读页面状态，不执行新的 reload / destroy。
- 新增测试证明正常 WhatsApp 文案不会单独触发错误判断。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：`node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/workspace-browser-navigation.test.js` 通过；`npm run test -w @kt4/desktop-main` 通过。

### P2 增加恢复控制器

任务：

- 增加 instance 级 recovery state。
- 绑定 handle generation。
- timer 执行前校验 current handle、generation、inFlight。
- destroy、登出、app shutdown 时清理 timers 和 state。

门禁：

- 旧 generation timer 不得操作新 handle。
- 一次异常最多进入一次 L2 或 L3。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：新增测试覆盖 generation、inFlight、旧 timer 不得操作新 handle 的结构约束；desktop-main 全量测试通过。

### P3 收口检测条件

任务：

- takeover 仅检查可见 modal / dialog / overlay。
- broken-login 必须同时缺少侧栏、消息区、composer、runtime、conversation snapshot，并连续稳定。
- platform error 必须有可见错误页主体且没有正常 WhatsApp 信号。

门禁：

- `端到端加密`、`在手机上使用 WhatsApp` 不得作为单独错误依据。
- 窄布局或 DOM 短暂缺失只能进入 L0。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：新增测试覆盖正常 WhatsApp 文案不作为 broken-login 单独触发条件；desktop-main 全量测试通过。

### P4 接入输入保护

任务：

- L2/L3 前读取托管输入框草稿、原生 composer 草稿、composition 状态。
- 有草稿或 composition 时降级为 L0/L1。
- renderer 崩溃不可读时允许 L3，但必须记录 `draftStateReadable=false`。

门禁：

- 未读取输入状态前禁止 reload / destroy。
- 草稿存在时不得 L2/L3。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：新增测试覆盖 detector/input snapshot、草稿和 composing 输入保护字段；desktop-main 全量测试通过。

### P5 分级执行恢复

任务：

- L0：只记录诊断。
- L1：只 autofix / reinject / theme / bounds。
- L2：非清缓存 delayed reload。
- L3：仅 renderer crash、持续空白页、webContents 不可访问等场景 hard rebuild。
- `did-fail-load` 非 `-3` 进入分级判断。

门禁：

- `clearPlatformRuntimeCaches(...)` 不得作为 broken-login / platform-error 默认动作。
- 清缓存只能作为独立高风险恢复动作，且不清 cookies 和登录态。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：新增测试确认 platform recovery 不再默认调用 `clearPlatformRuntimeCaches(...)` 或 `reloadIgnoringCache`；desktop-main 全量测试通过。

### P6 补齐诊断日志

任务：

- 输出 `[workspace-browser] recovery:*` 日志。
- 记录 detector snapshot、input snapshot、blocked、blockedReason、timerCount、inFlight、cacheClearAllowed。

门禁：

- 每次恢复动作必须可追踪。
- 被草稿阻止也必须有日志。

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：新增测试确认存在 `[workspace-browser] recovery:*` 诊断入口和关键字段；desktop-main 全量测试通过。

### P7 自动化验证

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

完成记录：

- 状态：已完成。
- 已改文件：`apps/desktop-main/test/workspace-browser-recovery.test.js`。
- 验证：`node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/workspace-browser-navigation.test.js` 通过；`npm run type-check -w @kt4/desktop-main` 通过；`npm run test -w @kt4/desktop-main` 通过。

### P8 运行态验证与打包

任务：

- local-dev 启动客户端。
- WhatsApp 真实打字至少 5 分钟不刷新。
- 8 个保活实例切换无异常 destroy / loadURL。
- 模拟或等待真实错误，确认 L0/L1/L2/L3 路径可追踪。
- 验证通过后再打包。

门禁：

- 自动化验证未通过不得打包。
- 打包前确认没有域名、token、账号、密码或环境配置被提交。

完成记录：

- 状态：进行中，部分完成。
- 已改文件：`apps/desktop-main/src/index.ts`、`apps/desktop-main/test/workspace-browser-recovery.test.js`、`apps/desktop-main/test/workspace-browser-navigation.test.js`、本文档、`docs/whatsapp-workspace-auto-reload-recovery-iteration-plan-v1.md`。
- 已完成验证：local-dev 真实 WhatsApp 会话 CDP 连续输入 5 分钟，30 次输入、0 次聚焦失败、0 次导航事件、0 次 `timeOrigin` 变化、0 次探针丢失；主进程日志 `loadURL_failed=0`、`MaxListenersExceededWarning=0`、`did-fail-load=0`、`lifecycle:destroy=0`、`render-process-gone=0`、`recovery:delayed-reload=0`、`recovery:hard-resync-start=0`。
- 未完成验证：当前 supen 本地数据只有 WhatsApp / Telegram 2 个已认证实例，不满足 8 个保活实例切换验证条件；真实 L2/L3 恢复演练未执行；未打包。

## 验证记录

| 时间 | 阶段 | 命令或方式 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-05 | P0 | 文档审阅 | 通过 | 已建立锁定方案、迭代计划和长程任务入口 |
| 2026-05-05 | P1-P7 | `node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/workspace-browser-navigation.test.js` | 通过 | local-dev，8 项相关测试通过 |
| 2026-05-05 | P1-P7 | `npm run type-check -w @kt4/desktop-main` | 通过 | local-dev |
| 2026-05-05 | P1-P7 | `npm run test -w @kt4/desktop-main` | 通过 | local-dev，216 项测试通过 |
| 2026-05-05 | P8 | `node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/workspace-browser-navigation.test.js` | 通过 | local-dev，10 项 workspace/recovery 相关测试通过 |
| 2026-05-05 | P8 | `npm run type-check -w @kt4/desktop-main` | 通过 | local-dev |
| 2026-05-05 | P8 | `npm run test -w @kt4/desktop-main` | 通过 | local-dev，218 项测试通过 |
| 2026-05-05 | P8 | `npm run build:desktop-shell` | 通过 | local-dev，Vite chunk size warning 为既有体积提示 |
| 2026-05-05 | P8 | CDP 真实 WhatsApp 会话连续输入 5 分钟 | 通过 | 30 次输入、0 聚焦失败、0 导航、0 `timeOrigin` 变化、0 探针丢失 |
| 2026-05-05 | P8 | 主进程日志核对 | 通过 | `loadURL_failed=0`、`MaxListenersExceededWarning=0`、`didfail=0`、`destroy=0`、`gone=0`、`l2=0`、`l3=0` |

## 变更记录

| 时间 | 阶段 | 状态 | 说明 |
| --- | --- | --- | --- |
| 2026-05-05 | P0 | 已完成 | 新增长程开发任务文档，执行状态总表初始化为 P1 未开始 |
| 2026-05-05 | P1-P7 | 已完成 | 完成 workspace BrowserView 恢复治理实现、诊断日志和自动化验证；P8 运行态验证与打包未执行 |
| 2026-05-05 | P8 | 进行中 | 完成启动重复导航/主题注入单飞修复和 WhatsApp 5 分钟输入稳定性验证；8 保活实例切换、真实 L2/L3 演练、打包未完成 |

## 禁止未经授权裁剪

以下内容不得在实现时删减或绕过：

- 输入保护。
- L0/L1/L2/L3 恢复分级。
- generation / inFlight / timer 去重。
- `did-fail-load` 分级判断。
- `clearPlatformRuntimeCaches(...)` 高风险门禁。
- 诊断字段。
- 自动化验收 9 项。
- WhatsApp 真实打字 5 分钟验证。

如必须调整，先更新方案或迭代计划并获得明确授权。
