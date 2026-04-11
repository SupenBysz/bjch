# Plugin Manifest V1

## 目标

定义 `kt3-desktop` 新版专用插件体系的 `manifest` 协议。

这份文档是 `post-P8` 阶段的正式设计草案，适用于：
- `kt3-desktop`
- `kt3-plugin-registry`
- `kt3-plugin-admin`
- `kt3-plugin-control-service`

这份文档不承担：
- 旧 `kt-desktop` 插件兼容
- 旧 `plugin.json` 巨型脚本模型迁移
- 旧 `PublicKT` / `sendToHost` 兼容层定义

旧版脚本只作为平台行为参考，不作为运行时兼容目标。

## 硬边界

1. 新版客户端只消费 `kt3-plugin-registry` 的正式解析结果。
2. 新版插件不兼容旧 `plugin.json`。
3. 新版插件不得直接依赖旧宿主 `sendToHost/sendToHostSync`。
4. `manifest` 只描述插件包和运行时能力，不描述 admin 内部存储结构。
5. 是否允许 `responsePatch` 必须显式声明，默认禁用。

## v1 范围

v1 先支持两类插件：

- `platform-adapter`
  - 平台专属适配器
  - 负责登录态识别、消息观察、发送动作适配、身份信息提取
- `common-runtime`
  - 跨平台公共运行时
  - 负责公共事件桥、统一 UI 宿主基座、通用工具层

当前不做：
- 旧版背景页插件兼容
- 任意平台脚本动态拼装
- 多 entry runtime 组合注入

## 包结构

建议的 artifact 目录结构：

```text
plugin-bundle/
  manifest.json
  runtime.js
  styles.css
  assets/
    ...
```

约束：
- `manifest.json` 是唯一入口元数据
- `runtime.js` 是唯一运行时入口
- `styles.css` 可选
- 资源文件通过 `assets/` 目录显式列出

## Manifest 结构

```json
{
  "schemaVersion": "1.0",
  "pluginId": "telegram-adapter",
  "displayName": "Telegram Adapter",
  "kind": "platform-adapter",
  "platform": "telegram",
  "version": "0.1.0",
  "releaseChannel": "stable",
  "runtimeModes": ["official"],
  "entry": {
    "runtime": "runtime.js",
    "styles": "styles.css"
  },
  "hostCompatibility": {
    "desktop": ">=0.1.0 <0.2.0",
    "pluginApi": "1.x",
    "electron": ">=38 <39",
    "os": ["macos", "windows"]
  },
  "inject": {
    "when": "dom-ready",
    "match": {
      "origins": ["https://web.telegram.org"],
      "paths": ["/*"]
    },
    "dependsOn": ["common-runtime-core"]
  },
  "capabilities": [
    "session.getActive",
    "session.updateState",
    "identity.upsert",
    "conversation.emit",
    "outgoing.prepare",
    "sendGate.evaluate",
    "translation.request",
    "debug.log"
  ],
  "permissions": {
    "domAccess": "full",
    "network": ["platform-origin"],
    "storage": ["plugin-cache"],
    "debug": ["runtime-log", "runtime-state"],
    "responsePatch": false
  },
  "transportTap": {
    "enabled": true,
    "whitelist": []
  },
  "signalSubscriptions": [
    { "signal": "auth.signal", "enabled": true },
    { "signal": "identity.signal", "enabled": true }
  ],
  "activationPolicy": "nextSession",
  "checksums": {
    "runtime": "sha256-runtime",
    "styles": "sha256-styles"
  }
}
```

## 字段定义

### `schemaVersion`

- 当前固定为 `1.0`
- 作为 registry / client 兼容判断基线

### `pluginId`

- 全局唯一
- 约定格式：
  - `telegram-adapter`
  - `whatsapp-adapter`
  - `common-runtime-core`

### `displayName`

- 人类可读名称
- 仅用于控制面和诊断面

### `kind`

v1 允许值：
- `platform-adapter`
- `common-runtime`

### `platform`

- `platform-adapter` 必填且为具体平台
- `common-runtime` 固定为 `common`

### `version`

- 语义化版本
- 正式版与 debug override 都必须有明确版本号

### `releaseChannel`

建议支持：
- `stable`
- `beta`
- `alpha`
- `debug`

### `runtimeModes`

当前只允许：
- `official`
- `private`

### `entry`

- `runtime` 必填
- `styles` 可选
- 不允许多 runtime 入口

### `hostCompatibility`

必须声明：
- `desktop`
- `pluginApi`
- `electron`
- `os`

这是 registry resolve 的硬过滤条件，不是展示字段。

### `inject`

#### `when`

v1 只允许：
- `dom-ready`

后续如需要 `document-start` 或 `idle`，在 `v1.1+` 再扩。

#### `match`

v1 只允许：
- `origins`
- `paths`

不直接复用旧版 `isReg + url` 模型。

#### `dependsOn`

- 声明依赖的 `common-runtime`
- 用于让 registry resolve 返回完整有序插件集合

### `transportTap`

- 可选
- 声明该插件需要的正式 transport tap 白名单
- 只描述正式运行时所需的观测范围
- 不承担 debug override 的临时白名单

transport tap 的正式定义见：
- [Plugin Transport Tap And Mirror Bus V1](plugin-transport-tap-v1.md)

### `signalSubscriptions`

- 可选
- 声明该插件需要订阅哪些镜像总线 signal
- 例如：
  - `auth.signal`
  - `identity.signal`
  - `conversation.signal`
  - `message.signal`

约束：
- `signalSubscriptions` 不等价于自动开启 transport tap
- 实际采集范围仍由 whitelist 决定

### `capabilities`

- 只声明插件请求使用的宿主能力
- 不再暴露“随意发 IPC”

能力清单的正式定义见：
- [plugin-capability-api-v1.md](plugin-capability-api-v1.md)

### `permissions`

与 `capabilities` 区别：

- `capabilities`
  - 逻辑能力
  - 例如 `translation.request`
- `permissions`
  - 宿主安全边界
  - 例如 `responsePatch`, `network`, `storage`

#### `responsePatch`

- 默认 `false`
- `true` 时必须单独审计、单独灰度
- 不允许隐式打开

### `activationPolicy`

v1 建议支持：
- `nextSession`
- `reloadRequired`
- `lazy`

约束：
- 不允许默认 `immediate`
- 运行中会话不能被静默强切到新脚本

### `checksums`

- 只描述 manifest 内部引用文件的校验值
- 包级完整性和签名以 registry resolve 响应为准

## v1 明确不做

- 不兼容旧 `meta.json + script.js` 直接执行
- 不兼容旧 `plugin.modify` 原始结构
- 不暴露旧 `sendToHost/sendToHostSync`
- 不允许插件直接访问业务数据库、旧接口、旧服务

## Manifest 设计约束

1. 运行时行为必须可审计
2. 版本选择必须可灰度
3. 能力边界必须显式声明
4. 新版客户端只认新版 manifest
5. 旧版脚本行为只用于 adapter 重写参考

## 与现有代码骨架的关系

当前仓内已有：
- [`packages/contracts/src/plugin-manifest.ts`](../packages/contracts/src/plugin-manifest.ts)

该文件当前只是最小骨架。

本草案的作用是：
- 冻结后续 contract 扩写方向
- 避免继续按旧 `plugin.json` 路线扩展
