"""usage: voices.py script refs outdir worker nworkers   (resumable; Chatterbox Turbo on CPU)"""
import sys,os,torch,soundfile as sf,time
from script_parse import parse
from chatterbox.tts_turbo import ChatterboxTurboTTS,Conditionals
sc,refs,out,w,n=sys.argv[1:4]+[int(x) for x in sys.argv[4:6]]
redo=dict(a.split("=") for a in sys.argv[6:])      # chunkid=seed forces a new take
torch.set_num_threads(max(1,4//n)); os.makedirs(out,exist_ok=True)
m=ChatterboxTurboTTS.from_pretrained("cpu"); C={}
jobs=[(f"{l['id']}_{i}",'N' if l['spk']=='M' else l['spk'],c['text']) for l in parse(sc) if 'spk' in l for i,c in enumerate(l['chunks'])]
if redo: jobs=[j for j in jobs if j[0] in redo]
for k,(id,sp,tx) in enumerate(jobs):
    f=f"{out}/{id}.wav"
    if k%n!=w or (os.path.exists(f) and not redo): continue
    if sp not in C: C[sp]=Conditionals.load(f"{refs}/{sp}.pt")
    m.conds=C[sp]; torch.manual_seed(int(redo.get(id,7))); t=time.time()
    a=m.generate(tx.replace("Mr.","Mister").replace("Juan","Hwahn").replace("—",","),temperature=.75).squeeze().numpy()
    sf.write(f+".tmp.wav",a,m.sr); os.rename(f+".tmp.wav",f)
    print(f"{k+1}/{len(jobs)} {id} {len(a)/m.sr:.1f}s in {time.time()-t:.0f}s",flush=True)
print("DONE",flush=True)
