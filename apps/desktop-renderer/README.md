# @kt4/desktop-renderer

## 项目概述

`@kt4/desktop-renderer` 是 `kt4-desktop-client` 的 React 壳最小脚手架，用于承接新的 renderer shell，而不是从旧 Vue 页面直接迁移。

## 当前状态

- 当前阶段：`post-P8 renderer workbench shell v1`
- 已落地：
  - Vite + React 入口
  - 普通业务用户登录壳
  - 登录后聊天作业台第一版
  - 登录后工作台外层壳已改成 Mantine 默认组件布局
  - 顶部通栏已接入拖拽区语义
    - 主窗口当前统一使用自绘窗口按钮
  - 已具备 Top 通栏、左侧纯图标一级导航、条件二级区、中间原生平台区占位、右侧上下文区、Bottom 状态栏
    - 首页态不显示二级区
    - 平台/设置/团队态显示二级区
  - 原生平台主区占位 + 右侧助手栏
  - runtime summary 已压缩进聊天作业台状态区
  - 已显示登录后额度快照：
    - 消费模式
    - 主额度标签
    - 主额度值
- 未落地：
  - 真实平台登录后作业工作台
  - session / plugin / module UI
