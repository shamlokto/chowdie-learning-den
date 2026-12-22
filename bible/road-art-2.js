/* Stop 2 of "The Road with Jesus": Twelve Years Old in the Temple (Luke 2:41-52). The scenes for bible/road-2.html, drawn
   with the kit in road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     2-road       the road to Jerusalem, travellers seen from behind       2-camp    the evening: looking among the travellers
     2-search     dusk: Mary and Joseph hurry back to the city             2-courts  the temple courts: teachers and the boy
     2-found      the same courts, with Mary and Joseph arriving           2-home    the house in Nazareth and the bench */
(function(A){
const {sky,sun,moon,stars,cloud,hills,ground,road,city,village,house,olive,palm,bush,tuft,flowers,rock,person,jesus,fire,scroll,column,columns,steps,wall,jar,basket,glow,tint,R,P,C,E,line,put}=A;
/* the same clothes in every picture, so a child can find them */
const mary=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#5F86AE',cover:'scarf',coverColor:'#F0E6D2'},o));
const joseph=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#B98235',mantle:'#8C5A3A',cover:'turban',coverColor:'#E2CDA6'},o));

A.scene('2-road',()=>sky('day')+sun(560,58,22)+cloud(130,78,.9)+cloud(410,50,.6)+hills(190,{h:60,seed:5})+city(352,176,.86)
 +ground(206,{seed:4,tufts:12})+road([[300,440,190],[262,350,116],[372,290,66],[430,248,36],[368,214,20],[352,184,11]])
 +olive(92,276,.72)+olive(560,300,.9)+bush(486,236,.5)+bush(200,240,.45)+flowers(70,372,1)+flowers(572,372,1.1,{color:'#F3C24F'})
 +person(400,268,.26,{pose:'walk',cover:'turban'})+person(418,266,.25,{pose:'walk',robe:'#7D8F56',cover:'scarf'})
 +person(334,318,.5,{pose:'walk',robe:'#7D8F56',cover:'turban',carry:'bundle'})+person(376,314,.48,{pose:'walk',robe:'#A8566A',cover:'scarf',coverColor:'#E3C7B0'})
 +joseph(206,384,.86,{pose:'walk',carry:'staff'})+mary(284,388,.84,{pose:'walk'})+person(346,374,.6,{pose:'walk',robe:'#8A6A9E',child:true}));

A.scene('2-camp',()=>sky('dusk')+stars(18,{bottom:80})+hills(196,{h:62,seed:8})+ground(214,{seed:6,tufts:12})+road([[760,370,96],[640,322,70],[470,262,44],[300,238,24],[120,222,12]])
 +palm(566,262,.8)+olive(70,268,.8)
 +fire(150,312,.72)+person(98,322,.5,{pose:'sit',robe:'#7D8F56',cover:'turban'})+person(42,316,.46,{pose:'sit',robe:'#A8566A',cover:'scarf'})+person(204,322,.5,{pose:'sit',robe:'#4F8C8A'})
 +fire(486,316,.72)+person(432,326,.5,{pose:'sit',robe:'#8A6A9E',cover:'scarf',coverColor:'#D9A982'})+person(596,322,.5,{pose:'sit',robe:'#96694A',cover:'turban'})+person(540,328,.48,{pose:'sit',robe:'#5F7FA8',child:true})
 +basket(560,366,.62)+jar(84,364,.6)+mary(282,388,1)+joseph(346,390,1.02,{arms:'point'}));

A.scene('2-search',()=>sky('dusk')+stars(22,{bottom:90})+hills(196,{h:60,seed:5})+city(330,186,.92)+glow(330,182,60,{opacity:.35})
 +ground(214,{seed:9,tufts:12})+road([[330,440,230],[300,350,140],[352,288,74],[322,244,38],[330,192,14]])
 +olive(84,300,1)+olive(570,292,.86)+rock(486,340,.8)+bush(180,268,.5)+mary(264,384,1.02,{pose:'run'})+joseph(366,378,1.04,{pose:'run',arms:'point'}));

/* the courts: a colonnade at the back, a stone floor, and a half circle of teachers. Everyone sits with their back to us. */
const courts=found=>sky('day')+cloud(150,46,.6)+cloud(500,40,.7)+A.temple(320,168,.98)
 +R(-4,112,196,100,0,'#D9C299')+R(448,112,196,100,0,'#D9C299')+R(-4,104,200,12,2,'#F6EBCF',line(1.3,.35))+R(444,104,200,12,2,'#F6EBCF',line(1.3,.35))
 +columns(94,214,164,102,4,{w:20})+columns(546,214,164,102,4,{w:20})+steps(320,214,300,4,{h:11})+ground(212,{kind:'stone',bumps:0})
 +P('M190 300Q320 262 450 300Q320 336 190 300Z','#C98F7A','opacity=".45"')
 +scroll(268,300,.8)+scroll(372,300,.8)+scroll(320,290,.7,{closed:true})
 +person(112,290,.66,{pose:'sit',robe:'#7D8F56',cover:'turban'})+(found?'':person(528,290,.66,{pose:'sit',robe:'#8A6A9E',cover:'scarf',coverColor:'#D9A982'}))
 +person(134,340,.8,{pose:'sit',robe:'#C99A3E',cover:'scarf',coverColor:'#B9C49A'})+(found?'':person(506,340,.8,{pose:'sit',robe:'#B5653A',cover:'turban',coverColor:'#C9D6DE'}))
 +person(208,378,.92,{pose:'sit',robe:'#A8566A',cover:'turban'})+person(432,378,.92,{pose:'sit',robe:'#4F8C8A',cover:'none',hair:'#9A9288',mantle:'#3F6E6C'})
 +jesus(320,374,.86,{pose:'sit',child:true})
 +(found?mary(526,384,1.1)+joseph(590,388,1.13):scroll(60,388,.8,{closed:true})+scroll(580,386,.8,{closed:true}));
A.scene('2-courts',()=>courts(false));
A.scene('2-found',()=>courts(true));

/* the carpenter's bench: planks, a saw, a mallet, a plane and curls of wood */
const bench=(x,y,s)=>put(x,y,s,E(4,2,84,8,A.INK,'opacity=".16"')+P('M-58-46L-68 0M58-46L68 0M-60-16H60','none','stroke="#7A5232" stroke-width="9" stroke-linecap="round"')
 +R(-80,-58,160,13,3,A.lin(['#D3A56E','#A5713F']),line(1.6,.5))+P('M-70-52H20M-30-49H66','none','stroke="#7A5232" stroke-width="1.3" opacity=".45"')
 +R(-72,-65,74,7,1.5,'#E3BD86',line(1.2,.45))+R(-62,-71,60,6,1.5,'#D7AC72',line(1.2,.45))
 +P('M14-60L56-74L60-62L18-58Z','#C8D0D4',line(1.3,.5))+P('M18-58l5 4l4-5l5 4l4-5l5 4l4-5l5 4l4-5l5 3','none','stroke="#7C878E" stroke-width="1.5"')+P('M55-76C66-82 74-72 66-62L58-62Z','#8A5C38',line(1.3,.5))
 +put(-20,-72,1,R(-3,-26,5.5,26,2,'#B98656',line(1.1,.45))+R(-13,-36,26,13,3,'#8A5C38',line(1.3,.5)),{tilt:72})
 +P('M-44 0q6-9 11-2q-6 4-5-2M16 1q6-9 11-2q-6 4-5-2M34-1q5-8 10-2q-5 4-4-2','none','stroke="#E9C993" stroke-width="2.6" stroke-linecap="round"'));
A.scene('2-home',()=>sky('day')+sun(88,64,22)+cloud(300,56,.8)+cloud(560,84,.6)+hills(210,{h:70,seed:12})
 +P('M330 400C360 250 470 170 700 150V400Z',A.lin(['#A9C97C','#7FA95B']))+village(560,206,.95,{seed:6,n:10})+olive(438,236,.42)+bush(620,232,.5)
 +ground(290,{seed:3,tufts:10})+road([[330,440,150],[240,372,86],[196,350,52]])+olive(48,336,1.05)
 +house(224,346,1.5,{stair:'right'})+jar(104,352,.72)+jar(82,358,.52)+bench(470,372,1.04)+flowers(590,380,1.1)+tuft(384,384,1));
})(window.RoadArt);
