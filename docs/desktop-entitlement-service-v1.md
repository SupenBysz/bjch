# Desktop Entitlement Service V1

## 目标

在不改现有数据库表的前提下，为 `kt3-desktop` 提供一层稳定的消费模式/额度聚合服务。

这层服务的目标不是替代旧服务端全部逻辑，而是：

- 归一化现有额度数据
- 统一给新客户端提供稳定协议
- 让 `kt3-desktop` 不直接耦合旧 `kt-bus` 的返回结构和历史实现细节

## 核心约束

- 不改现有数据库表
- 不要求迁移历史数据
- 最多新建服务
- 旧 `kt-bus` / 旧登录链路继续可用

## 推荐命名

推荐新建服务：

- `kt3-entitlement-service`

备选：

- `kt3-desktop-access-service`

优先推荐 `kt3-entitlement-service`，因为它表达的是：

- 消费模式
- 额度
- 可用性
- 作业权限

而不是网络访问或插件访问。

## 服务定位

这不是管理后台，也不是新鉴权中心。

它是一个薄聚合服务，职责只包括：

1. 从现有服务端/现有表读取额度信息
2. 统一计算客户端关心的运行时快照
3. 对关键动作给出允许/拒绝判断
4. 提供面向 `kt3-desktop` 的稳定 API

## 明确不做

- 不改 `kt_user` 表
- 不改 `kt_user_port` 表
- 不替代现有登录服务
- 不承担翻译真正扣费实现的全部重构
- 不承担管理后台充值逻辑

## 现有数据基础

当前旧系统已有这些字段和逻辑：

- `kt_user.consume_mode`
- `kt_user.quota_char`
- `kt_user.quota_day`
- `kt_user_port`
  - 用有效记录数统计 `portCount`

现有服务端还能返回：

- `consumeMode`
- `quotaChar`
- `quotaDay`
- `portCount`
- `isLock`

参考：

- [LoginService.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/LoginService.py)
- [UserDB.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/UserDB.py)
- [Mysql.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/Mysql.py)

## 服务职责边界

### 输入

来自旧系统的：

- 用户基础资料
- 消费模式
- 字符配额
- 天数配额
- 端口记录
- 锁定状态

### 输出

给 `kt3-desktop` 的：

- 当前消费模式
- 当前主余额
- 当前可登录账号数量
- 当前是否允许翻译
- 当前是否允许新增账号登录
- 当前是否允许进入作业态

## 推荐 API

### 1. 获取额度快照

`GET /api/desktop/v1/entitlement`

返回示例：

```json
{
  "consumeMode": 2,
  "quotaChar": "180234",
  "quotaDay": 0,
  "portCount": 3,
  "usedAccountCount": 1,
  "remainingAccountCount": 2,
  "isLocked": false,
  "effectiveUntil": null,
  "primaryDisplay": {
    "type": "quota_char",
    "value": "180234",
    "label": "剩余字符数"
  }
}
```

### 2. 翻译前检查

`POST /api/desktop/v1/check-translation`

请求：

```json
{
  "charCount": 128,
  "provider": "google-local"
}
```

返回：

```json
{
  "allowed": true,
  "reason": "",
  "remainingQuota": "180234"
}
```

### 3. 账号数前置检查

`POST /api/desktop/v1/check-account-slot`

请求：

```json
{
  "accountCountDelta": 1
}
```

返回：

```json
{
  "allowed": false,
  "reason": "port_quota_exceeded",
  "remainingAccountCount": 0
}
```

## 可延后接口

这些可以在 V1 之后补：

- `POST /api/desktop/v1/consume-translation`
- `POST /api/desktop/v1/occupy-account-slot`
- `POST /api/desktop/v1/release-account-slot`

V1 先做“快照 + 检查”，避免一次性超纲到完整扣减/占位重构。

## 计算规则建议

### 模式 1：按天

- 主要依据 `quota_day`
- 若仍在有效期内：
  - 翻译允许
  - 新增账号登录允许
  - 账号数量不受限

### 模式 2：按字符

- 主要依据 `quota_char`
- `check-translation` 判断是否允许
- 账号数量不作为主限制
- 若 `quota_char <= 0`，沿用现有旧服务端锁定逻辑

### 模式 3：按端口

- 主要依据 `portCount`
- `usedAccountCount` 来自当前已登录/已占用账号数
- `remainingAccountCount = max(portCount - usedAccountCount, 0)`
- 新增账号登录前必须检查

## `usedAccountCount` 的建议来源

V1 推荐先走客户端上报或现有运行态聚合，不新增表。

候选来源：

1. `kt3-desktop` runtime 上报当前已占用账号数
2. 现有会话/登录记录中的活跃账号数
3. 旧客户端兼容阶段先使用“当前运行账号数”近似值

这里先接受“运行态近似值”，不要为了绝对精确去改旧表。

## 为什么建议新建服务而不是直接复用旧登录返回

直接复用旧登录返回的问题：

- 结构是历史兼容结构，不是 `kt3-desktop` 目标契约
- `portCount` 和实际剩余账号数不是一回事
- 旧逻辑分散在登录、用户详情、管理查询里
- 后面接新的消费检查点会继续耦合旧实现

新建薄服务的好处：

- 新客户端只认新契约
- 旧服务端表和逻辑不动
- 后面如果旧服务重构，客户端协议不必跟着变

## 推荐落地顺序

1. 先冻结本文档里的服务边界和 API
2. 再新建 `kt3-entitlement-service`
3. 第一版只做：
   - entitlement snapshot
   - translation check
   - account slot check
4. `kt3-desktop` 接 `entitlement-runtime`
5. 后面再补占位/扣减/释放

## 与 `kt3-desktop` 的关系

客户端：

- [consumption-mode-runtime.md](consumption-mode-runtime.md)

服务端：

- 本文档

两边边界：

- `kt3-desktop` 负责前置体验和本地拦截
- `kt3-entitlement-service` 负责统一权威判断
- 现有旧表保持不变
