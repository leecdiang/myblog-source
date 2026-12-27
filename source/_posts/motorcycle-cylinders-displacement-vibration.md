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

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="同一批样车，两种加速任务">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 717.612406 209.717781" version="1.1" role="img" aria-labelledby="01-road-title 01-road-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="01-road-title">同一批样车，两种加速任务</title><desc id="01-road-desc">2021 Dueruote测试。MT-07、Trident 660、CB650R的0至130用时分别为7.3、7.1、5.9秒；最高挡80至130分别为7.2、6.7、8.4秒。</desc><defs>
  </defs>
 <g id="01-road-figure_1">
  <g id="01-road-patch_1">
   <path d="M 0 209.717781  L 717.612406 209.717781  L 717.612406 0  L 0 0  L 0 209.717781  z " fill="none" />
  </g>
  <g id="01-road-axes_1">
   <g id="01-road-patch_2">
    <path d="M 70.839375 168.937156  L 311.69717 168.937156  L 311.69717 33.505156  L 70.839375 33.505156  L 70.839375 168.937156  z " fill="none" />
   </g>
   <g id="01-road-matplotlib.axis_1">
    <g id="01-road-xtick_1">
     <g id="01-road-line2d_1">
      <path d="M 70.839375 168.937156  L 70.839375 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_2" />
     <g id="01-road-text_1">
      <text x="70.839375" y="184.81075" transform="rotate(-0 70.839375 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="01-road-xtick_2">
     <g id="01-road-line2d_3">
      <path d="M 119.010934 168.937156  L 119.010934 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_4" />
     <g id="01-road-text_2">
      <text x="119.010934" y="184.81075" transform="rotate(-0 119.010934 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">2</text>
     </g>
    </g>
    <g id="01-road-xtick_3">
     <g id="01-road-line2d_5">
      <path d="M 167.182493 168.937156  L 167.182493 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_6" />
     <g id="01-road-text_3">
      <text x="167.182493" y="184.81075" transform="rotate(-0 167.182493 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">4</text>
     </g>
    </g>
    <g id="01-road-xtick_4">
     <g id="01-road-line2d_7">
      <path d="M 215.354052 168.937156  L 215.354052 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_8" />
     <g id="01-road-text_4">
      <text x="215.354052" y="184.81075" transform="rotate(-0 215.354052 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">6</text>
     </g>
    </g>
    <g id="01-road-xtick_5">
     <g id="01-road-line2d_9">
      <path d="M 263.525611 168.937156  L 263.525611 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_10" />
     <g id="01-road-text_5">
      <text x="263.525611" y="184.81075" transform="rotate(-0 263.525611 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">8</text>
     </g>
    </g>
    <g id="01-road-xtick_6">
     <g id="01-road-line2d_11">
      <path d="M 311.69717 168.937156  L 311.69717 33.505156  " clip-path="url(#01-road-pd573aa4e6a)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_12" />
     <g id="01-road-text_6">
      <text x="311.69717" y="184.81075" transform="rotate(-0 311.69717 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">10</text>
     </g>
    </g>
    <g id="01-road-text_7">
     <text x="191.268272" y="200.207781" transform="rotate(-0 191.268272 200.207781)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">用时（s），越短越快</text>
    </g>
   </g>
   <g id="01-road-matplotlib.axis_2">
    <g id="01-road-ytick_1">
     <g id="01-road-line2d_13" />
     <g id="01-road-text_8">
      <text x="62.839375" y="55.109173" transform="rotate(-0 62.839375 55.109173)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">MT-07</text>
     </g>
    </g>
    <g id="01-road-ytick_2">
     <g id="01-road-line2d_14" />
     <g id="01-road-text_9">
      <text x="62.839375" y="105.157953" transform="rotate(-0 62.839375 105.157953)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">Trident 660</text>
     </g>
    </g>
    <g id="01-road-ytick_3">
     <g id="01-road-line2d_15" />
     <g id="01-road-text_10">
      <text x="62.839375" y="155.206734" transform="rotate(-0 62.839375 155.206734)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R</text>
     </g>
    </g>
   </g>
   <g id="01-road-patch_3">
    <path d="M 70.839375 39.661156  L 246.665565 39.661156  L 246.665565 62.683595  L 70.839375 62.683595  z " clip-path="url(#01-road-pd573aa4e6a)" fill="var(--accent)" />
   </g>
   <g id="01-road-patch_4">
    <path d="M 70.839375 89.709937  L 241.848409 89.709937  L 241.848409 112.732376  L 70.839375 112.732376  z " clip-path="url(#01-road-pd573aa4e6a)" fill="var(--accent)" />
   </g>
   <g id="01-road-patch_5">
    <path d="M 70.839375 139.758717  L 212.945474 139.758717  L 212.945474 162.781156  L 70.839375 162.781156  z " clip-path="url(#01-road-pd573aa4e6a)" fill="var(--accent)" />
   </g>
   <g id="01-road-text_11">
    <text x="250.037574" y="54.01347" transform="rotate(-0 250.037574 54.01347)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">7.3</text>
   </g>
   <g id="01-road-text_12">
    <text x="245.220418" y="104.06225" transform="rotate(-0 245.220418 104.06225)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">7.1</text>
   </g>
   <g id="01-road-text_13">
    <text x="216.317483" y="154.11103" transform="rotate(-0 216.317483 154.11103)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">5.9</text>
   </g>
   <g id="01-road-text_14">
    <text x="70.839375" y="16.505156" transform="rotate(-0 70.839375 16.505156)" fill="var(--text-primary)" font-size="13" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">起步加速：0–130 km/h</text>
   </g>
  </g>
  <g id="01-road-axes_2">
   <g id="01-road-patch_6">
    <path d="M 463.43758 168.937156  L 704.295375 168.937156  L 704.295375 33.505156  L 463.43758 33.505156  L 463.43758 168.937156  z " fill="none" />
   </g>
   <g id="01-road-matplotlib.axis_3">
    <g id="01-road-xtick_7">
     <g id="01-road-line2d_16">
      <path d="M 463.43758 168.937156  L 463.43758 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_17" />
     <g id="01-road-text_15">
      <text x="463.43758" y="184.81075" transform="rotate(-0 463.43758 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="01-road-xtick_8">
     <g id="01-road-line2d_18">
      <path d="M 511.609139 168.937156  L 511.609139 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_19" />
     <g id="01-road-text_16">
      <text x="511.609139" y="184.81075" transform="rotate(-0 511.609139 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">2</text>
     </g>
    </g>
    <g id="01-road-xtick_9">
     <g id="01-road-line2d_20">
      <path d="M 559.780698 168.937156  L 559.780698 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_21" />
     <g id="01-road-text_17">
      <text x="559.780698" y="184.81075" transform="rotate(-0 559.780698 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">4</text>
     </g>
    </g>
    <g id="01-road-xtick_10">
     <g id="01-road-line2d_22">
      <path d="M 607.952257 168.937156  L 607.952257 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_23" />
     <g id="01-road-text_18">
      <text x="607.952257" y="184.81075" transform="rotate(-0 607.952257 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">6</text>
     </g>
    </g>
    <g id="01-road-xtick_11">
     <g id="01-road-line2d_24">
      <path d="M 656.123816 168.937156  L 656.123816 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_25" />
     <g id="01-road-text_19">
      <text x="656.123816" y="184.81075" transform="rotate(-0 656.123816 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">8</text>
     </g>
    </g>
    <g id="01-road-xtick_12">
     <g id="01-road-line2d_26">
      <path d="M 704.295375 168.937156  L 704.295375 33.505156  " clip-path="url(#01-road-p593160ba62)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="01-road-line2d_27" />
     <g id="01-road-text_20">
      <text x="704.295375" y="184.81075" transform="rotate(-0 704.295375 184.81075)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">10</text>
     </g>
    </g>
    <g id="01-road-text_21">
     <text x="583.866478" y="200.207781" transform="rotate(-0 583.866478 200.207781)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">用时（s），越短越快</text>
    </g>
   </g>
   <g id="01-road-matplotlib.axis_4">
    <g id="01-road-ytick_4">
     <g id="01-road-line2d_28" />
     <g id="01-road-text_22">
      <text x="455.43758" y="55.109173" transform="rotate(-0 455.43758 55.109173)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">MT-07</text>
     </g>
    </g>
    <g id="01-road-ytick_5">
     <g id="01-road-line2d_29" />
     <g id="01-road-text_23">
      <text x="455.43758" y="105.157953" transform="rotate(-0 455.43758 105.157953)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">Trident 660</text>
     </g>
    </g>
    <g id="01-road-ytick_6">
     <g id="01-road-line2d_30" />
     <g id="01-road-text_24">
      <text x="455.43758" y="155.206734" transform="rotate(-0 455.43758 155.206734)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R</text>
     </g>
    </g>
   </g>
   <g id="01-road-patch_7">
    <path d="M 463.43758 39.661156  L 636.855192 39.661156  L 636.855192 62.683595  L 463.43758 62.683595  z " clip-path="url(#01-road-p593160ba62)" fill="var(--chart-teal)" />
   </g>
   <g id="01-road-patch_8">
    <path d="M 463.43758 89.709937  L 624.812303 89.709937  L 624.812303 112.732376  L 463.43758 112.732376  z " clip-path="url(#01-road-p593160ba62)" fill="var(--chart-teal)" />
   </g>
   <g id="01-road-patch_9">
    <path d="M 463.43758 139.758717  L 665.758128 139.758717  L 665.758128 162.781156  L 463.43758 162.781156  z " clip-path="url(#01-road-p593160ba62)" fill="var(--chart-teal)" />
   </g>
   <g id="01-road-text_25">
    <text x="640.227202" y="54.01347" transform="rotate(-0 640.227202 54.01347)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">7.2</text>
   </g>
   <g id="01-road-text_26">
    <text x="628.184312" y="104.06225" transform="rotate(-0 628.184312 104.06225)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">6.7</text>
   </g>
   <g id="01-road-text_27">
    <text x="669.130137" y="154.11103" transform="rotate(-0 669.130137 154.11103)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">8.4</text>
   </g>
   <g id="01-road-text_28">
    <text x="463.43758" y="16.505156" transform="rotate(-0 463.43758 16.505156)" fill="var(--text-primary)" font-size="13" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">最高挡再加速：80–130 km/h</text>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="01-road-pd573aa4e6a">
   <rect x="70.839375" y="33.505156" width="240.857795" height="135.432" />
  </clipPath>
  <clipPath id="01-road-p593160ba62">
   <rect x="463.43758" y="33.505156" width="240.857795" height="135.432" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 1｜Dueruote 2021 年同场路测。两图的时间轴都从 0 秒起，刻度相同。右图三辆车都固定在各自的最高挡。<a href="#ref-1">[1]</a></p>
</div>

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

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="扭矩相近，峰值功率仍有差距">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 707.252219 240.971156" version="1.1" role="img" aria-labelledby="02-engine-peaks-title 02-engine-peaks-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="02-engine-peaks-title">扭矩相近，峰值功率仍有差距</title><desc id="02-engine-peaks-desc">2024厂商参数：698 Mono、MT-07、Trident 660、CB650R，峰值扭矩依次63、67、64、63牛米，峰值功率57、54、60、70千瓦。两列单位不同。</desc><defs>
  </defs>
 <g id="02-engine-peaks-figure_1">
  <g id="02-engine-peaks-patch_1">
   <path d="M 0 240.971156  L 707.252219 240.971156  L 707.252219 0  L 0 0  L 0 240.971156  z " fill="none" />
  </g>
  <g id="02-engine-peaks-axes_1">
   <g id="02-engine-peaks-patch_2">
    <path d="M 97.124219 215.706156  L 305.030426 215.706156  L 305.030426 35.130156  L 97.124219 35.130156  L 97.124219 215.706156  z " fill="none" />
   </g>
   <g id="02-engine-peaks-matplotlib.axis_1">
    <g id="02-engine-peaks-xtick_1">
     <g id="02-engine-peaks-line2d_1">
      <path d="M 97.124219 215.706156  L 97.124219 35.130156  " clip-path="url(#02-engine-peaks-p73820a7913)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_2" />
     <g id="02-engine-peaks-text_1">
      <text x="97.124219" y="231.57975" transform="rotate(-0 97.124219 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_2">
     <g id="02-engine-peaks-line2d_3">
      <path d="M 149.10077 215.706156  L 149.10077 35.130156  " clip-path="url(#02-engine-peaks-p73820a7913)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_4" />
     <g id="02-engine-peaks-text_2">
      <text x="149.10077" y="231.57975" transform="rotate(-0 149.10077 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">20</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_3">
     <g id="02-engine-peaks-line2d_5">
      <path d="M 201.077322 215.706156  L 201.077322 35.130156  " clip-path="url(#02-engine-peaks-p73820a7913)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_6" />
     <g id="02-engine-peaks-text_3">
      <text x="201.077322" y="231.57975" transform="rotate(-0 201.077322 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">40</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_4">
     <g id="02-engine-peaks-line2d_7">
      <path d="M 253.053874 215.706156  L 253.053874 35.130156  " clip-path="url(#02-engine-peaks-p73820a7913)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_8" />
     <g id="02-engine-peaks-text_4">
      <text x="253.053874" y="231.57975" transform="rotate(-0 253.053874 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">60</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_5">
     <g id="02-engine-peaks-line2d_9">
      <path d="M 305.030426 215.706156  L 305.030426 35.130156  " clip-path="url(#02-engine-peaks-p73820a7913)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_10" />
     <g id="02-engine-peaks-text_5">
      <text x="305.030426" y="231.57975" transform="rotate(-0 305.030426 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">80</text>
     </g>
    </g>
   </g>
   <g id="02-engine-peaks-matplotlib.axis_2">
    <g id="02-engine-peaks-ytick_1">
     <g id="02-engine-peaks-line2d_11" />
     <g id="02-engine-peaks-text_6">
      <text x="89.124219" y="58.187323" transform="rotate(-0 89.124219 58.187323)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">698 Mono · 1缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_2">
     <g id="02-engine-peaks-line2d_12" />
     <g id="02-engine-peaks-text_7">
      <text x="89.124219" y="105.63241" transform="rotate(-0 89.124219 105.63241)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">MT-07 · 2缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_3">
     <g id="02-engine-peaks-line2d_13" />
     <g id="02-engine-peaks-text_8">
      <text x="89.124219" y="153.077496" transform="rotate(-0 89.124219 153.077496)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">Trident 660 · 3缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_4">
     <g id="02-engine-peaks-line2d_14" />
     <g id="02-engine-peaks-text_9">
      <text x="89.124219" y="200.522583" transform="rotate(-0 89.124219 200.522583)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R · 4缸</text>
     </g>
    </g>
   </g>
   <g id="02-engine-peaks-patch_3">
    <path d="M 97.124219 43.338156  L 260.850357 43.338156  L 260.850357 65.162896  L 97.124219 65.162896  z " clip-path="url(#02-engine-peaks-p73820a7913)" fill="var(--accent)" />
   </g>
   <g id="02-engine-peaks-patch_4">
    <path d="M 97.124219 90.783243  L 271.245667 90.783243  L 271.245667 112.607983  L 97.124219 112.607983  z " clip-path="url(#02-engine-peaks-p73820a7913)" fill="var(--chart-teal)" />
   </g>
   <g id="02-engine-peaks-patch_5">
    <path d="M 97.124219 138.22833  L 263.449184 138.22833  L 263.449184 160.05307  L 97.124219 160.05307  z " clip-path="url(#02-engine-peaks-p73820a7913)" fill="var(--chart-amber)" />
   </g>
   <g id="02-engine-peaks-patch_6">
    <path d="M 97.124219 185.673416  L 260.850357 185.673416  L 260.850357 207.498156  L 97.124219 207.498156  z " clip-path="url(#02-engine-peaks-p73820a7913)" fill="var(--text-primary)" />
   </g>
   <g id="02-engine-peaks-text_10">
    <text x="263.449184" y="57.09162" transform="rotate(-0 263.449184 57.09162)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">63</text>
   </g>
   <g id="02-engine-peaks-text_11">
    <text x="273.844495" y="104.536707" transform="rotate(-0 273.844495 104.536707)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">67</text>
   </g>
   <g id="02-engine-peaks-text_12">
    <text x="266.048012" y="151.981793" transform="rotate(-0 266.048012 151.981793)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">64</text>
   </g>
   <g id="02-engine-peaks-text_13">
    <text x="263.449184" y="199.42688" transform="rotate(-0 263.449184 199.42688)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">63</text>
   </g>
   <g id="02-engine-peaks-text_14">
    <text x="97.124219" y="18.130156" transform="rotate(-0 97.124219 18.130156)" fill="var(--text-primary)" font-size="13" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">峰值扭矩（N·m）</text>
   </g>
  </g>
  <g id="02-engine-peaks-axes_2">
   <g id="02-engine-peaks-patch_7">
    <path d="M 492.146012 215.706156  L 700.052219 215.706156  L 700.052219 35.130156  L 492.146012 35.130156  L 492.146012 215.706156  z " fill="none" />
   </g>
   <g id="02-engine-peaks-matplotlib.axis_3">
    <g id="02-engine-peaks-xtick_6">
     <g id="02-engine-peaks-line2d_15">
      <path d="M 492.146012 215.706156  L 492.146012 35.130156  " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_16" />
     <g id="02-engine-peaks-text_15">
      <text x="492.146012" y="231.57975" transform="rotate(-0 492.146012 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_7">
     <g id="02-engine-peaks-line2d_17">
      <path d="M 541.065119 215.706156  L 541.065119 35.130156  " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_18" />
     <g id="02-engine-peaks-text_16">
      <text x="541.065119" y="231.57975" transform="rotate(-0 541.065119 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">20</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_8">
     <g id="02-engine-peaks-line2d_19">
      <path d="M 589.984227 215.706156  L 589.984227 35.130156  " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_20" />
     <g id="02-engine-peaks-text_17">
      <text x="589.984227" y="231.57975" transform="rotate(-0 589.984227 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">40</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_9">
     <g id="02-engine-peaks-line2d_21">
      <path d="M 638.903334 215.706156  L 638.903334 35.130156  " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_22" />
     <g id="02-engine-peaks-text_18">
      <text x="638.903334" y="231.57975" transform="rotate(-0 638.903334 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">60</text>
     </g>
    </g>
    <g id="02-engine-peaks-xtick_10">
     <g id="02-engine-peaks-line2d_23">
      <path d="M 687.822442 215.706156  L 687.822442 35.130156  " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="02-engine-peaks-line2d_24" />
     <g id="02-engine-peaks-text_19">
      <text x="687.822442" y="231.57975" transform="rotate(-0 687.822442 231.57975)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">80</text>
     </g>
    </g>
   </g>
   <g id="02-engine-peaks-matplotlib.axis_4">
    <g id="02-engine-peaks-ytick_5">
     <g id="02-engine-peaks-line2d_25" />
     <g id="02-engine-peaks-text_20">
      <text x="484.146012" y="58.187323" transform="rotate(-0 484.146012 58.187323)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">698 Mono · 1缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_6">
     <g id="02-engine-peaks-line2d_26" />
     <g id="02-engine-peaks-text_21">
      <text x="484.146012" y="105.63241" transform="rotate(-0 484.146012 105.63241)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">MT-07 · 2缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_7">
     <g id="02-engine-peaks-line2d_27" />
     <g id="02-engine-peaks-text_22">
      <text x="484.146012" y="153.077496" transform="rotate(-0 484.146012 153.077496)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">Trident 660 · 3缸</text>
     </g>
    </g>
    <g id="02-engine-peaks-ytick_8">
     <g id="02-engine-peaks-line2d_28" />
     <g id="02-engine-peaks-text_23">
      <text x="484.146012" y="200.522583" transform="rotate(-0 484.146012 200.522583)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R · 4缸</text>
     </g>
    </g>
   </g>
   <g id="02-engine-peaks-patch_8">
    <path d="M 492.146012 43.338156  L 631.565468 43.338156  L 631.565468 65.162896  L 492.146012 65.162896  z " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="var(--accent)" />
   </g>
   <g id="02-engine-peaks-patch_9">
    <path d="M 492.146012 90.783243  L 624.227602 90.783243  L 624.227602 112.607983  L 492.146012 112.607983  z " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="var(--chart-teal)" />
   </g>
   <g id="02-engine-peaks-patch_10">
    <path d="M 492.146012 138.22833  L 638.903334 138.22833  L 638.903334 160.05307  L 492.146012 160.05307  z " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="var(--chart-amber)" />
   </g>
   <g id="02-engine-peaks-patch_11">
    <path d="M 492.146012 185.673416  L 663.362888 185.673416  L 663.362888 207.498156  L 492.146012 207.498156  z " clip-path="url(#02-engine-peaks-pe9d449005c)" fill="var(--text-primary)" />
   </g>
   <g id="02-engine-peaks-text_24">
    <text x="634.011424" y="57.09162" transform="rotate(-0 634.011424 57.09162)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">57</text>
   </g>
   <g id="02-engine-peaks-text_25">
    <text x="626.673557" y="104.536707" transform="rotate(-0 626.673557 104.536707)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">54</text>
   </g>
   <g id="02-engine-peaks-text_26">
    <text x="641.34929" y="151.981793" transform="rotate(-0 641.34929 151.981793)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">60</text>
   </g>
   <g id="02-engine-peaks-text_27">
    <text x="665.808843" y="199.42688" transform="rotate(-0 665.808843 199.42688)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">70</text>
   </g>
   <g id="02-engine-peaks-text_28">
    <text x="492.146012" y="18.130156" transform="rotate(-0 492.146012 18.130156)" fill="var(--text-primary)" font-size="13" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">峰值功率（kW）</text>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="02-engine-peaks-p73820a7913">
   <rect x="97.124219" y="35.130156" width="207.906207" height="180.576" />
  </clipPath>
  <clipPath id="02-engine-peaks-pe9d449005c">
   <rect x="492.146012" y="35.130156" width="207.906207" height="180.576" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 2｜2024 年全功率版厂商参数。各车达到峰值扭矩时的转速见附录第一张表。来源 <a href="#ref-2">[2]</a>–<a href="#ref-5">[5]</a>。</p>
</div>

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

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="399 cc双缸与四缸：差距集中在哪里">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 675.055532 247.612375" version="1.1" role="img" aria-labelledby="03-399cc-title 03-399cc-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="03-399cc-title">399 cc双缸与四缸：差距集中在哪里</title><desc id="03-399cc-desc">Ninja 400作为100基准，ZX-4RR的功率170.7，功率峰值转速145，峰值扭矩105.4，平均活塞速度109.4，整备质量112.5。</desc><defs>
  </defs>
 <g id="03-399cc-figure_1">
  <g id="03-399cc-patch_1">
   <path d="M 0 247.612375  L 675.055532 247.612375  L 675.055532 0  L 0 0  L 0 247.612375  z " fill="none" />
  </g>
  <g id="03-399cc-axes_1">
   <g id="03-399cc-patch_2">
    <path d="M 147.2 206.928  L 658.544 206.928  L 658.544 7.2  L 147.2 7.2  L 147.2 206.928  z " fill="none" />
   </g>
   <g id="03-399cc-matplotlib.axis_1">
    <g id="03-399cc-xtick_1">
     <g id="03-399cc-line2d_1">
      <path d="M 147.2 206.928  L 147.2 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="03-399cc-line2d_2" />
     <g id="03-399cc-text_1">
      <text x="147.2" y="222.801594" transform="rotate(-0 147.2 222.801594)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="03-399cc-xtick_2">
     <g id="03-399cc-line2d_3">
      <path d="M 275.036 206.928  L 275.036 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="03-399cc-line2d_4" />
     <g id="03-399cc-text_2">
      <text x="275.036" y="222.801594" transform="rotate(-0 275.036 222.801594)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">50</text>
     </g>
    </g>
    <g id="03-399cc-xtick_3">
     <g id="03-399cc-line2d_5">
      <path d="M 402.872 206.928  L 402.872 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="03-399cc-line2d_6" />
     <g id="03-399cc-text_3">
      <text x="402.872" y="222.801594" transform="rotate(-0 402.872 222.801594)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">100</text>
     </g>
    </g>
    <g id="03-399cc-xtick_4">
     <g id="03-399cc-line2d_7">
      <path d="M 530.708 206.928  L 530.708 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="03-399cc-line2d_8" />
     <g id="03-399cc-text_4">
      <text x="530.708" y="222.801594" transform="rotate(-0 530.708 222.801594)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">150</text>
     </g>
    </g>
    <g id="03-399cc-xtick_5">
     <g id="03-399cc-line2d_9">
      <path d="M 658.544 206.928  L 658.544 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="03-399cc-line2d_10" />
     <g id="03-399cc-text_5">
      <text x="658.544" y="222.801594" transform="rotate(-0 658.544 222.801594)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">200</text>
     </g>
    </g>
    <g id="03-399cc-text_6">
     <text x="402.872" y="238.112687" transform="rotate(-0 402.872 238.112687)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">Ninja 400 = 100；横条为 ZX-4RR</text>
    </g>
   </g>
   <g id="03-399cc-matplotlib.axis_2">
    <g id="03-399cc-ytick_1">
     <g id="03-399cc-line2d_11" />
     <g id="03-399cc-text_7">
      <text x="139.2" y="29.948371" transform="rotate(-0 139.2 29.948371)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">峰值功率</text>
     </g>
    </g>
    <g id="03-399cc-ytick_2">
     <g id="03-399cc-line2d_12" />
     <g id="03-399cc-text_8">
      <text x="139.2" y="70.477592" transform="rotate(-0 139.2 70.477592)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">功率峰值转速</text>
     </g>
    </g>
    <g id="03-399cc-ytick_3">
     <g id="03-399cc-line2d_13" />
     <g id="03-399cc-text_9">
      <text x="139.2" y="111.000797" transform="rotate(-0 139.2 111.000797)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">峰值扭矩</text>
     </g>
    </g>
    <g id="03-399cc-ytick_4">
     <g id="03-399cc-line2d_14" />
     <g id="03-399cc-text_10">
      <text x="139.2" y="151.536033" transform="rotate(-0 139.2 151.536033)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">峰值功率时的平均活塞速度</text>
     </g>
    </g>
    <g id="03-399cc-ytick_5">
     <g id="03-399cc-line2d_15" />
     <g id="03-399cc-text_11">
      <text x="139.2" y="192.059238" transform="rotate(-0 139.2 192.059238)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">整备质量</text>
     </g>
    </g>
   </g>
   <g id="03-399cc-patch_3">
    <path d="M 147.2 16.278545  L 583.526467 16.278545  L 583.526467 35.732571  L 147.2 35.732571  z " clip-path="url(#03-399cc-pa860f6bf1e)" fill="var(--accent)" />
   </g>
   <g id="03-399cc-patch_4">
    <path d="M 147.2 56.807766  L 517.9244 56.807766  L 517.9244 76.261792  L 147.2 76.261792  z " clip-path="url(#03-399cc-pa860f6bf1e)" fill="var(--accent)" />
   </g>
   <g id="03-399cc-patch_5">
    <path d="M 147.2 97.336987  L 416.692108 97.336987  L 416.692108 116.791013  L 147.2 116.791013  z " clip-path="url(#03-399cc-pa860f6bf1e)" fill="var(--chart-teal)" />
   </g>
   <g id="03-399cc-patch_6">
    <path d="M 147.2 137.866208  L 427.03251 137.866208  L 427.03251 157.320234  L 147.2 157.320234  z " clip-path="url(#03-399cc-pa860f6bf1e)" fill="var(--chart-teal)" />
   </g>
   <g id="03-399cc-patch_7">
    <path d="M 147.2 178.395429  L 434.831 178.395429  L 434.831 197.849455  L 147.2 197.849455  z " clip-path="url(#03-399cc-pa860f6bf1e)" fill="var(--chart-amber)" />
   </g>
   <g id="03-399cc-line2d_16">
    <path d="M 402.872 206.928  L 402.872 7.2  " clip-path="url(#03-399cc-pa860f6bf1e)" fill="none" stroke-dasharray="3.7,1.6" stroke-dashoffset="0" stroke="var(--text-secondary)" />
   </g>
   <g id="03-399cc-text_12">
    <text x="588.639907" y="28.595402" transform="rotate(-0 588.639907 28.595402)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">170.7（+70.7%）</text>
   </g>
   <g id="03-399cc-text_13">
    <text x="523.03784" y="69.124623" transform="rotate(-0 523.03784 69.124623)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">145.0（+45.0%）</text>
   </g>
   <g id="03-399cc-text_14">
    <text x="421.805548" y="109.653844" transform="rotate(-0 421.805548 109.653844)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">105.4（+5.4%）</text>
   </g>
   <g id="03-399cc-text_15">
    <text x="432.14595" y="150.183065" transform="rotate(-0 432.14595 150.183065)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">109.4（+9.4%）</text>
   </g>
   <g id="03-399cc-text_16">
    <text x="439.94444" y="190.712285" transform="rotate(-0 439.94444 190.712285)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">112.5（+12.5%）</text>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="03-399cc-pa860f6bf1e">
   <rect x="147.2" y="7.2" width="511.344" height="199.728" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 3｜欧规 2023 年款 Ninja 400 各项取 100，横条为 2024 年款 ZX-4RR 的相对值。后者用 57 kW，未计 RAM air 增益。<a href="#ref-7">[7]</a><a href="#ref-8">[8]</a></p>
</div>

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

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="做功事件的节奏">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 668.432 269.259821" version="1.1" role="img" aria-labelledby="04-pulses-title 04-pulses-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="04-pulses-title">做功事件的节奏</title><desc id="04-pulses-desc">四冲程4000转每分钟的理想时序；单缸事件间隔30毫秒，360度双缸15毫秒，180度双缸7.5和22.5毫秒，270度双缸11.25和18.75毫秒，均匀三缸10毫秒，均匀四缸7.5毫秒。</desc><defs>
  </defs>
 <g id="04-pulses-figure_1">
  <g id="04-pulses-patch_1">
   <path d="M 0 269.259821  L 668.432 269.259821  L 668.432 0  L 0 0  L 0 269.259821  z " fill="none" />
  </g>
  <g id="04-pulses-axes_1">
   <g id="04-pulses-patch_2">
    <path d="M 81.2 228.44654  L 661.232 228.44654  L 661.232 22.81454  L 81.2 22.81454  L 81.2 228.44654  z " fill="none" />
   </g>
   <g id="04-pulses-matplotlib.axis_1">
    <g id="04-pulses-xtick_1">
     <g id="04-pulses-line2d_1">
      <path d="M 81.2 228.44654  L 81.2 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="04-pulses-line2d_2" />
     <g id="04-pulses-text_1">
      <text x="81.2" y="244.320134" transform="rotate(-0 81.2 244.320134)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0.0</text>
     </g>
    </g>
    <g id="04-pulses-xtick_2">
     <g id="04-pulses-line2d_3">
      <path d="M 187.303415 228.44654  L 187.303415 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="04-pulses-line2d_4" />
     <g id="04-pulses-text_2">
      <text x="187.303415" y="244.320134" transform="rotate(-0 187.303415 244.320134)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">7.5</text>
     </g>
    </g>
    <g id="04-pulses-xtick_3">
     <g id="04-pulses-line2d_5">
      <path d="M 293.406829 228.44654  L 293.406829 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="04-pulses-line2d_6" />
     <g id="04-pulses-text_3">
      <text x="293.406829" y="244.320134" transform="rotate(-0 293.406829 244.320134)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">15.0</text>
     </g>
    </g>
    <g id="04-pulses-xtick_4">
     <g id="04-pulses-line2d_7">
      <path d="M 399.510244 228.44654  L 399.510244 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="04-pulses-line2d_8" />
     <g id="04-pulses-text_4">
      <text x="399.510244" y="244.320134" transform="rotate(-0 399.510244 244.320134)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">22.5</text>
     </g>
    </g>
    <g id="04-pulses-xtick_5">
     <g id="04-pulses-line2d_9">
      <path d="M 505.613659 228.44654  L 505.613659 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="04-pulses-line2d_10" />
     <g id="04-pulses-text_5">
      <text x="505.613659" y="244.320134" transform="rotate(-0 505.613659 244.320134)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">30.0</text>
     </g>
    </g>
    <g id="04-pulses-text_6">
     <text x="371.216" y="259.749821" transform="rotate(-0 371.216 259.749821)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">时间（ms）｜4,000 rpm；0–30 ms为一个720°循环</text>
    </g>
   </g>
   <g id="04-pulses-matplotlib.axis_2">
    <g id="04-pulses-ytick_1">
     <g id="04-pulses-line2d_11" />
     <g id="04-pulses-text_7">
      <text x="73.2" y="43.972931" transform="rotate(-0 73.2 43.972931)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">单缸</text>
     </g>
    </g>
    <g id="04-pulses-ytick_2">
     <g id="04-pulses-line2d_12" />
     <g id="04-pulses-text_8">
      <text x="73.2" y="78.210693" transform="rotate(-0 73.2 78.210693)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">360° 双缸</text>
     </g>
    </g>
    <g id="04-pulses-ytick_3">
     <g id="04-pulses-line2d_13" />
     <g id="04-pulses-text_9">
      <text x="73.2" y="112.448456" transform="rotate(-0 73.2 112.448456)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">180° 双缸</text>
     </g>
    </g>
    <g id="04-pulses-ytick_4">
     <g id="04-pulses-line2d_14" />
     <g id="04-pulses-text_10">
      <text x="73.2" y="146.686218" transform="rotate(-0 73.2 146.686218)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">270° 双缸</text>
     </g>
    </g>
    <g id="04-pulses-ytick_5">
     <g id="04-pulses-line2d_15" />
     <g id="04-pulses-text_11">
      <text x="73.2" y="180.92398" transform="rotate(-0 73.2 180.92398)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">均匀点火三缸</text>
     </g>
    </g>
    <g id="04-pulses-ytick_6">
     <g id="04-pulses-line2d_16" />
     <g id="04-pulses-text_12">
      <text x="73.2" y="215.161742" transform="rotate(-0 73.2 215.161742)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">均匀点火四缸</text>
     </g>
    </g>
   </g>
   <g id="04-pulses-LineCollection_1">
    <path d="M 81.2 40.036134  L 505.613659 40.036134  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_2">
    <path d="M 81.2 32.161449  L 81.2 47.910819  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
   </g>
   <g id="04-pulses-LineCollection_3">
    <path d="M 81.2 74.273896  L 505.613659 74.273896  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_4">
    <path d="M 81.2 66.399211  L 81.2 82.148582  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
    <path d="M 293.406829 66.399211  L 293.406829 82.148582  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
   </g>
   <g id="04-pulses-LineCollection_5">
    <path d="M 81.2 108.511659  L 505.613659 108.511659  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_6">
    <path d="M 81.2 100.636973  L 81.2 116.386344  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
    <path d="M 187.303415 100.636973  L 187.303415 116.386344  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
   </g>
   <g id="04-pulses-LineCollection_7">
    <path d="M 81.2 142.749421  L 505.613659 142.749421  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_8">
    <path d="M 81.2 134.874736  L 81.2 150.624106  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
    <path d="M 240.355122 134.874736  L 240.355122 150.624106  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--chart-teal)" stroke-width="3" />
   </g>
   <g id="04-pulses-LineCollection_9">
    <path d="M 81.2 176.987183  L 505.613659 176.987183  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_10">
    <path d="M 81.2 169.112498  L 81.2 184.861868  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
    <path d="M 222.67122 169.112498  L 222.67122 184.861868  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
    <path d="M 364.142439 169.112498  L 364.142439 184.861868  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
   </g>
   <g id="04-pulses-LineCollection_11">
    <path d="M 81.2 211.224945  L 505.613659 211.224945  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--divider)" />
   </g>
   <g id="04-pulses-LineCollection_12">
    <path d="M 81.2 203.35026  L 81.2 219.099631  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
    <path d="M 187.303415 203.35026  L 187.303415 219.099631  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
    <path d="M 293.406829 203.35026  L 293.406829 219.099631  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
    <path d="M 399.510244 203.35026  L 399.510244 219.099631  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke="var(--accent)" stroke-width="3" />
   </g>
   <g id="04-pulses-line2d_17">
    <path d="M 505.613659 228.44654  L 505.613659 22.81454  " clip-path="url(#04-pulses-pbffdd251aa)" fill="none" stroke-dasharray="2.96,1.28" stroke-dashoffset="0" stroke="var(--text-secondary)" stroke-width="0.8" />
   </g>
   <g id="04-pulses-text_13">
    <text x="533.907902" y="42.618947" transform="rotate(-0 533.907902 42.618947)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">30 ms</text>
   </g>
   <g id="04-pulses-text_14">
    <text x="533.907902" y="76.856709" transform="rotate(-0 533.907902 76.856709)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">15 ms</text>
   </g>
   <g id="04-pulses-text_15">
    <text x="533.907902" y="111.094471" transform="rotate(-0 533.907902 111.094471)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">7.5 / 22.5 ms</text>
   </g>
   <g id="04-pulses-text_16">
    <text x="533.907902" y="145.332233" transform="rotate(-0 533.907902 145.332233)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">11.25 / 18.75 ms</text>
   </g>
   <g id="04-pulses-text_17">
    <text x="533.907902" y="179.569996" transform="rotate(-0 533.907902 179.569996)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">10 ms</text>
   </g>
   <g id="04-pulses-text_18">
    <text x="533.907902" y="213.807758" transform="rotate(-0 533.907902 213.807758)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">7.5 ms</text>
   </g>
   <g id="04-pulses-text_19">
    <text x="533.907902" y="14.357812" transform="rotate(-0 533.907902 14.357812)" fill="var(--text-secondary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">相邻事件间隔</text>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="04-pulses-pbffdd251aa">
   <rect x="81.2" y="22.81454" width="580.032" height="205.632" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 4｜4,000 rpm 下的理论时序。竖线标出做功事件，线高不表示扭矩大小。30 ms 处为下一循环起点。构型参照 <a href="#ref-17">[17]</a><a href="#ref-26">[26]</a>。</p>
</div>

做功间隔短，输出容易平顺些。可低速跟车，收油再开一点，车会不会突然往前窜？这时还得看油门映射、飞轮和传动系统的惯量、传动间隙，以及挂在哪个挡。就连同一辆 Daytona 660，换个骑行模式，油门响应和牵引力控制也会变。<sup class="cite"><a href="#ref-12">12</a></sup>

我想知道低转时有多大扭矩，可以去翻测功曲线。想知道这点油门好不好控制，图 1 里两趟全力加速都没测到。

收油时，换成后轮通过传动系统拖着发动机转。发动机的泵气损失、摩擦和控制策略决定了反拖扭矩，传到后轮还要经过离合器和当前挡位的齿轮。698 Mono 配的滑动离合器，在反拖扭矩过大时会允许一定的滑动。<sup class="cite"><a href="#ref-2">2</a></sup><sup class="cite"><a href="#ref-23">23</a></sup>

<span id="8-轻量化、油耗与保养：高转能力的另一面"></span>

## 6. 整车质量、油耗与维护成本

698 Mono 和 CB650R 的峰值功率分别是 57 和 70 kW，本田高了 22.8%。把骑手算上呢？

698 标的 151 kg 是不含燃油的湿重。按 12 L 油箱、燃油密度 0.75 kg/L 算，满油约 160 kg。CB650R 普通离合版的厂商整备质量是 205 kg。两车各加一名 85 kg 的骑手，分别用 57 除以 245、70 除以 290，功率质量比只差了 3.8%。<sup class="cite"><a href="#ref-2">2</a><a href="#ref-5">5</a></sup>

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="轻量化如何缩小功率差距">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 704.776781 166.567281" version="1.1" role="img" aria-labelledby="05-mass-title 05-mass-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="05-mass-title">轻量化如何缩小功率差距</title><desc id="05-mass-desc">CB650R相对698 Mono的峰值功率高22.8%；按车辆160与205千克、各加85千克骑手，峰值功率质量比高3.8%。698满油质量为估算。</desc><defs>
  </defs>
 <g id="05-mass-figure_1">
  <g id="05-mass-patch_1">
   <path d="M 0 166.567281  L 704.776781 166.567281  L 704.776781 0  L 0 0  L 0 166.567281  z " fill="none" />
  </g>
  <g id="05-mass-axes_1">
   <g id="05-mass-patch_2">
    <path d="M 64.120781 141.302281  L 305.89788 141.302281  L 305.89788 32.438281  L 64.120781 32.438281  L 64.120781 141.302281  z " fill="none" />
   </g>
   <g id="05-mass-matplotlib.axis_1">
    <g id="05-mass-xtick_1">
     <g id="05-mass-line2d_1">
      <path d="M 64.120781 141.302281  L 64.120781 32.438281  " clip-path="url(#05-mass-p78faf77e34)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_2" />
     <g id="05-mass-text_1">
      <text x="64.120781" y="157.175875" transform="rotate(-0 64.120781 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="05-mass-xtick_2">
     <g id="05-mass-line2d_3">
      <path d="M 121.00951 141.302281  L 121.00951 32.438281  " clip-path="url(#05-mass-p78faf77e34)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_4" />
     <g id="05-mass-text_2">
      <text x="121.00951" y="157.175875" transform="rotate(-0 121.00951 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">20</text>
     </g>
    </g>
    <g id="05-mass-xtick_3">
     <g id="05-mass-line2d_5">
      <path d="M 177.89824 141.302281  L 177.89824 32.438281  " clip-path="url(#05-mass-p78faf77e34)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_6" />
     <g id="05-mass-text_3">
      <text x="177.89824" y="157.175875" transform="rotate(-0 177.89824 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">40</text>
     </g>
    </g>
    <g id="05-mass-xtick_4">
     <g id="05-mass-line2d_7">
      <path d="M 234.786969 141.302281  L 234.786969 32.438281  " clip-path="url(#05-mass-p78faf77e34)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_8" />
     <g id="05-mass-text_4">
      <text x="234.786969" y="157.175875" transform="rotate(-0 234.786969 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">60</text>
     </g>
    </g>
    <g id="05-mass-xtick_5">
     <g id="05-mass-line2d_9">
      <path d="M 291.675698 141.302281  L 291.675698 32.438281  " clip-path="url(#05-mass-p78faf77e34)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_10" />
     <g id="05-mass-text_5">
      <text x="291.675698" y="157.175875" transform="rotate(-0 291.675698 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">80</text>
     </g>
    </g>
   </g>
   <g id="05-mass-matplotlib.axis_2">
    <g id="05-mass-ytick_1">
     <g id="05-mass-line2d_11" />
     <g id="05-mass-text_6">
      <text x="56.120781" y="55.959447" transform="rotate(-0 56.120781 55.959447)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">698 Mono</text>
     </g>
    </g>
    <g id="05-mass-ytick_2">
     <g id="05-mass-line2d_12" />
     <g id="05-mass-text_7">
      <text x="56.120781" y="125.654709" transform="rotate(-0 56.120781 125.654709)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R</text>
     </g>
    </g>
   </g>
   <g id="05-mass-patch_3">
    <path d="M 64.120781 37.386645  L 226.25366 37.386645  L 226.25366 66.658655  L 64.120781 66.658655  z " clip-path="url(#05-mass-p78faf77e34)" fill="var(--accent)" />
   </g>
   <g id="05-mass-patch_4">
    <path d="M 64.120781 107.081907  L 263.231334 107.081907  L 263.231334 136.353918  L 64.120781 136.353918  z " clip-path="url(#05-mass-p78faf77e34)" fill="var(--chart-teal)" />
   </g>
   <g id="05-mass-text_8">
    <text x="229.880316" y="54.863744" transform="rotate(-0 229.880316 54.863744)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">57</text>
   </g>
   <g id="05-mass-text_9">
    <text x="266.85799" y="124.559006" transform="rotate(-0 266.85799 124.559006)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">70</text>
   </g>
   <g id="05-mass-text_10">
    <text x="64.120781" y="16.438281" transform="rotate(-0 64.120781 16.438281)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">发动机峰值功率（kW）</text>
   </g>
  </g>
  <g id="05-mass-axes_2">
   <g id="05-mass-patch_5">
    <path d="M 455.799682 141.302281  L 697.576781 141.302281  L 697.576781 32.438281  L 455.799682 32.438281  L 455.799682 141.302281  z " fill="none" />
   </g>
   <g id="05-mass-matplotlib.axis_3">
    <g id="05-mass-xtick_6">
     <g id="05-mass-line2d_13">
      <path d="M 455.799682 141.302281  L 455.799682 32.438281  " clip-path="url(#05-mass-p06ad626402)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_14" />
     <g id="05-mass-text_11">
      <text x="455.799682" y="157.175875" transform="rotate(-0 455.799682 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0.0</text>
     </g>
    </g>
    <g id="05-mass-xtick_7">
     <g id="05-mass-line2d_15">
      <path d="M 533.792295 141.302281  L 533.792295 32.438281  " clip-path="url(#05-mass-p06ad626402)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_16" />
     <g id="05-mass-text_12">
      <text x="533.792295" y="157.175875" transform="rotate(-0 533.792295 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0.1</text>
     </g>
    </g>
    <g id="05-mass-xtick_8">
     <g id="05-mass-line2d_17">
      <path d="M 611.784907 141.302281  L 611.784907 32.438281  " clip-path="url(#05-mass-p06ad626402)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_18" />
     <g id="05-mass-text_13">
      <text x="611.784907" y="157.175875" transform="rotate(-0 611.784907 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0.2</text>
     </g>
    </g>
    <g id="05-mass-xtick_9">
     <g id="05-mass-line2d_19">
      <path d="M 689.77752 141.302281  L 689.77752 32.438281  " clip-path="url(#05-mass-p06ad626402)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="05-mass-line2d_20" />
     <g id="05-mass-text_14">
      <text x="689.77752" y="157.175875" transform="rotate(-0 689.77752 157.175875)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0.3</text>
     </g>
    </g>
   </g>
   <g id="05-mass-matplotlib.axis_4">
    <g id="05-mass-ytick_3">
     <g id="05-mass-line2d_21" />
     <g id="05-mass-text_15">
      <text x="447.799682" y="55.959447" transform="rotate(-0 447.799682 55.959447)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">698 Mono</text>
     </g>
    </g>
    <g id="05-mass-ytick_4">
     <g id="05-mass-line2d_22" />
     <g id="05-mass-text_16">
      <text x="447.799682" y="125.654709" transform="rotate(-0 447.799682 125.654709)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="end">CB650R</text>
     </g>
    </g>
   </g>
   <g id="05-mass-patch_6">
    <path d="M 455.799682 37.386645  L 637.251883 37.386645  L 637.251883 66.658655  L 455.799682 66.658655  z " clip-path="url(#05-mass-p06ad626402)" fill="var(--accent)" />
   </g>
   <g id="05-mass-patch_7">
    <path d="M 455.799682 107.081907  L 644.057713 107.081907  L 644.057713 136.353918  L 455.799682 136.353918  z " clip-path="url(#05-mass-p06ad626402)" fill="var(--chart-teal)" />
   </g>
   <g id="05-mass-text_17">
    <text x="640.878539" y="54.863744" transform="rotate(-0 640.878539 54.863744)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">0.233</text>
   </g>
   <g id="05-mass-text_18">
    <text x="647.684369" y="124.559006" transform="rotate(-0 647.684369 124.559006)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">0.241</text>
   </g>
   <g id="05-mass-text_19">
    <text x="455.799682" y="16.438281" transform="rotate(-0 455.799682 16.438281)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">车＋85 kg骑手：功率质量比（kW/kg）</text>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="05-mass-p78faf77e34">
   <rect x="64.120781" y="32.438281" width="241.777099" height="108.864" />
  </clipPath>
  <clipPath id="05-mass-p06ad626402">
   <rect x="455.799682" y="32.438281" width="241.777099" height="108.864" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 5｜左图比发动机功率，右图比每千克车和人分到多少功率。698 加了估算的 9 kg 燃油。<a href="#ref-2">[2]</a><a href="#ref-5">[5]</a></p>
</div>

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

<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">横向滑动查看完整图表</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="振动要看具体车型和车速">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 669.085562 309.216548" version="1.1" role="img" aria-labelledby="06-vibration-title 06-vibration-desc" stroke-linejoin="round" stroke-linecap="butt">
 <title id="06-vibration-title">振动要看具体车型和车速</title><desc id="06-vibration-desc">2016研究选取的五辆样车。两辆单缸在90公里每小时的车把值为6.92和2.81米每二次方秒。BMW单缸在90时低于ZXR400、130时略高。Twin改装过车把。</desc><defs>
  </defs>
 <g id="06-vibration-figure_1">
  <g id="06-vibration-patch_1">
   <path d="M 0 309.216548  L 669.085562 309.216548  L 669.085562 0  L 0 0  L 0 309.216548  z " fill="none" />
  </g>
  <g id="06-vibration-axes_1">
   <g id="06-vibration-patch_2">
    <path d="M 112.381563 268.403267  L 661.885562 268.403267  L 661.885562 44.843267  L 112.381563 44.843267  L 112.381563 268.403267  z " fill="none" />
   </g>
   <g id="06-vibration-matplotlib.axis_1">
    <g id="06-vibration-xtick_1">
     <g id="06-vibration-line2d_1">
      <path d="M 112.381563 268.403267  L 112.381563 44.843267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="06-vibration-line2d_2" />
     <g id="06-vibration-text_1">
      <text x="112.381563" y="284.276861" transform="rotate(-0 112.381563 284.276861)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">0</text>
     </g>
    </g>
    <g id="06-vibration-xtick_2">
     <g id="06-vibration-line2d_3">
      <path d="M 201.01124 268.403267  L 201.01124 44.843267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="06-vibration-line2d_4" />
     <g id="06-vibration-text_2">
      <text x="201.01124" y="284.276861" transform="rotate(-0 201.01124 284.276861)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">2</text>
     </g>
    </g>
    <g id="06-vibration-xtick_3">
     <g id="06-vibration-line2d_5">
      <path d="M 289.640917 268.403267  L 289.640917 44.843267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="06-vibration-line2d_6" />
     <g id="06-vibration-text_3">
      <text x="289.640917" y="284.276861" transform="rotate(-0 289.640917 284.276861)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">4</text>
     </g>
    </g>
    <g id="06-vibration-xtick_4">
     <g id="06-vibration-line2d_7">
      <path d="M 378.270595 268.403267  L 378.270595 44.843267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="06-vibration-line2d_8" />
     <g id="06-vibration-text_4">
      <text x="378.270595" y="284.276861" transform="rotate(-0 378.270595 284.276861)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">6</text>
     </g>
    </g>
    <g id="06-vibration-xtick_5">
     <g id="06-vibration-line2d_9">
      <path d="M 466.900272 268.403267  L 466.900272 44.843267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="0.7" stroke-linecap="square" />
     </g>
     <g id="06-vibration-line2d_10" />
     <g id="06-vibration-text_5">
      <text x="466.900272" y="284.276861" transform="rotate(-0 466.900272 284.276861)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">8</text>
     </g>
    </g>
    <g id="06-vibration-text_6">
     <text x="387.133563" y="299.706548" transform="rotate(-0 387.133563 299.706548)" fill="var(--text-secondary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">车把频率加权振动（m/s²），左右手结果的平均</text>
    </g>
   </g>
   <g id="06-vibration-matplotlib.axis_2">
    <g id="06-vibration-ytick_1">
     <g id="06-vibration-line2d_11" />
     <g id="06-vibration-text_7">
      <text transform="translate(32.255938 53.909382)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">KTM 660 SMC</text>
      <text transform="translate(53.628594 65.549101)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">2003 · 1缸</text>
     </g>
    </g>
    <g id="06-vibration-ytick_2">
     <g id="06-vibration-line2d_12" />
     <g id="06-vibration-text_8">
      <text transform="translate(33.479688 104.718473)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">BMW F650GS</text>
      <text transform="translate(53.628594 116.358192)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">2000 · 1缸</text>
     </g>
    </g>
    <g id="06-vibration-ytick_3">
     <g id="06-vibration-line2d_13" />
     <g id="06-vibration-text_9">
      <text transform="translate(7.2 155.527564)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">BMW F650GS Twin</text>
      <text transform="translate(53.628594 167.167283)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">2010 · 2缸</text>
     </g>
    </g>
    <g id="06-vibration-ytick_4">
     <g id="06-vibration-line2d_14" />
     <g id="06-vibration-text_10">
      <text transform="translate(13.897969 206.336655)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">Kawasaki ZXR400</text>
      <text transform="translate(53.628594 217.976374)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">1996 · 4缸</text>
     </g>
    </g>
    <g id="06-vibration-ytick_5">
     <g id="06-vibration-line2d_15" />
     <g id="06-vibration-text_11">
      <text transform="translate(28.562344 257.145746)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">Honda VFR800</text>
      <text transform="translate(57.29125 268.785464)" fill="var(--text-primary)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif">2002 · V4</text>
     </g>
    </g>
   </g>
   <g id="06-vibration-line2d_16">
    <path d="M 419.040246 55.005085  L 495.704917 55.005085  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="2" stroke-linecap="square" />
   </g>
   <g id="06-vibration-line2d_17">
    <path d="M 236.906259 105.814176  L 341.04613 105.814176  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="2" stroke-linecap="square" />
   </g>
   <g id="06-vibration-line2d_18">
    <path d="M 193.477717 156.623267  L 246.655524 156.623267  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="2" stroke-linecap="square" />
   </g>
   <g id="06-vibration-line2d_19">
    <path d="M 254.189046 207.432358  L 326.865382 207.432358  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="2" stroke-linecap="square" />
   </g>
   <g id="06-vibration-line2d_20">
    <path d="M 198.35235 258.241449  L 216.078285 258.241449  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--divider)" stroke-width="2" stroke-linecap="square" />
   </g>
   <g id="06-vibration-PathCollection_1" />
   <g id="06-vibration-PathCollection_2">
    <path d="M 0 306.216548  L -1 308.216548  M 2 310.216548  L 0 306.216548  " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" />
   </g>
   <g id="06-vibration-PathCollection_3">
    <defs>
     <path id="06-vibration-m21917cfebf" d="M 0 3.708099  C 0.983399 3.708099 1.926654 3.317391 2.622022 2.622022  C 3.317391 1.926654 3.708099 0.983399 3.708099 0  C 3.708099 -0.983399 3.317391 -1.926654 2.622022 -2.622022  C 1.926654 -3.317391 0.983399 -3.708099 0 -3.708099  C -0.983399 -3.708099 -1.926654 -3.317391 -2.622022 -2.622022  C -3.317391 -1.926654 -3.708099 -0.983399 -3.708099 0  C -3.708099 0.983399 -3.317391 1.926654 -2.622022 2.622022  C -1.926654 3.317391 -0.983399 3.708099 0 3.708099  z " stroke="var(--chart-teal)" />
    </defs>
    <g clip-path="url(#06-vibration-pd9e6dd8a67)">
     <use xlink:href="#06-vibration-m21917cfebf" x="419.040246" y="55.005085" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
    </g>
   </g>
   <g id="06-vibration-PathCollection_4">
    <path d="M 495.704917 50.973956  L 491.673788 59.036214  L 499.736046 59.036214  L 495.704917 50.973956  z " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" stroke-width="1.8" />
   </g>
   <g id="06-vibration-text_12">
    <text x="568.824401" y="57.846179" transform="rotate(-0 568.824401 57.846179)" fill="var(--chart-teal)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">6.92</text>
   </g>
   <g id="06-vibration-text_13">
    <text x="630.865175" y="57.846179" transform="rotate(-0 630.865175 57.846179)" fill="var(--chart-amber)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">8.65</text>
   </g>
   <g id="06-vibration-PathCollection_5">
    <g clip-path="url(#06-vibration-pd9e6dd8a67)">
     <use xlink:href="#06-vibration-m21917cfebf" x="236.906259" y="105.814176" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
    </g>
   </g>
   <g id="06-vibration-PathCollection_6">
    <path d="M 341.04613 101.783047  L 337.015001 109.845305  L 345.077259 109.845305  L 341.04613 101.783047  z " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" stroke-width="1.8" />
   </g>
   <g id="06-vibration-text_14">
    <text x="568.824401" y="108.65527" transform="rotate(-0 568.824401 108.65527)" fill="var(--chart-teal)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">2.81</text>
   </g>
   <g id="06-vibration-text_15">
    <text x="630.865175" y="108.65527" transform="rotate(-0 630.865175 108.65527)" fill="var(--chart-amber)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">5.16</text>
   </g>
   <g id="06-vibration-PathCollection_7">
    <g clip-path="url(#06-vibration-pd9e6dd8a67)">
     <use xlink:href="#06-vibration-m21917cfebf" x="193.477717" y="156.623267" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
    </g>
   </g>
   <g id="06-vibration-PathCollection_8">
    <path d="M 246.655524 152.592138  L 242.624395 160.654396  L 250.686653 160.654396  L 246.655524 152.592138  z " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" stroke-width="1.8" />
   </g>
   <g id="06-vibration-text_16">
    <text x="568.824401" y="159.464361" transform="rotate(-0 568.824401 159.464361)" fill="var(--chart-teal)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">1.83</text>
   </g>
   <g id="06-vibration-text_17">
    <text x="630.865175" y="159.464361" transform="rotate(-0 630.865175 159.464361)" fill="var(--chart-amber)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">3.03</text>
   </g>
   <g id="06-vibration-PathCollection_9">
    <g clip-path="url(#06-vibration-pd9e6dd8a67)">
     <use xlink:href="#06-vibration-m21917cfebf" x="254.189046" y="207.432358" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
    </g>
   </g>
   <g id="06-vibration-PathCollection_10">
    <path d="M 326.865382 203.401229  L 322.834253 211.463487  L 330.896511 211.463487  L 326.865382 203.401229  z " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" stroke-width="1.8" />
   </g>
   <g id="06-vibration-text_18">
    <text x="568.824401" y="210.273452" transform="rotate(-0 568.824401 210.273452)" fill="var(--chart-teal)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">3.20</text>
   </g>
   <g id="06-vibration-text_19">
    <text x="630.865175" y="210.273452" transform="rotate(-0 630.865175 210.273452)" fill="var(--chart-amber)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">4.84</text>
   </g>
   <g id="06-vibration-PathCollection_11">
    <g clip-path="url(#06-vibration-pd9e6dd8a67)">
     <use xlink:href="#06-vibration-m21917cfebf" x="198.35235" y="258.241449" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
    </g>
   </g>
   <g id="06-vibration-PathCollection_12">
    <path d="M 216.078285 254.21032  L 212.047156 262.272578  L 220.109414 262.272578  L 216.078285 254.21032  z " clip-path="url(#06-vibration-pd9e6dd8a67)" fill="none" stroke="var(--chart-amber)" stroke-width="1.8" />
   </g>
   <g id="06-vibration-text_20">
    <text x="568.824401" y="261.082543" transform="rotate(-0 568.824401 261.082543)" fill="var(--chart-teal)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">1.94</text>
   </g>
   <g id="06-vibration-text_21">
    <text x="630.865175" y="261.082543" transform="rotate(-0 630.865175 261.082543)" fill="var(--chart-amber)" font-size="11" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">2.34</text>
   </g>
   <g id="06-vibration-text_22">
    <text x="568.824401" y="14.357812" transform="rotate(-0 568.824401 14.357812)" fill="var(--chart-teal)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">90 km/h</text>
   </g>
   <g id="06-vibration-text_23">
    <text x="630.865175" y="14.357812" transform="rotate(-0 630.865175 14.357812)" fill="var(--chart-amber)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="middle">130 km/h</text>
   </g>
   <g id="06-vibration-legend_1">
    <g id="06-vibration-PathCollection_13">
     <defs>
      <path id="06-vibration-m05c6f48885" d="M 0 3  C 0.795609 3 1.55874 2.683901 2.12132 2.12132  C 2.683901 1.55874 3 0.795609 3 0  C 3 -0.795609 2.683901 -1.55874 2.12132 -2.12132  C 1.55874 -2.683901 0.795609 -3 0 -3  C -0.795609 -3 -1.55874 -2.683901 -2.12132 -2.12132  C -2.683901 -1.55874 -3 -0.795609 -3 0  C -3 0.795609 -2.683901 1.55874 -2.12132 2.12132  C -1.55874 2.683901 -0.795609 3 0 3  z " stroke="var(--chart-teal)" />
     </defs>
     <g>
      <use xlink:href="#06-vibration-m05c6f48885" x="131.381563" y="24.84208" fill="var(--chart-teal)" stroke="var(--chart-teal)" />
     </g>
    </g>
    <g id="06-vibration-text_24">
     <text x="149.381563" y="27.46708" transform="rotate(-0 149.381563 27.46708)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">90 km/h</text>
    </g>
    <g id="06-vibration-PathCollection_14">
     <path d="M 214.950312 21.84208  L 211.950312 27.84208  L 217.950312 27.84208  L 214.950312 21.84208  z " fill="none" stroke="var(--chart-amber)" />
    </g>
    <g id="06-vibration-text_25">
     <text x="232.950312" y="27.46708" transform="rotate(-0 232.950312 27.46708)" fill="var(--text-primary)" font-size="10" font-family="Arial Unicode MS, Noto Sans CJK SC, sans-serif" text-anchor="start">130 km/h</text>
    </g>
   </g>
  </g>
 </g>
 <defs>
  <clipPath id="06-vibration-pd9e6dd8a67">
   <rect x="112.381563" y="44.843267" width="549.504" height="223.56" />
  </clipPath>
 </defs>
</svg>
</div>
<p class="v-caption">图 6｜2016 年道路研究。车把三轴频率加权后取左右手结果的平均。圆点为 90 km/h，三角为 130 km/h，连线配对同一辆车。F650GS Twin 排量 798 cc，样车改过车把。<a href="#ref-19">[19]</a><a href="#ref-22">[22]</a></p>
</div>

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
