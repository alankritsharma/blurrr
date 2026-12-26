"""Train two independent field classifiers using synthetic Chrome snapshots."""
from pathlib import Path
import json,sys
import numpy as np
x=np.array(json.loads(Path('.cache/train.json').read_text()),np.float32)
assert x.shape==(16000,32)
if sys.argv[1]=='tree':
 sys.path.insert(0,'../../../training')
 from export import export_tree
 from sklearn.ensemble import HistGradientBoostingClassifier
 net=HistGradientBoostingClassifier(max_iter=50,max_leaf_nodes=8,l2_regularization=1,learning_rate=.13,early_stopping=False,random_state=1005)
 net.fit(x[:,1:],x[:,0])
 out=dict(bias=net._baseline_prediction.item(),trees=[export_tree(stage[0]) for stage in net._predictors])
else:
 import torch
 from torch import nn
 torch.manual_seed(1005);torch.set_num_threads(2)
 class Graph(nn.Module):
  def __init__(self):
   super().__init__()
   self.message=nn.Linear(13,16)
   self.mix=nn.Linear(21,8)
   self.out=nn.Linear(8,1)
  def forward(self,x):
   fields=x[:,:5]
   m=self.message(x[:,5:].reshape(-1,2,13)).relu().sum(1)
   return self.out(self.mix(torch.cat([fields,m],1)).relu()).squeeze(-1)
 net=Graph()
 d=torch.from_numpy(x)
 opt=torch.optim.AdamW(net.parameters(),lr=.012)
 for ep in range(25):
  for b in torch.randperm(len(d)).split(256):
   loss=nn.functional.binary_cross_entropy_with_logits(net(d[b,1:]),d[b,0])
   opt.zero_grad();loss.backward();opt.step()
  if ep%5==4:print(ep,float(loss.detach()))
 out={k:dict(w=l.weight.detach().tolist(),b=l.bias.detach().tolist()) for k,l in net.named_children()}
Path(sys.argv[1]+'.json').write_text(json.dumps(out,separators=(',',':'),allow_nan=False))
