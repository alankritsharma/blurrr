---
language:
- en
- de
task_categories:
- token-classification
pretty_name: blurrr Tiny v2 evaluation and training data
configs:
- config_name: synthetic-ui
  data_files:
  - split: train
    path: train.jsonl
  - split: validation
    path: dev.jsonl
  - split: test
    path: test.jsonl
- config_name: nemotron-sample
  data_files:
  - split: train
    path: documents-train.jsonl
  - split: validation
    path: documents-dev.jsonl
  - split: test
    path: nemotron-fresh.jsonl
---

# blurrr Tiny v2 data card

These files contain fictional text and ground-truth masking intervals. The two configurations have different annotation policies. Keep them distinct when scoring.

| Split | Synthetic UI rows | Clean UI rows | NVIDIA documents |
|---|---:|---:|---:|
| Train | 50,000 | 17,323 | 1,800 |
| Validation | 3,000 | 1,077 | 200 |
| Test | 3,000 | 1,111 | 500 |

## Schema

Each row has an ID, text and spans. Every span contains a label, a start offset and an exclusive end offset in UTF-16 code units. Use JavaScript string slicing or convert offsets before indexing by Python code point. UI and supplemental training rows also carry a language field. Fresh test documents include their original row index. The target is the union of intervals. The model learns binary masking and does not predict the category.

## Synthetic UI

The generator uses seed 5709, equal row counts per language, distinct template pools and disjoint annotated values across the three splits. Repeated values within a split are possible. Negative contexts include public releases, colors, build IDs, disabled credential fields and code fragments. Credential examples include cookies, connection strings, authorization values and reset parameters. Other labels cover common contact and financial values. The name vocabulary, field roles, fictional service formats and arrangement of neighboring fields are limited. UI text is generated directly. There are no images, live recordings, DOM geometry or evidence of real-world prevalence.

The synthetic data was generated for this project. The original fixtures are licensed under the [Apache License 2.0](../../LICENSE).

## NVIDIA subset

NVIDIA, *Nemotron-PII*, revision `b70ffaf5ff39e079776134c5bf4381f00a9fd1ed`, licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). [Source dataset](https://huggingface.co/datasets/nvidia/Nemotron-PII)

The local transformation keeps text, source IDs and span labels, converts offsets and strips unrelated fields. The release contains duplicate IDs. Training and validation use a deterministic shuffle of the first batch group containing at least 3,000 unique validated training records, after excluding held-out IDs and duplicated text. This is a convenience sample. Fresh evaluation uses 500 documents sampled without replacement from 50,000 unique test IDs after excluding the original 500 regression IDs. The full public label set counts, including categories beyond developer credentials. Test documents have a different provenance from generated UI examples but share the NVIDIA annotation scheme with supplemental training.

## Reproduction and limits

Run `shared/training/public.py` with `--fresh` on the pinned NVIDIA test file and `v2/training/generate_v2.py` on the pinned training file. Both check input hashes. The local project report contains commands. These fixtures support controlled comparisons of text detectors. They do not measure exposure in transmitted video or establish protection of every secret.
