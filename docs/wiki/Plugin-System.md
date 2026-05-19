# 插件体系

## 目标

KT4 桌面插件体系用于把平台差异隔离到平台适配器中，同时让业务策略留在宿主和服务端。

插件负责：

- 平台页面事实采集。
- 登录态、身份、会话和消息观察。
- 平台输入框、发送按钮等动作适配。
- 将事件标准化上报给宿主。

插件不负责：

- 决定是否允许发送。
- 直接扣费或改额度。
- 直接调用 KT4 服务端。
- 直接读写本地数据库。
- 任意发 IPC。

## 新旧模型差异

旧客户端：

- `plugin.json`
- 大脚本拼装
- `PublicKT`
- `sendToHost`
- `sendToHostSync`
- 插件里容易混入业务策略

KT4 新模型：

- `manifest.json`
- `runtime.js`
- `styles.css`
- registry resolve
- artifact checksum
- capability API
- transport tap whitelist
- debug override with TTL

## 插件类型

V1 设计支持两类：

- `platform-adapter`
  - Telegram、WhatsApp、LINE 等平台适配器。
  - 负责平台页面和平台动作差异。
- `common-runtime`
  - 跨平台公共运行时。
  - 负责公共 bridge、通用 UI 基座、工具层。

## Manifest

关键字段：

- `schemaVersion`
- `pluginId`
- `kind`
- `platform`
- `version`
- `releaseChannel`
- `runtimeModes`
- `entry`
- `hostCompatibility`
- `inject`
- `capabilities`
- `permissions`
- `transportTap`
- `signalSubscriptions`
- `activationPolicy`
- `checksums`

正式定义见 [docs/plugin-manifest-v1.md](../plugin-manifest-v1.md)。

## Capability

V1 最小能力集合：

```text
session.getActive
session.updateState
identity.upsert
conversation.emit
outgoing.prepare
sendGate.evaluate
translation.request
contacts.query
storage.get
storage.set
storage.remove
debug.log
debug.state
```

核心原则：

- 默认异步。
- 插件只能调用 manifest 声明的 capability。
- capability 是逻辑能力，permission 是运行边界。
- 平台适配器只负责适配，不拥有业务策略。

正式定义见 [docs/plugin-capability-api-v1.md](../plugin-capability-api-v1.md)。

## Resolve 与 Debug Override

正式版本真相源：

- `kt4-plugin-service` / registry resolve API。

调试覆盖真相源：

- `kt4-plugin-control-service`。

客户端顺序：

```text
debug override
> emergency revoke / kill switch
> registry resolved stable result
```

客户端负责：

- 发起 resolve。
- 下载 artifact。
- 校验 checksum。
- 准备 runtime/styles。
- 根据 activation policy 生效。
- 在 override 到期或卸载后回到正式结果。

实现入口：

- `apps/desktop-main/src/plugin-resolution-runtime.ts`
- `packages/communication/src/registry-client.ts`
- `packages/plugin-host/src/plugin-host.ts`

## Page Runtime 与 Host Runtime

`host-runtime`：

- 运行在 main 进程 Node VM 沙箱。
- 适合非 DOM 插件或宿主侧扩展。

`page-runtime`：

- 注入 BrowserView 页面。
- 适合 Telegram / WhatsApp 这类 DOM 和平台 API 适配。
- 通过受控 bridge 调宿主 capability。

## Transport Tap

transport tap 是只读观测层，不属于 capability。

白名单来源优先级：

```text
debug whitelist override
> official whitelist
> builtin whitelist
```

默认不允许全量 raw body；debug raw 必须有 TTL 并限定目标设备、平台或会话。

正式定义见 [docs/plugin-transport-tap-v1.md](../plugin-transport-tap-v1.md)。

