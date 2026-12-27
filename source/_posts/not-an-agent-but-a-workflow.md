---
lang: zh-CN
title: 我搭的不是 Agent，而是一套工作方式
date: 2026-06-11 13:33:00
description: "准备留学申请时，我用 OpenClaw 查院校要求、整理截止日期，再把待办同步到 Obsidian 和 Mac 备忘录。"
keywords: Agent架构,工作流设计,证据链,审批流,Validator,Obsidian看板,长期任务管理,OpenClaw,cost-aware
categories:
  - Everyday Anatomy
image_width: max
etoc: true
tags:
  - OpenClaw
  - Agent
  - 工作流
  - AI
  - 思考
  - DeepSeek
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
我想把每天翻学校官网的活交出去。哪条要求改过、上回查到的是什么、这次要不要动选校表，过几个月我还得能查回来。
{% endnote %}

<!-- more -->

{% raw %}
<details><summary>English abstract</summary>
<p lang="en">I use OpenClaw to track graduate applications. Main Agent checks requirements and queues changes for my approval. Code Lab maintains the scripts. Two mistakes changed how I check their work. An updated brief once hid four empty log files. On another run, the validator accepted a rejection I had never made. I now check the underlying records before syncing the brief and distinguish a policy that stayed the same from a change I turned down.</p>
</details>
{% endraw %}

## 1. 四个空文件

第一次测试 Purdue GRE 政策时，Main Agent 说已经记录了 retrieval run、注册了 source、生成了 claim、写入了 approval queue。

给我看的摘要倒是更新了。可 validator 一跑，下面四个 JSONL 文件全是空的。

```text
source_registry.jsonl
retrieval_runs.jsonl
fact_claims.jsonl
approval_queue.jsonl
```

后来我把写这四个文件列为晨检的必做项。“Purdue GRE 可能 optional”可以引导查询，但进入正式 tracker 以前，得知道是哪个项目、哪天查的、依据哪一页。

`source_registry.jsonl` 记录 URL、标题、来源类型、检索时间和置信度。一条论坛回复和一份学校官网上的招生手册，分量当然不同。

`retrieval_runs.jsonl` 记录 query、工具、目的与结论，用于追溯检索是否实际发生及其执行条件。

`fact_claims.jsonl` 把项目的 GRE 要求、IELTS 写作小分和 deadline 拆开记，每条都能查到出处。估出来的日期也得和校方确认过的日期分开。

最后一个文件 `approval_queue.jsonl` 出过一个更麻烦的错。那次核验下来，政策没变，按理该写 `no_action_required`。校验器不认这个值，Agent 就把它改成了 `rejected`。这回检查通过了，可我压根没拒绝过什么。

于是我们把审批状态补齐了。连“我同意了”和“已经改了表”也得分开记。

```text
pending             等待我审批
approved            我已批准，但尚未应用
applied             已写入正式 tracker / checklist / timeline
rejected            只有我明确拒绝时使用
needs_more_research 信息不足，还要再查
no_action_required  核验无变化，无需人工审批
```

### 简报的日期差了两天

开始时，Main Agent 用精确文本替换更新每日简报 `DAILY_BRIEF.md`。

```text
edit(oldText=..., newText=...)
```

有一次它拿 `2026-06-11` 去匹配，文件还停在 `2026-06-09`。工具已经报错了，它照样告诉我更新好了。就算日期对了，空格、emoji 或换行差一点，`oldText` 也匹配不上。

后来我用两个标记把每天要换的那段圈了起来。

```markdown
<!-- DAILY_BRIEF:BEGIN -->
这里是最新晨检摘要
<!-- DAILY_BRIEF:END -->
```

现在由 `update_daily_brief.py` 只替换标记之间的内容，写完读回前 80 行，核对过再报完成。

同步看板时还出过把 `\n`、`\u000` 原样写进页面的问题。所以 validator 除了查 JSONL 的格式、字段和审批状态，还查 Obsidian 里的转义、Kanban 分栏和学校页面的 front matter。

## 2. 谁能改脚本，谁能改选校表

我在准备留学申请，要同时管理学校、项目要求、APS、IELTS、GRE、推荐人、材料时间线、CV 和 SOP。

deadline、学院语言要求和 APS 程序可能调整，我的实习、项目、成绩与竞赛也会更新。哪些信息已经核过，哪些还拿不准，都会影响 Reach、Target、Safety 这几档怎么排、手头的材料先准备哪一份。

当时我对 Gemini 网页版的能力和效率已经不满。每次重新聊一遍，还得把这些变化和上次的决定都交代一遍。

最初我打算给留学、芯片、代码和博客各配一个 Agent。可博客同时涉及写作、主题与 Git，芯片这边既要解释知识点，也要维护毕业设计文档。难道负责想选题的 Agent 还得有权限改我的仓库？

后来每想加一个常驻 Agent，我先看它有没有一份需要单独维护的状态，有没有一套别人用不上的工具和权限。

最后只留了 Main Agent 和 Code Lab 两个常驻角色。申请、数字 IC 学习、毕业设计和实习各有自己的资料，能共用工具和权限的任务就做成 Skill。

Main Agent 负责长期规划、晨检、资料库和待审批事项。给它的任务大致是这些。

```text
这个目标应该怎么拆？
哪些信息值得长期保存？
哪些任务应该交给 Code Lab 执行？
哪些决策需要我本人确认？
哪些资料还只是草稿，不能写入正式记录？
```

Main Agent 可以调用固定的晨检脚本，生成方案、任务单与决策记录，但不直接扫描代码仓库、修改脚本或项目，也不将未经审批的信息写入正式资料库。

Code Lab 负责 Apple-Health-Pro、Hexo、同步脚本、validator、CSS、Git、测试与本地 shell。每轮先检查 `git status`，限制读取和命令范围，避免递归扫描，再小步修改和提交。我看它交回来的结果，会问这些问题。

```text
当前 Git 状态是什么？
测试是否通过？
哪个脚本失败了？
改了哪些文件？
diff 是否最小？
能否复现问题？
是否需要回滚？
```

<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="留学申请工作台的分层">
<svg class="v-arch" viewBox="0 0 880 500" role="img" aria-label="留学申请工作台的视图、角色、校验与证据记录"><text x="40" y="34" font-size="10.5" font-weight="600" fill="var(--a-sub)" letter-spacing="1.6" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">PERSONAL WORKBENCH · LAYERED CONTROL</text><text x="40" y="56" font-size="11" fill="var(--a-sub)" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">晨检更新工作区里的记录，校验通过后再同步看板和提醒</text><line class="a-spine" x1="48" y1="84" x2="48" y2="466"/><rect class="a-front" x="80" y="84" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="98" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="115" r="4"/><circle class="a-chip" cx="110" cy="115" r="14"/><text class="a-title" x="110" y="119" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">01</text><text class="a-title" x="136" y="110" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">View Layer</text><text class="a-sub" x="136" y="129" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Obsidian · Mac 备忘录</text><rect class="a-chip" x="670" y="102" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="119" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">只读视图</text><rect class="a-front" x="80" y="164" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="178" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="195" r="4"/><circle class="a-chip" cx="110" cy="195" r="14"/><text class="a-title" x="110" y="199" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">02</text><text class="a-title" x="136" y="190" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Agent Layer</text><text class="a-sub" x="136" y="209" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Main Agent · Code Lab</text><rect class="a-chip" x="670" y="182" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="199" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">职责与权限</text><rect class="a-front" x="80" y="244" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="258" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="275" r="4"/><circle class="a-chip" cx="110" cy="275" r="14"/><text class="a-title" x="110" y="279" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">03</text><text class="a-title" x="136" y="270" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Control Layer</text><text class="a-sub" x="136" y="289" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Validator · 健康检查</text><rect class="a-chip" x="670" y="262" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="279" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">格式与语义</text><rect class="a-front" x="80" y="324" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="338" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="355" r="4"/><circle class="a-chip" cx="110" cy="355" r="14"/><text class="a-title" x="110" y="359" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">04</text><text class="a-title" x="136" y="350" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Evidence Layer</text><text class="a-sub" x="136" y="369" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">source · run · claim · approval</text><rect class="a-chip" x="670" y="342" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="359" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">可追溯记录</text><rect class="a-front" x="80" y="404" width="770" height="62" rx="14"/><rect class="a-accent" x="80" y="418" width="3" height="34" rx="1.5"/><circle class="a-dot" cx="48" cy="435" r="4"/><circle class="a-chip" cx="110" cy="435" r="14"/><text class="a-title" x="110" y="439" text-anchor="middle" font-size="9.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">05</text><text class="a-title" x="136" y="430" font-size="14.5" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">Source of Truth</text><text class="a-sub" x="136" y="449" font-size="10.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">OpenClaw workspace</text><rect class="a-chip" x="670" y="422" width="160" height="26" rx="13"/><text class="a-chip-text" x="750" y="439" text-anchor="middle" font-size="9.5" font-family="-apple-system,BlinkMacSystemFont,SF Pro Text,Segoe UI,sans-serif">正式事实源</text></svg>
</div>
<p class="v-caption">图 1｜工作区保存原始记录。校验没过，晨检就停在同步之前。</p>
</div>

晨检脚本坏了，我不想让做选校规划的 Agent 自己重写脚本，修脚本的也没理由改我的选校梯度。博客也是一样。Main Agent 整理结构、复盘和选题线索，Code Lab 负责 Hexo 和样式，最终怎么写还是我自己决定。

设计分工时我参考了两篇论文。

> [Li 的实验](https://arxiv.org/abs/2601.04748)把不同角色的行为组织成一个 Agent 可选的 Skills。在共用模型和对话历史、没有私有状态、交互能按顺序展开的条件下，这样可以省掉一部分 API 调用、转述的 token 和时间。论文图 2 里，库里不超过 20 个 Skills 时，两个模型的选择准确率都在 90% 以上。可是同样放 20 个，换进几对描述相近的，选错的次数就多了。
>
> [Tran 和 Kiela](https://arxiv.org/abs/2604.02460)把多跳推理的思考 token 预算拉齐，单个 Agent 的表现往往能追平甚至超过多个 Agent。我这里单独留着 Code Lab，主要是为了隔开本地执行权限。

## 3. 截止日期要改在哪儿

Obsidian 里有这些页面。

```text
Dashboard - Overview
Dashboard - Timeline
Dashboard - By Tier
Dashboard - Pending Approval
Board - Application Status
Schools/
```

![Obsidian 关系图，按时间和选校梯度连接各校的项目页面](我搭的不是Agent而是一套工作方式-20260612-002150.png)

Overview 汇总阶段、待审批、时间压力和下一步。Timeline 按 deadline 排序，By Tier 看选校梯度。Pending Approval 集中待确认事项，Kanban 按 Research、Needs Verification、Shortlist、Preparing、Applying、Submitted、Archived 展示流程，Schools 下则是一校一项目的页面。

如果发现某个项目的 deadline 错了，直接在 Obsidian 里改，下次同步就可能被盖掉。我得回 OpenClaw 工作区找当时的来源和核验日期。

正式记录保存在那里的 CSV、Markdown 和 JSONL 里，审批和变更分别记在 approval log 和 change log 里。Excel/CSV 也用来留快照。Obsidian 是阅读副本，Mac 备忘录只留待审批提醒。

## 4. 每天早上跑一遍

在这次部署中，DeepSeek V4 Flash 的成本、速度与上下文适合日常任务，但复杂流程仍需反复修正。除了前面几次报错，Agent 还会忘记脚本路径。识图这件事当时用的 DeepSeek 做不了，我接了 Gemini API，记忆检索和联网也一并交给它。按我当时的用量，免费额度基本够用。

![部署时的 API 价格对比，按各一百万个输入和输出 token 合计，单位为美元](我搭的不是Agent而是一套工作方式-20260612-002215.png)

申请是我第一个跑通的场景。工程、学习和毕业设计也能沿用这套记录和审批的办法，至于改完怎么验收，还得按项目定。

后来我把“执行留学晨检”做成一个 Skill。它要查 APS、推荐人、High priority 项目、IELTS/GRE 要求和 deadline，也要跟进 `CV_FACTS` 和 SOP 主线。具体按这 11 步跑。

```text
写入 retrieval_runs.jsonl
写入 source_registry.jsonl
写入 fact_claims.jsonl
写入 approval_queue.jsonl
用 update_daily_brief.py 更新 DAILY_BRIEF.md
读取前 80 行确认
更新 PENDING_APPROVAL.md
跑 validator
同步 Mac 备忘录
同步 Obsidian
汇报全部结果
```

`SCHOOL_LIST` 默认只读，改它得单独审批。校验器报错，得先修好再同步。

飞书、Telegram、iMessage、日历，我都想过往里接。光是维护脚本和看板就要花时间，申请材料还等着写，先看看每天早上这 11 步能替我省下多少事。

部署中遇到问题，也可以写邮件给我交流。

### 晨检跑完，哪些事还得我自己管

后来再查 Purdue 的 GRE 政策，结果没变，队列里记的就是 `no_action_required`。查 IELTS 小分时，确认写作 6.0、口语 6.0 满足当时所查项目的要求，就把依据记下来。

查 APS 就没法这么省事。材料清单还要补，记成一条 `action_item` 就行。走 TestAS 060 还是标准面谈，留在 `decision_item` 里，等我自己选。
