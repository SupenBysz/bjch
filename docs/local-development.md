# Local Development

## 当前状态

`kt3-desktop` 已完成 `P0-P8` 基线，当前处于 `post-P8` 等待新插件脚本方案阶段。

当前已经有：
- npm workspace
- 普通业务用户登录壳
- 登录壳已支持中/英切换、网络响应测速和 `3.6.0` 版本展示
- 直接走 `kt3-auth-service /api/auth/v1/login`
- 主窗口统一自绘窗口外壳
  - 主窗口当前统一使用 `frame: false`
- 登录成功后会调用 `kt3-entitlement-service /api/desktop/v1/entitlement`
  - 默认本地地址通过 `KT3_ENTITLEMENT_SERVICE_URL` 配置
  - 未配置时默认 `http://127.0.0.1:8095`
- `contracts / host-core / communication / plugin-host / module-host`
- `translation / proxy / private-mode / lead-gen / automation`
- `desktop-main / desktop-preload / desktop-renderer`
- `registry / plugin-control / private-service` typed clients
- Telegram / WhatsApp / LINE 的 pilot contract、host seam、runtime injection descriptor
- Telegram 的实际 runtime injection fixture：
  - hidden runtime window
  - runtime bridge preload
  - signal / send gate / log IPC seam
- WhatsApp 的实际 runtime injection fixture：
  - hidden runtime window
  - runtime bridge preload
  - signal / send gate / log IPC seam
- 本机最小 Electron + React 集成启动链

当前还没有：
- 智能域名切换登录
- 管理员登录模式
- Telegram 真实平台页面接入
- WhatsApp 真实平台页面接入
- LINE 真实 DOM/runtime 注入实现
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
- Telegram / WhatsApp 已接入隐藏 fixture runtime，可验证新的注入桥与宿主 seam。
- 还不能真实接入 Telegram / WhatsApp / LINE 的正式平台页面。
- 当前真实平台页面接入已推进到 `P8-03 WhatsApp actual runtime injection fixture`。

5. 启动本机 Electron + React 集成壳：

```bash
npm run start:desktop-shell
```

说明：
- 这个命令会先构建 `packages + apps`，再启动 Electron 主进程。
- 当前可以体验普通业务用户登录壳、`kt3` 会话换票结果、新宿主壳、runtime summary、hidden fixture 注入状态。
- 当前还不能进行真实 Telegram / WhatsApp / LINE 平台登录和业务操作。

6. 打本机 macOS `.app` 预览包：

```bash
npm run package:mac:dir
```

说明：
- 这个命令会先构建 `packages + apps`，再产出 unsigned 的本地 `.app`。
- 当前只适合做新宿主壳和 runtime 状态验证。
- 当前不代表已经具备真实平台登录和业务操作能力。

## 下一阶段开发重点

1. 等待新的插件脚本方案冻结后，定义 post-`P8` 阶段

## 约束

- 不从旧 `kt-desktop` 整仓复制
- 不迁移旧平台大脚本，只允许参考行为锚点
- 先建新宿主边界，再逐步提取旧能力
- README 和 docs 必须跟随阶段演进同步更新
