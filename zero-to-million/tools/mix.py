"""Music + sound effects (all synthesised here) + voices -> out/partN.wav. usage: mix.py PART"""
import json,sys,re,wave,numpy as np
P=sys.argv[1];SR=48000;D=json.load(open(f'out/part{P}.json'));FPS=24;N=int(sum(s['n'] for s in D['shots'])/FPS*SR)+SR
R=np.random.default_rng(7);T=lambda d:np.arange(int(d*SR))/SR;hz=lambda m:440*2**((m-69)/12)
def lp(x,c):  # FFT low-pass with soft edge
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(f/c)**4),len(x))
def pluck(m,d=.5,b=1):t=T(d);f=hz(m);return(np.sin(6.283*f*t)+.5*b*np.sin(12.566*f*t)*np.exp(-t*8)+.25*b*np.sin(18.85*f*t)*np.exp(-t*14))*np.exp(-t*6)*np.minimum(1,t*400)
def pad(m,d):t=T(d);f=hz(m);e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5);return sum(np.sin(6.283*f*k*t*(1+x)+x*900)/k**1.6 for k in(1,2,3) for x in(-.0025,.0025))*e*.5
def bass(m,d):t=T(d);f=hz(m);return np.tanh(1.6*(np.sin(6.283*f*t)+.35*np.sin(12.566*f*t)))*np.minimum(1,t*200)*np.exp(-t*2.2)*np.minimum(1,(d-t)*60)
def kick():t=T(.3);return np.sin(6.283*(48*t+9*(1-np.exp(-t*30))))*np.exp(-t*11)
def snare():t=T(.2);return(lp(R.normal(size=len(t)),7000)*.8+np.sin(1160*t)*.4)*np.exp(-t*20)
def hat():t=T(.05);x=R.normal(size=len(t));return(x-lp(x,6000))*np.exp(-t*80)
def add(b,x,at,g=1):
    i=int(at*SR)
    if i<0 or i>=len(b):return
    x=x[:len(b)-i];b[i:i+len(x)]+=x*g
MOOD={'chill':(98,[(60,64,67),(57,60,64),(65,69,72),(67,71,74)],'bounce'),'hero':(118,[(62,66,69),(69,73,76),(71,74,78),(67,71,74)],'drive'),
 'villain':(84,[(48,51,55),(48,51,56),(47,50,55),(46,50,53)],'stomp'),'sad':(66,[(57,60,64),(53,57,60),(60,64,67),(55,59,62)],'soft'),'mystery':(72,[(64,67,71),(60,64,69),(65,68,72),(63,67,71)],'bells')}
def loop(m):
    bpm,ch,st=MOOD[m];q=60/bpm;L=q*32;b=np.zeros(int((L+2)*SR))
    for bar in range(8):
        c=ch[bar%4];t0=bar*4*q
        for n in c:add(b,pad(n if st!='stomp' else n,4*q+.4),t0,{'bounce':.05,'drive':.07,'stomp':.1,'soft':.12,'bells':.1}[st])
        if st=='bounce':
            for k,(n,o) in enumerate([(0,0),(1,12),(2,0),(1,12),(0,12),(2,0),(1,0),(2,12)]):add(b,pluck(c[n]+o,.45),t0+k*q/2+(k%2)*q*.08,.16)
            for k in(0,1.5,2,3.5):add(b,bass(c[0]-24,q*.8),t0+k*q,.3)
            for k in range(4):add(b,kick() if k%2==0 else snare(),t0+k*q,.35 if k%2==0 else .13);add(b,hat(),t0+(k+.5)*q,.1)
        if st=='drive':
            mel=[2,1,2,0,1,2,1,0] if bar%2 else [0,1,2,1,2,2,1,2]
            for k in range(8):add(b,pluck(c[mel[k]]+12,.5,1.6),t0+k*q/2,.15);add(b,bass(c[0]-24,q*.45),t0+k*q/2,.26);add(b,hat(),t0+k*q/2,.12)
            for k in range(4):add(b,kick(),t0+k*q,.45)
            for k in(1,3):add(b,snare(),t0+k*q,.24)
        if st=='stomp':
            for k,n in enumerate([0,0,2,1,0,0,1,2]):add(b,bass(c[n]-12,q*.42),t0+k*q/2,.32)
            for k in(0,2):add(b,kick(),t0+k*q,.6)
            for k in(1,3):add(b,snare(),t0+k*q,.12);add(b,pluck(c[2]+12,.3),t0+k*q,.09)
        if st=='soft':
            for k,n in enumerate([0,2,1,2]):add(b,pluck(c[n]+12,1.4,.4),t0+k*q,.2)
        if st=='bells':
            for k,n in enumerate([2,0,1,2,1,0]):add(b,pluck(c[n]+24,1.6,1.8),t0+k*q*.667,.09)
            add(b,bass(c[0]-24,3*q),t0,.16)
    n=int(L*SR);b[:len(b)-n]+=b[n:];b=b[:n];return b/np.sqrt((b**2).mean())
def noise(d,c):return lp(R.normal(size=int(d*SR)),c)
def bell(f,d,k=4):t=T(d);return sum(np.sin(6.283*f*r*t)*a*np.exp(-t*k*r**.6) for r,a in((1,1),(2.0,.6),(2.76,.4),(5.4,.2)))
def many(n,fn,d):
    b=np.zeros(int(d*SR))
    for i in range(n):x=fn(i);add(b,x,R.random()*(d*.8))
    return b
def sfx(n):
    if n=='cash':
        b=np.zeros(int(1.1*SR));add(b,hat()*2+0,0,.6);add(b,bell(1980,.9,5),.06,.35);add(b,bell(2640,.9,5),.14,.35);return b
    if n=='coin':
        b=np.zeros(int(.8*SR));[add(b,bell(3100+i*170,.4,14),x,.45*.7**i) for i,x in enumerate((0,.16,.27,.34,.39))];return b
    if n in('ding','bell'):return bell(1318 if n=='ding' else 2093,1.4,4)*.35
    if n=='shimmer':
        b=np.zeros(int(2.2*SR));[add(b,bell(hz(76+[0,4,7,11,12,16,19,24][i]),1.2,4),i*.09,.13) for i in range(8)];return b
    if n=='boom':t=T(1.4);return np.tanh(2*np.sin(6.283*(38*t+7*(1-np.exp(-t*14)))))*np.exp(-t*3)*.8+np.pad(noise(.4,500),(0,len(t)-int(.4*SR)))*np.exp(-t*9)*2
    if n in('thud','clunk'):t=T(.4);return np.sin(6.283*(65*t+5*(1-np.exp(-t*40))))*np.exp(-t*14)*.9+noise(.4,1200)*np.exp(-t*40)*1.2
    if n=='pop':t=T(.12);return np.sin(6.283*(400*t+2600*t*t))*np.exp(-t*30)*.5
    if n=='whoosh':t=T(.7);return noise(.7,1600)*np.sin(np.pi*t/.7)**2*1.4
    if n=='scrub':t=T(1.6);x=noise(1.6,5000);return(x-lp(x,900))*np.clip(np.sin(t*20),0,1)*.35
    if n=='sizzle':t=T(3);x=noise(3,9000);return(x-lp(x,3000))*.12*np.minimum(1,(3-t))
    if n=='splash':t=T(1.3);return noise(1.3,3200)*np.exp(-t*3.2)*np.minimum(1,t*30)*1.1
    if n=='glass':return many(26,lambda i:bell(2500+R.random()*4500,.35,16)*.12,1)
    if n=='paper':t=T(.5);x=noise(.5,8000);return(x-lp(x,1500))*np.abs(np.sin(t*37))*np.exp(-t*4)*.35
    if n in('tick','clockstop'):t=T(.06);c=np.sin(6.283*2300*t)*np.exp(-t*110)*.5;b=np.zeros(SR);[add(b,c,x) for x in((0,.5) if n=='tick' else (0,.04,.09))];return b
    if n=='bong':return bell(147,3.5,.9)*.45
    if n=='thunder':t=T(3);return lp(noise(3,220)*np.exp(-t*1.4)*(1+.6*np.sin(t*23))*7,400)
    if n=='horn':t=T(1.3);return np.tanh(3*(np.sin(6.283*311*t)+np.sin(6.283*392*t)))*np.minimum(1,t*50)*np.minimum(1,(1.3-t)*20)*.22
    if n=='coo':t=T(.9);return np.sin(6.283*(430*t+4*np.sin(t*9)))*np.sin(np.pi*np.clip(t/.9,0,1))*(.6+.4*np.sin(t*150))*.35
    if n=='birds':return many(12,lambda i:(lambda t:np.sin(6.283*(3000+R.random()*900)*t+9*np.sin(t*70))*np.sin(np.pi*t/.14)*.09)(T(.14)),3.5)
    if n=='cheer':
        t=T(2.6);b=np.zeros(len(t))
        for i in range(34):
            f=180+R.random()*330;v=np.sign(np.sin(6.283*f*t+3*np.sin(t*(4+R.random()*4))))*np.exp(-((t-.5-R.random()*.9)/.7)**2);b+=v
        b=lp(b,1500);b=b-lp(b,350);return b/abs(b).max()*.3+noise(2.6,3000)*np.exp(-((t-1)/.8)**2)*.12
    raise SystemExit('no sfx '+n)
vo,mu,fx=np.zeros(N),np.zeros(N),np.zeros(N)
def rd(f):
    import soundfile as sf
    a,sr=sf.read(f);return np.interp(np.arange(0,len(a),sr/SR),np.arange(len(a)),a) if sr!=SR else a
t=0;seg=[];mood=None
for s in D['shots']:
    d=s['n']/FPS
    if s.get('music') and s['music']!=mood:mood=s['music'];seg.append([t,mood])
    for k in(s.get('sfx') or '').split():n,f=k.split('@');add(fx,sfx(n),t+float(f)*d,.5)
    if 'rain' in(s.get('fx') or ''):x=noise(d,5000);e=np.minimum(1,np.minimum(T(d)[:len(x)],d-T(d)[:len(x)])*8);add(fx,x*e,t,.13)
    for l in s['lines']:
        a=rd(f"out/voice/{l['id']}.wav");a=a[int(l['off']*SR):int((l['off']+l['dur'])*SR)];n=min(480,len(a)//4);a[:n]*=np.linspace(0,1,n);a[-n:]*=np.linspace(1,0,n)
        act=a[abs(a)>abs(a).max()*.08];a=a*(.115/np.sqrt((act**2).mean()));add(vo,a,t+l['t'])
    t+=d
seg.append([t,None]);cache={}
for (a,m),(b,_) in zip(seg,seg[1:]):
    if m=='none':continue
    x=cache.setdefault(m,None)
    if x is None:x=cache[m]=loop(m)
    n=int((b-a+.5)*SR);y=np.tile(x,n//len(x)+1)[:n].copy();k=int(.5*SR);y[:k]*=np.linspace(0,1,k);y[-k:]*=np.linspace(1,0,k);add(mu,y,a)
h=2400;e=np.sqrt(np.convolve(np.pad(vo**2,(0,h-N%h)).reshape(-1,h).mean(1),np.ones(9)/9,'same'));du=np.interp(np.arange(N),np.arange(len(e))*h,np.clip(e/.05,0,1))
out=vo+mu*(.062-.034*du)+fx*(.75-.3*du);k=int(.8*SR);e=int(t*SR);out=out[:e];out[-k:]*=np.linspace(1,0,k);out=np.tanh(out*1.25)*.86
w=wave.open(f'out/part{P}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());w.close();print('mixed',t,'peak',abs(out).max(),'voice rms',np.sqrt((vo**2).mean()))
