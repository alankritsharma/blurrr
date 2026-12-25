# blurrr Round 7

[Execution plan](PLAN.md) · [Roadmap and literature](PROPOSAL.md) · [Evaluation](BENCHMARK.md) · [Chrome leaderboard](comparison.html) · [Raw results](results/) · [Dataset inventory](DATA.md) · [Technical notes](TECHNICAL-NOTES.md) · [Streaming lab](extension/README.md)

## Data and controls

- The PR9 snapshot is from the merged repository headed by commit `77b3fad0ed00d70f64624a544353ab0b123cdf03`. Run the contributor’s data checker from a checkout of that repository. The local snapshot contains the v3 data and generation scripts.
- [Controlled refits](runtime/next/round7/fits/README.md) keep R6 bases and policy fixed for the gate-only experiment. The full refit also updates both bases. It uses train predictions for the proposal classifier, which can make fit metrics optimistic. The refitted tree includes 74,000 additional previously published training rows.
- [Blind fixtures](data/README.md) were independently generated and checked against previous fixtures, including PR9. Model training and threshold calibration used previous training and development splits. The PR9 800-row benchmark and the 1,280-screen synthetic replication were scored after the freeze. Label rules between external and internal datasets differ.

## Development findings

R6 Recall fully covered 102/150 credentials with 12/150 clean false alarms on PR9 development data. Adding PR9 at the gate alone changed this to 103/150 and 4/150. The full hybrid refit covered 119/150 and flagged 1/150. It still covered only 1/19 long password examples. Generalized extraction for values before their cue, preceding lines and recovery-phrase boundaries brought the retrained hybrid to 149/150 with 1/150 false alarms. Inspect [development choices](results/development.json) for the frozen selection, including the comparison to a more aggressive Mini fusion.

### Mini experiments

The network uses convolution and shared bidirectional attention, token-level privacy logits and left/right boundary heads. Tokens use four fixed hash features over the literal, case, length and edge fragments. It approximates finer spans at token boundaries and preserves offsets in the original UTF-16 text. Unlike the prior CNN, this implementation operates on lexical, number, punctuation and whitespace units. The rule path handles some long or structured values independently. It uses about 500,000 learned parameters and quantizes per exported weight row to INT8. The runtime expands weights once into WASM memory. It scores all changed input text and accepts no candidates from the prior classifier in standalone mode.

| Arm | Objective |
| --- | --- |
| Plain | Weighted token classification |
| Span | Same seed and data, plus boundary heads and a maximum loss for the least-covered credential position in a training window |
| Paired | Span objective with additional contrast between positives and public twins in the same batch |
| Distill | Paired training plus a small auxiliary hard-label loss from the offline teacher on sampled training rows |

All arms oversample PR9 windows and see the same mixed set of individual and paired batches. The paired objective operates on each row’s highest valid token logit. The boundary objective scores available token endpoints. The whole-span surrogate takes the maximum of credential token losses within a window. These are engineering approximations to the original proposal. This first pass uses one seed, rather than a multi-seed ablation. Dataset annotation coverage is logged by source, with the current binary classifier trained on each source’s provided spans. It has no class-specific unknown-label loss. Blind results measure the complete detector including thresholds and decoding, so differences between arms also include their calibration choices.

### Teacher and hardware

The supplied DGX hostname was reachable. It has eight **A100-SXM4-40GB** GPUs. Two immediate Slurm requests could not allocate a single GPU. The later scheduling estimate placed a 25-minute request in February. No GPU job was left queued. The Mac has 8 GB of unified memory. Gemma 4 31B would need about 15.5 GB for raw 4-bit weight values, plus quantization overhead, activations, the runtime and KV cache. It is a reasonable short-context candidate for an available 40 GB A100. We did not measure it on either device. [Gemma model card](https://huggingface.co/google/gemma-4-31B-it) · [A100 specifications](https://www.nvidia.com/en-us/data-center/a100/).

We used Newmean Large Q4E v1.1.0, which fits the Mac and has an existing verified local runtime. It is an encoder benchmark and a source of optional auxiliary labels. On PR9 development it protected 111/150 credentials and flagged 55/150 clean screens. This is weaker than the refitted hybrid on both metrics. For the matched distillation arm, the teacher labeled 2,644 sampled training rows. Ground-truth spans retained the primary loss. Thresholds used only development. A single teacher kept this test small and avoided a second unmeasured model. [Teacher model card](https://huggingface.co/newmean-ai/pii-large) · [Teacher metrics](results/teacher.json).

## Demonstration build

[Download the local Round 7 demo](extension/blurrr-round7-demo.zip) or load the [unpacked extension](extension/unpacked/) in Chrome’s extension manager. The audience output passed 19 control checks including right-click re-masking, scoped reveals, blackout, missing heartbeat and navigation. Chrome did not confirm the requested lifecycle freeze event. The separate paced test decoded all 192 scheduled frames per policy. Both learned and cue policies had zero observed exposures in 12 private clips. Both kept four final states on HOLD and obscured 23.8% of public ink in the untimed experiment. The cue policy is the simpler reference. [Selected stream report](extension/selected.md).

## Reproduce

Run from the historical workspace root with Node 23, Google Chrome, the pinned Python environments, the local R6 model dependencies, the Nano files and the v3 snapshot.

```sh
node next/round7/blind/validate.mjs
node next/round7/blind/generate.mjs
node next/round7/analyze.mjs
node next/round7/report.mjs
node next/round7/stream/build.mjs
```

Training commands are documented for [the refit](runtime/next/round7/fits/README.md). For Mini, run `node mini/prepare.mjs`, `../byte/.venv/bin/python mini/train.py paired plain span distill`, `sh mini/build.sh`, and `node mini/check.mjs plain span paired distill` from `next/round7`. Execute the teacher script from the workspace root after fetching the verified teacher files. Full training writes new model files. Use a disposable workspace copy if preserving the benchmark lock.

```sh
mkdir -p .cache/teacher7
curl -fsSL -o .cache/teacher7/model_q4e.onnx https://huggingface.co/newmean-ai/pii-large/resolve/v1.1.0/onnx/model_q4e.onnx
curl -fsSL -o .cache/teacher7/tokenizer.web.json https://huggingface.co/newmean-ai/pii-large/resolve/v1.1.0/tokenizer.web.json
node next/round7/teacher.mjs
```

The teacher model file hash is `576a030d803517d21423a2dc97d7a83fcb68563eec768ee7fbb0d95da91def40`. The tokenizer hash is `11838f41d00124e43170c8f4e6d025ac5ea301ffee40bc0508b1a412c4fbf11d`. The SDK verifies both. The private train labels and intermediate checkpoints are local in `.cache`.

`node next/round7/run.mjs` resumes missing Chrome runs with the existing freeze and verifies the hashes. It preserves completed measurements. Use a separate workspace for timing replications. The external runner follows PR8’s pinned [download instructions](https://github.com/alankritsharma/blurrr/blob/main/shared/benchmarks/OUTSIDE.md). Use `node next/round7/outside.mjs wide r6-recall r7-selected mini-span --out next/round7/results/outside.json` to reproduce the external measurements.

Chrome traffic was intercepted to local assets during the bench. Streaming uses local synthetic content. The supported extension is an experiment for a reproduced scene. Broader tab capture, pixels in arbitrary web pages and remote receiving are outside the measured scope.
