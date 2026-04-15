# @kt4/communication

## 项目概述

`@kt4/communication` 是 `kt4-desktop-client` 的统一通讯层骨架，后续承接 registry、auth、bus、private API、debug control 等所有对外通讯客户端。

## 当前状态

- 当前阶段：`P2-03 skeleton`
- 已落地：
  - 通讯请求基础类型
  - 客户端 gateway 边界
  - `registry / plugin-control / private-service` typed client skeleton
- 未落地：
  - 真实 HTTP/WS 实现
  - 重试、鉴权、代理路由
