---
title: 我的 FPGA 开发工作流
date: 2026-12-27 12:35:00
updated: 2026-12-27 13:24:00
lang: zh-CN
published: true
categories: Silicon & Circuits
tags:
  - FPGA
  - Agent
  - EDA
  - RTL
  - 工作流
etoc: true
toc:
  max_depth: 2
description: "做 FPGA 网卡时，我常开着三个 Agent 会话。测试端最早能帮上忙的时候，连 RTL 接口都还没定下来。"
mathjax: false
---

{% note primary %}
十月写过[各家厂商的芯片设计工具](/2026/10/18/rtl-to-gdsii-digital-ic-mcp-20261018/)。最近整理自己做 FPGA 网卡用的 Skill，数了数，有九个。光是跑仿真，我就把定向验证和全量回归分开写了。
{% endnote %}

<!-- more -->

## 平时开着的三个会话

我的 FPGA（现场可编程门阵列）工程放在 EDA（电子设计自动化）服务器上，网卡插在另一台机器里。我在两边各开一个 Agent 会话。写 RTL（寄存器传输级）代码、搭仿真环境、跑编译，都在工程那边做。另一个会话连着测试机，可以直接读板卡状态、跑测试。

第三个会话是我用来讨论设计的，图里叫它主 Agent。

加一项新功能，我一般先在这里和它商量软硬件怎么分工，哪些模块能接着用，接口要不要改。同样的功能往往有好几种做法，选哪一种，还得看这块 FPGA 剩多少资源，时序有多紧。我定下方案和验收条件，再和主 Agent 一起把工作分给两边。

假如这次改了接口，我会特意叮嘱一句，“复位后的第一笔数据得单独测一下。”这句话发给 EDA 端就行。至于板上能不能看出这笔数据对不对，我得先问问测试端。

{% raw %}
<div class="v-figure"><a href="/images/fpga-multi-agent-workflow/workflow.zh-CN.png" target="_blank" rel="noopener"><img src="/images/fpga-multi-agent-workflow/workflow.zh-CN.png" alt="工程师确定需求和验收条件，主 Agent 协调设计和测试两端。RTL 实现经仿真、回归、编译和时序检查后交付上板，工程师分项验收并归档。" loading="lazy"></a><p class="v-caption">图 1｜<a href="https://leecdiang.com/fpga-multi-agent-workflow/#workflow-zh">FPGA 研发的三方协作流程</a>。点击图片查看原图。</p></div>
<details><summary>三个 Agent 的分工表</summary>
<div class="v-figure"><a href="/images/fpga-multi-agent-workflow/roles.zh-CN.png" target="_blank" rel="noopener"><img src="/images/fpga-multi-agent-workflow/roles.zh-CN.png" alt="主 Agent 组织实验，EDA 端负责设计、验证和编译，测试端负责板上功能、性能和稳定性测试。每项工作都附有相应的记录要求。" loading="lazy"></a><p class="v-caption">图 2｜<a href="https://leecdiang.com/fpga-multi-agent-workflow/#roles-zh">三个 Agent 的分工</a>。中间是给各个会话的问题，右边是要带回来的记录。</p></div>
</details>
{% endraw %}

## 从设计到上板

图里快到最后才轮到上板。其实我觉得，定接口的时候就可以让测试端先写一版板测方案了。

仿真里能逐拍看到的内部状态，到了板上，软件未必读得到。顺着测试程序的读写顺序走一遍，哪些状态要引出来，哪里得留个计数器，往往就清楚了。等拿到镜像再想起这些，哪怕只补一个寄存器，也可能得重新编译一版。

EDA 这边，接口定好就可以分头写 RTL 和 testbench（测试平台）了。我更愿意让写 testbench 的 Agent 直接照着接口约定，独立写一份参考模型。要是看着 RTL 把里面的判断条件再抄一遍，连错都可能错得一模一样。

定向仿真和全量回归通过后，EDA 端再跑完整编译。等资源利用率和时序报告出来，我会翻回去看看，当初选方案时估得准不准。确认好板卡、镜像和回退办法，我再授权测试端上板，按最初的要求逐项验收功能、性能和稳定性。

## 哪些事值得单独写个 Skill

专门测哪一笔数据，在会话里说就行。至于去哪里找仿真环境，怎么确认检查器真的检查过数据，跑完要留下哪些记录，换个模块还得再交代一遍。我把这些写成一份给 Agent 看的操作说明，配上常用的脚本和参考资料，就是一个 Skill。

`munic400-coordinator` 是我给主 Agent 配的那个 Skill。我们定好验收条件，它给两边各写一份任务单，交代哪些事可以并行，做到哪一步得等另一边的结果。等两边都回了消息，还得核对板上测的镜像是不是用这次审过的代码编出来的。

**EDA 端拆成了七个**，按平时做开发的大致顺序列在下面。

{% raw %}
<style>
.post-body:has(#fpga-skills) code { white-space: nowrap; }
@media (max-width: 540px) {
  #fpga-skills thead { display: none; }
  #fpga-skills tr, #fpga-skills td { display: block; }
  #fpga-skills td { border: 0; padding: 0 0 .8em; }
  #fpga-skills td:first-child { border-top: 1px solid var(--line); padding: .8em 0 .25em; }
}
</style>
<div id="fpga-skills">
{% endraw %}

| Skill | 具体做些什么 |
| --- | --- |
| `eda-task-split` | 拆分 RTL 和验证任务。碰到共用的接口定义，先约好谁改、谁等它合入。 |
| `eda-review` | 合起来审一遍代码，核对位宽、时钟和复位，再看工程实际用了哪些源文件和约束。 |
| `eda-verify` | 针对一个边界条件做定向验证。按接口约定写出预期结果，设计激励，跑完核对波形和检查记录。 |
| `eda-regression` | 跑全量回归，按用例清单核对结果。失败、中断、没跑的分开列，保留随机种子、日志和覆盖率报告。 |
| `eda-build` | 跟进编译，读资源和时序报告，把镜像跟工程版本、约束和编译种子记在一起。 |
| `eda-fault-capture` | 对照 RTL 读首错快照，查清故障寄存器在哪一拍锁存、何时清除，哪些字段记的是同一次事件。 |
| `eda-signaltap` | 现有记录分不清信号先后时，再给出 Signal Tap 抓波方案，选好采样时钟、探针、触发条件和采样深度。 |

{% raw %}
</div>
{% endraw %}

定向验证和全量回归用的可能是同一个仿真器，我还是把它们分开了。拿前面那笔数据来说，定向仿真通过了，我想知道检查器有没有在复位解除后真的比过第一笔数据。回归全过了，我会先去翻用例清单。要是新加的那条压根没进清单，跑一晚上也能全绿。

测试端只用一个 `munic400-test`，里面分了六种用法。无论测什么，开头都得认准机器、板卡、镜像和驱动，换一次环境就要重新核对。这段我只想维护一份。

新镜像先做**上板自检**，从主机能否识别板卡，一直试到基本功能跑通。测性能时，**标准性能测试**按同一组负载逐项跑，**运行状态采样**则固定负载多跑几轮，看看板卡自己会落在哪几种状态。

要比较两个版本，我会做**同状态 A/B/A 对照**，先测旧版，换新版，再换回旧版。为什么还要换回去？我想知道隔了这么久，同一个旧版还能不能测出差不多的数。三轮的运行状态对不上，这组数就得分开看。

怀疑主机供不上数据时，用**主机瓶颈排查**，分别调整 CPU 绑核方式和每批提交的请求数。只想弄清某个计数器在什么条件下会加一，就单独做一次**专项诊断**。

过几个月再回来改工程，我希望从一份板测结果就能找到当时用的镜像，再顺着找到编译报告和对应的工程版本。总比翻三个会话的聊天记录省事。

这九个 Skill 里有不少跟具体工程和机器有关的东西。公开仓库里放了两张图和协作手册，想试的话可以直接从[三份任务单](https://github.com/leecdiang/fpga-multi-agent-workflow/blob/main/playbook.zh-CN.md#三份任务单)开始，把版本和验收条件换成自己的就行，不用先装这九个 Skill。

{% raw %}
<a class="glass-pill" href="https://github.com/leecdiang/fpga-multi-agent-workflow" target="_blank" rel="noopener"><i class="fab fa-github" aria-hidden="true"></i> GitHub</a>
<a class="glass-pill" href="https://github.com/leecdiang/fpga-multi-agent-workflow/blob/main/playbook.zh-CN.md" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> 中文手册</a>
<a class="glass-pill" href="https://leecdiang.com/fpga-multi-agent-workflow/#workflow-zh" target="_blank" rel="noopener"><i class="fas fa-code" aria-hidden="true"></i> 项目页</a>
{% endraw %}
