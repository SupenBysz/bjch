# 客户端反馈场景化承载与自动截图长程开发任务/无人值守执行 V1

状态：已锁定
创建日期：2026-05-06
锁定日期：2026-05-06
需求方案：`docs/desktop-support-feedback-contextual-container-requirements-v1.md`
迭代计划：`docs/desktop-support-feedback-contextual-container-iteration-plan-v1.md`

## Execution Status

当前阶段：`P5 已完成：反馈场景化承载、自动截图、附件目录和全链路回归已通过`

当前执行入口：

1. 本文档是本需求后续长程开发的唯一执行入口。
2. 中断恢复时先读本文档，再读迭代计划，最后读需求方案。
3. 每完成一个阶段，必须同步更新本文档和迭代计划的 `Execution Status`。
4. 未经用户明确授权，不得越过当前阶段进入后续实现。

已完成：

1. 已锁定需求方案：`docs/desktop-support-feedback-contextual-container-requirements-v1.md`。
2. 已锁定迭代计划：`docs/desktop-support-feedback-contextual-container-iteration-plan-v1.md`。
3. 已创建本文档作为长程开发任务/无人值守执行入口。
4. 已明确首页保留 Modal、社交 Web 使用页面内 Drawer 的场景规则。
5. 已明确诊断摘要 UI 移除、提交强制携带诊断。
6. 已明确自动截图为 JPG，且截图不得包含反馈 Modal/Drawer。
7. 已明确客服反馈附件落到 `public/issues/support-feedback/...`，正式目录名为 `issues/`。
8. P1 已完成：首页 Modal 继续保留，诊断摘要展示和诊断开关已移除。
9. P1 已完成：提交入口统一构造 `includeDiagnostic=true`，主进程运行时也强制兜底。
10. P1 已完成：提交区域已加入短提示，草稿、附件、记录、详情和补充回复能力保持不裁剪。
11. P1 已完成：新源码运行态首页 Modal smoke 通过。
12. P2 已完成：主窗口顶部反馈入口在社交 Web 场景改为打开页面内 Drawer。
13. P2 已完成：WhatsApp/Telegram 注入侧支持反馈 Drawer、提交、记录、详情、补充回复和附件选择入口。
14. P2 已完成：注入运行时桥接复用现有 support IPC 能力，注入未就绪时提示 `当前页面未就绪，请稍后重试`。
15. P2 已完成：WhatsApp/Telegram CDP smoke 确认 Drawer 打开且主窗口 Modal 未出现。
16. P3 已完成：客户端提交反馈时自动生成 JPG 截图，最长边限制 1920px，质量 0.8。
17. P3 已完成：首页 Modal 和社交 Web Drawer 提交前会临时隐藏反馈容器，截图后恢复。
18. P3 已完成：截图上传失败不阻断工单提交，临时截图文件提交后自动清理。
19. P4 已完成：`kt4-asset-service` 支持 `support_feedback` 附件进入 `public/issues/support-feedback/...`。
20. P4 已完成：`kt4-support-service` 支持附件角色 `user_attachment` 和 `system_screenshot`。
21. P4 已完成：已部署更新后的 `kt4-asset-service` 与 `kt4-support-service` 到当前测试环境。
22. P4 已完成：客户端完整 smoke 已创建带 `system_screenshot` 附件和诊断快照的反馈工单。
23. P5 已完成：首页 Modal、WhatsApp Drawer、Telegram Drawer 均通过提交 smoke。
24. P5 已完成：社交 Drawer 表单输入后提交按钮实时解禁问题已修复。
25. P5 已完成：三个场景的新工单均确认带 `system_screenshot` JPG 附件。

下一步：

1. 等待用户确认是否进入打包或提交。
2. 如需继续，优先执行桌面客户端打包和跨仓库提交前敏感信息检查。
3. 不得未经授权新增后台客服能力、Bot 协作或权限模型变更。

阻塞项：

无。

风险提示：

1. 社交 Web Drawer 需要结合 WhatsApp/Telegram 现有注入模块设计桥接，不得绕过现有运行时桥。
2. 自动截图包含当前界面内容，必须按需求显示短提示，不得静默上传。
3. feedback 附件目录涉及 `kt4-asset-service`，必须由服务端生成 objectKey，客户端不得拼完整路径。
4. 本需求跨 `kt4-desktop-client`、`kt4-support-service`、`kt4-asset-service`，每个仓库的提交和验证必须分别记录。

最近一次验证：

1. 2026-05-06 需求方案已完成生产级复审并锁定。
2. 2026-05-06 迭代计划已完成可接力性复审并锁定。
3. 2026-05-06 本长程执行文档已创建。
4. 2026-05-06 三份文档已完成格式、冲突标记和敏感配置检查。
5. 2026-05-06 P1 代码完成；`@kt4/contracts`、`@kt4/desktop-renderer`、`@kt4/desktop-main` type-check 通过。
6. 2026-05-06 首页 Modal 运行态 smoke 通过；新源码运行态确认短提示存在、诊断摘要和开关消失、附件和提交按钮保留。
7. 2026-05-06 P2 代码完成；`@kt4/desktop-main`、`@kt4/desktop-preload`、`@kt4/desktop-renderer` type-check 通过，`@kt4/desktop-main` 和 `@kt4/desktop-preload` build 通过。
8. 2026-05-06 WhatsApp CDP smoke 通过；顶部反馈入口打开 Web 页面内 Drawer，主窗口 Modal 未出现。
9. 2026-05-06 Telegram CDP smoke 通过；顶部反馈入口打开 Web 页面内 Drawer，主窗口 Modal 未出现。
10. 2026-05-06 P3 代码完成；`@kt4/contracts`、`@kt4/communication`、`@kt4/desktop-main`、`@kt4/desktop-preload`、`@kt4/desktop-renderer` type-check 通过，`@kt4/contracts`、`@kt4/communication`、`@kt4/desktop-main`、`@kt4/desktop-preload` build 通过。
11. 2026-05-06 首页 Modal 和 Telegram Drawer 截图隐藏 smoke 通过，确认反馈容器在截图帧临时隐藏。
12. 2026-05-06 `kt4-asset-service go test ./...` 通过，`support_feedback` 前缀和代理上传完成不重复读取对象已覆盖。
13. 2026-05-06 `kt4-support-service go test ./...` 通过，附件角色保存和兼容已覆盖。
14. 2026-05-06 `kt4-asset-service` 与 `kt4-support-service` 已部署到当前测试环境。
15. 2026-05-06 MinIO smoke 通过，support 反馈对象路径为 `public/issues/support-feedback/...`，JPG 可公开读取。
16. 2026-05-06 客户端提交 smoke 通过，工单 `SUP-20260506-000002` 含 1 个 `system_screenshot` JPG 附件和诊断快照。
17. 2026-05-06 P5 静态检查通过；desktop contracts、communication、main、preload、renderer type-check 通过。
18. 2026-05-06 P5 服务端测试通过；`kt4-support-service go test ./...`、`kt4-asset-service go test ./...` 通过。
19. 2026-05-06 P5 WhatsApp Drawer smoke 通过；工单 `SUP-20260506-000003` 含 1 个 `system_screenshot` JPG 附件。
20. 2026-05-06 P5 Telegram Drawer smoke 通过；工单 `SUP-20260506-000004` 含 1 个 `system_screenshot` JPG 附件。
21. 2026-05-06 P5 首页 Modal smoke 通过；工单 `SUP-20260506-000005` 含 1 个 `system_screenshot` JPG 附件。

## 断点恢复机制

每次恢复执行必须按顺序完成：

1. 进入桌面客户端最新源码：

```bash
ssh local-dev
cd /Volumes/DataDocument/CodeSpace/bj
```

2. 查看桌面仓状态：

```bash
git status --short
```

3. 阅读本文档 `Execution Status`。
4. 阅读 `docs/desktop-support-feedback-contextual-container-iteration-plan-v1.md`。
5. 阅读 `docs/desktop-support-feedback-contextual-container-requirements-v1.md`。
6. 如阶段涉及服务端，分别进入对应仓库并查看状态：

```bash
cd /data/Kt/repos/kt4-support-service && git status --short
cd /data/Kt/repos/kt4-asset-service && git status --short
```

7. 按当前阶段继续，不得跳阶段实现。
8. 完成阶段后同步更新本文档和迭代计划。

禁止在未阅读三份文档的情况下直接改代码。

## 业务范围刚性约束

必须实现：

1. 首页/非社交页面继续使用现有反馈 Modal。
2. 社交 Web 页面使用页面内右侧 Drawer，解决 WebView 遮挡。
3. 社交 Web 注入未就绪时提示稍后重试，不打开主窗口 Modal。
4. 首页 Modal 和社交 Drawer 复用同一套反馈业务能力。
5. UI 移除诊断摘要展示和诊断开关。
6. 提交时强制 `includeDiagnostic=true`。
7. 提交区域显示短提示：`提交时会附带当前界面截图和运行诊断`。
8. 提交时自动生成 JPG 截图，默认质量 `0.8`，建议最长边 `1920px`。
9. 截图前临时隐藏反馈 Modal/Drawer，确保截图不包含反馈容器。
10. 自动截图上传为 `system_screenshot` 附件。
11. 用户附件默认为 `user_attachment`。
12. 客服反馈附件落到 `public/issues/support-feedback/...`。
13. 普通聊天附件不得进入 `issues/` 目录。
14. 客户端不得生成或覆盖完整 objectKey。
15. 所有提交、附件、我的反馈、详情、补充回复能力必须保留。

禁止实现：

1. 不把首页 Modal 改成侧滑。
2. 不新增独立客服窗口。
3. 不新增客服后台能力。
4. 不改 Telegram Bot 协作逻辑。
5. 不默认上传完整聊天记录、token、cookie、密码或完整日志。
6. 不裁剪现有反馈能力以降低实现复杂度。
7. 不把社交 Drawer 失败回退到可能被 WebView 盖住的主窗口 Modal。
8. 不把 bucket 权限模型调整纳入本次实现。
9. 不把真实域名、密钥、token 或环境私密配置写入仓库文档或源码。

## 禁止未经授权裁剪需求

以下变更必须暂停并向用户确认，不能自行决定：

1. 删除“社交 Web 页面内 Drawer”并回退主窗口 Modal。
2. 删除自动截图。
3. 允许自动截图包含反馈 Modal/Drawer。
4. 将自动截图格式从 JPG 改回 PNG 或其它格式。
5. 删除强制诊断提交。
6. 重新暴露诊断开关或诊断详情。
7. 取消 `issues/` 独立目录。
8. 允许客户端拼完整 objectKey。
9. 裁剪我的反馈、详情、补充回复、附件选择任一能力。
10. 将客服反馈附件与普通聊天附件混用同一目录。

发现实现难度、依赖缺口或测试环境缺口时，必须记录为阻塞项，不得裁剪锁定需求。

## 阶段门禁

### P0. 文档锁定与执行入口

状态：已完成

门禁：

1. 需求方案状态为已锁定。
2. 迭代计划状态为已锁定。
3. 本长程执行文档已创建。
4. 三份文档互相关联。
5. 未进入实现。

验证：

1. 文档审阅通过。
2. `git diff --check` 通过。

### P1. 反馈内容抽象与首页 Modal 调整

状态：已完成

任务：

1. 整理统一反馈内容逻辑，供首页 Modal 和后续社交 Drawer 复用。
2. 首页继续使用当前 Modal。
3. 移除诊断摘要展示区。
4. 移除诊断开关。
5. 提交时固定 `includeDiagnostic=true`。
6. 增加短提示：`提交时会附带当前界面截图和运行诊断`。
7. 保持草稿、提交、我的反馈、详情、补充回复和附件选择能力不退化。

门禁：

1. 首页点击反馈仍打开 Modal。
2. UI 不再出现诊断摘要和诊断开关。
3. 提交 payload 强制携带诊断。
4. 旧功能不裁剪。
5. P1 不实现社交 Drawer、自动截图或 MinIO 目录改造。

验证：

1. `npm run type-check -w @kt4/contracts`
2. `npm run type-check -w @kt4/desktop-renderer`
3. `npm run type-check -w @kt4/desktop-main`
4. 首页 Modal 手工 smoke。

### P2. 社交 Web Drawer 与注入桥接

状态：已完成

任务：

1. 为 WhatsApp/Telegram 注入反馈 Drawer UI。
2. 顶部反馈入口在社交 Web 场景下向当前平台页面发送打开 Drawer 指令。
3. Drawer 内支持提交、记录、详情、补充回复和附件选择。
4. Drawer 通过主进程/运行时桥接调用现有 support 能力。
5. 注入未就绪时提示：`当前页面未就绪，请稍后重试`。
6. 打开 Drawer 时关闭或挂起客户画像/快捷面板右侧展开态。

门禁：

1. 社交 Web 中不打开主窗口 Modal。
2. Drawer 不被 WebView 盖住。
3. Drawer 不破坏输入框、翻译、客户画像和快捷工具栏。
4. 注入失败有明确提示。
5. 不裁剪提交、记录、详情、补充回复和附件选择能力。

验证：

1. `npm run type-check -w @kt4/desktop-main`
2. `npm run type-check -w @kt4/desktop-renderer`
3. WhatsApp CDP smoke：打开 Drawer、关闭 Drawer、提交反馈，并确认主窗口 Modal 未打开。
4. Telegram CDP smoke：打开 Drawer、关闭 Drawer、提交反馈，并确认主窗口 Modal 未打开。
5. 层级 smoke：确认 Drawer 位于 Web 页面内且不被 WebView 遮挡。

### P3. 自动 JPG 截图

状态：已完成

任务：

1. 先做截图能力探测和最小 spike，确认当前 Electron 打包环境可稳定截图并输出 JPG。
2. 新增客户端截图能力。
3. 首页 Modal 提交前临时隐藏 Modal，截图后恢复。
4. 社交 Drawer 提交前通知 Web Drawer 临时隐藏，截图后恢复。
5. 将截图压缩为 JPG。
6. 默认质量 `0.8`，最长边默认限制 `1920px`。
7. 截图失败不阻断反馈提交。
8. 自动截图附件使用 `system_screenshot` 角色。

门禁：

1. 截图能力 spike 通过后才能进入完整集成。
2. 截图不包含反馈 Modal。
3. 截图不包含反馈 Drawer。
4. 截图为 JPG，`contentType=image/jpeg`。
5. 截图上传失败不阻断工单提交。
6. 低内存场景不出现明显卡死。

验证：

1. 截图辅助函数测试或最小 smoke。
2. 首页提交 smoke：工单含截图，截图无 Modal。
3. WhatsApp/Telegram 提交 smoke：工单含截图，截图无 Drawer。

### P4. 反馈附件业务目录与附件角色

状态：已完成

任务：

1. 先在 `kt4-asset-service` 实现 `purpose=support_feedback` 或 `businessRefType=support_feedback` 到 `issues/support-feedback` objectKey 前缀的生成能力。
2. 扩展 `kt4-support-service` 附件合同，增加可选 `attachmentRole`，缺省为 `user_attachment`。
3. `kt4-support-service` 保存附件角色，兼容旧附件。
4. 桌面客户端上传用户附件和自动截图时设置正确 `purpose`、`businessRefType` 和 `attachmentRole`。
5. 确保普通聊天附件不进入 `issues/` 目录。

强制顺序：

1. `kt4-asset-service` 目录生成能力。
2. `kt4-support-service` 附件角色兼容。
3. `kt4-desktop-client` 调用接入。

门禁：

1. 客户端不能覆盖完整 objectKey。
2. 客服反馈附件落在 `public/issues/support-feedback/...`。
3. 自动截图和用户附件均归入该目录。
4. 普通聊天附件仍走原目录。
5. 旧附件合同兼容。

验证：

1. `kt4-asset-service go test ./...`
2. `kt4-support-service go test ./...`
3. 桌面 contracts/communication typecheck。
4. MinIO smoke：support 附件路径检查。

### P5. 全链路回归

状态：已完成

任务：

1. 首页 Modal 提交完整回归。
2. WhatsApp Drawer 提交完整回归。
3. Telegram Drawer 提交完整回归。
4. 附件、自动截图、诊断、我的反馈、详情、补充回复全链路验证。
5. 亮色/暗色主题检查。
6. 低内存或慢设备下截图压缩耗时观察。
7. 更新 README 或开发文档中与反馈截图、附件目录相关说明。

门禁：

1. 所有必测链路通过。
2. 不出现真实密钥、域名或 token 入仓。
3. `git diff --check` 通过。
4. 相关仓库测试通过。
5. 运行态 smoke 有记录。

验证：

1. `npm run type-check -w @kt4/contracts`
2. `npm run type-check -w @kt4/communication`
3. `npm run type-check -w @kt4/desktop-main`
4. `npm run type-check -w @kt4/desktop-preload`
5. `npm run type-check -w @kt4/desktop-renderer`
6. `kt4-support-service go test ./...`
7. `kt4-asset-service go test ./...`
8. CDP smoke：首页、WhatsApp、Telegram。
9. MinIO objectKey smoke。

## 全流程验证归档

| 日期 | 阶段 | 验证项 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-06 | P0 | 需求方案复审 | 通过 | 达到生产级可锁定方案标准 |
| 2026-05-06 | P0 | 迭代计划复审 | 通过 | 达到可正式锁定迭代计划标准 |
| 2026-05-06 | P0 | 创建长程执行文档 | 通过 | 已建立断点恢复、阶段门禁、范围约束和验证归档入口 |
| 2026-05-06 | P0 | 文档格式与敏感配置检查 | 通过 | 未发现尾随空白、冲突标记、真实域名或密钥 |
| 2026-05-06 | P1 | 诊断 UI 移除与强制诊断提交代码检查 | 通过 | 首页仍使用 Modal，诊断摘要和开关已移除，提交 payload 固定 `includeDiagnostic=true` |
| 2026-05-06 | P1 | TypeScript 静态检查 | 通过 | `@kt4/contracts`、`@kt4/desktop-renderer`、`@kt4/desktop-main` 均通过 |
| 2026-05-06 | P1 | 首页 Modal 运行态 smoke | 通过 | 新源码运行态确认短提示存在，诊断摘要和开关消失，附件和提交按钮保留 |
| 2026-05-06 | P2 | TypeScript 静态检查 | 通过 | `@kt4/desktop-main`、`@kt4/desktop-preload`、`@kt4/desktop-renderer` 均通过 |
| 2026-05-06 | P2 | 构建检查 | 通过 | `@kt4/desktop-main`、`@kt4/desktop-preload` build 通过 |
| 2026-05-06 | P2 | WhatsApp CDP smoke | 通过 | 顶部反馈入口打开页面内 Drawer，主窗口 Modal 未出现 |
| 2026-05-06 | P2 | Telegram CDP smoke | 通过 | 顶部反馈入口打开页面内 Drawer，主窗口 Modal 未出现 |
| 2026-05-06 | P3 | TypeScript 静态检查与构建 | 通过 | contracts、communication、desktop-main、desktop-preload、desktop-renderer type-check 通过；contracts、communication、desktop-main、desktop-preload build 通过 |
| 2026-05-06 | P3 | 截图隐藏 smoke | 通过 | 首页 Modal 和 Telegram Drawer 截图帧会临时隐藏反馈容器 |
| 2026-05-06 | P3 | 截图失败降级 | 通过 | 服务未就绪时截图附件上传失败不阻断工单创建 |
| 2026-05-06 | P4 | 服务端测试 | 通过 | `kt4-asset-service go test ./...`、`kt4-support-service go test ./...` 通过 |
| 2026-05-06 | P4 | 服务部署 | 通过 | `kt4-asset-service`、`kt4-support-service` 已部署到当前测试环境 |
| 2026-05-06 | P4 | MinIO objectKey smoke | 通过 | support 反馈附件落到 `public/issues/support-feedback/...`，JPG 可读取 |
| 2026-05-06 | P4 | 客户端完整提交 smoke | 通过 | 工单 `SUP-20260506-000002` 含 1 个 `system_screenshot` JPG 附件和诊断快照 |
| 2026-05-06 | P5 | 全量静态检查 | 通过 | contracts、communication、desktop-main、desktop-preload、desktop-renderer type-check 通过 |
| 2026-05-06 | P5 | 服务端回归 | 通过 | `kt4-support-service go test ./...`、`kt4-asset-service go test ./...` 通过 |
| 2026-05-06 | P5 | WhatsApp Drawer 提交 smoke | 通过 | 工单 `SUP-20260506-000003` 含 1 个 `system_screenshot` JPG 附件 |
| 2026-05-06 | P5 | Telegram Drawer 提交 smoke | 通过 | 工单 `SUP-20260506-000004` 含 1 个 `system_screenshot` JPG 附件 |
| 2026-05-06 | P5 | 首页 Modal 提交 smoke | 通过 | 工单 `SUP-20260506-000005` 含 1 个 `system_screenshot` JPG 附件 |

后续阶段必须追加记录，不得覆盖历史记录。

## 质量保障要求

1. 先做最小能力验证，再进入完整集成。
2. 跨仓库变更必须分别运行对应测试。
3. 社交 Web Drawer 必须通过 CDP 或等价运行态验证。
4. 自动截图必须人工或自动确认不包含反馈容器。
5. MinIO 路径必须通过 objectKey smoke 检查。
6. 所有文档和实现不得包含真实域名、密钥、token 或长期凭据。
7. 每个阶段完成后必须更新执行状态和验证归档。

## 接力备注

1. 桌面客户端最新源码以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 为准。
2. `/data/Kt/repos/kt4-desktop-client` 可能不是最新桌面源码，不得直接据此判断客户端行为。
3. 本需求涉及多个仓库时，必须按阶段计划中的强制顺序执行。
4. 如果本地运行态与文档冲突，以已锁定需求方案为准，先记录阻塞再请用户确认。
