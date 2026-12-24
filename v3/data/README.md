# blurrr v3 varied UI data

Screen text with fictional private values and exact masking intervals, built to fix the narrow context in the v2 training set. This is data only. No model has been trained on it yet. The published v2 model has been [scored on it](#v2-baseline) as a baseline.

| Split | Rows | Clean rows | Screens | App types | Labeled values |
|---|---:|---:|---:|---:|---:|
| [train](train.jsonl) | 10,000 | 3,800 | 185 | 18 | 12,632 |
| [dev](dev.jsonl) | 500 | 190 | 25 | 4 | 521 |
| [test](test.jsonl) | 1,000 | 380 | 46 | 6 | 1,192 |
| [train, round two](train-round2.jsonl) | 6,000 | 2,112 | 73 new | 24 | 7,427 |
| [dev, round two](dev-round2.jsonl) | 400 | 140 | 8 new | 4 | 421 |
| [test, round two](test-round2.jsonl) | 800 | 289 | 18 new | 6 | 924 |
| [train, round three](train-round3.jsonl) | 6,000 | 2,886 | 1,803 | 429 | 6,586 |
| [dev, round three](dev-round3.jsonl) | 400 | 197 | 122 | 23 | 411 |
| [test, round three](test-round3.jsonl) | 800 | 376 | 242 | 36 | 842 |
| [train, round four](train-round4.jsonl) | 4,500 | 2,150 | 442 | 66 | 2,350 |
| [dev, round four](dev-round4.jsonl) | 300 | 150 | 40 | 10 | 150 |
| [test, round four](test-round4.jsonl) | 800 | 400 | 139 | 21 | 400 |

Round two adds messy browser text, thin and missing secret types, and lookalike pairs. Its `part` and `noise` fields name each addition. Its training split has 2,055 tidy rows from new screens, 1,043 with pop-ups, 935 cut off, 542 half typed, 225 with glued text and 600 lookalike pairs.

Round three takes its wording from public sources instead of an AI author's screens. A "screen" there is one GitLab product area, one document or one code file. An app type is a product area, an industry or a programming language.

| Round three `part` | Train | Dev | Test | Wording from |
|---|---:|---:|---:|---|
| `interface` | 4,200 | 260 | 520 | GitLab's interface, half of it in German |
| `documents` | 1,200 | 90 | 180 | Gretel's synthetic documents |
| `code` | 600 | 50 | 100 | Open-source files from the code-pii sample |

Round four fills a gap found in testing: secrets that come before their label, as in "X is the password". A "screen" there is one line of wording or one everyday page.

| Round four `part` | Train | Dev | Test | What it is |
|---|---:|---:|---:|---|
| `value-first` | 1,500 | 100 | 250 | A secret, mostly before its label |
| `role-pair` | 1,700 | 100 | 300 | One value in two rows, once private and once harmless |
| `everyday` | 1,300 | 100 | 250 | Nothing private, 75% German |

Training passwords whose label comes only after them rise from 7 in 1 layout to 1,471 in 127 layouts.

[Data attribution](../../shared/DATA.md) lists the sources and their licenses.

## How it is made

The [full guide](../HOW_DATA_IS_CREATED.md) explains the format and how to extend it. In short:

1. **Screens.** An AI model wrote 256 short [screens](screens/), each for a chosen app type, language and difficulty. Private values are slots such as `{{password}}`. Harmless values are slots such as `{{~build}}`.
2. **Values.** [Code](../training/values_v3.py) fills the slots with fictional values, so every label position is known exactly.
3. **Layout.** [The generator](../training/generate_v3.py) crops screens to neighboring lines and varies spacing. A value with no words beside it always keeps the line above.
4. **Filters.** Exact duplicates, more than six rows with one layout, and rows where one word is both private and public are rejected.

## Compared with v2

| First 10,000 training rows | v2 | v3 round one |
|---|---:|---:|
| Context words seen in at least 10 rows | 145 | 1,486 |
| Distinct names | 793 | 2,594 |
| Passwords containing spaces | 0 | 429 |
| Rows with several lines | 2,128 | 7,386 |
| Distinct layouts per 1,000 rows | 729 | 732 |

With round two, the 16,000 rows contain 1,841 such context words and 3,551 distinct names. With round three, the 22,000 rows contain 2,372 and 4,317, and distinct layouts per 1,000 rows rise from 741 to 806. With round four, the 26,500 rows contain 3,469 such context words and 1,153 passwords with spaces, up from 593. V2 already recombines a few templates into many layouts, so the main gain is in wording and context.

## Labeling rules

- **Private:** names, usernames, emails, phone numbers, street addresses, passwords, recovery phrases, one-time codes, PINs, API keys, tokens, cookies, reset and share tokens in URLs, database passwords, card and account numbers (including the last four card digits), birth dates, government IDs, private key bodies, public IP addresses, customer numbers and licence plates.
- **Public:** local IP addresses such as `127.0.0.1` and `192.168.1.4`, key fingerprints, times, ordinary dates, versions, commits, build and ticket numbers, prices, company, project and product names, cities alone, public URLs, masked values, placeholders, and words like "password" or "cookie" used as labels or prose.
- A cookie label covers the whole header value, as in v2. Link and connection labels cover only the secret inside the URL.
- `username`, `birthdate`, `gov_id`, `private_key`, `ip`, `customer_id` and `license_plate` are new labels. All others match v2.

NVIDIA's documents label dates, times, company names and URLs as private. This data treats them as public. Mixing both sources gives the model conflicting targets for those types, so report the two separately.

## V2 baseline

The published [Tiny v2](../../v2/BENCHMARK.md) weights, unchanged and at their own 0.30 threshold, scored with [metrics.mjs](../../shared/benchmarks/metrics.mjs). A v3 model should beat these numbers.

| Split | Character F1 | Values fully hidden | Rows fully hidden | Clean rows flagged |
|---|---:|---:|---:|---:|
| dev | 0.6509 | 303/521 | 157/310 | 151/190 |
| dev, round two | 0.7183 | 260/421 | 144/260 | 103/140 |
| test | 0.6596 | 823/1192 | 316/620 | 318/380 |
| test, round two | 0.7069 | 674/924 | 299/511 | 228/289 |
| dev, round three | 0.6468 | 348/411 | 145/203 | 139/197 |
| test, round three | 0.6758 | 712/842 | 311/424 | 276/376 |
| dev, round four | 0.2193 | 86/150 | 86/150 | 140/150 |
| test, round four | 0.2636 | 209/400 | 209/400 | 373/400 |

Round three test, by source:

| Part | Character F1 | Values fully hidden | Rows fully hidden | Clean rows flagged |
|---|---:|---:|---:|---:|
| `interface`, English | 0.7369 | 157/179 | 91/112 | 99/161 |
| `interface`, German | 0.5067 | 104/149 | 57/96 | 121/151 |
| `documents` | 0.8101 | 403/461 | 117/165 | 15/15 |
| `code` | 0.5608 | 48/53 | 46/51 | 41/49 |

- On its own UI test, v2 scored 0.9886, hid 2,381 of 2,416 values and flagged 41 of 1,111 clean rows.
- Resampling screens gives a 95% range of 0.52 to 0.76 for test F1, 0.59 to 0.79 for round two and 0.64 to 0.71 for round three.
- Across the first two test files, v2 fully hid 245 of 370 passwords, 30 of 127 usernames and 4 of 31 private keys.
- On the round four test, it hid 136 of 285 passwords that come before their label and 0 of 36 recovery phrases. It flagged 187 of 188 everyday German rows and got both rows right in 4 of 150 pairs.
- It got both rows right in 10 of 100 lookalike test pairs in round two. It often flags commit hashes, versions, order numbers and branch names.
- Part of the gap comes from the labeling rules. V2 learned from documents that treat dates and company names as private.

## Suggested training order

1. Train on round one alone and score both test files.
2. Add round two and score both again.
3. Add round three and score all three test files. Its many clean rows target v2's false alarms.
4. Add round four and score all four. It targets secrets before their label and false alarms on German text.
5. If the result drops, leave out one `part` or `noise` type at a time to find the cause. More kinds of variation do not always help.

## Using it

Rows use the v2 schema: `id`, `lang`, `text` and `spans` with half-open UTF-16 offsets. They add `app` and `screen`. Rounds one and two also have `difficulty`. Round three has `part` and `origin`, and round four has `part` and `pair`.

- Dev and test app types never appear in training. Names, secrets and longer values are not shared between splits. Tune on dev only.
- Rows from one screen are related. Compute confidence intervals by resampling `screen`, not rows. Test has 46 independent screens.
- `dataPath` in `shared/benchmarks/metrics.mjs` only recognizes the `v2/` prefix. It needs a `v3/` case before `load("v3/train")` works.
- `v2/training/select_v2.mjs` overwrites the published v2 weights. Give a new model its own output path.
- With perfect decisions, v2's tokenizer and span assembly could still fully hide only 96.8% of round-one, 95.6% of round-two, 97.8% of round-three and 98.3% of round-four training values. The largest gap is private keys, where 69 of 93 stay partly visible in the first two rounds. IPv6 addresses are another. Other common gaps are `(020)` area codes, trailing `=` in base64, apostrophes in names, `·` inside addresses, and cookies copied outside a `Cookie:` header. More data cannot fix these.

## Limits

- All screens in rounds one, two and four came from one AI author, including the held-out ones. Good test results there would show transfer to new app types, not to real screens.
- Round three uses real interface wording from one product only, GitLab. The code puts messages together at random, so these rows are not real pages. Some German messages are awkward in the original.
- Round three documents and code are English only. The documents were machine-written by Gretel. Only 15 of 180 test documents are clean, so their false alarm count is a rough guide.
- Unlabeled names in the documents and code were removed with word lists and patterns, then sampled by eye. A few may remain.
- Round four was written after seeing which layout failed in the Round 6 test, so that test is no longer an unseen check for models trained on it. Its wording was not copied. A new test written by people is still needed.
- No round measures real screens. A test set captured from real apps with fake accounts is still needed. The [capture tool](../capture/README.md) is ready for that.
- About 29% of training rows are German (29% in round one, 23% in round two, 35% in round three). V2 used 50%.
- In rounds one and two, private keys appear on only 5 training screens, licence plates on 7 and customer numbers on 9.
- Half-typed values are single snapshots, not a sequence of keystrokes.
- Emails, phone numbers, domains and IP addresses use reserved ranges. Card numbers and IBANs fail their checksums. Key prefixes are invented, so real vendor formats are absent.
- Generic secret scanners may still flag these files.

## Rebuild and check

The generators are deterministic. Round three needs `pyarrow` and three downloads, listed in the [guide](../HOW_DATA_IS_CREATED.md#rebuild-and-check). File hashes and full counts are in [stats.json](stats.json).

```sh
python3 v3/training/generate_v3.py
python3 v3/training/generate_round2.py
python3 v3/training/generate_round3.py
node v3/check_data.mjs
```
