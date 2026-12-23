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
def at(id,m=0):return S[id]['start']+(S[id]['marks'][m] if m else 0)
end=lambda id:S[id]['end']
def ln(id):
    for s in TL['shots']:
        if id in s['lines']:l=s['lines'][id];return s['start']+l['t'],l['d']
duck=np.zeros(len(voice))
for s in TL['shots']:
    for id,l in s['lines'].items():
        a,sr=sf.read(f'voices/{id}.wav');n=int(len(a)*SR/sr);a=np.interp(np.arange(n)*sr/SR,np.arange(len(a)),a)
        a*=.115/np.sqrt((a[np.abs(a)>.02]**2).mean())
        if l['who']=='comm':a=np.tanh(a*2.2)/1.7
        t=s['start']+l['t'];add(voice,a,t);duck[int((t-.12)*SR):int((t+l['d']+.2)*SR)]=1
# ---- effects
f=at('open','freeze');crowd(0,f,.2,fo=.05);crowd(at('open','rewind'),end('open'),.12)
for i in range(int(f/.2)):add(fx,thud(70),i*.2+.1,.16)
add(fx,boom(),f,.5);t=T(.9);add(fx,fade(np.sin(2*np.pi*np.cumsum(500+1500*np.abs(np.sin(t*22)))/SR)*.5+band(.9,800,6000)*.4,.02,.05),at('open','rewind'),.16)
l,d=ln('six');add(fx,thud(110),l+d*.32,.6);add(fx,thud(150),l+d*.62,.6)
tt=T(.6);add(fx,sum(np.sin(2*np.pi*q*tt)*np.exp(-tt*(6+k*2)) for k,q in enumerate((410,623,987,1433)))*.3+.4*band(.6,1500,6000)*np.exp(-tt*25),l+d*.72,.5)
c=l+d*.93;tt=T(.55);q=np.interp(tt,[0,.12,.3,.55],[520,980,860,430]);p=np.cumsum(q)/SR*2*np.pi;add(fx,fade(np.tanh(1.5*(np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p))),.03,.12),c,.16);add(fx,thud(),c,.4)
add(fx,thud(110),at('street','shot'),.6);add(fx,thud(160),at('street','shot')+.45,.7)
for x in(1.05,2.6,4.3,5.7):add(fx,whoosh(),at('park')+x-.2,.25);add(fx,thud(60),at('park')+x+.32,.5)
b=at('scoutwide')
for i in range(int((end('scoutwide')-b)*2.2)+1):add(fx,thud(120),b+i/2.2,.4) if b+i/2.2<end('scoutwide') else 0
add(fx,thud(200),at('scoutface','drop')+.42,.4);add(fx,band(.35,900,6000)*np.exp(-T(.35)*12),at('scoutface','drop')+.42,.3)
l,d=ln('sixt')
for x in(at('papers')+.15,l+d*.5,at('papers','word')-.35):add(fx,whoosh(.35),x,.3);add(fx,thud(80),x+.33,.7)
l,d=ln('stat')
for x in(0,.24):add(fx,thud(90),l+d*x+.1,.5)
crowd(at('stats'),end('stats'),.09)
crowd(at('tunnel'),end('tunnel'),.09,60,260)
crowd(at('final'),end('final'),.24,fi=.1,fo=.1);add(fx,fade(band(3,350,2400),2.4,.1),end('final')-3,.22)
l,d=ln('comm2')
for x in(.13,.38):add(fx,whoosh(.45),l+d*x-.2,.45)
for i in range(int((end('final')-at('final'))/.19)):add(fx,thud(70),at('final')+i*.19,.14)
crowd(at('eyes'),at('tackle','hit'),.16,50,220,.1,.05)
h=at('tackle','hit')
for i in range(6):
    x=at('eyes')+.15+i*.78
    if x<h-.3:add(fx,kick(),x,.6);add(fx,kick(),x+.2,.4)
x=band(1.6,300,3000)*np.linspace(0,1,int(1.6*SR))**3;add(fx,x,h-1.6,.3)
add(fx,crack(),h,.9);add(fx,boom(),h,.95)
tt=T(4);add(fx,fade(np.sin(2*np.pi*3150*tt),.3,2.5),h+.3,.018)
b=at('roll');add(fx,fade(band(2.6,60,500),.5,.3),b,.09)
add(fx,whistle(.8),at('quiet')+.1,.05);crowd(at('quiet'),end('quiet'),.05,80,400,.6,1)
for i in range(7):
    x=at('hospital')+.3+i*1.4
    if x<end('hospital')-.2:add(fx,fade(np.sin(2*np.pi*980*T(.12)),.01,.04),x,.045)
add(fx,fade(band(end('door')-at('night'),60,240),1,1),at('night'),.035)
add(fx,thud(70),at('door')+.1,.35);add(fx,boom(),at('shock')+.3,.6);x=band(1.1,400,5000)*np.linspace(0,1,int(1.1*SR))**3;add(fx,x,at('shock')+.4,.28)
add(fx,boom(),at('title'),.9);crowd(at('title'),end('title'),.12,fi=.05,fo=1.5)
# ---- music
def groove(a,b,bpm,chords,g,lead=True,drums=1):
    q=60/bpm;i=0;t=a
    while t<b-.05:
        root=chords[(i//8)%len(chords)];tri=(root,root+(3 if root%12 in(9,2,4) else 4),root+7);e=i%8
        if e in(0,3,6):add(mus,bass(root-24,q*.9),t,.2*g)
        if lead:add(mus,pluck(tri[(0,2,1,2,0,2,1,1)[e]]+(12 if e%4 else 0)),t,.17*g)
        if drums:
            if e in(0,4) or(drums>1 and e in(3,6)):add(mus,kick(),t,.5*g)
            if e in(2,6):add(mus,snare(),t,.2*g)
            add(mus,hat(),t,.07*g)
        t+=q/2;i+=1
groove(0,f,132,[57,53],.55,False,2)
groove(at('street'),at('scoutface'),116,[60,57,65,67],.8)
groove(at('scoutface','drop')+.4,at('papers','word')-.35,116,[60,57,65,67],.7)
groove(at('papers','word'),end('stats'),124,[60,67,57,65],1.,True,2)
b=at('tunnel');add(mus,pad([45,52,57,60],end('tunnel')-b),b,.32)
groove(at('final'),end('final'),144,[57,53,60,55],.75,True,2)
add(mus,pad([45,46,57],h-at('eyes')),at('eyes'),.3)
def keys(a,b,seq,step,g):
    i=0
    while a+i*step<b-.2:
        for m in seq[i%len(seq)]:add(mus,piano(m),a+i*step,g)
        i+=1
P=[(57,64),(72,),(71,),(64,),(53,60),(69,),(67,),(64,),(48,55),(67,),(64,),(62,),(55,59),(62,),(59,),(62,)]
keys(at('quiet')+.4,end('hospital'),P,.86,.13);keys(at('night')+.2,end('night'),P,.95,.15)
for a,b,c in((at('hospital'),end('hospital'),[53,57,60]),(at('night'),end('night'),[45,52,60]),(at('ask'),end('door'),[50,57,64])):add(mus,pad(c,b-a+.3),a,.2)
b=at('title');groove(b,b+3.2,132,[57,53],.8,True,2);add(mus,pad([45,57,60,64],4.4),b,.3)
k=int(.08*SR);duck=np.interp(np.arange(len(duck)),np.arange(0,len(duck),k),[duck[i:i+k].mean() for i in range(0,len(duck),k)])
mus[int(h*SR):int(at('quiet')*SR)]=0
mix=voice*1.25+fx*(1-.45*duck)+mus*(1-.5*duck)
mix=np.tanh(mix[:N]*1.15);mix=fade(mix,0,.4);sf.write(sys.argv[1],mix*.95,SR)
rms=lambda a,b,x:round(float(20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())+1e-9)),1)
print('peak',round(float(np.abs(mix).max()),2),'voice/bed dB per line:')
bed=fx*(1-.45*duck)+mus*(1-.5*duck)
print({i:(rms(ln(i)[0],sum(ln(i)),voice*1.25),rms(ln(i)[0],sum(ln(i)),bed)) for s in TL['shots'] for i in s['lines']})
