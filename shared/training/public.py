"""Build a reproducible external test slice. No public rows go into fitting."""
import ast
import hashlib
import json
import random
import sys
from pathlib import Path

import pyarrow.parquet as pq

source = Path(sys.argv[1])
with source.open("rb") as stream:
    checksum = hashlib.file_digest(stream, "sha256").hexdigest()
if checksum != "1a4b0512ecb5370f0992d29d0f9c07351e6de13f0d7ea33bb18cecb984780247":
    raise ValueError("Unexpected Nemotron test artifact")

file = pq.ParquetFile(source)
ids = file.read(columns=["uid"])["uid"].to_pylist()
assert ids[:50000] == ids[50000:] and len(set(ids)) == 50000
indices = set(random.Random(1942).sample(range(50000), 500))
destination = Path("shared/data/nemotron.jsonl")
if "--fresh" in sys.argv[2:]:
    unseen = sorted(set(range(50000)) - indices)
    indices = set(random.Random(2903).sample(unseen, 500))
    destination = Path("v2/data/nemotron-fresh.jsonl")
    destination.parent.mkdir(exist_ok=True)
rows = []
offset = 0
for batch in file.iter_batches(batch_size=2048, columns=["uid", "text", "spans"]):
    for index in sorted(indices.intersection(range(offset, offset + len(batch)))):
        row = batch.slice(index - offset, 1).to_pylist()[0]
        text = row["text"]
        spans = []
        for mark in ast.literal_eval(row["spans"]):
            start, end = mark["start"], mark["end"]
            if text[start:end].casefold() != str(mark["text"]).casefold() or end <= start:
                raise ValueError((index, start, end))
            # The JS scorer and DOM use UTF-16 indices.
            spans.append(dict(start=len(text[:start].encode("utf-16-le")) // 2,
                              end=len(text[:end].encode("utf-16-le")) // 2,
                              label=mark["label"]))
        rows.append(dict(id=row["uid"], index=index, text=text, spans=spans))
    offset += len(batch)

assert len({r["text"] for r in rows}) == 500
destination.write_text("".join(json.dumps(r) + "\n" for r in rows))
print(len(rows), "documents,", sum(len(r["spans"]) for r in rows), "spans")
