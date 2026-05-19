# 客户端加粉工单绑定迭代计划 V1

状态：已锁定
修订：2026-05-20 已补齐“客户端全局 WhatsApp 在线账号选择绑定”口径；本文档内旧有“当前账号 / 当前平台绑定”描述若冲突，以本修订口径为准。
创建日期：2026-05-18
适用仓库：kt4-desktop-client、kt4-contact-profile-service
客户端真实源码：local-dev:/Volumes/DataDocument/CodeSpace/bj

关联文档：
- 需求方案：`docs/desktop-valid-contact-ticket-binding-requirements-v1.md`
- 既有重粉工作台需求：`docs/desktop-duplicate-fan-list-workbench-requirements-v1.md`
- 既有重粉工作台计划：`docs/desktop-duplicate-fan-list-workbench-iteration-plan-v1.md`
- 长程执行：`docs/desktop-valid-contact-ticket-binding-unattended-task-v1.md`

## 1. 当前执行状态

当前阶段：P0 已重新锁定，长程执行文档已同步修订，待启动实现
当前执行入口：`docs/desktop-valid-contact-ticket-binding-unattended-task-v1.md`
实现状态：未开始
部署状态：未部署
阻塞项：无
最近验证：2026-05-18 已完成需求方案锁定、迭代计划锁定、长程执行文档创建与三方回链；已记录两仓库真实路径和实际验证命令。

已完成：

1. 已确认客户端真实源码位置为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 已确认重粉窗口当前仅有 `current / history` 两个 Tab。
3. 已确认客户端当前没有 valid-contact 工单列表和账号绑定 IPC。
4. 已确认 valid-contact 服务已有工单和账号绑定基础接口。
5. 历史需求文档曾锁定；2026-05-20 修订后已进入待复审状态。
6. 已创建本迭代计划文档。
7. 已补齐多仓库执行状态矩阵、实际验证命令固化门禁和服务端部署回滚门禁。
8. 历史迭代计划曾锁定；2026-05-20 修订后已进入待复审状态。
9. 已创建长程开发任务 / 无人值守执行文档。
10. 2026-05-20 已按全局 WhatsApp 账号候选绑定口径修订需求和计划，并完成复审锁定。

下一步：

1. 等待用户明确启动执行。
2. 启动后以长程执行文档为唯一执行入口。
3. 按 P0-P9 推进实现、验证、部署和记录。

执行状态更新规则：

1. 每完成一个阶段，必须更新当前阶段、已完成、下一步、阻塞项和最近验证。
2. 长程执行文档创建后，必须把当前执行入口更新为长程执行文档路径。
3. 发现需求冲突、接口不一致或权限风险时，必须先回写文档，不得自行裁剪需求。
4. 未经用户授权，不得跳过迭代计划、长程执行文档、验证记录或提交步骤。

### 1.1 多仓库执行状态矩阵

| 代码域 | 仓库 / 真实路径 | 当前分支 | 当前阶段 | 实现状态 | 验证状态 | 部署状态 | 阻塞项 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 客户端 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` | `feature/stable-conversation-row-decorations` / `d97eb28` | P0 已重新锁定，待启动 | 未开始 | 未验证 | 未打包 / 未发布 | 无 |
| valid-contact 服务 | `/data/Kt/repos/kt4-contact-profile-service` | `main` / `dac6346` | P0 已重新锁定，待启动 | 未开始 | 未验证 | 未部署 | 无 |

执行要求：

1. 长程执行开始前，必须分别记录两个仓库的当前分支、工作区状态和 HEAD。
2. 每完成一个阶段，必须按代码域分别更新实现状态、验证状态和阻塞项。
3. 服务端接口未部署或验证失败时，客户端不得标记业务闭环完成。
4. 客户端打包、运行态验证和服务端部署验证必须分别记录，不能用一个总状态替代。

## 2. 迭代目标

在客户端重粉检测模块新增 `加粉工单` Tab，让业务员可以查看可绑定的 WhatsApp 加粉工单，并在绑定时从客户端内所有已识别的 WhatsApp 在线账号中选择一个账号进行绑定。

目标闭环：

1. 用户进入重粉检测模块。
2. 切换到 `加粉工单` Tab。
3. 客户端请求服务端返回当前业务用户可见的 WhatsApp 加粉工单列表。
4. 用户点击某个工单的绑定操作。
5. 客户端打开封装 window 弹窗，加载该工单下可绑定的 WhatsApp 账号候选。
6. 用户选择一个在线且可绑定的 WhatsApp 账号。
7. 服务端完成权限、状态、账号归属、在线状态、幂等和进行中冲突校验。
8. 客户端刷新工单列表和账号候选状态，显示 `已绑定`。

## 3. 范围边界

### 3.1 本次包含

1. valid-contact 服务补齐当前业务用户可见 WhatsApp 工单列表语义。
2. valid-contact 服务补齐指定工单下 WhatsApp 账号候选列表能力。
3. valid-contact 服务补齐绑定时的团队范围、账号归属、在线状态、状态和进行中冲突校验。
4. 桌面端通信层补齐 valid-contact 工单列表、账号解析和绑定调用。
5. main / preload 补齐桌面 IPC 和 bridge。
6. renderer 重粉窗口新增 `加粉工单` Tab。
7. 无 WhatsApp 账号、无在线账号、账号未同步、无可绑定工单、绑定冲突等状态展示。
8. 绑定成功后即时刷新状态。
9. 自动化测试、类型检查、构建和必要的运行态验证。

### 3.2 本次不包含

1. 不在客户端创建加粉工单。
2. 不在客户端编辑加粉工单。
3. 不允许客户端手动输入任意 `platformAccountId` 或手机号绕过候选列表绑定。
4. 本期不处理 Telegram 或其它社交平台绑定，但保留 `platform` 扩展点。
5. 不修改现有重粉检测判定逻辑。
6. 不改变工单创建、统计、加粉结果归属事实源模型。
7. 不修改翻译、发送、风控、客户档案、客服反馈、代理等无关链路。
8. 不做祖先多级单位工单展示。
9. 不做平台级、跨机构、同级、下级、自建工单展示。
10. 不做后台 UI 调整，除非实现中发现服务端契约必须同步后台文档说明。

## 4. 建议落点

### 4.1 kt4-contact-profile-service

服务端：

1. `internal/domain/validcontact/model.go`
2. `internal/service/validcontact/*.go`
3. `internal/repository/validcontact/store.go`
4. `internal/transport/http/valid_contact.go`
5. 相关 migration 或 schema 初始化位置，以现有仓库实际结构为准。
6. 相关服务端测试。

需补齐能力：

1. `GET /api/v1/valid-contact/tickets?scope=bindable-by-current-user&platform=whatsapp`
2. `GET /api/v1/valid-contact/tickets/{ticketId}/platform-account-candidates?platform=whatsapp`
3. `POST /api/v1/valid-contact/tickets/{ticketId}/accounts` 的幂等、权限、在线状态、状态和冲突校验补强。

### 4.2 kt4-desktop-client

contracts / communication：

1. `packages/contracts/src/*`
2. `packages/communication/src/*`

main / preload：

1. `apps/desktop-main/src/index.ts`
2. 如复杂度需要，新增 `apps/desktop-main/src/valid-contact-runtime.ts`
3. `apps/desktop-preload/src/index.ts`

renderer：

1. `apps/desktop-renderer/src/DuplicateFanDetectionWindowApp.tsx`
2. `apps/desktop-renderer/src/styles.css`
3. 多语言文案所在位置按现有重粉窗口写法补齐。

## 5. 阶段计划

### P0. 文档冻结与前置确认

任务：

1. 审阅并锁定本迭代计划。
2. 创建长程开发任务 / 无人值守执行文档。
3. 回链需求、计划和长程执行文档。
4. 确认本次涉及客户端与 valid-contact 服务两个代码域。
5. 记录客户端与 valid-contact 服务的实际仓库路径、分支、HEAD 和工作区状态。
6. 读取两个仓库的脚本配置，固化本次实际验证命令。

门禁：

1. 未锁定本计划前不得实现。
2. 未创建长程执行文档前不得实现。
3. 不允许把服务端契约缺口转移给客户端猜测。

验证：

1. 文档路径存在。
2. 需求、计划、长程执行互相引用完整。
3. 多仓库执行状态矩阵已更新。
4. 实际验证命令已记录，不能只保留建议命令。

### P1. 服务端契约盘点与状态映射

任务：

1. 盘点 valid-contact 真实工单状态枚举。
2. 对齐文档状态：`draft / receiving / paused / closed / cancelled / completed / expired`。
3. 若真实枚举不同，补一张映射表并回写需求或计划。
4. 盘点平台账号事实表、客户端运行态账号快照和账号候选查询能力。
5. 盘点当前业务用户、工单所属团队、子团队授权范围在当前 principal / scope 中的可用字段。

门禁：

1. 未明确真实状态枚举，不得实现列表过滤。
2. 未明确当前业务用户可见工单范围和团队授权取值，不得实现 `bindable-by-current-user`。
3. 未明确平台账号唯一键和候选账号来源，不得实现账号选择弹窗。

验证：

1. 单元测试或表驱动测试覆盖状态映射。
2. 代码注释或文档记录当前业务用户可见工单范围、团队授权和子团队展开规则的取值来源。

### P2. 服务端账号候选能力

任务：

1. 新增或扩展指定工单下 WhatsApp 账号候选查询类型。
2. 接收 `ticketId / platform=whatsapp`。
3. 汇总客户端运行态账号快照和服务端平台账号主档。
4. 返回候选账号 `platformAccountId / displayName / phone / onlineStatus / lastOnlineAt / teamName / employeeName / bindable / unavailableReason`。
5. 完整手机号仅用于内部计算，renderer 展示必须脱敏。
6. 无候选返回空列表，不按异常处理。
7. 在线且可绑定账号排在前面。

门禁：

1. 不允许客户端或服务端把手机号直接当作 `platformAccountId`。
2. 不允许客户端手动输入候选账号之外的账号 ID。
3. 不允许返回当前业务用户无权操作的账号。
4. 不允许 UI 展示完整手机号。

验证：

1. 候选列表为空时返回空列表并展示空状态。
2. 多个 WhatsApp 账号候选可正常返回。
3. 在线账号排在前面且可绑定账号可操作。
4. 离线账号展示但禁用绑定。
5. 越权账号不返回或返回为不可绑定。
6. 所有手机号展示均脱敏。

### P3. 服务端当前业务用户可绑定工单列表

任务：

1. 扩展工单列表查询支持 `scope=bindable-by-current-user`。
2. 强制 `platform=whatsapp`。
3. 不要求携带当前账号 `platformAccountId`。
4. 服务端基于当前 principal、工单所属团队和子团队授权过滤可见工单。
5. 过滤已过期、关闭、取消、完成工单。
6. 只返回 `draft / receiving / paused` 且当前业务用户可绑定的工单。
7. 返回工单摘要、已绑定账号数、剩余容量、`canBind / disabledReason`。

门禁：

1. 过滤必须在服务端完成。
2. 不允许返回同级、下级、自建、平台级、跨机构工单。
3. 不允许客户端本地推断团队授权范围。

验证：

1. 当前业务用户授权范围内工单可见。
2. 当前业务用户无权限工单不可见。
3. 非 WhatsApp 工单不可见。
4. 已过期和结束类工单不可见。
5. 工单所属团队和子团队授权范围由服务端计算。
6. 已有账号绑定的工单展示绑定数量，账号级 `已绑定` 在账号候选弹窗中展示。

### P4. 服务端绑定校验补强

任务：

1. 绑定接口校验工单属于当前业务用户可见且可绑定范围。
2. 校验状态属于 `draft / receiving / paused`。
3. 校验 `platformAccountId` 来自账号候选列表且属于当前业务用户可操作 WhatsApp 账号。
4. 校验账号在线状态和可绑定状态。
5. 已绑定时幂等返回成功。
6. `receiving` 工单绑定时检查同账号是否已绑定其它 `receiving` 工单。
7. 冲突时返回明确业务错误。
8. 记录绑定审计日志。

门禁：

1. 不允许越权绑定。
2. 不允许绑定已过期或结束工单。
3. 不允许同账号同时绑定多个 `receiving` 工单。
4. 不允许重复生成绑定记录。

验证：

1. 正常绑定成功。
2. 重复绑定幂等。
3. 越权绑定失败。
4. 过期工单绑定失败。
5. 进行中冲突失败。
6. 审计记录存在。

### P5. 桌面通信层与 IPC

任务：

1. 新增或扩展 contracts 类型。
2. 新增 valid-contact communication client。
3. main 层创建 runtime，复用现有 auth context 和服务配置能力。
4. preload 暴露：
   - `listBindableValidContactTickets`
   - `listValidContactPlatformAccountCandidates`
   - `bindSelectedValidContactPlatformAccountToTicket`
5. 统一错误归一化，避免 renderer 展示技术错误。

门禁：

1. renderer 不直接请求后端 URL。
2. preload 不泄露 token。
3. main 层必须复用现有鉴权上下文。
4. 没有服务端配置时要返回可理解的未配置状态。

验证：

1. contracts type-check 通过。
2. communication 单测或调用级测试通过。
3. main / preload type-check 通过。

### P6. 重粉窗口 `加粉工单` Tab

任务：

1. `WorkbenchTab` 增加 `tickets` 或等价值。
2. Tabs 增加 `加粉工单`。
3. 进入 Tab 时直接请求当前业务用户可见 WhatsApp 工单列表，不依赖当前平台。
4. 顶部显示工单数量和可绑定在线 WhatsApp 账号数量，不显示当前账号。
5. 列表展示工单名称、工单编号、状态、统计维度、有效期、绑定状态、操作。
6. 点击绑定打开账号选择 window 弹窗。
7. 账号弹窗支持候选账号列表、在线状态、手机号脱敏、loading、disabled、成功刷新。
8. 空状态、无在线账号、账号未同步、冲突和网络失败都有简短文案。
9. 视觉风格沿用现有重粉窗口，采用紧凑表格，不使用大卡片。

门禁：

1. 不允许影响 `当前检测` 和 `历史检测`。
2. 当前主窗口处于 Telegram 或未选平台时，不得影响 WhatsApp 工单列表和账号候选。
3. 未从候选账号列表选中 `platformAccountId` 不提交绑定。
4. 不允许用户手动输入 `platformAccountId`。
5. UI 不允许展示完整 WhatsApp 手机号。

验证：

1. Tab 可见。
2. 当前主窗口不在 WhatsApp 也可加载工单列表。
3. 绑定时打开账号选择弹窗。
4. 无在线账号或账号未同步显示提示。
5. 绑定成功后账号候选和工单列表状态即时刷新。
6. 现有重粉导入、检测、历史不回归。

### P7. 多语言、文案和体验收口

任务：

1. 补齐 `加粉工单`、`绑定`、`已绑定`、空状态和错误状态文案。
2. 使用 Message 展示操作结果。
3. 错误文案不出现接口名、权限码、堆栈。
4. loading 状态不挤压布局。
5. 表格在窗口最小宽度下可用。

门禁：

1. 不允许只写中文和英文而遗漏当前多语言体系要求。
2. 不允许使用长段说明文案占据主界面。
3. 不允许技术错误直出。

验证：

1. 中文界面文案正确。
2. 英文及其它语言至少不回落为技术错误。
3. 窗口最小尺寸下表格和按钮不遮挡。

### P8. 自动化验证与运行态验收

任务：

1. valid-contact 服务执行 Go 测试。
2. desktop client 执行类型检查和构建。
3. 实现前必须读取服务端仓库测试脚本和客户端 `package.json`，把实际验证命令写入长程执行文档。
4. 针对新增 communication / contracts 执行单测或等价验证。
5. 使用 CDP 或运行态窗口验证 UI 基本流程。
6. 验证现有重粉当前检测 / 历史检测不受影响。

门禁：

1. 服务端测试不通过不得进入客户端体验验证。
2. 客户端 type-check / build 不通过不得交付。
3. 未记录实际验证命令不得标记 P8 通过。
4. 未完成现有重粉回归不得标记完成。

验证命令建议：

服务端：

```bash
go test ./...
```

客户端：

```bash
npm run type-check:apps
npm run build:apps
```

如仓库实际脚本不同，以 `package.json` 为准。

### P9. 部署与体验验证

任务：

1. 部署 `kt4-contact-profile-service` 到目标环境。
2. 记录部署版本、部署时间、部署目标和回滚方式。
3. 重启或刷新客户端开发环境。
4. 使用真实 WhatsApp 登录端口验证列表和绑定流程。
5. 验证后台工单详情能看到绑定账号。
6. 记录验证结果。

门禁：

1. 未部署服务端契约不得声称客户端流程完成。
2. 未记录服务端回滚方式不得进入正式交付。
3. 未验证真实 WhatsApp 账号候选列表和选择绑定不得声称闭环完成。
4. 未验证后台绑定结果不得声称业务闭环完成。
5. 若服务端部署后新增接口异常，必须回滚服务端或关闭客户端入口，不允许保留半可用状态。

验证：

1. 客户端可看到当前业务用户授权范围内 WhatsApp 工单。
2. 绑定时弹出账号选择 window 弹窗。
3. 弹窗中 WhatsApp 账号手机号脱敏展示。
4. 选择在线可绑定账号后客户端显示 `已绑定`。
5. 后台工单账号列表出现用户选择绑定的 WhatsApp 账号。
6. 重复绑定不新增重复记录。
7. 回滚或入口关闭预案已记录。

## 6. 数据与权限策略

1. `platformAccountId` 必须来自服务端账号候选列表。
2. `bindable-by-current-user` 必须由服务端基于当前 principal、工单团队和子团队授权范围过滤。
3. 绑定接口必须再次校验工单范围和账号归属。
4. 客户端仅做展示、触发和刷新，不做组织权限判断事实源。
5. 所有绑定写操作必须有审计记录。

## 7. 对现有功能影响评估

预期无破坏性影响：

1. `当前检测` 和 `历史检测` Tab 不改业务语义。
2. 批量重粉检测接口不改。
3. WhatsApp 客户列表重粉图标不改。
4. Telegram 不参与本需求。
5. 翻译、发送、风控、客户档案、客服反馈、代理不参与本需求。

需要回归验证：

1. 重粉窗口打开和关闭。
2. 当前检测导入、检测、复制、清空。
3. 历史检测查看、恢复、删除。
4. WhatsApp 账号候选列表、在线 / 离线状态和脱敏展示。
5. 后端 valid-contact 既有工单创建、列表、详情、账号绑定接口。

## 8. 质量门槛

1. 需求文档已重新锁定。
2. 迭代计划已重新锁定。
3. 长程执行文档已创建并回链。
4. 多仓库执行状态矩阵已按阶段更新。
5. 实际验证命令已记录。
6. 服务端新增接口有测试覆盖。
7. 服务端权限、状态、冲突、幂等有测试覆盖。
8. 客户端 contracts / communication / main / preload / renderer 类型检查通过。
9. 客户端构建通过。
10. 现有重粉工作台回归通过。
11. 运行态至少完成一次 WhatsApp 已登录绑定流程验证。
12. 验证记录写入长程执行文档。

## 9. 风险与缓解

1. 账号候选快照不完整：通过客户端运行态快照刷新和服务端主档兜底，空候选时明确提示。
2. 当前业务用户可见范围过滤口径错误：通过服务端测试覆盖授权团队、子团队、无权限团队和非 WhatsApp 样例。
3. 同账号多进行中工单冲突：通过服务端唯一进行中绑定规则兜底。
4. 客户端状态过期：账号切换、端口切换、窗口聚焦时刷新列表。
5. 后端枚举不一致：P1 阶段先补状态映射表，再实现。
6. valid-contact 服务未部署：P9 阶段明确服务端部署为闭环门禁。
7. 服务端部署半可用：部署前记录回滚方式；验证失败时回滚或关闭客户端入口。

## 10. 交付物

1. 服务端接口和校验补强。
2. 客户端 contracts / communication / IPC / bridge。
3. 重粉检测窗口 `加粉工单` Tab。
4. 自动化测试和构建验证记录。
5. 多仓库执行状态和实际验证命令记录。
6. 服务端部署和回滚记录。
7. 长程执行文档中的阶段记录和验收记录。

## 11. 计划审阅结论

本计划已按全局 WhatsApp 账号候选绑定口径补齐并通过复审，后续执行以 `docs/desktop-valid-contact-ticket-binding-unattended-task-v1.md` 为入口。锁定依据：

1. 是否与修订后的需求方案一致。
2. 是否可接力执行。
3. 是否对现有功能无破坏性。
4. 是否范围在预期内。
5. 是否明确质量验收门槛。
6. 是否补齐执行状态与入口。
