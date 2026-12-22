/* Stop 8 of "The Road with Jesus": Breakfast on the Beach (John 21:1-14). The scenes for bible/road-8.html, drawn with the
   kit in road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     8-night   a long night of fishing: the boat and an empty net     8-catch     the net on the right side, full of large fish
     8-shore   Jesus on the shore by the fire, the boat coming in     8-fire      close by: burning coals, fish and bread, the net on the beach
     8-together  breakfast on the sand: Jesus gives the bread to His seven friends (everyone from behind) */
(function(A){
const {sky,sun,moon,cloud,hills,lake,shore,palm,tuft,rock,person,jesus,boat,net,fire,fish,loaf,glow,lin,rad,shade,P,C,E,R,line,put,smooth}=A;
/* the same clothes in every picture, so a child can find them: Peter first, as in Stop 7 */
const CREW=[{robe:'#3F7F93',sash:'#E2CDA6',hair:'#5B4334'},{robe:'#A8566A',cover:'turban',coverColor:'#E2CDA6'},{robe:'#7D8F56',cover:'turban',coverColor:'#D9A982'},{robe:'#B5653A',hair:'#2F2723'},
 {robe:'#8A6A9E',cover:'turban',coverColor:'#C9D6DE'},{robe:'#C99A3E',hair:'#6B4A33'},{robe:'#5F7FA8',cover:'turban',coverColor:'#B9C49A'}];
const man=(k,x,y,s,o)=>person(x,y,s,Object.assign({},CREW[k],o));
/* the three at the back of the boat: with four in front that makes all seven friends */
const back=()=>man(4,-44,-10,.56)+man(5,-2,-12,.56)+man(6,42,-10,.56);

/* an empty net hung over the side, and the great net full of fish; (x,y) is where the floats meet the edge of the boat */
const mesh='M-34-2L46 70M-44 20L22 92M-20-4L62 46M4-4L70 24M34-2L-44 60M46 18L-26 84M14-4L-50 36M62 32L4 94';
const emptyNet=(x,y,s)=>put(x,y,s,P('M-34-2C-44 24-50 54-34 78C-20 90-8 74 4 88C20 96 32 78 46 70C56 48 44 20 38-2Z','#D9C79E',line(1.6,.45)+' fill-opacity=".3"')+P('M-34-2L-8 84M-42 26L6 88M-46 52L-20 82M-14-2L30 82M8-2L48 62M28-2L50 38M-14-2L-42 34M8-2L-46 62M28-2L-38 74M40 8L-22 82M46 28L2 86M50 50L22 86','none','stroke="#F0E2BE" stroke-width="1.5" opacity=".75"')+[-34,-16,2,20,38].map(a=>C(a,-2,4,'#C98A45',line(1,.4))).join(''));
const fullNet=(x,y,s)=>put(x,y,s,P('M-36-4C-66 24-72 72-36 98C-6 114 52 110 74 78C92 46 66 14 40-4Z','#CFE0DC',line(2,.5)+' fill-opacity=".8"')
 +[[-34,30,-24,0],[8,24,16,1],[44,34,-10,0],[-40,58,10,1],[-4,52,-16,0],[34,62,22,1],[62,62,-30,0],[-28,84,-8,0],[8,82,12,1],[42,92,-12,0],[-2,102,4,1]].map(([a,b,t,f],k)=>fish(a,b,.92,{tilt:t,flip:!!f,color:['#8FB3C4','#7FA6BC','#A9BFB4'][k%3]})).join('')
 +P('M-36-4L20 106M-54 22L-8 106M-60 52L-34 98M-12-4L52 100M12-4L74 80M36-4L82 48M12-4L-56 34M36-4L-62 62M56 12L-48 88M70 30L-26 102M80 52L8 108','none','stroke="#6E5A3C" stroke-width="1.7" opacity=".7"')+[-36,-17,2,21,40].map(a=>C(a,-4,5,'#A8652F',line(1,.4))).join(''));

A.scene('8-night',()=>sky('night')+moon(110,74,22)+glow(520,196,190,{color:'#F3C79A',opacity:.55})+hills(200,{h:54,seed:8})+lake(204,{seed:6})
 +P('M96 214h30M88 230h46M94 248h36M100 268h28M92 290h40','none','stroke="#EAF2FF" stroke-width="3" stroke-linecap="round" opacity=".5"')
 +boat(346,318,1.5,{sail:'down',crew:back()+man(2,-64,4,.58)+man(0,-22,8,.62)+man(1,24,8,.6)+man(3,66,2,.56)})+emptyNet(214,266,1.02));

A.scene('8-catch',()=>sky('dawn')+glow(118,186,150,{opacity:.8})+sun(118,176,26)+cloud(300,54,.8)+cloud(560,84,.7)+hills(204,{h:46,seed:8})+lake(206,{mood:'choppy'})
 +boat(262,306,1.5,{sail:'down',tilt:7,crew:back()+man(3,-64,4,.58)+man(2,-24,8,.6)+man(1,16,8,.62,{arms:'point'})+man(0,58,6,.66,{arms:'point'})})+fullNet(438,272,1.02)
 +P('M340 372Q366 356 394 368T450 366T508 368T560 362Q552 384 450 386T340 372Z',lin(['#A8C6D8','#7FAAC6']),'opacity=".8"')+P('M340 372Q366 356 394 368T450 366T508 368T560 362M352 388q50-10 96-2t92-4','none','stroke="#FFF6E4" stroke-width="2.6" stroke-linecap="round" opacity=".85"'));

const beach=(y,o)=>sky('dawn')+glow(470,170,150,{opacity:.8})+sun(470,162,24)+cloud(150,60,.9)+cloud(338,40,.5)+hills(178,{h:46,seed:5})+lake(182,{seed:4})
 +P('M452 192h36M444 204h52M456 218h30','none','stroke="#FFF4C4" stroke-width="3" stroke-linecap="round" opacity=".7"')+shore(y,o);
A.scene('8-shore',()=>beach(288,{kind:'pebbles',slope:18,seed:5})
 +boat(424,238,.6,{sail:'down',net:'right',catch:true,crew:back()+man(2,-64,4,.58)+man(3,-22,8,.6)+man(1,20,8,.6)+man(0,60,4,.64,{arms:'wave'})})
 +tuft(20,316,1)+rock(602,352,.9)+fire(330,374,1.35,{food:true})+loaf(424,382,1)+loaf(452,374,.9)+jesus(186,388,1.24));

const landed=()=>boat(470,236,.98,{sail:'down',dry:true,tilt:-4});
A.scene('8-fire',()=>beach(206,{kind:'pebbles',slope:10,seed:3})+landed()+net(292,262,1.35,{fish:true})+fish(364,272,.8,{tilt:10})
 +glow(250,350,190,{color:'#FFC98A',opacity:.5})+fire(232,378,2.5,{food:true})
 +put(500,372,1,E(0,8,104,12,A.INK,'opacity=".15"')+P('M-100 4C-100-16-60-24 0-24S100-16 100 4Q60 14 0 14T-100 4Z',lin(['#E6DAC4','#B9AB94']),line(1.6,.4)))
 +loaf(446,366,1.35)+loaf(502,360,1.4)+fish(552,370,1.3,{color:'#C9A67A',tilt:-6})+loaf(478,378,1.35));

A.scene('8-together',()=>beach(214,{kind:'sand',slope:10,seed:3})+boat(520,232,.72,{sail:'down',dry:true,tilt:-4})+palm(30,262,.86)
 +man(5,120,300,.74,{pose:'sit'})+man(6,232,288,.7,{pose:'sit'})+man(4,508,308,.74,{pose:'sit'})
 +fire(228,346,1.3,{food:true})
 +man(3,64,358,.96,{pose:'sit'})+man(2,132,394,1.06,{pose:'sit'})+man(1,584,366,.98,{pose:'sit'})
 +jesus(342,386,1.2,{arms:'point'})+loaf(418,247,1)+man(0,486,392,1.08,{pose:'sit'}));
})(window.RoadArt);
