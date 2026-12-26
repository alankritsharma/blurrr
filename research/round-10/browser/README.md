# Round 10 browser relation experiments

This synthetic lab compares five policies on the same live DOM panel. It assumes the caller can enumerate visible labels and fields inside the panel. None of these policies ever removes an inherited mask. A missed candidate can be recovered, but an inherited false positive cannot be fixed by this adapter.

- **text** passes through the detector.
- **metadata** adds mandatory masks from input type, autocomplete, accessible name, label associations and credential terminology. This is intentionally conservative about ambiguous names.
- **layout** adds the nearest aligned credential label above or left of a field.
- **tree** flattens five field features and two 13-feature relation edges into a boosted binary classifier with 50 trees. Deployed JSON is 14,901 bytes.
- **graph** uses one learned message-passing step. Each of the two nearest label nodes sends a message computed by a shared 13-to-16 ReLU projection of its lexical and geometric relation. The value node sums these messages, concatenates five local features, and applies an eight-unit ReLU layer and binary head. Deployed JSON is 8,394 bytes. Both learned models use a zero-logit decision threshold plus mandatory metadata protection.

## Browser API

Import snapshot and create from context.mjs and bundle the appropriate JSON in the same folder. Call const adapt = await create('graph') once. After each relevant mutation call const view = snapshot(root) and const ranges = adapt(view, await detect(view.text)). Half-open UTF-16 offsets refer to view.text, a newline-separated DOM-order string. Each part also exposes node, content, rect, start and end. Compute a new snapshot when layout changes, even when text is unchanged. For async inference, discard stale results and hold or protect the output pending a fresh decision. Rendering into a real shared surface requires an independently tested mapping from these ranges to pixels.

## Reproduction

Run from the historical workspace root with the local Chrome launcher. To reproduce the fits, run the following before freezing a new experiment. This overwrites model files.

```sh
node next/round10/browser/prepare.mjs
(cd next/round10/browser && OMP_NUM_THREADS=2 ../../../.venv/bin/python train.py tree && ../../byte/.venv/bin/python train.py graph)
```

For frozen models run `node next/round10/browser/run.mjs baseline adaptive`. Each ID selects the corresponding synchronous text detector through ../models.mjs. The browser builds fixtures, measures real element geometry, runs inference and evaluates redactions on a flattened VP8 receiver. The summary and raw .json.gz files report each mode. The receiver can use one decoded frame for modes predicting identical spans on a given screen. This reuse applies to static and unpaced cases only. The reported adapter latency excludes DOM extraction and text inference.

## Scope

- 4,000 matched training pairs produced 16,000 input-field nodes and 32,000 relation edges. The 1,000 evaluation pairs comprise 1,000 private screens with one secret and a distractor and 1,000 public screens with two public fields. Payload index ranges, heading vocabulary, field spacing and dimensions are split independently. Some label vocabulary and layout templates repeat. A pair reuses its values, altering label semantics or browser metadata. No value is taken from a user.
- Samples cover English and German terminology, OTPs, passwords, recovery phrases, bearer strings, API keys and private keys. The layouts include metadata, explicit HTML label linkage, labels above/below/left/right, and missing cues. Vertical examples have double weight, and the aria and assist groups both use aria-label. Missing-cue private/public controls have no semantic evidence distinguishing roles. The generator is controlled and template-based, distinct from the separate final text holdout.
- 200 dynamic episodes reuse mounted nodes in a public state then two successive private states with swapped credential roles. All 600 frames are measured unpaced. The first 20 episodes also run in five independent paced 1080p 30 fps replays (60 frames, 40 private per mode). All paced modes include the same two missing-cue episodes. Unavailable frames invalidate claims about continuous protection. These are scripted role changes, not asynchronous observer-race tests.
- A leak means any surviving bright credential stroke on the decoded synthetic text surface. Clean alarms are counted on public-only screens. Public ink loss is across the full sequence. Exact same visible text may have different accessible metadata. This benchmark does not measure live tab capture, actual field-pixel occlusion, external conferencing services, shadow DOM, iframe access, OCR or arbitrary websites.
