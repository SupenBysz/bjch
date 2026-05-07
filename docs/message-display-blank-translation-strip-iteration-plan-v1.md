# 消息译文空白绿条修复迭代计划 V1

## 文档状态

- 状态：已锁定
- 创建日期：2026-05-07
- 锁定日期：2026-05-07
- 适用仓库：kt4-desktop-client
- 适用范围：WhatsApp / Telegram 消息区默认译文展示层
- 问题来源：客户反馈“部分消息无法或无需翻译时，会出现空白绿色译文条”
- CDP 证据：已在 WhatsApp 当前页面复现 `state=skipped` 空译文节点仍保留绿色背景和 12px 占位
- 长程任务文档：`docs/message-display-blank-translation-strip-unattended-task-v1.md`
- 执行状态入口：本文档「执行状态入口」章节

## 背景

客户端在社交 Web 消息区会自动为可见消息渲染 KT4 译文层。该译文层用于展示客户消息的中文译文，或展示业务员已发送译文对应的原始可读内容。

当前 WhatsApp 页面中，当消息无需翻译、译文为空、或翻译结果应被跳过时，运行态会生成或保留 KT4 译文节点。虽然业务状态是 `skipped`，但节点样式存在 `display: block !important`，覆盖了代码设置的 `hidden=true` 和 `style.display='none'`，导致空节点仍占位，并显示绿色宿主背景。

这会造成两个直接问题：

1. 用户看到没有内容的绿色横条，误以为译文加载失败或界面异常。
2. 消息列表布局被无意义占位撑开，降低阅读体验。

## 已核实问题

CDP 在 WhatsApp 当前页面读取到的关键状态：

1. 存在多个 `.kt4-whatsapp-message-display-translation` 节点。
2. 空白节点状态为 `state=skipped`。
3. 跳过原因为 `reason=same_language_or_same_text`。
4. 文本为空，`textNodeText=""`。
5. 节点 `hidden=true`，但计算样式仍为 `display:block`。
6. 内部 host 背景为 `rgb(0, 204, 94)`。
7. 可见区域仍有约 12px 高度。

初步结论：问题不是翻译服务返回异常，而是消息译文展示层没有把“无有效译文”统一收口到“无节点、不占位、不可见”。

## 目标

1. 没有有效译文时，不显示绿色译文背景。
2. 无需翻译、空译文、待翻译但无展示文案、同语种或同文本跳过时，不创建可见译文条。
3. 已存在的空译文条必须被移除或彻底隐藏，不保留占位高度。
4. 有效译文继续正常展示，保留绿色背景、AI 重翻按钮、翻译通道标识。
5. 修复范围只收口消息区默认译文展示层，不影响输入框上方译文预览、发送按钮、AI composer、发送拦截和风控链路。

## 范围边界

### 本次纳入

1. WhatsApp 消息区译文条渲染状态收口。
2. Telegram 消息区译文条的同类防御性收口。
3. 统一有效译文判断函数。
4. `ready` 空文本、`skipped`、空 `pending` 的隐藏和清理策略。
5. CDP 可见性诊断和截图验证。
6. 自动化测试覆盖空译文不展示。

### 本次不纳入

1. 不重构翻译服务。
2. 不调整翻译语言策略。
3. 不改变消息归档模型。
4. 不改变配额扣费逻辑。
5. 不改变输入框上方译文预览和 AI composer 行为。
6. 不新增用户设置项。
7. 不改变正常译文条的视觉设计。
8. 不做历史消息全量回填或清洗。

## 核心规则

### 有效译文定义

译文必须同时满足：

1. 状态为 `ready`。
2. 展示文本经过规范化后非空。
3. 展示文本不是纯空白、不可见字符、控制字符。
4. 展示文本不是业务判定应跳过的同语种或同文本占位。

不满足上述条件的结果一律视为“无有效译文”。

### 渲染规则

1. `ready + 有效译文`：展示译文条。
2. `ready + 空文本`：降级为 skipped，并移除译文节点。
3. `skipped`：移除译文节点，不占位。
4. `pending + 空文案`：不展示译文节点，不占位。
5. `pending + 明确加载文案`：仅在产品确认需要时展示；本次默认不展示空绿条。
6. `failed`：保留失败提示，但必须有失败文案，不允许空失败条。
7. 节点隐藏不能只依赖 `hidden` 或 inline `display:none`，因为平台样式和 KT4 样式里存在 `!important` 覆盖风险。

## 技术方案

### P0：证据归档与入口确认

状态：已完成现状核实，待写入执行记录。

任务：

1. 归档 CDP 读取结果。
2. 归档 WhatsApp 截图。
3. 确认问题入口：
   - `renderWhatsAppMessageDisplayTranslationSlot(...)`
   - `applyWhatsAppMessageDisplayTranslationResults(...)`
   - WhatsApp 译文条 CSS
4. 确认 Telegram 对应入口：
   - `renderMessageDisplayTranslationSlot(...)`
   - `applyMessageDisplayTranslationResults(...)`

验收：

1. 能说明空白绿条来自 `skipped` 空节点可见。
2. 能说明 `display:block!important` 覆盖隐藏状态。
3. 明确不把问题归因到翻译服务。

### P1：统一有效译文判断

目标：把“是否允许显示译文条”从散落条件收口成统一函数。

任务：

1. 新增运行态工具函数，例如：
   - `normalizeMessageDisplayText(value)`
   - `hasEffectiveMessageDisplayText(value)`
   - `shouldShowMessageDisplayTranslation(state, text)`
2. WhatsApp 和 Telegram 共用同一判断语义。
3. 对不可见字符、空白字符、空 HTML 文本做归一化。

验收：

1. 空字符串、空白字符串、仅不可见字符都返回不可展示。
2. `ready` 空文本不会进入可见态。
3. 现有正常译文文本不受影响。

### P2：WhatsApp 渲染收口

目标：彻底消除 WhatsApp 空白绿色译文条。

任务：

1. `renderWhatsAppMessageDisplayTranslationSlot(...)` 遇到 `skipped` 时直接移除 slot。
2. `pending` 且没有展示文案时不创建 slot。
3. `ready` 但文本无效时移除 slot，并记录 `reason=no_effective_translation`。
4. 清理已存在空节点，避免会话打开后继续保留旧状态。
5. 增加 session/fingerprint 级 skipped suppress 记录，slot 被移除后仍能短路同一消息的重复请求，避免反复创建、反复移除。
6. CSS 增加防御规则：
   - skipped 节点不可见
   - 空文本节点不可见
   - host 在 skipped 状态不显示背景
7. 优先以 DOM remove 作为主收口，CSS 仅做兜底。

验收：

1. WhatsApp CDP 中可见译文节点必须是 `state=ready` 且文本非空。
2. `state=skipped` 节点不在 DOM 中，或计算样式不可见且无占位。
3. 视觉截图中不再有空白绿色横条。
4. 正常译文仍展示绿色背景和 AI 按钮。
5. 同一 skipped 消息不会进入重复请求、重复创建、重复移除循环。

### P3：Telegram 防御性收口

目标：保持 Telegram 和 WhatsApp 语义一致，避免同类问题回归。

任务：

1. Telegram `renderMessageDisplayTranslationSlot(...)` 对空 ready 文本降级隐藏或移除。
2. skipped 状态清理文本和可见状态。
3. 保留当前 `display:none!important` 兜底规则。
4. 确保清理逻辑不破坏 Telegram bubble tail 对齐。

验收：

1. Telegram 空译文不展示。
2. Telegram 正常译文继续显示。
3. 无新增 tail 错位、气泡宽度异常、消息观察误识别。

### P4：状态与诊断增强

目标：后续再出现空白条时能快速定位。

任务：

1. 扩展运行态诊断，输出：
   - visibleTranslationCount
   - hiddenTranslationCount
   - skippedRemovedCount
   - emptyReadySuppressedCount
   - blankVisibleCount
2. CDP probe 增加空译文节点扫描能力。
3. 仅在调试诊断中记录，不增加用户可见文案噪音。

验收：

1. 诊断能直接发现 `blankVisibleCount=0`。
2. 诊断不影响业务功能。

### P5：自动化测试

目标：把“空白译文条不可见”固化为测试门槛。

任务：

1. WhatsApp runtime injection 测试：
   - skipped 结果不创建可见节点。
   - ready 空文本不展示。
   - pending 空文案不展示。
   - ready 有效译文正常展示。
2. Telegram runtime injection 测试：
   - skipped 不展示。
   - ready 空文本不展示。
   - 正常译文不受影响。
3. 如现有测试环境难以验证真实 computed style，至少验证 DOM 节点不存在或具备不可见状态。

验收：

1. `npm run test:desktop-main -- whatsapp-runtime-injection telegram-runtime-injection` 通过。
2. 若涉及类型变更，`npm run type-check:apps` 通过。
3. 无 snapshot 噪音。

### P6：真实页面 CDP 验证

目标：用真实 WhatsApp / Telegram 页面完成最终闭环。

任务：

1. 打开 WhatsApp 当前会话。
2. 使用 CDP 扫描 KT4 译文节点。
3. 确认可见节点满足：
   - `state=ready`
   - 文本非空
   - 没有 `blankVisible=true`
4. 截图确认消息区没有空白绿色横条。
5. Telegram 做同样扫描。
6. 固定记录验证字段：
   - 页面 URL 或脱敏会话标识
   - `visibleTranslationCount`
   - `blankVisibleCount`
   - 可见 ready 节点数
   - skipped 移除或隐藏数量
   - 截图路径

验收：

1. WhatsApp `blankVisibleCount=0`。
2. Telegram `blankVisibleCount=0`。
3. 正常译文条仍可见。
4. 输入框上方译文预览、AI 按钮、发送按钮不回归。

## 执行状态入口

| 阶段 | 状态 | 负责人 | 验收记录 |
| --- | --- | --- | --- |
| P0 证据归档与入口确认 | 已完成 | Codex | CDP 读到 WhatsApp skipped 空节点仍有绿色 host 背景；问题入口确认；不需要后端改动 |
| P1 统一有效译文判断 | 已完成 | Codex | 已新增 WhatsApp / Telegram 有效译文规范化与非空判断，覆盖不可见字符和空白文本 |
| P2 WhatsApp 渲染收口 | 已完成 | Codex | skipped、空 ready、空 pending 不再保留可见 slot；已增加 fingerprint suppress 防抖与 CSS 兜底 |
| P3 Telegram 防御性收口 | 已完成 | Codex | Telegram 同步收口空 ready、skipped、空 pending；保留正常译文和 bubble tail 路径 |
| P4 状态与诊断增强 | 已完成 | Codex | 已补齐 visible/hidden/skippedRemoved/emptyReadySuppressed/blankVisible 诊断字段 |
| P5 自动化测试 | 已完成 | Codex | `npm run type-check -w @kt4/desktop-main` 通过；`npm run test:desktop-main -- whatsapp-runtime-injection telegram-runtime-injection` 通过，220/220 |
| P6 真实页面 CDP 验证 | 已完成 | Codex | WhatsApp `blankVisibleCount=0`、空白可见节点 0、skipped 可见节点 0；Telegram 当前页空白可见节点 0；截图路径已归档到长程任务文档 |

## 质量门槛

1. 不允许用“空格占位”“透明背景占位”替代真正隐藏。
2. 不允许修复 WhatsApp 时破坏正常译文展示。
3. 不允许影响托管输入框、译文预览、AI composer 和发送保护。
4. 不允许把 skipped 状态作为用户可见提示。
5. 不允许新增用户可见解释文案。
6. 必须有自动化测试和真实 CDP 截图验证。
7. 必须保留问题定位诊断，便于后续排查。

## 风险点

1. WhatsApp 原生 DOM 类名经常变化，slot 查找和 native text block 查找要保持保守。
2. 直接 remove slot 可能影响 `shouldRequest` 对 skipped 状态的短路，需要通过 fingerprint 或本地状态避免重复请求抖动。
3. Telegram 气泡 tail 依赖译文层位置，清理 skipped slot 时不能留下 tail 残留。
4. 如果 pending 完全不展示，慢翻译场景可能少了“正在翻译”感知；本需求优先解决空白绿条，后续可另行设计轻量 loading。

## 后续迭代建议

1. 把消息区译文展示层抽成平台无关状态机，WhatsApp / Telegram 只负责 DOM 适配。
2. 增加“消息区译文展示健康检查”调试面板，输出空节点、重复节点、错位节点数量。
3. 后续如要展示 pending，使用非绿色、非气泡的细粒度 loading，不复用 ready 译文背景。
