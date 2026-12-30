---
title: "胶片模拟的输入处理与材料建模"
date: 2026-11-01 21:38:00
lang: zh-CN
categories:
  - Everyday Anatomy
tags:
  - 摄影
  - 胶片模拟
  - 计算摄影
etoc: true
mathjax: true
published: true
description: "从手机拍下的 RAW 到放大机下的相纸，选一卷 Portra 400，中间还有多少步可以换？"
updated: 2026-11-08 11:24:00
toc:
  max_depth: 2
---

最近用 Gloam 拍照。看了这么多家的公开样片，论成片，我还是更喜欢 Gloam。

说到手机替我做了多少后期，Halide 有一组很直观的对照。

| Apple 默认 SDR 渲染 | Halide 替代渲染 |
|---|---|
| ![左图，山脊上方的云连成一片橙色](./assets/halide_proraw_sunset_apple.jpg) | ![右图，云层间的明暗纹理更清楚](./assets/halide_proraw_sunset_processzero.jpg) |

*Lux／Ben Sandofsky，《Inside Looks》，2026-01-28。[S24](#film-ref-S24)*

山脊偏左有两根细细的黑影，很容易对上。紧挨着它们的那片云，右边亮了不少，里面暗的地方反倒更深了。两张照片用的是**同一份 ProRAW**，只换了显影方法。

再看 No Fusion 的对照。

![左侧为 iPhone 相机，右侧为 No Fusion HEIF+](./assets/nofusion_official_compare.webp)

*No Fusion 官方样片。左图用 iPhone 相机拍摄，右图用 HEIF+。两张拍的是同一个场景，输入文件没有固定。[S12](#film-ref-S12)*

假如我喜欢右图的样子，回家把相机里的原片拿出来重调一遍，能调出来吗？这就得看按快门的时候，手机到底给我留了些什么。

<!-- more -->

## 1. Gloam 和 Dazz 里的相机

在 Gloam 里，挑一台相机，颜色、颗粒和画幅也跟着选了。T3 做的是胶片扫描的色彩，CCD12 走老数码相机的路子，GRD 里还有负片、正片和黑柔几种选择。[S08](#film-ref-S08) [S11](#film-ref-S11)

| Gloam 的相机与胶卷选择 | 官方 500T 展示 |
|---|---|
| ![Gloam 的相机与胶卷选择](./assets/gloam_official_1_hires.webp) | ![Gloam 的 500T 样片](./assets/gloam_official_2_hires.webp) |

*Gloam 官方商店图片，开发者英泽樊。图中展示产品界面与风格，没有配套源 RAW 或胶片冲扫参照。[S08](#film-ref-S08)*

Dazz 里也有老数码，还有半格、即影即有和玩具相机。换一台相机，操作和画幅会变，拍完能做的事也会变。有些允许导入照片，有些能留着“底片”以后重调，Original 还可以选 RAW 和 ProRAW。[S17](#film-ref-S17)

![Dazz Original 的不同输入方式](./assets/dazz_official_1_hires.webp)

*Dazz Original 的官方说明图。图中的 “HDR Removal” 是开发者给这个选项起的名字。[S17](#film-ref-S17)*

要选一台常用的，我还想看看阴天和室内拍出来是什么样，换个镜头肤色会不会变。至于拍完手里还剩下什么，Gloam 的隐私政策提到了本地 RAW/DNG、原片和编辑记录，没细说每种模式怎么融合、怎么加颗粒。[S09](#film-ref-S09)

## 2. 采集数据与 RAW 显影的边界

假如我嫌相机把那片云的边缘锐化得太重，打开 JPEG 或 HEIF，把编辑器里的锐化拉到零，相机做过的那一遍也还在。颜色、明暗和降噪，手机通常也处理过了。拿到 RAW，我能从哪一步重来？[S01](#film-ref-S01) [S02](#film-ref-S02)

| 输入 | 已经发生了什么 | 对后续处理的影响 |
|---|---|---|
| 单帧 Bayer RAW | 保留一次曝光取得的颜色滤阵列采样 | 显影选择较多，也要面对单帧的噪声和高光限制 |
| Apple ProRAW | 已去马赛克，并可包含多帧融合等计算结果 | 可以重新显影，已经发生的融合仍然保留 |
| JPEG／HEIF 成片 | 颜色、影调和许多细节处理已经写进图像 | 适合继续调色，但难以撤销上游的信息损失 |

上面前两种文件的后缀都可以是 `.dng`。DNG 是个容器，里面既能装传感器的 Bayer 采样，也能装已经去过马赛克的 ProRAW。[S02](#film-ref-S02)

在 No Fusion 里，选标准 HEIF 会得到 Apple 处理过的照片，选 RAW 可以保留原件。容易看错的是 HEIF+。名字里只多了一个加号，显影和校准却换成了 No Fusion 自己做。它默认从 ProRAW 开始，机型支持的话，也可以改用 Bayer RAW。[S12](#film-ref-S12) [S13](#film-ref-S13)

所以开头那两组照片能回答的问题不一样。No Fusion 的 HEIF+ 可以连采集方式一起换。Halide 那组日落保留了 ProRAW 里已有的融合结果，只改了后面的显影。在 Halide 拍摄时直接选单帧 Process Zero，又是另一条路。[S23](#film-ref-S23) [S24](#film-ref-S24) [S25](#film-ref-S25)

有些 App 自己用得上 RAW，却不把它留给你。比如 mood.camera 在支持的机型上用 ProRAW 生成成片，拍完不保存 RAW，也不提供任意照片导入。[S19](#film-ref-S19) [S20](#film-ref-S20)

## 3. Indigo：多帧采样的收益与代价

Adobe Project Indigo 拍一组 RAW，曝光时尽量保住高光，再把这一组照片对齐、合并。暗部噪声大，单帧降噪时很容易连相邻的细线一起抹掉。如果每张照片都能拍到这几条线，就可以在同一个位置上多采几次样，少用些空间平滑。[S03](#film-ref-S03)

| 单帧暗光示例 | 手持 32 帧融合示例 |
|---|---|
| ![单帧拍摄的暗光座钟](./assets/clock-single-frame-with-inset3.jpg) | ![Indigo 合并 32 帧的暗光座钟](./assets/clock-merged-with-inset3.jpg) |

*Adobe Nextcam 在约 0.1 lux 下拍的座钟。看放大框里钟面上的刻度。[S03](#film-ref-S03)*

在每帧曝光相同、噪声独立且配准准确的理想条件下，32 帧平均能把噪声标准差降到单帧的约 0.177 倍。代价是更多采样时间；主体运动、噪声相关和对齐误差也会改变收益。完整公式和曲线放在文末技术附录。

合并之后，钟面暗处的刻度更容易分辨了。至于把钟面提多亮，给刻度加多少锐化，要到显影时才决定。HDR+ 的论文里也把多帧合并和后面的影调处理分开讨论。[S07](#film-ref-S07)

Indigo 默认同时保存 JPEG 和 DNG。拍静态夜景，可以留着 DNG，在兼容的编辑器里调曝光和白平衡。前面合并时尽量压低暗部的噪声，最后再按出图尺寸加胶片颗粒，两步互不妨碍。[S04](#film-ref-S04)

拍走动的人就多了一件麻烦事。背景对齐了，人却在每一帧的不同位置，直接平均会有重影。Indigo 的 Photo 模式在按快门前就开始缓存画面，能做到零快门延迟。用来合并的这些帧仍然跨了一段时间。拍单帧可以省掉跨帧对齐这一步。[S04](#film-ref-S04)

{% visual_svg film/fig01_pipeline_routes %}
单帧 RAW、多帧 RAW 和已渲染照片，留给后期的处理步骤各不相同。按产品文档整理，每行从左往右读。同一款软件可以跨好几列，先后顺序不代表画质高低。<a href="#film-ref-S01">[S01]</a> <a href="#film-ref-S02">[S02]</a> <a href="#film-ref-S13">[S13]</a> <a href="#film-ref-S54">[S54]</a>
{% endvisual_svg %}

## 4. 同样选了 Portra 400，相纸呢？

SpektraLab 的 macOS 1.3.7 版，初始设置是 Portra 400 配 Supra Endura，还开着自动曝光。11 月 8 日那版指南的练习用的也是 Portra 400，相纸却换成了 Portra Endura。只记下胶卷的名字，过几天照着调，很可能就调不回去了。[S90](#film-ref-S90) [S83](#film-ref-S83)

彩色负片冲出来，还得想办法得到正像。用什么扫描器、怎么反相，或者用什么放大机、什么相纸，都影响最后的颜色。Mastin 参照的是指定胶片和 Frontier 扫描，Dehancer 的负片参考流程里还有光学放相。[S40](#film-ref-S40) [S68](#film-ref-S68) [S73](#film-ref-S73)

DxO 做 FilmPack 时实际拍了一批胶片，显影、扫描，再用得到的图像拟合颜色和颗粒。spektrafilm 把负片和相纸分开建模，给定放大机的光源，就能算出有多少光穿过负片，落到相纸上。[S45](#film-ref-S45) [S53](#film-ref-S53)

下面这组 spektrafilm 样片恰好反过来，后两张固定了相纸，换胶片。

| darktable 基础渲染 | Portra 400＋Portra Endura | Pro 400H＋Portra Endura |
|---|---|---|
| ![同一拍摄内容的基础渲染](./assets/spektrafilm_v010_baseline.jpeg) | ![Portra 400 与 Endura 组合](./assets/spektrafilm_v010_portra400_endura.jpg) | ![Pro 400H 与 Endura 组合](./assets/spektrafilm_v010_pro400h_endura.jpg) |

*Andrea Volpato 于 2025-02-09 发布的 v0.1.0 示例，摄影署名 Signature Edits／@signatureeditsco。左图是另做的 darktable 渲染。后两张用同一份 16-bit PNG，导出前关掉了 sigmoid，并调低曝光以免剪掉高光。[S61](#film-ref-S61)*

spektrafilm 延续 agx-emulsion，依次模拟胶片层曝光、染料密度、负片透射、相纸曝光，以及观看或扫描。[S53](#film-ref-S53) [S55](#film-ref-S55) [S56](#film-ref-S56) [S57](#film-ref-S57)

这里有两个地方能加一档曝光。在相机里多曝一档，冲出来的负片上，各层的染料密度就会变。在放大机上多曝一档，变的是到达相纸的光量，负片早就冲好了。附录 C2 里放了 Portra 400 和 Portra Endura 各自的光谱灵敏度和密度曲线。

这里有个难处。两盏光谱不同的灯，照在相机上可能得到同一组 RGB，照在胶片上却未必一样。遇上 LED、霓虹灯这样的光源，我很想看看从 RGB 估算光谱这一步，最后会把颜色带偏多少。[S53](#film-ref-S53) [S58](#film-ref-S58) [S66](#film-ref-S66)

## 5. SpektraLab 里的一张 RAW

前面那组样片要先从 darktable 导出 PNG。用 SpektraLab 可以直接打开 RAW，选胶片和相纸。下面看的是 2026 年 11 月 8 日查过的 macOS 1.3.7 版，它把 spektrafilm 的计算移植到了 C++ 和 Metal。移动版和 Windows 版另列在附录 A。[S82](#film-ref-S82) [S84](#film-ref-S84)

{% raw %}
<div class="v-figure"><a href="/images/film-emulation-spektralab/spektralab_official_workspace.png"><img src="/images/film-emulation-spektralab/spektralab_official_workspace.png" width="2560" height="1440" loading="lazy" decoding="async" alt="SpektraLab 工作区，左侧选中 Portra 160 和 Vision 2383，右侧为输入调整"></a><p class="v-caption">截图取自 1.3.7 仓库，画面里选的是 Portra 160 和 Vision 2383。项目没有标明截图时用的版本。<a href="#film-ref-S93">[S93]</a></p></div>
{% endraw %}

<span id="RAW-输入与显示对照的不同路径"></span>

### Original 显示的是哪一张？

切到 Original，看到的是 Apple 默认显影的结果。SpektraLab 给胶片模型准备输入时，照样用 Apple 的 RAW 解码器，却关掉了几项亮度增强和局部影调映射，取出线性 ProPhoto RGB。两张图从解码同一份 RAW 开始就有了差别。[S86](#film-ref-S86)

如果打开的是 ProRAW，手机已经合并的几帧在这里也拆不开。换成 JPEG，剪成一片白的云也找不回原来的层次。[S02](#film-ref-S02)

算完负片曝光和放相配光，还有一组 Post-Dev 调整，包括曝光、白平衡和曲线。到这一步再把照片调亮，负片和相纸的曝光都已经算完了。[S83](#film-ref-S83)

{% raw %}
<div class="v-figure"><a href="/images/film-emulation-spektralab/spektralab_official_halation.png"><img src="/images/film-emulation-spektralab/spektralab_official_halation.png" width="1386" height="1400" loading="lazy" decoding="async" alt="SpektraLab 城市景观的左右对照，天空颗粒和建筑边缘都有变化"></a><p class="v-caption">SpektraLab 官方示例。沿着楼顶看，边缘、天色和颗粒一起变了。缺少原片和配方，没法单独看出光晕加了多少。<a href="#film-ref-S93">[S93]</a></p></div>
{% endraw %}

### 都在查表，表里存的是什么？

打开 SpektraLab 的 [hanatos.cpp](#film-ref-S88)，会看到一张 192×192×81 的表。最后一维从 380 nm 排到 780 nm，每隔 5 nm 取一个点。选好胶片后，可以先把每一格的光谱和三层感色响应分别做一次加权求和，存成 192×192×3 的表。处理照片时再插值、还原亮度，就省下了逐像素重复做的那部分积分。[S87](#film-ref-S87) [S89](#film-ref-S89)

这张表算到胶片响应为止。后面算负片和相纸时，Metal 里还有按波长积分的代码。只想调放相，负片可以缓存起来，快速预览另有八张 33³ 的相纸查找表（LUT）。附录 C7 列出了对应的源码。[S94](#film-ref-S94) [S95](#film-ref-S95) [S97](#film-ref-S97)

相机给的 RGB 只有三个数，靠它们倒推 81 个未知数，本来就有许多解。材料数据也有靠假设补齐的地方。比如项目自制的黑白相纸 Profile 用了假定的银光谱和基底密度，11 月那版指南里的彩色胶片还共用一套颗粒模型。[S66](#film-ref-S66) [S91](#film-ref-S91) [S83](#film-ref-S83)

<span id="5-颜色之外，颗粒和光晕怎样改变照片？"></span>

## 6. 颗粒尺度、空间扩散与处理顺序

我觉得 Kodak 这张表里最有意思的是两个 37。用 Portra 400 拍，135 底片印到 4×6 英寸，印相颗粒指数（PGI）是 37。换成 120 的 6×6 底片，印到 8×10 英寸才是 37。底片大了，同样印一张 8×10 英寸的照片，放大的倍数就小了。[S65](#film-ref-S65)

再看同一行，135 印到 16×20 英寸，PGI 就到了 89。表里的照片都放在大约 14 英寸远的地方看，换个观看距离，颗粒的观感也会变。

{% visual_svg film/fig02_kodak_grain_data %}
135 底片印到 4×6 英寸、120 底片印到 8×10 英寸，PGI 都是 37。4×5 页片前两档只知道低于 25，左箭头标出上限，第三档为 36。数据取自 Kodak E-4050 的漫射印相表，观看距离约 14 英寸。约 25 是颗粒可见阈值，厂家把约 4 个指数单位作为 90% 观察者的一个可辨差异。<a href="#film-ref-S65">[S65]</a>
{% endvisual_svg %}

比如我要把一张宽 6000 像素的照片缩到 1500 像素发在这里。先加颗粒再缩图，原来横跨 4 个像素的颗粒，缩完只剩下 1 个像素宽，更细的可能就被平均掉了。先缩图再加同样宽的颗粒，读者看到的还是 4 个像素。光说颗粒强度调到了 30，连这两种情况都分不出来。

比较天空和树影，可以看颗粒怎样随明暗变化，树叶原来的纹理还能看清多少。再拆开三个颜色通道，看各通道里的颗粒有多大相关性。有人用随机几何模型生成颗粒，也有人训练网络来加速这一步。[S69](#film-ref-S69) [S71](#film-ref-S71)

拍夜景时我还会看灯的边缘。光穿过感光层又反射回来，周围跟着多曝了一点，这种光晕叫 Halation。Bloom 和 Diffusion 常用来描述强光向周围散开的样子。把远处一点车灯和近处整块发亮的招牌放在一起，便能比较光晕从多亮开始出现，向外扩散多远。[S28](#film-ref-S28) [S38](#film-ref-S38) [S58](#film-ref-S58)

这里也有先后之分。两盏灯亮度差了几档，存成 JPEG 时可能都剪成了同样的白。此时再加柔光，单看灯芯的像素值，已经分不出哪一盏更亮。要是先算扩散，亮的那盏灯能给周围多贡献一些光。附录 C5 用一条简单的曲线算了另一个例子，看看把曝光调整放在影调映射前后各会得到什么。

<span id="6-到了电脑上，预设、LUT-和插件各接管什么？"></span>

## 7. 预设、Profile、LUT 与插件的能力边界

在 Lightroom 里套一个预设，曝光滑块可能跟着动了。换一个 Profile，画面明暗也变了，滑块却还在原位。**预设**能记住一组调整，包括曝光、曲线、色彩、颗粒和蒙版。**Profile** 决定一组输入值怎样映射到颜色和明暗。两者都可以存成 XMP。[S34](#film-ref-S34) [S35](#film-ref-S35) [S36](#film-ref-S36)

RNI 把胶片颜色做成 Profile。用 Mastin 的预设，还要对着指定的扫描样片调曝光和白平衡。装 Cobalt 时则要先找对自己相机的标定包，才能在这个基础上选想要的颜色。[S48](#film-ref-S48) [S49](#film-ref-S49) [S50](#film-ref-S50)

### LUT 的颜色映射范围

取两个 RGB 完全相同的像素，一个紧挨着霓虹灯管，一个在暗处。普通 3D LUT 只拿 RGB 当下标，查出来必然是同一个颜色。想让第一个像素沾上一圈红光，就得知道旁边有盏灯。要给两个像素添上不同的随机颗粒，也得另外算。

但表里的颜色关系可以很复杂。假设我们选定一套胶片与相纸模型，固定曝光、滤色和自动调整，再预先计算一批颜色的输出，就能把全局一致、逐像素的颜色部分存进 LUT。使用时按输入查表，在已记录的点之间插值；颗粒与空间效果继续由其他模块执行。spektrafilm 的工具和 ART 的集成就展示了这种组合。[S54](#film-ref-S54) [S58](#film-ref-S58) [S60](#film-ref-S60)

拿到一张 LUT，光看它是 33³ 还是 65³，分不出里面的颜色是手调的、拍色卡量的，还是用材料模型算的。

<span id="空间效果的处理要求"></span>

### 插件拿到的还是 RAW 吗？

DxO FilmPack、Dehancer 把调色和颗粒、光晕等处理放在了一起。就拿 FilmPack 来说，单独打开它，或在 PhotoLab 里用它，都能处理它支持的 RAW。从 Photoshop 或 Lightroom Classic 调用插件，传过去的已经是 JPEG 或 TIFF 了。[S45](#film-ref-S45) [S46](#film-ref-S46) [S40](#film-ref-S40) [S41](#film-ref-S41)

如果只想加一点光晕，用 Camera Raw 18.6 就能做。在 Glow 里从 Diffusion、Bloom 和 Halation 中选一种 Style。要让招牌的光晕弱些，可以用蒙版调 Amount，其他参数仍然整张图共用。[S38](#film-ref-S38) [S39](#film-ref-S39) [S72](#film-ref-S72)

按 No Fusion 的官方教程，可以在 Lightroom 里调好颜色，做成 LUT，导回手机拍照用。上面给招牌画的蒙版、光晕和颗粒都带不回去，相机的 RAW 标定也得另做。[S15](#film-ref-S15)

还得看做表时用的色彩空间和编码。给 sRGB 编码值做的表，直接拿线性 RGB 去查，连中灰都会查到别处。只看 16-bit TIFF 这几个字，也不知道照片用的哪种编码。[S42](#film-ref-S42) [S43](#film-ref-S43) [S54](#film-ref-S54) [S70](#film-ref-S70)

<span id="7-回到拍摄：先找出自己想改变的那一步"></span>

## 8. 回到 Gloam

要让 Gloam 和 SpektraLab 各调一遍同一张照片，得先用 Gloam 拍。它没法随便从相册导一张照片进去试。[S08](#film-ref-S08) [S09](#film-ref-S09) [S82](#film-ref-S82)

下次碰到一张自己喜欢的 Gloam 成片，我想试试能不能导出对应的原片，在 SpektraLab 里打开。能打开的话，就先用默认的 Portra 400 和 Supra Endura 出一张，再给自己一点时间慢慢调一张。三张摆在一起，看看我还会不会选 Gloam。

---

## 资料与技术附录

产品和价格按 2026 年 11 月 1 日的资料记录，SpektraLab 于 11 月 8 日补充。样片来自各家公开资料。我还没在同样的条件下用这些 App 拍过一组照片，打算怎么比，写在附录 D。

<details>
<summary><strong>A. 产品速查：输入、风格和使用限制</strong></summary>

### 手机应用

| 产品 | 主要作用 | 使用时需要确认什么 |
|---|---|---|
| Gloam | 按虚拟相机组织颜色与材质，具有本地 RAW/DNG 与原片管理设计 | 目前不提供任意相册导入；具体采集和颗粒算法未完整公开 [S08](#film-ref-S08) [S09](#film-ref-S09) |
| No Fusion | 标准 HEIF、RAW、HEIF+ 与可重编辑“底片” | 原件和风格成片可同时保存；“底片”内部仍要区分 ProRAW、Bayer RAW、HEIF [S12](#film-ref-S12) [S13](#film-ref-S13) |
| Dazz | 多种画幅、媒介和虚拟相机；Original 有 RAW／ProRAW | 导入、留存和再处理取决于具体相机 [S17](#film-ref-S17) |
| mood.camera | 支持的 Pro 机型使用自有 ProRAW 渲染，其他机型使用 JPEG 路径 | 不保留 RAW、不导入照片、不提供完整风格实时预览；风格并非逐一复制具体胶卷 [S19](#film-ref-S19) [S20](#film-ref-S20) [S21](#film-ref-S21) [S22](#film-ref-S22) |
| Halide Mark III | 单帧 Process Zero、ProRAW 替代显影、Looks 与 Photo Lab | 区分采集模式和渲染方式；外部相机 RAW 支持按版本确认 [S23](#film-ref-S23) [S24](#film-ref-S24) [S25](#film-ref-S25) [S26](#film-ref-S26) |
| Project Indigo | 自有 RAW 多帧采集与融合，默认 JPEG＋DNG | JPEG 为 12MP；DNG 随模式、变焦和超分辨率变化。32 帧是常规介绍，Long Exposure 另有无限帧选项 [S03](#film-ref-S03) [S04](#film-ref-S04) |
| VSCO Capture | 独立相机，50+ 实时预设，RAW／ProRAW 与颗粒、光晕 | 与 VSCO 主 App 分别核对；主 App 的 RAW 说明不能直接套给 Capture [S27](#film-ref-S27) [S28](#film-ref-S28) [S29](#film-ref-S29) |
| NOMO CAM | 随机曲线、颗粒、尘点、漏光和边框 | 与 NOMO RAW 是不同产品；部分导入等功能与会员有关 [S30](#film-ref-S30) |
| FIMO | 胶卷包、复古媒介和拟物操作 | 官网有 iOS／Android 入口，具体能力按平台核对 [S31](#film-ref-S31) |
| Leica LUX | 品牌色彩、计算镜头风格与 RAW／ProRAW | 数字模拟的镜头风格不会改变手机的真实采光条件 [S32](#film-ref-S32) |
| Chromagraph | Steve Yedlin 等参与设计的作者化 RAW 色彩与纹理，保留原始文件 | 2026 年 10 月已可在商店获取，内部算法披露有限 [S33](#film-ref-S33) |
| Open Camera | Android 的 Camera2 RAW/DNG、手动控制、包围曝光与 HDR | 是开放采集工具，功能受设备支持限制 [S80](#film-ref-S80) |
| SpektraLab 移动版（11-08 补充） | 围绕同一光谱材料路线重新实现的 iPhone／iPad 应用 | 版本独立演进，免费下载并提供 Plus 内购；Mac 源码分析不等于移动端实现验证 [S84](#film-ref-S84) [S85](#film-ref-S85) |

Indigo 在 2026 年 7 月还公开了面向受邀用户的 AI Playground 试验，可在拍后进行生成式修改。它与正常采集管线分开评价；是否改变画面内容，比笼统的“有没有 AI”更值得说明。[S06](#film-ref-S06)

### 桌面工具

| 产品 | 模型与交付方式 | 工作流要点 |
|---|---|---|
| RNI All Films 5 Pro | 以真实胶片数字化为依据的 Profile | 留在 Lightroom／ACR 中处理，可调风格强度 [S48](#film-ref-S48) |
| Mastin Labs | 以指定胶片和扫描参照构建预设 | 通过曝光、白平衡等调整匹配目标；套装范围各异 [S49](#film-ref-S49) [S73](#film-ref-S73) |
| Cobalt Image | 相机专属 Base Pack 与模拟 Profile | Adobe 路线需安装对应机型的基础包和模拟包，基础数据自动使用 [S50](#film-ref-S50) |
| DxO FilmPack 8 | 真实材料、受控拍摄、显影与扫描标定 | 独立程序／PhotoLab 可处理支持的 RAW；PS／Elements／LrC 插件接收 JPEG、TIFF [S45](#film-ref-S45) [S46](#film-ref-S46) |
| Dehancer Photo | 实物胶片与光学放相参考，结合颗粒、Halation、Bloom 等模块 | 按具体入口配置色彩空间；RAW 准备应避免不必要的预先锐化与空间伪影 [S40](#film-ref-S40) [S41](#film-ref-S41) [S42](#film-ref-S42) [S43](#film-ref-S43) |
| FilmConvert Nitrate | 针对摄影机与拍摄模式适配的胶片渲染和颗粒 | 主要用于视频；宿主与 Halation 授权需单独核对 [S51](#film-ref-S51) |
| Filmulator | 由胶片显影过程启发的 RAW 影调处理 | 重点是全局压缩和局部对比，而非特定胶卷名称的风格库 [S52](#film-ref-S52) |
| spektrafilm | 开放的光谱、材料与负片—相纸模型 | 参考引擎、GUI、OFX 等移植和 LUT 集成要分别记录版本与输入约定 [S53](#film-ref-S53) [S54](#film-ref-S54) [S58](#film-ref-S58) [S59](#film-ref-S59) [S60](#film-ref-S60) |
| SpektraLab（11-08 补充） | 基于 spektrafilm 的原生应用，Mac 为 C++／Metal 引擎 | 提供 RAW 导入、配光与后续编辑；Windows 处于预发布阶段，各平台不可直接视为相同实现 [S82](#film-ref-S82) [S84](#film-ref-S84) |

几个相邻领域也值得分清：RawTherapee 的 Hald CLUT 是把颜色表存成二维图像；darktable 的 filmic RGB 主要承担场景到显示的影调变换，AgX 也与 agx-emulsion 项目有不同含义。Fujifilm X RAW Studio 使用连接相机的机内处理器转换 RAW；Negative Lab Pro 则对真实胶片的数字扫描件反相与调色。[S74](#film-ref-S74) [S75](#film-ref-S75) [S67](#film-ref-S67) [S68](#film-ref-S68)

</details>

<details>
<summary><strong>B. 版本与价格：11-01 原快照，SpektraLab 于 11-08 补充</strong></summary>

### 主要手机应用的版本

版本来自 Apple 官方 lookup，更新时间采用 UTC；最低系统仅表示安装门槛。三款应用的下载价格为零，高级功能另有内购。[S77](#film-ref-S77) [S78](#film-ref-S78) [S79](#film-ref-S79)

| 应用 | App Store ID | 版本 | 版本更新时间（UTC） | 最低 iOS |
| --- | --- | --- | --- | --- |
| Gloam | 6753741715 | 1.3.5 | 2026-10-02 | 16.6 |
| No Fusion | 6444706244 | 2.5.61 | 2026-10-31 | 16.6 |
| Dazz Cam | 1422471180 | 2.17.7 | 2026-09-25 | 16.0 |

### 中国区内购，人民币

保留商店公开商品标签。未注明周期或不同商品关系的条目，不自行换算成年费或终身价格。

| 产品 | 商店所见价格 | 可确定的授权含义 |
| --- | --- | --- |
| Gloam | 年度会员 **¥38**；Gloam Pro **¥58** | 年度与一次性终身两种方案，后者结合官方条款交叉确认 [S08](#film-ref-S08) [S10](#film-ref-S10) |
| Dazz | Dazz Pro **¥35**；永久购买 **¥88** | ¥88 明确永久；¥35 的公开标签未标周期 [S18](#film-ref-S18) |
| No Fusion | 订阅高级版 **¥58 / ¥38**；订阅专业版 **¥8**；专业版 **¥128** | 公开标签未完整注明周期及不同 SKU 关系；不将 ¥128 自行标成终身 [S16](#film-ref-S16) |

### 其他移动产品，美元

报价来自美区商店或官网，不推定其他地区同价。

| 产品 | 2026-11-01 价格 | 说明 |
| --- | --- | --- |
| Project Indigo | 免费 | 与机型支持、试验功能是否开放分别判断 [S05](#film-ref-S05) |
| VSCO Capture | 免费 | 与 VSCO 主 App 会员体系区分 [S27](#film-ref-S27) |
| mood.camera | **\$14.99 一次性**，或 **\$1.99/月** | 官网同时列英镑价；这里仅记录美元 [S19](#film-ref-S19) |
| Halide Mark III | 商店 One-time Purchase **\$69.99** | 发布文章的历史买断价不能当作当前价；订阅 SKU 需看具体购买界面 [S26](#film-ref-S26) |
| Chromagraph | **\$12.99** | 当前美区商店的一次购买下载价 [S33](#film-ref-S33) |

### 桌面产品，美元

| 产品 | 2026-11-01 价格 | 授权与额外费用 |
| --- | --- | --- |
| RNI All Films 5 Pro for Adobe | **\$192，一次性** | 不含 Adobe 宿主费用 [S48](#film-ref-S48) |
| Mastin Adventure Everyday | **\$69 当前价 / \$99 标价** | 这是一个套装的促销快照，不代表全部套装统一价格 [S49](#film-ref-S49) |
| DxO FilmPack 8 | **\$149.99，永久许可** | 后续付费升级与 PhotoLab 等宿主另计 [S47](#film-ref-S47) |
| Dehancer Photo | **\$156/年** | 3 个席位，每个 App 或宿主占 1 席，折合 \$13/月。另有 Lifetime 选项，未查到当日价格 [S44](#film-ref-S44) |
| FilmConvert Nitrate | 单宿主 **\$119**，全宿主 **\$179** | 促销价，原价分别为 \$149、\$225。Halation 另购 [S76](#film-ref-S76) |
| Nitrate Halation add-on | **\$59**，RRP \$75 | 需已有 Nitrate；与独立 Halation 许可区分 [S76](#film-ref-S76) |
| spektrafilm / Filmulator | 免费开放项目 | 仍有硬件、学习、适配与维护成本 [S53](#film-ref-S53) [S59](#film-ref-S59) [S52](#film-ref-S52) |
| Cobalt | 依机型与包组合 | 未取得可比的统一报价；计算成本时应纳入所需 Base Pack [S50](#film-ref-S50) |

Dehancer 的 Photo 计划覆盖多个照片端入口，同时受席位数约束。Adobe Lightroom／Photoshop 另有宿主订阅费用，随地区和套装变化。[S44](#film-ref-S44) 这些都是 2026-11-01 的公开价格，后续促销、税费与授权可能调整，购买时应查看对应地区的结算页。

### SpektraLab 平台与价格，2026-11-08 补充

各平台版本号独立演进，下表只更新 SpektraLab。[S84](#film-ref-S84) [S85](#film-ref-S85)

| 平台与版本 | 环境要求 | 收费与状态 |
|---|---|---|
| macOS 1.3.7 | macOS 15+、Apple silicon | 免费开源；11 月 7 日发布。本文的 C++／Metal 源码核查针对此版本 |
| iOS／iPadOS 1.2.1 | iOS／iPadOS 17+；HDR 功能另需 iOS 18 及相应屏幕 | 免费下载＋Plus；中国大陆商店为 **¥9.90/月、¥98/年、¥268 永久**。移动引擎重新实现 |
| Windows 1.3.4 预发布 | x64、Vulkan 驱动、WebView2 Runtime；下载页未明确最低 Windows 版本 | 可免费下载早期构建；不推定与 Mac 完全功能对等 |
| Linux 开发中 | 尚无可核实的已发布构建要求 | 官方下载页尚未发布构建，不列为已经可用的版本 |

移动端 1.2.0 更新记录和商店长描述对部分 Plus 权益的说法有出入，表里只列价格。[S85](#film-ref-S85)

</details>

<details>
<summary><strong>C. 技术展开：多帧、材料曲线、颗粒与处理顺序</strong></summary>

### C1. 多帧平均的理论收益

若每帧信号相同、噪声独立且方差相同，正确配准后等权平均：

$$
\sigma_N=\frac{\sigma_1}{\sqrt{N}},\qquad
\frac{\mathrm{SNR}_N}{\mathrm{SNR}_1}=\sqrt{N}.
$$

| 帧数 | 噪声标准差相对单帧 | SNR 倍数 | 增益，dB |
|---:|---:|---:|---:|
| 1 | 1.000 | 1.00× | 0.00 |
| 2 | 0.707 | 1.41× | 3.01 |
| 4 | 0.500 | 2.00× | 6.02 |
| 8 | 0.354 | 2.83× | 9.03 |
| 16 | 0.250 | 4.00× | 12.04 |
| 32 | 0.177 | 5.66× | 15.05 |

{% visual_svg film/fig04_burst_noise_theory %}
合并 32 帧时，独立噪声的标准差约为单帧的 0.177。假设任意两帧的相关系数 ρ 都是 0.1，这个比值约为 0.358。图中按 √([1 + (N − 1)ρ] / N) 计算，ρ 只用于举例，不能当作 Indigo 的参数。<a href="data/ideal_burst_noise.csv">查看计算值（CSV）</a>
{% endvisual_svg %}

dB 使用 $20\log_{10}(\mathrm{SNR\ 倍数})$。这里固定每帧曝光，32 帧也付出了 32 倍总积分时间；收益不是某个 App 的实测动态范围。若任意两帧噪声具有共同相关系数 $\rho$，平均后的标准差比为 $\sqrt{[1+(N-1)\rho]/N}$，图中的 $\rho=0.1$ 只是示例。

### C2. 光谱到颜色的材料模型

省略归一化和耦合等实现细节，可以用下式解释胶片层曝光、密度和透射的关系：

$$
H_i=t\int L(\lambda)S_i(\lambda)\,d\lambda,
\qquad d_i=F_i(\log_{10}H_i),
$$

$$
D(\lambda)=D_{\mathrm{base}}(\lambda)+\sum_i d_i a_i(\lambda),
\qquad T(\lambda)=10^{-D(\lambda)}.
$$

$L$ 是入射光谱，$S_i$ 是感色层响应，$H_i$ 是层曝光，$F_i$ 把对数曝光映射为密度，$a_i$ 表示染料吸收形状。穿过负片的光再与放大机光源、滤色片和相纸响应结合。模型的理想化观看／扫描阶段，最后将光谱与标准观察者匹配函数积分，得到颜色。[S55](#film-ref-S55) [S56](#film-ref-S56) [S57](#film-ref-S57)

spektrafilm 的核心采用具有明确原色的线性 RGB 输入与输出；内部仍会跨越线性曝光、对数曝光、密度和光谱透射等不同物理量。传递函数的解码、显示编码与宿主配置也需要明确。[S54](#film-ref-S54)

以下曲线固定取自提交 `3bb2c2d2801ff68b92019cf1dbcbb133d60832bc`，Profile 元数据版本为 0.3.2。它们是项目处理后的模型数据，包含数字化、校正或拟合，并非本文实测。[S62](#film-ref-S62) [S63](#film-ref-S63)

{% visual_svg film/fig03_spectral_and_density_models-1 %}
Andrea Volpato / spektrafilm，Profile v0.3.2，commit 3bb2c2d；处理后模型数据重绘，CC BY-SA 4.0。各材料标度独立，不能比较绝对感光度。
{% endvisual_svg %}

{% visual_svg film/fig03_spectral_and_density_models-2 %}
Andrea Volpato / spektrafilm，Profile v0.3.2，commit 3bb2c2d；处理后模型数据重绘，CC BY-SA 4.0。各材料标度独立，不能比较绝对感光度。
{% endvisual_svg %}

{% visual_svg film/fig03_spectral_and_density_models-3 %}
Andrea Volpato / spektrafilm，Profile v0.3.2，commit 3bb2c2d；处理后模型数据重绘，CC BY-SA 4.0。各材料标度独立，不能比较绝对感光度。
{% endvisual_svg %}

{% visual_svg film/fig03_spectral_and_density_models-4 %}
Andrea Volpato / spektrafilm 处理后 Profile 的重绘。光谱图：380–780 nm、间隔 5 nm 的 81 点层灵敏度；密度图：256 点曝光—密度响应。曲线经过项目数字化、校正、解混或拟合，并非本文实测，也不是厂家 PDF 的未经处理曲线。Portra 400 与 Endura 的参考光、密度测量标准和模型标度不同，不以纵轴数值比较绝对感光度。<a href="#film-ref-S62">[S62]</a> <a href="#film-ref-S63">[S63]</a>
{% endvisual_svg %}

RGB 不能唯一恢复完整光谱，也可以从维数理解：若用 81 个数表示光谱，三个颜色通道只提供三组积分约束；无额外先验的线性模型最多秩为 3，仍有至少 78 维未约束空间。光谱上采样因此依赖先验和重建方法。[S66](#film-ref-S66) [S58](#film-ref-S58)

这里描述的是彩色负片与相纸链。反转片可以直接观看或投影，应另定输出目标。

### C3. PGI 数据和观看条件

Kodak E-4050 的 Print Grain Index 描述规定条件下的印相颗粒观感，采用约 14 英寸观看距离和漫射印相。约 25 是可见阈值，约 4 个指数单位对应 90% 观察者的一个可辨差异。[S65](#film-ref-S65)

| 底片规格 | 4×6 英寸印相 | 8×10 英寸印相 | 16×20 英寸印相 |
|---|---:|---:|---:|
| 135，24×36 mm | 37 | 59 | 89 |
| 120，6×6 cm | 25 | 37 | 59 |
| 4×5 英寸 | <25 | <25 | 36 |

PGI 不是 RMS 颗粒度，也不是比例量表；89/37 不能解释成颗粒“强 2.4 倍”。`<25` 是范围值，数据文件原样保留。

### C4. LUT 网格密度与存储开销

每个节点保存 RGB 三个 float32 值时，$n^3$ 网格的理论存储量为 $n^3\times3\times4$ 字节。

{% visual_svg film/fig06_lut_storage %}
每个节点占 12 字节。横轴按对数刻度标出理论存储量，不含文本、shaper、缓存和元数据，也不反映软件速度。17³、33³、65³、129³ 分别有 4,913、35,937、274,625、2,146,689 个节点；RGB float32 理论存储分别约 0.056、0.411、3.143、24.567 MiB。更密网格可以降低插值近似误差，不能创造缺失的空间输入。<a href="data/lut_grid_storage.csv">查看节点数与字节数（CSV）</a>
{% endvisual_svg %}

### C5. 处理顺序与非交换性

用 $T(x)=x/(1+x)$ 作为简单压缩曲线。先提高一档线性曝光再映射，得到 $T(2x)$；先映射再把结果乘 2 并剪裁，得到 $\min[1,2T(x)]$。当 $x=0.18$ 时，两者分别为 0.264706 和 0.305085。

{% visual_svg film/fig05_processing_order %}
先映射再把亮度翻倍，输出从 x = 1 起就被截到 1。先加一档曝光再映射，输出仍会随 x 增大。<a href="data/pipeline_order_example.csv">查看计算值（CSV）</a>。选择这条简式仅为展示非线性操作不交换，不用于评价任何实际胶卷、App 或插件。
{% endvisual_svg %}

### C6. 输入数据与色彩解释

位深、动态范围和像素数描述不同属性。Apple 在 WWDC21 对 ProRAW 的说明包含 12-bit 压扩编码和最高约 14 档的设计表述，可用来理解编码与亮暗范围的区别，不能直接视作所有机型的实测。[S02](#film-ref-S02)

同样，“关闭 HDR”可能指关闭融合、减少局部色调映射，或者改为 SDR 显示输出。采样与显示是不同环节，单帧可以输出 HDR，多帧也可以得到克制的 SDR 成片。[S04](#film-ref-S04) [S24](#film-ref-S24) [S70](#film-ref-S70)

跨软件处理时，至少要确认色域／原色、传递函数、白点、场景或显示参照，以及输出观看条件。指派 ICC 标签与正确转换色彩空间是不同操作；16-bit TIFF 也不自动意味着线性或未经显影。[S54](#film-ref-S54) [S70](#film-ref-S70)

### C7. SpektraLab 的光谱计算与加速边界

以下是 macOS 1.3.7 固定提交的静态源码核查，不是运行应用得到的测量结果。固定版本与逐项文件链接见 S86–S97。

| 计算位置 | 源码可确认的做法 | 应怎样理解 |
|---|---|---|
| 波长网格 | 380–780 nm，以 5 nm 为间隔，共 81 个采样点 | 这是模型的数值离散，不是相机测得的 81 个光谱通道 [S96](#film-ref-S96) |
| 输入 RGB 到胶片响应 | 将 192×192×81 的光谱表与材料响应预先收缩成 192×192×3 的表，再插值并恢复亮度尺度 | 查表承接了光谱模型的预计算，避免对每个像素重复相同积分 [S87](#film-ref-S87) [S88](#film-ref-S88) [S89](#film-ref-S89) |
| 负片与相纸计算 | GPU 按像素执行，相关 shader 内遍历波长做积分 | 并行像素计算与波长积分同时存在；不等于每像素都长期保存一份完整光谱图像 [S89](#film-ref-S89) |
| 放相交互 | 可复用负片缓存；程序随附八张 33³ 预览 LUT，快速相纸预览按所选相纸调用相应表 | 修改后段参数可减少重复计算，预览与完整渲染仍需分别判断 [S94](#film-ref-S94) [S95](#film-ref-S95) [S97](#film-ref-S97) |

这些网格与加速方法没有消除 RGB 到光谱重建的不唯一性：同一组 RGB 可能对应不同的光谱分布，重建仍依赖先验。计算采用更多波长采样，不等于补回原场景未被记录的信息。[S66](#film-ref-S66)

源码中的 parity 测试以 Python 参考实现为比对对象，帮助检查移植后的数值一致性。它没有给出与真实胶片冲扫的统一误差，也没有测量观看者更喜欢哪张照片。[S92](#film-ref-S92)

{% raw %}
<div class="v-figure"><a href="/images/film-emulation-spektralab/spektralab_official_grain.png"><img src="/images/film-emulation-spektralab/spektralab_official_grain.png" width="1226" height="1278" loading="lazy" decoding="async" alt="SpektraLab 颗粒局部示例，蓝色天空与岩石附近可见彩色纹理"></a><p class="v-caption">SpektraLab 官方颗粒示例，材料参数、画面倍率和截图版本未注明。<a href="#film-ref-S93">[S93]</a></p></div>
{% endraw %}

</details>

<details>
<summary><strong>D. 后续怎样做受控比较</strong></summary>

| 比较 | 固定什么 | 允许变化 | 目的 |
|---|---|---|---|
| 同一文件的显影 | 同一 RAW／ProRAW，或按约定准备的同一 RGB | 编辑器、Profile、模拟引擎 | 分离渲染差异 |
| 完整相机系统 | 同设备与镜头、同场景、尽量接近的时刻和条件 | App 的采集、融合与显影 | 评估真实拍摄体验 |

不提供任意照片导入的应用参加第二类。完整相机比较可分别设置锁定曝光的控制组、各 App 默认自动的使用组。若目标是匹配真实胶片，还要固定胶卷、曝光、显影、扫描或相纸和输出条件。

### Gloam 与 SpektraLab 的后续比较方案

如果拿得到对应原片，保留 Gloam 成片，用同一文件在 SpektraLab 里分别导出默认版和限定编辑时间版。记下文件类型、材料、曝光、配光和导出条件。[S09](#film-ref-S09) [S86](#film-ref-S86)

拿不到，就固定手机、镜头和静态场景，连采集一起比。两种情况下都统一裁切、输出尺寸和观看环境，默认出片和花同样时间调过的照片分开看。

### 场景覆盖

| 场景 | 主要观察点 |
|---|---|
| 日光肤色、阴天人像 | 色相、阴影色偏与白平衡稳定性 |
| 室内暖光、混合 LED | 肤色与白物体的关系，特殊光源下的颜色 |
| 高反差窗景、夜间霓虹 | 高光、局部明暗、色域与光晕 |
| 低照度静物、移动人物或车辆 | 噪声、涂抹、融合收益与运动伪影 |
| 树叶／头发／织物、天空／墙面／灰阶 | 细节、颗粒尺度、色带与均匀区域 |
| 点光源／金属反光、高饱和服装／花卉 | 光晕阈值、扩散范围、色相偏移与通道剪裁 |

### 测量与主观评价

| 指标 | 方法与限制 |
|---|---|
| 颜色 | 对齐参照和曝光，在统一观看条件下测色；ΔE₀₀ 不能充当没有目标参照的审美分 |
| 灰阶 | 使用曝光阶梯，观察亮度与色度的连续变化 |
| 颗粒 | 固定观看倍率，按亮度分组比较方差、功率谱和通道相关 |
| 光晕 | 用点光源与亮暗边缘观察径向强度、颜色和半径 |
| 细节与运动 | 固定输出尺寸，区分真实纹理、锐化边缘和融合伪影 |
| 性能 | 固定设备、温度和分辨率，多次测拍后可用时间与最终导出，分别报告中位数和 P95 |
| 重复性 | 固定参数，记录版本；随机颗粒可固定种子或比较多次输出 |
| 偏好 | 隐去品牌、随机顺序，分别询问“更接近参照”和“更喜欢” |

日常使用还要看导入导出、批处理、原片占用、可恢复编辑与升级成本。它们与图像表现一起决定某条流程是否合适。

</details>

<details>
<summary><strong>E. 数据、复算与图像来源</strong></summary>

- [产品版本快照](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/app_versions.csv)
- [价格快照](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/price_snapshot.csv)
- [参考资料索引](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/sources.csv)
- [理想多帧平均数据](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/ideal_burst_noise.csv)
- [LUT 网格与理论存储量](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/lut_grid_storage.csv)
- [spektrafilm 材料曲线](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/spektrafilm_profile_curves.csv)
- [Kodak Portra 400 PGI 数据](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/kodak_portra400_print_grain_index.csv)
- [处理顺序数学示例](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/pipeline_order_example.csv)
- [Portra 400 模型 Profile](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/kodak_portra_400.json)
- [Portra Endura 模型 Profile](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/kodak_portra_endura.json)
- [spektrafilm 许可说明](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/SPEKTRAFILM_LICENSE.txt)
- [图像来源清单](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/asset_manifest.json)
- [复算与绘图脚本](https://leecdiang.com/2026/11/01/film-emulation-pipelines/reproduce/make_figures.py)

网页矢量图采用相同数据重绘，摄影样片保持原有颜色；复算脚本生成对应 PNG 图表。官方样片和作者展示图的来源、处理条件随图标注，照片权利归各自开发者或摄影者。

spektrafilm 的代码为 GPLv3；本文所用 Profile、派生曲线与图表保留 Andrea Volpato 署名，按 CC BY-SA 4.0 提供。Profile 许可与示例照片的权利分别处理，最终用户照片不会因此被要求采用同一许可。[S64](#film-ref-S64)

### SpektraLab 补充材料，2026-11-08

- [新增参考来源与核查范围](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/spektralab_sources_2026-11-08.csv)
- [平台、版本与中国区内购快照](https://leecdiang.com/2026/11/01/film-emulation-pipelines/data/spektralab_platforms_2026-11-08.csv)
- [SpektraLab 三张样图的出处、尺寸与文件哈希](./data/spektralab_asset_manifest.json)

三张图取自 SpektraLab 1.3.7 的公开仓库，摄影和界面权利归各自权利人。更多对照见 [SpektraLab 官网](https://spektralab.app/#compare)。[S81](#film-ref-S81) [S93](#film-ref-S93)

</details>

## 参考资料

- <span id="film-ref-S01"></span>**S01**｜[Apple — Capturing photos in RAW and Apple ProRAW formats](https://developer.apple.com/documentation/avfoundation/capturing-photos-in-raw-and-apple-proraw-formats)。用于：RAW与ProRAW入口。
- <span id="film-ref-S02"></span>**S02**｜[Apple WWDC21 — Capture and process ProRAW images](https://developer.apple.com/videos/play/wwdc2021/10160/)。用于：ProRAW融合、线性化、压扩编码与渲染信息。
- <span id="film-ref-S03"></span>**S03**｜[Adobe Nextcam — Introducing Project Indigo，2025-06-13](https://research.adobe.com/articles/indigo/indigo.html)。用于：计算管线与暗光官方样片。
- <span id="film-ref-S04"></span>**S04**｜[Adobe — Project Indigo FAQ](https://helpx.adobe.com/project-indigo/get-started/faq.html)。用于：输出、模式、分辨率与帧数控制。
- <span id="film-ref-S05"></span>**S05**｜[Project Indigo — App Store](https://apps.apple.com/us/app/project-indigo/id6742591546)。用于：产品身份、免费与兼容范围。
- <span id="film-ref-S06"></span>**S06**｜[Adobe Nextcam — AI Playground，2026-07-20](https://research.adobe.com/articles/playground/playground.html)。用于：可选生成式编辑试验。
- <span id="film-ref-S07"></span>**S07**｜[Google Research — Burst photography for high dynamic range and low-light imaging on mobile cameras，2016](https://research.google/pubs/burst-photography-for-high-dynamic-range-and-low-light-imaging-on-mobile-cameras/)。用于：HDR+原始论文。
- <span id="film-ref-S08"></span>**S08**｜[Gloam 相机 — 中国区 App Store](https://apps.apple.com/cn/app/gloam-%E7%9B%B8%E6%9C%BA/id6753741715)。用于：相机风格、公开截图和内购。
- <span id="film-ref-S09"></span>**S09**｜[Gloam — Privacy Policy](https://gloam-image.com/gloam-camera/privacy-policy?lang=en-US)。用于：本地数据类型、原片设计与导入边界。
- <span id="film-ref-S10"></span>**S10**｜[Gloam — 用户协议](https://gloam-image.com/gloam-camera/terms-of-use?lang=zh-Hans)。用于：年度与终身授权类型。
- <span id="film-ref-S11"></span>**S11**｜[Gloam Image 官方品牌站](https://gloam-image.com/)。用于：预设与作者色彩业务背景。
- <span id="film-ref-S12"></span>**S12**｜[No Fusion — Introduction](https://www.nofusion.app/en/introduction.html)。用于：HEIF+定义、ProRAW与官方对照图。
- <span id="film-ref-S13"></span>**S13**｜[No Fusion — Formats / Pipeline](https://www.nofusion.app/en/pipeline.html)。用于：HEIF、RAW、HEIF+、Negative Film各分支。
- <span id="film-ref-S14"></span>**S14**｜[No Fusion — FAQ](https://www.nofusion.app/en/faq.html)。用于：预览与成片、机型能力边界。
- <span id="film-ref-S15"></span>**S15**｜[No Fusion — LUT](https://www.nofusion.app/en/lut.html)。用于：外部LUT与Lightroom颜色桥接方法。
- <span id="film-ref-S16"></span>**S16**｜[No Fusion — 中国区 App Store](https://apps.apple.com/cn/app/no-fusion-%E4%BC%98%E9%9B%85%E5%BC%BA%E5%A4%A7%E7%9A%84%E4%B8%93%E4%B8%9A%E7%9B%B8%E6%9C%BA/id6444706244)。用于：商品标签与版本信息。
- <span id="film-ref-S17"></span>**S17**｜[Dazz Cam — 美国区 App Store](https://apps.apple.com/us/app/dazz-cam-vintage-camera/id1422471180)。用于：产品功能与Original管线截图。
- <span id="film-ref-S18"></span>**S18**｜[Dazz 相机 — 中国区 App Store](https://apps.apple.com/cn/app/dazz%E7%9B%B8%E6%9C%BA-%E5%A4%8D%E5%8F%A4%E8%83%B6%E7%89%87%E5%92%8Cccd%E6%95%88%E6%9E%9C/id1422471180)。用于：永久购买与模糊订阅标签。
- <span id="film-ref-S19"></span>**S19**｜[mood.camera — 官方首页](https://www.mood.camera/)。用于：ProRAW/JPEG路径、理念与美元价格。
- <span id="film-ref-S20"></span>**S20**｜[mood.camera — FAQ](https://www.mood.camera/faq)。用于：RAW不保留、导入与具体胶卷参照边界。
- <span id="film-ref-S21"></span>**S21**｜[mood.camera — Guide](https://www.mood.camera/guide)。用于：颜色、材质与影调控制。
- <span id="film-ref-S22"></span>**S22**｜[mood.camera — v2](https://www.mood.camera/v2)。用于：亮度相关Bloom/Halation说明。
- <span id="film-ref-S23"></span>**S23**｜[Lux — Introducing Process Zero for iPhone，2024](https://www.lux.camera/introducing-process-zero-for-iphone/)。用于：单帧Process Zero历史起点。
- <span id="film-ref-S24"></span>**S24**｜[Lux — Inside Looks，2026-01-28](https://www.lux.camera/mark-iii-looks/)。用于：同一ProRAW的替代渲染与样片。
- <span id="film-ref-S25"></span>**S25**｜[Lux — Halide Mark III，2026-05-27](https://www.lux.camera/halide-mark-iii/)。用于：Looks、Photo Lab与新RAW能力。
- <span id="film-ref-S26"></span>**S26**｜[Halide Mark III — 美国区 App Store](https://apps.apple.com/us/app/halide-mark-iii-pro-camera/id885697368)。用于：当前功能与一次购买价格。
- <span id="film-ref-S27"></span>**S27**｜[VSCO Capture — 官方产品页](https://www.vsco.co/capture)。用于：免费独立相机和实时预设。
- <span id="film-ref-S28"></span>**S28**｜[VSCO — Using In-App Controls in VSCO Capture](https://support.vsco.co/en/articles/12698470-using-in-app-controls-in-vsco-capture)。用于：RAW/ProRAW、Bloom/Halation、保存方式。
- <span id="film-ref-S29"></span>**S29**｜[VSCO — RAW and ProRAW FAQs](https://support.vsco.co/en/articles/12698497-vsco-raw-and-proraw-faqs)。用于：主App与平台RAW能力边界。
- <span id="film-ref-S30"></span>**S30**｜[NOMO CAM — App Store](https://apps.apple.com/us/app/nomo-cam-point-and-shoot/id1362548649)。用于：随机媒介效果与导入。
- <span id="film-ref-S31"></span>**S31**｜[FIMO — 官方网站及其 App Store 入口](https://fimo.app/)。用于：跨平台入口与复古胶卷产品定位。<br>
官方商店：[FIMO — 中国区 App Store](https://apps.apple.com/cn/app/fimo/id1454219307)。
- <span id="film-ref-S32"></span>**S32**｜[Leica — Leica LUX](https://leica-camera.com/en-US/photography/leica-apps/leica-lux)。用于：计算镜头风格与RAW/ProRAW。
- <span id="film-ref-S33"></span>**S33**｜[Chromagraph — 美国区 App Store](https://apps.apple.com/us/app/chromagraph/id6803329435)。用于：作者团队、RAW与当前下载价格。
- <span id="film-ref-S34"></span>**S34**｜[Adobe Lightroom — Presets](https://helpx.adobe.com/lightroom/desktop/edit-photos/presets.html)。用于：开发参数、预设与现代局部能力。
- <span id="film-ref-S35"></span>**S35**｜[Adobe Lightroom — Edit photos](https://helpx.adobe.com/lightroom/desktop/edit-photos/edit-photos.html)。用于：Profile与编辑管线。
- <span id="film-ref-S36"></span>**S36**｜[Adobe — New Profiles in Lightroom and Camera Raw，2018-04-03](https://blog.adobe.com/en/publish/2018/04/03/april-lightroom-adobe-camera-raw-releases-new-profiles)。用于：增强Profile、LUT与Amount。
- <span id="film-ref-S37"></span>**S37**｜[Adobe Photoshop — Export color lookup tables](https://helpx.adobe.com/photoshop/desktop/save-and-export/export-files-to-different-formats/export-color-lookup-tables.html)。用于：LUT交付与导出。
- <span id="film-ref-S38"></span>**S38**｜[Adobe Camera Raw — Glow, Vignette, Grain, and Dehaze effects](https://helpx.adobe.com/camera-raw/desktop/edit-and-enhance-images/tone-and-color/vignette-grain-effects-camera-raw.html)。用于：Glow三种Style及蒙版控制。
- <span id="film-ref-S39"></span>**S39**｜[Adobe Camera Raw — What’s new](https://helpx.adobe.com/camera-raw/desktop/whats-new/whats-new.html)。用于：18.6于2026年8月的功能基线。
- <span id="film-ref-S40"></span>**S40**｜[Dehancer — How we build film profiles](https://www.dehancer.com/learn/articles/how-we-build-film-profiles)。用于：实物胶片、光学放相与测量参考链。
- <span id="film-ref-S41"></span>**S41**｜[Dehancer — Film Profiles](https://www.dehancer.com/learn/article/film-profiles)。用于：曝光采样与模型控制。
- <span id="film-ref-S42"></span>**S42**｜[Dehancer — Recommended color settings](https://www.dehancer.com/learn/article/recommended-color-settings)。用于：当前支持色域与输入约定。
- <span id="film-ref-S43"></span>**S43**｜[Dehancer — Recommended RAW development settings](https://www.dehancer.com/learn/article/recommended-raw-development-settings)。用于：RAW准备、位深与锐化处理。
- <span id="film-ref-S44"></span>**S44**｜[Dehancer — Individual pricing](https://www.dehancer.com/pricing/individual)。用于：Photo年付及跨入口授权。
- <span id="film-ref-S45"></span>**S45**｜[DxO — The science of film](https://www.dxo.com/en/technology/science-of-film)。用于：受控实拍、实验室、扫描与颗粒标定。
- <span id="film-ref-S46"></span>**S46**｜[DxO FilmPack — System requirements, installation, file formats](https://userguides.dxo.com/en/filmpack/system-requirements-installation-file-formats)。用于：独立程序、PhotoLab与Adobe插件输入区别。
- <span id="film-ref-S47"></span>**S47**｜[DxO FilmPack 8 — 官方商店](https://shop.dxo.com/en/dxo-filmpack-8.html)。用于：永久许可价格。
- <span id="film-ref-S48"></span>**S48**｜[RNI All Films 5 Pro for Adobe Lightroom](https://reallyniceimages.com/products/rni-all-films-5-pro-for-adobe-lightroom.html)。用于：Profile路线、Amount与价格。
- <span id="film-ref-S49"></span>**S49**｜[Mastin Labs — Adventure Everyday](https://mastinlabs.com/products/adventure-everyday-lightroom)。用于：套装工作流与价格。
- <span id="film-ref-S50"></span>**S50**｜[Cobalt Image — FAQ](https://www.cobalt-image.com/faq/)。用于：相机Base Pack、模拟Profile与宿主区别。
- <span id="film-ref-S51"></span>**S51**｜[FilmConvert Nitrate — 官方产品页](https://www.filmconvert.com/nitrate)。用于：摄影机输入、Log、颗粒与许可。
- <span id="film-ref-S52"></span>**S52**｜[Filmulator — 官方项目](https://filmulator.org/)。用于：显影过程启发的RAW影调处理。
- <span id="film-ref-S53"></span>**S53**｜[Andrea Volpato — spektrafilm 主仓库](https://github.com/andreavolpato/spektrafilm)。用于：项目身份、范围、近似与参考实现。
- <span id="film-ref-S54"></span>**S54**｜[spektrafilm — Runtime core README，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/README.md)。用于：线性RGB入口与外围职责。
- <span id="film-ref-S55"></span>**S55**｜[spektrafilm — filming.py，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/runtime/stages/filming.py)。用于：曝光、光晕、对数域和显影。
- <span id="film-ref-S56"></span>**S56**｜[spektrafilm — printing.py，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/runtime/stages/printing.py)。用于：染料透射、放大机与相纸。
- <span id="film-ref-S57"></span>**S57**｜[spektrafilm — scanning.py，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/runtime/stages/scanning.py)。用于：理想化观看/扫描与颜色输出。
- <span id="film-ref-S58"></span>**S58**｜[spektrafilm OFX — Technical notes](https://spektrafilm.114c.de/technical/)。用于：光谱重建、模型与实现边界。
- <span id="film-ref-S59"></span>**S59**｜[spektrafilm OFX — 官方网站](https://spektrafilm.114c.de/)。用于：衍生实现、平台和免费beta。
- <span id="film-ref-S60"></span>**S60**｜[ART — Spectral Film Simulation How-to](https://artraweditor.github.io/SpectralFilmSimHowto.html)。用于：通过外部3D LUT集成模型。
- <span id="film-ref-S61"></span>**S61**｜[Andrea Volpato — Spectral film simulations from scratch，2025-02-09](https://discuss.pixls.us/t/spectral-film-simulations-from-scratch/48209)。用于：v0.1.0公开样片、输入条件与摄影署名。
- <span id="film-ref-S62"></span>**S62**｜[spektrafilm — Kodak Portra 400 Profile，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/data/profiles/kodak_portra_400.json)。用于：v0.3.2模型光谱与密度数据。
- <span id="film-ref-S63"></span>**S63**｜[spektrafilm — Kodak Portra Endura Profile，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/src/spektrafilm/data/profiles/kodak_portra_endura.json)。用于：v0.3.2相纸模型数据。
- <span id="film-ref-S64"></span>**S64**｜[spektrafilm — Profile license，固定提交](https://github.com/andreavolpato/spektrafilm/blob/3bb2c2d2801ff68b92019cf1dbcbb133d60832bc/SPEKTRAFILM_LICENSE.txt)。用于：Profile与直接衍生资料CC BY-SA 4.0。
- <span id="film-ref-S65"></span>**S65**｜[Kodak Professional — PORTRA 400 Film, E-4050，2016](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/e4050_portra_400.pdf)。用于：厂家PGI表及观看条件。
- <span id="film-ref-S66"></span>**S66**｜[MIT Vision Book — Color](https://visionbook.mit.edu/color.html)。用于：三通道颜色积分与同色异谱。
- <span id="film-ref-S67"></span>**S67**｜[Fujifilm — X RAW Studio](https://www.fujifilm-x.com/en-us/products/software/x-raw-studio/)。用于：通过机内处理器进行RAW转换。
- <span id="film-ref-S68"></span>**S68**｜[Negative Lab Pro — Guide: Basics](https://www.negativelabpro.com/guide/basics/)。用于：真实负片反相与扫描外观选择。
- <span id="film-ref-S69"></span>**S69**｜[Newson et al. — Realistic Film Grain Rendering，IPOL，2017](https://www.ipol.im/pub/art/2017/192/)。用于：随机几何、分辨率独立颗粒模型。
- <span id="film-ref-S70"></span>**S70**｜[ACES Documentation — Output Transforms](https://docs.acescentral.com/system-components/output-transforms/)。用于：场景参照、显示映射与输出编码。
- <span id="film-ref-S71"></span>**S71**｜[Lesné et al. — Neural Film Grain Rendering，Computer Graphics Forum，2025](https://onlinelibrary.wiley.com/doi/10.1111/cgf.70076)。用于：学习得到的高效颗粒近似。
- <span id="film-ref-S72"></span>**S72**｜[Adobe Community — Camera Raw v18.6 release and staff clarification，2026-08/09](https://community.adobe.com/announcements-561/camera-raw-v18-6-light-up-your-images-with-glow-create-transparent-cutouts-with-trim-and-view-photo-details-with-the-new-metadata-info-panel-1638849)。用于：Glow共享参数及Lightroom Classic边界。
- <span id="film-ref-S73"></span>**S73**｜[Mastin Labs — Do I Need to Shoot Film to Use Mastin Labs Presets?](https://support.mastinlabs.com/faq/do-i-need-to-shoot-film-to-use-mastin-labs-presets)。用于：Frontier扫描与参照照片。
- <span id="film-ref-S74"></span>**S74**｜[RawTherapee RawPedia — Film Simulation](https://rawpedia.pixls.us/film_simulation/)。用于：Hald CLUT及逐像素/空间能力边界。
- <span id="film-ref-S75"></span>**S75**｜[darktable Manual — filmic rgb](https://darktable-org.github.io/dtdocs/en/module-reference/processing-modules/filmic-rgb/)。用于：场景到显示的影调变换与AgX等模块定位。
- <span id="film-ref-S76"></span>**S76**｜[FilmConvert — Buy / Purchase](https://www.filmconvert.com/purchase)。用于：单宿主、Bundle与Halation add-on价格。
- <span id="film-ref-S77"></span>**S77**｜[Apple lookup — Gloam，中国区](https://itunes.apple.com/lookup?id=6753741715&country=cn)。用于：版本、UTC更新时间、最低系统，随包保留JSON。
- <span id="film-ref-S78"></span>**S78**｜[Apple lookup — No Fusion，中国区](https://itunes.apple.com/lookup?id=6444706244&country=cn)。用于：版本、UTC更新时间、最低系统，随包保留JSON。
- <span id="film-ref-S79"></span>**S79**｜[Apple lookup — Dazz，中国区](https://itunes.apple.com/lookup?id=1422471180&country=cn)。用于：版本、UTC更新时间、最低系统，随包保留JSON。
- <span id="film-ref-S80"></span>**S80**｜[Open Camera — 官方项目](https://opencamera.org.uk/)。用于：Android开放采集、Camera2/RAW与设备限制。

### SpektraLab 补充来源（2026-11-08 核查）

- <span id="film-ref-S81"></span>**S81**｜[SpektraLab 官网与 Compare](https://spektralab.app/)。用于：产品定位与额外官方演示；未作同输入横测。
- <span id="film-ref-S82"></span>**S82**｜[SpektraLab 1.3.7 README](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/README.md)。用于：原生应用、spektrafilm 继承关系、移植与界面。
- <span id="film-ref-S83"></span>**S83**｜[SpektraLab User Guide](https://spektralab.app/user_guide/)。用于：输入、配光、Post-Dev、练习配对、共享颗粒模型和预览。
- <span id="film-ref-S84"></span>**S84**｜[SpektraLab Download](https://spektralab.app/download/)。用于：平台版本、最低环境、移动版重新实现、Windows 预发布与 Linux 状态。
- <span id="film-ref-S85"></span>**S85**｜[SpektraLab 中国大陆 App Store](https://apps.apple.com/cn/app/spektralab/id6820950508)。用于：移动版版本、系统门槛、Plus 内购价格；不将旧长描述当现行完整权益表。
- <span id="film-ref-S86"></span>**S86**｜[ImageDecoder.swift](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/modern_UI/Spektrafilm/Spektrafilm/Import/ImageDecoder.swift)。用于：RAW 的线性模型输入与 Original 显示路径。
- <span id="film-ref-S87"></span>**S87**｜[ARCHITECTURE.md](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/ARCHITECTURE.md)。用于：原生引擎、缓存、光谱计算与性能口径；未独立复测性能。
- <span id="film-ref-S88"></span>**S88**｜[hanatos.cpp](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/src/core/hanatos.cpp)。用于：光谱上采样表预收缩成胶片响应表、逐像素插值。
- <span id="film-ref-S89"></span>**S89**｜[nodes.metal](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/src/shaders/nodes.metal)。用于：GPU 按像素计算与相关节点内的波长积分。
- <span id="film-ref-S90"></span>**S90**｜[macOS 前端 Params.swift](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/modern_UI/Spektrafilm/Spektrafilm/Model/Params.swift)。用于：Portra 400＋Supra Endura、自动曝光和 balanced 测光初始值及重置值。
- <span id="film-ref-S91"></span>**S91**｜[ilford_multigrade_iv_rc.json](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/resources_product/profiles/ilford_multigrade_iv_rc.json)。用于：自有黑白相纸资料中的假定银光谱、基底密度及拟合。
- <span id="film-ref-S92"></span>**S92**｜[parity_render.py](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/tests/parity_render.py)。用于：C++ 与 Python 参考实现的一致性校核；不是实物胶片或审美测试。
- <span id="film-ref-S93"></span>**S93**｜[SpektraLab 官方展示图目录](https://github.com/JamesQiu2005/SpektraLab/tree/12d75e60a02281e4b470329b4ac2ac14947caa37/screenshots)。用于：三张原始 PNG 的出处；截图捕获版本与完整配方未披露。
- <span id="film-ref-S94"></span>**S94**｜[pipeline.cpp](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/src/pipeline/pipeline.cpp)。用于：负片缓存、放相重算与完整处理管线。
- <span id="film-ref-S95"></span>**S95**｜[print_lut.cpp](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/src/core/print_lut.cpp)。用于：相纸快速预览所用 LUT；光谱模型与查表可共存。
- <span id="film-ref-S96"></span>**S96**｜[colour.hpp](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/src/core/colour.hpp)。用于：380–780 nm、5 nm 步长的 81 点光谱数值网格约定。
- <span id="film-ref-S97"></span>**S97**｜[print_luts.json](https://github.com/JamesQiu2005/SpektraLab/blob/12d75e60a02281e4b470329b4ac2ac14947caa37/engine/resources/print_luts.json)。用于：随附相纸预览表恰有八个条目，网格尺寸均为 33；与运行时读取选择分别核查。
