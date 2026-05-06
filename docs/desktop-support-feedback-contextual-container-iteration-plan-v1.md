# 客户端反馈场景化承载与自动截图迭代计划 V1

状态：已锁定
创建日期：2026-05-06
最近审阅日期：2026-05-06
锁定日期：2026-05-06
需求方案：`docs/desktop-support-feedback-contextual-container-requirements-v1.md`
长程执行：`docs/desktop-support-feedback-contextual-container-unattended-task-v1.md`

## Execution Status

当前阶段：`P5 已完成：反馈场景化承载、自动截图、附件目录和全链路回归已通过`

已完成：

1. 已确认首页保留当前反馈 Modal。
2. 已确认社交 Web 场景改用 Web 页面内右侧 Drawer。
3. 已确认诊断摘要 UI 移除，提交时强制携带诊断。
4. 已确认提交时自动附带 JPG 压缩截图，且截图不得包含反馈容器。
5. 已确认客服反馈附件独立落到 MinIO 的 `issues/support-feedback` 业务目录。
6. 已形成需求方案草案。
7. 已形成迭代计划草案。
8. 已按复审结论完成文档修订。
9. 需求方案已锁定。
10. 迭代计划已锁定。
11. 已创建长程开发任务/无人值守执行文档：`docs/desktop-support-feedback-contextual-container-unattended-task-v1.md`。
12. P1 已完成：首页 Modal 继续保留，诊断摘要展示区和诊断开关已移除。
13. P1 已完成：提交入口和主进程运行时均固定携带诊断，未裁剪草稿、附件、记录、详情和补充回复能力。
14. P1 已完成：新源码运行态首页 Modal smoke 通过。
15. P2 已完成：主窗口顶部反馈入口在社交 Web 场景改为打开页面内 Drawer。
16. P2 已完成：WhatsApp/Telegram 注入侧支持反馈 Drawer、提交、记录、详情、补充回复和附件选择入口。
17. P2 已完成：注入运行时桥接复用现有 support IPC 能力，注入未就绪时提示 `当前页面未就绪，请稍后重试`。
18. P2 已完成：WhatsApp/Telegram CDP smoke 确认 Drawer 打开且主窗口 Modal 未出现。
19. P3 已完成：自动 JPG 截图、反馈容器隐藏、失败不阻断和临时文件清理已接入客户端。
20. P4 已完成：客服反馈附件目录、附件角色、support-service 兼容和 asset-service 代理上传完成逻辑已接入。
21. P4 已完成：相关服务已部署到当前测试环境，客户端完整提交 smoke 已通过。
22. P5 已完成：首页 Modal、WhatsApp Drawer、Telegram Drawer 均通过提交 smoke。
23. P5 已完成：社交 Drawer 表单输入后提交按钮实时解禁问题已修复。
24. P5 已完成：三个场景的新工单均确认带 `system_screenshot` JPG 附件。

下一步：

1. 等待用户确认是否进入打包或提交。
2. 如需继续，优先执行桌面客户端打包和跨仓库提交前敏感信息检查。
3. 不得未经授权新增后台客服能力、Bot 协作或权限模型变更。

阻塞项：

无。

风险提示：

1. 社交 Web Drawer 需要注入运行时桥接支持，具体桥接复用点需要实现阶段结合 WhatsApp/Telegram 现有注入模块确认。
2. 自动截图包含当前界面内容，一期必须按需求加入短文案提示；后续是否改为签名读取另起迭代。

最近一次验证：

1. 2026-05-06 文档草案创建，尚未进入代码实现。
2. 2026-05-06 已完成需求复审和迭代计划复审。
3. 2026-05-06 已按复审结论修订文档。
4. 2026-05-06 需求方案和迭代计划已锁定。
5. 2026-05-06 已创建长程开发任务/无人值守执行文档。
6. 2026-05-06 三份文档已完成格式、冲突标记和敏感配置检查。
7. 2026-05-06 P1 代码完成；`@kt4/contracts`、`@kt4/desktop-renderer`、`@kt4/desktop-main` type-check 通过。
8. 2026-05-06 首页 Modal 运行态 smoke 通过；新源码运行态确认短提示存在、诊断摘要和开关消失、附件和提交按钮保留。
9. 2026-05-06 P2 代码完成；`@kt4/desktop-main`、`@kt4/desktop-preload`、`@kt4/desktop-renderer` type-check 通过，`@kt4/desktop-main` 和 `@kt4/desktop-preload` build 通过。
10. 2026-05-06 WhatsApp CDP smoke 通过；顶部反馈入口打开 Web 页面内 Drawer，主窗口 Modal 未出现。
11. 2026-05-06 Telegram CDP smoke 通过；顶部反馈入口打开 Web 页面内 Drawer，主窗口 Modal 未出现。
12. 2026-05-06 P3 代码完成；`@kt4/contracts`、`@kt4/communication`、`@kt4/desktop-main`、`@kt4/desktop-preload`、`@kt4/desktop-renderer` type-check 通过，相关 build 通过。
13. 2026-05-06 首页 Modal 和 Telegram Drawer 截图隐藏 smoke 通过。
14. 2026-05-06 `kt4-asset-service go test ./...`、`kt4-support-service go test ./...` 通过。
15. 2026-05-06 `kt4-asset-service` 与 `kt4-support-service` 已部署到当前测试环境。
16. 2026-05-06 MinIO smoke 通过，support 反馈对象路径为 `public/issues/support-feedback/...`，JPG 可公开读取。
17. 2026-05-06 客户端提交 smoke 通过，工单 `SUP-20260506-000002` 含 1 个 `system_screenshot` JPG 附件和诊断快照。
18. 2026-05-06 P5 静态检查通过；desktop contracts、communication、main、preload、renderer type-check 通过。
19. 2026-05-06 P5 服务端测试通过；`kt4-support-service go test ./...`、`kt4-asset-service go test ./...` 通过。
20. 2026-05-06 P5 WhatsApp Drawer smoke 通过；工单 `SUP-20260506-000003` 含 1 个 `system_screenshot` JPG 附件。
21. 2026-05-06 P5 Telegram Drawer smoke 通过；工单 `SUP-20260506-000004` 含 1 个 `system_screenshot` JPG 附件。
22. 2026-05-06 P5 首页 Modal smoke 通过；工单 `SUP-20260506-000005` 含 1 个 `system_screenshot` JPG 附件。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断后接力者必须先阅读本节，再阅读需求方案。
3. 不得在未锁定需求前进入实现。
4. 如发现需求冲突，必须记录阻塞，不得自行裁剪。

## 迭代目标

在不破坏现有客服反馈能力的前提下，完成反馈承载场景化升级：

1. 首页继续使用现有 Modal。
2. 社交 Web 场景使用页面内 Drawer，解决 WebView 遮挡问题。
3. 移除诊断摘要 UI，提交时强制携带诊断。
4. 提交时自动生成 JPG 截图并上传。
5. 客服反馈附件落到独立 MinIO 业务目录。
6. 保持提交、附件、我的反馈、详情、补充回复全链路可用。

## 范围约束

必须实现：

1. 反馈打开场景判断。
2. 首页 Modal 保留并移除诊断 UI。
3. 社交 Web 页面内 Drawer。
4. Drawer 与主进程/客户端反馈 API 的桥接。
5. 自动截图生成、隐藏反馈容器、JPG 压缩和上传。
6. 自动截图附件角色标记。
7. 用户附件和自动截图的 MinIO `issues/support-feedback` 路径；正式目录名锁定为 `issues/`。
8. 注入未就绪时的明确提示和内部诊断。
9. 相关单元测试、运行态 smoke 和文档更新。

禁止实现：

1. 不把首页 Modal 改成侧滑。
2. 不新增独立客服窗口。
3. 不新增客服后台功能。
4. 不改 Telegram Bot 协作逻辑。
5. 不允许客户端拼完整 objectKey。
6. 不默认上传完整聊天记录、token、cookie、密码或完整日志。
7. 不裁剪现有提交、附件、我的反馈、详情、补充回复能力。
8. 不把社交 Drawer 失败回退到可能被 WebView 盖住的主窗口 Modal。

## 阶段计划

### P0. 文档锁定

任务：

1. 审阅并修订需求方案。
2. 审阅并修订迭代计划。
3. 明确 `issues/` 目录命名、公开读取策略和附件角色。
4. 锁定后创建长程开发任务/无人值守执行文档。

涉及文件：

1. `docs/desktop-support-feedback-contextual-container-requirements-v1.md`
2. `docs/desktop-support-feedback-contextual-container-iteration-plan-v1.md`
3. 后续：`docs/desktop-support-feedback-contextual-container-unattended-task-v1.md`

门禁：

1. 需求状态明确。
2. 首页 Modal 与社交 Drawer 的场景边界明确。
3. 自动截图隐私和失败策略明确。
4. MinIO 业务目录规则明确，`issues/` 为正式目录名。
5. 一期公开读取策略已收口，不把 bucket 权限模型调整纳入本次实现。
6. 不进入实现前不改代码。

验证：

1. 文档审阅。
2. `git diff --check`

### P1. 反馈内容抽象与首页 Modal 调整

任务：

1. 抽出或整理统一反馈内容逻辑，供首页 Modal 和社交 Drawer 复用。
2. 首页继续使用当前 Modal 承载。
3. 移除诊断摘要展示区。
4. 移除诊断摘要开关。
5. 提交时固定 `includeDiagnostic=true`。
6. 增加短提示：`提交时会附带当前界面截图和运行诊断`。
7. 保持草稿、提交、我的反馈、详情、补充回复和附件选择能力不退化。

涉及文件：

1. `apps/desktop-renderer/src/App.tsx`
2. `apps/desktop-renderer/src/styles.css`
3. `packages/contracts/src/support.ts`

门禁：

1. 首页打开反馈仍为 Modal。
2. UI 不再出现诊断摘要和诊断开关。
3. 提交 payload 强制携带诊断。
4. 旧功能不裁剪。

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
3. Drawer 内支持提交、记录、详情、补充回复和附件选择，允许使用紧凑布局但不得裁剪能力。
4. Drawer 通过主进程/运行时桥接调用现有 support 能力。
5. 注入未就绪时显示“当前页面未就绪，请稍后重试”。
6. 打开 Drawer 时关闭或挂起客户画像/快捷面板右侧展开态。

涉及文件：

1. `apps/desktop-main/src/index.ts`
2. `apps/desktop-main/src/whatsapp-runtime-injection.ts`
3. `apps/desktop-main/src/telegram-runtime-injection.ts`
4. `apps/desktop-main/src/local-plugin-artifacts.ts`
5. `apps/desktop-renderer/src/App.tsx`

门禁：

1. 社交 Web 中不打开主窗口 Modal。
2. Drawer 不被 WebView 盖住。
3. Drawer 不破坏输入框、翻译、客户画像和快捷工具栏。
4. 注入失败有明确提示。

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

涉及文件：

1. `apps/desktop-main/src/support-runtime.ts`
2. `apps/desktop-main/src/support-ipc.ts`
3. `apps/desktop-preload/src/index.ts`
4. `apps/desktop-renderer/src/App.tsx`
5. `packages/contracts/src/support.ts`

门禁：

1. 截图能力 spike 通过后才能进入完整集成。
2. 截图不包含反馈 Modal。
3. 截图不包含反馈 Drawer。
4. 截图为 JPG，`contentType=image/jpeg`。
5. 截图上传失败不阻断工单提交。
6. 低内存场景不出现明显卡死。

验证：

1. 截图单元测试或辅助函数测试。
2. 首页提交 smoke：工单含截图，截图无 Modal。
3. WhatsApp/Telegram 提交 smoke：工单含截图，截图无 Drawer。

### P4. 反馈附件业务目录与附件角色

状态：已完成

任务：

1. 先在 asset-service 实现 `purpose=support_feedback` 或 `businessRefType=support_feedback` 到 `issues/support-feedback` objectKey 前缀的生成能力。
2. 扩展 support-service 附件合同，增加可选 `attachmentRole`，缺省为 `user_attachment`。
3. support-service 保存附件角色，兼容旧附件。
4. 客户端上传用户附件和自动截图时设置正确 purpose、businessRefType 和 attachmentRole。
5. 确保普通聊天附件不进入 `issues/` 目录。

涉及仓库：

1. `kt4-desktop-client`
2. `kt4-support-service`
3. `kt4-asset-service`

涉及文件示例：

1. `packages/contracts/src/support.ts`
2. `packages/communication/src/asset-client.ts`
3. `apps/desktop-main/src/support-runtime.ts`
4. `kt4-support-service/internal/domain/support/model.go`
5. `kt4-asset-service/internal/service/asset/service.go`

门禁：

1. 提交顺序必须是 asset-service 目录生成能力 -> support-service 附件角色兼容 -> desktop 调用接入。
2. 客户端不能覆盖完整 objectKey。
3. 客服反馈附件落在 `public/issues/support-feedback/...`。
4. 自动截图和用户附件均归入该目录。
5. 普通聊天附件仍走原目录。
6. 旧附件合同兼容。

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

## 验收清单

1. 首页反馈仍为 Modal。
2. 社交 Web 反馈为页面内 Drawer。
3. 社交 Drawer 不被 WebView 盖住。
4. 注入未就绪时不打开主窗口 Modal。
5. 诊断 UI 完全移除。
6. 提交强制携带诊断。
7. 自动截图为 JPG。
8. 自动截图不包含反馈容器。
9. 自动截图失败不阻断反馈。
10. 用户附件和自动截图都能上传并关联真实 `assetId`。
11. support 附件有角色标记。
12. support 附件落入 MinIO `public/issues/support-feedback/...`。
13. 普通聊天附件不进入 `issues/`。
14. 我的反馈、详情、补充回复正常。
15. 不破坏输入框、翻译、客户画像、快捷工具栏。
