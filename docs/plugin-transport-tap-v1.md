# Plugin Transport Tap And Mirror Bus V1

## 目标

定义 `kt4-desktop` 新版插件体系中：
- 传输层探针
- 异步镜像总线
- 白名单下发与调试覆盖

之间的正式边界。

这份文档解决的是：
- 哪些传输通道允许被观测
- 如何白名单化控制采集范围
- 正式白名单与调试白名单如何合并
- 业务层和调试层如何订阅同一条镜像总线

## 核心原则

1. `transport tap` 默认只读，不改请求、不改响应。
2. 业务层和调试层都只能订阅镜像总线，不直接耦合探针实现。
3. 默认不允许全量 raw body 采集。
4. 调试原始采集必须有 TTL，且只对目标设备/目标会话生效。
5. DOM probe 只负责底层信号无法稳定提供的能力，例如当前会话和输入区可用性。

## v1 观测通道

v1 先只支持：

- `fetch`
- `xhr`
- `ws`

当前不做：

- `Service Worker`
- `Worker` 内部通信
- 任意页面脚本对 transport tap 的直接覆写

## 白名单三层模型

### 1. Builtin whitelist

客户端内置最小白名单，用于：
- 没有远程配置时的最小可用观测
- 最核心、最安全的基础信号

### 2. Official whitelist

来自正式插件 `manifest.transportTap`，由：
- `kt4-plugin-registry`
随正式版本一起解析并下发

### 3. Debug whitelist override

来自：
- `kt4-plugin-control-service`

要求：
- 必须带 TTL
- 只对目标设备/目标平台/目标会话生效
- 到期自动失效

## 合并优先级

固定为：

```text
debug whitelist override
> official whitelist
> builtin whitelist
```

调试覆盖的 `mergeStrategy`：
- `merge`
  - 在正式白名单上叠加
- `replace`
  - 完全替换正式白名单

## 规则结构

每条白名单规则至少包含：

- `channel`
  - `fetch | xhr | ws`
- `directions`
  - `request | response | open | frame-in | frame-out | close | error`
- `match`
  - `urlPattern`
  - `method`
  - `contentTypePattern`
  - `framePattern`
- `capture`
  - `headers`
  - `bodyMode`
  - `maxBytes`
- `emitAs`
  - 将底层事件解释成镜像总线 signal

## `bodyMode`

允许值：

- `none`
  - 不采 body，只采元信息
- `summary`
  - 只采摘要
- `raw`
  - 采原始 body

### 约束

1. 默认只允许 `summary`
2. `raw` 只能通过显式白名单开启
3. `raw` 采集必须有 `maxBytes`
4. 调试 raw 采集必须有 `expiresAt`

## 镜像总线事件

### 底层 transport 事件

- `transport.request`
- `transport.response`
- `transport.ws.open`
- `transport.ws.frame.in`
- `transport.ws.frame.out`
- `transport.error`

### 高层 signal 事件

- `auth.signal`
- `identity.signal`
- `conversation.signal`
- `message.signal`

原则：
- transport 事件是事实
- signal 事件是解释

插件或调试模块可以只订阅 signal，也可以订阅 transport 事件做深入分析。

## 订阅模型

`manifest.signalSubscriptions` 只声明：
- 该插件需要哪些镜像总线 signal

它不自动开启 transport tap。

是否真的采集，取决于：
- builtin whitelist
- official whitelist
- debug whitelist override

## 业务分层建议

### 传输层优先

优先从 transport/state 层获取：
- 登录态
- 账号身份
- 会话摘要
- 未读/消息主链

### DOM 层兜底

DOM 层只负责：
- 当前选中会话
- 输入区可用性
- 页面动作执行

## v1 明确不做

- 默认全量镜像所有请求和响应
- 默认保存原始 payload
- 客户端本地解析复杂灰度规则
- 让业务逻辑直接写进 transport tap
- 让 debug 逻辑直接耦合到平台 adapter
