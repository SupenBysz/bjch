# 客户端客户属性摘要显示偏好迭代计划 V1

状态：已锁定
创建日期：2026-05-08
最近修订日期：2026-05-08
最近审阅日期：2026-05-08
锁定日期：2026-05-08

需求方案：`docs/desktop-contact-profile-summary-display-preferences-requirements-v1.md`
长程执行：`docs/desktop-contact-profile-summary-display-preferences-unattended-task-v1.md`

## Execution Status

当前阶段：`P6 待重启后运行态验证`
当前执行入口：`docs/desktop-contact-profile-summary-display-preferences-unattended-task-v1.md`

已完成：

1. 已完成需求方案修订。
2. 已明确本需求是业务员级显示偏好，不是客户级、平台级或账号级配置。
3. 已明确 V1 使用客户端本地持久化 `workspacePreference` 通道。
4. 已明确客户列表和对话顶部必须共用同一套解析函数。
5. 需求方案已锁定。
6. 迭代计划已锁定。
7. 长程开发任务 / 无人值守执行文档已创建并设为当前执行入口。
8. P0 代码事实审计完成，真实入口为主进程 contact-profile runtime、local persistence、preload bridge 与共享注入面板。
9. P1 本地持久化合同扩展完成。
10. P2 摘要显示解析和 override 优先级完成。
11. P3 属性面板 `摘要显示` 设置区完成。
12. P4 客户列表和对话顶部摘要接入完成。
13. P5 类型检查、构建、WhatsApp / Telegram 注入测试和 diff 检查通过。

下一步：

1. 重启或重新打包启动当前源码产物。
2. 用 CDP 验证客户属性面板 `摘要显示`、勾选即时保存、客户列表和对话顶部同步变化、恢复默认。
3. 运行态验证通过后将长程执行文档与本计划 P6 标记完成。

阻塞项：

1. 当前 CDP 指向已运行旧 release 应用，不是本次刚构建产物；P6 运行态截图需在重启当前产物后完成。

最近一次验证：

1. 2026-05-08 需求方案复审达到可锁定标准。
2. 2026-05-08 迭代计划已锁定，长程执行入口已补齐。
3. 2026-05-08 contracts build、desktop-main / desktop-preload type-check 通过。
4. 2026-05-08 desktop-main build、contact-profile-runtime、whatsapp-runtime-injection、telegram-runtime-injection 测试通过。
5. 2026-05-08 desktop-preload build 通过。
6. 2026-05-08 `git diff --check` 通过。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 接力执行者必须先阅读本节，再阅读需求方案。
3. 发现需求、代码事实或运行态证据冲突时，必须记录阻塞，不得自行裁剪。
4. 长程执行文档创建后，必须把当前执行入口更新为长程执行文档路径。

## 迭代目标

在客户属性面板中新增业务员级属性摘要显示偏好，使业务员可以控制哪些客户属性显示在客户列表和对话区域顶部。该偏好对当前业务员名下所有社交平台、所有社交账号和所有客户统一生效，只影响摘要展示，不影响客户档案数据、字段编辑、后台字段配置、翻译、风控和自动建档。

## 范围约束

必须实现：

1. 客户属性摘要显示偏好存储在业务员级 `workspacePreference`。
2. 新增 `contactProfileSummaryVisibilityOverrides` 或等价字段。
3. 按 `userId + fieldKey` 语义隔离偏好。
4. 属性面板内新增独立 `摘要显示` 折叠设置区。
5. 每个可配置字段提供 `显示` 复选框。
6. 勾选即保存，保存失败回滚 UI。
7. 提供 `恢复默认` 操作，清空当前业务员 override。
8. 客户列表和对话顶部共用统一解析函数。
9. 字段无值时不展示空标签、空胶囊或空占位。
10. WhatsApp 和 Telegram 两端摘要显示一致。
11. 单测覆盖持久化、解析规则、UI 状态和双端 runtime 注入。
12. CDP 或运行态截图验证至少覆盖一个社交平台真实界面。

禁止实现：

1. 单个客户维度配置。
2. 单个平台、单个社交账号、单个会话维度配置。
3. 客户列表和对话顶部拆成两套独立开关。
4. 字段排序、拖拽、置顶、分组模板。
5. 标签摘要显示偏好。
6. 后台全局字段配置改造。
7. 后端用户偏好服务或跨设备同步。
8. 修改客户档案字段值、自动建档、默认语言、翻译、风控、客服反馈等无关链路。

## 建议落点文件

合同与持久化：

1. `packages/contracts/src/local-persistence.ts`
2. `apps/desktop-main/src/local-persistence-runtime.ts`
3. `apps/desktop-main/src/index.ts`
4. `apps/desktop-preload/src/index.ts`

运行时注入与客户属性面板：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`

测试：

1. `apps/desktop-main/test/telegram-runtime-injection.test.js`
2. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
3. `apps/desktop-main/test/local-persistence-runtime.test.*`
4. 现有与 local persistence、contact profile、runtime bridge 相关测试。

说明：实际改动必须以 P0 代码审计结果为准，不得因为计划列名而强行修改无关文件。

## 阶段计划

### P0. 代码事实审计与入口冻结

任务：

1. 确认客户列表摘要渲染入口。
2. 确认对话顶部摘要渲染入口。
3. 确认客户属性面板渲染和字段 schema 获取入口。
4. 确认当前 `workspacePreference` schema、迁移和 IPC 读写方式。
5. 确认 WhatsApp / Telegram 是否共用同一段注入面板逻辑。
6. 记录当前摘要默认展示规则和空值处理方式。

阶段门禁：

1. 必须以 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 最新源码为准。
2. 必须先定位真实渲染入口，不允许只按文档猜测。
3. 必须确认客户列表和对话顶部是否已经共用摘要构建逻辑。
4. 必须确认 local persistence 迁移方式。

验证：

1. 输出涉及文件清单。
2. 输出摘要渲染入口清单。
3. 输出持久化字段扩展方案。

### P1. 本地持久化合同扩展

任务：

1. 在 local persistence 合同中新增 `contactProfileSummaryVisibilityOverrides`。
2. 在本地 SQLite registry 迁移中增加对应字段，建议使用 JSON 字符串存储 override map。
3. 扩展快照读取、保存、恢复和默认值。
4. 增加主进程 IPC 或 runtime bridge 方法，用于读取和保存摘要显示偏好。
5. 确保偏好按当前 `authRuntime.snapshot().userId` 写入。

阶段门禁：

1. 不允许 renderer 或注入脚本直接读写 SQLite。
2. 不允许偏好跨业务员串用。
3. 不允许保存完整字段列表。
4. 不允许破坏现有 `defaultCustomerLanguage`、工作区宽度、缩放、最近平台等偏好。

验证：

1. 单测覆盖新字段默认值。
2. 单测覆盖保存 override map。
3. 单测覆盖切换 `userId` 后偏好隔离。
4. 单测覆盖恢复默认清空 override。

### P2. 摘要字段解析函数

任务：

1. 实现 `resolveContactProfileSummaryVisibility(field, preference)`。
2. 实现 `resolveVisibleContactProfileSummaryFields(fields, preference)`。
3. 统一处理 `isEnabled=false`、基础身份信息、标签字段、不可渲染字段。
4. 用户 override 优先于后台默认显示规则。
5. 无 override 时继承 `listVisible` 或现有默认摘要规则。
6. 字段无值时不产出摘要项。

阶段门禁：

1. 客户列表、对话顶部、属性面板复选框状态必须共用该解析能力。
2. 不允许任一调用方绕过解析函数自行拼字段。
3. 不允许禁用字段通过 override 强制显示。

验证：

1. 单测覆盖显式显示、显式隐藏和无 override 默认规则。
2. 单测覆盖后台新增字段按默认规则显示。
3. 单测覆盖后台禁用字段始终不显示。
4. 单测覆盖空值字段不产出空标签。

### P3. 属性面板交互

任务：

1. 在客户属性面板增加独立 `摘要显示` 折叠设置区。
2. 渲染可配置字段列表。
3. 每个字段展示字段名称和 `显示` 复选框。
4. Tooltip 使用 `用于客户列表和对话顶部`。
5. 勾选即保存，保存失败回滚并提示。
6. 增加 `恢复默认` 操作。
7. 设置区与字段值编辑区视觉分离。
8. 暗色和亮色主题下均保持可读。

阶段门禁：

1. 不允许复选框混入字段值编辑行。
2. 不允许用户误解为修改客户属性值。
3. 不允许保存失败后 UI 状态和真实偏好不一致。
4. 不允许大段说明文案挤占属性面板。

验证：

1. 单测或源码断言覆盖设置区入口、复选框文案、Tooltip 文案。
2. 单测覆盖保存失败回滚。
3. 单测覆盖恢复默认。
4. CDP 或截图验证设置区在亮色和暗色下可读。

### P4. 客户列表与对话顶部接入

任务：

1. 客户列表摘要接入统一解析函数。
2. 对话顶部摘要接入统一解析函数。
3. 切换客户后使用当前业务员偏好重新计算摘要。
4. 切换平台后沿用同一业务员偏好。
5. 字段无值时不渲染空标签。
6. 字段过多时保持现有布局稳定策略。

阶段门禁：

1. 不允许只修客户列表不修对话顶部。
2. 不允许只修 WhatsApp 不修 Telegram。
3. 不允许摘要区域撑破容器、错位或闪烁。
4. 不允许空白标签或空胶囊回归。

验证：

1. 单测覆盖客户列表摘要过滤。
2. 单测覆盖对话顶部摘要过滤。
3. 单测覆盖 WhatsApp / Telegram runtime snippet 均包含统一偏好逻辑。
4. CDP 验证至少一个平台真实界面中隐藏字段同时从客户列表和顶部摘要消失。

### P5. 登录隔离、刷新恢复与回归

任务：

1. 验证刷新后偏好保留。
2. 验证重启客户端后偏好保留。
3. 验证同一业务员退出后重新登录偏好保留。
4. 验证另一个业务员登录后不继承前一个业务员偏好。
5. 回归默认语言、客户档案编辑、标签编辑、翻译和托管输入框不受影响。

阶段门禁：

1. 不允许偏好泄漏到其他业务员。
2. 不允许恢复失败时使用上一用户残留状态。
3. 不允许影响客户属性保存。

验证：

1. local persistence 单测覆盖用户隔离。
2. runtime 单测覆盖偏好快照变化后摘要重算。
3. `git diff --check` 通过。
4. 相关桌面端测试通过。

### P6. 运行态验证与归档

任务：

1. 启动 local-dev 客户端。
2. 使用 CDP 打开 WhatsApp 或 Telegram 真实对话界面。
3. 验证取消显示字段后，客户列表和对话顶部同步隐藏。
4. 验证恢复默认后，摘要回到后台默认规则。
5. 保存亮色和暗色截图。
6. 更新执行文档中的验证记录。

阶段门禁：

1. 必须有运行态截图或等效 CDP 证据。
2. 必须记录验证账号、平台、验证字段和结果。
3. 发现 UI 问题必须修复后再进入完成状态。

验证：

1. CDP 截图归档。
2. 测试命令输出归档。
3. 执行状态更新为完成或等待体验验收。

## 质量门槛

提交前必须满足：

1. 需求方案和迭代计划路径互相引用正确。
2. 类型检查通过。
3. 相关桌面端单测通过。
4. `git diff --check` 通过。
5. WhatsApp / Telegram runtime 注入测试通过。
6. local persistence 新增字段测试通过。
7. 运行态 CDP 或截图验证完成。

## 破坏性检查

必须确认不破坏：

1. 客户属性面板字段查看和编辑。
2. 客户标签查看和编辑。
3. 客户列表原有身份信息展示。
4. 对话顶部客户身份信息展示。
5. 默认客户语言和客户语言解析。
6. WhatsApp / Telegram 托管输入框。
7. 翻译、风控、客服反馈、重粉检测入口。
8. 现有 workspacePreference 字段。

## 验收清单

1. 业务员可在客户属性面板打开 `摘要显示` 设置。
2. 业务员可勾选或取消字段显示。
3. 取消字段后，客户列表摘要不再显示该字段。
4. 取消字段后，对话顶部摘要不再显示该字段。
5. 字段仍可在客户属性面板中查看和编辑。
6. WhatsApp 与 Telegram 使用同一业务员偏好。
7. 刷新、重启、同业务员重新登录后偏好仍存在。
8. 其他业务员不继承该偏好。
9. 恢复默认后回到后台字段配置或系统默认规则。
10. 字段无值时不出现空白标签、空胶囊或空占位。
11. 后台禁用字段不会被偏好强制显示。
12. 布局无错位、撑宽或闪烁。

## 后续迭代

本轮不处理，但可作为后续方向：

1. 摘要字段排序。
2. 客户列表和对话顶部独立配置。
3. 标签摘要显示偏好。
4. 团队默认摘要模板。
5. 后端用户偏好服务与跨设备同步。
