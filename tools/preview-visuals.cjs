'use strict';
// node tools/preview-visuals.cjs > /tmp/blog-figures.html
// The live tag and stylesheet make the proof useful even before a full site build.
const fs = require('node:fs');
const path = require('node:path');
const Hexo = require('hexo');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const sections = {
  '解释机制': [
    ['mapping', '任务映射', '比较同一批工作怎么分配', '手算示例｜按列看，块 1 是两种方案的第一处差异。再看最忙的核，它的工作量从 14 降到 9。'],
    ['timeline', '时间泳道', '找出并行隐藏了多少等待', '时序示意｜两块数据搬运各用 2 拍，计算各用 3 拍。双缓冲使 B 的搬运与 A 的计算重叠 2 拍，完成时间从第 10 拍提前到第 8 拍。'],
    ['state-machine', '状态转移', '判断一次握手能否更新状态', '协议示意｜缓冲区已满时，如果同一拍发生读出和写入，读端拿到 A，缓冲区留下 B。'],
    ['recovery', '失败与恢复', '区分已提交、重试和首次执行', '恢复示意｜检查点有效时只需重做块 4 和块 5。两种方案都要首次执行块 6。'],
    ['trace-diff', '轨迹对照', '追踪一次改动会影响哪几步', '手算示例｜第 2 步的输入多 1，此后的累计值直到复位前都多 1。'],
    ['figure.html', '简图容器', '在短例子中交代一条依赖']
  ],
  '比较结果': [
    ['paired', '配对散点', '保留每对输入的输赢和平局', '合成示例｜完整的 11 对输入中，7 对变快、1 对持平、3 对变慢。第 12 对中的改动版超时。'],
    ['interval', '均值与区间', '把绝对值和同一输入的差值放在一起', '合成示例｜8 KiB 组平均慢了 1 ms。四次差值从 −2 到 +3 ms，横线只表示实见范围。'],
    ['ecdf', '累计分布', '在指定时限上比较完成比例', '合成示例｜阶梯在每个观测值处向上跳。18 ms 恰好完成也计入，分母只包含完整配对。'],
    ['booktabs.html', '三线表', '按组精确查数和核对分母'],
    ['breakdown', '阶段分解', '核对各个阶段节省的时间与总数', '合成示例｜等待、传输与计算互斥且覆盖整个过程。若阶段有重叠，三段之和会高估实际耗时。']
  ],
  '选择配置': [
    ['matrix.html', '比较矩阵', '区分完成数为零和没有安排'],
    ['coverage', '可行域', '在扫描过的配置中寻找达标项', '合成示例｜12 个配置中，10 个有有效数据。G、H、J 三个配置在 10 µs 内完成，包括恰好用满预算的 J。'],
    ['frontier', '帕累托前沿', '比较资源开销和延迟之间的取舍', '合成示例｜圆点表示在现有配置中，再省一项就要多花另一项。只比较有效样本，点间不插值。']
  ],
  '博文实例': [
    ['engineering/data-path', '数据与控制', '沿着一次访问分别追踪载荷和控制信号', '工程示意｜按图中箭头区分控制请求和数据移动。实际访问次数取决于具体硬件与数据路径。'],
    ['engineering/validation-loop', '验证闭环', '指出失败后带着哪些信息返回', '流程示意｜回归失败与超时都需要留下日志。通过后仍需工程师复核。'],
    ['flow-control/fig10_ready_valid', '握手波形', '对齐采样沿、信号和本拍传输', '协议示意｜沿 2、3 上的 B 仍在等待，沿 4 才完成握手。'],
    ['flow-control/fig09_credit_window', '分段上界', '标出约束条件在哪个位置切换', '公式计算｜在 400 Gb/s 链路上，128 KiB 的额度最多可维持约 2.62 µs 的连续线速发送。'],
    ['llm-communication/02-ring-cost', '双对数曲线', '对比固定开销与随输入增长的开销', '模型计算｜八卡环共 14 轮。单卡输入为 800 kB 时，启动与传输各耗时 28 µs。'],
    ['gemm/roofline', 'Roofline 上界', '核对两项约束的交点和各个输入的位置', '模型计算｜假设峰值算力为 1,000 GFLOP/s，持续带宽为 25 GB/s。两者相除得折点 40 FLOP/Byte。'],
    ['inference/fig06_speculation', '参数敏感性', '让低于基准线的部分也可读', '公式计算｜普通解码每步用时 10 ms。接受概率相同时，增加候选长度可能降低加速比。'],
    ['llm-communication/05-moe-traffic', '流量热图', '总量相同时检查目的端是否集中', '分配示意｜每张卡各有 4 个分配任务。对角线是本地任务，跨卡传输总数相同。'],
    ['motorcycle/vibration', '配对点图', '沿行看同一对象的两个读数，再按列比较对象', '资料读数｜2016 年道路研究的五辆样车。每行连同一辆车的两个速度点，不能从中单独推断缸数的影响。'],
    ['x86/length', '区间与离散值', '把长度范围和独立允许值分开画', '规格示意｜x86-64 是长度范围，A64 固定为 4 字节。RV64GC 的 2 和 4 字节分开标记。'],
    ['film/fig02_kodak_grain_data', '离散点与上限', '查找相同观测值，保留开放上界', '资料读数｜Kodak E-4050 的印相表中，有两种组合的 PGI 都是 37。两处低于 25 的记录只给出上界。']
  ]
};

async function render() {
  const hexo = new Hexo(root, {silent: true});
  await hexo.loadPlugin(path.join(root, 'scripts/visual-svg.js'));
  let nav = '', menu = '', pages = '', count = 0;
  for (const [group, samples] of Object.entries(sections)) {
    nav += `<h2>${group}</h2>`;
    menu += `<optgroup label="${group}">`;
    for (const [name, label, use, caption] of samples) {
      const template = !name.includes('/');
      const base = template ? 'templates/' + name : name;
      const source = 'source/_visuals/' + base + (caption ? '.svg' : '');
      const snippet = caption
        ? `{% visual_svg ${base} %}\n${caption}\n{% endvisual_svg %}`
        : `{% raw %}\n${read(source).trim()}\n{% endraw %}`;
      const html = caption ? await hexo.extend.tag.render(snippet) : read(source);
      const id = name.split('/').pop().replace('.html', '').replace(/^(?=\d)/, 'plot-');
      const n = String(++count).padStart(2, '0');
      nav += `<a href="#${id}"><span>${n}</span>${label}</a>`;
      menu += `<option value="${id}">${n}　${label}</option>`;
      pages += `<section id="${id}">
        <div class="sample-label"><span>${n}　${group}</span><span>${template ? '模板演示' : '文章摘图'}</span></div>
        <h2>${label}</h2><p class="use">${use}</p>
        <div class="post-body">${html}</div>
        <details><summary>查看 Hexo 写法</summary>
          <p class="path">${source}</p><p>${template
            ? '复制到自己的主题目录，换入真实数据并改写图注。下方代码可在草稿中试排。'
            : '图注在这里作了简写。正式引用时请保留原文的来源、假设与数据链接。'}</p>
          <pre>${escape(snippet)}</pre><button type="button">复制写法</button><span role="status"></span>
        </details></section>`;
    }
    menu += '</optgroup>';
  }
  process.stdout.write(`<!doctype html>
<html lang="zh-CN" data-color="light"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>科研图表样张 · Beyond the Clock</title>
<style>
${read('source/css/studio.css')}
html{scroll-behavior:auto;scroll-padding-top:106px}
body{font:16px/1.65 var(--font-ui);font-variant-numeric:tabular-nums}
body,header{background:var(--paper);color:var(--ink)}
header{position:sticky;top:0;z-index:5;border-bottom:1px solid var(--line)}
.top,.book{width:min(calc(100% - 64px),992px);margin:auto}
.top,.sample-label,.modes{display:flex;align-items:center;justify-content:space-between}
.top{height:76px;gap:16px}
h1,h2,p{margin:0}
h1{font-size:20px;letter-spacing:.02em}
.brand{font:600 10px/1.3 var(--font-mono);letter-spacing:.16em;color:var(--muted);text-transform:uppercase}
button,select{font:inherit;font-size:14px;background:transparent;color:inherit;padding:7px 12px;border:1px solid var(--line);cursor:pointer;border-radius:4px}
button:hover,summary:hover,nav a:hover{color:var(--chart-blue)}
.modes button{border-radius:0;margin-left:-1px;min-height:38px}
.modes button:first-child{border-radius:5px 0 0 5px}
.modes button:last-child{border-radius:0 5px 5px 0}
button[aria-pressed=true]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
button:focus-visible,a:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--chart-blue);outline-offset:2px;z-index:1}
.book{display:grid;grid-template-columns:204px minmax(0,700px);gap:clamp(36px,6.5vw,88px);align-items:start}
nav{position:sticky;top:96px;max-height:calc(100dvh - 114px);overflow:auto;scrollbar-width:thin;padding:3px 12px 14px 2px}
nav h2,.sample-label{font-size:13px;line-height:1.6;font-weight:550;color:var(--muted)}
nav h2{margin:20px 0 5px 12px}
nav h2:first-child{margin-top:4px}
nav a{display:block;text-decoration:none;font-size:14px;padding:4px 10px;border-left:2px solid transparent;color:var(--ink)}
nav a span{display:inline-block;margin-right:12px;font:12px var(--font-mono);color:var(--muted)}
nav a[aria-current]{color:var(--chart-blue);border-color:currentColor;font-weight:650;background:var(--surface)}
select{display:none}
main{min-width:0}
section{padding:36px 0 50px;border-bottom:1px solid var(--line)}
section+section{padding-top:48px}
.sample-label span:first-child{color:var(--chart-teal)}
section h2{font-size:29px;line-height:1.3;margin:9px 0 5px;letter-spacing:.02em}
.use,.path,details{color:var(--muted)}
section .post-body .v-figure{margin:24px 0 18px}
details{font-size:14px}
summary{cursor:pointer;color:var(--chart-blue);font-weight:550;min-height:32px}
.path,pre{font:13px/1.75 var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere}
.path{margin:12px 0}
pre{border-left:2px solid var(--chart-teal);padding:12px 16px;background:var(--surface);color:var(--ink);max-height:320px;overflow:auto}
[role=status]{margin-left:12px}
html[data-gray] body{filter:grayscale(1)}
@media(max-width:940px){
  .book{display:block;max-width:700px}
  .top,.book{width:calc(100% - 36px)}
  nav{display:none}
  .top{height:auto;min-height:64px;flex-wrap:wrap;padding:12px 0;gap:10px}
  .modes button{padding:6px 10px}
  select{display:block;width:100%;padding:8px;min-height:40px}
  .brand{display:none}
  h1{font-size:18px}
  section,section+section{padding:26px 0 36px}
  section h2{font-size:25px}
  html{scroll-padding-top:115px}
}
@media(max-width:360px){.modes button{padding:5px 7px}h1{font-size:16px}}
@media print{.book{display:block;width:auto}nav,header,details{display:none}section{break-inside:avoid}}
</style></head>
<body>
<header><div class="top">
  <div><div class="brand">Beyond the Clock</div><h1>科研图表样张</h1></div>
  <div class="modes" role="group" aria-label="校样模式">
    <button data-mode="light" aria-pressed="true">浅色</button>
    <button data-mode="dark" aria-pressed="false">深色</button>
    <button data-mode="gray" aria-pressed="false">灰度</button>
  </div>
  <select aria-label="跳转到样张">${menu}</select>
</div></header>
<div class="book">
<nav aria-label="全部 ${count} 幅样张">${nav}</nav>
<main>${pages}</main>
</div>
<script>
${read('source/js/visual-diagrams.js')}
const root = document.documentElement;
const buttons = document.querySelectorAll('[data-mode]');
const picker = document.querySelector('select');
function theme(mode) {
  root.dataset.color = mode === 'dark' ? 'dark' : 'light';
  root.toggleAttribute('data-gray', mode === 'gray');
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
}
theme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
for (const b of buttons) b.onclick = () => theme(b.dataset.mode);
picker.onchange = () => location.hash = picker.value;
for (const table of document.querySelectorAll('.table-container')) {
  const update = () => {
    table.tabIndex = table.scrollWidth > table.clientWidth + 1 ? 0 : -1;
    table.classList.toggle('more-columns', table.scrollWidth - table.clientWidth - table.scrollLeft > 1);
  };
  table.addEventListener('scroll', update, {passive:true});
  if (window.ResizeObserver) new ResizeObserver(update).observe(table);
  update();
}
const entries = [...document.querySelectorAll('nav a')];
const views = [...document.querySelectorAll('main section')];
const toc = document.querySelector('nav');
function highlight() {
  const active = views.filter(v => v.getBoundingClientRect().top < innerHeight * .42).pop() || views[0];
  const i = views.indexOf(active);
  if (entries[i].hasAttribute('aria-current')) return;
  toc.querySelector('[aria-current]')?.removeAttribute('aria-current');
  entries[i].setAttribute('aria-current', 'location');
  picker.value = active.id;
  const y = entries[i].offsetTop - toc.scrollTop;
  if (y < 0 || y + 36 > toc.clientHeight) toc.scrollTop += y - toc.clientHeight / 2;
}
addEventListener('scroll', highlight, {passive:true});
addEventListener('resize', highlight);
highlight();
for (const b of document.querySelectorAll('details button')) b.onclick = async () => {
  const pre = b.previousElementSibling;
  try {
    await navigator.clipboard.writeText(pre.textContent);
    b.nextElementSibling.textContent = '已复制';
  } catch {
    getSelection().selectAllChildren(pre);
    b.nextElementSibling.textContent = '已选中，可按 ⌘C 或 Ctrl+C 复制';
  }
};
</script></body></html>`);
}

render().catch(error => {console.error(error); process.exitCode = 1;});
