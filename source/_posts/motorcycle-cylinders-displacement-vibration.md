---
lang: zh-CN
title: 摩托车缸数、动力特性与振动
date: 2026-11-01 14:56:00
categories: Everyday Anatomy
etoc: true
tags:
  - 摩托车
  - 发动机
  - 动力性能
  - 振动与噪声
  - 工程分析
description: "两缸的 MT-07、三缸的 Trident 660 和四缸的 CB650R，排量都在 650 cc 上下。我把它们的加速成绩和发动机参数摆在了一起。"
mathjax: true
updated: 2026-11-02 13:46:07
toc:
  max_depth: 2
---

{% note primary %}
说一辆车“低扭好”，有人指几千转就有很大的扭矩，有人说的是低速跟车不窜。我更想知道，挂着最高挡跑到 80 km/h，这时拧开油门，还用不用降挡？
{% endnote %}

<!-- more -->

<span id="1-实车对比：拉转加速最快，最高挡超车却最慢"></span>

## 1. 两次加速，CB650R 排了个第一和倒数第一

从静止加速到 130 km/h，Honda CB650R 只用了 5.9 秒。Triumph Trident 660 用了 7.1 秒，Yamaha MT-07 用了 7.3 秒。

要是从 80 km/h 开始加速，同样跑到 130 km/h，这辆本田反倒要 8.4 秒，比凯旋慢了 1.7 秒。

Dueruote 这份 2021 年同场测试里，第二项成绩的表头多了个括号，里面写着 <em>nella marcia più alta</em>，全程挂最高挡。<sup class="cite"><a href="#ref-1">1</a></sup>

{% visual_svg motorcycle/road %}
图 1｜Dueruote 2021 年同场路测。两图的时间轴都从 0 秒起，刻度相同。右图三辆车都固定在各自的最高挡。<a href="#ref-1">[1]</a>
{% endvisual_svg %}

要是允许降挡，同样的车速下发动机能转得更快，传到后轮的扭矩还会多放大一截。拿一组假想的数算算，轮胎和传动效率都不变。

| 工作状态 | 发动机转速 | 发动机扭矩 | 总减速比，相对值 |
| --- | ---: | ---: | ---: |
| A | 6,000 rpm | 60 N·m | 1.0 |
| B | 9,000 rpm | 55 N·m | 1.5 |

从 A 换到 B，发动机扭矩少了 8.3%，轮胎推力反倒多了 37.5%，因为 $55\times1.5/60=1.375$。两个工作点的功率分别为 37.7 和 51.8 kW。<sup class="cite"><a href="#ref-6">6</a></sup>

回头看图 1，我还想知道 CB650R 在 80 km/h 挂最高挡时是几千转，降一挡又能多出多少推力。路测表里只有用时和距离，没有三辆样车逐段的挡位、转速记录。

<span id="2-同排量下，平均扭矩为什么常常接近？"></span>

## 2. 总排量、BMEP 与平均扭矩

换一组资料看发动机本身。下面是 2024 年款的厂商参数，另加一辆单缸的 Ducati 698 Mono。四台发动机的最大扭矩挤在 63–67 N·m 之间，最大功率却从 54 kW 一直排到 70 kW。<sup class="cite"><a href="#ref-2">2</a>,<a href="#ref-3">3</a>,<a href="#ref-4">4</a>,<a href="#ref-5">5</a></sup>

{% visual_svg motorcycle/engine-peaks %}
图 2｜2024 年全功率版厂商参数。各车达到峰值扭矩时的转速见附录第一张表。来源 <a href="#ref-2">[2]</a>–<a href="#ref-5">[5]</a>。
{% endvisual_svg %}

曲轴转两圈，698 Mono 做一次功，CB650R 做四次。把这两圈里发动机对外做的净功除以转过的角度 $4\pi$，就得到了平均扭矩。

换个分母，用这个循环的净功除以总排量，得到制动平均有效压力，简称 BMEP。四台发动机在各自扭矩峰值处的 BMEP 约为 12.0–12.2 bar。排量接近，每升排量能做的功也接近，峰值扭矩自然就差不了多少。<sup class="cite"><a href="#ref-6">6</a></sup>

可 698 Mono 的 63 N·m 要到 8,000 rpm 才有，MT-07 在 6,500 rpm 就有 67 N·m。平时只骑到三四千转，我更想知道的是这一段的扭矩。Ducati 给了个数，698 在 3,000 rpm 约有峰值扭矩的七成，算下来是 44 N·m 左右。<sup class="cite"><a href="#ref-11">11</a></sup>

再看功率。每转做的功相同，转速快一倍，每秒做的功就多一倍。

{% raw %}<div>$$
P\;(\mathrm{kW})=\frac{2\pi n\;(\mathrm{rpm})\,T\;(\mathrm{N\,m})}{60000}
$$</div>{% endraw %}

用最大功率和对应转速反算，这四辆车的扭矩还在 56–59 N·m 之间。MT-07 在 8,750 rpm 时有 58.9 N·m，输出 54 kW。CB650R 一直转到 12,000 rpm 还有 55.7 N·m，这时就有 70 kW 了。

<span id="6-齿比怎样把高转功率变成推力？"></span>

## 3. 齿比与轮胎牵引力

第 1 节里从 A 降挡到 B，后轮推力大了，转速也一下到了 9,000 rpm。继续加速，什么时候该升挡？要看升挡后转速掉下来，后轮推力能不能接得上。只在表上圈出最大扭矩的转速，算不出换挡后有多少推力。

拿 698 Mono 的六挡算，初级减速比 1.968，六挡 26/25，终传动 42/15，总减速比约 5.73。按后胎标称尺寸，80 km/h 时发动机约 3,900 rpm，120 km/h 时约 5,850 rpm。附录里列了轮胎半径的取法和计算式。<sup class="cite"><a href="#ref-2">2</a></sup>

低挡时即使发动机还有余力，后轮也可能先打滑，或者前轮已经抬起来了。再往上跑，还得从轮胎推力里扣掉风阻和滚阻，剩下的才用来加速。


<span id="3-同为399-cc，双缸与四缸差在哪里？"></span>
<span id="4-多缸为什么更容易做高转发动机？单缸又能走多远？"></span>

## 4. 单缸尺寸与高转速设计

曲轴每转一圈，活塞都得跑完一个来回。总排量不变，多分几个缸，单缸排量就小了，行程也可以做得短些。同样的活塞平均速度，短行程的发动机能转得更快。

Ninja 400 和 ZX-4RR 是个直观的例子。两台发动机都标为 399 cc，前者双缸、后者四缸。这里取 2023 年欧规 Ninja 400 和 2024 年欧规 ZX-4RR 的全功率版。<sup class="cite"><a href="#ref-7">7</a>,<a href="#ref-8">8</a></sup>

| 厂商参数 | Ninja 400，双缸 | ZX-4RR，四缸 |
| --- | ---: | ---: |
| 缸径 × 行程 | 70 × 51.8 mm | 57 × 39.1 mm |
| 峰值扭矩 | 37 N·m @ 8,000 rpm | 39 N·m @ 13,000 rpm |
| 峰值功率 | 33.4 kW @ 10,000 rpm | 57 kW @ 14,500 rpm |

ZX-4RR 的最大扭矩只多 5.4%，最大功率却多了 70.7%。到了各自的功率峰值，ZX-4RR 每分钟要多转 4,500 圈，每圈活塞往返却少走了 25.4 mm。转速高了 45%，平均活塞速度只从 17.27 m/s 增到 18.90 m/s，高了约 9.4%。

{% visual_svg motorcycle/399cc %}
图 3｜欧规 2023 年款 Ninja 400 各项取 100，横条为 2024 年款 ZX-4RR 的相对值。后者用 57 kW，未计 RAM air 增益。<a href="#ref-7">[7]</a><a href="#ref-8">[8]</a>
{% endvisual_svg %}

转得越快，留给气缸进气的时间就越短。气门开多大、什么时候开关，进排气怎么调，配气机构能不能跟上，都影响这一缸能吸进多少空气。高转时扭矩掉得太快，再往上调限转也换不来更多功率。<sup class="cite"><a href="#ref-10">10</a></sup>

Ducati 在 698 Mono 这台大单缸上也用了短行程。缸径有 116 mm，行程却只有 62.4 mm，配钛进气门和 Desmodromic 配气。它在 9,750 rpm 输出 57 kW，峰值功率比这组 MT-07 高 5.6%。<sup class="cite"><a href="#ref-2">2</a><a href="#ref-11">11</a></sup>

<div class="v-figure">
<img src="/2026/11/01/motorcycle-cylinders-displacement-vibration/assets/ducati-piston.jpg" alt="Ducati Superquadro Mono 的活塞与连杆，活塞顶有气门避让凹槽" loading="lazy" decoding="async">
<p class="v-caption">图 A｜Superquadro Mono 的活塞与连杆。图片来自 <a href="#ref-11">Ducati 官方技术页</a>，版权归 Ducati。</p>
</div>

就连排量和缸数都一样的两台凯旋，调校也差得挺多。2024 年款 Daytona 660 和 Trident 660 同为 660 cc 三缸，前者最大功率 70 kW，后者 60 kW。<sup class="cite"><a href="#ref-4">4</a><a href="#ref-12">12</a></sup>

<span id="7-油门响应、脉动和发动机制动，也不能只数气缸"></span>

## 5. 做功时序、油门响应与发动机制动

4,000 rpm 时，曲轴转两圈用 30 毫秒。四冲程单缸要等这么久才做一次功，均匀点火的四缸每隔 7.5 毫秒就有一个缸做功。

图 4 里三种双缸的第一根竖线都在 0 毫秒。第二根呢？360° 双缸正好在中间，前后各隔 15 毫秒。180° 双缸只等 7.5 毫秒，接下来却要等 22.5 毫秒。270° 双缸的两个间隔是 11.25 和 18.75 毫秒。<sup class="cite"><a href="#ref-17">17</a><a href="#ref-26">26</a></sup>

{% visual_svg motorcycle/pulses %}
图 4｜4,000 rpm 下的理论时序。竖线标出做功事件，线高不表示扭矩大小。30 ms 处为下一循环起点。构型参照 <a href="#ref-17">[17]</a><a href="#ref-26">[26]</a>。
{% endvisual_svg %}

做功间隔短，输出容易平顺些。可低速跟车，收油再开一点，车会不会突然往前窜？这时还得看油门映射、飞轮和传动系统的惯量、传动间隙，以及挂在哪个挡。就连同一辆 Daytona 660，换个骑行模式，油门响应和牵引力控制也会变。<sup class="cite"><a href="#ref-12">12</a></sup>

我想知道低转时有多大扭矩，可以去翻测功曲线。想知道这点油门好不好控制，图 1 里两趟全力加速都没测到。

收油时，换成后轮通过传动系统拖着发动机转。发动机的泵气损失、摩擦和控制策略决定了反拖扭矩，传到后轮还要经过离合器和当前挡位的齿轮。698 Mono 配的滑动离合器，在反拖扭矩过大时会允许一定的滑动。<sup class="cite"><a href="#ref-2">2</a></sup><sup class="cite"><a href="#ref-23">23</a></sup>

<span id="8-轻量化、油耗与保养：高转能力的另一面"></span>

## 6. 整车质量、油耗与维护成本

698 Mono 和 CB650R 的峰值功率分别是 57 和 70 kW，本田高了 22.8%。把骑手算上呢？

698 标的 151 kg 是不含燃油的湿重。按 12 L 油箱、燃油密度 0.75 kg/L 算，满油约 160 kg。CB650R 普通离合版的厂商整备质量是 205 kg。两车各加一名 85 kg 的骑手，分别用 57 除以 245、70 除以 290，功率质量比只差了 3.8%。<sup class="cite"><a href="#ref-2">2</a><a href="#ref-5">5</a></sup>

{% visual_svg motorcycle/mass %}
图 5｜左图比发动机功率，右图比每千克车和人分到多少功率。698 加了估算的 9 kg 燃油。<a href="#ref-2">[2]</a><a href="#ref-5">[5]</a>
{% endvisual_svg %}

这 45 kg 的车重差里，还有滑胎车和街车在车架、油箱、座椅和装备上的差别。

按这组 2024 年的厂商数据，油耗最低的是双缸的 MT-07，百公里 4.2 L。三缸的 Trident 用 4.7 L，单缸的 698 用 4.8 L，四缸的 CB650R 用 4.9 L。<sup class="cite"><a href="#ref-2">2</a>,<a href="#ref-3">3</a>,<a href="#ref-4">4</a>,<a href="#ref-5">5</a></sup>

单缸少了几套活塞和连杆，保养费能省多少，得拿两辆车的保养单来比。比如调一次气门间隙，要先拆掉多少东西，隔多少公里又得拆一次？

<span id="9-回到振动：结构劣势真实存在，长途结论仍要测整车"></span>
<span id="10-该怎样把这些取舍用在选车上？"></span>

## 7. 惯性激励、整车传递与长途暴露

单缸少了其他气缸帮忙抵消往复惯性力。同一套曲柄连杆机构从 4,000 拉到 6,000 rpm，按转速的平方算，前两阶惯性力的幅值就变成了原来的 2.25 倍。手上也会跟着振得这么厉害吗？

现代大单缸会用平衡轴处理其中一些分量。Ducati 的 Superquadro Mono 使用两根平衡轴，厂商说明它们用于平衡一阶惯性力。<sup class="cite"><a href="#ref-11">11</a></sup>

<div class="v-figure">
<img src="/2026/11/01/motorcycle-cylinders-displacement-vibration/assets/ducati-balance-shafts.jpg" alt="Ducati Superquadro Mono 的两根平衡轴，可见用于产生平衡力的偏心质量" loading="lazy" decoding="async">
<p class="v-caption">图 B｜平衡轴用旋转的偏心质量处理特定惯性激励。它不会同时抹去燃烧扭矩脉动、所有高阶分量和整车共振。图片：Ducati 官方技术页，版权归 Ducati。<a href="#ref-11">[11]</a></p>
</div>

发动机激励经安装点、车架、车把、脚踏和座垫传递，会在不同频率放大或衰减。常规平面曲轴直列四缸也有二阶惯性合力，增加气缸不能消除全部振动来源。<sup class="cite"><a href="#ref-17">17</a>,<a href="#ref-18">18</a></sup>

Adamek 和 Schröter 在车把、脚踏和座垫上测了振动。23 名骑手，27 辆摩托车，合计骑了约 2,500 km。图 6 摘出其中五辆车的车把读数。<sup class="cite"><a href="#ref-19">19</a></sup>

{% visual_svg motorcycle/vibration %}
图 6｜2016 年道路研究。车把三轴频率加权后取左右手结果的平均。圆点为 90 km/h，三角为 130 km/h，连线配对同一辆车。F650GS Twin 排量 798 cc，样车改过车把。<a href="#ref-19">[19]</a><a href="#ref-22">[22]</a>
{% endvisual_svg %}

同样是单缸，90 km/h 时 KTM 660 SMC 的车把读数是 6.92 m/s²，BMW F650GS 是 2.81 m/s²，前者是后者的 2.46 倍。再看这辆宝马，90 km/h 时读数低于四缸的川崎 ZXR400。到 130 km/h，宝马 5.16 m/s²，川崎 4.84 m/s²，顺序又反过来了。

要把发动机的影响暂时撇开，可以在同一辆车上换车把支承。Usamah 等人在一辆 70 cc 单缸车上试了四种橡胶支承。3,000–3,600 rpm 巡航时，原车的均值为 8.276 m/s²，方案 D 降到了 4.082 m/s²，少了 50.7%。这里量的是手部 y、z 两个方向，图 6 用了三个方向。<sup class="cite"><a href="#ref-21">21</a></sup>

骑多久也有关系。按手臂振动的职业暴露公式，加权加速度翻倍，达到同一暴露量的时间就缩到四分之一。拿上面方案 D 的数代进去，我算出的时间和论文差了约 17 分钟，算式放在附录里。那组实验只测了两个方向，这个时间不能用来规定个人能安全骑多久。<sup class="cite"><a href="#ref-21">21</a>,<a href="#ref-24">24</a>,<a href="#ref-25">25</a></sup>

<div class="note primary"><p><i class="fa-solid fa-route" aria-hidden="true"></i> 低速时喜不喜欢单缸一下一下的节奏，起步就能感觉到。要试长途骑着舒不舒服，我会骑到平时巡航的速度，记下挡位和转速，分别留意手、脚和座垫上的振动。风压、路面的冲击和骑姿，表里都看不出来。</p></div>

---

<span id="5-测功机告诉了我们什么，又漏掉了什么？"></span>
<span id="附录-A：比较与测量该怎样设计？"></span>
<span id="附录-B：数据口径与未解决的问题"></span>
<span id="附录-C：可复算代码"></span>

## 原始数据与计算

图 1 和图 6 的数据分别取自路测和振动研究。其余图用厂商规格或文中给出的假设计算。各表保留了车型年份和测量位置。

<details>
<summary>原始数据：发动机、道路测试、测功、质量与油耗</summary>

### 2024年厂商发动机参数

| 车型，全功率版 | 缸数 | 排量 cc | 缸径 × 行程 mm | 峰值功率 kW @ rpm | 峰值扭矩 N·m @ rpm |
| --- | ---: | ---: | --- | --- | --- |
| 698 Mono | 1 | 659 | 116 × 62.4 | 57 @ 9,750 | 63 @ 8,000 |
| MT-07 | 2 | 689 | 80 × 68.6 | 54 @ 8,750 | 67 @ 6,500 |
| Trident 660 | 3 | 660 | 74 × 51.1 | 60 @ 10,250 | 64 @ 6,250 |
| CB650R | 4 | 649 | 67 × 46.0 | 70 @ 12,000 | 63 @ 9,500 |

来源[2]–[5]。排量最多相差约6%，是案例选择，不是缸数的随机或代表性抽样。698为滑胎车，其余为街车。Trident取2024 Triple Tribute技术表的60 kW取整值，未混用A2版本。

2024 Daytona 660同为660 cc三缸：70 kW @ 11,250 rpm、69 N·m @ 8,250 rpm，限转12,650 rpm。[12] 对上述Trident表值计算，功率高16.7%、扭矩高7.8%；发布文字另写17%和9%。本文保留表值计算，不与其他页面69.8 kW的口径混用。

399 cc那一组的完整补充项为：Ninja 400整备质量168 kg，ZX-4RR为189 kg；后者57 kW不计RAM air增益，58.7 kW为另一口径。[7][8] 加85 kg骑手，峰值功率质量比由0.1320升至0.2080 kW/kg，相对高57.6%。这仍不能孤立出缸数的因果效应。

### 2021 Dueruote 同场测试

| 项目 | MT-07 | Trident 660 | CB650R |
| --- | ---: | ---: | ---: |
| 0–130 km/h，s | 7.3 | 7.1 | 5.9 |
| 静止起步400 m，s | 13.1 | 13.0 | 12.3 |
| 最高挡80–130 km/h，s | 7.2 | 6.7 | 8.4 |
| 满油整备质量，kg | 181.0 | 193.6 | 206.2 |

来源[1]的“Rilevamenti”表。CB650R的0–130用时比MT-07少19.2%；最高挡再加速用时比Trident多25.4%。未公开逐次测试、完整气象条件及误差区间；百分比描述当次样车，不是四缸相对双缸的平均效应。正文和参数区有个别不一致，本文只取上述明确标注的实测项。

### Cycle World 轮上测功

| 样车／记录 | 后轮功率 hp @ rpm | 换算 kW | 等效扭矩 lb·ft @ rpm | 换算 N·m |
| --- | --- | ---: | --- | ---: |
| MT-07，2021更新后CP2，2023指南回引 | 67 @ 8,700 | 50.0 | 46.3 @ 6,250 | 62.8 |
| Trident 660，2021测试 | 72.05 @ 10,200 | 53.7 | 42.85 @ 6,660 | 58.1 |
| CB650R，2021测试 | 81.90 @ 10,870 | 61.1 | 42.97 @ 7,960 | 58.3 |
| ZX-4RR，2023美规，2024发表 | 56.3 @ 11,700 | 42.0 | 25.8 @ 11,300 | 35.0 |

来源[9][13]–[15]。$1\ \mathrm{hp}=0.745699872\ \mathrm{kW}$，$1\ \mathrm{lb\,ft}=1.355817948\ \mathrm{N\,m}$。hp为机械马力，PS为公制马力，$1\ \mathrm{PS}\approx0.735499\ \mathrm{kW}$；厂商已列kW时直接使用。

Trident、Honda、ZX-4RR文章明确使用Dynojet 250i。相同媒体不代表同日、同环境对照；这些也不是对2024规格车的逐车复测。美规ZX-4RR的41.98 kW轮上值不能直接与欧规57 kW相除，解释成传动效率。

底盘测功图里的等效扭矩为 $T_{\mathrm{eq}}=P_{\mathrm{wheel}}/\omega_e$，已经包含传动损失，但没有乘上总减速比；它不是后轮轴实际扭矩。不能直接把图上的60 N·m除以轮胎半径来算地面推力。

Trident原始测功文章描述从约3,500 rpm起达到峰值扭矩的90%以上，呈现较宽平台，并非无限延伸到任何转速。[14] Ducati厂商说明698在3,000 rpm约有70%峰值扭矩，即约44.1 N·m，4,500–10,250 rpm不低于80%，即约50.4 N·m。[11] 两种测量口径不能直接排位；这些区间描述也不足以生成统一、完整的四车曲线。

### 整车质量、油耗和油箱

| 2024车型 | 本文车辆质量 kg | 加85 kg骑手 kg | 功率／总质量 kW/kg | 官方油耗 L/100 km | 油箱 L |
| --- | ---: | ---: | ---: | ---: | ---: |
| 698 Mono | 160，满油估算 | 245 | 0.2327 | 4.8 | 12 |
| MT-07 | 184，厂商湿重 | 269 | 0.2007 | 4.2 | 14 |
| Trident 660 | 189，厂商湿重 | 274 | 0.2190 | 4.7 | 14 |
| CB650R | 205，普通离合版 | 290 | 0.2414 | 4.9 | 15.4 |

来源[2]–[5]；698以151 kg不含燃油湿重补9 kg燃油，密度0.75 kg/L为假设。未再加入行李或装备，也未统一称重；Honda E-Clutch版的207 kg不在此表内。厂商认证或规定工况油耗不是实骑承诺，更不能由全油门峰值推算部分负荷效率。摩擦损失还包括曲轴、往复组件、配气、附件与气体交换等部分。[23]

</details>

<details>
<summary>振动数据：测了哪里、用了什么指标</summary>

### 2016年道路研究中的五辆样车

| 样车 | 构型 | 90 km/h车把 | 130 km/h车把 | 130 km/h座垫垂向 |
| --- | --- | ---: | ---: | ---: |
| KTM 660 SMC，2003 | 单缸 | 6.92 | 8.65 | 2.70 |
| BMW F650GS，2000 | 单缸 | 2.81 | 5.16 | 0.72 |
| BMW F650GS Twin，2010 | 双缸 | 1.83 | 3.03 | 0.57 |
| Kawasaki ZXR400，1996 | 直列四缸 | 3.20 | 4.84 | 1.19 |
| Honda VFR800，2002 | V4 | 1.94 | 2.34 | 0.65 |

单位均为m/s²，来源[19]表4、5。车把为三轴频率加权后左右手结果的平均；座垫是垂向频率加权RMS，评价方法不同，不能跨列直接比较不适程度。Twin实际排量798 cc，且样车改过车把、加厚座垫，不能按名字“650”当成严格同排量对照。[22]

同一研究的项目页报告，同车换骑手的手臂结果相对基准可变化−17%至+16%；同车同骑手重复测量约±7%。[20] 这是该研究的观察范围，不是每个点都适用的置信区间，也不是独立新增样本。图6因此没有把±7%画成通用误差条。

### 2022年70 cc单缸的车把隔振实验

| 方案 | 论文均值 m/s² | 相对原车降低，本文计算 |
| --- | ---: | ---: |
| 原车 | 8.276 | — |
| A | 5.823 | 29.6% |
| B | 5.398 | 34.8% |
| C | 6.135 | 25.9% |
| D | 4.082 | 50.7% |

来源[21]表3。约3,000–3,600 rpm、50–60 km/h的区间平均，按手部y、z两方向计算；不能与上一表的三轴值混排。改善幅度取决于这辆样车、橡胶参数和测试区间，不能推广为所有橡胶车把的收益。

</details>

<details>
<summary>计算关系：BMEP、活塞速度、齿比与做功时序</summary>

### 平均扭矩与转速

四冲程一循环转两圈，做功 $W=4\pi T$；定义 $\mathrm{BMEP}=W/V_d$，于是：

{% raw %}<div>$$
\begin{aligned}
T&amp;=\frac{\mathrm{BMEP}\,V_d}{4\pi} \\
\mathrm{BMEP}\;(\mathrm{bar})&amp;=\frac{40\pi T\;(\mathrm{N\,m})}{V_d\;(\mathrm{cc})}
\end{aligned}
$$</div>{% endraw %}

这是输出端等效平均压力，不是缸内瞬时峰值压力。平均活塞速度为 $\bar v_p=2Sn/60$，其中行程 $S$ 用m。功率峰值处的扭矩由 $T=60000P/(2\pi n)$ 反算。

| 2024车型 | 峰值扭矩处BMEP bar | 功率峰值处扭矩 N·m | 占峰值扭矩 | 功率峰值处平均活塞速度 m/s |
| --- | ---: | ---: | ---: | ---: |
| 698 Mono | 12.01 | 55.83 | 88.6% | 20.28 |
| MT-07 | 12.22 | 58.93 | 88.0% | 20.01 |
| Trident 660 | 12.19 | 55.90 | 87.3% | 17.46 |
| CB650R | 12.20 | 55.70 | 88.4% | 18.40 |

399 cc案例中，Ninja 400和ZX-4RR的对应活塞速度为17.27与18.90 m/s，功率峰值处扭矩为31.89与37.54 N·m。

若固定总排量，假定气缸几何相似，则缸径、行程随 $N^{-1/3}$ 缩小；相同平均活塞速度下，允许转速随 $N^{1/3}$ 增加。一缸到四缸的比例为 $4^{1/3}\approx1.587$。这是几何缩放模型，不是实车转速预测。气缸顶面总面积也按 $N^{1/3}$ 缩放，但它不等于真实气门流通面积或充气效率。连杆比、活塞加速度、摩擦与配气限制也没有被这个简化模型覆盖。[6][10]

### 传动比与后轮牵引力

离合器接合、忽略轮胎滑移的准稳态下：

{% raw %}<div>$$
\begin{aligned}
F_{\mathrm{drive}}&amp;=\frac{\eta T_eG}{r} \\
n&amp;=\frac{60vG}{2\pi r} \\
F_{\mathrm{drive}}&amp;=\frac{P_{\mathrm{wheel}}}{v}
\end{aligned}
$$</div>{% endraw %}

$G$为初级减速、当前挡位和终传动比的乘积；$r$为有效滚动半径，$v$用m/s，$\eta$为传动效率。最后一式用于 $v>0$ 的行驶状态，不能在零车速推出无限大的起步力。

实际加速度近似 $a=(F_{\mathrm{drive}}-F_{\mathrm{resistance}})/m_{\mathrm{effective}}$，要减风阻、滚阻、坡度阻力，并计入旋转惯量。低挡还可能受到附着、抬头限制。

理想加速换挡点在相邻挡位牵引力曲线交点附近，并受限转、换挡耗时、牵引力控制与操作影响。没有完整曲线和齿比，不能由峰值扭矩转速推算各车最佳换挡点。

698六挡估算采用：初级1.968，六挡26/25，终传动42/15，故 $G=5.730816$；后胎160/60 ZR17按标称尺寸得到几何半径0.3119 m。[2] 80、100、120 km/h对应约3,900、4,870、5,850 rpm。忽略轮胎变形和滑移，不是仪表或GPS实测。

### 响应与时序

空挡升转近似满足 $J_{\mathrm{eq}}\,d\omega/dt=T_{\mathrm{combustion}}-T_{\mathrm{loss}}-T_{\mathrm{load}}$。惯量包括活塞、连杆、曲轴、飞轮和离合器等；少缸并不保证总惯量低，上路后车辆质量又经传动折算为负载。全油门测功曲线也不能替代油门阶跃响应测试。

四冲程每秒平均做功事件数为 $f_{\mathrm{events}}=Nn/120$。在4,000 rpm时：

| 构型 | 每秒事件数 | 相邻间隔 ms |
| --- | ---: | --- |
| 单缸 | 33.3 | 30 |
| 360°并列双缸 | 66.7 | 15 / 15 |
| 180°并列双缸 | 66.7 | 7.5 / 22.5 |
| 270°并列双缸 | 66.7 | 11.25 / 18.75 |
| 均匀点火三缸 | 100.0 | 10 |
| 均匀点火四缸 | 133.3 | 7.5 |

图4以事件起点作理想化标记，不表示有限燃烧持续时间、点火提前角或瞬时扭矩幅值。单缸此时的事件频率33.3 Hz、曲轴一阶66.7 Hz、二阶133.3 Hz是不同概念；整车频谱还包含传动、共振和路面输入。

Yamaha对2004 YZR-M1 crossplane开发的解释，关注降低惯性扭矩对输出的干扰，不均匀点火是曲轴方案的结果之一。[16] 这是厂商的设计动机说明，不能转换成所有270°双缸的抓地力增益百分比或排名。

</details>

<details>
<summary>平衡、暴露时间，以及怎样设计更有说服力的测试</summary>

往复机构前两阶惯性力近似：[17][18]

{% raw %}<div>$$
F\approx mr\omega^2\left(\cos\theta+\frac{r}{l}\cos2\theta\right)
$$</div>{% endraw %}

这里 $m$为等效往复质量，$r$为曲柄半径，$l$为连杆长度；本式的 $r$ 与传动公式中的轮胎半径是不同量。同一机构从4,000到6,000 rpm，这部分激励幅值按平方关系增至2.25倍；经过整车传递后，手部响应并不必然同样增大2.25倍。

理想同尺寸并列双缸中，180°方案可抵消一阶合力，仍有摇摆力偶和二阶合力；270°方案可抵消二阶合力，仍须处理一阶力与力偶。常规平面曲轴直列四缸仍有二阶合力。[17][18][26] 这些结论不能套用到所有V型、水平对置或特殊曲轴。

手臂加权加速度恒定时，日暴露量 $A(8)=a_{hv}\sqrt{T/(8\,\mathrm h)}$。多工况按加速度平方乘时间累加。[24][25] 代入 8.276 和 4.082，后者达到同一暴露量所需的时间是前者的 $(8.276/4.082)^2\approx4.11$ 倍。

有个数我没对上。用英国 HSE 的职业暴露行动值 2.5 m/s² 和表 3 的 4.082 算，$480\times(2.5/4.082)^2$ 约为 180 分钟，论文里写的是约 197 分钟。[21][24] 这里拿两轴的区间均值核算公式，缺了正式评估所需的三轴数据。两个时间都不能拿来当个人安全骑行时长。

要把几种影响分开测，我会这样安排试验。

- **发动机输出：**固定年款、地区版本、燃料和改装，记录测功机、校准、修正方法、挡位、胎压、温度、升速率与电子模式。每车多次重复，公开逐点数据，区分惯性升速与固定转速负载试验。
- **道路性能：**分别测试最高挡再加速、允许降挡再加速和静止起步。固定骑手与载荷，双向测试减小风和坡度影响；相应速度试验应在合法、封闭且适当防护的环境中进行。
- **人体振动：**同步记录车把、脚踏、座垫的三轴加速度，以及车速、挡位、转速。重复路线、轮换骑手、平衡顺序，分开分析发动机阶次与路面输入，使用手臂和全身各自的评价方法。

比较两辆具体的车，配对试验就有价值。要分离缸数的影响，每种缸数得选多个车型，每款还得有多辆样车。传感器采上一百万个点，车也还是那一辆。

</details>

<span id="参考文献与数据定位"></span>

## 参考文献与图片来源

资料截至 2026 年 11 月 2 日，车型年份见各条。

1. <span class="ref-anchor" id="ref-1"></span>Christian Cavaciuti / Dueruote. *Naked medie: l'era della BIODIVERSITÀ*，网页更新2021-08-19，纸刊测试见2021年4月号。[原始同场测试](https://www.dueruote.it/prove/prove-redazione/2021/honda-cb650r-triumph-trident-660-yamaha-mt-07-la-prova.html)。定位“Prestazioni → Rilevamenti”：0–130、0–400 m、最高挡80–130，以及“PESO → In ordine di marcia e serbatoio pieno”。正文与参数区有个别不一致，本文不混取。

2. <span class="ref-anchor" id="ref-2"></span>Ducati. *Hypermotard 698 Mono MY2024 Brochure*。[官方PDF](https://assets.ctfassets.net/x7j9qwvpvr5s/2uv5IzqlzeyafN6OfO7ejj/a70f40d80ac880cbc2b96f98669dd52f/Hypermotard_698_Mono_MY_2024_Brochure_ENG.pdf)。主要定位印刷第38–39页技术表（PDF第20页跨页）：排量、缸径行程、功率扭矩、质量、油耗、齿比和轮胎。151 kg为不含燃油湿重。

3. <span class="ref-anchor" id="ref-3"></span>Yamaha Motor Europe. *2024 MT-07 / MT07A Factsheet*。[官方PDF](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/MT07A/Factsheets/2024-MT07A_en-GB.pdf)。定位 Engine、Dimensions；[同年官方备用版本](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/MT07A/Factsheets/2024-MT07A_sr-Latn-RS.pdf)。用于2024年发动机、质量、油箱及油耗。

4. <span class="ref-anchor" id="ref-4"></span>Triumph Motorcycles. *Triumph Unveils Trident 660 Special Edition*，2024。[官方媒体资料](https://triumph-mediakits.com/en/news-articles/triumph-unveils-trident-660-special-edition.html)。定位 Specification、Consumption and Emissions。本文采用 Triple Tribute 的60 kW取整值、64 N·m、189 kg及4.7 L/100 km。

5. <span class="ref-anchor" id="ref-5"></span>Honda Motor Europe. *24YM Honda CB650R*，2023发布、2024车型年。[英文资料](https://hondanews.eu/eu/en/motorcycles/media/pressreleases/457025/24ym-honda-cb650r)；[葡萄牙语官方完整参数](https://hondanews.eu/pt/pt/motorcycles/media/pressreleases/459620/honda-cb650r-24ym)。英文页面存在访问限制，以同车型年葡语页核对。采用普通离合版205 kg，不是 E-Clutch 的207 kg。

6. <span class="ref-anchor" id="ref-6"></span>Wai Cheng / MIT OpenCourseWare. *2.61 Internal Combustion Engines, Lecture 2: Engine operating characteristics*，2017。[讲义PDF](https://ocw.mit.edu/courses/2-61-internal-combustion-engines-spring-2017/cf3aaf55ae71710c9bfd3056515b9b67_MIT2_61S17_lec2.pdf)。PDF第1、3页涉及道路负载、齿比、车速与发动机转速、BMEP。文中牵引力算例由功率和力学关系自行推导。

7. <span class="ref-anchor" id="ref-7"></span>Kawasaki Europe / Česká Republika. *Ninja 400 MY2023: Specifications*。[官方参数](https://www.kawasaki.cz/cs/products/Supersport___Sport/2023/Ninja_400/specifications?Uid=0898C1BYX1hYC14MXVkKXFxZW1AKDVwKXl8MC1AMUV4LX18)。定位 Motor、Výkon & Převodovka、Rám & Rozměry；采用欧规37 N·m，未混入其他年份38 N·m的数据。

8. <span class="ref-anchor" id="ref-8"></span>Kawasaki Europe / Česká Republika. *Ninja ZX-4RR MY2024: Specifications*。[官方参数](https://www.kawasaki.cz/cs/products/Supersport___Sport/2024/Ninja_ZX-4RR/specifications?Uid=0898WApeXgpYCg1fWwsLXAxfXlFcUAtZCgtYX1lfWwxRUF8)。用于399 cc、57×39.1 mm、57 kW、39 N·m、189 kg。RAM air 口径另见[2024官方产品册](https://www.kawasaki.eu/content/dam/europe/master/pdf-files/brochures/Kawasaki_Brochure_FullLine_2024.pdf)的 ZX-4RR 技术页，区分57.0与58.7 kW。

9. <span class="ref-anchor" id="ref-9"></span>Evan Allen / Cycle World. *How Much Power Does the 2023 Kawasaki Ninja ZX-4RR Make?*，2024-02-01。[原始轮上测功](https://www.cycleworld.com/bikes/kawasaki-ninja-zx-4rr-dyno-test-2023/)。Dynojet 250i，56.3 hp @ 11,700 rpm、25.8 lb·ft @ 11,300 rpm；本文只用于展示地区版本和测量位置不能混用。

10. <span class="ref-anchor" id="ref-10"></span>Wai Cheng / MIT OpenCourseWare. *Lecture 8: Intake and exhaust processes*，2017。[讲义PDF](https://ocw.mit.edu/courses/2-61-internal-combustion-engines-spring-2017/6ec38b3fc5493e328115e0a49a565f35_MIT2_61S17_lec8.pdf)。PDF第1页为气门关闭时刻与转速取舍，第4–6页涉及流动损失、惯性充气、调谐、回流等。

11. <span class="ref-anchor" id="ref-11"></span>Ducati. *Superquadro Mono*。[官方发动机技术页](https://www.ducati.com/ww/en/company/innovation/engines/superquadro-mono)及[加拿大站技术说明](https://www.ducati.com/ca/en/company/product-innovation/engines/superquadro-mono)。用于钛进气门与 Desmodromic 配气、平衡轴、3,000 rpm 的 70% 扭矩及 4,500–10,250 rpm 的 80% 区间。区间百分比与平衡效果取自厂商说明，人体振动数据见 [19]–[21]。

12. <span class="ref-anchor" id="ref-12"></span>Triumph Motorcycles. *2024 Daytona 660*。[官方媒体技术包](https://triumph-mediakits.com/en/all-motorcycles/roadsters/2024-daytona-660.html)。定位 Engine and Transmission、Thrilling Sports Performance、Rider-Focused Technology。采用本页70 kW、69 N·m及转速，不混用其他页面69.8 kW的取整口径；发布文字百分比与表值复算差异见原始数据附录。

13. <span class="ref-anchor" id="ref-13"></span>Cycle World. *2023 Yamaha MT-07 Buyer's Guide*。[原始测试媒体对其测功结果的回引](https://www.cycleworld.com/yamaha/mt-07-2023/)。定位 Powertrain: Engine, Transmission, and Performance，67 hp @ 8,700 rpm、46.3 lb·ft @ 6,250 rpm。该页回顾2021更新后的 CP2，本文不把指南年份当成独立新增测试年份。

14. <span class="ref-anchor" id="ref-14"></span>Michael Gilbert / Cycle World. *How Much Power Does the 2021 Triumph Trident 660 Make?*，2021-06-21。[原始测功](https://www.cycleworld.com/story/bikes/how-much-power-does-the-2021-triumph-trident-660-make/)。Dynojet 250i；72.05 hp、42.85 lb·ft；正文说明约3,500 rpm起达到90%以上峰值扭矩。本文未从图像猜读逐点数据。

15. <span class="ref-anchor" id="ref-15"></span>Michael Gilbert / Cycle World. *How Much Power Does the 2021 Honda CB650R Make?*，2021-07-21。[原始测功](https://www.cycleworld.com/story/bikes/2021-honda-cb650r-dyno-test/)。Dynojet 250i；81.90 hp、42.97 lb·ft及各自峰值转速。

16. <span class="ref-anchor" id="ref-16"></span>Yamaha Motor. *Challenges Carving Our Name into Racing History — 2000s*。[厂商工程历史说明](https://global.yamaha-motor.com/race/wgp-60th/history/2000.html)。定位2004年 YZR-M1 的 crossplane 曲轴与 inertial torque 讨论。采用其设计动机解释，不将赛车成绩作为单一结构的因果证据。

17. <span class="ref-anchor" id="ref-17"></span>Tony Foale. *Some science of balance*，2007。[作者技术文章PDF](https://motochassis.com/Articles/EngineBalance/EngineBalance.pdf)。用于惯性力、扭矩脉动、曲轴相位与摇摆力偶的区分。

18. <span class="ref-anchor" id="ref-18"></span>C.-J. Kim. *Location of unbalance mass and supporting bearing for different type of balance shaft module*，Mechanical Sciences 9，259–266，2018。[论文](https://ms.copernicus.org/articles/9/259/2018/index.html)；[DOI: 10.5194/ms-9-259-2018](https://doi.org/10.5194/ms-9-259-2018)。主要参见§2.1；本文使用前两阶惯性力近似，不使用更高阶展开项。

19. <span class="ref-anchor" id="ref-19"></span>J. Adamek; M. Schröter. *Humanschwingungen an Motorrädern bei unterschiedlichen Fahrzuständen / Human Vibration on Motorcycles at Different Driving Conditions*，VDI-Berichte 2277，179–198，2016，ISBN 978-3-18-092277-5。[作者机构公开PDF](https://www.hs-osnabrueck.de/fileadmin/HSOS/Homepages/Motorradhumanschwingungen/Humanschwingungen-an-Motorraedern-Adamek-VDI-Humanschwingungen_2016.pdf)。本文取表4、5，分别位于PDF第11、12页；完整研究另有车型、速度和脚踏等数据，不能将本文选表视作完整数据库。

20. <span class="ref-anchor" id="ref-20"></span>Hochschule Osnabrück. *Motorrad-Humanschwingungen*。[研究项目页](https://www.hs-osnabrueck.de/motorrad-humanschwingungen/)。定位 Fahrer/in-Einfluss、Reproduzierbarkeit und Sensorposition。骑手影响及重复性范围属于[19]同一研究，不另计样本。

21. <span class="ref-anchor" id="ref-21"></span>N. M. Usamah; A. Z. Ahmad Mazlan; Z. M. Ripin. *Investigation of Motorcycle Handle Vibration Attenuation Using a Suspended Handlebar With Different Rubber Mount Characteristics*，International Journal of Acoustics and Vibration 27(3)，276–284，2022。[DOI: 10.20855/ijav.2022.27.31872](https://doi.org/10.20855/ijav.2022.27.31872)；[全文PDF](https://www.iiav.org/ijav/content/volumes/27_2022_443331648541588/vol_3/1872_fullpaper_239811664189229.pdf)。§3说明样车，§4.6及期刊第282页表3为巡航区间均值与方向口径；暴露时间差异见折叠附录。

22. <span class="ref-anchor" id="ref-22"></span>BMW Group. *BMW Special Models “30 Years GS”*，2010。[官方技术资料PDF](https://www.press.bmwgroup.com/canada/article/attachment/T0080354EN/120675)。用于确认 F650GS Twin 的798 cc实际排量；[2000年 F650GS 官方资料](https://www.press.bmwgroup.com/canada/article/detail/T0032214EN/bmw-introduces-new-f-650-gs?language=en)核对旧单缸身份。

23. <span class="ref-anchor" id="ref-23"></span>Wai Cheng / MIT OpenCourseWare. *Lecture 19: Engine friction and tribology*，2017。[讲义PDF](https://ocw.mit.edu/courses/2-61-internal-combustion-engines-spring-2017/ad971a51c4a7f2db8a20f9570c870f0d_MIT2_61S17_lec19.pdf)。PDF第1–2页为损失定义及构成，第4页为泵气与负载关系。本文不据汽车示例估算摩托车油耗百分比。

24. <span class="ref-anchor" id="ref-24"></span>UK Health and Safety Executive. *The hand-arm vibration exposure calculator*。[方法说明](https://www.hse.gov.uk/vibration/hav/calculator-guide.htm)。用于 $A(8)$ 与时间换算。职业暴露管理指标不等于个人舒适度或安全骑行时长。

25. <span class="ref-anchor" id="ref-25"></span>UK Health and Safety Executive. *Hand-arm vibration: The Control of Vibration at Work Regulations 2005, L140*。[指导文件PDF](https://www.hse.gov.uk/pubns/priced/l140.pdf)。用于三轴、频率加权和多工况日暴露的计算方法；本文没有声称审阅付费 ISO 标准全文。

26. <span class="ref-anchor" id="ref-26"></span>C. Hubmann; W. Schoeffmann; H. Friedl; B. Graf. *360° vs. 270° vs. 180°: The Difference of Balancing a 2 Cylinder Inline Engine: Design, Simulation, Comparative Measurements*，SAE Technical Paper 2012-32-0106，2012。[DOI](https://doi.org/10.4271/2012-32-0106)；[SAE公开摘要](https://saemobilus.sae.org/papers/360-vs-270-vs-180-difference-balancing-a-2-cylinder-inline-engine-design-simulation-comparative-measurements-2012-32-0106)。本稿依据摘要核对构型差异，未取得全文实验数据，不引用其未公开数值。
