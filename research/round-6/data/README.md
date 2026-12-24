# Round 6 independent replication

This synthetic screen set uses new display templates and app IDs. It follows the contributed UI privacy policy. All private values are inserted into annotated slots. PINs count as OTPs. Cookie payloads include attributes. Connection and share URLs require only the private component. Internal spaces, punctuation and displayed truncations are part of the target.

There are 2,080 screens in 1,040 pairs balanced across English and German. The private rows carry 400 passwords, 400 OTPs, 240 other primary values and 100 secondary email addresses. Six other credential labels each contribute 20 spans. The remaining primary values are contacts, usernames, addresses and account numbers. Controls include the same private-looking value in a public role, an ordinary public alternative, masked placeholders and disabled settings. All strings are fictional, with reserved example domains, fictional phone ranges, invalid bank country prefixes and random base64 shapes.

Each JSONL object has an ID, pair, language, app, screen group, original text and gold spans. Offsets are half-open UTF-16 indices. A complete mask hides every position of the original labeled interval. Both pair members share an app and group. The replay array indexes the test rows from zero. Each target and flash length of 1, 2, 3, 6 or 30 frames uses one English pair and one German pair. The 20 episodes reuse static rows.

To regenerate and verify from the project root, run

```sh
node research/round-6/data/generate.mjs
node research/round-6/data/validate.mjs
(cd research/round-6/data && shasum -a 256 -c SHA256SUMS)
```

The seeded generator refuses to replace an existing file with different bytes. The validator reads the older v1, v2, paired, contributed, round 3, round 4, round 5 and new PR data including all three contributed round-three splits. It rejects reused app IDs, normalized duplicate screens and repeated annotated values, including grouped numeric codes compared by digits. It checks hashes, replay membership, class counts, UTF-16 offsets and grapheme boundaries. All rows fit four lines, 80 graphemes per line and fewer than 512 UTF-8 bytes.

No detector feedback was used. This targeted synthetic replication has a small number of repeated templates, artificial public lookalikes and no independent human labeling. The sample does not estimate natural prevalence or real application safety. Keep the fixtures sealed until candidate selection is fixed.
