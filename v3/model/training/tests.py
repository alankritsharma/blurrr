"""One file with every test row, UTF-16 offsets. `ignore` spans count neither way."""
import os; ROOT=os.environ.get("BLURRR_ROOT",os.path.abspath(os.path.join(os.path.dirname(__file__),"../../..")))+"/"      # Needs research/round-10 from its branch.
import json
R=ROOT; M=ROOT
SETS={"v3-test1":R+"v3/data/test.jsonl","v3-test2":R+"v3/data/test-round2.jsonl","v3-test3":R+"v3/data/test-round3.jsonl","v3-test4":R+"v3/data/test-round4.jsonl",
 "r7":R+"research/round-7/data/test.jsonl","r9":R+"research/round-9/blind/test.jsonl","r10-blind":R+"research/round-10/blind/test.jsonl","r10-confirm":R+"research/round-10/confirm/test.jsonl",
 "v2-test":R+"v2/data/test.jsonl","nemotron":R+"shared/data/nemotron.jsonl","nemotron-fresh":R+"v2/data/nemotron-fresh.jsonl","screenleak":R+"shared/data/screenleak.jsonl",
 "v3-dev":None}
out=open("tests.jsonl","w",encoding="utf8"); n={}
def put(s,i,lang,text,spans,ignore=()):
    out.write(json.dumps(dict(set=s,id=i,lang=lang,text=text,spans=spans,ignore=list(ignore)),ensure_ascii=False)+"\n"); n[s]=n.get(s,0)+1
for s,p in SETS.items():
    for f in [p] if p else [R+f"v3/data/dev{x}.jsonl" for x in("","-round2","-round3","-round4")]:
        for l in open(f,encoding="utf8"):
            r=json.loads(l)
            if "pii" in r:
                t=r["window"]; sp=[]
                for x in r["pii"]:
                    i=t.find(x["text"])
                    while i>=0:
                        a=len(t[:i].encode("utf-16-le"))//2; sp.append(dict(label=x["label"],start=a,end=a+len(x["text"].encode("utf-16-le"))//2)); i=t.find(x["text"],i+len(x["text"]))
                put(s,r["id"],"en",t,sp); continue
            put(s,r["id"],r.get("lang"),r.get("text") or r["window"],[dict(label=x["label"],start=x["start"],end=x["end"]) for x in r["spans"]])
for l in open(M+".cache/benchmarks/newmean/test.jsonl",encoding="utf8"):
    r=json.loads(l)
    if r["lang"] not in("en","de"): continue
    o=[0]
    for c in r["text"]: o.append(o[-1]+(2 if ord(c)>0xffff else 1))
    a,b=[],[]
    for x in r["spans"]:
        (b if x["label"]=="ORG" or (x["label"]=="URL" and x["level"]==2) else a).append(dict(label=("SECRET " + str(x.get("subtype")) if x["label"]=="SECRET" else x["label"]),start=o[x["start"]],end=o[x["end"]]))
    put("newmean",r["id"],r["lang"],r["text"],a,b)
out.close(); print(n)
