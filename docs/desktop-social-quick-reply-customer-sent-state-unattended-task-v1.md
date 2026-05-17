# 客户端社交快捷回复客户级已发送状态长程开发任务/无人值守执行 V1

状态：实现完成，WhatsApp CDP 验证通过，Telegram 宿主加载阻塞待处理  
创建日期：2026-05-17  
最近更新日期：2026-05-17

锁定需求方案：`docs/desktop-social-quick-reply-customer-sent-state-requirements-v1.md`  
锁定迭代计划：`docs/desktop-social-quick-reply-customer-sent-state-iteration-plan-v1.md`

## 1. 执行目标

按已锁定方案完成客户端社交快捷回复体验升级：

1. 单击快捷回复只填充当前平台输入框。
2. 双击快捷回复直接发送该条话术。
3. 当前业务用户对当前客户发送过的话术，在快捷回复列表显示“已发送”。
4. 已发送状态按 `userId + platform + instanceId + conversationKey + phraseId` 隔离。
5. 已发送状态本地持久化，客户端重启后可恢复。
6. Telegram 与 WhatsApp 行为一致，仅保留平台适配差异。

本文件是长程开发和无人值守接力执行入口。任何执行者必须先读本文件，再读需求方案和迭代计划，不得凭记忆或局部代码自行改范围。

## 2. 执行入口

无人值守或断点恢复时必须按顺序读取：

1. 本文件。
2. `docs/desktop-social-quick-reply-customer-sent-state-requirements-v1.md`
3. `docs/desktop-social-quick-reply-customer-sent-state-iteration-plan-v1.md`
4. `git status --short`

桌面客户端真实源码以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止从以下路径判断或修改客户端真实行为：

```text
/data/Kt/repos/kt4-desktop-client
/data/Kt/_worktrees/bj
/data/Kt/desktop-channel-work
```

这些路径可能是过期副本或临时引用。

## 3. Execution Status

当前阶段：`P6 阻塞`

当前执行入口：本文件。

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务/无人值守执行文档已创建。
4. 需求方案和迭代计划已补齐长程执行引用。
5. 已确认当前实现入口集中在社交快捷回复 dock、preload bridge、main/runtime 注入与本地持久化相关模块。
6. 已新增客户级快捷回复已发送状态本地 SQLite 持久化表，唯一键为 `userId + platform + instanceId + conversationKey + phraseId`。
7. 已新增 host bridge / IPC：状态读取、状态写入、快捷回复直接发送触发。
8. 已完成快捷回复 dock 单击填充、双击直发、双击取消单击 timer、防重复发送和“已发送”标签 UI。
9. 已完成 contracts、main、preload、renderer 构建与测试验证。
10. 已重启新构建客户端并确认新增 preload bridge 生效。
11. CDP 已验证 WhatsApp 快捷输入面板可展开，单击快捷话术可填充原生输入框。
12. CDP 已验证 WhatsApp 原生发送按钮识别补齐中文 `发送` 与 `wds-ic-send-filled` 图标目标。
13. CDP 已拉起 Telegram Web 目标并进入 `FeiFei Lin` 会话，确认 Telegram 原生输入框存在。
14. CDP 已确认 Telegram 宿主主窗口仍停在“正在打开 Telegram 平台主页...”，导致快捷输入 dock 无法展开。

下一步：

1. 先修复或解除 Telegram 宿主层一直显示“正在打开 Telegram 平台主页...”的问题。
2. 宿主层恢复后继续验证 Telegram 快捷输入面板、单击填充、双击直发和“已发送”标签。
3. 如需完整双击真实发送验证，必须由业务侧指定可安全发送测试消息的会话，避免向真实客户误发测试话术。

阻塞项：

1. Telegram Web 目标已存在且可进入会话，但主窗口宿主层仍显示“正在打开 Telegram 平台主页...”，快捷输入 dock 无法展开，无法完成 Telegram 快捷话术填充验证。
2. 当前 WhatsApp 使用真实客户会话，未执行双击真实发送，只验证发送按钮目标识别，避免误发测试消息。

最近一次验证：

1. 2026-05-17 已确认当前快捷回复社交 dock 使用 `handleInsertSocialQuickPhrase(...)` 执行单击写入。
2. 2026-05-17 已确认当前实现尚无双击直接发送与客户级已发送状态。
3. 2026-05-17 需求方案和迭代计划完成审阅并锁定。
4. 2026-05-17 `npm run build:contracts` 通过。
5. 2026-05-17 `npm run type-check:apps` 通过。
6. 2026-05-17 `npm run test:apps` 通过，246 项通过。
7. 2026-05-17 `npm run build:apps` 通过。
8. 2026-05-17 `git diff --check` 通过。
9. 2026-05-17 CDP 重启验证：新 preload 已暴露 `listQuickPhraseCustomerSendStates`、`upsertQuickPhraseCustomerSendState`、`sendWorkspaceQuickPhrase`。
10. 2026-05-17 CDP 验证 WhatsApp 当前真实对话无托管 textarea，仅有原生 `contenteditable` 输入框；已补齐原生发送按钮识别。
11. 2026-05-17 CDP 验证 WhatsApp 单击快捷话术 `Test / 123123` 可填充到原生输入框，并已清空测试草稿。
12. 2026-05-17 `npm run build -w @kt4/desktop-main` 通过。
13. 2026-05-17 CDP 点击 Telegram 已登录端口 `By Count / 85264871365` 后，`https://web.telegram.org/a/` 目标出现。
14. 2026-05-17 CDP 关闭 Telegram 私有频道错误弹窗后选中 `FeiFei Lin` 会话，Telegram 输入框存在。
15. 2026-05-17 CDP 验证主窗口宿主层仍停留在“正在打开 Telegram 平台主页...”，快捷输入 dock 不可用。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 每完成一个阶段，必须同步更新本文件的阶段状态表和验证归档。
3. 每完成一个阶段，必须同步更新迭代计划文档 `Execution Status`。
4. 如发现需求冲突，必须记录阻塞，不得自行裁剪或扩展需求。
5. 阶段状态只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 4. 无人值守执行原则

启动实现后必须一次性完整推进所有开发、验证和归档，禁止中途无故暂停。

执行前置条件：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程执行文档已创建并完成回链。
4. 工作区来源已确认是 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
5. 不存在需要用户临时补资料才能开始的事项。

执行中约束：

1. 不得跳过阶段门禁。
2. 不得把阻塞伪装成完成。
3. 不得以测试成本、实现复杂度或平台差异为由裁剪需求。
4. 不得顺手改无关功能。
5. 如遇无法自行解除的硬阻塞，必须记录在阻塞记录中，并停止在阻塞阶段，不得继续假完成。

## 5. 断点恢复机制

接力或中断恢复时必须按以下步骤执行：

1. 读取本文件 `Execution Status`。
2. 读取本文件 `阶段状态表`。
3. 读取本文件 `验证归档记录`。
4. 读取本文件 `阻塞记录`。
5. 读取锁定需求方案，确认业务范围没有变化。
6. 读取锁定迭代计划，确认当前阶段和下一阶段。
7. 执行 `git status --short`，识别未提交改动。
8. 不得回滚用户或其他执行者已有改动。
9. 只从当前阶段继续推进。
10. 如果发现文档、代码、运行态事实不一致，先记录阻塞，不得自行改需求。

恢复后必须更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `验证归档记录`。
4. 迭代计划文档 `Execution Status`。

## 6. 业务范围刚性约束

必须实现：

1. 单击快捷回复只填充输入框。
2. 双击快捷回复直接发送话术内容。
3. 双击取消本次单击填充动作。
4. 双击发送复用现有平台发送链路。
5. 成功发送后写入当前客户级“已发送”状态。
6. 失败、超时、平台拒绝发送时写入或更新为 `failed`，不得写 `sent`。
7. 后续重试成功时，同一唯一键更新为 `sent`。
8. 本地 SQLite 或等价 store 持久化已发送状态。
9. Telegram 与 WhatsApp 双平台 CDP 验证。
10. 用户画像入口和右侧工具栏图标不得回归。

禁止实现或禁止改动：

1. 不新增后台话术管理能力。
2. 不新增团队共享发送统计报表。
3. 不新增快捷回复专属翻译链路。
4. 不改风控、配额、翻译、发送队列的业务边界。
5. 不使用客户昵称、备注名、列表展示文本作为唯一身份。
6. 不把“已发送”解释为客户已读、客户已回复或业务完成。
7. 不绕过已有平台发送链路。
8. 不重写快捷回复管理页 CRUD。
9. 不重写右侧工具栏整体结构。

## 7. 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 入口冻结与行为基线确认 | 已完成 | 冻结当前快捷回复 dock、用户画像入口、平台发送与会话身份来源 | 不基于旧 toolbar 推断；不使用 stale 仓库；列出真实修改点 | 已确认 host dock、bridge、右侧工具栏入口 |
| P1 客户会话身份解析 | 已完成 | 收口稳定 conversationKey，固化五元组唯一键 | 不使用昵称/备注/展示文案；身份缺失显式处理 | renderer 侧按 peer/chat/conversation ID 收口 |
| P2 本地持久化模型 | 已完成 | 增加客户级快捷回复发送状态 store 与唯一约束 | 重复发送只更新时间；不跨用户共享；不删除历史状态 | `quick_phrase_customer_send_state` 已创建 |
| P3 单击填充与双击发送拆分 | 已完成 | 单击填充、双击发送、防重复、防单击残留 | 双击不能先填充再发送两次；不污染草稿 | 单击 timer 与双击取消逻辑已实现 |
| P4 发送结果与状态写入 | 已完成 | 发送成功/发送中/失败状态闭环 | 不以 DOM 点击当成功；失败必须 `failed`；不得绕过风控归档 | 已写入 `sending/sent/failed` 状态；发送触发后等待托管输入框清空再记 `sent` |
| P5 快捷回复列表状态呈现 | 已完成 | 当前客户显示“已发送”标签，切换客户隔离 | 标签不挤压内容；切换客户立即隔离；主题适配 | 已新增紧凑标签与亮暗色样式 |
| P6 双平台真实运行态验证 | 阻塞 | CDP 验证 Telegram/WhatsApp 单击、双击、标签、隔离 | 不只靠代码测试；未登录则记录阻塞 | WhatsApp 单击填充与原生发送按钮识别已通过；Telegram Web 目标与输入框存在，但宿主层一直显示打开中，快捷输入 dock 无法展开；真实双击发送需安全测试会话 |
| P7 收口与回归 | 已完成 | type-check、测试、diff check、验证归档 | 不带未解释失败收口；不遗漏状态更新 | type-check/test/build/diff-check 已通过 |

## 8. 各阶段强制门禁

### P0 门禁

1. 必须确认当前快捷回复社交 dock 的真实入口。
2. 必须确认 `handleInsertSocialQuickPhrase(...)` 当前行为。
3. 必须确认当前可用 bridge / IPC 能力。
4. 必须确认用户画像入口仍存在。
5. 必须确认右侧工具栏图标基线。

### P1 门禁

1. 必须实现或明确等价的 `resolveQuickPhraseConversationKey(...)` 收口函数。
2. Telegram 必须优先使用稳定 peer/chat ID。
3. WhatsApp 必须优先使用规范化手机号或平台 chat ID。
4. 身份缺失必须返回明确状态。
5. 禁止用昵称兜底。

### P2 门禁

1. 必须有唯一约束：

```text
userId + platform + instanceId + conversationKey + phraseId
```

2. 必须覆盖 `sending`、`sent`、`failed` 状态。
3. 必须支持读取当前客户已发送话术集合。
4. 必须支持成功发送 upsert。
5. 必须支持失败状态写入或更新。

### P3 门禁

1. 单击只允许填充，不允许发送。
2. 双击必须取消单击 timer。
3. 双击发送内容只能是被双击话术内容。
4. 同一话术发送中必须防重复。
5. 双击失败不得写 `sent`。

### P4 门禁

1. 必须复用现有平台发送链路。
2. 不得以 DOM 点击成功作为最终发送成功。
3. 入队与最终成功必须分离。
4. 失败、超时、平台拒绝发送必须写 `failed`。
5. 重试成功必须把同一唯一键更新为 `sent`。

### P5 门禁

1. 打开快捷回复 dock 时必须加载当前客户状态。
2. 切换客户、平台、端口必须重新加载。
3. “已发送”标签必须紧凑，不挤压标题和内容。
4. 标签必须跟随亮色/暗色主题。
5. 标签不得覆盖搜索、分类、启用状态过滤。

### P6 门禁

1. 必须在 `local-dev` 真实运行态验证。
2. Telegram 必须验证单击填充、双击发送、已发送标签、切换客户隔离。
3. WhatsApp 必须验证单击填充、双击发送、已发送标签、切换客户隔离。
4. 必须验证用户画像工具入口仍存在。
5. 必须验证右侧工具栏图标未被误改。

### P7 门禁

1. 必须执行相关 type-check。
2. 必须执行相关单元测试。
3. 必须执行 `git diff --check`。
4. 必须补齐验证归档。
5. 必须同步更新本文件和迭代计划执行状态。

## 9. 全流程验证归档记录

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-17 | 文档锁定 | 需求方案审阅 | 文档审阅 | 通过 | 需求方案已锁定 |
| 2026-05-17 | 文档锁定 | 迭代计划审阅 | 文档审阅 | 通过 | 迭代计划已锁定 |
| 2026-05-17 | 文档回链 | 长程执行文档创建 | 文档检查 | 通过 | 需求、计划、长程执行文档已建立引用 |
| 2026-05-17 | P0 | 入口冻结 | `rg` + 源码读取 | 通过 | host dock、preload bridge、main runtime 注入入口已确认 |
| 2026-05-17 | P1 | 会话唯一键 | 源码实现检查 | 通过 | 使用 peer/chat/conversation ID，不使用昵称兜底 |
| 2026-05-17 | P2 | 本地持久化 | `npm run type-check:apps` | 通过 | 新增 SQLite 状态表与唯一约束 |
| 2026-05-17 | P3-P5 | 单击/双击/标签 | `npm run type-check:apps` | 通过 | 单击 timer、双击发送、标签 UI 类型通过 |
| 2026-05-17 | P7 | 单元测试 | `npm run test:apps` | 通过 | desktop-main 246 项通过 |
| 2026-05-17 | P7 | 应用构建 | `npm run build:apps` | 通过 | main/preload/renderer 构建通过 |
| 2026-05-17 | P7 | diff 检查 | `git diff --check` | 通过 | 无空白错误 |
| 2026-05-17 | P6 | CDP 运行态验证 | `curl 127.0.0.1:9222/json/list` | 阻塞 | 当前 CDP 连接旧客户端进程，需重启新构建后验证 |
| 2026-05-17 | P6 | preload bridge 运行态验证 | CDP evaluate `window.kt4Desktop` | 通过 | 新增 `listQuickPhraseCustomerSendStates`、`upsertQuickPhraseCustomerSendState`、`sendWorkspaceQuickPhrase` 已暴露 |
| 2026-05-17 | P6 | WhatsApp 单击填充 | CDP 点击快捷话术并读取原生输入框 | 通过 | `Test / 123123` 已填充到 WhatsApp `contenteditable` 输入框 |
| 2026-05-17 | P6 | WhatsApp 原生发送按钮识别 | CDP 查询 footer send button | 通过 | 已识别中文 `发送` 与 `wds-ic-send-filled` 发送按钮目标 |
| 2026-05-17 | P6 | Telegram 运行态验证 | CDP target list | 阻塞 | 当前无 Telegram 页面目标，需待 Telegram 可用后继续 |
| 2026-05-17 | P6 | WhatsApp 真实双击发送 | CDP 安全性检查 | 阻塞 | 当前是真实客户会话，未授权发送测试话术，避免误发 |
| 2026-05-17 | P7 | desktop-main 构建 | `npm run build -w @kt4/desktop-main` | 通过 | WhatsApp 原生发送按钮补齐后构建通过 |
| 2026-05-17 | P6 | Telegram Web 目标拉起 | CDP 点击已登录端口 | 通过 | 已出现 `https://web.telegram.org/a/` 页面目标 |
| 2026-05-17 | P6 | Telegram 会话输入框 | CDP 点击 `FeiFei Lin` 会话 | 通过 | Telegram 原生输入框存在，空输入时发送区域显示录音按钮 |
| 2026-05-17 | P6 | Telegram 快捷输入 dock | CDP 主窗口截图与 DOM 验证 | 阻塞 | 主窗口仍显示“正在打开 Telegram 平台主页...”，快捷输入 dock 无法展开 |

后续验证必须继续追加：

1. P0 入口冻结记录。
2. P1 身份解析测试记录。
3. P2 持久化测试记录。
4. P3 单击/双击行为测试记录。
5. P4 发送结果状态测试记录。
6. P5 状态标签 UI 验证记录。
7. P6 CDP 双平台运行态验证记录。
8. P7 收口命令记录。

## 10. 建议验证命令

实现阶段至少执行以下命令，允许追加但不得降低门槛：

```bash
npm run type-check -w @kt4/desktop-renderer
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-main
npm run test:desktop-main
git diff --check
```

运行态 smoke 必须额外补：

1. `local-dev` 启动桌面客户端。
2. Telegram 单击快捷回复填充。
3. Telegram 双击快捷回复发送。
4. Telegram 已发送标签和切换客户隔离。
5. WhatsApp 单击快捷回复填充。
6. WhatsApp 双击快捷回复发送。
7. WhatsApp 已发送标签和切换客户隔离。
8. 用户画像入口和右侧工具栏图标截图确认。

## 11. 阻塞记录

1. 日期：2026-05-17
2. 所在阶段：P6
3. 阻塞现象：Telegram Web 目标已打开且会话输入框存在，但主窗口宿主层仍显示“正在打开 Telegram 平台主页...”，快捷输入 dock 无法展开。
4. 已验证事实：CDP 目标 `https://web.telegram.org/a/` 存在；选中 `FeiFei Lin` 后 Telegram 输入框存在；主窗口截图仍显示打开中。
5. 是否影响范围锁定：不影响需求范围，但影响 Telegram 快捷话术填充与双击发送运行态验证。
6. 需要用户授权或外部条件：需要先修复或解除宿主层加载状态，再继续 P6。

1. 日期：2026-05-17
2. 所在阶段：P6
3. 阻塞现象：WhatsApp 当前为真实客户会话，未执行双击真实发送。
4. 已验证事实：单击填充已通过，原生发送按钮目标已识别。
5. 是否影响范围锁定：不影响实现范围，但影响真实发送 smoke 的最终确认。
6. 需要用户授权或外部条件：指定可安全发送测试话术的会话后继续验证。

记录格式：

1. 日期：
2. 所在阶段：
3. 阻塞现象：
4. 已验证事实：
5. 是否影响范围锁定：
6. 需要用户授权或外部条件：

## 12. 禁止未经授权裁剪与变更需求

1. 不得删除 Telegram 或 WhatsApp 任一平台支持。
2. 不得取消 CDP 真实运行态验证。
3. 不得把双击直接发送降级为双击填充。
4. 不得把客户级已发送状态降级为全局话术已发送状态。
5. 不得使用昵称、备注、展示文案作为唯一身份。
6. 不得取消失败状态 `failed` 闭环。
7. 不得跳过任一阶段强制门禁后宣称完成。
8. 不得借本任务修改无关功能。

如确需变更范围，必须先回到需求方案和迭代计划，重新经用户锁定后再执行。
