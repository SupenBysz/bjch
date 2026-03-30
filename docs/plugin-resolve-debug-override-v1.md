# Plugin Resolve And Debug Override V1

## 目标

冻结 `kt3-desktop` 新版插件体系中：
- 正式版本解析
- 本地缓存
- 生效策略
- 调试覆盖

之间的关系模型。

这份文档解决的是：
- 谁是正式插件真相源
- debug override 如何覆盖正式结果
- 客户端缓存和生效时机如何定义

## 单一真相源

### 正式发布真相源

新版客户端正式插件只认：
- `kt3-plugin-registry`

客户端不认：
- `kt3-plugin-admin` 内部存储
- 旧 `automa + redis`
- 任何旧版 `plugin.json`

### 调试控制真相源

调试 override 只认：
- `kt3-plugin-control-service`

客户端不直接读 admin 的“调试草稿”。

## 部署边界

当前方案不默认新增新的第四个插件业务服务。

### 服务端运行与部署

服务端只保留三类项目：

- `kt3-plugin-admin`
  - 人操作控制面
  - 元数据、版本、灰度、团队/租户绑定、发布入口
- `kt3-plugin-registry`
  - 正式分发真相源
  - resolve / manifest / artifact / integrity
- `kt3-plugin-control-service`
  - 调试控制面
  - debug override / reinject / reload / 日志回传

### 客户端运行

以下能力明确属于 `kt3-desktop` 客户端本地运行，不单独拆服务器：

- plugin host
- module host
- common runtime
- platform adapter
- capability bridge
- artifact 缓存
- integrity 校验
- 运行时注入和事件上报

### 后置基础设施

后续如需要：
- artifact 对象存储
- checksum / signature
- CDN

优先视为基础设施能力，不默认新增单独业务服务。

只有在对象存储/签名/审计逻辑明显膨胀到无法继续留在 `registry` 内部时，才重新评估是否拆服务。

## 正式链与调试链

### 正式链

1. `kt3-desktop` 发起 resolve
2. `kt3-plugin-registry` 返回最终解析插件集合
3. 客户端校验 artifact / checksum / compatibility
4. 客户端按 `activationPolicy` 决定何时生效

### 调试链

1. 调试会话由 `kt3-plugin-control-service` 建立
2. control-service 下发 debug override
3. 客户端将 override 叠加到当前正式 resolve 结果之上
4. override 到期、卸载或调试结束后自动恢复正式结果

## 优先级

客户端最终应用顺序必须固定为：

```text
debug override
> emergency revoke / kill switch
> registry resolved stable result
```

说明：
- `debug override` 只对目标设备/目标平台/目标会话生效
- `revoke / kill switch` 可以中断一个已解析正式版本
- 正式版本永远由 registry 给出

## Transport Tap WhiteList 合并规则

transport tap 的正式定义见：
- [Plugin Transport Tap And Mirror Bus V1](plugin-transport-tap-v1.md)

客户端白名单合并固定为：

```text
debug whitelist override
> official whitelist
> builtin whitelist
```

说明：
- `official whitelist`
  - 来自正式插件 `manifest.transportTap`
- `debug whitelist override`
  - 来自 `kt3-plugin-control-service`
  - 必须带 TTL
  - 只对目标设备/目标平台/目标会话生效

`debug whitelist override` 必须声明：
- `mergeStrategy = merge | replace`
- `rawCaptureEnabled`
- `expiresAt`

约束：
- 没有显式 override 时，客户端只能使用 builtin + official whitelist
- `raw` 采集默认关闭
- debug raw 到期后必须自动回退到正式白名单

## Resolve 协议扩展建议

在现有 [`plugin-registry-api-v1.md`](../../tmp/kt3-refactor-p0/plugin-registry-api-v1.md) 基础上，建议补这几个字段：

```json
{
  "schemaVersion": "1.0",
  "resolvedAt": "2026-03-22T12:00:00Z",
  "expiresAt": "2026-03-22T12:10:00Z",
  "plugins": [
    {
      "pluginId": "telegram-adapter",
      "platform": "telegram",
      "version": "0.1.0",
      "manifest": {},
      "artifacts": [],
      "integrity": {},
      "activationPolicy": "nextSession",
      "priority": 100,
      "responsePatch": {
        "enabled": false,
        "rules": []
      },
      "updateAction": "upgrade"
    }
  ],
  "revokedPlugins": []
}
```

### `activationPolicy`

建议支持：
- `nextSession`
- `reloadRequired`
- `lazy`

说明：
- `nextSession`
  - 新会话生效
- `reloadRequired`
  - 需显式 reload 当前平台会话
- `lazy`
  - 下次平台真正进入时再生效

### `priority`

- 用于客户端本地决策冲突时排序
- 正式解析结果默认固定优先级
- debug override 应始终更高

### `responsePatch`

- 显式声明是否启用 response patch
- 不再沿用旧 `modify` 隐式结构
- 必须支持单独灰度和单独回滚

## Debug Override 协议建议

调试协议不再直接下发“裸 script string 为唯一真相”，而是尽量统一成 manifest-like 结构：

```json
{
  "sessionId": "dbg-1742198400000",
  "target": {
    "deviceId": "dev-001",
    "platform": "telegram",
    "pluginId": "telegram-adapter",
    "workspaceSessionId": "ws-001"
  },
  "override": {
    "scope": "device",
    "priority": 1000,
    "expiresAt": "2026-03-30T12:00:00Z",
    "manifest": {},
    "artifacts": [],
    "activationPolicy": "reloadRequired",
    "transportTapOverride": {
      "mergeStrategy": "merge",
      "rawCaptureEnabled": true,
      "expiresAt": "2026-03-30T12:00:00Z",
      "whitelist": []
    },
    "reason": "telegram adapter debug"
  }
}
```

### Debug override 约束

- 只对目标设备生效
- 必须带 `expiresAt`
- 必须可卸载
- 不写入正式 resolve 缓存
- 不修改 registry 正式解析结果

## 客户端缓存策略

### 正式 resolve 缓存

- 按 `expiresAt` 缓存
- 命中 TTL 内相同上下文时可复用
- 正式 resolve 结果是客户端的基线插件集合

### Artifact 缓存

- 按 `pluginId + version + checksum`
- 正式 artifact 与 debug artifact 分开缓存

### Debug override 缓存

- 独立于正式 resolve 缓存
- 生命周期：
  - 调试会话结束
  - 手动 uninstall
  - `expiresAt` 到期
  自动清理

## 客户端本地决策模型

客户端不解析复杂灰度规则。

客户端只做：

1. 请求 registry resolve
2. 接收最终解析结果
3. 叠加本地有效 debug override
4. 校验 integrity / compatibility
5. 依 `activationPolicy` 决定生效时机

也就是：
- 灰度规则解析在 server side
- 客户端只消费最终决策结果

## 灰度维度

server side 可按这些维度解析：
- desktop version
- plugin API version
- Electron 版本
- OS / 架构
- release channel
- runtime mode
- tenant / team / user
- platform
- device

客户端不直接拿这套规则表。

## v1 明确不做

- 运行中会话静默热替换脚本
- 正式插件和 debug override 共用同一个缓存键
- 客户端自解析 admin 灰度规则
- 旧版 `automa + redis` 客户端直连
- 默认新增第四个插件业务服务

## 与现有代码骨架的关系

当前可参考：
- [`packages/contracts/src/registry-resolve.ts`](../packages/contracts/src/registry-resolve.ts)
- [`packages/contracts/src/debug.ts`](../packages/contracts/src/debug.ts)
- [`tmp/kt3-refactor-p0/plugin-registry-api-v1.md`](../../tmp/kt3-refactor-p0/plugin-registry-api-v1.md)
- [`kt3-plugin-control-service/docs/plugin-debug-protocol.md`](../../kt3-plugin-control-service/docs/plugin-debug-protocol.md)

这份文档的作用是：
- 冻结三者关系
- 避免正式 resolve、debug override、本地缓存三套逻辑各走各的
