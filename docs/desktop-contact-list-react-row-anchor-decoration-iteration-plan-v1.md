# 客户列表自定义元素原生行锚点化迭代计划 v1

状态：Locked
创建日期：2026-05-17
最近审阅日期：2026-05-17
锁定日期：2026-05-17
适用仓库：kt4-desktop-client
真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`

锁定需求：`docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md`
长程任务：`docs/desktop-contact-list-react-row-anchor-decoration-unattended-task-v1.md`

## Execution Status

当前阶段：长程开发任务已完成，等待用户体验验收或提交指令
当前执行入口：`docs/desktop-contact-list-react-row-anchor-decoration-unattended-task-v1.md`

已完成：

1. 已通过 CDP 确认 WhatsApp 客户列表由 React 虚拟列表构建。
2. 已确认 `WAWebListItem.react.type` 可作为最小 patch 层级。
3. 已确认 `props.data.itemKey` 可作为稳定 row key。
4. 已锁定需求方案：`docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md`。
5. 已创建本迭代计划草案。
6. 迭代计划已完成复审，达到可正式锁定标准。
7. 迭代计划已锁定。
8. 已创建长程开发任务 / 无人值守执行文档。
9. 已回链需求方案、迭代计划和长程任务。
10. 用户已明确要求开始下一步实现。
11. 已通过 CDP 确认当前运行态 `window.require('WAWebListItem.react')`、`window.require('react')` 和 `props.data.itemKey` 可用。
12. 已完成 WhatsApp ListItem anchor patch、React fiber 稳定 key 降级读取、anchor / layer / slot 承载迁移。
13. 已完成 `@kt4/desktop-main` 构建、全量测试和 CDP 运行态验收。

下一步：

1. 等待用户体验验收或提交指令。
2. 未经用户授权，不执行打包、部署、发布或推送。

阻塞项：

无。

最近一次验证：

1. 2026-05-17 已确认桌面客户端真实源码路径为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 2026-05-17 已确认锁定需求文档为 `docs/desktop-contact-list-react-row-anchor-decoration-requirements-v1.md`，状态为 `Locked`。
3. 2026-05-17 已确认本迭代计划只覆盖 WhatsApp 客户列表自定义元素原生行锚点化，不扩展 Telegram、翻译、发送、风控或客户档案字段定义。
4. 2026-05-17 已确认长程开发任务 / 无人值守执行文档已创建，当前执行入口为长程任务文档。
5. 2026-05-17 当前已进入实现阶段，正在执行 P0 代码事实审计与基线冻结。
6. 2026-05-17 已复审迭代计划，确认需求一致性、可接力性、无破坏性、范围控制、质量门槛和执行入口均达到锁定要求。
7. 2026-05-17 已将迭代计划状态更新为 `Locked`。
8. 2026-05-17 已创建长程开发任务 / 无人值守执行文档：`docs/desktop-contact-list-react-row-anchor-decoration-unattended-task-v1.md`。
9. 2026-05-17 已将当前执行入口切换为长程任务文档。
10. 2026-05-17 CDP 探测确认 WhatsApp row React fiber props 包含 `data.itemKey`，当前 DOM `data-testid=list-item-N` 属于虚拟索引，不可作为业务 key。
11. 2026-05-17 `npm run test:desktop-main` 通过，246 个测试全部通过。
12. 2026-05-17 CDP 验收确认 patch installed=true、可见 anchors=8、rowHeight=76、gap=76、KT4 row class=0。

状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 创建长程任务后，必须把当前执行入口更新为长程任务文档路径。
3. 接力执行者必须先读本文档，再读锁定需求文档。
4. 发现计划与锁定需求冲突时，必须先修订计划，不得进入实现。

## 1. 迭代目标

本迭代目标是从 WhatsApp 客户列表构建机制层面稳定承载 KT4 自定义元素，替换当前不稳定的 DOM 扫描挂载方案。

必须达成：

1. WhatsApp 客户列表附加信息标签稳定显示。
2. WhatsApp 客户列表重粉警示图标稳定显示。
3. WhatsApp 客户列表客户资料编辑入口稳定显示。
4. 滚动、搜索、排序、刷新、会话切换后不串行、不丢失、不错位。
5. 客户附加信息保存或重粉状态更新后，当前可见列表 1 秒内刷新。
6. 不改变 WhatsApp 原生 row 高度、transform、offset、排序、点击、hover、滚动行为。
7. Telegram 现有逻辑保持兼容，本轮不引入 Telegram 内部模块 patch。

## 2. 范围约束

### 2.1 必须覆盖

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

### 2.2 禁止超纲

1. 不重写 `WAWebFlatList.react`。
2. 不改 WhatsApp 原生列表数据源。
3. 不改 WhatsApp row 高度、offset、transform、scroll controller。
4. 不通过强写 row `position: relative` 修复定位。
5. 不继续依赖 `data-testid="list-item-N"` 作为业务稳定 key。
6. 不改变客户档案字段定义。
7. 不改变重粉检测规则。
8. 不改翻译链路、发送链路、风控链路。
9. 不扩大到 Telegram 内部构建机制。
10. 不使用 `/data/Kt/repos/kt4-desktop-client` 旧副本开发或验证。

## 3. 候选改动落点

实施前必须以 P0 代码事实审计为准。当前候选落点如下：

1. `apps/desktop-main/src/index.ts`
   - 现有 contact profile decoration、duplicate fan decoration、WebView signal、客户档案保存刷新链路。
2. `apps/desktop-main/src/social-quick-toolbar-injection.ts`
   - 现有社交 Web 注入脚本、工具栏和客户资料入口相关逻辑。
3. `packages/contracts/src/contact-profile.ts`
   - 客户档案展示字段、tag 和 profile 数据结构。
4. `apps/desktop-renderer/src/App.tsx`
   - 顶部/底部状态与客户档案面板触发逻辑，如需要同步 renderer 状态。
5. 现有 WhatsApp runtime / conversation list decoration 相关函数。
   - 具体函数名必须在 P0 重新确认，本文不预设强制修改清单。

说明：

1. 文件清单不是强制改动清单。
2. 如已有更准确的 WhatsApp runtime、decoration cache 或 duplicate fan 模块，必须优先复用。
3. 不允许为了贴合计划新增重复缓存或重复 bridge。

## 4. 阶段计划

### P0. 代码事实审计与基线冻结

目标：确认当前真实实现和不稳定来源，冻结修改前行为。

任务：

1. 记录 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 的分支、HEAD 和 `git status --short`。
2. 定位当前 WhatsApp 客户列表 tag、重粉图标、编辑按钮的注入入口。
3. 定位当前 decoration cache、客户档案保存刷新、重粉状态刷新链路。
4. 定位旧 DOM 扫描挂载逻辑、observer、row class、row style 写入点。
5. 用 CDP 记录当前 WhatsApp 客户列表 row 结构、row 高度、row 间距和异常截图。
6. 确认 `window.require('WAWebListItem.react')`、`type` 可写、`window.require('react')`、`props.data.itemKey` 在当前运行态仍可用。
7. 明确 Telegram 相关逻辑和禁止触碰范围。

阶段门禁：

1. 未确认旧注入入口前不得实现新 patch。
2. 未记录行高和间距基线前不得修改布局。
3. 未确认 WhatsApp runtime 模块仍可 patch 前不得进入 P1。

验证记录：

1. 真实接入点清单。
2. 当前 DOM 写入点清单。
3. CDP 基线截图和布局 JSON。

### P1. WhatsApp ListItem Patch 封装

目标：实现幂等、可诊断、可降级的 `WAWebListItem.react.type` patch。

任务：

1. 封装 `installWhatsAppListItemAnchorPatch()`。
2. 通过 `window.require` 探测 `WAWebListItem.react` 与 `react`。
3. 校验 `type` 是函数且导出可写。
4. 包装原始 `type(props)`，保留原始 props、ref、children、style、role、data-testid、事件。
5. 从 `props.data.itemKey` 提取 stable row key。
6. 追加 KT4 anchor 与固定 slot。
7. 增加幂等标记，重复安装不得多次包装。
8. 输出 patch 状态诊断，包含模块可用性、anchor 数量、最近错误。

阶段门禁：

1. 不允许 patch `WAWebFlatList.react`。
2. 不允许吞掉原始 `type` 抛出的异常。
3. 不允许修改原始 row props 中的布局字段。

验证：

1. 单测或运行态断言覆盖重复 patch。
2. CDP 确认可见 row 内最多一个 KT4 anchor。
3. CDP 确认 anchor row key 来自 `props.data.itemKey`。

### P2. Anchor / Slot 布局与点击隔离

目标：让 KT4 自定义元素有稳定承载区，同时不影响原生列表布局。

任务：

1. anchor 内创建 `tags`、`duplicate`、`edit` 三个固定 slot。
2. anchor 默认 `pointer-events: none`。
3. 只有重粉图标、编辑入口等可交互元素开启 `pointer-events: auto`。
4. 标签区裁剪显示，不出现滚动条。
5. 标签区避让头像与原生文本，不挤占原生 row。
6. 重粉图标、编辑入口独立定位，互不覆盖。
7. 若无法确认可靠定位上下文，进入受控降级，不强写 row `position`。

阶段门禁：

1. 不允许修改 row 高度。
2. 不允许写 row `position: relative`。
3. 不允许通过 magic margin 修复 row 间距。
4. 不允许遮挡 WhatsApp 原生头像、名称、时间、未读数和菜单。

验证：

1. CDP 对比 patch 前后 row 高度。
2. CDP 对比 `gapToNext` 连续性。
3. 截图验证图标、tag、编辑入口位置。

### P3. Decoration Cache 与 Row Key 映射

目标：统一客户附加信息、重粉状态和编辑入口的数据来源。

任务：

1. 复用现有 decoration cache，不新建平行业务缓存。
2. 建立 row key 到 conversationId / chatId / contactId 的匹配策略。
3. 支持 `chat-xxx@lid`、手机号型 WhatsApp ID、已有 contact match 三类解析。
4. 失败时静默不显示自定义元素，不挂错客户。
5. 保存客户档案、tag 显示配置变化、重粉状态变化时同步更新 cache。
6. 向 WebView 发送最小 decoration patch，避免刷新整个 WhatsApp 页面。

阶段门禁：

1. 不允许使用 `list-item-N` 作为业务缓存 key。
2. 不允许为每个 UI 区域各写一套匹配逻辑。
3. 不允许查询失败显示错误或占位元素。

验证：

1. 单测覆盖 row key 映射。
2. 单测覆盖映射失败不显示。
3. 单测覆盖 cache 更新后可见 anchor 局部重绘。

### P4. 旧 DOM 扫描逻辑迁移与退出

目标：避免新旧两套客户列表装饰同时生效。

任务：

1. 找到旧版 WhatsApp 客户列表 DOM 扫描挂载入口。
2. patch 成功后停用旧版 row append / class / style 写入逻辑。
3. 清理或隔离旧版遗留节点、dataset、observer、定时器。
4. patch 失败时允许进入旧版受控降级，但必须遵守不改 row 高度、不写 row position、不无限重试。
5. 输出当前运行模式：`react-anchor` / `legacy-fallback` / `disabled`。

阶段门禁：

1. 不允许新旧逻辑双写同一个 row。
2. 不允许旧 fallback 继续造成行距异常。
3. 不允许降级失败影响 WhatsApp 原生使用。

验证：

1. CDP 确认 patch 成功时不存在旧版 row decoration 节点。
2. CDP 确认 fallback 时没有 row 高度或 position 写入。

### P5. 自定义元素功能恢复

目标：在新 anchor 体系下恢复现有产品能力。

任务：

1. 恢复附加信息 tag 显示。
2. 恢复重粉警示图标显示。
3. 恢复重粉明细 window 弹窗触发。
4. 恢复客户附加信息编辑入口触发。
5. 保持当前对话顶部附加信息展示不退化。
6. 保持亮色 / 暗色主题一致。

阶段门禁：

1. 不允许改变重粉判断规则。
2. 不允许改变客户档案保存接口。
3. 不允许改变用户画像 / 客户资料 window 的打开方式。

验证：

1. CDP 验证 tag 可见。
2. CDP 验证重粉图标可点击并打开封装 window。
3. CDP 验证编辑入口可点击并打开客户附加信息面板。

### P6. 秒级刷新链路

目标：保存数据后用户能立刻看到客户列表反馈。

任务：

1. 客户附加信息保存成功后，立即更新主进程 cache。
2. 主进程发送 WebView decoration patch。
3. 注入脚本更新 runtime cache。
4. `renderDecorationsForVisibleAnchors()` 局部重绘当前可见 anchor。
5. 重粉状态变化后复用同一刷新通道。
6. 列表不可见或 anchor 不存在时记录 pending patch，下一次 anchor 出现后补绘。

阶段门禁：

1. 不允许等待 WhatsApp 自身慢刷新才能显示结果。
2. 不允许刷新整个 WhatsApp 页面。
3. 不允许保存成功后超过 1 秒仍无可见反馈。

验证：

1. CDP 记录保存完成到列表更新耗时。
2. 目标为 1 秒内；超过目标必须记录原因。

### P7. 兼容、诊断与降级

目标：WhatsApp 内部模块变化时有可解释、可回退的行为。

任务：

1. 增加 patch 状态快照。
2. 增加 debug 方法查看 anchor 数量、row key、render 次数、运行模式。
3. 模块不可用、type 只读、React 不可用时进入降级。
4. 降级不影响原生 WhatsApp 列表使用。
5. 控制 observer / RAF / scroll 检查频率，避免性能抖动。

阶段门禁：

1. 不允许无限重试。
2. 不允许因为 patch 失败阻断 WhatsApp 原生加载。
3. 不允许把内部诊断文案暴露给普通用户界面。

验证：

1. 单测覆盖模块缺失降级。
2. 运行态可读取 debug snapshot。

### P8. 构建、测试与 CDP 验收

目标：完成实现闭环并证明不破坏现有功能。

任务：

1. 运行相关单测。
2. 运行桌面客户端类型检查。
3. 运行桌面壳构建。
4. 运行 `git diff --check`。
5. 编译并启动客户端。
6. 用 CDP 验收 WhatsApp 客户列表。
7. 验收 Telegram 现有客户列表逻辑未被破坏。
8. 验收翻译、发送、风控、客服、快捷回复入口无明显回归。
9. 将 CDP 截图、CDP 布局 JSON、关键断言结果归档到长程任务文档。

建议命令以 P0 确认后的项目脚本为准，不在本文固定死。

阶段门禁：

1. 类型检查失败不得交付。
2. 构建失败不得交付。
3. CDP 未通过不得声称完成。
4. 发现 row 高度或间距异常必须回到 P2/P4。

## 5. 验收标准

1. WhatsApp 可见 row 内最多一个 `data-kt4-wa-row-anchor="true"`。
2. anchor row key 来自 `props.data.itemKey`。
3. 客户列表不再依赖 `list-item-N` 做业务 key。
4. row 高度、transform、position 由 WhatsApp 原生控制。
5. 滚动 30 秒后 tag、重粉图标、编辑入口不消失、不串行。
6. 搜索联系人后恢复列表，自定义元素可重新匹配。
7. 快速切换会话后不挂错客户。
8. 保存客户附加信息后，可见列表 1 秒内刷新。
9. 重粉状态更新后，可见列表 1 秒内刷新。
10. 不出现异常行间距。
11. 不遮挡头像、名称、时间、未读数和原生菜单。
12. Telegram 现有逻辑不回归。

## 6. 风险与回滚

### 6.1 风险

1. WhatsApp 内部模块名变化导致 patch 失效。
2. React element clone 不完整导致原始 ref 或事件丢失。
3. anchor 定位上下文不足导致错位。
4. row key 与业务 conversation 映射不完整导致局部客户无装饰。
5. 新旧装饰逻辑并存导致重复节点或行距异常。

### 6.2 回滚策略

1. 保留运行模式开关，patch 失败或异常时进入 `legacy-fallback` 或 `disabled`。
2. 回滚时不得刷新 WhatsApp 页面。
3. 回滚不得删除客户档案、tag、重粉业务数据。
4. 回滚不得影响 Telegram 现有逻辑。

## 7. 文档与接力要求

1. 实现前必须创建长程开发任务 / 无人值守执行文档。
2. 长程文档必须引用本文档和锁定需求。
3. 每个阶段完成后必须记录改动文件、验证命令、验证结果、遗留风险。
4. 未经用户授权，不得裁剪需求、替换方案、扩大范围。
5. 若发现 WhatsApp 运行态事实与本文不一致，必须先更新需求或计划并重新审阅，不得直接实现。
