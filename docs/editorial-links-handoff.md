# 文章目录与 Monet 友链页

## 分支与发布状态

本轮源码分支为 `codex/editorial-links-20261209`，基于已发布版本的源码 `664f126e81f3217569e7d3c58e768a18769485ee`，对应 `codex/site-performance-20261209`。创建时 PR #14 仍为开放 Draft，所以本轮 PR 以该分支为 base，避免把上一轮性能改动重新计入审阅差异。

开工时线上 Pages 提交为 `c659409c046cabd061771b5eff37ab79d48a44dd`。本轮尚未发布。作者已确定方案并要求实现、编译及尝试上线；当前交接原因是云浏览器无法访问执行环境的本地预览，且此克隆缺少作者完整的相册源。继续执行时先核对最新远端与 `/Users/lee/myblog` 的未提交改动，保留并整合它们，不以旧分支覆盖本机内容。

## 已实现的设计

### 文章页

- 三个入口：技术 / 实践 / 影像，英文 Technology / Practice / Photography。原有分组 ID、底层分类与文章 URL 保留。
- 精选为“四种 RDMA 操作”“大模型推理”“八千里路”，采用一个主视觉加两个次要条目的布局，600 px 以下单列。精选短标题及一句提示属于目录界面，可以双语切换；原始文章标题和正文不改写。
- 两张技术封面是可暂停的 SVG 图解：普通 RDMA WRITE 的数据路径；Prefill 产生首个输出、随后逐个 Decode。图示只表达关系和顺序，不把周期或路径长度当作实测性能。
- 独立“图解”入口直达 RDMA、Roofline 和一层内并行计算的原文交互。目录不加载大型实验室或 iframe。
- 完整目录采用年份边栏、小日期、完整标题、简短分类和细分隔线。摘要仍参与搜索，取消可见长摘要。
- 分类与关键词组合、中文输入法、全角字符规范化、URL 状态、前进后退、清空及无结果状态保留。顶部入口跳到下方目录，普通文档预取不会为本地筛选另发请求。
- 阅读底板使用更实的浅/深色面，周边保留柔和羽化。具体透明度仍需在本机两种主题下目视确认。

### 友链页

- 画作信息为单行 *Water Lilies — Claude Monet, 1906*，材质、画幅、馆藏署名和出处保存在原生折叠详情中。
- 画作图片、尺寸、定位点与引线几何保持。对应链接或定位点的悬停/聚焦会突出相关线条，并在画下固定高度区域显示原有简介。
- 触摸定位点可选中或取消，Escape 取消当前提示。外链保持一次点击直接打开。
- 原画、Orrery、交换友链、画作信息采用现有风格的线性图标；手机增加简短文字。原画模式和浏览器恢复的复选框状态同步。

## 维护入口

| 内容 | 文件 |
| --- | --- |
| 精选短标题、提示、图解深链接 | `source/_data/editorial.yml` |
| 分类映射与精选文章解析 | `scripts/studio-design.js` |
| 文章页模板 | `themes/next/layout/_studio/archive.njk` |
| 目录样式 | `source/css/studio-archive.css` |
| 两幅 SVG 与动画 | `themes/next/layout/_studio/archive-figures.njk`、`source/css/studio-archive-art.css`、`source/js/studio-archive-art.js` |
| 搜索与筛选 | `source/js/studio.js` |
| 双语 UI | `source/js/site-language.js`；新增通用 `data-copy-en` / `data-copy-alt-en`，保留摄影原有属性 |
| Monet 模板与交互 | `themes/next/layout/_studio/links.njk`、`source/css/studio-links.css`、`source/js/monet-links.js` |
| 哈希资源和精选照片副本 | `scripts/studio-assets.js` |

精选照片从 `source/_posts/eight-thousand-miles/000008-2.jpg` 生成最长边 480 / 960 的 WebP，quality 82、sRGB、清除元数据，不加水印，不裁切、不覆盖原件。若以后更换摄影精选，需同时调整这处封面源。当前云端验证使用已发布网页副本，作者本机应使用现有完整源图。不要将相机原件或此次恢复的未跟踪验证媒体加入 Git。

新 CSS 与 JS 只在对应归档/友链页加载，无新增 npm 依赖。旧 `core.4cbab01948c3.js` 已加入兼容资源，避免缓存 HTML 引用失效；上一轮背景、研究动画、照片压缩流程继续保持。

## 已完成与验收边界

整站 `hexo generate --force` 成功。现有内容、加载、安全检查和 51 项性能回归通过；新交互测试共 21 项（目录 11、图解 3、友链 7），另有最终生成产物检查。检查覆盖真实文章与锚点、原文语言、两种界面语言、ARIA 引用、相册封面尺寸/元数据、实际资源摘要以及按页加载边界。HTTP 预览和最终产物统计见 PR 验证记录。

这些自动检查验证编译、内容和交互状态，不替代浏览器绘制。Browser 插件缺少当前浏览器上下文；云浏览器访问本地预览得到 `net::ERR_CONNECTION_REFUSED`，错误页随后受到浏览器 URL 策略限制。没有通过更改网络隔离或浏览器权限绕过限制，也没有宣称完成新版的 Chromium、Safari 或手机视觉验收。

该云端克隆只含 2 个摄影页面、8 幅画廊作品的源数据；当前生产站点有 9 个相册、125 幅作品。不能用此克隆的整个 `public/` 覆盖生产。所有摄影布局与媒体应在作者完整的本机源码中保留。

## 执行 Agent 接手

1. 在 `/Users/lee/myblog` 读取 `AGENTS.md`、`README.md` 与本文件，保存本机未提交内容。获取本轮分支，核对 PR #14、当前源码与 Pages 最新提交，再整合本轮改动。无需重新设计已确定的结构。
2. 保留完整相册数据、已压缩媒体和原有不可变哈希文件。确认《八千里路》封面源存在。使用现有锁定依赖，运行下列命令并处理实际失败：

   ```sh
   ./node_modules/.bin/hexo generate --force
   npm run check:editorial
   npm run check:content
   npm run check:loading
   npm run check:security
   npm run check:performance
   ```

3. 按项目端口检查后启动 `hexo server`，用 `curl --noproxy '*'` 验证。浏览器检查 `/archives/`、两种年度归档及 `/links/`：浅/深、中/英、桌面/390 px/320 px；确认没有横向溢出、图解文字可读、完整标题自然换行、底板足够稳。
4. 实际点击三分类、组合搜索、清空、前进后退；验证图解暂停、滚出再返回、后台再返回。友链用鼠标和 Tab 核对点线对应及简介位置，测试触摸选点、Escape、原画模式、Orrery、画作详情、语言切换与页面恢复。悬停过程中画作与工具栏不能跳动。
5. 完成预览后按作者本轮上线要求发布，遵守 `AGENTS.md` 的构建与部署步骤。发布前核对当前生产全部相册、原媒体地址和旧哈希资源不会丢失。发布后核对新目录标记、单行画注和新资源 URL，并回报 Pages 提交及实际浏览器验证结果。
