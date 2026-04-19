# telegram plugin pilot

## 项目概述

这是 `kt4-desktop` 的 Telegram 试点插件占位目录，用来冻结 Telegram 在新插件体系里的最小 contract、manifest 结构和宿主接缝。

## 当前阶段

- 当前阶段：`P8-02 actual runtime injection landed`
- 已落地：
  - Telegram 试点 contract 文档
  - manifest 示例
  - 宿主/插件接缝说明
  - Telegram minimal runtime injection descriptor
  - Telegram host seam + first pipeline/translation/private-sync closure
  - Telegram native runtime bridge + hidden fixture injection
- 未落地：
  - 真实 Telegram 页面 DOM 适配
  - 真实账号环境下的消息采集与发送

## 试点目标

Telegram 一期只验证这些边界：
- 插件 manifest 能被 registry 表达
- 宿主能识别 Telegram 平台 contract
- 插件能向 conversation pipeline 发标准事件
- 插件能调用 translation / send gate / private sync 相关宿主能力
- 插件的实际运行时注入通过新 bridge/fixture 验证，不迁移旧脚本

## 不做

- 不在这一阶段实现完整平台适配
- 不在这一阶段迁全部旧 Telegram 逻辑
- 不在这一阶段解决所有 UI 工具能力

参考：
- [contract.md](contract.md)
- [manifest.example.json](manifest.example.json)
- [runtime-injection.md](runtime-injection.md)
