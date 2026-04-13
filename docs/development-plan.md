# Development Plan

## 当前阶段

`P8 runtime injection baseline completed`

目标是先把 `kt3-desktop` 作为独立新宿主仓收口，不把旧 `kt-desktop` 的历史耦合直接搬进来。

## 当前已具备

- 新仓初始化
- README 与边界定义
- 与 `kt3-plugin-admin / kt3-plugin-registry / kt3-plugin-control-service / kt3-private-service` 的职责关系已明确
- npm workspace 根配置
- `@kt3/contracts` 包骨架
- 第一批共享 contracts：
  - plugin manifest
  - registry resolve
  - conversation event
  - translation
  - send gate
  - debug command
- 宿主基础 skeleton 包：
  - `@kt3/host-core`
  - `@kt3/communication`
  - `@kt3/plugin-host`
  - `@kt3/module-host`
  - `@kt3/debug-agent`
  - `@kt3/conversation-pipeline`
- 基础模块 skeleton 包：
  - `@kt3/translation`
  - `@kt3/proxy`
- 最小运行脚手架：
  - `@kt3/desktop-main`
  - `@kt3/desktop-preload`
  - `@kt3/desktop-renderer`
- 登录壳与 `kt3` 会话链：
  - renderer 已有普通业务用户登录表单
  - `desktop-main` 已接 `kt3-auth-service /login`
  - main 进程已本地持久化 `access / refresh / session`
  - preload 已暴露 `getAuthSnapshot / login / logout`
  - 主窗口已接入自绘窗口外壳：
    - 主窗口统一使用 `frame: false`
    - preload 已暴露 `kt3Window` 基础窗口状态与控制 bridge
  - 已接入 `kt3-entitlement-service` 的额度快照运行时：
    - 登录成功后拉取 `GET /api/desktop/v1/entitlement`
    - 会话恢复后再次同步额度快照
    - renderer 已显示消费模式和主额度
    - 登录后 renderer 已切到聊天作业台第一版：
      - Top 全局通栏
      - 左侧一级纯图标栏 + 条件二级工作区
        - 首页态不显示二级区
        - 平台/设置/团队态显示二级区
      - 中间原生平台主区占位
      - 右侧助手栏
      - Bottom 全局状态栏
      - 当前宿主外层壳已切到 Mantine 默认组件，不再继续手写一整套工作台基础组件样式
- 第一批 client gateways：
  - `registry client`
  - `plugin-control client`
  - `private-service client`
- Telegram 试点 contract：
  - `plugin-runtime`
  - `telegram`
  - Telegram 试点 manifest 示例
  - Telegram 试点边界文档
- Telegram 试点宿主接线：
  - `desktop-main` 真实装配 `host-core / plugin-host / module-host`
  - preload 暴露 runtime summary
  - renderer 可读取 Telegram 试点 runtime 状态
- Telegram 第一条运行时闭环：
  - Telegram pilot 向 conversation pipeline 发第一条标准事件
  - translation.requested / translation.completed 通过统一 seam 流转
  - private-service mirror 通过统一 gateway best-effort 发起
- Telegram minimal runtime injection：
  - runtime injection descriptor 已进入宿主 runtime summary
  - 已冻结 `auth/session/input/send_gate/message_observer/checkpoint` 六段最小切片
  - 后续 DOM/runtime 注入按该切片逐段落地
  - 已接入统一 checkpoint / dedupe 模型，按 `platform + accountId + conversationId` 分区
- WhatsApp 试点 contract：
  - `whatsapp`
  - WhatsApp 试点 manifest 示例
  - WhatsApp 试点边界文档
- WhatsApp 试点宿主接线：
  - `desktop-main` 已装配 WhatsApp pilot plugin plan
  - renderer 可读取 WhatsApp 试点 runtime 状态
- WhatsApp 第一条运行时闭环：
  - WhatsApp pilot 向 conversation pipeline 发第一条标准事件
  - translation.requested / translation.completed 通过统一 seam 流转
  - private-service mirror 通过统一 gateway best-effort 发起
- WhatsApp minimal runtime injection：
  - runtime injection descriptor 已进入宿主 runtime summary
  - 已冻结 `auth/session/input/send_gate/message_observer/checkpoint` 六段最小切片
  - 后续 DOM/runtime 注入按该切片逐段落地
  - 已接入统一 checkpoint / dedupe 模型，按 `platform + accountId + conversationId` 分区
- LINE 第三平台试点 contract：
  - `line`
  - LINE 试点 manifest 示例
  - LINE 试点边界文档
  - 明确后续继续复用 Telegram / WhatsApp 已有 host seam 与统一流水线
- LINE 第三平台试点宿主接线：
  - `desktop-main` 已装配 LINE pilot plugin plan
  - renderer 可读取 LINE 试点 runtime 状态
- LINE 第一条运行时闭环：
  - LINE pilot 向 conversation pipeline 发第一条标准事件
  - translation.requested / translation.completed 通过统一 seam 流转
  - private-service mirror 通过统一 gateway best-effort 发起
- conversation pipeline checkpoint / dedupe：
  - 已定义统一 contract
  - 已按 `platform + accountId + conversationId` 统一分区
  - 已按 `messageId / clientMessageId / eventId` 统一去重
  - renderer 可看到 checkpoint 和 dedupe 状态
- debug-agent 注入诊断：
  - 已输出 expected / covered / missing platforms
  - 已输出每个平台的 coverage、stage 数和 missing stages
  - 当前能识别 `LINE` 注入切片仍停留在文档冻结
- `lead-gen` 模块骨架：
  - 线索来源模型
  - 线索候选模型
  - 接粉模式模型
  - module skeleton
  - 已在 `desktop-main` 注册
- `automation` 模块骨架：
  - 自动化执行模式模型
  - 自动化意图模型
  - 自动化任务模型
  - module skeleton
  - 已在 `desktop-main` 注册
- `translation` 扩展：
  - 多 provider orchestrator
  - `google-local / remote-runtime / ai-context` provider 位点
  - 按 mode 选择 provider
  - metering totals 与 runtime snapshot
  - Telegram/WhatsApp pilot 分别命中 `reply_suggest / translate_with_context`
- `private-mode` 模块骨架：
  - runtime mode / send gate policy 模型
  - mirror / risk / notification intent 模型
  - module skeleton
  - 已进入 runtime summary
  - private sync / risk / notification 已回收到 private-mode callback seam
  - `private-service session/context` 已扩成可选策略契约
  - private mode 现在会按服务端会话上下文覆盖 runtime mode / send gate policy，缺失时回退本地默认
  - renderer 可看到策略来源、服务端租户与最近同步状态
  - 风险 / 通知意图已切到 `private-service` typed gateway
- `P8-01` 实施顺序已冻结：
  - 先做 Telegram 真实 runtime injection
  - 再做 WhatsApp 真实 runtime injection
  - LINE 保持 descriptor + host seam 基线，待 Telegram / WhatsApp 稳定后再决定是否立即实现
- `P8-02` Telegram actual runtime injection：
  - 新增 `runtime-bridge` contract
  - preload 暴露 `kt3RuntimeBridge`
  - `desktop-main` 已装配隐藏 Telegram fixture runtime window
  - Telegram runtime controller 已接通：
    - `auth_state`
    - `session_snapshot`
    - `input_ready`
    - `message_observed`
    - `checkpoint`
    - `requestSendGate`
  - runtime summary / debug-agent 现在消费的是动态注入快照
  - 这一步不迁移旧 `TelegramKT-Alpha` 脚本，只使用新注入框架和 fixture 页面验证宿主 seam
- `P8-03` WhatsApp actual runtime injection：
  - WhatsApp 已复用同一套 `runtime-bridge` 协议
  - `desktop-main` 已装配 WhatsApp hidden fixture runtime window
  - workspace 页面级 `page-runtime` 注入已落地
  - prepared artifacts 已接入本地注册表与运行时包装注入
  - `auth_state / session_snapshot / input_ready / message_observed / checkpoint / requestSendGate`
    已全部接入
  - 真实页面文本发送闭环已接通：
    - 发送前 `prepareOutgoing`
    - 失败阻断发送
    - 成功写回译文并回放原生发送
  - 当前活动会话文本消息已进入统一事件流，并带出站翻译/投递元数据
  - runtime diagnostics 已补 `runtimeSignals / messageObservation / outgoingSend / runtimeValidation`
  - renderer 工作台已补 `Force Probe / Reinject Runtime` 入口，可直接触发 WhatsApp 页面 runtime / outgoing send 探针，并查看自动 validation 重试状态
  - runtime bridge 路由不再只支持 Telegram，而是 Telegram / WhatsApp 共用
  - 这一步不迁移旧 `WhatsAppKT-Alpha` 脚本，只使用新注入框架和 fixture 页面验证宿主 seam
- `P8-04` LINE descriptor vs implementation：
  - 基于 Telegram / WhatsApp 已落地的 bridge 结果，决定 LINE 保持 `descriptor + host seam + first closure`
  - `P8` 不继续推进 LINE 的真实 runtime 注入实现
  - post-`P8` 的平台实现顺序等待新的插件脚本方案冻结后再定义

## 当前缺口

- Telegram 真实平台页面仍需继续做 DOM 债务收口和 live 环境稳定性验证
- WhatsApp 真实平台页面已接入，但真实账号环境下的 selector 兼容、发送确认与消息观察稳定性仍需持续验证
- 基于新插件脚本方案的 LINE/runtime 实现还未开始
- post-`P8` 阶段还未定义
- `kt3-entitlement-service` 还未接现有业务数据库的真实只读聚合
- 智能域名切换、管理员登录和真实平台登录仍未进入当前切片
- 本地持久化已进入 `SQLite` runtime 阶段，首页/一级导航/平台二级导航已开始读取真实本地注册表
- `kt3-contact-profile-service` 仍未接入 `kt3-desktop` 的 main/preload/renderer typed gateway

## 下一步

1. 冻结新版专用插件体系三份协议草案：
   - [Plugin Manifest V1](plugin-manifest-v1.md)
   - [Plugin Capability API V1](plugin-capability-api-v1.md)
   - [Plugin Resolve And Debug Override V1](plugin-resolve-debug-override-v1.md)
   - [Plugin Transport Tap And Mirror Bus V1](plugin-transport-tap-v1.md)
2. 基于新协议定义 post-`P8` 的 pilot 平台顺序与最小实现范围
3. 在不改现有数据库表的前提下，把 `kt3-entitlement-service` 从 stub source 推到真实只读额度快照
4. 在新的插件脚本方案明确后，把登录后的壳切到真实平台页面工作流
5. 在不重绘平台会话列表和聊天区的前提下，把聊天作业台第一版替换成真实 BrowserView 工作区

## Post-P8 新版插件体系协议冻结

当前结论：
- 新版插件体系只服务 `kt3-desktop`
- 不兼容旧 `kt-desktop` runtime
- 旧脚本只作为行为和平台适配参考

当前权威文档：
- [Plugin Manifest V1](plugin-manifest-v1.md)
- [Plugin Capability API V1](plugin-capability-api-v1.md)
- [Plugin Resolve And Debug Override V1](plugin-resolve-debug-override-v1.md)
- [Telegram Adapter Signal Source Analysis V1](telegram-adapter-signal-source-analysis-v1.md)
- [WhatsApp Adapter Signal Source Analysis V1](whatsapp-adapter-signal-source-analysis-v1.md)
- [WhatsApp Contact List Edit Entry Plan V1](whatsapp-contact-list-edit-entry-plan-v1.md)

旧的 `P8 runtime injection` 文档继续保留，但只作为历史切片参考，不再作为 `post-P8` 正式协议来源

## Telegram 第一阶段信号来源边界

当前已冻结：

- 正式目标页面：
  - `https://web.telegram.org/a`
- `transport`
  - 登录态识别
  - 当前账号身份提取
- `DOM`
  - 当前会话识别
  - 输入区可用性识别

详细结论见：
- [Telegram Adapter Signal Source Analysis V1](telegram-adapter-signal-source-analysis-v1.md)

## WhatsApp 第一阶段信号来源边界

当前已冻结：

- 正式目标页面：
  - `https://web.whatsapp.com`
- `DOM`
  - 登录态识别
  - 当前账号身份提取
  - 当前会话识别
  - 输入区可用性识别
  - 发送动作拦截
  - 当前会话文本消息观察
- `host seam`
  - `prepareOutgoing`
  - `sendGate`
  - checkpoint / dedupe / archive 收口

详细结论见：
- [WhatsApp Adapter Signal Source Analysis V1](whatsapp-adapter-signal-source-analysis-v1.md)

## Post-P8 本地持久化基础

这条工作独立于迁移/备份/导出，当前只做本地基础能力。

### P1 本地持久化边界冻结

- 目标：
  - 冻结 metadata registry / browser-session 两层边界
  - 冻结稳定 `partition` 规则
  - 固定启动恢复顺序
- 已落地：
  - `DesktopLocalPersistenceSnapshotV1`
  - `desktop-main` local persistence runtime skeleton
  - `persist:kt3.<userId>.<platform>.<instanceId>` 规则
  - 启动恢复顺序：
    - `auth`
    - `local persistence`
    - `entitlement`
- 未落地：
  - `SQLite` registry
  - 实例 CRUD
  - 真实实例恢复
  - BrowserView/WebContents partition 绑定

### P2 实例注册表

- 已落地：
  - `desktop-main` `SQLite` registry runtime
  - `storage_meta / workspace_preference / platform_instance` 表初始化
  - `secondaryNavMode` 已持久化到本地 registry
  - 平台端口最小 CRUD 已接入本地 registry
  - 首页和一级导航开始读本地真实实例注册表
  - 平台二级导航开始读本地真实实例列表
- `workspace_preference.last_platform / last_instance_id` 已落本地 registry

## Contact-profile 接线草图

当前已冻结：

- `kt3-contact-profile-service` 的客户端最小契约
- `kt3-desktop` 第一阶段的接线顺序、缓存策略和 UI 门禁

参考文档：

- [Contact Profile Gateway Plan V1](contact-profile-gateway-plan-v1.md)
- [Contact Profile UI Review Gate V1](contact-profile-ui-review-gate-v1.md)

当前明确不做：

- renderer 直连服务
- 默认平台页 UI 注入
- 旧 friend API 直连
- contact-profile 真数据本地双写成第二真相
- 未落地：
  - 启动恢复时自动恢复最近一次选中的平台端口

### P2.5 平台端口用户态语义纠偏

- 已冻结：
  - 用户界面统一使用 `平台端口` 语义
  - `instance` 只保留在本地持久化实现层
  - 二级导航不再作为“创建实例”入口
  - 平台工作区中的 `+` 卡片作为默认新增入口
  - `平台端口设置` 弹窗 V1 字段与交互顺序已定义
- 参考：
  - [Platform Port Dialog V1](platform-port-dialog-v1.md)

### P3 稳定会话容器

- 已落地：
  - 为实例分配固定 partition
  - `telegram / whatsapp` 隐藏 runtime container 已按选中平台端口绑定该 partition
  - 平台端口选中时会刷新：
    - `last_platform`
    - `last_instance_id`
    - `last_opened_at`
- 未落地：
  - 真正的 BrowserView/WebContents 统一使用该 partition
  - 单实例清理/失效标记

### P4 启动恢复与本地运维

- 固定恢复顺序
- 恢复实例元数据
- 单实例重置
- 本地诊断和清理策略

## Post-P8 跨阶段设计

已冻结但尚未实现：

- [Consumption Mode Runtime](consumption-mode-runtime.md)
- [Desktop Entitlement Service V1](desktop-entitlement-service-v1.md)

这条设计的原则是：

- 不改现有数据库表
- 最多新建服务
- `kt3-desktop` 只消费统一额度契约，不直接耦合旧登录返回结构

参考：
- [runtime-injection-min-slice.md](runtime-injection-min-slice.md)
- [runtime-injection-implementation-plan.md](runtime-injection-implementation-plan.md)
