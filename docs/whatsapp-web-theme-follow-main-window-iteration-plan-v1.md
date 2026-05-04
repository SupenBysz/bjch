# WhatsApp Web 主题跟随主窗口迭代计划 V1

## 文档状态

- 状态：已锁定，已按长程任务执行完成
- 创建日期：2026-05-04
- 锁定日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 适用范围：客户端主窗口主题、workspace BrowserView、WhatsApp Web 原生页面浅色 / 暗色表现
- 关联问题：WhatsApp Web 当前为账号内“跟随系统”，客户端主窗口切换浅色 / 暗色时 WhatsApp 原生页面仍跟随操作系统主题，而不是跟随客户端主窗口主题
- 长程任务文档：`docs/whatsapp-web-theme-follow-main-window-unattended-task-v1.md`
- 执行入口：`apps/desktop-main/src/index.ts` 的 `set-workspace-runtime-theme`、`applyWorkspaceRuntimeThemeToHandle`、workspace BrowserView 生命周期

## 执行结果

- 执行日期：2026-05-04
- 执行状态：P0-P5 已完成
- 实现入口：`apps/desktop-main/src/index.ts`
- 测试入口：`apps/desktop-main/test/workspace-browser-navigation.test.js`
- 发布目录包：`release/bjch-darwin-x64/宝金出海.app`
- 运行态结论：源码调试包和 release 目录包均验证通过；主窗口切到浅色时 WhatsApp `matchMedia('(prefers-color-scheme: dark)').matches === false`，切到暗色时结果为 `true`，KT4 注入层 `data-kt4-desktop-theme` 同步一致。
- 范围结论：未修改 WhatsApp 账号设置，未使用全局 `nativeTheme.themeSource`，未扩展到配额、翻译、客户档案、输入框或发送链路。

## 背景

当前主窗口已经有独立的浅色 / 暗色切换能力，并会通过 preload IPC 调用：

1. `apps/desktop-renderer/src/App.tsx` 中 `colorMode` 变化。
2. 调用 `bridge.setWorkspaceRuntimeTheme({ theme: colorMode })`。
3. `apps/desktop-main/src/index.ts` 接收 `kt4-desktop:set-workspace-runtime-theme`。
4. main 进程向 workspace BrowserView 注入脚本，设置 `window.__kt4DesktopTheme`、`window.__kt4WorkspaceTheme`、`data-kt4-desktop-theme`，并派发 `kt4-desktop-theme-change`。

这条链路只影响 KT4 注入层，包括工具条、客户画像、翻译浮层等。WhatsApp Web 原生页面仍按 Chromium 的 `prefers-color-scheme` 或 WhatsApp 账号内固定主题判断，所以当 WhatsApp 账号内设置为“跟随系统”时，它仍跟随操作系统主题，不会跟随客户端主窗口主题。

## 核心结论

第一版不修改 WhatsApp 账号内主题设置，不自动点击 WhatsApp 设置项，不强行覆盖 WhatsApp DOM 样式。客户端只在 WhatsApp workspace BrowserView 维度模拟 `prefers-color-scheme`，让 WhatsApp 在“跟随系统”模式下跟随客户端主窗口主题。

## 需求目标

1. 主窗口切换浅色时，WhatsApp Web 原生页面应表现为浅色。
2. 主窗口切换暗色时，WhatsApp Web 原生页面应表现为暗色。
3. 已存在的 KT4 注入层主题同步能力继续保留。
4. 不改变 WhatsApp 账号内主题设置。
5. 不影响 Telegram、LINE、隐藏翻译窗口、公告窗口、登录窗口等非目标窗口。
6. 已打开的 WhatsApp 端口无需重启即可响应主窗口主题切换。
7. 新创建、重载、恢复、保活切换回来的 WhatsApp BrowserView 必须应用当前主窗口主题。
8. 如果 WhatsApp 账号内手动固定浅色或暗色，客户端不强制篡改账号设置，实际表现以 WhatsApp 自身固定设置为准。

## 范围边界

### 本次纳入

1. WhatsApp workspace BrowserView 的 `prefers-color-scheme` 模拟。
2. 主窗口 `colorMode` 到 WhatsApp Web 原生页面的同步链路。
3. BrowserView 创建、加载完成、DOM ready、停止加载、主题切换时的重复应用。
4. 失败诊断记录和可恢复逻辑。
5. 自动化测试覆盖主题同步调用链和范围约束。
6. CDP / 运行态验证 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)')` 与主窗口主题一致。

### 本次不纳入

1. 自动进入 WhatsApp 设置页面修改账号主题。
2. 强制覆盖 WhatsApp 原生 CSS 变量或 DOM class。
3. 为 Telegram、LINE 等其他平台同步原生页面主题。
4. 新增用户偏好项或后台配置项。
5. 修改登录页、公告窗口、语言选择窗口、代理设置窗口主题逻辑。
6. 修改配额、翻译、客户档案、输入框托管、发送链路逻辑。
7. 修改系统级 `nativeTheme.themeSource` 作为第一版方案。

## 设计原则

1. 只做运行环境主题模拟，不篡改 WhatsApp 账号偏好。
2. 只作用于 WhatsApp workspace BrowserView，避免扩大影响面。
3. 主题同步必须可重复调用、幂等、可恢复。
4. 失败时不得影响 WhatsApp 正常使用；只记录诊断并保持现状。
5. 不因为主题同步失败而重建或清理 WhatsApp 会话。
6. 不引入真实域名、账号、token 或本地用户配置到代码和文档。

## 推荐技术方案

使用 Electron `webContents.debugger` 对 WhatsApp BrowserView 发送 Chrome DevTools Protocol 命令：

```text
Emulation.setEmulatedMedia
features: [{ name: 'prefers-color-scheme', value: 'light' | 'dark' }]
```

推荐原因：

1. WhatsApp Web 在“跟随系统”模式下通常依赖 `prefers-color-scheme`。
2. 这是 per-WebContents 级别，不会影响其他窗口。
3. 不需要修改 WhatsApp 账号内设置。
4. 不需要维护 WhatsApp DOM 选择器，抗页面升级能力更好。

不推荐第一版使用 `nativeTheme.themeSource`：

1. 它是应用级全局设置，可能影响所有 BrowserWindow / BrowserView。
2. 会影响隐藏翻译页面、弹窗和其他平台。
3. 与“只让 WhatsApp 跟随主窗口”的需求范围不完全匹配。

## 关键实现点

1. 新增 `applyWorkspaceRuntimePreferredColorSchemeToHandle(handle, theme)`。
2. 仅当 `handle.binding.platform === 'whatsapp'` 时执行。
3. 如果 `webContents` 已销毁，直接跳过。
4. 如果 debugger 未 attach，则 attach CDP 协议版本。
5. 发送 `Emulation.setEmulatedMedia`，同步 `prefers-color-scheme`。
6. 记录每个 instanceId 的主题模拟状态：目标 theme、最近成功时间、最近失败原因。
7. 在 `applyWorkspaceRuntimeThemeToHandle` 中先执行现有 KT4 主题注入，再执行 WhatsApp 原生主题模拟，或反向执行但保证两者都可失败隔离。
8. 在 BrowserView 销毁时清理主题模拟状态。
9. 在主题切换、创建、`dom-ready`、`did-finish-load`、`did-stop-loading` 时复用现有调用点。

## 调试器占用策略

`webContents.debugger` 同一时间只能有一个调试会话。第一版策略：

1. 如果 attach 成功，由客户端保持该会话用于主题模拟。
2. 如果 attach 失败，记录诊断，不阻断页面使用。
3. 不为了主题模拟强制 detach 其他调试会话。
4. 不在每次应用后立刻 detach，避免模拟状态被 Chromium 重置或后续难以保证。
5. BrowserView 销毁时自然释放 debugger；如已有销毁路径可安全 detach，则在销毁时补充清理。

## 状态与诊断

新增或扩展 workspace 诊断信息，至少包含：

1. 当前主窗口 runtime theme。
2. WhatsApp BrowserView 是否尝试应用 `prefers-color-scheme`。
3. 最近一次应用的 theme。
4. 最近一次应用成功时间。
5. 最近一次失败原因。
6. debugger 是否 attach 成功。
7. 是否因平台非 WhatsApp 跳过。

诊断仅用于开发和排障，不作为用户可见功能入口。

## 迭代阶段

### P0：现状证据与入口确认

目标：确认当前主题同步链路和 WhatsApp 原生页面仍跟随系统的证据。

任务：

1. 记录主窗口 `colorMode` 到 `setWorkspaceRuntimeTheme` 的调用链。
2. 记录现有 `buildWorkspaceRuntimeThemeScript` 只影响 KT4 注入层。
3. 用 CDP 或页面脚本读取 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches`。
4. 在主窗口切换主题后复核 WhatsApp 原生页面是否未跟随。

验收：

1. 入口文件、函数、事件触发点记录完整。
2. 明确本次不修改 WhatsApp 账号设置。
3. 明确不采用全局 `nativeTheme.themeSource` 作为第一版。

### P1：主题模拟能力封装

目标：实现可复用、可诊断的 per-WebContents `prefers-color-scheme` 同步能力。

任务：

1. 新增 helper 封装 debugger attach 和 `Emulation.setEmulatedMedia`。
2. 只对 WhatsApp workspace BrowserView 生效。
3. attach / sendCommand 失败时记录诊断，不抛出到主流程。
4. 为重复调用提供幂等保护。

验收：

1. 主题值只允许 `light` / `dark`。
2. 非 WhatsApp 平台不会发送 CDP 主题模拟命令。
3. 失败不会导致 BrowserView 重建或页面不可用。

### P2：接入现有主题生命周期

目标：把模拟能力接入已有主题同步调用点。

任务：

1. 在 `applyWorkspaceRuntimeThemeToHandle` 或其内部子流程调用主题模拟。
2. 复用现有 `set-workspace-runtime-theme`。
3. 复用 BrowserView 创建、`dom-ready`、`did-finish-load`、`did-stop-loading` 的调用点。
4. 在 workspace BrowserView 销毁路径清理诊断状态。

验收：

1. 主窗口切换主题时，已打开 WhatsApp BrowserView 同步变化。
2. 新建 WhatsApp BrowserView 使用当前主题。
3. 重载后的 WhatsApp BrowserView 使用当前主题。
4. 保活切换回来的 WhatsApp BrowserView 使用当前主题。

### P3：测试补强

目标：避免主题同步回归和范围外影响。

任务：

1. 新增或扩展 desktop-main 测试，断言 `set-workspace-runtime-theme` 会触发 WhatsApp media emulation helper。
2. 断言非 WhatsApp 平台不触发 media emulation。
3. 断言 debugger attach/sendCommand 失败被吞掉并记录诊断。
4. 断言现有 KT4 注入层主题脚本仍保留。

验收：

1. `npm test -w @kt4/desktop-main -- <相关测试>` 通过。
2. `npm run type-check -w @kt4/desktop-main` 通过。
3. 不降低既有 WhatsApp runtime、workspace browser 测试覆盖。

### P4：运行态验证

目标：用真实运行态证明 WhatsApp 原生页面跟随主窗口主题。

任务：

1. 启动客户端 debug 或 release 包。
2. 打开 WhatsApp workspace。
3. 主窗口切换浅色，读取 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches === false`。
4. 主窗口切换暗色，读取 WhatsApp 页面 `matchMedia('(prefers-color-scheme: dark)').matches === true`。
5. 截图或记录 WhatsApp 原生页面背景/主题变化证据。
6. 验证 KT4 注入层仍与主窗口主题一致。

验收：

1. 浅色 / 暗色切换均无需重启 WhatsApp。
2. WhatsApp 页面不丢登录态、不重建账号、不清缓存。
3. 主题同步失败时有可查诊断。

### P5：发布前门禁

目标：确保方案可发布、可回滚、不会扩大影响面。

任务：

1. 完整运行相关测试和 type-check。
2. 检查 git diff，确认没有混入域名、token、账号密码。
3. 检查未修改 WhatsApp 账号设置逻辑。
4. 检查未修改配额、翻译、客户档案、输入框、发送链路。
5. 打包后按 release 包复验。

验收：

1. 自动化测试通过。
2. type-check 通过。
3. release 包运行态验证通过。
4. 文档状态、验证记录和剩余风险已补齐。

## 质量门槛

提交前必须满足：

1. 只包含主题同步相关代码、测试、文档。
2. 未引入真实域名、token、账号密码。
3. 不改变 WhatsApp 账号设置。
4. 不影响非 WhatsApp 平台。
5. 不影响主窗口主题切换按钮和本地存储。
6. 不影响 KT4 注入层主题。
7. 失败路径可诊断、不中断页面使用。

发布前必须满足：

1. 源码运行态验证通过。
2. release 包运行态验证通过。
3. WhatsApp 浅色 / 暗色均能跟随主窗口。
4. WhatsApp 登录态、会话、托管输入框、翻译浮层、右侧工具栏仍正常。

## 风险与处理

| 风险 | 影响 | 处理 |
| --- | --- | --- |
| WhatsApp 账号内固定浅色 / 暗色 | `prefers-color-scheme` 不一定改变实际页面 | 尊重 WhatsApp 固定设置，不强制篡改账号偏好，文档说明限制 |
| debugger attach 被其他调试会话占用 | 无法应用 per-WebContents 主题模拟 | 记录诊断，保持页面可用；不强制抢占 |
| CDP 命令在部分 Electron 版本行为变化 | 主题同步失败 | 封装失败兜底和测试；必要时后续评估 fallback |
| detach 后模拟状态丢失 | 主题回退系统 | 第一版保持 attach 到 BrowserView 生命周期结束 |
| WhatsApp 页面更新主题机制 | 需要重测 | 使用 `prefers-color-scheme`，减少 DOM 选择器依赖 |

## 执行状态入口

本迭代计划执行时必须同步维护本文档和长程任务文档：`docs/whatsapp-web-theme-follow-main-window-unattended-task-v1.md`。本文档作为锁定方案和阶段状态入口，长程任务文档作为断点恢复、阶段门禁、验证记录和执行日志入口。

| 阶段 | 状态 | 证据 |
| --- | --- | --- |
| P0 现状证据与入口确认 | 已完成 | 已确认 `colorMode -> setWorkspaceRuntimeTheme -> kt4-desktop:set-workspace-runtime-theme -> applyWorkspaceRuntimeThemeToHandle -> buildWorkspaceRuntimeThemeScript` 链路；现有 KT4 注入层只写入 `window.__kt4DesktopTheme`、`window.__kt4WorkspaceTheme` 和 `data-kt4-desktop-theme` |
| P1 主题模拟能力封装 | 已完成 | 新增 `WorkspaceRuntimePreferredColorSchemeState`、`workspaceRuntimePreferredColorSchemeStates`、`applyWorkspaceRuntimePreferredColorSchemeToHandle`，通过 `Emulation.setEmulatedMedia` 设置 WhatsApp BrowserView 的 `prefers-color-scheme` |
| P2 接入现有主题生命周期 | 已完成 | `applyWorkspaceRuntimeThemeToHandle` 在保留原 KT4 注入脚本后调用 WhatsApp media emulation；`destroyWorkspaceBrowserView` 清理状态并在拥有 debugger 时 detach |
| P3 测试补强 | 已完成 | `workspace-browser-navigation.test.js` 增加 WhatsApp media emulation、非全局 `nativeTheme.themeSource`、原 KT4 runtime theme bridge 保留断言；204 个 desktop-main 测试通过 |
| P4 运行态验证 | 已完成 | 源码调试端口 9335 与 release 端口 9336 均通过 CDP 验证：light=false、dark=true；KT4 注入层 html/body theme 同步 |
| P5 发布前门禁 | 已完成 | `npm run package:mac:x64:dir` 完成，release 目录包复验通过；敏感信息检查通过；未修改范围外功能 |
