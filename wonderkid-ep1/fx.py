# Episode 1 sound effects (run by audio.py)
f=mk('open','freeze');steps('open',2.5,.14,0,f);add(fx,BOOM,f,.5);q=T(1.1);add(fx,fade(np.sin(2*np.pi*np.cumsum(500+1500*np.abs(np.sin(q*22)))/SR)*.5+band(1.1,800,6000)*.4,.02,.05),mk('open','rewind'),.16)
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
cut0=f;quiet_bass=[(st('eyes'),en('eyes'))];pads=[(st('ask'),en('door'))];silence=[(h,st('quiet'))]
