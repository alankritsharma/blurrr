# Tiny v2 · Benchmark and model card

**Decision** — Keep Tiny v2 as an experimental detector for text. It recovered far more complete passwords and cookies than v1. It missed two multiword passwords, lost ground on short ScreenLeak text and exceeded the 3% UI false-alarm goal. Use synthetic demos until receiver-side tests establish what users actually see.

[Execution plan](PLAN.md) · [Data card](data/README.md) · [Selected weights](models/blurrr-tiny-v2.json) · [Fit results](results/training-v2.json) · [Benchmark data](results/v2.json)

## Fresh evaluation

The new UI test has 3,000 generated rows with held-out layouts and annotated values. V2 covered 2,381 of 2,416 spans. All 35 incomplete values were names. It flagged 41 of 1,111 clean rows (3.69%). The new UI generator and labels favor this design. On the original UI test the clean false-alarm rate was 19.89%, up from 13.87% for v1. The parser alone triggered 26 of these 109 alarms. Examples include placeholder fields enclosed in parentheses. Build IDs and public project names also triggered learned predictions.

The fresh NVIDIA test has 500 previously unused documents from a different partition of the same corpus as the training supplement. V2 completely covered 74.88% of annotated spans, but covered every annotated span in only 119 of 500 documents. The F1 improvement over Nano on this corpus reflects both the pipeline changes and the addition of in-domain NVIDIA supervision. Generalization to unfamiliar screen text remains a separate problem.

| NVIDIA category | Total | Rules | Tiny v1 | Nano | v2 parser | Tiny v2 |
|---|---:|---:|---:|---:|---:|---:|
| password | 42 | 11 | 10 | 35 | 30 | 40 |
| http_cookie | 28 | 0 | 0 | 0 | 19 | 19 |
| api_key | 23 | 7 | 23 | 23 | 15 | 23 |
| pin | 32 | 0 | 32 | 27 | 21 | 32 |
| email | 228 | 225 | 226 | 225 | 226 | 227 |
| phone_number | 119 | 0 | 117 | 119 | 0 | 119 |
| street_address | 104 | 0 | 67 | 88 | 0 | 98 |
| first_name | 449 | 0 | 307 | 403 | 0 | 337 |
| last_name | 327 | 0 | 270 | 303 | 0 | 257 |
| user_name | 64 | 0 | 37 | 54 | 0 | 48 |

Every cell is a count of fully covered values. V2 reached 95.24% on passwords and 67.86% on cookies. The two uncovered passwords consisted of multiple words. Cookie failures included assignment separators, expiration dates and attributes split across several predicted regions. The standalone parser fully covered the same number of cookies as the full system. The model added 10 complete passwords over the parser count. Treat small category counts as regression evidence. A perfect result on 23 API keys provides limited assurance about rare formats.

## Full comparison

| Dataset | Detector | Full values | Complete positive rows | Character F1 | Benign masked | Clean rows flagged | p50 / p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| New UI | Rules | 818/2416 | 509/1889 | 0.6606 | 0.31% | 37/1111 | 0.0017 / 0.0042 |
| New UI | Tiny v1 | 1889/2416 | 1364/1889 | 0.9343 | 3.11% | 256/1111 | 0.0795 / 0.1827 |
| New UI | Nano | 2105/2416 | 1579/1889 | 0.8418 | 15.45% | 473/1111 | 7.7129 / 16.2546 |
| New UI | v2 parser | 1354/2416 | 936/1889 | 0.8148 | 0.47% | 1/1111 | 0.0071 / 0.0281 |
| New UI | Tiny v2 | 2381/2416 | 1854/1889 | 0.9886 | 1.17% | 41/1111 | 0.3349 / 0.6562 |
| Fresh NVIDIA | Rules | 243/4319 | 0/500 | 0.1953 | 0.01% | — | 0.0120 / 0.0412 |
| Fresh NVIDIA | Tiny v1 | 2769/4319 | 53/500 | 0.5770 | 12.07% | — | 2.0135 / 6.9882 |
| Fresh NVIDIA | Nano | 2610/4319 | 59/500 | 0.7350 | 1.89% | — | 68.6642 / 290.4327 |
| Fresh NVIDIA | v2 parser | 314/4319 | 0/500 | 0.2450 | 0.11% | — | 0.0278 / 0.0860 |
| Fresh NVIDIA | Tiny v2 | 3234/4319 | 119/500 | 0.8678 | 1.83% | — | 7.7326 / 26.4991 |
| Original UI | Rules | 322/1741 | 218/1452 | 0.4372 | 0.12% | 8/548 | 0.0016 / 0.0030 |
| Original UI | Tiny v1 | 1732/1741 | 1443/1452 | 0.9653 | 2.86% | 76/548 | 0.1243 / 0.2373 |
| Original UI | Nano | 1699/1741 | 1410/1452 | 0.9038 | 8.11% | 189/548 | 8.2053 / 14.5216 |
| Original UI | v2 parser | 595/1741 | 424/1452 | 0.5646 | 0.67% | 26/548 | 0.0043 / 0.0158 |
| Original UI | Tiny v2 | 1707/1741 | 1418/1452 | 0.9287 | 5.91% | 109/548 | 0.4623 / 0.8318 |
| Original NVIDIA | Rules | 229/4319 | 0/500 | 0.1688 | 0.00% | — | 0.0118 / 0.0426 |
| Original NVIDIA | Tiny v1 | 2625/4319 | 56/500 | 0.5632 | 12.00% | — | 1.9823 / 7.4221 |
| Original NVIDIA | Nano | 2546/4319 | 52/500 | 0.7240 | 2.15% | — | 76.9675 / 348.0412 |
| Original NVIDIA | v2 parser | 302/4319 | 0/500 | 0.2061 | 0.06% | — | 0.0266 / 0.0902 |
| Original NVIDIA | Tiny v2 | 3210/4319 | 110/500 | 0.8675 | 1.66% | — | 7.5765 / 27.5199 |
| ScreenLeak | Rules | 3/63 | 3/47 | 0.1501 | 0.00% | 0/4 | 0.0013 / 0.0030 |
| ScreenLeak | Tiny v1 | 31/63 | 21/47 | 0.7449 | 18.99% | 2/4 | 0.0765 / 0.2139 |
| ScreenLeak | Nano | 42/63 | 30/47 | 0.8410 | 11.16% | 3/4 | 7.2910 / 14.3780 |
| ScreenLeak | v2 parser | 3/63 | 3/47 | 0.1501 | 0.00% | 0/4 | 0.0032 / 0.0057 |
| ScreenLeak | Tiny v2 | 29/63 | 16/47 | 0.6932 | 19.57% | 3/4 | 0.3391 / 0.7605 |

Timing is a single sequential Node 23.11.0 pass per detector on an Apple M2, after 100 development examples. We measured the five original patterns, v1, Newmean Nano Q4 via the verified 1.7.3 SDK with built-in WASM, the v2 structured parser and full v2. Baselines ran separately and overlapped some preparation and training work. Treat timing as indicative and sensitive to machine load. The harness verifies machine metadata and corpus hashes when joining the runs. All detectors saw the same strings. OCR, page layout, browser capture and video rendering are outside the measurements.

A full value requires coverage of every UTF-16 position, including punctuation. Complete rows require full coverage of all annotated values. Character F1 compares unions of predicted and annotated intervals, ignoring category. Benign masked counts coverage of unannotated positions. Clean false alarms count rows with any prediction among rows without annotations. A dash means no clean inputs. The ScreenLeak sample contains 51 rows, including four clean rows. Original UI, original NVIDIA and ScreenLeak were used for diagnosing v1 and are regression sets. [Scoring implementation](../shared/benchmarks/metrics.mjs) · [ScreenLeak data](https://github.com/screenpipe/screenleak/blob/main/text/data/sample.jsonl)

## Training and selection

We trained four scikit-learn histogram gradient boosting classifiers from scratch on the Mac. Each used the same 1,800 public training documents and seed 17. The smaller-data control used the first 10,000 generated examples. Full fits used 50,000 generated examples. The normal fit saw 466,990 token candidates and 133 numeric features. The initial 71 features come from v1. New features describe field labels, neighboring words, casing, punctuation, structural matches and position. The parser independently protects recognized structured values. A positive token can expand over attached symbols, and nearby intervals merge. [Detector](tiny-v2.mjs) · [Feature extraction](training/features_v2.mjs)

V1 flagged 37,017 negative candidates and missed 15,236 positive candidates in the training partitions. Each received weight 2. The remaining candidates received weight 1. Labels derive from annotated overlap. Nano contributed no predictions or weights to training. We checked disjoint synthetic annotated values across splits, verified no identical case-folded rows across new partitions and verified disjoint NVIDIA IDs. [Generator](training/generate_v2.py)

| Variant | Synthetic rows | Trees × maximum leaves | Raw export | Fit seconds | Threshold | UI dev F1 | Doc dev F1 | Selection score |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Data control | 10,000 | 150 × 31 | 173,037 B | 9.11 | .30 | .9941 | .8723 | .9457 |
| Compact | 50,000 | 80 × 15 | 43,761 B | 7.29 | .25 | .9877 | .8068 | .9117 |
| Standard | 50,000 | 150 × 31 | 172,915 B | 15.75 | .25 | .9951 | .8554 | .9397 |
| Selected | 50,000 | 220 × 47 | 387,231 B | 22.31 | .30 | .9962 | .8815 | .9504 |

The final serialized JSON after threshold insertion and JavaScript number formatting is **387,196 bytes**. The two inference modules add 11,190 bytes total. Python and JavaScript probabilities agreed to within 2.23 × 10⁻¹⁶ across 39,076 development candidates per variant. The 21 explicit boundary fixtures passed for the parser and the integrated coverage checks.

The score weights mean development character F1 at 60%, critical full coverage at 25%, all-label full coverage at 10% and UI clean specificity at 5%, with an additional penalty for false alarms over 3%. Critical categories span credentials, links, PINs and connection strings. Thresholds ranged from .05 to .95 by .05. Among full-data exports below 900 KB, choose the smallest within .002 of the highest score. The threshold is an empirical decision cutoff. [Selection code](training/select_v2.mjs)

**Scaling decision** — At fixed 150-tree capacity, increasing generated examples from 10k to 50k improved UI development F1 by 0.11 percentage points and reduced document F1 by 1.69 points. I stopped at 50k. A better next experiment is adding multiword passphrases, cookies with optional attributes, unlabeled people and realistically clean window titles, then scoring a fresh layout holdout. The A100 was unnecessary for these CPU fits.

## Local usage

Keep the two JavaScript modules together. Load the selected weight file once. The result is a list of half-open UTF-16 offsets into the original input. The output excludes labels and does not infer a user's private preferences.

```js
import { readFileSync } from "node:fs";
import { detect } from "./v2/tiny-v2.mjs";

const model = JSON.parse(readFileSync("v2/models/blurrr-tiny-v2.json", "utf8"));
const text = "Password: Blue!Valley$42?";
const spans = detect(text, model); // [{ start: 10, end: 25 }]
```

The data card documents NVIDIA's attribution and license. The original model and code are licensed under the [Apache License 2.0](../LICENSE).

## Reproduce the run

From the repository root, the saved JSONL files support a full retrain without downloading NVIDIA's Parquet files. Use the existing Python 3.11 environment and Node 23.11, or bootstrap as described in [the v1 benchmark](../v1/BENCHMARK.md). The first benchmark command populates an ignored local cache. The second matches the machine and hashes of the test corpora and writes the comparison to `.cache/benchmark-v2.json`. Repeat both commands together when changing builds or timing conditions.

```sh
node v2/benchmarks/boundaries.mjs
node v2/training/features_v2.mjs
.venv/bin/python v2/training/train_v2.py
node v2/training/select_v2.mjs
node v2/benchmarks/boundaries.mjs v2/models/blurrr-tiny-v2.json
node v2/benchmarks/v2.mjs --baselines
node v2/benchmarks/v2.mjs
```

To rebuild the data itself, run the following first. Use the original 500-document v1 regression file in the project when generating the supplemental training partition.

```sh
mkdir -p .cache
rev=b70ffaf5ff39e079776134c5bf4381f00a9fd1ed
curl -fsSL -o .cache/nemotron-test.parquet "https://huggingface.co/datasets/nvidia/Nemotron-PII/resolve/$rev/data/test-00000-of-00001.parquet"
curl -fsSL -o .cache/nemotron-train.parquet "https://huggingface.co/datasets/nvidia/Nemotron-PII/resolve/$rev/data/train-00000-of-00001.parquet"
.venv/bin/python shared/training/public.py .cache/nemotron-test.parquet --fresh
.venv/bin/python v2/training/generate_v2.py .cache/nemotron-train.parquet
```

The feature cache is regenerated from the current tokenizer, parser and data. Rerun extraction before retraining whenever any of those change. Development-selected weights replace the local v2 export. Keep the v1 weights, detector and benchmark record for the baseline integrity checks.
