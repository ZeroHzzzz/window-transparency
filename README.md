# Window Transparency

GNOME Shell 扩展。把窗口做成半透明，默认只作用于不活跃窗口。

## 要求

- GNOME Shell 45 到 50，Wayland 或 X11 会话都可以
- 不依赖其他扩展，也不需要 root

## 安装

从 [Releases](https://github.com/ZeroHzzzz/window-transparency/releases) 下载 `window-transparency-1.0-gnome50.zip`，然后：

```bash
gnome-extensions install --force window-transparency-1.0-gnome50.zip
gnome-extensions enable window-transparency@zerohzzzz.github.io
```

从源码安装用 `make install`，它会编译 schema 和翻译再拷进扩展目录。

Wayland 会话里，新装的扩展要注销重登才会加载。这是 GNOME 的加载机制：shell 只在启动时扫描扩展目录，运行中不认新装的扩展。

## 使用

```bash
gnome-extensions prefs window-transparency@zerohzzzz.github.io
```

也可以从「Extensions」应用里点这个扩展的齿轮。设置即时生效，不用重登。

三个滑块、两个开关、一个输入框：

| 控件 | 键 | 默认 | 范围 | 作用 |
|---|---|---|---|---|
| Opacity | `window-opacity` | 85 | 5–100 | 窗口不透明度的百分比，100 为完全不透明 |
| Only inactive windows | `inactive-only` | 开 | 开/关 | 开：只有失焦窗口变半透明；关：所有窗口都透明 |
| Fade speed | `animation-speed` | 250 | 0–1000 ms | 透明度变化的过渡时长，0 为立即切换 |
| Delay before applying | `fade-delay` | 0 | 0–2000 ms | 焦点变化后等多久再生效 |
| Keep fullscreen windows opaque | `bypass-fullscreen` | 开 | 开/关 | 全屏窗口不参与透明 |
| Excluded apps | `excluded-apps` | 空 | 字符串数组 | 永不透明的应用，填窗口类名或标题的子串，逗号分隔 |

设置值存在 dconf 的 `/org/gnome/shell/extensions/window-transparency/`。命令行改法与图形界面等价：

```bash
gsettings set org.gnome.shell.extensions.window-transparency window-opacity 80
```

## 工作原理

Wayland 协议里没有窗口透明度接口，客户端画什么，合成器就原样叠什么。能做这件事的只有合成器。GNOME Shell 的扩展跑在 shell 进程内，可以拿到 mutter 给每个窗口建的 `Meta.WindowActor`，改它的 `opacity` 就等于让合成结果按指定 alpha 叠加。这条路对原生 Wayland 窗口和 XWayland 窗口一样有效。

枚举窗口用 `global.get_window_actors()`，再按 `Meta.WindowType` 过滤掉 dock、桌面和通知，所以外壳元素不受影响。

过渡动画走 `Clutter.PropertyTransition` 加 `actor.add_transition()`。GNOME 49 起 `Clutter.Actor.ease()` 被移除，调用它会直接抛错。

## 已知限制

- 透明度是整窗混合，网页正文会跟着变淡。想要「背景透明、文字保持实色」，得用应用自己的设置，比如 GNOME Terminal 的透明背景。
- 没有模糊效果。mutter 从 51 起才支持 `ext-background-effect-v1`，当前只能调 alpha。
- 全屏判断基于 `Meta.Window.is_fullscreen()`，某些自己伪造全屏的应用可能识别不到。

## 开发

```bash
make build     # 编译翻译和 schema，打出发布包
make install   # 装进 ~/.local/share/gnome-shell/extensions/
make prefs     # 打开设置界面
make clean     # 清理生成物
```

改完代码要重登才生效；改 `prefs.js` 只要关掉设置窗口再打开。

验证扩展是否加载成功：

```bash
gnome-extensions info window-transparency@zerohzzzz.github.io | grep State   # 期望 ACTIVE
gdbus call --session --dest org.gnome.Shell.Extensions \
  --object-path /org/gnome/Shell/Extensions \
  --method org.gnome.Shell.Extensions.GetExtensionErrors \
  window-transparency@zerohzzzz.github.io                                    # 期望 ()
```

## 翻译

界面文案走 gettext，domain 是 `window-transparency`，翻译文件在 `locale/<语言>/LC_MESSAGES/`。加一门语言：放一个 `po/<语言>.po`，把 `Makefile` 里的 `LINGUAS` 加上，然后 `make build`。系统没装 `msgfmt` 也能编译，仓库里的 `tools/compile-mo.py` 会照着 GNU MO 格式生成 `.mo`。

界面语言跟随会话语言，不单独提供语言选项。

## 许可与署名

本仓库的代码以 GPL-2.0-or-later 发布，全文见 `LICENSE`，源文件带 SPDX 头。

功能上参考了 [art-was-here/transparent-inactive-windows](https://github.com/art-was-here/transparent-inactive-windows)。那个仓库没有附许可证文件，所以照着它的代码做二次发布在法律上没有明确授权。第一版确实是在它上面打的补丁，属于未获授权的衍生作品。

当前版本的 `extension.js` 是重写：窗口枚举改成遍历 actor 列表按类型过滤，取代原来「取窗口列表再查合成器私有对象」的两段式；调度、排除规则、全屏判断、延迟逻辑都重新组织过。`prefs.js`、`po/`、`tools/`、`Makefile` 从第一版起就是本仓库原创。剩下的相似之处只有功能本身，也就是让不活跃窗口变淡，这类方法不受版权保护。

如果上游之后补上许可证，会按其条款调整署名。上游作者如果看到这里，欢迎直接联系。

变更记录见 [CHANGELOG.md](CHANGELOG.md)。
