# Replaying the Round 8 and 9 archive

The two folders share the [Round 7 runtime](../round-7/runtime/), [Round 7 fixtures](../round-7/data/) and [v3 training and evaluation splits](../../v3/data/) already in this branch. See the original dataset terms there. No browser history, live screen recordings, real user data or external teacher weights are required.

Download a comparison.html and open it directly in Chrome. For local checks use Node 23.11 or later and the repository's locked dependencies. From the repository root run

```sh
npm ci
npm install --no-save --package-lock=false playwright-core@1.66.1
node research/round-9/prepare.mjs
node research/round-9/check-archive.mjs
cd .cache/round89
node next/round8/report.mjs
node next/round8/audit.mjs
node next/round9/report.mjs
node next/round9/verify.mjs
node next/round9/verify.mjs --additive
node next/round9/families.mjs
```

The dashboard smoke test uses desktop Chrome on macOS, with a CHROME path override. The report and parity checks run locally without a GPU. prepare.mjs creates a disposable working layout, copies published data and runtime files, and supplies a scoring adapter for the historical relative imports. Rerunning preparation replaces matching working files. The original workspace commands in each README refer to this layout. A fresh Chrome run needs empty benchmark output folders in a disposable copy. The historical Chrome launcher assumes the macOS Chrome path.

## Inventory

- Both rounds include inference sources, INT8 exports, fitted JSON models and shared kernels. The four newly trained neural checkpoints are in mini/fp32 as compressed NumPy state dictionaries without pickle. Load with numpy.load and allow_pickle=False. The shared width-48 seed 701 is [Round 7 span](../round-7/runtime/next/round7/mini/fp32/span.npz).
- [Round 8](../round-8/) includes the 144-screen stress export, five configurations, pilot records and the threshold audit. [Round 9 training data](data/) includes 6,000 boundary examples, 1,392 verifier training and development examples and 13,611 contextual feature records. [Held-out data](blind/) includes 6,000 screens, pairing and replay indices.
- [Results](results/) include all 31 text runs, static receiver mappings and measurements, paced trials, follow-ups, verifier regressions and extension screenshots. The files named vp8.gz contain decoded measurements in JSON, not video footage. See the README for interrupted diagnostic chunks. The two demo ZIPs and matching directories are synthetic only.
- Original training recipes require the earlier training environments and regenerated intermediate matrices. The archive excludes disposable feature caches, Python environments and compiler caches. SHA256SUMS in each folder covers the published files. Run shasum -a 256 -c SHA256SUMS inside the corresponding folder.
