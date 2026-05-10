# 客户端输入框译文通道选择器长程开发任务 / 无人值守执行 V1

状态：已实现 / P6 阻塞
创建日期：2026-05-10
最近更新日期：2026-05-10

锁定需求口径：本轮会话确认的需求，已固化在锁定迭代计划的“迭代目标 / 关键定义 / 范围约束”中。
锁定迭代计划：`docs/desktop-composer-translation-channel-selector-iteration-plan-v1.md`
关联前置能力：

1. `docs/local-translation-provider-integration-plan-v1.md`
2. `docs/desktop-ai-composer-assist-iteration-plan-v1.md`
3. `docs/desktop-ai-composer-preview-send-sync-iteration-plan-v1.md`
4. `docs/desktop-ai-composer-dispatch-quota-send-gate-unattended-task-v1.md`

## 执行目标

按锁定迭代计划完成客户端输入框译文通道选择器闭环：

1. 将输入框上方“译文”前置图标升级为翻译通道选择入口。
2. 支持普通翻译通道与 GPT 通道切换。
3. GPT 通道选中后，仅对输入框当前文本执行无上下文 AI 润色翻译。
4. GPT 通道不读取会话上下文、不生成回复、不修改客户档案和目标语言。
5. 右侧 AI 按钮继续独立承担上下文润色翻译和生成回复草稿。
6. Telegram / WhatsApp 必须一致生效。
7. 发送继续复用 prepared translation、原生输入镜像、风控、配额、发送保护和日志链路。

本文件用于长程开发、无人值守执行、断点恢复和后续接力。任何执行者必须先读本文件，再读锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-composer-translation-channel-selector-iteration-plan-v1.md`
3. 上述关联前置能力文档。
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. 锁定迭代计划仍为当前执行依据。
2. 当前工作目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 本轮不需要新增用户输入、设计口径、接口口径或环境凭证。
4. GPT 通道语义为输入框当前文本的无上下文 AI 润色翻译。
5. Telegram / WhatsApp 必须一致生效，不允许降级为单平台能力。
6. 普通翻译、右侧 AI 按钮、原生输入镜像、发送门禁、风控和配额必须纳入回归。
7. CDP 可用于真实界面截图与 DOM rect 验证；若环境不可用，必须记录阻塞，不得跳过 P6 门禁。
8. 没有需要用户中途补资料的事项；若发现新依赖，必须在启动前记录为阻塞。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得用普通翻译或上下文 AI 翻译冒充 GPT 无上下文润色翻译。
6. 不得复制第二套发送链路。
7. 不得绕过风控、配额、发送保护、日志或原生输入镜像。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P6 阻塞`

当前执行入口：本文件。

启动许可：`已授权，2026-05-10 用户要求审阅锁定后开始自动化流程`

已完成：

1. 迭代计划已复审通过。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 迭代计划已回链到本文档。
5. 已确认源码目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`，未使用 `/data/Kt/repos/kt4-desktop-client`。
6. 已完成通道模型、持久化字段、运行时上下文、双平台菜单选项和 GPT input-only 请求链路实现。
7. 已完成普通翻译、右侧 AI 按钮、原生输入镜像、prepared translation、发送门禁和缓存指纹相关回归。
8. 已完成自动化验证与完整构建。

下一步：

1. 在已重启的 local-dev 客户端中打开有效 Telegram 会话和 WhatsApp 会话。
2. 用 CDP 复验 Telegram / WhatsApp 通道菜单、GPT 选中态、普通通道回退、亮暗主题和弹层位置。
3. CDP 复验通过后，将 P6 标记为已完成，并进入最终提交前检查。

阻塞项：

1. 客户端已重启到新构建进程，但当前 Telegram target 仍停在空白/未进入会话状态，未挂载译文预览 shell。
2. 当前 CDP 目标未打开 WhatsApp Web；WhatsApp 已由自动化测试覆盖，真实运行态仍需打开 WhatsApp 后复验。

最近一次验证：

1. 2026-05-10 已确认锁定迭代计划中的 GPT 通道定义为“输入框当前文本，无上下文 AI 润色翻译”。
2. 2026-05-10 已确认 Telegram / WhatsApp 均在范围内。
3. 2026-05-10 已创建本文档并完成回链。
4. 2026-05-10 已通过 `npm run type-check:packages`。
5. 2026-05-10 已通过 `npm run type-check:apps`。
6. 2026-05-10 已通过 `npm run test:desktop-main`，224 个用例全部通过。
7. 2026-05-10 已通过 `npm run build:desktop-shell`。
8. 2026-05-10 已通过 `git diff --check`。
9. 2026-05-10 已重启 local-dev 客户端，主进程 PID `14003`，CDP 已恢复。
10. 2026-05-10 重启后 CDP 可见 Telegram target，但页面未进入有效会话，`kt4-telegram-translation-preview-shell` 未挂载；WhatsApp target 未打开。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定迭代计划。
3. 如发现代码事实、运行态 CDP 证据或环境与锁定计划不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文档 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文档的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
3. 读取关联前置能力文档，确认 provider、AI 辅助、发送同步、配额门禁没有变化。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev` 工作集路径、当前分支、最近提交和未跟踪文件。
6. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
7. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `全流程验证归档记录`。
4. 本文件 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

## 启动前一次性确认清单

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 迭代计划已锁定 | 已完成 | `docs/desktop-composer-translation-channel-selector-iteration-plan-v1.md` |
| C2 | 长程执行文档已创建并回链 | 已完成 | 本文件 |
| C3 | local-dev 工作区确认 | 已完成 | `/Volumes/DataDocument/CodeSpace/bj` |
| C4 | GPT 通道语义确认 | 已完成 | 输入框当前文本，无上下文，允许润色后翻译 |
| C5 | 双平台范围确认 | 已完成 | Telegram / WhatsApp 必须一致生效 |
| C6 | 普通翻译回归纳入门禁 | 已完成 | 不允许破坏现有 local provider |
| C7 | 右侧 AI 按钮回归纳入门禁 | 已完成 | 不允许职责混用 |
| C8 | 风控 / 配额 / 发送保护纳入门禁 | 已完成 | 不允许绕过 |
| C9 | CDP 运行态验证策略确认 | 阻塞 | CDP 在线；客户端已重启；当前缺少可复验的 Telegram / WhatsApp 有效会话 |
| C10 | 用户启动授权 | 已完成 | 2026-05-10 用户已要求开始自动化流程 |

## 业务范围刚性约束

必须实现：

1. 译文前置图标可点击并打开通道菜单。
2. 菜单支持普通翻译通道和 GPT 通道。
3. GPT 通道为输入框当前文本的无上下文 AI 润色翻译。
4. GPT 通道偏好必须业务员客户端级、跨 Telegram / WhatsApp 生效。
5. 通道切换后立即刷新当前译文预览。
6. prepared translation 指纹必须包含通道和 AI request fingerprint。
7. 当前有效译文必须同步到原生输入框镜像。
8. 发送必须复用现有统一发送链路。
9. 风控、配额、英文拦截例外、日志和诊断必须保留。
10. 亮色 / 暗色主题下菜单、图标、选中态、禁用态必须清晰。
11. 自动化验证和 CDP 运行态证据必须归档。

禁止实现或禁止改动：

1. 自动发送。
2. 空输入自动生成回复。
3. 携带会话上下文执行 GPT 默认通道。
4. 复用右侧 AI 按钮的上下文 `refine_translate` / `reply_suggest` 作为 GPT 默认通道。
5. 修改客户语言、客户档案或默认目标语言。
6. 新增后台通道管理、AI 余额结算或模型配置页面。
7. 把右侧 AI 按钮和前置通道图标合并成一个混合入口。
8. 引入多候选翻译、批量翻译或消息列表翻译改造。
9. 绕过风控、配额、发送校验、原生输入镜像或日志。
10. 使用 `/data/Kt/repos/kt4-desktop-client` 旧副本开发、验证或打包。

未经用户明确授权，不得裁剪以下核心闭环：

1. 双平台一致生效。
2. GPT 无上下文润色翻译语义。
3. 通道偏好持久化。
4. provider 指纹隔离。
5. 右侧 AI 按钮独立回归。
6. 原生输入镜像。
7. 风控 / 配额 / 发送门禁。
8. CDP 截图与 rect 归档。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 现状审计与入口冻结 | 已完成 | 冻结 provider DOM、provider menu、AI 请求、prepared translation、原生镜像和右侧 AI 入口 | 必须以 local-dev 最新源码为准；必须同时检查 Telegram / WhatsApp | 已确认源码、入口和旧进程状态 |
| P1 通道模型与偏好契约 | 已完成 | 定义 `local-provider` / `gpt-input-refine-translate`、菜单结构、持久化和不可用策略 | 不允许单平台偏好；不允许混入 local fallback 链 | contracts / persistence / context 已实现 |
| P2 前置图标菜单交互 | 已完成 | 图标可点击、菜单可切换、主题清晰、同一菜单入口 | 不允许两个独立菜单；不允许被平台 Web 遮挡 | Telegram / WhatsApp 注入脚本已统一菜单选项 |
| P3 GPT 默认无上下文润色翻译 | 已完成 | 有输入时走 input-only refine translate，空输入不生成回复，补齐去重和 latest-only | 不允许带上下文；不允许进入右侧 AI 上下文模式 | 单测验证 `refine_translate` 且不发送 context |
| P4 普通翻译与右侧 AI 回归 | 已完成 | 普通 provider、右侧 AI、发送态互不污染 | 不允许破坏普通翻译或右侧 AI 发送态 | `test:desktop-main` 回归通过 |
| P5 发送保护、配额与诊断 | 已完成 | provider 指纹、配额、风控、日志、英文拦截例外完整保留 | 不允许绕过 send gate / quota / risk | 主进程测试与构建通过 |
| P6 双平台视觉与交互验证 | 阻塞 | 编译启动并通过 CDP 验证 Telegram / WhatsApp、亮暗主题和弹层遮挡 | 不允许只跑单测不看真实界面 | 客户端已重启；Telegram 未进入有效会话且 WhatsApp target 未打开 |
| P7 自动化验证、文档归档与交付 | 待开始 | 运行自动化、更新文档、检查 diff、交付体验版 | 自动化失败或文档未回写不得完成 | 自动化和构建通过，待 P6 完成后最终收口 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须确认真实源码来自 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 必须记录 Telegram / WhatsApp 当前通道 DOM 入口。
3. 必须记录当前 provider 切换 IPC / bridge。
4. 必须记录 AI 无上下文润色翻译请求可复用或需新增的入口。
5. 必须记录 prepared translation 和原生输入镜像入口。

### P1 门禁

1. 通道枚举必须能区分普通 provider 与 GPT input-only refine translate。
2. GPT 通道偏好必须业务员客户端级、跨平台生效。
3. 不允许因实现便利降级为单平台状态。
4. GPT 不可用时不得静默切回普通翻译。

### P2 门禁

1. 前置图标必须可聚焦、可点击、可关闭菜单。
2. `panel-provider` 若保留，必须委托同一个菜单。
3. 菜单不得遮挡附件菜单、引用消息、译文面板、胶囊按钮和发送按钮。
4. 亮色 / 暗色主题必须清晰。

### P3 门禁

1. GPT 默认请求不得携带会话上下文。
2. GPT 默认请求允许润色，但润色依据只能来自输入框当前文本。
3. 空输入不得调用 `reply_suggest`。
4. 相同输入、目标语言和通道必须去重或缓存。
5. 过期响应不得覆盖当前译文。

### P4 门禁

1. 普通翻译路径不得回退。
2. 右侧 AI 按钮不得被通道选择状态破坏。
3. 右侧 AI 点击不得私自修改持久通道。
4. 普通通道下不得误显示 GPT 选中态。

### P5 门禁

1. 发送请求必须携带可追踪 provider / mode 信息。
2. prepared translation 指纹必须包含通道。
3. AI 用量当前仍计入字符用量，不允许客户端绕过。
4. 译文与原文一致时不触发英文拦截发送，但仍必须受风控影响。
5. 网络诊断日志必须能区分普通 provider 与 GPT provider。

### P6 门禁

1. 必须编译并启动客户端。
2. 必须用 CDP 检查 Telegram / WhatsApp。
3. 必须验证亮色 / 暗色主题。
4. 必须保存菜单、pending、ready、failed 关键状态截图或 rect。
5. 不允许遗留双发送按钮、菜单遮挡或布局跳动。

### P7 门禁

1. 必须运行自动化验证。
2. 必须执行 `git diff --check`。
3. 必须更新本文档和锁定迭代计划的执行状态。
4. 必须归档全流程验证记录。
5. 未完成验证不得标记任务完成。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-10 | 文档创建 | 锁定计划已回链 | 通过 | 本文件与迭代计划 |
| 2026-05-10 | P0 | 工作区确认 | 通过 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` 存在；旧路径 `/Volumes/AiWorkSpace/BJ/kt4-desktop-client` 不存在 |
| 2026-05-10 | P1-P5 | 类型检查 | 通过 | `npm run type-check:packages` |
| 2026-05-10 | P1-P5 | 应用类型检查 | 通过 | `npm run type-check:apps` |
| 2026-05-10 | P1-P5 | 桌面主进程测试 | 通过 | `npm run test:desktop-main`，224 pass / 0 fail |
| 2026-05-10 | P7 | 完整构建 | 通过 | `npm run build:desktop-shell` |
| 2026-05-10 | P7 | diff 空白检查 | 通过 | `git diff --check` |
| 2026-05-10 | P6 | CDP 当前运行态检查 | 阻塞 | 客户端已重启，主进程 PID `14003`；Telegram target 存在但未进入有效会话，译文预览 shell 未挂载；WhatsApp target 不存在 |

执行中必须继续追加：

1. `git status --short`
2. 自动化测试命令与结果
3. 编译命令与结果
4. CDP 截图或 rect 路径
5. 网络诊断 / AI dispatch smoke 摘要
6. 最终 diff 检查结果

## 阻塞记录

| 时间 | 阶段 | 阻塞事实 | 影响范围 | 已尝试动作 | 恢复条件 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-10 | P6 | 客户端已重启，但 Telegram 未进入有效会话且 WhatsApp target 未打开 | 无法对新实现做真实 UI 复验 | 已重启客户端；已确认 CDP 在线；已完成自动化测试和完整构建 | 在客户端打开有效 Telegram / WhatsApp 会话后复验 |

阻塞记录模板：

| 时间 | 阶段 | 阻塞事实 | 影响范围 | 已尝试动作 | 恢复条件 |
| --- | --- | --- | --- | --- | --- |

## 验证命令清单

执行期至少覆盖：

1. `npm run type-check:packages`
2. `npm run type-check:apps`
3. `npm run test:desktop-main`
4. `npm run build:apps`
5. `git diff --check`

根据实际改动可补充更窄的单测或打包命令。

## 完成定义

只有同时满足以下条件，才能标记为完成：

1. 所有阶段状态为 `已完成`。
2. Telegram / WhatsApp 功能行为一致。
3. GPT 通道语义符合“输入框当前文本、无上下文、允许润色后翻译”。
4. 普通翻译和右侧 AI 按钮回归通过。
5. 风控、配额、发送保护、原生输入镜像、日志全部保留。
6. 自动化验证通过。
7. CDP 运行态证据归档。
8. 本文件和锁定迭代计划执行状态已回写。
9. 无未处理阻塞项。
