# Desktop Workspace Browser 白屏恢复长程执行任务 V1

状态：已实现，等待本地体验验证
创建日期：2026-06-21
最近审阅日期：2026-06-21

需求方案：`docs/desktop-workspace-browser-white-screen-recovery-requirements-v1.md`
迭代计划：`docs/desktop-workspace-browser-white-screen-recovery-iteration-plan-v1.md`

## 1. 任务目标

按已锁定方案修复桌面端 Workspace Browser 白屏和端口加载异常，确保：

1. BrowserView 失败导航不会被误判为成功。
2. 隐藏预热失败不会污染用户可见打开。
3. 自动恢复状态不误导用户。
4. 保活池不长期保留坏 WebContents。
5. WhatsApp / Telegram 登录态、端口数据和既有业务能力不被裁剪。

## 2. 启动前必读

继续实现前必须阅读：

1. `docs/desktop-workspace-browser-white-screen-recovery-requirements-v1.md`
2. `docs/desktop-workspace-browser-white-screen-recovery-iteration-plan-v1.md`
3. `apps/desktop-main/src/index.ts` 中 BrowserView 生命周期相关实现。
4. 当前 `git status --short`，确认用户已有未提交变更。

## 3. 执行硬边界

1. 不得清理用户端口登录态。
2. 不得删除 partition、cookie、localStorage、IndexedDB。
3. 不得通过降低保活上限作为唯一修复。
4. 不得取消自动恢复。
5. 不得裁剪 WhatsApp / Telegram 插件注入、翻译、客户信息、标签、重粉、快捷输入、代理、更新功能。
6. 不得引入小于 1000ms 的常驻高频轮询。
7. 不得回滚用户已有未提交改动。

## 4. 阶段状态

| 阶段 | 状态 | 说明 | 验证 |
| --- | --- | --- | --- |
| P0 文档锁定 | done | 需求、计划、长程执行入口已创建 | 本文档 |
| P1 代码审计与测试骨架 | done | 已复用并扩展 BrowserView / 自动恢复 / 性能治理测试 | `node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/platform-auto-restore-prompt-window.test.js apps/desktop-main/test/desktop-performance-governance.test.js` |
| P2 导航状态机修复 | done | `currentUrl` 改为成功校验后更新，失败状态可观测 | focused tests |
| P3 可见激活恢复 | done | 可见 attach 前后校验真实 URL、失败状态和 crash/stale | focused tests |
| P4 隐藏预热和自动恢复修复 | done | warm 返回 ready / unconfirmed / failed / skipped，UI 区分待确认和失败 | focused tests + `npm run type-check:apps` |
| P5 保活池健康治理 | done | failed / crashed / stale / unhealthy 优先淘汰，保护当前可见实例 | focused tests |
| P6 诊断和日志补齐 | done | 诊断快照补充导航健康统计，日志走脱敏 helper | focused tests |
| P7 构建和本地验证 | done | 单测、类型检查、desktop shell 编译和 macOS 客户端启动已完成 | `npm run build:desktop-shell` + Electron 窗口确认 |
| P8 Windows 预发布验证 | pending | 按用户要求执行 | 待补 |

## 5. 执行清单

### P1 代码审计与测试骨架

- [ ] 查找现有 BrowserView / workspace browser 测试。
- [ ] 识别可抽纯函数的状态判定逻辑。
- [ ] 为 URL 健康判定新增测试。
- [ ] 为 warm 结果归一化新增测试。
- [ ] 为保活淘汰优先级新增测试。

### P2 导航状态机修复

- [ ] 增加 handle 导航健康状态字段或等价结构。
- [ ] `navigateWorkspaceBrowserView()` 不再提前写 `currentUrl`。
- [ ] 成功加载并校验后更新 `currentUrl`。
- [ ] 失败路径标记 failed 并保留错误原因。
- [ ] crash / destroyed 路径标记 crashed / stale。

### P3 可见激活恢复

- [ ] `syncWorkspaceBrowserView()` 增加真实 URL 健康校验。
- [ ] 错误页 / 空白页 / 非允许 URL 触发重新导航。
- [ ] 连续失败或 crashed 触发销毁重建。
- [ ] 重建不清理 session。

### P4 隐藏预热和自动恢复修复

- [ ] `warmWorkspaceBrowserView()` 返回 ready / unconfirmed / failed / skipped。
- [ ] 自动恢复 worker 按真实状态更新任务。
- [ ] renderer 左侧头像状态适配 ready / unconfirmed / failed。
- [ ] 用户点击端口仍执行可见健康校验。

### P5 保活池健康治理

- [ ] failed / crashed / stale 优先淘汰。
- [ ] 当前可见实例保护。
- [ ] destroyed handle 及时清理。

### P6 诊断和日志补齐

- [ ] 结构化日志覆盖导航开始、成功、失败、恢复、重建。
- [ ] 诊断快照包含 BrowserView 健康摘要。
- [ ] 日志脱敏。

### P7 构建和本地验证

- [ ] 运行相关单测。
- [ ] 运行 desktop shell 验证或记录既有非阻塞失败。
- [ ] 编译 macOS 客户端。
- [ ] 重启客户端供用户体验。

### P8 Windows 预发布验证

- [ ] 如用户要求，构建 Windows x64 预发布 MSI。
- [ ] 验证安装、覆盖安装、端口登录态。
- [ ] 验证多端口自动恢复和打开。

## 6. 验证记录

2026-06-21：

1. `node --test apps/desktop-main/test/workspace-browser-recovery.test.js apps/desktop-main/test/platform-auto-restore-prompt-window.test.js apps/desktop-main/test/desktop-performance-governance.test.js`：通过，27 项全部 pass。
2. `npm run type-check:apps`：通过，desktop-main / desktop-preload / desktop-renderer 类型检查全部通过。
3. `npm run test:desktop-main`：通过，438 项全部 pass。
4. `npm run build:desktop-shell`：通过，packages、desktop-main、desktop-preload、desktop-renderer 均构建成功。
5. macOS 客户端已通过 Electron app 方式启动，窗口标题为“宝金出海”，当前 WhatsApp BrowserView 真实 URL 为 `https://web.whatsapp.com/`，CDP `127.0.0.1:9222` 监听正常。
6. 待补：用户手动体验验证结果。

## 7. 锁定记录

2026-06-21：

1. 已完成根因复审。
2. 已补齐隐藏预热、自动恢复、可见激活、保活池、诊断和测试门禁。
3. 已确认方案不以清理登录态或降低保活作为修复手段。
4. 已创建长程执行入口。

当前状态：已按锁定方案完成实现、编译和本地启动，等待用户手动体验验证。
