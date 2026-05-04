# 桌面客户端全局客户默认语言迭代计划 V1

状态：已锁定
创建日期：2026-05-04
锁定日期：2026-05-04
需求方案：`docs/desktop-global-default-customer-language-plan-v1.md`
长程执行：`docs/desktop-global-default-customer-language-unattended-execution-v1.md`

## Execution Status

> 2026-05-05 修订覆盖说明：本文件为历史 V1 迭代计划。新的锁定计划已迁移到 `docs/desktop-default-translation-target-language-iteration-plan-v1.md`。
> 本文件中“不自动建档”和“语言胶囊直接显示来源文案”的旧门禁不再适用于新需求。
> 接力者必须以新计划的 Execution Status 为准。

当前阶段：`P6 进行中`

已完成：

1. 需求方案已修订，明确语言优先级、语言来源、统一解析器、端口默认语义和非目标边界。
2. 本迭代计划已补齐阶段拆分、可接力任务、阶段门禁、验证命令和执行状态入口。
3. 需求方案和迭代计划已于 2026-05-04 锁定。
4. 长程开发任务/无人值守执行文档已创建，并作为后续实现的执行状态台账。
5. P0-P5 已完成实现：合同、持久化、统一解析器、翻译预览/发送链路、用户偏好 UI、端口文案、Telegram/WhatsApp 语言来源展示。
6. 自动化验证已通过。

下一步：

1. 从长程执行文档进入 `P6`。
2. 补齐手动验证：设置/清空/重启恢复、Telegram/WhatsApp CDP。
3. 手动验证通过后再将长程任务标记为完成。

阻塞项：无。

最近一次验证：2026-05-04，`npm run type-check -w @kt4/contracts`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-renderer`、`npm test -w @kt4/desktop-main`、`npm run build -w @kt4/desktop-preload`、`npm run build -w @kt4/desktop-renderer` 均通过；手动验证待执行。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的“当前阶段、已完成、下一步、阻塞项、最近一次验证”。
2. 若实现中断，下一位接力者必须先阅读本节，再阅读需求方案。
3. 若发现需求冲突，不得自行裁剪需求；必须在本节记录阻塞并等待确认。

## 迭代目标

在桌面客户端用户偏好中新增“客户默认语言”，当客户未建档或未设置客户语言时，作为翻译目标语言兜底，并保证预览、发送前翻译、语言胶囊展示使用同一套解析结果。

核心链路：

1. 用户设置全局客户默认语言。
2. 客户档案语言缺失时，目标语言解析器按优先级取端口默认或用户默认。
3. 翻译预览启用。
4. 发送前翻译启用。
5. UI 显示语言来源。
6. 不自动建档，不自动写客户档案，不覆盖已有客户语言。

## 范围约束

必须实现：

1. 用户偏好持久化 `defaultCustomerLanguage`。
2. 统一客户语言解析器。
3. 翻译预览上下文接入统一解析器。
4. 发送前翻译接入统一解析器。
5. 语言胶囊展示来源。
6. 偏好设置 UI 支持设置、修改、清空客户默认语言。
7. Telegram 和 WhatsApp 行为一致。
8. 端口设置文案调整为“端口默认客户语言”。

禁止实现：

1. 自动创建客户档案。
2. 自动写入或覆盖客户档案语言。
3. 新增机构、团队、平台级默认客户语言。
4. 改动 AI、Google、本地翻译通道选择策略。
5. 重构客户档案模型、标签模型、联系人匹配模型。
6. 修改配额、计费或翻译供应商配置。
7. 删除现有端口 `customerLanguage` 字段或做字段级大迁移。

## 阶段计划

### P0. 合同与解析模型冻结

任务：

1. 冻结 `EffectiveCustomerLanguageSource`：
   - `profile`
   - `port_default`
   - `user_default`
   - `manual_override`
   - `missing`
2. 冻结 `EffectiveCustomerLanguageResult`：
   - `targetLang`
   - `targetLangLabel`
   - `source`
   - `matchedContactId`
3. 确认 `ConversationTranslationPreviewContextV1` 是否需要新增来源字段。
4. 确认运行时桥返回字段是否需要向页面脚本暴露来源。

建议文件：

1. `packages/contracts/src/local-persistence.ts`
2. `packages/contracts/src/translation.ts`
3. `apps/desktop-main/src/conversation-translation-preview.ts`
4. `apps/desktop-preload/src/index.ts`

阶段门禁：

1. 合同字段命名稳定。
2. 不破坏现有调用方编译。
3. 文档中的来源枚举与代码枚举一致。

验证：

1. `npm run type-check -w @kt4/contracts`
2. `npm run type-check -w @kt4/desktop-preload`

### P1. 用户偏好持久化

任务：

1. `DesktopWorkspacePreferenceSnapshotV1` 增加 `defaultCustomerLanguage?: string | null`。
2. SQLite `workspace_preference` 增加 `default_customer_language` 可空字段。
3. `ensureSchema` 支持旧库平滑迁移。
4. `loadWorkspacePreference` 返回该字段。
5. `setWorkspacePreference` 支持设置和清空该字段。
6. `snapshot` 和 restore 流程带出该字段。

建议文件：

1. `packages/contracts/src/local-persistence.ts`
2. `apps/desktop-main/src/local-persistence-runtime.ts`
3. `apps/desktop-main/test/*local-persistence*` 或新增本地持久化测试。

阶段门禁：

1. 旧数据库无该列时能自动迁移。
2. 清空默认语言写入 `NULL`。
3. 重启/restore 后默认语言仍可读。

验证：

1. `npm run type-check -w @kt4/contracts`
2. `npm run type-check -w @kt4/desktop-main`
3. `npm test -w @kt4/desktop-main`

### P2. 统一客户语言解析器

任务：

1. 新增或抽取 `resolveEffectiveCustomerLanguage`。
2. 解析顺序固定为：
   - 客户档案语言
   - 端口默认客户语言
   - 用户全局客户默认语言
   - 缺失
3. 统一规范化语言代码。
4. 统一生成语言 label。
5. 支持现有手动选择失败后的 `manual_override`。
6. 增加覆盖优先级和来源的单元测试。

建议文件：

1. `apps/desktop-main/src/effective-customer-language.ts`
2. `apps/desktop-main/src/conversation-translation-preview.ts`
3. `apps/desktop-main/src/index.ts`
4. `apps/desktop-main/test/effective-customer-language.test.js`

阶段门禁：

1. 不允许预览和发送链路各自实现优先级。
2. 测试覆盖 `profile > port_default > user_default > missing`。
3. 返回结果必须包含来源。

验证：

1. `npm run type-check -w @kt4/desktop-main`
2. `npm test -w @kt4/desktop-main`

### P3. 翻译预览与发送链路接入

任务：

1. `resolveConversationTranslationPreviewContextForRuntime` 使用统一解析器。
2. `resolveOutgoingPrepareTargetLang` 使用统一解析器。
3. 手动选择客户语言后刷新上下文时保留来源语义。
4. 缺语言时保持现有 `missing_customer_language` 行为。
5. 预览和发送前翻译使用同一 `targetLang`。

建议文件：

1. `apps/desktop-main/src/index.ts`
2. `apps/desktop-main/src/conversation-translation-preview.ts`
3. `apps/desktop-main/src/outgoing-translation-gated-send.ts`
4. `apps/desktop-main/test/conversation-translation-preview.test.js`

阶段门禁：

1. 未建档 + 用户默认语言时预览可用。
2. 未建档 + 用户默认语言时发送前翻译可用。
3. 已有客户档案语言时默认语言不生效。
4. 不产生自动建档行为。

验证：

1. `npm run type-check -w @kt4/desktop-main`
2. `npm test -w @kt4/desktop-main`

### P4. 用户偏好 UI 与端口文案

任务：

1. `偏好设置 > 翻译设置` 增加“客户默认语言”。
2. 支持设置、修改、清空。
3. 复用现有语言选择窗口或扩展字段类型。
4. UI 说明“不自动写入客户档案”。
5. 端口设置中的“客户语言”文案调整为“端口默认客户语言”。
6. 端口默认说明其优先级高于用户全局默认、低于客户档案语言。

建议文件：

1. `apps/desktop-renderer/src/App.tsx`
2. `apps/desktop-renderer/src/LanguagePickerApp.tsx`
3. `apps/desktop-renderer/src/PlatformPortDialogApp.tsx`
4. `apps/desktop-renderer/src/components/shared/platform-port-dialog.ts`
5. `apps/desktop-renderer/src/styles.css`
6. `apps/desktop-preload/src/index.ts`
7. `apps/desktop-main/src/index.ts`

阶段门禁：

1. 空值显示为“未设置”。
2. 清空后持久化为空。
3. UI 文案没有把默认语言表达成客户真实语言。
4. 设置后无需重启即可影响后续解析。

验证：

1. `npm run type-check -w @kt4/desktop-renderer`
2. `npm run type-check -w @kt4/desktop-preload`
3. `npm run type-check -w @kt4/desktop-main`

### P5. 平台注入展示与双平台一致性

任务：

1. Telegram 语言胶囊显示来源。
2. WhatsApp 语言胶囊显示来源。
3. 默认语言来源不影响客户档案展示为真实语言。
4. 缺语言提示保持清晰。

建议文件：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`
4. `apps/desktop-main/test/telegram-runtime-injection.test.js`
5. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`

阶段门禁：

1. Telegram 与 WhatsApp 同一输入得到同一来源语义。
2. 页面脚本只消费 host 解析结果，不自行判断优先级。
3. 缺语言、端口默认、用户默认、客户档案语言均可区分展示。

验证：

1. `npm test -w @kt4/desktop-main`
2. 必要时使用 CDP 手动验证 Telegram 和 WhatsApp 语言胶囊。

### P6. 回归验证与打包前检查

任务：

1. 跑完整桌面主进程测试。
2. 跑 contracts、preload、main、renderer 类型检查。
3. 手动验证设置、清空、重启恢复。
4. 手动验证 Telegram 和 WhatsApp 预览/发送目标语言一致。
5. 记录验证结果。

阶段门禁：

1. 类型检查通过。
2. 自动化测试通过。
3. 无自动建档、自动写语言、覆盖语言的非预期行为。
4. 无新增域名、密钥、环境配置。

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-main
npm run type-check -w @kt4/desktop-renderer
npm test -w @kt4/desktop-main
```

## 可接力恢复流程

中断后继续执行时：

1. 进入 `local-dev` 源码目录。
2. 查看 `git status --short`。
3. 阅读本文件 `Execution Status`。
4. 阅读需求方案 `docs/desktop-global-default-customer-language-plan-v1.md`。
5. 只从 `当前阶段` 的下一项继续。
6. 不得跳过阶段门禁。
7. 不得删除或裁剪需求方案中的非目标和禁止项。
8. 若发现代码与文档冲突，先更新阻塞项，不自行改需求。

## 验证记录

当前仅完成文档修订，尚未开始实现。

已执行：

1. 文档结构补齐。
2. 阶段计划补齐。
3. 执行状态入口补齐。

待执行：

1. 从长程执行文档进入 P0 实现。
2. 按阶段门禁执行并记录验证。

## 锁定判断

本迭代计划已补齐需求一致性、可接力性、质量门槛和执行状态入口，并已锁定为全局客户默认语言需求的实施计划。
