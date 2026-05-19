# 历史仓库关系

## 当前主线

`/data/agentapi/repos/kt4-0/kt4-desktop-client`

当前 KT4 桌面客户端主仓。技术栈：

- Electron
- React
- TypeScript
- Vite
- npm workspaces

它承接产品化主线，不再把旧实验工作区作为主线来源。

## KT3 新宿主

`/data/agentapi/repos/kt3-0/kt3-desktop`

KT3 新一代桌面宿主。结构与 KT4 主线高度接近：

- `apps/desktop-main`
- `apps/desktop-preload`
- `apps/desktop-renderer`
- `packages/*`
- `plugins/*`

它是 KT4 主线的重要前身和参考基线，但不再是当前主仓。

## 旧存量客户端

`/data/agentapi/repos/KTAIorg/kt-desktop`

旧 Electron + Vue + Vite 客户端。特征：

- Vue renderer。
- `electron-builder`。
- `electron/main/plugin.json`。
- `electron/main/plugins/*` 大脚本。
- `PublicKT`、`sendToHost`、`sendToHostSync`。
- WhatsApp / Telegram / LINE 逆向和注入逻辑较重。

KT4 不直接兼容旧插件运行时。旧脚本只作为平台行为和选择器参考，不作为新 runtime 的接口兼容目标。

## 其它候选仓库

`/data/agentapi/repos/D36u99er/KTAI-desktop` 和 `/data/agentapi/repos/D36u99er/kt_client` 当前只看到空仓或无有效项目文件，不作为当前 KT4 桌面客户端主线判断依据。

`/data/agentapi/repos/kt-entai/entai-im-app` 是 Expo / React Native IM 应用，不是 KT4 Electron 桌面客户端。

## 迁移方向

主线方向：

```text
旧 KTAIorg/kt-desktop 行为经验
  -> kt3-0/kt3-desktop 新宿主和插件体系基线
  -> kt4-0/kt4-desktop-client 产品化主线
```

关键变化：

- Vue 壳迁到 React 工作台壳。
- 旧 webview 宽权限接口迁到 preload 受控 bridge。
- 大脚本插件迁到 manifest + capability + registry resolve。
- 业务策略从平台脚本收回宿主和服务端。
- 本地归档、私有化 outbox、画像、资产、快捷话术等变成 KT4-native 运行链路。

