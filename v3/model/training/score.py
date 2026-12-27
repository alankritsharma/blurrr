"""Same rules for every model. A value counts only if every character is hidden."""
import json,sys,collections
CRED={"password","otp","api_key","bearer","cookie","link","connection","private_key","token","secret"}
rows=[json.loads(l) for l in open("tests.jsonl",encoding="utf8")]
NOTOURS={"company_name","date","occupation","country","time","state","city","date_time","county","education_level","employment_status","race_ethnicity","religious_belief","language","gender","age","blood_type","political_view","sexuality","url","coordinate"}
for r in rows:
    if r["set"].startswith("nemotron"): r["ignore"]+=[x for x in r["spans"] if x["label"] in NOTOURS]; r["spans"]=[x for x in r["spans"] if x["label"] not in NOTOURS]
def score(pred,sets=None,where=lambda r:True):
    S=collections.defaultdict(lambda:collections.Counter()); L=collections.defaultdict(lambda:[0,0])
    for r,p in zip(rows,pred):
        if (sets and r["set"] not in sets) or not where(r): continue
        n=len(r["text"].encode("utf-16-le"))//2; g=bytearray(n); m=bytearray(n)
        for s,e in p: m[s:e]=b"\1"*(min(e,n)-s)
        for x in r["spans"]: g[x["start"]:x["end"]]=b"\1"*(x["end"]-x["start"])
        for x in r["ignore"]: 
            for i in range(x["start"],x["end"]): g[i]=2
        c=S[r["set"]]; hit=pub=over=0
        for a,b in zip(g,m):
            if a==1: hit+=b; c["priv"]+=1
            elif a==0: pub+=1; over+=b
        c["hit"]+=hit; c["pub"]+=pub; c["over"]+=over
        ok=True
        for x in r["spans"]:
            h=0 not in m[x["start"]:x["end"]]; ok&=h; c["values"]+=1; c["hidden"]+=h
            k=x["label"]; L[r["set"],k][0]+=h; L[r["set"],k][1]+=1
            if k in CRED or k.startswith("SECRET"): c["cred"]+=1; c["credhid"]+=h
        if not r["spans"]: c["clean"]+=1; c["flag"]+=over>0
    return S,L
def f1(c):
    p=c["hit"]/max(1,c["hit"]+c["over"]); q=c["hit"]/max(1,c["priv"]); return 2*p*q/max(1e-9,p+q)
if __name__=="__main__":
    print(f"{'set':15}{'model':12}{'credentials hidden':>22}{'all values hidden':>22}{'clean flagged':>20}{'public hidden':>14}{'char F1':>9}")
    P={m:score(json.load(open(f"pred/{m}.json")))[0] for m in sys.argv[1:]}
    for s in dict.fromkeys(r["set"] for r in rows):
        for m in P:
            c=P[m][s]; q=lambda a,b:f"{a}/{b} {100*a/max(1,b):5.1f}%"
            print(f"{s:15}{m:12}{q(c['credhid'],c['cred']):>22}{q(c['hidden'],c['values']):>22}{q(c['flag'],c['clean']):>20}{100*c['over']/c['pub']:>13.1f}%{f1(c):>9.3f}")
