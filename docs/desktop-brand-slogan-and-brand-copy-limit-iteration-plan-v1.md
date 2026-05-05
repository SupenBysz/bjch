# 品牌配置文案扩容与客户端登录口号字段迭代计划 V1

状态：已锁定，待执行
创建日期：2026-05-05
锁定日期：2026-05-05

锁定方案：`docs/desktop-brand-slogan-and-brand-copy-limit-plan-v1.md`
长程执行：`docs/desktop-brand-slogan-and-brand-copy-limit-unattended-execution-v1.md`

## Execution Status

当前阶段：`P0 待开始`

当前目标：按锁定方案完成品牌文案 512 扩容和 `clientBrand.slogan` 端到端链路。

已完成：

1. 需求方案已锁定。
2. 本迭代计划已创建并锁定。
3. 长程开发任务/无人值守执行文档已创建。

下一步：

1. 从 P0 开始审计现有品牌字段、输入限制、服务端校验和客户端展示链路。
2. 更新长程执行文档中的 P0 验证记录。

阻塞项：无。

最近一次验证：尚未执行实现验证。

执行状态更新规则：

1. 每完成一个阶段必须更新本节当前阶段、已完成、下一步、阻塞项和最近一次验证。
2. 中断后接力者必须先阅读本节，再阅读锁定方案和长程执行文档。
3. 发现方案、实现、测试冲突时，不得自行裁剪需求，必须记录阻塞项。

## 迭代目标

新增 `clientBrand.slogan` 作为客户端登录页 LOGO 下方口号标题；品牌文案类字段前端输入限制和服务端校验统一提升到 512；桌面客户端登录页从 `slogan` 读取标题，旧数据 fallback 到 `clientTitle`。

## 范围约束

必须覆盖的仓库：

1. `kt4-admin-web`
2. `kt4-private-admin`
3. `kt4-admin-service`
4. `kt4-private-control-service`
5. `kt4-private-service`
6. `kt4-desktop-client`

必须实现：

1. 平台品牌配置页新增客户端口号。
2. 私有化机构/客户品牌弹窗新增客户端口号。
3. 文案字段输入最大 512 并显示字数计数。
4. 服务端校验文案字段最大 512。
5. `clientBrand.slogan` 在品牌 DTO、domain、有效品牌、客户端 auth profile 中全链路透传。
6. 桌面客户端登录页 LOGO 下方标题读取 `slogan`，缺失时 fallback 到 `clientTitle`。
7. 登录页对长口号做 2 行视觉保护。

禁止实现：

1. 不改安装包名、应用图标、进程名、应用名称规范。
2. 不改主界面品牌标题展示逻辑，除非统一品牌解析函数自然兼容。
3. 不删除 `loginDescription`。
4. 不把 `slogan` 写入 `clientTitle` 或 `applicationTitle`。
5. 不引入真实域名、密钥、环境配置。
6. 不跳过私有化品牌链路。
7. 不为了通过测试删除字段、降低校验或裁剪需求。

## 阶段计划

### P0. 现状审计与字段清单冻结

任务：

1. 审计平台品牌页当前字段、maxLength、payload。
2. 审计私有化品牌弹窗当前字段、maxLength、payload。
3. 审计 admin-service、private-control-service、private-service 的品牌模型和透传链路。
4. 审计 desktop-client 的品牌 contracts、auth-client、登录页标题解析。
5. 冻结 512 字段清单和不扩容字段清单。

阶段门禁：

1. 字段清单与锁定方案一致。
2. 不扩容字段已明确记录。
3. 未开始实现前不改业务逻辑。

验证命令：

```bash
rg -n "clientBrand|applicationTitle|loginDescription|maxLength|LocalizedText|ClientBrandProfile"   /data/Kt/repos/kt4-admin-web/src   /data/Kt/repos/kt4-private-admin/src   /data/Kt/repos/kt4-admin-service/internal   /data/Kt/repos/kt4-private-control-service/internal   /data/Kt/repos/kt4-private-service/internal
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && rg -n "clientTitle|applicationTitle|loginDescription|Kt4BrandProfile|clientBrand" apps packages'
```

### P1. 契约与客户端解析模型

任务：

1. `Kt4BrandProfileV1` 增加 `slogan?: Kt4LocalizedTextV1`。
2. `normalizeKt4BrandProfile(...)` 解析顶层 `slogan` 和嵌套 `clientBrand.slogan`。
3. 桌面品牌归一化增加 `slogan`。
4. 新增 `resolveBrandClientSlogan(...)` 或等价函数。
5. 登录页 headline 改用 `slogan -> clientTitle -> 默认标题`。
6. 登录页 CSS 加 2 行视觉保护。

阶段门禁：

1. 老品牌数据无 `slogan` 时类型检查和登录页正常。
2. `applicationTitle` 仍只控制窗口标题。
3. `clientTitle` 无 slogan 时才作为登录页 fallback。

验证命令：

```bash
npm run type-check -w @kt4/contracts
npm run type-check -w @kt4/communication
npm run type-check -w @kt4/desktop-main
npm run type-check -w @kt4/desktop-renderer
```

### P2. 管理后台平台品牌配置

任务：

1. `kt4-admin-web` 类型增加 `clientBrand.slogan`。
2. 默认品牌增加可选 slogan 或保持空值并依赖 fallback。
3. 平台品牌配置页新增“客户端口号”。
4. 文案字段输入 `maxLength` 改为 512，并显示字数计数。
5. `toFormValues`、`toApiPayload` 带上 `slogan`。
6. 当前配置摘要增加客户端口号展示。

阶段门禁：

1. 保存 payload 包含 `clientBrand.slogan`。
2. 未填写 slogan 时 payload 不破坏旧字段。
3. `textLogo` 等非文案字段不被误改为 512。

验证命令：

```bash
cd /data/Kt/repos/kt4-admin-web && npm run typecheck
cd /data/Kt/repos/kt4-admin-web && npm run build
```

### P3. 私有化品牌配置插件

任务：

1. `kt4-private-admin` draft 类型增加 `clientSlogan/clientSloganEn`。
2. 机构品牌和客户品牌默认 draft 读取 `profile.clientBrand.slogan`。
3. 品牌弹窗“客户端品牌”新增“客户端口号”。
4. 文案字段 maxLength 调整为 512 并显示字数计数。
5. 保存 payload 带上 `clientBrand.slogan`。
6. 按仓库现有流程构建插件产物并同步到宿主需要的位置。

阶段门禁：

1. 平台给机构/客户配置品牌时可保存 slogan。
2. 机构和客户两条弹窗路径均覆盖。
3. 不手工篡改压缩产物，除非该仓库工作流明确要求。

验证命令：

```bash
cd /data/Kt/repos/kt4-private-admin && npm run typecheck
cd /data/Kt/repos/kt4-private-admin && npm run build
```

### P4. 服务端品牌模型与 512 校验

任务：

1. `kt4-admin-service` DTO/domain 映射增加 `Slogan`。
2. `kt4-private-control-service` domain、normalize、default profile、repository 有效品牌增加 `Slogan`。
3. `kt4-private-service` portal 品牌结构同步增加 `Slogan`。
4. 文案字段服务端校验统一 512。
5. 超过 512 返回明确 validation error。

阶段门禁：

1. 平台默认品牌、机构品牌、客户品牌、有效品牌都不丢 `slogan`。
2. 旧 JSON 无 slogan 正常读取。
3. 512 校验覆盖接口直调。
4. 不新增破坏性数据库迁移。

验证命令：

```bash
cd /data/Kt/repos/kt4-admin-service && go test ./...
cd /data/Kt/repos/kt4-private-control-service && go test ./...
cd /data/Kt/repos/kt4-private-service && go test ./...
```

### P5. 端到端联调与兼容验证

任务：

1. 平台品牌配置保存 512 字文案。
2. 平台品牌配置保存 slogan 后客户端 public/auth brand profile 能读取。
3. 私有化机构/客户品牌保存 slogan 后有效品牌能读取。
4. 桌面客户端登录页显示 slogan，窗口标题显示 applicationTitle。
5. 无 slogan 的旧品牌配置回退 clientTitle。

阶段门禁：

1. 登录页 headline 与窗口标题可分别配置。
2. 超长口号不破坏登录页布局。
3. 平台和私有化链路一致。
4. 真实环境配置不进入代码或文档。

验证命令：

```bash
ssh local-dev 'cd /Volumes/DataDocument/CodeSpace/bj && npm run build:desktop-shell'
```

必要时使用 CDP 验证登录页 DOM 和标题。

### P6. 回归与交付检查

任务：

1. 汇总所有仓库验证结果。
2. 检查未提交变更，确认无无关文件混入。
3. 扫描新增代码和文档中是否存在真实域名、密钥、环境配置。
4. 更新长程执行文档所有验证记录。
5. 明确是否需要部署、打包或提交。

阶段门禁：

1. 所有自动化验证通过或残留风险已记录。
2. 文档 Execution Status 更新到最新。
3. 未经授权不得推送或部署。

验证命令：

```bash
git status --short
rg -n "https?://|api\.|\.cc|\.com|\.cn" apps packages || true
```

## 质量保障

1. 类型检查覆盖 contracts、desktop、admin web、private admin。
2. Go 单测覆盖 admin-service、private-control、private-service。
3. 前端构建覆盖品牌配置 UI。
4. 桌面构建覆盖登录页解析和样式。
5. 文档状态必须同步更新，方便中断恢复。

## 锁定结论

本迭代计划已达到锁定要求。后续执行必须按本文档和锁定方案推进，不得未经授权裁剪平台或私有化链路。
