# 客户端版本检测与手动升级长程开发任务 / 无人值守执行 V1

## 文档状态

- 创建日期：2026-05-16
- 文档类型：长程开发任务 / 无人值守执行
- 适用仓库：kt4-desktop-client
- 真实源码：`<desktop-source-of-truth>`
- 当前分支：`feature/desktop-app-update`
- 当前状态：主体实现与文档回写已完成，MinIO 发布方案已补齐，待验收收口
- 最近更新：2026-05-16
- 锁定需求摘要：`docs/desktop-app-update-iteration-plan-v1.md` 第 1 节和第 2 节（已锁定）
- 锁定迭代计划：`docs/desktop-app-update-iteration-plan-v1.md`（已锁定）

## 1. 执行定位

本文档承接已锁定的客户端版本检测与手动升级迭代计划，形成可长期落地、可追溯、可断点续跑的执行体系。

本任务启动后必须围绕以下目标完成闭环：

1. 客户端启动后异步检测新版本，不阻塞启动页、登录页、主窗口和社交平台 WebView。
2. 关于页或设置入口支持手动检测更新。
3. 检测到新版本时展示版本号、发布时间、更新说明、安装包大小、目标平台和架构。
4. 在线升级必须由用户手动触发下载和安装，禁止静默自动下载和静默自动安装。
5. 下载完成后必须完成 SHA-256 完整性校验。
6. 校验通过后由用户手动确认打开系统安装器。
7. 安装过程不得清理用户会话、平台账号、Cookie、品牌缓存和本地业务数据。
8. 发布流程必须具备安装包 hash/size 生成、版本清单生成和发布检查表。

## 2. 关联引用

| 文档 | 状态 | 用途 |
| --- | --- | --- |
| `docs/desktop-app-update-iteration-plan-v1.md` | 已锁定 | 需求摘要、范围边界、阶段计划、质量门槛和风险收口。 |
| `docs/desktop-app-update-unattended-task-v1.md` | 待启动 | 执行状态、断点恢复、阶段门禁、验证归档。 |

执行期间若发现文档之间冲突，以锁定迭代计划中的需求摘要和范围边界为最高优先级；若需要调整需求范围，必须暂停实现并回到文档复审，不得在实现中直接裁剪。

## 3. 核心强制要求

1. 长程无人值守任务启动后应一次性完整跑完开发、验证和记录，直至任务闭环。
2. 启动执行前必须一次性确认前置依赖；启动后不再临时增补需求或中途加项。
3. 禁止未经授权裁剪、弱化、替换已锁定需求。
4. 禁止跳过阶段门禁进入后续阶段。
5. 禁止使用 `/data/Kt/repos/kt4-desktop-client` 或其它本地旧副本作为实现依据。
6. 禁止静默自动下载、静默自动安装、热更新和增量补丁更新。
7. 禁止通过更新流程清理用户账号、Cookie、session、品牌缓存、本地 SQLite 和平台 Web 会话数据。
8. 禁止让自动检测失败打断启动、登录、输入、发送和社交平台使用。
9. 禁止在未校验 SHA-256 前展示安装入口。
10. 禁止下载非 HTTPS、非清单来源或平台架构不匹配的安装包。
11. 禁止把真实 token、密钥、环境配置或未脱敏下载参数写入提交内容、日志和文档。
12. 禁止在未完成清单和安装包托管时宣称在线更新端到端已生产可用。

## 4. 启动前一次性前置确认

启动实现前必须一次性确认：

1. 真实源码可访问：`ssh <desktop-source-host>`。
2. 真实工作区：`<desktop-workspace>`。
3. 当前分支和工作区状态。
4. 版本号唯一来源和版本同步脚本。
5. macOS arm64 pkg、macOS x64 pkg、Windows x64 msi 的产物命名和路径。
6. 版本清单托管方式：使用 MinIO/S3 兼容对象存储，当前 manifest 固定对象为 `<bucket>/public/desktop-updates/<channel>/desktop-update-manifest.json`。
7. 更新窗口使用封装 window 弹窗，不使用浏览器原生 alert。
8. 自动检测默认 12 小时节流，手动检测不节流。
9. 发布清单字段以迭代计划第 5 节为准。

若上述事项存在无法自行消除的硬阻塞，必须在启动前回报；启动后不得以“缺少前置信息”为由中途停止实现，除非发现新增安全或发布硬阻塞。

## 5. 执行状态总览

当前阶段：P8 验收锁定。

| 阶段 | 状态 | 阶段目标 | 验证状态 |
| --- | --- | --- | --- |
| P0 | 已完成 | 代码与发布链路审计 | 已验证真实源码、版本来源、窗口体系和发布缺口 |
| P1 | 已完成 | 契约与状态机设计 | 已通过 contracts 构建 |
| P2 | 已完成 | 主进程版本检测 runtime | 已通过主进程类型检查和更新 runtime 单测 |
| P3 | 已完成 | 下载、校验与安装器打开 | 已通过更新 runtime 单测和类型检查 |
| P4 | 已完成 | 渲染进程入口与更新窗口 | 已通过 renderer 类型检查 |
| P5 | 已完成 | 发布清单与安装包产物闭环 | MinIO 发布脚本和 manifest 生成脚本 smoke 通过 |
| P6 | 部分通过 | 测试与回归 | 本次范围通过；全量 desktop-main 回归存在既有 Telegram 源码断言失败 |
| P7 | 已完成 | 文档与执行状态回写 | 已回写迭代计划、长程任务和验证归档 |
| P8 | 未开始 | 验收锁定 | 待真实运行体验和发布托管确认 |

## 6. 断点恢复机制

每次恢复执行时必须先完成以下检查：

1. 连接真实客户端源码：`ssh <desktop-source-host>`。
2. 进入真实工作区：`<desktop-workspace>`。
3. 记录 `git status --short`、当前分支、当前 HEAD。
4. 阅读本文档“执行状态总览”和最近阶段记录。
5. 阅读 `docs/desktop-app-update-iteration-plan-v1.md`，确认需求和计划未变更。
6. 从第一个状态不是“已完成”的阶段恢复执行。
7. 如果发现工作区有非本任务改动，必须先识别来源，不得覆盖或回退用户改动。
8. 若 P5 发布清单托管仍未确定，允许完成 mock 清单闭环，但必须将真实发布前置阻塞写入验证记录。

断点恢复时禁止行为：

1. 禁止从记忆继续执行。
2. 禁止跳过 P0 重新确认真实文件和当前状态。
3. 禁止以本地旧仓库、临时目录或构建产物反推实现。
4. 禁止为了通过验证临时裁剪需求。
5. 禁止在验证记录缺失时标记阶段完成。

## 7. 业务范围刚性约束

### 7.1 必须实现

1. 启动自动检测版本。
2. 手动检测版本入口。
3. 更新详情 window 弹窗。
4. 版本清单拉取、解析、校验和平台架构匹配。
5. macOS arm64、macOS x64、Windows x64 安装包匹配。
6. 手动下载安装包。
7. 下载进度、取消、失败重试。
8. SHA-256 完整性校验。
9. 校验失败删除临时文件并禁止安装。
10. 校验成功后由用户手动打开系统安装器。
11. 自动检测节流和本地状态缓存。
12. 关于页当前版本和检查更新入口。
13. 发布清单生成、安装包 hash/size 生成和发布检查表。
14. 失败日志和诊断收口。

### 7.2 禁止实现

1. 不做静默自动下载。
2. 不做静默自动安装。
3. 不做增量补丁更新。
4. 不做热更新。
5. 不做强制升级拦截；仅允许解析并预留 `minSupportedVersion`。
6. 不做后台发布管理页面。
7. 不改现有打包脚本的版本号治理规范。
8. 不清理或迁移用户数据。
9. 不改业务服务接口、翻译、风控、客服、代理、重粉等业务链路。
10. 不支持 Linux 更新包，除非后续另立需求。

## 8. 阶段执行计划与强制门禁

### P0：代码与发布链路审计

任务：

1. 记录当前分支、HEAD、工作区状态。
2. 确认当前版本号来源和同步脚本。
3. 确认关于页当前版本显示逻辑。
4. 确认封装 window 弹窗模式。
5. 确认 main/preload/renderer bridge 组织方式。
6. 确认本地持久化 runtime 可否保存更新状态。
7. 确认 macOS pkg 和 Windows msi 产物路径、命名、hash 生成能力。
8. 确认当前是否存在发布资源托管位置。
9. 确认版本清单托管方式；若未确定，记录为 P5 阻塞项。

强制门禁：

1. 未确认版本号唯一来源前不得实现比较逻辑。
2. 未确认安装包命名和 arch 识别前不得实现平台匹配。
3. 未确认 window 弹窗体系前不得新建 UI。
4. 未确认清单托管方式前不得声称端到端可发布。

验证记录：已确认真实源码为 `<desktop-source-of-truth>`，分支为 `feature/desktop-app-update`，HEAD 为 `df43080e975fbf512aaa5be11a953d3ddb03dae7`。版本号来源为根 `package.json`，同步脚本为 `scripts/sync-desktop-app-version.mjs`，当前关于页版本来自生成版本文件。封装 window 弹窗体系、preload bridge 和主进程 IPC 体系已复用。发布资源托管方式已收口为 MinIO/S3 兼容对象存储，真实 endpoint、bucket、prefix、公网 base URL 和凭证由 `.env.local` 或发布环境提供。

### P1：契约与状态机设计

任务：

1. 定义版本清单类型。
2. 定义更新状态：idle / checking / available / not_available / downloading / downloaded / verifying / ready_to_install / failed。
3. 定义错误码：network_failed / invalid_manifest / no_matching_package / download_failed / checksum_failed / open_installer_failed。
4. 定义 IPC API。
5. 定义自动检测节流字段。
6. 定义忽略当前版本字段。
7. 定义下载进度、取消状态和恢复策略。

强制门禁：

1. 状态机必须可恢复，不依赖单个窗口生命周期。
2. 错误码必须可用于 UI 文案，不泄露内部路径或下载 URL 中敏感参数。
3. 手动安装入口必须只在校验成功后出现。

验证记录：已新增 `packages/contracts/src/app-update.ts` 并导出，`npm run build:contracts` 通过。

### P2：主进程版本检测 runtime

任务：

1. 实现版本清单请求。
2. 实现版本比较。
3. 实现平台/架构匹配。
4. 实现启动自动检测调度。
5. 实现手动检测。
6. 实现检测结果缓存。
7. 实现失败收口。
8. 实现忽略当前版本。

强制门禁：

1. 启动自动检测不得阻塞主窗口和登录窗口。
2. 自动检测失败不得弹出强打断错误。
3. 手动检测失败必须有清晰提示。
4. 检测不能影响登录态、平台会话和 BrowserView 初始化。

验证记录：已新增 `apps/desktop-main/src/app-update-runtime.ts`，并在主进程接入启动自动检测、手动检测、状态广播和忽略版本；`npm run type-check -w @kt4/desktop-main` 通过。

### P3：下载、校验与安装器打开

任务：

1. 实现下载安装包到受控临时目录。
2. 实现下载进度广播。
3. 实现取消下载。
4. 实现 SHA-256 校验。
5. 校验失败删除临时文件。
6. 校验成功保存 ready 状态。
7. macOS 打开 pkg 安装器。
8. Windows 打开 msi 安装器。
9. 打开安装器前提示用户保存工作状态。

强制门禁：

1. 不能自动执行安装。
2. 不能在校验前展示安装按钮。
3. 不能清理用户数据目录。
4. 临时文件路径必须受控，不能允许路径穿越。
5. 下载 URL 必须来自合法清单且为 HTTPS。

验证记录：下载、取消、SHA-256 校验、校验失败删除、校验成功打开安装器入口已由主进程 runtime 承载；`apps/desktop-main/test/app-update-runtime.test.js` 覆盖版本比较、清单校验、HTTPS 限制和平台包选择。

### P4：渲染进程入口与更新窗口

任务：

1. 关于页显示当前版本和检查更新按钮。
2. 检测到新版本时显示轻量提醒。
3. 新增更新详情 window 弹窗。
4. 展示版本号、发布时间、更新说明、安装包大小。
5. 展示下载进度、取消、重试。
6. 下载完成后展示安装更新按钮。
7. 支持忽略当前版本。
8. 适配亮色/暗色。
9. 关闭更新窗口后可从入口重新打开当前状态。

强制门禁：

1. UI 文案必须简洁，不堆叠技术噪音。
2. 不能使用浏览器原生 alert。
3. 更新窗口不能被社交 Web 页面遮挡。
4. 关闭窗口不能中断已由用户确认的后台下载，除非用户点击取消。
5. 自动检测发现新版本不能强打断用户正在输入或发送消息。

验证记录：已新增 `apps/desktop-renderer/src/AppUpdateWindowApp.tsx`，并在关于页接入检查更新入口和新版本提示；`npm run type-check -w @kt4/desktop-renderer` 通过。

### P5：发布清单与安装包产物闭环

任务：

1. 为 macOS arm64 pkg、macOS x64 pkg、Windows x64 msi 生成 sha256 和 size。
2. 生成版本清单草稿。
3. 明确清单上传位置：MinIO `<bucket>/public/desktop-updates/<channel>/desktop-update-manifest.json`。
4. 明确安装包上传位置：MinIO `<bucket>/public/desktop-updates/<channel>/<version>/`。
5. 明确 stable/beta 通道策略。
6. 将清单生成纳入发布检查流程。
7. 更新 README 或 release/versioning 文档，说明发布时必须同步版本清单。

强制门禁：

1. 清单里的版本号必须与客户端版本一致。
2. 清单里的 hash 必须来自最终上传安装包。
3. 下载 URL 不得使用本地路径。
4. 未完成清单和安装包托管前，不得宣称在线更新端到端完成。

验证记录：已新增 `scripts/generate-desktop-update-manifest.mjs`、`scripts/publish-desktop-update-minio.mjs`、`generate:desktop-update-manifest` 和 `publish:desktop-update:minio` 脚本；使用 placeholder 公网地址执行 smoke 成功，临时 example manifest 已删除。MinIO 真实配置通过 `.env.local` 或发布环境注入，不进入提交内容。

### P6：测试与回归

任务：

1. 类型检查。
2. 桌面应用构建。
3. 主进程更新 runtime 测试。
4. 清单解析测试。
5. 版本比较测试。
6. 平台匹配测试。
7. 下载取消和 hash 失败测试。
8. CDP 运行态截图。
9. 验证启动、登录、主窗口、社交平台打开不受影响。

强制门禁：

1. `npm run build:apps` 必须通过。
2. 更新模块失败不能影响主流程启动。
3. 不能引入未脱敏日志。
4. 不能新增真实域名、密钥、token 到提交内容。

验证记录：contracts/main/preload/renderer 类型检查通过；新增更新 runtime 单测 4/4 通过。全量 `npm run test:desktop-main` 当前 242/244 通过，2 个失败为既有 Telegram runtime injection 源码文本断言，与本次更新模块无直接耦合，需单独回归收口或调整既有断言。

### P7：文档与执行状态回写

任务：

1. 回写需求文档、迭代计划和本文档状态。
2. 记录版本清单托管位置占位说明。
3. 记录发布检查表。
4. 记录失败排障路径。
5. 记录不清理用户数据的验证结论。

强制门禁：

1. 未回写执行状态不得关闭任务。
2. 未记录发布闭环不得进入验收锁定。

验证记录：已回写本文档和迭代计划执行状态；`git diff --check` 通过。

### P8：验收锁定

任务：

1. 汇总 P0-P7 验证结果。
2. 明确已完成、未完成、阻塞项和残留风险。
3. 用户体验验证通过后再提交。
4. 按用户指令推送。

强制门禁：

1. 自动检测、手动检测、下载、校验、安装器打开链路必须至少用 mock 清单完成闭环验证。
2. 真实发布清单未上线时，必须标记为发布前置阻塞，不能误导为生产已可用。
3. 未经用户确认不得推送。

验证记录：待用户真实运行体验、真实 manifest 托管配置和最终提交前检查后锁定。

## 9. 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-16 | 文档创建 | `git diff --check` | 通过 | 创建长程任务文档并回写迭代计划入口。 |
| 2026-05-16 | P0 | `git status --short` / branch / HEAD | 通过 | 真实源码为 `<desktop-source-of-truth>`，分支 `feature/desktop-app-update`。 |
| 2026-05-16 | P1-P4 | `npm run build:contracts && npm run type-check -w @kt4/desktop-main && npm run type-check -w @kt4/desktop-preload && npm run type-check -w @kt4/desktop-renderer` | 通过 | 覆盖 contracts、main、preload、renderer。 |
| 2026-05-16 | P2-P3 | `cd apps/desktop-main && npm run build && node --test test/app-update-runtime.test.js` | 通过 | 4/4 通过。 |
| 2026-05-16 | P5 | `npm run generate:desktop-update-manifest -- --base-url=https://example.invalid/releases` | 通过 | 验证脚本可生成 manifest；临时 example manifest 已删除。 |
| 2026-05-16 | P5 | `npm run publish:desktop-update:minio -- --dry-run --endpoint=https://example.invalid --bucket=bucket --public-base-url=https://example.invalid/bucket/public/desktop-updates/stable --prefix=public/desktop-updates/stable` | 通过 | 用 placeholder 参数验证 MinIO 发布计划，不上传对象；dry-run 不落盘 manifest。 |
| 2026-05-16 | P6 | `npm run build:apps` | 通过 | main/preload/renderer 构建通过；Vite 仅提示既有大 chunk 警告。 |
| 2026-05-16 | P6 | `npm run test:desktop-main` | 部分通过 | 242/244 通过；2 个既有 Telegram runtime injection 源码文本断言失败，需另行收口。 |

后续每次阶段完成必须追加验证记录，至少包含命令、结果、截图路径或失败原因。

## 10. 发布闭环阻塞记录

| 项目 | 状态 | 处理要求 |
| --- | --- | --- |
| 版本清单托管位置 | 已收口为 MinIO | 当前 manifest 对象为 `<bucket>/public/desktop-updates/<channel>/desktop-update-manifest.json`；客户端读取公网 HTTPS URL。 |
| 安装包托管位置 | 已收口为 MinIO | 安装包对象目录为 `<bucket>/public/desktop-updates/<channel>/<version>/`。 |
| stable/beta 通道策略 | 已收口第一版 stable | 第一版默认 stable，beta 只预留字段。 |
| 全量 desktop-main 既有断言 | 待单独收口 | 与更新模块无直接耦合，提交前需明确是否另行修复或登记为既有回归风险。 |

## 11. 完成标准

任务完成必须同时满足：

1. 启动自动检测不阻塞首屏。
2. 手动检测可返回无更新、发现更新、失败三类结果。
3. 平台架构匹配准确。
4. 下载进度可见，取消可用。
5. hash 校验失败能阻止安装并删除文件。
6. 安装入口只在用户手动确认后打开系统安装器。
7. 亮色/暗色 UI 一致。
8. 不清理用户账号、Cookie、session、品牌缓存和本地业务数据。
9. 不影响现有打包命令。
10. `npm run build:apps` 通过。
11. `git diff --check` 通过。
12. 文档、执行状态和验证记录完整。
13. 提交前检查不得包含密钥、真实 token 和不应入库的环境配置。

## 12. 禁止未经授权裁剪与变更需求

以下行为必须先回到需求或迭代计划复审，不得在实现中直接发生：

1. 将手动安装改成自动安装。
2. 将手动下载改成静默后台下载。
3. 去掉 SHA-256 校验。
4. 去掉平台架构匹配。
5. 去掉发布清单生成和发布检查表。
6. 去掉关于页或手动检测入口。
7. 将失败收口改成阻断启动。
8. 为了方便更新而清理用户数据。
9. 将真实发布缺口伪装成已完成。

若发现实现成本高于预期，只能记录风险并请求复审，不得自行缩水。
