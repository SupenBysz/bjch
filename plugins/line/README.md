# line plugin pilot

## 项目概述

这是 `kt3-desktop` 的 LINE 第三平台试点目录，用来冻结 LINE 在新插件体系里的最小 contract、manifest 结构和宿主接缝。

## 当前阶段

- 当前阶段：`P8 completed`
- 已落地：
  - LINE 试点 contract 文档
  - manifest 示例
  - 宿主/插件接缝说明
  - LINE host seam + first pipeline/translation/private-sync closure
- 未落地：
  - 基于新插件脚本方案的 runtime 注入实现
  - DOM 适配逻辑
  - 真正的消息采集与发送

当前结论：
- LINE 不进入 `P8` 的真实 runtime 注入实现
- 继续保留 `descriptor + host seam + first closure`
- 等待新的插件脚本方案冻结后，再定义 post-`P8` 的实现顺序

## 试点目标

LINE 一期只验证这些边界：
- 插件 manifest 能被 registry 表达
- 宿主能识别 LINE 平台 contract
- 插件后续能复用 Telegram / WhatsApp 已有的 conversation pipeline / translation / private sync seam
- 不在这一步直接引入旧 `LineKT-Alpha` 的整段脚本

## 不做

- 不在这一阶段实现完整平台适配
- 不在这一阶段接 DOM 采集
- 不在这一阶段落真实 runtime injection
- 不在这一阶段迁全部旧 LINE 逻辑

参考：
- [contract.md](contract.md)
- [manifest.example.json](manifest.example.json)
