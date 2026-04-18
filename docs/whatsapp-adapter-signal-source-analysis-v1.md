# WhatsApp Adapter Signal Source Analysis V1

## 目标

冻结 `kt4-desktop` 新版 `whatsapp-adapter` 第一阶段真实页面适配的**来源边界**，明确：

- 哪些能力第一阶段必须依赖 DOM probe
- 哪些能力当前只能通过 host seam / runtime bridge 完成
- 哪些能力应明确后置，不进入第一阶段

这份文档的作用是：

- 防止 WhatsApp 适配直接复制 Telegram 的已实现能力，导致范围失控
- 为 `whatsapp-adapter` 的 probe layer / emitter layer / send replay layer 提供清晰边界
- 为后续是否需要补 transport tap、内部对象 hook、`responsePatch` 提供决策门槛

## 适用范围

只适用于 `kt4-desktop` 新版专用插件体系中的 `whatsapp-adapter`。

当前正式目标页面固定为：

- `https://web.whatsapp.com`

原因：

- 当前桌面端口默认来源就是 `https://web.whatsapp.com`
- 当前 WhatsApp 还没有像 Telegram `/a` 那样已经冻结的 transport/state 主来源设计
- 第一阶段的真实适配目标是“当前活动会话文本闭环”，不是内部对象重建

不适用于：

- 旧 `kt-desktop` runtime
- 旧 `WhatsAppKT-Alpha` 脚本迁移
- `moduleRaid`
- `WWebJS`
- 旧 `sendToHost` 风格兼容

旧脚本只作为：

- 平台行为参考
- DOM 风险点参考
- 验收覆盖面参考

## 当前仓库基线

当前仓库里，WhatsApp 已经进入第一阶段真实页面适配，但范围仍然冻结在最小文本闭环，不向 Telegram 的扩展能力面继续扩。

已落地：

- `whatsapp-adapter` manifest / contract / resolved plugin
- hidden fixture runtime window
- `runtime-bridge` 共用协议
- workspace 页面级 runtime 注入
- prepared artifacts
- `auth_state`
- `session_snapshot`
- `input_ready`
- `message_observed`
- `checkpoint`
- `requestSendGate`
- `prepareOutgoing`
- 真实页面 `contenteditable` 发送拦截
- 翻译失败阻断发送、翻译成功回放译文发送
- 当前活动会话文本消息观察
- outgoing sent echo 关联与 archive 元数据收口
- runtime signal / message observation / outgoing send 诊断摘要
- renderer 工作台手动 `Force Probe` 入口

当前仍未落地：

- 真实账号环境下的发送闭环验证
- 真实账号环境下的消息观察闭环验证
- 当前账号身份提取
- transport tap / mirror bus
- 联系人 / 标签 / 默认译文 overlay 等 Telegram 扩展能力

结论：

- WhatsApp 第一阶段不能按 Telegram 当前能力面来定范围
- 必须先把真实页面的最小 DOM 闭环打通

## 核心原则

1. WhatsApp 第一阶段以 `DOM + host seam` 为主，不预设 transport/state 主来源。
2. 第一阶段只做当前活动会话的文本消息闭环，不做全量会话同步。
3. 发送前翻译和 send gate 必须先于 UI 增强，先保证“阻断原文发送/回放译文发送”成立。
4. 不默认引入 `moduleRaid`、`WWebJS`、内部对象 hook、`responsePatch`。
5. 一条能力如果不能在真实页面里用稳定 DOM 锚点落地，就先降级或后置，不硬接内部对象。
6. 第一阶段所有 DOM 观测都应记录：
   - `selector`
   - `observedAt`
   - 必要时的 `confidence`
   - 失败时的 `reason`

## 第一阶段能力来源矩阵

| 能力 | 主来源 | 备来源 | 结论 |
| --- | --- | --- | --- |
| 登录态识别 | DOM | runtime bridge | 第一阶段 DOM 优先 |
| 当前账号身份提取 | DOM | runtime bridge | 第一阶段 DOM 优先 |
| 当前会话识别 | DOM | 无 | 必须依赖 DOM |
| 输入区可用性识别 | DOM | 无 | 必须依赖 DOM |
| 发送动作拦截 | DOM + host seam | 无 | 必须依赖 DOM |
| 文本消息观察 | DOM | 无 | 必须依赖 DOM |
| checkpoint | host seam | DOM 消息游标 | 由 host 统一收口 |

## 逐项结论

### 1. 登录态识别

#### 推荐主来源

- `DOM`

#### 原因

- 当前 WhatsApp 还没有稳定 transport tap，也没有仓库内冻结的状态树锚点。
- 登录页、二维码页、已登录主界面，在视觉结构上有明确差异，足够支撑第一阶段闭环。
- 第一阶段目标只是区分：
  - `logged_out`
  - `qr_required`
  - `logged_in`
  - `locked`

#### 第一阶段要求

- 输出标准 `auth_state`
- 至少带：
  - `authState`
  - `observedAt`
- 允许在后续 transport 落地后再补 `source/confidence`

### 2. 当前账号身份提取

#### 推荐主来源

- `DOM`

#### 目标字段

- `displayName`
- `phone` 或局部可见身份文本
- `businessName`（如果当前账号环境可见）

#### 原因

- 这些字段当前最现实的来源仍是已登录主界面的头部/设置入口/账号信息区域。
- 第一阶段不应该为了身份字段引入内部对象抓取。

#### 约束

- `accountId` 仍由宿主本地端口实例提供，不由页面生成
- 如果 DOM 只能拿到部分身份，允许 `identity partial`

### 3. 当前会话识别

#### 推荐主来源

- `DOM`

#### 原因

- “当前用户正在看的会话”本质上是前端本地 UI 状态。
- 第一阶段只关心当前活动会话，不做全量会话列表派生。

#### 第一阶段要求

- 输出 `session_snapshot`
- 至少包含：
  - `conversationId`
  - `chatId`
  - `title`
  - `kind`

### 4. 输入区可用性识别

#### 推荐主来源

- `DOM`

#### 原因

- WhatsApp 当前编辑器是 `contenteditable` 路线，发送动作天然依赖真实 DOM。
- Telegram 那套 textarea/editor 抽象不能直接套用。

#### 第一阶段要求

- 输出 `input_ready`
- 至少包含：
  - `selector`
  - `inputKind = contenteditable`

### 5. 发送动作拦截

#### 推荐主来源

- `DOM + host seam`

#### 原因

- 第一阶段的核心不是“找到发送按钮”，而是：
  - 拦截原始发送动作
  - 先调宿主 `prepareOutgoing`
  - 翻译失败时阻断发送
  - 翻译成功时回写译文并触发原生发送

#### 第一阶段要求

- 发送前必须构造标准 `RuntimeOutgoingPrepareRequestV1`
- 宿主返回 `allowed=false` 时必须阻断真实发送
- 宿主返回 `sendText` 时，实际发出的必须是译文

### 6. 文本消息观察

#### 推荐主来源

- `DOM`

#### 原因

- 第一阶段只需要当前活动会话的基础文本消息
- 不引入内部对象、解包协议、全量历史同步

#### 第一阶段要求

- 输出 `message_observed`
- 能区分：
  - `incoming`
  - `outgoing`
- 能落标准事件：
  - `message.incoming`
  - `message.outgoing.sent`

### 7. Checkpoint

#### 推荐主来源

- `host seam`

#### 原因

- 页面侧只负责上报当前已观测消息
- checkpoint / dedupe 统一由 conversation pipeline 和 archive 收口

#### 第一阶段要求

- 页面脚本只发送最小 checkpoint 信号
- 不在页面侧持久化游标

## 当前明确后置的能力

第一阶段不做：

- transport tap / mirror bus
- `moduleRaid`
- `WWebJS`
- `responsePatch`
- 联系人识别 / contact profile focus
- 会话列表标签/语言装饰
- 消息默认译文 overlay
- AI 工具条
- 富媒体、附件、语音、图片、引用链
- 已读回执 / typing / presence
- 群成员/社区对象抽取

理由：

- 这些能力都会显著增加平台内部耦合或 UI 层复杂度
- 在真实页面最小闭环没稳定前推进这些能力，后面返工成本很高

## 对 transport tap 的决策门槛

只有满足以下条件之一，才进入 WhatsApp transport/state 评估：

1. 登录态和身份字段仅靠 DOM 长期不稳定
2. 当前会话或消息观察仅靠 DOM 无法稳定去重
3. 发送成功/失败确认仅靠 DOM 无法形成可信闭环
4. DOM 锚点频繁变动，维护成本明显高于补 transport tap

在这些门槛没有满足前：

- 不引入 transport tap
- 不引入内部对象 hook
- 不引入 `responsePatch`

## 推荐实施顺序

### Step 1

冻结真实页面信号边界：

- 登录态
- 当前账号身份
- 当前会话
- 输入区
- 发送按钮
- 当前会话消息列表

目标：

- 把第一阶段所有 DOM 锚点收敛到一份文档里

当前状态：

- 已完成

### Step 2

把 `whatsapp-adapter` 切到 `page-runtime`

- 补 `createWhatsAppPilotPreparedArtifacts`
- 让 workspace 页面和隐藏 runtime 走同一套注入框架

目标：

- 不再只靠 hidden fixture runtime 验证 seam

当前状态：

- 已完成

### Step 3

落真实发送闭环：

- 定位 `contenteditable`
- 拦截原始发送动作
- 调 `prepareOutgoing`
- 写回译文
- 回放真实发送

目标：

- 保证“翻译失败不发送，翻译成功发送译文”

当前状态：

- 已完成最小文本闭环
- 已接入 `prepareOutgoing`
- 已完成译文写回与原生发送回放
- 真实账号环境下的站点兼容性仍需继续验证

### Step 4

落真实消息观察闭环：

- 当前活动会话文本消息识别
- 标准事件映射
- checkpoint 接 conversation pipeline / archive

目标：

- 保证 WhatsApp 当前会话文本消息可以入统一事件流

当前状态：

- 已完成当前活动会话文本消息观察
- 已接入统一事件流、checkpoint / dedupe / archive 收口
- 已补 runtime diagnostics，便于 live page 继续排查 selector 漂移、发送回放与 echo 匹配状态
- 已补手动 `Force Probe / Reinject Runtime` 入口，便于真实账号环境即时触发 probe / 重注入，而不是等待定时轮询
- 已补 `runtimeValidation` 摘要，当前可直接查看自动 validation 的重试、耗尽、安装成功与最近错误上下文

### Step 5

基于真实页面观测结果，再决定是否进入：

- transport tap
- 默认译文 overlay
- 联系人/标签/工具条增强

当前状态：

- 未开始
- 当前仍以 DOM + host seam 稳定性收口为主

## 当前结论

`whatsapp-adapter` 第一阶段的最优结构是：

- `DOM` 负责：
  - 登录态
  - 身份提取
  - 当前会话
  - 输入区
  - 发送按钮
  - 当前会话文本消息
- `host seam` 负责：
  - `prepareOutgoing`
  - `sendGate`
  - checkpoint / dedupe / archive 收口

这条边界当前应视为冻结。

后续实现默认沿着这条线推进，除非真实页面观测结果证明它不足。
