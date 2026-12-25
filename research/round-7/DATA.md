# Round 7 dataset splits and annotation decisions

| Data | Training use | Evaluation use |
| --- | --- | --- |
| Vinayak v3 rounds 1–3 | Reproduce and extend the tree, byte and proposal models. Fit the original Mini on the merged train rows. | The three development splits help calibrate checkpoints. |
| Vinayak v3 round 4, PR9 | Add 4,500 rows, including value-first examples and public/private role pairs. Oversample its Mini windows. | The 300 development rows guide extractors and thresholds. The 800 test rows provide a targeted benchmark after freeze. |
| Round 7 synthetic browser text | No model training access. | 1,280 rows, 34 layout families, 640 clean controls, 520 credentials, 20 dynamic replay episodes. |
| Independent synthetic temporal interaction set | Policy fits use 432 observations from separately authored synthetic scenarios. | Compare on 24 clips with 192 updates using a separate test schedule. |
| Historical UI train rows | 50,000 legacy rows and 24,000 paired rows for the varied tree. | Historical benchmark cohorts remain archived. |
| Newmean public / PIIMB | Evaluation-only, original licenses. | Compare frozen detector choices and report label-policy differences. |

Round 7 pinned the PR9 snapshot at the merged-main revision used for analysis of PR #9. Older v3 variants maintain exact source lineage and hashes in their own reports. The first 22,000 rows of the fixed-base feature experiment reproduce the R6 data before the addition of PR9. See [training controls](runtime/next/round7/fits/README.md) and [PR9 contribution](https://github.com/alankritsharma/blurrr/pull/9).

Each source uses half-open UTF-16 offsets after conversion. Multiword passwords include internal spaces and punctuation. A partially covered span fails the credential criterion even if its character recall is high. A clean twin can use the fictional value verbatim with policy-permitted meaning. Use these pairs to diagnose over-reliance on value shape.

The evaluation author checked exact normalized text, annotated value reuse and app identifiers across prior datasets and source splits. Novel expressions can still resemble known templates. The temporal test is independent of the static benchmark, with a different measurement contract. These sets measure controlled synthetic behavior.

## Audit and reproduction

- The [blind fixture validator](data/validate.mjs) verifies row counts, paired structure, expected labels, chronological replay references and file hashes.
- [Paced and untimed stream measurements](extension/README.md) describe first-frame exposure, after-evidence public concealment and unresolved states.
- The [frozen manifest](results/freeze.json) ties together the model roster, selected parameters, prior lock and fixture hashes.
- [Paired uncertainty estimates](results/paired-confidence.json) and [error slices](results/error-analysis.json) are analyses of opened data. Reserve a new blind set for any later system change.
