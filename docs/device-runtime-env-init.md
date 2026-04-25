# 设备域前置配置初始化

## 目的

设备域采用独立入口，但客户端不能重复登录，也不能在仓库里提交真实公网域名。

因此客户端侧的设备域相关配置统一遵循下面的规则：

- 仓库内只保留占位符说明
- 真正环境值只写入 `.env.local` 或用户目录下的本地 env 文件
- 调试、测试、发布三类环境都按同一套初始化方式处理

## 配置文件位置

桌面端当前会按如下顺序读取本地 env 文件：

1. `KT4_DESKTOP_ENV_FILE` 指定路径
2. `~/.kt4-desktop/.env.local`
3. 工作目录或应用目录中的 `.env.local`
4. 兜底 `.env`

因此建议统一使用：

- 本机联调：仓库根目录 `.env.local`
- 测试机/发布机：`~/.kt4-desktop/.env.local`

这两个文件都不应提交到 Git。

如需快速初始化，可先复制仓库根目录的 `.env.local.example` 为 `.env.local`，再填入本地实际值。

## 调试环境初始化

调试环境建议使用内部地址或本地转发地址，不要提交真实域名。

示例：

```env
KT4_DEVICE_RUNTIME_BASE_URL=https://<device-runtime-debug-base-url>
KT4_DEVICE_RUNTIME_WS_BASE_URL=wss://<device-runtime-debug-base-url>
```

如果调试环境需要临时走内部地址：

```env
KT4_DEVICE_RUNTIME_BASE_URL=http://<device-runtime-internal-host>:18088
KT4_DEVICE_RUNTIME_WS_BASE_URL=ws://<device-runtime-internal-host>:18088
```

## 测试环境初始化

测试环境同样只在 `.env.local` 中写入实际值，仓库内只保留占位符：

```env
KT4_DEVICE_RUNTIME_BASE_URL=https://<device-runtime-test-base-url>
KT4_DEVICE_RUNTIME_WS_BASE_URL=wss://<device-runtime-test-base-url>
```

## 发布环境初始化

发布环境禁止在仓库中硬编码真实设备域名，应由安装后的本地配置或部署脚本写入：

```env
KT4_DEVICE_RUNTIME_BASE_URL=https://<device-runtime-release-base-url>
KT4_DEVICE_RUNTIME_WS_BASE_URL=wss://<device-runtime-release-base-url>
```

如果发布流程使用打包前注入，也应确保真实值只进入构建机本地 `.env.local`，不进入 Git。

## 文档和代码约束

- 代码注释、README、开发文档中禁止写真实设备公网域名。
- 只允许写：
  - `https://<device-runtime-public-base-url>`
  - `wss://<device-runtime-public-base-url>`
  - 内部地址占位符
- 如果需要示例，必须使用占位符，不能写真实调试、测试或发布域名。

## 备注

本文件只定义设备域配置初始化规则，不等于当前所有变量都已完成客户端接入。
在客户端正式接入 `kt4-device-service` 前，仍应以实际代码支持的变量为准；但无论何时，真实域名都只能留在本地 `.env.local`。
