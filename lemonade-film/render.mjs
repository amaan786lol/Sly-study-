// node render.mjs timeline.json out.mp4 startFrame endFrame [w h]     or  --stills f1,f2,.. outdir
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=require(process.env.PLAYWRIGHT||'/opt/node22/lib/node_modules/playwright')}
const here=path.dirname(new URL(import.meta.url).pathname),a=process.argv.slice(2),tl=path.resolve(a[0]);
const mt={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u=='/tl.json'?tl:path.join(here,path.normalize(u));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r));const stills=a[1]=='--stills',[w,h]=stills?[+(a[4]||1280),+(a[5]||720)]:[+(a[4]||1280),+(a[5]||720)];
const br=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await br.newPage({viewport:{width:w,height:h}});
pg.on('pageerror',e=>console.log('PAGEERR',e.message));pg.on('console',m=>m.type()=='error'&&console.log('ERR',m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html?tl=/tl.json&w=${w}&h=${h}`);await pg.waitForFunction('window.ready',null,{timeout:60000});
const get=async n=>Buffer.from((await pg.evaluate(n=>renderFrame(n),n)).split(',')[1],'base64');
if(stills){let t=Date.now();const L=a[2].split(',');fs.mkdirSync(a[3],{recursive:true});for(const n of L)fs.writeFileSync(`${a[3]}/${String(n).padStart(6,'0')}.jpg`,await get(+n));console.log('ms/frame',(Date.now()-t)/L.length)}
else{const fps=JSON.parse(fs.readFileSync(tl)).fps,[s,e]=[+a[2],+a[3]],tmp=a[1]+'.part.mp4';const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',fps,'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-threads','1',tmp],{stdio:['pipe','inherit','inherit']});const T=Date.now();
 for(let n=s;n<e;n++){if(!ff.stdin.write(await get(n)))await new Promise(r=>ff.stdin.once('drain',r));if((n-s)%240==239)console.log(`${a[1]} ${n-s+1}/${e-s} ${((Date.now()-T)/(n-s+1)).toFixed(0)}ms/f`)}
 ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c)process.exit(1);fs.renameSync(tmp,a[1]);console.log('DONE',a[1])}
await br.close();srv.close();
