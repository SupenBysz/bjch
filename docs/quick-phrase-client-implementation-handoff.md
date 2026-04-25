# 快捷话术客户端接入交接记录

## 执行基线

- 远程源码：`/Volumes/AiWorkSpace/BJ/kt4-desktop-client`
- 执行方式：通过 `ssh local-dev` 操作远程最新源码，本地 `/tmp/kt4-desktop-client-remote` 仅作为打补丁工作副本。
- 起始分支：`main`
- 起始提交：`fc38d6f9d575d7a4b0575f4bcf2fb7b1e40b692e`
- 起始状态：存在用户已有未提交改动，执行期间不回退、不覆盖无关改动。
- Push 策略：当前分支禁止 push，除非用户明确授权。

## 任务范围

必须完成：

- `packages/contracts` 快捷话术类型。
- `packages/communication` 快捷话术服务客户端。
- `apps/desktop-main` capability runtime、会话缓存、降级保护、IPC。
- `apps/desktop-preload` bridge 方法。
- `apps/desktop-renderer` bridge facade、首页入口、动态标签、管理页。
- `enabled / disabled / read_only / degraded / uninstalled` 状态处理。
- 分类、话术 CRUD、搜索防抖、状态筛选、平台筛选、排序、导入预览、提交导入、导出 JSON/CSV。
- 编译、打包 `.app`、启动验证。

明确不做：

- 不做快捷码。
- 不做社交平台输入框快捷插入。
- 不接后台 admin API。
- 不把 `kt4-quick-phrase-admin` 后台插件启停等同于客户端能力状态。
- 不写死真实服务域名。
- 不创建本地持久化第二真相。
- 不调用 `markUsage`，等待后续快捷输入使用链路接入。

## 当前阶段

- 已完成：全部实现、全量验证、打包 `.app`、启动。
- 正在执行：无。
- 下一步：等待人工查看 UI 效果或继续迭代。

## 已修改文件

- `docs/quick-phrase-client-implementation-handoff.md`
- `packages/contracts/src/quick-phrase.ts`
- `packages/contracts/src/index.ts`
- `packages/communication/src/quick-phrase-client.ts`
- `packages/communication/src/index.ts`
- `apps/desktop-main/src/quick-phrase-runtime.ts`
- `apps/desktop-main/src/quick-phrase-ipc.ts`
- `apps/desktop-main/src/index.ts`
- `apps/desktop-preload/src/index.ts`
- `apps/desktop-renderer/src/quickPhraseClient.ts`
- `apps/desktop-renderer/src/QuickPhraseWorkspace.tsx`
- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`
- `apps/desktop-renderer/src/assets/home/tool-icons/quick-phrase.svg`

## 已运行命令

- `ssh local-dev 'zsh -lc "cd /Volumes/AiWorkSpace/BJ/kt4-desktop-client && pwd && git rev-parse --abbrev-ref HEAD && git rev-parse HEAD && git status --short"'`
- `rsync -a --delete --exclude node_modules --exclude release --exclude tmp local-dev:/Volumes/AiWorkSpace/BJ/kt4-desktop-client/ /tmp/kt4-desktop-client-remote/`
- `npm run build -w @kt4/contracts`
- `npm run build -w @kt4/communication`
- `npm run build -w @kt4/desktop-main`
- `npm run build -w @kt4/desktop-preload`
- `npm run build -w @kt4/desktop-renderer`
- `npm run package:mac:dir`
- `open -n "/Volumes/AiWorkSpace/BJ/kt4-desktop-client/release/KT4 Desktop Client-darwin-arm64/KT4 Desktop Client.app"`

## 断线续接入口

1. 读取本文件。
2. 执行 `ssh local-dev 'zsh -lc "cd /Volumes/AiWorkSpace/BJ/kt4-desktop-client && git status --short"'`。
3. 重新同步远程到 `/tmp/kt4-desktop-client-remote`。
4. 从“当前阶段”继续。

## 阻塞点

- 暂无。

## 验收记录

- `npm run package:mac:dir` 通过。
- packages build/type-check 通过。
- apps type-check 通过。
- desktop-main 测试通过：204 pass。
- renderer Vite build 通过。
- `.app` 已重新打包并启动，当前进程 PID：`54902`。
- 静态边界检查：renderer 中未出现快捷话术服务 URL、Authorization、Bearer、归属 Header 拼接或直连服务请求；快捷话术 API 前缀和 Actor Header 只存在于 communication/main 边界。
- 未 push。

## 未自动覆盖风险

- 未接真实快捷话术服务做端到端数据验证。
- `enabled / read_only / disabled / degraded / uninstalled` 已按代码路径实现，但除当前实际环境外未逐一通过服务端返回状态手工切换验证。
