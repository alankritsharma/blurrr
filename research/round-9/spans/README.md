# Round 9 · credential candidates and boundary recovery

The browser API is `const extend = await create()`, followed by `extend(text, spans, mode)`. Input and output use half-open UTF-16 offsets. All modes preserve the union of incoming spans. Mode `candidate` adds structured proposals for grouped numerical values in authentication context, second-factor and verification wording, adjacent labels and multiword passphrases. It avoids many reference, public and sample terms. Mode `boundary` tests extensions of existing partial masks. Mode `both` runs the two in that order. The model file is loaded once by create, even if calling only the candidate mode.

The model scores exact alternative windows of 1–8 whitespace-delimited tokens, 4–100 UTF-16 units, within a credential-related row or immediately adjacent row. It uses 48 shape and contextual features and 80 boosted trees capped at 12 leaves each. Positive labels require exact annotated endpoints. Deployment only considers windows that touch an existing redaction and contribute new coverage. The most confident qualifying region wins among overlapping extensions. The development cutoff of 0.30 recovered one extra annotated credential compared with 0.75. This score should not be read as a calibrated probability.

## Reproduction

Run in next/round9/spans with the existing scikit-learn environment.

```sh
node prepare.mjs
OMP_NUM_THREADS=3 ../../../.venv/bin/python fit.py
node evaluate.mjs
```

Training used 26,500 v3 train rows plus 3,000 generated private/public pairs. The exact feature matrix has 371,648 windows and 7,501 positives. The disposable .cache directory contains train-pairs.jsonl and the training matrix train.bin. The generated examples reuse patterns, values and terms across different pairs. The synthetic development data uses separate templates and number ranges but shares vocabulary with training, so these rows exercise specific behaviors and do not provide independent validation. No test split was used. Regenerating overwrites local model and evaluation files.

## Development checks

| Set | Credential coverage before → after | Clean false alarms | Non-whitespace public characters masked before → after |
|---|---:|---:|---:|
| v3 development | 558 → 559 / 560 | 47 / 677 unchanged | 6955 → 6958 |
| Generated development | 433 → 500 / 500 | 3 / 500 unchanged | 1424 → 1424 |

The v3 gain came from boundary recovery, and synthetic gains came from candidate generation. Metrics here are text-level after Round 8 Fixed, without verification or Mini fusion. See dev.json for ablations. The evaluator checks that every input mask remains covered. The additive policy cannot undo overmasking. The learned stage cannot recover a credential with no proposal. Adjacent unrelated text may resemble a passphrase or OTP. The synthetic examples include a challenging sentence-prefix case with excess masking that these additions leave unresolved.
