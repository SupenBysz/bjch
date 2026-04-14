# Development Plan

## 当前阶段

`workspace checkout + repo rename accepted`

当前目标不是继续把 `kt3-desktop` 当独立产品推进，而是把这套成熟宿主基线正式迁成 `kt4-desktop-client` 主线仓。

## 当前已具备

- 仓级身份已切换到 `kt4-desktop-client`。
- 当前代码基线来自 `kt3-desktop` 的干净主线 checkout。
- `R6` 第一刀的执行方案、合同冻结和验收口径已经齐备，可以在当前新仓重新落实现。
- 现有 Electron main / preload / renderer、plugin host、module host、本地持久化、private-mode、translation、平台 pilot 能力都已带入本仓。

## 当前缺口

- 内部 workspace 包名仍保留 `@kt3/*`，尚未做包级命名迁移。
- 历史文档、内部描述和部分脚本仍保留 `kt3-desktop` 语义。
- `plugin-registry / plugin-control / contact-profile / asset / bus` 还没纳入 KT4 第一刀。
- 远程 `kt4/kt4-desktop-client` 替换还没执行，仍受 runbook 保护。
- 现有 KT4 服务仓多数仍在本地未提交阶段，尚未进入统一 clean baseline。

## 下一步

1. 在当前新仓重新进入 `R6` 第一刀实现，而不是继续使用旧污染 worktree 的历史实现。
2. 优先回放：
   - `auth`
   - `org identity`
   - `resource`
   - `private`
   - `runtime-control`
3. 收口与 `kt4-auth-service / kt4-runtime-control-service / kt4-resource-service / kt4-private-service` 的服务侧未提交状态。
4. 进入下一阶段前，先决定：
   - 是否开始内部 `@kt3/* -> @kt4/*` 包级迁移
   - 是否先推进 `contact-profile / asset / plugin-service` 第二刀接入
5. 在远程替换前，继续遵守：
   - 远程备份分支/标签
   - `--force-with-lease`
   - runbook 预检

## 约束

- 客户端只允许消费 `kt4-*` 服务，不回退到 `kt3-*` 运行路径。
- 不把后台宿主、私有化控制面或业务插件逻辑塞进桌面客户端。
- 不在未做备份与验证的前提下直接替换远程 `kt4-desktop-client`。
- 不因为仓已经重命名，就假装内部迁移已经全部完成。
