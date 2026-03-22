# whatsapp plugin pilot

## 项目概述

这是 `kt3-desktop` 的 WhatsApp 试点插件占位目录，用来冻结 WhatsApp 在新插件体系里的最小 contract、manifest 结构、宿主接缝和 runtime injection 最小切片。

## 当前阶段

- 当前阶段：`P8-01 implementation order frozen`
- 已落地：
  - WhatsApp 试点 contract 文档
  - manifest 示例
  - 宿主/插件接缝说明
  - WhatsApp minimal runtime injection descriptor
  - WhatsApp host seam + first pipeline/translation/private-sync closure
- 未落地：
  - runtime 注入实现
  - DOM 适配逻辑
  - 真正的消息采集与发送

## 试点目标

WhatsApp 一期只验证这些边界：
- 插件 manifest 能被 registry 表达
- 宿主能识别 WhatsApp 平台 contract
- 插件能向 conversation pipeline 发标准事件
- 插件能调用 translation / send gate / private sync 相关宿主能力

## 不做

- 不在这一阶段实现完整平台适配
- 不在这一阶段迁全部旧 WhatsApp 逻辑
- 不在这一阶段解决所有 UI 工具能力

参考：
- [contract.md](contract.md)
- [manifest.example.json](manifest.example.json)
- [runtime-injection.md](runtime-injection.md)
