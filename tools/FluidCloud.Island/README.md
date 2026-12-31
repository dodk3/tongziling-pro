# Fluid Cloud 正在播放 · ClassIsland 插件

把 Fluid Cloud Pro 当前播放的歌曲、歌词和播放控制放进 ClassIsland 主界面，并跟随上下课自动暂停与恢复。

## 安装

1. 下载 `FluidCloud.Island.cipx`（位于本目录 `cipx/` 或仓库 `download/`）。
2. 打开 ClassIsland 2 → 设置 → 插件 → 导入插件，选择 `FluidCloud.Island.cipx`，启用后重启依赖服务（如提示）。
3. 在 ClassIsland 主界面「组件列表」中添加 **Fluid Cloud 正在播放**，可选胶囊 / 标准 / 歌词舞台三种样式。

## 本机 Bridge

插件连接 `ws://127.0.0.1:17890/ws`。随插件附带 `fluid-bridge-windows-amd64.exe`，插件设置里的「自动启动随插件附带的本机 Bridge」默认开启；也可手动运行：

```
fluid-bridge-windows-amd64.exe --addr 127.0.0.1:17890
```

- 状态控制台：<http://127.0.0.1:17890/>
- 健康检查：<http://127.0.0.1:17890/health>
- Linux 使用随插件附带的 `fluid-bridge-linux-amd64`（插件也会自动启动），macOS 可自行用 Go 编译。

## 使用

1. 启动 ClassIsland 和 Bridge。
2. 在浏览器或安卓端打开 Fluid Cloud Pro 并开始播放，网页会自动连接本机 Bridge（静默重试，不阻塞播放）。
3. 顶栏组件会显示封面、歌名、歌手、歌词、进度、课表徽标与上一首 / 播放暂停 / 下一首；右键组件可改样式与显示项。
4. 上下课联动默认：上课自动暂停；课间延迟 1.2 秒恢复（只恢复上课前正在播放的歌曲）；拖堂显示标记；放学保持播放。可在 设置 → Fluid Cloud 修改。

## 说明

- 网页端通过 HTTPS 访问 `ws://127.0.0.1` 时，部分浏览器可能按混合内容策略拦截；Chrome / Edge 通常允许本机回环地址。若被拦截，可在 Bridge 控制台或 ClassIsland 端控制播放。
- 旧的 `/api/v4/classisland/report` 与 `/api/v4/classisland/now` 云端上报接口保持兼容，不强制迁移。


## ClassIsland Linux 实测说明（2.1.0.1）

- 插件可在 ClassIsland 2.1.0.1 Linux 自包含版正常加载并渲染顶栏组件，连接 `ws://127.0.0.1:17890` 同上。
- ClassIsland 2.1.0.1 已正式禁用主窗口「启用鼠标点击」，主窗口默认按鼠标穿透（X11 ShapeInput 为空）运行。
- 插件 1.0.2 起新增「允许鼠标点击顶栏组件按钮」实验开关（默认开启）：Linux 通过 XFixes 把主窗口输入区域限制为组件自身矩形，顶栏上一首 / 播放暂停 / 下一首可以直接用鼠标点击；Windows 通过 ClassIsland 平台服务取消整窗穿透（整条顶栏可点）。关闭开关即恢复 ClassIsland 默认穿透。
