# Outside benchmarks

Two public test sets that this project did not write and did not train on. They show how a detector behaves on text we did not design. Measured on 24 December 2026.

| Benchmark | Contents | Use it for |
|---|---|---|
| [Newmean public test](https://huggingface.co/datasets/newmean-ai/pii-dataset) | 17,058 texts in 54 languages: forms, chats, table cells, logs, emails. 6,862 contain nothing private. | False alarms, secrets, English and German |
| [PIIMB](https://huggingface.co/datasets/piimb/pii-masking-benchmark) | 150,022 sentences from six datasets | Comparing with 36 public models |

Both are licensed CC BY-NC 4.0, which does not allow commercial use, and Newmean asks that its test is not used for training. The files stay in `.cache` and are not part of this repository.

## Run it

From the repository root:

```sh
mkdir -p .cache/benchmarks/newmean .cache/benchmarks/piimb
curl -fsSL -o .cache/benchmarks/newmean/test.jsonl https://huggingface.co/datasets/newmean-ai/pii-dataset/resolve/062c374e34f9805b9344a0ef06c5385e616642ae/data/test.jsonl
curl -fsSL -o .cache/benchmarks/piimb/test_sentences.jsonl https://huggingface.co/datasets/piimb/pii-masking-benchmark/resolve/72ea3393522295a680dd46f2f37caf9856d01a7c/data/test_sentences.jsonl
node shared/benchmarks/outside.mjs v1 v2 --out .cache/outside.json
```

The downloads are 13 MB and 60 MB. The run takes about a minute on an M3 Pro, and `--only newmean` is quicker. The runner stops if a file differs from the version used here. To test a new model, add one line to `DETECTORS` in [outside.mjs](outside.mjs).

## Results

**Missed** is the share of private characters left visible. **Over-masked** is the share of public characters hidden. **Clean texts flagged** counts texts with nothing private where something was hidden anyway. Lower is better for all three.

| Newmean public test | Model | Missed | Over-masked | Clean texts flagged |
|---|---|---:|---:|---:|
| English, 315 texts | v1 | 36.1% | 9.7% | 101 of 124 |
| | v2 | 28.4% | 9.5% | 92 of 124 |
| German, 314 texts | v1 | 31.6% | 15.3% | 120 of 129 |
| | v2 | 29.1% | 25.0% | 118 of 129 |
| All 54 languages | v1 | 38.3% | 14.5% | 5,626 of 6,862 |
| | v2 | 35.5% | 12.0% | 4,843 of 6,862 |

v1 and v2 were trained on English and German only, so those rows are the fair ones.

| PIIMB, F2 score | v1 | v2 |
|---|---:|---:|
| ai4privacy, English | 0.792 | 0.900 |
| ai4privacy, multilingual | 0.741 | 0.881 |
| Nemotron | 0.664 | 0.770 |
| Gretel | 0.858 | 0.873 |
| Privy, database and API text | 0.468 | 0.519 |
| MAPA, EU legal text | 0.231 | 0.300 |
| **Average, as on the leaderboard** | **0.626** | **0.707** |

F2 counts a miss more heavily than a false alarm, and higher is better. The 36 public models listed that day range from 0.384 to 0.836. v2 scores above 20 of them, but it hides 11.2% of public characters on average, against 1.5% for the best model.

## What this shows about v2

- **False alarms are the main problem.** v2 hid something in 210 of 253 clean English and German texts.
- **German is worse.** v2 often hides ordinary capitalized nouns such as "Kaution", "Polizei" and "Termin".
- **API keys and passwords are strong.** Across all languages it fully hid 88 of 88 API keys, 81 of 89 passwords and 106 of 118 one-time codes.
- **Recovery phrases are a gap.** It fully hid 0 of 63 and covered only 3% of their characters on average.

## Read the numbers with care

- **The label rules differ from ours.** PIIMB counts dates, job titles, countries and company names as private. Newmean counts employers, schools and public profile links. We leave those visible, so some misses are intended. The runner also prints an "our rules" row for Newmean that skips employers, schools and public links.
- **Secret links look worse than they are.** Newmean labels the whole link and we label only the secret part. v2 fully hid 1 of 89 but covered 77% of the characters on average.
- **Two PIIMB parts come from datasets we train on.** v2 trained on Nemotron and v3 includes Gretel. No PIIMB document from either is in our training files, but the style is familiar. ai4privacy, Privy and MAPA are the independent parts.
- **These are mostly documents and messages, not screens.** ScreenLeak and [real captures](../../v3/capture/README.md) are closer to the product.
- **Do not tune on these sets.** Use the development files for choices and keep these for a final check.

Newmean's own table reports 3.3% missed and 2.1% over-masked for its 2.6 MB model across all languages. Its models were trained on data of the same design, so it has a home advantage.

The scoring was checked against PIIMB's published metric code on all six parts and gave the same results. Full counts, including each label, are in [outside.json](../results/outside.json).
