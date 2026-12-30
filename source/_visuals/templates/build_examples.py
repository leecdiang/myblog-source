"""Build the synthetic examples next to this file with Python 3.9+.

These are worked examples at article width, with limits and prose for these
two small fixtures. Choose axes, readouts and captions again for a new study.
"""
import csv
from html import escape
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
INK, SUB, GRID, AXIS = 'ink', 'muted', 'line', 'v-axis'
BLUE, TEAL, AMBER = 'chart-blue', 'chart-teal', 'chart-amber'


def read(name):
    with (HERE / name).open(encoding='utf-8', newline='') as source:
        return list(csv.DictReader(source))


def text(x, y, value, anchor='start', color=INK, size=16, weight=400):
    return (f'<text x="{x:g}" y="{y:g}" text-anchor="{anchor}" font-size="{size}" '
            f'fill="var(--{color})" font-weight="{weight}">{escape(str(value))}</text>')


def path(d, color=GRID, width=1, dash=''):
    pattern = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d}" fill="none" stroke="var(--{color})" stroke-width="{width}"{pattern}/>'


def mark(x, y, color, shape='circle', radius=5):
    r = radius
    if shape == 'square':
        return f'<rect x="{x-r:g}" y="{y-r:g}" width="{2*r}" height="{2*r}" fill="var(--{color})"/>'
    if shape == 'triangle':
        return f'<path d="M{x:g} {y-r-1:g}l{r+1} {2*r+1}h{-2*r-2}Z" fill="var(--{color})"/>'
    return f'<circle cx="{x:g}" cy="{y:g}" r="{r}" fill="var(--{color})"/>'


def save(name, height, title, description, items):
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 {height}" '
           f'role="img" aria-label="{escape(description)}">',
           text(12, 28, title, size=21, weight=650), *items, '</svg>']
    (HERE / f'{name}.svg').write_text('\n'.join(svg) + '\n', encoding='utf-8')


def signed(n):
    return f'{n:+g}'.replace('-', '−') if n else '0'


# A row is one matched input. The timeout is excluded from BOTH series.
pairs = read('pairs.csv')
assert len({r['pair'] for r in pairs}) == len(pairs)
assert all(r['status'] == ('ok' if r['variant_ms'] else 'timeout') for r in pairs)
valid = [(int(r['baseline_ms']), int(r['variant_ms'])) for r in pairs if r['status'] == 'ok']
n = len(valid)
assert all(0 <= t <= 30 for p in valid for t in p)
coverage = f'{n} / {len(pairs)} 对完整，改动版超时 {len(pairs)-n} 次'
groups = []
for size in sorted({int(r['size_kib']) for r in pairs}):
    rows = [r for r in pairs if int(r['size_kib']) == size]
    complete = [r for r in rows if r['status'] == 'ok']
    a = [int(r['baseline_ms']) for r in complete]
    b = [int(r['variant_ms']) for r in complete]
    diffs = [y-x for x, y in zip(a, b)]
    groups.append((size, f'{len(a)} / {len(rows)}', mean(a), mean(b), min(diffs),
                   mean(diffs), max(diffs), len(rows)-len(a)))


def intervals():
    items = [text(12, 69, '输入', color=SUB), text(94, 69, '完整对', 'middle', SUB),
             text(257, 69, '平均耗时（ms）', 'middle', weight=600),
             text(560, 69, '逐对差值（改动 − 对照，ms）', 'middle', weight=600)]
    for t in range(0, 31, 10):
        x = 150 + 7*t
        items += [path(f'M{x} 91V287'), text(x, 311, t, 'middle', SUB)]
    for t in range(-6, 5, 2):
        x = 582 + 25*t
        items += [path(f'M{x} 91V287', AXIS if not t else GRID, 1.5 if not t else 1),
                  text(x, 311, signed(t), 'middle', SUB)]
    for i, (size, count, a, b, lo, avg, hi, _) in enumerate(groups):
        assert -6 <= lo <= hi <= 4
        y = 126 + 64*i
        color = AMBER if avg > 0 else TEAL
        items += [text(12, y+5, f'{size} KiB'), text(94, y+5, count, 'middle', SUB),
                  mark(150+7*a, y-11, BLUE, 'square'), mark(150+7*b, y+11, TEAL),
                  '<g paint-order="stroke" stroke="var(--paper)" stroke-width="4">',
                  text(162+7*a, y-6, f'{a:g}', color=BLUE),
                  text(162+7*b, y+16, f'{b:g}', color=TEAL), '</g>',
                  path(f'M{582+25*lo} {y}H{582+25*hi}', color, 2.5),
                  path(f'M{582+25*lo} {y-6}v12M{582+25*hi} {y-6}v12', color, 1.8),
                  mark(582+25*avg, y, color, radius=6),
                  text(719, y+5, signed(avg), 'end', color, 17, 650)]
    items += [mark(34, 350, BLUE, 'square'), text(49, 355, '对照'),
              mark(127, 350, TEAL), text(142, 355, '改动'),
              text(388, 355, '右图的点为均值，横线为最小值至最大值', color=SUB),
              text(12, 393, f'合成示例 · {coverage}。差值为正表示变慢。', color=SUB)]
    save('interval', 412, '平均耗时降低了吗？同组里有没有反例？',
         '合成数据。1、8、64 KiB 的配对平均差依次为 −2、+1、−5 ms。8 KiB 组既有加速也有减速。', items)


def booktabs():
    rows = []
    for size, count, a, b, lo, avg, hi, failures in groups:
        rows.append(f'        <tr><th scope="row">{size}</th><td>{count}</td><td>{failures}</td>'
                    f'<td>{a:g}</td><td>{b:g}</td><td>{signed(avg)}</td>'
                    f'<td>[{signed(lo)}, {signed(hi)}]</td></tr>')
    body = '\n'.join(rows)
    html = f'''<figure class="v-figure">
  <div class="table-container" role="region" aria-label="按输入大小列出的配对耗时" tabindex="0">
    <table class="v-booktabs">
      <caption>每组的完整配对数、超时次数与耗时（ms）</caption>
      <thead>
        <tr><th rowspan="2" scope="col">输入（KiB）</th><th rowspan="2" scope="col">完整 / 总数</th><th rowspan="2" scope="col">超时</th><th colspan="2" scope="colgroup">平均耗时</th><th colspan="2" scope="colgroup">差值（改动 − 对照）</th></tr>
        <tr><th scope="col">对照</th><th scope="col">改动</th><th scope="col">均值</th><th scope="col">[最小, 最大]</th></tr>
      </thead>
      <tbody>
{body}
      </tbody>
    </table>
  </div>
  <figcaption class="v-caption">合成示例｜只用两端都完成的输入计算均值和逐对差值。64 KiB 组的改动版有一次超时，保留在总数中。正值表示变慢。</figcaption>
</figure>
'''
    (HERE / 'booktabs.html').write_text(html, encoding='utf-8')


def scatter():
    items = [text(12, 69, '改动版耗时（ms）', color=SUB)]
    for t in range(0, 31, 5):
        x, y = 58 + t*11, 419 - t*11
        items += [path(f'M{x} 89V419M58 {y}H388', AXIS if not t else GRID),
                  text(x, 445, t, 'middle', SUB), text(43, y+5, t, 'end', SUB)]
    items += [path('M58 419L388 89', AXIS, 1.8, '6 4'),
              text(223, 478, '对照耗时（ms）', 'middle', SUB),
              text(440, 118, '每个点是一对相同输入', weight=600),
              text(440, 148, '虚线上方表示改动后更慢。', color=SUB)]
    classes = [(TEAL, 'circle', '变快'), (BLUE, 'square', '相同'), (AMBER, 'triangle', '变慢')]
    counts = [0, 0, 0]
    for a, b in valid:
        i = 0 if b < a else 1 if b == a else 2
        counts[i] += 1
        items.append(mark(58 + a*11, 419 - b*11, *classes[i][:2], 6))
    for i, (color, shape, label) in enumerate(classes):
        y = 198 + 42*i
        items += [mark(448, y, color, shape, 6), text(470, y+5, label),
                  text(661, y+5, f'{counts[i]} / {n}', 'end', color, 18, 650)]
    items += [path('M440 318H695'), text(440, 356, f'完整配对 {n} / {len(pairs)}', weight=600),
              text(440, 386, '另有一对的改动版超时。', color=SUB),
              text(440, 416, '它没有可比较的完成时间。', color=SUB)]
    save('paired', 500, '哪些输入在改动后变慢了？',
         f'合成示例。{coverage}。改动后变快 {counts[0]} 对，持平 {counts[1]} 对，变慢 {counts[2]} 对。', items)


def ecdf():
    items = [text(12, 70, '在给定时间内完成的比例', color=SUB),
             path('M382 64H430', BLUE, 2.5), mark(406, 64, BLUE, 'square', 4), text(442, 70, '对照'),
             path('M533 64H581', TEAL, 2.5, '6 4'), mark(557, 64, TEAL, radius=4), text(595, 70, '改动')]
    for t in range(0, 31, 5):
        x = 80 + 21*t
        items += [path(f'M{x} 103V367'), text(x, 393, t, 'middle', SUB)]
    for p in range(0, 101, 25):
        y = 367 - p*2.64
        items += [path(f'M80 {y:g}H710', AXIS if not p else GRID), text(65, y+5, f'{p}%', 'end', SUB)]
    counts = []
    for i, (color, shape, dash) in enumerate([(BLUE, 'square', ''), (TEAL, 'circle', '7 4')]):
        values = sorted(p[i] for p in valid)
        counts.append(sum(t <= 18 for t in values))
        d, points = 'M80 367', []
        for t in sorted(set(values)):
            x, y = 80 + 21*t, 367 - 264*sum(v <= t for v in values)/n
            d += f'H{x}V{y:g}'
            points.append(mark(x, y, color, shape, 4))
        items += [path(d + 'H710', color, 2.5, dash), *points]
    items += [path('M458 103V373', AXIS, 1.6, '2 4'), text(458, 393, '18', 'middle', INK, 16, 650),
              text(395, 427, '耗时上限（ms）', 'middle', SUB),
              text(12, 463, f'18 ms 内完成的输入　对照 {counts[0]} / {n}，改动 {counts[1]} / {n}。', weight=600),
              text(12, 496, f'合成示例 · {coverage}。两条阶梯线都只统计这 {n} 对。', color=SUB)]
    save('ecdf', 514, '在 18 ms 内，有多大比例的输入能完成？',
         f'配对样本的经验累积分布。18 ms 内对照完成 {counts[0]}/{n}，改动版完成 {counts[1]}/{n}。{coverage}。', items)


# Keep failed and untested designs out of the Pareto comparison, not out of the map.
sweep = read('sweep.csv')
budget = 10
workers = sorted({int(r['workers']) for r in sweep})
buffers = sorted({int(r['buffer_kib']) for r in sweep})
assert len({(r['workers'], r['buffer_kib']) for r in sweep}) == len(sweep) == len(workers)*len(buffers)
points = [(r['id'], int(r['workers'])*int(r['buffer_kib']), int(r['time_us']))
          for r in sweep if r['status'] == 'ok']
eligible = [name for name, cost, t in points if t <= budget]


def feasibility():
    items = [text(12, 70, '并行数', color=SUB), text(419, 70, '每个工作线程的缓冲区（KiB）', 'middle', SUB)]
    for i, b in enumerate(buffers):
        items.append(text(194 + 150*i, 107, b, 'middle'))
    for i, w in enumerate(workers):
        items.append(text(49, 154 + 66*i, w, 'middle'))
    for row in sweep:
        x = 194 + 150*buffers.index(int(row['buffer_kib']))
        y = 149 + 66*workers.index(int(row['workers']))
        name = row['id']
        if row['status'] == 'ok':
            hit = name in eligible
            fill, ink = ('v-soft-teal', TEAL) if hit else ('surface', SUB)
            label = row['time_us'] + ('  ✓' if hit else '')
        else:
            assert not row['time_us']
            fill, ink = 'paper', AMBER if row['status'] == 'failed' else SUB
            label = {'failed': '校验失败', 'not_run': '未测'}[row['status']]
        items += [f'<rect x="{x-73}" y="{y-31}" width="146" height="62" '
                  f'fill="var(--{fill})" stroke="var(--{ink if name in eligible else GRID})"/>',
                  text(x-56, y+6, name, color=SUB), text(x+13, y+6, label, 'middle', ink, 17, 600)]
    items += [text(12, 354, f'{len(points)} 个有效配置中有 {len(eligible)} 个达标，分别是{"、".join(eligible)}。', weight=600),
              text(12, 391, '合成示例 · 格内为耗时（µs），✓ 表示达标。校验失败与未测均无有效耗时。', color=SUB)]
    save('coverage', 412, f'哪些配置的耗时不超过 {budget} µs？',
         f'合成扫参结果。{len(sweep)} 个配置中 {len(points)} 个有有效耗时。{"、".join(eligible)} 达标。K 校验失败，L 未测。', items)


def frontier():
    # Smaller is better on both axes. Tied coordinates do not dominate one another.
    best = [name for name, x, y in points
            if not any(u <= x and v <= y and (u < x or v < y) for _, u, v in points)]
    items = [text(12, 69, '耗时（µs）', color=SUB), mark(398, 63, TEAL, radius=6),
             text(414, 69, '非支配点'), mark(564, 63, SUB, 'square'), text(580, 69, '被支配点')]
    for cost in range(0, 33, 4):
        x = 66 + 19*cost
        items += [path(f'M{x} 90V412', AXIS if not cost else GRID), text(x, 439, cost, 'middle', SUB)]
    for t in range(8, 20, 2):
        y = 412 - 26*(t-7)
        items += [path(f'M66 {y}H706', GRID), text(50, y+5, t, 'end', SUB)]
    items.append(path('M66 412H706', AXIS))
    for name, cost, t in points:
        assert 0 < cost <= 32 and 7 < t <= 19
        x, y = 66 + 19*cost, 412 - 26*(t-7)
        ink, shape = (TEAL, 'circle') if name in best else (SUB, 'square')
        items += [mark(x, y, ink, shape, 6),
                  f'<rect x="{x+11}" y="{y-9}" width="18" height="18" fill="var(--paper)"/>',
                  text(x+13, y+5, name, color=ink, weight=650)]
    items += [text(386, 475, '总缓冲区（KiB，线程数 × 每线程容量）', 'middle', SUB),
              text(12, 516, 'G 和 J 都占 16 KiB。G 用 9 µs，比 J 少 1 µs。', weight=600),
              text(12, 550, f'合成示例 · 仅比较 {len(points)} 个有效配置，越靠左下越好。K 校验失败，L 未测。', color=SUB)]
    save('frontier', 570, '耗时和缓冲区都要省，哪些配置值得保留？',
         f'耗时和总缓冲区都越小越好。合成配置中，{"、".join(best)} 是非支配点。K 校验失败，L 未测。', items)


def breakdown():
    phases = [('等待', 'v-soft-amber', AMBER), ('传输', 'v-soft-blue', BLUE), ('计算', 'v-soft-teal', TEAL)]
    rows = [('对照', (4, 6, 10)), ('改动', (1, 5, 10))]
    items = [text(12, 68, '阶段耗时（ms）', color=SUB), text(718, 68, '合计', 'end', SUB)]
    for t in range(0, 21, 4):
        x = 92 + 27*t
        items += [path(f'M{x} 88V263', AXIS if not t else GRID),
                  text(x, 287, t, 'middle', SUB)]
    for i, (label, times) in enumerate(rows):
        assert len(times) == len(phases) and sum(times) <= 20 and min(times) > 0
        y = 127 + i*90
        items.append(text(12, y+6, label, weight=600))
        x = 92
        for t, (phase, fill, ink) in zip(times, phases):
            width = t*27
            items += [f'<rect x="{x}" y="{y-25}" width="{width}" height="50" '
                      f'fill="var(--{fill})" stroke="var(--{ink})"/>',
                      text(x+width/2, y+6, f'{phase} {t}' if width >= 82 else t, 'middle', INK, 16, 550)]
            x += width
        items.append(text(718, y+6, sum(times), 'end', weight=650))
    items += [text(12, 334, '从左到右依次为等待、传输、计算。等待少了 3 ms，传输少了 1 ms。', weight=600),
              text(12, 370, '合成示例 · 三段互不重叠，合计为端到端耗时。若阶段并行，改用共享时间轴。', color=SUB)]
    save('breakdown', 391, '总耗时从 20 ms 降到 16 ms，省在哪个阶段？',
         '合成示例。等待从 4 降到 1 ms，传输从 6 降到 5 ms，计算仍为 10 ms。三个阶段互斥。', items)


if __name__ == '__main__':
    intervals()
    booktabs()
    scatter()
    ecdf()
    feasibility()
    frontier()
    breakdown()
