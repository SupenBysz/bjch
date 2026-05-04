# WhatsApp Web 主题跟随主窗口长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：已执行完成
- 创建日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 绑定迭代计划：`docs/whatsapp-web-theme-follow-main-window-iteration-plan-v1.md`
- 执行目标：按已锁定迭代计划完成 WhatsApp Web 原生浅色 / 暗色跟随客户端主窗口主题
- 执行原则：断点可恢复、阶段有门禁、证据驱动、范围受控、禁止未经授权裁剪需求

## 任务边界

本任务只执行已锁定迭代计划内的第一版范围：

1. WhatsApp workspace BrowserView 的 `prefers-color-scheme` 模拟。
2. 主窗口 `colorMode` 到 WhatsApp Web 原生页面的同步链路。
3. BrowserView 创建、加载完成、DOM ready、停止加载、主题切换时的重复应用。
4. 主题模拟失败诊断和可恢复逻辑。
5. 自动化测试覆盖主题同步调用链和范围约束。
6. CDP / 运行态验证 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)')` 与主窗口主题一致。
7. release 包运行态复验。

本任务不得擅自扩展到：

1. 自动进入 WhatsApp 设置页修改账号主题。
2. 强制覆盖 WhatsApp 原生 CSS 变量或 DOM class。
3. 为 Telegram、LINE 等其他平台同步原生页面主题。
4. 新增用户偏好项、后台配置项或管理后台入口。
5. 修改登录页、公告窗口、语言选择窗口、代理设置窗口主题逻辑。
6. 修改配额、翻译、客户档案、托管输入框、发送链路逻辑。
7. 将系统级 `nativeTheme.themeSource` 作为第一版主方案。

## 不可裁剪需求

以下需求属于锁定硬约束，执行者不得为了快速通过测试或规避调试器复杂度而裁剪：

1. WhatsApp 账号内主题设置不得被自动修改。
2. WhatsApp 账号保持“跟随系统”时，客户端主窗口浅色 / 暗色必须能影响 WhatsApp 原生页面。
3. 主题同步必须限制在 WhatsApp workspace BrowserView。
4. 非 WhatsApp 平台不得被本次主题模拟影响。
5. 已打开的 WhatsApp 端口必须支持主窗口主题切换后即时同步，不要求用户重启端口。
6. 新建、重载、恢复、保活切换回来的 WhatsApp BrowserView 必须应用当前主窗口主题。
7. KT4 注入层现有 `data-kt4-desktop-theme` / `kt4-desktop-theme-change` 能力必须保留。
8. 主题模拟失败不得导致 WhatsApp 页面重建、清缓存、丢登录态或阻断使用。
9. 如果 WhatsApp 账号内手动固定浅色或暗色，客户端不得强制篡改账号偏好。
10. 文档、代码、测试中不得引入真实域名、token、账号密码。

如发现某项无法实现，必须暂停并记录阻塞，不得自行降级为全局主题修改或 DOM 强制覆盖。

## 执行前读取清单

每次开始或恢复执行前，必须先读取：

1. `docs/whatsapp-web-theme-follow-main-window-iteration-plan-v1.md`。
2. 本文档。
3. 当前 `git status --short`。
4. 当前 `git diff`。
5. `apps/desktop-renderer/src/App.tsx` 中 `colorMode` 和 `setWorkspaceRuntimeTheme` 调用链。
6. `apps/desktop-preload/src/index.ts` 中 `setWorkspaceRuntimeTheme` preload 通道。
7. `apps/desktop-main/src/index.ts` 中 `set-workspace-runtime-theme`、`buildWorkspaceRuntimeThemeScript`、`applyWorkspaceRuntimeThemeToHandle`、workspace BrowserView 生命周期。
8. workspace browser / WhatsApp runtime 相关测试文件。
9. 本文档的「执行日志」「验证记录」「断点恢复记录」。

## 源码入口确认规则

执行 P0 前必须确认并记录真实入口，避免误改旧 fixture 或 dist 文件：

1. 主窗口主题状态来源。
2. preload IPC 通道。
3. main 进程 IPC handler。
4. workspace BrowserView 创建入口。
5. BrowserView `dom-ready`、`did-finish-load`、`did-stop-loading` 调用点。
6. BrowserView 销毁入口。
7. 现有 KT4 注入层主题脚本入口。
8. 相关自动化测试入口。

不得把 `dist/` 产物或 fixture 误判为唯一真实运行时代码。真实入口以当前源码文件为准。

## 阶段门禁

任何阶段开始前必须满足：

1. 上一阶段状态为「已完成」或明确记录为「跳过且有授权」。
2. 当前 git diff 已确认没有无关改动被混入。
3. 当前阶段目标、允许修改范围和验收标准已阅读。
4. 不存在未解释的失败测试。
5. 不存在未记录的用户改动被覆盖风险。

任何阶段完成前必须满足：

1. 修改文件列表已记录。
2. 自动化测试或无法执行原因已记录。
3. CDP / 运行态验证或待验证项已记录。
4. 未完成项、阻塞项、风险已记录。
5. 未偏离已锁定范围。

## 阶段执行计划

### P0：现状证据与入口确认

目标：确认当前主题同步链路和 WhatsApp 原生页面仍跟随系统的证据。

允许修改：

1. 文档执行记录。
2. 必要的诊断备注。

不得修改：

1. runtime 行为。
2. 打包配置。
3. WhatsApp 账号设置。

验收：

1. 记录主窗口 `colorMode` 到 `setWorkspaceRuntimeTheme` 的调用链。
2. 记录现有 `buildWorkspaceRuntimeThemeScript` 只影响 KT4 注入层。
3. 用 CDP 或页面脚本记录 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches`。
4. 明确第一版不修改 WhatsApp 账号设置、不使用全局 `nativeTheme.themeSource`。

### P1：主题模拟能力封装

目标：实现可复用、可诊断的 per-WebContents `prefers-color-scheme` 同步能力。

允许修改：

1. `apps/desktop-main/src/index.ts` 中 workspace theme helper。
2. 必要的类型定义或内部诊断结构。
3. 对应测试。

不得修改：

1. renderer 主题按钮交互。
2. WhatsApp runtime 输入、翻译、发送逻辑。
3. 账号设置自动化逻辑。

验收：

1. 新增 helper 能封装 debugger attach 和 `Emulation.setEmulatedMedia`。
2. 只对 WhatsApp workspace BrowserView 生效。
3. attach / sendCommand 失败被记录，不抛出到主流程。
4. 主题值只允许 `light` / `dark`。
5. 非 WhatsApp 平台不会发送 CDP 主题模拟命令。

### P2：接入现有主题生命周期

目标：把主题模拟能力接入已有主题同步调用点。

允许修改：

1. `applyWorkspaceRuntimeThemeToHandle` 或内部子流程。
2. BrowserView 创建、加载、停止加载后的主题同步调用。
3. BrowserView 销毁路径的诊断清理。
4. 对应测试。

不得修改：

1. BrowserView 保活数量策略。
2. 清缓存、重建端口、释放端口逻辑。
3. 非目标平台主题策略。

验收：

1. 主窗口切换主题时，已打开 WhatsApp BrowserView 同步变化。
2. 新建 WhatsApp BrowserView 使用当前主题。
3. 重载后的 WhatsApp BrowserView 使用当前主题。
4. 保活切换回来的 WhatsApp BrowserView 使用当前主题。
5. 主题同步失败不导致 WhatsApp 页面重建或丢登录态。

### P3：测试补强

目标：防止主题同步回归和范围外影响。

允许修改：

1. desktop-main 相关测试。
2. 必要的测试辅助对象。

不得修改：

1. 无关测试快照。
2. dist 产物。

验收：

1. 测试覆盖 WhatsApp 平台触发 media emulation。
2. 测试覆盖非 WhatsApp 平台不触发 media emulation。
3. 测试覆盖 debugger attach/sendCommand 失败时不中断。
4. 测试覆盖现有 KT4 注入层主题脚本仍存在。
5. `npm test -w @kt4/desktop-main -- <相关测试>` 通过。
6. `npm run type-check -w @kt4/desktop-main` 通过。

### P4：运行态验证

目标：用真实运行态证明 WhatsApp 原生页面跟随主窗口主题。

允许修改：

1. 文档验证记录。
2. 必要的临时截图或本地 `tmp/` 证据。

不得修改：

1. WhatsApp 账号设置。
2. 用户缓存和登录态。
3. 非本任务代码。

验收：

1. 启动客户端 debug 或 release 包。
2. 打开 WhatsApp workspace。
3. 主窗口切换浅色后，WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches === false`。
4. 主窗口切换暗色后，WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches === true`。
5. 截图或日志记录 WhatsApp 原生页面主题变化证据。
6. KT4 注入层仍与主窗口主题一致。

### P5：发布前门禁

目标：确保可发布、可回滚、不会扩大影响面。

允许修改：

1. 文档状态。
2. 必要的验证记录。

不得修改：

1. 已锁定范围外功能。
2. 环境配置和真实域名。

验收：

1. 相关自动化测试通过。
2. type-check 通过。
3. 敏感信息检查通过。
4. release 包运行态验证通过。
5. 文档执行状态、验证记录和剩余风险已补齐。

## 执行状态

| 阶段 | 状态 | 开始时间 | 完成时间 | 证据 |
| --- | --- | --- | --- | --- |
| P0 现状证据与入口确认 | 已完成 | 2026-05-04 16:20 CST | 2026-05-04 16:24 CST | 确认 renderer `colorMode`、preload `setWorkspaceRuntimeTheme`、main IPC、`buildWorkspaceRuntimeThemeScript`、workspace BrowserView 生命周期入口 |
| P1 主题模拟能力封装 | 已完成 | 2026-05-04 16:24 CST | 2026-05-04 16:30 CST | 新增 WhatsApp-only `applyWorkspaceRuntimePreferredColorSchemeToHandle`，封装 debugger attach 与 `Emulation.setEmulatedMedia`，失败记录诊断且不中断主流程 |
| P2 接入现有主题生命周期 | 已完成 | 2026-05-04 16:30 CST | 2026-05-04 16:33 CST | `applyWorkspaceRuntimeThemeToHandle` 保留 KT4 注入层后追加 media emulation；销毁路径通过 `clearWorkspaceRuntimePreferredColorSchemeState` 清理 debugger 状态 |
| P3 测试补强 | 已完成 | 2026-05-04 16:33 CST | 2026-05-04 16:35 CST | `workspace-browser-navigation.test.js` 增加主题模拟、范围约束和 KT4 runtime bridge 保留断言；desktop-main 204 测试通过 |
| P4 运行态验证 | 已完成 | 2026-05-04 16:35 CST | 2026-05-04 16:42 CST | 源码调试端口 9335 与 release 端口 9336 均通过 CDP 验证 light=false、dark=true；KT4 注入层 html/body theme 同步 |
| P5 发布前门禁 | 已完成 | 2026-05-04 16:39 CST | 2026-05-04 16:43 CST | `npm run package:mac:x64:dir` 完成，`release/bjch-darwin-x64/宝金出海.app` 复验通过；敏感信息检查通过 |

状态枚举：

1. 未开始。
2. 进行中。
3. 已完成。
4. 阻塞。
5. 跳过且有授权。

## 断点恢复记录

每次中断前必须补充：

| 时间 | 当前阶段 | 当前状态 | 已完成 | 下一步 | 风险 / 阻塞 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 16:20 CST | P0 前 | 待执行 | 已锁定迭代计划并创建长程任务文档 | 从 P0 开始确认现状证据与真实入口 | 执行前已确认 git status / diff，只有本任务相关文档待处理 |
| 2026-05-04 16:43 CST | P5 后 | 已完成 | P0-P5 已完成；代码、测试、文档、源码运行态、release 运行态均已验证 | 如后续接力，先复查 `git status --short`，再决定是否提交或继续打包其他架构 | 打包命令输出 macOS 图标文件缺失警告，未影响本主题任务；运行态有 `MaxListenersExceededWarning`，属于既有 workspace 加载监听风险，未纳入本次主题范围 |

恢复执行时必须：

1. 从最近一条断点恢复记录继续。
2. 重新读取 git status / git diff。
3. 确认没有未经说明的用户改动被覆盖。
4. 重新确认当前阶段门禁。

## 执行日志

| 时间 | 阶段 | 操作 | 结果 | 后续 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 新增长程开发任务 / 无人值守执行文档，并补齐迭代计划引用 | 完成 | 等待从 P0 开始执行 |
| 2026-05-04 16:20 CST | P0 | 读取迭代计划、长程任务、git status、相关主题入口源码 | 完成 | 进入 P1 实现 |
| 2026-05-04 16:24 CST | P1/P2 | 在 main 进程新增 WhatsApp-only `prefers-color-scheme` media emulation helper，并接入现有 runtime theme 应用与销毁清理 | 完成 | 进入 P3 测试 |
| 2026-05-04 16:33 CST | P3 | 为 workspace browser 主题同步增加源代码断言测试 | 完成 | 进入自动化验证 |
| 2026-05-04 16:35 CST | P3/P4 | 运行 desktop-main 单测和类型检查，并启动源码调试包做 CDP 验证 | 通过 | 进入 release 包验证 |
| 2026-05-04 16:39 CST | P5 | 运行 `npm run package:mac:x64:dir` 并启动生成的 release 目录包复验 | 通过，产物为 `release/bjch-darwin-x64/宝金出海.app` | 更新文档状态并清理调试进程 |

后续每次阶段推进必须追加：

1. 本次处理的阶段。
2. 实际修改范围。
3. 关键判断。
4. 验证结果。
5. 下一步接力入口。

## 验证记录

| 日期 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 长程任务文档创建 | 文档审阅 | 通过 | 已作为执行入口 |
| 2026-05-04 | P3 | desktop-main 相关测试 | `npm test -w @kt4/desktop-main -- workspace-browser-navigation.test.js` | 通过 | 实际执行 package script 覆盖 204 个 desktop-main 测试，204 pass |
| 2026-05-04 | P3 | desktop-main 类型检查 | `npm run type-check -w @kt4/desktop-main` | 通过 | 无错误输出 |
| 2026-05-04 | P4 | 源码调试包 CDP 验证 | 端口 9335，主窗口调用 `window.kt4Desktop?.setWorkspaceRuntimeTheme({ theme })`，WhatsApp 页面读取 `matchMedia('(prefers-color-scheme: dark)').matches` | 通过 | light=false；dark=true；`window.__kt4DesktopTheme`、html/body `data-kt4-desktop-theme` 同步为 light/dark |
| 2026-05-04 | P5 | macOS x64 release 目录包构建 | `npm run package:mac:x64:dir` | 通过 | 产物：`release/bjch-darwin-x64/宝金出海.app`；打包输出 macOS 图标文件缺失警告，未影响本主题验证 |
| 2026-05-04 | P5 | release 目录包 CDP 验证 | 端口 9336，使用 `release/bjch-darwin-x64/宝金出海.app/Contents/MacOS/bjch` 启动并重复主题切换 | 通过 | light=false；dark=true；KT4 注入层 html/body theme 同步 |
| 2026-05-04 | P5 | 敏感信息检查 | `git diff -U0 -- <本任务文件> | rg -n "<domain-pattern>|Bearer|token|secret|password|API_URL"` | 通过 | 本次 diff 未命中；全文件扫描可能命中既有公开模板或占位文本，非本次新增 |

后续必须补充：

1. 自动化测试命令和结果。
2. TypeScript 类型检查命令和结果。
3. CDP / 运行态 `matchMedia('(prefers-color-scheme: dark)')` 结果。
4. WhatsApp 浅色 / 暗色截图或日志证据。
5. release 包运行态验证结果。
6. 无法执行项和原因。

## 修改记录

| 日期 | 类型 | 文件 | 说明 |
| --- | --- | --- | --- |
| 2026-05-04 | 文档 | `docs/whatsapp-web-theme-follow-main-window-iteration-plan-v1.md` | 补齐长程任务文档引用、执行结果和阶段状态 |
| 2026-05-04 | 文档 | `docs/whatsapp-web-theme-follow-main-window-unattended-task-v1.md` | 新增长程开发任务 / 无人值守执行文档，并补齐执行状态、日志、验证记录和断点恢复记录 |
| 2026-05-04 | 代码 | `apps/desktop-main/src/index.ts` | 新增 WhatsApp BrowserView `prefers-color-scheme` media emulation helper、状态记录与销毁清理 |
| 2026-05-04 | 测试 | `apps/desktop-main/test/workspace-browser-navigation.test.js` | 增加 WhatsApp media emulation、非全局 `nativeTheme.themeSource` 和 KT4 runtime theme bridge 保留断言 |
| 2026-05-04 | 产物 | `release/bjch-darwin-x64/宝金出海.app` | 通过 package 脚本生成的 macOS x64 release 目录包，用于运行态复验 |

## 剩余风险 / 非本次范围观察

1. WhatsApp 账号内如果手动固定浅色或暗色，本方案不强制修改账号设置，实际显示以 WhatsApp 固定设置为准。
2. 运行态日志出现 `MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 did-stop-loading listeners added to [WebContents]`，属于 workspace 加载监听数量风险，未在本主题任务中扩展处理。
3. `npm run package:mac:x64:dir` 输出 `resources/icons/bjch-macos-default.icns` 缺失警告，目录包仍成功生成且本主题运行态验证通过；图标文件问题不纳入本主题任务。
4. 本次只验证 macOS x64 目录包；如需 arm64 / pkg / Windows 安装包，需按对应打包任务重新执行 release 运行态复验。

## 禁止事项

1. 禁止未经授权裁剪锁定需求。
2. 禁止自动修改 WhatsApp 账号内主题设置。
3. 禁止强行覆盖 WhatsApp 原生 DOM / CSS 作为第一版主方案。
4. 禁止用全局 `nativeTheme.themeSource` 替代 per-WhatsApp BrowserView 模拟。
5. 禁止影响 Telegram、LINE、隐藏翻译窗口、公告窗口、登录窗口。
6. 禁止修改配额、翻译、客户档案、托管输入框、发送链路。
7. 禁止主题同步失败时重建 WhatsApp 页面、清缓存或丢登录态。
8. 禁止在未记录验证结果时标记阶段完成。
9. 禁止提交真实域名、token、账号密码。

## 提交前检查

提交前必须确认：

1. 只包含本任务相关变更。
2. 没有环境域名、token、账号密码等敏感信息进入提交。
3. 文档执行状态已更新。
4. 测试和类型检查结果已记录。
5. CDP / 运行态验证结果已记录，或无法执行原因已记录。
6. 未完成项和风险已记录。
7. 没有未经授权裁剪或扩展需求。
