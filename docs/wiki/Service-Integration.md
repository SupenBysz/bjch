# 后端服务集成

## 服务分层

桌面端不直接访问数据库，也不维护服务端事实源。所有服务端交互走 `packages/communication` 中的 typed clients。

## 强依赖服务

- `kt4-auth-service`
  - 登录、刷新、会话、设备和私有化 runtime 返回。
- `kt4-org-service`
  - 组织、团队和成员关系。
- `kt4-resource-service` / entitlement 相关入口
  - 额度、消费模式、可用性快照。
- `kt4-private-service`
  - 私有化聊天镜像、风控评估、confirmation 查询。
- `kt4-runtime-control-service`
  - 强制下线、运行时控制和设备策略。

## 协作服务

- `kt4-gateway-service`
  - 统一业务入口和部分翻译/转发链路。
- `kt4-plugin-service`
  - 插件 resolve、manifest、artifact、integrity。
- `kt4-admin-service`
  - 管理后台 facade，不由客户端直接承担后台规则。
- `kt4-contact-profile-service`
  - 客户画像、账号、标签 schema、字段 schema、导入同步。
- `kt4-asset-service`
  - 头像下载、远程 ingest、上传会话、资产登记。
- `kt4-quick-phrase-service`
  - 快捷话术分类、列表、导入导出。
- `kt4-announcement-service`
  - 客户端公告。
- `kt4-support-service`
  - 支持反馈、工单、附件。
- duplicate fan 检测相关服务
  - 重复粉检测和批量检测。

## communication 包

`packages/communication` 封装：

- auth client
- entitlement client
- registry client
- plugin control client
- private service client
- contact profile client
- asset client
- quick phrase client
- announcement client
- support client
- runtime control client
- device runtime client
- duplicate fan client

优势：

- main 不散落 fetch 细节。
- 统一 `X-Correlation-Id` / `X-Trace-ID`。
- 统一 KT4 contract mode。
- 统一错误结构。
- 便于测试和替换服务地址。

## 插件服务边界

插件相关服务端只保留三类职责：

- 插件管理后台：人操作控制面。
- 插件 registry：正式分发真相源。
- 插件 control：debug override、reload、reinject 和日志回传控制面。

客户端本地负责：

- plugin host
- module host
- artifact 缓存与校验
- page runtime 注入
- capability bridge
- 事件上报

## 私有化服务边界

私有化 runtime 的正式方向：

- 登录/刷新返回 `privateRuntime`。
- `enabled=false` 时不启动私有化数据面。
- `enabled=true` 时聊天镜像、风控评估和 confirmation query 切到 `privateRuntime.mirrorBaseUrl`。
- 客户端只访问 KT4-native private-service 契约。

禁止：

- 直连 legacy API。
- 使用裸客户 IP、localhost 或 HTTP 作为私有化端点。
- 在桌面端固化客户部署信息。

