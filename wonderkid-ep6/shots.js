// Episode 6, season two begins: the World Cup.
const S=[];const sh=(id,o,...items)=>S.push({id,...o,items});
const P=(L,x,v,o={},d=1,z=2.3,a='idle')=>[L,x,z,d,a,{v,...o}];
const five=()=>[P('BRICKH',300,'brick',{},1,2.35),P('MILOH',540,'m'),P('KIDH',780,'k'),P('ZADIEH',1120,'z',{},-1,2.2),P('GERALD',1370,'ger',{},-1)];
const st=o=>({set:'street',amb:'birds',auto:1,...o}),ki=o=>({set:'kitchen',amb:'room',auto:1,...o}),ca=o=>({set:'camp',amb:'birds',auto:1,...o}),lo=o=>({set:'greenroom',amb:'room',auto:1,...o});
const four=(a={},k='KIDZ')=>[P('TINO',330,'tino',{},1,2.3),P('CHIPO',610,'chipo'),P(k,890,'k',a),P('FARAI',1190,'far',{},-1,2.1)];
// ================= COLD OPEN
sh('cold6',{mood:'tense',amb:'crowd'},.6,{n:"This is the World Cup final. There are ninety thousand people here."},.5,{n:"It's two all. There's one minute left. And there's only one person between me and the goal."},.8,{n:"Unfortunately, he's my best friend."},.9,'#freeze',.7,{n:"I should probably explain. Again."},1);
sh('title6',{as:'title',mood:'hype',amb:'crowdlow',ep:'EPISODE 6: THE WORLD CUP',tease:'SEASON TWO'},4.2);
// ================= ONE
sh('ch1',{as:'chapter',mood:'play',amb:'birds',num:'ONE',name:'PEAS'},2.4);
sh('pack',ki({mood:'play',cast:[P('KIDH',760,'k'),P('MUM',1150,'mum',{},-1,2.4)]}),.5,{mum:"Have you got everything?"},.5,{k:"Boots. Shin pads. Hat."},.6,{mum:"Peas?"},.6,{k:"Mum. It's the World Cup."},.7,{mum:"They might not have peas."},1.2);
sh('leaving',st({mood:'play',cast:five()}),.4,{n:"Milo, Zadie and Brick got picked for England. I got picked for Zimbabwe."},.5,{n:"So one Monday morning, we all left the same street, to go and beat each other."},.7,{brick:"Is it rude, if I tackle you?"},.5,{k:"It's your job, Brick."},.5,{brick:"I'll say sorry first."},.6,{z:"I won't."},.8,{ger:"I'm coming too. Somebody's got to carry the hats."},1.2);
sh('plane',{mood:'play2',amb:'wind'},.5,{n:"I'd never been to a World Cup before. I practised what to say the whole way there."},1);
sh('meet',ca({mood:'play',cast:four()}),.5,{k:"Hello. I'm Zidane. I'm from Zimbabwe."},1.1,{tino:"Why do you talk like that?"},.5,{k:"Like what?"},.6,{far:"Like the television."},1.3);
sh('england',ca({mood:'sad',cast:[P('KIDZ',960,'k',{mouth:'flat',brow:-.6},1,2.4)]}),.4,{n:"In England, people ask me where I'm really from. I always say, Zimbabwe."},.6,{n:"In my new team, they gave me a nickname. It was, England."},1.5);
sh('dinner',{set:'canteen',mood:'play',amb:'room',auto:1,cast:four()},.5,{n:"At dinner, I tried to fit in."},.6,{k:"Has anybody got any peas?"},1.8,{chipo:"Any what?"},1.2);
sh('dube1',lo({mood:'play',cast:[P('DUBE',560,'dube',{},1,2.45),P('KIDZ',1010,'k',{},-1),P('CHIPO',1260,'chipo',{},-1),P('TINO',1520,'tino',{},-1)]}),.4,{dube:"I am Coach Dube. We are the smallest team in this World Cup."},.5,{dube:"The newspaper has given us marks out of ten. We got two."},.9,{chipo:"Out of ten?"},.6,{tino:"That's good. Last time, we got one."},1.3);
sh('board1',{mood:'tense',amb:'crowdlow'},.4,{n:"And our first game was against England. So, no pressure."},.7,{n:"I mean there was quite a lot of pressure."},1.2);
sh('anthem1',{mood:'tense',amb:'crowdlow'},.5,{n:"Before the game, you stand in a line, and you sing the anthem. And I realised something terrible."},.6,{n:"I only knew the first bit."},.9,'#cam',{n:"So I just moved my mouth. And the camera came down the line. And it stopped on me."},.8,'#screen',.4,{comm:"And there's Zidane, singing... I think that's a list of vegetables."},1.4);
sh('shake',{set:'pitch',mood:'play',amb:'crowdlow',auto:1,cast:[P('KIDZ',780,'k'),P('MILOE',1130,'m',{},-1)]},.4,{m:"Good luck."},.6,{k:"Thanks."},.5,{m:"But not very much."},1.2);
sh('eng1',{mood:'drive',amb:'crowd'},.3,{comm:"Zadie Cole goes past him! And back! And past him again!"},.3,'#shot',.5,{comm:"One nil to England!"},1);
sh('eng2',{mood:'play2',amb:'crowd'},.4,{brick:"Sorry!"},.3,'#hit',1.1,{brick:"Sorry again!"},1.1);
sh('saves6',{mood:'drive',amb:'crowd'},.3,{comm:"Zidane shoots! Saved! Shoots again! Saved again! And again!"},.6,{n:"Milo has been standing in front of my shots for ten years. He knows my left foot better than I do."},1);
sh('lost3',{mood:'sad',amb:'crowdlow'},.5,{n:"We lost three nil. Milo said well played. I hate it when he's nice."},1.3);
sh('locker1',lo({mood:'sad',cast:[P('TINO',640,'tino',{mouth:'flat',brow:.5},1,2.35),P('KIDZ',1080,'k',{mouth:'sad',brow:-.8},-1)]}),.6,{tino:"You looked at them more than you looked at us."},1.1,{k:"They're my friends."},1.1,{tino:"I know they are."},.9,{tino:"So what are we?"},2.2);
// ================= TWO
sh('ch2',{as:'chapter',mood:'mbira',amb:'night',num:'TWO',name:'THE TREE'},2.6);
sh('gogo1s',{as:'vcall',mood:'sad',amb:'night'},.6,{gogo:"You lost."},.7,{k:"I know, Gogo."},.7,{gogo:"The bus driver cried. He had to stop the bus."},1.1,{k:"I don't think I fit in anywhere."},.9,{k:"At home, I'm the one from Zimbabwe. Here, I'm the one from England. I'm not enough of anything."},1.7);
sh('tree',{mood:'mbira',amb:'birds'},.6,{gogo:"Do you remember my tree?"},.7,{gogo:"Its roots are in my garden. But the flowers all fall next door."},.8,{gogo:"I have never once seen anybody ask it to choose."},1.9);
sh('gogo2s',{as:'vcall',mood:'mbira',amb:'night'},.5,{k:"So, I'm a tree?"},.8,{gogo:"Tonight, yes. A sad one."},.9,{gogo:"When you had no ball, what did I give you?"},1.4,{k:"Oh."},1.4);
sh('makeball',{mood:'mbira',amb:'night'},.6,{n:"I went round the whole hotel. I found nine plastic bags, and a bit of string."},.9,{n:"It took me four goes. Gogo makes it look easy."},1.4);
sh('ballmeet',ca({tm:'dawn',mood:'mbira',prop:'pballk',cast:four({mouth:'smile'})}),.5,{far:"What is that?"},1.1,{tino:"I know what that is."},1,{tino:"My brother made me one of those."},.8,{chipo:"Mine had a sock in the middle."},.8,{far:"Mine was mostly sock."},1.3);
sh('sameball',{mood:'mbira',amb:'birds'},.4,{n:"Every one of them had started with that ball. And so had I."},.8,{n:"It still didn't bounce. We played with it until it was dark."},1.4);
sh('peas',ca({tm:'dusk',mood:'mbira',cast:four({mouth:'grin'})}),.3,{far:"Pass it, Peas!"},.8,{k:"Who's Peas?"},.7,{chipo:"You are."},.9,{n:"Nobody called me England after that. They called me Peas. I liked that one."},1.4);
sh('pray6',{mood:'warm',amb:'birds'},.6,{n:"I'm a Muslim. So I get up before the sun does, to pray."},.8,{n:"I thought I'd be the only one awake."},.6,'#far',1.1,{far:"Is there room for one more?"},.8,{k:"You're Muslim too?"},.6,{far:"My whole life. Budge up, Peas."},1.8);
sh('learn',{set:'canteen',mood:'mbira',amb:'night',auto:1,cast:[P('CHIPO',700,'chipo'),P('KIDZ',1110,'k',{},-1)]},.4,{n:"And every night, Chipo taught me the anthem."},.7,{chipo:"No. Again. You just sang about a goat."},1,{k:"Is it a nice goat?"},.8,{chipo:"Again."},1.2);
// ================= THREE
sh('ch3',{as:'chapter',mood:'hype',amb:'crowdlow',num:'THREE',name:'TWO OUT OF TEN'},2.4);
sh('bra1',{mood:'drive',amb:'crowd'},.3,{comm:"Brazil have won the World Cup more than anybody. Zimbabwe have never won a game."},.4,{comm:"Tino, to Farai! Farai, to Zidane! Zidane, back to Farai!"},.3,'#shot',.5,{comm:"Oh, that is beautiful! One nil!"},1);
sh('bra2',{mood:'drive',amb:'crowd'},.3,{comm:"Brazil shoot! Chipo saves it! With her face!"},.7,{chipo:"I'm fine! I'm fine! Who won?"},1.2);
sh('homewatch',{mood:'play',amb:'night'},.5,{n:"Back in our street, everybody watched it on one very small telly."},.7,{n:"Even the Boss. He stood at the back, in his hat."},1.2,{boss:"Pass it."},1.6,{boss:"I had something in my throat."},1.4);
sh('results',{mood:'drive2',amb:'crowdlow'},.3,{n:"We beat Brazil."},.4,'#r2',{n:"We drew with Japan."},.4,'#r3',{n:"We beat Germany. I still don't know how."},.4,'#r4',{n:"And we beat France, in the last minute, off Tino's bottom."},1);
sh('paper6',{mood:'play',amb:'room'},.4,{n:"The newspaper said sorry. They gave us a three."},1.4);
sh('engwin',{mood:'tense',amb:'crowd'},.4,{n:"And on the other side, England kept winning too. Five games. And Milo hadn't let in one single goal."},1.4);
sh('gogoarr',lo({mood:'mbira',cast:[P('GOGO',560,'gogo',{},1,2.35),P('DUBE',1010,'dube',{mouth:'o'},-1,2.45),P('KIDZ',1340,'k',{mouth:'o'},-1)]}),.5,{n:"On the day of the semi final, somebody knocked on our door."},.7,{gogo:"I came on three aeroplanes. Who is in charge here?"},.8,{dube:"I am."},.8,{gogo:"Thank you. You can sit down now."},1.5);
sh('gogotalk',lo({mood:'mbira',cast:[P('GOGO',520,'gogo',{},1,2.35),P('TINO',960,'tino',{},-1),P('FARAI',1210,'far',{},-1,2.1),P('KIDZ',1470,'k',{},-1)]}),.4,{gogo:"You. Stand up straight. You. Have you eaten?"},.6,{far:"Yes, Gogo."},.6,{gogo:"Eat again."},.8,{gogo:"I have listened to football on the radio for seventy years. I have never once heard them say our name in a final."},1.2,{gogo:"I am seventy nine. Please hurry up."},1.6);
sh('gogoger',{set:'seats',mood:'play2',amb:'crowdlow',auto:1,cast:[P('GERALD',760,'ger',{},1,2.35),P('GOGO',1170,'gogo',{},-1,2.35)]},.4,{ger:"Gerald. Eighty two. And a half."},.8,{gogo:"Then sit down, young man. You are in my way."},1.5);
sh('semi',{mood:'drive2',amb:'crowd'},.3,{comm:"Argentina, one. Zimbabwe, one. Eighty nine minutes. And here comes Zidane!"},.4,{comm:"He looks up! He sees Farai!"},.3,'#shot',.5,{comm:"Two one! The smallest team in the World Cup are in the final!"},1.4);
sh('fixture6',{mood:'tense',amb:'crowdlow'},.5,{n:"And then, the other semi final finished."},.8,'#show',2.6);
// ================= the wall, the night before
sh('hotel',{mood:'sad',amb:'night'},.8,{n:"I couldn't sleep. There was a wall behind our hotel. So I did what I always do."},.9,'#k1',2.2,{n:"And then, from the other side,"},.6,'#k2',1.8);
sh('walltalk',{mood:'warm',amb:'night'},.5,{k:"Milo?"},1,{m:"You're not supposed to talk to me. It's the final tomorrow."},.8,{k:"I'm not talking to you. I'm talking to a wall."},1.1,{m:"Oh. Okay, then."},1.4,{m:"What if it's just us? You and me, at the end?"},1.1,{k:"Then I'll shoot."},.9,{m:"Good. Then I'll save it."},1.6,{m:"Zidane? Whoever loses,"},.5,{k:"Yeah?"},.6,{m:"Buys the pies. On Tuesday."},1.1,{k:"Night, wall."},.8,{m:"Night, wall."},1.8);
// ================= FOUR
sh('ch4',{as:'chapter',mood:'drive',amb:'crowdlow',num:'FOUR',name:'THE FINAL'},2.4);
sh('anthem2',{mood:'mbira',amb:'hush'},.7,{n:"Ninety thousand people. The camera came down the line. And it stopped on me."},.9,{n:"And this time, I knew every word."},1.8,'#mum',.4,{n:"Mum knew them too. She'd always known them. She'd just never had anybody to sing them with."},1.6,'#milo',.3,{n:"And Milo was watching me. He's known me for ten years. He'd never heard that bit."},1.6);
sh('fin1',{mood:'drive',amb:'crowd'},.3,{comm:"Zadie Cole! Past one! Past two! Oh, she's hungry today!"},.3,'#shot',.5,{comm:"One nil, England!"},1);
sh('fin2',{mood:'drive2',amb:'crowd'},.3,{comm:"Corner, from Zidane! Tino's up! Tino!"},.3,'#head',.5,{comm:"One all! That's the first goal Milo has let in, in the whole World Cup!"},1);
sh('fin3',{mood:'drive',amb:'crowd'},.3,{comm:"It's a scramble! It's hit Brick! It's hit him again! It's gone in!"},.6,{brick:"Sorry! No, wait. Yes!"},.9);
sh('halftime',lo({mood:'tense',amb:'crowdfar',cast:[P('DUBE',560,'dube',{mouth:'flat'},1,2.45),P('KIDZ',960,'k',{mouth:'flat'},-1),P('TINO',1220,'tino',{mouth:'flat'},-1),P('FARAI',1480,'far',{mouth:'flat'},-1,2.1)]}),.5,{dube:"Two one down. Does anybody want to say something?"},1.1,{k:"In our street, we've got a wall. If you're stuck, you kick it at the wall, and it gives it back."},.8,{far:"We haven't got a wall, Peas."},.9,{k:"We've got each other. It's the same thing."},1.6);
sh('fin4',{mood:'drive2',amb:'crowd'},.3,{comm:"Zidane, to Tino, and back! Zidane, to Farai, and back! It's like he's playing against a wall!"},.3,'#shot',.5,{comm:"Two all! What a final!"},1.1);
sh('gerheart',{set:'seats',mood:'play2',amb:'crowd',auto:1,cast:[P('GERALD',760,'ger',{},1,2.35),P('GOGO',1170,'gogo',{},-1,2.35)]},.3,{ger:"I can't look. Tell me what happens."},.7,{gogo:"I can't look either. I was asking you."},1.1);
sh('caughtup',{mood:'tense',amb:'hush'},.5,{n:"So now you're caught up. One minute left. Two all. Me, and Milo."},1,{m:"Come on, then."},1.1,{n:"He knew everything. He knew I go top left when I'm nervous. He knew I go bottom right when I'm not."},.8,{n:"I couldn't think of one single thing that Milo didn't know about me."},1.3);
sh('thepost',{mood:'none',amb:'hush'},.8,{n:"And then I saw the post."},1.1,{n:"And I thought, that looks a bit like a wall."},1.3,'#run',.9,'#kick',.55,'#post',.6,'#in',.5,{comm:"He's hit the post! He's missed it! No! No! He meant it! Farai! Three two!"},.5,{comm:"Zimbabwe have won the World Cup!"},1.8);
sh('thanks6',{mood:'warm',amb:'crowdfar'},.6,{n:"The first thing I did was thank Allah."},.9,{n:"Me and Farai, in the middle of all that noise."},1.8);
sh('party6',{set:'pitch',conf:1,mood:'hype',amb:'crowd',auto:1,cast:[P('TINO',480,'tino',{mouth:'open'},1,2.3,'cheer'),P('KIDZ',780,'k',{mouth:'open'},1,2.3,'cheer'),P('CHIPO',1080,'chipo',{mouth:'open'},-1,2.3,'cheer'),P('FARAI',1370,'far',{mouth:'open'},-1,2.1,'cheer')]},.5,{far:"You passed it to a post!"},.4,{tino:"He passed it to a post!"},1.2);
sh('home6',{mood:'mbira',amb:'crowd'},.3,{n:"They heard it in Harare. They heard it in our street. The Boss threw his hat in the air."},.6,{n:"Then he went and got it back, and looked round to see if anybody saw."},1.2);
sh('otherway',{mood:'sad',amb:'crowdfar'},.6,{n:"Everybody ran one way. I ran the other way."},1.8);
sh('milodown',{set:'pitch',dim:1,mood:'warm',amb:'crowdfar',auto:1,cast:[P('KIDZ',800,'k',{mouth:'smile',brow:-.4}),['MILOE',1160,2.3,-1,'sit',{v:'m',mouth:'sad',brow:-.9}]]},.6,{k:"Don't move. I'm here."},1.5,{m:"I had it covered. I had everything covered."},1.1,{m:"You passed it to a post."},.9,{k:"It was free."},1.6,{m:"Whoa."},1,{m:"Do that again."},.9,{k:"I don't know how I did it."},2);
sh('cup',{mood:'warm',amb:'crowd'},.5,{tino:"Peas. You lift it."},.9,{k:"You're the captain."},.7,{tino:"Then that's an order."},.9,'#lift',2.6);
sh('gogocup',{set:'pitch',mood:'mbira',amb:'crowdlow',auto:1,prop:'cupheld',cast:[P('KIDZ',760,'k',{mouth:'grin'}),P('GOGO',1150,'gogo',{},-1,2.4)]},.5,{gogo:"It's very heavy."},.7,{k:"It's the World Cup, Gogo."},.8,{gogo:"I can see that. What do you cook in it?"},1.6);
sh('which',{mood:'play',amb:'crowdlow'},.4,{comm:"Zidane! Everybody wants to know! So, which one are you? Zimbabwe, or England?"},1.7,{k:"Yes."},2);
// ================= FIVE
sh('parade',{mood:'mbira',amb:'crowd'},.5,{n:"We took it home to Harare, on the top of a bus. It was October. Everything was purple."},.7,{n:"I'd only ever remembered it. I'd forgotten it was real."},1.6);
sh('cook',{mood:'mbira',amb:'room'},.4,{n:"Gogo cooked sadza in it. For sixty people. She says it's a very good pot."},1.5);
sh('ch5',{as:'chapter',mood:'warm',amb:'birds',num:'THE LAST BIT',name:'TUESDAY'},2.4);
sh('pies',st({mood:'warm',prop:'pies',cast:five()}),.5,{m:"One pound each. That's five pounds. You're lucky I like you."},.7,{brick:"I scored in a World Cup final. With my ear."},.7,{z:"I've already started training for the next one."},1.2);
sh('knees',{set:'street',tm:'dusk',mood:'sad',amb:'birds',auto:1,cast:[P('KIDH',780,'k'),P('GERALD',1130,'ger',{},-1)]},.5,{k:"Are you all right, Gerald?"},.8,{ger:"Just the knees. That was a good trip."},.8,{ger:"I think it might have been my last one."},2);
sh('letter6',{mood:'tense',amb:'birds'},.5,{n:"And then Coach came round the corner. He was running. Coach never runs."},.6,{coach:"This came. It's for you lot."},.9,'#open',2.6);
sh('names6',{mood:'sad',amb:'hush'},.6,{n:"The Premier League. The actual, real, professional Premier League."},.8,'#n1',.7,'#n2',.7,'#n3',.7,'#n4',1.1,{n:"There were four names on it."},1.3,{n:"I counted twice."},2);
sh('gerknow',st({tm:'dusk',mood:'sad',cast:five().map(c=>[...c.slice(0,5),{...c[5],...(c[0]=='GERALD'?{}:{mouth:'sad',brow:-.7})}])}),.8,{k:"Gerald..."},1.3,{ger:"It's all right. I can count, too."},1.6);
sh('title',{mood:'hype',amb:'crowdlow',ep:'THE WORLD CUP',tease:'NEXT: THE PREMIER LEAGUE'},6.5);
module.exports=S;if(require.main===module)process.stdout.write(JSON.stringify(S));
