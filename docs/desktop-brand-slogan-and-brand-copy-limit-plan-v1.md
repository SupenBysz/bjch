# 品牌配置文案扩容与客户端登录口号字段方案 V1

状态：已锁定，待执行
创建日期：2026-05-05
锁定日期：2026-05-05

迭代计划：`docs/desktop-brand-slogan-and-brand-copy-limit-iteration-plan-v1.md`
长程执行：`docs/desktop-brand-slogan-and-brand-copy-limit-unattended-execution-v1.md`

## 需求背景

管理后台品牌配置中文案输入限制过短，导致较长品牌文案、登录描述或标题被前端截断。同时桌面客户端登录窗口 LOGO 下方大标题当前复用 `clientTitle`，语义上把“客户端品牌名称”和“登录页口号标题”混在一起。

本方案将品牌名、应用标题、登录口号和登录描述拆开：

1. `clientTitle` 表示客户端品牌名称。
2. `applicationTitle` 表示窗口标题、应用标题、系统展示标题。
3. `slogan` 表示登录页 LOGO 下方口号标题。
4. `loginDescription` 表示口号下方说明文案。

## 锁定目标

1. 品牌文案类字段统一支持最多 512 个字符。
2. 新增 `clientBrand.slogan?: LocalizedText` 可选本地化字段。
3. 桌面客户端登录页 LOGO 下方标题使用 `clientBrand.slogan`。
4. 旧数据没有 `slogan` 时兼容，登录页回退到 `clientBrand.title`。
5. 不改变应用名称、安装包名称、图标、主界面品牌标题逻辑。

## 字段定义

新增字段：

```json
{
  "clientBrand": {
    "slogan": {
      "zh-CN": "...",
      "en-US": "..."
    }
  }
}
```

字段语义：

1. `clientBrand.slogan`：客户端登录页 LOGO 下方口号标题。
2. 字段可选，不要求历史品牌配置补齐。
3. 类型与现有 `title/subtitle/loginDescription/applicationTitle` 一致，使用 `LocalizedText`。
4. 最大长度按每个 locale 文案值校验，不超过 512 个字符。

## 文案长度边界

统一扩容到 512 的字段：

1. `adminBrand.title`
2. `adminBrand.subtitle`
3. `clientBrand.title`
4. `clientBrand.subtitle`
5. `clientBrand.slogan`
6. `clientBrand.loginDescription`
7. `clientBrand.applicationTitle`

不扩容的字段：

1. `textLogo`：保持短文本限制，避免破坏 LOGO 视觉。
2. `horizontalLogoUrl` / `squareLogoUrl`：URL 字段不按品牌文案规则处理。
3. 主题颜色值：保持现有格式和长度约束。
4. `status`：保持状态枚举。
5. `remark`：保持现有备注规则，除非另有需求。

## 客户端展示规则

登录页 LOGO 下方标题：

```text
clientBrand.slogan -> clientBrand.title -> 默认标题
```

登录页描述：

```text
clientBrand.loginDescription -> clientBrand.subtitle -> 默认描述
```

窗口和应用标题：

```text
clientBrand.applicationTitle -> clientBrand.title -> 默认应用标题
```

视觉保护：

1. `slogan` 最多按 2 行展示。
2. 超长内容不得撑破登录布局。
3. 输入允许 512，但渲染必须自然换行或截断保护。

## 后台展示规则

平台品牌配置页和私有化品牌配置弹窗必须统一新增“客户端口号”。

推荐说明文案：

1. 客户端标题：客户端品牌名称。
2. 客户端口号：客户端登录页 LOGO 下方标题。
3. 应用程序标题：窗口标题、系统应用标题。
4. 登录窗口描述：口号下方说明文案。

输入规则：

1. 文案输入最大 512。
2. 显示字数计数。
3. `slogan` 可为空。
4. 保存时不得把 `slogan` 自动写回 `clientTitle` 或 `applicationTitle`。

## 服务端规则

1. 服务端 DTO、domain model、private-control 有效品牌链路必须透传 `clientBrand.slogan`。
2. 服务端必须对文案类字段执行 512 校验，避免绕过前端写入超长数据。
3. `slogan` 为空时不报错。
4. 默认品牌可不主动填充 `slogan`，让客户端 fallback 到 `clientTitle`。
5. 旧数据读取、保存、有效品牌合并不得丢弃现有字段。

## 范围约束

必须实现：

1. 平台品牌配置新增客户端口号。
2. 私有化机构/客户品牌配置新增客户端口号。
3. 品牌文案输入限制和服务端校验统一 512。
4. 品牌模型、接口、有效品牌、客户端解析链路支持 `clientBrand.slogan`。
5. 桌面客户端登录页使用 `slogan` 作为 LOGO 下方标题。
6. 旧数据无 `slogan` 时保持现状可用。

禁止实现：

1. 不改应用名称、安装包名称、进程名、图标规则。
2. 不改主界面品牌标题展示逻辑，除非统一品牌解析函数自然兼容。
3. 不把 `slogan` 当作 `clientTitle` 或 `applicationTitle` 保存。
4. 不删除或弱化 `loginDescription`。
5. 不引入真实域名、密钥、环境配置到代码或文档。
6. 不为了通过测试裁剪字段、跳过私有化链路或只做平台默认品牌。

## 兼容策略

1. 新字段可选，旧配置不需要迁移。
2. 老客户端读不到 `slogan` 不影响现有标题展示。
3. 新客户端读不到 `slogan` 时回退 `clientTitle`。
4. 服务端读取旧 JSON 时 `slogan` 缺失视为空。
5. 有效品牌链路如果上级无 `slogan`，不阻止下级品牌配置覆盖。

## 验收标准

1. 管理后台品牌文案字段可输入并保存 512 字，不被前端截断。
2. 接口直调超过 512 字返回明确校验错误。
3. 新增“客户端口号”保存后，桌面客户端登录页 LOGO 下方显示该口号。
4. 修改 `applicationTitle` 只影响窗口/应用标题，不影响登录页口号。
5. 修改 `clientTitle` 只影响客户端品牌名和无 slogan 时的 fallback。
6. 旧品牌配置无 `slogan` 时，登录页仍按原逻辑正常显示。
7. 私有化客户/机构有效品牌链路不丢 `slogan`。
