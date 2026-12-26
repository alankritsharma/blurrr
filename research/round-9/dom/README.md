# Round 9 DOM context lab

From the workspace root with desktop Chrome available and model configuration frozen, run the following command after training finishes.

```sh
node next/round9/dom/run.mjs fixed hybrid1m
```

The runner writes one compressed raw JSON file and a summary per detector. It uses the local Playwright host with intercepted requests. No external pages or real secrets participate.

## Protocol

Ten application themes (login, developer, cloud, email, authentication, vault, banking, documentation, order and terminal) share a two-column DOM fixture. The browser mounts two visible synthetic values with either the left, right or neither value private. The gold ranges are independent of detector code. English and German roles cross four conditions. In each condition there are 40 private and 20 public screens.

- **Metadata** supplies the role through autocomplete or an accessible label only.
- **Geometry** places labels in visual column order using CSS grid while preserving the original text order. The private value can change columns with no change in flattened text.
- **Visible** places labels in the same order as the fields. Correct mapping still requires assigning labels to their corresponding column.
- **Missing** intentionally omits the role. The same visible text can have conflicting annotations. This is a negative control for what cannot be inferred. Its data is synthetic and designed for diagnosis, not a population accuracy estimate.

Each detector sees the same flattened field values, labels and heading in each of three modes. Text mode uses existing detector spans alone. Metadata mode unions those spans with high-confidence HTML field cues. Layout mode additionally joins sensitive labels to fields immediately below them using rendered bounding boxes. Neither context mode can remove any existing text mask. The layout heuristic is specific to vertical label placement and does not resolve arbitrary websites.

## Receiver tests

For each mode the previous VP8 receiver checks 240 static cases, then 60 transitions (40 sensitive) unpaced, then the same transitions paced at 30 fps on a 1080p output. Each application reuses its inputs, changes accessible roles, rotates values, swaps label positions and returns to a public state via refresh button clicks. The transition sequence omits the missing-cue condition. Synchronous snapshots must be fresh after each change. The paced replay includes mutation and detection in the release path.

A leak is any decoded bright stroke on a reference credential. Clean alarms count any mask on public-only cases. Public ink loss is across the complete rendered sample. Missing includes black frames and invalid synchronization stamps. A paced run with any unavailable frames cannot demonstrate zero leakage across all transitions. Use unpaced results to separate detection from scheduling. The receiver renders flattened text with the historical paint routine. It evaluates span protection after layout-based inference, not tab capture, pixel alignment, asynchronous observer races, or an external conferencing client. The DOM adapter is experimental and lives in this lab only.
