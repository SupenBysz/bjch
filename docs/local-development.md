# Local Development

## 当前状态

`kt4-desktop-client` 当前处于 `workspace checkout + repo rename accepted`。

这意味着：

- 当前仓已经是 `KT4` 桌面客户端主线仓。
- 当前代码基线来自 `kt4-desktop` 干净 `main` 分支，客户端第一刀的 KT4 迁移将在本仓重新落实现。
- 内部 workspace 包名仍保留 `@kt4/*`，属于受控过渡态，不影响当前仓身份已经切到 `kt4-desktop-client`。

## 当前可运行范围

当前已经可以本地验证：

- Electron + React 基线桌面壳
- 既有 `kt4-desktop` 宿主能力基线
- 本次仓级重命名后的最小本地构建入口

当前还不包含：

- `plugin-registry / plugin-control / contact-profile / asset / bus` 的 KT4 第二刀接入
- 远程 `kt4-desktop-client` 替换
- 包级 `@kt4/* -> @kt4/*` 完整重命名

## 环境变量

当前业务后端 canonical 入口优先使用：

```bash
KT4_BACKEND_BASE_URL=https://<business-backend-base-url>
```

如需显式 debug override，再按服务单独覆盖：

```bash
KT4_AUTH_SERVICE_URL=
KT4_ORG_SERVICE_URL=
KT4_RESOURCE_SERVICE_URL=
KT4_PRIVATE_SERVICE_URL=
KT4_RUNTIME_CONTROL_SERVICE_URL=
KT4_PLUGIN_SERVICE_URL=
KT4_GATEWAY_BASE_URL=
KT4_CONTACT_PROFILE_SERVICE_URL=
KT4_ASSET_SERVICE_URL=
KT4_RELEASE_CHANNEL=
KT4_RUNTIME_MODE=
```

说明：

- `KT4_BACKEND_BASE_URL` 是当前业务后端统一 host，必须通过本地 `.env.local` 或环境变量显式提供。
- `KT4_*_SERVICE_URL` 只用于显式 debug override，不再建议把 `localhost` 当成客户端业务默认入口。
- 当前正式方向仍是：桌面客户端最终只消费 `kt4-*` 服务，且默认走统一公网入口。
- 设备域相关的真实调试、测试、发布地址不写入仓库；如需预置设备域入口，只允许写入 `.env.local` 或 `~/.kt4-desktop/.env.local`。
- 设备域初始化约束见 [device-runtime-env-init.md](device-runtime-env-init.md)。

## 常用命令

1. 安装依赖

```bash
npm install
```

2. 跑 packages / apps 检查

```bash
npm run type-check:packages
npm run type-check:apps
npm run verify:apps
```

3. 跑桌面壳完整校验

```bash
npm run verify:desktop-shell
```

4. 构建 packages 和 apps

```bash
npm run build:packages
npm run build:apps
```

5. 启动桌面壳

```bash
npm run start:desktop-shell
```

6. 只预览 renderer

```bash
npm run dev:renderer
```

## 当前约束

- 不要把本仓重新当成 `kt4-desktop` 独立产品线推进。
- 不要让客户端继续新增 `kt4-*` 服务依赖。
- 不要在没有 runbook 保护前直接执行远程覆盖。
- 不要因为仓级重命名已经完成，就假定内部包级迁移也已经完成。
