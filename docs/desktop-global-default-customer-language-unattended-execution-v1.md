# 桌面客户端全局客户默认语言长程开发任务 / 无人值守执行 V1

状态：执行中，自动化验证通过，待手动验证
创建日期：2026-05-04

锁定方案：`docs/desktop-global-default-customer-language-plan-v1.md`
锁定迭代计划：`docs/desktop-global-default-customer-language-iteration-plan-v1.md`

## Execution Status

> 2026-05-05 修订覆盖说明：本文件为历史 V1 长程执行台账。新的执行入口应基于 `docs/desktop-default-translation-target-language-iteration-plan-v1.md` 创建或继续。
> 本文件中“不自动创建客户档案”的旧禁止项已被新锁定方案覆盖。
> 不得继续按本文件旧边界裁剪新需求。

当前阶段：`P6 进行中`

当前目标：完成手动验证与打包前复核，自动化实现和验证已完成。

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 长程开发任务/无人值守执行文档已创建。
4. `defaultCustomerLanguage` 已接入 contracts、preload、main、renderer。
5. SQLite `workspace_preference.default_customer_language` 可空字段和旧库迁移已实现。
6. 已新增统一解析器 `resolveEffectiveCustomerLanguage`，来源覆盖 `profile`、`port_default`、`user_default`、`manual_override`、`missing`。
7. 翻译预览与发送前翻译已共用 host 解析结果。
8. 用户偏好 UI 已支持设置、修改、清空客户默认语言。
9. 端口设置文案已改为“端口默认客户语言”。
10. Telegram 与 WhatsApp 语言胶囊已展示 host 返回的语言来源。
11. 自动化验证已通过。

下一步：

1. 手动验证偏好设置、清空、重启恢复。
2. 手动验证 Telegram 与 WhatsApp 未建档/未设语言时使用用户默认语言。
3. 手动验证已有客户档案语言优先于端口默认和用户默认。
4. 手动验证语言胶囊来源展示。

阻塞项：无。

最近一次验证：2026-05-04，`npm run type-check -w @kt4/contracts`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-renderer`、`npm test -w @kt4/desktop-main`、`npm run build -w @kt4/desktop-preload`、`npm run build -w @kt4/desktop-renderer` 均通过；尚未执行 CDP/重启类手动验证。

## 接力入口

任意中断后继续执行，必须按以下顺序恢复：

1. 进入源码目录：`/Volumes/DataDocument/CodeSpace/bj`
2. 执行：`git status --short`
3. 阅读本文档 `Execution Status`
4. 阅读锁定迭代计划：`docs/desktop-global-default-customer-language-iteration-plan-v1.md`
5. 阅读锁定方案：`docs/desktop-global-default-customer-language-plan-v1.md`
6. 从本文档标记的当前阶段继续
7. 先补齐前一阶段验证记录，再进入下一阶段

若发现代码状态、需求方案、迭代计划、本文档之间存在冲突：

1. 停止实现。
2. 在本文档 `阻塞项` 记录冲突。
3. 不得自行裁剪、替换、弱化已锁定需求。

## 范围约束

必须实现：

1. 用户偏好持久化 `defaultCustomerLanguage`。
2. 统一客户语言解析器 `resolveEffectiveCustomerLanguage` 或等价命名。
3. 语言来源标记：
   - `profile`
   - `port_default`
   - `user_default`
   - `manual_override`
   - `missing`
4. 翻译预览上下文接入统一解析器。
5. 发送前翻译接入统一解析器。
6. 会话语言胶囊展示语言来源。
7. 偏好设置 UI 支持设置、修改、清空客户默认语言。
8. Telegram 与 WhatsApp 行为一致。
9. 端口设置文案调整为“端口默认客户语言”。

禁止实现：

1. 自动创建客户档案。
2. 自动写入客户档案语言。
3. 自动覆盖已有客户语言。
4. 新增机构、团队、平台级默认客户语言。
5. 改动 AI、Google、本地翻译通道选择策略。
6. 修改配额、计费或翻译供应商配置。
7. 删除现有端口 `customerLanguage` 字段或做字段级大迁移。
8. 重构客户档案模型、标签模型、联系人匹配模型。
9. 为了通过测试而降低需求、删除功能、跳过平台一致性。

## 阶段总览

| 阶段 | 状态 | 门禁 |
| --- | --- | --- |
| P0 合同与解析模型冻结 | 已完成 | 合同字段稳定，来源枚举一致，contracts/preload 类型检查通过 |
| P1 用户偏好持久化 | 已完成 | 旧库可迁移，清空写入 NULL，restore 可读 |
| P2 统一客户语言解析器 | 已完成 | 覆盖 `profile > port_default > user_default > missing`，返回来源 |
| P3 翻译预览与发送链路接入 | 已完成 | 预览和发送使用同一 `targetLang`，不自动建档 |
| P4 用户偏好 UI 与端口文案 | 已完成 | 可设置/修改/清空，文案不误导为客户真实语言 |
| P5 平台注入展示与双平台一致性 | 已完成 | Telegram 与 WhatsApp 来源展示一致 |
| P6 回归验证与打包前检查 | 进行中 | 自动化通过，待手动验证 |

## P0. 合同与解析模型冻结

状态：已完成

任务：

1. 冻结 `EffectiveCustomerLanguageSource`。
2. 冻结 `EffectiveCustomerLanguageResult`。
3. 判断 `ConversationTranslationPreviewContextV1` 是否需要新增 `targetLangSource` 或等价字段。
4. 判断运行时桥是否向页面脚本暴露来源字段。
5. 保持现有调用方兼容。

建议文件：

1. `packages/contracts/src/local-persistence.ts`
2. `packages/contracts/src/translation.ts`
3. `apps/desktop-main/src/conversation-translation-preview.ts`
4. `apps/desktop-preload/src/index.ts`

阶段门禁：

1. 合同字段命名与锁定方案一致。
2. 来源枚举与锁定方案一致。
3. 不破坏现有类型检查。

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-preload
```

验证记录：

- 2026-05-04：新增 `EffectiveCustomerLanguageSourceV1`、`ConversationTranslationPreviewContextV1.targetLangSource`、`DesktopWorkspacePreferenceSnapshotV1.defaultCustomerLanguage`；`npm run type-check -w @kt4/contracts`、`npm run type-check -w @kt4/desktop-preload` 通过。

## P1. 用户偏好持久化

状态：已完成

任务：

1. `DesktopWorkspacePreferenceSnapshotV1` 增加 `defaultCustomerLanguage?: string | null`。
2. SQLite `workspace_preference` 增加 `default_customer_language` 可空字段。
3. 旧库自动迁移。
4. `loadWorkspacePreference`、`setWorkspacePreference`、snapshot、restore 带出该字段。
5. 清空默认语言必须写入 `NULL`。

建议文件：

1. `packages/contracts/src/local-persistence.ts`
2. `apps/desktop-main/src/local-persistence-runtime.ts`
3. `apps/desktop-main/test/*local-persistence*` 或新增持久化测试。

阶段门禁：

1. 旧数据库无该列时能自动迁移。
2. 设置后可恢复。
3. 清空后不会保留旧值。

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

验证记录：

- 2026-05-04：`workspace_preference` 增加 `default_customer_language` 可空列，旧库缺列时自动 `ALTER TABLE`，`setWorkspacePreference` 支持设置与清空；`npm run type-check -w @kt4/desktop-main`、`npm test -w @kt4/desktop-main` 通过。

## P2. 统一客户语言解析器

状态：已完成

任务：

1. 新增或抽取 `resolveEffectiveCustomerLanguage`。
2. 固定解析顺序：
   - 客户档案语言
   - 端口默认客户语言
   - 用户全局客户默认语言
   - 缺失
3. 统一规范化语言代码。
4. 统一生成语言 label。
5. 支持 `manual_override`。
6. 增加解析器单元测试。

建议文件：

1. `apps/desktop-main/src/effective-customer-language.ts`
2. `apps/desktop-main/src/conversation-translation-preview.ts`
3. `apps/desktop-main/src/index.ts`
4. `apps/desktop-main/test/effective-customer-language.test.js`

阶段门禁：

1. 预览和发送链路不得各自实现优先级。
2. 测试覆盖所有来源。
3. 返回结果必须包含来源。

验证命令：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

验证记录：

- 2026-05-04：新增 `apps/desktop-main/src/effective-customer-language.ts`，单测覆盖 `manual_override > profile > port_default > user_default > missing`；`npm test -w @kt4/desktop-main` 通过。

## P3. 翻译预览与发送链路接入

状态：已完成

任务：

1. `resolveConversationTranslationPreviewContextForRuntime` 使用统一解析器。
2. `resolveOutgoingPrepareTargetLang` 使用统一解析器。
3. 手动选择客户语言后刷新上下文时保留来源语义。
4. 缺语言时保持现有 `missing_customer_language` 行为。
5. 预览和发送前翻译使用同一目标语言。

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

验证命令：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

验证记录：

- 2026-05-04：`resolveConversationTranslationPreviewContextForRuntime` 接入统一解析器；`resolveOutgoingPrepareTargetLang` 继续复用同一上下文，未新增自动建档或自动写档逻辑；`npm run type-check -w @kt4/desktop-main`、`npm test -w @kt4/desktop-main` 通过。

## P4. 用户偏好 UI 与端口文案

状态：已完成

任务：

1. `偏好设置 > 翻译设置` 增加“客户默认语言”。
2. 支持设置、修改、清空。
3. 复用语言选择窗口或扩展字段类型。
4. UI 明确说明“不自动写入客户档案”。
5. 端口设置文案改为“端口默认客户语言”。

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
3. 文案不把默认语言表达为客户真实语言。
4. 设置后无需重启即可影响后续解析。

验证命令：

```bash
npm run type-check -w @kt4/desktop-renderer
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-main
```

验证记录：

- 2026-05-04：翻译设置页新增“客户默认语言”设置，支持选择与清空；语言选择窗口新增 `defaultCustomer` 场景文案；端口弹窗文案改为“端口默认客户语言”；`npm run type-check -w @kt4/desktop-renderer`、`npm run type-check -w @kt4/desktop-preload`、`npm run build -w @kt4/desktop-renderer` 通过。

## P5. 平台注入展示与双平台一致性

状态：已完成

任务：

1. Telegram 语言胶囊显示来源。
2. WhatsApp 语言胶囊显示来源。
3. 默认语言来源不影响客户档案展示为真实语言。
4. 缺语言提示保持清晰。
5. 页面脚本只消费 host 解析结果，不自行判断优先级。

建议文件：

1. `apps/desktop-main/src/local-plugin-artifacts.ts`
2. `apps/desktop-main/src/telegram-runtime-injection.ts`
3. `apps/desktop-main/src/whatsapp-runtime-injection.ts`
4. `apps/desktop-main/test/telegram-runtime-injection.test.js`
5. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`

阶段门禁：

1. Telegram 与 WhatsApp 同一输入得到同一来源语义。
2. 缺语言、端口默认、用户默认、客户档案语言均可区分展示。
3. 不新增页面侧业务优先级判断。

验证命令：

```bash
npm test -w @kt4/desktop-main
```

手动验证：

1. CDP 验证 Telegram 语言胶囊。
2. CDP 验证 WhatsApp 语言胶囊。

验证记录：

- 2026-05-04：Telegram 与 WhatsApp 语言胶囊展示 host 返回的 `targetLangSource`，页面脚本不自行解析优先级；新增自动化断言覆盖两端来源展示代码；`npm test -w @kt4/desktop-main` 通过。

## P6. 回归验证与打包前检查

状态：进行中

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

验证记录：

- 2026-05-04：自动化验证通过：`npm run type-check -w @kt4/contracts`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-renderer`、`npm test -w @kt4/desktop-main`、`npm run build -w @kt4/desktop-preload`、`npm run build -w @kt4/desktop-renderer`。待执行手动验证：设置/清空/重启恢复、Telegram/WhatsApp CDP。

## 验证记录总表

| 日期 | 阶段 | 验证 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 文档生成 | 通过 | 无实现改动 |
| 2026-05-04 | P0-P5 | 类型检查、单测、preload/renderer build | 通过 | 自动化覆盖合同、解析器、预览/发送链路、UI 桥和双平台来源展示 |
| 2026-05-04 | P6 | 手动验证 | 待执行 | 待验证设置/清空/重启恢复与 Telegram/WhatsApp CDP |

## 状态更新规范

每次执行后必须更新：

1. 顶部 `Execution Status`
2. 阶段总览对应阶段状态
3. 对应阶段的验证记录
4. 验证记录总表
5. 若有阻塞，更新 `阻塞项`

状态枚举：

1. `待执行`
2. `进行中`
3. `已完成`
4. `阻塞`

## 禁止未经授权裁剪需求

以下行为必须视为越界：

1. 删除全局默认语言设置 UI。
2. 仅实现预览，不实现发送前翻译一致性。
3. 仅实现 Telegram，不处理 WhatsApp 一致性。
4. 把默认语言自动写入客户档案。
5. 以端口默认替代用户全局默认。
6. 移除端口默认优先级。
7. 去掉语言来源展示。
8. 用硬编码默认语言代替用户偏好。
9. 跳过自动化测试或阶段门禁。

如果出现必须裁剪的情况，必须先停止并请求确认。

## 完成定义

本长程任务完成必须同时满足：

1. P0-P6 均为 `已完成`。
2. 顶部 `Execution Status` 当前阶段为 `完成`。
3. 验证记录总表包含最终类型检查和测试结果。
4. 手动验证记录覆盖 Telegram 与 WhatsApp。
5. 没有未处理阻塞项。
6. 没有未授权的需求裁剪。
