"""Fit each v2 variant once. Selection and JS parity use the development partitions."""
from pathlib import Path
import json
import sys
import time

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "shared" / "training"))
from export import export_tree

cache = Path(".cache")
meta = json.loads((cache / "v2-features.json").read_text())


def matrix(key):
    shape = meta[key]
    return np.memmap(cache / (key + ".bin"), mode="r", dtype=np.uint16,
                     shape=(shape["total"], shape["width"]))


train = matrix("train")
docs = matrix("documents-train")
dev = np.concatenate([matrix("dev"), matrix("documents-dev")])
configs = [("subset", 10000, 150, 31), ("compact", 50000, 80, 15),
           ("standard", 50000, 150, 31), ("large", 50000, 220, 47)]
runs = {}
for name, examples, rounds, leaves in configs:
    count = meta["train"]["subset"] if examples == 10000 else len(train)
    rows = np.concatenate([train[:count], docs])
    clf = HistGradientBoostingClassifier(max_iter=rounds, max_leaf_nodes=leaves,
                                         learning_rate=0.08, l2_regularization=1,
                                         early_stopping=False, random_state=17)
    start = time.perf_counter()
    clf.fit(rows[:, 2:], rows[:, 0], sample_weight=rows[:, 1])
    elapsed = time.perf_counter() - start
    probabilities = clf.predict_proba(dev[:, 2:])[:, 1]
    probabilities.astype("<f8").tofile(cache / (name + ".scores"))
    model = dict(version=2, bias=clf._baseline_prediction.item(),
                 trees=[export_tree(stage[0]) for stage in clf._predictors])
    path = cache / (name + ".json")
    path.write_text(json.dumps(model, separators=(",", ":"), allow_nan=False))
    runs[name] = dict(examples=examples, rounds=rounds, leaves=leaves, candidates=len(rows),
                      seconds=elapsed, bytes=path.stat().st_size)
    print(name, runs[name], flush=True)
(cache / "v2-fits.json").write_text(json.dumps(runs))
