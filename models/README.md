# Choosing a model
All tiers run locally. The SDK and Chrome ZIP include all three. The individual ZIPs contain one detector and its dependencies. Use the same ID to select the corresponding tier in the SDK. No online registry is needed. The tiers represent different architectures, not a monotonic quality ranking.

| ID | Frozen source | Learned weight bytes | Full / 1,000 | Clean alarms / 1,000 | Public character loss | Char F1 | Chrome p95 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| small | Round 8 Fixed | 299,772 | 589 | 86 | 8.21% | 50.59% | 1.395 |
| medium | Round 10 Adaptive Language | 1,107,664 | 782 | 99 | 9.40% | 60.33% | 1.850 |
| large | Vinayak v3 INT8 plus specialists | 23,192,352 | 781 | 53 | 0.95% | 83.76% | 23.900 |

**Small** uses a refitted tree, local byte network, ranker, anchors and wrapped recovery phrase extraction. It is the low-footprint control. **Medium** adds contextual and specialist detection and broader English/German cues. It is the default for interactive testing. **Large** is Vinayak Joshi’s MiniLM token classifier with learned formatting features, a WebAssembly kernel and two additive Round 10 specialists. It retains far more surrounding text on this suite. This release uses revision 1182ff88009138b4315b43e0ade97fa1f8024a1a. The newer four-bit variant has not been validated for this release.

Weights exclude tokenizer data, executable support code, archives and expanded runtime memory. The p95 figures come from earlier local Chrome text runs, not frame timings. See [evaluation design](../benchmarks/README.md). Every tier missed credentials and every tier obscured public examples. The largest remaining gap is ordinary language used as passwords.

## Dataset lineage
Small inherits synthetic browser text, earlier varied screen training and the Round 7 candidate and ranking fits. Medium adds Round 9 contextual training and Round 10 specialist pairs. Large fine-tunes all-MiniLM-L6-v2 with mixed v3 rounds 1–4, v2 UI samples, NVIDIA Nemotron-PII documents, paired Round 10 data and 7,606 generated placeholder-based examples. The release includes the fictional evaluation set, not training corpora. No private user captures are needed for testing.
