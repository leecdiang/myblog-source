---
lang: zh-CN
title: "智算互联（中）：RDMA 可靠性与拥塞控制"
date: 2026-06-28 22:39:00
categories: Silicon & Circuits
etoc: true
tags:
  - RoCE
  - RDMA
  - 拥塞控制
  - 数据中心网络
  - 智算网络
  - PFC
  - ECN
  - Ultra-Ethernet
  - TTPoE
  - In-Network-Computing
description: "一条消息拆成四个包，丢了第 2 个。只补一个包，还是把后面两个也重发？答案和接收网卡怎样处理乱序包有关。"
keywords: RoCE, RDMA, PFC, ECN, DCQCN, TTPoE, UET, 数据中心网络, 拥塞控制
---

{% note primary %}
<a href="/series/ai-interconnect/">智算互联 · 中篇</a>　上篇最后那张卡迟迟收不齐数据。这回看网卡怎样补包，以及交换机为了尽量不丢包，会让哪些流一起停下来。
{% endnote %}

<!-- more -->

<details>
<summary>Abstract · Part 2</summary>
<p lang="en">A receiver sees packets 1, 3 and 4. What does it do with 3 and 4 while it waits for 2? That choice affects how much data the sender has to retransmit and how much state the receiver needs. I compare loss recovery in RoCE and IRN, trace a pause across switches and look at how TTPoE and Ultra Ethernet handle loss and congestion.</p>
</details>

## 一、少了第 2 个包

假设发送网卡把一条消息拆成四个包。接收端先后看到了 1、3、4。光看序号，分不清 2 是丢了还是迟到了。先看真丢了的情况。

### 1. 第 3、4 个包留不留

按传统的 Go-Back-N 做法，接收端等的是 2，先到的 3、4 都丢掉。假设发送端已经发完四个包，发现缺口后就得从 2 发到 4。链路上只丢了一个包，重传却用了三个包的带宽。

如果接收端留下 3、4，再用选择性确认（SACK）告诉对端这两个包已经到了，发送端收到反馈后，只需补发 2。

这时，光记一个“下次等 2”就不够了。接收窗口里可以放一张位图，收到哪个包就置哪一位。2 补上时，查到 3、4 对应的位也都是 1，窗口起点就可以直接移到序号 5。发送端也有一份状态，用来跟踪哪些包已经发出、哪些收到了确认、哪些还得重传。

| 环节 | 由谁处理 | 第 2 个包出了问题 |
| :--- | :--- | :--- |
| 交换网络 | 交换机和链路流控 | 缓冲区快满时，可以暂停上游，也可以丢包。 |
| 可靠传输 | 两端网卡 | 缺了 2，要能检测、重传，恢复失败得报错。 |
| 数据放置与完成 | 传输协议和应用接口 | 即使 3、4 已经写进内存，缺了 2 也不能把这条消息报告为接收成功。 |

<details>
<summary>丢包、可靠交付与顺序要求的几种组合</summary>

| 交换网络 | 传输 | 包到达后怎样处理 | 例子 |
| :--- | :--- | :--- | :--- |
| 尽量无损 | 可靠 | 按序接收，丢弃超前的包 | 使用 Go-Back-N 的传统 RoCE 可靠连接 |
| 允许丢包 | 可靠 | 暂存乱序包，等缺口补齐后按序交付 | 接收端用缓冲区重排，端点负责重传 |
| 允许丢包 | 可靠 | 允许乱序写入，按协议要求报告完成 | IRN 可以把先到的 WRITE 数据直接放到各自的目的地址 |
| 允许丢包 | 不可靠 | 不保证顺序 | 应用自己处理丢失或乱序的数据报 |

</details>

### 2. IRN 给乱序状态设了个上限

[SIGCOMM 2018 的 IRN（Improved RoCE NIC）](https://arxiv.org/pdf/1806.08159) 把选择性重传用在了 RDMA 网卡上。按论文第 3.1 节，3 到达时，接收端就回一条 NACK，里面有两个序号。一个是还在等的 2，另一个是刚收到的 3。等 4 到了，再回一条，报 2 和 4。发送端据此知道该补哪个包，不必一直等到超时。

IRN 不用把 3、4 的载荷缓存在网卡上。拿多包 RDMA WRITE 来说，原本只有首包带着远端地址等信息。如果恰好迟到的是首包，接收端就不知道该把后面的数据放在哪儿。IRN 让每个 WRITE 包都带上这个头（RETH），收到就能直接往目标内存写。

这样省了缓存，包头却变长了。如果前后两次 WRITE 还要写同一块内存，旧数据晚到就有可能覆盖新数据。论文也讨论了由应用或驱动在两次写入之间加一道屏障（fence）的做法。[论文 §5.3](https://arxiv.org/pdf/1806.08159#page=9)

位图得能记下从第一个缺口一直到最新收到的包。IRN 用最长路径的带宽时延积（BDP）除以每包的载荷上限，限制每条流的在途包数。发到窗口尽头，缺口没补上，发送端就不能再往后发新包。

论文第 6.1 节以 40 Gb/s、往返传播时延最多 24 µs 为例，给每张位图留了 128 位。一个队列对（QP）要五张。响应端用两张分别记哪些包到了、哪些是消息的末包。请求端用一张跟踪读响应，两端还各用一张跟踪选择性确认。光位图就占了 640 位，序号、计时器等又要 160 位。

此外，部分工作队列项每条还得多存 3 B。作者按几千个队列对、几万条工作队列项估计，新增状态会占当时网卡缓存的约 3%–10%，这个估计还考虑了 100 Gb/s 的链路。

传统 RoCE 部署常用按优先级流控（PFC），让交换机在缓冲区接近溢出时暂停上游。既然 IRN 能限制在途包数，又能选择性重传，作者就把关掉 PFC 的 IRN 和开着 PFC 的 RoCE 放在一起做了仿真。

默认拓扑是 54 台服务器、40 Gb/s 链路的三层 Fat-tree。论文第 4.4.1 节改变负载、拓扑、链路速率和缓冲大小等条件，比较平均减速比、平均流完成时间和 P99 流完成时间。按这三项指标，各组改善在 6%–83% 之间。

## 二、RoCE 为什么常和 PFC 一起用

### 1. 主机协议栈的参与成本

普通 Socket 发送数据，应用通过系统调用进入内核，数据常要从用户缓冲区复制到内核缓冲区，经过 TCP/IP 协议栈，再由网卡做 DMA。接收端反过来走一遍。

零拷贝与硬件卸载已降低传统网络栈的成本，但在微秒级通信中，CPU 介入、数据复制及上下文切换仍可能构成显著开销。

RDMA（Remote Direct Memory Access，远程直接内存访问）通过网卡访问已注册内存，以较少的 CPU 参与完成远端读写和 Send/Recv。GPUDirect RDMA 进一步连接网卡与 GPU 显存，减少经由主机内存中转的路径。

### 2. RoCEv2 把 RDMA 放到可路由以太网上

RoCEv2（RDMA over Converged Ethernet v2）把 RDMA 传输包封装在 UDP/IP 里，能经三层网络路由。应用照旧使用队列对、完成队列（CQ）和内存注册。机房可以沿用以太网交换机、Clos 拓扑和 IP 路由，服务器和网卡也有多家可选。往上，MPI、NCCL、存储系统和云平台都能接入。

外面套了 UDP，里面仍然可以跑可靠连接（RC）。传统 RoCE RC 对丢包与乱序敏感，部署时常用 PFC 保护缓冲区，配合拥塞标记和源端调速，减少走到重传这一步的机会。

## 三、先叫谁停，等谁减速

### 1. PFC 暂停上一跳

传统以太网 PAUSE 一停就把这个方向的普通数据帧都停了。IEEE 802.1Qbb 定义的 PFC（Priority-based Flow Control）可以只暂停链路上的某个优先级。下游缓冲占用达到阈值，就给直接相连的上游端口发 Pause。上游收到后，暂时停止发送这个优先级的流量，不必等远处的源端降速。

### 2. ECN 把拥塞信号带到接收端

显式拥塞通知（Explicit Congestion Notification, ECN）允许交换机给支持 ECN 的 IP 包打上拥塞标记。这个包仍然往前走。即使交换机就在发送端旁边，发送端也要等标记传到接收端、反馈再回来，才能据此减速。

### 3. DCQCN 让源端调整速率

在 Microsoft 等提出的 [DCQCN（Data Center Quantized Congestion Notification）](https://www.microsoft.com/en-us/research/publication/congestion-control-for-large-scale-rdma-deployments/) 里，接收网卡看到标记，可以向源网卡发拥塞通知包（CNP）。源网卡收到反馈后调低发送速率。

{% mermaid %}
sequenceDiagram
    participant S as Sender RNIC
    participant SW as Congested Switch
    participant R as Receiver RNIC
    S->>SW: RoCE Data
    SW->>R: ECN-marked Data
    R-->>S: CNP / Congestion Feedback
    S->>S: Reduce sending rate
    Note over S,SW: PFC may pause the previous hop<br/>before the sender slows down
{% endmermaid %}

在 400 Gb/s 链路上，反馈每多花 1 µs，源端就可能再送出 50,000 B。队列净增多少，还要把其他入口送来的数据加上，再扣掉出口已经发走的。要是源端还没降速，缓冲就快满了，启用 PFC 的交换机仍可能要求上游停发。配阈值时，先弄清 ECN 和 PFC 各自看的是哪条队列、哪个缓冲池的水位，再看标记以后留给源端降速的时间够不够。

| 机制 | 作用位置 | 主要动作 | 好处 | 代价 |
| :--- | :--- | :--- | :--- | :--- |
| PFC | 相邻链路 | 暂停某个优先级 | 响应快，给缓冲区争取时间 | 暂停传播、队头阻塞、死锁风险 |
| ECN | 交换机到端点 | 标记拥塞 | 丢包前就能发出信号 | 还得等反馈和调速 |
| DCQCN | 接收端反馈、发送端执行 | 调整发送速率 | 缓解持续积压，改善吞吐与公平性 | 参数多，短突发可能赶不上 |

## 四、停下来的还有谁

### 1. Head-of-Line Blocking：共享队列的连带阻塞

同一个队列里，队首的包被堵住了，后面的包哪怕能去另一个空闲出口，也得跟着等。这叫队头阻塞（Head-of-Line Blocking，HoL）。

PFC 的暂停范围还要看链路和优先级。只要在同一条链路上进入了被暂停的优先级，哪怕单独排队，也发不过去。

### 2. 反压传播与 Congestion Tree

假设流量沿 C → B → A 走。A 的一个出口堵了，入口缓冲不断上涨，A 通知 B 暂停。B 发不出去，自己的缓冲也快满了，又通知 C 暂停。

现在加一条 C → B → D 的流。它连 A 都不经过，但要和第一条流共用 C → B 这条链路。两条流如果是同一个优先级，B 一发 Pause，它也得停。积压沿多条上游链路继续扩散，就可能形成拥塞树（Congestion Tree）。只在 C 上看见 Pause 计数往上跳，离找到 A 还差两跳。

### 3. 循环缓冲依赖与死锁条件

当多个队列循环等待下游释放缓冲，且没有队列能够先恢复发送时，就可能形成 PFC Deadlock。

拓扑、路由、虚拟通道、优先级和缓冲分配都会改变这些依赖。比如正常路由下没有环，断一条链路，流量改道后还得再查一次。[IRN 论文第 1 节](https://dl.acm.org/doi/10.1145/3230543.3230557)也讨论了这几种代价。

### 4. Headroom 与暂停响应期间的在途数据

发出 Pause 以后，光纤上已经有一截数据，上游收到暂停帧、处理它、停下发送也要时间。给这些数据预留的缓冲叫 headroom。算它时要计入双向传播、两端处理和正在发送的帧，还要看几个上游是否共用缓冲。

阈值过低可能导致频繁暂停，过高则可能来不及避免溢出。例如 400 Gb/s 的入口要再接 2 µs 的数据，不计排空就得接住约 97.7 KiB。换成 800 Gb/s，同样的等待要留两倍的空间。[这篇流控笔记](/2026/11/05/flow-control-from-pfc-to-backpressure/)里有不同响应时间下的曲线。

## 五、TTPoE 把恢复交给端点

Tesla 在 Hot Chips 2024 后公开了 [Tesla Transport Protocol over Ethernet（TTPoE）](https://github.com/teslamotors/ttpoe) 的代码与说明。README 里写得很直白，丢包、重放都是协议要应付的日常情况，仍然要求完整交付。拥塞管理也交给各个端点。

最初部署在 Dojo v1 上时，协议由硬件运行，建立连接和传数据都不需要 CPU 或操作系统参与。仓库里用来演示协议行为的 Linux 内核模块是对应 TTP 规范 v1.5 的软件参考模型。

Tesla 自己控制加速器、接口、拓扑和软件栈。若换到通用服务器，我会先看它怎样接入 Verbs 或 libfabric、怎样和不同厂商的交换机互通，以及大规模故障时怎样隔离流量。这些问题靠 Dojo 这一例还回答不了。

## 六、Ultra Ethernet 里的四个包可以分头走

Ultra Ethernet Consortium（UEC）在 2025 年发布的 [Ultra Ethernet Specification 1.0](https://ultraethernet.org/ultra-ethernet-consortium-uec-launches-specification-1-0-transforming-ethernet-for-ai-and-hpc-at-scale/) 从应用接口、传输写到交换、安全和物理层。用它的传输协议 UET（Ultra Ethernet Transport）发开头那四个包，2 和 3 可以走不同的路。要是 2 那条路上多排了一会儿队，3 就先到了。

### 1. Packet Spraying：包级多路径与乱序代价

传统 ECMP 通常按五元组哈希，同一条流在路径稳定时一直走同一条路。几条大流碰巧哈希到一起，就会出现一条路挤满、另一条路闲着的情况。

UET 支持[包级多路径（Packet Spraying）](https://ultraethernet.org/uec-progresses-towards-v1-0-set-of-specifications/)，可以结合拥塞反馈，把同一传输的不同包分散到多条路径上。这样可以用上空闲带宽，也把各条路径的时延差带给了接收端。

### 2. Flexible Ordering：按应用需求约束顺序

有些应用只关心整条消息何时完成。UET 允许应用通过 libfabric 表达顺序要求。如果每个包携带足够的定位信息，接收端可以直接把 3、4 放进目标缓冲区，省下一次从重排缓冲区到最终位置的复制。

4 是这条消息的最后一个包，却可以比 2 先到。网卡已经把 4 写进了内存，仍得等 2 补齐，才能向应用报告整条消息接收成功。

### 3. Sender-based CC 与 Receiver Credit

中间一条链路堵了，发送端可以根据路径反馈调速。可要是 All-to-All 里很多端点同时往一张网卡发，堵的是最后一台机架顶交换机通往这张网卡的出口，换条中间链路也绕不过去。UET 在发送端拥塞控制之外，还提供可选的接收端额度控制，应付这种多对一汇聚（Incast）。

### 4. Packet Trimming：保留拥塞反馈信息

假如交换机实在装不下第 2 个包，支持 Packet Trimming 的路径还可以裁掉载荷，保留首部和拥塞信息。只要这个短包送得到，接收端就有机会在超时前得知 2 的载荷丢了。

### 5. Transport 与多租户安全

多租户云里，跨主机传输的有训练数据、参数、梯度和 KV 缓存。UEC 把安全机制纳入传输设计。部署时，同一条连接从 libfabric、集合通信库到两端网卡和中间交换机，还要逐项验证功能支持、跨厂商互通和故障恢复。

## 七、三种传输怎样分工

| 维度 | RoCEv2 | TTPoE | UET |
| :--- | :----- | :---- | :-- |
| 主要定位 | 通用 Ethernet RDMA | Tesla 垂直整合 Fabric | 开放 AI/HPC Scale-out Transport |
| 典型可靠性思路 | 传统 RC 部署常借助 PFC 减少丢包 | 允许丢包，由端点恢复 | 容损、选择性恢复、灵活排序 |
| 多路径 | 常依赖 Flow-level ECMP | 特定系统设计 | Packet Spraying 是核心能力之一 |
| 乱序处理 | 传统 RC 较敏感 | 自定义 | Direct Data Placement + Flexible Ordering |
| 拥塞控制 | 如 ECN 标记、DCQCN 调速 | 分布式端点自治 | 发送端调速、可选的接收端额度、遥测 |
| 通用性 | 面向广泛服务器与存储生态 | 为特定系统简化 | 追求多厂商互操作 |

### 端点、交换机和控制器各能看见什么

丢了 2，知道要补发哪些包的是端点。网卡保存着连接状态，负责收发节奏、重传和乱序数据放置。以 RoCE 为例，它还得管好 QP、CQ、内存注册、DMA 和租户隔离。

最先看到本地队列涨起来的是交换机。转发、调度、ECN 标记、遥测、报文裁剪和拥塞隔离都可以在这里做。

至于训练作业放在哪几台机器、怎么分配 Rail 和租户、链路断了从哪儿绕，这些问题需要看全网拓扑。控制器可以汇总遥测信息，规划路径并下发策略，不必参与每个包的重传。

{% mermaid %}
flowchart TB
    A[Training Framework / NCCL / MPI] --> B[Endpoint RNIC]
    B -->|Data, pacing, retransmission| C[Switch Fabric]
    C -->|ECN, telemetry, trim| B
    D[Fabric Controller] -->|Path and policy| B
    D -->|Routing and queue policy| C
    C -->|Telemetry| D
    B -->|Endpoint statistics| D
{% endmermaid %}

## 八、我会把丢包和乱序分开测

把开头的四个包再发两遍，第一遍只丢 2，第二遍让 2 晚于 4 到达，但在重传定时器到期前送到。其余条件相同。

第一遍数重发的包，看是 2、3、4 还是只有 2。第二遍要把时间记细些。按 IRN 的做法，3 一到就会触发 NACK。即使 2 赶在超时前到了，发送端也可能早就补了一份 2。

两遍都要对照接收缓冲区和完成记录，确认补齐前不会过早报成功，补齐后也不会重复报告完成。只看最后四段数据对不对，抓不到第一份完成通知发早了的错误。

再让许多发送端同时往一个接收端发，开关 PFC 各测一遍。除了记 P99 完成时间和重传字节数，还可以加一批不走热点出口、却共用上游链路和优先级的流，看它们跟着等了多久。用了接收端额度控制，再记下额度耗尽后停了多久。

<details>
<summary>其他测试条件与兼容性检查</summary>

| 类别 | 还要检查什么 |
| :--- | :--- |
| 性能 | AllReduce 总线带宽、All-to-All 完成时间、64 B 小包包率、大消息 Goodput、多跳与跨机架的 P50、P99 和 P99.9 时延 |
| 拥塞 | 多个集合通信同时运行、长短流混合、链路故障后的路径收敛、包级多路径带来的乱序深度、接收端过载 |
| 可靠性 | 突发丢包、纠错后残留的误码、QP 扩容、网卡重置、进程退出、节点故障、重传风暴和超时恢复 |
| 兼容性 | NCCL、MPI、libfabric、Verbs、GPUDirect RDMA 和国产加速器适配，交换机互通、遥测与故障定位，以及现有 RoCE 网络的迁移方式 |

</details>

<details>
<summary>延伸阅读 · SHARP、FPGA、CGRA 与微引擎</summary>

[NVIDIA SHARP](https://developer.nvidia.com/blog/advancing-performance-with-nvidia-sharp-in-network-computing/)（Scalable Hierarchical Aggregation and Reduction Protocol）把 AllReduce、Reduce 和 Broadcast 等集合通信的部分操作卸载到交换网络中。交换 ASIC 可以把几路数据加起来，往下游只送一份和。

求和、取最小值或最大值，数据经过时就能算。如果只要保留一份中间结果，就省得把所有输入都存下来。遥测、Sketch 计数、报文裁剪，以及部分校验、安全和压缩操作也可以放在数据路径上做。

如果要把完整的训练算子搬进交换机，每包能用几个周期、片上 SRAM 有几个端口、能存多少中间状态，都会限制能做的运算。外接 HBM 要加成本和功耗，可编程逻辑要占面积，还得过时序和验证。浮点精度、状态一致性和多租户隔离也要管。尤其是交换机出故障，受影响的可能是整批作业。

我会把“能做归约”和“用什么硬件做归约”分开看。SHARP 公开资料能回答前一个问题，没给出足以判断内部是否采用粗粒度可重构阵列（CGRA）的结构细节。下面几种架构都可以用在网络数据面上。

| 架构 | 优点 | 局限 | 适合任务 |
| :--- | :--- | :--- | :------- |
| 固定功能 ASIC | 吞吐和能效高、确定性强 | 灵活性低 | 稳定协议、核心转发路径 |
| Match-Action Pipeline | 线速、规则可编程 | 算术与状态能力有限 | Parser、分类、转发、遥测 |
| 多核网络处理器 | 软件灵活、生态友好 | 小包线速下单核的周期预算紧 | 控制面、异常路径、复杂协议 |
| 专用微引擎 | 吞吐与灵活性折中 | 编程模型专有 | 隧道、协议处理、队列任务 |
| FPGA | 开发快、位级可重构 | 同工艺下通常要付出面积、功耗和频率代价 | 原型、小批量、快速变化功能 |
| CGRA | 算术密集数据流效率较高 | 工具链和映射复杂 | 规则计算图、特定流式加速 |

协议字段还在改、需要反复调试位级逻辑时，FPGA 用起来方便。计算图规则、数据流稳定，才值得看能否映射到 CGRA。要做成 ASIC，还得算出货量能不能摊平流片和验证成本。

</details>

回到接收端的那张位图。第 2 个包一到，网卡就要查后面还有哪些包已到、有没有碰到消息末尾，决定能不能报完成。与此同时，下一条连接的包可能也到了。下篇就从网卡里一条 512 位宽的数据通路算起。

<link rel="stylesheet" href="/css/series-page.css">

<div class="series-nav series-nav--both">
  <a href="/2026/06/28/ai-compute-interconnect-part1-communication-wall/" class="series-nav__link">← 上一篇：训练吞吐与通信瓶颈</a>
  <a href="/2026/06/28/ai-compute-interconnect-part3-smart-nic-chip/" class="series-nav__link">下一篇：高性能网卡的芯片架构 →</a>
</div>

## 参考资料

1. [Microsoft Research: Congestion Control for Large-Scale RDMA Deployments](https://www.microsoft.com/en-us/research/publication/congestion-control-for-large-scale-rdma-deployments/)
2. [Revisiting Network Support for RDMA, SIGCOMM 2018](https://dl.acm.org/doi/10.1145/3230543.3230557)
3. [Tesla Transport Protocol over Ethernet, Official GitHub Repository](https://github.com/teslamotors/ttpoe)
4. [Ultra Ethernet Consortium: Specification 1.0 Announcement](https://ultraethernet.org/ultra-ethernet-consortium-uec-launches-specification-1-0-transforming-ethernet-for-ai-and-hpc-at-scale/)
5. [UEC Progresses Towards v1.0 Set of Specifications](https://ultraethernet.org/uec-progresses-towards-v1-0-set-of-specifications/)
6. [Ultra Ethernet Specification 1.0](https://ultraethernet.org/wp-content/uploads/sites/20/2025/06/UE-Specification-6.11.25.pdf)
7. [NVIDIA SHARP In-Network Computing](https://developer.nvidia.com/blog/advancing-performance-with-nvidia-sharp-in-network-computing/)
8. [NVIDIA NCCL User Guide](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/)
