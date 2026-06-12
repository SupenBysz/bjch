# 桌面客户端运行时定时器与 Observer 性能优化迭代方案 v1

整理时间：2026-06-12 Asia/Shanghai
状态：已锁定
适用范围：Windows 多账号场景下的桌面客户端 WhatsApp / Telegram BrowserView 注入运行时、Renderer 轮询、Main 进程高频处理链路
关联方案：

- `docs/desktop-runtime-performance-modularization-requirements-v1.md`
- `docs/desktop-single-port-incremental-performance-plan-v1.md`
- `docs/desktop-single-port-runtime-performance-optimization-plan-v1.md`

## 1. 背景

用户反馈 Windows 客户端卡顿。源码审阅显示，当前问题不是简单的“定时器数量过多”，而是注入运行时在多 BrowserView 场景下放大了非必要工作：

- 标签、客户资料、目标语言等低频业务数据，在部分路径中使用高频保护性重绘兜底一致性。
- WhatsApp / Telegram 的 DOM observer、probe、列表装饰、翻译 warmup 和 IPC/SQLite 链路混在一起，容易在滚动、切会话、平台 DOM 重建时叠加。
- 多账号、多 BrowserView 保活时，每个 WebContents 都执行一份注入运行时，开销按实例倍增。

本迭代目标是在不裁剪业务功能的前提下，移除非必要高频工作，把“持续猜测式补丁”改为“数据变化驱动 + DOM 结构变化定向补丁 + 有限兜底”。

## 2. 已核实现状

### 2.1 静态调用点

按实际调用/构造口径统计：

```text
setInterval: 16
setTimeout: 220
requestAnimationFrame: 38
new MutationObserver: 19
new ResizeObserver: 3
```

其中 `apps/desktop-main/src/local-plugin-artifacts.ts` 占主要部分：

```text
setInterval: 6
setTimeout: 136
requestAnimationFrame: 23
new MutationObserver: 14
new ResizeObserver: 1
```

### 2.2 已实锤高风险点

1. Telegram 客户资料/标签保护性补丁：
   - `apps/desktop-main/src/local-plugin-artifacts.ts:4923`
   - 数据应用后启动 3 秒内每 32ms 重绘一次。
   - 同时叠加多次 `setTimeout` 和 `document.body` 全局 `MutationObserver`。
   - observer 当前监听 `childList + subtree + characterData`。

2. Telegram DOM fallback 补丁：
   - `apps/desktop-main/src/local-plugin-artifacts.ts:8401`
   - 数据应用后启动 3 秒内每 32ms 重绘一次。
   - 同时启动 3 秒连续 `requestAnimationFrame(rerenderFrame)`。
   - 同时叠加多次 `setTimeout` 和 `document.body` 全局 `MutationObserver`。

3. WhatsApp 列表增强链路：
   - `apps/desktop-main/src/local-plugin-artifacts.ts:51616`
   - 列表 observer 已经限定到 `#pane-side`、chat list、archived list 等列表根，不是 body 全局。
   - 但当前仍监听 `characterData` 和多类 attributes，列表 mutation 后会触发装饰 immediate render、decoration refresh、fallback probe。

4. WhatsApp 常驻 probe：
   - `apps/desktop-main/src/local-plugin-artifacts.ts:51786`
   - 常驻 receive observation、fallback probe、unread probe。
   - `runProbe()` 内部还会顺手刷新 observer root、消息观察、列表装饰、翻译 warmup、编辑按钮等视觉任务。

5. Main 进程阻塞风险：
   - DOM runtime 通过 bridge 进入 main 后，会触发本地缓存、归档、翻译、客户资料、重粉等同步或批量链路。
   - 高频 DOM 工作和同步 SQLite/IPC 叠加时，Windows 上更容易出现全局 UI 卡顿。

## 3. 非目标

- 不删除标签、客户资料、目标语言、重粉、未读数、消息观察、翻译展示等业务功能。
- 不重写 WhatsApp / Telegram 注入运行时。
- 不在本阶段做完整插件拆包。
- 不在本阶段迁移全部 SQLite 到 Worker。
- 不改变 IPC channel、preload 暴露协议、持久化 key 和已发布接口契约。

## 4. 第一性原则

1. 数据没有变化，不请求、不扫描、不写 DOM。
2. DOM 没有重建，不做补丁。
3. 不在可见区域，不做视觉补丁。
4. 后台 BrowserView 保留数据完整性任务，暂停非关键视觉任务。
5. 高频兜底默认禁止，必须改为事件驱动和有限校验。
6. 所有视觉更新必须 rAF 合并，同一帧最多执行一次。
7. 已渲染一致的行必须通过 fingerprint 跳过 DOM 写入。
8. 所有优化必须可诊断、可灰度、可回滚。

## 5. 功能保留要求

必须完整保留：

- WhatsApp / Telegram 客户列表标签展示。
- 当前会话顶部标签展示。
- 客户资料编辑入口。
- 客户资料保存后实时更新。
- 目标语言 chip 更新。
- 重粉标识。
- WhatsApp / Telegram 未读数。
- 消息观察、归档、发送状态、翻译展示。
- 默认列表、归档列表、滚动、切会话后的标签恢复。
- 后台账号回到前台后的状态一致性。

允许优化但不得破坏：

- 标签和重粉从缓存恢复的顺序。
- 翻译展示 warmup 的触发频率。
- 未读数探测频率。
- fallback probe 对平台异常恢复的兜底能力。

明确移除：

- 标签/客户资料相关 32ms interval 保护性重绘。
- 保存后 3 秒连续 RAF 重绘。
- 标签补丁使用 `document.body` 全局 subtree observer。
- 会话列表标签恢复监听 `characterData`。
- 低优先级 fallback probe 默认触发大量视觉刷新；fallback probe 只保留必要数据探测和异常恢复触发。

## 6. 目标架构

### 6.1 数据变化驱动

保存客户资料、标签、目标语言后，统一进入显式刷新入口：

```text
业务保存成功
  -> 更新 decoration cache
  -> patch 当前会话 header
  -> patch 当前可见列表行
  -> 同账号缓存同步
  -> 120ms / 600ms 有限校验
```

不得再启动 32ms interval 或连续 RAF。

### 6.2 DOM 结构变化驱动

列表滚动、归档列表打开、平台虚拟列表重建时，只监听平台列表根节点：

- Telegram：左侧会话列表根。
- WhatsApp：`#pane-side`、chat list、archived list。

observer 策略：

- 默认只监听 `childList`。
- 不监听 `characterData`。
- attributes 仅在确实需要选中态或行身份变化时保留最小白名单。
- observer 回调只入队，不直接写 DOM。
- rAF 内合并执行一次可见行补丁。

### 6.3 行级 fingerprint

每个可见行渲染前计算签名：

```text
rowNodeId
conversationId / chatId / peerId
title
tagSignature
languageSignature
duplicateFanSignature
profileVersion
```

规则：

- 签名一致：跳过。
- 签名不一致：只更新该行。
- 节点不存在：等待列表 childList observer 发现后再补。
- 当前会话 header 使用独立 fingerprint，不依赖列表是否可见。

### 6.4 前后台分层

前台 BrowserView：

- 保留消息观察、未读、标签、重粉、翻译展示、客户资料入口。
- 视觉更新按事件和可见区执行。

后台 BrowserView：

- 保留登录态、未读数、必要消息观察和发送状态。
- 暂停标签装饰、重粉视觉补丁、翻译 warmup、列表视觉扫描。
- 回到前台后执行一次合并刷新。

## 7. P0 需求

### 7.1 移除 Telegram 高频保护性重绘

改动点：

- 删除 `local-plugin-artifacts.ts:4923` 附近的 32ms interval。
- 删除 `local-plugin-artifacts.ts:8401` 附近的 32ms interval。
- 删除 `local-plugin-artifacts.ts:8426` 附近的 3 秒连续 RAF。
- 保存后只保留即时更新、120ms 校验、600ms 校验。

验收：

- 源码中不再存在标签/客户资料保护性 `setInterval(..., 32)`。
- 保存客户资料或标签后，1 秒内当前 header 和可见列表行更新。
- Telegram 私聊、群组、搜索结果、归档/文件夹列表不出现标签集体消失。

### 7.2 收窄 Telegram 临时 observer

改动点：

- 两处补丁 observer 从 `document.body` 改成会话列表根。
- observer 只监听 `childList`。
- 找不到列表根时不挂 body 全局 observer，只执行有限校验。

验收：

- 标签补丁段不再出现 `document.body` + `subtree` + `characterData` 组合。
- 滚动和切会话时标签恢复正常。

### 7.3 收窄 WhatsApp 列表 observer

改动点：

- 保留列表根 observer，不改为 body。
- 默认只监听 `childList`。
- attributes 白名单仅保留必要行身份和选中态。
- 去掉列表装饰相关 `characterData`。
- `list_mutation` 优先触发可见行 rAF 补丁；只有 fingerprint 变化时才触发 decoration refresh。

验收：

- WhatsApp 标签、重粉、目标语言、编辑入口功能完整。
- WhatsApp 客户列表 hover、滚动、切会话无持续卡顿。
- 默认列表和归档列表行为一致。

### 7.4 补齐结构性测试

新增或更新测试：

- `apps/desktop-main/test/telegram-runtime-injection.test.js`
- `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
- `scripts/desktop-source-governance-scan.mjs`

测试要求：

- 禁止标签保护性 `setInterval(..., 32)` 回流。
- 禁止标签补丁段 body 全局 observer 回流。
- 禁止列表装饰 observer 监听 `characterData`。
- 允许低频健康检查和保存后有限 `setTimeout` 校验。

## 8. P1 需求

### 8.1 统一装饰刷新入口

建立平台内统一函数：

```text
scheduleConversationDecorationReconcile(reason, options)
```

能力：

- 合并同一帧内多个变化。
- 区分数据刷新、可见区补丁、header 补丁、低频校验。
- 支持 force，但 force 也必须 rAF 合并。
- 暴露 diagnostics reason。

### 8.2 拆分 probe 的数据任务和视觉任务

数据任务：

- 登录态。
- 会话快照。
- 未读数。
- 消息观察。
- 发送状态。

视觉任务：

- 标签 DOM 补丁。
- 重粉 badge。
- 翻译展示 slot。
- 客户资料按钮。
- 列表布局修补。

要求：

- fallback probe 默认只执行数据任务。
- 视觉任务只有在前台、可见、结构变化或业务数据变化时执行。
- 性能保护模式下跳过低优先级视觉任务。

### 8.3 诊断指标

注入运行时需要暴露：

- 当前注册 timer 数量。
- 当前 active observer 数量。
- 装饰刷新触发次数。
- 装饰刷新跳过次数。
- DOM patch 行数。
- 单次列表扫描耗时。
- 单次 DOM 写入耗时。
- probe 数据任务耗时。
- probe 视觉任务耗时。
- 前后台降级状态。

隐私要求：

- 不记录消息正文。
- 不记录手机号、客户名称、社交账号。
- 只记录平台、实例、原因码、数量、耗时、是否命中缓存。

## 9. P2 需求

### 9.1 Main 进程阻塞治理

- 高频 SQLite 查询迁移到 Worker 或子进程。
- 标签、客户资料、重粉、翻译状态查询批量化。
- 同一会话、同一语言、同一批消息的翻译解析请求单飞合并。
- 保留旧链路开关，异常时可回退。

### 9.2 Renderer 轮询降频

- runtime summary 从 2s 轮询改为事件驱动 + 10s 以上兜底。
- 窗口失焦、最小化、后台时暂停非关键轮询。
- quota countdown 保留，但避免触发大范围状态刷新。

### 9.3 插件运行时模块化

- 本迭代不要求完成拆包，但需要为后续拆包建立边界：
  - 核心层：bridge、登录态、会话基础事件、轻量诊断。
  - 客户列表增强：标签、重粉、目标语言、编辑入口。
  - 对话增强：翻译展示、消息观察、语音/媒体补齐。
  - 输入增强：译文预览、发送队列、快捷话术。

## 10. 开关与回滚

建议新增或复用开关：

```text
KT4_DESKTOP_RUNTIME_VISUAL_WORK_GATING
KT4_DESKTOP_LIST_OBSERVER_NARROWING
KT4_DESKTOP_DECORATION_RECONCILE_V2
KT4_DESKTOP_BACKGROUND_VISUAL_PAUSE
KT4_DESKTOP_PERF_DIAGNOSTICS
```

默认策略：

- 开发环境默认开启诊断。
- 正式环境先灰度开启 P0。
- 每个策略可单独关闭。
- 若标签或重粉出现回归，可关闭 reconcile v2 回退旧装饰链路，但不得恢复 32ms 高频 interval。

## 11. 验收场景

Windows 必测：

1. 单 WhatsApp 账号，客户列表快速滚动。
2. 多 WhatsApp 账号，后台账号保活，前台滚动和 hover。
3. 单 Telegram 账号，保存客户资料和标签。
4. Telegram 群组、私聊、搜索结果、文件夹/归档列表切换。
5. WhatsApp 归档列表打开、返回默认列表。
6. 修改目标语言后，当前会话 header 和可见列表 chip 更新。
7. 重粉标识刷新。
8. 新消息到达时，消息气泡不被标签/翻译/SQLite 阻塞。
9. 后台账号切回前台后，一次合并刷新恢复视觉状态。

量化验收：

- 空闲状态下无标签相关 32ms 重绘。
- 保存客户资料/标签后 1 秒内 header 和可见列表更新。
- 列表滚动时标签不集体消失、不闪烁。
- WhatsApp hover 和滚动 CPU 峰值下降。
- 性能诊断能定位装饰刷新次数、跳过次数和单次耗时。
- `npm run type-check:apps` 通过。
- `npm run test:desktop-main` 通过。
- `npm run scan:desktop-source-governance` 输出可解释，新增高频入口有说明。

## 12. 执行切片

### 12.1 第一切片：P0 高频保护性重绘移除

范围：

- Telegram 两处 32ms interval。
- Telegram fallback 连续 RAF。
- Telegram 临时 body observer 收窄。
- 结构性测试补齐。

完成条件：

- 自动化测试能阻止 32ms 保护性重绘回流。
- 标签、客户资料、目标语言保存后 1 秒内可见区域更新。
- 不涉及 WhatsApp probe 重构，降低首批回归面。

### 12.2 第二切片：WhatsApp 列表 observer 收窄

范围：

- WhatsApp 列表 observer 去除 `characterData`。
- attributes 白名单最小化。
- list mutation 先走 rAF 可见行补丁。
- diagnostics 增加 mutation record 数、patch 行数、skip 次数。

完成条件：

- WhatsApp 默认列表和归档列表标签、重粉、目标语言完整。
- hover、滚动、切会话期间没有持续视觉刷新风暴。

### 12.3 第三切片：统一 reconcile 与后台视觉降级

范围：

- 平台内统一 `scheduleConversationDecorationReconcile`。
- probe 数据任务和视觉任务拆分。
- 后台 BrowserView 暂停非关键视觉任务。
- 前台恢复执行一次合并刷新。

完成条件：

- 后台账号数据完整。
- 回前台后视觉状态一致。
- diagnostics 可解释每次 reconcile 的 reason、耗时、patch/skip 数。

### 12.4 第四切片：Main/Renderer 阻塞治理

范围：

- 高频 SQLite/IPC 查询批量化或 Worker 化。
- Renderer runtime summary 轮询降频。
- 插件运行时模块化边界准备。

完成条件：

- Windows 多账号空闲 CPU 和切换会话卡顿继续下降。
- 主进程慢操作日志能定位 SQLite、IPC、翻译、DOM 哪一段慢。

## 13. 锁定门禁

本方案进入执行前必须满足：

- 源码证据已核实，P0 目标定位明确。
- 明确不裁剪业务功能，所有保留功能列入验收。
- 每个阶段都有回滚开关或旧链路兜底。
- P0 不依赖大规模架构拆分。
- 自动化测试覆盖禁止项。

执行中每个切片完成后必须重新审阅：

- 是否引入新的小于 1000ms 无条件 interval。
- 是否新增 body 全局 observer。
- 是否新增列表 `characterData` observer。
- 是否新增无 fingerprint 的重复 DOM 写入。
- 是否让后台 BrowserView 执行非关键视觉任务。
- 是否影响标签、重粉、目标语言、客户资料、未读、消息观察、翻译展示。

以上检查全部通过后，当前切片才允许锁定。

## 14. 风险与处理

### 14.1 平台 DOM 选择器失效

风险：Telegram 或 WhatsApp 改版导致列表根解析失败。

处理：

- 找不到列表根时不挂 body 全局 observer。
- 退化为保存后有限校验和用户触发刷新。
- diagnostics 记录 `list_root_missing`。

### 14.2 标签短暂不一致

风险：取消高频重绘后，平台 DOM 重建可能短时间覆盖标签。

处理：

- 保存后 120ms / 600ms 校验。
- 列表 childList observer 定向补丁新节点。
- 当前会话 header 独立更新。

### 14.3 后台降级导致回前台慢一拍

风险：后台暂停视觉任务后，切回前台需要刷新。

处理：

- `visibilitychange` / BrowserView 激活时执行一次合并刷新。
- 不做多次 bootstrap timeout。
- diagnostics 记录 `foreground_reconcile`。

### 14.4 旧逻辑依赖 probe 顺手刷新

风险：拆分 probe 后，某些视觉状态不再被 fallback probe 修复。

处理：

- P1 拆分前先补 diagnostics。
- 每个视觉任务必须有明确事件源：数据变更、列表结构变更、会话切换、前台恢复。
- 保留低频健康检查，但只在空闲和前台执行。

## 15. 锁定结论

本方案锁定以下方向：

1. 不裁剪业务功能。
2. P0 先移除 Telegram 两处 32ms 保护性重绘和连续 RAF。
3. P0 收窄 Telegram/WhatsApp 列表 observer，禁止列表装饰监听 `characterData`。
4. P1 建立统一装饰 reconcile 入口，拆分 probe 的数据任务和视觉任务。
5. P2 再推进 main 进程阻塞治理、renderer 轮询降频和运行时模块化。

本方案不再讨论是否保留 32ms 保护性重绘：结论为不保留。功能完整性通过显式业务事件、列表结构 observer、行级 fingerprint 和有限校验保障。

## 16. 审阅记录

- 2026-06-12：完成源码核实。确认两处 32ms 高频重绘位于 Telegram adapter 路径；WhatsApp 无对应 32ms interval，优化重点是列表 observer/probe 触发源收敛。
- 2026-06-12：完成需求锁定。P0 聚焦可快速验证、可回滚、低业务侵入的非必要工作移除；P1/P2 分别处理调度架构和主进程阻塞。
- 2026-06-12：第一轮审阅补齐 fallback probe 边界、执行切片和锁定门禁。结论：方案可锁定。
- 2026-06-12：P0 第一轮实现完成。已移除 Telegram 两处 32ms 保护性重绘和 fallback 连续 RAF；Telegram 临时补丁 observer 改为列表根 childList observer；WhatsApp 列表 observer 去除 `characterData` 并收窄 attributeFilter；补齐结构性回归测试和 `high-frequency-32ms-interval` 治理扫描指标。`npm run test:desktop-main`、`npm run type-check:apps`、`npm run scan:desktop-source-governance -- --json` 通过。
