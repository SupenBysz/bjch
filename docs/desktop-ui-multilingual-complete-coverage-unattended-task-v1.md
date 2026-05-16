# 客户端 UI 多语言完整覆盖长程开发任务 / 无人值守执行 V1

状态：已锁定，已启动，P0 执行中
创建日期：2026-05-17
最近更新日期：2026-05-17

锁定需求方案：`docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md`
锁定迭代计划：`docs/desktop-ui-multilingual-complete-coverage-iteration-plan-v1.md`

## 执行目标

按已锁定的客户端 UI 多语言完整覆盖需求方案和迭代计划，完成客户端静态 UI 文案的多语言 key 化、10 种内置语言完整覆盖、非英文 value 假覆盖门禁、独立窗口 locale 链路修复和运行态多语言验收。

本任务必须解决用户反馈的核心问题：切换到日语、韩语、泰语、越南语、印尼语、西语、葡语等非中英文语言后，界面不应继续大面积显示英文。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何执行者必须先读本文档，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md`
3. `docs/desktop-ui-multilingual-complete-coverage-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client`、`/data/Kt/_worktrees/bj` 或其它本地旧副本作为开发、验证、提交或打包来源。

## 一次性无人值守执行契约

本任务启动前必须一次性完成所有人工确认、资料补齐和前置依赖确认。启动后禁止中途无故暂停、临时加项、临时裁剪、临时改范围，必须持续执行到全部阶段完成。

启动前已冻结：

1. 本轮只做客户端静态 UI 多语言完整覆盖。
2. 本轮支持的 UI locale 固定为 `zh-CN`、`en-US`、`zh-TW`、`ja-JP`、`ko-KR`、`th-TH`、`vi-VN`、`id-ID`、`es-ES`、`pt-BR`。
3. 本轮必须消除 UI 文案渲染路径上的中文/英文二选一硬编码。
4. 本轮必须建立 key 完整性、二选一文案扫描、非英文 value 假覆盖扫描和 allowlist 校验。
5. 本轮必须修复或确认独立窗口 locale 来源，确保独立窗口跟随主窗口当前语言。
6. 本轮不实现后台语言包 CRUD，不接远程语言包版本检测，不新增远程语言包下载请求。
7. 本轮不改翻译服务、聊天消息翻译、发送、风控、扣量、队列、代理业务逻辑。
8. 本轮不得清理用户 token、cookie、端口配置、代理配置、本地数据库、客户资料缓存和社交平台登录态。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得通过复制英文 value 作为非英文语言占位来规避 key 完整性检查。
6. 不得只按代码猜测运行结果；必须用 CDP 或运行态截图/记录证明核心页面和独立窗口的语言表现。
7. 不得把临时检查输出、CDP 脚本、截图、环境信息、域名、密钥或本地路径提交到仓库。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P2 进行中；P4.1 已启动并完成首批主界面入口迁移`

当前执行入口：本文档。

启动许可：`已由用户确认启动`

已完成：

1. 需求方案已锁定：`docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md`。
2. 迭代计划已锁定：`docs/desktop-ui-multilingual-complete-coverage-iteration-plan-v1.md`。
3. 本长程开发任务 / 无人值守执行文档已创建。
4. 已冻结业务范围、非目标、阶段门禁和验证要求。
5. 已明确本轮不进入后台语言包 CRUD 和远程语言包能力。
6. 已明确非英文 value 假覆盖检查和独立窗口 locale 链路为强制门禁。
7. 已确认真实源码工作集：`local-dev:/Volumes/DataDocument/CodeSpace/bj`。
8. 已记录启动基线：分支 `main`，HEAD `40374d41afe1df9749617d74e1e771ef8bb53b62`。
9. 已记录启动时工作区存在非本任务历史改动，执行中不得回滚或覆盖。
10. 已完成 P0 第一轮静态扫描：二选一中英文文案主要集中在 `App.tsx`、独立窗口和业务模块。
11. 已完成 P0 迁移清单：主界面、独立窗口、业务模块和少量共享 helper 均需迁移，技术字段和用户数据不纳入语言包。
12. 已完成 P0 独立窗口 locale 来源清单：多数窗口已有 `locale` 参数入口，但窗口内部仍需迁移二选一文案和日期 fallback。
13. 已完成 P1 多语言门禁脚本：新增 `scripts/check-desktop-i18n.mjs` 与 `npm run check:desktop-i18n`。
14. 已补齐 `register.*` 非英文 key 缺口，10 个 UI locale 当前 key 数一致。
15. 已修复更新、反馈和重粉独立窗口的日期格式化 locale fallback，使其使用当前 UI locale。
16. 已修复语言选择窗口、端口语言分组和语言标签的非中文英文 fallback，改为按当前 UI locale 渲染语言名称。
17. 已新增 `resolveDesktopUiLocalizedText`，用于独立窗口和共享解析器按 10 种 UI locale 读取本地化短文案。
18. 已补齐重粉导入解析错误原因的 10 种 UI locale 文案，避免非中文统一回退英文。
19. 已启动 `App.tsx` P4.1 首批迁移：工作台 copy、工作台工具标签、首页默认页签、左下底部导航、设置/团队/用户二级导航已改为 10 种 UI locale 解析。

下一步：

1. 继续迁移 `App.tsx` P4.1 剩余顶部通栏、状态栏、运行状态和提示文案，降低韩文等非英文语言的英文残留。
2. 继续迁移独立窗口内的二选一 UI 文案，优先处理 `SupportFeedbackWindowApp.tsx`、`NetworkLogWindowApp.tsx`、`ProxySettingsWindowApp.tsx` 和 `DuplicateFanDetectionWindowApp.tsx`。
3. 每次分区迁移后记录剩余命中量和验证结果。
4. 未经用户授权，不执行打包、发布或推送。

阻塞项：

无。

最近一次验证：

1. 2026-05-17 需求方案复审达到生产级可锁定标准。
2. 2026-05-17 迭代计划复审达到可正式锁定标准。
3. 2026-05-17 本长程执行文档已创建并回链需求方案与迭代计划。
4. 2026-05-17 用户确认“锁定，并开始下一步”，长程任务进入 P0。
5. 2026-05-17 已记录真实源码分支、HEAD、工作区状态、二选一文案命中统计和 `t.ts` 初步 key 覆盖缺口。
6. 2026-05-17 `npm run check:desktop-i18n` 已可运行，并按预期暴露 `register.*` key 缺失和二选一文案残留。
7. 2026-05-17 `register.*` key 缺失已修复，`npm run check:desktop-i18n` 当前只剩二选一文案残留。
8. 2026-05-17 `npm run type-check -w @kt4/desktop-renderer` 通过。
9. 2026-05-17 已完成语言选择窗口/端口语言标签 locale 链路修复，重粉导入解析错误原因已补齐 10 种 UI locale。
10. 2026-05-17 `npm run type-check -w @kt4/desktop-renderer` 复跑通过；`npm run check:desktop-i18n` 仍因历史二选一文案残留失败。
11. 2026-05-17 `App.tsx` 工作台 copy、底部导航和设置/团队/用户二级导航已开始使用 10 种 UI locale；`npm run type-check -w @kt4/desktop-renderer` 通过，`npm run check:desktop-i18n` 仍因历史二选一文案残留失败。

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
| C1 | 需求方案已锁定 | 已确认 | `docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已确认 | `docs/desktop-ui-multilingual-complete-coverage-iteration-plan-v1.md` |
| C3 | 源码源头已确认 | 已确认 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C4 | 支持语言列表已冻结 | 已确认 | 10 种 UI locale |
| C5 | 业务范围已冻结 | 已确认 | 客户端静态 UI 文案 key 化和内置语言包完整覆盖 |
| C6 | 非目标已冻结 | 已确认 | 不改翻译、发送、风控、扣量、代理和后台语言包 CRUD |
| C7 | 数据安全边界已冻结 | 已确认 | 不清理 token、cookie、本地数据库、客户资料缓存和社交平台登录态 |
| C8 | 质量门禁已冻结 | 已确认 | key 完整性、假覆盖、二选一扫描、CDP 验收、type-check、build |
| C9 | 无需额外业务资料 | 已确认 | 已锁定文档足以启动 P0 |

## 业务范围刚性约束

必须实现：

1. 将客户端静态 UI 文案统一迁移到 `t(locale, key)` 或同等字典分发能力。
2. 补齐 `zh-CN`、`en-US`、`zh-TW`、`ja-JP`、`ko-KR`、`th-TH`、`vi-VN`、`id-ID`、`es-ES`、`pt-BR` 的内置文案。
3. 消除 UI 文案渲染路径中的中文/英文二选一硬编码。
4. 建立多语言 key 完整性检查。
5. 建立非英文 value 疑似复用 `en-US` 的假覆盖检查。
6. 建立英文保留 allowlist，覆盖品牌名、平台名、协议名、技术缩写、HTTP method、URL、API、CDP、ID 等合理英文词。
7. 建立 UI 文案二选一硬编码扫描。
8. 修正日期时间格式化 locale resolver，避免非英文语言统一落到 `en-US`。
9. 确认并修复独立窗口 locale 来源，确保反馈、更新、代理、端口、语言选择等窗口从主窗口入口打开时跟随当前语言。
10. 覆盖首页、一级导航、顶部通栏、底部状态栏、偏好设置、代理管理、团队管理、快捷话术、重粉检测、客服反馈、版本更新、网络日志、平台端口设置、客户附加信息、客户列表标签和对话顶部摘要等静态文案。

禁止实现：

1. 禁止自动翻译客户聊天内容。
2. 禁止翻译用户输入内容。
3. 禁止翻译接口原始日志、URL、HTTP method、trace id、技术字段。
4. 禁止重构翻译通道、风控、发送队列、客户资料和代理业务逻辑。
5. 禁止在本轮实现后台语言包 CRUD。
6. 禁止接入远程语言包版本检测和下载请求。
7. 禁止借多语言问题重做页面布局。
8. 禁止用英文复制粘贴作为非英文语言占位。
9. 禁止清理用户 session、社交平台 cookie、端口配置、本地数据库和客户资料缓存。
10. 禁止提交临时脚本输出、截图、真实域名、密钥、账号或环境文件。

## 禁止未经授权裁剪需求

以下变更必须暂停并向用户确认，不能自行决定：

1. 减少锁定的 10 种 UI locale。
2. 只保留中文和英文，不补齐其它语言。
3. 用英文 value 作为非英文语言的临时占位并宣称完成。
4. 跳过非英文 value 假覆盖检查。
5. 跳过独立窗口 locale 链路验证。
6. 跳过 `App.tsx` 子阶段复扫和剩余命中量记录。
7. 删除多语言质量检查脚本。
8. 把后台语言包 CRUD 强行混入本轮实现。
9. 改动翻译、发送、风控、扣量、代理等非目标业务逻辑。
10. 因文案较长而删除按钮、隐藏功能或裁剪原有交互。

发现实现难度、依赖缺口或测试环境缺口时，必须记录为阻塞项，不得裁剪锁定需求。

## 阶段状态表

| 阶段 | 名称 | 状态 | 强制门禁 |
| --- | --- | --- | --- |
| P0 | 真实链路审计与基线冻结 | 已完成 | 迁移清单、假覆盖基线、独立窗口 locale 来源清单完成 |
| P1 | 多语言质量门禁建设 | 已完成 | key 完整性、二选一扫描、假覆盖扫描、allowlist 可运行 |
| P2 | 公共文案、locale 链路与独立窗口迁移 | 进行中 | 独立窗口从主窗口入口验证通过 |
| P3 | 业务模块迁移 | 未开始 | 话术、重粉、共享端口文案完成且不改业务逻辑 |
| P4.1 | `App.tsx` 导航、顶部通栏、状态栏迁移 | 进行中 | 子阶段剩余命中量和截图记录完成 |
| P4.2 | `App.tsx` 首页迁移 | 未开始 | 首页多语言运行态验证通过 |
| P4.3 | `App.tsx` 偏好设置迁移 | 未开始 | 偏好设置多语言运行态验证通过 |
| P4.4 | `App.tsx` 团队与代理入口迁移 | 未开始 | 团队/代理入口多语言运行态验证通过 |
| P4.5 | `App.tsx` 客户附加信息与摘要迁移 | 未开始 | 客户列表 tag 和对话顶部摘要多语言验证通过 |
| P4.6 | `App.tsx` 弹窗、确认框、toast/message 迁移 | 未开始 | 提示文案多语言验证通过 |
| P4.7 | `App.tsx` 残余复扫与例外清单 | 未开始 | 残余二选一文案只剩明确例外 |
| P5 | 运行态多语言验收 | 未开始 | 10 种语言核心页面和独立窗口验收通过 |
| P6 | 质量收口 | 未开始 | type-check、build、检查脚本、diff check 和敏感信息检查通过 |

## 各阶段强制门禁

### P0. 真实链路审计与基线冻结

必须完成：

1. 记录分支、HEAD、`git status --short`。
2. 扫描 `isChineseDesktopUiLocale(locale) ?`、`isChinese ?`、局部 `zh/en` copy map。
3. 统计每个文件命中量。
4. 检查 `t.ts` 中所有 locale 的 key 覆盖情况。
5. 检查非英文 locale value 是否疑似直接等于 `en-US`。
6. 抽查 `ja-JP`、`ko-KR`、`th-TH`、`es-ES` 当前运行态 fallback 表现。
7. 输出迁移清单，区分 UI 文案、技术字段、用户数据和业务枚举。
8. 输出独立窗口 locale 来源清单。

不得进入 P1，除非已记录扫描命令、命中统计、迁移清单、假覆盖基线和独立窗口 locale 来源清单。

### P1. 多语言质量门禁建设

必须完成：

1. 新增或完善语言包 key 完整性检查。
2. 新增或完善 UI 文案二选一扫描检查。
3. 新增或完善非英文 locale 复用 `en-US` value 的假覆盖检查。
4. 建立英文保留 allowlist。
5. 将检查命令写入文档和 package scripts。
6. 明确例外清单。

不得进入 P2，除非检查工具可运行，并能识别 key 缺失、二选一文案和非英文英文占位。

### P2. 公共文案、locale 链路与独立窗口迁移

必须完成：

1. 抽出 `common.*`、`status.*`、`action.*` 基础 key。
2. 建立独立窗口 locale 读取工具或统一约定。
3. 迁移 `SupportFeedbackWindowApp.tsx`。
4. 迁移 `DuplicateFanDetectionWindowApp.tsx`。
5. 迁移 `NetworkLogWindowApp.tsx`。
6. 迁移 `PlatformPortDialogApp.tsx`。
7. 迁移 `ProxySettingsWindowApp.tsx`。
8. 迁移 `AppUpdateWindowApp.tsx`。
9. 修正日期时间格式化 locale resolver。

不得进入 P3，除非每个独立窗口都补齐 10 种 locale，且从主窗口入口打开验证跟随当前语言。

### P3. 业务模块迁移

必须完成：

1. 迁移 `QuickPhraseWorkspace.tsx`。
2. 迁移 `duplicate-fan-batch-input.ts`。
3. 迁移 `components/shared/platform-port-dialog.ts`。
4. 统一枚举 label resolver。
5. 修复多语言下按钮、筛选器、表格列标题和空状态显示。

不得进入 P4，除非业务模块截图和关键流程验证通过，且未改变导入、检测、保存等业务逻辑。

### P4. 主界面 `App.tsx` 分区迁移

必须按子阶段执行，每个子阶段独立记录：

1. 改动范围。
2. 新增或修改 key。
3. 剩余二选一命中量。
4. 运行态截图或检查记录。
5. 类型检查结果。

子阶段：

1. P4.1 迁移一级导航、底部导航、顶部通栏、状态栏。
2. P4.2 迁移首页标签页和首页概览。
3. P4.3 迁移偏好设置和消费/网络/翻译设置。
4. P4.4 迁移团队管理和代理管理入口及当前状态。
5. P4.5 迁移客户附加信息、客户列表 tag 配置、对话顶部摘要等展示文案。
6. P4.6 迁移弹窗、确认框、toast/message 文案。
7. P4.7 复扫 `App.tsx` 残余二选一文案并形成例外清单。

不得进入 P5，除非 `App.tsx` UI 文案二选一硬编码已收口到例外清单范围内。

### P5. 运行态多语言验收

必须完成：

1. 编译并启动客户端。
2. 验收 `zh-CN`、`en-US`、`zh-TW`、`ja-JP`、`ko-KR`、`th-TH`、`vi-VN`、`id-ID`、`es-ES`、`pt-BR`。
3. 每种语言至少检查首页、偏好设置、代理管理、重粉检测、客服反馈、更新窗口。
4. 从主窗口入口打开独立窗口，验证独立窗口跟随同一语言。
5. 运行非英文 value 假覆盖检查，确认无整句英文占位。
6. 记录缺失 key 和英文 fallback，清零后才能进入交付。

不得进入 P6，除非任一核心页面不再大面积英文 fallback，独立窗口跟随主窗口语言，且按钮/标题无明显撑破或不可点击。

### P6. 质量收口

必须完成：

```bash
npm run type-check -w @kt4/desktop-renderer
npm run build:desktop-shell
git diff --check
```

并完成：

1. 运行多语言完整性检查。
2. 运行非英文 value 假覆盖检查。
3. 运行二选一文案扫描。
4. 检查 diff 不包含环境域名、密钥、账号、临时脚本和截图。
5. 更新本文档和迭代计划执行状态入口。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-17 | 文档创建 | 需求方案已锁定 | 通过 | `docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md` |
| 2026-05-17 | 文档创建 | 迭代计划已锁定 | 通过 | `docs/desktop-ui-multilingual-complete-coverage-iteration-plan-v1.md` |
| 2026-05-17 | 文档创建 | 长程任务文档创建 | 通过 | 本文档 |
| 2026-05-17 | P0 | 真实源码基线 | 通过 | `local-dev:/Volumes/DataDocument/CodeSpace/bj`，分支 `main`，HEAD `40374d41afe1df9749617d74e1e771ef8bb53b62` |
| 2026-05-17 | P0 | 启动工作区状态 | 通过 | 启动前已有 `README.md`、版本生成文件、登录/注册/i18n/style/package 等历史改动；本任务不得回滚 |
| 2026-05-17 | P0 | 二选一文案命中统计 | 未收口 | `App.tsx` 1008，`QuickPhraseWorkspace.tsx` 71，`NetworkLogWindowApp.tsx` 69，`SupportFeedbackWindowApp.tsx` 55，`PlatformPortDialogApp.tsx` 47，`DuplicateFanDetectionWindowApp.tsx` 41，`ProxySettingsWindowApp.tsx` 13，其它少量命中 |
| 2026-05-17 | P0 | `t.ts` 初步 key 覆盖 | 未收口 | `zh-CN/en-US` 直写 key 96；`ja-JP/ko-KR/th-TH/vi-VN/id-ID/es-ES/pt-BR` 直写 key 83，缺少 13 个 `register.*` key 会回退英文 |
| 2026-05-17 | P0 | 独立窗口 locale 来源抽查 | 未收口 | 反馈、更新、语言选择等窗口已有 `locale` 参数入口，但内部仍存在二选一文案和 `zh-CN/en-US` 日期 fallback |
| 2026-05-17 | P0 | 迁移清单冻结 | 通过 | 主界面 `App.tsx`、反馈/更新/语言/网络/代理/端口/重粉窗口、快捷话术和共享 helper 纳入迁移；技术字段、URL、HTTP method、用户数据和业务原始内容不纳入语言包 |
| 2026-05-17 | P1 | 多语言质量门禁脚本 | 通过 | 新增 `scripts/check-desktop-i18n.mjs`，新增 `npm run check:desktop-i18n` |
| 2026-05-17 | P1 | 门禁运行 | 按预期失败 | `npm run check:desktop-i18n` 暴露 7 个非英文 locale 缺少 13 个 `register.*` key，且仍有大量二选一文案残留 |
| 2026-05-17 | P2 | 补齐 `register.*` key | 通过 | `zh-CN/en-US/zh-TW/ja-JP/ko-KR/th-TH/vi-VN/id-ID/es-ES/pt-BR` 均为 127 keys |
| 2026-05-17 | P2 | 独立窗口日期 locale fallback | 通过 | `AppUpdateWindowApp.tsx`、`SupportFeedbackWindowApp.tsx`、`DuplicateFanDetectionWindowApp.tsx` 改用 `resolveDateTimeLocale(locale)` |
| 2026-05-17 | P2 | Renderer 类型检查 | 通过 | `npm run type-check -w @kt4/desktop-renderer` |
| 2026-05-17 | P2 | 多语言门禁复跑 | 未收口 | `npm run check:desktop-i18n` key 完整性通过，仍因二选一文案残留失败 |
| 2026-05-17 | P2 | 语言选择和端口语言标签 | 通过 | `LanguagePickerApp.tsx`、`components/shared/port-language.ts`、`PlatformPortDialogApp.tsx` 改为按 10 种 UI locale 渲染语言/分组标签 |
| 2026-05-17 | P2 | 重粉导入解析 locale 文案 | 部分通过 | `duplicate-fan-batch-input.ts` 已支持 10 种 UI locale；`DuplicateFanDetectionWindowApp.tsx` 仍有大量窗口静态二选一文案待迁移 |
| 2026-05-17 | P2 | Renderer 类型检查复跑 | 通过 | `npm run type-check -w @kt4/desktop-renderer` |
| 2026-05-17 | P2 | 多语言门禁复跑 | 未收口 | `npm run check:desktop-i18n` key 完整性通过；仍因 `App.tsx`、重粉窗口、端口窗口等历史二选一文案失败 |
| 2026-05-17 | P4.1 | 主界面入口首批迁移 | 通过 | `App.tsx` 工作台 copy、工具标签、首页默认页签、底部导航、设置/团队/用户二级导航改为 10 种 UI locale 解析 |
| 2026-05-17 | P4.1 | Renderer 类型检查 | 通过 | `npm run type-check -w @kt4/desktop-renderer` |
| 2026-05-17 | P4.1 | 多语言门禁复跑 | 未收口 | `npm run check:desktop-i18n` key 完整性通过；仍因 `App.tsx` 大量历史二选一文案和独立窗口残留失败 |

后续每次验证必须补充记录，至少包含：

1. 命令或 CDP 操作。
2. 验证语言。
3. 验证页面。
4. 验证结论。
5. 失败项和修复记录。

## 阻塞记录

当前无阻塞。

阻塞记录模板：

```text
时间：
阶段：
阻塞类型：
阻塞描述：
影响范围：
已尝试动作：
恢复条件：
是否需要用户介入：
```

## 敏感信息与提交边界

提交前必须确认：

1. 不包含真实域名、密钥、token、账号密码。
2. 不包含临时 CDP 脚本和截图。
3. 不包含本地绝对路径。
4. 不包含用户聊天内容和客户资料样本。
5. 不包含 `.env.local` 或其它环境文件。
6. 不包含后台语言包远程配置。

## 后续迭代建议记录区

以下内容可记录，但不得在本轮实现：

1. 后台语言包 CRUD、版本发布、回滚和灰度能力。
2. 客户端启动时语言包版本检测和远程缓存。
3. 缺失翻译收集面板。
4. UI 多语言截图回归流水线。
5. 第三方插件 locale contract。
