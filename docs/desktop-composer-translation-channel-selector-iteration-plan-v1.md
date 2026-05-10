# 客户端输入框译文通道选择器迭代计划 V1

状态：已锁定
创建日期：2026-05-10
最近修订日期：2026-05-10
锁定日期：2026-05-10

需求来源：本轮会话确认的“译文前置图标点击切换翻译通道，选择 GPT 后输入框原文默认使用 AI 翻译”需求。
关联文档：

1. `docs/local-translation-provider-integration-plan-v1.md`
2. `docs/desktop-ai-composer-assist-iteration-plan-v1.md`
3. `docs/desktop-ai-composer-preview-send-sync-iteration-plan-v1.md`
4. `docs/desktop-ai-composer-dispatch-quota-send-gate-unattended-task-v1.md`

长程执行：`docs/desktop-composer-translation-channel-selector-unattended-task-v1.md`

## Execution Status

当前阶段：`P6 阻塞 / 待重启运行态复验`
当前执行入口：`docs/desktop-composer-translation-channel-selector-unattended-task-v1.md`

已完成：

1. 已确认“译文”前置图标的定位应从静态通道标识升级为翻译通道选择入口。
2. 已确认选择 GPT 通道后，输入框有原文时默认走 AI 润色翻译，不携带会话上下文。
3. 已确认右侧 AI 按钮继续承担一次性 AI 辅助能力，不与通道选择职责混用。
4. 已确认本计划需要同时覆盖 Telegram 和 WhatsApp 托管输入框。
5. 已完成迭代计划复审，确认达到可锁定标准。
6. 已锁定迭代计划。
7. 已创建长程开发任务 / 无人值守执行文档。
8. 已完成通道模型、偏好持久化、双平台菜单选项、GPT input-only 请求链路和主进程上下文串联。
9. 已完成自动化验证与完整构建。

下一步：

1. 在已重启的 local-dev 客户端中打开有效 Telegram 会话和 WhatsApp 会话。
2. 使用 CDP 复验真实 UI。
3. 复验通过后完成最终文档收口与提交前检查。

阻塞项：

1. 无实现阻塞。
2. 客户端已重启到新构建进程，但 Telegram target 未进入有效会话，译文预览 shell 未挂载。
3. 当前 CDP 未看到 WhatsApp Web target，WhatsApp 真实运行态需打开后补验。

最近一次验证：

1. 2026-05-10 已从源码确认 Telegram / WhatsApp 译文预览均存在 `forward-provider`、`panel-provider`、`provider-menu`、`ai-context` 运行时状态。
2. 2026-05-10 已确认当前 provider menu 主要基于 `availableLocalProviders`，还不是面向“普通翻译 / GPT 翻译”的统一通道菜单。
3. 2026-05-10 已确认 AI provider 已进入 translation preview 请求路径，但当前更多由右侧 AI 行为驱动，缺少作为持久默认无上下文润色翻译通道的产品闭环。
4. 2026-05-10 复审确认：需求一致、范围可控、可接力、质量门槛明确、执行入口已补齐。
5. 2026-05-10 已创建长程执行文档并完成回链。
6. 2026-05-10 已通过 `npm run type-check:packages`。
7. 2026-05-10 已通过 `npm run type-check:apps`。
8. 2026-05-10 已通过 `npm run test:desktop-main`，224 pass / 0 fail。
9. 2026-05-10 已通过 `npm run build:desktop-shell`。
10. 2026-05-10 已通过 `git diff --check`。
11. 2026-05-10 已重启客户端，主进程 PID `14003`。
12. 2026-05-10 CDP 在线；Telegram target 存在但未进入有效会话，WhatsApp target 不存在；已在长程执行文档记录 P6 阻塞。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 接力执行者必须先阅读本节，再阅读“迭代目标”和“阶段计划”。
3. 若代码事实、已锁定 AI 发送链路或服务能力与本计划冲突，必须记录阻塞，不得自行裁剪需求。
4. 长程执行文档创建后，必须把当前执行入口更新为长程执行文档路径。

## 迭代目标

将输入框上方译文区域中“译文”前面的通道图标升级为可点击的翻译通道选择器。用户可在菜单中选择普通翻译通道或 GPT 通道；选择 GPT 后，输入框每次有原文时，译文预览默认使用 AI 对输入框内容做润色翻译，而不是再要求用户点击右侧 AI 按钮。

目标闭环：

1. 图标能表达当前译文通道，并可点击打开菜单。
2. 菜单至少支持普通翻译和 GPT 翻译两个通道。
3. GPT 通道选中后，输入框有内容时默认走 AI 润色翻译。
4. 空输入不会自动生成回复，仍由右侧 AI 按钮触发“组织最优回复”。
5. 发送继续复用现有 prepared translation、风控、配额、原生输入镜像和发送保护链路。
6. Telegram / WhatsApp 表现一致。

## 关键定义

普通翻译通道：

1. 当前已选本地 provider，例如 Google。
2. 可继续显示具体 provider 名称和图标。
3. 使用现有普通译文预览链路。

GPT 通道：

1. 面向输入框原文的默认 AI 润色翻译通道。
2. 仅处理输入框当前文本，不携带会话上下文，允许润色表达后翻译，不生成回复。
3. 可复用现有 AI dispatch 能力，但请求语义必须是 input-only refine translate；若实现期继续沿用 `ai-context` provider id，也必须保证 `contextMessages` 为空或不参与提示词。
4. 输入为空时不自动生成回复。
5. 右侧 AI 按钮仍可触发“上下文润色翻译 / 生成回复草稿”等一次性辅助动作。

通道偏好：

1. 属于业务员在当前客户端的译文预览偏好。
2. 不写入客户档案。
3. 不修改客户默认语言、目标语言或建档逻辑。
4. 必须跨 Telegram / WhatsApp 生效；若现有设置只能分平台持久化，必须作为阻塞记录并等待重新确认，不得自行降级为单平台偏好。

## 范围约束

必须实现：

1. “译文”前置图标可点击，并打开通道菜单。
2. 菜单显示当前通道，并支持切换普通翻译 / GPT 翻译。
3. GPT 通道选中后，输入框有内容时默认请求 AI 润色翻译。
4. 普通通道选中后，输入框有内容时继续走当前普通 provider。
5. 通道切换后立即刷新当前译文预览。
6. 通道选择状态持久化到业务员客户端偏好。
7. prepared translation 指纹必须包含通道，避免普通译文和 GPT 译文互相复用。
8. 原生输入框镜像必须同步当前有效译文。
9. 右侧 AI 按钮职责保持独立，不再承担默认通道切换语义。
10. 亮色 / 暗色主题下菜单、图标、选中态、禁用态均清晰可见。
11. Telegram / WhatsApp 双平台自动化测试和 CDP 运行态检查。

禁止实现：

1. 自动发送。
2. 自动生成空输入回复。
3. 绕过风控、配额、发送校验或原生输入镜像。
4. 修改客户语言、客户档案或默认目标语言。
5. 新增后台通道管理、AI 余额结算或模型配置页面。
6. 把右侧 AI 按钮和前置通道图标合并成一个混合入口。
7. 引入多候选翻译、批量翻译或消息列表翻译改造。

## 建议落点文件

运行时注入：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`

译文预览与 provider：

1. `apps/desktop-main/src/conversation-translation-preview.ts`
2. `apps/desktop-main/src/index.ts`
3. `apps/desktop-preload/src/index.ts`
4. `packages/contracts/src/translation.ts`
5. 与当前 provider selection / preferences bridge 相关的 contracts 文件。

测试：

1. `apps/desktop-main/test/telegram-runtime-injection.test.js`
2. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
3. `apps/desktop-main/test/conversation-translation-preview.test.js`

说明：实际改动必须以 P0 代码审计结果为准，不得因计划列名强行修改无关文件。

## 阶段计划

### P0. 现状审计与入口冻结

任务：

1. 冻结 Telegram / WhatsApp 当前 `forward-provider`、`panel-provider`、`provider-menu` DOM 与事件入口。
2. 冻结当前普通 provider 切换入口和持久化能力。
3. 冻结 `translationPreviewActiveProvider`、AI 无上下文润色翻译请求、prepared translation 和原生输入镜像链路。
4. 确认右侧 AI 按钮状态机与发送态依赖，避免职责冲突。
5. 确认当前 provider menu 是否只支持 local provider。

阶段门禁：

1. 必须以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 最新源码为准。
2. 必须同时检查 Telegram 和 WhatsApp。
3. 不允许只改视觉，不确认发送链路中的 provider 指纹。

验证：

1. 记录两个平台的通道 DOM 入口。
2. 记录当前 provider 切换 IPC / bridge。
3. 记录 AI 无上下文润色翻译请求入口和发送复用入口。

### P1. 通道模型与偏好契约

任务：

1. 定义统一通道枚举：`local-provider`、`gpt-input-refine-translate`；若实现期复用既有 `ai-context` provider id，必须在类型和注释中明确本通道语义是无上下文润色翻译。
2. 定义菜单选项结构：图标、标题、短说明、是否可用、当前选中态。
3. 将普通翻译具体 provider 作为 `local-provider` 下的当前 provider 展示。
4. 定义通道偏好持久化字段，例如 `composerTranslationChannel`。
5. 定义通道偏好的读取顺序：持久化偏好 > 运行时状态 > 默认普通翻译。
6. 定义不可用策略：GPT 服务不可用时显示不可用或失败提示，不自动静默切回普通翻译。

阶段门禁：

1. 不允许把 GPT 通道写入客户档案。
2. 不允许把 GPT 通道混入普通 local provider fallback 链。
3. 不允许丢失普通 provider 的现有切换能力。
4. 不允许降级为仅 Telegram 或仅 WhatsApp 生效的单平台偏好。

验证：

1. 类型检查覆盖通道枚举。
2. 单测覆盖默认值、持久化值、非法值回退。
3. 单测覆盖 GPT 不可用时不静默切换。

### P2. 前置图标菜单交互

任务：

1. 将“译文”前置图标升级为可聚焦按钮或等价可访问入口。
2. 点击图标打开通道菜单。
3. 菜单展示普通翻译和 GPT 翻译。
4. 菜单项选中后关闭菜单、更新图标、更新 tooltip、刷新译文。
5. 当前已有 `panel-provider` 若仍保留，必须委托到同一个菜单，不能形成两个不同通道入口。
6. 菜单位置不得遮挡输入、附件菜单、引用消息或发送按钮。
7. 菜单支持 Esc、外部点击关闭。

阶段门禁：

1. 不允许出现两个互相独立的 provider 菜单。
2. 不允许只在 Telegram 生效。
3. 不允许菜单被平台 Web 层级遮挡。

验证：

1. 单测覆盖图标点击打开菜单。
2. 单测覆盖选择 GPT 后 UI 标识更新。
3. 单测覆盖选择普通翻译后 UI 标识恢复。
4. CDP 截图验证 Telegram / WhatsApp 菜单位置与主题。

### P3. GPT 默认无上下文润色翻译执行链路

任务：

1. 输入框有内容且当前通道为 GPT 时，译文预览默认使用 AI 无上下文润色翻译。
2. 输入框为空时不触发自动回复生成。
3. GPT 默认请求不得携带会话上下文，不得复用右侧 AI 按钮的上下文 `refine_translate` / `reply_suggest` 模式。
4. GPT 默认请求允许对输入框文本做表达润色，但润色依据只能来自输入框当前文本本身。
5. 复用现有 preview debounce / latest-only 取消逻辑；若不足，补齐防抖和过期响应丢弃。
6. 对相同输入、目标语言和通道的未变化请求做缓存或去重，避免输入过程重复消耗字符额度。
7. 发送准备缓存记录 provider、AI request fingerprint、translation id、计量信息。
8. 当前输入、会话、目标语言、通道变化时清理旧结果。
9. GPT 失败时展示短错误文案，并允许用户切回普通翻译。

阶段门禁：

1. 不允许每次按键无防抖地请求 AI。
2. 不允许 GPT 译文失败后继续使用上一条译文发送。
3. 不允许空输入自动调用 `reply_suggest`。
4. 不允许 GPT 默认润色翻译携带上下文或进入右侧 AI 按钮的上下文 `refine_translate`。
5. 不允许绕过当前 AI dispatch / quota / send gate 计划。

验证：

1. 单测覆盖 GPT 通道输入触发 AI 无上下文润色翻译。
2. 单测覆盖空输入不触发 `reply_suggest`。
3. 单测覆盖通道切换后旧结果失效。
4. 单测覆盖 provider 指纹防止跨通道复用。
5. 单测覆盖 GPT 默认润色翻译不携带 `contextMessages`。

### P4. 普通翻译与现有 AI 按钮回归

任务：

1. 普通翻译通道保持现有 provider 选择和普通预览行为。
2. 右侧 AI 按钮继续支持有输入时“结合上下文润色并翻译”。
3. 右侧 AI 按钮继续支持无输入时“生成回复草稿”。
4. 右侧 AI 发送态继续复用统一发送链路。
5. GPT 默认通道和右侧 AI 一次性行为的状态互不污染。

阶段门禁：

1. 不允许选择 GPT 后右侧 AI 按钮失效。
2. 不允许右侧 AI 按钮点击后篡改持久通道，除非用户显式在菜单中选择。
3. 不允许普通翻译通道下误显示 GPT 选中态。

验证：

1. 单测覆盖普通通道下右侧 AI 行为。
2. 单测覆盖 GPT 通道下右侧 AI 行为。
3. 单测覆盖 AI 发送态点击仍走统一发送。

### P5. 发送保护、配额与诊断闭环

任务：

1. GPT 默认译文进入 prepared translation 后，发送必须继续执行风控。
2. GPT 默认译文必须继续遵循当前 AI 用量计入字符用量规则。
3. 译文与原文一致时，不触发英文拦截发送，但仍受风控影响。
4. 网络日志、traceId、correlationId 必须能区分普通 provider 和 GPT provider。
5. 失败日志必须包含通道、平台、会话、目标语言和失败码。

阶段门禁：

1. 不允许新增绕过配额的客户端直连 AI。
2. 不允许发送日志缺失 provider。
3. 不允许因 GPT 通道导致普通发送链路回退。

验证：

1. 单测覆盖 provider 进入发送请求。
2. 单测覆盖译文等于原文的发送门禁。
3. 检查网络诊断日志包含 GPT 通道标识、无上下文润色翻译模式和 request fingerprint。

### P6. 双平台视觉与交互验证

任务：

1. 编译并启动客户端。
2. 使用 CDP 分别检查 Telegram / WhatsApp。
3. 验证亮色 / 暗色主题下图标、菜单、选中态、失败态。
4. 验证附件菜单、引用消息、译文面板、胶囊按钮不被通道菜单遮挡。
5. 验证 GPT 通道输入后有明确 loading 反馈。

阶段门禁：

1. 不允许只跑单测不看真实界面。
2. 不允许只验证一种主题。
3. 不允许遗留双发送按钮、菜单遮挡或布局跳动。

验证：

1. 保存 Telegram GPT 菜单截图。
2. 保存 WhatsApp GPT 菜单截图。
3. 保存 GPT 翻译 pending / ready / failed 状态截图。
4. 记录 CDP rect 或截图路径。

### P7. 自动化验证、文档归档与交付

任务：

1. 更新本计划 Execution Status。
2. 更新长程执行文档验证记录。
3. 运行自动化验证。
4. 编译并启动体验版。
5. 提交前检查 diff。

建议验证命令：

1. `npm run type-check:packages`
2. `npm run type-check:apps`
3. `npm run test:desktop-main`
4. `npm run build:apps`
5. `git diff --check`

阶段门禁：

1. 自动化失败不得标记完成。
2. CDP 验证缺失不得标记体验完成。
3. 文档状态未更新不得交付。

## 验收标准

功能验收：

1. 用户点击“译文”前置图标可打开通道菜单。
2. 用户可选择普通翻译或 GPT 翻译。
3. GPT 选中后，输入框有原文时默认使用 AI 翻译。
4. 空输入时不会自动生成回复。
5. 右侧 AI 按钮仍能独立完成 AI 辅助。
6. 发送内容与当前有效译文一致。
7. Telegram / WhatsApp 行为一致。

质量验收：

1. 无自动发送风险。
2. 无跨通道旧译文复用。
3. 无配额、风控、发送门禁绕过。
4. 亮色 / 暗色视觉清晰。
5. 菜单不遮挡平台原生弹层和引用消息。
6. 自动化验证通过。
7. CDP 运行态证据归档。

## 风险点

1. GPT 通道默认翻译会增加请求频率，需要防抖、取消和 latest-only 保护。
2. GPT 服务不可用时，若自动静默切回普通翻译，用户会误判当前通道。
3. 现有 `panel-provider` 和 `forward-provider` 同时存在，容易产生双入口职责冲突。
4. prepared translation 若不包含 provider 指纹，可能把普通译文当 GPT 译文发送。
5. AI 用量当前计入字符用量，必须复用已锁定的配额链路。

## 后续迭代建议

1. 后续可将 GPT 通道扩展为模型选择，但本期不做。
2. 后续可把 AI 用量从字符用量中拆为独立 token 或余额结算，但本期不做。
3. 后续可增加“本会话临时使用 GPT”与“全局默认 GPT”的细分偏好，但本期先按业务员客户端偏好收口。
4. 后续可在后台提供通道可用性配置，但本期不新增后台配置。
