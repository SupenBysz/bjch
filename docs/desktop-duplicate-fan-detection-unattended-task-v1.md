# 客户端重粉检测长程开发任务/无人值守执行 V1

状态：P3 进行中
创建日期：2026-05-06
最近更新日期：2026-05-06

锁定需求方案：`docs/desktop-duplicate-fan-detection-requirements-v1.md`
锁定迭代计划：`docs/desktop-duplicate-fan-detection-iteration-plan-v1.md`
后端实施交接：`docs/desktop-duplicate-fan-backend-contract-handoff-v1.md`

## 执行目标

按已锁定方案完成客户端“重粉检测”能力首版交付，确保：

1. 顶部导航新增“重粉检测”入口，位置在反馈前面。
2. 重粉检测以独立 `window` 子窗口承载，并复用桌面窗口主题、聚焦和单实例规范。
3. 当前会话检测仅覆盖 WhatsApp、Telegram。
4. 手动检测支持锁定的最小必要字段组合。
5. 结果展示可解释，明确区分：
   - 命中依据
   - 置信等级
   - 档案状态
   - 判定状态
   - 访问状态
6. 处理动作闭环成立：
   - 查看
   - 跳转或降级查看
   - 确认重复
   - 忽略
   - 备注
7. 客户端不伪造判重真值，正式结果以统一检测服务为准。

本文件用于长程开发、无人值守执行、断点恢复和后续 AI / 人工接力。任何接力者必须先读本文件，再读锁定需求方案和锁定迭代计划，不得凭记忆、自行裁剪或扩大范围。

## 执行入口

无人值守或断点恢复时，必须先读：

1. 本文档
2. `docs/desktop-duplicate-fan-detection-requirements-v1.md`
3. `docs/desktop-duplicate-fan-detection-iteration-plan-v1.md`
4. `git status --short`

桌面客户端最新工作集以 `local-dev` 为准：

```text
local-dev:/Volumes/DataDocument/CodeSpace/bj
```

本地 `/data/Kt/repos/kt4-desktop-client` 仅作为当前操作副本。实现前必须确认：

1. `local-dev` 工作集存在。
2. 当前改动已同步到 `local-dev`，或明确以本地副本为临时操作区并在阶段结束后回写。

## Execution Status

当前阶段：`P3 进行中`

当前执行入口：本文件。

已完成：

1. 需求方案已锁定。
2. 迭代计划已锁定。
3. 已完成需求审阅与计划审阅。
4. 已明确平台支持范围只覆盖 WhatsApp、Telegram。
5. 已明确最小必要字段规则、动作作用域、跳转降级规则和服务依赖边界。
6. 本长程开发任务/无人值守执行文档已创建。
7. 需求方案、迭代计划与本文件已完成回链。
8. 已确认正式检测服务仓位当前应落在 `kt4-contact-profile-service` 的 `valid-contact / duplicate-contacts` lane。
9. 已确认现有正式公开入口为 `POST /api/v1/duplicate-contacts/check`，并存在 `POST /api/v1/valid-contact/duplicate-contacts/check` 兼容入口。
10. 已冻结客户端侧目标契约文件：`packages/contracts/src/duplicate-fan.ts`。
11. 已冻结客户端侧服务封装入口：`packages/communication/src/duplicate-fan-client.ts`。
12. 已完成 preload bridge 与 `desktop-main` IPC 打开入口设计：`openDuplicateFanDetectionWindow`。
13. 已完成 duplicate fan child window 路由、主题同步和单实例聚焦逻辑。
14. 已新增 `apps/desktop-renderer/src/DuplicateFanDetectionWindowApp.tsx`，落地重粉检测窗口空壳页面。
15. 已将顶部导航“重粉检测”入口接到主工作区，位置位于反馈前面。
16. 已修正 `App.tsx` 中既有 support 预览 bridge 返回类型，恢复 `@kt4/desktop-renderer` 包级 type-check 门禁。
17. 已完成 P3 首轮表单壳体：当前会话检测 / 手动检测双模式、邮箱输入、最小必要字段禁用态、服务未就绪说明。
18. 已将当前工作区上下文带入 duplicate fan child window，并锁定 WhatsApp / Telegram 双平台上下文来源。
19. 已补齐 P3 第二步：无可用会话上下文时自动回落到手动模式，并为正式结果区、异常态和降级态落地窗口内真实承载位。
20. 已新增后端实施交接文档，明确旧 UID 预检工具与桌面端重粉检测不是同一逻辑，要求后端复用服务域但新增正式契约。

下一步：

1. 继续 P3：补齐查询失败态的细分表现，确认查询前空态和服务未就绪态的文案与交互是否还需压缩。
2. 在不伪造检测结果的前提下，为后续 P4 的结果展示和处理动作预留真实结构，不提前接假数据。
3. 同步跟进服务端是否接受并实现冻结后的正式契约扩展。
4. 将后端实施交接文档同步给服务 owner，并按交接文档确认正式接口路径与落库策略。

阻塞项：

1. 现有 `duplicate-contacts/check` 只支持 `items[].contactUid`，未落地冻结后的 `平台 + username`、`手机号`、`邮箱` 正式检测输入。
2. 现有 `duplicate-contacts/check` 未落地冻结后的候选对象列表、命中依据、置信等级、档案状态、判定状态、访问状态。
3. 冻结后的 `confirm_duplicate / ignore / add_note` 动作契约尚未在服务端实现。

最近一次验证：

1. 2026-05-06 已确认反馈窗口 child window 模式可复用。
2. 2026-05-06 已确认旧 contact-profile 文档曾明确排除重粉检测，需要新建独立 lane 承接。
3. 2026-05-06 已确认客户端不得以本地缓存模糊命中替代正式服务结果。
4. 2026-05-06 已确认需求与计划中的平台支持范围统一为 WhatsApp、Telegram。
5. 2026-05-06 已确认 `kt4-contact-profile-service/internal/transport/http/valid_contact.go` 已公开 `POST /api/v1/duplicate-contacts/check`。
6. 2026-05-06 已确认 `kt4-contact-profile-service/internal/domain/validcontact/model.go` 中 `DuplicateContactCheckRequest` 当前只接受 `items[].contactUid`。
7. 2026-05-06 已确认 `kt4-contact-profile-service/internal/service/validcontact/service.go` 当前只做 UID 归一化、批内重复、已有联系人重复、保护期命中判断，不提供锁定需求所需的候选详情或动作回写。
8. 2026-05-06 已新增 `packages/contracts/src/duplicate-fan.ts`，冻结桌面端重粉检测 v1 的目标请求/响应/动作契约。
9. 2026-05-06 已新增 `packages/communication/src/duplicate-fan-client.ts`，冻结客户端到 `kt4-contact-profile-service` 的目标服务封装入口。
10. 2026-05-06 已在 `local-dev` 顺序验证 `npm run build -w @kt4/contracts`、`npm run type-check -w @kt4/communication` 通过。
11. 2026-05-06 已在 `local-dev` 完成 duplicate fan child window 路由、空壳页面、preload bridge、`desktop-main` IPC 和主题同步接线。
12. 2026-05-06 已在 `local-dev` 顺序验证 `npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main` 通过。
13. 2026-05-06 已在 `local-dev` 对本轮 6 个文件执行 `git diff --check` 通过。
14. 2026-05-06 已通过 `App.tsx` 中既有 support 预览 bridge 返回类型修正，恢复 `@kt4/desktop-renderer` 包级 type-check。
15. 2026-05-06 已将顶部导航“重粉检测”入口接到主工作区，位置位于反馈前面，当前窗口打开链路改由真实 IPC 驱动。
16. 2026-05-06 已在 `local-dev` 顺序验证 `npm run type-check -w @kt4/desktop-renderer` 通过。
17. 2026-05-06 已在 `local-dev` 落地 P3 首轮表单壳体：当前会话上下文自动带入、手动检测、邮箱输入、最小必要字段禁用态与服务未就绪提示。
18. 2026-05-06 已在 `local-dev` 顺序验证 `npm run type-check -w @kt4/desktop-renderer`、`npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main` 通过。
19. 2026-05-07 已在 `local-dev` 落地 P3 第二步：无上下文自动切到手动检测、结果区骨架、异常与降级承载位。
20. 2026-05-07 已新增后端实施交接文档，冻结“复用服务域、独立新增桌面端正式契约、保留旧 UID 预检接口不动”的交接结论。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断恢复时必须先读本节，再读需求方案和迭代计划。
3. 如发现代码事实、服务契约或环境与锁定方案不一致，必须先记录阻塞，不得自行裁剪需求。
4. 每次验证都必须补齐到本文件 `全流程验证归档记录`。

## 断点恢复机制

接力或中断恢复时必须按以下顺序执行：

1. 读取本文件的 `Execution Status`、`阶段状态表`、`全流程验证归档记录`、`阻塞记录`。
2. 读取锁定需求方案，确认业务边界、平台范围、字段规则没有变化。
3. 读取锁定迭代计划，确认当前阶段、门禁、验证项和依赖关系。
4. 执行 `git status --short`，识别当前工作树是否存在未提交改动。
5. 检查 `local-dev` 工作集路径和当前分支/提交状态。
6. 从当前阶段继续，不得跳阶段，不得跳过门禁。

恢复完成后必须同步更新：

1. 本文件 `Execution Status`
2. 本文件 `阶段状态表`
3. 本文件 `全流程验证归档记录`
4. 迭代计划文档 `Execution Status`

## 业务范围刚性约束

必须实现：

1. 顶部导航新增“重粉检测”入口，位于反馈前面。
2. 独立 `window` 子窗口。
3. 当前会话检测仅覆盖 WhatsApp、Telegram。
4. 手动检测支持：
   - `平台 + 外部 UID`
   - `平台 + username`
   - `手机号`
   - `邮箱`
5. 结果展示必须包含：
   - 候选对象
   - 命中依据
   - 置信等级
   - 所属业务员 / 账号
   - 最近联系时间
   - 档案状态
   - 判定状态
   - 访问状态
6. 动作作用域必须锁定为 `sourceTarget` 与 `candidateTarget` 的一条关系记录。
7. 跳转动作必须支持：
   - 直接跳会话
   - 降级看档案
   - 降级看摘要
   - 受限提示
8. 正式判重结果必须来自统一检测服务。

禁止实现：

1. 自动合并。
2. 平台页注入 UI。
3. 其它社交平台接线。
4. 本地模糊命中冒充正式结果。
5. 把“确认重复 / 忽略”写成客户主档案全局状态。
6. 跨机构默认开放查询。
7. 扩展到翻译、风控、反馈、配额等无关模块。

未经用户明确授权，不得裁剪以下核心闭环：

1. 平台范围：WhatsApp、Telegram 双平台。
2. 当前会话检测 + 手动检测双场景。
3. 结果可解释性。
4. 动作作用域约束。
5. 跳转降级规则。
6. 服务端真值依赖。
7. 真实运行态验收。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 | 验证记录 |
| --- | --- | --- | --- | --- |
| P0 业务定义与依赖冻结 | 已完成 | 冻结服务端仓位、接口 owner、字段规则、动作作用域、跳转降级规则 | 未冻结前不得进入窗口或协议实现 | 2026-05-06：已冻结 `kt4-contact-profile-service` 为当前正式服务仓位，并冻结客户端目标契约扩展范围 |
| P1 协议与桥接设计 | 已完成 | 冻结请求/响应/动作/bridge/IPC 契约 | 不得缺少 `decisionScope`、`decisionStatus`、`accessMode` | 2026-05-06：请求/响应/动作契约、服务封装、preload bridge、desktop-main IPC、窗口打开参数与主题同步已落地 |
| P2 顶部入口与子窗口壳体 | 已完成 | 完成顶部入口、child window、主题跟随、单实例 | 不得做成 modal 或平台页注入 | 2026-05-06：顶部入口、child window 空壳、主题同步、单实例与包级 type-check 已收口 |
| P3 检测表单与来源切换 | 进行中 | 完成当前会话检测、手动检测、邮箱输入和提交规则 | 昵称/姓名不得单独正式提交 | 2026-05-07：已补齐无上下文自动回落、结果区骨架与异常承载位，待继续细化查询失败态和交互压缩 |
| P4 结果展示与处理动作 | 待开始 | 完成结果展示、状态拆分、动作回写、访问降级 | 不得混淆档案状态与判定状态 | 待补 |
| P5 记录、追溯与失败保护 | 待开始 | 完成记录归档、失败保护、动作作用域追溯 | 不得无记录或以本地猜测兜底 | 待补 |
| P6 桌面端真实运行态验收 | 待开始 | 在 `local-dev` 完成 WA/TG、手动检测、降级场景、异常态验证 | 未完成服务端正式联调不得通过 | 待补 |

状态枚举只能使用：`待开始`、`进行中`、`阻塞`、`待验证`、`已完成`。

## 各阶段强制门禁

### P0 门禁

1. 必须明确“重粉检测”不是消息 dedupe。
2. 必须冻结服务端仓位、接口 owner 和联调责任边界。
3. 必须冻结最小必要字段规则。
4. 必须冻结动作作用域和跳转降级规则。
5. 未冻结前不得进入实现。

### P1 门禁

1. 检测查询和处理动作不得塞进同一个不可扩展接口。
2. 请求 / 响应必须是结构化结果，不得只返回拼接文案。
3. 必须显式包含 `decisionScope`、`decisionStatus`、`accessMode`。
4. 必须定义错误态、权限态、受限态、超时态。

### P2 门禁

1. 入口必须位于反馈前面。
2. 必须是独立 child window，不得是平台页注入或主工作区 modal。
3. 同一时刻只允许一个重粉检测窗口实例。
4. 主题跟随必须与反馈窗口规则一致。

### P3 门禁

1. 当前会话检测只覆盖 WhatsApp、Telegram。
2. 手动检测必须包含邮箱输入项。
3. 昵称 / 姓名 / 备注名 / 会话标题不得单独作为正式查询提交。
4. 最小必要字段规则必须和按钮禁用态一致。

### P4 门禁

1. 必须展示命中依据与置信等级。
2. 必须拆开展示“档案状态”和“判定状态”。
3. 不得把“确认重复 / 忽略”做成超出当前关系的全局动作。
4. 对不可跳转对象不得显示伪跳转入口。
5. 必须支持会话 / 档案 / 摘要 / 受限四种访问表现。

### P5 门禁

1. 处理动作必须可追溯。
2. 动作作用域必须可追溯。
3. 失败时不得回退为本地猜测结果。
4. 失败不得影响主工作区。

### P6 门禁

1. 必须在 `local-dev` 真实运行态验证。
2. 必须验证 WhatsApp 和 Telegram 两个平台。
3. 必须验证当前会话检测、手动检测、邮箱场景、不可跳转降级、错误态、权限态。
4. 未完成服务端正式联调，不得把 mock 结果当验收。

## 全流程验证归档记录

每次验证必须新增记录，不得覆盖历史记录。

| 日期 | 阶段 | 验证项 | 命令或方式 | 结果 | 证据/备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-06 | 文档锁定 | 需求方案审阅与修订 | 文档审阅 | 通过 | 已锁定平台范围、字段规则、动作作用域、跳转降级 |
| 2026-05-06 | 文档锁定 | 迭代计划审阅与修订 | 文档审阅 | 通过 | 已补服务依赖模型、阶段门禁、执行入口 |
| 2026-05-06 | 文档锁定 | 长程执行文档与回链 | 文档检查 | 通过 | 需求方案、迭代计划、本文件已建立相互引用 |
| 2026-05-06 | P0 | 冻结正式服务仓位 | 代码检索 + API 文档核对 | 通过 | 已定位到 `kt4-contact-profile-service` 的 `duplicate-contacts` lane |
| 2026-05-06 | P0 | 冻结桌面端目标契约扩展范围 | 契约落地 + 服务封装落地 | 通过 | 已新增 `packages/contracts/src/duplicate-fan.ts` 与 `packages/communication/src/duplicate-fan-client.ts` |
| 2026-05-06 | P1 | 契约层类型校验 | `local-dev` 顺序执行 build/type-check | 通过 | `npm run build -w @kt4/contracts`、`npm run type-check -w @kt4/communication` |
| 2026-05-06 | P1 | preload / main bridge 校验 | `local-dev` 顺序执行 type-check | 通过 | `npm run type-check -w @kt4/desktop-preload`、`npm run type-check -w @kt4/desktop-main` |
| 2026-05-06 | P2 | child window 空壳与路由接线 | 代码落地 + `git diff --check` | 通过 | duplicate fan 窗口路由、主题同步、单实例已落地；本轮文件 diff 检查通过 |
| 2026-05-06 | P2 | 顶部导航入口接线 | 代码落地 | 通过 | 顶部导航“重粉检测”入口已接到反馈前面，点击走 `openDuplicateFanDetectionWindow` IPC |
| 2026-05-06 | P2 | renderer 包级验收门禁 | `npm run type-check -w @kt4/desktop-renderer` | 通过 | 已修正 `App.tsx` 中既有 support 预览 bridge 返回类型，包级 type-check 恢复通过 |
| 2026-05-06 | P3 | 表单壳体与来源切换 | `local-dev` 代码接线 + type-check | 通过 | 已完成当前会话 / 手动模式切换、邮箱输入、最小必要字段禁用态和服务未就绪提示 |

## 建议验证命令

进入实现阶段后，至少执行以下命令或同等级校验：

```bash
git status --short
```

如引入客户端代码改动，还必须按实际改动范围补齐：

1. 类型检查
2. 构建检查
3. 运行态 smoke
4. `local-dev` 实机验收

具体命令以实现阶段触达的仓内脚本为准，但不得降低质量门槛。

## 阻塞记录

1. 2026-05-06
2. 所在阶段：P0
3. 阻塞现象：当前正式服务仓位与桌面端目标契约已冻结，但服务端仍停留在 UID 级预检语义，尚未实现冻结后的正式扩展契约。
4. 已验证事实：
   - 客户端需求与计划已锁定。
   - 客户端不能以本地缓存猜测结果替代正式结果。
   - 当前正式公开接口为 `POST /api/v1/duplicate-contacts/check`。
   - 客户端目标契约已冻结到 `packages/contracts/src/duplicate-fan.ts`。
   - 客户端目标服务封装已冻结到 `packages/communication/src/duplicate-fan-client.ts`。
   - 服务端当前仍只支持 `items[].contactUid` 和 UID 级可计数结果。
   - 服务端当前仍未提供“确认重复 / 忽略 / 备注”动作契约。
5. 是否影响范围锁定：否，不影响范围锁定，但会阻塞 P0 完成和后续实现启动。
6. 需要用户授权或外部条件：需要服务端补齐正式契约，或明确允许新增服务端契约扩展任务后，客户端才能继续进入实现阶段。

## 禁止未经授权裁剪变更需求

1. 不得因为服务端未就绪而把正式结果改成本地猜测结果。
2. 不得因为实现复杂度取消任一已锁定平台支持。
3. 不得因为实现复杂度删除邮箱输入场景。
4. 不得因为实现复杂度取消档案状态 / 判定状态拆分展示。
5. 不得因为实现复杂度把动作作用域扩大为客户全局状态。
6. 不得跳过真实运行态验收。
7. 不得顺手修改无关功能或扩大到其它社交平台。

如需变更范围，必须先回到需求方案和迭代计划，经用户重新锁定后再执行。

## 执行安全要求

1. 开始前必须记录 `git status --short`。
2. 不得回滚无关用户改动。
3. 不得使用破坏性 git 命令。
4. 不得覆盖 `local-dev` 工作集中的用户未提交改动。
5. 不得引入与本需求无关的重构。
6. 不得将部署、提交、推送视为默认动作。

## 完成定义

只有同时满足以下条件，才可标记本任务完成：

1. P0 到 P6 全部完成。
2. 锁定需求方案、锁定迭代计划、本文件三者记录一致。
3. 所有强制门禁均通过。
4. 全流程验证归档完整。
5. 未验证项与阻塞项已清零，或已由用户明确接受。
6. 未发生未经授权裁剪需求。
7. 未发生超范围改动。

## 当前待办

当前处于 `P1 进行中`。

下一步必须先完成：

1. 补齐 preload bridge 与 desktop-main IPC 入口。
2. 冻结 duplicate fan 子窗口打开参数、主题同步和单实例规范。
3. 服务端未实现扩展契约前，不暴露半成品用户入口。
