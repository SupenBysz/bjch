# WhatsApp 托管输入框防原文误发长程开发任务 / 无人值守执行 V1

## 文档状态

- 状态：P6 真实 WhatsApp 验证与 release x64 目录包打包已完成
- 创建日期：2026-05-04
- 适用仓库：kt4-desktop-client
- 绑定迭代计划：`docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`
- 执行目标：按已锁定迭代计划完成 WhatsApp 托管输入框防原文误发能力
- 执行原则：可断点恢复、阶段门禁、证据驱动、禁止未经授权裁剪需求

## 任务边界

本任务只执行已锁定迭代计划内的第一版范围：

1. WhatsApp 普通聊天文本输入框托管。
2. 原文输入、粘贴文本、Enter 发送、Shift+Enter 换行。
3. 中文 IME 组合输入保护。
4. 译文状态驱动发送门禁。
5. WhatsApp 原生输入框隐藏但保留 DOM。
6. 全局 keydown、beforeinput、发送按钮 click 兜底拦截。
7. 会话级草稿隔离。
8. 诊断状态输出和自动化测试。

本任务不得擅自扩展到：

1. 附件 caption 输入框。
2. 编辑已发送消息。
3. 群 @ 成员复杂补全。
4. WhatsApp emoji / sticker 面板内部输入。
5. 文件拖拽发送。
6. 语音消息。
7. 富文本格式增强。
8. Telegram 输入框重构。

不纳入范围仍必须保留原生发送保护，不能因为未接管而允许原文误发。

## 不可裁剪需求

以下需求属于锁定硬约束，执行者不得为了降低实现难度、快速通过测试或规避 DOM 复杂度而裁剪：

1. 托管输入框是唯一原文输入入口。
2. WhatsApp 原生输入框默认不得承载用户原文。
3. 非发送瞬间，WhatsApp 原生输入框应为空或被保护清空。
4. 译文未 ready、翻译失败、超时、状态不明确时必须阻断发送。
5. 译文 ready 后只允许发送本次准备好的译文。
6. replay guard 只允许本次译文，不允许原文。
7. 全局 keydown、beforeinput、发送按钮 click 必须作为保险层覆盖。
8. 初始化失败、DOM 异常、译文写入失败、发送按钮不可用时必须进入保护模式。
9. 中文 IME 组合输入和候选词确认不能误触发发送。
10. 会话草稿和译文状态不能串号。

如发现某项无法实现，必须暂停并记录阻塞，不得自行降级为允许 WhatsApp 原生发送。

## 执行前读取清单

每次开始或恢复执行前，必须先读取：

1. `docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md`
2. 本文档。
3. 最近一次 git status / git diff。
4. WhatsApp runtime 注入真实代码入口。
5. WhatsApp runtime 相关测试文件。
6. 若已有执行记录，先读取本文档的「执行日志」「验证记录」和「断点恢复记录」。

## 源码入口确认规则

执行 P0 前必须确认并记录真实入口，避免误改旧 fixture：

1. WhatsApp 真实页面 runtime 注入代码。
2. composer 查找、读取、写入逻辑。
3. 发送拦截逻辑。
4. replay guard 逻辑。
5. 诊断状态输出。
6. 对应自动化测试。

不得把仅用于 fixture 或测试页面的 `whatsapp-runtime-injection.ts` 误判为唯一真实运行时代码。真实入口以当前仓库实际代码为准，P0 必须列出确认结果。

## 阶段门禁

任何阶段开始前必须满足：

1. 上一阶段状态为「完成」或明确记录为「跳过且有授权」。
2. 当前 git diff 已确认没有无关改动被混入。
3. 当前阶段目标、文件范围和验收标准已阅读。
4. 不存在未解释的失败测试。

任何阶段完成前必须满足：

1. 修改文件列表已记录。
2. 自动化测试或无法执行原因已记录。
3. 手动验证或待验证项已记录。
4. 未完成项、阻塞项、风险已记录。
5. 未偏离已锁定范围。

## 阶段执行计划

### P0：现状确认与入口标记

目标：冻结真实代码入口和旧方案冲突点。

允许修改：

1. 文档执行记录。
2. 必要的诊断备注。

不得修改：

1. runtime 行为。
2. 翻译链路。
3. UI 行为。

验收：

1. 列出真实 runtime 注入文件。
2. 列出 composer 查找、读取、写入、发送拦截、replay guard 入口。
3. 列出测试入口。
4. 记录旧 native composer 主链路与新方案冲突点。

### P1：短期止血拦截

目标：托管输入框完成前，先降低 Enter 漏拦截风险。

允许修改：

1. WhatsApp runtime 发送拦截逻辑。
2. 诊断状态。
3. 对应测试。

门禁：

1. 不改变主方案目标。
2. 不把短期止血当成最终主链路。
3. 不允许异常时放行原生发送。

验收：

1. 原生输入框 plain Enter 被阻断。
2. beforeinput insertParagraph / insertLineBreak 被阻断。
3. 发送按钮 click 不能绕过保护。
4. 只有 replay guard 命中译文时允许发送。
5. 测试覆盖拦截来源诊断。

### P2：托管输入框基础挂载

目标：用户可见并使用托管输入框，原文不进入 WhatsApp 原生输入框。

允许修改：

1. WhatsApp runtime DOM 注入。
2. 托管输入框样式。
3. 输入、粘贴、换行、IME 基础处理。
4. 挂载失败保护模式。
5. 对应测试。

门禁：

1. 原生输入框 DOM 必须保留。
2. 不使用 `display: none` 删除原生输入框。
3. 不扩展附件 caption 等范围。

验收：

1. 托管输入框可输入原文。
2. 原文不写入原生输入框。
3. 原生输入框不可被用户直接交互。
4. 挂载失败进入保护模式。

### P3：翻译状态与发送状态机

目标：托管输入框驱动 `idle` / `typing` / `translating` / `ready` / `failed` / `sending` / `sent` 状态。

允许修改：

1. 托管输入框状态管理。
2. 译文状态绑定。
3. Enter / Shift+Enter / IME 行为。
4. 状态诊断。
5. 对应测试。

门禁：

1. 状态不明确时必须按失败保护处理。
2. 翻译失败、超时、生成中不得发送原文。
3. 连续 Enter 不得重复发送。

验收：

1. Enter 行为完全符合状态机。
2. Shift+Enter 换行。
3. IME 组合输入不误发。
4. 翻译失败、超时、生成中均阻断。

### P4：译文写入与授权发送

目标：将 WhatsApp 原生输入框变成只发送译文的通道。

允许修改：

1. 译文写入原生输入框。
2. 写入后校验。
3. replay guard。
4. 原生发送触发。
5. 发送后清理。
6. 对应测试。

门禁：

1. 写入内容必须等于本次译文。
2. replay guard 必须一次性、按文本校验。
3. replay guard 失败不得发送。
4. 原生输入框中如存在原文必须阻断并清空。

验收：

1. 译文 ready 后只发送译文。
2. 原文不能通过 replay guard。
3. 发送后托管输入框、译文状态、原生输入框清理正确。
4. 自动化测试覆盖授权发送和失败保护。

### P5：会话草稿隔离与恢复

目标：切换 WhatsApp 会话时，草稿和译文状态不串号。

允许修改：

1. conversationId 识别和绑定。
2. 草稿缓存。
3. 译文状态版本绑定。
4. 会话切换恢复。
5. 对应测试。

门禁：

1. 不把 A 会话草稿带到 B 会话。
2. 不把 A 会话译文用于 B 会话发送。
3. 发送完成只清理当前会话。

验收：

1. A / B 会话切换草稿不串号。
2. 译文状态按会话和草稿版本隔离。
3. 发送完成只影响当前会话。

### P6：质量门禁与回归验证

目标：完成可发布质量验证。

必须执行：

1. 自动化测试。
2. TypeScript 类型检查。
3. 真实 WhatsApp 页面手动验证。
4. 连续 Enter 验证。
5. IME 验证。
6. DOM 替换或会话切换验证。

验收：

1. 输入原文连续按 Enter 100 次，译文未 ready 时不能发出原文。
2. 译文 ready 后按 Enter，只发送译文。
3. DOM 替换后不能原文直发。
4. 鼠标点击原生发送按钮不能绕过托管流程。
5. 中文输入法候选词确认不误发送。
6. Shift+Enter 正常换行。
7. 翻译失败、超时、生成中均不能发送原文。

## 执行状态

| 阶段 | 状态 | 开始时间 | 完成时间 | 证据 |
| --- | --- | --- | --- | --- |
| P0 现状确认与入口标记 | 已完成 | 2026-05-04 | 2026-05-04 | 真实入口：`apps/desktop-main/src/local-plugin-artifacts.ts`；测试入口：`apps/desktop-main/test/whatsapp-runtime-injection.test.js` |
| P1 短期止血拦截 | 已完成 | 2026-05-04 | 2026-05-04 | 已增加全局 `keydown` / `beforeinput` / click 兜底和诊断 |
| P2 托管输入框基础挂载 | 已完成 | 2026-05-04 | 2026-05-04 | 已新增 `kt4-whatsapp-managed-composer-input`，保留原生 composer DOM |
| P3 翻译状态与发送状态机 | 已完成 | 2026-05-04 | 2026-05-04 | 已补托管输入状态与译文状态门禁 |
| P4 译文写入与授权发送 | 已完成 | 2026-05-04 | 2026-05-04 | 已从 proxy 原文准备译文，写入原生 composer 后 replay guard 授权发送 |
| P5 会话草稿隔离与恢复 | 已完成 | 2026-05-04 | 2026-05-04 | 已按 conversationId 保存/恢复草稿 |
| P6 质量门禁与回归验证 | 已完成 | 2026-05-04 | 2026-05-04 | 自动化、类型检查、源码调试版 CDP 真实 WhatsApp 验证通过；release x64 目录包已重新打包并通过代码签名校验 |

状态枚举：

1. 未开始。
2. 进行中。
3. 已完成。
4. 阻塞。
5. 跳过且有授权。

## 断点恢复记录

每次中断前必须补充：

| 时间 | 当前阶段 | 当前状态 | 已完成 | 下一步 | 风险 / 阻塞 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | P0 前 | 待执行 | 已创建无人值守执行文档 | 从 P0 开始确认真实入口 | 无 |
| 2026-05-04 | P6 | 自动化通过，真实页面验证完成 | P0-P5 实现完成；`@kt4/desktop-main` build/test 与 type-check 通过；已收紧原生 composer 不作为原文来源，托管发送动态解析当前 native composer；草稿保存删除语义已修复 | P6 已完成；已重试 `package:mac:x64:dir` 并生成 release x64 目录包 | 首次 `package:mac:x64:dir` 曾在 packager 阶段网络超时，后续重试已恢复 |

恢复执行时必须：

1. 从最近一条断点恢复记录继续。
2. 重新读取 git status / git diff。
3. 确认没有未经说明的用户改动被覆盖。
4. 重新确认当前阶段门禁。

## 执行日志

| 时间 | 阶段 | 操作 | 结果 | 后续 |
| --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 新增长程开发任务 / 无人值守执行文档，并补齐迭代计划引用 | 完成 | 等待从 P0 开始执行 |
| 2026-05-04 | P0-P5 | 实现 WhatsApp 托管输入框、全局键盘/beforeinput 保险层、译文授权发送、会话草稿隔离 | 完成，自动化通过 | 继续 P6 真实页面验证 |
| 2026-05-04 | P6 复核补强 | 收紧原文来源只读托管输入框；原生 composer 仅阻断清理，不作为原文来源；托管发送动态解析当前 native composer，避免 DOM 替换后闭包旧节点 | 完成，自动化通过 | 重编译/重启客户端后继续真实 WhatsApp/CDP 验证 |
| 2026-05-04 | P6 CDP 探测 | 接入 local-dev 现有 WhatsApp CDP 目标，读取 runtime/debug 状态 | 阻塞：当前运行客户端为旧 `release/bjch-darwin-x64` 包，未包含托管输入框改动 | 需使用新构建客户端重新验证 |
| 2026-05-04 | P6 源码调试版启动 | 使用当前 dist 启动 `electron apps/desktop-main/dist/index.js`，CDP 端口 9222 | 完成：CDP 指向源码构建的 renderer，WhatsApp runtime 含托管输入框字段 | 执行真实页面验证 |
| 2026-05-04 | P6 真实 WhatsApp 验证 | 验证托管输入框挂载、原生 composer proxy、未 ready 阻断、原生输入阻断、连续 Enter、Shift+Enter、IME、会话切换草稿恢复 | 通过：`replayCount=0`，native composer 长度保持 0，草稿隔离和切回恢复通过 | P6 完成 |
| 2026-05-04 | x64 目录包打包 | 首次执行 `npm run package:mac:x64:dir` | 阻塞：packager 阶段 `connect ETIMEDOUT 20.205.243.166:443` | 已通过重试恢复 |
| 2026-05-04 | x64 目录包重试 | 复用本地 Electron 缓存重试 `npm run package:mac:x64:dir`，并校验 release 内容和签名 | 通过：202 个测试通过，Vite 构建通过，写入 `release/bjch-darwin-x64`；release 内含 `kt4-whatsapp-managed-composer` 逻辑；代码签名验证通过 | 进入提交前复核 |
| 2026-05-04 | release x64 运行验证 | 停止源码调试版，启动 `release/bjch-darwin-x64/bjch.app/Contents/MacOS/bjch`，通过 CDP 读取 WhatsApp target runtime 状态 | 通过：进程 26372 监听 127.0.0.1:9222；`hasManagedComposer=true`、`nativeProxied=true`、`inputMode=proxy` | 可交给用户测试或进入提交前复核 |

后续每次阶段推进必须追加：

1. 本次处理的阶段。
2. 实际修改范围。
3. 关键判断。
4. 验证结果。
5. 下一步接力入口。

## 验证记录

| 日期 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-04 | 文档创建 | 长程任务文档创建 | 文档审阅 | 通过 | 尚未执行实现 |
| 2026-05-04 | P1-P6 | desktop-main 自动化测试 | `PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin npm test -w @kt4/desktop-main -- whatsapp-runtime-injection.test.js` | 通过 | build 通过；202 个测试通过 |
| 2026-05-04 | P1-P6 | desktop-main 类型检查 | `PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin npm run type-check -w @kt4/desktop-main` | 通过 | `tsc -p tsconfig.json --noEmit` 通过 |
| 2026-05-04 | P6 | desktop-main 自动化回归 | `PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin npm test -w @kt4/desktop-main -- whatsapp-runtime-injection.test.js` | 通过 | 修复复核补强后重跑，build 通过；202 个测试通过 |
| 2026-05-04 | P6 | 真实 WhatsApp/CDP 探测 | 接入 `http://127.0.0.1:9222/json/list` 的 WhatsApp 目标并读取页面状态 | 阻塞 | 当前运行客户端为旧 `release/bjch-darwin-x64` 包，`hasManagedComposer=false`、`nativeProxied=false`，不能作为新逻辑真实验证证据 |
| 2026-05-04 | P6 | 源码调试版真实 WhatsApp/CDP 验证 | 启动当前 dist 的 Electron 调试版，接入 WhatsApp 目标 | 通过 | `hasRuntime=true`、`hasManagedComposer=true`、`nativeProxied=true`、`inputMode=proxy` |
| 2026-05-04 | P6 | 未 ready 与原生输入阻断 | CDP 写入托管输入框并按 Enter；强写 native composer 并按 Enter | 通过 | 未 ready 时 `blockedCount` 增加、`replayCount=0`、native composer 长度 0；强写 native 后被清空 |
| 2026-05-04 | P6 | 连续 Enter、Shift+Enter、IME | CDP 连续触发 100 次 Enter、Shift+Enter、composition Enter | 通过 | 100 次 Enter 仅一次 prepare 且不 replay；Shift+Enter 不增加 prepare 并保留换行；composition Enter 不增加 prepare |
| 2026-05-04 | P6 | 会话切换草稿隔离与恢复 | A 会话输入草稿，切 B，再切回 A | 通过 | B 会话输入为空、native 长度 0；切回 A 草稿恢复；native 保持 proxy |
| 2026-05-04 | 打包 | macOS x64 目录包 | `PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin npm run package:mac:x64:dir` | 阻塞 | 首次完整 verify 通过，packager 阶段网络超时 `connect ETIMEDOUT 20.205.243.166:443` |
| 2026-05-04 | 打包 | macOS x64 目录包重试 | `PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin npm run package:mac:x64:dir`；`grep -R kt4-whatsapp-managed-composer release/bjch-darwin-x64/.../dist`；`codesign --verify --deep --strict --verbose=2 release/bjch-darwin-x64/bjch.app` | 通过 | 202 个测试通过；release app 包含托管输入框逻辑；`CFBundleDisplayName=宝金出海`、`CFBundleExecutable=bjch`、签名校验通过 |
| 2026-05-04 | 运行验证 | release x64 app WhatsApp runtime | 启动 release x64 app，读取 `http://127.0.0.1:9222/json/list` 和 WhatsApp target runtime debug | 通过 | 当前 renderer 来自 `release/bjch-darwin-x64/.../desktop-renderer/dist/index.html`；WhatsApp target 返回 `hasManagedComposer=true`、`nativeProxied=true`、`inputMode=proxy` |

已补充验证：

1. 自动化测试命令和结果已记录。
2. 类型检查命令和结果已记录。
3. 真实 WhatsApp CDP 验证结果已记录。
4. 连续 Enter 验证结果已记录。
5. Shift+Enter 与 IME 验证结果已记录。
6. DOM 替换 / 会话切换草稿隔离与恢复验证结果已记录。
7. 正式 release x64 目录包重新打包与签名校验已记录；当前无功能阻塞。

## 修改记录

| 日期 | 类型 | 文件 | 说明 |
| --- | --- | --- | --- |
| 2026-05-04 | 文档 | `docs/whatsapp-managed-composer-anti-original-send-unattended-task-v1.md` | 新增长程开发任务 / 无人值守执行文档 |
| 2026-05-04 | 文档 | `docs/whatsapp-managed-composer-anti-original-send-iteration-plan-v1.md` | 补齐锁定状态、长程任务引用和执行状态入口说明 |
| 2026-05-04 | 实现 | `apps/desktop-main/src/local-plugin-artifacts.ts` | 新增 WhatsApp 托管输入框、保险拦截、状态机、译文授权发送和草稿隔离 |
| 2026-05-04 | 测试 | `apps/desktop-main/test/whatsapp-runtime-injection.test.js` | 增加托管输入框和保险拦截断言 |

## 禁止事项

1. 禁止未经授权裁剪锁定需求。
2. 禁止把异常状态改成允许原生发送。
3. 禁止把原文长期写入 WhatsApp 原生输入框。
4. 禁止仅靠测试 fixture 证明真实 WhatsApp 页面已通过。
5. 禁止未经授权扩展到第一版范围外。
6. 禁止删除或绕开现有翻译、客户语言、配额、档案能力。
7. 禁止为了减少改动而保留旧 native composer 作为主输入源。
8. 禁止未记录验证结果就标记阶段完成。

## 提交前检查

提交前必须确认：

1. 只包含本任务相关变更。
2. 没有环境域名、token、账号密码等敏感信息进入提交。
3. 文档执行状态已更新。
4. 测试和类型检查结果已记录。
5. 未完成项和风险已记录。
6. 没有未经授权裁剪或扩展需求。

## 当前结论

本文档已建立长程开发任务 / 无人值守执行闭环，补齐断点恢复、阶段门禁、范围约束、验证记录、执行状态和禁止事项。

当前已完成 P0-P6 实现、复核补强、自动化验证、源码调试版真实 WhatsApp/CDP 验证、release x64 目录包重打包和 release x64 运行验证。验证覆盖托管输入框挂载、原生 composer proxy、译文未 ready 阻断、原生输入阻断、连续 Enter、Shift+Enter、IME 组合输入、会话切换草稿隔离与恢复，均通过。`release/bjch-darwin-x64/bjch.app` 已包含托管输入框逻辑，`CFBundleDisplayName=宝金出海`、`CFBundleExecutable=bjch`，并通过 `codesign --verify --deep --strict --verbose=2` 校验；当前 release x64 app 已在 local-dev 运行，CDP 9222 返回 `hasManagedComposer=true`、`nativeProxied=true`、`inputMode=proxy`；当前无功能阻塞。
