/* Five left: people. Turns models/people.js into jointed bodies and poses them (walk, run, aim, swing, drive, shamble). Loaded before game.js. */
const RIG=(()=>{
const T3=THREE,{sin,cos,abs,min,max,sqrt,PI}=Math,V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),B=PEOPLE.bones,N=Object.fromEntries(B.map((b,i)=>[b,i]));
const b64=s=>{const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a.buffer};
const loader=new T3.TextureLoader(),kinds={};
function kind(name){if(kinds[name])return kinds[name];const w=PEOPLE.who[name],b=b64(w.d),n=w.v;let o=0;const g=new T3.BufferGeometry();
 const q=new Int16Array(b,o,n*3);o+=n*6;const uv=new Uint16Array(b,o,n*2);o+=n*4;const nr=new Int8Array(b,o,n*3);o+=n*3;const si=new Uint8Array(b,o,n*4);o+=n*4;const sw=new Uint8Array(b,o,n*4);o+=n*4;o=Math.ceil(o/4)*4;
 const p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/8000;
 g.setAttribute('position',new T3.BufferAttribute(p,3));g.setAttribute('uv',new T3.BufferAttribute(uv,2,true));g.setAttribute('normal',new T3.BufferAttribute(nr,3,true));g.setAttribute('skinIndex',new T3.BufferAttribute(si,4));g.setAttribute('skinWeight',new T3.BufferAttribute(sw,4,true));
 g.setIndex(new T3.BufferAttribute(n>65535?new Uint32Array(b,o,w.i):new Uint16Array(b,o,w.i),1));
 let map;const ready=new Promise(ok=>{map=loader.load('models/'+name+'.webp',ok,undefined,ok)});map.encoding=T3.sRGBEncoding;map.flipY=false;map.anisotropy=4;
 const h=w.h.map(a=>V(...a)),rest=k=>h[N[k]],dir=(a,b)=>rest(b).clone().sub(rest(a)),K={name,g,map,h,ready};
 for(const s of'LR'){K['u'+s]=dir('uarm'+s,'farm'+s);K['f'+s]=dir('farm'+s,'hand'+s);K['h'+s]=dir('hand'+s,'fing'+s);K['ul'+s]=K['u'+s].length();K['fl'+s]=K['f'+s].length();K['u'+s].normalize();K['f'+s].normalize();K['sh'+s]=dir('chest','uarm'+s)}
 return kinds[name]=K}
const ax=V(1,0,0),q1=new T3.Quaternion(),q2=new T3.Quaternion(),e=new T3.Euler(),a=V(),b=V(),c=V(),d=V(),m4=new T3.Matrix4();
class Human{
 constructor(name,scene,k=1){const K=this.K=kind(name),bones=this.b=B.map((n,i)=>{const o=new T3.Bone();o.name=n;return o});
  B.forEach((n,i)=>{const p=PEOPLE.parent[n];if(p){bones[N[p]].add(bones[i]);bones[i].position.copy(K.h[i]).sub(K.h[N[p]])}else bones[i].position.copy(K.h[i])});
  this.mat=new T3.MeshStandardMaterial({map:K.map,skinning:true,alphaTest:.5,side:T3.DoubleSide,roughness:.78,metalness:0,envMapIntensity:.55});
  const mesh=this.mesh=new T3.SkinnedMesh(K.g,this.mat);mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T3.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
  this.root=new T3.Group();this.root.add(mesh);this.root.scale.setScalar(k);this.k=k;this.held=null;this.hand=V();scene.add(this.root);this.hy=K.h[0].y;this.ph=Math.random()*6;this.blend=0}
 rot(n,x,y=0,z=0){this.b[N[n]].quaternion.setFromEuler(e.set(x,y,z,'YXZ'))}
 /* Put a hand at a point given from the shoulder's rest place in the chest's frame. The elbow drops toward "pole". */
 reach(s,x,y,z,px,py,pz,curl=.3){const K=this.K,u=K['ul'+s],f=K['fl'+s];a.set(x,y,z);let l=a.length();const L=min(l,(u+f)*.985);a.multiplyScalar(1/(l||1));
  const ca=min(1,max(-1,(u*u+L*L-f*f)/(2*u*L)));b.set(px,py,pz).addScaledVector(a,-b.dot(a)).normalize();
  c.copy(a).multiplyScalar(ca).addScaledVector(b,sqrt(1-ca*ca)); // upper arm
  d.copy(a).multiplyScalar(L).addScaledVector(c,-u).normalize(); // forearm
  this.aim(s,c,d,curl)}
 aim(s,up,fo,curl){const K=this.K;q1.setFromUnitVectors(K['u'+s],up);q2.setFromUnitVectors(K['f'+s],fo);this.b[N['uarm'+s]].quaternion.copy(q1);this.b[N['farm'+s]].quaternion.copy(q1.invert().multiply(q2));this.rot('fing'+s,-curl*.9,0,(s==='L'?-1:1)*curl)}
 hang(s,sw,el,out=.17){const i=s==='L'?1:-1;c.set(i*out,-cos(sw),-sin(sw)).normalize();d.set(i*out*.35,-cos(sw-el),-sin(sw-el)).normalize();this.aim(s,c,d,.35)}
 leg(s,th,kn,ft,sp=-.075){const i=s==='L'?1:-1;this.rot('thigh'+s,th,0,i*sp);this.rot('shin'+s,kn);this.rot('foot'+s,ft)}
 /* o: x,z,yaw, speed (metres a second), act, k (0..1 progress of the act), lie, limp, y */
 pose(o,dt){const s=o.speed||0,t=o.t,run=min(1,max(0,(s-2.6)/3.2)),go=min(1,s/1.6);this.blend+=(go-this.blend)*min(1,dt*10);const g=this.blend,z=o.act==='zombie';
  this.ph+=dt*(s/(this.k*(.78+run*.62)))*PI*(z?.95:1);const f=this.ph,S=sin(f),C=cos(f),A=(.42+run*.42)*g;
  this.root.position.set(o.x,o.y||0,o.z);this.root.rotation.set(0,o.yaw,0,'YXZ');
  if(o.lie){this.root.rotation.set(-PI/2,o.yaw,0,'YXZ');this.root.position.y=.14}
  const lp=z?o.limp:0,bend=z?.16:0;let hip=0;
  if(o.act==='drive'){this.leg('L',-1.35,1.05,.1,.12);this.leg('R',-1.35,1.0,.15,.12);this.rot('spine',-.12);this.rot('hips',0)}
  else if(o.lie){this.leg('L',-.12,.3,.5,.12);this.leg('R',.05,.12,.5,.16)}
  else{const k0=.06+run*.22*g,K1=(.75+run*.75)*g;
   this.leg('L',-A*S*(1-lp*.5)-run*.18*g-bend,k0+K1*max(0,C)*(1-lp*.6)+bend*1.6,.12*g*S-bend*.6);this.leg('R',A*S-run*.18*g-bend,k0+K1*max(0,-C)+bend*1.6,-.12*g*S-bend*.6);
   hip=-(1-cos(A*S))*.42-run*.05*g-bend*.07+abs(C)*.035*run*g;this.rot('hips',run*.1*g,S*.1*g,(z?.1*lp*S:.035*S)*g)}
  this.b[0].position.y=this.hy+hip;
  const br=sin(t*1.7+this.ph0())*.012;
  let lean=run*.13*g,tw=-S*.16*g,hx=0,hy=0;const act=o.act,k=o.k||0;
  if(z){lean=.3+(o.bite||0)*.35;tw+=sin(t*1.1+this.ph0())*.1;hx=-.1+sin(t*.9+this.ph0()*3)*.16;hy=sin(t*.7+this.ph0())*.3}
  if(act==='bat'&&k>0){const u=1-k;tw+=u<.25?-u*3.4:-.85+(u-.25)*2.7;lean+=.12}
  if(act==='tool'||act==='work')lean+=.32,hx=.3;
  if(act!=='drive'){this.rot('spine',lean*.55+br,tw*.4,z?lp*.12:0)}this.rot('chest',lean*.45+br,tw*.6);this.rot('neck',hx*.4-lean*.35,hy*.4);this.rot('head',hx*.6-lean*.45,hy*.6-tw*.5,z?.18*sin(t*.6+this.ph0()*2):0);
  this.rot('clavL',0);this.rot('clavR',0);
  if(o.lie){this.hang('L',0,.3,.7);this.hang('R',-.3,1,.5)}
  else if(z){const w=sin(t*1.9+this.ph0())*.05,bt=(o.bite||0)*.16,rr=o.fast?.12:0;this.reach('L',.02,-.05+w+rr,.4+bt,.6,-.7,-.2,.25);this.reach('R',-.05,-.2-w,.36+bt-w,-.6,-.7,-.2,.25)}
  else if(act==='pistol'){this.reach('R',.13,.02,.47,-.5,-1,0,.95);this.reach('L',-.17,-.01,.42,.5,-1,0,.95)}
  else if(act==='long'){this.rot('chest',lean*.45,tw*.2-.35);this.reach('R',.0,-.1,.27,-.8,-.6,-.2,.95);this.reach('L',-.12,-.07,.46,.4,-1,0,.8)}
  else if(act==='carry'){this.reach('R',.06,-.36,.2,-.7,-.4,-.5,.9);this.reach('L',-.1,-.24,.33,.6,-.8,0,.8)}
  else if(act==='bat'){if(k>0){const u=1-k,p=u<.25?u/.25:1,h=u<.25?0:min(1,(u-.25)/.4),an=-1.5+h*2.9;this.reach('R',.14+sin(an)*.4,.12*p*(1-h)-.1*h,.12+cos(an)*.36,-.5,-1,-.3,1);this.reach('L',-.24+sin(an)*.36,.05*(1-h)-.12*h,.16+cos(an)*.32,.5,-1,-.3,1)}else{this.hang('L',A*S*1.0,.35+run*1.1*g);this.reach('R',-.03,-.3+abs(C)*.02,.2-A*S*.12,-.7,-.5,-.6,1)}}
  else if(act==='tool'){const w=sin(k*PI*2)*.12;this.reach('R',.03,-.2+w,.36,-.7,-.6,-.2,1);this.reach('L',-.05,-.32,.32,.7,-.6,-.2,.7)}
  else if(act==='drive'){this.reach('L',-.02,-.18,.36,.6,-1,0,.9);this.reach('R',.02,-.18,.36,-.6,-1,0,.9)}
  else{this.hang('L',A*S*1.05,.28+run*1.15*g+br*2);this.hang('R',-A*S*1.05,.28+run*1.15*g+br*2)}
  this.root.updateMatrixWorld(true);
  if(this.held){m4.copy(this.root.matrixWorld).invert().multiply(this.b[N.handR].matrixWorld);this.hand.setFromMatrixPosition(m4);const h=this.held;h.position.copy(this.hand);h.position.z+=.03;
   if(act==='bat'){if(k>0){const u=1-k,j=u<.25?0:min(1,(u-.25)/.4),an=-1.9+j*3.5;h.rotation.set(-.55*(1-j),an,0,'YXZ')}else h.rotation.set(-.95,-.25,0,'YXZ')}
   else if(act==='carry')h.rotation.set(.45,.75,0,'YXZ');else if(act==='tool')h.rotation.set(-.9+sin(k*PI*2)*.5,0,0,'YXZ');else if(o.lie)h.visible=false;else h.rotation.set(act==='pistol'||act==='long'?0:1.2,0,0,'YXZ')}}
 ph0(){return this.seed??(this.seed=Math.random()*9)}
 hold(mesh){if(this.held===mesh)return;if(this.held)this.root.remove(this.held);this.held=mesh;if(mesh)this.root.add(mesh)}
 drop(){this.root.parent&&this.root.parent.remove(this.root);this.mat.dispose();this.mesh.skeleton.dispose()}
}
return{Human,kinds}})();
