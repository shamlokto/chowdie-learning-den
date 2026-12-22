/* Stop 7 of "The Road with Jesus": The Empty Tomb (Luke 24:1-12). The scenes for bible/road-7.html, drawn with the kit in
   road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     7-dawn    first light: the women on the garden path with their spices     7-stone   the stone rolled away, the open doorway
     7-angels  inside the tomb: two tall glows of light beside the linen       7-tell    the women hurry back to tell the others
     7-peter   Peter runs up the path to the tomb                              7-linen   the strips of linen lying by themselves */
(function(A){
const {sky,sun,cloud,stars,hills,ground,road,city,olive,palm,bush,tuft,flowers,rock,tomb,person,jar,glow,gleam,rays,lin,rad,shade,P,E,R,line,put}=A;
/* the same clothes in every picture, so a child can find them */
const w1=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#A8566A',cover:'scarf',coverColor:'#E3C7B0'},o));
const w2=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#5F86AE',cover:'scarf',coverColor:'#F0E6D2'},o));
const w3=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#7D8F56',cover:'scarf',coverColor:'#D9A982'},o));
const peter=(x,y,s,o)=>person(x,y,s,Object.assign({robe:'#3F7F93',sash:'#E2CDA6',cover:'none',hair:'#5B4334'},o));

A.scene('7-dawn',()=>sky('dawn')+stars(12,{bottom:60})+glow(452,176,150,{opacity:.8})+sun(452,186,20)+cloud(150,74,.9)+cloud(560,64,.6)
 +hills(204,{h:64,seed:5})+ground(214,{seed:4,tufts:14})+road([[250,440,210],[290,350,124],[372,290,70],[430,250,38],[452,216,14]])
 +olive(82,300,1.05)+olive(574,290,.95)+olive(212,240,.42)+olive(330,236,.36)+bush(510,250,.5)+flowers(60,376,1.2)+flowers(560,376,1.2,{color:'#F3C24F'})+flowers(486,330,.8,{color:'#C9A0DC'})
 +w3(388,330,.8,{pose:'walk',carry:'jar'})+w2(312,362,.98,{pose:'walk',carry:'jar'})+w1(214,390,1.12,{pose:'walk',carry:'jar'}));

const garden=()=>sky('dawn')+sun(96,120,24)+cloud(210,60,.8)+cloud(560,48,.6)+hills(208,{h:58,seed:8})+ground(222,{seed:6,tufts:14});
A.scene('7-stone',()=>garden()+olive(44,276,.8)+tomb(336,300,1.45,{open:true})
 +road([[300,440,190],[318,360,130],[336,306,84]])+flowers(214,340,1)+flowers(560,350,1.2,{color:'#F3C24F'})+flowers(590,384,1,{color:'#C9A0DC'})
 +w3(60,376,.94)+w1(122,392,1.05)+w2(188,384,.98)+jar(236,390,.6));

/* inside the tomb: a small room cut in pale rock, a low arch, and the stone shelf with the strips of linen */
const band=(d,w)=>P(d,'none',`stroke="#9A8E76" stroke-width="${w+2.4}" stroke-linejoin="round"`)+P(d,'none',`stroke="#FFFDF6" stroke-width="${w}" stroke-linejoin="round"`)+P(d,'none',`stroke="#DCD2BC" stroke-width="${w*.5}" stroke-linejoin="round" opacity=".55"`)+P(d,'none',`stroke="#FFFDF6" stroke-width="${w*.34}" stroke-linejoin="round"`);
const linen=(x,y,s)=>put(x,y,s,E(4,3,116,9,A.INK,'opacity=".16"')
 +band('M-84-6Q-81 12-86 32',17)+band('M-8-6Q-4 16-10 44',18)+band('M22-6Q27 10 24 27',16)+band('M-110-3Q-40-9 20-3T112-4',15)
 +A.cloths(-52,-9,1.05,{shadow:false})+A.cloths(66,1,1.25,{shadow:false}));
const chamber=()=>sky('dawn')+R(-2,-2,644,404,0,lin(['#C9B79C','#E3D3B6','#D2BF9F']))
 +P('M30 60q34-14 70-6M520 48q40-8 78 10M20 190q24-10 46-4M572 178q26-8 50 2M250 26q40-12 90-4M90 118q20-8 38-4','none','stroke="#8A7860" stroke-width="2.6" opacity=".35" stroke-linecap="round"')
 +P('M112 262V166C112 88 206 54 320 54S528 88 528 166V262Z',lin(['#A8957A','#C2AF90','#D6C4A4']),line(2.4,.4))+P('M126 262V170C126 102 214 70 320 70S514 102 514 170V262Z',lin(['#97866E','#B8A688','#CFBD9C']))
 +R(-2,300,644,104,0,lin(['#C2AD8A','#DCC9A6']))+P('M0 301H640','none',line(2,.25))
 +P('M96 240H544L560 262H80Z',lin(['#F3E7CD','#E2D1AF']),line(1.8,.45))+R(80,262,480,50,3,lin(['#D8C5A2','#B9A482']),line(1.8,.45))
 +P('M200 264v46M330 264v46M452 264v46','none','stroke="#8A7860" stroke-width="1.6" opacity=".3"')+P('M40 340q40-6 84 0M250 372q50-8 110 0M470 344q50-8 110 2','none','stroke="#8A7860" stroke-width="2" opacity=".3" stroke-linecap="round"');
A.scene('7-linen',()=>chamber()+rays(-20,30,{from:12,to:46,n:4,len:640,opacity:.5})+glow(320,214,170,{opacity:.45})+linen(320,254,1.55)
 +rock(604,390,.7));
A.scene('7-angels',()=>chamber()+linen(320,254,1)+gleam(176,326,236)+gleam(464,326,236)+glow(320,200,190,{opacity:.35})
 +w3(66,394,1.15,{pose:'kneel',arms:'front'})+w1(320,398,1.2,{pose:'kneel',arms:'front'})+w2(574,394,1.15,{pose:'kneel',arms:'front'}));

A.scene('7-tell',()=>sky('day')+sun(540,70,24)+cloud(140,70,.9)+cloud(400,44,.6)+hills(196,{h:60,seed:5})+city(330,182,.98)
 +ground(212,{seed:9,tufts:14})+road([[330,440,230],[318,350,144],[352,290,78],[338,240,38],[330,190,14]])
 +olive(74,300,1.05)+olive(580,296,.95)+bush(190,262,.5)+bush(478,254,.5)+flowers(54,376,1.2)+flowers(590,378,1.2,{color:'#F3C24F'})
 +w3(420,372,.98,{pose:'run',arms:'up'})+w1(232,384,1.06,{pose:'run'})+w2(326,390,1.1,{pose:'run',arms:'wave'}));

A.scene('7-peter',()=>garden()+palm(596,262,.8)+olive(40,290,.8)+tomb(400,276,1.08,{open:true})
 +road([[190,450,230],[236,370,150],[330,312,86],[400,280,60]])+flowers(74,372,1.2)+flowers(520,346,1.1,{color:'#F3C24F'})+flowers(596,386,1.2,{color:'#C9A0DC'})+rock(470,372,.7)
 +peter(250,388,1.24,{pose:'run'}));
})(window.RoadArt);
