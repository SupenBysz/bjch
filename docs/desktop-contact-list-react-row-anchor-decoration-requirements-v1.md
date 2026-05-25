# 客户列表自定义元素原生行锚点化需求方案 v1

状态：Locked  
锁定日期：2026-05-17  
锁定结论：按用户确认锁定；执行阶段必须遵守本文的锁定执行约束，不得绕过约束继续沿用不稳定 DOM 修补方案。  
适用仓库：kt4-desktop-client  
适用范围：客户端社交 Web 客户列表中的附加信息标签、重粉警示图标、客户资料编辑入口等自定义元素  
优先平台：WhatsApp Web  
锁定迭代计划：`docs/desktop-contact-list-react-row-anchor-decoration-iteration-plan-v1.md`  
长程任务：`docs/desktop-contact-list-react-row-anchor-decoration-unattended-task-v1.md`  
关联问题：客户列表自定义元素显示不稳定、偶发行距异常、滚动/刷新/排序后状态错位或闪烁

## 1. 背景与问题

当前客户端会在 WhatsApp / Telegram 的客户列表中叠加 KT4 自定义元素，包括：

- 客户附加信息标签。
- 重粉警示图标。
- 客户资料编辑入口。

现有实现主要依赖注入脚本扫描社交 Web 原生 DOM row，再通过 `appendChild` 或附加 class / dataset 的方式把 KT4 自定义节点挂进原生 row。该方案虽然经过多次修补，但仍存在稳定性风险：

- 社交 Web 客户列表是虚拟列表，row 会被创建、复用、销毁。
- `data-testid="list-item-N"` 只是当前可见索引，不是业务稳定 key。
- 自定义节点直接插入原生 row 后，容易与虚拟列表生命周期、React 重渲染和 DOM 回收冲突。
- 给原生 row 增加 class、style 或布局变量存在影响原生行高、滚动布局和 hover 状态的风险。

用户目标不是继续修补 CSS，而是从构建机制层面解决不稳定问题。

## 2. 运行态分析结论

通过 CDP 对 WhatsApp Web 运行态进行 Fiber 与模块分析后确认：

- WhatsApp 客户列表由 React 虚拟列表构建。
- 列表核心模块：
  - `WAWebFlatList.react`
  - `WAWebListItem.react`
  - `WAWebFlatListContainer.react`
  - `WAWebChatlist_DEPRECATED.react`
  - `WAWebChatlistPanelFunctionalLegacy.react`
- `WAWebFlatList.react` 负责：
  - 可见范围计算。
  - row 高度与 offset。
  - `transform: translateY(...)`。
  - `data-testid="list-item-N"`。
- `WAWebListItem.react` 负责输出每个原生 row：
  - `role="row"`。
  - `data-testid="list-item-N"`。
  - `style.height`。
  - `style.transform`。
  - 原生聊天行内容。
- React props 中存在更稳定的 row key：
  - `props.data.itemKey`，例如 `chat-xxx@lid`。

关键判断：

- 不应重写 `WAWebFlatList.react`，因为它承载滚动、行高、offset、键盘导航等核心机制，风险过高。
- 可以在 `WAWebListItem.react.type` 层做最小 patch，为每个原生 row 注入 KT4 anchor。
- `WAWebListItem.react` 导出对象可写，可进行运行时 patch。
- `window.require('react')` 可用，可使用 React API 追加 anchor。

## 3. 产品目标

本迭代目标是让客户列表自定义元素稳定显示，并不破坏社交 Web 原生列表行为。

必须达成：

- 附加信息标签、重粉图标、编辑入口与原生 row 生命周期同步。
- 滚动、排序、搜索、刷新、切换会话后，自定义元素能稳定复显。
- 保存客户附加信息后，可秒级更新当前可见客户列表与对话顶部展示。
- 不改变 WhatsApp 原生 row 高度、原生排序、原生点击、原生滚动性能。
- 不再依赖 `list-item-N` 作为业务稳定 key。

## 4. 业务范围

### 4.1 本轮必须覆盖

- WhatsApp 客户列表附加信息标签。
- WhatsApp 客户列表重粉警示图标。
- WhatsApp 客户列表客户资料编辑入口。
- WhatsApp 当前对话顶部附加信息展示继续保持现有行为。
- 客户附加信息保存后的即时刷新链路。
- 重粉状态更新后的即时刷新链路。

### 4.2 本轮只做兼容，不扩展

- Telegram 客户列表现有逻辑保持兼容，不引入 WhatsApp 内部模块 patch。
- 若 Telegram 后续也出现类似虚拟列表生命周期问题，另起独立方案分析 Telegram 的真实构建机制。

### 4.3 明确不做

- 不重写 WhatsApp `WAWebFlatList.react`。
- 不改 WhatsApp 原生聊天列表数据源。
- 不修改 WhatsApp 原生行高、offset、transform、scroll controller。
- 不改变客户附加信息、重粉检测、客户资料编辑的业务规则。
- 不新增无关 UI 或配置项。

## 5. 目标方案

### 5.1 总体思路

将现有“扫描原生 row 后 append 自定义节点”的方案，升级为“原生 React row 同步生成 KT4 anchor”的方案。

原生 WhatsApp row 原本近似为：

```jsx
<div role="row" data-testid="list-item-0">
  {WhatsApp 原生聊天行内容}
</div>
```

patch 后变为：

```jsx
<div role="row" data-testid="list-item-0">
  {WhatsApp 原生聊天行内容}
  <div
    data-kt4-wa-row-anchor="true"
    data-kt4-wa-row-key="chat-xxx@lid"
    data-kt4-wa-row-index="0"
  />
</div>
```

KT4 anchor 由 WhatsApp React row 渲染过程同步创建，随 row 创建、复用、销毁而同步变化。

### 5.2 Patch 层级

只 patch：

- `WAWebListItem.react.type`

不 patch：

- `WAWebFlatList.react.FlatList`
- `WAWebChatlist_DEPRECATED.react`
- `WAWebChatlistPanelFunctionalLegacy.react`

patch 目标：

- 调用原始 `WAWebListItem.react.type(props)` 获取原始 React element。
- 从 `props.data.itemKey` 读取稳定 row key。
- clone 原始 row element，追加 KT4 anchor child。
- 保留原始 ref、className、style、role、data-testid、onFocus、children。

### 5.3 Anchor 职责

anchor 只负责承载 KT4 自定义内容，不参与 WhatsApp 原生布局计算。

anchor 需要包含：

- `data-kt4-wa-row-anchor="true"`
- `data-kt4-wa-row-key`
- `data-kt4-wa-chat-id`
- `data-kt4-wa-row-index`
- `data-kt4-owned="true"`

anchor 约束：

- `position: absolute`。
- `inset: 0`。
- `pointer-events: none`。
- 不改变 row 高度。
- 不改变 row display / transform / z-index。
- 不写入 row class。
- 不写入 row inline style。

### 5.4 自定义元素布局

anchor 内部按区域拆分：

- 标签区：左下区域显示附加信息标签。
- 重粉区：右侧显示重粉警示图标。
- 编辑区：右侧 hover 或 focus 时显示编辑入口。

布局约束：

- 标签区不遮挡头像。
- 标签区不挤占 WhatsApp 原生文本行。
- 标签区最多使用 row 可视高度，超出裁剪，不出现滚动条。
- 重粉图标与编辑入口各自独立定位，互不覆盖。
- 可点击元素单独开启 `pointer-events: auto`。

## 6. 动态更新链路

### 6.1 数据缓存

继续维护本地 decoration cache：

```text
key: chat-xxx@lid / conversationId / chatId
value:
  - chips
  - duplicateFan
  - matchedContactId
  - languageText
  - overflowCount
```

cache 是业务数据源，anchor 是可见渲染载体。

### 6.2 保存客户附加信息后的刷新

保存客户附加信息后：

1. 主进程完成本地缓存与服务端保存。
2. 立即向对应 WebView 发送 decoration patch。
3. 注入脚本更新 decoration cache。
4. 扫描当前可见 anchor。
5. 按 `data-kt4-wa-row-key` / `chatId` 找 decoration cache。
6. 局部重绘 anchor 内 KT4 子节点。

要求：

- 保存成功后 1 秒内可见列表更新。
- 不等待 WhatsApp 自身重新渲染。
- 不强制刷新整个 WhatsApp 页面。

### 6.3 滚动或虚拟列表复用后的刷新

当 WhatsApp 滚动、排序、搜索、虚拟列表复用 row 时：

1. React row 自带新的 anchor。
2. MutationObserver / scroll / resize / requestAnimationFrame 触发渲染检查。
3. `renderDecorationsForVisibleAnchors()` 扫描可见 anchor。
4. 根据 row key 重新渲染 KT4 内容。

要求：

- 滚动后可见 row 的自定义元素自动复显。
- 不出现旧 row 的 tag 跑到新 row。
- 不出现重粉图标错挂。

## 7. 兼容与降级

### 7.1 Patch 成功条件

必须同时满足：

- `window.require` 可用。
- `window.require('WAWebListItem.react')` 可用。
- `WAWebListItem.react.type` 是函数。
- 导出对象可写。
- `window.require('react')` 可用。

### 7.2 降级策略

若 patch 条件不满足：

- 不阻断 WhatsApp 原生使用。
- 降级到现有 DOM 扫描方案或只读 overlay 方案。
- 输出运行时诊断：
  - patch unavailable reason。
  - module missing。
  - type readonly。
  - react unavailable。

降级时必须避免：

- 修改 row 高度。
- 强行写 row `position: relative`。
- 无限重试造成性能问题。

### 7.3 WhatsApp 更新兼容

WhatsApp Web 内部模块名可能变化，本方案需提供：

- 模块探测诊断。
- patch 是否生效的 debug snapshot。
- 可通过 CDP 查看当前 anchor 数量、row key、render 次数。

## 8. 风险评估

### 8.1 主要风险

- WhatsApp 内部模块名变化导致 patch 失效。
- React element clone 不完整导致原始 ref 或 props 丢失。
- anchor children 参与 React diff 时与 KT4 自己的 DOM 更新冲突。
- row key 解析不完整导致局部客户无法匹配。

### 8.2 风险收口

- 只 patch `WAWebListItem.react.type`，不碰 FlatList 核心。
- clone element 时保留全部原始 props。
- anchor 内部由 KT4 独占，外层 row 不被 KT4 修改。
- anchor 子节点渲染使用稳定 signature，避免重复重绘。
- patch 失败必须降级，不影响 WhatsApp 原生功能。

## 9. 质量门槛

### 9.1 功能验收

- WhatsApp 客户列表可正常显示附加信息标签。
- 重粉客户在客户列表中稳定显示警示图标。
- 点击重粉图标可打开重粉明细窗口。
- 点击编辑入口可打开客户附加信息面板。
- 保存客户附加信息后，客户列表可见 row 秒级更新。
- 切换会话后，对话顶部附加信息显示正常。

### 9.2 稳定性验收

必须通过以下场景：

- 滚动 WhatsApp 客户列表 30 秒，自定义元素不错位。
- 快速切换会话，自定义元素不消失、不串行。
- 搜索联系人后恢复列表，自定义元素可重新匹配。
- WhatsApp 列表刷新或虚拟 row 复用后，自定义元素不挂错客户。
- 客户列表 row 高度保持原生值，不出现异常行间距。

### 9.3 技术验收

CDP 验收需确认：

- 每个可见 WhatsApp row 内存在最多一个 KT4 anchor。
- anchor `data-kt4-wa-row-key` 使用 `props.data.itemKey`，不是 `list-item-N`。
- 原生 row 没有被 KT4 写入布局 class。
- 原生 row 没有被 KT4 写入影响布局的 inline style。
- 原生 row `height / transform / position` 保持 WhatsApp 自己控制。
- `gapToNext` 保持原生连续，不出现异常间隔。

### 9.4 自动化测试

需补充或更新测试：

- WhatsApp runtime 包含 `WAWebListItem.react` patch 逻辑。
- patch 失败时有降级路径。
- 不再依赖 `list-item-N` 作为业务稳定 key。
- 不再给 WhatsApp row 写入 `position: relative`。
- anchor 的 dataset 包含 stable row key。
- 重复 patch 不会多次包装。

## 10. 方案边界

本方案只解决客户列表自定义元素稳定性，不改变以下能力：

- 翻译链路。
- 发送链路。
- 客户档案字段定义。
- 重粉检测规则。
- 社交账号登录与会话保持。
- WhatsApp 原生好友列表排序和筛选规则。

## 11. 后续迭代建议

- 若 Telegram 后续也出现类似不稳定问题，单独分析 Telegram Web 的真实列表构建机制，再决定是否采用对应平台的原生 row anchor。
- 将 row anchor patch 诊断纳入运行时调试面板，便于客户现场定位。
- 将客户列表 decoration cache 与客户档案本地缓存统一建立可观测指标，例如命中率、刷新耗时、可见 anchor 数量。

## 12. 锁定前检查项

- 已确认 WhatsApp Web 当前版本仍暴露 `window.require('WAWebListItem.react')`。
- 已确认 `WAWebListItem.react.type` 可写。
- 已确认 `props.data.itemKey` 可作为稳定 row key。
- 已确认不需要重写 `WAWebFlatList.react`。
- 已确认本轮不扩展 Telegram 内部实现。
- 已确认自定义元素必须随原生 row 一起渲染，但业务数据动态更新由 KT4 cache 驱动。

## 13. 锁定执行约束

以下约束属于本方案锁定后的强制执行门禁，实现与迭代计划不得裁剪、弱化或绕过。

### 13.1 Anchor 定位约束

- KT4 anchor 必须挂在 WhatsApp row 内部可稳定承载覆盖层的容器中。
- 若目标 row 或其内部容器无法形成可靠定位上下文，不允许通过强写 row `position`、行高、transform 或布局 class 来补救。
- 无法满足定位条件时必须进入降级路径，并输出诊断，不得继续注入可能影响原生行距的节点。

### 13.2 React Slot 边界约束

- `WAWebListItem.react.type` patch 只负责创建稳定 anchor 与固定 slot。
- anchor 内至少拆分为标签区、重粉区、编辑区三个 KT4 slot。
- React 负责随原生 row 创建和销毁 anchor / slot，KT4 只在 slot 内做内容重绘。
- 若 WhatsApp React 重渲染导致 slot 被重建，KT4 必须能通过可见 anchor 扫描重新渲染，不能依赖一次性 `appendChild`。

### 13.3 Patch 时机与现有 Row 处理约束

- patch 必须具备幂等保护，重复执行不得多次包装 `WAWebListItem.react.type`。
- 若 patch 安装时客户列表已渲染，必须有明确的现有 row 处理策略：等待下一次原生 row 重建、触发安全的可见 anchor 检查，或进入受控降级。
- 不允许通过刷新整个 WhatsApp 页面来换取 anchor 生效。

### 13.4 旧逻辑退出约束

- 新 anchor patch 成功后，旧版 WhatsApp 客户列表 DOM 扫描挂载逻辑必须停用，避免双写、重复节点和行距异常。
- 旧逻辑只能作为 patch 失败后的显式降级路径，并必须遵守不改 row 高度、不写 row `position: relative`、不无限重试的约束。
- 实施时必须清理或隔离旧版遗留 class、dataset、observer 和临时节点，避免新旧方案同时影响同一 row。
