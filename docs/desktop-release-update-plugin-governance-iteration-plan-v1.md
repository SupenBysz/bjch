# 客户端发版、更新与插件热更新治理迭代计划 V1

## 文档状态

- 创建日期：2026-06-20
- 文档类型：迭代需求方案
- 适用仓库：kt4-desktop-client
- 当前分支：`feature/desktop-runtime-performance-modularization`
- 当前状态：已锁定，进入实现
- 锁定日期：2026-06-20
- 需求来源：重新梳理客户端更新、发版本、增量更新和插件热更新完整解决方案
- 锁定前版本源：`package.json.version = 4.7.4`
- 当前实现版本源：`package.json.version = 4.7.5-beta.1`
- 上一个正式版本：`4.7.4`
- 下一测试版本：`4.7.5-beta.1`
- 下一正式版本：`4.7.5`

## 1. 审阅结论

当前方案已锁定，必须按三条链路分治：

1. 客户端发版链路：当前客户可感知修复仍通过 macOS pkg / Windows MSI 全量包交付。
2. 增量更新链路：4.7.4 已完成 manifest 元数据和发布脚本基础能力，真实 patch 应用器仍未完成，不能宣称完整支持增量更新。
3. 插件热更新链路：客户端已有插件解析、缓存、校验、手动应用和页面重注入基础，但 WhatsApp / Telegram 内置本地产物仍存在优先级缺口，不能宣称完整支持插件热更新。

锁定口径：

1. `4.7.5-beta.1` 作为当前迭代第一个客户测试包。
2. `4.7.5` 作为当前迭代正式版目标。
3. 当前业务修复和运行时治理先走客户端全量包发布。
4. 插件热更新和真实增量更新作为后续能力补齐，不阻塞 `4.7.5-beta.1` 客户测试包。

## 2. 已补齐的问题

### 2.1 版本号边界补齐

问题：

1. 4.7.4 已经正式发布。
2. 锁定时 `package.json.version` 仍为 `4.7.4`。
3. 后续任何客户测试包、GitHub Release、OSS/CDN 包、manifest 包都不能继续使用 `4.7.4` 或 `4.7.4-beta.x`。

补齐规则：

1. 发客户测试包前必须先升版本到 `4.7.5-beta.1`，当前实现已完成版本提升。
2. 后续测试包只递增 beta 序号。
3. 正式版由已验证 beta 去掉 prerelease 后发布为 `4.7.5`。
4. Windows MSI 内部 `ProductVersion` 使用 numeric base `4.7.5`，公共文件名、manifest、GitHub Release、后台快照使用完整版本。

### 2.2 增量更新承诺边界补齐

问题：

1. 已有 `incrementalPackages` 元数据和发布脚本扩展。
2. 当前客户端仍把实际可执行更新模式保持为 `full`。
3. 增量包生成器、应用器、平台切换和回滚仍未完成。

补齐规则：

1. `4.7.5-beta.1` 不以真实增量更新作为交付承诺。
2. 更新日志可写“优化更新基础能力”。
3. 不得写“完整支持增量更新”。
4. 真实增量更新进入 P3-P6 独立验收。

### 2.3 插件热更新承诺边界补齐

问题：

1. 客户端已有 `applyOfficialUpdate`、artifact 缓存、校验、回滚和 `replacePlugins` 基础链路。
2. WhatsApp / Telegram 内置插件产物仍可能由本地 prepared artifacts 优先接管。
3. page runtime 的 dispose、style replacement、旧 observer/timer 清理还不是完整闭环。

补齐规则：

1. 当前只能宣称“优化插件注入运行时稳定性”。
2. 不得宣称“完整支持插件热更新”。
3. 真正插件热更新需要先修复远程官方产物优先生效、dispose、样式替换、回滚和灰度能力。

### 2.4 当前迭代分类补齐

属于 `4.7.5-beta.1` 客户端发版范围：

1. WhatsApp 客户列表选中后编辑按钮显示修复。
2. WhatsApp 译文预览删除、剪切、粘贴、切换通道后的状态稳定性修复。
3. 快捷输入面板筛选区和设置菜单体验优化。
4. Telegram 注入运行时重复 bootstrap 防护和会话装饰缓存上限。
5. 更新包下载缓存清理。
6. 运行时诊断 ring buffer、崩溃和无响应事件记录。
7. workspace browser 内存水位 keepalive 控制。
8. 网络日志 pending request TTL 和容量裁剪。

其中第 4 项属于插件承载层优化，其余按客户端体验、更新、诊断和性能治理归类。

## 3. 目标

1. 让当前客户可感知修复通过 `4.7.5-beta.1` 快速交付。
2. 保持覆盖安装不丢端口、偏好、平台登录态、Cookie、本地数据库、快捷输入、标签、翻译配置。
3. 保持下载链路多源可用，避免只依赖单一 CDN 或 GitHub。
4. 为真实增量更新和插件热更新建立明确后续门槛。
5. 避免对外发布摘要过度承诺未完成能力。

## 4. 非目标

1. 本迭代 P0 不实现真实 `.kt4patch` 应用器。
2. 本迭代 P0 不让插件热更新替代客户端整包发版。
3. 本迭代不做静默自动安装。
4. 本迭代不主动清理用户端口数据。
5. 本迭代不改变 Windows user-scope MSI 安装策略。
6. 本迭代不把调试 override 当作正式插件发布链路。

## 5. 发版版本规范

### 5.1 测试版

首个测试版：

```text
4.7.5-beta.1
```

后续测试版：

```text
4.7.5-beta.2
4.7.5-beta.3
```

要求：

1. 每次客户可下载测试包都必须使用新版本号。
2. GitHub Release 标记为 prerelease。
3. beta channel manifest 指向 beta 版本。
4. stable channel 不被 beta 覆盖。

### 5.2 正式版

正式版：

```text
4.7.5
```

要求：

1. 只能从已验证通过的 beta 范围中提升。
2. stable manifest、admin-service desktop release snapshot、GitHub Release、OSS/CDN 对象路径必须一致。
3. 正式版发布后才发布桌面 release announcement。
4. 正式版发布后归档旧桌面 release announcement。

## 6. 发布下载源策略

下载源顺序：

1. GitHub Release asset。
2. `download.entai.im` 主 CDN。
3. `download.kysion.net` 次 CDN。
4. 阿里云 OSS 镜像。
5. fallback asset source。

要求：

1. `downloadUrl` 保持主 CDN，兼容老客户端。
2. `downloadSources` 必须保留完整多源信息。
3. GitHub asset 使用稳定 ASCII 名称：`bjch-<version>-<platform>-<arch>.<ext>`。
4. OSS 作为大包上传优先源，上传后校验 size/hash，再 fan out 到 CDN/GitHub/fallback。
5. 加速源必须验证 HTTPS、HEAD、content-length、Accept-Ranges、Range 206 和 SHA256。
6. 不增加 180 秒周期测速定时器。
7. 客户端只在下载前和下载分片过程中做必要测速与源切换。

## 7. P0：4.7.5-beta.1 客户端测试包

### 7.1 范围

1. 合入当前已完成的 WhatsApp、Telegram、快捷输入、诊断、缓存、内存治理修复。
2. 升版本到 `4.7.5-beta.1`。
3. 构建 macOS arm64/x64 pkg。
4. 构建 Windows x64/arm64 MSI。
5. 发布 beta manifest。
6. 同步 admin-service beta desktop release snapshot。

### 7.2 门禁

1. `npm run verify:desktop-shell` 通过，或失败项必须明确为既有非阻塞并记录。
2. Windows MSI 必须在 `bjch-win-builder` 构建。
3. Windows x64/arm64 必须独立验证 installer UI、签名、`msiexec /a`、user-scope、HKCU、LocalAppData。
4. macOS arm64/x64 必须验证 app version、架构、签名。
5. manifest 必须包含四平台包，不允许只包含本次重打平台。
6. 公共 beta API manifest 返回 `4.7.5-beta.1`。
7. stable API manifest 仍保持当前正式版，除非执行正式发布。

### 7.3 验收

1. 覆盖安装不丢端口。
2. 覆盖安装不丢 WhatsApp / Telegram 登录态。
3. 快捷输入筛选项和偏好不丢。
4. WhatsApp 编辑按钮显示及时。
5. WhatsApp 译文预览删除、剪切、粘贴、通道切换稳定。
6. Telegram 标签/会话装饰缓存不持续增长。
7. 空闲 CPU 和内存波动不出现明显回归。

## 8. P1：正式版 4.7.5 发布

前置条件：

1. `4.7.5-beta.x` 客户体验通过。
2. 未发现阻塞级安装、更新、登录态、翻译、快捷输入和 WhatsApp/Telegram 功能回归。
3. 版本号提升为 `4.7.5`。

任务：

1. 重新构建四平台正式包。
2. 上传 OSS 并校验。
3. 同步 CDN、GitHub、fallback。
4. 生成并发布 stable manifest、versioned manifest、history manifest。
5. 同步 admin-service desktop release snapshot。
6. 发布桌面正式版公告。
7. 归档旧桌面正式版公告。
8. 写入 `docs/release-version-log.md`。

门禁：

1. GitHub Release `v4.7.5` 存在，且四平台 asset 名称和大小正确。
2. 公共 stable API manifest 返回 `4.7.5`。
3. public manifest 和 admin snapshot 一致。
4. GitHub、主 CDN、次 CDN、OSS/fallback 至少按发布规范完成验证；未通过的源不得标记为 accelerated。

## 9. P2：插件热更新能力补齐

目标：

让官方 registry 下发的新 WhatsApp / Telegram 插件产物能真正生效，并且失败可回滚。

任务：

1. 调整正式插件产物优先级：registry resolved official artifact 高于同 ID 本地内置产物。
2. 本地内置产物仅作为网络不可用、校验失败、版本不兼容或 kill switch 后的 fallback。
3. 增加 page runtime dispose 协议。
4. 注入前清理旧 observer、timer、event listener、style 节点和全局临时状态。
5. 样式按 artifact hash 替换，不再只按 style id 判断是否存在。
6. 插件更新前清理待发任务；清理失败默认阻断。
7. 强制清理并更新必须由用户显式触发。
8. 插件更新失败自动回滚到上一个有效产物。
9. 增加插件版本、hash、签名、host compatibility、平台限制、最小客户端版本校验。

门禁：

1. WhatsApp / Telegram 远程新插件版本可实际生效。
2. 插件更新失败后原功能不消失。
3. 更新后标签、重粉、译文预览、待发队列、快捷输入不丢。
4. 重注入后没有重复 observer、重复 timer、重复 style。
5. 不打开新端口也能让已有端口进入新插件版本或明确提示 reload required。

## 10. P3：真实增量更新能力补齐

目标：

让 `.kt4patch` 从 manifest 元数据变成可应用、可回滚的真实更新方式。

任务：

1. 定义 `.kt4patch` 包结构。
2. 实现增量包生成器。
3. 实现增量应用器。
4. 校验 base payload hash。
5. 在 staging 目录应用 patch。
6. 校验 target payload hash。
7. 校验签名和 startup security manifest。
8. Windows 使用签名 updater helper 在主程序退出后切换。
9. macOS 保持系统安装器和签名模型优先。
10. 失败自动回退全量包。

门禁：

1. 不修改运行中的安装目录。
2. 应用失败不影响当前版本继续运行。
3. 不触碰用户数据目录、端口数据、平台登录态和偏好。
4. 四平台端到端验证通过前不得正式宣称完整支持增量更新。

## 11. 更新日志口径

允许写：

1. 优化客户端更新下载稳定性。
2. 优化插件注入运行时稳定性。
3. 优化 WhatsApp 译文预览和客户列表交互稳定性。
4. 优化快捷输入筛选和菜单体验。
5. 优化运行时诊断和内存治理。

禁止写：

1. 完整支持增量更新。
2. 完整支持插件热更新。
3. 已实现热更新替代客户端发版。
4. 已实现静默自动安装。

更新日志正文不得包含：

1. `宝金出海 4.x.x` 这类产品版本标题。
2. `主要更新`、`更新内容`、`修复内容` 这类纯分组标题。
3. 客户名称、账号、内部域名、密钥、调试路径。

## 12. 数据保护要求

覆盖安装不得删除：

1. 社交端口配置。
2. WhatsApp 登录态。
3. Telegram 登录态。
4. Line 等其它平台登录态。
5. Cookie、localStorage、IndexedDB、session storage。
6. 本地 SQLite。
7. 快捷输入数据和偏好。
8. 标签、客户信息、目标语言、翻译通道配置。
9. 代理配置和端口顺序。

允许删除：

1. 用户在社交平台主页主动删除某个端口时，删除该端口关联数据。
2. 过期下载缓存。
3. 过期诊断 ring buffer。
4. 超 TTL 且无业务引用的临时 pending network log。

## 13. 测试矩阵

### 13.1 单元测试

1. 版本比较：`4.7.5` 大于 `4.7.5-beta.1`。
2. beta channel 不覆盖 stable channel。
3. manifest 保留四平台包。
4. 多源下载选择和 fallback。
5. 下载缓存清理不删除当前版本和最新版本。
6. 插件产物选择优先级。
7. 插件更新失败回滚。
8. runtime dispose 清理重复注入副作用。

### 13.2 集成测试

1. 覆盖安装。
2. 登录态保持。
3. 更新检查。
4. Markdown 更新日志展示。
5. GitHub/OSS/CDN Range 下载。
6. Windows MSI 安装、覆盖安装、卸载。
7. macOS pkg 安装、覆盖安装。

### 13.3 业务冒烟

1. WhatsApp 客户选择。
2. WhatsApp 客户列表编辑按钮。
3. WhatsApp 译文预览。
4. WhatsApp 发送队列。
5. Telegram 会话列表装饰。
6. 标签、重粉、目标语言。
7. 快捷输入筛选和插入。
8. 代理端口启动。

## 14. 锁定检查清单

可以锁定的条件：

1. 版本目标明确为 `4.7.5-beta.1` / `4.7.5`。
2. 锁定时 `package.json.version = 4.7.4` 的事实已记录，当前实现已提升到 `4.7.5-beta.1`。
3. 增量更新不被作为 P0 承诺。
4. 插件热更新不被作为 P0 承诺。
5. 当前迭代用户可感知修复已归入客户端发版。
6. Windows / macOS 四平台构建和验证门禁明确。
7. 多源下载和 manifest 发布顺序明确。
8. 数据保护边界明确。
9. 更新日志口径明确。

审阅与锁定结果：

```text
通过，已锁定，进入实现。
```
