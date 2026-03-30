# Runtime Injection Implementation Plan

> 注意：
> 这份文档只保留为 `P8` 之前/之中的运行时注入基线参考。
> `post-P8` 新版专用插件体系以以下文档为准：
> - [Plugin Manifest V1](plugin-manifest-v1.md)
> - [Plugin Capability API V1](plugin-capability-api-v1.md)
> - [Plugin Resolve And Debug Override V1](plugin-resolve-debug-override-v1.md)

## 目标

在 `P7 Runtime injection discovery` 完成后，冻结 `P8 Runtime injection implementation` 的真实落地顺序，避免同时开三个平台的 DOM/runtime 注入导致范围失控。

这份文档只定义：
- 平台实现顺序
- 每个平台第一条真实注入要做的切片
- 明确延后项

这份文档不定义：
- 完整平台插件重写
- 富媒体、联系人、群组等高级能力
- 旧 `kt-desktop` 大脚本的整段迁移

## 冻结后的实现顺序

1. `Telegram`
2. `WhatsApp`
3. `LINE` 先继续保留 descriptor/host seam 基线，等 Telegram / WhatsApp 真实注入稳定后再决定是否立即实现

原因：
- Telegram 旧项目业务链最完整，适合作为第一条真实注入落点
- WhatsApp 第二，能复用 Telegram 已验证的 send gate / pipeline / private sync seam
- LINE 当前已有 contract、host seam 和第一条闭环，但不应该在 Telegram / WhatsApp 真注入前抢范围

## P8-02：Telegram actual runtime injection

第一条真实实现只做 5 个切片：

1. `auth/session detect`
- 登录状态
- 当前账号快照
- 当前活动会话

2. `input runtime seam`
- 输入框定位
- 输入内容观察
- 真实发送动作识别

3. `send gate hook`
- 构造 `message.outgoing.draft`
- 调宿主 `requestSendGate`
- `allowed=true` 才允许继续发送

4. `message observe`
- 当前会话基础文本消息观察
- 映射为标准 `message.incoming / message.outgoing.sent`

5. `session checkpoint`
- 保存当前活动会话最小游标
- 接入统一 checkpoint / dedupe

明确不做：
- 富媒体
- 回复链/引用链
- UI 增强
- 复杂编辑器增强

当前已落地：
- `native-design` runtime injection controller
- preload `kt3RuntimeBridge`
- hidden Telegram fixture runtime window
- signal / send gate / log IPC
- 动态 runtime summary 和 debug-agent 注入状态

当前仍未落地：
- 真实 Telegram 平台页面接入
- `appImManager` 等真实页面对象对接
- 真实账号环境下的消息采集/发送验证

## P8-03：WhatsApp actual runtime injection

只有在 Telegram 至少完成以下两项后才开始：
- `send gate hook`
- `message observe`

WhatsApp 第一条真实实现仍然只做 5 个切片：
- `auth/session detect`
- `input runtime seam`
- `send gate hook`
- `message observe`
- `session checkpoint`

实现策略：
- 复用 Telegram 已验证的宿主 seam
- 不复制旧 `WhatsAppKT-Alpha` 的整段能力
- 不抢先做 moduleRaid/WWebJS 高级能力
- 同样不迁移旧平台大脚本，只实现新的 runtime bridge/injection framework

当前已落地：
- `native-design` runtime injection controller
- hidden WhatsApp fixture runtime window
- `contenteditable` 输入 seam
- signal / send gate / log IPC
- 动态 runtime summary 和 debug-agent 注入状态

## P8-04：LINE 决策结论

LINE 当前保留：
- contract
- manifest
- host seam
- first runtime loop closure
- runtime injection descriptor

P8-04 实际结论：
- Telegram / WhatsApp 已在新 bridge 上完成 actual runtime injection baseline
- LINE 不在 `P8` 继续进入真实 runtime 注入
- LINE 继续只保留：
  - descriptor
  - host seam
  - first runtime loop closure
- `P8` 到此收口，post-`P8` 的平台真实注入顺序等待新的插件脚本方案冻结后再定义

## 范围控制

P8 明确不做：
- 三平台同时并行真实注入
- 旧插件大脚本整体搬迁
- 联系人、媒体、群组等高级对象
- 平台 UI 增强
- 与 React 壳无关的页面能力扩展

## 交付标准

`P8-02` 完成标准：
- Telegram 真实注入落地
- send gate 真正挂到平台发送动作
- message observe 真正产出标准事件
- runtime summary 和 debug-agent 能看到真实状态

`P8-03` 完成标准：
- WhatsApp 达到同样标准

`P8-04` 完成标准：
- 对 LINE 是否进入真实实现给出明确结论
- 明确 `P8` 是否到此收口

当前结果：
- `P8` 已收口
- Telegram / WhatsApp 已完成 actual runtime injection baseline
- LINE 留待下一阶段按新插件脚本方案再决策
