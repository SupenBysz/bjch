# 桌面客户端全局客户默认语言方案 V1

状态：已锁定
修订日期：2026-05-04
锁定日期：2026-05-04

关联迭代计划：`docs/desktop-global-default-customer-language-iteration-plan-v1.md`
关联长程执行：`docs/desktop-global-default-customer-language-unattended-execution-v1.md`

> 2026-05-05 修订覆盖说明：本文件为历史 V1 方案。新的“默认翻译目标语言 + 打开对话自动建档 + 短文案 tooltip”锁定方案已迁移到 `docs/desktop-default-translation-target-language-plan-v1.md`。
> 本文件中“不自动创建客户档案”和“主界面显示默认来源文案”等旧边界不再作为新需求执行依据。
> 接力实现时必须优先读取新的锁定方案和迭代计划。

## 背景

当前桌面客户端在会话翻译预览和发送前翻译中，主要依赖客户档案里的 `profileData.language` 作为客户语言。若客户未建档，或已建档但未设置客户语言，链路会进入 `missing_customer_language`，导致译文预览不可用，发送前翻译被阻止。

现有端口设置中已有 `customerLanguage` 字段，但它更适合作为“端口默认客户语言”，不是某个具体客户的真实语言。新需求是在用户偏好中增加“全局客户默认语言”，用于在客户语言缺失时提供兜底目标语言。

## 目标

1. 在用户偏好中增加全局客户默认语言。
2. 当客户未建档或未设置客户语言时，使用该默认语言作为翻译目标语言。
3. 保持客户档案语言最高优先级，避免默认值覆盖真实客户信息。
4. 让翻译预览、发送前翻译、会话语言胶囊展示使用同一套目标语言解析规则。
5. Telegram 与 WhatsApp 行为一致。

## 非目标

1. 不自动创建客户档案。
2. 不自动把全局默认语言写入客户档案。
3. 不自动覆盖已有客户语言。
4. 不新增机构级、团队级、平台级默认客户语言。
5. 不改变 AI、Google、本地翻译通道的选择规则。
6. 不改变现有“用户手动选择客户语言后写入客户档案”的逻辑。
7. 不重构客户档案模型、标签模型或联系人匹配规则。

## 语言优先级

目标语言解析必须遵循“越具体越优先”：

1. 客户档案语言：`contact.profileData.language`
2. 端口默认客户语言：`platformInstance.customerLanguage`
3. 用户全局客户默认语言：`workspacePreference.defaultCustomerLanguage`
4. 缺失：继续显示未配置语言，并阻止依赖客户语言的翻译发送

端口级 `customerLanguage` 的业务语义锁定为“端口默认客户语言”。为了兼容现有数据结构，代码字段名可暂时保持 `customerLanguage`，但 UI 和文档必须表达为“端口默认客户语言”。

## 语言来源标记

统一解析结果必须包含语言来源，不能只返回 `targetLang`。

建议内部模型：

```ts
type EffectiveCustomerLanguageSource =
  | 'profile'
  | 'port_default'
  | 'user_default'
  | 'manual_override'
  | 'missing';

interface EffectiveCustomerLanguageResult {
  targetLang: string | null;
  targetLangLabel: string | null;
  source: EffectiveCustomerLanguageSource;
  matchedContactId?: string | null;
}
```

说明：

1. `profile` 表示来自客户档案，是最高优先级。
2. `port_default` 表示来自当前社交账号/端口的默认客户语言。
3. `user_default` 表示来自用户偏好的全局客户默认语言。
4. `manual_override` 仅用于现有手动选择语言后的临时回退场景，例如服务端写入失败但本地会话需要短期保持选择结果。
5. `missing` 表示没有可用目标语言。

对外展示可简化为：

1. `profile`：显示语言名，例如 `英语`
2. `port_default`：显示 `英语（端口默认）`
3. `user_default`：显示 `英语（默认）`
4. `manual_override`：显示 `英语（本次会话）`
5. `missing`：显示 `未配置语言`

## 统一解析器

必须新增或抽取一个桌面主进程拥有的统一解析器，例如：

```ts
resolveEffectiveCustomerLanguage(input)
```

输入至少包含：

1. `platform`
2. `accountId`
3. `conversationId`
4. `peerId`
5. `title`
6. 当前用户 `workspacePreference`
7. 当前端口实例 `platformInstance`
8. 客户档案匹配结果

输出为 `EffectiveCustomerLanguageResult`。

所有依赖客户语言的链路必须调用该解析器：

1. 翻译预览上下文：`resolveConversationTranslationPreviewContextForRuntime`
2. 发送前翻译：`resolveOutgoingPrepareTargetLang`
3. 会话语言胶囊展示
4. 手动选择语言后的上下文刷新
5. 会话打开后的历史翻译/缺口填充目标语言解析，若该链路依赖客户目标语言

禁止在不同链路中各自拼接语言优先级，避免出现“预览可用但发送失败”。

## 数据与持久化

在 `workspacePreference` 增加：

```ts
defaultCustomerLanguage?: string | null;
```

持久化要求：

1. SQLite `workspace_preference` 新增 `default_customer_language` 可空字段。
2. 旧数据迁移默认值为 `NULL`。
3. `DesktopWorkspacePreferenceSnapshotV1` 暴露 `defaultCustomerLanguage`。
4. `setWorkspacePreference` 支持更新和清空该字段。
5. 清空时写入 `NULL`，不得保留旧值。

语言值必须复用现有端口语言选择器的语言代码规范，并经过 `normalizePreviewLanguageCode` 或等价规范化处理。

## 用户界面

位置：`偏好设置 > 翻译设置`

新增字段：

1. 名称：`客户默认语言`
2. 空值展示：`未设置`
3. 选择方式：复用现有语言选择窗口，字段类型可扩展为 `defaultCustomer`
4. 清空操作：提供“清空默认语言”
5. 说明文案：`当客户未建档或未设置客户语言时使用；不会自动写入客户档案。`

端口设置中的原 `客户语言` 文案建议调整为：

1. `端口默认客户语言`
2. 说明：`仅在客户档案未设置语言，且用户全局默认之前生效。`

会话输入框上方语言胶囊必须能体现来源：

1. 客户档案语言：`英语`
2. 端口默认：`英语（端口默认）`
3. 用户默认：`英语（默认）`
4. 本次会话临时选择：`英语（本次会话）`
5. 缺失：`未配置语言`

## 运行时行为

### 未建档客户

若用户设置了全局客户默认语言：

1. 翻译预览启用。
2. 发送前翻译启用。
3. 不自动建档。
4. 语言来源为 `user_default`，除非端口默认存在，则为 `port_default`。

### 已建档但语言为空

若客户档案存在但 `language` 为空：

1. 继续使用端口默认或用户全局默认。
2. 不自动把默认语言写回客户档案。
3. 语言来源为 `port_default` 或 `user_default`。

### 已建档且语言有值

必须使用客户档案语言：

1. 不受端口默认影响。
2. 不受用户全局默认影响。
3. 语言来源为 `profile`。

### 手动选择客户语言

用户在会话语言按钮中手动选择语言时：

1. 保持现有逻辑：创建或更新客户档案语言。
2. 写入成功后来源为 `profile`。
3. 若写入失败但已有本地临时 override，则来源为 `manual_override`。
4. 不修改用户全局默认语言。
5. 不修改端口默认客户语言。

### 清空用户全局默认语言

清空后：

1. 若客户档案语言存在，继续使用档案语言。
2. 若端口默认存在，继续使用端口默认。
3. 若二者都不存在，回到 `missing_customer_language`。

## 质量门槛

必须补充自动化测试：

1. 未建档客户 + 用户默认语言：预览可用，发送前翻译可用，不自动建档。
2. 已建档但语言为空 + 用户默认语言：可翻译，不写回档案。
3. 已建档且语言为泰语 + 用户默认英语：使用泰语。
4. 端口默认西语 + 用户默认英语：使用西语。
5. 端口默认为空 + 用户默认英语：使用英语。
6. 手动选择语言后：写入客户档案，后续优先使用档案语言。
7. 清空用户默认后：缺语言客户回到未配置状态。
8. Telegram 与 WhatsApp 使用同一解析结果。
9. 预览与发送前翻译目标语言一致。
10. 语言来源标记正确返回并用于 UI 展示。

建议测试位置：

1. `apps/desktop-main/test/conversation-translation-preview.test.js`
2. `apps/desktop-main/test/telegram-runtime-injection.test.js`
3. `apps/desktop-main/test/whatsapp-runtime-injection.test.js`
4. 必要时新增 `effective-customer-language.test.js`

## 验收标准

1. 用户可以在偏好设置中设置、修改、清空客户默认语言。
2. 重启客户端后设置仍然存在。
3. 未建档客户可以基于默认语言实时翻译。
4. 已建档但未设语言的客户可以基于默认语言实时翻译。
5. 已设客户语言的客户不受默认语言影响。
6. 端口默认优先级高于用户全局默认。
7. 手动修改客户语言后，客户档案语言优先生效。
8. 不出现默认语言自动写入客户档案的行为。
9. 发送前翻译和预览翻译使用相同目标语言。
10. Telegram 与 WhatsApp 表现一致。

## 风险与收口

1. 风险：端口 `customerLanguage` 字段历史语义不清。
   - 收口：文案和方案明确为“端口默认客户语言”，不做字段级大迁移。
2. 风险：预览与发送链路各自解析目标语言。
   - 收口：必须通过统一解析器。
3. 风险：默认语言被误认为客户真实语言。
   - 收口：UI 必须显示来源，且不写客户档案。
4. 风险：临时 override 与默认语言冲突。
   - 收口：手动选择后的临时 override 只作用于当前会话，优先于默认，但不作为默认配置。

## 锁定判断

该方案在补齐语言来源标记、统一解析器、端口默认语义后，需求闭环成立，链路完整，设计克制，没有超出本次需求边界。可进入下一轮“锁定复审”。
