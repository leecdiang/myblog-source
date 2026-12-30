---
title: 性能模型的形式与硬件落点：Roofline、Amdahl、CPI 与存储层次
date: 2026-11-06 17:30:00
lang: zh-CN
categories: Silicon & Circuits
tags:
  - 计算机体系结构
  - 性能分析
  - Roofline
  - GPU
etoc: true
mathjax: true
published: true
description: "算力翻倍，程序能快多少？内存带宽没用满，加深队列有用吗？可以在文中的五个交互图里改参数试试。"
keywords: Roofline, Amdahl 定律, CPU 时间方程, AMAT, Little 定律, 计算机体系结构
---

{% note primary %}
试试[第 5 个面板](#memory-lab)。持续带宽设成了 200 GB/s，算出来却只有 41 GB/s。先别动带宽那个滑块，看看能不能把它用满。五个面板都用假设参数。
{% endnote %}

<!-- more -->

## 1. 性能度量与模型分解

一次请求取 64 B，最多同时挂 64 个请求，在途的数据只有 4096 B。假设往返固定花 100 ns，每完成一笔就立刻补一笔，平均下来最多也就 4096 B / 100 ns = 40.96 GB/s。

把「在途请求」从 64 调到 312，再加 1。两次利用率都显示 100%，带宽却从 199.7 变成了 200.0 GB/s。第 6 节再算为什么刚好要第 313 个位置。

上面拿传输的字节数除以时间，算的是带宽。把分子换成浮点运算次数，就有了以 FLOP/s 为单位的计算吞吐率。一般地，设工作量为 $W$，完成时间为 $T$，平均吞吐率为 $P = W/T$。比较两个实现时，我会先对一下工作量，再看启动和传输有没有一起计时。

硬件的峰值吞吐通常写成每周期可完成的操作数与时钟频率的乘积。对一类指令：

$$P_{\text{peak}} = N_{\text{lanes}} \times O_{\text{lane/cycle}} \times f$$

其中，$N_{\text{lanes}}$ 为并行执行通道数，$O_{\text{lane/cycle}}$ 为每通道每周期完成的操作数，$f$ 为时钟频率。该乘积描述执行资源的理论吞吐，尚未纳入指令供给、操作数就绪时间和真实数据依赖的限制。

表 1 里，我把每个模型要算的量和芯片上能找到的部件放在了一起。

| 模型 | 主要问题 | 典型单位 | 结构对应 |
|---|---|---|---|
| Roofline | 计算吞吐还是数据搬运限制性能 | FLOP/s、Byte/s、FLOP/Byte | 向量/FMA 单元、缓存、DRAM |
| Amdahl | 局部加速对整体时间的回报 | 无量纲加速比 | 核数、专用单元、串行路径 |
| CPU 时间方程 | 指令、周期与频率如何累积 | cycle、指令、秒 | 前端、调度器、执行端口、缓存 |
| AMAT | 一次访存的平均代价 | ns、cycle | L1/L2/LLC、TLB、内存控制器 |
| BDP / Little | 维持吞吐需要多少在途工作 | Byte、request、秒 | MSHR、load/store queue、NoC credit |

## 2. Roofline 模型

[Roofline 模型](https://doi.org/10.1145/1498765.1498785)将计算吞吐和访存带宽表示为同一坐标系中的两条上界。设工作负载完成 $W$ 次浮点运算，并从某一内存层级搬运 $Q$ 字节，则运算强度定义为：

$$I = \frac{W}{Q}$$

可达到的吞吐 $P$ 受计算峰值与带宽共同约束：

$$P_{\text{attainable}} \le \min\left(P_{\text{peak}}, I B\right)$$

其中 $B$ 为该内存层级的持续带宽。两条上界的交点称为 ridge point：

$$I_{\mathrm{ridge}} = \frac{P_{\text{peak}}}{B}$$

在折点左边，$I < I_{\mathrm{ridge}}$，带宽给出的上界更低。在折点右边，$I > I_{\mathrm{ridge}}$，计算峰值更低。两边都按稳态估算。

下面把峰值算力从 1 拖到 2 TFLOP/s，带宽和运算强度都不动。图上的圆点能跟到 2 吗？

{% raw %}
<div class="v-figure arch-lab" id="roofline-lab">
  <div class="arch-lab-head"><div><p class="arch-kicker">INTERACTIVE MODEL · 01</p><p class="arch-title">Roofline 实验台</p><p>调节峰值算力、带宽和运算强度，观察受限上界与 ridge point 如何变化。</p></div><button type="button" class="arch-reset" data-reset="roofline">恢复示例值</button></div>
  <div class="arch-controls">
    <label>峰值算力 <output id="rf-peak-out">1.0 TFLOP/s</output><input id="rf-peak" type="range" min="0.2" max="4" step="0.1" value="1" aria-label="峰值算力，TFLOP 每秒"></label>
    <label>持续带宽 <output id="rf-bw-out">200 GB/s</output><input id="rf-bw" type="range" min="25" max="800" step="5" value="200" aria-label="持续带宽，GB 每秒"></label>
    <label>运算强度 <output id="rf-int-out">8 FLOP/Byte</output><input id="rf-int" type="range" min="0.25" max="64" step="0.25" value="8" aria-label="运算强度，FLOP 每 Byte"></label>
  </div>
  <p class="v-scroll-hint">左右滑动查看完整图表，聚焦后也可用方向键。</p>
  <div class="arch-plot-wrap" tabindex="0"><svg id="rf-plot" viewBox="0 0 720 330" role="img" aria-label="Roofline 性能模型交互图"><g class="rf-grid"><path d="M75 40V270H680M75 226.783H680M75 155.000H680M75 83.217H680"/></g><path id="rf-band" class="rf-band" d="M75 270 L75 198.217 L401.846 104.826 L401.846 270 Z"/><path id="rf-roof" class="rf-roof" d="M75 198.217 L401.846 104.826 L680 104.826"/><line id="rf-ridge" class="rf-ridge" y1="40" y2="270" x1="401.846" x2="401.846"/><circle id="rf-dot" r="7" cx="453.125" cy="104.826"/><text x="375" y="318" text-anchor="middle">运算强度（FLOP/Byte，对数刻度）</text><text transform="translate(20 160) rotate(-90)" text-anchor="middle">吞吐上界（TFLOP/s，对数刻度）</text><text x="75" y="292" text-anchor="middle">0.25</text><text x="226" y="292" text-anchor="middle">1</text><text x="378" y="292" text-anchor="middle">4</text><text x="529" y="292" text-anchor="middle">16</text><text x="680" y="292" text-anchor="middle">64</text><text id="rf-ridge-label" x="401.846" y="23" text-anchor="middle">ridge 5.0 FLOP/Byte</text><text id="rf-point-label" x="463.125" y="92.826" stroke="var(--surface-card)" stroke-width="4" paint-order="stroke">1.00 TFLOP/s 上界</text><text x="30" y="274.000">0.005</text><text x="30" y="230.783">0.02</text><text x="30" y="159.000">0.2</text><text x="30" y="87.217">2</text></svg></div>
  <p class="arch-result" id="rf-result" aria-live="polite">当前工作负载的 Roofline 上界约为 1.00 TFLOP/s，受计算峰值限制。ridge point ≈ 5.0 FLOP/Byte。</p>
  <p class="v-caption">圆点标出当前上界，竖虚线标出折点。调节峰值算力时，留意折点和圆点的相对位置。</p>
</div>
{% endraw %}

圆点停在了 1.6 TFLOP/s。每秒搬 200 GB，每搬 1 B 做 8 次浮点运算，正好是 1600 GFLOP/s。这时候再加计算单元，水平线还会往上走，圆点不动了。

现在把运算强度调到 10 FLOP/Byte。折点就在这里，圆点刚好够到 2 TFLOP/s。写程序时能让圆点往右走的办法之一，就是把刚搬来的数据多用几次。

### 2.1 硬件对应

表 2 列出了三个模型参数在硬件中的对应资源。

| 模型参数 | 结构对应 | 主要影响因素 |
|---|---|---|
| $P_{\text{peak}}$ | 向量/FMA 管线、SIMT 管线、矩阵单元 | 数据类型、指令组合、执行单元数量、频率 |
| $B$ | L1/L2/LLC、片上 SRAM、HBM/DDR | 命中率、访问合并、读写比例、竞争访问 |
| $I$ | 算法与数据布局 | 分块、复用距离、工作集大小、访存粒度 |

同一矩阵单元算 FP16、BF16 和 FP32 时，吞吐可能不同。即使精度相同，也得看代码用了哪种指令。[矩阵乘法那篇](/2026/11/03/gemm-languages-to-architecture/)里，A100 的常规 FP64 和 Tensor Core FP64 就得画两条不同的水平线。

带宽也得按实际访问方式来量。读写比例、并发竞争会影响持续带宽，缓存命中和访问合并又会改变流向下一级的字节数。GEMM 把矩阵块留在缓存或片上 SRAM 里多用几次，矩阵大小没变，穿过 DRAM 接口的字节数却可能少了。算 DRAM 这一层的运算强度，分母要用后者。

下面点一下 BDP / Little，看看开头那 64 个请求可能在哪儿排队。

{% raw %}
<div class="v-figure arch-map v-chart-scroll"><div class="arch-map-picker" role="group" aria-label="选择公式查看芯片落点"><button type="button" data-map="roofline" aria-pressed="true">Roofline</button><button type="button" data-map="amdahl" aria-pressed="false">Amdahl</button><button type="button" data-map="cpi" aria-pressed="false">CPI</button><button type="button" data-map="bdp" aria-pressed="false">BDP / Little</button></div><p class="arch-map-note" id="map-note">Roofline：计算单元、缓存与内存带宽共同决定屋顶。</p><p class="v-scroll-hint">左右滑动查看完整芯片结构图；键盘聚焦后可用方向键。</p><div class="v-chart-viewport" tabindex="0" role="region" aria-label="可横向滚动的芯片结构图"><svg viewBox="0 0 900 470" role="img" aria-label="性能模型与芯片功能块的对应关系"><text x="26" y="30" font-size="20" class="v-ink">同一颗芯片，四种限制同时存在</text><text x="26" y="52" font-size="12" class="v-sub">这些公式各自指向不同的资源与等待来源。</text><rect x="48" y="72" width="804" height="330" rx="16" class="am-die"/><rect x="70" y="92" width="250" height="120" rx="10" class="am-block am-cpu"/><text x="86" y="114" font-size="13" class="v-ink">CPU cluster</text><rect x="86" y="126" width="46" height="42" rx="4" class="am-core"/><rect x="140" y="126" width="46" height="42" rx="4" class="am-core"/><rect x="194" y="126" width="46" height="42" rx="4" class="am-core"/><rect x="248" y="126" width="46" height="42" rx="4" class="am-core"/><text x="86" y="196" font-size="11" class="am-tag">Amdahl · CPI · 分支与依赖</text><rect x="338" y="92" width="250" height="120" rx="10" class="am-block am-gpu"/><text x="354" y="114" font-size="13" class="v-ink">GPU / SIMT</text><rect x="354" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="386" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="418" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="450" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="482" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="514" y="128" width="24" height="24" rx="3" class="am-core"/><rect x="354" y="160" width="24" height="24" rx="3" class="am-core"/><rect x="386" y="160" width="24" height="24" rx="3" class="am-core"/><rect x="418" y="160" width="24" height="24" rx="3" class="am-core"/><rect x="450" y="160" width="24" height="24" rx="3" class="am-core"/><rect x="482" y="160" width="24" height="24" rx="3" class="am-core"/><rect x="514" y="160" width="24" height="24" rx="3" class="am-core"/><text x="354" y="196" font-size="11" class="am-tag">Roofline · 并行度 · 占用率</text><rect x="606" y="92" width="228" height="120" rx="10" class="am-block am-matrix"/><text x="622" y="114" font-size="13" class="v-ink">Matrix / Vector</text><rect x="622" y="126" width="196" height="54" fill="none" stroke="var(--chart-amber)" stroke-width="1.1" opacity=".8"/><path d="M671 126V180M720 126V180M769 126V180M622 144H818M622 162H818" fill="none" stroke="var(--chart-amber)" stroke-width=".8" opacity=".55"/><text x="622" y="196" font-size="11" class="am-tag">P peak · 数据类型 · FMA</text><rect x="70" y="228" width="360" height="58" rx="8" class="am-block am-cache"/><text x="86" y="250" font-size="13" class="v-ink">L1 / L2 / 末级缓存</text><text x="86" y="270" font-size="11" class="v-sub">缓存命中会减少下一级的读流量</text><rect x="448" y="228" width="386" height="58" rx="8" class="am-block am-mem"/><text x="464" y="250" font-size="13" class="v-ink">内存控制器 · HBM / DDR PHY</text><text x="464" y="270" font-size="11" class="v-sub">持续带宽 B · 访存延迟 L · 读写比例</text><rect x="70" y="302" width="764" height="48" rx="8" class="am-block am-noc"/><text x="86" y="324" font-size="13" class="v-ink">片上互连 NoC</text><text x="196" y="324" font-size="11" class="v-sub">队列深度 / credit / 在途 flit</text><text x="650" y="324" font-size="11" class="am-tag">Little 定律 · BDP</text><text x="70" y="378" font-size="12" class="v-sub">主存读请求可能先受限于缓存的 MSHR，再受限于互连上的 credit。</text></svg></div><p class="v-caption">点按模型名称，查看相关的功能块。此图按功能分组，位置与面积均为示意。</p>
</div>
{% endraw %}

实测吞吐比 Roofline 图上的圆点低一大截时，我会先查有没有足够多的独立操作能同时执行，再看分支、指令前端、同步和布局转换的开销。这些都可能让执行单元空等。

## 3. 存储层次：多级 Roofline 与 AMAT

同一程序穿过 L1、L2、末级缓存与 HBM 边界的流量可能不同，各层也具有不同的容量、带宽与延迟。分析某一层级时，应同时采用该层的实际流量和持续带宽。对第 $\ell$ 层：

$$P_{\ell} \le \min\left(P_{\text{peak}}, I_{\ell} B_{\ell}\right)$$

对同一计算量 $W$，分别统计穿过各层边界的流量 $Q_{\ell}$，定义 $I_{\ell} = W/Q_{\ell}$。缓存复用使下层流量减少，各层的横坐标也随之不同；整体吞吐上界取所有层级约束与计算峰值的最小值。[NERSC 的分层 Roofline 说明](https://docs.nersc.gov/tools/performance/roofline/)采用了这种按层级统计流量的方法。

下面固定算 1 GFLOP，换三种访存方式。「流式访问」假设四层流量相同。「LLC 复用」让 HBM 流量降为 L1 的 1/16。「L2 分块」让 LLC 与 HBM 流量分别降为 L1 的 1/8、1/64。图上的四个点各用各的横坐标，先不考虑容量、写回、预取及访存重叠。

{% raw %}
<div class="v-figure arch-lab" id="multi-roofline-lab">
  <div class="arch-lab-head"><div><p class="arch-kicker">INTERACTIVE MODEL · 02</p><p class="arch-title">多级 Roofline：同一负载，四层屋顶</p><p>选择复用预设，比较各层流量与吞吐上界；点击层级可高亮对应屋顶。</p></div></div>
  <div class="arch-controls arch-controls--two">
    <label>峰值算力 <output id="ml-peak-out">8.0 TFLOP/s</output><input id="ml-peak" type="range" min="1" max="16" step="0.5" value="8" aria-label="峰值算力，TFLOP 每秒"></label>
    <label>L1 运算强度 <output id="ml-int-out">8 FLOP/Byte</output><input id="ml-int" type="range" min="0.25" max="128" step="0.25" value="8" aria-label="L1 运算强度，FLOP 每 Byte"></label>
  </div>
  <label class="arch-preset">流量预设 <select id="ml-preset"><option value="stream">流式访问 · 各层流量相同</option><option value="llc">LLC 复用 · HBM 流量 ÷16</option><option value="l2">L2 分块 · LLC ÷8，HBM ÷64</option></select></label>
  <div class="arch-levels" role="group" aria-label="选择内存层级">
    <button type="button" data-level="l1" aria-pressed="false">L1 · 2000 GB/s</button>
    <button type="button" data-level="l2" aria-pressed="false">L2 · 800 GB/s</button>
    <button type="button" data-level="llc" aria-pressed="false">LLC · 300 GB/s</button>
    <button type="button" data-level="hbm" aria-pressed="true">HBM · 100 GB/s</button>
  </div>
  <p class="v-scroll-hint">左右滑动查看完整图表，聚焦后也可用方向键。</p>
  <div class="arch-plot-wrap" tabindex="0"><svg id="ml-plot" viewBox="0 0 720 340" role="img" aria-label="多级 Roofline 交互图"><g class="ml-grid"><path d="M75 40V280H680M75 240.748H680M75 175.553H680M75 110.358H680M75 45.162H680"/></g><path id="ml-roof-l1" class="ml-roof ml-l1" d="M75 149.609 L235 71.106 L675 71.106"/><path id="ml-roof-l2" class="ml-roof ml-l2" d="M75 175.553 L287.877 71.106 L675 71.106"/><path id="ml-roof-llc" class="ml-roof ml-llc" d="M75 203.324 L344.479 71.106 L675 71.106"/><path id="ml-roof-hbm" class="ml-roof ml-hbm is-active" d="M75 234.430 L407.877 71.106 L675 71.106"/><circle id="ml-dot-l1" class="ml-dot ml-l1" r="4" cx="275" cy="71.106" aria-label="L1: I=8, 上界 8.00 TFLOP/s"/><circle id="ml-dot-l2" class="ml-dot ml-l2" r="4" cx="275" cy="77.424" aria-label="L2: I=8, 上界 6.40 TFLOP/s"/><circle id="ml-dot-llc" class="ml-dot ml-llc" r="4" cx="275" cy="105.195" aria-label="LLC: I=8, 上界 2.40 TFLOP/s"/><circle id="ml-dot-hbm" class="ml-dot ml-hbm" r="7" cx="275" cy="136.302" aria-label="HBM: I=8, 上界 0.800 TFLOP/s"/><text id="ml-point-label" x="285" y="159.302" stroke="var(--surface-card)" stroke-width="4" paint-order="stroke">HBM 0.800 TFLOP/s</text><text x="375" y="326" text-anchor="middle">运算强度（FLOP/Byte，对数刻度）</text><text transform="translate(20 170) rotate(-90)" text-anchor="middle">吞吐（TFLOP/s，对数刻度）</text><text x="75" y="300" text-anchor="middle">0.25</text><text x="195" y="300" text-anchor="middle">2</text><text x="315" y="300" text-anchor="middle">16</text><text x="435" y="300" text-anchor="middle">128</text><text x="555" y="300" text-anchor="middle">1024</text><text x="675" y="300" text-anchor="middle">8192</text><text x="30" y="284.000">0.005</text><text x="30" y="244.748">0.02</text><text x="30" y="179.553">0.2</text><text x="30" y="114.358">2</text><text x="30" y="49.162">20</text></svg></div>
  <div class="table-container"><table class="arch-flow-table v-booktabs"><caption>归一计算量 W = 1 GFLOP，流量采用十进制 MB</caption><thead><tr><th scope="col">层级</th><th scope="col">流量 Q（MB）</th><th scope="col">I（FLOP/Byte）</th><th scope="col">上界（TFLOP/s）</th></tr></thead><tbody id="ml-flows"><tr><th scope="row">L1</th><td>125.000</td><td>8.00</td><td>8.00</td></tr><tr><th scope="row">L2</th><td>125.000</td><td>8.00</td><td>6.40</td></tr><tr><th scope="row">LLC</th><td>125.000</td><td>8.00</td><td>2.40</td></tr><tr><th scope="row">HBM</th><td>125.000</td><td>8.00</td><td>0.800</td></tr></tbody></table></div>
  <p class="arch-result" id="ml-result" aria-live="polite">各层使用 I=W/Q，简化整体上界为 0.800 TFLOP/s，由 HBM 限制。当前假设各层流量相同，便于比较带宽上界。</p>
  <p class="v-caption">图左侧从上到下依次是 L1、L2、LLC、HBM 的带宽上界。保留默认算力和 L1 运算强度，切到「LLC 复用」。HBM 流量降到了原来的 1/16，这回是哪一层的上界最低？</p>
</div>
{% endraw %}

「流式访问」时，HBM 把上界压到了 0.8 TFLOP/s。切到「LLC 复用」，HBM 的带宽没变，按 HBM 流量算的运算强度从 8 涨到了 128 FLOP/Byte。现在最先碰到的是 LLC 的上界，300 GB/s × 8 FLOP/Byte = 2.4 TFLOP/s。

要算一次访存平均等多久，用平均访存时间（AMAT）。设命中时间为 $t_{\text{hit}}$，缺失率为 $m$，一次缺失的代价为 $t_{\text{miss}}$，则单级近似为：

$$AMAT = t_{\text{hit}} + m \times t_{\text{miss}}$$

多级缓存可以继续展开：

$$AMAT_{L1} = t_{L1} + m_{L1}\left(t_{L2} + m_{L2} t_{\text{mem}}\right)$$

式中的缺失率均为局部缺失率：$m_{L1}$ 以全部 L1 访问为分母，$m_{L2}$ 以到达 L2 的访问为分母。$t_{\text{miss}}$ 表示命中查询之外额外增加的平均代价；多级式中的 $t_{\text{mem}}$ 同样是在计入 L2 查询后额外增加的内存代价。

面板默认一次查询花 1 ns，5% 的访问还要多等 100 ns，平均下来是 6 ns。拿它乘访问次数去估计 CPU 停了多久，就容易算错。两个独立的 miss 可以同时等，直接相加会多算一遍重叠的时间。反过来，若这 100 ns 只量了空载延迟，忙起来还要排队，又会少算。

{% raw %}
<div class="v-figure arch-lab" id="amat-lab">
  <div class="arch-lab-head"><div><p class="arch-kicker">INTERACTIVE MODEL · 03</p><p class="arch-title">AMAT：一次访问的平均代价</p><p>调节命中时间、缺失率与缺失代价，观察平均访存时间由哪一项主导。</p></div></div>
  <div class="arch-controls arch-controls--three">
    <label>命中时间 <output id="amat-hit-val">1.0 ns</output><input id="amat-hit" type="range" min="0.5" max="5" step="0.1" value="1" aria-label="命中时间，纳秒"></label>
    <label>缺失率 <output id="amat-miss-val">5.0%</output><input id="amat-miss" type="range" min="0.001" max="0.2" step="0.001" value="0.05" aria-label="缺失率"></label>
    <label>缺失代价 <output id="amat-pen-val">100 ns</output><input id="amat-penalty" type="range" min="20" max="400" step="5" value="100" aria-label="缺失代价，纳秒"></label>
  </div>
  <div class="mem-bars" id="amat-bars">
    <div class="mem-bar-row"><span>命中时间</span><div class="mem-bar"><i id="amat-hit-bar"></i></div><b id="amat-hit-cost"></b></div>
    <div class="mem-bar-row"><span>缺失代价</span><div class="mem-bar mem-bar--alt"><i id="amat-miss-bar"></i></div><b id="amat-miss-cost"></b></div>
  </div>
  <p class="arch-result" id="amat-result" aria-live="polite"></p>
  <p class="v-caption">单级近似：AMAT = 命中时间 + 缺失率 × 缺失代价。真实多级缓存会把缺失代价继续展开为下一级的命中与缺失。</p>
</div>
{% endraw %}

提高命中率可能同时降低平均访问时间、减少下层流量，进而改变限制吞吐的层级。提高带宽则未必缩短单次访问延迟。

## 4. Amdahl 定律与扩展性

[Amdahl 定律](https://doi.org/10.1145/1465482.1465560)描述固定工作量下局部优化的整体回报。设原始运行时间中比例为 $s$ 的部分无法被该优化加速，其余 $1-s$ 获得 $k$ 倍加速，则整体加速比为：

$$S = \frac{1}{s + \frac{1-s}{k}}$$

当 $s > 0$ 且 $k \to \infty$ 时，$S \to 1/s$。试着把下面的不可加速部分保持在 20%，再把其余部分的加速倍数拖到头，看看总加速比能不能到 5。

{% raw %}
<div class="v-figure arch-lab" id="amdahl-lab">
  <div class="arch-lab-head"><div><p class="arch-kicker">INTERACTIVE MODEL · 04</p><p class="arch-title">Amdahl 加速收益</p><p>拖动串行时间比例与被优化部分的加速倍数。</p></div></div>
  <div class="arch-controls arch-controls--two">
    <label>不可加速部分 <output id="am-s-out">20%</output><input id="am-s" type="range" min="0" max="0.9" step="0.01" value="0.2" aria-label="不可加速部分的时间比例"></label>
    <label>其余部分加速倍数 <output id="am-k-out">4×</output><input id="am-k" type="range" min="1" max="32" step="0.5" value="4" aria-label="可加速部分的加速倍数"></label>
  </div>
  <div class="arch-amdahl-track" aria-hidden="true"><span id="am-serial"></span><span id="am-parallel"></span></div>
  <p class="arch-result" id="am-result" aria-live="polite"></p>
  <p class="v-caption">色条按优化前的时间分配。“串行部分”指这次优化省不掉的时间，哪怕那段代码开了很多线程。</p>
</div>
{% endraw %}

按默认的 4 倍算，原来跑 100 ms 的程序，20 ms 没动，80 ms 缩到 20 ms，合起来要 40 ms，整体加速比是 2.5。把滑块拖到 32 倍，那 20 ms 还在，总时间剩 22.5 ms，整体加速比也只有 4.44。

加 CPU 核数，锁竞争、同步、初始化和饱和的内存带宽都可能拖住进度。换更快的 GPU，主机准备、kernel launch 和数据传输也可能一毫秒都省不下来。换专用矩阵单元，还得看运算形状和数据类型能不能用上它。

要是总时间仍给 100 ms，多加处理器以后，能把问题做大多少？Gustafson 定律固定运行时间，让问题规模随处理器数 $k$ 增长。把并行运行时间记作 1，其中串行部分占 $s$，其余工作由 $k$ 个处理器均分。以单个处理器完成同样多的工作为基准，理想加速比为

$$S_{G} = s + k(1-s)$$

比如用 4 个处理器跑完，前 20 ms 串行，后 80 ms 四个处理器都在做事。按这个模型，换回单个处理器就要 20 + 4 × 80 = 340 ms，加速比为 3.4。两道题都写了 20%，Amdahl 用的是优化前的时间占比，这里用的是并行运行后的占比。

## 5. CPU 时间方程与 CPI

对一段程序，CPU 时间可以分解为动态指令数、平均每指令周期数和时钟周期：

$$T_{\text{CPU}} = IC \times CPI \times T_{\text{cycle}} = \frac{IC \times CPI}{f}$$

$IC$ 为动态执行的指令数，$CPI$ 为总周期数与 $IC$ 之比，$f$ 为时钟频率。CPI 由程序、输入与微架构共同决定，不能视为某颗 CPU 的固定属性。分支行为、缓存命中、依赖关系和可利用的指令级并行度，都会改变总周期数。

单独测一段访存，再单独测一段算术，把两段的每条指令平均周期数按指令数加权，能算出混在一起跑时的 CPI 吗？上面提到的两个 miss 可以重叠，等内存的时间里还可能做完了别的计算。要查这次到底停在哪儿，可以用性能计数器分别看前端供给、后端执行、分支和内存停顿。

在结构上，$IC \times CPI$ 对应动态指令经过前端与后端的执行过程：取指和译码提供操作，重命名与调度窗口选择就绪指令，执行端口完成运算，加载/存储单元与缓存提供数据。分支预测减少前端供给中断；乱序执行重叠独立操作，但不能消除真实数据依赖。

对加速器，单一 CPI 未必能够准确体现执行粒度。每周期完成的向量、矩阵 tile 或事务数，通常更适合描述其吞吐。

## 6. 延迟、带宽与并发

带宽描述单位时间的数据通过量，延迟描述一次传输或访问的等待时间，两者需要独立测量。目标吞吐为 $B$ Byte/s、往返延迟为 $L$ 秒时，维持满载所需的平均在途数据量为：

$$D_{\text{in-flight}} = B \times L$$

该乘积称为延迟-带宽积（Bandwidth-Delay Product, BDP）。例如持续带宽 200 GB/s、往返延迟 100 ns 时：

$$D = 200 \times 10^{9} \times 100 \times 10^{-9} = 20{,}000\;\text{Byte}$$

也就是 20.0 KB（约 19.5 KiB）。每笔搬 64 B，平均要有 20,000 / 64 = 312.5 笔在途。平均数可以有小数，硬件得同时容得下至少 313 笔请求。只留 312 个位置，最多装 19,968 B，对应 199.68 GB/s。面板把 99.84% 四舍五入成了 100%，这时其实还差 0.32 GB/s。

313 笔请求要占多少个队列项，得分层算。CPU 的加载队列（load queue）跟踪加载指令，缓存用 MSHR 跟踪尚未处理完的缺失。例如在 [gem5 的缓存模型](https://www.gem5.org/documentation/general_docs/memory_system/gem5_memory_system/)里，多条加载指令在等同一条缓存行，可以共用一个 MSHR。再往外，片上互连的缓冲区和 credit 限制在途的 flit。要给哪一级加容量，先得看哪一级在等空位。

[Little 定律](https://doi.org/10.1287/opre.9.3.383)给出更一般的稳态关系。设系统平均吞吐率为 $\lambda$，每个请求平均停留时间为 $W$，则系统内平均工作量为：

$$N = \lambda W$$

这里的 $W$ 是平均停留时间，单位为秒。以开头的内存事务为例，200 GB/s 除以 64 B，每秒要完成 31.25 亿笔请求。乘上 100 ns，平均在途请求数 $N$ 还是 312.5。这个关系说的是稳态平均值。

{% raw %}
<div class="v-figure arch-lab" id="memory-lab">
  <div class="arch-lab-head"><div><p class="arch-kicker">INTERACTIVE MODEL · 05</p><p class="arch-title">在途请求够不够？</p><p>调节带宽、延迟、在途请求数与每次请求的大小，观察结构容量如何限制可达带宽。</p></div></div>
  <div class="arch-controls arch-controls--four">
    <label>持续带宽 <output id="mem-bw-out">200 GB/s</output><input id="mem-bw" type="range" min="25" max="1200" step="25" value="200" aria-label="持续带宽，GB 每秒"></label>
    <label>往返延迟 <output id="mem-lat-out">100 ns</output><input id="mem-lat" type="range" min="40" max="600" step="10" value="100" aria-label="往返延迟，纳秒"></label>
    <label>在途请求 <output id="mem-n-out">64</output><input id="mem-n" type="range" min="1" max="512" step="1" value="64" aria-label="同时在途的请求数量"></label>
    <label>每请求字节 <output id="mem-size-out">64 B</output><input id="mem-size" type="range" min="32" max="256" step="32" value="64" aria-label="每个请求搬运的字节数"></label>
  </div>
  <div class="mem-bars">
    <div class="mem-bar-row"><span>链路所需在途数据</span><div class="mem-bar"><i id="mem-bdp-bar"></i></div><b id="mem-bdp-out"></b></div>
    <div class="mem-bar-row"><span>结构可提供的在途数据</span><div class="mem-bar mem-bar--alt"><i id="mem-have-bar"></i></div><b id="mem-have-out"></b></div>
  </div>
  <p class="arch-result" id="mem-result" aria-live="polite"></p>
  <p class="v-caption">按 BDP = B × L 与 Little 定律的稳态形式估算。真实系统中 MSHR、缓存行大小、请求合并和依赖链会进一步改变并发能力。</p>
</div>
{% endraw %}

## 7. 模型的适用边界

碰上预测和实测对不上，我会先按表 3 查一遍。光把 GB 和 GiB 看成同一个单位，就能差出约 7%。

| 误差来源 | 对模型的影响 |
|---|---|
| 工作量边界不一致 | 吞吐率与加速比无法直接比较 |
| 单位与计数口径不一致 | FLOP 与 MAC、GB 与 GiB、单程与往返延迟产生系统性偏差 |
| 参数取自规格峰值 | 忽略频率调节、功耗限制和实际指令组合 |
| 高估可用并行度 | 执行单元吃不满，实际吞吐低于 Roofline 上界，也达不到代入 Amdahl 公式的局部加速比 |
| 排队和访存重叠 | 用空载延迟会漏掉排队，逐次加总又会重复计算重叠的等待 |
| 瞬态与尾延迟 | 稳态平均值掩盖最慢请求和启动阶段 |

## 8. 观测现象与结构归因

比如加了几个核，程序只快了一点，我会分阶段计时，看看原先打算加速的那一段到底缩短了多少。要是时间都花在等内存上，就得再查实际流量、命中率和持续带宽。表 4 列了几种常见情况。

| 观测现象 | 可先检查的模型 | 代码方向 | 硬件结构 |
|---|---|---|---|
| 算力单元利用率低、DRAM 流量高 | Roofline、运算强度 | 分块、数据复用、压缩传输 | 缓存、HBM 带宽、片上 SRAM |
| 增加核心后收益迅速减小 | Amdahl、强/弱扩展 | 减少串行阶段与同步 | 核数、互连、共享资源 |
| IPC 下降或 CPI 上升 | CPU 时间方程、停顿分解 | 改善局部性、依赖和分支 | 前端、ROB、执行端口、缓存 |
| 带宽低于预期但延迟不变 | BDP、Little 定律 | 提高独立访存并发 | MSHR、队列深度、credit |
| 小工作负载启动开销占比高 | 固定开销模型 | 合并任务、减少 launch | 命令处理器、驱动、调度器 |

表 4 最后一行可表示为 $T = T_{\text{fixed}} + T_{\text{work}}$。工作量较小时，固定开销占比较高，提高执行单元峰值对总时间的影响因而有限。

真给开头的队列留了 313 个位置，带宽还是上不去，我会先量两件事。忙的时候，一笔请求往返还是 100 ns 吗？再看每个周期实际挂着多少个请求。要是队列一直空着大半，下一次访存的地址又得等上一次读回来才知道，再加几百个位置也没用。

## 参考资料

1. Samuel Williams, Andrew Waterman, David Patterson, “Roofline: An Insightful Visual Performance Model for Multicore Architectures,” Communications of the ACM, 2009. https://doi.org/10.1145/1498765.1498785
2. Gene M. Amdahl, “Validity of the Single Processor Approach to Achieving Large Scale Computing Capabilities,” AFIPS, 1967. https://doi.org/10.1145/1465482.1465560
3. John L. Gustafson, “Reevaluating Amdahl’s Law,” Communications of the ACM, 1988. https://doi.org/10.1145/42411.42415
4. John D. C. Little, “A Proof for the Queuing Formula: L = λW,” Operations Research, 1961. https://doi.org/10.1287/opre.9.3.383
5. John L. Hennessy and David A. Patterson, Computer Architecture: A Quantitative Approach, 6th edition, Morgan Kaufmann, 2019.
6. Intel, Intel 64 and IA-32 Architectures Optimization Reference Manual. https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html
7. NVIDIA, CUDA C++ Programming Guide, Performance Guidelines. https://docs.nvidia.com/cuda/cuda-c-programming-guide/

<script defer src="/js/architecture-models.js?v=20261229-figures"></script>
