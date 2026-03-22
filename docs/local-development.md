# Local Development

## 当前状态

`kt3-desktop` 已完成 `P0-P7` 基线，当前进入 `P8 runtime injection implementation`。

当前已经有：
- npm workspace
- `contracts / host-core / communication / plugin-host / module-host`
- `translation / proxy / private-mode / lead-gen / automation`
- `desktop-main / desktop-preload / desktop-renderer`
- `registry / plugin-control / private-service` typed clients
- Telegram / WhatsApp / LINE 的 pilot contract、host seam、runtime injection descriptor

当前还没有：
- 一条命令启动完整 Electron + React 集成桌面端
- Telegram / WhatsApp / LINE 真实 DOM/runtime 注入实现
- 可直接拿来做业务操作的桌面可执行预览

## 当前可运行方式

1. 安装依赖：

```bash
npm install
```

2. 跑全量检查：

```bash
npm run type-check:packages
npm run type-check:apps
```

3. 构建 packages 和 apps：

```bash
npm run build:packages
npm run build:apps
```

4. 只预览 React renderer 壳：

```bash
npm run dev -w @kt3/desktop-renderer
```

说明：
- 这个命令当前只能体验新壳和 runtime summary。
- 不能真实接入 Telegram / WhatsApp / LINE 页面。
- 真正的页面运行时接入从 `P8-02` 开始。

## 下一阶段开发重点

1. `P8-02` Telegram actual runtime injection
2. `P8-03` WhatsApp actual runtime injection
3. `P8-04` LINE 实现顺序决策

## 约束

- 不从旧 `kt-desktop` 整仓复制
- 先建新宿主边界，再逐步提取旧能力
- README 和 docs 必须跟随阶段演进同步更新
