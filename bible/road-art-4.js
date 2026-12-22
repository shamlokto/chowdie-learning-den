/* Stop 4 of "The Road with Jesus": "Quiet! Be Still!" (Mark 4:35-41). The scenes for bible/road-4.html, drawn with the kit
   in road-art.js. Read the kit's opening comment first: it has the people rule and every building block.
     4-evening  the boat sets out at dusk, with other small boats     4-squall  wind, rain and waves breaking over the boat
     4-asleep   close to: the back of the boat, and Jesus asleep on a cushion (from behind, under a cloak)
     4-quiet    the wind drops: clouds part, Jesus stands in the boat  4-calm    later: moon and stars on still, shining water */
(function(A){
const {sky,sun,moon,stars,cloud,rain,rays,glow,hills,lake,village,boat,person,jesus,rng,shade,R,P,C,E,line,lin,rad,put}=A;
/* the same friends in the boat in every picture. Jesus sits or stands at the back of the boat, on the right. */
const crew=(o={})=>person(-68,-5,.48,{robe:'#5F7FA8',cover:'turban',...o})+person(-38,8,.52,{robe:'#B5653A',...o})+person(24,8,.52,{robe:'#7D8F56',cover:'turban',coverColor:'#D9A982',...o});
const far=(x,y,s,o)=>boat(x,y,s,{crew:person(-34,8,.5,{robe:'#7D8F56'})+person(30,8,.5,{robe:'#A8566A',cover:'scarf'}),...o});
/* light lying on the water below the sun or the moon */
const shine=(x,y,c,n=11)=>{const r=rng(8);let s='';for(let k=0;k<n;k++){const yy=y+6+k*k*1.35,w=16+k*7+r()*22;s+=R(x-w+r()*16-8,yy,w*2,2+k*.35,2,c,`opacity="${(.8-k*.045).toFixed(2)}"`)}return s};

A.scene('4-evening',()=>sky('dusk')+sun(470,128,24)+cloud(140,70,.9)+cloud(350,46,.6)+cloud(566,64,.5)+hills(170,{h:64,seed:7})+village(92,168,.8,{seed:4,n:8})+lake(170,{seed:6})+shine(470,172,'#FFE2B0')
 +far(116,216,.36)+far(560,222,.4)+far(226,196,.24)
 +boat(320,318,1.3,{tilt:-2,crew:crew()+jesus(66,8,.54)}));

/* a big wave with a white top, drawn in front of the boat */
const wave=(y,a,L,x0,c)=>{let d=`M${x0} ${y}`,w='',u='';for(let x=x0;x<680;x+=L){const q=(p,k)=>`${(x+L*p).toFixed(1)} ${(y-a*k).toFixed(1)}`;
  d+=`C${q(.22,0)} ${q(.34,.94)} ${q(.56,1)}C${q(.7,1.02)} ${q(.76,.8)} ${q(.75,.62)}C${q(.71,.76)} ${q(.63,.7)} ${q(.63,.5)}C${q(.63,.2)} ${q(.8,0)} ${q(1,0)}`;
  w+=P(`M${q(.24,.36)}C${q(.34,.84)} ${q(.44,1.06)} ${q(.56,1.08)}C${q(.73,1.1)} ${q(.8,.82)} ${q(.75,.56)}C${q(.73,.7)} ${q(.69,.78)} ${q(.62,.78)}C${q(.48,.86)} ${q(.34,.7)} ${q(.24,.36)}Z`,'#F4F9FA','opacity=".95"')+C(x+L*.765,y-a*.5,a*.075,'#F4F9FA')+C(x+L*.73,y-a*.4,a*.05,'#F4F9FA')+C(x+L*.79,y-a*.72,a*.06,'#F4F9FA');
  u+=`M${q(.34,.4)}C${q(.4,.62)} ${q(.48,.66)} ${q(.56,.6)}M${q(.3,.14)}C${q(.4,.36)} ${q(.5,.38)} ${q(.58,.28)}`}
 return P(d+'L760 420L-300 420Z',lin([shade(c,.42),c,shade(c,-.18)]),line(1.6,.3))+P(u,'none','stroke="#DCE9EF" stroke-width="3" stroke-linecap="round" opacity=".5"')+w};
const spray=(x,y,s,seed=3)=>{const r=rng(seed);let q='';for(let k=0;k<26;k++){const a=-Math.PI*(.12+r()*.76),l=(18+r()*62)*s;q+=C(x+Math.cos(a)*l,y+Math.sin(a)*l,(1.6+r()*4.4)*s,'#FFFFFF','opacity=".85"')}return E(x,y,46*s,17*s,'#F2F7F9','opacity=".9"')+C(x-24*s,y-10*s,16*s,'#F2F7F9','opacity=".9"')+C(x+20*s,y-13*s,18*s,'#F2F7F9','opacity=".9"')+C(x-2*s,y-20*s,17*s,'#FFFFFF','opacity=".9"')+q};
const stormSky=()=>sky('storm')+cloud(90,70,1.5,{fill:'#566378'})+cloud(330,54,1.8,{fill:'#4E5B70'})+cloud(560,78,1.5,{fill:'#5B687D'})+cloud(210,104,1.1,{fill:'#6C798C'})+cloud(460,110,1.1,{fill:'#6C798C'});

A.scene('4-squall',()=>stormSky()+hills(186,{h:54,seed:7})+lake(180,{mood:'storm',seed:6})
 +boat(326,300,1.36,{tilt:-11,sail:'down',crew:crew({arms:'front'})+person(62,6,.5,{robe:'#8A6A9E',cover:'scarf',arms:'front'})})
 +wave(372,112,330,-108,'#4C7492')+spray(170,272,1.05)+wave(414,62,270,-190,'#41607C')+rain({n:80,opacity:.5}));

/* close to the back of the boat. Everything outside is wind and water; inside, one quiet corner. */
const sleeper=(x,y,s)=>put(x,y,s,
  /* the cushion */ P('M52 2C46-10 48-26 60-28C82-34 104-33 118-27C128-22 126-4 120 2C100 8 70 8 52 2Z',lin(['#D9806A','#B5533F']),line(1.6,.5))+P('M66-29Q60-12 68 5M88-32Q84-12 90 6M108-30Q108-12 108 5','none','stroke="#F3C9A0" stroke-width="3" opacity=".7"')
  /* the back of the head */ +P('M58-38C58-52 70-58 81-56C94-54 99-44 97-34C95-24 84-20 73-22C63-24 58-30 58-38Z',rad(['#7A583E','#5A3F2C'],.45,.3,.75),line(1.6,.5))+P('M70-52Q64-40 70-26M80-54Q78-40 82-25M89-50Q92-40 90-28','none','stroke="#8E6B4C" stroke-width="1.6" opacity=".6" stroke-linecap="round"')
  /* a little of the cream robe, then the cloak over him */ +P('M34-46C48-52 62-46 64-34C66-20 58-8 44-4Z','#F1E4C6',line(1.6,.5))
  +P('M-112 0C-122-12-112-24-92-26C-66-30-50-42-24-40C2-42 24-58 44-50C58-44 60-18 52 0Q-30 8-112 0Z',lin(['#A9785A','#8A5C44','#6E4836']),line(1.8,.55))+P('M30-50Q14-26 24-2M-6-42Q-20-22-8 0M-50-34Q-58-16-46 0M-88-24Q-86-10-82 0','none','stroke="#5A3A2C" stroke-width="2.2" opacity=".45" stroke-linecap="round"'));
A.scene('4-asleep',()=>stormSky()+hills(150,{h:44,seed:7})+lake(146,{mood:'storm',seed:6})+spray(604,196,1,5)
 +P('M-10 214C170 232 400 214 572 74L604 96C612 210 560 330 470 344L-10 356Z',lin(['#8C5A36','#6E4428','#573520']),line(2,.6))
 +P('M-10 246C180 262 400 246 592 122M-10 280C180 294 410 278 590 166M-10 314C180 324 410 310 572 222','none','stroke="#452A1A" stroke-width="2" opacity=".5"')
 +P('M96 226L88 350M236 224L236 350M372 196L392 340M486 144L520 320','none','stroke="#4A2D1B" stroke-width="9" opacity=".55" stroke-linecap="round"')
 +person(38,372,1.3,{robe:'#5F7FA8',cover:'turban',arms:'up'})+person(136,376,1.2,{robe:'#7D8F56',cover:'turban',coverColor:'#D9A982',arms:'point'})
 +P('M214 312L246 288H520L548 312Z',lin(['#D9A66E','#B98350']),line(1.8,.5))+P('M214 312H548L540 350H222Z',lin(['#A87042','#80522F']),line(1.8,.5))+P('M300 288L286 312M380 288V312M460 288L474 312','none','stroke="#7A5232" stroke-width="1.8" opacity=".5"')
 +glow(384,270,150,{opacity:.42})+sleeper(374,304,1.2)
 +P('M-10 340C200 358 470 362 544 296C590 250 608 160 612 84C634 220 600 420 490 430H-10Z',lin(['#C98F58','#9A633A','#74482B']),line(2.2,.6))+P('M-10 340C200 358 470 362 544 296C590 250 608 160 612 84','none','stroke="#E2B880" stroke-width="11" stroke-linecap="round"')
 +P('M-10 368C210 386 510 388 616 196M-10 396C220 412 530 408 610 270','none','stroke="#5E3A22" stroke-width="2.4" opacity=".5"')
 +wave(424,44,230,-120,'#41607C')+rain({n:46,opacity:.34}));

A.scene('4-quiet',()=>sky('storm')+R(-2,-2,644,300,0,lin([['#FFF1C2',0],['#FFE9B0',.55],['#FFF3D0',.9]]))+glow(330,70,170,{opacity:.85})+rays(330,-60,{from:52,to:128,n:6,len:420,opacity:.45})
 +cloud(70,74,1.6,{fill:'#7C899C'})+cloud(196,40,1,{fill:'#94A0AF'})+cloud(590,72,1.6,{fill:'#7C899C',flip:true})+cloud(470,38,1,{fill:'#94A0AF'})
 +hills(186,{h:54,seed:7})+lake(182,{mood:'calm',seed:6})+shine(330,190,'#FFF3CF',12)
 +boat(320,322,1.36,{sail:'down',crew:crew({pose:'sit'})+jesus(70,4,.62,{arms:'out'})}));

A.scene('4-calm',()=>sky('night')+moon(452,74,25)+cloud(96,96,1.1)+cloud(592,120,.8)+cloud(250,58,.5)+hills(184,{h:56,seed:7})+village(120,184,.8,{seed:4,n:8})+lake(182,{seed:6})+shine(452,186,'#F6F0CF',13)
 +far(124,226,.38)+far(566,232,.36)
 +boat(306,322,1.36,{crew:crew()+jesus(68,8,.54)}));
})(window.RoadArt);
