# WhatsApp 引用态输入区遮挡修复迭代计划 V1

状态：已锁定
创建日期：2026-05-07
最近更新日期：2026-05-07

锁定需求方案：`docs/whatsapp-composer-quote-overlay-avoidance-requirements-v1.md`
长程执行文档：`docs/whatsapp-composer-quote-overlay-avoidance-unattended-task-v1.md`

## 1. 计划目标

按已锁定需求完成 WhatsApp 引用 / 回复消息状态下的输入区遮挡修复，使原生引用预览不再被客户端自定义译文区、AI 按钮和语言胶囊覆盖。

本计划覆盖文档到实现的可接力执行路径；长程无人值守执行入口已补齐到 `docs/whatsapp-composer-quote-overlay-avoidance-unattended-task-v1.md`。

## 2. Execution Status

当前阶段：`P6 已完成`

启动许可：`已授权并执行`

已完成：

1. CDP 已确认 WhatsApp 引用态存在真实遮挡。
2. 需求方案已锁定。
3. 迭代计划已锁定。
4. 长程开发任务 / 无人值守执行文档已创建并回链。
5. P0-P6 已完成，代码、测试、CDP 验证、打包启动和文档回写已收口。

下一步：

1. 等待用户体验确认。
2. 如用户确认通过，可按用户指令提交客户端变更。

阻塞项：

1. 无。

最近一次验证：

1. 2026-05-07 `npm run type-check -w @kt4/desktop-main` 通过。
2. 2026-05-07 `npm run test:desktop-main -- telegram-runtime-injection` 通过，221 项通过。
3. 2026-05-07 `git diff --check` 通过。
4. 2026-05-07 `npm run package:mac:x64:dir` 通过，已启动 `release/bjch-darwin-x64/宝金出海.app`。
5. 2026-05-07 CDP after 验证：引用预览 rect `551,597,1083,656`，自定义译文 shell rect `551,545,1083,593`，状态 `quote-active`，宽度对齐且无垂直重叠。
6. 2026-05-07 CDP 附件菜单验证：附件菜单可见，未被自定义层遮挡。

## 3. 阶段计划

### P0 基线固化

状态：已完成

任务：

1. 使用 CDP 重新截取 WhatsApp 引用态输入区截图。
2. 记录引用预览、自定义译文预览、胶囊工具条的 rect。
3. 保存 before 证据，作为修复后对比基线。

门禁：

1. 必须能证明遮挡发生在当前 composer 区域。
2. 不允许只凭代码推断问题。

### P1 引用态检测

状态：已完成

任务：

1. 在 WhatsApp runtime 注入层新增 `resolveWhatsAppComposerOverlayAvoidanceState(...)`。
2. 限定检测范围为当前 composer 邻近区域。
3. 输出 `normal`、`quote-active`、`quote-active-compact` 三态。
4. 将状态写入 `data-kt4-whatsapp-composer-avoidance`。

门禁：

1. 不误判消息历史引用。
2. 引用取消后可恢复 `normal`。
3. DOM 重建后能重新计算。

### P2 布局避让

状态：已完成

任务：

1. 为 WhatsApp 自定义译文预览区和胶囊工具条增加引用态 CSS。
2. `quote-active` 状态优先上移避让引用预览。
3. 空间不足时进入 `quote-active-compact`，隐藏非关键自定义层。
4. 保留原生输入、附件、表情、语音和发送能力。

门禁：

1. rect 验证无重叠，或紧凑模式下自定义层已隐藏。
2. 非引用状态布局不回退。

### P3 状态恢复

状态：已完成

任务：

1. 接入 MutationObserver / resize / composer 重挂载后的状态刷新。
2. 覆盖引用取消、切换会话、页面热更新、页面重载和窗口尺寸变化。
3. 避免永久隐藏和状态残留。

门禁：

1. 引用取消恢复 `normal`。
2. 切换会话后不继承旧会话状态。
3. 不出现闪烁式反复跳变。

### P4 自动化测试

状态：已完成

任务：

1. 增加 WhatsApp runtime 注入单测。
2. 覆盖 normal、quote-active、quote-active-compact。
3. 覆盖历史引用误判排除。
4. 保留 Telegram runtime 注入回归测试。

门禁：

1. WhatsApp 新增测试通过。
2. Telegram 相关测试通过。
3. 类型检查通过。

### P5 CDP 验证

状态：已完成

任务：

1. 在真实 WhatsApp 页面复现引用态。
2. 截取 after 截图。
3. 对比 rect，验证引用预览不被遮挡。
4. 验证附件菜单、表情、语音、发送按钮不被遮挡。
5. 验证亮色 / 暗色主题可读。

门禁：

1. 必须有截图或明确替代验证记录。
2. 必须有 rect overlap 结论。

### P6 收口

状态：已完成

任务：

1. 运行 `npm run type-check -w @kt4/desktop-main`。
2. 运行 WhatsApp / Telegram runtime 注入测试。
3. 运行 `git diff --check`。
4. 回写执行状态和验证记录。
5. 如需要体验验证，同步更新运行包。

门禁：

1. 所有质量检查通过。
2. 文档状态和验证记录完整。
3. 无未说明的范围外改动。

## 4. 质量验收门槛

1. 引用态不遮挡。
2. 非引用态不回退。
3. 引用取消自动恢复。
4. 原生输入能力不被遮挡。
5. 附件菜单不被胶囊或译文层遮挡。
6. 亮色 / 暗色主题可读。
7. WhatsApp 单测覆盖新增状态。
8. Telegram 回归测试通过。
9. 类型检查通过。
10. `git diff --check` 通过。

## 5. 对现有功能影响约束

1. 不修改翻译调度接口。
2. 不修改 AI 生成接口。
3. 不修改风控校验。
4. 不修改发送保护。
5. 不修改 Telegram 行为。
6. 不修改消息列表译文展示。
7. 不修改客户语言策略。

任何超出以上约束的变更，必须重新进入需求评审，不得在本计划内直接实现。

## 6. 可接力说明

执行者接力时必须先读：

1. 本文档。
2. `docs/whatsapp-composer-quote-overlay-avoidance-requirements-v1.md`
3. `docs/whatsapp-composer-quote-overlay-avoidance-unattended-task-v1.md`
4. `docs/whatsapp-managed-composer-input-row-layout-send-button-iteration-plan-v1.md`
5. `docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`

执行前必须确认：

1. 当前源头为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 不使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发依据。
3. 当前工作树无需要回避的无关改动，或已明确只改本需求文件范围。

## 7. 锁定结论

本迭代计划与原需求一致，阶段拆分可接力，范围受控，对现有功能无预期外破坏，质量门槛明确，并补齐执行状态入口。文档达到可正式锁定迭代计划标准。
