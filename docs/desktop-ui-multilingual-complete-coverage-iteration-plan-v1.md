# 客户端 UI 多语言完整覆盖迭代计划 V1

## 文档状态

- 创建日期：2026-05-17
- 文档类型：迭代计划
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:<desktop-client-worktree>`
- 当前状态：已锁定
- 锁定日期：2026-05-17
- 最近更新：2026-05-17
- 关联需求：`docs/desktop-ui-multilingual-complete-coverage-requirements-v1.md`
- 长程任务：`docs/desktop-ui-multilingual-complete-coverage-unattended-task-v1.md`
- 最近审阅结论：已补齐非英文假覆盖检查、独立窗口 locale 链路、远程语言包边界和 `App.tsx` 分段接力，达到可锁定标准。

## 执行状态入口

当前阶段：需求方案、迭代计划和长程无人值守执行文档已锁定，P0/P1 已完成，P2 进行中，P4.1 已开始处理主界面高频可见入口。

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 已定义根因、目标、边界、验收和风险控制。 |
| 迭代计划 | 已锁定 | 已拆分阶段、候选落点、强制门禁和验证要求。 |
| 长程任务 | 已启动 | `docs/desktop-ui-multilingual-complete-coverage-unattended-task-v1.md` 已创建并作为执行入口。 |
| 客户端实现 | P2/P4.1 进行中 | 已补齐 `register.*` key，修复部分独立窗口日期 locale fallback，语言选择/端口语言标签已支持 10 种 UI locale；`App.tsx` 工作台 copy、底部导航、设置/团队/用户二级导航已开始使用 10 种 UI locale。 |
| 后台语言包 CRUD | 未纳入本轮实现 | 作为后续独立迭代，当前只做客户端 key 化和内置语言包完整覆盖。 |
| 非英文 value 质量门禁 | 已建立 | `npm run check:desktop-i18n` 已能暴露 key 缺失、二选一文案和疑似英文复用。 |
| 独立窗口 locale 链路 | 已完成 P0 审计 | 已确认部分窗口有 `locale` 参数入口，但内部仍有二选一文案和日期 fallback，P2 处理。 |

下一步入口：

1. 继续按 `docs/desktop-ui-multilingual-complete-coverage-unattended-task-v1.md` 执行 P2。
2. 迁移独立窗口内剩余二选一 UI 文案，持续复跑 `npm run check:desktop-i18n`。
3. 继续收口 `App.tsx` P4.1 剩余顶部通栏、状态栏和提示文案，再处理 `SupportFeedbackWindowApp.tsx`、`NetworkLogWindowApp.tsx`、`ProxySettingsWindowApp.tsx` 等窗口残留。
4. 未经用户授权，不执行打包、发布或推送。

状态更新规则：每个阶段完成后，必须更新长程任务文档中的阶段状态、改动文件、验证命令、验证结果和遗留风险。

## 1. 迭代目标

1. 修复非中英文语言切换后大量界面仍显示英文的问题。
2. 将客户端静态 UI 文案统一迁移到多语言 key。
3. 建立多语言完整性检查和硬编码二选一文案扫描门禁。
4. 保持现有中英文体验不退化。
5. 为后续后台语言包 CRUD 和远程语言包更新预留结构。
6. 防止非英文语言直接复用英文 value 造成假多语言覆盖。
7. 确保独立窗口跟随主窗口当前 UI 语言。

## 2. 范围约束

### 2.1 必须覆盖

1. `apps/desktop-renderer/src/i18n/t.ts` 字典和 `t()` 调用链。
2. `apps/desktop-renderer/src/App.tsx` 中的主界面静态文案。
3. `SupportFeedbackWindowApp.tsx`。
4. `DuplicateFanDetectionWindowApp.tsx`。
5. `QuickPhraseWorkspace.tsx`。
6. `NetworkLogWindowApp.tsx`。
7. `PlatformPortDialogApp.tsx`。
8. `ProxySettingsWindowApp.tsx`。
9. `AppUpdateWindowApp.tsx`。
10. `LanguagePickerApp.tsx` 与 locale label 辅助逻辑。
11. `duplicate-fan-batch-input.ts` 和 `components/shared/platform-port-dialog.ts` 中的 UI label。

### 2.2 禁止超纲

1. 不改翻译服务链路。
2. 不改聊天消息自动翻译逻辑。
3. 不改发送、风控、扣量、队列和代理业务逻辑。
4. 不重构窗口布局。
5. 不引入新 UI 框架。
6. 不在本轮实现后台语言包 CRUD。
7. 不提交临时扫描脚本输出、截图和真实环境配置。
8. 不接入远程语言包版本检测和下载请求。
9. 不通过复制英文 value 作为非英文语言占位来规避 key 完整性检查。

## 3. 候选改动落点

实现前必须重新确认真实文件，不得只按本文档记忆修改。

### 3.1 字典与工具

- `apps/desktop-renderer/src/i18n/t.ts`
- `apps/desktop-renderer/src/i18n/locales.ts`
- 可新增 `apps/desktop-renderer/src/i18n/check-*` 或 `scripts/*`，具体位置以仓库现有脚本规范为准。
- 检查工具必须覆盖 key 完整性、二选一文案扫描、非英文 value 疑似复用英文扫描、allowlist 校验。

### 3.2 主界面

- `apps/desktop-renderer/src/App.tsx`

### 3.3 独立窗口

- `apps/desktop-renderer/src/SupportFeedbackWindowApp.tsx`
- `apps/desktop-renderer/src/DuplicateFanDetectionWindowApp.tsx`
- `apps/desktop-renderer/src/NetworkLogWindowApp.tsx`
- `apps/desktop-renderer/src/ProxySettingsWindowApp.tsx`
- `apps/desktop-renderer/src/PlatformPortDialogApp.tsx`
- `apps/desktop-renderer/src/AppUpdateWindowApp.tsx`
- `apps/desktop-renderer/src/LanguagePickerApp.tsx`

每个独立窗口还必须确认 locale 来源：

1. 打开窗口时是否携带当前主窗口 locale。
2. preload/bridge 是否传递 locale。
3. renderer 是否从统一偏好存储读取 locale。
4. fallback 是否只作为异常兜底，而不是默认走 `en-US`。

### 3.4 业务模块

- `apps/desktop-renderer/src/QuickPhraseWorkspace.tsx`
- `apps/desktop-renderer/src/duplicate-fan-batch-input.ts`
- `apps/desktop-renderer/src/components/shared/platform-port-dialog.ts`

## 4. 阶段计划

### P0：真实链路审计与基线冻结

目标：明确所有中英文二选一文案和字典缺口。

任务：

1. 记录 `local-dev:<desktop-client-worktree>` 分支、HEAD、`git status --short`。
2. 扫描 `isChineseDesktopUiLocale(locale) ?`、`isChinese ?`、局部 `zh/en` copy map。
3. 统计每个文件的命中量。
4. 检查 `t.ts` 中所有 locale 的 key 覆盖情况。
5. 检查非英文 locale value 是否疑似直接等于 `en-US`。
6. 抽查 `ja-JP`、`ko-KR`、`th-TH`、`es-ES` 当前运行态 fallback 表现。
7. 输出迁移清单，区分 UI 文案、技术字段、用户数据和业务枚举。
8. 输出独立窗口 locale 来源清单。

强制门禁：

1. 未形成迁移清单前不得开始大范围替换。
2. 未区分技术字段和 UI 文案前不得批量改字符串。
3. 不得把用户数据纳入语言包。
4. 未建立非英文 value 假覆盖检查前，不得宣称多语言完整覆盖。
5. 未确认独立窗口 locale 来源前，不得迁移独立窗口为完成状态。

验证记录：扫描命令、命中统计、迁移清单、运行态截图或记录。

### P1：多语言质量门禁建设

目标：先建立防回归机制。

任务：

1. 新增或完善语言包 key 完整性检查。
2. 新增或完善 UI 文案二选一扫描检查。
3. 检查所有支持 locale 是否拥有同一组 key。
4. 检查非英文 locale 是否大面积复用 `en-US` value。
5. 建立英文保留 allowlist，例如品牌名、平台名、协议名、技术缩写、HTTP method、URL、API、CDP、ID。
6. 将检查命令写入文档和 package scripts，是否接入 CI 由后续决定。
7. 明确允许例外清单，例如 `LanguagePicker` 内语言名称展示可按产品策略保留双语名称。

强制门禁：

1. 检查脚本不得误报大量技术字段导致不可用。
2. 例外必须显式记录，不允许口头跳过。
3. 只做检查，不改变业务运行逻辑。
4. 非英文 value 与 `en-US` 完全一致时，必须失败或进入显式 allowlist。

验证记录：检查命令、失败样例、修复后通过结果。

### P2：公共文案、locale 链路与独立窗口迁移

目标：先迁移风险较低、边界清晰的窗口和公共文案。

任务：

1. 抽出 `common.*`、`status.*`、`action.*` 基础 key。
2. 建立独立窗口 locale 读取工具或统一约定。
3. 迁移 `SupportFeedbackWindowApp.tsx`。
4. 迁移 `DuplicateFanDetectionWindowApp.tsx`。
5. 迁移 `NetworkLogWindowApp.tsx`。
6. 迁移 `PlatformPortDialogApp.tsx`。
7. 迁移 `ProxySettingsWindowApp.tsx`。
8. 迁移 `AppUpdateWindowApp.tsx`。
9. 修正日期时间格式化 locale resolver。

强制门禁：

1. 每迁移一个窗口必须补齐全部 10 个 locale。
2. 不得用空字符串占位。
3. 不得用英文复制粘贴假装其它语言已完成。
4. 不得改变原窗口业务行为。
5. 每个独立窗口必须从主窗口入口打开验证 locale，不能只直接访问窗口页面。

验证记录：每个窗口的 key 清单、类型检查、运行态截图。

### P3：业务模块迁移

目标：迁移可独立验收的业务模块。

任务：

1. 迁移 `QuickPhraseWorkspace.tsx`。
2. 迁移 `duplicate-fan-batch-input.ts`。
3. 迁移 `components/shared/platform-port-dialog.ts`。
4. 统一枚举 label resolver。
5. 修复多语言下按钮、筛选器、表格列标题和空状态显示。

强制门禁：

1. 表格列标题和按钮不得出现英文 fallback。
2. 导入/确认/错误文案不得回退英文。
3. 不得改变导入解析和检测逻辑。

验证记录：模块截图、关键流程手动验证记录。

### P4：主界面 `App.tsx` 分区迁移

目标：处理最大风险文件，按区域分批收口。

任务：

1. P4.1 迁移一级导航、底部导航、顶部通栏、状态栏。
2. P4.2 迁移首页标签页和首页概览。
3. P4.3 迁移偏好设置和消费/网络/翻译设置。
4. P4.4 迁移团队管理和代理管理入口及当前状态。
5. P4.5 迁移客户附加信息、客户列表 tag 配置、对话顶部摘要等展示文案。
6. P4.6 迁移弹窗、确认框、toast/message 文案。
7. P4.7 复扫 `App.tsx` 残余二选一文案并形成例外清单。

强制门禁：

1. `App.tsx` 每次改动必须控制范围，避免一次性难以 review。
2. 不得顺带重构业务状态。
3. 不得引入额外渲染抖动。
4. 不得影响 WhatsApp/Telegram web session。
5. 每个 P4 子阶段必须可独立接力，记录改动范围、剩余命中量和验证结果。

验证记录：分区 diff 摘要、截图、类型检查。

### P5：运行态多语言验收

目标：证明多语言切换真实有效。

任务：

1. 编译并启动客户端。
2. 使用 CDP 或手工路径切换语言。
3. 验收以下语言：
   - `zh-CN`
   - `en-US`
   - `zh-TW`
   - `ja-JP`
   - `ko-KR`
   - `th-TH`
   - `vi-VN`
   - `id-ID`
   - `es-ES`
   - `pt-BR`
4. 每种语言至少检查首页、偏好设置、代理管理、重粉检测、客服反馈、更新窗口。
5. 记录缺失 key 和英文 fallback，清零后才能进入交付。
6. 从主窗口入口打开独立窗口，验证独立窗口跟随同一语言。
7. 运行非英文 value 假覆盖检查，确认无整句英文占位。

强制门禁：

1. 任一核心页面仍大面积英文 fallback，不得交付。
2. 任一支持语言 key 缺失，不得交付。
3. 发现按钮被撑破、标题换行异常或不可点击，必须修复。
4. 独立窗口不跟随主窗口语言，不得交付。
5. 非英文 locale 大面积复用英文 value，不得交付。

验证记录：截图路径、语言列表、问题清单、修复记录。

### P6：质量收口

目标：保证可提交、可接力、可回滚。

任务：

1. 运行类型检查。
2. 运行桌面构建。
3. 运行多语言完整性检查。
4. 运行非英文 value 假覆盖检查。
5. 运行二选一文案扫描。
6. 运行 `git diff --check`。
7. 检查 diff 不包含敏感信息。
8. 更新执行文档和验证归档。

建议命令：

```bash
npm run type-check -w @kt4/desktop-renderer
npm run build:desktop-shell
git diff --check
```

具体命令以仓库实际 package scripts 为准，执行前必须先确认。

强制门禁：

1. 类型检查失败不得交付。
2. 构建失败不得交付。
3. 多语言检查失败不得交付。
4. 未更新验证归档不得进入提交。

## 5. 验收标准

1. 已支持的 10 种 UI 语言均可切换。
2. 非中英文语言核心界面不再大面积显示英文。
3. 所有 locale key 完整性检查通过。
4. 非英文 value 假覆盖检查通过，允许英文项均有 allowlist 说明。
5. UI 文案渲染路径中的二选一硬编码已收口到例外清单范围内。
6. 首页、偏好设置、代理管理、重粉检测、快捷话术、客服反馈、更新窗口均通过运行态验收。
7. 独立窗口从主窗口入口打开后跟随当前 UI 语言。
8. 现有中文和英文体验不退化。
9. 不影响用户登录、平台 web session、客户资料缓存和翻译发送链路。

## 6. 对现有功能无破坏性要求

1. 语言切换只影响 UI 静态文案。
2. 不清理用户 token、cookie、端口配置、代理配置、本地数据库和客户资料缓存。
3. 不改变翻译 provider、扣量、风控和发送策略。
4. 不改变后台接口协议。
5. 不改变窗口打开方式和主窗口布局。

## 7. 风险与回滚

### 风险

1. `App.tsx` 改动范围大，容易和其它迭代冲突。
2. 多语言文案长度可能导致布局回归。
3. 机翻文案可能不够产品化。
4. 如果后台语言包后续接入时缺少版本治理，可能覆盖错误文案。

### 回滚

1. 本轮主要改动应集中在 renderer 字典和 UI 文案调用。
2. 如出现严重回归，可按模块回滚对应窗口或页面的 key 化改动。
3. 回滚不得删除新增的检查脚本，除非检查脚本本身导致误伤。
4. 回滚后必须保留缺失语言问题记录，避免误判为已解决。

## 8. 后续联动建议

1. 后台语言包 CRUD 另起需求，覆盖语言包 key/value、版本发布、回滚、校验。
2. 客户端启动时语言包版本检测另起实现计划，依赖本轮 key 化完成。
3. 插件系统增加 locale contract，要求插件也使用统一语言包。
4. 建立多语言截图回归流水线，优先覆盖核心窗口。
