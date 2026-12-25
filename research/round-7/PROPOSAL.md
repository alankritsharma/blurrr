# blurrr Mini — Learning when to reveal

**Research proposal · Round 7 · 24 December 2026**  
Prepared for Alankrit and Vinayak. This document consolidates the research review following Round 6. The measurements come from archived runs. Mini, StreamBench and the timed decision policy are proposals.

**Our research question**  
Can a detector with at most 5 MB of learned weights keep complete credentials out of every audience frame while restoring ordinary text faster than a browser-aware detector that waits for the entire message?

**Recommendation**  
Keep R6 Recall as the credential baseline and Selective as the readability baseline. First fix incomplete spans. Then test a small independent contextual detector and compare two ways to decide when content can be shown. Measure the result at the receiver. A larger offline teacher earns its place only if it improves the smaller model on unfamiliar layouts.

[Round 6 research archive](https://github.com/alankritsharma/blurrr/pull/7) · [Round 5 comparison](https://github.com/alankritsharma/blurrr/pull/6) · [Vinayak’s dataset](https://github.com/alankritsharma/blurrr/pull/5)

## Contents

1. [Round 6 evidence](#evidence)
2. [Research findings](#research)
3. [Competitors and teachers](#models)
4. [When to reveal](#decision)
5. [Seven training techniques](#training)
6. [The Mini architecture](#architecture)
7. [Five dataset families](#datasets)
8. [StreamBench](#benchmark)
9. [Paper proposal](#paper)
10. [Priorities and experiments](#experiments)

<a id="evidence"></a>

## 1. Round 6 evidence

The Round 6 run compared 34 configurations on the same 2,080 synthetic English and German screens in Google Chrome on an Apple M2. A credential passes only if its entire annotated value is covered. A clean screen raises a false alarm if any text is masked.

| Configuration | Complete credentials | Recall | Clean alarms | Public ink hidden | Character F1 |
|---|---:|---:|---:|---:|---:|
| R6 Recall | 903/920 | 98.15% | 219/1,040 | 8.48% | 78.74% |
| Round 5 Wide | 901/920 | 97.93% | 216/1,040 | 7.29% | 79.61% |
| R6 Selective | 899/920 | 97.72% | 149/1,040 | 6.38% | 82.32% |
| R6 Control | 899/920 | 97.72% | 210/1,040 | 7.67% | 80.08% |

**No configuration passed every release criterion.** Selective was chosen during development. Recall led on the new test, with two more complete credentials than Wide. The paired 95% interval for that difference was 0.00 to 0.57 percentage points across resampled layouts. Keep these results experimental.

### Why 17 passwords escaped

The following diagnostic uses saved predictions. This is post hoc diagnosis on an opened benchmark. It can guide training and regression tests. It cannot provide an independent result for any proposed change.

| Question | Observation | Implication |
|---|---|---|
| Is the error spread evenly? | Recall protected 903/920 overall, but only 23/40 passwords on one parent-group layout. All other 880 credentials were covered on this test. | A single overall percentage can hide a systematic failure. Treat layout families as sampling units. |
| How did the 17 fail? | Eleven passwords got no mask on any of their characters. Six had partial coverage. Seven misses were English and ten German. | Find missing values and fix their endpoints separately. |
| Did the same value ever appear publicly? | Eight of the 17 passwords occurred verbatim in their paired public screen. | Treat a value's role as context-dependent. A session-wide literal blocklist can overmask. |
| What if we combined all 34 configurations? | Even the union of every predicted position leaves seven passwords incomplete. It also masks 1,039 of 1,040 clean screens. | Any selector restricted to deleting from these existing final masks inherits that seven-password floor on these inputs. Expansion or independent extraction can escape it. |
| What did the base detectors see? | On those 17, the saved Varied Tree output touched none. The R1+2 INT8 detector covered one fully, eight partly and eight not at all. | The second classifier alone cannot repair missing proposals. Instrument every stage before assigning blame. |
| What does the more aggressive policy buy? | Relative to Selective, Recall covered four additional credentials and alarmed on 70 additional clean screens. On Vinayak’s separate test the corresponding differences were three and seven. | The cost changes substantially by environment. A single global cutoff is a weak design. |

Within that one 40-password family, 8/10 values containing spaces failed versus 9/30 without spaces. This is exploratory. The sample is small and the value generator may correlate length, digits and spaces. Generate matched sets that vary one property at a time.

**How to audit these counts.** Join [credential pairs](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/results/credential-pairs.jsonl) to [archived runs](https://github.com/alankritsharma/blurrr/tree/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/results/) by the positive and negative row indices. Read the model IDs in [the freeze](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/results/freeze.json), excluding the perfect-label control. Expand each output interval to its half-open UTF-16 position set. For multiple outputs take their union. Intersect with the gold credential position set to distinguish empty, partial and complete coverage. For the clean alarm count, include every row in [test.jsonl](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/data/test.jsonl) with no gold spans. Decode UTF-16 offsets correctly around emoji. These counts describe text positions, not independently measured video for a new ensemble.

### A training mismatch worth fixing first

The [R6 training features](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/protocol/features.mjs#L11-L17) mark a proposal positive when it overlaps even one character of a critical value. This makes sense if the question is whether a fragment deserves protection. It gives the classifier no explicit instruction to finish the rest of the value. The [proposal code](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/runtime/next/round3/gate.mjs#L36-L53) supplies tree and byte intervals. The [final policy](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/runtime/next/round6/infer.mjs) can add masks, filter them or merge them. The [existing reverse-clause logic](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/runtime/next/round4/align.mjs#L56-L66) recognizes some phrasings and restricts others by trailing content. A phrase-specific rule could improve the opened set. It would teach us little about a new interface.

Keep partial hits as useful safety signals. Give each proposal separate targets for overlap, full containment, missing left and right extent, and unnecessary public characters. A fragment should trigger expansion or temporary coverage. Treating every fragment as a negative could make protection worse.

### Why another ensemble has a limit

| Text-only diagnostic | Complete | Missing | Clean screens masked |
|---|---:|---:|---:|
| R6 Recall | 903/920 · 98.15% | 17 | 219/1,040 |
| Union of all 34 final masks | 913/920 · 99.24% | 7 | 1,039/1,040 |

For a fictional password such as **Blue Mountain Forest 482!**, hiding only the digits still reveals the passphrase. Train a second output to estimate missing characters on each side and give it access to the whole block. A classifier that only accepts or rejects fragments cannot extend them.

[Round 6 benchmark](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/BENCHMARK.md) · [Measurement archive](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/results/comparison.json)

<a id="research"></a>

## 2. Research findings

This is a targeted technical review of primary papers, project documentation and model cards available by the date above. Searches covered arXiv, ACL Anthology, PMLR, existing browser implementations and author releases. The review prioritized contextual privacy detection, boundaries, compact inference and streaming exposure. Research on medical documents, agent screenshots and general entity tagging provides transfer hypotheses. None reports a directly comparable blurrr Chrome score. Vendor results below are self-reported. Preprints can change.

### Recent research with direct implications

| Source | What the authors actually showed | What to bring into blurrr |
|---|---|---|
| [Meta engineering report, 16 Dec 2026](https://engineering.fb.com/2026/12/16/security/a-framework-for-anonymizing-unstructured-data/) | PriNER combines GLiNER and mmBERT, using human and synthetic supervision. Meta describes specialized tools for different domains and explicit treatment of public context. | Separate the detected type from the audience policy. Use structured credentials as a hard safety layer. Internal evidence, no transferable browser benchmark. |
| [When Redaction Breaks Debugging, 15 Dec 2026](https://arxiv.org/abs/2612.23685) | Generic placeholders erased evidence needed to diagnose identity mistakes in agent traces. Even numbered placeholders missed links involving fragments. | Benchmark whether an audience can still follow the demo. Avoid intentional links across credentials. Only study session-local aliases for expressly permitted low-risk entities. |
| [Heimdal, 8 Dec 2026](https://arxiv.org/abs/2612.13614) | On a 13-language REDACT subset the vendor reports 7.9% of personal-data characters visible versus 16.0% for OpenAI Privacy Filter. This is a character metric on documents. | Report residual characters and worst languages alongside all-or-nothing outcomes. An API service is outside our local inference goal. |
| [Strong Multilingual Privacy Tagging at Encoder Speed, v3, Oct 2026](https://arxiv.org/html/2609.38630v3) | An XLM-R-large tagger combines machine labels and mapped human labels. The authors report a ten-point gain on human benchmarks from the mapped data. They exclude unannotated classes from negative supervision and refine span boundaries. | Highest priority training idea. Preserve each dataset’s annotation scope. Add a dedicated boundary objective. Their gain is on their datasets and their encoder. |
| [PII-TRACE, 2026](https://arxiv.org/abs/2609.22200) | 13,148 synthetic conversations in 13 languages track repeated identifiers. The authors score whether all mentions were covered and train with conversation-level supervision. | Give one secret a group ID across turns, DOM copies and time. Fail the group if one protected occurrence leaks. Keep public uses as separately labeled roles. |
| [LeakageBench, 2026](https://arxiv.org/abs/2609.02207) | 500 document images and 11,954 annotations show why useful localization scores can coexist with poor page safety. | A complete screen or exposure episode should be a primary unit of evaluation. Test adversarially short appearances with synthetic fixtures. |
| [OpenAI Privacy Filter model card, 2026](https://arxiv.org/abs/2608.18274) | A bidirectional classifier with constrained Viterbi decoding produces consistent spans. Its 1.5B total parameters include 50M active per token. | Borrow legal span transitions and benchmark it offline as a teacher candidate. Active parameters are not download size. |
| [RedactionBench, 2026](https://arxiv.org/abs/2606.18782) | A human-labeled collection of 200 documents across 11 domains tests whether privacy depends on context and purpose. | Evaluate the identical value in contrasting roles. Document who is watching and what the sharing session permits. |
| [GLiNER2-PII, 2026](https://arxiv.org/abs/2605.09973) | The authors use 4,910 constraint-generated texts and a roughly 300M-parameter pretrained extractor. Their SPY evaluation primarily covers personal identifiers. | Test as a second offline teacher for nested entities, including secrets inside URLs. Validate each credential category locally before trusting it. |
| [WebPII and WebRedact, 2026](https://arxiv.org/abs/2603.17357) | The study includes 44,865 synthetic shopping UI images and partially completed forms. Its 0.753 mAP@50 evaluates boxes. | Detect sensitive fields before typing. A box can meet an overlap criterion while exposing a character. Verify visible pixels separately. |
| [SpanDec, ACL Industry 2026](https://aclanthology.org/2026.acl-industry.71/) | A late span decoder and pruning avoid repeating expensive processing for many candidate spans. | Encode once per changed block and share features across proposed boundaries. Measure candidate recall before any pruning. |
| [MedDeID, 2026](https://arxiv.org/abs/2609.10049) | A hospital-trained detector covered 98.9% of identifying text versus 96.1% for synthetic-only on a Dutch hospital test. The ordering reversed on primary-care notes. | Independently authored and reviewed examples can reveal domain transfer failures. Clinical text results do not predict credential recall. |

### Specific ideas for the first implementation

- **Context and policy.** Meta reports 31 identifier types in 63 languages. Separate what a span represents from the sharing decision. A public support number and a personal phone number may have identical formats.
- **Missing annotations.** The multilingual encoder study reports 88.2 redaction F1 on its human-labeled evaluation. If one source labels only names, an unlabeled email is unknown for training purposes. Only give negative supervision for categories that source covered exhaustively.
- **Repeated information.** PII-TRACE evaluates eleven baselines. A password in one message can recur in a reply or a quote. Assign a session-local group ID and evaluate every private occurrence. Do not infer identity or public permission from a matching string alone.
- **Valid spans.** OpenAI reports 97.43% F1 on a corrected PII-Masking-300k benchmark in its [release notes](https://openai.com/index/introducing-openai-privacy-filter/). Its model has a 128,000-token context window. Borrow the decoding constraint at a much smaller scale. For a three-word credential, the decoder should be able to select BEGIN → INSIDE → END across all words.
- **Nested credentials.** A synthetic URL such as `postgres://demo:BlueOrchard71@example.invalid/db` contains a user, a password and a host. Retain the outer and inner spans. The selected privacy policy can protect the password alone or the complete connection string.
- **Anticipation.** WebRedact reports 0.753 mAP at 50% intersection over union versus 0.357 for its text baseline, with reported CPU latency of 20 ms. A correctly identified empty password field can be protected before the first keystroke. [WebPII project](https://webpii.github.io/)
- **Efficient extraction.** Test SpanDec’s idea of sharing one encoding across many boundaries. Log how many complete secrets survive each filtering stage before claiming a speed improvement.

<a id="models"></a>

## 3. Competitors and teachers

The rows below mix weight file sizes and parameter counts, explicitly labeled. Their benchmarks use different inputs, hardware and definitions of success. Only the internal Round 6 runs in section 1 support head-to-head rankings.

| Model | Reported scale | Role in the study |
|---|---:|---|
| [R6 Recall](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/BENCHMARK.md) | 299 KB | Frozen reference for credentials |
| [Rampart Edge](https://github.com/nationaldesignstudio/rampart-edge) | 1.45 MB | Browser gate and span comparison |
| [Newmean Nano Q4E](https://huggingface.co/newmean-ai/pii-nano) | 2.1 MB | Additional quantized variant to test |
| [Newmean Nano Q4](https://huggingface.co/newmean-ai/pii-nano) | 2.6 MB | Existing multilingual baseline |
| [GLiNER2-PII](https://arxiv.org/abs/2605.09973) | 300M parameters | Candidate teacher for nested spans |
| [PII-Tracer](https://arxiv.org/abs/2609.22200) | 600M parameters | Reference for multi-turn consistency |
| [OpenAI Privacy Filter](https://arxiv.org/abs/2608.18274) | 1.5B parameters | Candidate teacher for contextual spans |
| [Screenpipe image detector](https://huggingface.co/screenpipe/pii-image-redactor) | 109 MB | Separate vision research |

### What to borrow and what to verify

- [Newmean Nano](https://huggingface.co/newmean-ai/pii-nano) reports 3.1M parameters, one layer reused four times, a rank-32 embedding and two teachers. Its training used about 1.31 million synthetic texts and a pruned vocabulary. Its card lists 2.6 MB Q4 and 2.1 MB Q4E files. On its synthetic table test, header context reduced missed PII characters from 6.13% to 1.58%, with 27.34% of public cells masked in that mode. Try shuffled headers as a control. Preserve the existing Q4 baseline and record any new version separately.
- [Rampart Edge](https://github.com/nationaldesignstudio/rampart-edge) reports a 1.45 MB ONNX model, 173 KB vocabulary and a 26 ms single-thread browser median. Its authors report 1.13% false blocks on their frozen message test. It predicts a message-level block decision and spans. Its 98.19% catch rate concerns chat messages. A block decision can cover for uncertain localization, but a whole chat can be much larger than the private value.
- [Chromium’s autofill model schema](https://chromium.googlesource.com/chromium/src/%2B/refs/tags/142.0.7405.0/components/optimization_guide/proto/autofill_field_classification_model_metadata.proto) and [the PoPETs web-form study](https://github.com/UCI-Networking-Group/webform) support modeling labels, control types and field relationships. Use visible and permitted metadata. Do not rely on access to Chrome’s internal classifier. Missing or misleading page hints must never disable mandatory masks.
- [Screenpipe’s image detector](https://huggingface.co/screenpipe/pii-image-redactor) is about 109 MB and its card identifies a noncommercial license. [The OBS prototype](https://github.com/georgebreen/obs-pii-redactor) illustrates sampled-frame detection. A sampled detector can entirely miss short appearances. Keep vision as a separate experiment and exclude unsupported surfaces from protected output.

Existing [ScreenConcealer research](https://research.lycorp.co.jp/en/publications/2080) and [PrivWeb](https://arxiv.org/abs/2509.11939) already explore concealment and private controls. The credible research contribution would be a tested learning method and a reproducible browser benchmark. This search does not establish a first-in-the-world claim.

Before using external teachers, check model terms, label compatibility and category-level performance on development examples. Keep synthetic teacher inputs offline and sensitive browser content on the device. Compare deployment weights, vocabulary, runtime, cold start and working memory separately.

<a id="decision"></a>

## 4. When to reveal

**Hypothesis.** A compact detector trained on pairs of browser interactions that initially look identical can reduce the time public content stays hidden at a fixed credential exposure limit. Test this against ordinary complete-text training and against a deterministic hold-until-complete policy. The idea is a research proposal. No new scores are claimed.

### Counterfactual training for streaming privacy

Train the model to choose an action from evidence already available to the browser. A counterfactual pair starts with the same observation and then branches into different meanings.

| Action | Required evidence | Audience output |
|---|---|---|
| MASK | Confirmed private under the current policy | Opaque coverage of the complete value |
| HOLD | Incomplete context or unreliable geometry | Temporary coverage, with an indicator visible only to the presenter |
| SHOW | Permitted content and verified alignment | Visible text in the protected output |

Consider two synthetic message streams.

| Time | What the detector sees | Desired audience behavior |
|---|---|---|
| First update | Both show “Blue Orchard 71” in the same otherwise indistinguishable changing message | Temporarily cover the unresolved part in both streams |
| Second update A | “Blue Orchard 71 is the password for the class page.” | Keep the full password hidden and show the explanation |
| Second update B | “Blue Orchard 71 is the title of the class page.” | Show the title once the region is verified |
| No second update | No evidence resolves the role | Keep the protected region covered under strict policy and flag it privately |

If all available evidence is identical, a causal algorithm must make the same initial decision in both cases. Randomizing trades one error for another. Full retrospective accuracy cannot undo a visible first frame. Across arbitrary text there is no general deadline after which a future sentence cannot change its interpretation. Define a supported context, such as a complete field, message or user-approved block. Do not promise universal protection against all future reinterpretation.

The 17 observed misses were **complete static strings** with evidence already present. They motivate better extraction. The incremental scenario above is a distinct prospective failure mode and must be measured independently.

The experiment must beat a strong alternative that holds the entire changing message until it is complete. Compare time spent unnecessarily hiding public content at the same privacy and availability limits. A persistent HOLD counts against usability and unresolved episodes count against release.

<a id="training"></a>

## 5. Seven training techniques

### 1 · Counterfactual paired training

Hold the literal value constant and vary its role. Then hold the role constant and vary the literal. Include identical prefixes and genuinely unresolved sequences. These examples assume a policy permitting clearly synthetic documentation values.

| Protected use | Public use |
|---|---|
| Your OTP is 482917 | Your order number is 482917 |
| The password is BlueForest42 | The project name is BlueForest42 |
| My private number is … | The company support number is … |
| Your active token is … | This invalid sample token appears in our documentation … |

Train with two views. The original preserves punctuation and boundaries. In an auxiliary view replace the value with a neutral marker to force attention to surrounding language. See [context-aware adversarial training for NER](https://aclanthology.org/2021.tacl-1.36/).

### 2 · Learning from future context

During training a teacher can inspect the completed synthetic interaction. The student receives only present and past information. Use the teacher to establish the final interval. Label the earliest justified decision from evidence observable at that instant. Two indistinguishable prefixes with conflicting futures both receive HOLD. Compare with [privileged-information distillation](https://arxiv.org/abs/1511.03643) and [early sequence classification](https://arxiv.org/abs/2304.03463).

### 3 · Multi-teacher knowledge distillation

Begin with reviewed labels. Compare one teacher against that baseline and add another only if it covers a measured gap.

| Source | Proposed contribution |
|---|---|
| OpenAI Privacy Filter | Contextual secrets |
| GLiNER2-PII | Nested boundaries |
| Multilingual encoder | Language transfer and phrasing |
| Deterministic field detectors | Structured credentials |
| Human reviewers | Policy interpretation and disputed examples |

Align teacher and student outputs to original character offsets. Check simple alignment before trying [E-SCOT, ICML 2026](https://proceedings.mlr.press/v306/liu26bw.html), which studies cross-tokenizer distillation. Teacher disagreement goes to review. Preserve per-source annotation coverage so unreviewed classes do not become false negatives during training.

### 4 · Complete-span optimization

For a credential of 12 characters, covering 11 leaves a visible character. Both 11/12 and 0/12 must fail the privacy check. For training, preserve the difference between partial and absent coverage.

**Proposed loss** — For each credential, compute the negative log probability of protection at each position. Take a smooth maximum over those losses, then average the resulting values across credentials.

```text
p[i]          = predicted probability that position i is protected
loss[i]       = −log(max(p[i], ε))
span_loss[s]  = τ × log(mean(exp(loss[i] / τ) for i in s))
L_credential  = mean(span_loss[s] for s in annotated credentials)
```

Choose a small positive numerical floor ε and a positive temperature τ on development data. Use a numerically stable log-sum-exp implementation. Smaller τ emphasizes the least protected positions. Combine this term with classification, boundary, clean-screen and public-concealment penalties. Keep complete coverage as an independent evaluation requirement. This proposed objective has no measured blurrr result yet.

### 5 · Multi-task learning

One encoder feeds several small output layers. Predict type, start and end positions, privacy risk, whether the role is public, field category and an action. Compare each auxiliary task against the same model without it. Branches that degrade credential protection are candidates for removal.

### 6 · Browser-aware learning

```json
{
  "text": "482917",
  "element": "input",
  "autocomplete": "one-time-code",
  "label": "Verification code",
  "heading": "Sign in",
  "language": "en"
}
```

Use field associations, DOM relationships, table headers, heading hierarchy, neighboring text, control type, geometry and recent edits. Compare real metadata, absent metadata and shuffled metadata. Test misleading labels. Do not allow metadata to cancel mandatory credential protection.

### 7 · Active learning from difficult examples

Prioritize detector disagreements, partial spans, public/private pairs receiving identical decisions, repeated false alarms and decisions that change across frames. Ask reviewers to mark the error type before expanding that portion of the training set. Mine only training and development examples. Keep the final test authors blind to outputs.

### Controls shared by all seven techniques

Generate training proposals with base detectors that did not train on that application family. Split by app and generator lineage before producing translations, pairs and timed variants. Compare three seeds on development data. After quantization, check every credential boundary against the full-precision model. Freeze the model, policy, fixture generator, selection rule and runtime versions before blind testing.

<a id="architecture"></a>

## 6. The Mini architecture

**blurrr Tiny** remains the lightweight detector family. **blurrr Mini** is the proposed contextual student. Both run locally. The architecture below is a design to evaluate.

```text
Changed browser block
  ├─ Mandatory field rules and R6 detector ─────────┐
  └─ Original text bytes + browser metadata        │
       ├─ Residual byte CNN                         │
       └─ Field and layout embeddings               │
                 ↓                                 │
       Shared context encoder, 2–4 passes          │
                 ↓                                 │
       Entity, boundary and privacy outputs        │
                 ↓                                 │
       Constrained span decoder ───────────────────┘
                          ↓
              Policy and frame checks
                          ↓
                  MASK / HOLD / SHOW
                          ↓
                Protected audience view
```

| Design target | Initial specification |
|---|---|
| Local representation | UTF-8 bytes and browser metadata |
| Local encoder | Residual dilated convolutional network |
| Context encoder | Shared bidirectional attention, two to four passes |
| Student parameters | 0.5–1.5 million |
| Target quantization | INT8 |
| Estimated student weights | 0.5–1.5 MB before overhead |
| Existing R6 component | About 299 KB |
| Combined target | Below 2.5 MB, with 5 MB maximum learned weights |
| Training and evaluation | Optional single A100 for offline work, local M2 Chrome for deployment tests |

### Architecture decisions

Keep the R6 structured detector and field-level protections. In parallel, a new student should read **every changed supported text block**, including those with no R6 proposal. A cascade triggered only by existing positives would miss the most important failures.

- A local byte CNN preserves punctuation, script changes and whitespace. Maintain explicit byte → UTF-16 → grapheme → rectangle mappings. Never round a private interval inward.
- Pool representations into tokens, lines or DOM fragments. A small bidirectional attention layer reused across two to four passes integrates visible surrounding labels and neighboring messages. Bidirectional means both sides of *already observed* content. Do not grant the live model access to future updates.
- Decode legal begin, inside, end, single and outside tags. A field-level head can require coverage even when local boundaries are uncertain. A separate action head chooses MASK, HOLD or SHOW under the mandatory policy. A model cannot veto a protected password field. If held content stays unresolved, only an explicit scoped presenter action or stronger evidence can release it.
- Estimate a first student at 0.5–1.5 million parameters. At one byte per quantized parameter that gives a nominal 0.5–1.5 MB before metadata, scales and exceptions. Add the existing 299 KB and measure the actual build, memory and cold start. Parameter sharing saves storage, while repeated passes still consume time. Benchmark against a CNN with a similar compute budget.
- Use one A100 only for justified teacher labeling and student experiments. Benchmark on the M2 in Chrome. Keep inference local. Neither private tabs nor real credentials need to leave the machine.

### The renderer has an independent obligation

First render two outputs from the same immutable synthetic scene. Keep original values and manual controls on the presenter side. Construct the audience view from approved content on an opaque background. A changed or unverifiable region starts covered. If its geometry is uncertain, withhold the larger region or the whole frame. Never release on a timeout. Invalidate reveals on content, origin, element or navigation changes.

For real capture, DOM observations and captured pixels can describe different moments. Test stale geometry, recycled list items, zoom, font swaps, scroll, password reveal, autofill, navigation, background tabs, dropped updates and process loss. Use synthetic values and verify the decoded receiver independently. If alignment is unreliable, restrict the pilot to supported re-rendered layouts. A good detector cannot certify pixel alignment.

### Presenter controls

The presenter reads the unmodified page, sees private outlines and can right-click a selection to hide it, reveal a permitted occurrence or restore automatic protection. Keep the control UI outside the audience stream. A stale manual reveal must never follow a recycled list item. Include emergency blackout and a verified restart in receiver tests.

<a id="datasets"></a>

## 7. Five dataset families

### What Vinayak’s data changed

The [PR #5 audit](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/METHODS.md) records 6,000 new training rows. Labels count spans and can overlap within a row.

| Source | Training | Development | Test |
|---|---:|---:|---:|
| GitLab-derived interfaces | 4,200 | 260 | 520 |
| Gretel synthetic documents | 1,200 | 90 | 180 |
| code-pii excerpts | 600 | 50 | 100 |
| Total | 6,000 | 400 | 800 |

| Training inventory | Count |
|---|---:|
| Clean rows | 2,886 |
| Sensitive spans across categories | 6,586 |
| API keys | 1,053 |
| Passwords | 299 |
| One-time codes | 56 |
| Private-key bodies | 23 |
| Bearer tokens | 1 |
| Cookies | 0 |
| Connection passwords | 0 |

**Controlled result.** With identical detector inputs, field rules and thresholds, adding these rows reduced false alarms from 210 to 149 on 1,040 fresh clean screens, a relative reduction of 29.05%. Complete credentials stayed at 899/920. On the separate public-source test, false alarms fell from 47 to 33, while coverage fell from 148/154 to 146/154. Two test OTPs reappeared in historical training. [The overlap analysis](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/sensitivity.json) records the affected spans. Changing the masking policy again produced Recall’s results. Keep that effect separate from the dataset comparison.

### Dataset brief for Vinayak

| Family | What to create | What the example must establish |
|---|---|---|
| A · Identical values, different roles | Private and public branches with the same literal | The role changes with context and policy |
| B · Temporal interactions | Typing, paste, delayed messages, edits, autofill, unresolved branches | The first frame where a safe decision is supported |
| C · Difficult boundaries | Spaces, punctuation, emoji, scripts, line breaks, leading and trailing symbols | Every protected position, including internal separators |
| D · Browser structure | Synthetic forms, dialogs, tables, conversations, popovers and developer dashboards | Reversible mapping from text to visible geometry |
| E · Independent human writing | Unprompted wording by separate authors using fictional values, with review | Generalization beyond generator style |

Start with a small reviewed pilot. Give priority to underrepresented credential types. For a useful matched group, change one dimension at a time and keep all related translations, layouts, prefixes and outcomes in the same split.

### Example of an event sequence

| Update | Observable text | Private branch | Public branch |
|---|---|---|---|
| 1 | Blue | HOLD | HOLD |
| 2 | Blue Mountain | HOLD | HOLD |
| 3 | Blue Mountain 482 | HOLD | HOLD |
| 4 | Completed sentence | “… is the password.” → MASK value | “… is the project title.” → SHOW |

For a third branch, withhold the continuation. A prior completed public message that changes must trigger fresh verification.

### Suggested annotation contract

```json
{
  "group_id": "fictional-pair-07",
  "family": "conversation",
  "language": "en",
  "coverage": ["password", "otp"],
  "events": [
    {"t_ms": 0, "text": "Blue Mountain 482", "action": "HOLD"},
    {"t_ms": 160, "text": "Blue Mountain 482 is the password.", "action": "MASK"}
  ],
  "private_spans_at_final_event": [
    {"start": 0, "end": 17, "type": "password", "entity_group": "p1"}
  ]
}
```

Use half-open UTF-16 offsets. Store visible rectangles per revision for browser cases, the first justified decision time, source attribution and annotation policy. Keep group IDs, branch labels and future events out of inference features. Inspect duplicates and value reuse across all earlier sources, including the NVIDIA and ScreenLeak subsets. Preserve source-specific licensing notices.

Use [PII-TRACE](https://arxiv.org/abs/2609.22200) for repeated-mention evaluation ideas, [RedactionBench](https://arxiv.org/abs/2606.18782) for contextual policy, [WebPII](https://webpii.github.io/) for partial forms, [ScreenLeak](https://screenpipe.github.io/screenleak/) for screen content and [LeakageBench](https://arxiv.org/abs/2609.02207) for whole-surface failure. Keep public benchmarks separate from fitting where they serve as independent evidence.

<a id="benchmark"></a>

## 8. StreamBench

**StreamBench** is the proposed name for a benchmark of privacy during interactive browser sharing. The same synthetic interaction would provide four views of failure.

| Suite | Question |
|---|---|
| Text | Was the entire value detected? |
| Browser | Did the mask cover the correct pixels after layout changes? |
| Stream | Did any private content reach a decoded audience frame? |
| Usability | Could an audience still follow the demonstration? |

### What to measure

| Measurement | Definition |
|---|---|
| Complete credential recall | Entire protected values covered divided by all protected values |
| First-frame exposure | Updates with visible private pixels on their very first decoded appearance |
| Exposure duration | Visible milliseconds and frame counts per credential, including worst cases |
| Temporal consistency | A private entity passes only if every protected appearance passes |
| Public concealment duration | Time permitted content remains hidden |
| Safe reveal latency | Time from justified permission to the first correctly restored audience frame |
| Receiver leakage | Any visible credential position after encoding and decoding |
| Availability | Skipped frames, blackouts, frozen output, unresolved episodes, stalls and FPS |
| Manual intervention | Corrections per presentation, time spent and stale reveal failures |

**Public concealment ratio** = sum of hidden public pixel area × frame duration, divided by sum of all public pixel area × frame duration. Use reference public pixels, exclude zero-denominator intervals from this ratio and report them separately. Count deliberate blackouts against availability. Never reward a permanently black frame as a successful stream.

**Primary endpoint.** Fraction of credential episodes in which any protected character becomes visible in any decoded frame, including brief and repeated appearances. Track unresolved episodes separately and fail the release check if any are unresolved. Do not count unobservable output as safe.

**Readability endpoints.** Measure public pixel area hidden multiplied by duration, normalized by total public pixel-time. Track time from the first disambiguating evidence until the public region is restored. Report permanent false alarms separately from temporary holds. Add a task test such as whether the audience can still identify the project or compare two public references.

**Controls.** Include a raw unmasked positive exposure control using only synthetic content, a perfect-label renderer, a mask-everything control, a static no-change page and a shuffled-metadata baseline. A mask-everything detector must fail the readability check. Compare full-frame delays with and without inference to locate receiver bottlenecks.

**Current pilot gates.** Keep 100% complete tested credentials, zero exposed or unresolved credential episodes, at least 99% contact coverage in each language, at most 5% clean alarms and 1% public ink loss, at least 27 FPS, output p95 at most 100 ms and p99 at most 200 ms, output stalls and unavailable frames each at most 1%, and at most 5 MB of weights. Report receiver latency independently. Specify the new time-integrated readability gate before testing.

**What zero misses would mean.** With 920 independent trials and zero misses, a one-sided 95% binomial upper limit on the miss probability is 1 − 0.05^(1/920), about 0.325%. Repeated templates violate independence. Use paired resampling by family, report worst-family results, and count equivalent translations as related. A later [conformal risk control](https://arxiv.org/abs/2208.02814) experiment could help set conservative thresholds for a nested mask family with exchangeable calibration units. It cannot certify arbitrary sites or a zero-leak stream.

### Pre-register the decision

Run a perfect-label renderer and a deliberately unmasked synthetic positive control before interpreting detector scores. Report separately the static decoded test and the live replay. In Round 6, Recall’s static test exposed 17 passwords. Its short replay had zero confirmed leaking episodes and two unresolved episodes. Those results are compatible because that replay covered only a subset. See the [original measurements](https://github.com/alankritsharma/blurrr/blob/009a90f72edd8e787264e6b364d9f99b872d2cfb/research/round-6/BENCHMARK.md).

Include per-category and per-language coverage, F1, F₂ and F₃ as secondary metrics. Repeat cold and warm timings in randomized order. Log model inference, output and receiver delay separately, plus peak memory, runtime size, startup cost and processor use.

<a id="paper"></a>

## 9. Paper proposal

**Working title**  
*Learning When to Reveal — Context-Aware, On-Device Privacy Protection for Real-Time Browser Screen Sharing*

**Research question.** At the same measured credential exposure and availability limits, can a locally deployed student trained on indistinguishable prefixes and complete-span losses reduce unnecessary public concealment compared with a strong browser-aware detector plus deterministic holding? A negative result would still tell us which simpler architecture to ship for supported surfaces.

### Six potential contributions

1. A compact browser-aware architecture with byte-level boundaries and structured field context.
2. Training pairs that share identical observations until their privacy roles diverge.
3. Distillation from a teacher with access to completed interactions into a student restricted to current and past evidence.
4. An optimization objective that emphasizes the weakest-covered position in a credential.
5. Temporal measurements of both exposure and unnecessary concealment.
6. A reproducible browser benchmark that inspects decoded audience output.

### What would support a publication claim?

A useful submission would show which component caused each improvement, how often the result fails on novel layouts, and whether a deterministic baseline does equally well. Include independent labeling, model and data cards, frozen evaluation choices, ablations, paired uncertainty estimates and a receiver-side demonstration. Preserve only redistribution-approved examples.

For an interaction or usability contribution, consider ACM CHI or UIST. For a privacy threat model and rigorous end-to-end evaluation, consider PoPETs or USENIX Security. For a modeling and deployment contribution, consider ACL Industry Track or EMNLP. These are potential audiences. Venue suitability and originality remain open questions.

<a id="experiments"></a>

## 10. Priorities and experiments

### Ten research priorities

These value and complexity estimates guide experiment selection. They do not predict measured gains.

| Rank | Technique | Expected value | Complexity |
|---:|---|---|---|
| 1 | Complete-span training | Very high | Low to medium |
| 2 | Browser-aware contextual features | Very high | Medium |
| 3 | Counterfactual paired training | Very high | Medium |
| 4 | Coverage-aware dataset supervision | High | Low |
| 5 | MASK, HOLD and SHOW decisions | Very high | Medium to high |
| 6 | Character-boundary refinement | High | Medium |
| 7 | Multi-teacher distillation | High | High |
| 8 | Shared-layer transformer | High | Medium to high |
| 9 | Temporal entity consistency | High | High |
| 10 | Screenshot-based visual detection | Valuable later | High |

**Deferred work.** Further compression ranks below these ten priorities. At 299 KB, the existing detector uses about 6% of the 5 MB allowance. Measure the actual build after adding context before spending more effort on size.

### Four experiments and a stopping rule

| Experiment | Comparison | Decision |
|---|---|---|
| R7-A · Extraction | Wide, Selective and Recall versus browser metadata, general reverse-clause extraction and complete-span supervision, added separately | If structured forms pass with the simple solution, keep that path lightweight. Trace proposals, rejections and endpoint errors. |
| R7-B · Context | Ordinary supervised learning versus paired role swaps on the same small architecture | Require improvements on unseen families at comparable false-alarm rates. Compare a byte CNN with shared attention at a similar compute budget. |
| R7-C · Distillation | Reviewed labels alone, then one teacher, then two only if justified | Retain a teacher only if it improves the student beyond the controlled baseline. Check full-precision and INT8 decisions. |
| R7-D · Timing | Immediate release, deterministic holding to completion and a learned three-action policy | Prefer the simpler safe policy if learned holding does not improve public visibility. Immediate release belongs only in synthetic evaluation. |

Select on development families. Freeze the strongest candidate, run one blind quality comparison against fixed baselines, then repeat timing on identical scenes. Keep all compatible historical configurations for the text comparison. Mark missing browser capabilities explicitly. Never compare a text-only detector’s latency to full receiver delay as if they were the same quantity.

**Stop after the independent evaluation.** If the simple method wins, retain it. If static text passes but pixels leak, work on synchronization. If failures cluster in unsupported surfaces, narrow the pilot. If critical exposures or unresolved episodes remain, keep the build restricted to synthetic demonstrations. Open another training cycle only for a documented failure mechanism.

**The decision we want from Round 7** is whether the additional contextual and temporal models earn their cost over a small browser-aware detector with conservative rendering.
