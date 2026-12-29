import sys,os,base64,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from PIL import Image,ImageFilter,ImageDraw
from concurrent.futures import ProcessPoolExecutor
OUT=sys.argv[1]
bm,ba=pack('base.pack');P0=ba['positions'].reshape(-1,3).astype(float);bones=bm['bones'];par={b['name']:b['parent'] for b in bones}
KEEP={'root':'hips','spine04':'spine','spine02':'chest','neck01':'neck','head':'head',
 **{f'{a}.{s}':f'{b}{s}' for s in'LR' for a,b in [('upperarm01','uarm'),('lowerarm01','farm'),('wrist','hand'),('metacarpal1','hand'),('upperleg01','thigh'),('lowerleg01','shin'),('foot','foot'),('clavicle','clav')]}}
ORDER=['hips','spine','chest','neck','head']+[x+s for s in'LR' for x in('clav','uarm','farm','hand','fing','thigh','shin','foot')]
PAR=dict(spine='hips',chest='spine',neck='chest',head='neck');
for s in'LR':PAR.update({f'clav{s}':'chest',f'uarm{s}':f'clav{s}',f'farm{s}':f'uarm{s}',f'hand{s}':f'farm{s}',f'fing{s}':f'hand{s}',f'thigh{s}':'hips',f'shin{s}':f'thigh{s}',f'foot{s}':f'shin{s}'})
def kept(n):
    q=n
    while q:
        if q.startswith('finger') and not q.startswith('finger1'):return 'fing'+q[-1]
        if q in KEEP:return KEEP[q]
        q=par.get(q)
    return 'hips'
names=bm.get('boneNames') or [b['name'] for b in bones]
bmap=np.array([ORDER.index(kept(n)) for n in names])
nv=len(P0);W0=np.zeros((nv,len(ORDER)))
for v in range(nv):
    a,b=ba['wOff'][v:v+2]
    np.add.at(W0[v],bmap[ba['wBone'][a:b]],ba['wVal'][a:b])
tm,ta=pack('targets.pack')
def target(name):
    o,n,s=tm['targets']['macrodetails/'+name];g=lambda k:ta[k][o:o+n]
    if 'xlo' in ta:
        d=np.stack([(g(c+'lo').astype(np.uint16)|(g(c+'hi').astype(np.uint16)<<8)).astype(np.int16) for c in'xyz'],1)
    elif 'delta' in ta:d=ta['delta'].reshape(-1,3)[o:o+n]
    else:raise Exception(list(ta))
    return g('idx').astype(int),d*s
def grid(verts,sizes,fv,fu,vmask=None):
    t=[];i=0;q=fv.reshape(-1,4);u=fu.reshape(-1,4)
    for a in((0,1,2),(0,2,3)):t.append(np.stack([q[:,a],u[:,a]],2))
    T=np.concatenate(t);T=T[(T[:,0,0]!=T[:,2,0])&(T[:,1,0]!=T[:,2,0])&(T[:,0,0]!=T[:,1,0])]
    return T
TX=A+'textures/'
def load(n,s,mode='RGB'):return Image.open(TX+n).convert(mode).resize((s,s),Image.LANCZOS)
def tint(im,c,k=1.0,gain=1.0): # recolour keeping light and dark
    a=np.asarray(im.convert('RGB')).astype(float)/255;l=a@[.3,.59,.11];l=l/max(.05,np.percentile(l,70))*.85
    c=np.array(c)/255;return Image.fromarray((np.clip((a*(1-k)+l[...,None]*c*k)*gain,0,1)*255).astype('u1'))
def character(spec):
    name=spec['n'];P=P0.copy();g=spec['g']
    def add(n,w):
        if w: i,d=target(n);P[i]+=d*w
    for r,w in spec['race'].items():add(f'{r}-{g}-young',w)
    mus={k:w for k,w in spec['mus'].items()};wei=spec['wei']
    for m,mw in mus.items():
        for w,ww in wei.items():
            add(f'universal-{g}-young-{m}muscle-{w}weight',mw*ww)
            h=spec.get('h',0);add(f'height/{g}-young-{m}muscle-{w}weight-{"max" if h>0 else "min"}height',abs(h)*mw*ww)
            add(f'proportions/{g}-young-{m}muscle-{w}weight-idealproportions',.6*mw*ww)
    # a few target points are corrupt: pull any body point that sits far from its neighbours back to them
    F=ba['faceVerts'].reshape(-1,4);F=F[(F<13380).all(1)]
    for _ in range(3):
        S=np.zeros_like(P);C=np.zeros(nv)
        for i in range(4):
            for j in(1,3):np.add.at(S,F[:,i],P[F[:,(i+j)%4]]);np.add.at(C,F[:,i],1)
        A_=S/np.maximum(C,1)[:,None];bad=(C>0)&(np.linalg.norm(P-A_,axis=1)>.9)
        if bad.any():print(name,'repaired',bad.sum());P[bad]=A_[bad]
    J={k:P[v].mean(0) for k,v in bm['joints'].items()}
    head={}
    for b in bones:
        k=KEEP.get(b['name'])
        if k and k not in head:head[k]=J[b['head']]
    for s in'LR':head['fing'+s]=np.mean([J[f'finger{i}-1.{s}____head'] for i in(2,3,4,5)],0)
    parts=[];size=1024
    delete=set();outs=spec['wear']
    prox=[]
    for f,slot in outs:
        m,a=pack('proxies/'+f+'.pack');prox.append((f,slot,m,a));delete|=set(a['deleteVerts'].tolist())
    def fit(m,a):
        sc=np.array([abs(P[x,i]-P[y,i])/d for i,(x,y,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
        r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3)
        return (P[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*sc,(W0[r]*w[...,None]).sum(1).clip(0),r
    dl=np.zeros(nv,bool);dl[list(delete)]=True
    if spec.get('low'):
        m,a=pack('proxies/'+('body_male1591' if g=='male' else 'body_female1605')+'.pack');V,WW,r=fit(m,a);T=grid(V,a['faceSizes'],a['faceVerts'],a['faceUVs']);dd=dl[r].all(1)
        T=T[~dd[T[:,:,0]].all(1)];parts.append((V,WW,T,a['uvs'].reshape(-1,2),'skin'))
    else:
        T=grid(P,None,ba['faceVerts'],ba['faceUVs']);T=T[(T[:,:,0]<13380).all(1)];T=T[~dl[T[:,:,0]].any(1)];parts.append((P,W0,T,ba['uvs'].reshape(-1,2),'skin'))
    for f,slot,m,a in prox:
        V,WW,r=fit(m,a);T=grid(V,a['faceSizes'],a['faceVerts'],a['faceUVs']);parts.append((V,WW,T,a['uvs'].reshape(-1,2),slot))
    # atlas slots: x,y,size in a 1024 sheet
    SL=dict(skin=(0,0,512),cloth=(512,0,512),hair=(0,512,512),shoes=(512,512,256),eyes=(768,512,128),brow=(896,512,128),lash=(768,640,128))
    atlas=Image.new('RGBA',(1024,1024),(0,0,0,0))
    for slot,im in spec['tex']().items():
        x,y,s=SL[slot];atlas.paste(im.convert('RGBA').resize((s,s),Image.LANCZOS),(x,y))
    oV=[];oN=[];oU=[];oW=[];oI=[];n0=0
    for V,WW,T,uv,slot in parts:
        fn=np.cross(V[T[:,1,0]]-V[T[:,0,0]],V[T[:,2,0]]-V[T[:,0,0]]);N=np.zeros_like(V)
        for k in range(3):np.add.at(N,T[:,k,0],fn)
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        key=T.reshape(-1,2);uq,inv=np.unique(key,axis=0,return_inverse=True);x,y,s=SL[slot]
        e=.5/s;u=np.clip(uv[uq[:,1]],e,1-e)
        oV.append(V[uq[:,0]]);oN.append(N[uq[:,0]]);oU.append(np.stack([(x+u[:,0]*s)/1024,(y+(1-u[:,1])*s)/1024],1));oW.append(WW[uq[:,0]]);oI.append(inv.reshape(-1)+n0);n0+=len(uq)
    V=np.concatenate(oV);N=np.concatenate(oN);U=np.concatenate(oU);WW=np.concatenate(oW);I=np.concatenate(oI)
    foot=V[:,1].min();V=(V-[0,foot,0])*.1;H={k:((v-[0,foot,0])*.1) for k,v in head.items()}
    top=np.argsort(-WW,1)[:,:4];w=np.take_along_axis(WW,top,1);w/=w.sum(1,keepdims=True)+1e-9;wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
    q=np.round(V*8000).astype('<i2')
    buf=b''.join([q.tobytes(),np.round(U*65535).astype('<u2').tobytes(),np.round(N*127).astype('i1').tobytes(),top.astype('u1').tobytes(),wq.astype('u1').tobytes()]);
    if len(buf)%4:buf+=b'\0'*(4-len(buf)%4)
    buf+=I.astype('<u4' if n0>65535 else '<u2').tobytes()
    atlas.save(f'{OUT}/{name}.webp',quality=84,method=6,alpha_quality=80)
    print(name,'verts',n0,'tris',len(I)//3,'h %.2f'%V[:,1].max(),'bytes',len(buf),os.path.getsize(f'{OUT}/{name}.webp'))
    return name,dict(v=n0,i=len(I),h=[[round(float(c),4) for c in H[b]] for b in ORDER],d=base64.b64encode(buf).decode())
def shirt(f,c,box=.44,jeans=None,sleeves=None): # plain shirt in a new colour, folds from the normal map
    im=load(f+'.jpg',1024);a=np.asarray(im).astype(float)/255;n=np.asarray(load(f+'_normal.jpg',1024)).astype(float)/255
    sh=np.clip(.82+(n[...,1]-.5)*.9+(n[...,0]-.5)*.5,.35,1.15);yy=np.arange(1024)/1024
    m=np.zeros((1024,1024),bool);m[:int(1024*box)]=True
    if sleeves:m[:,int(1024*sleeves):]=True
    noise=np.random.default_rng(3).normal(0,.018,(1024,1024));o=a.copy();col=np.array(c)/255
    o[m]=((sh+noise)[...,None]*col)[m]
    if jeans is not None:
        l=(a@[.3,.59,.11]);bg=(a.max(2)-a.min(2)<.06)&(l>.7);bg=np.asarray(Image.fromarray((bg*255).astype('u1')).filter(ImageFilter.MaxFilter(13)))>0;l=np.where(bg,.45,l);o[~m]=(np.clip(l*1.35,0,1)[...,None]*np.array(jeans)/255)[~m]
    return Image.fromarray((np.clip(o,0,1)*255).astype('u1'))
def hair(n,c):
    im=load('hair_'+n+'.png',512,'RGBA');r=tint(im.convert('RGB'),c,.92).point(lambda v:int(255*(1-np.exp(-v/255*1.15))/.9*.92) if v>0 else 0);a=im.getchannel('A').point(lambda v:min(255,int(v*1.5)));r.putalpha(a);return r
def brow(n,c):
    im=load(n+'.png',256,'RGBA');r=tint(im.convert('RGB'),c,.9);r.putalpha(im.getchannel('A'));return r
def rot(im,seed,cloth=False,amt=1.0): # dead skin and dirty, bloody clothes
    a=np.asarray(im.convert('RGB')).astype(float)/255;s=a.shape[0];r=np.random.default_rng(seed)
    def cl(k):
        z=Image.fromarray((r.random((k,k))*255).astype('u1')).resize((s,s),Image.BICUBIC);return np.asarray(z).astype(float)/255
    f=.5*cl(9)+.3*cl(24)+.2*cl(70);f=(f-f.min())/(f.max()-f.min())
    l=a@[.3,.59,.11]
    if cloth:a=a*.55+l[...,None]*.25;a*=(.55+.6*f)[...,None]
    else:
        a=l[...,None]*np.array([.92,1.0,.80])*.98*.72+a*.18;a*=(.72+.42*f)[...,None];v=np.exp(-((cl(30)-.5)/.035)**2)*.3;a=a*(1-v[...,None])+np.array([.22,.13,.2])*v[...,None]
    g=.34*cl(6)+.3*cl(26)+.2*cl(90)+.16*cl(260);b=np.clip((g-(.565 if cloth else .59))*14,0,1)*amt*(.65+.35*cl(60));a=a*(1-b[...,None]*.85)+np.array([.17,.028,.024])*b[...,None]*.85
    return Image.fromarray((np.clip(a,0,1)*255).astype('u1'))
skin=lambda n,k=None,g=1:(tint(load('skin_'+n+'.jpg',1024),k,.45) if k else load('skin_'+n+'.jpg',1024)).point(lambda v:min(255,int(v*g)))
eye=lambda c:load('eyes_'+c+'.png',256,'RGBA')
def dead_eye():
    im=eye('grey') if os.path.exists(TX+'eyes_grey.png') else eye('blue');a=np.asarray(im).copy().astype(float);a[...,:3]=a[...,:3]*.35+np.array([200,205,150])*.6;return Image.fromarray(a.clip(0,255).astype('u1'),'RGBA')
sho=lambda n,c=None:(tint(load(f'outfit_{n}.jpg',512),c,.8) if c else load(f'outfit_{n}.jpg',512))
std=lambda o,s,h:[('outfit_'+o,'cloth'),('shoes_'+s,'shoes'),('hair_'+h,'hair'),('eyes_low-poly','eyes'),('eyebrows_eyebrow001','brow')]
avg=dict(average=1.)
L=[
 dict(n='juno',g='female',race=dict(asian=.6,african=.4),mus=dict(max=.35,average=.65),wei=dict(average=.8,min=.2),h=0,wear=std('female_casualsuit01','shoes02','ponytail01'),
  tex=lambda:dict(skin=skin('young_asian_female',(196,140,100)),cloth=shirt('outfit_female_casualsuit01',(236,178,48),.44,(92,112,140),.72),hair=hair('ponytail01',(48,30,22)),shoes=sho('shoes02'),eyes=eye('brown'),brow=brow('eyebrows_eyebrow001',(30,20,16)))),
 dict(n='otis',g='male',race=dict(african=1.),mus=dict(average=.6,max=.4),wei=dict(average=.4,max=.6),h=.25,wear=std('male_worksuit01','shoes01','short04'),
  tex=lambda:dict(skin=skin('middleage_african_male'),cloth=tint(load('outfit_male_worksuit01.jpg',1024),(206,112,58),.75),hair=hair('short04',(26,22,20)),shoes=sho('shoes01'),eyes=eye('brown'),brow=brow('eyebrows_eyebrow001',(20,16,14)))),
 dict(n='priya',g='female',race=dict(caucasian=.5,asian=.5),mus=avg,wei=avg,h=-.1,wear=std('female_casualsuit01','shoes03','bob01'),
  tex=lambda:dict(skin=skin('young_caucasian_female',(176,118,80)),cloth=shirt('outfit_female_casualsuit01',(228,232,224),.44,(70,120,122),.72),hair=hair('bob01',(30,20,20)),shoes=sho('shoes03'),eyes=eye('brown'),brow=brow('eyebrows_eyebrow001',(26,18,16)))),
 dict(n='kane',g='male',race=dict(caucasian=1.),mus=dict(max=.8,average=.2),wei=avg,h=.2,wear=std('male_casualsuit05','shoes04','short02'),
  tex=lambda:dict(skin=skin('young_caucasian_male'),cloth=load('outfit_male_casualsuit05.jpg',1024),hair=hair('short02',(120,80,44)),shoes=sho('shoes04'),eyes=eye('blue'),brow=brow('eyebrows_eyebrow001',(80,54,32)))),
 dict(n='wren',g='female',race=dict(caucasian=1.),mus=dict(average=.7,min=.3),wei=dict(average=.7,min=.3),h=-.05,wear=std('female_casualsuit02','shoes02','braid01'),
  tex=lambda:dict(skin=skin('young_caucasian_female'),cloth=shirt('outfit_female_casualsuit02',(126,82,140),.40,(150,160,190),.72),hair=hair('braid01',(178,72,40)),shoes=sho('shoes02',(120,90,70)),eyes=eye('green'),brow=brow('eyebrows_eyebrow001',(130,60,36)))),
 dict(n='z_man',g='male',low=1,race=dict(caucasian=1.),mus=dict(min=.6,average=.4),wei=dict(min=.5,average=.5),h=0,wear=std('male_casualsuit04','shoes01','short04'),
  tex=lambda:dict(skin=rot(skin('middleage_caucasian_male'),1),cloth=rot(shirt('outfit_male_casualsuit04',(128,136,140),.44),2,True),hair=hair('short04',(60,54,46)),shoes=sho('shoes01',(62,52,46)),eyes=dead_eye(),brow=brow('eyebrows_eyebrow001',(50,46,40)))),
 dict(n='z_shirt',g='male',low=1,race=dict(african=.5,caucasian=.5),mus=avg,wei=avg,h=.1,wear=std('male_casualsuit03','shoes04','short02'),
  tex=lambda:dict(skin=rot(skin('old_caucasian_male'),5),cloth=rot(load('outfit_male_casualsuit03.jpg',1024),6,True),hair=hair('short02',(84,78,70)),shoes=sho('shoes04'),eyes=dead_eye(),brow=brow('eyebrows_eyebrow001',(60,56,50)))),
 dict(n='z_woman',g='female',low=1,race=dict(caucasian=1.),mus=dict(min=.5,average=.5),wei=dict(min=.5,average=.5),h=0,wear=std('female_casualsuit01','shoes02','long01'),
  tex=lambda:dict(skin=rot(skin('middleage_caucasian_female'),9),cloth=rot(shirt('outfit_female_casualsuit01',(176,96,92),.44,None,.72),10,True),hair=hair('long01',(74,60,44)),shoes=sho('shoes02'),eyes=dead_eye(),brow=brow('eyebrows_eyebrow001',(50,40,34)))),
 dict(n='z_brute',g='male',low=1,race=dict(caucasian=1.),mus=dict(max=.6,average=.4),wei=dict(max=1.),h=.5,wear=std('male_worksuit01','shoes01','short04'),
  tex=lambda:dict(skin=rot(skin('middleage_caucasian_male'),14),cloth=rot(tint(load('outfit_male_worksuit01.jpg',1024),(120,120,84),.8),15,True),hair=hair('short04',(40,36,32)),shoes=sho('shoes01',(62,52,46)),eyes=dead_eye(),brow=brow('eyebrows_eyebrow001',(40,36,30)))),
 dict(n='z_zero',g='male',race=dict(caucasian=1.),mus=dict(max=1.),wei=dict(average=.5,max=.5),h=.8,wear=[x for x in std('male_casualsuit06','shoes01','short04') if x[1]!='hair'],
  tex=lambda:dict(skin=rot(skin('old_caucasian_male'),21,False,1.0).point(lambda v:v),cloth=rot(shirt('outfit_male_casualsuit06',(222,220,206),.44,(80,84,92)),23,True,1.0),shoes=sho('shoes01',(50,44,42)),eyes=Image.new('RGBA',(8,8),(255,70,30,255)),brow=brow('eyebrows_eyebrow001',(40,36,30)))),
]
def run(i):return character(L[i])
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:R=dict(ex.map(run,range(len(L))))
    open(OUT+'/people.js','w').write('/* Human bodies, clothes and hair made from MakeHuman data (CC0). Built once, not edited by hand. */\nwindow.PEOPLE='+json.dumps(dict(bones=ORDER,parent=PAR,who=R),separators=(',',':'))+';\n')
    print('people.js',os.path.getsize(OUT+'/people.js'))
