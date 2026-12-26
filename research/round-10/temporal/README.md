# Round 10 • Future context and cache correctness

Run `node train.mjs` in this directory, then run `node next/round10/temporal/run.mjs baseline adaptive` from the workspace root with desktop Chrome. Per-model gzipped JSON includes per-session counts and decoded receiver measurements. Smaller *-summary.json files omit individual sessions and frames. No independent holdout inputs were used.

## Delayed context

A deterministic generator supplies 2,500 matched pairs of synthetic interactions. Each record describes an initial value, an origin hint, a delay and the eventual role label. The target is protection at a later time. Logistic regression uses only origin and value shape. A future role never enters the predictor. Some pairs are initially indistinguishable and some hints are deliberately misleading. The training and session generators share format families, but use different labels and vocabulary.

The fixed threshold 0.15 is a diagnostic operating point. Direct processing uses only the detector. Learned processing adds a value mask during unresolved frames if its risk exceeds the threshold. Conservative processing adds that mask to every unresolved value. Both leave all detector masks in place. A hold here means concealing the unresolved field, so the surrounding presentation remains visible. The test harness knows when the label is pending through an explicit ellipsis placeholder, which arbitrary sites may not provide. Hold does not solve misclassified values after the label arrives.

## Sessions and timings

Each of 20 synthetic sessions rolls out 900 frames (30 seconds of simulated content at 30 Hz). A private and public role share each value. The state changes after 1–5 unresolved frames. A simulated vertical position change forces invalidation. The single-entry cache compares the entire local context, value and position. Every frame is checked against uncached recomputation. Session playback is accelerated, and timings measure JavaScript processing with explicit context keys. They do not measure screen capture, wall-clock frame availability, full DOM traversal or general multi-element reuse. Serial reference calls warm the code. Concurrent experimentation can affect absolute timings.

Chrome independently encodes and decodes 240 sampled frames per policy (120 private) across all 20 sessions using VP8. A separate 180-frame paced 1080p 30 Hz sample re-runs conservative detection without caching and reports black or missing frames separately from leaked frames. Consecutive frames within a private event are correlated. The paced sample does not establish ten minutes of continuous streaming safety. Keep the learned policy offline.

## Observations

| Detector and policy | Session private exposures /9,200 | Public value masks /8,800 | Static VP8 leaks /120 private |
|---|---:|---:|---:|
| Additive direct | 2,255 | 109 | 59 |
| Additive learned | 1,378 | 346 | 14 |
| Additive conservative | 1,318 | 1,242 | 13 |
| Adaptive direct | 937 | 109 | 46 |
| Adaptive learned | 60 | 346 | 1 |
| Adaptive conservative | 0 | 1,242 | 0 |

All 240 VP8 frames per policy were available. Each detector had 15,600 cache hits across 18,000 accelerated frames and zero output differences against the uncached reference. Adaptive cached p95 was 0.42 ms versus 0.67 ms uncached. Additive measured 0.355 ms versus 0.53 ms.

The learned policy held 300 of the 1,200 unresolved public frames and exposed 60 unresolved private frames. The conservative policy held all 1,200 unresolved public frames. Retain the conservative policy for explicitly pending fields. No live safety inference can be drawn from the initial paced samples: 103/180 Additive and 102/180 Adaptive frames were unavailable during the pilot. For an idle recheck run `node next/round10/temporal/recheck.mjs` from the workspace root. Results go to separate *-recheck.json files.
