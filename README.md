# blurrr Tiny

Two CPU-trained text detectors for finding sensitive values in browser text. Each model returns character ranges for a caller to redact. The weights and JavaScript inference modules run locally. Both versions are research baselines for a future screen-sharing system.

| Version | Weights | Training | Held-out evidence |
|---|---:|---|---|
| [Tiny v1](v1/BENCHMARK.md) | [172 KB](v1/models/blurrr-tiny.json) | 150 boosted trees and 20,000 synthetic UI rows | 96.53% character F1 on its synthetic test. 74.49% on the public ScreenLeak sample. |
| [Tiny v2](v2/BENCHMARK.md) | [387 KB](v2/models/blurrr-tiny-v2.json) | 220 boosted trees, structured parsing, 50,000 synthetic UI rows and 1,800 NVIDIA training documents | 86.78% character F1 on 500 held-out NVIDIA documents. 69.32% on the same ScreenLeak sample. |

On the fresh NVIDIA sample, v2 fully covered 40 of 42 passwords, 19 of 28 cookies, and 23 of 23 API keys. Newmean Nano reached 73.50% character F1 on those documents and 84.10% on ScreenLeak. Tiny v2 can leave sensitive text exposed. These measurements cover text detection. Use the models with synthetic examples.

The standalone weights, inference code and benchmark records are also available on Hugging Face. [Tiny v1](https://huggingface.co/alankritsharma/blurrr-tiny-v1) · [Tiny v2](https://huggingface.co/alankritsharma/blurrr-tiny-v2)

## Repository layout

- [v1](v1/BENCHMARK.md) contains the original model, synthetic data, training scripts, [pre-training pilot results](v1/PILOT.md), the benchmark runners, and raw measurements.
- [v2](v2/BENCHMARK.md) contains the second model, [three additional fitted candidates](v2/models/candidates/README.md), the [dataset card](v2/data/README.md), the [boundary checks](v2/benchmarks/boundaries.mjs), and raw fit and benchmark results.
- [v3](v3/HOW_DATA_IS_CREATED.md) contains varied UI data with fictional private values for a future model, a guide to how it is created, its [data card](v3/data/README.md), generator and an independent check. It also has a [capture tool](v3/capture/README.md) for building a test set from real apps. No v3 model exists yet.
- [shared](shared/DATA.md) contains public evaluation subsets, their attribution, shared scoring code and the Newmean baseline adapter. It also has a runner and results for [two outside benchmarks](shared/benchmarks/OUTSIDE.md).
- [Next step](NEXT_STEP.md) describes the plan to try a teacher model.

## Run a detector

From the repository root with Node.js 23.11 or later:

```sh
node --input-type=module <<'JS'
import { readFileSync } from "node:fs";
import { detect } from "./v2/tiny-v2.mjs";

const model = JSON.parse(readFileSync("v2/models/blurrr-tiny-v2.json", "utf8"));
const text = "Password: Blue!Valley$42?";
console.log(detect(text, model));
JS
```

The returned ranges are half-open UTF-16 offsets. For browser inference, load the same JSON and keep the module paths shown in the repository. The inference modules use standard JavaScript and require no npm dependencies.

## Reproduce the results

See the versioned benchmark reports for exact stages and dependencies. Install the pinned npm dependencies and cache the public Newmean reference files locally before running the comparisons.

```sh
npm ci --ignore-scripts --no-audit --no-fund
mkdir -p .cache/nano
curl -fsSL -o .cache/nano/model_q4.onnx https://huggingface.co/newmean-ai/pii-nano/resolve/v1.1.0/onnx/model_q4.onnx
curl -fsSL -o .cache/nano/tokenizer.web.json https://huggingface.co/newmean-ai/pii-nano/resolve/v1.1.0/tokenizer.web.json
node v2/benchmarks/boundaries.mjs v2/models/blurrr-tiny-v2.json
node v1/benchmarks/run.mjs
node v2/benchmarks/v2.mjs --baselines
node v2/benchmarks/v2.mjs
```

The benchmark runs write fresh results under `.cache`. Archived measurements are in [v1/results](v1/results/) and [v2/results](v2/results/). The reports identify the hardware, input sets, scoring methods and observed failures. Read [data attribution and terms](shared/DATA.md) before redistributing data.

## License

The original code, model weights and synthetic data are licensed under the [Apache License 2.0](LICENSE). The NVIDIA Nemotron-PII and ScreenLeak subsets under `shared/data` and `v2/data` keep their upstream [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) licenses. The v3 round three files under `v3/data` contain text from GitLab (MIT), Gretel (Apache 2.0) and open-source code files, which keep their own licenses. See [data attribution](shared/DATA.md).
