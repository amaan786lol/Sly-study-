# Episode 7 sound effects (run by ../wonderkid-ep1/audio.py)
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
def goal6(id,g=.32):h=mk(id,'shot');kicked(h,1);goalhit(h+.32,g)
def hum(t,d,g):q=T(d);add(fx,fade(band(d,60,300),.5,.8),t,g)
def ok(t,g=.06):
    for i,n in enumerate((67,72)):add(fx,piano(n),t+i*.12,g*2)
f=mk('cold7','freeze');kicked(mk('cold7','pass'),1);add(fx,BOOM,f,.5);add(fx,whoosh(.4),f+.2,.25)
add(fx,BOOM,st('title7')+.3,.8);cheer(st('title7')+.2,3,.12)
for c in('ch1','ch2','ch3','ch4','ch5'):add(fx,BOOM,st(c)+.05,.4);add(fx,whoosh(.4),st(c),.15)
for i in range(5):add(fx,thud(160),mk('reply7','w2')+.7+i*.22,.3)
add(fx,thud(90),ln('reply7',3)[0]+1.3,.6)
add(fx,whoosh(.4),le('night7',2,.5),.15)
kicked(st('old61')+1.9,.8);cheer(st('old61')+2.2,2,.08)
for c in('g2','g3'):add(fx,thud(120),mk('old61',c),.5)
hum(st('bus7'),en('bus7')-st('bus7'),.12);k=mk('bus7','kick');kicked(k,.5);add(fx,thud(150),k+.35,.5);add(fx,thud(130),k+1.3,.2)
steps('fast7',2.6,.12,.2,mk('fast7','f2')-st('fast7'));h=mk('fast7','f2')+.75;add(fx,thud(80),h,1);add(fx,whoosh(.7),h,.3);add(fx,thud(90),h+1,.8)
a=mk('fast7','f3');p=(le('fast7',2,.7)-a)/14
for i in range(14):add(fx,thud(170),a+i*p+.05,.3);add(fx,band(.2,1500,6000)*np.exp(-T(.2)*14),a+i*p+.3,.06)
for c in('call7a','call7b','gogo7'):
    for i in(0,.14):add(fx,pluck(88,.4),st(c)+i,.12)
add(fx,whoosh(.9),le('table7',0,.35),.22);add(fx,thud(70),le('table7',0,.65),.7)
steps('zrun7',2.7,.3,0,en('zrun7')-st('zrun7')-.3)
p,h=mk('first7','pass'),mk('first7','goal');kicked(p,1);goal61=h+.25;kicked(goal61,1);goalhit(goal61+.32,.2)
add(fx,BOOM,st('paper7')+.1,.5);add(fx,band(.6,1500,5000)*.6,mk('paper7','arrow')+.3,.1)
for i,(m,) in enumerate([(st('prac7'),),(mk('prac7','d2'),),(mk('prac7','d3'),),(mk('prac7','d4'),)]):
    h=m+1.1 if i<3 else le('prac7',3,.42);kicked(h,1)
    if i==1:bonk(h+.75,.9)
    if i==3:add(fx,thud(150),h+.75,.6);ok(h+.85)
t=st('m71')
while t<en('m71')-1:kicked(t+.19,.8);add(fx,thud(200),t+.52,.6);cheer(t+.5,.8,.08);t+=1.05
goal6('m72',.22);goal6('m73',.4)
h=mk('m74','hit');add(fx,thud(80),h,1);bonk(h+.05,.5);add(fx,whoosh(.7),h,.3);add(fx,thud(90),h+.95,.8)
t=st('last7')
while t<mk('last7','pass')-.2:add(fx,thud(46),t,.4);add(fx,thud(42),t+.24,.25);t+=1.05
kicked(mk('last7','pass'),1.1);add(fx,thud(150),mk('last7','pass')+1.1,.7);kicked(mk('last7','back'),1.1);h=mk('last7','shot');kicked(h,1.2);goalhit(h+.32,.5);applause(h+.6,en('last7'),.05)
cheer(st('liked7'),4,.13)
steps('grass7',1.1,.12,0,2.4)
t=st('tues7');steps('tues7',2.2,.14,.1,ln('tues7',0)[0]+ln('tues7',0)[1]-t)
for c,per,a in(('tues7',1.6,ln('tues7',1)[0]-.2),('twelve7',1.9,st('twelve7'))):
    n=int((a-st(c))/per)+1
    while st(c)+n*per+.45*per<en(c)-.2:add(fx,thud(150),st(c)+(n+.45)*per,.35);add(fx,thud(110),st(c)+(n+1)*per,.2);n+=1
m=mk('shirt7','open');add(fx,band(.4,1500,9000)*np.exp(-T(.4)*7),m,.3)
for i,n in enumerate((60,64,67,72,76)):add(fx,piano(n),m+.2+i*.1,.16)
ok(ln('shirt7',1)[0]+.35,.08)
for i in range(4):add(fx,pluck(84,.5),ln('hook7',0)[0]+ln('hook7',0)[1]*.6+i*.16,.14)
add(fx,BOOM,st('title'),.9);cheer(st('title')+.2,4,.12)
quiet_bass=[(st('hook7'),en('hook7'))];pads=[(st('last7'),mk('last7','pass')),(st('grass7'),en('grass7'))]
