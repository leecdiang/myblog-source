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

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="一条x86-64内存加法的四个编码字节">
<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="一条x86-64内存加法的四个编码字节" viewBox="0 0 800 445">
<text x="26" y="37" font-size="22" class="v-ink" text-anchor="start" font-weight="650">一条 64 位内存加法，里面藏着什么？</text><text x="26" y="63" font-size="12" class="v-sub" text-anchor="start">在 64 位模式下，把 RDI 指向的 64 位整数加一。</text><rect x="24" y="96" width="171" height="124" rx="10" fill="var(--surface-card)" stroke="var(--chart-teal)" stroke-width="1.6"/><text x="109.5" y="136" font-size="30" class="v-ink" text-anchor="middle" font-weight="650">48</text><text x="109.5" y="168" font-size="15" class="v-sub" text-anchor="middle">REX.W</text><text x="109.5" y="198" font-size="12" class="v-sub" text-anchor="middle">操作数 64 bit</text><rect x="220" y="96" width="171" height="124" rx="10" fill="var(--surface-card)" stroke="var(--chart-blue)" stroke-width="1.6"/><text x="305.5" y="136" font-size="30" class="v-ink" text-anchor="middle" font-weight="650">83</text><text x="305.5" y="168" font-size="15" class="v-sub" text-anchor="middle">Opcode</text><text x="305.5" y="198" font-size="12" class="v-sub" text-anchor="middle">组操作码</text><rect x="416" y="96" width="171" height="124" rx="10" fill="var(--surface-card)" stroke="var(--chart-amber)" stroke-width="1.6"/><text x="501.5" y="136" font-size="30" class="v-ink" text-anchor="middle" font-weight="650">07</text><text x="501.5" y="168" font-size="15" class="v-sub" text-anchor="middle">ModR/M</text><text x="501.5" y="198" font-size="12" class="v-sub" text-anchor="middle">[rdi] 与 ADD</text><rect x="612" y="96" width="171" height="124" rx="10" fill="var(--surface-card)" stroke="var(--chart-red)" stroke-width="1.6"/><text x="697.5" y="136" font-size="30" class="v-ink" text-anchor="middle" font-weight="650">01</text><text x="697.5" y="168" font-size="15" class="v-sub" text-anchor="middle">imm8</text><text x="697.5" y="198" font-size="12" class="v-sub" text-anchor="middle">立即数 +1</text><text x="25" y="259" font-size="20" class="v-ink" text-anchor="start" font-weight="600">ADD QWORD PTR [RDI], 1</text><text x="25" y="291" font-size="14" class="v-sub" text-anchor="start">机器码：48 83 07 01 · 合计 4 Byte</text><path d="M25 320 H772" stroke="var(--divider)" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="25" y="359" font-size="15" class="v-ink" text-anchor="start">真实的 x86 编码还可能涉及：</text><text x="25" y="386" font-size="13" class="v-sub" text-anchor="start">Legacy prefix / REX2 / VEX / EVEX · ModR/M · SIB · displacement · immediate</text><text x="25" y="418" font-size="13" class="v-sub" text-anchor="start">字段是否存在、占几字节，取决于具体指令、寻址方式和模式。</text>
</svg>
</div>
<p class="v-caption">图 1 · 立即数紧挨着 ModR/M，因为这里既没有 SIB 字节，也没有位移。<a href="#x86-ref-S02">[S02]</a></p>
</div>
{% endraw %}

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

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="x86-64、A64 和 RV64GC 的指令编码长度范围">
<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="x86-64、A64 和 RV64GC 的指令编码长度范围" viewBox="0 0 800 450">
<text x="25" y="38" font-size="23" class="v-ink" text-anchor="start" font-weight="650">指令边界有多难找？</text><text x="26" y="65" font-size="13" class="v-sub" text-anchor="start">上排画出编码长度范围，下面两排标出实际采用的长度。</text><path d="M176.0 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="176.0" y="365" font-size="12" class="v-muted" text-anchor="middle">0</text><path d="M248.2 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="248.2" y="365" font-size="12" class="v-muted" text-anchor="middle">2</text><path d="M320.5 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="320.5" y="365" font-size="12" class="v-muted" text-anchor="middle">4</text><path d="M392.8 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="392.8" y="365" font-size="12" class="v-muted" text-anchor="middle">6</text><path d="M465.0 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="465.0" y="365" font-size="12" class="v-muted" text-anchor="middle">8</text><path d="M537.2 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="537.2" y="365" font-size="12" class="v-muted" text-anchor="middle">10</text><path d="M609.5 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="609.5" y="365" font-size="12" class="v-muted" text-anchor="middle">12</text><path d="M681.8 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="681.8" y="365" font-size="12" class="v-muted" text-anchor="middle">14</text><path d="M754.0 107 V338" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/><text x="754.0" y="365" font-size="12" class="v-muted" text-anchor="middle">16</text><text x="466" y="395" font-size="14" class="v-sub" text-anchor="middle">单条机器指令的编码长度（Byte）</text><text x="24" y="151" font-size="16" class="v-ink" text-anchor="start">x86-64</text><text x="24" y="238" font-size="16" class="v-ink" text-anchor="start">AArch64 / A64</text><text x="24" y="324" font-size="16" class="v-ink" text-anchor="start">RISC-V · RV64GC</text><path d="M212.1 144 H717.9" stroke="var(--chart-red)" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="212.125" cy="144" r="6" fill="var(--chart-red)"/><circle cx="717.875" cy="144" r="6" fill="var(--chart-red)"/><text x="209.125" y="119" font-size="13" class="v-sub" text-anchor="middle">1 B</text><text x="717.875" y="119" font-size="13" class="v-sub" text-anchor="middle">15 B</text><path d="M312.5 229 H328.5" stroke="var(--chart-blue)" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="320.5" cy="229" r="7" fill="var(--chart-blue)"/><text x="320.5" y="206" font-size="13" class="v-sub" text-anchor="middle">固定 4 B</text><circle cx="248.25" cy="316" r="7" fill="var(--chart-teal)"/><circle cx="320.5" cy="316" r="7" fill="var(--chart-teal)"/><path d="M248.2 316 H320.5" stroke="var(--chart-teal)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 6"/><text x="248.25" y="293" font-size="13" class="v-sub" text-anchor="middle">2 B</text><text x="320.5" y="293" font-size="13" class="v-sub" text-anchor="middle">4 B</text><text x="26" y="424" font-size="12" class="v-sub" text-anchor="start">RV64GC 以 16/32 bit 常见指令为主；RISC-V 通用编码机制还预留更长格式。</text>
</svg>
</div>
<p class="v-caption">图 2 · 在只支持 16 位与 32 位指令的 RISC-V 实现上，最低两位为 <code>11</code> 的指令长 4 字节，其余长 2 字节。<a href="#x86-ref-S02">[S02]</a> <a href="#x86-ref-S03">[S03]</a> <a href="#x86-ref-S18">[S18]</a></p>
</div>
{% endraw %}

## 这段逻辑能不能删

从 1978 年的 8086，到 286、386，再到 AMD64，16 位实模式、分段、保护模式、32 位兼容和 64 位长模式，一层层叠起来。这里还没算 x87 浮点栈、SIMD 扩展和各种前缀。[S01](#x86-ref-S01)

今天开个浏览器，当然用不着 16 位实模式。可往前倒到机器刚复位那一刻，Intel 64 处理器还得先从 8086 式的状态出发，再由启动代码切换模式。[S05](#x86-ref-S05)

{% raw %}
<div class="v-figure v-chart-scroll"><p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p><div class="v-chart-viewport" tabindex="0" role="region" aria-label="现有 Intel 64 和 x86S 提案的启动路径"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="现有 Intel 64 和 x86S 提案的启动路径" viewBox="0 0 800 350"><text x="24" y="36" font-size="25" class="v-ink">开机之后，谁还需要旧模式？</text><text x="24" y="68" font-size="15" class="v-sub">同一个目标：让现代 64 位系统开始运行。只画复位与模式切换。</text><text x="24" y="102" font-size="17" class="v-ink">现有 Intel 64</text><rect x="24" y="119" width="190" height="58" rx="8" fill="var(--surface-card)" stroke="var(--chart-amber)"/><text x="36" y="154.0" font-size="17" class="v-ink">8086 式复位状态</text><text x="225" y="154" font-size="24" class="v-sub">→</text><rect x="256" y="119" width="260" height="58" rx="8" fill="var(--surface-card)" stroke="var(--chart-amber)"/><text x="268" y="154.0" font-size="17" class="v-ink">启动代码切换模式</text><text x="527" y="154" font-size="24" class="v-sub">→</text><rect x="558" y="119" width="164" height="58" rx="8" fill="var(--surface-card)" stroke="var(--chart-amber)"/><text x="570" y="154.0" font-size="17" class="v-ink">64 位运行</text><text x="24" y="215" font-size="17" class="v-ink">x86S 提案</text><rect x="24" y="232" width="465" height="58" rx="8" fill="var(--surface-card)" stroke="var(--chart-teal)"/><text x="36" y="267.0" font-size="17" class="v-ink">直接进入 64 位复位状态</text><text x="500" y="267" font-size="24" class="v-sub">→</text><rect x="531" y="232" width="164" height="58" rx="8" fill="var(--surface-card)" stroke="var(--chart-teal)"/><text x="543" y="267.0" font-size="17" class="v-ink">64 位运行</text><text x="24" y="326" font-size="16" class="v-sub">提案仍保留 64 位系统运行 32 位应用的能力。Intel 后来停止推进 x86S。</text></svg></div><p class="v-caption">图 3 · Intel 在 2023 年提出，干脆让处理器一复位就进入 64 位模式。<a href="#x86-ref-S05">[S05]</a></p></div>
{% endraw %}

Intel 的 x86S 草案打算省掉启动时的几次模式切换，去掉 16 位寻址，保留 64 位系统下运行 32 位应用的兼容子模式。唤起其他核心的启动中断（SIPI）得有个 64 位的替代方案。[S05](#x86-ref-S05)

更别扭的是，已经进了 64 位模式，还得退出来。看 [Linux 6.13 的启动代码](https://github.com/torvalds/linux/blob/v6.13/arch/x86/boot/compressed/head_64.S#L510-L574)。如果要从四级分页切到五级，内核先跳到 32 位兼容模式，关分页，换页表，翻转 `CR4.LA57` 这一位，再开分页，跳回 64 位代码。x86S 原本打算让系统开着分页就能切换。Intel 收到产业伙伴的反馈后，决定不再推进这份提案。[S05](#x86-ref-S05)

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="x86从8086到Intel停止推进x86S的时间线">
<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="x86从8086到Intel停止推进x86S的时间线" viewBox="0 0 800 437">
<text x="24" y="39" font-size="21" class="v-ink" text-anchor="start" font-weight="650">半个世纪里，x86 是怎样长成现在这样的</text><text x="24" y="66" font-size="12" class="v-sub" text-anchor="start">从 16 位到 64 位，老程序要跟着往前走。</text><path d="M70 241 H748" stroke="var(--chart-blue)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="70" cy="241" r="7" fill="var(--chart-teal)"/><path d="M70 236 V181" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="70" y="120" font-size="16" class="v-ink" text-anchor="middle" font-weight="600">1978</text><text x="70" y="144" font-size="14" class="v-sub" text-anchor="middle">8086</text><text x="70" y="164" font-size="12" class="v-sub" text-anchor="middle">16 位起点</text><circle cx="235" cy="241" r="7" fill="var(--chart-teal)"/><path d="M235 248 V288" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="235" y="314" font-size="16" class="v-ink" text-anchor="middle" font-weight="600">1985</text><text x="235" y="337" font-size="14" class="v-sub" text-anchor="middle">80386</text><text x="235" y="358" font-size="12" class="v-sub" text-anchor="middle">32 位扩展</text><circle cx="407" cy="241" r="7" fill="var(--chart-teal)"/><path d="M407 236 V181" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="407" y="120" font-size="16" class="v-ink" text-anchor="middle" font-weight="600">2003</text><text x="407" y="144" font-size="14" class="v-sub" text-anchor="middle">AMD64</text><text x="407" y="164" font-size="12" class="v-sub" text-anchor="middle">x86-64 扩展</text><circle cx="580" cy="241" r="7" fill="var(--chart-teal)"/><path d="M580 248 V288" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="580" y="314" font-size="16" class="v-ink" text-anchor="middle" font-weight="600">2023</text><text x="580" y="337" font-size="14" class="v-sub" text-anchor="middle">x86S</text><text x="580" y="358" font-size="12" class="v-sub" text-anchor="middle">Intel 提案</text><circle cx="748" cy="241" r="7" fill="var(--chart-red)"/><path d="M748 236 V181" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="748" y="120" font-size="16" class="v-ink" text-anchor="middle" font-weight="600">2024</text><text x="748" y="144" font-size="14" class="v-sub" text-anchor="middle">x86S</text><text x="748" y="164" font-size="12" class="v-sub" text-anchor="middle">不再推进</text><text x="24" y="399" font-size="13" class="v-sub" text-anchor="start">时间轴上的距离不代表实际年数。</text>
</svg>
</div>
<p class="v-caption">图 4 · 从 8086 到 x86S。386 扩到 32 位，AMD64 又把通用寄存器扩到 64 位。<a href="#x86-ref-S16">[S16]</a> <a href="#x86-ref-S15">[S15]</a> <a href="#x86-ref-S05">[S05]</a></p>
</div>
{% endraw %}

2024 年，Intel、AMD 与产业伙伴成立了 x86 生态咨询组。[S06](#x86-ref-S06) 拿启动流程来说，做 CPU 的人能省下一些逻辑，写固件、操作系统和虚拟机的人却得跟着改。

写 RTL 时，我可以在给定的输入和约束下，设法证明一个分支永远走不到，删掉那段死逻辑。换成 x86，谁来证明全世界的固件、虚拟机和旧软件都用不到它？

## 兼容这笔账怎么算

有些活每一代都要干。一条变长指令跨过了取指边界怎么办？切换模式时碰到异常，该保存哪些状态？再加上虚拟化，每种组合都得有人查规格、写用例、跑回归。特性枚举、微码更新、ABI 兼容还得和系统软件一块儿验证。

Intel 和 AMD 的 2025 财年年报里，研发费用分别是 138 亿和 80.91 亿美元，CPU、GPU、软件等项目都在里面。单独花在维护 x86 兼容性上的钱，财报里查不到。[S07](#x86-ref-S07) [S08](#x86-ref-S08)

### 译码器吃多少电

Hirki 等人在 2016 年的 USENIX CoolDC 论文里用了个挺巧的办法。他们关掉 Core i7-4770 的睿频和超线程，把同一个循环展开不同次数。循环小的时候，微操作缓存供得上，译码器可以歇着。一直展开到缓存放不下，译码器又得干活。

算上各个变体，他们一共用了 49 个微基准，每个都跑两种展开倍数。用 RAPL 读封装能耗，配合性能计数器做线性回归。在超出微操作缓存容量的那组实验里，估出来的译码器功耗占**封装功耗的 3%–10%**。[S09](#x86-ref-S09)

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="Core i7-4770 在特定微基准中的译码器功耗占比估计">
<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Core i7-4770 在特定微基准中的译码器功耗占比估计" viewBox="0 0 800 438">
<text x="24" y="39" font-size="21" class="v-ink" text-anchor="start" font-weight="650">Core i7-4770 上的译码器功耗估计</text><text x="24" y="66" font-size="12" class="v-sub" text-anchor="start">USENIX CoolDC 2016：针对解码路径的微基准与 RAPL 回归估计。</text><text x="24" y="122" font-size="14" class="v-sub" text-anchor="start">0%</text><text x="704" y="122" font-size="14" class="v-sub" text-anchor="start">100%</text><path d="M44.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="44.0" y="278" font-size="11" class="v-muted" text-anchor="middle">0</text><path d="M115.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="115.0" y="278" font-size="11" class="v-muted" text-anchor="middle">10</text><path d="M186.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="186.0" y="278" font-size="11" class="v-muted" text-anchor="middle">20</text><path d="M328.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="328.0" y="278" font-size="11" class="v-muted" text-anchor="middle">40</text><path d="M470.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="470.0" y="278" font-size="11" class="v-muted" text-anchor="middle">60</text><path d="M612.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="612.0" y="278" font-size="11" class="v-muted" text-anchor="middle">80</text><path d="M754.0 151 V256" stroke="var(--divider)" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 5"/><text x="754.0" y="278" font-size="11" class="v-muted" text-anchor="middle">100</text><rect x="44" y="180" width="710" height="44" rx="7" fill="var(--divider)" opacity="0.6"/><rect x="65.30" y="174" width="49.70" height="56" rx="4" fill="var(--chart-red)"/><text x="64.3" y="162" font-size="14" class="v-ink" text-anchor="middle">3%</text><text x="115.0" y="162" font-size="14" class="v-ink" text-anchor="middle">10%</text><rect x="24" y="322" width="752" height="84" rx="8" fill="var(--surface-card)" stroke="var(--chart-amber)" stroke-width="1.6"/><text x="41" y="349" font-size="13" class="v-sub" text-anchor="start">循环展开到微操作缓存放不下，译码器开始工作。</text><text x="41" y="379" font-size="13" class="v-sub" text-anchor="start">红色区间标出回归模型估算的译码器功耗占整个处理器封装功耗的比例。</text>
</svg>
</div>
<p class="v-caption">图 5 · 以论文里的第一个微基准为例，循环展开 64 次时封装能耗最低，展开 128 次时超出了微操作缓存的容量。<a href="#x86-ref-S09">[S09]</a></p>
</div>
{% endraw %}

这组实验改的是循环展开次数，硬件没变。我更想看精简前后的两版设计。拿掉几个旧模式，前端哪块逻辑能删？同样一拍译四条指令，时序能不能宽松一点？回归能少跑多少项？

## 看看 Mac 换芯时一起换掉了什么

2020 年 Apple 宣布 Mac 要从 Intel 迁到 Apple Silicon，跟着来的有编译工具、Universal 2 二进制和 Rosetta 2 翻译层。[S20](#x86-ref-S20) 按 Apple 在 2026 年 9 月公布的安排，macOS 27 是普遍支持 Rosetta 的最后一个大版本，此后只为某些依赖 Intel 框架的老游戏保留支持。[S11](#x86-ref-S11) [S12](#x86-ref-S12)

Apple Silicon 的性能和能效确实出色。可 Mac 换芯时，制程、频率、电压、缓存、内存和互连都跟着变了。拿两台 Mac 跑个分，怎么把 A64 定长编码的那一份单拎出来？

《ISA Wars》比较 ARM、MIPS 和 x86 时也遇到了这个麻烦。各家核心的设计目标和实现差异很大，光按 RISC 和 CISC 分组，预测不了性能和能效。[S10](#x86-ref-S10)

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="x86-64、A64 和基础 RV64I 的译码与乱序执行示意">
<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="x86-64、A64 和基础 RV64I 的译码与乱序执行示意" viewBox="0 0 800 440">
<text x="24" y="38" font-size="22" class="v-ink" text-anchor="start" font-weight="650">取指时，下一条指令从哪里开始？</text><text x="24" y="64" font-size="12" class="v-sub" text-anchor="start">功能示意，不对应任何特定芯片的门级结构、流水级数或解码宽度。</text><text x="24" y="109" font-size="17" class="v-ink" text-anchor="start" font-weight="600">x86-64</text><rect x="24" y="119" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-red)" stroke-width="1.6"/><text x="109" y="160" font-size="13" class="v-ink" text-anchor="middle">取指 / 边界识别</text><path d="M196 154 L209 154" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M204 148 L211 154 L204 160" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="219" y="119" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-red)" stroke-width="1.6"/><text x="304" y="160" font-size="13" class="v-ink" text-anchor="middle">前缀与模式解释</text><path d="M391 154 L404 154" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M399 148 L406 154 L399 160" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="414" y="119" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-red)" stroke-width="1.6"/><text x="499" y="160" font-size="13" class="v-ink" text-anchor="middle">解码 / 生成 µops</text><path d="M586 154 L599 154" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M594 148 L601 154 L594 160" stroke="var(--chart-red)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="609" y="119" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-red)" stroke-width="1.6"/><text x="694" y="160" font-size="13" class="v-ink" text-anchor="middle">重命名与乱序执行</text><text x="24" y="230" font-size="17" class="v-ink" text-anchor="start" font-weight="600">A64 / RV64I</text><rect x="24" y="240" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-teal)" stroke-width="1.6"/><text x="109" y="281" font-size="13" class="v-ink" text-anchor="middle">取指 / 已知边界</text><path d="M196 275 L209 275" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M204 269 L211 275 L204 281" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="219" y="240" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-teal)" stroke-width="1.6"/><text x="304" y="281" font-size="13" class="v-ink" text-anchor="middle">字段解码</text><path d="M391 275 L404 275" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M399 269 L406 275 L399 281" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="414" y="240" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-teal)" stroke-width="1.6"/><text x="499" y="281" font-size="13" class="v-ink" text-anchor="middle">内部操作生成</text><path d="M586 275 L599 275" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M594 269 L601 275 L594 281" stroke="var(--chart-teal)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="609" y="240" width="170" height="70" rx="10" fill="var(--surface-card)" stroke="var(--chart-teal)" stroke-width="1.6"/><text x="694" y="281" font-size="13" class="v-ink" text-anchor="middle">重命名与乱序执行</text><rect x="24" y="346" width="752" height="65" rx="8" fill="var(--surface-card)" stroke="var(--chart-amber)" stroke-width="1.6"/><text x="400" y="372" font-size="14" class="v-ink" text-anchor="middle">共同的难题：预测分支、调度、缓存、向量单元、内存一致性</text><text x="400" y="398" font-size="12" class="v-sub" text-anchor="middle">下排只画基础 RV64I，加上压缩扩展后还要区分 16 和 32 位指令。</text>
</svg>
</div>
<p class="v-caption">图 6 · 假设两边都做宽发射、乱序执行。定长编码省下了判断长度的工作，指令之间的数据依赖还得照查。<a href="#x86-ref-S10">[S10]</a></p>
</div>
{% endraw %}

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
<div class="v-figure v-chart-scroll"><p class="v-scroll-hint">左右滑动查看完整图表；键盘聚焦后可用方向键。</p><div class="v-chart-viewport" tabindex="0" role="region" aria-label="六项假设任务的迁移依赖"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="六项假设任务的迁移依赖" viewBox="0 0 800 400"><text x="24" y="35" font-size="25" class="v-ink">换到 Windows on Arm：逐项查依赖</text><text x="24" y="66" font-size="15" class="v-sub">假设浏览器、办公软件、播放器和编译器已有 Arm64 版。</text><text x="24" y="109" font-size="17" class="v-sub">场景</text><text x="150" y="109" font-size="17" class="v-sub">手头的任务</text><text x="500" y="109" font-size="17" class="v-sub">迁移条件</text><path d="M24 122 L777 122" stroke="var(--divider)" stroke-width="2"/><text x="24" y="147" font-size="17" class="v-ink">日常</text><text x="150" y="147" font-size="17" class="v-ink">用原生 Arm64 浏览器看网页</text><path d="M486 132 L486 149" stroke="var(--chart-teal)" stroke-width="2"/><text x="500" y="147" font-size="17" class="v-ink">原生应用</text><path d="M24 166 L777 166" stroke="var(--divider)" stroke-width="2"/><text x="24" y="191" font-size="17" class="v-ink">日常</text><text x="150" y="191" font-size="17" class="v-ink">用原生文档软件编辑文档</text><path d="M486 176 L486 193" stroke="var(--chart-teal)" stroke-width="2"/><text x="500" y="191" font-size="17" class="v-ink">原生应用</text><path d="M24 210 L777 210" stroke="var(--divider)" stroke-width="2"/><text x="24" y="235" font-size="17" class="v-ink">日常</text><text x="150" y="235" font-size="17" class="v-ink">用原生播放器看视频</text><path d="M486 220 L486 237" stroke="var(--chart-teal)" stroke-width="2"/><text x="500" y="235" font-size="17" class="v-ink">原生应用</text><path d="M24 254 L777 254" stroke="var(--divider)" stroke-width="2"/><text x="24" y="279" font-size="17" class="v-ink">工程</text><text x="150" y="279" font-size="17" class="v-ink">用原生工具链编译可移植源码</text><path d="M486 264 L486 281" stroke="var(--chart-teal)" stroke-width="2"/><text x="500" y="279" font-size="17" class="v-ink">原生工具链</text><path d="M24 298 L777 298" stroke="var(--divider)" stroke-width="2"/><text x="24" y="323" font-size="17" class="v-ink">工程</text><text x="150" y="323" font-size="17" class="v-ink">运行仅发 x64 版的用户态工具</text><path d="M486 308 L486 325" stroke="var(--chart-amber)" stroke-width="2"/><text x="500" y="323" font-size="17" class="v-ink">可尝试翻译，须验证</text><path d="M24 342 L777 342" stroke="var(--divider)" stroke-width="2"/><text x="24" y="367" font-size="17" class="v-ink">工程</text><text x="150" y="367" font-size="17" class="v-ink">连接仅有 x64 内核驱动的仪器</text><path d="M486 352 L486 369" stroke="var(--chart-red)" stroke-width="2"/><text x="500" y="367" font-size="17" class="v-ink">缺原生驱动，受阻</text></svg></div><p class="v-caption">图 7 · 最后两项都只有 x64 版本，一个在用户态，一个在内核态。<a href="#x86-ref-S14">[S14]</a></p></div>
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
