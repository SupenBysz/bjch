# 桌面客户端性能与模块化治理长程开发任务 / 无人值守执行 v1

## 状态

- 创建时间：2026-05-25
- 文档类型：长程开发任务 / 无人值守执行
- 当前状态：P1 已完成，P2/P3 部分完成（入口治理完成；代理与重粉面板已按需加载；图片资源已压缩；BrowserView 默认保活上限已收敛；剩余项待继续）
- 需求方案：`docs/desktop-client-performance-modularization-optimization-requirements-v1.md`
- 迭代计划：`docs/desktop-client-performance-modularization-optimization-iteration-plan-v1.md`
- 客户端仓库：`local-mac:/Volumes/CodeSpace/BJGROUP/bjch`

## 执行总原则

1. 只使用 `local-mac:/Volumes/CodeSpace/BJGROUP/bjch` 作为客户端源码。
2. 先低风险改造，再进入 BrowserView、artifact、注入脚本等高风险阶段。
3. 每阶段必须记录状态、验证命令、验证结果和剩余风险。
4. 不重写稳定业务逻辑，不改变 IPC、preload、持久化 key 和插件契约。
5. 出现行为回归时按阶段回退，不跨阶段混合回滚。

## 状态总览

| 阶段 | 状态 | 当前结论 | 断点入口 |
| --- | --- | --- | --- |
| P0 锁定与基线 | 已完成 | 需求、计划、执行文档已创建，客户端路径和提交已记录。 | `## P0` |
| P1 入口治理 | 已完成 | 已实施 modal router 动态 import、主 App 懒加载和样式入口框架；apps 类型检查与构建通过。 | `## P1` |
| P2 Renderer feature 拆分 | 部分完成 | 代理管理和重粉检测面板已按需加载；平台图标、登录背景、首页背景与 hero 图已压缩；其他 feature 拆分待继续。 | `## P2` |
| P3 BrowserView 池治理 | 部分完成 | 默认保活上限已从 8 调整为 3，仍保留环境变量覆盖；TTL、关键任务保护和隐藏视图节流待继续。 | `## P3` |
| P4 artifact 与注入脚本治理 | 未开始 | 必须先完成平台 runtime 回归方案。 | `## P4` |
| P5 生产验证与收口 | 未开始 | 等实现阶段完成后执行。 | `## P5` |

## 断点恢复流程

1. 检查本文档状态总览。
2. 执行客户端 `git status --short`，确认未混入无关改动。
3. 从第一个未完成阶段继续。
4. 每完成一个阶段，追加验证归档。

## P0：锁定与基线

目标：固定文档和实现前状态。

执行项：

1. 记录客户端 `git status --short`。
2. 记录当前提交。
3. 记录大文件现状和入口加载问题。
4. 固化需求、迭代计划和无人值守任务文档。

门禁：

- 未记录客户端真实路径不得进入实现。
- 未记录状态不得进入 P1。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-25 | `ssh local-mac 'cd /Volumes/CodeSpace/BJGROUP/bjch && git status --short && git rev-parse --short HEAD'` | 已记录 | 启动时已有新增需求文档；当前提交 `ad7278a`。 |
| 2026-05-25 | 大文件与入口风险复核 | 已记录 | `App.tsx`、`styles.css`、`desktop-main/index.ts`、`local-plugin-artifacts.ts` 为后续治理重点；`main.tsx` 静态引入多个独立窗口。 |

## P1：入口治理

目标：降低主窗口初始加载非首屏窗口模块的概率，并建立样式拆分入口。

执行项：

1. 新增 `apps/desktop-renderer/src/app/modalRouter.tsx`。
2. 将 URL modal 判断迁移到 modal router。
3. 独立窗口应用改为动态 import。
4. 新增 `apps/desktop-renderer/src/styles/index.css`，由入口统一导入。
5. 主窗口 `App` 保持静态引入。

门禁：

- `npm run type-check -w @kt4/desktop-renderer` 通过。
- `npm run build -w @kt4/desktop-renderer` 通过。
- 构建产物存在独立懒加载 chunk。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-25 | 新增 `apps/desktop-renderer/src/app/modalRouter.tsx` | 完成 | modal 路由从 `main.tsx` 迁出，独立窗口使用 `React.lazy` 动态加载。 |
| 2026-05-25 | 主窗口 `App` 入口按需加载 | 完成 | `modalRouter` 不再静态引入 `App`，独立弹窗不再被迫加载完整主工作台代码。 |
| 2026-05-25 | 新增 `apps/desktop-renderer/src/styles/index.css` | 完成 | 作为后续样式拆分统一入口，首期仍导入原 `styles.css`，避免视觉回归。 |
| 2026-05-25 | `npm run type-check -w @kt4/desktop-renderer` | 通过 | TypeScript 检查通过。 |
| 2026-05-25 | `npm run build -w @kt4/desktop-renderer` | 通过 | Vite 构建成功，入口 JS 约 225KB，主工作台 `App` 独立 chunk 约 594KB，并产出多个独立窗口懒加载 chunk。 |
| 2026-05-25 | `npm run type-check:apps` | 通过 | desktop-main、desktop-preload、desktop-renderer 类型检查均通过。 |
| 2026-05-25 | `npm run build:apps` | 通过 | desktop-main、desktop-preload、desktop-renderer 构建均通过。 |
| 2026-05-25 | 构建告警复核 | 已修复 | `ProxySettingsWindowApp`、`DuplicateFanDetectionWindowApp` 已从 `App.tsx` 静态 import 改为按需加载，相关 Vite 动态导入告警消失。 |

## P2：Renderer feature 拆分

目标：将 `App.tsx` 的低风险 feature 迁出。

执行项：

1. 拆分登录页资源、文案和 UI。
2. 拆分配额状态条。
3. 拆分平台图标和身份头像。
4. 拆分团队工作区。
5. 拆分网络日志工具函数。

门禁：

- `App.tsx` 行数下降。
- 主流程行为保持一致。
- 核心回归通过。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-25 | `App.tsx` 代理管理面板按需加载 | 完成 | `ProxyManagementPanel` 改为 `React.lazy`，仅进入代理管理工具时加载。 |
| 2026-05-25 | `App.tsx` 重粉检测面板按需加载 | 完成 | `DuplicateFanDetectionPanel` 改为 `React.lazy`，仅进入重粉检测工具时加载。 |
| 2026-05-25 | 图片资源压缩 | 完成 | 平台图标统一按实际显示尺寸压缩；登录背景重新压缩；首页背景由错误 `.png` 后缀修正为 `.jpg` 并压缩；首页 hero 图压缩。 |
| 2026-05-25 | 图片产物体积复核 | 完成 | `whatsapp` 约 917KB -> 56KB；首页背景约 757KB -> 264KB；登录暗色背景约 625KB -> 258KB；登录亮色背景约 591KB -> 191KB；首页 hero 约 470KB -> 66KB。 |
| 2026-05-25 | `npm run type-check -w @kt4/desktop-renderer` | 通过 | TypeScript 检查通过。 |
| 2026-05-25 | `npm run build -w @kt4/desktop-renderer` | 通过 | 产出 `ProxySettingsWindowApp`、`DuplicateFanDetectionWindowApp` 独立 chunk；主入口 JS 进一步降至约 225KB，主工作台 `App` 独立 chunk 约 594KB。 |
| 2026-05-25 | `npm run type-check:apps && npm run build:apps` | 通过 | apps 级别检查和构建通过。 |

## P3：BrowserView 池治理

目标：控制隐藏工作区内存。

执行项：

1. 增加 BrowserView 池诊断。
2. 默认保活上限改为 3。
3. 增加 15 分钟 TTL。
4. 增加关键任务保护。

门禁：

- 当前活跃 BrowserView 不被回收。
- 回收后恢复可用。
- 保活和 TTL 可配置回滚。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-25 | 修改 `DEFAULT_WORKSPACE_BROWSER_KEEPALIVE_LIMIT` 为 3 | 完成 | 与锁定需求一致，仍可通过 `KT4_WORKSPACE_BROWSER_KEEPALIVE_LIMIT` 环境变量覆盖。 |
| 2026-05-25 | `npm run type-check -w @kt4/desktop-main` | 通过 | TypeScript 检查通过。 |
| 2026-05-25 | `npm run build -w @kt4/desktop-main` | 通过 | desktop-main 构建通过。 |
| 2026-05-25 | `npm run type-check:apps && npm run build:apps` | 通过 | apps 级别检查通过；TTL、关键任务保护、隐藏视图节流仍待后续阶段。 |

## P4：artifact 与注入脚本治理

目标：降低主进程常驻 artifact 和重复注入风险。

执行项：

1. 拆分本地 artifact 模块。
2. artifact 按平台按需加载。
3. 注入脚本增加 cleanup。
4. 增加 timer/observer 诊断。

门禁：

- 平台 runtime 注入正常。
- 快捷话术和客户画像正常。
- 不出现重复 observer/timer 叠加。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |

## P5：收口

目标：完成生产验证和文档更新。

执行项：

1. 记录优化前后对比。
2. 验证 macOS 正式包。
3. 验证 Windows MSI。
4. 更新最终状态和剩余风险。

门禁：

- 正式包验证通过或记录阻塞原因。
- 所有剩余风险可追踪。

验证归档：

| 时间 | 命令/动作 | 结果 | 备注 |
| --- | --- | --- | --- |
