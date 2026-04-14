# Local Development

## 当前状态

`kt4-desktop-client` 当前处于 `workspace checkout + repo rename accepted`。

这意味着：

- 当前仓已经是 `KT4` 桌面客户端主线仓。
- 当前代码基线来自 `kt3-desktop` 干净 `main` 分支，客户端第一刀的 KT4 迁移将在本仓重新落实现。
- 内部 workspace 包名仍保留 `@kt3/*`，属于受控过渡态，不影响当前仓身份已经切到 `kt4-desktop-client`。

## 当前可运行范围

当前已经可以本地验证：

- Electron + React 基线桌面壳
- 既有 `kt3-desktop` 宿主能力基线
- 本次仓级重命名后的最小本地构建入口

当前还不包含：

- `plugin-registry / plugin-control / contact-profile / asset / bus` 的 KT4 第二刀接入
- 远程 `kt4-desktop-client` 替换
- 包级 `@kt3/* -> @kt4/*` 完整重命名

## 环境变量

第一刀优先使用以下 `KT4_*` 变量：

```bash
KT4_AUTH_BASE_URL=
KT4_RUNTIME_CONTROL_BASE_URL=
KT4_RESOURCE_SERVICE_URL=
KT4_PRIVATE_SERVICE_URL=
KT4_GATEWAY_BASE_URL=
KT4_RELEASE_CHANNEL=
KT4_RUNTIME_MODE=
```

说明：

- 当前仓里仍有大量历史 `KT3_*` 变量读取点，它们属于后续迁移范围，不代表正式目标路径仍是 `KT3`。
- 当前正式方向仍是：桌面客户端最终只消费 `kt4-*` 服务。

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

- 不要把本仓重新当成 `kt3-desktop` 独立产品线推进。
- 不要让客户端继续新增 `kt3-*` 服务依赖。
- 不要在没有 runbook 保护前直接执行远程覆盖。
- 不要因为仓级重命名已经完成，就假定内部包级迁移也已经完成。
