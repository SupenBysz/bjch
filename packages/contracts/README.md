# @kt4/contracts

## 项目概述

`@kt4/contracts` 是 `kt4-desktop-client` 及其相关服务共享的协议类型包，用于冻结客户端、registry、调试控制面和私有化链路之间的结构边界。

## 核心职责

- 承载插件 manifest 协议
- 承载 registry resolve 协议
- 承载 conversation event 协议
- 承载 translation / send gate / debug 基础协议

## 当前开发状态

- 当前阶段：`P2-02 skeleton`
- 已落地：
  - TypeScript package skeleton
  - 第一批 v1 协议接口
- 未落地：
  - 版本化发布策略
  - 更细的 capability / permission 枚举
  - 与服务端自动生成契约同步
