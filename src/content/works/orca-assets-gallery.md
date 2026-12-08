---
title: Assets Gallery · Orca 侧栏素材库
category: Tools · Orca 插件 ｜ 工具
year: 2026
cover: /images/tools/assets-gallery-design.webp
ratio: 16:9
tools: [Orca 插件 API, Node.js, HTML / CSS / JS]
role: 设计 / 开发 / 发布
summary: 项目和 AI 出图，放在同一块侧栏。2026.12.07 发布 v1.0.0，MIT 开源。
order: 7
featured: true
---

我在 Orca 里来回出图、改海报、看文档，文件散在当前项目和各个 AI 的临时目录里。资源管理器得按路径翻，聊天记录里又放不下大图。我想要的就是工作区右边一块能扫一眼、能放大、能直接打开的素材栏。

## 为什么自己写

当时有些社区插件在 Windows 上要调 `sqlite3`，机器上没这个命令就报错，或者扫出来一片空。这个插件改走 Orca 自己的工作区接口，加上 Node 扫盘，不依赖那条命令。

## 有意的取舍

- **只做预览和打开**：不做相册管理、标签、云同步。
- **小图直接读，大图才缩**：大约 450KB 以下的位图直接出图；更大的图和视频生成缩略图，优先 `ffmpeg`，没有就退到系统自带能力，不把体积绑进插件。
- **不扫依赖**：跳过 `node_modules`、构建产物和系统目录，网格里不会冒出一堆依赖包的图标。
- **不联网**：扫描和缩略图缓存都在本机，没有遥测。

## 能做什么

- 三档范围：全部 / 当前项目 / AI 临时产出。
- 图片、PPT / 文档 / 表格 / PDF、视频、HTML 都能进网格；按类型筛、按文件名搜。
- 点开是灯箱，可以放大，方向键切换；在 Orca 中打开、系统打开、定位文件、复制路径。
- 界面中英文跟着 Orca 的语言走。

## 踩过的坑

大图如果每张都拉起一个子进程去缩，侧栏会卡。所以小图直出、大图进缓存，同时缩放的数量也有上限。

## 数据

- 版本 `1.0.0`，MIT 许可，2026.12.07 发布。
- 源码：[github.com/Tupo-Xiaoman/orca-assets-gallery](https://github.com/Tupo-Xiaoman/orca-assets-gallery)

封面是设计稿，卡片里的文件名是示例；实机截图在 [Tools](/work/tools/) 页。
