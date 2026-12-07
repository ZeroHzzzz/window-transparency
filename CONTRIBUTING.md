# 开发

## 本地开发

```bash
make build     # 编译翻译和 schema，打包
make install   # 装进 ~/.local/share/gnome-shell/extensions/
make prefs     # 打开设置界面
make clean     # 清理生成物
```

改 `extension.js` 要重登才生效，改 `prefs.js` 关掉设置窗口再打开即可。

## 验证加载

```bash
gnome-extensions info window-transparency@zerohzzzz.github.io | grep State
```

期望输出 `State: ACTIVE`。有报错时：

```bash
gdbus call --session --dest org.gnome.Shell.Extensions \
  --object-path /org/gnome/Shell/Extensions \
  --method org.gnome.Shell.Extensions.GetExtensionErrors \
  window-transparency@zerohzzzz.github.io
```

## 翻译

界面走 gettext，domain 是 `window-transparency`，翻译文件在 `po/`。加一门语言：放 `po/<语言>.po`，把 `Makefile` 的 `LINGUAS` 加上，跑 `make build`。`.mo` 由 `tools/compile-mo.py` 生成，不依赖 `msgfmt`。

## 原理

Wayland 没有窗口透明度接口，只有合成器能做。扩展运行在 shell 进程内，改的是 mutter 给每个窗口创建的 `Meta.WindowActor` 的 `opacity`，所以对原生 Wayland 窗口和 XWayland 窗口同样有效。

过渡动画用 `Clutter.PropertyTransition`：GNOME 49 起 `Clutter.Actor.ease()` 已被移除。
