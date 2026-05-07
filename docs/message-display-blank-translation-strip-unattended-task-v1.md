# 消息译文空白绿条修复长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：已完成
- 创建日期：2026-05-07
- 适用仓库：kt4-desktop-client
- 锁定方案与迭代计划：`docs/message-display-blank-translation-strip-iteration-plan-v1.md`
- 执行状态入口：本文档「执行状态」章节
- 核心目标：消除 WhatsApp / Telegram 消息区无有效译文时出现的空白绿色译文条

## 长程执行原则

本任务启动后须一次性完整跑完全部开发、测试、真实页面验证和执行记录归档。除非出现不可自行消除的硬阻塞，不允许中途无故暂停，不允许把已锁定需求裁剪为“先做一半”，不允许临时改变范围。

启动前一次性确认所有前置条件：

1. 已锁定迭代计划：`docs/message-display-blank-translation-strip-iteration-plan-v1.md`。
2. 已有 CDP 证据证明 WhatsApp skipped 空节点仍有绿色 host 背景。
3. 不需要新增后端接口。
4. 不需要新增用户配置项。
5. 不需要用户额外提供账号、数据、截图或密钥。
6. 真实页面验证优先复用当前已打开的 WhatsApp / Telegram 页面；若页面不可用，仅允许记录为验证阻塞，不得扩大需求。

## 业务范围刚性约束

### 必须完成

1. WhatsApp 消息区：
   - 无有效译文不显示绿色背景。
   - `skipped` 译文节点不占位。
   - `ready` 空文本不展示。
   - `pending` 空文案不展示。
   - 有效译文继续正常展示。
2. Telegram 消息区：
   - 对空 ready、skipped、空 pending 做同类防御收口。
   - 不破坏 bubble tail、气泡宽度和现有正常译文展示。
3. 增加统一有效译文判断。
4. 增加 skipped suppress / fingerprint 去抖，避免 remove slot 后重复请求抖动。
5. 增加诊断字段和 CDP 验证脚本或验证步骤。
6. 增加自动化测试。
7. 完成真实页面 CDP 验证和截图归档。

### 禁止越界

1. 禁止重构翻译服务。
2. 禁止调整翻译语言策略。
3. 禁止改配额扣费逻辑。
4. 禁止改消息归档模型。
5. 禁止改输入框上方译文预览。
6. 禁止改 AI composer 行为。
7. 禁止改发送按钮、发送保护和风控链路。
8. 禁止新增用户可见解释文案。
9. 禁止用空格、透明背景、负 margin 等方式伪隐藏空译文条。
10. 禁止未经授权裁剪 WhatsApp 或 Telegram 任一平台的防御性收口。

## 断点恢复机制

每个阶段完成后必须更新「执行状态」和「验证归档」。如发生中断，恢复时按以下顺序继续：

1. 查看本文档「执行状态」，找到最后一个 `已完成` 阶段。
2. 查看 `git status --short`，确认未提交改动范围只属于本任务。
3. 复查锁定计划中的范围边界，确认没有临时加项。
4. 从第一个 `未完成` 或 `阻塞` 阶段继续执行。
5. 若中断发生在测试或 CDP 验证阶段，必须重新跑对应验证，不复用不完整结果。
6. 若发现实现已偏离锁定方案，先回到最近阶段门禁修正，不允许绕过门禁继续。

断点恢复不得改变目标，不得降低质量门槛，不得把未验证内容标记为完成。

## 阶段门禁

### P0：证据归档与入口确认

任务：

1. 归档当前 WhatsApp 空白绿条 CDP 证据。
2. 记录截图路径。
3. 确认实现入口和测试入口。

强制门禁：

1. 必须能说明空白绿条来自 `skipped` 或无有效译文节点仍可见。
2. 必须能说明 `display:block!important` 覆盖隐藏状态。
3. 必须确认不需要后端改动。

### P1：统一有效译文判断

任务：

1. 实现平台共享的有效译文判断语义。
2. 覆盖空字符串、空白、不可见字符、空 HTML 文本。
3. 接入 WhatsApp 和 Telegram 渲染入口。

强制门禁：

1. `ready + 空文本` 不能进入可见态。
2. 正常译文不能被误判为空。
3. 不改变正常译文文本内容。

### P2：WhatsApp 渲染收口

任务：

1. skipped 直接移除或彻底隐藏 slot。
2. 空 pending 不创建可见 slot。
3. 空 ready 降级为无有效译文并移除 slot。
4. 增加 skipped suppress / fingerprint 去抖。
5. CSS 兜底 skipped 和空文本不可见。

强制门禁：

1. WhatsApp 可见译文节点必须为 `state=ready` 且文本非空。
2. `blankVisibleCount` 必须为 0。
3. 同一 skipped 消息不得重复创建和移除循环。
4. 正常译文条、AI 重翻按钮、通道标识继续可见。

### P3：Telegram 防御性收口

任务：

1. Telegram 空 ready 不展示。
2. skipped 清理文本和可见状态。
3. 保留或强化 CSS 兜底。
4. 验证 bubble tail 和气泡宽度不回归。

强制门禁：

1. Telegram 空译文不可见。
2. 正常译文继续显示。
3. 不新增消息观察误识别。

### P4：诊断增强

任务：

1. 补齐运行态诊断字段：
   - `visibleTranslationCount`
   - `hiddenTranslationCount`
   - `skippedRemovedCount`
   - `emptyReadySuppressedCount`
   - `blankVisibleCount`
2. 补齐 CDP 检查脚本或复用步骤。
3. 诊断只服务排查，不增加用户可见文案。

强制门禁：

1. 诊断可证明 `blankVisibleCount=0`。
2. 诊断不影响页面交互。

### P5：自动化测试

任务：

1. WhatsApp runtime injection 测试覆盖：
   - skipped 不展示。
   - ready 空文本不展示。
   - pending 空文案不展示。
   - ready 有效译文正常展示。
2. Telegram runtime injection 测试覆盖同类场景。
3. 跑必要 type-check。

强制门禁：

1. `npm run test:desktop-main -- whatsapp-runtime-injection telegram-runtime-injection` 必须通过。
2. 涉及类型变更时 `npm run type-check:apps` 必须通过。
3. 不允许跳过失败测试后标记完成。

### P6：真实页面 CDP 验证

任务：

1. 使用真实 WhatsApp 页面扫描译文节点。
2. 使用真实 Telegram 页面扫描译文节点。
3. 记录截图。
4. 验证输入框上方译文预览、AI 按钮、发送按钮没有回归。

强制门禁：

1. WhatsApp `blankVisibleCount=0`。
2. Telegram `blankVisibleCount=0`。
3. 可见译文节点均为 `ready + 文本非空`。
4. 截图中无空白绿色横条。

## 执行状态

| 阶段 | 状态 | 开始时间 | 完成时间 | 门禁结论 | 验证记录 |
| --- | --- | --- | --- | --- | --- |
| P0 证据归档与入口确认 | 已完成 | 2026-05-07 21:00 +0800 | 2026-05-07 21:03 +0800 | 已确认空白绿条来自 skipped/无有效译文节点仍被 `display:block!important` 撑开；不需要后端改动 | 初始 CDP 证据已记录在迭代计划；问题入口定位到 WhatsApp/Telegram message display runtime |
| P1 统一有效译文判断 | 已完成 | 2026-05-07 21:03 +0800 | 2026-05-07 21:06 +0800 | 已收口空白、不可见字符、无有效文本判断；正常译文不改写 | `normalizeMessageDisplayText` / `normalizeWhatsAppMessageDisplayText` 与有效文本判断已接入 |
| P2 WhatsApp 渲染收口 | 已完成 | 2026-05-07 21:06 +0800 | 2026-05-07 21:10 +0800 | skipped、空 ready、空 pending 均不再保留可见绿色 slot；已增加 fingerprint suppress 防抖 | CDP 复验：WhatsApp `blankVisibleCount=0`、空白可见节点 0、skipped 可见节点 0 |
| P3 Telegram 防御性收口 | 已完成 | 2026-05-07 21:10 +0800 | 2026-05-07 21:12 +0800 | Telegram 同步收口空 ready、skipped、空 pending；不改 bubble tail 正常路径 | 自动化覆盖 Telegram runtime；CDP 复验当前 Telegram 页面空白可见节点 0 |
| P4 诊断增强 | 已完成 | 2026-05-07 21:12 +0800 | 2026-05-07 21:13 +0800 | 已补齐可见、隐藏、移除、空 ready 抑制、空白可见计数 | 运行态新增 `visibleTranslationCount`、`hiddenTranslationCount`、`skippedRemovedCount`、`emptyReadySuppressedCount`、`blankVisibleCount` |
| P5 自动化测试 | 已完成 | 2026-05-07 21:13 +0800 | 2026-05-07 21:15 +0800 | 类型检查与 desktop-main 测试通过；未跳过失败测试 | `npm run type-check -w @kt4/desktop-main` 通过；`npm run test:desktop-main -- whatsapp-runtime-injection telegram-runtime-injection` 通过，220/220 |
| P6 真实页面 CDP 验证 | 已完成 | 2026-05-07 21:15 +0800 | 2026-05-07 21:19 +0800 | WhatsApp 与 Telegram 页面均未发现空白可见绿条；正常 ready 译文仍可见 | WhatsApp 截图 `/tmp/kt4-whatsapp-blank-translation-strip-verify-1778159978209.png`；Telegram 截图 `/tmp/kt4-telegram-blank-translation-strip-verify-1778159978401.png` |

## 验证归档模板

验证时间：2026-05-07 21:19:46 +0800
构建/运行环境：local-dev，macOS x64 release 目录应用；已替换 `desktop-main/dist/local-plugin-artifacts.js` 并重新 codesign 启动
Git commit：执行时工作树未提交，基线 `92a6501`

自动化测试：
- `npm run type-check -w @kt4/desktop-main`：通过
- `npm run test:desktop-main -- whatsapp-runtime-injection telegram-runtime-injection`：通过，220/220
- `git diff --check`：通过

WhatsApp CDP：
- 页面 URL 或脱敏会话标识：当前 WhatsApp 脱敏会话
- `visibleTranslationCount`：16
- `hiddenTranslationCount`：0
- `skippedRemovedCount`：0
- `emptyReadySuppressedCount`：0
- `blankVisibleCount`：0
- 空白可见节点：0
- skipped 可见节点：0
- 截图路径：`/tmp/kt4-whatsapp-blank-translation-strip-verify-1778159978209.png`
- 结论：通过；可见译文均为 `ready + 文本非空`，未见空白绿色横条

Telegram CDP：
- 页面 URL 或脱敏会话标识：当前 Telegram 脱敏会话
- `visibleTranslationCount`：运行态诊断 2
- `hiddenTranslationCount`：0
- `skippedRemovedCount`：0
- `emptyReadySuppressedCount`：0
- `blankVisibleCount`：0
- 空白可见节点：0
- skipped 可见节点：0
- 截图路径：`/tmp/kt4-telegram-blank-translation-strip-verify-1778159978401.png`
- 结论：通过；当前页面无空白可见译文节点，诊断 `blankVisibleCount=0`

回归检查：
- 输入框上方译文预览：本次未改动该链路；desktop-main 自动化测试通过
- AI composer：本次未改动该链路；相关 runtime 测试通过
- 发送按钮：本次未改动发送链路；发送保护相关测试通过
- 正常译文展示：WhatsApp CDP 显示 16 条 ready 非空译文正常展示；Telegram runtime 测试覆盖正常展示路径

## 禁止未经授权裁剪与变更需求

执行期间禁止以下行为：

1. 只修 WhatsApp、不做 Telegram 防御性收口。
2. 只改 CSS、不处理渲染状态。
3. 只隐藏视觉、不消除占位。
4. 只修 ready 空文本、不处理 skipped。
5. 只做实现、不补测试。
6. 只跑测试、不做真实 CDP 验证。
7. 将无法验证的平台标记为完成。
8. 新增解释文案替代真实修复。

如确实出现不可控阻塞，必须在本文档记录阻塞原因、影响范围、已尝试方案和恢复入口，等待授权后再调整范围。
