# Episode 3 sound effects (run by ../wonderkid-ep1/audio.py)
def ding(t,g=.16):add(fx,pluck(84,.4),t,g);add(fx,pluck(91,.4),t+.09,g)
def boo(a,b,g=.1):
    # a crowd of low voices sliding down on "boo"
    t=a
    while t<b-.5:
        d=1.5+R.random();q=T(min(d,b-t));f=95+R.random()*95;p=np.cumsum(f*(1.12-.2*q/d))/SR*2*np.pi
        add(fx,fade(sum(np.sin(p*k+R.random()*6)*w for k,w in((1,1),(2,.7),(3,.3),(4,.1))),.25,.4),t,g*(.4+.6*R.random()));t+=.11
def kicked(t,g=.8):add(fx,thud(110),t,g);add(fx,whoosh(.4),t,.2)
z=mk('boo','freeze');boo(0,z,.028);add(fx,BOOM,z,.55);r=mk('boo','rewind');q=T(1.1);add(fx,fade(np.sin(2*np.pi*np.cumsum(700+900*q+260*np.sin(q*70))/SR)*.5+band(1.1,900,6000)*.6,.03,.05),r,.2)
add(fx,BOOM,st('title3')+.3,.8);cheer(st('title3')+.2,3,.12)
steps('walkoff',.95,.12);add(fx,thud(150),mk('benchpaint','show')+.4,.3);meow(ln('catback')[0]+ln('catback')[1]+.3,.09)
add(fx,BOOM,st('noblink')+.1,.3)
q=ln('noblink')[0]+ln('noblink')[1]
while q<en('noblink')-.1:add(fx,thud(420),q,.12);q+=.6
add(fx,pluck(88,1),st('eleven')+.2,.16);add(fx,BOOM,st('behindbrick'),.4);steps('behindbrick',1.8,.16,mk('behindbrick','turn')-st('behindbrick'))
u=mk('behindbrick','turn')+720/420;add(fx,thud(70),u,.9);add(fx,whoosh(.6),u,.3)
l,d=ln('wins')
for x in(.2,d*.4,d*.7):kicked(l+x,.7)
q=mk('wins','two');cheer(q,3.5,.22)
for i in range(6):add(fx,pluck(76+i*2,.4),q+.2+i/2.2,.2)
bonk(ln('tuesday',1)[0]-.15,.5)
l,d=ln('selfish',1);h=l+d*.86;steps('selfish',2.55,.18,0,h-.4-st('selfish'));kicked(h,1);cheer(h+.35,3,.3)
w=mk('paper3','word')-.7;add(fx,whoosh(.5),w,.35);add(fx,thud(70),w+.4,.9)
for i in range(6):add(fx,thud(130),st('paper3')+.6+i*(w-st('paper3')-.6)/7,.25)
add(fx,pluck(91,.8),st('shades3')+.8,.2)
for x in(.5,1.5,2.6,4,5.4):ding(st('missed')+x,.1)
steps('overhear',.9,.1,0,3);add(fx,BOOM,ln('overhear',3)[0]+ln('overhear',3)[1]+.1,.6)
t=st('face1')+.2
while t<en('face1')-.3:add(fx,kick(),t,.45);add(fx,kick(),t+.2,.28);t+=1
l=ln('slab',1)[0];add(fx,BOOM,l-.15,.22);add(fx,thud(50),l-.1,.8);add(fx,BOOM,en('slab')-1.15,.5)
l,d=ln('chatz')
for i in range(46):
    if i%8<6:add(fx,thud(420),l+d*(.35+.37*i/46),.045)
add(fx,whoosh(.25),mk('chatz','sent')-.35,.2)
steps('zcomes',1.3,.14,mk('zcomes','come')-st('zcomes'),mk('zcomes','come')-st('zcomes')+2)
steps('drill',2.2,.13)
boo(st('boo2'),en('boo2')-.3,.022);steps('boo2',.9,.1)
l,d=ln('zflying');steps('zflying',2.6,.14)
for x in(.36,.55):add(fx,whoosh(),l+d*x-.2,.3);add(fx,thud(60),l+d*x+.2,.4)
cheer(l+d*.6,3,.14)
steps('slabgoes',1.4,.3,0,mk('slabgoes','see')-st('slabgoes'));add(fx,BOOM,mk('slabgoes','see'),.13)
g=mk('sprint','go');steps('sprint',1.7,.16,0,g-st('sprint'));steps('sprint',3.1,.24,g-st('sprint'));add(fx,whoosh(1),g-.2,.3)
for id in('slabgoes','zeyes'):
    t=st(id)+.3
    while t<en(id)-.3:add(fx,kick(),t,.3);add(fx,kick(),t+.2,.2);t+=.75
a,h=mk('theinch','slide'),mk('theinch','hit');add(fx,band(1.6,300,3500)*np.linspace(0,1,int(1.6*SR))**3,h-1.6,.32);add(fx,thud(120),h,1.2);add(fx,whoosh(.9),h+.1,.35);add(fx,BOOM,h+.02,.35);add(fx,fade(band(1.5,200,1800),.05,1),h+.2,.13)
c=mk('theyclap','clap');fx[int(st('theyclap')*SR):int(c*SR)]*=.12;cheer(c+1,4,.12)
g=mk('gloves','drop');add(fx,thud(95),g+.42,.8);steps('gloves',1,.3,mk('gloves','two')-st('gloves')-.5,mk('gloves','two')-st('gloves'))
b=mk('gloves','blink');add(fx,pluck(96,.4),b+.6,.3);bonk(b+.72,.4)
add(fx,whoosh(.4),mk('zjoins','poster')-.05,.3);add(fx,pluck(76,1),mk('zjoins','poster')+.3,.25);add(fx,pluck(83,1),mk('zjoins','poster')+.5,.25)
for i in range(4):add(fx,pluck(72+(0,4,7,12)[i],.4),ln('count',i)[0]-.02,.18)
def bell(t,g=.22):q=T(.9);add(fx,sum(np.sin(2*np.pi*f*q)*w for f,w in((2093,1),(4190,.5),(5600,.25)))*np.exp(-q*7),t,g)
bell(mk('count','bell'));bell(mk('count','bell')+.28);bell(st('fifth')+.5,.14);add(fx,whoosh(.5),st('fifth')+1.05,.2);add(fx,pluck(84,.5),ln('fifth',1)[0]+.4,.2)
a,r=mk('draw','show'),mk('draw','red');t=st('draw')
while t<a:add(fx,thud(260+R.random()*160),t,.12);t+=.13
add(fx,thud(80),a+.1,.7);add(fx,thud(80),a+.5,.5);add(fx,BOOM,r,.95)
add(fx,BOOM,st('title')+.8,.9);cheer(st('title')+.8,4,.12)
# no music across the save and the hush after it
silence=[(a0,en('brickstands')) for a0 in[mk('theinch','hit')]]
