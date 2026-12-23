// node render.js stills [shot|shot@seconds ...]   -> $OUT/st/*.jpg (no args: 2 per shot)
// node render.js check [shot ...]                 -> draws every frame without saving, prints any that fail (do this before video)
// node render.js video [shot ...]                 -> $OUT/seg/*.mp4 + $OUT/video.mp4; with names, re-renders only those shots
const {chromium}=require('playwright'),fs=require('fs'),{spawn,execFileSync}=require('child_process'),os=require('os');
const OUT=process.env.OUT||'out',TL=JSON.parse(fs.readFileSync('timeline.json')),F=TL.fps,[,,mode,...a]=process.argv;
const eng=f=>fs.readFileSync(__dirname+'/'+f);
// an episode can list earlier episodes' scene files in uses.json
const eps=[...(fs.existsSync('uses.json')?JSON.parse(fs.readFileSync('uses.json')):[]),'scenes_ep.js'].filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f)).join('\n');
const html=`<canvas id=c width=1920 height=1080></canvas><script>window.TL=${JSON.stringify(TL)}</script><script>${eng('film.js')}\n${eng('scenes.js')}
${eps}</script>`;
const open=async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.error('PAGE',e.message));await p.setContent(html);await p.evaluate(()=>document.fonts.ready);return[b,p]};
const grab=async(p,i,t)=>Buffer.from(await p.evaluate(([i,t])=>jpg(i,t),[i,t]),'base64'),ix=id=>TL.shots.findIndex(s=>s.id==id);
const pool=async(jobs,fn)=>{let n=0;await Promise.all([...Array(os.cpus().length)].map(async()=>{const[b,p]=await open();while(n<jobs.length)await fn(p,jobs[n++]);await b.close()}))};
(async()=>{fs.mkdirSync(OUT+'/st',{recursive:true});fs.mkdirSync(OUT+'/seg',{recursive:true});const t0=Date.now();
 if(mode=='stills'){let J=[];if(a.length)for(const q of a){const[id,t]=q.split('@'),i=ix(id),d=TL.shots[i].end-TL.shots[i].start;for(const x of t?[+t]:[d*.2,d*.5,d*.85])J.push([i,x])}else TL.shots.forEach((s,i)=>{const d=s.end-s.start;J.push([i,d*.3],[i,d*.78])});
  await pool(J,async(p,[i,t])=>{try{fs.writeFileSync(`${OUT}/st/${String(i).padStart(2,'0')}_${t.toFixed(2).padStart(6,'0')}.jpg`,await grab(p,i,t))}catch(e){console.error(TL.shots[i].id,e.message.split('\n')[0])}});return}
 if(mode=='check'){let tot=0,bad=0;const J=TL.shots.map((s,i)=>[s,i]).filter(([s])=>!a.length||a.includes(s.id)).sort((x,y)=>(y[0].end-y[0].start)-(x[0].end-x[0].start));
  await pool(J,async(p,[s,i])=>{const N=Math.round((s.end-s.start)*F),r=await p.evaluate(([i,N,F])=>{const e={};for(let n=0;n<N;n++)try{drawShot(TL.shots[i],(n+.001)/F)}catch(x){(e[x.message]=e[x.message]||[]).push(n)}return e},[i,N,F]);tot+=N;for(const k in r){bad+=r[k].length;console.log('BAD',s.id,k,r[k].length,'frames from',r[k][0])}});console.log('checked',tot,'frames,',bad,'bad');return}
 const seg=(s)=>`${OUT}/seg/${s.id}_${Math.round((s.end-s.start)*F)}.mp4`;
 const J=TL.shots.map((s,i)=>[s,i]).filter(([s])=>a.includes(s.id)||!fs.existsSync(seg(s))).sort((x,y)=>(y[0].end-y[0].start)-(x[0].end-x[0].start));
 await pool(J,async(p,[s,i])=>{const N=Math.round((s.end-s.start)*F),tmp=seg(s)+'.tmp.mp4',ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r',F,'-i','-','-threads','1','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-video_track_timescale','12288',tmp],{stdio:['pipe','inherit','inherit']});
  for(let n=0;n<N;n++)if(!ff.stdin.write(await grab(p,i,(n+.001)/F)))await new Promise(r=>ff.stdin.once('drain',r));ff.stdin.end();if(await new Promise(r=>ff.on('close',r)))throw Error('ffmpeg');fs.renameSync(tmp,seg(s));console.log(s.id,N,((Date.now()-t0)/1000|0)+'s')});
 fs.writeFileSync(`${OUT}/list.txt`,TL.shots.map(s=>`file ${seg(s).slice(OUT.length+1)}`).join('\n'));execFileSync('ffmpeg',['-y','-v','error','-f','concat','-i',`${OUT}/list.txt`,'-c','copy',`${OUT}/video.mp4`]);console.log('video done',(Date.now()-t0)/1000|0,'s')
})().catch(e=>{console.error(e);process.exit(1)});
