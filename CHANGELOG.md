# Changelog

本文件记录对外可见的改动。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

## [1.0] — 2026-12-07

### 新增

- 窗口透明度：`window-opacity`，5–100%，默认 85%
- `inactive-only` 开关，默认只作用于失焦窗口
- `animation-speed` 过渡时长，0 为立即切换
- `fade-delay` 焦点变化后的延迟
- `bypass-fullscreen` 全屏窗口豁免
- `excluded-apps` 按类名或标题排除应用
- libadwaita 设置界面，含一键恢复默认
- 简体中文翻译，界面语言跟随系统

### 修复

- GNOME 49 起 `Clutter.Actor.ease()` 被移除导致的焦点切换报错，改用 `Clutter.PropertyTransition`
- 新创建的窗口要等下一次焦点变化才应用透明度

### 说明

- 基于 art-was-here/transparent-inactive-windows 的功能思路，`extension.js` 已重写，见 README 的许可一节
