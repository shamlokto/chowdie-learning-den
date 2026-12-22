/* =====================================================================================================================
   ROAD ART: the drawing kit for "The Road with Jesus", stops 2 to 8. Simple picture-book scenes drawn in code (SVG).

   ---- THE PEOPLE RULE (strict) ----
   1. No faces at all. People are seen FROM BEHIND or far away, as simple robed figures: no eyes, nose or mouth, ever.
      person() and crowd() only know how to draw a back, so use them for everyone and never add a face, a beard or a
      front view yourself. A figure lying on a mat shows only a blanket and the back of a head.
   2. Jesus is drawn only where a scene makes no sense without Him: only with jesus(), which is one simple figure from
      behind in a plain cream robe. His face is never shown. Use jesus() at most once in a picture. Do not give anyone
      else a plain cream robe.
   3. God is never drawn: light only (glow, rays).
   4. Angels, and the "men in clothes that gleamed like lightning", are tall soft glows of light, with no body and no
      face: gleam().
   Also: no words or letters inside a picture, and nothing frightening (a storm may be grey and windy, never horrid).

   ---- ADDING A STOP (stop n) ----
   1. Make bible/road-art-<n>.js:
        (function(A){
          A.scene('4-storm',()=>A.sky('storm')+A.hills(190)+A.lake(200,{mood:'storm'})+A.boat(320,300,1,{tilt:-9}));
          A.scene('4-calm', ()=>...);
        })(window.RoadArt);
      Start each scene name with the stop number. road-art-2.js is the worked example: copy how it is laid out.
   2. In bible/road-<n>.html, load both files with plain script tags just BEFORE the deck's big <script>:
        <script src="road-art.js"></script>
        <script src="road-art-<n>.js"></script>
   3. In the same deck change three things (see road-2.html):
        const paint=(n,wash=0)=>RoadArt.draw(n,wash);        // was the <image href="../img/..."> line
        const CHBG={r1:'4-shore',r2:'4-storm',...,def:'4-calm'};  // the faint picture behind each part's question pages
        paint('jonah/storm') becomes paint('4-storm')        // every call, each with the scene that fits its words
      and delete the unused half / paintL lines (they point at Stop 1's paintings). Change nothing else: no story text,
      verse, question or answer.
   4. Look at every slide at once (this helper is outside the repo):
        node /home/user/den-tools/road-sheet.js <worktree> <stop number> <out.png>
      It ends with a line saying whether any old painting, unknown scene name or page error was found.
      It is a phone (390 wide); add --ipad at the end for an iPad.

   ---- HOW DRAWING WORKS ----
   The stage is 640 wide and 400 high. RoadArt.draw(name, wash) returns the picture; wash (0 to 1) lays cream over it.
   An unknown name gives a calm sky-and-hills picture. A scene is a function that returns blocks joined with +; the first
   is furthest back. Call the blocks only inside a scene function: draw() collects their colours (gradients) and gives
   them ids that never clash. Need your own gradient? lin([c1,c2]) (top to bottom), lin([c1,c2],'h') (left to right),
   rad([c1,c2]) (middle to edge) return a fill value; a colour may be [colour, opacity].
   On some pages a "The End" plate covers x 230-410, y 300-356, a friend stands at x 510-610 in front (memory verse),
   and question pages cover x 196-624, y 16 to about 300, so keep the main thing of a picture near the middle and big:
   on a phone the whole stage is about 360 dots wide. A person under about s .35 is only a dot of colour there.

   (x,y) is where a thing STANDS: the middle of its foot on the ground (for a boat, the middle of its waterline). s is
   its size, 1 = the size given below. o is an object of options, all optional. Every block with s also takes
   o.flip (mirror), o.tilt (degrees) and o.opacity.

   THE PLACE
   sky(time)                 fills the stage. time: 'day' 'dawn' 'dusk' 'night' 'storm'. CALL IT FIRST: every later block
                             takes its colours from that time (or from its own o.time).
   sun(x,y,r)  moon(x,y,r)  stars(count,{bottom,seed})  cloud(x,y,s,{fill})  rain({n,opacity})
   rays(x,y,{len,opacity,n,from,to})   soft beams from a point; angles in degrees, 90 is straight down
   glow(x,y,r,{color,opacity})         a soft round light          gleam(x,y,h,{opacity})  a tall soft light (angels)
   hills(y,{h,layers,seed})  far hills whose foot is at y; fills down to the bottom of the stage
   ground(y,{kind,seed,bumps,tufts})   near ground from y down. kind: 'grass' 'sand' 'pebbles' 'stone' 'earth'
   lake(y,{mood,to})         water from y down to o.to (default the bottom). mood: 'calm' 'choppy' 'storm'
   shore(y,{kind,slope,seed}) a beach in front of a lake, from about y down; slope lifts the right side. kind as ground
   road([[x,y,width],...])   a road through those points, near to far (width shrinks with distance)
   room({floor,window,door,lamp})      inside a house: back wall and floor (floor = its y, default 280)
   tint(color,opacity)       a wash of colour over everything so far (e.g. tint('#2A2F66',.2) at dusk); add lamps after it

   BUILDINGS
   house(x,y,s,{stair,lit,hole,color,door,front})  150 wide, 100 high, flat roof seen a little from above.
                             stair: 'right' (default) 'left' false; hole: an opening dug in the roof, at (0,-114)
   village(x,y,s,{n,seed})   a far cluster of small houses, about 200 wide
   wall(x,y,w,{h,gate,towers})   a town wall, w wide; gate = how far the gate is from the middle (false for none)
   city(x,y,s,{temple})      a walled town on its hill, 300 wide (temple:false for any town but Jerusalem)
   temple(x,y,s)             the temple from far off, 150 wide, 120 high
   column(x,y,h,{w})  columns(x,y,w,h,n)  steps(x,y,w,n,{h})   steps: y is the bottom, w the bottom step's width
   tomb(x,y,s,{open,light})  a rock tomb, 260 wide, 175 high. open:true rolls the round stone aside; light glows inside

   PLANTS     palm(x,y,s) 150 high   olive(x,y,s) 120 high   fig(x,y,s,{perch}) a sycamore-fig, 210 high, with a strong
              low branch: perch = blocks to sit on it, e.g. perch:person(48,-84,.42,{pose:'sit'})
              bush(x,y,s)  tuft(x,y,s)  flowers(x,y,s,{color})  rock(x,y,s)

   PEOPLE     person(x,y,s,o): 150 high, always from behind.
                robe: colour ('#B5653A')      mantle: colour of a cloth over the shoulders      sash: colour
                cover: 'none' (hair) 'scarf' (long veil) 'turban'     coverColor     hair     skin
                child: true (smaller body, bigger head; still give the s you want beside the grown-ups)
                pose: 'stand' 'walk' 'run' 'sit' 'kneel'      arms: 'down' 'up' 'out' 'point' 'wave' 'front' (hidden)
                carry: 'staff' 'bundle' 'basket' 'jar' 'net' 'mat' 'child'
              ROBES: a list of robe colours that go together.
              jesus(x,y,s,{pose,arms,child}): see rule 2.
              crowd(x,y,w,{n,rows,s,seed,pose,arms}): people from behind, front row at y, w wide. arms:'up' for joy.

   THINGS     boat(x,y,s,{sail,net,catch,crew,oars}) 220 long. sail: true, 'down' or false. net: 'left' or 'right';
                catch:true fills the net with fish. crew = people inside, drawn behind the hull, feet at about y 8,
                e.g. crew:person(-30,8,.5)+person(20,8,.5). Use o.tilt to rock it.
              basket(x,y,s,{fill}) 60 wide; fill: 'bread' 'fish' 'both' 'empty'     loaf(x,y,s) 40 wide
              fish(x,y,s,{color}) 50 long    net(x,y,s,{fish}) a heap of net, 90 wide    jar(x,y,s) 60 high
              fire(x,y,s,{food}) a charcoal fire, 90 wide; food:true lays fish and bread on it
              mat(x,y,s,{ropes,person,rolled,blanket}) 150 long; ropes = their length upwards (0 for none)
              scroll(x,y,s,{closed}) 70 wide   moneybag(x,y,s) 40 high   coins(x,y,s)   lamp(x,y,s,{stand}) 26 wide
              table(x,y,s,{food}) a low table, 170 wide, top at y -34; food = blocks to stand on it
              cloths(x,y,s) folded strips of linen, 80 wide
   Small tools: P(path,fill,attrs)  C(x,y,r,fill,attrs)  E(x,y,rx,ry,fill,attrs)  R(x,y,w,h,r,fill,attrs)
                put(x,y,s,inner,o)  smooth(points)  shade(hex,amount -1..1)  rng(seed)  INK
   ===================================================================================================================== */
(function(){
'use strict';
const INK='#2B3A5C';
const SC={};let N=0,cur=null;
const f=n=>Math.round(n*100)/100;

/* ---- colours, ids and shapes ---- */
const hex=c=>{const h=c.slice(1);return [0,2,4].map(k=>parseInt(h.length===3?h[k/2]+h[k/2]:h.slice(k,k+2),16))};
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,k)=>Math.round(v+(B[k]-v)*t).toString(16).padStart(2,'0')).join('')};
const shade=(c,a)=>a<0?mix(c,'#1E2748',-a):mix(c,'#FFF6DC',a);
function rng(seed){let a=(seed||1)*2654435761>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const stopsOf=st=>st.map((c,k)=>{const [col,op]=Array.isArray(c)?c:[c,1];return `<stop offset="${f(k/(st.length-1||1))}" stop-color="${col}"${op===1?'':` stop-opacity="${op}"`}/>`}).join('');
function def(key,make,flat){if(!cur)return flat;if(!cur.map[key]){const id=cur.k+(++cur.n);cur.map[key]=id;cur.defs+=make(id)}return `url(#${cur.map[key]})`}
const flatOf=st=>{const c=st[0];return Array.isArray(c)?'none':c};
const lin=(st,dir)=>def('l'+(dir||'v')+JSON.stringify(st),id=>`<linearGradient id="${id}" ${dir==='h'?'x1="0" y1="0" x2="1" y2="0"':dir==='d'?'x1="0" y1="0" x2="1" y2="1"':'x1="0" y1="0" x2="0" y2="1"'}>${stopsOf(st)}</linearGradient>`,flatOf(st));
const rad=(st,cx=.5,cy=.5,r=.5)=>def('r'+cx+cy+r+JSON.stringify(st),id=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopsOf(st)}</radialGradient>`,flatOf(st));
const P=(d,fill='none',a='')=>`<path d="${d}" fill="${fill}" ${a}/>`;
const C=(x,y,r,fill,a='')=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${a}/>`;
const E=(x,y,rx,ry,fill,a='')=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${a}/>`;
const R=(x,y,w,h,r,fill,a='')=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}" ${a}/>`;
const line=(w=1.6,op=.6,c=INK)=>`stroke="${c}" stroke-width="${w}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round"`;
const put=(x,y,s,inner,o={})=>`<g transform="translate(${f(x)} ${f(y)})${o.tilt?` rotate(${o.tilt})`:''} scale(${f(o.flip?-s:s)} ${f(s)})"${o.opacity!=null?` opacity="${o.opacity}"`:''}>${inner}</g>`;
/* a smooth line through points */
function smooth(p){let d=`M${f(p[0][0])} ${f(p[0][1])}`;for(let k=0;k<p.length-1;k++){const a=p[k-1]||p[k],b=p[k],c=p[k+1],e=p[k+2]||c;
  d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`}return d}

/* ---- the colours of each time of day ---- */
const TIME={
 day:  {sky:['#7FC1E6','#BFE3F0','#FFF1D2'],hills:['#B7CFCB','#9FC19A','#86B373'],grass:['#A6CB72','#6A9C4C'],water:['#A9DCE8','#5FAFD2','#3E8DBA'],foam:'#FFFFFF',cloud:'#FFFFFF',stone:'#EAD9B8',road:['#EAD3A2','#F8E9C6'],leaf:'#6E9B50',sand:['#F6E3B4','#E3C489']},
 dawn: {sky:['#9CC7E6','#F9CFC6','#FFE7AE'],hills:['#CDB6C6','#B3B79F','#93AE7C'],grass:['#AEC476','#719A57'],water:['#FBDCC0','#A8C6D8','#6FA2C2'],foam:'#FFF6E4',cloud:'#FFF1E8',stone:'#F0D9B8',road:['#EBCF9F','#FAE6C0'],leaf:'#78995A',sand:['#F9E0B4','#E2BE8A']},
 dusk: {sky:['#3F5290','#C98593','#FFCB8A'],hills:['#9A86A6','#7F7892','#69785F'],grass:['#8C9860','#52684A'],water:['#E9AE92','#8379A2','#4A5688'],foam:'#FFE6CC',cloud:'#F3B9A6',stone:'#DDBB95',road:['#C9A67C','#EBCB9A'],leaf:'#5C7850',sand:['#DDBB8E','#B28E6C']},
 night:{sky:['#0F2352','#25447E','#5877A8'],hills:['#38568A','#2C4870','#25415A'],grass:['#416A5C','#234344'],water:['#5C80AE','#2F5587','#1C3866'],foam:'#CFE0F2',cloud:'#6C86B0',stone:'#A3A3AE',road:['#7F8398','#A8A9B4'],leaf:'#37604F',sand:['#8E8C98','#666A80']},
 storm:{sky:['#4A586E','#74849A','#B4BEC4'],hills:['#8593A0','#6E7F88','#5E7270'],grass:['#7F9270','#52685A'],water:['#8FA9B8','#54738C','#36536E'],foam:'#EAF1F4',cloud:'#66748A',stone:'#C3B9A8',road:['#B0A38C','#CFC4AC'],leaf:'#58745A',sand:['#CDBF9F','#A39478']}};
const timeOf=o=>TIME[(o&&o.time)||(cur&&cur.time)]||TIME.day;

/* ---- the place ---- */
function sky(time='day'){if(!TIME[time])time='day';if(cur)cur.time=time;const c=TIME[time].sky;
  return R(-2,-2,644,404,0,lin([c[0],c[1],c[2],c[2]]))+(time==='night'?stars(46):'')}
const sun=(x,y,r=26)=>C(x,y,r*4,rad([['#FFF4C4',.85],['#FFE9A0',.3],['#FFE9A0',0]]))+C(x,y,r,rad(['#FFFBE6','#FFE28A']));
const moon=(x,y,r=22)=>C(x,y,r*3.4,rad([['#EAF2FF',.5],['#EAF2FF',.12],['#EAF2FF',0]]))+C(x,y,r,rad(['#FFFDF0','#F1E9C8']))+C(x-r*.3,y-r*.2,r*.17,'#E2D8B4','opacity=".6"')+C(x+r*.3,y+r*.3,r*.24,'#E2D8B4','opacity=".6"');
function stars(n=40,o={}){const r=rng(o.seed||7);let s='';for(let k=0;k<n;k++)s+=C(r()*640,r()*(o.bottom||190),.6+r()*1.3,'#FFF9DC',`opacity="${f(.45+r()*.5)}"`);return s}
const cloud=(x,y,s=1,o={})=>{const c=o.fill||timeOf(o).cloud;return put(x,y,s,`<g opacity="${o.opacity!=null?o.opacity:.85}">`+P('M-62 0C-82 0-84-24-62-26C-60-48-30-52-20-38C-8-60 28-54 28-32C46-42 66-28 58-14C76-12 74 0 60 0Z',lin([c,mix(c,timeOf(o).sky[1],.45)]))+'</g>',{flip:o.flip})};
function rain(o={}){const r=rng(5);let d='';for(let k=0;k<(o.n||60);k++){const x=r()*680-10,y=r()*380;d+=`M${f(x)} ${f(y)}l-6 17`}return P(d,'none',`stroke="#E6EEF4" stroke-width="1.4" stroke-linecap="round" opacity="${o.opacity||.4}"`)}
function rays(x,y,o={}){const n=o.n||5,a0=o.from==null?50:o.from,a1=o.to==null?130:o.to,L=o.len||360,st=(a1-a0)/n;let s='';
  for(let k=0;k<n;k++){const a=(a0+st*(k+.22))*Math.PI/180,b=(a0+st*(k+.78))*Math.PI/180;s+=`M${f(x)} ${f(y)}L${f(x+L*Math.cos(a))} ${f(y+L*Math.sin(a))}L${f(x+L*Math.cos(b))} ${f(y+L*Math.sin(b))}Z`}
  return P(s,def(`y${f(x)},${f(y)},${f(L)}`,id=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(L)}">${stopsOf([['#FFF2BE',1],['#FFF2BE',.7],['#FFF2BE',0]])}</radialGradient>`,'none'),`opacity="${o.opacity||.4}"`)}
const glow=(x,y,r=80,o={})=>{const c=o.color||'#FFE9A8';return C(x,y,r,rad([['#FFFBE8',.95],[c,.55],[c,.18],[c,0]]),`opacity="${o.opacity==null?.9:o.opacity}"`)};
const gleam=(x,y,h=170,o={})=>`<g opacity="${o.opacity==null?1:o.opacity}">`+E(x,y-h*.5,h*.52,h*.72,rad([['#FFF3C2',.75],['#FFE9A8',.3],['#FFE9A8',0]]))+E(x,y-h*.5,h*.22,h*.56,rad([['#FFFFFF',1],['#FFFBE6',.85],['#FFF3C2',.35],['#FFF3C2',0]]))+E(x,y-h*.52,h*.1,h*.42,rad([['#FFFFFF',1],['#FFFFFF',.7],['#FFFFFF',0]]))+'</g>';
function hills(y,o={}){const t=timeOf(o),h=o.h||56,L=o.layers||3,r=rng(o.seed||3);let s='';
  for(let k=0;k<L;k++){const c=t.hills[Math.min(2,3-L+k)],base=y-h*(L-1-k)/L*1.05,p=[];for(let x=-60;x<=700;x+=95)p.push([x+r()*40-20,base-r()*h*.55]);
    s+=P(smooth(p)+'L720 420L-80 420Z',lin([shade(c,.16),c,shade(c,-.06)]))+P(smooth(p),'none',`stroke="${shade(c,.4)}" stroke-width="1.5" opacity=".5"`)}return s}
function ground(y,o={}){const t=timeOf(o),k=o.kind||'grass',r=rng(o.seed||11),b=o.bumps==null?10:o.bumps,p=[];for(let x=-40;x<=680;x+=120)p.push([x,y-r()*b]);
  const col=k==='grass'?t.grass:k==='stone'?[shade(t.stone,.25),shade(t.stone,-.12)]:k==='earth'?[mix(t.sand[0],'#B07A4C',.35),mix(t.sand[1],'#8A5A3A',.4)]:t.sand;
  let s=P(smooth(p)+'L720 420L-80 420Z',lin(col));
  if(k==='grass')for(let i=0;i<(o.tufts==null?16:o.tufts);i++){const yy=y+14+r()*(388-y);s+=tuft(r()*640,yy,.4+(yy-y)/220,o)}
  if(k==='pebbles'||k==='sand')s+=pebbles(y+12,k==='sand'?14:80,r,t);
  if(k==='stone'){let d='';for(let i=0;i<7;i++){const yy=y+8+(400-y)*Math.pow(i/7,1.4);d+=`M0 ${f(yy)}H640`;for(let q=0;q<9;q++){const px=(q+(i%2)*.5)*78,nx=320+(px-320)*1.12;const y2=y+8+(400-y)*Math.pow((i+1)/7,1.4);d+=`M${f(px)} ${f(yy)}L${f(nx)} ${f(y2)}`}}s+=P(d,'none',`stroke="${shade(t.stone,-.4)}" stroke-width="1.2" opacity=".3"`)}
  return s}
function pebbles(y,n,r,t){let s='';const cs=[shade(t.stone,-.18),shade(t.stone,.2),mix(t.stone,'#8C9AA6',.5),mix(t.stone,'#B98A6A',.35)];for(let i=0;i<n;i++){const q=Math.pow(r(),.8),yy=y+q*(392-y),w=2.5+q*8;s+=E(r()*640,yy,w,w*.6,cs[i%4],`opacity=".75"`)}return s}
function lake(y,o={}){const t=timeOf(o),m=o.mood||'calm',b=o.to||402,r=rng(o.seed||4),w=t.water,H=b-y;let s='';
  s+=R(-2,y,644,H,0,lin([w[0],w[1],w[2]]));
  if(m==='calm'){for(let k=0;k<20;k++){const q=Math.pow(r(),1.2),yy=y+5+q*(H-10),L=22+q*70,x=r()*640;s+=P(`M${f(x)} ${f(yy)}q${f(L/4)} ${f(-1.5-q*2)} ${f(L/2)} 0t${f(L/2)} 0`,'none',`stroke="${t.foam}" stroke-width="${f(1+q*1.4)}" stroke-linecap="round" opacity=".42"`)}return s}
  const rows=m==='storm'?6:7,A=m==='storm'?26:9;
  for(let k=0;k<rows;k++){const q=k/rows,yy=y+(m==='storm'?14:8)+q*H*.95,a=A*(.35+q),L=(m==='storm'?118:72)*(.55+q*.8),c=mix(w[1],w[2],q),x0=-L*r();let d=`M${f(x0)} ${f(yy)}`,cr='';
    for(let x=x0;x<660;x+=L){d+=`C${f(x+L*.3)} ${f(yy)} ${f(x+L*.42)} ${f(yy-a)} ${f(x+L*.62)} ${f(yy-a)}C${f(x+L*.72)} ${f(yy-a*.9)} ${f(x+L*.74)} ${f(yy)} ${f(x+L)} ${f(yy)}`;cr+=`M${f(x+L*.36)} ${f(yy-a*.62)}C${f(x+L*.46)} ${f(yy-a*1.02)} ${f(x+L*.6)} ${f(yy-a*1.05)} ${f(x+L*.7)} ${f(yy-a*.72)}`}
    s+=P(d+`L700 ${b}L-200 ${b}Z`,lin([shade(c,m==='storm'?.3:.2),shade(c,-.05),shade(c,-.16)]))+P(cr,'none',`stroke="${t.foam}" stroke-width="${f(1.4+q*(m==='storm'?4:2))}" stroke-linecap="round" opacity=".75"`)}
  return `<g>${s}</g>`}
function shore(y,o={}){const t=timeOf(o),k=o.kind||'sand',sl=o.slope||0,r=rng(o.seed||9),p=[];for(let x=-40;x<=680;x+=120)p.push([x,y-sl*(x/640)+r()*8]);
  const col=k==='grass'?t.grass:t.sand,edge=p.map(a=>[a[0],a[1]-5]);
  let s=P(smooth(edge)+'L720 420L-80 420Z',t.foam,'opacity=".7"')+P(smooth(p)+'L720 420L-80 420Z',lin([shade(col[1],-.06),col[0],col[1]]));
  if(k==='pebbles')s+=pebbles(y+14,90,r,t);else if(k==='sand')s+=pebbles(y+16,10,r,t);else for(let i=0;i<12;i++)s+=tuft(r()*640,y+20+r()*(376-y),.7,o);return s}
function road(pts,o={}){const c=o.color||timeOf(o).road,ctr=[];for(let k=0;k<pts.length-1;k++){const a=pts[k-1]||pts[k],b=pts[k],d=pts[k+1],e=pts[k+2]||d;for(let q=0;q<8;q++){const t=q/8,h=i=>.5*(2*b[i]+(d[i]-a[i])*t+(2*a[i]-5*b[i]+4*d[i]-e[i])*t*t+(3*b[i]-a[i]-3*d[i]+e[i])*t*t*t);ctr.push([h(0),h(1),b[2]+(d[2]-b[2])*t])}}ctr.push(pts[pts.length-1]);
  /* seen low across the land, so a road that runs sideways looks thinner than one that runs away */
  const side=sg=>ctr.map((p,k)=>{const a=ctr[k-1]||p,b=ctr[k+1]||p,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [p[0]-sg*dy/l*p[2]/2,p[1]+sg*dx/l*p[2]*.24]});
  const L=side(1),Rr=side(-1).reverse(),d=smooth(L)+'L'+smooth(Rr).slice(1)+'Z';
  return P(d,shade(c[0],-.22),'opacity=".45" transform="translate(0 2.5)"')+P(d,lin([c[1],c[0]]))+P(smooth(ctr.map(p=>[p[0]+p[2]*.12,p[1]])),'none',`stroke="${shade(c[1],.5)}" stroke-width="2" stroke-dasharray="14 22" opacity=".55" stroke-linecap="round"`)}
function room(o={}){const y=o.floor||280,w=o.color||'#E8CFA4';if(cur&&!cur.time)cur.time='day';
  let s=R(-2,-2,644,y+4,0,rad([shade(w,.35),w,shade(w,-.28)],.5,.45,.75)),d='';const r=rng(6);for(let k=0;k<16;k++){const x=r()*600,yy=20+r()*(y-60);d+=`M${f(x)} ${f(yy)}q14-3 26 0`}
  s+=P(d,'none',`stroke="${shade(w,-.4)}" stroke-width="1.6" opacity=".35" stroke-linecap="round"`)+R(-2,0,644,16,0,'#9A6B42')+[70,210,350,490,620].map(x=>R(x-10,0,20,26,4,lin(['#8A5C38','#A87848']))).join('');
  if(o.window){const [x,yy]=Array.isArray(o.window)?o.window:[500,90];s+=P(`M${x-26} ${yy+64}V${yy+24}a26 26 0 0 1 52 0V${yy+64}Z`,lin(timeOf(o).sky.slice(0,3)),line(4,.8,'#A87848'))}
  if(o.door!=null&&o.door!==false){const x=o.door===true?90:o.door;s+=P(`M${x-38} ${y+2}V${y-122}q38-26 76 0V${y+2}Z`,lin(timeOf(o).sky.slice(0,3)),line(6,.9,'#9A6B42'))}
  s+=R(-2,y,644,404-y,0,lin([shade(w,-.16),shade(w,-.02)]))+P(`M0 ${y}H640`,'none',line(2,.3));if(o.lamp){const [x,yy]=Array.isArray(o.lamp)?o.lamp:[320,120];s+=glow(x,yy,130,{opacity:.6})+lamp(x,yy+8,1)}return s}
const tint=(c='#2A2F66',op=.2)=>R(-2,-2,644,404,0,c,`opacity="${op}"`);

/* ---- plants and stones ---- */
const tuft=(x,y,s=1,o={})=>{const c=shade(timeOf(o).grass[1],-.12);return put(x,y,s,P('M-9 0Q-10-9-14-13M-4 0Q-4-12-6-18M1 0Q2-12 5-17M6 0Q8-8 13-11','none',`stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".7"`),o)};
const flowers=(x,y,s=1,o={})=>{const c=o.color||'#E98A7A',r=rng(o.seed||Math.round(x+y));let q=tuft(0,0,1,o);for(let k=0;k<5;k++){const a=r()*34-17,b=-8-r()*14;q+=C(a,b,3,c)+C(a,b,1.1,'#FFF0B8')}return put(x,y,s,q,o)};
const rock=(x,y,s=1,o={})=>{const c=mix(timeOf(o).stone,'#8D8E94',.35);return put(x,y,s,E(0,0,32,5,INK,'opacity=".16"')+P('M-30 0C-34-14-20-28-4-27C14-30 32-16 30 0Z',lin([shade(c,.3),shade(c,-.18)]),line(1.4,.35)),o)};
function blob(list,c){return list.map(([x,y,r])=>C(x,y,r,shade(c,-.2))).join('')+list.map(([x,y,r])=>C(x-r*.1,y-r*.14,r*.9,rad([shade(c,.34),c,shade(c,-.1)],.38,.3,.75))).join('')}
const bush=(x,y,s=1,o={})=>put(x,y,s,E(0,0,34,5,INK,'opacity=".15"')+blob([[-18,-12,14],[16,-12,15],[0,-20,17]],timeOf(o).leaf),o);
function leaves(n,seed,rx,ry,cy,c){const r=rng(seed);let d='';for(let k=0;k<n;k++){const a=r()*6.28,q=Math.sqrt(r());const x=Math.cos(a)*q*rx,y=cy+Math.sin(a)*q*ry;d+=`M${f(x)} ${f(y)}l${f(5+r()*4)} ${f(-3-r()*3)}`}return P(d,'none',`stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".6"`)}
function olive(x,y,s=1,o={}){const c=mix(o.leaf||timeOf(o).leaf,'#8FA58A',.35);return put(x,y,s,E(0,0,40,6,INK,'opacity=".16"')+P('M-12 0C-8-14-16-24-8-38C-14-48-24-52-28-64L-22-66C-16-56-8-52-2-46C2-56 8-62 18-70L24-66C14-56 10-48 8-38C14-24 6-14 14 0Z',lin(['#8E7458','#6E563F'],'h'),line(1.3,.4))+blob([[-34,-70,20],[34,-72,21],[-14,-88,24],[16,-92,24],[0,-68,20]],c)+leaves(44,8,50,34,-80,shade(c,.45)),o)}
function palm(x,y,s=1,o={}){const c=timeOf(o).leaf;let fr='';[[-64,-116,-34,-150],[-46,-96,-34,-134],[-58,-140,-26,-158],[62,-118,34,-152],[46,-96,32,-134],[54,-144,24,-160],[-14,-172,-8,-160],[24,-170,12,-160]].forEach(([ex,ey,cx,cy],k)=>{const px=2,py=-134;fr+=P(`M${px} ${py}Q${cx} ${cy-6} ${ex} ${ey}Q${cx*.7+px} ${cy+13} ${px} ${py}Z`,k%2?shade(c,.14):shade(c,-.1),line(1,.3))});
  return put(x,y,s,E(0,0,26,5,INK,'opacity=".16"')+P('M-9 0C-4-40-10-90-3-134L7-134C4-90 8-40 9 0Z',lin(['#B08A5C','#84603E'],'h'),line(1.3,.4))+P('M-6-18q7 5 13 0M-6-38q6 5 12 0M-7-58q6 5 12 0M-7-78q6 5 11 0M-6-98q5 4 10 0M-4-116q4 4 9 0','none','stroke="#6E4E32" stroke-width="1.6" opacity=".55"')+fr+C(-4,-130,5,'#A8652F')+C(5,-128,5,'#B9743A')+C(0,-124,5,'#985A2A'),o)}
function fig(x,y,s=1,o={}){const c=timeOf(o).leaf,bk=lin(['#A58A6A','#79603F'],'h');return put(x,y,s,E(0,0,74,9,INK,'opacity=".18"')
  +blob([[-86,-126,34],[88,-130,34],[-48,-164,40],[50,-168,40],[0,-182,38],[0,-140,40]],shade(c,-.08))
  +P('M-34 0C-20-10-18-40-20-62C-34-84-64-90-92-104L-88-114C-58-104-34-100-14-88C-12-112-22-130-32-150L-20-154C-8-134 2-118 4-96C14-88 48-88 104-104L108-94C74-78 38-70 22-58C18-36 22-12 38 0Z',bk,line(1.5,.45))+P('M-8-8C-6-30-10-50-8-66M8-6C6-24 10-40 10-54','none','stroke="#5E472E" stroke-width="2" opacity=".4" stroke-linecap="round"')
  +(o.perch||'')+blob([[-104,-112,24],[108,-116,22],[-70,-140,26],[78,-150,24]],c)+leaves(60,3,112,44,-160,shade(c,.42))+[[-70,-116],[-30,-132],[70,-128],[96,-112],[24,-150]].map(([a,b])=>C(a,b,3.6,'#C98A4B')).join(''),o)}

/* ---- buildings ---- */
const stones=(x,y,w,h,seed,c)=>{const r=rng(seed);let d='';for(let k=0;k<w*h/420;k++){const a=x+4+r()*(w-18),b=y+5+r()*(h-10);d+=`M${f(a)} ${f(b)}q5-2 ${f(6+r()*6)} 0`}return P(d,'none',`stroke="${shade(c,-.45)}" stroke-width="1.5" opacity=".32" stroke-linecap="round"`)};
const arch=(x,y,w,h,fill,a='')=>P(`M${f(x-w/2)} ${f(y)}V${f(y-h+w/2)}A${f(w/2)} ${f(w/2)} 0 0 1 ${f(x+w/2)} ${f(y-h+w/2)}V${f(y)}Z`,fill,a);
function house(x,y,s=1,o={}){const t=timeOf(o),c=o.color||t.stone,win=o.lit?'#FFD879':shade(c,-.62),st=o.stair==null?'right':o.stair;
  let q=E(8,1,100,7,INK,'opacity=".15"');
  q+=P('M-76-98L-60-130H60L76-98Z',lin([shade(c,-.06),shade(c,.14)]),line(1.5,.45));
  if(o.hole)q+=P('M-24-106L-18-122L20-124L27-107L6-103Z','#4A3A38',line(2,.5,'#6B4A30'))+P('M-34-103l9-3M30-104l10 2M-28-125l7 2M24-127l8-1','none','stroke="#9A7448" stroke-width="4" stroke-linecap="round"');
  q+=R(-76,-100,152,100,3,lin([shade(c,.24),c,shade(c,-.12)]),line(1.6,.5))+R(-80,-104,160,11,3,shade(c,.3),line(1.4,.45))+stones(-72,-88,142,84,Math.round(x)+3,c);
  q+=R(-66,-88,8,5,2,'#9A7448')+R(-32,-88,8,5,2,'#9A7448')+R(4,-88,8,5,2,'#9A7448')+R(40,-88,8,5,2,'#9A7448');
  if(o.door!==false){const lt=o.lit;q+=(lt?glow(-20,-26,60,{opacity:.5}):'')+arch(-20,0,36,62,lt?lin(['#FFE9A8','#F2B95C']):lin(['#8A5C38','#6B452A']),line(3,.6,'#7A5232'))+(lt?'':P('M-20-60V-1','none','stroke="#4E311D" stroke-width="1.4" opacity=".6"')+C(-15,-28,1.8,'#E8C77E'))}
  q+=arch(34,-48,18,24,win,line(2.2,.5,'#7A5232'))+(o.front||'');
  if(st){let w='';const n=8;for(let k=0;k<n;k++){const a=76+(n-1-k)*9,h=(k+1)*12.4;w+=R(a,-h,10,h,1,lin([shade(c,.32),shade(c,-.08)]),line(1.1,.35))}q+=st==='left'?`<g transform="scale(-1 1)">${w}</g>`:w}
  return put(x,y,s,q,o)}
function village(x,y,s=1,o={}){const t=timeOf(o),c=o.color||t.stone,r=rng(o.seed||2),n=o.n||9,H=[];for(let k=0;k<n;k++)H.push([r()*170-85,-r()*34,.7+r()*.5]);H.sort((a,b)=>a[1]-b[1]);
  const lit=o.lit==null?t===TIME.dusk||t===TIME.night:o.lit;return put(x,y,s,H.map(([a,b,q],k)=>{const w=30*q,h=24*q,cc=shade(c,k%3===0?.2:k%3===1?0:-.1);return P(`M${f(a-w/2)} ${f(b-h)}l4-6h${f(w-8)}l4 6Z`,shade(cc,.25))+R(a-w/2,b-h,w,h+2,1,lin([shade(cc,.12),shade(cc,-.14)]),line(.8,.35))+arch(a-w*.2,b+1,6*q,12*q,lit?'#FFD879':shade(c,-.55))+R(a+w*.12,b-h*.68,5*q,6*q,1,lit?'#FFD879':shade(c,-.5))}).join(''),o)}
function wall(x,y,w,o={}){const t=timeOf(o),c=o.color||t.stone,h=o.h||60,g=o.gate==null?0:o.gate;let cr='';for(let a=-w/2;a<w/2-5;a+=14)cr+=R(a,-h-7,8.5,9,1,shade(c,.2),line(.8,.3));
  let q=cr+R(-w/2,-h,w,h,1,lin([shade(c,.2),shade(c,-.14)]),line(1.4,.45))+stones(-w/2,-h,w,h,21,c);
  const tw=(a,W,H)=>[0,1,2].map(k=>R(a-W/2+k*(W-7)/2,-H-7,7,9,1,shade(c,.3),line(.8,.35))).join('')+R(a-W/2,-H,W,H,1.5,lin([shade(c,.32),shade(c,-.1)]),line(1.4,.5))+stones(a-W/2,-H,W,H,Math.abs(Math.round(a))+5,c);
  if(o.towers!==false)q+=tw(-w/2,24,h*1.3)+tw(w/2,24,h*1.3);
  if(g!==false){const G=h*.74;q+=tw(g-h*.42,h*.3,h*1.24)+tw(g+h*.42,h*.3,h*1.24)+arch(g,0,h*.5,G,o.shut?'#7A5232':lin(t===TIME.night||t===TIME.dusk?['#FFD98A','#C98A4B']:['#6B5648','#A58A68']),line(2,.55))}
  return put(x,y,1,q,o)}
function temple(x,y,s=1,o={}){const t=timeOf(o),c=mix('#FFF9EA',t.stone,.28),au='#E9BE5A';let q=steps(0,0,164,3,{h:5,color:c});
  q+=R(-66,-84,132,69,1,lin([shade(c,.3),shade(c,-.12)]),line(1.2,.4))+R(-40,-120,80,40,1,lin(['#FFFDF4',shade(c,-.06)]),line(1.2,.4))+R(-44,-124,88,7,1.5,au,line(.9,.4))+R(-70,-90,140,8,1.5,au,line(.9,.4));
  q+=arch(0,-15,24,54,lin(['#7A5A34','#C99A48']),line(2,.6,'#B5862F'))+[-54,-32,32,54].map(a=>column(a,-15,64,{w:9,color:c})).join('');return put(x,y,s,q,o)}
function column(x,y,h=160,o={}){const c=o.color||shade(timeOf(o).stone,.35),w=o.w||26;
  return P(`M${f(x-w*.42)} ${f(y-w*.3)}L${f(x-w*.36)} ${f(y-h+w*.45)}H${f(x+w*.36)}L${f(x+w*.42)} ${f(y-w*.3)}Z`,lin([shade(c,.3),shade(c,.1),shade(c,-.24)],'h'),line(w>14?1.4:.7,.35))
   +(w>14?P(`M${f(x-w*.16)} ${f(y-w*.4)}V${f(y-h+w*.6)}M${f(x+w*.12)} ${f(y-w*.4)}V${f(y-h+w*.6)}`,'none',`stroke="${shade(c,-.35)}" stroke-width="1.4" opacity=".3"`):'')
   +R(x-w*.58,y-w*.32,w*1.16,w*.32,w*.08,shade(c,-.02),line(w>14?1.3:.7,.35))+R(x-w*.6,y-h,w*1.2,w*.26,w*.06,shade(c,.3),line(w>14?1.3:.7,.35))+R(x-w*.48,y-h+w*.26,w*.96,w*.2,w*.08,'#E9C36C',line(w>14?1.1:.6,.3))}
const columns=(x,y,w,h=160,n=4,o={})=>Array.from({length:n},(_,k)=>column(x-w/2+(n===1?w/2:k*w/(n-1)),y,h,o)).join('');
function steps(x,y,w,n=4,o={}){const c=o.color||shade(timeOf(o).stone,.25),h=o.h||12;let q='';for(let k=0;k<n;k++){const ww=w-k*h*2;q+=R(x-ww/2,y-(k+1)*h,ww,h+1,1.5,lin([shade(c,.3),shade(c,-.16)]),line(1.1,.32))}return q}
function city(x,y,s=1,o={}){const t=timeOf(o);let q=P('M-190 6C-150-34-96-60-40-78C0-92 50-88 90-66C140-46 170-20 196 6Z',lin([shade(t.hills[2],.14),t.hills[2]]));
  if(o.temple!==false)q+=village(-88,-34,.9,{seed:4,n:9,time:o.time})+temple(6,-62,.72,o)+village(98,-34,.9,{seed:8,n:8,time:o.time});else q+=village(-70,-36,1,{seed:4,n:10,time:o.time})+village(66,-38,1.05,{seed:9,n:11,time:o.time});
  return put(x,y,s,q+wall(0,2,300,{h:36,gate:0,time:o.time}),o)}
function tomb(x,y,s=1,o={}){const t=timeOf(o),c=mix(t.stone,'#A79C90',.4);let q=E(0,2,150,9,INK,'opacity=".15"')
  +P('M-140 2C-146-46-120-96-84-118C-54-156-6-176 34-168C82-164 112-126 122-90C138-60 142-24 138 2Z',lin([shade(c,.3),c,shade(c,-.2)]),line(1.6,.4))+P('M-108-70q22-22 44-24M52-146q26 8 34 28M96-70q14 14 16 32M-60-128q18-14 34-16','none',`stroke="${shade(c,-.4)}" stroke-width="2.4" opacity=".3" stroke-linecap="round"`)
  +R(-52,-104,104,104,8,lin([shade(c,.36),shade(c,.05)]),line(1.4,.4))+arch(0,0,62,82,o.open&&o.light?rad(['#FFFDF0','#FFE9A8','#E8B45C'],.5,.6,.7):lin(['#4A4450','#2E2C3C']),line(2.4,.5))+(o.open&&o.light?glow(0,-36,96,{opacity:.75}):'')
  +P('M-70 0H124','none',`stroke="${shade(c,-.3)}" stroke-width="7" opacity=".4" stroke-linecap="round"`);
  const sx=o.open?78:0;q+=C(sx,-40,42,rad([shade(c,.42),shade(c,.1),shade(c,-.22)],.38,.32,.75),line(1.8,.5))+C(sx,-40,31,'none',`stroke="${shade(c,-.35)}" stroke-width="1.8" opacity=".35"`);
  return put(x,y,s,q+bush(-128,4,.7,o)+tuft(130,4,1,o),o)}

/* ---- people: always from behind (see THE PEOPLE RULE) ---- */
const ROBES=['#B5653A','#5F7FA8','#C99A3E','#7D8F56','#A8566A','#8A6A9E','#4F8C8A','#96694A'];
const SKIN='#C98F66';
function person(x,y,s=1,o={}){
  const robe=o.robe||'#B5653A',hair=o.hair||'#4B362B',skin=o.skin||SKIN,cv=o.cover||'none',cc=o.coverColor||'#E9DDC4',pose=o.pose||'stand',ch=o.child;
  const low=pose==='sit'||pose==='kneel',mv=pose==='walk'||pose==='run',run=pose==='run';
  const top=low?-74:-118,sw=ch?18:22,hr=ch?16.5:14.5,hy=top-hr*.92,hw=low?(pose==='sit'?43:31):27;   /* shoulder height, half widths, head */
  const cl=lin([shade(robe,.2),robe,shade(robe,-.22)],'h'),dk=shade(robe,-.32),ol=line(1.7,.55);
  let q=E(0,0,hw+9,6,INK,'opacity=".18"'),back='',front='';
  /* feet: heels only */
  if(!low){if(mv){const k=run?1.5:1;q+=E(-12*k,-6*k,6,8,skin,line(1,.4)+` transform="rotate(${18*k} -12 -6)"`)+E(12,-2,8,4.5,skin,line(1,.4))}else q+=E(-10,-1.5,8,4.5,skin,line(1,.4))+E(10,-1.5,8,4.5,skin,line(1,.4))}
  else if(pose==='kneel')q+=E(-12,-1,9,5,skin,line(1,.4))+E(12,-1,9,5,skin,line(1,.4));
  /* the robe */
  const lean=run?7:mv?3:0;
  const body=low?`M${-sw} ${top+8}Q${-sw+2} ${top-3} -7 ${top-4}H7Q${sw-2} ${top-3} ${sw} ${top+8}C${sw+5} ${top+34} ${hw} -34 ${hw} -8Q${hw} 0 ${hw-10} 0H${-hw+10}Q${-hw} 0 ${-hw} -8C${-hw} -34 ${-sw-5} ${top+34} ${-sw} ${top+8}Z`
   :`M${-sw} ${top+9}Q${-sw+2} ${top-3} -7 ${top-4}H7Q${sw-2} ${top-3} ${sw} ${top+9}C${sw+2} -84 ${sw} -66 ${sw+1} -56C${sw+4} -36 ${hw+(mv?3:0)} -20 ${hw+(mv?4:0)} -7Q${hw*.5} -1 0 -4Q${-hw*.5} -1 ${-hw-(run?8:0)} -7C${-hw} -22 ${-sw-4} -36 ${-sw-1} -56C${-sw} -66 ${-sw-2} -84 ${-sw} ${top+9}Z`;
  const waist=low?-30:-64;
  let tor=P(body,cl,ol)+P(low?`M-14 -6Q-12 ${waist+4} -8 ${waist}M12 -6Q12 ${waist+6} 8 ${waist}`:`M-13 -8Q-11 -34 -9 -56M2 -8Q3 -32 1 -56M14 -9Q14 -32 10 -56`,'none',`stroke="${dk}" stroke-width="2" opacity=".42" stroke-linecap="round"`);
  tor+=P(`M${-sw-(low?5:.5)} ${waist}Q0 ${waist+6} ${sw+(low?5:.5)} ${waist}`,'none',`stroke="${o.sash||shade(robe,-.42)}" stroke-width="6" stroke-linecap="butt"`);
  if(o.mantle)tor+=P(`M${-sw-3} ${top+12}Q${-sw+1} ${top-5} -7 ${top-6}H7Q${sw-1} ${top-5} ${sw+3} ${top+12}L${sw+5} ${low?-22:-42}Q0 ${low?-10:-26} ${-sw-5} ${low?-22:-42}Z`,lin([shade(o.mantle,.2),o.mantle,shade(o.mantle,-.2)],'h'),ol)+P(`M-9 ${top+8}L-11 ${low?-22:-40}M8 ${top+8}L10 ${low?-22:-40}`,'none',`stroke="${shade(o.mantle,-.35)}" stroke-width="1.8" opacity=".4" stroke-linecap="round"`);
  /* arms: a sleeve and the back of a hand */
  const sl=shade(o.mantle||robe,.04),ink=mix(sl,INK,.55),sy=top+11;
  const arm=(sg,ex,ey,mx,my)=>{const a=`M${sg*(sw-4)} ${sy}Q${mx} ${my} ${ex} ${ey}`,hx=ex+(ex-mx)*.16,hyy=ey+(ey-my)*.16;return C(hx,hyy,5,skin,line(1,.4))+P(a,'none',`stroke="${ink}" stroke-width="16" stroke-linecap="round"`)+P(a,'none',`stroke="${sl}" stroke-width="13" stroke-linecap="round"`)};
  const dn=sg=>low?arm(sg,sg*(sw+9),top+44,sg*(sw+9),top+24):arm(sg,sg*(sw+6),top+50,sg*(sw+7),top+26);
  const up=sg=>arm(sg,sg*(sw+13),top-32,sg*(sw+15),top-2),fw=sg=>mv?arm(sg,sg*(sw+10),top+38,sg*(sw+11),top+22):dn(sg);
  let L=fw(-1),Rr=fw(1);const am=o.arms||'down';
  if(am==='up'){L=up(-1);Rr=up(1)}else if(am==='out'){L=arm(-1,-sw-32,top+10,-sw-12,top+16);Rr=arm(1,sw+32,top+10,sw+12,top+16)}else if(am==='wave')Rr=up(1);else if(am==='point')Rr=arm(1,sw+34,top-2,sw+14,top+12);else if(am==='front'){L=arm(-1,-sw-1,top+30,-sw-6,top+22);Rr=arm(1,sw+1,top+30,sw+6,top+22);L=L.replace(/^<circle[^>]*>/,'');Rr=Rr.replace(/^<circle[^>]*>/,'')}
  /* things carried */
  const ca=o.carry;
  if(ca==='staff'){front+=P(`M${sw+13} 0L${sw+11} ${top-34}q-1-9-9-6`,'none','stroke="#7A5232" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"');Rr=arm(1,sw+10,top+30,sw+12,top+26)+C(sw+12,top+33,5,skin,line(1,.4))}
  if(ca==='bundle')front+=P(`M${-sw+2} ${top+14}C${-sw-10} ${top+40} -14 ${top+58} 2 ${top+58}C22 ${top+58} ${sw+6} ${top+40} ${sw-4} ${top+16}C8 ${top+4} -8 ${top+4} ${-sw+2} ${top+14}Z`,lin([shade('#D9B98A',.2),'#C29A66']),ol)+P(`M-14 ${top+9}Q0 ${top+34} 14 ${top+9}M-19 ${top+38}Q0 ${top+30} 21 ${top+36}`,'none','stroke="#7A5232" stroke-width="2.4" opacity=".7"');
  if(ca==='basket'){front+=basket(sw+18,top+72,.62,{fill:o.fill||'bread',shadow:false});Rr=arm(1,sw+14,top+42,sw+12,top+24)}
  if(ca==='jar'){back+=jar(sw-1,top-1,.62,{shadow:false});Rr=arm(1,sw+9,top-24,sw+18,top+2)}
  if(ca==='net')front+=`<g transform="translate(${sw-2} ${top+38})">`+P('M-16-34C-26-10-20 26-4 34C12 32 18 4 10-34Z','#B9A27A',line(1.4,.5))+P('M-16-22L8 24M-18-4L-2 30M-6-32L14 6M10-26L-18 14M12-6L-10 28','none','stroke="#6E5A3C" stroke-width="1.3" opacity=".7"')+'</g>';
  if(ca==='mat')front+=`<g transform="translate(${sw+2} ${top+20}) rotate(-24)">`+R(-9,-34,18,70,8,lin(['#E2C48E','#B98F58'],'h'),line(1.5,.5))+P('M-9-18H9M-9 20H9','none','stroke="#7A5232" stroke-width="3"')+'</g>';
  if(ca==='child')front+=put(-2,top+58,.42,person(0,0,1,{child:true,pose:'sit',robe:o.childRobe||'#5F9FB0',arms:'front'}),{});
  /* the back of the head */
  let hd='';
  if(cv==='scarf')hd=P(`M0 ${hy-hr-3}C${-hr-5} ${hy-hr-3} ${-hr-5} ${hy+4} ${-hr-3} ${hy+10}C${-hr-7} ${top+16} ${-sw+1} ${top+30} ${-sw+5} ${top+38}Q0 ${top+48} ${sw-5} ${top+38}C${sw-1} ${top+30} ${hr+7} ${top+16} ${hr+3} ${hy+10}C${hr+5} ${hy+4} ${hr+5} ${hy-hr-3} 0 ${hy-hr-3}Z`,lin([shade(cc,.24),cc,shade(cc,-.16)],'h'),ol)+P(`M-7 ${hy+8}Q-10 ${top+18} -8 ${top+36}M6 ${hy+8}Q10 ${top+18} 8 ${top+36}`,'none',`stroke="${shade(cc,-.4)}" stroke-width="1.7" opacity=".38" stroke-linecap="round"`);
  else{hd=R(-5,hy+hr*.5,10,hr*.9,3,shade(skin,-.12))+C(-hr+.5,hy+2,3.4,skin,line(1,.4))+C(hr-.5,hy+2,3.4,skin,line(1,.4))
    +P(`M0 ${hy-hr-1.5}C${-hr-3} ${hy-hr-1.5} ${-hr-2} ${hy+3} ${-hr+1} ${hy+hr*.62}Q${-hr*.4} ${hy+hr+3.5} 0 ${hy+hr+2.5}Q${hr*.4} ${hy+hr+3.5} ${hr-1} ${hy+hr*.62}C${hr+2} ${hy+3} ${hr+3} ${hy-hr-1.5} 0 ${hy-hr-1.5}Z`,rad([shade(hair,.22),hair],.4,.3,.75),ol)
    +P(`M-6 ${hy-5}Q-8 ${hy+5} -5 ${hy+hr-2}M5 ${hy-6}Q8 ${hy+4} 5 ${hy+hr-2}`,'none',`stroke="${shade(hair,.35)}" stroke-width="1.4" opacity=".4" stroke-linecap="round"`);
    if(cv==='turban')hd+=P(`M${-hr-2.5} ${hy+2}C${-hr-5} ${hy-hr-9} ${hr+5} ${hy-hr-9} ${hr+2.5} ${hy+2}Q0 ${hy+8} ${-hr-2.5} ${hy+2}Z`,lin([shade(cc,.28),cc,shade(cc,-.14)],'h'),ol)+P(`M${-hr} ${hy-5}Q0 ${hy+3} ${hr+1} ${hy-7}M${-hr+4} ${hy-hr+1}Q3 ${hy-7} ${hr-1} ${hy-hr+3}M4 ${hy+4}q5 9 3 16`,'none',`stroke="${shade(cc,-.4)}" stroke-width="1.7" opacity=".5" stroke-linecap="round"`)}
  const upper=back+(ca==='jar'||am==='up'||am==='wave'||am==='point'||am==='out'?L+Rr+tor:tor+L+Rr)+front+hd;
  q+=lean?`<g transform="rotate(${lean})">${upper}</g>`:upper;
  return put(x,y,ch?s*.94:s,q,o)}
/* Jesus: one plain figure, from behind only. The robe colour is fixed and nothing about a face can be asked for. */
const jesus=(x,y,s=1,o={})=>person(x,y,s,{robe:'#F1E4C6',sash:'#C9AE7C',hair:'#5A3F2C',cover:'none',pose:o.pose,arms:o.arms,child:o.child,flip:o.flip,tilt:o.tilt});
function crowd(x,y,w,o={}){const n=o.n||14,rows=o.rows||2,s=o.s||.55,r=rng(o.seed||5),per=Math.ceil(n/rows);let q='';
  for(let k=rows-1;k>=0;k--){const sc=s*(1-k*.09),yy=y-k*30*s*(o.pose==='sit'?1:.8)-0;for(let i=0;i<per;i++){const xx=x-w/2+(i+.5+(k%2?.45:0)-(k%2?.22:0))*w/per+(r()-.5)*w/per*.35,u=r(),c=ROBES[Math.floor(r()*ROBES.length)],kid=r()<.16;
    q+=person(xx,yy+r()*4,kid?sc*.72:sc*(.94+r()*.12),{robe:c,cover:u<.36?'scarf':u<.68?'turban':'none',coverColor:['#E9DDC4','#C9D6DE','#D9A982','#B9C49A','#8FA6BF'][Math.floor(r()*5)],hair:['#4B362B','#2F2723','#6B4A33','#8A8078'][Math.floor(r()*4)],mantle:r()<.35?shade(c,-.25):null,child:kid,pose:o.pose,arms:o.arms==='up'&&r()<.3?'wave':o.arms})}}return q}

/* ---- things ---- */
const sh=(o,rx,ry=5)=>o.shadow===false?'':E(0,0,rx,ry,INK,'opacity=".17"');
const loaf=(x,y,s=1,o={})=>put(x,y,s,sh(o,20,4)+P('M-20-3C-22-17-8-20 0-20C10-20 22-16 20-3Q0 3-20-3Z',lin(['#F2C983','#C98A45']),line(1.4,.5,'#7A4A22'))+P('M-9-17q3 5 1 9M1-18q3 5 1 9M10-16q2 4 0 8','none','stroke="#FBE7BC" stroke-width="2.2" stroke-linecap="round" opacity=".85"'),o);
const fish=(x,y,s=1,o={})=>{const c=o.color||'#8FB3C4';return put(x,y,s,P('M15-8L27-16Q24-8 27 0Z',shade(c,-.12),line(1.2,.5))+P('M-24-8C-16-19 6-19 17-8C6 3-16 3-24-8Z',lin([shade(c,-.12),shade(c,.5)]),line(1.3,.5))+P('M-13-14Q-9-8-13-2M-3-14q3 5 0 11M4-12q3 4 0 8','none',`stroke="${shade(c,-.4)}" stroke-width="1.3" opacity=".6"`)+C(-17,-9,1.5,INK),o)};
function basket(x,y,s=1,o={}){const fl=o.fill||'bread';let q=sh(o,32),b=o.lines||'';
  if(fl!=='empty'){if(fl!=='fish')q+=loaf(-13,-24,.72,{shadow:false})+loaf(12,-24,.72,{shadow:false})+loaf(0,-29,.76,{shadow:false});if(fl!=='bread')q+=fish(-8,-25,.72,{tilt:-38})+fish(12,-25,.72,{tilt:-62,flip:true})}
  else q+=E(0,-29,29,6,'#6B4A2E');
  for(let k=0;k<3;k++)b+=`M${-26+k*2} ${-22+k*8}Q0 ${-15+k*8} ${26-k*2} ${-22+k*8}`;for(let k=-3;k<=3;k++)b+=`M${k*8} ${-25+Math.abs(k)*-1}L${k*6.4} -1`;
  return put(x,y,s,q+P('M-30-29Q0-20 30-29L23-3Q0 4-23-3Z',lin(['#D9A866','#A87440']),line(1.6,.55,'#6B4426'))+P(b,'none','stroke="#7E5230" stroke-width="1.5" opacity=".55"')+P('M-30-29Q0-20 30-29','none','stroke="#E9C48A" stroke-width="4.5" stroke-linecap="round"'),o)}
function net(x,y,s=1,o={}){return put(x,y,s,sh(o,46)+P('M-46 0C-44-20-22-32-2-30C24-32 44-18 46 0Q0 7-46 0Z','#C2AE88',line(1.5,.5))+(o.fish?fish(-18,-12,.7,{tilt:-14})+fish(14,-10,.7,{tilt:12,flip:true})+fish(0,-2,.66):'')+P('M-40-10L-14 3M-32-20L12 4M-18-28L34 2M0-30L44-8M40-12L14 3M32-22L-12 4M18-28L-34 2M0-30L-44-6','none','stroke="#6E5A3C" stroke-width="1.4" opacity=".7"')+[-44,-24,0,24,44].map(a=>C(a,1,3,'#A8652F')).join(''),o)}
const jar=(x,y,s=1,o={})=>put(x,y,s,sh(o,18)+P('M-9-52C-9-46-24-40-23-22C-22-6-12 0 0 0C12 0 22-6 23-22C24-40 9-46 9-52Z',lin(['#D98E5C','#B5653A','#8E4A2A'],'h'),line(1.6,.5))+R(-12,-59,24,8,3.5,'#C87A4A',line(1.4,.5))+P('M-22-28Q0-20 22-28','none','stroke="#F0C79A" stroke-width="3" opacity=".7"'),o);
function fire(x,y,s=1,o={}){let q=C(0,-14,86,rad([['#FFD27A',.75],['#FF9F4A',.25],['#FF9F4A',0]]))+sh(o,46,7);[-36,-24,-10,6,20,34].forEach((a,k)=>q+=E(a,-3-(k%2)*2,9,6.5,k%2?'#A39C94':'#8C8680',line(1.2,.4)));
  q+=E(0,-9,31,8,'#4A3236')+[-20,-9,3,13,22].map((a,k)=>E(a,-10-(k%2)*3,7,4.5,rad(['#FFC45A','#E8602A','#8A3324']))).join('');
  if(o.food)q+=P('M-34-19H34','none','stroke="#6B4A2E" stroke-width="3" stroke-linecap="round"')+fish(-14,-17,.72,{color:'#C9A67A'})+fish(17,-17,.68,{color:'#C9A67A'})+loaf(38,2,.7,{shadow:false})+loaf(-40,3,.66,{shadow:false});
  else q+=P('M-18-11C-22-26-10-30-10-44C0-34 0-28 4-22C8-28 8-34 7-40C18-30 22-22 17-11Z',lin(['#FFD766','#FF8A3A']),'opacity=".92"')+P('M-8-11C-10-20-3-23-2-31C5-24 9-18 6-11Z','#FFF2B4');
  return put(x,y,s,q,o)}
function mat(x,y,s=1,o={}){if(o.rolled)return put(x,y,s,sh(o,36)+R(-36,-19,72,19,9,lin(['#E8CB96','#B98F58']),line(1.6,.5))+C(-29,-9.5,7,'none','stroke="#8A6238" stroke-width="1.8"')+P('M-8-19V0M16-19V0','none','stroke="#7A5232" stroke-width="3"'),o);
  const L=o.ropes||0;let q=L?'':E(0,1,82,8,INK,'opacity=".15"');if(L)q+=P(`M-50-20L-44 ${-L}M58-20L52 ${-L}`,'none','stroke="#9A7A4C" stroke-width="3"');
  q+=P('M-76 0L-52-21H62L76 0Q0 6-76 0Z',lin(['#EBD09C','#C49A60']),line(1.6,.5))+P('M-60-4L-42-19M-36-3L-24-20M-10-2L-4-20M16-2L16-20M42-2L36-20M62-3L54-19','none','stroke="#8A6238" stroke-width="1.4" opacity=".45"');
  if(o.person){const b=o.blanket||'#7E9BB8';q+=C(-48,-19,11.5,rad(['#6B4E3C','#4B362B'],.4,.3,.75),line(1.4,.5))+P('M-40-8C-42-26-24-31-8-30C16-32 48-27 58-20C66-15 64-6 56-5Q8 1-40-8Z',lin([shade(b,.32),b,shade(b,-.2)]),line(1.6,.5))+P('M-14-28Q-10-16-16-6M14-29Q20-16 14-4M40-25Q44-14 40-5','none',`stroke="${shade(b,-.4)}" stroke-width="1.8" opacity=".4" stroke-linecap="round"`)}
  if(L)q+=P(`M-70-1L-60 ${-L}M72-1L64 ${-L}`,'none','stroke="#B9935C" stroke-width="3.6"');return put(x,y,s,q,o)}
const scroll=(x,y,s=1,o={})=>{const rod=a=>R(a-6,-30,12,30,4,lin(['#FFF7E0','#E0C48E'],'h'),line(1.4,.5))+R(a-2.5,-36,5,7,2,'#8A5C38')+R(a-2.5,0,5,6,2,'#8A5C38');return put(x,y,s,o.closed?R(-26,-14,52,14,7,lin(['#FFF7E0','#DDBF88']),line(1.4,.5))+R(-33,-10,8,6,2,'#8A5C38')+R(25,-10,8,6,2,'#8A5C38')+R(-4,-14.5,8,15,1,'#B5463A'):R(-28,-28,56,26,1,lin(['#FFFBEC','#F2E2B8']),line(1.3,.45))+P('M-18-22H18M-18-17H14M-18-12H18M-18-7H8','none','stroke="#A98C5C" stroke-width="1.5" opacity=".45" stroke-linecap="round"')+rod(-30)+rod(30),o)};
const coins=(x,y,s=1,o={})=>put(x,y,s,[[-10,0],[8,1],[-1,-5],[17,-1]].map(([a,b])=>E(a,b-2,8,4.4,lin(['#FFE79A','#D9A23A']),line(1.1,.5,'#8A5C1E'))).join(''),o);
const moneybag=(x,y,s=1,o={})=>put(x,y,s,sh(o,17)+P('M-6-29C-24-18-22 0-10 0H10C22 0 24-18 6-29Z',lin(['#B98656','#8A5C38'],'h'),line(1.6,.5))+P('M-10-40L-6-29H6L11-39Q5-35 1-39Q-4-35-10-40Z','#A87448',line(1.4,.5))+P('M-8-29H8','none','stroke="#E9C36C" stroke-width="3.4" stroke-linecap="round"')+P('M-9-20q-4 7-1 13','none','stroke="#E2B88C" stroke-width="2.4" stroke-linecap="round" opacity=".6"'),o);
const lamp=(x,y,s=1,o={})=>put(x,y,s,(o.stand?R(-2.5,-1,5,62,2,'#8A5C38')+E(0,61,14,4,'#7A5232'):'')+C(13,-18,34,rad([['#FFE9A8',.85],['#FFD27A',.25],['#FFD27A',0]]))+P('M-13-5C-13-12 6-13 13-11Q15-5 7-1Q-9 2-13-5Z',lin(['#D99A66','#A5633A']),line(1.3,.5))+P('M12-11C7-17 13-20 13-27C19-20 19-15 15-11Z',lin(['#FFF2B4','#FFA63E'])),o);
const table=(x,y,s=1,o={})=>put(x,y,s,E(0,1,94,8,INK,'opacity=".17"')+R(-70,-30,12,30,3,'#7A5232',line(1.2,.45))+R(58,-30,12,30,3,'#7A5232',line(1.2,.45))+P('M-86-30L-70-46H70L86-30Z',lin(['#C99A66','#B07E4C']),line(1.5,.5))+R(-86,-31,172,9,2.5,lin(['#A87448','#87593A']),line(1.5,.5))+`<g transform="translate(0 -34)">${o.food||''}</g>`,o);
const cloths=(x,y,s=1,o={})=>put(x,y,s,P('M-40 0C-42-10-20-14 0-12C22-15 42-9 40 0Q0 5-40 0Z',lin(['#FFFEF8','#DDD6C6']),line(1.4,.4))+P('M-30-11C-30-20-8-22 4-20C20-22 32-18 30-11Q0-7-30-11Z',lin(['#FFFFFF','#E6DFCF']),line(1.4,.4))+P('M-22-5Q0-1 24-5M-16-15Q4-12 20-15','none','stroke="#A9A08C" stroke-width="1.4" opacity=".5"'),o);
function boat(x,y,s=1,o={}){const w=lin(['#C98F58','#9A633A','#74482B']);let q=E(0,7,112,8,INK,'opacity=".18"'),u='';
  if(o.sail!==false){u+=R(-3.5,-172,7,150,3,lin(['#B98656','#7E5230'],'h'),line(1.2,.45));
    if(o.sail==='down')u+=P('M-66-150Q0-164 66-150Q40-138 0-140Q-40-138-66-150Z',lin(['#FFF9E6','#DCC79C']),line(1.5,.5))+P('M-70-152Q0-166 70-152','none','stroke="#8A5C38" stroke-width="4.5" stroke-linecap="round"');
    else u+=P('M-66-160Q0-172 66-160C82-128 80-92 62-60Q0-44-62-60C-52-92-54-128-66-160Z',lin(['#FFFBEA','#F0DFB6','#DCC394'],'h'),line(1.7,.5))+P('M-22-165C-10-130-12-92-20-54M24-165C36-130 34-92 22-54','none','stroke="#C2A874" stroke-width="2" opacity=".55"')+P('M-70-160Q0-173 70-160','none','stroke="#8A5C38" stroke-width="4.5" stroke-linecap="round"');
    u+=P('M2-170L98-38M-2-170L-96-36','none','stroke="#7A5232" stroke-width="1.5" opacity=".7"')}
  u+=o.crew||'';
  u+=P('M-112-46C-96-30-60-24 0-24C60-24 94-32 112-52C112-22 92 8 62 10H-60C-90 8-110-18-112-46Z',w,line(1.9,.6))+P('M-108-30C-86-14-50-10 0-10C52-10 86-16 107-34M-98-14C-78 0-44 2 0 2C46 2 78-2 98-16','none','stroke="#5E3A22" stroke-width="1.7" opacity=".5"')+P('M-112-46C-96-30-60-24 0-24C60-24 94-32 112-52','none','stroke="#E2B880" stroke-width="5" stroke-linecap="round"');
  if(o.oars)u+=P('M-40-34L-78 14M34-34L70 14','none','stroke="#B98656" stroke-width="4.5" stroke-linecap="round"');
  if(o.net){const n=P('M-26-30C-34-8-40 18-26 34C-8 44 22 42 32 30C40 12 32-10 26-30Z',o.catch?'#B7C6C0':'#C2AE88',line(1.4,.45)+' fill-opacity=".72"')+(o.catch?fish(-10,2,.6,{tilt:-20})+fish(12,8,.6,{tilt:14,flip:true})+fish(-8,20,.6,{tilt:8})+fish(14,28,.6,{tilt:-10})+fish(4,-8,.55):'')+P('M-30-14L24 38M-34 6L4 40M-20-30L34 20M4-30L36 2M28-20L-26 32M34-2L-6 40M10-30L-36 14M-10-30L-36-4','none','stroke="#6E5A3C" stroke-width="1.3" opacity=".7"')+[-26,-9,9,26].map(a=>C(a,-29,3.2,'#A8652F')).join('');u+=`<g transform="translate(${o.net==='left'?-66:66} ${o.net==='left'?0:-2})">${n}</g>`}
  /* water laps over the bottom of the hull */
  const t=timeOf(o);return put(x,y,s,q+(o.tilt?`<g transform="rotate(${o.tilt})">${u}</g>`:u)+(o.dry?'':P('M-104 8Q-80 0-54 8T-4 8T46 8T100 8Q84 18 0 18T-104 8Z',t.water[1],'opacity=".85"')+P('M-104 8Q-80 0-54 8T-4 8T46 8T100 8','none',`stroke="${t.foam}" stroke-width="2.4" stroke-linecap="round" opacity=".8"`)),{flip:o.flip,opacity:o.opacity})}

/* ---- scenes ---- */
const calm=()=>sky('day')+sun(520,80)+cloud(150,90,1)+cloud(380,60,.7)+hills(250)+ground(300)+olive(110,330,.8);
function scene(name,fn){SC[name]=fn}
function draw(name,wash=0){const prev=cur;let b,me;const run=fn=>{me=cur={k:'ra'+(++N)+'-',n:0,map:{},defs:'',time:null};return String(fn())};
  try{const fn=Object.prototype.hasOwnProperty.call(SC,name)?SC[name]:null;if(!fn)(A.unknown=A.unknown||[]).push(String(name));b=run(fn||calm)}
  catch(e){(A.errors=A.errors||[]).push(name+': '+e.message);b=run(calm)}finally{cur=prev}
  const w=Math.max(0,Math.min(1,+wash||0));
  return `<g class="road-art" data-scene="${String(name).replace(/[^\w /-]/g,'')}" clip-path="url(#${me.k}c)"><defs><clipPath id="${me.k}c"><rect width="640" height="400"/></clipPath>${me.defs}</defs>${b}</g>`+(w?`<rect width="640" height="400" fill="#FFFDF6" opacity="${w}"/>`:'')}

const A=window.RoadArt={draw,scene,has:n=>Object.prototype.hasOwnProperty.call(SC,n),names:()=>Object.keys(SC),INK,ROBES,TIME,P,C,E,R,line,put,smooth,shade,mix,rng,lin,rad,
 sky,sun,moon,stars,cloud,rain,rays,glow,gleam,hills,ground,lake,shore,road,room,tint,tuft,flowers,rock,bush,olive,palm,fig,
 house,village,wall,temple,column,columns,steps,city,tomb,person,jesus,crowd,
 loaf,fish,basket,net,jar,fire,mat,scroll,coins,moneybag,lamp,table,cloths,boat};
})();
