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
        t=s['start']+l['t'];add(voice,a,t);duck[int((t-.12)*SR):int((t+l['d']+.2)*SR)]=1
# ---------- background sound, joined across neighbouring shots
def runs(key):
    o=[]
    for s in TS:
        k=s.get(key,'none')
        if o and o[-1][0]==k:o[-1][2]=s['end']
        else:o.append([k,s['start'],s['end']])
    return o
AMB={'crowd':(.19,250,1700),'crowdlow':(.09,200,1300),'crowdfar':(.08,60,260),'muffled':(.15,50,220),'hush':(.035,80,400),'wind':(.08,60,500),'room':(.012,60,240),'night':(.02,60,240),'van':(.11,40,190),'rain':(.05,1500,9000),'birds':(.012,300,2500)}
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
f=mk('open','freeze');steps('open',2.5,.14,0,f);add(fx,BOOM,f,.5);q=T(1.1);add(fx,fade(np.sin(2*np.pi*np.cumsum(500+1500*np.abs(np.sin(q*22)))/SR)*.5+band(1.1,800,6000)*.4,.02,.05),mk('open','rewind'),.16)
def meow(c,g=.16):q=T(.55);w=np.interp(q,[0,.12,.3,.55],[520,980,860,430]);p=np.cumsum(w)/SR*2*np.pi;add(fx,fade(np.tanh(1.5*(np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p))),.03,.12),c,g)
def clang(t,g=.5):q=T(.6);add(fx,sum(np.sin(2*np.pi*w*q)*np.exp(-q*(6+k*2)) for k,w in enumerate((410,623,987,1433)))*.3+.4*band(.6,1500,6000)*np.exp(-q*25),t,g)
def bonk(t,g=.7):q=T(.35);add(fx,np.sin(2*np.pi*(330*q-260*q*q))*np.exp(-q*11)+.4*np.sin(2*np.pi*720*q)*np.exp(-q*20),t,g*.6);add(fx,thud(140),t,g)
l,d=ln('kick',1);k=mk('kick','kick');add(fx,thud(110),k,.7);add(fx,thud(150),l+d*.2,.6);clang(l+d*.42);meow(l+d*.86);add(fx,thud(110),mk('kick','shot'),.6);add(fx,thud(160),mk('kick','shot')+.45,.7)
F=mk('saves','face');t=st('saves')
while t<F-1.2:add(fx,thud(110),t+.36,.45);add(fx,thud(160),t+.83,.35);t+=1.15
add(fx,thud(110),F-.35,.6);bonk(F)
for x in(1.05,2.6,4.3,5.7,7.2,8.7):
    if x<en('park')-st('park')-.5:add(fx,whoosh(),st('park')+x-.2,.25);add(fx,thud(60),st('park')+x+.32,.5)
for i in range(5):q=mk('fivefour','go')+.3+.4*(i+1);add(fx,pluck(72+2*i,.4),q,.35);add(fx,thud(120),q,.4)
cheer(mk('fivefour','go')+2.3,2.4,.1)
a0=st('practice');dy=mk('practice','day')
crowd(a0,mk('practice','dark'),.06,1500,9000,.1,.1);crowd(mk('practice','snow'),dy,.04,100,700,.2,.2)
t=0
while a0+t<en('practice')-.6:
    p=1.1 if a0+t<dy else .85
    if not mk('practice','snow')+1.1<a0+t<dy:add(fx,thud(110),a0+t+.14*p,.4);add(fx,thud(160),a0+t+.5*p,.3)
    t+=p
for i in range(int((en('scoutwide')-st('scoutwide'))*2.2)):add(fx,thud(120),st('scoutwide')+i/2.2,.3)
q=mk('scoutface','drop')+.42;add(fx,thud(200),q,.4);add(fx,band(.35,900,6000)*np.exp(-T(.35)*12),q,.3)
l,d=ln('trialrun');
for x in(.18,.55,.92):add(fx,whoosh(),l+d*x-.2,.3);add(fx,thud(60),l+d*x+.35,.45)
l,d=ln('trialrun',1);add(fx,whoosh(),l+d*.55-.2,.3);add(fx,thud(60),l+d*.55+.35,.45);steps('trialrun',2.6,.12)
q=mk('bigsave','dive');add(fx,thud(110),q-1.5,.7);add(fx,whoosh(1.1),q-1.2,.3);add(fx,thud(190),q,.7);l,d=ln('nutmeg');add(fx,thud(90),l+d*.35,.4)
add(fx,band(.5,2500,8000)*np.linspace(.4,1,int(.5*SR)),mk('list','mine'),.05)
steps('acad',2.4,.12);steps('dawnrun',2.35,.2);steps('infront',2.45,.14);steps('walkout',.95,.14);steps('stretcher',.8,.12)
l,d=ln('debut',1);add(fx,whoosh(),l+.2,.2);add(fx,thud(60),l+.5,.8);q=mk('debut','hit');add(fx,thud(110),q,.9);cheer(q+.4,3,.3)
w=mk('papers','word');p0=st('papers')
for x in(p0+.15,p0+(w-p0)*.55,w-.35):add(fx,whoosh(.35),x,.3);add(fx,thud(80),x+.33,.7)
l,d=ln('stats');add(fx,thud(90),l+.1,.5);add(fx,thud(90),l+d*.5+.1,.5)
bonk(en('shades')-.95);steps('shades',1.05,.12,0,en('shades')-1)
q=mk('redtown','brick')-.15;add(fx,BOOM[:int(1.1*SR)]*np.linspace(1,0,int(1.1*SR)),q,.4);l,d=ln('passport');add(fx,thud(85),l+d+.2,.9)
add(fx,whoosh(.5),mk('reveal','turn'),.18);n=(en('miloclimb')-st('miloclimb'))/6
for i in range(6):add(fx,whoosh(),st('miloclimb')+i*n+.15*n,.2);add(fx,thud(190),st('miloclimb')+(i+.5)*n,.5)
q=st('redgoal')+.55;add(fx,thud(110),q,.9);cheer(q+.35,2.6,.24);q=mk('longshot','hit');add(fx,thud(110),q,.95);add(fx,whoosh(.7),q,.35);add(fx,thud(190),q+.72,.8);cheer(q+.75,1.6,.2)
q=st('equal')+1.25;add(fx,thud(150),q,.8);cheer(q+.25,3.4,.34)
l,d=ln('final',1)
for x in(.13,.38):add(fx,whoosh(.45),l+d*x-.2,.45)
steps('final',2.6,.14);cheer(en('final')-2,2,.16)
h=mk('tackle','hit');t=st('eyes')+.15
while t<h-.3:add(fx,kick(),t,.55);add(fx,kick(),t+.2,.35);t+=.8
add(fx,thud(110),ln('eyes')[0]+.05,.7);add(fx,band(1.6,300,3000)*np.linspace(0,1,int(1.6*SR))**3,h-1.6,.3);add(fx,CRACK,h,.9);add(fx,BOOM,h,.95);q=T(4);add(fx,fade(np.sin(2*np.pi*3150*q),.3,2.5),h+.3,.018)
add(fx,whistle(.8),st('quiet')+.1,.05)
q=np.arange(int((en('ambulance')-st('ambulance'))*SR))/SR;add(fx,fade(np.sin(2*np.pi*(np.where((q%1.2)<.6,660,880))*q),1,1),st('ambulance'),.012)
l,d=ln('calendar')
for x in np.linspace(l+.7,ln('calendar',1)[0]+2,40):add(fx,band(.03,2000,7000)*np.exp(-T(.03)*120),x,.09)
t=st('phone')
while t<mk('phone','stop')-.15:q=T(.16);add(fx,fade(np.sin(2*np.pi*155*q)+.4*np.sin(2*np.pi*310*q),.01,.03),t,.12);add(fx,pluck(88,.2),t,.1);t+=.45
q=mk('foot','push');add(fx,thud(100),q,.35);add(fx,fade(band(1.4,60,400),.1,1),q,.1)
add(fx,thud(70),st('door')+.1,.3);q=T(1);add(fx,fade(np.sin(2*np.pi*np.cumsum(300+90*np.sin(q*9)+120*q)/SR)*band(1,200,2500),.2,.3),st('milodoor')+.15,.16)
l,d=ln('milolast');add(fx,band(1.0,400,5000)*np.linspace(0,1,SR)**3,l+d-.6,.25);add(fx,BOOM,st('title'),.95);cheer(st('title'),4,.12)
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
for k,a,b in runs('mood'):
    n=cnt.get(k,0);cnt[k]=n+1
    if k=='play':groove(a,b,112,PLAY[n%3],.75)
    elif k=='play2':groove(a,b,120,PLAY[(n+1)%3],.72,1,[0,-5,2][n%3]*0)
    elif k=='drive':groove(a,min(b,f) if a==0 else b,[132,138,144][n%3],[[57,53],[57,53,60,55],[50,53,57,55]][n%3],.62,2)
    elif k=='drive2':groove(a,b,124,[57,60,53,55],.6,2)
    elif k=='hype':groove(a,min(b,a+3.4) if a==st('title') else b,128,[60,67,57,65] if n<2 else [57,53],.68,2)
    elif k=='tense':
        add(mus,pad([45,52,57,58 if n%2 else 60],b-a),a,.22);t=a+.5
        while t<b-.6 and not a<=st('eyes')<b:add(mus,bass(33,.6),t,.16);t+=1.2
    elif k=='sad':
        keys(a+.3,b,SAD[n%3],[.86,.92,.98][n%3],.13);add(mus,pad([45,52,57] if n%2 else [41,48,57],min(b-a,40)),a,.1)
    elif k=='warm':
        keys(a+.2,b,WARM[n%3],.62,.12);add(mus,pad([48,55,64],b-a),a,.12)
add(mus,pad([45,57,60,64],5.2),st('title'),.3);add(mus,pad([50,57,64],en('door')-st('ask')),st('ask'),.13)
mus[int(h*SR):int(st('quiet')*SR)]=0
k=int(.08*SR);duck=np.interp(np.arange(len(duck)),np.arange(0,len(duck),k),[duck[i:i+k].mean() for i in range(0,len(duck),k)])
bed=fx*(1-.45*duck)+mus*(1-.5*duck);mix=np.tanh((voice*1.25+bed)[:N]*1.15);mix=fade(mix,0,.4);sf.write(sys.argv[1],mix*.95,SR)
rms=lambda a,d,x:float(20*np.log10(np.sqrt((x[int(a*SR):int((a+d)*SR)]**2).mean())+1e-9))
g=[(round(rms(s['start']+l['t'],l['d'],voice*1.25)-rms(s['start']+l['t'],l['d'],bed),1),l['f']) for s in TS for l in s['lines']]
print('peak',round(float(np.abs(mix).max()),2),'| voice above background, quietest margins (dB):',sorted(g)[:8])
