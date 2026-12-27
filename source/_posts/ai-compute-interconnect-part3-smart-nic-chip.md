---
lang: zh-CN
title: "智算互联（下）：高性能网卡的芯片架构"
date: 2026-06-28 22:38:30
categories: Silicon & Circuits
etoc: true
tags:
  - 智能网卡
  - SmartNIC
  - SerDes
  - RDMA
  - 芯片设计
  - 沐创
  - 国产芯片
  - 可编程网络
  - PCIe
  - Network-on-Chip
  - CPO
description: "一条 512 位宽、跑在 1 GHz 的总线，带得动 400G 网卡吗？从主机内存到网口，沿途要过 PCIe、DMA 和片上互联，传数据的同时还得查队列状态。"
keywords: 智算网卡, SmartNIC, RNIC, RDMA, SerDes, PCIe, DMA, NoC, FEC, CPO
---

{% note primary %}
<a href="/series/ai-interconnect/">智算互联 · 下篇</a>　中篇里，网卡要用位图跟踪收包和确认的进度。这些状态放进芯片，发包、收确认、处理重传都得访问它们。
{% endnote %}

<!-- more -->

<details>
<summary>Abstract · Part 3</summary>
<p lang="en">A 512-bit bus clocked at 1 GHz has seven cycles to spare out of every 32 when it carries 400 Gbit/s in full beats. I follow the transmit path through PCIe, DMA, queue state and on-chip memory to see where those cycles can go. Separate sections cover SerDes, forward error correction, IP integration and optical interconnects.</p>
</details>

## 一、32 拍里能空几拍

假设一条单向数据通路宽 512 bit，每拍最多传一次，时钟频率 1 GHz。先算最理想的情况。

$$
512\ \mathrm{bit} \times 1\ \mathrm{GHz}=512\ \mathrm{Gbit/s}
$$

如果这条总线每秒要传 400 Gbit，每次都传满 64 B，平均 32 拍里得有 25 拍传数据，可以空 7 拍。

在波形里数到 25 次握手，还得看看每拍有多少字节有效。假设其中有两拍各只带了 32 B 有效数据，加起来就少了一整拍。32 拍只传了 1536 B，吞吐降到 $512\times24/32=384$ Gbit/s。

这 7 拍限制的是平均吞吐。DMA 取数花上几十拍，只要能提前发出请求，前一批数据用完时下一批正好接上，总线一拍也不用空。反过来，哪怕查一次队列状态只停一拍，每 32 拍停 8 次也达不到目标。

这里的 400 Gbit/s 是给内部通路定的目标。对应到 400G 以太网端口，还得看在哪儿加包头，哪一段总线只传载荷，哪一段连包头也得传。

### 1. 端口之外的训练需求

训练时，GPU 连续发起大块传输，网卡得及时取回下一批数据。张量并行和专家并行对尾延迟还很敏感，一个丢包、慢流或异常队列就可能拖慢整次集合通信。假设有几万个队列对（Queue Pair，QP）在用，网卡每换一个 QP 发包，先要找回这条连接的状态。

### 2. 三个平面的职责分配

| 平面 | 主要职责 | 典型模块 |
| :--- | :------- | :------- |
| 数据平面 | 线速搬运和处理报文 | DMA、Parser、RDMA Engine、Scheduler、MAC、FEC |
| 控制平面 | 初始化、配置与异常处理 | 嵌入式 CPU、Firmware、管理队列、Telemetry |
| 管理与安全平面 | 生命周期、隔离和可信性 | Secure Boot、密钥、SR-IOV、设备管理、升级 |

通常，频繁执行且时延敏感的热路径尽量由固定逻辑承担，复杂而低频的控制由嵌入式核处理，需要随协议演进调整的部分则交给微引擎或受限指令集。

### 3. 典型数据路径

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">可左右滑动看完整路径，聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="网卡发送路径（可横向滚动）">
<svg style="min-width: 900px" viewBox="0 0 1000 480" role="img" aria-label="从主机或 GPU 内存发出一条 RDMA 消息的典型数据路径"><defs><marker id="pA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#5d7f96"/></marker></defs><text x="30" y="40" font-size="14" fill="var(--text-secondary)" letter-spacing="2" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">SMARTNIC · DATA PATH</text><text x="30" y="64" font-size="14" fill="var(--text-secondary)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">发送方向示意 · 数据与描述符从主机侧进入网卡</text><ellipse cx="144" cy="230" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="40,128 240,128 222,110 22,110" fill="#8fa7b6"/><polygon points="40,128 240,128 240,220 40,220" fill="#5c7383"/><polygon points="240,128 222,110 222,202 240,220" fill="#455c6c"/><line x1="40" y1="128" x2="240" y2="128" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="60" cy="148" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="60" y="152" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">01</text><text x="140" y="172" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Host / GPU 内存</text><text x="140" y="191" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">载荷缓冲区</text><ellipse cx="384" cy="230" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="280,128 480,128 462,110 262,110" fill="#7aa6c6"/><polygon points="280,128 480,128 480,220 280,220" fill="#3f6f96"/><polygon points="480,128 462,110 462,202 480,220" fill="#2b5578"/><line x1="280" y1="128" x2="480" y2="128" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="300" cy="148" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="300" y="152" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">02</text><text x="380" y="172" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">PCIe Controller</text><text x="380" y="191" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">ATS · PASID · SR-IOV</text><ellipse cx="624" cy="230" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="520,128 720,128 702,110 502,110" fill="#7aa6c6"/><polygon points="520,128 720,128 720,220 520,220" fill="#3f6f96"/><polygon points="720,128 702,110 702,202 720,220" fill="#2b5578"/><line x1="520" y1="128" x2="720" y2="128" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="540" cy="148" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="540" y="152" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">03</text><text x="620" y="172" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">DMA + 地址转换</text><text x="620" y="191" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">取描述符与载荷</text><ellipse cx="864" cy="230" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="760,128 960,128 942,110 742,110" fill="#78b7ae"/><polygon points="760,128 960,128 960,220 760,220" fill="#2f7f7a"/><polygon points="960,128 942,110 942,202 960,220" fill="#1f5f5b"/><line x1="760" y1="128" x2="960" y2="128" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="780" cy="148" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="780" y="152" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">04</text><text x="860" y="172" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">RDMA Transport</text><text x="860" y="191" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">QP · 重传 · 完成事件</text><ellipse cx="144" cy="450" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="40,348 240,348 222,330 22,330" fill="#78b7ae"/><polygon points="40,348 240,348 240,440 40,440" fill="#2f7f7a"/><polygon points="240,348 222,330 222,422 240,440" fill="#1f5f5b"/><line x1="40" y1="348" x2="240" y2="348" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="60" cy="368" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="60" y="372" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">05</text><text x="140" y="392" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Packet Processing</text><text x="140" y="411" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Parser · Scheduler</text><ellipse cx="384" cy="450" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="280,348 480,348 462,330 262,330" fill="#d2ad72"/><polygon points="280,348 480,348 480,440 280,440" fill="#9a7434"/><polygon points="480,348 462,330 462,422 480,440" fill="#77551f"/><line x1="280" y1="348" x2="480" y2="348" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="300" cy="368" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="300" y="372" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">06</text><text x="380" y="392" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">MAC / PCS / FEC</text><text x="380" y="411" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">线速与纠错</text><ellipse cx="624" cy="450" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="520,348 720,348 702,330 502,330" fill="#d2ad72"/><polygon points="520,348 720,348 720,440 520,440" fill="#9a7434"/><polygon points="720,348 702,330 702,422 720,440" fill="#77551f"/><line x1="520" y1="348" x2="720" y2="348" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="540" cy="368" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="540" y="372" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">07</text><text x="620" y="392" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">SerDes / PMA</text><text x="620" y="411" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">112G / 224G</text><ellipse cx="864" cy="450" rx="106" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="760,348 960,348 942,330 742,330" fill="#c59a9a"/><polygon points="760,348 960,348 960,440 760,440" fill="#8a4a4a"/><polygon points="960,348 942,330 942,422 960,440" fill="#6a3434"/><line x1="760" y1="348" x2="960" y2="348" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="780" cy="368" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="780" y="372" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">08</text><text x="860" y="392" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">DAC / 光模块</text><text x="860" y="411" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">铜缆或光互连</text><path d="M244,194 Q260,184 276,194" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M484,194 Q500,184 516,194" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M724,194 Q740,184 756,194" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M860,224V280H140V325" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M244,414 Q260,404 276,414" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M484,414 Q500,404 516,414" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/><path d="M724,414 Q740,404 756,414" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#pA)"/></svg>
</div>
<p class="v-caption">图 1｜RDMA 网卡（RNIC）发送方向的典型数据路径。箭头跟着数据走。图中没有画出描述符、地址映射、队列上下文、重传状态和完成事件的多次访问，模块划分也不对应某一款芯片。</p>
</div>
{% endraw %}

比如图里的 DMA 先发起读请求，主机内存里的载荷才会沿箭头方向回来。描述符不在片上时，可能还得更早发一笔读请求，先弄清楚去哪里取载荷。

## 二、PCIe 与主机侧吞吐上限

### 1. 大块数据也走 PCIe

PCIe Controller 通常负责：

- Link Training 与链路状态管理；
- Transaction Layer Packet（TLP）收发；
- BAR 与配置空间；
- MSI-X 中断；
- SR-IOV PF / VF；
- Advanced Error Reporting；
- ATS、PASID 等地址与进程隔离能力；
- 与 DMA Engine 交互。

顺着图 1 的发送方向看，网卡发出 PCIe 读请求，主机或 GPU 送回带数据的完成包。读请求能开多大、返回的包一次能带多少数据，分别受 Max Read Request Size 和 Max Payload Size 限制。路径上如果还跨了 NUMA 节点，或与别的设备共用 PCIe 交换机、Root Complex 和内存控制器，能分到的带宽也会变。

### 2. PCIe 4.0 x16 与 200G 级网卡

PCIe 4.0 每条 Lane 为 16 GT/s，采用 128b/130b 编码。x16 单向扣掉编码开销，上限约为 31.5 GB/s，即 252 Gbit/s。

按网卡每秒从主机取回 200 Gbit 载荷算，需要 25 GB/s。余下约 6.5 GB/s 还要分给 TLP 头、数据链路层开销、读描述符返回的数据和门铃写入等。地址不连续、小包多，往往会增加相同数据量所需的事务数。

### 3. PCIe 5.0 x16 与 400G 网卡

PCIe 5.0 每条 Lane 提高到 [32 GT/s](https://pcisig.com/what-bit-rates-does-pcie-50-specification-support-and-how-does-it-compare-prior-pcie-generations)。x16 单方向扣掉编码开销，上限为 $32\times16\times128/130\approx504$ Gbit/s，约 63 GB/s。

假设主机每秒要给 DMA 送 50 GB 载荷，已经占了约 79% 的带宽。向网卡返回的读完成包还有 TLP 头，同方向取回的描述符也要占带宽。网卡发出的读请求、写回主机的完成队列项（CQE）则走另一个方向。

PCIe 和网络端都是全双工。我会分别测从主机发、往主机收、收发同时满载三种情况。还得记下是哪一端发起操作。同样是 A 把数据送到 B，既可以是 A 向 B 做 RDMA WRITE，也可以是 B 向 A 做 RDMA READ，网络上的请求和响应就不同。

### 4. 800G 与主机接口的容量匹配

如果每秒有 800 Gbit 的数据必须沿同一方向经过主机接口，一条 PCIe 5.0 x16 就不够。可以考虑：

- PCIe 6.0 x16；
- 多个 PCIe Endpoint；
- 多 Host 或多 Accelerator 直连；
- 用板载 PCIe Switch 接入多条独立上行链路；
- 更紧密的 Scale-up 或芯粒级接口。

PCIe 6.0 采用 PAM4、FLIT、轻量 FEC 和 CRC，在 64 GT/s 下进一步翻倍带宽。[PCI-SIG：PCI Express 6.0](https://pcisig.com/pci-express-6.0-specification)

只在一条 PCIe 5.0 x16 后面加交换机，接再多设备也得分这 63 GB/s。

## 三、DMA、地址转换与元数据访问

### 1. RDMA 的数据仍然必须移动

RDMA 所谓“零拷贝”，主要指减少 CPU 介入和中间缓冲区复制。按操作类型，网卡还得做下面这些事。

- 读取 Work Queue Element（WQE）；
- 查询 Memory Region；
- 校验 Local Key / Remote Key；
- 完成虚拟地址到物理地址转换；
- 发起 PCIe Read / Write；
- 处理 Scatter-Gather List；
- 更新 Completion Queue Entry（CQE）；
- 维护 Doorbell 与 Producer / Consumer Index。

一条消息只有几十字节时，取一次描述符、写一条完成记录，开销已经不能忽略。换成 4 KiB 的 SEND，光是取载荷又可能分成多次 PCIe 读请求。[这条 SEND 的 PCIe 事务](/2026/11/25/rdma-four-operations/#rdma-host-path)可以和网口的分包数对照着看。

### 2. 地址转换缓存与 DMA 效率

虚拟化环境里，网卡发起 DMA 时得用对地址空间。常见机制包括：

- IOMMU；
- Address Translation Services（ATS）；
- Process Address Space ID（PASID）；
- Page Request Interface（PRI）；
- 网卡内部 Translation Cache。

地址转换缓存没命中，可能还得多等一次 PCIe 往返。这里要把 GPUDirect RDMA 单独拿出来看。[NVIDIA 的文档](https://docs.nvidia.com/cuda/gpudirect-rdma/index.html)要求参与点对点传输的设备对物理地址有一致的视图，使用 IOMMU 时需满足 1:1 映射条件。

### 3. 大规模队列意味着上下文分层存储

QP、CQ、内存区域和流表的状态放不下片上 SRAM 时，可以按访问频率分层。下图假设板上还有一层外部存储。

{% mermaid %}
flowchart LR
    D[Queue / Transport Engine] --> A[Hot Context<br/>On-chip SRAM]
    A -.miss.-> B[Warm Context<br/>On-board DRAM]
    B -.miss.-> C[Cold Context<br/>Host Memory]
{% endmermaid %}

假设规格表写着支持 100 万个 QP。建好以后只在其中几个上面发数据，连接状态可能一直留在片上。换成轮流从这 100 万个 QP 发包，片上缓存就得频繁换入换出。测试时可以固定消息大小和总流量，逐步扩大活跃 QP 数，观察什么规模下缓存未命中增多，板上 DRAM、PCIe 读请求和尾延迟各有什么变化。

## 四、RDMA Transport Engine 的状态与完成语义

### 1. 可靠连接需要维护什么

以 Reliable Connection（RC）为例，Transport Engine 需要维护：

- Packet Sequence Number；
- ACK / NAK；
- Retransmission Timer；
- RDMA Read / Write / Send / Atomic 语义；
- Outstanding Request；
- QP 状态；
- Completion Ordering；
- Congestion Notification；
- Error Recovery。

比如一条 WRITE 已经重传成功，旧包却又到了。这时要是把同一个请求再交给 DMA 做一次，远端应用刚更新的内容就可能被覆盖。

### 2. 包级多路径会扩大状态空间

如果网卡支持 Packet Spraying、乱序接收与选择性重传，通常还需要：

- 每包级路径选择；
- Out-of-order Tracking；
- Selective ACK / NACK；
- 直接数据放置；
- Duplicate Suppression；
- 更细粒度的重传 Buffer；
- 更复杂的完成条件判断。

更充分的多路径利用与更小的重传范围，需要以额外 SRAM、状态机和更大的验证状态空间为代价。

### 3. 协议灵活性与验证状态空间

假设定时器到期，一条请求进了重传队列。还没轮到调度器处理，软件就把这个 QP 复位了。等调度器取到请求，同一个 QP 号甚至可能已经分配给了另一条连接。

我会把复位放到重传请求入队前、入队后和发包前各试一次。除了看网口有没有多发包，还要看旧请求会不会改到新连接的序号、扣掉它的额度，或者给它报一条完成。下面几种情况也值得单独测。

- 包重复、乱序与丢失同时发生；
- ACK 或 Credit 本身丢失；
- 链路故障与路径切换；
- 多租户资源耗尽；
- Firmware 升级与状态迁移；
- 交换机行为不完全符合预期。

## 五、Packet Processing：固定功能与可编程性的分界

### 1. 数据面通常要处理什么

报文处理模块可能包含：

- Parser；
- Flow Classification；
- RSS / Hash；
- ACL 与五元组过滤；
- VXLAN、Geneve 等隧道；
- Checksum、TSO / LRO；
- Queue Selection；
- QoS 与 Scheduler；
- Telemetry；
- IPsec / MACsec；
- 厂商扩展 Header 与拥塞控制。

### 2. 固定功能 ASIC 的优势与边界

Ethernet MAC / PCS、CRC 和校验和、常见包头的解析、DMA 和成熟 RDMA 操作的快速路径，都是我会优先考虑用固定逻辑做的部分。队列调度器和 AES、SM4 等密码流水线也可以这样做。代价是协议一改，超出原来硬件能处理的范围，可能就得重新流片。

### 3. 嵌入式 CPU 适合控制面与慢路径

以 64 B 以太网帧为例，按 [RFC 5180 附录 A.1](https://www.rfc-editor.org/rfc/rfc5180.html#appendix-A.1) 的估算法，加上 8 B 前导码（含帧起始定界符）和平均 12 B 帧间隙，400 Gb/s 对应约 $400\times10^9/(84\times8)$，也就是每秒 5.95 亿帧。假设用一颗 1 GHz 的核逐帧串行处理，平均一帧摊不到两个周期。

我宁愿让 RISC-V、Arm 这些嵌入式核跑固件，管硬件初始化、建队列、改表和处理异常。控制报文、设备管理和遥测里那些复杂但不常走的分支，也适合放在这里。

### 4. 专用微引擎的性能与可编程性折中

比如隧道报头还在改，协议已经要逐包处理了。专用微引擎可以用一组精简指令做解析和封装，多线程轮换来隐藏访存延迟，用本地 Scratchpad 和硬件队列暂存状态。它通常靠近 Parser、DMA 和密码模块，遥测及拥塞控制中需要逐包调整的逻辑也可以交给它。

### 5. CGRA 的结构判定依据

Coarse-Grained Reconfigurable Array（CGRA）通常由多个可编程处理单元与可配置互联构成，擅长映射规则数据流和算术计算图。

判断某种引擎是否属于 CGRA，需要公开的处理单元、互联、调度或映射模型作为依据。“可编程”与“可重构微引擎”仅是功能描述，不足以确定其内部结构。

## 六、片上互联的位宽、仲裁与存储

### 1. AXI 接口之外还有谁在争带宽

AMBA AXI 规定一次读写要用哪些通道、怎样握手。两路 DMA 都要写同一块 SRAM，哪一路先写、另一路等几拍，还要看芯片里的交叉开关（Crossbar）、仲裁器和各个 SRAM Bank 怎样连接。规模再大，片上网络（Network-on-Chip，NoC）的路由和桥接也会影响带宽。即使芯片外的 PCIe 够快，片内仍可能堵在一个写口上。

### 2. 1 Tbps 数据通路的带宽预算

开头算过，512 bit × 1 GHz 的上限是 512 Gbit/s。即便把位宽翻倍，1024 Gbit/s 的原始带宽要搬 1000 Gbit/s 有效数据，平均 128 拍里也只剩 3 拍可以空着。

要承载 1 Tbps，可以采用：

- 1024-bit × 1 GHz；
- 512-bit × 2 GHz；
- 多条并行 256 / 512-bit Fabric；
- 分片 Packet Pipeline；
- 多 Bank SRAM 与多 DMA Channel。

前两项直接增加带宽，后几项得有足够的并行通路才能奏效。几个 DMA Channel 要是最后都挤到同一个 512 bit、1 GHz 的写口，带宽上限还是 512 Gbit/s。

### 3. SRAM 容量、端口与状态访问

高性能网卡需要 SRAM 存放：

- Packet Buffer；
- QP / CQ Context Cache；
- Flow Table；
- Retransmission State；
- Descriptor；
- Scheduler Queue；
- Security Association；
- Telemetry Counter。

假设同一拍里，发包逻辑要读 QP，收 ACK 的逻辑要更新 QP，重传定时器也要查状态。即使容量够用，这几次访问也可能落在同一个 Bank。不同的 QP 可以尽量分散存放。要是三次访问恰好针对同一个 QP，就还得安排好读写顺序，保证发包逻辑读到正确的状态。

把上下文缓存做大，能减少访问片外存储的次数，却解决不了上面的端口冲突，还会增加面积和静态功耗。要不要加端口，我会先看仲裁时没轮到的请求能不能等，等的时候数据通路有没有别的包可发。

### 4. 数据通路与控制通路的资源隔离

固件读一批遥测计数器时，要是一直占着发包也要用的 SRAM 端口，正常流量的时延就会跟着抖。管理请求可以另走一套片上互联，计数器也可以单放一个 Bank。必须共用 NoC 时，还可以给数据面保留带宽、提高优先级，或者限制控制面发起请求的速率。故障集中出现、异常处理最忙的时候尤其要测。

## 七、智算网卡中的安全与隔离

### 1. 多租户训练环境的保护对象

一台 GPU 服务器上，几个租户的训练数据、模型参数、梯度和 Checkpoint 可能要从同一个端口出去。换成推理服务，还要考虑请求、KV Cache、Agent 的工具调用和中间状态。除了隔离各自能访问的内存，数据跨机传输时也可能需要加密和身份认证。

### 2. Inline Security 与数据路径开销

全靠 CPU 或 GPU 做加密，除了占用计算资源，还可能多读写几次内存，干扰 GPU Kernel 的执行。要维持线速，可以把加解密与认证放到网卡的报文路径上做，例如 Inline IPsec / MACsec。

{% note info %}
前面算过 PCIe 4.0 x16 配 200G。看[沐创 N20 的公开资料](https://mucse.com/about/detail.aspx?Id=280&mtt=1)，主机接口就是 PCIe 4.0 x16，网络侧有双 100G 端口。再看型号表，标注 RDMA 卸载的是 R2 系列，标注硬件加密与可编程引擎的是 N20H-S2。要确认 RoCEv2 和 Inline Security 能不能同时用，还得查具体型号。
{% endnote %}

### 3. 密钥管理与安全状态

以 [IPsec ESP 的防重放检查](https://www.rfc-editor.org/rfc/rfc4303.html#section-3.4.3)为例，接收端要为每个启用这项检查的安全关联（Security Association）维护一个序号窗口。芯片能同时存下多少个关联，切换租户或轮换密钥时能否及时找到正确的状态，直接影响逐包处理。

不同租户的密钥还得隔离。安全启动、固件签名和设备证明要和密钥的注入、更新、撤销配合，生产测试和调试端口也得限制访问。

### 4. 安全也会消耗 PPA 与验证资源

安全模块占用面积、功耗、Buffer 与验证资源。低时延封闭 Fabric 未必需要全部功能，具体配置应与实际威胁模型匹配。

产品层面需要进一步回答：

- 是否采用不同 SKU；
- 安全模块关闭后能否完全旁路；
- Inline 加密对 RDMA 延迟与吞吐影响多大；
- 能否接入云平台密钥管理和可信计算体系；
- 安全能力是否真正对应用户威胁模型。

## 八、驱动、Firmware 与通信软件栈

把建立队列和提交数据分开画，就看得出驱动和固件在哪儿参与。以 [Linux 用户态 verbs](https://docs.kernel.org/infiniband/user_verbs.html) 为例，分配资源走内核，正常收发时用户态可以直接写映射到进程里的硬件寄存器。

{% mermaid %}
flowchart TB
    A[PyTorch / Training Framework] --> B[NCCL / MPI / Collective Library]
    B --> C[libfabric / Verbs / Communication Runtime]
    C --> D[User-space Provider]
    D -->|Doorbell| F[Queue + RDMA + DMA Hardware]
    D -.->|Setup| K[Kernel Driver]
    K -.->|Configuration| E[Firmware]
    E -.->|Queue state| F
    F --> G[Ethernet Fabric]
{% endmermaid %}

### 1. 驱动决定硬件能否被稳定使用

驱动需要处理：

- Device Initialization；
- Queue Allocation；
- Memory Registration；
- Interrupt 与 Polling；
- SR-IOV；
- Error Recovery；
- Firmware Upgrade；
- ethtool / devlink / RDMA Core；
- NUMA 与 CPU Affinity。

这些能力不直接提高端口峰值，却决定网卡能否在真实服务器中长期稳定运行。

### 2. Collective Library 决定实际流量形态

GPUDirect RDMA 没有启用，跨机传输可能得先把 GPU 上的载荷搬进主机内存。拓扑发现有误，几张 GPU 又可能挤在同一张网卡上，旁边的端口却闲着。前一种情况多搬了一次数据，后一种情况浪费了一条路。

NCCL、MPI 或其他通信运行时会决定：

- Ring、Tree 或分层算法；
- 通道数量；
- Chunk Size；
- GPU、NIC 与 NUMA 的绑定；
- 多 Rail 使用方式；
- 是否启用特定网络插件。

### 3. Firmware 升级

初始化、配置、错误恢复都要用到 Firmware。一批卡可能有几种硬件 Revision。出安全更新时，新旧驱动要兼容，升级中途失败了得有办法回滚，哪一步失败也得有日志可查。

### 4. 兼容性与现场维护积累

除了新旧硬件，服务器上的 BIOS、BMC、PXE、NC-SI，软件栈里的 Linux 内核、DPDK、RDMA Core 和 GPU Runtime，都要做兼容测试。一次流片结束，驱动和固件的维护还得做很多年。

我觉得国产网卡有机会做得更好的地方，就在异构平台的适配和现场支持上。比如换了一版内核、驱动或者 GPU Runtime，训练突然慢了。要是日志里能查到实际选了哪张卡、走了哪条路，就可以先确认原来走 PCIe 点对点的传输有没有绕回主机内存。

做高速 Scale-out 网卡积累的 SerDes、封装、DMA 和部分协议设计，还能用到 Scale-up 互联里。后者对时延的要求更紧，还得支持 Load、Store 和 Atomic 等访问，配合加速器的软件模型。专用交换芯片、Fabric Manager、故障域和拓扑管理也要一起考虑。

## 九、回到那 7 拍

我会先做两组对照。第一组固定方向和端口，把大消息换成小消息。要是 DMA 还有余量，发包率却上不去，我就去数每个包得取几次描述符、读几次上下文，最后一拍有多少字节有效。

第二组固定消息大小，先单向发，再把反方向也跑起来。两边单独跑都能满速，同时跑却掉了下来，就沿收发路径找共用的 SRAM Bank、仲裁器和 PCIe 资源。

最后对着波形数有效字节。平均每 32 拍得送走 1600 B。要是只有 1536 B，可能只握手了 24 次，也可能握手了 25 次，里面有两个半满的尾拍。前一种要分清是上游没送数据，还是下游没准备好。后一种先看报文长度和总线的字节对齐。

<details>
<summary>完整测试清单与复现条件</summary>

**基础数据面**

- 单端口与多端口同时吞吐；
- 64 B、128 B、256 B、1 KB、4 KB、1 MB 消息性能；
- 单向与双向吞吐；
- PCIe Read / Write Efficiency；
- 功耗与每 Gbit/s 能效；
- 不同 NUMA 与 PCIe Topology 下的性能。

**RDMA**

- 最大 QP / CQ / MR 数量；
- 活跃连接规模下的 Context Cache Miss；
- RDMA Read、Write、Send 延迟；
- RC 丢包恢复；
- Selective Retransmission；
- Out-of-order 深度；
- Memory Registration 开销；
- GPUDirect RDMA 的真实路径。

**AI Collective**

- NCCL Tests AllReduce / AllGather / ReduceScatter / All-to-All；
- 8、16、64、256 节点扩展；
- Ring、Tree 与 Hierarchical Algorithm；
- 多 Job 并发；
- MoE Incast；
- P50、P99、P99.9 延迟；
- 故障后的恢复时间。

**端网协同**

- 配套交换机和 ECN 配置；
- Packet Spraying 的路径选择；
- Credit 或其他反馈机制；
- Telemetry；
- 是否依赖私有扩展；
- 与第三方交换机的兼容性；
- PFC 开启、关闭和混合场景。

**安全与虚拟化**

- Inline IPsec / MACsec 吞吐和延迟；
- 加密开启后的 RDMA 性能；
- VF 数量与隔离；
- 密钥管理；
- Firmware 安全；
- 恶意租户压力下的资源保护。

每组结果一起记下服务器、GPU、交换机、线缆、拓扑、驱动、固件和通信库版本，附上消息大小和完整命令。

</details>

## 专题一、112G/224G SerDes 的信道与误码约束

### 1. PAM4 的速率收益与信噪比代价

现代高速以太网广泛采用 PAM4（四电平脉冲幅度调制）。同样的符号率下，NRZ 每个符号传 1 bit，PAM4 能传 2 bit。

把同样大的电压摆幅分成四级，相邻电平等间隔时，间距只剩下原来的三分之一。眼图里原来的一个大眼变成三个小眼，留给热噪声、电源噪声、串扰和抖动的余量都紧了。封装、PCB 和连接器带来的插入损耗与反射，以及光电器件的线性度，也会影响接收端的判决。

### 2. 发送端与接收端均衡

发送端常使用 Feed-Forward Equalization（FFE）预加重，接收端可能使用：

- Continuous-Time Linear Equalizer（CTLE）；
- Variable Gain Amplifier；
- Decision Feedback Equalizer（DFE）；
- Clock and Data Recovery（CDR）；
- ADC / DSP 或模拟判决电路。

均衡能改善眼图，也要付出功耗。DFE 如果判错了一个符号，错误还可能通过反馈影响后面的判决。

### 3. Pre-FEC BER 与 Post-FEC BER

先看纠错前的误码率（Pre-FEC BER），再看前向纠错（Forward Error Correction，FEC）之后还剩多少误码。挑选链路时，要和具体的码型、码长配在一起看。

$$
\text{Channel Loss / Noise}
\rightarrow \text{Equalization}
\rightarrow \text{Pre-FEC BER}
\rightarrow \text{FEC Coding Gain}
\rightarrow \text{Post-FEC BER}
$$

在规定使用 FEC 的链路上，即使此刻信噪比很高，也得把纠错延迟算进整条路径。两套设计用的都是 PAM4，延迟还会随以下条件变化。

- 码型与码长；
- Decoder 架构；
- 并行度；
- Interleaving；
- 时钟频率；
- PHY Pipeline。

### 4. 224G 与不同 Reach 的实现边界

OIF 的 [CEI-224G](https://www.oiforum.com/technical-work/hot-topics/common-electrical-i-o-cei-224g/) 把不同距离的接口分开研究。XSR 用在封装内，VSR 从芯片接到模块。MR 项目的目标信道最长 500 mm PCB，最多经过一个连接器。LR 涉及背板和铜缆，其中背板的目标是最长 1000 mm、最多两个连接器。换一条这样的通道，均衡、材料、封装和功耗预算都得重新算。

## 专题二、高速 IP 自研还是采购

### 1. SerDes 是工艺绑定的模拟系统

数字逻辑可以通过综合与布局布线迁移，但高速 SerDes 深度依赖：

- 晶体管模型；
- PLL / CDR；
- I/O Device；
- Package Model；
- ESD；
- PVT Corner；
- 模拟版图与寄生参数；
- 测试芯片和实验室设备。

换一个工艺节点，RTL 可以重新综合，SerDes 的眼图和误码率却得在新工艺上重新验证。

### 2. 成熟 IP 与首次流片风险

部分数字逻辑问题还可能通过 Firmware、旁路或后续版本缓解；关键 SerDes 通道若无法满足眼图与 BER 要求，则可能直接限制目标端口速率。

成熟 IP 的价值通常包括：

- Silicon Proven 记录；
- 标准 Compliance 经验；
- 信道、封装和测试模型；
- 缩短上市周期；
- 降低首次流片失败风险。

代价则是授权费、Royalty、供应商锁定、工艺绑定与定制受限。

### 3. IP 采购后的集成与验证责任

即使购买 SerDes、PCIe 或 DDR IP，芯片公司仍要完成：

- IP 评估与 PPA 验证；
- SoC 集成；
- Clock、Power 与 Reset；
- DFT；
- Package / Board SI；
- Firmware；
- Compliance；
- Yield 与量产测试。

拿到一份硅验证记录，还得对照自己的设计，看看用的工艺、封装和信道差在哪儿。比如 IP 在短通道上跑到了目标速率，换到项目里的长背板上，眼图和误码率还得重新验。

### 4. 系统差异化与研发资源分配

对于资源有限的团队，以下系统能力值得优先评估：

- RDMA Transport；
- Congestion Control；
- Packet Spraying 与乱序恢复；
- Queue / Context 管理；
- 安全卸载；
- 可编程数据面；
- 驱动、Firmware 与生态适配。

若产品差异化主要来自这些位置，将研发资源投入相应机制和软件适配，可能比全面重做成熟 PHY 更符合项目目标。

## 专题三、铜通道的限制与 CPO 的取舍

### 1. 高速电通道的损耗与功耗预算

从芯片到前面板光模块，SerDes 信号需要穿过封装、PCB 与连接器。Lane 速率和端口密度提高后，主要约束包括：

- 插入损耗增加；
- Retimer / DSP 功耗上升；
- PCB 材料更昂贵；
- 前面板散热困难；
- 信号完整性 Margin 缩小。

Co-Packaged Optics（CPO）把光引擎放到交换 ASIC 附近，缩短高损耗电通道，再通过光纤离开封装。

### 2. 电互联与光互联的方案谱系

| 方案 | 电通道与光电转换 | 模块可维护性 | 功耗主要受什么影响 | 主要特点 |
| :--- | :--------- | :----------- | :------- | :------- |
| 无源 DAC | 直连铜缆 | 高 | 无需有源信号调理 | 距离短、成本低 |
| AEC | 铜缆 + 有源均衡 | 高 | 有源器件增加功耗 | 可延长铜缆距离 |
| Retimed Pluggable Optics | ASIC 到前面板 | 很高 | 重定时和 DSP | 生态成熟、易更换 |
| LPO / LRO | ASIC 到前面板 | 高 | 省去全部或部分模块侧 DSP | 链路预算更敏感 |
| NPO | 光引擎靠近 ASIC | 中 | 电通道缩短 | 保持部分模块化 |
| CPO | 光引擎与 ASIC 共封装 | 较低 | 进一步缩短高速电通道 | 高带宽密度，维护和良率复杂 |

### 3. 已公开的 CPO 产品路线

Broadcom 已公开多代高容量 CPO 交换平台，强调系统功耗与带宽密度收益。[Broadcom：第三代 CPO](https://investors.broadcom.com/news-releases/news-release-details/broadcom-announces-third-generation-co-packaged-optics-cpo)

NVIDIA 也公开了 Spectrum-X Ethernet Photonics，将硅光引擎放到交换 ASIC 封装附近。[NVIDIA Silicon Photonics Networking](https://www.nvidia.com/en-sg/networking/products/silicon-photonics/)

这两家的功耗和可靠性数字各有比较对象和测试条件，不能直接放在一起比。

### 4. CPO 的代价

- 光引擎与高功耗 ASIC 热耦合；
- 封装良率与测试复杂；
- 单个光引擎故障可能影响整机维修；
- 外置激光源、光纤连接器和自动装配要求高；
- 供应链从模块级转向封装级协作；
- 现场更换不如可插拔模块简单。

我更看好 CPO 先用在端口特别密的高容量交换机上。要是电通道还能满足要求，前面板上哪个模块坏了就换哪一个，这个好处也很实在。可插拔模块、LPO、LRO、AEC 和 NPO 这些方案，我觉得还会共存很久。

---

<link rel="stylesheet" href="/css/series-page.css">

<div class="series-nav series-nav--single">
  <a href="/2026/06/28/ai-compute-interconnect-part2-reliability-rethink/" class="series-nav__link">← 上一篇：RDMA 可靠性与拥塞控制</a>
</div>

## 参考资料

1. [PCI-SIG：PCIe 5.0 Bit Rates and Bandwidth](https://pcisig.com/what-bit-rates-does-pcie-50-specification-support-and-how-does-it-compare-prior-pcie-generations)
2. [PCI-SIG：PCI Express 6.0 Specification](https://pcisig.com/pci-express-6.0-specification)
3. [OIF：Common Electrical I/O CEI-224G](https://www.oiforum.com/technical-work/hot-topics/common-electrical-i-o-cei-224g/)
4. [NVIDIA：GPUDirect RDMA Documentation](https://docs.nvidia.com/cuda/gpudirect-rdma/)
5. [Linux Kernel：Userspace Verbs Access](https://docs.kernel.org/infiniband/user_verbs.html)
6. [UALink 200G 1.0 Specification Overview](https://ualinkconsortium.org/blog/ualink-200g-1-0-specification-overview-802/)
7. [Broadcom：Third-Generation Co-Packaged Optics](https://investors.broadcom.com/news-releases/news-release-details/broadcom-announces-third-generation-co-packaged-optics-cpo)
8. [Broadcom：What Is Co-Packaged Optics](https://www.broadcom.com/topics/what-is-co-packaged-optics)
9. [NVIDIA：Silicon Photonics Networking](https://www.nvidia.com/en-sg/networking/products/silicon-photonics/)
10. [沐创 N20 公开产品信息](https://mucse.com/about/detail.aspx?Id=280&mtt=1)
