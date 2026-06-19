# 客户端增量更新迭代计划 V1

## 文档状态

- 创建日期：2026-06-18
- 文档类型：迭代计划
- 适用仓库：kt4-desktop-client
- 当前分支：`feature/desktop-runtime-performance-modularization`
- 当前状态：已审阅通过并锁定，进入实现
- 锁定日期：2026-06-18
- 需求来源：客户端支持增量更新
- 当前实现进度：P1/P2 已完成；P3-P6 待增量包生成器、应用器和四平台端到端验收继续推进

## 1. 锁定需求摘要

为客户端更新体系增加增量更新能力，在保留现有全量安装包更新链路的基础上，优先使用更小的增量包完成版本升级。

业务目标：

1. 新客户端检查更新时，若目标版本提供当前版本可用的增量包，优先展示并下载增量更新。
2. 增量包不适用、下载失败、校验失败、当前安装目录被修改、磁盘不足或应用失败时，自动回退到全量安装包。
3. 现有全量 `.pkg` / `.msi` 更新链路必须继续可用，老客户端必须继续能读取 manifest 并下载全量包。
4. 发布流程必须始终保留全量安装包，增量包不能成为唯一升级路径。
5. 更新过程不得清理或迁移用户账号、端口数据、Cookie、社交平台登录态、本地 SQLite、品牌缓存和业务偏好。
6. 增量更新不是热更新，不允许直接修改运行中的主程序目录。
7. 下载、校验、应用和安装入口必须可诊断、可回退、可审计。

关键版本边界：

1. 首个内置增量更新能力的版本仍需通过全量安装包交付。
2. 首次真实增量验证从“已安装支持增量能力的版本 -> 后续版本”开始，例如 `4.7.4-beta.1 -> 4.7.4-beta.2`。
3. 对外交付测试包和正式包必须遵循 release versioning 规范，不得复用已发布版本号。

## 2. 范围边界

### 2.1 本次包含

1. Manifest 兼容扩展：在全量包记录下增加可选 `incrementalPackages` 字段。
2. 契约类型扩展：定义增量包格式、来源版本、目标版本、hash、size、下载源和 payload 校验字段。
3. 主进程解析与校验：识别、规范化、筛选可用于当前版本的增量包。
4. 更新状态扩展：暴露当前可用的增量包、推荐下载模式和全量兜底包。
5. 发布脚本扩展：允许把已生成的 `.kt4patch` 增量包写入 manifest，并生成多源下载地址。
6. 单元测试覆盖：manifest 兼容、HTTPS/hash 校验、版本匹配、老 manifest 兼容。
7. 文档锁定和执行状态记录。

### 2.2 后续阶段

1. 增量包生成器：基于已签名 app payload 生成文件级 delta 包。
2. 增量应用器：在 staging 目录应用 delta，最终校验目标 payload。
3. Windows updater helper：主程序退出后执行目录切换和回滚。
4. macOS 安装策略：优先重建可校验安装目标，避免绕过系统安全机制。
5. 端到端发布验证：覆盖 macOS arm64/x64、Windows x64/arm64。

### 2.3 禁止事项

1. 不做热更新。
2. 不做静默自动下载。
3. 不做静默自动安装。
4. 不在校验前展示安装入口。
5. 不把增量包作为唯一升级路径。
6. 不直接修改运行中的安装目录。
7. 不清理用户数据或社交平台登录态。
8. 不降低签名、hash、startup security manifest 校验。

## 3. 设计原则

1. 全量兜底优先：增量失败应切换全量包，不影响当前版本继续使用。
2. 向后兼容：`schemaVersion: 1` 保持可解析，老客户端忽略新增字段。
3. 结果可信：增量包自身 hash 通过后，还必须校验最终目标 payload。
4. 发布可审计：全量包和增量包都必须记录 size、sha256、下载源和版本关系。
5. 用户体验优先：UI 只展示“快速更新”和“完整安装包”，不暴露 patch/delta 等工程词。
6. 平台分治：Windows 和 macOS 应分别验证，不能用一个平台通过替代另一个平台验证。

## 4. Manifest 增量字段

全量包字段保持不变，在 `packages[]` 内新增可选 `incrementalPackages`：

```json
{
  "platform": "win32",
  "arch": "x64",
  "fileName": "bjch-4.7.4-beta.2-win-x64.msi",
  "downloadUrl": "https://download.entai.im/...",
  "sha256": "...",
  "size": 127000000,
  "incrementalPackages": [
    {
      "fromVersion": "4.7.4-beta.1",
      "toVersion": "4.7.4-beta.2",
      "format": "kt4-file-delta-v1",
      "fileName": "bjch-4.7.4-beta.1-to-4.7.4-beta.2-win-x64.kt4patch",
      "downloadUrl": "https://download.entai.im/...",
      "downloadSources": [],
      "sha256": "...",
      "size": 18000000,
      "basePayloadSha256": "...",
      "targetPayloadSha256": "...",
      "minClientVersion": "4.7.4-beta.1"
    }
  ]
}
```

校验规则：

1. `fromVersion` 必须等于当前客户端版本才可作为候选。
2. `toVersion` 必须等于 manifest `latestVersion`。
3. `downloadUrl` 和所有 `downloadSources[].url` 必须为 HTTPS。
4. `sha256` 必须是 64 位十六进制。
5. `size` 必须为正数，且建议小于全量包体积。
6. `format` 第一版只允许 `kt4-file-delta-v1`。
7. `minClientVersion` 大于当前客户端版本时不可用。

## 5. 阶段计划

### P0：代码与发布链路审计

状态：已完成。

结论：

1. 当前更新 runtime 已支持 manifest 解析、平台架构匹配、多源分片下载、断点续传、SHA-256 校验和手动打开安装器。
2. 当前 manifest 契约没有增量字段。
3. 历史文档明确旧边界“不做增量补丁更新”，本计划作为新锁定需求覆盖后续增量更新工作。
4. 当前工作区存在其它未提交变更，本次不得回退或覆盖。

### P1：契约与 manifest 兼容扩展

目标：让客户端能安全识别增量包元数据，但老 manifest 和老客户端不受影响。

状态：已完成。

任务：

1. 扩展 `packages/contracts/src/app-update.ts`。
2. 扩展 `apps/desktop-main/src/app-update-runtime.ts` 的 normalize/validate/select 逻辑。
3. 增加单元测试。

门禁：

1. 老 manifest 不带 `incrementalPackages` 时行为不变。
2. 非 HTTPS 增量包必须拒绝。
3. hash/size/format 不合法必须拒绝。
4. 当前版本不匹配的增量包不能被选中。

实现说明：

1. 当前客户端会在状态中暴露 `incrementalPackage` 供后续 UI/应用器使用。
2. 在 P3 增量应用器完成前，`updateMode` 保持 `full`，避免把 `.kt4patch` 误当成可直接安装的 pkg/msi。
3. 现有下载和安装入口仍只执行全量安装包链路。

### P2：发布脚本增量字段输出

目标：发布脚本能把 release 目录中的 `.kt4patch` 增量包写入 manifest。

状态：已完成。

任务：

1. 约定增量包文件名：`bjch-<fromVersion>-to-<toVersion>-<platform>-<arch>.kt4patch`。
2. `generate-desktop-update-manifest.mjs`、`publish-desktop-update-minio.mjs` 和 `release-desktop-update.mjs` 支持识别增量包。
3. 增量包使用与全量包一致的多源下载源结构。

门禁：

1. 全量包仍然是 manifest 主记录。
2. 没有增量包时 manifest 输出与旧结构兼容。
3. 增量包不会替代全量包上传。

实现说明：

1. `release` 目录中符合 `bjch-<fromVersion>-to-<toVersion>-<platform>-<arch>.kt4patch` 的文件会挂到对应全量包的 `incrementalPackages` 下。
2. 可选 sidecar 元数据文件为 `<patchFile>.json`，当前支持 `basePayloadSha256`、`targetPayloadSha256`、`minClientVersion`。
3. `publish-desktop-update-minio.mjs --packages-only --only-package=平台:架构` 会上传被选中的全量包和同平台同架构增量包。
4. `release-desktop-update.mjs` 会把增量包同步到 GitHub Release 和 OSS 镜像，并在 public manifest 校验中接受稳定的 `.kt4patch` GitHub 资产名。
5. 没有 `.kt4patch` 时，manifest 输出保持旧结构。

### P3：增量包应用器

目标：下载并校验 `.kt4patch` 后，在 staging 目录生成目标版本 payload。

任务：

1. 定义 `.kt4patch` 内容结构。
2. 校验 base payload 指纹。
3. 应用新增、替换、删除文件。
4. 校验 target payload 指纹。
5. 失败清理 staging 并回退全量包。

门禁：

1. 不修改运行中的安装目录。
2. 应用失败不影响当前版本。
3. 目标 payload 校验不通过不得进入安装/切换。

### P4：平台安装和回滚

目标：安全完成目标版本切换。

任务：

1. Windows 使用签名 updater helper 在主程序退出后切换目录。
2. macOS 优先保留系统安装器路径，避免绕过签名和权限模型。
3. 增加回滚标记和失败恢复。

门禁：

1. Windows x64/arm64 独立验证。
2. macOS x64/arm64 独立验证。
3. 签名和 startup security manifest 校验通过。

### P5：UI 与体验

目标：让用户看到清晰、低打扰的更新选择。

任务：

1. 有增量包时展示“快速更新”体积。
2. 保留“完整安装包”兜底入口。
3. 增量失败时提示已切换完整安装包。

门禁：

1. 不展示 patch/delta 工程词。
2. 不让更新失败打断主流程。

### P6：发布验收

目标：完成真实端到端验证。

任务：

1. 用 beta 版本验证增量链路。
2. 上传全量包和增量包到 GitHub/CDN/OSS/asset。
3. 验证 manifest、size、sha256、Range、fallback。
4. 验证老客户端读取 manifest 仍可全量更新。

门禁：

1. 未完成四平台包验证前不得发布正式版。
2. 未验证全量 fallback 前不得宣称增量更新生产可用。
