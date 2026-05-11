# 客户端消费模式偏好切换同步验收记录 v1

状态：自动化验收通过 / local-dev 已重启部署 / 待用户体验确认
创建日期：2026-05-11
适用仓库：kt4-desktop-client
真实源码：local-dev:/Volumes/DataDocument/CodeSpace/bj

关联文档：
- 锁定需求：docs/desktop-consumption-mode-preference-sync-requirements-v1.md
- 迭代计划：docs/desktop-consumption-mode-preference-sync-iteration-plan-v1.md
- 长程执行：docs/desktop-consumption-mode-preference-sync-unattended-task-v1.md

## 1. 改动摘要

本次修复客户端偏好设置中切换消费模式后，消费模式策略、权益/额度状态、运行摘要和翻译门禁不同步的问题。

完成内容：
- 主进程 `switch-my-consumption-mode` 改为聚合返回 `policy`、`entitlement`、`runtimeSummary`。
- 主进程新增消费模式策略广播 `consumption-mode-policy-changed`，权益刷新继续复用现有状态栏广播。
- `get-runtime-summary` 抽为统一构建函数，避免切换后 renderer 并发读取旧摘要。
- preload / renderer bridge 类型与运行时返回结构保持一致。
- renderer 切换消费模式改为串行执行，并同步更新 `consumptionModePolicy`、`summary.entitlement` 和状态栏刷新状态。
- 保存成功但权益刷新失败时返回半成功态，展示可重试提示，不误报完整成功。
- 消费模式 runtime 在同步失败时保留上一份有效策略，避免短暂失败污染本地门禁判断。

## 2. 自动化验证

```text
命令：npm run type-check:apps
结果：通过
覆盖：desktop-main、desktop-preload、desktop-renderer TypeScript 类型检查
```

```text
命令：npm run test:desktop-main
结果：通过，230 项测试全部通过
覆盖：desktop-main 构建与现有主进程测试集合
```

```text
命令：npm run build:apps
结果：通过
覆盖：desktop-main、desktop-preload、desktop-renderer 构建；Vite 输出存在既有 chunk size warning，不阻塞构建
```

## 3. 构建产物检查

```text
命令：rg -n "consumption-mode-policy-changed|onConsumptionModePolicyChanged|policy-saved-entitlement-refresh-failed" apps/desktop-preload/dist apps/desktop-main/dist apps/desktop-renderer/dist
结果：通过
证据：preload dist 包含 onConsumptionModePolicyChanged；main dist 包含 consumption-mode-policy-changed；renderer dist 包含策略事件订阅和半成功态处理
```

## 4. 运行态说明

local-dev 客户端已基于新构建重启部署。

```text
命令：npm run build:desktop-shell
结果：通过
```

```text
命令：重启 `npm exec electron apps/desktop-main/dist/index.js` 后通过 CDP 检查 `window.kt4Desktop`
结果：通过；`onConsumptionModePolicyChanged` 为 function；`getRuntimeSummary().entitlement.status` 为 ready；当前消费模式策略可读取
日志：logs/desktop-deploy-20260511-141354.log

```
未自动执行的事项：
- 未实际切换 `character`、`port`、`day`，避免在用户当前会话中改动真实消费模式偏好。
- 未提交、推送、打包或发布安装包。

## 5. 后续体验验收项

用户体验验证：

## 6. 追加修复：配额展示跟随消费模式

问题：消费模式已切换为按天/按端口后，首页主指标和状态栏仍优先读取后端 `statusBar.displayResourceType=character`，导致界面继续显示“可用字符”。

修复：renderer 新增按当前生效消费模式解析配额展示的统一口径：
- `character`：显示可用字符，取字符余额。
- `day`：显示可用天数，取 `entitlement.snapshot.quotaDay`。
- `port`：显示剩余端口，取 `entitlement.snapshot.portCount`。

验证：
```text
命令：npm run type-check -w @kt4/desktop-renderer && npm run build:apps
结果：通过
CDP：当前账号生效模式为按端口；首页与状态栏显示“剩余端口 / 0 个端口”，不再显示“可用字符”。
