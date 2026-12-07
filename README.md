# Window Transparency

给窗口加透明度：不透明度、淡入速度、延迟、是否只作用于不活跃窗口、全屏豁免、按应用例外，全部在图形界面里调。

GNOME 45–50。基于 [art-was-here/transparent-inactive-windows](https://github.com/art-was-here/transparent-inactive-windows) 的代码，修掉了它在 GNOME 49+ 上的崩溃，并把范围从「只淡不活跃窗口」扩成通用的窗口透明控制。

## 功能

- 窗口不透明度可调（5–100%），默认 85%
- 开关 `Only inactive windows`：开 = 只淡背景窗口，关 = 所有窗口一起透明
- 淡入速度可调（0–1000 ms），0 就是瞬间切换
- 焦点变化后延迟 N 毫秒再应用，避免快速切窗口时闪烁
- 全屏窗口自动跳过（看视频、演示不被削弱）
- 排除列表：按窗口类名/标题子串排除，逗号分隔
- 新窗口创建时立即应用，不用等下一次切焦点
- 一键恢复默认

## 设置项

| 键 | 默认 | 范围 | 作用 |
|---|---|---|---|
| `window-opacity` | 85 | 5–100 | 窗口不透明度百分比，100 = 完全不透明 |
| `inactive-only` | true | 开/关 | 开 = 只淡不活跃窗口，关 = 全部窗口都透明 |
| `animation-speed` | 250 | 0–1000 ms | 淡入淡出速度，0 = 立即切换 |
| `fade-delay` | 0 | 0–2000 ms | 焦点变化后等多久再应用 |
| `bypass-fullscreen` | true | 开/关 | 全屏窗口保持不透明 |
| `excluded-apps` | `[]` | 字符串数组 | 永不透明的应用（类名或标题子串） |

图形界面：`gnome-extensions prefs window-transparency@zerohzzzz.github.io`

## 安装

```bash
gnome-extensions install --force window-transparency-1.0-gnome50.zip
gnome-extensions enable window-transparency@zerohzzzz.github.io
```

Wayland 会话下新装的扩展要注销重登才会被 shell 加载，这是 GNOME 的机制，不是插件的问题。

本地开发：`make build` 出包，`make install` 装到扩展目录，`make prefs` 打开设置界面。

## 实现说明

mutter 给每个顶层窗口包一层 `Meta.WindowActor`，插件改这一层的 `opacity`，所以对原生 Wayland 窗口和 XWayland 窗口同样有效。Wayland 协议本身没有窗口透明度接口，只有合成器能做，GTK 文档里也写明了这点。

GNOME 49 起 `Clutter.Actor.ease()` 被移除（mutter 18 里连符号都没有），本插件用 `Clutter.PropertyTransition` + `add_transition()` 做过渡，失败时退回 `set_opacity()`。

## 已知限制

- 只作用于 `NORMAL_ALL` 窗口：dock、顶栏、通知、菜单不受影响
- 没有模糊。mutter 要到 51 才支持 `ext-background-effect-v1`，现在只能调 alpha
- 透明度是整窗混合，网页正文会跟着变淡；想要「背景透明、文字清晰」得用应用自带的设置（如 GNOME Terminal）

## 发布注意

1. `metadata.json` 里的 `uuid` 目前是 `window-transparency@zerohzzzz.github.io`，换成你自己的域名/用户名，发布后不能改
2. 上传到 extensions.gnome.org 的 zip 根目录必须直接是 `metadata.json`、`extension.js`、`prefs.js`、`schemas/`、`LICENSE`
3. 上游仓库没有 LICENSE 文件。本包按 GNOME 生态惯例放入了 GPL-2 全文并在源码头标注 `GPL-2.0-or-later`。更稳妥的做法是把修复先提 PR 给上游，或者在 README 里明确署名来源（已做）

## 署名

原始实现 © art.was.here — https://github.com/art-was-here/transparent-inactive-windows
本版本由 zerohzzzz 修改：Clutter 18 过渡 API 迁移，新增延迟/全屏豁免/排除列表/新窗口即时应用，范围从「不活跃窗口」扩展到「任意窗口透明」，重写图形化设置。

## English

Window transparency for GNOME 45–50: adjustable opacity and fade speed, an option to keep the focused window opaque, fullscreen bypass, per-app exclusions and a libadwaita preferences window. Fixes the removal of `Clutter.Actor.ease()` in mutter 18. Based on art-was-here/transparent-inactive-windows, GPL-2.0-or-later.
