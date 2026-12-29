/* Five left: look of the game. Bevelled boxes, soft shading in corners, bloom, colour grade, grass and rain. Loaded before game.js. */
const GFX=(()=>{
const T3=THREE, time={value:0}, wind={value:1}, wet={value:0};
/* A box whose edges stay the same width at any size: "inset" says which way each corner point pulls in. */
function bevelBox(){
 const pos=[],nor=[],ins=[],idx=[];let n=0;
 const v=(p,a)=>{ // corner p (signs), sitting on the face of axis a
  pos.push(p[0]/2,p[1]/2,p[2]/2);const N=[0,0,0];N[a]=p[a];nor.push(...N);const i=p.slice();i[a]=0;ins.push(...i);return n++};
 const tri=(a,b,c)=>{const P=i=>new T3.Vector3(pos[i*3]-ins[i*3]*.1,pos[i*3+1]-ins[i*3+1]*.1,pos[i*3+2]-ins[i*3+2]*.1),A=P(a),m=P(b).sub(A).cross(P(c).sub(A));m.dot(A)<0?idx.push(a,c,b):idx.push(a,b,c)};
 const id={},key=(p,a)=>p.join()+a, S=[-1,1];
 for(const x of S)for(const y of S)for(const z of S)for(let a=0;a<3;a++)id[key([x,y,z],a)]=v([x,y,z],a);
 for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const s of S){const q=(i,j)=>{const p=[0,0,0];p[a]=s;p[b]=i;p[c]=j;return id[key(p,a)]};tri(q(-1,-1),q(1,-1),q(1,1));tri(q(-1,-1),q(1,1),q(-1,1))}
  for(const i of S)for(const j of S){const q=(f,e)=>{const p=[0,0,0];p[a]=e;p[b]=i;p[c]=j;return id[key(p,f)]};tri(q(b,-1),q(b,1),q(c,1));tri(q(b,-1),q(c,1),q(c,-1))}}
 for(const x of S)for(const y of S)for(const z of S)tri(id[key([x,y,z],0)],id[key([x,y,z],1)],id[key([x,y,z],2)]);
 const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T3.Float32BufferAttribute(nor,3));g.setAttribute('inset',new T3.Float32BufferAttribute(ins,3));g.setIndex(idx);return g}
const HASH='float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n';
/* Box surface: bevel, a faint pixel texture, darker near the ground, and a light rim on people. */
function boxMaterial(rim){const m=new T3.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:0});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 inset;varying vec3 vL;varying float vH;')
   .replace('#include <beginnormal_vertex>','vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vec3 objectNormal=normal*sc;')
   .replace('#include <begin_vertex>','float bv=min(.05,.24*min(sc.x,min(sc.y,sc.z)));vec3 transformed=position-inset*bv/sc;vL=transformed*sc;vH=(instanceMatrix*vec4(transformed,1.)).y;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;varying float vH;\n'+HASH)
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat px=h13(floor(vL*7.+.137)+7.);diffuseColor.rgb*=.93+.13*px;'+(rim?'':'diffuseColor.rgb*=mix(.72,1.,smoothstep(-.1,1.1,vH));'))
   .replace('#include <emissivemap_fragment>',rim?'float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*rm*.55;':'')};
 m.customProgramCacheKey=()=>'box'+rim;return m}
function groundMaterial(map){const m=new T3.MeshStandardMaterial({map,roughness:.95,metalness:0});
 m.onBeforeCompile=s=>{s.uniforms.wet=wet;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vG;uniform float wet;\n'+HASH+'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h13(vec3(i,1.)),h13(vec3(i+vec2(1,0),1.)),f.x),mix(h13(vec3(i+vec2(0,1),1.)),h13(vec3(i+vec2(1,1),1.)),f.x),f.y);}')
   .replace('#include <map_fragment>','#include <map_fragment>\nfloat big=vn(vG*.16)*.6+vn(vG*.5)*.4;diffuseColor.rgb*=(.8+.36*big)*(.94+.12*h13(vec3(floor(vG*7.),3.)));float pud=smoothstep(.56,.66,vn(vG*.33+9.))*wet;diffuseColor.rgb*=mix(1.,.62,wet*.6+pud*.4);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.62,wet);roughnessFactor=mix(roughnessFactor,.16,pud);')};return m}
/* Grass: one tuft of curved blades, thousands of copies, bent by wind in the shader. */
function grass(list,scene){const p=[],g=new T3.BufferGeometry();for(let i=0;i<9;i++){const a=i*.7+.3,c=Math.cos(a),s=Math.sin(a),r=.1,w=.028,h=.34+(i*37%5)*.06,l=.16;p.push(c*r-s*w,0,s*r+c*w, c*r+s*w,0,s*r-c*w, c*(r+l),h,s*(r+l))}
 g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));
 const m=new T3.MeshStandardMaterial({color:0xffffff,side:T3.DoubleSide,roughness:.95,envMapIntensity:.3});m.onBeforeCompile=s=>{s.uniforms.time=time;s.uniforms.wind=wind;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time,wind;varying float vY;').replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalize(normalMatrix*vec3(0.,1.,.15));')
   .replace('#include <begin_vertex>','vec3 transformed=position;vY=position.y;vec2 w0=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);transformed.x+=(sin(time*1.7+w0.x*.35+w0.y*.2)+.4*sin(time*4.1+w0.x))*.3*position.y*wind;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vY;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.6,1.15,smoothstep(0.,.4,vY));').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};
 const im=new T3.InstancedMesh(g,m,list.length),M=new T3.Matrix4(),Q=new T3.Quaternion(),U=new T3.Vector3(0,1,0);
 list.forEach((b,i)=>{Q.setFromAxisAngle(U,b.a);im.setMatrixAt(i,M.compose(new T3.Vector3(b.x,0,b.z),Q,new T3.Vector3(b.s,b.s*b.h,b.s)));im.setColorAt(i,new T3.Color(b.c).convertSRGBToLinear())});im.frustumCulled=false;im.receiveShadow=true;scene.add(im);return im}
function rain(scene){const n=900,p=[];for(let i=0;i<n;i++){const x=Math.random()*60-30,z=Math.random()*60-30,y=Math.random()*24;p.push(x,y,z,x+.12,y+.95,z)}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));
 const m=new T3.LineSegments(g,new T3.LineBasicMaterial({color:0xbfd4e4,transparent:true,opacity:.42,fog:false})),m2=m.clone(),o=new T3.Group();m2.position.y=24;o.add(m,m2);o.visible=false;m.frustumCulled=m2.frustumCulled=false;scene.add(o);
 return(on,x,z)=>{o.visible=on;if(on)o.position.set(x,-((time.value*27)%24)-1,z)}}

/* Finishing passes: scene in linear light, then corner shading, glow and grade. */
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
function post(R){
 const cam=new T3.OrthographicCamera(-1,1,1,-1,0,1),quad=new T3.Mesh(new T3.PlaneGeometry(2,2)),sc=new T3.Scene();quad.frustumCulled=false;sc.add(quad);
 const mat=(fs,un)=>new T3.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;\n'+fs,uniforms:un,depthTest:false,depthWrite:false}),U=v=>({value:v});
 const aoM=mat(`uniform sampler2D d;uniform mat4 ip;uniform vec2 px,foc;
  vec3 P(vec2 q){vec4 c=ip*vec4(vec3(q,texture2D(d,q).x)*2.-1.,1.);return c.xyz/c.w;}
  void main(){vec3 p=P(u);vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));vec2 g=mod(floor(gl_FragCoord.xy),4.);float r0=fract((g.x+g.y*4.)*.618034)*6.283,o=0.;
   for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,an=r0+float(i)*2.4;vec2 s=vec2(cos(an),sin(an))*f*foc*1.05/-p.z;vec3 v=P(u+s)-p;float l=length(v);o+=max(0.,dot(n,v)/(l+.02)-.12)*smoothstep(1.7,.2,l);}
   gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.3,0.,1.)),1.);}`,{d:U(null),ip:U(new T3.Matrix4()),px:U(new T3.Vector2()),foc:U(new T3.Vector2())});
 const brM=mat('uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.7,l),1.);}',{t:U(null)});
 const blM=mat('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:U(null),d:U(new T3.Vector2())});
 const fiM=mat(`uniform sampler2D t,ao,b1,b2;uniform vec2 px;uniform float useAo,warm;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec3 c=texture2D(t,u).rgb;if(useAo>.5){float a=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture2D(ao,u+(vec2(float(i),float(j))-1.5)*px).r;a/=16.;c*=mix(vec3(.3,.26,.36),vec3(1.),a);}
   c+=texture2D(b1,u).rgb*.55+texture2D(b2,u).rgb*.75;c=aces(c*.88);
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);c=mix(c*vec3(.93,.98,1.08),c*vec3(1.03,1.0,.96),smoothstep(.1,.65,l)*warm+(1.-warm)*.2);
   vec2 q=u-.5;c*=1.-dot(q,q)*.55;c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
   gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.,1.);}`,{t:U(null),ao:U(null),b1:U(null),b2:U(null),px:U(new T3.Vector2()),useAo:U(1),warm:U(1)});
 const gl2=R.capabilities.isWebGL2;let hdr=gl2?T3.HalfFloatType:T3.UnsignedByteType,main,ao,q1,q2,e1,e2,W=0,H=0,level=2;
 const rt=(w,h,type)=>new T3.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type,depthBuffer:false,stencilBuffer:false,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter});
 function build(w,h){[main,ao,q1,q2,e1,e2].forEach(t=>t&&t.dispose());W=w;H=h;const o={type:hdr,minFilter:T3.LinearFilter,magFilter:T3.LinearFilter,stencilBuffer:false};
  main=gl2?new T3.WebGLMultisampleRenderTarget(w,h,o):new T3.WebGLRenderTarget(w,h,o);main.depthTexture=new T3.DepthTexture(w,h,T3.UnsignedIntType);
  R.setRenderTarget(main);const gl=R.getContext();if(hdr!==T3.UnsignedByteType&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){hdr=T3.UnsignedByteType;R.setRenderTarget(null);return build(w,h)}
  ao=rt(w/2,h/2,T3.UnsignedByteType);q1=rt(w/4,h/4,hdr);q2=rt(w/4,h/4,hdr);e1=rt(w/10,h/10,hdr);e2=rt(w/10,h/10,hdr)}
 const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(sc,cam)};
 const blur=(from,a,b)=>{const x=blM.uniforms;x.t.value=from;x.d.value.set(1/a.width,0);pass(blM,b);x.t.value=b.texture;x.d.value.set(0,1/a.height);pass(blM,a)};
 const size=new T3.Vector2();
 return{set level(v){level=v},get level(){return level},render(scene,c,warm){R.getDrawingBufferSize(size);if(size.x!==W||size.y!==H)build(size.x,size.y);
  R.setRenderTarget(main);R.render(scene,c);
  if(level>1){const x=aoM.uniforms;x.d.value=main.depthTexture;x.ip.value.copy(c.projectionMatrixInverse);x.px.value.set(1/W,1/H);x.foc.value.set(c.projectionMatrix.elements[0]/2,c.projectionMatrix.elements[5]/2);pass(aoM,ao)}
  brM.uniforms.t.value=main.texture;pass(brM,q1);blur(q1.texture,q1,q2);blur(q1.texture,e1,e2);blur(e1.texture,e1,e2);
  const f=fiM.uniforms;f.t.value=main.texture;f.ao.value=ao.texture;f.b1.value=q1.texture;f.b2.value=e1.texture;f.px.value.set(2/W,2/H);f.useAo.value=level>1?1:0;f.warm.value=warm;pass(fiM,null)}}}
return{time,wind,wet,bevelBox,boxMaterial,groundMaterial,grass,rain,post}})();
