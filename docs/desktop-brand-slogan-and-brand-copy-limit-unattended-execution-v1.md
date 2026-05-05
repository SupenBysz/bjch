# 品牌配置文案扩容与客户端登录口号字段长程开发任务 / 无人值守执行 V1

状态：已锁定，待执行
创建日期：2026-05-05

锁定方案：`docs/desktop-brand-slogan-and-brand-copy-limit-plan-v1.md`
锁定迭代计划：`docs/desktop-brand-slogan-and-brand-copy-limit-iteration-plan-v1.md`

## Execution Status

当前阶段：`P0 待开始`

当前目标：从现状审计开始，按锁定迭代计划完成品牌文案 512 扩容和 `clientBrand.slogan` 全链路实现。

已完成：

1. 锁定方案已保存。
2. 锁定迭代计划已保存。
3. 本长程开发任务/无人值守执行文档已创建。

下一步：

1. 执行 P0 现状审计。
2. 更新本文档 P0 验证记录。
3. P0 门禁通过后才能进入 P1。

阻塞项：无。

最近一次验证：尚未执行实现验证。

执行状态更新规则：

1. 每完成一个阶段，必须更新本节的“当前阶段、当前目标、已完成、下一步、阻塞项、最近一次验证”。
2. 每完成一个阶段，必须在对应阶段“验证记录”写入命令、结果、时间和残留风险。
3. 任意中断恢复时，必须先阅读本文档，再阅读锁定迭代计划和锁定方案。
4. 若发现需求、代码、文档冲突，不得自行裁剪需求；必须记录阻塞项并等待确认。
5. 不得为了通过测试删除既有功能、跳过私有化链路或改小需求范围。

## 断点恢复入口

中断后继续执行时，按以下顺序恢复：

1. 进入桌面客户端源码目录：`/Volumes/DataDocument/CodeSpace/bj`。
2. 执行：`git status --short`。
3. 阅读本文档 `Execution Status`。
4. 阅读锁定迭代计划：`docs/desktop-brand-slogan-and-brand-copy-limit-iteration-plan-v1.md`。
5. 阅读锁定方案：`docs/desktop-brand-slogan-and-brand-copy-limit-plan-v1.md`。
6. 检查相关服务仓库状态：
   - `/data/Kt/repos/kt4-admin-web`
   - `/data/Kt/repos/kt4-private-admin`
   - `/data/Kt/repos/kt4-admin-service`
   - `/data/Kt/repos/kt4-private-control-service`
   - `/data/Kt/repos/kt4-private-service`
7. 从本文档标记的当前阶段继续，不得跳阶段。
8. 先补齐前一阶段验证记录，再进入下一阶段。

## 范围约束

必须实现：

1. `clientBrand.slogan` 可选本地化字段。
2. 品牌文案字段前端输入上限 512。
3. 品牌文案字段服务端校验上限 512。
4. 平台品牌配置页可配置客户端口号。
5. 私有化机构/客户品牌配置可配置客户端口号。
6. admin-service、private-control、private-service、desktop-client 全链路透传。
7. 桌面客户端登录页 LOGO 下方标题读取 `slogan`。
8. 无 `slogan` 时 fallback 到 `clientTitle`。
9. 登录页长口号有 2 行视觉保护。

禁止实现：

1. 不改应用名称、安装包名称、进程名、图标规则。
2. 不改主界面品牌标题展示逻辑，除非统一品牌解析函数自然兼容。
3. 不删除 `loginDescription`。
4. 不把 `slogan` 写入 `clientTitle` 或 `applicationTitle`。
5. 不扩容 `textLogo`、URL、颜色值、状态、备注。
6. 不跳过私有化品牌链路。
7. 不新增真实域名、密钥、环境配置到代码或文档。
8. 不未经授权推送、部署、打包。
9. 不为通过测试裁剪需求或删除功能。

## 阶段总览

| 阶段 | 状态 | 门禁摘要 |
| --- | --- | --- |
| P0 现状审计与字段清单冻结 | 待开始 | 字段清单和不扩容字段明确，未改业务逻辑 |
| P1 契约与客户端解析模型 | 待开始 | `slogan` 类型、解析、登录页 fallback 和视觉保护完成 |
| P2 管理后台平台品牌配置 | 待开始 | 平台品牌页新增口号，512 输入和 payload 完成 |
| P3 私有化品牌配置插件 | 待开始 | 机构/客户品牌弹窗新增口号，512 输入和 payload 完成 |
| P4 服务端品牌模型与 512 校验 | 待开始 | 三个服务链路透传，超长校验明确 |
| P5 端到端联调与兼容验证 | 待开始 | 登录页口号和窗口标题可独立配置，旧数据兼容 |
| P6 回归与交付检查 | 待开始 | 验证记录完整，无无关敏感配置，等待授权交付 |

## P0. 现状审计与字段清单冻结

状态：待开始

任务：

1. 审计平台品牌页字段、maxLength 和 payload。
2. 审计私有化品牌弹窗字段、maxLength 和 payload。
3. 审计服务端品牌模型、有效品牌、默认品牌、portal 品牌结构。
4. 审计桌面客户端品牌 contracts、auth-client、登录页展示。
5. 记录字段清单和不扩容字段。

阶段门禁：

1. 字段清单与锁定方案一致。
2. 不扩容字段已明确记录。
3. 不改业务逻辑。

验证命令：

```bash
rg -n "clientBrand|applicationTitle|loginDescription|maxLength|LocalizedText|ClientBrandProfile"   /data/Kt/repos/kt4-admin-web/src   /data/Kt/repos/kt4-private-admin/src   /data/Kt/repos/kt4-admin-service/internal   /data/Kt/repos/kt4-private-control-service/internal   /data/Kt/repos/kt4-private-service/internal
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && rg -n "clientTitle|applicationTitle|loginDescription|Kt4BrandProfile|clientBrand" apps packages'
```

验证记录：待执行。

## P1. 契约与客户端解析模型

状态：待开始

任务：

1. `packages/contracts/src/auth.ts` 增加 `slogan?: Kt4LocalizedTextV1`。
2. `packages/communication/src/auth-client.ts` 解析 `slogan`。
3. 桌面主进程品牌默认和归一化支持 `slogan`。
4. 渲染层增加 `resolveBrandClientSlogan(...)`。
5. 登录页 headline 改为 `slogan -> clientTitle -> 默认标题`。
6. 样式增加 2 行视觉保护。

阶段门禁：

1. 无 slogan 旧数据仍正常显示。
2. `applicationTitle` 不影响登录页口号。
3. `clientTitle` 仅作为 slogan 缺失时 fallback。

验证命令：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/contracts'
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/communication'
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-main'
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run type-check -w @kt4/desktop-renderer'
```

验证记录：待执行。

## P2. 管理后台平台品牌配置

状态：待开始

任务：

1. `kt4-admin-web` 类型增加 `clientBrand.slogan`。
2. 平台品牌配置页新增“客户端口号”。
3. 文案字段输入上限调整为 512 并显示字数计数。
4. `toFormValues` 和 `toApiPayload` 带上 `slogan`。
5. 当前配置摘要显示客户端口号。

阶段门禁：

1. 保存 payload 包含 `clientBrand.slogan`。
2. 未填写 slogan 时不破坏旧字段。
3. `textLogo`、URL、颜色值不被误扩容。

验证命令：

```bash
cd /data/Kt/repos/kt4-admin-web && npm run typecheck
cd /data/Kt/repos/kt4-admin-web && npm run build
```

验证记录：待执行。

## P3. 私有化品牌配置插件

状态：待开始

任务：

1. `kt4-private-admin` draft 类型增加客户端口号字段。
2. 机构品牌和客户品牌配置弹窗都新增“客户端口号”。
3. 文案字段输入上限调整为 512 并显示字数计数。
4. 保存 payload 带上 `clientBrand.slogan`。
5. 按现有插件工作流构建并同步产物。

阶段门禁：

1. 机构品牌路径覆盖。
2. 客户品牌路径覆盖。
3. 不手工篡改压缩产物，除非仓库工作流明确要求。

验证命令：

```bash
cd /data/Kt/repos/kt4-private-admin && npm run typecheck
cd /data/Kt/repos/kt4-private-admin && npm run build
```

验证记录：待执行。

## P4. 服务端品牌模型与 512 校验

状态：待开始

任务：

1. `kt4-admin-service` DTO/domain 映射增加 `Slogan`。
2. `kt4-private-control-service` domain、normalize、default profile、repository 有效品牌增加 `Slogan`。
3. `kt4-private-service` portal 品牌结构同步增加 `Slogan`。
4. 服务端增加品牌文案字段 512 校验。
5. 超过 512 返回明确 validation error。

阶段门禁：

1. 平台默认品牌、机构品牌、客户品牌、有效品牌不丢 `slogan`。
2. 旧 JSON 无 slogan 正常读取。
3. 接口直调超长被拒绝。
4. 不做破坏性数据库迁移。

验证命令：

```bash
cd /data/Kt/repos/kt4-admin-service && go test ./...
cd /data/Kt/repos/kt4-private-control-service && go test ./...
cd /data/Kt/repos/kt4-private-service && go test ./...
```

验证记录：待执行。

## P5. 端到端联调与兼容验证

状态：待开始

任务：

1. 平台品牌配置保存 512 字文案。
2. 平台品牌配置保存 slogan 后 desktop public/auth brand profile 能读取。
3. 私有化机构/客户品牌保存 slogan 后有效品牌能读取。
4. 桌面客户端登录页显示 slogan，窗口标题显示 applicationTitle。
5. 旧配置无 slogan 时回退 clientTitle。

阶段门禁：

1. 登录页口号和窗口标题可分别配置。
2. 超长口号不破坏登录页布局。
3. 平台和私有化链路一致。
4. 不把真实环境配置写入代码或文档。

验证命令：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell'
```

验证记录：待执行。

## P6. 回归与交付检查

状态：待开始

任务：

1. 汇总所有验证记录。
2. 检查所有相关仓库 `git status --short`。
3. 扫描新增代码和文档中是否存在真实域名、密钥、环境配置。
4. 更新本文档 Execution Status。
5. 等待用户授权提交、部署或打包。

阶段门禁：

1. 自动化验证通过或残留风险已记录。
2. 文档状态更新完整。
3. 未经授权不得推送或部署。

验证命令：

```bash
git status --short
rg -n "https?://|api\.|\.cc|\.com|\.cn" apps packages || true
```

验证记录：待执行。

## 禁止未经授权裁剪需求

执行过程中不得出现以下行为：

1. 只做桌面客户端，不做后台或服务端链路。
2. 只做平台品牌，不做私有化机构/客户品牌。
3. 只放开前端 maxLength，不做服务端 512 校验。
4. 把口号塞进 `clientTitle` 或 `applicationTitle` 规避新增字段。
5. 为避免测试修改而删除已有品牌字段或登录描述。
6. 用硬编码默认口号替代后台配置。

如遇到技术阻塞，必须在 `Execution Status` 的阻塞项中记录，并停止继续扩大实现范围。
