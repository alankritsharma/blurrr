import json,sys,numpy as np
from pathlib import Path
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0,'../../../training')
from export import export_tree
sizes={'rules':0}
for kind,info in json.loads(Path('.cache/shape.json').read_text()).items():
 m=np.fromfile('.cache/'+kind+'.bin',dtype='<f4').reshape(-1,info['width'])
 clf=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=15,learning_rate=.13,early_stopping=False,random_state=1007,l2_regularization=.7)
 clf.fit(m[:,2:],m[:,0],sample_weight=m[:,1])
 hard=(clf.predict_proba(m[:,2:])[:,1]>.6)&(m[:,0]==0)
 print(kind,'difficult public or partial candidates',hard.sum())
 m[hard,1]*=2
 clf.fit(m[:,2:],m[:,0],sample_weight=m[:,1])
 net=dict(bias=clf._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in clf._predictors])
 p=Path(kind+'.json')
 p.write_text(json.dumps(net,separators=(',',':'),allow_nan=False))
 sizes[kind]=p.stat().st_size
sizes['both']=sum(sizes.values())
Path('sizes.json').write_text(json.dumps(sizes))
print(sizes)
