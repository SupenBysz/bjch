# Desktop Workspace Browser Keepalive 8G Plan V1

## 恢复标记

- 文档状态：Locked
- 创建日期：2026-05-03
- 源码位置：`/Volumes/DataDocument/CodeSpace/bj`
- 当前分支：`main`
- 开始基线提交：`de77d53 chore(desktop): bundle production api defaults`
- 本地恢复标签：`recovery/browser-keepalive-8g-start`
- 方案基线提交：`147ade9 docs(desktop): plan 8g workspace browser keepalive`
- 方案恢复标签：`recovery/browser-keepalive-8g-plan-v1`
- 当前任务目标：按 8G Windows 客户机保活 8 个社交端口 Web 实例梳理方案
- 当前实现状态：方案和迭代计划已锁定，尚未修改 BrowserView 生命周期实现
- 本次修订目标：按审阅结论收紧阶段顺序、二级导航语义和热切换验收指标
- 长程开发任务：`docs/desktop-workspace-browser-keepalive-8g-unattended-task-v1.md`

中断恢复时先执行：

```bash
cd /Volumes/DataDocument/CodeSpace/bj
git status --short
git rev-parse --abbrev-ref HEAD
git rev-parse --short HEAD
git rev-parse --short recovery/browser-keepalive-8g-start
git rev-parse --short recovery/browser-keepalive-8g-plan-v1
```

如果继续实现，必须从本文档的范围、禁止项和验收门槛接续，不允许把需求裁剪成“8G 只保活 1 个”。

## 执行状态

- 总状态：implementation blocked at Windows 8G validation
- 当前阶段：P4 Windows 8G 场景验证
- 当前阶段状态：blocked
- 下一步入口：`docs/desktop-workspace-browser-keepalive-8g-unattended-task-v1.md`
- 验证记录入口：`docs/desktop-workspace-browser-keepalive-8g-unattended-task-v1.md#验证记录`
- 状态更新规则：每完成一个阶段，必须更新本文档和长程任务文档中的阶段状态、完成提交、验证记录。

| 阶段 | 状态 | 开始引用 | 完成引用 | 验证记录 | 阻塞项 |
| --- | --- | --- | --- | --- | --- |
| P0 方案锁定 | done | `248d978` | `recovery/browser-keepalive-8g-plan-v1` | 本文档锁定条件与检查清单 | 无 |
| P1 生命周期诊断 | done | `e38ddf9` | `recovery/browser-keepalive-8g-p1` | 长程任务文档 P1 验证记录 | 无 |
| P2 visible / detach 语义收口 | done | `recovery/browser-keepalive-8g-p1` | `recovery/browser-keepalive-8g-p2` | 长程任务文档 P2 验证记录 | 无 |
| P3 保活池上限改为 8 | done | `recovery/browser-keepalive-8g-p2` | `recovery/browser-keepalive-8g-p3` | 长程任务文档 P3 验证记录 | 无 |
| P4 Windows 8G 场景验证 | blocked | `recovery/browser-keepalive-8g-p3` | - | 待补 8G Windows 热切换验证 | 需要 Windows 8G + 10-15 端口测试环境 |
| P5 打包与回归 | pending | - | - | 待补 MSI 与功能回归记录 | P4 未完成 |

## 需求背景

客户机器约束：

- Windows
- 8G 内存
- 机器主要只运行当前客户端
- 无额外杀毒或大型后台程序
- 预计登录 10-15 个社交账号，也就是 10-15 个端口
- 当前观察到切换二级导航或端口时很卡，疑似 Web 实例被释放后重新初始化

用户当前明确要求：

- 先按 8G 内存保活 8 个 Web 实例设计
- 最近 8 个端口应尽量热切换
- 不能把方案简单降级为只保活 1 个

## 当前代码基线

已确认的关键实现点：

- `apps/desktop-main/src/index.ts`
  - `WORKSPACE_BROWSER_KEEPALIVE_LIMIT = 3`
  - `workspaceBrowserViewHandles` 保存 BrowserView handle
  - `enforceWorkspaceBrowserPoolLimit()` 超过上限时按 LRU 销毁非目标实例
  - `detachWorkspaceBrowserView()` 只移除 BrowserView，不销毁 webContents
  - `destroyWorkspaceBrowserView()` 会真正销毁 webContents
  - `syncWorkspaceBrowserView()` 在不可见、无实例或 bounds 无效时调用 `detachAllWorkspaceBrowserViews()`
- `apps/desktop-renderer/src/App.tsx`
  - 平台宿主不可见、无实例、bounds 为 0 时调用 `setWorkspaceBrowserState({ visible: false })`
  - 二级导航、平台页、首页工作区都在一个巨大 `App.tsx` 内重渲染

初步判断：

- 当前固定保活 3 个不符合“8G 保活 8 个最近端口”的目标。
- 更关键的问题是可见性、detach、watchdog、destroy 的语义边界不够清楚，导致热切换可能退化成冷加载。
- 仅把常量从 3 改 8 不够，必须同步修生命周期和诊断记录。

## 目标语义

8G 保活 8 个的准确含义：

1. 不是启动时预加载 8 个端口。
2. 不是所有 10-15 个端口都常驻运行。
3. 是最近激活过的 8 个端口保持 BrowserView / webContents 存活。
4. 第 9 个不同端口被激活时，才允许淘汰最久未使用的非当前端口。
5. 被淘汰端口只进入冷态，登录态、partition、cookie、本地配置仍保留。

端口状态定义：

- Active：当前正在显示的端口，BrowserView attached。
- Hot Detached：最近 8 个内但当前不显示的端口，BrowserView detached，webContents 存活。
- Cold：不在最近 8 个内，只保留登录态和本地配置，下次点击时重新创建 BrowserView。

## 硬边界

必须做到：

- 当前 Active 端口不能因为二级导航切换被 destroy。
- 平台内二级导航、浮动导航、宽度调整、布局重排不得触发 `visible:false`，只能保持 visible 并更新 bounds。
- `visible: false` 只能表示当前不显示，不能等价于释放实例。
- detached 的 BrowserView 不能被 watchdog 直接当作异常销毁。
- 池淘汰只能淘汰非当前实例。
- destroy 必须有明确 reason 记录，便于确认是否误释放。
- 10-15 个端口的登录态必须保留，不得因热池限制清缓存或清 cookie。

明确不做：

- 不实现启动时自动预热 8 个端口。
- 不把 8G 默认改成只保活 1 个。
- 不为了省内存裁剪 AI、翻译、客户档案、注入、列表装饰等现有功能。
- 不清理用户已登录端口的 partition 数据。
- 不把 WhatsApp/Telegram 重登录当成正常验收结果。

## 建议配置

第一阶段按用户要求固定目标：

```text
defaultKeepaliveLimit = 8
activeInstanceProtected = true
evictionPolicy = LRU excluding active instance
preloadOnStartup = false
destroyOnSecondaryNavSwitch = false
platformInternalNavKeepsVisible = true
```

可选内部调试开关：

```text
KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT=8
KT4_WORKSPACE_BROWSER_TRACE_LIFECYCLE=1
```

说明：

- 默认值应满足 8G 保活 8 个目标。
- 环境变量只用于研发和回滚诊断，不作为普通用户需要配置的产品入口。
- 内存保护第一阶段只记录和提示，不自动把 8 裁剪为 1；如后续要自动降级，需单独评审。

## 生命周期规则

### 显示当前端口

当 renderer 发出 `visible: true + instanceId + bounds`：

1. 如果 handle 已存在且 webContents 未销毁，直接 attach。
2. 更新 bounds。
3. 更新 `lastActivatedAt`。
4. 必要时做 runtime 注入校验。
5. 不重新 `loadURL`，除非当前 URL 为空、about:blank 或 sourceUrl 真的变化。

### 平台内二级导航或布局变化

当仍处于平台页且 `selectedInstance` 存在时：

1. 二级导航展开、收起、悬浮、钉住、宽度调整只允许改变 BrowserView bounds。
2. bounds 有效时继续发送 `visible: true + instanceId + bounds`。
3. bounds 短暂为 0 或宿主尚未完成布局时，不立即发送 `visible:false`。
4. 允许延迟等待下一次 ResizeObserver / requestAnimationFrame 后重新计算 bounds。
5. 不 detach、不 destroy、不清理 handle、不触发 hard resync。

### 真正离开平台页

当 renderer 发出 `visible: false`：

1. 仅在切到首页、设置、用户中心等非平台页面，或无认证/无实例时才允许发生。
2. 允许 detach 当前 BrowserView。
3. 不允许 destroy。
4. 不清理 handle。
5. 不清理 runtime controller，除非该 handle 后续被 LRU 淘汰。
6. 不触发 load watchdog 的硬重建。

### 池淘汰

创建或激活第 9 个不同端口时：

1. 计算当前存活 handle 数。
2. 排除当前目标实例。
3. 按 `lastActivatedAt` 从旧到新选择淘汰对象。
4. 调用 destroy 时记录 reason：`pool_limit_eviction`。
5. 不允许淘汰 active instance。

### 异常恢复

只有这些 reason 允许 destroy：

- `pool_limit_eviction`
- `user_refresh_instance`
- `user_release_instance`
- `user_archive_instance`
- `platform_instance_update_requires_rebuild`
- `webcontents_crashed`
- `hard_load_failure`
- `auth_disposed`
- `app_shutdown`

禁止 reason：

- `secondary_nav_switch`
- `visible_false`
- `bounds_zero_transient`
- `detached_once`

## 诊断与日志

新增或补齐日志时，应覆盖：

- create BrowserView
- attach BrowserView
- detach BrowserView
- destroy BrowserView
- eviction candidate list
- pool size before / after
- visible false reason
- bounds invalid reason
- watchdog resync / hard destroy reason

日志字段至少包含：

```text
instanceId
platform
reason
poolSize
keepaliveLimit
attached
actualUrl
lastActivatedAt
activeWorkspaceBrowserInstanceId
requestId
bounds
durationMs
availableMemoryMb
```

## 迭代计划

### P0 方案冻结

输出：

- 本文档
- 明确 8G 目标保活 8 个最近端口
- 明确保活 8 不等于预加载 8

验收：

- 用户确认需求语义和边界

### P1 生命周期诊断

目标：

- 先让每一次 detach / destroy 可追踪。

工作项：

- 给 `detachWorkspaceBrowserView()` 增加 reason 入参或包装调用点。
- 给 `destroyWorkspaceBrowserView()` 增加 reason 入参。
- 给池淘汰、刷新、释放、归档、watchdog、auth dispose 分别传明确 reason。
- 在 Windows 调试日志里能看出是否二级导航触发 destroy。

验收：

- 切二级导航时不应出现 destroy reason。
- 如果出现，必须能定位调用链。

### P2 visible / detach 语义收口

目标：

- 让二级导航和布局切换不再引起冷启动。

工作项：

- 平台内二级导航变化保持 `visible:true`，只更新 bounds。
- `visible:false` 只用于真正离开平台页或无认证/无实例。
- bounds 短暂为 0 时不触发 hard destroy。
- watchdog 对 detached 状态先 resync / attach，不直接 destroy。
- 当前 active instance 不因短暂不可见而被清理。

验收：

- 平台内二级导航切换不出现 `visible_false`。
- 平台页和非平台页来回切换，不出现 WhatsApp/Telegram 重新初始化。
- 二级导航切换不出现 destroy reason。

### P3 保活池上限改为 8

目标：

- 最近 8 个已激活端口保持 hot。

工作项：

- 将默认 keepalive limit 调整为 8。
- 保留内部环境变量覆盖能力，便于 A/B 验证。
- 确保 LRU 淘汰排除 active instance。
- 不允许只交付本阶段而跳过 P1/P2。

验收：

- 连续打开 8 个端口后，8 个 handle 均存在。
- 打开第 9 个端口才淘汰最旧非当前端口。
- 第 9 个端口淘汰时必须记录 `pool_limit_eviction`。

### P4 Windows 8G 场景验证

目标：

- 验证客户目标场景。

验证脚本：

1. Windows 8G。
2. 只运行客户端。
3. 登录或保留 10-15 个端口。
4. 依次打开 8 个端口。
5. 在最近 8 个端口之间循环切换 5 轮。
6. 切二级导航、首页、设置、回平台页。
7. 观察是否白屏、重载、重新登录、destroy。

验收：

- 最近 8 个端口热切换不重新登录。
- 最近 8 个端口热切换不重新 loadURL。
- 二级导航切换不触发 destroy。
- 第 9 个不同端口激活时只淘汰最旧非当前端口。
- 最近 8 个端口热切换期间 `destroyWorkspaceBrowserView` 计数为 0。
- 最近 8 个端口热切换期间 `loadURL` 计数为 0，除非 URL 为空、about:blank 或 sourceUrl 变化。
- 单次热切换目标小于 1 秒，重负载场景允许小于 2 秒。
- 验证记录必须包含总内存、可用内存、BrowserView handle 数、attached handle、destroy reason 列表。

### P5 打包与回归

目标：

- 生成 Windows MSI，并保留测试记录。

验收：

- MSI 能安装运行。
- 默认 API 域名仍随包可用。
- 平台注入、AI 翻译、客户档案入口不因本次修改回退。

## 风险与处理

风险：

- 8 个重 WhatsApp 实例可能占用较高内存。

处理：

- 第一阶段按用户要求保活 8，不自动裁剪。
- 通过日志和任务管理器记录真实内存。
- 如实测出现系统级换页，再单独评审“用户可见的性能模式/内存保护”，不得在本轮偷改需求。

风险：

- detach 后页面脚本定时器仍运行，后台实例可能继续消耗 CPU。

处理：

- 第一阶段不改变平台脚本能力。
- 可观察后台 CPU，如异常再单独定义后台节流策略。

风险：

- watchdog 当前可能把 detached 当异常恢复。

处理：

- P1/P2 必须先解决 reason 和 resync 语义，不允许只改 limit。

## 锁定条件

方案已满足以下锁定条件；后续不得未经授权改变目标或裁剪需求：

- 已确认 8G 默认目标是最近 8 个端口热保活。
- 已确认保活 8 不等于启动预加载 8。
- 已确认第一阶段不自动降级为保活 1。
- 已确认平台内二级导航不应触发 `visible:false`。
- 已确认实现顺序必须先 P1/P2，再 P3。
- 已确认热切换验收包含 destroy/loadURL 计数和耗时指标。

## 锁定检查清单

- [x] 用户确认 8G 默认目标保活 8 个最近端口
- [x] 用户确认不启动预加载 8 个
- [x] 用户确认第一阶段不做自动降级到 1
- [x] 用户确认第 9 个端口按 LRU 淘汰非当前端口
- [x] 用户确认二级导航切换不得 destroy 当前实例
- [x] 用户确认实现前先补生命周期日志
- [x] 用户确认平台内二级导航不得触发 `visible:false`
- [x] 用户确认必须先完成 P1/P2 后再改保活池上限
- [x] 用户确认热切换验收必须记录 destroy/loadURL 计数和耗时
