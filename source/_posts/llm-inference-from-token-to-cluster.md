---
title: 大模型推理的执行机制与性能约束
date: 2026-11-08 13:00:00
lang: zh-CN
published: true
categories: Silicon & Circuits
tags:
  - 大模型推理
  - 计算机体系结构
  - GPU
  - RDMA
  - AI Infrastructure
etoc: true
toc:
  max_depth: 2
mathjax: true
description: 一条请求要等多久，八条一起跑能快多少，32k 上下文又要搬多少数据？用同一组假设算一遍解码、KV Cache 和跨机传输的开销。
---

{% note primary %}
按图 6 的假设算，只跑我这一条请求，每秒能出 137 个 token。凑齐八条一起跑，整台服务器每秒能出 766 个。再看我这条，只剩 96 个了。
{% endnote %}

<!-- more -->

{% raw %}
<style>
.post-body .inference-photo img{display:block;width:100%;max-width:100%;height:auto;border-radius:9px;filter:none;opacity:1;background:#fff}
.post-body .inference-photo>a{display:block;border:0}
.post-body .inference-article-widget{padding:1rem;max-width:100%;box-sizing:border-box}
.post-body .inference-article-widget>p{margin:.35rem 0 .85rem}
.post-body .inference-reference-list{padding-left:1.75rem;overflow-wrap:anywhere}
.post-body .inference-reference-list li{margin:.75rem 0;scroll-margin-top:5rem}
.post-body .inference-reference-list .reference-scope{display:block;font-size:.88em;color:var(--text-muted)}
@media(max-width:600px){.post-body .inference-article-widget{padding:.65rem}.post-body .inference-reference-list{padding-left:1.4rem}}
</style>
{% endraw %}

## 一、推理性能指标

原来每轮解码要等 7.31 毫秒，合批以后要等 10.45 毫秒。服务器一轮生成八个 token，我这条请求每轮还是只拿到一个。

假设跑一个 80 亿参数的稠密模型，八条请求共用一份 4 GB 的权重，每步只读一遍。每条请求还缓存了前 2048 个 token 的键和值（KV），这部分得分开读。按[第四节的配置](#KV-Cache-占用的估算方法)，每条要读 256 MiB 的 KV Cache，八条加起来就有 2 GiB。按 600 GB/s 的有效带宽算，多读七份要花约 3.13 毫秒。

想看自己这条请求为什么慢了，可以直接去[图 6 下方调批量](#批处理中的权重复用)，再看[投机解码能省几步](#加速比估算)和[怎么测排队时间](#测试负载设计)。

如果关心显存够不够，沿着这份 KV 算下去，单条缓存长度加到 8192 就占 1 GiB，加到 32768 就占 4 GiB。[换一台机器接着生成](#PD-分离中的-KV-传输成本)，这 4 GiB 还得想办法运过去。

上面算的都是已经开始输出以后的速度。聊天窗口里还有一段等待，从发送请求到首个 token 出现，叫首 token 延迟（time to first token，TTFT），排队的时间也算在内。此后相邻两个 token 之间隔了多久，叫 token 间延迟（inter-token latency，ITL）。<sup><a href="#ref-1" aria-label="参考资料 1">[1]</a></sup>

另举个例子。首 token 用了 0.8 秒，随后每隔 20 毫秒输出一个 token。一共输出 256 个，首个已经算在那 0.8 秒里，往后只等 255 个间隔。

{% raw %}<div>$$
T_{\mathrm{response}}\approx 0.8+(256-1)\times0.020=5.90\ \mathrm{s}
$$</div>{% endraw %}

下文用 TPOT（time per output token）表示单条回答从首个到末个输出 token 的平均间隔。这一条的 TPOT 是 5.10 秒除以 255，得到 20 毫秒，换算成速率是 50 token/s。把首 token 的等待也算进去，端到端速率就成了 256 ÷ 5.90 ≈ 43.4 token/s。同样写着 TPS（tokens per second），计时起点一换，数字就变了。

| 指标 | 回答的问题 | 容易漏掉什么 |
| --- | --- | --- |
| TTFT | 用户多久看到第一个 token？ | 排队、输入预处理和 prefill 都可能在里面 |
| ITL / TPOT | 开始输出后，平均或每一步要等多久？ | 平均 TPOT 会掩盖中途停顿和长尾 |
| 单请求输出 TPS | 一条回答生成得多快？ | 通常不等于端到端速率 |
| 总输出 TPS | 一段墙钟时间内，所有请求共输出多少 token？ | 吞吐增加时，单个用户可能更慢 |
| 满足时延目标的有效吞吐 | 有多少工作在约定的 TTFT、ITL 等限制内完成？ | 超时、失败和排队过久的工作不能当成同样有用的产出 |
| Agent 任务完成时间 | 修改代码、检索或分析这件事何时做完？ | 多轮模型调用、工具执行、重试和验收 |

下文的“总吞吐”，统一按同一时间窗口内所有请求的输出 token 总数除以墙钟时间计算，输入 TPS 另计。跨模型时，tokenizer 对同一句话的切分也会不同，因此还要比较相同任务的完成时间。至于服务系统的 goodput，只有附上时延目标与成功判定条件，数字才有明确含义。<sup><a href="#ref-2" aria-label="参考资料 2">[2]</a></sup>

## 二、自回归推理过程

### 输入编码与聊天模板

运行模型需要权重、网络结构、tokenizer、特殊 token 和聊天模板。界面中的角色、工具定义、历史消息都要按这个格式变成输入序列。同一段文字换一种聊天模板，送进模型的输入就可能不同，回答和缓存复用也会受影响。<sup><a href="#ref-3" aria-label="参考资料 3">[3]</a></sup>

一个 token 可能是常见词、词根、汉字，也可能是字节片段，长度并不固定。Tokenizer 把输入编码成 token ID，embedding 再按 ID 查表得到向量。在常见的 decoder-only Transformer 中，这些向量经过多层 attention、前馈网络、归一化与残差连接，最后变成词表里各个候选 token 的 logits。<sup><a href="#ref-4" aria-label="参考资料 4">[4]</a></sup>

Logits 是尚未归一化的候选分数。采样器按温度、top-p 等规则选出下一个 token，贪心解码则直接选择分数最高的候选。选出的 token 随即成为下一步的输入。

常规自回归解码因此有一条串行依赖：上一步选词结束，下一步的输入 token 才能确定。增加 GPU 可以加快其中的计算，却不会自动给出后面 100 个未知 token。

{% visual_svg inference/fig01_request %}
图 1｜常见自回归请求的执行过程。Prefill 处理已知提示，最后一个位置的 logits 可以直接产生第一个输出 token；之后进入 decode 循环。图中没有按时间比例绘制。
{% endvisual_svg %}

### Prefill 与 Decode 的计算差异

Prefill，通常译作预填充，处理的是整段已知提示。即使有数千个 token，它们的值也都已经确定，同一层便能把许多位置合在一起计算，形成较大的矩阵乘法。因果掩码仍然生效，每个位置只能关注自己和更早的位置。

到了 decode，单条序列每步只增加一个新位置，线性层更接近矩阵乘向量。权重没有变，一次可处理的 token 却少了很多，硬件需要应付的计算形状随之改变。<sup><a href="#ref-5" aria-label="参考资料 5">[5]</a></sup>

用伪代码写出生成循环，先省略设备调度。

~~~python
prompt_ids = tokenizer(chat_template(messages, tools))
logits, cache = model.prefill(prompt_ids)

for step in range(max_new_tokens):
    token = sample(logits, temperature, top_p)
    if is_stop_token(token):
        break
    emit(token)
    if step + 1 < max_new_tokens:
        logits, cache = model.decode_one(token, cache)
~~~

### KV Cache 的缓存机制

Attention 把当前位置的 query（Q）与历史位置的 key（K）匹配，再按得到的权重汇总 value（V）。单个头的核心形式是：

{% raw %}<div>$$
\operatorname{Attention}(Q,K,V)
=\operatorname{softmax}\!\left(\frac{QK^\mathsf{T}}{\sqrt{d_h}}+M\right)V
$$</div>{% endraw %}

<code>d_h</code> 表示注意力头维度，<code>M</code> 表示掩码。在因果模型里，追加新 token 不会改变已经处理过的历史位置，因此各层的历史 K、V 可以保留下来，供下一步直接读取。这些状态就是 KV Cache。<sup><a href="#ref-6" aria-label="参考资料 6">[6]</a></sup>

有了 KV Cache，模型不必对旧位置重新执行网络、重新生成 K、V。新位置仍要完成投影和前馈计算，并读取所需的历史 K、V。上下文越长，需要保留和访问的状态就越多；省下重复计算的同时，每条活跃序列也在持续占用内存。

权重通常供多个请求共用，KV 则跟着各自的序列变化。只有前缀完全相同，请求之间才有进一步共享缓存的机会。

## 三、模型结构

### 稠密模型与 MoE 的参数访问

稠密模型的主要层对各个 token 使用同一组权重。一个 <code>d × h</code> 的线性层，按乘加计两次浮点运算，处理单个 token 约需 <code>2dh</code> 次运算。权重规模增加，通常既增加存储和读取量，也增加线性计算量。

混合专家模型（mixture of experts，MoE）通常把部分前馈层换成一组专家，由 router 为每个 token 选少数几个执行。Attention、路由器和某些共享专家仍然参与计算。于是，模型总共存了多少参数，与当前 token 用了多少参数，可以相差很大。DeepSeek-V3 的公开报告给出 671B 总参数、每 token 约 37B 激活参数；B 表示十亿。<sup><a href="#ref-7" aria-label="参考资料 7">[7]</a></sup>

下一个 token 可能访问另一组专家。估算单个 token 的计算量，可以从 37B 激活参数入手。算所有权重占多少空间，要用 671B。按理想的 4 bit 打包，原始权重约为 335.5 GB，还得另算量化元数据、未量化部分和运行空间。若有些专家没有常驻内存或显存，选中它们时还要等权重加载。

即使激活参数相近，MoE 与稠密模型的时延也可能不同。专家矩阵的大小会影响执行效率，路由需要时间，负载可能不均，专家所在 GPU 之间还可能需要通信。

{% visual_svg inference/fig02_moe_coverage %}
图 2｜假设一层有 E=64 个路由专家，每个 token 均匀选出 k=8 个不同的专家，各 token 独立选择。整批 B 个 token 预计会用到 E × [1−(1−k/E)<sup>B</sup>] 个专家。一个 token 用 8 个，八个 token 合起来平均能碰到约 42 个。这里用的是假想配置，实际路由可能集中在少数专家上。
{% endvisual_svg %}

批量增大后，命中同一专家的 token 可以复用权重读取，但新增 token 也会把更多专家带进这一轮计算。MoE 能复用多少权重，要结合整批 token 的路由来看，不能照搬稠密模型的批量收益。

### 模型分类

一个模型完全可以在前馈层用 MoE，在处理历史的层里混用 attention 和状态空间结构。看模型名称时，我会把下面几个问题拆开。

| 分类轴 | 典型选择 | 对推理的直接影响 |
| --- | --- | --- |
| 哪些前馈参数参与当前 token | 稠密、MoE | 每 token 运算量、专家权重访问、路由与跨卡通信 |
| 怎样保存和访问序列历史 | Attention、状态空间或循环结构、二者混合 | KV 或循环状态的大小，长上下文的访存与计算 |
| 怎样生成完整输出 | 自回归、扩散式或其他迭代生成 | 串行依赖、每轮可处理的位置、停止条件 |
| 接受什么输入、产生什么输出 | 纯文本、多模态 | 图像/音频编码、输入长度、额外模型与流水线 |

在 attention 内部，多头注意力（multi-head attention，MHA）通常为每个查询头配置对应的 K、V 头。多查询注意力（multi-query attention，MQA）让查询头共享一组 K、V；分组查询注意力（grouped-query attention，GQA）处在两者之间。MQA 和 GQA 减少了需要保存、读取的 K、V 头数，但模型结构必须事先支持这种共享，部署时无法随意删头。<sup><a href="#ref-8" aria-label="参考资料 8">[8]</a></sup><sup><a href="#ref-9" aria-label="参考资料 9">[9]</a></sup>

{% raw %}
<figure class="v-figure inference-photo">
<a href="./images/gqa-original-fig2.png" target="_blank" rel="noopener" aria-label="打开原图：GQA 原论文 Figure 2：MHA、GQA 与 MQA 的查询头和 K/V 头共享方式。"><img src="./images/gqa-original-fig2.png" alt="GQA 原论文 Figure 2：MHA、GQA 与 MQA 的查询头和 K/V 头共享方式。" width="1389" height="540" loading="lazy" decoding="async"></a>
<figcaption class="v-caption">图 3｜原论文对 MHA、GQA 与 MQA 的结构对比。查询头共享的 K、V 头越少，通常需要保存和读取的 KV 越少。<br>来源：<a href="https://arxiv.org/abs/2305.13245v3" target="_blank" rel="noopener">Ainslie et al.，GQA，Figure 2，arXiv:2305.13245v3</a>。<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0；从原论文裁切，未改图中文字。</a></figcaption>
</figure>
{% endraw %}

多头潜在注意力（multi-head latent attention，MLA）使用压缩的潜在表示，缓存形态与普通 GQA 不同。估算 MLA 的内存，应看具体模型和运行时保存了什么；下一节的普通 K、V 公式不能直接套用。<sup><a href="#ref-10" aria-label="参考资料 10">[10]</a></sup>

Mamba 等状态空间模型沿序列更新状态，无需按完整 attention 的方式保存所有历史 token 的 K、V。混合模型则可能只在部分层使用 attention，需要把各类层的状态分开计算，再加总。扩散语言模型通过多轮更新位置来生成序列，也不完全符合“每轮追加一个 token”的 decode 过程。后面的算例都用自回归 Transformer。<sup><a href="#ref-11" aria-label="参考资料 11">[11]</a></sup><sup><a href="#ref-12" aria-label="参考资料 12">[12]</a></sup>

## 四、推理内存占用

### 权重存储与运行时开销

运行时除了权重，还需要 KV、激活和工作区，以及框架本身占用的空间：

{% raw %}<div>$$
M_{\mathrm{total}}
=M_{\mathrm{weights}}+M_{\mathrm{KV}}
+M_{\mathrm{activations/workspace}}+M_{\mathrm{runtime}}
$$</div>{% endraw %}

运行时开销包括分配器额外保留的空间、计算图和通信缓冲区等，能复用多少取决于框架与配置。留给模型的可用内存，还需扣除系统和其它进程的占用。

原始权重的存储量可以用参数个数 <code>P</code> 乘以每参数字节数 <code>b_w</code> 估算。对一个 8B 参数的假想模型，16 bit 约需 16 GB，8 bit 约需 8 GB，4 bit 约需 4 GB。实际量化文件还有 scale、分组信息，以及保留高精度的张量，大小通常会偏离这个理想值。<sup><a href="#ref-13" aria-label="参考资料 13">[13]</a></sup><sup><a href="#ref-14" aria-label="参考资料 14">[14]</a></sup>

本文 GB 为 10<sup>9</sup> 字节，GiB 为 2<sup>30</sup> 字节，4 GB 约为 3.73 GiB。硬件标称容量、操作系统显示单位和模型文件大小若混用这些单位，临近容量上限时就容易误判。

### KV Cache 占用的估算方法

对使用常规 K、V 缓存的全注意力层，假设每条序列长度相同、各层结构相同，缓存占用为：

{% raw %}<div>$$
M_{\mathrm{KV}}=2\,L\,B\,S\,H_{\mathrm{KV}}\,d_h\,b_{\mathrm{KV}}
$$</div>{% endraw %}

最前面的 2 对应 K 和 V 两份数据。<code>L</code> 为层数，<code>B</code> 为活跃序列数，<code>S</code> 为已缓存的 token 数；<code>H_KV</code> 是 K、V 头数，<code>d_h</code> 是头维度，<code>b_KV</code> 是每个缓存元素的字节数。请求长度不同时，把 <code>B × S</code> 换成各序列缓存长度之和。<sup><a href="#ref-6" aria-label="参考资料 6">[6]</a></sup><sup><a href="#ref-9" aria-label="参考资料 9">[9]</a></sup>

后面的计算统一使用这个配置：32 层、8 个 K、V 头、头维度 128，K、V 均为 BF16，每元素 2 字节。单条序列缓存 8192 个 token 时：

{% raw %}<div>$$
2\times32\times1\times8192\times8\times128\times2
=1{,}073{,}741{,}824\ \mathrm{Byte}=1\ \mathrm{GiB}
$$</div>{% endraw %}

每多存一个 token，就多占 128 KiB。单条序列到 32768 个 token，要占 4 GiB。换成 16 条各 8192 个 token 的序列，则要占 16 GiB。哪怕把模型权重从 16 bit 压到 4 bit，只要 K、V 仍用 BF16，这 16 GiB 就一点也没省。

{% visual_svg inference/fig03_kv_memory %}
图 4｜固定 32 层、每头 128 维。用 8 个 K/V 头时，单条序列存到 32k 个 token 需要 4 GiB。两轴均为对数刻度，k 代表 1024。曲线为单序列、BF16 K/V 的公式结果，未计分配器、填充和工作区，不适用于 MLA 的压缩缓存。
{% endvisual_svg %}

“支持 128k”说明模型允许处理的上下文范围，16 条 128k 请求能否同时驻留，则要重新计算内存。滑动窗口 attention、前缀共享、缓存量化和淘汰策略都可能改变实际占用，前提是模型结构或运行时支持。

### 量化的存储、计算与精度影响

W4A16 表示权重为 4 bit、激活为 16 bit。GPU 实际做几位乘法？内核可能先把打包权重还原到更高精度，也可能利用硬件的低精度矩阵单元；分组、重排和 scale 的处理各不相同。小批量时，少读权重可能带来收益，换一种负载，反量化和格式转换也可能把收益抵消。<sup><a href="#ref-13" aria-label="参考资料 13">[13]</a></sup><sup><a href="#ref-15" aria-label="参考资料 15">[15]</a></sup>

KV 量化直接减少缓存体积和读取流量，需要 attention 内核配合。它引入的误差也要放到具体上下文和任务中检查，KIVI 等工作研究的正是这部分问题。<sup><a href="#ref-16" aria-label="参考资料 16">[16]</a></sup>

要看压缩后损失多少效果，写代码可以跑测试，调工具可以看参数格式和调用成功率。长对话还得单独测，把同一段材料放在不同位置，看看模型还能不能找对。比较速度时也要固定量化方案和实际精度路径。

## 五、计算与访存瓶颈

### 单步解码的工作量

用 <code>P_linear</code> 表示当前 token 实际经过的线性矩阵权重规模，乘加按两次 FLOP 计，这部分约需 <code>2P_linear</code> FLOP。在线性权重占主要部分的稠密模型中，常以总参数量 <code>P</code> 近似，写成 <code>2P</code>。Embedding 查表不能按整张表的矩阵乘法计数；词表输出投影如果已经包含在内，也不应重复相加。Attention 中的 QKᵀ、对 V 的加权汇总，以及 softmax 等工作仍要另算。

模型权重若远大于片上缓存，序列每推进一步，各层就要从主存或显存读取大量权重，再送到计算单元附近。KV Cache 保存的是历史 K、V，这一轮权重搬运仍然需要发生。

只考虑权重读取，时间下界为：

{% raw %}<div>$$
t_{\mathrm{weight}}\geq\frac{W_{\mathrm{read}}}{\mathrm{BW}_{\mathrm{effective}}}
$$</div>{% endraw %}

每步读取 4 GB 权重，有效带宽假设为 600 GB/s，光是搬运就约需 6.67 毫秒。哪怕算力翻倍，搬运这一项仍然要花这么久。暂时忽略 KV、激活、算子和调度，最多约 150 步/s。

### Roofline 分析

算术强度（operational intensity）<code>I</code> 是完成的运算数除以搬运的字节数。简化 Roofline 模型给出：

{% raw %}<div>$$
\mathrm{Performance}\leq
\min\left(C,\ \mathrm{BW}\times I\right)
$$</div>{% endraw %}

<code>C</code> 表示当前精度和计算路径的算力上限。算术强度低时，数据供给跟不上计算，带宽限制更紧；每搬一个字节能做的运算足够多时，限制才逐渐转向算力。这也接上了上一篇[矩阵乘法文章](/2026/11/03/gemm-languages-to-architecture/)讨论的数据复用。<sup><a href="#ref-17" aria-label="参考资料 17">[17]</a></sup><sup><a href="#ref-18" aria-label="参考资料 18">[18]</a></sup>

对于一个足够大的线性层，暂时忽略激活读写，B 个 token 共用一遍权重时：

{% raw %}<div>$$
I\approx\frac{2BP}{Pb_w}=\frac{2B}{b_w}
$$</div>{% endraw %}

Prefill 把大量已知 token 一起处理，decode 则可以把多条请求合批。两者都能让同一份权重用于更多 token，提高每个搬运字节对应的运算量。

{% visual_svg inference/fig04_roofline %}
图 5｜假设有效带宽为 600 GB/s、有效算力为 80 TFLOP/s，标记点按理想 4 bit 权重的 I≈4B 计算。横纵轴均为对数刻度。这里只算线性层的权重复用，省略 KV、激活流量和反量化成本。
{% endvisual_svg %}

长提示的 prefill 容易把算力用满，低批量 decode 更容易先用满带宽。换成短提示、小模型，光是启动内核就可能占掉大半时间。上下文拉长以后，decode 要多读 KV，prefill 还要多算 attention、多留工作区。<sup><a href="#ref-5" aria-label="参考资料 5">[5]</a></sup><sup><a href="#ref-19" aria-label="参考资料 19">[19]</a></sup>

### 内存架构与 Offload 的访问开销

数据放在哪里，决定了计算设备要经过哪条通路访问它。

独立 GPU 通过自己的显存控制器访问本地 GDDR 或 HBM，访问 CPU 内存则可能经过 PCIe 等链路。模型的一部分放在 CPU 内存里，也有不同的执行方式：可以由 CPU 计算相应层或专家，也可以把权重搬到 GPU 再计算。前一种方式要看 CPU 算力和内存带宽，后一种要计入跨设备传输，两者还可能有同步等待。容量增加后，访问成本仍取决于这条路径。<sup><a href="#ref-20" aria-label="参考资料 20">[20]</a></sup><sup><a href="#ref-21" aria-label="参考资料 21">[21]</a></sup>

Apple Silicon、Strix Halo 和 DGX Spark 都采用 CPU、GPU 共享内存的设计，互联、缓存一致性、可分配容量和软件实现却各不相同。共享物理内存可以减少一些显式复制，访问内存、管理缓存和同步仍有成本。与独立显卡比较时，需要同时列出容量、带宽、相应精度的有效算力和内核支持。<sup><a href="#ref-22" aria-label="参考资料 22">[22]</a></sup><sup><a href="#ref-23" aria-label="参考资料 23">[23]</a></sup><sup><a href="#ref-24" aria-label="参考资料 24">[24]</a></sup>

容量先决定模型能否驻留。模型已经完整放入内存后，单纯增加容量不会自动提高生成速度；更大的空间要用于更长上下文、更大批量或更大模型，才会改变实际负载。

## 六、批处理的吞吐与延迟

### 批处理中的权重复用

一条请求执行 <code>y = xW</code>。把八条请求的输入向量堆成矩阵 <code>X</code>，就可以一起计算 <code>Y = XW</code>。这些请求共用权重 W，既不用存八份权重，也给内核提供了更多并行工作。

八条请求合起来，只要耗时不到原来的八倍，总 TPS 就会上升。单条请求的速度则由每一步耗时决定。

继续用开头假设的 8B 稠密模型。下面的时间公式里，W 记每步要读的权重字节数，取 4 GB。每 token 做 16 GFLOP 线性计算，假设有效带宽为 600 GB/s，有效算力为 80 TFLOP/s。KV 仍使用 32 层、8 个 K、V 头、128 维、BF16 的配置。

{% raw %}<div>$$
t_{\mathrm{step}}=
\max\left(
\frac{W+B\,M_{\mathrm{KV,seq}}}{\mathrm{BW}},
\frac{B\,F_{\mathrm{linear}}}{C}
\right)+t_0
$$</div>{% endraw %}

这个模型假设每步读一遍权重和各序列所需的 KV，计算与访存理想重叠，另加固定开销 <code>t₀=0.2 ms</code>。Attention FLOPs、排队、prefill 干扰、反量化和通信都没有计入。

{% visual_svg inference/fig05_batching %}
图 6｜横轴为同时解码的序列数 B。左边用 B 除以每步耗时，右边用 1 除以同一个数。上下文越长，KV 读取越早限制总吞吐。两图均按公式计算，假设内存足够。
{% endvisual_svg %}

开头算例中，B 从 1 变到 8，线性计算时间从 0.2 毫秒涨到 1.6 毫秒。两次都是访存更慢，分别约为 7.114 和 10.246 毫秒。加上固定的 0.2 毫秒，每步就要等 7.314 和 10.446 毫秒，相差约 3.13 毫秒。

{% raw %}
<div class="v-figure inference-article-widget">
<p><strong>交互：批量大小与生成吞吐</strong></p>
<p>让缓存长度 S 保持在 2048。把活跃解码序列数 B 从默认的 16 改成 1，再改成 8，对照总吞吐和单条速率。接着把 S 缩到 128，试试 B=38 和 B=39，哪一次线性计算比访存慢？</p>
<iframe src="./interactive/inference-lab.html?tab=batch" title="交互：批量大小与生成吞吐" data-inference-lab="true" data-initial-tab="batch" width="100%" height="1080" loading="lazy" sandbox="allow-scripts" style="display:block;width:100%;border:0;border-radius:10px"></iframe>
<p class="v-caption"><a href="./interactive/inference-lab.html?tab=batch" target="_blank" rel="noopener">单独打开交互页面</a>。若阅读器禁用交互，正文的公式、静态图和算例仍可独立阅读。</p>
</div>
{% endraw %}

S = 128 时，每多一条请求只多读 16 MiB 的 KV，大约花 0.028 毫秒，线性计算却要多花 0.2 毫秒。到第 39 条，计算要 7.80 毫秒，刚刚超过访存的 7.76 毫秒。

### 并发数与活跃批量的区别

并发数统计同时存在于系统中的请求，当前 decode batch 则只包括这一步交给 GPU 的活跃序列。其它请求可能在排队或处理输入，客户端的工作还可能停在工具等待阶段。所以客户端并发为 100，不代表每个算子都处理了 100 条序列。

静态批处理通常先凑齐一批，再运行到某个边界，短回答结束后空出来的位置未必能立即利用。连续批处理（continuous batching）按迭代调度，请求完成就退出，新请求随后进入。Orca 的迭代级调度，以及后续服务引擎的改进，处理的正是不同长度请求如何共享执行资源的问题。<sup><a href="#ref-25" aria-label="参考资料 25">[25]</a></sup>

批量继续增大，KV 占用和历史读取会增加，计算也会饱和。队列积压还会拖长 TTFT；总 TPS 更高，满足时延要求的 goodput 反而可能下降。交互服务要在用户能接受的等待范围内选工作点，离线批处理可以更偏向吞吐。<sup><a href="#ref-2" aria-label="参考资料 2">[2]</a></sup>

## 七、推理框架的优化机制

同一组权重可以调用不同内核，请求也可以逐条执行或连续合批。框架怎样安排算子、内存、调度和通信，决定了这些选择最终花多少时间。

### 算子内核优化

矩阵尺寸、数据布局、dtype、量化格式和设备架构，都会影响内核选择。Python 层写出的同一个运算，底层执行路径可能不同。

Prefill 的大矩阵乘法更适合发挥矩阵计算单元的能力；低批量 decode 则可能更依赖权重读取、反量化和小矩阵内核。归一化、逐元素运算或量化操作若能融合执行，就能减少中间结果写回显存的次数，也减少内核启动。

计算图捕获和编译可以进一步降低 CPU 每步重复派发的开销。收益取决于动态形状怎样处理、捕获范围多大，以及额外占用多少内存。<sup><a href="#ref-26" aria-label="参考资料 26">[26]</a></sup><sup><a href="#ref-27" aria-label="参考资料 27">[27]</a></sup>

朴素 attention 可能把很大的中间注意力矩阵写入显存，再读回来继续处理。FlashAttention 用分块和在线 softmax 等方法，把更多中间处理留在片上，减少高带宽内存（HBM）与片上存储之间的搬运。它保留原有 attention 计算和注意力连接，不过浮点运算顺序改变后，结果未必逐位一致。<sup><a href="#ref-28" aria-label="参考资料 28">[28]</a></sup>

{% visual_svg inference/fig10_attention_io %}
图 7｜处理长度为 N 的提示时，上面一路把 N × N 的中间矩阵写回显存再读出。下面一路分块计算，在片上更新 softmax 统计量和局部输出，省掉大矩阵的这趟往返。
{% endvisual_svg %}

长上下文 decode 又是另一种形状：query 很短，历史 K、V 很长。Flash-Decoding 等方法沿历史序列维度并行，再归并局部结果，提高设备利用率。框架即使列出了 FlashAttention 支持，也仍要确认当前模型、精度和上下文形状实际调用了什么内核。<sup><a href="#ref-19" aria-label="参考资料 19">[19]</a></sup>

### KV 分页与前缀缓存

输出长度事先未知，若给每条序列预留大片连续 KV 空间，未用区域和外部碎片会挤占显存，限制批量。vLLM 的 PagedAttention 把逻辑连续的 KV 映射到多个物理块，按需分配，由 attention 内核通过块映射读取。<sup><a href="#ref-29" aria-label="参考资料 29">[29]</a></sup>

{% visual_svg inference/fig11_paged_kv %}
图 8｜请求 A 的三个逻辑块分散在物理槽 5、1、7。再写满一块时，可以接着分配槽 2，给 A 的块表添一项就行。分页省的是预留和碎片占掉的空间，每个 KV 元素还是原来的大小。
{% endvisual_svg %}

如果多个请求共享一段系统提示或文档，前缀缓存可以复用已经算过的部分，省去重复 prefill。SGLang 的 RadixAttention 用树管理可复用前缀，其它服务系统也有各自的缓存机制。能否命中取决于实际 token 和相关模型配置，语义相似不足以支持复用。<sup><a href="#ref-30" aria-label="参考资料 30">[30]</a></sup><sup><a href="#ref-31" aria-label="参考资料 31">[31]</a></sup>

比如两条请求共用开头的 8192 个 token。第二条命中缓存，省下了这 8192 个位置的 prefill。到了全注意力的 decode，这 8192 个位置的 K、V 还得读。

### 请求调度

一条长提示连续占用 GPU 时，正在输出的请求可能停顿。Chunked prefill 把它拆成较小的处理块，让调度器穿插 decode。提示内容没有减少，变化的是请求之间怎样争用设备；块大小和每步 token 预算因此会同时影响 TTFT、ITL 与总吞吐。<sup><a href="#ref-32" aria-label="参考资料 32">[32]</a></sup>

Tokenizer、请求解析、输出拼接、日志和网络发送也会占用时间，采样与约束检查同样可能进入关键路径。模型很小或 GPU 很快时，CPU 端的工作更容易成为瓶颈。即使“GPU 利用率 100%”，设备也可能主要在访存或执行低效内核，未必用满了矩阵计算能力。

| 层次 | 典型优化 | 主要改善什么 | 需要观察的代价 |
| --- | --- | --- | --- |
| 算子 | 高效 GEMM、attention、量化内核、算子融合 | 设备执行时间、访存量、启动次数 | 是否支持当前架构、形状和格式 |
| 执行 | 计算图、编译、异步派发 | CPU 派发与同步开销 | 动态形状处理、图缓存和额外占用 |
| KV 管理 | 分页、前缀共享、缓存量化 | 内存浪费、重复 prefill、缓存流量 | 命中率、元数据、精度与内核支持 |
| 调度 | 连续批处理、chunked prefill | 设备利用率、请求间干扰 | TTFT、ITL、排队与公平性 |
| 分布式 | 合适的并行切分、通信重叠 | 多设备利用率、可承载模型大小 | 通信量、同步、负载不均 |

假如框架 A 命中了前缀缓存，B 每次重新处理同一段长提示，A 测出来的耗时只有 B 的一半。要知道省下来的时间有多少来自 GPU 内核，先把缓存条件对齐，再跑一遍。[文后列了几个框架各自要核对的配置](#常见推理框架对比)。

{% raw %}
<a class="glass-pill" href="https://arxiv.org/abs/2205.14135" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> FlashAttention 原论文</a>
<a class="glass-pill" href="https://arxiv.org/abs/2309.06180" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> PagedAttention / vLLM 原论文</a>
{% endraw %}

## 八、投机解码

### 草稿生成与批量验证

草稿模型先以较低成本提出一串候选 token，目标模型再一次验证多个位置。前面的候选连续通过，就可以一起提交；到了首个拒绝的位置，算法纠正这一 token，并舍弃后续草稿。<sup><a href="#ref-36" aria-label="参考资料 36">[36]</a></sup><sup><a href="#ref-37" aria-label="参考资料 37">[37]</a></sup>

验证时，候选已经给定，目标模型可以像 prefill 那样处理这些已知位置，用因果掩码维持依赖关系。它把若干次低利用率调用合成了更大的调用，也做了更多计算。

{% raw %}
<figure class="v-figure inference-photo">
<a href="./images/speculative-original-fig1.png" target="_blank" rel="noopener" aria-label="打开原图：投机解码原论文 Figure 1：候选 token 的接受、拒绝和纠正过程。"><img src="./images/speculative-original-fig1.png" alt="投机解码原论文 Figure 1：候选 token 的接受、拒绝和纠正过程。" width="1488" height="603" loading="lazy" decoding="async"></a>
<figcaption class="v-caption">图 9｜原论文的投机解码示意。草稿候选依次通过接受判定；首次拒绝后校正，并丢弃该处之后的草稿。图中颜色标记保留原文。<br>来源：<a href="https://arxiv.org/abs/2211.17192v2" target="_blank" rel="noopener">Leviathan、Kalman、Matias，Fast Inference from Transformers via Speculative Decoding，Figure 1</a>。<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0；从原论文裁切，未改图中文字。</a></figcaption>
</figure>
{% endraw %}

与多用户合批一样，投机解码让一次权重读取服务更多位置。省下的目标模型调用，需要补偿草稿生成、验证、接受判定和缓存提交或回滚的成本。

### 目标分布校正

经典精确投机采样通过接受与拒绝校正，保持目标模型的分布。设 p 为目标分布、q 为草稿分布：两者必须对应同一已接受前缀、同一 token 空间，并且是包含各自温度与过滤操作后的实际归一化采样分布。对 q 提出的候选 x，接受概率为：

{% raw %}<div>$$
a(x)=\min\!\left(1,\frac{p(x)}{q(x)}\right)
$$</div>{% endraw %}

拒绝时，从归一化的正残差 <code>max(p−q, 0)</code> 中采样。若全部接受，就从目标模型的下一位置分布再采样一个 token。<sup><a href="#ref-36" aria-label="参考资料 36">[36]</a></sup>

分布相同，具体样本仍然可以不同。即便使用同一个随机种子，随机数消耗顺序和不同形状下的浮点计算次序也可能改变文本。验证贪心解码，要看目标模型的选词路径；验证随机采样，要看分布。若工程上还要求逐位或逐字节复现，就得单独检查这一条件。

### 加速比估算

若草稿长度为 K，并假设在前面候选已通过的条件下，每个候选都以相同概率 α 通过，忽略提前结束，那么每轮期望提交的 token 数为：

{% raw %}<div>$$
\mathbb{E}[N]=1+\alpha+\alpha^2+\cdots+\alpha^K
$$</div>{% endraw %}

这里的 1 对应拒绝后的纠正 token，或全部接受后的额外 token。一轮串行草稿与验证耗时为 <code>K·t_d + t_v(K)</code>，以普通目标模型一步耗时 <code>t_target</code> 为基线，加速比估算为：

{% raw %}<div>$$
\mathrm{Speedup}\approx
\frac{\mathbb{E}[N]\;t_{\mathrm{target}}}
{K\,t_d+t_v(K)}
$$</div>{% endraw %}

{% visual_svg inference/fig06_speculation %}
图 10｜假设目标模型普通一步用 10 ms，草稿每 token 用 0.8 ms，验证 K 个候选用 10+0.4K ms。横轴为恒定的条件接受概率 α。纵轴为按上式估算的加速比，低于 1 倍表示比普通解码慢。
{% endvisual_svg %}

看图 10 中 α=0.5 的位置。草稿长度为 2，每轮平均提交 1.75 个 token，用时 12.4 毫秒。按普通解码每个 token 花 10 毫秒算，加速比约为 17.5 ÷ 12.4 ≈ 1.41。把草稿加长到 12 个，每轮平均仍不足两个 token，耗时却涨到了 24.4 毫秒，比普通解码还慢。

后面的 token 只有在前面全部通过时才能提交。草稿模型本身也占用显存、带宽或另一台设备。服务器若已靠合批把 GPU 用满，验证草稿还会跟其他请求争算力。

候选也可以来自 EAGLE 系列、模型附带的多 token 预测机制，或提示中可复用的片段，而非独立的小语言模型。这些方法改变草稿的成本与准确性，是否保持目标分布仍取决于验证和采样实现。比较时应记录每轮提交的 token 数、草稿与验证各自耗时，以及额外内存。<sup><a href="#ref-38" aria-label="参考资料 38">[38]</a></sup><sup><a href="#ref-7" aria-label="参考资料 7">[7]</a></sup>

## 九、推理硬件的内存系统

拿搭载 M4 的 MacBook Air 和 RTX 5070 Ti 笔记本作比较，假设同一个模型的权重、工作区和 KV 加起来要占 14 GiB。后者的 12 GB 显存已经装不下。前者如果选了 24 GB 统一内存，还得扣掉系统和其他程序的占用，才知道能留多少给模型。[各款机器的容量和带宽列在文后](#代表平台的硬件规格)。

{% raw %}
<figure class="v-figure inference-photo">
<a href="./images/macbook-air-m4-official.jpg" target="_blank" rel="noopener" aria-label="打开原图：Apple 官方展示的天蓝色 MacBook Air M4。"><img src="./images/macbook-air-m4-official.jpg" alt="Apple 官方展示的天蓝色 MacBook Air M4。" width="980" height="551" loading="lazy" decoding="async"></a>
<figcaption class="v-caption">图 11｜MacBook Air M4 官方产品图。本文对应基础 M4 的内存规格，高端 Mac 的带宽和容量另列。<br>来源：<a href="https://www.apple.com/newsroom/2025/03/apple-introduces-the-new-macbook-air-with-the-m4-chip-and-a-sky-blue-color/" target="_blank" rel="noopener">Apple Newsroom</a>。© Apple。</figcaption>
</figure>
{% endraw %}

若同一个量化模型、同样的上下文在两边都能完整驻留，差距主要来自带宽、算子和软件实现。若一边要大量 offload，另一边仍能驻留，比较里就多了 CPU 执行或跨设备搬运的成本。

### Strix Halo 与 DGX Spark 的架构差异

Strix Halo 的 Max+ 395 配备 Radeon 8060S 集成 GPU 和较宽的 LPDDR5x 接口，另有 NPU。若 LLM 实际跑在 Radeon GPU 后端，NPU 的 TOPS 就不能解释它的解码速度。ROCm、Vulkan 或其它执行路径能否使用，也要核对具体系统的支持情况。<sup><a href="#ref-24" aria-label="参考资料 24">[24]</a></sup><sup><a href="#ref-45" aria-label="参考资料 45">[45]</a></sup>

{% raw %}
<figure class="v-figure inference-photo">
<a href="./images/ryzen-ai-halo-395-official.jpg" target="_blank" rel="noopener" aria-label="打开原图：AMD Ryzen AI Halo 开发平台，正面机箱印有 AMD 标识。"><img src="./images/ryzen-ai-halo-395-official.jpg" alt="AMD Ryzen AI Halo 开发平台，正面机箱印有 AMD 标识。" width="1200" height="675" loading="lazy" decoding="async"></a>
<figcaption class="v-caption">图 12｜AMD Ryzen AI Halo 开发平台官方产品图，搭载 Ryzen AI Max+ 395。Strix Halo 是芯片代号，Ryzen AI Halo 是这里展示的平台名称。<br>来源：<a href="https://www.amd.com/en/products/processors/desktops/ryzen/ryzen-ai-halo/ryzen-ai-max-plus-395.html" target="_blank" rel="noopener">AMD</a>。© AMD。</figcaption>
</figure>
{% endraw %}

DGX Spark 集成了 Arm CPU、Blackwell GPU、统一内存与 ConnectX-7。128 GB 容量扩大了可在本地驻留的模型范围，数据搬运仍受 273 GB/s 带宽约束。官方标出的“最高 1 PFLOP”用的是 FP4，还算上了稀疏性。要拿来比较，先看自己的内核能用上哪一项。<sup><a href="#ref-23" aria-label="参考资料 23">[23]</a></sup>

{% raw %}
<figure class="v-figure inference-photo">
<a href="./images/dgx-spark-official.jpg" target="_blank" rel="noopener" aria-label="打开原图：NVIDIA 官方展示的 DGX Spark 与桌面上的笔记本电脑。"><img src="./images/dgx-spark-official.jpg" alt="NVIDIA 官方展示的 DGX Spark 与桌面上的笔记本电脑。" width="1280" height="720" loading="lazy" decoding="async"></a>
<figcaption class="v-caption">图 13｜DGX Spark 官方场景图。双机连接用的 ConnectX-7 见第十一节。<br>来源：<a href="https://www.nvidia.com/en-us/products/workstations/dgx-spark/" target="_blank" rel="noopener">NVIDIA</a>。© NVIDIA。</figcaption>
</figure>
{% endraw %}

### 性能与能效的评价条件

个人低并发使用，先看模型与目标上下文能否驻留，再测单请求 TTFT、ITL 和持续负载表现。多用户服务要看满足时延目标时能承接多少请求；平台开发则还需要确认目标算子、模型结构和工具链是否完整。

能效比较需要统一测量范围。GPU 标称功率、SoC TDP、适配器额定功率和插座测得的整机功耗各有含义；应在同一任务、同一质量要求下统计能量消耗，或在相同服务目标下比较有效输出 token/J。

{% raw %}
<div class="v-figure inference-article-widget">
<p><strong>交互：权重与 KV Cache 内存预算</strong></p>
<p>改变参数量、权重精度、KV 头数、上下文和序列数，查看原始容量预算。预留空间由你指定，量化元数据仍需另算。</p>
<iframe src="./interactive/inference-lab.html?tab=memory" title="交互：权重与 KV Cache 内存预算" data-inference-lab="true" data-initial-tab="memory" width="100%" height="1080" loading="lazy" sandbox="allow-scripts" style="display:block;width:100%;border:0;border-radius:10px"></iframe>
<p class="v-caption"><a href="./interactive/inference-lab.html?tab=memory" target="_blank" rel="noopener">单独打开交互页面</a>。若阅读器禁用交互，正文的公式、静态图和算例仍可独立阅读。</p>
</div>
{% endraw %}

## 十、多卡推理部署

### 多卡显存的分配

八张 RTX A5000 合计有 192 GB 物理显存，但容量分散在八块独立的 24 GB 本地显存中。权重、KV 和中间结果怎样放置，设备间怎样交换数据，都需要框架安排。即便总量足够，只要切分后有一张卡装不下自己的部分，部署就会失败。

A5000 的 NVLink 桥连接两张卡，官方双向带宽为 112.5 GB/s。这是一对卡之间的能力，八卡之间并没有因此获得同样的互联。其它通信可能经过 PCIe，实际性能还取决于 CPU 通道数、插槽的根节点、是否跨 CPU 插座，以及 GPU peer-to-peer 路径能否启用。<sup><a href="#ref-43" aria-label="参考资料 43">[43]</a></sup><sup><a href="#ref-46" aria-label="参考资料 46">[46]</a></sup>

DGX H100 的八张 H100 则通过机内 NVSwitch 互联，GPU 显存总计 640 GB。同样是八卡，它与 A5000 工作站的拓扑不同，卡间通信成本也不同。<sup><a href="#ref-47" aria-label="参考资料 47">[47]</a></sup>

{% raw %}
<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" role="region" tabindex="0" aria-label="八卡互联拓扑对比">
<svg viewBox="0 0 820 382" role="img" aria-label="上图假设八张 RTX A5000 两两桥接，跨组通信另走 PCIe。下图的八张 H100 通过 NVLink 接入同一组 NVSwitch。"><g class="v-ink" font-size="18" font-weight="600"><text x="26" y="32">8 × RTX A5000</text><text x="26" y="210">DGX H100</text></g><g class="v-sub" font-size="16"><text x="794" y="32" text-anchor="end">每张 24 GB，假设每两张装一块 NVLink 桥</text><text x="794" y="210" text-anchor="end">每张 80 GB，八张卡接入同一个交换网络</text></g><g fill="none" stroke="var(--chart-blue)" stroke-width="4"><path d="M70 91H162M266 91H358M462 91H554M658 91H750"/><path d="M70 278V312M162 278V312M266 278V312M358 278V312M462 278V312M554 278V312M658 278V312M750 278V312"/></g><g fill="var(--surface-card)" stroke="var(--border-subtle)" stroke-width="1.5"><rect x="32" y="66" width="76" height="50" rx="8"/><rect x="124" y="66" width="76" height="50" rx="8"/><rect x="228" y="66" width="76" height="50" rx="8"/><rect x="320" y="66" width="76" height="50" rx="8"/><rect x="424" y="66" width="76" height="50" rx="8"/><rect x="516" y="66" width="76" height="50" rx="8"/><rect x="620" y="66" width="76" height="50" rx="8"/><rect x="712" y="66" width="76" height="50" rx="8"/><rect x="32" y="228" width="76" height="50" rx="8"/><rect x="124" y="228" width="76" height="50" rx="8"/><rect x="228" y="228" width="76" height="50" rx="8"/><rect x="320" y="228" width="76" height="50" rx="8"/><rect x="424" y="228" width="76" height="50" rx="8"/><rect x="516" y="228" width="76" height="50" rx="8"/><rect x="620" y="228" width="76" height="50" rx="8"/><rect x="712" y="228" width="76" height="50" rx="8"/><rect x="32" y="312" width="756" height="50" rx="8" stroke="var(--chart-blue)"/><path d="M26 170H794"/></g><g class="v-ink" font-size="16" text-anchor="middle"><text x="70" y="97">GPU 0</text><text x="162" y="97">GPU 1</text><text x="266" y="97">GPU 2</text><text x="358" y="97">GPU 3</text><text x="462" y="97">GPU 4</text><text x="554" y="97">GPU 5</text><text x="658" y="97">GPU 6</text><text x="750" y="97">GPU 7</text><text x="410" y="148">GPU 0 到 GPU 1 可以走桥，到 GPU 2 要另找通路。</text><text x="70" y="259">GPU 0</text><text x="162" y="259">GPU 1</text><text x="266" y="259">GPU 2</text><text x="358" y="259">GPU 3</text><text x="462" y="259">GPU 4</text><text x="554" y="259">GPU 5</text><text x="658" y="259">GPU 6</text><text x="750" y="259">GPU 7</text><text x="410" y="343" font-weight="600">NVSwitch 交换网络</text></g></svg>
</div>
<p class="v-caption">图 14｜只画出 NVLink 连接。上图假设八张 A5000 两两桥接，跨组还得看 PCIe 拓扑。下图把 DGX H100 的多颗 NVSwitch 合画在一起。<a href="#ref-43">A5000 规格</a> · <a href="#ref-47">DGX H100 用户指南</a> · <a href="./images/dgx-h100-official.jpg" target="_blank" rel="noopener">官方机箱前面板图（© NVIDIA）</a></p>
</div>
{% endraw %}

### 并行策略

| 方式 | 拆分对象 | 设备之间主要交换什么 | 最直接的收益与代价 |
| --- | --- | --- | --- |
| 数据并行 DP | 多个服务副本，各接不同请求 | 纯独立副本不必每个 decode 步同步模型结果 | 扩大总服务量；每个副本都要容纳模型 |
| 张量并行 TP | 同一层中的矩阵或 attention 头等维度 | 分片激活、局部结果及归约结果 | 分摊单层权重和计算；层内通信频繁 |
| 流水线并行 PP | 不同层组、不同阶段 | 阶段边界的 hidden activation | 把模型分布到更多设备；要处理空泡、阶段失衡 |
| 专家并行 EP | MoE 的不同专家 | 路由到专家的 token activation，以及专家输出 | 分摊专家容量和计算；负载偏斜与 all-to-all 通信可能很重 |
| 上下文并行 CP | 上下文或 KV 的序列维度等 | attention 所需的分片、局部结果或归约 | 分摊长上下文工作和状态；依赖具体算法及后端支持 |

一个服务副本可以用四张卡做 TP，再部署多个这样的副本做 DP。MoE 也可以让 attention 部分采用 DP、专家部分采用 EP；此时设备在专家阶段需要协作，已不是完全独立的模型副本。并行维度的组合，必须连同具体阶段一起理解。<sup><a href="#ref-48" aria-label="参考资料 48">[48]</a></sup><sup><a href="#ref-49" aria-label="参考资料 49">[49]</a></sup><sup><a href="#ref-50" aria-label="参考资料 50">[50]</a></sup>

{% visual_svg inference/fig08_parallelism %}
图 15｜四种常见切分的机制示意。DP 复制服务，TP 切同层张量，PP 切层组，EP 分布专家。四个分图分别说明分工，不表示必须用四张卡，也没有画出所有同步步骤。
{% endvisual_svg %}

TP 要同时安排权重切分和结果布局。线性层按输出维度切分，各卡得到不同的输出片段；按输入维度切分，各卡得到的可能是待相加的局部结果。下一算子要求的布局，决定了是否要做 AllGather、AllReduce 或 ReduceScatter。Collective 描述这些跨设备的归约与分发操作，通信库和拓扑再决定沿哪些链路执行。<sup><a href="#ref-51" aria-label="参考资料 51">[51]</a></sup>

频繁的层内通信让 TP 尤其依赖低时延、高带宽互联。单卡一步若只有几毫秒，每层的等待就可能抵消增加计算资源的收益。状态占用也不一定按卡数均分：GQA 的 KV 头较少，某些切分会复制 KV，运行时还可能保留独立工作区。部分 CP 实现能继续按序列维度分摊状态，但要确认当前模型与 attention 后端支持。<sup><a href="#ref-49" aria-label="参考资料 49">[49]</a></sup>

PP 把层组放在不同设备上，前一阶段将激活交给后一阶段。只有一条序列、一个 token 前进时，其它阶段常在等待；多个请求或微批量同时占据不同阶段，才能填满流水线。PP 因而可以帮助容纳大模型、提高流水线忙碌时的吞吐，却不保证单条回答的每 token 延迟下降。

EP 把 token 的中间表示送到保存对应专家的卡上，算完再组合结果。通常在卡间搬运的是 token activation，专家权重留在原处。某个专家过于拥挤，其它设备就可能等它完成；DeepEP 等实现优化的正是这类 dispatch 和 combine 通信。<sup><a href="#ref-50" aria-label="参考资料 50">[50]</a></sup>

### 并行策略的拓扑约束

一台机器能容纳模型，又有合适的机内互联时，可以把频繁同步留在这个高速范围内。跨机器以后，NIC、交换机和网络拥塞进入关键路径，需要重新评估切分方式。

高速互联域内的 TP、跨节点的 PP，以及按专家布局安排的 EP，都可以作为测试起点。组合是否合适，仍由模型大小、请求批量、上下文、网卡数量和拓扑决定。模型若一张卡就能运行，增加资源只是为了服务更多独立用户，独立副本往往更值得先测。<sup><a href="#ref-48" aria-label="参考资料 48">[48]</a></sup>

## 十一、多机推理的通信开销

### 跨设备的数据传输路径

H100 访问自身 HBM，使用本地显存通路；GPU 间通信可能走 NVLink 或 PCIe，跨机器则要经过 NIC 和网络。一项工作需要依次经过这些路径时，快的一段无法消除慢的一段带来的等待。

网卡常用 Gb/s，内存常用 GB/s。400 Gb/s 除以 8，等于 50 GB/s，还没扣掉协议、争用和实现开销。把“400G 网卡”写成 400 GB/s，通信预算就会相差八倍。

InfiniBand 和基于以太网的 RoCE 都是常见的 RDMA 网络选择。RDMA 允许设备沿相应路径直接访问远端内存；GPU、NIC 和拓扑支持时，GPUDirect RDMA 能减少经 CPU 系统内存中转的复制。数据仍要经过链路传输，远端显存的访问不能按本地 HBM 的成本估算。<sup><a href="#ref-52" aria-label="参考资料 52">[52]</a></sup><sup><a href="#ref-46" aria-label="参考资料 46">[46]</a></sup>

NCCL 等通信库会选择实际传输路径。相同机器可能走 GPUDirect RDMA，也可能经 CPU 中转或使用 socket，性能会有差别，需要从日志和拓扑确认。RoCE 的拥塞控制、交换网络配置，以及多张卡是否共享瓶颈上联，也都会影响推理。<sup><a href="#ref-48" aria-label="参考资料 48">[48]</a></sup><sup><a href="#ref-52" aria-label="参考资料 52">[52]</a></sup>

### PD 分离中的 KV 传输成本

Prefill 与 decode 对矩阵形状、资源和延迟的要求不同，共用 GPU 时又可能相互干扰。Prefill-decode disaggregation，常简称 PD 分离，把提示处理与持续生成交给不同工作池，各自调度、扩容，并选择并行配置。DistServe 是这一方向的代表工作。<sup><a href="#ref-2" aria-label="参考资料 2">[2]</a></sup>

Decode 端必须能访问 prefill 留下的 KV。可以复制整份缓存，按层或分片传输，也可以安排共享或可访问的缓存体系，但每种方式都要解决状态怎样到达、数据怎样移动。分开工作池的收益，需要覆盖这项交接成本。

仍以 32 层 GQA 算例计算，单条 32768-token 提示的完整 BF16 KV 为 4 GiB。假设这 4 GiB 全部通过同一条 400 Gb/s 路径，且标称带宽全部用于有效载荷，纯传输下界为：

{% raw %}<div>$$
t_{\mathrm{transfer}}\geq
\frac{4\times2^{30}}{400\times10^9/8}
\approx 85.9\ \mathrm{ms}
$$</div>{% endraw %}

换成 100 Gb/s 链路，同一份数据要走约 343.6 毫秒。协议开销、排队、布局转换和其他流量还会拖慢交接。但如果前几层算完就开始传，后几层的计算可以和传输重叠。算用户多等了多久，得看有多少传输挡在下一步计算前面。

{% visual_svg inference/fig07_kv_transfer %}
图 16｜横轴为缓存长度（1k=1024 个 token），纵轴为单向传输时间（ms），两轴均用对数刻度。三条曲线都按 32 层、8 个 KV 头、头维度 128、BF16 计算，标称的 100/200/400 Gb/s 全部当作有效载荷带宽，未扣协议和争用开销。
{% endvisual_svg %}

每秒十条这样的新请求，若都把完整 KV 送过同一个瓶颈路径，仅这项流量就约需 42.95 GB/s，即 343.6 Gb/s。网络容量要同时承受每条上下文的大小和请求交接频率。

### DGX Spark 双机互联

Spark 的 ConnectX-7 有两个 QSFP 端口，每端口最高 200 Gb/s，支持以太网与 RoCE。网卡另一侧通过两条 PCIe 5.0 ×4 链路接入 SoC。每个 QSFP 端口都对应两个 PCIe 地址，配路由时得先核对接口名和机箱上插线的位置。<sup><a href="#ref-53" aria-label="参考资料 53">[53]</a></sup>

两台机器各有 128 GB 内存，模型怎么分片要由软件安排。访问本地内存，标称带宽是 273 GB/s。跨机走一个端口，200 Gb/s 换算过来只有 25 GB/s，上面那份 4 GiB 的 KV 单向传完至少要 171.8 毫秒。要让两个端口分担流量，还得看分片、路由、通信库和接线方式。

做双机切分时，我会把每一步都要交换的张量和只在交接时传一次的 KV 分开算，再查它们分别经过哪些 GPU 链路、网卡和交换机。

## 十二、Agent Harness 的执行开销

### 模型调用与工具执行

一次“帮我修复这个问题”的任务，可能先搜索文件，再读代码、修改、运行测试，失败后继续重试。期间会发生多次模型调用，每次都有 prefill 与 decode，还要等待文件系统、终端、检索或网络工具。

Agent harness 是模型外面的执行与控制层，负责会话状态、工具调用、上下文组织、停止条件、失败恢复和结果验收。推理框架执行模型、调度请求，harness 决定下一步调用谁、传入什么信息，以及何时结束任务。产品可以把两者放进同一项目，分析性能时仍要区分职责。<sup><a href="#ref-54" aria-label="参考资料 54">[54]</a></sup>

{% visual_svg inference/fig09_harness %}
图 17｜从任务到硬件的三个层次。Harness 在模型调用与工具执行之间推进任务；服务系统管理排队、缓存与批量；执行后端把模型计算落到设备上。箭头表示控制和数据关系，不代表固定的进程部署。
{% endvisual_svg %}

假设一次任务 60% 的时间花在模型调用，40% 花在无法重叠的工具和其他步骤上。只把模型部分加速到两倍，总加速比是：

{% raw %}<div>$$
\frac{1}{0.4+0.6/2}\approx1.43
$$</div>{% endraw %}

工具如果能并行，得沿着依赖关系找耗时最长的那条路径。少跑一次无效循环，有时比继续优化内核更省时间。

### 上下文管理的推理成本

每轮把完整工具输出放回上下文，都会增加后续 prefill 与 KV 的负担。稳定的系统提示和工具定义有机会命中前缀缓存，频繁修改前缀则可能破坏复用。启动多个独立子任务可以缩短某些关键路径，但同时活跃的序列和总 token 消耗也会增加。

上下文裁剪、摘要和去重能减少负担，前提是留下完成任务所需的信息。文件路径、错误日志或约束一旦丢失，省下的提示可能换来更多重试。应比较通过验收的任务多久完成，不能只看某一轮调用是否变短。

更长的思考、多个候选和额外验证都会消耗推理计算。所谓“推理模型”或 reasoning effort，还可能描述模型怎样使用这些计算预算，与稠密/MoE 并非互斥的架构分类。比较时要分别说明推理 token（隐藏或可见）、输出 token 和最终任务质量。用户看到首个正文 token 时，后端可能已经生成了一段内容。<sup><a href="#ref-55" aria-label="参考资料 55">[55]</a></sup>

| 改变的地方 | 可能改善什么 | 需要一起观察什么 |
| --- | --- | --- |
| 更快的模型执行 | 每轮 prefill / decode 时间 | 任务还剩多少工具与等待时间 |
| 复用稳定前缀 | 重复输入的处理成本 | 实际命中率、路由到哪个实例 |
| 并行独立工具或子任务 | 关键路径上的等待 | 依赖是否真的独立、并发与 token 成本 |
| 约束格式、明确验收 | 减少解析失败与无效重试 | 约束执行开销、任务成功率 |
| 调整上下文与思考预算 | 每轮输入、输出与总调用数 | 信息是否保留、错误和返工是否增加 |

Harness 的比较应包含成功率、任务总时间、模型调用数、输入与输出 token、工具时间和重试情况。同一后端执行同一组任务，流程少走三轮，即便瞬时 TPS 较低，也可能更早交付合格结果。

## 十三、推理性能测试

### 测试负载设计

把模型名称、显卡名称和 TPS 放在一起，还看不出瓶颈在哪里。保持其它条件不变，分别改变输入长度、请求到达率和缓存条件，结果才容易解释：

| 负载 | 想分辨的问题 | 主要读数 |
| --- | --- | --- |
| 单请求，短输入、固定输出长度 | 基础 decode 与固定开销 | TTFT、TPOT、总完成时间 |
| 单请求，逐渐增长输入 | prefill 与长上下文访问 | TTFT 随长度的变化、decode 速度、峰值内存 |
| 固定长度分布，增加请求到达率 | 系统何时进入排队与饱和 | 总输出 TPS、TTFT/ITL 的 p50、p95、p99、SLO 达成率 |
| 相同前缀，分别冷缓存与暖缓存 | 前缀复用有多大价值 | 缓存命中、TTFT、资源占用 |
| 固定真实 agent 任务与验收 | 更快是否真的帮助完成工作 | 成功率、任务时间、调用数、工具时间、总 token |

固定输出长度方便拆解性能，测真实任务还得换回实际的输入、输出长度分布。失败、提前停止和超时都留在记录里，才能算清有多少请求在规定时间内完成。

测试报告需要留下模型 revision、tokenizer、权重与 KV 精度、量化格式、框架提交、attention 后端、缓存和批量配置。机器型号、数量、功率设置与互联拓扑也要写全，并说明预热、编译时间是否计入。测试工具的指标定义可以参考，客户端实际从哪里开始、在哪里停止计时仍须核对。<sup><a href="#ref-1" aria-label="参考资料 1">[1]</a></sup>

比如客户端始终保持 8 条请求在跑，一条结束才补一条。如果每条都用 1 秒，稳定时每秒补 8 条。如果每条改用 2 秒，客户端自然就降到了每秒 4 条。要测每秒仍有 8 条新请求到达时会排多久，就得按这个速率发，同时记下每秒完成多少条。哪怕输出 TPS 很高，只要未完成的请求一直在增加，服务就还没达到稳态。

### 性能瓶颈排查

| 观察到的现象 | 优先检查什么 |
| --- | --- |
| 模型能加载，长对话或并发时却内存不足 | KV、工作区、每卡分片与运行时保留空间 |
| 单请求生成慢，GPU 算力利用不高 | 权重与 KV 带宽、内核形状、offload、CPU 派发 |
| 总 TPS 上升，用户觉得更卡 | 每步耗时、排队、长 prefill 干扰、ITL 长尾 |
| 相同模型换框架后突然快很多 | 实际精度、内核、批量、前缀命中和计时边界 |
| 多加 GPU，速度反而下降 | 通信次数、链路拓扑、负载偏斜、PP 空泡 |
| 投机接受率不错，却没有提速 | 草稿成本、验证批量、缓存操作、目标设备是否已饱和 |
| 模型输出很快，agent 任务仍很慢 | 工具关键路径、重复调用、上下文增长、验收失败 |

## 附录：推理框架与硬件规格

### 常见推理框架对比

固定模型权重、提示和输出长度后，还要对齐计时范围，记下框架版本或提交。<sup><a href="#ref-20" aria-label="参考资料 20">[20]</a></sup><sup><a href="#ref-33" aria-label="参考资料 33">[33]</a></sup><sup><a href="#ref-34" aria-label="参考资料 34">[34]</a></sup><sup><a href="#ref-35" aria-label="参考资料 35">[35]</a></sup><sup><a href="#ref-26" aria-label="参考资料 26">[26]</a></sup>

| 项目 | 观察它时的合适入口 | 比较时要固定的条件 |
| --- | --- | --- |
| llama.cpp | GGUF 模型、本地 CPU/GPU 后端、量化与分层放置；也有服务器模式 | 具体后端、GPU offload 比例、线程、量化格式与批量 |
| MLX / MLX-LM | Apple Silicon 上的数组计算与语言模型执行、统一内存路径 | 模型转换、量化、编译与缓存配置 |
| vLLM | 以服务为中心的 KV 管理、调度和分布式执行 | 模型/attention 后端、版本、批量预算、前缀缓存、并行度 |
| SGLang | 程序化生成、前缀复用与高效服务运行时 | 工作负载中的前缀复用、结构化输出和调度配置 |
| TensorRT-LLM | NVIDIA 平台上的 LLM 内核、量化、运行时与多 GPU 执行 | GPU 架构、实际执行后端、模型支持与精度路径 |

### 代表平台的硬件规格

下表沿用 2026 年 11 月 8 日核对的配置。列出的是厂商标称容量和峰值带宽，统一内存还要留出系统和其他程序的份额。

| 代表配置 | 标称容量与归属 | 内存峰值带宽 | 对推理最直接的含义 |
| --- | --- | ---: | --- |
| MacBook Air M4，2025 | 16 / 24 / 32 GB 系统统一内存 | 120 GB/s | 容量与系统共享；基础 M4 的带宽不代表高端 Mac |
| Mac Studio M3 Ultra，256 GB 配置 | 256 GB 系统统一内存 | 819 GB/s | 较大模型可驻留的空间更多，仍需模型与 Metal/MLX 内核支持 |
| RTX 5070 Ti **Laptop GPU** | 12 GB 专用 GDDR7 | 672 GB/s | 本地显存带宽高于基础 M4，但模型和 KV 必须先装进可用显存 |
| Ryzen AI Max+ 395，Strix Halo，128 GB 平台 | 128 GB 系统共享 LPDDR5x | 256 GB/s | 容量较大，GPU 实际可用量取决于系统、驱动和内存配置 |
| DGX Spark，GB10 | 128 GB 系统统一 LPDDR5x | 273 GB/s | 大容量与 CUDA/Blackwell 软件路径结合，带宽仍是独立约束 |
| RTX A5000，单卡 | 24 GB 专用 GDDR6 | 768 GB/s | 适合讨论多卡资源分割；每张卡仍有独立容量限制 |
| H100 **SXM 80 GB** | 80 GB 专用 HBM3 | 3.35 TB/s | 数据中心 HBM 与机内高速互连，有利于更重的持续服务负载 |

Strix Halo 的 256 GB/s 对应 256-bit LPDDR5x-8000，同芯片的 AMD Ryzen AI Halo 开发机也直接列出这一带宽。<sup><a href="#ref-39" aria-label="参考资料 39">[39]</a></sup><sup><a href="#ref-40" aria-label="参考资料 40">[40]</a></sup><sup><a href="#ref-41" aria-label="参考资料 41">[41]</a></sup><sup><a href="#ref-24" aria-label="参考资料 24">[24]</a></sup><sup><a href="#ref-42" aria-label="参考资料 42">[42]</a></sup><sup><a href="#ref-23" aria-label="参考资料 23">[23]</a></sup><sup><a href="#ref-43" aria-label="参考资料 43">[43]</a></sup><sup><a href="#ref-44" aria-label="参考资料 44">[44]</a></sup>

## 资料、图片与复现说明

文中的数值曲线由公式计算，随文附上 CSV、绘图脚本、图片出处和交互页面。

{% raw %}
<a class="glass-pill" href="./reproduce/make_figures.py" download><i class="fas fa-code" aria-hidden="true"></i> 绘图脚本</a>
<a class="glass-pill" href="./data/assumptions.json" download><i class="fas fa-code" aria-hidden="true"></i> 计算假设</a>
<a class="glass-pill" href="./data/batching.csv" download><i class="fas fa-code" aria-hidden="true"></i> 批量曲线数据</a>
{% endraw %}

资料核对日期为 2026 年 11 月 8 日，持续更新的文档与仓库以当日内容为准。

{% raw %}
<ol class="inference-reference-list">
<li id="ref-1">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/cli/bench/serve/" target="_blank" rel="noopener">vLLM bench serve — 指标、请求到达率与并发参数</a>. 持续更新。<span class="reference-scope">TTFT、TPOT、ITL、请求负载与 goodput 计时口径</span></li>
<li id="ref-2">Zhong et al. <a href="https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin" target="_blank" rel="noopener">DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving</a>. OSDI 2024。<span class="reference-scope">时延目标、goodput、PD 分离与 KV 交接</span></li>
<li id="ref-3">Hugging Face Transformers. <a href="https://huggingface.co/docs/transformers/chat_templating" target="_blank" rel="noopener">Chat templates</a>. 持续更新。<span class="reference-scope">消息、角色与工具定义如何进入 token 序列</span></li>
<li id="ref-4">Vaswani et al. <a href="https://arxiv.org/abs/1706.03762" target="_blank" rel="noopener">Attention Is All You Need</a>. 2017。<span class="reference-scope">Transformer 与 scaled dot-product attention</span></li>
<li id="ref-5">JAX Scaling Book authors. <a href="https://jax-ml.github.io/scaling-book/inference/" target="_blank" rel="noopener">How to Think About Transformer Inference — How to Scale Your Model</a>. 2025 起持续更新。<span class="reference-scope">prefill/decode 的计算形状、权重与 KV 成本分析</span></li>
<li id="ref-6">Hugging Face Transformers. <a href="https://huggingface.co/docs/transformers/cache_explanation" target="_blank" rel="noopener">How caching works</a>. 持续更新。<span class="reference-scope">因果解码中的历史 K/V 复用</span></li>
<li id="ref-7">DeepSeek-AI. <a href="https://arxiv.org/abs/2412.19437" target="_blank" rel="noopener">DeepSeek-V3 Technical Report</a>. 2024。<span class="reference-scope">671B 总参数、37B 激活参数、MoE 与多 token 预测</span></li>
<li id="ref-8">Noam Shazeer. <a href="https://arxiv.org/abs/1911.02150" target="_blank" rel="noopener">Fast Transformer Decoding: One Write-Head is All You Need</a>. 2019。<span class="reference-scope">多查询注意力与 KV 读写需求</span></li>
<li id="ref-9">Ainslie et al. <a href="https://arxiv.org/abs/2305.13245v3" target="_blank" rel="noopener">GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints</a>. 2023。<span class="reference-scope">MHA、GQA、MQA 的 KV 头组织；原论文 Figure 2</span></li>
<li id="ref-10">DeepSeek-AI. <a href="https://arxiv.org/abs/2405.04434" target="_blank" rel="noopener">DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model</a>. 2024。<span class="reference-scope">MLA 的压缩潜在状态与 MoE 结构</span></li>
<li id="ref-11">Albert Gu and Tri Dao. <a href="https://arxiv.org/abs/2312.00752" target="_blank" rel="noopener">Mamba: Linear-Time Sequence Modeling with Selective State Spaces</a>. 2023。<span class="reference-scope">选择性状态空间模型的序列状态</span></li>
<li id="ref-12">Nie et al. <a href="https://arxiv.org/abs/2502.09992" target="_blank" rel="noopener">Large Language Diffusion Models</a>. 2025。<span class="reference-scope">扩散语言模型的迭代生成方式</span></li>
<li id="ref-13">Lin et al. <a href="https://arxiv.org/abs/2306.00978" target="_blank" rel="noopener">AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration</a>. 2023–2026。<span class="reference-scope">低比特权重量化、打包与专用执行内核</span></li>
<li id="ref-14">Frantar et al. <a href="https://arxiv.org/abs/2210.17323" target="_blank" rel="noopener">GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers</a>. ICLR 2023。<span class="reference-scope">低比特权重量化格式与存储</span></li>
<li id="ref-15">NVIDIA. <a href="https://nvidia.github.io/TensorRT-LLM/reference/precision.html" target="_blank" rel="noopener">Numerical Precision — TensorRT-LLM</a>. 持续更新。<span class="reference-scope">权重、激活、KV 精度和实际执行路径</span></li>
<li id="ref-16">Liu et al. <a href="https://arxiv.org/abs/2402.02750" target="_blank" rel="noopener">KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache</a>. ICML 2024。<span class="reference-scope">KV 量化的存储、访问与精度问题</span></li>
<li id="ref-17">Williams, Waterman and Patterson. <a href="https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-134.html" target="_blank" rel="noopener">Roofline: An Insightful Visual Performance Model for Floating-Point Programs and Multicore Architectures</a>. UCB/EECS-2008-134。<span class="reference-scope">算术强度、内存带宽与计算上限</span></li>
<li id="ref-18">JAX Scaling Book authors. <a href="https://jax-ml.github.io/scaling-book/roofline/" target="_blank" rel="noopener">All About Rooflines — How to Scale Your Model</a>. 2025 起持续更新。<span class="reference-scope">计算与通信/访存约束的量纲分析</span></li>
<li id="ref-19">Dao et al., PyTorch. <a href="https://pytorch.org/blog/flash-decoding/" target="_blank" rel="noopener">Flash-Decoding for long-context inference</a>. 2023。<span class="reference-scope">短 query、长 KV 的 decode 并行与归并</span></li>
<li id="ref-20">ggml-org contributors. <a href="https://github.com/ggml-org/llama.cpp" target="_blank" rel="noopener">llama.cpp README</a>. 持续更新。<span class="reference-scope">GGUF、多硬件后端、量化与 CPU/GPU 混合执行</span></li>
<li id="ref-21">Sheng et al. <a href="https://arxiv.org/abs/2303.06865" target="_blank" rel="noopener">FlexGen: High-Throughput Generative Inference of Large Language Models with a Single GPU</a>. 2023。<span class="reference-scope">受限显存下的权重/状态放置与 offload</span></li>
<li id="ref-22">Apple ML Research. <a href="https://github.com/ml-explore/mlx" target="_blank" rel="noopener">MLX: An array framework for Apple silicon</a>. 持续更新。<span class="reference-scope">Apple Silicon 的数组计算与统一内存模型</span></li>
<li id="ref-23">NVIDIA. <a href="https://docs.nvidia.com/dgx/dgx-spark/hardware.html" target="_blank" rel="noopener">DGX Spark Hardware Overview</a>. 持续更新。<span class="reference-scope">GB10、128 GB、273 GB/s、FP4 稀疏峰值条件</span></li>
<li id="ref-24">AMD. <a href="https://www.amd.com/en/products/processors/laptop/ryzen/ai-300-series/amd-ryzen-ai-max-plus-395.html" target="_blank" rel="noopener">AMD Ryzen AI Max+ 395 — Specifications</a>. 持续更新。<span class="reference-scope">Radeon 8060S、内存接口与 NPU 独立指标</span></li>
<li id="ref-25">Yu et al. <a href="https://www.usenix.org/conference/osdi22/presentation/yu" target="_blank" rel="noopener">Orca: A Distributed Serving System for Transformer-Based Generative Models</a>. OSDI 2022。<span class="reference-scope">迭代级调度与动态请求批处理</span></li>
<li id="ref-26">NVIDIA. <a href="https://nvidia.github.io/TensorRT-LLM/overview.html" target="_blank" rel="noopener">Overview — TensorRT-LLM</a>. 持续更新。<span class="reference-scope">内核、量化、执行与服务功能范围</span></li>
<li id="ref-27">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/design/cuda_graphs/" target="_blank" rel="noopener">CUDA Graphs — vLLM</a>. 持续更新。<span class="reference-scope">图捕获、动态形状、派发开销与支持边界</span></li>
<li id="ref-28">Dao et al. <a href="https://arxiv.org/abs/2205.14135" target="_blank" rel="noopener">FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness</a>. 2022。<span class="reference-scope">分块与在线 softmax 减少 HBM/SRAM 中间流量</span></li>
<li id="ref-29">Kwon et al. <a href="https://arxiv.org/abs/2309.06180" target="_blank" rel="noopener">Efficient Memory Management for Large Language Model Serving with PagedAttention</a>. SOSP 2023。<span class="reference-scope">KV 分块、块表、碎片与共享</span></li>
<li id="ref-30">Zheng et al. <a href="https://arxiv.org/abs/2312.07104" target="_blank" rel="noopener">SGLang: Efficient Execution of Structured Language Model Programs</a>. 2024。<span class="reference-scope">RadixAttention、前缀复用与结构化生成</span></li>
<li id="ref-31">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/" target="_blank" rel="noopener">Automatic Prefix Caching — vLLM</a>. 持续更新。<span class="reference-scope">复用相同前缀，省去重复 prefill</span></li>
<li id="ref-32">Agrawal et al. <a href="https://arxiv.org/abs/2403.02310" target="_blank" rel="noopener">Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve</a>. OSDI 2024。<span class="reference-scope">chunked prefill、decode 干扰与时延/吞吐权衡</span></li>
<li id="ref-33">Apple ML Research contributors. <a href="https://github.com/ml-explore/mlx-lm" target="_blank" rel="noopener">MLX-LM README</a>. 持续更新。<span class="reference-scope">Apple Silicon 上的 LLM 执行与量化配置</span></li>
<li id="ref-34">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/" target="_blank" rel="noopener">vLLM documentation</a>. 持续更新。<span class="reference-scope">服务引擎的功能与支持范围</span></li>
<li id="ref-35">SGLang contributors. <a href="https://docs.sglang.io/" target="_blank" rel="noopener">SGLang documentation</a>. 持续更新。<span class="reference-scope">运行时、缓存与多 GPU 服务功能</span></li>
<li id="ref-36">Leviathan, Kalman and Matias. <a href="https://arxiv.org/abs/2211.17192v2" target="_blank" rel="noopener">Fast Inference from Transformers via Speculative Decoding</a>. ICML 2023。<span class="reference-scope">精确投机采样、接受/拒绝校正与原论文 Figure 1</span></li>
<li id="ref-37">Chen et al. <a href="https://arxiv.org/abs/2302.01318" target="_blank" rel="noopener">Accelerating Large Language Model Decoding with Speculative Sampling</a>. 2023。<span class="reference-scope">草稿验证与保持目标采样分布</span></li>
<li id="ref-38">Li et al. <a href="https://arxiv.org/abs/2503.01840" target="_blank" rel="noopener">EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test</a>. 2025。<span class="reference-scope">候选生成机制、目标模型特征复用与推理加速条件</span></li>
<li id="ref-39">Apple. <a href="https://support.apple.com/en-us/122209" target="_blank" rel="noopener">MacBook Air (13-inch, M4, 2025) — Technical Specifications</a>. 2025。<span class="reference-scope">16/24/32 GB 系统统一内存、120 GB/s</span></li>
<li id="ref-40">Apple. <a href="https://support.apple.com/en-us/122211" target="_blank" rel="noopener">Mac Studio (2025) — Technical Specifications</a>. 2025。<span class="reference-scope">M3 Ultra 256 GB 配置与 819 GB/s</span></li>
<li id="ref-41">NVIDIA. <a href="https://www.nvidia.com/en-gb/geforce/laptops/50-series/" target="_blank" rel="noopener">GeForce RTX 50 Series Laptops — Specifications</a>. 持续更新。<span class="reference-scope">RTX 5070 Ti Laptop 的 12 GB GDDR7、672 GB/s</span></li>
<li id="ref-42">AMD. <a href="https://www.amd.com/en/products/processors/desktops/ryzen/ryzen-ai-halo/ryzen-ai-max-plus-395.html" target="_blank" rel="noopener">AMD Ryzen AI Halo Developer Platform — Ryzen AI Max+ 395</a>. 持续更新。<span class="reference-scope">128 GB LPDDR5x、256 GB/s 及官方产品图片</span></li>
<li id="ref-43">NVIDIA. <a href="https://www.nvidia.com/content/dam/en-zz/Solutions/products/workstations/nvidia-rtx-a5000-datasheet.pdf" target="_blank" rel="noopener">NVIDIA RTX A5000 Datasheet</a>. 产品规格。<span class="reference-scope">24 GB、768 GB/s、两卡 NVLink 与双向 112.5 GB/s</span></li>
<li id="ref-44">NVIDIA. <a href="https://www.nvidia.com/en-us/data-center/h100/" target="_blank" rel="noopener">NVIDIA H100 Tensor Core GPU — Specifications</a>. 产品规格。<span class="reference-scope">H100 SXM 80 GB HBM3 与 3.35 TB/s</span></li>
<li id="ref-45">AMD AI Playbooks. <a href="https://developer.amd.com/playbooks/lmstudio-rocm-llms/" target="_blank" rel="noopener">Running and Serving LLMs with LM Studio</a>. 持续更新。<span class="reference-scope">AMD 平台、操作系统与 ROCm/Vulkan 执行路径</span></li>
<li id="ref-46">NVIDIA CUDA documentation. <a href="https://docs.nvidia.com/cuda/gpudirect-rdma/index.html" target="_blank" rel="noopener">GPUDirect RDMA — Overview</a>. 持续更新。<span class="reference-scope">GPU/NIC 直接数据通路、PCIe 与拓扑限制</span></li>
<li id="ref-47">NVIDIA. <a href="https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html" target="_blank" rel="noopener">Introduction to the NVIDIA DGX H100/H200 System</a>. 产品文档。<span class="reference-scope">DGX H100 的八 GPU、640 GB、NVSwitch 和官方机箱图片</span></li>
<li id="ref-48">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/serving/parallelism_scaling/" target="_blank" rel="noopener">Parallelism and Scaling — vLLM</a>. 持续更新。<span class="reference-scope">TP/PP/多节点部署、NCCL 路径与拓扑</span></li>
<li id="ref-49">vLLM contributors. <a href="https://docs.vllm.ai/en/latest/serving/context_parallel_deployment/" target="_blank" rel="noopener">Context Parallel Deployment — vLLM</a>. 持续更新。<span class="reference-scope">上下文切分、KV 复制和 attention 后端限制</span></li>
<li id="ref-50">DeepSeek-AI. <a href="https://github.com/deepseek-ai/DeepEP/blob/main/README.md" target="_blank" rel="noopener">DeepEP README</a>. 持续更新。<span class="reference-scope">MoE 专家通信的 dispatch/combine</span></li>
<li id="ref-51">NVIDIA. <a href="https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html" target="_blank" rel="noopener">Collective Operations — NCCL</a>. 持续更新。<span class="reference-scope">AllReduce、AllGather、ReduceScatter 的语义</span></li>
<li id="ref-52">NVIDIA Cumulus Linux 5.9. <a href="https://docs.nvidia.com/networking-ethernet-software/cumulus-linux-59/Layer-1-and-Switch-Ports/Quality-of-Service/RDMA-over-Converged-Ethernet-RoCE/" target="_blank" rel="noopener">RDMA over Converged Ethernet — RoCE</a>. 版本文档。<span class="reference-scope">以太网 RDMA、拥塞控制及有损/无损部署模式</span></li>
<li id="ref-53">NVIDIA. <a href="https://docs.nvidia.com/dgx/dgx-spark/spark-clustering.html" target="_blank" rel="noopener">ConnectX-7 Networking — DGX Spark User Guide</a>. 持续更新。<span class="reference-scope">两个 200 Gb/s 端口、以太网/RoCE 与 NIC/SoC 拓扑</span></li>
<li id="ref-54">Anthropic Engineering. <a href="https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents" target="_blank" rel="noopener">Effective harnesses for long-running agents</a>. 2025。<span class="reference-scope">任务状态、工具、增量执行、恢复和验收</span></li>
<li id="ref-55">Anthropic. <a href="https://platform.claude.com/docs/en/build-with-claude/extended-thinking" target="_blank" rel="noopener">Extended thinking — Claude Platform Docs</a>. 持续更新。<span class="reference-scope">思考 token、计算预算与响应流的不同阶段</span></li>
</ol>
{% endraw %}

{% raw %}<script src="/2026/11/08/llm-inference-from-token-to-cluster/interactive/article-bridge.js"></script>{% endraw %}
