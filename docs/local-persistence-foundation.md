# Local Persistence Foundation

## 目标

为 `kt4-desktop` 提供本地持久化基础能力，优先解决：

- 用户初始化了哪些平台
- 每个平台有哪些账号实例
- 每个账号实例绑定哪个稳定的 Chromium 会话容器
- 客户端重启后如何恢复这些实例与本地工作区状态

## 用户态与实现态词汇

本地持久化实现层继续使用：

- `instance`
- `instanceId`
- `platform_instance`

但用户界面统一使用：

- `平台端口`

说明：

- `instance` 是本地 registry 与稳定 `partition` 绑定的内部实现概念。
- 端口才是用户可理解的业务对象。
- 后续 UI 文案、按钮、状态名和弹窗标题都应以“平台端口”为准，不直接暴露“实例”词汇。

## 当前边界

当前阶段只做：

1. 本地元数据层
- 平台/账号实例注册表
- `instanceId`
- `displayName`
- `status`
- `sortOrder`
- `partitionKey`
- 时间戳与归档状态

2. 浏览器会话容器层
- 每个账号实例一个稳定 `persist:` partition
- 分区隔离
- 启动恢复与单实例清理所需的宿主边界

3. 启动恢复顺序
- 先恢复 `auth`
- 再恢复本地 registry
- 再恢复工作区偏好

## 当前明确不做

- 导出
- 备份
- 跨机迁移
- 登录态跨机恢复
- 云同步
- Chromium profile 可移植性研究

这些能力后续单独立阶段。

## 数据分层

### 1. 元数据层

归 `desktop-main` 管理。

推荐存储：
- `SQLite`

目标路径：
- `app.getPath('userData')/state/desktop-registry.sqlite`

### 2. 浏览器会话容器层

归 Electron/Chromium 管理。

承载：
- cookies
- localStorage
- IndexedDB
- CacheStorage
- service workers

不自定义存储这些内容，直接使用 Electron persistent partition。

## Partition 规则

冻结规则：

- `persist:kt4.<userId>.<platform>.<instanceId>`

说明：
- `<userId>`、`<platform>`、`<instanceId>` 均做宿主标准化
- 一旦真实平台登录开始使用该规则，后续不应随意改名

## P1 交付

当前已落地：

- 共享 contract：
  - `DesktopLocalPersistenceSnapshotV1`
  - `DesktopPlatformInstanceV1`
  - `DesktopWorkspacePreferenceSnapshotV1`
- `desktop-main` 本地持久化 runtime 骨架
- 固定 `partitionKey` 生成规则
- 启动恢复顺序已接入：
  - `auth restore`
  - `local persistence restore`
  - `entitlement sync`

当前仍未落地：
- `SQLite` registry runtime
- workspace preference 真正落本地数据库
- 实例 CRUD
- 真实实例列表恢复
- BrowserView/WebContents 与稳定 partition 的绑定

## P2 交付

当前已落地：

- `SQLite` registry runtime
- 初始化表：
  - `storage_meta`
  - `workspace_preference`
  - `platform_instance`
- 启动恢复时已读取：
  - 当前用户的 `workspace_preference`
  - 当前用户的 `platform_instance` 列表
- `secondaryNavMode` 已从 renderer `localStorage` 回收到主进程本地 registry
- runtime summary 已可携带 `localPersistence` 快照
- 首页与一级导航已开始读取本地真实实例注册表
- 平台二级导航已开始读取本地真实实例列表
- `workspace_preference` 已开始记录：
  - `last_platform`
  - `last_instance_id`
- 已提供最小平台端口 CRUD：
  - 新增
  - 编辑
  - 归档

当前仍未落地：
- BrowserView/WebContents 与稳定 partition 的绑定

## P3 交付

当前已落地：

- 平台端口选中后，`desktop-main` 会按需激活对应本地实例
- `desktop-main` 会为当前激活的 `telegram / whatsapp` 端口创建隐藏 runtime container
- 隐藏 runtime container 已绑定稳定 `partitionKey`
- 平台端口切换时：
  - 会同步更新 `workspace_preference.last_platform`
  - 会同步更新 `workspace_preference.last_instance_id`
  - 会更新实例 `last_opened_at`
- 平台端口编辑后，如果当前隐藏 runtime container 正在使用该端口，会按最新数据重新绑定
- 平台端口归档或登出时，会关闭对应隐藏 runtime container

当前仍未落地：

- 真正的 BrowserView 容器接入
- 平台真实页面承载与可视化切换
- 单实例会话清理与失效标记 UI

## 表结构

当前建议首批表：

### `platform_instance`

- `instance_id`
- `user_id`
- `platform`
- `display_name`
- `partition_key`
- `status`
- `sort_order`
- `created_at`
- `updated_at`
- `last_opened_at`
- `archived_at`

### `workspace_preference`

- `user_id`
- `secondary_nav_mode`
- `last_platform`
- `last_instance_id`
- `updated_at`

### `storage_meta`

- `schema_version`
- `created_at`
- `updated_at`

## 下一步

1. 把稳定 `partitionKey` 从隐藏 runtime container 继续推进到真正 BrowserView
2. 补单实例会话清理与失效标记
3. 固定启动恢复时的端口选中恢复策略
