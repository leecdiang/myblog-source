---
lang: zh-CN
title: "Silemetry：Apple Silicon 持续负载测量工具的开发记录"
date: 2026-08-03 14:30:00
categories:
  - Everyday Anatomy
etoc: true
published: true
tags:
  - macOS
  - SwiftUI
  - Rust
  - Metal
  - Apple Silicon
  - 项目复盘
description: "我想知道无风扇的 M4 MacBook Air 在连续负载下能撑多久，动手写了个工具，把温度、功耗、频率和每个核心的利用率画在同一条时间轴上。"
keywords: Silemetry, macOS, SwiftUI, Rust, Metal, Apple Silicon, 遥测, 散热测试, 性能分析, 项目复盘
---

{% note primary %}
从 7 月 28 日第一次提交，到 8 月 3 日发布 v0.2.1，我花了一周给自己的 MacBook Air 做了个持续负载测量工具。下面的实现和验收记录以这一版为准。
<a href="https://github.com/leecdiang/Silemetry-mac/tree/v0.2.1" target="_blank" rel="noopener" class="glass-pill"><i class="fab fa-github" aria-hidden="true"></i> Silemetry v0.2.1</a>
{% endnote %}

<!-- more -->

## 消失的最高温

有一版 Silemetry，测试跑久了再点 Stop and Save，开头测到的最高温就可能从摘要里消失。打开 `samples.jsonl`，那条高温记录还在。

问题出在我拿来算峰值的数组上。[实时曲线](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TestCoordinator.swift#L158-L161)用的是 `samples`，里面最多留 7200 条。

```swift
samples.append(sample)
if samples.count > maxSamples { samples.removeFirst() }
```

按半秒一条算，一个小时就装满了。第 7201 条进来的时候，第一条就没了。拿测试结束时的数组求最大值，算出来的是最后一小时的最高温。

后来每读到一条，就让 `RunAccumulator` 记上一笔。现在就算点 Stop，摘要也是从头算的。仓库里有条[回归测试](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBenchTests/ThermalBenchTestSuite.swift#L617-L651)，造了 8000 条样本，只有 `i == 100` 时给 99 °C，其余都在 40 到 49 °C 之间。取最后 7200 条只能算出 49 °C，全程统计要拿到 99 °C 才对。

就算一条没少，峰值也可能算低。假设这次两个 CPU 温度传感器分别报 70 °C 和 90 °C，我早期用来算峰值的 Average 只有 80 °C。要找最热的那个点，得读 Hottest，再对每次采样的 Hottest 取最大值。

![Silemetry 在冷却阶段显示的 CPU 平均温度、最高温度、功耗、频率和各核心利用率](silemetry-overview.png)

写盘失败时，情况可能恰好反过来。内存里的统计还在更新，摘要看起来没问题，从文件里读回来的曲线却短了一截。所以 Compare 打开记录时还得再查一次磁盘。

## 1. 我想看降频那一刻发生了什么

我的主力机是 M4 MacBook Air，轻，续航也长。它没有风扇，平时用着安静，持续跑满的时候也只能靠机身被动散热。

浏览网页、处理文档时感觉不太出来，长时间编译、导出视频或者在本地跑模型，开始几分钟和跑了半个小时，速度就可能不一样。我关心的是这几件事。

- 第几分钟开始降频？
- 降频前后的频率和功耗分别是多少？
- CPU 与 GPU 同时工作时，谁先受热限制？
- 机身冷却后，性能恢复需要多久？
- 两次测试之间的差异究竟来自散热条件，还是来自供电、低电量模式和后台进程？

Geekbench 的短时成绩回答不了这几个问题。循环跑 Cinebench 能看出成绩有没有往下掉，我还想把那一刻的温度、功耗和频率对上。

```text
空闲状态 → 开始负载 → 温度爬升 → 功耗稳定 → 频率变化 → 停止负载 → 冷却恢复
```

假设第 6 分钟频率掉下去了，我想在同一时间点看到 CPU 和 GPU 各用了多少瓦、温度多高、系统报告的 Thermal State 是什么。更换环境或散热条件后，两轮测试也得能放在一起对照。

所以我先做连续采样，把数据存下来，再设计能重复跑的压力负载。

### 1.1 原生、轻量，不关 SIP，不装内核扩展

立项时我给自己定了几个要求。

- **原生应用**：使用 SwiftUI 和 macOS 原生框架，不使用 Electron 套壳；
- **开箱即用**：拖入 Applications 即可，不依赖 Homebrew、Python 或外部服务；
- **无需管理员权限**：运行测试时不弹 sudo，不要求用户输入密码；
- **不关闭 SIP**：不修改系统安全策略；
- **不安装内核扩展**：所有采样和负载都在用户态完成。

这样一来，靠反复启动 `powermetrics` 采样就不合适了。我选了进程内的 IOReport 方案，在用户态就能读到需要的指标。代价是这部分接口没有公开的长期兼容承诺，换系统版本还得再试。

### 1.2 为什么叫 Silemetry

项目最初名为 ThermalBench。设备识别、遥测、外部负载监控和历史比较陆续加入后，应用的范围已超出单纯的热测试。

于是我把公开名称改成了 Silemetry：`Silicon + Telemetry`。

工程目录和部分类型仍保留 `ThermalBench` 名称。这些内部标识不影响使用，我就没为改名做大范围重构。

## 2. Swift、Rust、C 与 Metal 混合架构

### 2.1 整体架构

Swift 负责界面和调度，Rust 采样，C 和 Metal 分别给 CPU 和 GPU 加负载。一条温度记录到了 `TestCoordinator`，要分头更新曲线、摘要和文件。

<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="Silemetry 的采样、调度与存储">
<svg viewBox="0 0 850 346" role="img" aria-label="Swift 通过 C ABI 从静态链接的 Rust 遥测库取得样本，分别更新实时曲线、摘要和归档"><defs><marker id="silemetry-flow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="var(--muted)"/></marker></defs><g fill="var(--surface)" stroke="var(--line)" stroke-width="1.5"><rect x="10" y="50" width="224" height="80" rx="10"/><rect x="313" y="50" width="224" height="80" rx="10"/><rect x="616" y="50" width="224" height="80" rx="10"/><rect x="10" y="228" width="248" height="104" rx="10"/><rect x="301" y="228" width="248" height="104" rx="10"/><rect x="592" y="228" width="248" height="104" rx="10"/></g><g fill="none" stroke="var(--muted)" stroke-width="1.75" marker-end="url(#silemetry-flow)"><path d="M234 90H310"/><path d="M537 90H613"/><path d="M425 130V225"/><path d="M425 178H134V225"/><path d="M425 178H716V225"/></g><g text-anchor="middle" font-size="16" fill="var(--muted)"><text x="273" y="75">C ABI</text><text x="576" y="75">启停</text><text x="122" y="106">Rust 静态库 · macmon</text><text x="425" y="106">Swift · @MainActor</text><text x="728" y="106">C 线程 · Metal 内核</text><text x="510" y="165">每读到一条样本</text><text x="134" y="286">最近 7200 条</text><text x="134" y="311">SwiftUI 实时曲线</text><text x="425" y="286">全程统计</text><text x="425" y="311">SwiftData 保存摘要</text><text x="716" y="286">分批追加写入</text><text x="716" y="311">samples.jsonl</text></g><g fill="var(--ink)" font-size="18" font-weight="600" text-anchor="middle"><text x="122" y="82">TelemetryCore</text><text x="425" y="82">TestCoordinator</text><text x="728" y="82">CPU / GPU 负载</text><text x="134" y="261" fill="var(--chart-blue)">samples</text><text x="425" y="261" fill="var(--chart-teal)">RunAccumulator</text><text x="716" y="261" fill="var(--chart-amber)">SampleArchive</text></g><text x="10" y="27" fill="var(--ink)" font-size="18" font-weight="600">Silemetry · 进程内采样与负载控制</text></svg>
</div>
<p class="v-caption">图 1｜Rust 遥测库静态链接进 App，Swift 通过 C ABI 调用。三条数据路径里，只有实时曲线受 7200 条的限制。</p>
</div>

![Silemetry 首页的设备信息、测试预设和最近几次记录](silemetry-swiftui.png)

### 2.2 SwiftUI 应用层

SwiftUI 负责应用外观、页面路由和状态展示。界面主要由几类页面组成：

- Home：选择预设或进入自定义测试；
- Active Test：展示当前阶段、实时指标和曲线；
- Results：查看温度、功耗、频率、核心利用率和数据质量；
- History：管理历史测试；
- Compare：比较两次测试；
- Diagnostics：检查设备和遥测后端状态。

全局导航和上下文由 `AppModel` 管理，测试运行状态由 `TestCoordinator` 统一发布。SwiftUI View 不直接控制 CPU/GPU worker，也不直接触碰 FFI handle，只根据状态更新界面并提交用户意图。

页面切换、窗口销毁与用户取消都可能发生在采样途中。资源留在服务层，切换页面就不必跟着停掉测试。

### 2.3 TestCoordinator：测试调度与状态机

`TestCoordinator` 是整个应用的核心。它运行在 `@MainActor` 上，负责测试配置、阶段切换、采样循环、负载启停和最终记录生成。

这是它的状态定义，省略了其余成员。

```swift
@MainActor
@Observable
final class TestCoordinator {
    enum State: Equatable {
        case idle
        case running(TestPhase, elapsed: TimeInterval, remaining: TimeInterval)
        case complete(RunRecord)
        case cancelled(RunRecord)   // 中断，但保存数据
        case discarded              // 丢弃，不保存
        case failed(String)
    }

    var state: State = .idle
}
```

比如 `.cancelled` 带一份 `RunRecord`，`.discarded` 则什么也不带。前者停下来还要存，后者连样本文件也得删掉。

### 2.4 Rust 遥测核心

`TelemetryCore` 是一个嵌入应用的 Rust crate，里面用到了 macmon 0.8.0。它负责：

1. 启动后台采样线程；
2. 按指定间隔读取底层指标；
3. 把结果转换成 C 兼容结构体；
4. 给每条样本分配递增序列号；
5. 通过 FFI 向 Swift 提供等待、读取、停止和销毁接口。

Rust 负责维护采样队列，Swift 遇到错误还可以通过 FFI 读取详细信息。

### 2.5 C：CPU 工作负载与每核心利用率

CPU 负载由 C 实现。每个 worker 使用 pthread 启动，在循环中执行 NEON FMA 运算，持续消耗执行单元，同时通过校验和防止编译器把计算优化掉。

每核心利用率也放在 C 层，通过 `host_processor_info` 读取每个逻辑核心的 tick 变化，再计算相邻采样之间的 busy ratio。

### 2.6 Metal：GPU 计算负载

GPU 负载由 Metal compute shader 生成。shader 主要执行 FMA、三角函数和寄存器内迭代，目标是让负载偏向计算而不是大规模内存搬运。

Swift 侧的 `GPUWorkloadManager` 负责创建 command queue、pipeline、buffer 和持续提交循环。Metal shader 在构建阶段编译为 `default.metallib`，随应用一起打包。

### 2.7 SwiftData 与 JSONL：两层数据存储

测试数据分成两层：

- **JSONL 文件**保存逐条原始样本；
- **SwiftData** 保存每次测试的摘要和索引。

目录大致是：

```text
Application Support/Silemetry/
└── Runs/
    └── <run-uuid>/
        └── samples.jsonl
```

长时间测试可能积累几千至几万条样本。若逐条映射为数据库实体，写入、查询和迁移都会承担额外成本；JSONL 则支持流式追加，个别行损坏后仍可尝试读取其余记录。

History 的访问模式不同：它需要排序、检索、重命名和快速展示摘要。因此，每次测试的元数据和统计摘要由 SwiftData 管理。

## 3. Apple Silicon 的遥测实现

### 3.1 进程内遥测与 `powermetrics` 的取舍

在终端里自己跑 `powermetrics`，看看输出就行。把它接进 App，除了部分指标要提权，还得管子进程什么时候启停、怎么从 stdout 里切出一条完整样本、读到一半进程退出了怎么办。我想在 Swift 里直接等下一条样本，拿到一组数值或者一个错误码。

### 3.2 macmon 的嵌入与接口封装

macmon 解决了底层通道枚举和大量指标聚合问题。我把 0.8.0 版的相关源码放在自己的 Rust crate 里，CI 构建时不用再单独下载它。

TelemetryCore 对上层只提供一组 C 函数，Swift 看到的只有需要的字段和错误码。以后上游改了内部类型，也可以把改动留在 Rust 这一边。

### 3.3 Swift 与 Rust 的 FFI 接口

Rust 通过 `extern "C"` 导出函数，Swift 通过 Bridging Header 调用。下面摘出三个函数签名。

```rust
#[no_mangle]
pub extern "C" fn tb_telemetry_create() -> *mut TelemetrySampler {
    // ...
}

#[no_mangle]
pub extern "C" fn tb_telemetry_wait_next(
    handle: *mut TelemetrySampler,
    after_sequence_id: u64,
    timeout_ms: u32,
    out_sample: *mut TBTelemetrySample,
) -> TBErrorCode {
    // ...
}

#[no_mangle]
pub extern "C" fn tb_telemetry_destroy(handle: *mut TelemetrySampler) {
    // ...
}
```

Swift 把上一次读到的序列号交给 `wait_next`。有更新的样本就返回最新一条，否则等到有新数据、超时或采样停止。Swift 不用反复空查。假如两次读取之间 Rust 已经采了好几条，序列号会跳过去，中间几条不会逐条补发。

跨语言结构体里的数值字段用固定宽度类型，哪些指标可用由位掩码标记。

### 3.4 温度、功耗、频率和利用率的数据口径

Silemetry 记录的主要指标包括：

- **CPU / GPU 平均温度**：多个有效传感器的聚合值；
- **CPU / GPU Hottest 温度**：本次采样中最高的有效传感器值；
- **CPU / GPU 功耗**：用能量计数的差分除以采样时间，得到该区间的平均功率；
- **P/E Cluster 频率**：当前采样周期内的簇频率；
- **CPU 利用率**：0 到 1 的归一化利用率；
- **每核心利用率**：每个逻辑核心的 busy ratio；
- **电源状态**：AC、Battery 或 Unknown；
- **Low Power Mode**：每次采样时是否启用，摘要里另比较首尾两次。

[Rust 传回的结构体](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/TelemetryCore/src/sampler.rs#L96-L125)里也有 GPU 利用率，但 v0.2.1 的 [Swift 采样代码](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TelemetryService.swift#L234-L240)只接了 CPU 利用率。这版导出的 JSONL 可以查 GPU 温度和功耗，查不到 GPU 利用率。

### 3.5 Average 与 Hottest Sensor

开头那个例子里，80 °C 和 90 °C 在 Swift 里各有一个字段。`cpuTemp` 画平均温度趋势，`cpuTempHottest` 用来找峰值。

[给 RunAnalyzer 的测试](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBenchTests/ThermalBenchTestSuite.swift#L142-L162)故意让两条曲线错开 5 °C。10 条合成样本，Average 从 45 升到 54 °C，Hottest 从 50 升到 59 °C。CPU 峰值必须是 59 °C。写错字段也能画出一条很像样的升温曲线，光看图很难发现。

### 3.6 每项指标独立的 availability 与 validity mask

早期 TelemetryCore 有一个过于粗糙的“样本有效”标志。问题是，不同指标的可用性并不一致：某台机器可能有 CPU 温度但没有 GPU 温度，或者功耗有效但频率暂时不可用。

v0.2.1 改成逐字段 mask：

```rust
let sane_temp = |v: f32| v.is_finite() && v > -50.0 && v < 150.0;

if t.cpu_sensor_count > 0 && sane_temp(t.cpu_temp_avg) {
    mask |= TB_AVAIL_CPU_TEMP;
}
if t.cpu_sensor_count > 0 && sane_temp(t.cpu_temp_max) {
    mask |= TB_AVAIL_CPU_TEMP_HOTTEST;
}
if metrics.cpu_power.is_finite() && metrics.cpu_power >= 0.0 {
    mask |= TB_AVAIL_CPU_POWER;
}
if metrics.pcpu_freq_mhz > 0 {
    mask |= TB_AVAIL_P_FREQ;
}
```

v0.2.1 用同一份逐项判断的结果填写 `available_mask` 和 `valid_mask`。Swift 读 `available_mask` 对应的位，决定温度字段填读数还是留作 `nil`。

```text
底层不可用 → Optional 为 nil → 这项指标跳过该样本 → UI 显示 Not available
```

### 3.7 不同 Apple Silicon 设备的兼容性

设备信息在运行时读取。

- `hw.model`：机型标识；
- `machdep.cpu.brand_string`：芯片名称；
- `ProcessInfo.processorCount`：逻辑核心数；
- `hw.perflevelN.logicalcpu`：P/E 拓扑；
- `ProcessInfo.physicalMemory`：内存容量；
- `MTLCreateSystemDefaultDevice()`：Metal 设备；
- `ProcessInfo.operatingSystemVersion`：系统版本。

拓扑读取失败时标记为 Unknown；GPU 核心数缺少可靠读取接口时留空。按核心总数猜测 P/E 划分，会把未验证的假设写入设备记录。

每次测试开始时，设备信息会被快照到 RunRecord。这样即使把数据库迁移到另一台 Mac，历史记录仍然描述测试发生时的设备，而不是当前设备。

## 4. CPU 与 GPU 负载控制

### 4.1 CPU 压力线程

CPU worker 的主要循环如下，省略了初始化和校验和的具体计算。

```c
while (!atomic_load(&g_stop_flag)) {
    for (int iter = 0; iter < 1000; iter++) {
        for (int i = 0; i < 16; i++) {
            c[i] = vfmaq_f32(
                vfmaq_f32(vfmaq_f32(c[i], a[i], b[i]), b[i], c[i]),
                a[i], vfmaq_f32(a[i], b[i], c[i])
            );
        }

        if ((iter & 0xFF) == 0) {
            // 累积校验和，避免计算被优化掉
        }
    }
}
```

工作线程不做文件 I/O，也不频繁分配内存。[循环结束时](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/WorkloadCore/cpu_workload.c#L68-L87)，每个线程把自己的校验和异或进全局的 `g_checksum`。

线程数可以手动填。填 0 时，[C 代码](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/WorkloadCore/cpu_workload.c#L92-L106)按系统报告的在线逻辑 CPU 总数创建线程。选 P 核或 E 核改的是线程调度偏好。

### 4.2 Performance Core 与 Efficiency Core

Apple Silicon 是异构核心架构。P 核追求性能，E 核追求能效，两者在频率、功耗和热行为上差异明显。

同样的线程数，放在 P 核和 E 核上，产生的功耗与温升可能完全不同。因此自定义测试允许用户选择：

- All Cores；
- Performance Cores；
- Efficiency Cores。

### 4.3 P/E 拓扑的动态识别

我这台 M4 是 4P + 6E。换一台机器，UI 读 `sysctl` 返回的拓扑和设备快照。读不到就只列逻辑编号，把核心类型标成 Unknown。

### 4.4 QoS 与线程调度

工作线程启动时，根据选项设置服务质量等级（QoS）。

```c
case CPU_CORE_TYPE_PERFORMANCE:
    pthread_set_qos_class_self_np(QOS_CLASS_USER_INTERACTIVE, 0);
    break;

case CPU_CORE_TYPE_EFFICIENCY:
    pthread_set_qos_class_self_np(QOS_CLASS_BACKGROUND, 0);
    break;
```

{% note warning %}
QoS 只影响调度倾向。系统仍然可以根据热状态、前台任务和整体负载迁移线程，所以结果页写的是 P/E preference。
{% endnote %}

同时记录每核心利用率，便于事后检查实际调度分布是否大体符合所选偏好。

### 4.5 Metal Compute GPU Workload

GPU workload 使用 compute shader，线程主要在寄存器中进行 FMA 和 `sin/cos` 计算：

```metal
kernel void thermal_gpu_load(
    device float4 *output [[buffer(0)]],
    device const float4 *input [[buffer(1)]],
    uint id [[thread_position_in_grid]])
{
    float4 a = input[id % 16];
    float4 b = float4(id * 0.618f, id * 1.618f, id * 2.718f, id * 3.141f);
    float4 c = float4(0.0f);

    for (uint i = 0; i < KERNEL_INTENSITY; i++) {
        c = fma(fma(fma(c, a, b), b, c), a, fma(a, b, c));
        c = fma(sin(c), cos(c), c);
        a = fma(a, float4(1.0001f), float4(0.0001f));
        b += float4(c.x * 0.001f, c.y * 0.002f, c.z * 0.003f, c.w * 0.004f);
    }

    output[id] = c;
}
```

每轮提交后等待 command buffer 完成，再开始下一轮计算。这既限制了 GPU 命令的排队规模，也使停止流程能够等待当前任务完成后再释放资源。

### 4.6 Moderate 与 Maximum GPU 模式

[两个 Metal 内核](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/WorkloadCore/metal/thermal_gpu.metal)和[提交循环](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/GPUWorkloadManager.swift)都不一样。

- **Moderate** 用轻量内核，每个线程迭代 256 次，提交之间休眠 20 ms。
- **Maximum** 用上面那段内核，`KERNEL_INTENSITY` 是 1024，上一轮结束就接着提交。

界面里的约 30% 和约 100% 指预期利用率。它们控制不了功率上限，后台也在用 GPU 时尤其如此。

### 4.7 CPU Only、GPU Only 与 Combined Test

按配置分别启动两种负载。下面只保留启动调用，省略配置构造和日志。

```swift
if config.workloadType.usesCPU {
    cpu_workload_start(&cfg)
}

if config.workloadType.usesGPU {
    gpuWorkload?.start(intensity: config.gpuIntensity)
}
```

三种模式的意义不同：

- CPU Only：观察 CPU 持续功耗和频率；
- GPU Only：观察 GPU 温度、功耗和共享热预算；
- Combined：观察 CPU/GPU 争夺整机功耗与散热能力时的行为。

UI、有效性判断和 Compare 都根据工作负载类型决定哪些字段是关键指标。GPU Only 不会因为 P-Core frequency 缺失就被判成无效测试。

### 4.8 Monitor Only：监控外部程序负载

Monitor Only 不启动内部 CPU/GPU worker，只负责连续采样。它适合和外部程序配合：

- 跑 Cinebench；
- 编译大型工程；
- 执行本地模型推理；
- 运行 Blender、视频导出或科学计算。

这种模式没有固定结束时间，用户点击 Finish Recording 才结束。样本阶段被记录为 `monitoringExternal`，不会和标准测试中的 Baseline 混在一起。

## 5. 测试阶段与终止流程

### 5.1 Baseline、Loading、Transition 与 Cooldown

标准测试被拆成四个阶段：

| 阶段 | 作用 |
|---|---|
| Baseline | 不启动内部负载，记录空闲状态和起始环境 |
| Loading | 启动 CPU、GPU 或组合负载，观察升温和稳态 |
| Transition | 停止负载后的短暂过渡，观察热惯性 |
| Cooldown | 继续采样，观察温度和频率恢复 |

阶段时长来自 `TestConfiguration`。进 Loading 前启动 workload，进入 Transition 时停止 workload，采样本身持续贯穿全部阶段。

### 5.2 正常完成、Stop and Save 与 Discard

测试有三种主要结局：

- **Complete**：所有阶段正常结束；
- **Stop and Save**：用户提前停止，但保留已经采集的数据；
- **Discard**：终止并删除本次测试产生的数据。

### 5.3 测试收尾的单一所有权

早期实现中，Stop 按钮会立即构造一条记录，而正在运行的 `start()` 任务在发现取消后也会构造记录。两个路径都认为自己有权结束测试，于是可能出现：

- 同一测试保存两次；
- Stop 后又进入下一阶段；
- 一个路径删文件，另一个路径仍保存文件路径；
- `.cancelled` 很快又被 `.complete` 覆盖。

现在按钮只发出停止或丢弃的请求。`start()` 停掉负载和遥测，尝试写完最后一批样本，再决定要交给界面什么。下面是[这段代码](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TestCoordinator.swift#L182-L235)的伪代码，省略了设备快照、时间和归档状态等细节。

```swift
switch finishReason {
case .discarded:
    SampleArchive.deleteFiles(uuid: runUUID)
    state = .discarded

case .saveInterrupted:
    let analysis = accumulator.makeAnalysis(config: testConfig)
    let run = Self.buildRunRecord(analysis: analysis, ...)
    run.wasInterrupted = true
    state = .cancelled(run)

case .failedSavePartial:
    if accumulator.sampleCount > 0 {
        let analysis = accumulator.makeAnalysis(config: testConfig)
        let run = Self.buildRunRecord(analysis: analysis, ...)
        run.wasInterrupted = true
        partialRun = run
    }
    state = .failed(lastTelemetryError ?? "Telemetry read failed")

case nil:
    let analysis = accumulator.makeAnalysis(config: testConfig)
    let run = Self.buildRunRecord(analysis: analysis, ...)
    state = .complete(run)
}
```

真正往 SwiftData 里存的是 [TestView](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Views/TestView.swift#L60-L88)。它收到 `.complete(run)` 或 `.cancelled(run)` 后，先看样本数和时长是不是都大于 0，再调用 `persistRun`。收到 `.discarded`，直接回首页。

### 5.4 测试开始时间、总时长和样本跨度

项目中有三个容易混淆的时间：

- `createdAt`：测试真正开始的墙钟时间；
- `duration`：遥测运行到最后一条样本的总时长；
- `sampleSpan`：读到的第一条和最后一条样本之间的时间差。

早期版本在测试结束时才初始化 RunRecord，导致 Results 中的 “Started” 实际接近保存时间。另一个版本用 `lastElapsed - firstElapsed` 作为 duration，漏掉了启动到第一条样本之间的时间。

现在一进 `start()` 就记下 `runStartedAt`。每条样本的已用时间则在 [Swift 收到读数时](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TelemetryService.swift#L180-L187)用单调时钟算。假设遥测启动后第 5 秒才读到第一条，第 65 秒读到最后一条，`duration` 是 65 秒，`sampleSpan` 只有 60 秒。

### 5.5 电源、低电量模式和环境变化

跑到一半拔掉电源，光看最后一条就会以为全程在用电池。`RunRecord` 会把首尾两条样本里的供电和低电量模式都记下来。

```text
powerSourceAtStart
powerSourceAtEnd
powerSourceChanged
lowPowerModeAtStart
lowPowerModeAtEnd
lowPowerModeChanged
```

电源状态读不到就记 Unknown。首尾的供电或低电量模式不同，Compare 会告警。这个比较也可能漏掉一次切换，比如拔过电源，又在测试结束前插回去了。

室温得手填。空着就存 `nil`。哪怕两次都没填，Compare 也会提醒我，两次的室温是不是一样还不知道。

### 5.6 失败后的部分结果保存

偶尔读不到一次，下一条成功就把失败计数清零。v0.2.1 的 `TestCoordinator` 数的是 `readSample()` 报错的次数，连续 11 次才结束采样。

早期失败路径直接 `return`，会绕过尾部缓冲刷盘和统一清理。现在即使连续读取失败，也按下面的顺序收尾。

1. 停止 CPU/GPU 负载和遥测，销毁句柄。
2. 尝试把最后一批样本写进 JSONL。
3. 如果已经采到数据，用累加器生成一份带有中断标记的摘要。
4. 有这份摘要才给出 Save Partial Run 和 Discard 两个选项。一条都没采到，就直接报错。

## 6. 数据模型与完整性管理

### 6.1 TelemetrySample 与 RunRecord

Silemetry 有两个主要数据模型：

- `TelemetrySample`：一次采样的瞬时数据；
- `RunRecord`：一次测试的摘要、配置和环境元数据。

`TelemetrySample` 写入 JSONL，包含时间、阶段、温度、功耗、频率、利用率和电源状态；`RunRecord` 存进 SwiftData，包含峰值、平均值、样本数、覆盖率、设备快照、归档状态和 Compare 所需配置。

从一条样本到历史记录，关键分岔就在 [`record`](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TestCoordinator.swift#L239-L246) 这个函数里。

```swift
private func record(_ sample: TelemetrySample) {
    accumulator.add(sample)
    guard !archiveUnhealthy else { return }
    archiveBuffer.append(sample)
    if archiveBuffer.count >= SampleArchive.batchSize {
        flushArchive()
    }
}
```

就算归档已经出错，样本也会先经过 `accumulator.add`，然后才在 `guard` 那里返回。开头说的“摘要全、曲线短”，原因就在这两行的先后顺序。

### 6.2 缺失值的存储与统计语义

传感器没有提供 GPU 温度，`gpuTemp` 就是 `nil`。填个 0 进去，平均温度会被拉低，覆盖率反而可能变高。两次都没测着，Compare 还会把两个 0 °C 当成相同的读数。

所以从 Rust 的 mask 到 Swift 的 Optional，再到摘要、JSONL 和图表，我都留着这个空缺。界面上显示 `Not available` 或 `—`。

### 6.3 流式 RunAccumulator

[RunAccumulator](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/RunAccumulator.swift#L7-L59) 对每条样本做一次 O(1) 聚合。下面只留 CPU 温度这一项，省略其他指标和阶段统计。

```swift
struct RunAccumulator {
    private(set) var sampleCount = 0
    private(set) var cpuPeakTemp: Double?
    private(set) var cpuAvgSum: Double = 0
    private(set) var cpuAvgCount = 0

    mutating func add(_ s: TelemetrySample) {
        sampleCount += 1
        if let v = s.cpuTempHottest { cpuPeakTemp = max(cpuPeakTemp ?? 0, v) }
        if let v = s.cpuTemp { cpuAvgSum += v; cpuAvgCount += 1 }
    }
}
```

没读到平均温度，`sampleCount` 照加，算平均值的分母 `cpuAvgCount` 不加。要是从头到尾一条平均温度都没读到，`makeAnalysis` 就给 `cpuAvgTemp` 填 `nil`。

除了一组计数和统计量，累加器只留首尾两条样本，内存占用不随测试时长增长。正常完成、Stop and Save 与遥测失败后的部分摘要都用这一个累加器。

### 6.4 曲线能往回看多久

实时曲线的 `samples` 是个数组。超过 7200 条就删掉最早的一条，能看到多久取决于实际采样间隔。

- 1 秒采样：约 2 小时；
- 0.5 秒采样：约 1 小时；
- 2 秒采样：约 4 小时。

### 6.5 JSONL 原始数据与 SwiftData 摘要

JSONL 每行一条独立 JSON。`SampleArchive.batchSize` 是 500，攒到 500 条写一次，测试结束再写最后不足一批的部分。

SwiftData 只保存测试级别摘要，因此 History 可以快速加载，不需要每次启动都解析所有原始文件。

Results 和 Compare 需要画曲线时，才在后台加载对应 JSONL。大文件不会在 SwiftUI `body` 中同步解析，避免窗口重绘时反复读盘。

### 6.6 Complete、Partial 与 Unavailable

原始数据有三种状态：

- **Complete**：文件可读，行数与摘要里的样本数一致，未发现坏行；
- **Partial**：写入中断、存在坏行，或行数对不上；
- **Unavailable**：没有文件或读取失败。

[加载器](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/SampleArchive.swift#L14-L40)还返回这些诊断信息。

```swift
struct ArchiveLoadResult {
    let samples: [TelemetrySample]
    let totalLines: Int
    let malformedLines: Int
    let fileExists: Bool
    let readError: String?
    let isFileBacked: Bool
    // 省略 effectiveRawStatus 方法
}
```

比如一份标成 Complete 的记录，后来多复制了一行，行数对不上，打开时就降到 Partial。要是漏写一条，又把另一条完整地写了两遍，行数正好对上，每行也都能解码，这项检查就发现不了。

这项检查只用于原来标成 Complete 的文件归档。旧版内嵌数据仍沿用已存的状态。

### 6.7 文件和数据库的一致性

在 History 里删一条记录，得连它的 JSONL 一起删。先把文件删了，万一 SwiftData 提交失败，History 里就会剩一条点开却没有曲线的记录。

[删除时](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Views/SecondaryViews.swift#L620-L634)，我先把这次测试的目录移进应用自己的 `Trash`，再删除 SwiftData 对象，调用 `modelContext.save()`。成功了才清掉暂存的目录。提交失败就回滚，再尝试把目录移回原处。重命名失败也要恢复旧名称，并把错误显示出来。

### 6.8 History 与 Compare

History 管理记录的打开、重命名与删除，Results 展示单轮测量过程，Compare 则先判断测试条件与数据质量是否支持比较，再呈现差异。

Compare 页面分成三层：

1. 可比性结论；
2. 配置、设备和环境字段对照；
3. 时间曲线和摘要差异。

Compare 在后台读完文件，用刚核对过的归档状态判断可比性。文件读不到，还能对照两份摘要，曲线就没法画了。

### 6.9 测试可比性的判定条件

`CompareAnalyzer` 会逐项检查两次测试的条件。

- 是否是同一条记录；
- 设备型号和芯片是否一致；
- 工作负载类型是否一致；
- CPU 核心目标、线程数和 GPU 强度是否一致；
- Baseline、Loading、Cooldown 和采样间隔是否一致；
- AC/Battery、Low Power Mode 是否相同；
- 首尾样本的电源和低电量模式有没有变化；
- 有没有记录室温，差值是否超过 2 °C；
- macOS、App、TelemetryCore 和分析版本是否一致；
- 样本数量、覆盖率和归档完整性是否足够。

最终结论分为：

- `Highly Comparable` / 可直接比较；
- `Comparable with Warnings` / 可以看，但必须注意差异；
- `Invalid Comparison` / 不显示差值，例如拿同一条记录与自己比，或其中一轮的覆盖率为零。

## 7. 快速停止、重新启动和写盘失败

### 7.1 Metal 输出缓冲区越界

最初我只给 16 个 `float4` 分配了输出 buffer，却 dispatch 了 1024 个线程。回头看第 4 节的 shader，读输入用的是 `input[id % 16]`，写输出可没有这个取模。

```metal
output[id] = c;
```

所以从 `id == 16` 起就越界了。Swift 端提交命令时可以一切正常，轮到 GPU 执行，才冒出 Metal validation error。关掉验证，有时只能看到偶发的 command buffer error。

一个 `float4` 占 16 字节，原先分了 256 字节，实际需要 16 KiB。后来我让 buffer 长度和 grid 宽度都取自同一个 `elementCount`，命令结束后再查 `cmdBuf.status`。

```swift
private static let elementCount = 1024
// prepare() 中分配缓冲区
let bufSize = Self.elementCount * MemoryLayout<SIMD4<Float>>.stride
// gpuLoop() 中提交计算
let gridSize = MTLSize(width: Self.elementCount, height: 1, depth: 1)
```

### 7.2 GPU Stop / Start 竞争

点 Stop，立刻再点 Start。旧循环还在等最后一个 command buffer 完成，`isRunning` 已经变成了 false。新的 `start()` 把共享的 stop flag 清掉，旧循环回来一看，又可以继续提交了。

锁只能约束 Bool 的并发读写，不能证明旧循环已经退出。`DispatchWorkItem.cancel()` 也依赖循环主动检查取消状态。

[GPUWorkloadManager](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/GPUWorkloadManager.swift#L87-L161) 现在用锁保护启动状态，每次启动递增 `generation`。旧循环即便读到清零的 stop flag，也得核对自己是哪一代。`stop()` 通过 `DispatchGroup` 等待循环退出，最多等两秒，超时会记一条警告。

### 7.3 Stop 之后又变成 Complete

以前点 Stop，状态先变成 `.cancelled`，转眼又被 `.complete` 盖掉。Monitor Only 的 Discard 也可能留下残缺记录。

现在看 [Monitor Only 的两个按钮](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Views/TestView.swift#L247-L302)就能看出区别。点 Finish Recording 只设 `untilStoppedFlag`，正常跳出采样循环后走第 5 节的 `case nil`。点 Cancel，再确认 Discard，才走删除样本的分支。

### 7.4 等待遥测样本时，谁释放了句柄

测试还在跑，快速点 Stop，偶尔会崩。负责遥测的 `TelemetryService` 已经是 actor 了，问题出在 `readSampleOnce()` 的那个 `await`。

1. Swift 把 Rust 句柄交给后台队列，队列里正阻塞在 `tb_telemetry_wait_next`。
2. `readSampleOnce()` 挂起，actor 可以处理下一个调用。
3. `stopTelemetry()` 进来，销毁了同一个句柄。后台那次等待还没返回。

actor 在 `await` 处允许重入。要让这两次对裸指针的访问有个先后顺序，我把 create、start、wait、stop 和 destroy 都放进了同一条串行队列。

```swift
private let queue = DispatchQueue(label: "com.leecdiang.thermalbench.telemetry")
```

[`stopTelemetry()`](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TelemetryService.swift#L277-L291) 先把 actor 里的 `handle` 清空，挡住新的读取，再把 stop 和 destroy 排到队尾。已经提交的 wait 得先返回或超时，连错误详情也在队列里读完，之后才能释放句柄。

### 7.5 第一条 Rust 样本被跳过

启动时还稳定地少一条样本，多等一个采样周期。Swift 的 `lastSeq` 从 0 开始，Rust 的第一条也编成了 0，`wait_next` 要求 `sequence_id > after_sequence_id`，第一条就得满足 `0 > 0`。

后来 [Rust 从 1 编号](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/TelemetryCore/src/sampler.rs#L60-L63)，Swift 继续从 0 等。

### 7.6 `Sendable`、裸指针与 `@unchecked Sendable`

Xcode 15.4 的严格并发检查报过这个警告。

```text
capture of 'h' with non-Sendable type 'TBTelemetryHandle'
in a @Sendable closure
```

`TBTelemetryHandle` 本质是 `void *`，在 Swift 中是 `UnsafeMutableRawPointer`，默认不满足 `Sendable`。

第一次加了包装对象，警告没消失。闭包外面那句 `let h = box.raw` 已经把裸指针取出来了，闭包捕获的还是 `h`。

后来改成让闭包捕获 `TelemetryHandleBox`，进串行队列后再读 `.raw`。

```swift
final class TelemetryHandleBox: @unchecked Sendable {
    let raw: TBTelemetryHandle

    init(_ raw: TBTelemetryHandle) {
        self.raw = raw
    }
}
```

`@unchecked Sendable` 这几个字不会替我加锁。这里能这么写，靠的是 7.4 节那条串行队列。只要 wait 还没返回，destroy 就得等着。

### 7.7 SwiftData 保存失败后的幽灵记录

保存失败后，当前页面没有这条记录，后来一次不相关的 `modelContext.save()` 却又把它存进了 History。更糟的是，对应的 JSONL 可能已经删了。

第一次 `insert` 的对象还留在 ModelContext 里。现在 [persistRun](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Views/TestView.swift#L358-L407) 一旦保存失败，马上调用 `rollback()`，界面另用 `pendingRun` 把记录留着，等用户处理。

点 Retry 就重新 `insert`，再试一次。也可以先用 Export Raw Data 把 JSONL 另存一份。等到点 Discard，数据库早就回滚过了，这时只要删掉样本文件、清空 `pendingRun` 就行。

### 7.8 JSONL 写盘失败导致摘要与曲线不一致

假设磁盘满了，`SampleArchive.append` 抛出错误。[flushArchive](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBench/Services/TestCoordinator.swift#L271-L292) 会把没写成的那批留在缓冲里，记下错误，置位 `archiveUnhealthy`。界面上这时就能看到 `Raw sample archive incomplete`。

要是后面的样本也一直往缓冲里塞，磁盘没写成，内存倒越占越多。所以第 6 节的 `record` 继续更新统计量，遇到这个标志就不再追加样本。收尾时还会试着把原来那一批写完，写成功才清空缓冲。

即使最后这次写成了，中间没进缓冲的样本也补不回来。只要这轮出过写入错误，收尾时文件有数据就记 `partial`，没有就记 `unavailable`。这条记录的摘要可以是全程的，Results 和 Compare 画出来的曲线却可能短一截。

## 8. 构建、测试与发布验证

### 8.1 SwiftUI 页面与实时图表

实时曲线用 Swift Charts，画的是第 6 节那 7200 条以内的样本。Results 按 Summary、Thermal、Power、Frequency、Cores、Timeline 和 Quality 组织。

温度可以一直变，系统的 Thermal State 却可能从头到尾都是 Nominal。碰到这种情况，写一行“全程 Nominal”就够了，没必要再占一块地方画条水平线。

### 8.2 动态设备识别与历史快照

Home 页显示的设备摘要来自 `DeviceProfile.current`，例如：

```text
Apple M4 · 10 cores (4P + 6E) · 24 GB
```

旧记录的设备信息缺了就显示 Unknown。要是拿我现在这台 Mac 的配置去补，几年后换了机器再翻 History，连当初在哪台机器上跑的都说不清了。

### 8.3 小窗口和状态展示

开发中出现过状态胶囊换行、结果选择器覆盖 Done 按钮、指标卡在窄窗口挤压等问题。后来用了 `ViewThatFits`，按窗口宽度分别处理。

- `lineLimit(1)` 和 `fixedSize` 保证状态标签不折行；
- Done 放进 toolbar；
- segmented control 在空间不足时回退为 menu；
- 指标区使用 adaptive grid；
- 异步文件加载显示 `ProgressView`。

### 8.4 Swift、Rust、C、Metal 混合构建

`build_app.sh` 负责完整构建：

1. `cargo build --release` 编译 Rust TelemetryCore；
2. `cc` 编译 C workload 和 core utilization；
3. `xcrun metal` / `metallib` 编译 Metal shader；
4. `swiftc` 链接 Swift、Rust 静态库、C object 和系统框架；
5. 生成 `.app` bundle；
6. 拷贝 `Info.plist`、图标和 `default.metallib`；
7. 注入 Git SHA 和构建时间；
8. ad-hoc codesign 并验证签名。

关键构建产物缺失时，脚本直接失败，避免残缺应用仍被标记为 “Build Complete”。

### 8.5 本地与 CI 的工具链差异

本地环境和 GitHub Actions 的工具链不同。本地使用更新的 Xcode 和 macOS SDK，CI 使用 Xcode 15.4 / macOS 14。项目曾多次出现“本地完全正常，CI 编译失败”。

典型问题包括：

- 旧 SwiftUI 工具链对 `@MainActor` 隔离的要求不同；
- SwiftData 测试进程没有 active ModelContainer；
- 独立测试二进制缺少 bundle metadata；
- `UnsafeMutableRawPointer` 被 `@Sendable` closure 捕获；
- SwiftData `@Model` 被错误地跨 actor 返回。

最后一轮修复把测试套件整体放到 `@MainActor`，让 `RunRecord` 不再跨隔离边界；Telemetry handle 改为捕获 Sendable wrapper；CI 同款编译参数下 Swift warning 清零。

### 8.6 Swift 5 与 Swift 6 严格并发检查

项目为了兼容 Xcode 15.4 仍使用 Swift 5 language mode，但尽量按 Swift 6 的并发规则写代码。

这意味着：

- 不把 SwiftData model 跨 actor 传递；
- 不让裸指针直接进入 `@Sendable` closure；
- 对 `@unchecked Sendable` 写明安全不变式；
- 资源清理不依赖 actor “看起来是串行的”；
- 在 CI 中把 concurrency warning 当作未来 error 处理。

### 8.7 70 项测试与 GitHub Actions

测试套件里我最关心这几项。

- Hottest 字段是否用于 peak；
- Optional 是否保持 unavailable；
- Compare 的三档判定；
- 同一记录是否禁止比较；
- long-run accumulator 是否保留早期峰值；
- JSONL 坏行、缺行和多出重复行时的处理；
- Stop、Discard 和 partial failure 终结；
- DeviceProfile 和 RunRecord 编解码；
- 文件 staging 与恢复。

v0.2.1 用的是自写的轻量测试程序，[70/70 项通过](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/Docs/Releases/v0.2.1-release-notes.md)。CI #15 用 Xcode 15.4，在 macOS 14 运行，也通过了。当时还没迁移到 SwiftPM 的 `testTarget`。

### 8.8 DMG、ZIP、SHA256 与 Release

发布产物包括：

- `Silemetry-v0.2.1-arm64.dmg`；
- `Silemetry-v0.2.1-arm64.zip`；
- `Silemetry-v0.2.1-SHA256SUMS.txt`。

DMG 是标准拖拽安装布局，ZIP 方便直接解压，SHA256 用于校验文件完整性。

我从[最后打出来的 DMG](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/Docs/Releases/v0.2.1-validation.md) 安装，再试 Quick Check、GPU Only、CPU + GPU Combined 和 Monitor Only。GPU Only 和 Combined 都中途点了 Stop and Save，重启后再去 History 找这两条记录。

Compare 还给出过一次 `Comparable with Warnings`。一条是 Monitor Only，一条是自定义负载，模式不同，两轮的室温也都没填。

删除记录后清理样本目录，另有一条[针对文件路径和 UUID 目录的测试](https://github.com/leecdiang/Silemetry-mac/blob/v0.2.1/ThermalBenchTests/ThermalBenchTestSuite.swift#L598-L615)。

这些安装包检查做完，才创建 tag 和 Release。

## 9. 代码审查和实机验收

做 Silemetry 这一周，我用 AI Agent 写 SwiftUI 页面、接 Rust FFI、补测试，后来查 CI 报错和发版也用到了它。起初忙着加设备识别、GPU 负载、自定义测试、History 和 Compare，后面花在审查上的时间多了起来。

审查时，Agent 可以跟着一条记录一路查下去。

```text
采样 → 状态机 → 存储 → Results → History → Compare → 删除
```

开头丢掉的最高温和 History 里的幽灵记录，都是几轮审查里查出来的。可让它消掉一个 `Sendable` 警告，改完我还得看一眼，闭包里最后拿到的是 box，还是从 box 取出来的裸指针。

它也容易盯住正常路径，漏看几件事撞到一起的情况。比如我点 Stop 的时候，最后一批 JSONL 正好没写进去，History 里该留下什么？

测量口径得我自己定，传感器和安装包也得拿到真实的 Mac 上验收。

### v0.2.1 还有哪些局限

- 只提供 Apple Silicon 的 arm64 版本，做了 ad-hoc 签名，还没做 Developer ID 签名和公证。
- IOReport 在别的机型和系统上能读到哪些指标，我还得找更多机器试。GPU 核心数缺少可靠来源，先留空。
- Compare 主要做条件一致性和描述性差异，没有统计显著性分析。
- 超长曲线还可以做分层降采样，完整的测试报告也想做成能导出的。测试套件后续再迁到 XCTest / SwiftPM。

至于我一开始想知道的“第几分钟降频”，现在还得自己对着曲线看。我想把温升速率、稳态区间和降频点的检测也加进去。

### 项目地址和下载方式

<div style="display: flex; justify-content: center; gap: 16px; margin: 24px 0;">
  <a class="glass-pill" href="https://github.com/leecdiang/Silemetry-mac" target="_blank"><i class="fab fa-github"></i> 项目仓库</a>
  <a class="glass-pill" href="https://github.com/leecdiang/Silemetry-mac/releases/tag/v0.2.1" target="_blank" rel="noopener"><i class="fab fa-apple" aria-hidden="true"></i> 下载 v0.2.1</a>
</div>

- 对应文件：`Silemetry-v0.2.1-arm64.dmg`
- 平台要求：Apple Silicon Mac，macOS 14.0+
- 仓库内容：源码、测试、构建脚本、发布说明和验收记录
