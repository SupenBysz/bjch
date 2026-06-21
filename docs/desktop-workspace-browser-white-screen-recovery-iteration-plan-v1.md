# Desktop Workspace Browser 白屏恢复迭代计划 V1

状态：已实现，等待本地体验验证
创建日期：2026-06-21
最近审阅日期：2026-06-21
锁定日期：2026-06-21

需求方案：`docs/desktop-workspace-browser-white-screen-recovery-requirements-v1.md`
长程执行：`docs/desktop-workspace-browser-white-screen-recovery-unattended-task-v1.md`

## 1. 审阅结论

本计划基于当前代码事实和客户反馈锁定。根因不是单纯的网络慢、WhatsApp 自身慢或保活数量过大，而是 BrowserView 导航状态与真实页面状态不一致：

1. 导航开始即写入 `currentUrl`。
2. 导航失败被吞掉。
3. 隐藏预热无最终健康校验。
4. 自动恢复把不可靠预热结果推进为 ready。
5. 可见激活复用坏 handle。
6. 保活池没有区分健康和失败实例。

计划结论：

1. 先修状态机，再修 UI 状态，再补诊断和测试。
2. 不通过清缓存、降低保活、取消自动恢复来绕过问题。
3. 本轮修复应作为 `4.7.6-beta.2` 或后续测试版的阻塞修复项。

## 2. 范围

包含：

1. desktop main 进程 BrowserView 导航状态机。
2. Workspace Browser 可见激活恢复。
3. Workspace Browser 隐藏预热和自动恢复状态。
4. BrowserView 保活池健康淘汰。
5. 诊断日志和回归测试。
6. macOS 本地构建重启验证。
7. Windows x64 测试包验证，如进入发布前验证阶段。

不包含：

1. 不重新设计全部社交端口架构。
2. 不清理用户登录态。
3. 不删除端口数据。
4. 不把 WhatsApp / Telegram 插件功能裁剪掉。
5. 不把默认保活上限调低作为主要修复。
6. 不做真实增量更新能力扩展。
7. 不修改后端 API。

## 3. 阶段计划

| 阶段 | 状态 | 目标 | 退出标准 |
| --- | --- | --- | --- |
| P0 文档锁定 | done | 锁定需求、计划、长程入口 | 三份文档已创建并互相回链 |
| P1 代码审计与测试骨架 | done | 锚定现有 BrowserView 测试入口和可注入依赖 | 已补 focused tests |
| P2 导航状态机修复 | done | `currentUrl` 成功后更新，失败状态可见 | 单测覆盖 loadURL 成功、失败、错误页 |
| P3 可见激活恢复 | done | visible activate 能识别坏 URL / failed / crashed 并恢复 | 模拟坏 handle 后可重导航或重建 |
| P4 隐藏预热和自动恢复修复 | done | warm 结果按 ready / unconfirmed / failed / skipped 返回 | UI 不再误把失败端口渲染成成功 |
| P5 保活池健康治理 | done | failed / crashed / stale 优先淘汰 | 保活池不长期保留坏实例 |
| P6 诊断和日志补齐 | done | 能从日志判断白屏原因 | 日志脱敏，诊断快照可用 |
| P7 构建和本地验证 | done | macOS 本地编译重启，用户可体验 | 客户端已启动，WhatsApp BrowserView 已加载 |
| P8 Windows 预发布验证 | pending | 打包并验证 Windows x64，如用户要求 | MSI 安装、登录态、端口打开验证通过 |

## 4. P1 代码审计与测试骨架

任务：

1. 查找现有 `workspace-browser`、`platform-auto-restore`、`performance-governance` 相关测试。
2. 为 BrowserView 导航状态抽出可测纯函数：
   - URL 健康判定。
   - 是否需要重新导航。
   - warm 结果归一化。
   - 保活池淘汰优先级。
3. 若当前函数过于贴近 Electron 实例，先添加小型 helper，避免测试直接依赖真实 BrowserView。

门禁：

1. 不为了测试重写大块 runtime。
2. 不引入 Electron 真窗口作为普通单测依赖。
3. 新增 helper 必须是状态判定类或适配层，不扩大业务抽象。

## 5. P2 导航状态机修复

任务：

1. 为 handle 增加导航健康字段或等价状态。
2. `navigateWorkspaceBrowserView()` 开始导航时只写 `navigationTargetUrl`。
3. `loadURL()` 成功后读取真实 URL，校验通过后才写 `currentUrl`。
4. `loadURL()` catch 必须标记 failed，并保留错误。
5. Electron 事件：
   - `did-finish-load`
   - `did-fail-load`
   - `render-process-gone`
   - `destroyed`
   必须同步健康状态。
6. `navigationPromise` 不能掩盖失败，调用方必须能区分成功、失败、未确认。

门禁：

1. `currentUrl` 不再表示目标 URL。
2. 同一目标重复导航时仍能复用 in-flight promise。
3. 失败不会被自动吞成 ready。

## 6. P3 可见激活恢复

任务：

1. 增加统一 helper 判断实际 URL 是否健康。
2. `syncWorkspaceBrowserView()` attach 时读取：
   - `webContents.isDestroyed()`
   - 真实 URL
   - 导航状态
   - 连续失败次数
3. 对 `about:blank`、`chrome-error://`、`data:text/html,chromewebdata`、非允许 URL、failed / crashed / stale 进行恢复。
4. 首次恢复使用重新导航。
5. 连续失败或 crashed 使用销毁重建。
6. 重建只重建 BrowserView / WebContents，不清 session 数据。

门禁：

1. 用户点击端口时不能复用坏 handle。
2. 当前可见端口恢复失败时必须有明确错误日志。
3. 不引发无限 reload 循环。

## 7. P4 隐藏预热和自动恢复修复

任务：

1. `warmWorkspaceBrowserView()` 返回真实状态：
   - `ready`
   - `unconfirmed`
   - `failed`
   - `skipped`
2. 预热结束后校验最终 URL 和页面状态。
3. 自动恢复 worker 不再把非 skipped 结果统一推进 ready。
4. renderer 左侧头像进度状态适配：
   - ready 彩色。
   - unconfirmed 待确认。
   - failed 浅红色。
5. 保留用户手动打开端口时的可见激活二次校验。

门禁：

1. 失败预热不会误导用户。
2. 失败预热不会阻塞用户手动打开端口。
3. 自动恢复整体进度能正确结束。

## 8. P5 保活池健康治理

任务：

1. 保活池淘汰排序加入健康状态。
2. failed / crashed / stale 优先淘汰。
3. 当前可见实例保护。
4. destroyed handle 发现即清理。
5. 保留现有 keepalive limit 配置，不用降级策略掩盖问题。

门禁：

1. 池内坏实例不会长期占用名额。
2. 健康热实例仍能热切换。
3. 端口登录态不丢。

## 9. P6 诊断和日志

任务：

1. 新增或补齐日志事件：
   - navigation_start
   - navigation_success
   - navigation_failed
   - invalid_actual_url
   - warm_ready
   - warm_unconfirmed
   - warm_failed
   - visible_recover
   - rebuild_after_failure
2. 诊断快照增加每个 BrowserView 的健康摘要。
3. 日志必须脱敏。

门禁：

1. 客户反馈白屏时可以从日志看出是网络错误、错误页、crash、状态误判还是平台未 ready。
2. 日志不泄漏账号、token、代理密码。

## 10. 验证计划

必须验证：

1. `npm run verify:desktop-shell` 或相关 desktop main 测试通过；如失败，必须明确是否既有非阻塞。
2. 新增 BrowserView 状态 helper 单测通过。
3. macOS 编译并重启客户端。
4. 至少验证一个 WhatsApp 已登录端口：
   - 正常打开。
   - 切换端口。
   - 自动恢复后打开。
   - 白屏 / 错误页模拟后可恢复。
5. 验证 Telegram 或至少不破坏非 WhatsApp 平台。
6. 验证端口登录态未被清理。
7. 验证 CPU 没有新增高频轮询。

建议验证：

1. Windows x64 客户机安装测试包。
2. 多端口恢复 6-12 个。
3. 弱网或代理环境下打开端口。
4. 覆盖安装后端口仍登录。

## 11. 回滚策略

1. 状态机 helper 可整体回滚到旧逻辑，但不得清理用户数据。
2. 若自动恢复 UI 状态适配出现问题，可以临时把 `unconfirmed` 显示为待确认，不得显示为成功。
3. 若保活池健康淘汰引发误释放，只回滚淘汰优先级，不回滚导航失败事实源。
4. 如需紧急发版，可先交付 P2-P4，P5-P6 作为同 beta 后续补丁，但不得绕过 P2。

## 12. 锁定检查

审阅项：

1. 是否覆盖根因链路：通过。
2. 是否存在功能裁剪：未发现。
3. 是否会清理登录态：禁止并已写入门禁。
4. 是否会引入高频轮询：禁止并已写入门禁。
5. 是否能避免 hidden warm 误标 ready：已覆盖。
6. 是否能避免坏 handle 被可见激活复用：已覆盖。
7. 是否能长期诊断客户白屏：已覆盖。
8. 是否有测试和构建门禁：已覆盖。

结论：迭代计划已达到可锁定标准。
