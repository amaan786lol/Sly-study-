// Turns the timeline (shots + words + loudness) into frames. window.renderFrame(n) -> jpeg data URL
import * as T from 'three';
import {pose,logo} from './chars.js';
import {getSet,INDOOR,crowd,stand,table,truck,tower,shredder,holdable,card,burst,makeChar,B,label,plane,fit} from './world.js';
const q=new URLSearchParams(location.search),W=+q.get('w')||1280,H=+q.get('h')||720;
const TL=await(await fetch(q.get('tl'))).json(),FPS=TL.fps;await document.fonts.load('900 40px Inter');
// cheap 4-tap soft shadows (software GL: the stock filters cost more than the rest of the frame)
{const k='shadowmap_pars_fragment',c=T.ShaderChunk[k],one='shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );';if(!c.includes(one))console.error('shadow patch missed');
T.ShaderChunk[k]=c.replace(one,'vec2 sp=vec2(1.1)/shadowMapSize;shadow=.25*(texture2DCompare(shadowMap,shadowCoord.xy+sp*vec2(-.5,-1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+sp*vec2(1.,-.5),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+sp*vec2(.5,1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+sp*vec2(-1.,.5),shadowCoord.z));')}
const R=new T.WebGLRenderer({antialias:q.get('aa')!='0',preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.BasicShadowMap;
if(q.get('sh')=='0')R.shadowMap.enabled=false;
const vg=document.createElement('canvas');vg.width=W;vg.height=H;{const g=vg.getContext('2d'),v=g.createRadialGradient(W/2,H/2,H*.6,W/2,H/2,H*1.08);v.addColorStop(0,'rgba(20,8,0,0)');v.addColorStop(1,'rgba(20,8,0,.24)');g.fillStyle=v;g.fillRect(0,0,W,H)}
const out=document.createElement('canvas');out.width=W;out.height=H;const G=out.getContext('2d');document.body.append(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,W/H,.5,200);
const hemi=new T.HemisphereLight('#ffffff','#e8c9a8',2.1),sun=new T.DirectionalLight('#fff3dc',2.3);sun.position.set(-9,17,14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-12,near:1,far:60});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=2;scene.add(hemi,sun,sun.target);
const sky=(a,b)=>{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,a);l.addColorStop(1,b);g.fillStyle=l;g.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const SKY={day:sky('#6fc4f0','#dff4fb'),night:sky('#131a45','#3c4a8f'),rain:sky('#7f8fa3','#b9c4cf')};
const chars={};const getC=id=>chars[id]||=makeChar(id);

// ---- resolve directives ("-" keeps the previous scene, overriding the listed actors) ----
const CARDS=new Set(['card','map','title','split','compare','photo','end','end2','chapter','partend','others','others1','others2','others3']);
const isCu=id=>/^c\d|^k$/.test(id);const pa=s=>{const[id,em='happy',act='idle']=s.split(':');return{id,em,act}};let last=null;
for(const s of TL.shots){let[a,c='mid',p='']=s.dir.split('|').map(x=>x.trim());const toks=a.split(/\s+/),set=toks[0];s.cam=c.split(' ')[0];s.focus=c.split(' ')[1];
  const pr={};const m=p.match(/^(\w+)=(.*;.*|.*\s.*)$/s);if(CARDS.has(set)&&p){const i=p.indexOf('=');i<0?pr.kind=p:(pr.kind=p.slice(0,i),pr.arg=p.slice(i+1))}else for(const t of p.split(/\s+/).filter(Boolean)){const[k,v]=t.split('=');pr[k]=v??1}
  if(set=='-'){s.set=last.set;s.props=last.props;const add=toks.slice(1).map(pa);s.actors=last.actors.map(x=>add.find(y=>y.id==x.id)||x);for(const y of add)if(!s.actors.find(x=>x.id==y.id))s.actors=[...s.actors.slice(0,1),y];s.tag=0}
  else{s.set=set;s.actors=toks.slice(1).map(pa);s.props=pr;s.tag=pr.tag}
  if(s.set=='gold'&&s.actors.length==1)s.actors=s.actors.map(a=>a.act=='sit'?{...a,act:'write'}:a);if(!CARDS.has(s.set))last=s}

// ---- build one shot ----
const holds={};let cur=null,extra=new T.Group();scene.add(extra);
function dispose(g){g.traverse(o=>{if(o.userData.keep)return})}
function layout(s){const A=s.actors,front=A.filter(a=>!(s.props.stand&&isCu(a.id))),n=front.length;const gap=s.props.stand?3.1:n>4?3.2:3.9;const P={};
  front.forEach((a,i)=>{const x=(i-(n-1)/2)*gap;P[a.id]=[x,0,s.props.truck&&!s.props.stand?3.4:0,n>1?-x*.055*(n==2?2.6:1):0]});
  A.filter(a=>!front.includes(a)).forEach((a,i)=>P[a.id]=[6.3+i*2.9,0,2.2,-.95]);
  if(s.set=='orchard2')A.forEach((a,i)=>{P[a.id]=[i?5:-5,0,0,i?-.5:2.6]});
  if(s.props.stand&&s.props.truck)A.forEach(a=>{if(a.id=='o')P.o=[6.5,0,1.2,-.4];else P[a.id]=[-3+3.5*A.indexOf(a),0,3.4,.4]});
  if(s.set=='bedroom')A.forEach((a,i)=>P[a.id][2]=1);
  if(s.set=='gold'||s.set=='hq')for(const a of A)P[a.id][2]=.2;
  if(s.set=='kitchen')A.forEach(a=>P[a.id][2]=.6);
  if(s.set=='gold2'||s.set=='lobby')A.forEach(a=>P[a.id][2]=1);
  if(s.props.table)A.forEach((a,i)=>P[a.id][2]=a.act.startsWith('sit')?.3:1);
  if(s.set=='warehouse'&&s.actors.some(a=>a.act.startsWith('sneak')))A.forEach(a=>P[a.id][2]=3);
  if(s.props.stand||s.props.counter||s.set=='kitchen')A.forEach(a=>{if(!isCu(a.id)&&(getC(a.id).scale<.8||a.id=='l'||a.id=='k'))P[a.id][1]=a.id=='l'||a.id=='k'?1.3:1.15});return P}
function build(s){for(const o of[...scene.children])if(o!==hemi&&o!==sun&&o!==sun.target&&o!==extra)scene.remove(o);extra.clear();
  const pr=s.props,isCard=CARDS.has(s.set);s.tick=[];let mode=pr.night?'night':pr.rain?'rain':'day';scene.background=SKY[mode];
  hemi.intensity=mode=='night'?1.15:mode=='rain'?1.7:2.1;hemi.color.set(mode=='night'?'#8fa0ff':'#ffffff');sun.intensity=mode=='night'?1.25:mode=='rain'?.7:2.3;sun.color.set(mode=='night'?'#ffd9a0':'#fff3dc');
  const act=(id,em,ac,x,z=0,ry=0,sc=1,y=0)=>{const C=getC(id);C.root.position.set(x,y,z);C.root.rotation.y=ry;C.root.scale.setScalar(C.scale*sc);C.root.visible=true;scene.add(C.root);return{C,em,act:ac,id}};s.cast=[];
  if(isCard){const col={sign:['#7fd0c2','#a5e2d6'],sign2:['#ff9d5a','#ffb67e'],sign3:['#ffd86b','#ffe596'],sign4:['#6a3da8','#7c4fbb'],oldsign:['#6b5236','#7a6042'],names:['#6b5236','#7a6042'],letter:['#6a3da8','#7c4fbb'],news:['#6a3da8','#7c4fbb'],score:['#5cb85a','#74c972'],screen:['#2a6f77','#35818a'],cup:['#ffb04a','#ffc87c'],photo:['#6b5236','#7a6042']}[pr.kind]||['#ffd86b','#ffe596'];
    if(s.set=='photo'){pr.kind='photo';col.splice(0,2,'#6b5236','#7a6042')}if(s.set=='map')pr.arg=String(pr.map||pr.arg||3),pr.kind='map';
    if(['title','split','end'].includes(s.set)){const L=burst('#2fa89a','#54c2b4'),Rr=burst('#ff8a3a','#ffa766');if(s.set=='split'){L.material=burst('#5a2f9c','#7446b8').material}
      if(s.set=='end'){L.material=burst('#b4883e','#c89a4e').material;Rr.material=burst('#4b2478','#5f3490').material}
      const cl=(m,sx)=>{m.geometry=new T.PlaneGeometry(30,60);m.geometry.translate(sx*15,0,0);const u=m.geometry.attributes.uv;for(let i=0;i<4;i++)u.setX(i,(sx<0?0:.5)+u.getX(i)*.5);extra.add(m)};cl(L,-1);cl(Rr,1);
      const y=-3.4;if(s.set=='title')s.cast=[act('m','smug','cross',-6.1,0,.3,1,y),pr.arg?act('g','smug','cross',6.1,0,-.3,.88,y):act('o','smug','hips',6.1,0,-.3,1.3,y)];if(s.set=='split')s.cast=[act('b','smug','hips',-3.6,0,.15,1,y),act('m','smug','hips',3.6,0,-.15,1,y)];if(s.set=='end')s.cast=[act('w','flat','idle',-6.1,0,.3,.95,y),act('g','smug','cross',6.1,0,-.3,.88,y)]}
    else if(s.set.startsWith('others')){const bk=new T.Mesh(new T.PlaneGeometry(60,40),new T.MeshBasicMaterial({color:'#120a22'}));bk.position.z=-8;extra.add(bk);const k=s.set.slice(6),off=[[99,99,99],[2.3,3.4,99],[-1,-1,2.9],[-1,-1,99]][+k||0];hemi.intensity=1.5;sun.intensity=1.5;
      [['a1','flat','#e58a86'],['a2','smug','#9a86c9'],['a3','flat','#8f7d66']].forEach(([id,em,c],i)=>{const x=(i-1)*5.7,fr=new T.Mesh(new T.PlaneGeometry(5.5,7),new T.MeshBasicMaterial({color:'#ffd34d'})),sc=new T.Mesh(new T.PlaneGeometry(5.2,6.7),new T.MeshBasicMaterial({color:c}));fr.position.set(x,.5,-1.6);sc.position.set(x,.5,-1.5);extra.add(fr,sc);
        const A=act(id,em,'idle',x,0,-x*.03,.86,-3.55);s.cast.push(A);const m=new T.Mesh(new T.PlaneGeometry(9,2.7),new T.MeshBasicMaterial({color:'#120a22'}));m.position.set(x,-3.65,1.6);extra.add(m);s.tick.push(t=>{const on=t<off[i];A.C.root.visible=on;sc.material.color.set(on?c:'#0a0614')})})}
    else if(s.set=='compare'){const b=burst('#ffd86b','#ffe596');extra.add(b);s.cast=[act('l','happy','wave',-3.7,0,.1,.95,-2.7),act('k','happy','hips',3.7,0,-.1,.95,-2.7)];const a=plane(4.6,1,label('LARRY',4.6,1,'#143f45','#ffd84d'),-3.7,3.35,1),c=plane(4.6,1,label('LEMON LARRY',4.6,1,'#4b2382','#ffd34d'),3.7,3.35,1);extra.add(a,c)}
    else if(['chapter','end2','partend'].includes(s.set)){const b=burst(s.set=='chapter'?'#1f6f6b':'#1b1430',s.set=='chapter'?'#26807b':'#241b40');extra.add(b);s.tick.push(t=>b.rotation.z=t*.05)}
    else{const b=burst(...col);extra.add(b);const k=card(pr.kind,pr.arg);extra.add(k);const j=TL.shots.indexOf(s),tl=(j%2?1:-1);s.tick.push(t=>{b.rotation.z=t*.06;const e=Math.min(1,t*4.5),o=1+2.2*Math.pow(e-1,3)+1.2*Math.pow(e-1,2);k.position.y=.5;k.scale.setScalar(Math.max(.01,o)*(.9+t*.01));k.rotation.z=tl*(.02+.25*(1-e));k.rotation.y=.07*Math.sin(t*1.3);if(k.userData.spin)k.userData.spin.rotation.y=pr.kind=='controller'?.5*Math.sin(t*1.6):t*.9})}
    return}
  const set=getSet(s.set);scene.add(set);const P=layout(s);s.P=P;
  if(s.set=='road'){const run=s.actors.some(a=>a.act.startsWith('run'));s.tick.push(t=>set.position.x=-t*(run||pr.truck?11:4)%24)}
  for(const a of s.actors){const[x,y,z,ry]=P[a.id];const C=act(a.id,a.em,a.act,x,z,ry,1,y);if(s.cam=='cu'&&s.focus&&s.focus!=a.id&&s.focus!='l')C.C.root.visible=false;s.cast.push(C);if(a.act.startsWith('walk')||a.act.startsWith('run')){C.C.root.rotation.y=s.set=='road'?1.2:ry+.5;if(s.set!='road')s.tick.push(t=>C.C.root.position.x=x-1.2+Math.min(t,4)*(a.act.startsWith('run')?1.6:.7))}
    const it=a.act.split('=')[1];if(it){const h=holdable(it),y=C.C.scale;const pt=new T.Group();pt.add(h);a.id=='k'||a.id=='l'?h.position.set(0,-.5,2.5):h.position.set(0,1.05,1.72);h.rotation.x=.12;C.C.up.add(pt);s.held=(s.held||[]);s.held.push([C.C.up,pt])}
    else if(a.act=='sip'){const h=holdable('cup');h.scale.setScalar(.85);h.position.set(.55,1.75,1.15);C.C.up.add(h);(s.held||=[]).push([C.C.up,h])}}
  if(s.set=='gold')for(const c of s.cast)if(c.id=='k')c.C.root.position.y=1.3;
  if(s.set=='gold'&&s.cast.length==1)s.cast[0].act=='sit'&&(s.cast[0].act='write');
  if(pr.stand&&s.cam!='cu')extra.add(stand(pr.stand,pr.truck?6.5:0));if(pr.table)extra.add(table());
  if(pr.stands3)for(const x of[-10.5,0,10.5]){const st=stand('orange',x,s.actors.length?-2.6:1.9);extra.add(st);const b=plane(7,1.5,label('ORANGE EMPIRE',7,1.5,'#c23b22','#fff3df','orange'),x,4.9,s.actors.length?-3.2:1.2);extra.add(b);const p=new B();for(const k of[-3.2,3.2])p.cyl(.08,.08,5,'#fff',x+k,2.5,s.actors.length?-3.3:1.1);extra.add(p.mesh())}
  if(pr.truck){const k=truck(pr.truck);k.position.set(pr.stand?-5:0,0,s.set=='road'?-1:-3.4);if(s.set=='road')s.tick.push(t=>k.position.y=.08*Math.sin(t*17));extra.add(k)}
  if(s.set=='road'&&pr.truck)for(const c of s.cast){c.C.root.position.z=1.4;c.act='idle';c.C.root.position.y=0;c.C.root.visible=true}
  if(pr.shredder&&s.cam!='cu')extra.add(shredder());
  if(pr.tower){const w=tower();extra.add(w);s.tick.push(w.userData.tick)}
  if(pr.crowd){const n=+pr.crowd;let f=i=>{const sd=i%2?1:-1;return[sd*(5.5+(i*1.9)%13)+(i%3),-5.5-(i*2.7)%7,0,.85]};if(s.set=='street2')f=i=>[((i*2.63)%7)-3.5,7-i*1.15,0,.85];else if(s.set=='house')f=i=>{const sd=i%2?1:-1;return[sd*(7.6+(i>>1)*1.55),-1.4+(i*1.7)%5,-sd*.4,.8]};else if(s.cam=='crane')f=i=>[((i*4.7)%30)-15,-9+(i*2.3)%15,Math.PI,.85];const c=crowd(n,f);extra.add(c);s.tick.push(c.userData.tick)}
  if(pr.counter){const b=new B();b.box(4+s.actors.length*3.6,.3,1.8,'#fff',0,2.35,2.4,{r:.1}).box(3.6+s.actors.length*3.6,2.2,1.4,'#17605c',0,1.1,2.4);extra.add(b.mesh())}
  if(pr.closed){const c=plane(6,2.1,label('CLOSED',6,2.1,'#e2432d','#fff'),0,8,-5.8);c.rotation.z=.08;extra.add(c);hemi.intensity=1.25;sun.intensity=1.1}
  if(pr.conveyor){const b=new B();b.box(18,.4,2,'#33404f',0,1.9,3.4).box(18,1.7,1.6,'#5b6270',0,.85,3.4);extra.add(b.mesh());const o=new B();for(let i=0;i<14;i++)o.sph(.42,'#ff8420',(i-7)*1.6,2.5,3.4);const m=o.mesh();extra.add(m);s.tick.push(t=>m.position.x=(t*1.5)%1.6)}
  if(pr.confetti||pr.rain){const N=pr.rain?260:160,m=new T.InstancedMesh(pr.rain?new T.BoxGeometry(.035,.9,.035):new T.PlaneGeometry(.26,.16),new T.MeshBasicMaterial({color:'#fff',side:2,transparent:true,opacity:pr.rain?.5:1}),N);m.frustumCulled=false;const cs=['#ff6f7d','#ffd34d','#2fb9a3','#ff8420','#6a8dff'],c=new T.Color(),d=new T.Object3D();for(let i=0;i<N;i++)m.setColorAt(i,c.set(pr.rain?'#dbe9f7':cs[i%5]));extra.add(m);
    s.tick.push(t=>{for(let i=0;i<N;i++){const sp=pr.rain?17:3+i%3,y=13-((t*sp+i*3.37)%14);d.position.set(((i*7.31)%28)-14+(pr.rain?0:Math.sin(t*2+i)*.5),y,((i*3.17)%13)-6);pr.rain?d.rotation.set(0,0,.06):d.rotation.set(t*4+i,t*3+i,i);d.updateMatrix();m.setMatrixAt(i,d.matrix)}m.instanceMatrix.needsUpdate=true})}
}
// ---- camera ----
const ease=x=>x<.5?2*x*x:1-2*(1-x)*(1-x);
function camera(s,t,dur){const e=Math.min(1,t/dur),n=Math.max(1,s.actors?.length||0);let p,l;
  if(s.set.startsWith('others')){const f={a1:-5.7,a2:0,a3:5.7}[s.focus],z=f!=null?9.4-e*.6:16.5-e*(s.cam=='push'?5:.8);const x=f??(s.cam=='push'?e*3:0);cam.position.set(x,.5,z);cam.lookAt(x,f!=null?.35:.2,0);return}
  if(CARDS.has(s.set)){const z=['title','split','end','compare'].includes(s.set)?16.5-e*.8:14.2-e*.5;cam.position.set(0,0,z);cam.lookAt(0,0,0);return}
  const hs=s.actors.map(a=>getC(a.id).headY),mh=hs.length?Math.max(...hs):4.6;const custs=s.actors.filter(a=>isCu(a.id)&&s.props.stand).length;
  const cx=custs?2.2+custs*.6:0,z0=s.props.stand||s.props.counter||s.props.conveyor?2:s.props.truck?3:0;const span=(n-custs-1)*3.9+(custs?custs*3+5:0);const dm=Math.max(11.5*Math.max(.8,mh/4.7),(span+6)/1.0)+z0;const ym=mh*.74+.25;
  const f=s.focus&&s.actors.find(a=>a.id==s.focus);const sd=(TL.shots.indexOf(s)%2?1:-1);
  switch(s.cam){
   case'cu':{const a=f||s.actors[0],C=a&&getC(a.id);if(!C){p=[0,5,12];l=[0,4,0];break}const X=C.root.position,sc=C.scale,L=a.id=='l'||a.id=='k'?1.75:1;const y=X.y+C.headY-.35*sc+(a.act.startsWith('sit')?-.95*sc:0);const d=(6.6-e*.45)*(.35+.65*sc)*L;const ry=C.root.rotation.y*.7;p=[X.x+Math.sin(ry+sd*.1)*d,y+.25,X.z+Math.cos(ry+sd*.1)*d];l=[X.x,y-.1,X.z];break}
   case'wide':p=[cx+sd*(1.6-e*1.6),6.2,dm+9-e*1.2];l=[cx,4.1,0];break;
   case'low':p=[cx+sd*3.2,1.1,dm+1-e*1.2];l=[cx,mh*.9+(s.props.tower?3:.4),0];break;
   case'push':p=[cx,ym+.6,dm+2.5-ease(e)*5];l=[cx,ym+ease(e)*mh*.12,0];break;
   case'pushfast':{const k=1-Math.pow(1-Math.min(1,t*1.6),3);p=[0,ym+.5,dm+2-k*5.2-e*.5];l=[0,ym+k*mh*.14,0];break}
   case'pull':p=[cx,ym+.8+e*1.4,dm-1+ease(e)*7];l=[cx,ym,0];break;
   case'pan':p=[cx-3+e*6,ym+.9,dm+3];l=[cx-1.5+e*3,ym,0];break;
   case'crane':if(s.set=='street2'){p=[0,4+ease(e)*11,20+e*3];l=[0,3,-4-e*14]}else{p=[-5+e*8,3+ease(e)*8,28];l=[0,7+e*3,-10]}break;
   case'cutree':p=[-3+e*6,6.5,13];l=[0,8.6,-6];break;
   case'jump':p=[sd*(2-e*4),3.4,dm+2.5];l=[0,4.4,0];break;
   default:p=[cx+sd*(.9-e*.9),ym+.7,dm+.7-e*.9];l=[cx,ym,0]}
  if(s.set=='orchard2'&&s.cam!='cutree'&&s.cam!='cu'){p[2]+=6;p[1]+=1;l[1]+=2.2}
  cam.position.set(...p);cam.lookAt(...l)}
// ---- overlay ----
const CC={X:'#7df0dc',B:'#cfa8ff',O:'#ffb066',P:'#ffd08a',G:'#ffe06b',W:'#d3e79a',D:'#9ed6ff',L:'#fff27a',J:'#fff27a',A:'#ff9d9d',C:'#d9bd94'};
const caps=[];{let c=null;for(const w of TL.words){if(!c||c.spk!=w.spk||c.w.length>=4||w.t0-c.t1>.45||/[.!?,]$/.test(c.w.at(-1).w)&&c.w.length>1||c.w.map(x=>x.w).join(' ').length+w.w.length>24){c={t0:w.t0,spk:w.spk,w:[]};caps.push(c)}c.w.push(w);c.t1=w.t1}caps.forEach((c,i)=>c.end=Math.min(c.t1+.5,caps[i+1]?.t0??1e9))}
const big=(s,y,size,col,st='#17120f',max=W*.9,x=W/2)=>fit(G,s,x,y,max,size,col,'900',st);
function overlay(s,t,T0){const u=H/720,pop=Math.min(1,t*5),k=1+.35*Math.pow(1-pop,2);
  const at=(y,f)=>{G.save();G.translate(W/2,y);G.scale(k,k);G.translate(-W/2,-y);G.globalAlpha=pop;f();G.restore()};
  if(s.set=='title'){const[ta,tb]=(s.props.arg||'').split(';');if(tb)at(H*.36,()=>{big(ta,H*.2,104*u,'#fff');big(tb,H*.42,128*u,'#ffe04a','#4a1d08',W*.6)});else at(H*.36,()=>{big('THE',H*.13,58*u,'#fff');big('ORANGE JUICE',H*.29,118*u,'#ff9a2e','#4a1d08',W*.66);big('WAR',H*.52,180*u,'#ffe04a','#4a1d08')});at(H*.8,()=>big((s.props.arg||'').split(';')[2]||'SEASON 1  •  EPISODE 2',H*.66,40*u,'#fff'))}
  if(s.set=='chapter'){const[a,b]=s.props.arg.split(';');G.save();logo(G,'lemon',W/2-62*u,H*.24,52*u);logo(G,'orange',W/2+62*u,H*.24,52*u);G.restore();at(H*.5,()=>{big('CHAPTER '+a,H*.46,46*u,'#ffd84d');big(b,H*.62,104*u,'#fff')})}
  if(s.set=='split'){big('BROCK',H*.1,60*u,'#fff','#2a1250',W*.4,W*.26);big('ME',H*.1,60*u,'#fff','#7a2f08',W*.4,W*.74)}
  if(s.set=='end'){at(H*.3,()=>{big('NEXT TIME',H*.12,46*u,'#ffd84d');big('THE FIRST',H*.3,92*u,'#fff');big('LEMONADE WAR',H*.47,100*u,'#ffe04a','#3a1d08',W*.6)})}
  if(s.set=='end2'){const[x,y]=(s.props.arg||'SEASON 1 CONTINUES;EPISODE 3  •  THE FIRST LEMONADE WAR').split(';');at(H*.5,()=>{big(x,H*.42,110*u,'#fff');big(y,H*.6,52*u,'#ffd84d')})}
  if(s.set=='partend'){const[a,b]=s.props.arg.split(';');at(H*.5,()=>{big(a,H*.42,104*u,'#fff');big(b,H*.6,52*u,'#ffb347')})}
  if(s.tag)at(H*.13,()=>{G.fillStyle='#ff7d1f';G.beginPath();G.roundRect(W/2-190*u,H*.13-42*u,380*u,84*u,18*u);G.fill();G.strokeStyle='#fff';G.lineWidth=6*u;G.stroke();fit(G,s.tag,W/2,H*.13+3,340*u,54*u,'#fff')});
  const c=caps.find(c=>T0>=c.t0-.04&&T0<c.end);if(c){const tx=c.w.map(w=>w.w).join(' ').replace(/Mister /g,'Mr. '),p=Math.min(1,(T0-c.t0+.04)*9);G.save();G.translate(W/2,H*.905);G.scale(.9+.1*p,.9+.1*p);fit(G,tx,0,0,W*.86,46*u,CC[c.spk]||'#fff','900','#120d0a');G.restore()}}
// ---- frame ----
let si=0;window.renderFrame=(n,raw)=>{const t=n/FPS;while(si>0&&TL.shots[si].t0>t)si--;while(si<TL.shots.length-1&&TL.shots[si+1].t0<=t)si++;const s=TL.shots[si],lt=t-s.t0;
  if(cur!==s){if(cur?.held){for(const[p,c]of cur.held)p.remove(c);cur.held=null}cur=s;build(s)}
  const am=TL.env[n]||0,who=TL.lines.find(l=>t>=l.t0&&t<l.t1)?.spk;
  for(const[i,c]of s.cast.entries()){const talk=who&&((who=='M'&&'mun'.includes(c.id))||(who=='L'&&c.id=='k')||who=='J'&&(c.id=='j'||c.id=='l')||who=='A'&&c.id=='a1'||who=='C'&&c.id=='a3'||who=='G'&&c.id[0]=='t'||who.toLowerCase()==c.id)?am:0;pose(c.C,c.act,lt+.0,i*1.9,talk);
    const m=talk>.45?2:talk>.13?1:0,b=((t+i*1.37)%3.4)<.13;c.C.setFace(c.em,m,b);if(talk&&(c.id=='k'||c.id=='l'))c.C.up.scale.y=1+.03*am;else c.C.up.scale.y=1}
  for(const f of s.tick)f(lt);camera(s,lt,s.t1-s.t0);R.render(scene,cam);
  G.drawImage(R.domElement,0,0);if(s.props.sepia){G.globalCompositeOperation='color';G.fillStyle='#a87b45';G.globalAlpha=.8;G.fillRect(0,0,W,H);G.globalAlpha=1;G.globalCompositeOperation='source-over'}G.drawImage(vg,0,0);
  overlay(s,lt,t);const fd=Math.min(t/.4,(TL.dur-t)/.6);if(fd<1){G.fillStyle=`rgba(0,0,0,${1-Math.max(0,fd)})`;G.fillRect(0,0,W,H)}
  return raw?0:out.toDataURL('image/jpeg',.93)};
window.TL=TL;window.ready=true;
