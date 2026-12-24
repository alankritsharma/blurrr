# blurrr v3 varied UI data

Synthetic screen text with exact masking intervals, built to fix the narrow context in the v2 training set. This is data only. No model has been trained on it yet. The published v2 model has been [scored on it](#v2-baseline) as a baseline.

| Split | Rows | Clean rows | Screens | App types | Labeled values |
|---|---:|---:|---:|---:|---:|
| [train](train.jsonl) | 10,000 | 3,800 | 185 | 18 | 12,632 |
| [dev](dev.jsonl) | 500 | 190 | 25 | 4 | 521 |
| [test](test.jsonl) | 1,000 | 380 | 46 | 6 | 1,192 |
| [train, round two](train-round2.jsonl) | 6,000 | 2,112 | 73 new | 24 | 7,427 |
| [dev, round two](dev-round2.jsonl) | 400 | 140 | 8 new | 4 | 421 |
| [test, round two](test-round2.jsonl) | 800 | 289 | 18 new | 6 | 924 |

Round two adds messy browser text, thin and missing secret types, and lookalike pairs. Its `part` and `noise` fields name each addition. Its training split has 2,055 tidy rows from new screens, 1,043 with pop-ups, 935 cut off, 542 half typed, 225 with glued text and 600 lookalike pairs.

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

With round two, the 16,000 rows contain 1,841 such context words and 3,551 distinct names. The layout measure did not improve. V2 already recombines a few templates into many layouts. The gain here is in wording and context.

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

- On its own UI test, v2 scored 0.9886, hid 2,381 of 2,416 values and flagged 41 of 1,111 clean rows.
- Resampling screens gives a 95% range of 0.52 to 0.76 for test F1, and 0.59 to 0.79 for round two.
- Across both test files, v2 fully hid 245 of 370 passwords, 30 of 127 usernames and 4 of 31 private keys.
- It got both rows right in 10 of 100 lookalike test pairs. It often flags commit hashes, versions, order numbers and branch names.
- Part of the gap comes from the labeling rules. V2 learned from documents that treat dates and company names as private.

## Suggested training order

1. Train on round one alone and score both test files.
2. Add round two and score both again.
3. If the result drops, leave out one `part` or `noise` type at a time to find the cause. More kinds of variation do not always help.

## Using it

Rows use the v2 schema: `id`, `lang`, `text` and `spans` with half-open UTF-16 offsets. They add `app`, `screen` and `difficulty`.

- Dev and test app types never appear in training. Names, secrets and longer values are not shared between splits. Tune on dev only.
- Rows from one screen are related. Compute confidence intervals by resampling `screen`, not rows. Test has 46 independent screens.
- `dataPath` in `shared/benchmarks/metrics.mjs` only recognizes the `v2/` prefix. It needs a `v3/` case before `load("v3/train")` works.
- `v2/training/select_v2.mjs` overwrites the published v2 weights. Give a new model its own output path.
- With perfect decisions, v2's tokenizer and span assembly could still fully hide only 96.8% of round-one and 95.6% of round-two training values. The largest gap is private keys, where 69 of 93 stay partly visible. IPv6 addresses are another. Other common gaps are `(020)` area codes, trailing `=` in base64, apostrophes in names, `·` inside addresses, and cookies copied outside a `Cookie:` header. More data cannot fix these.

## Limits

- All screens came from one AI author, including the held-out ones. Good test results would show transfer to new app types, not to real screens. A test set captured from real apps with fake accounts is still needed. The [capture tool](../capture/README.md) is ready for that.
- About 27% of training rows are German (29% in round one, 23% in round two). V2 used 50%.
- Private keys appear on only 5 training screens, licence plates on 7 and customer numbers on 9.
- Half-typed values are single snapshots, not a sequence of keystrokes.
- Emails, phone numbers, domains and IP addresses use reserved ranges. Card numbers and IBANs fail their checksums. Key prefixes are invented, so real vendor formats are absent.
- Generic secret scanners may still flag these files.

## Rebuild and check

These need no packages. The generators are deterministic. File hashes and full counts are in [stats.json](stats.json).

```sh
python3 v3/training/generate_v3.py
python3 v3/training/generate_round2.py
node v3/check_data.mjs
```
