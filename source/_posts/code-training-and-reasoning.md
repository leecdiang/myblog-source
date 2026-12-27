---
title: "读代码能让大模型更会做推理题吗？"
date: 2026-11-27 20:20:00
lang: zh-CN
published: true
categories: Silicon & Circuits
tags:
  - 大语言模型
  - Transformer
  - 预训练
  - 计算机体系结构
etoc: true
toc:
  max_depth: 2
mathjax: true
description: "把一半文本换成代码，和保留全部文本再添等量的代码，都能让代码占训练语料的一半。这两种练法，考出来的成绩会一样吗？"
---

{% note primary %}
仓库里有 6 件货，三笔订单先后要 4 件、5 件和 2 件。每单必须一次给齐，不够就跳过，继续处理下一单。最后还剩几件？
{% endnote %}

<!-- more -->

把这几笔账写成 Python，留意一下第二笔订单。

```python
remaining = 6
for order in [4, 5, 2]:
    if order <= remaining:
        remaining -= order
print(remaining)
```

第一笔发走 4 件，剩 2 件。第二次循环读到了 5，条件 `5 <= 2` 不成立，跳过了 `remaining -= order`。这里没有 `else`，也没有哪一行把 2 再写回去。要逐笔记账，第二格仍然得填 2。

{% raw %}
<link rel="stylesheet" href="/2026/11/27/code-training-and-reasoning/interactive/controls.css">
<script defer src="/2026/11/27/code-training-and-reasoning/interactive/controls.js"></script>
<figure class="v-figure transfer-widget" id="trace-next-token" data-transfer-widget="trace"><p data-fallback>起始 6 件。申请 4 件后剩 2 件；下一笔要 5 件，只剩 2 件，跳过；最后申请 2 件，余量归零。逐笔记录是 [2, 2, 0]。</p><figcaption class="v-caption">图 1｜逐笔填一遍余量。这里的候选数字是我选的，没有让模型打分。</figcaption></figure>
{% endraw %}

程序里经常得分清哪一次赋值生效。要是给模型多读些这样的代码，做文字题时，它会不会也更容易算对那笔没成交的订单？

多读代码的时候，又少读了什么？让代码占一半，可以把原有文本换掉一半，也可以保留全部文本，再加等量的代码。后一种办法连训练的 token 数也翻了一倍。<sup class="cite"><a href="#ref-9">[9]</a></sup>

即便固定总量，拿哪张卷子考，答案也有差别。Zhao 等人对比了两组稠密模型，每个模型都有 10 亿参数。把一部分其他语料换成独立的程序代码，MATH500 从 25.60 分降到 22.80 分，OlympiadBench 却从 0.59 分升到 4.15 分。<sup class="cite"><a href="#ref-12">[12]</a></sup>

[第五节](#五、多读代码的时候，少读了什么)里有这两组实验的详细对照。先看看代码和应用题在训练时到底共用了什么。

<span id="一、翻译模型也能学到翻译以外的东西" class="ref-anchor"></span>

## 一、翻译模型早就会逐词生成

2014 年，Sutskever 等人用一套 LSTM 读英语，再用另一套 LSTM 生成法语。训练时，给解码器已经写好的那部分参考译文，让它预测下一词。翻译新句子时，解码器就沿着自己已经写出的译文往下写。<sup class="cite"><a href="#ref-16">[16]</a></sup>

这种专门做翻译的模型也可以和别的任务共用一部分权重。Luong 等人让翻译和句法分析共用编码器，各用各的解码器。Dai 和 Le 则把权重从一次训练带到另一次，先让循环网络读无标签文本，再拿学到的权重初始化分类器。<sup class="cite"><a href="#ref-1">[1]</a></sup><sup class="cite"><a href="#ref-2">[2]</a></sup>

{% visual_svg code-training-and-reasoning/fig-01-training %}
图 2｜上面用两份标注数据分别训练翻译模型和影评分类器。下面用混合语料练习续写，推理时换一段提示，同一套权重就能生成译文或类别词。
{% endvisual_svg %}

影评、程序和附了解答的习题，都可以拿来练习续写。每个位置实际出现的 token 就是这一步预测的标准答案。一个 token 可以是词、词的一部分，也可以是一段标点。GPT-3 的少样本实验把几个例子直接写进提示，权重不变，模型就能做翻译、问答等任务。<sup class="cite"><a href="#ref-15">[15]</a></sup>

2017 年 4 月，Transformer 论文首次公开前两个月，Radford 等人就用八千多万条亚马逊评论训练了一个 mLSTM。它一个字节一个字节地读，训练时只猜下一个字节。研究者比较了 4096 个状态分量在几项分类任务里的贡献，发现其中一个对褒贬特别敏感。在 IMDb 影评上，用标签给这个数定一道分界线，分类准确率是 92.30%。用全部分量训练分类器，是 92.88%。<sup class="cite"><a href="#ref-3">[3]</a></sup>

{% visual_svg code-training-and-reasoning/fig-02-sentiment %}
图 3｜从评论里读出情感，和在生成时把一个分量固定为 +1 或 −1，是两次不同的实验。下方英文摘自论文表 5 的实际生成样本。按 Radford 等人的实验重绘。<a href="#ref-3">[3]</a>
{% endvisual_svg %}

一条抱怨电池续航的评论，末尾接“以后还会再买”的机会很小。前文的态度能帮模型猜后文，标签可以等到检验时再给。研究者在生成评论时把那个分量固定为正值或负值，语气也跟着偏向相应一边。从续写练出来的一个状态分量，已经可以用来判断另一批评论的褒贬。<sup class="cite"><a href="#ref-3">[3]</a></sup>

## 二、要猜下一个词，得记住什么

换回仓库。补 `for order in [4, 5, 2]` 的行尾，熟悉 Python 的语法大概就能猜到冒号。接在 `remaining -=` 后面的变量名，要从前文找。到了日志里“第三笔订单后余货为 __”，读懂句子和变量名都还不够。这三处都用同一种方式计分，难处却落在不同地方。

预训练时，答案就是语料里已有的内容。把一段语料切成 token，记第 $t$ 个为 $x_t$。模型根据此前的真实前文，为词表里的每个候选分配概率。实际出现的 token 分到的概率越小，损失越大。对 $T$ 个位置取平均，可以写成

$$
L(\theta)=-\frac{1}{T}\sum_{t=1}^{T}\log p_\theta(x_t\mid x_{<t}).
$$

“猜得更准”在这里有个具体意思：模型给真实 token 分到了更高的概率，哪怕它暂时还排不到第一。公式没要求模型用哪种办法得到这个数。常见搭配能猜中不少词，有时却得记住一句话提到了哪座城市，或算出上一笔订单有没有成交。同一句“这一笔处理完还剩”，可能接 2，也可能接 0，区别藏在前面那几笔账里。

我们可以写一个程序，显式留出一个变量存余量。神经网络学到的线索则可能分散在许多激活分量里。训练使某些输入差异在内部变得可辨认，例如事情已经办成，还是条件不够、原状保留。这样的内部编码叫作表示。从样本中学出能区分这些情况的特征，就是特征学习。换了数字、换了表述仍能答对，才有理由谈它在这些新例子上的泛化。只看一次正确续写，很难分辨模型用了哪条线索。

黑白棋给了研究者一个少见的便利：每读一手棋，都能算出此时整块棋盘的正确答案。Li 等人训练 Othello-GPT 时只给落子记录，让它预测下一手，随后冻结模型，另外训练一个小网络，从它的中间激活读出指定格子是黑、白还是空。这个小网络叫探针。用带非线性的小网络作探针，研究者能从这些激活里相当准确地还原盘面。再沿探针指示的方向改动激活，使探针把某个格子读成另一种颜色，模型给下一手分配的概率也会向修改后盘面的合法走法移动。<sup class="cite"><a href="#ref-4">[4]</a></sup>

{% visual_svg code-training-and-reasoning/fig-04-othello %}
图 4｜黑方在 C4 落子后，白方有哪些选择？示例棋局用来说明探针要读出什么，盘面按规则计算。论文另用干预实验检验模型选下一手时是否用到这类信息。<a href="#ref-4">[4]</a>
{% endvisual_svg %}

从激活里读出一项信息，和改动这项信息后让预测跟着变，是两种强度不同的证据。黑白棋有固定棋规，还允许研究者为改动后的棋盘重新列出合法走法。等到面对一份合同、一段程序或者日常对话，就很难找到这样一张可供逐格核对的标准棋盘了。

## 三、Transformer 让哪些计算能同时开工

2017 年的 Transformer 也用来做翻译，有编码器和解码器。解码器仍然根据源句和已知的译文前缀预测下一词，变化在于每一步内部怎样取数。后来，GPT 一类的模型把题目和答案放进同一条序列，沿用了因果解码的方式。BERT 同样用 Transformer，却会看左右文来补被遮住的词。用什么结构计算，和拿哪些位置来训练，是两件事。<sup class="cite"><a href="#ref-5">[5]</a></sup><sup class="cite"><a href="#ref-15">[15]</a></sup><sup class="cite"><a href="#ref-19">[19]</a></sup>

假设一段训练文本有四个位置。循环神经网络（RNN）在位置 2 的状态要用到位置 1 刚算出的状态，位置 3 又要等位置 2。LSTM 的门控能让前面的信息保留更久，这条逐位置递推仍然存在。可以把多条句子凑成一批，但在同一条句子里，多给几个计算单元，也不能提前得到第 3 步缺的那个状态。<sup class="cite"><a href="#ref-5">[5]</a></sup>

换成因果自注意力，先把上一层的四个位置摆成四行。每一行都从**上一层**取数：第 1 行只能看自己，第 4 行可以取前面三行和自己。等上一层就绪，第 4 行不用等本层第 3 行输出才开始算。训练文本本来就已知。算第二笔后的余量时，可以喂给模型账本上第一笔的真实记录，无须等模型自己填。把目标错开一位，再用因果掩码挡住未来位置，一次前向计算就能同时给许多位置打分。两处相隔很远的词，在循环网络里要经过一连串中间状态传话，在一层全注意力里就有一条直接连接。各层仍要依次算。图 5 只画解码器内部的依赖。<sup class="cite"><a href="#ref-5">[5]</a></sup>

{% visual_svg code-training-and-reasoning/fig-05-dependencies %}
图 5｜四个位置、一层计算。循环边连接同一层的相邻位置，因果注意力的连线来自上一层已经就绪的位置。图与下方逐步演示都只表示依赖关系，不用格数估算运行时间。<a href="#ref-5">[5]</a>
{% endvisual_svg %}

{% raw %}
<div class="transfer-widget tr-schedule" id="trace-schedule" data-transfer-widget="schedule"><p data-fallback>把四个输入位置都准备好。RNN 的四个输出要沿隐藏状态依次求出；一层因果自注意力的四行可以同时求值，每行仍只能读取本位置和它左边的输入。</p></div>
{% endraw %}

落到 GPU 上，区别体现在矩阵形状。整段有 $T$ 个位置，每个位置有 $d$ 个特征，做线性投影时可以把 $T\times d$ 的输入矩阵乘上同一块权重。像[矩阵乘法那篇](/2026/11/03/gemm-languages-to-architecture/)里讲的，一块权重读进片上存储，能给许多行复用。RNN 也做矩阵乘法，可要把同一条序列各步的隐藏状态摞成这样的矩阵，后面几行还没算出来。

全注意力要处理的位置对的数量按 $T^2$ 增长。FlashAttention 把计算分块，在片上累积结果，省掉完整分数矩阵的显存读写。<sup class="cite"><a href="#ref-5">[5]</a></sup><sup class="cite"><a href="#ref-6">[6]</a></sup>

推理时先读完题目。模型给下一项输出分配概率，解码策略从中选出一项，再把选中的 token 接回前文。假如它写了“第二笔不够，跳过”，这句话就成了下一步可用的信息。要是它误写成“发了 5 件”，后面的计算也可能沿着错账走。历史的键和值可以缓存，下一步仍要等本轮解码选定 token。这就是[推理时读题与逐词作答](/2026/11/08/llm-inference-from-token-to-cluster/)给 GPU 的两种工作量。读题可以整段处理，自己写出的答案则逐步回流。

## 四、一笔跳过的订单怎样帮到另一道题

开头那段 Python 要是原样放进语料，模型读到最后一行，预测的是 `print(remaining)` 里的符号和变量名。得把运行结果也写进去，那个 0 才会直接成为预测目标。

换成数学题，图 6 里 $b$ 是处理前的余量，$q$ 是本单需求。若 $q\le b$，新余量 $b'=b-q$，否则 $b'=b$。文字题里的“跳过”两个字，把程序没写出来的这个分支明说了。把订单改成几组想要一起入场的观众，票数和人数都可以换，这个分支还在。

{% visual_svg code-training-and-reasoning/fig-06-stock %}
图 6｜同一笔订单的三种写法。第二笔的条件不成立，公式里的指示函数取 0，这笔一件也没扣。图里对齐的是三种解法，模型内部怎样表示余量还不知道。
{% endvisual_svg %}

程序反复写出这类依赖。变量名把赋值和读取连起来，条件决定哪次赋值生效，循环把同一条规则用在不同输入上。递归还要跟踪哪一层的返回值交给了谁。如果训练让网络更容易把旧值留到需要的位置，代码和文字都可能用上这个特征。只学会缩进、冒号和常见变量名，补全 Python 照样可能进步，库存题却还卡在同一笔账上。

把“有帮助”缩小到一次参数更新，可以算得更确切些。在同一组参数 $\theta$ 上，取一批代码算出预测损失的梯度 $g_c$，再用一批数学题的解答算出另一个梯度 $g_m$。评分公式相同，两批前文提供的训练信号却可能把同一套权重往不同方向推。梯度指向各自损失上升最快的方向。先只用代码，沿相反方向走一小步，步长为 $\eta>0$。数学损失会怎样变？

$$
\theta'=\theta-\eta g_c,\qquad
L_m(\theta')-L_m(\theta)\approx -\eta\, g_m^\mathsf{T}g_c .
$$

右边的内积，就是代码梯度在数学梯度方向上有多大分量，再乘上数学梯度的长度。图 7 固定两根梯度的长度，只转动夹角。夹角小于直角时，沿代码的下降方向走，数学损失在一阶近似下也下降；越过直角，它反而上升。这种方向的一致程度叫梯度对齐。多任务训练会遇到梯度冲突，也确实有研究用类似的内积在小模型上估计不同语料应占多少采样权重。<sup class="cite"><a href="#ref-7">[7]</a></sup><sup class="cite"><a href="#ref-8">[8]</a></sup>

{% raw %}
<figure class="v-figure transfer-widget" id="trace-gradients" data-transfer-widget="gradients"><div data-fallback><svg viewBox="0 0 240 110" role="img" aria-label="60 度的两个梯度，短箭头为沿负代码梯度的更新" style="max-width:320px"><g fill="none" stroke-width="3"><path stroke="var(--chart-blue,#467ab8)" d="M75 85H155m-8-5 8 5-8 5"/><path stroke="var(--chart-red,#ab574a)" stroke-dasharray="5 3" d="M75 85l40-69m-9 5 9-5 0 10"/><path stroke="var(--chart-teal,#367e75)" d="M75 85H55m5-4-5 4 5 4"/></g><g fill="currentColor" font-size="12"><text x="160" y="90">g_code</text><text x="121" y="19">g_math</text><text x="14" y="90">−ηg</text></g></svg><p>单位梯度夹角为 60°，内积为 +0.5。取 η = 0.25，数学损失的一阶变化约为 −0.125。夹角换成 120°，内积与损失变化的符号都会翻转。</p></div><figcaption class="v-caption">图 7｜两根梯度都是单位向量。短箭头是沿代码梯度的反方向走四分之一单位的参数更新。转动虚线的数学梯度，可以看到同一步更新在它方向上的投影。原创二维示意，只计算一阶项。</figcaption></figure>
{% endraw %}

这里假设损失在当前参数附近光滑，步长足够小。夹角恰为直角，一阶项为零，二阶项仍可能有影响。换一批样本，方向也可能变。要是优化器用了动量或按分量调整步长，展开式里应代入实际走出的一步。至于目标任务究竟做得更好（正迁移）还是更差（负迁移），得把模型拿去考一考。

## 五、多读代码的时候，少读了什么

Petty 等人用约 3.74 亿参数的模型，试了开头说的两种配法，每种配方各跑五个随机种子。拿代码占一半的情况来说，一组把 1320 亿个 token 里的 660 亿换成代码，另一组保留 1320 亿个文本 token，再加等量的代码。为了看清多练一倍本身有多大用处，他们还训练了一组 2640 亿 token 的纯文本模型。<sup class="cite"><a href="#ref-9">[9]</a></sup>

{% visual_svg code-training-and-reasoning/fig-08-mixtures %}
图 8｜横条按训练 token 数等比例绘制，B 表示十亿。先比较同为 132B 的两条，再看同为 264B 的两条。跨长度比较时，内容和训练量可能一起变化。根据 Petty 等人图 1 的 50% 代码条件重绘。<a href="#ref-9">[9]</a>
{% endvisual_svg %}

预训练完，再让模型练习把英语句子译成逻辑表达式，整个表达式都写对才得分。比如微调时，“在垫子上”这样的短语只修饰过宾语。到了测试时，让它修饰主语，模型还能译对吗？在简化输出格式的 COGS-vf 上，追加代码组比训练量相同的纯文本组更擅长这类没见过的结构组合。作者还检查了输出的括号能否配平，光靠少写几个错括号，解释不了总体趋势。

换个任务，让模型把主动句变成被动句，更多代码反倒总体上拉低了泛化表现。连保留了全部文本、额外加入代码的那组也出现了这种下降。多位数算术选择题在固定总量组里也没有一路涨，曲线在约 40% 到 50% 代码附近见顶。<sup class="cite"><a href="#ref-9">[9]</a></sup>

Aryabumi 等人用了 4.7 亿参数的模型，两组各读 4000 亿 token。一半文本换成代码以后，BoolQ、HellaSwag 等自然语言推理任务的平均准确率从 49.0% 升到 51.8%，增加 2.8 个百分点。知识问答按答案精确匹配计分，平均分从 9.5% 降到 8.1%。代码题看一次生成的解答能否通过测试，平均 pass@1 从 0.4% 升到 9.0%。<sup class="cite"><a href="#ref-10">[10]</a></sup>

{% visual_svg code-training-and-reasoning/fig-09-transfer %}
图 9｜取 Aryabumi 等人表 2 中训练到 400B token 的两行，后面换配方的 cooldown 阶段没算进来。三行各用一种评分方法，差值均为百分点。<a href="#ref-10">[10]</a> · <a href="/2026/11/27/code-training-and-reasoning/reproduce/aryabumi-table2.json">原始表值</a> · <a href="/2026/11/27/code-training-and-reasoning/reproduce/render-transfer.mjs">绘图脚本</a>
{% endvisual_svg %}

我能想到一个很朴素的解释。程序里反复出现条件和依赖，但挤掉的文章可能恰好写了某个人的出生地。至于哪道错题真是这么丢的分，光看平均成绩查不出来。

开头那两张数学卷子，出自 Zhao 等人的另一组预训练实验。他们拿掉独立的代码语料，按比例从其余类别补足 token 数。夹有代码片段的问题描述、解释和推导仍留在训练集里。图 10 的空心圆是去掉独立代码语料后的成绩，实心菱形是完整配方的成绩。编程题 HumanEval 从 2.44 分升到 24.39 分，数学两行的点却往相反的方向挪了。<sup class="cite"><a href="#ref-12">[12]</a></sup>

{% visual_svg code-training-and-reasoning/fig-10-math %}
图 10｜同一篇论文、同一规模的两个预训练模型。去掉独立程序后，其余语料会补足训练预算。读每一行的两个点，可以看到完整配方使哪些题的分数上升、哪些下降。按 Zhao 等人附录 A.7 的 1B 稠密模型原始表值重绘。<a href="#ref-12">[12]</a>
{% endvisual_svg %}

作者又固定数学语料预算，用那些把推导步骤和符号关系写得更完整的解答替换一部分普通数学文本。部分复杂数学任务受益，GSM8K 等较简单的应用题却可能吃亏。入选的解答通常也更长，内容和形式仍缠在一起。<sup class="cite"><a href="#ref-12">[12]</a></sup>

要是把程序改写成伪代码，还管不管用？Waheed 等人做的是指令微调。他们固定问题，只改答案的写法，有的保留可运行程序，有的给伪代码或用文字编码的流程图，还有的故意扰乱程序的结构或注释。在五个模型家族、八种规模的实验里，某些任务用伪代码或流程图就能取得与原始代码相当的结果。有些程序即使配了误导性的注释，只要表面规律还在，部分测试成绩仍能接近原始代码组。这里固定的是题目，答案写法一换，用掉的 token 数也会变。<sup class="cite"><a href="#ref-11">[11]</a></sup>

<span id="六、为什么许多成绩仍能一起变好" class="ref-anchor"></span>

## 六、续写更准，整道题就会做对吗

图 9 的两组模型都练了 4000 亿个 token，换的是语料。再多给些算力呢？可以接着训练同一套权重，也可以从头训练一个更宽、更深的网络。Kaplan 等人发现，在他们考察的范围里，留出文本上的平均交叉熵随参数量、数据量或训练算力的变化，可以用幂律拟合。这里量的是每个位置平均猜得有多准。<sup class="cite"><a href="#ref-13">[13]</a></sup>

{% visual_svg code-training-and-reasoning/fig-11-scaling %}
图 11｜横轴是训练计算量相对起点的倍数，纵轴是扣掉一个假定损失下限后的相对值。两轴均为对数刻度。示例取指数 −¼，算力乘 16 时纵轴减半。这个指数为讲解而选，图上没有实测数据。幂律的经验依据见 <a href="#ref-13">[13]</a>。
{% endvisual_svg %}

同样多的算力也有不同花法。Hoffmann 等人的 Chinchilla 有 700 亿参数，约为 Gopher 的四分之一，读了约四倍的训练数据。在相近的训练预算下，它在不少下游评测上超过了 Gopher。<sup class="cite"><a href="#ref-14">[14]</a></sup>

拿只有两个选项的题来说，正确选项的概率从 30% 涨到 45%，预测损失已经下降。要是仍选概率更高的那个，整题得分还是零。在开放问答里，“剩 0 件”和“已经发完”也都可以答对，虽然它们的第一个 token 不同。

GPT-3 的 ANLI 评测要求模型在“能推出”“矛盾”和“无法确定”中选一个。看论文表 H.1 的第三轮测试集，少样本提示下，较小的模型大多在随机猜测的 33% 附近，最大的 1750 亿参数模型答对了 40.2%。平均损失可以平滑地降，模型还得把正确选项排到第一，才会多对一道题。<sup class="cite"><a href="#ref-15">[15]</a></sup>

同样一套权重，也可以换个答法。让模型直接交余量，它得在写出第一个答案 token 之前把账算好。让它先写“第一笔剩 2 件，第二笔跳过”，这些中间结果就成了后面可读的前文。给模型几道写了中间步骤的示范，确实能提高它在一些算术和符号推理评测上的成绩。此时训练已经结束，变的是这一次作答能用的计算。<sup class="cite"><a href="#ref-17">[17]</a></sup>

训练时也可以给整段回答打分。例如，让人把几份完整回答排个次序，用这些排序训练奖励模型，再让它给新回答打分，通过强化学习更新语言模型。更新改变的仍是逐步生成时的输出概率，给训练指方向的已经是整段回答的得分。<sup class="cite"><a href="#ref-18">[18]</a></sup>

回到那 6 件货。把“不够就**跳过**”换成“不够就**停止**”，三个数字一个没动，第三位顾客却再也轮不到了。要填的最后一个数从 0 变成 2。如果读代码真教会了模型怎样跟踪一笔没成交的订单，换个场景、改条规则以后，它还应该能填对。

## 参考资料

1. <span id="ref-1" class="ref-anchor"></span>Dai & Le. [Semi-supervised Sequence Learning](https://research.google/pubs/semi-supervised-sequence-learning/). NeurIPS 2015。循环网络的无监督预训练与分类迁移。
2. <span id="ref-2" class="ref-anchor"></span>Luong et al. [Multi-task Sequence to Sequence Learning](https://arxiv.org/abs/1511.06114). ICLR 2016。不同任务共用编码器的设计。
3. <span id="ref-3" class="ref-anchor"></span>Radford, Jozefowicz & Sutskever. [Learning to Generate Reviews and Discovering Sentiment](https://arxiv.org/pdf/1704.01444). 2017 年技术预印本。IMDb 阈值分类与受控生成，表 2、5。
4. <span id="ref-4" class="ref-anchor"></span>Li et al. [Emergent World Representations: Exploring a Sequence Model Trained on a Synthetic Task](https://arxiv.org/abs/2210.13382). ICLR 2023。黑白棋探针与激活干预，第 3、4 节。
5. <span id="ref-5" class="ref-anchor"></span>Vaswani et al. [Attention Is All You Need](https://arxiv.org/abs/1706.03762). NeurIPS 2017。因果遮蔽及各层的序列依赖，第 3、4 节、表 1。
6. <span id="ref-6" class="ref-anchor"></span>Dao et al. [FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135). NeurIPS 2022。片上分块与显存访问。
7. <span id="ref-7" class="ref-anchor"></span>Yu et al. [Gradient Surgery for Multi-Task Learning](https://arxiv.org/abs/2001.06782). NeurIPS 2020。共享参数上的梯度冲突。
8. <span id="ref-8" class="ref-anchor"></span>Fan, Pagliardini & Jaggi. [DoGE: Domain Reweighting with Generalization Estimation](https://proceedings.mlr.press/v235/fan24e.html). ICML 2024。在代理模型上估计跨域更新的效果。
9. <span id="ref-9" class="ref-anchor"></span>Petty, van Steenkiste & Linzen. [How Does Code Pretraining Affect Language Model Task Performance?](https://research.google/pubs/how-does-code-pretraining-affect-language-model-task-performance/). TMLR 2025。图 1 的两类预算对照，图 2–5 的泛化和算术评测。
10. <span id="ref-10" class="ref-anchor"></span>Aryabumi et al. [To Code, or Not To Code? Exploring Impact of Code in Pre-training](https://proceedings.iclr.cc/paper_files/paper/2025/file/c513d1786f85531fac7050947736265f-Paper-Conference.pdf#page=25). ICLR 2025。图 9 取自表 2 的 TEXT-ONLY、BALANCED-ONLY 预训练行。
11. <span id="ref-11" class="ref-anchor"></span>Waheed et al. [On Code-Induced Reasoning in LLMs](https://proceedings.iclr.cc/paper_files/paper/2026/hash/f39cbd56877419229aef90dbe463c182-Abstract-Conference.html). ICLR 2026。指令数据的扰动、伪代码与流程图。
12. <span id="ref-12" class="ref-anchor"></span>Zhao et al. [What Really Improves Mathematical Reasoning: Structured Reasoning Signals Beyond Pure Code](https://proceedings.mlr.press/v306/zhao26k.html). ICML 2026。语料移除与结构化解答重采样。[附录 A.7 的逐项结果](https://arxiv.org/html/2605.19762v1#A1.SS7)。
13. <span id="ref-13" class="ref-anchor"></span>Kaplan et al. [Scaling Laws for Neural Language Models](https://arxiv.org/abs/2001.08361). 2020 年预印本。语言模型损失随规模变化的经验拟合。
14. <span id="ref-14" class="ref-anchor"></span>Hoffmann et al. [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556). NeurIPS 2022。固定计算量时，参数和训练数据的分配。
15. <span id="ref-15" class="ref-anchor"></span>Brown et al. [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165). NeurIPS 2020。上下文少样本评测及第 3.8 节的自然语言推断结果。
16. <span id="ref-16" class="ref-anchor"></span>Sutskever, Vinyals & Le. [Sequence to Sequence Learning with Neural Networks](https://arxiv.org/abs/1409.3215). NeurIPS 2014。第 2 节的条件语言模型与第 3.2 节的逐词解码。
17. <span id="ref-17" class="ref-anchor"></span>Wei et al. [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903). NeurIPS 2022。用解题示例提示模型生成中间步骤。
18. <span id="ref-18" class="ref-anchor"></span>Ouyang et al. [Training Language Models to Follow Instructions with Human Feedback](https://arxiv.org/abs/2203.02155). NeurIPS 2022。偏好排序、奖励模型与强化学习。
19. <span id="ref-19" class="ref-anchor"></span>Devlin et al. [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://aclanthology.org/N19-1423/). NAACL 2019。双向的掩码语言建模。
