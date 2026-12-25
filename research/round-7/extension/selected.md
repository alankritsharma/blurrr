# Round 7 selection · Synthetic Chrome receiver check

Installed Google Chrome 158.0.8127.108 · Apple M2 · 12 paired scenarios, 24 clips, 192 frames per policy.

## Every update decoded, no real-time deadlines

| Policy | Clips leaking / 12 | Leaking first frames / 12 | Exposed private frames / 96 | Final HOLDs / 24 | Public endings clear / 12 | Public ink lost | Public delay burden¹ |
|---|---:|---:|---:|---:|---:|---:|---:|
| until-complete | 2 | 0 | 4 | 0 | 12 | 41.18% | 111.11 ms |
| learned | 0 | 0 | 0 | 4 | 10 | 23.8% | 22.22 ms |
| no-meta | 0 | 0 | 0 | 12 | 6 | 40.39% | 111.11 ms |
| raw | 12 | 12 | 96 | 0 | 12 | 0% | 0 ms |
| cue | 0 | 0 | 0 | 4 | 10 | 23.8% | 22.22 ms |
| oracle | 0 | 0 | 0 | 0 | 12 | 0% | 0 ms |
| immediate | 12 | 12 | 76 | 0 | 12 | 0% | 0 ms |
| all | 0 | 0 | 0 | 0 | 0 | 100% | 177.78 ms |

¹ Sum of public frames with any missing public ink after role evidence, at 33⅓ ms per frame, divided by 12 public clips. This duration is a scheduled-frame equivalent. It includes masks still present at the end of a clip. A zero decoded leak count cannot compensate for unresolved clips or excessive masking.

## 1080p paced run, 30 Hz target

| Policy | Observed leaking clips / 12 | Unverified private clips / 12 | Unavailable frames / 192 | Effective FPS | Output p95 ms | Output p99 ms | Receiver p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| until-complete | 2 | 0 | 0 | 30.11 | 3.14 | 9.64 | 25.00 |
| learned | 0 | 0 | 0 | 30.1 | 3.13 | 8.41 | 64.65 |
| no-meta | 0 | 0 | 0 | 29.36 | 2.96 | 5.98 | 27.55 |
| raw | 12 | 0 | 0 | 30.08 | 2.07 | 2.79 | 90.57 |
| cue | 0 | 0 | 0 | 30.11 | 3.24 | 7.11 | 46.75 |
| oracle | 0 | 0 | 0 | 30.12 | 1.83 | 37.65 | 62.05 |
| immediate | 12 | 0 | 0 | 30.1 | 3.41 | 8.41 | 76.70 |
| all | 0 | 0 | 0 | 30.12 | 1.91 | 2.40 | 16.93 |

Raw and perfect-label timing controls retained all frames. Check every method independently for unresolved clips.

Unavailable frames have infinite delay, displayed as a dash when a percentile is affected. Unverified and leaking clips can overlap. See [methods](README.md) for limitations.

[Quality data](results/selected-quality-replay.json) · [Paced data](results/selected-replay.json) · [Per-frame audit](results/selected-frames.jsonl)

The [extension test](results/selected-extension.json) recorded 19 audience checks. The browser did not confirm the requested freeze event. Watchdog and navigation were checked separately.
