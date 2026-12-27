---
title: 数字芯片开发中的 AI Agent 与 MCP 适配
date: 2026-10-18 21:00:00
lang: zh-CN
categories:
  - Silicon & Circuits
  - AI Infrastructure
etoc: true
published: true
tags:
  - Digital IC
  - EDA
  - MCP
  - Agentic AI
  - RTL
  - Verification
  - Physical Design
description: "Cadence、Synopsys 和 Siemens 把哪些工作交给了 Agent？再翻翻 AMD Ross 和 OpenROAD-MCP 的接口，看看自己接一组 RTL 回归要用到什么。"
keywords: 数字芯片设计, EDA, MCP, AI Agent, RTL, 芯片验证, 数字前端, 数字后端, OpenROAD
---

{% note primary %}
假设电子设计自动化（EDA）工具正常退出，Agent 也报了成功。它交回来的那份库文件，能直接拿去算时序吗？
{% endnote %}

<!-- more -->

## 少了一个工艺角的 Liberty 文件

假如我请 Agent 给两个标准单元做特征化，每个单元要算 36 组工艺、电压和温度（PVT）条件。仿真跑完，交回来的 Liberty `.lib` 文件也都能读。拿清单一对，第一个单元的 36 组齐了，第二个只有 35 组。

72 项只缺一项。按 [NVIDIA 和 Siemens 公布的验证方法](https://developer.nvidia.com/blog/optimizing-agent-reliability-and-tool-calling-efficiency-for-chip-design-using-nvidia-nemo-gym/)，这次得零分。

研究团队在检查最终库文件时，确实发现过漏掉单元和工作条件的情况。他们还查出了转换时间阈值设错、时序和功耗数据超出容差的问题。只查中间步骤的记录，就容易漏掉这些错误。

做标准单元特征化，先要读晶体管模型、配好仿真条件，再分发大量 SPICE 作业。Siemens 的 Fuse EDA AI Agent 通过模型上下文协议（Model Context Protocol，MCP）调用 Solido Characterization Suite。最后生成的库文件要交给后面的工具做时序和功耗分析。

### 一份库文件怎么打分

他们把四项检查做成了硬门槛。

- Coverage 查每个单元、每个工艺角是否齐全。
- Validity 查文件格式，以及验证工具能否读取。
- Relative Validation 比对参考结果，看有没有新增的失败项。
- Integrity 查是否确实完成了计算，有没有直接复用、截断或改写现成数据。

开头那份库没通过 Coverage。四项都过了，才按 Accuracy 计分，取时序和功耗数值中落在容差内的比例。

### 从约 55% 到约 95%

研究用的是开放的 GF180MCU 工艺库。完整基准有 229 个标准单元，迭代时每次只跑两个单元，仍覆盖 36 组 PVT 条件。用 Solido AFS 做 SPICE 仿真，整轮特征化约需 1.5 到 2 小时。

团队用 NeMo Gym 跑了约 25 次，始终在 Claude Code 里用 Claude Opus 4.8。下面是他们在这组任务上报出的结果。

| 指标 | 优化前 | 优化后 |
| :--- | ---: | ---: |
| 平均综合验证评分 | 约 55% | 约 95% |
| Agent 执行轮次 | 155 | 53 |
| 平均输出 Token | 约 81,000 | 约 29,000 |

他们顺着验证器报出的错误回查工具调用，改了特征化用的 Skill 和 MCP 工具说明，精简了功能重叠的文件与 Shell 接口，还用 JSON Schema 写清楚参数。这几处一起改完，平均综合评分提高了约 40 个百分点。

换成我自己的 Agent，能直接调哪些设计工具，调完又能拿什么来验收？下面的产品和研究资料查到 **2026 年 10 月 18 日**。

## 一、芯片公司的 AI 研发应用

| 公司 | 公开资料 | 能核实到哪一步 |
| :--- | :--- | :--- |
| Apple | [路透社报道的 Johny Srouji 演讲](https://www.reuters.com/business/apple-eyes-using-ai-design-its-chips-technology-executive-says-2025-06-18/) | 2025 年 6 月谈到用生成式 AI 缩短设计时间，未披露内部 MCP 部署 |
| NVIDIA | [ChipNeMo](https://research.nvidia.com/publication/2023-10_chipnemo-domain-adapted-llms-chip-design)、[Cadence ChipStack](https://www.cadence.com/en_US/home/company/newsroom/press-releases/pr/2026/cadence-unleashes-chipstack-ai-super-agent-pioneering-a-new.html) 与 [Siemens Fuse](https://news.siemens.com/en-gb/siemens-fuse-eda-ai-agent/) | 有领域模型研究，也是两家 EDA 厂商的用户 |
| Qualcomm | Cadence 2026 年 2 月的 ChipStack 公告 | 工程副总裁 Paul Penzes 谈到合作评估和早期反馈 |
| Intel | [Cobra 3 静态 RTL 分析工具](https://www.intel.com/content/www/us/en/security/security-practices/blogs/static-rtl-analysis-security-validation.html)、[Foundry EDA Alliance](https://www.intel.com/content/www/us/en/foundry/accelerator/eda-alliance.html) | 前者有内部测试数据，后者做工具与工艺适配，都没披露 Intel 内部的 MCP 部署 |
| AMD | [Synopsys 合作公告](https://news.synopsys.com/2026-07-27-Synopsys-Advances-Agentic-AI-Chip-Design-with-AMD-and-Microsoft)、[Ross](https://www.amd.com/en/products/software/ross-agentic-ai.html) | ASIC 工作流在评估，FPGA 和自适应 SoC 有公开的 Vivado MCP Server |

### 写 RTL 前后还有多少活

Apple Silicon 涉及 CPU、GPU、神经网络加速单元、片上互连、缓存、存储系统与操作系统的协同。缓存扩到多大还能增加复用？提高并行度，面积和功耗得多花多少？软件能不能用上新增的特性？这些问题在写寄存器传输级（RTL）代码以前就得靠建模和仿真来回答。

到了高通这类移动 SoC 的集成阶段，CPU、GPU、DSP、AI 加速器、媒体模块、片上互连及电源管理逻辑之间又有大量交互。一个局部 RTL 修改，可能影响多个验证环境或功耗状态。我会更关心这次修改要重跑哪些用例，出了错，能不能顺着信号一直追到出问题的模块。

### NVIDIA 的两种角色

2023 年的 ChipNeMo 针对芯片研发语料做了领域适配，研究内部知识问答、EDA 脚本生成和错误报告总结。

到 2026 年 2 月，Cadence 已把 NVIDIA 列为 ChipStack 的早期部署客户。3 月，Siemens 也在公告中提到 NVIDIA 用 Fuse 做芯片开发。到了 [Cadence 6 月公布的验证方案](https://www.cadence.com/en_US/home/company/newsroom/press-releases/pr/2026/cadence-unveils-industrys-first-fully-autonomous-virtual.html)里，Xcelium 跑仿真，Jasper 做形式验证，NVIDIA 又是算力和安全运行环境的提供方。

### Intel 的四分钟

Cobra 3 检查流片前 SoC 的信号连接、调试访问控制及模块集成要求。Intel 有颗超过 3 亿门的测试芯片，其中一项检查要核对 500 多个 RTL 模块实例的触发输入连接和延迟。原先人工审查要几周，Cobra 3 用了约四分钟。

这个例子里我最关心的倒是下一颗芯片。Intel 只稍微调整了提取器的配置，就把同一项检查用到了另一个设计上。既然工具能把通过或失败直接报给 CI，外面再包一层 Agent，我希望它能帮我排查失败原因。跑检查本身，原来的工具已经很快了。

### AMD 的两套工具

2026 年 7 月，Synopsys 公布了与 AMD、Microsoft 合作的验证调试和物理实现流程。公告里的调试周期缩短约 25%–40% 来自早期测试，AMD 当时正在评估这套方案。

两个月后 AMD 发布了 [Ross Agentic AI Assistant](https://github.com/Xilinx/ross-ai-assistant)，配有 RTL 仿真、Lint、时序方法学检查和硬件调试等 Skill，支持 VS Code、Cursor、Claude Code、Codex CLI 等客户端。

[AMD 官方下载页](https://www.amd.com/en/support/downloads/ross-agentic-ai.html)列出了 Windows 和 Linux 版 Vivado MCP Server 2026.9.1，更新时间为 2026 年 9 月 29 日。[Vitis 2026.1 的文档](https://docs.amd.com/r/2026.1-English/ug1400-vitis-embedded/Optional-Vivado-Extension)仍将 Vivado MCP 标为 Early Access，提示联系 AMD FAE 确认版本和访问方式。能从这里查到的是 FPGA 和自适应 SoC 的工具接口。至于 AMD 自己做 CPU、GPU 的 ASIC 流程开放到哪一步，我没查到同样具体的资料。

## 二、数字芯片开发流程与跨阶段依赖

假设只改了一个模块的复位逻辑，哪几份报告得跟着重跑？先看一下各个工具到底读进去了什么。

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表，键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="一份 RTL 在验证和物理实现中的去向">
<svg viewBox="0 0 760 392" role="img" aria-label="同一版 RTL 送给仿真、形式验证和综合工具，综合后的网表再送去布局布线和时序分析"><defs><marker id="eda-flow-tip" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="var(--accent)"/></marker></defs><g stroke="var(--accent)" stroke-width="1.8" fill="none" marker-end="url(#eda-flow-tip)"><path d="M165 164 H188 V69 H211"/><path d="M165 164 H211"/><path d="M165 164 H188 V259 H211"/><path d="M451 259 H491"/><path d="M618 298 V321"/></g><g fill="var(--surface-soft)" stroke="var(--chart-blue)" stroke-width="1.5"><rect x="15" y="125" width="150" height="78" rx="9"/><rect x="212" y="30" width="239" height="78" rx="9"/><rect x="212" y="125" width="239" height="78" rx="9"/><rect x="212" y="220" width="239" height="78" rx="9"/><rect x="492" y="220" width="252" height="78" rx="9"/><rect x="492" y="322" width="252" height="54" rx="9" stroke="var(--chart-teal)"/></g><g text-anchor="middle" font-size="17" font-weight="600" class="v-ink"><text x="90" y="157">同一版 RTL</text><text x="331" y="62">仿真 · Xcelium</text><text x="331" y="157">形式验证 · Jasper</text><text x="331" y="252">综合 · Genus</text><text x="618" y="252">布局布线 · Innovus</text><text x="618" y="355">时序报告 · Tempus</text></g><g text-anchor="middle" font-size="15" class="v-sub"><text x="90" y="183">修改复位逻辑</text><text x="331" y="88">回归日志、波形</text><text x="331" y="183">证明结果、反例</text><text x="331" y="278">门级网表</text><text x="618" y="278">布线后的设计</text></g><g font-size="16" class="v-ink"><text x="492" y="63">这份日志跑了哪些用例？</text><text x="492" y="158">证明时加了哪些假设？</text><text x="15" y="355">查时序时，还要对上约束、工艺角和寄生参数。</text></g></svg>
</div>
<p class="v-caption">图 1 · 同一版 RTL 的几条去向，工具以 Cadence 为例。旧网表跑出的时序报告回答不了新设计的问题。</p>
</div>
{% endraw %}

芯片剖面和 valid/ready 时序可以在 [EDA 可视化实验](/eda-viz/) 里看。

锁存器、跨时钟域和复位错误，光靠 SystemVerilog 语法检查很难查全。仿真要看测了哪些情况，形式验证要看证明了哪条属性、用了什么假设。到了后端，即使典型工艺角时序通过，也要逐项核对签核要求的多模式多工艺角（Multi-Mode Multi-Corner，MMMC）组合。

实际项目里，功能验证、可测性设计（DFT）、低功耗验证、物理设计和系统建模有大量工作并行进行。下面按产物列一下，方便查找。

| 阶段 | 典型任务 | 常见工具或生态 | 关键产物 |
| :--- | :--- | :--- | :--- |
| 架构设计 | 性能建模、设计空间探索、规格制定 | SystemC、gem5、内部建模平台 | 架构规格、性能模型 |
| RTL 开发 | 模块设计、IP 集成、参数配置 | Verilog / SystemVerilog、HLS | RTL、约束、接口定义 |
| 静态检查 | Lint、CDC、RDC、低功耗检查 | SpyGlass、Questa、Jasper 等相关工具 | 违规报告、检查证据 |
| 功能验证 | 仿真、UVM、SVA、覆盖率分析 | VCS、Xcelium、Questa | 日志、波形、覆盖率 |
| 调试与 Formal | 根因定位、属性证明、等价性检查 | Verdi、JasperGold、VC Formal | 反例、证明结果、调试证据 |
| 综合与 DFT | 逻辑映射、扫描链、ATPG | Design/Fusion Compiler、Genus、Tessent、Modus 等 | 网表、测试结构、约束 |
| 物理实现 | Floorplan、CTS、P&R、ECO | Innovus、Fusion Compiler、Aprisa、OpenROAD | DEF、网表、布局布线数据库 |
| 签核 | STA、SI、DRC、LVS、IR/EM | PrimeTime、Tempus、Calibre、Pegasus 等 | 时序、物理规则及可靠性报告 |
| 流片与硅后 | 交付、Bring-up、测试与失效分析 | 制造交付系统、ATE、硬件调试平台 | 签核数据、测试结果、硅后反馈 |

已有流程通常使用 Tcl、Python、Makefile、Shell 和内部流程系统组织这些依赖。厂商之间的数据格式、命令接口、许可证和计算资源管理存在差异。哪份网表配哪组约束，上一轮的作业是否还占着许可证，都得有人管。

## 三、AI 功能、Agentic EDA 与 MCP 的区别

### AI 功能：特定任务辅助

例如，EDA 软件利用机器学习预测时序风险，或者通过强化学习搜索更好的布局布线参数。Synopsys DSO.ai 和 Cadence Cerebrus 就是先例。给定设计空间和功耗、性能、面积（PPA）目标，优化器就可以开始搜索，整个过程用不着自然语言。

### Agentic EDA：多步骤工程任务的规划与执行

换成下面这个任务，下一步跑什么，得先看上一步出了什么错。

> 检查这次 RTL 回归失败的根因。如果是设计缺陷，给出最小修改方案；先运行相关单元测试，再启动受影响的回归集合。

日志里是编译错误，就先看源码和编译选项。如果是仿真跑到一半断言失败，Agent 可以按报错时间去查波形。没录到那几个信号，就得改一下波形记录配置，带上原来的随机种子重跑。

### MCP：工具接口的标准化与能力发现

Agent 怎么知道有哪些工具可用，调用时要填哪些参数？[MCP](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro) 给工具发现和调用规定了格式。已有的 Tcl 脚本可以包装成 MCP 工具，但脚本要读哪一版设计、怎样才算跑过，还是要在工程里定义。

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表，键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="从工程目标到验收">
<svg style="min-width:910px" viewBox="0 0 1000 520" role="img" aria-label="Agentic EDA 控制层架构"><defs><marker id="mA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#5d7f96"/></marker></defs><text x="30" y="42" font-size="14" fill="currentColor" letter-spacing="2" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">AGENTIC EDA · CONTROL PLANE</text><text x="30" y="66" font-size="14" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">一次工具调用在验证流程中的位置</text><ellipse cx="114" cy="310" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="30,188 190,188 170,168 10,168" fill="#8fa7b6"/><polygon points="30,188 190,188 190,300 30,300" fill="#5c7383"/><polygon points="190,188 170,168 170,280 190,300" fill="#455c6c"/><line x1="30" y1="188" x2="190" y2="188" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="52" cy="210" r="11" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="52" y="214" text-anchor="middle" font-size="11" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">01</text><text x="110" y="234" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">工程目标</text><text x="110" y="254" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">与设计约束</text><ellipse cx="304" cy="310" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="220,178 380,178 360,158 200,158" fill="#7aa6c6"/><polygon points="220,178 380,178 380,300 220,300" fill="#3f6f96"/><polygon points="380,178 360,158 360,280 380,300" fill="#2b5578"/><line x1="220" y1="178" x2="380" y2="178" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="242" cy="200" r="11" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="242" y="204" text-anchor="middle" font-size="11" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">02</text><text x="300" y="224" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">AI Agent</text><text x="300" y="244" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">规划 · 决策</text><ellipse cx="494" cy="310" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="410,196 570,196 550,176 390,176" fill="#78b7ae"/><polygon points="410,196 570,196 570,300 410,300" fill="#2f7f7a"/><polygon points="570,196 550,176 550,280 570,300" fill="#1f5f5b"/><line x1="410" y1="196" x2="570" y2="196" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="432" cy="218" r="11" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="432" y="222" text-anchor="middle" font-size="11" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">03</text><text x="490" y="242" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">MCP / API</text><text x="490" y="262" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">工具接口</text><ellipse cx="684" cy="310" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="600,178 760,178 740,158 580,158" fill="#d2ad72"/><polygon points="600,178 760,178 760,300 600,300" fill="#9a7434"/><polygon points="760,178 740,158 740,280 760,300" fill="#77551f"/><line x1="600" y1="178" x2="760" y2="178" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="622" cy="200" r="11" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="622" y="204" text-anchor="middle" font-size="11" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">04</text><text x="680" y="224" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">EDA 引擎</text><text x="680" y="244" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">仿真 · 综合 · 实现</text><ellipse cx="874" cy="310" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="790,188 950,188 930,168 770,168" fill="#c59a9a"/><polygon points="790,188 950,188 950,300 790,300" fill="#8a4a4a"/><polygon points="950,188 930,168 930,280 950,300" fill="#6a3434"/><line x1="790" y1="188" x2="950" y2="188" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="812" cy="210" r="11" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="812" y="214" text-anchor="middle" font-size="11" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">05</text><text x="870" y="234" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">验收</text><text x="870" y="254" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">报告 · 检查 · 复核</text><path d="M190,270 Q205,262 220,270" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#mA)"/><path d="M380,270 Q395,262 410,270" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#mA)"/><path d="M570,270 Q585,262 600,270" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#mA)"/><path d="M760,270 Q775,262 790,270" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#mA)"/><path d="M870,312 Q870,371 870,430" fill="none" stroke="#5d7f96" stroke-width="2" stroke-linecap="round" marker-end="url(#mA)"/><path d="M870,430 L300,430 L300,312" fill="none" stroke="#5d7f96" stroke-width="2" stroke-dasharray="5 5" marker-end="url(#mA)"/><text x="585" y="452" text-anchor="middle" font-size="13" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">工程师审核 · CI 检查 · 报告归档</text><text x="30" y="492" font-size="14" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">MCP 传递请求，仿真和综合由 EDA 引擎执行。</text></svg>
</div>
<p class="v-caption">图 2 · 从工程目标到验收。即使工具成功返回，开头那份少了一个角的库也会在最后一步被拦下。</p>
</div>
{% endraw %}

## 四、三大 EDA 厂商的 Agent 产品与 MCP 开放程度

假如我想用自己的 Agent 查一次仿真失败，得先弄清楚它能向仿真器或调试器请求哪些服务。

### Siemens：跨流程 MCP 架构

2026 年 3 月，Siemens 发布了 [Fuse EDA AI Agent](https://news.siemens.com/en-gb/siemens-fuse-eda-ai-agent/)。按公告，Fuse 可以做这些事。

- 使用 MCP 连接 EDA 工具，并允许第三方工具集成；
- 使用 Supervisor Agent 和 Worker Agent 进行分层规划；
- 结合检索增强生成（Retrieval-Augmented Generation，RAG）和 EDA 专用解析器理解工程数据；
- 将 Agent Skills 作为可复用的工程工作流程；
- 对接高性能计算集群、调度系统和受控的企业环境；
- 提供访问控制、审计记录及人工审批节点。

| 设计阶段 | Siemens 代表工具 | Fuse 宣称的 Agent 能力 |
| :--- | :--- | :--- |
| 架构与高层设计 | Catapult | 架构探索、高层设计与 RTL 开发辅助 |
| 功能验证 | Questa One | RTL 编写、测试平台、验证规划、调试 |
| 仿真加速与原型验证 | Veloce | 硬件辅助验证流程编排 |
| 物理实现 | Aprisa | 布局布线、时序与功耗优化 |
| 单元库与器件模型 | Solido | 仿真、特征化与数据生成 |
| 物理签核 | Calibre | DRC 违规分析及修复辅助 |
| 可测性设计 | Tessent | DFT 相关工作流自动化 |

例如，从 Questa 验证报告出发修改 RTL，重新综合或实现，再回到验证检查功能变化。要把这几个工具串起来，至少得知道第二次验证读的是哪一版 RTL，手上的综合报告又是哪一版的。Fuse 所描述的能力，是在受控环境中组织这类闭环。

### Synopsys：AI 优化器与专业 Agent

早些年的 [DSO.ai](https://www.synopsys.com/ai/ai-powered-eda/dso-ai.html) 主要在给定约束下搜索 PPA 配置。

2026 年 7 月，[Synopsys 与 AMD、Microsoft 的合作公告](https://news.synopsys.com/2026-07-27-Synopsys-Advances-Agentic-AI-Chip-Design-with-AMD-and-Microsoft)展示了两个工作流。一个围绕验证失败查根因、调试、重新验证，另一个调用 Fusion Compiler 等工具做实现优化。

在官方文章 [Using AI to Debug More Quickly & Accurately](https://www.synopsys.com/blogs/chip-design/using-ai-to-debug-more-quickly-and-accurately.html)（2026）中，Synopsys 介绍了 Verdi Assistant 通过 MCP 连接其他 AI 应用的方式。MCP Client 请求调试服务，Verdi 作为 Server 提供能力。

我想追一个信号是谁驱动的，Verdi 里已经有设计层次、连接关系和波形。能直接问调试器，总比让模型看着 RTL 文本猜传播路径方便。换成 VCS、PrimeTime 或 Fusion Compiler，就得另查各自的接口。

同属 Synopsys 的 Ansys 还有 [PyAEDT-MCP](https://github.com/ansys/pyaedt-mcp)，用来操作 Ansys Electronics Desktop，主要面向电磁和多物理场设计。

### Cadence：Agent 产品与公开 MCP 接口

2026 年 2 月，Cadence 发布了 [ChipStack AI Super Agent](https://www.cadence.com/en_US/home/company/newsroom/press-releases/pr/2026/cadence-unleashes-chipstack-ai-super-agent-pioneering-a-new.html)，重点是数字前端设计与验证。

4 月，Cadence 又介绍了 AgentStack 以及面向不同设计领域的 Agent 产品，其中 **InnoStack** 面向数字实现与签核，**ViraStack** 面向模拟及定制设计。

6 月，Cadence 用自己的 **Level-5 Autonomy** 描述 ChipStack，并提到与 Codex、Claude Code 等工具的兼容性。

9 月发布的 [RTL Generation Agent](https://newsroom.cadence.com/press-releases/press-release-details/2026/Cadence-Expands-ChipStack-AI-Super-Agent-with-a-New-Agent-for-RTL-Generation-and-Early-PPA-Optimization/default.aspx) 会根据 EDA 工具的反馈改写 RTL。Cadence 的早期测试拿基础模型直接生成的 RTL 作对照，报告的平均面积降幅约 24%，平均功耗降幅约 18%。同一份公告还提到，扩展后的 ChipStack、InnoStack 预计在 2026 年第四季度向部分 Early Access 客户开放。

### 换成我自己的 Agent 能调什么

| 厂商 | 厂商提供的工作流 | 外部调用依据 |
| :--- | :--- | :--- |
| Siemens | Fuse 跨工具编排，覆盖 Questa、Aprisa、Calibre、Tessent 等 | Solido 有 MCP 调用实例，其余工具需逐项查接入方式 |
| Synopsys | AgentEngineer、验证调试、实现优化、设计空间搜索 | Verdi Assistant 有作为 MCP Server 提供调试服务的说明 |
| Cadence | ChipStack、InnoStack、AgentStack | 公告列出兼容的开发工具，我没查到覆盖整条数字 EDA 工具链的公开 MCP Server 接口文档 |

## 五、FPGA 与开源 ASIC 工具链的 MCP 适配

### 1. AMD Ross：Vivado 官方工具调用层

假如综合跑了半个小时还没出结果，我想先查一下它跑到哪一步，顺便看看中间有没有报错。[Vivado MCP Tool Reference 2026.9.1](https://github.com/Xilinx/ross-ai-assistant/blob/2026.9.1/docs/reference/vivado-mcp-tools.md) 里有几个接口正好能用。

| MCP 工具 | 主要用途 |
| :--- | :--- |
| `vivado_start` | 创建 Vivado 会话 |
| `vivado_connect` | 连接已有会话 |
| `vivado_execute` | 执行 Vivado Tcl 命令 |
| `vivado_status` | 查会话和运行进度，也能重置或重启作业 |
| `vivado_log_messages` | 提取结构化日志信息 |
| `vivado_history` | 查询执行历史 |
| `vivado_lsf` | 操作 LSF 集群中的 Vivado 会话（仅 Linux） |
| `vivado_ssh` | 管理远程 Vivado 会话（仅 Linux） |

同一会话里的 Tcl 命令要排队执行。综合还在跑时，可以用 `vivado_status` 的 `runs` 操作查进度，同时调 `vivado_log_messages` 查日志。检索 AMD 文档另有独立的 `amd-doc-search` 服务。

只想看进度，我就不会开放能执行 Tcl 的 `vivado_execute`。可光按工具名分权限还会漏掉一处。翻到 [`vivado_status` 的参数表](https://github.com/Xilinx/ross-ai-assistant/blob/2026.9.1/docs/reference/vivado-mcp-tools.md#L182-L193)，`action` 里还有 `reset_run` 和 `cancel_and_relaunch`。我会把允许的操作限定在 `session`、`runs` 和 `health`。

### 2. OpenROAD-MCP：开源物理设计接口

[The OpenROAD Project](https://github.com/The-OpenROAD-Project) 组织下的 [OpenROAD-MCP](https://github.com/The-OpenROAD-Project/OpenROAD-MCP) 可以连接 OpenROAD 和 OpenROAD-flow-scripts（ORFS），管理交互式会话、执行命令、查询历史与性能指标，还能读取物理设计报告图片。

我更喜欢这里把查询和执行拆开的做法。把修改设计状态的命令交给 `interactive_openroad_query`，会收到 `CommandBlocked`。要改设计得走 `interactive_openroad_exec`，两边可以分开授权和审计。

OpenROAD 继续承担物理设计、时序分析和优化计算，MCP 提供外部操作接口。目标工艺的设计套件（Process Design Kit，PDK）和签核流程能不能用，还得查 OpenROAD 本身支持什么。

### 3. MCP4EDA：跨工具闭环研究

2025 年 7 月发表的预印本 [MCP4EDA](https://arxiv.org/abs/2507.19570)，研究了如何用 MCP 将 Yosys、Icarus Verilog、OpenLane、GTKWave 和 KLayout 连接起来。

综合时估出来的时序和面积，到布线结束可能又变了。作者拿后端结果回头调整综合策略，报告了若干测试设计上的时序和面积改善。

论文用的是 OpenLane。它的后续项目 [LibreLane](https://github.com/librelane/librelane) 提供可复现的流程配置、状态快照和模块化扩展。

如果今天重新设计类似实验，我更倾向于以 OpenROAD、ORFS、LibreLane 和固定版本的开放工艺库作为基础。

### 4. 社区适配的工程价值

[visualizer-mcp](https://github.com/htminuslab/visualizer-mcp) 尝试通过 Questa Visualizer 的命令通道控制波形与仿真会话。[mcp-cocotb](https://github.com/zesun33/mcp-cocotb) 则尝试将 Python 硬件验证环境封装为 MCP 工具。

我挺赞同 visualizer-mcp 作者的提醒。简单的操作，让模型逐次调用工具，可能比直接跑脚本慢，还多花 Token。

比如仿真失败，要打开波形，把一组固定的信号加进去。这几步写在 `.do` 脚本里就行。至于下一步该往上游追哪个信号，得看这次是哪条断言在哪一拍报了错。

### 截至 2026 年 10 月的公开 MCP 项目概览

| 项目 | 类型 | MCP 证据 | 适用范围 |
| :--- | :--- | :--- | :--- |
| [Siemens Fuse](https://news.siemens.com/en-gb/siemens-fuse-eda-ai-agent/) | 商业 EDA 企业级平台 | 官方明确披露 MCP 架构 | 跨工具、跨设计阶段编排 |
| [Synopsys Verdi Assistant](https://www.synopsys.com/blogs/chip-design/using-ai-to-debug-more-quickly-and-accurately.html) | 商业 EDA 专业工具 | 官方明确披露 MCP Server | 验证与调试 |
| [AMD Ross](https://www.amd.com/en/support/downloads/ross-agentic-ai.html) | 官方 FPGA/SoC 开发工具生态 | 官方 Server、文档、发行包 | Vivado、Vitis 相关工作流 |
| [OpenROAD-MCP](https://github.com/The-OpenROAD-Project/OpenROAD-MCP) | 开源 EDA 项目生态 | 开源 MCP Server | ASIC 物理设计 |
| [MCP4EDA](https://github.com/NellyW8/MCP4EDA) | 学术研究原型 | 研究实现与代码 | 开源 RTL-to-GDSII |
| [PyAEDT-MCP](https://github.com/ansys/pyaedt-mcp) | 官方开源工具适配 | 开源 MCP Server | 电磁、多物理场等相关流程 |

## 六、哪些环节值得先接

同一个项目里，查一份报告和重跑一次布局布线，工具调用可能都只写一行，等结果的时间和占用的许可证却差得很远。

| 工作阶段 | 已有 AI / Agent 能力 | 公开 MCP 适配情况 | 我的判断 |
| :--- | :--- | :--- | :--- |
| 架构建模与规格制定 | 文档理解、脚本生成、设计空间探索 | 缺少可核实的通用跨厂商接口 | 更适合作为辅助决策 |
| RTL 开发 | RTL 生成、改写、Lint、初步 PPA 优化 | AMD Ross 等已有工具入口，商业 ASIC 更多通过自有 Agent 产品 | 改写之后先跑原来的回归 |
| CDC/RDC 与静态检查 | 违规分类、根因定位、修复建议 | 可通过专用 Agent 或工具封装调用 | 适合建立受控自动修复循环 |
| 功能验证 | 测试规划、回归编排、失败分类 | Verdi 官方 MCP、Siemens Fuse、开源验证适配 | 我会从回归失败分析入手 |
| Formal 与覆盖率收敛 | 属性分析、反例解释、验证闭环 | 厂商 Agent 产品较多，外部通用 MCP 覆盖尚不透明 | 必须依靠专业验证引擎 |
| 仿真加速与 Emulation | 任务管理、失败定位、测试组织 | 厂商内部编排正在推进 | 算力、许可和运行时间成为关键 |
| 综合与 PPA 优化 | 设计空间搜索、约束调优 | OpenROAD、AMD 等有可调用接口 | 固定约束，跟已有优化器比 |
| 物理实现与 ECO | Floorplan、P&R、时序收敛 | Siemens Fuse、OpenROAD-MCP | 每次迭代代价高，先定搜索预算 |
| DFT 与物理签核 | 报告分析、检查违规、修复辅助 | 商业工作流已有 Agent 集成，公开细粒度 MCP 接口有限 | 最终签核要单独复核 |
| 硅后调试 | 日志分析、硬件状态读取、测试编排 | AMD Ross 已覆盖部分 FPGA 硬件调试场景 | ASIC 硅后统一 MCP 仍缺乏公开证据 |

我会把「写完 RTL 初稿」和「验证收敛」的时间分开记。一个方案能省下多少工夫，往往要等失败用例查完、回归跑过才知道。物理设计也一样，固定搜索预算以后，还要把时序、拥塞、功耗和面积摆在一起看。

## 七、我对数字芯片 MCP 的几个判断

### 1. 我会先用在验证和调试上

RTL 初稿完成以后，仍要反复处理仿真失败、约束错误、跨时钟域问题、覆盖率、形式反例和集成缺陷。

调试时可以顺着工具的反馈往下查。改动前后的波形、失败用例和反例都能留下来比。架构设计里，缓存多大才合适，光看一份报告就很难决定。这也是我更看好 ChipStack、Verdi Assistant、Questa One 这类验证和调试工具的原因。

### 2. 时序报告背后的引擎

例如，两个工具都能够通过 MCP 返回时序报告，但它们使用的时序分析模型、约束解释、寄生参数、增量分析机制和签核能力仍然可能不同。把开源物理设计工具和商业工具接到同一个 Agent 上，我首先想知道它们各自支持哪些工艺，能做到哪一步签核。

我不认为 MCP 会直接消除头部 EDA 厂商的核心优势。Agent 一晚上能给出更多候选方案，我反倒更需要一个算得准的引擎来筛。

### 3. 谁来管跨工具的任务

底层引擎负责仿真、形式验证、逻辑综合、物理实现、静态时序、功耗分析与物理规则检查。上面还有一层，管设计状态、任务依赖、资源和报告，遇到异常得知道什么时候停下来找人。

过去，上面这一层往往由芯片公司的脚本和内部流程系统承担。AgentStack、Fuse、AgentEngineer 开始把其中一部分收进厂商平台。Ross 和 OpenROAD-MCP 又给了开发者一个选择，可以把自家的 Agent 接到工具上。

两种做法可以一起用。比如让厂商的 Agent 追自家工具里的波形，跨厂商的回归任务和版本记录，仍归内部平台管。

### 4. 前端改得好不好，要等布完线再看

比如给一条长路径多加一级流水，综合报告里的组合逻辑延迟降了。布完线再看，要是模块之间的连线占去了大半延迟，我就得回头看流水线切在了哪儿、模块边界放得合不合适。多出来的寄存器还会增加时钟树的负载，布局布线时也得看局部有没有变得更拥挤。

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表，键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="芯片剖面示意">
<svg style="min-width:900px" viewBox="0 0 1000 720" role="img" aria-label="硅衬底、晶体管和金属互连的剖面示意"><text x="36" y="44" font-size="15" fill="#5d7f96" letter-spacing="2" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">CHIP CROSS-SECTION</text><text x="36" y="70" font-size="14" fill="currentColor" opacity=".65" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">从硅衬底到钝化层</text><g opacity=".45" stroke="#7fa6bd" stroke-width="2" stroke-dasharray="4 6"><line x1="350" y1="600" x2="350" y2="300"/><line x1="455" y1="600" x2="455" y2="300"/><line x1="560" y1="600" x2="560" y2="300"/></g><polygon points="200,600 660,600 730,570 270,570" fill="#8fa7b6"/><rect x="200" y="600" width="460" height="42" fill="#5c7383"/><polygon points="660,600 730,570 730,612 660,642" fill="#455c6c"/><polygon points="200,552 660,552 730,522 270,522" fill="#c9b894"/><rect x="200" y="552" width="460" height="16" fill="#93805c"/><polygon points="660,552 730,522 730,538 660,568" fill="#756446"/><polygon points="200,512 660,512 730,482 270,482" fill="#e0b57e"/><rect x="200" y="512" width="460" height="14" fill="#b9854a"/><polygon points="660,512 730,482 730,496 660,526" fill="#91652f"/><polygon points="200,476 660,476 730,446 270,446" fill="#d8a769"/><rect x="200" y="476" width="460" height="14" fill="#ad7a3e"/><polygon points="660,476 730,446 730,460 660,490" fill="#855a27"/><polygon points="200,440 660,440 730,410 270,410" fill="#cf995b"/><rect x="200" y="440" width="460" height="14" fill="#a06c34"/><polygon points="660,440 730,410 730,424 660,454" fill="#7a4e1f"/><polygon points="200,404 660,404 730,374 270,374" fill="#c58a4d"/><rect x="200" y="404" width="460" height="14" fill="#95612c"/><polygon points="660,404 730,374 730,388 660,418" fill="#70451a"/><polygon points="200,368 660,368 730,338 270,338" fill="#b97c40"/><rect x="200" y="368" width="460" height="14" fill="#895725"/><polygon points="660,368 730,338 730,352 660,382" fill="#663d15"/><polygon points="200,332 660,332 730,302 270,302" fill="#a96c34"/><rect x="200" y="332" width="460" height="14" fill="#7b4c1f"/><polygon points="660,332 730,302 730,316 660,346" fill="#5a3512"/><polygon points="200,296 660,296 730,266 270,266" fill="#bcd6e4"/><rect x="200" y="296" width="460" height="10" fill="#8fb0c4"/><polygon points="660,296 730,266 730,276 660,306" fill="#6e8fa3"/><line x1="170" y1="332" x2="170" y2="526" stroke="currentColor" opacity=".45" stroke-width="1" stroke-dasharray="3 4"/><text x="156" y="430" font-size="14" fill="#5d7f96" text-anchor="middle" transform="rotate(-90 156 430)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">M1–M6 金属层</text><g font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif"><rect x="760" y="615" width="10" height="10" rx="2" fill="#5c7383"/><text x="778" y="624" font-size="15" fill="currentColor">硅衬底</text><text x="778" y="639" font-size="12" fill="currentColor" opacity=".65">Silicon substrate</text><rect x="760" y="555" width="10" height="10" rx="2" fill="#93805c"/><text x="778" y="564" font-size="15" fill="currentColor">晶体管层</text><text x="778" y="579" font-size="12" fill="currentColor" opacity=".65">Transistors</text><rect x="760" y="514" width="10" height="10" rx="2" fill="#b9854a"/><text x="778" y="523" font-size="15" fill="currentColor">M1</text><text x="778" y="538" font-size="12" fill="currentColor" opacity=".65">局部互连</text><rect x="760" y="478" width="10" height="10" rx="2" fill="#ad7a3e"/><text x="778" y="487" font-size="15" fill="currentColor">M2</text><rect x="760" y="442" width="10" height="10" rx="2" fill="#a06c34"/><text x="778" y="451" font-size="15" fill="currentColor">M3</text><rect x="760" y="406" width="10" height="10" rx="2" fill="#95612c"/><text x="778" y="415" font-size="15" fill="currentColor">M4</text><rect x="760" y="370" width="10" height="10" rx="2" fill="#895725"/><text x="778" y="379" font-size="15" fill="currentColor">M5</text><rect x="760" y="334" width="10" height="10" rx="2" fill="#7b4c1f"/><text x="778" y="343" font-size="15" fill="currentColor">M6</text><text x="778" y="358" font-size="12" fill="currentColor" opacity=".65">全局互连</text><rect x="760" y="298" width="10" height="10" rx="2" fill="#8fb0c4"/><text x="778" y="307" font-size="15" fill="currentColor">钝化层</text><text x="778" y="322" font-size="12" fill="currentColor" opacity=".65">Passivation</text></g><text x="36" y="696" font-size="14" fill="currentColor" opacity=".65" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">层数和厚度仅为示意。</text></svg>
</div>
<p class="v-caption">图 3 · 同一条逻辑路径，换个位置，连线的长度就可能变。分析时序时，互连的寄生电阻和电容也得算进去。</p>
</div>
{% endraw %}

我会让 Agent 试着改流水线，时钟约束得锁住。拿同一时钟域内的单周期路径来说，其他条件不动，把时钟周期放宽 100 ps，建立时间裕量就多出 100 ps，电路一点都没变。回归也一样，删掉几项难测的检查，自然更容易过。

### 5. 跑完这一轮花了多少

拿现成脚本作对照，我会记下这些数和检查结果。

- 完成一次有效验证或实现收敛所需的时间；
- 实际消耗的计算资源和 EDA License Hours；
- 最终结果满足约束的比例；
- 人工复核与返工成本；
- 是否引入新的验证遗漏；
- 结果能否在相同设计和工具环境中复现。

[Deng 等人的实验](https://arxiv.org/abs/2607.17528v3)把这笔账算到了一个具体的设计上。作者用商业 EDA 工具跑 PicoRV32 的 RTL-to-GDS 流程，设了两个时序目标，比较三种 Agent 架构和四个基础模型。除了看各阶段做到哪一步，他们还用 Token ROI 比较设计结果、耗时和成本。即使基础模型相同，不同 Agent 系统在这组任务上的表现也可能相差很大。物理设计中有一类失败很具体，Tcl 命令和当前工具版本或运行模式对不上。

### 6. 哪些权限要分开

拿到一份时序报告，先核实设计版本和工艺库。换了库、覆盖了文件，或者批准了一条新的 Waiver，报告的含义都可能变。项目用到的 PDK、第三方 IP 和设计数据还受保密要求约束，工具也有许可限制。这是我看 Siemens 这类平台时会留意私有化部署和审计功能的原因。

我会把权限分开给。

第一类是**只读分析**，阅读 RTL、报告、波形和工具状态。

第二类是**受控执行**，在指定工程副本上运行仿真、综合、形式验证和物理设计任务。

第三类是**高风险修改**，改变约束、修改签核配置、批准 Waiver、覆盖基准结果，以及触发最终交付。这些操作要人来审批，留下版本记录。

## 八、我会怎么接一组 RTL 回归

拿前面那次回归失败做例子。让 Agent 在独立工作区里定位问题、给出候选修改、重新验证。为了做到这一步，我想先开下面几个接口。

### 拟议的 MCP 工具

| 建议的 MCP 工具 | 工程含义 |
| :--- | :--- |
| `get_design_context` | 读取指定设计版本、模块和约束 |
| `submit_verification_run` | 提交受控验证任务 |
| `get_run_status` | 查询仿真或验证进度 |
| `inspect_failures` | 返回结构化的错误、反例与相关日志 |
| `propose_rtl_patch` | 生成修改建议，不直接覆盖基准 |
| `run_regression` | 执行指定回归集合 |
| `check_equivalence` | 调用形式验证工具做等价性检查 |
| `collect_evidence` | 汇总工具版本、命令、输入和输出 |

### 哪一份报告算数

把验证任务和设计版本绑定后，还得看任务想改什么。功能验证要读仿真器或形式验证引擎的结果。等价改写 RTL，除了回归，还得查等价性和综合约束。如果本来就在修功能错误，就该拿出能复现错误的用例，验证修改前后究竟差在哪里。

看 PPA 时，综合估算和布局布线后的数据分开记，比较时固定约束。到了签核，再查实际使用的工艺角、库文件、违规报告和 Waiver。

{% raw %}
<div class="v-figure v-chart-scroll">
<p class="v-scroll-hint">左右滑动查看完整图表，键盘聚焦后可用方向键。</p>
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="回归作业的提交、验收和复核">
<svg style="min-width:720px" viewBox="0 0 760 620" role="img" aria-label="受控 EDA 验证闭环"><defs><marker id="lA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#5d7f96"/></marker><marker id="lR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="var(--chart-red)"/></marker></defs><text x="30" y="42" font-size="13" fill="currentColor" letter-spacing="2" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">CONTROLLED VALIDATION LOOP</text><text x="30" y="66" font-size="13" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">从指定版本出发，失败时回查设计和日志。</text><circle cx="380" cy="300" r="66" fill="rgba(41,100,143,.10)" stroke="rgba(41,100,143,.45)" stroke-dasharray="4 4"/><text x="380" y="292" text-anchor="middle" font-size="13" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">验收</text><text x="380" y="310" text-anchor="middle" font-size="13" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">条件</text><rect x="305" y="84" width="150" height="52" rx="12" fill="#3f6f96" stroke="rgba(255,255,255,.35)"/><text x="380" y="107" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">指定设计版本</text><text x="380" y="125" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">与目标</text><rect x="500.4578706170074" y="155.53693764684064" width="150" height="52" rx="12" fill="#2f7f7a" stroke="rgba(255,255,255,.35)"/><text x="575.4578706170074" y="178.53693764684064" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Agent 分析</text><text x="575.4578706170074" y="196.53693764684064" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">问题定位</text><rect x="548.7319780454559" y="316.27897745169975" width="150" height="52" rx="12" fill="#9a7434" stroke="rgba(255,255,255,.35)"/><text x="623.7319780454559" y="339.27897745169975" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">提交受控作业</text><text x="623.7319780454559" y="357.27897745169975" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">预算与状态</text><rect x="413.4709347793896" y="445.18408490145964" width="150" height="52" rx="12" fill="#5c7383" stroke="rgba(255,255,255,.35)"/><text x="488.4709347793896" y="468.18408490145964" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">EDA 工具执行</text><text x="488.4709347793896" y="486.18408490145964" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">仿真 · 综合</text><rect x="196.5290652206104" y="445.1840849014596" width="150" height="52" rx="12" fill="#3f6f96" stroke="rgba(255,255,255,.35)"/><text x="271.5290652206104" y="468.1840849014596" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">独立验证</text><text x="271.5290652206104" y="486.1840849014596" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">证据检查</text><rect x="61.26802195454408" y="316.27897745169975" width="150" height="52" rx="12" fill="#4f8a6f" stroke="rgba(255,255,255,.35)"/><text x="136.26802195454408" y="339.27897745169975" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">候选修改</text><text x="136.26802195454408" y="357.27897745169975" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">通过？</text><rect x="109.54212938299253" y="155.53693764684067" width="150" height="52" rx="12" fill="#8a4a4a" stroke="rgba(255,255,255,.35)"/><text x="184.54212938299253" y="178.53693764684067" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">工程师复核</text><text x="184.54212938299253" y="196.53693764684067" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">CI 检查</text><path d="M457.00451889927166,121.68580024665928 Q481.16593538105053,136.3776738357043 498.45335171773576,169.85113740018136" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M599.0434783250544,214.10015874885192 Q609.1723423024115,259.03166392633767 600.146370337409,309.7157563496885" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M564.371314818904,365.7353689531769 Q563.0003950893278,413.9706364481104 547.8315980059415,447.7276933999825" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M406.4709347793896,471.18408490145964 Q380,481.18408490145964 353.5290652206104,471.1840849014596" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M212.1684019940585,447.72769339998246 Q196.99960491067222,413.9706364481104 195.62868518109596,365.7353689531769" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M159.85362966259098,309.7157563496885 Q150.8276576975885,259.03166392633767 160.95652167494563,214.10015874885195" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M261.5466482822642,169.8511374001814 Q278.8340646189494,136.3776738357043 302.99548110072834,121.68580024665928" fill="none" stroke="#5d7f96" stroke-width="1.8" marker-end="url(#lA)"/><path d="M312,444 C470,419 480,379 480,245 Q480,207 500,196" fill="none" stroke="var(--chart-red)" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#lR)"/><text x="420" y="206" text-anchor="middle" font-size="13" fill="var(--chart-red)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">失败，回查日志</text><text x="30" y="592" font-size="13" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">回归通过后，工程师复核候选修改，再交给 CI 检查。</text></svg>
</div>
<p class="v-caption">图 4 · 如果回归超时，保留退出状态和出错前的日志，交回分析环节。</p>
</div>
{% endraw %}

### 执行到哪一步该停

综合和布局布线同时消耗算力和商业许可证。我会事先定好最多试几个方案、占多少核时和许可证时长，连续几轮没有改进就停下来。

### 一张回归任务单

假设这次改了复位逻辑，沿用原来的流程配置，给它一小时。下面是我给 `submit_verification_run` 拟的一份内部任务单，只列工具名和业务参数。

```json
{
  "tool": "submit_verification_run",
  "arguments": {
    "design_revision": "abc1234",
    "test_suite": "reset_regression",
    "seed": 20261018,
    "flow_config": "baseline-v3",
    "max_walltime_seconds": 3600
  }
}
```

执行服务还得记下工具和工艺库版本、输入文件摘要、许可证消耗和结果路径。我拿着 `seed` 去重跑，首先要能找回当时那份设计。

`reset_regression` 这个名字一直没变。新加的用例进了这次回归吗？我得看仿真器实际跑过的那份清单。

我在[《我的 FPGA 开发工作流》](/2026/12/27/fpga-multi-agent-workflow/)里写了做 FPGA 网卡时怎么分工、怎么查漏跑的用例。

---

## 参考资料与延伸阅读

### 芯片公司的研发实践

1. [Reuters — Apple Eyes Using AI to Design Its Chips](https://www.reuters.com/business/apple-eyes-using-ai-design-its-chips-technology-executive-says-2025-06-18/)，2025 年 6 月。
2. [NVIDIA Research — ChipNeMo: Domain-Adapted LLMs for Chip Design](https://research.nvidia.com/publication/2023-10_chipnemo-domain-adapted-llms-chip-design)，2023 年 10 月。
3. [Intel — Static RTL Analysis for Pre-Silicon Security Validation](https://www.intel.com/content/www/us/en/security/security-practices/blogs/static-rtl-analysis-security-validation.html)，2025 年 8 月。
4. [Synopsys — Advances Agentic AI Chip Design with AMD and Microsoft](https://news.synopsys.com/2026-07-27-Synopsys-Advances-Agentic-AI-Chip-Design-with-AMD-and-Microsoft)，2026 年 7 月。

### EDA 厂商的 Agent 与 MCP 产品

5. [Siemens — Fuse EDA AI Agent](https://news.siemens.com/en-gb/siemens-fuse-eda-ai-agent/)，2026 年 3 月。
6. [Synopsys — Using AI to Debug More Quickly & Accurately](https://www.synopsys.com/blogs/chip-design/using-ai-to-debug-more-quickly-and-accurately.html)，包含 Verdi MCP Server 的明确说明。
7. [Cadence — ChipStack AI Super Agent](https://www.cadence.com/en_US/home/company/newsroom/press-releases/pr/2026/cadence-unleashes-chipstack-ai-super-agent-pioneering-a-new.html)，2026 年 2 月。
8. [Cadence — Fully Autonomous Virtual Engineer](https://www.cadence.com/en_US/home/company/newsroom/press-releases/pr/2026/cadence-unveils-industrys-first-fully-autonomous-virtual.html)，2026 年 6 月。
9. [Cadence — RTL Generation and Early PPA Optimization](https://newsroom.cadence.com/press-releases/press-release-details/2026/Cadence-Expands-ChipStack-AI-Super-Agent-with-a-New-Agent-for-RTL-Generation-and-Early-PPA-Optimization/default.aspx)，2026 年 9 月。
10. [NVIDIA — Optimizing Agent Reliability and Tool Calling Efficiency for Chip Design](https://developer.nvidia.com/blog/optimizing-agent-reliability-and-tool-calling-efficiency-for-chip-design-using-nvidia-nemo-gym)，2026 年 10 月 14 日。

### 官方 MCP、开源 EDA 与研究

11. [AMD — Ross Agentic AI Assistant](https://www.amd.com/en/products/software/ross-agentic-ai.html)。
12. [AMD — Ross 官方 GitHub 仓库](https://github.com/Xilinx/ross-ai-assistant)。
13. [AMD — Vivado MCP Tools Reference](https://github.com/Xilinx/ross-ai-assistant/blob/2026.9.1/docs/reference/vivado-mcp-tools.md)。
14. [AMD — Vivado MCP Server 配置文档](https://docs.amd.com/r/en-US/ug1400-vitis-embedded/Configuring-the-Vivado-MCP-Server)。
15. [The OpenROAD Project — OpenROAD-MCP](https://github.com/The-OpenROAD-Project/OpenROAD-MCP)。
16. [LibreLane — Open-Source ASIC Implementation Flow](https://github.com/librelane/librelane)。
17. [MCP4EDA — LLM-Powered MCP RTL-to-GDSII Automation](https://arxiv.org/abs/2507.19570)，2025 年预印本。
18. [Deng et al. — Can AI Agents Really Complete RTL-to-GDS?](https://arxiv.org/abs/2607.17528)，2026 年预印本。
19. [Model Context Protocol — Official Documentation](https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro)。
