# 桌面客户端默认翻译目标语言迭代计划 V1

状态：已锁定，已开发，待手动验收
创建日期：2026-05-05
锁定日期：2026-05-05

锁定方案：`docs/desktop-default-translation-target-language-plan-v1.md`
长程执行：`docs/desktop-default-translation-target-language-unattended-execution-v1.md`
历史方案：`docs/desktop-global-default-customer-language-iteration-plan-v1.md`

## Execution Status

当前阶段：`P6 待手动验收`

已完成：

1. 新锁定方案已创建，明确覆盖历史 V1 的“不自动建档”旧边界。
2. 新迭代计划已创建，补齐阶段门禁、验证命令、接力入口和禁止项。
3. 统一解析函数 `resolveEffectiveCustomerLanguage(...)` 被锁定为唯一语言解析入口。
4. 长程开发任务/无人值守执行文档已创建，并作为后续执行台账。
5. 默认翻译目标语言开发已完成：偏好文案、自动建档、有效语言解析、翻译入口、tooltip 文案已落地。
6. 自动化验证已完成。

下一步：

1. 用户用真实 Telegram/WhatsApp 会话体验验收。
2. 验收通过后按常规流程提交或打包。

阻塞项：无。

最近一次验证：2026-05-05 已执行 `npm test -w @kt4/desktop-main`，207 项通过；已执行 `npm run build:desktop-shell`，通过。

执行状态更新规则：

1. 每完成一个阶段必须更新本节当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断后接力者必须先阅读本节，再阅读锁定方案。
3. 若发现新方案与旧文档冲突，以新锁定方案为准，不得按旧文档裁剪需求。

## 迭代目标

在客户端偏好设置中提供“默认翻译目标语言”，并让客户语言未知时的所有翻译入口可用；打开对话时自动建档，但默认目标语言不得写入客户档案语言。UI 使用短文案，来源说明放 tooltip。

## 范围约束

必须实现或校准：

1. 用户偏好“默认翻译目标语言”设置、修改、清空。
2. 打开 Telegram/WhatsApp 对话时自动建档。
3. 自动建档幂等，不重复创建客户。
4. 自动建档不写入默认目标语言。
5. `resolveEffectiveCustomerLanguage(...)` 统一输出有效目标语言与来源。
6. 普通翻译、AI 翻译、发送前翻译走统一解析结果。
7. 输入框译文区域、客户列表、对话顶部语言展示走短文案和 tooltip。
8. Telegram 与 WhatsApp 行为一致。

禁止实现：

1. 把默认目标语言写入客户档案语言。
2. 自动覆盖已有客户语言。
3. 新增机构、团队、平台级默认目标语言。
4. 修改配额、计费、AI 模型、翻译供应商选择策略。
5. 为了通过测试删除已有功能或跳过平台一致性。
6. 未经确认删除既有端口默认客户语言兼容逻辑。

## 阶段计划

### P0. 现状差异审计

任务：

1. 核对当前代码中 `defaultCustomerLanguage`、`resolveEffectiveCustomerLanguage(...)`、自动建档、语言 tooltip 的现状。
2. 标出与新锁定方案不一致的旧行为，例如“不自动建档”门禁、主文案显示来源后缀。
3. 确认旧文档已标记为历史方案。
4. 确认是否存在各入口自行判断语言的重复逻辑。

建议文件：

1. `apps/desktop-main/src/effective-customer-language.ts`
2. `apps/desktop-main/src/conversation-translation-preview.ts`
3. `apps/desktop-main/src/index.ts`
4. `apps/desktop-main/src/local-plugin-artifacts.ts`
5. `apps/desktop-renderer/src/App.tsx`

阶段门禁：

1. 差异清单可追踪。
2. 无未记录的旧方案冲突。
3. 未开始实现前不改业务逻辑。

验证：

```bash
git status --short
rg -n "defaultCustomerLanguage|resolveEffectiveCustomerLanguage|targetLangSource|missing_customer_language|createContactProfile" apps/desktop-main apps/desktop-renderer packages/contracts
```

### P1. 偏好设置文案与持久化校准

任务：

1. 偏好设置文案统一为“默认翻译目标语言”。
2. 支持设置、修改、清空。
3. 若代码继续使用 `defaultCustomerLanguage` 字段，文案必须表达为翻译兜底，不表达为客户真实语言。
4. tooltip 或说明文案明确“不自动写入客户档案语言”。
5. 重启后可恢复。

阶段门禁：

1. 空值展示为 `未设置`。
2. 清空写入空值。
3. UI 不出现“客户真实语言已设为默认”的误导表达。

验证：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-renderer
```

### P2. 打开对话自动建档

任务：

1. 在打开或切换 Telegram/WhatsApp 对话时确保客户档案存在。
2. 自动建档前先通过缓存和服务端匹配结果判断是否已存在。
3. 自动建档写入身份类字段和首次接触时间。
4. 自动建档不得写入默认目标语言到 `profileData.language`。
5. 创建失败不阻断默认目标语言翻译，但要记录诊断。

阶段门禁：

1. 同一客户重复打开不会重复建档。
2. 已建档客户不会被空值覆盖。
3. 默认目标语言不会进入客户档案语言字段。
4. macOS 与 Windows 行为不分叉。

验证：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

### P3. 统一有效目标语言解析

任务：

1. 校准 `resolveEffectiveCustomerLanguage(...)` 主路径：`profile > user_default > missing`。
2. 若保留 `port_default`、`manual_override`，必须有明确来源和测试，不得影响默认目标语言的业务语义。
3. 返回 `targetLang`、`targetLangLabel`、`source`。
4. 禁止预览、AI、发送前翻译各自拼接优先级。

阶段门禁：

1. 单测覆盖客户档案语言优先。
2. 单测覆盖客户语言为空时使用用户默认。
3. 单测覆盖无默认时返回 missing。
4. 单测覆盖默认语言不写档案。

验证：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

### P4. 翻译入口接入

任务：

1. 普通翻译使用有效目标语言。
2. AI 翻译按钮使用有效目标语言。
3. 发送前翻译使用有效目标语言。
4. 手动修改语言后刷新有效目标语言为客户档案来源。
5. 缺语言时保持明确提示。

阶段门禁：

1. 未设客户语言但有默认目标语言时，普通翻译可用。
2. 未设客户语言但有默认目标语言时，AI 翻译可用。
3. 未设客户语言但有默认目标语言时，发送前翻译可用。
4. 预览目标语言和发送目标语言一致。

验证：

```bash
npm test -w @kt4/desktop-main
```

### P5. UI 短文案与 tooltip

任务：

1. 输入框上方语言按钮只显示短语言标签和国旗。
2. 客户列表语言 chip 使用同一短语言标签和国旗。
3. 对话窗口顶部语言展示使用同一短语言标签和国旗。
4. 来源说明放 tooltip，不放主文案。
5. Telegram 与 WhatsApp 注入样式在亮色/暗色下可读。

阶段门禁：

1. 主文案不出现 `客户档案`、`默认`、`端口默认` 等长来源后缀。
2. tooltip 能区分 `来自客户档案`、`来自默认目标语言`、`未设置目标语言`。
3. 国旗替换规则与现有语言展示一致。
4. 亮色/暗色对比正常。

验证：

```bash
npm test -w @kt4/desktop-main
npm run build:desktop-shell
```

必要时用 CDP 检查 Telegram/WhatsApp 实际 DOM 和 tooltip 文案。

### P6. 回归与交付检查

任务：

1. 跑完整类型检查和桌面主进程测试。
2. 手动验证偏好设置、打开对话自动建档、默认语言翻译、手动改语言写档案。
3. 手动验证 Telegram 与 WhatsApp 一致。
4. 检查没有新增域名、密钥、环境配置。
5. 记录验证结果。

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-main
npm run type-check -w @kt4/desktop-renderer
npm test -w @kt4/desktop-main
npm run build:desktop-shell
```

阶段门禁：

1. 自动化验证通过。
2. 手动验证记录完整。
3. 未出现默认目标语言写入客户档案语言。
4. 未出现重复建档。
5. 无新增域名、密钥、环境配置。

## 可接力恢复流程

中断后继续执行时：

1. 进入源码目录：`/Volumes/DataDocument/CodeSpace/bj`。
2. 执行 `git status --short`，确认是否有未提交变更。
3. 阅读本文件顶部 `Execution Status`，以当前阶段和下一步为准。
4. 阅读锁定方案：`docs/desktop-default-translation-target-language-plan-v1.md`。
5. 若看到历史 V1 文档中的“不自动建档”等旧边界，必须以新锁定方案和本计划为准。
6. 从 `当前阶段` 继续，不得跳阶段。
7. 每完成一个阶段，必须更新 `Execution Status` 和本文件 `验证记录`。
8. 若发现代码、方案、迭代计划互相冲突，停止实现，在 `Execution Status` 的阻塞项记录冲突，不得自行裁剪需求。

## 验证记录

当前已完成开发实现和自动化验证，真实账号手动体验验收待执行。

已执行：

1. 新锁定方案已保存：`docs/desktop-default-translation-target-language-plan-v1.md`。
2. 新迭代计划已保存：`docs/desktop-default-translation-target-language-iteration-plan-v1.md`。
3. 历史 V1 方案、迭代计划、长程执行文档已增加覆盖提示，防止继续按旧边界执行。
4. 本计划已补齐 `Execution Status`、阶段门禁、验证命令、可接力恢复流程和禁止项。
5. 长程开发任务/无人值守执行文档已保存：`docs/desktop-default-translation-target-language-unattended-execution-v1.md`。
6. P0-P5 开发项已落地，`resolveEffectiveCustomerLanguage(...)` 优先级和自动建档链路已按锁定方案校准。
7. 自动化验证通过：`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-renderer`、`npm run type-check -w @kt4/desktop-preload`、`npm test -w @kt4/desktop-main`、`npm run build:desktop-shell`。

待执行：

1. 用户用真实 Telegram/WhatsApp 会话完成偏好设置、自动建档、普通翻译、AI 翻译、发送前翻译体验验收。
2. 需要交付安装包时再按打包流程执行。

## 锁定判断

本迭代计划已覆盖需求一致性、可接力性、质量门槛、执行状态入口、阶段门禁和禁止未经授权裁剪需求。修订后达到可锁定标准，可作为默认翻译目标语言需求的实施计划。
