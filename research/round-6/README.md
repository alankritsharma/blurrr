# Round 6 · Credential recall and false masking in Chrome

**Experimental results. No detector passed every safety check.** The highest-recall configuration exposed 17 passwords after video decoding. Use synthetic data for demonstrations.

[Benchmark](BENCHMARK.md) · [Methods and dataset attribution](METHODS.md) · [Raw results](results/) · [Failure examples](failure-analysis/) · [Model code and weights](runtime/next/round6/)

![Round 6 leaderboard in Chrome](results/comparison.png)

## Review the comparison

Open [comparison.html](comparison.html) locally in Chrome after checking out the branch. The dashboard works offline. All 34 configurations saw the same 2,080 synthetic screens on an Apple M2. A credential counts as protected only when every character is covered. A clean screen counts as a false alarm if any text is masked.

```sh
git fetch origin research/round-6-credentials
git switch research/round-6-credentials
cd research/round-6
```

| Configuration | Complete credentials | False alarms | Public ink lost | Text p95 |
|---|---:|---:|---:|---:|
| R6 Recall | 903/920 | 219/1,040 | 8.48% | 1.130 ms |
| Round 5 Wide | 901/920 | 216/1,040 | 7.29% | 1.075 ms |
| R6 Selective | 899/920 | 149/1,040 | 6.38% | 1.085 ms |
| R6 Control | 899/920 | 210/1,040 | 7.67% | 1.055 ms |

**R6 Selective was chosen on development data.** Comparing it with Control isolates the effect of Vinayak Joshi’s [6,000 additional training rows](https://github.com/alankritsharma/blurrr/pull/5). They removed 61 net false alarms with unchanged credential coverage. On the separate 800-row public-source text test, alarms fell from 47 to 33 and protected credentials fell from 148/154 to 146/154.

**R6 Recall led on the fresh test.** It shares Selective’s weights and changes the masking policy. Relative to Wide, it recovered two credentials and added three net false alarms. All 17 remaining password misses came from a conversational layout with the value before the explanation. Two replay episodes had unresolved frames. The small recall difference may depend on the sampled layouts.

## Inspect failures

Start with the [17 Recall misses](failure-analysis/recall6-misses.jsonl) or [Selective false alarms](failure-analysis/plus6-alarms.jsonl). Each record includes a synthetic private screen, its public twin and predictions from four detectors. The alarm files cover the 920 credential pairs only. The table above includes another 120 noncredential controls. The [full pairs](results/credential-pairs.jsonl) and the fresh and source change logs in [results](results/) support further analysis. Use these examples for regression testing and reserve new layouts for the next blind comparison.

## Verify the published evidence

From this directory with Node 23.11, run the following without installing packages.

```sh
node data/validate.mjs
node data/generate.mjs
node scripts/verify.mjs
```

The first two commands check the historical overlap audit and regenerate the fixtures in memory. The final command verifies the frozen file hashes, checks all 34 compressed runs against the leaderboard and recomputes complete credential and clean alarm counts on both test sets. It also runs Wide, Control, Selective and Recall locally and compares every predicted interval with the saved Chrome output.

To retrain the two classifiers in a disposable copy, use an environment with the [pinned Python dependencies](../../requirements.txt).

```sh
cp -R runtime retrain
cd retrain
node next/round6/features.mjs
OMP_NUM_THREADS=3 python3 next/round6/train.py
cmp next/round6/control.json ../runtime/next/round6/control.json
cmp next/round6/plus.json ../runtime/next/round6/plus.json
```

The [original experiment scripts](protocol/) preserve the workspace paths used for the selection lock and are included for inspection. The packaged runtime adapts feature input paths to this repository. Historical fixtures in [history](history/) come from [Round 5](https://github.com/alankritsharma/blurrr/pull/6). The archive supports local text verification. Fresh Chrome video timings require the full research workspace and historical model runtimes. This snapshot adds no extension release and makes no live meeting safety claim.
