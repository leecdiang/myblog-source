---
lang: zh-CN
title: Apple Health Pro：XML 数据解析与 CSV 转换
date: 2026-04-05 20:00:00
categories:
  - Everyday Anatomy
etoc: true
tags:
  - AI
  - Productivity
  - 数据处理
  - DataScience
  - 苹果健康
  - Apple
  - Health
  - XML
  - CSV
keywords: Apple Health XML to CSV, 苹果健康数据转换, AI 训练数据, 健康数据分析工具, XML 转换 CSV 教程
description: "我写了个小工具，把 iPhone 健康 App 导出的 ZIP 按来源和日期筛选，分成最多 15 类 CSV。支持 macOS、Windows 和 Linux。"
image_width: wide
---

{% note primary %}
有用户的 `导出.xml` 超过了 13 GB。文件里偶尔混进一个垂直制表符 `\x0b`，XML 解析器读到这里就停了。为了删掉这一个字节，得先把十几 GB 全读进内存吗？
{% endnote %}

<!-- more -->

<a href="https://github.com/leecdiang/Apple-Health-Pro/releases" target="_blank" rel="noopener" class="glass-pill download-btn"><i class="fab fa-github" aria-hidden="true"></i> 下载 Apple Health Pro</a>

## 从健康 App 导出 CSV

### 第一步：iPhone 端的原始导出

在健康 App 中点击头像，选择“导出所有健康数据”，保存生成的 `导出.zip`。

![健康 App 中导出所有健康数据的入口](Apple-Health-Pro-20260405-2.jpg)

### 第二步：筛选来源与日期

在 Apple Health Pro 里点 `SELECT DATA ARCHIVE`，直接选刚才的 ZIP。程序会在压缩包里找 XML，读出有哪些来源、记录最早和最晚到哪天。

在 `IDENTIFIED SOURCES` 勾选要保留的设备或 App，在 `Date range` 选起止日期。v8.6.0 按记录开始时间的日期筛选，首尾两天都算。

勾选 `Mask Device Names` 后，各个来源会分别改成 `AppleHealthPro_Device_01`、`AppleHealthPro_Device_02` 等。程序[在筛选之后才给来源编号](https://github.com/leecdiang/Apple-Health-Pro/blob/v8.6.0/health_app.py#L160-L175)，换个日期范围重新导出，两个文件里的 `Device_01` 可能指向不同设备。时间和数值仍然保留，分享前记得检查这几列。

点击 `EXECUTE EXPORT`，CSV 就保存在 ZIP 所在的目录里。换条件重导前，先把上次的 CSV 移走。同名文件会被覆盖，多出来的旧分卷还会留在原处。

![导出日志中，日常活动记录拆成两卷，游泳等没有记录的类别被跳过](Apple-Health-Pro-20260503.png)

### 第三步：查看分类后的文件

比如想查这几个月哪天没记上步数，打开 `3_Daily_Activity.csv`。如果日志里说拆成了两卷，就把这次导出的 `3_Daily_Activity_Part1.csv` 和 `3_Daily_Activity_Part2.csv` 合起来看。用数据透视表就能查，也可以这样问模型。

> 只看 `type` 为 `HKQuantityTypeIdentifierStepCount` 的记录。按 `sourcename` 分组，取 `startdate` 的前十位作日期，统计每个来源每天有几条记录。对照我选的起止日期，列出各来源缺记录的日子。

一天没有记录，跟有一条记录写着 0 步，是两回事。如果从某一天起所有来源一起断了，先核对原始导出。[v8.6.0 的解析循环](https://github.com/leecdiang/Apple-Health-Pro/blob/v8.6.0/health_app.py#L95-L136)遇到 `ParseError` 会停下来，已经读到的那部分却仍然能导出。

再打开第 11 组的 `11_Workouts_Training.csv`，同一列 `value` 里既可能有运动时长，也可能有跑步功率。

先看[这三列是怎么填的](https://github.com/leecdiang/Apple-Health-Pro/blob/v8.6.0/health_app.py#L103-L124)。遇到 `Workout`，`type` 取自 `workoutActivityType`，`value` 和 `unit` 存的是运动时长和时长单位。遇到普通的 `Record`，三列就照抄原来的类型、数值和单位。

[分类代码](https://github.com/leecdiang/Apple-Health-Pro/blob/v8.6.0/health_app.py#L178-L219)按关键词逐组匹配，`RunningPower` 既命中第 8 组的 `runningpower`，又命中第 11 组的 `running`。所以算时长得先挑出相应的运动记录，统一单位。统计总记录数时，直接把各文件的行数相加又会重复计算。没有匹配记录的组不生成文件。

| 序号 | 分类 | 文件名（未分卷） | 匹配示例 |
| :----: | :--------------------------------- | :--------------------------- | :------------------------------- |
| **01** | **核心心血管** (Heart & Cardio)         | `1_Heart_Cardio.csv`         | 心率、静息心率、HRV (心率变异性)、步行平均心率       |
| **02** | **身体成分** (Body Metrics)            | `2_Body_Metrics.csv`         | 体重、BMI、体脂率、瘦体重、身体水分              |
| **03** | **日常基础消耗** (Daily Activity)        | `3_Daily_Activity.csv`       | 步数、活动能量消耗、静息能量消耗、步行距离、爬楼层数       |
| **04** | **睡眠与恢复** (Sleep Recovery)         | `4_Sleep_Recovery.csv`       | 睡眠分析 (核心、深度、快速动眼、清醒等状态)          |
| **05** | **步态与行动力** (Mobility & Gait)       | `5_Mobility_Gait.csv`        | 步行速度、步长、不对称性、双足支撑时间、步态稳定性        |
| **06** | **生殖与生理健康** (Reproductive)         | `6_Reproductive.csv`         | 经期记录、排卵测试结果、宫颈粘液质量               |
| **07** | **生命体征** (Vitals & Respiratory)    | `7_Vitals_Respiratory.csv`   | 血氧饱和度、呼吸率、体温、血压                  |
| **08** | **跑步动态** (Running Dynamics)      | `8_Running_Dynamics.csv`     | 跑步功率、垂直振幅、触地时间、跑步步幅、跑步速度         |
| **09** | **骑行表现** (Cycling Stats)           | `9_Cycling_Stats.csv`        | 骑行功率、踏频、骑行速度、功能性阈值功率 (FTP)       |
| **10** | **游泳与水域** (Swimming & Water)       | `10_Swimming_Water.csv`      | 游泳距离、划水次数、水下深度、水温                |
| **11** | **通用体能训练** (Workouts & Training)   | `11_Workouts_Training.csv`   | 类型名含 `workout`、`running`、`walking`、`cycling` 或 `strength` 的记录 |
| **12** | **环境与感官** (Environment & Senses)   | `12_Environment_Senses.csv`  | 日照时间、环境音量暴露、耳机音量暴露               |
| **13** | **营养与摄入** (Nutrition & Hydration)  | `13_Nutrition_Hydration.csv` | 膳食能量、碳水、蛋白质、饮水量、咖啡因摄入            |
| **14** | **心理状态与正念** (Mindfulness & Mental) | `14_Mindfulness_Mental.csv`  | 心理状态打卡、情绪追踪、正念冥想时间               |
| **15** | **症状与病史** (Symptoms & Illness)     | `15_Symptoms_Illness.csv`    | 类型名含 `symptom` 的记录 |

## 十几 GB 的 XML 怎么读

直接写 `f.read().replace(b'\x0b', b'')`，Python 会先执行 `f.read()`，把解压后的整个 XML 读进内存，接着才开始替换。

我在 [v8.4.0](https://github.com/leecdiang/Apple-Health-Pro/blob/v8.4.0/health_app.py) 里给压缩包里的文件流套了一层 `CleanStream`。`iterparse` 要读多少，就清理多少。下面是它的 `read` 方法。

```python
def read(self, size=-1):
    chunk = self.stream.read(size)
    if chunk:
        return chunk.replace(b'\x0b', b'')
    return chunk
```

只要解析器每次要的块大小有上限，清洗这一步的额外空间就是 O(1)。直接调用无参数的 `read()` 还是会读到文件末尾。

{% raw %}
<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="Apple Health Pro 从 ZIP 到 CSV 的内存占用">
<svg viewBox="0 0 740 202" role="img" aria-label="CleanStream 按块清洗 XML，解析出的记录积存在列表里，再转成 DataFrame，最后筛选来源、日期并分卷输出"><g fill="var(--chart-blue)" fill-opacity=".09" stroke="var(--chart-blue)"><rect x="12" y="42" width="196" height="102" rx="9"/><rect x="532" y="42" width="196" height="102" rx="9"/></g><rect x="255" y="42" width="230" height="102" rx="9" stroke="var(--chart-amber)" fill="var(--chart-amber)" fill-opacity=".1"/><g stroke="var(--text-secondary)" stroke-width="2" fill="none"><path d="M213 93H248l-9 -8m9 8-9 8M490 93H525l-9 -8m9 8-9 8"/></g><g text-anchor="middle" class="v-ink" font-size="18"><text x="110" y="82">CleanStream</text><text x="110" y="114">逐块清洗 XML</text><text x="370" y="82">记录列表 → DataFrame</text><text x="370" y="114">保留各条记录的字段</text><text x="630" y="82">筛选、分类</text><text x="630" y="114">分卷写 CSV</text></g><g text-anchor="middle" class="v-sub" font-size="16"><text x="110" y="176">缓冲区随块大小变化</text><text x="370" y="176">内存随记录数增长</text><text x="630" y="176">每卷最多 88 万条</text></g></svg>
</div>
<p class="v-caption">图 1｜在界面上选日期的时候，程序已经把 XML 读过一遍了。只导出最近一个月，也得先给前几年的记录留出内存。</p>
</div>
{% endraw %}

## 内存还花在哪儿了

每读完一条有来源的 `Record` 或 `Workout`，程序都会往 `attribute_list` 里添一个字典。等解析结束，再把这份列表转成 pandas 的 DataFrame。

三千万条记录里，心率的值会变，`type`、`unit` 和来源名却有大量重复。我用 `sys.intern()` 让相同的字符串共用一份。

解析完我还调了一次 `gc.collect()`。这时 `attribute_list` 仍然引用着每一条记录的字典，垃圾回收释放不了它们。构造 DataFrame 时，新表和旧列表会同时占用内存。

![活动监视器里 HealthPro 占用 6.33 GB 内存](Apple-Health-Pro-20260407.png)

![另一次截图中 HealthPro 占用 2.26 GB 内存](Apple-Health-Pro-20260407-1.png)

这是当时留下的两张内存截图，分别是 6.33 GB 和 2.26 GB。截图里看不到读到了第几条，拿它们相减算不出峰值省了多少。

最后还有 Excel 打不开大文件的问题。做过压力测试后，我把分卷阈值定在了 88 万条记录。当时一卷大约 90 MB，换一批数据，光是来源名的长短就会影响文件大小。

---

## 源码

接下来还想多提取一些运动指标，直接在程序里画图。

<a href="https://github.com/leecdiang/Apple-Health-Pro" target="_blank" rel="noopener" class="glass-pill"><i class="fab fa-github" aria-hidden="true"></i> leecdiang/Apple-Health-Pro</a>
