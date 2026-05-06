# 客户端快捷回复写入托管输入框长程开发任务/无人值守执行 V1

状态：P5 阻塞
创建日期：2026-05-06
最近更新日期：2026-05-06

锁定需求方案：`docs/desktop-quick-reply-managed-composer-sync-requirements-v1.md`
锁定迭代计划：`docs/desktop-quick-reply-managed-composer-sync-iteration-plan-v1.md`

## 执行目标

按已锁定方案完成快捷话术和客户画像快捷回复在托管输入框场景下的统一写入闭环，确保：

1. 用户点击快捷回复后，文本进入当前可见托管输入框。
2. 插入后草稿、发送按钮、译文预览和诊断状态同步刷新。
3. 无托管输入框时保留原生 composer 安全回退。
4. 不破坏现有托管输入框发送保护、草稿隔离和主题布局。

本任务用于长程开发和无人值守接力执行。任何接力者必须先读本文件，再读需求方案和迭代计划，不得凭记忆或局部代码自行改范围。

## 执行入口

无人值守或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-quick-reply-managed-composer-sync-requirements-v1.md`
3. `docs/desktop-quick-reply-managed-composer-sync-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

本地 `/data/Kt/repos/kt4-desktop-client` 只作为操作副本，执行前必须确认与 `local-dev` 工作集一致或已同步。

## Execution Status

当前阶段：`P5 阻塞`

当前执行入口：本文件。

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 问题已完成代码级定位。
4. 已确认受影响入口包括快捷话术插入和画像建议插入。
5. 已确认根因是 `injectComposerText` 未优先接入托管输入框链路。
6. 长程开发任务/无人值守执行文档已创建。
7. 需求方案和迭代计划已补齐长程执行引用。
8. P1 已完成：`injectRuntimeComposerText(...)` 已接入托管输入框优先写入与原生回退。
9. P2 已完成：Telegram / WhatsApp 托管输入框写入函数与诊断字段已补齐，`replaceExisting=true/false` 语义已落地。
10. P3 已完成：快捷回复共用桥接入口已收口，失败路径显式返回，原生脏文本防护已保留。
11. P4 已完成：`npm run test:desktop-main`、`npm run type-check -w @kt4/desktop-main`、`git diff --check` 已通过。
12. Telegram 真实运行态 smoke 已通过：托管输入框写入、`replaceExisting=true`、`replaceExisting=false`、`composerTargetKind=managed` 已验证。

下一步：

1. 继续推进 P5，补齐 WhatsApp 真实运行态。
2. 定位并解决 WhatsApp `missing-handle`，使 `forceWorkspaceRuntimeProbe` 能拿到运行态句柄。
3. 在 WhatsApp 可用后补齐双平台最终归档，再将本任务切到 `已完成`。

阻塞项：

1. WhatsApp 真实运行态当前返回 `missing-handle`，无法完成 P5 双平台门禁。

最近一次验证：

1. 2026-05-06 已确认 `social-quick-toolbar-injection.ts` 中快捷话术和画像建议统一调用 `bridge.injectComposerText(...)`。
2. 2026-05-06 已完成 `index.ts` 托管输入框优先写入改造，并保留原生回退。
3. 2026-05-06 已修复 Telegram 运行态探针脚本中的变量名回归和托管输入框 DOM 回补解析。
4. 2026-05-06 `npm run test:desktop-main` 通过，`218 pass / 0 fail`。
5. 2026-05-06 `npm run type-check -w @kt4/desktop-main` 通过。
6. 2026-05-06 `git diff --check` 通过。
7. 2026-05-06 Telegram 真实运行态验证通过：
   - 点击 `FeiFei Lin` 会话后托管输入框已挂载。
   - `kt4RuntimeBridge.injectComposerText({ text: 'KT4 managed composer smoke', replaceExisting: true })` 返回成功。
   - 页面托管输入框值变为 `KT4 managed composer smoke`。
   - `forceWorkspaceRuntimeProbe` 返回 `composerTargetKind=managed`、`lastInjectedSource=runtime_bridge`。
8. 2026-05-06 Telegram 追加语义验证通过：
   - `replaceExisting=false` 后页面值为 `KT4 managed composer smoke\\nAppend line`。
   - `lastInjectedReplaceExisting=false` 已落诊断。
9. 2026-05-06 WhatsApp 运行态仍为阻塞：
   - `forceWorkspaceRuntimeProbe({ platform: 'whatsapp', instanceId: 'b59babaa-1c5e-4a84-bc90-eebb5eda6cf4' })` 返回 `missing-handle`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 先读本文件的 `Execution Status`、`阶段状态表`、`验证归档`。
2. 再读锁定需求方案，确认业务边界没有变化。
3. 再读锁定迭代计划，确认当前阶段、下一阶段和强制门禁。
4. 检查 `git status --short`，识别未提交改动，不得回滚他人变更。
5. 检查最近一次验证命令和失败原因。
6. 只从当前阶段继续，不得跳过任何强制门禁。
7. 如发现需求、代码或环境冲突，先记录到本文件 `阻塞记录`，不得自行裁剪需求。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`
2. 本文件 `阶段状态表`
3. 本文件 `验证归档`
4. 迭代计划文档 `Execution Status`

## 业务范围刚性约束

必须实现：

1. 统一输入目标优先级：托管输入框优先，原生 composer 回退。
2. 快捷话术插入和画像建议插入共用同一套修复。
3. WhatsApp 和 Telegram 共用同一套业务规则，仅保留平台适配差异。
4. 托管输入框写入后同步刷新草稿、发送按钮、译文预览和诊断。
5. 双平台自动化验证与真实运行态 smoke。

禁止实现或禁止改动：

1. 不重构快捷话术数据模型。
2. 不重构客户画像生成逻辑。
3. 不扩大到发送保护状态机重构。
4. 不扩大到翻译模型、配额、客户档案、建档流程。
5. 不扩展到附件 caption、编辑消息、复杂 @、语音消息。
6. 不把原生 composer 改回用户可见主输入框。
7. 不为快捷话术和画像建议分别维护两套注入逻辑。
8. 不把“直接写 DOM value”当成主方案。

未经用户明确授权，任何执行者不得裁剪以下核心闭环：

1. 托管输入框优先写入。
2. 插入后状态同步。
3. 无托管输入框时原生安全回退。
4. 双平台一致性验证。
5. 真实运行态 smoke。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 入口冻结与基线确认 | 已完成 | 冻结真实入口、真实修改点、测试入口 | 不把 UI 现象误判成数据问题；不把测试 fixture 当真实入口 | 已完成代码定位与文档锁定 |
| P1 输入目标解析收口 | 已完成 | 统一托管输入框优先、原生回退次级 | 不改 IPC 合同；不把 DOM 直写锁成主路径 | `index.ts` 已接入托管输入框优先解析 |
| P2 托管输入框写入与状态同步 | 已完成 | 统一写入入口、replaceExisting 语义、状态刷新 | 不允许只改 value 不改状态 | 双平台写入函数与诊断字段已补齐 |
| P3 共用入口回归与脏状态防护 | 已完成 | 快捷话术和画像建议共用回归，防脏原生文本 | 两个入口行为必须一致；失败不得假成功 | 共享桥接入口已收口，失败路径保留 |
| P4 自动化与诊断补齐 | 已完成 | 双平台自动化断言和诊断字段补齐 | 不只靠截图验收 | `test:desktop-main` / `type-check` / `diff --check` 已通过 |
| P5 真实运行态 smoke | 阻塞 | local-dev 双平台双入口真实验证 | 任一场景落到 native 不得通过 | Telegram 已通过；WhatsApp `missing-handle` |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 快捷话术和画像建议入口必须确认为统一桥接入口问题。
2. 必须确认真实运行时代码位置，不得修改 fixture 代替真实入口。
3. 必须确认这是托管输入目标收口问题，不是生成数据问题。

### P1 门禁

1. 不改对外 IPC 合同。
2. 托管输入框选择器必须覆盖当前真实节点属性。
3. 统一写入入口必须优先于 DOM fallback。
4. 原生 composer 回退链路不得被误删。

### P2 门禁

1. `replaceExisting=true` 与 `replaceExisting=false` 语义必须固定。
2. 草稿保存和草稿版本递增必须同步刷新。
3. 发送按钮、译文预览、诊断状态必须与用户手输等价。
4. 不允许出现“文本看得见，但状态不刷新”的半成功。

### P3 门禁

1. 快捷话术和画像建议不得分别实现两套写入逻辑。
2. 原生 composer 不允许出现用户不可见脏文本残留。
3. 失败路径必须显式返回，不得误报成功。
4. 不允许通过“只改焦点”规避根因。

### P4 门禁

1. 自动化必须覆盖 WhatsApp 与 Telegram 双平台。
2. 自动化必须覆盖快捷话术与画像建议双入口。
3. 诊断字段必须能证明当前实际写入目标层。
4. `npm run test:desktop-main`、`npm run type-check -w @kt4/desktop-main`、`git diff --check` 必须通过。

### P5 门禁

1. `local-dev` 真实运行态必须验证双平台。
2. 必须验证快捷话术与画像建议双入口。
3. 必须读取诊断，不只看截图。
4. 任一场景若 `composerTargetKind=native`，该阶段不得通过。

## 全流程验证归档记录

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-06 | 文档锁定 | 需求方案审阅与修订 | 文档审阅 | 通过 | 已锁定托管输入框优先、统一写入入口优先、replaceExisting 语义 |
| 2026-05-06 | 文档锁定 | 迭代计划审阅与修订 | 文档审阅 | 通过 | 已补 P5 真实运行态 smoke、阶段门禁和执行入口 |
| 2026-05-06 | P0 | 代码级问题定位 | 代码审阅 | 通过 | 已确认两个业务入口统一调用 `injectComposerText`，桥接仍优先 activeElement/native composer |
| 2026-05-06 | P0 | 长程执行文档与回链 | 文档关联检查 | 通过 | 需求方案、迭代计划、本文件已建立相互引用 |
| 2026-05-06 | P1-P4 | 自动化门禁 | `npm run test:desktop-main` | 通过 | `218 pass / 0 fail` |
| 2026-05-06 | P1-P4 | 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | 无类型错误 |
| 2026-05-06 | P1-P4 | 补丁检查 | `git diff --check` | 通过 | 目标文件无 patch 格式问题 |
| 2026-05-06 | P5 Telegram | 真实运行态 replaceExisting=true | `local-dev` + CDP + `kt4RuntimeBridge.injectComposerText` | 通过 | 页面值=`KT4 managed composer smoke`，`composerTargetKind=managed` |
| 2026-05-06 | P5 Telegram | 真实运行态 replaceExisting=false | `local-dev` + CDP + `kt4RuntimeBridge.injectComposerText` | 通过 | 页面值=`KT4 managed composer smoke\\nAppend line`，`lastInjectedReplaceExisting=false` |
| 2026-05-06 | P5 Telegram | 运行态探针回归修复 | `local-dev` + CDP + `forceWorkspaceRuntimeProbe` | 通过 | 已修复 `managedComposerInput is not defined` 与托管输入框 DOM 回补问题 |
| 2026-05-06 | P5 WhatsApp | 句柄探针 | `local-dev` + `forceWorkspaceRuntimeProbe` | 阻塞 | 返回 `missing-handle`，未拿到 WhatsApp 运行态 |

## 建议验证命令

实现阶段至少执行以下命令，允许追加但不得降低门槛：

```bash
npm run test:desktop-main
npm run type-check -w @kt4/desktop-main
git diff --check
```

运行态 smoke 必须额外补：

1. `local-dev` 启动桌面客户端。
2. WhatsApp 托管输入框场景点击快捷话术。
3. WhatsApp 托管输入框场景点击画像建议。
4. Telegram 托管输入框场景点击快捷话术。
5. Telegram 托管输入框场景点击画像建议。
6. 读取诊断确认 `composerTargetKind=managed`。

## 阻塞记录

1. 2026-05-06
2. 所在阶段：P5
3. 阻塞现象：WhatsApp `forceWorkspaceRuntimeProbe` 返回 `missing-handle`
4. 已验证事实：
   - `activatePlatformInstance({ platform: 'whatsapp', instanceId: 'b59babaa-1c5e-4a84-bc90-eebb5eda6cf4' })` 已执行。
   - renderer 状态栏仍显示“正在打开 Telegram 平台主页...”。
   - `http://127.0.0.1:9222/json/list` 未出现 WhatsApp 页面 target。
5. 是否影响范围锁定：否，仅阻塞 P5 双平台完结，不影响已锁定范围。
6. 需要用户授权或外部条件：当前不需要额外授权，下一步需继续定位 WhatsApp 句柄创建链路。

## 禁止未经授权裁剪变更需求

1. 不得因为实现复杂度而删除 Telegram 或 WhatsApp 任一平台支持。
2. 不得因为测试成本而取消真实运行态 smoke。
3. 不得把“统一写入入口优先”降级为“直接改 DOM value 即可”。
4. 不得把 `replaceExisting=false` 的具体语义重新交给实现阶段自由决定。
5. 不得跳过任一阶段强制门禁后直接宣称完成。
6. 不得借本任务顺手修改无关功能或扩展范围。

如确需变更范围，必须先回到需求方案和迭代计划，重新经用户锁定后再执行。
