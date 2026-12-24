# How the v3 data is created

For people and coding agents. Start here to understand, rebuild or extend the data. For row counts, labeling rules and known limits, read the [data card](data/README.md).

**In one sentence:** realistic text with empty slots comes from an AI model (rounds one, two and four) or public sources (round three), and code fills the slots with fake values, so every label position is known exactly.

This folder holds data and a [capture tool](capture/README.md) for testing on real apps. No v3 model has been trained.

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

## Round two

Round one is `train.jsonl`, `dev.jsonl` and `test.jsonl`. Round two adds separate `*-round2.jsonl` files and never changes round one, so each addition can be measured on its own. The code is in [training/generate_round2.py](training/generate_round2.py), and the inputs are in [data/screens/round2/](data/screens/round2/).

| `part` | What it adds |
|---|---|
| `new-screens` | 99 more screens for thin types (database logins, tokens, reset links, birth dates, IDs) and new types (private keys, IP addresses, customer numbers, licence plates) |
| `messy` | Round-one screens as a browser really shows them |
| `lookalike` | Two rows with the same value, once secret and once harmless |

The `noise` field says how a row was made messy:

| `noise` | Example |
|---|---|
| `cut-off` | `Token  svc_prod_8fK2…` |
| `typing` | `New password  TBXu`, part way through typing |
| `popup` | `Copied to clipboard` or `Your verification code is 482913` between two lines of the page |
| `glued` | `PasswordBlue42Copy`, as `textContent` returns it |

Whatever still shows of a shortened secret is labeled private. A lookalike pair shares a `pair` ID:

```text
hide: Use 142542 to confirm it's you.
show: Order 142542 has shipped.
```

In [pairs/](data/screens/round2/pairs/), each group starts with `=== app | language | slot`. `hide:` lines use the value as a secret, and `show:` lines use it as something harmless. Pop-up texts are in [overlays/](data/screens/round2/overlays/), one per line.

## Round three

Rounds one and two came from one AI author. Round three takes its wording from three public sources and adds separate `*-round3.jsonl` files. The code is in [training/generate_round3.py](training/generate_round3.py).

| `part` | Source | What it adds |
|---|---|---|
| `interface` | GitLab's English and German interface text | Buttons, labels, errors and help text from a real product. 60% of these rows are clean |
| `documents` | Gretel's synthetic documents | Forms, letters, records and JSON, in English |
| `code` | The code-pii sample, built on open-source files | Secrets in code, beside commit hashes, checksums and public keys |

**Only the wording is used.** Every marked private value is replaced by a slot and filled with our own fake value. The sources contain wrong labels, real key formats and real-looking addresses, so keeping their values would break our rules.

1. **Check the files.** The code stops if a download does not match its recorded SHA-256.
2. **Drop unsafe text.** This covers unknown placeholders, sample keys, GitLab's pages about other companies' AI products, leftover names, unlabeled IDs, and values whose nearby words disagree with their type.
3. **Split by topic.** Interface text is split by product area, documents by industry and code by language. GitLab messages longer than two words appear in one split only.
4. **Build rows.** An interface row puts one to seven messages together, mostly from one product area and always from one split. Its field names get values from [gitlab-fields.txt](data/screens/round3/gitlab-fields.txt), where each line reads `value = field names`.

The `origin` field names the source of each row. For code, it gives the repository, file and license.

## Round four

Alankrit's Round 6 test showed a gap in this data: passwords that come before their label, as in "X is the password". Rounds one to three had only 7 of these among 2,259 training passwords, all in one sentence. Round four adds separate `*-round4.jsonl` files. The code is in [training/generate_round4.py](training/generate_round4.py), and the inputs are in [data/screens/round4/](data/screens/round4/).

| `part` | What it adds |
|---|---|
| `value-first` | Secrets that mostly come before the words that explain them, in many formats |
| `role-pair` | Two rows with the same value, once private and once harmless, in similar wording |
| `everyday` | Ordinary text with nothing private in it. Three quarters is German |

```text
hide: {{value}} is the password for the boathouse tablet
show: {{value}} is the name of the new rowing boat
```

In [pairs/](data/screens/round4/pairs/), each group starts with `=== app | language | slot`:

- `hide:` lines use the value as a secret, and `show:` lines use it as something harmless. Some `show:` lines mention passwords on purpose.
- `with:` lines are neutral text that may appear above or below.
- `\n` starts a new line. Only public slots may stand beside `{{value}}`.

Each `hide:` or `show:` line is one layout and has its own `screen` ID. The builder uses them evenly. Recovery phrases are also here, with 12 to 24 words, and their label may come first.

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
| `password` | `phrase`, `seed`, `words`, `word`, `plain`, `safe` |
| `api_key` | `hex`, `uuid`, `opaque`, `base64`, `id`, `totp`, `prefixed` |
| `otp` | `split`, `pin`, `alnum`, `giftcard`, `recovery` |
| `cookie` | `value`, `pair`, `attributes` |
| `bearer` | `jwt`, `opaque`, `basic` |
| `link` | `path` |
| `address` | `street` |
| `card` | `last4` |
| `account` | `sort` |
| `gov_id` | `passport`, `ssn`, `tax` |
| `private_key` | `inline` |
| `username`, `email`, `phone`, `connection`, `iban`, `cvv`, `birthdate`, `ip`, `customer_id`, `license_plate` | none |

`card`, `iban`, `account` and `cvv` are all labeled `finance`. Public slots are the methods under "Public values" in [values_v3.py](training/values_v3.py), such as `~time`, `~price`, `~sha` and `~masked`.

## Rebuild and check

Run from the repository root. Rounds one, two and four need only Python 3. The check needs only Node.

```sh
python3 v3/training/generate_v3.py
python3 v3/training/generate_round2.py
python3 v3/training/generate_round3.py
python3 v3/training/generate_round4.py
node v3/check_data.mjs
```

Run them in this order, because each round reads the earlier ones to avoid repeating them. The last command must end with `All checks passed` and updates `data/stats.json`. The same inputs and seed always give the same files.

Round three also needs `pyarrow` (listed in `requirements.txt`) and these three files, 29 MB in total. Git ignores `.cache/`.

```sh
mkdir -p .cache/round3/gitlab .cache/round3/gretel .cache/round3/code-pii
curl -fL -o .cache/round3/gitlab/gitlab.po https://gitlab.com/gitlab-org/gitlab/-/raw/98b2e6a6e225f0f8a6c0a461618eaf797e1a5032/locale/de/gitlab.po
curl -fL -o .cache/round3/gretel/train.parquet https://huggingface.co/datasets/gretelai/gretel-pii-masking-en-v1/resolve/e06eb1499ca8d54470f085021cd8e54f9efac7fd/data/train-00000-of-00001.parquet
curl -fL -o .cache/round3/code-pii/sample.jsonl https://huggingface.co/datasets/josh-hud/code-pii/resolve/80a02b906e5dcc065f2130671a663733338a39d1/sample.jsonl
```

## Common changes

- **Add a screen:** start a new round with its own folder and generator, so finished rounds stay the same. The most useful additions cover app types or secret formats that are missing.
- **Add a value type:** add a `v_name` method to `values_v3.py` and a matching pattern to `shapes` in `check_data.mjs`.
- **Add a lookalike pair:** add a group with `hide:` and `show:` lines to `round4/pairs/train.txt`.
- **Add a GitLab field:** add its English name to `gitlab-fields.txt`. The build stops if GitLab has no such message.
- **Change the size or balance:** edit the settings at the top of that round's generator.

## Rules for agents

1. Never edit the `.jsonl` files by hand. Change the screens or code, then rebuild.
2. Never type a private-looking value into a screen. Use a slot, or it stays unlabeled.
3. Never use real personal data, real credentials or real vendor key prefixes.
4. Keep every app type in one split only. Do not copy or paraphrase dev or test screens into training.
5. Treat finished rounds as frozen. Add a new round instead of changing an old one. Changing any training screens can slightly change dev and test, because values longer than eight characters are never shared between splits. Compare the `sha256` entries in `stats.json` and report any change.
6. If a check fails, look at the row before relaxing the check.
7. When adding a public source, check its license, record it in [shared/DATA.md](../shared/DATA.md), and replace its private values with slots.
8. Do not run `v2/training/select_v2.mjs` on this data without changing its output path. It overwrites the published v2 weights.
