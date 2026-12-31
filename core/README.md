# @blurrr/core

A dependency-free ESM SDK that detects sensitive text with bundled models. It runs locally in Node.js and modern browsers. The factory reads model files. Inference sends no text or predictions over the network.

This alpha is for experiments with fictional data. Models miss sensitive values and can mask ordinary text. The SDK operates on the string you supply. It has no access to screen pixels or text outside that string.

## Node.js

Use Node.js 20 or newer. From a checked-out copy, import the entry point directly. To install the SDK in a separate project, run `npm pack ./core` and install the resulting tarball with `npm install ./blurrr-core-0.1.0-alpha.tgz`.

```js
import { createDetector } from '@blurrr/core';

const detector = await createDetector({ model: 'medium' });
const text = 'Password: Tulip-A7!';

detector.detect(text); // [{ start: 10, end: 19, type: 'password' }]
detector.redact(text); // 'Password: █████████'
detector.info;        // { model: 'medium', name: 'Round 10 Adaptive Language', version: '0.1.0-alpha' }
```

## Browser

Copy the SDK directory to your static site. Preserve the relative directory structure so the modules can load the adjacent model assets. Serve it over HTTP(S) with standard JavaScript module MIME types. With the SDK at `./core/`, use this in a module script.

```js
import { createDetector } from './core/index.mjs';

const detector = await createDetector({ model: 'small' });
const spans = detector.detect('Email: demo@example.test');
```

For responsive interfaces, initialize the detector in a dedicated module worker, especially for large inputs and the large model. In Manifest V3, use an extension-owned document or a dedicated module worker created by that document. Package the complete SDK with the extension and allow WebAssembly in the extension pages' CSP with `script-src 'self' 'wasm-unsafe-eval'; object-src 'self'`. The SDK uses dynamic imports, which Manifest V3 extension service workers do not support.

## API

- `createDetector({ model? }?)` loads `small`, `medium` (default), or `large`. Unknown model names reject with a `RangeError`. Keep the resolved detector to process multiple strings with the same loaded model.
- `detect(text)` synchronously returns sorted, non-overlapping spans. Each span has inclusive `start`, exclusive `end`, and `type`. Indices are UTF-16 code units, so `text.slice(start, end)` extracts the covered value.
- `redact(text)` synchronously replaces each detected UTF-16 code unit with `█`, preserving CR and LF. The output keeps the same JavaScript string length, including for astral characters.
- `info` contains the selected `model`, its display `name`, and the SDK `version`.

Span types are `password`, `otp`, `key`, `link`, `person`, `contact`, `address`, `number`, `birthdate`, and `sensitive`. Small and medium emit untyped ranges. The SDK adds best-effort labels from recognizable values or nearby explicit fields. Large also contributes its encoder labels. Use `sensitive` as the fallback category and keep it covered when acting on detections. Category labels can be wrong.

See [model cards](MODEL-CARDS.md) and [attribution](NOTICE.md) for model lineage, training sources, and limitations.

## Verify the package

Run `npm test` from the SDK directory. To inspect the packaged files without publishing, run `npm pack --dry-run`.
