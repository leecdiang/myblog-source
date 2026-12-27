---
lang: zh-CN
title: Intel IBOT 与 Arrow Lake Refresh 的软硬件优化
date: 2026-03-18 12:00:00
categories: Silicon & Circuits
etoc: true
tags:
  - Intel
  - IBOT
  - CPU
  - ArrowLake
  - Silicon
description: "Intel 给 Core Ultra 200S Plus 提高了片间互连频率，还给一部分游戏加了个二进制优化开关。两项改动都可能让 CPU 少等一会儿。"
keywords: Intel IBOT, Intel Binary Optimization Tool, Arrow Lake Refresh, 处理器架构优化, 二进制优化, P-Core E-Core 调度
---

{% note primary %}
我最想看的一组数据，是同一颗 270K Plus 跑同一段游戏，开、关 IBOT 各跑一遍。Intel 发布时给的 15% 用了两颗不同的 CPU。
{% endnote %}

<!-- more -->

## 先看那 15% 是怎么算的

[Intel 发布稿的脚注 3](https://www.intel.com/content/www/us/en/newsroom/news/client-computing/intel-announces-new-intel-core-ultra-200s-plus-series-desktop-processors.html)写得很清楚。Core Ultra 7 270K Plus 对 265K，38 款游戏，1080p 高画质，取平均帧率的几何平均。270K Plus 在支持的游戏里还打开了 Intel Binary Optimization Tool（IBOT）。两套平台这么比，前者最多快 15%。

这次 Arrow Lake Refresh 换掉的东西不少。270K Plus 比 265K 多了四个 E-Core，CPU 和内存控制器之间的片间互连（Die-to-Die，D2D）频率最多提高 900 MHz，官方支持的 DDR5 速率也从 6400 提到了 7200 MT/s。

[OC3D 的配图](https://media.overclock3d.net/2026/03/Intel-Binary-Optimisation-IBOT-Gains.jpg)干脆把“10–40%”印在了 IBOT 上。光看这张图，很容易以为点一下开关就涨这么多。翻回[报道里的游戏对照](https://overclock3d.net/reviews/cpu_mainboard/intel-delivers-a-value-boost-with-its-core-ultra-200s-plus-cpus/)，换的可是整颗处理器。

---

## 二进制优化介入的执行层次

我倒挺喜欢 Intel 在[发布材料](https://download.intel.com/newsroom/2026/ClientComputing/Intel-core-ultra-200s-plus.pdf)里画的这张俄罗斯方块。左右两边的方块一样多，右边摞得更紧。Intel 给的解释是利用编译器和性能分析技术，减少执行时的资源争用，不省掉原本要做的工作。

![Intel 用方块的排列示意同样的工作如何占用更少的周期](silicon-roadmap-20260318.png)

游戏早就编译好了，还能动什么？拿一个分支来说，编译器有源码和中间表示，也能拿着前一次跑出来的分支计数做反馈优化（PGO）。拿到成品的工具看不到当初那套中间表示，倒是能直接看到链接以后两段代码在内存里挨得有多近。

### 表 1：编译期与二进制层优化的比较

| 比较项 | 编译器优化 | 二进制优化的可能做法 |
| :--- | :--- | :--- |
| 处理对象 | 源码和中间表示 | 可执行文件和动态库里的机器码 |
| 可用信息 | 类型、数据流、运行剖面 | 指令地址、实际布局、热点采样 |
| 典型变换 | 循环展开、函数内联、寄存器分配 | 重排基本块、调整热点入口的对齐 |
| 目标处理器 | 编译时可指定指令集和微架构 | 可对已发布的程序再做针对性调整 |

---

## Profiling、指令变换与资源争用

假如要我找一处值得改的地方，我会先用性能监控单元（PMU）采样，看看慢帧里时间花在哪段代码上，分支预测失败和缓存未命中又集中在哪儿。

比如一条分支几乎总往同一边跳，可以试着把常走的几个基本块挨着放，让取指顺着往下走。要是热点在等一次访存，排得再紧，后面的指令也可能一条都发不出去。

这两种情况都可能拉低每周期指令数（IPC）。Intel 公开了优化目标，至于 IBOT 在哪儿采样、何时改写指令，光看那张方块图猜不出来。

---

## D2D 提频能省掉哪段等待

Core Ultra 200S 采用分 Tile 结构，Compute Tile 和 SoC Tile 经 Foveros 封装连接。核心要去内存取数，得跨过这段互连，去找 SoC Tile 上的内存控制器。D2D 提频有机会缩短这趟往返。

等数据时能做点什么，得看下一条指令。比如遍历链表，读出当前节点的 `next` 才知道下一次该去哪里取数。换成遍历两条互不相干的链表，第一条还在等，第二条就有机会先往前走一步。指令重排能利用的是这种空当。

{% raw %}
<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="串行与重叠访存的时间示意">
<svg viewBox="0 0 720 270" role="img" aria-label="同一条链先取 A 再取 A 的后继。两条独立的链可以分别取 A 和 B，两次访存的等待时间部分重叠。"><g class="v-ink" font-size="17"><text x="18" y="34">同一条链</text><text x="18" y="147">两条独立的链</text><text x="596" y="253">时间 →</text></g><g fill="var(--chart-blue)" fill-opacity=".14" stroke="var(--chart-blue)"><rect x="158" y="48" width="242" height="40" rx="5"/><rect x="158" y="128" width="242" height="40" rx="5"/></g><g fill="var(--chart-teal)" fill-opacity=".14" stroke="var(--chart-teal)"><rect x="407" y="48" width="242" height="40" rx="5"/><rect x="215" y="176" width="242" height="40" rx="5"/></g><g class="v-ink" font-size="17" text-anchor="middle"><text x="279" y="74">读 A</text><text x="528" y="74">读 A 的后继</text><text x="279" y="154">读 A</text><text x="336" y="202">读 B</text></g><path d="M400 34V108M158 231H670" stroke="var(--text-muted)" fill="none" stroke-dasharray="5 4"/><text class="v-sub" x="413" y="32" font-size="15">拿到 next</text></svg>
</div>
<p class="v-caption">图 1｜假设每次访存一样慢。下图让两次等待重叠，一次访存的延迟没变。这里画的是数据依赖，方框长度不代表实测时间。</p>
</div>
{% endraw %}

如果在运行时做分析和改写，这部分工作本身也要占用 CPU 时间和带宽。把多出来的 900 MHz 算成给 IBOT 预留的带宽，连单位都对不上。还得知道通路宽度、利用率，以及两边究竟有多少请求要过这条通路。

## 我会怎么测

### 游戏

[Intel 的说明](https://www.intel.com/content/www/us/en/support/articles/000102604/processors.html)里，IBOT 的开关在 Intel Application Optimization（APO）的高级模式下。先挑一款在这台机器上能单独切换 IBOT 的游戏。固定游戏版本、内存设置、画质和 APO 的其他选项，关掉帧生成，开、关 IBOT 各重复跑几遍同一段场景。

我想先把原生帧的耗时分布画出来，看看最慢的那批帧有没有变快，再看平均 FPS 和 1% Low。要是慢帧还在原来的位置，就回头看那几帧的 CPU 采样。显示器上多了几张插出来的帧，解释不了主线程为什么卡在这里。

### 编译和工程加载

换成编译代码，我会固定源码、并行度和缓存状态，先量整次构建花了多久，再把长时间停顿和线程在 P-Core、E-Core 之间的迁移记录对起来。加载大型工程时，还得先把等磁盘的时间分出去。这是排查 CPU 瓶颈的办法，IBOT 的游戏支持列表里查不到这些负载。

上面的游戏对照即使跑出了差距，开关两边的 D2D 频率也是同一个设置。想给那 900 MHz 单独算一笔账，还得有办法只改 D2D。
