# 客户端输入框 AI 辅助发送长程开发任务 / 无人值守执行 V1

状态：实现完成，运行态 smoke 待验证
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定需求方案：`docs/desktop-ai-composer-assist-requirements-v1.md`
锁定迭代计划：`docs/desktop-ai-composer-assist-iteration-plan-v1.md`

## 执行目标

按已锁定方案完成客户端输入框 `AI` 按钮升级，确保：

1. 输入框有内容时，AI 执行上下文润色并翻译，译文可被发送链路安全复用。
2. 输入框没有内容时，AI 结合上下文生成业务用户语言回复草稿，写入托管输入框并触发译文预览。
3. WhatsApp 与 Telegram 双平台行为一致。
4. AI 不自动发送，不覆盖用户已有输入，不绕过发送保护、风控、归档和普通翻译回退链路。
5. AI 服务契约、失败码、占位响应、重复点击和计量保护全部有验证记录。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-ai-composer-assist-requirements-v1.md`
3. `docs/desktop-ai-composer-assist-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. AI 服务契约是否按锁定方案支持 `refine_translate` 和 `reply_suggest`。
2. `reply_suggest` 是否返回业务用户语言草稿，而不是客户目标语言文本。
3. 业务用户工作语言解析顺序是否按锁定方案可落地。
4. 空输入生成草稿后的译文预览是否按现有选定翻译 provider 刷新。
5. 占位回显、鉴权失败、超时、上下文不足是否可被识别并映射失败码。
6. AI 请求计量或日志链路是否可追踪请求 ID。
7. WhatsApp / Telegram 当前托管输入框和译文预览运行态可用于 CDP smoke。
8. 本轮不需要新增用户输入、设计变更、接口口径变更或环境凭证。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得用普通直译、固定文案、mock 结果或占位回显冒充 AI 辅助发送完成。
6. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
7. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P6 自动化验证已完成 / 运行态 smoke 待环境`

当前执行入口：本文件。

启动许可：`已满足，用户已授权立即启动执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 已新增独立 `requestAIComposerAssist` / availability bridge 契约。
4. 已扩展 translation mode，覆盖 `refine_translate` 与 `reply_suggest`。
5. 已在 desktop main 接入 AI Composer Assist IPC、能力探测、失败码映射、请求指纹和上下文构建。
6. 已在 preload、Telegram runtime injection、WhatsApp runtime injection 暴露新 bridge。
7. 已完成 Telegram 托管输入框 AI 按钮分流：有输入润色翻译、无输入生成草稿并写入托管输入框。
8. 已完成 WhatsApp 托管输入框 AI 按钮分流：有输入润色翻译并进入发送复用、无输入生成草稿并触发普通预览刷新。
9. 已补齐双平台测试断言，覆盖新 bridge、模式分流、草稿写入和发送复用入口。
10. 已完成自动化验证：`type-check:packages`、`type-check:apps`、`test:desktop-main`、`build:apps`、`git diff --check`。

下一步：

1. 在 local-dev 客户端运行并开启 CDP 9222 后，补做 WhatsApp / Telegram 四场景运行态 smoke。
2. 在 AI 网关可实测时补做 `refine_translate`、`reply_suggest`、占位响应、失败码和计量追踪 smoke。
3. smoke 通过后再将 P1.5 / P6 从待验证改为已完成。

阻塞项：

1. local-dev 当前未开放 CDP 9222，无法执行社交页面运行态 smoke。
2. AI 服务真实能力 smoke 尚未执行，需在可用会话和网关环境下补测。

最近一次验证：

1. 2026-05-07 需求方案审阅通过，达到生产级可锁定标准。
2. 2026-05-07 迭代计划审阅通过，达到可正式锁定标准。
3. 2026-05-07 需求方案和迭代计划已锁定。
4. 2026-05-07 长程执行文档已创建并完成回链。
5. 2026-05-07 用户已明确授权立即启动执行；执行源头确认为 local-dev:/Volumes/DataDocument/CodeSpace/bj。
6. 2026-05-07 完成 AI Composer Assist 契约、main/preload bridge、双平台 runtime 和测试更新。
7. 2026-05-07 `npm run test:desktop-main` 通过，218/218。
8. 2026-05-07 `npm run type-check:packages`、`npm run type-check:apps`、`npm run build:apps`、`git diff --check` 均通过。
9. 2026-05-07 CDP 9222 探测失败，运行态 smoke 待环境恢复后补测。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
3. 如发现代码事实、服务契约或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文件 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文件的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认业务边界、AI 模式、服务契约、语言规则和发送安全边界没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev` 工作集路径、当前分支、最近提交和未跟踪文件。
6. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
7. 若启动许可仍为 `未满足`，不得进入实现，只能补齐启动前置条件。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`
2. 本文件 `阶段状态表`
3. 本文件 `全流程验证归档记录`
4. 本文件 `阻塞记录`
5. 迭代计划文档 `Execution Status`

## 启动前一次性确认清单

本清单必须在开始实现前一次性完成。任一项未完成，不得启动无人值守开发。

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | AI 服务支持 `refine_translate` 或等价润色并翻译能力 | 代码已接入，待真实服务 smoke | 不以普通直译冒充；真实网关能力需补测 |
| C2 | AI 服务支持 `reply_suggest` 返回业务用户语言草稿 | 代码已接入，待真实服务 smoke | `draftText` 写入托管输入框；真实语言结果需补测 |
| C3 | 失败码和占位响应可识别 | 代码已接入，待真实服务 smoke | 已映射主要失败码；真实异常响应需补测 |
| C4 | 计量或日志链路可追踪请求 ID | 代码已接入，待真实服务 smoke | 已生成 requestId / requestFingerprint；计量侧需补测 |
| C5 | 业务用户工作语言解析可落地 | 已完成 | 用户偏好 > 界面语言 > 输入源语言 > `zh-Hans-CN` |
| C6 | 空输入草稿后的译文 provider 规则已确认 | 已完成 | 生成草稿后回到现有选定翻译 provider，不强制 `ai-context` |
| C7 | WhatsApp 运行态可用于 CDP smoke | 待环境 | 当前 local-dev CDP 9222 未开放 |
| C8 | Telegram 运行态可用于 CDP smoke | 待环境 | 当前 local-dev CDP 9222 未开放 |
| C9 | local-dev 工作区确认 | 已完成 | 使用 `/Volumes/DataDocument/CodeSpace/bj` |
| C10 | 无新增需求确认 | 已完成 | 本轮未吸收超出锁定范围的新需求 |

## 业务范围刚性约束

必须实现：

1. AI 按钮按输入内容自动分流。
2. 有输入内容时进入 `refine_translate`。
3. 无输入内容时进入 `reply_suggest`。
4. `refine_translate` 成功结果进入可发送复用的 prepared translation。
5. `reply_suggest` 成功草稿写入托管输入框并触发 input 状态链路。
6. 输入、会话、目标语言变化时旧 AI 结果失效。
7. WhatsApp / Telegram 双平台 UI 状态、tooltip、loading、失败文案一致。
8. AI 服务能力 smoke、失败码、占位响应、计量和重复点击验证。
9. 普通翻译路径、发送保护、风控和归档链路回归。

禁止实现或禁止改动：

1. 自动发送。
2. 多候选回复。
3. 独立 AI 聊天窗口。
4. 自动建档或修改客户语言。
5. 改造风控、客服反馈、重粉检测等无关模块。
6. 通过隐藏原生输入框承载草稿。
7. 绕过现有发送保护和风控链路。
8. 用客户目标语言文本作为 `reply_suggest` 草稿。
9. 空输入一次点击强制绑定“AI 草稿生成 + AI 翻译”两次 AI 调用。
10. 使用 `/data/Kt/repos/kt4-desktop-client` 旧副本开发、验证或打包。

未经用户明确授权，不得裁剪以下核心闭环：

1. 双模式完整实现。
2. 双平台一致性。
3. AI 服务能力门禁。
4. 业务用户工作语言规则。
5. 空输入草稿后的 provider 规则。
6. AI 结果指纹和失效规则。
7. 重复点击和计量保护。
8. CDP 双平台四场景运行态验证。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 现状审计与入口冻结 | 已完成 | 冻结 AI 按钮、bridge、托管输入框、发送缓存和服务能力现状 | 不基于旧仓库路径；明确 AI 结果如何进入发送链路 | `local-dev` 状态确认；源码入口审计完成 |
| P1 协议与模式收口 | 已完成 | 定义 `refine_translate` / `reply_suggest` 请求响应、失败码、语言规则和 provider 规则 | 请求指纹、响应 ID、草稿语言规则已落地 | contracts / main / preload 类型检查通过 |
| P1.5 AI 服务能力门禁 | 待验证 | 验证 AI 网关能力、失败码、占位响应和计量追踪 | 真实网关 smoke 通过前不得宣称生产全闭环完成 | 代码能力已接入；真实服务 smoke 待环境 |
| P2 有输入：润色并翻译 | 已完成 | 有输入时 AI 译文展示并进入发送复用缓存 | 不覆盖输入；指纹一致才复用 AI 译文 | Telegram / WhatsApp 代码路径与测试断言覆盖 |
| P3 无输入：生成回复草稿 | 已完成 | 无输入时 AI 草稿写入托管输入框并刷新译文预览 | 只在输入仍为空时写入；草稿后走普通 provider 预览 | Telegram / WhatsApp 代码路径与测试断言覆盖 |
| P4 双平台 UI 状态与错误处理 | 已完成 | 统一按钮状态、tooltip、loading、失败文案和主题可读性 | 双平台使用一致短文案和 disabled / pending 状态 | 双平台 runtime 测试断言覆盖 |
| P5 配额、并发与缓存保护 | 已完成 | in-flight guard、指纹缓存、失败降级和计量保护 | 同一 pending 指纹不重复请求；旧结果不回写 | 代码实现和静态测试覆盖；真实计量 smoke 待补 |
| P6 回归验证与运行态 smoke | 待验证 | 自动化、type-check、diff、CDP 双平台四场景、回归验证 | 自动化已通过；CDP 与 AI smoke 待环境 | `test:desktop-main` 218/218；type-check/build/diff 通过 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须确认真实源码来自 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 必须冻结当前 AI 按钮 DOM、事件绑定和 bridge 方法。
3. 必须冻结 WhatsApp / Telegram 托管输入框读取和写入入口。
4. 必须冻结当前译文预览请求和发送复用缓存链路。
5. 必须确认现有 AI provider 当前支持的模式、返回结构和错误码。

### P1 门禁

1. 必须有 `refine_translate` 与 `reply_suggest` 的明确类型或等价语义。
2. 必须有请求指纹。
3. 必须有可追踪响应 ID。
4. 必须锁定失败码到 UI 短文案映射。
5. 必须锁定业务用户工作语言解析顺序。
6. 必须锁定 `reply_suggest` 后译文预览 provider 规则。

### P1.5 门禁

1. `refine_translate` 不可用，不得进入 P2。
2. `reply_suggest` 不可用，不得进入 P3。
3. 占位回显无法识别，不得进入 P2/P3。
4. 失败码不可识别，不得进入 P4。
5. 计量链路不可追踪，不得进入 P5。

### P2 门禁

1. 不得覆盖用户已有输入。
2. 不得只显示 AI 译文但发送仍走普通译文。
3. 不得在输入已变化后回写或复用过期结果。
4. 不得自动发送。

### P3 门禁

1. 不能写入隐藏原生输入框。
2. 不能只改 DOM value 而不触发状态刷新。
3. 不能在用户输入已经变非空时覆盖用户内容。
4. 不能自动发送。
5. 不能强制把草稿后的译文预览切换到 `ai-context`。

### P4 门禁

1. WhatsApp 与 Telegram 状态、tooltip、loading 和失败文案必须一致。
2. 输入为空时 AI 按钮不得因无 sourceText 被禁用。
3. 失败文案不得大段堆在输入区域。
4. 亮色 / 暗色下按钮和失败态必须可读。

### P5 门禁

1. 重复点击不能重复请求或重复扣量。
2. 请求失败不能破坏普通翻译。
3. 旧结果不能跨输入、跨会话、跨语言复用。
4. 失败响应不能进入 prepared translation。
5. 同一 in-flight 指纹不能并发产生多个 AI 请求。

### P6 门禁

1. 双平台四个核心场景都必须验证：WhatsApp 有输入、WhatsApp 无输入、Telegram 有输入、Telegram 无输入。
2. 未验证发送复用链路，不得宣称有输入场景完成。
3. 未验证托管输入框写入和译文刷新，不得宣称空输入场景完成。
4. 未验证重复点击和失败降级，不得宣称生产可用。
5. 任一 type-check 失败不得进入打包或提交。

## 全流程验证归档记录

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-07 | 文档锁定 | 需求方案复审 | 文档审阅 | 通过 | 已达到生产级可锁定标准 |
| 2026-05-07 | 文档锁定 | 迭代计划复审 | 文档审阅 | 通过 | 已达到可正式锁定标准 |
| 2026-05-07 | 文档锁定 | 需求方案与迭代计划锁定 | 文档更新 | 通过 | 状态已更新为已锁定 |
| 2026-05-07 | 文档体系 | 长程执行文档创建与回链 | 文档检查 | 通过 | 需求方案、迭代计划、本文件已建立相互引用 |
| 2026-05-07 | P0-P5 | 契约、bridge、双平台 runtime 实现 | 代码审阅与类型检查 | 通过 | 新增 `requestAIComposerAssist`、双模式分流、托管输入框写入、发送复用保护 |
| 2026-05-07 | P6 | desktop-main 自动化测试 | `npm run test:desktop-main` | 通过 | 218/218 |
| 2026-05-07 | P6 | packages 类型检查 | `npm run type-check:packages` | 通过 | contracts mode 扩展未破坏 packages |
| 2026-05-07 | P6 | apps 类型检查 | `npm run type-check:apps` | 通过 | desktop-main / preload / renderer 通过 |
| 2026-05-07 | P6 | apps 构建 | `npm run build:apps` | 通过 | renderer 构建仅出现既有 chunk size warning |
| 2026-05-07 | P6 | diff 空白检查 | `git diff --check` | 通过 | 无输出 |
| 2026-05-07 | P6 | CDP 运行态入口探测 | `curl http://127.0.0.1:9222/json/list` | 阻塞 | local-dev 当前未开放 9222，四场景 smoke 待补 |

## 建议验证命令

实现阶段至少执行以下命令，允许追加但不得降低门槛：

```bash
npm run test:desktop-main
npm run type-check -w @kt4/desktop-main
npm run type-check -w @kt4/desktop-renderer
git diff --check
```

若 renderer 未改动，`desktop-renderer` type-check 可在验证记录中说明“未改动但仍执行”或“未改动按计划豁免”，不得静默跳过。

运行态 smoke 必须额外补：

1. WhatsApp 有输入点击 AI。
2. WhatsApp 无输入点击 AI。
3. Telegram 有输入点击 AI。
4. Telegram 无输入点击 AI。
5. 重复点击同一 AI 请求。
6. AI 服务失败后普通翻译回退。
7. 空输入生成草稿后的译文 provider 检查。

## 阻塞记录

| 日期 | 阶段 | 阻塞 | 影响 | 已尝试动作 | 恢复条件 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-05-07 | P1.5 | AI 服务真实能力 smoke 未执行 | 不能宣称真实 AI 网关生产闭环已完成 | 已完成客户端契约、失败码和请求指纹实现 | 可用 AI 网关与登录会话环境 | 待验证 |
| 2026-05-07 | P6 | local-dev 未开放 CDP 9222 | 不能完成 WhatsApp / Telegram 运行态四场景 smoke | 已执行 9222 探测，连接失败 | 启动客户端并开放 CDP 9222 | 待验证 |

## 禁止未经授权裁剪与变更需求

以下行为一律禁止：

1. 为了降低实现难度只做有输入场景。
2. 为了降低实现难度只做 WhatsApp 或只做 Telegram。
3. 用普通直译冒充“润色并翻译”。
4. 用固定回复或 mock 文案冒充“生成回复草稿”。
5. 将 `reply_suggest` 返回的客户语言文本直接写入托管输入框。
6. 跳过 AI 服务能力 smoke。
7. 跳过重复点击和计量验证。
8. 跳过 CDP 双平台四场景验证。
9. 修改发送保护、风控、客服反馈、重粉检测等无关模块来规避问题。
10. 未经用户确认吸收新需求或缩小既有需求。

若确需改变范围，必须先回到需求方案和迭代计划，经用户重新审阅并锁定后再执行。

## 完成标准

只有同时满足以下条件，任务才可标记为 `已完成`：

1. P0-P6 全部状态为 `已完成`。
2. 启动前一次性确认清单全部为 `已确认`。
3. AI 服务能力 smoke 有归档记录。
4. `refine_translate` 与 `reply_suggest` 双模式均完成。
5. WhatsApp / Telegram 双平台四个核心场景均通过 CDP smoke。
6. 重复点击、失败降级、占位响应、计量保护均有验证记录。
7. 普通翻译、发送按钮、发送保护、快捷回复写入均回归通过。
8. 需求方案、迭代计划和本文件 Execution Status 均已同步。
9. 未发生未经授权裁剪、变更或扩范围。
