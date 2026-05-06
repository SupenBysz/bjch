# 客户端重粉检测后端实施交接 V1

状态：待交接
创建日期：2026-05-07
最近修订日期：2026-05-07

来源需求方案：`docs/desktop-duplicate-fan-detection-requirements-v1.md`
来源迭代计划：`docs/desktop-duplicate-fan-detection-iteration-plan-v1.md`
来源长程执行：`docs/desktop-duplicate-fan-detection-unattended-task-v1.md`
客户端冻结契约：`packages/contracts/src/duplicate-fan.ts`

## 文档目标

本文件用于把“客户端重粉检测”对后端的正式要求一次性交接清楚，避免出现：

1. 误把当前后台已有的 UID 预检工具当成桌面端重粉检测正式能力。
2. 误把旧接口直接扩展成不兼容的混合语义。
3. 客户端和后端各自实现一套同名但不同义的逻辑。

本文件只说明后端需要交付什么，不替代详细代码设计。

## 现状结论

### 1. 现有后台“重粉检测”不是桌面端要做的同一能力

当前后台已有的“重粉检测”在 `kt4-valid-contact-admin` 中，语义是：

1. 输入一批好友 UID。
2. 检查这些 UID 是否可计入有效粉 / 接粉统计。
3. 不创建工单。
4. 不影响接粉统计主流程。

代码事实：

1. 后台页面：
   - `kt4-valid-contact-admin/src/entry.tsx`
   - 入口页：`renderDuplicateCheckPage`
2. 页面说明：
   - “独立检测 UID 清单是否可计有效，不创建工单、不影响接粉统计。”
3. 调用接口：
   - `POST /api/v1/admin/plugins/kt4-valid-contact-admin/duplicate-contacts/check`
   - 上游转发到服务端：`POST /api/v1/duplicate-contacts/check`

### 2. 现有服务端接口仍是 UID 级预检接口

服务端当前实现位于：

1. `kt4-contact-profile-service/internal/transport/http/valid_contact.go`
2. `kt4-contact-profile-service/internal/domain/validcontact/model.go`
3. `kt4-contact-profile-service/internal/service/validcontact/service.go`

代码事实：

1. 当前请求模型只接受：
   - `platform`
   - `scopeType`
   - `scopeRefId`
   - `validityWindowDays`
   - `items[].contactUid`
2. 当前返回模型只包含：
   - `total`
   - `canCount`
   - `duplicateInBatch`
   - `invalid`
   - `items[].rawContactUid`
   - `items[].normalizedContactUid`
   - `items[].canCount`
   - `items[].reason`
3. 当前服务逻辑只做：
   - UID 归一化
   - 同批重复判断
   - 历史重复判断
   - 保护期命中判断
   - 最终给出“可计 / 不可计”

### 3. 桌面端重粉检测是另一层级的业务能力

桌面端重粉检测要解决的是：

1. 当前客户 / 当前线索是否与系统内已有客户重复。
2. 候选重复对象是谁。
3. 为什么命中。
4. 属于哪个业务员 / 账号。
5. 当前用户能否直接查看或跳转。
6. 是否已被人工确认重复或忽略。

因此：

1. **不是同一逻辑**。
2. **不能直接复用旧接口契约**。
3. **也不应完全独立重写另一套服务**。

正确做法是：

1. 继续放在 `kt4-contact-profile-service` 这个服务域内。
2. 复用底层公共能力：
   - 平台身份归一化
   - scope 解析
   - repository 查询
   - 保护期 / 历史接触判断
3. 新增桌面端正式能力接口与返回契约，不污染旧 UID 预检接口。

## 架构决策

### 决策 1：复用服务域，不复用旧接口

后端应复用：

1. `kt4-contact-profile-service`
2. 现有归一化能力
3. 现有 scope 解析与范围过滤能力
4. 现有联系人 / 历史接触 / 保护期数据基础

后端不应直接复用：

1. 旧的 `DuplicateContactCheckRequest`
2. 旧的 `DuplicateContactCheckResponse`
3. 旧的“是否可计有效”结果语义

### 决策 2：旧 UID 工具保留，新桌面能力独立成新契约

必须保留：

1. 当前后台 UID 预检工具的原有接口和行为。
2. 旧接口用于：
   - 工单侧 UID 清单预检
   - 可计有效判断

新增桌面端正式能力时：

1. 不得直接把旧接口改成候选重粉查询。
2. 不得让旧后台页面被新返回结构破坏。

## 推荐接口设计

### 推荐方案

新增一组独立接口，不复用旧 `duplicate-contacts/check` 的 transport 契约。

推荐路径：

1. `POST /api/v1/duplicate-fan/check`
2. `POST /api/v1/duplicate-fan/decisions`

如果服务 owner 明确要求沿用 `duplicate-contacts` 词根，也必须至少做成新的子路径，例如：

1. `POST /api/v1/duplicate-contacts/candidates/check`
2. `POST /api/v1/duplicate-contacts/decisions`

但无论如何：

1. **不得覆盖旧的 `/api/v1/duplicate-contacts/check` 语义**。

## 后端最小交付清单

### A. 正式检测请求契约

后端需要接受的正式检测请求应至少支持：

1. `platform`
2. `scopeType`
3. `scopeRefId`
4. `sourceMode`
5. `validityWindowDays`
6. `currentAccountId`
7. `currentInstanceId`
8. `currentConversationId`
9. `sourceIdentity`

`sourceIdentity` 至少支持：

1. `externalUid`
2. `username`
3. `phone`
4. `email`
5. `displayName`
6. `noteName`
7. `conversationTitle`
8. `country`
9. `language`

其中正式查询主键只要求支持：

1. `platform + externalUid`
2. `platform + username`
3. `phone`
4. `email`

其它字段只作为排序或弱匹配辅助信息。

### B. 正式检测返回契约

后端返回必须至少包含：

1. `requestId`
2. `sourceTarget`
3. `candidates[]`
4. `summary`
5. `generatedAt`

每个 candidate 必须至少包含：

1. `id`
2. `candidateTarget`
3. `customerName`
4. `platform`
5. `businessAccountId`
6. `businessAccountDisplayName`
7. `ownerUserId`
8. `ownerDisplayName`
9. `lastContactedAt`
10. `profileStatus`
11. `decisionStatus`
12. `decisionScope`
13. `accessMode`
14. `confidence`
15. `matchedFields[]`
16. `summaryText`
17. `conversationJumpTarget`
18. `profileJumpTarget`

### C. 命中依据与置信等级

后端必须给出结构化 `matchedFields[]`，至少支持：

1. `external_uid`
2. `username`
3. `phone`
4. `email`
5. `display_name`
6. `note_name`
7. `conversation_title`
8. `country`
9. `language`

每条 matched field 至少要有：

1. `kind`
2. `label`
3. `sourceValue`
4. `candidateValue`
5. `normalizedValue`

置信等级固定为：

1. `high`
2. `medium`
3. `low`

最低要求：

1. 同平台 + 同 `externalUid` => `high`
2. 同平台 + 同 `username` => 至少 `medium`
3. 同手机号 / 同邮箱归一化一致 => `high`
4. 纯昵称 / 姓名近似不得直接标 `high`

### D. 状态字段

后端必须拆开返回：

1. `profileStatus`
   - `profiled`
   - `unprofiled`
2. `decisionStatus`
   - `unprocessed`
   - `confirmed_duplicate`
   - `ignored`
3. `decisionScope`
   - 固定 `source_candidate_pair`
4. `accessMode`
   - `conversation`
   - `profile`
   - `summary`
   - `restricted`

这里的关键要求：

1. `profileStatus` 是档案状态。
2. `decisionStatus` 是关系判定状态。
3. 不能把两者混成一个字段。

### E. 处理动作契约

后端必须支持以下动作：

1. `confirm_duplicate`
2. `ignore`
3. `add_note`

动作请求至少包含：

1. `sourceTarget`
2. `candidateTarget`
3. `action`
4. `note`

动作返回至少包含：

1. `sourceTarget`
2. `candidateTarget`
3. `decisionStatus`
4. `decisionScope`
5. `note`
6. `updatedAt`
7. `updatedBy`

### F. 作用域约束

动作作用域必须锁定为：

1. 当前 `sourceTarget`
2. 当前 `candidateTarget`
3. 两者之间的一条关系记录

禁止实现成：

1. 客户主档案全局状态
2. 当前机构内同类候选的批量全局忽略
3. 跨机构全局共享忽略

### G. 访问降级信息

后端必须告诉客户端候选对象如何访问：

1. `conversation`
   - 可直接跳当前客户端已登录账号的对应会话
2. `profile`
   - 不能跳会话，但能打开客户档案
3. `summary`
   - 只有摘要，无可跳转句柄
4. `restricted`
   - 当前用户无权访问详情

这决定客户端能否显示：

1. 直接跳转
2. 查看档案
3. 仅看摘要
4. 受限提示

### H. 审计与持久化

后端至少需要持久化：

1. `sourceTarget`
2. `candidateTarget`
3. `decisionStatus`
4. `decisionScope`
5. `note`
6. `updatedAt`
7. `updatedBy`

否则客户端后续查询无法回显：

1. 已确认重复
2. 已忽略
3. 已备注

### I. 异常态与错误码

后端需要返回结构化错误语义，至少覆盖：

1. 参数不合法
2. 平台不支持
3. 范围无权限
4. 候选访问受限
5. 服务未就绪
6. 超时
7. 内部错误

客户端已经预留：

1. 查询前空态
2. 服务未就绪态
3. 失败态
4. 受限态
5. 不可跳转降级态

因此后端需要给明确的错误码或错误类别，不要只返回模糊文案。

## 不允许的实现方式

### 1. 直接改坏旧 UID 预检接口

不允许：

1. 让旧 `/api/v1/duplicate-contacts/check` 的请求字段和返回字段发生不兼容变化。
2. 让后台 `kt4-valid-contact-admin` 的 UID 工具页面被桌面端需求破坏。

### 2. 只返回模糊分数

不允许：

1. 只返回一个 `score`
2. 不返回命中字段
3. 不返回候选对象详情

### 3. 纯本地猜测兜底

不允许：

1. 客户端本地根据昵称、备注名、会话标题自己拼接“疑似结果”冒充正式结果。

### 4. 动作做成全局状态

不允许：

1. 忽略某个候选后，全机构未来都不再显示类似候选。
2. 确认重复后，自动全局合并客户档案。

## 推荐实施顺序

### 第一步：扩正式检测查询接口

先交付：

1. 正式请求契约
2. 正式响应契约
3. 最基础候选结果
4. 基础 matched fields 和 confidence

这是当前桌面端继续进入 P4 的最小前提。

### 第二步：补动作回写接口

再交付：

1. `confirm_duplicate`
2. `ignore`
3. `add_note`

这是当前桌面端进入 P4 / P5 的必要前提。

### 第三步：补权限与访问降级

最后完善：

1. `accessMode`
2. `conversationJumpTarget`
3. `profileJumpTarget`
4. `restricted` / `summary` 语义

## 最小解阻塞版本

如果后端需要分阶段交付，最快能解桌面端阻塞的最小版本是：

1. 新正式检测接口已支持：
   - `platform + externalUid`
   - `platform + username`
   - `phone`
   - `email`
2. 新正式检测接口已返回：
   - `sourceTarget`
   - `candidates[]`
   - `matchedFields[]`
   - `confidence`
   - `profileStatus`
   - `decisionStatus`
   - `accessMode`
3. 动作接口至少已支持：
   - `confirm_duplicate`
   - `ignore`
   - `add_note`

只要这三点到位，桌面端就可以继续进入：

1. 正式结果展示
2. 处理动作闭环
3. 真实运行态联调

## 验收口径

后端完成后，至少应满足：

1. 旧后台 UID 工具行为不变。
2. 桌面端正式接口可接：
   - WhatsApp
   - Telegram
3. 正式请求至少支持：
   - `platform + externalUid`
   - `platform + username`
   - `phone`
   - `email`
4. 正式返回至少包含：
   - 候选对象
   - 命中依据
   - 置信等级
   - 档案状态
   - 判定状态
   - 访问状态
5. 正式动作至少支持：
   - `confirm_duplicate`
   - `ignore`
   - `add_note`
6. 动作只作用于当前 `sourceTarget + candidateTarget` 关系，不产生未授权全局副作用。

## 一句话结论

后台现有“重粉检测”与桌面端“重粉检测”**不是同一逻辑**。

应当：

1. **复用同一服务域和底层公共能力**
2. **独立新增桌面端正式契约**
3. **保留旧 UID 预检接口不动**
