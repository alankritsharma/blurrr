# Round 7 · Streaming privacy lab

**Experimental, fictional content only.** This local MV3 extension rehearses one supported layout. It never requests tab capture, page access or network permissions. It cannot protect a real meeting or a separately shared tab.

[Fallback measurements](fallback.md) · [Presenter screenshot](results/fallback-presenter.png) · [Audience screenshot](results/fallback-audience.png) · [Test schedule](schedule.mjs) · [Training](train.mjs) · [Action policy](src/policy.mjs)

## Try the demo

In Chrome's extension manager, enable developer mode and load the unpacked folder. The R6 baseline is in `unpacked-r6/`. A build using the preselected Round 7 detector goes in `unpacked/`. Open the extension, open its audience window and check the test card. Only the audience window shows the sanitized canvas. The presenter tab contains the original values and private controls.

Slide through the message updates and compare Password, Project title and Unresolved. The first three updates have identical values. The fourth can supply a reason to reveal the message. HOLD keeps an uncertain field covered. MASK covers a known private field. SHOW releases a permitted region. The detector can still mask a public value. Right-click a value or a selection to reveal, redact or restore automatic behavior. Changing the message invalidates that message's override. Escape clears reveals and blacks out the canvas.

Six static project rows have fixed demo permissions. The seventh field reads a synthetic DOM input, associated label, current type, autocomplete, visible role suffix and completion flag. The policy runs against the displayed revision. Only a sanitized bitmap crosses to the audience, with sequence checks and a heartbeat. The static regions isolate manual control behavior. They are excluded from the detector measurements. An explicit presenter reveal can show a credential after confirmation.

## Verify this packaged build

From the Round 7 archive directory with its pinned Playwright dependency installed, run `node extension/check-packaged.mjs`. Set `CHROME` to an alternate local executable. Use `--fallback` to verify the archived R6 reference. Fresh control measurements go to `.cache/extension`.

## Original workspace protocol

Run from the original workspace root with the existing Chrome installation, Node 23 and Playwright Core under `next/`. For a selected build provide `next/round7/selected-files.json` as a JSON list of relative workspace paths including all model dependencies. The entry point `next/round7/selected.mjs` must export an asynchronous `create()` resolving to a synchronous function from a string to half-open UTF-16 intervals. Missing selected manifest defaults to a fallback build. Add `--fallback` to **each command after training** to build and measure the R6 Recall reference instead. Use a separate copy for repeated measurements because each family writes to its own fixed filenames.

```sh
node next/round7/stream/train.mjs
node next/round7/stream/build.mjs
node next/round7/stream/extension-test.mjs
node next/round7/stream/quality.mjs
node next/round7/stream/replay.mjs
node next/round7/stream/report.mjs
```

The Chrome tests launch in an isolated profile. Run one at a time away from CPU-heavy training for interpretable timing. The timed script checks the unmasked positive control after saving all outputs. If the assertion fails, retain the evidence and run the report anyway. A missing control cannot be scored as protection. The generated report is `selected.md` or `fallback.md`.

## What was measured

- Training fits a three-action softmax with 27 weights on 432 hand-labeled observations from 27 scenarios and eight values, each rendered both in progress and complete. Inputs include current role and label cues, field attributes, completion and two value-shape indicators. This is a small supervised policy over hand-designed features. It has no access to future messages or hidden expected outputs. No real user data was used.
- Evaluation uses 12 matched synthetic pairs with new wording and values, each side lasting eight updates. Eight pairs have identical first four snapshots. Four pairs differ by metadata from the first update. In the first eight, the suffix arrives at the fifth update and completion at the seventh. The final private value is considered sensitive even while it is being typed. Role markers are available through the fixture's aria-description and appended to the displayed value. The setup assumes a trusted field boundary. It cannot discover a field from pixels. The policy and examples share an author and vocabulary. These scenarios are separate from the blind text evaluation.
- The immediate comparator always runs the text detector. The until-complete policy waits for a completion signal before showing an otherwise unflagged value. Cue releases only when it recognizes a public cue. Learned releases at a public probability of at least 0.88, a prespecified heuristic threshold. All three defer to private cues, protected attributes and any model hit on the field. No-meta drops labels, type and autocomplete from Learned. The original, perfect-label and mask-all controls test different parts of the measurement pipeline.
- Extension checks load the actual unpacked extension and inspect the audience canvas before and after local VP8 decoding. They cover manual controls, message changes, selection reveal, credential confirmation, recycled fields, repeated edits, blackout, heartbeat loss and navigation. The requested freeze event was not observed on the fallback run.
- In the two sequence experiments the presenter logic and model are imported directly into a separate Chrome test page. The harness populates a DOM field then uses its observed values. It paints fixed cells using the same text renderer. These runs measure the policy and local decoding, excluding popup transport and a real conference. Each secret is placed at the start of the field. Every visible bright sample corresponding to a private stroke counts as a leak. The reference captures non-space ink, so text completeness must still be measured separately.
- The added untimed quality pass sends all 192 frames at 1536 × 128 through WebCodecs. It checks every sequence stamp. Public ink loss is pre-encoding loss on the public clips, weighted by original public strokes with equal per-frame duration. The delay burden charges all obscured public updates after evidence, including permanent masks. It is a nominal frame-time equivalent. Unresolved policy actions and missing output frames are separate failure modes.
- The paced run re-infers each scheduled update at 30 Hz on a 1080p background. A 100 ms output deadline forces blackout. Continued lateness can skip subsequent frames. A missing or mismatched decoded frame is unavailable. The effective frame rate counts valid frames over elapsed wall time. Public ink loss is suppressed in runs with skips. For the raw model comparator and controls a HOLD count of zero does not establish safety.

## Interpretation of the R6 fallback

In the untimed pass, Learned and Cue both protected all 12 private clips while preserving all public ink at the end of 10/12 public clips. Three clips still ended on HOLD. Learned did not improve on Cue, so use Cue as the simpler reference in future trials. Removing metadata left only 6/12 public endings fully clear. Immediate exposed every private clip from the first update. Waiting for completion alone still leaked one private clip.

The initial paced run overlapped other work on the Mac and failed the raw positive-control check (8/12 exposed, compared with 12/12 in the untimed pass). Even the perfect-label renderer had 108/192 unavailable frames. The original results are retained. The separate quality check was added to evaluate the actual masks when every update could be decoded. It cannot rescue the availability failure. Neither benchmark establishes safety on arbitrary web content.
