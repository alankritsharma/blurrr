# blurrr · v0.1.0-alpha

**Cover sensitive text directly on a Chrome page.** The presenter and viewers see the same opaque masks. A local JavaScript SDK powers the extension and the comparison playground. No separate audience window, API key or cloud inference.

> **Experimental. Use fictional data only.** All three detectors miss credentials. A change can be visible before a mask appears. This extension cannot control a meeting client's capture pipeline. Stop presenting before navigating, revealing text or changing settings.

## Try it in Chrome

1. Disable any earlier blurrr demos. Download and extract **blurrr-chrome-0.1.0-alpha.zip** for all models, or **blurrr-chrome-lite-0.1.0-alpha.zip** for Small and Medium. Install just one. From a source checkout, run `npm run build` and use `dist/chrome` or `dist/chrome-lite`.
2. In Google Chrome 116 or later, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select the extracted directory containing manifest.json. Pin the green blurrr icon from the Extensions menu.
3. For a local practice page, run `python3 scripts/rehearsal.py` from the source directory with Python 3.9+. On macOS, double-click **Try blurrr.command** to start it and open Chrome. The server listens only on 127.0.0.1. Stop it with Control-C. The separate playground ZIP also includes a rehearsal page and START.txt.
4. Open [the fictional inbox](http://127.0.0.1:8791/) in Chrome. Click blurrr **on the source page**, choose Medium, and click **Activate on this tab**. Wait for the scan. Verify the password, email and input are covered. Click **Rotate credential** and scroll down to try a changing page.
5. For a rehearsal in a call, share **only the already checked source tab**, keeping the meeting in another tab. Ask a friend to verify the fictional content. Pages and tabs require their own activation. Always check after a reload. Browser UI, notifications and other apps remain outside coverage.

Right-click a selection or element for manual hiding, a temporary reveal or automatic masking. A reveal is visible to viewers. Use **Emergency cover** or **Alt/Option + Shift + B** on an accessible page to toggle a page-wide cover. Check shortcut assignments in chrome://extensions/shortcuts. Deactivate only after ending the presentation.

![Chrome source tab with the fictional email and password covered](tests/evidence/full/02-medium.png)

## Chrome validation

Full passed 14/14 and Lite 13/13 checks on Chrome 159 in isolated profiles. Both builds also passed eight additional Medium layout checks. [Full results](tests/evidence/full/report.json) · [Lite results](tests/evidence/lite/report.json) · [Method](tests/README.md)

The extension uses field metadata and extra contact patterns alongside the selected model. A standalone international phone number missed by Medium in the SDK triggered the browser fallback. Category counts are informational. The extension covers embedded frames as a precaution. No OCR is performed. The browser probes sampled three and five frames after a credential change, with the first observations around 23 and 27 ms. Earlier frames and real calls remain unverified.

## Compare models

| Model | Weight size | Complete credentials | Clean texts flagged | Public characters covered |
|---|---:|---:|---:|---:|
| Small · Round 8 Fixed | 300 KB | 589/1,000 | 86/1,000 | 8.21% |
| Medium · Adaptive Language | 1.11 MB | 782/1,000 | 99/1,000 | 9.40% |
| Large · Vinayak v3 | 23.19 MB | 781/1,000 | 53/1,000 | 0.95% |

Medium is the fast default. Large preserved more surrounding text on the synthetic regression set. The one-credential difference does not establish a winner. Weight counts exclude runtime code and tokenizer assets. [Architecture and provenance](models/README.md) · [Benchmark methods](benchmarks/README.md) · [31 configurations](benchmarks/comparison.csv).

[Compare examples locally](http://127.0.0.1:8791/playground/) while the rehearsal server is running. Keep the extension off on the playground to see unmodified SDK predictions.

![Playground showing three local previews of a fictional sign-in](docs/playground.png)

## Developer quick start

Install the local archive with `npm install ./blurrr-core-0.1.0-alpha.tgz` in a Node 20+ project, then use an ES module.

```js
import { createDetector } from '@blurrr/core';
const detector = await createDetector({ model: 'medium' });
console.log(detector.redact('Password: Tulip-A7!'));
```

[SDK documentation](core/README.md) · [Model cards](core/MODEL-CARDS.md) · [Attribution](core/NOTICE.md)

## Rebuild and verify

Use Node 20+, npm, zip, unzip, tar and Chrome on macOS. Run from this directory.

```sh
npm ci
npm test
npm run benchmark
npm run lab
npm run build
node scripts/verify-packages.mjs
node tests/sites.mjs
node tests/sites.mjs --lite
BLURRR_EXTENSION_DIR=dist/chrome node tests/chrome.mjs
```

The Chrome tests use disposable profiles and fictional inputs. The build writes archives and SHA-256 checksums under dist. No publishing is performed.

[Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Apache 2.0](LICENSE)
