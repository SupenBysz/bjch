# 桌面客户端启动安全检测修复与优化迭代方案 V1

## 1. 背景

Windows 客户端启动阶段原有安全检查包含两类不稳定检测：

1. 使用 PowerShell `Get-AuthenticodeSignature` 检测 `bjch.exe` 签名状态。
2. 使用 PowerShell 批量检测 Windows `System32` 系统 DLL 签名状态。

这两类检测依赖用户机器的证书链、吊销检查、PowerShell、Defender、第三方杀软、磁盘 IO 和系统补丁状态。即使 Windows 安装包和 `bjch.exe` 在构建机上已经完成 Authenticode 签名，用户机器上仍可能返回 `NotTrusted`、`UnknownError`、超时或空输出。旧逻辑会把这些情况展示为“签名未知”或“系统可信性暂未确认”，容易误导用户，也会拖慢启动。

本次迭代目标是重构启动安全边界：启动阶段只执行确定性、可控、可复现的安全检查。系统可信性交给 Windows 系统本身，BJCH 只负责校验 BJCH 自身安装目录的完整性。

## 2. 核心原则

1. 非必要不阻塞启动。
2. 不校验 Windows 系统文件 hash。
3. 不在启动阶段依赖用户机器的证书链信任状态。
4. 只校验 BJCH 自身安装目录中的静态打包文件。
5. 用户数据、登录态、缓存、日志、插件热更新缓存不得纳入启动完整性 hash。
6. 发现 BJCH 核心文件被改动时必须阻断启动。
7. 证书签名校验仍保留在发布构建阶段，不作为用户启动阶段强警告来源。

## 3. 范围

### 3.1 纳入完整性校验

仅限 BJCH 安装根目录中的静态文件，例如：

- `bjch.exe`
- Electron 运行时文件
- 客户端自带 `.dll`
- 客户端自带 `.node`
- `resources/app.asar`
- `resources/.env.defaults`
- `locales/*`
- 打包时生成并随应用安装的静态资源

### 3.2 不纳入完整性校验

- `C:\Windows\System32\*`
- 任意 Windows 系统文件
- 用户数据目录
- WhatsApp、Telegram 等平台登录态
- BrowserView/session/cache 数据
- SQLite 数据库
- 日志
- 临时下载目录
- 更新包缓存
- 插件热更新缓存和运行期插件数据

插件热更新包完整性由插件解析与分发链路自身的 hash/签名机制负责，不能混入启动安全 manifest。

## 4. 实锤根因

1. “有签名”不等于“用户本机验证为 `Valid`”。
2. 当前 Win 包和 exe 在构建机可验证签名，但自签名或内部证书在普通客户机器上不会天然被信任。
3. 旧启动逻辑把 `NotTrusted`、`UnknownError`、PowerShell 失败、超时都折叠成 `unknown`。
4. `system-trust` 还会检测 Windows 系统 DLL，检测对象不属于 BJCH，可变性高，且经常被系统环境影响。
5. 这些检测位于启动关键路径，导致启动页等待、超时和误导性警告。

## 5. 目标体验

1. Windows 正常安装包启动时不再出现“签名未知”“系统可信性暂未确认”等误导警告。
2. 启动阶段不再等待 Windows 系统 DLL 签名检测。
3. 启动安全检查应快速完成，主要耗时来自本地文件 hash。
4. 修改或破坏 BJCH 安装目录核心文件后，启动必须阻断。
5. 不影响用户端口数据、偏好、平台登录态和插件热更新缓存。

## 6. 方案设计

### 6.1 启动检查项重构

启动阶段保留：

- 程序完整性：`startup-security-manifest.json` hash 校验。
- 防注入检测：高风险启动参数、`NODE_OPTIONS`、`ELECTRON_RUN_AS_NODE` 等。
- 运行环境基础检查：安装路径基础检查。
- 网络配置基础检查：hosts 和代理环境变量提示。
- 本地数据目录可用性检查。

启动阶段移除：

- Windows `system-trust` 系统 DLL 签名检测。
- Windows `bjch.exe` Authenticode unknown 强提示。

### 6.2 Manifest 生成策略

Windows 打包时，`startup-security-manifest.json` 以 BJCH 安装根目录为 root 生成。

生成内容：

- 每个纳入文件的相对路径。
- SHA256。
- 文件 size。
- manifest digest。
- app version。
- platform。
- generatedAt。

排除内容：

- manifest 文件自身。
- `.DS_Store`。
- 运行期可变目录和可变文件。

### 6.3 启动校验策略

启动时读取 manifest：

1. 校验 manifest schema。
2. 校验 manifest digest。
3. 按 manifest 中的文件列表逐个校验：
   - 文件必须存在。
   - 文件路径必须在 manifest root 内。
   - 文件 SHA256 必须匹配。
   - 文件 size 必须匹配。
4. 任意核心文件缺失或 hash 不一致，阻断启动。

### 6.4 安装目录额外可执行文件检测

1. 扫描安装根目录中所有可执行或可加载文件：
   - `.exe`
   - `.dll`
   - `.node`
   - `.asar`
2. 如果发现 manifest 未登记的上述文件：
   - 默认视为高风险。
   - 可执行或可加载文件应阻断启动。
3. 对非可执行静态资源是否闭环校验，按风险再评估。

该项用于防止 DLL 劫持或额外可执行文件注入，但仍只扫描 BJCH 安装目录，不扫描系统目录。

### 6.5 发布签名策略

发布构建阶段仍必须执行签名校验：

- `bjch.exe`
- `.dll`
- `.node`
- MSI

构建机上签名失败必须中断打包或发布。

用户启动阶段不再因为自签名在本机不受信任而弹强警告。未来如果接入公信 CA 或 Microsoft Artifact Signing，可在诊断页展示签名状态，但仍不作为启动关键路径阻断项。

## 7. 当前已完成项

1. Windows 启动检查列表已移除 `system-trust`。
2. Windows 启动时不再用 `bjch.exe` Authenticode unknown 生成运行环境警告。
3. 旧 Windows 系统 DLL 签名检测逻辑已从启动安全 runtime 移除。
4. Windows manifest 生成根已改为 BJCH 安装根目录。
5. manifest 生成器已排除 manifest 自身。
6. 已增加安装目录未登记可执行或可加载文件检测。
7. 已增加回归测试：
   - Windows 启动检查不包含 `system-trust`。
   - 启动安全 runtime 不再包含 Windows Authenticode 或系统 DLL 可信性检测。
   - Authenticode 检测不可用时，manifest hash 通过则启动通过。
   - `bjch.exe` hash 被篡改时启动阻断。
   - manifest 未登记的 `.dll` 出现在安装目录时启动阻断。
   - manifest 生成器覆盖 Windows 安装根目录文件。

## 8. 待补强项

### P0

1. 重新打包 Windows x64/arm64，确保新 manifest 生效。
2. 在 Windows 实机或 VM 验证：
   - 正常安装启动不再出现签名未知警告。
   - 正常安装启动不再出现系统可信性超时。
   - 修改 `bjch.exe` 后启动阻断。
   - 修改 `resources/app.asar` 后启动阻断。

### P1

1. 启动安全日志增加：
   - manifest 文件数量。
   - 校验耗时。
   - 失败文件相对路径。
   - failure reason。

### P2

1. 接入公信代码签名后，在诊断页展示签名状态。
2. 插件热更新完整性状态与启动安全状态分开展示。
3. 增加发布产物 manifest 覆盖率审计：
   - Windows x64。
   - Windows arm64。
   - macOS arm64。
   - macOS x64。

## 9. 验收标准

1. Windows 客户端启动不再出现系统可信性长时间检测或超时。
2. Windows 客户端启动不再因为自签名证书显示“签名未知”强警告。
3. BJCH 安装目录核心文件被篡改时启动必须阻断。
4. BJCH 安装目录出现 manifest 未登记的 `.exe/.dll/.node/.asar` 时启动必须阻断。
5. Windows 系统文件变化、系统补丁升级、系统语言差异不会触发 BJCH 完整性误报。
6. 用户端口、偏好、登录态、缓存、插件数据不受影响。
7. Windows x64/arm64 新安装包均通过安装、启动、完整性篡改验证。

## 10. 测试清单

自动化测试：

- `npm run type-check -w @kt4/desktop-main`
- `node --test apps/desktop-main/test/startup-security-runtime.test.js`
- `node --test apps/desktop-main/test/windows-msi-package-script.test.js`
- `npm run test:desktop-main`

手工验证：

1. 安装新版 Windows x64 MSI。
2. 首次启动，确认无系统可信性超时。
3. 首次启动，确认无签名未知强警告。
4. 关闭客户端，修改 `bjch.exe` 任意字节，启动应阻断。
5. 恢复安装，修改 `resources/app.asar` 任意字节，启动应阻断。
6. 恢复安装，在安装根目录新增未登记 `rogue.dll`，启动应阻断。
7. 新建端口、恢复端口、已有 WhatsApp/Telegram 登录态不丢失。

## 11. 风险与回滚

风险：

- manifest 覆盖范围扩大后，如果打包目录中包含运行期可变文件，可能产生误报。
- Windows 安装根目录若被第三方安全软件临时改写文件，可能触发完整性阻断。

规避：

- manifest 只覆盖安装态静态文件。
- 用户数据和缓存不得写入安装目录。
- 发布前必须在干净安装和覆盖安装两种场景验证。

回滚：

- 如新 manifest 覆盖范围误报，可临时回滚到只校验 `resources/app.asar` 与 `.env.defaults`。
- 不建议恢复 Windows `system-trust` 启动检测。
