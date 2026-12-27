---
lang: zh-CN
title: EdgeControl：我把 Windows 笔记本的触控板边缘手势，搬到了 macOS 上
date: 2026-08-30 12:54:00
categories: Everyday Anatomy
etoc: true
toc:
  number: true
tags:
  - macOS
  - Swift
  - 触控板
  - 开源
  - 私有 API
description: "我在 MacBook Air 上做了个菜单栏小工具。两条边可以各管一件事，从机身滑进去，沿着边调音量或亮度。"
keywords: EdgeControl, macOS, 触控板, Swift, 私有 API, MultitouchSupport, 开源
---
<style>
.v-arch{--a-front:var(--paper);--a-border:var(--line);--a-title:var(--ink);--a-sub:var(--muted);--a-accent:var(--chart-blue);--a-chip:var(--surface)}
.v-arch .a-front{fill:var(--a-front);stroke:var(--a-border);stroke-width:1}
.v-arch .a-title{fill:var(--a-title)}
.v-arch .a-sub{fill:var(--a-sub)}
.v-arch .a-chip{fill:var(--a-chip)}
.v-arch .a-chip-text{fill:var(--a-title)}
.v-arch .a-accent{fill:var(--a-accent)}
.v-arch .a-spine{stroke:var(--a-border);stroke-width:1;stroke-dasharray:4 5}
.v-arch .a-dot{fill:var(--a-accent)}
.v-figure{padding:.6rem .7rem .45rem}
</style>

{% note primary %}
从第一版原型到 v1.7.3，一共两周。最费事的是弄清楚手指从哪儿进来，什么时候该把滑动当成调音量，什么时候该让人好好移光标。
<a href="https://github.com/leecdiang/EdgeControl" target="_blank" rel="noopener" class="glass-pill"><i class="fab fa-github" aria-hidden="true"></i> leecdiang/EdgeControl</a>
{% endnote %}

<!-- more -->

## 小胡的触控板

第一次用小胡的小米 Book Pro 14，手指从机身滑进触控板，沿着边往上推，音量每走一格，指尖就振一下。光看屏幕上的音量条往上走，我大概不会想把这功能搬到 Mac 上。我看中的是指尖这一格一格的手感。

我的 MacBook Air 没这功能。搜了一圈，有的收费，有的闭源，还有的功能跟我想要的对不上。索性自己写一个，免费、开源、轻量，离线也能用。项目 README 的第一行就这么写的。

> Two edges. Two controls. Nothing else.

左右两边可以分别指派音量、亮度，或者关掉。EdgeControl 常驻菜单栏（`LSUIElement`），没有 Dock 图标，不用账号，不发遥测，也没搭后端。默认会去 GitHub Releases 检查签过名的更新清单，也可以手动查。

## 下一个触点差了 16 字节

第一晚大半时间都花在读触点和调边缘手势上了。MultitouchSupport 是私有框架，没有公开的触点结构体布局。起初按 80 字节去找下一个 contact，读出来的坐标对不上。把回调给的缓冲区逐字节打出来，跟手指的位置对照，才看清这台 Air 的步长是 96 字节。

按[C bridge 里记录的布局](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/EdgeControl/PrivateFrameworks/ECPrivateAPIBridge.c#L31-L52)，前 80 字节跟原来的结构体一致，后面还有 16 字节全是 0。按原来的写法，第二条早读 16 字节，第三条就早了 32 字节。

这份缓冲区是 8 月 16 日在 macOS 26.5、arm64 上读出来的。换系统或者换架构，步长得重新核。C bridge 负责动态加载和解析，把触点交给 Swift。用 `dlopen`、`dlsym` 找不到框架或符号，或者初始化失败，就停用对应功能。

看日志也踩了个坑。stdout 重定向以后，半天不见输出，看起来像是触点回调根本没来。把 stdout 设成无缓冲，或者在关键位置加个 `fflush`，才能看见积在缓冲区里的日志。

接上音量后还得改一次方向。这台 Mac 的触点坐标原点在下边，手指往上走，y 也跟着增大。按直觉翻了一次，音量反倒走反了。

## 先看手指从哪儿来

从触控板中间一路滑到右边，和从机身滑进右边，最后报上来的 x 可以一样。前一种一律放行给原来的光标移动或拖拽，这根手指抬起来以前，贴着边怎么划都不调音量。漏认一次，大不了再划一下。我更不想移着光标，音量突然上去了。

### 滑进来到底能走多远

原型要求手指往里走够触控板宽度的 0.8%。可看[这台 Air 上录到的轨迹](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/Docs/GestureTuning.md)，手指贴着边滑时，x 会钉在 0 或 1，测到最大的向内位移也只有 0.11%。真从机身滑进来的手指，反而全等到了超时。

后来把最小向内位移降到 0。既然 x 看不出手指是不是真从机身滑进来的，我就先看第一帧落在哪儿。单指落在很窄的入口条里，打字后的等待时间也过了，才算候选。之后得留在靠边 3% 的范围内。要是往外退，越过起点超过触控板宽度的 0.4%，也会被排除。

最早的 `entryTimeout` 是 250 ms，有几次手指滑进来，过了 256 到 331 ms 才开始往上推。原型先放宽到 350 ms，后来试过 600 和 800 ms。到 800 ms，连停了约 620 ms 再推的那次也能认出来。可我想要的是滑进来就往上或往下推，最后选了 450 ms，停太久的那次就让它认不出来。

从第一帧起算，450 ms 内纵向净位移至少要有触控板高度的 1.5%。手掌在边缘抖几下也可能凑够位移，所以[状态机](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/EdgeControl/Gesture/GestureEngine.swift#L207-L249)还要看这段路是怎么走的。

```swift
let pathTotal = candidate.totalUp + candidate.totalDown
let directionality = pathTotal > 0 ? max(candidate.totalUp, candidate.totalDown) / pathTotal : 0
```

这里 `totalUp` 和 `totalDown` 分别累加向上和向下的路程。方向一致性在手掌抖动时大约是 0.5 到 0.6，有意滑动通常在 0.9 以上，我把门槛设成 0.80。原型的 A–K 轨迹矩阵里，边缘起手、上下移动是正例，内部起手、多指、手掌是负例。

### 打字后的 350 ms 是另一回事

误触保护有 Light、Standard、Strong 三档。它们只改两项，刚按过键要等多久，以及手指第一次落下时要离边缘多近。这里的 350 ms 从上次按键算，跟原型里从触点出现开始算的那个 350 ms 没关系。

| 档位 | 打字后的抑制窗口 | 左侧入口条 | 右侧入口条 |
| :--- | ---: | ---: | ---: |
| Strong | 600 ms | 0.6% | 1.2% |
| Standard | 350 ms | 0.8% | 1.5% |
| Light | 200 ms | 1.0% | 1.9% |

右边入口放宽些，是因为这台机器从右边滑进来，最初的 x 分布在 0.985 到 1.0。左右入口宽度虽不同，后面的候选范围、450 ms 期限和方向判据完全一样。

判断刚才有没有打字，我只用 Quartz 查距上次 key-down 过了多久，不装 event tap，也不读按键值或输入内容。已经激活的手势不会被打字打断，多指则一出现就取消。

候选接触一旦被拒绝，得等所有手指抬起才能再试。中途改保护档位或切换下半区启动模式，程序会结束这次手势，等抬手再按新设置识别。否则，重建状态机时，贴着边没抬起来的那根手指就成了一次新的起手。

### 激活之后

激活后指针才冻结，手指可以在靠边 8% 的范围内调节。音量或亮度以激活那一刻的值为准，叠加相对激活点的纵向位移乘以基础增益和速度倍率，再限到 0–1。下半区启动模式也一样，落点再低都不会把音量一下拉到底。这次手势的速度和触觉档位在激活时就定了。

往上调多了，往回退一点仍然能微调。要是退过激活点，反方向又超过触控板高度的 0.5%，才取消。拿上一帧作比较就会漏掉那种每一帧都只退一点、慢慢越过零点的动作。

## 怎么让手指感到一格一格

我原先想用私有的 MTActuator，在这台 macOS 26.5 的 Air 上没找到要用的符号，最后用的是 AppKit 的公共触觉接口。手势激活时先振一下，随后才按刻度给反馈。触觉后端不可用，音量和亮度仍然能调。

Light 每 4% 一格，Standard 和 Strong 每 2% 一格。为了让手指停在分界线上不至于反复振，我给刻度留了 0.008 的回差，相邻刻度脉冲至少间隔 30 ms。

[Strong 档](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/EdgeControl/Feedback/HapticEngine.swift#L119-L151)有个小细节。公共接口没有调振幅的参数，我用 `.generic` 振一下，隔 12 ms 再补一下。手势结束或睡眠唤醒时，要把还没发出去的第二下取消掉。

## 滑到一半，设备变了

内置屏幕优先，外接屏幕亮度走 DDC/CI VCP `0x10`，默认关闭，仍是实验功能。接着多台显示器时，刚才从哪条连接读的初值，就得从哪条连接写回去。显示器配置一变，先结束这次亮度手势，再重新找屏幕。

v1.6.1 还修过一个读回复时的错位。拿[回归测试的样例](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/EdgeControlTests/SettingsTests.swift#L442-L470)来说，最大值 100，当前值 50，四个字节连起来是 `00 64 00 32`。旧代码晚读了一个字节，拿 `64 00` 当最大值，100 就变成了 25600。再往后读当前值，连校验字节也算进去了。

调音量也有同样的问题。假设刚根据耳机音量算好下一格，耳机就断开了，默认输出切回扬声器，这一格该写给谁？v1.7.3 把音频目标固定在手势开始时选中的设备上。它要是消失了，这次操作就结束。

1.7.x 还处理了设置窗口材质透底、HUD 连续更新跳色和多实例争用。v1.7.3 让连续更新复用同一个 HUD，用用户级 `flock` 锁挡住重复启动的实例。

指针在抬手、取消、后端报错和睡眠唤醒时都得恢复。触控板可以选自动、内置或外接 Magic Trackpad，连接有变化可以用 Rescan 重新扫描。唤醒时还会刷新亮度后端并重启输入。

蓝牙断开，可能连最后那一帧“手指抬起”都收不到。程序每 250 ms 检查一次，连续 750 ms 没收到回调就结束会话，取消待发脉冲，重置状态。即便旧触点又出现，也要等到真正抬手才重新识别。

## 两周十五个版本

8 月 16 日晚上第一次提交，17 日凌晨发了 v1.0.0。下面是那一晚的原型记录，和后来发布版的参数有些不同。

| 阶段 | 内容 |
| :--- | :--- |
| P1/P2 | 修复 MT contact ABI 结构体步长 80→96 字节；边缘接触调参 |
| P2 | entryTimeout 250→350 ms；A-K 手势矩阵全量验证 |
| P3 | 音量端到端验证；修复 y 轴极性；dwell-then-push 调参 |
| P4 | 内置亮度端到端（DisplayServices）；增益调至 2.0，边缘满行程覆盖 0-100 |
| P5 | 触觉验证；这台机器上没找到需要的 MTActuator 符号，退回公共后端 |
| P8 | 救活 LSUIElement 应用里的设置窗口（手动 NSWindow） |

算上首发，8 月 30 日的 v1.7.3 已经是第十五个版本。

| 版本 | 核心内容 |
| :--- | :--- |
| 1.1.0 | 手掌误触防御：方向性判定、过零取消 |
| 1.2.0 | 触控板下半区启动模式、中性 HUD、更严格的手势准入 |
| 1.2.1 | 下半区模式相对映射，进入高度不再造成跳变 |
| 1.3.0 | 加入外接 Magic Trackpad 的实验性选择与筛选路径（尚无外接真机验证） |
| 1.3.1 | 修复内屏枚举失败时误用 DDC 的问题，手势期间固定亮度后端 |
| 1.4.0 | HUD 渲染定稿、三档调节速度预设 |
| 1.5.0 | 三级触觉强度、144×40 磨砂 HUD |
| 1.5.1 | 强脉冲可取消、DDC 连接固定 |
| 1.6.0 | 自定义磨砂菜单弹窗、设置界面重组、HUD 调色板 |
| 1.6.1 | DDC VCP10 回复偏移修复、完整 ad-hoc 签名 |
| 1.7.0 | 磨砂设置窗口、更宽入口条、莫兰迪 HUD 配色、Homebrew cask |
| 1.7.1 | 磨砂窗口渲染修复、入口条再放宽 |
| 1.7.2 | 签名的 Sparkle 自动更新 |
| 1.7.3 | HUD 手势稳定性、单实例锁、音量会话固定设备 |

## 模块职责、验证与分发

<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="EdgeControl 模块分工">
<svg class="v-arch" viewBox="0 0 880 500" role="img" aria-label="EdgeControl 的界面、手势、控制、反馈和分发模块"><text x="40" y="34" font-size="10.5" font-weight="600" fill="var(--a-sub)" letter-spacing="1.6" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">EDGECONTROL · LAYERED ARCHITECTURE</text><text x="40" y="56" font-size="11" fill="var(--a-sub)" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">MultitouchSupport 读取触点，DisplayServices 调节内置屏亮度</text><line class="a-spine" x1="48" y1="84" x2="48" y2="466"/><rect class="a-front" x="80" y="84" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="98" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="115" r="4"/><circle class="a-chip" cx="110" cy="115" r="14"/><text class="a-title" x="110" y="119" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">01</text><text class="a-title" x="136" y="110" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">UI 层</text><text class="a-sub" x="136" y="129" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">菜单栏 · 设置窗口 · HUD</text><rect class="a-chip" x="670" y="102" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="119" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">SwiftUI + AppKit</text><rect class="a-front" x="80" y="164" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="178" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="195" r="4"/><circle class="a-chip" cx="110" cy="195" r="14"/><text class="a-title" x="110" y="199" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">02</text><text class="a-title" x="136" y="190" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">手势层</text><text class="a-sub" x="136" y="209" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">MultitouchSupport · 状态机</text><rect class="a-chip" x="670" y="182" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="199" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">触点识别</text><rect class="a-front" x="80" y="244" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="258" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="275" r="4"/><circle class="a-chip" cx="110" cy="275" r="14"/><text class="a-title" x="110" y="279" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">03</text><text class="a-title" x="136" y="270" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">控制层</text><text class="a-sub" x="136" y="289" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">CoreAudio · DisplayServices · DDC</text><rect class="a-chip" x="670" y="262" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="279" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">音量 / 亮度</text><rect class="a-front" x="80" y="324" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="338" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="355" r="4"/><circle class="a-chip" cx="110" cy="355" r="14"/><text class="a-title" x="110" y="359" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">04</text><text class="a-title" x="136" y="350" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">反馈层</text><text class="a-sub" x="136" y="369" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">AppKit 触觉 · OSLog</text><rect class="a-chip" x="670" y="342" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="359" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">触觉与日志</text><rect class="a-front" x="80" y="404" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="418" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="435" r="4"/><circle class="a-chip" cx="110" cy="435" r="14"/><text class="a-title" x="110" y="439" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">05</text><text class="a-title" x="136" y="430" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">基础设施</text><text class="a-sub" x="136" y="449" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">flock · Sparkle · Homebrew</text><rect class="a-chip" x="670" y="422" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="439" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">单实例与更新</text></svg>
</div>
<p class="v-caption">图 1｜触点经 C bridge 进入 Swift 状态机。除 MultitouchSupport 外，内置亮度用的 DisplayServices 也是动态加载的私有框架。</p>
</div>

Popover 和设置内容用 SwiftUI，AppKit 管窗口、屏幕位置及材质层级。菜单栏应用没有常规主菜单，SwiftUI 的 Settings scene 唤不起来，最后我自己托管了一个 `NSWindow`。

分发比写完 app 多了不少步骤。v1.7.3 做了完整的 ad-hoc bundle 签名，没有 Developer ID 证书，也没做公证，首次打开仍可能遇到 Gatekeeper。发布时打包 DMG、ZIP 和签名的 Sparkle appcast，再同步 GitHub Releases 和 Homebrew cask。用 Homebrew 安装可以直接跑这条。

```bash
brew install --cask leecdiang/edgecontrol/edgecontrol
```

### v1.7.3 在这台 Air 上验了什么

[8 月 30 日的构建记录](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/BUILD_REPORT.md)里，这台 Apple Silicon MacBook Air 上的 76 个 XCTest 方法全部通过，仓库检查、Universal 2 Release 构建和完整的 ad-hoc 签名校验也通过了。安装包有 arm64 和 x86_64 两份代码，Intel Mac 和外接 Magic Trackpad 都还缺真机验证。

手势规则用合成触点回归，音量会话里切换和拔掉设备用的是模拟后端。物理音频切换、不同显示器和扩展坞、登录项并发、Sparkle 重启、睡眠唤醒，以及其他系统版本和新机器上的首次启动，后面还要接着试。

[调参记录](https://github.com/leecdiang/EdgeControl/blob/v1.7.3/Docs/GestureTuning.md#L85-L87)里还有句我的原话，“滑到最低后不是 0”。当时增益是 1.15，在触控板侧边的中点激活手势，往下划到底也就能调半程。改到 2.0 以后，试着往下划了一次，亮度到了 0，屏幕黑了。

项目开源，有问题提 issue，想改代码直接 PR。最新版本：<a href="https://github.com/leecdiang/EdgeControl/releases/latest" target="_blank" class="glass-pill"><i class="fab fa-apple"></i> EdgeControl 最新 Release</a>
