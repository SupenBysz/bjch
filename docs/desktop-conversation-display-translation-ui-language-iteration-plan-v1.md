# 客户端对话记录译文跟随 UI 语言迭代计划 V1

## 文档状态

- 创建日期：2026-05-17
- 文档类型：迭代计划
- 适用仓库：kt4-desktop-client
- 真实源码：`local-dev:<desktop-client-worktree>`
- 当前状态：已锁定
- 锁定日期：2026-05-17
- 最近更新：2026-05-17
- 关联需求：`docs/desktop-conversation-display-translation-ui-language-requirements-v1.md`
- 长程任务：`docs/desktop-conversation-display-translation-ui-language-unattended-task-v1.md`
- 最近审阅结论：已根据审阅补齐 UI locale 到翻译目标语言 resolver、原文 source 约束、generation 事务隔离、旧结果忽略、同语种平滑收口、WhatsApp 清理保护、pending 占位、慢翻译过渡动效和 renderer 映射统一门禁，复审达到可正式锁定标准。

## 执行状态入口

当前阶段：需求方案、迭代计划和长程无人值守执行文档已锁定；已完成语言切换稳定性实现修订、自动化验证、新构建启动和 WhatsApp target CDP 部分复验，待补充 Telegram target 与可见译文 slot 运行态复验。

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | 范围已收口为纯客户端前端迭代。 |
| 迭代计划 | 已锁定 | 已补齐 resolver 和原文 source 门禁，复审通过。 |
| 长程任务 | 已创建 | `docs/desktop-conversation-display-translation-ui-language-unattended-task-v1.md` |
| 客户端实现 | 已完成修订 | 已按 generation 事务隔离、旧结果忽略、slot 原地更新、WhatsApp 清理保护和 renderer 映射统一补齐实现。 |
| 后端实现 | 不纳入 | 本轮禁止新增后端、风控、扣量和数据库改动。 |
| 验证状态 | 自动化通过，运行态部分通过 | `desktop-main` / `desktop-renderer` type-check 通过，`desktop-main` 测试通过，`desktop-renderer` 和桌面壳构建通过；新构建 WhatsApp target 已验证多语言 `targetLang` / `localeGeneration` 同步和不重载，Telegram target、可见译文 slot 原地更新、慢翻译等待态仍待补充。 |

下一步入口：

1. 在 Telegram target 打开后补充同等 CDP 复验。
2. 在 WhatsApp / Telegram 出现可见译文 slot 后补充 slot 原地更新、慢翻译过渡和旧结果忽略验证。
3. 体验验收通过后按用户指令提交。

状态更新规则：每个阶段完成后，必须更新长程任务文档中的阶段状态、改动文件、验证命令、验证结果和遗留风险。

## 1. 迭代目标

1. UI 语言切换后，当前已打开 WhatsApp / Telegram 对话记录译文跟随刷新。
2. 对话记录展示译文使用 `display_ui + UI locale` 独立缓存，不污染发送译文。
3. 切换语言不 reload 社交 WebView、不丢输入焦点、不阻塞发送。
4. 保持输入框译文、发送目标语言、客户语言、风控和扣量逻辑不变。
5. 固化测试和 CDP 验收，避免旧语言残留和空白译文条回归。
6. 建立 `resolveDisplayTranslationTargetLanguage(uiLocale)`，确保全部 UI locale 映射到翻译链路可接受的展示译文目标语言。
7. 刷新对话记录译文时只能使用消息原文作为 source，禁止用旧译文二次翻译。
8. 建立语言切换 generation 事务隔离，防止旧语言请求乱序回包覆盖或删除当前译文。
9. 语言切换期间保留旧译文节点并原地替换新译文，慢翻译时提供等待过渡动效。
10. 同语种、空译文、无需翻译和失败状态必须平滑收口，禁止闪删译文节点。

## 2. 范围约束

### 2.1 必须覆盖

1. UI locale 来源审计。
2. 主窗口到社交 WebView runtime 的 locale 事件链路。
3. WhatsApp 消息区展示译文刷新。
4. Telegram 消息区展示译文刷新。
5. 展示译文缓存 key 用途隔离。
6. 可见消息优先刷新和滚动懒加载。
7. 过期请求防覆盖。
8. 空白译文条防御。
9. UI locale 到展示译文目标语言 resolver。
10. 消息原文 source 提取和旧译文禁用门禁。
11. 单元测试、runtime injection 测试和 CDP 验收记录。
12. 连续快速切换语言时，最终语言必须与最后一次 UI 语言一致。
13. WhatsApp stale slot 清理保护当前 generation 和 locale refresh pending slot。
14. renderer 侧所有展示译文目标语言计算必须统一走 resolver。

### 2.2 禁止超纲

1. 不新增后端接口。
2. 不改数据库结构。
3. 不改风险控制服务。
4. 不改消费模式、配额扣量和记账。
5. 不改发送队列和发送门禁。
6. 不改客户档案语言。
7. 不改输入框发送翻译目标。
8. 不重构客户列表或消息列表挂载体系。
9. 不做历史消息全量翻译。
10. 不发布、不打包、不部署，除非用户另行要求。

## 3. 候选改动落点

实现前必须以真实源码为准重新确认，不得只按本文档记忆修改。

### 3.1 UI locale 与偏好

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-main/src/*`
- `packages/contracts/src/desktop-ui-locale.ts`
- 现有偏好读取、保存、IPC 或 bridge 相关文件

### 3.2 社交 WebView runtime

- `apps/desktop-main/src/local-plugin-artifacts.ts`
- WhatsApp runtime injection 测试文件
- Telegram runtime injection 测试文件
- 现有消息展示译文渲染、应用结果、缓存和诊断函数

### 3.3 翻译与缓存

- 现有翻译 dispatch / local translate 调用封装
- 现有 message display translation cache
- 本地 sqlite 或内存缓存封装，具体以真实源码为准
- UI locale 到翻译目标语言 resolver，具体位置以现有 i18n / translation 工具组织为准
- 消息原文提取、发送后临时原文缓存和归档原文缓存读取入口

## 4. 阶段计划

### P0：真实链路审计与基线冻结

目标：明确 UI locale 来源、消息展示译文入口和缓存当前行为。

任务：

1. 记录真实源码分支、HEAD、`git status --short`。
2. 梳理 UI 语言切换入口和偏好保存入口。
3. 梳理主窗口如何通知 main / WebView。
4. 定位 WhatsApp 对话记录译文渲染入口。
5. 定位 Telegram 对话记录译文渲染入口。
6. 定位展示译文缓存 key 生成逻辑。
7. 确认输入框发送译文与对话记录展示译文是否存在复用。
8. 定位 UI locale 到翻译目标语言的现有映射或缺口。
9. 定位 WhatsApp / Telegram 消息原文来源，区分原文、译文、回译和状态文本。
10. 定位当前 `skipped / empty_ready / pending_empty / failed` 分支是否会 remove 译文 slot。
11. 定位 WhatsApp stale slot 清理策略是否会误删当前 generation slot。
12. 定位 renderer 是否仍存在 `中文 ? zh-CN : en-US` 的展示译文目标语言残留。
13. 建立现状 CDP 记录：切换 UI 语言后译文是否停留旧语言、是否闪删、是否丢失。

强制门禁：

1. 未定位缓存 key 前不得改刷新逻辑。
2. 未定位输入框发送译文路径前不得改任何翻译调用参数。
3. 未形成 WhatsApp / Telegram 入口清单前不得开始实现。
4. 未明确全部 UI locale 的目标语言映射前不得实现刷新。
5. 未明确消息原文来源前不得触发重翻译。
6. 未定位 slot 删除分支前不得宣称“原地更新”完成。

验证记录：分支、HEAD、入口文件、关键函数、resolver 映射清单、原文来源清单、现状截图或 CDP 记录。

### P1：目标语言 resolver、用途隔离与缓存 key 修正

目标：确保对话记录译文按 UI 语言独立缓存。

任务：

1. 新增或复用 `resolveDisplayTranslationTargetLanguage(uiLocale)`。
2. resolver 覆盖全部客户端 UI locale。
3. resolver 输出必须是当前翻译链路可接受的目标语言编码。
4. 定义 `display_ui` 用途常量或等效枚举。
5. 展示译文 cache key 增加目标 UI locale。
6. 展示译文 cache key 增加 resolver 输出的目标语言编码。
7. 展示译文 cache key 增加用途字段。
8. 保留 `send_translation` 发送译文独立用途。
9. 如存在本地标准中文复用，限定为 `archive_zh_cn`，不得覆盖 `display_ui`。
10. 增加单元测试覆盖不同 locale 不互相命中。
11. 增加单元测试覆盖全部 UI locale resolver 映射。

强制门禁：

1. 不得用旧语言缓存直接展示为新 UI 语言。
2. 不得让 `display_ui` 缓存参与发送。
3. 不得改变当前发送译文行为。
4. resolver 缺失时必须显式失败并记录诊断，不允许静默 fallback 英文。
5. 非英文 UI locale 不得因映射缺失回落到 `en-US`。

验证记录：resolver 映射测试、cache key 测试、不同 locale 命中隔离测试。

### P2：UI locale 事件贯通

目标：UI 语言切换能通知当前社交 WebView runtime。

任务：

1. 在 UI 语言变更时发出 locale change 事件。
2. main 层接收并转发给当前 WhatsApp / Telegram WebView。
3. WebView runtime 接收 locale 和 generation。
4. WebView runtime 保存当前展示 locale。
5. 重复设置同一 locale 时去重，避免无意义刷新。
6. 事件传递失败时记录诊断，不弹出用户可见噪音。
7. 每次 targetLang 变化必须递增 generation。
8. 每个候选记录、slot、请求和结果必须携带 generation 与 targetLang。
9. 连续快速切换时，后一次 locale 必须覆盖前一次 locale 的 pending 意图。

强制门禁：

1. 不得 reload WebView。
2. 不得清理 WebView session。
3. 不得操作原生输入框。
4. 不得造成输入焦点迁移。
5. 不得让旧 generation 的 in-flight 请求更新或删除当前译文节点。

验证记录：CDP activeElement、WebView reload 计数或等效日志。

### P3：WhatsApp 展示译文刷新

目标：WhatsApp 当前可见消息译文跟随 UI 语言刷新。

任务：

1. UI locale 变化后标记 WhatsApp display generation。
2. 收集当前可见消息稳定 key 和原文。
3. 校验 source 必须是可信消息原文，不得来自旧译文 DOM。
4. 将旧语言展示设置为待刷新状态，默认保留旧 slot 和旧译文内容。
5. 使用新 UI locale resolver 结果读取缓存或请求翻译。
6. 翻译结果返回后校验 generation 与 targetLang。
7. 过期结果丢弃，不覆盖、不删除、不改状态。
8. 空文本、无需翻译、同语言结果必须平滑隐藏或保持无空白状态，不得闪删。
9. 滚动后新进入视野消息按当前 UI locale 懒加载。
10. pending 无 slot 时创建稳定占位 slot。
11. stale slot 清理跳过当前 generation、`localeRefreshPending=true` 和仍挂在有效消息 root 下的 slot。

强制门禁：

1. 不得改变 WhatsApp 发送路径。
2. 不得影响客户列表自定义 tag、重粉图标和编辑按钮。
3. 不得引入空白绿色译文条。
4. 不得让消息列表明显跳动。
5. 找不到可信原文时不得使用旧译文作为 source。
6. 不得在 `skipped / empty_ready / pending_empty / failed` 分支直接 remove 当前刷新事务 slot。

验证记录：WhatsApp CDP 截图、切换前后译文语言记录、source 来源记录、输入焦点记录。

### P4：Telegram 展示译文刷新

目标：Telegram 当前可见消息译文跟随 UI 语言刷新。

任务：

1. UI locale 变化后标记 Telegram display generation。
2. 收集当前可见消息稳定 key 和原文。
3. 校验 source 必须是可信消息原文，不得来自旧译文 DOM。
4. 使用新 UI locale resolver 结果读取缓存或请求翻译。
5. 结果应用前校验 generation 与 targetLang，过期结果只能忽略。
6. 滚动懒加载使用当前 UI locale。
7. 保持快捷回复、回车发送、发送按钮逻辑不受影响。
8. pending 无 slot 时创建稳定占位 slot。
9. ready 结果必须在原 slot 替换文本，不得 remove/create。
10. skipped / empty / failed 分支不得删除当前刷新事务 slot。

强制门禁：

1. 不得重新引入 Telegram 录音误触发问题。
2. 不得写原生输入框。
3. 不得影响快捷回复填充和双击发送。
4. 不得影响消息原文/译文发送后展示。
5. 找不到可信原文时不得使用旧译文作为 source。
6. 不得因为同语种或空译文让旧译文节点闪删。

验证记录：Telegram CDP 截图、切换前后译文语言记录、source 来源记录、输入焦点记录。

### P5：性能与防抖

目标：语言切换刷新稳定，不拖慢输入和滚动。

任务：

1. 可见消息请求合并。
2. 同一消息同一 locale 请求去重。
3. 限制单轮刷新并发，避免瞬时大量翻译。
4. 滚动懒加载防抖。
5. 取消或忽略过期 generation 请求。
6. 增加诊断计数：visible refreshed、cache hit、request started、request skipped、stale ignored。
7. 慢翻译期间保留旧译文并显示轻量等待过渡动效。
8. suppressed fingerprint 必须按 targetLang / generation 隔离。

强制门禁：

1. 不得为了刷新译文阻塞输入。
2. 不得为了等待翻译阻塞发送。
3. 不得在普通 UI 显示过多诊断文案。
4. 不得因为等待翻译造成译文条空白或闪烁。

验证记录：切换语言期间输入测试、滚动测试、诊断计数。

### P6：测试与回归

目标：固化纯前端行为，避免破坏现有功能。

任务：

1. 增加 cache key 用途隔离测试。
2. 增加全部 UI locale resolver 映射测试。
3. 增加旧译文不得作为 source 的测试。
4. 增加 WhatsApp runtime locale change 测试。
5. 增加 Telegram runtime locale change 测试。
6. 增加旧 generation 结果不覆盖测试。
7. 增加空白译文条不展示测试。
8. 增加连续快速切换语言测试。
9. 增加慢翻译期间旧译文保留和等待动效状态测试。
10. 增加 renderer 侧非中英文 locale 不 fallback 英文测试。
11. 复跑现有 desktop-main 测试。

强制门禁：

1. 测试不得依赖真实服务端。
2. 测试不得包含真实域名、账号和客户数据。
3. 不得跳过既有相关测试。

验证命令候选：

```bash
npm run test:desktop-main
git diff --check
```

具体命令以实现阶段真实 `package.json` 为准。

### P7：CDP 运行态验收

目标：用真实运行态证明体验闭环。

任务：

1. 启动客户端。
2. 打开 Telegram 对话并记录当前 UI 语言译文。
3. 切换 UI 语言，确认可见译文刷新。
4. 在切换期间输入文本，确认焦点不丢。
5. 打开 WhatsApp 对话重复同样验证。
6. 确认 WebView 未 reload。
7. 确认输入框发送目标语言不变。
8. 抽样确认翻译 source 来自消息原文，不来自旧译文。
9. 截图归档。

强制门禁：

1. 只看代码不算验收完成。
2. CDP 未验证焦点和 reload 前不得进入完成状态。
3. WhatsApp / Telegram 任一平台未验证，任务不得标记全部完成。
4. 未验证 source 来源前不得进入完成状态。

## 5. 质量验收门槛

1. 与原需求一致：只处理 UI 语言驱动的对话记录展示译文。
2. 可接力：每个阶段有目标、任务、门禁、验证记录。
3. 无破坏：不改发送、风控、扣量、客户语言、社交登录态。
4. 范围可控：不做后台、服务端和数据库改造。
5. 验收明确：测试 + CDP 双重验证。
6. 执行状态清晰：当前状态、下一步入口和长程任务状态必须可追踪。
7. resolver 映射明确：全部 UI locale 均有可验证目标语言编码。
8. source 约束明确：刷新译文必须使用消息原文。

## 6. 风险与处理

| 风险 | 影响 | 处理 |
| --- | --- | --- |
| locale 事件没有到达 WebView | 译文不刷新 | P2 必须建立事件诊断和 CDP 证明 |
| 缓存 key 未隔离 | 旧语言残留 | P1 先做 key 测试再改渲染 |
| 翻译请求乱序 | 新语言被旧结果覆盖 | generation 校验，过期结果丢弃 |
| 可见消息过多 | 切换语言卡顿 | 可见优先、请求去重、并发限制 |
| 误写输入框 | 焦点丢失或发送异常 | 强制禁止本轮触碰原生输入框 |
| 空译文条回归 | UI 异常 | 沿用有效译文判断并补测试 |
| resolver 映射缺失 | 非英文 UI 语言回落英文或失败 | 全 UI locale 映射测试，缺失显式失败 |
| 旧译文被当作 source | 多次转译导致语义漂移 | 原文来源优先级和 source 测试 |

## 7. 锁定建议

本文档范围与已锁定需求一致，阶段拆分可接力，质量门槛和执行入口已明确。审阅时重点确认：

1. 是否接受“纯客户端、不改后端”的收口。
2. 是否接受“可见消息优先、历史滚动懒加载”的性能策略。
3. 是否接受“UI 语言只影响阅读译文，不影响发送目标语言”的职责边界。
4. 是否接受“resolver 缺失必须显式失败，不允许静默 fallback 英文”的质量门槛。
5. 是否接受“找不到可信原文时不刷新译文，不允许用旧译文二次翻译”的 source 门槛。
