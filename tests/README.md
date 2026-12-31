# Chrome release QA

Install the release workspace dependencies and run the test from `release-alpha` with Google Chrome installed.

```sh
npm ci
npm run build
BLURRR_EXTENSION_DIR=dist/chrome BLURRR_QA_OUTPUT=tests/evidence/full node tests/chrome.mjs
BLURRR_EXTENSION_DIR=dist/chrome-lite BLURRR_QA_OUTPUT=tests/evidence/lite node tests/chrome.mjs
```

Omit `BLURRR_EXTENSION_DIR` to test a disposable copy of the source extension and local SDK. `BLURRR_CHROME` can point at a particular Chrome binary.

The harness loads the unpacked extension in a fresh headless Chrome profile. The two fictional sites are served by Playwright routes. It opens the actual Chrome action popup. For manual controls, it sends a real right-click to the source tab and invokes the registered production menu handler through DevTools. Chrome’s native context-menu item selection remains a manual check.

The harness samples the source tab’s compositor output as PNG, then encodes and decodes each sample with Chrome WebCodecs VP8. Each expected cover is checked for any pixels above a brightness threshold inside its marked text or input region. Public text regions must retain both bright background and dark foreground pixels. The emergency check includes the full viewport.

The mutation check records the Chrome screencast frames it receives, their offsets from the mutation, and the pixel counts before and after the VP8 round trip. The screencast can skip frames. The test scope covers Chrome tab compositing and sampled VP8 decoding. Real conferencing apps, operating-system screen capture, and other website layouts need separate verification.

## Packaged results

Both packages passed on Chrome 159.0.8154.113. The two fictional fixture URLs were the only HTTP(S) requests recorded by the harness. Medium covered the directory’s explicitly formatted international telephone number in both final packages after the first candidate left it visible and the extension added a fallback for that format.

| Package | Checks passed | Post-mutation frames | First sample after mutation | Frames with bright pixels in either sensitive region | Reveal expiry observed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full | 14/14 | 3 | 22.6 ms | 0 | 5.03 s |
| Lite | 13/13 | 5 | 27.2 ms | 0 | 5.02 s |

Lite omits the Large tier. The decoded mutation sample shows that an email cover can extend into the trailing text of its preceding label.

- Full package [pixel report](evidence/full/report.json) and [decoded mutation frame](evidence/full/transition-last-decoded.png).
- Lite package [pixel report](evidence/lite/report.json) and [decoded mutation frame](evidence/lite/transition-last-decoded.png).

## Supplemental geometry checks
Run `node tests/sites.mjs` and `node tests/sites.mjs --lite` after building. These use the action grant and directly activate the Medium content controller on eight fictional layouts. They check horizontal mask coverage at the target's vertical midpoint for a developer key, console password, payment field, chat code, documentation email, login input, open shadow root and embedded frame. These are geometry checks, separate from the pixel tests above.

[Full geometry](full-sites.json) · [Lite geometry](lite-sites.json) · [Full pixel results](evidence/full/report.json) · [Lite pixel results](evidence/lite/report.json)
