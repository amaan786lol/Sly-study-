/* Five left: cars. Each body is lofted from side profiles, then given glass, lights, trim, seats and wheels. Loaded before game.js. */
const CARS=(()=>{
const T3=THREE,{sin,cos,abs,min,max,sqrt,PI}=Math,lerp=(a,b,t)=>a+(b-a)*t;
/* profile points are [z, height], front of the car is +z */
const at=(p,z)=>{if(z<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(z<=p[i][0]){const a=p[i-1],b=p[i],t=(z-a[0])/(b[0]-a[0]);return lerp(a[1],b[1],t)}return p[p.length-1][1]};
const soft=(p,z,r=.09)=>(at(p,z-r)+2*at(p,z)+at(p,z+r))/4;
const TYPES={
 sedan:{L:2.3,W:.92,wb:[-1.36,1.42],R:.345,top:[[-2.3,.86],[-2.2,.98],[-1.5,1.02],[.8,1.0],[1.6,.92],[2.12,.8],[2.3,.66]],cab:[-1.75,-.98,.02,.98],roof:1.46,pil:[-.86,-.78,.06,.16],seats:2},
 hatch:{L:2.0,W:.88,wb:[-1.24,1.28],R:.335,top:[[-2.0,.9],[-1.9,1.0],[-1.0,1.02],[.75,1.0],[1.45,.93],[1.84,.8],[2.0,.66]],cab:[-1.93,-1.5,.0,1.02],roof:1.52,pil:[-1.06,-.92,.04,.14],seats:2},
 suv:{L:2.36,W:.98,wb:[-1.4,1.46],R:.4,top:[[-2.36,1.02],[-2.28,1.12],[-1.2,1.14],[.85,1.13],[1.7,1.06],[2.2,.94],[2.36,.76]],cab:[-2.26,-1.95,.1,.94],roof:1.84,pil:[-1.36,-1.24,-.24,-.14],seats:2,rack:1},
 pickup:{L:2.62,W:.98,wb:[-1.62,1.66],R:.41,top:[[-2.62,1.02],[-2.56,1.06],[-.62,1.06],[-.5,1.1],[1.0,1.1],[1.9,1.03],[2.46,.9],[2.62,.74]],cab:[-.62,-.44,.36,1.06],roof:1.8,pil:[-.3,-.24,.42,.46],seats:1,bed:[-2.46,-.74]}};
TYPES.police={...TYPES.sedan,police:1};
let env=null;
function sky(R){if(env)return env;const s=new T3.Scene(),c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,256);for(const[p,v]of[[0,'#8fb3d6'],[.3,'#c9d6dc'],[.47,'#fff0d4'],[.52,'#a2927a'],[.6,'#5f564a'],[1,'#3a352e']])q.addColorStop(p,v);g.fillStyle=q;g.fillRect(0,0,64,256);
 for(let i=0;i<9;i++){g.fillStyle='#5d5549';g.fillRect(i*8,118-i*37%19,6,14+i*37%19)}const t=new T3.CanvasTexture(c);t.encoding=T3.sRGBEncoding;s.add(new T3.Mesh(new T3.SphereGeometry(20,32,24),new T3.MeshBasicMaterial({map:t,side:T3.BackSide})));
 const l=new T3.Mesh(new T3.BoxGeometry(8,.3,5),new T3.MeshBasicMaterial({color:new T3.Color(6,5.6,5)}));l.position.set(-6,12,4);s.add(l);const p=new T3.PMREMGenerator(R);env=p.fromScene(s,.02).texture;return env}
class Geo{constructor(){this.g={}}get(n){return this.g[n]||(this.g[n]={p:[],i:[]})}
 grid(rows,pick){const w=rows[0].length,base={};for(let r=0;r<rows.length-1;r++)for(let c=0;c<w-1;c++){const n=pick(r,c);if(!n)continue;const G=this.get(n),m=base[n]||(base[n]=new Map()),id=(a,b)=>{const k=a*w+b;if(!m.has(k)){m.set(k,G.p.length/3);G.p.push(...rows[a][b])}return m.get(k)};const a=id(r,c),b=id(r,c+1),d=id(r+1,c),e=id(r+1,c+1);G.i.push(a,b,d,b,e,d)}}
 box(n,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const b=new T3.BoxGeometry(sx,sy,sz);b.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(rx,ry,rz)).setPosition(x,y,z));this.add(n,b)}
 add(n,b){const G=this.get(n),o=G.p.length/3,q=b.index?b.index.array:null,P=b.attributes.position;for(let i=0;i<P.count;i++)G.p.push(P.getX(i),P.getY(i),P.getZ(i));if(q)for(const i of q)G.i.push(i+o);else for(let i=0;i<P.count;i++)G.i.push(i+o)}
 geometry(n){const G=this.g[n],g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(G.p,3));g.setIndex(G.i);g.computeVertexNormals();return g}}
function body(T){const G=new Geo(),{L,W,wb,R}=T,Z=new Set(),A=R+.07;for(let i=0;i<=46;i++)Z.add(-L+i/46*2*L);for(const w of wb)for(let i=-6;i<=6;i++)Z.add(w+sin(i/6*PI/2)*A);for(const q of[.02,.06,.12])Z.add(L-q),Z.add(q-L);
 let zs=[...Z].sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>.012);const NT=9,NS=9;
 const width=z=>{const q=min(1,(L-abs(z))/.55);return W*(.8+.2*sqrt(max(0,1-(1-q)**2)))},sill=z=>{let y=.24+.1*max(0,(abs(z)-L+.35)/.35);for(const w of wb){const d=abs(z-w);if(d<A)y=max(y,R+sqrt(max(0,A*A-d*d)))}return y};
 const ring=z=>{const w=width(z),t=soft(T.top,z),b=sill(z),sh=t-.09,p=[];for(let i=0;i<=NS;i++){const u=i/NS,y=lerp(min(b,sh-.02),sh,u),h=(y-.24)/(sh-.24),bulge=1-.06*(1-h)**2-.045*h*h+(h>.66?.012*sin((h-.66)/.34*PI):0);p.push([w*bulge,y,z])}
  const x0=p[NS][0];for(let i=1;i<=NT;i++){const u=i/NT,a=min(1,u*3)*PI/2;p.push(u<1/3?[x0-.09*sin(a)*0-.09*(1-cos(a)),sh+.09*sin(a),z]:[lerp(x0-.09,0,(u-1/3)*1.5),t+.025*sin((u-1/3)*1.5*PI/2)*(z>.9?1.6:1),z])}return p};
 const inBed=z=>T.bed&&z>T.bed[0]&&z<T.bed[1];
 for(const s of[1,-1]){const rows=zs.map(z=>{const r=ring(z);return s>0?r.map(q=>[...q]).reverse():r.map(q=>[-q[0],q[1],q[2]])});const c=rows[0].length-1;
  G.grid(rows,(r,k)=>{const i=s>0?c-1-k:k,z=(zs[r]+zs[r+1])/2;if(inBed(z)&&i>NS+3)return null;if(i>NS+3&&z>T.cab[0]+.12&&z<T.cab[3]-.12)return null;return i<1?'trim':'paint'})}
 // nose and tail
 for(const e of[-1,1]){const z=e*L,r=ring(z),full=[...r.map(q=>[-q[0],q[1],z]),...r.slice().reverse().map(q=>[q[0],q[1],z])],m=full.map(q=>[q[0]*.9,q[1]*.94+.03,z+e*.035]),c=full.map(q=>[0,.6,z+e*.045]);G.grid(e>0?[full,m,c]:[c,m,full],()=>'paint')}
 // cabin
 const[c0,c1,c2,c3]=T.cab,b0=z=>soft(T.top,z)-.03,cz=[c0,c0+.06,lerp(c0,c1,.5),c1-.05,c1,...T.pil,c2,c2+.05,lerp(c2,c3,.5),c3-.07,c3];for(let i=1;i<6;i++)cz.push(lerp(c1,c2,i/6));cz.sort((a,b)=>a-b);
 const top=z=>{const lo0=b0(c0),lo1=b0(c3);if(z<c1)return lerp(lo0,T.roof-.03,sin((z-c0)/(c1-c0)*PI/2)**.9);if(z>c2)return lerp(T.roof,lo1,((z-c2)/(c3-c2))**1.08);return T.roof-.03+.045*sin((z-c1)/(c2-c1)*PI/2+.25)};
 const NV=[0,.1,.5,.86,.93,1],hh=[1,.93,.86,.6,.3,0];
 const cr=z=>{const lo=b0(z),t=max(lo+.004,top(z)),bw=width(z)*.945,k=(t-lo)/(T.roof-b0(0)),p=NV.map(v=>[bw-.17*v*k-(v>.9?.03*(v-.9)*10*k:0),lerp(lo,t-.035*k,v),z]),x1=p[p.length-1][0];for(let i=1;i<6;i++){p.push([x1*hh[i],t+.018*(1-hh[i]*hh[i])*k-(i===1?.008:0),z])}return p};
 for(const s of[1,-1]){const rows=cz.map(z=>{const r=cr(z);return s>0?r.reverse():r.map(q=>[-q[0],q[1],q[2]])}),c=rows[0].length-1;
  G.grid(rows,(r,k)=>{const i=s>0?c-1-k:k,z=(cz[r]+cz[r+1])/2,pil=(z>T.pil[0]&&z<T.pil[1])||(z>T.pil[2]&&z<T.pil[3]);if(i<5){if(i<1||i>2)return'paint';if(pil||z>c3-.07||z<c0+.06||(z>c2-.0&&z<c2+.05)||(z<c1&&z>c1-.05))return'black';return'glass'}
   if(z>c2+.05&&z<c3-.07)return i<6?'black':'glass';if(z<c1-.05&&z>c0+.06)return i<6?'black':'glass';return'paint'})}
 // trim, lights, seams, plates
 const fy=at(T.top,L)-.05,ry=at(T.top,-L)-.08;
 G.box('trim',0,.42,L+.02,W*1.55,.2,.12);G.box('trim',0,.42,-L-.02,W*1.55,.2,.12);G.box('black',0,fy-.05,L+.035,W*.95,.13,.05);for(let i=0;i<4;i++)G.box('chrome',0,fy-.095+i*.032,L+.062,W*.9,.008,.012);
 for(const s of[-1,1]){G.box('black',s*W*.66,fy-.01,L-.02,.36,.17,.12,0,s*.28);const h=new T3.SphereGeometry(.075,16,10);h.scale(1.7,.85,.45);h.applyMatrix4(new T3.Matrix4().makeRotationY(s*.28).setPosition(s*W*.66,fy-.005,L+.03));G.add('lamp',h);G.box('amber',s*W*.8,fy-.09,L-.04,.12,.035,.09,0,s*.5);
  G.box('tail',s*W*.66,ry-.03,-L-.005,.36,.15,.1,0,-s*.24);G.box('chrome',s*W*.6,ry-.05,-L-.05,.1,.05,.03,0,-s*.24);
  G.box('trim',s*(W*.99),.27,0,.05,.09,wb[1]-wb[0]-2*A);G.box('paint',s*(W+.1),b0(c3)+.12,c3-.24,.2,.13,.09,0,s*.15);G.box('chrome',s*(W+.1),b0(c3)+.12,c3-.29,.17,.1,.01,0,s*.15);G.box('black',s*(W*.93),b0(c3)+.06,c3-.22,.12,.04,.05);
  const dz=[c3-.3,...(T.seats>1?[(T.pil[2]+T.pil[3])/2,c0+.42]:[c0+.12])];for(const z of dz){const h=ring(z);for(let i=1;i<NS;i++){const a=h[i],b=h[i+1];G.box('black',s*((a[0]+b[0])/2-.004),(a[1]+b[1])/2,z,.014,b[1]-a[1]+.012,.012,0,0,s*Math.atan2(a[0]-b[0],b[1]-a[1]))}}
  for(let i=0;i<dz.length-1;i++)G.box('chrome',s*(W*.965),.0+at(T.top,0)-.2,dz[i+1]+.16,.03,.03,.15);
  for(const w of wb){const v=new T3.CylinderGeometry(A,A,.3,20,1,true,0,PI*2);v.rotateZ(PI/2);v.translate(s*(W*.8),R,w);G.add('black',v)}}
 G.box('plate',0,.5,L+.085,.42,.11,.01);G.box('plate',0,ry-.24,-L-.05,.42,.11,.02);G.box('black',0,.3,0,W*1.5,.1,L*1.9);G.box('black',.45,.26,-L-.04,.06,.06,.14);
 // inside
 G.box('seat',0,.42,(c0+c3)/2,W*1.62,.08,c3-c0-.3);G.box('black',0,b0(c3)-.1,c3-.3,W*1.6,.2,.4,.2);for(const s of[-1,1])for(let r=0;r<T.seats;r++){const z=(T.seats>1?.1:-.02)-r*.9+(T.bed?.1:0);G.box('seat',s*.38,.62,z,.48,.18,.5);G.box('seat',s*.38,.92,z-.27,.46,.6,.14,-.2);G.box('seat',s*.38,1.27,z-.34,.26,.16,.1,-.2)}
 {const w=new T3.TorusGeometry(.17,.018,8,20);w.applyMatrix4(new T3.Matrix4().makeRotationX(-.45).setPosition(.38,1.02,(T.seats>1?.1:-.02)+.42+(T.bed?.1:0)));G.add('black',w)}
 if(T.bed){const[a,b]=T.bed,m=(a+b)/2,l=b-a;G.box('trim',0,.62,m,W*1.62,.06,l);for(const s of[-1,1]){G.box('paint',s*W*.82,.84,m,.05,.46,l);G.box('trim',s*W*.87,1.07,m,.16,.03,l)}G.box('paint',0,.84,a,W*1.65,.46,.06);G.box('paint',0,.84,b,W*1.65,.5,.06)}
 if(T.rack){for(const s of[-1,1])G.box('black',s*.62,T.roof+.07,-.8,.04,.04,2);for(let i=0;i<4;i++)G.box('black',0,T.roof+.09,-1.6+i*.52,1.26,.025,.05);G.box('canvas',.1,T.roof+.2,-1.1,.8,.2,.7,0,.1);G.box('tail',-.3,T.roof+.18,-.35,.22,.2,.4)}
 if(T.police){G.box('black',0,T.roof+.05,-.42,1.1,.05,.26);G.box('blue',.3,T.roof+.12,-.42,.48,.11,.22);G.box('tail',-.3,T.roof+.12,-.42,.48,.11,.22);G.box('black',0,.55,L+.16,1.0,.06,.06);for(const s of[-1,1])G.box('black',s*.45,.62,L+.15,.05,.4,.05)}
 return G}
function wheel(R){const G=new Geo(),tyre=new T3.LatheGeometry([[R*.6,-.1],[R*.86,-.115],[R*.97,-.095],[R,-.055],[R,.055],[R*.97,.095],[R*.86,.115],[R*.6,.1]].map(q=>new T3.Vector2(...q)),30);G.add('tyre',tyre);
 const rim=new T3.LatheGeometry([[R*.66,-.09],[R*.62,-.02],[R*.6,.05],[R*.66,.105],[R*.62,.115]].map(q=>new T3.Vector2(...q)),30);G.add('rim',rim);const disc=new T3.CylinderGeometry(R*.6,R*.6,.02,24);disc.translate(0,-.01,0);G.add('black',disc);
 for(let i=0;i<5;i++){const s=new T3.BoxGeometry(R*.52,.035,R*.2);s.translate(R*.34,.075,0);s.rotateY(i/5*2*PI);G.add('rim',s)}const c=new T3.CylinderGeometry(R*.14,R*.17,.05,14);c.translate(0,.085,0);G.add('rim',c);
 for(const k in G.g){const p=G.g[k].p;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1];p[i]=y;p[i+1]=-x}}return G}
const DIRT=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;float dH=0.;float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
  .replace('#include <color_fragment>','#include <color_fragment>\nfloat n1=nn(vO*3.+7.)*.6+nn(vO*11.)*.4;dH=clamp(smoothstep(.95,.2,vO.y+n1*.35)*.75+smoothstep(.58,.75,n1)*.25,0.,.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.15,.095),dH);float ru=smoothstep(.70,.76,nn(vO*2.3+3.)*.7+nn(vO*14.)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.055,.02),ru);dH=max(dH,ru);')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,dH);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dH;')};return m};
let mats=null;const lin=h=>new T3.Color(h).convertSRGBToLinear(),geos={};
function materials(R){if(mats)return mats;const e=sky(R),m=(c,r,k,o={})=>new T3.MeshStandardMaterial({color:lin(c),roughness:r,metalness:k,envMap:e,side:T3.DoubleSide,...o});
 return mats={trim:m(0x24262a,.7,0),black:m(0x0c0d0e,.6,0,{envMapIntensity:.4}),glass:m(0x1a2529,.06,.2,{transparent:true,opacity:.62,envMapIntensity:1.5}),chrome:m(0xc4c8cc,.22,1),rim:m(0x9a9fa4,.34,.9),tyre:m(0x17171a,.92,0,{envMapIntensity:.3}),seat:m(0x3b332c,.9,0,{envMapIntensity:.4}),plate:m(0xd8d2b8,.6,0),canvas:m(0x6d6a48,.95,0),amber:m(0xd9791e,.35,0),
  tail:m(0x8c1410,.3,0,{emissive:lin(0x5a0a06),emissiveIntensity:.35}),blue:m(0x1a3f9c,.3,0),lamp:m(0xe8ecec,.12,.1),lampOn:m(0xffffff,.2,0,{emissive:new T3.Color(1,.9,.7),emissiveIntensity:5}),tailOn:m(0xff3020,.3,0,{emissive:new T3.Color(1,.06,.03),emissiveIntensity:3})}}
function make(R,type,color){const M=materials(R),T=TYPES[type];let g=geos[type];if(!g){const b=body(T),w=wheel(T.R);g=geos[type]={b:Object.keys(b.g).map(k=>[k,b.geometry(k)]),w:Object.keys(w.g).map(k=>[k,w.geometry(k)])}}
 const root=new T3.Group(),paint=DIRT(new T3.MeshPhysicalMaterial({color:lin(color),roughness:.42,metalness:.25,clearcoat:.7,clearcoatRoughness:.18,envMap:sky(R),envMapIntensity:.9,side:T3.DoubleSide})),tilt=new T3.Group(),lights=[],tails=[];root.add(tilt);
 for(const[k,q]of g.b){const m=new T3.Mesh(q,k==='paint'?paint:M[k]);m.castShadow=k!=='glass';m.receiveShadow=true;if(k==='lamp')lights.push(m);if(k==='tail')tails.push(m);tilt.add(m)}
 const wheels=[];for(const z of T.wb)for(const s of[-1,1]){const st=new T3.Group(),sp=new T3.Group();for(const[k,q]of g.w){const m=new T3.Mesh(q,M[k]);m.castShadow=true;sp.add(m)}st.position.set(s*(T.W-.09),T.R,z);if(s<0)st.scale.x=-1;st.add(sp);root.add(st);wheels.push({st,sp,front:z>0,s})}
 return{root,tilt,paint,wheels,T,type,seat:[.38,(T.seats>1?.1:-.02)+(T.bed?.1:0)],lit(on){for(const m of lights)m.material=on?M.lampOn:M.lamp;for(const m of tails)m.material=on?M.tailOn:M.tail}}}
return{make,TYPES,sky}})();
