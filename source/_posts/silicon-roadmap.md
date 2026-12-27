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
description: "Core Ultra 200S Plus 的片间互连最多提频 900 MHz，部分游戏还能开启 IBOT。用两次链表访问，看看缩短一次访存的延迟和让两次访存重叠各能省下多少时间。"
keywords: Intel IBOT, Intel Binary Optimization Tool, Arrow Lake Refresh, 处理器架构优化, 二进制优化, P-Core E-Core 调度
---

{% note primary %}
我想知道在同一颗 270K Plus 上，开关 IBOT 能差多少。Intel 发布时给出的 15% 比的是两颗不同的 CPU。
{% endnote %}

<!-- more -->

## 先看那 15% 是怎么算的

[Intel 发布稿的脚注 3](https://www.intel.com/content/www/us/en/newsroom/news/client-computing/intel-announces-new-intel-core-ultra-200s-plus-series-desktop-processors.html)列了测试条件。Core Ultra 7 270K Plus 和 265K 各跑 38 款游戏，1080p 高画质，取各款游戏平均帧率的几何平均。270K Plus 在支持的游戏里还打开了 Intel Binary Optimization Tool（IBOT）。Intel 报告的提升最高为 15%。

两颗 CPU 的硬件也有差异。270K Plus 比 265K 多了四个 E-Core，CPU 和内存控制器之间的片间互连（Die-to-Die，D2D）频率最多提高 900 MHz，官方支持的 DDR5 速率也从 6400 提到了 7200 MT/s。

[OC3D 的配图](https://media.overclock3d.net/2026/03/Intel-Binary-Optimisation-IBOT-Gains.jpg)把“10–40%”写在了 IBOT 旁边。要是只看图，我会把这个数读成开关 IBOT 的差值。[报道里的游戏对照](https://overclock3d.net/reviews/cpu_mainboard/intel-delivers-a-value-boost-with-its-core-ultra-200s-plus-cpus/)换了处理器，还是没法单独看出 IBOT 的贡献。

---

## 二进制优化介入的执行层次

Intel 在[发布材料](https://download.intel.com/newsroom/2026/ClientComputing/Intel-core-ultra-200s-plus.pdf)里用俄罗斯方块解释 IBOT。左右两边的方块一样多，右边摞得更紧。按 Intel 的说法，工具利用编译器和性能分析技术减少执行时的资源争用，用更少的周期完成同样的工作。

![Intel 用方块的排列示意同样的工作如何占用更少的周期](silicon-roadmap-20260318.png)

游戏发布前，编译器可以用前一次运行收集的分支计数做反馈优化（PGO）。游戏发布以后，手里只有可执行文件，少了编译时的中间表示，却能直接看到链接器最终把哪几个基本块排在了一起。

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

比如一条条件分支几乎总往同一边跳，可以试着把常走的路径排成顺序执行，把很少走的分支挪远一点。这样一来，同一条指令缓存行里能多放几条接下来要执行的指令。要是热点在等数据缓存未命中的那次读，光改代码布局就帮不上多少忙。

取指跟不上、操作数迟迟没到，都可能拉低每周期完成的指令数（IPC）。只看 IPC 分不出这两种情况。上面是我会查的两处，Intel 的方块图没有交代 IBOT 具体采哪些事件，又会改哪些指令。

---

## D2D 提频能省掉哪段等待

Core Ultra 200S 采用分 Tile 结构，Compute Tile 和 SoC Tile 经 Foveros 封装连接。核心要去内存取数，得跨过这段互连，去找 SoC Tile 上的内存控制器。D2D 提频有机会缩短这趟往返。

有多少等待时间会算进整段程序的耗时，还得看指令之间的依赖。遍历一条链表，读出当前节点的 `next` 才知道下一个地址。交替遍历两条独立的链表，第一条的读请求还没返回，第二条的请求就可以发出去了。

{% raw %}
<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="串行与重叠访存的时间示意">
<svg viewBox="0 0 720 270" role="img" aria-label="同一条链先取 A 再取 A 的后继。两条独立的链可以分别取 A 和 B，两次访存的等待时间部分重叠。"><g class="v-ink" font-size="17"><text x="18" y="34">同一条链</text><text x="18" y="147">两条独立的链</text><text x="596" y="253">时间 →</text></g><g fill="var(--chart-blue)" fill-opacity=".14" stroke="var(--chart-blue)"><rect x="158" y="48" width="242" height="40" rx="5"/><rect x="158" y="128" width="242" height="40" rx="5"/></g><g fill="var(--chart-teal)" fill-opacity=".14" stroke="var(--chart-teal)"><rect x="407" y="48" width="242" height="40" rx="5"/><rect x="215" y="176" width="242" height="40" rx="5"/></g><g class="v-ink" font-size="17" text-anchor="middle"><text x="279" y="74">读 A</text><text x="528" y="74">读 A 的后继</text><text x="279" y="154">读 A</text><text x="336" y="202">读 B</text></g><path d="M400 34V108M158 231H670" stroke="var(--text-muted)" fill="none" stroke-dasharray="5 4"/><text class="v-sub" x="413" y="32" font-size="15">拿到 next</text></svg>
</div>
<p class="v-caption">图 1｜假设每次访存一样慢。下半行的两次等待有一段重叠，单次访存的延迟没变。方框长度仅示意。</p>
</div>
{% endraw %}

假设图中每次读从发出请求到数据返回都要 `L` 个周期。沿同一条链读，第一次返回后立刻发出第二次请求，两次合计 `2L`。换成两条独立的链，第二次请求晚 `d` 个周期发出，若 `d < L`，从第一次发出到两次都返回只用 `L + d` 个周期。重排指令可以让第二次读早些发出，D2D 提频则可能缩短 `L` 里花在片间传输上的那一段。

那 900 MHz 又能多给多少带宽？把通路位宽、每周期传输次数和增加的频率相乘，算出的是理论带宽的增量。要估计还有多少余量，得测游戏本身的流量。至于分析和改写指令的开销，还得先弄清哪些工作在运行时做，其中有多少请求要跨 Tile。

## 我会怎么测

### 游戏

[Intel 的说明](https://www.intel.com/content/www/us/en/support/articles/000102604/processors.html)里，IBOT 的开关在 Intel Application Optimization（APO）的高级模式下。先挑一款在这台机器上能单独切换 IBOT 的游戏。固定游戏版本、内存设置、画质和 APO 的其他选项，关掉帧生成，开、关 IBOT 各重复跑几遍同一段场景。

我想先看原生帧的耗时分布，再看平均 FPS 和 1% Low。帧生成能增加屏幕上显示的帧数，我关心的是游戏线程算完原来那一帧花了多久。要是两次都在同一个场景掉帧，就把这几帧的 CPU 采样拿出来对照。

这样测，D2D 频率始终是同一个设置。要单独量出那 900 MHz 的贡献，还得固定 IBOT 和内存参数，只改 D2D 频率。

### 编译和工程加载

编译代码和加载大型工程都不在这份游戏支持列表里。我对这两类负载感兴趣，主要想知道长时间停顿出在哪儿。

编译时我会固定源码、并行度和缓存状态，先量整次构建花了多久。遇到某个编译任务特别慢，就把它的运行时间线和 P-Core、E-Core 之间的线程迁移记录对起来。加载大型工程时，我会先把等磁盘的时间分出去，再看 CPU 上的停顿。
