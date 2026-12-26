# Round 8 – wrapped recovery words and Mini width

[Offline benchmark](comparison.html) · [Raw results](results/) · [Archive checks](../round-9/ARCHIVE.md) · [Stress data](stress.jsonl) · [Failure analysis](results/summary.json) · [Threshold audit](audit.txt)

**Audit finding.** Width 192 fully masked the screen on both extra regression successes and all 47 extra targeted successes. Its recall gains do not demonstrate selective detection.

Run locally inside the original workspace. The Round 7 weights, fixtures and extension remain unchanged. Gemma and DGX are unused.

- original loads refit-anchors7. fixed adds adjacent line recovery-word extraction on the original UTF-16 offsets. It scans either direction up to eight lines, stops at blank or incompatible lines, and requires at least twelve words over two or more lines. This operates on supplied text. It cannot join missing DOM text.
- w48, w128 and w192 each fuse the same refit, anchors and wrapped rule with one INT8 Mini using the Round 7 contextual policy. Width 48 reuses the Round 7 span checkpoint. The other widths train from scratch using the same cached train/dev windows, seed 701, optimizer, batch order, complete-span objective, early stopping and decoder. One seed per width. The fixed learning rate tests a direct width substitution, not each size's best possible tuning. INT8 weights expand to float in WASM memory.
- Use the original as a regression reference. A larger candidate needs fewer decoded credential leaks than fixed, no new leaks on previously protected screens and no extra unavailable frames, then compare public ink loss, false alarms and latency. A safety regression blocks promotion. All results are synthetic and exploratory.
- Round 7 test data informed the change and is now regression data. Vinayak's targeted set is text only. The new synthetic stress set is constructed to exercise the parser and is not independent validation. The 228-frame 1080p replay is paced at 30 fps. Missing stamps and black frames count against availability. Static frames use predictions computed separately in Chrome. The receiver checks decoded VP8 pixels, not a conferencing client.

## Reproduce

From next/round8 with the existing Round 7 caches and next/byte environment:

```sh
mkdir -p .cache results
cp ../round7/mini/span.bin mini/w48.bin
cp ../round7/.cache/span-ref.json .cache/w48-ref.json
for i in 128 192; do ../byte/.venv/bin/python mini/train.py "$i" > "mini/w$i.log" || exit; done
for i in 48 128 192; do sh mini/build.sh "$i" || exit; done
sh benchmark.sh
```

The benchmark overwrites results. The pilot directory is an earlier diagnostic run during training with an earlier rule. Use results/summary.json for comparisons. The raw .json.gz files include predictions, timings, browser metadata and decoded frame measurements.

## Results on Apple M2, Chrome 158

| Hybrid | Total weight bytes | Credentials /520 | Static VP8 leaks | Live leak frames /228 | Clean alarms /640 | Public ink lost | Text p95 ms | PR9 /400 | PR9 alarms /400 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Original |299772|481|39|10|91|9.96%|1.42|341|52|
| Fixed |299772|501|19|9|91|9.96%|1.375|341|52|
| Fixed + 48 |840260|501|19|9|100|11.45%|1.54|376|60|
| Fixed + 128 |1872420|501|19|9|101|11.85%|2.65|365|59|
| Fixed + 192 |2873252|503|17|9|101|33.72%|4.17|388|69|

All final replays had zero unavailable frames. The original leaked all 72 private stress screens. All fixed variants leaked zero. Stress clean alarms were 12, 12, 19, 20 and 24 out of 72 respectively. Each of the 20 newly protected regression cases came from one wrapped layout. Width 192 added two static protections with no new static leaks, but obscured a third of public ink and left the live count unchanged. Keep fixed as the working baseline and 192 as a research candidate. None is cleared for real secrets. Prioritize the two layouts accounting for 16 residual failures and obtain fresh evaluation data before promotion.
