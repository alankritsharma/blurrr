from pathlib import Path
import numpy as np,sys,json
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
sys.path.insert(0,'../../../training')
from export import export_tree
def load(s):
 x=np.asarray(json.loads(Path('.cache/'+s+'-matrix.json').read_text()),dtype=np.float64)
 return x[:,2:],x[:,0],x[:,1]
x,y,_=load('train')
a,b,locked=load('dev')
scaler=StandardScaler().fit(x)
sizes={}
for k,m in [('tree',HistGradientBoostingClassifier(max_iter=76,max_leaf_nodes=12,learning_rate=.09,l2_regularization=2,random_state=901,early_stopping=False)),('lr',LogisticRegression(max_iter=300,random_state=901)),('nn',MLPClassifier(hidden_layer_sizes=(16,),random_state=901,early_stopping=True,max_iter=45))]:
 pre=lambda x:x if k=='tree' else scaler.transform(x)
 m.fit(pre(x),y)
 p=m.predict_proba(pre(a))[:,1]
 p.astype('<f8').tofile('.cache/'+k+'-ref.bin')
 # Maximum score removed is strictly below one quarter of lowest unlocked positive.
 cut=min(.05,float(p[(b==1)&(locked==0)].min())*.25)
 if k=='tree': o=dict(bias=m._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in m._predictors])
 else:
  coefs=[m.coef_.T] if k=='lr' else m.coefs_
  bs=[m.intercept_] if k=='lr' else m.intercepts_
  o=dict(mean=scaler.mean_.tolist(),scale=scaler.scale_.tolist(),layers=[dict(w=w.T.tolist(),b=bias.tolist()) for w,bias in zip(coefs,bs)])
 o['cut']=cut
 path=Path(k+'.json')
 path.write_text(json.dumps(o,separators=(',',':'),allow_nan=False))
 sizes[k]=path.stat().st_size
 print(k,cut,sizes[k],sum((p<cut)&(locked==0)),flush=True)
Path('sizes.json').write_text(json.dumps(sizes,indent=2))
