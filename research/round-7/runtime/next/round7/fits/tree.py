"""Fit only the pre-specified residual classifier. Run at workspace root."""
from pathlib import Path
import json
import sys
import time

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier

sys.path.insert(0, "training")
from export import export_tree

cache = Path("next/round7/fits/.cache")
meta = json.loads((cache / "features.json").read_text())


def matrix(key):
    return np.fromfile(cache / (key + ".bin"), dtype="<u2").reshape(-1, meta[key]["width"])


train, dev = matrix("train"), matrix("dev")
params = dict(max_iter=180, max_leaf_nodes=31, learning_rate=0.1, l2_regularization=1,
              random_state=1703, early_stopping=False)
classifier = HistGradientBoostingClassifier(**params)
start = time.perf_counter()
classifier.fit(train[:, 2:], train[:, 0], sample_weight=train[:, 1])
seconds = time.perf_counter() - start
classifier.predict_proba(dev[:, 2:])[:, 1].astype("<f8").tofile(cache / "dev.scores")
model = dict(version=3, threshold=.55, bias=classifier._baseline_prediction.item(),
             trees=[export_tree(stage[0]) for stage in classifier._predictors])
(cache.parent / "tree.json").write_text(json.dumps(model, separators=(",", ":"), allow_nan=False))
(cache / "train.json").write_text(json.dumps(dict(seconds=seconds, params=params)))
print("v3 fit", seconds, "s", len(train), "candidates", flush=True)
