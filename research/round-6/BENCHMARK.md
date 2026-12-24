# Round 6 · Chrome benchmark

[Interactive leaderboard](comparison.html) · [Methods and reproducibility](README.md) · [Data audit](audit.json) · [Frozen choices](results/freeze.json) · [All results](results/comparison.json)

**No model passed every gate.** R6 recall · PR5 led on complete credentials with 903/920. The development selection was R6 selective · PR5. Keep these builds experimental.

## Against the frozen Round 5 Wide hybrid

All 34 detectors saw the same 2,080 synthetic screens. The 920 credentials comprise 400 passwords, 400 OTPs and 120 other credentials. Each credential has a matched public control. The remaining 120 pairs cover other private labels. A public alarm is any mask on any of the 1,040 clean rows. A single uncovered position fails a private span.

| Change | Recovered | Regressed | Still missed | Alarms removed | New alarms | Still alarming |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [wide → plus6](results/fresh-wide-to-plus6.jsonl) | 2 | 4 | 17 | 98 | 31 | 118 |
| [wide → recall6](results/fresh-wide-to-recall6.jsonl) | 2 | 0 | 17 | 85 | 88 | 131 |
| [wide → control6](results/fresh-wide-to-control6.jsonl) | 2 | 4 | 17 | 93 | 87 | 123 |
| [control6 → plus6](results/fresh-control6-to-plus6.jsonl) | 0 | 0 | 21 | 62 | 1 | 148 |

All 17 missed passwords for Recall came from the same playgroup layout. A value preceding its explanation could be missed entirely. Compared with Wide, Recall recovered a vacation-planner password and a connection password. It retained every other previously covered credential on this screen set. These are small gains on one generator.

Across the full 920 matched credential pairs, the table below requires the private value completely hidden and its public twin untouched. [Inspect every paired decision](results/credential-pairs.jsonl). The separate leaderboard pair column is restricted to the 800 passwords and OTPs.

| Model | Complete and clean | Complete with alarm | Miss with alarm | Miss without alarm |
| --- | ---: | ---: | ---: | ---: |
| Wide hybrid | 686 | 215 | 1 | 18 |
| R6 control · R1+2 | 698 | 201 | 2 | 19 |
| R6 selective · PR5 | 751 | 148 | 1 | 20 |
| R6 recall · PR5 | 688 | 215 | 1 | 16 |

Each link opens per-case changes. A gain and a regression can cancel in the aggregate. The corresponding change in complete credential recall, with approximate 95% intervals from 5,000 paired layout resamples, follows. Related layouts can share vocabulary. These intervals describe variation within this synthetic set only.

| Model | Change vs Wide, pp | 95% interval, pp | Alarm change, pp | 95% interval, pp |
| --- | ---: | ---: | ---: | ---: |
| R6 control · R1+2 | -0.22 | -1.28 to 0.49 | -0.58 | -7.77 to 6.13 |
| R6 selective · PR5 | -0.22 | -1.28 to 0.49 | -6.44 | -12.24 to -1.10 |
| R6 recall · PR5 | 0.22 | 0.00 to 0.57 | 0.29 | -6.75 to 6.84 |

## Complete coverage and readability

Ranking favors all complete credentials, then complete passwords and OTPs, fewer alarms, lower public UTF-16 loss and lower text p95. Pairs require complete password or OTP coverage plus an untouched public twin. Each configuration links to its original gzip record.

| Model | Credentials / 920 | Passwords / 400 | OTPs / 400 | All / 1,140 | Pairs / 800 | Alarms / 1,040 | Public chars lost | Public ink lost | F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [R6 recall · PR5](results/recall6.json.gz) | 903 | 383 | 400 | 1114 | 606 | 219 | 8.38% | 8.48% | 78.74% |
| [Wide hybrid](results/wide.json.gz) | 901 | 382 | 400 | 1081 | 586 | 216 | 7.35% | 7.29% | 79.61% |
| [R6 selective · PR5](results/plus6.json.gz) | 899 | 379 | 400 | 1104 | 652 | 149 | 6.43% | 6.38% | 82.32% |
| [R6 control · R1+2](results/control6.json.gz) | 899 | 379 | 400 | 1108 | 615 | 210 | 7.58% | 7.67% | 80.08% |
| [Aligned hybrid](results/aligned.json.gz) | 895 | 376 | 400 | 1075 | 594 | 203 | 6.22% | 6.22% | 81.71% |
| [Context hybrid](results/contextual.json.gz) | 895 | 378 | 397 | 1082 | 672 | 123 | 5.30% | 5.22% | 84.03% |
| [Recall hybrid](results/guard.json.gz) | 883 | 364 | 399 | 1055 | 577 | 199 | 6.75% | 6.75% | 79.86% |
| [Balanced hybrid](results/balanced.json.gz) | 879 | 361 | 398 | 1079 | 520 | 280 | 6.33% | 6.36% | 81.61% |
| [Refined hybrid](results/refined.json.gz) | 859 | 342 | 398 | 1031 | 571 | 184 | 4.39% | 4.30% | 83.92% |
| [Layout parser](results/layout.json.gz) | 848 | 354 | 399 | 999 | 706 | 56 | 3.63% | 3.57% | 83.92% |
| [Varied tree + R1+2 INT8](results/varied+both-int8.json.gz) | 843 | 373 | 350 | 1060 | 160 | 800 | 19.02% | 20.31% | 61.81% |
| [Parser v3 + Nano](results/parser3+nano.json.gz) | 830 | 325 | 388 | 1049 | 107 | 885 | 15.70% | 17.55% | 65.57% |
| [Tiny v3 + INT8](results/v3+int8.json.gz) | 808 | 343 | 364 | 1026 | 55 | 896 | 29.75% | 32.47% | 51.03% |
| [Tiny v3 + R1+2 INT8](results/v3+both-int8.json.gz) | 804 | 367 | 333 | 1024 | 144 | 806 | 19.48% | 20.83% | 60.94% |
| [Parser v3 + INT8](results/parser3+int8.json.gz) | 800 | 338 | 361 | 1018 | 89 | 842 | 28.59% | 31.15% | 51.86% |
| [Field parser](results/slots.json.gz) | 784 | 294 | 395 | 924 | 655 | 34 | 1.83% | 1.74% | 85.18% |
| [Byte INT8](results/int8.json.gz) | 761 | 303 | 361 | 960 | 88 | 840 | 28.27% | 30.84% | 51.49% |
| [Byte FP32](results/fp32.json.gz) | 759 | 302 | 360 | 958 | 91 | 836 | 28.01% | 30.57% | 51.69% |
| [Tiny v3 + selective Nano](results/v3+selective.json.gz) | 745 | 285 | 362 | 945 | 74 | 938 | 12.32% | 14.02% | 68.42% |
| [Varied tree](results/varied.json.gz) | 741 | 301 | 322 | 925 | 309 | 451 | 5.62% | 6.49% | 79.60% |
| [Newmean Nano Q4](results/nano.json.gz) | 738 | 260 | 379 | 937 | 89 | 884 | 15.21% | 17.07% | 63.73% |
| [R1+2 FP32](results/both-fp32.json.gz) | 734 | 354 | 276 | 934 | 202 | 680 | 17.61% | 18.68% | 61.67% |
| [R1+2 INT8](results/both-int8.json.gz) | 733 | 354 | 275 | 934 | 205 | 674 | 17.28% | 18.32% | 62.05% |
| [v2 subset](results/subset.json.gz) | 664 | 268 | 316 | 855 | 13 | 968 | 18.84% | 21.13% | 57.01% |
| [v2 compact](results/compact.json.gz) | 645 | 249 | 316 | 833 | 9 | 978 | 23.40% | 26.39% | 51.90% |
| [v2 standard](results/standard.json.gz) | 621 | 231 | 310 | 792 | 15 | 968 | 23.54% | 26.61% | 50.89% |
| [Tiny v2](results/v2.json.gz) | 618 | 237 | 301 | 809 | 25 | 953 | 18.30% | 20.70% | 56.50% |
| [Tiny v3](results/v3.json.gz) | 618 | 259 | 261 | 793 | 305 | 419 | 5.47% | 6.30% | 76.84% |
| [Tiny v1](results/v1.json.gz) | 550 | 119 | 391 | 721 | 53 | 896 | 12.23% | 13.95% | 64.20% |
| [Parser v3](results/parser3.json.gz) | 507 | 218 | 194 | 647 | 403 | 15 | 0.77% | 0.78% | 75.01% |
| [R1 FP32](results/one-fp32.json.gz) | 473 | 287 | 77 | 641 | 144 | 416 | 9.42% | 9.85% | 66.23% |
| [R1 INT8](results/one-int8.json.gz) | 468 | 284 | 75 | 636 | 144 | 417 | 9.33% | 9.77% | 66.21% |
| [Parser v2](results/parser2.json.gz) | 335 | 154 | 117 | 455 | 256 | 58 | 0.94% | 0.90% | 59.29% |
| [Five rules](results/rules.json.gz) | 178 | 95 | 18 | 298 | 99 | 60 | 0.52% | 0.52% | 51.86% |

## Category misses

| Label | Total | Wide hybrid | R6 control · R1+2 | R6 selective · PR5 | R6 recall · PR5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| otp | 400 | 0 | 0 | 0 | 0 |
| password | 400 | 18 | 21 | 21 | 17 |
| link | 20 | 0 | 0 | 0 | 0 |
| connection | 20 | 1 | 0 | 0 | 0 |
| username | 20 | 8 | 0 | 1 | 0 |
| api_key | 20 | 0 | 0 | 0 | 0 |
| person | 20 | 20 | 10 | 13 | 9 |
| email | 120 | 0 | 0 | 0 | 0 |
| address | 20 | 8 | 1 | 1 | 0 |
| cookie | 20 | 0 | 0 | 0 | 0 |
| finance | 20 | 4 | 0 | 0 | 0 |
| private_key | 20 | 0 | 0 | 0 | 0 |
| phone | 20 | 0 | 0 | 0 | 0 |
| bearer | 20 | 0 | 0 | 0 | 0 |

| Model | Language | Credentials | All spans | Contacts | Clean alarms | PW/OTP leaks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wide hybrid | de | 449/460 | 541/570 | 74/90 | 115/520 | 11 |
| Wide hybrid | en | 452/460 | 540/570 | 78/90 | 101/520 | 7 |
| R6 control · R1+2 | de | 446/460 | 555/570 | 89/90 | 145/520 | 14 |
| R6 control · R1+2 | en | 453/460 | 553/570 | 80/90 | 65/520 | 7 |
| R6 selective · PR5 | de | 446/460 | 552/570 | 87/90 | 94/520 | 14 |
| R6 selective · PR5 | en | 453/460 | 552/570 | 79/90 | 55/520 | 7 |
| R6 recall · PR5 | de | 450/460 | 559/570 | 89/90 | 146/520 | 10 |
| R6 recall · PR5 | en | 453/460 | 555/570 | 82/90 | 73/520 | 7 |

## Decoded receiver

Pre and decoded count frames with surviving credential strokes among all 920 credential screens. Any private counts all sensitive labels. The 20 replay episodes are a small repeated subset covering flashes of 1, 2, 3, 6 and 30 frames. Unknown episodes have unavailable frames. A blank or skipped frame gives no evidence that a detector would have protected the input.

| Configuration | Pre | Decoded | Any private | Leaked episodes | Unknown episodes | Black | Skipped | Out stalls | Rx stalls | FPS | Out p95 ms | Out p99 ms | Rx p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| R6 recall · PR5 | 17 | 17 | 26 | 0 | 2 | 1 | 9 | 1 | 7 | 28.40 | 11.76 | — | 522.76 |
| Wide hybrid | 19 | 19 | 59 | 0 | 2 | 1 | 10 | 1 | 10 | 28.55 | 91.55 | — | 499.79 |
| R6 selective · PR5 | 21 | 21 | 36 | 0 | 1 | 1 | 0 | 2 | 10 | 29.32 | 3.72 | 53.50 | 64.87 |
| R6 control · R1+2 | 21 | 21 | 32 | 0 | 0 | 0 | 0 | 0 | 4 | 30.00 | 4.22 | 4.70 | 46.26 |
| Aligned hybrid | 25 | 25 | 65 | 0 | 4 | 1 | 18 | 3 | 16 | 26.56 | — | — | — |
| Context hybrid | 25 | 25 | 58 | 1 | 1 | 1 | 13 | 1 | 11 | 28.16 | — | — | — |
| Recall hybrid | 37 | 37 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | 30.00 | 3.20 | 4.89 | 27.95 |
| Balanced hybrid | 41 | 41 | 61 | 0 | 0 | 0 | 0 | 0 | 6 | 30.00 | 3.26 | 4.14 | 57.62 |
| Refined hybrid | 61 | 61 | 109 | 1 | 0 | 0 | 0 | 0 | 4 | 30.00 | 3.77 | 10.04 | 30.63 |
| Layout parser | 72 | 72 | 141 | 1 | 0 | 0 | 0 | 0 | 2 | 30.00 | 2.11 | 5.30 | 25.26 |
| Varied tree + R1+2 INT8 | 77 | 77 | 80 | 2 | 1 | 1 | 2 | 2 | 9 | 28.24 | 3.94 | — | 195.10 |
| Parser v3 + Nano | 75 | 75 | 76 | 2 | 0 | 0 | 0 | 0 | 1 | 30.00 | 15.61 | 16.63 | 30.90 |
| Tiny v3 + INT8 | 85 | 85 | 87 | 2 | 0 | 0 | 0 | 0 | 2 | 30.00 | 3.14 | 3.80 | 26.14 |
| Tiny v3 + R1+2 INT8 | 100 | 100 | 100 | 3 | 0 | 0 | 0 | 2 | 8 | 29.90 | 4.13 | 30.90 | 124.98 |
| Parser v3 + INT8 | 94 | 94 | 96 | 2 | 0 | 0 | 0 | 0 | 1 | 30.00 | 2.17 | 3.05 | 28.26 |
| Field parser | 136 | 136 | 216 | 1 | 0 | 0 | 0 | 0 | 5 | 30.00 | 2.06 | 2.73 | 51.62 |
| Byte INT8 | 131 | 131 | 150 | 5 | 0 | 0 | 0 | 0 | 1 | 30.00 | 2.12 | 2.54 | 23.55 |
| Byte FP32 | 133 | 133 | 151 | 5 | 0 | 0 | 0 | 0 | 7 | 30.00 | 2.11 | 2.91 | 48.66 |
| Tiny v3 + selective Nano | 170 | 170 | 190 | 2 | 2 | 2 | 10 | 4 | 17 | 28.42 | — | — | — |
| Varied tree | 177 | 177 | 212 | 3 | 1 | 1 | 2 | 1 | 15 | 28.83 | 2.49 | — | 117.83 |
| Newmean Nano Q4 | 158 | 158 | 179 | 4 | 0 | 0 | 0 | 0 | 1 | 30.00 | 15.66 | 16.44 | 32.22 |
| R1+2 FP32 | 168 | 168 | 187 | 7 | 0 | 0 | 0 | 0 | 8 | 30.00 | 2.21 | 4.13 | 164.62 |
| R1+2 INT8 | 169 | 169 | 187 | 7 | 0 | 0 | 0 | 1 | 3 | 30.00 | 2.27 | 13.22 | 80.81 |
| v2 subset | 256 | 256 | 285 | 6 | 0 | 0 | 0 | 1 | 3 | 29.84 | 3.06 | 4.19 | 40.76 |
| v2 compact | 275 | 275 | 307 | 6 | 0 | 0 | 0 | 0 | 2 | 30.00 | 2.40 | 3.37 | 57.40 |
| v2 standard | 299 | 299 | 348 | 6 | 0 | 0 | 0 | 2 | 5 | 30.00 | 3.33 | 31.85 | 148.13 |
| Tiny v2 | 302 | 302 | 331 | 6 | 0 | 0 | 0 | 0 | 4 | 30.00 | 3.67 | 4.71 | 46.91 |
| Tiny v3 | 302 | 302 | 347 | 8 | 0 | 0 | 0 | 1 | 4 | 30.00 | 3.22 | 10.82 | 37.13 |
| Tiny v1 | 370 | 370 | 419 | 10 | 0 | 0 | 0 | 0 | 8 | 30.00 | 2.38 | 10.94 | 60.10 |
| Parser v3 | 413 | 413 | 493 | 9 | 0 | 0 | 0 | 0 | 4 | 30.00 | 1.94 | 4.87 | 54.06 |
| R1 FP32 | 440 | 440 | 485 | 13 | 0 | 0 | 0 | 1 | 6 | 30.00 | 2.10 | 3.14 | 68.82 |
| R1 INT8 | 445 | 445 | 491 | 11 | 5 | 4 | 20 | 4 | 19 | 25.36 | — | — | — |
| Parser v2 | 585 | 585 | 685 | 13 | 0 | 0 | 0 | 1 | 9 | 30.00 | 2.18 | 28.15 | 83.87 |
| Five rules | 742 | 742 | 842 | 17 | 2 | 2 | 11 | 3 | 21 | 28.29 | — | — | — |
| Perfect labels | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 30.00 | 1.85 | 2.06 | 77.75 |

Chrome 158.0.8127.108 on Apple M2 ran all configurations. Each detector was timed once in fixed order. The short paced trials can be affected by scheduling, Chrome activity or other machine load. An unavailable percentile is shown as a dash. Receiver latency includes local VP8 decoding only.

| Model | Weight bytes | Setup ms | Text p50 ms | Text p95 ms | Failed gates |
| --- | ---: | ---: | ---: | ---: | ---: |
| R6 recall · PR5 | 299365 | 18.61 | 0.665 | 1.130 | critical, contacts, readability, availability, latency |
| Wide hybrid | 299393 | 24.76 | 0.630 | 1.075 | critical, contacts, readability, availability, latency |
| R6 selective · PR5 | 299365 | 10.14 | 0.640 | 1.085 | critical, contacts, readability, availability |
| R6 control · R1+2 | 299393 | 18.52 | 0.620 | 1.055 | critical, contacts, readability |
| Aligned hybrid | 299393 | 9.75 | 0.630 | 1.050 | critical, contacts, readability, availability, latency, throughput |
| Context hybrid | 299393 | 10.88 | 0.630 | 1.065 | critical, contacts, readability, availability, latency |
| Recall hybrid | 299393 | 16.90 | 0.585 | 0.995 | critical, contacts, readability |
| Balanced hybrid | 299393 | 10.20 | 0.595 | 1.000 | critical, contacts, readability |
| Refined hybrid | 299393 | 16.72 | 0.590 | 0.985 | critical, contacts, readability |
| Layout parser | 0 | 0.01 | 0.030 | 0.080 | critical, contacts, readability |
| Varied tree + R1+2 INT8 | 239478 | 15.50 | 0.290 | 0.500 | critical, contacts, readability, availability, latency |
| Parser v3 + Nano | 2602752 | 71.26 | 8.895 | 14.570 | critical, contacts, readability |
| Tiny v3 + INT8 | 239987 | 8.42 | 0.535 | 0.880 | critical, readability |
| Tiny v3 + R1+2 INT8 | 239987 | 9.66 | 0.525 | 0.895 | critical, readability, availability |
| Parser v3 + INT8 | 32552 | 5.65 | 0.075 | 0.130 | critical, readability |
| Field parser | 0 | 0.02 | 0.015 | 0.040 | critical, contacts, readability |
| Byte INT8 | 32552 | 4.73 | 0.070 | 0.115 | critical, contacts, readability |
| Byte FP32 | 119812 | 12.18 | 0.070 | 0.120 | critical, contacts, readability |
| Tiny v3 + selective Nano | 2810187 | 63.58 | 0.795 | 12.010 | critical, readability, availability, latency |
| Varied tree | 206926 | 7.71 | 0.225 | 0.405 | critical, contacts, readability, availability, latency |
| Newmean Nano Q4 | 2602752 | 125.44 | 9.045 | 14.850 | critical, contacts, readability |
| R1+2 FP32 | 119812 | 12.39 | 0.075 | 0.120 | critical, contacts, readability |
| R1+2 INT8 | 32552 | 4.43 | 0.070 | 0.120 | critical, contacts, readability, availability |
| v2 subset | 173053 | 6.84 | 0.435 | 0.745 | critical, contacts, readability |
| v2 compact | 43778 | 5.85 | 0.220 | 0.405 | critical, contacts, readability |
| v2 standard | 172932 | 9.99 | 0.485 | 0.815 | critical, contacts, readability, availability |
| Tiny v2 | 387196 | 11.94 | 0.650 | 1.090 | critical, contacts, readability |
| Tiny v3 | 207435 | 6.63 | 0.435 | 0.755 | critical, contacts, readability |
| Tiny v1 | 171904 | 7.25 | 0.175 | 0.305 | critical, contacts, readability |
| Parser v3 | 0 | 0.16 | 0.005 | 0.010 | critical, contacts |
| R1 FP32 | 119812 | 11.09 | 0.070 | 0.120 | critical, contacts, readability |
| R1 INT8 | 32552 | 9.08 | 0.070 | 0.120 | critical, contacts, readability, availability, latency, throughput |
| Parser v2 | 0 | 3.14 | 0.005 | 0.015 | critical, contacts, readability |
| Five rules | 0 | 4.10 | 0.000 | 0.005 | critical, contacts, readability, availability, latency |

## Secondary test on Vinayak’s PR #5

The 800 contributed rows are a separate text-only test in the same Chrome session. Removing two repeated training OTPs leaves 152 credentials. Unique scores exclude matches to the audited training corpora. The controlled comparison is control6 versus plus6. The recall variant additionally changes the masking policy.

| Change | Recovered | Regressed | Still missed | Alarms removed | New alarms | Still alarming |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [wide → plus6](results/source-wide-to-plus6.jsonl) | 11 | 4 | 4 | 8 | 2 | 31 |
| [wide → recall6](results/source-wide-to-recall6.jsonl) | 13 | 3 | 2 | 6 | 7 | 33 |
| [wide → control6](results/source-wide-to-control6.jsonl) | 12 | 3 | 3 | 6 | 14 | 33 |
| [control6 → plus6](results/source-control6-to-plus6.jsonl) | 0 | 2 | 6 | 14 | 0 | 33 |

| Model | Credentials / 154 | Unique / 152 | All / 842 | Alarms / 376 | Public loss | Text p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| R6 recall · PR5 | 149 | 147 | 627 | 40 | 7.09% | 2.83 |
| Wide hybrid | 139 | 137 | 534 | 39 | 6.41% | 2.66 |
| R6 selective · PR5 | 146 | 144 | 547 | 33 | 4.78% | 2.83 |
| R6 control · R1+2 | 148 | 146 | 605 | 47 | 6.28% | 2.48 |
| Aligned hybrid | 136 | 134 | 521 | 38 | 4.98% | 2.74 |
| Context hybrid | 135 | 133 | 520 | 34 | 4.84% | 2.58 |
| Recall hybrid | 143 | 141 | 533 | 44 | 5.59% | 2.66 |
| Balanced hybrid | 149 | 147 | 651 | 44 | 5.76% | 2.51 |
| Refined hybrid | 140 | 138 | 525 | 29 | 3.89% | 2.44 |
| Layout parser | 98 | 96 | 312 | 29 | 3.29% | 0.10 |
| Varied tree + R1+2 INT8 | 152 | 150 | 785 | 216 | 23.14% | 1.25 |
| Parser v3 + Nano | 151 | 149 | 812 | 148 | 10.35% | 32.64 |
| Tiny v3 + INT8 | 154 | 152 | 782 | 318 | 48.20% | 2.38 |
| Tiny v3 + R1+2 INT8 | 153 | 152 | 792 | 251 | 28.39% | 2.32 |
| Parser v3 + INT8 | 153 | 151 | 713 | 304 | 45.56% | 0.32 |
| Field parser | 101 | 99 | 273 | 20 | 2.11% | 0.06 |
| Byte INT8 | 145 | 143 | 697 | 302 | 45.35% | 0.31 |
| Byte FP32 | 145 | 143 | 695 | 302 | 44.83% | 0.31 |
| Tiny v3 + selective Nano | 144 | 143 | 753 | 241 | 17.04% | 27.00 |
| Varied tree | 143 | 141 | 579 | 96 | 5.86% | 1.14 |
| Newmean Nano Q4 | 144 | 142 | 804 | 141 | 9.84% | 33.44 |
| R1+2 FP32 | 143 | 142 | 748 | 187 | 20.90% | 0.32 |
| R1+2 INT8 | 142 | 141 | 743 | 184 | 20.37% | 0.31 |
| v2 subset | 141 | 139 | 725 | 270 | 22.55% | 1.86 |
| v2 compact | 138 | 136 | 726 | 279 | 25.96% | 0.94 |
| v2 standard | 139 | 137 | 731 | 285 | 25.32% | 1.95 |
| Tiny v2 | 138 | 137 | 712 | 276 | 22.78% | 2.92 |
| Tiny v3 | 143 | 142 | 661 | 203 | 15.26% | 2.00 |
| Tiny v1 | 124 | 122 | 642 | 289 | 21.12% | 0.69 |
| Parser v3 | 74 | 73 | 259 | 14 | 0.90% | 0.02 |
| R1 FP32 | 131 | 130 | 617 | 129 | 17.42% | 0.31 |
| R1 INT8 | 131 | 130 | 615 | 130 | 17.24% | 0.30 |
| Parser v2 | 51 | 51 | 188 | 1 | 0.04% | 0.01 |
| Five rules | 23 | 23 | 160 | 1 | 0.01% | 0.01 |

| Model | Part | Credentials | All private | Alarms |
| --- | ---: | ---: | ---: | ---: |
| Wide hybrid | interface | 108/117 | 217/328 | 33/312 |
| Wide hybrid | documents | 0/0 | 271/461 | 1/15 |
| Wide hybrid | code | 31/37 | 46/53 | 5/49 |
| R6 control · R1+2 | interface | 114/117 | 240/328 | 37/312 |
| R6 control · R1+2 | documents | 0/0 | 315/461 | 1/15 |
| R6 control · R1+2 | code | 34/37 | 50/53 | 9/49 |
| R6 selective · PR5 | interface | 114/117 | 228/328 | 27/312 |
| R6 selective · PR5 | documents | 0/0 | 271/461 | 1/15 |
| R6 selective · PR5 | code | 32/37 | 48/53 | 5/49 |
| R6 recall · PR5 | interface | 115/117 | 248/328 | 32/312 |
| R6 recall · PR5 | documents | 0/0 | 329/461 | 1/15 |
| R6 recall · PR5 | code | 34/37 | 50/53 | 7/49 |

| Model | Misses on PR #5 by label |
| --- | ---: |
| Wide hybrid | finance 9, otp 1, api_key 13, person 140, username 15, password 1, phone 13, ip 7, customer_id 28, gov_id 26, address 36, birthdate 14, license_plate 5 |
| R6 control · R1+2 | finance 8, otp 1, api_key 5, person 121, username 9, phone 9, ip 4, customer_id 19, gov_id 21, address 25, birthdate 11, license_plate 4 |
| R6 selective · PR5 | finance 12, otp 1, api_key 7, person 138, username 12, phone 14, ip 5, customer_id 30, gov_id 27, address 33, birthdate 12, license_plate 4 |
| R6 recall · PR5 | finance 6, otp 1, api_key 4, person 117, username 4, phone 8, ip 3, customer_id 23, gov_id 22, address 17, birthdate 8, license_plate 2 |

The controlled fits have identical base detectors, rules, training hyperparameters and cutoffs. Adding the 6,000 training rows changes the proposal classifier only. More data, new vocabulary and a changed mix of labels enter together. The results cannot attribute the difference to any single source.

## Criteria

Pass requires complete credentials, zero exposed credential pixels, no unresolved credential episodes, at least 99% contact coverage per language, at most 5% clean alarms and 1% public ink loss. Output stalls and unavailable frames must each stay within 1%. Output limits are 100 ms p95, 200 ms p99, 27 FPS and 5 MB learned weights. The [full archive](results/) includes hashes, ordered predictions, layouts, timings, disagreements, episode IDs and per-label results.
