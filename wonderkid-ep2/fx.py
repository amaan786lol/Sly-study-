# Episode 2 sound effects (run by ../wonderkid-ep1/audio.py)
def meow(c,g=.12):q=T(.55);w=np.interp(q,[0,.12,.3,.55],[520,900,800,460]);p=np.cumsum(w)/SR*2*np.pi;add(fx,fade(np.tanh(1.5*(np.sin(p)+.6*np.sin(2*p))),.03,.12),c,g)
def ding(t,g=.16):add(fx,pluck(84,.4),t,g);add(fx,pluck(91,.4),t+.09,g)
h=mk('recap2','hit');add(fx,band(1.4,300,3000)*np.linspace(0,1,int(1.4*SR))**3,h-1.4,.3);add(fx,CRACK,h,.9);add(fx,BOOM,h,.9)
add(fx,thud(90),st('recap1')+.3,.5)
d=mk('thesave','dive')-1;add(fx,thud(110),d-.8,.8);add(fx,whoosh(1.2),d,.3);add(fx,thud(190),d+1.05,.8);steps('thesave',1.9,.16,mk('thesave','run')-st('thesave')-.1)
steps('milogo',.75,.2);add(fx,BOOM,st('title2'),.9);cheer(st('title2'),3,.1)
meow(ln('home',1)[0]+ln('home',1)[1]+.1,.09)
f=mk('stairs','four')
for i in range(3):add(fx,thud(75),st('stairs')+.8+(f-.2-st('stairs')-.8)*(i+.35)/3,.6)
add(fx,thud(110),st('tv2')+1.1,.6);cheer(st('tv2')+1.5,2,.12)
for x in(.2,.9,1.7,2.6,3.6,4.8):ding(st('texts')+x,.1)
l,q=ln('texts',2);ding(l+q*.45,.16)
l,q=ln('thinleg',2);add(fx,pluck(79,.4),l+q*.45,.3)
t=st('cone')+.8
while t<mk('cone','there'):add(fx,thud(150),t,.16);add(fx,thud(80),t+.3,.12);t+=1.08
ding(mk('cone','there'),.2)
q=mk('rehab','fall');add(fx,whoosh(.35),q,.3);add(fx,thud(60),q+.32,.9)
def whirr(a,b,r):
    while a<b:add(fx,fade(band(.12,600,2600),.03,.06),a,.06);a+=r
whirr(mk('rehab','bike'),en('rehab')-.8,.22);whirr(st('bikes2'),en('bikes2')-.5,.17)
for a,b in((mk('rehab','bike'),en('rehab')),(st('bikes2'),en('bikes2'))):ding(a+(b-a)*.62,.22)
k=mk('sneak','kick');add(fx,thud(110),k,.7);add(fx,CRACK,k+.12,.12);add(fx,thud(55),mk('sneak','fall')+.33,.9)
q=T(4);add(fx,fade(np.sin(2*np.pi*26*q)*.5*band(4,60,500)+band(4,40,140)*(.5+.5*np.sign(np.sin(2*np.pi*24*q))),.5,.8),ln('catsit',1)[0],.07)
add(fx,whoosh(.6),mk('poster','down')+.2,.2);add(fx,thud(90),mk('poster','down')+1.3,.3)
for x in(.05,.55,1.05):add(fx,thud(48),mk('knock','bang')+x,1.1);add(fx,BOOM[:int(.5*SR)]*np.linspace(1,0,int(.5*SR)),mk('knock','bang')+x,.5)
q=T(.8);add(fx,fade(np.sin(2*np.pi*np.cumsum(300+90*np.sin(q*9)+120*q)/SR)*band(.8,200,2500),.2,.3),mk('knock','open'),.16)
steps('walkbrick',.85,.18);steps('walkhats',.95,.16,0,mk('walkhats','jog')-st('walkhats')+1.6);steps('walkhats',2.1,.18,mk('walkhats','jog')-st('walkhats')+1.6)
add(fx,whoosh(.25),mk('texts2','sent')-.35,.2);ding(mk('texts2','reply')-.2,.25)
add(fx,thud(110),mk('firstshot','kick'),.25);l,q=ln('firstshot',1);add(fx,whoosh(.6),l+.1,.25);add(fx,thud(60),l+.95,.6)
a0=st('practice2');dy=mk('practice2','day');crowd(a0,mk('practice2','dark'),.06,1500,9000,.1,.1);crowd(mk('practice2','snow'),dy,.04,100,700,.2,.2);t=0
while a0+t<en('practice2')-.6:
    p=1.1 if a0+t<dy else .85
    if not mk('practice2','snow')+1.1<a0+t<dy:add(fx,thud(110),a0+t+.14*p,.4);add(fx,thud(160),a0+t+.5*p,.3)
    t+=p
add(fx,pluck(88,1),st('peg')+.2,.16);steps('slowagain',2.4,.12);steps('zturn',2.6,.12)
l,d=ln('zturn')
for x in(.18,.55,.92):add(fx,whoosh(),l+d*x-.2,.3);add(fx,thud(60),l+d*x+.35,.45)
q=st('zgoal')+1;add(fx,thud(150),q,.8);cheer(q+.25,3,.3)
ding(st('subon')+.2,.25);cheer(st('subon')+.6,4,.12);a,b=mk('subon','clap'),en('subon');d=b-a;x=np.zeros(int((d+1)*SR));c=band(.03,900,4500)*np.exp(-T(.03)*150)
for i in range(int(d*170)):add(x,c,R.random()*d,.4+R.random()*.6)
add(fx,fade(x[:int(d*SR)],.5,1),a,.045)
steps('there',2.4,.16,0,mk('there','look')-st('there'));add(fx,BOOM,mk('there','look')+.05,.16)
t=mk('there','look')+.6
while t<mk('thepass','pass')-.3:add(fx,kick(),t,.5);add(fx,kick(),t+.2,.32);t+=.8
add(fx,pluck(76,1),mk('decide','see')+.3,.25);add(fx,pluck(83,1),mk('decide','see')+.5,.25)
p=mk('thepass','pass');add(fx,thud(110),p,.8);add(fx,whoosh(.9),p,.25);q=mk('thepass','shot');add(fx,thud(110),q,1);cheer(q+.35,4,.36);cheer(st('cheerup'),4,.16)
add(fx,band(.5,2500,8000)*np.linspace(.4,1,int(.5*SR)),mk('list2','mine'),.05)
l,d=ln('ring');t=l+d*.7
while t<mk('ring','answer')-.4:q=T(.45);add(fx,fade(np.sin(2*np.pi*155*q)+.4*np.sin(2*np.pi*310*q),.01,.03),t,.1);[add(fx,pluck(m,.2),t+i*.11,.14) for i,m in enumerate((81,85,88,85))];t+=.8
add(fx,BOOM,mk('offer','shock'),.7);add(fx,band(1.1,400,5000)*np.linspace(0,1,int(1.1*SR))**3,en('offer')-1.1,.25);add(fx,BOOM,st('title'),.95);cheer(st('title'),4,.12)
quiet_bass=[(mk('there','look'),st('thepass'))];pads=[(st('isaved'),en('isaved')),(st('ring'),en('ring'))];silence=[(h,st('recap4'))]
