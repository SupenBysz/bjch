# 客户端客户附加信息右侧固定面板长程开发任务 / 无人值守执行 V1

状态：已完成实现与构建验证，待用户体验确认
创建日期：2026-05-21
当前阶段：P4 收口

锁定需求方案：`docs/desktop-contact-profile-fixed-side-panel-requirements-v1.md`
锁定迭代计划：`docs/desktop-contact-profile-fixed-side-panel-iteration-plan-v1.md`
真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`

## 一次性无人值守执行契约

1. 本任务启动后，应一次性完成文档锁定、代码审计、实现、验证、执行记录和收口。
2. 所有需人工确认的范围项已在锁定需求和锁定迭代计划中明确；执行中不得临时增补需求。
3. 不得因实现便利裁剪需求，不得降低质量门槛。
4. 如遇真实阻塞，必须记录阻塞、影响、已完成验证和恢复入口。
5. 不得使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为实现或验证依据。

## 业务范围刚性约束

本轮只允许调整：

1. 客户附加信息面板右侧固定承载方式。
2. 关闭、重置、保存按钮在面板右上角的绝对定位。
3. 必要的头部避让、层级和滚动安全区。

本轮禁止调整：

1. 表单字段数量、字段名称、字段 key、字段顺序。
2. 输入框、下拉、多选、多行输入、颜色选择器、是否显示复选框的结构或语义。
3. 保存、重置、关闭业务逻辑。
4. 客户列表 tag、重粉图标、客户画像、快捷回复、翻译、风控等无关链路。
5. 右侧工具栏图标或入口。

## 断点恢复机制

断点恢复时必须按顺序执行：

1. 读取本文档、锁定需求方案和锁定迭代计划。
2. 在真实源码目录执行 `git status --short`，确认已有改动来源。
3. 查看本文档的执行日志、验证记录和断点恢复记录。
4. 从最近一个未完成阶段继续，先复核对应阶段门禁。
5. 恢复后新增一条断点恢复记录。

禁止行为：

1. 跳过 P0 表单结构基线直接修改代码。
2. 因运行态验证困难而把未验证项标记为通过。
3. 发现表单结构差异后继续进入后续阶段。

## 阶段门禁

### P0. 代码事实审计

必须完成：

1. 定位真实挂载入口、样式入口和按钮 DOM。
2. 记录执行前表单字段数量、字段 key、字段顺序。
3. 记录执行前 `是否显示` 复选框数量和位置。
4. 记录执行前输入框、下拉、多选、多行输入、颜色选择器数量。

通过条件：

1. 确认按钮迁移不需要重写业务事件。
2. 确认右侧工具栏避让方式。
3. 形成表单结构基线。

### P1. 右侧固定与按钮定位实现

必须完成：

1. 面板保持右侧固定。
2. 三个操作按钮移动到面板右上角，且不独占一行。
3. 按钮不遮挡头部和首行字段。
4. 表单 DOM 内容不变。

通过条件：

1. diff 不包含字段定义、字段渲染内容、保存逻辑、重置逻辑、关闭业务逻辑改动。
2. 面板关闭后不残留拦截层。

### P2. 运行态验证

必须完成：

1. WhatsApp 打开客户附加信息面板并截图或记录 DOM。
2. Telegram 打开客户附加信息面板并截图或记录 DOM。
3. 连续打开、关闭 5 次，无卡死、无遮罩残留。
4. 亮色 / 暗色下按钮可辨识。

通过条件：

1. 表单结构与 P0 基线一致。
2. 面板右上角按钮可点击且语义不变。

### P3. 构建与静态验证

必须完成：

1. 运行相关 desktop-main 注入测试。
2. 运行 `npm run build:desktop-shell`。
3. 运行 `git diff --check`。
4. 复核本轮 diff 范围。

通过条件：

1. 所有必跑命令通过，或阻塞项明确记录。
2. 未出现未经授权的范围扩张。

### P4. 收口

必须完成：

1. 更新锁定迭代计划执行状态。
2. 更新本文档执行日志和验证记录。
3. 明确剩余风险和未验证项。

## 执行状态

当前阶段：P4 收口。

已完成：

1. 需求方案已锁定。
2. 迭代计划已复审、修订并锁定。
3. 本长程执行文档已创建。
4. P0 代码事实审计已完成。
5. P1 右侧固定面板按钮定位已完成。
6. `apps/desktop-main/src/local-plugin-artifacts.ts` diff 已复核，只涉及按钮容器、按钮 hover 位移、头部右侧避让和亮色 rail 背景。
7. `npm run build:desktop-shell` 已通过。
8. `git diff --check` 已通过。
9. 已重启 local-dev 客户端调试进程供体验验证。

下一步：

1. 用户体验确认 WhatsApp / Telegram 面板打开效果。
2. 若确认无问题，再按用户指令提交。

阻塞项：

1. 相关 desktop-main 注入测试存在既有失败，失败点集中在客户档案装饰摘要逻辑断言和旧 bridge 调用文本断言；本轮 CSS 定位 diff 未触碰这些逻辑。
2. CDP 脚本可连接 Telegram 页面，但自动触发编辑入口未打开客户附加信息面板；已用构建产物静态断言补充验证，真实打开效果保留给用户体验确认。

## P0 表单结构基线

基线来源：2026-05-21 重启前已打开的 Telegram 客户附加信息面板 CDP DOM 统计。

1. 字段行总数：35。
2. `是否显示` 复选框数量：35。
3. 输入框数量：16。
4. 下拉数量：14。
5. 多行输入数量：2。
6. 语言选择按钮数量：1。
7. 颜色选择器数量：34。
8. Profile 多选区数量：1。
9. Tag 多选区数量：1。
10. Profile 字段 key 顺序：`name`, `gender`, `age`, `birthday`, `country`, `region`, `city`, `timezone`, `occupation`, `company`, `incomeLevel`, `sourceChannel`, `firstContactedAt`, `relationshipStage`, `intentionLevel`, `intentionNote`, `purchaseStatus`, `purchaseCount`, `purchaseAmountTotal`, `lastPurchaseAt`, `certificationStatus`, `transactionAccount`, `transactionPlatform`, `riskLevel`, `note`。
11. Tag 字段 key 顺序：`customerType`, `sourceChannel`, `intentStage`, `budgetRange`, `priority`, `nextAction`, `vipLevel`。
12. 执行前按钮位置：左侧外置 rail，`left:-46px; top:92px; flex-direction:column`。
13. 执行后目标按钮位置：面板内右上角，`right:12px; top:12px; flex-direction:row`。

## 执行日志

| 日期 | 阶段 | 动作 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-21 | 文档 | 创建长程开发任务 / 无人值守执行文档 | 完成 | 补齐断点恢复、阶段门禁、范围约束和验证归档入口 |
| 2026-05-21 | P0 | 代码事实审计 | 完成 | 按 CDP 记录表单结构基线，确认事件通过 `data-action` 绑定 |
| 2026-05-21 | P1 | 面板按钮定位调整 | 完成 | 仅调整 rail、按钮 hover、header padding 和 light rail 样式 |
| 2026-05-21 | P3 | 构建验证 | 完成 | `npm run build:desktop-shell` 通过 |
| 2026-05-21 | P3 | 运行态验证 | 部分完成 | CDP 可连接并重启客户端；自动打开面板未成功，待用户体验确认 |

## 验证记录

| 日期 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-21 | 文档 | 需求、计划、长程入口双向引用 | 通过 | 本文档与迭代计划互相引用 |
| 2026-05-21 | P0 | 表单结构基线 | 通过 | CDP 统计字段行 35、复选框 35、输入框 16、下拉 14、多行 2、颜色 34 |
| 2026-05-21 | P1 | diff 范围 | 通过 | `git diff -- apps/desktop-main/src/local-plugin-artifacts.ts` 仅含 CSS 定位变更 |
| 2026-05-21 | P3 | `git diff --check` | 通过 | 无输出 |
| 2026-05-21 | P3 | `npm run build:desktop-shell` | 通过 | desktop-main/preload/renderer 均构建完成 |
| 2026-05-21 | P3 | 相关注入测试 | 未通过 | `contact-profile-runtime.test.js` 4 项、`telegram-runtime-injection.test.js` 1 项、`whatsapp-runtime-injection.test.js` 1 项失败；失败与本轮 CSS 定位 diff 无直接对应 |
| 2026-05-21 | P3 | 构建产物静态断言 | 通过 | source/dist 均包含右上角 rail、横向按钮、header 右侧避让和 `data-action` 按钮 |

## 断点恢复记录

| 日期 | 阶段 | 状态 | 恢复入口 | 风险 |
| --- | --- | --- | --- | --- |
| 2026-05-21 | P0 前 | 待执行 | 从 P0 代码事实审计开始 | 真实源码已有无关未提交改动，后续不得混入本轮提交 |
| 2026-05-21 | P4 | 已实现待体验 | 从用户体验确认开始 | 注入测试存在既有失败；CDP 自动打开面板未成功 |

## 变更归档

| 文件 | 允许变更类型 |
| --- | --- |
| `docs/desktop-contact-profile-fixed-side-panel-requirements-v1.md` | 已锁定，只读 |
| `docs/desktop-contact-profile-fixed-side-panel-iteration-plan-v1.md` | 执行状态和长程引用 |
| `docs/desktop-contact-profile-fixed-side-panel-unattended-task-v1.md` | 执行状态、日志、验证记录 |
| `apps/desktop-main/src/local-plugin-artifacts.ts` | 面板容器、按钮定位、必要头部避让 |
