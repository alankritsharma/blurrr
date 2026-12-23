# blurrr v3 varied UI data

Synthetic screen text with exact masking intervals, built to fix the narrow context in the v2 training set. This is data only. No model has been trained or scored on it yet.

| Split | Rows | Clean rows | Screens | App types | Labeled values |
|---|---:|---:|---:|---:|---:|
| [train](train.jsonl) | 10,000 | 3,800 | 185 | 18 | 12,632 |
| [dev](dev.jsonl) | 500 | 190 | 25 | 4 | 521 |
| [test](test.jsonl) | 1,000 | 380 | 46 | 6 | 1,192 |

## How it is made

The [full guide](../HOW_DATA_IS_CREATED.md) explains the format and how to extend it. In short:

1. **Screens.** An AI model wrote 256 short [screens](screens/), each for a chosen app type, language and difficulty. Private values are slots such as `{{password}}`. Harmless values are slots such as `{{~build}}`.
2. **Values.** [Code](../training/values_v3.py) fills the slots with fictional values, so every label position is known exactly.
3. **Layout.** [The generator](../training/generate_v3.py) crops screens to neighboring lines and varies spacing. A value with no words beside it always keeps the line above.
4. **Filters.** Exact duplicates, more than six rows with one layout, and rows where one word is both private and public are rejected.

## Compared with v2

| First 10,000 training rows | v2 | v3 |
|---|---:|---:|
| Context words seen in at least 10 rows | 145 | 1,486 |
| Distinct names | 793 | 2,594 |
| Passwords containing spaces | 0 | 429 |
| Rows with several lines | 2,128 | 7,386 |
| Distinct layouts per 1,000 rows | 729 | 732 |

The last line did not improve. V2 already recombines a few templates into many layouts. The gain here is in wording and context.

## Labeling rules

- **Private:** names, usernames, emails, phone numbers, street addresses, passwords, recovery phrases, one-time codes, PINs, API keys, tokens, cookies, reset and share tokens in URLs, database passwords, card and account numbers (including the last four card digits), birth dates and government IDs.
- **Public:** times, ordinary dates, versions, commits, build and ticket numbers, prices, company, project and product names, cities alone, public URLs, masked values, placeholders, and words like "password" or "cookie" used as labels or prose.
- A cookie label covers the whole header value, as in v2. Link and connection labels cover only the secret inside the URL.
- `username`, `birthdate` and `gov_id` are new labels. All others match v2.

NVIDIA's documents label dates, times, company names and URLs as private. This data treats them as public. Mixing both sources gives the model conflicting targets for those types, so report the two separately.

## Using it

Rows use the v2 schema: `id`, `lang`, `text` and `spans` with half-open UTF-16 offsets. They add `app`, `screen` and `difficulty`.

- Dev and test app types never appear in training. Names, secrets and longer values are not shared between splits. Tune on dev only.
- Rows from one screen are related. Compute confidence intervals by resampling `screen`, not rows. Test has 46 independent screens.
- `dataPath` in `shared/benchmarks/metrics.mjs` only recognizes the `v2/` prefix. It needs a `v3/` case before `load("v3/train")` works.
- `v2/training/select_v2.mjs` overwrites the published v2 weights. Give a new model its own output path.
- With perfect decisions, v2's tokenizer and span assembly could still fully hide only 96.8% of the training values. Common gaps are `(020)` area codes, trailing `=` in base64, apostrophes in names, `·` inside addresses, and cookies copied outside a `Cookie:` header. More data cannot fix these.

## Limits

- All screens came from one AI author, including the held-out ones. Good test results would show transfer to new app types, not to real screens. A test set captured from real apps with fake accounts is still needed.
- About 29% of training rows are German. V2 used 50%.
- Emails, phone numbers and domains use reserved ranges. Card numbers and IBANs fail their checksums. Key prefixes are invented, so real vendor formats are absent.
- Generic secret scanners may still flag these files.

## Rebuild and check

Both commands need no packages. The generator is deterministic. File hashes and full counts are in [stats.json](stats.json).

```sh
python3 v3/training/generate_v3.py
node v3/check_data.mjs
```
