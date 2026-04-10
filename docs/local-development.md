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
  - 默认地址通过 `KT3_ENTITLEMENT_SERVICE_URL` 配置
  - 未配置时默认 `https://bus3.ktapi.org`
- `contracts / host-core / communication / plugin-host / module-host`
- `translation / proxy / private-mode / lead-gen / automation`
- `desktop-main / desktop-preload / desktop-renderer`
- `registry / plugin-control / private-service` typed clients
- `contact-profile / asset-service` 头像消费与本地缓存链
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
npm run verify:apps
```

说明：
- `npm run verify:apps` 会先跑 apps type-check，再跑当前接入的 `desktop-main` 自动化回归测试。
- 仓内 GitLab CI 会复用 `verify:desktop-shell` 作为发布前检查门槛。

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
- `desktop-main` 会优先从 `~/.kt3-desktop/.env.local` 读取环境配置；若没有，再回退到仓库根目录或 `.app` 外层目录的 `.env.local` / `.env`。
- 客户端侧 `contact-profile / asset-service` 统一走 `bus3.ktapi.org` 网关入口。可在仓库根目录放：

```bash
KT3_CONTACT_PROFILE_SERVICE_URL=https://bus3.ktapi.org
KT3_ASSET_SERVICE_URL=https://bus3.ktapi.org
```

也可以放到用户级配置目录：

```bash
mkdir -p ~/.kt3-desktop
cat > ~/.kt3-desktop/.env.local <<'EOF'
KT3_CONTACT_PROFILE_SERVICE_URL=https://bus3.ktapi.org
KT3_ASSET_SERVICE_URL=https://bus3.ktapi.org
EOF
```

6. 打本机 macOS `.app` 预览包：

```bash
npm run package:mac:dir
```

说明：
- 这个命令会先跑 `verify:desktop-shell`，再构建 `packages + apps`，最后产出 unsigned 的本地 `.app`。
- 当前只适合做新宿主壳和 runtime 状态验证。
- 当前不代表已经具备真实平台登录和业务操作能力。

## 本地头像缓存路径

头像缓存当前只由 `desktop-main` 负责写入，renderer 不直接碰磁盘路径。

本地目录约定：

- `app.getPath('userData')/state/auth-session.json`
  - 登录态持久化
- `app.getPath('userData')/state/desktop-registry.sqlite`
  - 本地 metadata registry
- `app.getPath('userData')/cache/avatar/<user-scope>/by-asset/<prefix>/<avatarAssetId>/avatar.bin`
  - 优先路径，按 `avatarAssetId` 命中本地头像缓存
- `app.getPath('userData')/cache/avatar/<user-scope>/by-asset/<prefix>/<avatarAssetId>/meta.json`
  - 对应头像缓存元数据
- `app.getPath('userData')/cache/avatar/<user-scope>/by-url/<prefix>/<sha256(url)>/avatar.bin`
  - 只有服务端还没给出 `avatarAssetId` 时才走的 URL 兜底缓存

约束：

- `<user-scope>` 由当前登录 `userId` 计算，避免本机切号时共用头像缓存。
- contact-profile 头像、平台实例 `cachedAvatarUrl`、运行时 observed identity 头像统一复用这棵目录。
- 联系人列表项头像只按调用方给出的 `prefetchAvatarCount` 做分页预热，不做整页全量预拉。
- `by-asset` 默认保留 30 天，`by-url` 默认保留 7 天；启动恢复和后续缓存命中时都会顺手清理过期项。
- renderer 只消费 `kt3-media://avatar/...` 本地协议地址，不直接拼接磁盘绝对路径。
- 客户端优先走 `kt3-contact-profile-service -> kt3-asset-service`，不直连 `MinIO/OSS`。

需要真实跑通头像缓存时，至少配置：

- `KT3_CONTACT_PROFILE_SERVICE_URL`
- `KT3_ASSET_SERVICE_URL`

## 客户画像异步导入

- 平台右侧 `客户画像 / Contact Profile` 侧栏已接受 contact-profile 冷启动空结果，不再假定首次打开就有完整联系人数据。
- renderer 会轮询账号级 `GET /api/contact-profile/v1/accounts/{accountId}/sync/status`。
- 若账号仍未进入导入态，桌面端会补发一次 `POST /api/contact-profile/v1/accounts/{accountId}/sync/import-legacy`。
- 若服务端返回失败态，侧栏会显示失败标签并允许人工重试。
- 当前侧栏内的候选联系人列表只对可见区联系人执行头像本地化；scroll 后会继续按当前可见切片补齐，不做整列全量 asset 拉取。
- 首页 `Contacts` 工具页复用同一套 bridge，但会补上账号切换、搜索、分页和详情查看；列表头像仍然只 hydrate 当前可见区。

## 下一阶段开发重点

1. 等待新的插件脚本方案冻结后，定义 post-`P8` 阶段

## 约束

- 不从旧 `kt-desktop` 整仓复制
- 不迁移旧平台大脚本，只允许参考行为锚点
- 先建新宿主边界，再逐步提取旧能力
- README 和 docs 必须跟随阶段演进同步更新
