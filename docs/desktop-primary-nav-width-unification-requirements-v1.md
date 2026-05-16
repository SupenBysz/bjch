# 客户端一级导航宽度统一修复需求方案 V1

## 文档状态

- 创建日期：2026-05-16
- 文档类型：需求方案
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:<desktop-client-worktree>`
- 当前状态：已锁定
- 锁定日期：2026-05-16
- 最近更新：2026-05-16

## 背景

CDP 已确认客户端首页与其它一级菜单存在左侧导航宽度不一致问题。首页场景中左侧导航、内容区起点和背景圆角起点使用了多套宽度值，导致首页与 WhatsApp、Telegram 等一级菜单切换时出现视觉跳动、内容区与导航重叠、背景圆角错位等显示问题。

当前已确认的宽度混用：

- 首页内容区起点：`148px`
- 首页背景圆角起点：`164px`
- 首页左侧导航实际宽度：`165px`
- WhatsApp 左侧导航和内容区起点：`192px`

## 目标

统一客户端一级菜单左侧导航宽度，确保首页、WhatsApp、Telegram、重粉检测、话术设置、团队管理、代理管理、偏好设置等一级入口在布局宽度上保持一致。

## 锁定方案

统一一级导航宽度为：

```css
--workspace-primary-nav-width: 192px;
```

选择 `192px` 的原因：

1. 当前 WhatsApp/内页已经按 `192px` 稳定对齐。
2. 平台子项、底部工具菜单和顶部 WhatsApp 手机号搜索框更适配该宽度。
3. 统一到 `192px` 可避免继续保留 `148px/164px/165px` 造成的覆盖冲突。

## 必须覆盖

1. `.workspace-primary-nav` 宽度和最小宽度统一引用 `--workspace-primary-nav-width`。
2. `.workspace-content-main` 首页和内页第一列统一引用 `--workspace-primary-nav-width`。
3. 移除或替换首页强制覆盖：`grid-template-columns: 148px minmax(0, 1fr) !important`。
4. 首页背景伪元素和顶部背景伪元素的 `left` 统一引用 `--workspace-primary-nav-width`。
5. 内页背景伪元素和顶部背景伪元素的 `left` 统一引用 `--workspace-primary-nav-width`。
6. WhatsApp 顶部手机号搜索框等依赖左侧偏移的元素跟随统一导航宽度校准。
7. 与一级导航宽度语义相关的 `148px`、`164px`、`165px`、`192px` 必须逐项排查；`192px` 只能作为统一变量默认值出现。

## 非目标

1. 不重做首页视觉设计。
2. 不调整一级菜单顺序。
3. 不改平台端口逻辑。
4. 不改主题色。
5. 不改状态栏业务逻辑。
6. 不处理与左侧导航宽度无关的问题。

## 验收标准

必须通过 CDP 验证：

1. 首页：`primaryNav.right === centerShell.left`。
2. WhatsApp：`primaryNav.right === centerShell.left`。
3. Telegram：`primaryNav.right === centerShell.left`。
4. 偏好设置、代理管理、团队管理、话术设置、重粉检测切换后左侧导航宽度保持一致。
5. 首页切到 WhatsApp，再切回首页，左侧导航宽度不变化，内容区不重叠。
6. 顶部背景圆角起点与左侧导航右边界一致。
7. 左下角工具菜单文字不裁切、不异常换行。
8. WhatsApp 顶部手机号搜索框位置正常。
9. 底部状态栏不被挤压或错位。

## 风险控制

1. 只收口布局宽度变量和相关引用，不做视觉重构。
2. 若统一宽度后暴露首页卡片间距或顶部元素偏移问题，只做跟随变量的最小修正。
3. 实现前必须用 `rg "148px|164px|165px|192px"` 排查真实源码，区分导航宽度语义和其它无关尺寸，避免误伤。

