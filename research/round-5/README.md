# Round 5 · Experimental Chrome redaction

**Research snapshot. No detector passed every safety gate.** Use synthetic examples only. This branch leaves the published Tiny v1 and v2 releases unchanged.

[Benchmark](BENCHMARK.md) · [Dataset design and next experiments](DATASET-IMPROVEMENTS.md) · [Failure counts](failure-analysis/counts.csv) · [Raw measurements](results/) · [Local extension](extension/)

![Chrome comparison of the frozen models](results/comparison.png)

## Start here

From a clone of blurrr, fetch the branch and open the self-contained [comparison](comparison.html) locally in Chrome. The dashboard ranks 31 configurations on identical inputs. Choose a model to inspect layouts, languages, labels and synthetic failure examples.

```sh
git fetch origin research/round-5-hybrid
git switch research/round-5-hybrid
cd research/round-5
```

| Configuration | Passwords | OTPs | All credentials | Clean alarms | Text p95 |
|---|---:|---:|---:|---:|---:|
| Wide hybrid | 589/600 | 600/600 | 1,261/1,272 | 333/1,320 | 1.125 ms |
| Context hybrid | 582/600 | 547/600 | 1,201/1,272 | 203/1,320 | 1.080 ms |
| Original varied hybrid | 575/600 | 542/600 | 1,189/1,272 | 1,003/1,320 | 0.460 ms |

**Wide led on credential recall.** It exposed 11 passwords after VP8 decoding. Its 20-episode replay showed zero target leaks, illustrating why the longer static test matters. **Context was the preselected model** and remains in the demo. It reduced false alarms at the cost of more missed secrets. The headline cards on the dashboard show this frozen choice. The ranked table shows the measured winner.

For dataset work, open [the 11 missed passwords](failure-analysis/wide-target-misses.jsonl) and the [failure guide](failure-analysis/README.md). Treat these examples as regression cases. Reserve new app and layout families for the next blind comparison.

## Reproduce the evidence

Run from this directory with Node 23 or newer. The first three commands need no dependencies. They verify the data and rederive every failure export against the hashed raw Chrome files. The fourth command regenerates the exports.

```sh
node data/validate.mjs
node data/generate.mjs
node scripts/failures.mjs --check
node scripts/failures.mjs
```

Each model's compressed JSON includes ordered text predictions, frame measurements and the real-time replay. The [summary](results/comparison.json) includes domain scores, latency, failures, intervals and per-run hashes. The [freeze](results/freeze.json) records the original research workspace paths and hashes. The portable replay repackages the same inference assets and compares output intervals to those records. It does not retrain the models. The raw lock describes the original experiment and is preserved for provenance.

For Chrome replay, install the locked Playwright Core dependency here. The default executable is Google Chrome on macOS. Set the CHROME environment variable to override it. Run the following to check the two main variants without Nano.

```sh
npm ci
mkdir -p .cache
node scripts/replay.mjs wide contextual
node scripts/dashboard-test.mjs
node scripts/ext-test.mjs
node scripts/lifecycle-test.mjs
```

For all 31 models also install the repository root dependencies and fetch the two Nano files using the [root instructions](../../README.md). Nano weights and third-party runtime packages are excluded from this snapshot. Run from here after setup.

```sh
node scripts/replay.mjs --smoke
node scripts/replay.mjs --text
node scripts/replay.mjs
```

Smoke checks the first eight rows per detector. Text runs all rows without video. The full command also renders and decodes each screen and runs the paced 1080p replay. Outputs go to the ignored .cache directory. Set aside time for the full run. Timing depends on CPU load and Chrome version. The browser serves local assets from runtime and extension, sharing the varied tree, byte network and proposal scorer. The extension folder must remain intact.

## Synthetic extension demo

Load [extension](extension/) as an unpacked extension in Chrome developer mode. Click its icon, open the separate audience window, verify the test card, then start. Right-click a value or a selection to reveal or redact it. Escape blacks out the audience. Never share the presenter view. This is a fixed synthetic rehearsal without live tab capture. The demo adds explicit masks for known fictional private fields. These masks did not enter the model benchmark.

The [extension checks](results/extension.json) covered 14 states including selection reveal, re-redaction, repeated reveal cycles, missing heartbeat and navigation. In the [offline lifecycle test](results/lifecycle.json), Chrome did not emit a freeze event. Blackout on actual browser freeze remains unverified. Local VP8 decoding does not measure a remote meeting client.
