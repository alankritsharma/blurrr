# Tiny v2 candidates

The [fit record](../../results/training-v2.json) reports thresholds, fit times, and validation performance for all four candidates. Each JSON here includes its selected validation threshold. Load it using the same v2 detector.

| Export | Trees | Synthetic training rows |
|---|---:|---:|
| [Compact](compact.json) | 80 | 50,000 |
| [Standard](standard.json) | 150 | 50,000 |
| [Data control](subset.json) | 150 | 10,000 |
| [Selected](../blurrr-tiny-v2.json) | 220 | 50,000 |

All four include the same 1,800 NVIDIA training documents. The final test report evaluates the selected export.
