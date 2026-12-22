/* The Book of Esther: which of the seven chapters are open, for the chapter page (esther.html) and the seven decks.
   Kept on this device per child, in localStorage 'denEsther:<denUser>' (or ':guest' when nobody is picked):
     {done:{"1":"2026-12-21",...}, open:[3,...], seen:[1,...], read:{"2":{of:14,s:[0,1,4]}}}
   done = the local date each chapter was first finished; read = the slides seen so far in a chapter not yet finished (it
   is finished on its last slide once every slide has been seen, over one sitting or several); open = chapters a grown-up opened early; seen = seals already
   shown pressed on the scroll. A chapter finished on another device is also counted when the Star Bank knows its
   whole-deck bonus (its day is then taken as an earlier day).
   Chapter 1 is always open. Chapter n is open if it was ever finished, or chapter n-1 was finished on an earlier local
   calendar day than today, or a grown-up opened it. A chapter that has been open never locks again. */
window.EstherBook=(function(){
const N=7;
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const user=()=>ls.get('denUser')||'guest', key=()=>'denEsther:'+user();
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function load(){let s=null;try{s=JSON.parse(ls.get(key()))}catch(e){}s=s&&typeof s==='object'?s:{};
 s.done=s.done&&typeof s.done==='object'?s.done:{};s.open=Array.isArray(s.open)?s.open:[];s.seen=Array.isArray(s.seen)?s.seen:[];
 s.read=s.read&&typeof s.read==='object'?s.read:{};return s}
const save=s=>ls.set(key(),JSON.stringify(s));
/* the Star Bank's whole-deck bonus for a chapter: its local day if this device earned it, else an earlier day. The bonus
   is for the questions only, so while the chapter is still being read on this device it does not count as finished. */
function bankDay(n,s){let b=null;try{b=JSON.parse(ls.get('denStars:'+user()))}catch(e){}if(!b)return null;
 const k='bonus:bible/esther-'+n+'.html:deck',e=(b.log||[]).find(x=>x&&x.key===k);
 if(e&&s.read[n])return null;
 if(e&&e.ts)return day(new Date(e.ts));
 return b.srv&&Array.isArray(b.srv.bonuses)&&b.srv.bonuses.includes(k)?'0000-00-00':null}
const doneDay=(n,s=load())=>s.done[n]||bankDay(n,s);
const finished=(n,s=load())=>!!doneDay(n,s);
function isOpen(n,s=load()){if(n<=1||finished(n,s)||s.open.includes(n))return true;
 const d=doneDay(n-1,s);return !!d&&d<day()}
/* the deck reports every slide it shows (k from 0, of = how many there are). MEM stands in when nothing can be stored. */
const MEM={};
function reading(n,s){const r=s.read[n],m=MEM[user()+n]||(MEM[user()+n]=new Set());if(r&&Array.isArray(r.s))r.s.forEach(k=>m.add(k));return m}
function see(n,k,of){const s=load();if(finished(n,s)||!isOpen(n,s))return;const m=reading(n,s);m.add(k);s.read[n]={of,s:[...m].sort((a,b)=>a-b)};save(s)}
/* the first slide not seen yet (from 0), or -1 when every one has been seen */
function missing(n,of){const s=load();if(finished(n,s))return -1;const m=reading(n,s);for(let k=0;k<of;k++)if(!m.has(k))return k;return -1}
/* the last slide is showing: if every slide has been seen the chapter is finished; keep the day that first happened */
function finish(n,of){if(missing(n,of)>=0)return false;const s=load();if(!s.done[n]){s.done[n]=doneDay(n,s)||day();delete s.read[n];save(s)}return true}
/* grown-ups: open exactly one chapter, the first locked one */
function openNext(){const s=load();for(let n=2;n<=N;n++)if(!isOpen(n,s)){s.open.push(n);save(s);return n}return 0}
function firstLocked(s=load()){for(let n=2;n<=N;n++)if(!isOpen(n,s))return n;return 0}
/* what a locked chapter is waiting for: 'tomorrow' (the one before it was finished today) or 'chapter' (that one is unread) */
const waitsFor=n=>finished(n-1)?'tomorrow':'chapter';
/* call fn whenever a page left open may be out of date: it is shown again, gets focus, or the minutes pass (midnight) */
function watch(fn){const f=()=>{if(!document.hidden)fn()};
 document.addEventListener('visibilitychange',f);addEventListener('focus',f);addEventListener('pageshow',f);setInterval(f,15000)}
/* seals not yet shown pressed on the scroll (the chapter page marks them seen) */
function freshSeals(){const s=load(),f=[];for(let n=1;n<=N;n++)if(finished(n,s)&&!s.seen.includes(n)){f.push(n);s.seen.push(n)}if(f.length)save(s);return f}
/* inside a deck: a locked chapter shows one quiet card instead of the deck */
function guard(n){if(isOpen(n))return true;
 const msg=waitsFor(n)==='tomorrow'?'This chapter opens tomorrow.':'This chapter opens after chapter '+(n-1)+'.';
 const st=document.createElement('style');st.textContent='.eb-lock{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px;background:#F6EBD2}'+
  '.eb-card{max-width:440px;background:#FFFDF6;border:3px solid #1F3A4A;border-radius:24px;box-shadow:0 7px 0 #1F3A4A;padding:26px 22px;text-align:center;font-family:"Baloo 2","Trebuchet MS",system-ui,sans-serif;color:#1F3A4A}'+
  '.eb-card p{margin:0 0 18px;font-weight:800;font-size:26px;line-height:1.2}.eb-card .eb-scroll{font-size:44px;line-height:1;margin:0 0 8px}'+
  '.eb-card a{display:inline-block;font-weight:800;font-size:19px;color:#1F3A4A;background:#FFC83D;border:3px solid #1F3A4A;border-radius:999px;padding:9px 20px 5px;text-decoration:none;box-shadow:0 4px 0 #1F3A4A}';
 document.head.appendChild(st);
 const w=document.querySelector('.wrap');if(w){w.setAttribute('inert','');w.setAttribute('aria-hidden','true')}
 document.querySelectorAll('body>a').forEach(a=>a.hidden=true);
 const d=document.createElement('div');d.className='eb-lock';d.setAttribute('role','dialog');d.setAttribute('aria-label',msg);
 d.innerHTML='<div class="eb-card"><div class="eb-scroll" aria-hidden="true">📜</div><p>'+msg+'</p><a href="esther.html">Back to the Book of Esther</a></div>';
 document.body.appendChild(d);
 watch(()=>{if(isOpen(n))location.reload()});
 addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')e.stopImmediatePropagation()},true);
 return false}
return {N,user,day,load,finished,isOpen,see,missing,finish,waitsFor,watch,openNext,firstLocked,freshSeals,guard};
})();
