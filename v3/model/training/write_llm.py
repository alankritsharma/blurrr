"""A local Qwen3-4B writes screens with placeholders. Our own seeded generator fills in the values, so labels stay exact."""
import os; os.environ["HF_HUB_OFFLINE"]="1"
import random,re,sys,time,json
from mlx_lm import load,batch_generate
from mlx_lm.sample_utils import make_sampler
import mlx.core as mx
sys.stdout.reconfigure(line_buffering=True)
seed,minutes,out=int(sys.argv[1]),float(sys.argv[2]),sys.argv[3]; rng=random.Random(seed); mx.random.seed(seed)
net,tok=load("qwen4bit")
PRIV={"person":"a private person's name","email":"a private email address","phone":"a private phone number","address":"a home address","username":"a login name","password":"a password or passphrase","otp":"a one-time code or PIN","api_key":"an API key or secret token","link":"a secret or magic link","customer_id":"a customer or member number","birthdate":"a date of birth","iban":"a bank account number","card":"a payment card number","gov_id":"a passport, tax or ID number","license_plate":"a licence plate","ip":"a home IP address"}
PUB={"~time":"a time","~date":"an ordinary date","~price":"a price","~num":"a number","~ticket":"an order or ticket number","~version":"a software version","~city":"a city","~company":"a company","~percent":"a percentage","~sha":"a commit hash","~masked":"a masked value such as dots","~build":"a build number"}
APPS="group chat|work email|family messenger|calendar event|school portal|doctor's appointment page|hotel booking|train ticket app|online bank|tax form|phone settings|router page|password manager|two-factor prompt|cloud dashboard|code review|terminal output|error log|customer support chat|CRM record|spreadsheet|delivery tracking|marketplace listing|job application|club membership list|gym app|landlord message|car rental|insurance claim|video call lobby|event ticket|streaming account|game lobby|smart home app|note-taking app|to-do list|wiki page|help article|news site|recipe site|forum thread|review page|shop checkout|invoice|payslip|library account|pharmacy pickup|police report form|visa application|voicemail transcript|printer dialog|backup tool|crypto wallet|dating app|neighbourhood app|charity donation form|parking app|flight check-in|museum page|weather page|sports club site|release notes|system notification|browser autofill popup|sticky note|meeting transcript|whiteboard photo text|subtitle text|presentation slide|contact card|calendar invite|SMS inbox|admin panel|user table|JSON response|config file|search results|survey|exam results|vet practice|repair shop order|moving company quote|warehouse label".split("|")
FORM="short label and value lines|one or two natural sentences|a chat with short replies|a messy copy of a whole page with menus and buttons|a table with a header row|a notification of one line|informal text with typos and abbreviations|formal wording|a list with bullet points|text where the value comes first and its meaning is explained afterwards|text where the meaning is only implied and never named|a dense settings page"
FORM=FORM.split("|"); APPS=[a for a in APPS]
ROLES={"password":["a password","a passphrase","a wifi password","an unlock phrase","a recovery phrase"],"otp":["a one-time login code","a PIN","a door code","a verification code"],"api_key":["an API key","an access token","a client secret"]}
OPEN={"password":["a song title","a team name","a project name","a street sign","a book title","a dish on a menu","a boat name","a slogan","a file name","a search phrase","a crossword answer","a device name","an example of a weak password printed in an article","a playlist name"],
 "otp":["an order number","a room number","a number of visitors","an article number","a ticket number","a distance","an error code","a postcode","a flight number","a page count","a calorie count","a year or date"],"api_key":["a commit hash","a file checksum","a request ID","a build artifact name","a public key fingerprint","a database row ID"]}
def ask_pair():
    lang=rng.choice(["English","German"]); app=rng.choice(APPS); form=rng.choice(FORM); kind=rng.choices(["password","otp","api_key"],[5,4,2])[0]; a,b=rng.choice(ROLES[kind]),rng.choice(OPEN[kind])
    text=f"""Write 5 pairs of short texts seen on a computer screen, in {lang}. Setting: {app}. Style: {form}.
In text A, {{{{X}}}} stands for {a} that must stay secret. In text B, the very same {{{{X}}}} stands for {b}, which is harmless and public.
The reader must be able to tell the role of {{{{X}}}} from the words around it. Use a different wording and a different position of {{{{X}}}} in every pair: sometimes before its explanation, sometimes after it, sometimes on its own line. Do not always use the obvious word for it.
Rules: write {{{{X}}}} exactly once in every text and never invent any other secret, name, email, phone number or code. 5 to 45 words each. Never explain. Format for every pair: a line with only ###, then a line that starts with A: and the text, then a line that starts with B: and the text."""
    return dict(lang="de" if lang=="German" else "en",app=app,form=form,clean=False,priv=[kind],pair=True,roles=[a,b]),text
def ask():
    return ask_pair() if rng.random()<.45 else ask_one()
def ask_one():
    lang=rng.choice(["English","German"]); app=rng.choice(APPS); form=rng.choice(FORM); clean=rng.random()<.42
    pub=rng.sample(list(PUB),3)
    if clean:
        hard=rng.random()<.5
        body=("The screens must contain NOTHING private: no personal names, no contact details, no secrets. "+("Make them tricky: they talk about passwords, codes, accounts, names or numbers in general, or show public numbers, titles and product names that look like secrets but are not. " if hard else "Ordinary public text such as headings, product names, menus, articles or replies, in normal upper and lower case. ")+"Allowed placeholders (use up to three): "+", ".join("{{"+p+"}} = "+PUB[p] for p in pub)); priv=[]
    else:
        k=rng.choice([1,1,1,2,2,3]); w=[1.2,1,1,1,.8,4,3,2,1,.8,.8,.8,.8,.7,.4,.4]; priv=[]
        while len(priv)<k:
            c=rng.choices(list(PRIV),w)[0]
            if c not in priv: priv.append(c)
        body="Every screen must contain these placeholders exactly as written, where the private value would stand: "+", ".join("{{"+p+"}} = "+PRIV[p] for p in priv)+". You may also use: "+", ".join("{{"+p+"}} = "+PUB[p] for p in pub)
    text=f"Write 5 different examples of text seen on a computer screen, in {lang}. Setting: {app}. Style: {form}.\n{body}.\nRules: never invent real names, codes, passwords, emails, phone numbers or other private values yourself, only use the placeholders. Vary the wording, the order and the length (between 5 and 70 words). Never explain. Start each example with a line that contains only ###."
    return dict(lang="de" if lang=="German" else "en",app=app,form=form,clean=clean,priv=priv),text
t0=time.time(); n=0; f=open(out,"a",encoding="utf8"); B=16
while time.time()-t0<minutes*60:
    q=[ask() for _ in range(B)]
    r=batch_generate(net,tok,[tok.apply_chat_template([{"role":"user","content":t}],add_generation_prompt=True) for _,t in q],max_tokens=450,sampler=make_sampler(temp=.95,top_p=.95))
    for (m,_),t in zip(q,r.texts): f.write(json.dumps(dict(**m,raw=t),ensure_ascii=False)+"\n"); n+=1
    f.flush(); print(n,"replies",round(time.time()-t0),"s",f"{mx.get_peak_memory()/1e9:.1f} GB",f"{r.stats.generation_tps:.0f} tok/s")
