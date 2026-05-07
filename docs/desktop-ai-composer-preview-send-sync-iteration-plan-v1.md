# 客户端 AI 译文按钮与原生输入同步迭代计划 V1

状态：已锁定
创建日期：2026-05-07
最近修订日期：2026-05-07
锁定日期：2026-05-07

需求方案：`docs/desktop-ai-composer-preview-send-sync-requirements-v1.md`
长程执行：`docs/desktop-ai-composer-preview-send-sync-unattended-task-v1.md`
前置长程执行：`docs/desktop-ai-composer-assist-unattended-task-v1.md`

## Execution Status

当前阶段：`P6 已完成 / 等待体验验收`
当前执行入口：`docs/desktop-ai-composer-preview-send-sync-unattended-task-v1.md`

已完成：

1. 已通过 CDP 查看 Telegram 真实界面。
2. 已确认并修复 AI 点击反馈异步等待导致的无反馈空窗风险。
3. 已确认并修复 Telegram 普通译文没有同步承载到原生输入框的问题。
4. 已确认并修复 Telegram 自定义发送按钮偏低问题。
5. 已完成译文区右侧 `AI -> loading -> send` 状态机实现。
6. 已补齐 `reply_suggest_translated_draft` 发送态、WhatsApp 替代验收门禁和普通翻译路径回归要求。
7. 需求方案、迭代计划和长程执行文档已锁定并完成回链。
8. 已完成 Telegram / WhatsApp runtime 单测覆盖。
9. 已完成类型检查、diff 检查、macOS Intel 目录包构建和客户端重启。
10. 已完成 Telegram CDP 运行态复验与证据归档。
11. 已完成 WhatsApp 替代验证与风险归档。

下一步：

1. 等待用户体验验收。
2. AI 服务可用后补充真实 AI 成功态 CDP smoke。

阻塞项：

1. 无未处理阻塞。
2. 当前环境 AI 服务不可用，已通过单测覆盖成功态并通过 CDP 验证 pending / 失败态。
3. 当前 CDP 无 WhatsApp 目标页，已按锁定计划完成 runtime 单测替代验证。

最近一次验证：

1. 2026-05-07 `npm run test:desktop-main` 通过，218 项测试通过。
2. 2026-05-07 `npm run type-check:packages` 通过。
3. 2026-05-07 `npm run type-check:apps` 通过。
4. 2026-05-07 `git diff --check` 通过。
5. 2026-05-07 `npm run package:mac:x64:dir` 通过，输出 `release/bjch-darwin-x64/宝金出海.app`。
6. 2026-05-07 Telegram CDP 确认普通译文 `previewText` 与原生输入 `nativeText` 一致。
7. 2026-05-07 Telegram CDP 确认原生输入框中心 `676`，自定义发送按钮中心 `676`，中心误差 `0px`。
8. 2026-05-07 Telegram CDP 确认 AI 点击 `80ms` 内进入 pending；AI 服务不可用时显示错误并退出 loading。
9. 2026-05-07 运行态证据归档：`tmp-ai-composer-preview-send-sync/telegram-ready-preview-send-sync.json/png`、`tmp-ai-composer-preview-send-sync/telegram-after-preview-send-sync.json/png`。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 接力执行者必须先阅读本节，再阅读需求方案。
3. 发现需求、代码事实或运行态 CDP 证据冲突时，必须记录阻塞，不得自行裁剪。
4. 长程执行文档创建后，必须把当前执行入口更新为长程执行文档路径。

## 迭代目标

在不改变 AI Composer 已锁定主能力的前提下，补齐译文区右侧按钮、原生输入框镜像、点击动效和 Telegram 对齐四个体验闭环：

1. AI 点击立即有反馈。
2. AI 成功后可清晰表达“发送 AI 生成内容”。
3. 译文内容同步镜像到原生输入框。
4. Telegram 自定义发送按钮与原生输入行对齐。

## 范围约束

必须实现：

1. `AI -> loading -> send` 状态机。
2. 点击后本地 pending 立即启动。
3. AI 成功且内容未改动时，译文区右侧按钮进入发送态。
4. 译文区右侧发送态按钮复用现有统一发送链路。
5. 当前有效发送内容镜像到平台原生输入框。
6. 原生输入事件补偿，使平台发送按钮形态同步。
7. Telegram 自定义发送按钮对齐修复。
8. 普通非 AI 翻译路径的原生镜像与发送行为回归。
9. 双平台自动化测试与 Telegram CDP 几何验证。

禁止实现：

1. 自动发送。
2. 第二套发送链路。
3. 绕过风控、日志、翻译缓存和发送保护。
4. 只用视觉假状态，不同步真实发送内容。
5. 只修 Telegram 而忽略 WhatsApp 同类状态机。
6. 扩展到 AI provider、配额、客服、风控、重粉检测等无关范围。

## 建议落点文件

运行时注入：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`

主进程和桥接：

1. `apps/desktop-main/src/index.ts`
2. `apps/desktop-preload/src/index.ts`
3. `packages/contracts/src/runtime-bridge.ts`
4. `packages/contracts/src/translation.ts`

测试：

1. `apps/desktop-main/test/telegram-runtime-injection.test.js`
2. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`

说明：实际改动必须以 P0 代码审计结果为准，不得因计划列名而强行修改无关文件。

## 阶段计划

### P0. 运行态证据与入口冻结

任务：

1. 记录当前 Telegram CDP 截图与 DOM rect 基线。
2. 冻结译文区右侧 `AI` 按钮事件入口。
3. 冻结底部翻译/发送按钮现有统一发送入口。
4. 冻结 prepared translation 缓存与发送复用路径。
5. 冻结 WhatsApp / Telegram 原生 composer 定位和托管输入框定位。
6. 标记 AI pending 当前发生在异步检查前还是之后。

阶段门禁：

1. 必须以 local-dev 最新源码为准。
2. 必须先看运行态界面和 CDP rect，不允许只看代码。
3. 必须确认译文区右侧发送态要复用哪一个现有发送入口。
4. 必须记录原生输入框镜像目标。

验证：

1. 保存 Telegram before 截图路径。
2. 保存 native composer、托管输入框、自定义发送按钮 rect。
3. 记录按钮入口函数和发送入口函数。

### P1. 即时 pending 与重复请求保护

任务：

1. 将本地 `ai_pending` 状态前置到点击事件同步阶段。
2. 可用性检查、上下文采集和请求发送在 pending 后执行。
3. 增加 in-flight guard，点击瞬间即阻止重复请求。
4. 请求失败、超时、过期、会话切换时可靠退出 pending。
5. pending 动效在暗色和亮色下均清晰可见。

阶段门禁：

1. 不允许等待 AI availability 后才显示 loading。
2. 不允许重复点击产生重复 AI 请求。
3. 不允许失败后按钮长期卡在 loading。

验证：

1. 单测覆盖 pending 先于异步可用性检查。
2. 单测覆盖重复点击只产生一次请求。
3. CDP 或运行态观察点击后 `100ms` 内可见动效。

### P2. 译文区按钮状态机

任务：

1. 定义按钮状态：`ai_ready`、`ai_pending`、`ai_failed`、`ai_send_ready`。
2. AI 成功且内容未改动时进入 `ai_send_ready`。
3. 用户修改输入、译文、语言或会话后恢复 `ai_ready`。
4. `ai_send_ready` 展示发送图标或短文案，tooltip 表达发送 AI 生成内容。
5. 按钮状态与 request fingerprint、prepared translation 和 mirror 状态绑定。
6. 区分 `refine_translate_result` 和 `reply_suggest_translated_draft` 两种可发送来源。
7. 普通非 AI 翻译只做原生镜像，不进入 `ai_send_ready`。

阶段门禁：

1. 不允许 AI 失败也显示发送态。
2. 不允许内容已改动仍显示发送态。
3. 不允许按钮视觉是发送，但内部仍触发 AI 请求。
4. 不允许 AI 草稿对应译文与当前草稿指纹不一致时显示发送态。
5. 不允许普通非 AI 翻译误显示为 AI 发送态。

验证：

1. 单测覆盖 AI 成功后进入发送态。
2. 单测覆盖 AI 草稿完成对应翻译后进入发送态。
3. 单测覆盖输入变更后恢复 AI 态。
4. 单测覆盖目标语言变更后恢复 AI 态。
5. 单测覆盖普通非 AI 翻译不进入 AI 发送态。
6. 单测覆盖发送态点击不再触发 AI 请求。

### P3. 原生输入框镜像同步

任务：

1. 新增或收口统一镜像函数：`syncNativeComposerMirror(...)`。
2. 将当前有效发送内容镜像到平台原生 composer。
3. Telegram contenteditable 写入后触发平台识别的输入事件。
4. WhatsApp transport composer 写入后触发平台识别的输入事件。
5. 清空、失效、切会话时清理原生镜像。
6. 镜像完成状态进入按钮状态机判断。

阶段门禁：

1. 镜像内容必须等于当前实际发送内容。
2. 镜像失败不得进入 `ai_send_ready`。
3. 镜像不得触发自动发送。
4. Enter 误发保护不得回退。
5. 不允许原生 composer 留下上一会话脏内容。

验证：

1. 单测覆盖普通译文镜像。
2. 单测覆盖 AI 译文镜像。
3. 单测覆盖 AI 草稿对应译文镜像。
4. 单测覆盖镜像清理。
5. CDP 验证 Telegram 原生 composer 文本长度与译文一致。
6. CDP 验证 Telegram 原生按钮进入发送态。

### P4. 发送链路复用

任务：

1. 译文区右侧发送态按钮点击时调用现有底部发送入口或等价统一函数。
2. 保持风控、日志、发送保护、草稿清理、状态清理链路一致。
3. 发送成功后退出 AI 发送态并清理镜像。
4. 发送失败时保留可恢复内容，并退出不可信发送态或显示短错误。
5. 普通非 AI 翻译仍走原有底部发送体验，除镜像同步外不得改变行为。

阶段门禁：

1. 不允许复制一份平台发送代码。
2. 不允许绕过 prepared translation 校验。
3. 不允许绕过风控和日志。
4. 不允许发送旧 AI 结果。

验证：

1. 单测覆盖译文区发送态按钮复用统一发送函数。
2. 单测覆盖发送成功后的状态清理。
3. 单测覆盖发送失败后的内容保留。
4. 回归底部发送按钮行为不变。
5. 回归普通翻译、手动输入和底部发送按钮路径不变。

### P5. Telegram 对齐修复

任务：

1. 基于 CDP rect 确认 Telegram 原生输入行高度、中心点和按钮位置。
2. 修正自定义发送按钮垂直定位。
3. 单行输入、多行输入、暗色、亮色下保持对齐。
4. 避免硬编码当前截图偏移，优先使用布局容器、CSS 变量或 runtime 测量。

阶段门禁：

1. 自定义发送按钮中心误差不得超过 `2px`。
2. 按钮底部不得超出原生输入行底部。
3. 不允许修复 Telegram 时破坏 WhatsApp 布局。

验证：

1. CDP 输出 after rect。
2. 截图确认视觉对齐。
3. 自动化或快照测试覆盖关键 class。

### P6. 自动化与运行态 smoke

任务：

1. 执行 `npm run test:desktop-main`。
2. 执行相关 type-check。
3. 执行 `git diff --check`。
4. 重新编译并启动 macOS Intel 客户端。
5. 使用 CDP 验证 Telegram。
6. WhatsApp 登录态可用时必须补真实 smoke。
7. WhatsApp 登录态不可用时，必须用 runtime probe + 单测替代验证 pending、镜像、按钮状态机，并在验证记录中归档未做真实 smoke 的风险。

阶段门禁：

1. 自动化失败不得进入体验验收。
2. 没有 CDP 截图和 rect，不得宣称 Telegram 对齐完成。
3. 没有原生镜像验证，不得宣称发送状态同步完成。
4. WhatsApp 不能只写“环境不可用”后跳过，必须有替代验证和风险归档。
5. 没有普通非 AI 翻译路径回归，不得关闭本轮任务。

验证记录：

1. 自动化命令与结果。
2. Telegram before/after 截图路径。
3. Telegram native composer / managed composer / send button rect。
4. AI 点击动效观察结果。
5. 原生镜像内容长度和发送按钮状态。
6. WhatsApp 真实 smoke 或替代验证结果。
7. 普通非 AI 翻译路径回归结果。

## 质量验收门槛

1. 需求方案锁定后才能进入实现。
2. 实现不得扩大到非目标模块。
3. 单测必须覆盖按钮状态机、pending 前置、原生镜像、发送链路复用。
4. CDP 必须覆盖 Telegram 对齐与原生镜像。
5. 回归必须覆盖 Enter 不误发。
6. 发送按钮和 `AI` 按钮在暗色、亮色下均可辨识。
7. 出现服务不可用、超时、上下文不足时，UI 不得卡死或误入发送态。
8. WhatsApp 若无法真实登录验证，必须完成替代验证并记录风险。
9. 普通翻译、手动输入、底部发送按钮路径必须明确回归通过。
