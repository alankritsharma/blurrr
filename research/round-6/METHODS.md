# Round 6 · Local research snapshot

[Interactive leaderboard](comparison.html) · [Benchmark](BENCHMARK.md) · [Raw Chrome files](results/) · [Selection lock](results/freeze.json) · [Fresh data card](data/README.md)

## Data lineage and leakage checks

Vinayak Joshi’s [PR #5](https://github.com/alankritsharma/blurrr/pull/5) was already merged upstream when inspected. We fetched its [head commit](https://github.com/alankritsharma/blurrr/commit/781de4717559804e96d27646bdbaabc4ba66e671) into a separate local snapshot. No branch or release was updated. The [source attribution](../../shared/DATA.md), [GitLab notice](../../v3/data/licenses/GITLAB-LICENSE), [generator](../../v3/training/generate_round3.py) and [contributed data guide](../../v3/HOW_DATA_IS_CREATED.md) accompany the data. Source provenance follows the pinned notices and per-row origins. The upstream corpora were not independently downloaded or relicensed.

| PR #5 source | Training | Development | Test | How to interpret it |
|---|---:|---:|---:|---|
| GitLab | 4,200 | 260 | 520 | Recombined English and German interface messages, with fictional field values |
| Gretel | 1,200 | 90 | 180 | Synthetic English documents |
| code-pii | 600 | 50 | 100 | Short source excerpts with substituted values and per-file license metadata |

No personal app captures were used. Preserve upstream attribution and review source-specific notices before considering redistribution. The contributed checker passed and regenerated an identical stats file. The [additional audit](audit.json) checked row identity, UTF-16 offsets, sorted intervals, boundaries, source metadata, repeated apps, normalized strings and private values. The training split has 2,886 clean rows. The added 6,586 sensitive labels include 1,053 API keys, 299 passwords, 56 OTPs, 23 private-key bodies and one bearer. It supplies no new cookies or connection passwords. Policy differences and false negatives in the labels can remain despite automated checks.

Within PR #5 the three splits have zero shared normalized rows or private values. The initial comparison to historical data found one repeated training row and 53 distinct recurring test values. The more specific [sensitivity analysis](sensitivity.json) separates training from diagnostic history, with path lists. Five test spans recur in the audited training pool, including two OTPs. The sensitivity table removes repeated spans without dropping unrelated labels on the same row. The repeated training row was retained to measure the contribution as delivered. No fresh test rows train any of the models. Unknown third-party pretraining overlap cannot be ruled out.

## Controlled fit

The original Round 5 Wide model, byte weights and varied tree stayed fixed. All historical locks and their dependent files are checked by the runner. A proposal is a candidate interval returned by the tree or the INT8 network. A small boosted classifier decides which proposals to retain. Both fits use identical 74-feature extraction, architecture, seed 337, 110 boosting rounds, up to 15 leaves, weights and decoder. A critical overlap counts as positive, other positives require at least half the candidate covered by labels. Critical hits have weight four and clean negatives weight three. This classifier learns from the base models’ own training predictions, so its training scores would be optimistic.

- **control6** retrains on the original 16,000 contributed training rows. The resulting classifier is byte-identical to Round 5’s inherited gate. Round 6’s field rules apply to both sides of the comparison.
- **plus6** adds exactly the 6,000 PR #5 training rows to that fit. The classifier sees 18,394 additional proposals. It shares the same rules and 0.91 supplemental threshold as control6.
- **recall6** uses the plus6 weights, includes additional Wide intervals and lowers the supplemental cutoff to 0.64. Comparing it to Wide measures a combined policy and training change. Only control6 versus plus6 isolates the added training set.

The decoder recognizes reverse clauses, neighboring replies, spaced OTPs, key assignments and multiline bodies. It filters public metadata and placeholder states. The [development log](dev.log) records the historical failures and JavaScript parity checks. Both exported scorers agree with the Python reference to within 2.23 × 10⁻¹⁶ on the original development proposals. Prior tests are treated as development evidence only.

Chrome selected between the two PR #5 variants on Round 5’s 2,640 opened rows, 900 contributed development examples from the earlier work and 400 PR #5 development examples. All three new variants covered 1,682/1,682 credentials in that development pool. Selection prioritized complete credentials, then password and OTP spans, clean alarms, public character loss and p95. The lock fixed the full roster, program, model weights, PR inputs and new fixtures before test inference. Keep the preselected result separate from the empirical winner.

## Independent benchmark

A separate coding agent authored 2,080 new paired EN/DE screens and a 20-episode schedule without detector feedback. It validated disjoint layouts, text and values against earlier sets including all PR #5 splits. The [data card](data/README.md) explains scope and limitations. The clean twin sometimes shows a secret-looking value in a public role. The 800-row public-source holdout is a separate Chrome text test. It is not pooled into the primary score and has no video claims.

The Mac runner uses local Playwright routing to an isolated profile of installed Google Chrome, without sending fixture text to a remote service. Each detector receives only the original string, in identical order, after 60 warmup screens. Static masks are painted onto the same fixed font grid and encoded and decoded locally using VP8. Surviving bright pixels are counted against an unmasked reference. Credential pixels, password/OTP pixels and all private pixels are recorded separately. Public ink loss uses the original public stroke positions before encoding. The pace test re-infers 228 frames with a 1080p background at 30 FPS. A 100 ms deadline forces a blackout, followed by skips when lateness persists. Sequence stamps detect missing frames. Stalls are gaps of at least two frame periods. Unavailable frames contribute infinite delay to percentiles. The replay is a subset of the static set. A zero replay leak count alone provides no assurance about unavailable frames or other layouts.

Results are single runs in a fixed order on this machine. No actual conference, OCR, network, desktop or arbitrary live tab was tested. The group bootstrap resamples whole layouts, with paired controls, and cannot address all generator bias. Avoid interpreting small differences as robust generalization.
