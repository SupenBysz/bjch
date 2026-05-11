# 客户端在线设备远程调试迭代计划 V1

状态：已锁定

创建日期：2026-05-11

锁定日期：2026-05-11

适用仓库：`kt4-desktop-client`

真实源码入口：`local-dev:/Volumes/DataDocument/CodeSpace/bj`

需求方案：`docs/desktop-online-device-remote-debugging-requirements-v1.md`

长程任务：待创建

## 执行状态入口

### 当前阶段

P0 待启动：需求方案和迭代计划已锁定，未进入实现，未创建长程执行文档。

### 状态记录

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 需求方案 | 已锁定 | `docs/desktop-online-device-remote-debugging-requirements-v1.md` |
| 迭代计划 | 已锁定 | 当前文件 |
| 长程执行文档 | 待创建 | 下一步创建并补齐回链 |
| 实现开发 | 未开始 | 本阶段只做文档，不改实现 |
| 支线改动 | 已提交 | 通知品牌 LOGO 修复已独立提交，后续主线实现仍必须保持改动边界 |
| 跨仓库依赖 | 待 P0 确认 | 后台入口、服务端会话控制面、权限校验和审计落库需在 P0 明确仓库归属 |

### 状态更新规则

1. 任何阶段开始前必须先更新本文档状态。
2. 锁定后创建长程任务文档，并在本文档补齐长程任务引用。
3. 实现阶段每完成一个阶段，必须在长程任务文档记录验证命令、结果和风险。
4. 如发现需求与实现冲突，必须回到需求方案修订，不得直接裁剪。

## 迭代目标

第一版交付一个生产级可用的在线设备远程调试基础能力，优先解决“无需重启的受控诊断”和“运行时 WebContents debugger attach”，为后续完整 CDP 隧道打基础。

目标拆分：

1. 后台或服务端能够发起目标设备调试会话。
2. 客户端能够接收会话并执行白名单诊断命令。
3. 客户端能够不重启采集 L1 诊断信息。
4. 客户端能够按需对目标 WebContents 进行 L2 受控 debugger attach。
5. 全链路具备 token、TTL、设备绑定、审计和脱敏。
6. 保留 L3 完整 CDP 的方案接口，但第一版不默认交付公网远程 DevTools。

## 范围约束

### 必须做

1. 调试会话模型和状态机。
2. 客户端 debug-agent 正式化。
3. L1 无侵入诊断命令。
4. L2 运行时 debugger attach 命令。
5. 命令白名单、敏感信息脱敏、审计事件。
6. 会话超时、取消、断线恢复和自动清理。
7. 与现有 CDP dev 模式的边界说明。
8. 跨仓库依赖清单和阻塞记录。

### 禁止做

1. 不裸开公网 CDP。
2. 不开放任意 JS 执行。
3. 不默认读取 Cookie、localStorage、完整请求头。
4. 不修改社交平台页面业务状态。
5. 不影响输入框焦点和用户正在输入的内容。
6. 不把本功能与客服反馈、系统通知、翻译链路优化混在同一实现提交里。
7. 不在未确认后台 / 服务端归属时假装客户端已完成端到端闭环。

## 阶段计划

### P0：现状审计与入口确认

目标：确认现有调试相关代码事实和可复用入口。

任务：

1. 审计 `dev:desktop-debug` 和 `KT4_REMOTE_DEBUGGING_PORT`。
2. 审计 `configureDevRemoteDebugging()` 启动时机。
3. 审计现有 `webContents.debugger.attach()` 使用点和占用状态。
4. 审计 `packages/debug-agent` skeleton。
5. 审计 plugin debug session / runtime snapshot 现有契约。
6. 记录当前工作区状态，区分支线通知 LOGO 改动和主线改动。
7. 确认后台入口、服务端会话控制面、权限校验、审计落库分别归属哪个仓库。

门禁：

1. 必须只使用 `local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 必须记录现有未提交改动。
3. 不得进入实现前修改调试逻辑。
4. 未确认跨仓库归属不得进入 P5 实现。

### P1：调试会话契约设计

目标：定义服务端、后台、客户端之间的最小契约。

任务：

1. 定义 `debugSessionId`、target device、operator、expiresAt、capabilities。
2. 定义会话状态：created、requested、accepted、active、closing、closed、expired、failed。
3. 定义命令类型：snapshot、screenshot、activeElement、networkSummary、consoleSummary、domSummary、attachDebugger、detachDebugger。
4. 定义响应结构：success、errorCode、redacted、artifactIds、durationMs。
5. 定义审计事件：created、command_requested、command_completed、command_failed、expired、closed。

门禁：

1. 契约必须向后兼容现有 runtime snapshot。
2. capability 必须可白名单控制。
3. token 和 session 必须绑定设备。

### P2：客户端 debug-agent 正式化

目标：把 skeleton 变成可执行的受控诊断 agent。

任务：

1. 在主进程建立 debug-agent runtime。
2. 接入 runtime control 或现有 debug session 拉取机制。
3. 实现会话状态缓存和 TTL 定时清理。
4. 实现命令分发与白名单。
5. 实现命令执行互斥，避免并发 attach 冲突。
6. 会话结束时统一清理 debugger attach。

门禁：

1. 无有效会话不得执行命令。
2. 会话过期必须拒绝命令。
3. 清理失败必须进入日志。

### P3：L1 无侵入诊断

目标：无需重启、无需 attach，即可采集大部分排障证据。

任务：

1. 采集客户端版本、平台、窗口状态。
2. 采集当前工作区、平台 tab、页面 URL 摘要。
3. 采集最近网络错误摘要。
4. 采集最近控制台错误摘要。
5. 采集 activeElement 基础摘要。
6. 采集当前截图，按策略脱敏。
7. 输出诊断包 metadata。

门禁：

1. 不抢焦点。
2. 不触发页面 reload。
3. 不读取敏感会话值。
4. 截图采集失败不影响其它诊断命令。

### P4：L2 受控 WebContents debugger

目标：允许在不重启客户端的情况下排查 DOM、焦点、布局和网络问题。

任务：

1. 定位目标 WebContents。
2. 实现 attach / detach 生命周期。
3. 支持 DOM 摘要命令。
4. 支持元素 bounding box 和 activeElement 命令。
5. 支持 console/network 摘要命令。
6. 与现有主题同步 debugger attach 状态协同，避免互相 detach。

门禁：

1. 不开放任意 `Runtime.evaluate`。
2. 只允许内置模板命令。
3. attach 失败不得影响用户页面。
4. 命令超时必须自动释放。

### P5：后台与服务端最小闭环

目标：完成会话发起、权限校验、命令转发和审计。

任务：

1. 设计后台入口：设备列表或客服工单。
2. 服务端签发短期调试 token。
3. 服务端保存会话和命令审计。
4. 服务端将命令投递到客户端。
5. 服务端接收客户端结果并展示。
6. 后台展示诊断结果和脱敏提示。

门禁：

1. 未授权角色不可发起。
2. 不同机构不可跨机构调试。
3. 审计缺失不得上线。
4. 若后台或服务端仓库不在当前长程任务执行范围内，必须形成明确阻塞记录和后续仓库任务入口，不得标记端到端完成。

### P6：L3 完整 CDP 方案预留

目标：明确完整 CDP 的受控接入方式，但不作为第一版默认能力。

任务：

1. 记录当前重启式 CDP 的限制。
2. 设计安全隧道或本机 SSH 隧道方案。
3. 锁定 `127.0.0.1` 监听约束。
4. 明确高权限审批和 TTL。
5. 不在第一版交付公网 DevTools。

门禁：

1. 不得监听 `0.0.0.0`。
2. 不得将 CDP URL 直接暴露给普通后台用户。
3. 不得绕过审计。

### P7：验证与回归

目标：验证安全、稳定、不影响现有客户端体验。

验证项：

1. 无授权会话执行命令失败。
2. 过期会话执行命令失败。
3. 设备不匹配执行命令失败。
4. L1 诊断不重启客户端。
5. L2 attach 后 detach 正常。
6. 调试过程中输入框不丢焦。
7. 调试过程中社交页面不刷新。
8. 敏感字段脱敏。
9. 审计记录完整。
10. 现有本地 `dev:desktop-debug` 不受影响。

门禁：

1. 验证记录必须写入长程任务文档。
2. 至少覆盖 macOS 当前本地客户端。
3. 若涉及后台和服务端，必须记录对应仓库版本与部署状态。

## 质量验收标准

1. 调试会话具备完整状态机。
2. 调试命令具备白名单。
3. 会话 token 具备 TTL。
4. 命令执行结果有审计。
5. 敏感信息脱敏。
6. 无侵入诊断不重启。
7. 运行时 debugger attach 可自动释放。
8. 不影响用户输入焦点。
9. 不导致 WebView reload。
10. 不裸露公网 CDP。

## 对现有功能影响评估

1. 对普通客户端启动：无影响，默认不启用调试会话。
2. 对本地 CDP 开发模式：保留现有 `dev:desktop-debug` 行为。
3. 对主题同步：需要协调 `webContents.debugger` attach 占用，属于重点风险。
4. 对客服反馈：第一版不强耦合，后续可以把诊断结果附加到工单。
5. 对翻译、风控、输入框：不得产生焦点、reload、DOM 写入副作用。

## 风险与应对

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| CDP 权限过高 | 泄露会话和客户数据 | 第一版不裸开 CDP，命令白名单和脱敏 |
| debugger attach 冲突 | 主题同步或其它调试能力异常 | 建立 attach owner 和引用计数 |
| 截图隐私 | 泄露客户信息 | 默认脱敏，审计截图采集 |
| 远程命令影响输入 | 用户体验退化 | L1/L2 命令禁止 focus 和 DOM 写入 |
| 后台权限误配 | 越权调试 | 后端强校验角色、机构、设备 |

## 可接力说明

接力执行者必须按顺序阅读：

1. `docs/desktop-online-device-remote-debugging-requirements-v1.md`
2. 本迭代计划
3. 锁定后新增的长程任务文档
4. 当前 git status
5. 现有 debug-agent、runtime control、webContents debugger 代码

未创建长程任务文档前，不得开始实现。

## 锁定结论

本迭代计划与需求方案一致，已拆分阶段、范围、质量门槛、执行状态入口、跨仓库依赖和风险控制。

2026-05-11 复审结论：迭代计划达到可正式锁定标准，正式锁定。下一步必须基于锁定需求方案和锁定迭代计划创建长程开发任务 / 无人值守执行文档，并补齐回链后再进入实现。
