# Local Development

## 当前状态

`kt3-desktop` 目前仍处于仓库初始化阶段。

当前还没有：
- 本地启动脚本
- registry / plugin-control / private-service client gateways
- 真正的 host/plugin/module 装配

## 后续本地开发目标

后续需要逐步补齐：

1. workspace 根配置
2. contracts 包
3. host skeleton 包
4. Electron 主进程入口
5. React renderer 入口
6. module/plugin skeleton
7. gateways 与试点插件

## 约束

- 不从旧 `kt-desktop` 整仓复制
- 先建新宿主边界，再逐步提取旧能力
- README 和 docs 必须跟随阶段演进同步更新
