---
lang: zh-CN
title: "为什么我觉得 x86 指令集就是一坨狗屎"
slug: why-x86-is-a-mess
permalink: 2026/11/04/why-x86-is-a-mess/
date: 2026-11-04 18:30:00
updated: 2026-11-04 18:30:00
categories:
  - 计算机体系结构
tags:
  - x86
  - ARM
  - RISC-V
  - 指令集
  - 计算机体系结构
description: "一条 ADD 里，立即数到底藏在第几个字节？再看一眼 x86S，连复位以后先跑什么模式，Intel 想改都没改成。"
etoc: true
mathjax: true
---

{% note primary %}
给内存里的一个数加一，x86 这四个字节我还挺喜欢。换我来设计译码器，我就没那么喜欢了。
{% endnote %}

<!-- more -->

## 四个字节，够了

```asm
add QWORD PTR [rdi], 1   ; 48 83 07 01
```

我用 GNU `as` 和 `objdump` 核过，确实只有 `48 83 07 01`。假设 `p` 在 RDI 里，它干的就是这件事。

```c
#include <stdint.h>
void increment(uint64_t *p) {
    *p += 1;
}
```

这里只比普通的单线程读改写，不要求各架构最后的条件标志相同。上面这条 `add` 没带 `lock`，不能拿来做跨核原子加法。

假设我在画 CPU 前端，想让两个译码器并排干活。64 位模式下，取回来的第一条指令以 `48 83` 开头，第二个译码器该从第几个字节读起？

{% visual_svg x86/encoding %}
图 1 · 立即数紧挨着 ModR/M，因为这里既没有 SIB 字节，也没有位移。<a href="#x86-ref-S02">[S02]</a>
{% endvisual_svg %}

`48` 是 REX.W，这里操作数宽 64 位。`83` 是组操作码，读到它就知道后面有个 8 位立即数。可它在哪儿？

还得读 `07`。这个 ModR/M 字节拆成二进制是 `00 000 111`。中间的 `000` 选中 ADD，前两位和末三位合起来给出寻址方式 `[rdi]`。这才轮到 `01`，符号扩展到 64 位以后就是要加的数。[S02](#x86-ref-S02)

换个地址看看。下边这两条也一样是加一。

```asm
add QWORD PTR [rdi+8], 1   ; 48 83 47 08 01
add QWORD PTR [rsp], 1     ; 48 83 04 24 01
```

第一条的 `07` 变成了 `47`，ModR/M 高两位从 `00` 变成了 `01`，后面多一个字节存位移 `08`。第二条连位移都没有，怎么也多了一个字节？因为这里 ModR/M 的低三位是 `100`，得再读一个 SIB 字节 `24`，才能知道基址是 RSP，没有索引寄存器。这两条的立即数都挪到了第五个字节。

第二个译码器原来从第 5 个字节读起，现在得从第 6 个读起。我要是一拍译四条呢？指令定长的话，知道第一条在哪儿，另外三条的起点也就知道了。x86 可以提前做长度预译码，也可以把译好的微操作缓存起来。光为了把指令切开，就得专门设计、验证一套逻辑。这就是我烦 x86 的地方。

### 一条指令能省多少空间

同一操作若用 A64 的普通 load/store 指令表达，可以写成：

```asm
ldr x8, [x0]
add x8, x8, #1
str x8, [x0]
```

对应的 RISC-V RV64I 实现为：

```asm
ld   t0, 0(a0)
addi t0, t0, 1
sd   t0, 0(a0)
```

这里 x86-64 用一条指令、4 字节，A64 和 RV64I 都用了三条、12 字节。给 RISC-V 加上压缩扩展，字节数还可能再变。

那条 `add` 在机器码里只算一条，到了核心内部，加载、运算、存储都有活干。具体拆成多少微操作，哪些能融合，得看微架构。A64 和 RISC-V 的高性能核心同样可能采用内部操作、投机执行和复杂调度。[S10](#x86-ref-S10)

### 取回来的字节怎么切

x86-64 的指令可以长 1 到 15 字节。它可能带有传统前缀、REX 前缀，也可能采用 VEX、EVEX 等扩展编码。寻址与操作数又可能需要 ModR/M、SIB、位移量和立即数。APX 还引入了 REX2。字段的位置和长度由指令类别与执行模式决定。[S02](#x86-ref-S02)

AArch64 的 A64 指令一律 4 字节。RISC-V 的基础指令也是 4 字节，常见的 RV64GC 还支持 2 字节的压缩指令。即便要分两种长度，看指令的最低两位也够了。RISC-V 规范还给更长的指令预留了编码空间。[S03](#x86-ref-S03) [S04](#x86-ref-S04) [S18](#x86-ref-S18)

{% visual_svg x86/length %}
图 2 · 在只支持 16 位与 32 位指令的 RISC-V 实现上，最低两位为 <code>11</code> 的指令长 4 字节，其余长 2 字节。<a href="#x86-ref-S02">[S02]</a> <a href="#x86-ref-S03">[S03]</a> <a href="#x86-ref-S18">[S18]</a>
{% endvisual_svg %}

## 这段逻辑能不能删

从 1978 年的 8086，到 286、386，再到 AMD64，16 位实模式、分段、保护模式、32 位兼容和 64 位长模式，一层层叠起来。这里还没算 x87 浮点栈、SIMD 扩展和各种前缀。[S01](#x86-ref-S01)

今天开个浏览器，当然用不着 16 位实模式。可往前倒到机器刚复位那一刻，Intel 64 处理器还得先从 8086 式的状态出发，再由启动代码切换模式。[S05](#x86-ref-S05)

{% visual_svg x86/boot %}
图 3 · Intel 在 2023 年提出，干脆让处理器一复位就进入 64 位模式。<a href="#x86-ref-S05">[S05]</a>
{% endvisual_svg %}

Intel 的 x86S 草案打算省掉启动时的几次模式切换，去掉 16 位寻址，保留 64 位系统下运行 32 位应用的兼容子模式。唤起其他核心的启动中断（SIPI）得有个 64 位的替代方案。[S05](#x86-ref-S05)

更别扭的是，已经进了 64 位模式，还得退出来。看 [Linux 6.13 的启动代码](https://github.com/torvalds/linux/blob/v6.13/arch/x86/boot/compressed/head_64.S#L510-L574)。如果要从四级分页切到五级，内核先跳到 32 位兼容模式，关分页，换页表，翻转 `CR4.LA57` 这一位，再开分页，跳回 64 位代码。x86S 原本打算让系统开着分页就能切换。Intel 收到产业伙伴的反馈后，决定不再推进这份提案。[S05](#x86-ref-S05)

{% visual_svg x86/history %}
图 4 · 从 8086 到 x86S。386 扩到 32 位，AMD64 又把通用寄存器扩到 64 位。<a href="#x86-ref-S16">[S16]</a> <a href="#x86-ref-S15">[S15]</a> <a href="#x86-ref-S05">[S05]</a>
{% endvisual_svg %}

2024 年，Intel、AMD 与产业伙伴成立了 x86 生态咨询组。[S06](#x86-ref-S06) 拿启动流程来说，做 CPU 的人能省下一些逻辑，写固件、操作系统和虚拟机的人却得跟着改。

写 RTL 时，我可以在给定的输入和约束下，设法证明一个分支永远走不到，删掉那段死逻辑。换成 x86，谁来证明全世界的固件、虚拟机和旧软件都用不到它？

## 兼容这笔账怎么算

有些活每一代都要干。一条变长指令跨过了取指边界怎么办？切换模式时碰到异常，该保存哪些状态？再加上虚拟化，每种组合都得有人查规格、写用例、跑回归。特性枚举、微码更新、ABI 兼容还得和系统软件一块儿验证。

Intel 和 AMD 的 2025 财年年报里，研发费用分别是 138 亿和 80.91 亿美元，CPU、GPU、软件等项目都在里面。单独花在维护 x86 兼容性上的钱，财报里查不到。[S07](#x86-ref-S07) [S08](#x86-ref-S08)

### 译码器吃多少电

Hirki 等人在 2016 年的 USENIX CoolDC 论文里用了个挺巧的办法。他们关掉 Core i7-4770 的睿频和超线程，把同一个循环展开不同次数。循环小的时候，微操作缓存供得上，译码器可以歇着。一直展开到缓存放不下，译码器又得干活。

算上各个变体，他们一共用了 49 个微基准，每个都跑两种展开倍数。用 RAPL 读封装能耗，配合性能计数器做线性回归。在超出微操作缓存容量的那组实验里，估出来的译码器功耗占**封装功耗的 3%–10%**。[S09](#x86-ref-S09)

{% visual_svg x86/power %}
图 5 · 以论文里的第一个微基准为例，循环展开 64 次时封装能耗最低，展开 128 次时超出了微操作缓存的容量。<a href="#x86-ref-S09">[S09]</a>
{% endvisual_svg %}

这组实验改的是循环展开次数，硬件没变。我更想看精简前后的两版设计。拿掉几个旧模式，前端哪块逻辑能删？同样一拍译四条指令，时序能不能宽松一点？回归能少跑多少项？

## 看看 Mac 换芯时一起换掉了什么

2020 年 Apple 宣布 Mac 要从 Intel 迁到 Apple Silicon，跟着来的有编译工具、Universal 2 二进制和 Rosetta 2 翻译层。[S20](#x86-ref-S20) 按 Apple 在 2026 年 9 月公布的安排，macOS 27 是普遍支持 Rosetta 的最后一个大版本，此后只为某些依赖 Intel 框架的老游戏保留支持。[S11](#x86-ref-S11) [S12](#x86-ref-S12)

Apple Silicon 的性能和能效确实出色。可 Mac 换芯时，制程、频率、电压、缓存、内存和互连都跟着变了。拿两台 Mac 跑个分，怎么把 A64 定长编码的那一份单拎出来？

《ISA Wars》比较 ARM、MIPS 和 x86 时也遇到了这个麻烦。各家核心的设计目标和实现差异很大，光按 RISC 和 CISC 分组，预测不了性能和能效。[S10](#x86-ref-S10)

{% visual_svg x86/frontend %}
图 6 · 假设两边都做宽发射、乱序执行。定长编码省下了判断长度的工作，指令之间的数据依赖还得照查。<a href="#x86-ref-S10">[S10]</a>
{% endvisual_svg %}

AArch64 也有 SVE、SME、虚拟化、安全机制和一大批系统寄存器要维护。RISC-V 可以按需选扩展，轮到我发一个二进制包，就得先弄清楚目标机器都支持哪些扩展。这也是 RISC-V 要做 Profile 的原因之一。[S18](#x86-ref-S18) [S19](#x86-ref-S19)

要我从头做一颗通用 CPU，我还是倾向于 A64 或 RISC-V。缓存、预测、调度，这些麻烦躲不过，我也愿意花心思做。好不容易有一次重新定接口的机会，为什么还要把 8086 那套启动过程再做一遍？

我希望 Intel、AMD 能在更简洁的接口上竞争缓存、预测和执行资源，也希望 Arm 与 RISC-V 为新设计者保留进入空间。可谁先删掉一项兼容功能，谁就得先解决旧程序在新机器上怎么跑的问题。

## 我会不会换掉手里的 x86 机器

要是为了摆脱架构锁定，**全世界统一改用 Arm**，恐怕也谈不上多自由。Arm 的架构与核心 IP 有商业授权模式，RISC-V 的基础 ISA 与标准扩展则是开放、免版税的规范。要做出一颗好用的芯片，EDA、验证 IP 和量产的钱还得花。[S13](#x86-ref-S13) [S17](#x86-ref-S17)

我愿意看到更多 RISC-V 方案进场，但不会把一张开放 ISA 规范误当成已经完工的桌面平台。2026 年一项面向实际硬件与软件栈的研究里，受测的 RISC-V ASIC 中表现最好的一款，在嵌入式负载上每周期效率已经有竞争力，和高端处理器比，性能还有明显差距。[S21](#x86-ref-S21)

真要换机器，我倒希望新项目一开始就能在几种架构上编译、跑测试。针对特定指令集写的汇编、SIMD intrinsic，可以在移植时另写一版。碰上闭源插件、企业虚拟机镜像和专用设备驱动，就得另找办法了。

### 实验室里那台只有 x64 驱动的仪器

假设实验室里有台仪器，厂商只给了 x64 驱动。我想把接它的电脑换成 Windows on Arm。微软的 Prism 能翻译运行不少 x86/x64 用户态程序，可碰到内核驱动就得有原生 Arm64 版。游戏反作弊、专业设备驱动都可能卡在这一步。[S14](#x86-ref-S14)

下面列了六件事。前四件假设都有原生软件可用。最后两件，一件要跑 x64 工具，一件要连这台仪器。

{% raw %}
<figure class="v-figure">
  <div class="table-container" role="region" aria-label="六项假设任务的 Windows on Arm 迁移条件" tabindex="0">
    <table class="v-booktabs v-text">
      <caption>迁移到 Windows on Arm 时，六项任务分别依赖什么？</caption>
      <thead>
        <tr><th scope="col">场景</th><th scope="col">手头的任务</th><th scope="col">迁移条件</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">日常</th><td>用原生 Arm64 浏览器看网页</td><td>原生应用</td></tr>
        <tr><th scope="row">日常</th><td>用原生文档软件编辑文档</td><td>原生应用</td></tr>
        <tr><th scope="row">日常</th><td>用原生播放器看视频</td><td>原生应用</td></tr>
      </tbody>
      <tbody>
        <tr><th scope="row">工程</th><td>用原生工具链编译可移植源码</td><td>原生工具链</td></tr>
        <tr><th scope="row">工程</th><td>运行仅发 x64 版的用户态工具</td><td>可尝试翻译，须验证</td></tr>
        <tr><th scope="row">工程</th><td>连接仅有 x64 内核驱动的仪器</td><td>缺原生驱动，受阻</td></tr>
      </tbody>
    </table>
  </div>
  <figcaption class="v-caption">表 1 · 最后两项都只有 x64 版本，一个在用户态，一个在内核态。<a href="#x86-ref-S14">[S14]</a></figcaption>
</figure>
{% endraw %}

用户态工具还能装上去试试。如果测量必须用这台仪器，哪怕其他工作全能迁走，少这一个驱动也交不了实验报告。

---

## 资料来源与图表口径

1. <span id="x86-ref-S01"></span> **[S01]** [Intel：The Intel 8086 and the IBM PC](https://www.intel.com/content/www/us/en/history/virtual-vault/articles/the-8086-and-the-ibm-pc.html)，1978 年 8086 历史及软件生态起点。
2. <span id="x86-ref-S02"></span> **[S02]** [Intel XED 文档](https://github.com/intelxed/xed/blob/main/docsrc/xed-doc-top.txt)，x86 指令长度与字段格式。[Intel 指令手册卷 2A](https://pdos.csail.mit.edu/6.828/2016/readings/ia32/IA32-2A.pdf)，第 2 章 ModR/M 和 SIB 寻址表、第 3 章 ADD 的 <code>REX.W + 83 /0 ib</code> 条目。
3. <span id="x86-ref-S03"></span> **[S03]** [Arm：The A64 ISA and Compilers](https://developer.arm.com/community/arm-community-blogs/b/architectures-and-processors-blog/posts/the-a64-isa-and-compilers)，A64 的 32-bit 定长编码。
4. <span id="x86-ref-S04"></span> **[S04]** [RISC-V Unprivileged ISA：C Extension](https://docs.riscv.org/reference/isa/v20260120/unpriv/c-st-ext.html)，RVC 的 16-bit 压缩指令。
5. <span id="x86-ref-S05"></span> **[S05]** [Intel：Envisioning a Simplified Intel Architecture](https://www.intel.com/content/www/us/en/developer/articles/technical/envisioning-future-simplified-architecture.html)，x86S 提案及官方停止推进声明。
6. <span id="x86-ref-S06"></span> **[S06]** [Intel / AMD：x86 Ecosystem Advisory Group](https://newsroom.intel.com/corporate/october-2024-intel-news)，2024 年 10 月公告。
7. <span id="x86-ref-S07"></span> **[S07]** [Intel 2025 Form 10-K](https://www.intc.com/filings-reports/annual-reports/content/0000050863-26-000011/intc-20251227.htm)，2025 总研发 13.8B 美元。
8. <span id="x86-ref-S08"></span> **[S08]** [AMD 2025 Form 10-K](https://ir.amd.com/financial-information/sec-filings/content/0000002488-26-000018/amd-20251227.htm)，2025 总研发 8.091B 美元。
9. <span id="x86-ref-S09"></span> **[S09]** [Hirki et al., CoolDC/USENIX 2016](https://www.usenix.org/conference/cooldc16/workshop-program/presentation/hirki)，解码器封装功耗占比估计 3%–10%，仅在特定微基准条件下。
10. <span id="x86-ref-S10"></span> **[S10]** [Blem et al., *ISA Wars*, ACM TOCS (2015)](https://doi.org/10.1145/2699682)，RISC/CISC 与能效不能简单划等号。
11. <span id="x86-ref-S11"></span> **[S11]** [Apple Developer，2026-09-01：Upcoming changes to Rosetta support](https://developer.apple.com/news/?id=w5ngl9k2)，Rosetta 通用支持的结束安排。
12. <span id="x86-ref-S12"></span> **[S12]** [Apple：About the Rosetta translation environment](https://developer.apple.com/documentation/apple-silicon/about-the-rosetta-translation-environment)，翻译层能力与限制。
13. <span id="x86-ref-S13"></span> **[S13]** [RISC-V International：About RISC-V](https://riscv.org/about/)，开放 ISA 与商业实现的区别。
14. <span id="x86-ref-S14"></span> **[S14]** [Microsoft Learn：How emulation works on Arm](https://learn.microsoft.com/en-us/windows/arm/apps-on-arm-x86-emulation)，Prism 与用户态/内核态的兼容边界。
15. <span id="x86-ref-S15"></span> **[S15]** [AMD 2003–2004 Annual Report](https://ir.amd.com/financial-information/sec-filings/content/0001193125-04-037179/d10k.htm)，2003 年 AMD64 / Opteron 的历史。
16. <span id="x86-ref-S16"></span> **[S16]** [Intel Microprocessor Quick Reference](https://www.intel.com/pressroom/kits/quickrefyr.htm)，8086 / 386 发布年份。

17. <span id="x86-ref-S17"></span> **[S17]** [Arm：Architecture](https://www.arm.com/architecture)，Arm ISA 授权模式。
18. <span id="x86-ref-S18"></span> **[S18]** [RISC-V Ratified ISA：Introduction](https://docs.riscv.org/reference/isa/v20240411/unpriv/intro.html)，RISC-V 基本指令长度与扩展方式。
19. <span id="x86-ref-S19"></span> **[S19]** [RISC-V Profiles：Introduction](https://docs.riscv.org/reference/rva20-rvi20-rva22/intro.html)，扩展碎片化与 profile 的动机。

20. <span id="x86-ref-S20"></span> **[S20]** [Apple Newsroom：Mac transition to Apple silicon, 2020-06-22](https://www.apple.com/newsroom/2020/06/apple-announces-mac-transition-to-apple-silicon/)，正式迁移与 Universal 2/Rosetta 2 方案。
21. <span id="x86-ref-S21"></span> **[S21]** [IEEE ETS 2026：A real opportunity or still a promise?](https://ieeexplore.ieee.org/abstract/document/11591831)，RISC-V 现实软硬件成熟度研究。

*图 1–7 为原创示意图。另附 [2026 年 11 月 3 日的配图资料包](/2026/11/04/why-x86-is-a-mess/figure-sources.zip)，其中保留当时的图号、初稿和复算脚本。*
