# Failure datasets

All 31 configurations share the same 2,640 input rows. Start with [counts by model](counts.csv) and [Wide's 11 password misses](wide-target-misses.jsonl). Files ending in .gz are gzip-compressed JSON Lines. Example from this directory on macOS or Linux with Python 3 installed.

```sh
python3 - <<'PY'
import gzip, json
with gzip.open('miss-otp.jsonl.gz','rt') as rows:
    for row in map(json.loads,rows):
        if row['model']=='contextual':
            print(row['id'], row['text'], row['missed'])
            break
PY
```

| File prefix | What one record represents |
|---|---|
| incomplete | Model and row with at least one partially or entirely uncovered sensitive span |
| miss-LABEL | Same unit, restricted to rows missing that label. All 12 labels have files |
| partial | At least one sensitive value was only partly masked |
| clean-alarms | Any masking on a fully public screen |
| extra-on-private | Unnecessary masked characters on a private screen, including punctuation and whitespace |
| disagreements | One input with every model’s outputs whenever positions differ, including boundary-only differences |
| receiver | Static frame with surviving sensitive ink or an unverified frame ID |
| live-frames | One replay frame with sensitive ink, blackout, skip or unverified ID. Repeated frames can belong to the same event |

For text errors, **spans** are the expected masks and **output** holds the actual predictions. Each interval uses zero-based, half-open UTF-16 offsets. Use JavaScript text.slice(start,end). **missed** includes the original value and partial flag. **gaps** are exposed private substrings and **extra** contains mistakenly hidden public substrings. **i** is the zero-based line index in [the input](../data/test.jsonl). Use **pair** to locate the matching public or private twin. In live records use frame.i and frame.f for the row and replay position. Live frames are re-inferred, so static predictions are not substituted for missing live intervals.

Counts for missed, partial, password and OTP refer to spans. Alarms and extra refer to screens. Receiver counts static screens with visible ink from any sensitive label. Categories overlap. A row can have both extra and missed characters. The same row can fail for several detectors. Never sum the files to estimate unique examples. For regression use, group by pair and retain both sides.
