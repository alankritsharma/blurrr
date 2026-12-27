"""Training rows with exact labels. Nothing from the round 7, 9 or 10 tests or the outside sets."""
import os; ROOT=os.environ.get("BLURRR_ROOT",os.path.abspath(os.path.join(os.path.dirname(__file__),"../../..")))+"/"      # Needs research/round-10 from its branch.
import json,random
R=ROOT
GROUP={"password":"password","otp":"otp","api_key":"key","bearer":"key","token":"key","cookie":"key","private_key":"key","link":"link","connection":"link",
 "person":"person","username":"person","email":"contact","phone":"contact","address":"address","finance":"number","card":"number","customer_id":"number","gov_id":"number","birthdate":"birthdate","ip":"number","plate":"number"}
LABELS=["O","password","otp","key","link","person","contact","address","number","birthdate","other"]
def load(path): return [json.loads(l) for l in open(R+path,encoding="utf8")]
def rows(experts=20000,ui=12000,seed=0):
    rng=random.Random(seed); out=[]
    for x in("","-round2","-round3","-round4"): out+=[("v3"+x,r) for r in load(f"v3/data/train{x}.jsonl")]
    out+=[("docs",r) for r in load("v2/data/documents-train.jsonl")]
    out+=[("v2ui",r) for r in rng.sample(load("v2/data/train.jsonl"),ui)]
    e=load("research/round-10/experts/train.jsonl"); keep=set(rng.sample(sorted({r["pair"] for r in e}),experts//2)); out+=[("experts",r) for r in e if r["pair"] in keep]
    return out
if __name__=="__main__":
    import collections
    a=rows(); print(len(a),collections.Counter(s for s,_ in a)); print(collections.Counter(x["label"] for _,r in a for x in r["spans"]).most_common())
    test=[json.loads(l) for l in open("tests.jsonl",encoding="utf8")]; T={r["text"].casefold():r["set"] for r in test}
    print("training rows identical to a test row:",collections.Counter((s,T[r["text"].casefold()]) for s,r in a if r["text"].casefold() in T and len(r["text"])>15))
