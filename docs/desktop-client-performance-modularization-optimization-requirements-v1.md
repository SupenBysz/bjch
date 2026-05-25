# 桌面客户端性能与模块化治理需求文档 v1

## 1. 背景

客户反馈桌面客户端相比同类程序更吃内存，长期使用后存在内存占用偏高、启动包袱较重、功能模块耦合过深的问题。当前客户端在开发态运行时可观察到 Electron 主进程、Renderer、GPU、Network Service 等进程占用较高；同时源码层面存在多个超大文件，影响后续性能优化、缺陷定位和迭代效率。

本次迭代不以单纯“拆文件”为目标，而是以降低首屏加载成本、控制长期运行内存增长、减少隐藏工作区资源占用、提升代码边界清晰度为目标。

## 2. 当前已知现状

### 2.1 Renderer 侧

- `apps/desktop-renderer/src/App.tsx` 约 25190 行。
- `apps/desktop-renderer/src/styles.css` 约 16905 行。
- `main.tsx` 静态引入主应用和多个独立窗口应用，包括公告、语言选择、网络日志、端口配置、代理设置、注册、重复粉、客服、启动页、更新窗口等。
- `App.tsx` 内聚合了登录页、工作台、平台端口、客户画像、标签中心、快捷话术、团队、公告、客服、网络日志、重复粉、配额状态、品牌主题等逻辑。
- 登录页、首页、平台图标等图片资源存在首屏静态 import，可能导致不必要的资源解码和常驻引用。

### 2.2 Main 侧

- `apps/desktop-main/src/index.ts` 约 20606 行。
- `apps/desktop-main/src/local-plugin-artifacts.ts` 约 35819 行。
- `workspace BrowserView` 默认保活上限为 8。
- BrowserView 创建时配置 `backgroundThrottling: false`，隐藏视图仍可能保持较高活跃度。
- 平台运行时注入脚本存在 `MutationObserver`、`setInterval`、`requestAnimationFrame` 等长期活动逻辑。

### 2.3 初步性能判断

- 仅拆分源码文件不会自动降低运行时内存。
- 真正可产生性能收益的动作包括：动态 import、功能懒加载、图片按场景加载、BrowserView 池治理、插件 artifact 按平台按需加载、注入脚本清理机制。
- BrowserView 池与本地插件 artifact 是内存治理优先级最高的两个方向。

## 3. 目标

### 3.1 业务目标

- 降低客户端首屏启动和登录后的初始资源成本。
- 降低多平台、多账号、多工作区切换后的内存峰值和长期占用。
- 降低隐藏工作区对 CPU、内存和网络资源的持续消耗。
- 提升客户端代码结构清晰度，便于后续功能迭代和问题排查。
- 建立可持续的性能诊断能力，避免优化效果不可度量。

### 3.2 技术目标

- 将超大文件按领域边界拆分，形成稳定目录规范。
- 将非首屏窗口和非首屏功能改为按需加载。
- 将平台 BrowserView 保活策略调整为可配置、可诊断、可回滚。
- 将本地插件 artifact 从主进程常驻大文件逐步治理为按平台加载的运行时资源。
- 为注入脚本建立重复注入防护和清理规范。
- 建立构建、运行、内存诊断的验收基线。

## 4. 非目标

- 本迭代不重写客户端整体架构。
- 本迭代不改变用户可见功能流程和主要交互。
- 本迭代不改变现有计费、配额、登录、发送消息等核心业务规则。
- 本迭代不以 UI 改版为目标。
- 本迭代不承诺通过单次拆分彻底解决所有内存问题，需要分阶段治理。

## 5. 范围

### 5.1 包含范围

- Renderer 入口、主应用、独立窗口路由、样式、资源引用治理。
- Main 进程入口、窗口管理、IPC 注册、Workspace BrowserView 管理拆分。
- 本地插件 artifact 管理方式治理。
- WhatsApp、Telegram、快捷工具栏等运行时注入脚本的生命周期治理。
- 性能诊断指标、日志和验收脚本。

### 5.2 不包含范围

- 后台管理端性能优化。
- 服务端接口性能优化。
- Electron 大版本升级。
- 大规模 UI 重设计。
- 第三方平台 Web 本身的内存优化。

### 5.3 实施原则

- 遵循非必要不重写原则，优先迁移、拆分、延迟加载和生命周期治理，不重新实现已稳定的业务逻辑。
- 不重复实现现有能力，已有 IPC、runtime、bridge、client、formatter、storage 能力应复用原实现。
- 不改变 IPC channel、preload 暴露协议、持久化 key、插件 manifest 语义和已发布接口契约。
- 拆分必须按领域边界进行，不允许只按行数机械切割。
- 每个阶段应保持可独立构建、可独立回滚。
- 结构治理与性能治理要分开验收：文件拆分不视为性能收益，只有按需加载、回收、节流、外置 artifact 等运行时变化才计入性能收益。

## 6. 需求明细

### 6.1 Renderer 目录模块化

#### 6.1.1 应用入口治理

- 新增 `app/` 目录承载应用装配逻辑。
- 将 `main.tsx` 中基于 URL `modal` 参数选择窗口应用的逻辑迁移到 `app/modalRouter.tsx`。
- 独立窗口应用应支持动态 import。
- 主窗口应用应保持默认入口稳定。

建议目录：

```text
apps/desktop-renderer/src/app/
  App.tsx
  DesktopApp.tsx
  modalRouter.tsx
  providers.tsx
```

#### 6.1.2 主应用功能拆分

- `App.tsx` 应逐步收敛为应用编排层，不再承载大量领域函数和 UI 块。
- 登录页、工作台框架、平台端口、配额状态、客户画像、快捷话术、团队、客服、公告、诊断等按 feature 拆分。
- 第一阶段允许顶层状态仍由主应用持有，通过 props 下发，降低行为回归风险。
- 第二阶段再将稳定 feature 的状态下沉到 hooks。

建议目录：

```text
apps/desktop-renderer/src/features/
  auth-login/
  workspace-shell/
  platform/
  quota/
  contact-profile/
  quick-phrase/
  team/
  support/
  announcements/
  duplicate-fan/
  diagnostics/
```

#### 6.1.3 样式拆分

- 将 `styles.css` 按功能拆分。
- 第一阶段保持全局 className 和 import 顺序，不改变视觉效果。
- 第二阶段再评估按 feature 懒加载 CSS 或 CSS Modules。

建议目录：

```text
apps/desktop-renderer/src/styles/
  base.css
  tokens.css
  login.css
  workspace-shell.css
  platform.css
  quota.css
  contact-profile.css
  quick-phrase.css
  team.css
  support.css
  diagnostics.css
```

#### 6.1.4 资源按需加载

- 登录页资源归属 `auth-login/loginAssets.ts`。
- 平台图标归属 `platform/platformAssets.ts`。
- 首页资源归属 `workspace-shell/homeAssets.ts` 或对应 feature。
- 非当前场景资源不得在主应用入口无条件 import。

### 6.2 独立窗口懒加载

- 公告详情、公告列表、语言选择、网络日志、端口配置、代理设置、注册、重复粉、客服反馈、启动页、更新窗口等应通过 modal router 动态加载。
- 动态加载期间必须有轻量 loading 或空白保护，不得出现白屏无反馈。
- 动态 import 失败时必须显示明确错误，并写入诊断日志。
- 打包后必须验证 Windows、macOS 资源路径可用。

### 6.3 BrowserView 池治理

#### 6.3.1 保活策略

- `WORKSPACE_BROWSER_KEEPALIVE_LIMIT` 保持环境变量可配置。
- 默认保活上限应从 8 下调到更保守值，首期锁定为 3。
- 回收策略必须排除当前活跃 BrowserView。
- 有发送中、登录中、上传中、正在执行关键任务的 BrowserView 不得被回收。
- 被回收的 BrowserView 再次打开时应能自动恢复到对应平台入口或最近可恢复状态。

#### 6.3.2 隐藏视图节流

- 评估将非活跃 BrowserView 的 `backgroundThrottling` 恢复为默认或按需开启。
- 对需要后台探测的平台能力进行白名单控制。
- 节流策略必须可通过配置回滚。

#### 6.3.3 诊断能力

- 记录 BrowserView 池大小、活跃实例、隐藏实例、最后激活时间、销毁原因。
- 记录每次创建、复用、回收、异常重建的生命周期事件。
- 诊断信息应能帮助判断内存增长是否来自 BrowserView 保活。

### 6.4 Main 进程模块化

#### 6.4.1 主入口拆分

- `index.ts` 应拆分为启动、窗口、IPC、工作区浏览器、服务客户端等模块。
- 拆分过程中不得改变 IPC channel 名称和 preload 暴露协议。
- 主窗口和独立窗口创建逻辑归入 `windows/`。
- IPC 注册归入 `ipc/`。
- BrowserView 管理归入 `workspace-browser/`。

建议目录：

```text
apps/desktop-main/src/
  bootstrap/
  windows/
  ipc/
  workspace-browser/
  services/
```

#### 6.4.2 Workspace Browser 模块

应至少拆分：

```text
workspace-browser/
  browser-view-manager.ts
  browser-view-pool.ts
  browser-binding.ts
  navigation-policy.ts
  session-proxy.ts
  lifecycle-log.ts
  recovery.ts
  runtime-injection-manager.ts
  zoom.ts
  whatsapp-direct-chat.ts
  telegram-probe.ts
```

### 6.5 本地插件 artifact 治理

- `local-plugin-artifacts.ts` 不应长期作为 3 万行以上的主进程常驻大文件持续膨胀。
- 第一阶段按平台拆分 artifact 定义。
- 第二阶段评估将大段 runtime 字符串外置为构建产物。
- 第三阶段实现按平台、按实际工作区需要加载 artifact。
- artifact 加载失败必须可诊断、可降级，不得导致主窗口崩溃。
- artifact 版本和缓存策略必须清晰，避免旧版本注入。

建议目录：

```text
apps/desktop-main/src/local-plugin-artifacts/
  index.ts
  manifest.ts
  artifacts/
    common.ts
    whatsapp.ts
    telegram.ts
    quick-toolbar.ts
```

### 6.6 注入脚本生命周期治理

- WhatsApp、Telegram、快捷工具栏注入脚本应建立统一 lifecycle 规范。
- 必须防止重复注入导致多个 Observer、Timer 同时运行。
- `MutationObserver`、`setInterval`、`requestAnimationFrame` 必须有清理路径。
- 需要保留必要后台探测，但频率应可解释、可配置或可节流。
- 注入脚本清理不得影响快捷话术、客户画像、未读数、身份识别等功能。

建议目录：

```text
apps/desktop-main/src/runtime-injections/
  shared/
  whatsapp/
  telegram/
  social-quick-toolbar/
```

### 6.7 性能诊断与度量

- 增加客户端性能诊断输出，至少包含：
  - 主进程内存。
  - Renderer JS heap。
  - Electron app metrics。
  - BrowserView 池数量。
  - 当前活跃平台和隐藏平台数量。
  - 最近 BrowserView 回收事件。
  - artifact 加载状态。
- 诊断信息可先通过日志输出，后续再接入可视化面板。
- 每次性能优化必须记录优化前后对比。

### 6.8 首期默认策略

为避免需求决策悬空，首期采用以下默认策略；后续如实测不符合预期，可通过配置回滚或二次调整。

- BrowserView 默认保活上限：首期采用 3。
- BrowserView 非活跃 TTL：首期采用 15 分钟。
- 隐藏视图节流：首期先增加诊断，不立即全量改变 `backgroundThrottling`；完成关键任务识别后灰度开启。
- 性能诊断入口：首期以日志和开发诊断输出为主，不新增用户可见入口。
- artifact 治理：首期先拆为 TS 模块，外置文件化作为后续阶段推进。
- 性能对比口径：同时采集开发态和正式包，但正式验收以正式包为准。
- 对比场景：至少覆盖冷启动、登录后空闲、打开 1 个平台、连续切换 3 个平台、切后台 15 分钟后恢复。

## 7. 分阶段交付

### P0：需求锁定与基线建立

- 固化本需求文档。
- 建立当前版本开发态与正式包内存基线。
- 增加最小诊断日志，不改变运行策略。

验收：

- 文档通过评审。
- 能输出基础内存和 BrowserView 池诊断信息。

### P1：低风险模块化与独立窗口懒加载

- 拆分 `main.tsx` modal router。
- 独立窗口应用改为动态 import。
- 拆分 Renderer 纯函数、文案、资源映射。
- 拆分 `styles.css`，保持样式行为不变。

验收：

- 主窗口、所有独立窗口可正常打开。
- `npm run typecheck` 通过。
- `npm run build` 通过。
- UI 无明显样式回归。

### P2：主应用 feature 拆分

- 拆分登录页、工作台框架、平台端口、配额状态、团队、诊断等低风险 feature。
- 快捷话术、客户画像、标签中心按边界拆分但保持行为一致。
- 逐步引入 feature 懒加载。

验收：

- `App.tsx` 行数显著下降，目标小于 5000 行。
- 首屏不再加载非必要窗口模块。
- 登录、端口切换、快捷话术、客户画像、团队功能通过手工回归。

### P3：BrowserView 池与隐藏视图治理

- 调低默认保活上限。
- 增加非活跃 BrowserView TTL 回收。
- 增加关键任务保护条件。
- 评估并调整隐藏视图节流策略。

验收：

- 多平台切换后隐藏 BrowserView 数量符合策略。
- 当前活跃平台不被误回收。
- 回收后重新进入平台可恢复。
- 内存峰值和长期占用较基线下降。

### P4：artifact 按需加载与注入脚本治理

- 拆分 `local-plugin-artifacts.ts`。
- 平台 artifact 按需加载。
- 注入脚本增加统一 cleanup 和防重复注入。
- 降低不必要轮询频率。

验收：

- 未打开对应平台时不加载对应平台 artifact。
- WhatsApp、Telegram runtime 注入正常。
- 快捷话术、客户画像、未读数、身份识别正常。
- 长时间运行无明显 Observer/Timer 叠加。

### P5：收口与生产验证

- 生成正式包进行 macOS、Windows 验证。
- 对比优化前后内存、启动耗时、首屏加载、平台切换体验。
- 更新开发规范和性能治理说明。

验收：

- 正式包可安装、可启动、可登录、可使用核心功能。
- 性能指标达到约定改善目标。
- 代码结构符合新目录规范。

## 8. 验收指标

### 8.1 结构指标

- `App.tsx` 小于 5000 行。
- `styles.css` 拆分为多个 feature 样式文件。
- `index.ts` 中 BrowserView 相关逻辑迁出。
- `local-plugin-artifacts.ts` 不再作为单一超大 artifact 文件继续膨胀。

### 8.2 性能指标

具体指标以 P0 基线为准，正式验收以正式包为准。首期目标：

- 主窗口初始加载不再包含独立窗口模块代码。
- 非首屏窗口不参与主窗口初始加载，构建产物中应出现可识别的懒加载 chunk。
- 默认配置下 BrowserView 池上限为 3，隐藏 BrowserView 数量不超过策略允许范围。
- 多平台切换场景下，非活跃且超过 TTL 的 BrowserView 能被回收。
- 未打开对应平台时，不应加载该平台专属 artifact。
- 长时间使用后内存增长趋势低于 P0 基线；若受第三方平台 Web 自身影响无法下降，必须能通过诊断解释内存来源。
- 打开 1 个平台和打开多个平台的内存差异可解释、可诊断。
- P3 和 P4 完成后，多平台场景的正式包常驻内存目标较 P0 基线下降；若未达到下降，应输出阻塞原因和下一轮治理项。

### 8.3 功能回归

必须覆盖：

- 登录、退出、会话过期提示。
- 平台端口新增、编辑、释放、切换。
- WhatsApp 直聊入口。
- 快捷话术文本、图片、语音发送。
- 客户画像和标签展示。
- 团队工作区。
- 代理设置窗口。
- 网络日志窗口。
- 重复粉检测窗口。
- 客服反馈窗口。
- 公告窗口。
- 版本更新窗口。

### 8.4 基线采集场景

P0 必须采集以下场景，后续阶段按同样口径复测：

- 冷启动到登录页，静置 2 分钟。
- 登录成功进入首页，未打开平台，静置 2 分钟。
- 打开 1 个 WhatsApp 或 Telegram 平台，静置 5 分钟。
- 连续打开或切换 3 个平台实例，静置 5 分钟。
- 连续切换平台 10 次，静置 5 分钟。
- 切后台 15 分钟后恢复前台。
- 快捷话术文本、图片、语音各执行一次后静置 5 分钟。

采集维度：

- OS 进程 RSS。
- Electron app metrics。
- Renderer JS heap。
- BrowserView 池数量和状态。
- artifact 加载列表。
- 注入脚本 timer、observer 诊断计数。

## 9. 风险与控制

### 9.1 行为回归风险

控制：

- 第一阶段只迁移，不改逻辑。
- 每个 feature 单独拆分、单独验证。
- 保持 IPC 协议不变。

### 9.2 懒加载时序风险

控制：

- 加 loading 和错误兜底。
- 首次点击失败必须可重试。
- 对关键窗口保留回滚开关。

### 9.3 BrowserView 回收风险

控制：

- 先诊断后改策略。
- 当前活跃视图和关键任务视图不得回收。
- 保活上限、TTL、节流策略均可配置回滚。

### 9.4 artifact 加载风险

控制：

- 保留旧加载路径作为短期 fallback。
- artifact 版本和路径写入诊断日志。
- 注入失败不应导致主窗口崩溃。

### 9.5 CSS 拆分风险

控制：

- 保持 import 顺序。
- 不改 className。
- 拆分后做截图或人工视觉回归。

### 9.6 回滚风险控制

控制：

- BrowserView 保活上限、TTL、隐藏视图节流必须可通过配置回滚。
- 独立窗口懒加载失败时应显示错误并允许重试。
- artifact 按需加载失败时不得影响主窗口启动。
- 每个阶段独立提交，出现回归时可以按阶段回退。
- 发布前保留最近一个稳定正式包作为回退版本。

## 10. 测试要求

- TypeScript 类型检查。
- Renderer 构建。
- Main 构建。
- Electron 开发态启动验证。
- macOS 正式包验证。
- Windows MSI 验证。
- 手工核心链路回归。
- 内存采样对比。
- 懒加载 chunk 验证。
- BrowserView 回收和恢复验证。
- artifact 加载失败兜底验证。
- 注入脚本重复注入防护验证。

建议命令以仓库实际脚本为准：

```bash
npm run typecheck
npm run build
```

## 11. 发布要求

- 每个阶段独立提交。
- 高风险策略必须带配置开关。
- 正式发布前必须保留优化前后对比记录。
- Windows MSI 必须使用 Windows 构建机打包并验证安装。
- 不得只用开发态内存结果判断正式包表现。
- 不得将性能优化只部署到开发态，必须验证正式安装包。
- 版本说明中需要明确本次优化属于性能和结构治理，不宣称彻底解决所有第三方 Web 内存问题。

## 12. 锁定决策

- 首期 BrowserView 默认保活上限锁定为 3。
- 首期隐藏视图 TTL 锁定为 15 分钟。
- 首期性能诊断锁定为日志和开发诊断输出，不新增普通用户可见入口。
- 首期 artifact 治理锁定为 TS 模块拆分，外置文件化进入后续阶段。
- 首期性能验收锁定为正式包口径，同时保留开发态数据用于定位。
- 若 P0 基线显示目标机器差异较大，则按低配机器优先原则调整策略，不阻塞本需求锁定。

## 13. 结论

本迭代应作为客户端性能治理的基础工程推进。结构化拆分是必要前置，但不能作为性能优化的全部。真正性能收益来自按需加载、BrowserView 池治理、artifact 按需加载和注入脚本生命周期治理。首期关键决策已收敛，可以进入锁定和实施阶段。建议按 P0 到 P5 分阶段实施，先低风险建立结构和基线，再逐步处理高收益但高风险的运行时资源治理。
