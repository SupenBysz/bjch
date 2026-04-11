# Plugin Capability API V1

## 目标

定义 `kt3-desktop` 新版插件运行时允许使用的宿主能力边界。

这份文档解决的是：
- 插件如何与宿主交互
- 插件可以调用哪些能力
- 哪些能力必须禁止

这份文档不解决：
- 平台具体 DOM 适配实现
- registry 分发协议
- admin 后台存储结构

## 核心原则

1. 插件只能调用显式声明的 capability。
2. 所有 capability 默认异步，不提供同步阻塞宿主调用。
3. 插件不得直接发任意 IPC。
4. 插件不得直接访问数据库、旧服务、旧接口。
5. 平台适配器只负责页面事实采集与动作适配，不负责业务策略。
6. transport tap 与 mirror bus 是 capability 之外的独立观测层。

## v1 最小能力集合

v1 先冻结最小集合，避免再次长出新版 `PublicKT`。

### Session

- `session.getActive`
  - 读取当前活动会话最小上下文
- `session.updateState`
  - 回传登录态、活跃会话、最小状态快照

### Identity

- `identity.upsert`
  - 回传平台身份信息
  - 例如：
    - avatarUrl
    - displayName
    - uid

### Conversation

- `conversation.emit`
  - 上报标准化事件：
    - `message.incoming`
    - `message.outgoing.draft`
    - `message.outgoing.sent`
    - `message.deleted` 后置

### Outgoing

- `outgoing.prepare`
  - 请求宿主准备出站消息
  - 宿主负责翻译、门禁判定和返回实际允许发送的文本
  - 插件只能在返回 `allowed: true` 且 `sendText` 非空后触发平台原生发送

### Send Gate

- `sendGate.evaluate`
  - 对已准备好的出站消息执行策略判定
  - 不承担翻译和发送文本改写事务

### Translation

- `translation.request`
  - 请求宿主翻译能力
  - 插件不直接对接 provider

### Contacts

- `contacts.query`
  - 只读联系人查询
  - 用于平台侧最小上下文补全

### Storage

- `storage.get`
- `storage.set`
- `storage.remove`

仅允许访问插件命名空间缓存。

### Debug

- `debug.log`
- `debug.state`

用于远程调试和本地诊断，不承担业务写入。

## Transport Tap 与 Capability 的边界

transport tap 不属于 capability。

原因：
- capability 代表插件可以主动调用的宿主能力
- transport tap 代表宿主允许该插件订阅的观测面

所以：
- `manifest.capabilities`
  - 声明插件可以调什么
- `manifest.transportTap`
  - 声明插件正式运行需要观察什么
- `manifest.signalSubscriptions`
  - 声明插件想订阅哪些镜像总线 signal

正式定义见：
- [Plugin Transport Tap And Mirror Bus V1](plugin-transport-tap-v1.md)

## v1 Capability 名称建议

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

## Host API 结构建议

```ts
interface PluginHostApiV1 {
  session: {
    getActive(): Promise<ActiveSessionSnapshot>;
    updateState(input: SessionStateUpdate): Promise<void>;
  };
  identity: {
    upsert(input: IdentitySnapshot): Promise<void>;
  };
  conversation: {
    emit(event: ConversationEventV1): Promise<void>;
  };
  outgoing: {
    prepare(input: RuntimeOutgoingPrepareRequestV1): Promise<RuntimeOutgoingPrepareResultV1>;
  };
  sendGate: {
    evaluate(event: ConversationEventV1): Promise<SendGateDecisionV1>;
  };
  translation: {
    request(input: TranslationRequestV1): Promise<TranslationResultV1>;
  };
  contacts: {
    query(input: ContactsQuery): Promise<ContactsQueryResult>;
  };
  storage: {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
  };
  debug: {
    log(level: DebugLevel, message: string, extra?: Record<string, unknown>): Promise<void>;
    state(input: PluginRuntimeStateSnapshot): Promise<void>;
  };
}
```

## 明确禁止的能力

以下能力在 v1 明确禁止：

- 任意 `sendToHost`
- 任意 `sendToHostSync`
- 直接 SQL 读写
- 任意 `fetch` 外网
- 直接调用 `kt3-auth-service`
- 直接调用 `kt3-private-service`
- 直接调用 admin/control/registry 内部接口
- 直接发系统通知
- 直接改代理策略
- 直接决定发送是否放行

这些都必须通过宿主模块或受控 capability 完成。

## Capability 与 Permission 的关系

### `capabilities`

决定“插件可以调用什么逻辑能力”。

### `permissions`

决定“宿主允许插件触达哪些运行时边界”。

例如：
- `translation.request`
  - capability
- `network: ["platform-origin"]`
  - permission

插件只有在同时满足：
- manifest 声明 capability
- 宿主允许该 permission

时，能力才真正可用。

## v1 事件模型约束

插件不直接写业务系统，只上报标准事件。

宿主负责：
- checkpoint
- dedupe
- translation
- mirror
- risk
- notification

这条边界必须维持，不允许平台脚本把策略逻辑重新长回去。

## Capability 最小化原则

任何新 capability 进入 v1 之前，都必须回答：

1. 它是否真的是平台适配必需？
2. 它是否能被现有 capability 组合替代？
3. 它是否会把业务策略重新泄露给插件？
4. 它是否会让 debug override 和正式版本行为难以审计？

如果任一答案有风险，就不进入 v1。

## 与现有代码骨架的关系

当前仓内已有：
- [`packages/contracts/src/plugin-runtime.ts`](../packages/contracts/src/plugin-runtime.ts)

该文件当前是最小占位。

本草案的作用是：
- 冻结新版 capability 的边界
- 防止继续沿用旧 `sendToHost` 模型扩写
