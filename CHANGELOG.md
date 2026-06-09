# 更新日志

本文件按版本维护，不再按日期段落记录。桌面客户端版本以根目录 `package.json` 为准。

## v4.7.0 Beta.2

- 更新时间：2026-06-09 16:44:56 +08:00（Asia/Shanghai）。

变更内容：
- 新增插件自检入口，可检查 WhatsApp、Telegram 插件运行状态、平台版本和关键外挂能力。
- 优化客户端插件管理能力，支持按服务端策略匹配插件版本，并进行更新检查、兼容处理和重新注入。
- 完善插件版本兼容策略，客户端和插件版本不匹配时可按兼容规则自动处理，降低插件过旧或过新导致功能异常的风险。
- 优化插件列表展示，插件名称改为中文展示，并使用更紧凑的分割线布局。
- 优化插件自检窗口，采用紧凑树形表格展示自检项，支持查看具体功能点自检结果。
- 优化插件自检异常反馈引导，便于反馈问题时携带必要诊断结果。
- 优化插件更新提示，检查后无需更新时改为轻量消息提示，避免页面布局跳动。
- 优化社交账号恢复窗口，按平台和账号树形展示，支持批量选择恢复账号。
- 优化社交账号恢复状态展示，将“确认登录”统一为已恢复状态，减少状态理解歧义。
- 优化社交账号恢复列表头像显示，优先展示真实头像，没有头像时按文字头像规则兜底。
- 优化 WhatsApp 商家号适配，提升商家号头像、名称和未读人数识别稳定性。
- 优化 WhatsApp 客户列表主题稳定性，扫码登录或主题切换时避免列表颜色样式错乱。
- 优化 WhatsApp 端口主题跟随能力，减少个别端口切换亮色、暗色后局部区域不跟随的问题。
- 优化客户列表外挂元素渲染时机，列表主题未稳定前暂缓显示，稳定后自动恢复。
- 优化 WhatsApp 已归档列表体验，归档列表宽度、拖拽宽度和返回客户列表的过渡更稳定。
- 优化 WhatsApp 已归档列表外挂能力，归档客户列表也支持附加标签、重粉标识等展示。
- 优化 WhatsApp 临时会话打开方式，通过手机号搜索打开会话时不再触发整页刷新。
- 优化 WhatsApp 临时会话发送链路，减少打开临时会话后发送无反馈或发送失败的问题。
- 优化 WhatsApp、Telegram 消息接收链路，减少新消息气泡出现延迟的问题。
- 优化客户列表摘要刷新，减少最后一条消息显示不及时或显示倒数第二条的问题。
- 优化标签、标签颜色和目标语言变更后的刷新链路，减少当前操作后延迟生效的问题。
- 优化版本更新下载体验，下载进度融入操作按钮展示，避免更新日志较长时看不到下载状态。
- 优化版本更新下载稳定性，支持网络波动后继续下载，降低重新下载安装包的概率。
- 新增业务 DNS 优化诊断，业务延时检测改为贴近真实业务请求链路。
- 业务延时检测新增 IPv4 / IPv6 分项检测，便于识别 IPv6 链路异常导致的业务超时。
- 优化网络诊断信息，业务超时场景可显示 DNS 厂商、地址族和错误类型，提升网络问题定位效率。
- 优化快捷话术能力状态刷新，减少能力状态异常时误提示已停用的情况。
- 快捷话术管理新增多选和批量删除能力，支持按选择结果或筛选结果批量删除话术。
- 修复 WhatsApp 客户列表在登录阶段可能出现浅色卡片与深色背景混杂的问题。
- 修复插件自检窗口亮色、暗色主题下样式不一致的问题。
- 修复部分插件状态统计与插件列表展示不一致的问题。
- 修复 WhatsApp 商家号未读人数统计不准确的问题。
- 修复部分 WhatsApp、Telegram 社交账号头像不同步、显示灰色或显示为空的问题。
- 补充插件治理、版本更新、快捷话术、WhatsApp/Telegram 注入链路相关测试覆盖。

验证方式：
- `npm run test -w @kt4/desktop-main`
- `npm run build:apps`
- macOS arm64/x64 pkg 构建、Windows x64/arm64 MSI 构建与上传校验。

## v4.7.0 Beta

- 更新时间：2026-06-08 01:46:48 +08:00（Asia/Shanghai）。

变更内容：
- 优化客户端插件管理能力，支持检查、更新、降级和重新注入平台插件，减少插件更新后必须重启客户端的情况。
- 完善插件版本兼容策略，客户端和插件版本不匹配时可按兼容规则自动处理，降低插件过旧或过新导致功能异常的风险。
- 新增插件诊断入口，可查看 WhatsApp、Telegram 插件版本、Web 版本、运行实例和关键能力状态，便于本机排查插件加载与页面适配问题。
- 新增远程协助诊断支持，遇到复杂问题时可按需生成客户端运行诊断结果，便于技术支持快速定位问题。
- 新增 Windows 运行性能诊断支持，可按需生成系统运行概览，辅助排查客户端卡顿、响应慢等问题。
- 优化插件列表展示，插件名称改为中文展示，并使用更紧凑的分割线布局。
- 优化插件更新提示，检查后无需更新时改为轻量消息提示，避免页面布局跳动。
- 新增业务 DNS 优化诊断，业务延时检测改为贴近真实业务请求链路。
- 业务延时检测新增 IPv4 / IPv6 分项检测，便于识别 IPv6 链路异常导致的业务超时。
- 优化网络诊断信息，业务超时场景可显示 DNS 厂商、地址族和错误类型，提升网络问题定位效率。
- 优化快捷话术能力状态刷新，减少能力状态异常时误提示已停用的情况。
- 快捷话术管理新增多选和批量删除能力，支持按选择结果或筛选结果批量删除话术。
- 优化社交账号恢复窗口，恢复状态展示更清晰，减少状态理解歧义。
- 优化社交账号恢复列表头像显示，优先展示真实头像，没有头像时按文字头像规则兜底。
- 优化 WhatsApp 商家号头像采集，提升商家号头像显示稳定性。
- 修复 WhatsApp 商家号未读人数统计不准确的问题。
- 修复部分 WhatsApp、Telegram 社交账号头像不同步、显示灰色或显示为空的问题。
- 修复插件列表统计与实际列表展示不一致的问题。

验证方式：
- `npm run verify:desktop-shell`
- `npm run test:desktop-main`
- macOS arm64/x64 pkg 构建、安装包元数据与公开下载校验。
- Windows MSI 因构建机 SSH 未恢复，本次 Beta 暂未发布。

## v4.6.8

- 更新时间：2026-06-05 12:55:11 +08:00（Asia/Shanghai）。

变更内容：
- 新增 WhatsApp 语音消息翻译支持，收到语音后可展示对应译文。
- 新增 Telegram 语音消息翻译支持，语音内容可进入对话译文展示链路。
- 适配后台语音翻译模型配置，语音消息可通过已配置的语音模型完成识别和翻译。
- 优化语音翻译结果复用，已完成翻译的语音消息可减少重复翻译和重复等待。
- 优化语音翻译状态展示，翻译中、翻译失败和已完成状态更清晰。
- 优化引用语音消息的翻译展示，语音译文前增加语音标识，并与附带文本译文分开展示。
- 修复 WhatsApp 引用消息发送异常，避免引用内容残留在待发送区域或未随消息正常发送。
- 优化 Telegram 引用语音消息发送与翻译展示，提升引用场景下的消息完整性。
- 优化对话译文气泡显示效果，修正气泡宽度、尾巴位置和底部对齐问题。
- 优化 WhatsApp 引用信息区域布局，使引用内容与输入框宽度保持一致，窗口尺寸变化后也能自动对齐。
- 优化语音消息译文外挂展示效果，使语音气泡与译文区域衔接更自然。

验证方式：
- `npm run verify:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.7

- 更新时间：2026-06-05 02:45:00 +08:00（Asia/Shanghai）。

变更内容：
- 优化社交账号一键恢复流程，账号恢复后会继续确认登录状态，确认成功后再显示恢复完成。
- 增加社交账号恢复“待确认”状态，未能及时确认登录时会明确提示，避免误判为已完全恢复。
- 优化恢复结果提示，区分已恢复、待确认、失败、跳过等状态。
- 优化社交账号头像状态刷新，恢复成功后左侧导航头像会更及时从灰色恢复为彩色。
- 优化短暂登录态波动处理，减少账号恢复或页面加载期间头像异常变灰的情况。
- 修复更新类公告中“检测更新”点击无效的问题。
- 优化公告详情和公告正文中的操作入口，点击“检测更新”可直接打开版本更新窗口并立即检测新版。

验证方式：
- `npm run type-check:apps`
- `node --test apps/desktop-main/test/platform-auto-restore-prompt-window.test.js apps/desktop-main/test/announcement-update-action.test.js apps/desktop-main/test/announcement-center-layout.test.js`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.6

- 更新时间：2026-06-04 22:27:43 +08:00（Asia/Shanghai）。

变更内容:
- 优化版本更新检测，默认不勾选 Beta 更新，并支持复制安装包下载链接。
- 优化版本更新历史加载，客户端可继续加载更多历史版本。
- 适配版本灰度推送范围，检测更新时按当前登录账号匹配可用版本。
- 优化加粉工单绑定流程，支持多选社交账号并批量绑定。
- 优化社交账号头像同步，提升 WhatsApp、Telegram 自定义头像显示稳定性。
- 适配后台终端保活配置，社交账号切换保活数量可动态生效。

验证方式:
- `npm run verify:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。
## v4.6.5

- 更新时间：2026-06-04 16:20:00 +08:00（Asia/Shanghai）。

变更内容：
- 优化加粉工单账号绑定流程，绑定后先建立账号快照，快照完成前不进入新增统计。
- 加粉工单绑定账号展示快照建立状态，降低刚绑定后立即加粉造成统计偏差的风险。
- 修复 Telegram 队列发送后原生输入框或内部草稿偶发残留的问题。
- 优化客户列表和对话顶部标签展示，取消过窄截断，尽量完整显示附加标签内容。
- 优化首页和状态栏所属团队显示兜底，减少成员账号团队信息为空的情况。
- 新增设备运行时社交账号页面保活策略适配，客户端可按后台下发的终端保活数量动态调整 BrowserView 保活池。
- 保留客户端本地保活数量兜底，设备服务暂不可用时仍可按本地默认策略运行。

验证方式：
- `npm run type-check:apps`
- `npm run build:apps`
- `npm run verify:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.4

- 更新时间：2026-06-04 05:00:15 +08:00（Asia/Shanghai）。

变更内容：
- 修复中文账号登录后所属团队识别异常的问题。
- 修复部分账号首页“所属团队”显示为空的问题。
- 修复底部状态栏所属团队显示为空的问题。
- 优化客户端组织信息识别链路，提升中文账号获取所属团队的稳定性。
- 首页和状态栏优先显示当前账号实际加入的团队，避免仅依赖团队管理权限数据。

验证方式：
- `npm run type-check --workspace @kt4/desktop-main`
- `npm run build:desktop-shell`
- CDP 验证中文账号首页和状态栏所属团队显示。

## v4.6.3

- 更新时间：2026-06-04 04:02:00 +08:00（Asia/Shanghai）。

变更内容：
- 新增加粉工单新粉明细查看，点击新增数量可查看对应新粉列表。
- 加粉工单新粉明细支持按工单、社交账号和日期查看，并支持分页加载。
- 优化加粉统计弹窗展示，适配亮色和暗色主题。
- 优化客户列表和对话顶部标签显示，避免标签内容被截断。
- 修复 Telegram 消息发送后输入框偶发残留问题。

验证方式：
- `npm run build:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.2

- 更新时间：2026-06-04 02:17:56 +08:00（Asia/Shanghai）。

变更内容：
- 优化加粉工单账号绑定体验，绑定后列表可及时刷新显示。
- 优化加粉工单已绑定账号展示，优先显示社交账号名称，避免只显示手机号或账号标识。
- 优化加粉工单平台筛选下拉菜单，避免菜单被窗口边界裁剪。
- 优化对话发送内容格式，保留用户输入中的换行内容。
- 优化版本更新历史列表，支持查看更多历史版本记录。
- 优化客户端更新安装提示流程，减少升级时的误操作。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.1

- 更新时间：2026-06-03 20:55:00 +08:00（Asia/Shanghai）。

变更内容：
- 优化加粉工单账号绑定体验，只显示当前业务员可绑定账号，并展示不可绑定原因。
- 新增加粉目标额度设置，支持查看账号目标进度和达标状态。
- 优化已绑定账号管理，未产生新增粉前支持解绑修正。
- 优化重粉检测和加粉工单列表展示细节，减少信息割裂。
- 优化启动环境检查提示，减少 Windows 环境下的误报。
- 增强 Windows 安装包签名与校验链路，提升安装可靠性。

验证方式：
- 发布前执行 `npm run verify:desktop-shell`。
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 构建和安装包校验。

## v4.6.0

- 更新时间：2026-06-03 10:27:54 +08:00（Asia/Shanghai）。

变更内容：
- 新增加粉工单实时工单、历史工单分组，查看工单更清晰。
- 优化加粉工单列表，支持按工单、社交账号、每日数据展开查看统计。
- 优化已绑定状态展示，显示已绑定账号数量，并可继续添加绑定账号。
- 新增绑定账号启用、暂停状态切换，便于控制单个账号是否参与加粉。
- 优化加粉工单平台展示、工单号复制、统计指标和列表排版。
- 优化加粉工单页面 tabs 样式，与重粉检测页面风格保持一致。
- 修复加粉工单绑定状态、统计数据和历史数据展示不完整的问题。

验证方式：
- `npm run verify:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 发布校验。

## v4.4.2

- 更新时间：2026-06-01 02:05:00 +08:00（Asia/Shanghai）。

变更内容：
- 新增 Beta 更新检测开关，可在设置页和更新窗口控制是否检查 Beta 版本。
- 启用 Beta 后更新检查优先检查 Beta，无可用更新或检查失败时自动回退稳定版。
- 更新包缓存按通道隔离，避免 Beta 和稳定版安装包缓存互相污染。
- 优化 WhatsApp 临时会话搜索打开方式，避免输入号码后触发页面整体刷新。
- 发布桌面端 4.4.2 稳定版更新包，并同步后台版本快照。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- `npm run test -w @kt4/desktop-main -- test/app-update-runtime.test.js`
- macOS arm64/x64 pkg 版本与 hash 校验
- Windows x64/arm64 MSI 解包、架构、UI 和用户级安装范围校验

## v4.4.1

- 更新时间：2026-05-31 23:45:00 +08:00（Asia/Shanghai）。

变更内容：
- 修复 4.4.0 发布后的桌面端更新包记录和安装包校验链路。
- 保持 Windows MSI 用户级安装、标准安装界面和四端 manifest 完整性校验。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 发布校验

## v4.4.0

- 更新时间：2026-05-31 18:28:00 +08:00（Asia/Shanghai）。

变更内容：
- 适配服务端配额消费模式策略，客户端消费模式按服务端返回的有效顺序和可用类型执行。
- 客户端界面语言补齐缅甸语默认语言库，减少远程语言包缺失时的英文回退。
- 优化启动安全检测页布局和检测结果展示，安全检测完成后保留检测项信息。
- 修复 WhatsApp/Telegram 消息展示、翻译缓存、队列发送和对话滚动相关问题。
- 优化快捷话术编辑窗口和自动标题生成入口。

验证方式：
- `npm run build:desktop-shell`
- desktop-main 回归测试
- macOS arm64/x64 pkg 与 Windows x64/arm64 MSI 发布校验

## v4.3.1

- 更新时间：2026-05-30 07:13:07 +08:00（Asia/Shanghai）。

变更内容：
- 修复 Telegram 快速发送队列翻译结果污染当前译文预览的问题。
- 修复 WhatsApp 队列发送回放时污染用户当前输入框草稿的问题。
- 优化 WhatsApp 队列发送回放保护，避免队列译文状态污染当前译文预览。
- 补充 Telegram 和 WhatsApp 队列发送隔离回归测试。

验证方式：
- `npm run build -w @kt4/desktop-main`
- `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/whatsapp-runtime-injection.test.js`
- `npm run build:desktop-shell`

## v4.2.3

- 更新时间：2026-05-26 19:35:34 +08:00（Asia/Shanghai）。

变更内容：
- 补齐客户端缅甸语本地默认语言包，减少离线或服务端语言包未命中时回退英文的问题。
- 完善客户端界面语言从服务端获取、缓存和覆盖本地语言的链路。
- 修复 WhatsApp 客户对话翻译通道和提供商菜单缺少图标的问题，保持与 Telegram 交互一致。
- 发布桌面端 4.2.3 更新包和稳定版更新清单。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs arm64`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs x64`
- `node scripts/package-windows-dir.mjs x64`
- `node scripts/package-windows-msi.mjs x64`
- `node scripts/package-windows-dir.mjs arm64`
- `node scripts/package-windows-msi.mjs arm64`

## v4.2.2

- 更新时间：2026-05-25 22:21:26 +08:00（Asia/Shanghai）。

变更内容：
- 将 Electron 从 38.8.6 升级到 42.2.0，运行底座同步到 Chromium 148。
- 完成 P0 依赖安全修复，`npm audit --audit-level=moderate` 已清零。
- 完成 P1 小版本升级：React、React DOM、Tabler Icons、Node/React 类型定义均升级到当前兼容版本。
- 完成 P2 打包工具链升级，将 `@electron/packager` 升级到 20.0.0。
- 修复 Packager 20 的 ESM 兼容问题，macOS 打包脚本不再依赖未导出的 bin 子路径，Windows 打包脚本改用命名导出。
- 更新客户端版本号到 4.2.2，并同步主进程和 preload 生成版本文件。
- 补齐 macOS x64/arm64 pkg 与 Windows x64/arm64 MSI 构建验证。
- 记录 Electron 42 首次运行二进制下载机制和 Windows 构建机验证结果。

验证方式：
- `npm audit --audit-level=moderate`
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`
- `npm run start:desktop-shell`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs arm64`
- `node scripts/package-windows-dir.mjs x64`
- `node scripts/package-windows-msi.mjs x64`
- Windows x64 MSI `msiexec /a` 抽取验证
- `node scripts/package-windows-dir.mjs arm64`
- `node scripts/package-windows-msi.mjs arm64`
- `KT4_DESKTOP_PACKAGE_RELEASE=1 node scripts/package-macos-dir.mjs x64`

## v4.2.1

- 更新时间：2026-05-25 08:54:49 +08:00（Asia/Shanghai）。

变更内容：
- 优化社交快捷话术图片和语音发送链路，双击图片/语音可直接发送到当前会话。
- 修复快捷话术分类 ID 为空导致的异常。
- 保持当前 Windows MSI 安装范围配置，并补充发布链路验证。

验证方式：
- `npm run type-check -w @kt4/desktop-main`
- `npm run type-check -w @kt4/desktop-preload`
- `npm run type-check -w @kt4/desktop-renderer`
- `npm run build:desktop-shell`

## v4.2.0

- 更新时间：2026-05-25 06:43:35 +08:00（Asia/Shanghai）。

变更内容：
- 发布桌面端 4.2.0 更新包和版本清单。
- 本地化翻译通道文案，支持“不翻译”等通道跟随客户端语言切换。
- 优化启动资源、打包体积和发布包构建流程。
- 快捷回复平台选择改为使用现有支持平台选择器，媒体上传入口正常展示。

验证方式：
- `npm run verify:desktop-shell`
- `npm run build:desktop-shell`

## v4.1.6

- 更新时间：2026-05-25 03:03:04 +08:00（Asia/Shanghai）。

变更内容：
- 支持文本、图片和 OGG 语音快捷回复。
- 图片和语音支持上传、预览、备注、场景标签筛选和紧凑播放交互。
- 修复快捷话术保存语言类型时 JSON 请求体不合法的问题。
- 优化客户画像侧滑方案，避免悬浮侧滑遮挡聊天信息。

验证方式：
- `npm run verify:desktop-shell`
- `npm run test:desktop-main`

## v4.1.5

- 更新时间：2026-05-21 14:04:11 +08:00（Asia/Shanghai）。

变更内容：
- 优化更新窗口、工作区外框、首页分隔线和状态栏就绪图标。
- 稳定 Telegram 头部高度、话题列表标记和客户画像操作入口。
- 优化联系人列表标签标记性能和客户画像侧边栏表单。

验证方式：
- `npm run verify:desktop-shell`

## v4.1.2

- 更新时间：2026-05-18 02:51:33 +08:00（Asia/Shanghai）。

变更内容：
- 稳定会话译文展示和 Telegram 列表标签布局。
- 恢复单一客户画像工具入口。
- 处理翻译授权过期时的单次提示与恢复逻辑。

验证方式：
- `npm run verify:desktop-shell`
