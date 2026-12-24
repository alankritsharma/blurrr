# Final paired replication

These 2,640 synthetic screens contain 1,320 matched private and public pairs over 30 screen groups. Both English and German contribute 300 passwords and 300 OTPs each. The 120 remaining pairs cover API keys, cookies, bearer tokens, connection passwords, private keys, link tokens, names, email, phone and finance. An additional 140 email addresses occur on screens with a primary label.

A separate generator created these layouts before the final model freeze. The validator checks against previous project texts and values, including both earlier rounds and Vinayak’s contribution. It checks normalized strings, numeric codes, interval boundaries, language counts and pairing. A public control can share a value with its private twin. The fixtures have deterministic synthetic labels without human adjudication. Templates share vocabulary, limiting the independence of examples. Overlap with third-party training is unknown.

The replay covers 20 distinct target layouts with one English and one German pair per target category at each of 1, 2, 3, 6 and 30 frames. Its indices refer to the JSONL line order starting at zero. These cases are a subset of the text benchmark.

From the research/round-5 folder with Node 23, verify the existing files using the following commands. The generator is included to reproduce the fixtures in a separate workspace copy.

```sh
node data/validate.mjs
(cd data && shasum -a 256 -c SHA256SUMS)
```
