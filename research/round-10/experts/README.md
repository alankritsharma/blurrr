# Round 10 credential experts

These additive experts propose OTPs, multiword passwords, and recovery lists. The interface is `const detect = await create(mode)`, followed by `detect(text, baseSpans)`. Select `rules`, `password`, `otp` or `both`. Each mode loads only the required weights. Loaded models run locally on original UTF-16 offsets. The rule control uses deterministic high-evidence patterns and rule flags. The learned variants combine explicit extraction with independently ranked proposals, and retain every base mask. Existing false alarms therefore require a separate mitigation.

## Reproduce

From next/round10/experts with Node and the existing scikit-learn environment, run in a disposable copy.

```sh
node generate.mjs
node prepare.mjs
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 ../../../.venv/bin/python fit.py
node eval.mjs
```

The seeded generator builds 50,000 matched training pairs in German and English, half password and half OTP. Values reappear in both sensitive and public contexts. Alternate formats include Unicode spaces, punctuation, fullwidth digits, separators, alphanumeric codes, headers with decoy identifiers, and long phrases. The 2,000 development pairs use a separate seed and different templates. Validation checks matched values, unique training text, and exact train/dev text separation within this generator. The distribution is templated. Development is diagnostic.

Candidate features describe value shape, directions of authentication and public context, layout, and boundary cues. The training pipeline also consumes the earlier 26,500 v3 training screens. Two 85-iteration boosted classifiers use 65 features, 89,927 password candidates and 46,181 OTP candidates. Only exact annotated boundaries are positive. Exact proposals carry weight four, partial proposals weight two, and public rule matches weight four. A second fit doubles the penalty on initially high-scoring incorrect proposals (109 password and 21 OTP windows). The procedure uses weighted classification and paired data, without a separate pairwise neural loss. Its in-sample hard-negative mining can miss out-of-distribution errors. The classifiers use a 0.75 cutoff with a stricter 0.99 threshold for ambiguous two-word standalone phrases. The lexical and geometric signals cannot guarantee true authentication intent.

## Measurements

See evaluation.json for the full mode comparison. The experts alone recovered 1,865/2,000 generated dev credentials with no clean alarms in 2,000 generated counterparts. For historical regression, evaluation begins with the archived Round 9 Additive masks. On the old regression sets, both experts together recovered 520/520 Round 7 credentials, 3,000/3,000 Round 9 credentials and 393/400 PR9 credentials. There were no additional clean alarms, and the PR9 output covered 122 additional non-whitespace public characters. Existing alarms remain. R7, PR9 and R9 examples and errors informed pattern design, so these results describe regression only. These are Node text results. Independent Chrome and receiver testing is separately controlled by the parent run. No Round 10 evaluation data was inspected.
