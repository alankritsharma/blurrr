# blurrr v3

A text detector for English and German. It finds names, contact details, passwords, codes, keys and other private values, and returns their positions. It runs inside a browser or Node.js and sends nothing anywhere.

**Research preview. Do not rely on it to protect a live screen share.** It still misses secrets and still hides some harmless text.

```js
import { load } from "./detector.mjs";
const detect = await load();
detect("Winter-Sonne_42 is the password for the tablet");
```

Ranges are half-open UTF-16 offsets. To try it, serve this folder and open `demo.html`:

```sh
python3 -m http.server 8791 --bind 127.0.0.1 --directory v3/model
```

## Results

Every model was scored by the same script. A value counts as hidden only if every character is covered. F1 is per character.

| Test | Model | Passwords, codes and keys hidden | Clean texts flagged | F1 |
|---|---|---:|---:|---:|
| Round 10 confirmation, 2,000 texts | v2 | 723 of 1,000 | 1,000 of 1,000 | 0.470 |
| | Round 10 Adaptive | 688 of 1,000 | 86 of 1,000 | 0.547 |
| | **v3** | **781 of 1,000** | **53 of 1,000** | **0.838** |
| Round 10 main test, 10,000 texts | v2 | 3,789 of 5,000 | 4,336 of 5,000 | 0.492 |
| | Round 10 Adaptive | 4,348 of 5,000 | **914 of 5,000** | 0.737 |
| | **v3** | **4,545 of 5,000** | 1,069 of 5,000 | **0.841** |
| Newmean public test, 629 English and German texts | v2 | 11 of 22 | 220 of 270 | 0.344 |
| | Round 10 Adaptive | **14 of 22** | **33 of 270** | 0.415 |
| | **v3** | 9 of 22 | 64 of 270 | **0.696** |

On the Newmean test, v3 hides 360 of 591 private values of all kinds, v2 hides 403 and Adaptive hides 196. v2 gets there by hiding 17.4% of public text, against 1.7% for v3.

| Our own tests, all private values hidden | v2 | Adaptive | v3 |
|---|---:|---:|---:|
| Round one | 823 of 1,192 | 905 of 1,192 | **1,088 of 1,192** |
| Round two | 674 of 924 | 632 of 924 | **822 of 924** |
| Round three | 712 of 842 | 692 of 842 | **822 of 842** |
| Round four, passwords and codes only | 209 of 400 | **393 of 400** | 349 of 400 |

## Known limits

- It misses about one secret in five on wording it has never seen, mostly ordinary words used as passwords.
- It hides about one in five harmless lookalikes on the Round 10 main test, such as an order number that looks like a login code.
- On our round one and two tests, Adaptive hides more passwords and codes (94% and 95%, against 89% and 92%).
- Only English and German were trained and tested. It was not tested on real screens.
- The first version of this model was scored on all tests before the last training run. Training data and settings were chosen without using rows from the Round 10 or Newmean tests, but those scores were seen once in between.

## How it works

- **Encoder:** [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), 22.6 million parameters, fine-tuned to label each word piece. Letter case, spaces and line breaks are extra inputs. Weights are stored in 8 bits, 23.1 MB.
- **Specialist:** the 91 KB password and code rules from Round 10 by Alankrit Sharma. They only ever add ranges.
- **Runner:** [encoder.mjs](encoder.mjs) and a small WebAssembly program built from [kernel.c](kernel.c). No packages are needed. A short screen text took about 8 ms (median) and 17 ms (95th percentile) in Chrome on an M3 Pro, after the first call.

## Training data

- v3 rounds one to four: 26,500 rows
- 1,800 NVIDIA Nemotron-PII documents
- Samples of the v2 interface data (12,000 rows in the first run, 8,000 in the second) and of the Round 10 specialist pairs (20,000 rows in each run)
- Second run only: 7,606 rows in [varied-screens.jsonl](training/varied-screens.jsonl). Qwen3-4B-Instruct-2507 wrote the wording on a Mac with placeholders, and our generator filled in fictional values, so labels are exact

No training row is identical to a test row. The scripts are in [training/](training/). They need the `research/round-10` folder from its branch, or set `BLURRR_ROOT` to a checkout that has it.

## License

Apache 2.0, like the encoder and Qwen3. The Nemotron-PII training documents are CC BY 4.0 by NVIDIA. See [data attribution](../../shared/DATA.md).
