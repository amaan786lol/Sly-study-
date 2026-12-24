"""usage: build.py part wavdir align.json outdir   -> outdir/partN.json (timeline) + partN.wav (final mix)"""
import sys,json,re,numpy as np,soundfile as sf,os
from scipy.signal import resample_poly
from script_parse import parse
from sound import *
part,wd,al,od=int(sys.argv[1]),*sys.argv[2:5]; AL=json.load(open(al)); FPS=24; os.makedirs(od,exist_ok=True)
CFG={1:("L000","L075","TO BE CONTINUED;PART 2: NO LEMONS"),2:("L076","L125","TO BE CONTINUED;PART 3: THE FESTIVAL"),3:("L125a","L178",None),4:("L000","L091",None)}; SRC,MF=("script_e03.txt","moods_e03.json") if part>3 else ("script_e02.txt","moods.json")
a,b,endc=CFG[part]; L=parse(SRC); ids=[l['id'] for l in L]; i0,i1=ids.index(a),ids.index(b)
if i0 and 'chapter' in L[i0-1] and part>1: i0-=1
L=L[i0:i1+1]
# music mood changes, keyed by line id
MOODS=json.load(open(MF))
t=.5;shots=[];words=[];lines=[];voice=[];fx=[];mood=[];prev=None
def shot(t0,d,spk=None): shots.append(dict(t0=t0,dir=d,spk=spk))
for l in L:
    if l['id'] in MOODS: mood.append((max(0,t-.3),MOODS[l['id']]))
    if 'chapter' in l:
        if l['chapter']=="COLD OPEN": continue
        t+=.45; shot(t,"chapter | hold | c="+l['chapter'].replace(" | ",";")); fx+=[(t,'whoosh',.5),(t+.15,'chime',.5)]; t+=2.7; prev=None; continue
    if prev: t+=(.62 if part==1 else .85) if prev!=l['spk'] else (.5 if part==1 else .7)
    prev=l['spk']; at=[]; l0=t
    for i,c in enumerate(l['chunks']):
        A=AL[f"{l['id']}_{i}"]; x,sr=sf.read(f"{wd}/{l['id']}_{i}.wav"); x=resample_poly(x,2,1); assert sr==24000
        p,q=max(0,A['s0']-.04),A['s1']+.12; x=x[int(p*SR):int(q*SR)].copy(); n=240; x[:n]*=np.linspace(0,1,n); m=min(2400,len(x)); x[-m:]*=np.linspace(1,0,m)
        x*=.085/np.sqrt((x[np.abs(x)>.01]**2).mean()); voice.append((t,x))
        for (u,v),w in zip(A['w'],c['text'].split()): at.append((t+u-p,t+v-p)); words.append(dict(t0=round(t+u-p,3),t1=round(max(v,u+.08)+t-p,3),w=w,spk=l['spk']))
        t+=len(x)/SR+c['gap']
    lines.append(dict(t0=l0,t1=t,spk=l['spk']))
    for k,s in enumerate(l['shots']):
        if s['at']>=len(at): st=t+.25; t=st+4.2; shot(st,s['dir'],l['spk']); fx.append((st,'thud',.6)); fx.append((st+.05,'chime',.5)); continue
        shot(l0-.2 if s['at']==0 else at[s['at']][0]-.07,s['dir'],l['spk'])
if endc: t+=.7; shot(t,"partend | hold | c="+endc); fx+=[(t,'thud',.7),(t+.1,'chime',.35)]; t+=4.8
else: t+=2.5
dur=t; shots[0]['t0']=0
for i,s in enumerate(shots):
    s['t0']=round(s['t0']*FPS)/FPS; s['t1']=shots[i+1]['t0'] if i+1<len(shots) else dur
for i,s in enumerate(shots): s['t1']=shots[i+1]['t0'] if i+1<len(shots) else round(dur*FPS)/FPS
# sound effects from shot types
for i,s in enumerate(shots):
    d=s['dir'];x=s['t0']
    if re.match(r'(card|map)',d):
        fx.append((x-.05,'whoosh',.32))
        if '¢' in d or '$1' in d and 'sign' in d: fx.append((x+.18,'cash',.30))
        elif 'score=' in d: fx.append((x+.18,'ding',.28))
        elif 'shred |' in d: fx.append((x,'shred',.8))
        elif 'screen=' in d: fx.append((x+.15,'click',.4))
        else: fx.append((x+.18,'pop',.4))
    if 'pushfast' in d: fx.append((x,'thud',.42))
    if 'tag=' in d: fx.append((x+.12,'pop',.5))
    if re.search(r':run',d): fx.append((x+.1,'steps',.4))
    if 'split' in d[:6] or 'compare' in d[:8]: fx.append((x,'whoosh',.5))
for l in lines:pass
txt=[(w['t0'],w['w'].lower().strip('.,!?')) for w in words]; J=" ".join(w for _,w in txt)
def cue(phrase,name,g,off=0):
    P=phrase.split()
    for i in range(len(txt)-len(P)+1):
        if [w for _,w in txt[i:i+len(P)]]==P: fx.append((txt[i+len(P)-1][0]+off,name,g))
for c in(("bell on the door rang","bell",.5,.25),("moustache fell off","boing",.45,.35),("flashlight clicked","click",.6,0),("cardboard sign","pop",.3,0),("bankrupted","fail",.4,0),("three stands","pop",.35,0),("i panicked","fail",.35,.6),("he didn't bother","thud",.3,0),("ding","ding",.8,0),("tie","thud",.6,.2),("just stopped","thud",.5,0)): cue(*c)
N=int(dur*SR); vo=np.zeros(N+SR); 
for x,v in voice: put(vo,v,x,1)
vo=vo[:N]
bed=np.zeros(N); 
if not mood or mood[0][0]>0: mood.insert(0,(0,MOODS.get('default','play')))
for i,(x,m) in enumerate(mood):
    e=mood[i+1][0] if i+1<len(mood) else dur; d=e-x
    if d<=0: continue
    y=music(m,d+.8,i); k=int(.8*SR); y[:k//2]*=np.linspace(0,1,k//2); y[-k:]*=np.linspace(1,0,k); put(bed,y,x,.62)
env=np.convolve(np.abs(vo),np.ones(4800)/4800,'same'); w=np.ones(12000)/12000; duck=1-.62*np.clip(np.convolve(np.clip(env/.03,0,1),w,'same'),0,1); bed*=duck
sfx=np.zeros(N)
for x,n,g in fx: put(sfx,FX[n],max(0,x),g*.38)
for s in shots:
    if re.search(r'\brain\b',s['dir']) : put(sfx,rain(s['t1']-s['t0']),s['t0'],.8)
    if 'confetti' in s['dir'] or ('crane' in s['dir'] and 'crowd' in s['dir']): put(sfx,cheer(max(2,s['t1']-s['t0'])),s['t0'],.5)
mix=vo*1.25+bed+sfx; f=int(.8*SR); mix[-f:]*=np.linspace(1,0,f); mix=np.tanh(mix*1.15)/1.05; st=np.stack([mix,mix],1)
# gentle stereo width on the music only
dly=int(.012*SR); side=np.zeros(N); side[dly:]=bed[:-dly]*.35; st[:,0]+=side; st[:,1]-=side; st/=max(1,np.abs(st).max()/.97)
sf.write(f"{od}/part{part}.wav",st,SR)
nf=round(dur*FPS); e=[float(np.sqrt((vo[int(i/FPS*SR):int((i+1)/FPS*SR)]**2).mean()+1e-12)) for i in range(nf)]; e=[round(min(1,x/.13),2) for x in e]
json.dump(dict(fps=FPS,dur=nf/FPS,shots=shots,words=words,lines=lines,env=e),open(f"{od}/part{part}.json","w"))
sh=[s['t1']-s['t0'] for s in shots]; print(f"part {part}: {dur/60:.2f} min, {nf} frames, {len(shots)} shots, shortest {min(sh):.2f}s longest {max(sh):.2f}s, wpm {len(words)/dur*60:.0f}")
