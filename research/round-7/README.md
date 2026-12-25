# Round 7 · Complete-span detection in Chrome

[Interactive leaderboard](comparison.html) · [Benchmark](BENCHMARK.md) · [Methods](METHODS.md) · [Raw results](results/) · [Failure analysis](failure-analysis/) · [Chrome extension](extension/)

**Experimental research. None of the 46 configurations passed every release check.** The selected detector combines the fully retrained hybrid with extra credential extraction rules. The broad Mini fusion attained the highest recall on the fresh evaluation and masked more public text.

| Configuration | Complete credentials | Clean false alarms | Static decoded leak screens | Text p95 | Weights |
| --- | ---: | ---: | ---: | ---: | ---: |
| R7 retrained hybrid + rules | 481/520 | 91/640 | 39 | 1.44 ms | 300 KB |
| R7 hybrid + broad Mini | 491/520 | 344/640 | 29 | 1.57 ms | 840 KB |
| R6 Recall | 438/520 | 164/640 | 82 | 1.42 ms | 299 KB |
| Wide Hybrid | 430/520 | 88/640 | 90 | 1.49 ms | 299 KB |

## What is included

- [Four Mini variants](runtime/next/round7/mini/) with original INT8 browser exports, FP32 parameters in compressed NumPy archives, training code and calibration.
- [All controlled fits](runtime/next/round7/fits/) with proposal classifiers, the re-trained tree, the FP32 and INT8 CNN exports and fit logs. The rule and fusion configurations share these weights.
- [Portable inference assets](runtime/) for the full historical and new roster, using existing repository weights for Tiny v1 and v2 and the pinned Newmean Nano dependency.
- [Frozen results](results/) for 46 configurations and the perfect-label control, with raw predictions, VP8 measurements, replay records, external text metrics, development comparisons and hashes.
- [Independent fixture files](data/) and [PR9](../../v3/data/README.md) lineage. Published datasets keep their source terms. The two licensed external test corpora and third-party teacher weights remain separately downloadable.
- [Unpacked MV3 demo](extension/unpacked/) and a [downloadable ZIP](extension/blurrr-round7-demo.zip) with a presenter view, scoped reveal controls and a separate protected audience window. Use fictional examples. The [receiver audit](extension/selected.md) includes the untimed and paced results.

## Verify the archive

From a repository checkout, use Node.js 23.11 or newer. Open `comparison.html` directly in Chrome for the offline leaderboard.

```sh
cd research/round-7
node data/validate.mjs
node data/generate.mjs
node scripts/verify.mjs
```

These checks validate the fixtures, verify the original freeze and archived Chrome runs, recompute credential and false alarm totals, compare the selected detector’s outputs on both sets, and check both extension bundles.

## Replay the benchmark

Follow the [root setup](../../README.md#reproduce-the-results) to install pinned Newmean dependencies and download Nano. Then run from the Round 7 directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/replay.mjs
node scripts/replay.mjs refit-anchors7 fusion-wide7 wide --video
node extension/check-packaged.mjs
```

The Chrome runner defaults to installed macOS Chrome. Set `CHROME` to an alternate executable. Omitting model IDs replays all 46. Add `--smoke` for eight rows per test set or `--video` for local decoding and paced replay. Fresh measurements go under `.cache`. Load `extension/unpacked` in Chrome’s extension manager for the synthetic demo. The [original workspace protocol](protocol/) is retained for training and provenance. [Methods](METHODS.md) documents commands in that workspace layout.

[Round 5 archive](../round-5/) · [Round 6 archive](../round-6/) · [Round 7 proposal](PROPOSAL.md) · [Data attribution](../../shared/DATA.md)
