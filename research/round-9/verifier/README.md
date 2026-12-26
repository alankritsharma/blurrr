# Round 9 candidate verification

The three models classify proposed redaction spans as overlapping a sensitive annotation or entirely public. The training target is binary. Expansion and trimming belong to the separate span experiment. Use this module only for synthetic evaluation and shadow comparisons until an independent audit establishes the risk of unmasking.

From a browser or Node ES module, call `const check = await create('nn')` from `index.mjs`, then `check(text, fixedSpans)`. It returns a subset of its original input and never edits offsets. Use the original unnormalized text and UTF-16 offsets. Existing masks with `locked` or `protected` set remain protected. The Fixed output currently lacks reliable provenance after merging. Lexical safeguards preserve common high-risk cues, but cannot establish that every credential is protected. A production integration would need to propagate mandatory protection from source proposals through merging. Retain all masks if model loading or execution fails.

## Data and calibration

- `prepare.mjs` applies frozen Round 8 Fixed to the four existing Round 7 v3 training and development splits. Training skips exact development strings.
- `synthetic.mjs` adds 600 training pairs and 96 development pairs, each using identical values in sensitive and public contexts. Templates repeat. These are controlled synthetic contrasts, not independent samples of live users.
- Combined training has 27,700 screens and 30,555 candidate regions. Development has 1,792 screens and 1,505 candidate regions. No exact screen strings crossed these two splits. No test split is read. The historical base model has seen part of the training corpus, so these training predictions are not out of fold. The newly generated pairs were unseen by the frozen model.
- `features.mjs` uses value shape, location and public, private and grammatical cues around a candidate. Inference drops a span only if eligible, unlocked and scored below a conservative threshold. Each threshold is the smaller of 0.05 and one quarter of the lowest development score for an unlocked sensitive candidate. It is not a calibrated probability guarantee.
- The neural verifier has one 16-unit hidden layer. The boosted model has 76 stages. All sizes below are the actual uncompressed deployed JSON files, excluding shared JS.

## Development only

| Verifier | Bytes | Unneeded regions removed /425 | Public characters restored excluding whitespace | Sensitive regions removed | Clean screens incorrectly masked after filtering /67 initial |
|---|---:|---:|---:|---:|---:|
| Logistic |5,263|14|179|0|67|
| Boosted trees |32,535|56|710|0|67|
| Neural |32,811|78|949|0|65|

Use the neural verifier as the development candidate. Its improvement mainly removes extraneous regions on mixed screens. Zero development errors are expected from threshold selection. They do not predict the independent leakage rate. See `calibration.json` for the two component splits. All 1,505 JS scores for each model agreed with Python within 1e-10.

## Reproduction

Run locally from this directory using the project's Python environment with scikit-learn 1.8.0. Training replaces model files and thresholds. Use a copy to preserve a frozen benchmark.

```sh
node prepare.mjs
node synthetic.mjs
node matrix.mjs
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 ../../../.venv/bin/python fit.py
node check.mjs
```
