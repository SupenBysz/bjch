# Contact Profile Gateway Plan V1

## 目标

冻结 `kt3-desktop` 第一阶段接入 `kt3-contact-profile-service` 时的三层结构：

- `desktop-main`
- `desktop-preload`
- `desktop-renderer`

这份文档只定义：

- typed gateway 位置
- 请求流向
- 缓存职责
- renderer 消费面

不定义：

- 最终 UI 形态
- 平台页注入位置
- 旧版页面布局复刻

UI 评审门禁见：

- [Contact Profile UI Review Gate V1](contact-profile-ui-review-gate-v1.md)

## 硬边界

1. renderer 不直接发 HTTP
- renderer 只能调用 preload bridge

2. preload 不做业务缓存
- preload 只做最薄桥接

3. main 是唯一服务调用入口
- `kt3-contact-profile-service` 的 token、device、tenant 上下文都由 main 管理

4. 第一阶段不做平台页注入 UI
- contact-profile 数据只在桌面端 shell 内消费
- 如果要在平台页内部展现，必须先和用户确认方案

## 分层方案

### 1. `packages/communication`

新增 typed client：

- `ContactProfileClient`

职责：

- 拼接 `kt3-contact-profile-service` base URL
- 注入：
  - `X-KT3-Token`
  - `X-KTC-Device-Id`
- 提供这 6 类方法：
  - `getAccount(accountId)`
  - `listContacts(args)`
  - `getContactProfile(accountId, contactId)`
  - `updateContactProfile(accountId, contactId, payload)`
  - `getFieldSchemas(version?)`
  - `getSyncStatus(accountId)`

说明：

- 返回类型直接用 `kt3-contact-profile-service` 已冻结的客户端契约
- 不能把 legacy hash、legacy path、旧 friend 语义漏进来

### 2. `apps/desktop-main`

新增 contact-profile runtime gateway。

推荐文件：

- `apps/desktop-main/src/contact-profile-runtime.ts`

职责：

- 持有 `ContactProfileClient`
- 读取当前登录态中的：
  - access token
  - device id
  - tenant context
- 做最小内存缓存
- 做 IPC handler 装配

建议缓存：

- `account snapshot`
  - key: `accountId`
- `field schema`
  - key: `tenantId + version`
- `contact detail`
  - key: `accountId + contactId`
- `contact list page`
  - key: `accountId + keyword + page + pageSize`
- `sync status`
  - key: `accountId`

注意：

- main 内缓存只做会话级缓存
- 不把 contact-profile 主数据写入本地 SQLite 作为第二真相
- 如果后续确实需要离线加速，只能做派生缓存，不改主真相边界

### 3. `apps/desktop-preload`

新增最小 bridge：

- `kt3ContactProfile`

建议暴露：

```ts
getAccount(accountId: string)
listContacts(args: { accountId: string; keyword?: string; page?: number; pageSize?: number })
getContactProfile(args: { accountId: string; contactId: string })
updateContactProfile(args: { accountId: string; contactId: string; payload: UpdateContactProfileRequest })
getFieldSchemas(args?: { version?: string | null })
getSyncStatus(args: { accountId: string })
```

原则：

- preload 只透传
- 不加本地状态机
- 不在 preload 写缓存

### 4. `apps/desktop-renderer`

renderer 只消费 preload bridge，不知道服务地址和 token。

建议新增一层轻量 client facade：

- `src/contactProfileClient.ts`

职责：

- 包一层 renderer 友好的 async 方法
- 后续如果要接 React query / store，也从这里进

renderer 第一阶段只消费三类场景：

1. 右侧资料面板
2. 联系人列表页/弹层
3. 联系人资料编辑弹窗

不在这一阶段消费：

1. 平台页内注入 UI
2. 聊天列表标记
3. 消息区原位资料卡

## 推荐调用顺序

### A. 打开平台主页或端口页

main 后台触发：

1. `getAccount(accountId)`
2. `getSyncStatus(accountId)`

renderer 默认不触发：

- `listContacts`
- `getContactProfile`
- `getFieldSchemas`

除非用户进入资料相关上下文。

### B. 打开客户资料面板

renderer 顺序：

1. `getFieldSchemas()`
2. `getContactProfile(accountId, contactId)`

如果当前视图还需要列表：

3. `listContacts(...)`

### C. 保存联系人资料

renderer 顺序：

1. `updateContactProfile(...)`
2. 用返回体里的：
   - `profile`
   - `compatibility`
   直接更新当前面板
3. 局部更新列表项：
   - `remarkName`
   - `tags`
   - `syncStatus`

不额外立即刷新：

- `getAccount`
- `getSyncStatus`

除非用户当前就在同步状态页。

## renderer 消费对象

第一阶段 renderer 只应显式依赖：

### 账号对象

- `id`
- `platform`
- `instanceId`
- `externalAccountUid`
- `displayName`
- `avatarUrl`
- `authState`

### 联系人列表项

- `id`
- `targetUid`
- `displayName`
- `avatarUrl`
- `remarkName`
- `tags`
- `syncStatus`

### 联系人详情

- `contact`
- `profileCore`
- `profileExtensions`
- `fieldSchemaId`
- `lastLegacySyncAt`

### 保存返回摘要

- `compatibility.syncStatus`
- `compatibility.legacyWritebackState`
- `compatibility.lastLegacySyncAt`

### 字段模板

- `version`
- `fields[]`

### 同步状态

- `lastImportAt`
- `lastWritebackAt`
- `pendingTasks`
- `failedTasks`
- `lastError`

## 错误处理策略

renderer 只处理这几类错误：

- `invalid_request`
- `missing_token`
- `auth_unavailable`
- `forbidden`
- `not_found`
- `contact_profile_unavailable`

处理原则：

- `missing_token / auth_unavailable`
  - 回到登录态或提示会话失效
- `contact_profile_unavailable`
  - 不阻塞平台 Web
  - 只让资料面板降级
- `not_found`
  - 当前联系人视图回空态

## 本地缓存建议

第一阶段推荐：

- main 做会话级内存缓存
- renderer 最多做视图级状态缓存

不建议：

- renderer `localStorage` 持久化 contact-profile 真数据
- 本地 SQLite 再复制一套 contact-profile 主数据

## 第一阶段不做的事

- 不做平台页内 UI 注入
- 不做旧 friend API 直连
- 不做全量联系人本地镜像
- 不做重粉检测接线
- 不做加粉工单接线

## 下一步落地顺序

1. 在 `packages/communication` 新增 `ContactProfileClient`
2. 在 `desktop-main` 新增 `contact-profile-runtime`
3. 在 `desktop-preload` 暴露 `kt3ContactProfile`
4. 在 renderer 增一层 facade
5. 再和用户确认第一阶段具体 UI 放置与交互
