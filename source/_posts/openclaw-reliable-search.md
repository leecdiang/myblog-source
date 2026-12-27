---
lang: zh-CN
title: "reliable-web-search：Agent 搜索调用的可靠性设计"
date: 2026-06-19 00:05:00
updated: 2026-06-26 00:00:00
description: "我给 OpenClaw 的搜索工具加了一层检查，先弄清楚请求在哪儿失败，再决定要不要重试、换凭据，或干脆换个搜索服务。"
keywords: OpenClaw, reliable-web-search, 可靠搜索, Agent架构, MCP, 容错设计, API容灾, tool call, circuit breaker
categories:
  - Everyday Anatomy
etoc: true
image_width: mid
toc:
  number: false
tags:
  - OpenClaw
  - Agent
  - 架构
  - 可靠性
  - 容错
  - 工程实践
---

{% note primary %}
6 月 26 日更新。前两节写的是在 OpenClaw 里跑的本地插件。从第 3 节开始，代码对应独立发布的 <a href="https://github.com/leecdiang/reliable-web-search/tree/v0.4.0">reliable-web-search v0.4.0</a>。
{% endnote %}

<!-- more -->

{% raw %}
<details><summary>English abstract</summary>
<p lang="en">My OpenClaw plugin once reported an empty search because it looked for the response body in the wrong JSON field. Other failures came from unsupported parameters, a local proxy, and two tools registered under the same name. Sections 1 and 2 cover the local prototype. The rest of the article describes how v0.4.0 of the standalone npm package handles retries, timeouts, and credential selection.</p>
</details>
{% endraw %}

## 1. 少读了一层 JSON

OpenClaw 的 Gemini 搜索时好时坏。最初我挨个查 API Key、本地代理和 Gateway 配置，确实查出了问题。但有一次，插件报 `no_results`，我把 OpenClaw Runtime 交给它的响应翻出来一看，正文就在里面。

```json
{
  "provider": "gemini",
  "result": {
    "content": "...",
    "citations": []
  }
}
```

wrapper 读的是 `rawRecord.content`，正文却在 `rawRecord.result.content`。重试多少次也补不上漏掉的这一层。

后来我先把 Runtime 返回的这层包装拆开。

```ts
const rawData =
  rawRecord &&
  typeof rawRecord === "object" &&
  "result" in rawRecord &&
  typeof rawRecord.result === "object"
    ? rawRecord.result
    : rawRecord;
```

接下来才从 `rawData` 里检查正文、提取引用、整理结果。这一步省不掉。比如 `typeof null` 也是 `"object"`，刚才那段代码碰到 `result: null` 就会把 `null` 交下来。

修复后还发生过一次回归。清理调试代码时，正则写得太宽，连刚补的解包逻辑也给删了。之后改插件多了三条规矩。

```text
不使用宽泛正则批量改源码。
修复必须落在 src。
每次修改后重新 build 并跑回归测试。
```

### 哪些失败值得再试一次

解析器碰到不认识的结构，应该报 `response_parse_failure`。服务正常返回、结构也读懂了，整理完一条可用结果都没有，才轮到 `no_results`。我还碰到过 `unsupported_language`，那次连参数都没过，Agent 却可能拿“没搜到”来回答我。

原型里我把重试和换服务分开。retry 是把请求再发给原来的 Provider，fallback 则换一家。比如空结果，原样再发一遍希望不大，换个索引倒值得试试。

| 状态 | 实际含义 | 合理动作 |
| :-- | :-- | :-- |
| `provider_overloaded` | 服务暂时过载，如 503 | 有限重试，或换服务 |
| `rate_limited` | 速率或配额受限，如 429 | 参考 `Retry-After`，或换凭据、换服务 |
| `transport_failure` | DNS、代理或连接失败 | 短暂等待后重试，检查网络路径 |
| `authentication_failure` | Key 缺失、失效或权限不足，如 401 | 检查或更换凭据 |
| `response_parse_failure` | 收到了响应，适配器读不懂 | 记录解析错误，换服务 |
| `no_results` | 解析后没有可用结果 | 换索引或服务 |

原型里，过载时可以按 2、5、12 秒退避。限流但没给出等待时间，或者连接失败，短暂等待后最多再试一次。

## 2. 让 OpenClaw 只走一个搜索入口

最直接的做法，是在 Prompt 或 Skill 中加规则。

```text
如果搜索失败，不要编造答案。
遇到 503 时有限重试。
网络错误不能解释成没有结果。
```

可只要工具列表里还留着原来的 `web_search`，Agent 就能绕开 `reliable_web_search` 直接调，前面那张表一行也用不上。

### 2.1 先试着调用一个被禁的工具

我先建立隔离的临时 `test` Agent，在不改动 Main Agent 和 Code Lab 的条件下，检查插件有没有加载、新工具能不能调，再试试被禁的工具。下面是当时的工具策略。

```json
{
  "id": "test",
  "tools": {
    "profile": "full",
    "allow": [
      "reliable_web_search",
      "read",
      "session_status",
      "memory_get",
      "memory_search"
    ],
    "deny": [
      "web_search"
    ]
  }
}
```

之前用 `minimal` 时，插件工具在 profile 阶段就被过滤掉，allowlist 无法把它加回来。最后采用的顺序是这样。

```text
full profile
→ 让插件工具进入候选集合
→ allowlist 严格收窄
→ deny 明确移除原始 web_search
```

再到 Runtime 里看，剩下的工具里有 `reliable_web_search`，没有 `web_search`。

```text
reliable_web_search = present
web_search = absent
write = absent
apply_patch = absent
```

我又实际调了一次 `write`，Runtime 返回“工具未注册”。

![在 OpenClaw 里调用 reliable_web_search 查询成都天气](openclaw-reliable-search-20260619-115308.png)

### 2.2 插件仍然调用宿主的搜索接口

禁掉的是 Agent 能直接调用的工具。我的插件内部仍然调 OpenClaw 的搜索 Runtime。

```ts
api.runtime.webSearch.search({
  config: api.config,
  args
})
```

直接向 Gemini 发起 `fetch` 会绕过宿主对 API Key、代理、Provider 适配、网络与安全约束、引用包装和基础日志的管理。复用这个接口，实际走的是下面这条路径。

```text
Agent
→ reliable_web_search
→ OpenClaw Web Search Runtime
→ Gemini
→ Runtime envelope
→ normalize
→ Agent
```

第一版插件拆成了这几个文件。

```text
src/index.ts
    插件入口、调用流程和路由

src/pure.ts
    参数清洗、响应标准化和错误分类

src/retry.ts
    重试计划、退避和 jitter

src/search-run-log.ts
    JSONL 审计记录

src/index.test.ts
    回归测试
```

这是原型一次成功返回的结构，`results` 里的具体内容省略了。

```ts
const response = {
  ok: true,
  status: "success",
  provider: "gemini",
  attempts: 1,
  results,
  error: null,
  removed_parameters: [],
  retrieval_succeeded: true,
  usable_for_review: true
}
```

`retrieval_succeeded` 记有没有取回可解析的内容，`usable_for_review` 记这些内容能不能交给下一步审查。结果契约中没有加入 `usable_for_claim` 字段。

比如搜学校的 GRE 政策，找到了官网还得看是不是同一个项目、同一个申请季。能不能拿来支持某条判断，要留给审查来源的人。

### 2.3 参数发出去以前

当时的 Gemini 搜索入口不接受 `language`、`search_lang`、`country` 和 `ui_lang` 这些通用字段。原型在调用前先跑 `sanitizeSearchArgs(provider, args)`。拿这条查 ASIC 设计流程的请求试试。

```json
{
  "query": "ASIC design flow",
  "count": 10,
  "country": "US",
  "language": "zh"
}
```

如果服务不支持国家和语言过滤，实际发出去的就只剩下两项。

```json
{
  "query": "ASIC design flow",
  "count": 10
}
```

删掉的两个字段也要记下来。

```json
{
  "removed_parameters": [
    "country",
    "language"
  ]
}
```

即使输入里有 `language: "zh"`，这次也没按中文过滤。Gemini、Brave、Tavily 与 SearXNG 在语言、国家、时间范围、结果数量和索引能力上都有差异。回头看日志，得能分清我要求了什么，实际又发了什么。

### 2.4 两次调用，一次重试

原型里 `attempts` 的计数曾经出过错。修好以后，`attempts` 从第一次调用就开始数，`retryIndex` 只数重试。遇上真实的网络故障，返回值大致是这样。

```json
{
  "ok": false,
  "status": "transport_failure",
  "provider": "gemini",
  "attempts": 2,
  "results": [],
  "error": "fetch failed",
  "retrieval_succeeded": false,
  "usable_for_review": false
}
```

这里的 `attempts: 2` 是第一次失败后重试了一次，第二次还是 `fetch failed`。结果数组也是空的，和开头那次却是两回事。

### 2.5 关窗口把代理也退了

有一阵子，Gateway 连的始终是这个本地地址。

```text
127.0.0.1:17891
```

代理进程一退，Gateway 还去连原来的端口，报错一路传到插件。

```text
ECONNREFUSED
fetch failed
transport_failure
```

问题出在关窗口时，代理进程也跟着退出了。最后把退出行为改成最小化。下面是当时这台机器上的设置。

```text
代理模式:规则
HTTP/SOCKS 端口:17891

服务模式 TUN:关闭
DNS 防污染:关闭
局域网代理:关闭

自启动:开启
关闭时询问:关闭
退出时最小化:开启
```

如果几个 Provider 都走这个代理，换哪一家，第一跳还是 `127.0.0.1:17891`。

### 2.6 两行日志

有一次用 `tail` 看日志，旧的 `transport_failure` 和新成功的记录在同一屏里。不对一下时间和查询词，很容易把上一次的错算在这一次头上。原型把每次搜索追加到这个文件里。

```text
~/.openclaw/workspace/90_system/search/search_runs.jsonl
```

这是一次成功的调用。

```json
{
  "search_run_id": "SEARCH-2bb117-372755",
  "query": "latest OpenClaw version 2026",
  "provider": "gemini",
  "attempts": 1,
  "status": "success",
  "error_code": null,
  "latency_ms": 7758,
  "result_count": 1,
  "removed_parameters": [],
  "retrieval_succeeded": true,
  "usable_for_review": true,
  "started_at": "2026-06-18T13:42:26.336Z",
  "finished_at": "2026-06-18T13:42:34.094Z"
}
```

再看这条网络失败的记录，节选几个字段。

```json
{
  "query": "OpenClaw official documentation",
  "provider": "gemini",
  "attempts": 2,
  "status": "transport_failure",
  "error_code": "fetch failed",
  "result_count": 0,
  "retrieval_succeeded": false,
  "usable_for_review": false
}
```

第一条花了 7758 ms，拿到一条结果，可以审查。第二条试了两次都没拿到正文，不能拿它来判断资料存不存在。

日志中刻意不保存 API Key、Authorization Header、完整 Provider 原始响应和完整搜索正文。

光是 query 就可能带出姓名、文件路径或项目代号。正式部署时我会先考虑要不要记查询词，能不能脱敏或只存哈希，以及多久清理一回。

<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="OpenClaw 搜索原型的执行流程">
<svg viewBox="0 0 1000 420" role="img" aria-label="可靠搜索 Runtime Gate"><defs><marker id="gA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#5d7f96"/></marker><marker id="gR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#a34a4a"/></marker></defs><text x="25" y="38" font-size="11" fill="var(--muted)" letter-spacing="2" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">RELIABLE WEB SEARCH · RUNTIME GATE</text><text x="25" y="62" font-size="11" fill="var(--muted)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">原型的搜索入口与错误处理</text><ellipse cx="109" cy="260" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="25,154 185,154 167,136 7,136" fill="#7aa6c6"/><polygon points="25,154 185,154 185,250 25,250" fill="#3f6f96"/><polygon points="185,154 167,136 167,232 185,250" fill="#2b5578"/><circle cx="45" cy="174" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="45" y="178" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">01</text><text x="105" y="198" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Agent 查询</text><text x="105" y="217" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">原始请求</text><path d="M189,224 L211,224" fill="none" stroke="#5d7f96" stroke-width="2" marker-end="url(#gA)"/><ellipse cx="299" cy="260" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="215,154 375,154 357,136 197,136" fill="#78b7ae"/><polygon points="215,154 375,154 375,250 215,250" fill="#2f7f7a"/><polygon points="375,154 357,136 357,232 375,250" fill="#1f5f5b"/><circle cx="235" cy="174" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="235" y="178" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">02</text><text x="295" y="198" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Runtime Gate</text><text x="295" y="217" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">参数治理 · 权限</text><path d="M379,224 L401,224" fill="none" stroke="#5d7f96" stroke-width="2" marker-end="url(#gA)"/><ellipse cx="489" cy="260" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="405,154 565,154 547,136 387,136" fill="#d2ad72"/><polygon points="405,154 565,154 565,250 405,250" fill="#9a7434"/><polygon points="565,154 547,136 547,232 565,250" fill="#77551f"/><circle cx="425" cy="174" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="425" y="178" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">03</text><text x="485" y="198" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Provider 路由</text><text x="485" y="217" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">Gemini · Tavily</text><path d="M569,224 L591,224" fill="none" stroke="#5d7f96" stroke-width="2" marker-end="url(#gA)"/><ellipse cx="679" cy="260" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="595,154 755,154 737,136 577,136" fill="#8fa7b6"/><polygon points="595,154 755,154 755,250 595,250" fill="#5c7383"/><polygon points="755,154 737,136 737,232 755,250" fill="#455c6c"/><circle cx="615" cy="174" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="615" y="178" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">04</text><text x="675" y="198" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">响应解析</text><text x="675" y="217" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">结构化错误</text><path d="M759,224 L781,224" fill="none" stroke="#5d7f96" stroke-width="2" marker-end="url(#gA)"/><ellipse cx="869" cy="260" rx="86" ry="12" fill="rgba(25,52,72,.10)"/><polygon points="785,154 945,154 927,136 767,136" fill="#8fc0a9"/><polygon points="785,154 945,154 945,250 785,250" fill="#4f8a6f"/><polygon points="945,154 927,136 927,232 945,250" fill="#356a51"/><circle cx="805" cy="174" r="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.35)"/><text x="805" y="178" text-anchor="middle" font-size="9" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">05</text><text x="865" y="198" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">记录结果</text><text x="865" y="217" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.80)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">JSONL 审计</text><rect x="25" y="330" width="950" height="52" rx="10" fill="rgba(163,74,74,.08)" stroke="rgba(163,74,74,.30)" stroke-dasharray="4 4"/><text x="45" y="352" font-size="10.5" fill="var(--chart-red)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">代理连接失败 → transport_failure　　　无法解析 → response_parse_failure　　　解析后结果为空 → no_results</text><text x="45" y="370" font-size="9.5" fill="var(--muted)" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif">三种情况都可能拿到空数组。看 status，才能知道这次请求走到了哪一步。</text></svg>
</div>
<p class="v-caption">图 1｜从 Agent 到 JSONL。工具权限由 OpenClaw 控制，插件检查参数，按检索结果或错误类型决定下一步。</p>
</div>

## 3. 从 OpenClaw 插件到通用搜索运行时

原型里我主要用 Gemini，Tavily 兜底。路由写在插件里，日志写到固定的工作区，连发请求都得调 OpenClaw 的 Runtime。换个 Node.js 项目，想单独用里面那套重试和切换逻辑就很麻烦。

我把这部分拆出来发到了 npm，可以直接当 Node.js SDK 调，也可以走命令行或 MCP。

```text
Application / Agent
        │
        ▼
reliable-web-search
        │
        ├─ Provider registry
        ├─ Priority routing
        ├─ Capability and configuration checks
        ├─ Retry and fallback policy
        ├─ Timeout cancellation
        ├─ Circuit breaker
        ├─ Result status and quality gate
        └─ Attempt diagnostics
        │
        ▼
Search Providers
```

### 3.1 Provider registry：优先级、能力与配置检查

最初，服务选择依赖注册顺序，导致无需密钥但能力有限的 Provider 有时排在更合适的服务之前。后来给每个 Provider 加了这三项。

```ts
priority
capabilities
isConfigured()
```

自动探测时按 `priority` 排序，`isConfigured()` 检查能不能用。例如 SearXNG 要显式配置 Base URL，不能擅自往我的 `localhost` 发请求。`capabilities` 里还写着能否做完整网页搜索、能否按时间过滤、最多返回多少条。

同样是把 `brave` 拼成 `brvae`，用 CLI 加凭据时，[注册表会给出相近的名字](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/config/management.ts)。但给 SDK 传 `providers: ["brvae", "tavily"]`，[路由解析器](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/config/route-resolver.ts)会跳过不认识的名字。配置里明明有两家，实际可能只试了一家。

v0.4.0 内置八个 Provider。下表沿用[这一版 README](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/README.zh-CN.md) 的验证状态。

| Provider | 类型 | v0.4.0 中的定位 |
| :-- | :-- | :-- |
| Brave | 完整网页搜索 | Verified |
| Tavily | 面向 LLM 的网页搜索 | Verified |
| Bocha | 完整网页搜索 | Experimental |
| Metaso | AI Search | Experimental |
| Gemini | AI Grounding | Verified |
| SerpAPI | 多搜索引擎适配 | Verified |
| SearXNG | 自托管聚合搜索 | Verified |
| DuckDuckGo | Instant Answer，零配置兜底 | Verified |

DuckDuckGo 走 Instant Answer，适合查百科式的主题摘要，排在最后给零配置的情况兜底。

### 3.2 fallback、race 和 aggregate

下面把一个服务和它用的一份凭据合起来叫作一条路由。三种策略共用[同一个单次调用函数](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/resilience/fallback-chain.ts)。只有顺序模式会在同一条路由上重试，两个并发模式每条路由都只试一次。

#### `fallback`

按顺序试。默认拿到一条可用结果就停。提高 `minResults` 后，数量不足但非空会记为 `partial`，要继续往后找还得在 `fallbackOn` 里选中它。

```text
Provider A
→ 失败或空结果
→ Provider B
→ 成功后停止
```

#### `race`

同时发出请求，第一条给出可接受结果的路由会触发取消。假设 B 先成功，A 和 C 还没回来。

```text
A ───────────────
B ───── success
C ─────────

B wins
→ abort A
→ abort C
```

每条路由有自己的 `AbortController`，都监听同一个 `winnerController`。B 的结果一达标，就通过它通知各路取消。可这时调用方还拿不到 B 的结果。v0.4.0 要等 `Promise.allSettled()` 收齐各条路由的状态才返回。如果 A 不理取消信号，B 再快也得等它。

#### `aggregate`

同时请求，按路由顺序把各家的 `success` 和 `partial` 结果拼起来，再按 `count` 截断。排在最前面的服务如果已经给够了条数，后面的结果就算先到，也一条都看不到。两个 Provider 都给了同一篇文章，它也可能占掉两个名额。这个版本还没做 URL 归一化、跨服务去重、重排和域名多样性控制。

### 3.3 超时与底层请求取消的传播

早期只用了一行 `Promise.race` 来处理超时。

```ts
Promise.race([providerPromise, timeoutPromise])
```

定时器先到，调用方就不等了。可这行代码没告诉 `fetch`，请求还在跑。

v0.4.0 给每次尝试单独建控制器，把它的 `signal` 交给 Provider。超时发生时，调的是 [`controller.abort()`](https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort)。下面是 `timeoutMs > 0` 时的简写，省略外部取消、凭据和错误分类。

```ts
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(new Error("Search timed out")), timeoutMs);
try {
  return await provider.search({ ...params, signal: controller.signal });
} finally {
  clearTimeout(timer);
}
```

[回归测试](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/tests/p0_5-behavioral.test.ts)用一个要等 5 秒的模拟 Provider，把超时设成 100 ms，重试次数设成 0。

```ts
let abortedAtEnd = false;
const slow = makeProvider('slow', {
  delayMs: 5000,
  onSignal(s) { s.addEventListener('abort', () => { abortedAtEnd = true; }); },
});
const fallback = makeProvider('fallback', { behavior: 'success' });

const result = await executeWithFallback([slow, fallback], { query: 'test', count: 5 }, {
  timeout: 100,
  fallback: { maxRetries: 0 },
});

assert.equal(result.provider, 'fallback');
assert.ok(abortedAtEnd, 'slow provider signal should be aborted after timeout');
```

只写第一条断言，老办法也能过。第二条才检查慢的那个有没有收到 `abort` 事件。收到时，对应的 `signal.aborted` 已经是 `true`。

适配器还得把信号传给底层请求。服务端已经处理了多少、会不会计费，光看客户端的取消通知可看不出来。

### 3.4 结构化 `ProviderError` 与 Circuit Breaker

这里有两个要分开判断的问题。这次失败要不要再试？下次别的查询过来，还要不要找这家？

`ProviderError` 里有 `providerId`、错误码、HTTP 状态、`retryable`、`shouldBreakerTrip` 和 `retryAfter`。前一个布尔值决定这次能不能重试，后一个决定这次错误要不要计入熔断器。比如 401 先查凭据，500 才值得怀疑服务本身。

v0.4.0 的[分类器](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/resilience/error-classify.ts)优先取结构化错误里的标志。普通异常靠状态码和消息分类，网络错误、超时、5xx 以及 429 都可能计入熔断。熔断器按 Provider 共享，检查和计数放在每条路由第一次尝试时。

还有个版本差异。前面原型的策略是限流时优先看 `Retry-After`。v0.4.0 虽然定义了 `retryAfter` 字段，顺序模式里实际用的[退避时间](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/resilience/fallback-chain.ts)却是 `Math.min(2 ** attempt * 200, 5000)` 毫秒。首次调用失败，若还要重试，就等 400 毫秒。

[熔断测试](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/tests/p0_5-behavioral.test.ts#L78-L128)把 `failureThreshold` 设成 1。模拟服务报一次 500，熔断器就从 `closed` 变成 `open`。另一条测试把 `recoveryTimeout` 设成 100 ms，等 150 ms 再问能不能发请求，状态就该是 `half_open`，允许试探。成功后才回到 `closed`。

这里得看测试是怎么问的。它用 `breakerRegistry.get('recover')` 取回刚才那个熔断器。给下一次搜索也传同一份非空的自定义配置，[v0.4.0 的注册表](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/resilience/circuit-breaker.ts#L118-L130)反而会新建一个，之前累计的失败次数也就丢了。

### 3.5 结果契约与 AttemptRecord

看 SDK 的返回值，我会先翻 `attempts`。下面把 `ResultStatus` 的取值展开了。

```ts
interface ReliableSearchResult {
  results: UnifiedSearchResult[];
  provider: string;
  providerPath: string[];
  fallbackReason?: string;
  attempts: AttemptRecord[];
  elapsedMs: number;
  retrievalSucceeded: boolean;
  usableForReview: boolean;
  resultStatus:
    | "success"
    | "partial"
    | "no_results"
    | "failed"
    | "aborted";
  cacheHit: boolean;
}
```

单次尝试对应一个 [`AttemptRecord`](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/types.ts)。`attempt` 从 1 起算，在同一条路由上重试就加 1。除了耗时和条数，失败时还可查 `errorCode` 和 `httpStatus`。例如下面截取了一次成功返回的部分字段。

```json
{
  "providerPath": ["tavily.default"],
  "attempts": [
    {
      "providerId": "tavily",
      "routeId": "tavily.default",
      "credentialProfile": "default",
      "status": "success",
      "resultCount": 5
    }
  ],
  "resultStatus": "success",
  "retrievalSucceeded": true,
  "usableForReview": true
}
```

这次走的是 Tavily，用了 `default` 这份凭据，拿回 5 条。要是之前换过服务，可以顺着 `providerPath` 看路由，再去 `attempts` 数每条路由试了几次。`race` 下这些记录按路由顺序排，不能拿数组下标当完成时间。

有两处特别容易读错。

- [缓存命中](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/reliable-search.ts#L17-L40)时 `cacheHit: true`，耗时写 0，`attempts` 复用上一次的记录。这次没再发请求。缓存键里没有 `minResults`，也没有执行策略。拿同一句话对比三种策略时，记得给 SDK 传 `cache: { enabled: false }`。
- 所有路由都用完时，SDK 抛出 `all_exhausted`。[MCP 服务](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/mcp/server.ts)把异常转成 `failed`，返回的 `providerPath` 和 `attempts` 都是空数组。所以看到 `attempts: []`，还得查错误消息，不能就此认定一次也没试。

### 3.6 把发布包也跑一遍

项目通过 `tsup` 同时输出 ESM、CommonJS 和 TypeScript 声明。除了源码测试，发布前还要检查这些入口。

```text
ESM import
CJS require
typecheck
build
npm pack
packaged CLI
MCP handshake
```

v0.4.0 发布前的记录是 196 项测试、8 项打包后的冒烟测试，失败数为 0。空结果继续 fallback、超时取消、`race` 的取消与记录顺序、熔断配置和缓存命中都有相应的用例。最后用 `npm pack` 打出来的包启动 CLI 和 MCP Server，检查多凭据路由能不能被 MCP 读到。

---

## 4. 同一家服务配两份凭据

假设我给 Tavily 配了一个常用 Key 和一个备用 Key，后面才是 Gemini 和 DuckDuckGo。v0.4.0 把 Provider 和凭据组合成路由，顺序可以这样排。

```text
tavily.default
tavily.backup-2
gemini.default
duckduckgo
```

### 4.1 换凭据，还是换服务

如果 `tavily.default` 限流，下一条恰好还是 Tavily，[顺序执行的代码](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/resilience/fallback-chain.ts#L290-L305)会跳过当前凭据剩下的重试，走到 `tavily.backup-2`。等走到 `gemini.default`，才算换了搜索服务。

走到备用路由，未必就发出了第二个请求。按默认配置，两把 Key 共用 Tavily 的熔断器。[Tavily 报的 429](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/providers/tavily.ts#L69-L76) 也记一次失败。要是这次刚好碰到熔断阈值，下一条路由会被拦下来，`attempts` 里记的是 `circuit_open`。

| 本次尝试 | v0.4.0 顺序模式的处理 |
| :-- | :-- |
| `rate_limited` | 下一条路由属于同一家时，直接换凭据。否则按错误标志和剩余次数判断是否重试 |
| `auth_failed` | 不可重试时走下一条路由 |
| 网络错误、服务端错误或超时 | 可重试且还有次数时先退避，否则继续下一条。收到 `AbortError` 的尝试记作 `aborted` |
| `no_results` | 不在原路由重试，继续下一条 |
| 用户取消 | 把取消信号传给请求和退避计时器 |

这里“下一条”很重要。按上面的顺序，第一条路由即使返回空结果，第二条也还是 Tavily。备用凭据按顺序接替，平时不轮询分摊请求。团队共用工作区、换 Key，也可以单独启停某一条路由。

v0.4.0 没做按健康度加权、完整的用量与成本统计，也没有云端凭据管理、Web UI 和通用的 telemetry hooks。哪些值得做，我打算先用一阵子再说。

### 4.2 安装与配置备查

v0.3.0 的 `rws setup` 选完一家、填完一个 Key 就结束了。v0.4.0 可以接着加。

```text
添加 Provider
→ 添加凭据
→ 继续添加同 Provider 凭据
→ 添加其他 Provider
→ 查看和调整路由
→ 完成配置
→ 检测 Agent Host
```

要试文中这版，可以指定版本号。

```bash
npm install --global reliable-web-search@0.4.0
rws setup
```

macOS 或 Linux 的全局目录如果没写权限，可以装到自己的目录。

```bash
npm install --global \
  --prefix "$HOME/.local" \
  reliable-web-search@0.4.0
```

再把这个目录下的 `bin` 加到 `PATH`。

```bash
export PATH="$HOME/.local/bin:$PATH"
```

最后确认路由顺序，向导会检测 OpenClaw、Codex 和 Claude Code。通用 MCP 客户端手动配置。

### 4.3 凭据、路由与诊断

下面是单条命令的例子，按需选用。确认删除凭据时，关联路由也会一起移除。v0.4.0 的 [CLI](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/cli.ts) 读 `--label` 和 `--before` 时要拿到字符串，这里用等号传值。

```bash
rws credentials list
rws credentials add tavily --label=backup
rws credentials disable tavily.backup
rws credentials enable tavily.backup
rws credentials remove tavily.backup
```

[`credentials add`](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/config/management.ts#L50-L96) 只保存凭据，不会在 `config.json` 里建一条同名路由。移动路由得用已经配好的路由 ID，比如前面的 `tavily.backup-2`。

```bash
rws routes list
rws routes move tavily.backup-2 --before=gemini.default
rws routes disable tavily.backup-2
rws routes enable tavily.backup-2
```

不带 `--live` 的 `doctor` 检查配置、凭据引用、路由和宿主。下面后两条会发真实请求，可能消耗额度。

```bash
rws doctor
rws doctor --live
rws doctor --live --all-credentials
```

`doctor --live` 先跑一次 `test` 查询。加上 `--all-credentials` 会警告用量，再遍历启用的路由，逐条发起 `health` 查询。这里有个容易漏看的细节。[诊断代码](https://github.com/leecdiang/reliable-web-search/blob/v0.4.0/src/cli.ts)把结果标成 `Live: 路由名`，调用时传给 SDK 的却是 `providers: [route.providerId]`。

拿上面两条 Tavily 路由来说，两次传进去的都是 `tavily`。它们可能用到同一份凭据，甚至第二次直接命中缓存。光看两个绿勾，还不知道备用 Key 能不能用。

### 4.4 环境变量临时路由

在 CI 或临时环境里可以直接传环境变量。

```bash
export TAVILY_API_KEY="..."
```

解析路由时，环境变量可以生成临时的 `tavily.env`，排在文件配置前面。与启用的本地凭据同 Key 时会去重。`rws routes list` 用 `[env]` 标记临时路由，它不写入 `config.json` 或 `credentials.json`。要去掉它，取消环境变量，别用 `credentials remove`。

### 4.5 凭据与配置分离

路由、优先级和启停状态放在 `config.json`，凭据和 API Key 放在 `credentials.json`。Unix 下凭据文件权限是 `0600`。v1 升到 v2 会先备份，损坏的文件不会自动覆盖。

宿主的 MCP 配置只需写启动命令，`AttemptRecord` 只记凭据标签。setup、doctor 和列表里显示标签或掩码，日志和诊断输出也得避免带出原始 Key。

### 4.6 MCP 工具的多宿主接入

从 v0.3.0 起，可以通过标准输入输出启动 MCP 服务。

```bash
rws mcp
```

在宿主里注册以下命令，把路径换成实际的 `rws` 路径。

```json
{
  "command": "/path/to/rws",
  "args": ["mcp"]
}
```

v0.4.0 发布时，各个宿主的接入情况如下。

| Host | 状态 |
| :-- | :-- |
| OpenClaw | Verified |
| Generic MCP | Standard MCP |
| Codex | Beta |
| Claude Code | Beta |

## 5. 同名的两个 `reliable_web_search`

新 MCP 服务单独跑通了，装回 OpenClaw，模型却先走了一遍旧的 Gemini 路径，才调到新版。

旧的 `0.1.0` 插件还在，也注册了一个 `reliable_web_search`。光看工具名，根本分不出这次调用落在哪一版。

禁用旧插件，只保留 `rws mcp`，再从 OpenClaw 里查一次，拿到了这几个字段。

```text
providerPath: ["tavily.default"]
routeId: tavily.default
status: success
credentialProfile: default
```

工具名跟原来一模一样。看到 `routeId: tavily.default`，我才知道这次走对了。

<a href="https://github.com/leecdiang/reliable-web-search/tree/main" target="_blank" class="glass-pill" rel="noopener"><i class="fab fa-github" aria-hidden="true"></i> leecdiang/reliable-web-search</a>
