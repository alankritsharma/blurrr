# blurrr Round 9 • Hybrid 1M

[Offline benchmark](comparison.html) · [Raw results](results/) · [Archive checks](../round-9/ARCHIVE.md) · [Failure analysis](results/failures.json) · [Held-out data](blind/) · [Additive ZIP](blurrr-Hybrid-1M-additive.zip) · [Verifier ZIP](blurrr-Hybrid-1M.zip)

**Synthetic demos only.** The additive variant retained every Fixed protection and reduced holdout leaks from 328 to 227. Both variants still leaked on 31 replay frames.

This is a local synthetic research benchmark. The demo extension displays synthetic fields only. Never rely on these predictions to protect a real stream. The default Round 8 installation is unchanged. No remote teacher, external GPU, or new contributor data was used.

## Experiment map

1. **Evaluation.** The 31 configurations and primary 970,174-byte candidate were locked in freeze.json before the independent files were used. Fixed reuses the historical detector. Main (1,280 rows) and target (800 rows) are regression suites. New holdout (6,000 rows) is the independent synthetic test. See blind/README.md for the 30 correlated families. The release requirement is zero missed credentials and zero unavailable frames with no fully blanked clean screens.
2. **Mini.** Three width-48 runs, seeds 701 (existing), 902 and 903, plus historical width 128 and 192. All five standalone models use separate development-selected thresholds from curves.json. miniDefault uses zero, miniRules adds the anchor and wrapped rules. The training objective and tokenizer match Round 8. Fixed width is a control for seed variability. The selected 701 seed had highest credential coverage among the calibrated 48s.
3. **Candidates.** spans/ adds authentication numbers and passphrase candidates, including adjacent rows. candidate isolates this change.
4. **Verification.** lr, treeVerifier and nn filter Fixed proposals. See verifier/README.md. These experiments can remove masks. Use only in offline tests. The packaged synthetic demonstration includes the NN verifier for exact candidate parity. A live implementation must preserve hard locks through every merge and fall back to protected output when uncertain. Training features from the existing frozen base are partly in-sample, not out-of-fold.
5. **Boundaries.** boundary uses an exact-window classifier trained on 371,648 windows. span combines candidate and boundary recovery. Both preserve existing masks. tiny adds the NN verifier before span. There is no learned shrinking of partial masks.
6. **Capacity.** scale.py increases the residual detector to 360 and 690 iterations and independently increases the ranking gate to 225 iterations. biggerTree and biggerGate isolate each change. medium combines both with the learned context gate. large and xl change the tree and neural width together, so those comparisons do not isolate width. Weight counts include fitted JSON and INT8 weights, exclude shared code, WASM and runtime expansion.
7. **Browser.** dom/ compares visible fields, DOM metadata and layout using the same two detectors. The lab extracts live DOM context then paints fields for VP8 evaluation. Actual website capture and conferencing services remain untested.
8. **Routing.** Hybrid 1M runs Fixed, filters eligible regions, adds candidate and boundary recovery, then runs the 48-wide INT8 contextual network on authentication cues or numerical masks. A new boosted model scores Mini additions from token scores, region shape, overlap and local context. Its 13,611 training proposals come from the historical training set. The acceptance cutoff was tuned on development for complete recall then public loss (tuning.json). always disables conditional routing. noVerifier retains all original masks. noContextGate uses the standalone Mini cutoff. The learned gate can reject an addition even when the contextual expert runs.
9. **Holdout.** An isolated author generated matched private and public examples without inspecting detectors. families.mjs counts exact overlap with v3 train/dev and newly generated training examples. This does not exclude semantic similarities, nor does it test all older training corpora.
10. **Receiver.** run.mjs passes only text into local Chrome inference. Each static row and unique mask geometry is rendered, VP8 encoded, decoded and scored once, then reused for every identical decision on that row. This is a shared static measurement, not an independent video per model. The seven preselected finalists also receive separate paced 1080p 30 fps replays on the old and new fixtures. Each replay uses 228 frames. Bright surviving credential pixels count as leaks. Loss measures missing public ink in decoded frames. Full masks and regressions use text geometry. Latency is per input after warmup, not capture-to-display. A single run is sensitive to machine load.

## Local reproduction

From the workspace root with existing caches, environments and Chrome. Use a disposable copy for retraining. The frozen hashes are for the existing weights. A new training run requires a separate results directory and a fresh freeze.

- See spans/README.md and verifier/README.md for the two component fits. Run sh next/round9/train.sh for the additional Mini seeds. Run OMP_NUM_THREADS=2 .venv/bin/python next/round9/scale.py for the larger gates and trees.
- Run node next/round9/context-train.mjs then OMP_NUM_THREADS=2 .venv/bin/python next/round9/context.py. Run node next/round9/calibrate.mjs w48 w48-902 w48-903 w128 w192. To start development tuning without a tuning file, use a provisional context cutoff of 0.2 in configure.mjs, build config, run node next/round9/tune.mjs then rebuild config using the first tuning record.
- Run node next/round9/configure.mjs then node next/round9/package.mjs and node next/round9/freeze.mjs --freeze. Model configuration and key artifacts are checked on each benchmark invocation.
- Run node next/round9/run.mjs to resume (existing locked results are reused). Then run node next/round9/report.mjs, node next/round9/families.mjs, node next/round9/dashboard.mjs and node next/round9/verify.mjs. For a fresh measurement start with empty results in a separate copy.
- Run node next/round9/dom/run.mjs fixed hybrid1m and node next/round9/extension-test.mjs. To inspect the demo load unpacked/ as a Chrome developer extension. Use only the synthetic fields provided.

## Final measurements and interpretation

Open comparison.html to inspect all 31 runs. See results/summary.json for text and receiver metrics, results/families.json for the paired holdout breakdown, results/failures.json for errors by row, and results/*.gz for raw decisions and receiver measurements. Chrome 158 on Apple M2. Across the 250,480 screen decisions, 5,059 main, 3,295 target and 27,922 holdout geometries were measured after VP8 decoding. For the 800 targeted examples, 56 exceeded five lines. The whole target video run used tall-video.mjs and tall-paint.mjs with a 488 px canvas and repositioned sync stamp. Ignore the abandoned short-canvas target-0.vp8.gz and other target chunks without “tall”. The historical examples matched the earlier Fixed predictions. No exact holdout strings matched the checked v3 splits or new training pairs.

| Detector | Main /520 | Earlier targeted /400 | Holdout /3000 | Newly missed vs Fixed | Holdout clean alarms /3000 | Public ink lost | Holdout p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Fixed |501|341|2672|0|754|11.76%|1.25|
| Span |511|347|2748|0|754|12.00%|1.29|
| Hybrid 1M |513|364|2771|2|801|13.75%|1.39|
| Hybrid 1M additive |513|364|2773|0|801|13.78%|1.38|
| Without context gate |517|369|2792|2|791|14.52%|1.37|
| Large |518|363|2791|2|778|13.79%|2.86|

The additive version (noVerifier) has the highest holdout coverage among tested candidates retaining every Fixed protection. It adds 101 protections, including 91 OTPs and 10 passwords. The primary neural verifier unmasked two real synthetic phrase labels. Leave it in shadow evaluation only. The additive system obscures more public content and fails the release requirements. The lightweight span variant avoids the extra clean alarms. No selected variant blanked a complete holdout screen. Conditional execution invoked Mini 4,746 times over 8,080 calls. Against always-on Hybrid, that saved 461 holdout false alarms at the cost of two fewer complete protections.

The original and additive Hybrid builds eliminated the nine old replay leaks. Both still leaked 31 of 228 new frames across two credential events (30 freight and one bikes). See followup.mjs for the exploratory live replays of noContextGate, large, xl and the tiny availability recheck. Initial tiny had 2 unavailable frames on the new replay and 93 on the old, both zero on repeat. Large had one unavailable old replay frame. Follow-up data does not replace the original tiny run.

The separate DOM experiment reduced the additive model's static receiver leaks from 99 through 63 to 36 over 160 private cases, leaving 8/80 clean alarms. Layout-aware paced transitions leaked 0/40 private frames but omitted missing cues. DOM logic is confined to the lab. The two synthetic demos passed 19 checks each. The lifecycle freeze event was not exercised when Chrome did not dispatch it. The packaged detector predictions matched Chrome for all 8,080 texts in both builds.

The additive extension is in additive/ and blurrr-Hybrid-1M-additive.zip. Run package.mjs, verify.mjs and extension-test.mjs with --additive to reproduce it. The primary archive is blurrr-Hybrid-1M.zip. Both are restricted synthetic labs. No production release.
