<p align="center">
  <a href="https://leecdiang.com/"><img src="../source/images/apple-touch-icon.png#gh-light-mode-only" alt="Beyond the Clock" width="84"></a>
</p>

<h1 align="center">Beyond the Clock</h1>

<p align="center">写数字电路、计算机体系结构和 AI 基础设施，也放一些旅行时拍的照片。</p>

<p align="center">
  <strong><a href="https://leecdiang.com/">读博客</a></strong> ·
  <a href="https://leecdiang.com/archives/">文章归档</a> ·
  <a href="https://leecdiang.com/photography/">摄影</a> ·
  <a href="https://leecdiang.com/about/">关于我</a> ·
  <a href="https://leecdiang.com/atom.xml">订阅</a>
</p>

## 选一篇读

- [从 RTL 到 GDSII](https://leecdiang.com/2026/10/18/rtl-to-gdsii-digital-ic-mcp-20261018/) · [EDA 可视化实验](https://leecdiang.com/eda-viz/)
- [RDMA 的四种操作](https://leecdiang.com/2026/11/25/rdma-four-operations/) · [从一个 token 到推理集群](https://leecdiang.com/2026/11/08/llm-inference-from-token-to-cluster/)
- [用多个 AI 会话做 FPGA 开发](https://leecdiang.com/2026/12/27/fpga-multi-agent-workflow/) · [给 Mac 触控板加上边缘手势](https://leecdiang.com/2026/08/30/edgecontrol-trackpad-edge-gestures/)
- [胶片模拟的处理流程](https://leecdiang.com/2026/11/01/film-emulation-pipelines/) · [摄影集](https://leecdiang.com/photography/)

## 博客源码

博客用 Hexo 和 NexT Gemini 构建。文章、模板和主题改动在这里维护，生成的静态页面放在 [leecdiang.github.io](https://github.com/leecdiang/leecdiang.github.io)。

| 想改的地方 | 文件 |
| --- | --- |
| 文章 | [正文目录](../source/_posts/) · [写作模板](../source/_posts/writing-template.md) · [新文章骨架](../scaffolds/post.md) |
| 图表 | [文章组件](../source/_visuals/README.md) · [交互脚本](../source/js/visual-diagrams.js) |
| 页面 | [主题布局](../themes/next/layout/) · [Studio 样式](../source/css/studio.css) · [摄影页](../source/photography/index.md) |
| 站点 | [Hexo 配置](../_config.yml) · [NexT 配置](../_config.next.yml) · [主题覆盖](../source/_data/_config.next.yml) |

<details>
<summary>在本机预览</summary>

在装有 Node.js 与 npm 的环境中，从仓库根目录运行。

```sh
npm ci
npm run build
npm run server
```

打开 `http://127.0.0.1:4000/`。部分文章大图和摄影素材单独保存，初次克隆时可能缺图。发布前先核对媒体文件，完整步骤见[维护指南](../README.md)。

[写作与排版](../docs/blog-authoring/README.md) · [图标与组件规范](../docs/blog-authoring/BLOG_AUTHORING_GUIDE_FOR_AI.md) · [加载与深色模式](../docs/theme-performance-2026-11-06.md) · [内容检查](../tools/check-content-output.py)

</details>
