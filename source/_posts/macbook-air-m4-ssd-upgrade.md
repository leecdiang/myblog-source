---
lang: zh-CN
title: MacBook Air M4 15寸扩容记录
date: 2025-10-13 09:15:00
description: 买的时候想把 256 GB 用到过保。半年后，花了 1300 元换到 1 TB。
categories:
  - Everyday Anatomy
etoc: true
tags:
  - MacBook
  - 硬盘扩容
  - Apple
  - 扩容
  - MacBookAir
  - Silicon
image_width: mid
---

买这台 15 寸 MacBook Air M4 的时候，选了 24 GB 内存加 256 GB 硬盘，国补和教育优惠叠下来，8700 元左右。心想 256 GB 怎么也够用到过保吧，说不定接个移动硬盘就能一直用下去。

半年后，只剩不到 10 GB 了。

{% asset_img 1.PNG 扩容前，245.11 GB 已用去 235.4 GB %}

---

## 为什么选这家

苹果的硬盘实在太贵了。这次找第三方扩到 1 TB，花了 1300 元。

我在 B 站看了不少万维创芯的扩容视频。早期的视频里，焊完新颗粒，师傅沿着四周点一圈 UV 胶，照灯固化，封个边。看完我一直没下决心去。

{% asset_img 3.png 早期视频中的 UV 胶封边 %}

后来再看，他们开始用 BGA 底部填充胶（Underfill）了。胶也是从边上点进去的，靠毛细作用渗进封装和主板之间，填到焊球周围，再加热固化。封装和主板受热时膨胀的程度不同，填进去的胶能[分担焊点承受的应力](https://next.henkel-adhesives.com/us/en/products.html/producttype_2.3.5.4.8.9.html)。

我在意的就是焊球周围这一层胶。当时在 B 站只看到万维创芯这么做，最后就选了他们。

{% asset_img 2.png BGA 底部填充胶示意图 %}

---

## 拆机前后

送去之前，我用“时间机器”（Time Machine）做了一次完整备份，移动硬盘用的是 APFS 格式。

拆下主板，用热风枪吹下旧颗粒，清理焊盘、植中温锡、焊上新颗粒。测完再封胶、装机，前后大概三个小时。

{% asset_img 4.png 扩容操作过程 %}

回来从“时间机器”恢复，开机后一切和送修前一样，只是硬盘变成了 1 TB。

{% asset_img 5.png 扩容后系统显示的 1 TB 容量 %}

---

## 跑了下测速

Blackmagic Disk Speed Test 这一轮写入 3619.9 MB/s，读取 2895.5 MB/s。扩容前我记得读写都在 3000 MB/s 左右，没觉得快了多少。

{% asset_img 6.png Blackmagic 测速结果 %}

没等到过保就动了主板，保修是个麻烦。万一虚焊掉盘还得返修，以后出二手也不好卖。

现在装完大软件、建好虚拟机，还有地方导入摄影原片。对我来说，这 1300 元花得值。
