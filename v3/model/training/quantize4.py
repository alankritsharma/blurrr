"""model.bin (8-bit weights) to model-4bit.bin: 32 weights share one byte of scale, chosen for the smallest error."""
import json,os,numpy as np
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..")+"/"; c=json.load(open(D+"model.json")); b=open(D+"model.bin","rb").read(); W=c["hidden"]; at=0; out=bytearray()
def raw(n):
    global at; out.extend(b[at:at+n]); at+=n
def quant(n):
    global at; x=np.frombuffer(b,"i1",n,at).reshape(-1,32).astype("f4"); at+=n
    top=abs(x).max(1); best=np.full(len(x),np.inf,"f4"); R=np.zeros(len(x),"u1"); Q=np.zeros(x.shape,"i1")
    for f in np.linspace(.6,1.15,23):
        r=np.clip(np.rint(top*f*255/127),1,255); s=(r*127/255/7)[:,None]; q=np.clip(np.rint(x/s),-8,7); e=((np.clip(np.rint(q*s),-127,127)-x)**2).sum(1); k=e<best
        best[k]=e[k]; R[k]=r[k]; Q[k]=q[k]
    out.extend(R.tobytes()); u=(Q+8).astype("u1").reshape(-1,2); out.extend((u[:,0]|u[:,1]<<4).tobytes())
def dense(ni,no):
    global at; raw(8*no); quant(ni*no); at+=-at%16
raw(8*W)
for _ in range(c["layers"]):
    for _ in range(4): dense(W,W)
    raw(8*W); dense(W,4*W); dense(4*W,W); raw(8*W)
dense(W,len(c["labels"])); assert at==c["net"]
raw(4*(256+25)*W+4*len(c["vocab"])); quant(len(c["vocab"])*W); assert at==len(b)
open(D+"model-4bit.bin","wb").write(out); print(len(out)/1e6,"MB")
