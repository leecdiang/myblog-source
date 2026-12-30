---
title: 同样的矩阵乘法，交换两层循环会怎样？
date: 2026-11-03 17:22:56
lang: zh-CN
categories: Silicon & Circuits
tags: [GEMM, 计算机体系结构, 性能优化]
mathjax: true
etoc: true
toc:
  max_depth: 2
description: "同一个 C 文件里，Clang 把两个 j 循环向量化了，跳过了 k 循环。换成 NumPy 的一行 A @ B，乘加又交给了谁？"
---

{% note primary %}
矩阵每行有 1024 个双精度数。把内层循环从 k 换成 j，读 B 的步长就从 8192 字节变成了 8 字节。再看 C，原来每个元素算完才写一次，现在得反复更新一整行。
{% endnote %}

<!-- more -->

## 一、同样的乘加，换个顺序

先看两段 C 代码。A、B、C 都是按行连续存放的 N 阶方阵，元素用 IEEE 754 双精度浮点数（FP64），每个占 8 字节。两段程序算的是同一个矩阵乘法。

{% raw %}<div>$$
C=AB,\qquad C_{ij}=\sum_{k=0}^{N-1} A_{ik}B_{kj}
$$</div>{% endraw %}

### 1. i-j-k 算完一个数才写回

```c
void matmul_ijk(
    int N,
    const double *restrict A,
    const double *restrict B,
    double *restrict C
) {
    for (int i = 0; i < N; ++i) {
        for (int j = 0; j < N; ++j) {
            double sum = 0.0;

            for (int k = 0; k < N; ++k) {
                sum += A[i*N + k] * B[k*N + j];
            }

            C[i*N + j] = sum;
        }
    }
}
```

数组按行存放，元素 `A[i][j]` 在一维数组中的偏移量按元素个数算，就是

{% raw %}<div>$$
\mathrm{offset}(i,j)=iN+j
$$</div>{% endraw %}

内层 `k` 每加一，`A[i*N+k]` 往前走 8 字节，`B[k*N+j]` 却得跳过一行的距离，也就是 {% raw %}<span>$8N$</span>{% endraw %} 字节。

假设 B 的首地址按 64 字节对齐，一条 64 字节的缓存行能装 8 个 FP64 数。N = 1024 时，刚读过 `B[0][0]`，下一次就要读相隔 8192 字节的 `B[1][0]`。要用同一条缓存行里的 `B[0][1]`，还得等第一个点积做完。等到那时，这一行数据还在缓存里吗？

### 2. i-k-j 一次更新一行

```c
#include <string.h>

void matmul_ikj(
    int N,
    const double *restrict A,
    const double *restrict B,
    double *restrict C
) {
    memset(C, 0, (size_t)N*N*sizeof(double));

    for (int i = 0; i < N; ++i) {
        for (int k = 0; k < N; ++k) {
            const double aik = A[i*N + k];

            for (int j = 0; j < N; ++j) {
                C[i*N + j] += aik * B[k*N + j];
            }
        }
    }
}
```

现在最内层是 `j`。B 和 C 都按行连续访问，每次前进 8 字节。`A[i,k]` 则被提取为一个标量，在内层循环中反复使用。

```text
B[k,0] → B[k,1] → B[k,2] → B[k,3] → ...
```

连续访问有利于硬件预取，也更容易满足编译器生成 SIMD 指令所需的规则访问条件。

`i-j-k` 的内层只更新一个 `sum`，`i-k-j` 则要先清零 C，每换一个 k 就把 C 的当前行更新一遍。N = 1024 时，这一行有 8 KiB。前后两次更新之间，B 的数据也在往缓存里进，C 要是被挤出去，就得重新读。换成按列存放的 Fortran 数组，连续的方向也跟着换了。

### 3. 编译器改了哪一层

[下载随文的 C 和 Python 脚本](/2026/11/03/gemm-languages-to-architecture/gemm-benchmarks.zip)。解压后，在放着 `scripts` 目录的那一级，用 Clang 打开[循环向量化报告](https://llvm.org/docs/Vectorizers.html)。

```sh
cc -O3 -march=native -std=c11 -D_POSIX_C_SOURCE=200809L \
  -Rpass=loop-vectorize -Rpass-missed=loop-vectorize \
  '-DBENCH_CFLAGS="-O3 -march=native -std=c11 -D_POSIX_C_SOURCE=200809L -Rpass=loop-vectorize -Rpass-missed=loop-vectorize"' \
  scripts/benchmark_c.c -lm -o bench_c
./bench_c 128 9
```

**2026 年 12 月 27 日复核。** 在 Apple M4（arm64，macOS 27.3）上用 Apple Clang 21.0.0 编译附件里的 `benchmark_c.c`，报告里有三处值得对照着看。

| 源码位置 | 最内层循环 | Clang 的决定 |
| --- | --- | --- |
| 第 28 行，`matmul_ijk` | k | 成本模型判断向量化没有收益 |
| 第 39 行，`matmul_ikj` | j | 向量宽度 2，交错数 4 |
| 第 53 行，`matmul_blocked` | j | 向量宽度 2，交错数 4 |

第 39 行相邻两次迭代更新的是 C 的两列，可以并排算。这次 Clang 把两个双精度数编成一组，再交错处理四组。

第 28 行每次都要用上一次的 `sum`。这种把一串数加到一起的操作叫归约。LLVM 在 AArch64 上也能生成[保持浮点加法顺序的向量归约](https://llvm.org/docs/Vectorizers.html#reductions)。这次报告给的理由是成本模型估计不划算。

同一次复核还跑了 N = 37、128、512，每种实现预热后各计 9 次。脚本用 `i-j-k` 作参照，另两版最后一次输出的最大绝对误差都为 0。分块版每块边长是 32，N = 37 时还能检查最后 5 行和 5 列有没有算漏。当时机器上有其他重负载，耗时波动很大，这里只列编译和数值检查结果。

这两段 C 对每个输出元素仍按相同的 k 顺序累加。浮点加法不满足严格的结合律，改成并行归约，或让编译器把乘法和加法融合为 FMA，中间舍入就可能不同。要判断是否算对，得先约定是逐位一致，还是允许多大的误差 [9]。

## 二、Python 循环和一行 `A @ B`

### 1. 先算一下工作量

两段程序执行的都是传统矩阵乘法，复杂度同样为 {% raw %}<span>$O(N^3)$</span>{% endraw %}。算一个输出元素要做 N 次乘法，按每次乘加记 2 FLOP 的惯例，整次矩阵乘法的运算量记作

{% raw %}<div>$$
F\approx2N^3\ \mathrm{FLOP}
$$</div>{% endraw %}

当 {% raw %}<span>$N=1024$</span>{% endraw %} 时：

{% raw %}<div>$$
F=2\times1024^3\approx2.147\times10^9\ \mathrm{FLOP}
$$</div>{% endraw %}

### 2. Python 的两种实现

先写一个最直接的版本：

```python
import numpy as np

def matmul_python(A, B):
    n = A.shape[0]
    C = np.zeros((n, n), dtype=np.float64)

    for i in range(n):
        for j in range(n):
            s = 0.0
            for k in range(n):
                s += A[i, k] * B[k, j]
            C[i, j] = s

    return C
```

同样两个 NumPy 数组，也可以这么写。

```python
def matmul_numpy(A, B):
    return A @ B
```

第一段每做一次乘加，CPython 都要处理循环、索引和 NumPy 标量对象。第二段只从 Python 发起一次调用。条件合适时，NumPy 会把主要计算交给它链接的 BLAS 库 [8]，比如 OpenBLAS、Intel oneMKL 或 macOS 上的 Accelerate。

### 3. 两种写法怎么比

下面这个小例子共用同一对 FP64 数组。预热后，Python 循环计 3 次，NumPy 的 `@` 计 50 次。两边先用 `assert_allclose` 检查结果，绝对和相对容差都设为 1e-10。

```python
import time
import statistics
import numpy as np

N = 128
rng = np.random.default_rng(42)
A = rng.standard_normal((N, N)).astype(np.float64)
B = rng.standard_normal((N, N)).astype(np.float64)

def python_loop():
    C = np.zeros_like(A)
    for i in range(N):
        for j in range(N):
            acc = 0.0
            for k in range(N):
                acc += A[i, k] * B[k, j]
            C[i, j] = acc
    return C

def numpy_blas():
    return A @ B

def benchmark(fn, repeat):
    fn()  # warm-up
    samples = []
    for _ in range(repeat):
        t0 = time.perf_counter()
        fn()
        samples.append(time.perf_counter() - t0)
    return np.asarray(samples) * 1e3

np.testing.assert_allclose(
    python_loop(), numpy_blas(), rtol=1e-10, atol=1e-10
)

for name, fn, repeat in [
    ("Python loop", python_loop, 3),
    ("NumPy @", numpy_blas, 50),
]:
    samples_ms = benchmark(fn, repeat)
    median_ms = statistics.median(samples_ms)
    q25, q75 = np.percentile(samples_ms, [25, 75], method="linear")
    gflops = (2 * N**3) / median_ms / 1e6
    print(f"{name}: repeats={repeat}, median_ms={median_ms:.3f}, "
          f"iqr_ms={q75-q25:.3f}, min_ms={min(samples_ms):.3f}, "
          f"max_ms={max(samples_ms):.3f}, median_gflops={gflops:.3f}")
```

下载包里的 `scripts/benchmark_python.py` 默认两边各计 5 次，具体参数见[随包说明](/2026/11/03/gemm-languages-to-architecture/reproduce/README.md)。下面改成各计 9 次，并给几种常见的 BLAS 后端设置线程数上限。

```bash
OPENBLAS_NUM_THREADS=1 \
MKL_NUM_THREADS=1 \
OMP_NUM_THREADS=1 \
VECLIB_MAXIMUM_THREADS=1 \
python3 scripts/benchmark_python.py --n 128 --repeats 9
```

12 月 27 日复核用的是上面的 9 次配置，CPython 3.12.16、NumPy 2.3.5，`np.show_config()` 显示 BLAS 后端是 Accelerate。两种写法通过误差检查，另算一遍比较结果，最大绝对差约为 1.42 × 10⁻¹⁴。

## 三、最后是谁在做乘加

Python 循环、NumPy 和 C 最后会走到哪段机器码？用 BLAS 做通用矩阵乘法（GEMM）时，真正执行乘加的是库里的微内核。

{% visual_svg gemm/execution %}
图 1. 看第二行和第四行。Python 和 C 从不同入口出发，最后可能调到同一个 BLAS 微内核。
{% endvisual_svg %}
| 实现方式 | 典型执行路径 | 主要影响因素 |
| --- | --- | --- |
| CPython 逐元素循环 | 解释器驱动循环和标量运算 | 动态类型、索引、对象及调度开销 |
| Python + NumPy | Python 调用本地数值库 | BLAS 后端、数据布局、线程配置 |
| C / C++ | 预编译为机器码 | 编译选项、循环结构、自动向量化 |
| Rust | 通常经 LLVM 编译为机器码 | 内存访问、别名信息、优化与代码生成 |
| Julia | 运行时 JIT 编译与类型特化 | 类型稳定性、编译热身、循环优化 |
| Java | JVM 执行与热点 JIT 编译 | 预热、数组布局、边界检查、向量化 |

假如 NumPy 的 `A @ B` 比开头那段 C 快，我会先把 C 的三重循环也换成一次 BLAS 调用。两边要是链接同一版 OpenBLAS，布局、线程数和调用参数也一样，就有可能跑到同一段机器码。矩阵足够大时，入口处的调用开销只占总耗时的很小一部分。

要是接着优化手写的 C 循环，我想先解决 `i-k-j` 留下的那个问题。能不能趁 C 还在缓存里，多用几次？

## 四、Blocking：围绕存储层次组织数据复用

在 `i-k-j` 里，刚把 `C[i][0]` 更新一遍，还得扫完这一整行，才能再用到它。要是每次只算 32 列呢？这就是缓存分块（Cache Blocking 或 Tiling）的思路。

### 1. 缓存分块

我们把矩阵分成多个 {% raw %}<span>$T\times T$</span>{% endraw %} 的块，对每一组块计算：

{% raw %}<div>$$
C_{\mathrm{tile}}\mathrel{+}=A_{\mathrm{tile}} B_{\mathrm{tile}}
$$</div>{% endraw %}

A、B 子块进入缓存后用于更新一批输出，以提高同一次数据搬运所支撑的乘加数量。

{% visual_svg gemm/blocking %}
图 2. 取出 A、B 的两个子块，更新 C 的一个子块。再往下看，真正留在寄存器里的只是 C 的一小片。分层实现见文献 [1] 和 BLIS。
{% endvisual_svg %}
下面的例子假定 N 是 T 的整数倍，C 已预先清零。附件里的实现还要求 `i`、`k`、`j` 都小于 N，最后一块不满也能算。

```c
for (int ii = 0; ii < N; ii += T)
    for (int kk = 0; kk < N; kk += T)
        for (int jj = 0; jj < N; jj += T)

            for (int i = ii; i < ii + T; ++i)
                for (int k = kk; k < kk + T; ++k) {
                    double aik = A[i*N + k];

                    for (int j = jj; j < jj + T; ++j)
                        C[i*N+j] += aik * B[k*N+j];
                }
```

对于三个 {% raw %}<span>$T\times T$</span>{% endraw %} 的 FP64 子块，全部数据的名义容量为：

{% raw %}<div>$$
S=3\times T^2\times8=24T^2\ \mathrm{Byte}
$$</div>{% endraw %}

把 {% raw %}<span>$T=32$</span>{% endraw %} 改成 {% raw %}<span>$T=64$</span>{% endraw %}，三个子块就从 24 KiB 涨到了 96 KiB。假如 L1 数据缓存一共 64 KiB，后一组连放都放不下。

名义容量只是工作集估计。相联度、其他数据占用、冲突替换与访问次序，都会影响子块能否同时驻留 L1 或 L2。挑分块大小时，我还会看矩阵形状和微内核能用的寄存器数。

### 2. 寄存器级 Micro-kernel

高性能 BLAS 的外层循环安排哪些块留在缓存里。再往里，Packing 把 A、B 的一部分重新排成连续的数据，方便微内核（Micro-kernel）读取。下面这段伪代码里，留在寄存器里反复更新的只有 C 的一小块。

```text
Load A panel
Load B panel
Load C micro-tile into registers

for k in K dimension:
    a = A_panel[:, k]
    b = B_panel[k, :]
    C_tile += outer_product(a, b)

Store C micro-tile
```

理想情况下，C 子块在多轮 FMA 中驻留寄存器，减少 Load/Store。A、B 通过加载或广播进入向量寄存器，再用于多个输出。寄存器容量与指令调度共同限制这一复用范围。

2008 年，Goto 与 van de Geijn 在经典论文 *Anatomy of High-Performance Matrix Multiplication* 中系统解释了如何围绕多级内存层次组织 GEMM。此后的 BLIS、OpenBLAS 等实现继承并发展了这套思想。

## 五、用 Roofline 估计算力与带宽的约束

从主存读进来一个字节，能摊到多少次浮点运算？Williams、Waterman 和 Patterson 提出的 Roofline 模型 [2] 把这个数和处理器峰值、内存带宽放进了同一条式子。

{% raw %}<div>$$
P_{\mathrm{attainable}}\leq\min\left(P_{\mathrm{peak}}, B_{\mathrm{memory}}\times I\right)
$$</div>{% endraw %}

| 符号 | 物理含义 | 单位 |
| --- | --- | --- |
| {% raw %}<span>$P_{\mathrm{attainable}}$</span>{% endraw %} | 可达到的浮点计算吞吐 | FLOP/s |
| {% raw %}<span>$P_{\mathrm{peak}}$</span>{% endraw %} | 处理器峰值浮点吞吐 | FLOP/s |
| {% raw %}<span>$B_{\mathrm{memory}}$</span>{% endraw %} | 可持续内存带宽 | Byte/s |
| {% raw %}<span>$I$</span>{% endraw %} | Operational Intensity | FLOP/Byte |

此处 Operational Intensity 以实际 DRAM 流量为分母。源码中的数组访问次数不能直接代替该流量，因为缓存已经吸收了部分访问。

{% visual_svg gemm/roofline %}
图 3. 假设 FP64 峰值 1 TFLOP/s，持续主存带宽 25 GB/s，折点就在 40 FLOP/Byte。图中各个 N 的横坐标按理想冷启动估算，推导见下文。模型见文献 [2]。
{% endvisual_svg %}
### 1. GEMM 的运算强度与数据复用

继续使用 {% raw %}<span>$N\times N$</span>{% endraw %} 的 FP64 矩阵。

如果假设输入最初不在缓存中、每个 A 和 B 元素都只从主存读取一次、每个 C 元素最终只写回一次，并忽略写分配等额外流量，那么：

{% raw %}<div>$$
D_{\mathrm{ideal}}=8N^2+8N^2+8N^2=24N^2\ \mathrm{Byte}
$$</div>{% endraw %}

代入传统矩阵乘法的运算量：

{% raw %}<div>$$
I_{\mathrm{ideal}}=\frac{2N^3}{24N^2}=\frac{N}{12}\quad\mathrm{FLOP/Byte}
$$</div>{% endraw %}

以 {% raw %}<span>$N=1024$</span>{% endraw %} 为例，按上面的理想冷启动条件算，流量为 24 MiB，运算强度约 85.33 FLOP/Byte。表里其他几行也按这个公式算。

| 矩阵维度 N | 约定运算量 | 理想最低数据流量 | 理想强度 (FLOP/Byte) |
| ---: | ---: | ---: | ---: |
| 128 | 4.19 MFLOP | 0.375 MiB | 10.67 |
| 256 | 33.55 MFLOP | 1.5 MiB | 21.33 |
| 512 | 268.44 MFLOP | 6 MiB | 42.67 |
| 1024 | 2.147 GFLOP | 24 MiB | 85.33 |
| 2048 | 17.18 GFLOP | 96 MiB | 170.67 |

{% visual_svg gemm/intensity %}
图 4. 按冷启动的理想流量计算。N 每翻一倍，乘加次数变成八倍，读写字节数只变成四倍，理想运算强度就翻一倍。
{% endvisual_svg %}
实际跑时，放不下的块可能反复从主存读，DRAM 流量会超过表里的数。反过来，跑第二遍时输入还留在缓存里，量到的流量又可能比这里的冷启动下限还小。

### 2. 代码优化与 Roofline 约束变化

回到图 3。假如 N = 1024 时实际的主存流量是 72 MiB，运算强度就从理想的 85.33 降到了约 28.44 FLOP/Byte，跑到了折点左边。用 25 GB/s 乘一下，上界约为 711 GFLOP/s。即使把 SIMD 峰值翻一倍，这个数也不会变。

Blocking 与 Packing 若减少主存流量，可以提高 Operational Intensity，并使计算更接近执行资源给出的上界。

进入 Compute-bound 区域以后，SIMD 利用率、FMA 吞吐、指令级并行和执行端口调度才更可能成为主要优化对象。

Roofline 仍是上界模型。寄存器溢出、依赖链、前端供给不足或负载不均衡，均可能使实际性能低于 Compute-bound 区域的理论上限。

## 六、软件优化对应的微架构约束

循环、布局与微内核的优化，最终受向量宽度、寄存器容量、执行流水线和存储层次限制。

### 1. SIMD 的数据与依赖条件

考虑一个具有 256-bit 向量寄存器的处理器。

一个 FP64 元素占 64 bit，因此一个向量寄存器能够容纳 4 个 FP64 元素。

如果硬件支持相应的向量 FMA 指令，就可能在一条向量指令中完成：

{% raw %}<div>$$
C_{0:3}\leftarrow A_{0:3}\times B_{0:3}+C_{0:3}
$$</div>{% endraw %}

按照每次乘法与加法分别记为一个 FLOP 的约定，这相当于 8 FLOP。

回头看前面的 `restrict`。在这里，程序员向编译器承诺，写 C 的时候不会经由 A 或 B 再去访问同一块数据。少了这个保证，编译器可能还要生成运行时检查，判断这几段地址有没有重叠。即使证明了能向量化，它还会估算整理数据和处理循环边界的代价。

### 2. 独立累加器与 FMA 流水线

假设一段计算不断更新同一个累加器：

```c
sum = fma(a0, b0, sum);
sum = fma(a1, b1, sum);
sum = fma(a2, b2, sum);
```

第二条 FMA 的第三个操作数是第一条的结果。旁边就算空着一个 FMA 单元，也得等 `sum` 算出来。所以 GEMM 微内核常常同时算 C 的几列，给每列单独留一个累加器。等第一列结果的工夫，就能算第二列。

{% visual_svg gemm/accumulators %}
图 5. 左边每次更新都要等同一个寄存器。右边三个累加器可以交错更新，实际能重叠多少还要看 FMA 延迟、发射吞吐和寄存器数。
{% endvisual_svg %}
AMD 在一篇 AOCL-BLAS 优化文章中讨论了 FMA 依赖链、指令前端、μOp Cache 和微内核结构的影响 [6]。

### 3. 缓存容量、命中率与访问代价

要让前面那三个 64×64 的子块都留在缓存里，最直接的想法是把缓存做大。命中率可能上去了，访问延迟、功耗和面积也可能一起涨。加宽向量执行单元也有类似的问题，寄存器文件、数据通路和供数带宽都得跟上。

多核共享缓存还涉及带宽争用、缓存一致性、NUMA 和线程调度。

### 4. CPU、GPU 与矩阵加速器的执行结构

GEMM 的数据流需求包括输入复用、跨多次累加保留输出，以及减少外部内存流量。不同处理器通过不同的资源组织满足这些需求。

GPU 将其映射到线程块、Shared Memory、寄存器分块和专用矩阵指令。

就拿 NVIDIA A100 来说，查 FP64 峰值能查出两个数。常规 FP64 路径是 9.7 TFLOP/s，FP64 Tensor Core 路径是 19.5 TFLOP/s [7]。往 Roofline 里填哪个，先看内核用了哪种指令。

对于适合规则数据流的矩阵运算，专用硬件还可以进一步采用 Systolic Array 等架构，让操作数沿着计算单元阵列传播，在局部完成多次乘加。

CPU 上的 Blocking 是在软件中安排数据复用。专用加速器则可以把这种复用关系直接组织成片上 SRAM、寄存器和计算单元之间的硬件数据流。

## 七、从 DGEMM 数据流到 FPGA 结构设计

把前面双精度矩阵乘法（DGEMM）遇到的问题列一下，换到硬件上，各自要找谁解决？

| 软件中发现的问题 | 体系结构中的对应设计 |
| --- | --- |
| 逐元素操作的调度开销很高 | 向量指令、专用矩阵指令、低开销执行模型 |
| 相同数据反复从主存加载 | 多级 Cache、Scratchpad SRAM、数据复用 |
| 访存不连续 | Cache Line、预取器、连续访问与合并访存 |
| FMA 之间存在串行依赖 | 多累加器、流水线、指令级并行 |
| 多线程争用共享资源 | 缓存分层、内存通道、NUMA、调度机制 |
| 大规模数据搬运限制效率 | 更高带宽、局部存储、计算与搬运重叠 |

假如在 FPGA 上做一个矩阵乘法加速器，我会先算一拍要读几个数，再去数乘法器。

拿开头的 `i-k-j` 来说，把最内层一次展开 4 列。要是每拍启动一组运算，4 个乘法器可以共用一个 `aik`，B 却要同时给出 4 个不同的数。按 FP64 算，光是 B 就要 32 B/拍。C 的部分和还得找地方存。

把 B 分块放进片上 BRAM，可以少跑几趟片外 DDR。接下来我会看端口宽度和分 Bank 的方式。四个数如果落在同一块窄存储器里，读端口又不够，就算整块矩阵都放得下，也未必做得到每拍启动一组（Initiation Interval = 1）。加宽、分 Bank、复制数据各有面积、功耗和布线成本。

## 八、性能实验的控制条件与测量误差

下载包里的 Python 脚本比较两种写法，默认 N = 128，用固定种子的正态随机数。C 脚本比较三种单线程循环，都没调 BLAS，默认 N = 256，按下标取模造数。就算把 N 调成一样，两份脚本的输入也不同。

C 的输入、输出数组在计时前就分配好了。`i-k-j` 和分块版清零 C 的时间算在内。Python 的两种写法都在计时段里创建输出数组。另做对照时，还要对齐布局、精度和线程数，记下 JIT 首次编译、Packing、CPU/GPU 传输算在哪一段。

两份脚本默认各重复 5 次，预热不计时。JSONL 里有每次的原始样本、`repeats`、`median_ms`、`iqr_ms`、`min_ms`、`max_ms`、`best_ms`、`max_abs_diff` 和按中位耗时计算的 `median_gflops`。IQR 为第 75 与第 25 百分位数之差，按排序后位置 `(n-1)×q` 线性插值。`best_ms` 就是最小耗时。

按[附件 README](/2026/11/03/gemm-languages-to-architecture/reproduce/README.md) 的命令编译和运行，编译器版本、编译选项、BLAS 后端等环境信息可以从标准错误流另存。CPU 上还可以用 `perf` 等工具查周期数、指令数和缓存事件。

计算吞吐通常使用：

{% raw %}<div>$$
\mathrm{GFLOP/s}=\frac{2N^3}{T_{\mathrm{seconds}}\times10^9}
$$</div>{% endraw %}

GFLOP/s 便于与执行资源吞吐对照，总运行时间则反映任务完成成本，两项指标应同时保留。

小矩阵可能由固定调用成本主导，大矩阵则更多受到缓存、带宽和计算吞吐约束。单一 N 下的性能次序，不能直接推广到其他规模。

回到开头的两段 C 代码。假如 N = 1024 时 `i-k-j` 更快，我会在原来的编译命令里加上 `-fno-vectorize`，关掉 Clang 的循环向量化，再对着两份汇编看内层循环，拿同一组矩阵重测。这时读 B 的步长还是 8192 字节对 8 字节，两版的耗时还差多少？

---

## 参考文献与延伸阅读

[1] Goto, K., & van de Geijn, R. A. (2008). [*Anatomy of High-Performance Matrix Multiplication*](https://doi.org/10.1145/1356052.1356053). *ACM Transactions on Mathematical Software*, 34(3).

[2] Williams, S., Waterman, A., & Patterson, D. (2008/2009). [*Roofline: An Insightful Visual Performance Model for Floating-Point Programs and Multicore Architectures*](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/Archive/EECS-2008-134.pdf).

[3] Alaejos, G., et al. (2024). [*Automatic Generation of ARM NEON Micro-kernels for Matrix Multiplication*](https://link.springer.com/article/10.1007/s11227-024-05955-8). *The Journal of Supercomputing*. （相关分块示意可参考论文原图。）

[4] Intel. [*oneMKL: Performance Enhancements*](https://www.intel.com/content/www/us/en/docs/onemkl/developer-reference-fortran/2023-1/performance-enhancements.html). 关于 Blocking、预取、循环展开与 SIMD 的官方技术说明。

[5] OpenBLAS. [*Developer Manual*](https://www.openmathlib.org/OpenBLAS/docs/developers/). GEMM 内核、架构适配与缓存参数说明。

[6] AMD. (2025). [*AOCL-BLAS: Boosting GEMM Performance for Small Matrices*](https://www.amd.com/en/developer/resources/technical-articles/2025/aocl-blas-boosting-gemm-performance-for-small-matrices-.html).

[7] NVIDIA. [*NVIDIA Ampere Architecture In-Depth*](https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/). A100 FP64 与 Tensor Core 架构说明。

[8] NumPy. [*numpy.matmul Documentation*](https://numpy.org/doc/stable/reference/generated/numpy.matmul.html). BLAS 调用与矩阵运算语义说明。

[9] Intel. [*oneMKL Numerical Reproducibility*](https://www.intel.com/content/www/us/en/docs/onemkl/developer-reference-dpcpp/2026-2/numerical-reproducibility.html). 浮点计算顺序与可重复性。

五幅图均为原创示意图。Roofline 的峰值和带宽是假设值，运算强度曲线由公式计算。
