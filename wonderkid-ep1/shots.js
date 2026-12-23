// The whole episode. Each shot: id, set/custom scene, cast, mood (music), amb (background sound), fx, items.
// items: number = pause (s), '#x' = named moment, {who:"line"} = speech. n = narrator (you).
const S=[];const sh=(id,o,...items)=>S.push({id,...o,items});
const K6='KID6',M6='MILO6',K10='KID10',M10='MILO10',K14='KID14',M14='MILO14',K='KID',M='MILO';
// ---------- COLD OPEN
sh('open',{mood:'drive',amb:'crowd'},.8,{n:"This is me. Cup final. Ninetieth minute."},.4,{n:"Forty thousand people are screaming my name."},.4,{n:"There's one defender behind me, and one keeper in front of me."},.4,{n:"If I score, we win the cup. I've dreamed about this exact moment about nine thousand times."},.5,{n:"In the dream, though... my leg doesn't break."},'#freeze',1,{n:"Yeah. That's going to happen. In about ten seconds."},.4,{n:"But to understand why it hurt so much, you need to see the whole thing. So, let me rewind."},.1,'#rewind',1.1);
// ---------- SIX
sh('street1',{set:'street',tag:'AGE 6',mood:'play',amb:'birds',prop:'cat',cam:[1.0,960,540,1.12,1000,560],cast:[[K6,820,1.5,1,'idle',{v:'k6'}]]},.7,{n:"I was six. This is my street. It's got a few houses, one working streetlight, and a cat who hates everybody."},.6);
sh('gift',{set:'street',mood:'play',amb:'birds',auto:1,prop:'giftball',cast:[[K6,820,1.5,1,'idle',{v:'k6'}],['MUM',1120,2.3,-1,'offer',{v:'mum'}]]},.4,{n:"That's Mum. She's a nurse. She works nights, so she's always tired, and she has never once said it."},.5,{mum:"Happy birthday, love. It's not new. But it is round."},.4,{k6:"It's the best ball in the world!"},.6,{n:"It cost two pounds from the charity shop. Somebody had already written their name on it, and then crossed it out."},.5);
sh('kick',{mood:'play'},.4,{n:"So I put it down, and I kicked it. As hard as I possibly could."},'#kick',.1,{n:"It hit a wall, a bin, and a very angry cat."},.1,'#shot',.6,{n:"And it still went in."},1);
sh('meet',{set:'street',mood:'play',amb:'birds',auto:1,prop:'ballk',cast:[[K6,820,1.5,1,'idle',{v:'k6'}],[M6,1080,1.5,-1,'idle',{v:'m6'}]]},.4,{m6:"Whoa. Do that again."},.5,{n:"That's Milo. He lived two doors down, and he'd seen the whole thing."},.4,{k6:"I don't know how I did it."},.4,{m6:"Then I'll go in goal, and you keep doing it until you know."},.6);
sh('saves',{mood:'play'},.3,{n:"So that's what we did. Every single day. I shot, and Milo saved."},.5,{n:"Well. Milo tried."},'#face',.7,{m6:"That one was close!"},.3,{k6:"It hit you in the face."},.3,{m6:"Still counts as close."},.7);
// ---------- TEN
sh('park',{mood:'play2'},.4,{n:"By ten, I was going past kids twice my size."},.6,{n:"I didn't even know I was good. I just thought everyone else was slow."},.8);
sh('bigkids',{set:'park',mood:'play2',amb:'birds',auto:1,cast:[[K10,760,1.75,1,'idle',{v:'k10'}],[M10,560,1.75,1,'idle',{}],['BIGKID',1130,2.7,-1,'hips',{v:'big'}],['BIGKID2',1340,2.6,-1,'idle',{mouth:'grin'}]]},.4,{n:"One Saturday, the big kids were losing four nil. So I asked if we could play."},.3,{big:"You? You're the size of my leg."},.4,{k10:"Then you've got nothing to worry about."},.8);
sh('fivefour',{mood:'play2'},.3,'#go',2.6,{n:"We won five four."},.8,{n:"But here's the part people always forget. Milo saved three that day. Mostly with his face."},.5,{n:"Nobody put that in a newspaper. I should have told them to."},.7);
sh('kitchen',{set:'kitchen',mood:'warm',amb:'room',auto:1,cast:[[K10,760,2.0,1,'idle',{v:'k10'}],['MUM',1150,2.4,-1,'idle',{v:'mum'}]]},.6,{n:"That night, I told Mum I was going to be a footballer. A real one."},.4,{mum:"Good. Then you'll need to eat your peas."},.4,{k10:"Mum. I'm being serious."},.4,{mum:"So am I. Talent gets you through the door, love. Peas keep you in the room."},.8,{n:"I still don't completely know what that means. But I ate the peas."},.8);
sh('practice',{mood:'play'},.4,{n:"And I practised. In the rain."},'#dark',.3,{n:"In the dark."},'#snow',.3,{n:"In the snow. Once. Until we lost the ball, and had to wait for spring."},'#day',.5,{n:"Left foot. Right foot. Wall. Again. A hundred times a day. Then two hundred."},.4,'#duck',{n:"Even the cat learned to duck."},1);
// ---------- FOURTEEN
sh('scoutwide',{mood:'play2',amb:'birds'},.4,{n:"At fourteen, a scout came to watch us play."},.9);
sh('scoutface',{mood:'none',amb:'birds'},.6,{scout:"Who... is that?"},.4,'#drop',.7,{n:"He dropped his coffee. He didn't even notice."},.6);
sh('scouttalk',{set:'train',mood:'play2',amb:'birds',auto:1,cast:[[K14,760,2.2,1,'idle',{v:'k14'}],['SCOUT',1120,2.4,-1,'idle',{v:'scout'}]]},.4,{scout:"You. Number ten. Who taught you to play like that?"},.4,{k14:"A wall, mostly."},.6,{scout:"There's a trial at the academy this Sunday. Be there."},.5,{k14:"Can my friend come? He's a goalkeeper."},.7,{scout:"Fine. Bring the goalkeeper."},.4,{n:"Milo didn't sleep for three days."},.7);
sh('trial',{set:'academy',tag:'THE TRIAL',mood:'tense',amb:'rain',rain:1,auto:1,cast:[[K14,640,2.1,1,'idle',{v:'k14'}],[M14,440,2.1,1,'idle',{}],['TRIAL1',250,2.1,1,'idle',{}],['COACH',1240,2.5,-1,'hips',{v:'coach'}]]},.6,{n:"Two hundred kids turned up. There were two places."},.5,{coach:"Right! You get one chance each. So impress me."},.8);
sh('trialrun',{mood:'drive',amb:'rain'},.3,{n:"I went past one. I went past two. I went past three."},.4,{n:"And then I went back, and went past the first one again. Because it was fun."},.6);
sh('showoff',{set:'academy',mood:'none',amb:'rain',rain:1,auto:1,close:'COACH',cast:[['COACH',1000,2.6,-1,'hips',{v:'coach'}]]},.6,{coach:"Show off."},1,{coach:"I like it."},.6);
sh('bigsave',{mood:'tense',amb:'rain'},.4,{n:"Then it was Milo's turn. And he made the best save I have ever seen."},'#dive',.5,{n:"Full stretch. Fingertips. Top corner."},1);
sh('nutmeg',{mood:'none',amb:'rain'},.6,{n:"And then he let an easy one roll straight through his legs."},.9);
sh('sunny',{set:'academy',mood:'warm',amb:'rain',rain:1,auto:1,cast:[[K14,760,2.2,1,'idle',{v:'k14'}],[M14,1080,2.2,-1,'slump',{v:'m14',mouth:'sad'}]]},.5,{m14:"The sun was in my eyes."},.5,{k14:"Milo. It's raining."},1);
sh('list',{mood:'sad',amb:'room'},.5,{n:"On Monday, the list went up. Two names."},.4,'#mine',{n:"Mine was at the top."},.8,'#gone',{n:"Milo's wasn't there at all."},1);
sh('goon',{set:'street',mood:'sad',amb:'night',tm:'dusk',auto:1,cast:[[K14,800,2.2,1,'idle',{v:'k14',mouth:'sad',brow:-.7}],[M14,1090,2.2,-1,'idle',{v:'m14',mouth:'smile',brow:-.6}]]},.6,{m14:"It's fine. Honestly. Go. One of us has to."},.8,{n:"He was smiling. But I'd known Milo since I was six. I know what his real smile looks like."},.4,{n:"That wasn't it."},1.2);
// ---------- ACADEMY
sh('acad',{set:'academy',tag:'THE ACADEMY',mood:'tense',amb:'birds',prop:'racers',cam:[1,960,540,1.1,1000,570],cast:[]},.5,{n:"The academy was a different planet. Everyone was fast. Everyone was good."},.4,{n:"And on the first day, everyone was better than me."},.7);
sh('lungs',{set:'academy',mood:'tense',amb:'birds',auto:1,cast:[[K14,760,2.2,1,'puffed',{v:'k14',mouth:'open',brow:-.6}],['COACH',1140,2.5,-1,'hips',{v:'coach'}]]},.4,{coach:"You've got magic feet, kid. And no lungs."},.4,{k14:"I've got... some lungs."},.4,{coach:"Then go and use them. Run."},.7);
sh('dawnrun',{mood:'drive2'},.4,{n:"So I ran. Five in the morning, before school, every single day."},.5,{n:"Mum would be coming home from work just as I was going out."},.6);
sh('gate',{set:'street',tm:'dawn',mood:'warm',amb:'birds',auto:1,cast:[[K14,800,2.2,1,'jog',{v:'k14'}],['MUM',1120,2.35,-1,'idle',{v:'mum',tired:1}]]},.4,{mum:"Hat."},.3,{k14:"Mum. I'm fine."},.3,{mum:"Hat."},.5,{n:"We passed each other at the gate. Same time, every morning. That was our thing."},.8);
sh('infront',{mood:'drive2'},.4,{n:"It took two years. But one morning in training, I looked behind me, and there was nobody there."},.5,'#front',{n:"Because I was in front."},1);
// ---------- SIXTEEN
sh('office',{set:'office',tag:'AGE 16',mood:'none',amb:'room',auto:1,cast:[[K,700,2.4,1,'idle',{v:'k'}],['COACH',1200,2.5,-1,'idle',{v:'coach'}]]},.6,{coach:"You know why you're here, kid?"},.6,{k:"Is it about the window?"},.6,{coach:"What window?"},.7,{k:"...Nothing."},.6,{coach:"You're in the first team. Saturday."},1.2);
sh('bus',{mood:'warm',amb:'room'},.5,{n:"I phoned Mum. She didn't say anything for a whole minute. And then she said,"},.4,{mum:"I'm not crying. I'm chopping onions."},.6,{n:"She was on a bus."},1.1);
sh('debut',{mood:'drive',amb:'crowd'},.4,{comm:"And on comes a sixteen year old, making a first ever appearance!"},.3,{n:"First touch. I fell over."},'#fell',.9,{n:"Second touch."},'#hit',.7,{comm:"Oh, my word! What a goal!"},.9);
sh('papers',{mood:'play2'},.2,{n:"The next day, all the papers used the same word."},.5,'#word',1.6);
sh('stats',{mood:'hype',amb:'crowdlow'},.2,{n:"Twelve games. Fifteen goals."},.8,{n:"We won the quarter final in the rain. We won the semi final on penalties, and I took the last one."},.8);
sh('bench',{set:'park',mood:'play2',amb:'birds',prop:'bench',cam:[1.0,960,560,1.35,1080,660],cast:[[K,700,2.4,1,'idle',{mouth:'flat',up:.6}]]},.4,{n:"People put my name on their shirts. My old school named a bench after me. A bench."},.8);
sh('shades',{mood:'play2'},.4,{n:"I'd love to tell you I stayed humble. I bought sunglasses. For indoors."},1);
// ---------- THE WARNING
sh('redtown',{mood:'tense'},.4,{n:"Then we got to the cup final. Against Red Town. And Red Town had two things I should have worried about."},.4,'#brick',{n:"The first one was Brick."},1);
sh('passport',{mood:'none',amb:'room'},.4,{n:"That's not a nickname. I checked. It's on his passport."},1);
sh('bricktalk',{set:'tunnel',mood:'tense',amb:'crowdfar',auto:1,cast:[[K,700,2.4,1,'idle',{v:'k',brow:.4}],['BRICK',1170,2.55,-1,'hips',{v:'brick',brow:1}]]},.5,{brick:"So you're the wonderkid."},.5,{k:"So you're the wall."},.7,{brick:"Walls don't chase people. I do."},1);
sh('reveal',{mood:'sad',amb:'crowdfar'},.4,{n:"The second thing was their goalkeeper."},.7,'#turn',1.2,{n:"Milo."},1.1);
sh('miloclimb',{mood:'warm'},.4,{n:"After that trial, he never stopped. He went to a small club. Then a bigger one."},.4,{n:"Nobody ever put him in a newspaper. He just kept on saving things."},.8);
sh('milotalk',{set:'tunnel',mood:'warm',amb:'crowdfar',auto:1,cast:[[K,740,2.4,1,'idle',{v:'k'}],[M,1130,2.4,-1,'idle',{v:'m'}]]},.6,{m:"Hey."},.5,{k:"Hey."},.9,{m:"Nice bench."},.5,{k:"Shut up."},.7,{m:"I'm going to save it, you know. Whatever you hit."},.4,{k:"You never have."},.6,{m:"I've been practising."},1.1);
sh('bedroom',{set:'bedroom',mood:'warm',amb:'night',auto:1,tag:'THE NIGHT BEFORE',cast:[[K,800,2.3,1,'sitbed',{v:'k',mouth:'flat',brow:-.4}],['MUM',1240,2.4,-1,'idle',{v:'mum'}]]},.7,{n:"The night before, I couldn't sleep. I still had the old ball. The two pound one."},.5,{mum:"Big day tomorrow."},.5,{k:"Mum? What if I mess it up?"},.7,{mum:"Then you'll come home. And there'll be peas."},.9,{n:"Best advice I ever got."},.9);
// ---------- THE MATCH
sh('tunnel',{set:'tunnel',tag:'CUP FINAL',mood:'tense',amb:'crowdfar',auto:1,cast:[[K,760,2.4,1,'idle',{v:'k'}],['COACH',1140,2.55,-1,'idle',{v:'coach'}]]},.6,{coach:"Listen, kid. Biggest game of your life. So just go out there and enjoy it."},.7,{n:"I could hear it before I could see it. Forty thousand people."},.3,{n:"It doesn't sound like voices. It sounds like weather."},.8);
sh('walkout',{mood:'hype',amb:'crowd'},.5,{comm:"Welcome to the cup final! Forty thousand here tonight, and every one of them is watching number ten!"},.7);
sh('shadowed',{mood:'drive',amb:'crowd'},.4,{n:"For twenty minutes, I couldn't get near the ball. Everywhere I went, there was Brick."},.5,{n:"I went left. Brick. I went right. Brick. I tied my laces. Brick."},.9);
sh('redgoal',{mood:'drive',amb:'crowd'},.3,{comm:"And Red Town score! One nil! What a start for the underdogs!"},.9);
sh('locker',{set:'locker',tag:'HALF TIME',mood:'none',amb:'crowdfar',auto:1,cast:[[K,560,2.2,1,'sit',{v:'k',mouth:'sad',brow:-.6}],['MATE1',340,2.2,1,'sit',{mouth:'sad',brow:-.6}],['MATE2',780,2.2,1,'sit',{mouth:'sad',brow:-.6}],['COACH',1260,2.5,-1,'hips',{v:'coach'}]]},.9,{n:"At half time, nobody said a word."},.8,{coach:"Is anybody hurt?"},1,{coach:"Then why do you all look like that? You've got forty five minutes. Go and have some fun."},.9);
sh('longshot',{mood:'drive',amb:'crowd'},.3,{comm:"Seventy minutes! The wonderkid lines one up from thirty yards!"},'#hit',.75,{comm:"Oh, what a save! What a save by the keeper!"},.6);
sh('told',{set:'pitch',mood:'drive',amb:'crowdlow',auto:1,cast:[[K,720,2.4,1,'headhands',{v:'k',mouth:'o'}],[M,1160,2.4,-1,'hips',{v:'m',mouth:'grin'}]]},.4,{m:"Told you."},.6,{n:"He really had been practising."},.7);
sh('equal',{mood:'drive',amb:'crowd'},.3,{comm:"Eighty one minutes. The corner comes in... and it's there! One all! One all!"},1.1);
sh('ninety',{set:'pitch',mood:'tense',amb:'crowdlow',prop:'ballin',cam:[1.1,940,560,1.6,860,620],cast:[[K,840,2.4,1,'ready',{brow:.7,mouth:'flat'}]]},.6,{n:"And then it was the ninetieth minute. And the ball came to me."},.7);
sh('final',{mood:'drive',amb:'crowd'},.4,{comm:"Ninetieth minute, one all, and here comes the wonderkid!"},.1,'#dribble',{comm:"Past one! Past two! Only the keeper to beat!"},.6);
sh('street2',{mood:'warm',amb:'none'},.5,{n:"Me and Milo. Just like the street."},1);
sh('eyes',{mood:'tense',amb:'muffled'},.9,{n:"I hit it. And I saw it leave my foot, and I knew."},.8);
sh('tackle',{mood:'tense',amb:'muffled'},.6,{n:"I didn't see the tackle."},.7,'#hit',.12);
sh('black',{mood:'none'},1.9);
sh('roll',{mood:'none',amb:'wind'},3);
// ---------- AFTER
sh('quiet',{mood:'sad',amb:'hush'},1.4,{n:"Have you ever heard forty thousand people go quiet?"},1,{n:"I have."},1.5);
sh('imhere',{mood:'sad',amb:'hush'},.8,{n:"I remember strange things. The grass was wet. Somebody's laces were undone. And a voice kept saying,"},.4,{m:"Don't move. Don't move. I'm here."},.7,{n:"It was Milo."},1.2);
sh('brickalone',{set:'pitch',mood:'sad',amb:'hush',dim:1,cam:[1.25,960,560,1.6,960,470],cast:[['BRICK',960,2.55,-1,'headhands',{mouth:'sad',brow:-1}]]},.6,{n:"Brick was just standing there. He'd gone for the ball. He'd missed it by about an inch."},.6,{n:"He's the scariest person I've ever met. And right then, he looked about six years old."},1.1);
sh('stretcher',{mood:'sad',amb:'clap'},.6,{n:"They carried me off, and everybody clapped. I hated that."},.5,{n:"You clap at the end of things."},1.4);
sh('ambulance',{mood:'none',amb:'van'},.8,{n:"In the ambulance, I asked the same question eleven times. Nobody would answer it."},1.2);
sh('onions',{set:'ward',mood:'sad',amb:'beep',auto:1,cast:[['BEDKID',410,2.35,1,'bed',{v:'k',mouth:'sad',brow:-.8}],['MUM',1330,2.5,-1,'idle',{v:'mum',mouth:'sad',brow:-.8,tear:1}]]},.8,{n:"Mum works two floors up. She got there before I did."},.6,{mum:"I'm here, love."},.6,{k:"Mum. You're crying."},.9,{mum:"Onions."},1.4);
sh('hospital',{set:'ward',mood:'sad',amb:'beep',auto:1,xray:1,cast:[['BEDKID',410,2.35,1,'bed',{v:'k',mouth:'flat',brow:-.8}],['DOC',1480,2.5,-1,'clip',{v:'doc',mouth:'flat',brow:-.5}]]},1,{doc:"It's a bad break. You'll be out for nine months. Maybe longer."},1,{k:"But... I'll play again. Right?"},1.5,{doc:"Let's get you walking first."},1.3);
sh('calendar',{mood:'sad',amb:'room'},.5,{n:"Nine months. I worked it out. That's two hundred and seventy mornings."},.4,{n:"Two hundred and seventy times I wouldn't pass Mum at the gate."},1.1);
sh('phone',{mood:'sad',amb:'room'},.5,{n:"For the first week, my phone never stopped."},.8,'#stop',{n:"And then it did."},1.3);
sh('tv',{mood:'none',amb:'room'},.4,{comm:"So now the question everybody's asking. Who is the next wonderkid?"},.8,{n:"The next one. I'd only been the last one for twelve games."},1.1);
sh('card',{mood:'warm',amb:'room'},.5,{n:"I did get a card. It had a dog on the front. Inside, it just said, sorry. From Brick."},.5,{n:"He'd signed it twice. I think he was nervous."},1.1);
sh('coachvisit',{set:'ward',mood:'sad',amb:'beep',auto:1,cast:[['BEDKID',410,2.35,1,'bed',{v:'k',mouth:'flat',brow:-.6}],['COACH',1330,2.5,-1,'idle',{v:'coach',mouth:'sad',brow:-.5}]]},.6,{coach:"I told you to enjoy it."},.7,{k:"I was. Right up until I wasn't."},1,{coach:"Your shirt's still on the peg, kid. Nobody's allowed to touch it."},1.2);
sh('night',{mood:'sad',amb:'night'},1.4,{n:"One tackle. And everything I was, just stopped."},1,{n:"I always thought I was a footballer. It turns out, I was just a kid who was good at football."},.5,{n:"I'd never had to know the difference before."},1.6);
sh('oldball',{set:'ward',mood:'warm',amb:'beep',auto:1,prop:'mumball',cast:[['BEDKID',410,2.35,1,'bed',{v:'k',mouth:'flat',brow:-.4}],['MUM',1330,2.5,-1,'offer',{v:'mum'}]]},.6,{mum:"Found this under your bed."},.8,{n:"The two pound ball."},1);
sh('foot',{mood:'warm',amb:'room'},.7,{n:"I put my good foot on it. And I pushed."},'#push',.9,{n:"It rolled about this far."},.7,{n:"But it rolled."},1.4);
sh('ask',{mood:'none',amb:'night'},.9,{n:"There was just one thing left. The question from the ambulance."},.7,{k:"Doctor? My shot. Did it go in?"},1.1);
sh('door',{mood:'none',amb:'night'},.7,{doc:"Oh. Nobody's told you?"},1,{doc:"I think there's somebody here who should tell you himself."},.7);
sh('milodoor',{mood:'tense',amb:'night'},'#open',1.7,{m:"Hey."},1);
sh('lastask',{mood:'tense',amb:'night'},.5,{k:"Milo. Did you save it?"},1.6);
sh('milolast',{mood:'tense',amb:'night'},1.6,{m:"About that."},.5);
sh('title',{mood:'hype',amb:'crowdlow'},5.5);
module.exports=S;if(require.main===module)process.stdout.write(JSON.stringify(S));
