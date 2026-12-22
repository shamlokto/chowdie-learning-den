/* Stop 6 of "The Road with Jesus": Zacchaeus (Luke 19:1-10). The scenes for bible/road-6.html, drawn with the kit in
   road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     6-street  Jericho: the crowd lines the road, and small Zacchaeus cannot see past it
     6-tree    he sits up in the sycamore-fig tree, over the crowd       6-call   Jesus, from behind, stops at the tree
     6-house   his house: an open door and a table laid for a meal       6-give   money bags handed back, hands only */
(function(A){
const {sky,sun,cloud,hills,ground,road,city,village,house,wall,palm,bush,tuft,flowers,person,jesus,crowd,loaf,basket,jar,coins,moneybag,lamp,table,glow,room,mat,lin,rad,P,C,E,R,line,put,shade}=A;
const SKIN='#C98F66',PLUM='#7A3F78',GOLD='#E9C36C';
/* the same fine robe in every picture, so a child can find him */
const zacchaeus=(x,y,s,o)=>person(x,y,s,Object.assign({robe:PLUM,mantle:'#A8568E',sash:GOLD,cover:'turban',coverColor:'#F0D48A'},o));

A.scene('6-street',()=>sky('day')+sun(74,56,22)+cloud(196,60,.8)+cloud(500,48,.8)+hills(176,{h:60,seed:6})+village(96,196,.9,{seed:3,n:10})+village(548,196,.95,{seed:7,n:11})
 +ground(196,{kind:'earth',seed:4})+wall(320,222,430,{h:74})+palm(66,246,.92)+palm(574,248,.98)+palm(150,232,.6)+palm(500,232,.62)
 +road([[320,226,40],[320,250,70],[320,290,150]])+road([[-60,298,150],[160,292,150],[320,296,150],[480,292,150],[700,298,150]])
 +crowd(124,352,330,{n:12,rows:2,s:.74,seed:5})+crowd(520,352,330,{n:12,rows:2,s:.74,seed:18})+person(316,350,.76,{robe:'#4F8C8A',cover:'turban'})
 +zacchaeus(316,398,.58,{arms:'up'}));

/* a leafy spray along the low branch: it half hides him */
const spray=()=>[[22,-76,11],[40,-70,12],[58,-73,11],[76,-76,13],[94,-86,12],[86,-98,9]].map(([x,y,r])=>C(x,y,r,'#4F7A3C')).join('')+[[22,-77,10],[40,-71,11],[58,-74,10],[76,-77,12],[94,-87,11],[86,-99,8]].map(([x,y,r])=>C(x,y,r,rad(['#93B96C','#6E9B50','#5F8A46'],.38,.3,.8))).join('')
 +P('M16-76l7-4M28-80l7-4M36-66l7-4M44-74l7-4M56-68l7-4M62-78l7-4M72-72l7-4M82-80l7-4M90-84l7-4M84-98l6-4M98-90l6-4','none','stroke="#C3DA9A" stroke-width="2.2" stroke-linecap="round" opacity=".7"');
/* the big tree by the road. The town is behind it, the crowd is below, and he sits on the low branch with his back to us */
const tree=()=>sky('day')+sun(70,52,20)+cloud(560,60,.8)+hills(196,{h:60,seed:9})+city(96,206,.62,{temple:false})+village(566,214,.8,{seed:7,n:9})
 +ground(222,{seed:4,tufts:10})+road([[-60,330,130],[160,316,120],[330,312,110],[500,304,100],[700,292,90]])
 +put(320,338,1,A.fig(0,0,1.62,{perch:zacchaeus(56,-84,.6,{pose:'sit'})+spray()}));
A.scene('6-tree',()=>tree()+crowd(110,392,260,{n:10,rows:2,s:.66,seed:7,arms:'down'})+crowd(560,392,230,{n:8,rows:2,s:.66,seed:22})+crowd(330,398,200,{n:4,rows:1,s:.56,seed:31}));
A.scene('6-call',()=>tree()+glow(404,320,110,{opacity:.4})+crowd(86,392,220,{n:8,rows:2,s:.66,seed:7})+crowd(590,392,130,{n:4,rows:2,s:.66,seed:22})+jesus(404,392,.94,{arms:'wave'}));

const bowl=(x,y,s,c)=>put(x,y,s,P('M-17-12H17C16-2 9 0 6 0H-6C-9 0-16-2-17-12Z',lin([shade(c,.25),shade(c,-.2)]),line(1.4,.5))+E(0,-12,17,4.5,shade(c,-.35),line(1.2,.5))+E(0,-12.5,13,3,'#C9A24A'));
A.scene('6-house',()=>room({floor:262,window:[528,84],door:112})
 +P('M74 264V166Q112 152 150 166V264Z',lin(['#BFE3F0','#FFF1D2','#A6CB72']))+palm(128,250,.5)+P('M150 264V158L188 172V280Z',lin(['#A87448','#7A5232'],'h'),line(2,.5))+P('M162 178V266M175 182V270','none','stroke="#5E3A22" stroke-width="1.6" opacity=".5"')+P('M74 264H150L214 330H40Z','#FFF3C2','opacity=".45"')
 +R(268,66,150,8,2,'#8A5C38',line(1.4,.5))+jar(296,66,.62)+jar(336,66,.5)+jar(384,66,.66)
 +E(376,372,226,24,'#B5653A','opacity=".55"')+E(376,372,206,19,'#E0A878','opacity=".55"')
 +glow(400,240,190,{opacity:.55})
 +table(376,364,2.1,{food:lamp(0,-8,1.05)+loaf(-46,-3,.78,{shadow:false})+loaf(-62,2,.78,{shadow:false})+loaf(-34,3,.78,{shadow:false})+bowl(-9,3,.72,'#B5653A')+bowl(24,3,.72,'#5F7FA8')+bowl(50,-3,.68,'#7D8F56')+jar(70,3,.42,{shadow:false})})
 +jar(604,330,1)+jar(570,346,.72));

/* hands only. taking(): an open hand, palm up, reaching in from the right. giving(): a hand that holds a bag by its neck */
const cuff=(robe,trim)=>P('M-420-38L-62-24V26L-420 44Z',lin([shade(robe,.2),shade(robe,-.18)]),line(2.2,.55))+P('M-66-26V27','none',`stroke="${trim||shade(robe,.45)}" stroke-width="9"`);
const taking=(x,y,s,robe,skin,o)=>put(x,y,s,cuff(robe)+P('M-62-16C-40-20-22-16-6-12C14-6 32-8 50-17C60-21 67-12 58-5C42 8 22 18 0 19C-22 20-42 18-62 18Z',lin([shade(skin,.22),shade(skin,-.08)]),line(2,.5))+P('M20-3Q36-5 50-13M8 6Q30 5 46-3','none',`stroke="${shade(skin,-.35)}" stroke-width="1.8" opacity=".5" stroke-linecap="round"`)+P('M-30-15C-20-28-6-32 4-29C11-26 8-19 0-18Q-8-16-12-8','none','')+P('M-34-14C-22-30-6-35 5-31C12-27 9-20 1-19C-8-18-12-12-18-8Z',lin([shade(skin,.3),skin]),line(2,.5)),o);
const giving=(x,y,s,robe,skin,o)=>put(x,y,s,moneybag(26,66,1.7,{shadow:false})+cuff(robe,GOLD)+P('M-62-16C-40-22-14-26 12-22C30-20 42-12 42-2C42 8 30 14 14 14C-10 18-40 20-62 18Z',lin([shade(skin,.22),shade(skin,-.06)]),line(2,.5))
 +[6,17,28,38].map((a,k)=>R(a-6,-12+k,11.5,28-k*3,5.5,lin([shade(skin,.26),shade(skin,-.02)]),line(1.6,.5))).join(''),o);
const chest=(x,y,s)=>put(x,y,s,E(0,4,96,10,A.INK,'opacity=".18"')+P('M-84-62L-74-118Q0-138 74-118L84-62Z',lin(['#7A5232','#5C3C24']),line(2,.55))+P('M-72-66L-64-110Q0-126 64-110L72-66Z','#4A2F1E','opacity=".6"')
 +E(0,-62,78,16,'#4A2F1E')+[[-52,-60],[-26,-64],[0,-66],[28,-64],[54,-60],[-40,-68],[-12,-72],[16,-72],[42,-68],[0,-78]].map(([a,b])=>coins(a,b,1.15)).join('')
 +R(-84,-60,168,62,5,lin(['#B98050','#855632']),line(2,.55))+R(-84,-60,168,10,3,GOLD,line(1.3,.45))+R(-58,-60,11,62,2,GOLD,line(1.3,.45))+R(47,-60,11,62,2,GOLD,line(1.3,.45))+R(-13,-54,26,26,4,GOLD,line(1.4,.5))+C(0,-43,4,'#5C3C24')+P('M0-43V-34','none','stroke="#5C3C24" stroke-width="3.4" stroke-linecap="round"'));
A.scene('6-give',()=>room({floor:250,window:[540,76]})+glow(330,190,220,{opacity:.45})
 +P('M-10 330L30 268H610L650 330V404H-10Z',lin(['#C99A66','#A87448']),line(2,.5))+P('M-10 334H650','none','stroke="#7A5232" stroke-width="3" opacity=".5"')
 +chest(140,352,1.4)+coins(292,366,1.6)+coins(338,382,1.5)+moneybag(300,346,1.3)+coins(256,384,1.4)
 +taking(462,214,1.15,'#4F8C8A','#B97F58',{flip:true})+giving(330,92,1.2,PLUM,SKIN)
 +moneybag(442,312,1.7,{shadow:false})+taking(462,322,1.15,'#C99A3E',SKIN,{flip:true}));
})(window.RoadArt);
