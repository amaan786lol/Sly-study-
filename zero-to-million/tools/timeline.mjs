// Times shots to the recorded voices. usage: timeline.mjs PART [--est]
import fs from 'fs';import shots from '../episode1.mjs';
const part=+process.argv[2],est=process.argv.includes('--est'),FPS=24,wav=f=>{const b=fs.readFileSync(f);let p=12,sr=24000,bits=16,fmt=1;while(p<b.length){const id=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4);if(id==='fmt '){fmt=b.readUInt16LE(p+8);sr=b.readUInt32LE(p+12);bits=b.readUInt16LE(p+22)}if(id==='data'){const m=n/(bits/8),a=new Float32Array(m);for(let i=0;i<m;i++)a[i]=bits===16?b.readInt16LE(p+8+i*2)/32768:b.readFloatLE(p+8+i*4);return{a,sr}}p+=8+n+(n&1)}};
let m0=0;for(const s of shots)if(s.part<part&&s.money!=null)m0=s.money;
const out=shots.filter(s=>s.part===part).map(s=>{let t=.22;const lines=s.lines.map((l,j)=>{const id=s.id+'_'+j,f=`out/voice/${id}.wav`;let dur,env,off=0;
  if(fs.existsSync(f)){const{a,sr}=wav(f);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v));let i0=0,i1=a.length-1;while(i0<i1&&Math.abs(a[i0])<pk*.03)i0++;while(i1>i0&&Math.abs(a[i1])<pk*.02)i1--;i0=Math.max(0,i0-sr*.04|0);i1=Math.min(a.length,i1+sr*.12|0);off=i0/sr;dur=(i1-i0)/sr;const h=sr/FPS;env=[];for(let k=0;k*h<i1-i0;k++){let e=0;for(let i=i0+k*h|0;i<Math.min(i1,i0+(k+1)*h);i++)e+=a[i]*a[i];env.push(Math.sqrt(e/h))}const M=Math.max(...env);env=env.map(e=>+(e/M).toFixed(2))}
  else if(est){dur=l.text.split(' ').length/2.9+.2;env=Array.from({length:dur*FPS|0},(_,k)=>Math.abs(Math.sin(k*.9)))}else throw Error('missing '+id);
  const r={...l,id,t,dur,off,env};t+=dur+(s.lines[j+1]?.who===l.who?.34:.24);return r});
  const len=s.dur??t+(s.set==='insert'?.55:.2);return{...s,lines,n:Math.round(len*FPS)}});
out[0].fadeIn=1;out.at(-1).fadeOut=1;const T=out.reduce((a,s)=>a+s.n,0)/FPS;
fs.writeFileSync(`out/part${part}.json`,JSON.stringify({part,money0:m0,shots:out}));console.log(`part ${part}: ${out.length} shots, ${(T/60|0)}:${String(T%60|0).padStart(2,0)}`);
