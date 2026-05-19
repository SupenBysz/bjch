# 构建与发布

## 构建顺序

推荐完整构建：

```bash
npm run verify:desktop-shell
npm run build:desktop-shell
```

`build:desktop-shell` 会先构建 packages，再构建 apps。

## macOS 打包

```bash
npm run package:mac:arm64:dir
npm run package:mac:x64:dir
```

打包脚本：

- `scripts/package-macos-dir.mjs`
- `scripts/set-macos-bundle-display-name.mjs`

覆盖内容：

- Electron app 目录打包。
- 应用名和 bundle display name。
- 图标资源。
- 排除 `.git`、`release`、`tmp` 等无关目录。

## Windows 打包

```bash
npm run package:win:x64:dir
npm run package:win:arm64:dir
```

打包脚本：

- `scripts/package-windows-dir.mjs`

覆盖内容：

- Windows app 目录打包。
- 应用图标。
- 主进程、preload、renderer 构建产物复制。
- 排除无关目录。

## 资源边界

图标和应用资源：

- `resources/icons`
- `assets/img`
- `apps/desktop-renderer/src/assets`

注意：

- 不把本地 `.env.local` 打进源码。
- `.env.defaults` 可以提供受控默认公网入口。
- 私有化客户配置不进入仓库。
- token、真实私有域名、客户部署细节不进入安装包源码。

## 发布前检查

建议至少执行：

```bash
npm run verify:desktop-shell
npm run test:desktop-main
npm run build -w @kt4/desktop-renderer
```

涉及插件或平台注入时，额外检查：

- Telegram runtime injection tests。
- WhatsApp runtime injection tests。
- 平台真实运行态 smoke，若当前环境不可用需记录缺口。

涉及私有化或归档时，额外检查：

- conversation archive tests。
- private-mode tests。
- outbox / confirmation / retry 相关测试。

