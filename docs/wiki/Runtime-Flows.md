# 运行时关键链路

## 登录与会话恢复

```text
Renderer login UI
  -> preload auth bridge
  -> desktop-main auth runtime
  -> kt4-auth-service
  -> local session persistence
  -> entitlement / team / runtime-control snapshots
  -> renderer authenticated workbench
```

职责划分：

- 服务端负责鉴权、账号互斥、强制下线和运行时控制事实。
- 桌面端负责本地 session 保存、刷新、恢复和 UI 状态同步。
- renderer 不直接处理 token。

## 平台端口与 BrowserView

```text
Create platform instance
  -> local SQLite registry
  -> stable partition key
  -> renderer selects instance
  -> main syncs BrowserView
  -> load platform URL
  -> inject platform runtime
```

关键点：

- 每个平台账号实例有稳定 `persist:` partition。
- partition 由 userId、platform、instanceId 构成。
- BrowserView 由 main 管理，renderer 只上报可见区域和选中状态。
- 工作区有保活、恢复、load watchdog、主题注入和缩放同步。

## 插件解析与注入

```text
Auth ready
  -> plugin-resolution-runtime resolve official plugins
  -> registry returns resolved plugins
  -> main downloads artifacts
  -> checksum verification
  -> effective plugin set
  -> host-runtime or page-runtime execution
```

debug override 叠加在正式 resolve 结果上，带 TTL、目标设备和目标平台或会话限制。

## 出站消息发送

```text
Platform adapter observes user draft/send
  -> outgoing.prepare
  -> desktop-main translation and send gate
  -> entitlement / consumption / private risk evaluation
  -> allowed + sendText
  -> platform adapter triggers native send
  -> sent echo observed
  -> conversation event archived and mirrored
```

关键原则：

- 平台脚本不决定业务策略。
- 翻译、额度、风控和私有化策略由宿主和服务端决定。
- 只有 `allowed=true` 且 `sendText` 有效时，插件才触发平台原生发送。

## 入站消息归档和译文复用

```text
Platform adapter observes message
  -> conversation.emit
  -> conversation archive append
  -> materialized message table
  -> translation resolver
  -> display translation / AI retranslate / context query
```

本地 SQLite 使用 append-only event 模型，同时维护物化消息表和译文表。打开会话时先 hydrate 历史译文，再决定是否发起 gap-fill。

## 私有化镜像和风控

```text
Conversation event
  -> local archive
  -> private runtime mode check
  -> outbox enqueue
  -> kt4-private-service mirror/risk APIs
  -> confirmation query
  -> cursor and retry state update
```

原则：

- 服务不可用时保留本地 outbox，不静默丢数据。
- 私有化地址来自登录/刷新结果中的 `privateRuntime`。
- 不直连裸 IP、不访问 legacy 服务、不绕过 KT4-native 契约。

## 客户画像和快捷话术

画像链路：

```text
Observed conversation
  -> contact profile runtime/cache
  -> kt4-contact-profile-service
  -> panel / list / write path
  -> platform runtime refresh
```

快捷话术链路：

```text
Renderer quick phrase workspace
  -> preload bridge
  -> quick phrase runtime
  -> kt4-quick-phrase-service
  -> insert into managed composer
```

