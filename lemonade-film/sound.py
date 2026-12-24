"""Procedural music + sound effects (all synthesized here, nothing sampled)."""
import numpy as np
from scipy.signal import butter,sosfilt,lfilter
SR=48000; R=np.random.default_rng(4)
def filt(x,f,k): return sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
def T(d): return np.arange(int(d*SR))/SR
hz=lambda n:440*2**((n-69)/12)
_c={}
def pluck(n,d=1.1,br=.5):
    k=('p',n,d,br)
    if k not in _c:
        N=int(SR/hz(n)); L=int(d*SR); x=np.zeros(L); x[:N]=filt(R.uniform(-1,1,N),2500+4000*br,'low')
        a=np.zeros(N+2); a[0]=1; a[N]=-.4985; a[N+1]=-.4985; y=lfilter([1],a,x); _c[k]=y/np.abs(y).max()*np.minimum(1,(L-np.arange(L))/2000)
    return _c[k]
def marimba(n,d=.7):
    k=('m',n)
    if k not in _c: t=T(d);f=hz(n);_c[k]=(np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22))*np.minimum(1,t*600)
    return _c[k]
def keys(n,d=2.6):
    k=('k',n,d)
    if k not in _c: t=T(d);f=hz(n);_c[k]=sum(a*np.sin(2*np.pi*f*h*t)*np.exp(-t*q) for h,a,q in[(1,1,1.5),(2,.4,2.6),(3,.16,4),(4,.07,6)])*np.minimum(1,t*120)*np.minimum(1,(d-t)*8)
    return _c[k]
def bass(n,d=.5):
    k=('b',n,d)
    if k not in _c: t=T(d);f=hz(n);_c[k]=np.tanh(1.6*(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)))*np.exp(-t*3.2)*np.minimum(1,t*200)*np.minimum(1,(d-t)*30)
    return _c[k]
def pad(ns,d):
    t=T(d);y=np.zeros(len(t))
    for n in ns:
        for q in(-.06,.05): y+=np.sin(2*np.pi*hz(n+q)*t)+.3*np.sin(4*np.pi*hz(n+q)*t+1)
    return y/len(ns)/2*np.minimum(1,t/.7)*np.minimum(1,(d-t)/.7)
shak=filt(R.normal(size=int(.07*SR)),6000,'high')*np.exp(-T(.07)*60)
snap=filt(R.normal(size=int(.14*SR)),[1200,5200],'band')*np.exp(-T(.14)*38)
kick=np.sin(2*np.pi*(48*T(.24)+22*(1-np.exp(-T(.24)*28))/6))*np.exp(-T(.24)*14)
wood=np.sin(2*np.pi*820*T(.07))*np.exp(-T(.07)*70)
def put(b,x,t,g):
    i=int(t*SR)
    if i>=len(b): return
    e=min(len(b),i+len(x)); b[i:e]+=x[:e-i]*g
# chords as midi triads
C=dict(C=(48,52,55),G=(43,47,50),Am=(45,48,52),F=(41,45,48),Dm=(50,53,57),Em=(40,43,47),E=(40,44,47),Bb=(46,50,53),Ab=(44,48,51),Cm=(48,51,55),Fm=(41,44,48),Gm=(43,46,50),A=(45,49,52))
MOOD=dict(play=(112,["C","Am","F","G"]),proud=(104,["C","G","Am","F"]),villain=(118,["Am","Am","F","E"]),sneaky=(96,["Am","Dm","Am","E"]),sad=(66,["Am","F","C","G"]),warm=(76,["F","C","Dm","Bb"]),tense=(126,["Cm","Ab","Fm","G"]),race=(140,["Am","F","C","G"]),mystery=(70,["Cm","Ab","Cm","Gm"]))
def music(mood,dur,seed=0):
    bpm,ch=MOOD[mood];b=60/bpm;r=np.random.default_rng(seed+11);y=np.zeros(int((dur+3)*SR));n=int(dur/(4*b))+1
    motif=[r.integers(0,4) for _ in range(16)];rest=[r.random()<.42 for _ in range(16)]
    for bar in range(n):
        c=C[ch[bar%4]];t0=bar*4*b;up=[x+12 for x in c]+[c[0]+24];full=bar%8>=4
        if mood in('play','proud','villain','race'):
            for i in range(8):
                if mood=='villain': put(y,pluck(up[[0,2,1,2,0,2,3,2][i]]-12,.35,.2),t0+i*b/2,.3)
                else: put(y,pluck(up[[0,1,2,3,2,1,2,1][i]]+(0),.9),t0+i*b/2,.26)
                put(y,shak,t0+i*b/2,.10 if i%2 else .05)
            for i in(0,2):put(y,bass(c[0]-12,b*.9),t0+i*b,.34);put(y,kick,t0+i*b,.38)
            for i in(1,3):put(y,snap,t0+i*b,.13)
            if mood=='race':
                for i in range(4):put(y,kick,t0+i*b,.25);put(y,bass(c[0]-12,b*.4),t0+(i+.5)*b,.25)
            for i in range(8):
                k=i+8*(bar%2)
                if not rest[k] and (full or mood!='play' or i%2==0): put(y,marimba(up[motif[k]]+12),t0+i*b/2,.20 if full else .12)
        elif mood in('sneaky','mystery'):
            for i in range(8):
                if mood=='sneaky' and i in(0,3,4,6): put(y,pluck(up[[0,0,0,1,2,0,1,0][i]]-12,.3,.1),t0+i*b/2,.4)
                if mood=='sneaky' and i in(2,5,7): put(y,wood,t0+i*b/2,.10)
                k=i+8*(bar%2)
                if not rest[k] and i%2: put(y,marimba(up[motif[k]]+12),t0+i*b/2,.13)
            put(y,bass(c[0]-12,b*1.6),t0,.3)
            if mood=='mystery': put(y,pad([c[0],c[1],c[2]],4*b+.7),t0,.22);put(y,keys(up[motif[bar%16]]+12),t0+b*2,.10)
        elif mood in('sad','warm'):
            put(y,pad([c[0],c[2],c[1]+12],4*b+.7),t0,.16)
            for i in range(8):
                if mood=='sad' and i%2 and i!=3: continue
                put(y,keys(up[[0,2,1,3,2,1,3,2][i]],2.2),t0+i*b/2,.17)
            if mood=='warm': put(y,bass(c[0]-12,b*1.8),t0,.18)
            if full:
                for i in(0,3,4,6):put(y,keys(up[motif[(i+bar*3)%16]]+12,2),t0+i*b/2,.09)
        elif mood=='tense':
            for i in range(16):put(y,pluck(c[0]-(0 if i%4 else 12)+(12 if i%8==6 else 0),.2,.25),t0+i*b/4,.24)
            for i in range(4):put(y,kick,t0+i*b,.32)
            put(y,pad([c[0],c[1],c[2]],4*b+.7),t0,.16)
    # small room
    w=y.copy()
    for d,g in((.031,.22),(.047,.18),(.083,.12),(.131,.08)): k=int(d*SR);w[k:]+=y[:-k]*g
    w=filt(w,60,'high')[:int(dur*SR)];return w/max(1e-6,np.sqrt((w**2).mean()))*.1
def bell(f,d=1.2,a=1): t=T(d);return a*sum(g*np.sin(2*np.pi*f*h*t)*np.exp(-t*q) for h,g,q in((1,1,3.5),(2.76,.5,6),(5.4,.25,10)))*np.minimum(1,t*900)
def sweep(d,f0,f1,shape):
    n=int(d*SR);x=R.normal(size=n);out=np.zeros(n);B=16;L=n//B
    for i in range(B):
        f=f0*(f1/f0)**(i/(B-1));seg=filt(x,[f*.6,min(f*1.7,20000)],'band');w=np.clip(1-abs(np.arange(n)-(i+.5)*L)/L,0,1);out+=seg*w
    return out*shape(np.linspace(0,1,n))
FX=dict(
 whoosh=sweep(.34,400,4200,lambda u:np.sin(np.pi*u)**2)*1.2,
 pop=np.sin(2*np.pi*np.cumsum(np.linspace(300,950,int(.08*SR)))/SR)*np.hanning(int(.08*SR)),
 ding=bell(1318),bell=np.concatenate([bell(1568,.25),bell(1244,1.2)])*.8,
 cash=np.concatenate([snap*.7,np.zeros(1500),bell(2093,.9)*.7]),
 thud=np.tanh(3*np.sin(2*np.pi*(46*T(.8)+30*(1-np.exp(-T(.8)*18))/18))*np.exp(-T(.8)*5.5)),
 click=np.concatenate([snap[:1500]*1.2,np.zeros(2500),snap[:1500]*.8]),
 boing=np.sin(2*np.pi*np.cumsum(260+130*np.sin(2*np.pi*13*T(.55))*np.exp(-T(.55)*4))/SR)*np.exp(-T(.55)*6),
 shred=filt(R.normal(size=int(1.3*SR)),[900,5000],'band')*(.6+.4*np.sign(np.sin(2*np.pi*62*T(1.3))))*np.minimum(1,T(1.3)*20)*np.minimum(1,(1.3-T(1.3))*5)*.8,
 riser=sweep(1.1,200,6000,lambda u:u**2.5)*.8,
 chime=sum(np.pad(bell(f,1.4,.5),(int(i*.09*SR),int((3-i)*.09*SR))) for i,f in enumerate((1047,1319,1568,2093))),
 fail=np.concatenate([keys(n,.32) for n in(64,63,62)]+[keys(61,1.1)])*.8,
 steps=np.concatenate([np.concatenate([kick[:4000]*.6,np.zeros(6000)]) for _ in range(9)]))
def rain(d): return filt(R.normal(size=int(d*SR)),[700,7000],'band')*.05
def cheer(d):
    y=sum(filt(R.normal(size=int(d*SR)),[f,f*1.35],'band')*(1+.6*np.sin(2*np.pi*(2.2+k)*T(d)+k)) for k,f in enumerate((480,760,1150,1700,2500)));t=T(d);return y*np.minimum(1,t*4)*np.minimum(1,(d-t)/.8)*.16
