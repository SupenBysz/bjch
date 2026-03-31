# Telegram Adapter Signal Source Analysis V1

## 目标

冻结 `kt3-desktop` 新版 `telegram-adapter` 第一阶段只读能力的**来源边界**，明确：

- 哪些能力应长期优先依赖 transport tap / mirror bus
- 哪些能力必须依赖 DOM probe
- 哪些能力当前应明确后置，不进入第一阶段

这份文档的作用是：

- 防止后续实现重新回到“哪里都抓一点”的混合模式
- 为 `telegram-adapter` 的 probe layer / state reducer / emitter layer 提供清晰边界
- 为后续是否引入 `responsePatch` 提供决策门槛

## 适用范围

只适用于 `kt3-desktop` 新版专用插件体系中的 `telegram-adapter`。

当前正式目标页面固定为：

- `https://web.telegram.org/a`

原因：

- 实际运行中，`https://web.telegram.org/` 在登录后会落到 `/a`
- `/a` 对应的开源参考线是：
  - `Ajaxy/telegram-tt`
  - `TelegramOrg/Telegram-web-z`
- 根路径 `/` 对应的旧 `webogram` 只作为历史入口参考，不再作为新版 `telegram-adapter` 的主适配目标

不适用于：

- 旧 `kt-desktop` runtime
- 旧 `TelegramKT-Alpha` 脚本迁移
- 旧 `sendToHost` 风格兼容

旧脚本只作为：

- 平台行为参考
- 适配难点参考
- 验收覆盖面参考

## 核心原则

1. 能从 transport/state 层稳定获得的事实，不回退到 DOM 作为主来源。
2. DOM probe 只负责 UI 本地状态和最后一公里能力。
3. 第一阶段先做只读识别，不做发送动作和复杂页面操控。
4. `responsePatch` 不是默认手段，只有在 transport + DOM 都无法稳定满足时才评估。
5. 所有观测结果都应带：
   - `source`
   - `confidence`
   - `observedAt`
   - 必要时带 `sourceRuleIds`

## 当前已具备的信号来源

### Transport

当前本地 Telegram runtime 已经开始从 transport tap 派生：

- `auth.signal`
- `identity.signal`

覆盖通道：

- `fetch`
- `xhr`
- `ws`

### DOM

当前本地 Telegram runtime 已经开始从 DOM probe 派生：

- `session_snapshot`
- `input_ready`

### Host 侧观测

当前 host runtime 已能在调试面板中展示：

- 登录态
- 身份
- 当前会话
- 输入区可用性

并带来源与置信度。

## `/a` 源码锚点

为了避免后续继续靠 DOM 猜测，这里冻结 `/a` 的第一批源码锚点。

参考仓库：

- `/a` 上游参考：`Ajaxy/telegram-tt`
- `/a` 官方 fork 参考：`TelegramOrg/Telegram-web-z`

当前以 `Telegram-web-z` 源码为直接锚点，后续实现默认优先对齐这组状态层和组件层。

### 登录态

源码锚点：

- `src/components/auth/Auth.tsx`
- `src/api/gramjs/methods/auth.ts`
- `src/global/actions/apiUpdaters/initial.ts`
- `src/index.tsx`

关键事实：

- `global.auth.state` 是 `/a` 登录态的权威入口
- 已确认状态包含：
  - `authorizationStateWaitPhoneNumber`
  - `authorizationStateWaitCode`
  - `authorizationStateWaitPassword`
  - `authorizationStateWaitQrCode`
  - `authorizationStateReady`

结论：

- 登录态长期主来源仍然是 `transport/state`
- DOM 登录页结构只作为弱校验，不作为主判定

### 当前账号身份

源码锚点：

- `src/api/gramjs/methods/auth.ts`
- `src/global/actions/apiUpdaters/initial.ts`
- `src/global/actions/api/settings.ts`

关键事实：

- `updateCurrentUser` 会把：
  - `currentUser`
  - `currentUserFullInfo`
  回写到全局状态
- `global.currentUserId` 是稳定的当前账号锚点
- 当前账号资料会进入：
  - `global.users.byId[currentUserId]`
  - `global.fullInfo?.users` 对应条目

结论：

- 名称、用户名、手机号、头像等身份字段优先从 `transport/state` 归并
- 不依赖 DOM 头像或标题文本作为权威来源

### 当前会话

源码锚点：

- `src/global/selectors/messages.ts`
- `src/util/routing.ts`

关键事实：

- `/a` 当前会话权威入口是 `selectCurrentMessageList(global, tabId)`
- `messageLists[messageLists.length - 1]` 代表当前 message list
- 其中直接包含：
  - `chatId`
  - `threadId`
- `selectCurrentChat(...)` 再从 `chatId` 解析当前 chat

结论：

- 当前会话优先级应调整为：
  - `runtime state` 优先
  - `DOM selected item` 作为 fallback
- 这比旧的纯 DOM `selected dialog` 识别更稳

### 输入区可用性

源码锚点：

- `src/components/middle/composer/MessageInput.tsx`
- `src/components/middle/MiddleColumn.tsx`

关键事实：

- 输入核心组件是 `MessageInput`
- 输入 DOM 明确包含：
  - `contentEditable`
  - `role=\"textbox\"`
- 中区还会根据 `canPost`、限制态、订阅态等决定是否展示 composer 或替代按钮

结论：

- 输入区可用性仍然主要依赖 `DOM`
- 但 probe 应优先围绕：
  - `MessageInput`
  - `role=\"textbox\"`
  - `contenteditable`
  - `canPost/no-composer` 相关结构
  而不是泛化 textarea 猜测

## 能力来源矩阵

| 能力 | 主来源 | 备来源 | 结论 |
| --- | --- | --- | --- |
| 登录态识别 | transport | runtime | 长期优先 transport |
| 当前账号身份 | transport | runtime / 局部 DOM | 长期优先 transport |
| 当前会话识别 | DOM | 无可靠 transport 等价物 | 必须依赖 DOM |
| 输入区可用性识别 | DOM | 无 | 必须依赖 DOM |

## 逐项结论

### 1. 登录态识别

#### 推荐主来源

- `transport`

#### 原因

- 登录态本质上是应用状态，不是视觉状态。
- Transport 层拿到的是更接近真实业务状态的信号，不容易被页面结构改版打断。
- DOM 页面对：
  - 二维码页
  - 验证码页
  - 二次验证页
  - 已登录首页
  的结构区分，后续很容易因为 UI 改版而失效。

#### 允许的备来源

- `runtime`

这里的 `runtime` 代表：

- 页面内已有的状态归并结果
- 来自 transport reducer 的二次解释

#### 不建议作为主来源

- DOM selector

DOM 只可作为：

- 调试佐证
- transport 信号缺失时的临时弱判定

不能作为长期主来源。

#### 第一阶段要求

- 必须输出标准 `auth_state`
- 必须带 `source = transport | runtime`
- 必须带 `confidence`

### 2. 当前账号身份提取

#### 推荐主来源

- `transport`

#### 目标字段

- `displayName`
- `uid` 或稳定标识
- `avatarUrl`（如果 transport 可稳定拿到）

#### 原因

- 名称、UID、账号上下文本质也是应用状态。
- 如果从 transport/state 层拿到，长期抗 UI 改版能力更强。
- `uid` 这类稳定标识，原则上不应依赖 DOM 文本抽取。

#### 允许的备来源

- `runtime`
- 局部 DOM，仅限：
  - 头像视觉资源
  - displayName 的非权威补充展示

#### 约束

- `uid`/稳定标识优先级必须高于头像。
- 如果 transport 侧拿不到稳定 `uid`，第一阶段允许先只产出：
  - `displayName`
  - `accountId`
  - `avatarUrl`
  但要明确标记为 `identity partial`。

#### 第一阶段要求

- 身份输出必须区分：
  - `authoritative fields`
  - `supplemental fields`
- `uid` 如来源非 transport，要显式降低 `confidence`

### 3. 当前会话识别

#### 推荐主来源

- `DOM`

#### 原因

- “当前选中的是哪一个会话”通常是前端本地 UI 状态。
- 即使 transport 能提供会话摘要，也不天然等于“当前用户眼前打开的会话”。
- 这个能力天然是 DOM 范畴，不应勉强从 transport 反推。

#### transport 能做什么

- 补充会话摘要
- 补充 unread / message stream
- 不能替代“当前选中会话”判断

#### 第一阶段要求

- 输出 `session_snapshot`
- 至少包含：
  - `conversationId`
  - `title`
  - `kind`
  - `peerId`（如果可得）
- `source` 固定标记为 `dom`

### 4. 输入区可用性识别

#### 推荐主来源

- `DOM`

#### 原因

- 输入区是否存在、是否禁用、是否在当前上下文可发送，这是典型 UI 层状态。
- transport 层没有可靠等价物。
- 后续发送动作也必然依赖输入区 DOM / editor seam。

#### 第一阶段要求

- 输出 `input_ready`
- 至少包含：
  - `isReady`
  - `selector`
  - `inputKind`
- `source` 固定标记为 `dom`

## 当前明确后置的能力

第一阶段不做：

- 发送动作执行
- 输入框深层编辑器操控
- 消息发送成功/失败的强确认
- 联系人全量扫描
- 群组成员抽取
- 富媒体处理
- `responsePatch`

理由：

- 这些能力会显著增加 DOM 耦合或平台内部对象耦合。
- 在只读识别链还没稳定之前继续推进，维护性会很差。

## 对 `responsePatch` 的决策门槛

只有同时满足以下条件之一，才进入 `responsePatch` 评估：

1. 登录态和身份在 transport + runtime 路径下长期无法稳定识别
2. 稳定 `uid` 无法从 transport/state 层拿到
3. 当前会话或输入区能力仅靠 DOM 无法稳定识别
4. 需要的平台信号只存在于受保护资源，且 DOM/transport 都无法覆盖

在这些门槛没有满足前：

- 不引入 `responsePatch`
- 不引入内部对象 hook 作为第一优先级

## 推荐的实现顺序

### Step 1

固化 transport 派生链：

- `auth.signal`
- `identity.signal`

目标：

- 让登录态和身份识别尽量不依赖 DOM

### Step 2

固化 DOM probe：

- `session_snapshot`
- `input_ready`

目标：

- 让 UI 本地状态有独立稳定来源

### Step 3

把四类状态统一进 host runtime 观测模型：

- 值
- 来源
- 置信度
- 时间

### Step 4

基于调试面板观察结果，再决定：

- 哪些 transport 规则要增强
- 哪些 DOM probe 要增强
- 是否需要进入 `responsePatch`

## 当前结论

`telegram-adapter` 第一阶段的最优结构是：

- `transport` 负责：
  - 登录态
  - 账号身份
- `DOM` 负责：
  - 当前会话
  - 输入区可用性

这个边界在当前阶段应视为冻结。

后续实现默认沿着这条线推进，除非新的观测结果证明它不足。
