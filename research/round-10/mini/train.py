"""Run from next/round7. Four compact student arms with a common initializer."""
import json,sys,time,copy,random
import torch,numpy as np
from torch import nn
from torch.nn import functional as F
from pathlib import Path
torch.set_num_threads(3)
dev='mps' if torch.backends.mps.is_available() else 'cpu'
W=int(sys.argv[1])
class Mini(nn.Module):
 def __init__(self):
  super().__init__()
  self.emb=nn.Embedding(9473,W,padding_idx=0)
  self.local=nn.ModuleList(nn.Conv1d(W,W,3,padding=d,dilation=d) for d in [1,2,4,8,1])
  self.qkv=nn.Linear(W,3*W)
  self.mix=nn.Linear(W,W)
  self.head=nn.Linear(W,4)
 def forward(self,ids):
  mask=(ids[:,:,0]>0).unsqueeze(-1)
  x=self.emb(ids).sum(2)*.5
  def norm(z):return z*torch.rsqrt((z*z).mean(-1,True)+1e-5)*mask
  for i,layer in enumerate(self.local):
   x=norm(x+F.relu(layer(x.transpose(1,2)).transpose(1,2)))
   if i in (1,3):
    q,k,v=self.qkv(x).chunk(3,-1)
    att=(q@k.transpose(1,2)/W**.5).masked_fill(~mask.transpose(1,2),-1e4)
    x=norm(x+self.mix(att.softmax(-1)@v))
  return self.head(x)
def load(split):
 a=json.loads(Path(('.cache/' if split=='train' else '../round7/.cache/')+split+'.json').read_text())
 x=np.zeros((len(a),128,9),np.int32)
 pairs={}; extra=[]
 for i,(src,pair,t) in enumerate(a):
  if not t:continue
  x[i,:len(t)]=t
  if pair and src=='train-round4':pairs.setdefault(pair,[]).append(i)
  if src=='train-round4':extra.append(i)
 return torch.from_numpy(x),[p for p in pairs.values() if len(p)==2],extra
def export(m,name):
 arrays=[m.emb.weight.detach().numpy()]
 for layer in [*m.local,m.qkv,m.mix,m.head]:
  a=layer.weight.detach().numpy()
  arrays.extend([a.transpose(2,1,0) if a.ndim==3 else a.T,layer.bias.detach().numpy()])
 with open('mini/'+name+'.bin','wb') as f:
  for a in arrays:
   scale=np.maximum(abs(a).max(axis=-1,keepdims=True),1e-7)/127
   scale.astype('<f4').tofile(f);np.rint(a/scale).astype('i1').tofile(f)
train,pairs,extra=load('train')
val=load('dev')[0]
print(dev,train.shape,len(pairs),len(extra),flush=True)
def fit(name):
 torch.manual_seed(int(sys.argv[2]));rng=random.Random(int(sys.argv[2]));m=Mini().to(dev)
 opt=torch.optim.AdamW(m.parameters(),lr=.001)
 best=-10;log=[];t0=time.time()
 def step(batch,update=True,paired=False):
  size=min(128,((int((batch[:,:,0]!=0).sum(1).max())+31)//32)*32)
  b=batch[:,:size].to(dev)
  out=m(b[:,:,:4]);z=out[:,:,0];mask=(b[:,:,0]!=0)
  y=b[:,:,4].float();crit=(b[:,:,7]>0)
  if not update:
   pred=(z>0)&mask
   return torch.stack([(~((~pred)&crit).any(1)&crit.any(1)).sum(),crit.any(1).sum(),((y.sum(1)==0)&pred.any(1)).sum(),(y.sum(1)==0).sum(),(pred&(y==0)).sum(),(mask&(y==0)).sum()]).cpu().numpy()
  ce=F.binary_cross_entropy_with_logits(z,y,reduction='none')
  loss=(ce*mask*(1+crit*3+y)).sum()/mask.sum()
  if name!='plain':
   boundary=F.binary_cross_entropy_with_logits(out[:,:,1:3],b[:,:,5:7].float(),reduction='none')
   loss=loss+.35*(boundary*mask[:,:,None]*(1+5*b[:,:,5:7])).sum()/mask.sum()
   # Worst annotated credential position per training window.
   worst=(ce*crit).amax(1)
   loss=loss+.25*worst.mean()
   loss+=.4*(ce*mask*(1-y)).sum()/mask.sum()
   role=crit.any(1).float()[:,None].expand_as(z)
   loss+=.12*(F.binary_cross_entropy_with_logits(out[:,:,3],role,reduction='none')*mask).sum()/mask.sum()
   if paired:
    confidence=z.masked_fill(~mask,-1e4).amax(1)
    sign=(y.sum(1)>0).float()*2-1
    loss=loss+.1*F.relu(3-(confidence[::2]-confidence[1::2])*sign[::2]).mean()
   if name=='distill':
    teacher=b[:,:,8];valid=(teacher>=0)&mask
    # Match the teacher's hard labels lightly, never replacing reviewed labels.
    kd=F.binary_cross_entropy_with_logits(z,teacher.clamp(min=0).float(),reduction='none')
    loss=loss+.12*(kd*valid).sum()/valid.sum().clamp(min=1)
  opt.zero_grad();loss.backward();nn.utils.clip_grad_norm_(m.parameters(),2);opt.step()
 for epoch in range(7):
  if epoch==1:opt.param_groups[0]['lr']=.002
  if epoch>=4:opt.param_groups[0]['lr']=.0006
  ids=list(range(len(train)))+extra;rng.shuffle(ids)
  batches=[(ids[j:j+128],False) for j in range(0,len(ids),128)]
  pp=pairs.copy();rng.shuffle(pp)
  batches.extend(([i for p in pp[j:j+64] for i in p],True) for j in range(0,len(pp),64))
  rng.shuffle(batches)
  m.train()
  for ii,p in batches:step(train[ii],paired=p)
  m.eval()
  with torch.no_grad():
   s=np.array([step(v,False) for v in val.split(128)]).sum(0)
   utility=s[0]/s[1]-.3*s[2]/s[3]-1.5*s[4]/s[5]
  print(name,epoch,s,round(utility,4),round(time.time()-t0,1),flush=True)
  log.append([epoch,s.tolist(),utility])
  if utility>best:
   best=utility;chosen=epoch;candidate=copy.deepcopy(m).cpu()
  if epoch-chosen>=2 and epoch>=3:break
 export(candidate,name)
 torch.save(candidate.state_dict(),'.cache/'+name+'.pt')
 sample=val[:12,:,:4];Path('.cache/'+name+'-ref.json').write_text(json.dumps([sample.tolist(),candidate(sample).detach().tolist()]))
 Path('mini/'+name+'.json').write_text(json.dumps(dict(device=dev,chosen=chosen,epochs=log,parameters=sum(p.numel() for p in m.parameters()))))
if __name__=='__main__':
 fit('w'+str(W)+'-'+sys.argv[2])
