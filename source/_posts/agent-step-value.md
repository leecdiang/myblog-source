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

Suppose an evaluator scores a draft at −0.2 before a retrieval and +0.1 after it. That looks like a gain of +0.3. But the first score came from the top row of this example and the second from the bottom row.

| What the evaluator sees | Before | After | Gain |
| :--- | ---: | ---: | ---: |
| State alone (direct) | −0.2 | +0.4 | +0.6 |
| State plus a generated interpretation | +0.5 | +0.1 | −0.4 |

Read across either row and the +0.3 disappears. The direct score rises by 0.6. With the interpretation attached, the score falls by 0.4. Which reward would we give the agent for that step?

## 1. Evaluation channels and intermediate rewards

Agent traces contain intermediate plans, retrievals, drafts, and revisions. Final task outcomes evaluate the run, whereas step rewards assign value to an intermediate state transition.

If we use these rewards to guide search or train a policy, changing the sign reverses the feedback. We wanted to know how often that happens when we change what the evaluator sees, and how often it happens if we simply score the same inputs again.

We use *evaluation channel* for the full configuration that produces a score. It includes the prompt, the source rules, any added view, the readout, the evaluator stack, and presentation settings.

In the second row, a separate model reads the projected state and a fixed list of candidates. It describes what the evidence supports or contradicts, where evidence is missing, and what remains ambiguous. We freeze this text, the *generated view*, and pass it to the scorer alongside the state.

We compare three input arrangements:

| Channel | What the scorer reads |
| :--- | :--- |
| Direct | The projected state, without an added view |
| Quote | The state plus a deterministic excerpt of the state |
| Generated view | The state plus a frozen interpretation produced by an external generator |

The generator gets no new observations about the task. It can still tell the scorer that the evidence supports a candidate even when the retrieved material says nothing of the kind.

## 2. ASV: measure the step within one channel

For a frozen transition, let $x^-$ be the state before the step and $x^+$ the state after it. Let $F_\rho(x)$ be the evaluator's target margin under channel $\rho$. Agent Step Value (ASV) is

$$
G^\rho = F_\rho(x^+) - F_\rho(x^-).
$$

A positive gain means the evaluator gives the target more support after the step. A negative gain means it gives less. The agent never reruns the task, so the comparison tells us how the evaluator responds to a fixed step. It cannot tell us how often the agent would have succeeded had it taken a different step.

<details>
<summary>How the target margin is computed</summary>

In our implementation, each task has three concrete candidates and a `none-of-the-above` option. We turn the candidate energies into a target-versus-rest margin. With the induced target probability $q(g)$, the margin is

$$
F = \log\frac{q(g)}{1-q(g)}.
$$

For intuition, a margin gain of +0.16 multiplies target-versus-rest odds by about 1.17. The probability change depends on where those odds started. The binary readout uses independently elicited Yes/No energies followed by an induced normalization, so its scale needs separate treatment.

</details>

{% asset_img asv-mechanics.jpg From frozen states to endpoint margins, within-channel gains, and their matched difference. Figure 4 of the paper. %}

## 3. Matched endpoints identify the channel interaction

The diagonal in the opening example changes two things at once. To isolate how the choice of channel changes the gain, we score both endpoints under both channels and subtract the gains.

$$
\begin{aligned}
\Omega &= G^{\rho_1} - G^{\rho_0} \\
&= [F_{\rho_1}(x^+) - F_{\rho_1}(x^-)] \\
&\quad - [F_{\rho_0}(x^+) - F_{\rho_0}(x^-)].
\end{aligned}
$$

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

We emphasize gain signs because they survive positive affine recalibration within a channel. If we multiply a channel's scores by a positive constant and add an offset, its gain retains its sign. Cross-channel interaction magnitudes generally do not have that invariance unless the scales are linked. Two channels can also have a nonzero interaction while both gains remain positive.

## 4. Cross-channel disagreement and repeat-scoring instability

We froze 100 PubMed tasks from one actor workflow. Each task contributed 11 transitions, covering classification, planning, retrieval, drafting, audit, revision, and finalization: 1,100 transitions in total. We kept the states and candidate contracts fixed, and used four cyclic candidate layouts to balance option-label position.

In the first round, 1,004 transitions had complete scores for both endpoints in all four layouts. We then ran two new rounds of scoring, keeping the generated views fixed. For the 975 transitions complete in both new rounds, the direct and generated-view gains disagreed in sign **48.3%** of the time. Repeating the evaluation within a channel gave a disagreement rate of **0.3%**.

| Comparison on the retry cohort | Gain-sign disagreement | 95% trajectory-bootstrap interval |
| :--- | ---: | :--- |
| Direct vs. generated view, averaged over four wave pairings | 48.3% | [45.2%, 51.5%] |
| Same-channel retries | 0.3% | [0.1%, 0.6%] |
| Paired excess | 48.0 percentage points | [44.9, 51.3] |

For 468 steps the two channels disagreed in the same direction in all four pairings. In 218 cases the direct gain was positive and the generated-view gain negative. In the other 250 the signs went the other way. Repeating the scores tells us how stable the disagreement is. It gives us no ground truth about which reward to use.

<div style="text-align:center;"><img src="/2026/10/14/agent-step-value/effect-anatomy.jpg" alt="The distribution of gain pairs and interactions helps separate widespread sign disagreement from the direction of the cohort mean. Figure 5 of the paper." style="width:72%;max-width:900px;height:auto;"></div>

<details>
<summary>Why the cohort means depend on target weighting</summary>

Under the first acquisition's empirical target mixture, the direct mean gain was +0.163 [0.102, 0.218], and the generated-view mean was -0.160 [-0.244, -0.079]. Yet the interaction median was +0.014, and 496 of 1,004 interactions were negative. The negative mean interaction came from larger negative magnitudes, rather than an overwhelming majority of negative interactions.

Changing the target weights changes the population summary. With equal weight on the four reviewed-target identities, the mean interaction remained negative at -0.213 [-0.343, -0.090], but the direct gain was +0.004 [-0.044, 0.057]. That weighting does not support a strict positive-to-negative mean reversal. The 48.3% versus 0.3% comparison is the main finding; the opposite cohort means need their weighting condition attached.

</details>

## 5. Retrieval: locate the channel difference

When the agent retrieves a document, both the state and the text interpreting that state can change. What happens if we show the scorer the new state with the old interpretation?

We paired each state with each view. This lets us change the state first and then the view, or change the view first and then the state. Averaging the contributions over both orders gives a symmetric allocation. On the 91 trajectories with all four scores, the state accounted for +0.224 [−0.029, 0.473] and the generated view for −0.915.

{% asset_img retrieval-decomposition.jpg The symmetric retrieval face separates state and generated-view allocations. Allocation uses 91 complete trajectories; comparisons requiring the direct path use 88. Figure 2 of the paper. %}

We then held prompt structure fixed and changed only the view field. Under the shared template with neutral authority, the mean quote gain was +0.903 [0.443, 1.360], and the generated-view gain was -0.403 [-0.712, -0.104]. The generated-minus-quote interaction was -1.306 [-1.822, -0.797].

Quote and empty views also produced different responses, so deterministic excerpts are not equivalent to state-only presentation. The additional negative interaction under generated views nevertheless persisted with prompt structure fixed, limiting a template-only explanation.

## 6. Directional checks across observed instruments

We repeated the matched state-by-view comparison at three observed configurations to assess whether the retrieval contrast depended on the scoring instrument:

| Configuration | Readout | Evaluator stack | Mean quote/generated gain signs |
| :--- | :--- | :--- | :--- |
| A | Joint option-label probabilities | DeepSeek | Positive / negative |
| B | Candidate-wise Yes/No energies | DeepSeek | Positive / negative |
| C | Candidate-wise Yes/No energies | GPT-4o | Positive / negative |

All 100 trajectories were complete across four matched acquisition waves. Under the empirical target mixture, the mean quote gain was positive and the generated-view gain negative at every observed configuration, with each gain interval separated from zero.

<details>
<summary>What the three configurations do and do not establish</summary>

The three checks use native operational scales. The generated-minus-quote interactions were -1.305, -0.882, and -8.278 respectively, but those numbers should not be read as a ranking of effect strength across instruments. Joint and binary readouts implement different response functionals.

We did not observe the joint-readout/GPT-4o configuration. The bridge checks direction at three vertices; it does not identify a full readout-by-stack interaction. Equal-target weighting also leaves the three-vertex sign conjunction unresolved.

</details>

{% asset_img matched-bridge-results.jpg Panel A shows the three observed sign checks on separate native scales. Panel B shows the matched source-contract follow-up on artifact-bearing retrievals. Figure 3 of the paper. %}

<details>
<summary>A separate check against stored task success</summary>

Quote-channel post-retrieval margins ranked stored task success better than generated-view margins in all three configurations. The paired AUC advantages were +0.169, +0.165, and +0.267. The quote AUC intervals include or touch 0.5, so this supports a relative ranking advantage over the generated view, rather than strong standalone prediction of success.

</details>

## 7. A source restriction tests the inflated baseline

The proposed mechanism concerns baseline inflation: generated text may increase the before-state margin even before retrieved evidence is available. Because gain subtracts that margin from the after-state response, this inflation can produce a negative retrieval gain.

We tested this explanation in a separate matched follow-up. Both generators had a 512-token cap. One used the baseline contract without an explicit source-only clause; the other began with a restriction to information explicitly present inside `<EVIDENCE>`, and required absent support or contradiction to be marked as missing.

Before retrieval, none of the 100 states contained a retrieved artifact. A deterministic parser flagged claims of support for at least one concrete candidate in 97 of 100 baseline views and in 0 of 100 source-only views.

For the 65 retrieval transitions that acquired an evidence artifact, the matched gains were:

| View | Mean gain | 95% trajectory-bootstrap interval |
| :--- | ---: | :--- |
| Baseline generated view, 512 tokens | -1.915 | [-2.531, -1.322] |
| Source-only generated view, 512 tokens | +3.894 | [2.706, 5.008] |
| Quote | +1.453 | [0.793, 2.080] |

The paired source-only shift was +5.809 [4.729, 6.902]. In the 35 transitions that acquired no artifact, the shift was -0.340 [-0.987, 0.284], without a corresponding positive result. Across all 100 retrievals, source-only generation lowered the mean before margin more than the mean after margin. Together, these observations support the inflated-baseline explanation in this matched setting.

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

For the 65 retrievals that yielded an artifact, the source-only and quote channels now agreed on the sign of the mean gain. Their means still differed by 2.441 margin units.

## 8. Implications for auditing step rewards

A new evaluator or process-reward configuration can be audited through the following matched procedure:

1. Freeze the before and after states, the candidates, and any generated views.
2. Score both endpoints within each declared channel. Compute each gain before comparing channels.
3. Repeat scoring with those inputs fixed to measure retry instability.
4. If the channel gap exceeds that instability, hold the template fixed and test the view or source rules.
5. Score the same transitions again under the revised configuration before pooling or reusing its rewards.

Try averaging the two gains in the opening example. Equal weights give +0.1. Give the generated view three quarters of the weight and the reward drops to −0.15. Nothing about the retrieval changed.

<details>
<summary>Additional controls: length and authority instructions</summary>

Our buffered-scoring controls further show why interventions need matched comparisons. Own views differed from length-matched donor views by -4.080 [-5.060, -3.104], which is inconsistent with a simple length-only account. An evidence-primary instruction shifted gain positively by +2.272 in that control suite, yet its contrast was -0.243 in the separate matched cube. Those experiments used different templates, cohorts, and reference conditions; their authority effects estimate different quantities.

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
