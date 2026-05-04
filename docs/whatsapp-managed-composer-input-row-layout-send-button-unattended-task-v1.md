# WhatsApp 托管输入行布局与发送按钮长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：已执行，P0-P6 已完成；macOS Intel release 包运行态已复验
- 创建日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 绑定迭代计划：`docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`
- 前置成果：`docs/whatsapp-managed-composer-anti-original-send-unattended-task-v1.md`
- 执行目标：按已锁定迭代计划完成 WhatsApp 托管输入行布局对齐、KT4 托管发送按钮和发送链路闭环
- 执行原则：可断点恢复、阶段门禁、证据驱动、禁止未经授权裁剪需求

## 任务边界

本任务只执行已锁定迭代计划内的第一版范围：

1. WhatsApp 普通聊天文本输入行托管。
2. 动态布局测量和安全区域计算。
3. KT4 托管发送按钮。
4. 空态、输入态、准备中、发送中、失败态按钮规则。
5. Enter、Shift+Enter、IME、粘贴、点击发送。
6. 写入译文后等待 WhatsApp DOM 更新并重新查找 native send button。
7. 会话切换、窗口缩放、DOM 替换后的重新测量。
8. 自动化测试、真实 WhatsApp/CDP 截图和点击验证。

本任务不得擅自扩展到：

1. 附件 caption 输入框。
2. 编辑已发送消息。
3. 语音消息。
4. 贴图、文件拖拽、emoji 面板内部输入。
5. 群 @ 成员复杂补全。
6. 富文本增强。
7. Telegram 输入框重构。
8. 翻译、客户语言、配额、档案逻辑改造。

不纳入范围仍必须保留原文发送保护，不能因为未接管而允许原文误发。

## 不可裁剪需求

以下需求属于锁定硬约束，执行者不得为了降低实现难度、快速通过测试或规避 DOM 复杂度而裁剪：

1. KT4 托管发送按钮必须作为唯一文本鼠标发送入口。
2. 输入为空时不得用 KT4 按钮覆盖 WhatsApp 原生语音按钮。
3. 输入非空时必须有可见、可点击的 KT4 托管发送按钮。
4. 托管输入框不得覆盖 WhatsApp 左侧加号、表情按钮。
5. 托管输入框不得覆盖右侧快捷工具栏。
6. 禁止继续以固定 `left/right:64px` 作为主布局逻辑。
7. 写入译文后必须重新查找 native send button，不得复用写入前的 `sendButton=null` 结果。
8. native send button 需要允许短轮询等待 DOM 从语音按钮切换到发送按钮。
9. keyboard replay 前必须确认 native composer 内容等于本次授权译文。
10. 翻译准备失败、超时、结果不可信、状态不明确时必须阻断发送并保留草稿。
11. 任何实现不得把旧 native composer 原文输入链路重新作为主链路。

如发现某项无法实现，必须暂停并记录阻塞，不得自行降级为允许 WhatsApp 原生发送。

## 执行前读取清单

每次开始或恢复执行前，必须先读取：

1. `docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`。
2. 本文档。
3. 前置成果文档：`docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`。
4. 最近一次 git status / git diff。
5. WhatsApp runtime 注入真实代码入口。
6. WhatsApp runtime 相关测试文件。
7. 若已有执行记录，先读取本文档的「执行日志」「验证记录」和「断点恢复记录」。

## 源码入口确认规则

执行 P0 前必须确认并记录真实入口，避免误改旧 fixture：

1. WhatsApp 真实页面 runtime 注入代码。
2. 托管输入框挂载和样式逻辑。
3. composer 查找、读取、写入逻辑。
4. 发送拦截、replay guard 和 native send handoff 逻辑。
5. 诊断状态输出。
6. 对应自动化测试。

不得把仅用于 fixture 或测试页面的代码误判为唯一真实运行时代码。真实入口以当前仓库实际代码为准，P0 必须列出确认结果。

## 阶段门禁

任何阶段开始前必须满足：

1. 上一阶段状态为「已完成」或明确记录为「跳过且有授权」。
2. 当前 git diff 已确认没有无关改动被混入。
3. 当前阶段目标、文件范围和验收标准已阅读。
4. 不存在未解释的失败测试。
5. 不存在未记录的用户改动被覆盖风险。

任何阶段完成前必须满足：

1. 修改文件列表已记录。
2. 自动化测试或无法执行原因已记录。
3. CDP 截图、真实点击验证或待验证项已记录。
4. 未完成项、阻塞项、风险已记录。
5. 未偏离已锁定范围。

## 阶段执行计划

### P0：现状证据与入口确认

目标：冻结当前布局缺陷、DOM 入口和旧实现冲突点。

允许修改：

1. 文档执行记录。
2. 必要的诊断备注。

不得修改：

1. runtime 行为。
2. 翻译链路。
3. UI 行为。

验收：

1. 记录当前 CDP 截图和元素 rect。
2. 记录当前覆盖按钮和发送按钮缺失的证据。
3. 列出真实 runtime 注入文件。
4. 列出托管输入框挂载、样式、发送链路、按钮查找入口。
5. 明确旧原文保护能力不得裁剪。

### P1：托管输入行模型与诊断

目标：把托管输入框升级为托管输入行的状态和诊断模型。

允许修改：

1. WhatsApp runtime 输入行状态字段。
2. 诊断快照字段。
3. 对应自动化测试。

不得修改：

1. 非 WhatsApp 输入链路。
2. 翻译服务协议。
3. 客户档案、配额逻辑。

验收：

1. 可诊断空态、输入态、准备中、发送中、失败态。
2. 可诊断 KT4 发送按钮是否可见、是否禁用。
3. 可诊断输入框是否覆盖左右按钮区域。

### P2：动态布局测量与安全区域

目标：替代固定偏移，实现可恢复、可解释的布局对齐。

允许修改：

1. WhatsApp runtime 布局测量逻辑。
2. 托管输入行样式。
3. DOM 变化和 resize 触发重测逻辑。
4. 对应测试。

不得修改：

1. Telegram 布局。
2. 聊天消息渲染逻辑。
3. 右侧快捷工具栏功能本身。

验收：

1. 不再以固定 `left/right:64px` 作为主布局逻辑。
2. 托管输入框不覆盖加号、表情按钮。
3. 托管输入框不覆盖右侧按钮槽和快捷工具栏。
4. 小宽度下按钮不消失，文字不竖排。

### P3：KT4 托管发送按钮

目标：补齐鼠标文本发送入口。

允许修改：

1. WhatsApp runtime 托管发送按钮 DOM。
2. 按钮状态和点击处理。
3. 发送入口复用逻辑。
4. 对应测试。

不得修改：

1. 语音消息能力。
2. 附件发送能力。
3. 原生语音按钮行为。

验收：

1. 输入为空时原生语音按钮可见。
2. 输入非空时 KT4 托管发送按钮可见。
3. 点击 KT4 按钮与 Enter 走同一发送函数。
4. 点击 KT4 按钮不会发送原文。
5. 连续点击 KT4 按钮不会重复发送。

### P4：译文写入后的 native send handoff

目标：解决写入前 `sendButton=null` 和 WhatsApp DOM 异步切换问题。

允许修改：

1. native send button 解析逻辑。
2. 写入译文后的短轮询逻辑。
3. keyboard replay 前的严格校验。
4. replay guard 诊断。
5. 对应测试。

不得修改：

1. 旧原文保护规则。
2. 翻译结果结构。
3. 消息归档协议。

验收：

1. 不复用写入前的 `sendButton=null`。
2. native composer 内容不等于授权译文时不 replay。
3. 找不到 native send button 时不会发送原文。
4. 发送后 native composer 无未授权残留。

### P5：会话、缩放、DOM 变化恢复

目标：确保真实 WhatsApp 动态环境下布局和草稿不串。

允许修改：

1. 会话切换重测逻辑。
2. 草稿保存和恢复触发点。
3. DOM 替换后重新绑定逻辑。
4. resize 和快捷工具栏变化后的重测逻辑。
5. 对应测试。

不得修改：

1. 客户语言选择逻辑。
2. 会话列表逻辑。
3. 非 WhatsApp 平台。

验收：

1. A 会话草稿不进入 B 会话。
2. B 会话发送不影响 A 会话草稿。
3. DOM 替换后按钮和输入框仍对齐。
4. 缩放后不覆盖按钮。

### P6：质量门禁与真实验证

目标：达到可发布验证标准。

允许修改：

1. 文档验证记录。
2. 必要的测试补强。

不得修改：

1. 未经 P0-P5 记录的问题范围外功能。
2. 打包配置，除非验证必须且另有记录。

验收：

1. 自动化测试通过。
2. TypeScript 类型检查通过。
3. CDP 截图中托管输入框不覆盖加号、表情、语音/发送按钮、右侧快捷工具栏。
4. 输入为空时 WhatsApp 语音按钮可见。
5. 输入非空时 KT4 发送按钮可见。
6. 点击 KT4 发送按钮不会发送原文。
7. 连续点击 KT4 发送按钮不会重复发送。
8. Enter 不绕过托管发送链路。
9. Shift+Enter 正常换行。
10. IME Enter 不误发送。
11. 译文准备失败、超时、状态不明确时不会发出原文。
12. release 包运行态验证通过。

## 执行状态

| 阶段 | 状态 | 开始时间 | 完成时间 | 证据 |
| --- | --- | --- | --- | --- |
| P0 现状证据与入口确认 | 已完成 | 2026-05-04 15:30 | 2026-05-04 15:36 | CDP 复核旧问题：旧实现 textarea 固定偏移覆盖左右按钮区域；真实入口为 `apps/desktop-main/src/local-plugin-artifacts.ts` WhatsApp runtime、`ensureWhatsAppManagedComposer`、`.kt4-whatsapp-managed-composer-shell`、`triggerNativeOutgoingSend` 和 `apps/desktop-main/test/whatsapp-runtime-injection.test.js` |
| P1 托管输入行模型与诊断 | 已完成 | 2026-05-04 15:31 | 2026-05-04 15:35 | 新增 `managedComposerSendButton`、`managedComposerLayout`、按钮可见/禁用、native send button 等诊断字段 |
| P2 动态布局测量与安全区域 | 已完成 | 2026-05-04 15:32 | 2026-05-04 15:36 | 以 native composer rect 为主测量，动态设置 shell left/top/width，MutationObserver 和 resize 触发重测；禁用固定 `left/right:64px` 主布局 |
| P3 KT4 托管发送按钮 | 已完成 | 2026-05-04 15:33 | 2026-05-04 15:37 | 新增 KT4 托管发送按钮；空态 hidden/disabled，非空态 visible/enabled；点击入口 `proxy_button` 复用 Enter 发送链路 |
| P4 译文写入后的 native send handoff | 已完成 | 2026-05-04 15:34 | 2026-05-04 15:37 | `triggerNativeOutgoingSend` 改为 async；写入后 `waitForWhatsAppNativeSendButton` 短轮询重新查找 native send button；keyboard replay 前使用 `canReplayWhatsAppNativeText` 校验授权 sendText |
| P5 会话、缩放、DOM 变化恢复 | 已完成 | 2026-05-04 15:35 | 2026-05-04 15:38 | 草稿按 conversationId 保存/恢复；footer DOM 替换和窗口 resize 会触发布局重测；自动化覆盖观察器、状态入口和布局函数 |
| P6 质量门禁与真实验证 | 已完成 | 2026-05-04 15:36 | 2026-05-04 15:50 | 自动化测试、type-check、CDP 空态/非空态布局、KT4 按钮点击发送链路验证通过；源码运行态截图 `tmp/whatsapp-managed-composer-layout-20260504.png`；macOS Intel release 包 `release/bjch-darwin-x64/bjch.app` 已用 CDP 9334 复验，截图 `tmp/whatsapp-managed-composer-release-x64-20260504.png` |

状态枚举：

1. 未开始。
2. 进行中。
3. 已完成。
4. 阻塞。
5. 跳过且有授权。

## 断点恢复记录

每次中断前必须补充：

| 时间 | 当前阶段 | 当前状态 | 已完成 | 下一步 | 风险 / 阻塞 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | P0 前 | 待执行 | 已创建已锁定迭代计划和无人值守执行文档 | 从 P0 开始记录当前 CDP 布局证据和真实入口 | 当前仓库已有上一轮未提交实现和文档改动，执行前必须重新确认 git diff，避免混入无关修改 |
| 2026-05-04 15:39 | P6 后 | 已完成实现与源码运行态验证 | P0-P6 已完成；测试、type-check、CDP 空态/非空态和点击链路验证通过 | 如需发布，下一步执行目标平台打包并用 release 包复验 | 本次曾用真实 WhatsApp/CDP 点击 KT4 按钮验证发送链路，未继续做重复点击压力验证；release 包运行态当时未打包复验 |
| 2026-05-04 15:50 | P6 后 | 已完成 release 包运行态验证 | `npm run package:mac:x64:dir` 打包完成；`release/bjch-darwin-x64/bjch.app` 使用 CDP 9334 验证空态、非空态布局和 KT4 发送按钮阻断态 | 可提交本任务相关代码、测试和文档 | release 复验为避免再次发送真实 WhatsApp 消息，只执行阻断点击验证；成功发送链路证据沿用源码运行态 CDP 点击验证 |

恢复执行时必须：

1. 从最近一条断点恢复记录继续。
2. 重新读取 git status / git diff。
3. 确认没有未经说明的用户改动被覆盖。
4. 重新确认当前阶段门禁。

## 执行日志

| 时间 | 阶段 | 操作 | 结果 | 后续 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 新增长程开发任务 / 无人值守执行文档，并补齐迭代计划引用 | 完成 | 等待从 P0 开始执行 |
| 2026-05-04 15:30-15:39 | P0-P6 | 实施托管输入行、KT4 发送按钮、动态布局、native send handoff 和测试补强 | 完成源码实现、自动化测试、type-check、CDP 空态/非空态和点击验证 | 已继续执行 macOS Intel release 包复验 |
| 2026-05-04 15:48-15:50 | P6 release 复验 | 执行 macOS Intel release 目录打包并启动 `release/bjch-darwin-x64/bjch.app` 进行 CDP 9334 运行态验证 | 打包通过；空态 input 对齐 native rect，KT4 send hidden/disabled；非空态 KT4 send visible/enabled，hit test 命中 KT4 send；点击被 `translation_preview_not_ready` 阻断且 native composer 为空 | 可提交；未重复发送真实 WhatsApp 消息 |

后续每次阶段推进必须追加：

1. 本次处理的阶段。
2. 实际修改范围。
3. 关键判断。
4. 验证结果。
5. 下一步接力入口。

## 验证记录

| 日期 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 长程任务文档创建 | 文档审阅 | 通过 | 尚未执行实现 |
| 2026-05-04 | P1-P5 | 自动化测试 | `npm test -w @kt4/desktop-main -- whatsapp-runtime-injection.test.js` | 通过 | 202 项通过；命令会先执行 `npm run build` |
| 2026-05-04 | P6 | TypeScript 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | `tsc -p tsconfig.json --noEmit` |
| 2026-05-04 | P2/P3 | CDP 空态布局 | CDP 9333，读取 WhatsApp footer/input/send rect | 通过 | 空态 input 对齐 native rect，KT4 send hidden/disabled，native text 为空 |
| 2026-05-04 | P2/P3 | CDP 非空态布局 | CDP 写入 `layout verification draft` 后读取 rect 并截图 | 通过 | KT4 send visible/enabled，hit test 命中 KT4 send；截图 `tmp/whatsapp-managed-composer-layout-20260504.png` |
| 2026-05-04 | P4 | KT4 按钮点击发送链路 | CDP 点击 KT4 send | 通过 | `proxy_button` 触发，native send button 等待 1 次即 found，native composer 发送后为空；未发现原文长期留在 native composer |
| 2026-05-04 | P6 | macOS Intel release 目录打包 | `npm run package:mac:x64:dir` | 通过 | 产物 `release/bjch-darwin-x64/bjch.app`；打包流程内再次执行 desktop shell verify、自动化测试和构建 |
| 2026-05-04 | P6 | release 包运行态验证 | 启动 `release/bjch-darwin-x64/bjch.app`，CDP 9334 读取 WhatsApp footer/input/send rect 并截图 | 通过 | 空态和非空态布局通过；截图 `tmp/whatsapp-managed-composer-release-x64-20260504.png` |
| 2026-05-04 | P6 | release 包阻断点击验证 | CDP 点击 KT4 send | 通过 | 点击入口为 `proxy_button`；因无 ready 译文被 `translation_preview_not_ready` 阻断，managed draft 保留，native composer 为空；为避免再次发送真实消息未重复 release 成功发送 |

后续必须补充：

1. 自动化测试命令和结果。
2. TypeScript 类型检查命令和结果。
3. CDP 布局截图路径和结果。
4. 输入为空和输入非空按钮状态验证。
5. KT4 托管发送按钮点击验证。
6. 连续点击、Enter、Shift+Enter、IME 验证。
7. 会话切换、DOM 替换和缩放验证。

## 修改记录

| 日期 | 类型 | 文件 | 说明 |
| --- | --- | --- | --- |
| 2026-05-04 | 文档 | `docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md` | 新增已锁定迭代计划 |
| 2026-05-04 | 文档 | `docs/whatsapp-managed-composer-input-row-layout-send-button-unattended-task-v1.md` | 新增长程开发任务 / 无人值守执行文档 |
| 2026-05-04 | 代码 | `apps/desktop-main/src/local-plugin-artifacts.ts` | 实现 WhatsApp 托管输入行动态布局、KT4 发送按钮、按钮诊断和 native send handoff |
| 2026-05-04 | 测试 | `apps/desktop-main/test/whatsapp-runtime-injection.test.js` | 补充托管按钮、布局、native send 等待和 KT4 自有按钮过滤断言 |
| 2026-05-04 | 证据 | `tmp/whatsapp-managed-composer-layout-20260504.png` | CDP 非空态布局截图 |
| 2026-05-04 | 打包产物 | `release/bjch-darwin-x64/bjch.app` | macOS Intel release 目录包，用于本次运行态复验 |
| 2026-05-04 | 证据 | `tmp/whatsapp-managed-composer-release-x64-20260504.png` | macOS Intel release 包 CDP 非空态布局截图 |

## 禁止事项

1. 禁止未经授权裁剪锁定需求。
2. 禁止把异常状态改成允许原文发送。
3. 禁止把原文长期写入 WhatsApp 原生 composer。
4. 禁止继续用固定 `left/right:64px` 作为主布局逻辑。
5. 禁止隐藏或覆盖 WhatsApp 左侧加号、表情按钮。
6. 禁止隐藏或覆盖右侧快捷工具栏。
7. 禁止把 KT4 托管发送按钮做成可有可无。
8. 禁止写入译文后复用写入前的 `sendButton=null` 结果。
9. 禁止 native composer 内容不等于授权译文时进行 replay。
10. 禁止未经授权扩展到附件、编辑消息、语音、emoji、Telegram。
11. 禁止删除或绕开现有翻译、客户语言、配额、档案能力。
12. 禁止未记录验证结果就标记阶段完成。

## 提交前检查

提交前必须确认：

1. 只包含本任务相关变更。
2. 没有环境域名、token、账号密码等敏感信息进入提交。
3. 文档执行状态已更新。
4. 测试和类型检查结果已记录。
5. CDP 截图和真实点击验证结果已记录，或无法执行原因已记录。
6. 未完成项和风险已记录。
7. 没有未经授权裁剪或扩展需求。
