# 桌面客户端单端口性能优化与模块化治理执行计划 v1

整理时间：2026-06-10 18:35 Asia/Shanghai
状态：已锁定
需求文档：`docs/desktop-runtime-performance-modularization-requirements-v1.md`
实施分支：`feature/desktop-runtime-performance-modularization`

## 1. 当前执行状态

当前进入 P0。P0 的目标不是立即重构大文件，而是建立基线、目录骨架、错误/i18n/service/capability 规范和最小可回滚诊断能力。

## 2. 分支策略

- 需求和实现先在 `feature/desktop-runtime-performance-modularization` 分支推进。
- 每个阶段独立提交，避免长时间积压不可回滚的大改动。
- 合并主线前必须 rebase 或 merge 最新 `main`，并验证不会丢失 4.6.8 之后的更新。

## 3. P0 任务清单

### P0.1 基线采集脚本

输出：

- 大文件行数和大小统计。
- 注入 artifact 大小统计。
- Renderer 入口静态依赖摘要。
- Main 入口关键职责摘要。

验收：

- 可通过 npm script 或 node script 重复执行。
- 输出不包含用户隐私数据。

### P0.2 性能日志基础工具

输出：

- 主进程性能计时工具。
- Renderer/运行时可复用轻量计时工具。
- 慢操作阈值配置。

验收：

- 默认只记录超过阈值的慢操作。
- 支持关闭。
- 不影响现有功能。

### P0.3 目录骨架

输出：

```text
apps/desktop-renderer/src/features/
apps/desktop-renderer/src/i18n/domains/
apps/desktop-renderer/src/errors/
apps/desktop-renderer/src/services/
apps/desktop-main/src/diagnostics/
apps/desktop-main/src/runtime/
apps/desktop-main/src/platform-capabilities/
```

验收：

- 只新增骨架和轻量入口，不迁移高风险业务。
- TypeScript 构建通过。

### P0.4 平台能力配置骨架

输出：

- WhatsApp、WhatsApp Business、Telegram capability 定义。
- 平台选择器集中定义入口。
- 运行时仍可使用旧选择器，先不强制迁移。

验收：

- 不改变现有 DOM 注入行为。
- 后续 P1 可以按模块迁移。

### P0.5 错误与 i18n 规范入口

输出：

- 错误码映射入口。
- 缺省中文文案兜底。
- i18n domain 目录说明。

验收：

- 不影响当前已有多语言加载。
- 新增能力可渐进接入。

## 4. P1 任务清单

- 拆分 `local-plugin-artifacts.ts` 的平台 artifact 索引。
- 拆出运行时核心层与客户列表增强模块。
- 增加模块版本指纹和重复注入防护。
- 对客户列表扫描、对话扫描、DOM 回写增加慢操作日志。

## 5. P2 任务清单

- 从 `App.tsx` 拆分低风险 feature 编排。
- 统一接口调用到 feature service facade。
- 将新增和高频改动文案迁入 i18n domain。
- 将用户可见错误迁入错误码映射。

## 6. P3 任务清单

- 将高频 SQLite 查询迁移到 Worker。
- 建立标签、重粉、翻译缓存 facade。
- 对 IPC 批量查询做合并和节流。
- 增加 Worker 回退开关。

## 7. P4 任务清单

- 插件自检增加性能摘要。
- 后台灰度开关接入。
- 轻量模式策略接入。
- 模块级热更新和回滚验收。

## 8. 回归矩阵

每阶段至少覆盖：

- WhatsApp 普通号。
- WhatsApp Business。
- Telegram 私聊。
- Telegram 群组。
- WhatsApp 归档列表。
- 客户标签与目标语言修改。
- 重粉标识与状态栏入口。
- 快捷话术文本、图片、语音、视频。
- 语音消息翻译。
- 引用消息发送。
- 加粉工单列表、绑定、统计。
- 多端口保活和恢复。

## 9. 阶段完成判定

一个阶段只有同时满足以下条件才算完成：

- 代码构建通过。
- 核心回归通过。
- 有明确性能或结构收益说明。
- 风险开关可用或明确无需开关。
- 工作区无未说明的临时文件。
