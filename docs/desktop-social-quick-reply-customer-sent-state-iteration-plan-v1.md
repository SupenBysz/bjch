# 客户端社交快捷回复客户级已发送状态迭代计划 V1

状态：已锁定  
创建日期：2026-05-17  
最近修订日期：2026-05-17  
锁定日期：2026-05-17  
需求方案：`docs/desktop-social-quick-reply-customer-sent-state-requirements-v1.md`  
长程执行：`docs/desktop-social-quick-reply-customer-sent-state-unattended-task-v1.md`

## Execution Status

当前阶段：`P6 阻塞`  
当前执行入口：`docs/desktop-social-quick-reply-customer-sent-state-unattended-task-v1.md`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务/无人值守执行文档已创建。
4. 需求方案和迭代计划已补齐长程执行引用。
5. 已确认本轮只覆盖社交快捷回复单击填充、双击发送、客户级已发送状态。
6. 已确认不扩展后台话术管理、翻译策略、风控策略和团队统计。
7. 已初步定位当前实现入口：
   - `apps/desktop-renderer/src/App.tsx`
   - `apps/desktop-preload/src/index.ts`
   - `apps/desktop-main/src/telegram-runtime-injection.ts`
   - `apps/desktop-main/src/whatsapp-runtime-injection.ts`
   - `apps/desktop-renderer/src/styles.css`
8. 已完成客户级快捷回复已发送状态本地持久化、bridge / IPC、单击填充、双击直发和“已发送”标签实现。
9. 已完成 contracts build、apps type-check、desktop-main tests、apps build、diff check。
10. 已重启新构建客户端并确认新增 preload bridge 生效。
11. 已用 CDP 验证 WhatsApp 快捷输入面板可展开，单击快捷话术可填充原生输入框。
12. 已补齐并验证 WhatsApp 原生发送按钮识别，覆盖中文 `发送` 与 `wds-ic-send-filled` 图标目标。
13. 已用 CDP 拉起 Telegram Web 目标并进入 `FeiFei Lin` 会话，确认 Telegram 原生输入框存在。
14. 已确认 Telegram 宿主主窗口仍停留在“正在打开 Telegram 平台主页...”，快捷输入 dock 无法展开，阻塞 Telegram 快捷话术填充验证。

下一步：

1. 先修复或解除 Telegram 宿主层一直显示“正在打开 Telegram 平台主页...”的问题。
2. 宿主层恢复后继续验证 Telegram 快捷输入面板、单击填充、双击直发和“已发送”标签。
3. 如需完整双击真实发送验证，必须由业务侧指定可安全发送测试消息的会话，避免向真实客户误发测试话术。
4. CDP 双平台验证通过后，将长程执行文档和本计划的执行状态更新为完成。

阻塞项：

1. Telegram Web 目标已存在且可进入会话，但主窗口宿主层仍显示“正在打开 Telegram 平台主页...”，快捷输入 dock 无法展开，无法完成 Telegram 快捷话术填充验证。
2. 当前 WhatsApp 使用真实客户会话，未执行双击真实发送，只验证发送按钮目标识别，避免误发测试消息。

最近一次验证：

1. 2026-05-17 已确认当前快捷回复社交 dock 使用 `handleInsertSocialQuickPhrase(...)` 处理单击写入。
2. 2026-05-17 已确认当前实现尚无双击直接发送与客户级已发送状态。
3. 2026-05-17 `npm run build:contracts`、`npm run type-check:apps`、`npm run test:apps`、`npm run build:apps`、`git diff --check` 均通过。
4. 2026-05-17 CDP 重启验证：新 preload 已暴露 `listQuickPhraseCustomerSendStates`、`upsertQuickPhraseCustomerSendState`、`sendWorkspaceQuickPhrase`。
5. 2026-05-17 CDP 验证 WhatsApp 当前真实对话无托管 textarea，仅有原生 `contenteditable` 输入框；已补齐原生发送按钮识别。
6. 2026-05-17 CDP 验证 WhatsApp 单击快捷话术 `Test / 123123` 可填充到原生输入框，并已清空测试草稿。
7. 2026-05-17 `npm run build -w @kt4/desktop-main` 通过。
8. 2026-05-17 CDP 点击 Telegram 已登录端口 `By Count / 85264871365` 后，`https://web.telegram.org/a/` 目标出现。
9. 2026-05-17 CDP 关闭 Telegram 私有频道错误弹窗后选中 `FeiFei Lin` 会话，Telegram 输入框存在。
10. 2026-05-17 CDP 验证主窗口宿主层仍停留在“正在打开 Telegram 平台主页...”，快捷输入 dock 不可用。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 进入实现后，必须同步更新长程执行文档中的阶段状态和验证归档。
3. 如发现需求冲突，必须记录阻塞，不得自行裁剪或扩展需求。
4. 每个阶段完成后必须保留可接力结论，不能只写“已完成”。
5. 当前执行入口已切换为长程执行文档，后续断点恢复必须先读长程执行文档。

## 1. 迭代目标

在不破坏现有快捷回复管理、平台输入写入、发送链路和右侧工具栏布局的前提下，实现：

1. 单击快捷回复只填充当前平台输入框。
2. 双击快捷回复直接发送该话术内容。
3. 快捷回复列表按当前客户显示“已发送”标签。
4. 已发送状态按业务用户、平台、端口、客户会话、话术五元组隔离。
5. 已发送状态本地持久化并可在重启后恢复。
6. Telegram 与 WhatsApp 行为一致，仅保留平台适配差异。

## 2. 范围约束

必须实现：

1. 单击与双击事件拆分。
2. 双击取消单击填充，避免重复写入。
3. 双击发送复用现有平台发送链路。
4. 发送成功后再记录客户级“已发送”状态。
5. 会话身份缺失时允许发送但不持久化错误状态。
6. 本地 SQLite 保存状态并设置唯一约束。
7. 快捷回复列表显示紧凑“已发送”标签。
8. CDP 验证 Telegram 和 WhatsApp 两个平台。

禁止实现：

1. 不新增后台统计或报表。
2. 不新增快捷回复翻译专属链路。
3. 不绕过已有发送链路、风控记录或平台发送状态。
4. 不使用昵称、备注名、列表展示文案作为客户唯一身份。
5. 不把“已发送”解释为已读、已回复或业务完成。
6. 不重写快捷回复管理页的 CRUD 交互。

## 3. 预期影响

预期内影响：

1. 快捷回复社交 dock 的点击交互发生变化。
2. 快捷回复行增加“已发送”标签。
3. 本地持久化增加快捷回复发送状态表或等价存储。
4. Preload/Main 可能增加用于双击发送和状态读写的 IPC。

必须避免的破坏：

1. 不影响现有单击填充能力。
2. 不影响替换/追加填充开关。
3. 不影响快捷回复搜索、分类、启用状态过滤。
4. 不影响右侧工具栏用户画像入口。
5. 不影响 Telegram/WhatsApp 常规发送。
6. 不影响客户端启动、登录、平台 Web 初始化。

## 4. 建议修改点

主要文件：

1. `apps/desktop-renderer/src/App.tsx`
   - 拆分单击填充与双击发送。
   - 加载当前客户的已发送状态。
   - 渲染“已发送”标签。
   - 处理发送中、失败、会话身份缺失提示。

2. `apps/desktop-renderer/src/styles.css`
   - 增加快捷回复已发送标签样式。
   - 保持列表紧凑，不引入大卡片和冗余说明。

3. `apps/desktop-preload/src/index.ts`
   - 暴露必要 IPC，例如发送快捷回复、读取/写入客户级已发送状态。

4. `apps/desktop-main/src/*`
   - 增加本地 SQLite 持久化。
   - 复用现有平台发送或文本注入能力。
   - 提供稳定会话身份解析辅助。

5. `apps/desktop-main/src/telegram-runtime-injection.ts`
   - 补齐 Telegram 运行态会话身份与发送结果所需字段。

6. `apps/desktop-main/src/whatsapp-runtime-injection.ts`
   - 补齐 WhatsApp 运行态会话身份与发送结果所需字段。

7. 相关测试文件
   - 补齐单击、双击、状态持久化、会话切换和失败路径测试。

## 5. 阶段计划

### P0. 入口冻结与行为基线确认

任务：

1. 冻结当前快捷回复社交 dock 的列表加载、点击写入、替换/追加开关实现。
2. 确认当前用户画像工具入口不被本轮影响。
3. 确认 Telegram/WhatsApp 当前可用的发送与写入桥接能力。
4. 记录当前会话身份字段来源。

阶段门禁：

1. 不基于旧注入 toolbar 推断当前 host dock 行为。
2. 不使用 `/data/Kt/repos/kt4-desktop-client` 作为源码依据。
3. 不进入实现前必须列出真实修改点。

验证：

1. `rg` 记录快捷回复社交 dock 入口。
2. 记录现有 `handleInsertSocialQuickPhrase(...)` 行为。
3. 记录当前可用 bridge / IPC 能力。

### P1. 客户会话身份解析

任务：

1. 定义 `resolveQuickPhraseConversationKey(...)` 或等价收口函数。
2. Telegram 优先使用稳定 peer/chat ID。
3. WhatsApp 优先使用规范化手机号或平台 chat ID。
4. 会话身份缺失时返回明确状态，不使用昵称兜底。
5. 将 `userId + platform + instanceId + conversationKey + phraseId` 固化为状态唯一键。

阶段门禁：

1. 不使用客户昵称、备注名、列表文案作为唯一身份。
2. 不允许跨客户污染已发送状态。
3. 身份缺失必须显式处理。

验证：

1. 单元测试覆盖 Telegram 身份解析。
2. 单元测试覆盖 WhatsApp 身份解析。
3. 单元测试覆盖身份缺失路径。

### P2. 本地持久化模型

任务：

1. 增加本地 SQLite 表或等价 store。
2. 字段覆盖：
   - `id`
   - `userId`
   - `platform`
   - `instanceId`
   - `conversationKey`
   - `phraseId`
   - `phraseTitleSnapshot`
   - `status`
   - `sentAt`
   - `createdAt`
   - `updatedAt`
3. 增加唯一约束：

```text
userId + platform + instanceId + conversationKey + phraseId
```

4. 增加读取当前客户已发送话术集合的接口。
5. 增加 upsert 成功发送状态的接口。

阶段门禁：

1. 重复发送同一话术只更新时间，不插入重复记录。
2. 删除或禁用话术不物理删除历史状态。
3. 不做跨用户共享。

验证：

1. 本地 store 单元测试通过。
2. 重启恢复路径有测试或明确 smoke。
3. 唯一约束重复写入测试通过。

### P3. 单击填充与双击发送拆分

任务：

1. 单击保留当前填充逻辑。
2. 双击取消单击延迟动作。
3. 双击发送当前话术内容，不拼接输入框草稿。
4. 同一话术发送中防重复触发。
5. 双击失败时不写已发送状态。

阶段门禁：

1. 双击不能先填充再发送两次。
2. 单击不能误标记“已发送”。
3. 双击不能清空或污染用户当前草稿，除非现有平台发送链路明确需要且已验证。

验证：

1. 单击只填充测试通过。
2. 双击直接发送测试通过。
3. 快速双击去重测试通过。
4. 失败不标记测试通过。

### P4. 发送结果与状态写入

任务：

1. 复用现有 Telegram/WhatsApp 发送链路。
2. 明确发送成功、发送中、发送失败的状态回传。
3. 成功后写入 `sent`。
4. 只能入队但未确认时显示 `sending`，待成功后转 `sent`。
5. 失败或超时必须写入或更新为 `failed`，并记录失败时间与可排查原因。
6. 后续重试成功时，同一唯一键更新为 `sent`，不得插入重复记录。

阶段门禁：

1. 不以 DOM 点击成功作为最终发送成功。
2. 不绕过现有风控记录或发送归档。
3. 不因为平台异步发送造成错误“已发送”标签。
4. 失败、超时、平台拒绝发送均不得写入 `sent`。
5. 不允许用“不落库失败状态”规避失败闭环。

验证：

1. 成功写状态测试通过。
2. 失败不写 `sent` 测试通过。
3. 会话身份缺失发送成功但不持久化测试通过。
4. 失败状态 `failed` 写入或更新测试通过。
5. `failed` 重试成功后更新为 `sent` 测试通过。

### P5. 快捷回复列表状态呈现

任务：

1. 打开快捷回复 dock 时加载当前客户已发送集合。
2. 切换客户、平台、端口时重新加载。
3. 话术行显示紧凑“已发送”标签。
4. Tooltip 显示最近发送时间。
5. 标签样式跟随亮色/暗色主题。

阶段门禁：

1. 标签不能挤压标题和内容预览。
2. 切换客户必须立即隔离状态。
3. 标签不能覆盖分类、搜索和启用状态过滤。

验证：

1. 当前客户显示标签。
2. 切换客户不串状态。
3. 重启后状态恢复。
4. 亮色/暗色截图通过。

### P6. 双平台真实运行态验证

任务：

1. 在 `local-dev` 启动客户端。
2. 用 CDP 验证 Telegram：
   - 单击填充。
   - 双击发送。
   - 已发送标签。
   - 切换客户隔离。
3. 用 CDP 验证 WhatsApp：
   - 单击填充。
   - 双击发送。
   - 已发送标签。
   - 切换客户隔离。
4. 验证用户画像工具入口仍存在。
5. 验证右侧工具栏图标未被误改。

阶段门禁：

1. 不只靠代码测试，必须做 CDP 运行态验证。
2. CDP 验证必须覆盖 Telegram 和 WhatsApp。
3. 如平台未登录导致无法验证，需要记录阻塞，不得标记完成。

验证：

1. 截图或 CDP 结果归档。
2. 记录双平台验证时间。
3. 记录失败和修复结果。

### P7. 收口与回归

任务：

1. 运行相关 type-check。
2. 运行相关单元测试。
3. 运行 `git diff --check`。
4. 更新长程执行文档验证记录。
5. 汇总未完成项或阻塞项。

阶段门禁：

1. 不允许带着未解释的测试失败收口。
2. 不允许遗漏执行状态更新。
3. 不允许无授权扩展需求。

验证建议：

1. `npm run type-check -w @kt4/desktop-renderer`
2. `npm run type-check -w @kt4/desktop-preload`
3. `npm run type-check -w @kt4/desktop-main`
4. `npm run test:desktop-main`
5. `git diff --check`

## 6. 质量门槛

计划可锁定前必须满足：

1. 与需求方案一致。
2. 有明确执行入口。
3. 每个阶段都有任务、门禁和验证。
4. 明确对现有功能无破坏性要求。
5. 明确 Telegram 和 WhatsApp 双平台运行态验收。
6. 明确用户画像入口和右侧工具栏不得回归。
7. 明确不绕过风控、翻译、发送归档。
8. 明确状态持久化和唯一约束。

## 7. 风险与控制

风险一：双击触发单击残留，导致填充和发送重复。

控制：

1. 使用短延迟区分单击。
2. 双击时取消单击 timer。
3. 用测试覆盖双击不填充。

风险二：会话身份取错导致已发送状态串客户。

控制：

1. 只使用稳定平台 ID。
2. 身份缺失时不持久化。
3. 切换客户运行态验证。

风险三：发送成功判定过早。

控制：

1. 发送成功必须来自现有发送链路结果。
2. 入队与成功分离。
3. 失败不写 `sent`。
4. 失败或超时统一写 `failed`，保证后续排查与重试状态可追溯。

风险四：右侧工具栏或用户画像入口回归。

控制：

1. P0 冻结入口。
2. P6 运行态截图验证。
3. 不重写工具栏结构。

## 8. 交付物

1. 客户端代码变更。
2. 本地持久化与 IPC 变更。
3. 双平台自动化或单元测试。
4. 双平台 CDP 运行态验证记录。
5. 更新后的长程执行文档。

## 9. 计划结论

本迭代计划已完成审阅并正式锁定。计划已覆盖需求一致性、可接力性、风险控制、质量门槛、执行状态入口和验证闭环，可进入长程开发任务/无人值守执行文档创建阶段。
