# 客户端输入框 AI 发送图标状态迭代计划 V1

状态：已锁定
创建日期：2026-05-10
最近修订日期：2026-05-10
锁定日期：2026-05-10

需求方案：`docs/desktop-composer-ai-send-visual-state-requirements-v1.md`
长程执行：`docs/desktop-composer-ai-send-visual-state-unattended-task-v1.md`
前置文档：

1. `docs/desktop-composer-translation-channel-selector-iteration-plan-v1.md`
2. `docs/desktop-ai-composer-assist-unattended-task-v1.md`
3. `docs/desktop-ai-composer-preview-send-sync-unattended-task-v1.md`

## Execution Status

当前阶段：`P5 已完成`
当前执行入口：`docs/desktop-composer-ai-send-visual-state-unattended-task-v1.md`

已完成：

1. 需求方案已锁定。
2. 迭代计划已制定并锁定。
3. 长程无人值守执行文档已创建并完成回链。
4. 长程任务已启动。
5. 已完成 Telegram / WhatsApp 发送按钮 AI 视觉状态结构化实现和单测断言补充。
6. 已完成 targeted 单测、应用构建、diff 检查和 Telegram CDP 验证。

下一步：

1. 等待用户体验确认。
2. 若用户打开 WhatsApp 页面，可补充真实 CDP 视觉 smoke。

阻塞项：

1. 无实现阻塞。
2. WhatsApp 当前未打开 CDP 页面，已采用 runtime 单测替代验证；真实页面 smoke 可后续补充。

最近一次验证：

1. 2026-05-10 已按锁定需求完成需求、迭代计划、长程执行三份文档。
2. 2026-05-10 已完成 P0-P5 实现与验证：`npm run test -w @kt4/desktop-main` 通过 224 项；`npm run build:apps` 通过；`git diff --check` 通过；Telegram CDP 显示 GPT 通道下发送按钮为 `is-ai-send is-gpt-send` 且挂载 AI 图标。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 接力执行者必须先阅读本节，再阅读需求方案和长程执行文档。
3. 发现需求、代码事实或运行态 CDP 证据冲突时，必须记录阻塞，不得自行裁剪。
4. 长程执行启动后，当前执行入口必须保持为长程执行文档路径。

## 迭代目标

在不改变翻译、发送、风控、扣量和原生输入框镜像链路的前提下，为 Telegram / WhatsApp 托管输入框发送按钮补齐 AI 发送视觉状态：

1. GPT 通道选中后，发送按钮立即显示 AI 发送图标。
2. GPT 默认翻译保持无上下文，仅对输入框原文润色翻译。
3. 右侧 AI 按钮成功生成 / 改写草稿后，发送按钮显示 AI 发送图标。
4. 普通通道下手动编辑 AI 草稿后，发送按钮恢复普通图标。
5. 视觉状态由结构化状态驱动，双平台一致。

## 范围约束

必须实现：

1. 发送按钮视觉状态的结构化决策。
2. `GPT 通道态 > AI 草稿来源态 > 普通通道态` 优先级。
3. GPT 通道切换后立即同步按钮图标。
4. 右侧 AI 按钮成功后同步草稿来源与按钮图标。
5. 普通通道手动编辑 AI 草稿后清除 `ai-context` 来源。
6. Telegram / WhatsApp 同步实现。
7. 亮色 / 暗色主题图标可辨识。
8. 单测和 CDP 验证。

禁止实现：

1. 自动发送。
2. 第二套发送链路。
3. 修改风控、扣量、翻译 provider 或服务端接口。
4. 把 GPT 默认翻译改成上下文翻译。
5. 把右侧 AI 按钮改成无上下文直译。
6. 通过 DOM 文本、译文文本或按钮文案猜测 AI 发送态。
7. 只修 Telegram 或只修 WhatsApp。

## 建议落点文件

运行时注入：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`

主进程 / 桥接相关：

1. `apps/desktop-main/src/conversation-translation-preview.ts`
2. `apps/desktop-main/src/local-persistence-runtime.ts`
3. `packages/contracts/src/translation.ts`
4. `packages/contracts/src/runtime-bridge.ts`

测试：

1. `apps/desktop-main/test/telegram-runtime-injection.test.js`
2. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
3. `apps/desktop-main/test/conversation-translation-preview.test.js`

说明：实际改动必须以 P0 审计结果为准，不得因计划列名而强行修改无关文件。

## 阶段计划

### P0. 状态入口审计与运行态基线

任务：

1. 确认 GPT 通道选择状态的当前存储位置。
2. 确认右侧 AI 按钮成功后当前草稿来源状态是否已有结构化标记。
3. 确认 Telegram 托管发送按钮 DOM、class、title 和图标渲染入口。
4. 确认 WhatsApp 托管发送按钮 DOM、class、title 和图标渲染入口。
5. 用 CDP 截图记录当前普通通道 / GPT 通道发送按钮视觉基线。

阶段门禁：

1. 必须以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为唯一源码。
2. 必须确认状态来源，不能只看按钮文案。
3. 必须记录 Telegram 和 WhatsApp 的实现入口；若 WhatsApp 无运行态目标页，必须记录替代验证策略。

验证：

1. 输出状态入口清单。
2. 输出按钮 DOM / class / title 基线。
3. 保存至少一份 Telegram CDP 截图或说明运行态阻塞。

### P1. 统一视觉状态模型

任务：

1. 定义发送按钮视觉状态：`normal`、`gpt-channel`、`ai-context-draft`。
2. 实现统一决策函数，优先级固定为 `gpt-channel > ai-context-draft > normal`。
3. 禁止从文本内容猜测状态。
4. 将决策结果映射为图标类型、title、aria-label 和 class。

阶段门禁：

1. GPT 通道态必须优先于 AI 草稿来源态。
2. 普通通道态不得误判为 AI 发送态。
3. 决策函数必须可单测。

验证：

1. 单测覆盖三种状态。
2. 单测覆盖优先级。
3. 单测覆盖普通通道下非 AI 草稿。

### P2. GPT 通道即时图标切换

任务：

1. 在 GPT 通道选择成功后立即触发送按钮图标刷新。
2. 输入框无内容时按钮隐藏逻辑保持不变，但下次显示时必须是 AI 发送图标。
3. GPT 通道下用户手动编辑不恢复普通图标。
4. 切回普通通道后按草稿来源重新计算按钮图标。

阶段门禁：

1. 不允许等待 AI 翻译成功后才切换 GPT 视觉态。
2. 不允许无内容时强制显示发送按钮。
3. 不允许切回普通通道后残留 GPT 图标。

验证：

1. 单测覆盖切换 GPT 后图标状态。
2. 单测覆盖 GPT 下手动编辑仍是 AI 图标。
3. 单测覆盖切回普通通道。

### P3. 右侧 AI 按钮草稿来源联动

任务：

1. 右侧 AI 按钮成功生成 / 改写后，将当前草稿来源标记为 `ai-context`。
2. 普通通道下 AI 草稿显示 AI 发送图标。
3. 普通通道下用户手动编辑 AI 草稿后清除 `ai-context` 来源。
4. GPT 通道下 AI 草稿来源不影响 GPT 优先级。
5. 发送完成、切换会话、切换语言、译文失效时重新计算状态。

阶段门禁：

1. 不允许 AI 请求失败后标记 AI 草稿来源。
2. 不允许普通通道手动编辑后继续显示 AI 发送图标。
3. 不允许清除 GPT 通道态。

验证：

1. 单测覆盖 AI 成功后图标。
2. 单测覆盖普通通道手动编辑清除来源。
3. 单测覆盖 GPT 通道下手动编辑仍显示 AI 图标。

### P4. 图标与主题适配

任务：

1. 补齐 AI 发送图标 SVG / CSS。
2. 普通发送图标保持现有视觉。
3. AI 图标在亮色、暗色下清晰可辨。
4. tooltip 分别为 `发送译文`、`AI 翻译发送`、`发送 AI 生成内容`。
5. Telegram / WhatsApp 图标尺寸、垂直居中和可点击区域保持一致。

阶段门禁：

1. 不允许使用文字“发”作为发送图标。
2. 不允许亮色或暗色下图标低对比。
3. 不允许按钮尺寸变化导致布局跳动。

验证：

1. 单测或源码断言覆盖图标 class / title。
2. CDP 截图覆盖 Telegram。
3. WhatsApp 可运行时必须 CDP 截图；不可运行时执行 runtime 单测替代验证。

### P5. 回归与双平台验证

任务：

1. 回归普通翻译发送按钮。
2. 回归 GPT 默认无上下文润色翻译。
3. 回归右侧 AI 上下文辅助。
4. 回归发送、风控、扣量、原生输入框镜像和 Enter 防误发不变。
5. 更新文档执行状态和验证记录。

阶段门禁：

1. 不允许只验证视觉不验证状态来源。
2. 不允许只验证一个平台。
3. 不允许跳过现有测试。

验证：

1. `npm run test:desktop-main`
2. `npm run type-check:packages`
3. `npm run type-check:apps`
4. `git diff --check`
5. CDP 截图 / 运行态证据归档。

## 质量门槛

1. 所有新增状态必须有单测覆盖。
2. Telegram / WhatsApp 逻辑必须一致。
3. GPT 默认翻译不得读取上下文。
4. 右侧 AI 按钮必须继续读取上下文。
5. 发送按钮视觉态不得影响实际发送链路。
6. 亮色 / 暗色下图标必须清晰。
7. 文档 Execution Status 必须随执行更新。

## 交付物

1. 代码改动。
2. 单测改动。
3. CDP 截图或替代验证记录。
4. 更新后的需求 / 计划 / 长程执行文档状态。
5. 构建或测试输出摘要。
