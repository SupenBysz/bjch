# 本地持久化与会话归档

## 本地 Registry

实现入口：`apps/desktop-main/src/local-persistence-runtime.ts`

职责：

- 存储桌面 workspace 偏好。
- 存储平台账号实例。
- 维护平台实例稳定 `partitionKey`。
- 维护最后访问 section、platform、instanceId。
- 维护平台端口的展示名、语言、代理、UA、时区、地理位置、头像缓存等元数据。

稳定 partition 规则：

```text
persist:kt4.<userId>.<platform>.<instanceId>
```

这保证同一个平台端口恢复时可以复用平台登录态和浏览器会话。

## 会话归档

实现入口：

- `apps/desktop-main/src/conversation-archive-runtime.ts`
- `apps/desktop-main/src/conversation-archive-schema.ts`
- `apps/desktop-main/src/conversation-archive-write-model.ts`
- `apps/desktop-main/src/conversation-archive-query.ts`

职责：

- 保存标准 conversation events。
- 物化当前消息表。
- 保存翻译记录和最新译文。
- 支持打开会话时 hydrate 历史上下文。
- 支持历史译文复用和 gap-fill。
- 支持附件处理状态和上传队列。
- 支持风险镜像 outbox 和私有化同步状态。

## 归档模型

核心语义：

- event append-only。
- message materialized view。
- translation 以 source hash、target language、mode 等维度复用。
- 删除、编辑、发送态变化通过事件驱动物化。

这样做的原因：

- 平台 DOM 观察可能重复或乱序。
- 发送前、发送后、翻译、风控、镜像不是同一时刻完成。
- append-only 能保留诊断和补偿空间。

## 译文复用

打开会话时：

1. 查询最近消息和历史译文。
2. 先 hydrate 可复用译文。
3. 对仍缺译文的 incoming 消息生成 gap-fill 请求。
4. 避免重复调用翻译 provider。

相关文档：

- [docs/conversation-archive-current-state-and-handoff-v1.md](../conversation-archive-current-state-and-handoff-v1.md)
- [docs/conversation-archive-foundation-v1.md](../conversation-archive-foundation-v1.md)

## 附件处理

当前桌面端维护 conversation asset 本地状态机：

- local capture
- staging
- upload preparation
- object upload placeholder completion
- asset-service registration
- query enrichment
- processing reconcile

服务端更深的 object storage/provider 能力仍属于后续深化方向。

## Outbox

私有化聊天镜像和风险镜像采用 outbox：

- 本地先落库。
- 再异步同步到服务端。
- 支持 retry、confirmation、cursor 和重启恢复。
- 服务不可用时保留本地队列。

这条链路避免因为网络抖动丢失聊天和风控事件。

