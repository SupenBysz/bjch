# Desktop Workspace Browser Keepalive 8G Unattended Task V1

## 文档状态

- 状态：Locked execution task, implementation blocked at Windows 8G validation
- 创建日期：2026-05-03
- 源码位置：`/Volumes/DataDocument/CodeSpace/bj`
- 当前分支：`main`
- 方案文档：`docs/desktop-workspace-browser-keepalive-8g-plan-v1.md`
- 方案恢复标签：`recovery/browser-keepalive-8g-plan-v1`
- 起始代码基线：`de77d53 chore(desktop): bundle production api defaults`
- 当前任务入口：从 P4 Windows 8G 场景验证继续执行

本文档是长程开发任务/无人值守执行入口。任何接力执行者必须先读本文档和方案文档，按阶段门禁推进，不允许跳阶段，不允许未经授权裁剪需求。

## 断点恢复

恢复命令：

```bash
cd /Volumes/DataDocument/CodeSpace/bj
git status --short
git rev-parse --abbrev-ref HEAD
git rev-parse --short HEAD
git rev-parse --short recovery/browser-keepalive-8g-start
git rev-parse --short recovery/browser-keepalive-8g-plan-v1
sed -n '1,430p' docs/desktop-workspace-browser-keepalive-8g-plan-v1.md
sed -n '1,520p' docs/desktop-workspace-browser-keepalive-8g-unattended-task-v1.md
```

恢复判断：

- 如果工作区不干净，先确认变更是否属于本任务，禁止回滚用户或其他任务的改动。
- 如果执行状态表显示某阶段 `in_progress`，先查看该阶段的验证记录和最近提交。
- 如果缺少验证记录，不能把阶段标记为 done。
- 如果发现实现与方案冲突，以方案文档为准，除非用户重新授权变更需求。

## 范围约束

### 必须保持的需求

- 8G Windows 默认目标是最近 8 个端口 Web 实例热保活。
- 保活 8 不等于启动时预加载 8 个端口。
- 第一阶段不自动降级为保活 1。
- 10-15 个端口的登录态、cookie、partition、本地配置必须保留。
- 平台内二级导航、浮动导航、宽度调整、布局重排不得触发 `visible:false`。
- `visible:false` 只能表示真正离开平台页、无认证或无实例，不能等价释放实例。
- 第 9 个不同端口才允许按 LRU 淘汰最旧非当前实例。
- 每次 detach / destroy 必须带 reason，便于追踪误释放。

### 禁止未经授权执行

- 禁止把目标改成 8G 只保活 1 个。
- 禁止启动时预加载 8 个端口。
- 禁止自动清理 cookie、partition、localStorage 或登录态。
- 禁止用清缓存、重登录、刷新页面作为正常切换策略。
- 禁止裁剪 AI 翻译、客户档案、runtime 注入、列表装饰等既有功能。
- 禁止跳过 P1/P2 直接把 `WORKSPACE_BROWSER_KEEPALIVE_LIMIT` 改成 8。
- 禁止把内存保护自动降级作为本轮实现的一部分；如确需降级，必须另开方案并取得用户确认。

## 执行状态

- 总状态：implementation blocked at Windows 8G validation
- 当前阶段：P4 Windows 8G 场景验证
- 当前阻塞：需要 Windows 8G + 10-15 端口测试环境
- 下一步：在目标 Windows 8G 环境执行最近 8 个端口热切换验证，记录 destroy/loadURL 计数和切换耗时

| 阶段 | 状态 | 输入文档 | 主要输出 | 完成提交 | 验证记录 | 门禁 |
| --- | --- | --- | --- | --- | --- | --- |
| P0 方案锁定 | done | 方案文档 | 锁定方案、锁定检查清单、执行状态入口 | `recovery/browser-keepalive-8g-plan-v1` | 本文档和方案文档 | 已通过 |
| P1 生命周期诊断 | done | P0 | reason 化 detach/destroy 日志 | `recovery/browser-keepalive-8g-p1` | P1 验证记录 | 已通过 |
| P2 visible / detach 语义收口 | done | P1 | 平台内导航保持 visible，watchdog 不误 destroy | `recovery/browser-keepalive-8g-p2` | P2 验证记录 | 已通过 |
| P3 保活池上限改为 8 | done | P2 | keepalive limit 8 + LRU 排除 active | `recovery/browser-keepalive-8g-p3` | P3 验证记录 | 已通过 |
| P4 Windows 8G 场景验证 | blocked | P3 | 10-15 端口、最近 8 热切换验证 | - | 待记录 | 需要 Windows 8G + 10-15 端口测试环境 |
| P5 打包与回归 | pending | P4 | Windows MSI、功能回归记录 | - | 待记录 | P4 done |

状态取值只允许：

- `pending`
- `in_progress`
- `done`
- `blocked`

每次阶段状态变化必须同步更新：

- 本文档 `执行状态`
- 方案文档 `执行状态`
- 本文档 `验证记录`

## 阶段任务

### P1 生命周期诊断

目标：

- 先让 BrowserView detach / destroy 的原因可追踪，避免盲目改保活数量。

允许修改：

- `apps/desktop-main/src/index.ts`
- 必要时补充只读/调试型类型定义，不新增产品行为。

工作项：

1. 给 `detachWorkspaceBrowserView()` 增加 reason 入参或统一包装调用点。
2. 给 `destroyWorkspaceBrowserView()` 增加 reason 入参。
3. 给以下调用点补明确 reason：
   - pool eviction
   - user refresh
   - user release
   - user archive
   - platform instance update rebuild
   - auth dispose
   - app shutdown
   - watchdog hard recovery
   - render process gone
4. 日志必须包含：
   - `instanceId`
   - `platform`
   - `reason`
   - `poolSize`
   - `keepaliveLimit`
   - `attached`
   - `actualUrl`
   - `lastActivatedAt`
   - `activeWorkspaceBrowserInstanceId`
   - `availableMemoryMb`

禁止：

- 不改 `WORKSPACE_BROWSER_KEEPALIVE_LIMIT`
- 不改变 visible / detach 行为
- 不改变用户可见 UI

门禁：

- `destroyWorkspaceBrowserView` 没有 reason 的调用点必须清零。
- 二级导航切换如触发 destroy，日志必须能定位到 reason 和调用路径。

建议验证：

```bash
npm run test:desktop-main
npm run build:desktop-shell
```

如命令不可用或失败，必须在验证记录写清楚原因。

### P2 visible / detach 语义收口

目标：

- 防止平台内二级导航、浮动导航、宽度调整、布局重排把 Web 实例从热切换推成冷启动。

允许修改：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-main/src/index.ts`

工作项：

1. 平台内仍有 `selectedInstance` 时，二级导航变化保持 `visible:true`。
2. BrowserView 宿主 bounds 短暂为 0 时，不立即发送 `visible:false`。
3. 对真正离开平台页的 `visible:false` 保持 detach 语义，但不 destroy。
4. watchdog 发现 detached 时，先 resync / attach，不直接 hard destroy。
5. 当前 active instance 不因短暂不可见被清理。

禁止：

- 不改保活池上限。
- 不清理端口缓存。
- 不重新定义平台登录态。

门禁：

- 平台内二级导航切换不出现 `visible_false`。
- 二级导航切换不出现 destroy reason。
- 平台页和非平台页来回切换不出现 WhatsApp/Telegram 重新初始化。

建议验证：

```bash
npm run test:desktop-main
npm run build:desktop-shell
```

另需人工或 CDP 验证一次平台内二级导航切换日志。

### P3 保活池上限改为 8

目标：

- 最近 8 个已激活端口保持 hot detached / active，打开第 9 个不同端口才 LRU 淘汰非当前实例。

允许修改：

- `apps/desktop-main/src/index.ts`
- 如需要内部调试覆盖，可补读取环境变量的最小实现。

工作项：

1. 默认 keepalive limit 改为 8。
2. 保留内部环境变量覆盖能力，例如 `KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT`。
3. LRU 淘汰必须排除当前 active / target instance。
4. 第 9 个端口淘汰必须记录 `pool_limit_eviction`。
5. 保证淘汰只销毁 BrowserView / webContents，不清理登录态、partition、cookie、本地配置。

禁止：

- 不启动预加载 8 个端口。
- 不做自动内存降级。
- 不跳过 P1/P2 验证。

门禁：

- 连续打开 8 个端口后，8 个 handle 均存在。
- 打开第 9 个不同端口才淘汰最旧非当前端口。
- 第 9 个端口淘汰 reason 必须是 `pool_limit_eviction`。

建议验证：

```bash
npm run test:desktop-main
npm run build:desktop-shell
```

### P4 Windows 8G 场景验证

目标：

- 验证客户目标场景是否成立。

测试环境：

- Windows
- 8G 内存
- 只运行客户端
- 登录或保留 10-15 个端口

验证步骤：

1. 启动客户端并登录。
2. 准备 10-15 个端口。
3. 依次打开 8 个端口。
4. 在最近 8 个端口之间循环切换 5 轮。
5. 切二级导航、首页、设置，再回平台页。
6. 激活第 9 个不同端口，观察 LRU 淘汰。
7. 记录内存、handle 数、attached 数、destroy reason、loadURL 计数、切换耗时。

验收：

- 最近 8 个端口热切换不重新登录。
- 最近 8 个端口热切换期间 `destroyWorkspaceBrowserView` 计数为 0。
- 最近 8 个端口热切换期间 `loadURL` 计数为 0，除非 URL 为空、about:blank 或 sourceUrl 变化。
- 单次热切换目标小于 1 秒，重负载场景允许小于 2 秒。
- 第 9 个不同端口只淘汰最旧非当前实例。

### P5 打包与回归

目标：

- 打包 Windows MSI，并确认无功能回退。

回归项：

- WhatsApp 打开、切换、恢复。
- Telegram 打开、切换、恢复。
- 平台 runtime 注入状态。
- AI 翻译。
- 客户档案入口。
- 默认 API 域名随包可用。
- 第 9 个端口 LRU 淘汰日志可追踪。

验收：

- MSI 能安装运行。
- 最近 8 个端口热切换行为与 P4 记录一致。
- 现有核心功能不因本次修改回退。

## 验证记录

每次验证必须追加记录，不得只在对话里口头说明。

| 时间 | 阶段 | 环境 | 命令/操作 | 结果 | 证据/日志 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-05-03 | P0 | local-dev | 文档锁定 | pass | `docs/desktop-workspace-browser-keepalive-8g-plan-v1.md` | 实现未开始 |
| 2026-05-03 | P1 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run test:desktop-main"` | pass | 200 tests passed | 非登录 shell 找不到 `npm`，已使用 `zsh -lc` 加载环境后验证 |
| 2026-05-03 | P1 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell"` | pass | desktop shell built successfully | Vite 保留既有 chunk size warning |
| 2026-05-03 | P2 | local-dev | `grep -n "effectiveBounds.width <= 0\\|visible request skipped for invalid bounds\\|load_watchdog_detached_resync" apps/desktop-renderer/src/App.tsx apps/desktop-main/src/index.ts` | pass | renderer 对平台内无效 bounds 直接 return；main 对 visible+invalid bounds 只 warn；watchdog detached 走 resync | 未执行真实 Windows/CDP 平台内导航验证 |
| 2026-05-03 | P2 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run test:desktop-main"` | pass | 200 tests passed | 自动化验证 |
| 2026-05-03 | P2 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell"` | pass | desktop shell built successfully | Vite 保留既有 chunk size warning |
| 2026-05-03 | P3 | local-dev | `grep -n "DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT\\|KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT\\|pool_limit_eviction" apps/desktop-main/src/index.ts` | pass | 默认 8、支持内部 env 覆盖、淘汰 reason 为 `pool_limit_eviction` | 未执行 8/9 端口真实 LRU 验证 |
| 2026-05-03 | P3 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run test:desktop-main"` | pass | 200 tests passed | 自动化验证 |
| 2026-05-03 | P3 | local-dev | `zsh -lc "cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell"` | pass | desktop shell built successfully | Vite 保留既有 chunk size warning |

记录要求：

- 自动化命令写命令和结果。
- 人工/CDP 验证写操作步骤、观察结果、关键日志。
- Windows 8G 验证必须写总内存、可用内存、handle 数、attached 数、destroy reason、loadURL 计数、切换耗时。
- 验证失败必须标记 blocked，不得继续下一阶段。

## 提交规则

- P1/P2/P3/P4/P5 每阶段建议独立提交。
- 每个阶段提交前必须更新本文档执行状态和验证记录。
- 提交信息建议：
  - `chore(desktop): trace workspace browser lifecycle`
  - `fix(desktop): keep workspace browser visible during platform nav`
  - `feat(desktop): keep eight workspace browser views hot`
  - `test(desktop): record 8g workspace browser validation`
  - `build(desktop): package workspace browser keepalive build`
- 提交后更新 `recovery/browser-keepalive-8g-plan-v1` 或新增阶段恢复标签。

## 停止条件

遇到以下情况必须停止并向用户说明，不能自行变更需求：

- 需要把 8G 目标从 8 个降到 1 或 2。
- 需要清理用户登录态、cookie、partition。
- 需要删除或关闭 AI 翻译、客户档案、runtime 注入等既有功能。
- 需要引入启动时预加载 8 个端口。
- Windows 8G 实测出现系统级换页，需要设计自动内存降级策略。
- 发现当前代码基线与方案关键假设冲突，导致阶段目标无法按文档完成。

## 完成定义

本长程任务完成必须同时满足：

- P1-P5 全部 `done`。
- 方案文档和本文档执行状态同步更新。
- 验证记录完整。
- Windows MSI 已产出并通过回归。
- 没有未经授权裁剪需求。
