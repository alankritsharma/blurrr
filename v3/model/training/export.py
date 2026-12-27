"""PyTorch weights to one small file with 8-bit rows. Usage: export.py run base out [--vocab keep.json]"""
import sys,argparse; from enc import *
from transformers import AutoTokenizer
p=argparse.ArgumentParser(); p.add_argument("run"); p.add_argument("base"); p.add_argument("out"); p.add_argument("--layers",type=int); p.add_argument("--vocab"); a=p.parse_args()
sd=torch.load(f"runs/{a.run}/model.pt",map_location="cpu"); sd={k:v.float().numpy() for k,v in sd.items()}; tok=AutoTokenizer.from_pretrained(snapshot(a.base)); v=[t for t,_ in sorted(tok.get_vocab().items(),key=lambda x:x[1])]
keep=json.load(open(a.vocab)) if a.vocab else list(range(len(v))); E=sd["enc.embeddings.word_embeddings.weight"][keep]
def rows8(m):
    s=np.maximum(abs(m).max(-1),1e-9)/127; return s.astype("<f4"),np.rint(m/s[:,None]).astype("i1")
b=bytearray(); W=E.shape[1]
def put(x):
    global b; b+=x.tobytes()
def dense(k): s,q=rows8(sd[k+".weight"]); put(s); put(sd[k+".bias"].astype("<f4")); put(q); b.extend(b"\0"*(-len(b)%16))
def norm(k): put(sd[k+".weight"].astype("<f4")); put(sd[k+".bias"].astype("<f4"))
norm("enc.embeddings.LayerNorm"); L=a.layers or 1+max(int(k.split(".")[3]) for k in sd if k.startswith("enc.encoder.layer"))
for i in range(L):
    n=f"enc.encoder.layer.{i}."
    for k in("attention.self.query","attention.self.key","attention.self.value","attention.output.dense"): dense(n+k)
    norm(n+"attention.output.LayerNorm"); dense(n+"intermediate.dense"); dense(n+"output.dense"); norm(n+"output.LayerNorm")
dense("head"); net=len(b)
put((sd["enc.embeddings.position_embeddings.weight"][:256]+sd["enc.embeddings.token_type_embeddings.weight"][0]).astype("<f4")); put(sd["feat.weight"].astype("<f4")); s,q=rows8(E); put(s); put(q)
open(a.out+".bin","wb").write(b); json.dump(dict(hidden=W,layers=L,net=net,labels=LABELS,vocab=[v[i] for i in keep]),open(a.out+".json","w"),ensure_ascii=False,separators=(",",":")); print(a.out,len(b)/1e6,"MB weights",os.path.getsize(a.out+".json")/1e3,"KB vocabulary")
