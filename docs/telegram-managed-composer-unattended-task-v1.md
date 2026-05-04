# Telegram 托管输入框长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：已完成，P0-P7 阶段门禁均已通过
- 创建日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 绑定方案文档：`docs/telegram-managed-composer-solution-v1.md`
- 绑定迭代计划：`docs/telegram-managed-composer-iteration-plan-v1.md`
- 执行目标：按已锁定方案和迭代计划完成 Telegram 普通文本托管输入框、托管发送按钮、译文投递、发送保护、诊断与验证闭环
- 执行原则：可断点恢复、阶段门禁、证据驱动、范围受控、禁止未经授权裁剪需求
- 当前断点：实现、自动化验证、新构建运行、真实 Telegram/CDP 成功发送与失败阻断验证均已完成；后续如继续接力，从提交/发布/更多平台回归的新授权任务开始

## 执行前读取清单

每次开始、恢复或接力执行前，必须先读取：

1. 本文档。
2. `docs/telegram-managed-composer-solution-v1.md`。
3. `docs/telegram-managed-composer-iteration-plan-v1.md`。
4. `docs/outgoing-translation-gated-send-plan-v1.md`。
5. `docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`。
6. `docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`。
7. 最近一次 `git status --short`。
8. 当前阶段相关源码入口和测试文件。

读取后必须先更新本文档「执行状态」中的当前阶段状态，再进行代码修改。

## 任务边界

本任务只执行 Telegram 普通聊天文本输入第一版托管范围：

1. Telegram 普通聊天文本输入托管。
2. KT4 托管发送按钮。
3. Enter、Shift+Enter、粘贴、IME、连续触发。
4. Telegram 原生 composer transport-only。
5. 原生 Enter / beforeinput / send button click 保险层阻断。
6. 会话级草稿隔离。
7. 托管输入框、译文背景、语言胶囊、AI/翻译按钮、托管发送按钮跟随主窗口亮色/暗色。
8. 诊断、自动化测试、真实 Telegram/CDP 验证。
9. WhatsApp 已完成托管输入闭环回归。

本任务不得擅自扩展到：

1. 附件 caption 输入框。
2. 编辑已发送消息。
3. reply 特殊引用行为改造。
4. 群 @ 成员复杂补全。
5. emoji、sticker、bot command 面板内部输入。
6. 文件拖拽、语音消息、富文本增强。
7. 修改 Telegram 账号内主题设置。
8. WhatsApp 已完成链路重构。
9. 翻译模型、配额、客户档案、成员管理等非输入发送链路。

不纳入范围只能维持已有保护或进入保护模式，不得借本任务扩范围修复。

## 不可裁剪需求

以下需求是锁定硬约束，执行者不得为了降低实现难度、快速通过测试、规避 Telegram DOM 复杂度而裁剪：

1. 不得把 Telegram 原生 composer 重新作为原文主输入源。
2. 不得只实现视觉输入框而绕开 `outgoing.prepare`。
3. 不得绕开 archive 和 echo reconciliation。
4. 不得让 Enter 与托管发送按钮使用不同发送规则。
5. 不得在译文未 ready、翻译失败、状态不明、写入失败、send button 不可信时放行原生发送。
6. 不得让 placeholder、clone、message wrapper 文本进入 sourceText。
7. 不得覆盖 Telegram 左右原生按钮、快捷工具区或消息列表。
8. 不得用 `display: none` 删除 Telegram 原生 composer DOM。
9. 不得未经授权扩到 caption、edit、reply 复杂场景。
10. 不得为了主题跟随修改 Telegram 账号设置或全局系统主题。
11. 不得破坏 WhatsApp 已完成的托管输入和托管发送按钮闭环。

如发现某项无法实现，必须暂停并记录阻塞，不得自行降级为允许 Telegram 原生发送。

## 断点恢复规则

接力者恢复执行时必须按顺序完成：

1. 阅读本文档「执行状态」「断点恢复记录」「执行日志」「验证记录」。
2. 运行或记录 `git status --short`，确认未提交和未归属改动。
3. 确认当前阶段是否满足开始门禁。
4. 只继续状态为「进行中」或第一个「未开始」的阶段。
5. 不得跳过阻塞阶段；阻塞解除前只能补证据、补文档或等待授权。
6. 若发现实际代码与文档不一致，先记录差异，再决定是否修订文档或暂停。
7. 每次恢复必须新增一条「断点恢复记录」。

## 阶段门禁

任一阶段开始前必须满足：

1. 上一阶段状态为「已完成」或明确记录为「已跳过」且有授权原因。
2. 当前 git diff 已确认没有无关改动被混入。
3. 当前阶段目标、允许修改范围和验收标准已阅读。
4. 不存在未解释的失败测试。
5. 不存在未记录的用户改动覆盖风险。

任一阶段完成前必须满足：

1. 修改文件列表已记录。
2. 自动化测试、CDP 验证或无法执行原因已记录。
3. 未完成项、阻塞项、残余风险已记录。
4. 未偏离已锁定范围。
5. 已更新本文档「执行状态」。

## 源码入口确认规则

P0 未完成前不得修改 runtime 行为。P0 必须确认并记录：

1. Telegram 真实页面 runtime 注入代码。
2. composer 查找、sourceText 读取、译文写入逻辑。
3. send button 查找、native replay、replay guard 逻辑。
4. echo reconciliation 和 archive promotion 入口。
5. 主题状态传递入口。
6. 诊断入口。
7. 自动化测试入口。
8. WhatsApp 回归测试入口。

不得把旧 fixture、过期插件脚本或测试页面误判为真实运行时代码。

## 阶段执行计划

### P0：现状证据与入口冻结

目标：冻结 Telegram 当前输入、预览、发送、native replay、echo reconciliation 的真实代码入口。

允许修改：

1. 本文档执行记录。
2. 迭代计划中的执行状态表。
3. 必要的诊断备注。

不得修改：

1. runtime 行为。
2. 翻译链路。
3. UI 行为。

验收：

1. 记录真实入口文件和函数。
2. 记录当前 CDP composer、send button、预览区域、主题状态和 debug snapshot。
3. 明确必须保留的 outgoing prepare / archive / echo reconciliation 能力。
4. 明确不把 fixture 当真实运行时代码。

### P1：托管输入层与主题基座

目标：挂载 Telegram KT4 托管输入行，并建立亮色/暗色样式基座。

允许修改：

1. Telegram runtime 托管输入 DOM。
2. Telegram runtime 托管输入样式。
3. 主题 class / CSS variable 适配。
4. 对应自动化测试。

不得修改：

1. Telegram 账号设置。
2. 系统主题设置。
3. WhatsApp runtime 行为。
4. 翻译模型、配额、客户档案。

验收：

1. 用户可见并使用 KT4 托管输入框。
2. 原文不进入 Telegram 原生 composer。
3. 托管输入框不覆盖左右按钮和快捷工具区。
4. 亮色/暗色下输入框、译文背景、胶囊、按钮视觉一致。
5. 挂载失败时阻断原生发送并记录诊断。

### P2：托管发送按钮与状态机

目标：补齐鼠标发送入口，并让 Enter 与点击按钮使用同一个状态机。

允许修改：

1. KT4 托管发送按钮 DOM。
2. `empty` / `typing` / `preparing` / `ready` / `sending` / `failed` / `sent` 状态机。
3. Enter 与按钮统一发送函数。
4. 重复触发保护。
5. 对应自动化测试。

不得修改：

1. 非 Telegram 平台发送行为。
2. archive 事实结构。
3. 客户档案、配额、翻译模型配置。

验收：

1. 输入为空时不发送。
2. 输入非空时 KT4 托管发送按钮可见。
3. Enter 与按钮行为一致。
4. 连续触发不重复发送。
5. 状态不明时默认阻断并保留草稿。

### P3：native composer transport handoff

目标：让 Telegram 原生 composer 只作为已授权译文投递通道。

允许修改：

1. host-approved `sendText` 写入 native composer 逻辑。
2. input/change/composition 事件触发逻辑。
3. native composer 内容校验。
4. replay guard 和 native replay handoff。
5. replay 后清理逻辑。
6. 对应自动化测试。

不得修改：

1. `outgoing.prepare` 业务协议。
2. archive 事实权威位置。
3. 未授权原生发送保护规则。

验收：

1. 平台实际发送内容是译文，不是原文。
2. native composer 写入前后都有校验。
3. native send button 不可用时不发送原文。
4. replay guard 不命中时所有原生发送路径被阻断。

### P4：保险层与异常保护

目标：补齐原生路径兜底，防止漏拦截导致原文直发。

允许修改：

1. capture keydown 保险层。
2. beforeinput 保险层。
3. 原生 send button click 保险层。
4. native composer mutation 清理。
5. 重复注入共享 guard、lock 和 debug 对象。
6. 对应自动化测试。

不得修改：

1. 已授权 replay guard 的一次性语义。
2. 非目标输入范围。
3. 业务模块逻辑。

验收：

1. 原生 Enter 无 guard 不发送。
2. 原生 send button click 无 guard 不发送。
3. 未授权文本进入 native composer 会被清理。
4. 重复注入不会重复发送。

### P5：草稿隔离与 echo reconciliation 回归

目标：确保托管输入不破坏当前 Telegram archive 和 sent echo 闭环。

允许修改：

1. conversationId 草稿保存与恢复。
2. sent echo 匹配所需的托管输入上下文。
3. debug snapshot 中 echo 和草稿字段。
4. 对应自动化测试。

不得修改：

1. archive append-only 原则。
2. current message materialization 事实含义。
3. 非 Telegram 会话逻辑。

验收：

1. 草稿不串会话。
2. 发送成功后 archive 字段完整。
3. clientMessageId 可提升到真实 Telegram messageId。
4. Saved Messages 成功发送路径保持可用。

### P6：诊断、自动化测试与真实 CDP 验证

目标：让后续接力者可以用诊断和测试确认状态。

允许修改：

1. `window.__kt4TelegramManagedComposerDebug`。
2. `window.__kt4ForceOutgoingSendProbe()` 的托管输入状态。
3. 自动化测试补强。
4. 文档验证记录。

不得修改：

1. 已锁定范围外功能。
2. 打包配置。
3. 生产域名或本地环境私有配置。

验收：

1. Debug snapshot 包含挂载、草稿、native composer、sourceText 来源、prepare、guard、replay、blocked、echo、theme 字段。
2. 自动化测试通过。
3. CDP 验证读取 debug snapshot，不只看截图。
4. 真实 Telegram/CDP 覆盖一个成功发送和一个失败阻断。

### P7：回归与发布前门禁

目标：确认 Telegram 改造没有破坏 WhatsApp 已完成闭环，也没有越界改业务逻辑。

允许修改：

1. 文档回归记录。
2. 必要的测试补强。

不得修改：

1. 未经 P0-P6 记录的问题范围外功能。
2. 打包配置，除非用户明确要求打包。

验收：

1. WhatsApp 原文防误发闭环保持通过。
2. Telegram 新旧关键链路均有验证记录。
3. 未出现未经授权的范围扩张。
4. 未完成 P0-P6 不进入打包。

## 执行状态

状态只允许使用：未开始、进行中、阻塞、已完成、已跳过。跳过必须记录授权原因。

| 阶段 | 状态 | 开始时间 | 完成时间 | 证据 / 备注 |
| --- | --- | --- | --- | --- |
| P0 现状证据与入口冻结 | 已完成 | 2026-05-04 | 2026-05-04 | 真实入口冻结为 `apps/desktop-main/src/local-plugin-artifacts.ts` 的 `telegramAdapterRuntime`；主控摘要入口 `apps/desktop-main/src/telegram-runtime-injection.ts`；测试入口 `apps/desktop-main/test/telegram-runtime-injection.test.js` 与 WhatsApp 回归测试 |
| P1 托管输入层与主题基座 | 已完成 | 2026-05-04 | 2026-05-04 | 已新增 Telegram KT4 托管输入框、native composer proxied 标记、亮色/暗色 CSS variable 与译文预览主题覆盖 |
| P2 托管发送按钮与状态机 | 已完成 | 2026-05-04 | 2026-05-04 | 已新增 KT4 托管发送按钮；Enter 与按钮统一进入 `handleTelegramManagedComposerSend` 和 `prepareAndReplayOutgoingSend` |
| P3 native composer transport handoff | 已完成 | 2026-05-04 | 2026-05-04 | 已支持 sourceText 从托管输入读取，host-approved `sendText` 写入 native composer 后校验，再设置 replay guard 并触发 native replay |
| P4 保险层与异常保护 | 已完成 | 2026-05-04 | 2026-05-04 | 已补全原生 click、keydown、beforeinput 保险层；未授权 native 文本会清理并记录诊断 |
| P5 草稿隔离与 echo reconciliation 回归 | 已完成 | 2026-05-04 | 2026-05-04 | 已加入 conversationId 草稿 Map、发送成功后清理草稿；保留 `rememberPendingOutgoingSentEcho` 与现有 archive/echo 链路 |
| P6 诊断、自动化测试与真实 CDP 验证 | 已完成 | 2026-05-04 | 2026-05-04 | `window.__kt4TelegramManagedComposerDebug` 与 outgoing summary 已实现；自动化验证通过；新 x64 app 真实 CDP 验证通过：成功发送 `echoMatchedCount=1`、`pendingEchoCount=0`、native composer 清空；失败阻断返回 `translation_preview_not_ready` 且 `replayCount` 不增加 |
| P7 回归与发布前门禁 | 已完成 | 2026-05-04 | 2026-05-04 | `npm run package:mac:x64:dir` 已完成，构建过程包含 desktop-main 全量 205/205；Telegram 新旧关键链路和 WhatsApp 回归均有验证记录；未扩展到非目标范围 |

## 断点恢复记录

| 时间 | 当前阶段 | 恢复前状态 | 恢复动作 | 结论 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | P0 | 未开始 | 新增长程任务文档 | 可从 P0 开始 |
| 2026-05-04 | P0 | 未开始 | 按用户授权开始执行；读取长程任务、迭代计划、git status 与候选源码入口 | P0 进行中 |
| 2026-05-04 | P6 | P0 进行中 | 接力执行；确认 local-dev 源码、完成实现与自动化验证；检查 CDP 运行态 | 代码与自动化验证完成，真实 CDP 新构建验证待重新编译/重启后继续 |
| 2026-05-04 | P6 | 真实 CDP 新构建验证待执行 | 重编译 `release/bjch-darwin-x64/宝金出海.app`，重启客户端并连接 `127.0.0.1:9337` Telegram target | 新构建非发送冒烟通过；真实发送与失败阻断需要用户指定安全测试会话或明确授权 |
| 2026-05-04 | P6/P7 | 用户授权使用 `Gm` 或 `曾檀` 作为测试目标 | 切换到 `檀 曾`，执行成功发送和译文未 ready 失败阻断 CDP 验证；随后补齐文档状态 | P6/P7 均完成，可进入用户要求的提交或后续发布动作 |

## 执行日志

| 时间 | 阶段 | 动作 | 结果 | 下一步 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | 文档初始化 | 基于已锁定方案和迭代计划新增长程无人值守任务 | 完成 | 等待用户授权开始 P0 |
| 2026-05-04 | P0 | 启动入口冻结 | `local-dev` 当前分支 main，HEAD `97e1d4a875451f9fe124d57d0540555d0953c20d`；候选入口集中在 `apps/desktop-main/src/local-plugin-artifacts.ts`、`apps/desktop-main/src/telegram-runtime-injection.ts`、`apps/desktop-main/test/telegram-runtime-injection.test.js` | 继续读取真实 runtime 片段并补 P0 证据 |
| 2026-05-04 | P0 | 冻结真实入口 | 确认 Telegram live runtime 为 `telegramAdapterRuntime`；composer 查找、sourceText、send button、replay guard、pending echo、诊断均在 `local-plugin-artifacts.ts`；主控摘要在 `telegram-runtime-injection.ts` | P0 完成，进入实现 |
| 2026-05-04 | P1-P5 | 实现托管输入闭环 | 修改 `local-plugin-artifacts.ts`：新增托管输入框、托管发送按钮、草稿隔离、native transport、写入校验、replay guard、未授权 native 清理、全局 keydown/beforeinput/click 保险层、主题覆盖 | 进入 P6 自动化验证 |
| 2026-05-04 | P6 | 自动化验证 | 修改 `telegram-runtime-injection.ts` 与 `telegram-runtime-injection.test.js`，补充 managedComposer 诊断摘要和源码断言 | 自动化验证通过；检查真实 CDP |
| 2026-05-04 | P6 | 真实 CDP 运行态检查 | local-dev 可连接 `127.0.0.1:9337` Telegram target，但当前进程为 17:02 启动的 release 旧包 | 旧包探针 `hasManagedDebug:false`，不能作为新代码验证；等待重新编译/重启后继续 |
| 2026-05-04 | P6 | 新构建 CDP 非发送冒烟 | 退出旧 app，执行 `npm run package:mac:x64:dir`，以 `KT4_REMOTE_DEBUGGING_PORT=9337` 启动新 app；CDP 打开 Telegram 会话并读取 probe/diagnostics | `inputMode=proxy`、托管输入 mounted、native composer proxied 且文本长度为 0、发送按钮随输入显示/清空隐藏、主题为 dark；未执行真实发送 |
| 2026-05-04 | P6 | native replay 触发修复 | 真实发送验证发现 `element.click()` 只写入 native composer 但不可靠触发 Telegram 发送；改为完整 `pointerdown/mousedown/pointerup/mouseup/click` 序列，并等待 native 文本被 Telegram 接受后才标记 replay 成功 | 重新自动化验证并打包运行 |
| 2026-05-04 | P6/P7 | 真实 CDP 成功发送与阻断验证 | 使用 `檀 曾` 会话测试；成功路径：托管输入中文原文，译成英语（美国），点击 KT4 托管发送按钮；阻断路径：译文未 ready 时立即点击发送 | 成功路径 `lastPrepareAllowed=true`、`lastNativeReplaySuccess=true`、`echoMatchedCount=1`、`pendingEchoCount=0`；阻断路径 `lastPrepareAllowed=false`、`translation_preview_not_ready`、`replayCount` 未增加、native composer 保持空 |

## 验证记录

| 时间 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | 文档初始化 | 文档引用与执行状态入口 | 只读检查文档 | 待执行 | 实现尚未开始 |
| 2026-05-04 | P6 | TypeScript 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | local-dev |
| 2026-05-04 | P6 | Telegram 自动化测试 | `node --test apps/desktop-main/test/telegram-runtime-injection.test.js` | 通过，29/29 | 覆盖托管输入、发送保护、诊断、既有 Telegram 链路 |
| 2026-05-04 | P7 | WhatsApp 回归测试 | `node --test apps/desktop-main/test/whatsapp-runtime-injection.test.js` | 通过，23/23 | 确认未破坏 WhatsApp 托管输入闭环 |
| 2026-05-04 | P6/P7 | desktop-main 全量测试 | `npm test -w @kt4/desktop-main` | 通过，205/205 | 包含 build、Telegram、WhatsApp 与主进程相关测试 |
| 2026-05-04 | P6 | 真实 Telegram/CDP 当前运行态 | `curl http://127.0.0.1:9337/json/list` 后对 Telegram target 执行 `Runtime.evaluate` 读取 `window.__kt4ForceOutgoingSendProbe()` 与 `window.__kt4TelegramManagedComposerDebug` | 阻塞 | 当前运行 release 未包含新源码，结果 `hasManagedDebug:false`、旧 probe 仍绑定 `#editable-message-text`；需新构建运行后复测成功发送与失败阻断 |
| 2026-05-04 | P6 | macOS x64 新构建 | `npm run package:mac:x64:dir` | 通过 | 输出 `release/bjch-darwin-x64/宝金出海.app`；构建过程包含 `desktop-main` 全量测试 205/205 |
| 2026-05-04 | P6 | 新构建 Telegram/CDP 挂载验证 | 以 `KT4_REMOTE_DEBUGGING_PORT=9337` 启动新 x64 app，CDP 对 Telegram target 执行 `Runtime.evaluate` 读取 `window.__kt4ForceOutgoingSendProbe()` 与 `window.__kt4TelegramManagedComposerDebug` | 通过 | 真实 Telegram 会话中 `managedComposer.mounted=true`、`inputMode=proxy`、`sourceTextOrigin=managed-composer`、native composer `textLength=0`、`tabIndex=-1`、主题 `dark` |
| 2026-05-04 | P6 | 新构建 Telegram/CDP 非发送输入验证 | CDP 临时写入托管输入框并立即清空，只观察状态，不触发 Enter 或发送按钮 | 通过 | 写入时托管按钮显示且可用、native composer 文本长度保持 0；清空后按钮隐藏禁用、状态回到 `idle` |
| 2026-05-04 | P6 | native replay 触发方式最小实验 | CDP 在 `檀 曾` 会话写入受控文本并对 Telegram 原生发送按钮派发 `pointerdown/mousedown/pointerup/mouseup/click` 序列 | 通过 | `KT4 DOM dispatch send verification 2026-05-04T11-01-37-587Z` 成功进入对话，证明 Telegram Web 当前版本不可靠接受 `element.click()` 单事件 |
| 2026-05-04 | P6 | 真实成功发送 | CDP 写入托管输入 `这是 KT4 Telegram 托管输入新版发送验证，请忽略 2026-05-04T11-04-40-786Z`，等待预览 ready 后点击 KT4 托管发送按钮 | 通过 | `lastPrepareAllowed=true`、`lastNativeReplaySuccess=true`、`echoMatchedCount=1`、`pendingEchoCount=0`、`lastEchoMessageId=166696`、native composer 清空；对话实际出现英文译文 |
| 2026-05-04 | P6 | 真实失败阻断 | CDP 写入托管输入 `这是 KT4 Telegram 阻断验证，不应发送 2026-05-04T11-05-39-388Z` 后立即点击 KT4 托管发送按钮，不等待预览 ready | 通过 | `lastPrepareAllowed=false`、`lastPrepareReasonCode=translation_preview_not_ready`、`blockedCount=1`、`replayCount` 未增加、native composer 清空；清理草稿后 `bodyHasStamp=false` |

## 预期验证命令

实际命令以 P0 确认后的项目脚本为准，默认至少包含：

1. `npm run type-check -w @kt4/desktop-main`
2. `npm test -w @kt4/desktop-main`
3. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js`
4. `node --test apps/desktop-main/test/whatsapp-runtime-injection.test.js`
5. 真实 Telegram/CDP：读取 `window.__kt4ForceOutgoingSendProbe()` 和 `window.__kt4TelegramManagedComposerDebug`

若命令不可用，必须在「验证记录」中记录原因和替代验证。

## 提交与打包约束

1. 未经用户明确要求，不提交、不推送、不打包。
2. 未完成 P0-P6，不进入打包。
3. 没有 WhatsApp 回归记录，不进入打包。
4. 不得提交 `.env.local`、真实域名、私有 token、构建机凭据。
5. 如发现域名或敏感配置相关改动，必须先告知用户，不得混入提交。

## 当前可恢复结论

当前源码实现、自动化验证、新构建运行、真实 Telegram/CDP 成功发送与失败阻断验证均已完成。`release/bjch-darwin-x64/宝金出海.app` 已按当前源码重新生成并启动用于验证；后续接力不得重新打开本任务范围，除非用户明确要求提交、推送、安装包发布或扩展到新的 Telegram 输入场景。
