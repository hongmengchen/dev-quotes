# 开发金句 · Dev Quotes

Harness Desk 2 的金句卡片工具。收录简短的开发见解、工程取舍和需求沟通经验，支持按正文、主题和实践提示搜索，也可以收藏并逐句回看。

## 在 HD 中安装

在 Windows x64 的 Harness Desk 2.0.13 或更新版本打开「插件中心 → 发现」，搜索 `开发金句` 或 `dev-quotes`，点击安装。安装后，从侧栏打开「开发金句」。逐句回看支持键盘方向键切换和 Esc 返回。

首次打开会看到三条示例。每条金句可以添加主题和实践提示。新增、编辑和收藏保存在本机 HD 的 WebView 配置中，清理应用的网页存储会清除这些内容。插件无后台进程、网络请求和宿主权限。

## 开发与发布

- 检查数据逻辑：`node --test`。
- 使用 Harness Core 的 **Desktop v2 release build** 工作流构建 `dev-quotes`，发布 `desktop-v<version>`，上传插件 ZIP 和摘要 JSON。
- 核对公开资产的 SHA-256 后，更新 HD 的 `plugins/v2/stable.json`。版本号以 `v2/plugin.json` 为准。
