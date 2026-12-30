# 博客科研图表

从读者要做的比较开始选图。正文第一次提图时给出输入、参照和读法。图中保留能核对这次比较的数值或状态，图注交代来源、假设和例外。

## 先看样张

在博客根目录运行。样张是单个离线文件，不会增加站点路由。

```sh
node tools/preview-visuals.cjs > /tmp/blog-figures.html
open /tmp/blog-figures.html
```

样张支持浅色、深色与灰度，展开每幅图下方的「查看 Hexo 写法」可复制引用示例。前 14 项用于试排，后面是现有文章的节选。演示数据均为手算或合成，不能当成实测结果。正式作图时把所需文件复制到自己的主题目录，替换输入、文案和可访问描述，保留原模板方便下次使用。

有 `systems-paper-figures` 时，用它在动笔前明确读者的问题、证据和实际版面，完稿后逐项审图。没有该 Skill 也可以按下文操作。示例数据和实现随博客保存，复用不依赖私有仓库。

## 先问要看什么

### 机制、时序和错误

| 要回答的问题 | 可复制的图 | 第一眼看哪里 |
| --- | --- | --- |
| 同一批任务换了哪些执行单元 | [任务映射](templates/mapping.svg) | 固定列顺序与总工作量，圈出首个分歧，再读各端合计 |
| 重叠隐藏了多少等待 | [时间泳道](templates/timeline.svg) | 对齐起点、刻度、依赖和完成位置。只计真正的重叠区间 |
| 哪些握手能更新状态 | [状态机](templates/state-machine.svg) | 明确初态、保持条件和同拍读写的语义 |
| 失败后哪些工作要重做 | [提交与恢复](templates/recovery.svg) | 检查点、失败处、重试和首次执行分别标出 |
| 一次输入变化会传播多远 | [轨迹差异](templates/trace-diff.svg) | 按相同步号对齐，分开标出干预、受影响状态、重合处 |
| 两个操作的依赖如何解释 | [短图容器](templates/figure.html) | 保留一条能独立读懂的关系。多步骤纯流程也可用 NexT 的 `mermaid` 标签 |

### 性能、分布和查数

| 要回答的问题 | 可复制的图表 | 必须保留 |
| --- | --- | --- |
| 同一输入谁快，有多少反例 | [配对散点](templates/paired.svg) | 等比例同单位轴、相等线、完整对数、平局、慢例和超时 |
| 绝对开销与差值各是多少 | [均值与区间](templates/interval.svg) | 差值方向、零线、样本数和区间含义。样本极差、分位范围和置信区间不能混用 |
| 在某个时限内能完成多少 | [经验累积分布](templates/ecdf.svg) | 阶梯在观测值处跳变，重复值一次累加。示例估计完整配对的比例，不能当作全部尝试的成功率 |
| 要逐格查值或对账 | [原生三线表](templates/booktabs.html) | 表题、分组表头、单位、总数和有效数。数值右对齐，表注留在滚动区外 |
| 端到端时间省在哪段 | [阶段分解](templates/breakdown.svg) | 仅堆叠互斥、穷尽的阶段。从零起算，核对合计。存在并行时改用时间泳道 |

### 覆盖率和取舍

| 要回答的问题 | 可复制的图表 | 必须保留 |
| --- | --- | --- |
| 每格完成多少，还有哪些空白 | [比较矩阵](templates/matrix.html) | 格内写出分子和分母。`lv0` 至 `lv4` 在此只对应固定四项里的完成数，未安排的格子不着色并写明状态。无量化依据时用文字 |
| 哪些参数组合达到预算 | [可行域](templates/coverage.svg) | 两个真实参数、阈值、有效数、未达标、校验失败及未测状态 |
| 减少一项开销会牺牲什么 | [帕累托前沿](templates/frontier.svg) | 同一批有效配置与稳定编号。两轴越小越好时，另一点两项均不大且至少一项更小，当前点才被支配。未测区域不连线 |

### 从现有文章复用

| 场景 | 看这些源图 |
| --- | --- |
| 访问路径、模块、门控与验证回路 | [数据和控制](engineering/data-path.svg)、[芯片分层](engineering/chip-stack.svg)、[运行前检查](engineering/runtime-gate.svg)、[工具调用](engineering/tool-call.svg)、[验证回路](engineering/validation-loop.svg) |
| 寄存器接口与流控 | [逐沿采样](flow-control/fig10_ready_valid.svg)、[额度账本](flow-control/fig08_credit_ledger.svg)、[线性算例](flow-control/fig04_headroom_theory.svg)、[分段上界](flow-control/fig09_credit_window.svg) |
| 通信与模型边界 | [路由热图](llm-communication/05-moe-traffic.svg)、[双对数分解](llm-communication/02-ring-cost.svg)、[输入大小](llm-communication/06-tp-inference.svg)、[参数敏感性](inference/fig06_speculation.svg) |
| 架构、算术强度与性能上界 | [执行路径](gemm/execution.svg)、[矩阵分块](gemm/blocking.svg)、[Roofline](gemm/roofline.svg)、[并行依赖](gemm/accumulators.svg)、[编码长度](x86/length.svg)、[事件时间线](x86/history.svg) |
| 同场对照、归一化和周期事件 | [双栏零基线](motorcycle/road.svg)、[相对指数](motorcycle/399cc.svg)、[做功间隔](motorcycle/pulses.svg)、[车把振动配对点图](motorcycle/vibration.svg) |
| 资料读数、公式与材料曲线 | [上界与离散点](film/fig02_kodak_grain_data.svg)、[噪声模型](film/fig04_burst_noise_theory.svg)、[材料曲线](film/fig03_spectral_and_density_models-1.svg)、[跨数量级的存储量](film/fig06_lut_storage.svg) |

需要准确抄录很多数字时，保留可复制的 HTML 表格和原始数据下载。图和表同时出现时，各自承担一个任务。例如先用散点找慢例，再用表查该组的样本数。首页文章简介沿用 `note primary`，资料入口沿用 `glass-pill`。照片、厂商图和论文原图保留原色与署名。

## 在文章里引用

1. 独立图放在 `source/_visuals/<组名>/<图名>.svg`。用小写字母、数字、下划线和连字符命名，恰好两层，单幅不超过 200,000 字节。不要把该目录写成公开图片地址。
2. 在正文独立成段使用下方标签。省略扩展名，外面不加 `raw`。图注使用 HTML，链接指向本文可访问的资料。构建时 [visual-svg.js](../../scripts/visual-svg.js) 读取 SVG，生成 `figure`、可横向滚动的视口及单独的 `figcaption`。
3. [figure.html](templates/figure.html)、[matrix.html](templates/matrix.html) 和 [booktabs.html](templates/booktabs.html) 是完整 HTML。将内容放在 `{% raw %}` 与 `{% endraw %}` 之间，保留 `caption`、`scope`、区域名称、`tabindex` 和图注。不要把 HTML 文件名传给 `visual_svg`。

```text
{% visual_svg flow-control/fig10_ready_valid %}
图 10｜第 2、3 个上升沿，B 保持不变。到第 4 个沿，TREADY 与 TVALID 同为 1，接收端才接走 B。<a href="#ref-15">协议来源</a>
{% endvisual_svg %}
```

该锚点属于流控文章。换文章时把图号、引用与附件地址一起换掉。普通 Mermaid 图用 `{% mermaid %}` 和 `{% endmermaid %}`，把跨拍数值、时间尺度和小字密集的关系留给独立 SVG。

## 怎样把证据画清楚

- 先写一句要读者能核实的结论，注明示意、公式推导、资料读数或测量。比较方法时先找同输入、同协议、条件可比的有效参照，交代基线选择。示意时间、硬件仿真与真实设备延迟分开写。
- 锁定比较对象和单位，注明越大或越小越好。只有有意义的零点才作为参考线。柱长从零开始，对数轴显式写明并排除非正值。缺测处断开。小于阈值保留开区间。真实的零、未运行、无效、超时、平局各有含义。
- 记录一条样本是谁、总共多少、哪些进入分母。配对差值先对同一输入求差，再汇总。给出误差条的定义与样本单位。只有汇总值时不要补出原始点或误差条。失败与负结果在相同版面保留。
- 选一条可以从输入走到输出的路径。图例跟着实际的线型、符号与方向走。用直接标注、形状和实虚线承载含义，避免必须辨色才能认出对照。对齐同一对象，有效尺度不同的面板分开标轴。去掉与问题无关的阴影、渐变、立体透视和装饰边框。
- 用独立算法复算关键值和一个反例。例如 `128 × 1024 × 8 / (400 × 10⁹)` 秒约为 2.62 µs，说明额度曲线在何处离开线速上界。这个值不代表实测往返时间。

## 主题、可读性与窄屏

Studio 在 [source/css/studio.css](../css/studio.css) 的图表作用域内定义两套颜色，手动切换依据 `html[data-color]`。`visuals.css` 只保留说明，`source/_data/styles.styl` 属于旧布局。不要直接修改生成的哈希 CSS。

| 用途 | 可用变量或类 |
| --- | --- |
| 正文与辅助标注 | `--text-primary`、`--text-secondary`、`--text-muted`，或 `v-ink`、`v-sub`、`v-muted` |
| 纸面、节点和浅底 | `--surface-card`、`--surface-soft`、`--v-soft-blue`、`--v-soft-teal`、`--v-soft-amber` |
| 坐标、网格和分隔 | `--v-axis`、`--divider`、`v-grid` |
| 对照、变化、边界和例外 | `--chart-blue`、`--chart-teal`、`--chart-amber`、`--chart-red`。`v-accent`、`v-teal`、`v-amber` 只设描边 |

SVG 用 `viewBox`、`role="img"` 和双引号包裹的 `aria-label`，描述主要关系或读数。复杂图补 `desc`。图中 `marker`、`clipPath` 和 `use` 的 ID 加上每张图独有的前缀。清除导出软件的全局 `*` 样式。Mermaid 重着色只作用于其自身 SVG，必须给逗号分隔的每个选择器限定范围。

按实际阅读宽度校样。桌面标准栏在两种主题下均为 700 px，还需看切换宽栏、窄屏和放大后的效果。以 740 宽的 viewBox 起稿，正文标注约 16 单位，优先缩短文字或拆图。`v-chart-viewport` 内的 SVG 默认最小宽度为 640 px，短图可以在 SVG 根元素写 `style="--v-min:320px;max-width:500px"`。字体太小时提高最小宽度。例如推理文章的 Matplotlib 图保留 700 px，代码训练一文的小幅图从 320 px 起排。数值表右对齐，文本型三线表加 `v-text`，参见 x86 文章。图注用 `v-caption`，放在视口之外。无脚本时仍能横向滚动，[visual-diagrams.js](../js/visual-diagrams.js) 根据实际溢出和尺寸变化更新提示与键盘焦点。表格由 [studio.js](../js/studio.js) 处理。

## 改数据或重画

优先改数据和生成脚本，再生成 SVG，避免只改输出文件。文章数据放在 `source/_posts/<slug>/data/` 或既有的 `reproduce/`。保留来源、原始精度、单位与生成条件，确认可公开后再放入随文分发的目录。

| 对象 | 在仓库根目录运行或查阅 |
| --- | --- |
| 合成示例 | `python3 source/_visuals/templates/build_examples.py`，Python 3.9+ 标准库。`pairs.csv` 生成散点、均值区间、ECDF 和三线表。`sweep.csv` 生成可行域与前沿。阶段分解用脚本内时长。换数据时重定坐标、标注、阈值和结论 |
| 胶片 | `python3 source/_posts/film-emulation-pipelines/reproduce/make_theme_figures.py`，读取同篇 `data/`，输出 9 幅主题图 |
| 流控 | `generate_figures.py` 生成 13 幅及 CSV，随后运行 `verify_models.py`。见[复算说明](../_posts/flow-control-from-pfc-to-backpressure/reproduce/README.md) |
| 大模型通信 | `python3 source/_posts/llm-training-inference-communication/reproduce/compute_figures.py` 生成图 1、5、6 与三份 CSV。其他图保留手工布局 |
| 推理 | 按[依赖版本](../_posts/llm-inference-from-token-to-cluster/reproduce/requirements.txt) 建隔离环境，执行 `python3 source/_posts/llm-inference-from-token-to-cluster/reproduce/make_figures.py --theme-only`。去掉参数会另写 PNG、普通 SVG、清单和 CSV，按需在副本里复算 |
| 代码训练 | [render-transfer.mjs](../_posts/code-training-and-reasoning/reproduce/render-transfer.mjs) 与旁边的 JSON 复算 `fig-09-transfer.svg`，先输出至临时目录再对照 |
| 手绘机制图 | 修改 [engineering](engineering/)、[rdma-four-operations](rdma-four-operations/) 或 [templates](templates/) 下对应的手写 SVG，核对正文、方向和图注。GEMM、x86 和摩托车各图为独立 SVG，读数依据对应文章的公式与附表 |

[交互性能模型](../_posts/architecture-performance-equations.md)的单级和多级 Roofline 保留默认曲线与读数。改动初值或公式时同步更新 [交互计算](../js/architecture-models.js) 与正文初始 SVG、表格和结果，分别检查启用和禁用脚本时的结果。

## 交接前验收

```sh
./node_modules/.bin/hexo generate
npm run check:visuals
npm run check:content
npm run check:loading
```

- `check:visuals` 在临时目录重建合成样例，核对 SVG 的名称、大小、描述、内部引用、表头和页面中实际内联的图。样例页不能替代正式文章预览。
- 只改 SVG 后也要重新构建。Hexo 会按 Markdown 缓存文章，`--force` 只强制写出路由。为此 `scripts/visual-svg.js` 在渲染前刷新使用该标签的文章，保留手写的摘要。改过插件先重启自己运行的预览进程，再用 `check:visuals` 逐图核对。样式以生成页引用的 `public/assets/studio/style.<摘要>.css` 为准。
- 看浅→深→浅与深→浅→深，不刷新。检查灰度、手机 390 和 320 px、键盘方向键、滚动末列、图注换行、折叠区展开、关闭 JS 后的图文。用一篇同时含 Mermaid 和普通 SVG 的文章检查两者互不串色。确认公式、资料链接、照片与订阅输出仍可用。
- 备份、预览端口与发布授权遵循[根 README](../../README.md) 和 [AGENTS.md](../../AGENTS.md)。离线样张、截图和临时数据放在站点之外。


## 天象仪交互验收

太阳系入口使用 `source/js/orrery.js` 与 `source/css/orrery.css`。修改后检查：

- 时间滑块方向键可从 0 调到 ±0.25 天，“实时”归零。
- Tab 焦点留在弹窗，Escape 先关闭设置再关闭弹窗，关闭后回到入口。
- 减少动态效果停止持续绘制；手动拖动、双指缩放、点选和双击复位仍可操作。
- 三个星盘图层的八种组合都能绘制，控件不覆盖画布；小屏默认只开现代科学。
- 检查 390px 竖屏及低高度横屏，列表和原有控件均可滚动访问；深浅主题和中英文切换正常。
- 画布尺寸仅在变化时重设；静态背景按尺寸和主题缓存，天体和星空仍按视角绘制。
