/* Five left: surfaces and scenery. Brick, siding, wood and metal are drawn by the box shader; trees, fire, smoke and blood live here too. Loaded before game.js. */
const TOWN=(()=>{
const T3=THREE,{sin,cos,PI,random}=Math,time=GFX.time,wind=GFX.wind,see={value:new T3.Vector3()}; // see: distance to the player and screen size, so leaves in the way can thin out
const NOISE=`float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(vec3(i,1.)),hh(vec3(i+vec2(1,0),1.)),f.x),mix(hh(vec3(i+vec2(0,1),1.)),hh(vec3(i+vec2(1,1),1.)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.5+n2(p*2.1+3.)*.27+n2(p*4.3+9.)*.15+n2(p*9.1)*.08;}
`;
const PAT={plain:0,brick:1,wood:2,plaster:3,metal:4,siding:5,tower:6};
function boxMaterial(){const m=new T3.MeshStandardMaterial({color:0xffffff,roughness:.88,metalness:0,envMapIntensity:.4});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 inset;attribute float pat;varying vec3 vL,vW,vO,vS;varying float vP;')
   .replace('#include <beginnormal_vertex>','vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec3 objectNormal=normal*sc;vO=normal;vS=sc;vP=pat;')
   .replace('#include <begin_vertex>','float bv=min(.03,.22*min(sc.x,min(sc.y,sc.z)));vec3 transformed=position-inset*bv/sc;vL=transformed*sc;vW=(instanceMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vW,vO,vS;varying float vP;float rgh=.88;\n'+NOISE)
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 an=abs(vO);bool top=an.y>.6;vec2 w=an.x>.6?vW.zy:top?vW.xz:vW.xy,l=an.x>.6?vL.zy:top?vL.xz:vL.xy;vec3 col=diffuseColor.rgb;float g=fb(w*1.3);int k=int(vP+.5);
   if(k==1&&!top){vec2 b=w/vec2(.44,.15);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b),i=floor(b);float j=smoothstep(.0,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.13,f.y)*smoothstep(1.,.87,f.y);float r=hh(vec3(i,4.));col*=.72+.5*r;col=mix(vec3(.36,.33,.29),col*(.85+.3*n2(w*22.)),j);}
   else if(k==2){vec3 a=vS;vec2 q=a.y>=a.x&&a.y>=a.z?vec2(vL.y,vL.x+vL.z):a.x>=a.z?vec2(vL.x,vL.y+vL.z):vec2(vL.z,vL.x+vL.y);float id=hh(floor(vS*37.)+floor(vW*.7));float gr=n2(vec2(q.x*1.3+id*40.,q.y*26.))*.6+n2(vec2(q.x*4.,q.y*70.))*.4;col*=.62+.62*gr;float kn=smoothstep(.10,.02,length(fract(vec2(q.x*.9+id*7.,q.y*3.+id))-.5)*.4);col*=1.-.35*kn;}
   else if(k==3){float st=smoothstep(.45,.8,fb(vec2(w.x*1.7,w.y*.35)));col*=.86+.22*g;col*=1.-.22*st;float pe=smoothstep(.62,.66,fb(w*.8+17.));vec2 b=w/vec2(.44,.15);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);float j=step(.05,f.x)*step(.13,f.y);if(!top)col=mix(col,mix(vec3(.4,.37,.33),vec3(.34,.15,.10)*(.7+.6*hh(vec3(floor(b),2.))),j),pe);}
   else if(k==4){float r=top?1.:.82+.18*sin(w.x*28.);col*=r;float ru=smoothstep(.5,.72,fb(vec2(w.x*2.4,w.y*.9)+5.));col=mix(col,vec3(.19,.075,.03)*(.7+.6*n2(w*14.)),ru*.8);rgh=mix(.55,.95,ru);}
   else if(k==5&&!top){float y=fract(w.y/.19);col*=mix(.55,1.,smoothstep(0.,.16,y))*(.95+.08*hh(vec3(floor(w.y/.19),1.,3.)));float pe=smoothstep(.57,.63,fb(vec2(w.x*3.,w.y*5.)));col=mix(col,vec3(.27,.23,.19),pe*.75);}
   else if(k==6&&!top){vec2 b=w/vec2(1.9,2.4);vec2 f=fract(b);float win=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8);col*=.8+.3*g;col=mix(col,vec3(.05,.06,.07)*(1.+2.*hh(vec3(floor(b),1.))),win);}
   else col*=.8+.36*g;
   if(k!=6)col*=mix(.62,1.,smoothstep(-.15,1.3,vW.y+g*.5));
   diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=rgh;')};
 m.customProgramCacheKey=()=>'town-box';return m}
/* cylinders and stones: same idea, plainer */
function roundMaterial(){const m=new T3.MeshStandardMaterial({color:0xffffff,roughness:.9,envMapIntensity:.4});m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;\n'+NOISE).replace('#include <color_fragment>','#include <color_fragment>\nfloat br=n2(vec2((vW.x+vW.z)*13.,vW.y*2.6))*.6+n2(vW.xz*9.+vW.y*5.)*.4;diffuseColor.rgb*=.6+.7*br;')};m.customProgramCacheKey=()=>'town-round';return m}
function groundMaterial(map){const m=new T3.MeshStandardMaterial({map,roughness:.96,metalness:0,envMapIntensity:.35});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vG;\n'+NOISE).replace('#include <map_fragment>','#include <map_fragment>\nfloat big=fb(vG*.22),fine=n2(vG*7.)*.5+n2(vG*19.)*.3+n2(vG*47.)*.2;diffuseColor.rgb*=(.68+.6*big)*(.78+.44*fine);')};return m}
function leafTexture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);for(let i=0;i<64;i++){const a=random()*6.28,r=Math.sqrt(random())*92,x=cos(a)*r,y=sin(a)*r;g.save();g.translate(x,y);g.rotate(a+random()*1.6-.8);const v=150+random()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(-17,0);g.quadraticCurveTo(-2,-11,19,0);g.quadraticCurveTo(-2,11,-17,0);g.fill();g.strokeStyle='#0004';g.lineWidth=1.2;g.beginPath();g.moveTo(-15,0);g.lineTo(17,0);g.stroke();g.restore()}
 const t=new T3.CanvasTexture(c);t.encoding=T3.sRGBEncoding;return t}
/* list: {x,y,z,s (size),c (colour), cx,cy,cz (middle of the crown, for soft shading)} */
function leaves(list,scene){const g=new T3.PlaneGeometry(1,1),m=new T3.MeshStandardMaterial({map:leafTexture(),alphaTest:.42,side:T3.DoubleSide,roughness:.85,envMapIntensity:.5});
 m.onBeforeCompile=s=>{s.uniforms.time=time;s.uniforms.wind=wind;s.uniforms.see=see;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 out3;uniform float time,wind;varying vec3 vOut;')
   .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalize(normalMatrix*out3);').replace('#include <begin_vertex>','vec3 transformed=position;float ph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.5;transformed.x+=sin(time*1.6+ph)*.05*wind;transformed.y+=sin(time*2.3+ph*1.7)*.04*wind;vOut=out3;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOut;uniform vec3 see;').replace('#include <color_fragment>','#include <color_fragment>\nif(vViewPosition.z<see.x){vec2 q=(gl_FragCoord.xy-see.yz*.5)/min(see.y,see.z);float k=smoothstep(.46,.2,length(q));vec2 g=mod(floor(gl_FragCoord.xy),4.);if(k>fract((g.x+g.y*4.)*.618034)*.92+.04)discard;}\ndiffuseColor.rgb*=.55+.6*smoothstep(-.7,.9,vOut.y);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};
 const im=new T3.InstancedMesh(g,m,list.length),o=new Float32Array(list.length*3),M=new T3.Matrix4(),Q=new T3.Quaternion(),E=new T3.Euler(),p=new T3.Vector3(),v=new T3.Vector3(),c=new T3.Color();
 list.forEach((l,i)=>{Q.setFromEuler(E.set(random()*6,random()*6,random()*6));im.setMatrixAt(i,M.compose(p.set(l.x,l.y,l.z),Q,v.setScalar(l.s)));im.setColorAt(i,c.set(l.c).convertSRGBToLinear());v.set(l.x-l.cx,l.y-l.cy+.25,l.z-l.cz).normalize();o[i*3]=v.x;o[i*3+1]=v.y;o[i*3+2]=v.z});
 g.setAttribute('out3',new T3.InstancedBufferAttribute(o,3));im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;im.customDepthMaterial=new T3.MeshDepthMaterial({depthPacking:T3.RGBADepthPacking,map:m.map,alphaTest:.42,side:T3.DoubleSide});scene.add(im);return im}
/* soft sprites that always face the camera: fire, smoke, dust, muzzle flash */
const SP=512;function puff(additive,scene){const g=new T3.PlaneGeometry(1,1),m=new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?T3.AdditiveBlending:T3.NormalBlending,
  vertexShader:'attribute vec4 ps;attribute vec4 cl;varying vec2 u;varying vec4 c;void main(){u=uv*2.-1.;c=cl;vec4 p=viewMatrix*vec4(ps.xyz,1.);float a=ps.x*9.+ps.y*2.;p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*ps.w;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);float a=exp(-d*3.2)-.041;if(a<=0.)discard;gl_FragColor=vec4(c.rgb,c.a*a);}'});
 const ps=new T3.InstancedBufferAttribute(new Float32Array(SP*4),4),cl=new T3.InstancedBufferAttribute(new Float32Array(SP*4),4),ig=new T3.InstancedBufferGeometry();ig.index=g.index;ig.setAttribute('position',g.attributes.position);ig.setAttribute('uv',g.attributes.uv);ig.setAttribute('ps',ps);ig.setAttribute('cl',cl);ig.instanceCount=0;const me=new T3.Mesh(ig,m);me.frustumCulled=false;me.renderOrder=additive?6:5;scene.add(me);let n=0;
 return{add(x,y,z,s,r,g,b,a){if(n>=SP)return;ps.setXYZW(n,x,y,z,s);cl.setXYZW(n++,r,g,b,a)},done(){ig.instanceCount=n;ps.needsUpdate=cl.needsUpdate=true;n=0}}}
/* the campfire flame: one card that turns to the camera, with rising noise cut to a flame's shape */
function campfire(scene){const g=new T3.PlaneGeometry(1.500,1.450);g.translate(0,.66,0);const m=new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:T3.AdditiveBlending,uniforms:{time},
 vertexShader:'varying vec2 u;void main(){u=uv;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(r*position.x+vec3(0.,position.y+.12,0.),1.);}',
 fragmentShader:'uniform float time;varying vec2 u;\n'+NOISE+`void main(){float y=u.y,x=(u.x-.5)*2.;x+=(fb(vec2(x*1.2,y*1.6-time*1.7))-.5)*1.1*y+(n2(vec2(time*1.3,y*2.))-.5)*.3*y;
  float n=fb(vec2(x*2.6+4.,y*2.3-time*2.3)),w=.52*pow(1.-y,.75)*smoothstep(-.12,.16,y);float f=1.-abs(x)/max(w,.001);f=f*1.25+(n-.5)*1.9-y*.55;float a=smoothstep(.02,.5,f)*smoothstep(1.,.72,y);if(a<.01)discard;
  vec3 c=mix(vec3(1.3,.16,.02),vec3(1.9,.62,.08),smoothstep(.15,.65,f));c=mix(c,vec3(2.5,1.7,.7),smoothstep(.6,1.25,f));gl_FragColor=vec4(c*.42,a);}`});
 const q=new T3.Mesh(g,m);q.frustumCulled=false;q.renderOrder=6;scene.add(q)}
function splats(scene,max=140){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';for(let i=0;i<46;i++){const a=random()*6.3,r=random()**1.6*56;g.beginPath();g.arc(64+cos(a)*r,64+sin(a)*r,(1-r/62)*17+1.5,0,7);g.fill()}
 const geo=new T3.PlaneGeometry(1,1);geo.rotateX(-PI/2);const m=new T3.MeshStandardMaterial({color:new T3.Color(.05,.008,.007),alphaMap:new T3.CanvasTexture(c),transparent:true,opacity:.82,depthWrite:false,roughness:.45,polygonOffset:true,polygonOffsetFactor:-2}),im=new T3.InstancedMesh(geo,m,max),M=new T3.Matrix4();im.count=0;im.frustumCulled=false;im.receiveShadow=true;scene.add(im);let i=0;
 return{add(x,z,s){M.makeRotationY(random()*6).scale(new T3.Vector3(s,1,s)).setPosition(x,.02+(i%20)*.0006,z);im.setMatrixAt(i%max,M);i++;im.count=Math.min(max,i);im.instanceMatrix.needsUpdate=true},clear(){i=0;im.count=0}}}
/* things people hold; each points along +z from the hand */
function tool(kind,nails){const G=new T3.Group(),M=(c,r=.6,m=0)=>new T3.MeshStandardMaterial({color:new T3.Color(c).convertSRGBToLinear(),roughness:r,metalness:m}),add=(g,m,x=0,y=0,z=0,rx=0)=>{const q=new T3.Mesh(g,m);q.position.set(x,y,z);q.rotation.x=rx;q.castShadow=true;G.add(q);return q},box=(a,b,c)=>new T3.BoxGeometry(a,b,c),cyl=(a,b,h)=>{const g=new T3.CylinderGeometry(a,b,h,12);g.rotateX(PI/2);return g},steel=M(0x2a2c2f,.38,.7),wood=M(0x7a5231,.65);
 if(kind==='bat'){const g=new T3.LatheGeometry([[0,-.12],[.03,-.12],[.03,-.09],[.017,-.07],[.018,.2],[.036,.55],[.038,.72],[.026,.77],[0,.78]].map(p=>new T3.Vector2(...p)),14);g.rotateX(PI/2);add(g,M(0xa8794a,.55));add(cyl(.021,.021,.2),M(0x1d1c1c,.9),0,0,.02);if(nails)for(let i=0;i<10;i++){const n=add(new T3.CylinderGeometry(.004,.004,.16,5),steel,0,0,.45+i*.03);n.rotation.z=i*1.1}}
 else if(kind==='pistol'){add(box(.032,.036,.21),steel,0,.035,.07);add(box(.026,.02,.19),M(0x17181a,.5,.4),0,.008,.07);const h=add(box(.03,.12,.05),M(0x1b1a1a,.8),0,-.045,-.01,.22);h.name='grip';add(cyl(.009,.009,.02),steel,0,.037,.18)}
 else if(kind==='shotgun'){add(cyl(.014,.014,.62),steel,0,.045,.4);add(cyl(.013,.013,.52),steel,0,.012,.34);add(cyl(.024,.024,.17),wood,0,.012,.34);add(box(.04,.075,.22),steel,0,.028,.02);add(box(.034,.07,.3),wood,0,-.015,-.2,-.16)}
 else if(kind==='rifle'){add(cyl(.012,.012,.6),steel,0,.035,.42);add(box(.036,.055,.62),wood,0,.005,.1);add(box(.034,.09,.22),wood,0,-.03,-.26,-.16);add(box(.02,.12,.05),steel,0,-.06,.08,.15);add(cyl(.018,.018,.18),steel,0,.085,.02)}
 else{add(cyl(.016,.018,.34),wood,0,0,.1);add(box(.045,.13,.045),steel,0,0,.27)}
 return G}
return{see,NOISE,PAT,boxMaterial,roundMaterial,groundMaterial,leaves,puff,campfire,splats,tool}})();
