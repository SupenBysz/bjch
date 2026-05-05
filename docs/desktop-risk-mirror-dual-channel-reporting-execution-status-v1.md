# 桌面客户端风控双轨镜像上报执行状态 V1

## 文档状态

- 状态：进行中
- 创建日期：2026-05-05
- 绑定锁定方案：`docs/desktop-risk-mirror-dual-channel-reporting-plan-v1.md`
- 绑定迭代计划：`docs/desktop-risk-mirror-dual-channel-reporting-iteration-plan-v1.md`
- 绑定长程任务：`docs/desktop-risk-mirror-dual-channel-reporting-unattended-task-v1.md`
- 当前阶段：P6 自动化测试与外部验证
- 最近安全恢复点：2026-05-05，客户端侧实现已同步到 `local-dev:/Volumes/DataDocument/CodeSpace/bj` 并通过本地与 local-dev 自动化验证；后台查询 / `supen` 人工验证待执行
- 范围状态：仅允许执行已锁定风控双轨镜像上报范围，禁止未经授权裁剪或扩展

## 阶段状态

状态只允许使用：未开始、进行中、阻塞、已完成、已跳过。跳过必须记录授权来源和原因。

| 阶段 | 状态 | 负责人 | 最近更新 | 证据 / 备注 |
| --- | --- | --- | --- | --- |
| P0 基线确认 | 已完成 | AI / 接力执行者 | 2026-05-05 | 已确认本地归档入口、旧私有化 outbox、平台 mirror 入口代码；技能文档路径不存在，真实 local-dev 工作区为 `/Volumes/DataDocument/CodeSpace/bj`；实际 `usr_supen` DB 未验证 |
| P1 新增 Risk Mirror Outbox | 已完成 | AI / 接力执行者 | 2026-05-05 | 新增 `conversation_risk_mirror_outbox`、runtime API、幂等/重试/冲突测试 |
| P2 目标解析与入队 | 已完成 | AI / 接力执行者 | 2026-05-05 | 本地归档成功后入独立 risk mirror outbox；平台侧不依赖 `privateRuntime`；私有化侧仅在绑定可用时额外入队 |
| P3 发送调度与错误处理 | 已完成 | AI / 接力执行者 | 2026-05-05 | 新增 `flushRiskMirrorOutbox`、平台/私有化目标选择、409 确认、失败重试、启动恢复 |
| P4 历史补报 | 已完成 | AI / 接力执行者 | 2026-05-05 | 新增显式 backfill run、参数记录、分页游标、统计与中断恢复；默认只补平台侧，私有化需显式开启 |
| P5 诊断与后台查询验证 | 阻塞 | AI / 接力执行者 | 2026-05-05 | 客户端诊断快照已含 risk mirror outbox/dispatch；后台平台侧与私有化侧查询需真实后台验证 |
| P6 自动化测试与人工验证 | 阻塞 | AI / 接力执行者 | 2026-05-05 | 本地与 local-dev 自动化通过；`supen` 新事件、`usr_supen` 历史补报和后台可见性需人工验证 |

## 断点恢复记录

| 日期 | 阶段 | 恢复动作 | git 状态 | 下一步 |
| --- | --- | --- | --- | --- |
| 2026-05-05 | 文档初始化 | 创建执行状态入口，绑定长程任务和迭代计划 | 待执行者恢复时重新记录 | 从 P0 开始 |
| 2026-05-05 | P0 基线确认 | 开始执行；读取锁定方案、迭代计划、长程任务和执行状态，检查 git 状态并尝试访问 local-dev | 本地已有多项未提交改动；local-dev SSH 连接被拒绝 | 确认真实代码入口 |
| 2026-05-05 | P1-P4 实现 | 新增 risk mirror outbox、dispatch、历史补报运行表和 IPC 入口 | 本地仍有多项既有未提交改动；本次改动限定在风控镜像相关文件和 preload 桥接 | 进入自动化测试和外部验证 |
| 2026-05-05 | local-dev 同步 | 重新检查 local-dev；技能文档路径缺失，真实工作区为 `/Volumes/DataDocument/CodeSpace/bj`；已同步本次风控镜像补丁并验证 | local-dev 原有 `apps/desktop-renderer/src/App.tsx` 修改和品牌文档未归属改动保留未动 | 等待真实后台和账号人工验证 |

## 改动文件记录

| 日期 | 阶段 | 文件 | 动作 | 说明 |
| --- | --- | --- | --- | --- |
| 2026-05-05 | 文档初始化 | `docs/desktop-risk-mirror-dual-channel-reporting-unattended-task-v1.md` | 新增 | 长程开发任务 / 无人值守执行文档 |
| 2026-05-05 | 文档初始化 | `docs/desktop-risk-mirror-dual-channel-reporting-execution-status-v1.md` | 新增 | 独立执行状态入口 |
| 2026-05-05 | 文档初始化 | `docs/desktop-risk-mirror-dual-channel-reporting-iteration-plan-v1.md` | 更新 | 补齐长程任务与执行状态引用 |
| 2026-05-05 | P0 基线确认 | `docs/desktop-risk-mirror-dual-channel-reporting-execution-status-v1.md` | 更新 | 标记 P0 进行中并记录恢复点 |
| 2026-05-05 | P1/P4 | `apps/desktop-main/src/conversation-archive-migrations.ts` | 更新 | 新增 risk mirror outbox 和 backfill run migration |
| 2026-05-05 | P1/P4 | `apps/desktop-main/src/conversation-archive-schema.ts` | 更新 | 表清单加入 risk mirror outbox 与 backfill run |
| 2026-05-05 | P1/P4 | `apps/desktop-main/src/conversation-archive-runtime.ts` | 更新 | 新增 risk mirror outbox API、snapshot、backfill run 参数/游标/统计 API |
| 2026-05-05 | P2/P3/P4/P5 | `apps/desktop-main/src/index.ts` | 更新 | 接入归档后入队、flush、启动恢复、诊断快照、历史补报 IPC |
| 2026-05-05 | P4 | `apps/desktop-preload/src/index.ts` | 更新 | 暴露历史补报运行和查询桥接方法 |
| 2026-05-05 | P1/P4/P6 | `apps/desktop-main/test/conversation-archive-schema-runtime.test.js` | 更新 | 覆盖 v6/v7 migration、risk mirror outbox、backfill run |

## 验证记录

| 日期 | 阶段 | 验证项 | 命令 / 方法 | 结果 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 2026-05-05 | 文档初始化 | 文档引用自检 | `rg` / 文档阅读 | 通过 | 实现尚未开始 |
| 2026-05-05 | P1-P4/P6 | 桌面主进程构建与单元测试 | `npm run test -w @kt4/desktop-main` | 通过 | 198 个测试通过，含 risk mirror outbox 与 backfill run 新测试 |
| 2026-05-05 | P4/P6 | preload 类型检查 | `npm run type-check -w @kt4/desktop-preload` | 通过 | 新增桥接 API 类型通过 |
| 2026-05-05 | local-dev/P6 | local-dev 桌面主进程测试 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run test -w @kt4/desktop-main'` | 通过 | 211 个测试通过 |
| 2026-05-05 | local-dev/P6 | local-dev preload 类型检查 | `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-preload'` | 通过 | 新增桥接 API 类型通过 |

## 未验证项

1. `supen` 新事件平台侧上报尚未在真实客户端和后台验证。
2. `usr_supen` 历史补报尚未在真实本地归档和后台验证。
3. 平台侧和私有化侧后台查询口径尚未在可访问环境验证。
4. 技能文档中的 local-dev 路径不存在，实际工作区已确认为 `/Volumes/DataDocument/CodeSpace/bj`。

## 阻塞项

客户端侧实现未阻塞。本地与 local-dev 自动化已通过。外部验证阻塞于真实后台/账号环境：尚未确认 `supen` 新事件后台可见性、实际 `usr_supen` 历史补报结果、平台侧/私有化侧查询口径。local-dev 原有未归属改动已保留未动。

## 阶段门禁记录

| 阶段 | 开始门禁 | 完成门禁 |
| --- | --- | --- |
| P0 | 已锁定方案、迭代计划、长程任务和本状态文件已读取 | 真实入口、证据、改动范围和不改动范围已记录 |
| P1 | P0 已完成，migration 位置和测试入口已确认 | 新表、索引、幂等和 conflict 写入能力测试通过 |
| P2 | P1 已完成，事件处理入口已冻结 | 平台侧必达、私有化增强、跳过原因和配置失败入队验证通过 |
| P3 | P2 已完成，发送目标配置来源已确认 | 双侧失败隔离、重试、409、syncing 恢复验证通过 |
| P4 | P3 已完成，补报入口和归档分页来源已确认 | 客户端侧参数记录、检查点恢复和补报幂等测试通过；`usr_supen` 真实环境验证待 P6 |
| P5 | P2/P3 已完成，诊断和后台查询入口已确认 | 客户端侧平台/私有化 outbox 状态可见；后台查询口径外部验证阻塞 |
| P6 | P0-P5 已完成或有授权跳过记录 | 本地自动化通过；人工验证和外部后台查询残余风险已记录 |

## 范围约束

1. 不裁剪平台侧必达链路。
2. 不裁剪私有化增强链路。
3. 不裁剪历史补报、中断恢复、幂等和诊断要求。
4. 不扩展后台主 UI 数据源切换。
5. 不扩展风控模型、翻译、配额、客户档案、成员管理。
6. 不删除旧私有化 outbox。
7. 不允许无用户或无时间范围补报。

## 接力说明

接力者必须先读取本文档和长程任务文档，再从第一个「进行中」或「未开始」阶段继续。任何阶段完成后必须更新：

1. 阶段状态。
2. 改动文件记录。
3. 验证记录。
4. 未验证项。
5. 阻塞项。
6. 最近安全恢复点。
