"""Token classifier on a pretrained encoder. Case and layout come in as extra features, because the tokenizer drops them."""
import os; os.environ["HF_HUB_OFFLINE"]="1"; os.environ["TOKENIZERS_PARALLELISM"]="true"
import json,random,time,sys,glob,math
import numpy as np,torch
from torch import nn
from data import GROUP,LABELS
HUB=os.path.expanduser("~/.cache/huggingface/hub/")
def snapshot(name): return name if os.path.isdir(name) else glob.glob(HUB+"models--"+name.replace("/","--")+"/snapshots/*/config.json")[0].rsplit("/",1)[0]
# Nemotron labels that our rules leave visible, or that describe a person without identifying them.
NOTOURS={"company_name","date","occupation","country","time","state","city","date_time","county","education_level","employment_status","race_ethnicity","religious_belief","language","gender","age","blood_type","political_view","sexuality","url","coordinate"}
DOC={"first_name":"person","last_name":"person","user_name":"person","email":"contact","phone_number":"contact","fax_number":"contact","street_address":"address","postcode":"address","date_of_birth":"birthdate","pin":"otp","http_cookie":"key"}
def group(label): return GROUP.get(label) or DOC.get(label) or "number"
def features(text,offs):
    out=[]; last=0
    for a,b in offs:
        t,gap=text[a:b],text[last:a]
        if not t: out.append(0); continue
        g=3 if "\n" in gap or (last==0 and a==0) else 2 if ("\t" in gap or len(gap)>1) else 1 if gap else 0
        c=1 if t.isdigit() else 2 if t.islower() else 3 if t.isupper() else 4 if t[:1].isupper() else 5 if any(x.isalpha() for x in t) else 0
        out.append(1+g*6+c); last=b
    return out
def encode(tok,texts,L=256,stride=48):
    """Windows of (row, ids, feats, char offsets). Offsets count Python characters."""
    W=[]
    for k in range(0,len(texts),4096):
        part=texts[k:k+4096]; E=tok(part,add_special_tokens=False,return_offsets_mapping=True,truncation=False,verbose=False)
        for i,(ids,off) in enumerate(zip(E["input_ids"],E["offset_mapping"])):
            f=features(part[i],off); n=L-2; j=0
            while True:
                W.append((k+i,ids[j:j+n],f[j:j+n],off[j:j+n],j)); 
                if j+n>=len(ids): break
                j+=n-stride
    return W
def pychar(text,spans):
    """UTF-16 offsets to Python characters."""
    if text.isascii() or max(map(ord,text),default=0)<0x10000: return [(s["start"],s["end"],s["label"]) for s in spans]
    m={0:0}; u=0
    for i,c in enumerate(text): u+=2 if ord(c)>0xffff else 1; m[u]=i+1
    return [(m[s["start"]],m[s["end"]],s["label"]) for s in spans]
class Net(nn.Module):
    def __init__(s,base,layers=None):
        super().__init__(); from transformers import AutoModel
        s.enc=AutoModel.from_pretrained(snapshot(base),attn_implementation="sdpa",dtype=torch.float32); 
        if layers: s.enc.encoder.layer=s.enc.encoder.layer[:layers]
        s.enc.pooler=None; H=s.enc.config.hidden_size; s.feat=nn.Embedding(25,H); nn.init.zeros_(s.feat.weight); s.drop=nn.Dropout(.1); s.head=nn.Linear(H,len(LABELS))
    def forward(s,ids,feat,mask):
        x=s.enc.get_input_embeddings()(ids)+s.feat(feat); return s.head(s.drop(s.enc(inputs_embeds=x,attention_mask=mask).last_hidden_state))
SIZES=(32,64,96,128,192,256)
def size(n): return next(z for z in SIZES if z>=n)
def batches(W,budget=4096,shuffle=None,most=96):
    order=list(range(len(W)))
    if shuffle: shuffle.shuffle(order); order=[i for k in range(0,len(order),8192) for i in sorted(order[k:k+8192],key=lambda i:len(W[i][1]))]
    else: order.sort(key=lambda i:len(W[i][1]))
    B=[];cur=[];mx=0
    for i in order:
        n=size(len(W[i][1])+2)
        if cur and (n!=mx or mx*(len(cur)+1)>budget or len(cur)>=most): B.append(cur);cur=[];mx=0
        cur.append(i);mx=max(mx,n)
    if cur:B.append(cur)
    if shuffle: shuffle.shuffle(B)
    return B
def tensors(W,b,tok,dev,Y=None,budget=4096,most=96):
    n=size(max(len(W[i][1]) for i in b)+2); real=len(b); b=list(b)+[b[0]]*(min(most,budget//n)-len(b)); ids=np.full((len(b),n),tok.pad_token_id);f=np.zeros((len(b),n),int);m=np.zeros((len(b),n),int);y=np.full((len(b),n),-100)
    for r,i in enumerate(b):
        k=len(W[i][1]); ids[r,0]=tok.cls_token_id; ids[r,1:k+1]=W[i][1]; ids[r,k+1]=tok.sep_token_id; f[r,1:k+1]=W[i][2]; m[r,:k+2]=1
        if Y is not None and r<real:y[r,1:k+1]=Y[i]
    return [torch.from_numpy(a).to(dev) for a in (ids,f,m,y)]
def targets(W,data):
    Y=[]
    S={}
    for w in W:
        i=w[0]
        if i not in S:
            src,r=data[i]; S[i]=[(a,b,-100 if src=="docs" and l in NOTOURS else LABELS.index(group(l))) for a,b,l in pychar(r["text"],r["spans"])]
        y=[0]*len(w[1])
        for a,b,l in S[i]:
            for k,(p,q) in enumerate(w[3]):
                if p<b and q>a: y[k]=l
        Y.append(y)
    return Y
@torch.no_grad()
def predict(net,tok,texts,dev,L=256):
    """Per text: token offsets and probability of being private, plus the best label."""
    net.eval(); W=encode(tok,texts,L); P=[None]*len(W)
    for c,b in enumerate(batches(W)):
        if c%40==0 and dev=="mps": torch.mps.empty_cache()
        ids,f,m,_=tensors(W,b,tok,dev); p=net(ids,f,m).float().softmax(-1).cpu().numpy()
        for r,i in enumerate(b): P[i]=p[r,1:len(W[i][1])+1]
    out=[dict() for _ in texts]
    for w,p in zip(W,P):
        n=len(w[1])
        for k in range(n):
            edge=min(k if w[4] else 999,n-1-k); j=w[4]+k; o=out[w[0]]
            if j not in o or edge>o[j][0]: o[j]=(edge,w[3][k],1-p[k][0],int(p[k][1:].argmax())+1)
    return [[(o[j][1][0],o[j][1][1],float(o[j][2]),o[j][3]) for j in sorted(o)] for o in out]
def decode(text,toks,hi=.5,lo=None):
    lo=hi*.6 if lo is None else lo; out=[]; i=0; n=len(toks)
    while i<n:
        if toks[i][2]<lo: i+=1; continue
        j=i
        while j+1<n and (toks[j+1][2]>=lo or (j+2<n and toks[j+2][2]>=hi and not any(c.isspace() for c in text[toks[j][0]:toks[j+2][1]]))): j+=1
        if max(t[2] for t in toks[i:j+1])>=hi: out.append((toks[i][0],toks[j][1]))
        i=j+1
    if text.isascii() or max(map(ord,text),default=0)<0x10000: return out
    u=[0]
    for c in text: u.append(u[-1]+(2 if ord(c)>0xffff else 1))
    return [(u[a],u[b]) for a,b in out]
