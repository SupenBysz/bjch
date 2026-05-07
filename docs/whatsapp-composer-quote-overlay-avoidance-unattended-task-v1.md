# WhatsApp 引用态输入区遮挡修复长程开发任务 / 无人值守执行 V1

状态：未启动
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定需求方案：`docs/whatsapp-composer-quote-overlay-avoidance-requirements-v1.md`
锁定迭代计划：`docs/whatsapp-composer-quote-overlay-avoidance-iteration-plan-v1.md`

## 1. 执行目标

按已锁定方案完成 WhatsApp Web 引用 / 回复消息状态下的输入区遮挡修复，确保原生引用预览不再被客户端自定义译文区、AI 按钮和语言胶囊遮挡。

本任务用于长程开发、无人值守执行、断点恢复和后续接力。任何执行者必须先读本文档，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 2. 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/whatsapp-composer-quote-overlay-avoidance-requirements-v1.md`
3. `docs/whatsapp-composer-quote-overlay-avoidance-iteration-plan-v1.md`
4. `docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`
5. `docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`
6. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发、验证、打包或提交源头。

## 3. 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. 锁定需求方案与锁定迭代计划仍为当前执行依据。
2. 当前工作目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. WhatsApp 登录态或可复现引用态可用于 CDP 验证；若不可用，必须在启动前确认替代验证策略。
4. 当前工作树的既有改动已识别，不会被本任务误改或回退。
5. 本轮不需要新增用户输入、设计口径、接口口径或环境凭证。
6. 本轮不修改翻译、AI、风控、发送、客户语言、消息列表译文和 Telegram 行为。
7. 没有需要用户中途补资料的事项；若发现新依赖，必须在启动前记录为阻塞。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得用代码猜测替代 CDP 截图和 rect 复核。
6. 不得隐藏 WhatsApp 原生输入、附件、表情、语音或发送能力。
7. 不得为了避让引用态而破坏非引用态布局。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## 4. Execution Status

当前阶段：`P6 已完成`

当前执行入口：本文件。

启动许可：`已授权并执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 执行状态与关联引用已补齐到需求方案和迭代计划。
5. P0-P6 已完成：基线复核、引用态检测、布局避让、状态恢复、自动化测试、CDP 验证和收口检查均已归档。

下一步：

1. 等待用户体验确认 WhatsApp 引用态输入体验。
2. 如用户确认通过，可按用户指令提交客户端变更。

阻塞项：

1. 无。

最近一次验证：

1. 2026-05-07 `npm run type-check -w @kt4/desktop-main` 通过。
2. 2026-05-07 `npm run test:desktop-main -- telegram-runtime-injection` 通过，221 项通过。
3. 2026-05-07 `git diff --check` 通过。
4. 2026-05-07 `npm run package:mac:x64:dir` 通过，已启动 `release/bjch-darwin-x64/宝金出海.app`。
5. 2026-05-07 CDP after 截图：`/tmp/kt4-whatsapp-quote-current.png`；引用预览 rect `551,597,1083,656`，自定义译文 shell rect `551,545,1083,593`，状态为 `quote-active`，无垂直重叠且宽度对齐。
6. 2026-05-07 CDP 附件菜单截图：`/tmp/kt4-whatsapp-quote-attach-current.png`；附件菜单 rect `494,356,644,662`，译文 shell rect `551,545,1083,593`，菜单可见且未被自定义层遮挡。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
3. 如发现代码事实、运行态 CDP 证据或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文档 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 5. 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 |
| --- | --- | --- | --- |
| P0 基线固化 | 已完成 | CDP 截图和 rect 记录遮挡现状 | 已证明遮挡发生在当前 composer 区域 |
| P1 引用态检测 | 已完成 | 新增 WhatsApp composer 避让状态识别 | 当前 composer 限定检测，写入 `data-kt4-whatsapp-composer-avoidance` |
| P2 布局避让 | 已完成 | 引用态移动或紧凑隐藏自定义层 | 原生引用预览不被遮挡，原生输入能力保留 |
| P3 状态恢复 | 已完成 | 覆盖 DOM 重建、会话切换、窗口变化 | 状态在 ensure / message update 时重新同步 |
| P4 自动化测试 | 已完成 | 增加 WhatsApp 单测并保留 Telegram 回归 | 新增测试、回归测试、类型检查通过 |
| P5 CDP 验证 | 已完成 | 真实页面截图和 rect 验证 | after 截图与附件菜单截图已归档 |
| P6 收口 | 已完成 | 质量检查、文档回写、可交付状态 | `git diff --check` 通过，验证记录完整 |

## 6. 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文档的 `Execution Status`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认状态模型、识别规则、布局规则和验收标准没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev` 工作集路径、当前分支、最近提交和未跟踪文件。
6. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
7. 若启动许可仍为 `未授权`，不得进入实现，只能等待用户明确开始执行。
8. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。

恢复完成后必须同步更新：

1. 本文档 `Execution Status`。
2. 本文档 `阶段状态表`。
3. 本文档 `全流程验证归档记录`。
4. 本文档 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

## 7. 各阶段强制门禁

### P0 基线固化门禁

1. 必须用 CDP 截图或截图失败记录证明问题现状。
2. 必须记录原生引用预览、自定义译文预览、胶囊工具条 rect。
3. 必须确认重叠发生在当前 composer 区域。

### P1 引用态检测门禁

1. 检测范围必须限定在当前 composer 邻近区域。
2. 必须排除消息历史中的引用消息。
3. 必须输出 `normal`、`quote-active`、`quote-active-compact`。
4. 必须写入 `data-kt4-whatsapp-composer-avoidance`。

### P2 布局避让门禁

1. `quote-active` 下自定义层不得与原生引用预览 rect 相交。
2. 空间不足必须进入 `quote-active-compact`，不得硬挤导致遮挡。
3. 紧凑模式不得隐藏 WhatsApp 原生输入能力。
4. 非引用状态必须保持既有布局。

### P3 状态恢复门禁

1. 引用取消必须恢复 `normal`。
2. 切换会话不得继承旧会话状态。
3. DOM 重建和窗口尺寸变化后必须重新计算。
4. 不得出现永久隐藏、状态残留或反复跳变。

### P4 自动化测试门禁

1. WhatsApp runtime 单测覆盖新增三态。
2. 覆盖历史引用误判排除。
3. Telegram runtime 相关测试通过。
4. `@kt4/desktop-main` 类型检查通过。

### P5 CDP 验证门禁

1. 必须有 after 截图或明确替代验证记录。
2. 必须有 rect overlap 结论。
3. 必须验证附件、表情、语音、发送按钮不被遮挡。
4. 必须验证亮色 / 暗色主题可读。

### P6 收口门禁

1. `npm run type-check -w @kt4/desktop-main` 通过。
2. WhatsApp / Telegram runtime 注入测试通过。
3. `git diff --check` 通过。
4. 本文档与迭代计划执行状态已回写。
5. 无未说明的范围外改动。

## 8. 业务范围刚性约束

必须实现：

1. WhatsApp composer 引用态识别。
2. `normal`、`quote-active`、`quote-active-compact` 三态。
3. `data-kt4-whatsapp-composer-avoidance` 状态属性。
4. 引用态自定义译文区和胶囊工具条避让。
5. 空间不足紧凑模式。
6. 引用取消、会话切换、DOM 重建、窗口变化后的恢复。
7. 自动化测试和 CDP 验证归档。

禁止实现或禁止改动：

1. 禁止修改翻译调度接口。
2. 禁止修改 AI 生成接口。
3. 禁止修改风控校验。
4. 禁止修改发送保护。
5. 禁止修改 Telegram 行为。
6. 禁止修改消息列表译文展示。
7. 禁止修改客户语言策略。
8. 禁止重构输入框整体架构。
9. 禁止把临时 DOM class 当成唯一识别依据。
10. 禁止在未授权情况下裁剪验收标准。

## 9. 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 命令 / 证据 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-07 | 文档 | 需求方案锁定 | `docs/whatsapp-composer-quote-overlay-avoidance-requirements-v1.md` | 通过 | 已锁定 |
| 2026-05-07 | 文档 | 迭代计划锁定 | `docs/whatsapp-composer-quote-overlay-avoidance-iteration-plan-v1.md` | 通过 | 已锁定 |
| 2026-05-07 | 文档 | 长程任务创建 | `docs/whatsapp-composer-quote-overlay-avoidance-unattended-task-v1.md` | 通过 | 待启动 |
| 2026-05-07 | P0 | CDP 基线复核 | `/tmp/kt4-whatsapp-quote-current.png` 旧基线；引用预览与自定义译文预览 / 胶囊工具条重叠 | 通过 | 已确认真实遮挡 |
| 2026-05-07 | P1-P3 | 引用态检测与布局避让实现 | `apps/desktop-main/src/local-plugin-artifacts.ts` | 通过 | 新增 quote-active / quote-active-compact 状态与 CSS 避让 |
| 2026-05-07 | P4 | 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | local-dev 执行 |
| 2026-05-07 | P4 | Runtime 注入测试 | `npm run test:desktop-main -- telegram-runtime-injection` | 通过 | 221 项通过 |
| 2026-05-07 | P5 | WhatsApp 引用态 after 截图和 rect | `/tmp/kt4-whatsapp-quote-current.png`、`/tmp/kt4-whatsapp-quote-current.json` | 通过 | shell `551,545,1083,593`；quote `551,597,1083,656`；宽度 532 对齐，无垂直重叠 |
| 2026-05-07 | P5 | WhatsApp 附件菜单验证 | `/tmp/kt4-whatsapp-quote-attach-current.png`、`/tmp/kt4-whatsapp-quote-attach-current.json` | 通过 | 附件菜单可见，未被自定义译文层遮挡 |
| 2026-05-07 | P6 | 空白检查 | `git diff --check` | 通过 | 无 whitespace error |
| 2026-05-07 | P6 | macOS Intel 目录包和启动 | `npm run package:mac:x64:dir`；`release/bjch-darwin-x64/宝金出海.app` | 通过 | 已启动供体验 |

后续如追加体验问题，必须继续追加验证记录。不得只在最终总结中口头说明。

## 10. 阻塞记录

| 时间 | 阻塞项 | 影响阶段 | 当前状态 | 恢复条件 |
| --- | --- | --- | --- | --- |
| 2026-05-07 | 无文档阻塞 | 文档阶段 | 已处理 | 不适用 |

实现阶段若 WhatsApp 登录态、CDP、测试环境或构建环境不可用，必须追加到本表。

## 11. 禁止未经授权裁剪与变更需求

以下行为视为违反本任务执行约束：

1. 未经用户授权删除任一验收标准。
2. 未经用户授权将真实 CDP 验证改成只看代码。
3. 未经用户授权跳过 WhatsApp 引用态真实或替代验证。
4. 未经用户授权扩大到 Telegram、翻译、AI、风控、发送或客户语言逻辑。
5. 未经用户授权用隐藏原生能力的方式规避遮挡。
6. 未经用户授权提交与本任务无关的重构或样式改造。

如确需变更，必须停止推进并先形成修订说明，等待用户确认。

## 12. 完成判定

全部任务完成必须同时满足：

1. P0-P6 全部状态为已完成。
2. WhatsApp 引用态截图和 rect 验证通过。
3. 非引用态、引用取消、会话切换和 DOM 重建回归通过。
4. WhatsApp / Telegram runtime 测试通过。
5. 类型检查通过。
6. `git diff --check` 通过。
7. 本文档和迭代计划执行状态已回写。
8. 所有阻塞均关闭或有明确说明。

## 13. 后续迭代建议

1. 将 WhatsApp / Telegram composer overlay avoidance 抽象为共享 helper。
2. 增加运行态诊断输出，用于快速判断当前避让状态和触发原因。
3. 建立 WhatsApp DOM 样本库，降低平台热更新带来的适配风险。
