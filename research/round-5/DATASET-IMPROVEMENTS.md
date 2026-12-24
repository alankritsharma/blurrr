# What Vinayak’s data changed and what to collect next

## Where the screens came from

[Vinayak Joshi](https://github.com/vinayakjoshi18) contributed [PR #2](https://github.com/alankritsharma/blurrr/pull/2) and [PR #3](https://github.com/alankritsharma/blurrr/pull/3). The six source JSONL files used here match [the repository data](../../v3/data/) byte for byte. See the [original generation guide](../../v3/HOW_DATA_IS_CREATED.md), [data card](../../v3/data/README.md) and [pinned contribution](https://github.com/alankritsharma/blurrr/commit/799135211205591f8ce288d51dd3e7af8f4cc83f).

| Source | Contribution | Use |
|---|---|---|
| Vinayak’s first round | 10,000 training rows from synthetic UI templates with English and German text | Standalone R1 byte network and the combined training pool |
| Vinayak’s second round | 6,000 more training rows, new screen families, clipped values, typing, popups and public/private lookalikes | Combined R1+2 byte network, varied tree and proposal classifier |
| Earlier synthetic UI work | 50,000 UI training rows and 24,000 paired training rows | Varied tree alongside the 16,000 contributed training rows |
| Development data | 900 contributed development rows plus separately generated paired screens | Model calibration and parser diagnostics |
| Round 5 test | 2,640 fresh synthetic screens in 30 layout groups | Final comparison of the frozen configurations |

The contribution used AI-assisted writing to create realistic screen templates. Code filled slots with fictional values and computed exact offsets. A separate coding agent also helped create and validate the paired benchmark with fresh templates, seeded sampling, public controls and disjointness checks. The benchmark author did not receive detector outputs for filtering. No human independently adjudicated the labels. All text here is synthetic. The real-app capture workflow in [PR #4](https://github.com/alankritsharma/blurrr/pull/4) supplied no training or evaluation examples for these runs.

The varied tree weighted contributed examples more heavily. The byte network was trained from scratch. A further classifier learned which proposed spans to retain from 16,000 contributed training rows. These base models saw those rows too, so development performance can be optimistic. Check the [independent Chrome measurements](results/comparison.json) before drawing conclusions.

## Evidence for the second contribution

On the exact same Round 5 inputs, switching the FP32 byte detector from R1 to R1+2 gave the following results.

| Training data | Passwords | OTPs | Complete credentials | Clean alarms |
|---|---:|---:|---:|---:|
| R1 | 449/600 | 119/600 | 634/1,272 | 545/1,320 |
| R1+2 | 548/600 | 419/600 | 1,019/1,272 | 911/1,320 |

The second fit protected **385 more credentials**, including **300 more OTPs**, and flagged 366 more clean screens. Both runs used the same architecture and decoder with separate early stopping. The second round adds volume and variety together. A single training seed cannot isolate the cause. The hybrid results also reflect parsing, masking and weighting changes.

## How to build the next dataset

Prioritize complete recall for credentials. A partially visible password is a failed example. Measure clean alarms and unwanted masking separately so a detector cannot win simply by covering the whole screen.

1. **Start with the 11 Wide misses.** Six put the password on the line before its explanation. Five inserted a description between the label and an ordinary-looking value. Include multiple languages, passphrases made of common words, mixed case, punctuation, and different positions. Pair each secret with the same string used as a harmless title.
2. **Add conversations.** Context missed 53 OTPs on a family-messenger layout. Put a question and answer in separate messages, vary speaker order and include unrelated nearby numbers. Pair each with a public reference or tracking number.
3. **Vary the hard negatives.** Collect synthetic backup names, firmware versions, themes, help text and empty fields. Include similar-looking credentials in adjacent cells. Keep full text and public twin IDs so false masks can be reproduced.
4. **Cover broader privacy.** Include personal names, finance and other contact details. Score each separately. A perfect OTP result says little about their recall.
5. **Protect the next holdout.** Keep pairs, translations and template variations together. Split by app and layout before generating values. Deduplicate normalized text and private values against earlier sets. Have a second reviewer audit ambiguous labels. Freeze the next model and thresholds before opening its new test set.

Round 3’s 6,800 test screens informed alignment. Round 4’s 2,640 screens exposed a prompt-direction ambiguity and informed Context. Both count as development history for Round 5. All published Round 5 failures now count as seen. Use them for regression tests and design inspiration, with newly written templates and values for future evaluation.
