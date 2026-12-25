# R6 Recall · Synthetic Chrome receiver check

Installed Google Chrome 158.0.8127.108 · Apple M2 · 12 paired scenarios, 24 clips, 192 frames per policy.

## Every update decoded, no real-time deadlines

| Policy | Clips leaking / 12 | Leaking first frames / 12 | Exposed private frames / 96 | Final HOLDs / 24 | Public endings clear / 12 | Public ink lost | Public delay burden¹ |
|---|---:|---:|---:|---:|---:|---:|---:|
| until-complete | 1 | 0 | 2 | 0 | 12 | 41.18% | 111.11 ms |
| learned | 0 | 0 | 0 | 3 | 10 | 23.8% | 22.22 ms |
| no-meta | 0 | 0 | 0 | 11 | 6 | 40.39% | 111.11 ms |
| raw | 12 | 12 | 96 | 0 | 12 | 0% | 0 ms |
| cue | 0 | 0 | 0 | 3 | 10 | 23.8% | 22.22 ms |
| oracle | 0 | 0 | 0 | 0 | 12 | 0% | 0 ms |
| immediate | 12 | 12 | 75 | 0 | 12 | 1.72% | 0 ms |
| all | 0 | 0 | 0 | 0 | 0 | 100% | 177.78 ms |

¹ Sum of public frames with any missing public ink after role evidence, at 33⅓ ms per frame, divided by 12 public clips. This duration is a scheduled-frame equivalent. It includes masks still present at the end of a clip. A zero decoded leak count cannot compensate for unresolved clips or excessive masking.

## 1080p paced run, 30 Hz target

| Policy | Observed leaking clips / 12 | Unverified private clips / 12 | Unavailable frames / 192 | Effective FPS | Output p95 ms | Output p99 ms | Receiver p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| until-complete | 1 | 11 | 141 | 7.48 | — | — | — |
| learned | 0 | 9 | 100 | 12.26 | — | — | — |
| no-meta | 0 | 11 | 159 | 4.98 | — | — | — |
| raw | 8 | 9 | 110 | 12.35 | — | — | — |
| cue | 0 | 10 | 129 | 8.57 | — | — | — |
| oracle | 0 | 8 | 108 | 10.93 | — | — | — |
| immediate | 11 | 5 | 71 | 18.05 | — | — | — |
| all | 0 | 10 | 143 | 6.93 | — | — | — |

**Timing controls failed or had unavailable frames.** Do not infer safety from the paced run.

Unavailable frames have infinite delay, displayed as a dash when a percentile is affected. Unverified and leaking clips can overlap. See [methods](README.md) for limitations.

[Quality data](results/fallback-quality-replay.json) · [Paced data](results/fallback-replay.json) · [Per-frame audit](results/fallback-frames.jsonl)

The [extension test](results/fallback-extension.json) recorded 19 audience checks. The browser did not confirm the requested freeze event. Watchdog and navigation were checked separately.
