# Homepage Design Unattended Task V1

## 任务目标

基于 `docs/homepage-design-adaptation-plan-v1.md`，定义一份可由单个无人值守编码代理一次连续执行到底的首页改造任务，要求从代码改造、资源接入、构建验证到工作机打包启动形成闭环，不在中途停下来等待人工决策。

## 任务边界

只做：

1. 首页桌面态布局和视觉重构。
2. 首页亮暗双主题对齐。
3. 首页相关资源接入。
4. 首页动态数据映射与截断兜底。
5. 本地和工作机构建、打包、启动、截图验证。

不做：

1. 平台页视觉重构。
2. 用户页、设置页、团队页视觉重构。
3. 联系人工作台、标签中心、自动化工作台的深度产品改造。
4. 认证、团队、平台实例、IPC、桥接契约改写。

## 无人值守执行原则

1. 不因为首页样式调整去扩大全站改版范围。
2. 优先复用现有数据装配，不新造首页假数据。
3. 桌面首页只在 `selectedSection === 'home'` 下启用新 scene。
4. 优先新增首页专属 class，不粗暴重写通用 `workspace-*` 壳子导致其他页面回归。
5. 保留当前业务跳转行为：
   - 平台入口点击
   - 工具入口点击
   - 快捷入口点击
   - 亮暗切换
   - 语言切换
   - 顶部窗口按钮

## 预置上下文

Figma 首页节点：

- 文件：`k7LHBvo1nf8omsWXTHfDhi`
- 首页：`10167:1267`

现有关键代码落点：

- 首页数据装配：`apps/desktop-renderer/src/App.tsx`
- 首页主渲染：`apps/desktop-renderer/src/App.tsx`
- 首页右侧栏渲染：`apps/desktop-renderer/src/App.tsx`
- 工作台壳子样式：`apps/desktop-renderer/src/styles.css`
- 旧首页样式：`apps/desktop-renderer/src/styles.css`

当前可复用数据：

1. `homeSocialPlatformCards`
2. `homeWorkbenchCards`
3. `homeQuickEntryItems`
4. `homeHeaderMetrics`
5. `ANNOUNCEMENTS`
6. `auth`
7. `summary`
8. `selectedTeam`
9. `entitlementSnapshot`
10. `diagnostics`

## 一次完成执行步骤

### Step 1：建立首页专属 scene 结构

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 为首页桌面态新增专属 scene 容器。
2. 明确拆成：
   - 顶部栏
   - 左导航
   - 中央主区
   - 右侧栏
   - 底部状态栏
3. 让首页不再直接表现为旧通用白底工作台。

完成标准：

- 首页第一屏已经具备 Figma 的三栏结构轮廓。

### Step 2：重构顶部与左侧导航

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`
- 如需资源：`apps/desktop-renderer/src/assets/`

动作：

1. 品牌区切到首页稿风格。
2. 顶部工具区切到首页稿层级。
3. 左侧导航改成黑底、分层、带 active 态和 badge 的结构。
4. 保留现有点击行为与 section 切换逻辑。

完成标准：

- 左导航和顶部工具区与首页主体风格一致。

### Step 3：重构欢迎卡

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 欢迎卡改为设计稿布局。
2. 标题使用 `wealthJourneyDay`。
3. 左侧保留主指标，映射 `entitlementPrimaryLabel / entitlementPrimaryValue`。
4. 右侧保留 logo/品牌视觉区。
5. 指标区映射：
   - 剩余字符数
   - 网络
   - 模式
   - 平台数

完成标准：

- 欢迎卡在视觉和信息层级上成为首页第一焦点。

### Step 4：重构平台工作区

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 将当前平台卡从“浅色卡片 + hover 动效”改成首页稿平台矩阵。
2. 每个入口保留：
   - 平台图标
   - 平台名称
   - 数量 badge
   - 点击进入工作区
   - 新增端口入口
3. 调整矩阵分隔、留白和暗底表现。

完成标准：

- 平台矩阵整体节奏、密度和对齐关系接近设计稿。

### Step 5：重构工具入口

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 4 个工具卡改成设计稿样式：
   - 联系人
   - 标签中心
   - 自动化
   - 设置
2. 保留现有 badge 和 lead 文案来源。
3. 保留点击后打开现有工作台逻辑。

完成标准：

- 工具卡在视觉上不再是旧通用卡片，而是首页稿的功能入口卡。

### Step 6：重构右侧栏

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 今日概览卡按设计稿重排字段。
2. 公告卡按设计稿重排。
3. 快捷入口卡改成 2x2 胶囊入口。
4. 处理长文本：
   - 账号
   - 团队
   - 公告
   - 快捷入口副标题

完成标准：

- 右侧栏 3 张卡的层级、空间和视觉语气与设计稿一致。

### Step 7：接入亮色首页主题

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`
- `apps/desktop-renderer/src/assets/`

动作：

1. 抽首页专属亮暗主题 token。
2. 亮色首页按设计稿做独立主题，不走简单反色。
3. 检查：
   - 欢迎卡
   - 平台矩阵
   - 工具卡
   - 右侧栏
   - 顶部/底部栏
   - 导航区

完成标准：

- 亮色首页是独立主题稿，不是暗色稿硬翻白。

### Step 8：处理动态状态与兜底

修改目标：

- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/styles.css`

动作：

1. 处理 `0` 平台场景。
2. 处理网络探测空值/超时/离线场景。
3. 处理版本、认证、注入状态长度差异。
4. 处理账号名、团队名超长。
5. 处理公告条目为空或过长。

完成标准：

- 首页在真实数据下不会出现布局炸裂、遮挡和溢出。

### Step 9：本地验证

必须执行：

1. `npm run build -w @kt4/desktop-renderer`
2. `npm run type-check -w @kt4/desktop-renderer`

如果首页改动影响应用整体壳子，再追加：

1. `npm run type-check:apps`
2. `npm run build:apps`

完成标准：

- 本地构建和类型检查通过。

### Step 10：同步工作机并打包启动

必须执行：

1. 将改动同步到工作机：
   - `ssh local-dev`
   - 路径：`/Volumes/AiWorkSpace/BJ/kt4-desktop-client`
2. 工作机执行：
   - `npm run package:mac:dir`
3. 打开最新 `.app`

完成标准：

- 最新首页改动已进入工作机运行包。

### Step 11：截图复核

必须执行：

1. 暗色首页截图
2. 亮色首页截图
3. 对照 Figma 复核以下块：
   - 顶部区
   - 左导航
   - 欢迎卡
   - 平台工作区
   - 工具入口
   - 右侧栏
   - 底部状态栏

完成标准：

- 没有明显的结构级偏差。
- 剩余差异只允许是业务动态内容和用户已明确要求保留的产品化偏离。

## 文件所有权

本任务只允许主要修改以下文件或目录：

1. `apps/desktop-renderer/src/App.tsx`
2. `apps/desktop-renderer/src/styles.css`
3. `apps/desktop-renderer/src/assets/`

除非首页结构确实阻塞，不允许主动扩改：

1. `apps/desktop-main/`
2. `apps/desktop-preload/`
3. `packages/*`

## 风险控制

1. 不允许为了首页对齐，把通用 `workspace-*` 样式整体推翻，导致平台页回归。
2. 不允许把首页改造成完全静态的假页面。
3. 不允许引入只为首页服务的大段重复 JSX，而不抽清晰的 scene 层级。
4. 不允许在亮色首页里直接套暗色结构再简单换色。
5. 不允许在未截图复核的情况下把任务标记为完成。

## 完成定义

当且仅当以下条件同时满足，任务才算完成：

1. 首页暗色主题已对齐新稿主结构。
2. 首页亮色主题已对齐新稿主结构。
3. 现有首页真实数据仍正常显示。
4. 首页点击跳转行为保持可用。
5. 本地构建与类型检查通过。
6. 工作机打包成功。
7. 工作机客户端已启动最新包。
8. 已完成截图复核并确认无结构级问题。
