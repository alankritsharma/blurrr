# Round 7 Chrome benchmark

[Interactive leaderboard](comparison.html) · [Plan](PLAN.md) · [Raw JSON](results/comparison.json) · [Frozen roster](results/freeze.json) · [Blind data card](data/README.md)

**0 of 46 configurations passed all release checks.** The top result on complete credential recall was **R7 hybrid + broad Mini**, with **491/520**. Development selected **R7 retrained hybrid + rules**, with **481/520** on the fresh evaluation.

Tied for best targeted credential recall (149/150). Prioritize clean alarms after targeted recall. It covers 558/560 pooled with 47/677 alarms versus 559/560 with 146/677 for fusion-wide7. Selected before opening any test.

All 46 configurations ran in Google Chrome 158.0.8127.108 on Apple M2. Each saw the same 1,280 fresh EN/DE screens and 800 PR9 text rows. Static receiver results use 1,280 frames and a local VP8 decode. Paced results use a separate 228-frame 1080p sequence with 20 credential episodes. Inference and GPU/encoder load can affect timing. Each configuration has one timing run in fixed order. The perfect-label control had 0 static private exposures and 0/228 unavailable paced frames.

| Model | Credentials | Passwords | OTP | Clean alarms | Public ink lost | PR9 credentials | Decoded leak screens | Text p95 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R7 hybrid + broad Mini | 491/520 | 217/240 | 154/160 | 344/640 | 16.97% | 376/400 | 29 | 1.57 |
| R7 retrained hybrid + rules | 481/520 | 217/240 | 144/160 | 91/640 | 9.96% | 341/400 | 39 | 1.44 |
| R7 hybrid + contextual Mini | 481/520 | 217/240 | 144/160 | 100/640 | 11.45% | 376/400 | 39 | 1.55 |
| R7 fixed detector + refit gate | 438/520 | 174/240 | 144/160 | 126/640 | 10.97% | 254/400 | 82 | 1.44 |
| R6 recall · PR5 | 438/520 | 174/240 | 144/160 | 164/640 | 11.81% | 232/400 | 82 | 1.42 |
| R7 retrained hybrid | 436/520 | 172/240 | 144/160 | 91/640 | 8.59% | 282/400 | 84 | 1.39 |
| Wide hybrid | 430/520 | 174/240 | 152/160 | 88/640 | 9.91% | 223/400 | 90 | 1.49 |
| R6 selective · PR5 | 403/520 | 163/240 | 120/160 | 98/640 | 8.79% | 165/400 | 117 | 1.37 |
| Mini · span INT8 | 307/520 | 76/240 | 129/160 | 293/640 | 11.01% | 273/400 | 213 | 0.18 |
| Mini · paired INT8 | 267/520 | 53/240 | 116/160 | 194/640 | 6.15% | 248/400 | 253 | 0.19 |
| Mini · distill INT8 | 289/520 | 67/240 | 117/160 | 233/640 | 9.15% | 245/400 | 231 | 0.19 |

## What changed against Wide

| Model | Recovered credentials | Regressions | EN credentials | DE credentials | Fresh credential pairs | PR9 pairs |
| --- | --- | --- | --- | --- | --- | --- |
| R7 hybrid + broad Mini | 64 | 3 | 247/260 | 244/260 | 199/520 | 76/150 |
| R7 retrained hybrid + rules | 59 | 8 | 242/260 | 239/260 | 393/520 | 106/150 |
| R7 hybrid + contextual Mini | 59 | 8 | 242/260 | 239/260 | 384/520 | 110/150 |
| R7 fixed detector + refit gate | 16 | 8 | 221/260 | 217/260 | 328/520 | 77/150 |
| R6 recall · PR5 | 16 | 8 | 221/260 | 217/260 | 300/520 | 50/150 |
| R7 retrained hybrid | 20 | 14 | 222/260 | 214/260 | 348/520 | 85/150 |
| Wide hybrid | 0 | 0 | 226/260 | 204/260 | 356/520 | 68/150 |
| R6 selective · PR5 | 16 | 43 | 204/260 | 199/260 | 311/520 | 45/150 |
| Mini · span INT8 | 24 | 147 | 152/260 | 155/260 | 125/520 | 67/150 |
| Mini · paired INT8 | 17 | 180 | 135/260 | 132/260 | 136/520 | 69/150 |
| Mini · distill INT8 | 19 | 160 | 144/260 | 145/260 | 138/520 | 71/150 |

Pair success requires a fully protected credential and an untouched public twin. The test families repeat structures, so the results measure a targeted synthetic challenge. The test author was a separate AI author without detector feedback. Vinayak’s PR9 test is scored separately because it targets a narrower distribution. Weights exclude runtime and tokenizer. The full JSON includes per-layout coverage, remaining leaks, public ink loss, exact model sizes and frozen hashes.

## Full ranking

| Configuration | Complete credentials | Passwords | OTPs | Clean false alarms | Public ink lost | PR9 credentials | Decoded leak screens | Live leaking episodes | Live unresolved episodes | Output FPS | Text p95 ms | Output p95 ms | Output p99 ms | Receiver p95 ms | Weight bytes | Failed gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R7 hybrid + broad Mini | 491/520 | 217/240 | 154/160 | 344/640 | 16.97% | 376/400 | 29 | 2 | 0 | 29.74 | 1.57 | 5.41 | 90.78 | 208.65 | 840,260 | credentials, contacts, readability, availability |
| R7 retrained hybrid + rules | 481/520 | 217/240 | 144/160 | 91/640 | 9.96% | 341/400 | 39 | 3 | 0 | 30.00 | 1.44 | 4.29 | 10.45 | 21.94 | 299,772 | credentials, contacts, readability |
| R7 hybrid + contextual Mini | 481/520 | 217/240 | 144/160 | 100/640 | 11.45% | 376/400 | 39 | 3 | 0 | 30.00 | 1.55 | 4.48 | 6.22 | 20.52 | 840,260 | credentials, contacts, readability |
| R7 fixed detector + refit gate | 438/520 | 174/240 | 144/160 | 126/640 | 10.97% | 254/400 | 82 | 5 | 0 | 30.00 | 1.44 | 4.19 | 6.33 | 18.53 | 299,405 | credentials, contacts, readability |
| R6 recall · PR5 | 438/520 | 174/240 | 144/160 | 164/640 | 11.81% | 232/400 | 82 | 5 | 0 | 30.00 | 1.42 | 5.03 | 10.37 | 18.73 | 299,365 | credentials, contacts, readability |
| R7 retrained hybrid | 436/520 | 172/240 | 144/160 | 91/640 | 8.59% | 282/400 | 84 | 5 | 0 | 30.00 | 1.39 | 4.10 | 9.22 | 36.75 | 299,772 | credentials, contacts, readability |
| Wide hybrid | 430/520 | 174/240 | 152/160 | 88/640 | 9.91% | 223/400 | 90 | 4 | 0 | 30.00 | 1.49 | 5.19 | 7.14 | 31.87 | 299,393 | credentials, contacts, readability |
| Tiny v3 + INT8 | 406/520 | 149/240 | 157/160 | 588/640 | 44.52% | 226/400 | 87 | 3 | 1 | 29.08 | 1.24 | 7.99 | unavailable | 344.46 | 239,987 | credentials, readability, availability, latency |
| R6 control · R1+2 | 405/520 | 165/240 | 120/160 | 153/640 | 10.15% | 178/400 | 115 | 6 | 0 | 30.00 | 1.38 | 4.18 | 6.56 | 23.02 | 299,393 | credentials, contacts, readability |
| R6 selective · PR5 | 403/520 | 163/240 | 120/160 | 98/640 | 8.79% | 165/400 | 117 | 6 | 0 | 30.00 | 1.37 | 4.45 | 5.36 | 27.55 | 299,365 | credentials, contacts, readability |
| Parser v3 + Nano | 398/520 | 120/240 | 158/160 | 519/640 | 23.88% | 251/400 | 110 | 5 | 0 | 30.00 | 17.40 | 15.39 | 18.06 | 31.53 | 2,602,752 | credentials, readability |
| Parser v3 + INT8 | 394/520 | 139/240 | 155/160 | 574/640 | 43.71% | 214/400 | 101 | 4 | 0 | 30.00 | 0.17 | 2.14 | 8.06 | 30.23 | 32,552 | credentials, contacts, readability |
| Varied tree + R1+2 INT8 | 393/520 | 137/240 | 136/160 | 533/640 | 27.89% | 219/400 | 127 | 4 | 0 | 30.00 | 0.69 | 3.80 | 4.25 | 27.89 | 239,478 | credentials, contacts, readability |
| Aligned hybrid | 392/520 | 160/240 | 128/160 | 88/640 | 8.31% | 157/400 | 128 | 5 | 1 | 29.21 | 1.37 | 18.14 | unavailable | 355.41 | 299,393 | credentials, contacts, readability, availability, latency |
| Context hybrid | 389/520 | 168/240 | 117/160 | 82/640 | 8.55% | 199/400 | 131 | 6 | 0 | 30.00 | 1.50 | 5.37 | 8.16 | 22.41 | 299,393 | credentials, contacts, readability |
| Tiny v3 + R1+2 INT8 | 382/520 | 139/240 | 138/160 | 536/640 | 28.10% | 227/400 | 122 | 4 | 0 | 30.00 | 1.28 | 5.00 | 7.35 | 29.14 | 239,987 | credentials, contacts, readability |
| Byte FP32 | 376/520 | 128/240 | 154/160 | 572/640 | 42.82% | 213/400 | 118 | 3 | 2 | 22.25 | 0.16 | unavailable | unavailable | unavailable | 119,812 | credentials, contacts, readability, availability, latency, throughput |
| Byte INT8 | 376/520 | 128/240 | 154/160 | 574/640 | 43.30% | 214/400 | 117 | 4 | 1 | 29.61 | 0.20 | 2.16 | unavailable | 232.68 | 32,552 | credentials, contacts, readability, availability, latency |
| Newmean Nano Q4 | 358/520 | 101/240 | 157/160 | 519/640 | 22.40% | 251/400 | 148 | 6 | 0 | 30.00 | 17.42 | 15.74 | 21.23 | 61.21 | 2,602,752 | credentials, readability |
| Recall hybrid | 354/520 | 137/240 | 117/160 | 109/640 | 11.27% | 179/400 | 166 | 8 | 0 | 30.00 | 1.34 | 5.21 | 7.81 | 28.53 | 299,393 | credentials, contacts, readability |
| R1+2 FP32 | 352/520 | 127/240 | 120/160 | 503/640 | 24.93% | 188/400 | 153 | 4 | 0 | 30.00 | 0.16 | 3.13 | 4.02 | 18.02 | 119,812 | credentials, contacts, readability |
| R1+2 INT8 | 350/520 | 125/240 | 120/160 | 499/640 | 24.40% | 189/400 | 155 | 4 | 0 | 30.00 | 0.16 | 3.10 | 3.54 | 28.07 | 32,552 | credentials, contacts, readability |
| Layout parser | 349/520 | 147/240 | 112/160 | 50/640 | 6.41% | 80/400 | 171 | 6 | 0 | 30.00 | 0.06 | 3.13 | 4.70 | 28.82 | 0 | credentials, contacts, readability |
| Balanced hybrid | 343/520 | 122/240 | 121/160 | 168/640 | 9.65% | 91/400 | 177 | 7 | 0 | 30.00 | 1.34 | 5.27 | 7.16 | 24.19 | 299,393 | credentials, contacts, readability |
| R7 varied tree | 319/520 | 89/240 | 110/160 | 272/640 | 11.23% | 260/400 | 201 | 10 | 0 | 30.00 | 1.05 | 3.52 | 6.67 | 39.92 | 207,228 | credentials, contacts, readability |
| Tiny v3 + selective Nano | 319/520 | 90/240 | 131/160 | 549/640 | 19.36% | 179/400 | 200 | 10 | 3 | 27.89 | 13.13 | unavailable | unavailable | unavailable | 2,810,187 | credentials, contacts, readability, availability, latency |
| Refined hybrid | 315/520 | 105/240 | 116/160 | 93/640 | 6.78% | 53/400 | 205 | 8 | 0 | 30.00 | 1.39 | 4.78 | 7.53 | 45.65 | 299,393 | credentials, contacts, readability |
| v2 compact | 313/520 | 101/240 | 112/160 | 553/640 | 32.79% | 212/400 | 207 | 9 | 0 | 30.00 | 0.50 | 3.67 | 4.18 | 19.93 | 43,778 | credentials, contacts, readability |
| Tiny v2 | 311/520 | 101/240 | 110/160 | 512/640 | 26.98% | 209/400 | 209 | 9 | 0 | 30.00 | 1.53 | 4.55 | 5.87 | 26.11 | 387,196 | credentials, contacts, readability |
| v2 standard | 311/520 | 101/240 | 110/160 | 531/640 | 30.97% | 208/400 | 209 | 9 | 0 | 30.00 | 1.11 | 3.82 | 4.45 | 22.69 | 172,932 | credentials, readability |
| Mini · span INT8 | 307/520 | 76/240 | 129/160 | 293/640 | 11.01% | 273/400 | 213 | 8 | 0 | 30.00 | 0.18 | 2.26 | 2.46 | 21.63 | 540,488 | credentials, contacts, readability |
| v2 subset | 307/520 | 96/240 | 111/160 | 548/640 | 25.56% | 232/400 | 213 | 9 | 0 | 30.00 | 1.04 | 4.21 | 6.84 | 164.71 | 173,053 | credentials, contacts, readability |
| Mini · plain INT8 | 303/520 | 67/240 | 140/160 | 344/640 | 12.46% | 249/400 | 217 | 8 | 0 | 30.00 | 0.18 | 2.11 | 2.73 | 96.47 | 540,488 | credentials, contacts, readability |
| Mini · distill INT8 | 289/520 | 67/240 | 117/160 | 233/640 | 9.15% | 245/400 | 231 | 6 | 0 | 30.00 | 0.19 | 2.37 | 2.75 | 14.78 | 540,488 | credentials, contacts, readability |
| Varied tree | 287/520 | 72/240 | 95/160 | 253/640 | 11.23% | 79/400 | 233 | 11 | 0 | 30.00 | 0.50 | 3.79 | 6.57 | 23.32 | 206,926 | credentials, contacts, readability |
| Field parser | 280/520 | 89/240 | 111/160 | 40/640 | 5.02% | 32/400 | 240 | 8 | 0 | 30.00 | 0.05 | 3.03 | 3.42 | 33.53 | 0 | credentials, contacts, readability |
| R1 INT8 | 273/520 | 106/240 | 59/160 | 279/640 | 14.80% | 162/400 | 242 | 13 | 0 | 30.00 | 0.16 | 3.06 | 3.68 | 42.13 | 32,552 | credentials, contacts, readability |
| R1 FP32 | 271/520 | 105/240 | 58/160 | 281/640 | 14.87% | 163/400 | 244 | 13 | 0 | 30.00 | 0.16 | 3.17 | 9.60 | 114.49 | 119,812 | credentials, contacts, readability |
| Tiny v1 | 268/520 | 52/240 | 156/160 | 545/640 | 17.82% | 223/400 | 252 | 9 | 0 | 30.00 | 0.43 | 3.41 | 3.65 | 34.26 | 171,904 | credentials, contacts, readability |
| Mini · paired INT8 | 267/520 | 53/240 | 116/160 | 194/640 | 6.15% | 248/400 | 253 | 8 | 0 | 30.00 | 0.19 | 2.33 | 2.84 | 26.07 | 540,488 | credentials, contacts, readability |
| Tiny v3 | 254/520 | 60/240 | 96/160 | 260/640 | 11.83% | 95/400 | 266 | 12 | 1 | 29.47 | 1.16 | 4.77 | unavailable | 270.77 | 207,435 | credentials, contacts, readability, availability, latency |
| R7 byte CNN INT8 | 202/520 | 58/240 | 43/160 | 126/640 | 7.21% | 156/400 | 310 | 12 | 0 | 30.00 | 0.16 | 2.20 | 3.11 | 70.73 | 32,552 | credentials, contacts, readability |
| Parser v3 | 162/520 | 42/240 | 40/160 | 20/640 | 1.93% | 0/400 | 358 | 16 | 0 | 30.00 | 0.01 | 2.03 | 5.01 | 23.67 | 0 | credentials, contacts, readability |
| Parser v2 | 122/520 | 30/240 | 12/160 | 20/640 | 1.10% | 0/400 | 398 | 17 | 0 | 30.00 | 0.01 | 2.80 | 3.19 | 26.54 | 0 | credentials, contacts, readability |
| R7 structured rules | 96/520 | 80/240 | 16/160 | 0/640 | 1.70% | 210/400 | 424 | 17 | 0 | 30.00 | 0.00 | 1.91 | 2.16 | 42.79 | 0 | credentials, contacts, readability |
| Five rules | 42/520 | 0/240 | 2/160 | 0/640 | 0.39% | 0/400 | 478 | 20 | 1 | 29.87 | 0.01 | 2.90 | 55.58 | 114.65 | 0 | credentials, contacts, availability |

An unavailable frame contributes infinite delay to the percentile calculation. The archive uses the literal “unavailable” when enough frames are missing to make that percentile unbounded. The release criteria apply to this test scope and require complete credentials, no decoded or unresolved episodes, contacts ≥99% in each language, clean alarms ≤5%, public ink loss ≤1%, average output ≥27 FPS, output p95 ≤100 ms, output p99 ≤200 ms, output stall rate and unavailable frames ≤1%, and weights ≤5 MB.

## Pinned external text tests

| Model | EN private chars missed | DE private chars missed | EN clean flagged | DE clean flagged | PIIMB mean F₂ |
| --- | --- | --- | --- | --- | --- |
| wide | 75.66% | 66.23% | 16/124 | 18/129 | 0.293 |
| r6-recall | 68.90% | 53.87% | 16/124 | 13/129 | 0.385 |
| r7-selected | 68.54% | 58.21% | 16/124 | 15/129 | 0.390 |
| mini-span | 66.51% | 55.44% | 63/124 | 54/129 | 0.416 |

This separate Node evaluation uses Vinayak’s original label mapping and scoring. Newmean and PIIMB are noncommercial public test data. Reported character metrics differ from complete credential coverage. Training shares some source families with PIIMB. [Original protocol](https://github.com/alankritsharma/blurrr/blob/main/shared/benchmarks/OUTSIDE.md).

## Browser extension and streaming policy

[Selected-model Chrome extension and paired replay results](extension/selected.md). The extension runs a controlled local scene with separately rendered presenter and audience views.
