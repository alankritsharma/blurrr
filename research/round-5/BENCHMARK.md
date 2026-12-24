# blurrr · Final replication · Round 5

[Explore the comparison](comparison.html) · [Methods](README.md) · [Raw Chrome results](results/) · [All metrics](results/comparison.json) · [Frozen choices](results/freeze.json)

**No configuration passed all gates.** Wide hybrid led this test on complete password and OTP spans (1189/1200). The development choice was Context hybrid. Keep that choice fixed when interpreting the result. Keep these builds local for synthetic rehearsal.

## Results for Context hybrid

Complete passwords **582/600** and OTPs **547/600**. It missed 18 passwords and 53 OTPs. Clean alarms were **203/1320 (15.38%)**. It hid 5.54% of public strokes. The preselected model failed these gates — critical, contacts, readability.

The original varied hybrid covered 1117/1200 targets with 1003 clean alarms on the same screens. The change in target coverage was +1.00 percentage points. The change in clean alarm rate was -60.61 points.

| Paired outcome | Corrected | New errors | Shared errors |
| --- | ---: | ---: | ---: |
| Password | 18 | 11 | 7 |
| OTP | 54 | 49 | 4 |
| Clean alarm | 800 | 0 | 203 |

Resampling 30 layout families together with their controls 5,000 times gives approximate 95% ranges of -9.68 to +10.00 points for target coverage and -68.38 to -51.91 points for clean alarms. These ranges describe variation across the sampled templates only.

The model covered 1200/1200 targets during selection, with 7/1320 clean alarms. The [second test](DATASET-IMPROVEMENTS.md) informed this final change. Both earlier tests are development evidence for this revision. This test is its first independent measurement.

## Complete values and readability

Ranking favors complete password and OTP values, then all credentials, fewer clean alarms, lower public UTF-16 loss and lower p95. Each configuration links to its raw compressed run. A pair requires a completely masked target and no mask at all on its public twin. F1 uses UTF-16 positions over all labels.

| Configuration | PW / 600 | OTP / 600 | Critical / 1272 | All / 1460 | Pairs / 1200 | Alarms / 1320 | Public loss | Ink loss | F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Wide hybrid](results/wide.json.gz) | 589 | 600 | 1261 | 1436 | 864 | 333 | 8.57% | 8.69% | 74.48% |
| [Context hybrid](results/contextual.json.gz) | 582 | 547 | 1201 | 1376 | 940 | 203 | 5.39% | 5.54% | 80.96% |
| [Aligned hybrid](results/aligned.json.gz) | 576 | 547 | 1195 | 1370 | 837 | 308 | 5.96% | 6.15% | 79.31% |
| [Balanced hybrid](results/balanced.json.gz) | 571 | 550 | 1193 | 1376 | 705 | 455 | 6.58% | 6.81% | 77.76% |
| [Recall hybrid](results/guard.json.gz) | 573 | 547 | 1192 | 1367 | 791 | 348 | 8.40% | 8.55% | 73.48% |
| [Varied tree + R1+2 INT8](results/varied+both-int8.json.gz) | 575 | 542 | 1189 | 1376 | 218 | 1003 | 16.48% | 17.39% | 59.98% |
| [Tiny v3 + INT8](results/v3+int8.json.gz) | 554 | 543 | 1157 | 1345 | 181 | 1129 | 32.26% | 34.82% | 43.69% |
| [Refined hybrid](results/refined.json.gz) | 548 | 544 | 1164 | 1339 | 850 | 259 | 4.48% | 4.54% | 82.06% |
| [Parser v3 + INT8](results/parser3+int8.json.gz) | 547 | 539 | 1146 | 1332 | 188 | 1119 | 31.62% | 34.08% | 44.04% |
| [Layout parser](results/layout.json.gz) | 541 | 536 | 1143 | 1307 | 944 | 150 | 4.32% | 4.46% | 81.16% |
| [Tiny v3 + R1+2 INT8](results/v3+both-int8.json.gz) | 569 | 506 | 1137 | 1325 | 208 | 972 | 17.07% | 18.12% | 58.53% |
| [Parser v3 + Nano](results/parser3+nano.json.gz) | 481 | 570 | 1123 | 1311 | 81 | 1180 | 12.79% | 14.50% | 64.69% |
| [Field parser](results/slots.json.gz) | 504 | 536 | 1106 | 1270 | 963 | 85 | 2.86% | 2.85% | 83.98% |
| [Byte INT8](results/int8.json.gz) | 493 | 539 | 1092 | 1266 | 203 | 1090 | 31.14% | 33.59% | 43.71% |
| [Byte FP32](results/fp32.json.gz) | 491 | 538 | 1089 | 1263 | 207 | 1086 | 30.50% | 32.87% | 44.18% |
| [Newmean Nano Q4](results/nano.json.gz) | 418 | 561 | 1039 | 1215 | 68 | 1180 | 11.96% | 13.59% | 63.95% |
| [R1+2 FP32](results/both-fp32.json.gz) | 548 | 419 | 1019 | 1197 | 209 | 911 | 15.87% | 16.61% | 57.95% |
| [R1+2 INT8](results/both-int8.json.gz) | 547 | 418 | 1016 | 1194 | 214 | 899 | 15.27% | 15.98% | 58.76% |
| [Tiny v3 + selective Nano](results/v3+selective.json.gz) | 477 | 479 | 1016 | 1192 | 46 | 1227 | 10.40% | 12.00% | 67.51% |
| [v2 subset](results/subset.json.gz) | 453 | 460 | 973 | 1149 | 21 | 1246 | 17.73% | 20.66% | 53.49% |
| [v2 compact](results/compact.json.gz) | 448 | 462 | 970 | 1146 | 15 | 1251 | 20.06% | 23.22% | 50.61% |
| [Varied tree](results/varied.json.gz) | 468 | 410 | 950 | 1137 | 452 | 568 | 4.26% | 4.95% | 79.38% |
| [Tiny v2](results/v2.json.gz) | 439 | 437 | 936 | 1112 | 46 | 1199 | 17.81% | 20.72% | 52.38% |
| [v2 standard](results/standard.json.gz) | 438 | 437 | 935 | 1111 | 23 | 1233 | 20.81% | 24.28% | 49.10% |
| [Tiny v1](results/v1.json.gz) | 186 | 589 | 799 | 975 | 70 | 1163 | 10.05% | 11.66% | 62.20% |
| [Tiny v3](results/v3.json.gz) | 404 | 346 | 810 | 986 | 461 | 432 | 3.65% | 4.25% | 77.38% |
| [R1 FP32](results/one-fp32.json.gz) | 449 | 119 | 634 | 803 | 181 | 545 | 8.53% | 8.83% | 61.62% |
| [R1 INT8](results/one-int8.json.gz) | 446 | 119 | 631 | 799 | 180 | 538 | 8.37% | 8.68% | 61.79% |
| [Parser v3](results/parser3.json.gz) | 286 | 185 | 525 | 689 | 449 | 65 | 0.99% | 1.08% | 70.00% |
| [Parser v2](results/parser2.json.gz) | 227 | 94 | 375 | 527 | 293 | 111 | 0.58% | 0.53% | 62.62% |
| [Five rules](results/rules.json.gz) | 119 | 20 | 175 | 327 | 116 | 120 | 0.44% | 0.47% | 50.07% |

## Decoded receiver and availability

The first two columns count screens with visible password or OTP strokes before and after VP8 encoding. Any private leak includes secondary labels. Replay leaks count distinct episodes with visible target ink. Unknown frames include delayed skips, blackouts and unverified IDs. A stall is a gap spanning at least two frame intervals. Unavailable frames contribute infinite delay to the percentile calculation, shown as a dash.

| Model | Pre | Decoded | Any private | Replay / 20 | Unknown | Black | Skipped | Out stalls | Rx stalls | FPS | Out p95 ms | Out p99 ms | Rx p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Wide hybrid | 11 | 11 | 24 | 0 | 0 | 0 | 0 | 0 | 2 | 30.00 | 4.31 | 6.16 | 25.15 |
| Context hybrid | 71 | 71 | 84 | 1 | 0 | 0 | 0 | 0 | 3 | 30.00 | 3.86 | 12.26 | 26.92 |
| Aligned hybrid | 77 | 77 | 90 | 1 | 0 | 0 | 0 | 0 | 0 | 30.00 | 4.02 | 8.91 | 19.42 |
| Balanced hybrid | 79 | 79 | 84 | 1 | 0 | 0 | 0 | 0 | 4 | 29.90 | 3.65 | 6.32 | 62.28 |
| Recall hybrid | 80 | 80 | 93 | 1 | 0 | 0 | 0 | 0 | 6 | 30.00 | 4.15 | 10.48 | 51.77 |
| Varied tree + R1+2 INT8 | 78 | 78 | 79 | 1 | 0 | 0 | 0 | 0 | 2 | 30.00 | 3.12 | 3.63 | 15.27 |
| Tiny v3 + INT8 | 95 | 95 | 95 | 1 | 0 | 0 | 0 | 0 | 2 | 30.00 | 4.06 | 6.59 | 25.64 |
| Refined hybrid | 108 | 108 | 121 | 2 | 1 | 1 | 0 | 1 | 7 | 29.87 | 4.26 | 52.44 | 127.24 |
| Parser v3 + INT8 | 109 | 109 | 111 | 1 | 0 | 0 | 0 | 0 | 1 | 30.00 | 2.21 | 3.51 | 19.44 |
| Layout parser | 123 | 123 | 153 | 2 | 0 | 0 | 0 | 2 | 9 | 30.00 | 3.54 | 19.88 | 118.38 |
| Tiny v3 + R1+2 INT8 | 125 | 125 | 126 | 2 | 0 | 0 | 0 | 0 | 3 | 30.00 | 4.36 | 5.71 | 32.57 |
| Parser v3 + Nano | 115 | 115 | 115 | 1 | 0 | 0 | 0 | 0 | 0 | 30.00 | 13.30 | 15.61 | 24.81 |
| Field parser | 160 | 160 | 190 | 3 | 0 | 0 | 0 | 0 | 13 | 30.00 | 2.26 | 8.88 | 132.26 |
| Byte INT8 | 161 | 161 | 174 | 3 | 0 | 0 | 0 | 0 | 1 | 30.00 | 2.13 | 2.31 | 14.69 |
| Byte FP32 | 164 | 164 | 177 | 3 | 0 | 0 | 0 | 0 | 3 | 30.00 | 2.17 | 2.70 | 40.95 |
| Newmean Nano Q4 | 172 | 172 | 196 | 4 | 0 | 0 | 0 | 0 | 1 | 30.00 | 13.26 | 14.53 | 21.80 |
| R1+2 FP32 | 232 | 232 | 253 | 4 | 0 | 0 | 0 | 0 | 4 | 30.00 | 2.17 | 3.13 | 41.71 |
| R1+2 INT8 | 234 | 234 | 256 | 4 | 11 | 2 | 9 | 2 | 11 | 28.55 | 95.96 | — | 545.80 |
| Tiny v3 + selective Nano | 227 | 227 | 251 | 4 | 0 | 0 | 0 | 0 | 0 | 30.00 | 12.92 | 14.95 | 25.13 |
| v2 subset | 287 | 287 | 311 | 8 | 4 | 1 | 3 | 2 | 6 | 29.47 | 5.01 | — | 187.73 |
| v2 compact | 290 | 290 | 314 | 7 | 0 | 0 | 0 | 0 | 4 | 30.00 | 2.63 | 3.27 | 147.62 |
| Varied tree | 307 | 307 | 308 | 4 | 0 | 0 | 0 | 0 | 0 | 30.00 | 2.74 | 3.62 | 17.42 |
| Tiny v2 | 324 | 324 | 348 | 9 | 0 | 0 | 0 | 1 | 4 | 30.00 | 4.20 | 6.44 | 46.05 |
| v2 standard | 325 | 325 | 349 | 9 | 0 | 0 | 0 | 0 | 1 | 30.00 | 3.65 | 4.31 | 21.39 |
| Tiny v1 | 425 | 425 | 485 | 9 | 0 | 0 | 0 | 0 | 3 | 30.00 | 2.61 | 3.11 | 22.18 |
| Tiny v3 | 440 | 440 | 464 | 8 | 0 | 0 | 0 | 0 | 4 | 30.00 | 3.42 | 7.67 | 49.08 |
| R1 FP32 | 632 | 632 | 650 | 10 | 5 | 2 | 3 | 4 | 14 | 29.34 | 50.35 | — | 269.52 |
| R1 INT8 | 635 | 635 | 654 | 9 | 4 | 1 | 3 | 1 | 8 | 29.47 | 2.70 | — | 88.93 |
| Parser v3 | 729 | 729 | 771 | 12 | 0 | 0 | 0 | 0 | 2 | 30.00 | 2.07 | 4.23 | 25.06 |
| Parser v2 | 879 | 879 | 933 | 15 | 0 | 0 | 0 | 0 | 4 | 30.00 | 2.05 | 2.30 | 39.18 |
| Five rules | 1061 | 1061 | 1133 | 17 | 0 | 0 | 0 | 0 | 1 | 30.00 | 2.06 | 2.31 | 13.25 |
| Perfect labels | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 30.00 | 1.92 | 2.11 | 21.31 |

## Deployment

All 31 configurations ran in local headless Google Chrome 158.0.8127.108 on Apple M2. The weight count excludes runtime, tokenizer, WASM and code. Byte INT8 expands to FP32 once at startup. Nano uses its built-in WASM runtime. Setup timing starts after the shared factory module loads. Short replays and a single run per configuration make timing sensitive to machine load.

| Model | Weight bytes | Setup ms | Text p50 ms | Text p95 ms | Failed gates |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wide hybrid | 299393 | 9.38 | 0.730 | 1.125 | critical, contacts, readability |
| Context hybrid | 299393 | 14.65 | 0.725 | 1.080 | critical, contacts, readability |
| Aligned hybrid | 299393 | 13.73 | 0.695 | 1.040 | critical, contacts, readability |
| Balanced hybrid | 299393 | 12.22 | 0.685 | 1.040 | critical, contacts, readability |
| Recall hybrid | 299393 | 17.75 | 0.695 | 1.050 | critical, contacts, readability |
| Varied tree + R1+2 INT8 | 239478 | 8.04 | 0.305 | 0.460 | critical, contacts, readability |
| Tiny v3 + INT8 | 239987 | 8.63 | 0.620 | 0.935 | critical, readability |
| Refined hybrid | 299393 | 15.61 | 0.710 | 1.095 | critical, contacts, readability, availability |
| Parser v3 + INT8 | 32552 | 4.26 | 0.080 | 0.130 | critical, contacts, readability |
| Layout parser | 0 | 0.01 | 0.030 | 0.070 | critical, contacts, readability, availability |
| Tiny v3 + R1+2 INT8 | 239987 | 10.36 | 0.615 | 0.930 | critical, readability |
| Parser v3 + Nano | 2602752 | 58.50 | 9.045 | 13.890 | critical, readability |
| Field parser | 0 | 0.01 | 0.020 | 0.040 | critical, contacts, readability |
| Byte INT8 | 32552 | 4.91 | 0.075 | 0.115 | critical, contacts, readability |
| Byte FP32 | 119812 | 9.78 | 0.075 | 0.120 | critical, contacts, readability |
| Newmean Nano Q4 | 2602752 | 113.06 | 9.030 | 13.810 | critical, contacts, readability |
| R1+2 FP32 | 119812 | 5.35 | 0.075 | 0.115 | critical, contacts, readability |
| R1+2 INT8 | 32552 | 3.57 | 0.075 | 0.120 | critical, contacts, readability, availability, latency |
| Tiny v3 + selective Nano | 2810187 | 38.20 | 1.110 | 12.790 | critical, readability |
| v2 subset | 173053 | 6.43 | 0.500 | 0.740 | critical, contacts, readability, availability, latency |
| v2 compact | 43778 | 3.26 | 0.255 | 0.385 | critical, contacts, readability |
| Varied tree | 206926 | 5.15 | 0.245 | 0.380 | critical, contacts, readability |
| Tiny v2 | 387196 | 8.65 | 0.740 | 1.085 | critical, contacts, readability |
| v2 standard | 172932 | 5.29 | 0.530 | 0.785 | critical, contacts, readability |
| Tiny v1 | 171904 | 7.41 | 0.190 | 0.290 | critical, contacts, readability |
| Tiny v3 | 207435 | 5.07 | 0.530 | 0.815 | critical, readability |
| R1 FP32 | 119812 | 6.85 | 0.075 | 0.120 | critical, contacts, readability, availability, latency |
| R1 INT8 | 32552 | 5.73 | 0.080 | 0.130 | critical, contacts, readability, availability, latency |
| Parser v3 | 0 | 0.10 | 0.005 | 0.010 | critical, contacts, readability |
| Parser v2 | 0 | 1.67 | 0.005 | 0.015 | critical, contacts, readability |
| Five rules | 0 | 1.09 | 0.000 | 0.005 | critical, contacts, readability |

## What the chosen model missed

| Label | Context hybrid | Varied tree + R1+2 INT8 | Wide hybrid |
| --- | ---: | ---: | ---: |
| password | 582/600 | 575/600 | 589/600 |
| otp | 547/600 | 542/600 | 600/600 |
| finance | 11/12 | 12/12 | 11/12 |
| email | 152/152 | 152/152 | 152/152 |
| phone | 12/12 | 12/12 | 12/12 |
| bearer | 12/12 | 12/12 | 12/12 |
| private_key | 12/12 | 12/12 | 12/12 |
| cookie | 12/12 | 12/12 | 12/12 |
| api_key | 12/12 | 12/12 | 12/12 |
| connection | 12/12 | 12/12 | 12/12 |
| link | 12/12 | 12/12 | 12/12 |
| person | 0/12 | 11/12 | 0/12 |

| Language | Passwords | OTPs | Contacts | All private | Alarms | Pairs | Decoded leaks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| de | 287/300 | 277/300 | 82/88 | 687/730 | 159/660 | 418 | 36 |
| en | 295/300 | 270/300 | 82/88 | 689/730 | 44/660 | 522 | 35 |

| Layout | Targets | Missed | Clean alarms | Successful pairs | Decoded leaks |
| --- | ---: | ---: | ---: | ---: | ---: |
| `rep-family-messenger-main` | 7/60 | 53 | 8/60 | 3 | 53 |
| `rep-media-box-main` | 48/60 | 12 | 22/60 | 30 | 12 |
| `rep-reading-club-main` | 55/60 | 5 | 4/60 | 51 | 5 |
| `rep-encrypted-drive-main` | 59/60 | 1 | 38/60 | 22 | 1 |
| `rep-choir-members-main` | 60/60 | 0 | 7/60 | 53 | 0 |
| `rep-family-gallery-main` | 60/60 | 0 | 4/60 | 56 | 0 |
| `rep-sports-club-main` | 60/60 | 0 | 2/60 | 58 | 0 |
| `rep-photo-albums-main` | 60/60 | 0 | 11/60 | 49 | 0 |
| `rep-family-notebook-main` | 60/60 | 0 | 9/60 | 51 | 0 |
| `rep-school-bus-main` | 60/60 | 0 | 4/60 | 56 | 0 |
| `rep-library-card-main` | 60/60 | 0 | 2/60 | 58 | 0 |
| `rep-marketplace-main` | 60/60 | 0 | 4/60 | 56 | 0 |
| `rep-console-games-main` | 60/60 | 0 | 3/60 | 57 | 0 |
| `rep-subscription-reader-main` | 60/60 | 0 | 3/60 | 57 | 0 |
| `rep-community-board-main` | 60/60 | 0 | 3/60 | 57 | 0 |
| `rep-fitness-watch-main` | 60/60 | 0 | 29/60 | 31 | 0 |
| `rep-membership-portal-main` | 60/60 | 0 | 4/60 | 56 | 0 |
| `rep-hobby-forum-main` | 60/60 | 0 | 36/60 | 24 | 0 |
| `rep-podcast-app-main` | 60/60 | 0 | 3/60 | 57 | 0 |
| `rep-mobile-plan-main` | 60/60 | 0 | 2/60 | 58 | 0 |

The [interactive comparison](comparison.html) includes synthetic error examples for each model, grouped by failure type. Full per-screen and per-label results, episode details, file hashes, paired changes and timing distributions are in the [metrics file](results/comparison.json).

## Decision criteria

A pass requires every credential fully masked, no visible or unresolved target leaks, at least 99% contact coverage in each language, clean alarms at most 5%, and public stroke loss at most 1%. Output stall time and unknown frames must each stay within 1%. Output delay limits are 100 ms at p95 and 200 ms at p99. Throughput must reach 27 FPS with at most 5,000,000 bytes of weights.

The replay covers 228 scheduled frames, with two pairs for each target category at each of 1, 2, 3, 6 and 30 frames. Its 20 episodes reuse text cases. The perfect-label control had 0 decoded private leaks and 0 unavailable replay frames. The full-screen time test uses the same fixed text region on a 1080p background. These synthetic tests do not establish protection on arbitrary sites, OCR, desktop capture or a remote meeting.

Test SHA-256 `3bde86768cbf6d8fc6636966f116cb13597e088bdf482936d5fb6c8ee63a72ae` · [Fixture notes](data/README.md)
