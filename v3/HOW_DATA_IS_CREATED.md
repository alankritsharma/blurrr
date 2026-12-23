# How the v3 data is created

For people and coding agents. Start here to understand, rebuild or extend the data. For row counts, labeling rules and known limits, read the [data card](data/README.md).

**In one sentence:** an AI model writes realistic screens with empty slots, and code fills the slots with fake values, so every label position is known exactly.

This folder holds data only. No v3 model has been trained.

## The steps

| Step | What happens | Where |
|---|---|---|
| 1. Write screens | 256 short screens, each with an app type, language and difficulty | [data/screens/](data/screens/) |
| 2. Pick a screen | Random choice. Screens with credentials get 1.5× weight, German screens 1.6× | [training/generate_v3.py](training/generate_v3.py) |
| 3. Vary the layout | 30% keep every line. The rest are cropped to neighboring lines. Spacing changes, except in code and terminal screens | `layout()` |
| 4. Fill the slots | Fake values go in, and private ones are recorded as labels | `fill()` and [training/values_v3.py](training/values_v3.py) |
| 5. Reject bad rows | Duplicates, over-used layouts, and rows where one word is both private and public | `generate()` |
| 6. Check everything | A separate JavaScript check, because the detector reads offsets in JavaScript | [check_data.mjs](check_data.mjs) |

The variety comes from choosing properties first (app type, secret type, difficulty) and writing a screen to match. Distil Labs describes a similar approach in [this paper](https://ceur-ws.org/Vol-4200/keynote2.pdf).

## One example

The screen, as written:

```text
=== chat | en | hard
#backend
{{username}}  {{~time}}
try it with this header: Authorization: Bearer {{bearer}}
```

The row, after cropping and filling:

```json
{"id": "v3-train-519", "lang": "en", "app": "chat", "screen": "chat-01", "difficulty": "hard",
 "text": "#backend\ngrosse93  11:55\ntry it with this header: Authorization: Bearer 4b1c0d6e863710469c4a9beec8e95ab8ff039de3",
 "spans": [{"label": "username", "start": 9, "end": 17}, {"label": "bearer", "start": 72, "end": 112}]}
```

The username and token are labeled. The time is not, because its slot starts with `~`. `text.slice(start, end)` in JavaScript returns the exact private value.

## Screen format

Each screen starts with `=== app | language | difficulty`, followed by its text.

- **Language:** `en` or `de`.
- **Difficulty:** `plain`, `mixed`, `hard`, or `clean`. A `clean` screen has no private slots, and every other screen has at least one.
- **`{{slot}}`** is private and gets a label. **`{{~slot}}`** is public and stays visible. **`{{slot:style}}`** asks for one format.

| Private slot | Styles |
|---|---|
| `person` | `first`, `last`, `reversed`, `initial`, `upper` |
| `password` | `phrase`, `seed`, `word`, `safe` |
| `api_key` | `hex`, `uuid`, `opaque`, `base64`, `id`, `totp`, `prefixed` |
| `otp` | `split`, `pin`, `alnum`, `giftcard`, `recovery` |
| `cookie` | `value`, `pair`, `attributes` |
| `bearer` | `jwt`, `opaque`, `basic` |
| `link` | `path` |
| `address` | `street` |
| `card` | `last4` |
| `account` | `sort` |
| `username`, `email`, `phone`, `connection`, `iban`, `cvv`, `birthdate`, `gov_id` | none |

`card`, `iban`, `account` and `cvv` are all labeled `finance`. Public slots are the methods under "Public values" in [values_v3.py](training/values_v3.py), such as `~time`, `~price`, `~sha` and `~masked`.

## Rebuild and check

Run from the repository root. Python 3 and Node are enough, with no packages to install.

```sh
python3 v3/training/generate_v3.py
node v3/check_data.mjs
```

The first command rewrites `train.jsonl`, `dev.jsonl` and `test.jsonl`. The second must end with `All checks passed` and updates `data/stats.json`. The same screens and seed always give the same files.

## Common changes

- **Add a screen:** add it to a `train-*.txt` file, then rebuild and check. The most useful additions cover app types or secret formats that are missing.
- **Add a value type:** add a `v_name` method to `values_v3.py` and a matching pattern to `shapes` in `check_data.mjs`.
- **Change the size or balance:** edit `SIZES`, `CLEAN_SHARE` or `SKELETON_CAP` at the top of `generate_v3.py`.

## Rules for agents

1. Never edit the `.jsonl` files by hand. Change the screens or code, then rebuild.
2. Never type a private-looking value into a screen. Use a slot, or it stays unlabeled.
3. Never use real personal data, real credentials or real vendor key prefixes.
4. Keep every app type in one split only. Do not copy or paraphrase dev or test screens into training.
5. Changing training screens can slightly change dev and test, because values longer than eight characters are never shared between splits. Compare the `sha256` entries in `stats.json` and report any change.
6. If a check fails, look at the row before relaxing the check.
7. Do not run `v2/training/select_v2.mjs` on this data without changing its output path. It overwrites the published v2 weights.
