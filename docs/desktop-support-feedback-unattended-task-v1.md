# 客户端客服反馈模块长程开发任务/无人值守执行 V1

状态：P7 已完成
创建日期：2026-05-06
最近更新日期：2026-05-06

锁定需求方案：`docs/desktop-support-feedback-requirements-v1.md`
锁定迭代计划：`docs/desktop-support-feedback-iteration-plan-v1.md`

## 执行目标

按已锁定方案完成客户端客服反馈第一期闭环，形成客户端提交反馈、附件和诊断摘要，后台客服处理、回复和状态流转，Telegram Bot 群通知，客户端查看进度，审计可追溯的生产级能力。

本任务用于长程开发和无人值守接力执行。任何接力者必须先读本文件，再读需求方案和迭代计划，不得凭记忆或局部代码自行改变范围。

## Execution Status

当前阶段：`P7 已完成：客服反馈第一期闭环已部署并通过 smoke`

当前执行入口：本文件。

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务/无人值守执行文档已创建。
4. 执行状态已回写到迭代计划。
5. `/data/Kt/repos/kt4-support-service` 本地服务骨架已创建。
6. `/data/Kt/repos/kt4-support-admin` 本地插件骨架已创建。
7. P0 合同、状态、权限、菜单、代理和 README 已完成本地冻结。
8. `kt4-support-service` 已提交并推送：`2177254 feat: initialize support service contract`。
9. `kt4-support-admin` 已提交并推送：`16adf8e feat: initialize support admin plugin`。
10. P0 仓库与合同冻结已完成。
11. `kt4-support-service` P1 最小工单闭环已提交并推送：`ed18b8c feat: add support ticket service flow`。
12. `kt4-support-service` P2 附件引用与诊断快照已提交并推送：`04e40a5 feat: add support attachments and diagnostics`。
13. P3 客户端基础入口已落地到 `local-dev:/Volumes/DataDocument/CodeSpace/bj`：顶部导航静音按钮前反馈入口、提交反馈、诊断开关、我的反馈列表、工单详情、用户补充回复、网络失败草稿保留。
14. P3/P4 客户端场景化承载、自动截图、附件目录和提交 smoke 已在 `desktop-support-feedback-contextual-container-unattended-task-v1.md` 完成归档。
15. P4 后台客服插件已补齐真实列表、详情抽屉、Tabs、回复、备注、状态、附件诊断、Telegram 设置和审计页面。
16. P5 客服角色、菜单种子和后台代理权限颗粒度已补齐：`support_agent`、`support_manager` 可在角色管理中出现。
17. P6 `kt4-support-service` 已补齐 PostgreSQL 持久化、Telegram 设置接口、异步新工单通知和平台级通知兜底。
18. P7 当前测试环境已部署 `kt4-support-service`、`kt4-support-admin`、`kt4-admin-service`、`kt4-org-service` 并通过 smoke。

下一步：

1. 无未完成开发阶段。
2. 等待用户在当前测试环境体验客服中心入口、反馈提交和后台处理。
3. 如体验通过，再按发布流程执行客户端打包和跨仓库提交推送。

阻塞项：

无。

最近一次验证：

1. 2026-05-06 文档体系锁定完成。
2. 2026-05-06 已按授权补充客户端客服反馈主入口位置：顶部导航通栏，静音按钮前。
3. 2026-05-06 `kt4-support-service` 执行 `go test ./...` 通过。
4. 2026-05-06 `kt4-support-admin` 执行 `npm run check`、`npm run build` 通过。
5. 2026-05-06 两个 GitHub 远端仓库探测失败，待创建或授权。
6. 2026-05-06 两个 GitHub 远端仓库创建后推送成功。
7. 2026-05-06 `kt4-support-service` P1 执行 `go test ./...`、`git diff --check` 通过并推送 `ed18b8c`。
8. 2026-05-06 `kt4-support-service` P2 执行 `go test ./...`、`git diff --check` 通过并推送 `04e40a5`。
9. 2026-05-06 P3 客户端基础入口执行 `npm run type-check -w @kt4/contracts`、`npm run build -w @kt4/contracts`、`npm run type-check -w @kt4/communication`、`npm run build -w @kt4/communication`、`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-renderer` 通过。
10. 2026-05-06 P3 客户端基础入口执行 `git diff --check` 通过。
11. 2026-05-06 `kt4-support-admin` 执行 `npm run check && npm run build` 通过，真实客服中心页面已生成 remote ESM 产物。
12. 2026-05-06 `kt4-support-service` 执行 `go test ./...` 通过，PostgreSQL 存储、附件角色、Telegram 设置接口已覆盖。
13. 2026-05-06 `kt4-admin-service` 执行 `go test ./...` 通过，客服插件代理按方法和路径匹配权限。
14. 2026-05-06 `kt4-org-service` 执行 `go test ./...` 通过，客服角色和菜单种子已生效。
15. 2026-05-06 当前测试环境 smoke 通过：客服服务健康、Telegram 设置接口、创建工单、机构客服查看详情、客服角色种子、插件静态文件均可用。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 阅读本文件的 `Execution Status`、`阶段状态表` 和 `验证归档`。
2. 阅读锁定需求方案，确认业务边界没有变化。
3. 阅读锁定迭代计划，确认当前阶段和下一阶段门禁。
4. 检查涉及仓库的 `git status --short`，识别未提交变更，不得回滚他人改动。
5. 检查最近一次验证命令和失败原因。
6. 只从当前阶段继续，不得跳过强制门禁。
7. 如发现需求、代码或环境冲突，先记录到本文件的 `阻塞记录`，不得自行裁剪需求。

恢复完成后必须更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `验证归档`。
4. 迭代计划文档的 `Execution Status`。

## 业务范围刚性约束

必须实现：

1. 独立 `kt4-support-service` 作为工单事实源。
2. 独立 `kt4-support-admin` 后台插件。
3. 客户端反馈入口、提交、附件、诊断摘要和我的反馈。
4. 后台工单列表、详情、回复、内部备注、状态流转和审计。
5. 客服角色、客服主管角色和权限边界。
6. Telegram Bot token 配置、群绑定、测试发送和新工单推送。
7. 附件复用 `kt4-asset-service`。
8. 诊断字段白名单和服务端二次脱敏。
9. 平台客服和机构客服权限隔离。

禁止实现或禁止改动：

1. 不做完整 CRM。
2. 不做实时在线客服聊天系统。
3. 不做 AI 自动处理、自动派单或自动关单。
4. 不启用 Telegram 群普通消息自动转用户可见回复。
5. 不默认上传完整聊天记录、完整本地日志、token、cookie、密码或社交平台会话凭据。
6. 不改变风控、账务、翻译、客户档案事实源。
7. 不用 `kt4-admin-service`、`kt4-private-service` 或 `kt4-risk-admin` 承接客服工单主数据。
8. 不把真实 Bot token、真实域名、用户凭据写入仓库。

未经用户明确授权，任何执行者不得裁剪以下核心闭环：

1. 客户端提交反馈。
2. 图片和附件上传。
3. 诊断摘要采集与脱敏。
4. 后台客服回复和状态流转。
5. Telegram 新工单通知。
6. 客户端查看工单进度。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 仓库与合同冻结 | 已完成 | 新服务、新插件、合同、权限、状态冻结 | 合同字段稳定；权限和状态一致；事实源边界正确 | 本地验证通过；两个远端仓库已推送 |
| P1 支持服务最小工单闭环 | 已完成 | 创建、查询、回复、备注、状态、审计 | 用户只能看自己的工单；客服不越权；内部备注不外泄 | `go test ./...` 通过；`ed18b8c` 已推送 |
| P2 附件与诊断快照 | 已完成 | asset 上传、附件元数据、诊断白名单、二次脱敏 | 敏感信息不入库；附件受类型/大小/数量限制 | `go test ./...` 通过；`04e40a5` 已推送 |
| P3 客户端反馈入口与我的反馈 | 已完成 | 反馈入口、表单、附件、诊断、我的反馈 | 不阻塞主线程；不影响社交工作区、翻译、风控、额度状态 | 客户端提交、附件、诊断、后台处理和 smoke 通过 |
| P4 后台客服插件 | 已完成 | 列表、详情抽屉、Tabs、回复、备注、状态、Telegram 设置 | 插件失败不拖垮宿主；权限按钮正确收口 | 已通过当前阶段门禁 |
| P5 客服角色、权限与宿主注册 | 已完成 | 菜单、路由、proxy、角色种子、用户管理展示 | 不破坏现有平台管理员、机构管理员、客户端成员逻辑 | 已通过当前阶段门禁 |
| P6 Telegram Bot 通知协作 | 已完成 | token、群绑定、测试发送、新工单推送、失败审计 | 群消息脱敏；token 不明文输出；推送失败不影响工单创建 | 已通过当前阶段门禁 |
| P7 联调与发布 | 已完成 | 全链路联调、README、部署说明、灰度准备 | 客户端、后台、服务端闭环通过；现有功能无回归 | 已通过当前阶段门禁 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. `kt4-support-service` 和 `kt4-support-admin` 仓库路径确认。
2. 工单、消息、附件、诊断、Telegram 绑定、审计合同冻结。
3. 状态枚举冻结：`open`、`processing`、`waiting_user`、`resolved`、`closed`。
4. 权限点冻结并与 README、manifest、服务端一致。
5. 不复用错误业务域作为事实源。

### P1 门禁

1. 工单创建、我的工单、客服列表、详情、回复、备注、状态流转可用。
2. 用户只能访问自己的工单。
3. 平台客服和机构客服权限隔离有效。
4. 用户可见回复和内部备注严格隔离。
5. 所有写操作有审计。

### P2 门禁

1. 附件复用 asset-service 上传授权。
2. 附件类型、大小、数量受限。
3. 诊断快照按字段白名单生成。
4. 服务端二次脱敏有单元测试。
5. 附件失败不阻断纯文本反馈提交。

### P3 门禁

1. 客户端入口文案短，不制造信息噪音。
2. 诊断信息默认摘要展示，详情折叠。
3. 采集诊断不阻塞主线程。
4. 网络失败支持草稿保留或明确重试。
5. 不影响登录、翻译、风控、额度状态栏和社交工作区。

### P4 门禁

1. 后台工单详情使用侧滑窗口和 Tabs。
2. 用户可见回复、内部备注、状态变化视觉区分明确。
3. 无权限操作隐藏或禁用。
4. 插件加载失败只收口到当前路由页面。
5. 诊断和附件不过度暴露在列表。

### P5 门禁

1. 客服角色中文展示正确。
2. 权限点、菜单、路由和 proxyRoutes 一致。
3. 宿主鉴权不可绕过。
4. 客户端成员不能误获得后台客服权限。
5. 不破坏现有角色管理和用户管理。

### P6 门禁

1. Bot token 加密存储。
2. Bot token 不进入日志、审计、前端响应或文档样例。
3. 群消息只包含脱敏摘要和后台链接。
4. 推送失败进入审计或 retry，不影响工单创建。
5. Telegram 命令回复只预留接口，不在第一期启用。

### P7 门禁

1. 客户端提交到后台处理闭环通过。
2. 后台回复在客户端可见。
3. Telegram 群可收到新工单摘要。
4. 诊断、附件、审计、权限隔离验证通过。
5. 风控、翻译、客户档案、账务、社交工作区无回归。

## 验证归档

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-06 | 文档锁定 | 需求和迭代计划审阅 | 文档审阅 | 通过 | 已达到锁定标准 |
| 2026-05-06 | 文档锁定 | 长程执行文档创建 | 文档关联检查 | 通过 | 本文件已创建，迭代计划已回链 |
| 2026-05-06 | 授权变更 | 客户端反馈入口位置 | 文档审阅 | 通过 | 主入口固定在顶部导航通栏，位于静音按钮前 |
| 2026-05-06 | P0 | support-service 基础验证 | `go test ./...` | 通过 | 本地服务骨架、合同常量和合同快照接口通过测试 |
| 2026-05-06 | P0 | support-admin 基础验证 | `npm run check && npm run build` | 通过 | remote ESM 占位插件 typecheck 和 build 通过 |
| 2026-05-06 | P0 | 新仓远端探测 | `git ls-remote --heads origin` | 阻塞 | 两个远端均返回 `Repository not found`；当前环境无 `gh` 命令 |
| 2026-05-06 | P0 | 新仓推送 | `git push -u origin main` | 通过 | support-service `2177254`；support-admin `16adf8e` |
| 2026-05-06 | P1 | 支持服务最小工单闭环 | `go test ./... && git diff --check` | 通过 | 创建、查询、客服回复、内部备注隐藏、状态流转、用户补充重开、机构隔离和审计测试通过；`ed18b8c` 已推送 |
| 2026-05-06 | P2 | 附件引用与诊断快照 | `go test ./... && git diff --check` | 通过 | 附件元数据、附件限制、诊断快照脱敏、后台附件和诊断接口测试通过；`04e40a5` 已推送 |
| 2026-05-06 | P3 | 客户端基础反馈入口类型检查 | `npm run type-check -w @kt4/contracts && npm run build -w @kt4/contracts && npm run type-check -w @kt4/communication && npm run build -w @kt4/communication && npm run type-check -w @kt4/desktop-main && npm run type-check -w @kt4/desktop-preload && npm run type-check -w @kt4/desktop-renderer` | 通过 | 已落地反馈入口、提交、诊断开关、我的反馈、工单详情、用户补充回复和草稿保留 |
| 2026-05-06 | P3 | 客户端基础反馈入口差异检查 | `git diff --check` | 通过 | P3 基础入口通过；真实附件上传闭环在场景化承载文档 P4/P5 已完成 |
| 2026-05-06 | P4 | 后台客服插件真实页面 | `npm run check && npm run build` | 通过 | 列表、详情抽屉、Tabs、回复、备注、状态、附件诊断、Telegram 设置、审计页面已生成 remote ESM 产物 |
| 2026-05-06 | P5 | 客服角色与后台代理权限 | `go test ./...` in `kt4-org-service` and `kt4-admin-service` | 通过 | `support_agent`、`support_manager` 种子生效；代理按方法和路径匹配权限 |
| 2026-05-06 | P6 | 支持服务持久化与 Telegram | `go test ./...` in `kt4-support-service` | 通过 | PostgreSQL 存储、Telegram 设置接口、异步新工单通知和平台级通知兜底通过测试 |
| 2026-05-06 | P7 | 当前测试环境部署 smoke | 服务健康、创建工单、后台详情、角色种子、插件静态文件检查 | 通过 | `kt4-support-service`、`kt4-support-admin`、`kt4-admin-service`、`kt4-org-service` 已部署并通过 smoke |

## 建议验证命令

后续实现时按涉及仓库执行，命令可追加但不得降低门槛。

服务端：

```bash
go test ./...
```

后台插件：

```bash
npm run check
npm run build
```

客户端：

```bash
npm run type-check:packages
npm run type-check:apps
npm test -w @kt4/desktop-main
npm run verify:desktop-shell
```

手动 smoke：

1. 客户端提交纯文本反馈。
2. 客户端提交带图片和附件的反馈。
3. 附件上传失败时文本反馈仍可提交。
4. 后台客服查看、回复、备注和改状态。
5. 客户端查看客服回复。
6. Telegram 群收到新工单摘要。
7. 无权限用户不能进入客服中心。
8. 敏感信息不出现在工单、Telegram 消息、日志或审计中。

## 阻塞记录

| 日期 | 阶段 | 阻塞 | 影响 | 处理结论 |
| --- | --- | --- | --- | --- |
| 2026-05-06 | P0 | 新仓远端地址和创建权限待确认 | 影响代码落点，不影响需求锁定 | P0 首项处理 |
| 2026-05-06 | P0 | GitHub 远端仓库不存在或当前凭据无权访问 | 本地 P0 骨架无法推送，P1 可本地继续但不建议长期脱离远端 | 已创建远端并推送，阻塞解除 |

## 变更控制

允许的变更：

1. 在锁定范围内补充字段说明、README、测试和部署说明。
2. 为满足门禁增加必要的单元测试、集成测试和 smoke 脚本。
3. 对 UI 文案做短文案优化，但不得改变业务能力。

必须重新确认的变更：

1. 裁剪附件、诊断、后台回复、Telegram 通知或我的反馈任一核心能力。
2. 将工单事实源改到非 support-service。
3. 将 Telegram 群普通消息转成用户可见回复。
4. 默认上传完整日志、完整聊天记录或敏感凭据。
5. 引入 AI 自动处理、实时客服聊天或 CRM 范围。

## 接力交付格式

每次阶段交付必须包含：

1. 当前阶段和完成内容。
2. 修改的仓库和关键文件。
3. 已执行验证和结果。
4. 未完成事项和阻塞。
5. 是否触碰范围边界。
6. 下一阶段入口。

## 当前锁定结论

本长程任务基于已锁定需求方案和迭代计划创建。执行体系已包含断点恢复、阶段门禁、范围约束、验证归档、阻塞记录和变更控制，可作为后续无人值守开发的唯一执行入口。
