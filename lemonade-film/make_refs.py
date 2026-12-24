"""Build synthetic character voices from Chatterbox's own built-in voices (no real person is cloned).
usage: make_refs.py <dir with base_classic.wav, base_nano.wav>"""
import sys,torch,soundfile as sf,numpy as np,pyworld as pw
from chatterbox.tts_turbo import ChatterboxTurboTTS
out=sys.argv[1]; only=sys.argv[2:]; torch.set_num_threads(2)
def ana(x,sr):
    x=x.astype(np.float64); f,t=pw.harvest(x,sr,f0_floor=60,f0_ceil=500); return x,f,t
def med(x,sr): f=ana(x,sr)[1]; return np.median(f[f>0])
def shift(x,sr,target,formant):
    x,f,t=ana(x,sr); sp=pw.cheaptrick(x,f,t,sr); ap=pw.d4c(x,f,t,sr); n=sp.shape[1]
    ix=np.clip(np.arange(n)/formant,0,n-1); lo=ix.astype(int); hi=np.minimum(lo+1,n-1); w=ix-lo
    wrp=lambda a:np.ascontiguousarray(a[:,lo]*(1-w)+a[:,hi]*w)
    return pw.synthesize(f*target/np.median(f[f>0]),wrp(sp),wrp(ap),sr)
# base voice, target median pitch, formant scale
V={"N":("classic",166,1.08),"X":("classic",185,1.13),"B":("classic",128,1.0),"O":("nano",290,1.14),"P":("nano",325,1.2),
   "G":("classic",98,.93),"W":("classic",108,.88),"D":("classic",115,.96),"L":("classic",85,.84),
   "J":("classic",205,1.0),"A":("nano",190,.95),"C":("classic",74,.88)}
m=ChatterboxTurboTTS.from_pretrained("cpu")
for k,(b,p,fm) in V.items():
    if only and k not in only: continue
    x,sr=sf.read(f"{out}/base_{b}.wav"); y=shift(x,sr,p,fm); y*=.12/np.sqrt((y**2).mean()); y=np.clip(y,-.98,.98)
    sf.write(f"{out}/{k}.wav",y,sr)
    torch.manual_seed(1); m.prepare_conditionals(f"{out}/{k}.wav",norm_loudness=False); m.conds.save(f"{out}/{k}.pt")
    w=m.generate("You know what's funny? Nobody ever reads the whole contract.").squeeze().numpy()
    sf.write(f"{out}/test_{k}.wav",w,sr); print(k,"base %.0f ref %.0f out %.0f dur %.1f"%(med(x,sr),med(y,sr),med(w,sr),len(w)/sr),flush=True)
