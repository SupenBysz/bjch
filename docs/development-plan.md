# Development Plan

## 当前阶段

`first-slice accepted + remote replacement completed`

## 私有化聊天记录同步 A0-A7

当前已完成客户端侧最小可靠同步闭环：

- 本地 SQLite archive schema version `5` 增加 `conversation_private_sync_outbox` 与 `conversation_private_sync_cursor`。
- 聊天事件先本地落库，再在 private runtime mode 下写 outbox。
- outbox 支持重试、confirmation 标记、cursor 写入和重启后 abandoned syncing 恢复。
- 桌面端通过 `kt4-private-service` 的 `/api/v1/privacy/events/mirror` 与 confirmation query 同步，不直连旧服务。
- 新事件不再通过 `private-mode` JSON mirror 双写；旧 persisted intents 仍保留 flush 兼容。

本轮已验证：

- `npm run test:desktop-main`
- `npm run test -w @kt4/private-mode`
- `npm run build:desktop-shell`

## 私有化封控发送前评估 A0-A7

当前已完成客户端侧发送前封控对接：

- `@kt4/contracts` 新增 `PrivateRiskEvaluateRequestV1 / PrivateRiskEvaluateResultV1`。
- `@kt4/communication` 新增 `privateServiceClient.evaluateRisk()`，KT4 模式调用 `POST /api/v1/privacy/risk/evaluate`。
- `desktop-main` 在 private runtime mode 下，对 `message.outgoing.draft / message.outgoing.preflight` 调用服务端规则评估。
- 服务端返回阻断时，发送链路直接返回 `risk_rule_blocked / risk_evaluate_unavailable`，不进入实际发送。
- 服务端返回 warn/review 时，继续经过原 conversation pipeline，并把预警决策保留在 sendGate 结果中。
- `message.outgoing.failed` 已纳入私有化聊天同步 outbox，使被封控阻断的失败尝试也能进入服务端聊天记录投影。
- 后台插件不参与运行时判定；客户端只访问 `kt4-private-service` KT4-native 契约。

本轮已验证：

- `npm run build -w @kt4/contracts`
- `npm run build -w @kt4/communication`
- `npm run build -w @kt4/desktop-main`
- `npm run test:desktop-main`

## 私有化登录运行时上下文 A0-A8

当前 `R33 private runtime hybrid deployment` 已冻结为“登录返回私有化镜像地址 + 客户侧私有数据面”主线：

- 桌面端登录/刷新结果会保留 `privateRuntime`。
- `privateRuntime.enabled=false` 时不启动私有化聊天镜像和封控数据面。
- `privateRuntime.enabled=true` 时，聊天镜像、封控评估和 confirmation 查询动态切到 `privateRuntime.mirrorBaseUrl`。
- 客户端仍只访问 KT4-native 服务契约，不直连裸 IP、不直连数据库、不访问 legacy 服务。
- 私有化服务不可用时保留本地 outbox 待同步，不静默丢数据。

## R32 客户端团队自治

当前 `R32 client team self-governance` 已冻结为客户端团队自治主线：

- 主控文档：`/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r32-client-team-self-governance-iteration-plan-v1.md`
- 任务卡：`/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r32-client-team-self-governance-task-cards-v1.md`

本仓在 R32 中负责桌面客户端入口：

- 登录后通过 `<business-backend-domain>` 拉取自己的团队。
- 创建团队、查看成员、添加成员、设置/取消管理员。
- 根据服务端返回的团队角色隐藏不可操作按钮。
- 不直连服务内网端口，不本地伪造团队权限成功。

当前目标不是继续把 `kt4-desktop` 当独立产品推进，而是把这套成熟宿主基线正式迁成 `kt4-desktop-client` 主线仓。

## 当前已具备

- 仓级身份已切换到 `kt4-desktop-client`。
- 当前代码基线来自 `kt4-desktop` 的干净主线 checkout，并已完成远程替换。
- `R6` 第一刀已经在当前新仓落实现并通过真实 KT4 服务联调。
- 现有 Electron main / preload / renderer、plugin host、module host、本地持久化、private-mode、translation、平台 pilot 能力都已带入本仓。

## 当前缺口

- 内部 workspace 包名仍保留 `@kt4/*`，尚未做包级命名迁移。
- 历史文档、内部描述和部分脚本仍保留 `kt4-desktop` 语义。
- `private-mode` 已完成 durable outbox、跨重启恢复和 confirmation-backed replay-proof 收口，但更深的 service-side durability 仍未继续扩到 PostgreSQL / Redis / NATS。
- `plugin-registry / plugin-control` 的 KT4 第一批桌面合同已落地，但更深的 `plugin-host / debug-agent / release governance` 仍未进入。
- `contact-profile / asset` 的 KT4 第一批桌面接线已完成，但更深的 provider/object-storage、crash resume 和更高阶写路径仍未进入。
- translation remote fallback 已接到 `gateway -> dispatch` 第一批，但 `google-local` cutover、async task-query 和 NATS/JetStream 仍未进入。

## 下一步

1. `R8-S1` 已收口。
2. 第二刀当前已完成：
   - `R8-S1 private-mode hardening`
3. 第二刀当前已冻结合同：
   - `R8-S2 plugin resolve / debug-session / override`
4. 第二刀当前明确 blocked：
   - `contact-profile`
   - `asset`
5. 当前第二刀阶段状态：
   - `R8 second-slice planning accepted`
   - `R8-S1 private-mode hardening planning accepted`
   - `R8-S1 implementation accepted`
   - `R8-S1 regression & acceptance accepted`
   - `R8-S2 plugin resolve/debug contract planning accepted`
   - `R8-S2 service-side implementation accepted`
   - `R8-S2 desktop-side implementation & acceptance accepted`
6. 当前这条 lane 已经完成已批准范围内的两条第二刀：
   - `private-mode hardening`
   - `plugin resolve / debug-session / override` 第一批
7. 当前第三刀已完成候选重评与服务缺口规划：
   - `R9 third-slice candidate re-evaluation accepted`
   - `R9-S1 contact-profile / asset service-gap planning accepted`
8. 当前第三刀服务面已完成：
   - `R9-S3 contact-profile / asset repo creation & M0 bootstrap execution accepted`
   - `R10 planning accepted`
   - `R10-S1 contact-profile-service M1-S1 implementation accepted`
   - `R10-S2 asset-service M1-S1 implementation accepted`
9. 当前第三刀已进入桌面侧接线规划：
   - `R10 desktop third-slice planning accepted`
10. 当前第三刀接线进度：
   - `R10-D1 desktop contact-profile read-path implementation accepted`
11. 当前第三刀接线进度：
   - `R10-D2 desktop asset/avatar implementation accepted`
12. 当前第三刀验收状态：
   - `R10-D3 desktop third-slice regression & acceptance accepted`
13. 当前第三刀已在冻结边界内完成：
   - `contact-profile` 读链路、`snapshot`、`sync/import`
   - `asset/avatar` `download-url` 接线与 fallback 验收
14. 当前第三刀仍明确延后：
   - `contact-profile` 写链路
   - `getAccount`
   - `conversation-asset-*` 上传/处理中间态
   - provider/object-storage
15. 当前第四刀候选已重评完成：
   - `R11 fourth-slice candidate re-evaluation accepted`
16. 当前唯一推荐第四刀：
   - `contact-profile M1-S2`
   - `desktop contact-profile write-path`
17. 当前明确不作为第四刀：
   - `asset M1-S2`
   - `conversation-asset-*`
   - deeper `plugin-service`
   - 内部 `@kt4/* -> @kt4/*` 包级迁移
18. 当前第四刀后续顺序固定为：
   - `R11-S1 contact-profile M1-S2 planning`
   - `R11-S2 contact-profile M1-S2 implementation`
   - `R11-S3 desktop contact-profile write-path implementation`
   - `R11-S4 regression & acceptance`
19. `R11-S1` 的收窄原则固定为：
   - 第四刀不是整包 `M1-S2`
   - 只先做桌面当前真实阻断的最小写闭环：
     - `createContactProfile`
     - `updateContactProfile`
     - `upsertFieldSchemas`
     - `patchContactTagValues`
20. 当前第四刀明确延后：
   - `getAccount`
   - `upsertTagSchema`
   - `runtime truth / env drift cleanup`
21. 当前第四刀 service-side 已完成：
   - `R11-S2 contact-profile M1-S2 implementation accepted`
22. 当前第四刀 desktop-side 已完成：
   - `R11-S3 desktop contact-profile write-path implementation accepted`
23. 当前第四刀仅剩：
   - `R11-S4 regression & acceptance`
24. 当前第四刀已整体完成：
   - `R11-S4 regression & acceptance accepted`
25. 当前第五刀候选已完成重评：
   - `R12 fifth-slice candidate re-evaluation accepted`
26. 当前第五刀主线已固定为：
   - `contact-profile legacy tail closure`
27. 当前第五刀明确不做：
   - `asset M1-S2`
   - `conversation-asset-*`
   - 泛化 `runtime truth / env drift cleanup`
   - deeper `plugin-service`
28. 当前第五刀 service-side 目标固定为：
   - `GET /api/v1/contact-profile/accounts/{accountId}`
   - `PUT /api/v1/contact-profile/tag-schema`
29. 当前第五刀 desktop-side 目标固定为：
   - `getAccount`
   - `upsertTagSchema`
   - `contact-profile` lane 命名/文案漂移收口
30. 当前第五刀后续顺序固定为：
   - `R12-S1 contact-profile legacy-tail planning`
   - `R12-S2 contact-profile service legacy-tail implementation`
   - `R12-S3 desktop contact-profile legacy-tail implementation`
   - `R12-S4 regression & acceptance`
31. `R12-S1` 已完成并接受：
   - 第五刀不是新的 contact-profile 扩面，而是收掉两条 legacy 尾巴：
     - `getAccount`
     - `upsertTagSchema`
32. `R12-S1` 已冻结 desktop-side 真实性质：
   - `upsertTagSchema` 是 live write tail
   - `getAccount` 是暴露面收口，不新增 renderer 新消费面
33. `R12-S1` 已冻结 contact-profile lane 的命名/文案收口边界：
   - 只收 `kt4-contact-profile-service -> kt4-contact-profile-service`
   - 不扩成全局 `KT4_*` env drift cleanup
34. 当前第五刀 service-side 已完成：
   - `R12-S2 contact-profile service legacy-tail implementation accepted`
35. `R12-S3 desktop contact-profile legacy-tail implementation` 已完成并接受：
   - `contact-profile-client` 已为 `contractMode: 'kt4'` 接上：
     - `getAccount`
     - `upsertTagSchema`
   - `contact-profile` lane 的命名/文案已优先收口到 `kt4-contact-profile-service`
   - 未新增 renderer 新消费面；`getAccount` 仍只是 bridge/runtime/client 暴露尾巴的 KT4 收口
36. `R12-S4 regression & acceptance` 已完成并接受：
   - 第五刀 desktop/service 两侧的 legacy tail 已在冻结范围内闭环
   - `kt4-contact-profile-service` live smoke 已跑通：
     - `snapshot`
     - `GET account`
     - `PUT tag-schema`
   - `kt4-desktop-client` 已通过：
     - `npm run build -w @kt4/communication`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
   - 当前第五刀正式收口
37. `R13 sixth-slice candidate re-evaluation` 已完成并接受：
   - 第六刀主线已固定为：
     - `kt4-asset-service M1-S2`
     - `kt4-desktop-client conversation-asset authorization closure`
   - 第六刀不做：
     - `contact-profile` 再扩面
     - deeper `plugin-service`
     - 泛化 `runtime/env drift cleanup`
     - 包级 `@kt4/* -> @kt4/*` 改名
38. `R13-S1 asset M1-S2 + conversation-asset planning` 已完成并接受：
   - 第六刀已进一步收窄为：
     - `ingest/remote`
     - `upload-sessions`
     - `complete`
     - 现有 `conversation-asset-*` 本地状态机的最小授权/登记/完成接线
   - 第六刀桌面侧最小允许写入面已冻结为：
     - `asset-client.ts`
     - `conversation-asset-upload-preparation.ts`
     - `conversation-asset-registration-preparation.ts`
     - `conversation-asset-query-control.ts`
     - `conversation-asset-execution-plan.ts`
     - `index.ts`
   - 当前第六刀明确不做：
     - provider/object-storage 深化
     - `conversation-asset-*` 本地状态机整体重写
     - `contact-profile`
     - deeper `plugin-service`
39. 当前下一步只进入：
   - `R13-S2 asset-service M1-S2 implementation`
40. `R13-S2 asset-service M1-S2 implementation` 已完成并接受：
   - `kt4-asset-service` 已落：
     - `POST /api/v1/assets/ingest/remote`
     - `POST /api/v1/assets/upload-sessions`
     - `POST /api/v1/assets/upload-sessions/{uploadSessionId}/complete`
   - 当前仍明确不做：
     - provider/object-storage 深化
     - durable 持久化
     - `conversation-asset-*` 本地状态机重写
41. `R13-S3 desktop conversation-asset authorization implementation` 已完成并接受：
   - 桌面端已把第六刀最小接线补进现有 `conversation-asset-*` reconcile：
     - upload authorization
     - object-upload placeholder completion
     - asset-service registration completion
   - 本刀只改：
     - `asset-client.ts`
     - `conversation-asset-upload.ts`
     - `index.ts`
     - `desktop-preload/src/index.ts`
   - 当前已知延期：
     - upload-session durable persistence
     - 跨重启恢复后的注册补偿
42. `R13-S4 regression & acceptance` 已完成并接受：
   - `kt4-asset-service`：`go test ./...` 通过
   - `kt4-desktop-client`：
     - `npm run build -w @kt4/communication`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
   - `desktop-main`：`171 pass / 0 fail`
   - 已用构建后的 `asset-client` 实服打通：
     - `createUploadSession`
     - `completeUploadSession`
43. `R14 seventh-slice candidate re-evaluation` 已完成并接受：
   - 第七刀唯一候选已固定为：
     - `translation-chain service-gap closure planning`
   - 当前不作为第七刀：
     - 泛化 `runtime/env drift cleanup`
     - deeper `kt4-plugin-service`
     - 包级 `@kt4/* -> @kt4/*` 改名
   - 当前结论已收死：
     - 剩余真实业务尾巴是翻译链路
     - 但它当前没有成熟的 KT4 服务承接面，不能直接开桌面实现
44. 当前下一步只进入：
   - `R14-S1 translation-chain service-gap planning`
45. `R14-S1 translation-chain service-gap planning` 已完成并接受：
   - 第七刀当前已冻结为“先补服务，再碰桌面 remote fallback seam”
   - 当前 service-side 真相已收死：
     - `kt4-translation-dispatch-service` 才是第七刀真实业务落点
     - `kt4-gateway-service` 只保留 pass-through / auth / trace / error 边界
   - 当前 desktop truth 已收死：
     - `translationOrchestrator` 仍要求同步 `Promise<TranslationResultV1>`
     - `google-local` 仍是本地主路径
     - `remote-runtime` 仍只是 `<legacy-business-backend-domain>` 不可用占位
   - 当前第七刀明确不做：
     - 直接改桌面翻译实现
     - 直接切除 Google local
     - 把翻译业务塞进 gateway
46. 当前第七刀后续顺序固定为：
   - `R14-S2 kt4-translation-dispatch-service M1-S1 planning`
   - `R14-S3 kt4-translation-dispatch-service M1-S1 implementation`
   - `R14-S4 gateway translation passthrough planning`
   - `R14-S5 desktop remote-runtime seam planning`
47. `R14-S2 kt4-translation-dispatch-service M1-S1 planning` 已完成并接受：
   - 第七刀当前已冻结 dispatch 的最小目标不是完整调度系统，而是一个 bounded desktop-facing fallback contract
   - 当前 desktop 契约真相已收死：
     - preview / send-gate / message-display 都依赖同步 `Promise<TranslationResultV1>`
     - 当前桌面最小请求字段是：
       - `requestId`
       - `conversationId`
       - `mode`
       - `targetLang`
       - `text`
     - 当前桌面最小结果字段是：
       - `requestId`
       - `translatedText`
       - `detectedSourceLang`
       - `contextUsed`
       - `usage`
   - 当前 dispatch M1-S1 最小模块已冻结为：
     - `dispatch-request`
     - `request-gate`
     - `task-model`
     - `remote-fallback-service`
   - 当前明确不做：
     - `results/tasks` 完整链路
     - NATS/JetStream
     - 首结果胜出
     - archive write-back
     - gateway 业务逻辑
48. 当前第七刀下一步只进入：
   - `R14-S3 kt4-translation-dispatch-service M1-S1 implementation`
49. `R14-S3 kt4-translation-dispatch-service M1-S1 implementation` 已完成并接受：
   - `kt4-translation-dispatch-service` 已新增：
     - `POST /api/v1/translations/dispatch`
   - 当前 service-side 已有：
     - `dispatch-request`
     - `request-gate`
     - `task-model`
     - `remote-fallback-service`
   - 当前已验证：
     - `eval "$(goenv init -)" && goenv shell 1.26.1 && go test ./...`
     - live smoke：`healthz / system-info / translations/dispatch`
   - 当前明确不做：
     - desktop remote-runtime seam 改造
     - `results/tasks`
     - NATS/JetStream
     - archive write-back
50. `R14-S4 gateway translation passthrough planning` 已完成并接受：
   - gateway 在第七刀当前只冻结为 pass-through 层，不承接翻译业务逻辑
   - canonical gateway route 已冻结为：
     - `POST /api/v1/translations/dispatch`
   - 当前明确不把旧 placeholder 路径 `/v1/translations` 冻结成 KT4 canonical route
   - gateway 只冻结：
     - `Authorization` 透传
     - `X-Trace-ID / X-Correlation-Id` 透传与补全
     - upstream transport error mapping
   - gateway 明确不做：
     - body 业务改写
     - auth decision
     - version gating
     - `results/tasks`
     - desktop remote-runtime seam 改造
51. 当前第七刀下一步只进入：
   - `R14-S4 gateway translation passthrough implementation`
52. `R14-S4 gateway translation passthrough implementation` 已完成并接受：
   - `kt4-gateway-service` 已稳定提供：
     - `POST /api/v1/translations/dispatch`
     - `Authorization` 透传
     - `X-Trace-ID / X-Correlation-Id` 透传与补全
     - upstream dispatch `200/400` business envelope 原样透传
     - transport-layer upstream error：
       - `503 translation_gateway_upstream_unavailable`
       - `504 translation_gateway_upstream_timeout`
   - 当前明确不做：
     - gateway translation request validation
     - gateway result shaping
     - `results/tasks`
     - desktop remote-runtime seam implementation
53. `R14-S5 desktop remote-runtime seam planning` 已完成并接受：
   - desktop canonical target 已冻结为：
     - `KT4_GATEWAY_BASE_URL`
     - `/api/v1/translations/dispatch`
   - 当前明确不让 desktop 直连：
     - `kt4-translation-dispatch-service`
     - legacy `<legacy-business-backend-domain>`
   - 当前桌面最小写入面已冻结为：
     - `remote-runtime-translation-provider.ts`
     - `index.ts`
     - `remote-runtime-translation-provider.test.js`
   - 当前明确不做：
     - Google local cutover
     - `ai-context` 改造
     - preview / send-gate / message-display 重写
     - async task polling
      - direct desktop call to dispatch
54. `R14-S5 desktop remote-runtime seam implementation` 已完成并接受：
   - `remote-runtime` 已不再只是 `missing_kt_native_gateway_route` placeholder
   - 当前桌面 remote fallback 已稳定改为：
     - 目标：`KT4_GATEWAY_BASE_URL`
     - 路径：`/api/v1/translations/dispatch`
     - 结果：继续返回同步 `Promise<TranslationResultV1>`
   - 当前实现只改：
     - `remote-runtime-translation-provider.ts`
     - `index.ts`
     - `remote-runtime-translation-provider.test.js`
   - 当前已验证：
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main`: `173 pass / 0 fail`
     - built provider live smoke：`desktop -> gateway -> dispatch`
   - 当前明确不做：
     - Google local cutover
     - `ai-context` 改造
     - preview / send-gate / message-display 重写
     - async task polling
     - direct desktop call to dispatch
55. `R14-S6 regression & acceptance` 已完成并接受：
   - 第七刀当前已整体验收通过：
     - `kt4-translation-dispatch-service`
     - `kt4-gateway-service`
     - `kt4-desktop-client remote-runtime seam`
   - 当前已稳定验证：
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main`: `173 pass / 0 fail`
     - `eval "$(goenv init -)" && goenv shell 1.26.1 && go test ./...`
       - `kt4-gateway-service`
       - `kt4-translation-dispatch-service`
     - live smoke：
       - success：`desktop -> gateway -> dispatch`
       - business failure：`translation_dispatch_unavailable`
       - transport failure：`503 translation_gateway_upstream_unavailable`
   - 当前继续明确不做：
     - Google local cutover
     - `ai-context` 改造
     - preview / send-gate / message-display 重写
     - async task polling
     - `results/tasks`
     - NATS/JetStream
     - archive write-back
56. `R15 eighth-slice candidate re-evaluation` 已完成并接受：
   - 第八刀主线当前已固定为：
     - `private-mode durable outbox + cross-restart recovery closure`
   - 当前选择它的原因已收死：
     - `private-mode` 仍只有 in-memory outbox
     - 当前桌面重启仍可能丢失待恢复的 `mirror / risk / notifications`
     - `kt4-private-service` 已具备最小 replay 目标所需的重复接收语义
   - 当前明确不作为第八刀：
     - `kt4-resource-service M2`
     - `conversation-asset` crash resume
     - `ai-context` provider truth closure
     - deeper `plugin-service`
     - `runtime/env drift cleanup`
     - `@kt4/* -> @kt4/*` 包级改名
57. 当前下一步只进入：
   - `R15-S1 private-mode durable outbox planning`
58. `R15-S1 private-mode durable outbox planning` 已完成并接受：
   - 第八刀当前已进一步冻结为：
     - durable local outbox
     - cross-restart recovery
     - replay proof against现有 `kt4-private-service`
   - 当前存储策略已收死为：
     - `app.getPath('userData')`
     - `state/private-mode-outbox.json`
   - 当前边界已收死为：
     - package 只负责 queue/recovery/persistence adapter seam
     - desktop-main 只负责 file IO、hydrate、persist、replay trigger
   - 当前明确不做：
     - `kt4-private-service` M2
     - durable service-side confirmation chain
     - translation / asset / plugin lane reopening
     - renderer wording cleanup
59. 当前下一步只进入：
   - `R15-S2 private-mode durable outbox implementation`
60. `R15-S2 private-mode durable outbox implementation` 已完成并接受：
   - 已新增 [kt4-r15-s2-private-mode-durable-outbox-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r15-s2-private-mode-durable-outbox-implementation-v1.md:1)
   - 当前第八刀 implementation 已收口为：
     - package 侧 durable persisted state hydrate/persist seam
     - `desktop-main` 侧 file-backed outbox runtime
     - cross-restart recoverable intent replay
   - 当前持久化落点已落地为：
     - `app.getPath('userData')`
     - `state/private-mode-outbox.json`
   - 当前验证已通过：
     - `npm run build -w @kt4/private-mode`
     - `npm run test -w @kt4/private-mode`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `git diff --check`
   - 当前结果：
     - `private-mode`: `5 pass / 0 fail`
     - `desktop-main`: `174 pass / 0 fail`
61. 当前下一步只进入：
   - `R15-S3 regression & acceptance`
62. `R15-S3 regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r15-s3-private-mode-durable-outbox-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r15-s3-private-mode-durable-outbox-regression-acceptance-v1.md:1)
   - 当前第八刀已在冻结边界内闭环：
     - durable local outbox
     - cross-restart recovery
     - replay proof against current `kt4-private-service`
   - 当前验证已通过：
     - `npm run build -w @kt4/private-mode`
     - `npm run test -w @kt4/private-mode`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `git diff --check`
   - 当前结果：
     - `private-mode`: `5 pass / 0 fail`
     - `desktop-main`: `174 pass / 0 fail`
   - 当前 live replay proof 已补齐：
     - duplicate `eventId -> currentStatus=deduplicated`
     - duplicate `intentId -> currentStatus=deduplicated`
63. 当前第八刀已正式收口，下一步只进入：
   - `R16 ninth-slice candidate re-evaluation`
64. `R16 ninth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r16-ninth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-ninth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r16-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-agent-task-cards-v1.md:1)
   - 当前第九刀主线已固定为：
     - `conversation-asset crash-resume + upload-session persistence closure`
   - 当前选择它的原因已收死：
     - `conversationAssetRuntime` 已有 boot hydrate + reconcile
     - 但 `uploadSessionId / uploadAuthorizationId / uploadAuthorizationExpiresAt` 仍未 durable persist
     - restart 会在 upload/reconcile 中段留下真实断档风险
   - 当前明确不作为第九刀：
     - `kt4-resource-service M2`
     - `ai-context` provider truth closure
     - deeper `kt4-plugin-service`
     - `runtime/env drift cleanup`
     - package rename
65. 当前下一步只进入：
   - `R16-S1 conversation-asset crash-resume planning`
66. `R16-S1 conversation-asset crash-resume planning` 已完成并接受：
   - 已新增 [kt4-r16-s1-conversation-asset-crash-resume-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-s1-conversation-asset-crash-resume-planning-v1.md:1) 和 [kt4-r16-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-s1-agent-task-cards-v1.md:1)
   - 当前第九刀已进一步冻结为：
     - upload-session durable persistence
     - cross-restart upload/reconcile resume
     - bounded recovery proof against current `kt4-asset-service`
   - 当前 durable truth 落点已收死为：
     - 继续复用 conversation archive 持久化面
     - 不新开第二份本地文件状态源
   - 当前最小缺口已收死为：
     - `uploadSessionId`
     - `uploadAuthorizationId`
     - `uploadAuthorizationExpiresAt`
     - `uploadAuthorizationConsumedAt`
   - 当前明确不作为第九刀：
     - `kt4-resource-service M2`
     - `ai-context` truth closure
     - deeper plugin
     - package rename
67. 当前下一步只进入：
   - `R16-S2 conversation-asset crash-resume implementation`
68. `R16-S2 conversation-asset crash-resume implementation` 已完成并接受：
   - 已新增 [kt4-r16-s2-conversation-asset-crash-resume-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-s2-conversation-asset-crash-resume-implementation-v1.md:1)
   - 当前 archive/runtime seam 已补齐：
     - `resumeStatus`
     - `previousStatus`
     - `uploadSessionId`
     - `uploadAuthorizationId`
     - `uploadAuthorizationExpiresAt`
     - `uploadAuthorizationConsumedAt`
   - 当前恢复 checkpoint 语义已收口为：
     - `registering_asset_service -> awaiting_asset_service_registration`
     - `uploading_object_storage -> pending_upload_authorization`
   - 当前仍明确没做：
     - 新的第二份本地 state 源
     - `kt4-asset-service` M2/provider/object-storage 深化
     - `index.ts` orchestration 改写
69. `R16-S3 conversation-asset crash-resume regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r16-s3-conversation-asset-crash-resume-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r16-s3-conversation-asset-crash-resume-regression-acceptance-v1.md:1)
   - 已通过：
     - `npm run build -w @kt4/contracts`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `git diff --check`
   - 当前结果：
     - `desktop-main`: `175 pass / 0 fail`
70. `R17 tenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r17-tenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-tenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r17-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-agent-task-cards-v1.md:1)
   - 当前第十刀主线已固定为：
     - `ai-context provider truth / service-gap closure planning`
   - 当前选择它的原因已收死：
     - `remote-runtime` 已在第七刀接入 `gateway -> dispatch`
     - 但 `ai-context` 仍是 live stub provider
     - 它当前仍承载：
       - `translate_with_context`
       - `reply_suggest`
     - 所以当前最强的翻译业务尾巴已经从 remote-runtime 收口到 `ai-context`
   - 当前保留但不抢第十刀的强候选：
     - `kt4-resource-service M2`
   - 当前明确不作为第十刀：
     - deeper `kt4-plugin-service`
     - `runtime/env drift cleanup`
     - package rename
71. `R17-S1 ai-context provider truth / service-gap planning` 已完成并接受：
   - 已新增 [kt4-r17-s1-ai-context-provider-truth-service-gap-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s1-ai-context-provider-truth-service-gap-planning-v1.md:1) 和 [kt4-r17-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s1-agent-task-cards-v1.md:1)
   - 当前已冻结的真实状态：
     - `ai-context` 仍是 `desktop-main` 本地 stub provider
     - 当前 live 面仍真实承载：
       - `translate_with_context`
       - `reply_suggest`
     - `remote-runtime` 已经接到 `gateway -> dispatch`
     - 但 `gateway/dispatch` 当前仍不能直接视为 `ai-context` truth owner
   - 当前 planning 结论已收死：
     - 第十刀第一步只做 truth gap 与 service-gap 规划
     - 当前不直接开始 `desktop / gateway / dispatch` 编码
   - 当前明确不做：
     - `resource M2`
     - `google-local` cutover
     - preview / send-gate / message-display 重写
     - async task polling
72. `R17-S2 ai-context truth-owner / contract freeze` 已完成并接受：
   - 已新增 [kt4-r17-s2-ai-context-truth-owner-contract-freeze-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s2-ai-context-truth-owner-contract-freeze-v1.md:1) 和 [kt4-r17-s2-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s2-agent-task-cards-v1.md:1)
   - 当前 truth owner 已冻结为：
     - `kt4-translation-dispatch-service`
   - 当前 gateway 边界继续冻结为：
     - canonical `POST /api/v1/translations/dispatch` passthrough
     - 不承接 `ai-context` 业务真相
   - 当前 desktop-facing contract 已冻结：
     - `providerHint = ai-context`
     - `mode = translate_with_context | reply_suggest`
     - `usage.provider = ai-context`
     - `reply_suggest` 允许 `translatedText` 为空，但 `replySuggestions` 必须非空
   - 当前明确不做：
     - 新建独立 `kt4-ai-context-*` service
     - `google-local` cutover
     - preview / send-gate / message-display 重写
     - async task polling
73. `R17-S3 ai-context implementation planning` 已完成并接受：
   - 已新增 [kt4-r17-s3-ai-context-implementation-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s3-ai-context-implementation-planning-v1.md:1) 和 [kt4-r17-s3-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s3-agent-task-cards-v1.md:1)
   - 当前实现规划已收口为有限三步：
     - `dispatch bounded ai-context execution`
     - `desktop ai-context provider seam cutover`
     - `gateway regression-only acceptance`
   - 当前 desktop 最小写入面已冻结为：
     - `apps/desktop-main/src/index.ts`
     - `apps/desktop-main/src/remote-runtime-translation-provider.ts`
     - `apps/desktop-main/test/remote-runtime-translation-provider.test.js`
   - 当前 dispatch 最小写入面已冻结为：
     - `service.go`
     - `remote_fallback.go`
     - `translation_handlers.go`
     - `service_test.go`
     - `server_test.go`
     - `docs/api.md`
   - 当前 gateway 默认零功能改动，只保留 regression
   - 当前明确不做：
     - `google-local` cutover
     - preview / send-gate / message-display 重写
     - async task polling
     - `results/tasks`
     - NATS/JetStream
74. `R17-S4 ai-context implementation` 已完成并接受：
   - 已新增 [kt4-r17-s4-ai-context-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s4-ai-context-implementation-v1.md:1)
   - 当前已完成：
     - 移除 `desktop-main` 本地 `ai-context` stub
     - `ai-context` 通过 canonical `KT4_GATEWAY_BASE_URL + /api/v1/translations/dispatch` 接到 `gateway -> dispatch`
     - `translate_with_context / reply_suggest` 共用 `remote-runtime-translation-provider` seam
   - 当前已通过：
     - `npm run build -w @kt4/desktop-main`
     - `node --test apps/desktop-main/test/remote-runtime-translation-provider.test.js`
     - `npm run test:desktop-main`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main`: `178 pass / 0 fail`
75. `R17-S5 ai-context regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r17-s5-ai-context-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r17-s5-ai-context-regression-acceptance-v1.md:1)
   - 当前 live smoke 已验证：
     - `ai-context translate_with_context`
     - `ai-context reply_suggest`
     - `translation_ai_context_unavailable`
     - `translation_gateway_upstream_unavailable`
   - 当前保持不变：
     - desktop 只接 gateway
     - desktop 仍返回同步 `Promise<TranslationResultV1>`
     - `google-local`、preview/send-gate/message-display 未改
76. `R18 eleventh-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r18-eleventh-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r18-eleventh-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r18-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r18-agent-task-cards-v1.md:1)
   - 当前第十一刀主线已固定为：
     - `kt4-resource-service M2 truth / adapter closure`
   - 当前主线程裁决理由已收死：
     - `contact-profile / asset / translation` 的桌面 live tail 已在前序切片基本收口
     - 当前仍明显保留 KT4 兼容投影的，是 `resource / entitlement` 这条线
     - `kt4-resource-service` 当前仍停在 deterministic seed，而不是 server-side `billing/org` truth
   - 当前保留但不抢第十一刀的强候选：
     - `kt4-private-service confirmation chain`
   - 当前明确不作为第十一刀：
     - deeper `kt4-plugin-service`
     - `runtime/env drift cleanup`
     - package rename
     - `contact-profile` 再扩面
     - translation deeper lane
77. `R18-S1 resource M2 truth-closure planning` 已完成并接受：
   - 已新增 [kt4-r18-s1-resource-m2-truth-closure-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r18-s1-resource-m2-truth-closure-planning-v1.md:1) 和 [kt4-r18-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r18-s1-agent-task-cards-v1.md:1)
   - 当前第十一刀已进一步收窄为：
     - `kt4-resource-service` 的 bounded `billing/org` read-side truth closure
   - 当前 desktop-side 结论已冻结：
     - 这一步先保持 `service planning only`
     - 当前不先改 renderer entitlement UI
     - 当前后续最小 desktop follow-up write set 仅预留：
       - `packages/communication/src/entitlement-client.ts`
       - `apps/desktop-main/src/entitlement-runtime.ts`
       - `apps/desktop-main/src/index.ts`
   - 当前明确不做：
     - `checkTranslation`
     - `checkAccountSlot`
     - renderer entitlement 形态重写
     - package rename
78. 当前下一步只进入：
   - `R18-S2 resource M2 truth-closure implementation`
79. `R18-S3 resource M2 truth-closure regression & acceptance` 已完成并接受：
   - `kt4-resource-service` 第十一刀已整体验收通过
   - `resource` lane 当前剩余的 desktop-side 残留更偏 compatibility cleanup，不再是最强业务风险
80. `R19 twelfth-slice candidate re-evaluation` 已完成并接受：
   - 当前第十二刀主线已固定为：
     - `kt4-private-service durable confirmation chain`
     - `kt4-desktop-client private-mode replay-proof closure`
   - 当前主线程裁决理由已收死：
     - desktop durable outbox 已完成
     - 但 replay 幂等锚点仍停在 `kt4-private-service` 的进程内 dedup
     - 服务重启后，同一 `eventId / intentId` replay 仍可能再次触发副作用
   - 当前保留但不抢第十二刀的强候选：
     - `resource` desktop adapter / renderer rewrite
   - 当前明确不作为第十二刀：
     - deeper `kt4-plugin-service`
     - `kt4-asset-service` provider/object-storage
     - `runtime/env drift cleanup`
     - package rename
81. `R19-S1 private-service confirmation-chain planning` 已完成并接受：
   - 已新增 [kt4-r19-s1-private-service-confirmation-chain-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r19-s1-private-service-confirmation-chain-planning-v1.md:1) 和 [kt4-r19-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r19-s1-agent-task-cards-v1.md:1)
   - 当前第十二刀已进一步收窄为：
     - `kt4-private-service` 提供 durable confirmation ledger
     - desktop 后续只消费 confirmation truth 做 replay-proof 收口
   - 当前 service-side 最小新增 query seam 已冻结为：
     - `GET /api/v1/privacy/confirmations/{resourceType}/{resourceId}?memberId=...&tenantId=...`
   - 当前 desktop follow-up 最小写入面已冻结为：
     - `packages/private-mode/src/models.ts`
     - `packages/private-mode/src/module.ts`
     - `apps/desktop-main/src/private-mode-outbox-runtime.ts`
     - `apps/desktop-main/src/index.ts`
     - `packages/private-mode/test/module.test.js`
     - `apps/desktop-main/test/private-mode-outbox-runtime.test.js`
   - 当前明确不做：
     - renderer 改动
     - 第二份 desktop 本地状态源
     - `kt4-resource-service M2` desktop rewrite
     - package rename
82. `R19-S2 private-service confirmation-chain implementation` 已完成并接受：
   - 已新增 [kt4-r19-s2-private-service-confirmation-chain-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r19-s2-private-service-confirmation-chain-implementation-v1.md:1)
   - 当前 `kt4-private-service` 已落：
     - `GET /api/v1/privacy/confirmations/{resourceType}/{resourceId}?memberId=...&tenantId=...`
     - file-backed ledger：`state/privacy-confirmation-ledger.json`
   - 当前写接口保持不变，但写返回体已补最小 confirmation 元信息：
     - `confirmationId`
     - `firstSeenAt`
     - `lastSeenAt`
     - `confirmedAt`
     - `requestFingerprint`
   - 当前错误边界已收口为：
     - `409 CONFIRMATION_CONFLICT`
     - `404 CONFIRMATION_NOT_FOUND`
     - `503 CONFIRMATION_LEDGER_UNAVAILABLE`
83. `R19-S3 desktop private-mode replay-proof implementation` 已完成并接受：
   - 已新增 [kt4-r19-s3-desktop-private-mode-replay-proof-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r19-s3-desktop-private-mode-replay-proof-implementation-v1.md:1)
   - 当前 desktop 已完成 bounded replay-proof closure：
     - intent 持久化补 `confirmationId / confirmedAt`
     - `sent` 不再视为最终确认，只有 `confirmedAt` 才是 replay-proof anchor
     - `sent` 且无确认的 intent 会在 restart 后继续进入 replay 候选
     - 缺 confirmation proof 的成功回调会被收口成 `private_confirmation_missing`
   - 当前 bounded desktop query seam 已落：
     - `GET /api/v1/privacy/confirmations/{resourceType}/{resourceId}?memberId=...&tenantId=...`
84. `R19-S4 private-mode confirmation-chain regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r19-s4-private-mode-confirmation-chain-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r19-s4-private-mode-confirmation-chain-regression-acceptance-v1.md:1)
   - 当前 twelfth slice 已整体验收通过：
     - `R19-S1 private-service confirmation-chain planning`
     - `R19-S2 private-service confirmation-chain implementation`
     - `R19-S3 desktop private-mode replay-proof implementation`
     - `R19-S4 regression & acceptance`
   - 当前验证已通过：
     - `npm run build -w @kt4/private-mode`
     - `npm run test -w @kt4/private-mode`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `private-mode: 6 pass / 0 fail`
     - `desktop-main: 178 pass / 0 fail`
85. `R20 thirteenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r20-thirteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-thirteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r20-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-agent-task-cards-v1.md:1)
   - 当前剩余 7 条大项的顺序已重新冻结为：
     - `R20` `resource` desktop adapter / entitlement rewrite
     - `R21` `private-service` deeper durability
     - `R22` `asset` provider / object-storage
     - `R23` `translation results/tasks + bounded async`
     - `R24` `plugin-service` host/release governance
     - `R25` `@kt4/* -> @kt4/*` 包级改名
     - `R26` 历史 `kt4-desktop / KT4_*` 语义清理
   - 当前重排结论已收死：
     - 包级 rename 和历史语义清理不再抢下一刀
     - `resource` desktop compatibility tail 是当前更强的 live 业务尾巴
     - `private / asset / translation / plugin` 继续按业务深化顺序推进
   - 当前 rename 风险已进一步核对：
     - `15` 个 workspace 包名仍是 `@kt4/*`
     - root scripts 里直接写死 `-w @kt4/*` 的入口有 `8` 处
     - workspace 内部 `@kt4/*` 依赖边有 `18` 条
     - 运行时兼容键与包级 rename 不能混刀
86. `R20-S1 resource desktop adapter / entitlement rewrite planning` 已完成并接受：
   - 已新增 [kt4-r20-s1-resource-desktop-adapter-entitlement-rewrite-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-s1-resource-desktop-adapter-entitlement-rewrite-planning-v1.md:1) 和 [kt4-r20-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-s1-agent-task-cards-v1.md:1)
   - 当前 `R20` 已从宽泛的 `resource desktop adapter / entitlement rewrite` 收窄为：
     - desktop `resource truth closure`
     - `legacy entitlement projection retention`
   - 当前 `R20` 已冻结为 desktop-only slice：
     - 不再改 `kt4-resource-service` 公共接口
     - 不再扩到 `billing` 写链路
     - 不再扩到 `checkTranslation / checkAccountSlot`
   - 当前最小允许写入面已冻结为：
     - `packages/contracts/src/entitlement.ts`
     - `packages/communication/src/entitlement-client.ts`
     - `apps/desktop-main/src/entitlement-runtime.ts`
     - `packages/host-core/src/runtime.ts`
   - 当前明确冻结不写：
     - `apps/desktop-main/src/index.ts`
     - `apps/desktop-renderer/src/App.tsx`
   - 当前第十三刀已收死为：
     - `kt4-resource-service summary + eligibility` 继续作为 desktop-facing truth
     - `Kt4EntitlementSnapshotV1` 降级为 compatibility projection，而不是 truth source
87. 当前下一步只进入：
   - `R20-S2 resource desktop adapter / entitlement rewrite implementation`
88. `R20-S2 resource desktop adapter / entitlement rewrite implementation` 已完成并接受：
   - 已新增 [kt4-r20-s2-resource-desktop-adapter-entitlement-rewrite-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-s2-resource-desktop-adapter-entitlement-rewrite-implementation-v1.md:1)
   - 当前 desktop entitlement lane 已完成 bounded truth-closure：
     - `kt4-resource-service summary + eligibility` 先组装为 bounded `resource` truth
     - 再投影成现有 `Kt4EntitlementSnapshotV1`
   - 当前 contracts 已补：
     - `DesktopResourceSummaryV1`
     - `DesktopResourceEligibilityV1`
     - `DesktopResourceSnapshotV1`
   - 当前 client/runtime/host snapshot 已补齐双轨：
     - `resource`
     - `snapshot`
   - 当前明确仍未进入：
     - renderer entitlement UI rewrite
     - `checkTranslation / checkAccountSlot`
     - `index.ts`
     - `App.tsx`
     - package rename
   - 当前验证已通过：
     - `npm run build -w @kt4/contracts`
     - `npm run build -w @kt4/communication`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main: 178 pass / 0 fail`
89. 当前下一步只进入：
   - `R20-S3 resource desktop adapter / entitlement rewrite regression & acceptance`
90. `R20-S3 resource desktop adapter / entitlement rewrite regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r20-s3-resource-desktop-adapter-entitlement-rewrite-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r20-s3-resource-desktop-adapter-entitlement-rewrite-regression-acceptance-v1.md:1)
   - 当前第十三刀已整体验收通过：
     - `R20-S1 planning`
     - `R20-S2 implementation`
     - `R20-S3 regression & acceptance`
   - 当前 acceptance 已确认：
     - 写入面仍停在冻结的 4 个文件内
     - `kt4-resource-service summary + eligibility` 继续作为 desktop-facing truth
     - `Kt4EntitlementSnapshotV1` 已降级为 compatibility projection
     - `resource + snapshot` 双轨已在 runtime/host snapshot 收口
   - 当前明确仍未进入：
     - renderer entitlement UI rewrite
     - `checkTranslation / checkAccountSlot`
     - `index.ts`
     - `App.tsx`
     - package rename
   - 当前验证已通过：
     - `npm run build -w @kt4/contracts`
     - `npm run build -w @kt4/communication`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main: 178 pass / 0 fail`
91. 当前下一步只进入：
   - `R21 fourteenth-slice candidate re-evaluation`
92. `R21 fourteenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r21-fourteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r21-fourteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r21-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r21-agent-task-cards-v1.md:1)
   - 当前第十四刀主线已冻结为：
     - `kt4-private-service M2 durable truth closure`
   - 当前裁决已明确：
     - `resource` renderer rewrite 不再是更强候选
     - `asset provider/object-storage`
     - translation `results/tasks + bounded async`
     - deeper `plugin-service`
     - package rename / 历史语义清理
     - 都继续排在 `R21` 之后
   - 当前第十四刀不做 `PostgreSQL / Redis / NATS` big-bang，而是先收窄为：
     - server-side durable confirmation truth
     - desktop regression-only verification
   - 当前第十四刀第一优先 truth owner 已冻结为：
     - PostgreSQL
   - 当前继续明确不做：
     - Redis shared truth 抢跑
     - NATS fan-out 抢跑
     - dashboard/messages/rules/settings 扩面
     - package rename
93. 当前下一步只进入：
   - `R21-S1 private-service M2 durable truth planning`
94. `R21-S1 private-service M2 durable truth planning` 已完成并接受：
  - 已新增 [kt4-r21-s1-private-service-m2-durable-truth-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r21-s1-private-service-m2-durable-truth-planning-v1.md:1) 和 [kt4-r21-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r21-s1-agent-task-cards-v1.md:1)
  - 当前第十四刀已明确为 service-only slice：
    - `kt4-private-service` 负责 PostgreSQL-backed durable confirmation truth
     - desktop 只保留 regression-only verification
   - 当前 desktop 第十四刀已冻结为：
     - 0 个新业务写文件
     - 只保留 `@kt4/private-mode`、`@kt4/desktop-main` 和 confirmation-query smoke 验收
  - 当前继续明确不做：
    - private-mode 新功能扩写
    - renderer 改动
    - package rename
    - `runtime/env drift cleanup`
  - 当前下一步只进入：
    - `R21-S2 private-service M2 durable truth implementation`
95. `R22 fifteenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r22-fifteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-fifteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r22-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-agent-task-cards-v1.md:1)
   - 当前第十五刀主线已冻结为：
     - `kt4-asset-service M2 provider/object-storage truth closure`
   - 当前裁决已明确：
     - `conversation-asset crash-resume` 已在 `R16` 收口，不再作为第十五刀主阻断
     - translation `results/tasks + bounded async`
     - deeper `plugin-service`
     - package rename / 历史语义清理
     - 都继续排在 `R22` 之后
   - 当前第十五刀明确不做：
     - desktop 状态机重开
     - translation async 抢跑
     - plugin governance 抢跑
     - package rename
   - 当前下一步只进入：
     - `R22-S1 asset provider/object-storage truth planning`
96. `R22-S1 asset provider/object-storage truth planning` 已完成并接受：
   - 已新增 [kt4-r22-s1-asset-provider-object-storage-truth-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-s1-asset-provider-object-storage-truth-planning-v1.md:1) 和 [kt4-r22-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-s1-agent-task-cards-v1.md:1)
   - 当前第十五刀已进一步收窄为 service-only slice：
     - `kt4-asset-service` 负责 provider/object-storage truth
     - desktop 只保留 regression-only verification
   - 当前第十五刀 truth owner 已冻结为：
     - PostgreSQL asset/upload-session metadata truth
     - provider/object-storage adapter truth seam
   - 当前 public API 已冻结为保持不变：
     - `GET /api/v1/assets/{assetId}`
     - `POST /api/v1/assets/{assetId}/download-url`
     - `POST /api/v1/assets/ingest/remote`
     - `POST /api/v1/assets/upload-sessions`
     - `POST /api/v1/assets/upload-sessions/{uploadSessionId}/complete`
   - 当前继续明确不做：
     - desktop 状态机重开
     - crash-resume 第二轮返工
     - translation async
     - plugin governance
     - package rename
   - 当前下一步只进入：
     - `R22-S2 asset provider/object-storage implementation`
97. `R22-S2 asset provider/object-storage implementation` 已完成并接受：
   - 已新增 [kt4-r22-s2-asset-provider-object-storage-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-s2-asset-provider-object-storage-implementation-v1.md:1)
   - 当前第十五刀第二步已在 service-only 边界内完成：
     - `memory / postgres` metadata store factory
     - `localfs` provider/object-storage adapter seam
     - provider-backed `upload-sessions / complete / download-url`
   - 当前 desktop 仍保持：
     - 0 个新业务写文件
     - 仅保留 regression-only verification
   - 当前下一步只进入：
     - `R22-S3 asset provider/object-storage regression & acceptance`
98. `R22-S3 asset provider/object-storage regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r22-s3-asset-provider-object-storage-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r22-s3-asset-provider-object-storage-regression-acceptance-v1.md:1)
   - 当前第十五刀已整体验收通过：
     - `R22-S1 asset provider/object-storage truth planning`
     - `R22-S2 asset provider/object-storage implementation`
     - `R22-S3 asset provider/object-storage regression & acceptance`
   - 当前 desktop regression-only 验证已通过：
     - `npm run build -w @kt4/communication`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main: 178 pass / 0 fail`
   - 当前构建后的 desktop `asset-client` 已对真实 `kt4-asset-service` 跑通：
     - `ingestRemote`
     - `createUploadSession`
     - `completeUploadSession`
     - `createDownloadUrl`
   - 当前下一步只进入：
     - `R23 sixteenth-slice candidate re-evaluation`
99. `R23 sixteenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r23-sixteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-sixteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r23-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-agent-task-cards-v1.md:1)
   - 当前第十六刀主线已冻结为：
     - `translation async truth / service-gap closure`
   - 当前裁决已明确：
     - translation lane 的剩余真阻断在 service-side async truth
     - `plugin governance` 保留为强候选，但继续排在 `R23` 之后
     - 历史 `kt4-desktop / KT4_*` 语义清理与 `@kt4/* -> @kt4/*` 包级改名继续延期
   - 当前第十六刀明确不做：
     - `google-local` cutover
     - preview / send-gate / message-display 重写
     - desktop async polling UI
     - package rename
     - 历史语义清理
   - 当前下一步只进入：
     - `R23-S1 translation async truth / service-gap planning`
100. `R23-S1 translation async truth / service-gap planning` 已完成并接受：
   - 已新增 [kt4-r23-s1-translation-async-truth-service-gap-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-s1-translation-async-truth-service-gap-planning-v1.md:1) 和 [kt4-r23-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-s1-agent-task-cards-v1.md:1)
   - 当前第十六刀已进一步冻结为：
     - `kt4-translation-dispatch-service` 负责：
       - `POST /api/v1/translations/results`
       - `GET /api/v1/translations/tasks/{taskId}`
       - bounded async task lifecycle truth
       - minimal `NATS / JetStream` message-flow seam
     - `kt4-gateway-service` 保持 regression-only
     - desktop 保持 regression-only
   - 当前 desktop seam 已明确保持不变：
     - `google-local` 仍为 primary
     - `remote-runtime` 仍为 fallback-only
     - `ai-context` 仍走 canonical `gateway -> dispatch`
     - consumer 继续消费同步 `Promise<TranslationResultV1>`
   - 当前明确不做：
     - desktop async polling UI
     - preview / send-gate / message-display 重写
     - plugin governance 抢跑
     - package rename / 历史语义清理抢跑
   - 当前下一步只进入：
     - `R23-S2 translation async truth implementation`
101. `R23-S2 translation async truth implementation` 已完成并接受：
   - 已新增 [kt4-r23-s2-translation-async-truth-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-s2-translation-async-truth-implementation-v1.md:1)
   - 当前第十六刀第二步只在 `kt4-translation-dispatch-service` 内完成：
     - `POST /api/v1/translations/results`
     - `GET /api/v1/translations/tasks/{taskId}`
     - bounded async task lifecycle truth
     - minimal message-flow seam
   - 当前 desktop 继续保持 regression-only：
     - `google-local` 仍为 primary
     - `remote-runtime` 仍为 fallback-only
     - `ai-context` 仍走 canonical `gateway -> dispatch`
     - consumer 继续消费同步 `Promise<TranslationResultV1>`
   - 当前未新增 desktop 业务写入文件
   - 当前下一步只进入：
     - `R23-S3 translation async truth regression & acceptance`
102. `R23-S3 translation async truth regression & acceptance` 已完成并接受：
   - 已新增 [kt4-r23-s3-translation-async-truth-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r23-s3-translation-async-truth-regression-acceptance-v1.md:1)
   - 当前已验证 desktop sync facade 未被第十六刀打坏：
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main: 178 pass / 0 fail`
     - live seam proof：
       - success：`desktop -> gateway -> dispatch`
       - business failure：`translation_dispatch_unavailable`
       - transport failure：`translation_gateway_upstream_unavailable`
   - 当前第十六刀已整体验收通过：
     - `R23-S1 translation async truth / service-gap planning`
     - `R23-S2 translation async truth implementation`
     - `R23-S3 translation async truth regression & acceptance`
   - 当前下一步只进入：
     - `R24 seventeenth-slice candidate re-evaluation`
103. `R24 seventeenth-slice candidate re-evaluation` 已完成并接受：
   - 已新增 [kt4-r24-seventeenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-seventeenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r24-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-agent-task-cards-v1.md:1)
   - 当前第十七刀主线已冻结为：
     - `plugin governance / service-gap closure`
   - 当前裁决已明确：
     - `kt4-plugin-service` 的剩余 draft / release / rollback / rule-engine / audit 已成为更强候选
     - `@kt4/* -> @kt4/*` package rename 继续延期
     - 历史 `kt4-desktop / KT4_*` 语义清理继续延期
   - 当前第十七刀明确不做：
     - package rename 抢跑
     - 历史语义清理抢跑
     - plugin-host 大重写
     - runtime-control 实时联动抢跑
   - 当前下一步只进入：
     - `R24-S1 plugin governance planning`
104. `R24-S1 plugin governance planning accepted`：已新增 [kt4-r24-s1-plugin-governance-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-s1-plugin-governance-planning-v1.md:1) 和 [kt4-r24-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-s1-agent-task-cards-v1.md:1)，第十七刀当前已进一步冻结为最小 service-side governance 闭环：
   - 当前唯一 truth owner 固定为：
     - `kt4-plugin-service`
   - 当前最小治理面已冻结为：
     - `draft`
     - `release`
     - `rollback`
     - `rule-engine`
     - `release audit`
   - 当前 desktop 已明确保持 regression-only：
     - 继续只保留 `resolve / debug-session / override` consume seam
     - 当前本刀 `0` 个 desktop 业务写入文件
   - 当前继续明确延期：
     - `@kt4/* -> @kt4/*` package rename
     - 历史 `kt4-desktop / KT4_*` 语义清理
   - 当前下一步只进入：
     - `R24-S2 plugin governance implementation`
105. `R24-S2 plugin governance implementation accepted`：已新增 [kt4-r24-s2-plugin-governance-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-s2-plugin-governance-implementation-v1.md:1)，第十七刀第二步当前已完成 service-side governance 落地：
   - 当前 `kt4-plugin-service` 已新增：
     - `POST /api/v1/plugins/drafts`
     - `POST /api/v1/plugins/releases`
     - `POST /api/v1/plugins/rollbacks`
     - `GET /api/v1/plugins/release-audit`
   - 当前 `rule-engine` 第一版已在 service-side 收口：
     - `releaseChannel`
     - `platforms`
     - `userIds`
     - `teamIds`
   - 当前 desktop 继续保持 regression-only：
     - 本刀 `0` 个 desktop 业务写入文件
     - 现有 `resolve / debug-session / override` consume seam 不变
   - 当前下一步只进入：
     - `R24-S3 plugin governance regression & acceptance`
106. `R24-S3 plugin governance regression & acceptance accepted`：已新增 [kt4-r24-s3-plugin-governance-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r24-s3-plugin-governance-regression-acceptance-v1.md:1)，第十七刀当前已整体验收通过：
   - 当前已验证：
     - `eval "$(goenv init -)" && goenv shell 1.26.1 && go test ./...` for `kt4-plugin-service`
     - `git -C repos/kt4-plugin-service diff --check`
     - `npm run build -w @kt4/desktop-main`
     - `npm run test:desktop-main`
     - `desktop-main: 178 pass / 0 fail`
   - 当前 live smoke 已证明：
     - `draft -> release -> resolve -> release-audit -> rollback`
     - targeted governance rule 可命中 `teamId`
   - 当前 desktop 继续保持 regression-only：
     - 本刀仍是 `0` 个 desktop 业务写入文件
   - 当前下一步只进入：
     - `R25 eighteenth-slice candidate re-evaluation`
107. `R25 eighteenth-slice candidate re-evaluation accepted`：已新增 [kt4-r25-eighteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-eighteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r25-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-agent-task-cards-v1.md:1)，第十八刀当前主线已冻结为 package identity closure：
   - 当前主线已固定为：
     - `@kt4/* -> @kt4/* package identity closure`
   - 当前继续明确延期：
     - 历史 `kt4-desktop / KT4_*` 语义清理
     - deeper translation / plugin residual tails
   - 当前裁决已明确：
     - package rename 先收构建层和 workspace 身份，不混运行时兼容清理
     - 历史语义清理必须后移为独立切片
   - 当前下一步只进入：
     - `R25-S1 package identity closure planning`
108. `R25-S1 package identity closure planning accepted`：已新增 [kt4-r25-s1-package-identity-closure-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-s1-package-identity-closure-planning-v1.md:1) 和 [kt4-r25-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-s1-agent-task-cards-v1.md:1)，第十八刀当前已进一步冻结为最小 mechanical rename 闭环：
   - 当前允许改的只限：
     - workspace `name`
     - workspace internal dependency names
     - source/test import specifiers
     - root scripts / selectors
     - `package-lock.json`
     - 命令型开发文档
   - 当前明确禁止改：
     - `kt4-desktop:` IPC channel
     - `kt4-window:*`
     - `KT4_*` env vars / fallback names
     - `kt4-desktop-*` localStorage keys
     - preload / bridge names
     - renderer 业务逻辑
   - 当前最小验收口径已冻结为：
     - `npm run build:packages`
     - `npm run build:apps`
     - `npm run test:desktop-main`
     - `npm run verify:desktop-shell`
   - 当前下一步只进入：
     - `R25-S2 package identity closure implementation`
109. `R25-S2 package identity closure implementation accepted`：已新增 [kt4-r25-s2-package-identity-closure-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-s2-package-identity-closure-implementation-v1.md:1)，第十八刀当前已完成 mechanical rename 主实现：
   - 当前已完成：
     - workspace `name`
     - workspace internal dependency names
     - source/test import specifiers
     - root scripts / selectors
     - `package-lock.json`
     - 命令型开发文档
   - 当前已验证：
     - `npm run build:packages`
     - `npm run build:apps`
     - `npm run test:desktop-main`
     - `npm run verify:desktop-shell`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main: 178 pass / 0 fail`
     - `node_modules/@kt4/*` workspace links已重建
     - 活跃代码/包/脚本面已无 `@kt4/*` 残留
   - 当前继续明确延期：
     - 历史 `kt4-desktop / KT4_*` 语义清理
     - 仅历史规划文档中的 `@kt4/*` 文字残留
   - 当前下一步只进入：
     - `R25-S3 package identity closure regression & acceptance`
110. `R25-S3 package identity closure regression & acceptance accepted`：已新增 [kt4-r25-s3-package-identity-closure-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r25-s3-package-identity-closure-regression-acceptance-v1.md:1)，第十八刀当前已整体验收通过：
   - 当前验收已通过：
     - `npm run build:packages`
     - `npm run build:apps`
     - `npm run test:desktop-main`
     - `npm run verify:desktop-shell`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main: 178 pass / 0 fail`
     - `15` 个 workspace 包名已统一为 `@kt4/*`
     - 活跃 `apps / packages / package.json / package-lock.json / scripts` 已无 `@kt4/*`
   - 当前仍明确延期：
     - 历史 `kt4-desktop / KT4_*` 语义清理
     - 历史规划/归档文档中的 `@kt4/*` 文本残留
   - 当前下一步只进入：
     - `R26 nineteenth-slice candidate re-evaluation`
111. `R26 nineteenth-slice candidate re-evaluation accepted`：已新增 [kt4-r26-nineteenth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-nineteenth-slice-candidate-reevaluation-v1.md:1) 和 [kt4-r26-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-agent-task-cards-v1.md:1)，第十九刀当前主线已冻结为历史语义清理：
   - 当前主线已固定为：
     - 历史 `kt4-desktop / KT4_*` 语义清理
   - 当前 blast radius 已补证：
     - `KT4_*` env / fallback 引用仍有 `18`
     - `kt4-desktop:` IPC 引用仍有 `177`
     - `kt4-window:*` IPC 引用仍有 `18`
     - `kt4-desktop-*` localStorage / stable key residue 仍有 `10`
     - 一般 `kt4-desktop` 文本残留仍有 `295`
   - 当前裁决已明确：
     - 这刀是语义清理，不是再次 package rename
     - 必须区分可直接改的产品/开发文案，与需要兼容别名迁移的运行时标识
     - 更深的 translation / plugin residual tails 继续后移
   - 当前下一步只进入：
     - `R26-S1 historical semantics cleanup planning`
112. `R26-S1 historical semantics cleanup planning accepted`：已新增 [kt4-r26-s1-historical-semantics-cleanup-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-s1-historical-semantics-cleanup-planning-v1.md:1) 和 [kt4-r26-s1-agent-task-cards-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-s1-agent-task-cards-v1.md:1)，第十九刀当前已进一步冻结为两段式历史语义清理闭环：
   - 当前已冻结两类实现层：
     - direct rename-safe product/developer semantics cleanup
     - runtime compatibility cleanup through `canonical + legacy alias`
   - 当前运行时兼容迁移策略已冻结为：
     - env：`KT4_*` first, `KT4_*` fallback
     - preload / bridge：暴露 KT4 canonical globals，并保留 KT4 alias
     - IPC：注册 KT4 canonical channels，并保留 KT4 alias
     - localStorage：读 KT4 first / KT4 fallback，写 KT4 并保留 KT4 mirror
   - 当前继续明确延期：
     - `kt4-media` protocol rename
     - DOM/data-marker/CSS class `kt4-*` rename
     - tmp/test-prefix rename
     - 历史 archive docs mass rewrite
   - 当前最小允许写入面已冻结为：
     - `README.md`
     - `scripts/dev-desktop-debug.sh`
     - `apps/desktop-renderer/index.html`
     - `apps/*/package.json`
     - `packages/*/package.json`
     - `apps/desktop-main/src/dotenv.ts`
     - `apps/desktop-main/src/index.ts`
     - `apps/desktop-main/src/contact-profile-ipc.ts`
     - `apps/desktop-preload/src/index.ts`
     - `apps/desktop-renderer/src/App.tsx`
   - 当前下一步只进入：
     - `R26-S2 historical semantics cleanup implementation`
113. `R26-S2 historical semantics cleanup implementation accepted`：已新增 [kt4-r26-s2-historical-semantics-cleanup-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-s2-historical-semantics-cleanup-implementation-v1.md:1)，第十九刀第二步当前已在冻结写入面内完成受控历史语义实现：
   - 当前已完成的 direct cleanup 包括：
     - `README.md`、`apps/desktop-renderer/index.html`、`apps/*/package.json`、`packages/*/package.json` 的产品/开发文案收口到 `kt4-desktop-client`
     - `scripts/dev-desktop-debug.sh` 的 KT4-first env 解析和 dual export
     - `apps/desktop-main/src/index.ts` 的 KT4 canonical IPC alias helper 与日志前缀收口
     - `apps/desktop-main/src/dotenv.ts` 的 `.kt4-desktop` / `KT4_DESKTOP_ENV_FILE` first 策略
     - `apps/desktop-preload/src/index.ts` 的 `kt4Desktop / kt4RuntimeBridge / kt4Window` canonical globals 暴露
     - `apps/desktop-renderer/src/App.tsx` 的 KT4-first localStorage 读取、KT4 mirror 双写和 canonical global 优先
   - 当前继续明确保留的兼容面包括：
     - `KT4_*` env fallback
     - `kt4-desktop:` IPC alias
     - `kt4-window:*` IPC alias
     - legacy localStorage mirror keys
   - 当前验证已通过：
     - `npm run build:apps`
     - `npm run verify:desktop-shell`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main: 178 pass / 0 fail`
   - 当前下一步只进入：
     - `R26-S3 historical semantics cleanup regression & acceptance`
114. `R26-S3 historical semantics cleanup regression & acceptance accepted`：已新增 [kt4-r26-s3-historical-semantics-cleanup-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r26-s3-historical-semantics-cleanup-regression-acceptance-v1.md:1)，第十九刀当前已整体验收通过：
   - 当前验收已通过：
     - `npm run build:apps`
     - `npm run verify:desktop-shell`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main: 178 pass / 0 fail`
     - direct product/developer semantics 已优先收口到 `kt4-desktop-client`
     - KT4 canonical env/global/localStorage 路径已建立，并保留 KT4 compatibility alias
     - `rg -n "kt4-desktop-preload-ok|<title>kt4-desktop</title>|\\[kt4-desktop\\]" repos/kt4-desktop-client` 已无命中
   - 当前仍明确延期：
     - `kt4-media` protocol rename
     - DOM/data-marker/CSS `kt4-*` rename
     - tmp/test-prefix rename
     - 历史 archive docs mass rewrite
   - 当前下一步只进入：
     - `R27 twentieth-slice candidate re-evaluation`
115. `R27 twentieth-slice candidate re-evaluation accepted`：已新增 [kt4-r27-twentieth-slice-candidate-reevaluation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r27-twentieth-slice-candidate-reevaluation-v1.md:1)，当前固定 backlog 的第 20 刀已冻结为活跃运行面最终残留收口：
   - 当前主线已固定为：
     - `active runtime historical residue closure`
   - 当前只收活跃运行面的历史残留：
     - `kt4-media` protocol
     - Telegram / WhatsApp runtime 内部 `__kt4*` marker
     - `kt4RuntimeBridge` / `KT4Runtime` 活跃包装点
     - active README 最后一处 `kt4-desktop` 文案
   - 当前继续明确不做：
     - `kt4-desktop:` / `kt4-window:*` IPC handler 全量重命名
     - `KT4_*` env fallback 移除
     - legacy localStorage mirror 移除
     - archive docs mass rewrite
116. `R27-S1 final active residue closure implementation accepted`：已新增 [kt4-r27-s1-final-active-residue-closure-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r27-s1-final-active-residue-closure-implementation-v1.md:1)，第 20 刀当前已完成活跃运行面的最终残留实现：
   - 当前已完成：
     - `kt4-media` canonicalization，并保留 `kt4-media` handle fallback
     - Telegram / WhatsApp runtime marker 统一到 `__kt4*`
     - runtime argument flag 统一到 `--kt4-runtime-*`
     - preload 改为 `KT4-first` runtime arg 解析，保留 KT4 fallback
     - `plugin-host` 暴露 `KT4Runtime` canonical registry，并保留 `KT4Runtime` alias
     - active README 中最后一处 `kt4-desktop` 文案收口
117. `R27-S2 final active residue closure regression & acceptance accepted`：已新增 [kt4-r27-s2-final-active-residue-closure-regression-acceptance-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r27-s2-final-active-residue-closure-regression-acceptance-v1.md:1)，第 20 刀当前已整体验收通过：
   - 当前验收已通过：
     - `npm run build:packages`
     - `npm run build:apps`
     - `npm run test:desktop-main`
     - `npm run verify:desktop-shell`
     - `git -C repos/kt4-desktop-client diff --check`
   - 当前结果：
     - `desktop-main: 178 pass / 0 fail`
     - `kt4-media` 已成为 canonical protocol
     - active runtime marker 已统一为 `__kt4*`
     - 活跃 apps / packages README 中已无 `kt4-desktop`
   - 当前固定 backlog 已收口；后续若继续，只应重新发起新的候选重评
118. `R28 bus4 unified backend cutover planning accepted`：已新增 [kt4-r28-bus4-unified-backend-cutover-planning-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r28-bus4-unified-backend-cutover-planning-v1.md:1)，当前已冻结新的环境接入切片：
   - 当前目标：
     - 将 KT4 客户端业务后端默认入口统一到 `https://<business-backend-domain>`
     - 去掉业务路径上的隐式 `localhost / 127.0.0.1:*` 默认值
     - 去掉业务路径上的 `KT4_*` 服务地址 fallback
   - 当前明确保留：
     - `KT4_*_SERVICE_URL` 作为显式 debug override
     - 非业务用途的本地 IP：
       - Vite dev host
       - CDP remote debugging
       - 本地代理骨架
   - 当前最小写入面已冻结为：
     - `apps/desktop-main/src/index.ts`
     - `apps/desktop-main/src/dotenv.ts`
     - `README.md`
     - `docs/local-development.md`
     - `scripts/dev-desktop-debug.sh`
   - 当前唯一外部阻断：
     - 开发机本地 `<domain-suffix>` split-DNS 污染
   - 当前下一步只进入：
     - `R28-S1 bus4 unified backend cutover implementation`
119. `R28-S1 bus4 unified backend cutover implementation accepted`：已新增 [kt4-r28-s1-bus4-unified-backend-cutover-implementation-v1.md](/Volumes/AiWorkSpace/KT/nkt/docs/kt4-r28-s1-bus4-unified-backend-cutover-implementation-v1.md:1)，当前客户端默认业务后端入口已切到 `https://<business-backend-domain>`：
   - 当前已完成：
     - `KT4_BACKEND_BASE_URL` 成为统一后端 host override
     - 未设置 `KT4_BACKEND_BASE_URL` 时默认使用 `https://<business-backend-domain>`
     - `KT4_*_SERVICE_URL` 继续仅作为显式 debug override
     - 活跃业务服务 base URL 选择已移除 `KT4_*` 服务地址 fallback
     - 活跃业务服务 base URL 选择已移除隐式 `127.0.0.1:180xx` 默认值
     - env 文件加载已移除 `.kt4-desktop` 与 `KT4_DESKTOP_ENV_FILE` fallback
     - 本机 `~/.kt4-desktop/.env.local` 已收口到 `KT4_BACKEND_BASE_URL=https://<business-backend-domain>`
   - 当前保留：
     - Vite renderer dev host
     - CDP remote debugging
     - 单元测试 mock URL
   - 当前验证已通过：
     - `npm run build:apps`
     - `npm run test:desktop-main`
     - `npm run verify:desktop-shell`
   - 当前结果：
     - `desktop-main: 183 pass / 0 fail`
   - 当前外部注意事项：
     - 这台开发 Mac 仍存在 `/etc/resolver/<domain-suffix>` split-DNS 污染，可能影响本机直接访问 `<business-backend-domain>`
     - 客户端代码和本机 KT4 env 已不再要求客户机器修改 DNS 或调用原始后端 IP

## 约束

- 客户端只允许消费 `kt4-*` 服务，不回退到 `kt4-*` 运行路径。
- 不把后台宿主、私有化控制面或业务插件逻辑塞进桌面客户端。
- 不在第二刀里直接继续消费 `kt4-contact-profile-service`、`kt4-asset-service`、`kt4-plugin-registry` 或 `kt4-plugin-control-service` 作为 KT4 正式运行依赖。
- 不因为仓已经重命名，就假装内部迁移已经全部完成。
