# 客户端公告接入进度台账

更新时间：2026-04-25

## 执行约束

- 当前分支不推送远程。
- 除非用户明确要求，不主动提交 commit。
- 不回滚既有未提交改动。
- renderer 不直接请求公告服务，只通过 main -> preload -> renderer。
- 公告正文按纯文本展示，不渲染 HTML。
- 不硬编码真实业务域名。

## 阶段进度

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 0. 状态核对与台账 | 已完成 | 已确认远端工作区存在既有未提交改动，后续只做公告相关增量修改。 |
| 1. contracts 与 communication client | 已完成 | 已新增公告 API 类型和客户端封装；contracts type-check 通过，communication 在 build contracts 后 type-check 通过。 |
| 2. main runtime、缓存、IPC、窗口 | 已完成 | 已新增服务拉取、降级、read/dismiss、列表/详情窗口和首次弹窗窗口入口。 |
| 3. preload bridge | 已完成 | 已暴露公告 snapshot、read/dismiss、列表/详情窗口安全 API。 |
| 4. renderer 列表/详情弹窗与首页接入 | 已完成 | 首页点击详情、顶部入口列表、列表项详情已接入。 |
| 5. 首次弹窗与安全动作 | 已完成 | modalOnFirstSeen 复用详情窗口；外链和内部路由做白名单约束。 |
| 6. 测试、构建、打包、启动验证 | 已完成 | package:mac:dir 已通过，.app 已启动到 9223 调试端口。 |

## 断点恢复

1. 先读取本文件。
2. 再执行 git status --short 和必要的 git diff --stat。
3. 从第一个“未开始”或“进行中”阶段继续。
4. 不重做已完成阶段，除非验证失败。

## 当前风险

- 公告合同文档当前位于 /data/Kt/repos/kt4-desktop-client/docs，远端最新源码未同步该提交；本次以本地合同为准实现。
- 远端已有大量未提交 UI 与快捷话术改动，需要避免覆盖。

## 验证记录

- 2026-04-25：npm run type-check -w @kt4/contracts，通过。
- 2026-04-25：npm run build -w @kt4/contracts && npm run type-check -w @kt4/communication，通过。
- 2026-04-25：npm run type-check -w @kt4/desktop-main，通过。
- 2026-04-25：npm run type-check -w @kt4/desktop-preload，通过。
- 2026-04-25：npm run type-check -w @kt4/desktop-renderer，通过。
- 2026-04-25：npm run package:mac:dir，通过；207 个 desktop-main 测试通过。
- 2026-04-25：已启动 release/KT4 Desktop Client-darwin-arm64/KT4 Desktop Client.app，调试端口 9223 监听正常。
