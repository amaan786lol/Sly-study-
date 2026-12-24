// Blocky characters, props and small geometry helpers.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mats={};
export const mat=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]??=new T.MeshLambertMaterial({color:c,...o})};
// Soft edge light on characters and props; gentle floor-to-roof shading on sets.
export const rim={value:new T.Color(0xfff0d8)};
const lookFor=(m,kind)=>{m.onBeforeCompile=s=>{if(kind==='set'){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvY=(modelMatrix*vec4(position,1.)).y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <opaque_fragment>','outgoingLight*=mix(.84,1.06,smoothstep(0.,6.,vY)+.55*step(vY,.03));\n#include <opaque_fragment>')}
  else{s.uniforms.rimC=rim;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>','float rf=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=rimC*rf*(.16+.3*clamp(vNormal.y+.35,0.,1.));\n#include <opaque_fragment>')}};m.customProgramCacheKey=()=>kind;return m};
export const setMat=lookFor(new T.MeshLambertMaterial({vertexColors:true}),'set');
const vc=lookFor(new T.MeshLambertMaterial({vertexColors:true}),'rim'),vcD=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
// Collects coloured pieces and merges them into one mesh, so a whole set is one draw call.
export class Batch{
  constructor(){this.g=[]}
  geo(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
    const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));this.g.push(g);return this}
  box(w,h,d,c,x,y,z,rx,ry,rz){return this.geo(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
  rbox(w,h,d,c,x,y,z,r=.06,rx,ry,rz){return this.geo(new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,rx,ry,rz)}
  cyl(r1,r2,h,c,x,y,z,rx,ry,rz,n=16){return this.geo(new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,rx,ry,rz)}
  sph(r,c,x,y,z){return this.geo(new T.IcosahedronGeometry(r,2),c,x,y,z)}
  mesh(dbl){const m=new T.Mesh(mergeGeometries(this.g),dbl?vcD:vc);m.castShadow=m.receiveShadow=true;return m}
}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function sign(text,w,h,bg,fg,x,y,z,o={}){const t=canvasTex(Math.round(w*150),Math.round(h*150),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);if(o.border){g.strokeStyle=o.border;g.lineWidth=H*.07;g.strokeRect(H*.06,H*.06,W-H*.12,H-H*.12)}
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const L=text.split('\n');let s=H/L.length*.66;g.font=`400 ${s}px Lilita One`;const m=Math.max(...L.map(l=>g.measureText(l).width));if(m>W*.88){s*=W*.88/m;g.font=`400 ${s}px Lilita One`}L.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(L.length-1)/2)*s*1.15))});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),o.glow?new T.MeshBasicMaterial({map:t}):new T.MeshLambertMaterial({map:t}));m.position.set(x,y,z);if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;return m}

// ---- crowns ----
function crownGeo(r,h,n=7){const p=[],N=n*2;for(let i=0;i<N;i++){const a=i/N*6.2832,b=(i+1)/N*6.2832,ya=i%2?h:h*.5,yb=i%2?h*.5:h,P=(q,y,k=1)=>[Math.sin(q)*r*k,y,Math.cos(q)*r*k];
  const A=P(a,0),B=P(b,0),C=P(b,yb,1.08),D=P(a,ya,1.08);p.push(...A,...B,...C,...A,...C,...D)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
const goldM=new T.MeshStandardMaterial({color:0xffc52e,metalness:.35,roughness:.3,emissive:0xc07a00,emissiveIntensity:.55,side:T.DoubleSide});
export function crown(kind='card'){const g=new T.Group();
  if(kind==='gold'){const m=new T.Mesh(crownGeo(.2,.24,6),goldM);g.add(m);const b=new T.Mesh(new T.TorusGeometry(.2,.028,8,24),goldM);b.rotation.x=Math.PI/2;b.position.y=.02;g.add(b);
    const s=new T.Mesh(new T.TorusGeometry(.04,.014,6,14),goldM);s.position.set(0,.09,.21);g.add(s);const h=new T.Mesh(new T.CircleGeometry(.036,14),mat(0x201408));h.position.set(0,.09,.214);g.add(h);
    for(let i=0;i<6;i++){const a=(i+.5)/6*6.2832,d=new T.Mesh(new T.SphereGeometry(.026,8,6),goldM);d.position.set(Math.sin(a)*.216,.25,Math.cos(a)*.216);g.add(d)}}
  else if(kind==='brick'){const b=new Batch();for(let i=0;i<8;i++){const a=i/8*6.2832;b.box(.27,.2,.16,i%2?0xb5472f:0xa03c27,Math.sin(a)*.34,.1,Math.cos(a)*.34,0,a,0);if(i%2)b.box(.2,.2,.16,0xc4553a,Math.sin(a)*.34,.3,Math.cos(a)*.34,0,a,0)}g.add(b.mesh())}
  else{const b=new Batch();b.geo(crownGeo(.37,.36,7),0xd9a05f,0,0,0);b.geo(crownGeo(.376,.12,7),0xffd21f,0,.02,0);for(let i=0;i<7;i++){const a=(i+.5)/7*6.2832;b.geo(new T.CircleGeometry(.045,8),[0xff4d5e,0x35b6ff,0x4dd06a][i%3],Math.sin(a)*.41,.18,Math.cos(a)*.41,0,a,0)}g.add(b.mesh(true))}
  return g}

// ---- people ----
export const LOOK={
 you:{iris:0x7a4a22,s:.98,skin:0xc98d5e,shirt:0x18a79c,pants:0x3b4a6b,shoeL:0xe5383b,shoeR:0x8a8a8a,hair:0x2b1a12,style:'messy',hood:1},
 brick:{iris:0x3f7fd0,s:1.03,skin:0xf2c6a0,shirt:0x6d2bb5,pants:0x3d1870,shoeL:0x111111,hair:0xf4cf4b,style:'slick',tie:0xffc52e,watch:1,brow:0xb98a1c},
 father:{iris:0x5d7480,s:1.24,skin:0xe3b18c,shirt:0x23262e,pants:0x191b21,shoeL:0x080808,hair:0x9a9ea6,style:'slick',tie:0xc1121f,wide:1.22,stache:0x9a9ea6,brow:0x6b6e75},
 rosa:{s:1.06,skin:0xb87a4b,shirt:0xe85d2a,pants:0x4a3b32,shoeL:0x222222,hair:0x3a2a24,style:'bun',apron:0xfff3dc,band:0xd62839},
 pip:{iris:0x3d8a4e,s:.9,skin:0x8d5a3b,shirt:0xffc021,pants:0x2f5fa8,shoeL:0x2fa84f,hair:0x1d1210,style:'puffs',glasses:0xe5383b,pack:0x7b3fc4},
 fitz:{iris:0x4f86a8,s:1.06,skin:0xefc9a9,shirt:0x7a5230,pants:0x40352c,shoeL:0x2a1a10,hair:0xf5f5f5,style:'bald',tie:0x2a7f62,stache:0xf5f5f5,glasses:0xcaa23a,brow:0xe8e8e8},
 girl:{iris:0x4a90c8,s:.68,skin:0xf0bd95,shirt:0xff6fae,pants:0xff8fc2,shoeL:0xffffff,hair:0x8a4b20,style:'pig',dress:0xff6fae},
 mayor:{s:1.06,skin:0xd9a07a,shirt:0x2456a6,pants:0x1b3c75,shoeL:0x111111,hair:0x7a2e1a,style:'bob',sash:0xffd21f}};
const css=c=>'#'+c.toString(16).padStart(6,'0');
function hairInto(b,L){const c=L.hair,s=L.style;
  if(s==='bald'){b.rbox(.12,.26,.5,c,-.34,.3,-.05).rbox(.12,.26,.5,c,.34,.3,-.05).rbox(.6,.24,.1,c,0,.28,-.34);return}
  b.rbox(.74,.22,.72,c,0,.66,-.03,.08).rbox(.74,.52,.18,c,0,.42,-.3,.06);
  if(s==='messy')for(const[x,z,r]of[[-.25,.26,.4],[0,.3,-.3],[.24,.24,.3],[-.2,-.1,.5],[.18,-.12,-.5]])b.rbox(.24,.2,.22,c,x,.74,z,.04,.3,0,r);
  if(s==='slick')b.rbox(.7,.16,.3,c,.03,.76,.22,.07,-.25,0,.08);
  if(s==='bun')b.sph(.2,c,0,.9,-.2);
  if(s==='puffs')b.sph(.23,c,-.38,.76,-.05).sph(.23,c,.38,.76,-.05).rbox(.7,.1,.12,c,0,.66,.33);
  if(s==='pig')b.rbox(.16,.42,.16,c,-.46,.36,0,.06).rbox(.16,.42,.16,c,.46,.36,0,.06).rbox(.7,.12,.12,c,0,.64,.33);
  if(s==='bob')b.rbox(.14,.52,.56,c,-.37,.36,-.03).rbox(.14,.52,.56,c,.37,.36,-.03).rbox(.7,.12,.12,c,.03,.64,.33);}
export function drawFace(g,L,mood,open,blink){const W=256;g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,W);const ink='#22150f';const eye=(x)=>{const big=mood==='shock'?1.25:1;
    if(blink||mood==='sleep'){g.strokeStyle=ink;g.lineWidth=9;g.lineCap='round';g.beginPath();g.arc(x,112,20,.25,2.9);g.stroke();return}
    g.fillStyle='#fdfaf4';g.beginPath();g.ellipse(x,112,28*big,34*big,0,0,7);g.fill();g.save();g.clip();g.fillStyle='rgba(60,40,70,.16)';g.fillRect(x-44,60,88,30);g.restore();g.fillStyle=css(L.iris??0x6b3d1e);g.beginPath();g.ellipse(x+(mood==='think'?6:0),mood==='think'?100:mood==='sad'?122:114,mood==='shock'?15:20,mood==='shock'?16:24,0,0,7);g.fill();g.fillStyle=ink;g.beginPath();g.ellipse(x+(mood==='think'?6:0),mood==='think'?100:mood==='sad'?122:114,mood==='shock'?11:16,mood==='shock'?12:20,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+6,mood==='think'?93:106,5,0,7);g.fill();
    if(mood==='smug'||mood==='angry'){g.fillStyle=css(L.skin);g.fillRect(x-36,70,72,mood==='smug'?28:22)}};
  eye(76);eye(180);
  g.strokeStyle=css(L.brow??L.hair);g.lineWidth=13;g.lineCap='round';const br={sad:[-9,9],angry:[14,-10],smug:[4,-9],shock:[-16,-16],happy:[-5,-5],think:[-14,2]}[mood]??[0,0];
  for(const[x,d]of[[76,1],[180,-1]]){g.beginPath();g.moveTo(x-25*d,66-(-br[0])*-1*-1);g.lineTo(x+25*d,66+(mood==='sad'?-br[1]:mood==='angry'||mood==='smug'?-br[1]*1.1:br[1]));g.stroke()}
  if(L.glasses){g.strokeStyle=css(L.glasses);g.lineWidth=8;for(const x of[76,180]){g.beginPath();g.arc(x,112,40,0,7);g.stroke()}g.beginPath();g.moveTo(116,108);g.lineTo(140,108);g.stroke()}
  {g.fillStyle=mood==='happy'||mood==='sleep'?'rgba(255,90,90,.3)':'rgba(255,100,90,.13)';for(const x of[40,216]){g.beginPath();g.ellipse(x,156,20,12,0,0,7);g.fill()}}
  const my=190;if(open>0){const h=[0,10,20,32][open];g.fillStyle='#5b1220';g.beginPath();g.ellipse(128,my,mood==='shock'?20:30,h,0,0,7);g.fill();if(open>1){g.save();g.clip();g.fillStyle='#fff';g.fillRect(98,my-h,60,8);g.fillStyle='#e0566a';g.beginPath();g.ellipse(128,my+h,20,h*.6,0,0,7);g.fill();g.restore()}}
  else{g.strokeStyle=ink;g.lineWidth=8;g.beginPath();if(mood==='sad')g.arc(128,214,26,3.6,5.8);else if(mood==='happy')g.arc(128,170,32,.35,2.8);else if(mood==='smug'){g.moveTo(104,190);g.quadraticCurveTo(140,200,158,176)}else if(mood==='shock'){g.ellipse(128,194,12,15,0,0,7)}else if(mood==='angry'){g.moveTo(104,196);g.lineTo(152,196)}else g.arc(128,160,34,.8,2.35);g.stroke()}
  if(L.stache){g.fillStyle=css(L.stache);g.beginPath();g.ellipse(102,170,32,13,-.2,0,7);g.ellipse(154,170,32,13,.2,0,7);g.fill()}}
export class Actor{
  constructor(name){const L=this.L=LOOK[name];this.name=name;const R=this.root=new T.Group();R.scale.setScalar(L.s);const w=L.wide??1;
    this.body=new T.Group();R.add(this.body);
    const tb=new Batch().rbox(.72*w,.76,.42,L.shirt,0,.36,0,.09);
    if(L.hood)tb.rbox(.6,.2,.3,0x128379,0,.72,-.16,.08).rbox(.4,.2,.04,0x128379,0,.16,.215,.02).box(.03,.2,.02,0xffffff,-.09,.56,.22).box(.03,.2,.02,0xffffff,.09,.56,.22).box(.14,.14,.02,0xe0b050,.22,.44,.215,0,0,.2);
    if(L.tie)tb.box(.3,.34,.02,0xffffff,0,.55,.212).box(.09,.4,.03,L.tie,0,.48,.222).box(.13,.1,.04,L.tie,0,.69,.222);
    if(L.apron)tb.rbox(.56,.62,.03,L.apron,0,.24,.225,.01);
    if(L.dress)tb.cyl(.34,.55,.42,L.dress,0,-.05,0);
    if(L.sash)tb.box(.13,.86,.02,L.sash,0,.38,.225,0,0,.7);
    if(L.pack)tb.rbox(.52,.56,.26,L.pack,0,.4,-.33).box(.07,.6,.02,L.pack,-.22,.42,.215).box(.07,.6,.02,L.pack,.22,.42,.215);
    this.torso=new T.Group();this.torso.position.y=.68;this.torso.add(tb.mesh());this.body.add(this.torso);
    const limb=(x,y,parent,b)=>{const g=new T.Group();g.position.set(x,y,0);g.add(b.mesh());parent.add(g);return g};
    const arm=()=>{const b=new Batch().rbox(.2,.5,.24,L.shirt,0,-.2,0,.06).rbox(.19,.18,.21,L.skin,0,-.5,0,.07);if(L.watch)b.rbox(.23,.07,.27,0xffc52e,0,-.4,0,.02);return b};
    this.aL=limb(.46*w,.64,this.torso,arm());this.aR=limb(-.46*w,.64,this.torso,arm());
    const leg=c=>new Batch().rbox(.28,.6,.32,L.pants,0,-.28,0,.05).rbox(.31,.17,.44,c,0,-.6,.05,.06);
    this.lL=limb(.18*w,.68,this.body,leg(L.shoeL));this.lR=limb(-.18*w,.68,this.body,leg(L.shoeR??L.shoeL));
    this.head=new T.Group();this.head.position.y=.78;this.torso.add(this.head);
    const hb=new Batch().rbox(.68,.66,.62,L.skin,0,.34,0,.1).rbox(.1,.16,.14,L.skin,-.37,.3,0,.04).rbox(.1,.16,.14,L.skin,.37,.3,0,.04);hairInto(hb,L);if(L.band)hb.rbox(.76,.12,.74,L.band,0,.6,-.02,.04);
    this.head.add(hb.mesh());
    this.fc=document.createElement('canvas');this.fc.width=this.fc.height=512;this.ft=new T.CanvasTexture(this.fc);this.ft.colorSpace=T.SRGBColorSpace;
    const f=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.MeshLambertMaterial({map:this.ft,transparent:true}));f.position.set(0,.31,.314);this.head.add(f);this.fk='';
    this.cr=crown();this.cr.position.set(0,.7,0);this.head.add(this.cr);
    this.held={tinycrown:crown('gold'),cardcrown:crown()};for(const k in this.held){this.held[k].position.set(0,.36,.66);this.torso.add(this.held[k])}this.held.tinycrown.scale.setScalar(1.25);this.held.cardcrown.scale.setScalar(.8);
  }
  face(m,o,b){const k=m+o+b;if(k===this.fk)return;this.fk=k;drawFace(this.fc.getContext('2d'),this.L,m,o,b);this.ft.needsUpdate=true}
  // t: seconds, amp: 0..1 voice level, moving: walk speed 0/1/2
  pose(p,t,amp,talking,moving,frac){const s=Math.sin,{aL,aR,lL,lR,torso,head,body}=this,ph=this.name.length*1.7;
    for(const g of[aL,aR,lL,lR,torso,head,body])g.rotation.set(0,0,0);body.position.set(0,0,0);torso.position.y=.68;
    let m='';const br=s(t*2.2+ph);torso.position.y+=br*.008;aL.rotation.z=.1+br*.02;aR.rotation.z=-.1-br*.02;head.rotation.y=s(t*.7+ph)*.08;
    if(moving){const w=t*(moving>1?15:9);lL.rotation.x=s(w)*.8;lR.rotation.x=-s(w)*.8;aL.rotation.x=-s(w)*.8;aR.rotation.x=s(w)*.8;body.position.y=Math.abs(s(w))*.07;torso.rotation.x=moving>1?.18:.05;m=p==='sad'?'sad':'happy'}
    else switch(p){
      case'sad':head.rotation.x=.3;torso.rotation.x=.08;aL.rotation.z=.04;aR.rotation.z=-.04;m='sad';break;
      case'shock':{const j=Math.max(0,1-frac*9);body.position.y=s(Math.min(1,frac*9)*3.14)*.18;aL.rotation.set(-.9,0,.7);aR.rotation.set(-.9,0,-.7);head.rotation.x=-.08;m='shock';break}
      case'cheer':{const w=s(t*9+ph);aL.rotation.z=2.6+w*.25;aR.rotation.z=-2.6+w*.25;body.position.y=Math.abs(s(t*5+ph))*.13;m='happy';break}
      case'proud':aL.rotation.set(-.25,0,.75);aR.rotation.set(-.25,0,-.75);torso.rotation.x=-.06;m=this.name==='brick'?'smug':this.name==='father'?'angry':'happy';break;
      case'point':aR.rotation.set(-1.45+s(t*5)*.06,0,.05);m=this.name==='brick'?'smug':this.name==='father'?'angry':'';break;
      case'think':aR.rotation.set(-2.1,0,.5);aL.rotation.set(-.8,0,-.5);head.rotation.x=-.06;head.rotation.z=.12;m='think';break;
      case'hold':aL.rotation.set(-1.15,0,-.35);aR.rotation.set(-1.15,0,.35);head.rotation.x=.2;break;
      case'craft':aL.rotation.set(-1.1+s(t*8+ph)*.25,0,-.3);aR.rotation.set(-1.1-s(t*8+ph)*.25,0,.3);head.rotation.x=.25;break;
      case'scrub':torso.rotation.x=.45;aL.rotation.set(-1.4+s(t*10+ph)*.4,0,-.2);aR.rotation.set(-1.4+s(t*10+ph)*.4,0,.2);head.rotation.x=-.15;break;
      case'cook':aR.rotation.set(-1.2+s(t*6)*.3,0,.1);aL.rotation.set(-.9,0,-.1);break;
      case'sit':body.position.y=-.5;lL.rotation.x=lR.rotation.x=-1.5;aL.rotation.set(-.6,0,-.1);aR.rotation.set(-.6,0,.1);head.rotation.x=.14;m='sad';break;
      case'sleep':body.rotation.x=-1.5;body.position.set(0,.28,0);aL.rotation.z=.4;aR.rotation.z=-.4;head.rotation.x=.15;m='sleep';break;
      case'kick':{const k=frac>.68&&frac<.86?s((frac-.68)/.18*3.14):0;lR.rotation.x=-1.5*k;torso.rotation.x=-.2*k;aL.rotation.z=.4+k;aR.rotation.z=-.4-k;m='smug';break}}
    if(!moving&&Object.values(this.held).some(h=>h.visible)){aL.rotation.set(-1.15,0,-.35);aR.rotation.set(-1.15,0,.35);p='hold'}
    if(talking&&!moving){const g=s(t*5.3+ph)*.5+.5;head.rotation.x-=amp*.1;head.rotation.z+=s(t*3+ph)*.05;if(['idle','sad','proud'].includes(p)){aR.rotation.x-=.5+g*.6;aR.rotation.z=-.15}if(p==='idle')aL.rotation.x-=(1-g)*.5}
    const J=[aL,aR,lL,lR,torso,head,body],k=this.fresh?1:moving?.6:.3;J.forEach((g,i)=>{const e=(this.sm??=[])[i]??={r:[0,0,0],p:0};[g.rotation.x,g.rotation.y,g.rotation.z].forEach((v,q)=>e.r[q]+=(v-e.r[q])*k);g.rotation.set(...e.r);if(g===body){e.p+=(g.position.y-e.p)*(this.fresh?1:.6);g.position.y=e.p}});this.fresh=false;
    const o=talking?(amp>.55?3:amp>.28?2:amp>.09?1:0):0;this.face(m,o,((t+ph*3)%3.7)<.13)}
}
// Background people: one merged mesh each, moved as a whole.
export function extra(seed,crownKind){const r=rng(seed*977+5),pick=a=>a[Math.floor(r()*a.length)],b=new Batch();
  const L={skin:pick([0xf0c8a4,0xc98d5e,0x8d5a3b,0xe0ab80,0x6b4029]),shirt:[0xe85d75,0x4f8fe8,0xf6bd45,0x8f6ad8,0xf08a4b,0x5fb58c,0xf2a0b8,0xf4efe6,0x4a6fa5,0xc8553d][seed%10],pants:pick([0x33415c,0x4a3b32,0x222831,0x5c677d]),hair:pick([0x2b1a12,0x6b3e1e,0xd9a441,0x111111,0xa8431f]),style:pick(['messy','slick','bun','bob','puffs'])};
  b.rbox(.28,.68,.32,L.pants,-.18,.34,0).rbox(.28,.68,.32,L.pants,.18,.34,0).rbox(.72,.76,.42,L.shirt,0,1.04,0,.09).rbox(.2,.62,.24,L.shirt,-.47,1.05,.02,.06).rbox(.2,.62,.24,L.shirt,.47,1.05,.02,.06).rbox(.17,.15,.2,L.skin,-.47,.7,.02).rbox(.17,.15,.2,L.skin,.47,.7,.02);
  const h=new Batch().rbox(.68,.66,.62,L.skin,0,.34,0,.1);hairInto(h,L);const g=new T.Group(),hd=new T.Group();hd.position.y=1.46;hd.add(h.mesh());g.add(b.mesh(),hd);
  const fc=document.createElement('canvas');fc.width=fc.height=512;const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;const f=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.MeshLambertMaterial({map:ft,transparent:true}));f.position.set(0,.31,.314);hd.add(f);
  if(crownKind){const c=crown(crownKind===2?'brick':'card');c.position.y=.7;if(crownKind===3){c.scale.set(1.12,.5,1.12);c.position.set(.05,.46,.03);c.rotation.set(.22,seed,.2)}hd.add(c)}
  g.scale.setScalar(.88+r()*.22);g.userData={hd,ph:r()*6,setMood:m=>{drawFace(fc.getContext('2d'),L,m,0,false);ft.needsUpdate=true}};return g}

// ---- props ----
const CARD=0xc9935a,CARD2=0xa87542;
export function openBox(b,s=1.6,x=0,y=0,z=0){const h=s*.8,t=.06;b.box(s,h,t,CARD,x,y+h/2,z-s/2).box(s,h,t,CARD,x,y+h/2,z+s/2).box(t,h,s,CARD2,x-s/2,y+h/2,z).box(t,h,s,CARD2,x+s/2,y+h/2,z).box(s,t,s,CARD2,x,y+.03,z);
  b.box(s*.5,t*.6,s,CARD,x-s*.72,y+h-.08,z,0,0,.4).box(s*.5,t*.6,s,CARD,x+s*.72,y+h-.08,z,0,0,-.4);return b}
export const PROPS={
 raccoon(){const b=new Batch().rbox(.5,.42,.62,0x7d7f88,0,.36,0,.14).rbox(.46,.38,.4,0x8e909a,0,.76,.2,.12).rbox(.47,.13,.1,0x2b2c33,0,.8,.38,.04).rbox(.16,.12,.14,0xe8e6e0,0,.68,.42,.04).sph(.035,0x111111,0,.71,.5).sph(.045,0xffffff,-.11,.81,.42).sph(.045,0xffffff,.11,.81,.42).sph(.025,0x111111,-.11,.81,.46).sph(.025,0x111111,.11,.81,.46).rbox(.13,.14,.08,0x5a5c66,-.17,.98,.18,.04).rbox(.13,.14,.08,0x5a5c66,.17,.98,.18,.04);for(let i=0;i<5;i++)b.rbox(.2,.2,.16,i%2?0x2b2c33:0x8e909a,0,.34+i*.09,-.36-i*.11,.06);for(const x of[-.15,.15])b.rbox(.13,.2,.16,0x3a3b43,x,.1,.2,.04).rbox(.13,.2,.16,0x3a3b43,x,.1,-.2,.04);const g=new T.Group();g.add(b.mesh());return g},
 cat(){const b=new Batch().rbox(.34,.34,.56,0xf0a04b,0,.36,0,.12).rbox(.38,.34,.32,0xf6ae5e,0,.68,.26,.11).rbox(.1,.14,.06,0xf0a04b,-.12,.88,.26,.03).rbox(.1,.14,.06,0xf0a04b,.12,.88,.26,.03).sph(.04,0x223322,-.09,.72,.41).sph(.04,0x223322,.09,.72,.41).sph(.025,0xff8fa0,0,.65,.43).rbox(.09,.5,.09,0xf0a04b,0,.66,-.3,.04,.3);for(const x of[-.11,.11])b.rbox(.1,.2,.12,0xfff0dc,x,.1,.18,.04).rbox(.1,.2,.12,0xfff0dc,x,.1,-.18,.04);b.geo(new T.ConeGeometry(.13,.34,16),0xe0407b,0,1.02,.24).sph(.05,0xffe15a,0,1.2,.24);const g=new T.Group();g.add(b.mesh());return g},
 homebox(){const g=new T.Group(),b=new Batch(),s=1.7,t=.06;b.box(s,t,s,CARD2,0,.03,0).box(s,t,s,CARD,0,s*.85,0).box(t,s*.85,s,CARD,-s/2,s*.42,0).box(t,s*.85,s,CARD,s/2,s*.42,0).box(s,s*.85,t,0x7d5530,0,s*.42,-s/2).box(s*.5,s*.8,t,CARD,-s*.7,s*.42,s*.58,0,.7,0).box(s,t*.7,s*.4,CARD,0,s*.92,s*.65,-.35).rbox(1.2,.14,1.1,0x5d7fb8,0,.12,0).rbox(.5,.16,.4,0xe8e8e8,0,.22,-.5);g.add(b.mesh());g.add(sign('HOME',.8,.26,'#c9935a','#5a3517',0,1.76,.62));return g},
 tipbox(){const g=new T.Group();g.add(openBox(new Batch()).mesh());g.rotation.z=-1.45;g.position.y=.85;const o=new T.Group();o.add(g);return o},
 pigeon(){const g=new T.Group(),b=new Batch().rbox(.34,.32,.5,0x8b93a7,0,.32,0,.12).rbox(.3,.1,.34,0x6d7589,0,.36,-.3,.03).rbox(.06,.24,.36,0x757d92,-.19,.33,-.03,.03).rbox(.06,.24,.36,0x757d92,.19,.33,-.03,.03).box(.04,.18,.04,0xff8b5c,-.08,.09,0).box(.04,.18,.04,0xff8b5c,.08,.09,0).box(.1,.03,.14,0xff8b5c,-.08,.015,.04).box(.1,.03,.14,0xff8b5c,.08,.015,.04);
   const h=new Batch().rbox(.24,.36,.24,0x5aa58a,0,.08,0,.09).rbox(.26,.22,.26,0x747d95,0,.24,0,.09).box(.07,.06,.12,0xffb33c,0,.21,.17).sph(.05,0xffffff,-.12,.27,.06).sph(.05,0xffffff,.12,.27,.06).sph(.028,0x111111,-.155,.27,.08).sph(.028,0x111111,.155,.27,.08);const hd=new T.Group();hd.position.set(0,.42,.2);hd.add(h.mesh());const c=crown();c.scale.setScalar(.36);c.position.y=.34;hd.add(c);g.add(b.mesh(),hd);g.userData={hd,cr:c,tick:t=>{hd.position.z=.2+Math.pow(Math.max(0,Math.sin(t*5)),4)*.07;hd.rotation.y=Math.sin(t*1.3)*.5}};g.scale.setScalar(1.15);return g},
 coin(){const m=new T.Mesh(new T.CylinderGeometry(.13,.13,.035,20),new T.MeshStandardMaterial({color:0xd07a3a,metalness:.4,roughness:.35,emissive:0x7a3a10,emissiveIntensity:.5}));m.position.y=.14;m.rotation.x=1.35;m.castShadow=true;const g=new T.Group();g.add(m);g.userData.tick=t=>{m.rotation.y=t*3};return g},
 stack(){const b=new Batch(),r=rng(4);for(let i=0;i<9;i++){const s=.55+r()*.35;b.box(s,s*.75,s,i%2?CARD:CARD2,(i%3-1)*.75+r()*.15,Math.floor(i/3)*.6+s*.37,r()*.4-.2,0,r()*.6,0).box(s*1.01,.05,.12,0xe7cf9d,(i%3-1)*.75,Math.floor(i/3)*.6+s*.74,0)}return b.mesh()},
 cart(){const g=new T.Group(),b=new Batch().rbox(2.6,1.05,1,0xf4a11d,0,.95,0).rbox(2.7,.1,1.15,0xf5f5f5,0,1.5,0,.03).box(.07,1.3,.07,0xdddddd,-1.2,2.1,.4).box(.07,1.3,.07,0xdddddd,1.2,2.1,.4).box(.07,1.3,.07,0xdddddd,-1.2,2.1,-.4).box(.07,1.3,.07,0xdddddd,1.2,2.1,-.4).cyl(.32,.32,.12,0x333333,-.8,.32,.5,1.57).cyl(.32,.32,.12,0x333333,.8,.32,.5,1.57);for(let i=0;i<8;i++)b.box(.36,.09,1.5,i%2?0xffffff:0xe63946,-1.26+i*.36,2.78,0);for(let i=0;i<4;i++)b.geo(new T.CylinderGeometry(.17,.17,.1,14,1,false,0,3.14),0xf2c14e,-.8+i*.4,1.6,.2,1.57,0,1.57).box(.26,.05,.08,0x6abf4b,-.8+i*.4,1.66,.2);g.add(b.mesh(),sign("ROSA'S TACOS",2.2,.55,'#d62839','#fff3dc',0,.98,.51));return g},
 limo(){const g=new T.Group(),b=new Batch().rbox(7,.75,1.7,0x101218,0,.75,0,.14).rbox(5,.62,1.5,0x101218,-.2,1.35,0,.14).box(4.6,.38,1.52,0x5f7fa6,-.2,1.38,0).box(.08,.4,1.54,0x101218,-1.3,1.38,0).box(.08,.4,1.54,0x101218,.6,1.38,0).box(7.04,.06,1.74,0xffc52e,0,.72,0).rbox(.2,.22,.3,0xfff6c0,-3.45,.85,.5).rbox(.2,.22,.3,0xfff6c0,-3.45,.85,-.5);for(const x of[-2.4,2.4])b.cyl(.42,.42,1.8,0x222222,x,.42,0,1.57).cyl(.2,.2,1.84,0xffc52e,x,.42,0,1.57);g.add(b.mesh(),sign('BRICK 1',.9,.26,'#ffc52e','#111',1.5,.95,.861));return g},
 table(){return new Batch().rbox(2,.1,.8,0x9c6b3f,0,.72,0,.03).box(.1,.7,.1,0x7a5230,-.85,.35,.3).box(.1,.7,.1,0x7a5230,.85,.35,.3).box(.1,.7,.1,0x7a5230,-.85,.35,-.3).box(.1,.7,.1,0x7a5230,.85,.35,-.3).cyl(.12,.12,.1,0xe8e0c0,-.5,.82,0).box(.4,.02,.3,CARD,.3,.79,0).cyl(.035,.035,.3,0xffd21f,.7,.8,.1,1.57).mesh()},
 bucket(){return new Batch().cyl(.25,.18,.4,0x3a86ff,0,.2,0).cyl(.22,.22,.03,0xbfe9ff,0,.4,0).sph(.08,0xffffff,.1,.43,0).sph(.07,0xffffff,-.08,.43,.06).mesh()},
 trash(){const b=new Batch().rbox(1.5,.35,1,0xb9b3a0,0,.2,0).rbox(1.4,.3,.95,0x9fa7b3,.1,.5,.05,.06,0,.2,.05).rbox(.6,.6,.6,0x2c2f36,-.7,.35,.6,.2).rbox(.5,.5,.5,0x363a44,.8,.28,.6,.18).cyl(.12,.1,.3,0xc0c0c0,.3,.15,.9,1.57);return b.mesh()},
 shop(){const g=new T.Group(),b=new Batch().rbox(4.4,1,.7,0x2a9d8f,0,.5,0,.04).rbox(4.6,.1,.9,0xf6e3b4,0,1.03,0,.03).box(.12,2.6,.12,0x7a5230,-2.15,1.3,-.3).box(.12,2.6,.12,0x7a5230,2.15,1.3,-.3);for(let i=0;i<11;i++)b.box(.42,.08,1.3,i%2?0xffd21f:0xffffff,-2.1+i*.42,2.62,.1,.25);g.add(b.mesh(),sign('CROWN ALLEY',3.6,.8,'#7a3fc4','#ffd21f',0,3.25,.1,{border:'#ffd21f'}),sign('EVERYBODY IS KING OF SOMETHING',3.9,.34,'#2a9d8f','#fff',0,.55,.36));for(let i=0;i<5;i++){const c=crown();c.position.set(-1.7+i*.85,1.08,0);c.scale.setScalar(.8);g.add(c)}return g},
 brickshop(){const g=new T.Group(),b=new Batch().rbox(4.6,2.6,1,0xffc52e,0,1.3,0,.05).box(3.8,1.3,.1,0x3d1870,0,1.1,.5).rbox(4.9,.25,1.4,0x6d2bb5,0,2.6,.1,.04);g.add(b.mesh(),sign("BRICK'S BETTER CROWNS",4.4,.8,'#6d2bb5','#ffc52e',0,3.15,.3,{border:'#ffc52e'}),sign('ONLY $1',1.3,.45,'#e5383b','#fff',1.2,.35,.56));for(let i=0;i<3;i++){const c=crown('brick');c.position.set(-1.2+i*1.2,.75,.65);g.add(c)}return g},
 lamp(){const g=new T.Group();g.add(new Batch().cyl(.07,.1,3.6,0x2b2f3a,0,1.8,0).box(.9,.08,.08,0x2b2f3a,.4,3.6,0).mesh());const l=new T.Mesh(new T.BoxGeometry(.4,.12,.26),new T.MeshBasicMaterial({color:0xffe9a8}));l.position.set(.8,3.53,0);g.add(l);const p=new T.PointLight(0xffcf7a,26,11,1.6);p.position.set(.9,3.2,.6);g.add(p);return g},
 hydrant(){return new Batch().cyl(.2,.24,.7,0xe5383b,0,.4,0).sph(.21,0xe5383b,0,.78,0).cyl(.09,.09,.62,0xffc52e,0,.52,0,0,0,1.57).cyl(.28,.28,.08,0xb02a2d,0,.04,0).mesh()}};
for(const k in PROPS){const f=PROPS[k];PROPS[k]=()=>{const o=f();o.traverse(m=>{if(m.isMesh&&m.material.map===null)m.castShadow=true});return o}}
