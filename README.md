# kt4-desktop-client

宝金出海 桌面客户端。本文档按 KT4 README/CHANGELOG 撰写规范 V6 维护，只描述当前源码、脚本、包配置和测试中可验证的事实。

## 仓库定位

- 仓库名称：`kt4-desktop-client`。
- 仓库类型：Electron + React 桌面客户端。
- 当前版本：`4.7.0-beta.2`。
- 版本来源：`package.json`，打包前由 `sync:desktop-version` 同步到桌面应用元信息。
- 产品名称：`宝金出海`。
- 解决方案职责：承载客服/业务员桌面工作台、社交平台运行时、翻译预览、快捷话术、客户信息侧栏和本地桌面打包发布。

## 实际功能介绍

### 已实现

- Electron 主进程、preload 安全桥接和 React 渲染层三段式桌面架构。
- Telegram、WhatsApp、Line 等社交平台运行时适配，包含消息观察、译文展示、发送前翻译和快捷输入联动。
- 快捷话术支持文本、图片、语音、标签筛选、备注搜索、媒体预览和运行时发送。
- 客户附加信息侧栏、客户画像/标签相关 IPC、全局侧滑单例控制和会话上下文联动。
- 桌面端多语言与翻译语言选择，Windows/macOS 打包、版本同步、更新 manifest 生成和 MinIO 发布脚本。
- 支持稳定版与 Beta 更新检测开关，启用 Beta 时优先检查 Beta 更新并可回退稳定版。
- 支持客户端插件治理、插件版本兼容检查、插件自检和运行时重新注入，降低平台插件更新后必须重启客户端的概率。
- 支持业务 DNS 优化诊断和 IPv4 / IPv6 分项业务延时检测，便于定位业务链路超时。
- 支持服务端配额消费模式读取，客户端按服务端策略控制可用消费类型。
- 支持设备运行时心跳与服务端终端保活策略读取，社交账号页面保活池可按后台配置动态调整。
- 快捷话术支持独立编辑窗口、侧边栏快捷新增/编辑和按内容自动生成标题。

### 预留或仅文档

- 未从当前源码、脚本或配置中确认的客户端能力不写入本 README。

### 不属于本仓职责

- 本仓不维护服务端组织、权限、额度、USDT 账务、客户属性 schema 或快捷话术库事实源。
- 本仓不负责后台插件菜单和机构权限池授权；后台能力由 admin-service、admin-web 和各插件承接。

### 事实来源

- `package.json`
- `apps/desktop-main/`
- `apps/desktop-preload/`
- `apps/desktop-renderer/`
- `packages/`
- `plugins/telegram/`、`plugins/whatsapp/`、`plugins/line/`
- `scripts/`

## 目录和文件结构

```text
kt4-desktop-client/
├── apps/desktop-main                # Electron 主进程、窗口、IPC 和平台运行时入口
├── apps/desktop-preload             # Preload 桥接与安全 IPC 暴露
├── apps/desktop-renderer            # 桌面客户端 React 渲染层
├── packages/contracts               # 跨进程/跨模块类型契约
├── packages/host-core               # 宿主核心能力
├── packages/communication           # 通信能力模块
├── packages/conversation-pipeline   # 会话处理流水线
├── packages/translation             # 翻译能力模块
├── packages/proxy                   # 代理能力模块
├── packages/private-mode            # 私有化运行能力模块
├── plugins/telegram                 # Telegram 桌面运行时适配
├── plugins/whatsapp                 # WhatsApp 桌面运行时适配
├── plugins/line                     # Line 桌面运行时适配
├── assets/img                       # 客户端图片资源
├── resources/icons                  # 应用图标资源
├── resources/darwin                 # macOS 打包资源
├── scripts                          # 构建、版本同步、打包和发布脚本
├── docs                             # 客户端相关文档
├── package.json                     # 包信息、版本和工作区脚本
├── README.md                        # 仓库说明
└── CHANGELOG.md                     # 版本更新日志
```

## 解决方案内依赖仓库

| 依赖仓库 | 最低版本 | 依赖类型 | 用途 | 不可用影响 |
| --- | --- | --- | --- | --- |
| `kt4-gateway-service` | `0.1.0` | 运行时依赖 | 客户端统一 API 入口，聚合认证、组织、计费、资源、翻译、话术和客户相关请求。 | `kt4-gateway-service` 不可用时，客户端统一 API 入口相关功能会失败或降级。 |
| `kt4-auth-service` | `0.3.3` | 运行时依赖 | 登录、刷新、登出和会话状态链路的服务端事实源。 | `kt4-auth-service` 不可用时，登录、刷新、登出和会话状态链路的服务端事实源相关功能会失败或降级。 |
| `kt4-device-service` | `0.3.0` | 运行时依赖 | 设备运行时心跳、强制下线、客户快照同步命令和终端保活策略下发。 | `kt4-device-service` 不可用时，在线设备、强制下线、被动客户同步和社交账号页面保活策略下发会失败或降级到客户端本地兜底。 |
| `kt4-org-service` | `0.17.2` | 数据依赖 | 机构、组织、成员和权限上下文事实源。 | `kt4-org-service` 不可用时，机构、组织、成员和权限上下文事实源相关功能会失败或降级。 |
| `kt4-resource-service` | `0.1.1` | 运行时依赖 | 资源状态、额度显示和消费可用性判断。 | `kt4-resource-service` 不可用时，资源状态、额度显示和消费可用性判断相关功能会失败或降级。 |
| `kt4-billing-service` | `0.14.2` | 数据依赖 | 额度、USDT 余额、消费预检和账务事实源。 | `kt4-billing-service` 不可用时，额度、USDT 余额、消费预检和账务事实源相关功能会失败或降级。 |
| `kt4-translation-dispatch-service` | `0.1.0` | 运行时依赖 | 消息翻译、译文预览和 AI 上下文翻译调度。 | `kt4-translation-dispatch-service` 不可用时，消息翻译、译文预览和 AI 上下文翻译调度相关功能会失败或降级。 |
| `kt4-quick-phrase-service` | `0.2.0` | 运行时依赖 | 快捷话术、图片话术、语音话术、分类和使用记录。 | `kt4-quick-phrase-service` 不可用时，快捷话术、图片话术、语音话术、分类和使用记录相关功能会失败或降级。 |
| `kt4-contact-profile-service` | `0.5.1` | 运行时依赖 | 客户附加信息、客户属性、标签和社交客户资料。 | `kt4-contact-profile-service` 不可用时，客户附加信息、客户属性、标签和社交客户资料相关功能会失败或降级。 |
| `kt4-customer-insight-service` | `0.1.0` | 协作依赖 | 客户洞察画像和模型配置，当前通过客户端相关面板和后台配置协作。 | `kt4-customer-insight-service` 不可用时，客户洞察画像和模型配置相关功能会失败或降级。 |

## 被依赖关系

| 调用方仓库 | 建议版本 | 调用场景 | 本仓不可用影响 | 依据 | 可信度 |
| --- | --- | --- | --- | --- | --- |
| 暂未确认 | - | 当前未从解决方案内其他仓库配置中发现直接调用桌面客户端的运行时依赖。 | 无服务端运行时阻断；发布和版本管理仍需要客户端产物。 | 当前源码与后台 release 管理职责 | 中 |

## 依赖类型定义

- 强依赖：缺失后核心链路不能完成，例如登录、组织上下文、账务预检。
- 运行时依赖：请求期调用的服务，缺失会导致对应页面或接口失败。
- 宿主依赖：插件或前端需要宿主加载、注册、路由或代理。
- 数据依赖：读取其他仓库维护的事实数据，本仓不拥有该事实源。
- 协作依赖：跨模块上下文或插件间协作，缺失时部分体验降级。
- 基础设施依赖：数据库、对象存储、缓存、外部模型或链节点等非本解决方案仓库。

## 版本兼容规则

- 推荐配套版本：当前 README 按 `4.7.0-beta.2` 版本事实编写。
- 最低版本：依赖表中的版本为当前可验证的服务协作版本；无法确认时应标注 `待确认`。
- 同步升级：桌面版本、打包脚本、平台适配、IPC 契约、语言包、发布脚本或服务接口变化时，需要同步 README 与 CHANGELOG。
- 发布规则：Windows MSI 必须在 Windows 构建机打包；macOS 包在 macOS 源头工作站打包；真实发布凭据只放本地环境文件。

## 模块不可用影响

- 关键影响：桌面客户端不可用时，业务员无法在桌面端进行社交平台工作台、消息翻译、快捷话术、客户信息侧栏和资源状态查看。
- 平台后台和后端服务不会因桌面客户端停止而停止，但客户端产物发布、版本下载和用户工作流会受影响。
- 降级能力：服务端数据不因客户端停止自动丢失；用户需要等待客户端恢复或使用其他已支持入口。

## 数据与职责边界

- 本仓负责桌面 UI、运行时注入、IPC、客户端缓存、打包脚本和发布产物生成。
- 组织、认证、额度、账务、话术、客户资料、翻译任务和发布版本事实分别由对应服务端仓库维护。
- `.env.local`、真实域名、MinIO 凭据、证书和客户敏感配置不得提交到仓库。

## 接口 / 菜单 / 路由快照

- IPC：preload 暴露 quick-phrase、contact-profile、translation、runtime、media preview 等桌面通道。
- 社交平台运行时：`plugins/telegram`、`plugins/whatsapp`、`plugins/line`。
- 打包脚本：`package:mac:*`、`package:win:*`、`generate:desktop-update-manifest`、`publish:desktop-update:minio`。
- 版本同步：`sync:desktop-version`。

## 运行环境与配置

- 运行依赖：`@mantine/core@^8.3.18`、`@mantine/hooks@^8.3.18`、`@tabler/icons-react@^3.44.0`。
- 开发依赖：`@electron/packager@^20.0.0`、`@types/node@^24.12.4`、`@types/react@^19.2.15`、`@types/react-dom@^19.1.9`、`@vitejs/plugin-react@^5.0.2`、`electron@42.2.0`、`react@^19.2.6`、`react-dom@^19.2.6`、`typescript@^5.9.2`、`vite@^7.3.3`。
- Windows MSI：按工作空间规范在 `bjch-win-builder` 构建，使用用户级安装到 `%LocalAppData%\Programs\BJCH`，桌面快捷方式名称为 `宝金出海`。
- macOS：源头仓库为 `local-mac:/Volumes/CodeSpace/BJGROUP/bjch`，图标同步脚本依赖 macOS 环境。

## 本地开发与验证

```bash
npm install
npm run type-check:packages
npm run type-check:apps
npm run test:apps
npm run build:desktop-shell
```

常用脚本：

- `dev:renderer`：`npm run dev -w @kt4/desktop-renderer`。
- `start:desktop-shell`：`npm run build:desktop-shell && electron apps/desktop-main/dist/index.js`。
- `package:mac:arm64:dir`：`npm run sync:desktop-icons && npm run verify:desktop-shell && npm run build:desktop-shell && node scripts/package-macos-dir.mjs arm64`。
- `package:win:x64:msi`：`npm run package:win:x64:dir && node scripts/package-windows-msi.mjs x64`。
- `package:win:arm64:msi`：`npm run package:win:arm64:dir && node scripts/package-windows-msi.mjs arm64`。
- `generate:desktop-update-manifest`：`node scripts/generate-desktop-update-manifest.mjs`。
- `publish:desktop-update:minio`：`node scripts/publish-desktop-update-minio.mjs`。

## 更新维护要求

- 修改能力、目录、依赖、接口、配置、不可用影响、职责边界或发布规则时，必须同步更新本 README。
- CHANGELOG 必须按版本维护，并在每个版本条目中写明更新日期、时间和时区。
- README 只描述当前运行说明，不写未落地规划、真实密钥、真实生产域名或大段历史流水。
