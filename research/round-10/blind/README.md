# Round 10 synthetic holdout

Use after candidate and threshold freeze. The evaluation author accessed only the renderer for compatibility, with no inspection of detector implementations, training files or historical example files. Previous conversation context included examples and aggregate errors, so semantic overlap with earlier research is possible. Future tuning on these fixtures converts them into regression data.

There are 5,000 matched pairs across 50 authored application families. Each has 50 English and 50 German pairs. Every pair contains a distinct generated value that is private in one context and explicitly public in the other. The full strings are unique, but substitutions in a shared template are highly correlated. Report errors per family, language and credential type. No statistical independence of individual screens should be assumed.

The annotation policy covers one complete credential per private row. It includes all phrase words and intervening line breaks, complete cookie assignments, and internal separators in grouped codes. Bearer labels, enclosing quotes, URL prefixes, unrelated numbers and surrounding UI labels are public. Offsets are half-open UTF-16 code unit indices. Clean screens may show documentation examples, public names or identifiers. All data is fictional. Strings in different contexts are roles in synthetic scenarios, not reusable real credentials.

The 200 replay episodes reference zero-based indices in test.jsonl, four pairs per family. With two clean frames, a private segment, then a final clean frame, there are 2,280 total frames and 1,680 private frames. Episodes reuse static cases. Results measure the synthetic renderer and do not establish protection on arbitrary websites.

Run `node validate.mjs` to check the SHA-256 manifest, uniqueness, pairs, reference offsets, boundaries, renderer bounds and replay links. Run `node generate.mjs` to regenerate both files and SHA256SUMS deterministically. Keep the externally recorded digest to detect fixture drift.
