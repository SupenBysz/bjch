# WhatsApp 托管输入行布局与发送按钮迭代计划 V1

## 文档状态

- 状态：已锁定
- 创建日期：2026-05-04
- 锁定日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 适用范围：WhatsApp 普通聊天文本输入行、托管发送按钮、布局对齐和发送保护
- 前置成果：`docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`
- 长程任务文档：`docs/whatsapp-managed-composer-input-row-layout-send-button-unattended-task-v1.md`
- 执行状态入口：本文档的「执行状态入口」章节和长程任务文档的「执行状态」章节

## 背景

上一轮已经把 WhatsApp 普通文本原文输入从 native composer 改为 KT4 托管输入框，并完成原文误发保护。但真实 WhatsApp/CDP 验证发现新的用户可见问题：

1. 托管 textarea 使用固定 `left:64px; right:64px` 覆盖 footer，实际没有和 WhatsApp 原生输入区域完全对齐。
2. 托管 textarea 的高层级覆盖了左侧表情按钮和右侧语音/发送槽。
3. 因 native composer 保持为空，WhatsApp 原生发送按钮不会出现，只显示语音按钮。
4. 当前没有 KT4 托管发送按钮，导致鼠标点击发送入口缺失。

因此本次不是重新讨论是否托管输入，而是在已锁定的原文保护基础上，把“托管输入框”升级为“托管输入行”，完整接管普通文本输入与文本发送入口。

## 锁定核心原则

KT4 托管输入行完整接管 WhatsApp 普通文本输入与发送；WhatsApp 原生 composer 仅作为已授权译文的短暂投递通道；任何异常都阻断原文发送并保留草稿。

## 需求目标

1. 托管输入行视觉对齐 WhatsApp 原生输入区。
2. 托管输入框不覆盖左侧加号、表情按钮。
3. 托管输入框不覆盖右侧快捷工具栏和右侧按钮槽。
4. 输入为空时保留 WhatsApp 原生语音按钮可见。
5. 输入非空时显示 KT4 托管发送按钮，作为唯一文本鼠标发送入口。
6. Enter 与点击 KT4 托管发送按钮走同一套翻译准备、译文写入、授权发送和残留清理链路。
7. 继续保证用户原文不会直接进入 WhatsApp 原生 composer 发送。

## 范围边界

### 本次纳入

1. WhatsApp 普通聊天文本输入行托管。
2. 托管文本输入框布局测量与重排。
3. KT4 托管发送按钮。
4. 空态、输入态、准备中、发送中、失败态的按钮状态。
5. Enter、Shift+Enter、IME、粘贴、点击发送。
6. 写入译文后等待 WhatsApp DOM 更新并重新查找 native send button。
7. 会话切换、窗口缩放、DOM 替换后的重新测量。
8. 自动化测试、真实 WhatsApp/CDP 截图和点击验证。

### 本次不纳入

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

## 交互规则

### 输入规则

1. 用户输入、粘贴、编辑只进入 KT4 托管输入框。
2. Shift+Enter 在 KT4 托管输入框内换行。
3. IME 组合输入期间 Enter 只确认候选词，不触发发送。
4. 会话切换按 conversationId 保存和恢复草稿。
5. 原文不得长期写入 WhatsApp 原生 composer。

### 发送按钮规则

1. 输入为空：不显示 KT4 托管发送按钮，保留 WhatsApp 原生语音按钮可见和可点。
2. 输入非空：显示 KT4 托管发送按钮。
3. 翻译准备中或发送中：KT4 托管发送按钮进入 loading/禁用状态，禁止重复触发。
4. 发送成功：清空托管输入框，回到空态。
5. 发送失败或被阻断：保留托管输入框内容，显示必要状态反馈。
6. 连续点击 KT4 托管发送按钮不得产生重复发送。

### 发送链路

1. 用户按 Enter 或点击 KT4 托管发送按钮。
2. KT4 阻断默认事件和原生发送路径。
3. KT4 从托管输入框读取原文。
4. 如没有可复用 ready 译文，允许进入“准备译文/发送中”流程。
5. 译文准备成功后，短暂写入 WhatsApp 原生 composer。
6. 写入后校验 native composer 内容等于本次授权译文。
7. 设置一次性 replay guard。
8. 短轮询等待 WhatsApp DOM 从语音按钮切换到 native send button。
9. 找到 native send button 后点击发送。
10. 仍找不到 native send button 时，仅在 replay guard 有效且 native composer 内容等于授权译文时走 keyboard replay。
11. 发送完成后清空托管草稿并清理 native composer 残留。
12. 任一环节失败时阻断发送并保留托管草稿。

## 布局规则

### 主测量策略

1. 优先读取 WhatsApp 原生输入框 rect，并让 KT4 托管输入框对齐该 rect。
2. 若原生输入框 rect 不可靠，则读取 footer 内左侧按钮组和右侧按钮槽，计算安全可用区域。
3. 托管输入行层级只能覆盖输入内容区域，不得覆盖 WhatsApp 原生按钮和 KT4 快捷工具栏。
4. 输入行宽度不足时优先收窄输入框，不能挤没 KT4 发送按钮。
5. 文本不得被挤成竖排。

### 重测触发

1. WhatsApp footer DOM 替换。
2. 当前会话切换。
3. 窗口缩放。
4. 输入框高度变化。
5. 右侧快捷工具栏可见性变化。
6. WhatsApp 左右按钮组变化。

### 测量失败保护

1. 宁可收窄输入框，也不能覆盖左侧加号、表情按钮。
2. 宁可保留空态不展示 KT4 发送按钮，也不能覆盖右侧快捷工具栏。
3. 测量失败时输出诊断，进入保护布局。
4. 保护布局中原文发送仍必须被阻断。

## 原生 composer 规则

1. 原生 composer 保留 DOM。
2. 原生 composer 默认透明/保护，但不得承载用户原文。
3. 用户输入路径不能落到原生 composer。
4. 只有译文 ready 且 replay guard 已建立时，才允许短暂写入译文。
5. replay guard 只允许本次译文，不允许原文。
6. 发送后或异常后必须清理原生 composer 残留。
7. 如果检测到原生 composer 出现未授权文本，必须阻断并清空。

## 状态模型

| 状态 | 含义 | Enter 行为 | KT4 按钮行为 |
| --- | --- | --- | --- |
| `empty` | 托管输入为空 | 不发送 | 不显示 KT4 发送按钮 |
| `typing` | 用户有原文输入 | 进入准备译文流程 | 显示 KT4 发送按钮 |
| `preparing` | 正在准备译文 | 阻断重复触发 | loading/禁用 |
| `ready` | 有可发送译文 | 写入译文并授权发送 | 可点击发送 |
| `sending` | 正在执行 native replay | 阻断重复触发 | loading/禁用 |
| `failed` | 翻译或发送失败 | 可重新准备或阻断 | 保留草稿并允许重试 |
| `sent` | 发送完成 | 回到空态 | 清空并隐藏按钮 |

补充规则：点击发送时如果尚无 ready 译文，不是立即失败，而是进入准备译文流程；只有准备失败、超时、结果不可信或状态不明确时才阻断。

## 迭代阶段

### P0：现状证据与入口确认

目标：冻结当前布局缺陷、DOM 入口和旧实现冲突点。

任务：

1. 记录 CDP 截图和元素 rect。
2. 确认真实 WhatsApp runtime 文件。
3. 标记当前托管输入框挂载、样式、发送链路、按钮查找入口。
4. 标记旧计划中已经完成且必须保留的原文保护能力。

验收：

1. 文档记录当前覆盖按钮和发送按钮缺失的证据。
2. 明确不把旧 `left/right:64px` 固定偏移作为后续主逻辑。
3. 明确旧原文保护能力不得裁剪。

### P1：托管输入行模型与诊断

目标：把托管输入框升级为托管输入行的状态和诊断模型。

任务：

1. 设计托管输入行状态字段。
2. 增加按钮状态诊断。
3. 增加布局测量诊断。
4. 增加发送入口诊断。

验收：

1. 能区分空态、输入态、准备中、发送中、失败态。
2. 能诊断 KT4 发送按钮是否可见、是否禁用。
3. 能诊断输入框是否覆盖左右按钮区域。

### P2：动态布局测量与安全区域

目标：替代固定偏移，实现可恢复、可解释的布局对齐。

任务：

1. 读取原生 input rect。
2. 读取 footer 左侧按钮组和右侧按钮槽。
3. 计算托管输入框安全区域。
4. 监听 DOM 替换、窗口缩放和会话切换。
5. 失败时进入保护布局。

验收：

1. 托管输入框不覆盖加号、表情按钮。
2. 托管输入框不覆盖右侧按钮槽和快捷工具栏。
3. 小宽度下按钮不消失，文字不竖排。

### P3：KT4 托管发送按钮

目标：补齐鼠标文本发送入口。

任务：

1. 新增 KT4 托管发送按钮。
2. 输入为空时隐藏 KT4 按钮并保留原生语音按钮。
3. 输入非空时显示 KT4 按钮。
4. 点击 KT4 按钮调用与 Enter 相同的发送函数。
5. 发送中禁用重复点击。

验收：

1. 输入为空时原生语音按钮可见。
2. 输入非空时 KT4 托管发送按钮可见。
3. 点击 KT4 按钮不会发送原文。
4. 连续点击 KT4 按钮不会重复发送。

### P4：译文写入后的 native send handoff

目标：解决写入前 `sendButton=null` 和 WhatsApp DOM 异步切换问题。

任务：

1. 写入译文后重新解析 native composer。
2. 写入译文后短轮询查找 native send button。
3. 找到后使用 replay guard 点击 native send button。
4. 找不到时在严格校验下使用 keyboard replay。
5. 发送后清理 native composer 残留。

验收：

1. 不复用写入前的 `sendButton=null`。
2. native composer 内容不等于授权译文时不 replay。
3. 找不到 native send button 时不会发送原文。
4. 发送后 native composer 无未授权残留。

### P5：会话、缩放、DOM 变化恢复

目标：确保真实 WhatsApp 动态环境下布局和草稿不串。

任务：

1. 会话切换时保存和恢复草稿。
2. 会话切换后重新测量布局。
3. DOM 替换后重新绑定托管输入行。
4. 窗口缩放后重新计算安全区域。
5. 右侧快捷工具栏变化后重新测量。

验收：

1. A 会话草稿不进入 B 会话。
2. B 会话发送不影响 A 会话草稿。
3. DOM 替换后按钮和输入框仍对齐。
4. 缩放后不覆盖按钮。

### P6：质量门禁与真实验证

目标：达到可发布验证标准。

任务：

1. 补自动化测试。
2. 补 CDP 布局截图验证。
3. 验证输入为空和输入非空按钮状态。
4. 验证 KT4 按钮点击发送。
5. 验证连续点击、Enter、Shift+Enter、IME。
6. 验证会话切换和 DOM 替换。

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

## 质量门槛

执行前必须满足：

1. 已读取本文档和长程任务文档。
2. 已确认当前 git diff，避免混入无关改动。
3. 已明确旧原文保护能力不得裁剪。
4. 已确认不改 Telegram、附件、语音、emoji 面板等非目标范围。

提交前必须满足：

1. 自动化测试通过，或无法执行原因已记录。
2. TypeScript 类型检查通过，或无法执行原因已记录。
3. 新增测试覆盖布局测量、按钮状态、点击发送、连续点击防重复。
4. 文档执行状态、验证记录和断点恢复记录已更新。
5. 未经授权不得删除或弱化已有翻译、客户语言、配额、档案能力。

发布前必须满足：

1. 真实 WhatsApp/CDP 布局截图验证通过。
2. 真实 WhatsApp/CDP 点击 KT4 发送按钮验证通过。
3. 连续点击、Enter、Shift+Enter、IME 验证通过。
4. 会话切换和 DOM 替换验证通过。
5. 未发现用户原文进入原生 composer 并被发送。

## 执行状态入口

本迭代计划的执行状态由本文档和长程任务文档共同维护。执行时必须同步更新：

1. 本文档的阶段状态表。
2. `docs/whatsapp-managed-composer-input-row-layout-send-button-unattended-task-v1.md` 的执行状态、验证记录和断点恢复信息。

| 阶段 | 状态 | 负责人 | 证据记录 |
| --- | --- | --- | --- |
| P0 现状证据与入口确认 | 已完成 | AI | 2026-05-04 CDP 记录旧问题：固定偏移导致托管 textarea 覆盖左右按钮区域；真实入口确认为 `apps/desktop-main/src/local-plugin-artifacts.ts` 的 WhatsApp runtime 注入、托管输入框、样式和 replay 逻辑 |
| P1 托管输入行模型与诊断 | 已完成 | AI | 新增托管发送按钮、布局、按钮可见/禁用、native send button 等诊断字段 |
| P2 动态布局测量与安全区域 | 已完成 | AI | 以 native composer rect 为主测量，MutationObserver/resize 触发重测，移除固定 `left/right:64px` 主布局 |
| P3 KT4 托管发送按钮 | 已完成 | AI | 新增 KT4 托管发送按钮；空态隐藏、非空态显示，点击走 `proxy_button` 与 Enter 同一发送函数 |
| P4 译文写入后的 native send handoff | 已完成 | AI | `triggerNativeOutgoingSend` 改为写入后短轮询重新查找 native send button，keyboard replay 前校验 native 文本等于授权 sendText |
| P5 会话、缩放、DOM 变化恢复 | 已完成 | AI | 草稿按 conversationId 保存恢复；footer DOM 替换和窗口 resize 触发布局重测；自动化测试覆盖入口和观察器 |
| P6 质量门禁与真实验证 | 已完成 | AI | `npm test -w @kt4/desktop-main -- whatsapp-runtime-injection.test.js` 通过 202 项；`npm run type-check -w @kt4/desktop-main` 通过；CDP 9333 验证源码运行态空态/非空态布局和 KT4 按钮点击；源码截图 `tmp/whatsapp-managed-composer-layout-20260504.png`；`npm run package:mac:x64:dir` 通过；macOS Intel release 包 `release/bjch-darwin-x64/bjch.app` 已用 CDP 9334 复验空态/非空态布局和阻断点击，release 截图 `tmp/whatsapp-managed-composer-release-x64-20260504.png` |
