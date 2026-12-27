import sys,argparse; from enc import *; from data import rows
p=argparse.ArgumentParser(); p.add_argument("name"); p.add_argument("base"); p.add_argument("--layers",type=int); p.add_argument("--lr",type=float,default=1e-4); p.add_argument("--epochs",type=float,default=3); p.add_argument("--experts",type=int,default=20000); p.add_argument("--ui",type=int,default=12000); p.add_argument("--extra"); p.add_argument("--resume"); p.add_argument("--skip",type=int,default=0); a=p.parse_args()
from transformers import AutoTokenizer
torch.mps.set_per_process_memory_fraction(.9); torch.manual_seed(1); rng=random.Random(1); dev="mps"
tok=AutoTokenizer.from_pretrained(snapshot(a.base)); data=rows(a.experts,a.ui)
if a.extra: data+=[("extra",json.loads(l)) for l in open(a.extra,encoding="utf8")]
W=encode(tok,[r["text"] for _,r in data]); Y=targets(W,data); print(len(data),"rows",len(W),"windows",flush=True)
net=Net(a.base,a.layers).to(dev)
if a.resume: net.load_state_dict(torch.load(a.resume,map_location=dev))
print(sum(x.numel() for x in net.parameters())/1e6,"M parameters",flush=True)
no=[x for n,x in net.named_parameters() if x.ndim<2]; yes=[x for n,x in net.named_parameters() if x.ndim>1]
opt=torch.optim.AdamW([dict(params=yes,weight_decay=.01),dict(params=no,weight_decay=0)],a.lr)
steps=int(len(batches(W,shuffle=random.Random(0)))*a.epochs); it=a.skip; t0=time.time(); done=False; run=0
test=[json.loads(l) for l in open("tests.jsonl",encoding="utf8")]
from score import score,f1
devset={"v3-dev"}
def check():
    idx=[i for i,r in enumerate(test) if r["set"] in devset]; P=predict(net,tok,[test[i]["text"] for i in idx],dev); pred=[()]*len(test)
    for i,q in zip(idx,P): pred[i]=decode(test[i]["text"],q)
    S,_=score(pred,devset); print("   "+" | ".join(f"{s}: values {c['hidden']}/{c['values']} cred {c['credhid']}/{c['cred']} flagged {c['flag']}/{c['clean']} f1 {f1(c):.3f}" for s,c in S.items()),flush=True); net.train()
net.train()
while not done:
    for b in batches(W,shuffle=rng):
        lr=a.lr*min(1,(it+1)/(.08*steps))*max(0,(steps-it)/steps)
        for g in opt.param_groups: g["lr"]=lr
        ids,f,m,y=tensors(W,b,tok,dev,Y); z=net(ids,f,m); loss=nn.functional.cross_entropy(z.view(-1,z.shape[-1]),y.view(-1),ignore_index=-100)
        loss.backward(); nn.utils.clip_grad_norm_(net.parameters(),1.); opt.step(); opt.zero_grad(set_to_none=True); it+=1
        if it%25==0:
            run=loss.item(); torch.mps.empty_cache()
            if it%100==0: print(it,f"loss {run:.4f} {time.time()-t0:.0f}s gpu {torch.mps.driver_allocated_memory()/1e9:.1f} GB",flush=True)
        if it%max(1,steps//6)==0: print(f"{it}/{steps} loss {run:.4f} {time.time()-t0:.0f}s",flush=True); check(); os.makedirs("runs/"+a.name,exist_ok=True); torch.save(net.state_dict(),f"runs/{a.name}/part.pt")
        if it>=steps: done=True; break
del opt; torch.mps.empty_cache()
os.makedirs("runs/"+a.name,exist_ok=True); torch.save(net.state_dict(),f"runs/{a.name}/model.pt"); json.dump(vars(a),open(f"runs/{a.name}/args.json","w"))
P=predict(net,tok,[r["text"] for r in test],dev); json.dump(P,open(f"runs/{a.name}/tokens.json","w")); json.dump([decode(r["text"],q) for r,q in zip(test,P)],open(f"pred/{a.name}.json","w")); print("saved",flush=True)
