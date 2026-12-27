---
lang: en
title: "Agent Step Value: When the evaluator changes the value of a step"
date: 2026-10-14 15:26:00
categories:
  - Silicon & Circuits
  - AI Research
etoc: true
toc:
  number: false
tags:
  - Agent Step Value
  - LLM Agents
  - Evaluation
  - EMNLP 2026
  - REALM
description: "A step can earn opposite rewards depending on what the evaluator sees. We measured how often that happened in 100 PubMed tasks and compared it with ordinary scoring noise."
keywords: Agent Step Value, ASV, process rewards, evaluation channels, REALM, EMNLP 2026
mathjax: true
---

<div class="asv-paper-panel">
<div class="asv-paper-meta"><span>RESEARCH PAPER</span><span>arXiv:2607.04419 · v5 · DOI 10.48550/arXiv.2607.04419</span></div>
<div class="asv-paper-preview"><a href="https://arxiv.org/abs/2607.04419v5" target="_blank" rel="noopener"><img src="/2026/10/14/agent-step-value/paper-title.jpg" alt="Agent Step Value: paper title, authors, and affiliations."></a></div>
<div class="asv-paper-footer"><span>REALM Workshop · EMNLP 2026 · Poster<br>Chengzhan Li · Co-first author</span><a class="glass-pill" href="https://arxiv.org/abs/2607.04419v5" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> Read on arXiv</a></div>
</div>

Suppose an evaluator scores an agent’s state at −0.2 before retrieval and +0.1 after it. That looks like a gain of +0.3. But the first score came from the top row of this example and the second from the bottom row.

| What the evaluator sees | Before | After | Gain |
| :--- | ---: | ---: | ---: |
| State alone (direct) | −0.2 | +0.4 | +0.6 |
| State plus a generated interpretation | +0.5 | +0.1 | −0.4 |

Read across either row and the +0.3 disappears. The direct score rises by 0.6. With the interpretation attached, the score falls by 0.4. Which reward would we give the agent for that step?

## 1. Evaluation channels and intermediate rewards

Agent traces contain intermediate plans, retrievals, drafts, and revisions. Final task outcomes evaluate the run, whereas step rewards assign value to an intermediate state transition.

If we use these rewards to guide search or train a policy, changing the sign reverses the feedback. We wanted to know how often that happens when we change what the evaluator sees, and how often it happens if we simply score the same inputs again.

We use *evaluation channel* for the full configuration that produces a score. It includes the prompt, the source rules, any added view, the readout, the evaluator stack, and presentation settings.

We give the evaluator the question, a fixed list of candidate answers, and a redacted JSON snapshot of the agent’s state. We remove the fields that identify the reviewed target, give the final score, or reveal whether the run succeeded. The snapshot after the step includes what the agent observed.

In the second row, a separate model reads the same input. It describes what the evidence supports or contradicts, where evidence is missing, and what remains ambiguous. We freeze this text, the *generated view*, and pass it to the scorer alongside the state.

We compare three input arrangements:

| Channel | What the scorer reads |
| :--- | :--- |
| Direct | The redacted state, without an added view |
| Quote | The state plus a deterministic excerpt of the state |
| Generated view | The state plus a frozen interpretation produced by an external generator |

The generator gets no new observations about the task. It can still tell the scorer that the evidence supports a candidate even when the retrieved material says nothing of the kind.

## 2. ASV: measure the step within one channel

For a frozen transition, let $x^-$ be the state before the step and $x^+$ the state after it. Let $F_\rho(x)$ be the evaluator's target margin under channel $\rho$. Agent Step Value (ASV) is

$$
G^\rho = F_\rho(x^+) - F_\rho(x^-).
$$

A positive gain means the evaluator gives the target more support after the step. A negative gain means it gives less. We rescore the same two snapshots without rerunning the agent. To measure how often the agent would have succeeded with a different step, we would need a different experiment.

<details>
<summary>How the target margin is computed</summary>

Each task has three concrete answers and a `none-of-the-above` option. We apply a softmax to the four candidate scores (energies). If $g$ is the reviewed target and $q(g)$ its resulting probability, its margin over the other three options is

$$
F = \log\frac{q(g)}{1-q(g)}.
$$

For intuition, a margin gain of +0.16 multiplies target-versus-rest odds by about 1.17. The probability change depends on where those odds started.

In the joint readout we use the log probabilities of the four option labels. In the binary readout we ask about each candidate separately and subtract the log probability of No from that of Yes. We can normalize those four differences in the same way, but the evaluator never had to choose among all four candidates at once.

</details>

{% asset_img asv-mechanics.jpg From frozen states to endpoint margins, within-channel gains, and their matched difference. Figure 4 of the paper. %}

## 3. Matched endpoints identify the channel interaction

The diagonal in the opening example changes two things at once. To isolate how the choice of channel changes the gain, we score both endpoints under both channels and subtract the gains.

{% raw %}<div>$$
\begin{aligned}
\Omega &amp;= G^{\rho_1} - G^{\rho_0} \\
&amp;= [F_{\rho_1}(x^+) - F_{\rho_1}(x^-)] \\
&amp;\quad - [F_{\rho_0}(x^+) - F_{\rho_0}(x^-)].
\end{aligned}
$$</div>{% endraw %}

Any constant offset within a channel cancels in the first subtraction. With the direct channel as the reference, the interaction in our example is −0.4 − (+0.6) = −1.0. Leave out any of the four scores and we need an extra assumption to compute it.

{% raw %}
<div class="asv-diagram">
<div class="v-figure v-chart-scroll">
<div class="v-chart-viewport" tabindex="0" role="region" aria-label="Illustrative before and after margins">
<svg viewBox="0 0 740 256" role="img" aria-label="Direct margin rises from −0.2 to +0.4. Generated-view margin falls from +0.5 to +0.1."><g fill="none" stroke="var(--text-muted)"><path d="M190 203H670M190 198v10M270 198v10M350 38v170M430 198v10M510 198v10M590 198v10M670 198v10"/></g><g class="v-ink" font-size="17"><text x="12" y="63">Direct</text><text x="12" y="154">Generated view</text><g text-anchor="middle"><text x="190" y="230">−0.4</text><text x="270" y="230">−0.2</text><text x="350" y="230">0</text><text x="430" y="230">+0.2</text><text x="510" y="230">+0.4</text><text x="590" y="230">+0.6</text><text x="670" y="230">+0.8</text><text x="390" y="36">+0.6</text><text x="470" y="129">−0.4</text></g></g><g stroke="var(--chart-blue)" stroke-width="4" fill="none"><circle cx="270" cy="57" r="5"/><path d="M275 57H510l-13 -9m13 9-13 9"/></g><g stroke="var(--chart-red)" stroke-width="4" fill="none"><circle cx="550" cy="148" r="5"/><path d="M545 148H390l13 -9m-13 9 13 9"/></g><text class="v-sub" x="190" y="186" font-size="15">Target margin</text></svg>
</div>
<p class="v-caption">Each arrow starts at the margin before the step and ends at the margin after it. These are the illustrative scores from the opening table.</p>
</div>
</div>
{% endraw %}

{% asset_img asv-pipeline.jpg The audit design: freeze the transition, replay both channels, complete the four-corner face, and check the observed readout/evaluator configurations. Figure 1 of the paper. %}

Why focus on signs? Multiply the scores in one row by any positive constant and add a fixed offset. The gain keeps its sign, even if the size of the interaction changes. A nonzero interaction alone tells us little about the direction of the feedback. Both gains could be positive.

## 4. Cross-channel disagreement and repeat-scoring instability

We froze 100 PubMed question-answering traces from one agent workflow. Each trace contributed 11 steps covering classification, planning, retrieval, drafting, audit, revision, and finalization. That gave us 1,100 transitions. We rotated the four candidates through all four label positions. We aligned the scores by candidate and averaged over positions before computing the margin.

In the first round, 1,004 transitions had complete scores for both endpoints in all four layouts. How many of the sign changes would we see just by asking the same evaluator twice?

We ran two more scoring rounds, or waves, keeping the generated views fixed. For each of the 975 transitions complete in both waves, we could pair either direct gain with either generated-view gain. That gave us four cross-channel comparisons per step. The signs disagreed **48.3%** of the time. Comparing the two direct gains with each other and the two generated-view gains with each other gave **0.3%**.

| Comparison on the retry cohort | Gain-sign disagreement | 95% trajectory-bootstrap interval |
| :--- | ---: | :--- |
| Direct vs. generated view, averaged over four wave pairings | 48.3% | [45.2%, 51.5%] |
| Same-channel retries | 0.3% | [0.1%, 0.6%] |
| Paired excess | 48.0 percentage points | [44.9, 51.3] |

For 468 steps the two channels disagreed in the same direction in all four pairings. In 218 cases the direct gain was positive and the generated-view gain negative. In the other 250 the signs went the other way. Repeating the scores tells us how stable the disagreement is. It gives us no ground truth about which reward to use.

The scatterplot goes back to the **first round**. Its orange dots and blue triangles mark the 507 of 1,004 steps with opposite signs in that round.

<div style="text-align:center;"><img src="/2026/10/14/agent-step-value/effect-anatomy.jpg" alt="The distribution of gain pairs and interactions helps separate widespread sign disagreement from the direction of the cohort mean. Figure 5 of the paper." style="width:72%;max-width:900px;height:auto;"></div>

<details>
<summary>Why the cohort means depend on target weighting</summary>

When we gave each of those 1,004 steps equal weight, the mean direct gain was +0.163 [0.102, 0.218] and the mean generated-view gain was −0.160 [−0.244, −0.079]. The mean interaction was negative because the negative differences tended to be larger. Only 496 of the 1,004 interactions were negative, and the median was +0.014.

Now give each of the four reviewed-target identities equal weight. The mean interaction stays negative at −0.213 [−0.343, −0.090], but the direct gain is +0.004 [−0.044, 0.057]. That interval spans zero, so we lose the evidence for a positive direct mean.

</details>

## 5. Retrieval: locate the channel difference

When the agent retrieves a document, both the state and the text interpreting that state can change. What happens if we show the scorer the new state with the old interpretation?

We paired each state with each view. This lets us change the state first and then the view, or change the view first and then the state. Averaging the contributions over both orders gives a symmetric allocation. On the 91 trajectories with all four scores, the state accounted for +0.224 [−0.029, 0.473] and the generated view for −0.915.

{% asset_img retrieval-decomposition.jpg The symmetric retrieval face separates state and generated-view allocations. Allocation uses 91 complete trajectories; comparisons requiring the direct path use 88. Figure 2 of the paper. %}

Could the prompt template alone explain the difference? We held the template fixed and changed only the view field. The prompt gave neither the original state nor the view priority. The mean quote gain was +0.903 [0.443, 1.360], and the generated-view gain was −0.403 [−0.712, −0.104]. The generated-minus-quote interaction was −1.306 [−1.822, −0.797].

The mean gain fell when we added a verbatim excerpt to the empty view field. It fell again when we replaced the excerpt with the generated interpretation.

## 6. Directional checks across observed instruments

We then changed how we asked the evaluator to score the candidates (A to B), and finally which model served as evaluator (B to C).

| Configuration | Readout | Evaluator stack | Mean quote/generated gain signs |
| :--- | :--- | :--- | :--- |
| A | Joint option-label probabilities | DeepSeek | Positive / negative |
| B | Candidate-wise Yes/No energies | DeepSeek | Positive / negative |
| C | Candidate-wise Yes/No energies | GPT-4o | Positive / negative |

All 100 trajectories were complete across four matched acquisition waves. Under the empirical target mixture, the mean quote gain was positive and the generated-view gain negative at every observed configuration, with each gain interval separated from zero.

<details>
<summary>What the three configurations do and do not establish</summary>

The generated-minus-quote interactions were −1.305, −0.882, and −8.278 for A, B, and C. The largest absolute value belongs to C, but we have no common unit across the three scales. We can compare the signs without ranking the instruments by magnitude.

The joint readout on GPT-4o is missing. Without that fourth configuration we cannot tell whether switching readouts has the same effect on both models. If we weight each target equally, the data no longer resolve the sign pattern across all three configurations.

</details>

{% asset_img matched-bridge-results.jpg Panel A shows the three observed sign checks on separate native scales. Panel B shows the matched source-contract follow-up on artifact-bearing retrievals. Figure 3 of the paper. %}

<details>
<summary>A separate check against stored task success</summary>

We also asked whether the margin after retrieval ranked successful runs above unsuccessful ones. We used the outcome recorded before replay. That outcome already depends on how well the evidence supports the final claims, which limits its use as an independent check of step quality.

The quote channel ranked the runs better than the generated view in all three configurations. Its paired advantages in area under the ROC curve (AUC) were +0.169, +0.165, and +0.267. Even so, the intervals for the quote channel’s own AUC all include or touch 0.5, the chance level.

</details>

## 7. A source restriction tests the inflated baseline

Suppose the generated text claims support for a candidate before the agent has retrieved any evidence. If the evaluator credits that claim, the starting margin rises. Subtract that higher baseline from the same final margin and the retrieval gain shrinks. It can even turn negative.

In a separate follow-up we used the same DeepSeek generator and a 512-token cap in both conditions. One condition used the baseline prompt. In the other, we added instructions to use only information explicitly present inside `<EVIDENCE>` and to mark absent support or contradiction as missing.

Before retrieval, none of the 100 states contained a retrieved artifact. A deterministic parser flagged claims of support for at least one concrete candidate in 97 of 100 baseline views and in 0 of 100 source-only views.

For the 65 retrieval transitions that acquired an evidence artifact, the matched gains were:

| View | Mean gain | 95% trajectory-bootstrap interval |
| :--- | ---: | :--- |
| Baseline generated view, 512 tokens | -1.915 | [-2.531, -1.322] |
| Source-only generated view, 512 tokens | +3.894 | [2.706, 5.008] |
| Quote | +1.453 | [0.793, 2.080] |

Subtracting the baseline gain from the source-only gain gives a paired shift of +5.809 [4.729, 6.902]. In the 35 transitions that acquired no artifact, the shift was −0.340 [−0.987, 0.284]. Across all 100 retrievals, the source restriction lowered the mean margin more before retrieval than after it, just as the inflated-baseline explanation predicts.

How far can we take that explanation? We changed several source rules together at 512 tokens. We did not audit support claims in the original 128-token views or validate the parser against human annotations. Retrieval outcomes determined which cases fell into each group.

<div class="asv-diagram asv-evidence">

{% mermaid %}
%%{init: {"flowchart": {"htmlLabels": false, "nodeSpacing": 18, "rankSpacing": 24}, "themeVariables": {"fontSize": "14px"}}}%%
flowchart TD
  A["Frozen steps: signs disagree"] -->|repeat scoring| B["Channel gap exceeds retry noise"]
  B -->|cross state and view| C["Retrieval: locate the view effect"]
  C -->|vary instrument| D["Check three instruments"]
  D -->|restrict sources| E["512-token source-only follow-up"]
{% endmermaid %}

</div>

For the 65 retrievals that yielded an artifact, the source-only and quote channels now agreed on the sign of the mean gain. The table still puts their means 3.894 − 1.453 = 2.441 margin units apart.

## 8. Implications for auditing step rewards

For a new evaluator or process-reward model, we would run the audit in this order.

1. Freeze the before and after states, the candidates, and any generated views.
2. Score both endpoints within each declared channel. Compute each gain before comparing channels.
3. Repeat scoring with those inputs fixed to measure retry instability.
4. If the channel gap exceeds that instability, hold the template fixed and test the view or source rules.
5. Score the same transitions again under the revised configuration before pooling or reusing its rewards.

Try averaging the two gains in the opening example. Equal weights give +0.1. Give the generated view three quarters of the weight and the reward drops to −0.15. Nothing about the retrieval changed.

<details>
<summary>Additional controls: length and authority instructions</summary>

Could the length of the extra text explain the effect? For each retrieval in this control, we borrowed a pair of views from another trace in the same task family, choosing the closest combined word count. Even with lengths matched, the mean difference in gain (own views minus borrowed views) was −4.080 [−5.060, −3.104].

We also tried telling the evaluator to trust the evidence over the added view. In the original control, the shift from the own-view baseline was +2.272. With the shared template in Section 5, the shift from neutral instructions was −0.243. The reference prompts and cohorts differ, so these two comparisons answer different questions.

</details>

A scalar judge or process-reward model can supply the endpoint scores directly. Before averaging over prompts, check how many steps would receive opposite feedback if you changed the prompt weights.

## 9. Paper and presentation

<div class="asv-paper-links" aria-label="Paper formats">
<a class="glass-pill" href="https://arxiv.org/abs/2607.04419v5" target="_blank" rel="noopener"><i class="fas fa-file-alt" aria-hidden="true"></i> arXiv · v5</a>
<a class="glass-pill" href="https://arxiv.org/pdf/2607.04419v5" target="_blank" rel="noopener"><i class="fas fa-file-pdf" aria-hidden="true"></i> Read PDF</a>
<a class="glass-pill" href="https://arxiv.org/html/2607.04419v5" target="_blank" rel="noopener"><i class="fas fa-code" aria-hidden="true"></i> Read HTML</a>
</div>

The four-and-a-half-minute workshop recording walks through the audit and retrieval experiments. The five numbered paper figures are reproduced above. The arrow diagram uses the example from the slides.

<video controls preload="none" playsinline width="967" height="544" poster="/2026/10/14/agent-step-value/talk-poster.jpg" style="width:100%;height:auto;aspect-ratio:967/544;border-radius:12px;">
  <source src="/2026/10/14/agent-step-value/asv-realm-2026-talk-web.mp4" type="video/mp4">
  Your browser does not support embedded video. <a href="/2026/10/14/agent-step-value/asv-realm-2026-talk-web.mp4">Download the presentation recording.</a>
</video>
