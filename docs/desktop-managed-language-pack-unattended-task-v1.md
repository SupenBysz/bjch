# 客户端动态语言包管理长程开发任务 / 无人值守执行 V1

状态：已锁定，P1 进行中
创建日期：2026-05-16
最近更新日期：2026-05-16

锁定需求方案：`docs/desktop-managed-language-pack-requirements-v1.md`
锁定迭代计划：`docs/desktop-managed-language-pack-iteration-plan-v1.md`
关联前置：`docs/desktop-multilingual-ui-support-requirements-v1.md`

关联仓库：

- 桌面客户端：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 管理后台：P0 自动发现并记录；默认优先检查 `/data/Kt/repos/kt4-admin-web`
- 服务端/API：P0 自动发现并记录；默认优先检查 `/data/Kt/repos` 下 KT4 Go 服务

## 执行目标

按已锁定需求方案和迭代计划，一次性完成客户端动态语言包管理闭环：

1. 客户端 UI 文案完成 key 化，解决非中文语言长期落英文 fallback 的根问题。
2. 后台支持语言、Key、翻译值、草稿、发布、回滚和审计。
3. 服务端/API 提供已发布 manifest 和 package 读取能力。
4. 已发布语言包支持登录前匿名只读或独立公开只读发布通道。
5. manifest/package 支持客户端版本兼容范围、sha256 校验、schema 校验和大小限制。
6. 客户端启动先使用内置语言包，再异步检查远程版本，接口失败不白屏。
7. 客户端按 locale + namespace 缓存语言包，并在损坏、缺 key、版本不兼容时可靠 fallback。
8. 主窗口、子窗口、WhatsApp/Telegram 自定义注入 UI 使用同一 UI 语言和同一解析链路。
9. 全链路验证覆盖登录前、登录后、远程接口失败、hash 错误、版本不兼容、缺 key、多语言 CDP 截图。

本文件用于长程开发、无人值守执行、断点恢复和接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划。

## 执行入口

无人值守启动或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-managed-language-pack-requirements-v1.md`
3. `docs/desktop-managed-language-pack-iteration-plan-v1.md`
4. `docs/desktop-multilingual-ui-support-requirements-v1.md`
5. 各相关仓库 `git status --short`。

桌面客户端最新工作集以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准。

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为桌面端开发、验证、打包或提交源头。

## 一次性无人值守执行契约

本任务一旦由用户明确授权启动，必须一次性完整跑完所有开发、验证、文档回写和可交付状态收口。启动后禁止中途无故暂停、人为打断、临时加项、临时裁剪、临时改变验收口径。

启动前必须一次性确认：

1. 锁定需求方案和锁定迭代计划仍是当前执行依据。
2. 桌面端最新工作区为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
3. 管理后台、服务端/API 的实际仓库、分支、未提交变更和部署路径已在 P0 记录。
4. 语言包读取接口的登录前访问策略已确认。
5. manifest/package 的客户端版本兼容策略已确认。
6. 后台管理权限、发布角色、审计字段和回滚策略已确认。
7. 本轮不需要新增产品口径、接口口径、设计口径或额外凭证。
8. 所有需人工协助、补资料、补环境的事项已在启动前一次性解决或记录为阻塞。

P0 的仓库路径、服务落点、分支和部署路径允许由执行者自动发现并记录，不视为启动后临时补资料。若自动发现失败，必须记录阻塞、影响范围和已尝试动作，不得继续进入 P1 或实现阶段。

启动后执行规则：

1. 不得因为任务较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得只完成后台配置而让客户端仍显示英文 fallback。
6. 不得只实现客户端本地字典而跳过后台和服务端/API 交付物。
7. 不得绕过登录前读取、版本兼容、hash 校验、缓存和异常 fallback。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P1 进行中`
当前执行入口：本文件
需求锁定入口：`docs/desktop-managed-language-pack-requirements-v1.md`
迭代计划入口：`docs/desktop-managed-language-pack-iteration-plan-v1.md`
启动许可：`已由用户明确启动 P1`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 需求方案、迭代计划和长程执行文档已完成关联引用。
5. 已补齐 P0 自动发现边界：仓库路径、服务落点、分支和部署路径允许自动发现并记录；自动发现失败时记录阻塞，不继续实现。
6. 已完成 P0 初步仓库盘点：桌面客户端、管理后台宿主、现有管理插件、现有 Go 服务和脏工作区已记录。
7. 已完成 P0 协议冻结：管理入口、服务归属、manifest/package schema、登录前读取策略、权限和审计策略已记录。
8. 已启动 P1 首批客户端 key 化：启动页、注册账号窗口、版本更新窗口、WhatsApp 重粉详情窗口已接入统一 `t()` 解析和首批 10 种内置 UI 语言兜底。
9. 已完成 P1 第二批客户端 key 化：公告中心、公告详情和共享公告内容组件的客户端外壳文案已接入统一 `t()` 解析；公告正文仍按公告服务原有内容读取，不改变业务数据。
10. 已完成 P1 两轮验证：`@kt4/desktop-renderer` type-check 均通过。

下一步：

1. 继续执行 P1：主窗口、客服、网络日志、端口设置、代理、快捷话术、重粉批量检测等剩余核心 UI 文案 key 化。
2. 每完成一批 key 化都必须先跑 `@kt4/desktop-renderer` type-check，再进入下一批。

阻塞项：

1. 无 P1 阻塞。

最近一次验证：

1. 2026-05-16 需求方案已锁定。
2. 2026-05-16 迭代计划已锁定。
3. 2026-05-16 长程执行文档已创建。
4. 2026-05-16 文档关联引用已补齐。
5. 2026-05-16 P0 自动发现边界已补齐。
6. 2026-05-16 P0 初步仓库盘点已归档。
7. 2026-05-16 P0 协议冻结已归档。
8. 2026-05-16 P1 首批客户端 key 化已同步到真实客户端源码。
9. 2026-05-16 `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-renderer'` 通过。
10. 2026-05-16 P1 第二批公告窗口 key 化已同步到真实客户端源码。
11. 2026-05-16 `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-renderer'` 第二次通过。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 每完成一个阶段，必须同步更新迭代计划文档的 `执行状态入口`。
3. 中断恢复时必须先读本节，再读锁定需求方案和锁定迭代计划。
4. 如发现代码事实、服务能力、运行态证据或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
5. 每次验证都必须补齐到本文件 `全流程验证归档记录`。

## P0 自动发现记录

### 桌面客户端

- 真实工作区：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 当前分支：`main`
- 当前提交：`ec717dab70908566bf3349f6fe395c1152aae4fd`
- 当前状态：存在未提交的多语言相关实现文件、新增 i18n 目录和本轮文档；后续实现必须继续在该工作区完成。
- 禁止使用：`/data/Kt/repos/kt4-desktop-client` 旧副本。

### 管理后台宿主

- 仓库：`/data/Kt/repos/kt4-admin-web`
- 当前分支：`main`
- 当前提交：`4546df1377db67730ec3bae9b5f879827d422fd6`
- 当前状态：干净工作区。
- 职责判断：后台宿主已有品牌配置、缓存、用户、角色等系统级页面；客户端 UI 语言包与品牌配置同属系统级客户端界面发布配置，可作为后台宿主内置系统页面实现，不进入业务插件。

### 现有管理插件

- 已盘点插件仓库：`kt4-announcement-admin`、`kt4-billing-admin`、`kt4-contact-profile-admin`、`kt4-device-admin`、`kt4-org-admin`、`kt4-private-admin`、`kt4-quick-phrase-admin`、`kt4-risk-admin`、`kt4-support-admin`、`kt4-translation-admin`、`kt4-valid-contact-admin`。
- 冻结结论：不复用 `kt4-translation-admin`，也不新建独立语言包插件；本轮在 `kt4-admin-web` 新增系统级“语言包管理”页面。
- 理由：`kt4-translation-admin` 管理翻译通道、模型、任务和成本，和客户端 UI 文案包语义不同；独立插件会增加发布和代理复杂度，当前需求不需要插件隔离。

### 服务端/API

- 已盘点 Go 服务仓库：`kt4-admin-service`、`kt4-announcement-service`、`kt4-archive-service`、`kt4-asset-service`、`kt4-auth-service`、`kt4-billing-service`、`kt4-connector-service`、`kt4-contact-profile-service`、`kt4-customer-insight-service`、`kt4-device-service`、`kt4-gateway-service`、`kt4-org-service`、`kt4-plugin-service`、`kt4-private-control-service`、`kt4-private-service`、`kt4-quick-phrase-service`、`kt4-resource-service`、`kt4-runtime-control-service`、`kt4-support-service`、`kt4-translation-dispatch-service`。
- 不适合归属：`kt4-plugin-service` 当前职责是 WhatsApp/Telegram Web 注入 JS/CSS 生命周期；`kt4-resource-service` 当前职责是资源资格与汇总；`kt4-translation-dispatch-service` 当前职责是翻译执行、调度、配额和任务归档；三者不承载客户端 UI 语言包发布。
- 冻结结论：服务端归属 `kt4-admin-service`，与品牌配置同一系统级服务边界；管理接口鉴权，公开读取接口免登录只读。
- 路由冻结：管理接口使用 `/api/v1/admin/ui-locales/*`；公开读取接口使用 `/api/v1/admin/ui-locales/public/*`，与现有 `/api/v1/admin/branding/platform/public` 公开品牌读取策略保持一致。

### 脏工作区风险

- `kt4-private-service` 存在与本需求无关的未提交变更，禁止触碰、禁止回滚、禁止混入本轮提交。
- 桌面客户端存在本轮多语言相关未提交变更，后续实现必须在提交前单独复核敏感域名、业务名称和环境配置。

## P0 协议冻结结论

### 仓库边界

| 范围 | 冻结仓库 | 分支 | 职责 |
| --- | --- | --- | --- |
| 桌面客户端 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` | `main` | key 化、内置语言包、远程加载、缓存、fallback、窗口和社交注入 UI 联动 |
| 管理后台 | `/data/Kt/repos/kt4-admin-web` | `main` | 系统级语言包管理页面 |
| 服务端/API | `/data/Kt/repos/kt4-admin-service` | `main` | 语言包模型、管理接口、公开读取接口、发布校验、审计 |

### 权限冻结

- 查看权限：`host.ui_locale.view`
- 管理权限：`host.ui_locale.manage`
- 发布权限：`host.ui_locale.publish`
- 审计查看：`host.ui_locale.audit.view`
- 普通客服、业务员、客户端成员不得进入语言包管理页面，不得调用管理写接口。

### 管理接口冻结

管理接口必须鉴权，并沿用 admin-service 标准响应 envelope：

- `GET /api/v1/admin/ui-locales/languages`
- `POST /api/v1/admin/ui-locales/languages`
- `PUT /api/v1/admin/ui-locales/languages/{locale}`
- `GET /api/v1/admin/ui-locales/keys`
- `POST /api/v1/admin/ui-locales/keys`
- `PUT /api/v1/admin/ui-locales/keys/{keyId}`
- `GET /api/v1/admin/ui-locales/translations?locale=&namespace=&missingOnly=`
- `PUT /api/v1/admin/ui-locales/translations/{translationId}`
- `POST /api/v1/admin/ui-locales/releases/validate`
- `POST /api/v1/admin/ui-locales/releases`
- `GET /api/v1/admin/ui-locales/releases`
- `POST /api/v1/admin/ui-locales/releases/{releaseId}/rollback`
- `GET /api/v1/admin/ui-locales/audits`

### 公开读取接口冻结

公开读取接口免登录，只返回已发布内容，不返回草稿、审计、发布人内部备注：

- `GET /api/v1/admin/ui-locales/public/manifest?desktopVersion={version}`
- `GET /api/v1/admin/ui-locales/public/packages/{locale}/{namespace}/{version}`

### manifest schema 冻结

```json
{
  "schemaVersion": "desktop-ui-locale-manifest-v1",
  "generatedAt": "2026-05-16T00:00:00Z",
  "fallbackLocale": "zh-CN",
  "desktopVersion": "4.0.0",
  "locales": [
    {
      "locale": "ja-JP",
      "displayName": "Japanese",
      "nativeName": "日本語",
      "enabled": true,
      "default": false
    }
  ],
  "packages": [
    {
      "locale": "ja-JP",
      "namespace": "desktop",
      "version": "2026.05.16.1",
      "releaseId": "ui-locale-release-1",
      "minDesktopVersion": "4.0.0",
      "maxDesktopVersion": "",
      "sha256": "hex-sha256",
      "sizeBytes": 1024,
      "url": "/api/v1/admin/ui-locales/public/packages/ja-JP/desktop/2026.05.16.1"
    }
  ]
}
```

### package schema 冻结

```json
{
  "schemaVersion": "desktop-ui-locale-package-v1",
  "releaseId": "ui-locale-release-1",
  "releaseVersion": "2026.05.16.1",
  "locale": "ja-JP",
  "namespace": "desktop",
  "minDesktopVersion": "4.0.0",
  "maxDesktopVersion": "",
  "generatedAt": "2026-05-16T00:00:00Z",
  "messages": {
    "app.nav.home": "ホーム"
  }
}
```

### 数据模型冻结

`kt4-admin-service` 新增迁移表：

- `desktop_ui_locale_languages`
- `desktop_ui_locale_keys`
- `desktop_ui_locale_values`
- `desktop_ui_locale_releases`
- `desktop_ui_locale_release_items`
- `desktop_ui_locale_audits`

发布包可由数据库实时组装并按 release 缓存；首版不引入 MinIO 或独立对象存储，避免为小体积 JSON 语言包增加不必要链路。

### 客户端版本兼容冻结

- 每个 release item 必须有 `minDesktopVersion`，`maxDesktopVersion` 可为空。
- 客户端请求 manifest 必须带当前桌面版本。
- 客户端只加载满足版本范围的 package。
- 不兼容时回退本地缓存或内置语言包，不显示空白。

### 发布校验冻结

发布前必须校验：

1. locale 合法且已启用。
2. namespace 合法。
3. 必填 key 不缺失。
4. 占位符集合一致。
5. JSON package 可序列化且未超过大小限制。
6. release version 递增。
7. sha256 按最终 package 内容计算。

### 首版 namespace 冻结

- 首版只做 `desktop` namespace。
- 后续可拆 `support`、`social-injection`、`admin` 等 namespace，但不得在本轮扩范围。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文件的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认 UI 语言包只影响客户端 UI 文案，不改变客户语言、翻译目标语言和翻译通道。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 分别检查桌面客户端、管理后台、服务端/API 的 `git status --short`。
5. 确认上一阶段状态：若为 `进行中`、`阻塞`、`待验证`，必须从该阶段继续，不得跳阶段。
6. 若启动许可仍为 `未启动`，不得进入实现，只能等待用户明确启动。
7. 若发现文档已锁定但代码事实冲突，必须记录阻塞并提出最小修订建议，不得私自改需求。
8. 恢复后必须更新本文件和迭代计划文档的执行状态。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `全流程验证归档记录`。
4. 本文件 `阻塞记录`。
5. 迭代计划文档 `执行状态入口`。

## 启动前一次性确认清单

任一项未完成，不得启动无人值守开发。

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已完成 | `docs/desktop-managed-language-pack-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已完成 | `docs/desktop-managed-language-pack-iteration-plan-v1.md` |
| C3 | 长程执行文档已创建并回链 | 已完成 | 本文件 |
| C4 | 桌面端工作区确认 | 已完成 | 使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C5 | 管理后台仓库和分支确认 | 已完成 | `/data/Kt/repos/kt4-admin-web`，`main` |
| C6 | 服务端/API 仓库和分支确认 | 已完成 | `/data/Kt/repos/kt4-admin-service`，`main` |
| C7 | manifest/package schema 确认 | 已完成 | 见 `P0 协议冻结结论` |
| C8 | 登录前公开只读读取策略确认 | 已完成 | 公开读取接口免登录，只返回已发布包 |
| C9 | 客户端版本兼容策略确认 | 已完成 | `minDesktopVersion` 必填，`maxDesktopVersion` 可空 |
| C10 | 管理后台权限和审计策略确认 | 已完成 | `host.ui_locale.*` 权限组 |
| C11 | CDP 验收目标确认 | 已完成 | 覆盖 `zh-CN`、`en-US`、`ja-JP`、`vi-VN`、`es-ES` |
| C12 | 用户启动授权 | 已完成 | 用户要求锁定并开始下一步 |

## 业务范围刚性约束

必须实现：

1. 客户端核心 UI 文案 key 化。
2. 内置语言包和安全 fallback。
3. 已发布 manifest/package 读取接口。
4. 登录前可读取已发布语言包。
5. 语言包客户端版本兼容范围。
6. sha256、schema、大小限制校验。
7. 后台语言、Key、翻译值、草稿、发布、回滚、审计。
8. 客户端远程加载、缓存、损坏恢复和热更新。
9. 主窗口、子窗口、WhatsApp/Telegram 自定义 UI 一致接入。
10. 全流程验证归档。

禁止实现或禁止改动：

1. 不修改客户语言字段和客户档案语义。
2. 不修改默认翻译目标语言。
3. 不修改 Google、GPT、不翻译等翻译通道策略。
4. 不修改发送、风控、配额、重粉、客服、代理业务逻辑。
5. 不翻译或改写 WhatsApp/Telegram 原生页面内容。
6. 不将服务端返回的业务数据、客户标签值、用户输入内容强制翻译。
7. 不引入 RTL 布局专项改造。
8. 不做按租户定制语言包。
9. 不使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为桌面端实现依据。

未经用户明确授权，不得裁剪以下核心闭环：

1. 文案 key 化前置。
2. 后台 CRUD、发布、回滚、审计。
3. 服务端 manifest/package 已发布读取。
4. 登录前读取策略。
5. 客户端版本兼容策略。
6. 客户端内置包、缓存和 fallback。
7. 主窗口、子窗口、社交注入 UI 联动。
8. CDP 多语言截图验收。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 现状盘点和协议冻结 | 已完成 | 确认硬编码文案、语言入口、后台/API 边界和语言包协议 | 未冻结 schema、仓库清单和登录前读取策略前不得实现 | P0 自动发现、仓库盘点和协议冻结已归档 |
| P1 客户端 key 化和内置语言包补齐 | 进行中 | 核心 UI 通过 key 解析，内置包可运行 | 非中文语言不得长期落英文 fallback | 首批启动页、注册账号、版本更新、WhatsApp 重粉详情、第二批公告中心/详情/共享公告组件 key 化和 type-check 已通过 |
| P2 服务端语言包模型和读取接口 | 待开始 | 已发布 manifest/package 可读且登录前可用 | 草稿不得出现在客户端读取接口 | 未开始 |
| P3 后台语言包管理 | 待开始 | 管理语言、Key、翻译值、草稿、发布、回滚、审计 | 发布前检查必须拦截缺 key、占位符错误和版本错误 | 未开始 |
| P4 客户端远程加载和缓存 | 待开始 | 启动和切换语言可按版本加载远程包并失败兜底 | 接口慢或失败不得影响启动和登录 | 未开始 |
| P5 窗口和社交平台注入 UI 联动验收 | 待开始 | 主窗口、子窗口和社交注入 UI 语言一致 | 不得影响翻译目标语言、客户语言和翻译通道 | 未开始 |
| P6 构建、CDP 和异常验证 | 待开始 | 完成构建、截图和异常场景验收 | 未通过构建和 CDP 验证不得进入发布状态 | 未开始 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须记录桌面客户端、管理后台、服务端/API 的当前分支、提交和未提交变更。
2. 必须冻结 manifest/package schema。
3. 必须确认已发布语言包登录前读取策略。
4. 必须确认客户端版本兼容策略。
5. 必须记录文案 key 化迁移清单。

### P1 门禁

1. 核心 UI 文案必须通过 key 获取。
2. 不得新增中英文三元文案分支。
3. 内置包必须保证启动页、登录页、主窗口核心区域可用。
4. 缺 key 不得显示空白、undefined 或 key 原文。

### P2 门禁

1. 未登录状态必须可读取已发布 manifest/package。
2. 管理草稿不得通过客户端读取接口泄漏。
3. hash、schema、大小限制必须可验证。
4. 不兼容当前客户端版本的语言包不得被加载。

### P3 门禁

1. 语言包管理必须有权限控制。
2. 发布前检查必须覆盖必填 key、占位符、JSON、语言代码和版本递增。
3. 发布记录必须可追溯。
4. 回滚后客户端读取结果必须指向上一可用版本。

### P4 门禁

1. 客户端必须先启动内置包，再异步拉取远程包。
2. 远程失败、缓存损坏、版本不兼容必须可兜底。
3. 当前语言和默认 fallback 缓存不得被清理。
4. 语言切换不得把英文 fallback 当作目标语言完成态。

### P5 门禁

1. 子窗口语言必须跟随主窗口。
2. WhatsApp/Telegram 自定义 UI 必须跟随当前 UI 语言。
3. 不得遮挡原生输入框、引用消息、附件菜单。
4. UI 语言切换不得改变客户语言、翻译目标语言、翻译通道。

### P6 门禁

1. type-check 必须通过。
2. desktop shell build 必须通过。
3. CDP 截图必须覆盖 `zh-CN`、`en-US`、`ja-JP`、`vi-VN`、`es-ES`。
4. 必须验证登录前、登录后、接口失败、hash 错误、版本不兼容、缺 key。
5. 验证记录必须归档到本文档。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-16 | 文档 | 需求方案锁定 | 通过 | `docs/desktop-managed-language-pack-requirements-v1.md` |
| 2026-05-16 | 文档 | 迭代计划锁定 | 通过 | `docs/desktop-managed-language-pack-iteration-plan-v1.md` |
| 2026-05-16 | 文档 | 长程任务文档创建和回链 | 通过 | 本文件 |
| 2026-05-16 | P0 | 自动发现边界补齐 | 通过 | P0 可自动发现仓库和服务落点，失败时记录阻塞 |
| 2026-05-16 | P0 | 初步仓库盘点 | 通过 | 已记录桌面客户端、管理后台宿主、现有管理插件、现有 Go 服务和脏工作区风险 |
| 2026-05-16 | P0 | 协议冻结 | 通过 | 管理入口、服务归属、公开读取、权限、schema、版本兼容和首版 namespace 已冻结 |
| 2026-05-16 | P1 | 首批客户端窗口 key 化 | 通过 | `StartupSplashWindowApp.tsx`、`RegisterAccountWindowApp.tsx`、`AppUpdateWindowApp.tsx`、`WhatsAppDuplicateFanDetailWindowApp.tsx` 已接入 `t()` 和 10 种内置语言 key |
| 2026-05-16 | P1 | renderer type-check | 通过 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-renderer'` |
| 2026-05-16 | P1 | 第二批公告窗口 key 化 | 通过 | `AnnouncementListApp.tsx`、`AnnouncementDetailApp.tsx`、`components/shared/AnnouncementContent.tsx` 已接入 `t()`；公告正文仍按公告服务内容读取 |
| 2026-05-16 | P1 | renderer type-check | 通过 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-renderer'` |

## 阻塞记录

| 时间 | 阶段 | 阻塞 | 影响 | 已尝试动作 | 恢复条件 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-16 | P0 | 无 | P0 不再阻塞 P1 | 已完成自动发现、仓库盘点和协议冻结 | 可进入 P1 |

## 回滚和保底要求

1. 客户端动态语言包失败时必须回退本地缓存或内置包。
2. 后台发布错误时必须可回滚上一已发布版本。
3. 服务端已发布读取接口异常时，客户端不得白屏。
4. 客户端发现同版本 hash 不一致时不得自动覆盖本地缓存。
5. 客户端版本不兼容时不得加载该语言包。

## 完成定义

满足以下条件才可标记本长程任务完成：

1. P0-P6 全部阶段状态为 `已完成`。
2. 后台、服务端/API、桌面客户端三类交付物均完成。
3. 需求方案、迭代计划、本文件的执行状态均已回写。
4. type-check 和 build 通过。
5. CDP 多语言截图和异常场景验证已归档。
6. 不存在未授权裁剪需求。
7. 不存在会阻断用户启动、登录、主窗口、子窗口或社交平台自定义 UI 使用的语言包问题。
