# Round 10 archive guide

Open [comparison.html](comparison.html) locally in Chrome after downloading it. The offline dashboard includes all 26 frozen text configurations and the DOM comparisons. The [language follow-up](results/confirmation.json) is separate because its rules were developed after inspecting the first holdout.

## Files

- [Configuration roster](roster.json), [model assembly](models.mjs), [frozen inputs](freeze.json) and [exploratory rules](broad.mjs). Shared historical weights and runtime come from the [Round 7](../round-7/runtime/), [Round 8](../round-8/) and [Round 9](../round-9/) folders in this branch.
- [Mini](mini/) includes the INT8 export and the FP32 state dictionary as a NumPy archive. Load the NPZ with allow_pickle=False. The [specialists](experts/), [shadow verifier](verifier/), [DOM models](browser/) and [temporal policy](temporal/) include fitted parameters and source.
- [Specialist training](experts/train.jsonl) and [development](experts/dev.jsonl) contain 100,000 and 4,000 synthetic rows. [Temporal training](temporal/train.jsonl) contains 5,000 trajectories. [Primary holdout](blind/) and [confirmation](confirm/) contain 10,000 and 2,000 screens with labels, generators and replay indices.
- [Data exports](data/) contain the browser fixture specifications for training, testing and role changes, the browser feature matrix, 18,000 simulated session frames, the encoded Mini train and dev windows, verifier rows and both specialist matrices. Browser JSONL files contain parameters for fixtures.mjs. The floating-point matrices use the dimensions in shape.json. The source v3 corpus retains [its existing terms](../../v3/data/README.md).
- [Raw measurements](results/), [per-row failures](results/failures.json), [family counts](results/families.json), [examples](results/examples.json), [prior error catalogue](results/forensics.json) and [shadow review](results/shadow.json). Files ending in vp8.gz contain compressed decoded measurements, not playable video. Browser, temporal and extension checks include pilot and retry records where available.
- [Adaptive ZIP](extension/blurrr-Adaptive.zip) and [unpacked files](extension/unpacked/), [language ZIP](extension/blurrr-Adaptive-language.zip) and [unpacked files](extension/challenger/). See [demo instructions](extension/README.md). Only use fictional examples. Neither extension protects arbitrary websites.

## Check the archive

Run from the repository root using Node 23.11 or later. The preparation step builds a disposable layout with the historical imports under .cache/round89. It refreshes matching files and depends on the earlier research folders. Run the scripts inside that layout, not directly in the archive directory.

```sh
npm ci
npm install --no-save --package-lock=false playwright-core@1.66.1
(cd research/round-10 && shasum -a 256 -c SHA256SUMS)
node research/round-10/prepare.mjs
cd .cache/round89
(cd next/round10/blind && node validate.mjs)
(cd next/round10 && node mini/check.mjs w48-1001)
node next/round10/report.mjs
node next/round10/verify.mjs
node next/round10/check-challenger.mjs
node next/round10/check-dashboard.mjs
```

The dashboard smoke test uses desktop Chrome at the historical macOS application path. The other checks read archived results locally. The two detector parity checks cover 18,080 and 12,000 predictions respectively. Running the benchmark scripts without clearing their working results resumes prior measurements. Use a separate disposable copy to retrain or start a fresh measurement. The checks do not retrain the networks.
