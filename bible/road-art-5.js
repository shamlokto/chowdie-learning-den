/* Stop 5 of "The Road with Jesus": The Boy With the Lunch (John 6:1-14). The scenes for bible/road-5.html, drawn with the
   kit in road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     5-crowd    the great crowd on the hillside by the lake        5-lunch    two hands hold out five loaves and two fish
     5-thanks   Jesus, from behind, gives thanks                   5-share    loaves and fish go along the rows
     5-baskets  twelve baskets of pieces in the evening light */
(function(A){
const {sky,sun,cloud,hills,ground,lake,village,olive,bush,tuft,flowers,rock,person,jesus,crowd,loaf,fish,basket,boat,rays,glow,lin,rad,rng,P,C,E,line,put,smooth,shade}=A;
const SKIN='#C98F66';
/* the lake, with the far hills behind it */
const lakeside=(y,o={})=>hills(y,{h:o.h||54,seed:o.seed||5})+village(o.vx||150,y-1,.5,{seed:4,n:8})+lake(y,{to:y+(o.deep||90)});
/* a green slope: from yl on the left to yr on the right */
const slope=(yl,yr,seed,tufts)=>{const c=(A.TIME.day.grass),r=rng(seed),p=[];for(let x=-60;x<=700;x+=95)p.push([x,yl+(yr-yl)*(x+60)/760-r()*8]);let s=P(smooth(p)+'L760 420L-120 420Z',lin([shade(c[0],.1),c[0],c[1]]))+P(smooth(p),'none','stroke="#E6F2B8" stroke-width="1.6" opacity=".6"');
  for(let k=0;k<(tufts||0);k++){const x=r()*640,y0=yl+(yr-yl)*x/640;s+=tuft(x,y0+20+r()*(390-y0),.6)}return s};
/* a group of people sitting together on the grass */
const group=(x,y,s,n,seed)=>E(x,y-6*s,s*n*17,s*26,'#4F7A3C','opacity=".28"')+crowd(x,y,s*n*31,{n,rows:2,s,seed,pose:'sit'});

A.scene('5-crowd',()=>sky('day')+sun(92,58,22)+cloud(250,54,.8)+cloud(470,40,.6)+lakeside(150,{deep:120})+boat(70,196,.26)+boat(196,178,.17)
 +slope(222,128,4,14)+olive(600,150,.5)+olive(560,160,.36)+bush(452,170,.35)
 +group(520,190,.2,14,3)+group(410,204,.2,12,8)+group(604,214,.23,12,12)+group(300,226,.23,12,21)+group(470,238,.26,14,31)
 +group(186,254,.27,12,41)+group(346,268,.3,14,52)+group(570,276,.31,12,61)
 +group(110,316,.4,10,71)+group(300,330,.42,10,82)+group(500,338,.43,10,95)
 +flowers(30,372,.9)+flowers(600,386,1,{color:'#F3C24F'})+crowd(330,408,600,{n:7,rows:1,s:.74,seed:14,pose:'sit'}));

/* the boy's lunch, close up: an open basket, five round barley loaves, two small fish, and his two hands */
const bread=(x,y,s,t)=>put(x,y,s,E(0,6,40,22,'#3A2618','opacity=".25"')+E(0,0,39,25,rad(['#F3CD8C','#D79C55','#B0713A'],.4,.3,.8),line(2,.5,'#7A4A22'))+P('M-17-7q8 6 4 15M-1-11q8 8 3 20M15-9q6 7 1 16','none','stroke="#FBE7BC" stroke-width="4" stroke-linecap="round" opacity=".85"'),{tilt:t});
const bigFish=(x,y,s,o)=>fish(x,y,s,Object.assign({color:'#8FB3C4'},o));
const holding=sg=>{ /* one hand at the side of the basket: sleeve, back of the hand, thumb over the rim */
  return `<g transform="translate(320 0) scale(${sg} 1)">`
   +P('M150 420C168 372 176 340 180 312L236 318C244 352 246 390 244 420Z',lin(['#6FA0C4','#46749A']),line(2.2,.55))+P('M178 318Q208 332 238 322','none','stroke="#F0D9A0" stroke-width="7" stroke-linecap="round"')
   +P('M182 316C172 296 164 276 166 256C168 238 178 226 192 224C214 222 230 240 234 262C237 282 236 300 234 320Q208 330 182 316Z',lin([shade(SKIN,.18),SKIN],'h'),line(2,.5))
   +P('M206 262C200 240 186 222 166 214','none',`stroke="${shade(SKIN,-.42)}" stroke-width="22.5" stroke-linecap="round"`)
   +P('M206 262C200 240 186 222 166 214','none',`stroke="${shade(SKIN,.1)}" stroke-width="19" stroke-linecap="round"`)+E(163,213,7,5.5,shade(SKIN,.42),'transform="rotate(28 163 213)"')+'</g>'};
A.scene('5-lunch',()=>sky('day')+sun(560,50,22)+cloud(130,56,.8)+lakeside(108,{h:44,deep:60,vx:470})+slope(150,140,6,0)+flowers(60,212,1)+flowers(588,206,1.1,{color:'#F3C24F'})+tuft(520,186,.8)+tuft(118,184,.8)
 +glow(320,190,240,{opacity:.55})
 +E(320,226,176,62,lin(['#7A5232','#5C3C24']),line(2.4,.6,'#5C3C24'))
 +P('M154 236C170 190 250 176 320 176C392 176 470 192 486 236C450 268 190 268 154 236Z','#F7EFDC','stroke="#C9B48C" stroke-width="2"')
 +bread(232,196,.98,-8)+bread(320,184,1,4)+bread(408,196,.98,10)+bread(274,220,1.02,-4)+bread(366,220,1.02,6)
 +bigFish(262,258,2.1,{tilt:-7})+bigFish(388,260,2.1,{flip:true,tilt:7})
 +P('M144 228C180 292 460 292 496 228C492 284 466 336 430 352Q320 376 210 352C174 336 148 284 144 228Z',lin(['#E0B272','#A87440']),line(2.4,.55,'#6B4426'))
 +P('M152 262Q320 330 488 262M162 290Q320 350 478 290M180 318Q320 368 460 318M190 262L216 350M232 276L250 358M276 284L286 364M320 286V366M364 284L354 364M408 276L390 358M450 262L424 350','none','stroke="#7E5230" stroke-width="3" opacity=".5"')
 +P('M144 228C180 292 460 292 496 228','none','stroke="#EFCD94" stroke-width="12" stroke-linecap="round"')+P('M150 236C188 292 452 292 490 236','none','stroke="#8E5E34" stroke-width="2" opacity=".5" stroke-dasharray="10 8"')
 +holding(-1)+holding(1));

A.scene('5-thanks',()=>sky('day')+cloud(96,62,.8)+cloud(550,52,.8)+lakeside(172,{deep:80,vx:130})+boat(520,206,.3)
 +ground(226,{seed:4,tufts:14})+group(96,266,.32,8,5)+group(544,264,.32,8,9)+group(236,250,.22,8,15)+group(420,250,.22,8,25)
 +rays(320,-60,{len:400,from:62,to:118,n:5,opacity:.5})+glow(320,250,150,{opacity:.45})+jesus(320,376,1.42,{arms:'up'})+basket(196,382,1.05,{fill:'both'})+person(108,392,.9,{pose:'sit',robe:'#7D8F56',cover:'turban'})
 +person(470,392,.84,{pose:'sit',robe:'#5F9FB0',child:true})+person(562,392,.92,{pose:'sit',robe:'#A8566A',cover:'scarf',coverColor:'#E3C7B0'}));

/* one row of seated friends handing food along: a loaf or a fish in every space between two people */
const passing=(y,s,x0,gap,robes,o={})=>robes.map((c,k)=>person(x0+k*gap,y,s,{pose:'sit',robe:c,arms:'out',cover:['turban','scarf','none'][(k+(o.k||0))%3],coverColor:['#E9DDC4','#D9A982','#C9D6DE','#B9C49A'][(k+(o.k||0))%4],hair:k%2?'#4B362B':'#2F2723'})).join('')
 +robes.slice(1).map((c,k)=>(k+(o.f||0))%2?fish(x0+(k+.5)*gap,y-62*s,s*1.05,{tilt:-8}):loaf(x0+(k+.5)*gap,y-58*s,s*1.1,{shadow:false})).join('');
A.scene('5-share',()=>sky('day')+sun(560,54,22)+cloud(150,58,.8)+cloud(380,40,.6)+lakeside(140,{deep:60,vx:120})+ground(186,{seed:7,tufts:10})
 +group(110,214,.22,10,5)+group(300,208,.2,10,9)+group(520,214,.23,10,15)
 +passing(258,.46,70,72,['#5F7FA8','#C99A3E','#A8566A','#7D8F56','#B5653A','#4F8C8A','#8A6A9E','#C99A3E'],{k:1})
 +person(214,300,.62,{pose:'walk',robe:'#96694A',cover:'turban',carry:'basket',fill:'both'})+person(486,306,.62,{pose:'walk',robe:'#7D8F56',carry:'basket',fill:'both',flip:true})
 +passing(384,.94,62,130,['#A8566A','#4F8C8A','#C99A3E','#5F7FA8','#B5653A'],{f:1})+basket(320,394,.9,{fill:'both'}));

/* broken pieces of bread, heaped in a basket */
const pieces=(x,y,s,seed)=>{const r=rng(seed);let q=basket(0,0,1,{fill:'empty'});[[-17,-31],[0,-33],[17,-31],[-9,-38],[9,-39],[0,-44]].forEach(([a,b])=>{const c=['#E8BC78','#D9A25C','#F2D29A'][Math.floor(r()*3)];q+=put(a,b,1,P('M-9 5L-11-3L-4-8L3-6L9-8L11 1L6 6L-2 4Z',lin([shade(c,.25),c]),line(1.3,.5,'#7A4A22'))+P('M-6 0L-2-4M2 1L6-3','none','stroke="#FFF3D2" stroke-width="2" stroke-linecap="round" opacity=".9"'),{tilt:Math.round(r()*70-35)})});
  return put(x,y,s,q+P('M-30-29Q0-20 30-29','none','stroke="#E9C48A" stroke-width="4.5" stroke-linecap="round"'))};
A.scene('5-baskets',()=>sky('dusk')+sun(320,132,24)+cloud(120,70,.9)+cloud(520,60,.8)+lakeside(168,{deep:70,vx:110})+P('M296 172H344L364 236H276Z','#FFE2A6','opacity=".35"')+boat(486,212,.34)
 +ground(226,{seed:5,tufts:16})+olive(600,250,.7)+bush(44,248,.5)
 +[0,1,2,3,4,5].map(k=>pieces(88+k*93,296,1.18,k+3)).join('')+[0,1,2,3,4,5].map(k=>pieces(70+k*100,376,1.42,k+13)).join(''));
})(window.RoadArt);
