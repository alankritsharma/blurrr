# Round 7A · Controlled fits

The primary comparison is **R6 Recall versus gate7**. The first 22,000 rows of the R6 training matrix reproduce byte for byte with the same base models and proposal features. The 4,500 new training rows from [Vinayak’s PR #9](https://github.com/alankritsharma/blurrr/pull/9) add 10,085 proposals. The classifier remains a 110-iteration, 15-leaf histogram gradient boosting model with random state 337, the same sample weights, and the same 0.64 R6 Recall cutoff and Wide fallback. This tests the contribution of the new examples at the gate alone.

| Model ID | Frozen reference | What changes |
|---|---|---|
| gate7 | recall6 | Refit the proposal classifier only on 26,500 v3 rows. Keep base detectors and the final policy fixed. |
| tree7 | varied | Refit the 180-iteration, 31-leaf residual classifier on 50,000 legacy UI, 24,000 paired UI and 26,500 v3 rows. Keep parser and threshold 0.55. |
| byte7 | both-int8 | Train the original 32-channel byte CNN from scratch on 26,500 v3 rows, seed 7049. Use the same decoder threshold −3 and anchor 4, and per-output INT8 weight format. |
| refit7 | gate7 | Replace both base models with tree7 and byte7 and retrain the proposal classifier using their outputs on the same 26,500 v3 rows. Keep the R6 Recall policy fixed. |

The old tree and byte references used the first 16,000 v3 training rows. Both retrained bases therefore absorb rounds three and four. The byte checkpoint also uses the larger development pool to choose its epoch. Interpret refit7 as an end-to-end retraining experiment. It does not isolate a single change. As in R6, the gate trains on in-sample base proposals and accepts partial credential overlaps. This deliberate control can overestimate performance on new sources. All fits use existing train or development splits only. No detector thresholds are selected on the development results here.

## Run locally

From the outer workspace using the same installed scikit-learn and PyTorch environments as R6, run in a disposable copy if preserving the current artifacts. Disable Metal for exact CPU-device comparison on machines where the training helper would otherwise select MPS.

```sh
export OMP_NUM_THREADS=3 OPENBLAS_NUM_THREADS=3 VECLIB_MAXIMUM_THREADS=3
p=next/round7/fits
node "$p/gate-features.mjs"
.venv/bin/python "$p/gate.py" gate
node "$p/tree-features.mjs"
.venv/bin/python "$p/tree.py"
next/byte/.venv/bin/python "$p/cnn.py"
sh "$p/finish.sh"
```

[models.mjs](models.mjs) exports async `create(id)` for Node or a Chrome extension using local assets. Call the returned synchronous detector with the original text to obtain half-open UTF-16 spans. [sizes.json](sizes.json) counts only learned weights, including tree serialization. A WASM SIMD module dequantizes byte weights to floats at initialization. Keep the runtime and memory measurements separate from the weight budget.

[dev.json](dev.json) stores all v3 development metrics and the 300-row challenge split separately. The audit evaluates complete UTF-16 span coverage, clean alarms and both roles of each matched pair. The long-password slice uses at least 12 whitespace-delimited tokens. The spaces slice requires a literal space. Neither is a separately annotated credential category. The zero timing fields in those files are placeholders, with no speed interpretation. The browser benchmark owns all deployment timing.

[verify.json](verify.json) measures JavaScript probability errors against Python references on development matrices, the FP32 WASM discrepancy against the byte model’s PyTorch logits and the number of development rows with a changed mask after INT8 export. [manifest.json](manifest.json) records SHA-256 digests of the local data, trained weights and inference artifacts. Earlier detector and runtime sources remain in their original directories.

[Stage diagnostics](stages.json) compare all raw tree/CNN proposals before the gate with the final masks after the R6 policy. Complete means every UTF-16 position in the annotated credential was covered, partial means at least one but not all positions were covered, and missing means the predicted and true intervals were disjoint. The final policy can independently add new masks or discard candidates. A regression in this comparison cannot be attributed to the classifier alone.

Run `node next/round7/fits/chrome-check.mjs` separately to compare all four JS detectors in Node and headless Chrome on every twentieth development row. This is an inference parity check, independent of receiver-side testing.

## Development findings

The first two columns of results include all 1,600 development rows. The last five columns use only the 300 new development rows. A pair passes if the secret is fully masked and its harmless twin is entirely untouched.

| Detector | Full / 560 | Alarms / 677 | Passwords / 112 | OTPs / 38 | Alarms / 150 | Pairs / 50 | Long / 19 |
|---|---:|---:|---:|---:|---:|---:|---:|
| R6 Recall | 512 | 78 | 65 | 37 | 12 | 25 | 1 |
| gate7 | 513 | 67 | 66 | 37 | 4 | 30 | 1 |
| Varied | 417 | 208 | 24 | 13 | 77 | 8 | 2 |
| tree7 | 502 | 163 | 84 | 31 | 47 | 5 | 7 |
| R1+2 INT8 | 421 | 330 | 48 | 10 | 118 | 3 | 2 |
| byte7 | 336 | 17 | 36 | 5 | 7 | 10 | 0 |
| refit7 | 528 | 46 | 81 | 38 | 1 | 37 | 1 |

On the new development set, the original combined tree and byte proposals fully covered 77/150 credentials. Refit proposals covered 118/150. The final refit policy gained ten complete credentials but lost nine that the initial proposals covered, all passwords. Seven of the nine had spaces. Preserving or restoring boundaries after candidate scoring remains important. Among the 44 passwords with spaces, refit7 covered 19 and R6 Recall covered 11.

CPU training chose byte epoch 5 of 8. The inherited decoder retained too few values for the byte model alone. Its lower coverage was already present before quantization. INT8 changed masks on 35/1,600 development rows, improving complete coverage by three with the same total clean alarms. All four models gave matching Chrome and Node masks in the [80-row parity check](chrome-check.json).
