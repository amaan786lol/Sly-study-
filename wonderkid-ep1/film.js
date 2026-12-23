// rounding can leave a radius a hair below zero, which canvas refuses to draw
{const P=CanvasRenderingContext2D.prototype,E=P.ellipse,A=P.arc,G=P.createRadialGradient,z=v=>Math.max(0,v);
P.ellipse=function(x,y,a,b,...o){return E.call(this,x,y,z(a),z(b),...o)};P.arc=function(x,y,r,...o){return A.call(this,x,y,z(r),...o)};
P.createRadialGradient=function(x,y,r,X,Y,R){return G.call(this,x,y,z(r),X,Y,z(R))}}
const W=1920,H=1080,PI=Math.PI,cv=document.getElementById('c'),INK='#1b1630';
let g=cv.getContext('2d');
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sm=k=>{k=cl(k);return k*k*(3-2*k)},prog=(t,a,b)=>cl((t-a)/(b-a));
const rnd=i=>{let x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const back=k=>{k=cl(k)-1;return 1+2.7*k*k*k+1.7*k*k};
function path(p,close){g.beginPath();p.forEach((q,i)=>q.length==2?(i?g.lineTo(...q):g.moveTo(...q)):q.length==4?g.quadraticCurveTo(...q):g.bezierCurveTo(...q));if(close)g.closePath()}
function fs(f,lw=5,s=INK){if(f){g.fillStyle=f;g.fill()}if(lw){g.lineWidth=lw;g.strokeStyle=s;g.lineJoin=g.lineCap='round';g.stroke()}}
function rect(x,y,w,h,f,r=0,lw=0){g.beginPath();g.roundRect(x,y,w,h,r);fs(f,lw)}
function circ(x,y,r,f,lw=0,ry=r){g.beginPath();g.ellipse(x,y,r,ry,0,0,7);fs(f,lw)}
function limb(p,w,c){path(p);fs(null,w+7);path(p);fs(null,w,c)}
function grad(y0,y1,...c){const q=g.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q}
function at(x,y,s,f,r=0,sx=1){g.save();g.translate(x,y);g.rotate(r);g.scale(s*sx,s);f();g.restore()}
function text(s,x,y,size,col,o={}){g.font=`${o.w||900} ${size}px ${o.f||'Inter'}`;g.textAlign=o.a||'center';g.textBaseline='middle';if(o.ls)g.letterSpacing=o.ls+'px';if(o.st){g.lineWidth=o.st;g.strokeStyle=o.sc||INK;g.lineJoin='round';g.strokeText(s,x,y)}g.fillStyle=col;g.fillText(s,x,y);g.letterSpacing='0px'}
const cache={};function pre(id,w,h,f){if(!cache[id]){const c=document.createElement('canvas');c.width=w;c.height=h;const o=g;g=c.getContext('2d');f();g=o;cache[id]=c}return cache[id]}
function glow(x,y,r,c,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.save();g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}

// ---------- characters ----------
const SK='#d99a6c';
const KID={skin:SK,sh:'#bf7d52',hair:'#3a2320',style:'messy',kit:'#ffc928',kit2:'#24398f',shorts:'#24398f',sock:'#ffc928',boot:'#ff5a3c',num:'10'};
const RED=(h,st,skin)=>({skin:skin||'#e8b48c',sh:'#c98f66',hair:h||'#1d1a22',style:st||'short',kit:'#d8344a',kit2:'#fff',shorts:'#fff',sock:'#d8344a',boot:'#222',num:'4',tall:1.14});
const MATE=(h,st,skin)=>({...KID,skin:skin||'#8d5a3c',sh:'#70442c',hair:h||'#17131a',style:st||'short',num:'7',tall:1.1});
const COACH={skin:'#c98d66',sh:'#a86f4b',hair:'#6b6870',style:'cap',cap:'#24398f',kit:'#24398f',kit2:'#ffc928',shorts:'#1c2350',sock:'#1c2350',boot:'#222',tall:1.2,long:1,beard:'#6b6870'};
const DOC={skin:'#a86b45',sh:'#8a5433',hair:'#221822',style:'bun',kit:'#fff',kit2:'#58b6c4',shorts:'#3c7f92',sock:'#3c7f92',boot:'#fff',tall:1.12,long:1,specs:1,coat:1};
const SCOUT={skin:'#edc09c',sh:'#cf9a74',hair:'#8a5a34',style:'flat',cap:'#6b5a45',kit:'#7c6a4d',kit2:'#5c4d37',shorts:'#3b3a44',sock:'#3b3a44',boot:'#2a2020',tall:1.15,long:1,tache:'#8a5a34'};
const BRICK={...RED('#5a3a2a','buzz','#d9a07a'),tall:1.3,bulk:1.32};
const M0={skin:'#8d5a3c',sh:'#70442c',hair:'#17131a',style:'curly'};
const MUM={skin:SK,sh:'#bf7d52',hair:'#3a2320',style:'long',kit:'#3f8fb5',kit2:'#fff',shorts:'#2c6a8a',sock:'#fff',boot:'#fff',tall:1.08,long:1,nurse:1};
const C={KID,BRICK,MUM,COACH,DOC,SCOUT,KID14:KID,KID10:KID,KID6:{...KID,kit:'#5ec1b0',kit2:'#fff',num:'',shorts:'#d8344a',sock:'#fff',boot:'#3f57c4'},
 MILO:{...M0,kit:'#2fb56a',kit2:'#fff',shorts:'#14523a',sock:'#2fb56a',boot:'#222',num:'1',gloves:'#fff'},MILO14:{...M0,kit:'#9aa7ff',kit2:'#fff',shorts:'#2b2f5a',sock:'#fff',boot:'#222',num:'',gloves:'#ffd27a'},
 MILO6:{...M0,kit:'#ff8a3c',kit2:'#fff',shorts:'#3a4a8a',sock:'#fff',boot:'#d8344a',num:''},MILO10:{...M0,kit:'#ff8a3c',kit2:'#fff',shorts:'#3a4a8a',sock:'#ff8a3c',boot:'#222',num:'',gloves:'#e8e8e8'},
 MILOH:{...M0,kit:'#56637a',kit2:'#fff',shorts:'#2a3040',sock:'#222',boot:'#fff',long:1},
 BIGKID:{...RED('#b5622a','curly'),num:''},BIGKID2:{...RED('#e0b85a','short'),num:''},TRIAL1:{...RED('#b5622a','short'),num:'',kit:'#8fa0b8',sock:'#8fa0b8'},MATE1:MATE('#17131a','short'),MATE2:MATE('#5a3a22','short','#edc09c'),
 MEDIC:{skin:'#c98d66',sh:'#a86f4b',hair:'#1d1a22',style:'short',kit:'#e8862c',kit2:'#fff',shorts:'#3a3f52',sock:'#3a3f52',boot:'#222',tall:1.1,long:1}};
function ik(a,b,l1,l2,s){let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,m=l1+l2-.5;if(d>m){b=[a[0]+dx/d*m,a[1]+dy/d*m];dx=b[0]-a[0];dy=b[1]-a[1];d=m}
 const q=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-q*q));return[a,[a[0]+dx/d*q+dy/d*h*s,a[1]+dy/d*q-dx/d*h*s],b]}
// head: radius 36, facing right (3/4)
function head(L,e={}){const o=e.open??1,br=e.brow||0,tk=e.talk||0,lx=(e.lx||0)*4,ly=(e.ly||0)*4;
 if(L.style=='bun'){circ(-30,-26,17,L.hair,5)}if(L.style=='long'){path([[-30,-24],[-52,0,-44,40],[-30,52,-12,42],[-14,10,0,0]],1);fs(L.hair)}
 if(L.style=='messy'){path([[-34,14],[-50,4,-46,-12],[-56,-22,-42,-30],[-42,-50,-20,-44],[0,-60,18,-42],[34,-30,30,0],[0,20]],1);fs(L.hair)}
 path([[-32,-8],[-34,-38,2,-38],[36,-36,36,-4],[37,16,28,27],[18,38,4,36],[-14,34,-24,20],[-32,8,-32,-8]],1);fs(L.skin);
 g.save();g.clip();g.fillStyle=L.sh;g.globalAlpha=.45;g.beginPath();g.ellipse(-34,14,22,44,.3,0,7);g.fill();g.globalAlpha=.35;g.fillStyle='#ff6a5a';circ(-2,17,8,'#ff6a5a',0,5);circ(31,17,6,'#ff6a5a',0,5);g.restore();
 if(L.beard){path([[-24,8],[-22,40,6,42],[34,42,36,8],[30,18,16,14],[0,14,-10,18],[-20,16,-24,8]],1);fs(L.beard,4)}
 circ(-25,3,8,L.skin,4,10);path([[-27,0],[-21,0,-23,7]]);fs(null,2.5,L.sh);
 for(const[x,w]of[[3,10],[25,8.5]]){g.save();g.beginPath();g.ellipse(x,-1,w,12.5*Math.min(1.15,Math.max(.09,o)),0,0,7);fs('#fff',3.4);g.clip();
  circ(x+2.5+lx,ly,e.tiny?3:5.6,INK,0,e.tiny?3.4:7);circ(x+4.6+lx,ly-3,e.tiny?1:2,'#fff');g.restore()}
 if(e.tear){g.globalAlpha=.9;const k=e.tear%1;circ(0,14+k*16,3.4,'#9fdcff',1.6,4.6);g.globalAlpha=1}
 if(e.shades){path([[-12,-13],[13,-14],[13,-4],[11,10,1,10],[-12,9,-12,-13]],1);fs('#111');path([[16,-14],[37,-14],[37,8,27,9],[17,8,16,-14]],1);fs('#111');path([[-12,-9],[-26,-4]]);fs(null,4);path([[-6,-8],[2,-10]]);fs(null,3,'#fff')}
 if(L.specs){for(const x of[3,26]){g.beginPath();g.roundRect(x-13,-13,24,24,8);fs(null,3.4,'#2a2f55')}path([[-10,-2],[-25,-3]]);fs(null,3.4,'#2a2f55')}
 const by=-19-(e.up||0)*6;path([[-7,by-br*4],[3,by-4+br*1,12,by+br*5]]);fs(null,5.6,L.style=='cap'?'#4a474f':L.hair);path([[19,by+br*5],[26,by-4+br,33,by-br*4]]);fs(null,5.2,L.style=='cap'?'#4a474f':L.hair);
 path([[17,5],[22,11,15,12]]);fs(null,3,L.sh);
 const m=e.mouth||'smile';
 if(tk>.12){circ(15,22,7+tk*2,'#6d1d2c',3,2+tk*7)}
 else if(m=='smile'){path([[5,20],[15,28,26,19]]);fs(null,3.6)}
 else if(m=='grin'){path([[3,18],[15,21,28,17],[26,31,15,31],[5,31,3,18]],1);fs('#fff',3.4)}
 else if(m=='sad'){path([[7,25],[15,18,24,24]]);fs(null,3.6)}
 else if(m=='flat'){path([[7,22],[24,21]]);fs(null,3.6)}
 else if(m=='o'){circ(16,23,5.5,'#6d1d2c',3,7.5)}
 else if(m=='pain'){path([[3,18],[15,14,28,18],[27,29,15,28],[4,29,3,18]],1);fs('#fff',3.4);path([[4,23],[27,22.5]]);fs(null,2)}
 else if(m=='open'){path([[3,17],[15,20,28,16],[27,34,15,34],[4,33,3,17]],1);fs('#6d1d2c',3.4);path([[5,18],[15,21,27,17],[26,22],[15,25,6,22]],1);fs('#fff',0)}
 if(L.tache){path([[2,17],[15,10,29,16],[24,22,15,18],[8,23,2,17]],1);fs(L.tache,3)}
 // hair front
 if(L.style=='messy'){path([[-33,-2],[-40,-30,-20,-40],[-6,-52,12,-43],[34,-42,37,-14],[30,-22,24,-25],[24,-18,20,-15],[16,-24,8,-27],[6,-18,-1,-14],[-4,-22,-10,-24],[-16,-14,-22,-12],[-24,-4,-28,2]],1);fs(L.hair);path([[-14,-36],[0,-44,14,-37]]);fs(null,4,'#6b4336')}
 if(L.style=='buzz'){path([[-32,-4],[-40,-40,0,-41],[34,-41,36,-16],[10,-30,-22,-20],[-26,-10,-32,-4]],1);fs(L.hair,4)}if(L.style=='short'||L.style=='bun'||L.style=='long'){path([[-32,2],[-42,-42,0,-43],[36,-44,37,-14],[26,-27,8,-26],[-14,-26,-20,-14],[-24,-4,-32,2]],1);fs(L.hair)}
 if(L.style=='curly'){for(let i=0;i<9;i++){const a=PI*.98+i*.37;circ(Math.cos(a)*32+1,Math.sin(a)*32-6,11,L.hair,4)}g.beginPath();g.ellipse(1,-22,31,16,0,PI,0);fs(L.hair,0)}
 if(e.hat){path([[-38,-10],[-46,-58,0,-60],[42,-60,40,-14]],1);fs(e.hat);path([[-40,-16],[0,-30,42,-18],[43,-8],[0,-18,-40,-5]],1);fs('#fff',4);circ(0,-61,12,'#fff',4)}
 if(L.style=='cap'||L.style=='flat'){const fl=L.style=='flat';path([[-34,2],[-34,-12],[-24,-10],[-24,4]],1);fs(L.hair,4);path([[-37,-13],[-38,fl?-36:-48,0,fl?-42:-48],[36,fl?-42:-48,36,-17]],1);fs(L.cap);path([[14,-22],[40,-27,58,-14],[40,-13,16,-14]],1);fs(L.cap)}
}
const FOOT0={hip:[0,-90],lean:0,f1:[13,0],f2:[-11,0],h1:[10,47],h2:[-8,48],ht:0};
const TH=48,SN=46,HK=1.13,shc={};
function shade(c,k=.8){const id=c+k;if(!shc[id]){const h=c.length==4?[...c.slice(1)].map(x=>x+x).join(''):c.slice(1),v=[0,2,4].map(i=>parseInt(h.substr(i,2),16)*k);shc[id]=`rgb(${v[0]|0},${v[1]|0},${Math.min(255,v[2]*1.06)|0})`}return shc[id]}
// forward kinematics: thigh angle (+ = forward), knee flexion (always bends the shin BACK)
function fk(H,th,kn,T=1){const K=[H[0]+Math.sin(th)*TH*T,H[1]+Math.cos(th)*TH*T],a=th-kn;return[H,K,[K[0]+Math.sin(a)*SN*T,K[1]+Math.cos(a)*SN*T]]}
// smooth, tapered limb outline between fractions a..b of the leg (0 hip, .5 knee, 1 ankle)
function legShape(q,B,a,b,rf){const[A,K,F]=q,mix=(p,r,k)=>[lerp(p[0],r[0],k),lerp(p[1],r[1],k)],P=mix(A,K,.62),R=mix(K,F,.38),pt=u=>{if(u<.31)return mix(A,P,u/.31);if(u>.69)return mix(R,F,(u-.69)/.31);const k=(u-.31)/.38;return mix(mix(P,K,k),mix(K,R,k),k)},n=14,l=[],rr=[];
 for(let i=0;i<=n;i++){const u=lerp(a,b,i/n),p=pt(u),e=pt(Math.min(1,u+.02)),d=pt(Math.max(0,u-.02)),x=e[0]-d[0],y=e[1]-d[1],m=Math.hypot(x,y)||1,w=rf(u)*B;l.push([p[0]+y/m*w,p[1]-x/m*w]);rr.push([p[0]-y/m*w,p[1]+x/m*w])}return[...l,...rr.reverse()]}
const LEGR=u=>u<.5?lerp(14.5,10.2,u/.5):u<.68?lerp(10.2,10.8,(u-.5)/.18):lerp(10.8,6.8,(u-.68)/.32);
function boot(L,c){path([[-8,-9],[-13,2,-10,7],[-8,10,-2,8],[8,10,22,9],[29,8,26,1],[22,-5,12,-6],[8,-9,7,-11]],1);fs(c,4);path([[-9,8],[25,8]]);fs(null,3.4,INK);if(!L.long){path([[8,-4],[12,0]]);fs(null,2.6,'#fff');path([[13,-3],[17,1]]);fs(null,2.6,'#fff')}}
function person(x,y,s,dir,L,p,e){p={...FOOT0,...p};const T=L.tall||1,B=(T>1?1.12:1)*(L.bulk||1);
 g.save();g.translate(x,y);if(p.rot){g.rotate(p.rot*dir)}g.scale(s*dir,s);
 let hip;const J=[p.j1,p.j2];
 if(p.j1){let dr=0;for(const j of J){if(!j)continue;const f=fk([0,0],j[0],j[1],T)[2];dr=Math.max(dr,f[1])}hip=[p.hip[0]||0,-dr-9-(p.up||0)]}else hip=[p.hip[0],p.hip[1]*T*HK];
 const tl=55*T,c=Math.cos(p.lean),n=Math.sin(p.lean),sho=[hip[0]+n*tl,hip[1]-c*tl];
 const leg=(f,a,ox,j,far)=>{const H=[hip[0]+ox,hip[1]];let q;if(j){q=fk(H,j[0],j[1],T);a=j[2]||0}else{const S0=Math.hypot(f[0],f[1]);q=ik(H,[f[0]*T*1.08,f[1]*T-9],TH*T,SN*T,1)}
  const m=far?.78:1,C=k=>shade(k,m);
  if(L.cast&&!far){path(legShape(q,B,0,1,LEGR),1);fs(C(L.skin));at(q[2][0]+6,q[2][1],1,()=>{path([[-10,-8],[12,-4],[12,9],[-12,9]],1);fs('#fdfdf6',4);circ(16,3,5,L.skin,3);},a||0);path(legShape(q,B,.4,1,u=>13.5),1);fs('#fdfdf6');path(legShape(q,B,.6,.62,u=>13.5),1);fs(null,2.5,'#d5d8d0');path(legShape(q,B,.8,.82,u=>13.5),1);fs(null,2.5,'#d5d8d0');path(legShape(q,B,0,.36,u=>lerp(15.5,18,u/.36)),1);fs(C(L.shorts));return}
  if(L.long){path(legShape(q,B,0,1,u=>lerp(15,10.5,Math.min(1,u*1.2))),1);fs(C(L.shorts));at(q[2][0],q[2][1],1,()=>boot(L,C(L.boot)),a||0);return}
  path(legShape(q,B,0,1,LEGR),1);fs(C(L.skin));
  at(q[2][0],q[2][1],1,()=>boot(L,C(L.boot)),a||0);
  path(legShape(q,B,.63,.985,u=>LEGR(u)+.9),1);fs(C(L.sock));path(legShape(q,B,.63,.69,u=>LEGR(u)+1.4),1);fs(C(L.kit2=='#fff'?'#fff':L.kit2),3);
  path(legShape(q,B,0,.36,u=>lerp(15.5,18,u/.36)),1);fs(C(L.shorts))};
 const arm=(h,o,far)=>{const S=[sho[0]+o*c,sho[1]+9],q=ik(S,[S[0]+h[0]*T,S[1]+h[1]*T],27*T,27*T,p.el??-1),m=far?.82:1,C=k=>shade(k,m);
  limb(q,12.5*B,L.long?C(L.kit):C(L.skin));if(!L.long){const m=[lerp(q[0][0],q[1][0],.72),lerp(q[0][1],q[1][1],.72)];limb([q[0],m],18*B,C(L.kit))}circ(q[2][0],q[2][1],(L.gloves?11:8)*B,L.gloves||C(L.skin),3.5)};
 arm(p.h2,-6,1);if(!p.noleg)leg(p.f2,p.a2,-3,p.j2,1);if(!p.noleg)leg(p.f1,p.a1,3,p.j1);
 at(hip[0],hip[1],1,()=>{const w=20*B;if(!p.noleg){path([[-w+1,-8],[-w-1,4,-w+5,9],[0,13,w-5,9],[w+1,4,w-1,-8]],1);fs(L.shorts,0)}
  path([[-w+3,4],[-w+2,-tl*.5,-w-1,-tl+4],[-w+2,-tl-8,0,-tl-8],[w-2,-tl-8,w+2,-tl+4],[w,-tl*.5,w-3,4]],1);fs(L.kit);g.save();g.clip();g.fillStyle='rgba(20,10,50,.16)';g.fillRect(-w-4,-tl-10,w*.8,tl+30);if(!L.long){g.fillStyle=L.kit2;g.fillRect(-w-4,-1,w*2+8,4)}g.restore();
  if(L.num&&!L.long){g.save();g.scale(dir,1);text(L.num,4*dir,-tl*.5,27,L.kit2);g.restore()}
  if(L.coat){path([[4,4],[6,-tl*.5,-2,-tl-6]]);fs(null,3);path([[-6,-tl-4],[4,-tl+24,16,-tl-2]]);fs(null,4,'#3a4a66')}
  if(L.suit){path([[-8,-tl-6],[4,-tl+30],[15,-tl-5]],1);fs('#fff',3.5);path([[2,-tl],[7,-tl],[9,-tl+30],[4,-tl+38],[0,-tl+30]],1);fs(L.kit2,3)}
  if(L.nurse){path([[-8,-tl-6],[4,-tl+12],[14,-tl-6]]);fs(null,4,'#fff');rect(4,-tl*.62,11,14,'#fff',2,2)}
  if(L.beard&&L.long){path([[2,4],[4,-tl-4]]);fs(null,3,L.kit2);circ(6,-tl*.45,5,'#ddd',2.5)}
  if(L.tache&&L.long){path([[2,4],[4,-tl-4]]);fs(null,3);path([[-16,-tl+2],[4,-tl+10,18,-tl]]);fs(null,13,'#b5443c')}},p.lean);
 at(sho[0]+n*8,sho[1]-c*6,1,()=>{path([[0,6],[1,-8]]);fs(null,19*(L.bulk?1.4:1));path([[0,6],[1,-8]]);fs(null,13*(L.bulk?1.5:1),L.sh);at(3,-34,T>1?.94:1.06,()=>head(L,e))},p.lean*.35+p.ht);
 arm(p.h1,7);g.restore()}
// one stride, joint angles in radians: [phase, thigh, knee, foot tilt]
const STR=[[0,.52,.16,-.12],[.1,.34,.42,0],[.2,.05,.34,0],[.32,-.36,.14,.45],[.42,-.42,.62,.95],[.54,-.1,1.55,1.25],[.66,.45,1.85,1.0],[.78,.95,1.4,.45],[.9,.8,.55,-.05],[1,.52,.16,-.12]];
function stride(q){q=((q%1)+1)%1;let i=0;while(q>STR[i+1][0])i++;const n=STR.length-1,P=k=>k<0?[STR[n+k][0]-1,...STR[n+k].slice(1)]:k>n?[STR[k-n][0]+1,...STR[k-n].slice(1)]:STR[k],a=P(i-1),b=P(i),c=P(i+1),d=P(i+2),h=c[0]-b[0],u=(q-b[0])/h;
 return[1,2,3].map(m=>{const s1=(c[m]-a[m])/(c[0]-a[0])*h,s2=(d[m]-b[m])/(d[0]-b[0])*h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*b[m]+(u3-2*u2+u)*s1+(-2*u3+3*u2)*c[m]+(u3-u2)*s2})}
function run(ph,A=42,lean=.2){const s=Math.sin(ph*2*PI+1.2);return{j1:stride(ph),j2:stride(ph+.5),up:4+6*Math.max(0,-Math.cos((ph*2-.2)*2*PI)),lean,hip:[0,0],h1:[4-30*s,31-6*Math.abs(s)],h2:[4+30*s,31-6*Math.abs(s)]}}
const mixJ=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
// k 0..1: wind-up, strike at .5, follow-through
function kickPose(k){const K=[[0,-.1,.2,0],[.3,-.65,1.5,.9],[.5,.3,.2,.35],[.72,1.05,.1,.3],[1,.15,.25,0]];let i=0;while(i<3&&k>K[i+1][0])i++;const j=mixJ(K[i].slice(1),K[i+1].slice(1),sm((k-K[i][0])/(K[i+1][0]-K[i][0]))),w=Math.sin(k*PI);return{j1:j,j2:[.02-.12*w,.12+.12*w,0],lean:-.16*w,hip:[0,0],h1:[-30*w+8,44-14*w],h2:[34*w-8,46-20*w]}}
function ball(x,y,r,rot){at(x,y,r/20,()=>{circ(0,0,20,'#fff');g.save();g.clip();g.rotate(rot);path([0,1,2,3,4].map(i=>[8*Math.sin(i*1.257),-8*Math.cos(i*1.257)]),1);fs(INK,1);for(let i=0;i<5;i++){const a=i*1.257;circ(19*Math.sin(a),-19*Math.cos(a),6.5,INK);path([[8*Math.sin(a),-8*Math.cos(a)],[15*Math.sin(a),-15*Math.cos(a)]]);fs(null,2)}g.restore();g.globalAlpha=.18;circ(-5,5,19,null);g.globalAlpha=1;g.beginPath();g.arc(0,0,20,0,7);fs(null,4)})}
const shadow=(x,y,w,a=.28)=>circ(x,y,w,`rgba(10,5,40,${a})`,0,w*.16);

// ---------- worlds ----------
function crowdTile(fr){return pre('crowd'+fr,2400,430,()=>{g.fillStyle=grad(0,430,'#171a45','#2c2f74');g.fillRect(0,0,2400,430);
 for(let r=0;r<11;r++)for(let i=0;i<86;i++){const id=r*100+i,x=i*28+(r%2)*14,b=rnd(id)>.45?(fr?7:0)*(rnd(id+9)>.5?1:-1):0,y=20+r*38+b,yel=rnd(id*3)>.38,l=.5+r*.045;
  g.globalAlpha=l;g.fillStyle=yel?['#ffc928','#e8a91c','#3f57c4'][id%3]:['#d8344a','#8a8fc4','#c5c9ee'][id%3];g.beginPath();g.roundRect(x-11,y+9,22,30,9);g.fill();g.fillStyle=['#e8b48c','#8d5a3c','#c98d66','#5f3b28'][Math.floor(rnd(id+5)*4)];g.beginPath();g.arc(x,y,9.5,0,7);g.fill();
  if(b>0&&rnd(id+3)>.4){g.strokeStyle=g.fillStyle;g.lineWidth=5;g.beginPath();g.moveTo(x-10,y+14);g.lineTo(x-14,y-10);g.moveTo(x+10,y+14);g.lineTo(x+14,y-10);g.stroke()}}g.globalAlpha=1})}
const ADS=['BOLT COLA','KICKR','NORTH BANK','TURBO TOAST','GOALZONE'];
function stadium(cam,t,o={}){const hz=o.hz||640;g.fillStyle=grad(0,hz,'#070a26','#1b2466','#3a3f96');g.fillRect(0,0,W,H);
 const cx=cam*.45,fr=o.still?0:Math.floor(t*5)%2,tile=crowdTile(fr);
 for(let i=-1;i<3;i++){const x=i*2400-((cx%2400)+2400)%2400;g.drawImage(tile,x,hz-470);}
 g.fillStyle='#10133a';g.fillRect(0,hz-500,W,34);
 for(let i=-1;i<4;i++){const x=i*900-((cam*.3%900)+900)%900+300;rect(x-10,60,20,hz-540,'#10133a');rect(x-90,30,180,64,'#1d225a',8);for(let k=0;k<8;k++){circ(x-66+(k%4)*44,47+(k>3?30:0),12,'#fffbe0')}glow(x,60,430,'#fff6c866',.8)}
 if(!o.still)for(let i=0;i<5;i++){const k=Math.floor(t*7)+i*31;if(rnd(k)>.35)glow(rnd(k+1)*W,hz-440+rnd(k+2)*380,46,'#ffffffff',.9)}
 g.fillStyle='#e9ecff';g.fillRect(0,hz-46,W,58);for(let i=-1;i<6;i++){const n=Math.floor(cam*.8/520)+i,x=n*520-cam*.8;rect(x+4,hz-42,512,50,n%2?'#24398f':'#101a4d');text(ADS[((n%5)+5)%5],x+260,hz-15,32,n%2?'#ffc928':'#fff')}
 pitch(cam,hz+12)}
function pitch(cam,hz){g.fillStyle=grad(hz,H,'#2f9a4c','#1f7a3d');g.fillRect(0,hz,W,H-hz);g.fillStyle='rgba(255,255,255,.07)';for(let i=-3;i<9;i++){const w=340,n=((cam%(2*w))+2*w)%(2*w),x=i*2*w-n,c=W/2,k=1.7;path([[c+(x-c)*.75,hz],[c+(x+w-c)*.75,hz],[c+(x+w-c)*k,H],[c+(x-c)*k,H]],1);g.fill()}
 g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,hz+22,W,6)}
function goal(x,y,s){at(x,y,s,()=>{g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=2;for(let i=0;i<=12;i++){g.beginPath();g.moveTo(i*14,-250+i*6);g.lineTo(i*14+22,0);g.stroke()}for(let j=0;j<=12;j++){g.beginPath();g.moveTo(0,-250+j*21);g.lineTo(190,-170+j*14);g.stroke()}path([[0,0],[0,-250],[190,-170],[190,0]]);fs(null,5,'#dfe4ff');path([[0,4],[0,-250]]);fs(null,20);path([[0,4],[0,-250]]);fs(null,12,'#fff')})}
function vign(a=.5,c='8,4,30'){const q=g.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.05);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(1,`rgba(${c},${a})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
function speed(t,a=.5,cx=W/2,cy=H/2){g.save();g.globalAlpha=a;g.fillStyle='#fff';for(let i=0;i<34;i++){const k=i+Math.floor(t*14)*50,an=rnd(k)*PI*2,r=760+rnd(k+1)*260;path([[cx+Math.cos(an)*r,cy+Math.sin(an)*r*.8],[cx+Math.cos(an-.012)*1900,cy+Math.sin(an-.012)*1900],[cx+Math.cos(an+.012)*1900,cy+Math.sin(an+.012)*1900]],1);g.fill()}g.restore()}
function cam(z,x,y,f,r=0){g.save();g.translate(W/2,H/2);g.scale(z,z);g.rotate(r);g.translate(-x,-y);f();g.restore()}
function flash(a,c='#fff'){if(a>0){g.globalAlpha=cl(a);g.fillStyle=c;g.fillRect(0,0,W,H);g.globalAlpha=1}}

// ---------- shots ----------
const TL=window.TL;
const talk=(s,who,t)=>{const l=s.lines.find(l=>l.who==who&&t>=l.t&&t<l.t+l.d);return l?l.env[Math.floor((t-l.t)*TL.fps)]||0:0};
const blink=t=>(t%3.1)>2.98?.05:1;
function runScene(t,o={}){const v=1150,c=t*v+(o.c0||0),ph=t*2.5,s=2.3,gy=905;stadium(c,t);shadow(840,gy+4,110);const bx=1010+34*Math.sin(ph*2*PI*2-.6);shadow(bx,gy+4,34);
 (o.behind||(()=>{}))(gy);person(840,gy,s,1,KID,run(ph),{mouth:o.m||'open',brow:.6,lx:.6,...o.e});ball(bx,gy-27,29,t*13);(o.front||(()=>{}))(gy)}
const SH={
open(t,s){const f=s.marks.freeze,tt=Math.min(t,f),rw=s.marks.rewind,rt=t>rw?f-(t-rw)*3.4:tt,z=1.12+sm(prog(t,0,f))*.38;
 cam(z,960-60*sm(prog(t,0,f)),540+sm(prog(t,0,f))*95,()=>runScene(rt+20,{behind:gy=>{const k=rt*.04;person(330+Math.min(k,.75)*300,gy-34,2.1,1,BRICK,run(rt*2.4+.3),{mouth:'flat',brow:1});person(60+Math.min(k,.75)*200,gy-60,2,1,RED('#b5622a','curly'),run(rt*2.3),{mouth:'pain',brow:1})}}));vign();
 flash(1-t*1.4,'#000');
 if(t>f){g.save();g.globalCompositeOperation='saturation';g.globalAlpha=sm((t-f)*6);g.fillStyle='#777';g.fillRect(0,0,W,H);g.restore();flash(.8-(t-f)*4);
  const k=back((t-f)*4);if(t<rw)at(1430,330,k,()=>{path([[-255,-62],[265,-74],[255,66],[-262,70]],1);fs('#ffc928',9);text('← ME',0,0,96,INK)},-.05)}
 if(t>rw){for(let i=0;i<16;i++){const y=rnd(i+Math.floor(t*24)*20)*H;g.fillStyle=`rgba(255,255,255,${.1+rnd(i)*.25})`;g.fillRect(0,y,W,4+rnd(i+7)*26)}text('◀◀ REWIND',960,540,150,'#fff',{st:26})}},
kick(t,s){const L=s.lines[1],T=f=>L.t+L.d*f,cat=T(.86),shot=s.marks.shot,kt=s.marks.kick;
 g.fillStyle=grad(0,760,'#ff9a5c','#ffd08a');g.fillRect(0,0,W,H);circ(420,330,120,'#fff0bd');glow(420,330,420,'#fff0bd88');
 for(let i=0;i<7;i++){const x=i*300-40;rect(x,220+rnd(i)*90,290,600,['#c4657a','#b3587a','#cf7a6e'][i%3]);path([[x-14,235+rnd(i)*90],[x+145,120+rnd(i)*90],[x+304,235+rnd(i)*90]],1);fs('#7d3a5e',0);rect(x+60,340,60,80,'#ffe6a1',4);rect(x+170,340,60,80,i%2?'#ffe6a1':'#8d4a66',4)}
 rect(0,520,W,330,'#a8503f');g.strokeStyle='#8a3d33';g.lineWidth=4;for(let r=0;r<9;r++){g.beginPath();g.moveTo(0,520+r*37);g.lineTo(W,520+r*37);g.stroke();for(let i=0;i<24;i++){const x=i*84+(r%2)*42;g.beginPath();g.moveTo(x,520+r*37);g.lineTo(x,557+r*37);g.stroke()}}rect(-10,496,W+20,30,'#d8896c',0,5);
 g.fillStyle=grad(846,H,'#6a5a78','#4c3f5e');g.fillRect(0,846,W,H);g.fillStyle='#8a7a96';g.fillRect(0,846,W,16);
 // chalk goal
 g.setLineDash([26,7]);path([[90,846],[90,600],[420,600],[420,846]]);fs(null,13,'#fff');g.setLineDash([]);text('GOAL',255,650,50,'#ffffffcc',{w:800});
 const wall=T(.2),bin=T(.42),P=[[kt,[1120,880]],[wall,[1770,600]],[bin,[1500,820]],[cat,[930,440]],[shot,[700,870]],[shot+.45,[255,760]],[shot+.8,[255,875]],[99,[265,875]]];
 // bin
 const bh=Math.max(0,1-(t-bin)*2.5)*(t>bin?1:0);at(1520,900,1,()=>{path([[-62,-150],[62,-150],[50,0],[-50,0]],1);fs('#5c7a78',6);for(let i=-1;i<2;i++){path([[i*28,-130],[i*24,-16]]);fs(null,4,'#48625f')}at(0,-150,1,()=>rect(-72,-20,144,24,'#7b9b98',8,6),bh*-.6)},Math.sin(t*40)*.08*bh);
 // cat
 const ang=t>cat;at(930+(ang?Math.sin(t*50)*3:0),498,1.5,()=>{path([[30,-10],[70,-20,56,ang?-80:-34]]);fs(null,17);path([[30,-10],[70,-20,56,ang?-80:-34]]);fs(null,10,'#33304a');path([[-34,0],[-36,-50,0,-52],[38,-50,38,0]],1);fs('#33304a');path([[-34,-88],[-34,-52],[-20,-34,0,-34],[20,-34,34,-52],[34,-88],[14,-76],[-14,-76]],1);fs('#33304a');for(const x of[-14,14]){circ(x,-58,8,ang?'#ffde4a':'#b6e07a',2,ang?8:4);circ(x,-58,2.4,INK,0,6);if(ang){path([[x*1.8,-74],[x*.4,-65]]);fs(null,5)}}if(ang){path([[-8,-44],[0,-50,8,-44]]);fs(null,3,'#fff')}else{path([[-6,-45],[0,-42,6,-45]]);fs(null,3,'#fff')}});
 if(ang&&t<cat+1.3){const k=back((t-cat)*6);at(1090,385,k,()=>text('MRROW!',0,0,72,'#fff',{st:16}),.1)}
 // kid small
 const won=t>shot+.45,j=won?Math.abs(Math.sin((t-shot)*9))*44:0;
 shadow(1060,908,70);
 const kk=prog(t,kt-.36,kt+.4);person(1060,908-j,1.5,won?-1:1,C.KID6,won?{h1:[47,-24],h2:[-47,-28]}:kk>0&&kk<1?kickPose(kk):{},won?{mouth:'open',open:.9,up:1}:{mouth:t>wall?'o':'smile',up:t>wall?1:0,lx:t>cat?-1:.8,ly:-.4});
 let i=0;while(i<P.length-2&&t>P[i+1][0])i++;const[a,p]=P[i],[b,q]=P[i+1],u=prog(t,a,b),arc=[60,40,170,90,60,0,0][i]||0;const bx=lerp(p[0],q[0],u),by=lerp(p[1],q[1],u)-Math.sin(u*PI)*arc;shadow(bx,890,24);ball(bx,by,24,bx/30);
 for(const[tt,x,y]of[[wall,1770,600],[bin,1500,790],[cat,930,420],[shot+.45,255,760]]){const a=(t-tt)*5;if(a>0&&a<1)for(let n=0;n<8;n++){const an=n*PI/4;path([[x+Math.cos(an)*(30+60*a),y+Math.sin(an)*(30+60*a)],[x+Math.cos(an)*(55+90*a),y+Math.sin(an)*(55+90*a)]]);fs(null,9*(1-a)+1,'#fff')}}
},
park(t,s){const v=700,c=t*v;g.fillStyle=grad(0,650,'#58b9ee','#c9efff');g.fillRect(0,0,W,H);for(let i=0;i<5;i++){const x=((i*520-c*.08)%2600+2600)%2600-300,y=110+rnd(i)*170;circ(x,y,60,'#fff');circ(x+70,y+10,48,'#fff');circ(x-66,y+14,44,'#fff')}
 for(let i=0;i<16;i++){const x=((i*230-c*.35)%3680+3680)%3680-400;rect(x-12,450,24,230,'#6b4a3a');circ(x,400,110+rnd(i)*40,i%2?'#3c9c5c':'#2f8752');circ(x-30,370,60,'#58b56e88')}
 g.fillStyle='#4aa85a';g.fillRect(0,640,W,40);pitch(c,670);g.fillStyle='#fff';for(let i=0;i<10;i++){const x=((i*220-c)%2200+2200)%2200-100;rect(x,676,8,34,'#fff')}
 const gy=890,ph=t*2.5,LK={...KID,num:'10'};const D=[[1.05,'#1d1a22','short','#8d5a3c'],[2.6,'#b5622a','curly'],[4.3,'#e0b85a','short'],[5.7,'#1d1a22','short','#5f3b28'],[7.2,'#b5622a','curly'],[8.7,'#e0b85a','short']];
 const ky=D.reduce((a,d)=>a+Math.exp(-Math.pow((t-d[0])*4.2,2))*62,0),kid=()=>{shadow(840,gy+ky+4,80);person(840,gy+ky,1.65,1,LK,run(ph),{mouth:'grin',lx:.5,open:blink(t)});const bx=970+26*Math.sin(ph*4*PI);shadow(bx,gy+ky+3,26);ball(bx,gy+ky-20,23,t*12)};
 D.forEach(([dt,h,st,sk],i)=>{const x=880+(dt-t)*620;if(x<-300||x>2300)return;const past=t>dt-.02,f=prog(t,dt,dt+.35);shadow(x,gy-26,110);
  person(x,gy-30,2.45,past?-1:-1,{...RED(h,st,sk),num:''},past?{rot:-1.25*sm(f),hip:[0,-76],h1:[30,-40],h2:[-30,-30],f1:[30,-10*f],f2:[-20,0],el:-1}:{hip:[0,-68],f1:[30,0],f2:[-28,0],h1:[34,20],h2:[-34,20],el:-1},past?{mouth:'o',tiny:1,open:1.1,up:1}:{mouth:'pain',brow:1})});kid();
 tag('AGE 10',t)},
scoutwide(t,s){g.fillStyle=grad(0,650,'#8fa3b8','#dfe6ea');g.fillRect(0,0,W,H);for(let i=0;i<14;i++)circ(i*150+rnd(i)*50,560,120+rnd(i+3)*40,i%2?'#5d7f74':'#6b8f80');pitch(0,640);
 const p=t*2.2%1,ph=Math.floor(t*2.2)%2;cam(1+t*.03,960,560,()=>{shadow(640,905,100);const bh=Math.sin(p*PI)*170;const k=Math.max(0,1-Math.min(p,1-p)*5);person(640,900,2.1,1,KID,{hip:[0,-89],f1:ph?[14,0]:[24,-34*k],f2:ph?[24,-34*k]:[-12,0],h1:[26,22],h2:[-26,24],el:-1},{mouth:'smile',ly:-.6*Math.sin(p*PI),lx:.5});ball(712,810-bh,27,t*8);
  for(let i=0;i<3;i++){const x=1000+i*0;}
  shadow(1390,872,100);person(1390,866,2.15,-1,SCOUT,{h1:[32,14],h2:[-8,48],lean:.03,el:-1},{mouth:'flat',open:.7});at(1300,560,1,()=>{path([[-14,-24],[14,-24],[10,16],[-10,16]],1);fs('#fff',4);rect(-16,-30,32,9,'#8a5a34',3,3)});
  // fence
  g.strokeStyle='#3b4658';g.lineWidth=9;for(const y of[690,790])path([[-100,y],[2100,y]]),g.stroke();for(let i=0;i<12;i++){path([[i*190-60,670],[i*190-60,880]]);g.stroke()}
 });vign(.35);tag('AGE 14',t)},
scoutface(t,s){const d=s.marks.drop;g.fillStyle=grad(0,H,'#9db4c4','#5d7f74');g.fillRect(0,0,W,H);for(let i=0;i<9;i++)circ(i*260+rnd(i)*90,300+rnd(i+4)*300,120,i%2?'#7f9f94aa':'#b8cbd0aa');
 const k=sm(t/5);cam(1+k*.12,960,470,()=>{person(900,1500,5.6,1,SCOUT,{h1:[38,8-(t>d?4:0)],h2:[-14,48],el:-1},{talk:talk(s,'scout',t),mouth:'o',tiny:t>.35,open:t>.35?1.15:.7,up:t>.35?1:0,lx:.7});
  const f=Math.max(0,t-d),y=715+f*f*1900,cx=1205;at(cx,y,3.1,()=>{path([[-14,-24],[14,-24],[10,16],[-10,16]],1);fs('#fff',3);rect(-16,-30,32,9,'#8a5a34',3,2.5)},f*2.4);if(f>0)for(let i=0;i<9;i++)circ(cx+(rnd(i)-.5)*300*f*2,y-60-rnd(i+3)*170*f*2,9+rnd(i)*9,'#7a4a2a',3)});
 if(t<.35)speed(t,.2);vign(.3)},
papers(t,s){g.fillStyle='#24398f';g.fillRect(0,0,W,H);g.save();g.translate(960,540);g.rotate(t*.08);for(let i=0;i<16;i++){path([[0,0],[1500*Math.cos(i*PI/8),1500*Math.sin(i*PI/8)],[1500*Math.cos(i*PI/8+.2),1500*Math.sin(i*PI/8+.2)]],1);fs('#2d46ab',0)}g.restore();
 const w=s.marks.word,N=[[.15,-.16,620,470,'THE DAILY BOOT','16 AND SIGNED!',''],[w*.55,.13,1330,520,'SPORTS POST','WHO IS THIS KID?',''],[w-.35,-.035,960,500,'THE MORNING MATCH','WONDERKID',1]];
 N.forEach(([a,r,x,y,n,h,big])=>{if(t<a)return;const k=prog(t,a,a+.38),z=lerp(3.2,big?1.32:1.02,sm(k)),rr=r+(1-sm(k))*-6;g.globalAlpha=cl(k*3);at(x,y,z,()=>{g.shadowColor='#0008';g.shadowBlur=30;rect(-330,-300,660,600,'#f4ecd8',4);g.shadowBlur=0;text(n,0,-262,34,INK,{f:'Liberation Serif',w:700,ls:5});g.fillStyle=INK;g.fillRect(-306,-236,612,4);text(h,0,-180,big?92:58,INK,{ls:big?-1:0});g.fillRect(-306,-126,612,3);
  rect(-306,-110,380,330,'#c9d6e6',0,3);g.save();g.beginPath();g.rect(-305,-109,378,328);g.clip();g.fillStyle='#2f9a4c';g.fillRect(-306,110,380,120);if(big)person(-120,205,1.45,1,KID,{h1:[47,-24],h2:[-47,-28],el:-1},{mouth:'open',up:1});else if(r<0)person(-120,320,2,1,KID,{h1:[20,20],h2:[-10,46]},{mouth:'grin'});else person(-125,190,1.35,1,KID,run(.2),{mouth:'open',brow:.6});g.restore();
  for(let i=0;i<13;i++)rect(94,-108+i*25,i%5==4?130:210,10,'#1b163055',4);for(let i=0;i<2;i++)rect(-306,238+i*24,610-i*140,10,'#1b163055',4)},rr);g.globalAlpha=1});
 flash(.5-(t-N[2][0]-.36)*3*(t>N[2][0]+.36)-(t<N[2][0]+.36));vign(.4)},
stats(t,s){const L=s.lines[0];g.fillStyle='#ffc928';g.fillRect(0,0,W,H);g.save();g.translate(620,640);g.rotate(-t*.1);for(let i=0;i<18;i++){const a=i*PI/9;path([[0,0],[1900*Math.cos(a),1900*Math.sin(a)],[1900*Math.cos(a+.17),1900*Math.sin(a+.17)]],1);fs('#ffb400',0)}g.restore();
 for(let i=0;i<60;i++){const x=rnd(i)*W,y=(rnd(i+50)*H+t*(180+rnd(i+9)*240))%(H+60)-30;at(x,y,1,()=>rect(-9,-5,18,10,['#d8344a','#24398f','#fff','#5ec1b0'][i%4],2),t*4+i)}
 const j=Math.abs(Math.sin(t*5.2))*50;shadow(560,985,190);person(560,980-j,3.7,1,KID,{hip:[0,-89],h1:[47,-24],h2:[-47,-28],f1:[18,-j*.1],f2:[-18,-j*.15],el:-1},{mouth:'open',up:1,open:blink(t)});
 const row=(a,n,l,y)=>{if(t<a)return;const k=back((t-a)*4);at(1330,y,k,()=>{rect(-400,-125,800,250,'#24398f',34,10);text(Math.round(n*sm((t-a)*2.2)),-225,6,190,'#ffc928');text(l,130,6,88,'#fff')},-.03)};row(L.t+.02,12,'GAMES',300);row(L.t+L.d*.5,15,'GOALS',620);vign(.2)},
final(t,s){const m=s.marks.dribble,l=s.lines[1],d1=m+l.d*.13,d2=m+l.d*.38;const def=(dt,h,st,sk)=>gy=>{const x=880+(dt-t)*900;if(x<-400||x>2400)return;const f=prog(t,dt-.25,dt+.1);shadow(x,gy-30,130);person(x,gy-34,2.45,-1,RED(h,st,sk),{hip:[-14*f,lerp(-72,-26,sm(f))],lean:-.75*f,f1:[lerp(28,78,f),-4],a1:-.7*f,f2:[lerp(-26,34,f),-2],h1:[-30,22],h2:[-38,24],el:-1},{mouth:'pain',brow:1})};
 const hop=[d1,d2].reduce((a,d)=>a+Math.exp(-Math.pow((t-d)*5.5,2))*70,0);
 const zz=1.07+.1*sm(prog(t,m-.3,m+.3));cam(zz,930,590,()=>{const v=1150,c=t*v,ph=t*2.6,gy=905;stadium(c,t);def(d1,'#1d1a22','short')(gy);def(d2,'#b5622a','curly')(gy);
  const gx=1560+(s.end-s.start-t)*950;if(gx<2600){goal(gx,gy-20,2);person(gx-90,gy-24,2.4,-1,C.MILO,{hip:[0,-66],f1:[30,0],f2:[-30,0],h1:[46,4],h2:[-46,4],el:-1},{mouth:'o',brow:.6,up:.5})}shadow(840,gy+4,100);person(840,gy-hop,2.3,1,KID,run(ph),{mouth:'open',brow:.7,lx:.6});const bx=1010+34*Math.sin(ph*4*PI);shadow(bx,gy+4,32);ball(bx,gy-27-hop*.8,29,t*13)},Math.sin(t*3)*.008);speed(t,.28);vign(.45);
 // score bug
 rect(70,60,470,78,'#101a4d',12);rect(70,60,120,78,'#ffc928',12);text("90'",130,101,42,INK);text('UTD 1 - 1 RED',365,101,40,'#fff',{w:800})},
eyes(t,s){const k=sm(t/2.4);g.fillStyle=grad(0,H,'#0b0f36','#2a3590');g.fillRect(0,0,W,H);for(let i=0;i<26;i++)glow(((rnd(i)*2300-t*60)%2300+2300)%2300-150,rnd(i+30)*H,50+rnd(i+5)*70,['#ffc92877','#ffffff66','#6f86ff77'][i%3],.8);
 cam(1+k*.13,960,540,()=>at(900+Math.sin(t*5)*6,560+Math.cos(t*6)*9,11.5,()=>head(KID,{mouth:'smile',brow:.5,lx:.9,open:1.05,talk:0}),.03));
 // letterbox
 g.fillStyle='#000';g.fillRect(0,0,W,120);g.fillRect(0,H-120,W,120);vign(.5)},
tackle(t,s){const h=s.marks.hit,k=prog(t,0,h);cam(1.15+k*.35,960+k*60,540+k*130,()=>{stadium(6000+t*120,0,{still:1});g.fillStyle='rgba(8,8,50,.35)';g.fillRect(0,0,W,H);const gy=905;goal(1760-t*30,gy-20,2);
  const kq=lerp(.5,.8,k),p=kickPose(kq);p.h1=[-34,14];p.h2=[36,8];shadow(900,gy+4,110);person(900,gy,2.3,1,KID,p,{mouth:'grin',brow:.5,lx:.8});const bx=1070+k*230;shadow(bx,gy+4,32);ball(bx,gy-27,29,t*2);
  const x=lerp(120,760,Math.pow(k,1.2));shadow(x,gy+14,170,.35);person(x,gy+14,2.35,1,BRICK,{hip:[-14,-24],lean:-.95,f1:[82,-4],a1:-.7,f2:[36,-2],h1:[-32,20],h2:[-40,16],el:-1},{mouth:'pain',brow:1.2});for(let i=0;i<12;i++)circ(x-60-rnd(i)*190,gy-rnd(i+8)*60*(.4+k),5+rnd(i)*9,i%2?'#2f9a4c':'#7a5a3a')});
 vign(.7,'60,0,20');g.fillStyle='#000';g.fillRect(0,0,W,120);g.fillRect(0,H-120,W,120);if(t>=h)flash(1)},
black(t){g.fillStyle='#000';g.fillRect(0,0,W,H);flash(.9-t*9);if(t>.04&&t<.5){g.save();g.globalAlpha=1-t*2;g.translate(960,540);for(let i=0;i<7;i++){let a=i*.9+.4,x=0,y=0;const p=[[0,0]];for(let j=0;j<5;j++){x+=Math.cos(a+(rnd(i*9+j)-.5)*1.3)*170;y+=Math.sin(a+(rnd(i*9+j)-.5)*1.3)*130;p.push([x,y])}path(p);fs(null,9,'#fff')}g.restore()}},
roll(t){const k=1-Math.pow(1-t/3.4,2);g.fillStyle=grad(0,430,'#070a26','#232d78');g.fillRect(0,0,W,H);for(let i=0;i<40;i++)glow(rnd(i)*W,rnd(i+60)*380,20+rnd(i)*50,['#ffc92855','#ffffff44','#d8344a44'][i%3],1);
 g.fillStyle=grad(430,H,'#2a8a45','#145c2e');g.fillRect(0,430,W,H);for(let i=0;i<200;i++){const y=440+rnd(i)*620,s=(y-400)/500;path([[rnd(i+300)*W,y],[rnd(i+300)*W+6*s,y-26*s]]);fs(null,4*s,'#3fa75c')}
 path([[1440,430],[1540,430],[1920,1080],[1650,1080]],1);fs('#f4f7ff',0);rect(1452,-20,62,470,'#fff',0,8);g.strokeStyle='#ffffff55';g.lineWidth=4;for(let i=0;i<9;i++){path([[1540+i*55,0],[1560+i*55,430]]);g.stroke()}for(let i=0;i<8;i++){path([[1520,i*60],[1920,i*60+20]]);g.stroke()}
 const x=lerp(180,1440,k),r=120;shadow(x,832,130,.45);ball(x,725,r,x/r);vign(.7);flash(1-t*2,'#000');flash((t-2.45)*9,'#000')},
quiet(t,s){const z=1.55-.5*sm(t/8);cam(z,960,540+230*(z-1),()=>{stadium(3000,0,{still:1});g.fillStyle='rgba(8,10,60,.45)';g.fillRect(0,0,W,H);glow(960,800,640,'#dfe8ff66',.8);const gy=800;
  [[330,MATE('#17131a','short'),1],[1560,RED('#b5622a','curly'),-1],[1770,MATE('#5a3a22','short','#edc09c'),-1],[130,RED('#1d1a22','short'),1]].forEach(([x,L,d],i)=>{shadow(x,gy-28,70);person(x,gy-30,1.75,d,L,i%2?{h1:[26,-4],h2:[-20,40],ht:.1,el:-1}:{ht:.16,h1:[12,45]},{mouth:i%2?'o':'sad',brow:-.8,open:.8,ly:.6})});
  shadow(850,gy+78,240,.4);person(1080,gy+34,2.1,1,KID,{rot:-PI/2,hip:[0,-86],f1:[34,-30],f2:[2,0],h1:[30,36],h2:[20,42],ht:.1},{mouth:'pain',open:.09,brow:-1.1});
  const med=C.MEDIC;shadow(1240,gy+40,90);person(1240,gy+40,2,-1,med,{hip:[0,-42],lean:.35,f1:[24,0],f2:[-34,0],h1:[34,34],h2:[30,38]},{mouth:'flat',brow:-.6,ly:.7});rect(1340,gy-30,120,76,'#fff',10,6);rect(1390,gy-16,20,48,'#d8344a');rect(1376,gy-2,48,20,'#d8344a')});
 vign(.75);flash(1-t*1.1,'#000');flash((t-(s.end-s.start-.6))*1.7,'#000')},
night(t,s){cam(1.12-t*.012,960,540,()=>{room(t,1);at(1420,330,1,()=>{path([[-20,-96],[0,-120,14,-92]]);fs(null,6,'#aab');path([[-60,-80],[-112,-40],[-88,0],[-66,-16],[-66,120],[66,120],[66,-16],[88,0],[112,-40],[60,-80],[0,-52,-60,-80]],1);fs('#ffc928',7);text('10',0,30,110,'#24398f')});
  at(1420,912,2.4,()=>{path([[-34,-20],[-14,-24,-8,-12],[14,-10,16,8],[-34,8]],1);fs('#ff5a3c',4);path([[8,-14],[26,-18,32,-8],[54,-6,54,10],[8,10]],1);fs('#ff5a3c',4)});bedKid(t,{mouth:'sad',brow:-1,open:.75*blink(t),lx:.9,ly:.1,tear:t>2.2?(t-2.2)*.45:0})});
 g.save();g.globalCompositeOperation='multiply';g.fillStyle='#5a6cc4';g.fillRect(0,0,W,H);g.restore();path([[700,190],[960,190],[1300,1080],[820,1080]],1);fs('rgba(190,215,255,.13)',0);vign(.75);flash(1-t*1.5,'#000')},
ask(t,s){g.fillStyle=grad(0,H,'#1b2560','#33449a');g.fillRect(0,0,W,H);rect(150,90,430,500,'#0d1238',10,10);circ(420,230,60,'#f6f2d0');glow(420,230,260,'#f6f2d088');rect(0,700,1250,500,'#dfe6ff',90,10);
 cam(1.02+t*.03,960,540,()=>person(800,1530,5.8,1,{...KID,kit:'#8fd0d8',num:'',kit2:'#8fd0d8'},{h1:[10,46],h2:[-10,46],lean:-.1},{talk:talk(s,'k',t),mouth:'flat',brow:-.9,up:.6,open:1.05*blink(t+1),lx:1,ly:-.2}));
 g.save();g.globalCompositeOperation='multiply';g.fillStyle='#93a2ea';g.fillRect(0,0,W,H);g.restore();vign(.6)},
door(t,s){g.fillStyle='#141b4c';g.fillRect(0,0,W,H);rect(560,40,800,1100,'#ffe7ae',6,16);glow(960,540,900,'#ffe7aeaa',.6);const k=sm(prog(t,0,.45));cam(1+t*.03,960,500,()=>person(960,1290,4.7,k<.5?1:-1,DOC,{h1:[10,46],h2:[-10,46]},{talk:talk(s,'doc',t),mouth:'flat',brow:-.7,up:.8,open:blink(t+.6),lx:.4}));g.save();g.globalCompositeOperation='multiply';g.fillStyle='#c3b4d8';g.fillRect(0,0,W,H);g.restore();vign(.65)},
shock(t){const z=1+Math.pow(t/1.5,2)*.55;g.fillStyle=grad(0,H,'#141b4c','#33449a');g.fillRect(0,0,W,H);cam(z,960,500,()=>at(930,560,9.5,()=>head(KID,{mouth:'o',tiny:t>.3,open:t>.3?1.15:.9,up:t>.3?1.2:0,brow:-.8,lx:.7})));g.save();g.globalCompositeOperation='multiply';g.fillStyle='#93a2ea';g.fillRect(0,0,W,H);g.restore();vign(.7);if(t>1.42)flash(1,'#000')},
title(t){g.fillStyle='#0a0c24';g.fillRect(0,0,W,H);glow(960,470,900,'#24398fff',.8*sm(t));const k=back(t*2.6),z=1+t*.012;cam(z,960,540,()=>{
 at(960,400,k,()=>{text('WONDERKID',0,0,236,'#ffc928',{st:34,sc:'#000',ls:-4});g.save();g.strokeStyle='#0a0c24';const c=prog(t,.55,.75);if(c>0){path([[60,-130],[88,-60],[52,-18],[96,34],[66,130]].slice(0,2+Math.floor(c*3)));fs(null,13,'#0a0c24')}g.restore()});
 g.globalAlpha=sm((t-.9)*3);text('EPISODE 1: THE BREAK',960,590,76,'#fff',{w:800,ls:3});g.globalAlpha=sm((t-2)*3);rect(560,720,800,112,'#d8344a',56);text('DID IT GO IN? → EPISODE 2',960,778,46,'#fff',{w:800});g.globalAlpha=1});flash((t-4.1)*2.2,'#000')}
};
function tag(s,t){const k=back(t*3.2)*(t<2.6?1:1-sm((t-2.6)*4));if(k<=0.01)return;at(70,110,k,()=>{g.font='900 74px Inter';const w=g.measureText(s).width+70;path([[0,-58],[w,-66],[w-10,58],[6,62]],1);fs('#ffc928',8);text(s,w/2-2,0,74,INK)},-.03)}
function room(t,n){g.fillStyle=grad(0,820,'#cfe9ec','#e9f6f4');g.fillRect(-60,-60,W+120,900);g.fillStyle='#a9cfd4';g.fillRect(-60,640,W+120,18);g.fillStyle=grad(820,H,'#b9c7d4','#93a4b8');g.fillRect(-60,820,W+120,400);g.fillStyle='#7f93a8';g.fillRect(-60,812,W+120,12);
 rect(690,150,330,360,n?'#10174a':'#9bdcff',6);if(n){circ(900,250,44,'#f6f2d0');for(let i=0;i<14;i++)circ(705+rnd(i)*300,165+rnd(i+9)*300,2.5,'#fff')}else{circ(800,300,40,'#fff');circ(850,310,50,'#fff');circ(760,315,32,'#fff')}g.beginPath();g.roundRect(690,150,330,360,6);fs(null,16,'#fff');path([[855,150],[855,510]]);fs(null,10,'#fff')}
function xray(t){at(1180,330,1,()=>{rect(-110,-190,220,380,'#1c2b4a',10,8);glow(0,0,190,'#8fd0ff77');for(const[x,w]of[[-18,30],[32,14]]){path([[x,-150],[x,-14]]);fs(null,w,'#dff2ff');at(x+7,14,1,()=>{path([[0,0],[2,136]]);fs(null,w,'#dff2ff')},.07)}path([[-46,-8],[-24,6],[-8,-8],[10,8],[48,-4]]);fs(null,7,'#1c2b4a');g.globalAlpha=.5+.5*Math.sin(t*5);g.beginPath();g.ellipse(4,0,70,42,0,0,7);fs(null,6,'#ff4d5e');g.globalAlpha=1})}
function bedKid(t,e){const b=Math.sin(t*1.8)*2;rect(120,470,34,440,'#8fa3b8',10,6);rect(1040,640,30,270,'#8fa3b8',10,6);rect(150,760,900,86,'#fff',20,6);rect(150,830,900,34,'#8fa3b8',8,6);circ(190,925,20,'#444',5);circ(1010,925,20,'#444',5);
 at(262,640,1,()=>rect(-105,-140,190,270,'#fff',50,6),-.18);
 // sling
 path([[900,60],[900,560]]);fs(null,6,'#6f8296');path([[640,60],[1100,60]]);fs(null,16,'#6f8296');
 person(410,770,2.35,1,{...KID,kit:'#8fd0d8',kit2:'#8fd0d8',num:''},{noleg:1,f2:null,hip:[0,-4],lean:-.22,h1:[34,36+b*.3],h2:[26,42]},e);
 path([[400,850],[380,770,470,752],[640,720,760,770],[900,790,1010,800],[1050,810,1052,850]],1);fs('#7fb7e8',6);path([[520,800],[640,770,740,800]]);fs(null,5,'#5f97ca');
 // cast leg
 limb([[540,752],[690,690]],62,'#7fb7e8');limb([[690,690],[930,600]],64,'#fdfdf6');limb([[930,600],[952,545]],52,'#fdfdf6');circ(966,520,13,SK,4);circ(948,512,11,SK,4);path([[860,600],[900,555],[925,640]]);fs(null,7,'#6f8296');for(let i=0;i<3;i++){path([[740+i*55,640-i*20],[762+i*55,692-i*20]]);fs(null,4,'#d5d8d0')}
}
