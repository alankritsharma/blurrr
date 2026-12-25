# Round 7 technical decisions

[Benchmark and leaderboard](BENCHMARK.md) · [Development results](results/development.json) · [Controlled refits](runtime/next/round7/fits/README.md) · [Frozen artifacts](results/freeze.json)

## Data versus extraction

Adding PR9 to the existing proposal classifier improved clean-screen handling on the development split. The gate can recover confidence in an existing proposal, while missed endpoints from every underlying detector need a new extractor. On the fresh benchmark, the unguided refit and R6 Recall were nearly tied on complete credentials. Adding general extraction for value-first phrases, adjacent lines and recovery sequences to the refit had a larger effect. The historical comparison benefits from the broader training run plus the new extraction. The gate-only comparison isolates PR9 on the frozen R6 base and policy.

Multiword coverage improved from 62/120 for Wide to 97/120 with the selected hybrid on the fresh set. On the 40 long recovery-style examples it improved from 0/40 to 20/40. The near-perfect targeted development score fell on unfamiliar layouts. The remaining selected-model misses included 20/20 instances in a wrapped layout family, eight each in two additional families, and three isolated cases. The failures are available as synthetic annotated offsets for future regression tests. [Error analysis](results/error-analysis.json).

A family-clustered bootstrap resampled all 34 layouts with their public controls. The selected model's gain over Wide was 9.81 percentage points. The approximate 95% interval was +0.63 to +21.00 points. False alarms increased by 0.47 points, with an interval of −8.69 to +8.71. The intervals refer to these sampled layout families. [Paired uncertainty estimates](results/paired-confidence.json).

## What the seven techniques added

| Technique from proposal | Round 7 implementation and outcome |
| --- | --- |
| Counterfactual pairs | Used 847 intact train pairs after windowing, with an auxiliary margin between private and public examples. The operation reduced false masks and gave up recall versus the plain boundary arm on the blind suite. |
| Learning from future context | Final roles label a separate streaming experiment. The causal action policy observes the current DOM snapshot and the completion flag. The text student gets no future snapshots. There is no future-context distillation in the text tagger. |
| Multi-teacher distillation | One offline teacher, Newmean Large Q4E. It contributed a small auxiliary hard-label loss alongside the true labels. Its student did better on false alarms and worse on complete coverage versus the span arm in the blind Chrome run. Compare against paired for the direct teacher ablation. |
| Complete-span optimization | Increased the loss on the least-covered credential position in each training window and added endpoint prediction. The best standalone Mini by recall covered 307/520, four more than the ordinary tagger, while reducing clean alarms from 344 to 293. |
| Multi-task learning | Shared convolution and attention produce a binary privacy score and endpoint scores from a common representation. The temporal action model is separate. |
| Browser-aware learning | The streaming fixture uses the field label, aria-description, autocomplete, role cues and completion. Static model comparison uses identical strings and fixed replay coordinates. |
| Active learning | Used previous failure modes to select development coverage and built a post-evaluation failure ledger. This run used the supplied PR9 training rows and sampled teacher labels. It did not fit a second round from the opened final tests. |

Mini contributes 10 additional protected credential values on the fresh test when used as a broad supplemental detector. That policy adds 253 false alarms over the selected hybrid and leaves 29 credential exposures. Restricting the supplemental masks by nearby evidence gave identical credential coverage to the selected hybrid on the larger fresh suite, with nine additional clean alarms. It gave larger gains on the targeted PR9 test. Benchmark-specific results matter when choosing the policy.

## Selection and scope

The pretest choice used the targeted development set to distinguish incomplete credential spans. The selected hybrid tied for first at 149/150 and had one clean alarm. A broader fusion covered one more credential in the pooled development set and added 99 alarms. The less aggressive policy was frozen as the extension candidate. The final empirical leader should be reviewed separately.

Visual tests use local compressed synthetic frames. A text mask can overlap enough of a candidate to score well at the character level while still leaking a complete visible portion. The receiver check therefore counts any surviving annotated bright sample and treats skipped or unverified frames separately. A mask decision in an interactive presentation still depends on what the browser knows at the time and whether output geometry matches the rendered frame.
