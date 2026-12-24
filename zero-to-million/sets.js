// Locations and close-up inserts. Audience/camera is always on the +z side.
import * as T from 'three';
import {Batch,sign,rng,canvasTex,crown,openBox,drawFace,LOOK} from './actors.js';
const lit=(b,x,y,z,w,h,r,night)=>b.box(w,h,.08,r()<.5?0xffe6a0:0x8fb8dc,x,y,z);
function building(b,x,z,w,h,c,r){b.box(w,h,4,c,x,h/2,z-2).box(w+.2,.3,4.2,0xe9dcc3,x,h,z-2).box(w,.12,.1,0x000000+0x5a2a20,x,3.3,z+.03);
  for(let y=4.4;y<h-1;y+=1.7)for(let i=0;i<Math.floor(w/1.4);i++){const X=x-w/2+.95+i*1.4;b.box(.92,1.15,.1,0xf1e6d2,X,y,z+.02);lit(b,X,y,z+.05,.72,.95,r)}
  b.box(w*.34,1.7,.1,0x9fd0ea,x-w*.25,1.35,z+.03).box(w*.34,1.7,.1,0x9fd0ea,x+w*.25,1.35,z+.03).box(.95,2.2,.12,0x51301c,x,1.1,z+.05);
  for(let i=0;i<Math.floor(w/.5);i++)b.box(.5,.07,.9,i%2?0xffffff:0xc1121f,x-w/2+.25+i*.5,2.45,z+.45,.4)}
export const SETS={
 street(){const g=new T.Group(),b=new Batch(),r=rng(11);
  b.box(70,.2,8,0xbfb8ad,0,-.1,3.2).box(70,.16,5.4,0x4a4d57,0,-.14,-3.6).box(70,.2,8,0xb3aca1,0,-.1,-10.2).box(70,.24,.22,0xded8cc,0,-.08,-.86);
  for(let i=-16;i<17;i++){b.box(.03,.01,8,0x9b9489,i*2,.005,3.2);b.box(1.1,.01,.14,0xf5d565,i*2.2,-.05,-3.6)}for(let z=1;z<7;z+=2)b.box(70,.01,.03,0x9b9489,0,.005,z);
  const N=[['BRICKWELL\nBANK',0xb5533c,13],['BRICKWELL BURGERS',0xd9763f,9],['BRICKWELL BRICKS',0x9e3f2d,11],['BRICKWELL TOYS',0xc26a4e,8.5],['BRICKWELL SHOES',0xa94a34,12],['BRICKWELL HATS',0xcf8a58,10],['BRICKWELL AIR',0x94402f,14]];
  N.forEach(([n,c,h],i)=>{const x=(i-3)*6.4;building(b,x,-7.6,6.1,h,c,r);g.add(sign(n.replace('\n',' '),4.9,.74,'#8d1420','#ffe9b8',x,3.02,-7.3,{border:'#ffc52e'}))});
  for(let i=0;i<14;i++)b.box(5,14+r()*14,4,[0x8794ab,0x76849c,0x98a3b8][i%3],-34+i*5.2,8,-20-r()*5);
  g.add(sign('BRICKWELL',1.5,.24,'#bfb8ad','#8f877a',1.4,.012,2.2,{rx:-1.5708}),sign('BRICKWELL',1.5,.24,'#bfb8ad','#8f877a',-3.4,.012,3.2,{rx:-1.5708}));
  for(const x of[-9.5,9.8])b.cyl(.14,.18,2,0x6b4a2f,x,1,-6.4).sph(.95,0x4f9d57,x,2.6,-6.4).sph(.7,0x5fb069,x+.4,3.2,-6.3);
  g.add(b.mesh());return g},
 alley(){const g=new T.Group(),b=new Batch(),r=rng(5);b.box(40,.2,24,0x8e8a86,0,-.1,2);
  const wall=(w,x,z,ry)=>{for(let y=0;y<16;y++)for(let i=0;i<Math.ceil(w/.9);i++){const u=-w/2+i*.9+(y%2)*.45;b.box(.86,.41,.2,[0xa8513b,0xb35b43,0x9c4934,0xbb664d][Math.floor(r()*4)],x+Math.cos(ry)*u,.22+y*.45,z-Math.sin(ry)*u,0,ry,0)}b.box(w+1,7.4,.1,0x6e6157,x-Math.sin(ry)*.08,3.6,z-Math.cos(ry)*.08,0,ry,0)};
  wall(14,0,-4.6,0);wall(7,-6.8,-1.4,1.35);wall(7,6.8,-1.4,-1.35);
  for(const[x,y]of[[-4,4.6],[4,4.6],[0,5.4]])b.box(1.3,1.5,.12,0xf1e6d2,x,y,-4.45).box(1.05,1.25,.14,0xffe6a0,x,y,-4.42);
  b.box(2.8,.08,.8,0x34383f,4,3.7,-4.1).box(.06,.8,.06,0x34383f,2.7,4.1,-3.75).box(.06,.8,.06,0x34383f,5.3,4.1,-3.75).box(2.8,.05,.05,0x34383f,4,4.5,-3.75);
  const C=[0xff5d5d,0xffd21f,0x4dd06a,0x35b6ff];for(let i=0;i<24;i++){const x=-6+i*.52;b.box(.2,.28,.02,C[i%4],x,4.3-Math.sin(i/23*3.14)*.7,-2.2,0,0,.78)}
  g.add(b.mesh());return g},
 shop(){const g=new T.Group(),b=new Batch(),r=rng(8);for(let i=0;i<20;i++)b.box(.98,.1,14,i%2?0x7d5431:0x744c2b,-9.5+i,-.05,1);b.box(20,7,.2,0x4d6b57,0,3.5,-3.6).box(20,1.2,.24,0x5b3a22,0,.6,-3.58).box(.2,7,12,0x46614f,-7.5,3.5,1).box(.2,7,12,0x46614f,7.5,3.5,1);
  const hands=[];for(let i=0;i<34;i++){const x=-6.6+(i%12)*1.2+r()*.3,y=1.75+Math.floor(i/12)*1.35+r()*.25,s=.3+r()*.22,c=[0xcaa23a,0x8a4b20,0xd8d8d8,0xa33b2a][i%4];
   if(i%3===1)b.rbox(s*2.3,s*2.7,.14,c,x,y,-3.42);else b.cyl(s*1.2,s*1.2,.14,c,x,y,-3.42,1.57);b.cyl(s,s,.16,0xfff8e6,x,y,-3.4,1.57);const a=r()*6.28,q=r()*6.28;b.box(.05,s*.8,.02,0x222222,x+Math.sin(-a)*s*.35,y+Math.cos(a)*s*.35,-3.3,0,0,a).box(.06,s*.55,.02,0x222222,x+Math.sin(-q)*s*.25,y+Math.cos(q)*s*.25,-3.3,0,0,q)}
  const pend=[];for(const x of[-5.4,5.2]){b.rbox(1,3.6,.7,0x6b3a1c,x,1.8,-3,.05).cyl(.36,.36,.1,0xfff8e6,x,3.05,-2.62,1.57).box(.05,.3,.03,0x222222,x,3.15,-2.55).box(.7,1.7,.04,0x2b1509,x,1.4,-2.64);const p=new T.Group();p.position.set(x,2.15,-2.55);p.add(new Batch().box(.04,1,.03,0xcaa23a,0,-.5,0).cyl(.17,.17,.05,0xffc52e,0,-1,0,1.57).mesh());g.add(p);pend.push(p)}
  b.rbox(3.2,1,.8,0x8a5a33,3.6,.5,-1.9,.04).rbox(3.4,.1,1,0xa8713f,3.6,1.04,-1.9,.03).cyl(.2,.26,.3,0xfff8e6,3,1.2,-1.9).box(.3,.4,.2,0xcaa23a,4.2,1.3,-1.9);
  g.add(b.mesh(),sign("TOCK'S CLOCKS",3,.55,'#3b2414','#ffc52e',0,5.35,-3.4,{border:'#caa23a'}));const l=new T.PointLight(0xffb765,38,16,1.4);l.position.set(0,4.6,2.2);g.add(l);g.userData.tick=(t,o)=>pend.forEach((p,i)=>p.rotation.z=o.stopped?.12:Math.sin(t*3+i)*.3);return g},
 office(){const g=new T.Group(),b=new Batch(),r=rng(3);b.box(24,.1,16,0x2a2530,0,-.05,1).box(5,.03,10,0x8d1420,0,.02,1).box(5.3,.02,10.3,0xffc52e,0,.012,1);b.box(4,8,.4,0x3a2f3c,-8.5,4,-4).box(4,8,.4,0x3a2f3c,8.5,4,-4);for(const x of[-6.5,-3.2,0,3.2,6.5])b.box(.16,8,.2,0x17131c,x,4,-4);b.box(14,.16,.2,0x17131c,0,.4,-4).box(14,.16,.2,0x17131c,0,4,-4);
  b.rbox(4.6,1,1.4,0x4b2a18,0,.5,-2.6,.05).rbox(4.9,.12,1.6,0x66391f,0,1.05,-2.6,.03).rbox(1.2,2.2,.3,0x7a1420,0,1.7,-3.6,.1).cyl(.1,.2,.5,0xffc52e,1.6,1.35,-2.5).rbox(.5,.16,.3,0x111111,-1.5,1.2,-2.5);
  for(let i=0;i<26;i++){const h=3+r()*8,x=-26+i*2.1,z=-14-r()*8;b.box(1.9,h,1.9,0x141a2c,x,h/2-3,z)}g.add(b.mesh());
  const p=[];for(let i=0;i<420;i++)p.push(-26+r()*52,-3+r()*7,-12.8-r()*3);const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(p,3));g.add(new T.Points(pg,new T.PointsMaterial({color:0xffd58a,size:.17})));
  g.add(sign('BRICKWELL',4.4,.7,'#17131c','#ffc52e',0,5.1,-3.8,{glow:1}));for(const x of[-5.5,5.5]){const l=new T.PointLight(0xffa04a,30,14,1.5);l.position.set(x,3.5,1.5);g.add(l)}return g},
 lawn(o){const g=new T.Group(),b=new Batch(),r=rng(21);b.box(80,.2,30,0x5cb85a,0,-.1,-8).box(80,.2,8,0xbfb8ad,0,-.1,7).box(80,.26,.3,0xe8e2d5,0,-.07,3);for(let i=0;i<14;i++)b.box(80,.01,1,i%2?0x55ae53:0x64c262,0,.005,2.4-i);
  b.box(20,7,5,0xf4ead6,0,3.5,-17).box(21,.5,6,0xd9c9a6,0,7.1,-17);for(let i=0;i<8;i++)b.cyl(.35,.35,6,0xffffff,-8.7+i*2.5,3,-14.2).box(1.1,1.8,.1,0x86b7d8,-7.5+i*2.15,4.4,-14.45);b.geo(new T.CylinderGeometry(0,5,2.6,4),0xb5533c,0,8.5,-16,0,.785,0);
  for(const x of[-11,-8.6,8.6,11])b.sph(1,0x3d8b48,x,1,-6).box(.3,1,.3,0x6b4a2f,x,.4,-6);
  b.cyl(1.6,1.8,.5,0xd8d8d8,-6,.25,-5).cyl(1.45,1.45,.06,0x6fc6f0,-6,.52,-5).cyl(.2,.3,1.4,0xd8d8d8,-6,.9,-5);
  const cx=o.curb?-.5:1.5,cz=o.curb?-1.9:-5.2,lv=o.curb?5:9;for(let y=0;y<lv;y++){const n=lv-y+(o.curb?4:0);for(let i=0;i<n;i++)for(let k=0;k<Math.min(3,lv-y);k++){const s=.82+r()*.22;b.box(s,s*.8,s,[0xc9935a,0xa87542,0xd7a56c,0xb98350][Math.floor(r()*4)],cx+(i-(n-1)/2)*.98,.38+y*.78,cz+(k-1)*.95+r()*.12,0,r()*.5-.25,0);if(!o.curb&&y>lv-3)b.rbox(1,.14,1,0xffffff,cx+(i-(n-1)/2)*.98,.8+y*.78,cz+(k-1)*.95)}}
  g.add(b.mesh());if(o.curb)g.add(sign('GARBAGE',1.9,.5,'#fff','#c1121f',-.5,2.4,-.35));return g},
 square(){const g=new T.Group(),b=new Batch(),r=rng(31);for(let i=0;i<20;i++)for(let k=0;k<11;k++)b.box(1.96,.1,1.96,(i+k)%2?0xd9cfbd:0xc9bda8,-19+i*2,-.05,-13+k*2);
  for(let i=0;i<8;i++){if(i===3||i===4)continue;const x=-22+i*6.3;building(b,x,-11,6,8+r()*4,[0xb5533c,0xc26a4e,0x9e3f2d][i%3],r)}
  b.box(4.4,12,3.4,0xd8c7a3,0,6,-9.4).box(4.9,.4,3.9,0xb39b70,0,12,-9.4).geo(new T.ConeGeometry(3.4,3.6,4),0x2f6f68,0,14,-9.4,0,.785,0).box(1.6,3,.1,0x51301c,0,1.5,-7.68).cyl(1.75,1.75,.2,0xb39b70,0,8.6,-7.66,1.57).cyl(1.55,1.55,.24,0xfff8e6,0,8.6,-7.64,1.57,0,0,32);
  for(let i=0;i<12;i++){const a=i/12*6.283;b.box(.1,.26,.04,0x222222,Math.sin(a)*1.3,8.6+Math.cos(a)*1.3,-7.5,0,0,-a)}
  const st=0xa9adb0,z=-3.6;b.rbox(1.9,.35,1.7,0x8d9194,0,.17,z,.03).rbox(1.5,.8,1.3,0x9b9fa2,0,.72,z,.03).rbox(.8,1.1,.6,st,0,1.65,z,.1).rbox(.75,.8,.46,st,0,2.5,z,.09).rbox(.62,.62,.58,st,0,3.22,z,.1).rbox(.72,.3,.68,0x9a9ea1,0,3.5,z-.04,.08).rbox(.2,.7,.24,st,-.46,2.45,z,.06).rbox(.2,.24,.75,st,.42,2.5,z+.42,.06).rbox(.46,.08,.42,st,.42,2.42,z+.86,.03);
  g.add(sign('OUR FOUNDER',1.2,.26,'#7d8184','#f0f0f0',0,.78,z+.67));
  const C=[0xff5d5d,0xffd21f,0x4dd06a,0x35b6ff];for(let i=0;i<52;i++){const x=-15+i*.58;b.box(.26,.36,.02,C[i%4],x,5.4-Math.abs(Math.sin(i/51*9.42))*1.1,-5.5,0,0,.78)}
  g.add(b.mesh());const cr=crown('gold');cr.position.set(.42,2.47,z+.86);cr.scale.setScalar(1.2);g.add(cr);
  const hd=[1,.68].map((l,i)=>{const p=new T.Group();p.position.set(0,8.6,-7.46);p.add(new Batch().box(i?.14:.09,l*1.1,.03,0x7a1420,0,l*.5,0).mesh());g.add(p);return p});
  g.userData.tick=(t,o)=>{cr.visible=!!o.placed;hd[0].rotation.z=o.placed?-t*.5:-2.2;hd[1].rotation.z=o.placed?-t*.05-1:-1};return g},
 insert(o){const g=new T.Group(),k=o.prop;
  if(k==='boxcrown'){const b=openBox(new Batch(),2.6);g.add(b.mesh());const c=crown('gold');c.scale.setScalar(2.1);c.position.set(0,.1,0);g.add(c);const l=new T.PointLight(0xffd070,7,6,1.4);l.position.set(0,1.1,.3);g.add(l);g.userData.tick=t=>{c.rotation.y=Math.sin(t*.5)*.35;c.rotation.z=.12};g.userData.cam=[0,6.6,2.7,0,.2,.1];g.userData.to=[0,4.6,1.9,0,.2,.05];g.userData.sp=[0,.6,0]}
  if(k==='map'){const t=canvasTex(1600,1000,(c,W,H)=>{c.fillStyle='#f3e4bf';c.fillRect(0,0,W,H);const r=rng(9);let x=40;while(x<W-60){const w=90+r()*90;let y=110;while(y<H-60){const h=60+r()*80;if(!(x<990&&x+w>930&&y<640&&y+h>470)){c.fillStyle=['#d62839','#c9202f','#e0404f'][Math.floor(r()*3)];c.fillRect(x,y,Math.min(w,W-40-x),Math.min(h,H-40-y))}else{c.fillStyle='#d62839';c.fillRect(x,y,Math.max(0,930-x),h);c.fillRect(990,y,Math.max(0,x+w-990),h)}y+=h+14}x+=w+16}
     c.fillStyle='#f3e4bf';c.fillRect(925,470,70,180);c.fillStyle='#25b35f';c.fillRect(948,480,24,160);c.fillStyle='#4a2c12';c.font='900 58px Inter';c.fillText("WHO OWNS WHAT  (by Pip)",44,80);c.font='900 34px Inter'});
   const m=new T.Mesh(new T.PlaneGeometry(6.4,4),new T.MeshBasicMaterial({map:t}));m.position.y=2;g.add(m);const q=new T.Mesh(new T.TorusGeometry(.5,.05,8,40),new T.MeshBasicMaterial({color:0x118844}));q.position.set(.64,1.76,.05);g.add(q);g.userData.tick=(t,o,f)=>{q.visible=f>.42;q.scale.setScalar(1+Math.sin(t*6)*.12)};g.userData.cam=[0,2,5.2,0,2,0];g.userData.to=[.64,1.8,2.6,.64,1.8,0]}
  if(k==='clock'){const b=new Batch().box(9,9,.4,0xd8c7a3,0,2,-.4).cyl(2.3,2.3,.3,0xb39b70,0,2,-.2,1.57,0,0,40).cyl(2.05,2.05,.34,0xfff8e6,0,2,-.18,1.57,0,0,40);for(let i=0;i<12;i++){const a=i/12*6.283;b.box(.12,.34,.05,0x222222,Math.sin(a)*1.72,2+Math.cos(a)*1.72,.02,0,0,-a)}g.add(b.mesh());const h=[1.5,1].map((l,i)=>{const p=new T.Group();p.position.set(0,2,.08+i*.05);p.add(new Batch().box(i?.18:.12,l,.04,0x7a1420,0,l*.42,0).cyl(.14,.14,.06,0xcaa23a,0,0,0,1.57).mesh());g.add(p);return p});g.userData.tick=(t,o,f,s)=>{const e=Math.max(0,s-1.6);h[0].rotation.z=-2.2-(Math.floor(e*2)+Math.min(1,(e*2%1)*5))*.105*(e>0);h[1].rotation.z=-1-e*.02};g.userData.cam=[0,1.6,6.4,0,2,0];g.userData.to=[0,2,4.8,0,2,0]}
  if(k==='charter'||k==='photo'){const t=canvasTex(1200,900,(c,W,H)=>{c.fillStyle=k==='photo'?'#f7f2e6':'#ecd9a8';c.fillRect(0,0,W,H);
     if(k==='charter'){c.strokeStyle='#8a5a20';c.lineWidth=10;c.strokeRect(34,34,W-68,H-68);c.fillStyle='#4a2508';c.textAlign='center';c.font='900 84px Inter';c.fillText('THE CROWN CHARTER',W/2,170);c.font='700 46px Inter';['Whoever holds the crown','may buy back this city.','Every street. Every building. Every brick.'].forEach((l,i)=>c.fillText(l,W/2,300+i*72));c.fillStyle='#a3161f';c.font='900 130px Inter';c.fillText('$1,000,000',W/2,650);c.fillStyle='#4a2508';c.font='700 42px Inter';c.fillText('Paid before the last midnight of the year.',W/2,765)}
     else{const G=c.createLinearGradient(0,0,0,H);G.addColorStop(0,'#8a7350');G.addColorStop(1,'#5d4a30');c.fillStyle=G;c.fillRect(50,50,W-100,H-190);c.fillStyle='#4f3d27';c.fillRect(50,560,W-100,150);c.fillStyle='#c39a63';c.fillRect(300,430,600,250);c.fillStyle='#9d7846';c.fillRect(300,430,600,22);c.fillStyle='#d3ab74';c.beginPath();c.moveTo(300,430);c.lineTo(190,520);c.lineTo(215,560);c.lineTo(300,480);c.fill();c.beginPath();c.moveTo(900,430);c.lineTo(1010,520);c.lineTo(985,560);c.lineTo(900,480);c.fill();
       c.fillStyle='#b88a5e';c.beginPath();c.roundRect(490,235,220,215,46);c.fill();c.strokeStyle='#3a2512';c.lineWidth=9;c.lineCap='round';for(const x of[550,650]){c.beginPath();c.arc(x,345,20,.3,2.85);c.stroke()}c.beginPath();c.arc(600,385,18,.4,2.7);c.stroke();c.fillStyle='#e8dcc0';c.beginPath();c.roundRect(430,420,340,110,30);c.fill();
       c.fillStyle='#f3c33a';c.beginPath();c.moveTo(520,240);c.lineTo(505,150);c.lineTo(552,195);c.lineTo(600,135);c.lineTo(648,195);c.lineTo(695,150);c.lineTo(680,240);c.fill();c.fillStyle='#3a2512';c.beginPath();c.arc(600,212,12,0,7);c.fill();c.font='700 52px Inter';c.textAlign='center';c.fillText('Keep the crown. Keep the baby. Hide them both.',W/2,820,1080)}});
   const m=new T.Mesh(new T.PlaneGeometry(5.2,3.9),new T.MeshBasicMaterial({map:t}));m.position.y=2;m.rotation.z=.03;g.add(m);g.userData.cam=[0,1.9,6,0,2,0];g.userData.to=k==='charter'?[0,1.55,6.3,0,1.6,0]:[0,1.75,5.6,0,1.62,0];g.userData.sp=[0,2,.5]}
  return g}};
export const TOD={ // sky top, sky bottom, sun colour, sun power, sun pos, hemi sky, hemi ground, hemi power
 day:[0x3aa0f0,0xcdeeff,0xfff1d0,2.7,[7,14,9],0xdff1ff,0xb59a7a,1.55],dawn:[0x6f8fd8,0xffd3a8,0xffc48a,2.3,[-10,7,8],0xffe6d6,0x9a8494,1.35],sunset:[0x5a4aa0,0xff9a5c,0xffa050,2.5,[11,6,7],0xffd0b0,0x80607a,1.25],
 night:[0x0b1030,0x2a3266,0x9db4ff,.9,[-6,12,8],0x7f92dd,0x2a2a4a,1.0],storm:[0x2b3340,0x5d6878,0xb8c8e0,.8,[4,12,8],0xa8b8d0,0x4a4a55,1.35],grey:[0x8a99a8,0xc9d2d8,0xffffff,1.1,[4,12,8],0xe4eaf0,0x807a74,1.6],dark:[0x1a1030,0x3d2a55,0xfff0d0,1.8,[3,9,6],0xd8c8ff,0x403050,1.1],
 in:[0x101018,0x1c1a24,0xffe0b8,1.2,[4,9,8],0xffe8cc,0x5a4636,1.1]};
