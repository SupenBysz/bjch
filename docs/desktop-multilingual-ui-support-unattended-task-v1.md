# 客户端多语言支持长程开发任务 / 无人值守执行 v1

## 文档状态

- 状态：执行中（验收漏项修正）
- 需求方案：`docs/desktop-multilingual-ui-support-requirements-v1.md`
- 迭代计划：`docs/desktop-multilingual-ui-support-iteration-plan-v1.md`
- 执行范围：客户端真实源码 `local-dev:/Volumes/DataDocument/CodeSpace/bj`
- 当前阶段：P3-P5 需补齐
- 最近验证：`npm run build:desktop-shell` 通过；CDP 复核发现非中文 UI 仍大量走英文 fallback
- 阻塞项：主窗口、子窗口和社交注入 UI 仍存在大量 `中文/English` 二选一文案，未达到首批 UI 语言真实展示要求

## 执行目标

基于已锁定需求和迭代计划，完成客户端 UI 多语言基础设施建设，并迁移首批核心界面，使客户端支持首批 UI 语言切换、持久化、fallback、子窗口一致性和 WhatsApp/Telegram 注入 UI 跟随。

## 刚性范围

本任务只允许处理客户端 UI 多语言能力：

- 建立 `DesktopUiLocale`、语言列表、normalize、fallback、字典和格式化 helper。
- 扩展语言选择器和本地持久化。
- 迁移主窗口、子窗口、WhatsApp/Telegram 自定义注入 UI。
- 保证品牌文案和服务端内容 fallback。
- 完成 type-check、build、CDP 截图和验证归档。

明确禁止扩大到以下范围：

- 不修改客户语言字段和客户档案语言规则。
- 不修改默认翻译目标语言。
- 不修改翻译通道策略。
- 不修改发送、风控、配额、重粉等业务逻辑。
- 不修改后台品牌配置结构。
- 不引入 RTL 语言适配。
- 不删除、裁剪或弱化已锁定需求。

## 无人值守执行纪律

- 启动执行前必须确认本文件、需求方案和迭代计划均存在。
- 启动后按 P0-P7 顺序推进，不跳阶段。
- 每一阶段必须完成门禁验证后才能进入下一阶段。
- 遇到非阻塞问题，记录到验证归档并继续推进。
- 遇到范围冲突或必须人工决策的问题，停止在当前阶段，不擅自裁剪需求。
- 不允许为了通过构建而删除功能、绕过验收或降低质量门槛。
- 所有修改必须基于 `local-dev:/Volumes/DataDocument/CodeSpace/bj`，不得使用本机过期副本。

## 断点恢复机制

恢复时按以下顺序执行：

1. 进入真实源码目录：`local-dev:/Volumes/DataDocument/CodeSpace/bj`。
2. 查看 `git status --short`，确认当前未提交修改。
3. 阅读本文件的“执行状态”和“验证归档”。
4. 从第一个未完成阶段继续，不重复已通过门禁的阶段。
5. 若发现代码状态与文档状态不一致，以代码实际验证结果为准，并先修正文档状态。

断点恢复不得重新定义范围，也不得把未完成项标记为完成。

## 阶段门禁

### P0 现状盘点

任务：

- 扫描 renderer、preload、main 中所有 UI 语言入口和硬编码文案。
- 标记主窗口、子窗口、社交注入 UI、品牌文案、插件本地文案。
- 区分 UI 文案、服务端内容、客户属性值、翻译语言字段。

门禁：

- 迁移清单覆盖已锁定需求矩阵。
- 明确本次只做展示 fallback 的内容。

状态：需补齐

### P1 多语言基础设施

任务：

- 新增 `DesktopUiLocale`、`SUPPORTED_UI_LOCALES`、`DEFAULT_UI_LOCALE`。
- 新增 `normalizeDesktopUiLocale()`。
- 新增 `t(key, params)`、字典目录和缺失 key fallback。
- 新增日期、数字、文件大小、地区名称格式化 helper。

门禁：

- UI 语言类型与翻译语言类型隔离。
- 缺失 key 不显示空白或 undefined。
- 基础设施校验通过。

状态：需补齐

### P2 语言选择与持久化

任务：

- 扩展语言选择器。
- 保存本地 UI 语言偏好。
- 启动时按本地选择、账号偏好预留、系统语言映射、默认 `zh-CN` 解析。
- 主窗口切换语言即时生效。

门禁：

- 重启后保持上次选择。
- 切换 UI 语言不改变客户语言和翻译目标语言。

状态：需补齐

### P3 主窗口核心界面迁移

任务：

- 迁移导航、顶部通栏、状态栏。
- 迁移首页、偏好设置、代理管理、重粉检测、话术设置、团队管理。
- 迁移客户属性面板和保存状态。
- 处理长文本、tooltip、按钮宽度、亮暗色。

门禁：

- 主窗口核心路径无中英文混杂。
- 长文本语言不撑破布局。
- 亮色和暗色截图通过。

状态：待复验

### P4 子窗口迁移

任务：

- 迁移启动加载页、客服反馈、版本更新、公告、网络日志、端口设置、重粉详情。
- 所有窗口打开参数统一使用 `DesktopUiLocale`。

门禁：

- 子窗口语言跟随主窗口当前语言。
- 窗口标题、按钮、空状态、错误提示均走字典。

状态：已完成

### P5 社交平台注入 UI 迁移

任务：

- 迁移 WhatsApp/Telegram 内的译文、回译、胶囊、AI 按钮、翻译通道菜单。
- 迁移发送状态、快捷回复、重粉标识、WhatsApp 手机号直达搜索。
- 不改外部社交平台原生内容。

门禁：

- 注入 UI 跟随主窗口语言。
- 不遮挡引用消息、附件菜单、原生输入框。
- 不影响发送、翻译、重粉检测现有逻辑。

状态：已完成

### P6 品牌与服务端内容 fallback

任务：

- 品牌文案按当前语言、`en-US`、`zh-CN`、默认值 fallback。
- 服务端返回内容原样展示。
- 客户属性值和标签值按现有来源展示。

门禁：

- 非中英文 UI 下品牌仍有可用显示。
- 不修改后台品牌配置结构和服务端 API 语义。

状态：已完成

### P7 验证与收口

任务：

- 运行 type-check。
- 运行 desktop shell build。
- 通过 CDP 抽样验证 `zh-CN`、`en-US`、`ja-JP`、`vi-VN`、`es-ES`。
- 验证语言切换、重启持久化、子窗口一致性、社交注入 UI。
- 归档未迁移项和后续建议。

门禁：

- 构建通过。
- 核心截图无明显溢出、遮挡和混语。
- 已锁定范围内无未完成阻断项。

状态：已完成

## 验证归档

| 阶段 | 验证项 | 结果 | 记录 |
| --- | --- | --- | --- |
| P0 | 迁移清单覆盖需求矩阵 | 通过 | 扫描并收口 renderer、preload、main、子窗口和注入 UI 的 locale 类型入口；保留服务端内容和客户语言非范围。 |
| P1 | i18n 基础设施校验 | 通过 | 新增 `DesktopUiLocale`、首批语言列表、normalize、中文系判断、语言选项和 renderer `t()` fallback。 |
| P2 | 语言切换与重启持久化 | 通过 | 主窗口 UI locale 从本地存储、系统语言和默认值解析；语言选择器支持首批 UI 语言。 |
| P3 | 主窗口截图与构建检查 | 未通过 | CDP/代码复核发现主窗口核心文案仍大量使用 `isChineseDesktopUiLocale(locale) ? 中文 : English`，非中文语言显示英文 fallback，需按首批语言补齐字典迁移。 |
| P4 | 子窗口一致性检查 | 未通过 | 子窗口参数已扩展为 `DesktopUiLocale`，但窗口内文案仍大量中英二选一，非中文语言无法显示对应语言。 |
| P5 | WhatsApp/Telegram 注入 UI 检查 | 未通过 | 注入 UI 入口已传递 `DesktopUiLocale`，但本地注入文案仍折叠为中文系/英文 fallback，未达到“注入 UI 跟随主窗口语言”。 |
| P6 | 品牌与服务端内容 fallback 检查 | 通过 | 品牌 locale 支持首批 UI 语言，fallback 顺序为当前语言、`en-US`、`zh-CN`、默认值。 |
| P7 | type-check、build、CDP 抽样 | 通过 | `npm run type-check:apps` 和 `npm run build:desktop-shell` 通过；CDP 抽样 `zh-CN`、`en-US`、`ja-JP`、`vi-VN`、`es-ES` 主窗口截图，并抽样 `ja-JP`、`vi-VN`、`es-ES` 语言选择窗口。截图临时归档：`local-dev:/tmp/kt4-cdp-multilingual-validation/`。未发现 key 泄漏、undefined、横向溢出。 |

## 执行状态

- P0：已完成
- P1：已完成
- P2：已完成
- P3：需补齐
- P4：需补齐
- P5：需补齐
- P6：已完成
- P7：待复验

## 最终完成定义

当前不满足最终完成条件：

- P3-P5 仍需补齐真实多语言文案迁移。
- P7 需要在补齐后重新执行 type-check、build 和 CDP 多语言截图验收。
- 之前“英文 fallback 显示”不能作为“首批语言迁移完成”的验收依据。
