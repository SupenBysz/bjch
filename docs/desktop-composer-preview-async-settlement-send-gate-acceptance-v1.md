# 输入框翻译预览异步结算与消费模式门禁验收文档 v1

## 文档状态

- 创建日期：2026-05-11
- 文档类型：验收文档
- 当前状态：已锁定
- 适用仓库：kt4-desktop-client、kt4-translation-dispatch-service、kt4-billing-service；kt4-gateway-service 仅在需透传诊断字段或补身份时涉及
- 客户端真实源码：`local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 锁定需求：`docs/desktop-composer-preview-async-settlement-send-gate-requirements-v1.md`
- 锁定迭代计划：`docs/desktop-composer-preview-async-settlement-send-gate-iteration-plan-v1.md`
- 长程任务：`docs/desktop-composer-preview-async-settlement-send-gate-unattended-task-v1.md`

## 验收目标

本验收文档用于约束本轮消费模式翻译链路修复是否真正闭环。验收重点不是只看客户端是否能翻译，而是确认以下链路同时成立：

1. 客户端输入框预览翻译不被端口/按天模式下的字符余额门禁拖慢或误阻断。
2. 服务端按 effective mode 做最终结算，端口/按天模式不扣字符。
3. 发送阶段不再触发翻译，只复用匹配译文并执行风控。
4. 历史消息翻译不走发送风控，也不走发送阶段字符门禁。
5. 异步结算、重试、幂等和归档可追溯。

## 验收范围

### 必须验收

1. 字符模式翻译预览与异步结算。
2. 端口模式跳过客户端字符门禁，服务端权益校验且不扣字符。
3. 按天模式跳过客户端字符门禁，服务端权益校验且不扣字符。
4. 客户端 observed mode 与服务端 effective mode 冲突时刷新重试，不静默扣字符。
5. Google 普通翻译通道输入框预览。
6. GPT 默认输入翻译通道输入框预览。
7. no-op 无需翻译场景。
8. 点击发送复用 `preparedTranslation` 且只走风控。
9. 历史消息展示翻译和手动翻译。
10. Telegram 与 WhatsApp 双平台运行态。

### 不作为本轮验收

1. 独立 AI token / 余额计费体系。
2. Google 官方付费 API 切换。
3. 历史消息批量自动补译。
4. 右侧 AI 按钮上下文生成回复能力重构。
5. 风控规则体系改造。

## 功能验收清单

| 编号 | 场景 | 预期结果 | 验收方式 |
| --- | --- | --- | --- |
| A1 | `character` 模式，字符余额充足，输入框翻译 | 先展示译文，异步结算后扣字符 | 单测 + settlement 日志 |
| A2 | `character` 模式，字符余额不足 | 普通翻译预览被阻断，提示字符不足 | 单测 + 手动验证 |
| A3 | `port` 模式，字符余额为 0 | 预览翻译不被字符门禁阻断，服务端不扣字符 | 单测 + billing ledger 验证 |
| A4 | `day` 模式，字符余额为 0 | 预览翻译不被字符门禁阻断，服务端不扣字符 | 单测 + billing ledger 验证 |
| A5 | `port` 权益不可用 | 不展示为字符不足，提示端口权益不可用 | 服务端测试 + 客户端提示验证 |
| A6 | `day` 权益不可用 | 不展示为字符不足，提示按天权益不可用 | 服务端测试 + 客户端提示验证 |
| A7 | observed mode 为 `port/day`，服务端 effective mode 为 `character` | 返回模式变化，客户端刷新后重试，不静默扣字符 | 服务端契约测试 + 客户端重试验证 |
| A8 | observed mode 为 `character`，服务端 effective mode 为 `port/day` | 返回模式变化，客户端刷新后按 latest effective mode 重试 | 服务端契约测试 + 客户端重试验证 |
| A9 | no-op 无需翻译 | 生成 `not_required`，不扣量，可发送 | 单测 |
| A10 | 缓存命中 | 不重复翻译，不重复结算 | 单测 |
| A11 | 相同 fingerprint 重复 settle | 幂等返回，不重复扣量 | 服务端测试 |
| A12 | retry settlement | 保持实际 settlement mode，不回退到 `character` | 服务端测试 |
| A13 | 点击发送 | 不触发翻译，只执行一次风控 | 网络日志 + 单测 |
| A14 | 旧译文匹配新输入 | 阻断发送并提示内容已变化 | 单测 |
| A15 | 历史消息翻译 | 不触发发送风控，不走发送字符门禁 | 单测 |
| A16 | Telegram 输入框 | 不丢焦、不跳动、不覆盖新输入 | CDP 截图 + 操作验证 |
| A17 | WhatsApp 输入框 | 不丢焦、不跳动、不覆盖新输入 | CDP 截图 + 操作验证 |

## 数据与账务验收

1. 字符模式必须产生字符扣减 ledger。
2. 端口模式不得产生字符扣减 ledger。
3. 按天模式不得产生字符扣减 ledger。
4. 端口/按天模式 usage 归档必须记录：
   - `observedConsumptionMode`
   - `effectiveConsumptionMode`
   - `billingResourceType`
   - `chargedCharCount=0`
   - `billingStatus=prechecked`
5. no-op 归档必须记录 `billingStatus=not_required`。
6. 模式冲突必须可诊断，不能只留下通用失败。

## 当前验证记录

更新时间：2026-05-11

已完成自动化验证：

1. `cd /data/Kt/repos/kt4-translation-dispatch-service && go test ./...`
   - 结果：通过。
   - 覆盖：字符模式原有链路、端口/按天预检不扣字符、observed/effective mode 冲突不计费、client execution prepare/complete/settle。
2. `cd /data/Kt/repos/kt4-translation-dispatch-service && go build ./cmd/server`
   - 结果：通过。
3. `cd /data/Kt/repos/kt4-billing-service && go test ./...`
   - 结果：通过。
4. `ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-main && npm run test:desktop-main'`
   - 结果：通过，`230` 个 desktop-main 测试通过。
   - 覆盖：客户端翻译预览、发送门禁、Telegram / WhatsApp 托管输入框、历史消息翻译、runtime bridge 相关单测。

部署与运行态验证：

1. 已部署 `kt4-translation-dispatch-service` 到 `bjch-admin`，`systemctl is-active kt4-translation-dispatch-service` 为 `active`。
2. 已通过服务本机健康检查：`curl -fsS http://127.0.0.1:18086/healthz` 返回 `OK`。
3. 已通过服务本机 capabilities 检查：`/api/v1/translations/capabilities` 返回 `translation-capabilities-v1`。
4. 公网网关 `https://api.bjch.cc/api/v1/translations/capabilities` 返回 `401`，符合网关鉴权预期，不能作为服务不可用判断。
5. 已在 local-dev 编译并重启客户端，CDP `9222` 可用。
6. 已完成主窗口与 Telegram CDP 截图：
   - `logs/cdp-main-2026-05-11-0506.png`
   - `logs/cdp-telegram-2026-05-11-0506.png`
7. Telegram CDP 验证信息：标题 `Gm`，URL `https://web.telegram.org/a/#7059984653`，页面尺寸 `1168x720`。
8. WhatsApp 端口当前在主窗口显示 `未登录`，CDP 未出现可截图的 WhatsApp page target；待用户登录或切换可用 WhatsApp 端口后补验。
9. 尚未使用真实 `character/port/day` 账户完成端到端账务 ledger 验证。

未完成项不允许标记最终验收通过；当前状态为“服务端已部署、客户端已重启、Telegram 运行态已截图，WhatsApp 登录态与真实账务 ledger 待补验”。

## 文案验收

用户可见文案必须短，不暴露技术错误码。

| 场景 | 文案 |
| --- | --- |
| 翻译中发送 | 译文生成中，请稍后发送 |
| 翻译失败发送 | 译文生成失败，请重试翻译 |
| 内容变化 | 内容已变化，请等待新译文 |
| 字符不足 | 可用字符不足，暂不能生成译文 |
| 端口不可用 | 当前端口权益不可用 |
| 按天不可用 | 当前按天权益不可用 |
| 模式变化 | 消费模式已更新，请重试 |

## 自动化验证命令

客户端真实源码：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run test:desktop-main'
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-main'
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run build -w @kt4/desktop-main'
```

服务端：

```bash
cd /data/Kt/repos/kt4-translation-dispatch-service
go test ./...

cd /data/Kt/repos/kt4-billing-service
go test ./...
```

运行态：

```bash
# P7 阶段记录实际 CDP 端口、页面、截图路径、网络日志和 settlement 日志。
```

## 通过标准

以下全部成立才允许标记验收通过：

1. A1-A17 全部通过，未覆盖项必须说明原因并获得用户确认。
2. `port/day` 模式没有任何字符扣减记录。
3. observed mode 冲突不会静默扣字符。
4. 发送阶段没有新的翻译请求。
5. 发送风控仍检查最终发送文本。
6. Telegram / WhatsApp 均完成运行态截图和网络日志验证。
7. 所有自动化测试通过。
8. 长程任务文档归档验证命令、结果、残余风险和最终 git status。

## 不通过处理

1. 任一模式发生误扣字符，必须阻断发布。
2. 任一发送路径绕过风控，必须阻断发布。
3. 任一 retry 路径回退到固定 `character`，必须阻断发布。
4. 任一平台输入框出现丢焦、跳动或覆盖新输入，必须阻断体验交付。
5. 验收失败不得通过删减需求方式关闭，必须修复或记录阻塞并等待用户决策。
