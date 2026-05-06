# 客户端快捷回复写入托管输入框迭代计划 V1

状态：已锁定
创建日期：2026-05-06
最近修订日期：2026-05-06
锁定日期：2026-05-06

需求方案：`docs/desktop-quick-reply-managed-composer-sync-requirements-v1.md`
长程执行：`docs/desktop-quick-reply-managed-composer-sync-unattended-task-v1.md`

## Execution Status

当前阶段：`P5 阻塞`
当前执行入口：`docs/desktop-quick-reply-managed-composer-sync-unattended-task-v1.md`

已完成：

1. 问题已完成代码级定位。
2. 已确认影响入口包括快捷话术插入和画像建议插入。
3. 已确认根因是 `injectComposerText` 未优先接入托管输入框链路。
4. 长程开发任务/无人值守执行文档已创建并完成回链。
5. P1-P4 已执行完成，自动化门禁均通过。
6. Telegram 真实运行态 smoke 已通过，`replaceExisting=true/false` 与 `composerTargetKind=managed` 已归档。

下一步：

1. 继续定位 WhatsApp `missing-handle`。
2. 完成 WhatsApp 真实运行态验证。
3. 补齐双平台最终归档并关闭 P5。

阻塞项：

1. WhatsApp 真实运行态返回 `missing-handle`，当前无法完成 P5 双平台门禁。

最近一次验证：

1. 2026-05-06 已确认 `social-quick-toolbar-injection.ts` 中两个入口统一调用 `bridge.injectComposerText(...)`。
2. 2026-05-06 已完成 `injectRuntimeComposerText(...)` 托管输入框优先接线。
3. 2026-05-06 `npm run test:desktop-main` 通过，`218 pass / 0 fail`。
4. 2026-05-06 `npm run type-check -w @kt4/desktop-main` 通过。
5. 2026-05-06 `git diff --check` 通过。
6. 2026-05-06 Telegram 真实运行态验证通过，`forceWorkspaceRuntimeProbe` 返回 `composerTargetKind=managed`。
7. 2026-05-06 WhatsApp `forceWorkspaceRuntimeProbe` 返回 `missing-handle`。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断后接力者必须先阅读本节，再阅读需求方案。
3. 如发现需求冲突，必须记录阻塞，不得自行裁剪。
4. 进入实现阶段后，必须同步更新长程执行文档中的 Execution Status、阶段状态表和验证归档。

## 迭代目标

在不破坏现有托管输入框发送保护链路的前提下，修复快捷回复和画像建议插入文本时未写入托管输入框的问题，并完成统一收口：

1. 托管输入框存在时，插入目标必须是托管输入框。
2. 插入后状态刷新必须与用户手输等价。
3. 托管输入框不存在时，旧原生 composer 回退仍可用。

## 范围约束

必须实现：

1. 统一的输入目标优先级：托管输入框优先，原生 composer 回退。
2. 快捷话术与画像建议共用同一套修复。
3. WhatsApp 与 Telegram 共用同一套业务规则，仅保留平台适配差异。
4. 补齐自动化测试和最少诊断字段。
5. 锁定 `replaceExisting=true/false` 的具体行为，不留实现期自由裁量。

禁止实现：

1. 单独为快捷话术做 UI 级假回填。
2. 单独为画像建议再写一套注入逻辑。
3. 扩展到发送保护、翻译模型、客户档案、配额、caption、编辑消息等无关范围。
4. 把原生 composer 再次改回用户可见主输入框。

## 阶段计划

### P0. 入口冻结与真实修改点确认

任务：

1. 冻结快捷话术、画像建议插入入口。
2. 冻结 `injectRuntimeComposerText(...)` 当前真实实现入口。
3. 冻结 WhatsApp / Telegram 托管输入框选择器与状态刷新入口。
4. 标记需要补的测试文件。

建议文件：

1. `apps/desktop-main/src/social-quick-toolbar-injection.ts`
2. `apps/desktop-main/src/index.ts`
3. `apps/desktop-main/src/local-plugin-artifacts.ts`
4. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
5. `apps/desktop-main/test/telegram-runtime-injection.test.js`

阶段门禁：

1. 不把测试 fixture 当真实入口。
2. 不把 UI 表象问题误判成快捷回复数据问题。
3. 明确这是统一桥接入口问题，而不是两个业务入口分别出错。

验证：

1. 代码引用关系已记录。
2. 影响入口已列明。

### P1. 输入目标解析收口

任务：

1. 为 `injectRuntimeComposerText(...)` 增加托管输入框优先解析。
2. 按平台识别 WhatsApp / Telegram 托管输入框选择器。
3. 托管输入框存在时，优先调用托管输入框统一写入入口。
4. 托管输入框不存在时，保留旧原生 composer 回退。
5. selector + DOM 写值只作为 fallback，不作为主方案。

阶段门禁：

1. 不改对外 IPC 合同。
2. 选择器必须覆盖当前真实托管输入框属性，不允许猜测性命名。
3. 不破坏未启用托管输入框的旧场景。
4. 不允许把“直接写 DOM value”锁成主路径。

验证：

1. 单元测试覆盖托管输入框优先命中。
2. 单元测试覆盖统一写入入口优先于 DOM fallback。
3. 单元测试覆盖托管输入框缺失时原生回退。

### P2. 托管输入框写入与状态同步

任务：

1. 新增统一托管输入框文本写入函数。
2. 保持 `replaceExisting` 语义不变。
3. 写入后触发与用户手输等价的 input 状态链路。
4. 同步刷新：
   - 草稿
   - 发送按钮
   - 译文预览
   - 诊断状态
5. 明确 `replaceExisting=false` 的追加换行规则与光标落点。
6. 确保草稿版本递增。
7. 避免只改 value 不改状态机。

阶段门禁：

1. 插入成功后，用户必须立即可见。
2. 插入成功后，按钮和预览状态必须同步。
3. 不允许出现“看得见文本但状态没刷新”的半成功。
4. `replaceExisting=true` 与 `replaceExisting=false` 必须有稳定且一致的行为。

验证：

1. 测试断言托管输入框文本变化。
2. 测试断言发送按钮状态刷新。
3. 测试断言译文预览刷新被触发。
4. 测试断言草稿版本或草稿内容同步更新。
5. 测试断言 `replaceExisting=false` 时按锁定规则追加换行。

### P3. 共用入口回归与脏状态防护

任务：

1. 回归快捷话术插入。
2. 回归画像建议插入。
3. 防止文本只进入原生 transport composer。
4. 增加失败路径显式返回，避免误报成功。
5. 如托管输入框预期存在却找不到，返回清晰错误。

阶段门禁：

1. 两个入口不能分别修成两套行为。
2. 原生 composer 不允许留下用户不可见脏文本。
3. 失败路径不能假成功。
4. 不能通过“仅改焦点”规避根因。

验证：

1. 快捷话术插入通过。
2. 画像建议插入通过。
3. 失败路径测试通过。
4. 原生 composer 脏文本防护断言通过。

### P4. 自动化与诊断补齐

任务：

1. 在现有 WhatsApp / Telegram runtime 测试中新增快捷注入断言。
2. 诊断输出补齐 `composerTargetKind` 等关键字段。
3. 补齐双平台最小运行态探针验证准备。

建议诊断字段：

1. `composerTargetKind`
2. `managedComposerPresent`
3. `managedComposerTextCharCount`
4. `lastInjectedSource`
5. `lastInjectedReplaceExisting`

阶段门禁：

1. 自动化覆盖双平台。
2. 诊断字段能证明文本到底写到了哪一层。
3. 不只靠截图验收。

验证：

1. `npm run test:desktop-main` 通过。
2. `npm run type-check -w @kt4/desktop-main` 通过。
3. `git diff --check` 通过。

### P5. 真实运行态 smoke

任务：

1. 在 `local-dev` 启动当前桌面客户端。
2. 使用 WhatsApp 托管输入框场景验证快捷话术插入。
3. 使用 WhatsApp 托管输入框场景验证画像建议插入。
4. 使用 Telegram 托管输入框场景验证快捷话术插入。
5. 使用 Telegram 托管输入框场景验证画像建议插入。
6. 读取运行态诊断，确认 `composerTargetKind=managed`。

阶段门禁：

1. 双平台都必须过，不允许只验一个平台。
2. 快捷话术与画像建议都必须验，不允许只验一个入口。
3. 必须读取运行态诊断，不只看截图。
4. 任一场景若落到 `native`，该阶段不得通过。

验证：

1. `local-dev` 运行态 smoke 记录已归档。
2. 双平台四个核心场景验证通过。
3. 诊断快照确认目标层为托管输入框。

## 质量门槛

1. 不允许只修一个平台。
2. 不允许只修一个业务入口。
3. 不允许通过改焦点规避根因。
4. 不允许在实现中扩大到发送链路重构。
5. 不允许引入新的原文误发风险。
6. 未完成 P5 真实运行态 smoke，不得宣称该需求完成。

## 与现有功能的兼容要求

1. 不破坏托管输入框现有草稿隔离。
2. 不破坏托管输入框现有发送保护状态机。
3. 不破坏原生 composer 回退场景。
4. 不破坏 WhatsApp / Telegram 主题跟随与布局逻辑。
5. 不破坏现有快捷回复入口文案、分类与画像建议 UI。

## 风险与应对

| 风险 | 应对 |
| --- | --- |
| 只识别到一个平台的托管选择器 | 平台选择器显式分支，双平台测试同时过 |
| 改写 value 后状态不刷新 | 统一走托管输入处理函数，DOM 写值仅作 fallback |
| 原生回退链路被误删 | 保留无托管输入框时的回退测试 |
| 入口分散导致重复修补 | 只改统一桥接入口，不在业务入口分别打补丁 |

## 交付标准

1. 两个平台托管输入框场景下，快捷回复插入立即可见。
2. 两个平台托管输入框场景下，画像建议插入立即可见。
3. 插入后发送按钮和预览状态刷新正常。
4. 原生 composer 无不可见脏文本残留。
5. 自动化覆盖通过，可支持后续接力实现与回归。
