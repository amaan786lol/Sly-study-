# Builds Whisker Story (a story-mode prototype) from the main Whisker Defense game.
# It copies cat-defense/index.html and adds the chapters, talking scenes and story map.
import sys,os
# Run from anywhere: python3 whisker-story/build.py
HERE=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(HERE,'..','cat-defense','index.html')
dst=os.path.join(HERE,'index.html')
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f'anchor found {n}x (want {count}): {old[:100]!r}')
    s=s.replace(old,new)

# ---------- name and menu ----------
rep("<title>Whisker Defense</title>","<title>Whisker Story</title>")
rep("<div class=\"mtitle\"><h1>Whisker Defense</h1><p>The dogs want the fish. The cats said no.</p>",
    "<div class=\"mtitle\"><h1>Whisker Story</h1><p>One small cat. One big Fish Pile. A whole lot of dogs.</p>")
rep("</svg></span><b>Play</b></button>","</svg></span><b>Story</b></button>")
rep("if(x.dataset.p==='play')openMaps();else openPanel(x.dataset.p)","if(x.dataset.p==='play')openStory();else openPanel(x.dataset.p)")

# ---------- screens: chapter map, talking, chapter complete ----------
rep("      <div class=\"panel\" id=\"mPanel\" hidden>",
    "      <div class=\"mapscreen storyscr\" id=\"storyScreen\" hidden>\n"
    "        <div class=\"mshead\"><button class=\"rbtn\" id=\"stBack\" aria-label=\"Back\">↩</button><h2>Whisker's Story</h2><span class=\"stprog\" id=\"stProg\"></span></div>\n"
    "        <div class=\"msgrid stgrid\" id=\"stGrid\"></div>\n"
    "        <div class=\"stfoot\"><button class=\"btn\" id=\"stFree\">🗺️ Free play: every map and mode</button></div>\n"
    "      </div>\n"
    "      <div class=\"panel\" id=\"mPanel\" hidden>")
rep("        <div class=\"mvp\" id=\"ovMvp\" hidden></div>",
    "        <div class=\"mvp\" id=\"ovMvp\" hidden></div>",1)
rep("    <div class=\"overlay\" id=\"overlay\" hidden>",
    "    <div class=\"overlay stend\" id=\"stEnd\" hidden><div class=\"card\"><div class=\"stb\" id=\"stB\"></div><h1 id=\"stT\"></h1><div class=\"ststars big\" id=\"stS\"></div><p id=\"stX\"></p>\n"
    "      <div class=\"ovrow\"><button class=\"btn go\" id=\"stNext\"></button><button class=\"btn\" id=\"stMap\">Story map</button></div></div></div>\n"
    "    <div class=\"overlay\" id=\"overlay\" hidden>")
rep("<div class=\"intro\" id=\"intro\"",
    "<div class=\"talk\" id=\"talk\" hidden><div class=\"tbox\"><div class=\"tpic\" id=\"tPic\"></div><div class=\"ttxt\"><b id=\"tName\"></b><p id=\"tLine\"></p></div><span class=\"tnext\" aria-hidden=\"true\">▼</span><button class=\"tskip\" id=\"tSkip\">Skip ⏭</button></div></div>\n"
    "<div class=\"intro\" id=\"intro\"")

# ---------- game hooks ----------
# the game waits while someone is talking, and Space doesn't send dogs mid-sentence
rep("if($('overlay').hidden&&$('codeBox').hidden&&!G.paused)","if($('overlay').hidden&&$('codeBox').hidden&&!G.paused&&!talking)")
rep("addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')","addEventListener('keydown',e=>{if(talking)return;if(e.target&&e.target.tagName==='INPUT')")
# chapters choose their hero (or none) and their cats
rep("noHero=()=>R_('nohero')||!!GM().noHero","noHero=()=>R_('nohero')||!!GM().noHero||!!(G&&G.opts&&G.opts.noHero)")
rep("lock?(G.gm!=='std'?'Not in this mode':'Not in squad')","lock?(G.opts&&G.opts.story!=null?'Later in the story':G.gm!=='std'?'Not in this mode':'Not in squad')")
# story chapters don't overwrite your free-play saves
rep("function saveGame(){if(!G||G.sandbox||G.daily||G.over||G.round<1)return;","function saveGame(){if(!G||G.sandbox||G.daily||G.over||G.round<1||(G.opts&&G.opts.story!=null))return;")
# the Mecha-Mutt only crashes the final chapter
rep("if(G&&(R0===G.goal||(R0>G.goal&&(R0-G.goal)%20===0)))","if(G&&storyMecha()&&(R0===G.goal||(R0>G.goal&&(R0-G.goal)%20===0)))")
rep("if(G.round===G.goal||(G.round>G.goal&&(G.round-G.goal)%20===0))banner","if(storyMecha()&&(G.round===G.goal||(G.round>G.goal&&(G.round-G.goal)%20===0)))banner")
# talking at the start and end of rounds, and the chapter ending
rep("function startWave(){if(G.inWave||G.over)return;G.round++;G.inWave=true;G.queue=makeWave(G.round);G.qt=0;G.towers.forEach(t=>t.fishT=0);hud();sfx('wave');",
    "function startWave(){if(G.inWave||G.over)return;G.round++;G.inWave=true;G.queue=makeWave(G.round);G.qt=0;G.towers.forEach(t=>t.fishT=0);hud();sfx('wave');storyBeat('s');")
rep("    if(G.round===G.goal&&!G.won){G.won=true;winStats();",
    "    if(G.opts&&G.opts.story!=null){if(G.round>=G.goal&&!G.won){G.won=true;storyWin();return}storyBeat('c')}\n"
    "    if(G.round===G.goal&&!G.won){G.won=true;winStats();")
rep("  if(G.over||txt==='Play again')newGame(G.diff);",
    "  if(G.over||txt==='Play again'){if(G.opts&&G.opts.story!=null){startChapter(G.opts.story);return}newGame(G.diff)}")
# the info panel says which chapter you're in
rep("const rl=G.rules.length||G.daily?",
    "const rl=G.opts&&G.opts.story!=null&&STORY[G.opts.story]?`<div class=\"rules\"><b style=\"color:var(--fish)\">📖 Chapter ${G.opts.story+1}: ${STORY[G.opts.story].title} · clear round ${G.goal}</b></div>`:G.rules.length||G.daily?")

# ---------- the story itself ----------
STORY_JS=r"""
/* ================= Whisker Story: chapters, talking, progress ================= */
const CAST={
 whisker:{n:'Whisker',pic:'yarn',col:'#ffb36a'},granny:{n:'Granny Mittens',pic:'nap',col:'#bcd8ff'},hank:{n:'Hairball Hank',pic:'hairball',col:'#e8c08a'},
 pounce:{n:'Sir Pounce',pic:'pounce',col:'#8ab0ff'},shadow:{n:'Shadow',pic:'ninja',col:'#c8c8e0'},prof:{n:'Professor Paws',pic:'prof',col:'#7fe07a'},
 clawbeard:{n:'Captain Clawbeard',pic:'pirate',col:'#ff8a7a'},luna:{n:'Luna',pic:'luna',col:'#c49aff'},wolf:{n:'Big Bad Wolf',pic:'dog_wolf',col:'#ff6a5a'},
 mecha:{n:'Mecha-Mutt',pic:'dog_mecha',col:'#ff4a3a'},narr:{n:'The Story',pic:'fish',col:'#ffd34a'}};
const STORY=[
 {title:'The Fish Pile',map:'meadow',diff:'kitten',goal:6,cats:['yarn','scratch'],hero:null,
  intro:[['narr','In a sleepy little town, the cats guard one very important thing: the Fish Pile.'],['granny','Whisker! Wake up, sleepy whiskers!'],['whisker','Mmm... five more minutes, Granny...'],
   ['granny','No time! Dogs are running down the meadow path, straight for the Fish Pile!'],['whisker','Dogs?! What do we do?'],
   ['granny','Put cats next to the path. Every dog you stop drops fish, and fish buys more cats.'],['whisker','Got it. Nobody touches our fish!']],
  beats:{s3:[['granny','Beagles! When you stop one, a pup pops out. Keep your cats busy!']],
   c4:[['whisker','Granny, why are there so many dogs today?'],['granny','They come from Doghouse Alley. Something has them all stirred up.']]},
  outro:[['granny','You did it, Whisker! The Fish Pile is safe.'],['whisker','For now. But somebody sent those dogs.'],['granny','The barn cats hear everything. Go and ask them.']]},
 {title:'Trouble at the Barn',map:'barn',diff:'kitten',goal:8,cats:['yarn','scratch','hairball','nap'],hero:null,
  intro:[['whisker','Hello? Barn cats? Anybody home?'],['hank','*hack* *hack* Over here, kid. Sorry. Hairball.'],['hank','The dogs keep knocking over our yarn baskets. And here they come again!'],
   ['whisker','Then let\'s stop them together. Hairball Cats AND Nap Cats this time!']],
  beats:{s6:[['hank','Poodles! Fast and fluffy. Don\'t let them sneak past!']],s8:[['whisker','What ARE those tiny ones?!'],['hank','Chihuahuas! Tiny, super fast, and there\'s a whole swarm!']]},
  outro:[['hank','Not bad, kid. You\'ve got claws.'],['hank','I heard the dogs talking. They said: "The Boss wants every fish in town."'],['whisker','The Boss? Who\'s that?'],
   ['hank','No idea. But Sir Pounce might know. He guards the Sunbeam Garden.']]},
 {title:'The Sleepy Knight',map:'garden',diff:'kitten',goal:10,cats:['yarn','scratch','hairball','nap','frisbee'],hero:'pounce',
  intro:[['whisker','Sir Pounce? Are you... asleep?'],['pounce','A knight never sleeps! I was resting my eyes. Heroically.'],
   ['pounce','A Boss, you say? Then you need a hero. My sword is yours, young Whisker!'],['narr','Sir Pounce is a hero. Place him once, and he gets stronger as he fights. Frisbee Cats join you too!']],
  beats:{s9:[['pounce','Huskies! Big and fluffy, and each one drops two beagles. Stand firm!']]},
  outro:[['pounce','Victory! Well fought, Whisker.'],['pounce','The dogs ran north, to the Snowball Yard. I shall come with you.'],['whisker','Snow? Brrr. Okay, let\'s go.']]},
 {title:'Snow and Shadows',map:'snowyard',diff:'alley',goal:12,cats:['yarn','scratch','hairball','nap','frisbee','ninja','laser'],hero:'pounce',
  intro:[['whisker','Brrr. My paws are frozen.'],['shadow','Shh. You walk like a parade.'],['whisker','Eek! Who said that?!'],
   ['shadow','Shadow. Ninja Cat. I\'ve been following the dogs. Some of them can turn see-through.'],['shadow','Sneaky Shibas. Only Ninja Cats and Laser Cats can see them. Remember that.']],
  beats:{s11:[['shadow','Here come the sneaky ones. Ninjas, ready!']]},
  outro:[['shadow','One of the Shibas dropped this. A map of a kitchen... with a giant paw print on it.'],['whisker','The Boss\'s paw print! Where is this kitchen?'],['shadow','Professor Paws lives there. Hurry.']]},
 {title:'Kitchen Chaos',map:'kitchen',diff:'alley',goal:14,cats:['yarn','scratch','hairball','nap','frisbee','ninja','laser','vacuum','hose'],hero:'prof',
  intro:[['prof','Ah, visitors! Mind the pot. It\'s full of experimental tuna.'],['whisker','Professor, the dogs are coming here next!'],
   ['prof','Then it\'s time to test my inventions. Vacuum Cats! Hose Cats! For science!']],
  beats:{s13:[['prof','Greyhounds! The fastest dogs in town. Spread your cats along the path.']],s14:[['prof','Guard Dogs wear armor. Weak hits bounce right off, so upgrade your cats!']]},
  outro:[['prof','Fascinating. These dogs smell like the sea. Salt, seaweed... and pirate.'],['whisker','Pirate?'],['prof','Captain Clawbeard runs the docks. If anyone knows the Boss, it\'s him.']]},
 {title:'Fishbone Docks',map:'docks',diff:'alley',goal:16,cats:['yarn','scratch','hairball','nap','frisbee','ninja','laser','vacuum','hose','fisher','royal','drone'],hero:'pirate',
  intro:[['clawbeard','Arr! Who goes there? A tiny cat with big whiskers!'],['whisker','Captain, the Boss is trying to steal every fish in town.'],
   ['clawbeard','The scoundrel stole the fish from my ship too! Fisher Cats catch extra fish, and King Cats make the cats around them stronger. Use them well, matey!']],
  beats:{s16:[['clawbeard','Bulldogs ahoy! Big and slow, and full of beagles.']]},
  outro:[['clawbeard','Last night I saw the Boss on the rooftops. Big. Hairy. Howling at the moon.'],['whisker','A wolf...'],['clawbeard','Luna watches the rooftops at night. Find her.']]},
 {title:'Midnight Rooftop',map:'roof',diff:'alley',goal:20,cats:['yarn','scratch','hairball','nap','frisbee','ninja','laser','vacuum','hose','fisher','royal','drone','wizard','potion','star','trap'],hero:'luna',
  intro:[['luna','Welcome to my rooftop, Whisker. The moon said you would come.'],['whisker','Luna, is the Boss a wolf?'],['luna','The Big Bad Wolf. He comes tonight. And he will not come alone.'],
   ['luna','Magic is on our side tonight. Wizard, Potion and Star Cats, and Trap Cats too.']],
  beats:{s17:[['luna','Shield Corgis! Break their shields first, then hit them hard.']],s20:[['wolf','AROOOO! Who dares guard MY fish?!'],['whisker','They\'re not your fish. They\'re EVERYONE\'s fish!']]},
  outro:[['wolf','Grrr... You win this time, kitty. But my Mecha-Mutt is almost ready!'],['luna','A robot dog? It\'s being built in Doghouse Alley.'],['whisker','Then it\'s time to end this. Everybody, to the Alley!']]},
 {title:'The Last Stand',map:'alley',diff:'alley',goal:25,cats:null,hero:'pick',mecha:1,
  intro:[['whisker','This is it. Doghouse Alley.'],['granny','We all came, Whisker. Every cat in town.'],['pounce','For the Fish Pile!'],['hank','*hack* For the Fish Pile!'],['narr','Every cat is here, and your own hero too. Use them all!']],
  beats:{s21:[['granny','Mama Dogs! Six pups pop out of each one!']],s24:[['prof','Saint Bernards heal the dogs around them. Stop them first!']],
   s25:[['mecha','BEEP BOOP. FISH. DETECTED. FETCHING. ALL. FISH.'],['whisker','That\'s the Mecha-Mutt! Everybody, NOW!']]},
  outro:[['whisker','We did it! The Mecha-Mutt is just a pile of bolts!'],['wolf','Okay, okay... We only wanted the fish because we were hungry.'],
   ['whisker','Then you should have asked. There\'s enough fish for everybody.'],['granny','That\'s my Whisker. Tonight, everyone eats. Cats AND dogs.'],['narr','And so the cats and dogs shared one very big fish dinner. The End!']]}];
const storyMecha=()=>!(G&&G.opts&&G.opts.story!=null)||!!G.opts.mecha;
function storyRec(){let r=null;try{r=JSON.parse(localStorage.getItem('whisker-story')||'null')}catch(e){}return r&&typeof r==='object'?r:{stars:{}}}
function saveStory(r){try{localStorage.setItem('whisker-story',JSON.stringify(r))}catch(e){}}
// someone talks: a box at the bottom, one line at a time; tap to go on
let talking=false;const sayQ=[];
function say(lines,done){if(!lines||!lines.length){if(done)done();return}if(talking){sayQ.push([lines,done]);return}
  const el=$('talk');let i=0,ch=0,full='',tm=0;talking=true;el.hidden=false;
  const show=()=>{const [who,txt]=lines[i],C=CAST[who]||CAST.narr;$('tPic').innerHTML=pic(C.pic,'');$('tName').textContent=C.n;$('tName').style.color=C.col;el.classList.toggle('narr',who==='narr');
    full=txt;ch=0;$('tLine').textContent='';clearInterval(tm);tm=setInterval(()=>{ch=Math.min(full.length,ch+2);$('tLine').textContent=full.slice(0,ch);if(ch>=full.length)clearInterval(tm)},26);sfx('toss')};
  const end=()=>{clearInterval(tm);el.hidden=true;talking=false;el.onclick=null;$('tSkip').onclick=null;removeEventListener('keydown',key,true);if(done)done();const q=sayQ.shift();if(q)say(q[0],q[1])};
  const next=()=>{if(ch<full.length){clearInterval(tm);ch=full.length;$('tLine').textContent=full;return}i++;if(i>=lines.length)end();else show()};
  const key=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();next()}else if(e.key==='Escape'){e.preventDefault();end()}};
  el.onclick=e=>{if(e.target.closest('#tSkip'))return;unlockAudio();next()};$('tSkip').onclick=e=>{e.stopPropagation();end()};addEventListener('keydown',key,true);show()}
function storyBeat(k){if(!G||!G.opts||G.opts.story==null)return;const ch=STORY[G.opts.story],b=ch&&ch.beats&&ch.beats[k+G.round];if(b)say(b)}
function startChapter(i){const ch=STORY[i];if(!ch)return;$('storyScreen').hidden=true;$('stEnd').hidden=true;$('overlay').hidden=true;
  newGame(ch.diff,ch.map,{story:i,allowed:ch.cats||null,noHero:ch.hero===null?1:0,mecha:ch.mecha||0});G.goal=ch.goal;if(ch.hero&&ch.hero!=='pick'&&HEROES[ch.hero])G.heroId=ch.hero;
  renderShop();renderInfo();enterGame();setTimeout(()=>say(ch.intro),400)}
function storyWin(){const i=G.opts.story,ch=STORY[i],stars=G.lives>=G.lives0?3:G.lives>=G.lives0/2?2:1,r=storyRec();r.stars=r.stars||{};r.stars[i]=Math.max(r.stars[i]||0,stars);saveStory(r);
  st('chapters');const prize=winPrize();saveStats();G.over=true;confetti(90);sfx('paragon');say(ch.outro,()=>showStoryEnd(i,stars,prize))}
function showStoryEnd(i,stars,prize){const ch=STORY[i],last=i>=STORY.length-1;
  $('stB').textContent=last?'The End':`Chapter ${i+1} complete!`;$('stT').textContent=last?'Thanks for playing Whisker Story!':ch.title;
  $('stS').innerHTML=[1,2,3].map(k=>`<i class="${k<=stars?'on':''}">★</i>`).join('');
  $('stX').textContent=(stars<3?'Lose fewer lives for more stars. ':'Not a single life lost! ')+`You won ${prize}.`+(last?' Free play is open: every map and every mode.':'');
  $('stNext').textContent=last?'🗺️ Free play':`Next: ${STORY[i+1].title} ▶`;$('stNext').onclick=()=>{unlockAudio();$('stEnd').hidden=true;if(last){showMenu();openMaps()}else startChapter(i+1)};
  $('stMap').onclick=()=>{$('stEnd').hidden=true;showMenu();openStory()};$('stEnd').hidden=false;updPwrBtn()}
function openStory(){$('mapScreen').hidden=true;closePanel();renderStory();$('storyScreen').hidden=false}
function renderStory(){const S=storyRec().stars||{},done=STORY.filter((_,i)=>S[i]).length;$('stProg').textContent=`${done}/${STORY.length} chapters`;
  $('stGrid').innerHTML=STORY.map((ch,i)=>{const open=i===0||!!S[i-1],st=S[i]||0,isNew=open&&!st;
    return`<button class="mapcard stc${open?'':' locked'}${isNew?' new':''}" data-i="${i}" ${open?'':'disabled'}><span class="mname"><small>Chapter ${i+1}</small>${ch.title}</span><img src="${thumb(ch.map)}" alt="">${open?'':'<span class="stlock">🔒</span>'}${isNew?'<span class="stnew">'+(i?'NEW':'START')+'</span>':''}
      <span class="mfoot"><span>${MAPS[ch.map].name} · ${ch.goal} rounds</span><span class="ststars">${[1,2,3].map(k=>`<i class="${k<=st?'on':''}">★</i>`).join('')}</span></span></button>`}).join('');
  $('stGrid').querySelectorAll('.stc:not(.locked)').forEach(b=>b.onclick=()=>{unlockAudio();sfx('place');startChapter(+b.dataset.i)})}
$('stBack').onclick=()=>{$('storyScreen').hidden=true};$('stFree').onclick=()=>{$('storyScreen').hidden=true;openMaps()};
"""
rep("function loop(now){", STORY_JS.strip("\n")+"\nfunction loop(now){")

# ---------- styles ----------
STORY_CSS="""
/* ================= Whisker Story ================= */
.talk{position:fixed;inset:0;z-index:58;display:flex;align-items:flex-end;justify-content:center;padding:12px calc(env(safe-area-inset-right,0px) + 12px) calc(env(safe-area-inset-bottom,0px) + 12px) calc(env(safe-area-inset-left,0px) + 12px);
  background:linear-gradient(0deg,rgba(6,12,8,.66),rgba(6,12,8,.1) 55%,rgba(6,12,8,0));cursor:pointer;animation:fadeIn .25s ease-out}
.talk[hidden]{display:none}
.tbox{position:relative;width:min(780px,100%);display:flex;align-items:center;gap:14px;padding:12px 18px 14px 12px;border-radius:22px;
  background:linear-gradient(180deg,rgba(40,66,48,.97),rgba(16,28,20,.97));border:2px solid #f2b84b;box-shadow:0 14px 40px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.1);animation:popIn .3s cubic-bezier(.2,1.3,.4,1)}
.tpic{flex:none}.tpic img{display:block;width:84px;height:84px;border-radius:50%;background:radial-gradient(circle at 50% 40%,#4a7a58,#22392b 72%);box-shadow:0 0 0 3px rgba(255,214,120,.65),0 4px 10px rgba(0,0,0,.4)}
.ttxt{flex:1;min-width:0}.ttxt b{display:block;font-family:var(--display);font-size:18px;letter-spacing:.3px}.ttxt p{margin:3px 0 0;font-size:16.5px;line-height:1.38;font-weight:700;color:#fff;min-height:2.76em}
.talk.narr .ttxt p{font-style:italic;color:#ffe9b8}
.tnext{position:absolute;right:14px;bottom:6px;font-size:12px;color:#ffd34a;animation:bobY 1.2s ease-in-out infinite}
.tskip{position:absolute;right:10px;top:-34px;padding:5px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(10,20,14,.8);color:#fff;font-weight:800;font-size:12px}
.storyscr .mshead h2{flex:1}.stprog{font-weight:800;color:#ffd34a;font-size:15px;white-space:nowrap;padding-right:4px}
.stc{position:relative;--frame:linear-gradient(#f6c860,#d8962a)}.stc .mname small{display:block;font-family:var(--body);font-size:11px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;opacity:.75}
.stc.locked{--frame:linear-gradient(#41504a,#232d28);border-color:rgba(255,255,255,.18);cursor:default}.stc.locked img{opacity:.5;filter:grayscale(1)}.stc.locked .mname,.stc.locked .mfoot{color:rgba(255,255,255,.6)}
.stlock{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);font-size:34px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}
.stnew{position:absolute;top:8px;right:8px;padding:2px 9px;border-radius:999px;background:linear-gradient(90deg,#ff6fa3,#ffd34a);color:#3a1a04;font-weight:800;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,.35);animation:bobY 2s ease-in-out infinite}
.stc.new{box-shadow:0 0 0 3px rgba(255,211,74,.55),0 0 24px rgba(255,211,74,.45)}
.ststars i{font-style:normal;color:rgba(0,0,0,.25);font-size:15px}.ststars i.on{color:#ff9a1a;text-shadow:0 1px 0 rgba(255,255,255,.5)}
.ststars.big i{font-size:38px;color:rgba(255,255,255,.18)}.ststars.big i.on{color:#ffd34a;text-shadow:0 0 14px rgba(255,211,74,.6)}
.stb{padding:3px 12px;border-radius:999px;background:linear-gradient(90deg,#ff6fa3,#ffd34a);color:#3a1a04;font-weight:800;font-size:13px;letter-spacing:.4px}
.stfoot{display:flex;justify-content:center;padding:10px 0 4px;flex:none}.stfoot .btn{padding:10px 18px!important}
@media (min-aspect-ratio:1/1) and (max-height:560px){.tpic img{width:62px;height:62px}.tbox{padding:8px 14px 10px 8px;gap:10px}.ttxt b{font-size:15px}.ttxt p{font-size:14.5px;min-height:2.7em}.tskip{top:-32px}}
@media (max-aspect-ratio:1/1){.tpic img{width:64px;height:64px}.ttxt p{font-size:15px}}
@media (prefers-reduced-motion:reduce){.tnext,.stnew{animation:none}}
"""
rep("</style>", STORY_CSS.strip("\n")+"\n</style>",1)
open(dst,'w',encoding='utf-8').write(s)
print('wrote',dst,len(s))
