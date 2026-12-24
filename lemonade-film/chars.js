// Blocky characters: bodies, hair, faces, poses.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const mat=(c,o={})=>new T.MeshPhongMaterial({color:c,shininess:18,specular:0x222222,...o});
export const rbox=(w,h,d,r=.12)=>new RoundedBoxGeometry(w,h,d,2,r);
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;return o};
const xf=(g,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s)));return g};
const rnd=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const sph=(a=12,b=9)=>new T.SphereGeometry(1,a,b);

// ---------- hair ----------
function shag(seed=7){const g=[],r=rnd(seed),up=new T.Vector3(0,1,0);
  g.push(xf(sph(20,14),[0,.36,-.12],[0,0,0],[.83,.58,.76]));
  // locks fall from the crown: each runs from a high point on the cap to a lower, slightly flared tip
  for(const[n,e0,e1,w,fl]of[[9,1.35,.62,.2,1.02],[15,.95,.2,.19,1.08],[20,.5,-.28,.17,1.17]])for(let i=0;i<n;i++){const a=i/n*Math.PI*2+n*.37+(r()-.5)*.22,fr=Math.cos(a);
    const at=(e,R)=>new T.Vector3(Math.sin(a)*Math.cos(e)*.86*R,.32+Math.sin(e)*.62*R,Math.cos(a)*Math.cos(e)*.82*R-.07);
    const s=at(e0,1),q=at(e1+(fr>.3?.52:0)+(r()-.5)*.16,fl+r()*.05);const d=q.clone().sub(s),L=d.length()*1.22;const c=s.clone().add(d.clone().multiplyScalar(.55));
    const G=new T.ConeGeometry(w,L,6).toNonIndexed();G.scale(1.1,1,.62);G.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));G.translate(c.x,c.y,c.z);g.push(G)}
  return mergeGeometries(g)}
function curly(seed=3){const g=[],r=rnd(seed);g.push(xf(sph(16,10),[0,.36,-.06],[0,0,0],[.76,.46,.74]));
  for(let i=0;i<46;i++){const a=r()*6.28,e=r()*1.1+.15,R=.72;const x=Math.sin(a)*Math.cos(e)*R,z=Math.cos(a)*Math.cos(e)*R-.05,y=.3+Math.sin(e)*.5;if(z>.45&&y<.45)continue;const s=.15+r()*.08;g.push(xf(sph(8,6),[x,y,z],[0,0,0],[s,s,s]))}return mergeGeometries(g)}
function quiff(){const g=[xf(sph(16,10),[0,.36,-.12],[0,0,0],[.73,.42,.68])];for(let i=0;i<7;i++){const x=-.48+i*.16;g.push(xf(sph(10,8),[x,.68+.1*Math.sin(i/6*3.14),.32],[-.7,0,-.25],[.17,.16,.46]))}
  for(const s of[-1,1])g.push(xf(sph(8,6),[.64*s,.12,-.05],[0,0,0],[.1,.3,.42]));return mergeGeometries(g)}
function bun(){return mergeGeometries([xf(sph(18,12),[0,.34,-.1],[0,0,0],[.78,.5,.74]),xf(sph(14,10),[0,.98,-.1],[0,0,0],[.36,.34,.36]),xf(sph(10,8),[-.34,.52,.42],[0,0,.5],[.42,.17,.24]),xf(sph(10,8),[.36,.52,.42],[0,0,-.5],[.42,.17,.24]),xf(sph(8,6),[-.7,0,0],[0,0,0],[.09,.4,.3]),xf(sph(8,6),[.7,0,0],[0,0,0],[.09,.4,.3])])}
function tails(){return mergeGeometries([xf(sph(18,12),[0,.34,-.06],[0,0,0],[.76,.46,.74]),xf(sph(12,9),[-.86,.42,-.1],[0,0,.5],[.24,.4,.24]),xf(sph(12,9),[.86,.42,-.1],[0,0,-.5],[.24,.4,.24]),xf(sph(10,8),[0,.5,.5],[0,0,0],[.5,.14,.2])])}
function short(){return mergeGeometries([xf(sph(18,12),[0,.36,-.1],[0,0,0],[.76,.46,.72]),xf(sph(10,8),[-.2,.6,.42],[0,0,.15],[.44,.17,.26]),xf(sph(10,8),[.3,.58,.42],[0,0,-.25],[.36,.16,.24])])}
const HAIR={shag,curly,quiff,bun,tails,short};

// ---------- face textures ----------
const fc={};
function face(em,mouth,blink,fr,extra){const k=[em,mouth,blink,fr,extra].join();if(fc[k])return fc[k];
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';
  const K='#17120f';g.fillStyle=g.strokeStyle=K;
  if(fr){g.fillStyle='#d9825f';for(const[x,y]of[[42,150],[56,160],[36,164],[214,150],[200,160],[220,164]]){g.beginPath();g.arc(x,y,4,0,7);g.fill()}g.fillStyle=K}
  const L=78,R=178,Y=112;
  const eye=(x,rx,ry)=>{g.beginPath();g.ellipse(x,Y,rx,ry,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x-5,Y-ry*.45,rx*.3,0,7);g.fill();g.fillStyle=K};
  const arc=(x,up)=>{g.lineWidth=9;g.beginPath();up?g.arc(x,Y+10,18,3.4,6.02):g.arc(x,Y-8,18,.3,2.84);g.stroke()};
  const brow=(x,tilt,dy=0,w=9)=>{g.lineWidth=w;g.beginPath();g.moveTo(x-25,Y-38+dy-tilt);g.lineTo(x+25,Y-38+dy+tilt);g.stroke()};
  const E=em;
  if(blink&&!'closed laugh love tired'.includes(E)){g.lineWidth=8;for(const x of[L,R]){g.beginPath();g.moveTo(x-16,Y);g.lineTo(x+16,Y);g.stroke()}}
  else if(E=='laugh'){g.lineWidth=9;for(const[x,s]of[[L,1],[R,-1]]){g.beginPath();g.moveTo(x-14*s,Y-14);g.lineTo(x+12*s,Y);g.lineTo(x-14*s,Y+14);g.stroke()}}
  else if(E=='love'||E=='closed'){arc(L,1);arc(R,1)}
  else if(E=='tired'){arc(L,0);arc(R,0)}
  else if(E=='shock'){eye(L,17,23);eye(R,17,23)}
  else if(E=='smug'||E=='flat'||E=='sus'){for(const x of[L,R]){eye(x,15,17);if(E=='sus'&&x==R)continue;g.save();g.globalCompositeOperation='destination-out';g.fillRect(x-24,Y-26,48,E=='flat'?18:20);g.restore();g.lineWidth=7;g.beginPath();g.moveTo(x-20,Y-6);g.lineTo(x+20,Y-6);g.stroke()}}
  else{eye(L,14,19);eye(R,14,19)}
  if(E=='angry'){brow(L,12,8,12);brow(R,-12,8,12)}
  if(E=='worry'||E=='sad'||E=='cry'){brow(L,-9);brow(R,9)}
  if(E=='shock'){brow(L,-4,-14);brow(R,4,-14)}
  if(E=='sus'){brow(L,8,8,10);brow(R,-2,-12,10)}
  if(E=='smug'){brow(L,2,4);brow(R,-9,-8)}
  if(E=='think'){brow(L,-2,-8);brow(R,6,2)}
  if(E=='grin'||E=='happy'){brow(L,-3,-6,7);brow(R,3,-6,7)}
  if(E=='cry'){g.fillStyle='#6cc4f2';for(const x of[L-6,R+6]){g.beginPath();g.ellipse(x,Y+44,9,18,0,0,7);g.fill()}g.fillStyle=K}
  const M=184,open=(w,h)=>{g.fillStyle='#5a1512';g.beginPath();g.ellipse(128,M,w,h,0,0,7);g.fill();g.save();g.clip();g.fillStyle='#e85a4a';g.beginPath();g.ellipse(128,M+h*.75,w*.7,h*.55,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(128-w,M-h,w*2,h*.38);g.restore();g.lineWidth=6;g.strokeStyle=K;g.beginPath();g.ellipse(128,M,w,h,0,0,7);g.stroke()};
  const curve=(d,w=34)=>{g.lineWidth=9;g.strokeStyle=K;g.beginPath();g.moveTo(128-w,M-d*.4);g.quadraticCurveTo(128,M+d,128+w,M-d*.4);g.stroke()};
  const grin=()=>{g.fillStyle='#fff';g.strokeStyle=K;g.lineWidth=8;g.beginPath();g.moveTo(90,M-12);g.quadraticCurveTo(128,M-6,166,M-12);g.quadraticCurveTo(160,M+24,128,M+24);g.quadraticCurveTo(96,M+24,90,M-12);g.fill();g.stroke()};
  if(mouth==2)open(26,20);else if(mouth==1)open(22,11);
  else if(E=='laugh'){g.fillStyle='#5a1512';g.lineWidth=7;g.beginPath();g.moveTo(88,M-14);g.lineTo(168,M-14);g.quadraticCurveTo(164,M+32,128,M+32);g.quadraticCurveTo(92,M+32,88,M-14);g.fill();g.stroke();g.fillStyle='#e85a4a';g.beginPath();g.ellipse(128,M+18,22,10,0,0,7);g.fill()}
  else if(E=='grin')grin();else if(E=='shock')open(15,19);
  else if('happy love closed'.includes(E))curve(22);else if(E=='smug'){g.lineWidth=9;g.beginPath();g.moveTo(100,M+2);g.quadraticCurveTo(140,M+14,164,M-10);g.stroke()}
  else if('sad cry angry worry'.includes(E))curve(E=='worry'?-12:-20,28);else if(E=='tired')open(12,8);
  else{g.lineWidth=9;g.beginPath();g.moveTo(104,M);g.lineTo(152,M);g.stroke()}
  if(extra=='stache'){g.fillStyle='#3a2415';for(const s of[-1,1]){g.beginPath();g.moveTo(128,152);g.bezierCurveTo(128+s*20,140,128+s*50,150,128+s*62,136);g.bezierCurveTo(128+s*60,176,128+s*22,176,128,164);g.fill()}}
  if(extra=='glasses'){g.strokeStyle='#5b2a86';g.lineWidth=9;for(const x of[L,R]){g.beginPath();g.arc(x,Y,34,0,7);g.stroke()}g.beginPath();g.moveTo(L+34,Y);g.lineTo(R-34,Y);g.stroke()}
  if(extra=='beard'){g.fillStyle='#f1ede4';g.beginPath();g.moveTo(84,164);g.quadraticCurveTo(128,144,172,164);g.quadraticCurveTo(128,172,84,164);g.fill()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return fc[k]=t}

// ---------- logos ----------
export function logo(g,kind,x,y,r){g.save();g.translate(x,y);g.scale(r/50,r/50);
  if(kind=='orange'){g.fillStyle='#fff3df';g.beginPath();g.arc(0,0,50,0,7);g.fill();g.fillStyle='#ff8a1f';g.beginPath();g.arc(0,0,43,0,7);g.fill();g.fillStyle='#ffc46b';for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(0,-5);g.lineTo(11,-33);g.quadraticCurveTo(0,-39,-11,-33);g.fill();g.restore()}}
  else if(kind=='crown'){g.fillStyle='#ffd34d';g.beginPath();g.arc(0,0,48,0,7);g.fill();g.fillStyle='#4b2382';g.beginPath();g.moveTo(-28,20);g.lineTo(-32,-14);g.lineTo(-14,2);g.lineTo(0,-24);g.lineTo(14,2);g.lineTo(32,-14);g.lineTo(28,20);g.fill()}
  else if(kind=='mega'){g.fillStyle='#ffd34d';g.beginPath();g.arc(0,0,48,0,7);g.fill();g.fillStyle='#4b2382';g.font='900 64px Inter';g.textAlign='center';g.textBaseline='middle';g.fillText('M',0,4)}
  else{g.fillStyle='#143f45';g.beginPath();g.arc(0,0,50,0,7);g.fill();g.fillStyle='#ffd84d';g.beginPath();g.ellipse(0,4,40,34,0,0,7);g.fill();g.fillStyle='#4fae4a';g.beginPath();g.ellipse(10,-34,16,7,-.5,0,7);g.fill();g.fillStyle='#12203a';g.fillRect(-34,-10,30,17);g.fillRect(4,-10,30,17);g.fillRect(-6,-9,12,5);g.fillStyle='#8fd0ff';g.fillRect(-28,-6,8,4);g.fillRect(10,-6,8,4);g.strokeStyle='#12203a';g.lineWidth=5;g.beginPath();g.arc(0,8,18,.4,2.7);g.stroke()}
  g.restore()}
const lt={};export function logoTex(k){if(lt[k])return lt[k];const c=document.createElement('canvas');c.width=c.height=128;logo(c.getContext('2d'),k,64,64,62);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return lt[k]=t}

// ---------- cast ----------
const SK=['#f6cfa9','#b9774a','#8a5433','#efc39b'];
const D={
 m:{skin:'#f8d2ab',hair:['shag','#d9a564'],top:'#fafafa',legs:'#26304f',fr:1,sleeve:1},
 u:{skin:'#f8d2ab',hair:['shag','#d9a564'],top:'#ff8a2a',legs:'#26304f',fr:1,sleeve:1,extra:'stache',cap:1,badge:'orange'},
 n:{skin:'#f8d2ab',hair:['shag','#d9a564'],top:'#ff8a2a',legs:'#26304f',fr:1,sleeve:1,cap:1,badge:'orange'},
 x:{skin:'#a9673f',hair:['curly','#2a1f24'],top:'#2fb9a3',legs:'#26304f',phones:1},
 b:{skin:'#c98a5b',hair:['quiff','#33231f'],top:'#5a2f9c',legs:'#2a2d3c',sleeve:1,collar:1,badge:'crown'},
 o:{skin:'#c58453',hair:['short','#33221c'],top:'#ff7d1f',legs:'#2f62b5',cap:1,s:.74,badge:'orange'},
 p:{skin:'#c58453',hair:['tails','#33221c'],top:'#ffb45e',legs:'#ff7d1f',s:.62,extra:'glasses',badge:'orange'},
 g:{skin:'#f3c79d',hair:['quiff','#f2c550'],top:'#4b2478',legs:'#38195c',tie:'#ffd34d',s:1.14},
 w:{skin:'#eebd92',hair:['short','#eceae2'],top:'#77894a',legs:'#6a4d33',hat:1,s:1.04,extra:'beard'},
 d:{skin:'#f3c49a',hair:['short','#6e4b31'],top:'#3d8fd1',legs:'#3b3f55',s:1.12},
 t:{skin:'#f3c79d',hair:['quiff','#f2c550'],top:'#ff8a2a',legs:'#38195c',s:1.14,sleeve:1,cap:1,badge:'orange'},
 t2:{skin:'#f3c79d',hair:['quiff','#f2c550'],top:'#ff8a2a',legs:'#38195c',s:1.14,sleeve:1,cap:1,badge:'orange',extra:'stache'},
 yw:{skin:'#eebd92',hair:['short','#7a4a2a'],top:'#9bb35a',legs:'#6a4d33',hat:1,s:.74},
 yg:{skin:'#f3c79d',hair:['quiff','#f2c550'],top:'#f4f0e4',legs:'#38195c',s:.74,sleeve:1},
 a1:{skin:'#f6d3bd',hair:['bun','#c3202e'],top:'#b81d2c',legs:'#5c1119',leaf:1,tie:'#7ac74f'},
 a2:{skin:'#c99a78',hair:['curly','#6d3fa8'],top:'#274d33',legs:'#1c3323',leaf:1,tie:'#a77be0'},
 a3:{skin:'#7d5233',hair:['shag','#4a2e1a'],top:'#29231f',legs:'#1a1614',extra:'beard',tie:'#f4efe4'},
 y:{skin:'#f6cba4',hair:['bun','#8d3d2b'],top:'#ea6a5e',legs:'#26304f',s:1.08,sleeve:1},
 j:{skin:'#ee8d6c',hair:['shag','#b5672c'],top:'#6fc7e8',legs:'#e95c4b',sleeve:1},
 c1:{skin:'#8a5433',hair:['tails','#2a1b18'],top:'#ff8fb5',legs:'#8a4fc0',s:.68},
 c2:{skin:'#f6cfa9',hair:['short','#a14f24'],top:'#4f9be0',legs:'#3a3f52'},
 c3:{skin:'#b9774a',hair:['bun','#2a1b18'],top:'#f3c63f',legs:'#4a7c59'},
 c4:{skin:'#efc39b',hair:['quiff','#caa04a'],top:'#59b36b',legs:'#3a3f52',s:.8},
 c5:{skin:'#8a5433',hair:['curly','#1d1719'],top:'#e25b4c',legs:'#3a3f52'},
 c6:{skin:'#f6cfa9',hair:['shag','#7a4a2a'],top:'#7c9a4b',legs:'#5b4634',s:.7,fr:1},
};
export function makeChar(id){const d=D[id];const root=new T.Group(),body=new T.Group();root.add(body);root.userData.id=id;
  const C={root,body,id,scale:d?.s||1};
  if(id=='l'||id=='k')return lemon(C,id);
  const skin=mat(d.skin),top=mat(d.top),legs=mat(d.legs),shoe=mat('#2b2b33');
  const leg=x=>{const p=new T.Group();p.position.set(x,2,0);p.add(mesh(rbox(.96,1.8,.96),legs,0,-.92,0),mesh(rbox(1,.3,1.15),shoe,0,-1.85,.06));body.add(p);return p};
  C.legL=leg(-.5);C.legR=leg(.5);
  const up=new T.Group();up.position.y=2;body.add(up);C.up=up;
  up.add(mesh(rbox(2,2,1.02,.16),top,0,1,0));
  if(d.badge){const b=new T.Mesh(new T.PlaneGeometry(.6,.6),new T.MeshBasicMaterial({map:logoTex(d.badge),transparent:true}));b.position.set(.45,1.45,.525);up.add(b)}
  if(d.tie){const w=mat('#fff');up.add(mesh(new T.BoxGeometry(.62,1.1,.06),w,0,1.44,.5),mesh(new T.BoxGeometry(.22,1.05,.08),mat(d.tie),0,1.4,.53));for(const s of[-1,1]){const q=mesh(new T.BoxGeometry(.3,1.2,.08),mat('#6a38a3'),s*.36,1.45,.52);q.rotation.z=s*-.22;up.add(q)}}
  if(d.collar)for(const s of[-1,1]){const q=mesh(rbox(.62,.24,.3,.06),mat('#fff'),s*.34,1.98,.38);q.rotation.z=s*.35;up.add(q)}
  if(id=='y')up.add(mesh(new T.TorusGeometry(.42,.03,6,20),mat('#ffe9b8'),0,1.75,.5));
  if(id=='x')for(const s of[-1,1])up.add(mesh(new T.CylinderGeometry(.03,.03,.6),mat('#e8fffa'),s*.2,1.45,.55));
  const arm=s=>{const p=new T.Group();p.position.set(s*1.5,1.85,0);p.rotation.order='ZXY';
    p.add(mesh(rbox(.96,2,.96,.14),d.sleeve?skin:top,0,-.85,0));if(d.sleeve)p.add(mesh(rbox(1.02,.85,1.02,.14),top,0,-.26,0));else p.add(mesh(rbox(.98,.5,.98,.12),skin,0,-1.62,0));
    up.add(p);return p};
  C.armL=arm(-1);C.armR=arm(1);
  const head=new T.Group();head.position.y=2.02;up.add(head);C.head=head;const hh=new T.Group();hh.position.y=.62;head.add(hh);
  hh.add(mesh(new RoundedBoxGeometry(1.36,1.22,1.24,4,.34),skin));
  C.face=new T.Mesh(new T.PlaneGeometry(1.16,1.16),new T.MeshBasicMaterial({transparent:true}));C.face.position.set(0,-.06,.628);hh.add(C.face);
  {const h=mesh(HAIR[d.hair[0]](),mat(d.hair[1],{shininess:35}));if(d.cap){d.hair[0]=='shag'?h.scale.set(.95,.72,.95):h.scale.set(.98,.7,.9);h.position.y=-.04}hh.add(h)}
  if(d.phones){const k=mat('#2a3147'),w=mat('#f4d9b0');const b=mesh(new T.TorusGeometry(.8,.07,8,24,Math.PI),k,0,.16,-.02);hh.add(b);for(const s of[-1,1]){const e=mesh(new T.CylinderGeometry(.3,.3,.2,18),k,s*.78,0,0);e.rotation.z=1.57;const e2=mesh(new T.CylinderGeometry(.2,.2,.22,18),w,s*.8,0,0);e2.rotation.z=1.57;hh.add(e,e2)}}
  if(d.cap){const o=mat('#ff8420');hh.add(mesh(new T.SphereGeometry(.84,20,10,0,6.3,0,1.45),o,0,.3,-.04));const br=mesh(new T.CylinderGeometry(.62,.66,.09,20),o,0,.36,.6);br.scale.set(1,1,.8);hh.add(br);const sl=new T.Mesh(new T.CircleGeometry(.24,20),new T.MeshBasicMaterial({map:logoTex('orange'),transparent:true}));sl.position.set(0,.72,.74);sl.rotation.x=-.45;hh.add(sl);const lf=mesh(sph(8,6),mat('#55a944'),.1,1.16,-.04);lf.scale.set(.2,.06,.1);hh.add(lf)}
  if(d.leaf){for(const s of[-1,1]){const l=mesh(sph(),mat('#5cab50'),s*.3,d.hair[0]=='bun'?1.42:1.02,0);l.scale.set(.36,.07,.17);l.rotation.z=s*.5;hh.add(l)}}
  if(d.hat){const s=mat('#e9c983');hh.add(mesh(new T.CylinderGeometry(1.25,1.3,.09,26),s,0,.5,0),mesh(new T.CylinderGeometry(.62,.78,.55,22),s,0,.8,0),mesh(new T.CylinderGeometry(.78,.79,.14,22),mat('#b5483a'),0,.6,0))}
  C.setFace=(e,m,b)=>{const t=face(e,m,b,d.fr||0,d.extra||'');if(C.face.material.map!==t){C.face.material.map=t;C.face.material.needsUpdate=true}};
  root.scale.setScalar(C.scale);C.headY=(2+2.02+.62)*C.scale;return C}
function lemon(C,id){const y=mat(id=='l'?'#ffd93d':'#f6d23a',{shininess:40}),pants=mat(id=='l'?'#17726c':'#5a2f9c'),{body}=C;
  const leg=x=>{const p=new T.Group();p.position.set(x,1.4,0);p.add(mesh(rbox(.8,1.4,.8),pants,0,-.6,0),mesh(rbox(.9,.3,1.1),mat('#fff'),0,-1.25,.1));body.add(p);return p};C.legL=leg(-.55);C.legR=leg(.55);
  const up=new T.Group();up.position.y=2.9;body.add(up);C.up=up;C.head=new T.Group();up.add(C.head);
  const b=mesh(new T.SphereGeometry(1.75,26,20),y);b.scale.set(1.04,1,.86);C.head.add(b);const n=mesh(sph(),y,0,1.72,0);n.scale.set(.42,.34,.42);C.head.add(n);
  const lf=mesh(sph(),mat('#4fae4a'),.5,2.05,0);lf.scale.set(.6,.13,.3);lf.rotation.z=.4;C.head.add(lf);
  const dk=mat('#131a33',{shininess:90,specular:0x99bbff});for(const s of[-1,1])C.head.add(mesh(rbox(.98,.58,.2,.1),dk,s*.58,.42,1.46));C.head.add(mesh(new T.BoxGeometry(.4,.12,.12),dk,0,.52,1.52));
  for(const s of[-1,1]){const gl=mesh(new T.BoxGeometry(.32,.07,.02),new T.MeshBasicMaterial({color:'#bfe6ff'}),s*.58-.12,.52,1.575);gl.rotation.z=.6;gl.castShadow=false;C.head.add(gl)}
  const sm=k=>{const q=mesh(new T.TorusGeometry(.5,.065,8,20,2.2),mat('#131a33'),0,k>0?-.18:-.95,1.43);q.rotation.z=k>0?Math.PI+.47:.47;q.rotation.x=k>0?.22:.4;C.head.add(q);return q};const s1=sm(1),s2=sm(-1);
  const arm=s=>{const p=new T.Group();p.position.set(s*1.75,.2,0);p.rotation.order='ZXY';p.add(mesh(rbox(.7,1.7,.7,.2),y,0,-.7,0),mesh(rbox(.82,.55,.82,.2),mat('#fff'),0,-1.5,0));up.add(p);return p};C.armL=arm(-1);C.armR=arm(1);
  if(id=='k'){const t=mesh(new T.BoxGeometry(.7,.42,.05),mat('#fff'),.7,-.75,1.33);t.rotation.set(.4,.35,0);C.head.add(t)}
  C.setFace=e=>{const bad='angry tired sad shock worry'.includes(e);s1.visible=!bad;s2.visible=bad};C.headY=3.1;return C}

// ---------- poses. t = seconds since shot start, ph = per-actor phase ----------
export function pose(C,act,t,ph,talk){const{armL:L,armR:R,legL,legR,up,head,body}=C,s=Math.sin,P=Math.PI;
  for(const a of[L,R,legL,legR,up,head,body])a.rotation.set(0,0,0);body.position.set(0,0,0);body.scale.set(1,1,1);
  const br=s(t*2.2+ph);body.scale.y=1+.008*br;head.rotation.z=.035*s(t*1.1+ph);head.rotation.y=.07*s(t*.8+ph*2);
  L.rotation.z=-.1-.03*br;R.rotation.z=.1+.03*br;
  const [a]=act.split('=');const e=Math.min(1,t*4),o=1-Math.pow(1-e,3);
  const both=(x,z=0)=>{L.rotation.x=R.rotation.x=x;L.rotation.z=-z;R.rotation.z=z};
  switch(a){
   case'wave':R.rotation.z=o*(2.55+.35*s(t*9));break;
   case'point':R.rotation.x=-o*(1.5+.1*s(t*5));R.rotation.z=-.1;head.rotation.x=.06;up.rotation.y=-.14*o;break;
   case'cheer':case'armsup':both(-.15,o*(2.6+.25*s(t*(a=='cheer'?11:4)+ph)));if(a=='cheer')body.position.y=Math.abs(s(t*6+ph))*.8;break;
   case'cross':L.rotation.set(-1.25*o,0,.62*o);R.rotation.set(-1.35*o,0,-.62*o);break;
   case'hips':L.rotation.set(.1,0,-.62*o);R.rotation.set(.1,0,.62*o);up.rotation.x=-.05;break;
   case'hold':case'give':both(-(a=='give'?1.45:1.12)*o-.04*br,-.22);break;
   case'sip':R.rotation.set(-1.95*o,0,-.45);head.rotation.x=.1;break;
   case'write':case'count':case'type':L.rotation.set(-1.15,0,.3);R.rotation.set(-1.2+.1*s(t*13),0,-.35+.09*s(t*8));head.rotation.x=.2;break;
   case'shake':R.rotation.x=-1.3+.14*s(t*10);break;
   case'slump':up.rotation.x=.22*o;head.rotation.x=.32*o;L.rotation.x=R.rotation.x=-.25;break;
   case'sit':legL.rotation.x=legR.rotation.x=-1.5;body.position.y=-.95;both(-.75,-.05);head.rotation.x=.08;break;
   case'walk':case'run':{const f=a=='run'?13:7.5,m=a=='run'?1.05:.6;legL.rotation.x=m*s(t*f);legR.rotation.x=-m*s(t*f);L.rotation.x=-m*s(t*f);R.rotation.x=m*s(t*f);body.position.y=Math.abs(s(t*f))*.16;if(a=='run')up.rotation.x=.18;break}
   case'sneak':up.rotation.x=.25;both(-.9,-.1);body.position.y=-.3+.06*s(t*3);head.rotation.y=.35*s(t*1.5);break;
  }
  if(talk>0){head.rotation.x+=-.05*talk+.05*s(t*7);body.position.y+=.03*talk;if(a=='idle'||a=='hips'){R.rotation.x=-.75-.28*s(t*5.2+ph);R.rotation.z=.12;L.rotation.x=-.35-.2*s(t*4.1)}}
}
