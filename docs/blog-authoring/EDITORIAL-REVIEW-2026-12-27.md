# Beyond the Clock · 26 篇博文改稿笔记

2026 年 12 月 27 日 · [逐篇目录](#index) · [六篇参考文章](#reading) · [下一篇怎么写](#next)

我最想挪到文章开头的一段，藏在 [Silemetry](#post-12) 第 6.4 节。原始文件里还找得到测试初期的高温，摘要里却没了。画曲线的数组只留 7200 条，半秒一条，刚好一小时。这时候我已经想看代码，想知道第 7201 条进来时，谁还记得第一条。

可在读到这里之前，我得先看完四种语言的分工、采样接口、负载设计和好几轮关于数据完整性的说明。**不少文章把最像你写的那一段，放在了读者最容易放弃的位置。**

还有些地方，读者刚想知道你怎么选，就被告知要“结合具体条件判断”。其实你已经选了。EdgeControl 宁可漏掉一次手势，也不想让人移动光标时突然改了音量。把这笔账写出来，参数表才值得往下看。

1. **先修读者能看见的错。** [申请管理](#post-07)和 [EdgeControl](#post-13) 的架构图底下都印着同一句制图要求。[IBOT](#post-03) 的图把假设串成了因果。[Apple Health Pro](#post-04) 刚讲完软件的用途，就放了一段越出这个用途的提示词。这里改图和换例子，比在段末添解释管用。
2. **再挑两篇试笔。** 拿 [Silemetry](#post-12) 写一次故障，拿 [x86](#post-19) 讲一个有争议的判断。前一篇值得跟着同一条样本走到底。后一篇可以先承认那四个字节确实省，再摊开译码器要干的活。看完这两篇再动长系列，免得二十多篇都换成同一种开场。
3. **给短文和照片留点空白。** [宝丽来](#post-05) 的黄河滩、[八千里路](#post-06) 的面、[扩容记录](#post-02) 里翻店家旧视频找封胶工艺的习惯都值得留。很难在别人的文章里碰见同样的细节。

<a name="index"></a>

## 逐篇目录

标题打开博客，末列跳到具体改法。**先改** 9 篇，涉及图文冲突、标题没兑现或埋得太深的好材料。**重排** 7 篇，优先调换段落和图表。**局改** 9 篇，保留现有叙述。**原样** 1 篇。顺序按发表日期排列。

| 序号 | 文章 | 建议 | 第一处值得动笔的地方 |
| --- | --- | --- | --- |
| 01 | [你好！欢迎👏](https://leecdiang.com/2025/10/01/hello-world/) | 原样 | [留住开站时的空白](#post-01) |
| 02 | [MacBook Air M4 15寸扩容记录](https://leecdiang.com/2025/10/13/macbook-air-m4-ssd-upgrade/) | 局改 | [把 1300 元买到什么写清楚](#post-02) |
| 03 | [Intel IBOT 与 Arrow Lake Refresh 的软硬件优化](https://leecdiang.com/2026/03/18/silicon-roadmap/) | 先改 | [拆开图里那条未经验证的因果链](#post-03) |
| 04 | [Apple Health Pro：XML 数据解析与 CSV 转换](https://leecdiang.com/2026/04/05/Apple-Health-Pro/) | 先改 | [让那一个非法字符当主角](#post-04) |
| 05 | [带着宝丽来 636 去西北看了看](https://leecdiang.com/2026/06/04/polaroid-636-northwest/) | 局改 | [让黄河滩那句留到最后](#post-05) |
| 06 | [八千里路](https://leecdiang.com/2026/06/06/eight-thousand-miles/) | 局改 | [留下二细、韭叶和二柱子](#post-06) |
| 07 | [我搭的不是 Agent,而是一套工作方式](https://leecdiang.com/2026/06/11/not-an-agent-but-a-workflow/) | 先改 | [让四个空文件先出场](#post-07) |
| 08 | [reliable-web-search：Agent 搜索调用的可靠性设计](https://leecdiang.com/2026/06/19/openclaw-reliable-search/) | 先改 | [用读错一层的 JSON 讲清一次失败](#post-08) |
| 09 | [智算互联（上）：训练吞吐与通信瓶颈](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part1-communication-wall/) | 重排 | [最后一桶梯度晚到了多久](#post-09) |
| 10 | [智算互联（中）：RDMA 可靠性与拥塞控制](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part2-reliability-rethink/) | 重排 | [让中途失踪的第二个包贯穿全文](#post-10) |
| 11 | [智算互联（下）：高性能网卡的芯片架构](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part3-smart-nic-chip/) | 重排 | [512 位通路，多少拍可以空着](#post-11) |
| 12 | [Silemetry：Apple Silicon 持续负载测量工具的开发记录](https://leecdiang.com/2026/08/03/silemetry-from-zero-to-one/) | 先改 | [JSONL 里还有最高温，摘要里怎么没了](#post-12) |
| 13 | [EdgeControl：我把 Windows 笔记本的触控板边缘手势，搬到了 macOS 上](https://leecdiang.com/2026/08/30/edgecontrol-trackpad-edge-gestures/) | 先改 | [从小胡的电脑写到 96 字节的步长](#post-13) |
| 14 | [Agent Step Value: When the evaluator changes the value of a step](https://leecdiang.com/2026/10/14/agent-step-value/) | 局改 | [先让读者算出那个诱人的 +0.3](#post-14) |
| 15 | [数字芯片开发中的 AI Agent 与 MCP 适配](https://leecdiang.com/2026/10/18/rtl-to-gdsii-digital-ic-mcp-20261018/) | 先改 | [从一份少了工艺角的 .lib 读起](#post-15) |
| 16 | [胶片模拟的输入处理与材料建模](https://leecdiang.com/2026/11/01/film-emulation-pipelines/) | 重排 | [把“我仍更偏好 Gloam”从第五节移到开头](#post-16) |
| 17 | [摩托车缸数、动力特性与振动](https://leecdiang.com/2026/11/01/motorcycle-cylinders-displacement-vibration/) | 重排 | [同一辆 CB650R，为什么一回第一，一回垫底](#post-17) |
| 18 | [同样的矩阵乘法，为什么能差几个数量级？](https://leecdiang.com/2026/11/03/gemm-languages-to-architecture/) | 先改 | [让编译器说说它改了哪一层循环](#post-18) |
| 19 | [为什么我觉得 X86 指令集 就是一坨狗屎](https://leecdiang.com/2026/11/04/why-x86-is-a-mess/) | 先改 | [让标题和正文像同一个人在说话](#post-19) |
| 20 | [PFC、Credit 与 ready/valid：流控机制比较](https://leecdiang.com/2026/11/05/flow-control-from-pfc-to-backpressure/) | 局改 | [同是 400G，97.7 KiB 和 128 KiB 各管什么](#post-20) |
| 21 | [性能模型的形式与硬件落点：Roofline、Amdahl、CPI 与存储层次](https://leecdiang.com/2026/11/06/architecture-performance-equations/) | 重排 | [把面板变成一道能做错的题](#post-21) |
| 22 | [大模型推理的执行机制与性能约束](https://leecdiang.com/2026/11/08/llm-inference-from-token-to-cluster/) | 重排 | [从第六节那两个朝相反方向走的数写起](#post-22) |
| 23 | [大模型训练和推理中的通信](https://leecdiang.com/2026/11/25/llm-training-inference-communication/) | 局改 | [把两笔 128 KiB 放在一起对照](#post-23) |
| 24 | [通信原语背后的 RDMA ——理解四种 RDMA 操作](https://leecdiang.com/2026/11/25/rdma-four-operations/) | 局改 | [先看 4 KiB 到了哪儿，再查缩写](#post-24) |
| 25 | [读代码能让大模型更会做推理题吗？](https://leecdiang.com/2026/11/27/code-training-and-reasoning/) | 局改 | [让“跳过”那笔订单早点碰到代码](#post-25) |
| 26 | [我的 FPGA 开发工作流](https://leecdiang.com/2026/12/27/fpga-multi-agent-workflow/) | 局改 | [把可能漏跑的那条用例提前](#post-26) |

按 [发布归档](https://github.com/leecdiang/leecdiang.github.io/blob/8fa98ecc53d3025ea1aad6a999e5f0d97f1c6334/archives/index.html) 的 26 个独立地址逐篇读。第 01–25 篇的行号打开[源码 a3a69203](https://github.com/leecdiang/myblog-source/tree/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts) 中的 Markdown。第 26 篇尚未收入这版源码，行号指向发布版 HTML。未发布的写作模板、相册页和项目页不计入。

引用块是试写，标明“原句”的地方照录。新加的假设、算例和复查结果各自标出。以下是改稿建议，博客正文仍是原版。

<a name="post-01"></a>

## 01　你好！欢迎👏

**原样 · 留住开站时的空白**　[原文](https://leecdiang.com/2025/10/01/hello-world/) · [返回目录](#index)

[L3–12](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/hello-world.md?plain=1#L3-L12) 就是整篇。标题打了个招呼，描述里交代了测试 Hexo 和 NexT，往下没有正文。读者已经知道第一篇文章为什么在这儿了。连那个 👏 都值得留。别倒填一段建站初心，也不用给它补上今天的技术文简介卡。

唯一可选的校对是把描述里的 `hexo + next` 写成 `Hexo + NexT`。我会保留当年的写法。

<a name="post-02"></a>

## 02　MacBook Air M4 15寸扩容记录

**局改 · 把 1300 元买到什么写清楚**　[原文](https://leecdiang.com/2025/10/13/macbook-air-m4-ssd-upgrade/) · [返回目录](#index)

最有意思的是 [L21](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L21)、[L31–39](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L31-L39)。原先想撑到过保，半年就撑不住了。选店时还去翻人家早期的视频，看他们用什么胶。这个细节比“性价比高”有用得多。把 [L23](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L23) 的封边图挪到两种工艺的对照处。[L33](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L33) 只需讲清胶是停在四周，还是渗进芯片底下。寄生参数和抗跌落表现没有这台机器的测量可对照。

[L62](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L62) 说测速差别不大，[L82](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L82) 又单列“性能提升”。前者贴着截图，留前者。把 [L68–90](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/macbook-air-m4-ssd-upgrade.md?plain=1#L68-L90) 的清单和推荐语换成一笔自己的账，保留保修和返修顾虑。若能找到扩容前同条件截图，再并排写读写值和单位。

> 买的时候觉得 256 GB 怎么也够我用到过保，结果只撑了半年。这次花了 1300 元，折腾了大概三个小时，换到 1 TB。跑了下 Blackmagic，比原来快了一点，差得不多。能把摄影原片往里倒，我觉得这钱就花得值。至于保修、虚焊和以后出二手的麻烦，还得自己担。

<a name="post-03"></a>

## 03　Intel IBOT 与 Arrow Lake Refresh 的软硬件优化

**先改 · 拆开图里那条未经验证的因果链**　[原文](https://leecdiang.com/2026/03/18/silicon-roadmap/) · [返回目录](#index)

最大的问题在 [L78](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L78)。图里把 D2D 提频、PMU、动态重写、大小核调度和 1% Low 串成了五步，还写着“为实时优化支付的性能税”。[L30](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L30)、[L49](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L49)、[L69](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L69)、[L79](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L79) 和末章一直在替这张图收回承诺。读者最后会记得那根箭头。

把 [L19](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L19) 有出处的规格放在一边，把 [L51–55](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L51-L55) 的候选机制放在另一边。表 1 右栏改为“二进制优化的可能做法”，去掉编译器只能用静态信息的暗示。[L63](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L63) 的两代延迟要给配置和出处，找不到便撤掉数字。[L89–97](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silicon-roadmap.md?plain=1#L89-L97) 的帧生成只需交代一次。建议改题《D2D 最多提高 900 MHz，怎么单独看 IBOT 的收益？》。

> 这次 Intel 把 D2D 频率最多往上提了 900 MHz，还给现成的游戏加了个二进制优化工具 IBOT。假设一款游戏的慢帧少了，哪一项帮了忙？找一款支持单独开关 IBOT 的游戏，在同一台机器上固定内存设置和游戏版本。开、关各重复跑同一个场景，看原生帧的耗时分布。这样能估计这台机器上开关 IBOT 的差值。D2D 单独贡献了多少，这组对照答不了。

这是建议的对照设计。文中没有这组跑分，图也别画成已有结果。

<a name="post-04"></a>

## 04　Apple Health Pro：XML 数据解析与 CSV 转换

**先改 · 让那一个非法字符当主角**　[原文](https://leecdiang.com/2026/04/05/Apple-Health-Pro/) · [返回目录](#index)

[L79](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L79) 刚讲清工具的能力范围，[L81](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L81) 紧接一大段要求模型给人强制分级的提示词，[L83](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L83) 还有配图。把这组示例一起换成“按来源列出每天有几条记录，标出没有记录的日期”。设备名替换的说明照留，别据此宣称整份 CSV 已匿名。下载入口和平台信息仍放前面，15 类文件表放在操作步骤后供查找，正文接 [L100](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L100) 的 `\x0b`。

> 有用户导出来的 XML 超过了 13 GB。里面偶尔夹一个 `\x0b`。要是用 `f.read().replace()`，为了删这么一个字符，得先把整个文件读进来。CleanStream 每次读一块，洗完这块再读下一块。

[L88](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L88) 图底“保证大文件不会撑爆”删掉。把 O(1) 明确标在固定块长的清洗缓冲区上。[L92](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L92) 的标题写 15 GB+，[L94](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/Apple-Health-Pro.md?plain=1#L94) 只给了超过 13 GB 的例子，小节标题干脆叫《清理 XML 时要把整个文件读进来吗？》。重复的 `type` 和 `unit` 交给下一段，88 万行是分卷阈值，约 90 MB 是当时单卷的大小。

<a name="post-05"></a>

## 05　带着宝丽来 636 去西北看了看

**局改 · 让黄河滩那句留到最后**　[原文](https://leecdiang.com/2026/06/04/polaroid-636-northwest/) · [返回目录](#index)

青海湖那张，底下一道弧线从湖水里拐上了岸，读到 [L23](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L23) 才知道是漏液。到了张掖，明明叫七彩丹霞，照片里几乎只剩金黄和黑。[L55](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L55) 那句“没能拍出丰富的颜色”放在这里很妙。这两张都值得留。[L59](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L59) 去时就惦记着回来拍电视塔，也留。相机从第比利斯旱桥集市带回来的来历，描述里已经有了。

[L35](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L35) 的“山清水秀”可停在“柏树山”，[L43](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L43) 留“黑独山，风沙很大”。[L71](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L71) 把每天开车、无力选片修图的原因挪到第一张照片前面，删去感谢相机的半句。最后一张，桥在远处，孩子就在脚边玩沙。配上 [L69](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/polaroid-636-northwest.md?plain=1#L69) 原句，停在这里。

> 兰州，黄河滩。看到在黄河边长大的孩子们，想到海边长大的自己。

<a name="post-06"></a>

## 06　八千里路

**局改 · 留下二细、韭叶和二柱子**　[原文](https://leecdiang.com/2026/06/06/eight-thousand-miles/) · [返回目录](#index)

[L17–19](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L17-L19) 的“山河并不温顺”“壮丽得近乎慷慨”把照片都解说完了。删掉这块引语。拿 [L37](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L37)、[L41](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L41) 开场，路线图跟在面后头。

> 从成都出发，在硬卧上摇了一夜。这趟绿皮很颠很吵，早上七点到兰州。拿到车先去吃了碗牛肉面，选了最妥当的二细。

[L70](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L70) 称两次骨头、[L125](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L125) 趴在地上刨土、[L140](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L140) 嫌旅拍烦、[L238](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L238) 兔狲没上班，语气都别抹平。[L146](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L146) 从景区切到工业区，照片和图注已经够了。要留一句，我会留“矿车、盐田和人”。[L210](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L210) 把那句很长的美术史概述拆开，先写自己嫌塑像辣眼睛，再写进 3 号窟看哪两幅画。顺手把 [L76](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L76) “光棱塔”两边的引号摆正，[L179](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L179) “颠都够呛”改为“颠得够呛”。

[L255–257](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L255-L257) 回兰州换了两种面，末了还想把粗细都吃满。这个结尾自己找到了开头。最后四张照常放。那张树荫下的茶桌跟 [L255](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/eight-thousand-miles.md?plain=1#L255) 的三炮台正好接上。

<a name="post-07"></a>

## 07　我搭的不是 Agent,而是一套工作方式

**先改 · 让四个空文件先出场**　[原文](https://leecdiang.com/2026/06/11/not-an-agent-but-a-workflow/) · [返回目录](#index)

建议改题《Agent 说记好了，四个 JSONL 全是空的》。现在英文摘要先把两次失误讲完，[L41–61](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L41-L61) 又起了两回头，读到 [L196](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L196) 才看到出事现场。直接拿 [L196](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L196) 和 [L200](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L200) 开篇。

> 第一次让它查 Purdue 的 GRE 要求，回来报了四件事。检索记了，来源存了，结论写了，审批也排上了。可 validator 一跑，四个 JSONL 文件全是空的。倒是给我看的那份摘要已经更新了。
>
> 还有一次，校验过了。打开一看，我明明什么都没拒绝，记录里却多了个 `rejected`。

第二段接校验器为什么容不下 `no_action_required`，以及 Agent 怎样改了状态才通过检查。再给状态表和 [L286](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L286) 那个日期错了两天的例子。读者这时才需要知道谁能动脚本、谁能改选校记录。两篇论文移到分工段后的小注，留下适用条件。

[L66](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L66) 图 1 底部有一句“2D 分层：层级只由顺序和缩进表达，不用透视和阴影。”这是画图要求，发布页能读到，直接删。[L153–167](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L153-L167)、[L356–374](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L356-L374) 又轮流给角色下定义。留 [L324–332](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/not-an-agent-but-a-workflow.md?plain=1#L324-L332) 的晨检去向，停在需要我自己选路线的那一步。

<a name="post-08"></a>

## 08　reliable-web-search：Agent 搜索调用的可靠性设计

**先改 · 用读错一层的 JSON 讲清一次失败**　[原文](https://leecdiang.com/2026/06/19/openclaw-reliable-search/) · [返回目录](#index)

建议改题《Gemini 给了正文，我的搜索插件却报了 no_results》。[L25–43](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L25-L43) 的英文摘要、更新栏和正文抢着介绍项目。把 6 月 26 日的更新缩成版本注，明确原型和 npm v0.4.0 各用哪段代码。先讲 [L455–507](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L455-L507)。

> Gemini 已经把正文送回来了。我的 wrapper 去读 `rawRecord.content`，正文却在 `rawRecord.result.content`。中间少写了一个 `.result`，搜索就从“有结果”变成了 `no_results`。后来清调试代码，正则写宽了，连刚补上的解包逻辑也给删了。

紧接着放那份响应和解包代码，再讨论解析失败和空结果各怎么处理。把 [L107–141](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L107-L141)、[L645–652](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L645-L652)、[L1241–1276](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L1241-L1276) 的检查项并到一条 `AttemptRecord` 旁，让人对照字段读。另选超时这一件事讲透，[L765–784](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L765-L784) 保留两版流程和测试。[L774](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L774) 的 `signal.abort()` 改成 [`controller.abort()`](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort)，测试检查的才是 [`signal.aborted`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/aborted)。

第 4 节的安装向导、平台表和命令适合放在文末备查，保留真实调用的额度提示和日志脱敏说明。最后写 [L1163](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/openclaw-reliable-search.md?plain=1#L1163) 那次迁移，旧插件也注册了同名工具。新版单独跑通了，放回宿主，先调用的还是旧版。这个结尾比末尾六项能力清单好。

<a name="post-09"></a>

## 09　智算互联（上）：训练吞吐与通信瓶颈

**重排 · 最后一桶梯度晚到了多久**　[原文](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part1-communication-wall/) · [返回目录](#index)

[L24](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L24) 起的英文摘要、系列说明、前两节 MFU 的铺垫，可以让位给 [L85](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L85) 的最后一个桶。保留系列入口，英文摘要收进折叠区。第一问改成“这次 AllReduce 变慢了，训练会跟着慢多少？”

> 反向传播还没结束，第一桶梯度已经在传了。它晚一点到，后面的计算也许能把这点时间吃掉。换成最后一桶，反向已经算完，优化器就只能等。现在看一眼这批梯度要过的交换机。

接 [L303](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L303) 的 32 个 400G 下行和 16 个 400G 上行。若所有下行同时向外发，均分 6.4 Tb/s，上限就是每路 200 Gb/s，先不计开销。把 [L353](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L353) 的 1 MiB 放到这条路上。在 400G 链路上把这些字节发出去要约 21 µs，按均分的 200 Gb/s 则要约 42 µs。计算还剩多久？这两个数只算发数据的时间，完整的 AllReduce 还得看算法和轮数。

保留 MFU 公式，[L73–83](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L73-L83) 标明各项按互斥时间段计，别把等通信的同一段时间又算进同步。五类并行用 [L208](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L208) 的表导航，算法细节链到[十一月那篇](#post-23)。[L408–448](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part1-communication-wall.md?plain=1#L408-L448) 三次收尾合成一个问题，把最慢的 rank 交给中篇去查。

<a name="post-10"></a>

## 10　智算互联（中）：RDMA 可靠性与拥塞控制

**重排 · 让中途失踪的第二个包贯穿全文**　[原文](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part2-reliability-rethink/) · [返回目录](#index)

[L176](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L176) 的三个层次和 [L205](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L205) 的重传范围值得提前。可以自拟一个四包例子，标清是示意。

> 假设一条消息拆成四个包。接收端先后看到了 1、3、4，迟迟等不到 2。第 3、4 包留得住吗？发送端得从 2 开始重发到 4，还是补一个 2 就行？这取决于接收端记住了什么。

接 [L205–224](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L205-L224)，用缺口讲 Go-Back-N、选择性恢复和 IRN。再往前倒，讲 PFC 如何减少溢出，顺着 [L146](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L146) 的 A、B、C 问哪条没走热点的流也可能被停掉。拥塞标记和源端调速用 [L115](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L115) 时序图讲。到 [L273](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L273) 另问一句，3、4 已经写到各自的位置，整条消息可以报完成了吗？把“到达、放置、完成”分开。

[L305](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L305) 表与 [L317](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L317) 主观色阶重复，留有文字依据的表。[L286](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L286) 和 [L288](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L288) 合成一句。SHARP 与 CGRA 移到延伸阅读，[L440](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L440) 的验证目录正文只展开一个丢包和一个乱序用例。[L493](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part2-reliability-rethink.md?plain=1#L493) 删去 N30 的预告，下篇只点到了 N20。保留 IRN 论文的测试条件。

<a name="post-11"></a>

## 11　智算互联（下）：高性能网卡的芯片架构

**重排 · 512 位通路，多少拍可以空着**　[原文](https://leecdiang.com/2026/06/28/ai-compute-interconnect-part3-smart-nic-chip/) · [返回目录](#index)

[L23–43](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L23-L43) 在第一个模块出现前先交代了好几遍范围。让 [L316](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L316) 的通路做第一道题，把通用架构说明放在图 1 下。

> 总线宽 512 bit，跑在 1 GHz，单向每秒最多搬 512 Gbit。假定要在这条总线上搬 400 Gbit/s，每拍要么搬满要么不搬，平均每 32 拍至少得有 25 拍干活。剩下 7 拍，仲裁和等数据够不够用？

由原算例可以再走一步。假如每 32 拍恰好用了 25 拍，其中两拍只带了一半有效字节，那就只够搬 384 Gbit/s 了。这是算内部总线。换算到 400G 端口时，先标出哪一段载有包头，哪一段只搬有效载荷。用 [L120](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L120) 的 PCIe 单向预算和 [L187](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L187) 的活跃 QP 工作集继续问，两端字节数如何对应，等上下文时哪一级先断粮。

把 [L227](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L227) 的 QP Reset 碰上重传写成验证问题。[L360–476](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L360-L476) 的均衡、FEC、自研 IP 和 [L609](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L609) 的光互联组成文后专题，芯片特定断言只引公开材料。末尾拿 [L655](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L655) 试验清单里的大小包和单双向两组对照回看开头的 7 拍。[L712–768](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/ai-compute-interconnect-part3-smart-nic-chip.md?plain=1#L712-L768) 关于行业机会的泛论可以收短。

<a name="post-12"></a>

## 12　Silemetry：Apple Silicon 持续负载测量工具的开发记录

**先改 · JSONL 里还有最高温，摘要里怎么没了**　[原文](https://leecdiang.com/2026/08/03/silemetry-from-zero-to-one/) · [返回目录](#index)

[L42](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L42) 问的是第几分钟开始降频，现有正文最有把握回答的却是，为什么文件里有高温、摘要里看不到。建议题目《Silemetry 怎么漏掉了开头的最高温》，从 [L640–655](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L640-L655) 开始。

> 有一版 Silemetry，测试跑久了，开头测到的最高温会从摘要里消失。翻 JSONL，那条记录还在。
>
> 测试结束时，我拿画温度曲线的 `samples` 算了次最大值。这个数组只留最近 7200 条。要是半秒采一次，跑满一小时，下一条就会把第一条挤掉。
>
> 现在每来一条样本，`RunAccumulator` 就跟着更新一次。曲线爱滚多久滚多久。
>
> 还有个问题。假设两个传感器这回一个报 70 ℃，一个报 90 ℃，摘要该记哪个数？按早期的算法，会记成 80 ℃。

70 和 90 是演算用的数。接 [L276–287](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L276-L287)，给出 Average 和 Hottest 这两个字段，以及那条锁定峰值取自后者的测试。[L869](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L869) 的写盘失败恰好相反，摘要可能完整，曲线却短了。把这三处放一起，读者就知道为什么要分开存，为什么 Compare 要再查一次磁盘。第 1 节示例中的第六分钟仍用假设语气。

并发故障另设一节。把 [L794](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L794) 的 `await` 拆给读者看。后台队列还在 `wait_next`，Swift 在 `await` 处挂起，`stopTelemetry()` 进来释放同一个句柄。等读者看见这个顺序，再告诉他修复时把 wait 和 destroy 排进了同一条串行队列。[L816](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L816) 的 `0 > 0` 是另一个独立小错，用两句写明序列号从 1 开始就行。

[L105](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L105) 图题直接标 Rust 静态链接和 C ABI。删去“不是堆技术栈”的自辩。[L1006–1103](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/silemetry-from-zero-to-one.md?plain=1#L1006-L1103) 只留前文没说过的限制和 Agent 实际参与的部分，70/70、CI 环境、DMG 实机检查各写一次。

<a name="post-13"></a>

## 13　EdgeControl：我把 Windows 笔记本的触控板边缘手势，搬到了 macOS 上

**先改 · 从小胡的电脑写到 96 字节的步长**　[原文](https://leecdiang.com/2026/08/30/edgecontrol-trackpad-edge-gestures/) · [返回目录](#index)

小胡这台小米是很好的开头。[L37–41](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L37-L41) 连解释了三遍触觉的重要性，写一回手指怎么动就好。把 [L116–122](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L116-L122) 移到十五版更新表之前。

> 在小胡的小米 Book Pro 14 上，手指从机身滑进触控板，沿着边往上推，音量每走一格，指尖就振一下。我想把这一格一格的手感搬到 Mac 上。第一步，先把触点坐标读出来。
>
> 我起初按 80 字节找下一个触点，坐标怎么都对不上。把缓冲区逐字节打出来，对着手指的位置看，这台 Air 上相邻两条触点记录的起始地址差了 96 字节。

接上重定向后日志迟迟不出来，插个 `fflush` 才看见回调，再讲为什么往上滑时 y 反而增大。[L56](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L56)、[L60–66](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L60-L66) 和 [L146](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L146) 的规则合并为一次手势的两个起点。错过一次要再划一下，误触一次却会动到音量，这就是取舍。[L83](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L83) 的原型 350 ms、[L128](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L128) 的 450 ms 和 [L141](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L141) 打字后 350 ms 分开标版本和计时起点。

[L171](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L171) 图底同样混入“2D 分层”制作说明，删掉。版本表后置。[L179](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L179)、[L189–195](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/edgecontrol-trackpad-edge-gestures.md?plain=1#L189-L195) 合成一条 v1.7.3 验证记录，写清这台 Air 上的 76 个测试、Universal 2 构建和还缺验证的 Intel Mac 与外接触控板，保留 DDC 的实验状态。

<a name="post-14"></a>

## 14　Agent Step Value: When the evaluator changes the value of a step

**局改 · 先让读者算出那个诱人的 +0.3**　[原文](https://leecdiang.com/2026/10/14/agent-step-value/) · [返回目录](#index)

[L28–40](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L28-L40) 连着使用 channel、configuration、intervention 和 measurement procedure，读者得先学术语。[L95–102](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L95-L102) 那张四格表给得太晚。先让读者跨对角线减一次，再给正确的两次减法。英文原稿可以这样开。

> The score was −0.2 before the step and +0.1 after it. So the step helped by 0.3, right?
>
> Look at the row labels in this toy example. We took the first score from the direct evaluation and the second from the generated view. Keep the evaluation fixed and we get two answers. The direct score rises from −0.2 to +0.4. The generated-view score falls from +0.5 to +0.1.

接着定义 ASV。[L107–113](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L107-L113) 的图中文字和双份图注统一成英文，注明示例。[L121–131](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L121-L131) 的 1,100、1,004、975 分别是总数、首次完整和复评完整。把 48.3% 与 0.3% 放在 975 旁，保留配对、四种组合与区间。接着写稳定分歧的 468 步里有 218 步和 250 步分别朝相反方向变号。

[L194](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L194) 的 97/100 和 0/100 要带上 parser 这个主语。保留 [L206](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L206) 的 128 与 512 token 区别、其他干预和人工核查限制，在 [L221](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L221) 无需重述。[L223](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L223) 的 “repaired” 暗含方向有标准答案，改成 “For the 65 retrievals that yielded an artifact, mean gain rose from −1.915 under the baseline contract to +3.894 under the source-only contract.” 结尾留核验步骤，[L246](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/agent-step-value.md?plain=1#L246) 只补前面没交代的范围。

<a name="post-15"></a>

## 15　数字芯片开发中的 AI Agent 与 MCP 适配

**先改 · 从一份少了工艺角的 .lib 读起**　[原文](https://leecdiang.com/2026/10/18/rtl-to-gdsii-digital-ic-mcp-20261018/) · [返回目录](#index)

[L489](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L489) 比开头那段公司愿景更值得提前。题目可以用《芯片设计接上 MCP 以后，谁来验收那份 .lib？》。设一个假想失败，接原文的公开案例。

> 工具跑完了，Liberty 文件也能读。假设要算 36 组工艺、电压和温度条件，交回来的库里只找得到 35 组，这次算过了吗？我会先拿任务清单和库文件对一遍。缺的那组，翻多少页调用日志也补不回来。

[L497–527](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L497-L527) 直接写清完整基准 229 个单元，迭代时选两个单元、覆盖 36 组条件，约 55% 到 95% 是这个工作流的综合验证评分。把同时改了哪些东西放表下。删去 [L511–515](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L511-L515) 里“95% 的芯片设计”及“量产签核成功率”两种假想误读。真要看验收方法，读者会关心哪一项失败直接归零。

[L57](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L57) 和 [L59](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L59)、[L87–91](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L87-L91)、[L320–324](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L320-L324) 各留一次，把公司资料并进 [L139](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L139) 和 [L328](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L328) 的表。保留资料日期，拆清评估、产品声明与可调用的接口。图 1 的柱高和图 3 的坐标若没有判据，换成具体的工具名和报告名。[L390](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L390) 的 query/exec、[L422](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L422) 的脚本更快、[L603](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L603) 的放宽时钟约束都保留。收在 [L689](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rtl-to-gdsii-digital-ic-mcp-20261018.md?plain=1#L689) 那张有 seed 和超时的示例任务单，标为拟议接口。从这里链接到十二月的 [FPGA 工作流](https://leecdiang.com/2026/12/27/fpga-multi-agent-workflow/)。

<a name="post-16"></a>

## 16　胶片模拟的输入处理与材料建模

**重排 · 把“我仍更偏好 Gloam”从第五节移到开头**　[原文](https://leecdiang.com/2026/11/01/film-emulation-pipelines/) · [返回目录](#index)

[L20](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L20) 还在说拍照，半句后就成了“所涵盖的不同技术对象”。[L140](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L140) 的前半句才是一个拍照的人翻这么多资料的好理由。去掉后半段自我辩护，先把 [L70–80](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L70-L80) 的日落摆出来。

> 最近用 Gloam 拍照。几家的公开样片看下来，论成片，我还是喜欢 Gloam。
>
> 看看 Halide 放出来的这两张日落。先看山脊左边两根细细的剪影，位置一模一样。往上看，右图贴着山脊的那片云亮了许多，云里的暗纹也更深。这两张用的是同一份 ProRAW，换了个显影方法。

这时再放 No Fusion 那对只固定了场景的照片。[L176](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L176) 的细节也值得往前挪，macOS 1.3.7 默认配的是 Supra Endura，跟着指南练却用 Portra Endura。都选了 Portra 400，相纸已经换过一次。

技术部分可以另起一节《都在查表，表里存的是什么？》。从 [L212](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L212) 两个 RGB 值相同的像素讲到光晕，再把 [L468](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L468) 的 192×192×81 表怎样预先算成 192×192×3 提上来。保留 [L421](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L421) 的三个通道与 81 个未知数。价格、平台、核查日期随附表走，把 [L328](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L328)、[L338](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L338) 的“本轮”换成日期，删去 [L297](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L297) 无关的销量声明。[L485–500](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/film-emulation-pipelines.md?plain=1#L485-L500) 只标一次“尚未同条件实拍”。收尾就问 Gloam 能否导出这张成片对应、且 SpektraLab 能读的原片。

<a name="post-17"></a>

## 17　摩托车缸数、动力特性与振动

**重排 · 同一辆 CB650R，为什么一回第一，一回垫底**　[原文](https://leecdiang.com/2026/11/01/motorcycle-cylinders-displacement-vibration/) · [返回目录](#index)

[L20–24](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L20-L24) 三段把图 1 的意外先讲没了。标题可以直接借这组名次。开场把年款资料和道路测试分开，先给读者看 [L32–34](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L32-L34) 的秒数。

> Dueruote 把 MT-07、Trident 660 和 CB650R 拉到一起测。起步跑到 130 km/h，本田只花了 5.9 秒，三辆里最快。给它 80 km/h 的初速，再跑到 130，这回花了 8.4 秒，排在最后。
>
> 后一项有个条件。挂最高挡，不许降挡。

图下注明 2021 年同场测试。[L270–276](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L270-L276) 合成一句，直接过到 [L544–547](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L544-L547) 的假想齿比。发动机扭矩从 60 降到 55 N·m，乘上 1.5，轮胎推力反倒多了 37.5%。[L549](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L549) 的“这解释了”说过了头。算例说明降挡能改变什么，手头没有三辆样车完整的挡位和转速记录。2024 年的峰值表留给下一节。

振动另起一问。图 6 两辆单缸在 90 km/h 的车把读数相差 2.46 倍。接 [L1371](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L1371) 那辆 70 cc 的车，发动机没换，换车把橡胶支承，在论文给定的巡航区间，两轴测值从 8.276 降到 4.082 m/s²。两项试验各标工况和测量方向。保留 [L1373](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L1373) 的暴露提醒。[L1377–1379](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L1377-L1379) 两段选车总结可删，在 [L1375](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L1375) 的手、脚、座垫停笔。[L1579](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/motorcycle-cylinders-displacement-vibration.md?plain=1#L1579) 删去“复核发布内容、网站样式”这类编辑记录。

<a name="post-18"></a>

## 18　同样的矩阵乘法，为什么能差几个数量级？

**先改 · 让编译器说说它改了哪一层循环**　[原文](https://leecdiang.com/2026/11/03/gemm-languages-to-architecture/) · [返回目录](#index)

[L15–32](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L15-L32) 反复提醒不要比较语言。读者看完标题会找实测的数量级，[L155](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L155) 才知道正文没报时间。可以改成《把 j 和 k 换个位置，矩阵乘法变了什么？》，用 [L201](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L201) 和 [L232](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L232) 两段 C 开场。保留原题则请给出一对同条件的计时和结果检查，标清两端到底跑了什么。先用原文就能算的例子。

> 矩阵按行存，1024 列，FP64。内层跑 k，读完 `B[k*N+j]`，下一次读 B 要往后跳 8192 字节。把 j 换到最里层，下一个数挨着它，只隔 8 字节。乘加次数没变。再看 C，原先算完一个元素才写一次，现在得回头更新一整行。

这时再看编译报告。[L269](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L269) 对 C 反复更新的提醒要留。用 [L316](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L316) 的 24 KiB 和 96 KiB 挑战“块越大越好”。[L483](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L483) 和 [L485](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L485) 删一处。保留图 3 里假设的带宽和峰值，[L395](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L395) 的 85.33 FLOP/Byte 明标理想冷启动，别混用缓存热了以后的流量。浮点舍入条件留在结果旁。

**这次审读的复查**　发布包的两份脚本与源码一致。随文 Python 小例子循环 3 次、NumPy 50 次，下载版默认各 5 次。在小例子旁标清循环次数，顺手链接 [L544](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/gemm-languages-to-architecture.md?plain=1#L544) 的下载版说明。C、Python 的造数方式也不同，跨脚本比语言会混入输入差异。

在 arm64 环境用 Apple Clang 21.0.0，进入[附件源码目录](../../source/_posts/gemm-languages-to-architecture/reproduce/)后可以看向量化报告。

```sh
cc -O3 -march=native -std=c11 -D_POSIX_C_SOURCE=200809L \
  -Rpass=loop-vectorize -Rpass-missed=loop-vectorize \
  -c scripts/benchmark_c.c -o /dev/null
```

这次编译时，C 文件第 28 行的 k 循环没有向量化，编译器估计收益不大。第 39、53 行的 j 循环都报告向量宽度 2、交错数 4。C 的 N=37、128、512 和 Python 的 N=128 各跑 7 次，均过脚本自带的误差检查。换循环顺序时，编译器的选择也变了。耗时差里有多少来自缓存，仍需独立对照。把这段当作复查线索，别署成原作者当时的测试。

<a name="post-19"></a>

## 19　为什么我觉得 X86 指令集 就是一坨狗屎

**先改 · 让标题和正文像同一个人在说话**　[原文](https://leecdiang.com/2026/11/04/why-x86-is-a-mess/) · [返回目录](#index)

题目有脾气，进正文却先读到“本文据此讨论”，[L31](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L31) 和 [L245](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L245) 又各解释了一次自己没有看不起谁。保留标题的火气，把 X86 改为 x86，顺掉多余空格。拿 [L82](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L82) 里真用汇编器核过的四个字节开头，允许这个例子先替 x86 说句好话。

> `48 83 07 01`。把 RDI 指向的那个 64 位整数加一，四个字节就写完了。我拿 GNU as 和 objdump 核过，确实挺省。
>
> 可要我来画取指前端，先得弄清楚下一条指令从哪个字节开始。读到 `48` 还不行，读到 `83`，知道后面还得有个立即数了。那立即数在哪儿？

跟图 3 逐字节解，让读者看 `07`（ModR/M）怎么决定这里不用再读 SIB 或位移。可以再给一个待汇编核对的例子。把 `[rdi]` 换成 `[rdi+8]`，让读者预测多出来的那个字节插在哪儿，核过再发。编码可查 [Intel 指令手册卷 2A](https://pdos.csail.mit.edu/6.828/2016/readings/ia32/IA32-2A.pdf) 的寻址表和 ADD 条目。普通单线程读改写、条件标志和非原子前提保留。[L140](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L140) 那句“识别 RTL 死逻辑”值得接 x86S。[L195](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L195) 图 7 将 A64 和 RV64 合写成“已知边界”，与 [L47](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L47) 提过的压缩指令不够贴合。拆栏或注明只画基础 RV64I。

[L144–152](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L144-L152) 为一个算不出来的金额占了一整图。撤掉加总和图 5，文献保留在短注。[L165](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L165) 的 3%–10% 紧跟年份、微基准触发条件和估算方法，后面不必再抄一遍。[L231](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/2026-11-04-why-x86-is-a-mess.md?plain=1#L231) 的六个假设任务也不用算百分比。最后落在那台只有 x64 驱动的仪器上，就算其余五件事都能做，偏偏交不了实验报告。别再在末段替全行业找共识。

<a name="post-20"></a>

## 20　PFC、Credit 与 ready/valid：流控机制比较

**局改 · 同是 400G，97.7 KiB 和 128 KiB 各管什么**　[原文](https://leecdiang.com/2026/11/05/flow-control-from-pfc-to-backpressure/) · [返回目录](#index)

[L29](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L29) 的两进一出已经足够开场。把 [L22](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L22) 的协议点名换成 [L279](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L279) 的问题。这个叫 `credit` 的寄存器，是谁在什么时候给它加一的？第二处适合停下来算的是图 9，可以反过来问。

> 400 Gb/s 的链路给了 128 KiB 的循环额度。按线速发，约 2.62 µs 就花完了。要是额度转一圈得 4 µs，平均速率最多约 262.1 Gb/s。接收端就算已经腾出了位置，消息还在回来的路上，发送端也得等。

[L88](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L88) 的 97.7 KiB 是暂停生效之前得接住的量，和这里的循环额度分开。[L226](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L226) 让读者数 B 在第几个沿才被接走。断言下方直接写“第 2、3 个沿都得守住 B，第 4 个沿才交出去”。检查整个 FIFO 是否漏拍另需计数或数据比对，别给这条保持断言加戏。

[L146](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L146) 关于 ECN 与 PFC 可能观察不同队列或缓冲池、[L273](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L273) 关于立即数和接收 WQE 的句子都留。图 7 和论文图把重复的排名提醒改为标出信号、仿真环境和数据来源。最后让 [L312](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/flow-control-from-pfc-to-backpressure.md?plain=1#L312) 诊断表回答开篇，IRN 长讨论转引系列中篇。

<a name="post-21"></a>

## 21　性能模型的形式与硬件落点：Roofline、Amdahl、CPI 与存储层次

**重排 · 把面板变成一道能做错的题**　[原文](https://leecdiang.com/2026/11/06/architecture-performance-equations/) · [返回目录](#index)

标题可换成《带宽写着 200 GB/s，为什么只算出 41？》。[L18–42](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L18-L42) 把课本目录交代了两遍。直接用第 5 个面板的默认值开头。

> 一次拿 64 B，最多同时挂着 64 个请求，在路上的数据只有 4096 B。往返花 100 ns，就算每回来一笔都立刻补上，平均也只有 40.96 GB/s。先别动带宽那个滑块。把在途请求数从 64 拖到 313，看哪一项先顶住。

对应 [L216–220](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L216-L220)，200 GB/s 需要 20,000 B，在这个简化模型里最少要容下 313 个 64 B 请求。这里写可容纳的请求数，平均在途数可以有小数。另一个好用的停顿是 [L64–66](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L64-L66)，把峰值从 1 拖到 2 TFLOP/s，带宽和强度不变，上界只到 1.6。让读者先猜，再解释折点。

[L182](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L182) 和 [L186](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L186) 对“串行”的解释保留一处，接 20% 不动、其余快四倍，整段只快到 2.5 倍。[L258](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L258) 说漏算排队可能低估停顿，和 [L144](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L144) 的 miss 重叠恰好可以并排写。漏算排队会少算等待，把重叠的等待逐一加起来又会多算。保留表 4 当索引，[L277–283](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/architecture-performance-equations.md?plain=1#L277-L283) 可停在第一次预测没对上时该量哪个量。

<a name="post-22"></a>

## 22　大模型推理的执行机制与性能约束

**重排 · 从第六节那两个朝相反方向走的数写起**　[原文](https://leecdiang.com/2026/11/08/llm-inference-from-token-to-cluster/) · [返回目录](#index)

[L21](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L21) 把“推理”解释成“把新输入变成输出”。真正让人想动手算的是 [L284](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L284)。标题可以试《总吞吐从 137 涨到 766 token/s，我这条请求怎么慢了？》。开头注明这是图 6 的算例。

> 假设只跑一条请求，每秒能出 137 个 token。现在把八条等长的请求合起来跑，服务器每秒能出 766 个。我这条分到了多少？96 个。
>
> 每轮都要等整批算完。原来等 7.31 ms，现在等 10.45 ms。我这一轮还是只拿到一个 token。

接 [L268–278](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L268-L278) 的假设。把缓存长度固定在 2048，直接让读者试 B=1、8。核过[随文 CSV](../../source/_posts/llm-inference-from-token-to-cluster/data/batching.csv)，两个读数吻合。[交互页源码](../../source/_posts/llm-inference-from-token-to-cluster/interactive/inference-lab.html)里默认是 16，改成 8 时记得连初始静态读数一起更新，或在图前写明从 16 拖到 8。再回到 [L45](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L45) 的 256 个输出为何只等 255 次间隔。

十三节可以留在同一网址，给两条阅读路线。算单条延迟就看首 token、合批、图 10 的草稿代价、[L636](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L636) 的到达率。算装不装得下，就沿 8192 个 token 占 1 GiB、32768 个占 4 GiB，追到 [L556](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L556) 的单条 400 Gb/s 链路，理想传完也要 85.9 ms。传输能和计算重叠，这条限定要在。平台规格和框架表放到文后备查。机箱前面板图用八卡拓扑替换更好。最后的排查表比 [L652](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-inference-from-token-to-cluster.md?plain=1#L652) 通用总结有用。

<a name="post-23"></a>

## 23　大模型训练和推理中的通信

**局改 · 把两笔 128 KiB 放在一起对照**　[原文](https://leecdiang.com/2026/11/25/llm-training-inference-communication/) · [返回目录](#index)

这篇的好处是数字会回来。先有 1、5、9、13，再有 28，读者能在动图里自己按出来。DDP 和 FSDP 的换法同样清楚。保留有效 token 数不等的加权条件，保留图 4 的两边跨卡都传 12 个 token，最忙的卡却从收 3 个变成收 9 个。把 [L246](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-training-inference-communication.md?plain=1#L246) 关于多专家同节点复用的扩展另起一段。

[L273](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-training-inference-communication.md?plain=1#L273) 图 6 写“由上式计算”，环形耗时公式实际在下方折叠区 [L279–285](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-training-inference-communication.md?plain=1#L279-L285)。改成“八卡环一共走 14 轮，推导见下方”。[L306](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-training-inference-communication.md?plain=1#L306) 的巧合值得单独成段，末句再留给 [L342](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/llm-training-inference-communication.md?plain=1#L342) 的零流量。

> 又是 128 KiB。上一次是 16 条序列，在一层里交给一次 AllReduce 的输入，每张卡各有一份。这一次只算一个提示 token，把它在 32 层里留下的 K 和 V 都加起来，恰好也这么大。

结尾保留这个判断。若这次归约全在同机走 NVLink，跨机网卡上就看不到它产生的任何流量。读者会带着一个可以去查计数器的问题离开。

<a name="post-24"></a>

## 24　通信原语背后的 RDMA ——理解四种 RDMA 操作

**局改 · 先看 4 KiB 到了哪儿，再查缩写**　[原文](https://leecdiang.com/2026/11/25/rdma-four-operations/) · [返回目录](#index)

[L21](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L21) 已问到接收地址，[L26](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L26) 又讲一遍路线，[L28–129](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L28-L129) 的词表挡在图 1 前。现有跳转和折叠都留，把第一屏让给图 1 和 [L151](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L151) 的两段 SGE。正文只留一个“查缩写”的链接回到词表。标题保留四种操作，把中间的空格和破折号理顺。想换短题，可以用《四种 RDMA 操作，谁填地址，谁收完成通知？》。

[L334–348](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L334-L348) 有本篇最好的一张表。把最后一行先遮住。网线上看到四个包，B 会取到几条接收完成记录？保留 PMTU、对齐、MRRS、MPS 和只算载荷的前提。保留 RecoNIC 的接收索引与演示的 CQ 轮询之别，以及 ERNIC v3.1 不支持 Atomic 的说明。[L356–362](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L356-L362) 的 WRITE_WITH_IMM 可以换个读法。

> 看 B 轮询出来的这条 WC。里面的 7 是 B 自己填的，3 是 A 从网线上送来的。B 用 7 认出哪条接收请求用掉了，再按双方的约定去 3 号槽读数据。

[L416–429](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/rdma-four-operations.md?plain=1#L416-L429) 回到 NCCL 时再把这个 3 换成消息长度。特意留下“恰好 8 KiB”那一句，严格大于才分叉。版本、单消息单 QP 和自适应路由条件就跟着例子写。

<a name="post-25"></a>

## 25　读代码能让大模型更会做推理题吗？

**局改 · 让“跳过”那笔订单早点碰到代码**　[原文](https://leecdiang.com/2026/11/27/code-training-and-reasoning/) · [返回目录](#index)

[L20](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L20) 的访谈没给出处，[L184](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L184) 还回指开头没引出的“唯一”二字。若有原片，在第一次提到时给时间点和原话。否则直接从 [L25](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L25) 的题进，[L184](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L184) 只留整段回答也能提供训练信号这一点。把 [L103–113](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L103-L113) 那段 Python 移到题后，和图 3 的逐笔余量放在一起。

> 第二笔要 5 件，仓库只剩 2 件。这一趟循环读到了 5，账上却得再写一遍 2。Python 里是哪一行把余量留在 2 的？找不到。条件没过，减库存的那一行根本没跑。

接 [L136](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L136) “多读代码的时候，少读了什么”。先给换掉一半文本与额外追加代码两种预算，把 [L156](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L156) 两张数学卷子走向相反的结果提前。[L146](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L146) 的 2.8 个百分点写在自然语言推理那一行。别把微调、预训练和二维梯度示意当成同一次实验。

翻译史和 GPU 并行压成延伸段。黑白棋里能读出盘面和动手干预有何区别，值得留。[L186](https://github.com/leecdiang/myblog-source/blob/a3a692034df9bfc93f98be37f63a235298beae72/source/_posts/code-training-and-reasoning.md?plain=1#L186) 把“跳过”改成“停止”，答案从 0 变成 2，正好把题目还给读者。这是很好的原结尾。

<a name="post-26"></a>

## 26　我的 FPGA 开发工作流

**局改 · 把可能漏跑的那条用例提前**　[原文](https://leecdiang.com/2026/12/27/fpga-multi-agent-workflow/) · [返回目录](#index)

“从设计到上板”里，补一个寄存器就可能再编译一版，解释了为什么测试的人在定接口时就得来。到了第三节，又用一次复位把定向验证和回归分开。这两处值得当本站的写作样本。

建议把 [L197](https://github.com/leecdiang/leecdiang.github.io/blob/8fa98ecc53d3025ea1aad6a999e5f0d97f1c6334/2026/12/27/fpga-multi-agent-workflow/index.html#L197) “这次改了接口”那句提到分工图之前，等读者看完七项分工，再写为什么全绿也会漏测。简介已经交代三个会话，正文第一段对十月那篇的回顾可以缩成一个文内链接。也可以试试这样开头。

> 假如这次改了接口，我会让 Agent 单独测一下复位后的第一笔数据。它说过了，我还想看两样东西。检查器在哪一拍比了这笔数据？晚上跑回归的用例清单里，有没有刚加的这一条？

这是举例，保留“假如”。[L253](https://github.com/leecdiang/leecdiang.github.io/blob/8fa98ecc53d3025ea1aad6a999e5f0d97f1c6334/2026/12/27/fpga-multi-agent-workflow/index.html#L253) 的“跑一晚上也能全绿”、[L256](https://github.com/leecdiang/leecdiang.github.io/blob/8fa98ecc53d3025ea1aad6a999e5f0d97f1c6334/2026/12/27/fpga-multi-agent-workflow/index.html#L256) 的“为什么还要换回去？”和结尾翻三个会话的麻烦都保留。手册链接紧随其后就好。

<a name="reading"></a>

## 六篇参考文章，借的是做法

| 参考文章 | 值得停下来看的一处 | 放回本站 |
| --- | --- | --- |
| 云风 [记录一个并发引起的 bug](https://blog.codingnow.com/2012/08/skynet_bug.html) | 他写出自己起初相信的条件。句柄失效了，另一个线程却还握着对象引用。接下来读者自己也能推到队列被提前销毁。 | [Silemetry](#post-12) 画出 `await` 两边的先后顺序。写完“actor 可重入”还差半段。 |
| ZipCPU [Building a Skid Buffer for AXI processing](https://zipcpu.com/blog/2019/05/22/skidbuffer.html) | 想把 stall 信号打一拍，时序松了，上一级却晚一拍才知道要停。已经过来的数据放哪儿？ | [流控](#post-20) 先让读者指着波形说出 B 归谁管，再读断言。 |
| [LLaMA Now Goes Faster on CPUs](https://jart.dev/matmul/) | 读者能把 Python 循环、库调用和向量化内核各自的代码与吞吐对上。 | [GEMM](#post-18) 每换一版，贴出变动的循环、校验结果与机器上的观察，保留那版未必更快的分块。 |
| Cloudflare [The story of one latency spike](https://blog.cloudflare.com/the-story-of-one-latency-spike/) | 从 `net_rx_action` 的一次 23 ms 长尾继续往下量，一层层查到 `tcp_collapse`。 | [搜索插件](#post-08) 沿同一个响应追踪，在哪个字段第一次丢掉正文就在那里贴代码。 |
| Dan Luu [Computer latency: 1977–2017](https://danluu.com/input-lag/) | 怀疑新电脑用起来更慢，作者带上高速相机去量，交代帧率、复测和读数取整。 | [EdgeControl](#post-13) 先写手指感到什么，再交代触点记录能验证哪一段。没有测过触觉时延，就留下原来的感受。 |
| Ben Sandofsky [Inside Looks](https://www.lux.camera/mark-iii-looks/) | 前面就摆出同一份数据的四种处理，接着讲自己买相机、冲胶卷、收旧扫描仪。 | [胶片模拟](#post-16) 已经引了这篇。把样片提早，再说显影。作者喜欢 Gloam 这件事可以单独成句。 |

<a name="next"></a>

## 下一篇怎么写

### 哪些防御性表达可以删

拿三句话试一下。下表右栏是建议稿，条件都放在会影响读法的地方。

| 原来的写法 | 可以这样处理 |
| --- | --- |
| [MCP](#post-15) 的 95% 后面还要排除量产成功率、行业自动化率等多种误解。 | 这轮测试取了两个单元，覆盖 36 组 PVT 条件。模型没换，团队改了工具说明等几处，综合验证评分从约 55% 升到约 95%。完整基准有 229 个单元。 |
| [EdgeControl](#post-13) 说“因此，我将准入阶段设为保守判定，优先保护普通触控板操作”。 | 手指从中间滑到边上，我就当你还在移光标。真想调音量，抬手再划一次就行。我更怕的是移着光标，音量突然上去了。 |
| [流控](#post-20) 讲完 ECN 和 PFC，反复要求考虑适用条件。 | 先看阈值管的是哪块内存。假如 ECN 看出口队列，PFC 看入口优先级组，把两个阈值抄下来比大小，怎么知道谁先触发？ |

第一句用测量条件消除歧义，第二句把设计取舍交还给作者。第三句必须留下那两个观察位置，删掉就会把结论改错。遇到“取决于”三个字，往下追到能填进寄存器、表格或测试脚本的那个量，往往就能收笔。

### 别在一页里开三遍头

[现有写作指南](BLOG_AUTHORING_GUIDE_FOR_AI.md) 第 2 到 4 节有个容易照抄的地方。描述先说明文章讨论什么，简介再交代能学到什么，正文第一个标题又叫“问题与范围”。发布页在标题下就能看到 `description`。三处都照模板写，很容易开三遍头。

以 [RDMA](#post-24) 为例，就按现有模板的栏目分一次工。

| 位置 | 建议写法 |
| --- | --- |
| `description` | 跟一笔 4 KiB 的 SEND，从两段不相邻的内存，走到另一台机器上的一条接收完成记录。 |
| `note primary` | A 发出这 4 KiB，连 B 打算把它放在哪个地址都不知道。谁替它填了地址？ |
| 第一节 | A 从头取 1024 字节，再跳到偏移 8192 的地方取 3072 字节。B 只备了一块连续的 4096 字节缓冲区。 |
| 图注 | 这一例的 PMTU 为 1024 B，网上会看到四个数据包。把它改成 4096 B，数据包只剩一个，接收完成记录还是一条。 |

改稿时，可以暂时遮住结尾，把每一节最后一句读一遍。假如删掉一句就分不清 95% 是哪个评分，或者会把同机流量记到跨机网卡上，那句话得留，而且应该搬到数字旁边。假如删掉的只是又一次提醒“需结合实际条件判断”，试着直接写出哪个条件能让结果翻转。

图也要读一遍。单独看图时，箭头有没有把猜想画成实测？切换成手机窄屏后，图注还指得对“上式”吗？SVG 里有没有给制图者的指令？照片的配文要是只说了照片里人人看得见的东西，就换成按快门前后的事。没有合适的话，写地名也行。

最后看作者留下了哪个决定。FPGA 的旧镜像为什么要换回来再测一次？EdgeControl 为什么宁可让人再划一遍？兰州为什么先吃二细？有的值得展开算，有的写一句“最妥当”就够了。
