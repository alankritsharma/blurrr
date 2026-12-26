# blurrr Round 10 — Adaptive

[Archive and replay guide](ARCHIVE.md) · [Offline comparison](comparison.html) · [Frozen roster](roster.json) · [Scores](results/summary.json) · [Independent second evaluation](results/confirmation.json) · [Synthetic demo](extension/README.md)

[Training and evaluation data](data/) · [Raw runs](results/) · [Failure analysis](results/families.json) · [Adaptive ZIP](extension/blurrr-Adaptive.zip) · [Language ZIP](extension/blurrr-Adaptive-language.zip)

**Research only. No configuration is ready to protect live secrets.** The current incumbent is Round 9 Hybrid 1M Additive. The Adaptive extension displays controlled DOM fixtures with separate presenter and audience views. It does not intercept arbitrary tabs or protect a desktop share. Both extension packages are local. The language challenger is exploratory.

## Decision

Keep the incumbent for comparison and test Adaptive with the small graph adapter in the next browser experiment. Do not enable automatic mask removal. The largest apparent improvements came on layouts already studied. The 1,107,664-byte Adaptive detector contains 937,363 bytes of incumbent weights, 91,224 bytes of specialist weights and 79,077 bytes of shadow review models and calibration. The 8,394-byte graph adapter is separate. Weight counts exclude JS, WebAssembly and expanded runtime memory.

| Synthetic set | Hybrid 1M Additive | Adaptive | Clean alarms, both | Decoded leaks before → after |
|---|---:|---:|---:|---:|
| Round 7 regression | 513/520 | 520/520 | 93/640 | 7 → 0 |
| Earlier targeted test | 364/400 | 393/400 | 52/400 | 36 → 7 |
| Round 9 regression | 2773/3000 | 3000/3000 | 801/3000 | 227 → 0 |
| Round 10 frozen holdout | 4346/5000 | 4348/5000 | 914/5000 | 654 → 652 |

On the primary holdout the improvement was 0.04 percentage points. Neither public ink loss (8.65%) nor clean-screen alarms (18.28%) improved. The always-on multitask Mini configuration produced the most complete text spans (4463/5000) but masked 2718/5000 clean screens. The routed Plus version covered 4401, with 1016 alarms. See results/families.json for correlated failures by language and family and results/failures.json for row indices. No credential covered by the baseline was lost by Adaptive. The verifier issued no actionable suggestions on this holdout.

## Separate language experiment

After inspecting errors on the 5,000 new private screens, broader German and English cues were added to broad.mjs. Its hash was recorded before opening the separate confirmation set. The 4945/5000 on the first set is **post hoc** and should only be used as a regression measure. The new confirmation set has 40 synthetic families, 1,000 pairs and different formatting assumptions. Do not pool these scores with the primary test.

| Confirmation | Credentials | Clean alarms | Public ink lost | Static receiver leaks |
|---|---:|---:|---:|---:|
| Additive |666/1000|86/1000|8.49%|334|
| Adaptive |688/1000|86/1000|8.49%|312|
| Language challenger |782/1000|99/1000|9.45%|218|

The challenger improved protection at the cost of 13 additional alarms. The primary dashboard covers the 26 frozen text configurations. See results/confirmation.json and results/recheck.json for the separate trial. Generalization remains weak for ordinary words used as secrets, indirect access instructions and ambiguous codes.

## What ran

1. **Forensics.** results/forensics.json contains all 227 prior misses and 801 clean alarms. Of the misses, 43 had no overlapping proposal, 89 had partial proposals, 31 had incomplete final masks, and 64 had complete proposals that were not selected.
2. **Data.** experts/ contains 100,000 paired training rows and 4,000 development rows. browser/ adds 4,000 training pairs. temporal/ adds 5,000 training sequences. The main test contains 50 authored families, 200 replay episodes and no exact text overlaps with the checked training/development strings. Shared templates create correlated errors.
3. **Password expert** and 4. **OTP expert.** See experts/README.md for the two boosted classifiers, controls, hard-negative mining, exact boundaries and historical data exposure.
5. **DOM features** and 6. **Graph model.** See browser/README.md. The graph and tree each reduced 420 static leaks to 69 on 1,000 private screens. All residual cases lacked cues. Both retained 392 alarms on 1,000 public screens. The two text detectors tied on this test. These results concern a specific two-column DOM lab, not arbitrary websites.
7. **Verifier.** Five-fold cross-fitting used text hashes for the new first-stage candidate scorer. Historical detector outputs were held fixed, not retrained five times. The 205,772 windows include programmatically generated candidates. Review decisions are shadow-only. Source tags identify components at the system boundary, not the full internal history of each inherited mask. See results/shadow.json.
8. **Training.** The new width-48 seed 1001 network used 34,617 windows, a credential role objective, public-token and worst-span penalties, paired ranking and hard negatives. The selected logit cutoff was 1 on mixed development data. The primary Adaptive uses the original contextual Mini. New Mini variants are controls. The Mac trained these models. Slurm could not allocate a GPU, all eight were allocated on recheck and no Gemma experiment ran.
9. **Caching and delayed context.** See temporal/README.md. The learned policy exposed one private VP8 sample, versus zero for conservative Adaptive holding. Holding can conceal public values. The 20 sessions per model were accelerated simulations. Timings are local input processing. The separate idle 180-frame conservative recheck reported 20 leaks for Additive and zero for Adaptive with no missing frames.
10. **Streaming demo.** Both local ZIPs passed 26 sampled extension checks each, including role changes and timeout blackout. The optional lifecycle freeze did not fire. Use only synthetic fixtures. The language ZIP incorporates the exploratory rules.
11. **Independent evaluation.** The primary test was prepared by a separate author and frozen in freeze.json with the candidate choices. Confirmation was independently authored after the first experiment. Repeated formats and a synthetic policy limit inference about real exposure rates.
12. **Chrome comparison.** 26 configurations × 18,080 inputs. Every unique combination of input row and masking geometry received a static VP8 measurement, shared across models with identical masks. The two primary finalists were separately replayed at 30 fps. Missing or black frames count against availability and can hide leaks. Latency includes concurrent work in some runs. p95 is per text after warmup, not screen-to-screen latency. Raw files store predictions and decoded measurements, not video footage.

## Local replay

Use the shared project root and existing dependencies. Run node next/round10/run.mjs to resume the static run, then live.mjs, report.mjs and dashboard.mjs under the same directory from the root. verify.mjs checks the packed detector against every primary prediction. The follow-up scripts are confirmation.mjs, recheck.mjs and retry.mjs. check-dashboard.mjs verifies all four dashboard views. Other scripts and generators are documented in the subdirectories. Preserve the results before retraining or rerunning. The runtime depends on historical model assets. New training requires a separate freeze.

## Paced availability audit

On the 2,280-frame test, Additive had 184 leaking frames and zero unavailable frames. Adaptive initially showed 181 leaks with 33 unavailable, then 184 leaks with one unavailable on repeat. No improvement can be inferred. On the prior 228-frame Round 9 replay, Additive leaked on 31 frames and Adaptive on zero, both fully available. On the Round 7 replay, Additive had 21 unavailable then two on retry; Adaptive had none. The 120-frame confirmation replays had inconsistent availability, including 46 unavailable baseline frames and 39 unavailable challenger frames on retry. Do not rank models on these live counts. Use the independent static comparison above and treat delivery as an unresolved release blocker.
