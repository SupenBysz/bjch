# 桌面客户端性能与模块化治理迭代计划 v1

## 状态

- 创建时间：2026-05-25
- 文档类型：迭代计划
- 当前状态：已锁定
- 锁定时间：2026-05-25
- 需求方案：`docs/desktop-client-performance-modularization-optimization-requirements-v1.md`
- 长程任务：`docs/desktop-client-performance-modularization-optimization-unattended-task-v1.md`
- 客户端仓库：`local-mac:/Volumes/CodeSpace/BJGROUP/bjch`

## 执行状态入口

### 当前阶段

P1 已完成，P2/P3 部分完成：需求已锁定，文档闭环、独立窗口懒加载、主 App 懒加载、样式入口拆分框架和 apps 构建验证已完成；代理管理、重粉检测面板已按需加载；平台图标、登录背景、首页背景与 hero 图已压缩；BrowserView 默认保活上限已收敛为 3。P2 其他 feature 拆分、P3 TTL/关键任务保护、P4 artifact 外置和注入脚本 lifecycle 仍需继续分阶段推进。

### 状态记录

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 已明确首期 BrowserView 保活上限 3、TTL 15 分钟、正式包验收口径。 |
| 迭代计划 | 已锁定 | 本文档作为实施顺序依据。 |
| 长程无人值守任务 | 已创建 | 记录阶段门禁、验证命令和断点恢复方式。 |
| 实现开发 | 进行中 | P1 已完成，P2 已完成两个高价值面板按需加载和图片资源压缩，P3 默认保活上限已完成；继续推进 P2/P3/P4 剩余项。 |

## 目标

1. 降低主窗口初始加载模块集合，减少非首屏窗口对首屏包的影响。
2. 建立后续拆分 `App.tsx`、`styles.css`、`index.ts`、`local-plugin-artifacts.ts` 的目录规范。
3. 建立性能基线和诊断口径，避免只做结构搬迁却无法证明性能收益。
4. 为 BrowserView 池治理和 artifact 按需加载预留可回滚路径。

## 约束

- 不改变用户可见主流程。
- 不改变 IPC channel、preload bridge、持久化 key 和插件契约。
- 不重写稳定业务逻辑。
- 不把文件拆分本身当成性能收益。
- 高风险策略必须带配置或阶段性回滚路径。

## 阶段计划

### P0：锁定与基线

任务：

1. 固化需求、迭代计划、无人值守任务文档。
2. 记录客户端仓库状态、当前提交和构建脚本。
3. 记录当前大文件和性能风险点。

门禁：

- 未记录仓库状态不得进入实现。
- 未确认客户端真实路径不得使用本地过期仓库。

### P1：低风险入口治理

任务：

1. 新增 `app/modalRouter.tsx`，将独立窗口选择逻辑从 `main.tsx` 迁出。
2. 独立窗口应用改为动态 import。
3. 新增 `styles/index.css`，作为后续样式拆分入口。
4. 保持主窗口 `App` 静态入口稳定，避免首轮引入主流程懒加载风险。

门禁：

- 主窗口可构建。
- 所有 modal kind 均有路由映射。
- 动态 import 失败有兜底显示。

### P2：Renderer feature 拆分

任务：

1. 拆登录、工作台框架、配额、平台、团队、诊断等低风险 feature。
2. 继续保持顶层状态兼容，先 props 下发，后续再下沉 hooks。
3. 拆分 `styles.css` 为 feature 样式文件。

门禁：

- `App.tsx` 行数下降且行为不变。
- 登录、端口、快捷话术、客户画像、团队链路通过回归。

### P3：BrowserView 池治理

任务：

1. 增加 BrowserView 池诊断。
2. 默认保活上限调整为 3。
3. 增加 15 分钟 TTL 回收和关键任务保护。
4. 隐藏视图节流先灰度，保留回滚配置。

门禁：

- 当前活跃平台不被误回收。
- 回收后恢复路径可用。
- 多平台内存增长较基线可解释。

### P4：artifact 与注入脚本治理

任务：

1. 拆分 `local-plugin-artifacts.ts` 为平台 artifact 模块。
2. 未打开平台时不加载平台专属 artifact。
3. 注入脚本增加 cleanup、防重复注入、timer/observer 诊断。

门禁：

- WhatsApp、Telegram runtime 注入正常。
- 快捷话术、客户画像、未读数、身份识别正常。
- 长时间运行无明显重复 observer/timer 叠加。

### P5：生产验证与收口

任务：

1. macOS 和 Windows 正式包验证。
2. 对比 P0 基线和优化后数据。
3. 更新开发规范和发布说明。

门禁：

- 正式包可安装、启动、登录和使用核心功能。
- 未达性能目标时必须记录原因和下一轮治理项。
