"""Mixes voices + synthesized crowd, effects and music from timeline.json -> $1"""
import json,sys,numpy as np,soundfile as sf
SR=44100;TL=json.load(open('timeline.json'));N=int(TL['total']*SR);S={s['id']:s for s in TL['shots']}
R=np.random.default_rng(7);voice=np.zeros(N+SR*6);fx=voice.copy();mus=voice.copy()
def add(b,x,t,g=1):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:len(b)-i];b[i:i+len(x)]+=x*g
T=lambda d:np.arange(int(d*SR))/SR
def band(d,lo,hi):
    n=int(d*SR);F=np.fft.rfft(R.standard_normal(n));f=np.fft.rfftfreq(n,1/SR);F*=np.exp(-(np.maximum(0,f-hi)/(hi*.3))**2)*np.exp(-(np.maximum(0,lo-f)/(lo*.4+1))**2);x=np.fft.irfft(F,n);return x/np.abs(x).max()
def fade(x,a,b):
    x=x.copy();a=int(a*SR);b=int(b*SR)
    if a:x[:a]*=np.linspace(0,1,a)
    if b:x[-b:]*=np.linspace(1,0,b)
    return x
hz=lambda m:440*2**((m-69)/12)
def pluck(m,d=.5):t=T(d);f=hz(m);return fade(sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(5+3*k))/k for k in(1,2,3,4)),.003,.03)
def piano(m,d=3.):t=T(d);f=hz(m);return fade(sum(np.sin(2*np.pi*f*k*(1+.0004*k*k)*t)*np.exp(-t*(1.1+.8*k))/k**1.5 for k in range(1,7)),.004,.3)
def bass(m,d):t=T(d);f=hz(m);return fade(np.tanh(2*np.sin(2*np.pi*f*t))*np.exp(-t*2.5),.005,.04)
def pad(ms,d):t=T(d);return fade(sum(np.sin(2*np.pi*hz(m)*c*t+R.random()*6)/k for m in ms for c,k in((1,1),(1.004,1),(2.002,4),(.5,2.5)))/len(ms)/2.5,min(1,d/3),min(1.2,d/3))
def kick():t=T(.3);return np.sin(2*np.pi*(45*t+9*(1-np.exp(-t*28))))*np.exp(-t*11)
def snare():t=T(.2);return band(.2,1200,7000)*np.exp(-t*22)+.5*np.sin(2*np.pi*190*t)*np.exp(-t*25)
def hat():return band(.06,7000,15000)*np.exp(-T(.06)*70)
def thud(f=90):t=T(.18);return np.sin(2*np.pi*f*t*(1+np.exp(-t*30)))*np.exp(-t*24)+.35*band(.18,200,2500)*np.exp(-t*60)
def boom():t=T(2.5);return np.sin(2*np.pi*(34*t+7*(1-np.exp(-t*9))))*np.exp(-t*1.9)+.25*band(2.5,30,400)*np.exp(-t*5)
def whoosh(d=.4):return band(d,500,4000)*np.sin(np.pi*np.linspace(0,1,int(d*SR)))**2
def whistle(d):t=T(d);return fade(np.sin(2*np.pi*2900*t+3*np.sin(2*np.pi*34*t)),.01,.05)
def crack():
    x=np.zeros(int(.25*SR))
    for o,a in((0,1),(.018,.7),(.045,.45)):
        b=band(.06,900,8000)*np.exp(-T(.06)*90);add(x,b,o,a)
    return x
def crowd(a,b,g,lo=250,hi=1700,fi=.4,fo=.4):
    d=b-a;x=band(d,lo,hi)*(1+.35*np.interp(T(d),np.arange(0,d+1,.5),R.random(len(np.arange(0,d+1,.5)))));add(fx,fade(x,fi,fo),a,g)

from functools import lru_cache
pluck,piano,bass,kick,snare,hat=[lru_cache(None)(f) for f in(pluck,piano,bass,kick,snare,hat)]
TS=TL['shots'];st=lambda id:S[id]['start'];en=lambda id:S[id]['end'];mk=lambda id,m:st(id)+S[id]['marks'][m]
def ln(id,i=0):l=S[id]['lines'][i];return st(id)+l['t'],l['d']
duck=np.zeros(len(voice))
for s in TS:
    for l in s['lines']:
        a,sr=sf.read(f"voices/{l['f']}.wav");n=int(len(a)*SR/sr);a=np.interp(np.arange(n)*sr/SR,np.arange(len(a)),a)
        a*=.115/np.sqrt((a[np.abs(a)>.02]**2).mean())
        if l['who']=='comm':a=np.tanh(a*2.2)/1.7
        if l['who']=='brain':  # the machine: a short metallic echo and a slow buzz
            e=a.copy()
            for d,w in((.011,.5),(.023,.32)):k=int(d*SR);e[k:]+=a[:-k]*w
            a=1.05*e*(.78+.22*np.sign(np.sin(2*np.pi*62*np.arange(len(a))/SR)))
        t=s['start']+l['t'];add(voice,a,t);duck[int((t-.12)*SR):int((t+l['d']+.2)*SR)]=1
# ---------- background sound, joined across neighbouring shots
def runs(key):
    o=[]
    for s in TS:
        k=s.get(key,'none')
        if o and o[-1][0]==k:o[-1][2]=s['end']
        else:o.append([k,s['start'],s['end']])
    return o
AMB={'crowd':(.19,250,1700),'boo':(.17,110,420),'crowdlow':(.09,200,1300),'crowdfar':(.08,60,260),'muffled':(.15,50,220),'hush':(.035,80,400),'wind':(.08,60,500),'room':(.012,60,240),'night':(.02,60,240),'van':(.11,40,190),'rain':(.05,1500,9000),'birds':(.012,300,2500)}
for k,a,b in runs('amb'):
    if k in AMB:g,lo,hi=AMB[k];crowd(a,b,g,lo,hi,.25,.25)
    if k=='birds':
        t=a+.8
        while t<b-.6:
            f=2600+R.random()*1500
            for i in range(int(R.integers(2,5))):q=T(.09);add(fx,fade(np.sin(2*np.pi*(f*q+3500*q*q*(1 if i%2 else -1))),.02,.03),t+i*.13,.022)
            t+=1.6+R.random()*3
    if k=='beep':
        crowd(a,b,.01,60,240)
        t=a+.4
        while t<b-.2:add(fx,fade(np.sin(2*np.pi*980*T(.12)),.01,.04),t,.03);t+=1.45
    if k=='night':
        t=a+1
        while t<b-.6:
            for i in range(3):q=T(.05);add(fx,fade(np.sin(2*np.pi*4300*q),.01,.02),t+i*.08,.008)
            t+=2.3
    if k=='clap':
        d=b-a;x=np.zeros(int((d+1)*SR))
        for i in range(int(d*170)):add(x,band(.03,900,4500)*np.exp(-T(.03)*150),R.random()*d,.4+R.random()*.6)
        add(fx,fade(x[:int(d*SR)],1,1),a,.045)
def steps(id,rate,g=.16,a=0,b=None):
    t=st(id)+a
    while t<(b or en(id))-.05:add(fx,thud(70),t,g);t+=1/(2*rate)
CRACK=crack();BOOM=boom()
def cheer(t,d=2.2,g=.2):add(fx,fade(band(d,350,2600),.12,d*.7),t,g)
# ---------- effects, shot by shot
def meow(c,g=.16):q=T(.55);w=np.interp(q,[0,.12,.3,.55],[520,980,860,430]);p=np.cumsum(w)/SR*2*np.pi;add(fx,fade(np.tanh(1.5*(np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p))),.03,.12),c,g)
def clang(t,g=.5):q=T(.6);add(fx,sum(np.sin(2*np.pi*w*q)*np.exp(-q*(6+k*2)) for k,w in enumerate((410,623,987,1433)))*.3+.4*band(.6,1500,6000)*np.exp(-q*25),t,g)
def bonk(t,g=.7):q=T(.35);add(fx,np.sin(2*np.pi*(330*q-260*q*q))*np.exp(-q*11)+.4*np.sin(2*np.pi*720*q)*np.exp(-q*20),t,g*.6);add(fx,thud(140),t,g)
cut0=1e9;quiet_bass=[];pads=[];silence=[]
exec(open('fx.py').read())
# ---------- music
def groove(a,b,bpm,ch,g,style=1,oct=0):
    q=60/bpm;i=0;t=a
    while t<b-.05:
        root=ch[(i//8)%len(ch)];tri=(root,root+(3 if root%12 in(9,2,4,11) else 4),root+7);e=i%8;bar=i//8;full=bar>=2 or style>1
        if e in(0,3,6):add(mus,bass(root-24,round(q*.9,3)),t,.2*g)
        pat=((0,2,1,2,0,2,1,1),(0,1,2,1,0,1,2,2),(0,0,2,1,2,1,0,1))[(bar//4)%3]
        if style!=3 and not(bar%8==7 and e>3):add(mus,pluck(tri[pat[e]]+(12 if e%4 else 0)+oct),t,.17*g)
        if style==3 and e%2==0:add(mus,pluck(root-12),t,.2*g)
        if full:
            if e in(0,4) or(style>1 and e in(3,6)):add(mus,kick(),t,.5*g)
            if e in(2,6):add(mus,snare(),t,.2*g)
            add(mus,hat(),t,.07*g)
        t+=q/2;i+=1
def keys(a,b,ch,step,g):
    i=0
    while a+i*step<b-.5:
        r=ch[(i//4)%len(ch)];m=3 if r%12 in(9,2,4) else 4;n=[(r-12,r),(r+7,),(r+12+(m if (i//16)%2 else 0),),(r+7 if i%8<4 else r+14,)][i%4]
        for x in n:add(mus,piano(x),a+i*step,g*(1 if i%4==0 else .75))
        i+=1
PLAY=[[60,57,65,67],[60,65,57,67],[65,67,64,57]];SAD=[[57,53,48,55],[50,57,53,55],[53,48,57,55]];WARM=[[60,64,65,60],[65,60,62,67],[53,60,57,55]];cnt={}
def tine(m,d=1.1):t=T(d);f=hz(m);return fade((np.sin(2*np.pi*f*t)*np.exp(-t*4.5)+.35*np.sin(2*np.pi*f*2.01*t)*np.exp(-t*8)+.16*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*30)+.05*np.tanh(6*np.sin(2*np.pi*f*t))*np.exp(-t*7)),.002,.1)
tine=lru_cache(None)(tine)
def mbira(a,b,g=1):  # thumb piano: two interlocking lines in 12/8 over a four-part cycle, with a shaker
    q=.158;i=0;t=a;C4=[(48,55,60,64,67),(48,57,60,64,69),(53,57,60,65,69),(43,55,59,62,67)]
    while t<b-.1:
        c=C4[(i//12)%4];e=i%12;hi=i//48
        if e%3==0:add(mus,tine(c[(0,1,0,2)[e//3]]),t,.2*g)
        add(mus,tine(c[(4,2,3,4,3,2,4,3,2,3,4,2)[(e+(hi%2)*4)%12]]+(12 if e%2==hi%2 else 0)),t+.004*(e%2),(.13 if e%2 else .1)*g)
        if i>=24 and e%3!=1:add(mus,hat(),t,(.09 if e%3==0 else .04)*g)
        t+=q;i+=1
for k,a,b in runs('mood'):
    n=cnt.get(k,0);cnt[k]=n+1
    if k=='play':groove(a,b,112,PLAY[n%3],.75)
    elif k=='play2':groove(a,b,120,PLAY[(n+1)%3],.72,1,[0,-5,2][n%3]*0)
    elif k=='drive':groove(a,min(b,cut0) if a==0 else b,[132,138,144][n%3],[[57,53],[57,53,60,55],[50,53,57,55]][n%3],.62,2)
    elif k=='drive2':groove(a,b,124,[57,60,53,55],.6,2)
    elif k=='hype':groove(a,min(b,a+3.4) if a==st('title') else b,128,[60,67,57,65] if n<2 else [57,53],.68,2)
    elif k=='tense':
        add(mus,pad([45,52,57,58 if n%2 else 60],b-a),a,.22);t=a+.5
        while t<b-.6 and not any(p<b and a<q for p,q in quiet_bass):add(mus,bass(33,.6),t,.16);t+=1.2
    elif k=='sad':
        keys(a+.3,b,SAD[n%3],[.86,.92,.98][n%3],.13);add(mus,pad([45,52,57] if n%2 else [41,48,57],min(b-a,40)),a,.1)
    elif k=='mbira':mbira(a+.1,b)
    elif k=='warm':
        keys(a+.2,b,WARM[n%3],.62,.12);add(mus,pad([48,55,64],b-a),a,.12)
add(mus,pad([45,57,60,64],5.2),st('title'),.3)
for p,q in pads:add(mus,pad([50,57,64],q-p),p,.13)
for p,q in silence:mus[int(p*SR):int(q*SR)]=0
k=int(.08*SR);duck=np.interp(np.arange(len(duck)),np.arange(0,len(duck),k),[duck[i:i+k].mean() for i in range(0,len(duck),k)])
bed=fx*(1-.45*duck)+mus*(1-.5*duck);mix=np.tanh((voice*1.25+bed)[:N]*1.15);mix=fade(mix,0,.4);sf.write(sys.argv[1],mix*.95,SR)
rms=lambda a,d,x:float(20*np.log10(np.sqrt((x[int(a*SR):int((a+d)*SR)]**2).mean())+1e-9))
g=[(round(rms(s['start']+l['t'],l['d'],voice*1.25)-rms(s['start']+l['t'],l['d'],bed),1),l['f']) for s in TS for l in s['lines']]
print('peak',round(float(np.abs(mix).max()),2),'| voice above background, quietest margins (dB):',sorted(g)[:8])
