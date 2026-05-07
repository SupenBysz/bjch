# WhatsApp 引用态输入区遮挡修复需求方案 V1

状态：已锁定
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定迭代计划：`docs/whatsapp-composer-quote-overlay-avoidance-iteration-plan-v1.md`
长程执行文档：`docs/whatsapp-composer-quote-overlay-avoidance-unattended-task-v1.md`

## 1. 文档定位

本文档锁定 WhatsApp Web 对话输入区在引用 / 回复消息状态下，被客户端自定义译文区、AI 按钮和语言胶囊遮挡的问题修复需求。

本需求只处理 WhatsApp 运行时注入层的输入区布局避让，不调整翻译、AI、风控、发送、消息展示、Telegram 适配和客户语言策略等业务逻辑。

## 2. 问题基线

CDP 复核确认，WhatsApp 对话框处于引用消息状态时，原生引用预览块位于输入区上方，客户端自定义译文预览区和胶囊工具条会覆盖该引用预览。

已观测基线：

1. WhatsApp 页面：`https://web.whatsapp.com/`
2. 原生引用预览：约 `left 551, top 597, right 1083, bottom 656`
3. 客户端自定义译文预览：约 `left 595, top 608, right 1051, bottom 656`
4. 胶囊工具条：约 `top 576-602`
5. 结论：引用预览、译文预览和胶囊工具条存在真实视觉重叠，用户无法稳定阅读或操作引用区域。

## 3. 目标

1. WhatsApp 引用 / 回复消息时，原生引用预览必须完整可见，不被译文区、AI 按钮、语言胶囊遮挡。
2. 非引用状态保持现有 WhatsApp 自定义输入区体验，不引入视觉跳动或布局退化。
3. 附件、表情、语音、原生发送按钮和客户端发送逻辑不受影响。
4. 引用取消、切换会话、WhatsApp DOM 重建、页面热更新和页面重载后，避让状态必须自动恢复。
5. 在空间不足时允许进入紧凑模式，优先保证 WhatsApp 原生输入能力可用。

## 4. 范围冻结

### 4.1 本次包含

1. WhatsApp composer 运行时注入层引用态识别。
2. WhatsApp 自定义译文预览区和胶囊工具条的引用态避让。
3. `normal`、`quote-active`、`quote-active-compact` 三态布局模型。
4. DOM 变化、窗口尺寸变化、会话切换和引用取消后的状态恢复。
5. 单元测试、CDP 截图与 rect 重叠验证。

### 4.2 本次不包含

1. 不修改 Telegram 已完成的引用态避让逻辑。
2. 不改 WhatsApp 翻译生成、AI 生成、风控校验和发送链路。
3. 不改客户语言、默认语言、译文内容生成策略。
4. 不改消息列表译文展示。
5. 不新增平台级设置项。
6. 不重构输入框整体架构。

## 5. 状态模型

运行时应收口为统一状态函数：

```text
resolveWhatsAppComposerOverlayAvoidanceState(...)
```

状态定义：

1. `normal`：未检测到当前输入区引用 / 回复预览，沿用现有布局。
2. `quote-active`：检测到当前输入区引用 / 回复预览，译文区和胶囊工具条移动到不遮挡引用预览的位置。
3. `quote-active-compact`：空间不足或 WhatsApp DOM 形态无法稳定避让时，隐藏非关键译文装饰层，保留原生输入、附件、表情、语音和发送能力。

状态应写入稳定属性，交由 CSS 做呈现：

```text
data-kt4-whatsapp-composer-avoidance="normal|quote-active|quote-active-compact"
```

## 6. 识别规则

引用态识别必须限定在当前 composer 邻近区域，不允许扫描消息历史区后误判历史引用消息。

可组合使用以下信号：

1. 当前输入框父级、祖先、相邻节点和 composer 底部区域。
2. `aria-label`、`role`、`data-testid`、className、文本内容中的 quote / reply / quoted / reply-context / 引用 / 回复 等稳定语义。
3. 已观测 WhatsApp 引用预览节点结构。
4. 节点 rect 必须处于输入区附近，且在可视区内。

必须排除：

1. 消息历史中的引用消息。
2. 被隐藏、尺寸为 0、不可见或不在当前输入区附近的节点。
3. 旧会话残留节点。

## 7. 布局规则

1. `normal` 状态沿用现有 WhatsApp 输入区布局。
2. `quote-active` 状态下，译文预览区和胶囊工具条不得与原生引用预览 rect 相交。
3. 如上移后空间足够，优先将译文区和胶囊工具条移动到引用预览上方。
4. 如空间不足或移动后仍冲突，进入 `quote-active-compact`。
5. `quote-active-compact` 状态下，可以隐藏译文预览区和胶囊工具条，但不得隐藏或遮挡 WhatsApp 原生输入能力。
6. 所有状态切换应避免闪烁、抖动和永久隐藏。

## 8. 恢复规则

以下场景必须自动恢复并重新计算状态：

1. 用户取消引用。
2. 用户切换会话。
3. WhatsApp composer DOM 重建。
4. WhatsApp 热更新导致 class 变化。
5. 页面重载。
6. 窗口尺寸变化。
7. 译文区内容变化。

## 9. 验收标准

1. CDP 截图显示 WhatsApp 引用预览完整可见。
2. DOM rect 验证显示引用预览与自定义译文区 / 胶囊工具条无重叠；紧凑模式下则验证相关自定义层已隐藏。
3. 非引用状态输入区外观和操作保持既有体验。
4. 引用取消后状态恢复为 `normal`。
5. 附件、表情、语音、发送按钮不被遮挡。
6. 亮色 / 暗色主题均可读。
7. WhatsApp runtime 注入单测覆盖新增状态。
8. Telegram runtime 注入相关测试不回退。
9. `@kt4/desktop-main` 类型检查通过。
10. `git diff --check` 通过。

## 10. 风险与控制

1. WhatsApp DOM 结构可能变化：使用组合语义和 rect 限定，不绑定单一 class。
2. 小窗口空间不足：允许紧凑模式，优先保留原生输入能力。
3. 误判历史引用消息：识别范围限定在 composer 邻近区域。
4. 布局抖动：状态写入属性，CSS 负责呈现，避免多处直接改样式。
5. 与 Telegram 回归冲突：本次只改 WhatsApp 分支，保留 Telegram 测试门禁。

## 11. 后续迭代建议

1. 将 WhatsApp / Telegram 的 composer 避让能力抽象成跨平台 overlay avoidance helper。
2. 增加运行态诊断面板，显示当前 composer 状态和避让原因。
3. 沉淀更多 WhatsApp DOM 版本样本，降低后续平台更新风险。

## 12. 锁定结论

本方案业务闭环完整，识别、避让、恢复、验证链路清晰；范围收口在 WhatsApp 输入区布局避让，不超出本次需求边界。文档达到生产级可锁定方案标准。
