---
lang: zh-CN
title: "智算互联（上）：训练吞吐与通信瓶颈"
date: 2026-06-28 22:39:30
categories: Silicon & Circuits
etoc: true
tags:
  - 分布式训练
  - 集合通信
  - 网络拓扑
  - MFU
  - AI集群
  - 智算网络
  - AI-Infrastructure
  - Distributed-Training
  - GPU-Cluster
  - NCCL
  - Scale-Up
  - Scale-Out
description: "梯度分桶以后，一次 AllReduce 要花多久，和优化器到底等了多久，是两笔账。"
keywords: 分布式训练, AI集群通信, 集合通信, 网络拓扑, MFU, 长尾同步, 并行策略,Scale-Up, Scale-Out
---

{% note primary %}
<a href="/series/ai-interconnect/">智算互联 · 上篇</a>　32 台服务器各接一个 400G 端口，一起往机架外发数据，怎么每台只分到 200G？
{% endnote %}

<!-- more -->

<details>
<summary>Abstract · Part 1</summary>
<p lang="en">Gradient bucketing lets data-parallel training overlap communication with backpropagation. A slower AllReduce can go unnoticed early in the backward pass and delay the optimizer by the full amount at the end. I use a 2:1 oversubscribed leaf switch to work through the timing, then look at how parallelism, collective algorithms and rank placement affect the traffic that crosses the switch.</p>
</details>

<div style="display: flex; justify-content: center; gap: 16px; margin: 32px 0;">
  <a class="glass-pill" href="../ai-compute-interconnect-part2-reliability-rethink/">
    中篇：关于可靠性 →
  </a>
  <a class="glass-pill" href="../ai-compute-interconnect-part3-smart-nic-chip/">
    下篇：剖析智算网卡 →
  </a>
</div>

---

## 一、最后一桶梯度

用 [PyTorch 的 DistributedDataParallel（DDP）](https://docs.pytorch.org/docs/stable/notes/ddp.html) 做数据并行训练，反向传播还没算完，第一桶梯度就可以发出去做 AllReduce 了。假如这次归约慢了 20 µs，后面的计算足够长，下一桶也没耽误，整个训练步可能一微秒都没慢。

换成最后一桶，反向计算已经结束，优化器只等它。它晚到 20 µs，参数更新就得晚 20 µs。

这点时间在网络上很容易花掉。假设一台 Leaf 交换机下接 32 台服务器，每个下行端口 400 Gb/s，上行却只有 16 个同速端口。下行合计 12.8 Tb/s，上行只有 6.4 Tb/s，过订阅比为 2:1。32 台机器同时往其他机架发，哪怕路径分得很匀，每台平均也只有 200 Gb/s。

单看其中一路要发的 1 MiB 数据。按 400 Gb/s 算，发完要 $2^{20}\times 8/(400\times 10^9)$ 秒，约 21 µs。换成 200 Gb/s，要 42 µs。没算包头和排队，光是分带宽就差了 21 µs。

一桶梯度要过几趟链路，得看 AllReduce 用什么算法、哪些通信进程分到了不同机架。下文用各进程在通信组里的编号（rank）来指代它们。

### 1. 单步时间与暴露通信开销

把一次训练迭代（step）按关键路径拆开，重叠的区间只算一次。

$$
T_{\mathrm{step}} = T_{\mathrm{compute}} +
T_{\mathrm{exposed\ comm}} +
T_{\mathrm{bubble}} +
T_{\mathrm{sync}} +
T_{\mathrm{I/O}}
$$

$T_{\mathrm{exposed\ comm}}$ 是计算没能盖住、确实拖长了这一步的通信时间。比如前面优化器等的那 20 µs，记在这一项，$T_{\mathrm{sync}}$ 里就只记其余同步等待。流水线空泡和 I/O 等待也按相同原则划分。

假如换一张更快的卡，第一桶后面的计算时间缩短了，原先藏在里面的通信也可能露出来。

### 2. MFU 的定义与影响因素

模型 FLOPs 利用率（Model FLOPs Utilization, MFU）可以写成：

$$
\mathrm{MFU}=
\frac{\text{模型每步所需 FLOPs}}{\text{单步时间}\times\text{加速器数量}\times\text{单卡峰值 FLOPS}}
$$

按 [PaLM 论文](https://arxiv.org/abs/2204.02311) 的定义，分子只计模型前向和反向所需的浮点运算。为了省显存而重算一遍激活值，花的时间进了分母，重算的 FLOPs 不进分子。

MFU 偏低，我会沿时间线查这几项。

- GPU 内核没有充分利用 Tensor Core
- HBM 带宽或访存模式成为瓶颈
- 计算与通信没有重叠
- 流水线出现空泡（Bubble）
- MoE 专家负载不均衡
- 数据加载、Checkpoint 或故障恢复打断训练
- 某个 rank 变成 Straggler，迫使其余设备等待

比如某个 rank 最晚完成归约，先对一下各个 rank 提交这一桶的时间。要是它连梯度都算得比别人晚，其他卡在通信库里等了半天，原因可能出在前一个计算内核。

### 3. 扩展效率与规模相关的同步开销

经典 Amdahl 定律说明，无法并行化的串行部分会限制整体加速比：

$$
S(N)=\frac{1}{(1-P)+\frac{P}{N}}
$$

这里 $P$ 是单卡运行时间中可并行的比例，$N$ 是卡数。换到训练里，固定总工作量，设单卡耗时为 $T_1$。先只考虑可以均摊的计算和扩展后多出来的等待，把通信、同步和负载不均造成的等待分开记：

$$
S(N)=\frac{T_1}{\frac{T_{\mathrm{compute}}}{N}+T_{\mathrm{comm}}(N)+T_{\mathrm{sync}}(N)+T_{\mathrm{imbalance}}(N)}
$$

$T_{\mathrm{comm}}(N)$ 与 $T_{\mathrm{sync}}(N)$ 可能随规模增长。增加 GPU 在分摊计算的同时，也可能提高集合通信与同步等待的成本。

这时可以检查扩展效率（Scaling Efficiency）：

$$
\eta(N)=\frac{\text{使用 }N\text{ 张卡的实际加速比}}{N}
$$

若 1024 张卡只达到单卡的 600 倍速度，扩展效率约为 58.6%。至于另外四成损失在哪儿，还得回到每一步的时间线。

## 二、并行策略与通信模式

同一个训练任务可以同时沿好几个维度切分。[Megatron Core 的并行指南](https://docs.nvidia.com/megatron-core/developer-guide/latest/user-guide/parallelism-guide.html) 给出了这些组合。查时间线时，先看慢的是哪一次通信。

| 并行策略 | 常见通信原语 | 典型位置 | 更敏感的网络指标 | 主要风险 |
| :------- | :----------- | :------- | :----------------- | :------- |
| DP / FSDP | AllReduce、ReduceScatter、AllGather | 每个训练 Step | 持续吞吐、二分带宽、尾延迟 | 最慢 Rank、跨机架拥塞 |
| TP | AllReduce、AllGather、ReduceScatter | 每层或每组算子 | 低时延、中小消息效率 | 通信暴露在关键路径 |
| PP | P2P Send/Recv | 相邻 Stage | 稳定时延、链路局部性 | Pipeline Bubble |
| EP / MoE | All-to-All | 每个 MoE Layer | Incast 控制、负载均衡 | 热点专家、长尾 |
| CP / SP | AllGather、ReduceScatter、P2P | Attention 与序列切分 | 带宽与时延兼顾 | 长序列状态交换 |
| Checkpoint | Gather、Storage Write | 周期性 | 存储网络吞吐 | 与训练 Fabric 争用 |
| 推理 Decode | KV 访问、P2P、小批量 Collective | 每个 Token 或若干 Token | P99 时延、抖动 | 小消息效率与排队 |

### 1. Data Parallelism：周期性的大规模归约

数据并行（Data Parallelism, DP）让不同设备持有相同模型副本，各自处理不同 Mini-batch，然后同步梯度。

梯度分桶后，每一步都会发出一串中、大消息。普通 DP 常用 AllReduce 同步梯度。把参数、梯度或优化器状态分片以后，还会看到 ReduceScatter 和 AllGather。桶很大时，持续带宽和二分带宽很要紧。算到最后几桶，则要盯住最慢的 rank。

### 2. Tensor Parallelism：层内同步与时延敏感性

张量并行（Tensor Parallelism, TP）把同一层的矩阵或张量切分到多张 GPU。它解决单卡显存与单卡计算容量不足的问题，但代价是层内频繁同步。

以 Transformer 为例，一层里就可能有多次 AllReduce、AllGather、ReduceScatter 或局部结果的点对点交换。下一次矩阵乘等着上一次归约的结果，消息再小也得等这一趟。

所以 TP 通常优先放在高带宽、低时延的 Scale-up 域内。要跨节点，我会比较中小消息在两种放置方式下的端到端时延，尤其是拥塞时的 P99 和 P99.9。层内同步碰上一次长时间排队，后面的层也得往后挪。

### 3. Pipeline Parallelism：流水线通信与 Bubble

流水线并行（Pipeline Parallelism, PP）把模型的不同层分配到不同 Stage，并将 Mini-batch 切成多个 Micro-batch，在 Stage 之间流水执行。

相邻 Stage 之间做点对点通信。前向传激活值，反向把激活值的梯度传回来。

PP 的执行效率还受流水线 Bubble 约束。Stage 计算量不均、通信时延波动或 Micro-batch 数量不足，都会形成设备空闲区间。Megatron-LM 的交错调度正是用于减少这类空泡。[Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473)

### 4. Expert Parallelism：All-to-All 与 Incast

在混合专家（Mixture-of-Experts, MoE）模型中，一个 token 只用到部分专家。专家并行（Expert Parallelism, EP）把专家分到不同设备上，先按路由结果分发 token，算完后再把结果送回原设备，往往要做两次 All-to-All。[Switch Transformers](https://arxiv.org/abs/2101.03961) 就用 All-to-All 在设备间重新分片。

麻烦在于，几张卡可能同时选中同一个热门专家，瞬间在它的入口形成多对一汇聚（Incast）。这批 token 算完，下一批的热点又换了。大消息、小消息混着发，静态的等价多路径（ECMP）哈希把流的条数分得很匀，也未必把字节数分匀。最忙的专家没把结果送回来，下一层就得等。

### 5. Context Parallelism：序列切分与长上下文通信

上下文并行（Context Parallelism, CP）沿序列长度切分输入。它主要服务于长上下文训练，减轻单卡 Activation 与 Attention 计算的内存压力。

以 [Megatron Core 的 CP](https://docs.nvidia.com/megatron/parallelism-guide/context-parallel) 为例，每张卡只算自己那段序列的 Query，做 Attention 却还要读别的卡上的 Key 和 Value。前向要收集 KV，反向还要归约并分发 KV 的梯度。CP 能和 TP、PP、DP 组合，序列从数千个 token 拉到数十万时，这笔流量就叠加在原来的通信上。

## 三、集合通信算法与拓扑映射

NVIDIA Collective Communications Library（NCCL）提供 AllReduce、Broadcast、Reduce、AllGather、ReduceScatter 等 GPU 集合通信原语，并根据拓扑选择算法和路径。[NCCL Collective Operations](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)

### 1. Ring AllReduce 的带宽与延迟

Ring AllReduce 通常由 ReduceScatter 和 AllGather 两阶段组成。沿着一个环看，每个 rank 只与相邻的两个 rank 通信，无需把所有数据都送到同一个中心节点。

假设有 $N$ 个 rank，各有 $M$ 字节输入，能均分成 $N$ 块。两阶段各走 $N-1$ 轮，每轮发一块、收一块。只算载荷，每个 rank 的发送量为：

$$
2\frac{N-1}{N}M
$$

接收量也一样。比如八卡环，每张卡输入 1 MiB，就得发 1.75 MiB。把八张卡换个顺序，发送量没变，跨机架的环边却可能多出几条。把每轮的启动时间也算进去，可以看[这组八卡算例](/2026/11/25/llm-training-inference-communication/#Ring-AllReduce-的耗时)。

Ring 对大消息通常能较好地利用带宽。rank 越多，轮数越多，小消息的时间可能大半花在启动上。

### 2. Tree 算法的步数与拓扑约束

平衡树能把通信轮数降到对数级，适合对启动时延敏感的小消息。用一棵树做归约，流量会沿着少数上层节点汇集。[NCCL 2.4 的 Double Binary Tree](https://developer.nvidia.com/blog/massively-scale-deep-learning-training-nccl-2-4/) 把数据分给两棵互补的树，让一棵树上的内部节点在另一棵上做叶子。逻辑上分开了，要是两棵树都过同一条跨机架链路，物理上还是会挤在一起。

### 3. Hierarchical Collective：节点内与节点间归约

现代 GPU 服务器通常同时存在多层互联：

- GPU 封装或板内互联；
- 节点内 NVLink、UALink 类 Scale-up Fabric；
- PCIe 与 CPU/网卡路径；
- 跨节点 Ethernet 或 InfiniBand Scale-out Fabric。

分层集合通信利用这些带宽与时延差异，先在节点内归约，再由各节点代表执行跨节点归约，最后向节点内广播，从而减少穿越较慢或较拥塞层级的数据量。

## 四、Scale-up、Scale-out 与主机互联的边界

同一份梯度在本机的 GPU 之间归约，和发给另一台机器上的 GPU，走的可能是两套互联。

### 1. Scale-up：紧耦合加速器互联

Scale-up 面向服务器、机架或 Pod 内的紧耦合加速器，追求：

- 极低时延；
- 高带宽密度；
- 直接 Load、Store 与 Atomic 语义；
- 更强的确定性；
- 较小的故障与管理域。

UALink 200G 1.0 就是一个开放的 Scale-up 互联规范，定义加速器与交换机之间的低时延、高带宽连接，并支持 Read、Write 和 Atomic Transaction。[UALink 200G 1.0 Specification Overview](https://ualinkconsortium.org/blog/ualink-200g-1-0-specification-overview-802/)

### 2. Scale-out：跨节点可路由网络

Scale-out 面向跨服务器、跨机架甚至跨园区的集群，优先考虑：

- 可路由与可扩展；
- 多路径；
- 故障隔离；
- 集合通信；
- 多租户与运维；
- 成本和生态兼容。

RoCEv2、InfiniBand 与 Ultra Ethernet Transport（UET）主要服务于这一层。即使 Pod 内部采用高速内存语义互联，多个 Pod 之间仍需可扩展网络，因此 Scale-up 与 Scale-out 通常是不同范围内的互补设计。

### 3. PCIe 与 CXL：主机 I/O 和内存扩展层

PCI Express（PCIe）连接主机和设备。CXL 在 PCIe 物理层之上提供缓存与内存扩展语义。以支持 GPUDirect RDMA 的系统为例，网卡可以经 PCIe 从本机 GPU 读数据，接下来才由网卡把数据发到另一台服务器。

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">可左右滑动看完整路径，聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="同机与跨机通信路径（可横向滚动）">
<svg viewBox="0 0 840 272" role="img" aria-label="两条通信路径示例，同机 GPU 间走 NVLink，跨机可经 PCIe 到网卡，再走 RoCE 到对端网卡"><defs><marker id="ic1-hop" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="var(--text-secondary)"/></marker></defs><g class="v-sub" font-size="18"><text x="22" y="34">同一台服务器内 · Scale-up</text><text x="22" y="165">跨服务器 · 经网卡接入 Scale-out 网络</text></g><g fill="var(--surface-card)" stroke-width="2"><g stroke="var(--chart-blue)"><rect x="22" y="53" width="156" height="64" rx="10"/><rect x="338" y="53" width="156" height="64" rx="10"/><rect x="22" y="187" width="156" height="64" rx="10"/></g><g stroke="var(--chart-teal)"><rect x="338" y="187" width="156" height="64" rx="10"/><rect x="662" y="187" width="156" height="64" rx="10"/></g></g><g fill="none" stroke="var(--text-secondary)" stroke-width="2" marker-end="url(#ic1-hop)"><path d="M178 85H334"/><path d="M178 219H334"/><path d="M494 219H658"/></g><g class="v-ink" text-anchor="middle" font-size="22"><text x="100" y="93">GPU 0</text><text x="416" y="93">GPU 1</text><text x="100" y="227">GPU 0</text><text x="416" y="227">本机 RNIC</text><text x="740" y="227">对端 RNIC</text></g><g class="v-sub" text-anchor="middle" font-size="18"><text x="258" y="75">NVLink</text><text x="258" y="209">PCIe</text><text x="578" y="209">RoCEv2</text></g></svg>
</div>
<p class="v-caption">图 1｜两条发送路径示例。下方的跨机路径省去了 PCIe 交换机和以太网交换机，箭头表示数据流向。</p>
</div>
{% endraw %}

## 五、拓扑约束与集群可用带宽

### 1. Clos / Fat-tree 的路径与扩展能力

Clos、Fat-tree 通过 Leaf 接入服务器，再用 Spine 互联，提供多条等价路径和扩展空间。实际带宽还受以下配置影响：

- Leaf 的上行相对下行有多大过订阅比；
- ECMP 是否把多条大流哈希到同一路径；
- 跨 Rail 通信是否穿越额外层级；
- 故障后剩余路径是否出现新的热点。

### 2. Oversubscription：共享上行与二分带宽

回到开头那台 2:1 的 Leaf。只让一台服务器往外发，400G 端口可以跑满。让 32 台一起发，即使每台都测到过 400G，上行的 6.4 Tb/s 也不够分。如果通信双方都在这台 Leaf 下，则根本用不着抢上行。

再把集群切成大小相等的两半，两半之间最窄的割能通过多少流量，才是二分带宽（Bisection Bandwidth）关心的事。要估算一个训练作业能分到多少，先把 rank 的位置标在拓扑上，再看哪些消息要跨过去。

### 3. Rail-optimized：让并行维度与物理网络对齐

AI 集群常把每台服务器内相同编号的 GPU 或网卡连接到同一条 Rail。这样，跨节点 Collective 可以尽量沿固定 Rail 进行，减少不必要的横向跳转。

Rail 的实际利用取决于训练框架、NCCL 拓扑发现、容器调度、GPU/NIC NUMA 亲和性与物理布线的共同配合。多条物理路径若未与软件映射对齐，仍可能出现局部路径集中。

{% mermaid %}
flowchart TB
    subgraph S1[Server 1]
      G11[GPU 0] --- N11[NIC 0]
      G12[GPU 1] --- N12[NIC 1]
    end
    subgraph S2[Server 2]
      G21[GPU 0] --- N21[NIC 0]
      G22[GPU 1] --- N22[NIC 1]
    end
    subgraph S3[Server 3]
      G31[GPU 0] --- N31[NIC 0]
      G32[GPU 1] --- N32[NIC 1]
    end
    N11 --> R0[Rail 0 Fabric]
    N21 --> R0
    N31 --> R0
    N12 --> R1[Rail 1 Fabric]
    N22 --> R1
    N32 --> R1
{% endmermaid %}

## 六、400G / 800G 下的通信墙与性能口径

### 1. 序列化时间与端到端延迟下限

按开头的算法，4 MiB 在 400 Gb/s 下要约 84 µs，换成 800 Gb/s 是约 42 µs。沿整条路径还有这些开销，其中一部分可以流水重叠：

- Ethernet、IP、UDP、RoCE 等头部开销；
- PCIe DMA 与内存访问；
- 队列调度；
- 交换芯片转发；
- FEC 与 PHY Pipeline；
- 路径竞争；
- 接收端处理与完成队列更新。

### 2. 消息尺寸与时延、带宽需求

用经典的 $\alpha$-$\beta$ 模型表示一次消息传输：

$$
T(M)=\alpha+\beta M
$$

其中：

- $\alpha$ 是固定启动延迟；
- $\beta$ 是每字节传输时间；
- $M$ 是消息大小。

当 $\beta M$ 远小于 $\alpha$，链路提速一倍也省不了多少时间。反过来，传大块激活值和梯度时，能不能持续拿到带宽就很要紧。还要分清在哪儿量。Doorbell 写入和完成队列更新消耗主机侧资源，不能跟跨机的张量载荷一起记到交换机端口上。

### 3. 同步完成时间由尾部 Rank 决定

假如 1000 个 rank 都要完成这次通信才能进入下一步，999 个已经就绪，最后一个还得等 200 µs。只看各自收齐数据的时刻，平均值只推迟 0.2 µs，整组却得多等 200 µs。

所以我还想看 P99、P99.9，尤其是几条大流同时涌向一个出口，或者刚断了一条链路的时候。故障多久才能被发现？剩下几条路能不能把流量分开？有没有别的作业跟着一起等？

### 4. Line Rate 与应用 Goodput

从 400GbE 的 MAC 速率往上算，物理层编码和 FEC 的额外比特不用再从 400 Gb/s 里扣一次。要算应用实际收到的有效数据吞吐（Goodput），还得看这些开销和限制。

- 协议头和帧间隙；
- 重传；
- 空闲与流控；
- PCIe、DMA 和内存系统；
- 软件栈；
- 拥塞与路径不均；
- Collective 算法本身。

## 七、找出拖慢这一步的 rank

同样是最后一桶晚到，我会先查各个 rank 什么时候提交、什么时候收齐，再对照这段时间里的队列和端口计数器。

| 层级 | 常见规格或单项测试 | 作业运行时还要查什么 |
| :--- | :------- | :------- |
| 加速器 | 峰值 FLOPS | MFU、Scaling Efficiency、Step Time |
| 网卡 | 端口标称速率 | Goodput、小包 Mpps、DMA 效率、P99 延迟 |
| 交换机 | 总交换容量 | 二分带宽、缓冲、调度、故障降级 |
| Fabric | 是否“无损” | Incast、热点、重传、尾延迟、稳定性 |
| Collective | 单次带宽测试 | 真实模型下 AllReduce / All-to-All 完成时间 |
| 集群 | GPU 数量 | 作业完成时间、利用率、故障恢复时间 |

要是各个 rank 几乎同时提交，偏偏有一张卡最后才收齐，就沿这条路继续查。它的包是被交换机暂停在了上游，还是丢了一包，正在等重传？

<link rel="stylesheet" href="/css/series-page.css">

<div class="series-nav series-nav--single">
  <a href="/2026/06/28/ai-compute-interconnect-part2-reliability-rethink/" class="series-nav__link">下一篇：RDMA 可靠性与拥塞控制 →</a>
</div>

## 参考资料

1. [PaLM: Scaling Language Modeling with Pathways](https://arxiv.org/abs/2204.02311)
2. [NVIDIA Megatron Core: Parallelism Strategies Guide](https://docs.nvidia.com/megatron-core/developer-guide/latest/user-guide/parallelism-guide.html)
3. [Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM](https://arxiv.org/abs/2104.04473)
4. [Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity](https://arxiv.org/abs/2101.03961)
5. [NVIDIA NCCL User Guide: Collective Operations](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)
6. [NVIDIA Megatron Core: Context Parallelism](https://docs.nvidia.com/megatron-core/developer-guide/latest/user-guide/features/context_parallel.html)
7. [UALink 200G 1.0 Specification Overview](https://ualinkconsortium.org/blog/ualink-200g-1-0-specification-overview-802/)
