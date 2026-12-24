// ZERO TO A MILLION - Episode 1. S(id, set, options, lines)
// cast DSL: name@x[,z][>x2[,z2]][:pose][:crown][:box]   cam: wide | cu:name | mid:name | low:name | two:a,b
const shots=[];let part=1;
const S=(id,set,o,...lines)=>shots.push({id,part,set,...o,lines:lines.map(l=>{const i=l.indexOf(': ');return{who:l.slice(0,i),text:l.slice(i+2)}})});

// ---------------- PART 1: ZERO ----------------
S('a01','street',{tod:'dawn',cam:'mid:you',cast:'you@-3,.2:sleep',props:'homebox@-3.6,-1 pigeon@-1.72,1.3,.6',music:'chill',money:0,sfx:'birds@0'},
 "narr: You wake up. It is six in the morning. And something is standing on your face.");
S('a02','street',{tod:'dawn',cam:'cu:you',cast:'you@-3:shock',props:'homebox@-3,-1.2 pigeon@-2.2',sfx:'coo@.1'},
 "you: Ah! Rent! We talked about this!",
 "narr: That is a pigeon. You named him Rent, because he shows up every single morning, and you never have anything to give him.");
S('a03','street',{tod:'dawn',cam:'mid:you',cast:'you@-3:idle',props:'homebox@-.7,-.7 pigeon@-4.2',money:0},
 "narr: Here is everything you own. One hoodie. One left shoe that is really good. One right shoe that is trying its best. And one cardboard box, which is your bedroom, your kitchen, and your front door.",
 "narr: Your bank account? Zero dollars. Not almost zero. Zero, zero.");
S('a04','street',{tod:'dawn',cam:'low:you',cast:'you@-3:think',props:'homebox@-.7,-.7 pigeon@-4.2'},
 "you: Okay. Today is the day. Today, I start going to one million dollars.",
 "narr: The pigeon laughs at you. You didn't know pigeons could do that.");
S('title1','title',{big:'ZERO TO A MILLION',small:'EPISODE 1  -  THE CROWN IN THE BOX',dur:4.5,sfx:'boom@.05 cash@.4',music:'hero'});
S('a05','street',{tod:'day',cam:'wide',cast:'you@-4:idle',crowd:7,props:'homebox@-5.5,-.5 limo@14>3',music:'villain',sfx:'horn@.35'},
 "narr: This is Main Street. And see all those signs? Brickwell Bank. Brickwell Burgers. Brickwell Bricks. One man owns almost everything in this city. His name is Sterling Brickwell.",
 "narr: And this, unfortunately, is his son.");
S('a06','street',{tod:'day',cam:'low:brick',cast:'brick@2:proud',props:'limo@4.6,-1.6',sfx:'boom@.05'},
 "brick: Ew. Why does the sidewalk smell like a sandwich that gave up?",
 "narr: Brick Brickwell. Yes, that is his real name. He has a gold watch on each arm, in case one of them gets tired.");
S('a07','street',{tod:'day',cam:'two:you,brick',cast:'you@-1.2:idle brick@1.2:proud',props:'homebox@-3.4,-.6 limo@5,-1.8'},
 "brick: Aww, look at this! Somebody threw out a box, and it came with a person inside.",
 "you: It's not trash. It's my house.",
 "brick: [laugh] Your house? My dog has a house. My dog's dog has a house!");
S('a08','street',{tod:'day',cam:'cu:brick',cast:'you@-1.2:idle brick@1.2:point',props:'limo@5,-1.8'},
 "brick: Here. I feel generous today. This is one penny. Don't spend it all in one place.");
S('a09','street',{tod:'day',cam:'mid:you',cast:'you@-1.2:shock brick@1.2:proud',props:'homebox@-3.4,-.6 coin@-.4,1',money:.01,sfx:'coin@.1'},
 "narr: He drops it on the ground. He wants to see if you'll pick it up.",
 "narr: And you do. Because one penny is infinity percent more money than you had a minute ago. Seriously. Check the math.");
S('a10','street',{tod:'day',cam:'two:you,brick',cast:'you@-1.2:point brick@1.2:shock',props:'homebox@-3.4,-.6 limo@5,-1.8'},
 "you: Thanks! I'll pay you back.",
 "brick: What? No. You're supposed to be sad about it.",
 "you: One day, I'm going to have a million dollars. And I'm giving you this exact penny back.");
S('a11','street',{tod:'day',cam:'low:brick',cast:'brick@1.2:kick',props:'homebox@-.4 limo@5,-1.8',fx:'shake',sfx:'thud@.75'},
 "brick: A million dollars? You can't even afford a lid for your box! Oops. My foot slipped.");
S('a12','street',{tod:'day',cam:'mid:you',cast:'you@-2:sad',props:'tipbox@-.6 limo@4>16,-1.8',music:'sad',sfx:'horn@.6'},
 "narr: He kicks your house over. Then he gets back in his very long car and drives eleven feet, to the next building.",
 "narr: You go to pick up your box. And that's when you hear it. Something rattles.");
S('a13','insert',{prop:'boxcrown',tod:'dark',music:'mystery',sfx:'shimmer@.25',fx:'spark'},
 "narr: At the very bottom, under the last flap, there is a tiny crown.",
 "narr: Not plastic. Not a toy. It's cold, and it's heavy, and it is definitely gold. And right in the front, there's an empty hole, where something is supposed to go.");
S('a14','street',{tod:'day',cam:'cu:you',cast:'you@-2:hold',held:'you:tinycrown',props:'tipbox@-.2 pigeon@-3.4'},
 "you: Rent. Have you been sleeping on top of a crown this whole time?",
 "narr: The pigeon looks away. That is a yes.");
S('a15','street',{tod:'day',cam:'mid:you',cast:'you@-2:think',held:'you:tinycrown',props:'homebox@-.2,-.6 pigeon@-3.4'},
 "narr: Now, you could sell it. You could probably eat for a year. But there are three words scratched on the inside. Tiny letters. You have to squint.",
 "you: Not. For. Sale.",
 "narr: Well. That's oddly specific.");
S('a16','street',{tod:'day',cam:'two:you,rosa',cast:'you@-7>1.6:walk rosa@4.2,-.3:cook',props:'cart@5',crowd:5,music:'chill',sfx:'sizzle@.1'},
 "narr: So you put the crown in your pocket, and you follow the greatest smell in the world. This is Rosa's Taco Cart. It's the only thing on Main Street that Brickwell doesn't own.",
 "rosa: You going to buy something, kid, or are you just going to breathe my tacos for free?");
S('a17','street',{tod:'day',cam:'two:you,rosa',cast:'you@2.2:idle rosa@4.2,-.3:idle',props:'cart@5'},
 "you: I have one penny.",
 "rosa: For one penny, you can look at the lettuce.",
 "you: What if I work for it? I can clean. I can carry stuff. I can yell the word tacos really loud.");
S('a18','street',{tod:'day',cam:'cu:rosa',cast:'you@2.2:idle rosa@4.2,-.3:idle',props:'cart@5'},
 "rosa: Hmm. Thirty years I've been on this corner. You know how many people asked me for free food? Thousands. You know how many asked me for a bucket? One. Grab the bucket.");
S('a19','street',{tod:'day',cam:'mid:you',cast:'you@2.6:scrub rosa@5,-.6:cook',props:'cart@5 bucket@1.6,.6',sfx:'scrub@.05 scrub@.4'},
 "narr: You scrub that cart for four hours. You find a taco from two thousand and nine. You find another cart under the first cart. By the end, it shines so hard that airplanes are confused.");
S('a20','street',{tod:'day',cam:'two:you,rosa',cast:'you@2.2:cheer rosa@4.2,-.3:idle',props:'cart@5',money:5.01,sfx:'cash@.1'},
 "rosa: Five dollars. And one taco. Eat slowly, or you'll cry.",
 "narr: You do not eat slowly. You do cry. It's the best taco of your life.");
S('a21','street',{tod:'day',cam:'wide',cast:'you@1.8:think rosa@4.2,-.3:cook',props:'cart@5 pigeon@.6',line:8,crowd:0},
 "narr: And while you chew, you notice something. Rosa's line goes all the way down the block. It's a hundred degrees outside. And every single person is standing there, squinting, with the sun right in their eyes.",
 "narr: Rich people see a line. You see a problem. And a problem is just money wearing a disguise.");
S('a22','street',{tod:'day',cam:'cu:you',cast:'you@1.8:shock',held:'you:tinycrown',props:'pigeon@.4 stack@-.5,-1',music:'hero',sfx:'ding@.45'},
 "you: They need shade. Something for their heads. Something cheap. Something like...",
 "narr: You look at the tiny crown. You look at the pile of empty boxes behind the store. You look at the tiny crown again.",
 "you: Oh. Oh, that's good.");
S('a23','alley',{tod:'day',cam:'mid:you',cast:'you@0:craft',props:'stack@-2.2,-1 pigeon@1.6 table@0,1',money:1.01,sfx:'scrub@.3 cash@.1'},
 "narr: One roll of tape and one yellow marker costs four dollars. The cardboard is free. Because to everybody else in this city, it's garbage.",
 "narr: Cut. Fold. Tape. The first one looks like a sad waffle. The second one looks like a happy waffle. But the third one?");
S('a24','alley',{tod:'day',cam:'low:you',cast:'you@0:proud:crown',props:'stack@-2.2,-1 pigeon@1.6:crown table@-.2,-1.4',sfx:'shimmer@.05',fx:'spark'},
 "narr: The third one is a crown.",
 "you: Everybody deserves to be king of something.");
S('a25','street',{tod:'day',cam:'wide',cast:'you@0:cheer:crown rosa@4.2,-.3:cook',props:'cart@5 stack@-1.3,-.4',line:8,music:'chill'},
 "you: Crowns! Get your crowns! Keep the sun off your face, and look like royalty! Two dollars!",
 "narr: Nobody moves. One man coughs. A baby looks at you with pity.");
S('a26','street',{tod:'day',cam:'two:you,girl',cast:'you@-.8:idle:crown girl@.8:idle',props:'stack@-2.4,-.4'},
 "girl: Excuse me. Does it make me a real queen?",
 "you: It's cardboard. So, no. But do you want to know a secret? Real queens just have a hat, and a lot of confidence.",
 "girl: I have so much confidence. Dad! Give me two dollars!");
S('a27','street',{tod:'day',cam:'low:girl',cast:'you@-1.6,-.4:cheer:crown girl@.8:proud:crown',money:3.01,sfx:'cash@.15',fx:'coins'},
 "girl: Bow down, everybody! I'm the queen of tacos!",
 "narr: And that is all it takes. One tiny queen. Now everybody in line wants one.");
S('a28','street',{tod:'day',cam:'wide',cast:'you@0:cheer:crown rosa@4.2,-.3:cheer:crown',props:'cart@5 stack@-1.3,-.4',line:9,lineCrown:1,money:101.01,fx:'coins',music:'hero',sfx:'cash@.1 cash@.3 cash@.5 cash@.65'},
 "narr: Ten crowns. Twenty crowns. The mailman buys one. A dog buys one. By sunset, you have sold fifty crowns, at two dollars each. You count it three times.",
 "you: One hundred and one dollars. And one cent!");
S('a29','street',{tod:'sunset',cam:'two:you,rosa',cast:'you@1.8:proud:crown rosa@4,-.3:idle:crown',props:'cart@5'},
 "rosa: You know, most people get one hundred dollars, and they spend one hundred dollars.",
 "you: What should I do with it?",
 "rosa: Make it have babies.",
 "you: That's the weirdest good advice I've ever heard.");
S('a30','street',{tod:'sunset',cam:'wide',cast:'you@-1:shock:crown rosa@4.2,-.3:idle brick@9>1.4:walk',props:'cart@5 limo@8,-1.8',music:'villain',sfx:'horn@.05'},
 "narr: And that is exactly when you hear the longest car horn in the world.",
 "brick: Well, well, well. The box is making hats now.");
S('a31','street',{tod:'sunset',cam:'cu:brick',cast:'you@-1:idle:crown brick@1.4:proud',props:'limo@6,-1.8'},
 "brick: Cute. Really cute. Quick question. Whose sidewalk is that, under your feet?",
 "you: Um. Everybody's?",
 "brick: Wrong! It's a Brickwell sidewalk. Read the bricks. They literally say Brickwell.");
S('a32','street',{tod:'sunset',cam:'two:you,brick',cast:'you@-1:sad:crown brick@1.4:point',props:'limo@6,-1.8',money:1.01,sfx:'thud@.35'},
 "brick: And there's a sidewalk fee. It's, let me see, how much do you have? One hundred dollars. Wow. What a coincidence.",
 "narr: You look at Rosa. Rosa looks at the ground. She knows the rule. Everybody on this street knows the rule. Pay the Brickwells, or disappear.");
S('a33','street',{tod:'sunset',cam:'low:brick',cast:'brick@1.4:proud',props:'limo@4,-1.8'},
 "brick: And this is just the beginning. Every sidewalk, every corner, every inch. My father owns it all. So where are you going to sell your little hats now, box kid? The moon?");
S('a34','street',{tod:'night',cam:'mid:you',cast:'you@-3:sit',props:'homebox@-.7,-.7 pigeon@-4.1 lamp@-5',music:'sad'},
 "narr: One hundred and one dollars, down to one dollar and one cent. In nine seconds.",
 "narr: You sit in your box. You could quit. Honestly, nobody would even notice. That's the hardest part about starting at the bottom. Nobody's watching.");
S('a35','street',{tod:'night',cam:'cu:you',cast:'you@-3:hold',held:'you:tinycrown',props:'homebox@-.7,-.9 pigeon@-4.1 lamp@-5',music:'mystery'},
 "narr: But then the streetlight hits the crown. And you see something else in there. Behind the words. It's a tiny picture.",
 "you: Is that a clock?");
S('a36','office',{tod:'night',cam:'mid:father',cast:'father@0,-1:idle brick@2.6,0:proud',music:'villain'},
 "narr: And at that exact moment, on the ninety-ninth floor of Brickwell Tower, Brick is telling his father a funny story.",
 "brick: And then I kicked his box over, and this shiny little thing was rattling around in there. Like a tiny gold crown or something. So dumb.");
S('a37','office',{tod:'night',cam:'cu:father',cast:'father@0,-1:shock',sfx:'boom@.02 glass@.02',fx:'shake',music:'none'},
 "father: What did you just say?");
S('end1','title',{big:'END OF PART 1',small:'$1.01   -   $999,998.99 TO GO',dur:4,sfx:'boom@.05'});

// ---------------- PART 2: KING OF CARDBOARD ----------------
part=2;
S('b00','title',{big:'PART 2',small:'KING OF CARDBOARD',dur:3,sfx:'boom@.05',music:'hero'});
S('b01','office',{tod:'night',cam:'two:father,brick',cast:'father@-1,-.4:point brick@1.4,0:shock',music:'villain'},
 "father: A crown. Small. Gold. With a hole in the front.",
 "brick: I mean, I guess? Dad, it was in a garbage box. With a garbage kid.",
 "father: How old was this kid?",
 "brick: I don't know! My age? Why does it matter?");
S('b02','office',{tod:'night',cam:'low:father',cast:'father@0,-1:proud'},
 "father: Because that crown is supposed to be at the bottom of the river.",
 "narr: And for the first time in his life, Brick sees something on his father's face that he has never seen before. His father is scared.",
 "father: Get me that crown, Brick. I don't care what it costs.");
S('b03','street',{tod:'day',cam:'mid:you',cast:'you@-1:sad pip@9>.8:run',props:'homebox@-3,-.6 pigeon@-2.2',music:'chill',sfx:'whoosh@.55'},
 "narr: You don't know any of that. You're busy with your own problem. You've got one dollar and one cent, and nowhere to stand.",
 "pip: Found you! You're the crown kid! I've been looking for you since yesterday!");
S('b04','street',{tod:'day',cam:'cu:pip',cast:'you@-1:shock pip@.8:cheer',props:'homebox@-3,-.6'},
 "pip: Hi! I'm Pip! I bought crown number thirty-one! I have eleven notebooks, I'm really good at maps, and I think you're a genius with a terrible location!",
 "narr: She said all of that in one breath.");
S('b05','insert',{prop:'map',tod:'day',sfx:'paper@.05 ding@.7',music:'mystery'},
 "pip: Look. This is the whole city. Everything red belongs to Brickwell.",
 "you: Pip. It's all red. You just painted a map red.",
 "pip: Look closer! Right there! One tiny little line, right behind the taco cart. It's six feet wide. Nobody owns it. The owner's name on the city paper is just blank.");
S('b06','street',{tod:'day',cam:'two:you,pip',cast:'you@-1:think pip@.8:point',props:'homebox@-3,-.6'},
 "you: So Brick can't charge me to stand there?",
 "pip: Nobody can! And do you want to know the weirdest part? The name of it. It's called Crown Alley.",
 "narr: You feel the tiny crown in your pocket. It suddenly feels a little bit warm.");
S('b07','alley',{tod:'day',cam:'wide',cast:'you@-1:idle pip@1:cheer',props:'trash@-3 trash@2.8 trash@0,-2 pigeon@-2 raccoon@3.4,-1 raccoon@-3.6,-1.2',music:'chill'},
 "narr: Crown Alley is, how do we say this nicely, disgusting. There's a mattress. The mattress has a mattress.",
 "pip: I love it! It has so much potential!",
 "you: It has so many raccoons.");
S('b08','alley',{tod:'day',cam:'wide',cast:'you@-2:scrub pip@2:scrub rosa@0,-1:scrub',props:'bucket@-1 bucket@3 stack@4,-1',music:'hero',sfx:'scrub@.1 scrub@.4 pop@.7'},
 "narr: But you know how to use a bucket now. You scrub it. Pip paints it. Rosa brings lunch, and then pretends that she isn't helping, while helping.");
S('b09','alley',{tod:'day',cam:'wide',cast:'you@-1.2:proud:crown pip@1.2:cheer:crown rosa@3,-.4:idle:crown',props:'shop@0,-1.6 pigeon@-2.6:crown',fx:'confetti',sfx:'cheer@.1'},
 "narr: And by the next morning, there's a sign. Crown Alley. Everybody is king of something.",
 "you: Pip, you're my partner now. We split everything.",
 "pip: We have one dollar!",
 "you: Then you're fifty cents rich.");
S('b10','alley',{tod:'day',cam:'two:you,pip',cast:'you@-1:craft:crown pip@1:point:crown',props:'shop@0,-1.6',money:25.01,sfx:'cash@.1',fx:'coins'},
 "narr: Day one. Twelve crowns. Twenty-four dollars.",
 "pip: Okay, I did the numbers. Everybody asks if we can put their name on it. So what if we do? Custom crowns. Five dollars!",
 "you: Would people pay more, just for their own name?",
 "pip: People love their own name. It's like, everyone's favorite word.");
S('b11','alley',{tod:'day',cam:'wide',cast:'you@-1:cheer:crown pip@1:cheer:crown girl@3:cheer:crown',props:'shop@0,-1.6',crowd:8,crowdCrown:1,money:225.01,sfx:'cash@.1 cheer@.4 cash@.5',fx:'coins confetti'},
 "narr: Remember the Queen of Tacos? She turns seven on Saturday. She invites her whole school. Forty custom crowns, five dollars each. That's two hundred dollars, in one birthday party.",
 "girl: Best birthday ever! You're all invited to my kingdom!");
S('b12','street',{tod:'day',cam:'low:brick',cast:'brick@0:proud',props:'limo@4,-1.8 brickshop@-3.6,-1.8',music:'villain',sfx:'boom@.05'},
 "narr: And that's when Brick opens a store. Right across the street.",
 "brick: Welcome to Brick's Better Crowns! They're bigger! They're shinier! And they only cost one dollar! Because I can lose money forever, and I won't even notice!");
S('b13','alley',{tod:'day',cam:'two:you,pip',cast:'you@-1:sad:crown pip@1:sad:crown',props:'shop@0,-1.6 pigeon@2.6',music:'sad'},
 "narr: By noon, your line is gone. Even the raccoons go over there.",
 "pip: He's selling them for less than they cost! That's not business! That's just being mean, with a cash register!",
 "you: Wait. Pip. What are his crowns made of?");
S('b14','street',{tod:'day',cam:'mid:brick',cast:'brick@0:proud',props:'brickshop@-3.6,-1.8',crowd:6,crowdCrown:2,music:'chill',sfx:'thud@.55 thud@.7 thud@.8',fx:'shake'},
 "brick: Only the finest material in the world! Brick!",
 "narr: He made the crowns. Out of bricks. Actual bricks. Each one weighs nineteen pounds.");
S('b15','street',{tod:'day',cam:'wide',cast:'brick@0:shock',props:'brickshop@-3.6,-1.8',crowd:9,crowdCrown:2,crowdSad:1,sfx:'thud@.15 thud@.3 thud@.45'},
 "narr: People are walking in circles. A man looks down to tie his shoe, and he just stays there. For the rest of the afternoon.",
 "brick: Stand up straight! You look amazing! Stop falling over!");
S('b16','alley',{tod:'day',cam:'wide',cast:'you@-1:cheer:crown pip@1:cheer:crown rosa@3.2,-.4:cheer:crown',props:'shop@0,-1.6',crowd:9,crowdCrown:1,money:1725.01,music:'hero',sfx:'cash@.1 cash@.25 cash@.4 cheer@.6',fx:'coins'},
 "narr: By Sunday, everybody's back. And they bring their friends. Three hundred custom crowns, in one weekend. Your fingers are basically tape now.",
 "pip: One thousand, seven hundred, and twenty-five dollars! And one cent! Why do we always have one cent?",
 "you: That's Brick's penny. That one's special.");
S('b17','alley',{tod:'sunset',cam:'cu:you',cast:'you@-1:proud:crown pip@1:idle:crown',props:'shop@0,-1.6'},
 "narr: You go to sleep that night feeling something you haven't felt in a long time. You feel safe.",
 "narr: So, obviously, that's when it starts to rain.");
S('b18','alley',{tod:'storm',cam:'wide',cast:'you@-1:shock:crown pip@1:shock:crown',props:'shop@0,-1.6 stack@-3,-.6',fx:'rain shake',music:'sad',sfx:'thunder@.02 thunder@.6'},
 "pip: The crowns! Get the crowns inside!",
 "you: We don't have an inside! We have an alley!");
S('b19','street',{tod:'storm',cam:'wide',cast:'you@-3:sad girl@.4:sad:crown',crowd:9,crowdCrown:3,crowdSad:1,fx:'rain',sfx:'thunder@.4'},
 "narr: All over the city, three hundred cardboard crowns turn into three hundred hats made of wet cereal. They slide down people's faces. The Queen of Tacos looks like a very sad burrito.");
S('b20','alley',{tod:'storm',cam:'two:you,pip',cast:'you@-1:sad pip@1:sad',props:'shop@0,-1.6',fx:'rain'},
 "pip: We don't have to give the money back. The sign says all sales are final. I made the sign.",
 "narr: She's right. You could keep it. Seventeen hundred dollars. More money than you've ever touched.",
 "you: They paid for a crown, Pip. We gave them soup.");
S('b21','alley',{tod:'grey',cam:'wide',cast:'you@-1:point pip@1:sad girl@2.8:sad',props:'shop@0,-1.6',crowd:8,money:225.01,sfx:'coin@.1 coin@.25 coin@.4 coin@.55'},
 "narr: So you pay back every single person. Three hundred refunds. Fifteen hundred dollars. It takes all day. And it hurts every single time.",
 "girl: You're giving it back? Nobody ever gives it back.",
 "you: Well. A king who cheats is just a guy in a hat.");
S('b22','alley',{tod:'grey',cam:'two:you,fitz',cast:'you@-1:sit fitz@8>1.2:walk',props:'shop@0,-1.6 pigeon@-2.4',music:'mystery',sfx:'bell@.3'},
 "fitz: Good heavens. I haven't seen anyone do that on this street in forty years.",
 "narr: An old man is standing there, with a big umbrella, and about nine watches.",
 "fitz: Fitzgerald Tock. I fix clocks. And I believe you have a water problem.");
S('b23','shop',{cam:'wide',cast:'you@-1.6:idle pip@0:cheer fitz@2:idle',props:'pigeon@-2.8',sfx:'tick@.02 tick@.3 tick@.6'},
 "narr: His shop has a thousand clocks, and not one of them agrees with the others.",
 "fitz: Wax, my dear friends! Ordinary candle wax. Sailors used it on their coats. Paint it on, let it dry, and the rain simply gives up.");
S('b24','shop',{cam:'mid:pip',cast:'you@-1.2:shock pip@.4:cheer:crown fitz@2.4:idle',sfx:'splash@.12 ding@.35',music:'chill'},
 "narr: Pip pours an entire bucket of water on her own head. She didn't have to do that. But the crown? Perfectly dry.",
 "pip: It works! I'm freezing! It works!");
S('b25','shop',{cam:'two:you,fitz',cast:'you@-1:idle fitz@1:idle pip@3,-.6:idle',music:'mystery'},
 "you: How much do we owe you, Mister Tock?",
 "fitz: Not a cent. It's good to see a crown on this street again. There used to be a real one, you know. Tiny little thing. Solid gold. With a hole right in the front.",
 "narr: You stop breathing.");
S('b26','shop',{cam:'cu:you',cast:'you@-1:hold fitz@1:shock',held:'you:tinycrown',fx:'spark',sfx:'shimmer@.1'},
 "you: You mean, like this?");
S('b27','shop',{cam:'cu:fitz',cast:'you@-1:hold fitz@1:shock',held:'you:tinycrown',music:'none',sfx:'clockstop@.02'},
 "narr: And every clock in the shop stops. All of them. At exactly the same time.",
 "fitz: Where did you get that?",
 "you: It was in my box.",
 "fitz: Your box? Child. What do you remember, from before the box?");
S('b28','shop',{cam:'cu:you',cast:'you@-1:sad fitz@1:idle',held:'you:tinycrown',music:'sad'},
 "narr: And it's a funny thing. Nobody has ever asked you that. And you open your mouth to answer, and there's nothing there.",
 "you: I don't. I've always had the box.");
S('b29','shop',{cam:'two:you,fitz',cast:'you@-1:shock fitz@1:point pip@3,-.6:shock',music:'villain',sfx:'horn@.5'},
 "fitz: Listen to me very carefully. Hide it. Show it to nobody. If Sterling Brickwell finds out that you have the crown...",
 "narr: And then, outside, you hear it. The longest car horn in the world.");
S('b30','shop',{cam:'low:father',dark:1,cast:'father@0:proud',sfx:'bell@.05 boom@.1',fx:'shake'},
 "father: Good evening, Fitzgerald. I'm looking for a child with a box.");
S('end2','title',{big:'END OF PART 2',small:'$225.01   -   $999,774.99 TO GO',dur:4,sfx:'boom@.05'});

// ---------------- PART 3: TEN THOUSAND ----------------
part=3;
S('c00','title',{big:'PART 3',small:'THE TEN THOUSAND DOLLAR WEEK',dur:3,sfx:'boom@.05',music:'villain'});
S('c01','shop',{cam:'two:fitz,father',cast:'fitz@-1:idle father@1.4:proud',props:'homebox@-3.2,-.8',sfx:'tick@.1 tick@.6'},
 "fitz: No children here, Sterling. Only clocks. Yours is running out, by the way.",
 "father: Still funny. Still poor. Is that box yours?",
 "fitz: That? That's just a box.",
 "narr: Do not sneeze. Do not breathe. Pip is holding the pigeon's beak shut.");
S('c02','shop',{cam:'cu:father',cast:'father@1.4:point fitz@-1:idle',sfx:'bell@.9'},
 "father: The Founder's Day parade is on Friday. I'm giving a speech. If I see one single crown that I do not own, I'll take this shop, I'll take that taco cart, and I'll take that filthy little alley. Good night.");
S('c03','shop',{cam:'wide',cast:'you@-1.6:shock pip@0:shock fitz@2:idle',props:'homebox@-3.2,-.8 pigeon@-.8,1',music:'chill',sfx:'pop@.05 coo@.12'},
 "you: He's scared of a hat!",
 "fitz: He's scared of what it means. And I can't prove it. Not without the clock.",
 "pip: What clock?",
 "fitz: The big one. In Founder's Square. It stopped the night the crown disappeared, and nobody has ever been able to start it again.");
S('c04','alley',{tod:'day',cam:'two:you,mayor',cast:'you@-1:idle:crown mayor@6>1:walk pip@-2.6,-.4:idle:crown',props:'shop@0,-1.6 cat@2.3,.5 cat@3.3,-.4',music:'hero',sfx:'whoosh@.1'},
 "narr: Monday morning. A very sweaty woman comes running down your alley. It's the mayor.",
 "mayor: Are you the crown people? The parade is on Friday! I ordered two thousand party hats, and they sent me two thousand party cats!",
 "pip: Where are the cats now?",
 "mayor: Everywhere! Please! I need two thousand crowns!");
S('c05','alley',{tod:'day',cam:'cu:you',cast:'you@-1:shock:crown mayor@1:idle pip@-2.6,-.4:shock:crown',props:'shop@0,-1.6',sfx:'ding@.3'},
 "narr: Two thousand crowns. Five dollars each. You do the math in your head. Then you do it again, because your head must be broken.",
 "you: That's ten thousand dollars.",
 "mayor: Can you do it by Friday?",
 "you: Yes! Absolutely! No problem!");
S('c06','alley',{tod:'day',cam:'two:you,pip',cast:'you@-.8:shock:crown pip@.8:shock:crown',props:'shop@0,-1.6 pigeon@2.4',music:'chill'},
 "pip: Can we do it by Friday?",
 "you: I have absolutely no idea.",
 "narr: And remember what Mister Brickwell said. One single crown, and he takes everything. The shop. The cart. The alley. This is either the best idea you've ever had, or the last one.");
S('c07','alley',{tod:'day',cam:'wide',cast:'you@-1.4:think pip@0:point rosa@1.6:idle fitz@3.2:idle',props:'shop@0,-1.6',money:.01,sfx:'coin@.5 coin@.7'},
 "rosa: So we say no?",
 "you: You told me to make the money have babies.",
 "rosa: I did say that.",
 "narr: So you spend it. All of it. Two hundred and twenty-five dollars, on candle wax and tape. And just like that, you're back to one penny. Brick's penny.");
S('c08','street',{tod:'day',cam:'mid:you',cast:'you@-1:shock pip@.8:shock',props:'pigeon@-2.6',music:'sad'},
 "narr: Now you just need the cardboard. And it's free! It's behind every store! It's always...",
 "pip: It's gone.",
 "narr: Tuesday. Every box in the city has disappeared. Behind the bank, nothing. Behind the burger place, nothing. Not even a pizza box.");
S('c09','lawn',{tod:'day',cam:'low:brick',cast:'brick@0:proud',music:'villain',sfx:'boom@.05'},
 "brick: Looking for these? I bought them! All of them! Every single box in the entire city!",
 "narr: Brick has a mountain of cardboard on his front lawn. It has snow on top.",
 "brick: No boxes, no crowns! That's called business, box kid! I learned it from my dad!");
S('c10','street',{tod:'night',cam:'two:you,pip',cast:'you@-1:sit pip@1:sit',props:'homebox@-2.8,-.6 pigeon@2.2 lamp@-4.6',music:'sad'},
 "narr: Wednesday night. Zero crowns. One penny. Two days left.",
 "pip: There's still one box.",
 "narr: You both look at it. Your bedroom. Your kitchen. Your front door.",
 "you: It would only make about six crowns.",
 "pip: I know. I'm sorry. I shouldn't have said it.");
S('c11','street',{tod:'night',cam:'cu:you',cast:'you@-1:think pip@1:sit',props:'homebox@-2.8,-.6 lamp@-4.6',music:'mystery',sfx:'ding@.8'},
 "narr: You put your hand on the side of the box. It's kept you dry. It's kept you warm. And you think about Brick, sitting on top of a mountain of them. Where nobody can get to it. In front of his father's perfect, perfect house.",
 "you: Pip. What does Mister Brickwell do, when something on his lawn looks like garbage?");
S('c12','lawn',{tod:'dawn',cam:'two:brick,father',cast:'brick@1.2:shock father@-1.2:point',props:'raccoon@-5.1,-4.2,.5 cat@2.6,.7',music:'villain',sfx:'boom@.05',fx:'shake'},
 "father: What. Is. That.",
 "brick: It's strategy! I bought all the boxes, Dad! I beat them!",
 "father: There is a raccoon in my fountain! There is a cat in a party hat! Get this garbage off my lawn! All of it! To the curb! Now!");
S('c13','lawn',{tod:'dawn',cam:'cu:brick',cast:'brick@1.2:sad father@-6:idle'},
 "brick: But I did it for you.",
 "narr: But his father is already walking away. And Brick just stands there. For a second, he doesn't look rich at all.");
S('c14','lawn',{tod:'day',cam:'wide',curb:1,cast:'you@-1:proud pip@1:cheer rosa@3:idle fitz@4.6:idle',props:'pigeon@-2.4',music:'hero',sfx:'ding@.2 whoosh@.7'},
 "pip: City rule number forty-one! Anything on the curb is garbage! And garbage is...",
 "you: Free.",
 "narr: Thursday morning. Seven thousand boxes. And Brick paid for the delivery.");
S('c15','alley',{tod:'day',cam:'wide',cast:'you@-1.4:craft pip@1.4:craft rosa@3.2:craft fitz@-3.2:craft',props:'shop@0,-1.6 stack@-4.6,-1 stack@4.8,-1',sfx:'scrub@.1 pop@.3 pop@.5 pop@.7'},
 "narr: But two thousand crowns, in one day? With four people? Impossible. You do it anyway. Cut. Fold. Tape. Wax. Fifty. One hundred. Two hundred. Your hands are shaking.",
 "narr: It gets dark. You're not going to make it.");
S('c16','alley',{tod:'night',cam:'cu:you',cast:'you@-1:sad',props:'shop@0,-1.6 stack@-3,-1',music:'sad'},
 "you: It's not enough. I promised everybody, and it's not enough.",
 "girl: Excuse me. Is this where the crowns are?");
S('c17','alley',{tod:'night',cam:'wide',cast:'you@-1:shock girl@1:proud:crown pip@-2.8:cheer',props:'shop@0,-1.6 lamp@-4 lamp@4',crowd:12,music:'hero',sfx:'cheer@.5'},
 "narr: It's the Queen of Tacos. And behind her is her dad. And the mailman. And the man who was stuck tying his shoe. And everybody, every single person, you gave a refund to.",
 "girl: You gave it back. So we came back.");
S('c18','alley',{tod:'night',cam:'wide',cast:'you@-1:craft girl@1:craft:crown pip@-2.8:craft rosa@2.8:craft',props:'shop@0,-1.6 stack@-4.6,-1 stack@4.8,-1 lamp@-4 lamp@4',crowd:12,crowdCrown:1,sfx:'pop@.1 pop@.25 pop@.4 pop@.55 cheer@.75',fx:'confetti'},
 "narr: They fold all night long. Somebody brings a guitar. Rosa makes four hundred tacos. And at five in the morning, on Friday, Pip holds up the very last one.",
 "pip: Two. Thousand!");
S('c19','square',{tod:'day',cam:'wide',cast:'you@-2:proud:crown pip@-3.4:cheer:crown mayor@2:cheer:crown',crowd:16,crowdCrown:1,fx:'confetti',sfx:'cheer@.05 cheer@.5'},
 "narr: Founder's Day. The whole city is in the square. And everywhere you look, every single head, as far as you can see, is wearing a crown.",
 "mayor: They're beautiful! They're magnificent! And they're not cats!");
S('c20','square',{tod:'day',cam:'low:father',cast:'father@2.4:shock brick@4:idle',crowd:12,crowdCrown:1,music:'villain'},
 "father: Two thousand crowns. In my square. On my day.",
 "brick: Dad, I can fix this. They're just cardboard. And what does cardboard hate?");
S('c21','square',{tod:'day',cam:'mid:brick',cast:'brick@0:kick',props:'hydrant@1.2,.3',crowd:10,crowdCrown:1,sfx:'splash@.55 splash@.75',fx:'spray shake'},
 "brick: Water! Say goodbye to your hats, box kid!",
 "narr: Brick opens the fire hydrant. A giant wave goes up over the entire crowd. And everybody screams, and closes their eyes, and waits for the soup.");
S('c22','square',{tod:'day',cam:'wide',cast:'you@-2:proud:crown pip@-3.4:cheer:crown brick@2:shock',props:'hydrant@3.4,.3',crowd:16,crowdCrown:1,music:'hero',sfx:'ding@.1 cheer@.35',fx:'confetti drip'},
 "narr: But there's no soup. The water rolls right off. Two thousand crowns, shining in the sun.",
 "you: It's wax, Brick!",
 "narr: And only one person in the whole square is soaking wet.");
S('c23','square',{tod:'day',cam:'two:you,brick',cast:'you@-1:hold:crown brick@1:sad',held:'you:cardcrown',fx:'drip',crowd:6,crowdCrown:1,music:'sad'},
 "narr: Everybody's laughing at him. And you know exactly what that feels like. So you do something that surprises even you.",
 "you: Here. We made an extra one.",
 "brick: It has my name on it.",
 "you: Yeah. It's a custom.");
S('c24','square',{tod:'day',cam:'cu:brick',cast:'brick@1:hold you@-1:idle:crown',held:'brick:cardcrown',crowd:6,crowdCrown:1},
 "brick: Nobody ever made me something before. They only ever buy it.",
 "father: Brick! Get over here! Now!",
 "narr: He goes. But he doesn't throw the crown away.");
S('c25','square',{tod:'day',cam:'two:you,mayor',cast:'you@-1:shock:crown mayor@1:cheer:crown pip@-2.6:cheer:crown',crowd:10,crowdCrown:1,money:10000.01,music:'hero',sfx:'cash@.2 cash@.35 cash@.5 cheer@.6',fx:'coins confetti'},
 "mayor: Two thousand crowns, as promised. And ten thousand dollars, as promised!",
 "pip: Ten thousand dollars! Ten! Thousand! I need to sit down! I'm already sitting down!",
 "narr: Last week, you had nothing. You had a box, and a pigeon. And now, you have ten thousand dollars. And one cent.");
S('c26','square',{tod:'day',cam:'two:you,girl',cast:'you@-1:idle:crown girl@1:point:crown pip@-2.8,-.3:idle:crown',crowd:6,crowdCrown:1,music:'mystery'},
 "girl: Hey. Everybody has a crown today. How come she doesn't have one?",
 "narr: She's pointing at the statue, under the big broken clock. The founder of the city. Her stone hand is stretched out flat, like she's waiting for somebody to give something back.",
 "narr: And in the middle of her hand, there's a small, round mark. In the shape of a crown.");
S('c27','square',{tod:'day',cam:'mid:you',cast:'you@-.6,-2:hold:crown fitz@1.8,-1.4:shock',held:'you:tinycrown',statue:1,sfx:'shimmer@.3'},
 "fitz: It can't be. Fourteen years. It was never the clock that was broken. It was missing its key.",
 "father: No! Stop that kid! Stop them right now!",
 "narr: You put the crown in her hand.");
S('c28','insert',{prop:'clock',tod:'day',music:'none',sfx:'clunk@.05 tick@.3 tick@.4 tick@.5 bong@.65',fx:'shake'},
 "narr: Click.",
 "narr: And for the first time in years, the big clock starts to move.");
S('c29','insert',{prop:'charter',tod:'dark',music:'mystery',fx:'spark',sfx:'paper@.03 shimmer@.4'},
 "narr: A tiny door opens at the bottom of the statue. Inside, there's a very old piece of paper.",
 "fitz: Whoever holds the crown may buy back this city. Every street, every building, and every brick. The price is written here, and it can never be changed. The price is one million dollars.");
S('c30','square',{tod:'sunset',cam:'cu:you',cast:'you@-.6:shock:crown fitz@1.4,-.4:idle pip@-2.4,-.4:shock:crown',sfx:'boom@.3'},
 "you: One million dollars. For everything?",
 "fitz: Everything he ever took. But it must be paid before the clock strikes midnight, on the last day of the year. Or the city is his. Forever.");
S('c31','insert',{prop:'photo',tod:'dark',music:'sad',fx:'spark',sfx:'paper@.03'},
 "narr: And under the paper, there's one more thing. An old photograph.",
 "narr: It's a baby. Sleeping in a cardboard box. Wearing a tiny gold crown.",
 "you: Is that me?");
S('c32','square',{tod:'sunset',cam:'two:you,brick',cast:'you@-1:point:crown brick@1:shock',crowd:4,crowdCrown:1,money:10000,music:'hero',sfx:'coin@.55'},
 "narr: You've got a lot of questions. But first, you have a promise to keep.",
 "you: Hey, Brick. I said I'd pay you back.",
 "narr: One penny. The exact same one. And now you have ten thousand dollars, exactly. And you don't owe a Brickwell anything.");
S('c33','office',{tod:'night',cam:'mid:father',cast:'father@0,-1:idle',music:'villain',sfx:'thunder@.3'},
 "narr: That night, on the ninety-ninth floor, Sterling Brickwell picks up a phone that he hasn't touched in years.",
 "father: It's me. We have a problem. The baby in the box.",
 "father: They're alive.");
S('c34','office',{tod:'night',cam:'cu:brick',cast:'brick@3.4,.4:shock:crown',music:'none',sfx:'boom@.6'},
 "narr: And he doesn't notice who's standing behind the door. Wearing a cardboard crown. And hearing every single word.");
S('c35','street',{tod:'night',cam:'low:you',cast:'you@-2:proud:crown pip@0:idle:crown',props:'homebox@-3.8,-.6 pigeon@-.9:crown lamp@-5',music:'hero'},
 "narr: You started with zero. Now, you have ten thousand dollars, a best friend, a pigeon, and a crown. You need nine hundred and ninety thousand more. And the clock is ticking.",
 "you: One million dollars. How hard can that be?",
 "narr: The pigeon laughs at you. Again.");
S('end3','title',{big:'END OF EPISODE 1',small:'$10,000   -   $990,000 TO GO',dur:6,sfx:'boom@.05 bong@.4',music:'hero'});
export default shots;
