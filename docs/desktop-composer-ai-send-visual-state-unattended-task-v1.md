# 客户端输入框 AI 发送图标状态长程开发任务 / 无人值守执行 V1

状态：已完成
创建日期：2026-05-10
最近更新日期：2026-05-10

锁定需求方案：`docs/desktop-composer-ai-send-visual-state-requirements-v1.md`
锁定迭代计划：`docs/desktop-composer-ai-send-visual-state-iteration-plan-v1.md`
前置长程执行：

1. `docs/desktop-composer-translation-channel-selector-unattended-task-v1.md`
2. `docs/desktop-ai-composer-assist-unattended-task-v1.md`
3. `docs/desktop-ai-composer-preview-send-sync-unattended-task-v1.md`

## 执行目标

按已锁定需求完成 Telegram / WhatsApp 托管输入框发送按钮 AI 视觉状态闭环：

1. GPT 通道选中后，发送按钮立即显示 AI 发送图标。
2. GPT 默认翻译保持无上下文，仅对输入框原文润色翻译。
3. 右侧 AI 按钮成功生成 / 改写草稿后，发送按钮显示 AI 发送图标。
4. 普通通道下手动编辑 AI 草稿后，发送按钮恢复普通图标。
5. 状态由结构化数据驱动，不通过 DOM 文本、译文文本或按钮文案猜测。
6. Telegram / WhatsApp 行为一致，亮色 / 暗色主题清晰可辨。
7. 不改变发送、风控、扣量、原生输入框镜像和 Enter 防误发链路。

本文件用于长程开发、无人值守执行、断点恢复和后续接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-composer-ai-send-visual-state-requirements-v1.md`
3. `docs/desktop-composer-ai-send-visual-state-iteration-plan-v1.md`
4. 前置长程执行文档。
5. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client`、`/data/Kt/_worktrees/bj` 或任何本地旧副本作为开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪或临时改变验收口径。

启动前必须一次性确认：

1. 锁定需求方案与锁定迭代计划仍为当前执行依据。
2. 当前工作目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 本轮不需要新增用户输入、设计口径、接口口径或环境凭证。
4. Telegram CDP 可用于截图和状态验证；若不可用，必须先记录阻塞。
5. WhatsApp 登录态可用时必须真实 smoke；不可用时必须执行 runtime 单测替代验证并归档风险。
6. GPT 通道选择能力和右侧 AI 按钮前置能力已存在。
7. 本轮只改发送按钮视觉状态，不改翻译、发送、风控、扣量和历史翻译逻辑。
8. 没有需要用户中途补资料的事项；若发现新依赖，必须在启动前记录为阻塞。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得使用视觉假状态冒充结构化状态。
6. 不得复制第二套发送链路。
7. 不得把 GPT 默认翻译改成上下文翻译。
8. 不得把右侧 AI 按钮改成无上下文直译。
9. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件。

## Execution Status

当前阶段：`P5 已完成`

当前执行入口：本文件。

启动许可：`已授权，2026-05-10 已启动执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 关联引用已补齐。
5. 已完成 Telegram / WhatsApp 发送按钮视觉状态入口审计。
6. 已在运行时注入脚本补齐 GPT 通道态、上下文 AI 草稿态和普通态的结构化发送图标决策。
7. 已补齐通道状态从预览面板到托管输入框容器的同步，避免 GPT 切换后发送图标滞后。
8. 已完成 targeted 单测、应用构建、diff 检查和 Telegram CDP 运行态验证。

下一步：

1. 等待用户体验确认。
2. 若后续打开 WhatsApp，可按同一 CDP 检查口径做真实页面补充 smoke。

阻塞项：

1. 无实现阻塞。
2. WhatsApp 当前未打开 CDP 页面，本轮已用 WhatsApp runtime 单测覆盖替代；如需补充真实视觉 smoke，待用户打开 WhatsApp 页面后执行。

最近一次验证：

1. 2026-05-10 已完成三份文档制定与互链。
2. 2026-05-10 已完成 P0-P5 实现与验证：`npm run test -w @kt4/desktop-main` 通过 224 项；`npm run build:apps` 通过；`git diff --check` 通过；Telegram CDP 显示 GPT 通道下发送按钮为 `is-ai-send is-gpt-send` 且挂载 AI 图标。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
3. 如发现代码事实、运行态 CDP 证据或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文档 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文档的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认 GPT 默认翻译、右侧 AI 按钮、发送按钮视觉状态和优先级没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 读取前置长程执行文档，确认 GPT 通道选择和 AI Composer 前置能力。
5. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
6. 检查 `local-dev` 工作集路径、当前分支、最近提交和未跟踪文件。
7. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
8. 若启动许可仍为 `未启动`，不得进入实现，只能等待用户明确开始执行。
9. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。

恢复完成后必须同步更新：

1. 本文档 `Execution Status`。
2. 本文档 `阶段状态表`。
3. 本文档 `全流程验证归档记录`。
4. 本文档 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

## 启动前一次性确认清单

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已完成 | `docs/desktop-composer-ai-send-visual-state-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已完成 | `docs/desktop-composer-ai-send-visual-state-iteration-plan-v1.md` |
| C3 | 长程执行文档已创建并回链 | 已完成 | 本文件 |
| C4 | local-dev 工作区确认 | 已完成 | 已确认 `/Volumes/DataDocument/CodeSpace/bj` 为真实源码 |
| C5 | GPT 通道选择能力存在 | 已完成 | 已确认 `composerTranslationChannel` / `gpt-input-refine-translate` |
| C6 | 右侧 AI 上下文辅助能力存在 | 已完成 | 已确认 `aiSourceKind` 和右侧 AI 成功态入口 |
| C7 | Telegram CDP 基线可用 | 已完成 | CDP 验证通过 |
| C8 | WhatsApp 验证策略确认 | 已完成 | 当前未打开 WhatsApp，使用 runtime 单测替代验证 |
| C9 | 无新增需求确认 | 已完成 | 本轮不吸收超出锁定范围的新需求 |
| C10 | 用户启动授权 | 已完成 | 2026-05-10 用户已确认启动执行 |

## 业务范围刚性约束

必须实现：

1. 发送按钮视觉状态结构化决策。
2. `GPT 通道态 > AI 草稿来源态 > 普通通道态` 优先级。
3. GPT 通道选择后立即刷新发送按钮图标。
4. GPT 默认无上下文润色翻译边界保持不变。
5. 右侧 AI 按钮上下文辅助边界保持不变。
6. 右侧 AI 按钮成功后同步草稿来源和按钮图标。
7. 普通通道手动编辑 AI 草稿后清除 `ai-context` 来源。
8. Telegram / WhatsApp 双平台一致。
9. 亮色 / 暗色主题下图标可辨识。
10. 单测、类型检查、diff 检查和 CDP / 替代验证。

禁止实现或禁止改动：

1. 自动发送。
2. 第二套发送链路。
3. 修改风控、扣量、翻译 provider 或服务端接口。
4. 修改历史消息翻译。
5. 把 GPT 默认翻译改成上下文翻译。
6. 把右侧 AI 按钮改成无上下文直译。
7. 通过 DOM 文本、译文文本或按钮文案猜测 AI 发送态。
8. 只修 Telegram 而忽略 WhatsApp。
9. 使用旧副本开发、验证、打包或提交。

未经用户明确授权，不得裁剪以下核心闭环：

1. GPT 通道即时 AI 发送图标。
2. 右侧 AI 草稿来源联动。
3. 普通通道手动编辑 AI 草稿后恢复普通图标。
4. 状态优先级。
5. 结构化状态驱动。
6. 双平台一致。
7. 亮色 / 暗色主题可辨识。
8. 测试和运行态验证。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 状态入口审计与运行态基线 | 已完成 | 确认 GPT 通道、AI 草稿来源、发送按钮渲染入口和当前视觉基线 | 必须使用 local-dev；必须确认状态来源 | 已确认 `local-dev:/Volumes/DataDocument/CodeSpace/bj`，Telegram CDP 可用 |
| P1 统一视觉状态模型 | 已完成 | 定义并实现结构化状态决策和优先级 | 不允许文本猜测；优先级必须固定 | 已实现 `resolveTelegramManagedComposerSendVisualState` / `resolveWhatsAppManagedComposerSendVisualState` |
| P2 GPT 通道即时图标切换 | 已完成 | 切换 GPT 后立即刷新发送按钮 AI 图标 | 不允许等待翻译成功；无内容不强制显示按钮 | 已同步 `kt4ComposerTranslationChannel` 到托管输入框容器并刷新按钮 |
| P3 右侧 AI 按钮草稿来源联动 | 已完成 | AI 成功后标记草稿来源，手动编辑按规则失效 | AI 失败不得标记来源；普通通道手动编辑必须恢复普通图标 | 已按 `aiSourceKind` 和当前输入/语言匹配判定 `ai-context-draft` |
| P4 图标与主题适配 | 已完成 | 补齐 AI 发送图标、tooltip、亮暗主题和双平台样式 | 不允许文字“发”；不允许低对比 | 已补齐 SVG AI 图标、`is-ai-send` / `is-gpt-send` 样式和短 tooltip |
| P5 回归与双平台验证 | 已完成 | 完成测试、类型检查、CDP / 替代验证和文档回写 | 不允许只测视觉；不允许只测单平台 | 单测、构建、diff 检查、Telegram CDP 通过；WhatsApp 单测替代 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须确认真实源码来自 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 必须确认 GPT 通道选择状态入口。
3. 必须确认右侧 AI 按钮成功态入口。
4. 必须确认 Telegram / WhatsApp 发送按钮图标渲染入口。
5. 必须记录当前按钮 class、title、图标和通道状态。

### P1 门禁

1. 视觉状态必须来自结构化状态。
2. 不允许 DOM 文本、译文文本或按钮文案猜测。
3. 优先级必须固定为 `GPT 通道态 > AI 草稿来源态 > 普通通道态`。
4. 决策函数必须有单测。

### P2 门禁

1. 切换 GPT 后必须立即刷新视觉态。
2. 不允许等待 AI 翻译成功才刷新。
3. 无内容时不允许强制显示发送按钮。
4. 切回普通通道后必须重新计算状态。

### P3 门禁

1. 右侧 AI 请求失败不得标记 AI 草稿来源。
2. 普通通道下用户手动编辑 AI 草稿后必须清除来源。
3. GPT 通道下用户手动编辑不得恢复普通图标。
4. 会话、语言、译文失效、发送完成后必须重新计算状态。

### P4 门禁

1. AI 发送态不得使用文字“发”。
2. 亮色 / 暗色主题必须清晰可辨。
3. 按钮尺寸、位置和点击区域不得跳动。
4. tooltip 必须短：`发送译文`、`AI 翻译发送`、`发送 AI 生成内容`。

### P5 门禁

1. 必须执行单测。
2. 必须执行类型检查。
3. 必须执行 diff 检查。
4. 必须执行 Telegram CDP 验证。
5. WhatsApp 可运行时必须真实 smoke；不可运行时必须记录替代验证和风险。
6. 必须更新本文档和迭代计划执行状态。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-10 | 文档制定 | 需求、迭代计划、长程执行文档互链 | 通过 | 本文档及关联文档 |
| 2026-05-10 | P0-P4 | 结构化视觉状态、GPT 即时图标、右侧 AI 草稿来源联动、主题图标样式 | 通过 | `apps/desktop-main/src/local-plugin-artifacts.ts` |
| 2026-05-10 | P5 | 桌面主进程测试 | 通过 | `npm run test -w @kt4/desktop-main`，224 项通过 |
| 2026-05-10 | P5 | 应用构建 | 通过 | `npm run build:apps` 通过 |
| 2026-05-10 | P5 | 差异空白检查 | 通过 | `git diff --check -- apps/desktop-main/src/local-plugin-artifacts.ts apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js docs/desktop-composer-ai-send-visual-state-iteration-plan-v1.md docs/desktop-composer-ai-send-visual-state-unattended-task-v1.md` |
| 2026-05-10 | P5 | Telegram CDP 运行态 | 通过 | GPT 通道下 shell=`gpt-input-refine-translate`，send class=`kt4-telegram-managed-composer-send is-ai-send is-gpt-send`，title=`AI 翻译发送`，AI 图标已挂载 |
| 2026-05-10 | P5 | WhatsApp 替代验证 | 通过 | 当前未打开 WhatsApp CDP 页面；`whatsapp-runtime-injection.test.js` 已覆盖对应结构化状态和样式断言 |

## 阻塞记录

| 时间 | 阶段 | 阻塞 | 影响 | 处理 |
| --- | --- | --- | --- | --- |
| 2026-05-10 | 文档制定 | 无 | 无 | 无 |
| 2026-05-10 | P5 | WhatsApp 页面当前未打开，无法做真实视觉 smoke | 不影响本轮代码闭环；真实页面视觉可后续补充 | 已用 runtime 单测覆盖 WhatsApp，并记录为补充 smoke 条件 |

## 禁止未经授权裁剪与变更需求

执行过程中不得自行裁剪：

1. GPT 通道即时 AI 图标。
2. GPT 默认无上下文润色翻译。
3. 右侧 AI 按钮上下文辅助。
4. 普通通道 AI 草稿手动编辑后恢复普通图标。
5. 结构化状态驱动。
6. 双平台一致。
7. 亮暗主题可辨识。
8. 全流程验证归档。

任何新增需求只能记录在 `后续迭代建议`，不得并入本轮。

## 后续迭代建议

1. 在诊断面板展示当前发送按钮视觉状态来源。
2. 为 GPT 默认翻译和上下文 AI 生成使用更细分的 AI 图标微标识。
3. 增加可视化调试开关，显示当前草稿来源和通道态。
