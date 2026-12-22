/* Stop 3 of "The Road with Jesus": Four Friends and a Hole in the Roof (Mark 2:1-12). The scenes for bible/road-3.html,
   drawn with the kit in road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     3-house   the crowded house in Capernaum                3-carry   the same, and four friends arrive with the mat
     3-roof    on the roof: the mat goes down on its ropes   3-peer    on the roof again: the friends kneel round the opening
     3-inside  inside: light from the opening, the mat coming down, Jesus from behind among the crowd
     3-home    the man walks home with his mat, and people praise God */
(function(A){
const {sky,sun,cloud,hills,lake,ground,road,village,house,olive,palm,bush,tuft,flowers,person,jesus,crowd,jar,mat,room,rays,glow,rng,shade,R,P,C,E,line,lin,rad,put}=A;
/* the four friends wear the same clothes in every picture, so a child can find them */
const FR=[{robe:'#5F7FA8',cover:'turban',coverColor:'#E9DDC4'},{robe:'#C99A3E',hair:'#2F2723'},{robe:'#7D8F56',cover:'turban',coverColor:'#D9A982'},{robe:'#A8566A',hair:'#6B4A33'}];
const friend=(k,x,y,s,o)=>person(x,y,s,Object.assign({},FR[k],o));

/* the house by the lake, with people packed round its door */
const town=()=>sky('day')+sun(566,54,20)+cloud(120,66,.8)+cloud(430,46,.6)+hills(172,{h:58,seed:9})+lake(172,{to:222})
 +village(70,226,1,{seed:5,n:8})+village(596,224,.95,{seed:8,n:8})+ground(222,{kind:'earth',seed:6,bumps:5});
/* an open doorway, full of people too */
const doorway='<g>'+P('M-40 0V-46A20 20 0 0 1 0 -46V0Z','#6B4A34',line(3,.6,'#7A5232'))+person(-29,0,.36,{robe:'#96694A',cover:'turban'})+person(-11,0,.36,{robe:'#8A6A9E',cover:'scarf'})+person(-20,3,.36,{robe:'#4F8C8A'})+'</g>';
const packed=(y,o)=>house(296,316,1.92,{stair:'right',door:false,front:doorway})+palm(76,318,1.05)+bush(610,300,.6)+crowd(276,y,344,o);
A.scene('3-house',()=>town()+packed(350,{n:27,rows:3,s:.6,seed:12})+jar(592,352,.6)+jar(570,360,.46)+person(104,376,.7,{pose:'walk',robe:'#8A6A9E',cover:'scarf'})+person(138,380,.5,{pose:'walk',robe:'#4F8C8A',child:true})+tuft(40,382,1)+tuft(560,390,1));
A.scene('3-carry',()=>town()+packed(334,{n:20,rows:2,s:.54,seed:12})
 +friend(0,222,376,.78,{pose:'walk',arms:'front'})+friend(1,420,376,.78,{pose:'walk',arms:'front'})
 +mat(320,354,1.1,{person:true})
 +friend(2,196,398,.88,{pose:'walk',arms:'front'})+friend(3,448,398,.88,{pose:'walk',arms:'front'})+tuft(40,382,1)+tuft(590,388,1));

/* the flat roof seen from behind the friends: a low wall at the far edge, plaster underfoot, the opening they have dug */
const HOLE='M196 268L226 236L300 226L372 230L432 240L452 272L418 306L330 316L238 308Z';
const roof=()=>{const r=rng(31);let bits='';for(let k=0;k<30;k++){const a=r()*6.28,q=1.06+r()*.22;bits+=E(324+Math.cos(a)*134*q,272+Math.sin(a)*48*q,3+r()*5,2+r()*3,['#B98F62','#D8B98A','#A37A50'][k%3],line(.9,.3))}
 return sky('day')+sun(92,50,20)+cloud(250,54,.8)+cloud(520,74,.7)+hills(146,{h:52,seed:9})+lake(140,{to:176})+village(110,194,1.15,{seed:3,n:9})+village(330,190,1,{seed:7,n:8})+village(548,194,1.15,{seed:11,n:9})
 +R(-4,186,648,220,0,lin(['#F1DFBD','#DFC596']))+R(-4,176,648,20,2,lin(['#FBF0D6','#DDC498']),line(1.5,.45))
 +P('M30 226q20-4 42 0M520 214q26-4 50 1M70 372q26-5 52 0M500 352q30-5 58 0M560 262q18-3 34 0M24 306q18-4 36 0','none','stroke="#A98556" stroke-width="2" opacity=".4" stroke-linecap="round"')
 +P(HOLE,'#5A4236',line(5,.55,'#A37A50'))+`<g transform="translate(324 270) scale(1 .42)">`+C(0,0,120,rad([['#FFE9A8',.85],['#F2B95C',.4],['#F2B95C',0]]))+'</g>'
 +P('M210 250L250 240M432 248L396 240M206 286L236 296M440 292L410 298','none','stroke="#8A5C38" stroke-width="7" stroke-linecap="round"')+bits};
const rope=d=>P(d,'none','stroke="#7E5C34" stroke-width="5.4" stroke-linecap="round"')+P(d,'none','stroke="#D8B57A" stroke-width="3.2" stroke-linecap="round"');
A.scene('3-roof',()=>roof()+mat(324,290,1.12,{person:true})
 +rope('M264 267L156 226')+rope('M394 267L492 226')+friend(0,136,298,.86,{arms:'front'})+friend(1,512,298,.86,{arms:'front'})
 +rope('M239 290L186 318')+rope('M409 290L458 318')+friend(2,164,396,1.06,{arms:'front'})+friend(3,482,396,1.06,{arms:'front'}));
A.scene('3-peer',()=>roof()+glow(324,262,120,{opacity:.5})+rope('M262 300C250 326 280 340 262 362')+rope('M404 300C420 330 386 344 410 366')
 +friend(0,120,300,.92,{pose:'kneel'})+friend(1,528,300,.92,{pose:'kneel',arms:'up'})+friend(2,196,394,1.12,{pose:'kneel',arms:'up'})+friend(3,452,394,1.12,{pose:'kneel'}));

/* inside: the opening is in the ceiling, and its light falls on the mat */
A.scene('3-inside',()=>room({floor:300})+R(-2,-2,644,306,0,'#5A4236','opacity=".2"')
 +P('M214 -4L226 24L282 32L344 28L404 34L432 14L426 -4Z',lin(['#8CC8E8','#DDF0F2']),line(5,.7,'#7A5232'))
 +P('M236 28L404 30L500 330H140Z',lin([['#FFF4C4',.85],['#FFF0B8',.45],['#FFF0B8',.1]]))+rays(320,-30,{from:66,to:114,n:4,len:360,opacity:.35})
 +mat(320,206,1.3,{ropes:142,person:true})
 +crowd(130,352,280,{n:8,rows:2,s:.84,seed:8})+crowd(560,352,190,{n:5,rows:2,s:.84,seed:3})
 +jesus(424,372,1.08)
 +crowd(320,452,700,{n:9,rows:1,s:1.12,seed:14,pose:'sit'}));

/* going home: the people are nearer to us than he is, and everyone looks the same way */
A.scene('3-home',()=>sky('day')+sun(320,70,26)+cloud(120,70,.9)+cloud(520,60,.8)+hills(196,{h:60,seed:9})+lake(188,{to:226})+village(500,232,1.05,{seed:5,n:9})
 +ground(222,{seed:4,tufts:10})+road([[320,440,250],[322,350,150],[340,286,76],[400,250,38],[470,234,18]])+olive(66,296,.8)+olive(588,286,.7)
 +person(328,346,1.02,{pose:'walk',robe:'#4F8C8A',carry:'mat'})
 +crowd(112,396,230,{n:6,rows:2,s:.92,seed:4,arms:'up'})+crowd(534,396,220,{n:6,rows:2,s:.92,seed:9,arms:'up'})+flowers(226,392,1));
})(window.RoadArt);
