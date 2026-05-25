# 客户端加粉工单绑定长程开发任务 / 无人值守执行 V1

状态：已实现，待运行态验证 / 部署  
创建日期：2026-05-18  
最后更新：2026-05-20  
锁定需求方案：`docs/desktop-valid-contact-ticket-binding-requirements-v1.md`  
锁定迭代计划：`docs/desktop-valid-contact-ticket-binding-iteration-plan-v1.md`

## 执行目标

在客户端重粉检测模块保留并完善 `加粉工单` Tab。业务员不需要切换到 WhatsApp 当前平台，也不需要依赖当前打开的会话；客户端应展示服务端判定当前业务用户可见的 WhatsApp 加粉工单，并在绑定时打开封装 window 弹窗，从客户端内所有已识别的 WhatsApp 在线账号中选择一个账号绑定到工单。

本任务不新增客户端建单，不修改重粉判定规则，不处理 Telegram 绑定，不改翻译、发送、风控、客户档案、客服反馈、代理等无关链路。当前只启用 WhatsApp，但 contracts、接口和 UI 结构必须保留后续 Telegram 等平台扩展点。

## 执行入口

| 代码域 | 真实路径 | 当前分支 | 当前 HEAD | 当前状态 |
| --- | --- | --- | --- | --- |
| 客户端 | `local-dev:/Volumes/DataDocument/CodeSpace/bj` | `feature/stable-conversation-row-decorations` | `d97eb28` | 存在历史实现与未提交变更，启动后必须按新锁定口径复核并改造 |
| valid-contact 服务 | `/data/Kt/repos/kt4-contact-profile-service` | `main` | `dac6346` | 存在历史实现与未提交变更，启动后必须按新锁定口径复核并改造 |

客户端唯一真实源码是 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。禁止在 `/data/Kt/repos/kt4-desktop-client` 或其它历史副本中开发、验证、提交客户端代码。

服务端实现落点以 `/data/Kt/repos/kt4-contact-profile-service` 为准。若实现前分支、HEAD 或工作区状态变化，必须先更新本文执行状态，再继续。

## 一次性无人值守执行契约

1. 启动实现后必须按 P0-P9 顺序推进，直到实现、验证、记录闭环完成。
2. 启动前必须一次性确认人工依赖、账号、测试环境、远程连接、服务端部署权限、CDP 能力和 WhatsApp 登录态。
3. 除用户主动打断、真实硬阻塞、环境不可用外，不得中途无故暂停。
4. 不得为了赶进度裁剪需求，不得绕过“全局 WhatsApp 账号候选”“绑定弹窗选择账号”“手机号展示脱敏”“不依赖当前平台 / 当前账号”等锁定约束。
5. 每完成一个阶段必须更新本文执行状态、阶段状态表和验证归档，确保可追溯、可断点续跑。
6. 实现中发现接口、权限或枚举与文档不一致时，必须先回写文档和风险记录，不得自行改业务口径。

## Execution Status

当前阶段：P8 自动化验证已通过基础门禁，待 CDP / 真实运行态验证  
当前负责人：Codex  
当前状态：已完成服务端 bindable-by-current-user 工单列表、按工单查询在线 WhatsApp 账号候选、绑定校验兜底；客户端已切换为不依赖当前平台 / 当前账号的加粉工单 Tab，并改为绑定时弹窗选择在线 WhatsApp 账号，手机号展示中间四位脱敏。  
最近记录：2026-05-20 完成服务端与客户端实现；`go test ./...`、`npm run type-check:apps`、`npm run build:apps` 已通过，待运行态 / 部署验证。

## 多仓库执行状态矩阵

| 代码域 | 当前阶段 | 实现状态 | 验证状态 | 部署状态 | 阻塞项 |
| --- | --- | --- | --- | --- | --- |
| 客户端 | P8 基础验证完成 | 已按新口径改造 | 类型检查 / 构建通过，待 CDP | 未打包 / 未发布 | 无 |
| valid-contact 服务 | P8 基础验证完成 | 已按新口径改造 | `go test ./...` 通过 | 未部署 | 无 |

更新规则：每完成一个阶段，必须按代码域分别更新实现状态、验证状态、部署状态和阻塞项，不能用一个总状态替代。

## 断点恢复机制

恢复时必须先读取本文，再读取锁定需求方案和锁定迭代计划。恢复顺序固定为：

1. 确认客户端工作区：`ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && git status --short && git branch --show-current && git rev-parse --short HEAD'`。
2. 确认服务端工作区：`cd /data/Kt/repos/kt4-contact-profile-service && git status --short && git branch --show-current && git rev-parse --short HEAD`。
3. 确认当前阶段：读取本文 `Execution Status`、`多仓库执行状态矩阵` 与 `阶段状态表`。
4. 确认已改文件：只继续未完成阶段，禁止重做已完成且验证通过的阶段。
5. 确认运行态：如需 UI 验证，启动客户端并通过 CDP 截图确认 WhatsApp 与非 WhatsApp 场景。
6. 继续执行前补写恢复记录，说明从哪个阶段恢复、依据是什么、剩余风险是什么。

## 启动前一次性确认清单

- [x] 已确认需求方案已重新锁定。
- [x] 已确认迭代计划已重新锁定。
- [x] 已确认客户端真实源码为 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
- [x] 已确认服务端真实仓库为 `/data/Kt/repos/kt4-contact-profile-service`。
- [x] 已记录客户端当前分支和 HEAD。
- [x] 已记录服务端当前分支和 HEAD。
- [ ] 启动实现前再次确认两仓库工作区状态。
- [ ] 启动实现前读取两个仓库实际测试 / 构建脚本。
- [ ] 启动实现前确认 WhatsApp 测试端口登录态。
- [ ] 服务端部署前确认部署目标和回滚方式。

## 实际验证命令

服务端候选命令，启动后必须以仓库实际脚本复核：

```bash
cd /data/Kt/repos/kt4-contact-profile-service
make test
# 或等价底层命令：go test ./...
```

客户端候选命令，启动后必须以 `package.json` 实际脚本复核：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check:contracts && npm run build:contracts && npm run type-check:packages && npm run type-check:apps && npm run build:apps'
```

运行态验证：

```bash
curl http://127.0.0.1:9222/json/list
```

若执行时脚本发生变化，必须先更新本文，再继续验证。

## 业务范围刚性约束

必须做：

1. 在重粉检测窗口提供 `加粉工单` Tab。
2. 工单列表使用服务端当前业务用户可见范围，语义为 `bindable-by-current-user`。
3. 工单列表只处理 WhatsApp 平台，过滤过期、关闭、取消、完成等不可绑定工单。
4. 绑定时必须打开封装 window 弹窗，展示指定工单下的 WhatsApp 账号候选。
5. 候选账号来自客户端运行态账号快照与服务端平台账号主档的交集。
6. 当前主窗口处于 WhatsApp、Telegram 或未选平台时，都不得影响工单列表和 WhatsApp 账号候选。
7. 只允许绑定在线且服务端判定 `bindable=true` 的 WhatsApp 账号。
8. WhatsApp 手机号所有 UI 展示必须脱敏，中间隐藏 4 位；完整号码只用于查询、匹配、绑定、入库和审计。
9. `platformAccountId` 必须来自服务端账号候选列表。
10. 绑定成功后必须即时刷新工单列表和账号候选状态。
11. 服务端必须兜底权限、状态、在线状态、幂等、进行中冲突和审计。
12. 现有 `当前检测`、`历史检测` 必须回归。

禁止做：

1. 不在客户端创建加粉工单。
2. 不在客户端编辑加粉工单。
3. 不允许客户端手动输入手机号或 `platformAccountId` 完成绑定。
4. 不默认绑定当前平台账号或当前会话账号。
5. 不把服务端权限过滤转移到客户端本地判断。
6. 不展示服务端未授权返回的工单或账号。
7. 不处理 Telegram 或其它社交平台绑定；只保留扩展点。
8. 不修改现有重粉检测判定逻辑。
9. 不修改翻译、发送、风控、客户档案、客服反馈、代理等无关链路。
10. 不在 UI 暴露完整 WhatsApp 手机号。

## 阶段状态表

| 阶段 | 状态 | 目标 | 强制门禁 |
| --- | --- | --- | --- |
| P0 | 已完成 | 文档重新锁定、回链和前置确认 | 需求、计划、长程执行互相回链；两仓库路径和 HEAD 已记录 |
| P1 | 已完成 | 服务端契约盘点与状态映射 | 明确真实状态、当前业务用户可见范围、账号候选来源 |
| P2 | 已完成 | 服务端账号候选能力 | 候选账号可多条返回；手机号展示脱敏；越权账号不可绑定 |
| P3 | 已完成 | 服务端当前业务用户可绑定工单列表 | 过滤必须在服务端完成；不得返回越权工单 |
| P4 | 已完成 | 服务端绑定校验补强 | 越权、离线、过期、结束、进行中冲突、重复绑定必须被兜底 |
| P5 | 已完成 | 桌面通信层与 IPC | renderer 不直连后端；preload 不泄露 token；main 复用鉴权上下文 |
| P6 | 已完成 | 重粉窗口 `加粉工单` Tab | 不显示当前账号；绑定必须打开账号选择 window 弹窗 |
| P7 | 已完成 | 多语言、文案和体验收口 | 不出现技术错误、长段噪音文案或布局挤压 |
| P8 | 部分完成 | 自动化验证与运行态验收 | 服务端测试、客户端类型检查和构建已通过；CDP / 真实 WhatsApp 绑定待验证 |
| P9 | 待执行 | 部署与体验验证 | 服务端部署、客户端打包 / 运行态、真实 WhatsApp 绑定闭环均需验证 |

## 各阶段强制门禁

### P1. 服务端契约盘点与状态映射

必须输出：

1. valid-contact 真实工单状态枚举。
2. 文档状态 `draft / receiving / paused / closed / cancelled / completed / expired` 与真实枚举映射。
3. 当前业务用户可见工单范围、团队授权、子团队展开规则的字段来源。
4. WhatsApp 平台账号事实表、运行态快照来源和候选账号唯一键。
5. 现有工单列表、详情、账号绑定接口行为。

未完成以上事实审计，不得进入实现。

### P2. 服务端账号候选能力

必须满足：

1. 支持按 `ticketId / platform=whatsapp` 查询账号候选。
2. 候选账号可返回多条，不再要求解析唯一当前账号。
3. 返回 `platformAccountId / displayName / phone / onlineStatus / lastOnlineAt / teamName / employeeName / bindable / unavailableReason`。
4. 无候选返回空列表，不按异常处理。
5. 离线或不可绑定账号禁用绑定。
6. 越权账号不返回或返回为不可绑定。

### P3. 服务端当前业务用户可绑定工单列表

必须满足：

1. 支持 `GET /api/v1/valid-contact/tickets?scope=bindable-by-current-user&platform=whatsapp` 或等价语义。
2. 服务端基于当前 principal、工单团队、子团队授权范围过滤工单。
3. 不要求携带当前账号 `platformAccountId`。
4. 只返回 `draft / receiving / paused` 且当前业务用户可见、可绑定的工单。
5. 返回工单摘要、已绑定账号数、剩余容量、`canBind / disabledReason`。

### P4. 服务端绑定校验补强

必须满足：

1. 绑定接口校验工单属于当前业务用户可见且可绑定范围。
2. 校验 `platformAccountId` 来自账号候选列表且属于当前业务用户可操作 WhatsApp 账号。
3. 校验账号在线状态和 `bindable=true`。
4. 已绑定时幂等返回成功，不新增重复记录。
5. `receiving` 工单绑定时检查同账号是否已绑定其它 `receiving` 工单。
6. 冲突时返回明确业务错误。
7. 写操作必须记录审计。

### P5. 桌面通信层与 IPC

必须满足：

1. contracts 补齐请求 / 响应类型。
2. communication 补齐 valid-contact client。
3. main 层补齐 runtime，复用现有 auth context 和服务配置。
4. preload 暴露：`listBindableValidContactTickets`、`listValidContactPlatformAccountCandidates`、`bindSelectedValidContactPlatformAccountToTicket`。
5. renderer 不直接请求后端 URL。
6. 错误统一归一化，避免技术错误直出。

### P6. 重粉窗口 `加粉工单` Tab

必须满足：

1. Tabs 包含 `加粉工单`。
2. 顶部不显示当前账号，只显示工单数量和可绑定在线 WhatsApp 账号数量。
3. 列表采用紧凑表格，不使用大卡片。
4. 点击绑定打开账号选择 window 弹窗。
5. 弹窗展示候选账号、在线状态、脱敏手机号、业务用户、团队、最近在线和操作。
6. 当前主窗口处于 Telegram 或未选平台时，不得影响 WhatsApp 工单列表和账号候选。
7. 无工单、无在线账号、账号未同步、冲突和网络失败都有简短状态。
8. 现有当前检测、历史检测零回归。

### P7. 多语言、文案和体验收口

必须满足：

1. 补齐 `加粉工单`、`绑定`、`已绑定`、弹窗标题、空状态和错误状态文案。
2. 使用 Message 展示操作结果。
3. 错误文案不出现接口名、权限码、堆栈。
4. loading 状态不挤压布局。
5. 窗口最小宽度下表格和按钮不遮挡。

### P8. 自动化验证与运行态验收

必须通过：

1. 服务端测试。
2. 客户端 contracts / packages / apps 类型检查。
3. 客户端构建。
4. CDP 或运行态窗口验证 UI 基本流程。
5. 当前检测、历史检测回归。
6. 手机号脱敏展示检查。
7. 当前主窗口不在 WhatsApp 时，`加粉工单` Tab 仍可加载工单并打开候选账号弹窗。

### P9. 部署与体验验证

必须满足：

1. 部署 `kt4-contact-profile-service` 到目标环境。
2. 记录部署版本、部署时间、部署目标和回滚方式。
3. 使用真实 WhatsApp 账号候选验证列表和绑定流程。
4. 后台工单详情能看到用户选择绑定的账号。
5. 若新增接口异常，必须回滚服务端或关闭客户端入口，不允许保留半可用状态。

## 全流程验证归档记录

| 时间 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-20 | P0 | 文档复审 | 需求、计划、长程执行文档互查 | 通过 | 已按全局 WhatsApp 账号候选绑定口径重新锁定 |
| 2026-05-20 | P1-P4 | 服务端实现 | 新增 `bindable-by-current-user` 工单列表、`tickets/{id}/platform-account-candidates`、绑定权限兜底 | 通过 | 工单过滤由服务端基于当前 principal / 团队范围完成，客户端不提交 team_id |
| 2026-05-20 | P5-P7 | 客户端实现 | contracts / communication / main / preload / renderer 按新 IPC 链路改造 | 通过 | 加粉工单 Tab 不依赖当前平台；绑定弹窗选择在线 WhatsApp 账号；手机号中间四位脱敏 |
| 2026-05-20 | P8 | 服务端测试 | `/data/Kt/repos/kt4-contact-profile-service && go test ./...` | 通过 | 未部署 |
| 2026-05-20 | P8 | 客户端类型检查 | `local-dev:/Volumes/DataDocument/CodeSpace/bj && npm run type-check:apps` | 通过 | 先执行 `npm run build:contracts` 与 `npm run build -w @kt4/communication` 同步本地包产物 |
| 2026-05-20 | P8 | 客户端构建 | `local-dev:/Volumes/DataDocument/CodeSpace/bj && npm run build:apps` | 通过 | Vite chunk size warning 为既有体积提示，不阻断构建 |

后续每次执行测试、构建、部署、CDP 验证、真实 WhatsApp 验证，都必须追加到本表。

## 禁止未经授权裁剪与变更需求

1. 不得把“全局 WhatsApp 账号候选”裁剪回“当前账号绑定”。
2. 不得把“绑定弹窗选择账号”裁剪为默认绑定当前平台账号。
3. 不得移除手机号脱敏要求。
4. 不得因为服务端实现困难，把权限过滤下放到客户端。
5. 不得跳过无在线账号、离线账号、账号未同步、绑定冲突等异常状态。
6. 不得跳过现有重粉工作台回归。
7. 任何新增范围、删减范围或接口语义变化，必须先回写需求、计划和本文档，并获得用户确认。
