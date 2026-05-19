# 桌面应用分层

## desktop-main

路径：`apps/desktop-main`

核心职责：

- 创建和管理 Electron `BrowserWindow`。
- 管理平台工作区 `BrowserView`。
- 注册 `ipcMain.handle` 通道。
- 维护登录会话和设备身份。
- 管理本地 SQLite registry。
- 维护平台账号实例、稳定 partition、最后选中平台。
- 对接 KT4 服务端 clients。
- 组合 host runtime、plugin runtime、module runtime。
- 管理会话归档、资产处理、风险镜像、私有化 outbox。
- 执行平台运行时注入、主题跟随和恢复策略。

典型文件：

- `src/index.ts`：主进程总装配入口。
- `src/auth-runtime.ts`：登录和会话快照。
- `src/local-persistence-runtime.ts`：本地 registry 和 platform instance。
- `src/plugin-resolution-runtime.ts`：插件 resolve、artifact 准备、debug override。
- `src/conversation-archive-runtime.ts`：会话归档 runtime。
- `src/outgoing-translation-gated-send.ts`：发送前翻译和门禁。
- `src/private-mode-outbox-runtime.ts`：私有化 outbox 辅助。
- `src/telegram-runtime-injection.ts`、`src/whatsapp-runtime-injection.ts`：平台注入入口。

## desktop-preload

路径：`apps/desktop-preload`

核心职责：

- 用 `contextBridge` 暴露 renderer API。
- 把 renderer 调用转换为受控 IPC。
- 暴露窗口控制、登录、平台端口、团队、画像、快捷话术、公告、支持反馈、语言选择、翻译预览、归档诊断等能力。

约束：

- 不直接做业务决策。
- 不直接访问数据库。
- 不保存长期业务缓存。
- 不把任意 IPC 暴露给 renderer。

## desktop-renderer

路径：`apps/desktop-renderer`

核心职责：

- React 工作台壳。
- 登录和会话恢复 UI。
- 首页、平台、团队、设置、工具区。
- 平台端口管理。
- 工作区布局和 BrowserView bounds 通知。
- 右侧上下文面板、快捷话术、画像入口、支持反馈、公告等。

典型文件：

- `src/App.tsx`：主工作台。
- `src/QuickPhraseWorkspace.tsx`：快捷话术工作台。
- `src/PlatformPortDialogApp.tsx`：平台端口弹窗。
- `src/NetworkLogWindowApp.tsx`：网络日志窗口。
- `src/SupportFeedbackWindowApp.tsx`：支持反馈窗口。

## 数据流

```text
Renderer UI
  -> window.kt4Desktop.* / window.kt4Window.*
  -> preload IPC wrapper
  -> ipcMain handler
  -> main runtime / service client / local store
  -> response snapshot
  -> renderer state
```

Renderer 不绕过 preload；平台 BrowserView 不直接成为业务事实源，必须通过插件 runtime 和宿主能力上报标准事件。

