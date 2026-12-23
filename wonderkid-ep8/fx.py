# Episode 8 sound effects (run by ../wonderkid-ep1/audio.py); the helpers come from episode 7
_s=open('../wonderkid-ep7/fx.py').read();exec(_s[:_s.index("f=mk('cold7'")])
def rustle(t,g=.1):add(fx,fade(band(.35,2500,9000)*(R.random(int(.35*SR))>.3),.03,.1),t,g)
def tap(t,g=.12):add(fx,thud(420),t,g)
def heart(a,b):
    while a<b:add(fx,thud(46),a,.4);add(fx,thud(42),a+.24,.25);a+=1.05
def saves(a,b,lim):
    while a+.9<min(b,lim):kicked(a+.19,.7);add(fx,thud(200),a+.52,.55);cheer(a+.5,.8,.07);a+=1.05
f=mk('cold8','freeze');add(fx,BOOM,f,.5);add(fx,whoosh(.4),f+.2,.2);heart(mk('cold8','screen'),f-.3)
add(fx,BOOM,st('title8')+.3,.8);cheer(st('title8')+.2,3,.12)
for c in('ch1','ch2','ch3','ch4','ch5'):add(fx,BOOM,st(c)+.05,.4);add(fx,whoosh(.4),st(c),.15)
rustle(ln('crisps8',1)[0]+1.2);rustle(sum(ln('crisps8',3))-.1);rustle(sum(ln('crisps9',1)));rustle(le('second8',0,.75))
for c in('w1','w2','w3'):pen(mk('list8',c)+.1,.6)
for i in range(3):pen(mk('list8','w3')+.9+i*.25,.24,.14)
add(fx,whoosh(.25),mk('car8','duck'),.3);add(fx,thud(80),mk('car8','duck')+.2,.5)
k=mk('empty8','hit');kicked(k,.9);add(fx,thud(150),k+.32,.7);add(fx,thud(120),k+.9,.25)
k=mk('goalie8','g1');kicked(k-.1,.9);add(fx,whoosh(.4),k,.2);a=ln('goalie8',2)[0];kicked(a,.8);add(fx,thud(170),le('goalie8',2,.34),.5)
hum(mk('goalie8','g3'),en('goalie8')-mk('goalie8','g3'),.14)
k=le('face8',0,.3);kicked(k-.4,.9);bonk(k,1);cheer(k+.1,2.5,.14)
ok(st('wins8')+.1);ok(mk('wins8','r2'))
for i in range(5):add(fx,thud(130),mk('wins8','r3')+i*.22,.4)
for i in range(11):pen(mk('wins8','r4')+.2+i*.13,.09,.09)
for i in range(9):tap(st('phone8')+.8+i/2.2)
for a,b in((ln('type8',0)[0]+.4,mk('type8','t1')),(mk('type8','t1'),mk('type8','t2')),(mk('type8','t2'),mk('type8','t3')),(mk('type8','t3'),ln('type8',1)[0]+.6)):
    for i in range(int((b-a)*4.5)):tap(a+i*.11,.09)
    for i in range(int((b-a)*2.6)):tap(b-(b-a)*.22+i*.07,.06)
for c in('call8','gogo8'):
    for i in(0,.14):add(fx,pluck(88,.4),st(c)+i,.12)
saves(mk('thumb8','on'),en('thumb8'),1e9)
for c in('t2','t3'):add(fx,thud(90),mk('sums8',c),.6)
for c in('k1','k2'):k=mk('walls8',c);kicked(k,.55);add(fx,thud(150),k+.3,.5);add(fx,thud(110),k+.9,.2)
for i in(0,.4,.9,1.3):add(fx,pluck(76,.4),le('walls8',0,.75)+i,.07)
add(fx,whoosh(.6),st('two8'),.25);cheer(st('two8')+.2,3,.12)
goal6('k1',.2)
k=st('a1')+1.2;kicked(k,.9);goalhit(k+.32,.3);saves(le('a1',0,.5),en('a1'),1e9)
k=mk('k2','head');bonk(k,.9);goalhit(k+.35,.45)
goal6('k3',.5);a=ln('k3',1)[0]
for i,d in((0,.25),(.35,.25),(.7,.8)):add(fx,whistle(d),a+i-.2,.07)
heart(st('lip8')+.3,en('lip8')-.2);heart(st('pen8')+.1,mk('pen8','kick')-.3)
k=mk('pen8','kick');kicked(k,1.2);k=mk('pen8','save');add(fx,thud(200),k,1);add(fx,BOOM,k,.5);cheer(k+.05,5,.4);applause(k+1,en('pen8'),.05)
cheer(st('party8'),4,.14)
bell(sum(ln('tues8',0))+.1)
k=mk('door8','door');add(fx,thud(60),k-.1,.9);add(fx,fade(band(.8,200,900)*(.5+.5*np.sin(2*np.pi*13*T(.8))),.1,.2),k,.2);add(fx,BOOM,k+.5,.6)
add(fx,BOOM,st('title'),.9);cheer(st('title')+.2,4,.12)
quiet_bass=[(st('hook8'),en('door8'))];pads=[(st('lip8'),mk('pen8','kick'))]
