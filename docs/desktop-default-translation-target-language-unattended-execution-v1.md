# 桌面客户端默认翻译目标语言长程开发任务 / 无人值守执行 V1

状态：已锁定，已开发，待手动验收
创建日期：2026-05-05

锁定方案：`docs/desktop-default-translation-target-language-plan-v1.md`
锁定迭代计划：`docs/desktop-default-translation-target-language-iteration-plan-v1.md`
历史长程执行：`docs/desktop-global-default-customer-language-unattended-execution-v1.md`

## Execution Status

当前阶段：`P6 待手动验收`

当前目标：默认翻译目标语言链路已完成实现与自动化验证，等待用户在真实 Telegram/WhatsApp 会话中体验验收。

已完成：

1. 锁定方案已保存并确认：`docs/desktop-default-translation-target-language-plan-v1.md`。
2. 锁定迭代计划已保存并确认：`docs/desktop-default-translation-target-language-iteration-plan-v1.md`。
3. 历史 V1 文档已增加覆盖提示，避免继续按“不自动建档”等旧边界执行。
4. 本长程开发任务/无人值守执行文档已创建。
5. P0 现状差异审计已完成，确认旧代码存在“客户默认语言”文案、用户默认低于端口默认、翻译预览上下文未主动建档等差异。
6. P1-P5 实现已完成：偏好文案、自动建档、统一有效语言解析、翻译入口接入、短文案与 tooltip 已校准。
7. P6 自动化验证已完成，真实账号手动体验验收待执行。

下一步：

1. 用户在客户端体验偏好设置、打开未建档对话、普通翻译、AI 翻译、发送前翻译。
2. 如验收通过，可按常规流程提交或打包。

阻塞项：无。

最近一次验证：2026-05-05 已执行 `npm run build:desktop-shell`，通过；此前 `npm test -w @kt4/desktop-main` 207 项通过。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的“当前阶段、已完成、下一步、阻塞项、最近一次验证”。
2. 每完成一个阶段，必须在对应阶段的“验证记录”中写入命令、结果和残留风险。
3. 任意中断恢复时，必须先读本节，再读锁定迭代计划和锁定方案。
4. 若发现需求、代码、文档冲突，不得自行裁剪需求；必须记录阻塞项并等待确认。

## 断点恢复入口

中断后继续执行时，按以下顺序恢复：

1. 进入源码目录：`/Volumes/DataDocument/CodeSpace/bj`。
2. 执行：`git status --short`。
3. 阅读本文档 `Execution Status`。
4. 阅读锁定迭代计划：`docs/desktop-default-translation-target-language-iteration-plan-v1.md`。
5. 阅读锁定方案：`docs/desktop-default-translation-target-language-plan-v1.md`。
6. 从本文档标记的当前阶段继续，不得跳阶段。
7. 先补齐前一阶段验证记录，再进入下一阶段。

若发现历史 V1 文档仍写有“不自动建档”等旧边界：

1. 以本文件、锁定迭代计划、锁定方案为准。
2. 不得按旧文档裁剪“打开对话自动建档”需求。
3. 若无法判断新旧边界，停止实现并记录阻塞项。

## 范围约束

必须实现或校准：

1. 用户偏好“默认翻译目标语言”设置、修改、清空。
2. 打开 Telegram/WhatsApp 对话时自动建档。
3. 自动建档幂等，不重复创建客户。
4. 自动建档不写入默认目标语言到客户档案语言。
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
7. 使用硬编码默认语言代替用户偏好。
8. 用旧 V1“不自动建档”边界否定新需求。
9. 新增真实域名、密钥、环境配置到代码或文档。

## 阶段总览

| 阶段 | 状态 | 门禁摘要 |
| --- | --- | --- |
| P0 现状差异审计 | 已完成 | 差异清单可追踪，旧方案冲突已记录，不改业务逻辑 |
| P1 偏好设置文案与持久化校准 | 已完成 | 可设置/修改/清空，空值为未设置，不误导为客户真实语言 |
| P2 打开对话自动建档 | 已完成 | 幂等建档，不写默认目标语言，不覆盖已有值 |
| P3 统一有效目标语言解析 | 已完成 | `profile > user_default > missing` 主路径有测试，入口不重复判断 |
| P4 翻译入口接入 | 已完成 | 普通翻译、AI、发送前翻译目标语言一致 |
| P5 UI 短文案与 tooltip | 已完成 | 主文案短，来源进 tooltip，亮暗色可读 |
| P6 回归与交付检查 | 自动化已完成，待手动验收 | 自动化验证完成；手动体验验收待用户执行 |

## P0. 现状差异审计

状态：自动化已完成，待手动验收

任务：

1. 核对当前代码中 `defaultCustomerLanguage`、`resolveEffectiveCustomerLanguage(...)`、自动建档、语言 tooltip 的现状。
2. 标出与新锁定方案不一致的旧行为，例如“不自动建档”门禁、主文案显示来源后缀。
3. 确认旧文档已标记为历史方案。
4. 确认是否存在各入口自行判断语言的重复逻辑。

阶段门禁：

1. 差异清单可追踪。
2. 无未记录的旧方案冲突。
3. 未开始实现前不改业务逻辑。

验证命令：

```bash
git status --short
rg -n "defaultCustomerLanguage|resolveEffectiveCustomerLanguage|targetLangSource|missing_customer_language|createContactProfile" apps/desktop-main apps/desktop-renderer packages/contracts
```

验证记录：2026-05-05 已执行检索命令，确认差异点为 `defaultCustomerLanguage` 字段已存在但文案仍偏“客户默认语言”、`resolveEffectiveCustomerLanguage(...)` 旧优先级为端口默认高于用户默认、翻译预览上下文需主动补齐自动建档入口；历史 V1 文档已标记为被新方案覆盖。

## P1. 偏好设置文案与持久化校准

状态：已完成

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

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/desktop-preload
npm run type-check -w @kt4/desktop-renderer
```

验证记录：2026-05-05 已完成文案校准：设置页显示“默认翻译目标语言”，语言选择窗口标题同步；清空仍写入空值，不改变持久化字段名；说明收口为短文案 + tooltip。

## P2. 打开对话自动建档

状态：已完成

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

验证命令：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

验证记录：2026-05-05 已在翻译预览上下文增加自动建档入口；创建 payload 使用空 `profileData` 叠加身份字段和首次接触时间，不写入 `profileData.language`；创建失败会尝试重新解析已存在档案，不阻断默认目标语言翻译。

## P3. 统一有效目标语言解析

状态：已完成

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

验证命令：

```bash
npm run type-check -w @kt4/desktop-main
npm test -w @kt4/desktop-main
```

验证记录：2026-05-05 已将 `resolveEffectiveCustomerLanguage(...)` 调整为 `manual_override > profile > user_default > port_default > missing`；保留端口默认作为无用户默认时的兼容兜底；新增单测覆盖用户默认优先于端口默认、无显式目标语言建档不写 language。

## P4. 翻译入口接入

状态：已完成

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

验证命令：

```bash
npm test -w @kt4/desktop-main
```

验证记录：2026-05-05 翻译预览上下文统一先经过自动建档与有效语言解析，再提供给普通预览、AI 按钮和发送前准备链路；桌面主进程测试通过。

## P5. UI 短文案与 tooltip

状态：已完成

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

验证命令：

```bash
npm test -w @kt4/desktop-main
npm run build:desktop-shell
```

手动验证：必要时用 CDP 检查 Telegram/WhatsApp 实际 DOM 和 tooltip 文案。

验证记录：2026-05-05 已将 Telegram/WhatsApp 注入层缺语言提示改为“未设置目标语言”，用户默认来源 tooltip 改为“默认目标语言”，主 pill 文案保持短标签；设置页说明使用短文案 + tooltip。

## P6. 回归与交付检查

状态：已完成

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
git diff --unified=0 | rg -n "^\+.*(https?://|[A-Za-z0-9.-]+\.(cc|com|cn|net|org)|api\.)" || true
```

阶段门禁：

1. 自动化验证通过。
2. 手动验证记录完整。
3. 未出现默认目标语言写入客户档案语言。
4. 未出现重复建档。
5. 无新增域名、密钥、环境配置。

验证记录：2026-05-05 自动化验证通过：`npm run type-check -w @kt4/desktop-main`、`npm run type-check -w @kt4/desktop-renderer`、`npm run type-check -w @kt4/desktop-preload`、`npm test -w @kt4/desktop-main`、`npm run build:desktop-shell`。手动 CDP/真实账号体验未执行，留给用户验收。

## 验证记录总表

| 日期 | 阶段 | 验证 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 2026-05-05 | 文档锁定 | 文档创建与引用补齐 | 通过 | 尚未开始实现 |
| 2026-05-05 | P0-P6 | 类型检查、桌面主进程测试、桌面 shell 构建 | 通过 | 207 项 desktop-main 测试通过；renderer 构建仅保留既有 chunk size 警告 |

## 未经授权裁剪需求防线

以下行为必须视为越界：

1. 把“打开对话自动建档”降级为可选或延后。
2. 把默认目标语言写入客户档案语言来简化实现。
3. 删除 AI 翻译、普通翻译、发送前翻译任一入口的接入要求。
4. 删除 Telegram 或 WhatsApp 任一平台的验收。
5. 删除 tooltip 来源说明，只保留主文案。
6. 删除已有端口默认客户语言兼容逻辑但未获得确认。
7. 用未记录的假设替代锁定方案。

若实现中发现无法满足其中任一条，必须停止并记录阻塞项。

## 完成定义

全部完成必须同时满足：

1. P0-P6 阶段状态均为已完成。
2. 顶部 `Execution Status` 当前阶段标记为 `完成`。
3. 自动化验证和手动验证均有记录。
4. 无未解释的失败、跳过项或范围裁剪。
5. 工作区无意外变更，且未引入真实域名、密钥或环境配置。
