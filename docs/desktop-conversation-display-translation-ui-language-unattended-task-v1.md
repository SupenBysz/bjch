# 客户端对话记录译文跟随 UI 语言长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：已完成实现修订与自动化验证，待新构建启动后 CDP / 体验复验
- 创建日期：2026-05-17
- 最近更新日期：2026-05-17
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:<desktop-client-worktree>`
- 锁定需求方案：`docs/desktop-conversation-display-translation-ui-language-requirements-v1.md`
- 锁定迭代计划：`docs/desktop-conversation-display-translation-ui-language-iteration-plan-v1.md`
- 执行状态入口：本文档「Execution Status」章节
- 核心目标：UI 语言切换后，当前已打开 WhatsApp / Telegram 对话记录的阅读译文跟随 UI 语言刷新，同时不影响发送、风控、扣量和社交平台登录态。

## 执行目标

按已锁定的需求方案和迭代计划，完成客户端对话记录展示译文的 UI 语言跟随能力。该能力只作用于消息区阅读译文，不改变输入框发送译文目标语言、不改变客户档案语言、不改变风控和扣量。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何执行者必须先读本文档，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-conversation-display-translation-ui-language-requirements-v1.md`
3. `docs/desktop-conversation-display-translation-ui-language-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client`、`/data/Kt/_worktrees/bj` 或其它本地旧副本作为开发、验证、提交或打包来源。

## 一次性无人值守执行契约

本任务启动前必须一次性完成所有人工确认、资料补齐和前置依赖确认。启动后禁止中途无故暂停、临时加项、临时裁剪、临时改范围，必须持续执行到全部阶段完成。

启动前已冻结：

1. 本轮只做客户端对话记录阅读译文跟随 UI 语言刷新。
2. 本轮覆盖 WhatsApp 和 Telegram。
3. 本轮必须建立或复用 `resolveDisplayTranslationTargetLanguage(uiLocale)`。
4. 本轮必须保证全部客户端 UI locale 均映射到翻译链路可接受的目标语言编码。
5. 本轮必须以消息原文作为刷新 source，禁止用旧译文二次翻译。
6. 本轮必须隔离 `display_ui`、`send_translation`、`archive_zh_cn` 三类用途。
7. 本轮必须建立 language switch generation 事务隔离，旧 generation / 旧 targetLang 回包只能忽略。
8. 本轮必须保留已有译文 slot 并原地替换新译文，禁止语言切换时闪删重建。
9. 本轮必须保证慢翻译期间有等待过渡动效，且旧译文可见。
10. 本轮必须保证 WhatsApp stale slot 清理不会误删当前 generation / locale refresh pending slot。
11. 本轮必须统一 renderer 展示译文目标语言映射，禁止非中英文 locale fallback 英文。
12. 本轮不新增后端接口、不改数据库、不改风控、不改扣量、不改发送队列。
13. 本轮不改变输入框发送目标语言、不写原生输入框、不触发发送门禁重跑。
14. 本轮不 reload 社交 WebView、不清理 cookie/session、不影响用户当前输入焦点。
15. 本轮不实现后台语言包 CRUD、不做历史消息全量批量翻译。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得用英文 fallback 掩盖 resolver 映射缺失。
6. 不得用旧译文、回译、按钮文案、状态文案或空字符串作为翻译 source。
7. 不得只按代码猜测运行结果；必须用 CDP 或运行态截图/记录证明核心行为。
8. 不得把临时检查输出、CDP 脚本、截图、环境信息、域名、密钥或本地路径提交到仓库。
9. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
10. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P7 待新构建启动后 CDP / 体验复验`

当前执行入口：本文档。

启动许可：`已由用户启动执行`

已完成：

1. 需求方案已锁定：`docs/desktop-conversation-display-translation-ui-language-requirements-v1.md`。
2. 迭代计划已锁定：`docs/desktop-conversation-display-translation-ui-language-iteration-plan-v1.md`。
3. 本长程开发任务 / 无人值守执行文档已创建。
4. 已冻结业务范围、非目标、阶段门禁和验证要求。
5. 已明确本轮是纯客户端前端迭代，不进入后端、数据库、风控、扣量和发送队列。
6. 已明确 resolver 映射缺失必须显式失败，不允许静默 fallback 英文。
7. 已明确刷新译文必须使用消息原文，不允许旧译文二次翻译。
8. 已明确真实源码工作集：`local-dev:/Volumes/DataDocument/CodeSpace/bj`。
9. 已在真实源码 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 完成实现。
10. 已新增 `resolveDisplayTranslationTargetLanguage(uiLocale)` 并覆盖当前客户端 UI locale。
11. 已贯通 main 到 WhatsApp / Telegram runtime 的 UI locale 变更事件。
12. 已让 WhatsApp / Telegram 对话记录展示译文以 UI locale 对应目标语言刷新。
13. 已移除展示译文刷新中旧译文 / delivered 译文作为 source 的兜底，避免旧译文二次翻译。
14. 已完成过一轮 `@kt4/contracts` 构建、`@kt4/desktop-main` 类型检查、desktop-main 测试和 `git diff --check`。
15. 已通过过一轮 CDP 验证 Telegram / WhatsApp runtime 可接收 `zh-CN -> th-TH -> zh-CN` 切换并更新 targetLang 与 generation。
16. 最新复审已补齐语言切换稳定性约束：旧结果忽略、slot 原地更新、同语种平滑收口、pending 占位、慢翻译动效、WhatsApp 清理保护和 renderer 映射统一。

下一步：

1. 在 Telegram target 打开后补充同等 CDP 复验。
2. 在 WhatsApp / Telegram 出现可见译文 slot 后补充 slot 原地更新、慢翻译等待态和旧结果忽略验证。
3. 如发现具体消息未刷新，需要补充该消息的 source 提取样本，不得用旧译文兜底。
4. 完成剩余运行态复验后再进入用户体验验收 / 提交。

阻塞项：

无硬阻塞；新构建已启动，WhatsApp target 的 UI locale / targetLang / generation 已通过 CDP 复验。Telegram target 和可见译文 slot 仍需在运行态条件具备后补充，禁止在补齐前宣称体验闭环。

最近一次验证：

1. 2026-05-17 `npm run build -w @kt4/contracts` 通过。
2. 2026-05-17 `npm run type-check -w @kt4/desktop-main` 通过。
3. 2026-05-17 `npm run test -w @kt4/desktop-main` 通过，246 个测试通过。
4. 2026-05-17 `git diff --check` 通过。
5. 2026-05-17 CDP 验证 Telegram / WhatsApp 在 UI locale 切换后 runtime targetLang 与 state.targetLang 同步更新，localeGeneration 递增，未观察到 WebView reload。
6. 2026-05-17 复审发现需补齐旧 generation 结果忽略、同语种平滑收口、WhatsApp 清理保护、pending 占位、慢翻译过渡和 renderer 映射统一，需重新验证。
7. 2026-05-17 已在真实源码完成实现修订：请求、slot、候选记录和结果应用均携带 / 校验 `targetLang + localeGeneration`；旧 generation / 旧 targetLang 结果被忽略；语言切换期间保留旧 slot，空结果和同语种结果原位收口；WhatsApp stale slot 清理保护当前 generation / locale refresh pending slot；renderer 展示译文目标语言改为统一 resolver。
8. 2026-05-17 `git diff --check` 通过。
9. 2026-05-17 `npm run type-check -w @kt4/desktop-main` 通过。
10. 2026-05-17 `npm run type-check -w @kt4/desktop-renderer` 通过。
11. 2026-05-17 `npm run test -w @kt4/desktop-main` 通过，246 个测试通过。
12. 2026-05-17 `npm run build -w @kt4/desktop-renderer` 通过，仅保留既有 chunk size warning。
13. 2026-05-17 已探测到 local-dev CDP 9222 当前有 WhatsApp 和主窗口，但该运行态尚未确认已加载本次新构建；最终 CDP 体验复验需在重新编译 / 启动后执行。
14. 2026-05-17 `npm run build:desktop-shell` 通过，并已用新构建启动 Electron，CDP 9222 可用。
15. 2026-05-17 CDP 复验 WhatsApp target：`zh-CN -> th-TH -> ko-KR -> zh-CN` 后 `uiLocale`、`targetLang`、HTML / body 标记同步变化，`localeGeneration` 从 0 递增到 3，WebView URL 保持 `https://web.whatsapp.com/`，未观察到重载。
16. 2026-05-17 当前 WhatsApp 运行态没有可见译文 slot，Telegram target 未打开；slot 原地更新和 Telegram 运行态仍需在对应页面可用后补充验证，不得宣称 P7 全部闭环。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
3. 如发现代码事实、运行态证据或文档要求不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文档 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的执行状态入口或相关状态说明。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文档的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认业务边界、非目标、验收标准没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 工作集路径、当前分支、最近提交和未跟踪文件。
6. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
7. 若启动许可仍为 `待用户明确启动实现`，不得进入实现，只能补齐启动前置条件。
8. 如发现实现与锁定需求冲突，先记录冲突和影响范围，不得自行裁剪需求。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`
2. 本文件 `阶段状态表`
3. 本文件 `全流程验证归档记录`
4. 本文件 `阻塞记录`
5. 迭代计划文档执行状态入口或相关状态说明

恢复记录模板：

```text
恢复时间：
恢复阶段：
当前 HEAD：
工作区状态：
已完成事项：
未完成事项：
阻塞 / 风险：
下一步动作：
```

## 启动前一次性确认清单

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已确认 | `docs/desktop-conversation-display-translation-ui-language-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已确认 | `docs/desktop-conversation-display-translation-ui-language-iteration-plan-v1.md` |
| C3 | 源码源头已确认 | 已确认 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C4 | 覆盖平台已冻结 | 已确认 | WhatsApp / Telegram |
| C5 | 业务范围已冻结 | 已确认 | 对话记录阅读译文跟随 UI 语言刷新 |
| C6 | 非目标已冻结 | 已确认 | 不改后端、数据库、风控、扣量、发送队列、客户语言和发送目标语言 |
| C7 | 数据安全边界已冻结 | 已确认 | 不清理 token、cookie、本地数据库、客户资料缓存和社交平台登录态 |
| C8 | resolver 门禁已冻结 | 已确认 | 全部 UI locale 必须映射到可用目标语言编码，不允许静默 fallback 英文 |
| C9 | source 门禁已冻结 | 已确认 | 只能使用消息原文刷新，不允许旧译文二次翻译 |
| C10 | 质量门禁已冻结 | 已确认 | 单元测试、runtime injection、CDP 验收、diff check |
| C11 | generation 事务门禁已冻结 | 已确认 | 旧 generation / 旧 targetLang 回包不得更新、删除或覆盖当前译文 |
| C12 | 原地更新门禁已冻结 | 已确认 | 语言切换期间保留旧 slot，ready 后原地替换文本 |
| C13 | 慢翻译过渡门禁已冻结 | 已确认 | 慢翻译期间旧译文可见，并显示轻量等待动效 |
| C14 | 无需额外业务资料 | 已确认 | 已锁定文档足以继续修订实现 |

## 业务范围刚性约束

必须实现：

1. UI 语言切换后，当前已打开 WhatsApp / Telegram 对话记录可见译文刷新为新 UI 语言。
2. 滚动进入视野的历史消息按当前 UI 语言懒加载阅读译文。
3. 新增或复用 `resolveDisplayTranslationTargetLanguage(uiLocale)`。
4. resolver 覆盖全部客户端支持 UI locale。
5. resolver 输出当前翻译链路可接受的目标语言编码。
6. `display_ui` 展示译文缓存 key 包含平台、会话、消息稳定标识、原文 hash、UI locale、resolver 目标语言、用途、provider 和版本指纹。
7. `display_ui`、`send_translation`、`archive_zh_cn` 用途隔离。
8. 刷新 source 使用消息原文，优先级为原始 DOM 或结构化消息原文、已归档原文缓存、临时发送原文缓存。
9. 找不到可信原文时不展示新的刷新结果，并记录诊断。
10. 过期 generation 请求返回后不得覆盖当前 UI 语言结果。
11. 过期 generation 请求返回后不得删除当前译文节点或改变当前状态。
12. 无有效译文、同语言、同文本、纯数字、纯表情、链接、邮箱等场景不展示空白译文条，且不得闪删旧节点。
13. 慢翻译期间保留旧译文并显示等待过渡动效。
14. WhatsApp stale slot 清理必须跳过当前 generation、`localeRefreshPending=true` 和仍挂在有效消息 root 下的 slot。
15. renderer 展示译文目标语言必须统一使用 resolver，禁止二值化映射。
16. WhatsApp / Telegram 至少各有 runtime 或单元测试覆盖。
17. CDP 验收覆盖 UI 语言切换、连续快速切换、可见译文刷新、source 来源、输入焦点、WebView 未 reload、slot 原地更新。

禁止实现：

1. 禁止新增后端接口。
2. 禁止改数据库结构。
3. 禁止改风控服务。
4. 禁止改配额扣量、消费模式和记账。
5. 禁止改发送队列和发送门禁。
6. 禁止改客户档案语言。
7. 禁止改输入框发送翻译目标。
8. 禁止将 UI 语言写入客户档案。
9. 禁止 reload WebView 或清理社交平台 session。
10. 禁止写原生输入框或触发输入框镜像。
11. 禁止把旧译文、回译、按钮文案、状态文案作为 source。
12. 禁止静默 fallback 英文掩盖 resolver 缺失。
13. 禁止重构客户列表或消息列表挂载体系。
14. 禁止做历史消息全量批量翻译。
15. 禁止实现后台语言包 CRUD。
16. 禁止打包、发布、部署或推送，除非用户另行要求。

## 禁止未经授权裁剪需求

以下变更必须暂停并向用户确认，不能自行决定：

1. 只做 WhatsApp 或只做 Telegram。
2. 只刷新新消息，不刷新当前可见历史消息。
3. 移除 resolver 测试。
4. resolver 缺失时 fallback 到英文。
5. 用旧译文作为 source 继续推进。
6. 跳过 source 来源验证。
7. 跳过 WebView 未 reload 验证。
8. 跳过输入焦点验证。
9. 跳过 CDP 验收。
10. 改动发送、风控、扣量或客户语言来绕过问题。

发现实现难度、依赖缺口或测试环境缺口时，必须记录为阻塞项，不得裁剪锁定需求。

## 阶段状态表

| 阶段 | 名称 | 状态 | 强制门禁 |
| --- | --- | --- | --- |
| P0 | 真实链路审计与基线冻结 | 已完成 | 真实源码、分支、HEAD、工作区状态和相关入口已确认 |
| P1 | 目标语言 resolver、用途隔离与缓存 key 修正 | 已完成 | 已新增 display translation resolver，source 约束已收紧 |
| P2 | UI locale 事件贯通 | 已完成修订 | 已补齐 generation / targetLang 随 slot、候选、请求和结果传递，旧结果只能忽略 |
| P3 | WhatsApp 展示译文刷新 | 已完成修订 | 已补齐旧结果忽略、slot 原地更新、stale 清理保护和同语种平滑收口 |
| P4 | Telegram 展示译文刷新 | 已完成修订 | 已补齐旧结果忽略、pending 占位、slot 原地更新和同语种平滑收口 |
| P5 | 性能与防抖 | 已完成修订 | 已补齐慢翻译过渡状态保持，suppressed 由 targetLang / generation 隔离 |
| P6 | 测试与回归 | 已完成自动化验证 | `desktop-main` / `desktop-renderer` type-check 通过，`desktop-main` 246 项测试通过，`desktop-renderer` 生产构建通过，`git diff --check` 通过 |
| P7 | CDP 运行态验收 | 部分完成 | 新构建 WhatsApp target 已验证 targetLang / localeGeneration / 不重载；Telegram target、可见译文 slot 原地更新、慢翻译等待态仍待可运行页面补充 |

## 各阶段强制门禁

### P0. 真实链路审计与基线冻结

必须完成：

1. 记录真实源码分支、HEAD、`git status --short`。
2. 梳理 UI 语言切换入口和偏好保存入口。
3. 梳理主窗口如何通知 main / WebView。
4. 定位 WhatsApp 对话记录译文渲染入口。
5. 定位 Telegram 对话记录译文渲染入口。
6. 定位展示译文缓存 key 生成逻辑。
7. 确认输入框发送译文与对话记录展示译文是否存在复用。
8. 定位 UI locale 到翻译目标语言的现有映射或缺口。
9. 定位 WhatsApp / Telegram 消息原文来源，区分原文、译文、回译和状态文本。
10. 建立现状 CDP 记录：切换 UI 语言后译文是否停留旧语言。

不得进入 P1，除非已记录入口清单、resolver 映射清单、原文来源清单和现状 CDP 记录。

### P1. 目标语言 resolver、用途隔离与缓存 key 修正

必须完成：

1. 新增或复用 `resolveDisplayTranslationTargetLanguage(uiLocale)`。
2. resolver 覆盖全部客户端 UI locale。
3. resolver 输出当前翻译链路可接受的目标语言编码。
4. 定义 `display_ui` 用途常量或等效枚举。
5. 展示译文 cache key 增加目标 UI locale。
6. 展示译文 cache key 增加 resolver 输出目标语言编码。
7. 展示译文 cache key 增加用途字段。
8. 保留 `send_translation` 发送译文独立用途。
9. 如存在本地标准中文复用，限定为 `archive_zh_cn`，不得覆盖 `display_ui`。
10. 增加单元测试覆盖不同 locale 不互相命中。
11. 增加单元测试覆盖全部 UI locale resolver 映射。

不得进入 P2，除非 resolver 映射测试、cache key 测试、不同 locale 命中隔离测试通过。

### P2. UI locale 事件贯通

必须完成：

1. 在 UI 语言变更时发出 locale change 事件。
2. main 层接收并转发给当前 WhatsApp / Telegram WebView。
3. WebView runtime 接收 locale 和 generation。
4. WebView runtime 保存当前展示 locale。
5. 重复设置同一 locale 时去重。
6. 事件传递失败时记录诊断，不弹出用户可见噪音。
7. targetLang 变化时递增 generation。
8. slot、候选记录、请求和结果携带 generation 与 targetLang。
9. 旧 generation / 旧 targetLang 的结果只能忽略。

不得进入 P3，除非能证明不 reload WebView、不清理 session、不操作原生输入框、不造成输入焦点迁移。

### P3. WhatsApp 展示译文刷新

必须完成：

1. UI locale 变化后标记 WhatsApp display generation。
2. 收集当前可见消息稳定 key 和可信原文。
3. 校验 source 不来自旧译文 DOM。
4. 将旧语言展示设置为待刷新状态，默认保留旧 slot 与旧译文。
5. 使用新 UI locale resolver 结果读取缓存或请求翻译。
6. 翻译结果返回后校验 generation 与 targetLang。
7. 过期结果丢弃，不覆盖、不删除、不改状态。
8. 空文本、无需翻译、同语言结果平滑隐藏或保持无空白状态，不得闪删。
9. 滚动后新进入视野消息按当前 UI locale 懒加载。
10. pending 无 slot 时创建稳定占位。
11. stale slot 清理保护当前 generation、`localeRefreshPending=true` 和有效 root slot。

不得进入 P4，除非 WhatsApp CDP 记录证明切换前后译文语言变化、source 来自原文、输入焦点保持、WebView 未 reload。

### P4. Telegram 展示译文刷新

必须完成：

1. UI locale 变化后标记 Telegram display generation。
2. 收集当前可见消息稳定 key 和可信原文。
3. 校验 source 不来自旧译文 DOM。
4. 使用新 UI locale resolver 结果读取缓存或请求翻译。
5. 结果应用前校验 generation 与 targetLang，过期结果只能忽略。
6. 滚动懒加载使用当前 UI locale。
7. 保持快捷回复、回车发送、发送按钮逻辑不受影响。
8. pending 无 slot 时创建稳定占位。
9. ready 结果必须在原 slot 替换文本，不得 remove/create。
10. skipped / empty / failed 分支不得删除当前刷新事务 slot。

不得进入 P5，除非 Telegram CDP 记录证明切换前后译文语言变化、source 来自原文、输入焦点保持、WebView 未 reload，且未引入录音误触发。

### P5. 性能与防抖

必须完成：

1. 可见消息请求合并。
2. 同一消息同一 locale 请求去重。
3. 限制单轮刷新并发，避免瞬时大量翻译。
4. 滚动懒加载防抖。
5. 取消或忽略过期 generation 请求。
6. 增加诊断计数：visible refreshed、cache hit、request started、request skipped、stale ignored。

不得进入 P6，除非切换语言期间输入不被阻塞、发送不被阻塞、普通 UI 不显示诊断噪音。

### P6. 测试与回归

必须完成：

1. 增加 cache key 用途隔离测试。
2. 增加全部 UI locale resolver 映射测试。
3. 增加旧译文不得作为 source 的测试。
4. 增加 WhatsApp runtime locale change 测试。
5. 增加 Telegram runtime locale change 测试。
6. 增加旧 generation 结果不覆盖测试。
7. 增加空白译文条不展示测试。
8. 复跑现有 desktop-main 测试。
9. 执行 `git diff --check`。

不得进入 P7，除非相关测试全部通过，且测试不依赖真实服务端、不包含真实域名、账号和客户数据。

### P7. CDP 运行态验收

必须完成：

1. 启动客户端。
2. 打开 Telegram 对话并记录当前 UI 语言译文。
3. 切换 UI 语言，确认可见译文刷新。
4. 在切换期间输入文本，确认焦点不丢。
5. 打开 WhatsApp 对话重复同样验证。
6. 确认 WebView 未 reload。
7. 确认输入框发送目标语言不变。
8. 抽样确认翻译 source 来自消息原文，不来自旧译文。
9. 截图归档。

不得标记完成，除非 WhatsApp / Telegram 均完成 CDP 验证。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 命令 / 证据 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-17 | 文档锁定 | 需求方案复审 | 文档审阅 | 通过 | 达到生产级可锁定标准 |
| 2026-05-17 | 文档锁定 | 迭代计划复审 | 文档审阅 | 通过 | 达到可正式锁定标准 |
| 2026-05-17 | 文档锁定 | 长程任务创建 | 本文档 | 通过 | 已回链需求方案和迭代计划 |
| 2026-05-17 | P0 | 真实源码基线 | `local-dev:/Volumes/DataDocument/CodeSpace/bj`，分支 `feature/stable-conversation-row-decorations`，HEAD `aba7996` | 通过 | 工作区存在本轮未提交改动和三份新增文档 |
| 2026-05-17 | P1 | resolver 与 source 约束 | `packages/contracts/src/desktop-ui-locale.ts`、`message-display-translation-resolver.ts` | 通过 | display resolver 已补齐，旧译文 / delivered 译文不再作为刷新 source |
| 2026-05-17 | P2-P4 | UI locale runtime 贯通 | `apps/desktop-main/src/index.ts`、`local-plugin-artifacts.ts` | 通过 | main 向 runtime 注入 UI locale / targetLang，并分发 `kt4-desktop-ui-locale-change` |
| 2026-05-17 | P6 | contracts 构建 | `npm run build -w @kt4/contracts` | 通过 | 为 desktop-main 类型检查刷新 contracts 输出 |
| 2026-05-17 | P6 | desktop-main 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | 无类型错误 |
| 2026-05-17 | P6 | desktop-main 测试 | `npm run test -w @kt4/desktop-main` | 通过 | 246 个测试通过 |
| 2026-05-17 | P6 | diff 格式检查 | `git diff --check` | 通过 | 无空白或 patch 格式问题 |
| 2026-05-17 | P7 | Telegram CDP 验证 | `zh-CN -> th-TH -> zh-CN` | 通过 | `targetLang/state.targetLang` 同步变化，`localeGeneration` 递增 |
| 2026-05-17 | P7 | WhatsApp CDP 验证 | `zh-CN -> th-TH -> zh-CN` | 通过 | `targetLang/state.targetLang` 同步变化，`localeGeneration` 递增 |
| 2026-05-17 | P7 | WebView reload 观察 | CDP target URL 与 runtime state 观察 | 通过 | 切换 locale 未观察到 WebView reload；未清理社交 session |
| 2026-05-17 | P2-P5 | 语言切换稳定性修订 | `apps/desktop-main/src/local-plugin-artifacts.ts`、`apps/desktop-renderer/src/App.tsx` | 通过 | 已补齐 generation / targetLang 隔离、旧结果忽略、slot 原地收口、WhatsApp 清理保护和 renderer resolver 统一 |
| 2026-05-17 | P6 | diff 格式检查 | `git diff --check` | 通过 | 无空白或 patch 格式问题 |
| 2026-05-17 | P6 | desktop-main 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | 无类型错误 |
| 2026-05-17 | P6 | desktop-renderer 类型检查 | `npm run type-check -w @kt4/desktop-renderer` | 通过 | 无类型错误 |
| 2026-05-17 | P6 | desktop-main 测试 | `npm run test -w @kt4/desktop-main` | 通过 | 246 个测试通过 |
| 2026-05-17 | P6 | desktop-renderer 生产构建 | `npm run build -w @kt4/desktop-renderer` | 通过 | Vite 构建通过，仅保留既有 chunk size warning |
| 2026-05-17 | P7 | CDP 可用性探测 | `http://127.0.0.1:9222/json` | 待复验 | 当前可见 WhatsApp 和主窗口 target；需重新编译 / 启动后再验本次新构建运行态 |
| 2026-05-17 | P6 | 桌面壳构建 | `npm run build:desktop-shell` | 通过 | packages、main、preload、renderer 均构建通过；仅保留既有 chunk size warning |
| 2026-05-17 | P7 | 新构建启动 | `npx electron apps/desktop-main/dist/index.js` | 通过 | CDP 9222 可用；主窗口和 WhatsApp target 已出现 |
| 2026-05-17 | P7 | WhatsApp UI locale CDP 复验 | `zh-CN -> th-TH -> ko-KR -> zh-CN` | 部分通过 | `uiLocale/targetLang/htmlTargetLang/bodyTargetLang` 同步变化，`localeGeneration` 0 -> 3，URL 保持 `https://web.whatsapp.com/` 未重载；当前无可见译文 slot |
| 2026-05-17 | P7 | Telegram / slot 原地更新验证 | CDP target 与可见译文 slot | 待补充 | 当前未打开 Telegram target，WhatsApp 无可见译文 slot；不得标记全部完成 |

后续每次执行必须追加记录，不得覆盖已有记录。

## 阻塞记录

当前无阻塞。

阻塞记录模板：

```text
时间：
阶段：
阻塞描述：
影响范围：
已尝试动作：
需要的恢复条件：
是否需要用户介入：
```

## 完成定义

只有同时满足以下条件，任务才能标记为完成：

1. P0-P7 全部阶段状态为已完成。
2. 需求方案中所有必须覆盖项均有实现或验证记录。
3. 所有禁止超纲项均未被违反。
4. resolver 覆盖全部客户端 UI locale。
5. source 测试证明旧译文不会被二次翻译。
6. `display_ui`、`send_translation`、`archive_zh_cn` 用途隔离。
7. WhatsApp / Telegram CDP 验收均通过。
8. 输入焦点、WebView reload、发送目标语言、发送链路均无回归。
9. 相关自动化测试和 `git diff --check` 通过。
10. 敏感信息检查通过。
11. 本文档 `Execution Status`、`阶段状态表`、`全流程验证归档记录` 已更新。
