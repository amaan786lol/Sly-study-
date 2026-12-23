// node render.js frames t1 t2 ... -> stills in $OUT | node render.js video -> $OUT/video.mp4 (parallel chunks)
const {chromium}=require('playwright'),fs=require('fs'),{spawn,execFileSync}=require('child_process'),os=require('os');
const OUT=process.env.OUT||'out',TL=JSON.parse(fs.readFileSync('timeline.json')),F=TL.fps;fs.mkdirSync(OUT,{recursive:true});
const html=`<canvas id=c width=1920 height=1080></canvas><script>window.TL=${JSON.stringify(TL)}</script><script>${fs.readFileSync('film.js')}</script>`;
const open=async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.error('PAGE',e.message);process.exit(1)});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);return[b,p]};
const grab=async(p,t)=>Buffer.from(await p.evaluate(t=>jpg(t),t),'base64');
(async()=>{const[,,m,...a]=process.argv;
 if(m=='frames'){const[b,p]=await open();for(const t of a)fs.writeFileSync(`${OUT}/f_${(+t).toFixed(2).padStart(6,'0')}.jpg`,await grab(p,+t));return b.close()}
 const N=Math.round(TL.total*F),K=os.cpus().length;const t0=Date.now();
 await Promise.all([...Array(K).keys()].map(async k=>{const[b,p]=await open(),x=Math.floor(N*k/K),y=Math.floor(N*(k+1)/K);
  const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r',F,'-i','-','-threads','1','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',`${OUT}/p${k}.mp4`],{stdio:['pipe','inherit','inherit']});
  for(let i=x;i<y;i++)if(!ff.stdin.write(await grab(p,(i+.001)/F)))await new Promise(r=>ff.stdin.once('drain',r));
  ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c)throw Error('ffmpeg '+c);await b.close()}));
 fs.writeFileSync(`${OUT}/list.txt`,[...Array(K).keys()].map(k=>`file p${k}.mp4`).join('\n'));
 execFileSync('ffmpeg',['-y','-v','error','-f','concat','-i',`${OUT}/list.txt`,'-c','copy',`${OUT}/video.mp4`]);console.log(N,'frames in',(Date.now()-t0)/1000,'s');
})().catch(e=>{console.error(e);process.exit(1)});
