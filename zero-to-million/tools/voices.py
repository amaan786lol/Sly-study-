"""Record every line with Chatterbox Turbo. usage: voices.py REFDIR shard nshards"""
import json,sys,os,random,time,torch,soundfile as sf,numpy as np
ref,sh,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); torch.set_num_threads(2)
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_pretrained('cpu'); conds={}
L=json.load(open('out/lines.json'))
for i,l in enumerate(L):
    out=f"out/voice/{l['id']}.wav"
    if i%n!=sh or os.path.exists(out): continue
    if l['who'] not in conds: m.prepare_conditionals(f"{ref}/{l['who']}.wav"); conds[l['who']]=m.conds
    m.conds=conds[l['who']]; w=len(l['text'].split()); best=None
    for t in range(3):
        torch.manual_seed(100*i+t+int(os.environ.get('SEED','0'))); a=m.generate(l.get('say',l['text'])).squeeze().numpy()
        d=len(a)/m.sr; exp=w/2.9+.25; bad=abs(np.log(d/exp))
        if best is None or bad<best[0]: best=(bad,a,d)
        if d<exp*1.6+.8 and d>exp*.55: break
    sf.write(out+'.tmp.wav',best[1],m.sr); os.rename(out+'.tmp.wav',out); print(l['id'],l['who'],round(best[2],2),'try',t+1,flush=True)
