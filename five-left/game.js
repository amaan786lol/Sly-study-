/* Five left. Sections: data, state, world, field, drawing, combat, crew, zombies, clock, input, HUD, panels, save, loop. */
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
R.setPixelRatio(min(devicePixelRatio,touch?1.5:2));R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(40,1,.5,240);scene.fog=new THREE.Fog(0xd9b08c,34,95);scene.background=new THREE.Color();
const hemi=new THREE.HemisphereLight(0xffffff,0x887755,.6), sun=new THREE.DirectionalLight(0xffffff,1);
sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1024:2048);sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:110});
const fire=new THREE.PointLight(0xff8a3c,0,24,1.6), lamp=new THREE.PointLight(0xffe2b8,0,20,1.4);fire.position.set(0,2.2,0);
scene.add(hemi,sun,sun.target,fire,lamp);
const colors=new Map(), C=h=>{let c=colors.get(h);if(!c)colors.set(h,c=new THREE.Color(h).convertSRGBToLinear());return c};
const cube=new THREE.BoxGeometry(1,1,1), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), V=new THREE.Vector3(), W=new THREE.Vector3();
class Batch{ // every box in the game is an instance in one of these
 constructor(n,mat,shadow){this.m=new THREE.InstancedMesh(cube,mat,n);this.n=0;this.max=n;this.m.setColorAt(0,C(0xffffff));this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=shadow;scene.add(this.m)}
 push(mat,hex){if(this.n>=this.max)return;this.m.setMatrixAt(this.n,mat);this.m.setColorAt(this.n++,C(hex))}
 box(x,y,z,sx,sy,sz,hex,ry=0,rx=0,rz=0,P){Q.setFromEuler(E.set(rx,ry,rz));M.compose(V.set(x,y,z),Q,W.set(sx,sy,sz));if(P)M.premultiply(P);this.push(M,hex)}
 done(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true}}
const lam=()=>new THREE.MeshLambertMaterial({color:0xffffff}), glo=()=>new THREE.MeshBasicMaterial({color:0xffffff,fog:false});
const still=new Batch(7000,lam(),true), dyn=new Batch(1800,lam(),true), glow=new Batch(500,glo(),false);

/* ---------- world ---------- */
let seed=11;const sr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)}; // the town is the same every game
const solids=[], boxes=[], signs=[];
const solid=(x,z,w,d,o={})=>{const s={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,...o};solids.push(s);return s};
const H=(n,loot,x,z,w,d,wall,floor,crates)=>({n,loot,x,z,w,d,wall,floor,crates});
const PLACES=[
 H('Hospital','hospital',-20,-53,26,16,0xd8d6c8,'#8fa39d',11), H('University','university',38,-55,26,16,0xa65a43,'#a08a68',10),
 H('Supermarket','market',57,-13,18,20,0x4f8f8b,'#b0a793',11), H('Hardware','hardware',-57,-10,18,18,0xd09a3f,'#8a8175',10), H('Police','police',-51,46,20,14,0x5b7390,'#8b8f8e',9),
 ...[[23,-23],[-23,-23],[23,23],[-23,23],[20,48],[40,50],[60,40],[-22,50],[62,15],[-62,16],[-56,-46],[66,-46]].map((p,i)=>H('House','house',...p,10,8,[0xc7a27a,0x8f9d78,0xb9735a,0xcbbf9d][i%4],['#93714f','#7d6a55'][i%2],3))];
const gtex=document.createElement('canvas');gtex.width=gtex.height=2048;
{ // ground painting
 const g=gtex.getContext('2d'),K=2048/160,r=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect((x+80)*K,(z+80)*K,w*K,d*K)},sp=(n,f)=>{for(let i=0;i<n;i++)f(sr(-80,80),sr(-80,80))};
 r(-80,-80,160,160,'#8d8558');
 sp(2600,(x,z)=>r(x,z,sr(.3,2.5),sr(.3,2),pick(['#837c50','#989060','#7a784a','#a0915f'])));
 const road=(x,z,w,d)=>{r(x-1,z-1,w+2,d+2,'#a39a88');r(x,z,w,d,'#5c5753')};
 road(-37,-37,74,6);road(-37,31,74,6);road(-37,-37,6,74);road(31,-37,6,74);
 road(-3.500,-80,7,62);road(-3.500,18,7,34);road(-80,-3.500,62,7);road(18,-3.500,62,7);
 r(-37,-37,74,6,'#5c5753');r(-37,31,74,6,'#5c5753');r(-37,-37,6,74,'#5c5753');r(31,-37,6,74,'#5c5753');
 for(let i=-78;i<78;i+=4){if(abs(i)>19){if(i<50)r(-.12,i,.25,2,'#d8c98f');r(i,-.12,2,.25,'#d8c98f')}if(abs(i)<30){for(const q of[-34,34]){r(i,q,2,.2,'#cfc6a6');r(q,i,.2,2,'#cfc6a6')}}}
 for(let i=0;i<150;i++){g.strokeStyle='#45413e';g.lineWidth=2;let x=sr(-78,78),z=pick([-34,34,0,0])+sr(-3,3);if(i%2)[x,z]=[z,x];if(abs(x)<17&&abs(z)<17||z>50)continue;g.beginPath();g.moveTo((x+80)*K,(z+80)*K);for(let j=0;j<4;j++){x+=sr(-1,1);z+=sr(-1,1);g.lineTo((x+80)*K,(z+80)*K)}g.stroke()}
 r(-15.500,-15.500,31,31,'#8a6f4e');for(let i=0;i<500;i++)r(sr(-15,14),sr(-15,14),sr(.2,1.5),sr(.2,1),pick(['#80664a','#957a57','#776042']));
 for(const p of PLACES){r(p.x-p.w/2-1,p.z-p.d/2-1,p.w+2,p.d+2,'#a39a88');r(p.x-p.w/2,p.z-p.d/2,p.w,p.d,p.floor);g.fillStyle='#0000001a';for(let a=0;a<p.w;a+=2)for(let b=0;b<p.d;b+=2)if((a+b)%4)g.fillRect((p.x-p.w/2+a)*K,(p.z-p.d/2+b)*K,2*K,2*K)}
 for(const[q,c]of[[12,'#6b6146'],[10,'#4e4538'],[7.500,'#352e2a'],[4.500,'#241d20']]){g.fillStyle=c;g.beginPath();for(let a=0;a<6.3;a+=.35)g.lineTo((80+cos(a)*q*sr(.88,1.08))*K,(143+sin(a)*q*sr(.88,1.08))*K);g.fill()}
}
{const t=new THREE.CanvasTexture(gtex);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;const p=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshLambertMaterial({map:t}));p.rotation.x=-PI/2;p.receiveShadow=true;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshLambertMaterial({color:C(0x8d8558)}));o.rotation.x=-PI/2;o.position.y=-.08;scene.add(p,o)}
function sign(txt,x,y,z,w,bg,fg='#f4ead3'){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
 const draw=()=>{g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle='#0002';for(let i=0;i<30;i++)g.fillRect(i*37%512,i*53%96,20,5);g.fillStyle=fg;g.font='72px "Saira Stencil One",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,52,480);t.needsUpdate=true};draw();signs.push(draw);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*96/512),new THREE.MeshLambertMaterial({map:t}));m.position.set(x,y,z);m.rotation.x=-.25;scene.add(m)}
function crate(x,z,loot,kind){const c={x,z,loot,kind,full:true,i:boxes.length};boxes.push(c);if(kind!=='car')solid(x,z,1.3,.9);
 const b=(...a)=>still.box(...a);
 if(kind==='shelf'){b(x,.9,z,1.4,1.8,.7,0x6d655a);for(let i=0;i<3;i++)for(let j=0;j<3;j++)b(x-.42+j*.42,.45+i*.55,z+.32,.3,.34,.2,pick([0xc9503a,0xe0b14a,0x4f8f8b,0xe6ddc4]))}
 else if(kind==='locker'){b(x,1,z,1.3,2,.7,0x6f8894);b(x,1,z+.36,.05,1.9,.04,0x40525c);for(const q of[-.32,.32]){b(x+q,1.500,z+.36,.35,.08,.04,0x40525c);b(x+q*.4,1,z+.38,.06,.25,.06,0xe6ddc4)}}
 else if(kind==='fridge'){b(x,1,z,1.100,2,.8,0xdedad0);b(x,1.250,z+.41,1.050,.05,.03,0x8a867d);b(x-.4,1,z+.45,.07,.6,.07,0x77736a)}
 else if(kind==='crate'){b(x,.5,z,1.200,1,.9,0x9a7448);b(x,.5,z+.46,1.240,.16,.05,0x6d4f2e);b(x,1,z,1.260,.1,.96,0x7a5a35)}}
function building(p){const {x,z,w,d,wall}=p,dark=new THREE.Color(wall).multiplyScalar(.72).getHex();
 const run=(ax,az,len,hor,low,doors)=>{for(let i=0;i<len;i+=2){const l=min(2,len-i),m=-len/2+i+l/2;if(doors.some(q=>abs(m-q)<1.600))continue;const h=low?sr(.7,1.1):sr(2.1,3.1),px=ax+(hor?m:0),pz=az+(hor?0:m),sx=hor?l:.5,sz=hor?.5:l;
   still.box(px,h/2,pz,sx,h,sz,wall);still.box(px,.18,pz,sx+.08,.36,sz+.08,dark);if(!low){still.box(px,h,pz,sx+.06,.14,sz+.1,dark);if(hor&&i%4===2)still.box(px,1.300,pz+.27,1.2,.9,.06,0x2c3a3c),still.box(px,1.300,pz+.31,1.3,.08,.05,dark)}
   solid(px,pz,sx,sz)}};
 const big=w>12;
 run(x,z-d/2,w,true,false,big?[w/2-5]:[]);run(x,z+d/2,w,true,true,big?[-w/4,w/4]:[-1,1]);run(x-w/2,z,d,false,false,big?[1,-1]:[]);run(x+w/2,z,d,false,false,big?[1,-1]:[0]);
 if(big)sign(p.n.toUpperCase(),x-3,3.900,z-d/2+.3,min(13,w*.6),{hospital:'#b5402c',university:'#3c4f3f',market:'#d7a53a',hardware:'#3a3f44',police:'#2f435c'}[p.loot],p.loot==='market'?'#2b1d0e':'#f4ead3');
 const kinds={hospital:['locker','crate'],university:['shelf','locker'],market:['shelf','fridge'],hardware:['crate','shelf'],police:['locker','crate'],house:['fridge','crate','shelf']}[p.loot];
 const nr=max(1,Math.ceil(p.crates/4));let k=0;
 for(let r=0;r<nr;r++)for(let c=0;c<(big?4:3)&&k<p.crates;c++,k++){const cx=x-w/2+(c+.5)*w/(big?4:3)+(big?sr(-.6,.6):0),cz=z-d/2+1+(r?r*(d-4)/(nr-.4):0);crate(cx,cz,p.loot,kinds[k%kinds.length])}
 for(let i=0;i<w*d/14;i++)still.box(x+sr(-w/2+1,w/2-1),.06,z+sr(-d/2+1,d/2-1),sr(.2,.6),.12,sr(.2,.5),pick([wall,dark,0x8b8579]),sr(0,3));
 if(p.loot==='house'){still.box(x+2.5,.35,z+1,1.800,.5,2.6,0x6b4f3a);still.box(x+2.5,.65,z+1.2,1.700,.2,2.1,pick([0xb0503c,0x5f7f8c,0xc9a34c]));still.box(x+2.5,.72,z-.05,1.300,.2,.5,0xeee4cf);solid(x+2.5,z+1,1.8,2.6)}}
PLACES.forEach(building);
function car(x,z,ry,col,loot){const P=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z),b=(...a)=>still.box(...a.slice(0,7),0,0,0,P);
 b(0,.62,0,1.9,.6,4.2,col);b(0,1.15,-.2,1.7,.6,2.1,0x29363a);b(0,1.48,-.2,1.72,.1,2,col);b(0,.6,2.12,1.8,.2,.08,0x33302d);for(const s of[-1,1]){b(s*.65,.72,2.13,.4,.2,.08,0xf1e2b0);b(s*.7,.72,-2.13,.35,.18,.08,0xa03423);for(const q of[-1.3,1.35])b(s*.9,.36,q,.3,.72,.72,0x1f1d1c)}
 b(.5,.95,1.4,.6,.06,.9,0x8a4a2a);const h=abs(sin(ry))>.7;solid(x,z,h?4.2:2,h?2:4.2);if(loot)crate(x,z,'car','car')}
[[-6,-22,.1,0x9a4a34],[5,-30,1.500,0x5f7d84],[24,1,1.700,0xc8b073],[42,-3,1.400,0x7b8a5c],[-24,-2,1.600,0x4e6a86],[-44,2,1.300,0xd3cdbb],[4,24,.2,0x9a4a34],[-2,42,2.900,0xcaa23e],[34,20,.1,0xa8a295],[-34,14,.05,0x6e3f3a],[-14,34,1.600,0x5f7d84],[16,-34,1.500,0xd3cdbb],[-34,-20,3,0xcaa23e],[34,-44,0,0x4e6a86],[70,2,1.600,0x9a4a34]].forEach(a=>car(...a,true));
{ // greenery, lamps, skyline
 const free=(x,z,m)=>abs(x)>CAMP+3&&!(abs(x)<6&&z<52)&&abs(z)>5||abs(x)>CAMP+3&&abs(z)>5?!PLACES.some(p=>abs(x-p.x)<p.w/2+m&&abs(z-p.z)<p.d/2+m)&&abs(abs(x)-34)>4.5&&abs(abs(z)-34)>4.5&&hypot(x,z-63)>13:false;
 for(let i=0;i<150;i++){const x=sr(-77,77),z=sr(-77,77);if(!free(x,z,2.5))continue;const h=sr(1.6,2.8),g=pick([0x6f7a3e,0x8a7f3c,0x5f6e3a,0xa8763a]);still.box(x,h/2,z,.4,h,.4,0x5b4330);if(i%4){still.box(x,h+.6,z,2.200,1.4,2.200,g,sr(0,1));still.box(x+.4,h+1.6,z-.2,1.300,1,1.300,g,sr(0,1))}else{still.box(x+.4,h,z,1,.16,.16,0x5b4330,0,0,.6)}solid(x,z,.6,.6)}
 for(let i=0;i<500;i++){const x=sr(-78,78),z=sr(-78,78);if(!free(x,z,.5))continue;const g=pick([0x9a9150,0x7f8446,0xb09a56]);still.box(x,.18,z,.12,.36,.12,g);still.box(x+.2,.13,z+.1,.12,.26,.12,g)}
 for(const[x,z]of[[-5,-24],[5,-42],[25,5],[45,5],[-25,5],[-45,5],[5,30],[-38,-30],[38,-30],[38,30],[-38,30]]){still.box(x,2.200,z,.18,4.4,.18,0x494a45,0,0,sr(-.08,.08));still.box(x,4.400,z,.3,.14,1.2,0x494a45);solid(x,z,.4,.4)}
 for(let i=0;i<70;i++){const a=i/70*6.283,q=sr(88,125),h=sr(8,34);still.box(cos(a)*q,h/2,sin(a)*q,sr(7,14),h,sr(7,14),pick([0x8d7d70,0x7b7570,0x9b8570]),sr(0,.3))}
 for(let i=0;i<34;i++){const a=i/34*6.283;still.box(cos(a)*12,.3,63+sin(a)*12,sr(1,2.200),sr(.5,1.4),sr(1,2),pick([0x5c5753,0x6b6146,0x4e4538]),sr(0,3),sr(-.3,.3))}
}
{ // the Pocket: camp furniture
 const b=(...a)=>still.box(...a);
 for(let i=0;i<8;i++){const a=i*.785;b(cos(a)*1.1,.15,sin(a)*1.1,.5,.3,.5,0x7d766b,a)}b(0,.2,0,1.3,.22,.25,0x4b3524,.5);b(0,.3,0,1.3,.22,.25,0x5b4330,-.7);
 for(const[x,z,r]of[[-3,1.5,1.2],[3,1.500,-1.2]])b(x,.3,z,.6,.5,2.400,0x6b4f35,r*.35);
 b(0,.45,-5,3,.9,1.500,0x5f7247);b(0,.95,-5,3.100,.14,1.6,0x46563a);b(0,.6,-4.22,.5,.4,.08,0xf4ead3);solid(0,-5,3,1.5); // stash
 for(const x of[-10.2,-5.8]){b(x,1.300,-10.8,.16,2.6,.16,0x5b4330);b(x,1,-7.2,.16,2,.16,0x5b4330)}b(-8,2.450,-9.9,5,.12,2.200,0xdcd8ca,0,.2);
 b(-8,.5,-10,3.600,1,1.1,0xb9b4a5);b(-8,1.040,-10,3.800,.1,1.2,0x7e8a88);for(let i=0;i<5;i++)b(-9.4+i*.6,1.300,-10,.18,.45,.18,[0x56dcc6,0xe07a5f,0xf4ead3,0x56dcc6,0xe0b14a][i]);b(-6.7,1.350,-10,.5,.6,.4,0x33363a);solid(-8,-10,3.8,1.2);
 b(8,.5,-10,3.600,.9,1.2,0x7a5a35);b(8,1,-10,3.800,.14,1.3,0x9a7448);b(7,1.200,-10,.6,.3,.5,0xb5402c);b(8.6,1.150,-9.9,1,.12,.2,0xa9b0ad,.5);b(9.2,1.300,-10.3,.3,.5,.3,0x4f8f8b);solid(8,-10,3.8,1.3);for(let i=0;i<9;i++)b(11+sr(-.9,.9),.2+i*.1,-9.500+sr(-1,1),sr(.4,1),.25,sr(.4,1),pick([0xa9b0ad,0x8a4a2a,0x6f7672]),sr(0,3),sr(-.4,.4));
 for(let r=0;r<3;r++){b(8.500,.12,9+r*1.300,5,.24,.8,0x59412b);for(let i=0;i<8;i++){b(6.4+i*.6,.42,9+r*1.300,.26,.4,.26,[0x6f9a3e,0x86ab48,0x5f8a3a][r]);if(i%3===r)b(6.4+i*.6,.55,9+r*1.300+.12,.16,.16,.16,0xd9402a)}}
 for(let i=0;i<3;i++){const x=-11+i*2.500;b(x,.3,11,1.200,.4,2.400,0x6b4f35);b(x,.55,11.2,1.100,.18,2,[0xb0503c,0x5f7f8c,0xc9a34c][i]);b(x,.6,10.050,.9,.18,.4,0xeee4cf);solid(x,11,1.2,2.4)}
 sign('THE POCKET',0,3.900,-14.100,7,'#b5402c');for(const x of[-3.200,3.200])b(x,1.900,-14.3,.25,4,.25,0x5b4330);
}
still.done();still.m.receiveShadow=true;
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
function bump(o,r){for(const s of solids)if(o.x>s.x0-r&&o.x<s.x1+r&&o.z>s.z0-r&&o.z<s.z1+r)eject(o,r,s);o.x=clamp(o.x,-HALF,HALF);o.z=clamp(o.z,-HALF,HALF)}

/* ---------- effects ---------- */
function burst(x,y,z,n,cols,v=4,s=.16){for(let i=0;i<n&&parts.length<350;i++){const a=rnd(0,6.3);parts.push({x,y,z,vx:cos(a)*rnd(.3,1)*v,vy:rnd(1,1.4)*v*.8,vz:sin(a)*rnd(.3,1)*v,s:s*rnd(.6,1.4),c:pick(cols),l:rnd(.5,1.1)})}}
const lab=[];for(let i=0;i<26;i++){const e=document.createElement('div');e.className='fl';e.hidden=true;$('labels').append(e);lab.push(e)}
function say(x,z,txt,col='#f4ead3',y=2.2){if(floats.length>16)floats.shift();floats.push({x,y,z,txt,col,l:1.3})}
let toastT=0;function toast(a,b='',t=3.2){const e=$('toast');e.children[0].textContent=a;e.children[1].textContent=b;e.style.opacity=1;toastT=t}
const GOO=[0x5d7a35,0x425a2a,0x7a9a3a,0x3a2a2a];

/* ---------- combat ---------- */
function mkZ(t,x,z,horde){const d=ZT[t],h=d.hp*(t==='boss'?1:1+.07*(S.day-1));const o={t,x,z,hp:h,max:h,s:d.s*rnd(.85,1.15),d:d.d,r:d.r,k:d.k*rnd(.95,1.05),yaw:rnd(0,6),horde,cd:0,ph:rnd(0,6),hurt:0,kx:0,kz:0,wx:x,wz:z,wt:0,spec:6,mv:0,look:ri(0,4)};Z.push(o);return o}
function zType(){const r=random();return S.day>=4&&r<.12?'brute':S.day>=2&&r<.12+min(.32,S.day*.06)?'runner':'walker'}
function hitZ(z,dmg,dx,dz,kb=5){if(z.hp<=0)return;z.hp-=dmg;z.hurt=.12;const k=kb/(z.k*z.k);z.kx+=dx*k;z.kz+=dz*k;z.awake=true;burst(z.x,1.200*z.k,z.z,4,GOO,3);
 if(z.hp<=0){S.kills++;burst(z.x,1*z.k,z.z,z.t==='boss'?60:12,GOO,z.t==='boss'?9:5,.22);
  if(z.t==='boss'){boss=null;drop(z.x,z.z,'core',1);toast('Patient Zero is down','Grab the sample and carry it home.');sfx.boom();shake=1}
  else{const r=random();if(S.stage===0&&r<.5)drop(z.x,z.z,'blood',z.t==='brute'?3:1);else if(r<.16)drop(z.x,z.z,'ammo',ri(3,6));else if(r<.22)drop(z.x,z.z,'scrap',1);else if(r<.245)drop(z.x,z.z,'meds',1)}}}
function drop(x,z,k,n){drops.push({x,z,k,n,l:k==='core'?1e9:k==='blood'?160:70,w:.35})}
const pow=s=>s.i===3?1.4:1;
function shoot(s,ang,dmg,range,kb=4){let best=null,bd=range;const dx=sin(ang),dz=cos(ang);for(const z of Z){const rx=z.x-s.x,rz=z.z-s.z,f=rx*dx+rz*dz;if(f<0||f>bd)continue;if(abs(rx*dz-rz*dx)<z.r+.25&&sees(s,z)){best=z;bd=f}}
 trac.push({x:s.x+dx*.8,z:s.z+dz*.8,a:ang,d:max(.5,bd-.8),l:.07});if(best)hitZ(best,dmg,dx,dz,kb)}
function nearZ(s,r,vis=true){let b=null,bd=r;for(const z of Z){const d=hypot(z.x-s.x,z.z-s.z)-z.r;if(d<bd&&(!vis||d<2||sees(s,z))){bd=d;b=z}}return b}
function attack(s){const w=GUN[weapon];if(s.cd>0)return;
 if(weapon!=='bat'){const need=weapon==='shotgun'?2:1;if(has(s,'ammo')<need){weapon='bat';toast('Out of ammo','Back to the bat. Refill at the stash.',1.8);sfx.bad();s.cd=.3;return}take(s,'ammo',need)}
 let ang=s.yaw;if(aim.on&&!aim.auto)ang=Math.atan2(aim.x-s.x,aim.z-s.z);
 const t=nearZ(s,weapon==='bat'?3.2:w.r);if(t){const a=Math.atan2(t.x-s.x,t.z-s.z);if(!aim.on||aim.auto||abs(Math.atan2(sin(a-ang),cos(a-ang)))<.3||weapon==='bat')ang=a}
 s.yaw=ang;s.cd=w.t;s.swing=1;
 if(weapon==='bat'){sfx.swing();let n=0;const d=w.d*pow(s)*(S.up.nails?1.7:1);for(const z of Z.slice()){const dx=z.x-s.x,dz=z.z-s.z,l=hypot(dx,dz);if(l>w.r+z.r)continue;const a=Math.atan2(dx,dz)-ang;if(abs(Math.atan2(sin(a),cos(a)))<1.15){hitZ(z,d,dx/l,dz/l,8);n++}}if(n){sfx.thud();shake=max(shake,.18)}}
 else{for(let i=0;i<(w.p||1);i++)shoot(s,ang+(w.p?rnd(-.24,.24):rnd(-.02,.02)),w.d*pow(s),w.r,w.p?6:4);w.p?sfx.boom():sfx.shot();flash=.06;shake=max(shake,w.p?.35:.12);for(const z of Z)if(hypot(z.x-s.x,z.z-s.z)<17)z.awake=true}}
function hurtS(s,d){if(!ok(s))return;if(s.i===1)d*=.65;if(s.i!==S.me)d*=.6;s.hp-=d;s.hurt=.2;if(s.i===S.me){sfx.ouch();shake=max(shake,.35);$('hurt').style.opacity=.7}
 if(s.hp<=0){s.hp=0;s.down=40;s.rev=0;toast(CREW[s.i].name+' is down','Stand next to them to help. 40 seconds.');sfx.bad();if(s.i===S.me)swapAway()}}
function swapAway(){const o=me(),c=S.crew.filter(ok).sort((a,b)=>hypot(a.x-o.x,a.z-o.z)-hypot(b.x-o.x,b.z-o.z))[0];if(c)play(c.i);else finish(false)}
function play(i){const s=S.crew[i];if(!ok(s)||i===S.me)return;const o=me();if(ok(o)&&o.job==='follow')o.job=CREW[o.i].best;S.me=i;s.prog=0;flood(toMe,s.x,s.z);drawCrew()}
function heal(){const s=me();if(s.hp>=100||!has(s,'meds')){sfx.bad();say(s.x,s.z,s.hp>=100?'Not hurt':'No bandages');return}take(s,'meds',1);const h=s.i===2?100:50;s.hp=min(100,s.hp+h);say(s.x,s.z,'+'+h+' health','#56dcc6');sfx.get()}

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
 for(const s of S.crew){s.cd-=dt;s.swing=max(0,s.swing-dt*4);s.hurt-=dt;if(s.dead)continue;
  if(s.down){const h=S.crew.find(o=>ok(o)&&hypot(o.x-s.x,o.z-s.z)<2.1);if(h){s.rev+=dt;if(s.rev>3){s.down=0;s.hp=40;s.rev=0;say(s.x,s.z,CREW[s.i].name+' is back up','#56dcc6');sfx.stash()}}else{s.down-=dt;s.rev=max(0,s.rev-dt)}
   if(s.down<0){s.down=0;s.dead=true;for(const p of s.pocket)drop(s.x+rnd(-1,1),s.z+rnd(-1,1),p.k,p.n);s.pocket=[];toast('We lost '+CREW[s.i].name,S.crew.filter(o=>!o.dead).length+' left.');sfx.night()}continue}
  if(inCamp(s))s.hp=min(100,s.hp+dt*1.6);
  if(s.i===S.me)control(s,dt);else helper(s,dt)}
}
function control(s,dt){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.z;const l=hypot(x,z);if(l>1){x/=l;z/=l}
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
 for(const d of drops)if(d.w<=0&&hypot(d.x-s.x,d.z-s.z)<2){const left=put(s,d.k,d.n);if(left<d.n){say(d.x,d.z,`+${d.n-left} ${ITEM[d.k][0].toLowerCase()}`);sfx.get()}d.n=left;if(left){d.w=1.5;say(s.x,s.z,'Pocket full','#ff8a70')}}
}
function open(c,s){let[k,n]=S.loot[c.i];if(k==='notes'&&S.stage>1)k='scrap';if(k==='chems'&&S.stage>2)k='ammo',n=6;const left=put(s,k,n);if(left<n){say(c.x,c.z,`+${n-left} ${ITEM[k][0].toLowerCase()}`);sfx.get();burst(c.x,1,c.z,5,[ITEM[k][2],0xd8c9a0],2.5,.1)}
 if(left){S.loot[c.i]=[k,left];s.prog=-1.2;say(s.x,s.z,'Pocket full. Head home.','#ff8a70');sfx.bad()}else S.loot[c.i]=0}
const keep=p=>p.k==='ammo'||p.k==='meds'&&!(S.stage===2&&!S.brewing); // the serum needs every bandage
function stash(s){let n=0;s.pocket=s.pocket.filter(p=>{if(keep(p))return true;S.stock[p.k]+=p.n;n+=p.n;return false});if(s.pocket.filter(p=>p.k==='meds').length>1||has(s,'meds')>2){const e=has(s,'meds')-2;take(s,'meds',e);S.stock.meds+=e}const e=has(s,'ammo')-24;if(e>0){take(s,'ammo',e);S.stock.ammo+=e}
 if(n&&s.i===S.me){say(0,-5,'Stashed '+n,'#56dcc6');sfx.stash()}autoBrew()}
function autoBrew(){if(S.brewing||S.won)return;const st=STAGE[S.stage];if(Object.entries(st.c).every(([k,n])=>S.stock[k]>=n)){for(const k in st.c)S.stock[k]-=st.c[k];S.brewing=true;S.work=0;if(S.stage===3){toast('Every zombie in town can smell it','Keep someone in the lab until the cure is done.',5);sfx.night()}else toast(st.n+': ready to work','Someone in the lab will finish this step.')}}
function stageDone(){S.brewing=false;S.work=0;S.stage++;sfx.dawn();if(S.stage>3){S.won=true;finish(true);return}toast('Cure step '+S.stage+' of 4 done','Next: '+STAGE[S.stage].n.toLowerCase()+'.');if(S.stage===3)wakeBoss();autoBrew()}
function wakeBoss(){boss=mkZ('boss',0,63);boss.wx=0;boss.wz=63}
function helper(s,dt){s.mv=0;const near=nearZ(s,s.job==='follow'?10:7,true),out=!inCamp(s);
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
function tickZ(dt){const m=me();floodT-=dt;if(floodT<0){floodT=.3;flood(toMe,m.x,m.z)}
 const F=ZT;for(const z of Z){z.cd-=dt;z.hurt-=dt;z.ph+=dt;z.mv=0;
  let tgt=null,td=z.awake?26:z.horde?9:z.t==='boss'?17:10;for(const s of S.crew)if(ok(s)){const d=hypot(s.x-z.x,s.z-z.z);if(d<td){td=d;tgt=s}}
  if(tgt&&!z.awake&&!z.horde&&!sees(z,tgt))tgt=null;if(tgt&&!z.awake){z.awake=true;if(random()<.3)sfx.groan()}if(!tgt&&z.awake&&!z.horde)z.awake=false,z.wx=z.x,z.wz=z.z;
  let sp=z.s,dx=0,dz=0;
  if(z.t==='boss'&&tgt){z.spec-=dt;if(z.spec<0){z.spec=6.5;z.chg=1.7;if(Z.length<45)for(let i=0;i<2;i++){const a=rnd(0,6);mkZ('runner',clamp(z.x+cos(a)*3,-77,77),clamp(z.z+sin(a)*3,-77,77)).awake=true}sfx.groan();sfx.night()}if(z.chg>0){z.chg-=dt;sp=z.chg>1?0:10.5}}
  if(tgt){if(td<3||!(tgt===m&&follow(toMe,z,v0))){dx=(tgt.x-z.x)/td;dz=(tgt.z-z.z)/td}else{dx=v0.x;dz=v0.z}}
  else if(z.horde){if(follow(toCamp,z,v0)){dx=v0.x;dz=v0.z}}
  else{z.wt-=dt;if(z.wt<0){z.wt=rnd(2,6);z.gx=z.wx+rnd(-5,5);z.gz=z.wz+rnd(-5,5)}const d=hypot(z.gx-z.x,z.gz-z.z);if(d>.6){dx=(z.gx-z.x)/d;dz=(z.gz-z.z)/d;sp*=.35}}
  const reach=z.r+.95;
  if(tgt&&td<reach&&!z.bite&&z.cd<=0){z.bite=.38}
  if(z.bite){z.bite-=dt;dx=dz=0;if(tgt)z.yaw=Math.atan2(tgt.x-z.x,tgt.z-z.z);if(z.bite<=0){z.bite=0;z.cd=.8;if(tgt&&td<reach+.35)hurtS(tgt,z.d)}}
  if(tgt&&td<reach*.8)dx=dz=0;
  if(dx||dz){z.x+=dx*sp*dt;z.z+=dz*sp*dt;z.mv=sp/2.500;if(!z.bite)z.yaw+=Math.atan2(sin(Math.atan2(dx,dz)-z.yaw),cos(Math.atan2(dx,dz)-z.yaw))*min(1,dt*9)}
  z.x+=z.kx*dt;z.z+=z.kz*dt;const fr=Math.exp(-9*dt);z.kx*=fr;z.kz*=fr;
  bump(z,min(.45,z.r));
  if(max(abs(z.x),abs(z.z))<16)for(const f of FENCE)if(S.fence[f.i]>0&&eject(z,z.r,f)&&z.cd<=0&&(tgt||z.horde)){z.cd=1.1;z.bite=0;f.shake=.25;S.fence[f.i]-=z.t==='brute'?14:z.t==='boss'?40:4;burst(f.h?z.x:f.x,1,f.h?f.z:z.z,3,[0x9a7448,0xa9b0ad],2.5,.12);if(S.fence[f.i]<=0){S.fence[f.i]=0;sfx.boom();burst(f.x,1,f.z,16,[0x9a7448,0x6f7672],5);toast('The fence is broken','Someone on repair can rebuild it.',2.4)}}}
 for(let i=0;i<Z.length;i++)for(let j=i+1;j<Z.length;j++){const a=Z[i],b=Z[j],dx=b.x-a.x,dz=b.z-a.z,r=(a.r+b.r)*.95;if(abs(dx)>r||abs(dz)>r)continue;const d=hypot(dx,dz)||.01;if(d<r){const p=(r-d)/2/d;a.x-=dx*p;a.z-=dz*p;b.x+=dx*p;b.z+=dz*p}}
 Z=Z.filter(z=>z.hp>0)}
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

/* ---------- drawing people ---------- */
const P=new THREE.Matrix4(),A=new THREE.Matrix4();
function limb(px,py,pz,rx,oy,oz,sx,sy,sz,hex){const c=cos(rx),s=sin(rx);A.set(sx,0,0,px, 0,c*sy,-s*sz,py+c*oy-s*oz, 0,s*sy,c*sz,pz+s*oy+c*oz, 0,0,0,1);A.premultiply(P);dyn.push(A,hex)}
function pose(x,y,z,yaw,k,lie){Q.setFromEuler(E.set(lie?-PI/2:0,yaw,0,'YXZ'));P.compose(V.set(x,y,z),Q,W.set(k,k,k))}
function person(s,c,held){const lie=s.down>0,w=s.mv?sin(T*11+s.i)*.75*s.mv:0,h=s.hurt>0?0xff8a70:0,bob=s.mv?abs(cos(T*11+s.i))*.07:sin(T*2+s.i)*.015;
 pose(s.x,lie?.3:0,s.z,s.yaw,1,lie);const t=h||c.top,sk=h||c.skin;
 for(const q of[-1,1]){limb(q*.16,.78,0,w*q,-.36,0,.25,.72,.28,h||c.leg);limb(q*.16,.78,0,w*q,-.7,.05,.27,.16,.38,0x2a2522)}
 limb(0,1.120+bob,0,0,0,0,.64,.74,.36,t);limb(0,.8+bob,0,0,0,0,.66,.1,.38,0x2f261f);
 const aL=lie?-.3:s.swing>0&&held!=='bat'?-1.35:-w*.8,aR=lie?.3:held==='bat'?(s.swing>0?-2.700+(1-s.swing)*2.300:-.7+w*.4):s.swing>0||held&&held!=='tool'?-1.45:w*.8;
 for(const[q,a]of[[-1,aL],[1,aR]]){limb(q*.42,1.420+bob,0,a,-.2,0,.2,.42,.24,t);limb(q*.42,1.420+bob,0,a,-.52,0,.18,.26,.2,sk)}
 if(!lie){if(held==='bat'){limb(.42,1.420+bob,0,aR,-.62,.45,.1,.1,1,0x9a7448);limb(.42,1.420+bob,0,aR,-.62,.95,.16,.16,.5,S.up.nails?0xa9b0ad:0xb98a56)}
  else if(held==='pistol')limb(.42,1.420+bob,0,aR,-.82,.06,.1,.36,.14,0x2b2d2e);else if(held==='shotgun'||held==='rifle'){limb(.42,1.420+bob,0,aR,-.9,.05,.11,.95,.12,0x2b2d2e);limb(.42,1.420+bob,0,aR,-.55,.03,.13,.35,.18,0x7a5a35)}else if(held==='tool')limb(.42,1.420+bob,0,aR,-.7,.15,.1,.1,.5,0xa9b0ad)}
 limb(0,1.140+bob,-.27,0,0,0,.48,.5,.2,0x5f6b46);limb(0,1.200+bob,-.38,0,0,0,.3,.22,.06,0x46503a);
 limb(0,1.740+bob,0,0,0,0,.46,.44,.44,sk);limb(0,1.960+bob,-.03,0,0,0,.52,.16,.52,c.hair);limb(0,1.780+bob,-.21,0,0,0,.52,.36,.12,c.hair);
 for(const q of[-1,1])limb(q*.11,1.750+bob,.225,0,0,0,.07,.1,.02,0x1b1613);
 if(s.i===0){limb(0,1.880+bob,0,0,0,0,.5,.07,.48,0xd9402a);limb(0,1.720+bob,-.32,0,0,0,.16,.4,.12,c.hair)}
 if(s.i===1){limb(0,2+bob,.05,0,0,0,.56,.16,.6,0xe8b23a);limb(0,1.600+bob,.2,0,0,0,.4,.16,.1,c.hair)}
 if(s.i===2){limb(0,1.560+bob,.02,0,0,0,.5,.1,.4,0x56dcc6);limb(.16,1.200+bob,.19,0,0,0,.14,.14,.02,0xd9402a)}
 if(s.i===3){limb(0,1.150+bob,.19,0,0,0,.44,.4,.06,0x3d4a2a)}
 if(s.i===4){for(const q of[-1,1])limb(q*.29,1.600+bob,-.05,0,0,0,.12,.4,.14,c.hair);limb(0,1.560+bob,.05,0,0,0,.42,.12,.4,0xe8b23a)}}
const RAG=[0x6b5a4a,0x4f5f66,0x7a4a42,0x5f6048,0x8a8070];
function zombie(z){const b=z.t==='boss',w=z.mv?sin(z.ph*(z.t==='runner'?13:7))*.6:0,h=z.hurt>0?0xffffff:0,sk=h||(b?0x8a5a6a:z.t==='runner'?0x9aa56a:z.t==='brute'?0x6b8060:0x86986a),rg=h||(b?0x3f2a34:RAG[z.look]),sw=sin(z.ph*2)*.06,bt=z.bite?-.5:0;
 pose(z.x,0,z.z,z.yaw+sw,z.k);const wd=z.t==='brute'||b?1.35:1;
 for(const q of[-1,1])limb(q*.17*wd,.78,0,w*q,-.38,0,.25*wd,.76,.27,h||(q>0?0x3e3c38:0x4a4238));
 limb(0,1.120,0,.16,0,0,.62*wd,.74,.36*wd,rg);limb(.12,.98,.17*wd,.16,0,0,.24,.3,.05,h||0x5a2a26);
 for(const q of[-1,1]){const a=-1.35+sw*3*q+bt+(z.chg>1?-1:0);limb(q*.42*wd,1.380,.06,a,-.2,0,.19*wd,.4,.22*wd,rg);limb(q*.42*wd,1.380,.06,a,-.55,0,.17*wd,.36,.18*wd,sk)}
 limb(0,1.680,.1,.12+sw*2,0,0,.46,.44,.44,sk);limb(-.08,1.900,.04,.12,0,0,.34,.08,.36,h||0x3a352c);limb(0,1.560,.33,.1,0,0,.26,.1,.03,0x2a1512);
 if(b)for(let i=0;i<5;i++)limb(-.36+i*.18,1.500+(i%2)*.15,-.25,-.6,.2,0,.12,.5,.12,0xff5436);
 E.set(0,0,0);for(const q of[-1,1]){A.makeScale(.09,.08,.03).setPosition(q*.11,1.730,.34);A.premultiply(P);glow.push(A,b?0xff5436:z.t==='runner'?0xffb13c:0xf3f0a0)}}
function draw(dt){dyn.n=glow.n=0;
 for(const s of S.crew){if(s.dead)continue;const st=!inCamp(s)||isNight();person(s,CREW[s.i],s.i===S.me&&mode!=='title'?weapon:s.job==='guard'||s.job==='follow'?'rifle':st&&s.swing>0?'pistol':mode==='title'?'':'tool')}
 const vx=me().x,vz=me().z;for(const z of Z)if(abs(z.x-vx)<40&&abs(z.z-vz)<40)zombie(z);
 for(const f of FENCE){const hp=S.fence[f.i],r=hp/fenceMax(),lv=S.up.fence||0,k=f.shake=max(0,f.shake-dt),j=k*sin(T*60)*.4;Q.setFromEuler(E.set(0,f.h?0:PI/2,0,'XYZ'));P.compose(V.set(f.x+j,0,f.z+j),Q,W.set(1,1,1));
  const wood=lv?0x8b9293:0x94714a,b2=(...a)=>dyn.box(...a.slice(0,7),0,0,a[7]||0,P);for(const q of[-2.700,2.700])b2(q,1.100,0,.24,2.200,.24,0x5b4330);
  if(hp<=0){for(let i=0;i<4;i++)b2(-1.8+i*1.2,.1,.3*(i%2),1.100,.12,.3,wood,.1);continue}
  if(f.gate){const open=S.crew.some(s=>!s.dead&&hypot(s.x-f.x,s.z-f.z)<3.4)&&!Z.some(z=>hypot(z.x-f.x,z.z-f.z)<4),y=open?-1.500:0;for(let i=0;i<4;i++)b2(-2.05+i*1.37,1+y,0,1.300,1.7,.14,i%2?0xb5402c:0xe6dcc0);b2(0,1.5+y,.1,5.300,.16,.08,0x4a4238);continue}
  const n=6;for(let i=0;i<n;i++){const gone=i/n>r+.15;if(gone)continue;b2(-2.25+i*.9,.95+(i*7%3)*.12,0,.8,1.9,.14,i%3===1?(lv?0x737b7c:0xa9825a):wood,(1-r)*sin(i*9)*.16)}b2(0,1.300,.11,5.400,.16,.08,0x5b4330);b2(0,.6,.11,5.400,.16,.08,0x5b4330);if(lv>1)for(let i=0;i<9;i++)b2(-2.4+i*.6,2,0,.08,.5,.08,0xa9b0ad,.4*(i%2?1:-1))}
 for(let i=0;i<(S.up.turret||0);i++){const t=tur[i];dyn.box(t.x,.7,t.z,.5,1.4,.5,0x5a5f5c);pose(t.x,0,t.z,t.a,1);limb(0,1.600,0,0,0,0,.7,.5,.7,0xd09a3f);limb(0,1.600,0,0,0,.7,.16,.16,.9,0x2b2d2e)}
 for(let i=0;i<5;i++){const a=T*3+i*2,h=.5+.35*abs(sin(T*7+i*1.7));glow.box(cos(a)*.2,.35+h/2,sin(a)*.2,.36-i*.03,h*(1.3-i*.15),.36-i*.03,[0xff7a2c,0xffa53c,0xffd27a][i%3],a)}
 for(const c of boxes)if(S.loot[c.i]&&abs(c.x-vx)<34&&abs(c.z-vz)<30)glow.box(c.x,(c.kind==='crate'?1.700:c.kind==='car'?2.200:2.600)+sin(T*3+c.i)*.12,c.z,.26,.26,.26,0xfff0b8,T*2,.78,.6);
 for(const d of drops)dyn.box(d.x,.5+sin(T*4+d.x)*.12,d.z,d.k==='core'?.7:.4,d.k==='core'?.7:.4,d.k==='core'?.7:.4,ITEM[d.k][2],T*2),glow.box(d.x,.06,d.z,.55,.03,.55,ITEM[d.k][2],T);
 for(const p of parts)dyn.box(p.x,p.y,p.z,p.s,p.s,p.s,p.c,p.l*5,p.l*4);
 for(const t of trac)glow.box(t.x+sin(t.a)*t.d/2,1.350,t.z+cos(t.a)*t.d/2,.06,.06,t.d,0xffedb0,t.a);
 if(mode==='play'){const s=me();if(flash>0)glow.box(s.x+sin(s.yaw)*1.500,1.350,s.z+cos(s.yaw)*1.500,.45,.45,.45,0xffe08a,T*20,T*9);
  const g=goal()[1];if(g){const a=Math.atan2(g.x-s.x,g.z-s.z),d=hypot(g.x-s.x,g.z-s.z);if(d>4){for(let i=0;i<3;i++){const q=1.300+i*.32+sin(T*5)*.1,w=.55-i*.17;glow.box(s.x+sin(a)*q,.08,s.z+cos(a)*q,w,.04,.22,0xff5436,a)}}}
  if(s.prog>0){for(let i=0;i<10;i++)if(i/10<s.prog)glow.box(s.x-.68+i*.15,2.500,s.z,.12,.14,.05,0xfff0b8)}}
 for(const z of Z)if(z.hp<z.max&&z.t!=='boss'&&abs(z.x-vx)<24){glow.box(z.x-.45*(1-z.hp/z.max),2.250*z.k,z.z,.9*z.hp/z.max,.09,.05,0xff5436)}
 dyn.done();glow.done()}

/* ---------- light and camera ---------- */
const DAYL={fog:new THREE.Color(0xdcc3a0),sun:new THREE.Color(0xfff0d2),si:1.05,hi:.62},DUSK={fog:new THREE.Color(0xc9785a),sun:new THREE.Color(0xff9a5c),si:.95,hi:.5},NITE={fog:new THREE.Color(0x141b2c),sun:new THREE.Color(0x7f9ddb),si:.42,hi:.3};
const cp=new THREE.Vector3(0,3,12),ct=new THREE.Vector3();
function light(){let a=DAYL,b=DUSK,k=0;const t=mode==='title'?DAY-8:S.t;if(S.stage===3&&S.brewing){a=b=NITE}else if(t<8){a=NITE;b=DAYL;k=t/8}else if(t>DAY-22&&t<DAY-6)k=(t-DAY+22)/16;else if(t>=DAY-6){a=DUSK;b=NITE;k=min(1,(t-DAY+6)/12);if(mode==='title')k=0}
 scene.fog.color.copy(a.fog).lerp(b.fog,k);scene.background.copy(scene.fog.color);sun.color.copy(a.sun).lerp(b.sun,k);sun.intensity=lerp(a.si,b.si,k);hemi.intensity=lerp(a.hi,b.hi,k);const dark=clamp((.95-sun.intensity)/.5,0,1);
 fire.intensity=(.5+dark*1.7)*(1+.12*sin(T*13)+.08*sin(T*23));lamp.intensity=dark*1.1+(flash>0?1.5:0);const s=me();lamp.position.set(s.x,4.500,s.z+1);
 const o=mode==='title'?{x:0,z:0}:s;sun.target.position.set(o.x,0,o.z);sun.position.set(o.x-22,38,o.z+(mode==='title'?26:14))}
function camera(dt){const asp=innerWidth/innerHeight;cam.fov=asp<.8?50:40;cam.aspect=asp;
 if(mode==='title'){const a=sin(T*.15)*.18,q=asp<.8?15:10.5;cam.position.set(sin(a)*q,2.900,cos(a)*q+1);cam.lookAt(0,asp<.8?1.600:2,0);scene.fog.near=25;scene.fog.far=130}
 else{scene.fog.near=38;scene.fog.far=88;const s=me(),h=asp<.8?23:20,k=1-Math.exp(-7*dt);ct.x=lerp(ct.x,s.x,k);ct.z=lerp(ct.z,s.z,k);const q=calm?0:shake*.5;cam.position.set(ct.x+rnd(-q,q),h,ct.z+h*.72+rnd(-q,q));cam.lookAt(ct.x,.5,ct.z)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld()}

/* ---------- input ---------- */
const cv=$('c');
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&mode!=='play')return;if(e.code==='Escape'){if(mode==='panel')closePanel();else if(mode==='play')openPanel('crew');return}
 if(mode!=='play')return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;audio();
 if(e.code==='KeyQ')swapGun();if(e.code==='KeyH')heal();if(e.code==='KeyC'||e.code==='KeyB')openPanel(e.code==='KeyB'?'build':'crew');const n='12345'.indexOf(e.key);if(n>=0&&e.key)play(n)});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',letGo);
function letGo(){for(const k in keys)keys[k]=false;aim.down=hitDown=false;stick.on=false;stick.x=stick.z=0;$('stick').hidden=true}
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1),mp=new THREE.Vector3();
function point(e){ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);if(ray.ray.intersectPlane(plane,mp)){aim.x=mp.x;aim.z=mp.z}}
cv.addEventListener('pointerdown',e=>{if(mode!=='play')return;audio();if(e.pointerType==='mouse'){aim.on=true;aim.auto=false;aim.down=true;point(e);return}
 aim.auto=true;if(stick.on)return;stick.on=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;cv.setPointerCapture(e.pointerId);const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform=''});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(mode==='play'){aim.on=true;aim.auto=false;point(e)}return}if(!stick.on||e.pointerId!==stick.id)return;let x=(e.clientX-stick.ox)/48,z=(e.clientY-stick.oy)/48;const l=hypot(x,z);if(l>1){x/=l;z/=l}stick.x=x;stick.z=z;$('stick').firstElementChild.style.transform=`translate(${x*40}px,${z*40}px)`});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType==='mouse'){aim.down=false;hitDown=false}if(e.pointerId===stick.id){stick.on=false;stick.id=null;stick.x=stick.z=0;$('stick').hidden=true}if(e.pointerId===hitId){hitDown=false;hitId=null}});
let hitId=null;$('hit').addEventListener('pointerdown',e=>{audio();hitDown=true;hitId=e.pointerId;aim.auto=true});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const guns=()=>['bat',S.up.pistol&&'pistol',S.up.shotgun&&'shotgun'].filter(Boolean);
function swapGun(){const g=guns();weapon=g[(g.indexOf(weapon)+1)%g.length];me().swing=0;hud(true)}
const quick=(id,f)=>$(id).addEventListener('click',e=>{audio();f(e);if(mode==='play')e.currentTarget.blur()});
quick('swap',swapGun);quick('heal',heal);quick('campb',()=>openPanel('crew'));quick('cureb',()=>openPanel('cure'));quick('mute',()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on'});
$('crew').addEventListener('click',e=>{const b=e.target.closest('button');if(b){if(mode==='play'){const i=+b.dataset.i;if(ok(S.crew[i]))play(i);b.blur()}}});
$('pocket').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||mode!=='play')return;const s=me(),p=s.pocket[+b.dataset.i];b.blur();if(!p)return;if(p.k==='meds'){heal();return}s.pocket.splice(+b.dataset.i,1);drops.push({x:s.x,z:s.z,k:p.k,n:p.n,l:p.k==='core'?1e9:70,w:2.5});say(s.x,s.z,'Dropped '+ITEM[p.k][0].toLowerCase());hud(true)});

/* ---------- HUD ---------- */
const hex=h=>'#'+h.toString(16).padStart(6,'0');
const face=c=>`<span class="face"><i style="left:22%;top:26%;width:56%;height:50%;background:${hex(c.skin)}"></i><i style="left:17%;top:12%;width:66%;height:22%;background:${hex(c.hair)}"></i><i style="left:33%;top:46%;width:9%;height:12%;background:#1b1613"></i><i style="left:58%;top:46%;width:9%;height:12%;background:#1b1613"></i><i style="left:10%;top:76%;width:80%;height:24%;background:${hex(c.top)}"></i></span>`;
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
 set('swap',GUN[weapon].n+(weapon==='bat'?'':'<br>'+has(s,'ammo')));set('heal',icon('meds')+has(s,'meds'));$('swap').disabled=guns().length<2;
 set('campb',inCamp(s)&&BUILD.some(b=>!b.many&&can(b))?'Build ready':'Camp',v=>{$('campb').textContent=v;$('campb').classList.toggle('go',v!=='Camp')});
 $('boss').hidden=!boss||hypot(boss.x-s.x,boss.z-s.z)>32;if(boss)$('boss').querySelector('i').style.width=boss.hp/boss.max*100+'%'}
const mg=$('map').getContext('2d');
function minimap(){const k=264/160,s=me(),p=(o,c,r)=>{mg.fillStyle=c;mg.beginPath();mg.arc((o.x+80)*k,(o.z+80)*k,r,0,7);mg.fill()};mg.globalAlpha=1;mg.drawImage(gtex,0,0,264,264);mg.fillStyle='#1a1f1855';mg.fillRect(0,0,264,264);mg.strokeStyle='#f4ead3';mg.lineWidth=4;mg.strokeRect(66*k,66*k,28*k,28*k);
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
const pack=()=>JSON.stringify({...S,weapon,drops:drops.filter(d=>d.k==='core').map(d=>({...d}))});
function save(k){if(!S.won)store.set(k,pack())}
function load(s){S=s;S.crew=S.crew.map(live);while(S.loot.length<boxes.length){const b=boxes[S.loot.length];S.loot.push(roll(b.loot))}
 if(!S.fence.length)S.fence=FENCE.map(()=>fenceMax());weapon=s.weapon||'bat';Z=[];drops=(s.drops||[]).map(d=>({...d,l:1e9}));parts=[];trac=[];floats=[];boss=null;wasNight=isNight();spawnLeft=0;spawnT=2;hordeN=6+S.day*5;if(wasNight)spawnLeft=hordeN>>1;for(const k in acc)acc[k]=0;flood(toMe,me().x,me().z);ambient(12+S.day*2);
 if(S.stage===3&&!S.brewing&&!S.stock.core&&!drops.length&&!S.crew.some(c=>has(c,'core')))wakeBoss()}
function begin(s){for(const id of['title','end','panel'])$(id).hidden=true;$('hud').hidden=false;load(s||fresh());mode='play';ct.set(me().x,0,me().z);audio();letGo();document.activeElement?.blur();if(!s){toast('Day 1','Find scrap before dark. Follow the red arrow.',4.5);store.del('dawn')}}
function fresh(){const s=newState();const n={};s.loot=boxes.map(b=>{const c=n[b.loot]=(n[b.loot]||0)+1;return b.loot==='car'?['scrap',2]:b.loot==='university'&&c<10?['notes',1]:b.loot==='hospital'&&c<7?['chems',2]:b.loot==='hospital'&&c<10?['meds',1]:roll(b.loot)});return s}
function finish(win){if(mode==='end')return;mode='end';letGo();const alive=S.crew.filter(s=>!s.dead&&(win||ok(s))).length,e=$('end');e.hidden=false;e.querySelector('h2').textContent=win?'You made the cure':'The Pocket has fallen';
 e.querySelector('p').textContent=win?`${alive} of 5 survivors made it to day ${S.day}, with ${S.kills} zombies beaten.`:`You held out to day ${S.day}, with ${S.kills} zombies beaten and the cure at ${curePct()}%.`;const d=store.get('dawn');$('again').hidden=win||!d;if(d)$('again').textContent='Retry from day '+d.day;$('fresh').className=win||!d?'go':'';if(win){store.del('now');store.del('dawn');sfx.dawn()}else store.del('now');$(win||!d?'fresh':'again').focus()}
$('new').onclick=()=>begin();$('fresh').onclick=()=>begin();$('again').onclick=()=>begin(store.get('dawn'));
$('cont').onclick=()=>begin(store.get('now')||store.get('dawn'));

/* ---------- loop ---------- */
function step(dt){tickClock(dt);tickCrew(dt);if(mode!=='play')return;tickZ(dt);if(mode!=='play')return;tickTurrets(dt);
 for(const d of drops){d.w-=dt;d.l-=dt}drops=drops.filter(d=>d.l>0&&d.n>0)}
function fx(dt){for(const p of parts){p.l-=dt;p.vy-=14*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.06){p.y=.06;p.vx*=.7;p.vz*=.7;p.vy=0}}parts=parts.filter(p=>p.l>0);for(const t of trac)t.l-=dt;trac=trac.filter(t=>t.l>0);for(const f of floats)f.l-=dt;floats=floats.filter(f=>f.l>0);
 shake=max(0,shake-dt*2.2);flash-=dt;toastT-=dt;if(toastT<0)$('toast').style.opacity=0;const h=$('hurt'),o=+h.style.opacity||0;if(o>0)h.style.opacity=max(0,o-dt*2)}
let last=0,hudT=0,sw=0,sh=0;
function frame(now){requestAnimationFrame(frame);const dt=min(.05,(now-last)/1000||0);last=now;if(sw!==innerWidth||sh!==innerHeight){sw=innerWidth;sh=innerHeight;R.setSize(sw,sh,false)}
 if(mode!=='panel')T+=dt;if(mode==='play')step(dt);if(mode!=='panel')fx(dt);
 camera(dt);light();draw(dt);R.render(scene,cam);
 if(mode!=='title'){labels();hudT-=dt;if(hudT<0){hudT=.1;hud();minimap()}}}
function boot(d){S=newState();S.crew=S.crew.map(live);S.fence=FENCE.map(()=>fenceMax());S.loot=boxes.map(()=>0);S.crew.forEach((s,i)=>{const a=-.25+PI+i*(PI+.5)/4;s.x=-cos(a-PI)*3.3;s.z=-sin(a-PI)*2.2-.2;s.yaw=Math.atan2(-s.x*.35,6)});
 $('cont').hidden=!(store.get('now')||store.get('dawn'));if(!$('cont').hidden){$('cont').className='go';$('new').className='';$('new').textContent='New game'}
 if(d&&d.save)try{begin(JSON.parse(d.save))}catch(e){}requestAnimationFrame(frame)}
document.fonts?.load('72px "Saira Stencil One"').then(()=>signs.forEach(f=>f())).catch(()=>{});
addEventListener('pagehide',()=>{if((mode==='play'||mode==='panel')&&!isNight())save('now')});
const hot=window.claude?.hot;hot?.snapshot?.(()=>mode==='play'||mode==='panel'?{save:pack()}:{});
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
if(location.hash==='#test')window.game={get S(){return S},get Z(){return Z},get mode(){return mode},get boss(){return boss},boxes,keys,goal,step,mkZ,has,begin,play,openPanel,follow,toCamp,flood,block,cell,N,stash,attack,stick,set weapon(v){weapon=v},PLACES,hud};
}
