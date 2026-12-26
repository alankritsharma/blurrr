import numpy as np,json,sys
from pathlib import Path
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0,'training')
from export import export_tree
out=Path('next/round9')
cache=Path('next/round7/fits/.cache')
for kind,rounds,leaves in [('gate',225,15),('tree',360,31),('large',690,31)]:
 t=kind!='gate'
 meta=json.loads((cache/('features.json' if t else 'refit/train.json')).read_text())
 width=(meta['train'] if t else meta)['width']
 x=np.fromfile(cache/('train.bin' if t else 'refit/train.bin'),dtype='<u2' if t else '<f4').reshape(-1,width)
 clf=HistGradientBoostingClassifier(max_iter=rounds,max_leaf_nodes=leaves,learning_rate=.1 if t else .075,l2_regularization=1 if t else 2,random_state=1703 if t else 337,early_stopping=False)
 clf.fit(x[:,2:],x[:,0],sample_weight=x[:,1])
 model=dict(version=3,threshold=.55,bias=clf._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in clf._predictors])
 p=out/(kind+'.json')
 p.write_text(json.dumps(model,separators=(',',':'),allow_nan=False))
 print(kind,p.stat().st_size,flush=True)
