# kt3-desktop

## 项目概述

`kt3-desktop` 是 `kt3` 新一代桌面宿主，面向多平台社交运营场景，承接新的插件运行时、模块运行时和 React 壳。

它不是 `kt-desktop` 的 Vue 迁移分支，而是全新重构的宿主工程。旧 `kt-desktop` 继续进入存量维护模式。

## 核心职责

- 提供 Electron 主宿主与 React 壳。
- 提供 BrowserView / webview 运行时。
- 提供 plugin host / module host。
- 提供统一的 communication / storage / logging / debug-agent 基础层。
- 提供新登录壳与 `kt3` 会话持久化。
- 提供本地持久化基础能力。
  - 当前已冻结本地 metadata registry 与稳定 `persist:` partition 规则。
  - 当前已接入 contact-profile 头像本地缓存，缓存写入责任留在 `desktop-main`。
  - 当前登录壳已支持中/英切换、网络响应测速和 `3.6.0` 版本展示。
  - 登录后已切到聊天作业台第一版，而不是继续停在纯 runtime 卡片页。
- 提供自绘窗口外壳。
  - 主窗口当前统一使用 `frame: false`。
  - preload 已暴露 `kt3Window` 基础窗口状态与控制桥。
- 提供 conversation event pipeline。
- 承载 translation / proxy / automation / private-mode 等业务模块。
- 作为 `kt3-plugin-registry` 的客户端消费方，加载最终插件集合。

## 核心功能特性

- React-based shell。
- 登录后的宿主外层壳当前使用 Mantine 默认组件体系。
- 登录后的主窗口当前使用统一自绘窗口壳。
- 登录后的工作台壳当前收成：
  - Top 全局通栏
  - 左侧一级纯图标栏 + 条件二级工作区
    - 首页态不显示二级区
    - 平台/设置/团队态显示二级区
  - 中间原生社交平台工作区占位
  - 右侧平台上下文区
  - Bottom 全局状态栏
- 业务作业账号直接登录 `kt3-auth-service /api/auth/v1/login`。
  - `desktop-main` 当前已接本地持久化 runtime 骨架。
  - 当前已落地：
    - 本地 `SQLite` registry runtime
    - 稳定 `partitionKey` 规则
    - 启动恢复顺序
    - `secondaryNavMode` 工作区偏好已回收到主进程本地 registry
    - 首页 / 一级导航 / 平台二级导航已开始读取本地真实平台端口注册表
    - 平台端口最小 CRUD 已接到本地 registry
    - 选中 `telegram / whatsapp` 平台端口后，隐藏 runtime container 已按需绑定稳定 `partitionKey`
    - 用户界面语义已明确区分：
      - 内部实现仍使用 `instance`
      - 用户界面统一使用 `平台端口`
  - 尚未落地：
    - 真正的 BrowserView/WebContents 与稳定 partition 的可视容器绑定
    - 单实例会话清理与失效标记
- contact-profile 账号/联系人头像当前会优先消费 `avatarAssetId`。
  - `desktop-main` 先向 `kt3-asset-service` 申请 `download-url`
  - 再落本地头像缓存并通过本地协议地址返回给 renderer
  - `avatarUrl` 只作为没有 `assetId` 时的兼容兜底
- 插件运行时与模块运行时分层。
- 多平台插件优先迁移顺序：
  - Telegram
  - WhatsApp
  - 其它平台
- 远程单点调试被控端。
- 本地 Google 翻译、P2P 翻译支援、代理池等基础模块。
- 私有化模式显式支持。

## 依赖关系

### 强依赖服务

- `kt3-plugin-registry`
  - 提供插件解析与版本分发协议。
- `kt3-auth-service`
  - 提供鉴权与会话换票。
- `kt3-bus`
  - 提供实时总线与私有化同步协调。

### 协作服务

- `kt3-plugin-admin`
  - 人操作插件控制面，不被客户端直接消费。
- `kt3-plugin-control-service`
  - 远程单点调试控制面。
- `kt3-private-service`
  - 私有化归档、风控、通知与查询数据面。
- `kt3-contact-profile-service`
  - 提供账号/联系人画像与 `avatarAssetId`。
- `kt3-asset-service`
  - 提供头像下载地址与统一资产边界。

### 插件体系部署边界

- 服务端当前只保留三类插件相关项目：
  - `kt3-plugin-admin`
  - `kt3-plugin-registry`
  - `kt3-plugin-control-service`
- 插件运行时执行明确留在 `kt3-desktop` 客户端：
  - plugin host
  - common runtime
  - platform adapter
  - capability bridge
  - artifact 缓存与校验
- 当前不默认新增第四个插件业务服务。
  - 后续如需对象存储 / signature / CDN，优先视为基础设施能力，而不是新的业务项目。

### 基础设施与运行环境

- Electron
- React
- Node.js
- 本地持久化存储

## 服务停止影响

- 新一代桌面宿主不可开发、不可运行。
- 新插件体系、远程单点调试、统一事件流水线、翻译/代理模块都无法落地。
- 不影响旧 `kt-desktop` 当前存量版本运行，但会阻断新主线建设。

## 多开与互斥说明

当前阶段尚未定义正式多开策略。后续需要明确：
- 正式版与测试版是否并存
- 官方模式与私有化模式是否同机并存
- 单实例或多实例 session 隔离策略

## 边界与非职责

- 不承担插件人工编辑与版本发布后台，这属于 `kt3-plugin-admin`。
- 不承担插件分发决策与发布态只读索引，这属于 `kt3-plugin-registry`。
- 不承担远程调试会话控制面，这属于 `kt3-plugin-control-service`。
- 当前阶段不负责旧 `kt-desktop` 的直接迁移兼容层。
- 不允许客户端直连 `MinIO/OSS` 或把任意外部头像 URL 当作长期主路径。

## 当前开发状态

- 阶段范围：`P0-P8（共 9 段，含 P0 基础冻结阶段）`
- 当前业务阶段：`P8 已完成`
- 当前结论：
  - 已接入 `kt3-auth-service /api/auth/v1/login` 业务作业账号登录链。
  - 已接入 `kt3-entitlement-service` 额度快照同步链。
  - Telegram / WhatsApp 已完成新 `runtime bridge + hidden fixture` 的实现基线。
  - LINE 当前明确停留在 `descriptor + host seam + first closure`。
  - 下一阶段等待新的插件脚本方案冻结后再定义。
  - `post-P8` 已冻结消费模式/额度运行时设计：
    - `1=按天`
    - `2=按字符`
    - `3=按端口（可登录社交账号数配额）`
    - 不改现有数据库表，优先通过 `kt3-entitlement-service` 为 `kt3-desktop` 提供稳定额度契约。
    - 当前只展示权威额度快照，不展示伪造的运行态剩余端口数。
  - `post-P8` 已启动本地持久化基础阶段：
    - 目标是先落平台/账号实例 registry 与稳定 `persist:` partition
    - 当前明确不做导出 / 备份 / 跨机迁移
  - `post-P8` 已开始接入 contact-profile 头像本地缓存：
    - 优先按 `avatarAssetId` 命中 `kt3-asset-service`
    - 本地缓存路径按当前登录用户 scope 隔离
    - 平台端口卡片 / 运行时 identity 头像也统一走同一套本地缓存路径
- 已落地：
  - 新仓创建
  - README / docs 骨架
  - 登录壳与 `kt3` 会话持久化：
    - renderer 已有普通业务用户登录页
    - 直接调用 `kt3-auth-service /api/auth/v1/login`
    - Electron main 持久化 `access/refresh/session`
    - preload 已暴露 `getAuthSnapshot / login / logout`
    - 登录成功和会话恢复后会同步调用 `kt3-entitlement-service /api/desktop/v1/entitlement`
    - renderer 已显示：
      - 消费模式
      - 主额度标签
      - 主额度值
    - 登录后 renderer 已切到聊天作业台第一版：
      - 左侧平台工作区
      - 中间原生平台主区占位
      - 右侧推荐回复/联系人画像/快捷动作/会话状态
      - 当前这层宿主外壳已切到 Mantine 默认布局，不对中间原生平台区做重绘
  - npm workspace 根配置
  - 本地持久化基础骨架：
    - 已定义本地 metadata / browser-session 两层边界
    - 已定义稳定 `persist:kt3.<userId>.<platform>.<instanceId>` 规则
    - `desktop-main` 已接本地持久化 `SQLite` registry runtime
    - 启动恢复顺序已固定为：
      - auth
      - local persistence
      - entitlement
    - `secondaryNavMode` 已开始持久化到本地 registry
    - 首页 / 一级导航 / 平台二级导航已开始读取本地真实平台端口注册表
    - `telegram / whatsapp` 隐藏 runtime container 已开始按选中端口绑定稳定 `partitionKey`
    - contact-profile 头像缓存已写入 `userData/cache/avatar/*`
    - renderer 当前通过 `kt3-media://avatar/...` 消费本地缓存头像
    - 平台实例 `cachedAvatarUrl` 也会在 main 进程内被本地化为 `kt3-media://avatar/...`
    - 联系人列表项头像按页预热，不做整页全量 asset 拉取
    - 客户画像侧栏已接异步 legacy import UX：
      - 冷启动可先显示空结果
      - 轮询账号级 `sync/status`
      - 必要时显式触发 `import-legacy`
      - 导入失败可直接重试
      - 当前侧栏已补候选联系人列表，并只对可见区联系人做头像本地化
    - 首页 `Contacts` 工具页已接联系人工作台：
      - 账号切换、搜索、分页都走 `kt3-contact-profile-service`
      - 联系人列表头像仍然只按当前可见切片本地化
      - 联系人详情页复用同一套本地头像协议和 contact-profile 桥
  - `@kt3/contracts` 包骨架
  - 第一批共享协议类型
  - `host-core / communication / plugin-host / debug-agent / conversation-pipeline` skeleton 包
  - `module-host / translation / proxy` skeleton 包
  - `desktop-main / desktop-preload / desktop-renderer` 最小运行脚手架
  - `registry / plugin-control / private-service` client gateway skeleton
  - Telegram 试点 contract：
    - plugin runtime contract
    - Telegram contract
    - Telegram 试点 manifest 示例
    - Telegram 试点边界文档
  - Telegram 试点宿主接线：
    - `desktop-main` 装配 `host-core / plugin-host / module-host`
    - preload 暴露 runtime summary bridge
    - React shell 可读取 Telegram 试点装配状态
  - Telegram 第一条闭环：
    - conversation pipeline 已接收标准事件
    - translation request/completed 已进入统一流水线
    - private-service mirror 已通过统一 seam best-effort 发起
  - Telegram minimal runtime injection：
    - runtime injection descriptor 已进入宿主 runtime summary
    - 已冻结 `auth/session/input/send_gate/message_observer/checkpoint` 六段最小切片
    - 后续 DOM/runtime 注入按该切片逐段落地
    - 已接入统一 checkpoint / dedupe 模型，按 `platform + accountId + conversationId` 分区
  - WhatsApp 试点 contract：
    - WhatsApp platform contract
    - WhatsApp 试点 manifest 示例
    - WhatsApp 试点边界文档
  - WhatsApp 试点宿主接线：
    - `desktop-main` 已装配 WhatsApp pilot plugin plan
    - React shell 可读取 WhatsApp 试点 runtime 状态
  - WhatsApp 第一条闭环：
    - conversation pipeline 已接收标准事件
    - translation request/completed 已进入统一流水线
    - private-service mirror 已通过统一 seam best-effort 发起
  - WhatsApp minimal runtime injection：
    - runtime injection descriptor 已进入宿主 runtime summary
    - 已冻结 `auth/session/input/send_gate/message_observer/checkpoint` 六段最小切片
    - 后续 DOM/runtime 注入按该切片逐段落地
    - 已接入统一 checkpoint / dedupe 模型，按 `platform + accountId + conversationId` 分区
  - LINE 第三平台试点 contract：
    - LINE platform contract
    - LINE 试点 manifest 示例
    - LINE 试点边界文档
    - 明确继续沿用 Telegram / WhatsApp 已验证的宿主 seam，不直接复刻旧 `LineKT-Alpha`
  - LINE 第三平台试点宿主接线：
    - `desktop-main` 已装配 LINE pilot plugin plan
    - renderer 可读取 LINE 试点 runtime 状态
  - LINE 第一条运行时闭环：
    - LINE pilot 向 conversation pipeline 发第一条标准事件
    - translation request/completed 通过统一 seam 流转
    - private-service mirror 通过统一 gateway best-effort 发起
  - conversation pipeline checkpoint / dedupe：
    - 已定义统一 contract
    - 已按 `platform + accountId + conversationId` 统一分区
    - 已按 `messageId / clientMessageId / eventId` 统一去重
    - runtime summary 已显示 checkpoint 和 dedupe 状态
  - debug-agent 注入诊断：
    - 已输出 expected / covered / missing platforms
    - 已输出每个平台的 coverage、stage 数和 missing stages
    - 当前能直接识别三平台的 descriptor 覆盖情况
  - `P8-01` 已完成：
    - 已冻结真实 runtime injection 实施顺序
    - 顺序固定为 `Telegram -> WhatsApp -> LINE`
    - `LINE` 继续保持 descriptor/host seam 基线，延后到 Telegram / WhatsApp 真实注入后再决定是否立即实现
  - `P8-02` 已完成：
    - Telegram 已落地 `native-design` runtime injection controller
    - preload 已暴露 `kt3RuntimeBridge`，支持 signal / send gate / log IPC
    - `desktop-main` 已创建隐藏 Telegram fixture window，并执行真实注入脚本
    - `auth/session/input/send_gate/message_observer/checkpoint` 六段最小切片已进入真实运行链
    - runtime summary / debug-agent 现在读的是动态注入快照，不再是静态 descriptor
    - 这条实现明确不迁移旧 `TelegramKT-Alpha` 脚本，只保留行为锚点作参考
  - `P8-03` 已完成：
    - WhatsApp 已落地 `native-design` runtime injection controller
    - `desktop-main` 已装配第二个 hidden fixture runtime window
    - WhatsApp 也已接通 `auth/session/input/send_gate/message_observer/checkpoint`
    - runtime bridge 路由现在支持 Telegram / WhatsApp 两个平台
    - 这条实现同样不迁移旧 `WhatsAppKT-Alpha` 脚本，只保留行为锚点作参考
  - `P8-04` 已完成：
    - 基于 Telegram / WhatsApp 已落地的新 bridge 结果，决定 LINE 保持 `descriptor + host seam + first closure`
    - `P8` 不继续推进 LINE 的真实 runtime 注入实现
    - post-`P8` 的平台实现顺序等待新的插件脚本方案冻结后再定义
  - `lead-gen` 模块骨架：
    - 线索来源模型
    - 线索候选模型
    - 接粉模式模型
    - module skeleton
    - 已在 `desktop-main` 注册为业务模块
  - `automation` 模块骨架：
    - 自动化执行模式模型
    - 自动化意图模型
    - 自动化任务模型
    - module skeleton
    - 已在 `desktop-main` 注册为业务模块
  - `translation` 扩展：
    - 显式多 provider orchestrator
    - `google-local / remote-runtime / ai-context` provider 位点
    - mode-based provider chain
    - translation metering totals
    - runtime translation snapshot
    - Telegram/WhatsApp pilot 已分别命中 `reply_suggest / translate_with_context`
  - `private-mode` 模块骨架：
    - runtime mode / send gate policy 模型
    - mirror / risk / notification intent 模型
    - module skeleton
    - 已在 `desktop-main` 注册并进入 runtime summary
    - private sync / risk / notification 已回收到 private-mode callbacks，同一条 seam 不再直接散调
    - `private-service session/context` 已扩成可选策略契约
    - private mode 现在会用服务端会话上下文覆盖 runtime mode / send gate policy，缺失时回退本地默认
    - runtime summary 现在会显示策略来源、服务端会话租户和最近同步状态
    - 风险 / 通知意图已切到 `private-service` typed gateway，不再停留在本地 console 占位
- 未落地：
  - Telegram 真实平台页面接入
  - WhatsApp 真实平台页面接入
  - 基于新插件脚本方案的 LINE/runtime 实现
  - post-`P8` 的平台真实注入阶段定义
- 当前本机可运行：
  - 可以通过 `npm run start:desktop-shell` 启动本机 Electron + React 壳
  - 当前可以体验普通业务用户登录壳、`kt3` 会话状态和聊天作业台第一版
  - 但当前仍然只能体验宿主壳、原生平台主区占位和 hidden fixture 注入状态
  - 不能真实登录 Telegram / WhatsApp / LINE 平台页面
- 下一阶段：
  - 等待新的插件脚本方案冻结后，再定义 post-`P8` 的平台注入与业务回填阶段
  - 消费模式/额度链路作为跨阶段设计补充，已冻结：
  - [Consumption Mode Runtime](docs/consumption-mode-runtime.md)
  - [Desktop Entitlement Service V1](docs/desktop-entitlement-service-v1.md)
  - [Local Persistence Foundation](docs/local-persistence-foundation.md)

## 目录结构

```text
apps/desktop-main/               Electron 主进程脚手架
apps/desktop-preload/            preload 脚手架
apps/desktop-renderer/           React renderer 脚手架
docs/                            阶段计划与本地开发文档
packages/contracts/              共享协议类型包
packages/host-core/              宿主内核骨架
packages/communication/          通讯层骨架
packages/plugin-host/            插件宿主骨架
packages/module-host/            业务模块宿主骨架
packages/debug-agent/            远程单点调试被控端骨架
packages/conversation-pipeline/  会话事件流水线骨架
packages/translation/            翻译模块骨架
packages/proxy/                  代理模块骨架
packages/private-mode/           私有化模式模块骨架
packages/lead-gen/               接粉/获客模块骨架
packages/automation/             自动化模块骨架
plugins/telegram/                Telegram 试点插件 contract 与 manifest 示例
plugins/whatsapp/                WhatsApp 试点插件 contract 与 manifest 示例
plugins/line/                    LINE 第三平台试点 contract 与 manifest 示例
```

## 本地开发

当前仓库已经可以本地构建，并可启动最小 Electron + React 桌面壳。但它还不是可直接体验 Telegram / WhatsApp / LINE 真实页面接入的桌面成品。

当前可做：
- workspace 全量 type-check / build
- 单独启动 renderer 壳预览运行态面板
- 启动本机 Electron + React 集成壳
- 打一个本机可双击启动的 macOS `.app` 预览包

当前不能做：
- 真实登录 Telegram / WhatsApp / LINE
- 真实体验 Telegram / WhatsApp / LINE 的 DOM/runtime 注入链

常用命令：

```bash
npm install
npm run type-check:packages
npm run type-check:apps
npm run verify:apps
npm run build:packages
npm run build:apps
npm run dev -w @kt3/desktop-renderer
npm run start:desktop-shell
npm run package:mac:dir
```

说明：
- `npm run verify:apps` 会先做 apps type-check，再跑当前接入的 `desktop-main` 自动化回归。
- `npm run package:mac:dir` 会生成本机 unsigned 的 macOS `.app` 预览包。
- `npm run package:mac:dir` 现在会先跑 `verify:desktop-shell`，把 type-check 和 `desktop-main` 回归过一遍再打包。
- 仓内 `.gitlab-ci.yml` 也会先跑 `verify:desktop-shell`，再构建 `desktop-shell` 的 dist 产物。
- 当前只适合本地架构壳验证，不代表已经具备真实平台登录能力。

参考文档：
- [docs/development-plan.md](docs/development-plan.md)
- [docs/runtime-injection-min-slice.md](docs/runtime-injection-min-slice.md)
- [docs/runtime-injection-implementation-plan.md](docs/runtime-injection-implementation-plan.md)
- [docs/local-development.md](docs/local-development.md)
