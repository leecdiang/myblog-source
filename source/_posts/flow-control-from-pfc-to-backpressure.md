---
title: "PFC、Credit 与 ready/valid：流控机制比较"
date: 2026-11-05 17:30:00
updated: 2026-11-05 20:23:54
lang: zh-CN
published: true
categories: Silicon & Circuits
tags:
  - 网络流控
  - RDMA
  - 计算机体系结构
  - FPGA
  - 以太网
etoc: true
toc:
  max_depth: 2
description: "同样是发不出去，有时是上游收到了暂停帧，有时是额度没回来，有时只是下一级这一拍接不住。"
mathjax: true
---

{% note primary %}
RTL 里有个叫 <code>credit</code> 的寄存器。我想知道它在数接收端的空位，还是在给本地队列限速，先看哪个信号让它加一。
{% endnote %}

<!-- more -->

## 1. 两路 400G 挤一个出口

假设两条 400 Gb/s 输入同时流向一条 400 Gb/s 输出。即使每一条链路都在正常工作，交换机仍然会以大约 400 Gb/s 的净速度积累数据。持续 10 μs，就是额外的 500,000 字节，约 488 KiB。这里暂时忽略链路开销，只计算输入与输出速率之差。

缓冲可以吸收短时突发，无法长期抵消持续的输入、输出速率差。对尚未溢出的队列，占用量变化可由以下收支关系描述：

{% raw %}
<p><strong>队列增量 = 到达的数据量 − 成功送出的数据量。</strong></p>
{% endraw %}

要让这条队列短下来，得找到谁还能少发一点。图 1 里的几个发送者，有的离它只有一跳，有的在另一台机器上。从发现快满了到对方真的停下来，这段时间里的数据还得有地方放。

{% visual_svg flow-control/fig01_scope %}
图 1｜沿报文路径寻找控制边界。PCIe credit、片内握手、以太网链路级暂停和端到端控制可以同时存在；箭头表示作用范围，不是完整协议栈。依据 <a href="#ref-1">[1]</a>、<a href="#ref-13">[13]</a>、<a href="#ref-15">[15]</a>、<a href="#ref-16">[16]</a> 绘制。
{% endvisual_svg %}

{% raw %}
<div class="v-figure"><table class="v-matrix"><thead><tr><th>问题</th><th>控制依据</th><th>典型机制</th></tr></thead><tbody><tr><td>流量控制</td><td>接收资源还能承受多少</td><td>PAUSE / PFC、buffer credit、rwnd</td></tr><tr><td>拥塞控制</td><td>共享网络是否正在积压</td><td>DCQCN、DCTCP、TIMELY、HPCC</td></tr><tr><td>流量整形</td><td>本端设定的速率与突发预算</td><td>Token Bucket、发送 pacing</td></tr></tbody></table><p class="v-caption">表 1｜按主要控制目标分类。pacing 是发包节奏的执行手段，也可以接受拥塞控制器给出的目标速率；三个类别并非互斥的硬件分区。</p></div>
{% endraw %}

PAUSE、PFC 让上一跳停发。ECN 标记告诉端点路径上有拥塞，减多少由端点算法决定。固定限速的整形器（shaper）则可以在网络空闲时照样限速。<sup class="cite"><a href="#ref-1">[1]</a></sup><sup class="cite"><a href="#ref-6">[6]</a></sup><sup class="cite"><a href="#ref-20">[20]</a></sup>

## 2. PAUSE 与 PFC：链路暂停与优先级粒度

PAUSE 与 PFC 通过相邻设备间的控制消息限制发送：当 B 的接收缓冲趋于耗尽，B 请求相邻的 A 暂停朝这一方向发送普通数据帧。

传统以太网 PAUSE，也就是常说的 802.3x 流控，不区分这些数据属于哪个业务。PFC，Priority-based Flow Control，则把暂停粒度细化到最多 8 个优先级。这里的“8 个”是协议可表达的粒度，不等于每台设备都能同时启用 8 个无损队列。<sup class="cite"><a href="#ref-1">[1]</a></sup><sup class="cite"><a href="#ref-2">[2]</a></sup><sup class="cite"><a href="#ref-3">[3]</a></sup>

{% visual_svg flow-control/fig02_pause_pfc %}
图 2｜同样是 B 要求 A 停发，PAUSE 不区分普通数据帧的优先级，PFC 可以只暂停指定优先级。示例选择 priority 3，没有赋予它固定业务含义；控制帧不画入这组业务条带。来源：<a href="#ref-1">[1]</a>、<a href="#ref-2">[2]</a>。
{% endvisual_svg %}
{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/pfc-mechanism.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/pfc-mechanism.png" alt="Switch1 的 level 7 缓冲越过阈值，向 Switch0 返回 PFC Pause。" loading="lazy" /></a><p class="v-caption">Switch1 的 level 7 缓冲越过了红线。Pause 发给左边的 Switch0，约束这两个端口之间的发送。 来源：<a href="https://www.techscience.com/cmc/v75n1/51518/html">Jin Wang et al. (2023), Figure 1</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

PFC 暂停链路上的优先级类别，不能直接选择单个 QP（Queue Pair，队列对）。多个 QP 映射到同一优先级时，会同时受到暂停影响；报文分类与硬件队列之间的映射，则取决于设备配置。

暂停请求具有方向性。B 发出的请求约束 A 向 B 的相应发送，不会自动停止 B 向 A 的反向数据，也不等于关闭全双工端口。定时器到期或收到恢复指示后，发送可以继续。<sup class="cite"><a href="#ref-2">[2]</a></sup><sup class="cite"><a href="#ref-3">[3]</a></sup>

这些控制消息由相邻设备处理。NIC 与交换机之间可以运行，交换机与交换机之间也可以运行。普通以太网业务也可以使用这些机制。

## 3. 反馈延迟与 headroom 预算

假如等到接收缓冲区满了才发 PFC，暂停帧还没到对端，路上的数据就已经放不下了。<sup class="cite"><a href="#ref-3">[3]</a></sup>

{% visual_svg flow-control/fig03_stop_delay %}
图 3｜从触发 XOFF 到最后一批不可避免的数据抵达，存在非零的停止生效时间。接收端必须为这段时间预留 headroom。时序为示意，不按实际比例绘制。来源：<a href="#ref-3">[3]</a>。
{% endvisual_svg %}

这块预留空间就是 **headroom**。在“单个输入以固定速率持续到达、接收端暂时完全不排空”的保守模型中：

{% raw %}
<p><code>H ≥ R<sub>in</sub> × T<sub>stop</sub> + B<sub>margin</sub></code></p>
{% endraw %}

H 为预留字节数，R<sub>in</sub> 为流入该缓冲区的字节速率，T<sub>stop</sub> 覆盖从触发暂停到最后一批不可避免的数据抵达的时间，B<sub>margin</sub> 为未建模的实现裕量。整帧尾部和链路在途数据若已折算进 T<sub>stop</sub>，便不应再作为独立项重复计入。

400 Gb/s 换算成字节速率是 50 GB/s。假设 T<sub>stop</sub> 为 2 μs，发出暂停请求后还要接住 **100,000 B，约 97.7 KiB**，另加上式里的实现裕量。

{% visual_svg flow-control/fig04_headroom_theory %}
图 4｜理论缓冲需求 H = R × T。两轴均为线性刻度，GB 与 Gb 使用十进制，KiB = 1024 B。假设输入保持标称速率、暂停生效前没有排空，不含额外裕量。<a href="reproduce/headroom_theory.csv">查看各点的计算值（CSV）</a>
{% endvisual_svg %}

共享缓冲的预算还受分配粒度、控制消息排队及多输入并发影响。估计共享池总增量时，应累计所有相关输入并扣除期间排空量，不能以单端口线速代替共享池的实际输入。

常见的 XOFF 与 XON 阈值也不相同：较高的 XOFF 触发暂停，降到较低的 XON 后再允许恢复，形成迟滞，避免占用量在一个阈值附近来回波动。具体阈值必须服从设备的缓冲架构。<sup class="cite"><a href="#ref-3">[3]</a></sup>

## 4. 暂停粒度与拥塞传播

考虑两条业务 A、B：它们经过同一条上游链路，使用同一优先级，但随后走向不同目的地。A 的目的方向拥塞，B 的目的方向空闲。一旦共享上游链路上的这个优先级被暂停，B 也要停。

给 B 另开一个 QP 也无济于事。只要还走这条链路，仍被映射到这一优先级，收到的就是同一条暂停命令。<sup class="cite"><a href="#ref-4">[4]</a></sup>

{% visual_svg flow-control/fig05_hol %}
图 5｜A、B 共享上游链路的 priority 3。A 所在方向拥塞后，该优先级被暂停，去往空闲方向的 B 也受影响。下方为背压继续向上游传播的示意；每一跳生成自己的流控消息，并不是把原 PFC 帧一路转发。参考 <a href="#ref-4">[4]</a>、<a href="#ref-5">[5]</a>。
{% endvisual_svg %}
{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/pfc-propagation.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/pfc-propagation.png" alt="长流 F1 与突发短流共享上游路径，黑色箭头表示暂停方向。" loading="lazy" /></a><p class="v-caption">Wang 等人的 NS-3 仿真拓扑。看黑色箭头，S1 要求 S0 暂停，随后发长流 F1 的 H1 也收到了暂停帧。 来源：<a href="https://www.techscience.com/cmc/v75n1/51518/html">Jin Wang et al. (2023), Figure 3</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/pfc-hol-blocking.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/pfc-hol-blocking.png" alt="队头的橙色流被堵住，后面的绿色流也无法去往空闲出口。" loading="lazy" /></a><p class="v-caption">Ingress1 的队头是去 Egress2 的橙色包。Egress1 还有空位，排在橙色包后面的绿色包却过不去。 来源：<a href="https://www.techscience.com/cmc/v75n1/51518/html">Jin Wang et al. (2023), Figure 2</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

暂停沿上游传了好几跳，会不会死锁？要看这些缓冲区有没有形成循环等待。另一种故障是某台设备持续发出异常的暂停消息，造成 PFC storm。<sup class="cite"><a href="#ref-5">[5]</a></sup>

### 论文导读：victim flow 与部署故障

在 Zhu 等人 2015 年的 DCQCN 论文 §2.2 图 4 里，拥塞发生在去 R 的路上，受牵连的却是去 VR 的流量。沿 Pause 的方向往回找，就能看到这两条路在哪里共用了一段上行链路。Guo 等人的 *RDMA over Commodity Ethernet at Scale* 在 §4.2 和 §4.3 分别记录了死锁和 PFC storm，后者还给出了网卡与交换机两端的看门狗方案。

{% raw %}
<p><a class="glass-pill" href="https://conferences.sigcomm.org/sigcomm/2015/pdf/papers/p523.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> DCQCN · SIGCOMM 2015</a> <a class="glass-pill" href="https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/rdma_sigcomm2016.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> RDMA at Scale · SIGCOMM 2016</a></p>
{% endraw %}

## 5. ECN 与 DCQCN 的端到端控制路径

PFC 限制相邻链路上的瞬时发送，但不负责为各源端分配长期可持续的速率。DCQCN（Data Center Quantized Congestion Notification）在 RoCEv2 中采用 ECN 标记、接收端反馈与发送端调速构成闭环。<sup class="cite"><a href="#ref-4">[4]</a></sup>

ECN 是 Explicit Congestion Notification，显式拥塞通知。对具备 ECN 能力的 IP 流量，交换机可以按拥塞判定规则将报文标为 CE，Congestion Experienced。这里的 CE 传达“路径上出现了拥塞”，本身不规定发送方应该减速多少。<sup class="cite"><a href="#ref-6">[6]</a></sup>

在 DCQCN 所描述的 RoCEv2 控制链路中，接收端收到被标记的报文后，向发送端反馈 CNP，即 Congestion Notification Packet。发送端再根据反馈更新发送速率，并在后续过程中探测恢复。接收端可以限制 CNP 的生成频率，因此不能把每个 CE 报文与一个 CNP 机械地一一对应。<sup class="cite"><a href="#ref-4">[4]</a></sup>

{% visual_svg flow-control/fig06_dcqcn %}
图 6｜顺着箭头看一次反馈，交换机标记、接收端发 CNP、发送端调速。来源：<a href="#ref-4">[4]</a>、<a href="#ref-6">[6]</a>。
{% endvisual_svg %}
{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/dcqcn-vs-timely-hpcc.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/dcqcn-vs-timely-hpcc.png" alt="突发流量下，DCQCN、TIMELY、HPCC 和 FACC 的队列长度与发送速率。" loading="lazy" /></a><p class="v-caption">He 等人的 NS-3 突发流量仿真。左图是 P1 队列长度的最大值和平均值，右图是发送端 S0 的速率随时间的变化。 来源：<a href="https://link.springer.com/article/10.1186/s13677-025-00830-0">Xin He et al. (2025), Figure 2</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

DCQCN 根据算法状态决定降速和恢复幅度。收到一个 CNP 后减多少，要看当前速率和之前收到的反馈。反馈还在路上时，突发流量可能已经把缓冲区填满，这时 PFC 就有了用处。

“ECN 阈值低于 PFC 阈值”的配置意图，是使端到端反馈在紧急暂停前发挥作用。但 ECN 可能观察出口队列，PFC 可能观察入口优先级组及共享池；若计量对象不同，阈值的数值大小便不能直接比较。DCQCN 论文对缓冲架构与阈值配置的讨论，应在这一前提下理解。<sup class="cite"><a href="#ref-4">[4]</a></sup>

### 论文导读：ECN 标记与拥塞控制算法

读 **DCQCN** 的 §3，可以对照图 6，看看哪些事件会触发速率降低与恢复。再翻到 **DCTCP** 的 §3，同样是 ECN 标记，发送端根据收到的反馈估计有多大比例的数据遇到了拥塞，调的是 TCP 拥塞窗口。<sup class="cite"><a href="#ref-7">[7]</a></sup><sup class="cite"><a href="#ref-8">[8]</a></sup>

{% raw %}
<p><a class="glass-pill" href="https://conferences.sigcomm.org/sigcomm/2015/pdf/papers/p523.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> DCQCN · 源端速率控制</a> <a class="glass-pill" href="https://www.microsoft.com/en-us/research/wp-content/uploads/2017/01/dctcp-sigcomm2010.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> DCTCP · TCP 窗口控制</a></p>
{% endraw %}

## 6. RTT 与遥测提供的拥塞观测

名字里都有 QCN，反馈却不走同一条路。二层以太网的 QCN（Quantized Congestion Notification）由拥塞点直接通知支持限速的源端。回看图 6，DCQCN 的 CNP 则由接收端发出。<sup class="cite"><a href="#ref-9">[9]</a></sup>

TIMELY 选择 RTT，即往返时延，尤其关注时延变化。队列开始积压，报文往返往往会变慢；难点是测量精度，以及如何把排队变化与其他时延波动区分开。HPCC 则使用 INT，In-band Network Telemetry，带内网络遥测，让端点获得更具体的链路负载信息。更丰富的观测也要求网络设备与端点支持相应机制。<sup class="cite"><a href="#ref-10">[10]</a></sup><sup class="cite"><a href="#ref-11">[11]</a></sup>

{% visual_svg flow-control/fig07_signals %}
图 7｜看中间两列。交换机标了 CE，谁把它报告给源端？如果改用 RTT 或带内遥测，源端又得读哪些信息？来源：<a href="#ref-4">[4]</a>、<a href="#ref-9">[9]</a>–<a href="#ref-11">[11]</a>。
{% endvisual_svg %}
{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/switch-queue-comparison.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/switch-queue-comparison.png" alt="ICC、DCQCN、TIMELY 和 PCN 在突发流量下的交换机队列长度。" loading="lazy" /></a><p class="v-caption">Wang 等人的 NS-3 仿真。纵轴是交换机 S0 的队列长度（Mb）。四条曲线的峰值很接近，差别主要出现在峰值之后的排空过程。 来源：<a href="https://www.techscience.com/cmc/v75n1/51518/html">Jin Wang et al. (2023), Figure 11</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

{% raw %}
<div class="v-figure paper-figure"><a href="/images/flow-control-papers/burst-throughput-recovery.png" target="_blank" rel="noopener"><img src="/images/flow-control-papers/burst-throughput-recovery.png" alt="并发突发流量下长流 F1 的吞吐恢复曲线。" loading="lazy" /></a><p class="v-caption">同一篇论文中，作者单独追踪了受暂停波及的长流 F1。100 Gb/s 链路上，F1 的吞吐一度掉到接近零。横轴是时间（ms），纵轴是吞吐（Gb/s）。 来源：<a href="https://www.techscience.com/cmc/v75n1/51518/html">Jin Wang et al. (2023), Figure 5</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。原图未修改；点击查看大图。</p></div>
{% endraw %}

### 论文导读：拥塞信号与反馈控制的取舍

读 TIMELY 时，我会先看它怎样利用网卡测时、在主机端算 RTT 梯度。换到 HPCC，沿途链路的负载已经写进了包里，新的问题是反馈回到发送端时，这些读数还有多新。

{% raw %}
<p><a class="glass-pill" href="https://research.google/pubs/timely-rtt-based-congestion-control-for-the-datacenter/" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> TIMELY · SIGCOMM 2015</a> <a class="glass-pill" href="https://liyuliang001.github.io/publications/hpcc.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> HPCC · SIGCOMM 2019</a></p>
{% endraw %}

## 7. Credit：接收空间授权

PAUSE/PFC 允许数据持续前进，等接收资源紧张时再要求停下。另一条思路是：发送者先确认自己持有接收端授予的空间额度，额度足够才允许发送。

假设接收端有 8 个等大的缓冲槽，其中 5 个已经占用。在暂时没有在途数据、双方状态已经同步的简化时刻，发送端可以持有 3 个可用 credit。发送一份数据，消耗一个 credit；接收端释放槽位并把可用额度反馈回来，发送者才能再次使用它。

{% visual_svg flow-control/fig08_credit_ledger %}
图 8｜以一个 credit 对应一个固定槽位的教学模型说明空间许可。真实协议可能按字节、块或不同报文类别计数，并通过累计计数更新额度；“返还 credit”不要求逐条发送确认。参考 <a href="#ref-12">[12]</a>、<a href="#ref-13">[13]</a>。
{% endvisual_svg %}

回到图 8。接收端又腾出一个槽，现在有 4 个空位。更新还在路上，发送端看到的仍然是 3。反过来，发送端用掉一个 credit，包还没到，接收端也得替它留好那个位置。

InfiniBand 的数据虚拟通道按链路管理 credit。PCIe 也有接收流控额度。以 AMD 7 系列 PCIe IP 为例，Posted、Non-Posted、Completion 各自分 Header 和 Data 两类，共六组 credit。<sup class="cite"><a href="#ref-12">[12]</a></sup><sup class="cite"><a href="#ref-13">[13]</a></sup>

### credit 循环时间对吞吐的约束

设通道共有 B<sub>credit</sub> 字节的循环额度，每笔额度从消耗到重新可用都要等 T<sub>return</sub> 秒。链路容量 C 和平均发送速率 R 都按字节每秒算，有

{% raw %}
<p><code>R ≤ min(C, B<sub>credit</sub> / T<sub>return</sub>)</code></p>
{% endraw %}

把图 9 里的 128 KiB 循环额度放到 400 Gb/s 链路上，按线速连续发约 2.62 μs 就花完了。要是额度转一圈得 4 μs，发送端就得停下来等。每 4 μs 最多送出 131,072 B，乘 8 换成比特，平均速率上限约为 262.1 Gb/s。这里忽略报文开销、仲裁和其他资源瓶颈。

前面的 97.7 KiB 是发出暂停以后还得留出的缓冲。这里的 128 KiB 决定发送端在等反馈时，最多能先发出去多少字节。

{% visual_svg flow-control/fig09_credit_window %}
图 9｜128 KiB 循环额度的理论速率上界。沿横轴从 4 μs 往左看，回到 2 μs 时，额度本身允许约 524.3 Gb/s，曲线却停在了 400 Gb/s。两轴均为线性刻度。<a href="reproduce/credit_window_theory.csv">对照限速前后的计算值（CSV）</a>
{% endvisual_svg %}

### 延伸阅读：跨链路的 credit 控制

InfiniBand 与 PCIe 文档里，额度约束的是相邻设备。ExpressPass 把 credit 用到了数据中心的端到端拥塞控制上。读这篇论文时可以顺着 credit 走一遍，看看沿途的限速怎样约束反方向发来的数据。<sup class="cite"><a href="#ref-14">[14]</a></sup>

{% raw %}
<p><a class="glass-pill" href="https://www.mellanox.com/pdf/whitepapers/IB_Intro_WP_190.pdf" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> InfiniBand · 架构资料</a> <a class="glass-pill" href="https://research.google/pubs/credit-scheduled-delay-bounded-congestion-control-for-datacenters/" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> ExpressPass · SIGCOMM 2017</a></p>
{% endraw %}

## 8. ready/valid 的周期级接收约束

在片内可停顿接口中，接收能力可以由 `ready` 直接表达，反馈范围缩短到相邻模块及其流水级。

以 AXI-Stream 为例：发送方用 `TVALID` 表示当前数据有效，接收方用 `TREADY` 表示这一拍可以接收。只有在时钟上升沿二者同时为高，才完成一次传输。遇到 `TVALID=1`、`TREADY=0`，发送方必须保持有效数据和相关控制信息，等到握手成功；发送方也不能把“先等到 ready”作为提出 valid 的前提。<sup class="cite"><a href="#ref-15">[15]</a></sup>

{% visual_svg flow-control/fig10_ready_valid %}
图 10｜每列是一个时钟上升沿。先遮住最后一行，沿着 TVALID 和 TREADY 往右数，B 究竟在哪个沿被接走？来源：<a href="#ref-15">[15]</a>。
{% endvisual_svg %}

下面是用于说明规则的 SystemVerilog 节选。断言中的 `tdata`、`tkeep`、`tlast` 是示例接口已声明的信号；真实设计还有其他有效负载边带时，也应一起检查。

```systemverilog
// Sampling and state updates use the rising edge of clk.
wire fire = tvalid && tready;

// A stalled beat must remain valid and unchanged until acceptance.
assert property (@(posedge clk) disable iff (!rst_n)
    tvalid && !tready |=>
        tvalid && $stable({tdata, tkeep, tlast}));
```

第 2、3 个沿都没接走 B。上面的断言在这两个沿各触发一次，分别检查第 3、4 个沿的 B 有没有变。到第 4 个沿，`fire` 才对 B 成立。五个沿一共只接走 A、B、C 三拍。

要查整个 FIFO 有没有漏拍，还得对照输入、输出的握手计数和数据顺序。复位、跨时钟域和计数器实现也得另查。

### 片内背压与链路流控的衔接

接收 DMA 处理变慢可能引起内部 FIFO 积压，并通过 ready/valid 向上游模块传播。要将片内压力转换为链路 PFC，还需要缓冲监测、优先级映射与控制帧生成逻辑，明确触发时机及暂停类别；单独拉低内部 `ready` 并不会完成这一转换。

可停顿内部接口能够等待，已进入物理链路的数据却无法撤回。无法及时停止的外部输入必须由缓冲吸收，否则可能丢弃。`almost_full` 阈值同样需要覆盖检测、流水与背压传播期间的新增数据，其预算结构与 headroom 相近，但反馈距离和数据单位不同。

**AXI-Stream 规范 §2.2** 把两端的义务分开写了。接收端可以等到看到有效数据再拉高 TREADY，发送端若也打算等对方先动，两边就可能一直等下去。

{% raw %}
<p><a class="glass-pill" href="https://documentation-service.arm.com/static/64819f1516f0f201aa6b963c" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> AMBA AXI-Stream · IHI 0051B</a></p>
{% endraw %}

## 9. 接收资源不足：TCP 窗口与 RDMA 的 RNR

TCP 同时面对两个限制。接收窗口 **rwnd** 是接收端通告的接收空间约束；拥塞窗口 **cwnd** 是发送端维护的网络拥塞约束。为理解窗口大小的作用，可以把允许新增的在途字节近似写成：<sup class="cite"><a href="#ref-16">[16]</a></sup><sup class="cite"><a href="#ref-17">[17]</a></sup>

{% raw %}
<div class="table-container" tabindex="0" role="region" aria-label="TCP 发送窗口公式，可横向滚动"><p><code>新增可发送量 ≈ max(0, min(rwnd, cwnd) − FlightSize)</code></p></div>
{% endraw %}

FlightSize 表示已经发送、尚未被确认的数据量。这个简化式省略了重传恢复、窗口边缘与实际发包节奏等细节，但能说明：接收方空间很多，网络拥塞仍然可以限制发送；网络很空闲，接收方没有空间也不能无限灌入。

{% visual_svg flow-control/fig11_receiver_resources %}
图 11｜两类端到端接收约束。左侧为 TCP 简化窗口算例：rwnd = 64 KiB、cwnd = 256 KiB、FlightSize = 48 KiB，新增余量为 16 KiB。右侧为 RC RDMA 的接收 WQE 资源反馈，不是交换机队列告警。来源：<a href="#ref-16">[16]</a>–<a href="#ref-19">[19]</a>。
{% endvisual_svg %}

远程直接内存访问（RDMA）还会碰到另一种接收资源。在可靠连接（RC）上发起 SEND 或 RDMA WRITE with Immediate，接收端得提前准备好接收工作队列项（Receive WQE）。找不到可用的接收 WQE 时，网卡可能返回 **RNR NAK**（Receiver Not Ready Negative Acknowledgement），请求方按配置等待、重试。<sup class="cite"><a href="#ref-18">[18]</a></sup>

WRITE with Immediate 的数据写入指定的远端地址，接收 WQE 用来产生接收完成通知。普通 RDMA WRITE 和 RDMA READ 都不消耗这种接收 WQE。[四种 RDMA 操作](/2026/11/25/rdma-four-operations/)里有个 4 KiB 的例子。<sup class="cite"><a href="#ref-18">[18]</a></sup><sup class="cite"><a href="#ref-19">[19]</a></sup>

应用自己的环形队列还可能需要另一套 credit。哪怕网卡的操作已经完成，应用也未必腾出了下一个槽位。

## 10. 接收额度、整形资格与队列调度

回到那个叫 `credit` 的寄存器。顺着加法器的使能信号往回找，是本地计时器到点了，还是收到对端发来的可用空间更新？

令牌桶（Token Bucket）按本地配置的速率补充令牌，发送消耗令牌。若桶容量为 B，补充速率为 r，那么在任意长度为 Δt 的区间里，理想字节模型允许的发送量满足<sup class="cite"><a href="#ref-20">[20]</a></sup>

{% raw %}
<p><code>发送字节数 ≤ B + r × Δt</code></p>
{% endraw %}

B 允许短时突发。桶里攒够了令牌，短时间内就能跑得比 r 快。把 Δt 拉长，B 摊到每秒的份额越来越小，平均速率上限才趋近于 r。具体实现还要考虑整包发送与记账粒度。

{% visual_svg flow-control/fig12_tokens %}
图 12｜同样是计数器，“为什么增加”决定了含义。令牌桶按时间补充预算，接收 buffer credit 对应下游释放并重新授予的空间。下方表示调度、速率资格与暂停条件共同约束发送的概念关系，不规定固定的硬件排列顺序。参考 <a href="#ref-13">[13]</a>、<a href="#ref-20">[20]</a>。
{% endvisual_svg %}

以太网 AVB/TSN 的 Credit-Based Shaper 根据发送与空闲阶段的斜率更新 credit，用于仲裁和带宽分配。换成 PCIe 或 InfiniBand 的接收 credit，本地多等几个时钟，等不出对端的空位。<sup class="cite"><a href="#ref-21">[21]</a></sup>

轮询或加权调度解决的是“现在有好几条队列都能发，选谁”。shaper 决定速率资格，PFC 可能让某个优先级暂时失去发送资格，拥塞控制器还可以动态修改目标速率。<sup class="cite"><a href="#ref-20">[20]</a></sup>

## 11. 网卡停在哪儿了

在 NIC 的发送路径上，数据可能还没从主机内存取回来，也可能已经进了队列，却轮不到它发。再看接收端，DMA 写不动了，压力会沿着哪条路传回去？

{% visual_svg flow-control/fig13_composition %}
图 13｜网卡数据路径示意。实线是数据，虚线是控制。从片内背压到 PFC，要经过缓冲监测、优先级映射和暂停帧生成。综合 <a href="#ref-1">[1]</a>、<a href="#ref-4">[4]</a>、<a href="#ref-13">[13]</a>、<a href="#ref-15">[15]</a>、<a href="#ref-18">[18]</a>、<a href="#ref-20">[20]</a> 绘制。
{% endvisual_svg %}

同样是 RDMA，InfiniBand 链路逐跳传递 credit，基于 TCP 的 iWARP 要看窗口。RoCE 跑在以太网上，可以用 PFC 暂停某个优先级，再由 ECN/DCQCN 通知源端降速。即使每一跳都没丢包，热点出口照样可能排长队。<sup class="cite"><a href="#ref-12">[12]</a></sup><sup class="cite"><a href="#ref-4">[4]</a></sup><sup class="cite"><a href="#ref-23">[23]</a></sup>

IRN 尝试去掉 PFC，网卡也跟着改了两处。丢包时选择性重传，再用带宽时延积限制在途数据。要在现有设备上关掉 PFC，我会先查这两项。[智算互联（中）](/2026/06/28/ai-compute-interconnect-part2-reliability-rethink/)里算了跟踪乱序包要用多少位图空间。<sup class="cite"><a href="#ref-22">[22]</a></sup>

{% raw %}
<p><a class="glass-pill" href="https://arxiv.org/abs/1806.08159" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> IRN · SIGCOMM 2018</a></p>
{% endraw %}

假如图 9 那条链路只能跑到 262 Gb/s，我会把 `credit` 耗尽和下一次加回来的时刻标在波形上。从满额开始按线速连续发了 2.62 μs，余下的 1.38 μs 真在等额度吗？如果还有余额，先看够不够发下一个包。够，就去查别处。

{% raw %}
<div class="v-figure"><table class="v-matrix"><thead><tr><th>观察到什么</th><th>优先追问</th><th>一起查什么</th></tr></thead><tbody>
<tr><td>某优先级暂停时间增加</td><td>哪一跳、哪个池触发 XOFF？</td><td>相邻端口的 PFC 收发计数、缓冲占用</td></tr>
<tr><td>CNP 或 CE 标记增加</td><td>哪条路径积压，源端降速了吗？</td><td>出口队列长度、源端发送速率</td></tr>
<tr><td>credit 经常耗尽</td><td>下游未释放，还是更新还在路上？</td><td>下游出队、额度返还和入账时刻</td></tr>
<tr><td>内部 ready 长时间为低</td><td>从哪个模块开始无法排空？</td><td>各级 FIFO 水位、握手次数</td></tr>
<tr><td>RNR 重试增加</td><td>哪些操作要消耗接收 WQE？</td><td>接收队列余量、软件补充速度</td></tr>
<tr><td>吞吐稳定停在某个值</td><td>是否命中 shaper、窗口或处理上限？</td><td>限速值、在途字节数、每拍处理量</td></tr>
</tbody></table><p class="v-caption">表 2｜排查发送停顿时，把同一时段的信号放在一起看。跨设备比较前，先对齐采样窗口和计数单位。</p></div>
{% endraw %}

## 参考资料

原文链接核验于 2026-11-05。

<span id="ref-1" class="ref-anchor"></span>
**[1] IEEE 802.1.** [802.1Qbb — Priority-based Flow Control](https://1.ieee802.org/dcb/802-1qbb/). 工作组项目说明，介绍按优先级的链路级流控。

<span id="ref-2" class="ref-anchor"></span>
**[2] AMD.** [Priority-Based Flow Control Frames](https://docs.amd.com/r/en-US/pg051-tri-mode-eth-mac/Priority-Based-Flow-Control-Frames). *Tri-Mode Ethernet MAC Product Guide*, PG051 v9.0，2024-12-11。帧格式与逐优先级暂停时间。

<span id="ref-3" class="ref-anchor"></span>
**[3] HPE Aruba Networking.** [Priority-based flow control](https://arubanetworking.hpe.com/techdocs/AOS-CX/10.16/HTML/qos_832x-93xx-100xx/Content/Chp_DCB/dcb-pfc.htm). *AOS-CX 10.16 Quality of Service Guide*. 用于解释方向、headroom 和缓冲阈值；其产品配置限制不泛化到所有设备。

<span id="ref-4" class="ref-anchor"></span>
**[4] Yibo Zhu et al.** [Congestion Control for Large-Scale RDMA Deployments](https://conferences.sigcomm.org/sigcomm/2015/pdf/papers/p523.pdf). SIGCOMM 2015. DOI: [10.1145/2785956.2787484](https://doi.org/10.1145/2785956.2787484). DCQCN 原始论文。

<span id="ref-5" class="ref-anchor"></span>
**[5] Chuanxiong Guo et al.** [RDMA over Commodity Ethernet at Scale](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/rdma_sigcomm2016.pdf). SIGCOMM 2016. DOI: [10.1145/2934872.2934908](https://doi.org/10.1145/2934872.2934908).

<span id="ref-6" class="ref-anchor"></span>
**[6] K. Ramakrishnan, S. Floyd, D. Black.** [RFC 3168: The Addition of Explicit Congestion Notification (ECN) to IP](https://www.rfc-editor.org/rfc/rfc3168.html). 2001。用于 ECN/CE 基础语义，不代替 RoCE 的反馈协议。

<span id="ref-7" class="ref-anchor"></span>
**[7] Mohammad Alizadeh et al.** [Data Center TCP (DCTCP)](https://www.microsoft.com/en-us/research/wp-content/uploads/2017/01/dctcp-sigcomm2010.pdf). SIGCOMM 2010。

<span id="ref-8" class="ref-anchor"></span>
**[8] S. Bensley et al.** [RFC 8257: Data Center TCP (DCTCP): TCP Congestion Control for Data Centers](https://www.rfc-editor.org/rfc/rfc8257.html). 2017，Informational。

<span id="ref-9" class="ref-anchor"></span>
**[9] IEEE 802.1.** [802.1Qau — Congestion Notification](https://1.ieee802.org/dcb/802-1qau/). QCN 的作用域与源端速率限制。

<span id="ref-10" class="ref-anchor"></span>
**[10] Radhika Mittal et al.** [TIMELY: RTT-based Congestion Control for the Datacenter](https://research.google/pubs/timely-rtt-based-congestion-control-for-the-datacenter/). SIGCOMM 2015. DOI: [10.1145/2785956.2787510](https://doi.org/10.1145/2785956.2787510).

<span id="ref-11" class="ref-anchor"></span>
**[11] Yuliang Li et al.** [HPCC: High Precision Congestion Control](https://liyuliang001.github.io/publications/hpcc.pdf). SIGCOMM 2019. DOI: [10.1145/3341302.3342085](https://doi.org/10.1145/3341302.3342085).

<span id="ref-12" class="ref-anchor"></span>
**[12] Mellanox Technologies.** [Introduction to InfiniBand](https://www.mellanox.com/pdf/whitepapers/IB_Intro_WP_190.pdf). Rev. 1.90。只引用链路和虚拟通道的基础流控原理，不引用旧代际速率或产品结论。

<span id="ref-13" class="ref-anchor"></span>
**[13] AMD.** [Flow Control Credit Information](https://docs.amd.com/r/en-US/pg054-7series-pcie/Flow-Control-Credit-Information). *7 Series FPGAs Integrated Block for PCI Express*, PG054 v3.3，2024-12-06。作为传统 PCIe IP 的六类 credit 示例。

<span id="ref-14" class="ref-anchor"></span>
**[14] Inho Cho, Keon Jang, Dongsu Han.** [Credit-Scheduled Delay-Bounded Congestion Control for Datacenters](https://research.google/pubs/credit-scheduled-delay-bounded-congestion-control-for-datacenters/). SIGCOMM 2017。ExpressPass。

<span id="ref-15" class="ref-anchor"></span>
**[15] Arm.** [AMBA AXI-Stream Protocol Specification](https://documentation-service.arm.com/static/64819f1516f0f201aa6b963c). IHI 0051B，2021，§2.2。握手与停顿时的信号保持要求。

<span id="ref-16" class="ref-anchor"></span>
**[16] W. Eddy, Ed.** [RFC 9293: Transmission Control Protocol (TCP)](https://www.rfc-editor.org/rfc/rfc9293.html). 2022。TCP 接收窗口与流量控制。

<span id="ref-17" class="ref-anchor"></span>
**[17] M. Allman, V. Paxson, E. Blanton.** [RFC 5681: TCP Congestion Control](https://www.rfc-editor.org/rfc/rfc5681.html). 2009。cwnd、rwnd 与 FlightSize 的基础关系。

<span id="ref-18" class="ref-anchor"></span>
**[18] NVIDIA.** [RDMA-aware Networks Programming Guide](https://networking-docs.nvidia.com/doca/archive/3-5-0/rdma-aware-networks-programming-guide). DOCA 3.5.0 文档归档。操作语义、接收 WQE 与 RNR。

<span id="ref-19" class="ref-anchor"></span>
**[19] NVIDIA.** [DOCA RDMA Programming Guide](https://docs.nvidia.com/doca/archive/doca-v2.2.1/rdma-programming-guide/index.html). DOCA 2.2.1。用于核对 WRITE with Immediate 的数据与接收通知语义。

<span id="ref-20" class="ref-anchor"></span>
**[20] Y. Bernet et al.** [RFC 3290: An Informal Management Model for Diffserv Routers](https://www.rfc-editor.org/rfc/rfc3290.html). 2002。调度、整形与令牌桶模型；该文为 Informational，不是某一硬件实现规范。

<span id="ref-21" class="ref-anchor"></span>
**[21] AMD.** [Credit-Based Traffic Shaping Algorithm](https://docs.amd.com/r/en-US/pg051-tri-mode-eth-mac/Credit-Based-Traffic-Shaping-Algorithm). PG051 v9.0，2024-12-11。AVB credit-based shaper 的斜率记账。

<span id="ref-22" class="ref-anchor"></span>
**[22] Radhika Mittal et al.** [Revisiting Network Support for RDMA](https://arxiv.org/abs/1806.08159). SIGCOMM 2018. DOI: [10.1145/3230543.3230557](https://doi.org/10.1145/3230543.3230557). IRN。

<span id="ref-23" class="ref-anchor"></span>
**[23] R. Recio et al.** [RFC 5040: A Remote Direct Memory Access Protocol Specification](https://www.rfc-editor.org/rfc/rfc5040.html). 2007。iWARP/RDMAP 协议背景。
