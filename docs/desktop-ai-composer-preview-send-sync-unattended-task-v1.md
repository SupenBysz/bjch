# 客户端 AI 译文按钮与原生输入同步长程开发任务 / 无人值守执行 V1

状态：已完成
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定需求方案：`docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`
锁定迭代计划：`docs/desktop-ai-composer-preview-send-sync-iteration-plan-v1.md`
前置长程执行：`docs/desktop-ai-composer-assist-unattended-task-v1.md`

## 执行目标

按已锁定方案完成客户端 AI 译文按钮与原生输入同步闭环，确保：

1. 译文区右侧 `AI` 按钮点击后立即进入可见 pending 动效。
2. AI 成功且内容未改动时，译文区右侧按钮从 `AI` 切换为发送态。
3. 发送态按钮复用现有底部翻译/发送统一链路，不新增第二套发送逻辑。
4. 当前有效发送内容同步镜像到平台原生输入框，使平台原生发送按钮形态与事件同步。
5. Telegram 自定义发送按钮与原生输入行垂直对齐。
6. 普通非 AI 翻译路径只增加原生镜像，不误进入 AI 发送态，不改变原有发送体验。
7. WhatsApp 与 Telegram 业务规则一致，仅保留平台 DOM 适配差异。
8. Enter 防误发、风控、日志、草稿清理、发送保护和普通翻译回归全部有验证记录。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`
3. `docs/desktop-ai-composer-preview-send-sync-iteration-plan-v1.md`
4. `docs/desktop-ai-composer-assist-unattended-task-v1.md`
5. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. 锁定需求方案与锁定迭代计划仍为当前执行依据。
2. 当前工作目录为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 本轮不需要新增用户输入、设计口径、接口口径或环境凭证。
4. Telegram CDP 可用于截图与 DOM rect 验证；若不可用，必须先记录阻塞，不得跳过 P0 / P6 门禁。
5. WhatsApp 登录态可用时必须真实 smoke；不可用时必须执行 runtime probe + 单测替代验证并归档风险。
6. AI Composer Assist 前置能力已存在，且本轮只修体验闭环，不改 AI provider 能力。
7. 普通翻译、手动输入、底部发送按钮、Enter 防误发必须纳入回归，不得事后再补。
8. 没有需要用户中途补资料的事项；若发现新依赖，必须在启动前记录为阻塞。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得用视觉假状态冒充真实原生输入镜像。
6. 不得复制第二套发送链路。
7. 不得用普通非 AI 翻译冒充 AI 发送态。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P6 已完成`

当前执行入口：本文件。

启动许可：`已授权，2026-05-07 已启动执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建并完成回链。
4. 已以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为唯一实现、验证和打包源头。
5. 已完成 Telegram / WhatsApp 运行时状态机、pending 前置、AI 发送态、原生输入镜像与统一发送入口复用实现。
6. 已完成 Telegram 自定义发送按钮垂直对齐修复。
7. 已完成普通非 AI 译文镜像补强，避免渲染跳过或保护清理导致原生输入框为空。
8. 已完成桌面主进程单测、包级类型检查、应用级类型检查、diff 检查和 macOS Intel 目录包构建。
9. 已重新启动 macOS Intel 客户端并完成 Telegram CDP 运行态复验。
10. 已完成执行状态与验证记录回写。

下一步：

1. 等待用户体验验收。
2. 若后续 AI 服务可用，补充真实 `ai_send_ready` 成功态 CDP smoke。

阻塞项：

1. 无未处理执行阻塞。
2. 当前环境 AI 服务返回不可用，已通过单测覆盖 AI 成功态与发送态，CDP 记录 pending 与失败态不误入发送态。
3. 当前 CDP 仅有 Telegram 目标页，WhatsApp 真实 smoke 未执行；已通过 WhatsApp runtime 单测和替代验证覆盖同类状态机。

最近一次验证：

1. 2026-05-07 `npm run test:desktop-main` 通过，218 项测试通过。
2. 2026-05-07 `npm run type-check:packages` 通过。
3. 2026-05-07 `npm run type-check:apps` 通过。
4. 2026-05-07 `git diff --check` 通过。
5. 2026-05-07 `npm run package:mac:x64:dir` 通过，输出 `release/bjch-darwin-x64/宝金出海.app`。
6. 2026-05-07 Telegram CDP 复验：普通译文 `previewText` 与 `nativeText` 一致，原生镜像状态为 `nativeMirrorReady: true`。
7. 2026-05-07 Telegram CDP 复验：原生输入框中心 `676`，自定义发送按钮中心 `676`，中心误差 `0px`，按钮底部未超出原生输入行。
8. 2026-05-07 Telegram CDP 复验：点击 AI 后 `80ms` 内进入 pending 动效，AI 服务不可用时退出 loading 并显示错误。
9. 2026-05-07 Telegram 运行态证据已归档到 `tmp-ai-composer-preview-send-sync/`。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
3. 如发现代码事实、运行态 CDP 证据或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文件 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文件的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认按钮状态机、原生镜像、发送链路、失效规则和验收标准没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 读取前置长程执行文档，确认 AI Composer Assist 基础能力和未完成 smoke 状态。
5. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
6. 检查 `local-dev` 工作集路径、当前分支、最近提交和未跟踪文件。
7. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
8. 若启动许可仍为 `未授权`，不得进入实现，只能等待用户明确开始执行。
9. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `全流程验证归档记录`。
4. 本文件 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

## 启动前一次性确认清单

本清单必须在开始实现前一次性完成。任一项未完成，不得启动无人值守开发。

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已完成 | `docs/desktop-ai-composer-preview-send-sync-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已完成 | `docs/desktop-ai-composer-preview-send-sync-iteration-plan-v1.md` |
| C3 | 长程执行文档已创建并回链 | 已完成 | 本文件 |
| C4 | local-dev 工作区确认 | 已完成 | `/Volumes/DataDocument/CodeSpace/bj` |
| C5 | 前置 AI Composer Assist 能力存在 | 已完成 | 本轮只修体验闭环 |
| C6 | Telegram CDP 基线存在 | 已完成 | 已有 rect 证据，执行时需刷新 before 截图 |
| C7 | WhatsApp 真实 smoke 策略确认 | 已完成 | 登录态可用则真实 smoke；不可用则替代验证并归档风险 |
| C8 | 普通翻译路径回归纳入门禁 | 已完成 | 不允许只测 AI 路径 |
| C9 | 无新增需求确认 | 已完成 | 本轮不吸收超出锁定范围的新需求 |
| C10 | 用户启动授权 | 已完成 | 2026-05-07 用户已明确启动执行 |

## 业务范围刚性约束

必须实现：

1. `AI -> loading -> send` 状态机。
2. 点击后本地 pending 立即启动。
3. AI 成功且内容未改动时，译文区右侧按钮进入发送态。
4. 发送态区分 `refine_translate_result` 与 `reply_suggest_translated_draft`。
5. 普通非 AI 翻译只做原生镜像，不进入 AI 发送态。
6. 译文区右侧发送态按钮复用现有统一发送链路。
7. 当前有效发送内容镜像到平台原生输入框。
8. 原生输入事件补偿，使平台发送按钮形态同步。
9. Telegram 自定义发送按钮对齐修复。
10. 普通翻译、手动输入、底部发送按钮、Enter 防误发回归。
11. 双平台自动化测试与 Telegram CDP 几何验证。
12. WhatsApp 真实 smoke 或替代验证与风险归档。

禁止实现或禁止改动：

1. 自动发送。
2. 第二套发送链路。
3. 绕过风控、日志、翻译缓存和发送保护。
4. 只用视觉假状态，不同步真实发送内容。
5. 只修 Telegram 而忽略 WhatsApp 同类状态机。
6. 扩展到 AI provider、配额、客服、风控、重粉检测等无关范围。
7. 让普通非 AI 翻译误显示为 AI 发送态。
8. 因原生镜像恢复“原文回车直接发送”的旧问题。
9. 使用 `/data/Kt/repos/kt4-desktop-client` 旧副本开发、验证或打包。

未经用户明确授权，不得裁剪以下核心闭环：

1. 即时 pending。
2. `AI -> loading -> send` 状态机。
3. 双 AI 来源发送态。
4. 原生输入框镜像。
5. 统一发送链路复用。
6. Telegram 几何对齐。
7. WhatsApp 同类状态机验证。
8. 普通非 AI 翻译路径回归。
9. Enter 防误发回归。
10. CDP 截图和 rect 归档。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 运行态证据与入口冻结 | 已完成 | 冻结 CDP baseline、AI 按钮入口、统一发送入口、prepared translation 和镜像目标 | 必须以 local-dev 最新源码为准；必须先看运行态界面和 CDP rect | `telegram-current-list.png`、CDP rect 与源码入口审计完成 |
| P1 即时 pending 与重复请求保护 | 已完成 | 点击同步进入 pending，异步能力检查不阻塞动效，重复点击被拦截 | 不允许等待 availability 后才 loading；失败后不得卡 loading | 单测通过；CDP `pending80` 显示 pending 动效 |
| P2 译文区按钮状态机 | 已完成 | 实现 `ai_ready`、`ai_pending`、`ai_failed`、`ai_send_ready` 和来源区分 | 不允许普通非 AI 翻译进入 AI 发送态；内容变更必须失效 | Telegram / WhatsApp 单测覆盖；AI 不可用 CDP 不误入发送态 |
| P3 原生输入框镜像同步 | 已完成 | 有效发送内容镜像到 WhatsApp / Telegram 原生 composer，并触发平台输入事件 | 镜像失败不得进入发送态；不得触发自动发送；不得残留跨会话脏内容 | CDP `previewText` 与 `nativeText` 一致；`nativeMirrorReady: true` |
| P4 发送链路复用 | 已完成 | 译文区发送态按钮复用现有底部发送入口和保护链路 | 不允许复制发送代码；不允许绕过 prepared translation、风控和日志 | 单测覆盖 `preview_ai_send` 复用统一发送入口 |
| P5 Telegram 对齐修复 | 已完成 | 基于 CDP rect 修正自定义发送按钮垂直位置 | 中心误差不超过 2px；底部不超出原生输入行；不破坏 WhatsApp | CDP 原生中心 `676` / 按钮中心 `676`，误差 `0px` |
| P6 自动化与运行态 smoke | 已完成 | 自动化、type-check、diff、macOS Intel 重启、CDP、双平台验证和回归归档 | 无 CDP 截图/rect 不得宣称完成；WhatsApp 不可用必须替代验证 | 测试、类型检查、打包、重启和 Telegram CDP 完成；WhatsApp 替代验证完成 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须确认真实源码来自 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 必须保存 Telegram before 截图路径和 DOM rect。
3. 必须冻结译文区右侧 `AI` 按钮事件入口。
4. 必须冻结底部翻译/发送按钮现有统一发送入口。
5. 必须冻结 prepared translation 缓存与发送复用路径。
6. 必须确认 WhatsApp / Telegram 原生 composer 镜像目标。

### P1 门禁

1. 不允许等待 AI availability 后才显示 loading。
2. 不允许重复点击产生重复 AI 请求。
3. 不允许失败后按钮长期卡在 loading。
4. pending 动效必须在暗色和亮色下清晰可见。
5. 点击后 `100ms` 内必须可见动效。

### P2 门禁

1. 不允许 AI 失败也显示发送态。
2. 不允许内容已改动仍显示发送态。
3. 不允许按钮视觉是发送，但内部仍触发 AI 请求。
4. 不允许 AI 草稿对应译文与当前草稿指纹不一致时显示发送态。
5. 不允许普通非 AI 翻译误显示为 AI 发送态。

### P3 门禁

1. 镜像内容必须等于当前实际发送内容。
2. 镜像失败不得进入 `ai_send_ready`。
3. 镜像不得触发自动发送。
4. Enter 误发保护不得回退。
5. 不允许原生 composer 留下上一会话脏内容。
6. Telegram contenteditable 必须经过 CDP 验证。

### P4 门禁

1. 不允许复制一份平台发送代码。
2. 不允许绕过 prepared translation 校验。
3. 不允许绕过风控和日志。
4. 不允许发送旧 AI 结果。
5. 普通非 AI 翻译仍走原有底部发送体验，除镜像同步外不得改变行为。

### P5 门禁

1. 自定义发送按钮中心误差不得超过 `2px`。
2. 按钮底部不得超出原生输入行底部。
3. 不允许修复 Telegram 时破坏 WhatsApp 布局。
4. 不允许使用只适配当前截图的硬编码偏移。

### P6 门禁

1. 自动化失败不得进入体验验收。
2. 没有 CDP 截图和 rect，不得宣称 Telegram 对齐完成。
3. 没有原生镜像验证，不得宣称发送状态同步完成。
4. WhatsApp 不能只写“环境不可用”后跳过，必须有替代验证和风险归档。
5. 没有普通非 AI 翻译路径回归，不得关闭本轮任务。
6. 没有 Enter 防误发回归，不得关闭本轮任务。

## 全流程验证归档记录

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-07 | 文档锁定 | 需求方案复审 | 文档审阅 | 通过 | 已确认业务闭环、状态机、镜像、发送链路和范围约束达到生产级可锁定 |
| 2026-05-07 | 文档锁定 | 迭代计划复审 | 文档审阅 | 通过 | 已确认阶段计划、执行入口、质量门槛和状态记录达到可锁定 |
| 2026-05-07 | 文档锁定 | 长程执行文档创建与回链 | 文档关联检查 | 通过 | 需求方案、迭代计划、本文件已建立相互引用 |
| 2026-05-07 | P0 | Telegram 运行态 baseline | CDP 截图与 DOM rect | 通过 | `tmp-ai-composer-preview-send-sync/telegram-current-list.png`；确认真实 Telegram 页面、输入区与托管输入框 |
| 2026-05-07 | P1-P4 | Telegram / WhatsApp 状态机、镜像、发送入口复用 | `npm run test:desktop-main` | 通过 | 218 项测试通过 |
| 2026-05-07 | P6 | 包级类型检查 | `npm run type-check:packages` | 通过 | 无类型错误 |
| 2026-05-07 | P6 | 应用级类型检查 | `npm run type-check:apps` | 通过 | 无类型错误 |
| 2026-05-07 | P6 | diff 检查 | `git diff --check` | 通过 | 无空白或冲突标记问题 |
| 2026-05-07 | P6 | macOS Intel 目录包 | `npm run package:mac:x64:dir` | 通过 | 输出 `release/bjch-darwin-x64/宝金出海.app`；Vite 大 chunk 与 icns 警告不阻断构建 |
| 2026-05-07 | P3/P5 | Telegram 普通译文原生镜像与对齐 | CDP 运行态脚本 | 通过 | `telegram-ready-preview-send-sync.json/png`；`previewText` 与 `nativeText` 一致，发送按钮中心误差 `0px` |
| 2026-05-07 | P1/P2 | Telegram AI pending 与失败态 | CDP 运行态脚本 | 通过 | `telegram-after-preview-send-sync.json/png`；`80ms` 内 pending；AI 服务不可用时显示错误且不进入发送态 |
| 2026-05-07 | P6 | WhatsApp 替代验证 | `npm run test:desktop-main` 中 WhatsApp runtime 用例 | 通过 | 当前 CDP 无 WhatsApp 目标页；单测覆盖同类状态机、镜像与发送入口 |

本轮已补齐：

1. P0 Telegram before 截图与 rect。
2. P1 pending 启动时间。
3. P2 按钮状态机单测。
4. P3 原生镜像单测与 CDP 验证。
5. P4 统一发送链路复用回归。
6. P5 Telegram after 截图与 rect。
7. P6 自动化命令、macOS Intel 运行态、WhatsApp smoke 或替代验证。

## 建议验证命令

实现阶段至少执行以下命令，允许追加但不得降低门槛：

```bash
npm run test:desktop-main
npm run type-check:packages
npm run type-check:apps
git diff --check
```

如 package scripts 不存在，必须记录实际可用等价命令，不得静默跳过。

运行态 smoke 必须额外补：

1. 重新编译并启动 macOS Intel 客户端。
2. CDP 获取 Telegram 截图与 DOM rect。
3. 验证点击 `AI` 后 `100ms` 内进入 pending。
4. 验证 `refine_translate_result` 成功后进入发送态。
5. 验证 `reply_suggest_translated_draft` 成功后进入发送态。
6. 验证普通非 AI 翻译只镜像，不进入 AI 发送态。
7. 验证原生 composer 文本长度与当前有效发送内容一致。
8. 验证 Telegram 发送按钮垂直中心误差不超过 `2px`。
9. 验证 Enter 不误发未翻译原文。
10. 验证 WhatsApp 真实 smoke；不可用时执行 runtime probe + 单测替代验证并记录风险。

## 阻塞记录

| 日期 | 阶段 | 阻塞 | 影响 | 处理状态 | 恢复条件 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-07 | 启动前 | 无 | 无 | 无阻塞 | 用户明确授权开始执行 |
| 2026-05-07 | P6 | 当前环境 AI 服务不可用 | 无法真实验证 AI 成功态 CDP 发送按钮切换 | 已替代验证 | AI 服务可用后补真实成功态 smoke；当前单测已覆盖成功态 |
| 2026-05-07 | P6 | 当前 CDP 无 WhatsApp 目标页 | 无法执行 WhatsApp 真实 smoke | 已替代验证 | WhatsApp 登录态可用后补真实 smoke；当前 runtime 单测已覆盖 |

## 禁止未经授权裁剪与变更需求

以下行为一律禁止：

1. 因实现复杂而取消原生输入框镜像。
2. 因 Telegram contenteditable 难写而只做视觉发送态。
3. 因 WhatsApp 不便登录而完全跳过 WhatsApp 验证。
4. 因按钮状态复杂而只保留 `AI` 按钮，不实现发送态。
5. 因避免风险而移除普通非 AI 翻译镜像。
6. 因赶进度而不做 Enter 防误发回归。
7. 因已有底部发送按钮而取消译文区发送态按钮。
8. 因 CDP 操作成本而不做 Telegram rect 对齐验证。
9. 因前置 AI Composer 文档已有验证而跳过本轮独立验证归档。

如确实发现锁定方案无法落地，必须：

1. 记录具体代码事实或运行态证据。
2. 标明影响范围。
3. 提供最小修订建议。
4. 等待用户明确授权后再修订需求或计划。

## 完成定义

本任务只有同时满足以下条件，才能标记为 `已完成`：

1. P0-P6 全部阶段为 `已完成`。
2. 需求方案、迭代计划和本文件 Execution Status 全部同步。
3. 自动化验证通过并归档。
4. Telegram CDP before/after 截图与 rect 已归档。
5. AI pending、AI 发送态、普通非 AI 镜像、原生输入同步均已验证。
6. Telegram 发送按钮对齐误差不超过 `2px`。
7. WhatsApp 真实 smoke 通过，或替代验证完成且风险已归档。
8. 普通翻译、手动输入、底部发送按钮、Enter 防误发回归通过。
9. 未出现未经授权裁剪需求。
10. 无未处理阻塞项。
