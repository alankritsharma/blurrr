from pathlib import Path
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
import sys, json
sys.path.insert(0, 'training')
from export import export_tree

root=Path('next/round6')
def matrix(name):
    meta=json.loads((root/'.cache'/f'{name}.json').read_text())
    return np.fromfile(root/'.cache'/f'{name}.bin',dtype='<f4').reshape(-1,meta['width'])
train=matrix('train')
dev=matrix('dev')
for name,train in [("control",train),("plus",np.vstack((train,matrix("pr"))))]:
    net=HistGradientBoostingClassifier(max_iter=110,max_leaf_nodes=15,learning_rate=.075,
        l2_regularization=2,random_state=337,early_stopping=False)
    net.fit(train[:,2:],train[:,0],sample_weight=train[:,1])
    net.predict_proba(dev[:,2:])[:,1].astype('<f8').tofile(root/f'.cache/{name}-ref.bin')
    model=dict(bias=net._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in net._predictors])
    (root/f'{name}.json').write_text(json.dumps(model,separators=(',',':'),allow_nan=False))
    
