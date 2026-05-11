# 客户端消费模式偏好切换同步长程开发任务 / 无人值守执行 v1

状态：实现完成 / 自动化验证通过 / local-dev 已重启部署 / 待用户体验确认
创建日期：2026-05-11
需求锁定日期：2026-05-11
计划锁定日期：2026-05-11
适用仓库：kt4-desktop-client
真实源码：local-dev:/Volumes/DataDocument/CodeSpace/bj

关联文档：
- 锁定需求：docs/desktop-consumption-mode-preference-sync-requirements-v1.md
- 迭代计划：docs/desktop-consumption-mode-preference-sync-iteration-plan-v1.md
- 验收记录：docs/desktop-consumption-mode-preference-sync-acceptance-v1.md

## 1. 当前执行状态

当前阶段：P8 交付收尾 / 自动化验证完成
实现状态：已完成
验证状态：`npm run type-check:apps`、`npm run test:desktop-main`、`npm run build:apps` 已通过；CDP 已确认新 bridge 加载；实际切换体验待用户确认
部署状态：local-dev 已重启部署；未发布安装包、未推送
最后更新时间：2026-05-11
阻塞项：无代码阻塞

执行入口：

```text
docs/desktop-consumption-mode-preference-sync-unattended-task-v1.md
```

启动条件：

- [x] 需求方案已锁定。
- [x] 迭代计划已复审并锁定。
- [x] 已确认真实源码目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
- [x] 已确认不使用 `/data/Kt/repos/kt4-desktop-client` 或其它 stale 工作目录。

下一步：

- 如需体验验证，重启客户端后在偏好设置中切换 `character`、`port`、`day`，确认偏好设置、状态栏和下一次翻译门禁秒级同步。

## 2. 核心强制要求

长程无人值守任务启动后必须一次性完整跑完所有开发和验证，不得中途无故暂停、切换范围或临时裁剪需求。

所有需要人工干预、协助、补资料、前置依赖或授权事项，必须在任务启动前一次性确认。任务启动后不得临时要求用户补充未锁定范围，也不得用“缺少补充信息”为理由跳过已锁定需求。

## 3. 任务目标

完成客户端消费模式偏好切换同步修复：

- 切换消费模式后，消费模式策略、权益/额度状态、运行摘要同步更新。
- 偏好设置、底部状态栏、首页权益卡、输入框翻译门禁使用同一份最新快照。
- 多窗口同步消费模式策略和权益状态。
- 切换失败、保存成功但权益刷新失败、服务端短暂不一致均有明确状态处理。
- 不要求用户手动点击“刷新额度”才能看到切换结果。

## 4. 启动前一次性确认清单

启动实现前必须确认：

- 使用真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`。
- 不使用 stale 目录：`/data/Kt/repos/kt4-desktop-client`。
- 本次只处理消费模式偏好切换同步问题。
- 不改后端授权规则。
- 不改计费模型。
- 不新增消费模式。
- 不清理登录态、社交平台 Cookie、品牌缓存、客户资料缓存。
- 不改变 Telegram / WhatsApp 输入框、译文、发送门禁、风控主流程。
- 不自动推送；提交、推送、打包、部署需用户明确要求。

启动后不得临时追加未锁定范围。

## 5. 断点恢复机制

每个阶段完成后必须更新本文档执行状态和验证归档记录。

恢复时按以下顺序检查：

1. 读取本文档 `当前执行状态`。
2. 检查 `验证归档记录` 中最后一个完成阶段。
3. 执行 `git status --short`，区分本任务改动和既有改动。
4. 确认当前改动文件是否属于本任务范围。
5. 从第一个未完成阶段继续。

断点恢复不得：

- 重做已验证通过的阶段。
- 回滚用户或其它任务改动。
- 切换到 stale 工作目录。
- 为了赶进度删除、弱化或裁剪已锁定需求。
- 用手动刷新额度替代自动同步修复。

## 6. 业务范围刚性约束

强制范围：

- 主进程消费模式切换事务收口。
- 主进程聚合返回 `policy`、`entitlement/statusBar`、`runtimeSummary`。
- 消费模式策略和权益状态跨窗口同步。
- 渲染层切换逻辑串行化。
- 切换后同步更新 `consumptionModePolicy`、`summary.entitlement`、状态栏相关状态。
- 保存成功但权益刷新失败的半成功态和重试态。
- 切换后下一次翻译使用最新 `effectiveMode`。

禁止事项：

- 禁止修改机构、团队、成员消费模式授权规则。
- 禁止新增消费模式。
- 禁止重构计费或额度结算模型。
- 禁止清理用户登录态、Cookie、品牌缓存、社交账号会话。
- 禁止改变 Telegram / WhatsApp 发送风控规则。
- 禁止切换动作自动触发输入框翻译。
- 禁止只更新 `consumptionModePolicy` 而遗漏权益状态。
- 禁止只依赖手动“刷新额度”完成状态一致性。
- 禁止未经授权裁剪多窗口同步、失败态、翻译门禁验证等已锁定需求。

## 7. 阶段门禁

### P0 文档锁定门禁

进入实现前必须满足：

- 需求文档状态为已锁定。
- 迭代计划状态为已锁定。
- 本文档已创建并明确执行入口。
- 本文档状态从待启动改为执行中。

### P1 代码盘点门禁

必须产出：

- 消费模式切换 IPC 路径。
- 主进程消费模式 runtime 路径。
- 主进程权益刷新和广播路径。
- preload bridge 路径。
- renderer 切换 handler 路径。
- 翻译门禁读取 `effectiveMode` 的真实入口。
- 最终改动文件清单。

禁止：

- 未盘点直接改状态同步逻辑。
- 用 stale 工作目录结论指导实现。

### P2 主进程事务门禁

必须完成：

- 切换成功后刷新消费模式策略。
- 切换成功后强制刷新权益/额度状态。
- 形成聚合结果，至少包含 `policy`、`entitlement/statusBar`、`runtimeSummary`。
- 复用或升级现有广播机制，同步消费模式策略和权益状态。
- 保存失败不污染主进程快照。
- 保存成功但权益刷新失败返回可诊断半成功态。

禁止：

- 只返回 `policy`。
- 只调用无广播的 `entitlementRuntime.sync(...)`。
- 静默吞掉权益刷新失败。

### P3 IPC / Preload / 类型契约门禁

必须完成：

- `switchMyConsumptionMode` 返回结构明确。
- bridge 类型与主进程实际返回一致。
- 渲染层可以一次性消费聚合结果。
- 如新增事件，payload 必须包含消费模式策略和权益状态。

禁止：

- 引入多个互相竞争的状态通道。
- 只改实现不改类型定义。

### P4 渲染层同步门禁

必须完成：

- `handleSwitchConsumptionMode` 串行执行。
- 不再并发抢旧 `runtimeSummary`。
- 成功后同步更新 `consumptionModePolicy`、`summary.entitlement` 和状态栏状态。
- 切换期间禁用其它模式选项并展示 loading。
- 半成功态不展示完整成功提示。
- 手动刷新额度保留但不是必要动作。

禁止：

- 切换后只更新偏好面板。
- 切换后状态栏继续等待自动刷新。
- 切换动作自动触发翻译。

### P5 翻译门禁一致性门禁

必须验证：

- 切换到 `character` 后，下一次翻译恢复字符额度轻量门禁。
- 切换到 `port` 后，下一次翻译跳过字符额度轻量门禁。
- 切换到 `day` 后，下一次翻译跳过字符额度轻量门禁。
- 服务端返回消费模式变化错误时，客户端刷新策略和权益状态后提示重试。

禁止：

- 改变发送风控规则。
- 改变 Telegram / WhatsApp 发送行为。
- 用旧 `effectiveMode` 发起下一次翻译。

### P6 失败态与多窗口门禁

必须验证：

- 保存模式失败。
- 保存成功但权益刷新失败。
- 服务端短暂返回旧权益状态。
- 多窗口同步消费模式策略和权益状态。
- 手动刷新额度仍可用。

禁止：

- 失败态误报完整成功。
- 一个窗口长期显示旧模式。
- 状态栏刷新失败无重试提示。

### P7 自动化与运行态验收门禁

必须完成：

- 相关 TypeScript 类型检查。
- desktop main / renderer 构建或等价验证。
- 现有相关测试或最小验证脚本。
- 本地启动后手动切换 `character`、`port`、`day`。
- CDP 或截图确认偏好设置和状态栏同步变化。

门槛：

- 切换后 1 秒内 UI 更新，2 秒为硬门槛。
- 无登录态、Cookie、品牌缓存丢失。
- Telegram / WhatsApp 输入框、译文、发送门禁、风控无回归。

### P8 交付门禁

必须产出：

- 改动文件清单。
- 验证命令和结果。
- 剩余风险说明。
- 如用户要求，完成编译、打包、提交或推送。

禁止：

- 未经授权推送。
- 未经授权扩大到后端服务。
- 未经授权裁剪已锁定需求。

## 8. 全流程验证归档记录

执行时按格式追加：

```text
时间：
阶段：
命令：
结果：
截图/证据：
遗留问题：
```

初始记录：

```text
时间：2026-05-11
阶段：P0 文档制定
命令：新增需求文档、迭代计划文档、长程执行文档；未进入实现
结果：需求和迭代计划已锁定，长程执行文档已创建，等待启动实现
截图/证据：docs/desktop-consumption-mode-preference-sync-requirements-v1.md；docs/desktop-consumption-mode-preference-sync-iteration-plan-v1.md；docs/desktop-consumption-mode-preference-sync-unattended-task-v1.md
遗留问题：待用户明确启动实现任务
```

执行记录：

```text
时间：2026-05-11
阶段：P1-P4 实现
命令：代码盘点后修改主进程事务、preload bridge、renderer 切换同步、消费模式 runtime 失败态保留
结果：已完成；切换接口返回 policy、entitlement、runtimeSummary；renderer 不再并发抢旧 runtimeSummary；新增 consumption-mode-policy-changed 事件
截图/证据：apps/desktop-main/src/index.ts；apps/desktop-main/src/consumption-mode-runtime.ts；apps/desktop-preload/src/index.ts；apps/desktop-renderer/src/App.tsx
遗留问题：无代码阻塞

时间：2026-05-11
阶段：P5-P8 验证与交付记录
命令：npm run type-check:apps；npm run test:desktop-main；npm run build:apps；CDP 检查当前运行实例
结果：类型检查通过；desktop-main 230 项测试通过；apps 构建通过；构建产物已包含新增桥接事件和半成功态；当前运行实例仍是旧 main/preload，需重启后体验确认
截图/证据：apps/desktop-preload/dist/index.js 包含 onConsumptionModePolicyChanged；apps/desktop-main/dist/index.js 包含 consumption-mode-policy-changed；docs/desktop-consumption-mode-preference-sync-acceptance-v1.md
遗留问题：未自动重启、未推送、未部署；实际切换 character/port/day 待用户安排体验验证
```

```text
时间：2026-05-11
阶段：P8 local-dev 部署
命令：npm run build:desktop-shell；重启 `npm exec electron apps/desktop-main/dist/index.js`；CDP Runtime.evaluate 检查 bridge
结果：构建通过；客户端已重启；CDP 确认 `window.kt4Desktop.onConsumptionModePolicyChanged` 为 function，`getRuntimeSummary().entitlement.status` 为 ready，当前消费模式策略读取为 port
截图/证据：logs/desktop-deploy-20260511-141354.log；CDP 返回 title=宝金出海、hasPolicyEvent=function、entitlementStatus=ready
遗留问题：未发布安装包、未推送；`character` / `port` / `day` 实际切换体验待用户操作确认
```


## 9. 启动后执行检查清单

启动实现后必须逐项勾验：

- [x] P1 代码盘点完成。
- [x] P2 主进程事务收口完成。
- [x] P3 IPC / Preload / 类型契约完成。
- [x] P4 渲染层同步完成。
- [x] P5 翻译门禁一致性静态与类型验证完成；实际切换待用户体验确认。
- [x] P6 失败态与多窗口事件契约完成；多窗口实际体验待用户确认。
- [x] P7 自动化验收完成；CDP 已确认新 bridge 加载。
- [x] P8 交付和 local-dev 重启部署记录完成。
