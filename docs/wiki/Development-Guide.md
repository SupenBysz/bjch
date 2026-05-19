# 开发指南

## 安装

```bash
npm install
```

## 常用验证

```bash
npm run build:packages
npm run type-check:packages
npm run build:apps
npm run type-check:apps
npm run verify:desktop-shell
npm run test:desktop-main
```

## 启动桌面壳

```bash
npm run start:desktop-shell
```

开发 renderer：

```bash
npm run dev:renderer
```

桌面 debug：

```bash
npm run dev:desktop-debug
```

## 开发原则

- 优先复用现有 `contracts` 类型，不在 main、preload、renderer 分别造结构。
- 新服务调用优先加到 `packages/communication`。
- Renderer 只能通过 preload 调 main。
- Preload 只做薄桥接，不做业务缓存。
- Main 负责本地 runtime 和服务端 client 编排。
- 平台插件只做平台适配，不写业务策略。
- 新 capability 必须先判断是否会把业务策略泄漏给插件。
- 本地持久化只保存客户端运行态，不成为服务端事实源。

## 增加一个新后端能力

建议顺序：

1. 在 `packages/contracts` 增加请求、响应和快照类型。
2. 在 `packages/communication` 增加 typed client。
3. 在 `apps/desktop-main` 增加 runtime 或 IPC handler。
4. 在 `apps/desktop-preload` 暴露受控 bridge。
5. 在 `apps/desktop-renderer` 接 UI。
6. 增加对应 main/package 测试。
7. 补充 `docs/` 或本 Wiki 链接。

## 增加一个平台运行时能力

建议顺序：

1. 明确平台适配器只负责页面事实或动作适配。
2. 如需宿主能力，先更新 `contracts` capability 或 runtime bridge 类型。
3. 在 main 里实现宿主能力。
4. 在平台 runtime injection 中调用受控 bridge。
5. 更新 Telegram / WhatsApp 双平台一致性测试，除非能力明确只属于单平台。
6. 记录无法手动验证的运行态缺口。

## 增加一个新插件能力

必须先回答：

- 是否真的是平台适配必需？
- 是否能用现有 capability 组合？
- 是否会让插件拥有业务策略？
- 是否会让 debug override 难以审计？
- 是否需要 permission 约束，而不仅是 capability？

## 文档维护

- 需求、计划、验收、长任务过程文档放 `docs/`。
- 仓库级入口和长期架构说明放 `docs/wiki/`。
- README 只保留项目概述、核心职责、运行入口和关键边界。

