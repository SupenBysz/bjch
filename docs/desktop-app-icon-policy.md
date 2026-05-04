# 桌面应用图标规范

状态：已锁定
最后更新：2026-05-04

## 来源

- Figma 文件：保金出海 Copy。
- LogoDark 节点：`12015:551`。
- LogoLight 节点：`12015:577`。
- 仓库源 PNG：
  - `resources/icons/bjch-logo-dark.png`
  - `resources/icons/bjch-logo-light.png`
- 上述 PNG 已在 2026-05-04 与 Figma 节点导出的 1024x1024 截图校验一致。

## macOS 规则

- 标准公开版 `bjch` 桌面客户端必须使用 LogoDark 作为 macOS 应用图标。
- 公开版 macOS 图标标准资产为 `resources/icons/bjch-macos-default.icns`。
- 后续私有化或专用客户端必须使用 LogoLight 作为 macOS 应用图标。
- 私有化 macOS 图标标准资产为 `resources/icons/bjch-macos-private.icns`。
- 除非构建目标明确是私有化或专用客户端，否则不得将公开版切换为 LogoLight。
- 不依赖 macOS 亮色/暗色模式自动切换应用图标；应用包图标按构建版本固定。

## 打包要求

- `package:mac:arm64:dir` 与 `package:mac:x64:dir` 必须传入 `--icon=resources/icons/bjch-macos-default.icns`。
- 后续私有化或专用客户端打包必须传入 `--icon=resources/icons/bjch-macos-private.icns`。
- 打包后必须校验 `Contents/Info.plist` 包含 `CFBundleIconFile`，且 `Contents/Resources` 下存在被引用的 `.icns`。

## 资产校验

- `resources/icons/bjch-macos-default.icns`: `3e71cc09c33908e0a7ee5d8741b68d33086c98c3d3c12fdf8900f6490d670649`
- `resources/icons/bjch-macos-private.icns`: `9bb1751da333df56a9b7b9f9537f53df8722a6b7e810cde53a638b7e9d7a7e14`
