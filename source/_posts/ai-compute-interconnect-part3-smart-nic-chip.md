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
description: "一条 512 位宽、跑在 1 GHz 的总线，带得动 400G 网卡吗？沿发送路径算算 PCIe 的带宽，再看 DMA 和队列状态要争用哪些片上资源。"
keywords: 智算网卡, SmartNIC, RNIC, RDMA, SerDes, PCIe, DMA, NoC, FEC, CPO
---

{% note primary %}
<a href="/series/ai-interconnect/">智算互联 · 下篇</a>　中篇留下了一个硬件问题。网卡要记住哪些包需要重传，下一拍的新数据又来了，这两件事能不能同时做？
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

如果这条总线每秒要搬 400 Gbit，每次都搬满，平均 32 拍里得有 25 拍传数据。剩下 7 拍，等 DMA、查队列状态、跟别的模块抢 SRAM 端口，够不够？

哪怕数出了 25 次握手，也可能还差一点。假设其中有两拍各只带了 32 B 有效数据，加起来就少了一整拍。32 拍只搬了 24 拍的量，吞吐掉到 $512\times24/32=384$ Gbit/s。

这里的 400 Gbit/s 是给这条内部通路定的目标。换成 400G 以太网端口，就得先画清楚在哪儿加包头，哪一段总线只搬载荷，哪一段连包头也得搬。

### 1. 端口之外的训练需求

GPU 连续发起大块传输时，网卡得及时取回下一批数据。张量并行和专家并行还怕拖尾。一个丢包、慢流或异常队列就可能拖慢整次集合通信。现在假设有几万条队列对（Queue Pair，QP），几张卡同时要发包，网卡每次换一条队列，先要找回这条连接的状态。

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

连接 GPU 或主机内存时，多数业务数据都需经过 PCIe。因此，标称链路速率之外，还应检查 Max Payload Size、Read Request、Completion、NUMA、Root Complex、PCIe Switch 与内存控制器的实际行为。

### 2. PCIe 4.0 x16 与 200G 级网卡

PCIe 4.0 每 Lane 为 16 GT/s，采用 128b/130b 编码。x16 单方向编码后的原始有效带宽约为 31.5 GB/s，即约 252 Gbit/s。

对于网络端总带宽为 200 Gbit/s 的网卡，PCIe 4.0 x16 在数值上能够覆盖单方向线速，但实际余量还要扣除：

- TLP 与 Data Link Layer 开销；
- DMA 地址不连续；
- Doorbell、CQE 和元数据访问；
- 小包造成的事务效率下降；
- IOMMU 与地址转换；
- 多设备共享 Root Complex；
- Host Memory 或 GPU Memory 的实际服务能力。

### 3. PCIe 5.0 x16 与 400G 网卡

PCIe 5.0 每条 Lane 提高到 [32 GT/s](https://pcisig.com/what-bit-rates-does-pcie-50-specification-support-and-how-does-it-compare-prior-pcie-generations)。x16 单方向扣掉编码开销，上限为 $32\times16\times128/130\approx504$ Gbit/s，约 63 GB/s。

假设主机每秒要给 DMA 送 50 GB 载荷，已经占了约 79% 的带宽。向网卡返回的读完成包还有 TLP 头，同方向取回的描述符也要占带宽。反过来，网卡发出的读请求走另一个方向，两边得分开算。

PCIe 与网络端均为全双工，以下工作状态需要分别验证：

- Host-to-Network；
- Network-to-Host；
- 双向同时满载；
- RDMA Read 与 RDMA Write 的非对称事务行为。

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

这些元数据与控制操作同样占用时间、带宽和状态访问资源。在小消息或大量活跃队列场景中，它们的相对成本尤其需要关注。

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

假设规格表写着支持 100 万 QP。建好以后只在几条上面发数据，跟轮流从这 100 万条上发，考的是两件事。后者会不断换上下文。我会固定消息大小和总流量，逐步扩大活跃 QP 数，看缓存未命中率、PCIe 读请求数和尾延迟是不是在同一个地方开始往上走。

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

假设重传定时器到期，把一条请求送进了重传队列。还没轮到调度器处理，软件把这个 QP 复位了。等调度器终于取到请求，它怎么知道请求已经过期？如果同一个 QP 号又分配出去，还能不能认出旧请求？

我会把复位放到重传请求入队前、入队后和发包前各试一次。检查点除了线上有没有多发包，还要看旧请求会不会改到新连接的序号、扣掉它的额度，或者给它报一条完成。类似的组合还有：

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

稳定且延迟敏感的逻辑适合固定实现；协议变化频繁或客户差异较大的功能，则可以由微引擎或处理器承担。两者的边界取决于性能预算与后续修改需求。

### 2. 固定功能 ASIC 的优势与边界

功能稳定、每个包都要用的逻辑，我会优先考虑固定实现。比如：

- Ethernet MAC / PCS；
- CRC / Checksum；
- 常见 Parser；
- DMA Fast Path；
- 成熟 RDMA 操作；
- Queue Scheduler；
- AES、SM4 等密码流水线。

其限制是协议变化可能超出既有逻辑的覆盖范围，此时硬件修改往往需要重新流片。

### 3. 嵌入式 CPU 适合控制面与慢路径

RISC-V、Arm 或其他嵌入式核常用于：

- 初始化硬件；
- 管理 QP 与异常；
- 运行 Firmware；
- 处理 Control Packet；
- 更新 Table；
- 设备管理与 Telemetry；
- 实现低频但复杂的协议逻辑。

以 64 B 以太网帧为例，按 [RFC 5180 附录 A.1](https://www.rfc-editor.org/rfc/rfc5180.html#appendix-A.1) 的估算法，加上 8 B 前导码（含帧起始定界符）和平均 12 B 帧间隙，400 Gb/s 对应约 $400\times10^9/(84\times8)$，也就是每秒 5.95 亿帧。假设用一颗 1 GHz 的核逐帧串行处理，平均一帧摊不到两个周期。我宁愿让它只管建队列、改表和处理异常。

### 4. 专用微引擎的性能与可编程性折中

专用微引擎常具有：

- 多线程隐藏访存延迟；
- 受限但高效的指令集；
- 本地 Scratchpad；
- 硬件队列；
- 与 Parser、DMA、Crypto 紧耦合。

这些结构使微引擎能够承载可变协议、隧道、定制逻辑、Telemetry 与拥塞算法，在固定 ASIC 的确定性和通用 CPU 的灵活性之间形成数据面所需的折中。

### 5. CGRA 的结构判定依据

Coarse-Grained Reconfigurable Array（CGRA）通常由多个可编程处理单元与可配置互联构成，擅长映射规则数据流和算术计算图。

判断某种引擎是否属于 CGRA，需要公开的处理单元、互联、调度或映射模型作为依据。“可编程”与“可重构微引擎”仅是功能描述，不足以确定其内部结构。

## 六、片上互联的位宽、仲裁与存储

### 1. AXI 接口之外还有谁在争带宽

AMBA AXI 定义事务与通道语义，适合连接 Master 与 Slave；大型网络 SoC 还需要片上网络（Network-on-Chip, NoC）、Crossbar、Arbiter、Bridge 和多组 SRAM Bank。

带宽分析首先需要区分接口及互联所处的位置：

- PCIe 是芯片外部串行 I/O；
- AXI 是芯片内部事务接口；
- NoC 决定多个模块如何共享片上带宽；
- 实际吞吐取决于位宽、频率、并发、路由和仲裁。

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

假设同一个周期里，发包逻辑要读 QP，收 ACK 的逻辑要更新 QP，重传定时器也要查状态。SRAM 的容量够用，这几次访问却可能都落在同一个 Bank。是多给一个端口、重排地址，还是让其中一个请求等一拍？这时得看谁等了会让数据通路跟着空一拍。

### 4. 数据通路与控制通路的资源隔离

若 Firmware、遥测或异常处理长期占用与热路径共享的 NoC 或 SRAM 端口，控制活动便可能转化为数据面的时延抖动。

可采用的资源隔离方式包括：

- 独立管理网络；
- 数据面保留带宽；
- QoS 与优先级；
- 分离的 SRAM Bank；
- 控制面限速；
- 故障风暴下的资源保护。

## 七、智算网卡中的安全与隔离

### 1. 多租户训练环境的保护对象

一台 GPU 服务器上，几个租户的训练数据、模型参数、梯度和 Checkpoint 可能要从同一个端口出去。换成推理服务，还要考虑请求、KV Cache、Agent 的工具调用和中间状态。除了隔离各自能访问的内存，数据跨机传输时也可能需要加密和身份认证。

### 2. Inline Security 与数据路径开销

全靠 CPU 或 GPU 做加密，除了占用计算资源，还可能多读写几次内存，干扰 GPU Kernel 的执行。要维持线速，可以把加解密与认证放到网卡的报文路径上做，例如 Inline IPsec / MACsec。

{% note info %}
前面算过 PCIe 4.0 x16 配 200G。看[沐创 N20 的公开资料](https://mucse.com/about/detail.aspx?Id=280&mtt=1)，主机接口就是 PCIe 4.0 x16，网络侧有双 100G 端口。再看型号表，标注 RDMA 卸载的是 R2 系列，标注硬件加密与可编程引擎的是 N20H-S2。要确认 RoCEv2 和 Inline Security 能不能同时用，还得查具体型号。
{% endnote %}

### 3. 密钥管理与安全状态

加解密流水线跑满以后，安全状态放哪儿，密钥怎么换，又是一批问题：

- Security Association 数量；
- Key Provisioning；
- Rekey；
- Anti-Replay Window；
- 多租户密钥隔离；
- Secure Boot；
- Firmware 签名；
- Device Attestation；
- Debug Port 与生产测试安全。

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

我觉得国产网卡有机会做得更好的地方，就在这些异构平台的适配和现场支持上。换一版内核、驱动或者 GPU Runtime 以后，原先走 PCIe 点对点的路径还能不能走？出了问题，能不能从日志里查到它这次绕到了哪儿？

Scale-up 互联又多了一层要求。它可以复用 Scale-out 网卡开发中积累的 SerDes、封装、DMA 和部分协议设计，但还要解决更低时延下的 Load、Store 和 Atomic 语义、加速器软件模型、专用交换芯片、Fabric Manager、故障域和拓扑管理。

## 九、回到那 7 拍

我会先做两组对照。第一组固定方向和端口，把大消息换成小消息。要是 DMA 还有余量，发包率却上不去，我就去数每个包得取几次描述符、读几次上下文，最后一拍有多少字节有效。

第二组固定消息大小，先单向发，再把反方向也跑起来。两边单独跑都能满速，同时跑却掉了下来，就沿收发路径找共用的 SRAM Bank、仲裁器和 PCIe 资源。

回到开头的假设，波形里先数握手，再数握手那一拍真正送过去的字节。平均每 32 拍得送走 1600 B。少了的那几个字节，是总线空着没传，还是传了半拍？这两种情况要改的 RTL 很可能完全不同。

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

现代高速以太网广泛采用 PAM4（四电平脉冲幅度调制）。PAM4 每个 Symbol 携带 2 bit，因此能够在相近 Baud Rate 下提高数据率。

相应地，判决空间由一个大眼图变为三个较小眼图，电平间距缩小，对以下噪声与损耗的容忍度也更低：

- 热噪声；
- 串扰；
- 电源噪声；
- 抖动；
- 封装损耗；
- PCB 插入损耗与反射；
- 连接器；
- 光电器件线性度。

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

OIF 的 [CEI-224G](https://www.oiforum.com/technical-work/hot-topics/common-electrical-i-o-cei-224g/) 分了好几种传输距离。从封装内的 XSR，到接光模块的 VSR，再到要经过更长 PCB、连接器或铜缆的 MR、LR，均衡、材料、封装和功耗预算都得重新算。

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

我会先问一个问题。要是这条通道达不到目标速率，芯片上还有哪种办法能把它救回来？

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
| DAC | 直连铜缆 | 高 | 无有源信号调理 | 距离短、成本低 |
| AEC | 铜缆 + 有源均衡 | 高 | 有源器件增加功耗 | 可延长铜缆距离 |
| Retimed Pluggable Optics | ASIC 到前面板 | 很高 | 重定时和 DSP | 生态成熟、易更换 |
| LPO / LRO | ASIC 到前面板 | 高 | 省去全部或部分模块侧 DSP | 链路预算更敏感 |
| NPO | 光引擎靠近 ASIC | 中 | 电通道缩短 | 保持部分模块化 |
| CPO | 光引擎与 ASIC 共封装 | 较低 | 进一步缩短高速电通道 | 高带宽密度，维护和良率复杂 |

### 3. 已公开的 CPO 产品路线

Broadcom 已公开多代高容量 CPO 交换平台，强调系统功耗与带宽密度收益。[Broadcom：第三代 CPO](https://investors.broadcom.com/news-releases/news-release-details/broadcom-announces-third-generation-co-packaged-optics-cpo)

NVIDIA 也公开了 Spectrum-X Ethernet Photonics，将硅光引擎放到交换 ASIC 封装附近。[NVIDIA Silicon Photonics Networking](https://www.nvidia.com/en-sg/networking/products/silicon-photonics/)

这两家给出的功耗和可靠性数据，比较对象和测试条件各不相同。选型时我更在意另一件事，缩掉这段电通道以后，光引擎坏了该换什么？

### 4. CPO 的代价

- 光引擎与高功耗 ASIC 热耦合；
- 封装良率与测试复杂；
- 单个光引擎故障可能影响整机维修；
- 外置激光源、光纤连接器和自动装配要求高；
- 供应链从模块级转向封装级协作；
- 现场更换不如可插拔模块简单。

我更看好 CPO 先用在端口特别密的高容量交换机上。能在前面板直接换掉坏模块，对运维太方便了。可插拔模块和 LPO、LRO、AEC、NPO 这些方案，我觉得还会共存很久。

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
