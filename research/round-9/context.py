import numpy as np,json,sys
from sklearn.ensemble import HistGradientBoostingClassifier
sys.path.insert(0,'training')
from export import export_tree
x=np.array(json.load(open('next/round9/.cache/context.json')))
m=HistGradientBoostingClassifier(max_iter=100,max_leaf_nodes=15,random_state=912,early_stopping=False,l2_regularization=2).fit(x[:,1:],x[:,0])
json.dump(dict(bias=m._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in m._predictors]),open('next/round9/context.json','w'),separators=(',',':'),allow_nan=False)
