# Reading Room · 本地验收

2026-12-10，基线为 Rhythm & Resistance 源码 `56a566d` 与 Pages `5755913`。本次验收使用完整媒体工作区和 Hexo 静态 HTTP 服务。[字体与 UI 规范](../modern-classic.md)

## 文章页全页对照

同一行使用相同视口、主题与语言。旧版取自正式网站，新版取自本地完整构建。

| 画面 | 已发布版本 | 本轮 |
| --- | --- | --- |
| 1440 px，浅色中文 | [原目录](before-1440-light-zh.webp) | [Reading Room](archives-1440-light-zh.webp) |
| 390 px，深色英文 | [原目录](before-390-dark-en.webp) | [Reading Room](archives-390-dark-en.webp) |

## 全站截图

| 页面 | 桌面浅色中文 | 桌面深色英文 | 手机浅色中文 | 手机深色英文 |
| --- | --- | --- | --- | --- |
| 首页 | [1440 px](home-1440-light-zh.webp) | [1440 px](home-1440-dark-en.webp) | [390 px](home-390-light-zh.webp) | [390 px](home-390-dark-en.webp) |
| 文章目录 | [1440 px](archives-1440-light-zh.webp) | [1440 px](archives-1440-dark-en.webp) | [390 px](archives-390-light-zh.webp) | [390 px](archives-390-dark-en.webp) |
| 关于 | [1440 px](about-1440-light-zh.webp) | [1440 px](about-1440-dark-en.webp) | [390 px](about-390-light-zh.webp) | [390 px](about-390-dark-en.webp) |
| 摄影 | [1440 px](photography-1440-light-zh.webp) | [1440 px](photography-1440-dark-en.webp) | [390 px](photography-390-light-zh.webp) | [390 px](photography-390-dark-en.webp) |
| 友链 | [1440 px](friends-1440-light-zh.webp) | [1440 px](friends-1440-dark-en.webp) | [390 px](friends-390-light-zh.webp) | [390 px](friends-390-dark-en.webp) |
| RDMA 正文 | [1440 px](article-1440-light-zh.webp) | [1440 px](article-1440-dark-en.webp) | [390 px](article-390-light-zh.webp) | [390 px](article-390-dark-en.webp) |

其他目录视口包括 [320 px](archives-320-light-en.webp)、[768 px](archives-768-dark-zh.webp)、[1024 px](archives-1024-light-en.webp) 与 [1920 px](archives-1920-dark-en.webp)。另有 WebKit 的[桌面](archives-webkit-1440-light-zh.webp)和[手机](archives-webkit-390-dark-en.webp)全页截图。

## 浏览器与视觉修订

- Chrome 实际字形检查中，归档中文标题使用 PingFang SC，英文使用系统 UI 字体，日期使用 Menlo。About 签名和莫奈铭牌使用 Baskerville。1440 px 的页面标题为 42 px，精选为 26 px，普通书目为 17 px，日期为 12 px。
- 首轮渲染发现 320 px 英文分类占据了搜索图标的位置，友链相邻点击区域也有少量重叠。最终版的搜索与日期右缘都在 x=304 px，友链相邻点击区域间距为 11.53 px。
- 对准工具栏加载前后的画面调整了首绘。故意延迟筛选脚本时，320、390、768、1440 px 的工具栏均保持 44 px 高。Chrome 最终八组目录加载样本的 CLS 为 0–0.00130。该记录来自本机预览。
- Chrome 和 WebKit 核对了分类与关键词组合、全角检索、输入法组合事件、键盘、清空、无结果状态、年度页、历史恢复与长标题换行。关闭 JavaScript 后，在 320 与 1440 px 均可打开全部 25 篇文章。macOS Safari 原生窗口中实际搜索 RDMA 得到 6 篇；自动化矩阵另由 Chrome 与 Playwright WebKit 执行。
- 测试跨越研究图的播放、暂停与离屏状态、摄影查看器、友链选点及聚焦、原画模式、作品详情、Orrery、阅读宽度、正文目录与代码复制。Home 与 About 的双向滚轮交接和触屏轻拉、反向取消、双向提交进行了浏览器复验。
- Chrome for Testing 的桌面标签页设置为 175% 后，1280 px 窗口对应 731 CSS px，内容宽度也是 731 px。另在 390 px 视口测试 175% 视觉缩放。Retina 和触摸使用 2× 像素比及浏览器输入模拟。iPhone 真机、物理触控板手感和真实中文输入法候选窗仍需作者体验。

## 构建、内容与资源

完整构建使用与锁文件匹配的 272 项已安装依赖。通过 `check:editorial`（23 项）、`check:performance`（53 项）、`check:navigation`（21 项）以及 `check:content`、`check:loading`、`check:security`。另单独运行了 `check:photos`、`check:research`、`check:ambient`，这些套件与性能检查存在重叠。输出检查覆盖 172 个 HTML 页面以及 12 个页面中的 241 个静态数学表达式。

| 归档加载的 Studio 样式和脚本 | 已发布版本 | 本轮 |
| --- | ---: | ---: |
| 全站样式 | 133,170 B | 125,013 B |
| 归档样式 | 12,154 B | 4,144 B |
| 全站核心脚本 | 43,775 B | 38,869 B |
| 归档专用脚本 | 1,601 B（图解） | 2,901 B（检索与筛选） |
| 合计，未做传输压缩 | 190,700 B | 170,927 B |

目录首屏没有图解绘制或精选摄影请求。独立图解、照片副本与旧版资源继续可用。站点没有新增远程字体或前端依赖。

- 逐篇比较正式站与候选的 25 篇正文文本、书目原题、顺序及 URL。9 个相册的 125 幅作品逐项核对顺序、尺寸、图注、alt、src、srcset 和 sizes。125 幅均从本机原片清单生成。
- 本次完整预览保留正式站的 1,514 个公开文件路径（不含 GitHub 工作流）。其中 66 个 Studio 哈希文件与 652 个摄影衍生文件的字节均匹配 Pages。历史发布有 119 个媒体地址在当前源中不再生成，预览从本机留存的 Pages Git 对象按已发布 blob 校验后补回。今后做全量发布时仍需对照 Pages 树恢复这些旧地址。
- 提交 `89f925d` 单独记录上一轮发布实际采用的摄影模板、查看器和九个相册的数据。相机原片及清单保存在源码仓库外。完整构建需要作者本地媒体并设置 `STUDIO_PHOTO_ORIGINALS_MANIFEST`。
- `npm audit --omit=dev` 对沿用的锁文件报告 1 项严重、8 项中危依赖告警。严重项涉及 cross-spawn 在 Windows 启动子进程。项目静态安全回归已通过；依赖告警仍存在。
