// Episode 3. The main character is called Zidane.
const S=[];const sh=(id,o,...items)=>S.push({id,...o,items});
const Z=(x,o={},a='idle',L='KIDH',s=2.3)=>[L,x,s,1,a,{v:'k',...o}],ML=(x,o={},L='MILOH',a='idle',s=2.3)=>[L,x,s,-1,a,{v:'m',...o}];
const BOSS=(x,o={},a='idle')=>['BOSS',x,2.5,-1,a,{v:'boss',mouth:'flat',stare:1,...o}];
// ---------- COLD OPEN
sh('boo',{mood:'drive',amb:'boo'},.7,{n:"This is me. And that noise is forty thousand people, booing."},.5,{n:"Last year, they named a bench after me."},.5,{n:"And yes. I'm wearing the other shirt."},'#freeze',.8,{n:"My name's Zidane, by the way. I probably should have told you that two episodes ago."},.6,{n:"So, how did I end up in red? Let me rewind."},.1,'#rewind',1.1);
sh('title3',{mood:'hype',amb:'crowdlow'},3.6);
// ---------- THE CHOICE
sh('call',{mood:'none',amb:'night'},.5,{boss:"So, Zidane? Will you come to Red Town?"},1.2,{k:"I need to ask my mum."},.9,{boss:"Of course you do."},.8);
sh('askmum',{set:'kitchen',mood:'warm',amb:'room',auto:1,cast:[Z(760,{mouth:'flat',brow:-.4}),['MUM',1150,2.4,-1,'idle',{v:'mum'}]]},.5,{mum:"Red Town? The ones who broke you?"},.6,{k:"Brick said sorry, Mum. Twice."},.7,{mum:"What do you want, Zidane? Not them. You."},1.1,{k:"I want to play with Milo."},.8,{mum:"Then you've already decided. Eat your peas."},1.1);
sh('didyouknow',{set:'street',mood:'warm',amb:'birds',auto:1,prop:'cat3',cast:[Z(780),ML(1130)]},.5,{k:"Did you know he was going to ring me?"},1.1,{m:"Know? I gave him your number."},.7,{k:"Milo!"},.6,{m:"I've been trying to stop you scoring since we were six. I thought, just once, it'd be nice to be on the same side."},1.3);
sh('telling',{set:'office',mood:'sad',amb:'room',auto:1,cast:[Z(700,{mouth:'sad',brow:-.8},'idle','KIDH',2.4),['COACH',1200,2.5,-1,'idle',{v:'coach',mouth:'flat',brow:-.4}]]},.8,{k:"I'm leaving, Coach. I'm going to Red Town."},1.5,{coach:"Is it about the window?"},1,{k:"You knew about the window?"},.6,{coach:"I've always known about the window."},1.1,{coach:"Go on, then. Go and enjoy it."},1.5);
sh('tellzadie',{set:'academy',mood:'sad',amb:'birds',auto:1,cast:[Z(760,{mouth:'flat',brow:-.6}),['ZADIE',1110,2.25,-1,'idle',{v:'z',mouth:'sad',brow:-.6}]]},.5,{z:"So who's going to teach me now?"},.7,{k:"Nobody. You're already better than me."},.9,{z:"That's not what I asked, Zidane."},1.6);
sh('walkoff',{mood:'sad',amb:'birds'},.5,{n:"She walked off. She didn't even do the turn."},.7,{n:"I'd known her for six weeks. I didn't expect it to feel like that."},1);
sh('benchpaint',{mood:'play',amb:'birds'},.5,{n:"By Monday, my school had repainted the bench."},'#show',1.6);
sh('catback',{mood:'play',amb:'birds'},.4,{n:"Even the cat had picked a side."},1.6);
// ---------- RED TOWN
sh('arrive',{set:'redtown2',tag:'RED TOWN',mood:'tense',amb:'birds',auto:1,cast:[Z(640,{mouth:'flat',up:.4}),['MILO',400,2.3,1,'idle',{v:'m'}],BOSS(1180)]},.6,{boss:"Welcome to Red Town, Zidane. Here, we win."},.8,{k:"And what if we don't?"},1.2,{boss:"We win."},1.1);
sh('noblink',{mood:'none',amb:'birds'},.5,{n:"Everybody just calls him the Boss. Milo says that in two years, he has never once seen him blink."},2.4);
sh('eleven',{mood:'warm',amb:'room'},.5,{n:"Ten was taken. So they gave me eleven."},.6,{n:"I told everyone I didn't mind. Eleven is just ten, with something extra."},1.1);
sh('scarf',{set:'kitchen',mood:'play',amb:'room',auto:1,prop:'scarf',cast:[Z(760,{},'idle','ZR',2.3),['MUM',1150,2.4,-1,'idle',{v:'mum'}]]},.5,{mum:"I made a scarf. One half's yellow, and one half's red. I had to unpick two of them."},.7,{k:"Mum, you can't support both teams."},.6,{mum:"I don't support teams, love. I support you. The scarf's just in case it's cold."},1.2);
sh('teammate',{set:'redtown2',mood:'play',amb:'birds',auto:1,cast:[Z(760,{},'idle','ZR',2.3),['BRICK',1170,2.45,-1,'hips',{v:'brick',brow:.2,mouth:'smile'}]]},.5,{brick:"I saved you a seat. On the bus. At dinner. And in the changing room."},.6,{k:"That's three seats, Brick."},.7,{brick:"I was excited."},1.2);
sh('behindbrick',{mood:'play2',amb:'birds'},.4,{n:"And here's something I never knew. Brick is terrifying from the front."},'#turn',.5,{n:"But if you're standing behind him, it's the safest place in the world."},1);
sh('wins',{mood:'drive',amb:'crowd'},.3,{n:"Milo threw it to Brick. Brick gave it to me. I gave it to somebody who was free."},.4,'#two',{n:"We won the first game. We won the next five."},.4,{comm:"Red Town are flying! And it all goes through Zidane!"},.9);
sh('tuesday',{set:'street',mood:'warm',amb:'birds',auto:1,cast:[Z(780),ML(1130),['BRICKH',560,2.35,1,'idle',{v:'brick',brow:.1}]]},.4,{n:"And every Tuesday, the three of us went back to the wall."},.6,{m:"That one was close!"},.4,{brick:"It hit you in the face."},.5,{m:"Why does everyone always say that like it's a bad thing?"},1.1);
sh('lesson',{set:'street',mood:'play',amb:'birds',auto:1,cast:[Z(760),['BRICKH',1140,2.35,-1,'hips',{v:'brick',brow:.2}]]},.4,{brick:"Do you want to know the secret of tackling?"},.5,{k:"I've never tackled anybody in my life, Brick."},.7,{brick:"Look at the ball. Not the leg. Not the face. Just the ball. And if you're going to get there second, don't go."},.9,{n:"I laughed. When was I ever going to need that?"},1.1);
// ---------- THE BOSS
sh('selfishtalk',{set:'redoffice',mood:'tense',amb:'room',auto:1,cast:[Z(700,{mouth:'flat'},'idle','ZR',2.4),BOSS(1200)]},.7,{boss:"Six games. Nine assists. Do you know how many goals?"},.7,{k:"None. But we won them all."},.9,{boss:"I didn't buy a passer, Zidane. I bought the wonderkid."},1,{boss:"So stop giving the ball away. And be him."},1.4);
sh('selfish',{mood:'drive',amb:'crowd'},.3,{n:"So I did. I stopped looking up. I stopped looking at anyone."},.5,{comm:"Zidane goes alone! He could pass! He doesn't! And it's in!"},1);
sh('paper3',{mood:'hype',amb:'crowdlow'},.3,{n:"I scored seven goals in three games. And there it was again. That word."},'#word',1.5);
sh('shades3',{as:'shades',star:'ZR',mood:'play2',amb:'room'},.4,{n:"I found the sunglasses. I'd like to say I'd learned my lesson."},1);
sh('missed',{mood:'sad',amb:'room'},.4,{n:"I missed a Tuesday. And then I missed another one."},.5,{n:"I told myself I was busy. I was looking at pictures of myself."},1.1);
sh('miloangry',{set:'redlocker',mood:'sad',amb:'crowdfar',auto:1,cast:[Z(740,{mouth:'flat'},'idle','ZR',2.35),ML(1130,{mouth:'flat',brow:-.4},'MILO')]},.6,{m:"I was free on Saturday. Brick was free. Everyone was free."},.8,{k:"I scored, though."},.9,{m:"Yeah. You did."},.9,{m:"I didn't ask him to ring the wonderkid. I asked him to ring Zidane."},1.8);
// ---------- WHAT I HEARD
sh('overhear',{mood:'tense',amb:'room'},.6,{n:"I was going to say sorry. I really was. But on the way, I heard a voice."},.6,{boss:"Saturday. United. The girl. Zadie Cole. I want her stopped."},.8,{brick:"I'll tackle her. Properly. With the ball."},1,{boss:"I didn't say anything about the ball."},1.8);
sh('face1',{mood:'none',amb:'room'},.8,{n:"My leg started to ache. It wasn't even raining."},1.4);
sh('brickno',{mood:'tense',amb:'room'},.5,{brick:"No."},1.1,{boss:"What did you say?"},.9,{brick:"I did that once. By accident. I still hear it. I won't do it on purpose."},1.2,{boss:"Then I'll find somebody who will."},1.4);
sh('slab',{mood:'tense'},.4,{n:"And he did. His name was Slab."},.9,{n:"He made Brick look like a cushion."},1.2);
sh('sorrymilo',{set:'redlocker',mood:'warm',amb:'crowdfar',auto:1,cast:[Z(740,{mouth:'sad',brow:-.8},'idle','ZR',2.35),ML(1130,{},'MILO')]},.6,{k:"I'm sorry, Milo. I was being the wonderkid again."},.8,{m:"I know. I like the other one better."},.7,{k:"What's the other one like?"},.8,{m:"Slower. Funnier. Turns up on Tuesdays."},1.3);
sh('confront',{set:'redoffice',mood:'tense',amb:'room',auto:1,cast:[Z(700,{mouth:'flat',brow:.8},'idle','ZR',2.4),BOSS(1200)]},.5,{k:"You can't do that to her."},.8,{boss:"She has your shirt. She has your place. I'm doing you a favour, Zidane."},1.1,{k:"I don't want it."},.7,{boss:"Then sit on the bench. And watch."},1.5);
// ---------- ZADIE COMES
sh('chatz',{mood:'sad',amb:'night'},.4,{n:"I hadn't spoken to Zadie in three months. I typed eleven different messages. I sent her a picture of the wall."},.3,'#sent',1.6);
sh('zcomes',{mood:'warm',amb:'night',tm:'night'},.6,{n:"I waited until it got dark. I didn't think she'd come."},1.1,'#come',2,{n:"She came."},1.2);
sh('warnz',{set:'street',tm:'dusk',mood:'sad',amb:'night',auto:1,cast:[Z(780,{mouth:'flat',brow:-.7}),['ZADIEH',1120,2.2,-1,'idle',{v:'z',mouth:'flat',brow:-.3}]]},.6,{z:"This had better be good."},.7,{k:"Don't play on Saturday. They're going to try and hurt you."},1.3,{z:"Why are you telling me? You're one of them."},.9,{k:"Because I know what it sounds like."},1.6,{z:"I'm still playing, Zidane."},.8,{k:"I know you are. I would have, too."},1.4);
sh('teachz',{set:'street',tm:'dusk',mood:'warm',amb:'night',auto:1,cast:[Z(780),['ZADIEH',1120,2.2,-1,'idle',{v:'z'}]]},.4,{z:"So, are you going to teach me something, or not?"},.7,{k:"Okay. This one's called, looking behind you."},1.3);
sh('drill',{mood:'play',amb:'night',tm:'dusk'},.3,{n:"We practised until the streetlight came on. Look left. Look right. Look behind."},.5,{n:"She got it on the first try. Of course she did."},1);
// ---------- THE MATCH
sh('boo2',{mood:'drive',amb:'boo'},.4,{comm:"And here comes Zidane. Listen to that! They have not forgiven number eleven!"},.5,{n:"So now you're caught up."},1);
sh('coachmeet',{set:'tunnel',mood:'sad',amb:'crowdfar',auto:1,cast:[Z(740,{mouth:'flat',brow:-.4},'idle','ZR',2.35),['COACH',1140,2.5,-1,'idle',{v:'coach'}]]},.6,{coach:"Hello, Zidane. Are you enjoying it?"},1.1,{k:"Not really, Coach."},.9,{coach:"Hm. We've still got your peg, you know. Nobody's touched it."},1.4);
sh('sitting',{mood:'tense',amb:'crowd'},.4,{n:"The Boss left me on the bench. Right next to Brick. He takes up quite a lot of bench."},.7,{brick:"I don't like this."},.6,{k:"Me neither."},1);
sh('zflying',{mood:'drive',amb:'crowd'},.3,{comm:"Zadie Cole again! Past one! Past two! Red Town cannot get near her!"},.8);
sh('subme',{set:'pitch',mood:'tense',amb:'crowdlow',auto:1,cast:[Z(700,{mouth:'flat'},'ready','ZR',2.35),BOSS(1200)]},.4,{boss:"Eighty minutes. We need a goal. Get on. And don't you dare pass."},1.3);
sh('slabgoes',{mood:'tense',amb:'muffled'},.5,{n:"I'd been on the pitch for four minutes when I saw Slab start to run."},.6,'#see',{n:"He wasn't looking at the ball."},1.2);
sh('sprint',{mood:'tense',amb:'muffled'},.3,{n:"I was forty metres away. Mum had been getting up at five in the morning for years. And so had I."},.4,'#go',{n:"I've got lungs now."},1.1);
sh('zeyes',{mood:'tense',amb:'muffled'},.7,{n:"I couldn't stop Slab. Nobody can stop Slab."},.5,{n:"But I could get there first."},.9);
sh('theinch',{mood:'none',amb:'muffled'},.9,'#slide',1.5,'#hit',2.2);
sh('aftertackle',{mood:'none',amb:'hush'},.8,{n:"I had never tackled anybody in my life."},.7,{n:"I got the ball. By about an inch."},1.3);
sh('brickstands',{mood:'none',amb:'hush'},.5,{brick:"With the ball!"},1.2);
sh('zup',{set:'pitch',mood:'warm',amb:'hush',auto:1,cast:[Z(760,{},'idle','ZR',2.35),['ZADIE',1110,2.25,-1,'idle',{v:'z',mouth:'flat',up:.6}]]},.6,{z:"You tackled me."},.7,{k:"Sorry."},.9,{z:"No. I looked behind me, Zidane. I saw him. I saw you, too."},1.5);
sh('theyclap',{mood:'warm',amb:'clap'},.8,{n:"And then forty thousand people, who had been booing me all day, stopped."},.8,'#clap',{n:"And they clapped. In the wrong shirt. In the middle of a match."},1.5);
// ---------- WALKING OUT
sh('fired',{set:'redlocker',mood:'tense',amb:'crowdfar',auto:1,cast:[Z(680,{mouth:'flat',brow:.4},'idle','ZR',2.35),BOSS(1220,{brow:1.2},'hips')]},.6,{boss:"You had one job. Score. And you saved her."},.9,{k:"Yes."},.8,{boss:"You're finished here, Zidane."},1.1,{k:"Yes. I am."},1.2);
sh('gloves',{mood:'warm',amb:'crowdfar'},.6,'#drop',.8,{m:"Then so am I."},1.2,'#two',{brick:"And me."},.9,{boss:"You three will never play football again."},.7,'#blink',1.8);
sh('coachafter',{set:'tunnel',mood:'warm',amb:'crowdfar',auto:1,cast:[Z(740,{mouth:'flat'},'idle','KIDH',2.35),['COACH',1140,2.5,-1,'idle',{v:'coach'}]]},.6,{coach:"That was the best thing you've ever done on my pitch. And you were wearing their shirt."},.9,{k:"Can I come back?"},1,{coach:"Not until the summer. It's the rules. I checked twice."},.8,{k:"What do I do until then?"},.7,{coach:"What did you do before anybody was watching?"},1.5);
sh('blinked',{set:'street',mood:'play',amb:'birds',auto:1,cast:[Z(760),['BRICKH',540,2.35,1,'idle',{v:'brick',brow:.1}],ML(1120)]},.5,{m:"He blinked."},.6,{brick:"I saw it as well."},.7,{k:"Best goal of the season."},1.2);
sh('noclub',{set:'street',mood:'sad',amb:'birds',prop:'cat3',cam:[1.25,850,620,1.0,960,560],cast:[Z(760,{mouth:'flat',brow:-.4}),['BRICKH',540,2.35,1,'idle',{mouth:'flat',brow:-.3}],['MILOH',1120,2.3,-1,'idle',{mouth:'flat',brow:-.4}]]},.4,{n:"So that was that. Three players. No team. No kit. No league."},.6,{n:"The cat came back, though."},1.1);
sh('zjoins',{mood:'warm',amb:'birds'},.6,{z:"Is this a private wall?"},1,{k:"Zadie? You've got a club."},.7,{z:"I've still got a club. I've also got this."},'#poster',2,{n:"The Open Cup. Any team can enter. You didn't need a stadium. You didn't need a manager."},.5,{n:"You just needed five players."},1.1);
sh('count',{mood:'play',amb:'birds'},.4,{m:"Me. In goal."},.4,{brick:"Me. At the back."},.4,{z:"Me. Everywhere."},.5,{k:"And me. That's four."},1.3,{n:"We needed one more."},.8,'#bell',1.4);
sh('fifth',{mood:'play',amb:'birds'},.7,{ger:"I heard you need a pair of legs."},1.1,{n:"Gerald is eighty two now."},1.3);
sh('draw',{mood:'tense',amb:'room'},.5,{n:"We called ourselves The Wall. We entered on Tuesday. On Wednesday, they made the draw."},.7,'#show',{n:"Round one."},1.3,'#red',2);
sh('title',{mood:'hype',amb:'crowdlow',tease:'THE WALL v RED TOWN → EPISODE 4',ep:'EPISODE 3: THE OTHER SHIRT'},5.5);
module.exports=S;if(require.main===module)process.stdout.write(JSON.stringify(S));
