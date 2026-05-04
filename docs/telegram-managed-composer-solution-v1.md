# Telegram 托管输入框方案 V1

## 文档状态

- 状态：已锁定
- 创建日期：2026-05-04
- 锁定日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 适用范围：Telegram 普通聊天文本输入、译文预览、托管发送按钮、发送保护和诊断
- 前置经验：`docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`
- 前置经验：`docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`
- 关联现状：`docs/outgoing-translation-gated-send-plan-v1.md`
- 迭代计划：`docs/telegram-managed-composer-iteration-plan-v1.md`
- 长程任务：`docs/telegram-managed-composer-unattended-task-v1.md`
- 后续入口：按已锁定迭代计划和长程无人值守任务执行，不直接跳过阶段门禁进入实现
- 最近修订：2026-05-04，按复审结论补齐迭代计划入口与执行状态要求

## 背景

WhatsApp 已验证的结论是：只靠拦截原生输入框的 Enter、click、beforeinput 不够稳。平台页面 DOM 动态替换、焦点漂移、IME 组合输入、发送按钮异步切换时，原文仍可能绕过客户端翻译保护直接发出。因此 WhatsApp 已改为 KT4 托管输入框作为唯一原文输入入口，平台原生输入框只作为已授权译文的短暂投递通道。

Telegram 当前已有 outgoing prepare、译文写入、native replay、echo reconciliation 和诊断能力，但主输入源仍依赖 Telegram 原生 composer。历史验证中已经出现过 wrapper 读取污染、placeholder/clone 节点误入 sourceText、重复注入 replay guard 等问题。这说明 Telegram 虽然已经有发送门禁，但输入源和发送入口仍未彻底收口。

本方案锁定：Telegram 也采用托管输入框模式，但不能机械复制 WhatsApp DOM 方案。Telegram Web Z 的编辑器、send button、placeholder、reply/edit/caption、消息 echo 与 DOM 结构不同，必须保留 Telegram 专用适配边界。

## 锁定结论

Telegram 普通聊天文本输入改为 KT4 托管输入框。KT4 托管输入框是唯一原文输入入口；Telegram 原生 composer 默认不承载用户原文，仅在译文 ready 且 replay guard 建立后短暂承载本次授权译文；Enter 与 KT4 托管发送按钮走同一套 prepare、译文写入、校验、native replay、echo reconciliation、清理链路。任何异常默认阻断原生发送并保留托管草稿。

该方案闭环成立，逻辑不冲突，范围收口合理，可以作为后续迭代计划和长程执行任务的锁定依据。

## 需求目标

1. 彻底避免 Telegram 普通文本消息把用户原文直接发出。
2. 解决原生 composer sourceText 污染、placeholder/clone 混入、焦点漂移导致的输入源不可信问题。
3. 补齐 KT4 托管发送按钮，让鼠标点击发送与 Enter 使用同一条发送链路。
4. 保留 Telegram 当前已验证的 outgoing prepare、archive、echo reconciliation 和 replay guard 事实链。
5. 让托管输入框、译文预览、语言胶囊、发送按钮在亮色/暗色下视觉一致。
6. DOM 替换、会话切换、窗口缩放、IME、连续 Enter、连续点击发送时保持保护闭环。

## 范围边界

### 本次纳入

1. Telegram 普通聊天文本输入框托管。
2. 原文输入、粘贴文本、Enter 发送、Shift+Enter 换行。
3. 中文 IME 组合输入保护。
4. KT4 托管发送按钮。
5. 译文预览、语言胶囊、失败/准备中状态。
6. Telegram 原生 composer transport-only 处理。
7. 原生 Enter、beforeinput、send button click 兜底阻断。
8. 会话级草稿隔离与恢复。
9. echo reconciliation 与当前 archive 事实链兼容。
10. 诊断入口、自动化测试和真实 Telegram/CDP 验证。

### 本次不纳入

1. 附件 caption 输入框。
2. 编辑已发送消息。
3. reply 特殊引用行为改造。
4. 群 @ 成员复杂补全。
5. emoji / sticker / bot command 面板内部输入。
6. 文件拖拽发送。
7. 语音消息。
8. 富文本格式增强。
9. 修改 Telegram 账号内主题设置。
10. 重构 WhatsApp 已完成链路。
11. 翻译模型、配额、客户档案、成员管理等非输入发送链路。

不纳入范围仍必须保留现有发送保护；未接管不等于允许原文直发。

## 不可裁剪原则

1. 不允许把 Telegram 原生 composer 继续作为用户原文长期输入源。
2. 不允许为了快速实现回退到旧 native composer 主链路。
3. 不允许把 placeholder、clone、message wrapper 文本作为 sourceText。
4. 不允许在译文未 ready、翻译失败、状态不明、写入失败、send button 不可信时放行原生发送。
5. 不允许 Enter 与鼠标发送按钮使用两套不同业务规则。
6. 不允许只做视觉输入框而绕开 outgoing prepare / archive / echo reconciliation。
7. 不允许直接覆盖 Telegram 左右原生按钮、快捷工具区或消息列表。
8. 不允许用 `display: none` 删除 Telegram 原生 composer DOM。
9. 不允许未经授权扩大到 caption、edit、reply 复杂场景。
10. 不允许因主题适配修改 Telegram 账号设置或全局系统主题。

## 核心交互规则

### 输入规则

1. 用户输入、粘贴、编辑只进入 KT4 托管输入框。
2. Shift+Enter 在 KT4 托管输入框内换行。
3. IME 组合输入期间 Enter 只确认候选词，不触发发送。
4. 会话切换按 conversationId 保存和恢复托管草稿。
5. Telegram 原生 composer 默认保持空或保护态，不长期保存用户原文。
6. 如果检测到原生 composer 出现未授权原文，立即清空、阻断发送并记录诊断。

### 发送规则

1. 输入为空：不触发文本发送，保留 Telegram 原生空态按钮。
2. 输入非空：显示 KT4 托管发送按钮。
3. Enter 和 KT4 托管发送按钮调用同一个发送函数。
4. 尚无 ready 译文时，先进入 prepare 流程，而不是直接失败或原生发送。
5. prepare 成功后，把 host-approved `sendText` 短暂写入 Telegram 原生 composer。
6. 写入后必须校验 native composer 内容等于本次授权译文。
7. 设置一次性 replay guard。
8. 等待 Telegram 原生 send button 进入可发送状态后触发 native replay。
9. native replay 后按现有 echo reconciliation 绑定 clientMessageId 与平台 messageId。
10. 成功后清空托管输入框、译文状态和 native composer 残留。
11. 失败或被阻断时保留托管草稿，并显示可理解的失败状态。

### 主题规则

1. KT4 托管输入框、译文背景、语言胶囊、AI/翻译按钮、托管发送按钮必须跟随主窗口当前亮色/暗色状态。
2. 不通过修改 Telegram 账号设置来实现主题跟随。
3. 优先使用 KT4 runtime 注入的主题 class / CSS variable。
4. 当 Telegram 页面原生主题与主窗口主题短暂不同步时，KT4 托管 UI 以主窗口主题为准。
5. 颜色、边框、阴影、hover、disabled、loading 状态均必须覆盖亮色和暗色。

## 状态模型

| 状态 | 含义 | Enter 行为 | KT4 按钮行为 |
| --- | --- | --- | --- |
| `empty` | 托管输入为空 | 不发送 | 隐藏或禁用 |
| `typing` | 用户有原文输入 | 进入 prepare | 可点击进入 prepare |
| `preparing` | 翻译和发送预检中 | 阻断重复触发 | loading / 禁用 |
| `ready` | 有可发送译文 | 写入译文并授权发送 | 可点击发送 |
| `sending` | native replay 执行中 | 阻断重复触发 | loading / 禁用 |
| `failed` | 翻译或发送失败 | 保留草稿，允许重试 | 保留草稿，允许重试 |
| `sent` | 发送完成 | 回到 empty | 清空并隐藏 |

补充规则：状态不明确时按失败保护处理；连续 Enter、连续点击、重复注入只能产生一次 prepare / replay。

## 技术分层

### 托管输入层

1. 在 Telegram composer 区域挂载 KT4 托管输入行。
2. 动态测量 Telegram 原生输入区域、左右按钮槽、底部 composer 容器。
3. 托管输入框只覆盖文本输入区域，不覆盖 attach、emoji、voice、send、快捷工具。
4. 文本宽度不足时优先收窄输入框，不让按钮消失，不让文字竖排。
5. DOM 替换、会话切换、窗口缩放后重新测量和重绑。

### 原生 composer 层

1. 保留 `#editable-message-text` / `#message-input-text` 等 Telegram 原生 DOM。
2. 原生 composer 默认 pointer protected，不作为用户可交互输入源。
3. 只有授权发送阶段写入译文。
4. 写入后触发 Telegram 需要的 input/composition/change 事件，让原生 send button 正常切换。
5. replay 后或异常后清理 native composer。

### 发送门禁层

1. 复用现有 `outgoing.prepare` host pipeline。
2. 复用 archive draft/requested/completed/preflight/failed/sent 事实链。
3. 复用 echo reconciliation，但输入 sourceText 必须来自托管输入框。
4. replay guard 绑定本次 clientMessageId、sendText、conversationId 和一次性 token。
5. guard 不命中时所有原生发送路径均阻断。

### 保险层

1. document/window capture keydown 阻断未授权 Enter。
2. beforeinput `insertParagraph` / `insertLineBreak` 阻断编辑器直接发送路径。
3. 原生 send button click 阻断未授权鼠标路径。
4. native composer mutation 检测未授权文本并清理。
5. 重复注入时共享 guard 和诊断对象，避免多实例重复发送。

### 诊断层

1. 新增 `window.__kt4TelegramManagedComposerDebug`。
2. 新增或扩展 `window.__kt4ForceOutgoingSendProbe()`，返回托管输入状态。
3. 诊断字段至少包含：挂载状态、当前 conversationId、托管草稿长度、native composer 文本长度、sourceText 来源、prepare 状态、send button 状态、guard 状态、replay 次数、blocked 次数、echo match 状态、主题状态。
4. 自动化测试和 CDP 验证必须引用诊断字段，而不是只看截图。

## 与现有 Telegram 链路的兼容关系

1. 保留 `outgoing.prepare` 作为业务发送门禁，不把业务规则搬进页面脚本。
2. 保留 append-only archive 事实链，不新增页面端事实权威。
3. 保留 echo reconciliation 和 clientMessageId promotion。
4. 替换的只是“原文输入源”和“用户发送入口”，不是替换整个 Telegram adapter。
5. 现有 sourceText 清洗逻辑仍作为保险层，但主 sourceText 应来自托管输入框。
6. 当前真实 Telegram 验证里的 Saved Messages 成功发送路径，需要作为回归基线保留。

## 保护模式

进入条件：

1. 托管输入框挂载失败。
2. Telegram composer 容器定位失败。
3. native composer 定位失败。
4. native send button 不可信或无法触发。
5. prepare 失败、超时或返回不可信译文。
6. native composer 写入后校验不一致。
7. replay guard 不命中。
8. echo reconciliation 超时。

保护行为：

1. 阻断原生 Enter 和原生 send button。
2. 保留 KT4 托管草稿。
3. 清理 native composer 中未授权文本。
4. 输出诊断。
5. 显示简短提示：发送保护未就绪，请稍后重试。
6. 不回退为 Telegram 原生发送。

## 验收标准

1. 普通 Telegram 文本消息输入只进入 KT4 托管输入框。
2. 原文不长期进入 Telegram 原生 composer。
3. Enter 不会绕过翻译和发送门禁。
4. 点击 KT4 托管发送按钮不会绕过翻译和发送门禁。
5. 点击 Telegram 原生 send button 或触发原生 Enter，在 guard 不命中时被阻断。
6. 翻译成功时，平台实际发送内容是译文，不是原文。
7. 翻译失败、超时、状态不明时，不发送原文，并保留托管草稿。
8. 连续 Enter / 连续点击只产生一次有效 native replay。
9. 发送成功后 echo reconciliation 正常，archive 保留 sourceText、sendText、deliveredText 和 messageId。
10. 会话切换后草稿不串会话。
11. IME 候选词确认不会误发送。
12. 亮色/暗色下托管输入框、译文背景、语言胶囊和按钮一致。
13. 小宽度和窗口缩放下，输入框不覆盖 Telegram 左右按钮，文字不竖排。
14. 自动化测试覆盖主链路、异常链路、重复触发、DOM 替换、主题状态。
15. 真实 Telegram/CDP 验证覆盖至少一个成功发送和一个失败阻断场景。

## 质量门禁

1. 代码实现前必须先新增迭代计划，列出阶段、文件、验收、执行状态入口。
2. 长程执行前必须新增无人值守任务文档，记录断点恢复、阶段门禁、验证记录和禁止裁剪需求。
3. 每阶段必须更新执行状态，不允许只在最后补状态。
4. 自动化至少覆盖 Telegram runtime injection 相关测试。
5. 真实 CDP 验证不得只截图，必须读取 debug snapshot。
6. 打包前必须确认未修改 WhatsApp 既有托管输入闭环。
7. 发现与 Telegram caption/edit/reply 冲突时，先进入保护模式并记录，不扩范围修复。

## 风险与应对

| 风险 | 应对 |
| --- | --- |
| Telegram DOM 频繁替换 | 动态测量、MutationObserver 重绑、debug snapshot 记录版本 |
| native send button 异步出现 | 写入译文后短轮询等待，超时阻断 |
| sourceText 污染 | 主 sourceText 只读托管输入框，原生清洗仅兜底 |
| 重复注入导致重复发送 | 全局共享 guard、发送 token、replay lock |
| 主题不一致 | KT4 托管 UI 跟随主窗口主题变量，不改 Telegram 设置 |
| 小窗口布局挤压 | 安全区域测量，宁可收窄输入框，不覆盖按钮，不让文字竖排 |
| echo reconciliation 延迟 | 保留 pending echo 窗口和现有 promotion 机制，超时记录但不补发 |

## 锁定后执行建议

1. 下一步执行前先读取 `docs/telegram-managed-composer-iteration-plan-v1.md` 和 `docs/telegram-managed-composer-unattended-task-v1.md`。
2. 每个阶段开始前先更新长程任务文档的执行状态入口。
3. 实现顺序以迭代计划为准：现状证据与入口冻结、托管输入层、托管发送按钮、native transport handoff、保险层、诊断与测试、真实 Telegram/CDP 验证。
4. 未完成任一阶段门禁前，不进入打包发布。
