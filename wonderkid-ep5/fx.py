# Episode 5 sound effects (run by ../wonderkid-ep1/audio.py)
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
def birdsup(t):
    for i in range(26):add(fx,band(.07,500,3000)*np.exp(-T(.07)*40),t+i*.06+R.random()*.05,.16*(1-i/34))
add(fx,pluck(76,1),st('zim')+.3,.2);add(fx,pluck(79,1),st('zim')+.45,.2);add(fx,whoosh(.4),ln('zim',1)[0]-.2,.25)
add(fx,BOOM,st('title5')+.3,.8);cheer(st('title5')+.2,3,.12)
for c in('ch1','ch2','ch3','ch4','ch6'):add(fx,BOOM,st(c)+.05,.4);add(fx,whoosh(.4),st(c),.15)
for m in('r1','r2','r3','r4'):add(fx,thud(90),mk('rules',m),.7)
add(fx,whoosh(.3),le('gerwalkout',0,.8),.12);steps('gerwalkout',.75,.12,ln('gerwalkout',1)[0]+.4-st('gerwalkout'))
add(fx,fade(band(3,600,3000)*(.5+.5*np.sin(2*np.pi*1.1*T(3))),.2,.3),st('paint')+.5,.07);add(fx,BOOM,le('paint',1,.42),.3)
add(fx,thud(110),le('prices',0,.72),.6);add(fx,thud(110),le('prices',1,.72),.6)
z=T(3);add(fx,fade(np.tanh(2*np.sin(2*np.pi*(190+12*np.sin(z*9))*z)),.4,.4)*.5,ln('prices',2)[0],.045)
for i in range(7):q=T(.35);add(fx,fade(np.sin(2*np.pi*(330+25*np.sin(q*40))*q),.05,.1),ln('pigeons',1)[0]+i*.62+R.random()*.2,.05)
add(fx,whistle(.5),le('nopass',0,.62),.12)
add(fx,BOOM,mk('plan','sign'),.7)
def hen(t):
    for i in range(3):q=T(.09);add(fx,fade(np.tanh(2*np.sin(2*np.pi*(620+900*q)*q)),.01,.03),t+i*.16,.05)
hen(st('plastic2')+.6);hen(st('plastic2')+4)
for c in('gogo1','gogo4','gogo5'):
    for i in(0,.14):add(fx,pluck(88,.4),st(c)+i,.12)
l,d=ln('gogo2',1)
for f in(0,.45,.68):knock(l+d*f,.35)
for m in('w1','w2','w3'):pen(mk('paper5',m),.8,.12)
knock(ln('doors',1)[0]-.35);knock(mk('doors','d2'));knock(mk('doors','d3'))
k=mk('brickdoor','knock');add(fx,thud(150),k,1);clang(k+.95,.5);add(fx,BOOM,k+.95,.6)
for c,f in(('count1',.7),('count2',.7),('count3',.7),('count4',.8)):ticks(st(c)+.2,le(c,0,f),.05);ding(le(c,0,f),.1)
steps('ward5',.8,.1,0,ln('ward5',2)[0]-st('ward5'));pen(ln('photo61',2)[0],1.2,.08)
for m in('rip','rip2','rip3'):rip(mk('tear',m),.5)
add(fx,BOOM,mk('tear','rip3'),.5)
for i in range(9):add(fx,band(.28,1500,8000)*np.linspace(.3,1,int(.28*SR)),st('tape')+.8+i*1.35,.05)
meow(st('tape2')+3.1,.05)
g0=mk('zimnames','go');t=st('zimnames')+.6
while t<en('zimnames')-.3:buzz(t,.06);t+=.5 if t>g0 else .9
for f in(.08,.34,.56,.7,.82):add(fx,thud(120),le('zimnames',1,f),.4)
q=T(3);add(fx,fade(band(3,50,240)+.3*np.sin(2*np.pi*52*q),.5,.8),le('gogodoors',1,.55),.2)
w=mk('mysign','write');pen(w,1.9,.14);c=ln('mysign',2)[0]
for i,m in enumerate((60,64,67,72,76)):add(fx,piano(m),c+i*.1,.12)
cheer(c+.9,3,.12)
q=T(3.2);add(fx,fade(band(3.2,40,200)+.4*np.sin(2*np.pi*42*q),.5,.8),st('digger')+.1,.17);clang(st('digger')+2,.15);meow(mk('digger','cat')+.1,.14)
crowd(ln('march',0)[0]+1,en('march'),.18,200,1500,4,.3);steps('march',1.1,.16,ln('march',1)[0]-st('march'))
for i in range(5):add(fx,thud(200),le('ninety',1,.55)+i*.12,.25)
m=mk('slabopen','gate');add(fx,BOOM,m,.6);clang(m,.8);cheer(m+.8,3,.16)
cheer(st('fullhouse')+.1,5,.25)
for i,f in((0,.72),(1,.16)):h=le('ex1',i,f);kicked(h,1);goalhit(h+.34,.1)
steps('ex1',2.8,.1,0,1.4)
h=mk('slabgoal','head');steps('slabgoal',1.6,.28,0,h-.5-st('slabgoal'));bonk(h,1);goalhit(h+.32,.34)
steps('double',2.4,.12,0,mk('double','shot')-st('double'));add(fx,BOOM,le('double',1,.85),.4);h=mk('double','shot');kicked(h,1);goalhit(h+.32,.34)
steps('rain5',2.8,.16,ln('rain5',2)[0]-st('rain5'))
h=mk('fall5','hit');add(fx,band(.5,300,3500)*np.linspace(0,1,int(.5*SR))**3,h-.5,.25);add(fx,thud(80),h,1);add(fx,BOOM,h,.7);silence.append((h,en('fall5')))
t=st('hush5')
while t<en('hush5')-.4:add(fx,thud(46),t,.35);add(fx,thud(42),t+.24,.22);t+=1.15
add(fx,whistle(.9),st('pengiven')+.05,.14);cheer(st('pengiven')+.8,3,.2)
t=st('thepen')
while t<mk('thepen','run'):add(fx,thud(46),t,.42);add(fx,thud(42),t+.24,.26);t+=1.05
steps('thepen',1.5,.25,mk('thepen','run')-st('thepen'),mk('thepen','kick')-st('thepen')-.1)
h=mk('thepen','kick');kicked(h,1.2);add(fx,band(.8,300,3500)*np.linspace(0,1,int(.8*SR))**3,h+.05,.2);h=mk('thepen','in');add(fx,thud(150),h,1);cheer(h+.02,4.5,.55);applause(h+.3,en('thepen'),.05)
cheer(st('bedlam'),5,.28);applause(st('bedlam'),ln('bedlam',2)[0],.05);birdsup(ln('bedlam',2)[0]+1)
cheer(st('gogojump'),3,.2);hen(st('gogojump')+.5)
u=mk('vote2','up');add(fx,whoosh(1.2),u-.1,.3);cheer(u+.2,3.5,.2)
t=le('vote3',0)+.3
for i in range(2):add(fx,thud(420),t+i*.7,.12)
add(fx,pluck(60,.6),mk('vote3','one')+.1,.25);cheer(le('foursec',2)+.2,3,.22)
q=T(3);add(fx,fade(band(3,50,240),.3,1),mk('lostall','car'),.25);add(fx,fade(band(2.5,60,300),.3,1),mk('lostall','house')+.9,.25);steps('lostall',1,.14,mk('lostall','chair')+.8-st('lostall'))
t=st('nophone')+.9
while t<ln('nophone',1)[0]-.5:
    q=T(.45);add(fx,fade(np.sin(2*np.pi*425*q)+np.sin(2*np.pi*450*q),.02,.05),t,.035);t+=1.3
steps('homeless',.9,.12,0,2.5)
add(fx,whoosh(.4),le('hatback',1)+.5,.15);knock(le('hatback',0)-.2,.5,3)
i=mk('yellow','badge')+.7;ding(i,.16);cheer(i+.7,2.5,.1)
add(fx,thud(90),mk('plaque','show'),.6)
for i in range(5):add(fx,pluck((72,74,76,79,84)[i],.8),le('ages',4,.45)+i*.12,.14)
pen(mk('ballgive','names')-.9,.9,.08);pen(le('ballgive',1,.36),.9,.1);pen(le('ballgive',1)+.3,.9,.14)
k=mk('again','kick');kicked(k,1);add(fx,thud(160),k+.28,.8);meow(k+.62,.16);add(fx,thud(150),k+1.25,.7);ding(k+1.27,.16)
add(fx,BOOM,le('gogo5',3)+.1,.5);add(fx,BOOM,mk('fixture','show'),1);cheer(mk('fixture','show')+.3,3,.14)
add(fx,BOOM,st('title'),.9);cheer(st('title')+.2,5,.14)
quiet_bass=[(st('fixture'),en('fixture'))];pads=[(st('hush5'),en('hush5')),(st('mysign'),mk('mysign','write')),(st('thepen')+4,mk('thepen','run')),(st('called'),en('called'))]
