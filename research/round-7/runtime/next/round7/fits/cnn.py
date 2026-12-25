"""Retrain the byte tagger on four contributed training sets. No historical test data."""
import os
import importlib.util
import json
import shutil
import sys
from pathlib import Path
import numpy as np
import torch

root = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('byte_model',root.parents[1]/'byte/train.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
m.V2_CRITICAL.add('private_key')
torch.set_num_threads(3)
def rows(name):
    return [json.loads(line) for line in (root.parent/'v3/data'/f'{name}.jsonl').read_text().splitlines()]

def fit(rounds):
    torch.manual_seed(m.SEED)
    rng=np.random.default_rng(m.SEED)
    m.HERE=root/rounds
    m.HERE.mkdir(exist_ok=True)
    train=sum([rows('train'+s) for s in ['', '-round2', '-round3', '-round4']],[])
    dev=sum([rows('dev'+s) for s in ['', '-round2', '-round3', '-round4']],[])
    x,y=m.pack(train)
    val=m.pack(dev)
    net=m.Detector().to(m.DEVICE)
    optim=torch.optim.AdamW(net.parameters(),lr=.003)
    lengths=(x!=256).sum(1).cpu().numpy()
    history=dict(rows=len(train),device=m.DEVICE,torch=torch.__version__,seed=m.SEED,epochs=[])
    best=-float('inf')
    for epoch in range(1,13):
        net.train()
        if epoch in (7,10):
            optim.param_groups[0]['lr']*=.4
        order=np.argsort(lengths+rng.uniform(-12,12,len(x)))
        batches=[order[i:i+m.BATCH] for i in range(0,len(x),m.BATCH)]
        rng.shuffle(batches)
        for subset in batches:
            n=(max(lengths[subset])+31)//32*32
            idx=torch.tensor(subset,dtype=torch.int32,device=m.DEVICE)
            seq=x[:,:n].index_select(0,idx)
            gold=y[:,:n].index_select(0,idx)
            optim.zero_grad(set_to_none=True)
            out=net(seq)
            loss=torch.nn.functional.binary_cross_entropy_with_logits(
                out,(gold>0).float(),weight=(seq!=256)*(1+gold))
            loss.backward()
            optim.step()
        metric=m.select(net,*val)
        history['epochs'].append(metric)
        print(rounds,epoch,metric,flush=True)
        if metric['utility']>best:
            best=metric['utility']
            history['chosen']=epoch
            checkpoint=m.copy.deepcopy(net).cpu()
        if epoch-history['chosen']>=3: break
    m.export(checkpoint,val[0])
    for name in ['infer.mjs','kernel.wasm']:
        shutil.copyfile(root.parents[1]/'byte'/name,m.HERE/name)
    (m.HERE/'epochs.json').write_text(json.dumps(history,indent=2)+'\n')

fit('cnn')
