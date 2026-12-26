// The people: the user's man, given a skeleton, detailed skin and cloth, hairstyles and an outfit for every class.
import * as THREE from 'three';
const { HEAL_RANGE } = globalThis.CastleSim, { SKINS, HAIRS, EYES, PANTS, STYLES, ITEMS, read } = globalThis.CastleLooks, MAN = globalThis.MODELS.man;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const RGB = { red: '#c9302c', blue: '#2f68c8' };
const TEAM = { red: '#c4241f', blue: '#1f57c4' };
// Four people per team, so a match is not eight twins. The first one is the user's man exactly as drawn.
const LOOKS = [
  { skin: '#c0885b', hair: '#2a1712', iris: '#6a3a1a', style: 'short' },
  { skin: '#efc3a0', hair: '#9a4a1f', iris: '#3f7a4a', style: 'tail' },
  { skin: '#7a4a2e', hair: '#17100e', iris: '#3a2012', style: 'beard' },
  { skin: '#e0a878', hair: '#d9a83f', iris: '#2f6fa8', style: 'long' },
];
// A look is one of those four, or a code from the character designer (looks.js).
const OWNHAIR = new Set(['spiky', 'curly', 'mohawk', 'buzz', 'bald']); // these replace the man's own hair
const design = (look, cls) => {
  const o = typeof look === 'string' ? read(look) : null, wise = cls === 'wizard' && !(o && (o.style || o.hair)); // wizards have a long white beard unless you chose your own hair
  const L = o ? { skin: SKINS[o.skin], hair: HAIRS[o.hair], iris: EYES[o.eyes], style: STYLES[o.style], pants: PANTS[o.pants], hat: ITEMS.hat[o.hat].id, face: ITEMS.face[o.face].id, back: ITEMS.back[o.back].id } : { ...LOOKS[look] || LOOKS[0], hat: 'none', face: 'none', back: 'none' };
  if (wise) { L.style = 'wise'; L.hair = '#d9d4c8'; }
  L.under = L.hat === 'none' ? HATS.has(cls) : !['halo', 'headset'].includes(L.hat); L.tuck = L.under || OWNHAIR.has(L.style); return L;
};
const KITS = ['knight', 'attacker', 'medic', 'speedster', 'archer', 'guardian', 'wizard', 'banker'];

// ---------- skeleton: [name, parent, x, y, z] ----------
const BONES = [['hips', -1, 0, 0.8, 0], ['chest', 0, 0, 0.88, 0], ['head', 1, 0, 1.24, 0],
  ['armL', 1, 0.23, 1.15, 0], ['foreL', 3, 0.31, 0.88, 0], ['armR', 1, -0.23, 1.15, 0], ['foreR', 5, -0.31, 0.88, 0],
  ['legL', 0, 0.085, 0.78, 0], ['shinL', 7, 0.095, 0.43, 0], ['legR', 0, -0.085, 0.78, 0], ['shinR', 9, -0.095, 0.43, 0], ['cape', 1, 0, 1.2, -0.11]];
function skeleton(Make) {
  const list = [];
  BONES.forEach(([name, p, x, y, z]) => { const b = new Make(); b.name = name; const q = BONES[p]; b.position.set(x - (q ? q[2] : 0), y - (q ? q[3] : 0), z - (q ? q[4] : 0)); if (q) list[p].add(b); list.push(b); });
  return list;
}

// ---------- body ----------
const PART = { skin: 0, hair: 1, cloth: 2, pants: 3, shoes: 4, leather: 5, trim: 6, brow: 7, lips: 8 };
const bodyGeo = (m, hat) => {
  const pos = Float32Array.from(new Int16Array(bytes(m.pos)), v => v * m.scale), nrm = Float32Array.from(new Int8Array(bytes(m.nrm)), v => v / 127), n = pos.length / 3;
  if (hat) for (const p of m.parts) if (p.name === 'hair') for (let i = p.start * 3; i < (p.start + p.count) * 3; i += 3) { // tuck the hair under the hat
    const x = pos[i], y = pos[i + 1] - 1.575, z = pos[i + 2] + 0.035, d = Math.hypot(x, y, z), up = y * 0.94 - z * 0.33, k = 1 + (Math.min(1, 0.222 / d) - 1) * smooth(-0.12, 0.0, up);
    pos[i] = x * k; pos[i + 1] = y * k + 1.575; pos[i + 2] = z * k - 0.035;
  }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), info = new Float32Array(n * 2), drop = new Uint8Array(n);
  for (const p of m.parts) for (let i = p.start; i < p.start + p.count; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], ax = Math.abs(x), L = x > 0; let w = [], armed = 0;
    if (!(p.name in PART)) { drop[i] = 1; continue; } // the eyes are drawn separately
    if (p.name === 'pants' || p.name === 'shoes') {
      const thigh = p.name === 'shoes' ? 1 : smooth(0.83, 0.68, y) * (y > 0.5 ? 0.5 + 0.5 * smooth(0, 0.03, ax) : 1), knee = smooth(0.49, 0.37, y), a = L ? 7 : 9;
      w = [[a, thigh * (1 - knee)], [a + 1, thigh * knee], [0, 1 - thigh]];
    } else if (p.name === 'cloth' || (p.name === 'skin' && y < 1.05)) {
      const edge = y < 0.8 ? 0.245 - (y - 0.7) * 0.35 : Math.max(0.185, 0.21 - (y - 0.8) * 0.25);
      const arm = p.name === 'skin' ? 1 : y < 0.95 ? smooth(edge - 0.008, edge + 0.008, ax) : smooth(0.16, 0.25, ax);
      const elbow = smooth(0.94, 0.82, y), a = L ? 3 : 5; armed = arm;
      const skirt = smooth(0.85, 0.67, y) * 0.55 * (1 - arm), hip = smooth(0.92, 0.84, y) * (1 - arm) - skirt;
      w = arm > 0.001 ? [[a, arm * (1 - elbow)], [a + 1, arm * elbow], [1, 1 - arm]]
        : [[1, 1 - Math.max(0, hip) - skirt], [0, Math.max(0, hip)], [7, skirt * smooth(-0.1, 0.1, x)], [9, skirt * smooth(0.1, -0.1, x)]];
    } else if (p.name === 'leather' || (p.name === 'trim' && y < 1)) w = [[0, 0.5], [1, 0.5]];
    else if (p.name === 'trim') w = [[1, 1]];
    else { const h = smooth(1.2, 1.3, y); w = [[2, h], [1, 1 - h]]; }
    const sum = w.reduce((a, b) => a + b[1], 0);
    w.slice(0, 4).forEach(([b, v], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = v / sum; });
    info[i * 2] = PART[p.name]; info[i * 2 + 1] = armed;
  }
  const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
  set('position', pos, 3); set('normal', nrm, 3); set('skinIndex', si, 4); set('skinWeight', sw, 4); set('aInfo', info, 2);
  const src = new Uint16Array(bytes(m.idx)), idx = []; for (let i = 0; i < src.length; i += 3) if (!drop[src[i]]) idx.push(src[i], src[i + 1], src[i + 2]);
  g.setIndex(idx); return g;
};
export const manGeo = { near: bodyGeo(MAN.near), far: bodyGeo(MAN.far), nearhat: bodyGeo(MAN.near, true), farhat: bodyGeo(MAN.far, true) };

const BUMP = `vec3 bump(vec3 N,vec3 P,float H){vec3 a=dFdx(P),b=dFdy(P),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(H)*r+dFdy(H)*s);return normalize(abs(d)*N-g);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  #define Q(a,b,c) fract(sin(dot(i+vec3(a,b,c),vec3(12.98,78.23,37.7)))*43758.5)
  return mix(mix(mix(Q(0,0,0),Q(1,0,0),f.x),mix(Q(0,1,0),Q(1,1,0),f.x),f.y),mix(mix(Q(0,0,1),Q(1,0,1),f.x),mix(Q(0,1,1),Q(1,1,1),f.x),f.y),f.z);}`;
const RIM = 'outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.5;\n#include <opaque_fragment>'; // soft rim light
function patch(s, u, vert, varys, head, code) {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + varys + vert[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert[1]);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + varys + head + BUMP)
    .replace('#include <color_fragment>', 'float ro=.8,me=0.,H=0.,glow=0.;vec3 col=vec3(1.);\n' + code + '\ndiffuseColor.rgb=col;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bump(normal,-vViewPosition,H);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=col*glow;').replace('#include <opaque_fragment>', RIM);
}
// Cloth, chainmail and plate are painted from where each point sits on the body, so they move with him and stay sharp up close.
const BODY = `
  vec3 p=vP;float ax=abs(p.x),arm=vI.y,part=floor(vI.x+.5),far=smoothstep(.002,.009,fwidth(p.y)+fwidth(p.x)),ang=atan(p.x,p.z);
  vec3 gold=vec3(.9,.55,.1),steel=vec3(.62,.67,.73),dark=vec3(.022,.024,.035),hide=vec3(.16,.066,.026);vec3 cloth=uTeam;
  float weave=ns(p*220.)*.0007*(1.-far);
  vec2 rg=vec2(arm>.5?p.z+p.x*.6:p.x+p.z*.7,p.y)/.017;rg.x+=.5*mod(floor(rg.y),2.);vec2 rf=fract(rg)-.5;float ring=smoothstep(.2,.02,abs(length(rf)-.33));ring=mix(ring,.45,far);
  #define MAIL col=mix(vec3(.05,.055,.065),steel,ring);ro=.42;me=.75;H=ring*.0022*(1.-far);
  #define LINE(d,w) (1.-smoothstep(w,w+.0025+fwidth(d),abs(d)))
  if(part<.5){ // skin
    col=uSkin;ro=.55;float ch=exp(-(pow((ax-.118)/.045,2.)+pow((p.y-1.44)/.034,2.)))*step(0.,p.z);col=mix(col,col*vec3(1.25,.62,.52),ch*.55);
    col*=mix(.72,1.,smoothstep(1.27,1.36,p.y+max(0.,p.z)*.12));col*=.97+.06*ns(p*60.);
    float socket=exp(-(pow((ax-.08)/.05,2.)+pow((p.y-1.55)/.035,2.)))*step(0.,p.z);col*=1.-.22*socket;
  }else if(part<1.5){ // hair: strands
    float a=atan(p.x,p.z+.02)*26.+ns(p*18.)*3.+p.y*14.,s=ns(vec3(a*2.2,p.y*7.,1.));col=uHair*(.62+.85*s);ro=.38+.2*s;H=s*.006*(1.-far*.6);if(distance(uHair,uSkin)<.001){col=uSkin*(.98+.05*ns(p*60.));ro=.42;H=0.;}
  }else if(part<2.5){ // tunic and sleeves
    float fold=sin(ang*13.+sin(p.y*21.)*.7)*smoothstep(.86,.68,p.y)*(1.-arm);
    float sf=sin(p.y*95.+p.z*30.)*arm*smoothstep(.12,.0,abs(p.y-.93));
    col=cloth;ro=.86;H=weave+fold*.004+sf*.0022;col*=1.+fold*.1+sf*.07;
    float front=1.-smoothstep(.0,.02,-p.z),belt=.87;
    if(uKit<.5){ // knight: a tabard over chainmail
      float d=ax-.128;if(arm>.3||d>0.){MAIL}else{col=cloth*(1.+fold*.1);col=mix(col,gold,LINE(d+.012,.0065));H+=smoothstep(0.,-.01,d)*.006;
        if(p.z>0.&&p.y>.93){vec2 q=vec2(p.x,p.y-1.065);float b=min(max(abs(q.x)-.045,abs(q.y+.012)-.028),max(abs(abs(q.x)-.032)-.013,abs(q.y-.03)-.018));b=min(b,max(abs(q.x)-.0095,abs(q.y-.03)-.018));b=max(b,-max(abs(q.x)-.012,abs(q.y+.026)-.018));
          float k=1.-smoothstep(-.001,.0025,b);col=mix(col,gold,k);H+=k*.002;}}
      if(p.y<.69&&d<0.)col=gold;
    }else if(uKit<1.5){ // attacker: breastplate over a leather skirt
      if(arm>.3){float q=abs(fract(p.y*22.)-.5);H+=q*.006;col*=.8+.4*q;}
      else if(p.y>belt){col=steel;ro=.24;me=.9;H=exp(-pow(p.x/.012,2.))*.004*front;float y=p.y-1.;float rib=LINE(y-.035+ax*ax*2.2,.005)+LINE(y+.045+ax*ax*2.2,.005);col=mix(col,gold,min(1.,rib));H+=rib*.003;
        col=mix(col,gold,LINE(p.y-1.175-ax*.1,.007));}
      else{float s=fract(ang*4.6);col=mix(hide*1.3,cloth,step(.5,fract(floor(ang*4.6)*.5)));H=smoothstep(.0,.2,s)*smoothstep(1.,.8,s)*.012;col*=.45+.65*smoothstep(0.,.16,s)*smoothstep(1.,.84,s);vec2 r=vec2((s-.5)*.05,p.y-.705);float n=1.-smoothstep(.006,.009,length(r));col=mix(col,gold,n);me=n*.7;}
    }else if(uKit<2.5){ // medic: a clean white coat
      col=vec3(.86,.85,.8)*(1.+fold*.1+sf*.07);if(p.y<.7&&arm<.5)col=cloth;if(arm>.5&&p.y<.83)col=cloth;
      float open=LINE(p.x,.0035)*front*(1.-arm);col*=1.-.55*open;col=mix(col,cloth,LINE(ax-.105,.009)*(1.-arm)*step(belt,p.y));
    }else if(uKit<3.5){ // speedster: light racing shirt
      float s=p.x*.75+p.y;col=mix(col,vec3(1.,.62,.03),LINE(s-1.02,.02)*(1.-arm)+LINE(s-.965,.007)*(1.-arm));if(arm>.6)col=mix(vec3(.05,.055,.08),vec3(1.,.62,.03),LINE(p.y-1.0,.008));
      if(p.y<belt&&arm<.5)col=mix(cloth*.75,dark,.35);ro=.6;
    }else if(uKit<4.5){ // archer: laced leather jerkin
      if(arm<.3){vec2 q=vec2(ang*7.,p.y*24.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float e=length(vec2(f.x-.5,(f.y-.9)*.75));float sc=smoothstep(.62,.45,e);col=hide*(1.1+.7*h2(floor(q)))*(.55+.5*sc);H=sc*.004;ro=.6;
        if(ax<.03&&p.z>0.&&p.y>belt){col=uTeam*.8;float z=abs(fract(p.y*18.)-.5)*.1;col=mix(col,vec3(.75,.6,.38),LINE(ax-z,.0035));H=0.;}
        if(p.y<.7)col=uTeam;}
      else if(p.y<.9){col=hide*1.2;ro=.55;float l=LINE(fract(p.y*20.)-.5,.12);col=mix(col,vec3(.7,.55,.33),l*step(.0,p.z)*.6);}
    }else if(uKit<5.5){ // guardian: plate from neck to knee
      float y=arm>.3?p.y*15.:p.y*13.;float f=fract(y),e=smoothstep(.0,.1,f);col=steel*(.55+.45*e);ro=.3;me=.9;H=e*.0025;
      if(arm<.3&&p.y>.94){f=1.;col=steel;H=exp(-pow(p.x/.014,2.))*.005*front;col=mix(col,uTeam,(1.-smoothstep(.0,.004,ax-.062+.35*max(0.,1.02-p.y)))*front);me=mix(.9,.0,step(.5,1.-smoothstep(.0,.004,ax-.062+.35*max(0.,1.02-p.y))));col=mix(col,gold,LINE(ax-.065+.35*max(0.,1.02-p.y),.005)*front);}
      if(LINE(p.y-.69,.012)>.5&&arm<.3)col=gold;
    }else if(uKit<6.5){ // wizard: a starry robe
      vec2 q=vec2(arm>.4?p.z*1.2+p.x:ang*.2,p.y)*13.,c=floor(q);vec2 f=fract(q)-.5-(vec2(h2(c),h2(c+7.))-.5)*.5;float a=atan(f.y,f.x),r=length(f)*(1.+.42*cos(a*5.+1.57));float st=(1.-smoothstep(.11,.15,r))*step(.45,h2(c+3.));
      col=mix(uTeam*.34,gold*1.2,st);col*=1.+fold*.15+sf*.1;if(arm>.5&&p.y<.83)col=gold;col=mix(col,gold,LINE(p.x,.012)*front*(1.-arm));
    }else{ // banker: a pinstripe suit
      col=vec3(.03,.032,.05);float s=LINE(fract((arm>.4?p.z:p.x)*32.)-.5,.03);col=mix(col,vec3(.3,.31,.36),s*(1.-far*.6));ro=.7;
      if(arm<.4&&p.z>0.&&p.y>belt){float v=ax-.02-(p.y-belt)*.24;float in1=1.-smoothstep(0.,.003,v);col=mix(col,uTeam*.7,in1);
        float v2=ax-(p.y-1.04)*.42;float in2=(1.-smoothstep(0.,.003,v2))*step(1.04,p.y);col=mix(col,vec3(.88),in2);col*=1.-.5*LINE(v,.003);
        col=mix(col,uTeam*1.1,(1.-smoothstep(.0,.003,ax-.016-(1.2-p.y)*.06))*in2);
        vec2 b=vec2(p.x,mod(p.y,.05)-.025);if(p.y<1.03){float n=1.-smoothstep(.007,.0095,length(b));col=mix(col,gold,n);me=n*.8;ro=mix(ro,.3,n);}}
      if(arm>.5&&p.y<.812)col=vec3(.88);
    }
    if(arm<.4)col*=mix(.6,1.,smoothstep(.0,.035,abs(p.y-.87)));col*=mix(.75,1.,smoothstep(1.02,1.12,p.y)+smoothstep(.2,.12,ax));
  }else if(part<3.5){ // trousers
    col=vec3(.05,.053,.07);ro=.9;H=weave+sin(p.y*120.+p.x*20.)*.0012*smoothstep(.1,.0,abs(p.y-.46));
    if(uKit>1.5&&uKit<2.5)col=vec3(.42,.4,.36);if(uKit>3.5&&uKit<4.5)col=vec3(.09,.075,.045);if(uKit>6.5)col=vec3(.03,.032,.05);
    if(uPants.r>=0.)col=uPants;if(uKit>2.5&&uKit<3.5)col=mix(col,vec3(1.,.62,.03),LINE(ax-.165,.012));
    if(uKit<1.5||(uKit>4.5&&uKit<5.5)){if(p.y<.6){float f=fract(p.y*17.);col=steel*(.55+.45*smoothstep(0.,.12,f));ro=.3;me=.9;H=smoothstep(0.,.12,f)*.002;}else{MAIL}}
    col*=mix(.55,1.,smoothstep(.0,.05,ax));
  }else if(part<4.5){ // boots
    col=hide*1.35;ro=.5;H=ns(p*90.)*.0012*(1.-far);
    if(uKit<1.5||(uKit>4.5&&uKit<5.5)){float f=fract(p.z*16.+p.y*16.);col=steel*(.6+.4*smoothstep(0.,.14,f));ro=.28;me=.9;H=smoothstep(0.,.14,f)*.002;}
    else if(uKit>6.5){col=vec3(.012);ro=.16;}else if(uKit>2.5&&uKit<3.5){col=mix(vec3(.75),uTeam,step(.13,p.y));ro=.5;}
    else{col=mix(col,vec3(.6,.45,.25),LINE(p.y-.255,.0035)+LINE(p.y-.06,.0025));if(p.z>.03&&p.y>.09){float z=abs(fract(p.y*14.)-.5)*.09;col=mix(col,vec3(.5,.38,.22),LINE(abs(ax-.098)-z,.003));}}
    if(p.y<.028){col=vec3(.02);ro=.9;me=0.;}
  }else if(part<5.5){col=hide;ro=.42;H=ns(p*70.)*.0015*(1.-far);col=mix(col,vec3(.6,.42,.2),LINE(abs(p.y-.87)-.018,.0016)*step(.3,fract(ang*22.)));}
  else if(part<6.5){col=gold;ro=.28;me=.85;if(uKit>6.5&&p.y>1.)col=vec3(.88),me=0.,ro=.8;}
  else if(part<7.5){col=uHair*.55;ro=.8;}else{col=uSkin*vec3(.72,.34,.32);ro=.4;}`;
const GEAR = `
  col=vColor.rgb;ro=vM.x;me=vM.y;glow=vM.z;float code=floor(vM.w+.5),n=ns(vP*55.);col*=me>.5?1.:.9+.2*n;ro+=me>.5?(ns(vP*vec3(30.,160.,30.))-.5)*.12:0.;
  if(code>3.5){col=vColor.rgb*(.88+.24*ns(vP*vec3(26.,190.,26.)));} // wood and leather grain
  else if(code>2.5){float s=ns(vec3(atan(vP.x,vP.z)*34.,vP.y*9.,vP.z*22.));col=uHair*(.62+.85*s);ro=.4+.2*s;}
  else if(code>1.5){col=uSkin*(.94+.1*n);ro=.55;}
  else if(code>.5){ // eye
    vec2 q=vE;float d=length(q*vec2(1.,.92)-vec2(0.,.02));col=vec3(.86,.85,.82)*(1.-.45*smoothstep(.25,1.,q.y));ro=.08;
    col=mix(col,uIris*(.55+1.1*smoothstep(.25,.62,d)*smoothstep(.75,-.4,q.y)),1.-smoothstep(.68,.72,d));col=mix(col,uIris*.12,(1.-smoothstep(.03,.07,abs(d-.69))));col=mix(col,vec3(.004),1.-smoothstep(.29,.33,d));
    col=mix(col,vec3(.004),smoothstep(.0,.08,q.y-.6+q.x*q.x*.3));if(q.y>uOpen){col=uSkin*.82;ro=.6;}
    glow=0.;vec2 a=q-vec2(-.2,.3),b=q-vec2(.2,-.22);if(q.y<uOpen){float w=1.-smoothstep(.13,.17,length(a));w=max(w,.6*(1.-smoothstep(.06,.09,length(b))));col=mix(col,vec3(1.),w);glow=w*.7;}
  }`;
const HEAD = 'uniform vec3 uSkin,uHair,uTeam,uIris,uPants;uniform float uKit,uOpen;\n';
function materials(L, team, cls) {
  const c = s => ({ value: new THREE.Color(s) }), u = { uSkin: c(L.skin), uHair: c(L.style === 'bald' ? L.skin : L.hair), uPants: L.pants ? c(L.pants) : { value: new THREE.Color(-1, -1, -1) }, uIris: c(L.iris), uTeam: c(TEAM[team]), uKit: { value: KITS.indexOf(cls) }, uOpen: { value: 2 } };
  const body = new THREE.MeshStandardMaterial(), gear = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  body.onBeforeCompile = s => patch(s, u, ['attribute vec2 aInfo;', 'vP=position;vI=aInfo;'], 'varying vec3 vP;varying vec2 vI;\n', HEAD, BODY);
  gear.onBeforeCompile = s => patch(s, u, ['attribute vec4 aMat;attribute vec2 aEye;', 'vP=position;vM=aMat;vE=aEye;'], 'varying vec3 vP;varying vec4 vM;varying vec2 vE;\n', HEAD, GEAR);
  body.customProgramCacheKey = () => 'body'; gear.customProgramCacheKey = () => 'gear';
  return { body, gear, u };
}

// ---------- outfits: built from small shapes, then baked into one mesh per outfit ----------
const M = (c, r = 0.7, m = 0, glow = 0, code = 0) => ({ c: new THREE.Color(c), r, m, glow, code });
const steel = M('#cdd6e0', 0.24, 0.9), dim = M('#8f9aa8', 0.36, 0.9), gold = M('#f2b733', 0.27, 0.85), wood = M('#8a5a34', 0.7, 0, 0, 4), hide = M('#6b3f22', 0.55, 0, 0, 4), white = M('#f6f3ea', 0.8), green = M('#1f9d52', 0.5),
  glowG = M('#6dffab', 0.25, 0, 0.9), glowB = M('#7fd6ff', 0.2, 0, 1), goldBlade = M('#ffca3a', 0.18, 0.85, 0.28), sun = M('#ffc81f', 0.6), black = M('#1a1922', 0.4), skin = M('#fff', 0.5, 0, 0, 2), hair = M('#fff', 0.5, 0, 0, 3), eye = M('#fff', 0.1, 0, 0, 1), sack = M('#c79a5b', 0.85), cream = M('#e8d6ae', 0.8), glass = M('#9fd4ea', 0.08, 0.2);
const teamM = { red: M(TEAM.red, 0.78), blue: M(TEAM.blue, 0.78) }, deep = { red: M('#7c1512', 0.8), blue: M('#143a86', 0.8) };
const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo); m.userData.mat = mat; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
const group = (parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); parent.add(g); return g; };
let Q = 1; const q = (n, lo) => Math.max(lo, Math.round(n * Q)); // Q: level of detail, lower for people far away
const sph = (r, w, h, ...a) => new THREE.SphereGeometry(r, q(w, 7), q(h, 4), ...a);
const ball = (r, w = 20, h = 14) => sph(r, w, h), tube = (pts, r, closed, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), !!closed), q(n, 5), r, Q < 0.6 ? 4 : 6, !!closed);
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, q(n, 6)), donut = (r, t, n = 36) => new THREE.TorusGeometry(r, t, Q < 0.6 ? 4 : 6, q(n, 9)), lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(p => V2(...p)), q(n, 10));
const plate = (pts, depth, bevel = 0.005) => { const s = new THREE.Shape(pts.map(p => V2(...p))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -depth / 2); };
const cross = (parent, mat, s, ...at) => { const g = group(parent, ...at), b = new THREE.BoxGeometry(s, s * 0.34, s * 0.25); add(g, b, mat); add(g, b, mat, 0, 0, 0, 0, 0, Math.PI / 2); };
const bladeGeo = (() => { // tapered, with a ridge down the middle
  const g = new THREE.BufferGeometry(), P = [], rows = [[0, 0.043], [0.1, 0.04], [0.68, 0.031], [0.8, 0.018], [0.87, 0]], T = 0.011, I = [];
  rows.forEach(([z, w]) => P.push(0, w, z, T * (w ? 1 : 0), 0, z, 0, -w, z, -T * (w ? 1 : 0), 0, z));
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < 4; k++) { const a = r * 4 + k, b = r * 4 + (k + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
})();
const HC = [0, 1.57, -0.035]; // middle of the skull under a hat
const onHead = (phi, th, r) => [HC[0] - Math.cos(phi) * Math.sin(th) * r, HC[1] + Math.cos(th) * r, HC[2] + Math.sin(phi) * Math.sin(th) * r];
function shell(H, mat, rim, { open = 0.85, brow = 1.12, low = 2.05, r = 0.25 } = {}) { // helmet or hood: a cap, plus sides and back with the face left open
  const F = Math.PI / 2, h = group(H, HC[0], HC[1] - 1.24, HC[2]);
  add(h, sph(r, 40, 16, 0, Math.PI * 2, 0, brow), mat);
  add(h, sph(r, 34, 14, F + open, Math.PI * 2 - open * 2, brow - 0.01, low - brow), mat);
  const e = [], n = 8, up = t => brow - 0.03; for (let i = 0; i <= n; i++) e.push([F + open, low - (low - brow - 0.12) * i / n]); for (let i = 1; i < n; i++) e.push([F + open * (1 - 2 * i / n), up() ]); for (let i = 0; i <= n; i++) e.push([F - open, brow + 0.12 + (low - brow - 0.12) * i / n]);
  if (rim) { const L = q => { const p = onHead(q[0], q[1], r + 0.003); return [p[0], p[1] - 1.24, p[2]]; }; add(H, tube(e.map(L), 0.012, false, 80), rim); const b = []; for (let i = 0; i <= 20; i++) b.push(L([F + open + (Math.PI * 2 - open * 2) * i / 20, low])); add(H, tube(b, 0.012, false, 60), rim); }
  return h;
}
function shoulders(B, mat, rim, big = 1) { // three overlapping plates a side
  for (const [b, s] of [[B.armL, 1], [B.armR, -1]]) { const g = group(b, s * 0.004, 0.012, 0, 0, 0, -s * 0.42); g.scale.setScalar(big);
    for (let i = 2; i >= 0; i--) { const r = 0.098 - i * 0.006, y = -i * 0.036, a = 1.5; add(g, sph(r, 26, 10, 0, Math.PI * 2, 0, a), mat, s * i * 0.008, y, 0).scale.set(0.98, 0.72, 1.02); add(g, donut(r * Math.sin(a), 0.006, 28), rim, s * i * 0.008, y + r * Math.cos(a) * 0.72, 0, Math.PI / 2); } }
}
function bracers(B, mat, rim) { for (const [b, s] of [[B.foreL, 1], [B.foreR, -1]]) { const g = group(b, s * 0.03, -0.115, 0.004, 0, 0, s * 0.17); add(g, cyl(0.066, 0.05, 0.13, 22), mat); add(g, donut(0.066, 0.006, 26), rim, 0, 0.065, 0, Math.PI / 2); add(g, donut(0.051, 0.006, 26), rim, 0, -0.065, 0, Math.PI / 2); } }
function knees(B, mat, rim) { for (const [b, s] of [[B.shinL, 1], [B.shinR, -1]]) { add(b, ball(0.062, 20, 12), mat, 0, 0.035, 0.03).scale.set(1, 1.05, 0.75); } }
function cape(B, mat, trim, len = 0.86, wide = 1) { // hangs from the shoulders, folds deepen towards the hem
  const g = new THREE.PlaneGeometry(0.34, len, 22, 14), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const t = 0.5 - a.getY(i) / len, u = a.getX(i) / 0.17, x = u * 0.17 * (1 + t * 0.75) * wide; a.setXYZ(i, x, -t * len, -0.02 - 0.07 * t + 0.05 * u * u * (1 - t * 0.7) + Math.sin(u * 9) * 0.02 * t); }
  g.computeVertexNormals(); const m = add(B.cape, g, mat); m.userData.trim = trim;
  const hem = []; for (let i = 0; i <= 22; i++) { const u = i / 11 - 1; hem.push([u * 0.17 * 1.75 * wide, -len, -0.09 + 0.05 * u * u * 0.3 + Math.sin(u * 9) * 0.02]); } if (trim) add(B.cape, tube(hem, 0.009, false, 44), trim);
  add(B.chest, tube([[-0.17, 0.32, -0.08], [-0.1, 0.325, 0.07], [0, 0.29, 0.125], [0.1, 0.325, 0.07], [0.17, 0.32, -0.08]], 0.011), trim || mat);
}
function robe(B, mat, trim, y1, r1) { // long skirt that swings with the legs
  const n = 48, g = new THREE.CylinderGeometry(1, 1, 1, n, 8, true), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const t = 0.5 - a.getY(i), an = Math.atan2(a.getX(i), a.getZ(i)), r = 0.18 + (r1 - 0.18) * t ** 0.8, f = 1 + 0.07 * t * Math.sin(an * 11); a.setXYZ(i, Math.sin(an) * r * f * 1.06, 0.86 + (y1 - 0.86) * t, Math.cos(an) * r * f * 0.86); }
  g.computeVertexNormals(); add(B.hips, g, mat, 0, -0.8, 0).userData.skirt = true;
  const hem = []; for (let i = 0; i < 48; i++) { const an = i / 48 * Math.PI * 2, f = 1 + 0.07 * Math.sin(an * 11); hem.push([Math.sin(an) * r1 * f * 1.06, y1, Math.cos(an) * r1 * f * 0.86]); } add(B.hips, tube(hem, 0.013, true, 144), trim, 0, -0.8, 0).userData.skirt = true;
}
function gorget(B, mat, rim) { const g = add(B.chest, lathe([[0.15, 0.285], [0.118, 0.325], [0.092, 0.352], [0.088, 0.385]]), mat); g.scale.z = 0.92; add(B.chest, donut(0.089, 0.007), rim, 0, 0.385, 0, Math.PI / 2).scale.y = 0.92; }
function fist(bone, s) { // closed hand around the grip
  const h = group(bone, s * 0.056, -0.232, 0.006, -0.5);
  add(h, ball(0.044, 14, 10).scale(0.8, 1, 1.05), skin); const f = new THREE.CapsuleGeometry(0.0128, 0.032, 3, 8);
  for (let i = 0; i < 4; i++) add(h, f, skin, -s * 0.026, 0, 0.032 - i * 0.021, 0, 0, 0.15 * s);
  add(h, f, skin, -s * 0.008, 0.03, 0.03, 0, 0, 1.2); return h;
}
function sword(hand, lvl, big = 1) {
  const w = group(hand, -0.012), rim = lvl >= 2 ? gold : dim; w.scale.setScalar(big);
  add(w, cyl(0.016, 0.018, 0.19, 12), hide, 0, 0, 0, Math.PI / 2); for (let i = -3; i < 4; i++) add(w, donut(0.018, 0.003, 14), gold, 0, 0, i * 0.024);
  add(w, ball(0.028, 16, 10), gold, 0, 0, -0.112); add(w, donut(0.02, 0.005, 16), rim, 0, 0, -0.112, 0, Math.PI / 2);
  add(w, tube([[0, -0.115, 0.115], [0, -0.06, 0.1], [0, 0, 0.098], [0, 0.06, 0.1], [0, 0.115, 0.115]], 0.0145, false, 20), rim); for (const s of [-1, 1]) add(w, ball(0.02, 12, 8), gold, 0, s * 0.118, 0.117);
  add(w, bladeGeo, lvl >= 3 ? goldBlade : steel, 0, 0, 0.106);
}
function hairstyle(H, style, covered) {
  if (style === 'tail') { add(H, donut(0.036, 0.013, 20), sun, 0, 0.335, -0.255, 0.5); add(H, ball(0.06, 18, 12), hair, 0, 0.31, -0.285).scale.set(1, 1.1, 0.9); add(H, tube([[0, 0.3, -0.29], [0, 0.18, -0.33], [0.01, 0.06, -0.3], [0, -0.05, -0.31]], 0.042), hair); add(H, ball(0.043, 14, 10), hair, 0, -0.055, -0.31).scale.set(1, 1.7, 1); }
  if (style === 'long') { const F = Math.PI / 2, g = sph(0.247, 40, 18, F + 1.05, Math.PI * 2 - 2.1, covered ? 1.7 : 1.35, covered ? 0.75 : 1.1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), an = Math.atan2(a.getX(i), a.getZ(i)), k = 1 + Math.sin(an * 22) * 0.012; if (y < 0) { const r = 0.247 / Math.hypot(a.getX(i), a.getZ(i)); a.setX(i, a.getX(i) * (1 + (r - 1) * 0.75) * k); a.setZ(i, a.getZ(i) * (1 + (r - 1) * 0.75) * k); a.setY(i, y * (1.28 + 0.1 * Math.sin(an * 5))); } } g.computeVertexNormals(); add(H, g, hair, 0, 0.33, -0.02); }
  if (style === 'beard' || style === 'wise') { const F = Math.PI / 2, wise = style === 'wise', g = sph(0.206, 34, 16, F - 1.15, 2.3, 1.9, 1.1), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), k = 1 + 0.07 * smooth(1.2, 0.5, Math.abs(Math.atan2(x, a.getZ(i)))) + Math.sin(x * 160) * 0.008; const mouth = smooth(0.055, 0.03, Math.abs(x)) * smooth(-0.095, -0.075, y); a.setXYZ(i, x * k, y * k * (wise ? 1 + smooth(0.13, 0, Math.abs(x)) * 0.75 : 1.02) - mouth * 0.02, a.getZ(i) * k * (1 - mouth * 0.06)); }
    g.computeVertexNormals(); add(H, g, hair, 0, 0.265, -0.002); for (const s of [-1, 1]) add(H, tube([[s * 0.006, 0.198, 0.198], [s * 0.04, 0.196, 0.196], [s * 0.078, 0.172, 0.18]], 0.0125, false, 14), hair); }
}
function spikes(H, list, r, h) { for (const [phi, th] of list) { const g = new THREE.ConeGeometry(r, h, 7).translate(0, h * 0.4, 0), m = add(H, g, hair, ...onHead(phi, th, 0.2).map((v, i) => (i === 1 ? v - 1.24 : v))), n = V3(...onHead(phi, th, 1)).sub(V3(...HC)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), n.add(V3(0, 0.35, -0.2)).normalize()); } }
function ownhair(H, style) { // whole new hairstyles on a shaved head
  const around = []; for (let ring = 0; ring < 5; ring++) for (let i = 0, n = [1, 6, 10, 13, 12][ring]; i < n; i++) { const phi = i / n * Math.PI * 2 + ring, th = ring * 0.36; if (Math.sin(phi) > 0.25 && th > 1.2) continue; around.push([phi, th]); }
  if (style === 'spiky') spikes(H, around, 0.062, 0.2);
  if (style === 'curly') for (const [phi, th] of around) { const p = onHead(phi, th, 0.225); add(H, ball(0.068, 12, 8), hair, p[0], p[1] - 1.24, p[2]); }
  if (style === 'mohawk') { const pts = []; for (let i = 0; i <= 20; i++) { const a = 0.35 + 2.35 * i / 20, k = i % 2 ? 0.42 : 0.35; pts.push([Math.cos(a) * k, Math.sin(a) * k]); } for (let i = 20; i >= 0; i--) { const a = 0.35 + 2.35 * i / 20; pts.push([Math.cos(a) * 0.2, Math.sin(a) * 0.2]); } add(H, plate(pts, 0.05, 0.012), hair, 0, 0.33, -0.035).rotation.y = -Math.PI / 2; }
}
const purple = M('#5b2a9a', 0.75), pink = M('#f07fb0', 0.7), dark = M('#14141c', 0.12, 0.3), fire = M('#ff9a2e', 0.4, 0, 1), light = M('#fff2b0', 0.3, 0, 0.8), leaf = M('#4f9a45', 0.7);
function wearHat(H, id, T, D) {
  const Y = 0.33, Z = -0.035;
  if (id === 'cap') { add(H, sph(0.24, 36, 14, 0, Math.PI * 2, 0, 1.4), T, 0, Y + 0.012, Z); const b = add(H, cyl(0.17, 0.17, 0.018, 34), D, 0, Y + 0.075, Z + 0.215, 0.16); b.scale.z = 1.05; add(H, ball(0.02, 12, 8), D, 0, Y + 0.252, Z); add(H, plate([[-0.03, 0.05], [0.01, 0.01], [-0.012, 0.01], [0.022, -0.05], [-0.012, -0.012], [0.012, -0.008]], 0.012, 0.004), sun, 0, Y + 0.15, Z + 0.2, -0.65); }
  if (id === 'party') { const g = group(H, 0, Y + 0.17, Z - 0.01, -0.12); add(g, new THREE.ConeGeometry(0.15, 0.36, q(28, 9)).translate(0, 0.18, 0), pink); for (const y of [0.06, 0.15, 0.24]) add(g, donut(0.152 * (1 - y / 0.36), 0.013, 28), y === 0.15 ? sun : glowB, 0, y, 0, Math.PI / 2); add(g, ball(0.045, 14, 10), sun, 0, 0.37, 0); add(H, tube([[-0.16, Y + 0.12, 0], [-0.2, 0.2, 0.06], [-0.1, 0.03, 0.14], [0, 0, 0.17], [0.1, 0.03, 0.14], [0.2, 0.2, 0.06], [0.16, Y + 0.12, 0]], 0.0035), white); }
  if (id === 'flower') { const g = group(H, 0, Y + 0.09, Z, -0.14); add(g, donut(0.232, 0.016, 48), leaf, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, f = group(g, Math.sin(a) * 0.243, 0.012, Math.cos(a) * 0.243, 0, a), m = [pink, white, sun][i % 3]; for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2; add(f, ball(0.021, 10, 7), m, Math.sin(b) * 0.026, Math.cos(b) * 0.026, 0.008).scale.z = 0.5; } add(f, ball(0.014, 10, 7), i % 3 === 2 ? hide : gold, 0, 0, 0.018); } }
  if (id === 'headset') { const g = group(H, 0, Y - 0.02, Z); add(g, new THREE.TorusGeometry(0.29, 0.02, 8, q(40, 12), Math.PI), black); add(g, new THREE.TorusGeometry(0.29, 0.0225, 8, q(40, 12), Math.PI * 0.6), T).rotation.z = Math.PI * 0.2; for (const s of [-1, 1]) { add(g, cyl(0.082, 0.082, 0.06, 28), black, s * 0.262, -0.01, 0.02, 0, 0, Math.PI / 2); add(g, donut(0.07, 0.011, 30), T, s * 0.294, -0.01, 0.02, 0, Math.PI / 2); add(g, plate([[0.01, 0.045], [-0.028, -0.006], [-0.004, -0.006], [-0.012, -0.045], [0.028, 0.01], [0.004, 0.01]], 0.01, 0.003), sun, s * 0.296, -0.01, 0.02, 0, Math.PI / 2); } add(g, tube([[0.27, -0.06, 0.04], [0.25, -0.15, 0.14], [0.13, -0.17, 0.235]], 0.009, false, 18), black); add(g, ball(0.024, 12, 8), black, 0.12, -0.17, 0.237); }
  if (id === 'tophat') { const g = group(H, 0, Y + 0.02, Z, -0.12); add(g, lathe([[0, 0.45], [0.2, 0.45], [0.212, 0.44], [0.205, 0.28], [0.226, 0.09], [0.33, 0.082], [0.352, 0.105], [0.345, 0.07], [0.215, 0.065]], 48), black); add(g, cyl(0.219, 0.229, 0.065, 44), T, 0, 0.13, 0); add(g, donut(0.024, 0.006, 4), gold, 0, 0.13, 0.229); }
  if (id === 'horns') { add(H, sph(0.246, 40, 14, 0, Math.PI * 2, 0, 1.36), steel, 0, Y + 0.01, Z); add(H, donut(0.243, 0.02, 48), gold, 0, Y + 0.065, Z, Math.PI / 2); add(H, tube([[0, Y + 0.07, Z - 0.245], [0, Y + 0.262, Z], [0, Y + 0.07, Z + 0.245]], 0.016), gold); for (const s of [-1, 1]) { const g = group(H, s * 0.22, Y + 0.12, Z); add(g, donut(0.05, 0.016, 22), gold, 0, 0, 0, 0, Math.PI / 2); add(g, tube([[0, 0, 0], [s * 0.09, 0.02, 0], [s * 0.15, 0.09, 0.01]], 0.04, false, 14), cream); const c = add(g, new THREE.ConeGeometry(0.041, 0.17, q(14, 7)).translate(0, 0.075, 0), cream, s * 0.148, 0.085, 0.01); c.rotation.z = -s * 0.25; } }
  if (id === 'halo') { const m = add(H, donut(0.17, 0.02, 56), light, 0, Y + 0.38, Z - 0.02, Math.PI / 2 - 0.14); m.scale.z = 1.1; }
  if (id === 'crown') { const c = group(H, 0, Y + 0.12, Z, -0.12); add(c, cyl(0.228, 0.234, 0.075, 44), gold); for (const y of [-0.036, 0.036]) add(c, donut(0.232, 0.009, 44), gold, 0, y, 0, Math.PI / 2); add(c, sph(0.215, 26, 10, 0, Math.PI * 2, 0, 1.5), T, 0, 0.0, 0).scale.y = 0.75; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(c, new THREE.ConeGeometry(0.045, 0.13, 4), gold, Math.sin(a) * 0.226, 0.095, Math.cos(a) * 0.226); add(c, ball(0.018, 12, 8), gold, Math.sin(a) * 0.226, 0.168, Math.cos(a) * 0.226); add(c, ball(0.017, 12, 8), [glowG, pink, glowB][i % 3], Math.sin(a) * 0.236, 0, Math.cos(a) * 0.236).scale.z = 0.6; } }
}
function wearFace(H, id, T) {
  const ey = 0.276; if (id === 'patch') { add(H, sph(0.052, 20, 8, 0, Math.PI * 2, 0, 1.3).scale(1, 0.45, 1), black, 0.081, ey, 0.196, Math.PI / 2, 0, -0.32); add(H, tube([[0.1, ey + 0.045, 0.19], [-0.05, ey + 0.115, 0.2], [-0.19, ey + 0.13, 0.05], [-0.15, ey + 0.09, -0.2], [0.1, ey, -0.25], [0.215, ey - 0.02, 0.02], [0.13, ey - 0.005, 0.17]], 0.007, false, 50), black); return; }
  if (id === 'none') return; const shades = id === 'shades', mask = id === 'mask';
  for (const s of [-1, 1]) { const g = group(H, s * 0.081, ey, mask ? 0.189 : 0.214, 0, s * 0.33);
    if (shades) { add(g, plate([[-0.056, 0.036], [0.058, 0.04], [0.054, -0.022], [0.022, -0.046], [-0.03, -0.042], [-0.054, -0.012]].map(([x, y]) => [x * s, y]), 0.012, 0.006), dark); }
    else add(g, donut(mask ? 0.062 : 0.056, mask ? 0.021 : 0.0075, 32), mask ? T : black).scale.set(1.05, mask ? 0.95 : 1, mask ? 0.8 : 1);
    add(H, tube(mask ? [[s * 0.135, ey, 0.17], [s * 0.2, ey + 0.01, 0.07], [s * 0.215, ey + 0.02, -0.05]] : [[s * 0.135, ey + 0.015, 0.193], [s * 0.2, ey + 0.015, 0.1], [s * 0.222, ey + 0.01, -0.02]], mask ? 0.022 : 0.007, false, 16), mask ? T : black); }
  add(H, tube([[-0.03, ey + 0.012, mask ? 0.208 : 0.224], [0, ey + 0.02, mask ? 0.214 : 0.229], [0.03, ey + 0.012, mask ? 0.208 : 0.224]], mask ? 0.02 : shades ? 0.009 : 0.0065, false, 10), mask ? T : black);
}
function wearBack(B, id, T, D) {
  const C = B.chest;
  if (id === 'royal') { cape(B, purple, gold, 0.98, 1.3); add(C, lathe([[0.215, 0.22], [0.225, 0.25], [0.19, 0.31], [0.12, 0.36], [0.11, 0.33]], 36), white).scale.z = 0.82; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; add(C, ball(0.011, 8, 6), black, Math.sin(a) * 0.212, 0.268, Math.cos(a) * 0.174); } return; }
  if (id === 'none') return; const strap = m => { for (const s of [-1, 1]) add(C, tube([[s * 0.11, 0.29, -0.14], [s * 0.125, 0.345, 0], [s * 0.125, 0.25, 0.135], [s * 0.14, 0.08, 0.13], [s * 0.18, 0.02, -0.02], [s * 0.12, 0.02, -0.16]], 0.014, false, 44), m); };
  if (id === 'pack') { strap(hide); const g = group(C, 0, 0.13, -0.225); add(g, plate([[-0.14, -0.16], [0.14, -0.16], [0.15, 0.1], [0.1, 0.18], [-0.1, 0.18], [-0.15, 0.1]], 0.12, 0.025), T); add(g, plate([[-0.095, -0.12], [0.095, -0.12], [0.095, 0.02], [-0.095, 0.02]], 0.06, 0.018), D, 0, 0, -0.08); add(g, cyl(0.045, 0.045, 0.32, 20), cream, 0, 0.225, 0, 0, 0, Math.PI / 2); add(g, plate([[-0.02, -0.03], [0.02, -0.03], [0.02, 0.03], [-0.02, 0.03]], 0.02, 0.004), gold, 0, 0.01, -0.115); }
  if (id === 'jet') { strap(black); const g = group(C, 0, 0.12, -0.225); add(g, plate([[-0.07, -0.13], [0.07, -0.13], [0.07, 0.13], [-0.07, 0.13]], 0.07, 0.015), dim); for (const s of [-1, 1]) { const t = group(g, s * 0.105, 0, -0.02); add(t, cyl(0.075, 0.075, 0.3, 24), T); add(t, sph(0.075, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 0.15, 0).scale.y = 1.2; for (const y of [0.1, -0.1]) add(t, donut(0.076, 0.009, 26), gold, 0, y, 0, Math.PI / 2); add(t, cyl(0.045, 0.068, 0.07, 20), dim, 0, -0.18, 0); add(t, new THREE.ConeGeometry(0.05, 0.17, q(16, 7)), fire, 0, -0.28, 0, Math.PI); } }
  if (id === 'wings') for (const s of [-1, 1]) { const g = group(C, s * 0.05, 0.22, -0.165, 0.1, s * 0.5, 0); add(g, tube([[0, 0, 0], [s * 0.2, 0.17, -0.02], [s * 0.44, 0.24, 0]], 0.026, false, 20), white); for (let i = 0; i < 8; i++) { const t = i / 7, x = 0.06 + t * 0.38, y = 0.05 + Math.sqrt(t) * 0.18, l = 0.3 + Math.sin(t * 2.4) * 0.26, f = add(g, sph(1, 14, 8), i % 2 ? white : cream, s * (x + 0.05 * t), y - l * 0.45, -0.004 * i); f.scale.set(0.045, l * 0.55, 0.014); f.rotation.z = s * (0.12 + t * 0.55); } }
}
function dress(B, cls, team, lvl, look) {
  const T = teamM[team], D = deep[team], rim = lvl >= 2 ? gold : dim, H = B.head, C = B.chest, W = design(look, cls), { style, under: hat } = W;
  for (const s of [-1, 1]) { const g = ball(1, 26, 18), e = add(H, g, eye, s * 0.079, 0.276, 0.17, -0.03, s * 0.36); e.scale.set(0.037, 0.044, 0.032); e.userData.eye = true;
    add(H, tube([[s * 0.036, 0.298, 0.2], [s * 0.056, 0.318, 0.2], [s * 0.084, 0.323, 0.19], [s * 0.112, 0.308, 0.172], [s * 0.126, 0.298, 0.158]], 0.0045, false, 16), black); }
  if (OWNHAIR.has(style)) { if (!hat) ownhair(H, style); else if (style === 'curly') for (let i = 0; i < 11; i++) { const p = onHead(Math.PI + i / 10 * Math.PI, 1.75, 0.215); add(H, ball(0.055, 12, 8), hair, p[0], p[1] - 1.24, p[2]); } }
  else if (style === 'bun') { add(H, ball(0.095, 18, 12), hair, 0, hat ? 0.2 : 0.56, hat ? -0.27 : -0.14); add(H, donut(0.062, 0.017, 24), T, 0, hat ? 0.22 : 0.5, hat ? -0.225 : -0.115, hat ? 0.2 : Math.PI / 2 - 0.4); }
  else if (!(hat && (style === 'tail' || style === 'long'))) hairstyle(H, style, hat); else if (style === 'tail') { add(H, tube([[0, 0.2, -0.26], [0, 0.1, -0.29], [0.01, 0, -0.27], [0, -0.09, -0.28]], 0.038), hair); add(H, ball(0.0385, 14, 10), hair, 0, -0.09, -0.28).scale.set(1, 1.8, 1); } else for (const s of [-1, 1]) add(H, tube([[s * 0.17, 0.24, -0.09], [s * 0.18, 0.08, -0.1], [s * 0.14, -0.05, -0.12]], 0.055), hair);
  const R = fist(B.foreR, -1), L = fist(B.foreL, 1);
  if (W.hat !== 'none') wearHat(H, W.hat, T, D); wearFace(H, W.face, T); wearBack(B, W.back, T, D);
  const K = W.hat === 'none' ? H : new THREE.Group(); if (W.back !== 'none') B = { ...B, cape: new THREE.Group() }; // shop things replace the outfit's own hat and cape
  if (cls === 'knight') {
    gorget(B, steel, rim); shoulders(B, steel, rim); bracers(B, steel, rim); knees(B, steel, rim); sword(R, lvl); cape(B, T, lvl >= 2 ? gold : null, 0.8);
    const sh = group(B.foreL, 0.1, -0.13, 0.02, 0, Math.PI / 2), pts = []; for (let i = 0; i <= 10; i++) pts.push([-0.17 + 0.34 * i / 10, 0.2 + 0.012 * Math.cos(i / 10 * Math.PI * 2)]); for (const [x, y] of [[0.172, 0.02], [0.14, -0.1], [0.075, -0.2], [0, -0.265], [-0.075, -0.2], [-0.14, -0.1], [-0.172, 0.02]]) pts.push([x, y]);
    add(sh, plate(pts, 0.018, 0.012), rim); add(sh, plate(pts.map(([x, y]) => [x * 0.87, y * 0.87 - 0.004]), 0.034, 0.006), T); add(sh, plate([[-0.02, 0.16], [0.02, 0.16], [0.02, -0.2], [-0.02, -0.2]], 0.05, 0.003), white); add(sh, plate([[-0.13, 0.06], [0.13, 0.06], [0.13, 0.02], [-0.13, 0.02]], 0.05, 0.003), white); add(sh, ball(0.028, 16, 10), gold, 0, 0.04, 0.03);
    if (lvl >= 3) { const c = group(K, 0, 0.44, -0.035, -0.12); add(c, cyl(0.226, 0.232, 0.035, 40).translate(0, 0, 0), gold); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(c, new THREE.ConeGeometry(0.03, 0.07, 4), gold, Math.sin(a) * 0.222, 0.048, Math.cos(a) * 0.222); add(c, ball(0.011, 10, 8), i % 2 ? T : white, Math.sin(a) * 0.222, 0.088, Math.cos(a) * 0.222); } }
  }
  if (cls === 'attacker') {
    const h = shell(K, steel, rim); const crest = []; for (let i = 0; i <= 18; i++) { const a = 0.62 + 1.95 * i / 18; crest.push([Math.cos(a) * 0.36, Math.sin(a) * 0.36]); } for (let i = 18; i >= 0; i--) { const a = 0.62 + 1.95 * i / 18; crest.push([Math.cos(a) * 0.245, Math.sin(a) * 0.245]); }
    add(h, plate(crest, 0.03, 0.012), T, 0, 0, 0, 0, -Math.PI / 2); add(h, new THREE.TorusGeometry(0.25, 0.012, 8, 40, 2.6), gold, 0, 0, 0, 0, -Math.PI / 2, 0).rotation.set(0, -Math.PI / 2, 0); add(K, plate([[-0.014, 0.05], [0.014, 0.05], [0.01, -0.05], [-0.01, -0.05]], 0.012), rim, 0, 0.375, 0.205, -0.15);
    gorget(B, steel, rim); shoulders(B, steel, gold, 1.1); bracers(B, steel, gold); knees(B, steel, gold); cape(B, T, gold, 0.92, 1.1); sword(R, lvl, 1.12); sword(L, lvl, 0.8);
  }
  if (cls === 'medic') {
    shell(K, white, T, { open: 0.95, brow: 0.98, r: 0.252 }); cross(K, green, 0.075, 0, 0.5, 0.17, -0.85); robe(B, white, T, 0.36, 0.25);
    add(C, plate([[-0.05, -0.075], [0.05, -0.075], [0.05, 0.075], [-0.05, 0.075]], 0.004), white, 0.09, 0.2, 0.118, 0, 0.25); cross(C, green, 0.07, 0.09, 0.2, 0.128, 0, 0.25);
    add(C, tube([[-0.13, 0.32, 0.075], [-0.05, 0.24, 0.142], [0.05, 0.13, 0.152], [0.14, 0.02, 0.142], [0.215, -0.05, 0.03], [0.14, 0.02, -0.15], [0.05, 0.13, -0.155], [-0.05, 0.24, -0.135], [-0.13, 0.32, -0.08], [-0.15, 0.352, 0]], 0.013, true, 80), hide);
    const bag = group(B.hips, 0.24, -0.06, 0.02, 0, 0, 0.12); add(bag, plate([[-0.09, -0.075], [0.09, -0.075], [0.09, 0.075], [-0.09, 0.075]], 0.06, 0.012), hide, 0, 0, 0, 0, Math.PI / 2); add(bag, plate([[-0.092, -0.01], [0.092, -0.01], [0.092, 0.078], [-0.092, 0.078]], 0.072, 0.012), M('#8a5430', 0.55, 0, 0, 4), 0, 0.006, 0, 0, Math.PI / 2); cross(bag, white, 0.07, 0.056, 0.035, 0, 0, Math.PI / 2); for (const z of [-0.06, 0, 0.06]) add(B.hips, cyl(0.016, 0.016, 0.06, 12), z ? glowG : glowB, -0.19 - Math.abs(z) * -0.3, 0.035, z + 0.02);
    const w = group(R, -0.012); add(w, cyl(0.015, 0.019, 1.2, 12), wood, 0, 0, 0.12, Math.PI / 2); for (const z of [0.66, 0.6, -0.42]) add(w, donut(0.019, 0.006, 16), rim, 0, 0, z);
    add(w, tube([[0, 0.012, 0.7], [0, 0.085, 0.76], [0, 0.09, 0.86], [0, 0.02, 0.92], [0, -0.06, 0.89], [0, -0.075, 0.8]], 0.014, false, 30), rim); add(w, new THREE.OctahedronGeometry(0.05 + lvl * 0.006, 1), lvl >= 3 ? goldBlade : glowG, 0, 0.005, 0.82).scale.z = 1.25;
  }
  if (cls === 'speedster') {
    const band = add(K, donut(0.226, 0.017, 48), T, 0, 0.4, -0.032, Math.PI / 2 - 0.2); band.scale.set(1.02, 1, 1.6); for (const s of [-1, 1]) { const g = group(K, s * 0.068, 0.445, 0.158, -0.42, s * 0.36); add(g, cyl(0.053, 0.056, 0.035, 26), black, 0, 0, 0, Math.PI / 2); add(g, donut(0.052, 0.009, 28), rim, 0, 0, 0.018); add(g, sph(0.052, 22, 8, 0, Math.PI * 2, 0, 1.2).scale(1, 0.4, 1), glass, 0, 0, 0, Math.PI / 2); }
    const wrap = add(C, donut(0.1, 0.034), sun, 0, 0.35, 0, Math.PI / 2 + 0.12); wrap.scale.set(1.1, 1, 1.15); add(C, donut(0.108, 0.024), sun, 0.004, 0.318, 0.01, Math.PI / 2 + 0.3);
    for (const [x, l, r] of [[0.05, 0.5, 0.14], [-0.05, 0.4, -0.12]]) { const g = new THREE.PlaneGeometry(0.085, l, 3, 12), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = 0.5 - a.getY(i) / l; a.setXYZ(i, a.getX(i) * (1 + t * 0.3), -t * l, -0.03 - Math.sin(t * 7) * 0.03); } g.computeVertexNormals(); add(B.cape, g, sun, x, 0.02, 0, 0.1, 0, r); }
    add(C, plate([[0.02, 0.09], [-0.055, -0.012], [-0.008, -0.012], [-0.026, -0.09], [0.055, 0.02], [0.008, 0.02], [0.045, 0.09]], 0.012, 0.004), sun, -0.075, 0.2, 0.128, -0.1, -0.15).scale.setScalar(0.75);
    const f = [[0, 0], [-0.03, 0.08], [-0.17, 0.14], [-0.13, 0.1], [-0.15, 0.075], [-0.1, 0.06], [-0.11, 0.03], [-0.05, 0.02]]; for (const [b, s] of [[B.shinL, 1], [B.shinR, -1]]) { add(b, plate(f, 0.008, 0.004), white, s * 0.062, -0.24, -0.03, 0, s > 0 ? -2.4 : -0.74).scale.setScalar(1.15); add(b, donut(0.075, 0.012), rim, 0, -0.17, -0.004, Math.PI / 2); }
    bracers(B, black, sun); sword(R, lvl, 0.82);
  }
  if (cls === 'archer') {
    const h = shell(K, D, rim, { open: 1.02, brow: 0.9, low: 2.15, r: 0.256 }); add(h, new THREE.ConeGeometry(0.17, 0.3, 24, 1, true), D, 0, 0.09, -0.24, -2.15); add(C, lathe([[0.215, 0.23], [0.19, 0.29], [0.13, 0.34], [0.1, 0.375]]), D).scale.z = 0.78; add(C, donut(0.215, 0.009, 44), rim, 0, 0.23, 0, Math.PI / 2).scale.y = 0.78;
    for (const [x, m] of [[0, white], [0.03, T]]) add(K, plate([[0, 0], [0.03, 0.06], [0.026, 0.17], [0, 0.23], [-0.018, 0.12]], 0.004, 0.003), m, 0.2 - x * 0.4, 0.42 + x, -0.06, -0.5, Math.PI / 2, 0.1);
    const q = group(C, -0.06, 0.12, -0.185, 0.12, 0, -0.42); add(q, cyl(0.058, 0.045, 0.42, 22), hide); for (const y of [0.2, 0.02, -0.19]) add(q, donut(0.06 - (0.2 - y) * 0.03, 0.008, 26), rim, 0, y, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.sin(a) * 0.03, z = Math.cos(a) * 0.03, y = 0.3 + (i % 3) * 0.018; add(q, cyl(0.0045, 0.0045, 0.3, 6), wood, x, y - 0.08, z); for (let k = 0; k < 3; k++) add(q, plate([[0, -0.035], [0.018, -0.02], [0.018, 0.03], [0, 0.04]], 0.001, 0.001), i % 2 ? white : T, x, y + 0.04, z, 0, k * 2.1); }
    add(C, tube([[0.13, 0.32, 0.075], [0.05, 0.24, 0.142], [-0.05, 0.13, 0.15], [-0.14, 0.02, 0.14], [-0.2, -0.02, 0], [-0.1, 0.05, -0.15], [0.05, 0.24, -0.14], [0.13, 0.32, -0.07]], 0.013, true, 70), hide);
    bracers(B, hide, rim); const w = group(L, 0.012, 0, 0, 0.5), bow = [[0, 0.5, -0.12], [0, 0.44, -0.03], [0, 0.28, 0.06], [0, 0.1, 0.03], [0, 0, 0.005], [0, -0.1, 0.03], [0, -0.28, 0.06], [0, -0.44, -0.03], [0, -0.5, -0.12]];
    add(w, tube(bow, 0.0145, false, 60), lvl >= 3 ? goldBlade : wood); add(w, cyl(0.021, 0.021, 0.13, 14), hide); for (const y of [0.09, -0.09]) add(w, donut(0.02, 0.006, 16), rim, 0, y, 0.026, Math.PI / 2); add(w, tube([[0, 0.495, -0.115], [0, 0, -0.118], [0, -0.495, -0.115]], 0.003, false, 4), cream);
  }
  if (cls === 'guardian') {
    const h = shell(K, steel, rim, { open: 0.72, brow: 1.18, low: 2.2, r: 0.258 }); add(h, new THREE.TorusGeometry(0.26, 0.016, 8, 40, Math.PI), rim, 0, 0, 0).rotation.set(0, Math.PI / 2, 0); add(K, plate([[-0.016, 0.07], [0.016, 0.07], [0.012, -0.055], [-0.012, -0.055]], 0.014), rim, 0, 0.34, 0.222, -0.05);
    for (const s of [-1, 1]) { add(h, tube([[s * 0.24, 0.05, 0.02], [s * 0.34, 0.09, 0.03], [s * 0.37, 0.2, 0.04], [s * 0.33, 0.3, 0.06]], 0.028, false, 24), cream); add(h, ball(0.028, 12, 8), gold, s * 0.33, 0.3, 0.06).scale.y = 1.6; add(h, donut(0.045, 0.014, 22), gold, s * 0.245, 0.05, 0.02, 0, Math.PI / 2); }
    gorget(B, steel, gold); shoulders(B, steel, gold, 1.38); bracers(B, steel, gold); knees(B, steel, gold); cape(B, D, rim, 0.7, 1.15);
    const sh = group(B.foreL, 0.12, -0.08, 0.06, 0, Math.PI / 2), o = [[-0.24, 0.36], [0, 0.42], [0.24, 0.36], [0.255, 0], [0.21, -0.36], [0, -0.46], [-0.21, -0.36], [-0.255, 0]], sc = (a, b) => o.map(([x, y]) => [x * a, y * b]);
    add(sh, plate(o, 0.024, 0.016), rim); add(sh, plate(sc(0.88, 0.92), 0.044, 0.008), T); add(sh, plate(sc(0.5, 0.56), 0.062, 0.006), rim); add(sh, plate(sc(0.42, 0.5), 0.07, 0.006), D); add(sh, ball(0.06, 22, 14), gold, 0, 0, 0.035).scale.z = 0.8; for (const [x, y] of [[-0.18, 0.28], [0.18, 0.28], [-0.17, -0.26], [0.17, -0.26]]) add(sh, ball(0.016, 12, 8), gold, x, y, 0.03);
    const w = group(R, -0.012); add(w, cyl(0.017, 0.019, 0.62, 12), wood, 0, 0, 0.14, Math.PI / 2); for (const z of [-0.15, 0.3]) add(w, donut(0.02, 0.007, 16), gold, 0, 0, z); add(w, ball(0.085, 20, 14), lvl >= 3 ? goldBlade : steel, 0, 0, 0.47); for (let i = 0; i < 6; i++) add(w, plate([[-0.05, 0.05], [0.05, 0.05], [0.065, 0.13], [-0.065, 0.13]], 0.012, 0.004), lvl >= 3 ? goldBlade : steel, 0, 0, 0.47, 0, 0, 0).rotation.set(0, Math.PI / 2, i * Math.PI / 3, 'ZYX');
  }
  if (cls === 'wizard') {
    const h = group(K, 0, 0.385, -0.035, -0.2), bend = lathe([[0.42, 0], [0.4, 0.012], [0.25, 0.05], [0.232, 0.07], [0.2, 0.18], [0.14, 0.33], [0.085, 0.48], [0.03, 0.62], [0, 0.66]], 44), a = bend.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = Math.max(0, y - 0.25), an = Math.atan2(a.getX(i), a.getZ(i)); a.setZ(i, a.getZ(i) - t * t * 1.5); a.setX(i, a.getX(i) + t * t * 0.5); if (y < 0.03) a.setY(i, y + Math.sin(an * 2 + 0.6) * 0.03); } bend.computeVertexNormals();
    add(h, bend, D); add(h, cyl(0.236, 0.243, 0.05, 40), gold, 0, 0.075, 0); const st = []; for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5, r = i % 2 ? 0.022 : 0.052; st.push([Math.sin(an) * r, Math.cos(an) * r]); } add(h, plate(st, 0.012), goldBlade, 0, 0.085, 0.25, -0.1); for (const [x, y, z, s] of [[0.15, 0.2, 0.12, 0.6], [-0.1, 0.28, 0.13, 0.7], [0.02, 0.4, 0.075, 0.5]]) add(h, plate(st, 0.008), gold, x, y, z, -0.35, x * 5).scale.setScalar(s);
    robe(B, D, gold, 0.12, 0.3); add(C, lathe([[0.225, 0.23], [0.19, 0.3], [0.12, 0.35]]), T).scale.z = 0.78; add(C, donut(0.225, 0.011, 44), gold, 0, 0.23, 0, Math.PI / 2).scale.y = 0.78;
    for (const [b, s] of [[B.foreL, 1], [B.foreR, -1]]) add(b, lathe([[0.062, 0.02], [0.085, -0.1], [0.105, -0.17]], 26), D, s * 0.028, 0, 0.004, 0, 0, s * 0.17);
    const w = group(R, -0.012); add(w, tube([[0, 0, -0.5], [0.008, 0.01, -0.1], [0, 0, 0.3], [-0.006, 0.008, 0.68]], 0.018, false, 40), wood); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2, c = Math.cos(an), s = Math.sin(an); add(w, tube([[0, 0, 0.66], [c * 0.07, s * 0.07, 0.74], [c * 0.078, s * 0.078, 0.84], [c * 0.03, s * 0.03, 0.93]], 0.011, false, 18), lvl >= 2 ? gold : wood); } add(w, new THREE.OctahedronGeometry(0.058, 0), lvl >= 3 ? goldBlade : glowB, 0, 0, 0.82).scale.z = 1.5;
    add(B.hips, plate([[-0.06, -0.075], [0.06, -0.075], [0.06, 0.075], [-0.06, 0.075]], 0.04, 0.006), hide, 0.21, -0.06, 0.06, 0, 1.3, 0.1); add(B.hips, plate(st, 0.006), gold, 0.238, -0.06, 0.068, 0, 1.3, 0.1).scale.setScalar(0.8);
  }
  if (cls === 'banker') {
    const h = group(K, 0, 0.335, -0.035, -0.2); add(h, lathe([[0, 0.36], [0.24, 0.36], [0.252, 0.35], [0.236, 0.2], [0.228, 0.07], [0.33, 0.062], [0.352, 0.085], [0.345, 0.05], [0.22, 0.045]], 48), black); add(h, cyl(0.236, 0.233, 0.055, 44), lvl >= 2 ? gold : T, 0, 0.105, 0);
    if (W.face === 'none') add(K, donut(0.05, 0.006, 30), gold, 0.079, 0.279, 0.212, 0, 0.32); add(K, tube([[0.125, 0.26, 0.19], [0.15, 0.12, 0.17], [0.1, -0.02, 0.13]], 0.003, false, 20), gold); for (const s of [-1, 1]) add(K, tube([[0, 0.192, 0.197], [s * 0.04, 0.19, 0.196], [s * 0.085, 0.215, 0.18]], 0.011, false, 16), hair);
    for (const s of [-1, 1]) add(C, plate([[0, 0], [0.045, 0.012], [0.05, -0.035], [0, -0.012]].map(([x, y]) => [x * s, y]), 0.014), T, 0, 0.305, 0.115, -0.3); add(C, ball(0.014, 12, 8), gold, 0, 0.298, 0.128);
    add(C, tube([[0.02, 0.06, 0.142], [0.07, 0.02, 0.146], [0.12, 0.05, 0.128]], 0.005, false, 20), gold); const bag = group(B.hips, 0.225, -0.05, -0.02); add(bag, ball(0.1, 24, 18), sack, 0, -0.03, 0).scale.set(1, 1.08, 0.95); add(bag, cyl(0.06, 0.028, 0.06, 20), sack, 0, 0.1, 0); add(bag, donut(0.034, 0.011, 24), gold, 0, 0.072, 0, Math.PI / 2); for (const [x, z] of [[0.02, 0.02], [-0.025, 0], [0.01, -0.025]]) add(bag, cyl(0.03, 0.03, 0.009, 20), gold, x, 0.13, z, 0.6, 0, x * 20); add(bag, cyl(0.036, 0.036, 0.01, 24), gold, 0.096, -0.03, 0.02, 0, 0, Math.PI / 2);
    const w = group(R, -0.012); add(w, cyl(0.013, 0.011, 0.82, 12), black, 0, 0, 0.3, Math.PI / 2); add(w, cyl(0.016, 0.016, 0.05, 12), gold, 0, 0, 0.7, Math.PI / 2); add(w, ball(0.036, 18, 12), lvl >= 3 ? goldBlade : gold, 0, 0, -0.12);
  }
}
const HATS = new Set(['attacker', 'medic', 'archer', 'guardian', 'wizard', 'banker']);
const baked = new Map();
function outfit(cls, team, lvl, look, detail) {
  const key = [cls, team, lvl, look, detail].join(); if (baked.has(key)) return baked.get(key); Q = detail;
  const list = skeleton(THREE.Group), B = Object.fromEntries(list.map(b => [b.name, b])); dress(B, cls, team, lvl, look); list[0].updateMatrixWorld(true);
  const P = [], N = [], C = [], A = [], E = [], SI = [], SW = [], I = [], v = V3(), nm = new THREE.Matrix3();
  list[0].traverse(m => { if (!m.isMesh) return;
    let b = m; while (!list.includes(b)) b = b.parent; const bi = list.indexOf(b), g = m.geometry, p = g.attributes.position, n = g.attributes.normal, base = P.length / 3, { c, r, m: metal, glow, code } = m.userData.mat; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      E.push(m.userData.eye ? p.getX(i) : 0, m.userData.eye ? p.getY(i) : 0); v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z);
      if (m.userData.skirt) { const k = smooth(0.86, 0.3, v.y) * 0.72, l = smooth(-0.13, 0.13, v.x); SI.push(0, 7, 9, 0); SW.push(1 - k, k * l, k * (1 - l), 0); } else { SI.push(bi, 0, 0, 0); SW.push(1, 0, 0, 0); }
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); A.push(r, metal, glow, code);
    }
    if (g.index) for (const i of g.index.array) I.push(base + i); else for (let i = 0; i < p.count; i++) I.push(base + i);
  });
  const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('aMat', A, 4); set('aEye', E, 2); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); set('skinWeight', SW, 4); g.setIndex(I);
  if (baked.size > 60) { const k = baked.keys().next().value; baked.delete(k); }
  baked.set(key, g); return g;
}

// ---------- a whole person ----------
const discGeo = new THREE.RingGeometry(0.62, 0.76, 72).rotateX(-Math.PI / 2);
export const HPW = 1.1; const bar = c => new THREE.Mesh(new THREE.PlaneGeometry(HPW, 0.13), new THREE.MeshBasicMaterial({ color: c }));
export function makeMan(team, isYou, plain, cls = 'knight', lvl = 1, look = 0) {
  const W = design(look, cls), hat = W.tuck ? 'hat' : '', root = new THREE.Group(), body = new THREE.Group(), bones = skeleton(THREE.Bone), mats = materials(W, team, cls);
  const mesh = new THREE.SkinnedMesh(manGeo['near' + hat], mats.body), gear = new THREE.SkinnedMesh(outfit(cls, team, lvl, look, 0.8), mats.gear);
  body.add(bones[0], mesh, gear); body.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones);
  for (const m of [mesh, gear]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.bind(sk, new THREE.Matrix4()); }
  const B = Object.fromEntries(bones.map(b => [b.name, b])), big = cls === 'guardian';
  B.head.scale.setScalar(0.88); root.add(body); root.scale.setScalar(big ? 1.26 : 1.14); if (big) body.scale.set(1.08, 1, 1.08);
  const o = { root, body, B, mesh, near(yes) { mesh.geometry = manGeo[(yes ? 'near' : 'far') + hat]; gear.geometry = outfit(cls, team, lvl, look, yes ? 0.8 : 0.35); }, team, hat, cls, walk: 0, u: mats.u, blink: Math.random() * 4, dispose() { mats.body.dispose(); mats.gear.dispose(); sk.dispose(); } };
  if (!plain) {
    o.disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: isYou ? '#f5c542' : RGB[team], transparent: true, opacity: 0.9, depthWrite: false })); o.disc.position.y = 0.06; root.add(o.disc);
    if (!isYou) { o.hp = new THREE.Group(); o.hp.position.y = cls === 'wizard' ? 2.45 : 2.15; o.fill = bar(team === 'red' ? '#ff5a4d' : '#58a0ff'); o.fill.position.z = 0.01; const back = bar('#1d1b26'); back.scale.set(1.08, 1.6, 1); o.hp.add(back, o.fill); root.add(o.hp); }
    if (cls === 'medic') { const r = HEAL_RANGE / 1.14; o.aura = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5dff9c', transparent: true, opacity: 0.55, depthWrite: false })); o.aura.position.y = 0.07; root.add(o.aura); }
  }
  return o;
}
export function pose(m, speed, swing, air, dead, dt, t) {
  const B = m.B, run = clamp(speed / 7, 0, 1), fast = m.cls === 'speedster' ? 1.25 : 1;
  m.walk += dt * (3 + speed * 1.45) * (speed > 0.2 ? 1 : 0);
  const s = Math.sin(m.walk), k = Math.min(1, dt * 16), to = (b, ax, v) => { b.rotation[ax] += (v - b.rotation[ax]) * k; }, idle = Math.sin(t * 2 + m.root.id) * 0.03, robe = m.cls === 'wizard' || m.cls === 'medic' ? 0.7 : 1;
  if (air) { to(B.legL, 'x', -0.7 * robe); to(B.legR, 'x', 0.35); to(B.shinL, 'x', 0.9); to(B.shinR, 'x', 0.7); }
  else {
    to(B.legL, 'x', -s * 0.85 * run * robe); to(B.legR, 'x', s * 0.85 * run * robe); to(B.legL, 'z', 0.05 * (1 - run)); to(B.legR, 'z', -0.05 * (1 - run));
    to(B.shinL, 'x', Math.max(0, Math.cos(m.walk)) * 1.15 * run * robe); to(B.shinR, 'x', Math.max(0, -Math.cos(m.walk)) * 1.15 * run * robe);
  }
  const p = 1 - swing / 0.4, bow = m.cls === 'archer', magic = m.cls === 'wizard';
  if (bow && swing > 0) { // draw, aim, let go
    const d = smooth(0, 0.35, p); B.armL.rotation.x = -1.5 * d; B.foreL.rotation.x = -0.05; B.armR.rotation.x = -1.35 * d; B.foreR.rotation.x = p < 0.45 ? -0.6 - 1.5 * d : -1.6; B.chest.rotation.y = -0.45 * d;
  } else if (magic && swing > 0) { const a = p < 0.35 ? -1.9 * (p / 0.35) : -1.9 + 0.55 * smooth(0.35, 0.6, p); B.armR.rotation.x = a; B.foreR.rotation.x = -0.15; to(B.armL, 'x', -1.1); B.chest.rotation.y = 0.3 * smooth(0.3, 0.6, p); }
  else {
    to(B.armL, 'x', s * 0.8 * run + idle - (bow ? 0.35 : 0)); to(B.foreL, 'x', (bow ? -0.55 : -0.25) - 0.8 * run); to(B.armL, 'z', 0.06);
    if (swing > 0) { const a = p < 0.35 ? -2.7 * (p / 0.35) : -2.7 + 2.3 * smooth(0.35, 0.75, p); B.armR.rotation.x = a; B.foreR.rotation.x = -0.25; B.chest.rotation.y = p < 0.35 ? -0.35 * p / 0.35 : -0.35 + 0.8 * smooth(0.35, 0.75, p); }
    else { to(B.armR, 'x', -s * 0.45 * run - 0.25 - idle); to(B.foreR, 'x', -0.7); to(B.chest, 'y', s * 0.1 * run); to(B.armR, 'z', -0.06); }
  }
  to(B.chest, 'x', run * 0.14 * fast + idle * 0.5); to(B.head, 'x', -run * 0.1 - idle * 0.4); to(B.head, 'y', run > 0.1 ? 0 : Math.sin(t * 0.7 + m.root.id) * 0.14); B.chest.scale.setScalar(1 + idle * 0.12);
  B.hips.position.y = 0.8 + (air ? 0 : Math.abs(Math.cos(m.walk)) * 0.045 * run);
  B.cape.rotation.x = 0.1 + run * 0.75 + Math.sin(t * 7) * 0.05 * run + idle * 0.6;
  m.blink -= dt; if (m.blink < -0.13) m.blink = 1.5 + Math.random() * 3.5; m.u.uOpen.value = dead ? -1 : m.blink < 0 ? -1 + Math.abs(m.blink + 0.065) * 25 : 2;
  if (m.cheer) { const c = Math.sin(t * 9 + m.root.id); B.armL.rotation.set(-2.7 + c * 0.25, 0, 0.35); B.armR.rotation.set(-2.7 - c * 0.25, 0, -0.35); B.foreL.rotation.x = B.foreR.rotation.x = -0.3; B.hips.position.y += Math.abs(c) * 0.09; }
  m.body.rotation.x += ((dead ? -Math.PI / 2 : 0) - m.body.rotation.x) * Math.min(1, dt * 9); m.body.position.y = dead ? 0.15 : 0;
}
