# 共享包与业务模块

## contracts

路径：`packages/contracts`

职责：

- 冻结桌面端、插件、服务端、调试控制面之间的类型边界。
- 包含 auth、team、entitlement、plugin manifest、registry resolve、runtime bridge、conversation archive、translation、private service、contact profile、asset、quick phrase、announcement、support 等协议。

原则：

- 新能力先定义稳定契约，再接 main/preload/renderer 或 service client。
- 避免 renderer 和 main 各自复制结构。

## communication

路径：`packages/communication`

职责：

- 封装 KT4 服务端 typed clients。
- 统一 gateway、headers、correlation id、contract mode 和错误处理。
- 目前覆盖 auth、asset、contact profile、device runtime、duplicate fan、entitlement、plugin control、private service、quick phrase、registry、runtime control、support、announcement 等。

## host-core

路径：`packages/host-core`

职责：

- 定义宿主 runtime context。
- 聚合 plugin host、module host、runtime snapshot。
- 维护插件解析状态、插件执行状态、观测状态和诊断快照。

## plugin-host

路径：`packages/plugin-host`

职责：

- 根据 resolved plugin 建立运行时句柄。
- 支持 `host-runtime` artifact 在 Node VM 沙箱内评估。
- 支持 `page-runtime` 插件由 main 注入页面，plugin-host 记录生命周期。
- 发出 plugin lifecycle 事件。

约束：

- artifact runtime 运行在受控 sandbox。
- page runtime 不能任意调用 host，只能走 capability bridge。

## module-host

路径：`packages/module-host`

职责：

- 业务模块注册、启停和运行句柄。
- 承载 translation、proxy、private-mode、automation、lead-gen、debug 等模块化方向。

## conversation-pipeline

路径：`packages/conversation-pipeline`

职责：

- 标准 conversation event 队列边界。
- 发送门禁入口。
- 后续派生 translation、risk、notification、mirror 等任务。

## translation

路径：`packages/translation`

职责：

- 翻译 provider 接口。
- 多 provider orchestrator。
- provider chain、fallback、usage metering 和 runtime snapshot。
- 当前 provider 位点包括 `google-local`、`remote-runtime`、`ai-context`。

## private-mode

路径：`packages/private-mode`

职责：

- 私有化 runtime 模型。
- mirror、risk、notification intent。
- send gate policy。
- 服务端 session/context 覆盖和 fallback。

## proxy / automation / lead-gen / debug-agent

- `proxy`：代理节点、分配策略、选择器骨架。
- `automation`：自动化执行模式、意图、任务和审批边界。
- `lead-gen`：线索来源、候选线索和接粉模式。
- `debug-agent`：注入诊断、调试命令入口和运行时快照。

