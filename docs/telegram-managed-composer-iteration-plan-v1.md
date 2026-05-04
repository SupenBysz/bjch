# Telegram 托管输入框迭代计划 V1

## 文档状态

- 状态：已锁定
- 创建日期：2026-05-04
- 修订日期：2026-05-04
- 锁定日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 适用范围：Telegram 普通聊天文本输入、托管发送按钮、译文投递、发送保护、诊断与验证
- 方案文档：`docs/telegram-managed-composer-solution-v1.md`
- 长程任务文档：`docs/telegram-managed-composer-unattended-task-v1.md`
- 执行状态入口：本文档的「执行状态入口」章节；长程执行以长程任务文档的「执行状态」章节为准
- 当前结论：已通过复审并锁定，可作为长程无人值守任务和后续实现依据

## 复审修订结论

上一轮复审指出：方案文档已能作为需求锁定依据，但缺少可执行的迭代计划，导致无法判断“迭代计划”是否可锁定。本次修订新增本文件，用于补齐：

1. 需求到阶段任务的映射。
2. 可接力执行的阶段拆分。
3. 每阶段质量门槛。
4. 执行状态入口。
5. 后续长程无人值守任务的引用位置。

本文件只规划 Telegram 托管输入框迭代，不改实现代码。

## 需求一致性基线

本迭代必须完全遵循 `docs/telegram-managed-composer-solution-v1.md` 的锁定结论：

1. KT4 托管输入框是 Telegram 普通文本消息的唯一原文输入入口。
2. Telegram 原生 composer 默认不承载用户原文。
3. Telegram 原生 composer 仅在译文 ready 且 replay guard 建立后短暂承载本次授权译文。
4. Enter 与 KT4 托管发送按钮必须走同一套 prepare、译文写入、校验、native replay、echo reconciliation、清理链路。
5. 任何异常默认阻断原生发送并保留托管草稿。
6. 保留当前已验证的 `outgoing.prepare`、archive、echo reconciliation 与 clientMessageId promotion。
7. 托管输入框、译文背景、语言胶囊、AI/翻译按钮、托管发送按钮必须跟随主窗口亮色/暗色状态。

## 范围边界

### 本次纳入

1. Telegram 普通聊天文本输入托管。
2. KT4 托管发送按钮。
3. Enter、Shift+Enter、粘贴、IME、连续触发。
4. 原生 composer transport-only。
5. 原生 Enter / beforeinput / send button click 保险层阻断。
6. 会话级草稿隔离。
7. 主题跟随主窗口。
8. 诊断、自动化测试、真实 Telegram/CDP 验证。

### 本次不纳入

1. 附件 caption 输入框。
2. 编辑已发送消息。
3. reply 特殊引用行为改造。
4. 群 @ 成员复杂补全。
5. emoji、sticker、bot command 面板内部输入。
6. 文件拖拽、语音消息、富文本增强。
7. 修改 Telegram 账号内主题设置。
8. WhatsApp 已完成链路重构。
9. 翻译模型、配额、客户档案、成员管理等非输入发送链路。

不纳入范围只能保持现有保护，不得借本迭代扩范围修复。

## 不可裁剪需求

1. 不得把 Telegram 原生 composer 重新作为原文主输入源。
2. 不得只实现视觉输入框而绕开 `outgoing.prepare`。
3. 不得绕开 archive 和 echo reconciliation。
4. 不得让 Enter 与按钮使用不同发送规则。
5. 不得在译文未 ready、翻译失败、状态不明、写入失败、send button 不可信时放行原生发送。
6. 不得让 placeholder、clone、message wrapper 文本进入 sourceText。
7. 不得覆盖 Telegram 左右原生按钮、快捷工具区或消息列表。
8. 不得用 `display: none` 删除 Telegram 原生 composer DOM。
9. 不得未经授权扩到 caption、edit、reply 复杂场景。
10. 不得为了主题跟随修改 Telegram 账号设置或全局系统主题。

## 目标文件清单

P0 必须先确认真实入口，以下为候选写入范围，最终以 P0 记录为准：

1. `apps/desktop-main/src/telegram-runtime-injection.ts`
2. `apps/desktop-main/src/local-plugin-artifacts.ts`
3. `apps/desktop-main/test/telegram-runtime-injection.test.js`
4. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
5. `docs/telegram-managed-composer-iteration-plan-v1.md`
6. `docs/telegram-managed-composer-unattended-task-v1.md`

禁止在未确认入口前改旧 fixture、过期插件脚本或非真实运行时代码。

## 阶段计划

### P0：现状证据与入口冻结

目标：冻结 Telegram 当前输入、预览、发送、native replay、echo reconciliation 的真实代码入口。

任务：

1. 确认 Telegram runtime 注入真实入口。
2. 确认当前 composer 查找、sourceText 读取、译文写入、send button 查找、replay guard、echo reconciliation 入口。
3. 确认现有测试覆盖和缺口。
4. 用 CDP 记录当前 Telegram composer、send button、预览区域、主题状态和 debug snapshot。
5. 更新本文档执行状态入口。

验收：

1. 文档记录真实入口文件和函数。
2. 明确不把 fixture 当真实运行时代码。
3. 明确必须保留的 outgoing prepare / archive / echo reconciliation 能力。
4. 留下可接力的 CDP 证据摘要。

### P1：托管输入层与主题基座

目标：挂载 Telegram KT4 托管输入行，并建立亮色/暗色样式基座。

任务：

1. 在 Telegram composer 区域挂载 KT4 托管输入行。
2. 保留 Telegram 原生 composer DOM。
3. 用户输入、粘贴、Shift+Enter、IME 只进入 KT4 托管输入框。
4. 动态测量 Telegram 输入区域和左右按钮槽。
5. 接入主窗口主题 class / CSS variable。
6. 添加挂载失败保护模式。

验收：

1. 用户可见并使用 KT4 托管输入框。
2. 原文不进入 Telegram 原生 composer。
3. 托管输入框不覆盖左右按钮和快捷工具区。
4. 亮色/暗色下输入框、译文背景、胶囊、按钮视觉一致。
5. 挂载失败时阻断原生发送并记录诊断。

### P2：托管发送按钮与状态机

目标：补齐鼠标发送入口，并让 Enter 与点击按钮使用同一个状态机。

任务：

1. 新增 KT4 托管发送按钮。
2. 实现 `empty` / `typing` / `preparing` / `ready` / `sending` / `failed` / `sent`。
3. Enter 和托管发送按钮统一调用同一个发送函数。
4. 连续 Enter、连续点击、重复注入只允许一次有效 prepare / replay。
5. 失败时保留草稿并允许重试。

验收：

1. 输入为空时不发送。
2. 输入非空时 KT4 托管发送按钮可见。
3. Enter 与按钮行为一致。
4. 连续触发不重复发送。
5. 状态不明时默认阻断。

### P3：native composer transport handoff

目标：让 Telegram 原生 composer 只作为已授权译文投递通道。

任务：

1. prepare 成功后读取 host-approved `sendText`。
2. 将 `sendText` 短暂写入 Telegram 原生 composer。
3. 触发 Telegram 所需 input/change/composition 事件。
4. 校验 native composer 内容等于本次授权译文。
5. 设置一次性 replay guard。
6. 等待 native send button 可用后触发 native replay。
7. replay 后或异常后清理 native composer。

验收：

1. 平台实际发送内容是译文，不是原文。
2. native composer 写入前后都有校验。
3. native send button 不可用时不发送原文。
4. replay guard 不命中时所有原生发送路径被阻断。

### P4：保险层与异常保护

目标：补齐原生路径兜底，防止漏拦截导致原文直发。

任务：

1. capture keydown 阻断未授权 Enter。
2. beforeinput `insertParagraph` / `insertLineBreak` 阻断直接编辑器发送路径。
3. 原生 send button click 阻断未授权鼠标路径。
4. native composer mutation 检测未授权文本并清理。
5. 重复注入时共享 guard、lock 和 debug 对象。

验收：

1. 原生 Enter 无 guard 不发送。
2. 原生 send button click 无 guard 不发送。
3. 未授权文本进入 native composer 会被清理。
4. 重复注入不会重复发送。

### P5：草稿隔离与 echo reconciliation 回归

目标：确保托管输入不破坏当前 Telegram archive 和 sent echo 闭环。

任务：

1. 按 conversationId 保存和恢复托管草稿。
2. 发送成功后继续执行 echo reconciliation。
3. 保留 sourceText、sendText、deliveredText、clientMessageId、messageId。
4. 会话切换、返回、DOM 替换后恢复正确状态。

验收：

1. 草稿不串会话。
2. 发送成功后 archive 字段完整。
3. clientMessageId 可提升到真实 Telegram messageId。
4. Saved Messages 成功发送路径保持可用。

### P6：诊断、自动化测试与真实 CDP 验证

目标：让后续接力者可以用诊断和测试确认状态，而不是靠猜测。

任务：

1. 新增或扩展 `window.__kt4TelegramManagedComposerDebug`。
2. 扩展 `window.__kt4ForceOutgoingSendProbe()` 返回托管输入状态。
3. 自动化测试覆盖主链路、失败阻断、重复触发、DOM 替换、主题状态。
4. CDP 验证至少覆盖一个成功发送和一个失败阻断。
5. 记录验证命令、结果和残余风险。

验收：

1. Debug snapshot 包含挂载、草稿、native composer、sourceText 来源、prepare、guard、replay、blocked、echo、theme 字段。
2. 自动化测试通过。
3. CDP 验证读取 debug snapshot，不只看截图。
4. 验证记录写入长程任务或本文档执行状态。

### P7：回归与发布前门禁

目标：确认 Telegram 改造没有破坏 WhatsApp 已完成闭环，也没有越界改业务逻辑。

任务：

1. 回归 WhatsApp 托管输入框和托管发送按钮。
2. 回归 Telegram 当前消息观察、默认译文展示、客户档案相关既有能力。
3. 确认没有修改翻译模型、配额、客户档案、成员管理等非目标范围。
4. 用户明确要求打包时再执行打包。

验收：

1. WhatsApp 原文防误发闭环保持通过。
2. Telegram 新旧关键链路均有验证记录。
3. 未出现未经授权的范围扩张。
4. 未完成 P0-P6 不进入打包。

## 执行状态入口

后续执行者必须优先阅读并更新本表。状态只允许使用：未开始、进行中、阻塞、已完成、已跳过。跳过必须记录原因。

| 阶段 | 状态 | 负责人 | 最近更新 | 证据 / 备注 |
| --- | --- | --- | --- | --- |
| P0 现状证据与入口冻结 | 已完成 | AI / 接力执行者 | 2026-05-04 | 真实入口为 `local-plugin-artifacts.ts` 的 `telegramAdapterRuntime`；主控摘要与测试入口已确认 |
| P1 托管输入层与主题基座 | 已完成 | AI / 接力执行者 | 2026-05-04 | 已实现 Telegram KT4 托管输入框、native proxied、亮色/暗色主题基座 |
| P2 托管发送按钮与状态机 | 已完成 | AI / 接力执行者 | 2026-05-04 | 已实现托管发送按钮；Enter/按钮统一进入托管发送函数 |
| P3 native composer transport handoff | 已完成 | AI / 接力执行者 | 2026-05-04 | 已实现托管 sourceText、host-approved sendText 写入校验、native replay guard |
| P4 保险层与异常保护 | 已完成 | AI / 接力执行者 | 2026-05-04 | 已实现原生 click、keydown、beforeinput 兜底与未授权 native 文本清理 |
| P5 草稿隔离与 echo reconciliation 回归 | 已完成 | AI / 接力执行者 | 2026-05-04 | 已实现 conversationId 草稿隔离并保留 pending echo/archive 链路 |
| P6 诊断、自动化测试与真实 CDP 验证 | 已完成 | AI / 接力执行者 | 2026-05-04 | 自动化验证通过；新构建 CDP 挂载验证、真实成功发送和失败阻断均通过；成功路径 `echoMatchedCount=1`、`pendingEchoCount=0`，阻断路径 `translation_preview_not_ready` 且未 replay |
| P7 回归与发布前门禁 | 已完成 | AI / 接力执行者 | 2026-05-04 | `npm run package:mac:x64:dir` 通过，构建过程包含 desktop-main 全量 205/205；Telegram 与 WhatsApp 关键链路均有验证记录，未扩展非目标范围 |

## 验证命令清单

实际命令以 P0 确认后的项目脚本为准，默认至少包含：

1. `npm run type-check -w @kt4/desktop-main`
2. `npm test -w @kt4/desktop-main`
3. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js`
4. `node --test apps/desktop-main/test/whatsapp-runtime-injection.test.js`
5. 真实 Telegram/CDP：读取 `window.__kt4ForceOutgoingSendProbe()` 和 `window.__kt4TelegramManagedComposerDebug`

若命令不可用，必须记录不可用原因和替代验证。

## 质量门槛

1. 没有 P0 入口冻结，不允许进入实现。
2. 没有执行状态记录，不允许标记阶段完成。
3. 没有自动化测试，不允许进入真实 CDP 验证。
4. 没有成功发送和失败阻断 CDP 记录，不允许进入发布前门禁。
5. 没有 WhatsApp 回归记录，不允许打包。
6. 任何阶段发现 caption/edit/reply 冲突，只记录并保护阻断，不扩范围实现。
7. 任何阶段发现原文可能直发，立即阻断后续阶段，优先修复保护闭环。

## 接力规则

1. 接力者先读本文档、方案文档、长程任务文档。
2. 接力者先更新「执行状态入口」，再开始当前阶段。
3. 每个阶段完成后记录：改动文件、验证命令、验证结果、残余风险。
4. 不允许未经授权裁剪不可裁剪需求。
5. 不允许因为局部实现困难回退到 Telegram 原生 composer 主输入链路。
6. 不允许把实现范围扩展到非目标业务模块。

## 当前复审判断

本迭代计划已补齐需求映射、阶段拆分、质量门槛和执行状态入口，且已通过复审并锁定。长程执行文档已补齐为 `docs/telegram-managed-composer-unattended-task-v1.md`，后续执行必须以该文档记录断点恢复、阶段门禁、范围约束和验证记录。
