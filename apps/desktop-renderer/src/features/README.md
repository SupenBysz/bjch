# Desktop Renderer Features

本目录用于承载桌面客户端按业务域拆分后的 Renderer feature。

首期治理原则：

- `App.tsx` 只保留应用编排和少量兼容状态。
- 新功能不得继续向 `App.tsx` 追加大段业务逻辑。
- feature 内部可以再拆分 `components`、`hooks`、`services`、`styles`。
- 迁移旧功能时必须保持现有用户流程和 IPC 契约不变。
