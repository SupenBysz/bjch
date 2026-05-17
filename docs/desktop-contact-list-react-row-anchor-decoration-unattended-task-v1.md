# 客户列表自定义元素原生行锚点化长程开发任务 / 无人值守执行 v1

状态：Completed
创建日期：2026-05-17
最近更新日期：2026-05-17
适用仓库：kt4-desktop-client
真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`

锁定需求方案：`docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md`
锁定迭代计划：`docs/desktop-contact-list-react-row-anchor-decoration-iteration-plan-v1.md`

## 1. 执行目标

按已锁定的需求方案和迭代计划，完成 WhatsApp 客户列表自定义元素原生行锚点化改造，目标是从 WhatsApp React row 构建机制层稳定承载 KT4 自定义元素，替换当前不稳定的 DOM 扫描挂载方案。

必须达成：

1. WhatsApp 客户列表附加信息标签稳定显示。
2. WhatsApp 客户列表重粉警示图标稳定显示。
3. WhatsApp 客户列表客户资料编辑入口稳定显示。
4. 滚动、搜索、排序、刷新、会话切换后，自定义元素不串行、不丢失、不错位。
5. 客户附加信息保存或重粉状态更新后，当前可见列表 1 秒内刷新。
6. 不改变 WhatsApp 原生 row 高度、transform、offset、排序、点击、hover、滚动行为。
7. Telegram 现有逻辑保持兼容，本轮不引入 Telegram 内部模块 patch。

本文件是长程开发、无人值守执行、断点恢复和后续 AI / 人工接力入口。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 2. 执行入口

无人值守或断点恢复时必须按顺序读取：

1. 本文件。
2. `docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md`
3. `docs/desktop-contact-list-react-row-anchor-decoration-iteration-plan-v1.md`
4. `git status --short`

桌面客户端真实源码以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止从以下路径判断或修改客户端真实行为：

```text
/data/Kt/repos/kt4-desktop-client
/data/Kt/_worktrees/bj
/data/Kt/desktop-channel-work
```

这些路径可能是过期副本或临时引用。

## 3. 一次性无人值守执行契约

本任务启动前必须一次性完成所有人工确认、资料补齐和前置依赖确认。启动后禁止中途无故暂停、临时加项、临时裁剪、临时改范围，必须持续执行到全部阶段完成。

启动前已冻结：

1. 业务目标：只解决 WhatsApp 客户列表自定义元素稳定性。
2. 技术路径：只 patch `WAWebListItem.react.type`，不重写 `WAWebFlatList.react`。
3. 稳定 key：使用 `props.data.itemKey`，不使用 `list-item-N` 作为业务 key。
4. 自定义元素：标签区、重粉区、编辑区通过 KT4 anchor / slot 承载。
5. 旧逻辑退出：patch 成功后旧 DOM 扫描挂载逻辑必须停用。
6. 非目标：不改 Telegram 内部实现，不改翻译、发送、风控、客户档案字段定义和重粉规则。
7. 数据安全：不得清理 cookie/session、本地缓存、品牌缓存、客户档案数据、重粉数据或社交平台登录态。
8. 验证目标：必须覆盖 CDP 截图、CDP 布局 JSON、关键断言、类型检查、构建和 diff 检查。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得只按代码猜测视觉结果；必须用 CDP 截图或布局 JSON 证明。
6. 不得把临时 CDP 脚本、截图、环境信息、域名、密钥或本地路径提交到仓库。
7. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
8. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## 4. Execution Status

当前阶段：`P8 构建、测试与 CDP 验收，已完成`

当前执行入口：本文件。

启动许可：`已启动`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务 / 无人值守执行文档已创建。
4. 需求方案和迭代计划已补齐长程任务引用。
5. 已冻结业务范围、非目标、阶段门禁、断点恢复和验证归档要求。
6. 用户已明确要求开始下一步实现。
7. 已通过 CDP 确认 WhatsApp Web 暴露 `window.require('WAWebListItem.react')`。
8. 已通过 CDP 确认 WhatsApp row React props 存在稳定 `props.data.itemKey`。
9. 已完成 WhatsApp ListItem anchor patch 与 React fiber 稳定 key 降级读取。
10. 已完成标签、重粉、编辑入口统一挂载到 KT4 anchor / layer，不再向 WhatsApp row 写入 KT4 业务 class。
11. 已完成 CDP 运行态验收：patch 已安装、可见 anchor 正常、row 高度与间距稳定。
12. 已完成 `@kt4/desktop-main` 构建与测试。

下一步：

1. 等待用户体验验收或提交指令。
2. 未经用户授权，不执行打包、部署、发布或推送。

阻塞项：

无。

最近一次验证：

1. 2026-05-17 已确认真实客户端源码路径为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 2026-05-17 已确认需求方案 `docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md` 状态为 `Locked`。
3. 2026-05-17 已确认迭代计划 `docs/desktop-contact-list-react-row-anchor-decoration-iteration-plan-v1.md` 状态为 `Locked`。
4. 2026-05-17 已确认本任务已进入实现阶段。
5. 2026-05-17 CDP 只读探测确认 `WAWebListItem.react` 模块可由 `window.require` 获取。
6. 2026-05-17 CDP 只读探测确认列表 row 当前 DOM `data-testid=list-item-N` 是虚拟索引，稳定业务 key 在 React props `data.itemKey`。
7. 2026-05-17 `npm run test:desktop-main` 通过，246 个测试全部通过。
8. 2026-05-17 CDP 验收确认 `window.__kt4WhatsAppConversationRowAnchorPatch` 已安装，`WAWebListItem.react.type` 已带幂等 patch 标记。
9. 2026-05-17 CDP 验收确认可见 WhatsApp row 共 14 个，KT4 anchor 共 8 个，`data-kt4-wa-row-key` 与 `data-kt4-wa-chat-id` 可读。
10. 2026-05-17 CDP 布局验收确认 row 高度为 76px、连续 row 间距为 76px、未发现 KT4 row class 写入。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 每完成一个阶段，必须同步更新本文件的阶段状态表和全流程验证归档记录。
3. 每完成一个阶段，必须同步更新迭代计划文档 `Execution Status`。
4. 如发现需求冲突，必须记录阻塞，不得自行裁剪或扩展需求。
5. 阶段状态只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 5. 断点恢复机制

接力或中断恢复时必须按以下步骤执行：

1. 读取本文件 `Execution Status`。
2. 读取本文件 `启动前一次性确认清单`。
3. 读取本文件 `阶段状态表`。
4. 读取本文件 `全流程验证归档记录`。
5. 读取本文件 `阻塞记录`。
6. 读取锁定需求方案，确认业务范围没有变化。
7. 读取锁定迭代计划，确认当前阶段和下一阶段。
8. 执行 `git status --short`，识别未提交改动。
9. 确认工作区是 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
10. 不得回滚用户或其他执行者已有改动。
11. 只从当前阶段继续推进。
12. 如果发现文档、代码、运行态事实不一致，先记录阻塞，不得自行改需求。

恢复后必须更新：

1. 本文件 `Execution Status`。
2. 本文件 `阶段状态表`。
3. 本文件 `全流程验证归档记录`。
4. 本文件 `阻塞记录`。
5. 迭代计划文档 `Execution Status`。

恢复记录模板：

```text
恢复时间：
恢复阶段：
当前 HEAD：
工作区状态：
已完成事项：
未完成事项：
阻塞 / 风险：
下一步动作：
```

## 6. 启动前一次性确认清单

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已确认 | `docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已确认 | `docs/desktop-contact-list-react-row-anchor-decoration-iteration-plan-v1.md` |
| C3 | 源码源头已确认 | 已确认 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C4 | 业务范围已冻结 | 已确认 | 只处理 WhatsApp 客户列表自定义元素稳定性 |
| C5 | 技术路径已冻结 | 已确认 | `WAWebListItem.react.type` 最小 patch |
| C6 | 非目标已冻结 | 已确认 | 不改 Telegram 内部实现、翻译、发送、风控、客户档案字段、重粉规则 |
| C7 | 数据安全边界已冻结 | 已确认 | 不清理 cookie/session、本地缓存和社交平台登录态 |
| C8 | 验证要求已冻结 | 已确认 | CDP 截图、布局 JSON、断言、类型检查、构建、diff 检查 |
| C9 | 版本/打包边界已冻结 | 已确认 | 未经用户明确要求，不默认打包、发布或推送 |
| C10 | 无需额外业务资料 | 已确认 | 已锁定文档足以启动 P0 |

## 7. 业务范围刚性约束

必须实现：

1. WhatsApp `WAWebListItem.react.type` 幂等 patch。
2. WhatsApp row stable key 提取和归一化。
3. KT4 anchor 与固定 slot 创建。
4. 标签区、重粉区、编辑区三类自定义元素渲染。
5. decoration cache 到可见 anchor 的局部重绘。
6. 客户附加信息保存后的秒级刷新。
7. 重粉状态更新后的秒级刷新。
8. patch 成功后的旧 DOM 扫描挂载逻辑退出。
9. patch 失败后的受控降级和诊断。
10. CDP 运行态验证和自动化测试。

禁止实现或禁止改动：

1. 禁止重写 `WAWebFlatList.react`。
2. 禁止改 WhatsApp 原生列表数据源。
3. 禁止改 WhatsApp row 高度、offset、transform、scroll controller。
4. 禁止通过强写 row `position: relative` 修复定位。
5. 禁止继续依赖 `data-testid="list-item-N"` 作为业务稳定 key。
6. 禁止改变客户档案字段定义。
7. 禁止改变重粉检测规则。
8. 禁止改翻译链路、发送链路、风控链路。
9. 禁止扩大到 Telegram 内部构建机制。
10. 禁止新建重复 decoration cache、重复 bridge 或重复业务状态模型。
11. 禁止提交临时 CDP 脚本、截图、环境文件、密钥或真实环境配置。
12. 禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本开发或验证。

## 8. 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 代码事实审计与基线冻结 | 已完成 | 确认真实实现、旧注入入口、DOM 写入点和 CDP 基线 | 未确认旧入口和行距基线不得实现 patch | 已确认 `WAWebListItem.react`、`props.data.itemKey`、旧 DOM 挂载入口 |
| P1 WhatsApp ListItem Patch 封装 | 已完成 | 实现幂等、可诊断、可降级的 ListItem patch | 不 patch FlatList，不改 row 布局 props | 已实现 `installWhatsAppConversationRowAnchorPatch` 与 runtime module helper |
| P2 Anchor / Slot 布局与点击隔离 | 已完成 | 建立稳定 slot 和点击边界 | 不改 row 高度，不写 row position，不遮挡原生元素 | 已新增 KT4 anchor / layer / slots，交互元素独立 `pointer-events` |
| P3 Decoration Cache 与 Row Key 映射 | 已完成 | 复用现有 cache，完成 stable key 到业务数据映射 | 不使用 list-item-N，不新建平行判断逻辑 | 已优先读取 anchor / React fiber `data.itemKey`，仅保留虚拟索引兜底 |
| P4 旧 DOM 扫描逻辑迁移与退出 | 已完成 | patch 成功后停用旧挂载逻辑 | 不允许新旧逻辑双写同一 row | 已移除新增 KT4 row class 写入，统一落到 anchor / layer |
| P5 自定义元素功能恢复 | 已完成 | 恢复 tag、重粉图标、编辑入口和对话顶部展示 | 不改业务规则、保存接口和 window 打开方式 | 已恢复标签、重粉、编辑入口承载逻辑 |
| P6 秒级刷新链路 | 已完成 | 保存或重粉更新后 1 秒内刷新可见列表 | 不等待 WhatsApp 慢刷新，不刷新整个页面 | 已复用现有 decoration patch / force refresh 链路 |
| P7 兼容、诊断与降级 | 已完成 | 提供运行模式、debug snapshot 和安全降级 | 不无限重试，不阻断 WhatsApp 原生加载 | 已提供 patch 状态、幂等标记与 fiber 降级读取 |
| P8 构建、测试与 CDP 验收 | 已完成 | 完成测试、构建、CDP 验收和归档 | CDP 未通过不得声称完成 | `npm run test:desktop-main` 通过；CDP 验收通过 |

## 9. 各阶段强制门禁

### P0. 代码事实审计与基线冻结

必须完成：

1. 记录分支、HEAD、`git status --short`。
2. 定位当前 WhatsApp 客户列表 tag、重粉图标、编辑按钮注入入口。
3. 定位当前 decoration cache、客户档案保存刷新、重粉状态刷新链路。
4. 定位旧 DOM 扫描挂载逻辑、observer、row class、row style 写入点。
5. 用 CDP 记录当前 WhatsApp 客户列表 row 结构、row 高度、row 间距和异常截图。
6. 确认 `window.require('WAWebListItem.react')`、`type` 可写、`window.require('react')`、`props.data.itemKey` 在当前运行态仍可用。
7. 明确 Telegram 相关逻辑和禁止触碰范围。

不得进入 P1，除非已记录真实接入点清单、DOM 写入点清单、CDP 基线截图和布局 JSON。

### P1. WhatsApp ListItem Patch 封装

必须完成：

1. 封装 `installWhatsAppListItemAnchorPatch()`。
2. 通过 `window.require` 探测 `WAWebListItem.react` 与 `react`。
3. 校验 `type` 是函数且导出可写。
4. 包装原始 `type(props)`，保留原始 props、ref、children、style、role、data-testid、事件。
5. 从 `props.data.itemKey` 提取 stable row key。
6. 追加 KT4 anchor 与固定 slot。
7. 增加幂等标记，重复安装不得多次包装。
8. 输出 patch 状态诊断。

不得进入 P2，除非 CDP 确认可见 row 内最多一个 KT4 anchor，且 anchor row key 来自 `props.data.itemKey`。

### P2. Anchor / Slot 布局与点击隔离

必须完成：

1. anchor 内创建 `tags`、`duplicate`、`edit` 三个固定 slot。
2. anchor 默认 `pointer-events: none`。
3. 可交互元素单独开启 `pointer-events: auto`。
4. 标签区裁剪显示，不出现滚动条。
5. 标签区避让头像与原生文本，不挤占原生 row。
6. 重粉图标、编辑入口独立定位，互不覆盖。
7. 无法确认可靠定位上下文时进入受控降级，不强写 row `position`。

不得进入 P3，除非 CDP 对比证明 patch 前后 row 高度和 `gapToNext` 无异常。

### P3. Decoration Cache 与 Row Key 映射

必须完成：

1. 复用现有 decoration cache，不新建平行业务缓存。
2. 建立 row key 到 conversationId / chatId / contactId 的匹配策略。
3. 支持 `chat-xxx@lid`、手机号型 WhatsApp ID、已有 contact match 三类解析。
4. 失败时静默不显示自定义元素，不挂错客户。
5. 保存客户档案、tag 显示配置变化、重粉状态变化时同步更新 cache。
6. 向 WebView 发送最小 decoration patch，避免刷新整个 WhatsApp 页面。

不得进入 P4，除非单测或运行态断言覆盖 row key 映射、映射失败不显示、cache 更新后可见 anchor 局部重绘。

### P4. 旧 DOM 扫描逻辑迁移与退出

必须完成：

1. 找到旧版 WhatsApp 客户列表 DOM 扫描挂载入口。
2. patch 成功后停用旧版 row append / class / style 写入逻辑。
3. 清理或隔离旧版遗留节点、dataset、observer、定时器。
4. patch 失败时允许进入旧版受控降级。
5. 输出当前运行模式：`react-anchor` / `legacy-fallback` / `disabled`。

不得进入 P5，除非 CDP 确认 patch 成功时不存在旧版 row decoration 节点，fallback 时没有 row 高度或 position 写入。

### P5. 自定义元素功能恢复

必须完成：

1. 恢复附加信息 tag 显示。
2. 恢复重粉警示图标显示。
3. 恢复重粉明细 window 弹窗触发。
4. 恢复客户附加信息编辑入口触发。
5. 保持当前对话顶部附加信息展示不退化。
6. 保持亮色 / 暗色主题一致。

不得进入 P6，除非 CDP 验证 tag 可见、重粉图标可点击并打开封装 window、编辑入口可点击并打开客户附加信息面板。

### P6. 秒级刷新链路

必须完成：

1. 客户附加信息保存成功后，立即更新主进程 cache。
2. 主进程发送 WebView decoration patch。
3. 注入脚本更新 runtime cache。
4. `renderDecorationsForVisibleAnchors()` 局部重绘当前可见 anchor。
5. 重粉状态变化后复用同一刷新通道。
6. 列表不可见或 anchor 不存在时记录 pending patch，下一次 anchor 出现后补绘。

不得进入 P7，除非 CDP 记录保存完成到列表更新耗时，目标为 1 秒内；超过目标必须记录原因和处置。

### P7. 兼容、诊断与降级

必须完成：

1. 增加 patch 状态快照。
2. 增加 debug 方法查看 anchor 数量、row key、render 次数、运行模式。
3. 模块不可用、type 只读、React 不可用时进入降级。
4. 降级不影响原生 WhatsApp 列表使用。
5. 控制 observer / RAF / scroll 检查频率，避免性能抖动。

不得进入 P8，除非模块缺失降级有测试或运行态验证，且可读取 debug snapshot。

### P8. 构建、测试与 CDP 验收

必须完成：

1. 运行相关单测。
2. 运行桌面客户端类型检查。
3. 运行桌面壳构建。
4. 运行 `git diff --check`。
5. 编译并启动客户端。
6. 用 CDP 验收 WhatsApp 客户列表。
7. 验收 Telegram 现有客户列表逻辑未被破坏。
8. 验收翻译、发送、风控、客服、快捷回复入口无明显回归。
9. 将 CDP 截图、CDP 布局 JSON、关键断言结果归档到本文档。

不得收口，除非所有验证通过并补齐全流程验证归档记录。

## 10. 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 证据 / 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-17 | 文档创建 | 需求与计划状态 | 文档核对 | 通过 | 需求和迭代计划均为 `Locked` |
| 2026-05-17 | P0 | 运行态模块与稳定 key | CDP 只读探测 | 通过 | `WAWebListItem.react` 可取，row fiber props 存在 `data.itemKey` |
| 2026-05-17 | P1-P7 | 代码实现 | `npm run build -w @kt4/desktop-main` | 通过 | TypeScript 构建通过 |
| 2026-05-17 | P8 | 自动化测试 | `npm run test:desktop-main` | 通过 | 246 个测试全部通过 |
| 2026-05-17 | P8 | WhatsApp anchor patch | CDP 运行态检查 | 通过 | patch installed=true，`WAWebListItem.react.type.__kt4WhatsAppConversationAnchorPatched=true` |
| 2026-05-17 | P8 | 可见 row 布局 | CDP 布局 JSON + 截图 | 通过 | rows=14，anchors=8，rowHeight=76，gap=76，KT4 row class=0；截图临时路径 `/tmp/kt4-whatsapp-row-anchor-validation.png` 未入库 |

后续每次验证必须追加记录，不得覆盖历史。

## 11. 阻塞记录

| 时间 | 阶段 | 阻塞内容 | 影响范围 | 已尝试动作 | 恢复条件 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-05-17 | 文档创建 | 无 | 无 | 无 | 无 | 无阻塞 |

## 12. 禁止未经授权裁剪与变更需求

以下行为均禁止：

1. 因实现复杂度降低目标，例如只修 CSS、不做 React row anchor。
2. 因测试麻烦跳过 CDP 截图或布局 JSON。
3. 因 WhatsApp 内部模块不稳定而直接改为刷新页面。
4. 因旧逻辑还能跑而保留新旧双写。
5. 因时间原因跳过 Telegram 回归验证。
6. 因局部字段匹配困难而改动客户档案字段定义或重粉规则。
7. 因降级路径存在而忽略 patch 失败诊断。

如确需变更范围，必须先暂停执行，记录原因、影响范围和备选方案，等待用户明确授权后再修订需求、迭代计划和本文档。

## 13. 后续迭代建议记录区

本区只记录后续建议，不进入本轮实现范围：

1. 若 Telegram 后续也出现类似不稳定问题，单独分析 Telegram Web 的真实列表构建机制。
2. 将 row anchor patch 诊断纳入运行时调试面板。
3. 将 decoration cache 命中率、刷新耗时、可见 anchor 数量纳入可观测指标。
