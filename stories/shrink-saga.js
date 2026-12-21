/* The Shrink-Ship Saga: Inside Wala. Shared by the series page (stories/shrink.html) and the five episode decks
   (stories/shrink-1.html to shrink-5.html): the episode list, the Microbe Passport cards, the Mission Log clues, and
   who has finished which episode.
   Progress is kept on this device, per child, in localStorage 'denShrink:<denUser or guest>' = {done:{<episode>:<time>}}.
   An episode is finished when its last page is reached. Episode n opens when episode n-1 is finished; a finished
   episode never locks. The Star Bank is a second witness: its "finished the story" bonus for an episode (all the
   questions answered, synced between devices by stars.js) also counts as finished. */
(function(){
const EPS=[
 {n:1,title:'Shrink Day',blurb:'Into the mouth, and down!',
  clue:'Six slices of kaya toast. Lots of sugar. White bread.',
  next:'To be continued… Episode 2: The Acid Lake',
  card:{id:'mutans',name:'Streptococcus mutans',label:'<i>Streptococcus mutans</i>',say:'strep-toe-KOK-us MEW-tanz',
   shape:'tiny balls joined in chains, like beads on a string',
   home:'on teeth, in the sticky layer called plaque',
   job:'eats sugar and makes acid. The acid can make holes in teeth.',
   dyk:'Brushing twice a day with fluoride toothpaste sweeps most of the plaque away.'}},
 {n:2,title:'The Acid Lake',blurb:'Splosh! Why does the stomach not hurt itself?',
  clue:'The stomach is very full, but it is working well.',
  next:'To be continued… Episode 3: The Finger Forest',
  card:{id:'lacto',name:'Lactobacillus',label:'<i>Lactobacillus</i>',say:'lak-toe-ba-SILL-us',
   shape:'a rod, like a tiny sausage',
   home:'yoghurt and cultured milk drinks, and in our mouths and guts',
   job:'turns the sugar in milk into a gentle acid. That is what makes yoghurt thick and sour.',
   dyk:'It can stand acid better than most bacteria, so some of them get through the stomach alive.'}},
 {n:3,title:'The Finger Forest',blurb:'Millions of tiny fingers. What are they for?',
  clue:'Too much sugar at once. Some gets past the Finger Forest. Hardly any fibre.',
  next:'To be continued… Episode 4: The Friendly City',
  card:{id:'phage',name:'Bacteriophage',label:'Bacteriophage (“phage”)',say:'bak-TEER-ee-oh-fayj',
   shape:'a head like a gem, a tail, and thin legs, like a tiny moon lander',
   home:'anywhere bacteria live. There are billions in the gut.',
   job:'it is a virus that infects only bacteria. Phages help to keep the numbers of bacteria in check.',
   dyk:'A phage is not a bacterium. It is much smaller, and it cannot infect our own cells.'}},
 {n:4,title:'The Friendly City',blurb:'Who lives at the end of the tunnel?',
  clue:'The fibre-eaters in the Friendly City are hungry.',
  next:'To be continued… Episode 5: The Sugar Riot',
  card:{id:'bacto',name:'Bacteroides',label:'<i>Bacteroides</i>',say:'bak-ter-OY-deez',
   shape:'a plump rod',
   home:'the large intestine, where there is hardly any oxygen',
   job:'breaks down fibre that we cannot digest, and makes tiny parcels of food for the gut wall',
   dyk:'Bacteroides lives without oxygen. Most gut bacteria do.'}},
 {n:5,title:'The Sugar Riot',blurb:'Bubbles everywhere. The case is solved.',
  clue:'SOLVED. Spare sugar reached the city, the bacteria feasted, and they made lots of gas.',
  next:'End of Part One. The Shrink-Ship Saga will return in… The Red River.',
  card:{id:'coli',name:'Escherichia coli',label:'<i>Escherichia coli</i> (“E. coli”)',say:'esh-er-IK-ee-a KOH-lye',
   shape:'a rod with long whippy tails for swimming',
   home:'the large intestine',
   job:'a quiet neighbour most of the time. When it feasts on sugar, it makes gas.',
   dyk:'Most kinds of E. coli are harmless. A few kinds can make people ill, which is one reason we wash our hands and cook food well.'}}];
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const user=()=>ls.get('denUser')||'guest';
const KEY=u=>'denShrink:'+u;
function load(u=user()){let o=null;try{o=JSON.parse(ls.get(KEY(u)))}catch(e){}if(!o||typeof o!=='object')o={};if(!o.done||typeof o.done!=='object')o.done={};return o}
function banked(n,u){try{const D=window.DenStars;if(!D||!D.USERS[u])return false;const b=D.book(u),k='bonus:stories/shrink-'+n+'.html:story';
  return b.log.some(e=>e.key===k)||!!(b.srv&&b.srv.bonuses&&b.srv.bonuses.includes(k))}catch(e){return false}}
const done=(n,u=user())=>!!load(u).done[n]||banked(n,u);
const open=(n,u=user())=>n<=1||done(n,u)||done(n-1,u);
function finish(n,u=user()){const o=load(u);if(!o.done[n]){o.done[n]=Date.now();ls.set(KEY(u),JSON.stringify(o))}}
/* the back of a Passport card, the same on the series page and at the end of an episode */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const cardBack=c=>`<b class="pc-name">${c.label}</b><span class="pc-say">Say it: ${esc(c.say)}</span><span><b>Shape:</b> ${esc(c.shape)}</span><span><b>Home:</b> ${esc(c.home)}</span><span><b>Job:</b> ${esc(c.job)}</span><span class="pc-dyk"><b>Did you know?</b> ${esc(c.dyk)}</span>`;
/* what Chowdie reads aloud when a card is turned over in an episode (the "Say it" spelling is for the eyes only) */
const cardVoice=c=>`${c.name}. Shape: ${c.shape}. Home: ${c.home}${/[.!?]$/.test(c.home)?'':'.'} Job: ${c.job}${/[.!?]$/.test(c.job)?'':'.'} Did you know? ${c.dyk}`;
/* the card pictures. The phage has not been painted yet, so it uses a drawn stand-in: when img/shrink/card-phage.webp
   lands, take 'phage' out of DRAWN. A picture that fails to load is hidden rather than shown broken. */
const DRAWN=['phage'];
const cardSrc=id=>'../img/shrink/card-'+id+(DRAWN.includes(id)?'.svg':'.webp');
function cardFail(el){el.onerror=null;el.style.visibility='hidden'}
window.SHRINK={EPS,user,done,open,finish,cardBack,cardVoice,cardSrc,cardFail};})();
