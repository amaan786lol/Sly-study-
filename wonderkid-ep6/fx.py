# Episode 6 sound effects (run by ../wonderkid-ep1/audio.py)
def ding(t,g=.16):add(fx,pluck(84,.4),t,g);add(fx,pluck(91,.4),t+.09,g)
def kicked(t,g=.8):add(fx,thud(110),t,g);add(fx,whoosh(.35),t,.18)
def goalhit(t,g=.24):add(fx,thud(150),t,.8);cheer(t+.05,3,g)
def le(id,i,f=1):a,d=ln(id,i);return a+d*f
def bell(t,g=.22):q=T(.9);add(fx,sum(np.sin(2*np.pi*f*q)*w for f,w in((2093,1),(4190,.5),(5600,.25)))*np.exp(-q*7),t,g)
def knock(t,g=.5,n=2):
    for i in range(n):add(fx,thud(240),t+i*.17,g);add(fx,band(.05,300,2500)*np.exp(-T(.05)*80),t+i*.17,g*.4)
def pen(t,d,g=.1):add(fx,fade(band(d,1800,7000)*(.5+.5*np.sin(2*np.pi*9*T(d))),.05,.05),t,g)
def rip(t,g=.4):q=T(.55);add(fx,band(.55,1200,9000)*(.4+.6*(R.random(len(q))>.4))*np.exp(-q*3.2)*np.minimum(1,q*25),t,g);add(fx,thud(90),t,.4)
def applause(a,b,g=.05):
    d=b-a;x=np.zeros(int((d+1)*SR));c=band(.03,900,4500)*np.exp(-T(.03)*150)
    for i in range(int(d*190)):add(x,c,R.random()*d,.4+R.random()*.6)
    add(fx,fade(x[:int(d*SR)],.5,.6),a,g)
def buzz(t,g=.1):q=T(.32);add(fx,fade(np.tanh(3*np.sin(2*np.pi*150*q)),.02,.05),t,g)
def ticks(a,b,g=.05):
    t=a
    while t<b:add(fx,pluck(90,.12),t,g);t+=.07
def heart(a,b,g=.36):
    t=a
    while t<b:add(fx,thud(46),t,g);add(fx,thud(42),t+.24,g*.62);t+=1.05
def goal6(id,g=.32):h=mk(id,'shot');kicked(h,1);goalhit(h+.32,g)
def hum(t,d,g):q=T(d);add(fx,fade(band(d,60,300),.5,.8),t,g)
f=mk('cold6','freeze');add(fx,BOOM,f,.5);add(fx,whoosh(.4),f+.2,.25)
add(fx,BOOM,st('title6')+.3,.8);cheer(st('title6')+.2,3,.12)
for c in('ch1','ch2','ch3','ch4','ch5'):add(fx,BOOM,st(c)+.05,.4);add(fx,whoosh(.4),st(c),.15)
hum(st('plane'),en('plane')-st('plane'),.12)
add(fx,whoosh(.4),mk('anthem1','cam'),.15);add(fx,BOOM,mk('anthem1','screen'),.5);cheer(mk('anthem1','screen')+2.5,2,.06)
add(fx,whistle(.5),st('eng1')+.05,.1);goal6('eng1',.26)
h=mk('eng2','hit');add(fx,thud(80),h,1);bonk(h+.05,.5);add(fx,whoosh(.7),h,.3);add(fx,thud(90),h+.95,.8);add(fx,whistle(.5),h+1.3,.1)
t=st('saves6')
while t<ln('saves6',1)[0]-.6:kicked(t+.17,.8);add(fx,thud(200),t+.51,.6);cheer(t+.5,.8,.08);t+=.92
add(fx,whistle(1.1),st('lost3')+.05,.12)
for c in('gogo1s','gogo2s'):
    for i in(0,.14):add(fx,pluck(88,.4),st(c)+i,.12)
steps('makeball',1.1,.12,0,le('makeball',0)-st('makeball'))
a,d=ln('makeball',0)
for i in range(9):add(fx,band(.16,1800,8000)*np.exp(-T(.16)*18),a+d*.75*(i+1)/9.9,.2)
t=st('sameball')
while t<en('sameball')-.5:add(fx,thud(130),t+.05,.35);t+=.78
goal6('bra1',.36)
h=le('bra2',0,.6);kicked(h-.55,1);bonk(h,1.1);cheer(h+.1,2.5,.2)
for m in(0,mk('results','r2')-st('results'),mk('results','r3')-st('results'),mk('results','r4')-st('results')):add(fx,thud(120),st('results')+m+.05,.6);cheer(st('results')+m+.1,1.2,.12)
P=(en('engwin')-st('engwin'))/5
for i in range(5):add(fx,thud(200),st('engwin')+P*(i+.42),.6);cheer(st('engwin')+P*(i+.42),1.2,.12)
knock(le('gogoarr',0,.75),.5,3)
goal6('semi',.42);applause(mk('semi','shot')+.6,en('semi'),.05)
add(fx,BOOM,mk('fixture6','show'),1);cheer(mk('fixture6','show')+.3,3,.14)
for m in('k1','k2'):k=mk('hotel',m);kicked(k,.8);add(fx,thud(150),k+.3,.8);add(fx,thud(130),k+.9,.3)
add(fx,whistle(.5),st('fin1')+.05,.1);goal6('fin1',.3)
h=mk('fin2','head');bonk(h,.8);goalhit(h+.3,.4)
for f in(.32,.55,.76):bonk(le('fin3',0,f),.9)
for f in(.44,.66):add(fx,thud(160),le('fin3',0,f),.6)
goalhit(le('fin3',0,.93)+.35,.3)
goal6('fin4',.42)
heart(st('caughtup'),en('caughtup'),.3);heart(st('thepost'),mk('thepost','run'),.42)
steps('thepost',1.6,.25,mk('thepost','run')-st('thepost'),mk('thepost','kick')-st('thepost')-.1)
k,p,i=mk('thepost','kick'),mk('thepost','post'),mk('thepost','in');kicked(k,1.2);clang(p,.9);add(fx,thud(190),p,.9);kicked(p+(i-p)*.55,1);add(fx,thud(150),i,1);cheer(i+.02,5,.5);applause(i+.4,en('thepost'),.05)
cheer(st('party6'),4,.13);cheer(st('home6'),4,.2);add(fx,whoosh(.9),le('home6',0,.72),.25)
steps('otherway',2.4,.16,le('otherway',0,.45)-st('otherway'))
m=mk('cup','lift');add(fx,BOOM,m,.6);cheer(m+.1,5,.45);applause(m+.3,en('cup'),.06)
for i,n in enumerate((60,64,67,72,76,79)):add(fx,piano(n),m+i*.09,.16)
hum(st('parade'),en('parade')-st('parade'),.08);cheer(st('parade')+.3,4,.16)
steps('letter6',2.2,.2,.2,ln('letter6',1)[0]-.3-st('letter6'));meow(st('letter6')+1.4,.05)
m=mk('letter6','open');add(fx,band(.4,1500,9000)*np.exp(-T(.4)*7),m,.3);add(fx,BOOM,m+.4,.6)
for n in('n1','n2','n3','n4'):add(fx,thud(100),mk('names6',n),.7)
add(fx,BOOM,st('title'),.9);cheer(st('title')+.2,4,.12)
quiet_bass=[(st('fixture6'),en('fixture6'))];pads=[(st('caughtup'),en('caughtup')),(st('thepost')+2,mk('thepost','run')),(st('names6'),en('names6'))]
