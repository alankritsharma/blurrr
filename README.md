<div align="center">
  <img src="extension/icons/128.png" width="72" alt="blurrr icon">
  <h1>blurrr</h1>
  <p><strong>On-device redaction for Chrome and JavaScript.</strong></p>
  <p>Cover sensitive text directly on the Chrome tab you share, or detect and redact it in your own application.</p>
  <p><code>Chrome 116+</code> · <code>Node.js 20+</code> · <code>Apache-2.0</code> · <code>Experimental alpha</code></p>
</div>

[Chrome quick start](#try-it-in-chrome) · [JavaScript SDK](#javascript-sdk) · [Models](#choose-a-model) · [Benchmarks](#benchmark) · [Playground](#playground)

> **Use fictional data for rehearsals.** Redaction can miss sensitive content, and newly rendered text can appear before detection. Check the source tab before sharing and after navigation. Live conferencing output has yet to be verified.

![A Gmail message in Chrome on a Mac. Black covers hide the names, email addresses, password, verification code, API key and phone number, and the blurrr panel says "Redaction is on, 9 covers in view".](docs/gmail.png)

<sub>Large model on a recreated Gmail page with made-up mail. The covers and the panel are real blurrr output.</sub>

## Try it in Chrome

| Build | Includes | Download file |
| --- | --- | --- |
| Lite | Small and Medium | `blurrr-chrome-lite-0.1.1-alpha.zip` |
| Full | Small, Medium and Large | `blurrr-chrome-0.1.1-alpha.zip` |

1. Extract one build from [Releases](../../releases). To build from source, run `npm run build` and use `dist/chrome-lite` or `dist/chrome`.
2. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**. Select the directory containing `manifest.json`.
3. Open a tab with fictional content. Click blurrr, select **Medium**, and choose **Activate on this tab**. Once scanning finishes, check the page for exposed values.
4. For a rehearsal in a call, share that source tab. Both you and your viewers see the same covers. Activate and recheck each new page before presenting.

Right-click to hide an element, reveal it for five seconds, or restore automatic masking. A reveal is visible to viewers. Use **Emergency cover** in the popup for a page-wide cover. Stop presenting before changing settings, revealing text, or navigating.

## JavaScript SDK

Download the SDK archive from [Releases](../../releases) and install it in a Node.js 20+ project.

```sh
npm install ./blurrr-core-0.1.0-alpha.tgz
```

```js
import { createDetector } from '@blurrr/core';

const detector = await createDetector({ model: 'medium' });
const text = 'Password: Tulip-A7!';

detector.detect(text); // [{ start: 10, end: 19, type: 'password' }]
detector.redact(text); // 'Password: █████████'
```

The SDK returns half-open UTF-16 ranges for use with JavaScript string offsets. The models load from bundled files and run locally in Node.js or a browser. The package includes TypeScript declarations. [SDK reference](core/README.md)

## Choose a model

| Model | Learned weights | Architecture | When to try it |
| --- | ---: | --- | --- |
| **Small** | 300 KB | Decision trees, byte-level network, and span rules | Lowest weight footprint |
| **Medium** | 1.11 MB | Contextual network with credential specialists and language rules | Default for interactive use |
| **Large** | 23.19 MB | Quantized MiniLM token classifier with credential specialists | Finer span boundaries on our confirmation suite |

All three tiers were evaluated on English and German text. Sizes exclude tokenizers, runtime code, and memory used during inference. [Model cards](core/MODEL-CARDS.md) · [Upstream attribution](core/NOTICE.md)

## Benchmark

The same 2,000 fictional English and German texts were used for all four rows. The suite contains 1,000 credentials and 1,000 clean lookalikes. A credential counts as protected only when every character is covered. An alarm is any mask on a clean example.

| Detector | Complete credentials ↑ | Clean alarms ↓ | Public text covered ↓ | Character F1 ↑ | Chrome p95 ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Small | 589/1,000 | 86/1,000 | 8.21% | 50.59% | 1.40 ms |
| Medium | **782/1,000** | 99/1,000 | 9.40% | 60.33% | 1.85 ms |
| Large | 781/1,000 | **53/1,000** | **0.95%** | **83.76%** | 23.90 ms |
| Newmean Nano Q4 | 627/1,000 | 890/1,000 | 11.26% | 56.69% | 15.67 ms |

The benchmark uses a credential-focused policy and reused synthetic families. Newmean Nano ran with default settings under its broader PII policy. Latency is per text on an Apple M2, and the Large measurements came from a separate Chrome session. [Methodology](benchmarks/README.md) · [Full comparison](benchmarks/comparison.csv) · [Newmean Nano model card](https://huggingface.co/newmean-ai/pii-nano)

The Chrome extension adds field metadata and contact rules. Full passed **15/15** and Lite **14/14** packaged browser checks. Both kept the tested text covered at four scroll positions with viewport overlays disabled, including after VP8 decoding. [Full Chrome results](tests/evidence/scroll-0.1.1/full.json) · [Lite Chrome results](tests/evidence/scroll-0.1.1/lite.json)

## Playground

Run `python3 scripts/rehearsal.py` from the repo root. Open [the fictional inbox](http://127.0.0.1:8791/) to try the extension or [the playground](http://127.0.0.1:8791/playground/) to compare all three SDK tiers side by side. The server binds to loopback.

[![Launch video: twelve people on a call can read a password in a shared Gmail tab, then blurrr covers it.](docs/blurrr-launch.webp)](docs/blurrr-launch.mp4?raw=true)

<sub>Click the video to download it with sound. Recreated Gmail page with made-up mail.</sub>

## Build and verify

```sh
npm ci
npm test
npm run benchmark
npm run build
node scripts/verify-packages.mjs
BLURRR_EXTENSION_DIR=dist/chrome node tests/chrome.mjs
```

Use Node.js 20+, Chrome, zip, unzip, and tar. Build outputs and checksums are written to `dist/`. [Browser test guide](tests/README.md)

## Privacy and coverage

The extension reads supported webpage content in the tab you activate and performs inference on-device. Its covers affect the visible page. The underlying text can still be accessed by the site and browser tools. Screenshots embedded in pages, canvas, video, browser chrome, and other apps are outside reliable coverage. [Privacy](PRIVACY.md) · [Security](SECURITY.md)

[Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Apache 2.0 license](LICENSE)
