# 客户端一级导航宽度统一修复迭代计划 V1

## 文档状态

- 创建日期：2026-05-16
- 文档类型：迭代计划
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:<desktop-client-worktree>`
- 当前状态：已锁定
- 锁定日期：2026-05-16
- 最近更新：2026-05-16
- 锁定需求：`docs/desktop-primary-nav-width-unification-requirements-v1.md`（已锁定）
- 长程任务：`docs/desktop-primary-nav-width-unification-unattended-task-v1.md`（已完成）

## 执行状态入口

当前阶段：长程任务已完成实现与验证，等待用户体验确认或安排提交。

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 已明确统一宽度变量、修复范围、非目标和 CDP 验收标准。 |
| 迭代计划 | 已锁定 | 已通过一致性、可接力性、无破坏性、范围和质量门槛复审。 |
| 长程任务 | 已完成 | `docs/desktop-primary-nav-width-unification-unattended-task-v1.md` 已记录执行状态和验证归档。 |
| 客户端实现 | 已完成 | 已完成 P0-P4，改动限定在 `App.tsx` 与 `styles.css`。 |
| 验证归档 | 已完成 | 已记录类型检查、构建和 CDP 截图/断言。 |

下一步入口：

1. 等待用户体验确认或安排提交。
2. 未经用户授权，不执行打包、发布或推送。
3. 若需扩大范围到其它导航体验问题，必须另起需求和迭代计划。

状态更新规则：进入实现后，每完成一个阶段，必须在长程任务文档记录阶段状态、改动文件、验证命令、验证结果、遗留风险和下一阶段入口。

## 1. 迭代目标

1. 修复首页与其它一级菜单左侧导航宽度不一致问题。
2. 将一级导航宽度统一收口到 `--workspace-primary-nav-width: 192px`。
3. 让首页、WhatsApp、Telegram、重粉检测、话术设置、团队管理、代理管理、偏好设置切换时不再发生左侧导航宽度跳变。
4. 确保内容区起点、顶部背景圆角和内容背景圆角都与左侧导航右边界对齐。
5. 不破坏顶部通栏、底部状态栏、WhatsApp 手机号搜索框、平台端口列表、首页标签页和左下角工具入口。

## 2. 范围约束

### 2.1 必须覆盖

1. 首页场景 `data-home-scene='true'` 下的一级导航宽度。
2. 内页场景 `data-inner-scene='true'` 下的一级导航宽度。
3. `.workspace-content-main` 第一列宽度。
4. `.workspace-primary-nav` 宽度和最小宽度。
5. 首页与内页 `workspace-top-shell::before` 的 left 起点。
6. 首页与内页 `workspace-shell-frame::before` 的 left 起点。
7. WhatsApp 顶部手机号搜索框与统一导航宽度的偏移关系。
8. 左下角工具入口在统一宽度后的文字显示。
9. CDP 截图和布局断言验证。

### 2.2 禁止超纲

1. 不重做首页视觉设计。
2. 不调整一级菜单顺序。
3. 不改平台端口创建、打开、登录状态和会话逻辑。
4. 不改翻译、风控、客服、重粉业务逻辑。
5. 不改主题色或品牌配置。
6. 不改变窗口尺寸、状态栏高度和顶部工具按钮业务行为。
7. 不把其它无关 `192px` 尺寸强行替换成变量。

## 3. 候选改动落点

实现前必须重新确认真实文件，不得只按本文档记忆修改。

### 3.1 样式

- `apps/desktop-renderer/src/styles.css`
  - `.workspace-primary-nav`
  - `.workspace-content-main`
  - `.workspace-shell-frame[data-home-scene='true']`
  - `.workspace-shell-frame[data-inner-scene='true']`
  - `.workspace-top-shell::before`
  - `.workspace-shell-frame::before`
  - `.workspace-whatsapp-direct-chat`

### 3.2 渲染逻辑

- `apps/desktop-renderer/src/App.tsx`
  - 如果存在运行时 inline grid template columns 或导航宽度状态，需要同步改为读取统一宽度常量或保持与 CSS 变量一致。
  - 不允许改动业务状态机，只允许修复布局宽度来源。

### 3.3 验证脚本/临时 CDP

- 临时 CDP 脚本可放在 `/tmp`，不得提交。
- 验证结果需记录到长程任务文档。

## 4. 阶段计划

### P0：真实链路审计与基线冻结

目标：确认真实代码现状和当前布局数据，避免凭记忆修样式。

任务：

1. 记录 `local-dev:<desktop-client-worktree>` 分支、HEAD、`git status --short`。
2. 用 `rg "148px|164px|165px|192px"` 排查所有相关硬编码。
3. 区分导航宽度语义和其它无关尺寸，例如按钮宽、弹窗 meta 宽、表格列宽等。
4. 定位 `.workspace-content-main` inline `grid-template-columns` 的来源。
5. 定位首页和内页 `data-home-scene` / `data-inner-scene` 切换条件。
6. 用 CDP 记录首页、WhatsApp、Telegram 的 `primaryNav`、`centerShell`、`workspace-content-main` 尺寸基线。

强制门禁：

1. 未确认 inline grid 来源前不得只改 CSS。
2. 未区分无关尺寸前不得批量替换硬编码。
3. 未保存基线 CDP 数据前不得进入实现。

验证记录：基线截图、布局 JSON、硬编码分类清单。

### P1：统一变量与布局源头收口

目标：建立唯一一级导航宽度来源。

任务：

1. 在合适作用域定义 `--workspace-primary-nav-width: 192px`。
2. `.workspace-primary-nav` 宽度和最小宽度引用该变量。
3. `.workspace-content-main` 首页和内页第一列引用该变量。
4. 首页强制 `148px` 覆盖改为变量或删除。
5. 内页现有 `192px` 硬编码改为变量。
6. 顶部和内容背景伪元素 `left` 改为变量。

强制门禁：

1. `192px` 不得继续散落在导航宽度语义选择器里。
2. `148px/164px/165px` 不得继续作为导航宽度语义存在。
3. 不得修改无关尺寸。

验证记录：diff 摘要、硬编码复查结果。

### P2：关联偏移元素校准

目标：修复依赖左侧导航宽度的附属元素位置。

任务：

1. 校准 WhatsApp 顶部手机号搜索框 left / width 规则。
2. 检查顶部工具区和窗口控制按钮是否受导航宽度变量影响。
3. 检查首页标签栏、平台工作区、右侧概览区域是否出现横向挤压。
4. 检查左下角工具菜单文字和 icon 对齐。

强制门禁：

1. 不允许为了视觉对齐新增页面级 magic margin。
2. 不允许只对首页打补丁而内页仍使用另一套宽度。
3. 不允许引入水平滚动条。

验证记录：首页、WhatsApp、Telegram 和偏好设置截图。

### P3：运行态 CDP 验证

目标：用运行态数据证明布局闭环。

任务：

1. 编译并重启客户端。
2. 用 CDP 依次切换首页、WhatsApp、Telegram、重粉检测、话术设置、团队管理、代理管理、偏好设置。
3. 采集每个场景的 `primaryNav.right` 和 `centerShell.left`。
4. 检查切换过程中左侧导航宽度是否稳定。
5. 截图归档首页和 WhatsApp 两个代表场景。

强制门禁：

1. 任一一级菜单不满足 `primaryNav.right === centerShell.left` 不得通过。
2. 发现宽度跳变不得用视觉描述替代数据修复。
3. 截图必须来自 CDP，不得只看代码判断。

验证记录：CDP JSON、截图路径、断言结果。

### P4：质量门槛

目标：确认改动不破坏构建与现有体验。

任务：

1. 运行 renderer 类型检查。
2. 运行桌面壳构建。
3. 运行 `git diff --check`。
4. 检查 `git diff` 不包含环境域名、密钥、账号、临时脚本和截图。

建议命令：

```bash
npm run type-check -w @kt4/desktop-renderer
npm run build:desktop-shell
git diff --check
```

强制门禁：

1. 类型检查失败不得继续。
2. 构建失败不得交付体验。
3. diff 检查失败不得提交。
4. 临时 CDP 脚本和截图不得提交。

## 5. 验收标准

1. 首页：`primaryNav.right === centerShell.left`。
2. WhatsApp：`primaryNav.right === centerShell.left`。
3. Telegram：`primaryNav.right === centerShell.left`。
4. 偏好设置、代理管理、团队管理、话术设置、重粉检测切换后左侧导航宽度保持一致。
5. 首页切到 WhatsApp，再切回首页，左侧导航宽度不变化，内容区不重叠。
6. 顶部背景圆角起点与左侧导航右边界一致。
7. 左下角工具菜单文字不裁切、不异常换行。
8. WhatsApp 顶部手机号搜索框位置正常。
9. 底部状态栏不被挤压或错位。
10. 无新增水平滚动条。

## 6. 风险与回滚

### 风险

1. 首页使用特化视觉，统一宽度后可能暴露卡片区域横向空间变化。
2. WhatsApp 顶部搜索框可能依赖旧 `192px` 写死偏移。
3. inline grid template columns 若来自 JS 状态，单改 CSS 可能不完整。

### 回滚

1. 本迭代只应涉及布局样式和必要的宽度来源调整。
2. 若出现不可接受的视觉回归，可回滚本次 CSS/布局改动，不影响业务数据和用户 session。
3. 回滚前需保留 CDP 截图和断言数据，方便重新定位。
