# Window Transparency

GNOME Shell 扩展。把窗口做成半透明，默认只作用于不活跃窗口。

## 要求

GNOME Shell 45–50，Wayland 或 X11 会话都可以。

## 安装

从 [Releases](https://github.com/ZeroHzzzz/window-transparency/releases) 下载 `window-transparency-1.0-gnome50.zip`：

```bash
gnome-extensions install --force window-transparency-1.0-gnome50.zip
gnome-extensions enable window-transparency@zerohzzzz.github.io
```

Wayland 会话要注销重登，扩展才会加载。

## 使用

```bash
gnome-extensions prefs window-transparency@zerohzzzz.github.io
```

改完即时生效，不用重登。

## 设置

| 项 | 键 | 默认 | 范围 | 作用 |
|---|---|---|---|---|
| Opacity | `window-opacity` | 85 | 5–100 | 窗口不透明度，100 为完全不透明 |
| Only inactive windows | `inactive-only` | 开 | 开/关 | 关掉则所有窗口都透明 |
| Fade speed | `animation-speed` | 250 | 0–1000 ms | 过渡时长，0 为立即切换 |
| Delay before applying | `fade-delay` | 0 | 0–2000 ms | 焦点变化后等多久生效 |
| Keep fullscreen windows opaque | `bypass-fullscreen` | 开 | 开/关 | 全屏窗口不参与透明 |
| Excluded apps | `excluded-apps` | 空 | 数组 | 永不透明的应用，填类名或标题子串，逗号分隔 |

值存在 dconf 的 `/org/gnome/shell/extensions/window-transparency/`，命令行改法与界面等价：

```bash
gsettings set org.gnome.shell.extensions.window-transparency window-opacity 80
```

## 已知限制

- 透明度是整窗混合，网页正文会跟着变淡。要背景透明而文字保持实色，用应用自己的设置，比如 GNOME Terminal 的透明背景。
- 没有模糊效果，mutter 从 51 起才支持背景模糊协议。
- 全屏识别依赖 `Meta.Window.is_fullscreen()`，自己伪造全屏的应用可能漏判。

## 许可

GPL-2.0-or-later，见 [LICENSE](LICENSE)。功能参考 [art-was-here/transparent-inactive-windows](https://github.com/art-was-here/transparent-inactive-windows)。

开发与翻译见 [CONTRIBUTING.md](CONTRIBUTING.md)。
