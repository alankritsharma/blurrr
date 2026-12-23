# Pre-training detector pilot

The pilot compared five regular expressions, Newmean Nano Q4 and the union of their masks on 36 hand-written English and German snippets. It ran on an Apple M2 with Node.js 23.11.0, Newmean SDK 1.7.3, weights v1.1.0, the built-in WebAssembly engine, default sensitivity and the SDK regex option off.

| Detector | Secrets fully covered | Contact values fully covered | Clean rows wrongly masked | Warm p50 / p95 per snippet |
|---|---:|---:|---:|---:|
| Five rules | 11/12 | 4/12 | 3/12 | 0.0018 / 0.0045 ms |
| Newmean Nano Q4 | 10/12 | 12/12 | 7/12 | 5.30 / 9.38 ms |
| Union | 12/12 | 12/12 | 8/12 | 5.23 / 8.92 ms |

Full coverage requires marking every UTF-16 position in the annotated value. Any output interval on a clean row counts as a false alarm. Over-masking in positive rows is unpenalized here. Each detector ran one warm-up pass followed by 20 timed passes, for 720 calls over 36 unique cases. Timing includes text detection. The examples and rules were designed together.

Nano left parts of a session cookie and a JSON client secret exposed. The rules missed a password in prose and the eight contact values other than email addresses. The union covered all labeled values while flagging eight of twelve clean cases, including a project name, build number, commit and disabled credential field.

After setting up the benchmark dependencies and cached Newmean files from the [repository instructions](../README.md), run the [pilot script](benchmarks/pilot.mjs) from the root with `node v1/benchmarks/pilot.mjs .cache/nano`.
