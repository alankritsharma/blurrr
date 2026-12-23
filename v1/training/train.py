"""Fit from scratch on synthetic rows, tune on dev, export portable trees."""
import json
import sys
from pathlib import Path
import subprocess
import time

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "shared" / "training"))
from export import export_tree


def extract(split, *args):
    output = subprocess.check_output(["node", "v1/training/features.mjs", split, *args])
    return np.array([item for line in output.splitlines() for item in json.loads(line)])


train = extract("train")
dev = extract("dev")
clf = HistGradientBoostingClassifier(max_iter=150, max_leaf_nodes=31, learning_rate=0.05,
                                     l2_regularization=1.0, early_stopping=False, random_state=17)
start = time.perf_counter()
clf.fit(train[:, 1:], train[:, 0])
elapsed = time.perf_counter() - start
prob = clf.predict_proba(dev[:, 1:])[:, 1]
gold = dev[:, 0].astype(bool)
# F2 weights recall more heavily than precision. Threshold search sees dev only.
scores = []
for t in np.arange(1, 100) / 100:
    pred = prob >= t
    tp = np.count_nonzero(pred & gold)
    f2 = 5 * tp / (4 * gold.sum() + pred.sum())
    scores.append((float(f2), float(t)))
best, threshold = max(scores)
model = dict(version=1, threshold=threshold, bias=clf._baseline_prediction.item(),
             trees=[export_tree(stage[0]) for stage in clf._predictors])
target = Path("v1/models/blurrr-tiny.json")
temp = target.with_suffix(".tmp")
temp.write_text(json.dumps(model, separators=(",", ":"), allow_nan=False))
js = extract("dev", temp)
np.testing.assert_allclose(js, prob, rtol=0, atol=1e-12)
np.testing.assert_array_equal(js >= threshold, prob >= threshold)
temp.replace(target)
summary = dict(train_candidates=len(train), dev_candidates=len(dev), features=train.shape[1] - 1,
               threshold=threshold, dev_candidate_f2=best, fit_seconds=elapsed, bytes=target.stat().st_size,
               max_export_error=float(np.max(np.abs(js - prob))))
Path("v1/results/training.json").write_text(json.dumps(summary, indent=2) + "\n")
print(summary)
