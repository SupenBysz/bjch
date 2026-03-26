# Consumption Mode Runtime

## 背景

`kt3-desktop` 需要承接客户端的消费模式运行时，但现有服务端还未按 `kt3` 体系重构。

当前约束：

- 不改现有数据库表
- 最多新建服务
- 旧服务端现有逻辑继续可用

客户端运行时必须围绕一条原则：

- 同一客户/同一客户端在同一时刻只启用一种消费模式

## 正式模式定义

以现有服务端真实字段为准：

- `consumeMode = 1`
  - 按天
- `consumeMode = 2`
  - 按字符
- `consumeMode = 3`
  - 按端口

这里的“端口”不是网络端口，而是：

- 可登录社交账号数配额

## 模式语义

### 1. 按天

语义：

- 不限社交平台
- 不限翻译字符数
- 不限已登录社交账号数量
- 只受有效天数约束

客户端主要展示：

- `剩余天数`

客户端主要拦截：

- 已过期时禁止进入正常作业态

### 2. 按字符

语义：

- 主要受翻译字符数约束
- 社交账号数量不是主限制项

客户端主要展示：

- `剩余字符数`

客户端主要拦截：

- 翻译前额度检查
- 翻译失败或额度不足时的发送策略联动

### 3. 按端口

语义：

- 不限社交平台
- 不限定具体是哪个平台账号
- 只限制可登录的社交账号数量

客户端主要展示：

- `可用账号数`
- 或 `已用/总端口数`

客户端主要拦截：

- 新增社交账号登录
- 启动超过配额的运行会话

## 现有服务端事实来源

当前旧服务端已经有这套基础数据，不需要改表：

- `kt_user.consume_mode`
- `kt_user.quota_char`
- `kt_user.quota_day`
- `kt_user_port`
  - 统计未过期记录数，得到 `portCount`

现有返回字段已经在旧服务端中存在：

- `consumeMode`
- `quotaChar`
- `quotaDay`
- `portCount`

参考：

- [LoginService.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/LoginService.py)
- [UserDB.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/UserDB.py)
- [Mysql.py](/Volumes/AiWorkSpace/KT/okt/kt-bus/core/Mysql.py)

## 旧客户端已存在的行为锚点

旧客户端已经验证过两条核心行为：

### 字符模式

- 本地维护 `quotaChar`
- 翻译后会扣减 `quotaChar`

参考：

- [userStore.ts](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/store/userStore.ts)

### 端口模式

- `getMaxSessionCount` 在端口模式下返回 `portCount`
- 启动会话前会检查当前运行会话数是否超过 `portCount`

参考：

- [userStore.ts](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/store/userStore.ts)
- [sessionStore.ts](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/store/sessionStore.ts)
- [Side.vue](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/view/home/components/Side.vue)

## 重要纠偏

旧客户端里有一处历史注释把模式映射写反了，不能继续沿用。

正确映射以这些文件为准：

- [AccountSet.vue](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/view/setting/components/AccountSet.vue)
- [Manage.vue](/Volumes/AiWorkSpace/KT/okt/kt-desktop/src/view/manage/Manage.vue)
- [client/user/index.vue](/Volumes/AiWorkSpace/KT/okt/kt-admin-web/src/view/client/user/index.vue)

## `kt3-desktop` 客户端职责

`kt3-desktop` 不负责定义消费模式规则，只负责：

- 拉取当前生效模式
- 展示当前模式对应的主余额
- 在本地作业前做前置检查
- 对明显非法动作做先行拦截
- 把最终消费请求交给服务端

### 建议新增运行时

- `entitlement-runtime`

建议放置位置：

- `packages/entitlement`
  - 或命名为 `packages/consumption-mode`

### 运行时最小职责

1. 同步当前额度快照
2. 统一输出当前模式
3. 统一输出当前主余额
4. 在翻译请求前做字符模式检查
5. 在新增社交账号登录前做端口模式检查
6. 在按天模式下做有效期检查

## 客户端展示规则

客户端不要把三种额度都当主信息同时展示。

只显示当前生效模式的主余额：

- 按天：`剩余天数`
- 按字符：`剩余字符数`
- 按端口：`剩余可登录账号数`

辅助信息可以在详情面板里查看，但不是主状态。

## 客户端拦截矩阵

| 动作 | 按天 | 按字符 | 按端口 |
| --- | --- | --- | --- |
| 翻译请求 | 允许 | 检查字符余额 | 允许 |
| 新增社交账号登录 | 允许 | 允许 | 检查剩余端口 |
| 启动已有账号会话 | 允许 | 允许 | 若已超过配额则阻断或回收 |
| 进入作业态 | 检查是否过期 | 允许 | 允许 |

## 推荐的客户端运行链

### 翻译前

```text
translate request
-> entitlement-runtime.checkTranslation
-> allowed
-> translation provider execute
-> consume report
```

### 新增账号登录前

```text
account login request
-> entitlement-runtime.checkAccountSlot
-> allowed
-> create platform runtime
-> occupy account slot
```

### 启动客户端时

```text
desktop boot
-> fetch entitlement snapshot
-> derive current mode
-> expose runtime summary
-> enable/disable guards
```

## 与发送策略的关系

消费模式与发送策略是两层逻辑：

- 消费模式
  - 管翻译额度 / 账号数 / 天数
- 发送策略
  - 管翻译失败是否阻断
  - 管高风险是否阻断

二者可以联动，但不要混成一个模型。

例如：

- 字符模式下，翻译额度不足
  - 先由 entitlement runtime 返回 `not allowed`
  - 再由 send gate 决定：
    - `assist`
    - `warn`
    - `strict`

## 当前不做

- 不重建旧表
- 不把端口模式改造成多维混合计费
- 不在客户端本地维护最终权威扣费
- 不把消费模式和私有化/风控策略混成一个大状态对象

## 下一步

1. 新建薄服务，统一对外输出客户端额度契约
2. 在 `kt3-desktop` 增加 `entitlement-runtime`
3. 把翻译检查和账号数检查接到新 runtime
