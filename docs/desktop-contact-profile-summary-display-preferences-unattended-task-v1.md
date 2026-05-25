# 客户端客户属性摘要显示偏好长程开发任务 / 无人值守执行 V1

状态：执行中（2026-05-20 修订实现与构建已完成，待真实会话态 CDP 补验）
创建日期：2026-05-08
最近更新日期：2026-05-20

锁定需求方案：`docs/desktop-contact-profile-summary-display-preferences-requirements-v1.md`
锁定迭代计划：`docs/desktop-contact-profile-summary-display-preferences-iteration-plan-v1.md`

## 2026-05-20 修订锁定说明

本文件已按 2026-05-20 锁定方案重新同步。历史 2026-05-08 执行记录仅作为已有基础能力记录，不代表本轮新增的标签项显示复选框、输入控件可编辑感和侧滑不降级要求已经完成。

本轮执行必须覆盖：

1. 资料字段和标签项统一显示偏好。
2. `profile:<fieldKey>` / `tag:<itemId>` 命名空间 key。
3. 历史裸 key 仅按 `profile:<fieldKey>` 兼容读取。
4. 身份与来源、资格判断、跟进动作、运营状态等标签分类下的有值项显示复选框。
5. 客户属性侧滑表单不改变头像、客户身份头部、保存按钮、字段编辑和标签编辑能力。
6. 输入框、下拉、多选、多行输入默认状态、hover、focus、disabled 状态均有明确可编辑感。
7. WhatsApp 与 Telegram 均需运行态验证；如某平台不可用，必须记录原因和替代验证。

## 执行目标

按已锁定方案完成客户端“客户属性摘要显示偏好”能力，确保：

1. 业务员可在客户属性面板中配置哪些客户属性显示在摘要区域。
2. 配置归属于当前业务员，对该业务员名下所有社交平台、所有社交账号和所有客户统一生效。
3. 配置只影响客户列表和对话区域顶部的客户属性摘要。
4. 配置不影响客户档案字段查看、字段编辑、字段保存、后台字段配置、自动建档、默认语言、翻译、风控、客服反馈和重粉检测。
5. V1 使用客户端本地 `workspacePreference` 持久化，按 `userId + summaryItemKey` 语义隔离，配置键必须使用 `profile:<fieldKey>` / `tag:<itemId>` 命名空间。
6. 客户列表、对话顶部和属性面板复选框状态必须共用统一解析函数。
7. 资料字段或标签项无值时不展示空标签、空胶囊或空占位。
8. WhatsApp 和 Telegram 的摘要显示行为一致。
9. 客户属性侧滑表单必须保持字段编辑、标签编辑、摘要显示复选框、头像头部、保存按钮和主题可读性。
10. 输入框、下拉、多选和多行输入必须具备明确可编辑感。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何执行者必须先读本文件，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守或断点恢复时必须先读：

1. 本文档。
2. `docs/desktop-contact-profile-summary-display-preferences-requirements-v1.md`
3. `docs/desktop-contact-profile-summary-display-preferences-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

禁止使用 `/data/Kt/repos/kt4-desktop-client` 旧副本作为开发或打包源头。该目录不得作为本任务的实现、验证、提交或打包来源。

## 一次性无人值守执行契约

本任务启动前必须一次性完成所有人工确认、资料补齐和前置依赖确认。启动后禁止中途无故暂停、临时加项、临时裁剪、临时改范围，必须持续执行到全部阶段完成。

启动前已冻结：

1. 需求作用域：业务员级，不是客户级、平台级、社交账号级或会话级。
2. 生效位置：客户列表摘要和对话区域顶部摘要。
3. 非生效位置：属性面板字段本体、字段编辑、后台配置、其它后台页面和数据链路。
4. 持久化方式：V1 使用客户端本地 `workspacePreference`。
5. 偏好字段：`contactProfileSummaryVisibilityOverrides` 或等价字段。
6. 保存模型：override map，不保存完整字段列表。
7. 交互入口：客户属性面板内紧凑两列显示资料字段和标签项，普通项左侧为编辑控件、右侧为 `显示` 复选框，多选和多行输入按标题行 + 内容行处理。
8. 保存方式：勾选即保存，失败回滚。
9. 恢复默认：V1 必须提供，清空当前业务员 override。
10. 本轮不做字段排序、字段分组模板、后端用户偏好服务、跨设备同步、平台级独立配置；不改变标签项业务含义、选项配置、排序规则和保存语义。

启动后执行规则：

1. 不得因为阶段较长而无故停止。
2. 不得在执行中临时要求用户补充本应启动前确认的信息。
3. 不得将新增想法或范围变化塞入本轮；新增需求只能记录为后续迭代建议。
4. 不得绕过阶段门禁以追求表面完成。
5. 不得只修 WhatsApp 或只修 Telegram。
6. 不得只改视觉开关但不持久化。
7. 不得以本地 mock、截图假象或未落库状态冒充完成。
8. 若出现不可自行消除的硬阻塞，必须记录阻塞事实、影响范围、已尝试动作和恢复条件；这属于异常阻塞，不得视为正常暂停。
9. 如果用户明确中断或变更目标，以用户最新指令为准，但必须记录中断点和未完成阶段。

## Execution Status

当前阶段：`P6 2026-05-20 修订实现与构建已完成，待真实会话态 CDP 补验`

当前执行入口：本文件。

启动许可：`已满足 / 已启动执行`

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 已确认本需求为业务员级显示偏好。
4. 已确认 V1 使用本地 `workspacePreference`，不引入后端用户偏好服务。
5. 已确认客户列表和对话顶部必须共用统一解析函数。
6. 已确认资料字段或标签项无值不得展示空标签、空胶囊或空占位。
7. 本长程开发任务 / 无人值守执行文档已创建。
8. 需求方案、迭代计划与本文件已完成回链。
9. 历史 P0 已完成，真实摘要渲染集中在 `apps/desktop-main/src/contact-profile-runtime.ts`，历史客户属性面板集中在 `apps/desktop-main/src/local-plugin-artifacts.ts`；2026-05-20 修订需同时审计 `apps/desktop-renderer/src/App.tsx` 与 `apps/desktop-renderer/src/styles.css`。
10. 历史 P1 已完成，`workspacePreference` 扩展 `contactProfileSummaryVisibilityOverrides` 并完成 SQLite 兼容迁移、snapshot 读写、IPC / preload / runtime bridge。
11. 历史 P2 已完成，2026-05-20 修订需补齐资料字段和标签项统一解析、命名空间 key 兼容和同名冲突测试。
12. 历史 P3 已完成，2026-05-20 修订需补齐标签项 `显示` 复选框、侧滑不降级和输入控件可编辑感。
13. 历史 P4 已完成，2026-05-20 修订需验证资料字段和标签项均能同步影响客户列表与对话顶部。
14. 历史 P5 自动化回归已完成；2026-05-20 修订完成后必须重新执行相关构建、测试、diff 检查和 CDP 验证。
15. 2026-05-20 已完成 `profile:<fieldKey>` / `tag:<itemId>` 命名空间兼容与归一化。
16. 2026-05-20 已补齐资料字段和标签项的统一 `显示` 复选框，React 侧滑与注入式客户属性面板均已覆盖。
17. 2026-05-20 已增强客户属性输入框、下拉、多选、多行输入默认、hover、focus、disabled 的可编辑感。
18. 2026-05-20 已完成摘要装饰侧对资料字段与标签项的统一解析，隐藏项不会在客户列表或对话顶部产生空标签。

下一步：

1. 用户或测试人员打开 WhatsApp / Telegram 的具体客户会话后，补做客户属性表单真实交互 CDP 验证。
2. 验证复选框切换后客户列表与对话顶部摘要秒级刷新。
3. 验证亮色 / 暗色下输入框、下拉、多选、多行输入和复选框均具备明确可编辑感。

阻塞项：

1. 无。

最近一次验证：

1. 2026-05-08 需求方案复审达到生产级可锁定标准。
2. 2026-05-08 迭代计划已锁定。
3. 2026-05-08 长程执行文档已创建并完成回链。
4. 2026-05-08 `npm run build -w @kt4/contracts && npm run type-check -w @kt4/desktop-main && npm run type-check -w @kt4/desktop-preload` 通过。
5. 2026-05-08 `npm run build -w @kt4/desktop-main && node --test apps/desktop-main/test/contact-profile-runtime.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js` 通过。
6. 2026-05-08 `node --test apps/desktop-main/test/telegram-runtime-injection.test.js` 通过。
7. 2026-05-08 `npm run build -w @kt4/desktop-preload` 通过。
8. 2026-05-08 `git diff --check` 通过。
9. 2026-05-20 `git diff --check` 通过。
10. 2026-05-20 `npm run build:desktop-shell` 通过。
11. 2026-05-20 客户资料与 WhatsApp / Telegram 注入回归 70/70 通过。
12. 2026-05-20 CDP 可连接并确认桌面页加载当前构建资源；当前未进入具体客户会话，客户属性表单交互证据待会话态补验。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、启动许可、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读需求方案和迭代计划。
3. 如发现代码事实、运行态证据或文档要求不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文档 `全流程验证归档记录`。
5. 每次阶段推进后必须同步更新迭代计划文档的 `Execution Status`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文档的 `Execution Status`、`启动前一次性确认清单`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认业务边界、持久化方式、交互形态、验收标准没有变化。
3. 读取锁定迭代计划，确认当前阶段、阶段门禁、验证项和依赖关系。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 工作集路径、当前分支、最近提交和未跟踪文件。
6. 若上一阶段未完成，必须从未完成阶段继续；不得跳阶段，不得跳过门禁。
7. 若启动许可仍为 `未满足`，不得进入实现，只能补齐启动前置条件。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`
2. 本文件 `阶段状态表`
3. 本文件 `全流程验证归档记录`
4. 本文件 `阻塞记录`
5. 迭代计划文档 `Execution Status`

## 启动前一次性确认清单

| 编号 | 确认项 | 状态 | 说明 |
| --- | --- | --- | --- |
| C1 | 需求方案已锁定 | 已确认 | `docs/desktop-contact-profile-summary-display-preferences-requirements-v1.md` |
| C2 | 迭代计划已锁定 | 已确认 | `docs/desktop-contact-profile-summary-display-preferences-iteration-plan-v1.md` |
| C3 | 业务作用域冻结 | 已确认 | 业务员级，跨平台、跨账号、跨客户统一生效 |
| C4 | 持久化方式冻结 | 已确认 | V1 使用本地 `workspacePreference` |
| C5 | 交互入口冻结 | 已确认 | 客户属性面板内紧凑两列，资料字段和标签项均提供 `显示` 复选框 |
| C6 | 默认规则冻结 | 已确认 | 无 override 时继承后台 `listVisible` 或现有默认摘要规则 |
| C7 | 恢复默认规则冻结 | 已确认 | 清空当前业务员 override |
| C8 | 非目标冻结 | 已确认 | 不做排序、跨设备同步、后端偏好服务；不改变标签项业务含义和保存语义 |
| C9 | local-dev 工作区确认 | 已确认 | 实现源头为 `local-dev:/Volumes/DataDocument/CodeSpace/bj` |
| C10 | 无需额外人工资料 | 已确认 | 启动开发前无待补充业务口径 |

## 业务范围刚性约束

必须实现：

1. `workspacePreference` 新增业务员级摘要显示 override。
2. 偏好按当前登录 `userId` 隔离。
3. 客户属性面板内紧凑两列显示资料字段和标签项，并分别提供 `显示` 复选框。
4. 可配置字段列表和 `显示` 复选框。
5. 勾选即保存，失败回滚。
6. `恢复默认` 操作。
7. `resolveContactProfileSummaryVisibility(...)` 或等价统一函数。
8. `resolveVisibleContactProfileSummaryFields(...)` 或等价统一函数。
9. 客户列表摘要接入统一函数。
10. 对话顶部摘要接入统一函数。
11. WhatsApp / Telegram 双平台一致生效。
12. 资料字段或标签项无值不渲染空标签、空胶囊或空占位。
13. 本地持久化、解析规则、属性面板、双平台 runtime 注入测试。
14. CDP 或运行态截图验证。

禁止实现：

1. 单客户配置。
2. 单平台配置。
3. 单社交账号配置。
4. 单会话配置。
5. 客户列表和对话顶部独立开关。
6. 字段排序、拖拽、置顶、分组模板。
7. 改变标签项的业务含义、选项配置、排序规则和保存语义。
8. 后台全局字段配置改造。
9. 后端用户偏好服务。
10. 跨设备同步。
11. 修改客户档案字段值。
12. 修改自动建档、默认语言、翻译、风控、客服反馈、重粉检测等无关链路。

## 阶段状态表

| 阶段 | 名称 | 状态 | 强制门禁 |
| --- | --- | --- | --- |
| P0 | 代码事实审计与入口冻结 | 已完成 | 已定位真实摘要渲染、属性面板和 local persistence 入口 |
| P1 | 本地持久化合同扩展 | 已完成 | 已按 `userId` 隔离，不破坏现有 `workspacePreference` |
| P2 | 摘要对象解析函数 | 已完成 | 资料字段和标签项共用摘要可见性解析，使用命名空间 key |
| P3 | 属性面板交互 | 已完成 | 侧滑表单不降级，资料字段和标签项均有显示复选框，输入控件具备可编辑感 |
| P4 | 客户列表与对话顶部接入 | 已完成 | WhatsApp / Telegram 共用装饰结果与刷新机制 |
| P5 | 登录隔离、刷新恢复与回归 | 已完成 | 自动化验证覆盖偏好读写、刷新和双端注入 |
| P6 | 运行态验证与归档 | 部分完成 | 构建与 CDP 目标加载已验证；当前未打开具体客户会话，表单交互需补验 |

## 各阶段强制门禁

### P0. 代码事实审计与入口冻结

必须完成：

1. 定位客户列表摘要渲染入口。
2. 定位对话顶部摘要渲染入口。
3. 定位客户属性面板渲染入口。
4. 定位字段 schema 获取入口。
5. 定位 `workspacePreference` 迁移、读写和 IPC 桥接方式。
6. 记录 WhatsApp / Telegram 是否共用注入面板逻辑。

不得进入 P1，除非已输出涉及文件清单、摘要入口清单和持久化扩展方案。

### P1. 本地持久化合同扩展

必须完成：

1. 合同新增摘要显示 override 字段。
2. local persistence schema / migration 支持该字段。
3. snapshot 读取、保存、恢复和默认值完整。
4. IPC 或 runtime bridge 提供读写能力。
5. 用户隔离测试通过。

不得进入 P2，除非确认现有 `defaultCustomerLanguage`、宽度、缩放、最近平台等偏好未被破坏。

### P2. 摘要对象解析函数

必须完成：

1. 统一解析函数。
2. 默认规则和 override 优先级。
3. 禁用资料字段、禁用标签项、基础身份信息、纯布局项、不可渲染对象过滤。
4. 字段空值不产出摘要项。

不得进入 P3，除非解析函数有单测覆盖显式显示、显式隐藏、无 override 默认规则、禁用对象、空值对象和 `profile:` / `tag:` 同名 key 不互相影响。

### P3. 属性面板交互

必须完成：

1. 客户属性面板内紧凑两列显示资料字段和标签项。
2. 可配置字段复选框。
3. 勾选即保存。
4. 保存失败回滚。
5. 恢复默认。
6. 暗色 / 亮色可读。

不得进入 P4，除非复选框不影响字段值或标签值保存，且输入框、下拉、多选、多行输入在默认状态即可识别为可编辑。

### P4. 客户列表与对话顶部接入

必须完成：

1. 客户列表摘要接入统一函数。
2. 对话顶部摘要接入统一函数。
3. WhatsApp / Telegram 均接入。
4. 切客户、切平台后重新计算摘要。
5. 资料字段或标签项无值不渲染空标签。

不得进入 P5，除非双平台 runtime 测试覆盖一致性。

### P5. 登录隔离、刷新恢复与回归

必须完成：

1. 刷新后偏好保留。
2. 重启后偏好保留。
3. 同业务员退出后重新登录偏好保留。
4. 另一个业务员不继承偏好。
5. 默认语言、客户档案编辑、标签编辑、翻译、托管输入框回归。

不得进入 P6，除非用户隔离和关键回归测试通过。

### P6. 运行态验证与归档

必须完成：

1. 启动 local-dev 客户端。
2. CDP 检查 WhatsApp 或 Telegram 真实对话界面。
3. 验证隐藏字段同时从客户列表和对话顶部消失。
4. 验证恢复默认回到默认规则。
5. 保存亮色和暗色证据。
6. 更新本文档验证记录和阶段状态。

不得标记完成，除非测试命令与运行态证据都已归档。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 结果 | 证据 |
| --- | --- | --- | --- | --- |
| 2026-05-08 | 文档 | 需求方案复审 | 通过 | 需求方案已锁定 |
| 2026-05-08 | 文档 | 迭代计划锁定 | 通过 | 迭代计划已锁定 |
| 2026-05-08 | 文档 | 长程执行文档创建 | 通过 | 本文件 |
| 2026-05-08 | P1/P2 | 合同、主进程、preload 类型检查 | 通过 | `npm run build -w @kt4/contracts && npm run type-check -w @kt4/desktop-main && npm run type-check -w @kt4/desktop-preload` |
| 2026-05-08 | P2/P4 | 摘要显示 override 解析与 WhatsApp 注入回归 | 通过 | `npm run build -w @kt4/desktop-main && node --test apps/desktop-main/test/contact-profile-runtime.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js`，30/30 passed |
| 2026-05-08 | P4/P5 | Telegram 注入回归 | 通过 | `node --test apps/desktop-main/test/telegram-runtime-injection.test.js`，30/30 passed |
| 2026-05-08 | P1 | preload 构建 | 通过 | `npm run build -w @kt4/desktop-preload` |
| 2026-05-08 | P5 | diff 空白检查 | 通过 | `git diff --check` |
| 2026-05-08 | P6 | CDP 可用性检查 | 待验证 | `http://127.0.0.1:9222/json/list` 可连接，但当前目标是旧 release 进程，不能作为本次 UI 证据 |
| 2026-05-20 | P0/P2/P3/P4 | 修订实现审计与关键异常搜索 | 通过 | `rg -n "ContactTagSchemaV1\[items\]|itemType === divider|return ;|startsWith\(profile|typeof value !== object|!== function|=== telegram|=== whatsapp|renderPanelFieldRow\(label, controlHtml, colorControl, layout\)" ...` 无命中 |
| 2026-05-20 | P5 | diff 空白检查 | 通过 | `git diff --check` |
| 2026-05-20 | P5 | 桌面 shell 构建 | 通过 | `npm run build:desktop-shell`，contracts / main / preload / renderer 均通过 |
| 2026-05-20 | P2/P4/P5 | 客户资料与 WhatsApp / Telegram 注入回归 | 通过 | `npm run build -w @kt4/desktop-main && node --test apps/desktop-main/test/contact-profile-runtime.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js apps/desktop-main/test/telegram-runtime-injection.test.js`，70/70 passed |
| 2026-05-20 | P6 | CDP 目标与当前构建资源校验 | 通过 | `http://127.0.0.1:9222/json/list` 可连接；桌面页加载 `index-B09cgemm.js` / `index-BSHn7uOr.css` |
| 2026-05-20 | P6 | CDP 客户属性容器探测 | 部分通过 | `.platform-contact-profile-dock` 存在；当前客户端处于 WhatsApp 平台主页打开中，未进入具体客户会话，客户属性表单输入控件和复选框真实交互需在会话态补验 |

后续执行必须追加：

1. 单测命令和结果。
2. 类型检查命令和结果。
3. `git diff --check` 结果。
4. CDP 截图或 JSON 证据路径。
5. 任何失败验证的修复记录。

## 阻塞记录

当前阻塞：

1. 无。

历史阻塞记录：

1. 2026-05-08 / P6 / 当时 CDP 目标为已运行旧 release 应用，不是当时刚构建产物，仅影响历史截图归档。

后续如出现阻塞，必须记录：

1. 阻塞时间。
2. 阻塞阶段。
3. 阻塞事实。
4. 影响范围。
5. 已尝试动作。
6. 恢复条件。
7. 是否需要用户确认。

## 禁止未经授权裁剪与变更需求

严格禁止：

1. 删除 `恢复默认`。
2. 改成本地内存状态而不持久化。
3. 改成客户级、平台级、账号级或会话级配置。
4. 只影响客户列表，不影响对话顶部。
5. 只影响 WhatsApp，不影响 Telegram。
6. 绕过统一解析函数。
7. 允许禁用字段通过偏好强制显示。
8. 因实现困难取消保存失败回滚。
9. 引入字段排序、后端用户偏好服务、标签项业务语义改造等超出 V1 范围内容。
10. 以“后续再补”为由跳过测试、CDP 验证或执行状态更新。

如确需变更范围，必须先暂停执行，记录变更原因、影响面和待用户确认项；未经用户明确同意不得继续。

## 回滚与恢复策略

如果实现导致异常：

1. 可以回滚本轮代码改动，但不得删除已锁定文档。
2. 数据层新增字段必须具备默认值和兼容读取，避免旧数据崩溃。
3. 偏好读取失败必须回退后台默认规则。
4. 偏好保存失败必须回滚 UI。
5. 回滚后必须重新跑相关测试和 `git diff --check`。

## 完成定义

只有同时满足以下条件，才能将本任务标记为完成：

1. P0 到 P6 全部完成。
2. 需求方案、迭代计划和本文档状态引用一致。
3. 所有阶段门禁满足。
4. 全流程验证归档记录完整。
5. 无未处理阻塞。
6. 未裁剪任何锁定需求。
7. 未引入超出 V1 范围的功能。
8. 相关代码已通过测试、类型检查和 diff 检查。
9. 运行态 CDP 或截图验证通过。
