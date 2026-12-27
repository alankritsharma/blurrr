"""Turn the language model's replies into training rows. Values come from our seeded generator, so every label is exact."""
import os; ROOT=os.environ.get("BLURRR_ROOT",os.path.abspath(os.path.join(os.path.dirname(__file__),"../../..")))+"/"      # Needs research/round-10 from its branch.
import json,random,re,sys,collections
sys.path.insert(0,ROOT+"v3/training")
from generate_v3 import SLOT,fill
from values_v3 import Values,FIRST
src,out=sys.argv[1],sys.argv[2]; rng=random.Random(5); values=Values(rng,"train"); why=collections.Counter(); rows=[]; seen=set()
tests={json.loads(l)["text"].casefold() for l in open("tests.jsonl",encoding="utf8")}
OK={"person","email","phone","address","username","password","otp","api_key","link","customer_id","birthdate","iban","card","gov_id","license_plate","ip"}
PUBLIC={"time","date","price","num","ticket","version","city","company","percent","sha","masked","build"}
first=set(FIRST.split() if isinstance(FIRST,str) else FIRST)
STYLES={"password":["phrase","phrase","plain","plain","word","safe","safe",None,None,None],"otp":["six","six","six","four","split","alnum",None],"api_key":["hex40","uuid","uuid",None,None,"opaque"]}
def bad(t):
    """A private-looking value the model made up itself, which we could not label."""
    v=SLOT.sub(" ",t)
    if re.search(r"[\w.+-]+@[\w-]+\.\w|\{|\}",v): return "invented email or broken slot"
    if re.search(r"(?<![\d.,/:-])\+?\d[\d ()-]{8,}\d",v): return "invented long number"
    if re.search(r"\b(?:Dr|Mr|Mrs|Ms|Herr|Frau|Prof)\.? [A-ZÄÖÜ][a-zäöüß]+",v): return "invented name"
    if any(a in first and b[:1].isupper() for a,b in zip(v.split(),v.split()[1:]+[""])): return "invented name"
    if re.search(r"(?i)\b(?:pass(?:word|wort|code|phrase)|kennwort|pin|otp|token|(?:api|secret)[ -]?key)\b\W{0,3}(?:is|ist|lautet|:|=)\W{0,4}(?=\S*\d)\S{5,}",v): return "invented secret"
    if re.search(r"(?i)[A-Za-z0-9]*(?:sk|pk|ghp|AKIA)[-_][A-Za-z0-9]{8,}|\b[0-9a-f]{16,}\b",v): return "invented key"
def clean(t):
    t=re.sub(r"\*\*|^#+ ?|^[-|: ]{6,}$","",t.strip(),flags=re.M); t=re.sub(r"[ \t]+$","",t,flags=re.M); return re.sub(r"\n{2,}","\n",t).strip()
def put(skel,meta,n,pair=None):
    k=skel.casefold()
    text,spans=fill(skel,values)
    if text is None: why["value also visible"]+=1; return False
    if text.casefold() in tests: why["equals a test row"]+=1; return False
    rows.append(dict(id=f"llm-{len(rows)}",lang=meta["lang"],app=meta["app"],text=text,spans=[{k:s[k] for k in("label","start","end")} for s in spans],group=n,**({"pair":pair} if pair else {}))); return True
for n,l in enumerate(open(src,encoding="utf8")):
    m=json.loads(l); parts=[p for p in re.split(r"(?m)^#{2,}[^\S\n]*",m["raw"]) if p.strip()]
    if len(m["raw"])>1500: parts=parts[:-1]      # The last one may be cut off.
    for p in parts:
        if m.get("pair"):
            g=re.fullmatch(r"\s*A:\s*(.+?)\s*\n\s*B:\s*(.+?)\s*",p,re.S)
            if not g: why["pair format"]+=1; continue
            a,b=map(clean,g.groups()); kind=m["priv"][0]
            if a.count("{{X}}")!=1 or b.count("{{X}}")!=1: why["pair slot count"]+=1; continue
            if any(bad(x.replace("{{X}}","")) for x in (a,b)): why["pair "+(bad(a.replace("{{X}}","")) or bad(b.replace("{{X}}","")))]+=1; continue
            if (a+b).casefold() in seen: why["repeat"]+=1; continue
            seen.add((a+b).casefold())
            for c in range(2):
                values.forced=None; values.new_row(m["lang"]); st=rng.choice({"password":["phrase","phrase","phrase","plain","plain","word","word"]+(["safe"]*2 if "weak" in m["roles"][1] or "file" in m["roles"][1] else [])}.get(kind,STYLES[kind]))
                if "recovery" in m["roles"][0] and rng.random()<.5: st="words"
                values.forced=((kind,st),values.draw(kind,st)); s=kind+(":"+st if st else "")
                put(a.replace("{{X}}","{{"+s+"}}"),m,n,f"llm-{n}-{len(rows)}"); put(b.replace("{{X}}","{{~forced}}"),m,n,f"llm-{n}-{len(rows)}"); values.forced=None
            why["kept pairs"]+=1; continue
        t=clean(p); slots=SLOT.findall(t)
        if len(t)<12: why["short"]+=1; continue
        if any((s[1] not in PUBLIC) if s[0] else (s[1] not in OK) or s[2] for s in slots): why["unknown slot"]+=1; continue
        private={s[1] for s in slots if not s[0]}
        if m["clean"]==bool(private) or not m["clean"] and private-set(m["priv"]): why["wrong slots"]+=1; continue
        if b:=bad(t): why[b]+=1; continue
        if t.casefold() in seen: why["repeat"]+=1; continue
        seen.add(t.casefold())
        for c in range(1 if m["clean"] else 2):
            x=t; L=x.split("\n")
            if c and len(L)>3: k=rng.randint(2,len(L)-1); j=rng.randint(0,len(L)-k); x="\n".join(L[j:j+k])
            for name in STYLES: x=re.sub(r"\{\{"+name+r"\}\}",lambda _:(lambda st:"{{"+name+(":"+st if st else "")+"}}")(rng.choice(STYLES[name])),x)
            values.new_row(m["lang"]); put(x,m,n)
        why["kept "+("clean" if m["clean"] else "private")]+=1
hold={g for g in {r["group"] for r in rows} if g%20==0}
for name,keep in((out,lambda r:r["group"] not in hold),(out.replace(".jsonl","-dev.jsonl"),lambda r:r["group"] in hold)):
    z=[r for r in rows if keep(r)]; open(name,"w",encoding="utf8").write("".join(json.dumps(r,ensure_ascii=False)+"\n" for r in z)); print(name,len(z),"rows",sum(not r["spans"] for r in z),"clean",collections.Counter(r["lang"] for r in z))
print(why.most_common())
if "-v" in sys.argv:
    for r in rng.sample(rows,14): print(r["lang"],repr(r["text"][:260]),"=>",[(s["label"],r["text"].encode("utf-16-le")[2*s["start"]:2*s["end"]].decode("utf-16-le")[:40]) for s in r["spans"]])
