# Runtime Injection Minimal Slice

> 注意：
> 这份文档只保留为旧基线能力切片参考，不再作为 `post-P8` 新版插件体系的正式协议来源。
> 新版专用插件体系以以下文档为准：
> - [Plugin Manifest V1](plugin-manifest-v1.md)
> - [Plugin Capability API V1](plugin-capability-api-v1.md)
> - [Plugin Resolve And Debug Override V1](plugin-resolve-debug-override-v1.md)

## 目标

在 `P0-P6 baseline` 完成后，冻结 `kt3-desktop` 下一阶段的最小 DOM/runtime 注入切片，作为 `Telegram / WhatsApp / LINE` 三个平台后续真正接入页面运行时的共同基线。

这份文档只定义：
- 先做哪些注入能力
- 哪些旧逻辑允许提取
- 哪些旧逻辑禁止直接搬运

当前进度：
- Telegram minimal runtime injection descriptor 已落到代码。
- WhatsApp minimal runtime injection descriptor 已落到代码。
- LINE minimal runtime injection descriptor 已落到代码。
- 三平台的 checkpoint / dedupe 已收成统一模型。
- debug-agent 已能输出 expected / covered / missing injection diagnostics。
- `P8-01` 已冻结真实实施顺序：
  - 先 Telegram
  - 再 WhatsApp
  - LINE 延后到 Telegram / WhatsApp 真注入后再决定实现时点
- `P8-02` 已把 Telegram 推进到新 runtime bridge + hidden fixture 的真实注入链，不迁移旧平台大脚本。

这份文档不定义：
- 全量平台功能迁移
- 大而全的旧插件脚本兼容层
- 完整联系人、媒体、群组、富文本等高级能力

## 总体原则

1. 不整文件搬运旧 `kt-desktop` 插件脚本。
2. 先打通最小事实流，不先补 UI 增强和历史业务辅助功能。
3. 先保证统一事件模型成立，再补复杂平台能力。
4. runtime 注入只负责平台页面识别和事实采集，不负责翻译、风控、私有化直连、代理决策。
5. 发送前拦截必须统一挂到宿主 `send gate`，不允许平台插件自行决定策略。

## 统一最小切片

三个平台的最小切片统一收成 5 个能力点：

1. `auth/session detect`
- 检测是否已登录
- 检测当前账号快照
- 检测当前活动会话

2. `input runtime seam`
- 找到输入框 DOM
- 识别输入变化
- 识别用户真实发送动作

3. `send gate hook`
- 用户触发发送前，先构造 `message.outgoing.draft`
- 交给宿主 `requestSendGate`
- `allowed=true` 才允许平台真正发送

4. `message observe`
- 观察当前会话消息列表
- 只采集最基础的文本消息事实
- 生成标准 `message.incoming / message.outgoing.sent`

5. `session message checkpoint`
- 针对当前活动会话保存最小游标
- 避免重复把同一批消息不断重新映射为事件

## 统一非目标

这一阶段明确不做：
- 联系人全量同步
- 群组成员采集
- 富媒体消息下载/上传
- 回复链、引用链、reaction、已读状态高级语义
- 平台 UI 增强按钮、备注、右侧装饰、历史兼容样式
- 旧插件中的复杂编辑器注入

## 平台最小切片定义

### Telegram

#### 允许提取的旧适配面

从旧 `TelegramKT-Alpha` 里，只允许参考这些能力面：
- 输入框变化监听
- `chat.input.sendMessage` 发送前 Hook
- 当前会话消息列表基础扫描

直接证据：
- 输入框与预览变更监听在
  - `/Volumes/AiWorkSpace/KT/okt/kt-desktop/electron/main/plugins/TelegramKT-Alpha/script.js`
  - `watchInit`
- 发送前拦截 Hook 在
  - 同文件 `chat.input.sendMessage` 包装段

#### 最小切片

Telegram 注入第一阶段只做：
- 从运行时拿到 `appImManager.chat.peerId`
- 检测 `appImManager.chat.input.messageInput`
- Hook `appImManager.chat.input.sendMessage`
- 发送前构造 `message.outgoing.draft`
- 读取当前会话最末一批基础文本消息
- 映射成标准 conversation events

#### 暂不做

- media/API 发送
- reply wrapper 复杂解析
- 备注/编辑按钮/UI 注入
- 左侧会话列表 remark 和头像增强

### WhatsApp

#### 允许提取的旧适配面

从旧 `WhatsAppKT-Alpha` 里，只允许参考这些能力面：
- 输入框 `contenteditable` / lexical editor 定位
- `keydown/input/paste/composition` 监听
- `MutationObserver` 观察主消息区

直接证据：
- 输入监听和发送拦截在
  - `/Volumes/AiWorkSpace/KT/okt/kt-desktop/electron/main/plugins/WhatsAppKT-Alpha/script.js`
  - `onOpenRight`
- 消息区观察在
  - 同文件 `watchMsg.observe(...)`

#### 最小切片

WhatsApp 注入第一阶段只做：
- 找到发送输入区域
- 识别真实点击发送/回车发送
- 发送前构造 `message.outgoing.draft`
- 经宿主 `send gate` 决定是否继续
- 观察当前聊天消息区最基础的文本消息
- 映射成标准 incoming/outgoing sent 事件

#### 暂不做

- moduleRaid/WWebJS 大量能力提取
- 媒体上传/下载
- 群组/业务号高级对象
- 旧 UI 工具条、翻译预览 DOM 增强

### LINE

#### 允许提取的旧适配面

从旧 `LineKT-Alpha` 里，只允许参考这些能力面：
- `textarea-ex` / shadowRoot 输入框定位
- Enter 发送拦截
- `.message_list` MutationObserver
- 当前活动聊天 `data-mid` 识别

直接证据：
- 输入与发送拦截在
  - `/Volumes/AiWorkSpace/KT/okt/kt-desktop/electron/main/plugins/LineKT-Alpha/script.js`
  - `onOpenRight`
- 消息区监听在
  - 同文件 `listenMsgList`

#### 最小切片

LINE 注入第一阶段只做：
- 定位 `textarea-ex` 输入区域
- 获取当前活动 `data-mid`
- 用户按 Enter 发送前构造 `message.outgoing.draft`
- 经宿主 `send gate` 决定是否放行
- 观察 `.message_list` 增量变化
- 采集基础文本消息事实

#### 暂不做

- 备注和头像修饰
- 分割栏、预览嵌入、编辑按钮
- 好友列表批量扫描
- 复杂页面结构增强

## 宿主与插件边界

### 平台插件负责

- DOM/runtime 定位
- 登录态识别
- 当前账号快照
- 当前会话识别
- 输入框与发送动作识别
- 消息列表最小事实采集

### 宿主负责

- 统一事件模型
- translation
- private sync
- risk intent
- notification intent
- send gate policy
- proxy routing
- debug agent

## 事件落点

第一阶段平台注入只需要稳定产出这些事件：
- `message.incoming`
- `message.outgoing.draft`
- `message.outgoing.preflight`
- `message.outgoing.sent`
- `message.deleted` 可后置，不作为第一阶段阻塞

只要这四类事件稳定，下面这些能力就都能挂上：
- translation
- private mirror
- risk / notification intent
- send block

## 推荐实施顺序

先按平台统一拆成三段，而不是一次做完一个平台全量功能。

### Slice A：auth/session detect
- 登录状态
- 当前账号
- 当前会话

### Slice B：send gate seam
- 输入框
- 发送动作
- `message.outgoing.draft`
- 宿主放行/阻断

### Slice C：message observer
- 消息区 observer
- 最基础文本消息映射
- current conversation checkpoint

### Slice D：unified checkpoint / dedupe
- 按 `platform + accountId + conversationId` 统一分区
- 按 `messageId / clientMessageId / eventId` 统一 dedupe key
- 先在 `conversation-pipeline` 内维护最小 checkpoint snapshot
- 不在这一阶段引入真实持久化或历史补偿

## 下一阶段建议

当前已进入 `P8 Runtime injection implementation`：

- `P8-01` 冻结实施顺序
- `P8-02` Telegram actual runtime injection 已完成
- `P8-03` 落 WhatsApp actual runtime injection
- `P8-04` 根据 Telegram / WhatsApp 结果决定 LINE descriptor 是否进入实现

具体顺序见：
- [runtime-injection-implementation-plan.md](runtime-injection-implementation-plan.md)

## 结论

下一阶段不是“重写旧插件脚本”，而是：
- 只提取登录、输入、发送、消息观察这四类最小运行时能力
- 先让三个平台都跑在同一条 `conversation pipeline + send gate + translation + private sync` 模型上
- 再决定是否扩更深的平台特性
