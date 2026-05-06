# 客户端客服反馈模块迭代计划 V1

状态：已锁定
创建日期：2026-05-06
最近审阅日期：2026-05-06
锁定日期：2026-05-06
需求方案：`docs/desktop-support-feedback-requirements-v1.md`
长程执行：`docs/desktop-support-feedback-unattended-task-v1.md`

## Execution Status

当前阶段：`P7 已完成：客服反馈第一期闭环已部署并通过 smoke`

已完成：

1. 需求方案已锁定，并通过生产级可锁定审阅。
2. 迭代计划已锁定，并完成阶段拆分、范围约束、质量门槛和接力入口。
3. 长程开发任务/无人值守执行文档已创建：`docs/desktop-support-feedback-unattended-task-v1.md`。
4. 已在 `/data/Kt/repos/kt4-support-service` 创建本地 Go 服务骨架、合同常量、合同快照接口和 README。
5. 已在 `/data/Kt/repos/kt4-support-admin` 创建本地 remote ESM 插件骨架、manifest、权限、代理、占位页面和 README。
6. 已设置本地 Git remote：`git@github.com:kt4-0/kt4-support-service.git`、`git@github.com:kt4-0/kt4-support-admin.git`。
7. `kt4-support-service` 已提交并推送：`2177254 feat: initialize support service contract`。
8. `kt4-support-admin` 已提交并推送：`16adf8e feat: initialize support admin plugin`。
9. P0 仓库与合同冻结已完成。
10. `kt4-support-service` P1 最小工单闭环已提交并推送：`ed18b8c feat: add support ticket service flow`。
11. `kt4-support-service` P2 附件引用与诊断快照已提交并推送：`04e40a5 feat: add support attachments and diagnostics`。
12. P3 客户端基础入口已落地到 `local-dev:/Volumes/DataDocument/CodeSpace/bj`：顶部导航静音按钮前反馈入口、提交反馈、诊断开关、我的反馈列表、工单详情、用户补充回复、网络失败草稿保留。
13. P3/P4 客户端场景化承载、自动截图、附件目录和提交 smoke 已在 `desktop-support-feedback-contextual-container-unattended-task-v1.md` 完成归档。
14. P4 后台客服插件已补齐真实列表、详情抽屉、Tabs、回复、备注、状态、附件诊断、Telegram 设置和审计页面。
15. P5 客服角色、菜单种子和后台代理权限颗粒度已补齐：`support_agent`、`support_manager` 可在角色管理中出现。
16. P6 `kt4-support-service` 已补齐 PostgreSQL 持久化、Telegram 设置接口、异步新工单通知和平台级通知兜底。
17. P7 当前测试环境已部署 `kt4-support-service`、`kt4-support-admin`、`kt4-admin-service`、`kt4-org-service` 并通过 smoke。

下一步：

1. 无未完成开发阶段。
2. 等待用户在当前测试环境体验客服中心入口、反馈提交和后台处理。
3. 如体验通过，再按发布流程执行客户端打包和跨仓库提交推送。

阻塞项：

无。

最近一次验证：

1. 2026-05-06 需求方案和迭代计划已锁定。
2. 2026-05-06 长程执行文档已创建并建立关联。
3. 2026-05-06 已按授权补充客户端客服反馈主入口位置：顶部导航通栏，静音按钮前。
4. 2026-05-06 `kt4-support-service` 执行 `go test ./...` 通过。
5. 2026-05-06 `kt4-support-admin` 执行 `npm run check`、`npm run build` 通过。
6. 2026-05-06 `kt4-support-service` 和 `kt4-support-admin` 远端探测失败：`Repository not found`。
7. 2026-05-06 两个 GitHub 远端仓库创建后重新推送成功。
8. 2026-05-06 `kt4-support-service` P1 执行 `go test ./...`、`git diff --check` 通过并推送 `ed18b8c`。
9. 2026-05-06 `kt4-support-service` P2 执行 `go test ./...`、`git diff --check` 通过并推送 `04e40a5`。
10. 2026-05-06 P3 客户端基础入口执行 `npm run type-check -w @kt4/contracts`、`npm run build -w @kt4/contracts`、`npm run type-check -w @kt4/communication`、`npm run build -w @kt4/communication`、`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-renderer` 通过。
11. 2026-05-06 P3 客户端基础入口执行 `git diff --check` 通过。
12. 2026-05-06 `kt4-support-admin` 执行 `npm run check && npm run build` 通过，真实客服中心页面已生成 remote ESM 产物。
13. 2026-05-06 `kt4-support-service` 执行 `go test ./...` 通过，PostgreSQL 存储、附件角色、Telegram 设置接口已覆盖。
14. 2026-05-06 `kt4-admin-service` 执行 `go test ./...` 通过，客服插件代理按方法和路径匹配权限。
15. 2026-05-06 `kt4-org-service` 执行 `go test ./...` 通过，客服角色和菜单种子已生效。
16. 2026-05-06 当前测试环境 smoke 通过：客服服务健康、Telegram 设置接口、创建工单、机构客服查看详情、客服角色种子、插件静态文件均可用。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断后接力者必须先阅读本节，再阅读需求方案。
3. 如发现需求冲突，必须记录阻塞，不得自行裁剪。
4. 接力执行必须同步更新长程执行文档的执行状态与验证归档。

## 迭代目标

完成客户端客服反馈第一期闭环：

1. 客户端可提交反馈、图片、附件和诊断摘要。
2. 后台客服可查看、回复、备注和流转状态。
3. 新增客服角色与权限。
4. Telegram Bot 可绑定群并接收新工单推送。
5. 客户端可查看工单状态和客服回复。
6. 全链路可审计、可脱敏、可追踪。

## 范围约束

必须实现：

1. `kt4-support-service` 工单事实源。
2. `kt4-support-admin` 后台客服插件。
3. `kt4-desktop-client` 反馈入口、提交、我的反馈。
4. `kt4-admin-service` 插件注册、代理和客服权限。
5. `kt4-auth-service` 或权限种子支持客服角色。
6. `kt4-asset-service` 附件上传复用。
7. Telegram Bot 绑定、群绑定、测试发送和新工单推送。
8. 诊断字段白名单和服务端二次脱敏。
9. 操作审计。

禁止实现：

1. 完整 CRM。
2. 实时在线客服聊天。
3. AI 自动处理。
4. Telegram 群普通消息自动转用户回复。
5. 默认上传完整聊天记录、token、cookie、密码或完整日志。
6. 改动风控、账务、翻译、客户档案事实源。
7. 用 `kt4-admin-service`、`kt4-private-service` 或 `kt4-risk-admin` 承接工单主数据。

## 阶段计划

### P0. 仓库与合同冻结

任务：

1. 确认并创建 `kt4-support-service`。
2. 确认并创建 `kt4-support-admin`。
3. 冻结工单、消息、附件、诊断、Telegram 绑定和审计合同。
4. 冻结状态枚举：
   - `open`
   - `processing`
   - `waiting_user`
   - `resolved`
   - `closed`
5. 冻结权限点：
   - `support.ticket.view`
   - `support.ticket.reply`
   - `support.ticket.status.manage`
   - `support.ticket.assign`
   - `support.ticket.internal_note`
   - `support.ticket.diagnostic.view`
   - `support.bot.view`
   - `support.bot.manage`
   - `support.audit.view`

建议文件：

1. `kt4-support-service/go.mod`
2. `kt4-support-service/internal/domain/support/model.go`
3. `kt4-support-admin/manifest.json`
4. `kt4-admin-service/internal/repository/plugin_registry.go`

阶段门禁：

1. 合同字段命名稳定。
2. 状态和权限在服务端、后台插件和 README 中一致。
3. 不复用错误业务域作为事实源。

验证：

1. `go test ./...`
2. `npm run check`

### P1. 支持服务最小工单闭环

任务：

1. 实现工单创建。
2. 实现我的工单列表和详情。
3. 实现客服工单列表和详情。
4. 实现用户补充消息。
5. 实现客服回复、内部备注和状态流转。
6. 实现 PostgreSQL migration。
7. 实现审计日志。
8. 实现基础权限和机构隔离。

建议接口：

1. `POST /api/v1/support/tickets`
2. `GET /api/v1/support/my/tickets`
3. `GET /api/v1/support/my/tickets/{ticketId}`
4. `POST /api/v1/support/my/tickets/{ticketId}/messages`
5. `GET /api/v1/support/admin/tickets`
6. `GET /api/v1/support/admin/tickets/{ticketId}`
7. `POST /api/v1/support/admin/tickets/{ticketId}/messages`
8. `POST /api/v1/support/admin/tickets/{ticketId}/notes`
9. `PUT /api/v1/support/admin/tickets/{ticketId}/status`

阶段门禁：

1. 工单状态流转符合需求方案。
2. 用户只能看自己的工单。
3. 机构客服不能越权访问其它机构工单。
4. 用户可见回复和内部备注严格隔离。
5. 所有写操作有审计。

验证：

1. `go test ./...`
2. HTTP handler 单元测试覆盖创建、查询、回复、备注、状态、越权。
3. migration dry-run 或集成测试通过。

### P2. 附件与诊断快照

任务：

1. 对接 `kt4-asset-service` 上传授权。
2. 保存附件引用、文件名、大小、类型和上传状态。
3. 定义诊断快照白名单。
4. 实现服务端二次脱敏。
5. 附件失败不阻断纯文本反馈。
6. 后台详情支持附件列表和诊断详情接口。

诊断字段：

1. 客户端版本、构建号、平台。
2. 操作系统、CPU 架构、内存。
3. 进程资源占用摘要。
4. 登录账号、机构、团队。
5. 当前社交平台、账号标识和昵称。
6. 注入状态、代理状态、运行时桥状态。
7. 最近错误摘要和网络失败摘要。

阶段门禁：

1. token、cookie、密码、完整聊天记录不进入诊断快照。
2. 附件类型、大小、数量受限。
3. 后台诊断详情需要 `support.ticket.diagnostic.view`。
4. 附件访问受工单权限控制。

验证：

1. 服务端脱敏单元测试。
2. 附件元数据测试。
3. 客户端诊断字段快照测试。

### P3. 客户端反馈入口与我的反馈

任务：

1. 在顶部导航通栏增加 `反馈` 主入口，位置固定在静音按钮前。
2. 实现反馈弹窗或侧滑窗口。
3. 支持类型、标题、描述、附件、诊断开关。
4. 实现截图、粘贴图片、拖拽文件和本地选择。
5. 实现提交成功工单号展示。
6. 实现我的反馈列表和详情。
7. 支持用户补充信息。
8. 支持网络失败时保留草稿并重试。

建议文件：

1. `apps/desktop-renderer/src/App.tsx`
2. `apps/desktop-renderer/src/styles.css`
3. `apps/desktop-main/src/index.ts`
4. `apps/desktop-preload/src/index.ts`
5. `packages/contracts/src/support.ts`
6. `packages/communication/src/support-client.ts`

阶段门禁：

1. 主入口位于顶部导航通栏，并在静音按钮前。
2. 入口文案短，不制造噪音。
3. 诊断详情折叠展示。
4. 附件过大时有明确提示，不阻断文本提交。
5. 不自动上传完整日志。
6. 不影响现有社交工作区、翻译、风控、额度状态栏。
7. 不挤压顶部导航标题、账号信息、静音按钮和窗口控制区。

验证：

1. `npm run type-check:packages`
2. `npm run type-check:apps`
3. `npm test -w @kt4/desktop-main`
4. 手动验证提交、附件、诊断开关、草稿重试。

### P4. 后台客服插件

任务：

1. 实现 `kt4-support-admin` manifest。
2. 实现客服中心工单列表。
3. 实现工单详情侧滑窗口和 Tabs：
   - `对话`
   - `诊断`
   - `附件`
   - `审计`
4. 实现客服回复。
5. 实现内部备注。
6. 实现状态流转。
7. 实现 Telegram 设置页或设置 Tab。
8. 接入宿主代理和共享依赖。

阶段门禁：

1. 用户可见回复和内部备注视觉区分明确。
2. 诊断和附件不在列表中过度展示。
3. 无权限时隐藏或禁用对应操作。
4. 插件失败只影响当前路由，不拖垮宿主。

验证：

1. `npm run check`
2. `npm run build`
3. 宿主加载 remote ESM 手动验证。

### P5. 客服角色、权限与宿主注册

任务：

1. 在 `kt4-admin-service` 注册 support 插件。
2. 增加菜单、路由、proxyRoutes。
3. 增加客服角色和权限种子。
4. 后台用户管理支持客服角色展示与授权。
5. 确认成员/客户端成员角色不能误获得客服后台权限。

阶段门禁：

1. 客服角色中文展示正确。
2. 权限边界和菜单展示一致。
3. 客服插件 proxy 不绕过宿主鉴权。
4. 用户管理不破坏现有平台管理员、机构管理员、客户端成员逻辑。

验证：

1. `go test ./...` for `kt4-admin-service`
2. `npm run build` for `kt4-admin-web`
3. 后台角色授权手动验证。

### P6. Telegram Bot 通知协作

任务：

1. 支持 Bot token 配置和加密存储。
2. 支持群绑定。
3. 支持测试发送。
4. 新工单推送 Telegram 群。
5. 客服回复和状态变化可配置是否推送。
6. Telegram 推送失败进入 retry 或失败审计。
7. 预留 command/webhook 自动化入口，但不在第一期启用群内回复。

阶段门禁：

1. 群消息只包含脱敏摘要和后台链接。
2. Bot token 不明文输出到日志、审计或前端。
3. 推送失败不影响工单创建。
4. 多群推送互不影响。

验证：

1. Bot 配置单元测试。
2. Telegram client mock 测试。
3. 后台测试发送手动验证。
4. 新工单群推送手动验证。

### P7. 联调与发布

任务：

1. 服务端、后台、客户端全链路联调。
2. 验证平台客服和机构客服权限。
3. 验证附件上传和访问。
4. 验证诊断脱敏。
5. 验证 Telegram 群推送。
6. 补齐 README 和部署说明。
7. 准备灰度发布。

阶段门禁：

1. 客户端提交到后台处理闭环通过。
2. 后台回复在客户端可见。
3. Telegram 推送不泄漏敏感信息。
4. 无权限用户不可访问客服中心。
5. 现有风控、翻译、客户档案、账务、社交工作区不回归。

验证：

1. `go test ./...`
2. `npm run check`
3. `npm run verify:desktop-shell`
4. 客户端 macOS/Windows 手动 smoke。
5. 后台宿主加载插件 smoke。

## 质量验收门槛

功能验收：

1. 客户端能提交反馈并获得工单号。
2. 客户端能上传图片和附件。
3. 客户端能附带诊断摘要。
4. 后台客服能查看详情、回复、备注、改状态。
5. 客户端能查看客服回复。
6. Telegram 群能收到新工单摘要。

安全验收：

1. token、cookie、密码、完整聊天记录不出现在工单、附件元数据、Telegram 消息或日志中。
2. 机构隔离有效。
3. Bot token 加密存储，不返回前端明文。
4. 详细日志必须显式授权。

稳定性验收：

1. 附件上传失败不影响文本反馈提交。
2. Telegram 推送失败不影响工单创建。
3. 客户端采集诊断不阻塞主线程。
4. 网络失败时客户端可保存草稿或提示重试。

兼容性验收：

1. 不破坏桌面端现有登录、翻译、风控、社交工作区和额度展示。
2. 不破坏后台宿主插件加载。
3. 不破坏现有角色和用户管理。

## 接力说明

1. 新建代码前先确认是否已创建 `kt4-support-service` 和 `kt4-support-admin` 仓库。
2. 若仓库尚未创建，先从 P0 创建最小骨架和 README。
3. 每个阶段结束必须更新 Execution Status。
4. 不得未经授权裁剪附件、诊断、后台回复、Telegram 通知这四个核心闭环。
5. 不得把第一期范围扩展成 CRM、实时聊天或 AI 自动客服。
6. 不得把真实 Bot token、域名、用户凭据写入仓库。

## 迭代计划审阅

### 与原需求一致性

结论：通过。

计划覆盖客户端反馈、图片和附件、诊断信息、后台客服角色、Telegram Bot 协作和多人公共处理。

### 任务可接力性

结论：通过。

计划按合同、服务、附件诊断、客户端、后台、权限、Telegram、联调拆分。每阶段都有建议文件、门禁和验证命令。

### 对现有功能无破坏性

结论：通过。

计划明确禁止改动风控、账务、翻译、客户档案事实源，并要求 smoke 验证现有客户端和后台宿主能力。

### 范围是否预期内

结论：通过。

第一期保留生产闭环，把 CRM、实时聊天、AI 自动处理和 Telegram 群内命令回复放入后续扩展。

### 质量验收门槛

结论：通过。

计划补齐功能、安全、稳定性、兼容性四类门槛，可用于阶段验收。

### 执行状态与入口

结论：通过。

文档开头已提供 Execution Status，包含当前阶段、已完成、下一步、阻塞项、最近一次验证和更新规则。

## 审阅结论

本迭代计划与原需求一致，任务可接力，范围收口明确，对现有功能的影响有边界和验证门槛。达到可正式锁定迭代计划标准。当前版本已锁定，并以 `docs/desktop-support-feedback-unattended-task-v1.md` 作为后续长程执行入口。
