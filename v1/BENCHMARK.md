# blurrr Tiny v1 · Local benchmark

**Tiny is a 171,904-byte model trained from scratch on this Mac.** Its JavaScript detector adds 3,542 bytes. The detector was fast on short UI strings and outperformed the baselines on our generated text. Newmean Nano had higher character F1 on both public datasets. Tiny is a research baseline. It misses complete passwords and cookies, which rules out relying on it alone for live sharing.

## Results on Apple M2

| Dataset | Detector | Full spans covered ↑ | All spans in row ↑ | Precision ↑ | Recall ↑ | F1 ↑ | Benign masked ↓ | p50 / p95 ms ↓ |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Synthetic | Rules | 322/1741 (18.50%) | 218/1452 | 99.00% | 28.06% | 0.437 | 0.12% | 0.0018 / 0.0037 |
| Synthetic | Tiny | 1732/1741 (99.48%) | 1443/1452 | 93.41% | 99.85% | 0.965 | 2.86% | 0.1346 / 0.2540 |
| Synthetic | Nano | 1699/1741 (97.59%) | 1410/1452 | 83.19% | 98.94% | 0.904 | 8.11% | 8.2167 / 14.5634 |
| ScreenLeak | Rules | 3/63 (4.76%) | 3/47 | 100.00% | 8.12% | 0.150 | 0.00% | 0.0015 / 0.0028 |
| ScreenLeak | Tiny | 31/63 (49.21%) | 21/47 | 83.65% | 67.13% | 0.745 | 18.99% | 0.0987 / 0.3107 |
| ScreenLeak | Nano | 42/63 (66.67%) | 30/47 | 91.02% | 78.16% | 0.841 | 11.16% | 6.6837 / 11.6230 |
| Nemotron | Rules | 229/4319 (5.30%) | 0/500 | 99.72% | 9.22% | 0.169 | 0.00% | 0.0123 / 0.0449 |
| Nemotron | Tiny | 2625/4319 (60.78%) | 56/500 | 46.24% | 72.02% | 0.563 | 12.00% | 2.0376 / 7.3359 |
| Nemotron | Nano | 2546/4319 (58.95%) | 52/500 | 81.31% | 65.26% | 0.724 | 2.15% | 68.8042 / 304.2748 |

- **Full span** means every position of the annotated value was covered, including punctuation. The row measure requires complete coverage of every gold span and excludes clean rows. A detector can inflate both measures by hiding extra text.
- **Precision, recall and F1** compare the union of predicted and annotated masks across all UTF-16 units. Benign masked is the fraction of unannotated units hidden. Entity type is ignored. Every published label counts, including categories outside Tiny's training scope. The category table shows performance on comparable classes.
- **False alarms on clean rows** occurred on 8/548 for the rules, 76/548 for Tiny and 189/548 for Nano on our synthetic test. ScreenLeak had only four clean rows, with 0, 2 and 3 false alarms respectively. Every sampled Nemotron document has an annotation.
- **Language breakdown** on generated English and German examples gives Tiny F1 of .978 and .953 respectively. The benign masking rates were 1.78% and 3.82%. This is evidence about the generator's formats, with limited evidence for other layouts.
- **Timing** uses Node.js 23.11.0 on Apple M2, one sequential pass of identical examples per detector after 100 development warm-ups. Each call includes feature extraction or tokenization, inference and span assembly. No model loading, DOM access, OCR, capture, composition, video encoding or network time is included. Per-row timings are single-run measurements. Small differences near timer resolution are noisy. The longer Nemotron documents cost more per row.
- **Baselines** use the original five regexes from the pilot, and [Newmean Nano](https://huggingface.co/newmean-ai/pii-nano) v1.1.0 through SDK 1.7.3, Q4 built-in WebAssembly engine, default sensitivity and no optional regexes. Local verified Nano weights occupy 2,602,752 bytes plus 810,589 bytes for tokenization. Tiny weights are 15.1× smaller. The simple rules cover a narrower set of formats than either model. [Baseline code](../shared/benchmarks/baselines.mjs) · [Evaluation](benchmarks/run.mjs) · [All metrics and model hashes](results/benchmark.json)

## Failure analysis

Tiny's 99.48% synthetic full-span coverage fell to 49.21% on ScreenLeak. It caught seven of fourteen people and missed all annotated handles and private URLs. The 51 examples are useful failure cases, too few for a stable ranking by class.

On Nemotron, Tiny covered 79 more complete spans than Nano while masking substantially more unannotated text. It hid every annotated value in only 56 of 500 documents. The critical weakness is password boundaries. Among 31 incomplete passwords, 17 left only non-alphanumeric symbols outside the mask. Only two were entirely unmasked. The tokenizer splits on punctuation that is common inside secrets. Both learned detectors missed full coverage of all 12 annotated cookies. The next experiment should use whole-value proposals for credential assignments and cookie headers, varied punctuation in the generator and a fresh evaluation slice. Keep these reported cases as regression examples.

## Complete values by category

Counts below use the original annotations. The document section highlights categories close to Tiny's scope. The raw report includes every category.

| Dataset | Label | Annotated | Rules | Tiny | Nano |
|---|---|---:|---:|---:|---:|
| Synthetic | person | 349 | 0 | 340 | 345 |
| Synthetic | address | 202 | 0 | 202 | 195 |
| Synthetic | secret | 506 | 20 | 506 | 483 |
| Synthetic | email | 325 | 289 | 325 | 325 |
| Synthetic | phone | 182 | 0 | 182 | 182 |
| Synthetic | otp | 177 | 13 | 177 | 169 |
| ScreenLeak | private_person | 14 | 0 | 7 | 12 |
| ScreenLeak | private_email | 3 | 3 | 2 | 3 |
| ScreenLeak | private_phone | 3 | 0 | 2 | 2 |
| ScreenLeak | private_address | 3 | 0 | 2 | 3 |
| ScreenLeak | private_url | 3 | 0 | 0 | 3 |
| ScreenLeak | private_company | 4 | 0 | 2 | 0 |
| ScreenLeak | private_repo | 4 | 0 | 3 | 2 |
| ScreenLeak | private_handle | 4 | 0 | 0 | 4 |
| ScreenLeak | private_channel | 3 | 0 | 0 | 0 |
| ScreenLeak | private_id | 11 | 0 | 7 | 8 |
| ScreenLeak | secret | 3 | 0 | 2 | 3 |
| ScreenLeak | private_date | 4 | 0 | 4 | 2 |
| ScreenLeak | private_sensitive | 4 | 0 | 0 | 0 |
| Nemotron | phone_number | 124 | 0 | 116 | 124 |
| Nemotron | street_address | 109 | 0 | 69 | 96 |
| Nemotron | email | 215 | 215 | 215 | 212 |
| Nemotron | password | 43 | 8 | 12 | 42 |
| Nemotron | first_name | 449 | 0 | 288 | 397 |
| Nemotron | last_name | 300 | 0 | 234 | 281 |
| Nemotron | api_key | 21 | 6 | 21 | 21 |
| Nemotron | http_cookie | 12 | 0 | 0 | 0 |
| Nemotron | pin | 33 | 0 | 31 | 27 |

## How to use the model

Load [the detector](tiny.mjs) and [the exported trees](models/blurrr-tiny.json) in a browser module. The detector returns half-open UTF-16 offsets in the original text. It has no runtime package dependencies.

```js
import { detect } from "./v1/tiny.mjs";
const response = await fetch("./v1/models/blurrr-tiny.json");
if (!response.ok) throw new Error("Cannot load Tiny");
const model = await response.json();
const text = "Email: hello@example.test";
const spans = detect(text, model); // [{ start: 7, end: 25 }]
```

## Training

The [generator](training/generate.py) produces an even English/German split with 20,000 training, 2,000 development and 2,000 test examples. Each JSONL row has an ID, language, text and zero or more labeled intervals. The generator varies field order, separators, casing through field names, value formats, label-free examples and multi-field layouts. Public project identifiers, versions and empty credential fields are negatives. Rendering templates differ across partitions except for bare values. Vocabulary and value construction are intentionally shared. I checked for duplicate full texts and repeated annotated values across synthetic splits. Neither check found overlap. The generator's limited grammar and repeated formatting make this an easier task than arbitrary screen text.

[Training](training/train.py) starts a fresh scikit-learn histogram gradient boosting classifier. A deterministic JavaScript tokenizer proposes individual tokens, emails and formatted numbers. The 71 features describe token shape, neighboring shapes, field context, position and punctuation. A candidate is positive if it overlaps a marked interval. The model learns one binary decision per candidate. Nearby positive tokens merge over short gaps containing spaces or common punctuation. It outputs mask locations, with no category predictions. Truncated tokens and missing punctuation can prevent full coverage.

The fit used 96,474 candidates, 150 trees, at most 31 leaves per tree, learning rate 0.05, L2 regularization 1 and seed 17. Maximizing candidate F2 over thresholds 0.01 through 0.99 on 11,065 development candidates selected 0.16. F2 was 0.9782. Training took 2.85 seconds excluding data generation, feature extraction and export. The maximum absolute probability difference between Python and JavaScript was 1.11 × 10⁻¹⁶, with zero changed development decisions. [Fit record](results/training.json)

## Data provenance

- [Training](data/train.jsonl), [development](data/dev.jsonl) and [test](data/test.jsonl) are locally generated fixtures, seed 731. Neither external corpus nor Newmean predictions contributed to fitting or threshold selection.
- Louis Beaumont (2026), *ScreenLeak: A Multi-Modal Benchmark for Sensitive Information Disclosure in Computer-Use Agents*. The [local copy](../shared/data/screenleak.jsonl) is the complete 51-row public sample, Git blob `55ba77571aeff21fb416fc5a7fc12e23bf2c7c52`. The benchmark reads window text and maps each unique labeled substring to offsets. This is a separate scoring protocol from the project's 422-case leaderboard. [Source](https://github.com/screenpipe/screenleak/blob/main/text/data/sample.jsonl) · [Data license](https://github.com/screenpipe/screenleak/blob/main/LICENSE-DATA)
- NVIDIA, *Nemotron-PII*, revision `b70ffaf5ff39e079776134c5bf4381f00a9fd1ed`. The test file repeats its 50,000 IDs in the same order. The [sampler](../shared/training/public.py) takes 500 unique documents without replacement from the first half, seed 1942. The [local subset](../shared/data/nemotron.jsonl) retains ID, row index, text and annotations converted to UTF-16. It discards unrelated metadata. All selected annotations matched their substrings after case folding and converting numeric annotations to strings. [Source and terms](https://huggingface.co/datasets/nvidia/Nemotron-PII)
- Both public datasets are synthetic and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The results describe text extraction and masking on these fixtures. No live screen or real user session was recorded.

## Reproduce from the project root

Run the following commands from the repository root. Training regenerates the JSON model and fit record. The benchmark writes its new measurements to `.cache/benchmark-v1.json`.

```sh
uv venv --python python3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt
npm ci --ignore-scripts --no-audit --no-fund
mkdir -p .cache/nano
curl -fsSL -o .cache/nano/model_q4.onnx https://huggingface.co/newmean-ai/pii-nano/resolve/v1.1.0/onnx/model_q4.onnx
curl -fsSL -o .cache/nano/tokenizer.web.json https://huggingface.co/newmean-ai/pii-nano/resolve/v1.1.0/tokenizer.web.json
.venv/bin/python v1/training/generate.py
.venv/bin/python v1/training/train.py
node v1/benchmarks/run.mjs
```

To reconstruct the optional public document sample from the upstream file, use the pinned download and sampler below. The sampler checks the file hash.

```sh
curl -fsSL -o .cache/nemotron.parquet https://huggingface.co/datasets/nvidia/Nemotron-PII/resolve/b70ffaf5ff39e079776134c5bf4381f00a9fd1ed/data/test-00000-of-00001.parquet
.venv/bin/python shared/training/public.py .cache/nemotron.parquet
```
