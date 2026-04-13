# WhatsApp Contact List Edit Entry Plan V1

## 目标

冻结 `kt3-desktop` 中 WhatsApp 左侧客户列表右侧 `编辑` 入口的第一阶段需求、实现边界和实施顺序。

这份文档只定义：

- WhatsApp 列表行右侧 `编辑` 按钮的职责
- 从页面 runtime 到桌面端右侧客户资料面板的复用链路
- 第一阶段要做和不要做的内容
- 迭代步骤与验收标准

这份文档默认不定义：

- WhatsApp 原生联系人资料编辑
- 列表标签装饰、第三行附加信息、头像角标等 UI 扩展
- 群聊/系统会话/归档分组的复杂规则
- 新的右侧资料编辑器

2026-04-14 已批准一个受控扩展：

- 在 WhatsApp 左侧列表原生内容区新增一行附加标签显示位
- 数据仍复用 `desktop-main` 的 contact-profile conversation-decoration resolver
- 渲染规则与 Telegram 一致，保持 value-only chips
- 不把这次扩展放大成新的列表徽标体系

## 当前基线

当前仓库已经具备 3 个可以直接复用的基线：

1. Telegram 已实现列表行右侧 `编辑` 按钮注入，并通过 `contact_profile_focus` 触发桌面端聚焦。
2. Renderer 已实现右侧客户资料面板和保存链路。
3. WhatsApp 已进入 `page-runtime` 路径，具备列表 DOM 适配的宿主装配基础。

当前还缺的不是右侧资料面板，而是 WhatsApp 自己的列表行入口和对应的宿主接线：

1. `runtime-bridge` 里的 `contact_profile_focus` 目前只定义了 Telegram 信号。
2. `desktop-main` 对 `contact_profile_focus` 的路由目前只处理 Telegram。
3. Renderer 在接到 `contact_profile_focus` 时会强制切到 `telegram` 平台。
4. WhatsApp 页面 runtime 还没有客户列表行右侧 `编辑` 按钮。

## 需求定义

### 1. 入口位置

在 WhatsApp 左侧客户列表的每个支持行右侧，挂一个 `编辑` 按钮。

按钮要求：

- 挂在列表行 trailing 区域
- 属于页面内注入元素，不改原生 DOM 主结构
- 不应破坏原生点击切换会话
- 不应在虚拟列表滚动时残留脏按钮

### 2. 点击行为

点击 `编辑` 后，不编辑 WhatsApp 原生资料，而是复用桌面端现有客户资料链路：

1. 页面 runtime 发出 `contact_profile_focus`
2. `desktop-main` 转发到 primary window
3. Renderer 聚焦到平台作业台
4. 右侧切到现有 `contactTags` / contact-profile 面板
5. 加载已匹配客户资料，或进入新建客户档案的空白编辑态

### 3. 首期支持对象

第一阶段只支持普通客户会话行。

默认排除：

- 群聊
- 社区/频道类特殊会话
- 系统提示行
- 归档头部
- 搜索结果临时行
- 广告/占位行

如果后续要放开群聊，必须单独补规则，不混进第一阶段。

## 硬边界

1. 不新增新的右侧资料编辑器  
   继续复用当前 Renderer 里的 contact-profile 面板。

2. 不做 WhatsApp 原生资料编辑  
   这次 `编辑` 只对应桌面端客户资料，不对应 WhatsApp 联系人资料。

3. 不顺手扩展列表装饰能力  
   不同时加入标签、客户等级、第三行摘要、同步状态徽标等附加显示。

4. 不把群聊规则混进首期  
   首期先只做普通客户会话行。

5. 不脱离现有 `contact_profile_focus` 语义  
   不额外发明新的右侧资料打开协议。

## 复用链路

### 页面 runtime 参考来源

- Telegram 列表行右侧 `编辑` 按钮参考：
  - `apps/desktop-main/src/local-plugin-artifacts.ts`

### 桌面端右侧资料面板参考

- Renderer 右侧 contact-profile 面板：
  - `apps/desktop-renderer/src/App.tsx`

### 联系资料接线背景

- `contact-profile` 宿主边界：
  - `docs/contact-profile-gateway-plan-v1.md`

## 第一阶段实施范围

### In Scope

1. 扩展 WhatsApp 版本的 `contact_profile_focus` 契约
2. `desktop-main` 接收 WhatsApp 的 `contact_profile_focus`
3. Renderer 聚焦逻辑不再写死 `telegram`
4. WhatsApp 列表行识别与按钮挂载
5. 行数据提取：
   - `conversationId`
   - `peerId/chatId`
   - `title`
   - `kind`
   - 可选的 `avatarInitials / avatarColor / matchedContactId`
6. 点击按钮后的右侧资料区聚焦和加载验证
7. 可见行去重、按钮清理、滚动后脏按钮清理

### Out Of Scope

1. WhatsApp 原生资料编辑
2. 群聊/频道/系统会话支持
3. 除“第三行附加标签信息”之外的其他列表装饰扩展
4. 消息区内资料入口
5. 默认译文 overlay、AI 按钮
6. 新的 contact-profile 右侧 UI

## 已批准扩展：第三行附加标签

### P5 列表附加标签显示

目标：

- 让 WhatsApp 列表行中新增的第三行真正显示 contact-profile 解析出的附加标签信息

工作项：

1. 放开 WhatsApp 的 `runtime-request-conversation-list-decorations`
2. 保存 contact-profile / tag values 后，刷新 WhatsApp 列表装饰
3. 在 WhatsApp runtime 中为可见行请求 decoration payload
4. 把 chips 渲染进已确认的第三行 DOM 位置
5. 继续沿用 value-only chips，不显示字段名

验收：

- 保存语言或标签值后，当前可见 WhatsApp 列表行第三行会刷新显示
- 没有 decoration 的行保留空槽位，但不显示脏数据
- 不新增额外徽标、角标或平台状态标签

## 迭代计划

### P0 边界冻结

目标：

- 锁定这是“WhatsApp 列表右侧编辑入口”专项，不扩成资料装饰或原生资料编辑

输出：

- 本文档
- skill 约束

### P1 契约与宿主接线

目标：

- 把 `contact_profile_focus` 从 Telegram 单平台扩成 Telegram / WhatsApp 共用

工作项：

1. 扩展 `packages/contracts/src/runtime-bridge.ts`
2. 扩展 `desktop-main` 中 `kt3-desktop:runtime-emit` 的 `contact_profile_focus` 分发
3. 扩展 preload / renderer 请求类型
4. 让 Renderer `applyContactProfileFocusContext` 使用请求平台，而不是固定 `telegram`

验收：

- WhatsApp 发出的 focus 请求能进入 Renderer
- 平台切换、实例切换、右侧面板展开都按请求上下文生效

### P2 页面 runtime 列表按钮注入

目标：

- 在 WhatsApp 左侧列表行右侧稳定挂出 `编辑` 按钮

工作项：

1. 冻结 WhatsApp 普通客户行识别规则
2. 冻结按钮 mount 点
3. 处理 pointer/click/keyboard 事件拦截
4. 处理虚拟列表滚动后的重复按钮和脏按钮清理
5. 给按钮绑定行数据签名，避免错误复用

验收：

- 支持行出现单个 `编辑` 按钮
- 点击按钮不误触发行原生切换
- 滚动和列表重排后不残留重复按钮

### P3 Focus 请求与右侧资料区联动

目标：

- 点击 WhatsApp 行右侧 `编辑` 后，右侧资料面板正确进入对应客户上下文

工作项：

1. 组装标准 `contact_profile_focus`
2. 验证已匹配客户时加载现有资料
3. 验证未匹配客户时进入可新建档案的空白编辑态
4. 验证切换实例、切换平台时旧上下文不会串掉

验收：

- 已匹配客户能直接加载现有资料
- 未匹配客户能直接填写并保存
- 不会把 WhatsApp 请求错误切到 Telegram

### P4 稳定性与验证

目标：

- 收口 DOM 漂移、事件冲突和列表虚拟化风险

工作项：

1. 补 `desktop-main` / `renderer` / contract 相关测试
2. 补 WhatsApp 列表按钮清理与重复注入测试
3. 真实页面验证：
   - 普通客户行按钮显示
   - 点击后右侧面板聚焦
   - 列表滚动后按钮仍稳定

验收：

- 类型检查通过
- 相关测试通过
- 真实 WhatsApp 已登录页面中可稳定触发右侧资料编辑

## 风险点

1. WhatsApp 列表是虚拟滚动，行 DOM 复用会带来脏按钮和错误数据复用。
2. 不同列表上下文下，右侧 trailing 区结构可能不同，mount 点不能写死得太脆。
3. 当前 contact-profile 聚焦链路含有 Telegram 假设，必须先拆掉再接 WhatsApp。
4. 群聊/系统会话如果误命中，会把“客户编辑”入口挂到错误对象上。

## 验收标准

1. WhatsApp 普通客户会话行右侧出现 `编辑` 按钮
2. 点击按钮后，桌面端右侧客户资料面板被聚焦并进入该会话上下文
3. Renderer 不再把 WhatsApp 的 focus 请求错误切到 Telegram
4. 已匹配客户直接加载资料；未匹配客户可进入新建档案状态
5. 列表滚动、切换、复用后不出现重复按钮和脏按钮
6. 群聊/系统/归档等首期排除对象不显示 `编辑`

## 分支与技能关联

当前专项实现分支：

- `feat/whatsapp-contact-list-edit-entry`

对应 skill：

- `/Users/supen/.codex/skills/kt3-whatsapp-contact-list-edit-governance/SKILL.md`

后续继续这个专项时，应优先使用该 skill，并先阅读本文档，避免：

- 忘记首期只做普通客户会话行
- 把需求扩成 WhatsApp 原生资料编辑
- 顺手把列表装饰、标签展示、消息区入口一起做进去
