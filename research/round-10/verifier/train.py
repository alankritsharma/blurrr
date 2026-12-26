import sys,json,numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier as H
sys.path.insert(0,'../../training')
from export import export_tree
m=np.array(json.load(open('.cache/verifier.json')))
fold,y,locked,base=m[:,:4].T
x=m[:,4:];t=fold>=0
def fit(a,mask,n):
 return H(max_iter=n,max_leaf_nodes=15,l2_regularization=2,random_state=102,early_stopping=False).fit(a[mask],y[mask])
def save(model,name):
 json.dump(dict(bias=model._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in model._predictors]),open('verifier/'+name+'.json','w'),separators=(',',':'))
oof=np.zeros(len(y))
for i in range(5):
 hold=fold==i;d=fit(x,t&~hold,50);oof[hold]=d.predict_proba(x[hold])[:,1]
d=fit(x,t,50);save(d,'detector');oof[~t]=d.predict_proba(x[~t])[:,1]
z=np.column_stack([x,oof])
v=fit(z,t&((oof>.12)|(base==1)),90);save(v,'review')
dev=(~t)&(base==1)&(locked==0)
pr=v.predict_proba(z[dev])[:,1];labels=y[dev]
cut=min(.03,float(pr[labels==1].min())*.25)
stats=dict(cut=cut,rows=len(x),devPublic=int(sum(labels==0)),devSensitive=int(sum(labels==1)),suggestions=int(sum(pr<cut)),unsafe=int(sum((pr<cut)&(labels==1))))
print(stats);json.dump(stats,open('verifier/calibration.json','w'))
