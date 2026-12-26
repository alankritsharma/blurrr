import json,sys,numpy as np
from pathlib import Path
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0,'../../../training')
from export import export_tree
m=np.fromfile('.cache/train.bin',dtype='<f4').reshape(-1,49)
clf=HistGradientBoostingClassifier(max_iter=80,max_leaf_nodes=12,learning_rate=.13,early_stopping=False,random_state=901,l2_regularization=.6)
clf.fit(m[:,1:],m[:,0])
net=dict(bias=clf._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in clf._predictors])
p=Path('boundary.json')
p.write_text(json.dumps(net,separators=(',',':'),allow_nan=False))
Path('sizes.json').write_text(json.dumps(dict(boundary=p.stat().st_size)))
print(p.stat().st_size)
