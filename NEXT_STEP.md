# Next step: try a teacher model

We want a small model that learns from a bigger one. The bigger model is the teacher. Nothing here has been run yet.

**Teacher:** [Gemma 4 31B](https://huggingface.co/google/gemma-4-31B-it) (Apache 2.0)

**Where:** Alankrit's computer. A 4-bit copy should need about 20 GB of free memory, so check that first.

## Steps

1. **Test the teacher.** Give Gemma our [labelling rules](v3/HOW_DATA_IS_CREATED.md#screen-format) and the text of each row in the [v3 development files](v3/data/README.md). Ask it to list the private values exactly as written, and let code find their positions.
2. **Compare it with v2.** On the round three development file, v2 fully hid 348 of 411 private values and flagged 139 of 197 clean texts. Gemma should clearly beat both numbers.
3. **Label new text.** If it does, use Gemma to label text that has no labels yet. Check about 100 rows by hand.
4. **Train the small model.** Use the exact v3 labels first and Gemma's labels as extra.
5. **Check the result.** Run the [outside benchmarks](shared/benchmarks/OUTSIDE.md) once at the end.

## Rules

- Keep the exact v3 labels when Gemma disagrees with them.
- Never send text captured from real screens to a hosted model.
- Never train on the outside benchmarks.
