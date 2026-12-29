/* Five left. Sections: data, state, world, field, combat, cars, crew, zombies, clock, drawing, input, HUD, panels, save, loop.
   Needs three.js, gfx.js (screen effects), town.js (surfaces), rig.js (people) and cars.js. */
{
const $=id=>document.getElementById(id), {sin,cos,abs,min,max,hypot,random,floor,PI}=Math;
const rnd=(a,b)=>a+random()*(b-a), ri=(a,b)=>floor(rnd(a,b+1)), pick=a=>a[floor(random()*a.length)], clamp=(v,a,b)=>max(a,min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer: coarse)').matches;

/* ---------- data ---------- */
const DAY=120, NIGHT=55, CAMP=14, HALF=78;
const ICON={
 food:'M7 3h10v3H7zM6 7h12v14H6zm2 4v5h8v-5z',
 scrap:'M10 2h4l.6 3 2.6 1.5L20 5.500l2 3.500-2.300 2v3l2.300 2-2 3.500-2.800-1L14.600 20l-.6 2h-4l-.6-3-2.600-1.500-2.800 1-2-3.500 2.300-2v-3l-2.300-2 2-3.500 2.800 1L9.400 5zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
 ammo:'M4 9l2-5 2 5v11H4zM10 9l2-5 2 5v11h-4zM16 9l2-5 2 5v11h-4z',
 meds:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 chems:'M8 2h8v3h-1v4l6 11-1 2H4l-1-2 6-11V5H8z',
 notes:'M5 2h10l4 4v16H5zm3 7v2h8V9zm0 4v2h8v-2zm0 4v2h5v-2z',
 blood:'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z',
 core:'M12 1l9 6v10l-9 6-9-6V7zm0 6a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
 vial:'M8 1h8v3h-1v14a3 3 0 0 1-6 0V4H8z'};
const icon=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k]}"/></svg>`;
const ITEM={food:['Food',4,0xd9a441],scrap:['Scrap',4,0xa9b0ad],ammo:['Ammo',24,0xe0c15a],meds:['Bandages',3,0xf4f0e6],chems:['Chemicals',3,0x56dcc6],notes:['Lab notes',3,0xe9dcb4],blood:['Zombie blood',5,0x7a9a3a],core:["Patient Zero's sample",1,0xff5436]};
const CREW=[
 {name:'Juno',skill:'Runs faster. Salvages twice as fast.',job:'salvage',best:'salvage',skin:0xc98a5e,hair:0x2a1a14,top:0xe8b23a,leg:0x3c4a5c},
 {name:'Otis',skill:'Takes less damage. Repairs twice as fast.',job:'repair',best:'repair',skin:0x7a4c33,hair:0x17120f,top:0xd9603a,leg:0x4a4238},
 {name:'Priya',skill:'Bandages heal double. Lab work twice as fast.',job:'lab',best:'lab',skin:0xb87b52,hair:0x1c1418,top:0xeeeae0,leg:0x2f6a6a},
 {name:'Kane',skill:'Hits harder. Guards twice as fast.',job:'guard',best:'guard',skin:0xe6b48e,hair:0x8a5a2c,top:0x5a6b3c,leg:0x33332e},
 {name:'Wren',skill:'Searches faster. Farms twice as fast.',job:'farm',best:'farm',skin:0xf0c8a4,hair:0xb5432a,top:0x7a4d7e,leg:0x51607a}];
const JOB={guard:'Guard',farm:'Farm',salvage:'Salvage',repair:'Repair',lab:'Lab',follow:'Come with me'};
const POST={farm:[8,8],salvage:[8,-8],lab:[-8,-8],repair:[-8,8],guard:[0,9]};
const GUN={bat:{n:'Bat',d:2.2,t:.42,r:2.3},pistol:{n:'Pistol',d:2.2,t:.27,r:16},shotgun:{n:'Shotgun',d:2.4,t:.8,r:11,p:6}};
const BUILD=[
 {k:'pistol',n:'Pistol',d:'Shoots from range. Uses 1 ammo.',c:{scrap:5}},
 {k:'pockets',n:'Deep pockets',d:'Nine slots for everyone, up from six.',c:{scrap:8}},
 {k:'ammo',n:'Box of ammo',d:'Makes 14 ammo.',c:{scrap:2},many:1},
 {k:'fence',n:'Stronger fence',d:'Tougher panels all the way round. Two levels.',c:{scrap:10},lv:2},
 {k:'nails',n:'Nails in the bat',d:'The bat hits 70% harder.',c:{scrap:6}},
 {k:'turret',n:'Corner turret',d:'Shoots on its own. Up to four.',c:{scrap:9,ammo:10},lv:4},
 {k:'shotgun',n:'Shotgun',d:'Clears a crowd up close. Uses 2 ammo.',c:{scrap:14}}];
const STAGE=[
 {n:'Collect blood',d:'Zombies drop it when they fall.',c:{blood:12},w:40},
 {n:'Read the research',d:'The university still has its lab notes.',c:{notes:8},w:60},
 {n:'Mix the serum',d:'The hospital has chemicals and bandages.',c:{chems:10,meds:3},w:80},
 {n:'Finish the cure',d:'Needs a sample from Patient Zero, in the crater south of camp.',c:{core:1},w:120}];
const LOOT={
 hospital:[['chems',1,2,5],['meds',1,1,3],['food',1,1,1]], university:[['notes',1,1,6],['chems',1,1,1],['food',1,2,1]],
 market:[['food',2,3,7],['scrap',1,2,2],['meds',1,1,1]], hardware:[['scrap',2,4,7],['ammo',6,10,3]],
 police:[['ammo',10,16,6],['meds',1,1,2],['scrap',1,2,2]], house:[['food',1,2,4],['scrap',1,2,3],['ammo',5,8,2],['meds',1,1,1]], car:[['scrap',1,2,6],['ammo',4,6,2],['food',1,1,1]]};
const ZT={
 walker:{hp:5,s:2.3,d:8,r:.42,k:1},runner:{hp:3.5,s:5,d:6,r:.38,k:.92},brute:{hp:24,s:1.9,d:18,r:.7,k:1.5},boss:{hp:170,s:3.1,d:22,r:1,k:2.3}};

/* ---------- state ---------- */
let S, mode='title', Z=[], drops=[], parts=[], trac=[], floats=[], T=0, shake=0, flash=0, spawnLeft=0, spawnT=0, boss=null, weapon='bat', lastSafe=0;
const newState=()=>({v:1,day:1,t:0,me:0,kills:0,stage:0,work:0,brewing:false,won:false,stock:{food:8,scrap:0,ammo:20,meds:2,chems:0,notes:0,blood:0,core:0},
 up:{},fence:[],loot:[],crew:CREW.map((c,i)=>({i,hp:100,x:cos(i*1.26+.3)*3.4,z:sin(i*1.26+.3)*3.4,job:c.job,dead:false,down:0,pocket:[]}))});
const live=s=>({yaw:0,ph:0,cd:0,swing:0,hurt:0,mv:0,prog:0,rev:0,...s});
const me=()=>S.crew[S.me], cap=()=>S.up.pockets?9:6, inCamp=o=>abs(o.x)<CAMP&&abs(o.z)<CAMP, ok=s=>!s.dead&&!s.down;
const fenceMax=()=>[170,290,440][S.up.fence||0];
const isNight=()=>S.t>DAY||(S.stage===3&&S.brewing);
const has=(s,k)=>s.pocket.reduce((a,p)=>a+(p&&p.k===k?p.n:0),0);
function put(s,k,n){ // returns what did not fit
 const m=ITEM[k][1];
 for(const p of s.pocket)if(p.k===k&&p.n<m){const q=min(n,m-p.n);p.n+=q;n-=q}
 while(n>0&&s.pocket.length<cap()){const q=min(n,m);s.pocket.push({k,n:q});n-=q}
 return n}
function take(s,k,n){for(let i=s.pocket.length;i--&&n>0;){const p=s.pocket[i];if(p.k!==k)continue;const q=min(n,p.n);p.n-=q;n-=q;if(!p.n)s.pocket.splice(i,1)}}

/* ---------- sound ---------- */
let AC=null,muted=false,noiseBuf;
function audio(){if(AC||muted)return;try{AC=new (window.AudioContext||webkitAudioContext)();noiseBuf=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1}catch(e){AC=null}}
function tone(f,f2,t,v=.12,type='square',del=0){if(!AC||muted)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+del;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+t)}
function hiss(t,v,fr){if(!AC||muted)return;const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter(),n=AC.currentTime;s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=fr;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(f).connect(g).connect(AC.destination);s.start(n);s.stop(n+t)}
const sfx={shot:()=>{hiss(.13,.28,2600);tone(220,60,.09,.1)},boom:()=>{hiss(.3,.5,1400);tone(120,35,.22,.2)},swing:()=>hiss(.1,.09,900),thud:()=>{hiss(.09,.3,500);tone(140,50,.09,.16,'triangle')},
 get:()=>{tone(520,780,.08,.07,'triangle');tone(780,1040,.1,.07,'triangle',.07)},stash:()=>[392,494,587].forEach((f,i)=>tone(f,f,.14,.07,'triangle',i*.07)),bad:()=>tone(200,110,.25,.1,'sawtooth'),
 ouch:()=>tone(260,120,.15,.12,'sawtooth'),groan:()=>tone(rnd(80,120),55,.6,.05,'sawtooth'),build:()=>{hiss(.05,.3,3000);tone(660,880,.16,.09,'triangle',.08)},night:()=>[196,185,147].forEach((f,i)=>tone(f,f,.5,.09,'sawtooth',i*.35)),dawn:()=>[262,330,392,523].forEach((f,i)=>tone(f,f,.3,.08,'triangle',i*.13))};

/* ---------- renderer ---------- */
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(min(devicePixelRatio,touch?1.5:2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(40,1,.5,240);scene.fog=new THREE.Fog(0xd9b08c,34,95);scene.background=new THREE.Color();
const hemi=new THREE.HemisphereLight(0xffffff,0x887755,.6), sun=new THREE.DirectionalLight(0xffffff,1);
sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1024:2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.045;Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:110});
const fire=new THREE.PointLight(0xff8a3c,0,24,1.6), lamp=new THREE.PointLight(0xffe2b8,0,20,1.4);fire.position.set(0,2.2,0);
const beam=new THREE.SpotLight(0xfff0d0,0,34,.55,.55,1.2);
scene.add(hemi,sun,sun.target,fire,lamp,beam,beam.target);scene.environment=CARS.sky(R);
const post=GFX.post(R);post.level=touch?1:2;
const colors=new Map(), C=h=>{let c=colors.get(h);if(!c)colors.set(h,c=new THREE.Color(h).convertSRGBToLinear());return c};
const M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), V=new THREE.Vector3(), W=new THREE.Vector3(), PAT=TOWN.PAT;
class Batch{ // boxes, cylinders and stones are drawn as copies of one shape
 constructor(n,geo,mat,shadow,pats){this.m=new THREE.InstancedMesh(geo,mat,n);this.n=0;this.max=n;this.pat=0;if(pats){this.p=new THREE.InstancedBufferAttribute(new Float32Array(n),1);geo.setAttribute('pat',this.p)}this.m.setColorAt(0,C(0xffffff));this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=shadow;scene.add(this.m)}
 push(mat,hex){if(this.n>=this.max)return;this.m.setMatrixAt(this.n,mat);if(this.p)this.p.array[this.n]=this.pat;this.m.setColorAt(this.n++,C(hex))}
 box(x,y,z,sx,sy,sz,hex,ry=0,rx=0,rz=0,P){Q.setFromEuler(E.set(rx,ry,rz));M.compose(V.set(x,y,z),Q,W.set(sx,sy,sz));if(P)M.premultiply(P);this.push(M,hex)}
 done(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true;if(this.p)this.p.needsUpdate=true}}
const stoneGeo=()=>{const g=new THREE.IcosahedronGeometry(.5,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.13*sin(p.getX(i)*9)+.11*sin(p.getY(i)*11+2)+.1*sin(p.getZ(i)*8+1);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return g};
const boxMat=TOWN.boxMaterial(), rndMat=TOWN.roundMaterial(), cylGeo=()=>new THREE.CylinderGeometry(.42,.5,1,10);
const still=new Batch(7000,GFX.bevelBox(),boxMat,true,true), dyn=new Batch(900,GFX.bevelBox(),boxMat,true,true), cyl=new Batch(1500,cylGeo(),rndMat,true), stone=new Batch(900,stoneGeo(),rndMat,true), bits=new Batch(400,stoneGeo(),rndMat,false), vials=new Batch(60,cylGeo(),new THREE.MeshStandardMaterial({roughness:.25}),true);
const glow=new Batch(400,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(1.7,1.7,1.7),fog:false}),false), orbs=new Batch(120,new THREE.IcosahedronGeometry(.5,2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.6,1.6),fog:false}),false);
const flame=TOWN.puff(true,scene), smoke=TOWN.puff(false,scene), blood=TOWN.splats(scene);TOWN.campfire(scene);
/* a pole or log between two points */
function pole(x0,y0,z0,x1,y1,z1,r,hex,b=cyl){V.set(x1-x0,y1-y0,z1-z0);const l=V.length();Q.setFromUnitVectors(W.set(0,1,0),V.normalize());M.compose(V.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),Q,W.set(r*2,l,r*2));b.push(M,hex)}

/* ---------- world ---------- */
let seed=11;const sr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)}; // the town is the same every game
const solids=[], boxes=[], signs=[], glassAt=[], tufts=[], leafs=[];
const solid=(x,z,w,d,o={})=>{const s={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,...o};solids.push(s);return s};
const H=(n,loot,x,z,w,d,wall,floor,crates)=>({n,loot,x,z,w,d,wall,floor,crates});
const PLACES=[
 H('Hospital','hospital',-20,-53,26,16,0xd8d6c8,'#8fa39d',11), H('University','university',38,-55,26,16,0xa65a43,'#a08a68',10),
 H('Supermarket','market',57,-13,18,20,0x4f8f8b,'#b0a793',11), H('Hardware','hardware',-57,-10,18,18,0xd09a3f,'#8a8175',10), H('Police','police',-51,46,20,14,0x5b7390,'#8b8f8e',9),
 ...[[23,-23],[-23,-23],[23,23],[-23,23],[20,48],[40,50],[60,40],[-22,50],[62,15],[-62,16],[-56,-46],[66,-46]].map((p,i)=>H('House','house',...p,10,8,[0xc7a27a,0x8f9d78,0xb9735a,0xcbbf9d][i%4],['#93714f','#7d6a55'][i%2],3))];
const gtex=document.createElement('canvas');gtex.width=gtex.height=2048;
{ // ground painting
 const g=gtex.getContext('2d'),K=2048/160,r=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect((x+80)*K,(z+80)*K,w*K,d*K)},sp=(n,f)=>{for(let i=0;i<n;i++)f(sr(-80,80),sr(-80,80))};
 r(-80,-80,160,160,'#6f6c49');
 const blot=(x,z,q,c)=>{g.fillStyle=c;g.beginPath();g.ellipse((x+80)*K,(z+80)*K,q*K,q*K*sr(.5,1),sr(0,3),0,7);g.fill()};
 sp(2600,(x,z)=>blot(x,z,sr(.4,2.4),pick(['#5d613a30','#8a835630','#4f55302e','#8f805a2a','#6a553a26'])));
 const road=(x,z,w,d)=>{r(x-1,z-1,w+2,d+2,'#a39a88');r(x,z,w,d,'#5c5753')};
 road(-37,-37,74,6);road(-37,31,74,6);road(-37,-37,6,74);road(31,-37,6,74);
 road(-3.500,-80,7,62);road(-3.500,18,7,34);road(-80,-3.500,62,7);road(18,-3.500,62,7);
 r(-37,-37,74,6,'#5c5753');r(-37,31,74,6,'#5c5753');r(-37,-37,6,74,'#5c5753');r(31,-37,6,74,'#5c5753');
 for(let i=-78;i<78;i+=4){if(abs(i)>19){if(i<50)r(-.12,i,.25,2,'#d8c98f');r(i,-.12,2,.25,'#d8c98f')}if(abs(i)<30){for(const q of[-34,34]){r(i,q,2,.2,'#cfc6a6');r(q,i,.2,2,'#cfc6a6')}}}
 for(let i=0;i<150;i++){g.strokeStyle='#45413e';g.lineWidth=2;let x=sr(-78,78),z=pick([-34,34,0,0])+sr(-3,3);if(i%2)[x,z]=[z,x];if(abs(x)<17&&abs(z)<17||z>50)continue;g.beginPath();g.moveTo((x+80)*K,(z+80)*K);for(let j=0;j<4;j++){x+=sr(-1,1);z+=sr(-1,1);g.lineTo((x+80)*K,(z+80)*K)}g.stroke()}
 r(-15.500,-15.500,31,31,'#766650');for(let i=0;i<500;i++)blot(sr(-14.5,14.5),sr(-14.5,14.5),sr(.2,1.4),pick(['#5c4c3a34','#8d7a602c','#4f42342a']));for(let i=0;i<260;i++){const a=sr(0,6.3),q=sr(3,12);blot(cos(a)*q,sin(a)*q,sr(.05,.16),'#4e3d2c55')}
 for(const p of PLACES){r(p.x-p.w/2-1,p.z-p.d/2-1,p.w+2,p.d+2,'#a39a88');r(p.x-p.w/2,p.z-p.d/2,p.w,p.d,p.floor);g.fillStyle='#00000030';if(p.loot==='house')for(let b=0;b<p.d;b+=.35)g.fillRect((p.x-p.w/2)*K,(p.z-p.d/2+b)*K,p.w*K,1.2);else{for(let a=0;a<p.w;a++)g.fillRect((p.x-p.w/2+a)*K,(p.z-p.d/2)*K,1.2,p.d*K);for(let b=0;b<p.d;b++)g.fillRect((p.x-p.w/2)*K,(p.z-p.d/2+b)*K,p.w*K,1.2)}for(let i=0;i<p.w*p.d/3;i++)blot(p.x+sr(-.46,.46)*p.w,p.z+sr(-.46,.46)*p.d,sr(.2,1.3),pick(['#2c241a22','#ffffff10','#3b2a1a24']))}
 for(const[q,c]of[[12,'#6b6146'],[10,'#4e4538'],[7.500,'#352e2a'],[4.500,'#241d20']]){g.fillStyle=c;g.beginPath();for(let a=0;a<6.3;a+=.35)g.lineTo((80+cos(a)*q*sr(.88,1.08))*K,(143+sin(a)*q*sr(.88,1.08))*K);g.fill()}
}
{const t=new THREE.CanvasTexture(gtex);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;const p=new THREE.Mesh(new THREE.PlaneGeometry(160,160),TOWN.groundMaterial(t));p.rotation.x=-PI/2;p.receiveShadow=true;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshStandardMaterial({color:C(0x66633f),roughness:1}));o.rotation.x=-PI/2;o.position.y=-.08;scene.add(p,o)}
const vialAt=[],orbPlant=[];
function sign(txt,x,y,z,w,bg,fg='#f4ead3'){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
 const draw=()=>{g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle='#0002';for(let i=0;i<30;i++)g.fillRect(i*37%512,i*53%96,20,5);g.fillStyle=fg;g.font='72px "Saira Stencil One",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,52,480);t.needsUpdate=true};draw();signs.push(draw);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*96/512),new THREE.MeshStandardMaterial({map:t,roughness:.7}));m.position.set(x,y,z);m.rotation.x=-.12;m.castShadow=true;scene.add(m);still.pat=PAT.metal;still.box(x,y,z-.09,w+.16,w*96/512+.16,.1,0x3a3a38,0,-.12);still.pat=0}
function crate(x,z,loot,kind){const c={x,z,loot,kind,full:true,i:boxes.length};boxes.push(c);if(kind!=='car')solid(x,z,1.3,.9);
 still.pat=kind==='crate'?PAT.wood:kind==='fridge'?0:PAT.metal;const b=(...a)=>still.box(...a);
 if(kind==='shelf'){for(const q of[-.68,.68])b(x+q,.95,z,.05,1.9,.6,0x59605f);b(x,.95,z-.28,1.36,1.9,.04,0x4c5251);for(let i=0;i<4;i++)b(x,.15+i*.55,z,1.36,.05,.6,0x6b7270);still.pat=0;for(let i=0;i<3;i++)for(let j=0;j<5;j++){if(sr()<.25)continue;const h=sr(.2,.38),c=pick([0xa8452f,0xb98f3c,0x4a7d79,0xcfc4a4,0x5d6b8a]);if(loot==='market'&&j%2)cyl.box(x-.5+j*.25,.18+i*.55+h/2,z+sr(-.1,.12),.17,h,.17,c);else b(x-.5+j*.25,.18+i*.55+h/2,z+sr(-.1,.12),.2,h,.3,c,sr(-.2,.2))}}
 else if(kind==='locker'){b(x,1,z,1.3,2,.7,0x6f8894);b(x,1,z+.36,.05,1.9,.04,0x40525c);for(const q of[-.32,.32]){b(x+q,1.500,z+.36,.35,.08,.04,0x40525c);b(x+q*.4,1,z+.38,.06,.25,.06,0xe6ddc4)}}
 else if(kind==='fridge'){b(x,1,z,1.100,2,.8,0xdedad0);b(x,1.250,z+.41,1.050,.05,.03,0x8a867d);b(x-.4,1,z+.45,.07,.6,.07,0x77736a)}
 else if(kind==='crate'){b(x,.5,z,1.200,1,.9,0x9a7448);b(x,.5,z+.46,1.240,.16,.05,0x6d4f2e);b(x,1,z,1.260,.1,.96,0x7a5a35)}still.pat=0}
const SKIN={hospital:PAT.plaster,university:PAT.brick,market:PAT.plaster,hardware:PAT.metal,police:PAT.brick,house:PAT.siding};
function building(p){const {x,z,w,d,wall}=p,dark=new THREE.Color(wall).multiplyScalar(.62).getHex(),skin=SKIN[p.loot],trim=p.loot==='house'?0xd8d0bc:0x8d877a,TOP=3;
 /* one wall, two metres at a time: solid, window or doorway */
 const run=(ax,az,len,hor,low,doors)=>{let door=null;for(let i=0;i<len;i+=2){const l=min(2,len-i),m=-len/2+i+l/2,at=(o,y,a,h,t,c,pt=skin)=>{still.pat=pt;still.box(ax+(hor?m+o:0),y,az+(hor?0:m+o),hor?a:t,h,hor?t:a,c)};
   if(doors.some(q=>abs(m-q)<1.600)){if(!low){at(0,2.66,l+.02,.68,.3,wall);at(0,2.3,l,.08,.36,trim,2)}continue}
   const win=!low&&i%4===2&&l===2;
   if(low)at(0,.45,l,.9,.3,wall),at(0,.94,l+.02,.08,.4,trim,PAT.plaster);
   else if(win){at(0,.5,l,1,.3,wall);at(0,2.62,l,.76,.3,wall);for(const q of[-.8,.8])at(q,1.62,.4,1.26,.3,wall);at(0,1.02,1.4,.07,.42,trim,2);at(0,2.22,1.36,.08,.36,trim,2);for(const q of[-.6,.6])at(q,1.62,.07,1.2,.34,trim,2);at(0,1.62,.045,1.2,.1,trim,2);at(0,1.62,1.2,.045,.1,trim,2);
    if(sr()<.4)for(let k=0;k<3;k++){still.pat=2;const y=1.25+k*.36;still.box(ax+(hor?m:.2),y,az+(hor?.2:m),hor?1.7:.05,.2,hor?.05:1.7,0x8a6a44,0,hor?0:sr(-.12,.12),hor?sr(-.12,.12):0)}
    else glassAt.push([ax+(hor?m:0),1.62,az+(hor?0:m),hor])}
   else at(0,TOP/2,l,TOP,.3,wall);
   if(!low){at(0,TOP+.05,l+.04,.12,.46,trim,PAT.plaster);at(0,.12,l+.02,.24,.36,dark,PAT.plaster)}
   solid(ax+(hor?m:0),az+(hor?0:m),hor?l:.5,hor?.5:l)}};
 const big=w>12;still.pat=PAT.plaster;for(const q of[-1,1]){still.pat=skin;still.box(x+q*w/2,TOP/2,z-d/2,.42,TOP+.06,.42,wall);still.box(x+q*w/2,.6,z+d/2,.46,1.2,.46,wall)}
 run(x,z-d/2,w,true,false,big?[w/2-5]:[]);run(x,z+d/2,w,true,true,big?[-w/4,w/4]:[-1,1]);run(x-w/2,z,d,false,false,big?[1,-1]:[]);run(x+w/2,z,d,false,false,big?[1,-1]:[0]);still.pat=0;
 if(big)sign(p.n.toUpperCase(),x-3,3.900,z-d/2+.3,min(13,w*.6),{hospital:'#b5402c',university:'#3c4f3f',market:'#d7a53a',hardware:'#3a3f44',police:'#2f435c'}[p.loot],p.loot==='market'?'#2b1d0e':'#f4ead3');
 const kinds={hospital:['locker','crate'],university:['shelf','locker'],market:['shelf','fridge'],hardware:['crate','shelf'],police:['locker','crate'],house:['fridge','crate','shelf']}[p.loot];
 const nr=max(1,Math.ceil(p.crates/4));let k=0;
 for(let r=0;r<nr;r++)for(let c=0;c<(big?4:3)&&k<p.crates;c++,k++){const cx=x-w/2+(c+.5)*w/(big?4:3)+(big?sr(-.6,.6):0),cz=z-d/2+1+(r?r*(d-4)/(nr-.4):0);crate(cx,cz,p.loot,kinds[k%kinds.length])}
 for(let i=0;i<w*d/14;i++)stone.box(x+sr(-w/2+1,w/2-1),.05,z+sr(-d/2+1,d/2-1),sr(.15,.5),sr(.1,.22),sr(.15,.45),pick([dark,0x8b8579,0x6f6a60]),sr(0,3));
 if(p.loot==='house'){still.box(x+2.5,.35,z+1,1.800,.5,2.6,0x6b4f3a);still.box(x+2.5,.65,z+1.2,1.700,.2,2.1,pick([0xb0503c,0x5f7f8c,0xc9a34c]));still.box(x+2.5,.72,z-.05,1.300,.2,.5,0xeee4cf);solid(x+2.5,z+1,1.8,2.6)}}
PLACES.forEach(building);
const CARDEF=[];function car(x,z,a,col){const i=CARDEF.length;CARDEF.push({x,z,a,col,type:i===4?'police':['suv','sedan','pickup','hatch'][i%4]});crate(x,z,'car','car');boxes[boxes.length-1].car=i}
[[-6,-22,.1,0x9a4a34],[5,-30,1.500,0x5f7d84],[24,1,1.700,0xc8b073],[42,-3,1.400,0x7b8a5c],[-24,-2,1.600,0x4e6a86],[-44,2,1.300,0xd3cdbb],[4,24,.2,0x9a4a34],[-2,42,2.900,0xcaa23e],[34,20,.1,0xa8a295],[-34,14,.05,0x6e3f3a],[-14,34,1.600,0x5f7d84],[16,-34,1.500,0xd3cdbb],[-34,-20,3,0xcaa23e],[34,-44,0,0x4e6a86],[70,2,1.600,0x9a4a34]].forEach(a=>car(...a));
{ // greenery, lamps, skyline
 const free=(x,z,m)=>abs(x)>CAMP+3&&!(abs(x)<6&&z<52)&&abs(z)>5||abs(x)>CAMP+3&&abs(z)>5?!PLACES.some(p=>abs(x-p.x)<p.w/2+m&&abs(z-p.z)<p.d/2+m)&&abs(abs(x)-34)>4.5&&abs(abs(z)-34)>4.5&&hypot(x,z-63)>13:false;
 const clump=(cx,cy,cz,R,n,c)=>{for(let i=0;i<n;i++){const a=random()*6.283,u=random()*2-1,q=R*(.55+.45*random()),h=Math.sqrt(1-u*u);leafs.push({x:cx+cos(a)*h*q,y:cy+u*q*.8,z:cz+sin(a)*h*q,s:rnd(.75,1.3)*min(1.2,R),c:pick(c),cx,cy,cz})}};
 const GREEN=[[0x6d7d35,0x7f8c40,0x586a2c],[0x9a8a38,0xb09a44,0x86782e],[0x5d7033,0x6d8238,0x4c5e29],[0xa86f30,0xb98338,0x8d5a28]];
 for(let i=0;i<150;i++){const x=sr(-77,77),z=sr(-77,77);if(!free(x,z,2.5))continue;const h=sr(2.4,3.8),c=GREEN[i%4],lx=sr(-.3,.3),lz=sr(-.3,.3),bark=pick([0x5b4634,0x6a5642,0x4c3b2d]);pole(x,-.1,z,x+lx*.5,h*.55,z+lz*.5,.2,bark);pole(x+lx*.5,h*.5,z+lz*.5,x+lx,h+.5,z+lz,.13,bark);
  for(let k=0;k<4;k++){const a=k*1.57+sr(-.5,.5),q=sr(.9,1.5),y=h*sr(.75,1);pole(x+lx*.6,y-.5,z+lz*.6,x+lx+cos(a)*q,y+sr(.5,1),z+lz+sin(a)*q,.06,bark);if(i%4)clump(x+lx+cos(a)*q,y+.9,z+lz+sin(a)*q,1.15,20,c)}if(i%4)clump(x+lx,h+1.4,z+lz,1.4,30,c);solid(x,z,.6,.6)}
 for(let i=0;i<90;i++){const x=sr(-77,77),z=sr(-77,77);if(free(x,z,1.2))clump(x,.4,z,sr(.5,.8),12,GREEN[i%3])}
 for(let i=0;i<30000;i++){const x=sr(-79,79),z=sr(-79,79);if(!free(x,z,1.1)||sin(x*.21)*cos(z*.17)+sr(-.8,.8)<-.25)continue;tufts.push({x,z,a:sr(0,6),s:sr(.7,1.4),h:sr(.5,1.15),c:pick([0x9a9560,0x7f8650,0xaa9c66,0x707a46])})}
 for(const[x,z]of[[-5,-24],[5,-42],[25,5],[45,5],[-25,5],[-45,5],[5,30],[-38,-30],[38,-30],[38,30],[-38,30]]){const tx=sr(-.25,.25);pole(x,0,z,x+tx,5,z,.07,0x4b4d4a);pole(x+tx,5,z,x+tx,5.2,z+1.3,.05,0x4b4d4a);still.box(x+tx,5.18,z+1.4,.22,.1,.5,0x3c3e3b);solid(x,z,.4,.4)}
 still.pat=PAT.tower;for(let i=0;i<70;i++){const a=i/70*6.283,q=sr(88,125),h=sr(8,34);still.box(cos(a)*q,h/2,sin(a)*q,sr(7,14),h,sr(7,14),pick([0x8d7d70,0x7b7570,0x9b8570]),sr(0,.3))}
 for(let i=0;i<34;i++){const a=i/34*6.283;still.pat=0;stone.box(cos(a)*12,.2,63+sin(a)*12,sr(1.2,2.600),sr(.7,1.6),sr(1.2,2.4),pick([0x5c5753,0x6b6146,0x4e4538]),sr(0,3),sr(-.3,.3))}
}
{ // the Pocket: camp furniture
 const b=(...a)=>still.box(...a),wood=()=>{still.pat=PAT.wood},plain=()=>{still.pat=0},leaf=(x,y,z,s,n,c)=>{for(let i=0;i<n;i++)leafs.push({x:x+rnd(-s,s),y:y+rnd(-s,s)*.7,z:z+rnd(-s,s),s:s*rnd(1.1,1.7),c:pick(c),cx:x,cy:y-.2,cz:z})};
 for(let i=0;i<13;i++){const a=i*.4833;stone.box(cos(a)*1.02,.12,sin(a)*1.02,sr(.36,.5),sr(.28,.4),sr(.34,.46),pick([0x8a837a,0x746e66,0x989187]),a)}
 for(let i=0;i<6;i++){const a=i*1.05+.3;pole(cos(a)*.75,.08,sin(a)*.75,cos(a+3)*.12,.55,sin(a+3)*.12,.08,pick([0x3b2a1f,0x4b3524,0x2a211b]))}
 for(const[x,z,a]of[[-3.1,1.500,.42],[3.1,1.500,-.42]]){const c=sin(a)*1.25,d=cos(a)*1.25;pole(x-c,.27,z-d,x+c,.27,z+d,.27,0x6e563c);cyl.box(x-c*1.01,.27,z-d*1.01,.44,.03,.44,0xb8976a,a,PI/2)}
 still.pat=PAT.wood;for(let i=0;i<5;i++)b(0,.12+i*.18,-4.27,2.9,.165,.05,0x5f6b45),b(0,.12+i*.18,-5.73,2.9,.165,.05,0x5f6b45);for(const q of[-1.45,1.45])b(q,.48,-5,.06,.92,1.500,0x556040);for(const q of[-1.1,0,1.1])b(q,.48,-4.23,.1,.94,.05,0x47513a);b(0,.98,-5,3.04,.1,1.62,0x4f5a3d);plain();b(0,.7,-4.2,.24,.2,.06,0x2c2d2c);b(0,.62,-4.18,.5,.1,.02,0xd9cfae);solid(0,-5,3,1.5); // stash
 for(const x of[-10.3,-5.700])pole(x,0,-11,x,2.9,-11,.05,0x5b4330),pole(x,0,-7.900,x,2.300,-7.900,.05,0x5b4330);b(-8,2.620,-9.450,5.100,.04,3.300,0xcfc9b4,0,.19);
 b(-8,.96,-10,3.800,.07,1.200,0x9aa3a1);for(const q of[-1.8,1.8])for(const y of[-.5,.5])b(-8+q,.46,-10+y,.07,.95,.07,0x6d7472);b(-8,.3,-10,3.600,.04,1,0x7d8583);for(let i=0;i<6;i++){vialAt.push([-9.500+i*.42,1.110,-10+sr(-.2,.2),.13,.24,[0x56dcc6,0xc9573c,0xe9e2cc,0x56dcc6,0xd0a13e,0x7fb6d9][i]])}b(-6.8,1.160,-10,.36,.34,.32,0x33363a);b(-6.8,1.400,-9.96,.1,.3,.1,0x2a2c2f,0,.4);b(-7.700,.42,-10.1,.5,.24,.4,0xc9c3b0);solid(-8,-10,3.8,1.2);
 wood();b(8,.94,-10,3.800,.1,1.300,0x9a7448);for(const q of[-1.75,1.75])for(const y of[-.52,.52])b(8+q,.45,-10+y,.12,.9,.12,0x7a5a35);b(8,.3,-10,3.500,.05,1.100,0x86663f);b(8,1.700,-10.72,3.800,1.300,.05,0x7a5a35);still.pat=PAT.metal;b(7,1.100,-10,.6,.22,.32,0xa8402c);b(9.200,1.120,-10.2,.24,.26,.3,0x47706e);for(let i=0;i<6;i++)b(6.700+i*.5,1.800+(i%2)*.1,-10.66,.05,.4+(i%3)*.14,.03,0x8f9594,0,0,sr(-.1,.1));solid(8,-10,3.8,1.3);for(let i=0;i<12;i++)b(11+sr(-.9,.9),.12+i*.07,-9.500+sr(-1,1),sr(.4,1.1),.05,sr(.4,1),pick([0x9ba19e,0x8a4a2a,0x6f7672]),sr(0,3),sr(-.5,.5),sr(-.4,.4));for(let i=0;i<3;i++)cyl.box(12.2,.17+i*.22,-7.500,.8,.2,.8,0x1d1d1f);
 for(let r=0;r<3;r++){const z=9+r*1.300;wood();for(const q of[-.42,.42])b(8.500,.15,z+q,5,.3,.06,0x7a5a35);for(const q of[-2.5,2.5])b(8.500+q,.15,z,.06,.3,.84,0x7a5a35);plain();b(8.500,.12,z,4.900,.24,.8,0x3a2a1d);for(let i=0;i<8;i++){const x=6.400+i*.6;leaf(x,.5+r*.06,z,.2,7,[[0x6f9a3e,0x86ab48],[0x5f8a3a,0x7da045],[0x7f9a3a,0x93ad4e]][r]);if(i%3===r)orbPlant.push([x+.1,.5,z+.2])}}
 for(let i=0;i<3;i++){const x=-11+i*2.500;for(const q of[-.5,.5])for(const y of[-1.050,1.050])pole(x+q,0,11+y,x+q,.42,11+y,.03,0x4a4d4c);b(x,.36,11,1.100,.05,2.300,0x5a605e);b(x,.47,11,1.050,.18,2.250,0xc9c0aa);b(x,.58,11.300,1.100,.07,1.700,[0x8f4334,0x52707b,0xa88a45][i]);b(x,.63,10.100,.72,.14,.36,0xe2d9c4);solid(x,11,1.2,2.4)}wood();
 sign('THE POCKET',0,3.900,-14.100,7,'#b5402c');for(const x of[-3.200,3.200])pole(x,0,-14.300,x,4.700,-14.300,.1,0x5b4330);plain();for(const q of orbPlant)stone.box(q[0],q[1],q[2],.17,.17,.17,0xc23a28);for(const v of vialAt)vials.box(...v.slice(0,5),v[3],v[5]);
}
still.done();cyl.done();stone.done();vials.done();TOWN.leaves(leafs,scene);GFX.grass(touch?tufts.filter((_,i)=>i%2):tufts,scene);
{const g=new THREE.PlaneGeometry(1.15,1.15),m=new THREE.MeshStandardMaterial({color:0x8fa6aa,roughness:.08,metalness:.3,transparent:true,opacity:.35,side:THREE.DoubleSide,envMapIntensity:1.6}),im=new THREE.InstancedMesh(g,m,glassAt.length);glassAt.forEach((a,i)=>{Q.setFromEuler(E.set(0,a[3]?0:PI/2,0));im.setMatrixAt(i,M.compose(V.set(a[0],a[1],a[2]),Q,W.set(1,1,1)))});im.frustumCulled=false;scene.add(im)}
const cars=CARDEF.map((d,i)=>{const o=CARS.make(R,d.type,d.col);scene.add(o.root);return{i,o,T:o.T,x:d.x,z:d.z,a:d.a,v:0,va:d.a,hp:100,steer:0,spin:0,roll:0,on:false}});
const FENCE=[];for(let s=0;s<4;s++)for(let i=0;i<5;i++){const m=-11.200+i*5.600,h=s<2,v=(s%2?1:-1)*CAMP;FENCE.push({x:h?m:v,z:h?v:m,h,gate:i===2,x0:(h?m-2.800:v-.25),x1:(h?m+2.800:v+.25),z0:(h?v-.25:m-2.800),z1:(h?v+.25:m+2.800),shake:0,i:FENCE.length})}

/* ---------- walking field ---------- */
const N=160, block=new Uint8Array(N*N), toMe=new Int16Array(N*N), toCamp=new Int16Array(N*N), que=new Int32Array(N*N);
for(const s of solids){for(let z=max(0,floor(s.z0+79.150));z<=min(N-1,s.z1+80);z++)for(let x=max(0,floor(s.x0+79.150));x<=min(N-1,s.x1+80);x++){const cx=x-79.500,cz=z-79.500;if(cx>s.x0-.35&&cx<s.x1+.35&&cz>s.z0-.35&&cz<s.z1+.35)block[z*N+x]=1}}
const cell=(x,z)=>clamp(floor(z+80),1,N-2)*N+clamp(floor(x+80),1,N-2), NB=[1,-1,N,-N,N+1,N-1,-N+1,-N-1];
function flood(F,x,z){F.fill(9999);let a=0,b=0;const s=cell(x,z);F[s]=0;que[b++]=s;while(a<b){const c=que[a++],d=F[c]+1;for(let i=0;i<4;i++){const n=c+NB[i],nx=n%N;if(n<0||n>=N*N||nx===0||nx===N-1||block[n]||F[n]<=d)continue;F[n]=d;que[b++]=n}}}
flood(toCamp,0,2);
function follow(F,o,out){const c=cell(o.x,o.z);let best=F[c],bi=0;for(const n of NB){const t=c+n;if(t<0||t>=N*N)continue;if(abs(n)>1&&abs(n)!==N){const zz=n>0?N:-N,xx=n-zz;if(block[c+zz]||block[c+xx])continue}if(F[t]<best){best=F[t];bi=n}}
 if(!bi)return false;const t=c+bi,dx=t%N-79.500-o.x,dz=floor(t/N)-79.500-o.z,l=hypot(dx,dz)||1;out.x=dx/l;out.z=dz/l;return true}
function sees(a,b){const d=hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d);for(let i=1;i<n;i++){const t=i/n;if(tall[cell(lerp(a.x,b.x,t),lerp(a.z,b.z,t))])return false}return true}
const tall=new Uint8Array(N*N);for(const s of solids)if(max(s.x1-s.x0,s.z1-s.z0)>=1.9)for(let x=s.x0;x<=s.x1;x+=.25)for(let z=s.z0;z<=s.z1;z+=.25)if(!(abs(x)<CAMP&&abs(z)<CAMP))tall[cell(x,z)]=1;
function eject(o,r,s){const nx=clamp(o.x,s.x0,s.x1),nz=clamp(o.z,s.z0,s.z1);let dx=o.x-nx,dz=o.z-nz;const d=hypot(dx,dz);if(d>=r)return false;
 if(d>1e-4){o.x=nx+dx/d*r;o.z=nz+dz/d*r}else{const a=[o.x-s.x0,s.x1-o.x,o.z-s.z0,s.z1-o.z],m=a.indexOf(min(...a));if(m===0)o.x=s.x0-r;else if(m===1)o.x=s.x1+r;else if(m===2)o.z=s.z0-r;else o.z=s.z1+r}return true}
/* parked cars count as blocked ground, so zombies walk round them */
function carCells(c,k){const s=sin(c.a),q=cos(c.a);for(let z=-3.500;z<=3.500;z++)for(let x=-3.500;x<=3.500;x++){const cx=floor(c.x+x)+.5,cz=floor(c.z+z)+.5,dx=cx-c.x,dz=cz-c.z;if(abs(dx*q-dz*s)<c.T.W+.4&&abs(dx*s+dz*q)<c.T.L+.4){const i=cell(cx,cz);block[i]=max(0,block[i]+k)}}}
function carEject(o,r,c){const s=sin(c.a),q=cos(c.a),dx=o.x-c.x,dz=o.z-c.z;if(abs(dx)>4||abs(dz)>4)return false;const p={x:dx*q-dz*s,z:dx*s+dz*q};if(!eject(p,r,{x0:-c.T.W,x1:c.T.W,z0:-c.T.L,z1:c.T.L}))return false;o.x=c.x+p.x*q+p.z*s;o.z=c.z-p.x*s+p.z*q;return true}
function bump(o,r){for(const c of cars)carEject(o,r,c);for(const s of solids)if(o.x>s.x0-r&&o.x<s.x1+r&&o.z>s.z0-r&&o.z<s.z1+r)eject(o,r,s);o.x=clamp(o.x,-HALF,HALF);o.z=clamp(o.z,-HALF,HALF)}

/* ---------- effects ---------- */
function burst(x,y,z,n,cols,v=4,s=.16){for(let i=0;i<n&&parts.length<350;i++){const a=rnd(0,6.3);parts.push({x,y,z,vx:cos(a)*rnd(.3,1)*v,vy:rnd(1,1.4)*v*.8,vz:sin(a)*rnd(.3,1)*v,s:s*rnd(.6,1.4),c:pick(cols),l:rnd(.5,1.1)})}}
const lab=[];for(let i=0;i<26;i++){const e=document.createElement('div');e.className='fl';e.hidden=true;$('labels').append(e);lab.push(e)}
function say(x,z,txt,col='#f4ead3',y=2.2){if(floats.length>16)floats.shift();floats.push({x,y,z,txt,col,l:1.3})}
let toastT=0;function toast(a,b='',t=3.2){const e=$('toast');e.children[0].textContent=a;e.children[1].textContent=b;e.style.opacity=1;toastT=t}
const GOO=[0x4a1310,0x360d0b,0x5c1c14,0x2a0c0a];let corpses=[];

/* ---------- combat ---------- */
function mkZ(t,x,z,horde){const d=ZT[t],h=d.hp*(t==='boss'?1:1+.07*(S.day-1));const o={t,x,z,hp:h,max:h,s:d.s*rnd(.85,1.15),d:d.d,r:d.r,k:d.k*rnd(.95,1.05),yaw:rnd(0,6),horde,cd:0,ph:rnd(0,6),hurt:0,kx:0,kz:0,wx:x,wz:z,wt:0,spec:6,mv:0,look:ri(0,4)};Z.push(o);return o}
function zType(){const r=random();return S.day>=4&&r<.12?'brute':S.day>=2&&r<.12+min(.32,S.day*.06)?'runner':'walker'}
function hitZ(z,dmg,dx,dz,kb=5){if(z.hp<=0)return;z.hp-=dmg;z.hurt=.12;const k=kb/(z.k*z.k);z.kx+=dx*k;z.kz+=dz*k;z.awake=true;burst(z.x,1.200*z.k,z.z,6,GOO,3,.045);if(random()<.5)blood.add(z.x+dx*.5+rnd(-.3,.3),z.z+dz*.5+rnd(-.3,.3),rnd(.4,.9));
 if(z.hp<=0){S.kills++;burst(z.x,1*z.k,z.z,z.t==='boss'?60:9,GOO,z.t==='boss'?8:4,.06);blood.add(z.x+dx*.4,z.z+dz*.4,rnd(1.3,1.900)*z.k);corpses.push({z,l:14,f:0,dx,dz,k:min(3,kb*.25)});
  if(z.t==='boss'){boss=null;drop(z.x,z.z,'core',1);toast('Patient Zero is down','Grab the sample and carry it home.');sfx.boom();shake=1}
  else{const r=random();if(S.stage===0&&r<.5)drop(z.x,z.z,'blood',z.t==='brute'?3:1);else if(r<.16)drop(z.x,z.z,'ammo',ri(3,6));else if(r<.22)drop(z.x,z.z,'scrap',1);else if(r<.245)drop(z.x,z.z,'meds',1)}}}
function drop(x,z,k,n){drops.push({x,z,k,n,l:k==='core'?1e9:k==='blood'?160:70,w:.35})}
const pow=s=>s.i===3?1.4:1;
function shoot(s,ang,dmg,range,kb=4){s.aimT=T;let best=null,bd=range;const dx=sin(ang),dz=cos(ang);for(const z of Z){const rx=z.x-s.x,rz=z.z-s.z,f=rx*dx+rz*dz;if(f<0||f>bd)continue;if(abs(rx*dz-rz*dx)<z.r+.25&&sees(s,z)){best=z;bd=f}}
 trac.push({x:s.x+dx*.8,z:s.z+dz*.8,a:ang,d:max(.5,bd-.8),l:.07});if(best)hitZ(best,dmg,dx,dz,kb)}
function nearZ(s,r,vis=true){let b=null,bd=r;for(const z of Z){const d=hypot(z.x-s.x,z.z-s.z)-z.r;if(d<bd&&(!vis||d<2||sees(s,z))){bd=d;b=z}}return b}
function attack(s){const w=GUN[weapon];if(s.cd>0)return;
 if(weapon!=='bat'){const need=weapon==='shotgun'?2:1;if(has(s,'ammo')<need){weapon='bat';toast('Out of ammo','Back to the bat. Refill at the stash.',1.8);sfx.bad();s.cd=.3;return}take(s,'ammo',need)}
 let ang=s.yaw;if(aim.on&&!aim.auto)ang=Math.atan2(aim.x-s.x,aim.z-s.z);
 const t=nearZ(s,weapon==='bat'?3.2:w.r);if(t){const a=Math.atan2(t.x-s.x,t.z-s.z);if(!aim.on||aim.auto||abs(Math.atan2(sin(a-ang),cos(a-ang)))<.3||weapon==='bat')ang=a}
 s.yaw=ang;s.cd=w.t;s.swing=1;
 if(weapon==='bat'){sfx.swing();let n=0;const d=w.d*pow(s)*(S.up.nails?1.7:1);for(const z of Z.slice()){const dx=z.x-s.x,dz=z.z-s.z,l=hypot(dx,dz);if(l>w.r+z.r)continue;const a=Math.atan2(dx,dz)-ang;if(abs(Math.atan2(sin(a),cos(a)))<1.15){hitZ(z,d,dx/l,dz/l,8);n++}}if(n){sfx.thud();shake=max(shake,.18)}}
 else{for(let i=0;i<(w.p||1);i++)shoot(s,ang+(w.p?rnd(-.24,.24):rnd(-.02,.02)),w.d*pow(s),w.r,w.p?6:4);w.p?sfx.boom():sfx.shot();flash=.06;shake=max(shake,w.p?.35:.12);for(const z of Z)if(hypot(z.x-s.x,z.z-s.z)<17)z.awake=true}}
function hurtS(s,d){if(!ok(s))return;const c=s.ride!=null?cars[s.ride]:null;if(c){carHurt(c,d*.45);return}if(s.i===1)d*=.65;if(s.i!==S.me)d*=.6;s.hp-=d;s.hurt=.2;if(s.i===S.me){sfx.ouch();shake=max(shake,.35);$('hurt').style.opacity=.7}
 if(s.hp<=0){s.hp=0;s.down=40;s.rev=0;toast(CREW[s.i].name+' is down','Stand next to them to help. 40 seconds.');sfx.bad();if(s.i===S.me)swapAway()}}
function swapAway(){const o=me(),c=S.crew.filter(ok).sort((a,b)=>hypot(a.x-o.x,a.z-o.z)-hypot(b.x-o.x,b.z-o.z))[0];if(c)play(c.i);else finish(false)}
function play(i){const s=S.crew[i];if(!ok(s)||i===S.me)return;leaveCar();const o=me();if(ok(o)&&o.job==='follow')o.job=CREW[o.i].best;S.me=i;s.prog=0;flood(toMe,s.x,s.z);drawCrew()}
function heal(){const s=me();if(s.hp>=100||!has(s,'meds')){sfx.bad();say(s.x,s.z,s.hp>=100?'Not hurt':'No bandages');return}take(s,'meds',1);const h=s.i===2?100:50;s.hp=min(100,s.hp+h);say(s.x,s.z,'+'+h+' health','#56dcc6');sfx.get()}

/* ---------- cars ---------- */
const myCar=()=>me().ride!=null?cars[me().ride]:null, moveLoot=c=>{const b=boxes.find(b=>b.car===c.i);b.x=c.x;b.z=c.z};
function nearCar(s){let b=null,bd=2.300;for(const c of cars){if(c.hp<=0)continue;const q=cos(c.a),n=sin(c.a),dx=s.x-c.x,dz=s.z-c.z,d=hypot(max(0,abs(dx*q-dz*n)-c.T.W),max(0,abs(dx*n+dz*q)-c.T.L));if(d<bd){bd=d;b=c}}return b}
function enterCar(){const s=me();if(!ok(s))return;if(s.ride!=null){leaveCar();return}const c=nearCar(s);if(!c)return;carCells(c,-1);flood(toCamp,0,2);s.ride=c.i;c.on=true;c.v=0;c.va=c.a;let n=c.T.seats*2-1+(c.T.bed?2:0),k=1;s.seat=0;s.prog=0;
 for(const o of S.crew)if(o!==s&&ok(o)&&o.job==='follow'&&n>0&&hypot(o.x-s.x,o.z-s.z)<11){o.ride=c.i;o.seat=k++;n--}
 for(const o of S.crew)if(o.ride===c.i)o.x=c.x,o.z=c.z;hiss(.2,.25,900);tone(70,130,.5,.12,'sawtooth');engine(true);if(!S.drove){S.drove=1;toast('You can drive','Steer the way you want to go. Run zombies over at speed.',4)}hud()}
function leaveCar(){const s=me();if(s.ride==null)return;const c=cars[s.ride];c.on=false;c.v=0;c.o.lit(false);carCells(c,1);flood(toCamp,0,2);moveLoot(c);for(const o of S.crew)if(o.ride===c.i){const k=o.seat||0,sd=k%2?-1:1,q=cos(c.a),n=sin(c.a),lx=sd*(c.T.W+.55),lz=.2-(k>>1)*1.100;o.x=c.x+lx*q+lz*n;o.z=c.z-lx*n+lz*q;o.ride=null;bump(o,.4)}engine(false);hiss(.12,.3,700)}
function carHurt(c,d){if(c.hp<=0)return;c.hp-=d;if(c.hp<=0){c.hp=0;if(c.on){shake=1;$('hurt').style.opacity=.6;leaveCar();toast('The car is wrecked','Find another one, or run.',2.600)}sfx.boom();for(let i=0;i<10;i++)puffs.push({x:c.x+rnd(-1,1),y:1,z:c.z+rnd(-1,1),vx:rnd(-1,1),vy:rnd(1,3),vz:rnd(-1,1),s:1.400,l:2,d:.1})}}
let puffs=[],eng=null;
function engine(on){if(eng){try{eng.g.gain.setTargetAtTime(0,AC.currentTime,.12);eng.o.stop(AC.currentTime+.6);eng.p.stop(AC.currentTime+.6)}catch(e){}eng=null}if(!on||!AC||muted)return;const o=AC.createOscillator(),p=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';p.type='square';f.type='lowpass';f.frequency.value=260;g.gain.value=0;g.gain.setTargetAtTime(.075,AC.currentTime,.2);o.connect(f);p.connect(f);f.connect(g).connect(AC.destination);o.start();p.start();eng={o,p,f,g}}
/* push a parked car: it slides, turns a little, and stops at walls */
function shove(k,x,z,px,pz){carCells(k,-1);k.x+=x;k.z+=z;k.a+=clamp(((px-k.x)*z-(pz-k.z)*x)*-.12,-.05,.05);const r=k.T.W,q=k.T.L-r;for(const o of[q,0,-q]){const p={x:k.x+sin(k.a)*o,z:k.z+cos(k.a)*o},x0=p.x,z0=p.z;for(const e of solids)if(p.x>e.x0-r&&p.x<e.x1+r&&p.z>e.z0-r&&p.z<e.z1+r)eject(p,r,e);for(const f of FENCE)if(!f.gate&&S.fence[f.i]>0)eject(p,r,f);k.x+=p.x-x0;k.z+=p.z-z0}k.x=clamp(k.x,-HALF,HALF);k.z=clamp(k.z,-HALF,HALF);k.va=k.a;carCells(k,1);moveLoot(k)}
function drive(s,c,x,z,dt){const l=hypot(x,z),brake=aim.down||hitDown||keys.Space;let turn=0;
 if(l>.12&&!brake){const d=Math.atan2(x,z)-c.a,a=Math.atan2(sin(d),cos(d)),back=(c.rev=(c.rev||0)-dt)>0;const top=(c.hp<35?11:17)*min(1,l);
  if(back){c.v=max(-6,c.v-14*dt);turn=clamp(a-PI*Math.sign(a),-1,1)}else{c.v+=clamp(top*(1-min(.62,abs(a)*.32))-c.v,-22*dt,(c.v<0?24:9.500)*dt);turn=clamp(a*2.200,-1,1)}}
 else c.v-=Math.sign(c.v)*min(abs(c.v),(brake?26:6)*dt);
 if(brake&&c.v<1){c.v=max(-6,c.v-34*dt);if(l>.12){const d=Math.atan2(x,z)-c.a;turn=-clamp(sin(d)*1.500,-1,1)}} // hold the brake to back up

 c.steer+=(turn-c.steer)*min(1,dt*9);const w=c.steer*2.500*clamp(abs(c.v)/4,0,1)*(1-.28*min(1,abs(c.v)/17));c.a+=w*dt;c.yr=w;
 const sl=Math.atan2(sin(c.a-c.va),cos(c.a-c.va));c.va+=sl*min(1,dt*(abs(c.v)>9?5:12));c.slip=sl;c.x+=sin(c.va)*c.v*dt;c.z+=cos(c.va)*c.v*dt;c.spin+=c.v*dt/c.T.R;
 // bodywork is three circles along the car
 const r=c.T.W+.06,q=c.T.L-r,fx=sin(c.a),fz=cos(c.a);for(const o of[q,0,-q]){const p={x:c.x+fx*o,z:c.z+fz*o},x0=p.x,z0=p.z;for(const e of solids)if(p.x>e.x0-r&&p.x<e.x1+r&&p.z>e.z0-r&&p.z<e.z1+r)eject(p,r,e);for(const f of FENCE)if(!f.gate&&S.fence[f.i]>0)eject(p,r,f);for(const k of cars)if(k!==c){const bx=p.x,bz=p.z;if(carEject(p,r,k)){shove(k,(bx-p.x)*.75,(bz-p.z)*.75,bx,bz);p.x=lerp(bx,p.x,.4);p.z=lerp(bz,p.z,.4)}}p.x=clamp(p.x,-HALF,HALF);p.z=clamp(p.z,-HALF,HALF);
  const ex=p.x-x0,ez=p.z-z0,m=hypot(ex,ez);if(m>1e-4){c.x+=ex;c.z+=ez;c.a+=(ex*fz-ez*fx)*Math.sign(o)*.18;const into=abs((ex*sin(c.va)+ez*cos(c.va))/m)*abs(c.v);if(l>.12&&c.v>0&&into>.4&&c.v<5){const d=Math.atan2(x,z)-c.a;if(cos(d)<.75)c.rev=.75}if(into>6&&!(c.cr>0)){carHurt(c,into*.7);c.cr=.5;sfx.boom();shake=max(shake,.5);burst(p.x-ex/m*r,.7,p.z-ez/m*r,8,[0x2a2c2e,0x9aa0a4,0xc8d4d8],4,.08)}c.v*=1-min(1,into/(abs(c.v)+.01))*(into>6?.8:.12)}}
 c.cr=(c.cr||0)-dt;
 for(const t of Z){t.run=(t.run||0)-dt;const dx=t.x-c.x,dz=t.z-c.z;if(abs(dx)>4||abs(dz)>4)continue;const lx=dx*fz-dz*fx,lz=dx*fx+dz*fz;if(abs(lx)<c.T.W+t.r+.1&&abs(lz)<c.T.L+t.r+.15&&abs(c.v)>4&&t.run<=0){t.run=.45;const p=abs(c.v),hl=hypot(sin(c.va)*c.v+lx*fz*2,cos(c.va)*c.v-lx*fx*2)||1;hitZ(t,p*1.050,(sin(c.va)*c.v+lx*fz*2)/hl,(cos(c.va)*c.v-lx*fx*2)/hl,p*.9);sfx.thud();shake=max(shake,.22);c.v*=t.t==='boss'?.25:t.t==='brute'?.6:.93;carHurt(c,t.t==='boss'?14:t.t==='brute'?6:1.200)}}
 if(!ok(s)||c.hp<=0||s.ride==null)return;
 for(const o of S.crew)if(o.ride===c.i)o.x=c.x,o.z=c.z,o.yaw=c.a;moveLoot(c);for(const t of Z)if(hypot(t.x-c.x,t.z-c.z)<15)t.awake=true;
 if((abs(c.slip)>.3||brake)&&abs(c.v)>5)for(const e of[-1,1])puffs.push({x:c.x-fx*c.T.wb[1]+fz*e*.8,y:.2,z:c.z-fz*c.T.wb[1]-fx*e*.8,vx:0,vy:.5,vz:0,s:.7,l:.8,d:.5});
 if(eng){const k=abs(c.v);eng.o.frequency.setTargetAtTime(42+k*5.500%60+k*2.500,AC.currentTime,.05);eng.p.frequency.setTargetAtTime(21+k*3,AC.currentTime,.05);eng.f.frequency.setTargetAtTime(240+k*38,AC.currentTime,.05)}
 hintTxt=c.hp<35?'Engine smoking. It won\'t last.':Math.round(abs(c.v)*3.6)+' km/h, car '+Math.ceil(c.hp)+'%'}

/* ---------- crew ---------- */
const keys={}, stick={on:false,x:0,z:0,id:null}, aim={on:false,auto:true,x:0,z:0,down:false};let hitDown=false,dir={x:0,z:0},hintTxt='';
const acc={farm:0,salvage:0,meds:0};
function work(job,u,dt,s){ // one unit of work per second
 if(job==='farm'){acc.farm+=u*dt;if(acc.farm>75){acc.farm-=75;S.stock.food++;say(8,8,'+1 food','#e8b23a')}}
 if(job==='salvage'){acc.salvage+=u*dt;if(acc.salvage>42){acc.salvage-=42;S.stock.scrap++;say(8,-8,'+1 scrap')}}
 if(job==='lab'){if(S.brewing){S.work+=u*dt;if(S.work>=STAGE[S.stage].w)stageDone()}else{acc.meds+=u*dt;if(acc.meds>100){acc.meds-=100;S.stock.meds++;say(-8,-8,'+1 bandage')}}}
 if(job==='repair'){const f=worst(s);if(f)S.fence[f.i]=min(fenceMax(),S.fence[f.i]+u*9*dt)}}
const worst=()=>FENCE.reduce((b,f)=>S.fence[f.i]<fenceMax()-1&&(!b||S.fence[f.i]<S.fence[b.i])?f:b,null);
function go(s,x,z,sp,dt){const d=hypot(x-s.x,z-s.z);if(d<.25){s.mv=0;return true}s.yaw=Math.atan2(x-s.x,z-s.z);s.x+=(x-s.x)/d*min(d,sp*dt);s.z+=(z-s.z)/d*min(d,sp*dt);s.mv=1;return false}
function tickCrew(dt){
 for(const s of S.crew){const px=s.x,pz=s.z;s.cd-=dt;s.swing=max(0,s.swing-dt*4);s.hurt-=dt;if(s.dead)continue;
  if(s.down){const h=S.crew.find(o=>ok(o)&&hypot(o.x-s.x,o.z-s.z)<2.1);if(h){s.rev+=dt;if(s.rev>3){s.down=0;s.hp=40;s.rev=0;say(s.x,s.z,CREW[s.i].name+' is back up','#56dcc6');sfx.stash()}}else{s.down-=dt;s.rev=max(0,s.rev-dt)}
   if(s.down<0){s.down=0;s.dead=true;for(const p of s.pocket)drop(s.x+rnd(-1,1),s.z+rnd(-1,1),p.k,p.n);s.pocket=[];toast('We lost '+CREW[s.i].name,S.crew.filter(o=>!o.dead).length+' left.');sfx.night()}continue}
  if(inCamp(s))s.hp=min(100,s.hp+dt*1.6);
  if(s.i===S.me)control(s,dt);else helper(s,dt);s.sp=lerp(s.sp||0,s.ride!=null?0:min(9,hypot(s.x-px,s.z-pz)/dt),.3)}
}
function control(s,dt){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.z;const l=hypot(x,z);if(l>1){x/=l;z/=l}
 const mc=myCar();if(mc){hintTxt='';drive(s,mc,x,z,dt);s.mv=0;s.sp=0;if(s.ride!=null)pickUp(s,2.800);return}
 const sp=s.i===0?7.4:6.3;s.mv=min(1,l);if(l>.08){s.x+=x*sp*dt;s.z+=z*sp*dt;if(s.swing<=0)s.yaw=Math.atan2(x,z)}
 bump(s,.4);for(const f of FENCE)if(!f.gate&&S.fence[f.i]>0)eject(s,.4,f);
 if(aim.down||hitDown||keys.Space)attack(s);
 hintTxt='';
 // stash: empty the pocket, keep ammo and bandages topped up
 if(hypot(s.x,s.z+3)<4.2&&s.pocket.some(p=>!keep(p)))stash(s);
 if(hypot(s.x,s.z+3)<4.2){const a=(S.up.pistol||S.up.shotgun)?min(24-has(s,'ammo'),S.stock.ammo):0,m=keep({k:'meds'})?min(2-has(s,'meds'),S.stock.meds):0;if(a>0){S.stock.ammo-=a-put(s,'ammo',a)}if(m>0){S.stock.meds-=m-put(s,'meds',m)}}
 for(const o of S.crew)if(o.down&&hypot(o.x-s.x,o.z-s.z)<2.1)hintTxt='Helping '+CREW[o.i].name+' up';
 // searching
 let b=null,bd=1.95;for(const c of boxes)if(S.loot[c.i]){const d=hypot(c.x-s.x,c.z-s.z)-(c.kind==='car'?1.300:0);if(d<bd){bd=d;b=c}}
 if(b){hintTxt=hintTxt||'Searching';if(s.at!==b.i){s.at=b.i;s.prog=0}s.prog+=dt*(s.i===4?1.8:1)/1.100;if(s.prog>=1){s.prog=0;open(b,s)}}else{s.prog=0;s.at=-1}
 if(!b&&inCamp(s))for(const j of['farm','salvage','lab','repair'])if(hypot(s.x-POST[j][0],s.z-POST[j][1])<2.6){const u=CREW[s.i].best===j?3:2;work(j,u,dt,s);if(j!=='repair'||worst())hintTxt=hintTxt||{farm:'Working the garden',salvage:'Stripping scrap',lab:S.brewing?'Brewing the cure':'Rolling bandages',repair:'Mending the fence'}[j]}
 pickUp(s,2);if(!hintTxt&&nearCar(s))hintTxt=touch?'Tap Drive to get in':'Press E to drive'}
function pickUp(s,r){for(const d of drops)if(d.w<=0&&hypot(d.x-s.x,d.z-s.z)<r){const left=put(s,d.k,d.n);if(left<d.n){say(d.x,d.z,`+${d.n-left} ${ITEM[d.k][0].toLowerCase()}`);sfx.get()}d.n=left;if(left){d.w=1.5;say(s.x,s.z,'Pocket full','#ff8a70')}}}
function open(c,s){let[k,n]=S.loot[c.i];if(k==='notes'&&S.stage>1)k='scrap';if(k==='chems'&&S.stage>2)k='ammo',n=6;const left=put(s,k,n);if(left<n){say(c.x,c.z,`+${n-left} ${ITEM[k][0].toLowerCase()}`);sfx.get();burst(c.x,1,c.z,5,[ITEM[k][2],0xd8c9a0],2.5,.1)}
 if(left){S.loot[c.i]=[k,left];s.prog=-1.2;say(s.x,s.z,'Pocket full. Head home.','#ff8a70');sfx.bad()}else S.loot[c.i]=0}
const keep=p=>p.k==='ammo'||p.k==='meds'&&!(S.stage===2&&!S.brewing); // the serum needs every bandage
function stash(s){let n=0;s.pocket=s.pocket.filter(p=>{if(keep(p))return true;S.stock[p.k]+=p.n;n+=p.n;return false});if(s.pocket.filter(p=>p.k==='meds').length>1||has(s,'meds')>2){const e=has(s,'meds')-2;take(s,'meds',e);S.stock.meds+=e}const e=has(s,'ammo')-24;if(e>0){take(s,'ammo',e);S.stock.ammo+=e}
 if(n&&s.i===S.me){say(0,-5,'Stashed '+n,'#56dcc6');sfx.stash()}autoBrew()}
function autoBrew(){if(S.brewing||S.won)return;const st=STAGE[S.stage];if(Object.entries(st.c).every(([k,n])=>S.stock[k]>=n)){for(const k in st.c)S.stock[k]-=st.c[k];S.brewing=true;S.work=0;if(S.stage===3){toast('Every zombie in town can smell it','Keep someone in the lab until the cure is done.',5);sfx.night()}else toast(st.n+': ready to work','Someone in the lab will finish this step.')}}
function stageDone(){S.brewing=false;S.work=0;S.stage++;sfx.dawn();if(S.stage>3){S.won=true;finish(true);return}toast('Cure step '+S.stage+' of 4 done','Next: '+STAGE[S.stage].n.toLowerCase()+'.');if(S.stage===3)wakeBoss();autoBrew()}
function wakeBoss(){boss=mkZ('boss',0,63);boss.wx=0;boss.wz=63}
function helper(s,dt){s.mv=0;if(s.ride!=null){const t=nearZ(s,12);s.cd<=0&&t&&(s.cd=.8,shoot(s,Math.atan2(t.x-s.x,t.z-s.z),2*pow(s),14,3),tone(300,90,.05,.03));return}const near=nearZ(s,s.job==='follow'?10:7,true),out=!inCamp(s);
 if(s.pocket.length&&!out)stash(s),s.pocket=s.pocket.filter(p=>{S.stock[p.k]+=p.n;return false});
 const fireAt=(z,d,t)=>{s.yaw=Math.atan2(z.x-s.x,z.z-s.z);if(s.cd<=0){s.cd=t;s.swing=1;shoot(s,s.yaw,d,18,3);tone(300,90,.05,.03)}};
 if(s.job==='follow'){const m=me(),d=hypot(m.x-s.x,m.z-s.z);if(near)fireAt(near,2*pow(s),.65);if(d>(near?5:3)){const v={x:0,z:0};if(d<4.5||!follow(toMe,s,v)){v.x=(m.x-s.x)/d;v.z=(m.z-s.z)/d}s.x+=v.x*6.6*dt;s.z+=v.z*6.6*dt;s.mv=1;if(!near)s.yaw=Math.atan2(v.x,v.z)}bump(s,.4);return}
 if(out&&(abs(s.x)>CAMP+1||abs(s.z)>CAMP+1)){const v={x:0,z:0};if(!follow(toCamp,s,v)){v.x=-s.x/20;v.z=-s.z/20}s.x+=v.x*5.6*dt;s.z+=v.z*5.6*dt;s.yaw=Math.atan2(v.x,v.z);s.mv=1;bump(s,.4);if(near&&s.cd<=0)fireAt(near,1.5,.9);return}
 const dn=S.crew.find(o=>o.down&&abs(o.x)<CAMP+2&&abs(o.z)<CAMP+2);if(dn&&S.crew.filter(o=>ok(o)&&o.i!==S.me).sort((a,b)=>hypot(a.x-dn.x,a.z-dn.z)-hypot(b.x-dn.x,b.z-dn.z))[0]===s){if(hypot(dn.x-s.x,dn.z-s.z)>1.5)go(s,dn.x,dn.z,6,dt);return}
 if(s.job==='guard'){let b=null,bd=13;for(const z of Z){const d=max(abs(z.x),abs(z.z))-CAMP+hypot(z.x-s.x,z.z-s.z)*.15;if(d<bd){bd=d;b=z}}
  if(b){const tx=clamp(b.x,-12,12),tz=clamp(b.z,-12,12);if(hypot(b.x-s.x,b.z-s.z)>9)go(s,tx,tz,5.5,dt);else s.mv=0;if(hypot(b.x-s.x,b.z-s.z)<15)fireAt(b,2*(s.i===3?1.4:1),s.i===3?.5:.85)}else{const a=T*.12+s.i*1.6;go(s,cos(a)*11,sin(a)*11,1.8,dt)}bump(s,.35);return}
 if(near&&(inCamp(near)||isNight()))fireAt(near,1.2,.9);
 let[px,pz]=POST[s.job];if(s.job==='repair'){const f=worst();if(f){px=clamp(f.x,-12.6,12.6);pz=clamp(f.z,-12.6,12.6);if(go(s,px+s.i*.1,pz,5,dt)||hypot(px-s.x,pz-s.z)<1.4){work('repair',s.i===1?2:1,dt,s);if(!near)s.yaw=Math.atan2(f.x-s.x,f.z-s.z);s.swing=max(s.swing,.5+.5*sin(T*12))}bump(s,.3);return}}
 px+=(s.i-2)*.75;if(hypot(px-s.x,pz-s.z)<.7){work(s.job,CREW[s.i].best===s.job?2:1,dt,s);if(!near){s.yaw=s.job==='farm'?0:PI;if(s.job!=='repair')s.swing=.4+.4*sin(T*7+s.i)}}else go(s,px,pz,4.5,dt);bump(s,.3)}

/* ---------- zombies ---------- */
let floodT=0;const v0={x:0,z:0};
function tickZ(dt){const m=me();for(const z of Z){z.px=z.x;z.pz=z.z}floodT-=dt;if(floodT<0){floodT=.3;flood(toMe,m.x,m.z)}
 const F=ZT;for(const z of Z){z.cd-=dt;z.hurt-=dt;z.ph+=dt;z.mv=0;
  let tgt=null,td=z.awake?26:z.horde?9:z.t==='boss'?17:10;for(const s of S.crew)if(ok(s)){const d=hypot(s.x-z.x,s.z-z.z);if(d<td){td=d;tgt=s}}
  if(tgt&&!z.awake&&!z.horde&&!sees(z,tgt))tgt=null;if(tgt&&!z.awake){z.awake=true;if(random()<.3)sfx.groan()}if(!tgt&&z.awake&&!z.horde)z.awake=false,z.wx=z.x,z.wz=z.z;
  let sp=z.s,dx=0,dz=0;
  if(z.t==='boss'&&tgt){z.spec-=dt;if(z.spec<0){z.spec=6.5;z.chg=1.7;if(Z.length<45)for(let i=0;i<2;i++){const a=rnd(0,6);mkZ('runner',clamp(z.x+cos(a)*3,-77,77),clamp(z.z+sin(a)*3,-77,77)).awake=true}sfx.groan();sfx.night()}if(z.chg>0){z.chg-=dt;sp=z.chg>1?0:10.5}}
  if(tgt){if(td<3||!(tgt===m&&follow(toMe,z,v0))){dx=(tgt.x-z.x)/td;dz=(tgt.z-z.z)/td}else{dx=v0.x;dz=v0.z}}
  else if(z.horde){if(follow(toCamp,z,v0)){dx=v0.x;dz=v0.z}}
  else{z.wt-=dt;if(z.wt<0){z.wt=rnd(2,6);z.gx=z.wx+rnd(-5,5);z.gz=z.wz+rnd(-5,5)}const d=hypot(z.gx-z.x,z.gz-z.z);if(d>.6){dx=(z.gx-z.x)/d;dz=(z.gz-z.z)/d;sp*=.35}}
  const reach=z.r+.95+(tgt&&tgt.ride!=null?1.300:0);
  if(tgt&&td<reach&&!z.bite&&z.cd<=0){z.bite=.38}
  if(z.bite){z.bite-=dt;dx=dz=0;if(tgt)z.yaw=Math.atan2(tgt.x-z.x,tgt.z-z.z);if(z.bite<=0){z.bite=0;z.cd=.8;if(tgt&&td<reach+.35)hurtS(tgt,z.d)}}
  if(tgt&&td<reach*.8)dx=dz=0;
  if(dx||dz){z.x+=dx*sp*dt;z.z+=dz*sp*dt;z.mv=sp/2.500;if(!z.bite)z.yaw+=Math.atan2(sin(Math.atan2(dx,dz)-z.yaw),cos(Math.atan2(dx,dz)-z.yaw))*min(1,dt*9)}
  z.x+=z.kx*dt;z.z+=z.kz*dt;const fr=Math.exp(-9*dt);z.kx*=fr;z.kz*=fr;
  bump(z,min(.45,z.r));
  if(max(abs(z.x),abs(z.z))<16)for(const f of FENCE)if(S.fence[f.i]>0&&eject(z,z.r,f)&&z.cd<=0&&(tgt||z.horde)){z.cd=1.1;z.bite=0;f.shake=.25;S.fence[f.i]-=z.t==='brute'?14:z.t==='boss'?40:4;burst(f.h?z.x:f.x,1,f.h?f.z:z.z,3,[0x9a7448,0xa9b0ad],2.5,.12);if(S.fence[f.i]<=0){S.fence[f.i]=0;sfx.boom();burst(f.x,1,f.z,16,[0x9a7448,0x6f7672],5);toast('The fence is broken','Someone on repair can rebuild it.',2.4)}}}
 for(let i=0;i<Z.length;i++)for(let j=i+1;j<Z.length;j++){const a=Z[i],b=Z[j],dx=b.x-a.x,dz=b.z-a.z,r=(a.r+b.r)*.95;if(abs(dx)>r||abs(dz)>r)continue;const d=hypot(dx,dz)||.01;if(d<r){const p=(r-d)/2/d;a.x-=dx*p;a.z-=dz*p;b.x+=dx*p;b.z+=dz*p}}
 for(const z of Z)z.sp=lerp(z.sp||0,min(12,hypot(z.x-z.px,z.z-z.pz)/dt),.25);Z=Z.filter(z=>z.hp>0)}
const clear=(x,z)=>!block[cell(x,z)]&&max(abs(x),abs(z))>CAMP+7&&hypot(x-me().x,z-me().z)>19&&toCamp[cell(x,z)]<9999;
function ambient(n){let g=0;while(Z.length<n&&g++<400){let x,z;if(random()<.6){const p=pick(PLACES);x=p.x+rnd(-p.w/2-3,p.w/2+3);z=p.z+rnd(-p.d/2-3,p.d/2+3)}else{x=rnd(-74,74);z=rnd(-74,74)}if(clear(x,z)&&hypot(x,z-63)>14)mkZ(zType(),x,z)}}
function hordeOne(){for(let g=0;g<40;g++){const a=rnd(0,6.3),x=clamp(cos(a)*52,-76,76),z=clamp(sin(a)*52,-76,76);if(clear(x,z)){mkZ(zType(),x,z,true);return}}}

/* ---------- clock ---------- */
function roll(loot){const t=LOOT[loot];let r=random()*t.reduce((a,x)=>a+x[3],0);for(const x of t)if((r-=x[3])<=0)return[x[0],ri(x[1],x[2])];return[t[0][0],t[0][1]]}
let wasNight=false,hordeN=0;
function tickClock(dt){const fin=S.stage===3&&S.brewing;if(!fin)S.t+=dt;const n=isNight();
 if(n&&!wasNight){hordeN=6+S.day*5;spawnLeft=hordeN;spawnT=1;if(!fin){toast('Night '+S.day,hordeN+' zombies are coming for the Pocket.');sfx.night()}}wasNight=n;
 if(n){spawnT-=dt;if(spawnT<0&&(fin||spawnLeft>0)&&Z.length<48){spawnLeft--;spawnT=fin?1.5:34/hordeN;hordeOne()}}
 else{spawnT-=dt;if(spawnT<0){spawnT=5;ambient(Math.min(30,13+S.day*2))}}
 if(S.t>=DAY+NIGHT){S.t=0;S.day++;const a=S.crew.filter(s=>!s.dead),eat=min(a.length,S.stock.food);S.stock.food-=eat;const h=a.length-eat;if(h)a.forEach(s=>s.hp=max(5,s.hp-h*9));
  for(const c of boxes)if(!S.loot[c.i]&&random()<.5)S.loot[c.i]=roll(c.loot);for(const z of Z)z.horde=false;Z=Z.filter(z=>z.t==='boss'||hypot(z.x-me().x,z.z-me().z)<30);
  toast('Day '+S.day,h?`Only ${eat} of ${a.length} ate. The hungry are weaker.`:`Everyone ate. ${S.stock.food} food left.`);sfx.dawn();save('dawn');save('now')}
 lastSafe+=dt;if(lastSafe>12&&!n&&S.crew.every(s=>!s.down)){lastSafe=0;save('now')}}
function tickTurrets(dt){for(let i=0;i<(S.up.turret||0);i++){const t=tur[i];t.cd-=dt;const z=nearZ(t,17,false);if(z){t.a=Math.atan2(z.x-t.x,z.z-t.z);if(t.cd<=0){t.cd=.7;shoot(t,t.a,2,18,3);tone(400,120,.05,.03)}}}}
const tur=[[-13,-13],[13,13],[13,-13],[-13,13]].map(([x,z])=>({x,z,a:0,cd:0}));

/* ---------- what next ---------- */
function goal(){if(S.won)return['The cure is done',null];const s=me(),need=STAGE[S.stage],pk=k=>S.stock[k]+has(s,k),to=(loot)=>{let b=null,bd=1e9;for(const c of boxes)if(S.loot[c.i]&&loot.includes(c.loot)){const d=hypot(c.x-s.x,c.z-s.z);if(d<bd){bd=d;b=c}}return b||PLACES.find(p=>loot.includes(p.loot))},home={x:0,z:-3};
 const dn=S.crew.find(o=>o.down);if(dn)return[`Help ${CREW[dn.i].name} up (${Math.ceil(dn.down)}s)`,dn];
 if(S.stage===3&&S.brewing)return['Hold the fence until the cure is done',{x:-8,z:-8}];
 if(S.t>DAY)return[inCamp(s)?'Hold the fence until dawn':'Get back to the Pocket',home];
 const loot=s.pocket.some(p=>!keep(p));if(inCamp(s)&&loot)return['Empty your pocket at the stash',home];
 if(S.t>DAY-18)return[inCamp(s)?'Night is close. Get ready.':'Night is close. Head home.',home];
 if(s.pocket.length>=cap()&&loot)return['Pocket full. Carry it home.',home];
 if(has(s,'core'))return["Carry Patient Zero's sample home",home];
 if(!S.up.pistol){if(S.stock.scrap>=5)return['Open Camp and build the pistol',home];if(pk('scrap')>=5)return['Carry the scrap home',home];return[`Find scrap for a pistol (${pk('scrap')} of 5)`,to(['car','hardware'])]}
 if(pk('food')<S.crew.filter(o=>!o.dead).length)return['Food is low. Search the supermarket.',to(['market','house'])];
 if(S.brewing)return S.crew.some(o=>ok(o)&&o.job==='lab'&&o.i!==S.me)?[`Lab is working. Stock up on scrap and food.`,to(['hardware','market'])]:['The lab is empty. Put someone on it.',{x:-8,z:-8}];
 if(S.stage===3){if(!drops.some(d=>d.k==='core'))return['Take down Patient Zero in the crater',boss||{x:0,z:63}];return['Pick up the sample',drops.find(d=>d.k==='core')]}
 for(const k in need.c)if(pk(k)<need.c[k]){const w={blood:'Beat zombies for blood',notes:'Search the university for notes',chems:'Search the hospital for chemicals',meds:'Find bandages for the serum'}[k];return[`${w} (${pk(k)} of ${need.c[k]})`,k==='blood'?drops.filter(d=>d.k==='blood').sort((a,b)=>hypot(a.x-s.x,a.z-s.z)-hypot(b.x-s.x,b.z-s.z))[0]||nearZ(s,200,false)||home:to({notes:['university'],chems:['hospital'],meds:['hospital','police']}[k])]}
 return['Carry it all home',home]}

/* ---------- drawing ---------- */
const P=new THREE.Matrix4(), HEROES=['juno','otis','priya','kane','wren'], SIZE=1.12, TOOLS={};
const tool=(h,k)=>{h.tools=h.tools||{};const id=k==='bat'&&S.up.nails?'nailed':k;if(!h.tools[id])h.tools[id]=TOWN.tool(k,id==='nailed');h.tools[id].visible=true;return h.tools[id]};
const crewH=HEROES.map(n=>new RIG.Human(n,scene,SIZE)), pool={};
function body(name){const l=pool[name]||(pool[name]=[]);const h=l.pop()||new RIG.Human(name,scene,1);h.name=name;h.root.visible=true;return h}
const giveBack=h=>{h.root.visible=false;h.mat.emissiveIntensity=0;pool[h.name].push(h)};
function person(s,dt){const h=crewH[s.i];h.root.visible=!s.dead;if(s.dead)return;const mine=s.i===S.me&&mode!=='title',o={x:s.x,z:s.z,yaw:s.yaw,t:T+s.i*3,speed:s.sp||0,act:'',k:0,lie:s.down>0},hot=T-(s.aimT||-9)<1.300;let g=null;
 if(s.ride!=null){const c=cars[s.ride],k=s.seat||0,bed=k>=c.T.seats*2,q=cos(c.a),n=sin(c.a),lx=bed?(k%2?-.35:.35):(k%2?-.38:.38),lz=bed?c.T.bed[0]+.7:c.o.seat[1]-(k>>1)*.9-.12;o.act='drive';o.x=c.x+lx*q+lz*n;o.z=c.z-lx*n+lz*q;o.yaw=c.a;o.y=bed?-.33:-.45;o.speed=0}
 else if(o.lie);else if(mode==='title'){if(s.i===3)o.act='carry',g='rifle';if(s.i===1)g='hammer'}
 else if(mine){if(weapon==='bat'){o.act='bat';o.k=s.swing;g='bat'}else{g=weapon;o.act=weapon==='pistol'?hot||aim.down?'pistol':'':hot||aim.down?'long':'carry'}}
 else if(s.job==='guard'||s.job==='follow'){g='rifle';o.act=hot?'long':'carry'}
 else if(hot){g='pistol';o.act='pistol'}else if(s.swing>0&&!s.mv){g='hammer';o.act='tool';o.k=(T*1.100+s.i*.3)%1}
 h.hold(g?tool(h,g):null);h.pose(o,dt);h.mat.emissive.setRGB(1,.1,.05);h.mat.emissiveIntensity=s.hurt>0?.35:0}
const ZK={walker:['z_man','z_shirt','z_woman'],runner:['z_woman','z_man'],brute:['z_brute'],boss:['z_zero']};
function zombie(z,dt){if(!z.h){const l=ZK[z.t];z.h=body(l[z.look%l.length]);z.h.ph=rnd(0,6);z.limp=z.t==='runner'?.1:rnd(.2,.9)}const h=z.h;h.k=(z.t==='brute'?1.360:z.t==='boss'?1.750:z.k)*SIZE;h.root.scale.setScalar(h.k);h.root.visible=true;
 h.pose({x:z.x,z:z.z,yaw:z.yaw,t:T+z.ph*0+z.look*5,speed:z.sp||0,act:'zombie',limp:z.limp,fast:z.t==='runner',bite:z.bite?1-abs(z.bite-.19)/.19:z.chg>1?1:0},dt);h.mat.emissive.setRGB(1,.25,.15);h.mat.emissiveIntensity=z.hurt>0?.22:z.t==='boss'?.05+.04*sin(T*5):0}
let hadZ=new Set();
function draw(dt){dyn.n=glow.n=orbs.n=bits.n=0;dyn.pat=PAT.wood;
 for(const s of S.crew)person(s,dt);
 const vx=me().x,vz=me().z,now=new Set();for(const z of Z){if(abs(z.x-vx)<30&&abs(z.z-vz)<30){zombie(z,dt);now.add(z)}else if(z.h){giveBack(z.h);z.h=null}}
 for(const z of hadZ)if(!now.has(z)&&z.h&&!corpses.some(c=>c.z===z)){giveBack(z.h);z.h=null}hadZ=now;
 for(const c of corpses){const z=c.z,h=z.h;c.l-=dt;if(!h)continue;if(!c.on){c.on=1;h.mat.emissiveIntensity=0}c.f=min(1,c.f+dt*2.400);z.x+=c.dx*c.k*dt*4;z.z+=c.dz*c.k*dt*4;c.k*=Math.exp(-5*dt);const e=c.f*c.f*(3-2*c.f);h.root.position.set(z.x,.13*e*h.k-max(0,1.500-c.l)*.35,z.z);h.root.rotation.set(-PI/2*e,z.yaw,0,'YXZ')}
 while(corpses.length>16)corpses[0].l=0,corpses[0].z.h&&giveBack(corpses[0].z.h),corpses.shift();corpses=corpses.filter(c=>{if(c.l>0&&c.z.h)return true;if(c.z.h)giveBack(c.z.h);c.z.h=null;return false});
 for(const c of cars){const o=c.o,g=o.root;g.visible=abs(c.x-vx)<46&&abs(c.z-vz)<46||mode==='title';if(!g.visible)continue;c.roll+=((c.on?(c.yr||0)*c.v*.0032:0)-c.roll)*min(1,dt*7);g.position.set(c.x,0,c.z);g.rotation.y=c.a;o.tilt.rotation.z=c.roll;o.tilt.rotation.x=c.on?-.0*c.v:0;o.tilt.position.y=c.on?sin(T*34)*.003:c.hp<=0?-.06:0;for(const w of o.wheels){w.st.rotation.y=w.front?c.steer*.5:0;w.sp.rotation.x=c.spin}
  if(c.hp<=0&&!c.burnt){c.burnt=1;o.paint.color.multiplyScalar(.22);o.paint.clearcoat=0;o.paint.roughness=.95}
  if(c.on){const n=light.dark>.3;if(o.lights!==n){o.lights=n;o.lit(n)}}if((c.hp<35&&c.on||c.hp<=0&&T%60<60&&c.i%2===0)&&random()<dt*9)puffs.push({x:c.x+sin(c.a)*c.T.wb[1],y:1.100,z:c.z+cos(c.a)*c.T.wb[1],vx:rnd(-.3,.3)+.4,vy:1.600,vz:rnd(-.3,.3),s:.6,l:2.2,d:.12})}
 for(const f of FENCE){const hp=S.fence[f.i],r=hp/fenceMax(),lv=S.up.fence||0,k=f.shake=max(0,f.shake-dt),j=k*sin(T*60)*.4;Q.setFromEuler(E.set(0,f.h?0:PI/2,0,'XYZ'));P.compose(V.set(f.x+j,0,f.z+j),Q,W.set(1,1,1));
  const tone=[0x9a7a52,0x86684a,0xa88a62,0x776048,0x94714a],b2=(...a)=>dyn.box(...a.slice(0,7),0,0,a[7]||0,P);dyn.pat=PAT.wood;for(const q of[-2.750,2.750])b2(q,1.150,0,.17,2.300,.17,0x5b4330);
  if(hp<=0){for(let i=0;i<5;i++)b2(-2+i*1.050,.1,.3*(i%2)-.1,1.300,.05,.2,tone[i],.05);continue}
  if(f.gate){const open=S.crew.some(s=>!s.dead&&hypot(s.x-f.x,s.z-f.z)<(s.ride!=null?8:3.4))&&!Z.some(z=>hypot(z.x-f.x,z.z-f.z)<4);f.o=lerp(f.o||0,open?1:0,min(1,dt*7));const a=f.o*1.450;for(const e of[-1,1]){const M2=new THREE.Matrix4().makeRotationY(e*a).setPosition(e*2.650,0,0).premultiply(P),g=(...q)=>dyn.box(...q.slice(0,7),0,0,q[7]||0,M2);dyn.pat=PAT.metal;for(let i=0;i<5;i++)g(-e*(.27+i*.52),1.050,0,.5,1.800,.05,i%2?0xa8452f:0xcfc6ae);dyn.pat=PAT.wood;for(const y of[.45,1.650])g(-e*1.300,y,.06,2.600,.12,.06,0x4a3a2a);g(-e*1.300,1.050,.07,2.800,.1,.05,0x4a3a2a,-e*.44)}continue}
  const n=17;for(let i=0;i<n;i++){if((i*7%n)/n>r+.12)continue;dyn.pat=lv&&i%3===0?PAT.metal:PAT.wood;b2(-2.560+i*.32,1+(i*7%5)*.035,(i%2)*.02,.29,1.950+(i*3%4)*.05,.045,lv&&i%3===0?0x858c8a:tone[i*3%5],(i*5%7-3)*.008+(1-r)*sin(i*9)*.12)}dyn.pat=PAT.wood;for(const y of[.5,1.500])b2(0,y,-.07,5.500,.13,.07,0x6a5036);if(lv>1)for(let i=0;i<9;i++)b2(-2.400+i*.6,2.150,.02,.03,.55,.03,0xa9b0ad,.4*(i%2?1:-1))}
 dyn.pat=PAT.metal;for(let i=0;i<(S.up.turret||0);i++){const t=tur[i];for(let k=0;k<3;k++){const a=k*2.090;dyn.box(t.x+cos(a)*.25,.6,t.z+sin(a)*.25,.06,1.300,.06,0x4a4e4c,-a,0,.35)}P.makeRotationY(t.a).setPosition(t.x,0,t.z);const g=(...q)=>dyn.box(...q.slice(0,7),0,0,0,P);g(0,1.400,0,.34,.3,.55,0x5f6650);g(.22,1.400,-.05,.14,.24,.3,0x7d7a44);for(const q of[-.06,.06])g(q,1.420,.6,.045,.045,.7,0x232527)}
 // fire, smoke, sparks
 flame.add(0,.5,0,2.4+.2*sin(T*17),1,.36,.08,.07);
 for(let i=0;i<7;i++){const q=(T*.24+i/7)%1;smoke.add(sin(T*.4+i)*.3*q+q*.9,1.500+q*4.200,q*.25,.6+q*1.700,.16,.15,.15,.13*(1-q)*min(1,q*5))}for(let i=0;i<9;i++){const q=(T*.45+i*.137)%1;flame.add(sin(i*3+T*2)*.5*q,.5+q*2.700,cos(i*5+T*1.500)*.5*q,.055,3,1.200,.3,1-q)}
 for(const p of puffs)smoke.add(p.x,p.y,p.z,p.s*(1+(2-p.l)*.6),p.d,p.d*.95,p.d*.88,min(.42,p.l*.3));
 for(const c of boxes)if(S.loot[c.i]&&abs(c.x-vx)<26&&abs(c.z-vz)<24){const y=(c.kind==='crate'?1.500:c.kind==='car'?2.200:2.350)+sin(T*2.500+c.i)*.08;orbs.box(c.x,y,c.z,.13,.13,.13,0xffe2a0);flame.add(c.x,y,c.z,.75,1,.75,.35,.3)}
 vials.n=vialAt.length;for(const d of drops){const y=.32+sin(T*3+d.x)*.05,c=ITEM[d.k][2];if(d.k==='blood'||d.k==='chems'||d.k==='core')vials.box(d.x,y+.05,d.z,.2,d.k==='core'?.6:.38,.2,c,T);else{dyn.pat=0;dyn.box(d.x,y,d.z,.34,.22,.26,c,T)}flame.add(d.x,.25,d.z,d.k==='core'?3:1.300,...C(c).toArray(),.4)}vials.done();
 for(const p of parts)bits.box(p.x,p.y,p.z,p.s,p.s*.8,p.s,p.c,p.l*5,p.l*4);
 for(const t of trac)glow.box(t.x+sin(t.a)*t.d/2,1.500,t.z+cos(t.a)*t.d/2,.025,.025,t.d,0xffe2a0,t.a);
 if(mode==='play'){const s=me();if(flash>0)flame.add(s.x+sin(s.yaw)*1.150,1.500,s.z+cos(s.yaw)*1.150,1.300,4,2.4,.9,1),flame.add(s.x+sin(s.yaw)*1.500,1.500,s.z+cos(s.yaw)*1.500,.6,5,3.6,1.800,1);
  const g=goal()[1],o=s.ride!=null?1.900:0;if(g){const a=Math.atan2(g.x-s.x,g.z-s.z),d=hypot(g.x-s.x,g.z-s.z);if(d>4)for(const e of[-1,1]){const q=1.500+o+sin(T*4)*.1;glow.box(s.x+sin(a)*q+cos(a)*e*.15,.07,s.z+cos(a)*q-sin(a)*e*.15,.1,.02,.46,0xff5436,a-e*.75)}}
  if(s.prog>0)for(let i=0;i<14;i++)if(i/14<s.prog)glow.box(s.x+sin(i/14*6.283)*.62,.09,s.z-cos(i/14*6.283)*.62,.2,.02,.07,0xffe2a0,-i/14*6.283)}
 for(const z of Z)if(z.hp<z.max&&z.t!=='boss'&&abs(z.x-vx)<24)glow.box(z.x-.35*(1-z.hp/z.max),2.250*z.k,z.z,.7*z.hp/z.max,.05,.03,0xff5436);
 dyn.done();glow.done();orbs.done();bits.done();flame.done();smoke.done()}

/* ---------- light and camera ---------- */
const DAYL={fog:new THREE.Color(0xdcc3a0),sun:new THREE.Color(0xfff0d2),si:1.15,hi:.55},DUSK={fog:new THREE.Color(0xc9785a),sun:new THREE.Color(0xff9a5c),si:1.05,hi:.42},NITE={fog:new THREE.Color(0x141b2c),sun:new THREE.Color(0x7f9ddb),si:.3,hi:.17};
const cp=new THREE.Vector3(0,3,12),ct=new THREE.Vector3();
function light(){let a=DAYL,b=DUSK,k=0;const t=mode==='title'?DAY-8:S.t;if(S.stage===3&&S.brewing){a=b=NITE}else if(t<8){a=NITE;b=DAYL;k=t/8}else if(t>DAY-22&&t<DAY-6)k=(t-DAY+22)/16;else if(t>=DAY-6){a=DUSK;b=NITE;k=min(1,(t-DAY+6)/12);if(mode==='title')k=0}
 scene.fog.color.copy(a.fog).lerp(b.fog,k).convertSRGBToLinear();scene.background.copy(scene.fog.color);sun.color.copy(a.sun).lerp(b.sun,k).convertSRGBToLinear();sun.intensity=lerp(a.si,b.si,k);hemi.intensity=lerp(a.hi,b.hi,k);const dark=light.dark=clamp((.95-sun.intensity)/.5,0,1);boxMat.envMapIntensity=rndMat.envMapIntensity=.45-.36*dark;for(const h of crewH)h.mat.envMapIntensity=.6-.45*dark;for(const n in pool)for(const h of pool[n])h.mat.envMapIntensity=.5-.4*dark;
 fire.intensity=(.6+dark*2.2)*(1+.12*sin(T*13)+.08*sin(T*23));lamp.intensity=dark*.7+(flash>0?1.5:0);const s=me();lamp.position.set(s.x,3.600,s.z+1);const mc=mode==='title'?null:myCar();beam.intensity=mc?dark*5:0;if(mc){const n=sin(mc.a),q=cos(mc.a);beam.position.set(mc.x+n*2.500,1,mc.z+q*2.500);beam.target.position.set(mc.x+n*14,.2,mc.z+q*14)}
 const o=mode==='title'?{x:0,z:0}:s;sun.target.position.set(o.x,0,o.z);sun.position.set(o.x-22,38,o.z+(mode==='title'?26:14))}
let zoom=1,far=0;
function camera(dt){const asp=innerWidth/innerHeight,tall=asp<.8;cam.fov=tall?48:38;cam.aspect=asp;
 if(mode==='title'){const a=sin(T*.13)*.16,q=tall?9.200:6.600;cam.position.set(sin(a)*q+.2,1.750,cos(a)*q);cam.lookAt(0,tall?1.500:1.350,0);scene.fog.near=16;scene.fog.far=95}
 else{const c=myCar(),v=c?abs(c.v):0;far=lerp(far,c?.32+v*.028:0,1-Math.exp(-2.500*dt));scene.fog.near=30;scene.fog.far=78;const s=me(),h=(tall?15.500:11.800)*zoom*(1+far),k=1-Math.exp(-(c?9:7)*dt),lx=c?sin(c.va)*c.v*.32:0,lz=c?cos(c.va)*c.v*.32:0;ct.x=lerp(ct.x,s.x+lx,k);ct.z=lerp(ct.z,s.z+lz,k);const q=calm?0:shake*.4;cam.position.set(ct.x+rnd(-q,q),h,ct.z+h*.84+rnd(-q,q));cam.lookAt(ct.x,.9,ct.z)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld()}

/* ---------- input ---------- */
const cv=$('c');
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&mode!=='play')return;if(e.code==='Escape'){if(mode==='panel')closePanel();else if(mode==='play')openPanel('crew');return}
 if(mode!=='play')return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;audio();
 if(e.code==='KeyQ')swapGun();if(e.code==='KeyH')heal();if(e.code==='KeyE')enterCar();if(e.code==='KeyC'||e.code==='KeyB')openPanel(e.code==='KeyB'?'build':'crew');const n='12345'.indexOf(e.key);if(n>=0&&e.key)play(n)});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',letGo);
function letGo(){for(const k in keys)keys[k]=false;aim.down=hitDown=false;stick.on=false;stick.x=stick.z=0;$('stick').hidden=true}
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1),mp=new THREE.Vector3();
function point(e){ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);if(ray.ray.intersectPlane(plane,mp)){aim.x=mp.x;aim.z=mp.z}}
cv.addEventListener('pointerdown',e=>{if(mode!=='play')return;audio();if(e.pointerType==='mouse'){aim.on=true;aim.auto=false;aim.down=true;point(e);return}
 aim.auto=true;if(stick.on)return;stick.on=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;cv.setPointerCapture(e.pointerId);const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform=''});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(mode==='play'){aim.on=true;aim.auto=false;point(e)}return}if(!stick.on||e.pointerId!==stick.id)return;let x=(e.clientX-stick.ox)/48,z=(e.clientY-stick.oy)/48;const l=hypot(x,z);if(l>1){x/=l;z/=l}stick.x=x;stick.z=z;$('stick').firstElementChild.style.transform=`translate(${x*40}px,${z*40}px)`});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType==='mouse'){aim.down=false;hitDown=false}if(e.pointerId===stick.id){stick.on=false;stick.id=null;stick.x=stick.z=0;$('stick').hidden=true}if(e.pointerId===hitId){hitDown=false;hitId=null}});
let hitId=null;$('hit').addEventListener('pointerdown',e=>{audio();hitDown=true;hitId=e.pointerId;aim.auto=true});
cv.addEventListener('wheel',e=>{zoom=clamp(zoom*(1+Math.sign(e.deltaY)*.08),.6,1.350)},{passive:true});cv.addEventListener('contextmenu',e=>e.preventDefault());
const guns=()=>['bat',S.up.pistol&&'pistol',S.up.shotgun&&'shotgun'].filter(Boolean);
function swapGun(){const g=guns();weapon=g[(g.indexOf(weapon)+1)%g.length];me().swing=0;hud(true)}
const quick=(id,f)=>$(id).addEventListener('click',e=>{audio();f(e);if(mode==='play')e.currentTarget.blur()});
quick('swap',swapGun);quick('heal',heal);quick('car',enterCar);quick('campb',()=>openPanel('crew'));quick('cureb',()=>openPanel('cure'));quick('mute',()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';if(muted)engine(false);else{audio();engine(!!myCar())}});
$('crew').addEventListener('click',e=>{const b=e.target.closest('button');if(b){if(mode==='play'){const i=+b.dataset.i;if(ok(S.crew[i]))play(i);b.blur()}}});
$('pocket').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||mode!=='play')return;const s=me(),p=s.pocket[+b.dataset.i];b.blur();if(!p)return;if(p.k==='meds'){heal();return}s.pocket.splice(+b.dataset.i,1);drops.push({x:s.x,z:s.z,k:p.k,n:p.n,l:p.k==='core'?1e9:70,w:2.5});say(s.x,s.z,'Dropped '+ITEM[p.k][0].toLowerCase());hud(true)});

/* ---------- HUD ---------- */
const hex=h=>'#'+h.toString(16).padStart(6,'0');
const shots=[];
function portraits(){const w=96,sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(13.500,1,.1,20),rt=new THREE.WebGLRenderTarget(w,w,{encoding:THREE.sRGBEncoding}),px=new Uint8Array(w*w*4),k=document.createElement('canvas');k.width=k.height=w;const g=k.getContext('2d'),l=new THREE.DirectionalLight(0xfff0dd,1);l.position.set(2,3,4);sc.add(l,new THREE.HemisphereLight(0xffffff,0x80705c,.75));sc.background=new THREE.Color(0x3a4032);
 crewH.forEach((h,i)=>{scene.remove(h.root);sc.add(h.root);h.root.visible=true;h.hold(null);h.pose({x:0,z:0,yaw:.25,t:0,speed:0,act:''},.016);const y=h.K.h[4].y*SIZE+.07;c.position.set(0,y,1.700);c.lookAt(0,y-.03,0);R.setRenderTarget(rt);R.render(sc,c);R.readRenderTargetPixels(rt,0,0,w,w,px);const d=g.createImageData(w,w);for(let r=0;r<w;r++)d.data.set(px.subarray((w-1-r)*w*4,(w-r)*w*4),r*w*4);g.putImageData(d,0,0);shots[i]=k.toDataURL('image/jpeg',.88);sc.remove(h.root);scene.add(h.root)});R.setRenderTarget(null);rt.dispose()}
const face=c=>`<span class="face"><img alt="" src="${shots[CREW.indexOf(c)]||''}"></span>`;
const memo={};const set=(id,v,f)=>{if(memo[id]!==v){memo[id]=v;f?f(v):$(id).innerHTML=v}};
const status=s=>s.dead?'Gone':s.down?'Down':s.i===S.me?'You':JOB[s.job];
function drawCrew(){set('crew',S.crew.map((s,i)=>`<button data-i="${i}" class="${i===S.me?'me':''} ${s.down?'down':''}" ${s.dead?'disabled':''} aria-label="Play as ${CREW[i].name}, ${status(s)}">${face(CREW[i])}<span><span class="nm">${CREW[i].name}</span><small>${s.job==='follow'&&i!==S.me&&ok(s)?'With you':status(s)}</small><span class="hp" style="display:block"><i style="width:${s.dead?0:Math.ceil(s.hp/5)*5}%;${s.hp<35?'background:#ff5436':''}"></i></span></span></button>`).join(''))}
const curePct=()=>S.stage>3?100:floor((S.stage+(S.brewing?S.work/STAGE[S.stage].w:0))*25);
function hud(){const s=me(),n=isNight(),fin=S.stage===3&&S.brewing;
 set('day','Day '+S.day);const left=Math.ceil(n?DAY+NIGHT-S.t:DAY-S.t);set('when',fin?'Last stand':n?`Dawn in ${left}s`:`Night in ${left}s`);
 set('bar',Math.round((fin?S.work/120:n?(S.t-DAY)/NIGHT:1-S.t/DAY)*100),v=>{$('bar').firstElementChild.style.width=v+'%';$('bar').firstElementChild.style.background=n?'#ff5436':''});
 set('stock',['food','scrap','ammo','meds'].map(k=>`<span class="${k==='food'&&S.stock.food<S.crew.filter(c=>!c.dead).length?'low':''}" title="${ITEM[k][0]} in the stash">${icon(k)}${S.stock[k]}</span>`).join(''));
 drawCrew();set('goal',goal()[0]);
 set('pocket',Array.from({length:cap()},(_,i)=>{const p=s.pocket[i];return `<button data-i="${i}" ${p?`aria-label="${ITEM[p.k][0]}, ${p.n}. Tap to ${p.k==='meds'?'use':'drop'}" title="${ITEM[p.k][0]}: tap to ${p.k==='meds'?'use':'drop'}" style="color:${hex(ITEM[p.k][2])}"`:'aria-label="Empty slot"'}>${p?icon(p.k)+`<b>${p.n}</b>`:''}</button>`}).join(''));
 $('pocket').classList.toggle('full',s.pocket.length>=cap());
 set('hint',hintTxt||(inCamp(s)?'':'Your pocket'));set('cureb',icon('vial')+`<span>Cure</span> ${curePct()}%`);
 set('swap',GUN[weapon].n+(weapon==='bat'?'':'<br>'+has(s,'ammo')));set('heal',icon('meds')+has(s,'meds'));$('swap').disabled=guns().length<2;{const d=s.ride!=null;$('car').hidden=!d&&!nearCar(s);set('car',d?'Get out':'Drive');set('hit',d?'Brake':'Attack')}
 set('campb',inCamp(s)&&BUILD.some(b=>!b.many&&can(b))?'Build ready':'Camp',v=>{$('campb').textContent=v;$('campb').classList.toggle('go',v!=='Camp')});
 $('boss').hidden=!boss||hypot(boss.x-s.x,boss.z-s.z)>32;if(boss)$('boss').querySelector('i').style.width=boss.hp/boss.max*100+'%'}
const mg=$('map').getContext('2d');
function minimap(){const k=264/160,s=me(),p=(o,c,r)=>{mg.fillStyle=c;mg.beginPath();mg.arc((o.x+80)*k,(o.z+80)*k,r,0,7);mg.fill()};mg.globalAlpha=1;mg.drawImage(gtex,0,0,264,264);mg.fillStyle='#1a1f1855';mg.fillRect(0,0,264,264);mg.strokeStyle='#f4ead3';mg.lineWidth=4;mg.strokeRect(66*k,66*k,28*k,28*k);for(const c of cars)if(c.hp>0){mg.save();mg.translate((c.x+80)*k,(c.z+80)*k);mg.rotate(-c.a);mg.fillStyle='#8fd0e0';mg.fillRect(-2.5,-4.500,5,9);mg.restore()}
 for(const z of Z)if(hypot(z.x-s.x,z.z-s.z)<34||z.t==='boss')p(z,'#ff5436',z.t==='boss'?9:4);for(const c of S.crew)if(!c.dead)p(c,'#f4ead3',4.500);const g=goal()[1];if(g){mg.strokeStyle='#ffd25a';mg.lineWidth=5;mg.beginPath();mg.arc((g.x+80)*k,(g.z+80)*k,9+3*sin(T*5),0,7);mg.stroke()}p(s,'#20180f',9);p(s,'#fff',6)}
function labels(){let i=0;const add=(x,y,z,txt,col,op,size)=>{if(i>=lab.length)return;V.set(x,y,z).project(cam);if(abs(V.x)>1.1||abs(V.y)>1.1)return;const e=lab[i++];if(e.hidden)e.hidden=false;if(e.textContent!==txt)e.textContent=txt;e.style.color=col;e.style.opacity=op;e.style.fontSize=size+'px';e.style.transform=`translate(${(V.x+1)/2*innerWidth}px,${(1-V.y)/2*innerHeight}px) translate(-50%,-50%)`};
 if(mode==='play'){for(const f of floats)add(f.x,f.y+(1.300-f.l)*1.2,f.z,f.txt,f.col,min(1,f.l*2),17);
  const s=me();if(inCamp(s))for(const[n,x,y,z]of[['Lab',-8,2.900,-10],['Workbench',8,2.200,-10],['Garden',8.500,1.300,10],['Stash',0,1.900,-5]])add(x,y,z,n,'#f4ead3',.9,14);
  for(const c of S.crew)if(!c.dead&&(c.down||c.i!==S.me&&hypot(c.x-s.x,c.z-s.z)<14))add(c.x,c.down?1.300:2.500,c.z,c.down?`${CREW[c.i].name} ${Math.ceil(c.down)}s`:CREW[c.i].name,c.down?'#ff8a70':'#f4ead3',.95,14)}
 for(;i<lab.length;i++)if(!lab[i].hidden)lab[i].hidden=true}

/* ---------- panels ---------- */
let tab='crew';
const cost=c=>`<span class="cost">${Object.entries(c).map(([k,n])=>`<span>${icon(k)}${n}</span>`).join('')}</span>`;
const maxed=b=>b.many?false:b.lv?(S.up[b.k]||0)>=b.lv:!!S.up[b.k], price=b=>b.k==='fence'&&S.up.fence?{scrap:18}:b.c;
const can=b=>!maxed(b)&&Object.entries(price(b)).every(([k,n])=>S.stock[k]>=n);
function openPanel(t){if(mode!=='play'&&mode!=='panel')return;tab=t;mode='panel';letGo();$('panel').hidden=false;panel();$('close').focus({preventScroll:true})}
function closePanel(){$('panel').hidden=true;mode='play';document.activeElement?.blur()}
function panel(){for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',b.dataset.tab===tab);const here=inCamp(me());
 $('pan').innerHTML=tab==='crew'?S.crew.map((s,i)=>`<div class="who">${face(CREW[i])}<div><b>${CREW[i].name}</b> · ${s.dead?'Gone':s.down?'Down':Math.ceil(s.hp)+' health'}<p>${CREW[i].skill}</p></div>${s.dead?'':`<div class="jobs">${i===S.me?'<button class="on" disabled>This is you</button>':`<button data-play="${i}" ${s.down?'disabled':''}>Play as</button>`+Object.keys(JOB).map(j=>`<button data-job="${j}" data-i="${i}" class="${s.job===j?'on':''}" aria-pressed="${s.job===j}">${JOB[j]}</button>`).join('')}</div>`}</div>`).join('')
 :tab==='build'?`<p>${here?`In the stash: ${S.stock.scrap} scrap, ${S.stock.ammo} ammo.`:'Go back to the Pocket to build.'}</p>`+BUILD.map((b,i)=>`<div class="it"><div><b>${b.n}</b>${b.lv?` (${S.up[b.k]||0} of ${b.lv})`:''}<p>${b.d}</p></div><button data-build="${i}" class="${can(b)&&here?'go':''}" ${can(b)&&here?'':'disabled'}>${maxed(b)?'Built':cost(price(b))}</button></div>`).join('')
 :STAGE.map((st,i)=>{const d=i<S.stage,on=i===S.stage,f=d?100:on&&S.brewing?S.work/st.w*100:0;return `<div class="stage ${d||on?'':'off'}"><div class="vial"><i style="height:${f}%"></i></div><div><b>${st.n}</b>${d?' · done':on&&S.brewing?' · lab is working':''}<p>${st.d}</p>${d||on&&S.brewing?'':Object.entries(st.c).map(([k,n])=>`<span class="cost">${icon(k)}${ITEM[k][0]}: ${min(S.stock[k],n)} of ${n} in the stash</span>`).join('')}</div></div>`}).join('')}
$('panel').addEventListener('click',e=>{if(e.target===$('panel'))return closePanel();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;panel();$('pan').scrollTop=0}else if(b.id==='close')closePanel();
 else if(d.play){play(+d.play);closePanel()}else if(d.job){S.crew[d.i].job=d.job;const y=$('pan').scrollTop;panel();$('pan').scrollTop=y;$('pan').querySelector(`[data-job=${d.job}][data-i="${d.i}"]`)?.focus({preventScroll:true})}
 else if(d.build){const i=BUILD[d.build];if(!can(i))return;const c=price(i);for(const k in c)S.stock[k]-=c[k];if(i.k==='ammo')S.stock.ammo+=14;else{const old=fenceMax();S.up[i.k]=(S.up[i.k]||0)+1;if(i.k==='fence')S.fence=S.fence.map(h=>h+fenceMax()-old);if(GUN[i.k])weapon=i.k}sfx.build();save('now');const y=$('pan').scrollTop;panel();$('pan').scrollTop=y}});

/* ---------- save, start, finish ---------- */
const store={get(k){try{return JSON.parse(localStorage.getItem('fiveleft-'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('fiveleft-'+k,v)}catch(e){}},del(k){try{localStorage.removeItem('fiveleft-'+k)}catch(e){}}};
const pack=()=>JSON.stringify({...S,cars:cars.map(c=>[+c.x.toFixed(2),+c.z.toFixed(2),+c.a.toFixed(3),Math.ceil(c.hp)]),crew:S.crew.map(c=>({...c,ride:null})),weapon,drops:drops.filter(d=>d.k==='core').map(d=>({...d}))});
function save(k){if(!S.won)store.set(k,pack())}
function load(s){S=s;S.crew=S.crew.map(live);while(S.loot.length<boxes.length){const b=boxes[S.loot.length];S.loot.push(roll(b.loot))}
 if(!S.fence.length)S.fence=FENCE.map(()=>fenceMax());engine(false);cars.forEach((c,i)=>{const d=s.cars&&s.cars[i]||[CARDEF[i].x,CARDEF[i].z,CARDEF[i].a,100];if(c.set&&!c.on)carCells(c,-1);[c.x,c.z,c.a,c.hp]=d;c.va=c.a;c.v=c.steer=0;c.on=false;c.set=1;if(c.burnt){c.burnt=0;c.o.paint.color.copy(C(CARDEF[i].col));c.o.paint.clearcoat=.7;c.o.paint.roughness=.42}c.o.lit(false);c.o.lights=false;carCells(c,1);moveLoot(c)});flood(toCamp,0,2);for(const c of S.crew){c.ride=null;bump(c,.4)}for(const c of corpses)if(c.z.h)giveBack(c.z.h);corpses=[];for(const z of Z)if(z.h)giveBack(z.h);hadZ=new Set();puffs=[];blood.clear();weapon=s.weapon||'bat';Z=[];drops=(s.drops||[]).map(d=>({...d,l:1e9}));parts=[];trac=[];floats=[];boss=null;wasNight=isNight();spawnLeft=0;spawnT=2;hordeN=6+S.day*5;if(wasNight)spawnLeft=hordeN>>1;for(const k in acc)acc[k]=0;flood(toMe,me().x,me().z);ambient(12+S.day*2);
 if(S.stage===3&&!S.brewing&&!S.stock.core&&!drops.length&&!S.crew.some(c=>has(c,'core')))wakeBoss()}
function begin(s){for(const id of['title','end','panel'])$(id).hidden=true;$('hud').hidden=false;load(s||fresh());mode='play';ct.set(me().x,0,me().z);audio();letGo();document.activeElement?.blur();if(!s){toast('Day 1','Find scrap before dark. Follow the red arrow.',4.5);store.del('dawn')}}
function fresh(){const s=newState();const n={};s.loot=boxes.map(b=>{const c=n[b.loot]=(n[b.loot]||0)+1;return b.loot==='car'?['scrap',2]:b.loot==='university'&&c<10?['notes',1]:b.loot==='hospital'&&c<7?['chems',2]:b.loot==='hospital'&&c<10?['meds',1]:roll(b.loot)});return s}
function finish(win){if(mode==='end')return;leaveCar();mode='end';letGo();const alive=S.crew.filter(s=>!s.dead&&(win||ok(s))).length,e=$('end');e.hidden=false;e.querySelector('h2').textContent=win?'You made the cure':'The Pocket has fallen';
 e.querySelector('p').textContent=win?`${alive} of 5 survivors made it to day ${S.day}, with ${S.kills} zombies beaten.`:`You held out to day ${S.day}, with ${S.kills} zombies beaten and the cure at ${curePct()}%.`;const d=store.get('dawn');$('again').hidden=win||!d;if(d)$('again').textContent='Retry from day '+d.day;$('fresh').className=win||!d?'go':'';if(win){store.del('now');store.del('dawn');sfx.dawn()}else store.del('now');$(win||!d?'fresh':'again').focus()}
$('new').onclick=()=>begin();$('fresh').onclick=()=>begin();$('again').onclick=()=>begin(store.get('dawn'));
$('cont').onclick=()=>begin(store.get('now')||store.get('dawn'));

/* ---------- loop ---------- */
function step(dt){tickClock(dt);tickCrew(dt);if(mode!=='play')return;tickZ(dt);if(mode!=='play')return;tickTurrets(dt);
 for(const d of drops){d.w-=dt;d.l-=dt}drops=drops.filter(d=>d.l>0&&d.n>0)}
function fx(dt){for(const p of parts){p.l-=dt;p.vy-=14*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.06){p.y=.06;p.vx*=.7;p.vz*=.7;p.vy=0}}parts=parts.filter(p=>p.l>0);for(const p of puffs){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}puffs=puffs.filter(p=>p.l>0);if(puffs.length>120)puffs.splice(0,40);for(const t of trac)t.l-=dt;trac=trac.filter(t=>t.l>0);for(const f of floats)f.l-=dt;floats=floats.filter(f=>f.l>0);
 shake=max(0,shake-dt*2.2);flash-=dt;toastT-=dt;if(toastT<0)$('toast').style.opacity=0;const h=$('hurt'),o=+h.style.opacity||0;if(o>0)h.style.opacity=max(0,o-dt*2)}
let last=0,hudT=0,sw=0,sh=0,pT=0,pN=0,pr=min(devicePixelRatio,touch?1.5:2);
function pace(now){ // on a slow device, drop the costly effects first and sharpness second
 if(document.hidden){pT=0;return}if(!pT){pT=now;pN=0;return}pN++;if(now-pT<2500)return;const ms=(now-pT)/pN;pT=now;pN=0;if(ms<27||ms>400)return;if(post.level>1)post.level=1;else if(pr>.8){pr=max(.75,pr*.8);R.setPixelRatio(pr);sw=0}else if(sun.shadow.mapSize.x>1024){sun.shadow.mapSize.setScalar(1024);sun.shadow.map&&sun.shadow.map.dispose();sun.shadow.map=null}}
function frame(now){requestAnimationFrame(frame);const dt=min(.05,(now-last)/1000||0);last=now;if(sw!==innerWidth||sh!==innerHeight){sw=innerWidth;sh=innerHeight;R.setSize(sw,sh,false)}
 if(mode!=='panel')T+=dt;if(mode==='play')step(dt);if(mode!=='panel')fx(dt);
 GFX.time.value=T;TOWN.see.value.set(mode==='title'?0:cam.position.distanceTo(V.set(me().x,1,me().z))-2,R.domElement.width,R.domElement.height);camera(dt);light();draw(mode==='panel'?0:dt);post.render(scene,cam,1-light.dark*.8);pace(now);
 if(mode!=='title'){labels();hudT-=dt;if(hudT<0){hudT=.1;hud();minimap()}}}
async function boot(d){await Promise.all([...HEROES,'z_man','z_shirt','z_woman','z_brute','z_zero'].map(n=>RIG.kinds[n]||new RIG.Human(n,scene,1).drop()||RIG.kinds[n]).map(k=>k.ready));$('load').remove();$('new').hidden=false;S=newState();portraits();S.crew=S.crew.map(live);S.fence=FENCE.map(()=>fenceMax());S.loot=boxes.map(()=>0);S.crew.forEach((s,i)=>{const a=-.25+PI+i*(PI+.5)/4;s.x=-cos(a-PI)*3.3;s.z=-sin(a-PI)*2.2-.2;s.yaw=Math.atan2(-s.x*.35,6)});S.crew.forEach((s,i)=>{const p=[[-1.900,1.100],[-1.150,-.35],[0,-1.300],[1.150,-.35],[1.900,1.100]][i];s.x=p[0];s.z=p[1]-.2;s.yaw=-p[0]*.12});
 $('cont').hidden=!(store.get('now')||store.get('dawn'));if(!$('cont').hidden){$('cont').className='go';$('new').className='';$('new').textContent='New game'}
 if(d&&d.save)try{begin(JSON.parse(d.save))}catch(e){}requestAnimationFrame(frame)}
document.fonts?.load('72px "Saira Stencil One"').then(()=>signs.forEach(f=>f())).catch(()=>{});
addEventListener('pagehide',()=>{if((mode==='play'||mode==='panel')&&!isNight())save('now')});
const hot=window.claude?.hot;hot?.snapshot?.(()=>mode==='play'||mode==='panel'?{save:pack()}:{});
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
if(location.hash==='#test')window.game={cars,enterCar,camera,draw,post,get sun(){return sun},get S(){return S},get Z(){return Z},get mode(){return mode},get boss(){return boss},boxes,keys,goal,step,mkZ,has,begin,play,openPanel,follow,toCamp,flood,block,cell,N,stash,attack,stick,set weapon(v){weapon=v},PLACES,hud};
}
