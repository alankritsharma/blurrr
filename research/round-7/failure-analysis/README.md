# Credential failures

Each JSONL row contains a fictional screen, the expected half-open UTF-16 span, and the detector’s predicted masks. A partial mask leaves at least one annotated position uncovered. An untouched span has no overlap with the predicted masks.

| Evaluation | Wide | R6 Recall | R7 selected | R7 broad Mini fusion |
| --- | ---: | ---: | ---: | ---: |
| Fresh 1,280-screen set | 90 | 82 | 39 | 29 |
| Vinayak’s targeted PR9 test | 177 | 168 | 59 | 24 |

Start with [the selected detector’s 39 fresh misses](blind-refit-anchors7-misses.jsonl) or [the PR9 regression cases](pr9-refit-anchors7-misses.jsonl). The complete [error analysis](../results/error-analysis.json) includes label and boundary breakdowns. View [the interactive leaderboard](../comparison.html) for a sample of failures for all 46 configurations. [Paired uncertainty estimates](../results/paired-confidence.json) account for repeated layout families when comparing against Wide.

The remaining selected-model misses include 20 out of 20 credentials from one wrapped-text layout family. Reusing these opened examples for development requires a new blind set for any later quality claim.
