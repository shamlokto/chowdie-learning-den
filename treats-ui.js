/* Family treats, the screens: the treats and tickets on the Star Bank page (child side), the treat ticket, and the
   parents' view inside the PIN panel (island-ui.js opens it). Rules: treats.js. Stars move through stars.js. */
(function () {
  'use strict';
  const R = window.DenTreats;
  if (!R) return;
  const store = (() => { try { return window.localStorage; } catch (e) { return { getItem: () => null, setItem: () => {} }; } })();
  const stars = () => window.DenStars || null;
  const who = () => { try { return store.getItem('denUser'); } catch (e) { return null; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const balanceOf = u => { const D = stars(); return D ? Math.max(0, D.totals(u).balance || 0) : 0; };
  const subs = [];
  const changed = () => subs.forEach(f => { try { f(); } catch (e) { /* a page's redraw failed: the others still run */ } });

  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `
.tr-sec .tr-who{font-weight:800;margin:.2rem 0 .8rem;font-size:1.05rem}
.tr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.8rem}
.tr-treat{display:flex;flex-direction:column;align-items:center;gap:.25rem;min-height:150px;padding:.8rem .5rem;border:3px solid #1F3A4A;border-radius:20px;background:#fff;box-shadow:0 4px 0 #1F3A4A;font:700 1rem/1.25 'Nunito',system-ui,sans-serif;color:#1F3A4A;cursor:pointer;text-align:center}
.tr-treat .ic{font-size:2.6rem;line-height:1.1}
.tr-treat .nm{font-weight:800}
.tr-treat .pr{margin-top:auto;font:700 1.15rem 'Fredoka','Nunito',sans-serif;padding:.05rem .7rem;border-radius:999px;background:#FFE58A;border:2px solid #1F3A4A}
.tr-treat.can{background:linear-gradient(160deg,#fff 55%,#FFF3C4)}
.tr-treat.can:active{transform:translateY(3px);box-shadow:0 1px 0 #1F3A4A}
.tr-treat.cant{opacity:.62;box-shadow:0 4px 0 #94a3b8;border-color:#94a3b8;cursor:default}
.tr-treat .more{font-size:.85rem;color:#475569;font-weight:800}
.tr-sub{font-family:'Fredoka','Nunito',sans-serif;font-size:1.2rem;margin:1.1rem 0 .5rem}
.tr-tix{display:flex;flex-wrap:wrap;gap:.6rem}
.tr-mini{display:flex;align-items:center;gap:.5rem;min-height:48px;padding:.4rem .9rem;border:2.5px dashed #1F3A4A;border-radius:14px;background:#FFF7D6;font:800 .95rem 'Nunito',system-ui,sans-serif;color:#1F3A4A;cursor:pointer}
.tr-mini .ic{font-size:1.5rem}
.tr-grown{margin-top:1rem;min-height:44px;padding:.4rem 1rem;border:2.5px solid #1F3A4A;border-radius:999px;background:#fff;font:800 .95rem 'Nunito',system-ui,sans-serif;color:#1F3A4A;cursor:pointer;box-shadow:0 3px 0 #1F3A4A}
.tr-empty{color:#475569;font-weight:700}
.tr-modal{position:fixed;inset:0;z-index:3200;display:grid;place-items:center;padding:16px;background:rgba(20,40,55,.55);overflow:auto;font-family:'Nunito',system-ui,sans-serif;color:#1F3A4A}
.tr-ask{width:min(92vw,420px);background:#fff;border:3px solid #1F3A4A;border-radius:22px;box-shadow:0 6px 0 #1F3A4A;padding:20px;text-align:center}
.tr-ask .ic{font-size:3.4rem}
.tr-ask h2{font:700 1.5rem/1.2 'Fredoka','Nunito',sans-serif;margin:.3rem 0 .4rem}
.tr-ask p{font-weight:700;margin:.3rem 0 .8rem;font-size:1.05rem}
.tr-b{display:block;width:100%;box-sizing:border-box;min-height:52px;margin:.6rem 0 0;padding:.6rem 1rem;border:3px solid #1F3A4A;border-radius:16px;background:#ffcf3a;color:#1F3A4A;font:900 1.1rem/1.2 'Nunito',system-ui,sans-serif;box-shadow:0 4px 0 #1F3A4A;cursor:pointer}
.tr-b.go{background:#7ee08a}.tr-b.soft{background:#fff;font-size:1rem;min-height:46px}
.tr-ticket{position:relative;width:min(92vw,440px);background:#FFF7D6;border:4px dashed #1F3A4A;border-radius:26px;outline:6px solid #FFC83D;outline-offset:-14px;padding:26px 22px 20px;text-align:center;box-shadow:0 8px 0 rgba(31,58,74,.6)}
.tr-ticket .tag{display:inline-block;font:700 .95rem 'Fredoka','Nunito',sans-serif;letter-spacing:.12em;text-transform:uppercase;background:#1F3A4A;color:#FFF7D6;border-radius:999px;padding:.2rem .9rem}
.tr-ticket .ic{font-size:clamp(4rem,22vw,6rem);line-height:1.1;margin:.4rem 0 .1rem}
.tr-ticket h2{font:700 clamp(1.5rem,7vw,2.1rem)/1.15 'Fredoka','Nunito',sans-serif;margin:0 0 .5rem}
.tr-ticket .for{font:700 clamp(1.2rem,5.5vw,1.5rem) 'Fredoka','Nunito',sans-serif;margin:0}
.tr-ticket .for b{padding:0 .5rem;border-radius:10px;background:var(--l,#E0F2FE);border:2.5px solid var(--c,#38BDF8)}
.tr-ticket .dt{font-weight:800;color:#475569;margin:.5rem 0 .2rem}
.tr-ticket .pd{font-weight:800;margin:.2rem 0 .6rem}
.tr-ticket .show{font-weight:900;font-size:1.1rem;margin:.6rem 0 0}
.tr-ticket.willis{--c:#38BDF8;--l:#E0F2FE}.tr-ticket.megan{--c:#F97316;--l:#FFEDD5}
.tr-pv h3{font-size:17px;margin:14px 0 6px}
.tr-pv .tk{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;padding:8px 0;border-bottom:1.5px dashed #cbd5e1}
.tr-pv .tk .ic{font-size:28px;grid-row:span 2}
.tr-pv .tk .tx{font-size:15px;font-weight:700;line-height:1.3}
.tr-pv .tk .ac{grid-column:1/-1;display:flex;gap:8px}
.tr-pv .tk .ac button{flex:1;min-height:44px;border:2px solid #1F3A4A;border-radius:12px;background:#7ee08a;font:800 15px 'Nunito',system-ui,sans-serif;cursor:pointer}
.tr-pv .tk .ac button.cx{background:#fff}
.tr-pv .row{display:grid;grid-template-columns:58px 1fr 64px 44px;gap:6px;align-items:center;margin:6px 0}
.it-pbox .tr-pv select,.it-pbox .tr-pv .row input{margin:0;font:700 16px 'Nunito',system-ui,sans-serif;min-height:44px;box-sizing:border-box;width:100%;padding:4px 6px;border:2px solid #1F3A4A;border-radius:10px;background:#fff}
.it-pbox .tr-pv select{font-size:22px;padding:0 2px}
.it-pbox .tr-pv .row input.pr{padding:4px 4px}
.tr-pv .row .rm{min-height:44px;border:2px solid #1F3A4A;border-radius:10px;background:#fff;font:900 18px 'Nunito',system-ui,sans-serif;cursor:pointer}
.tr-pv .hd{display:grid;grid-template-columns:58px 1fr 64px 44px;gap:6px;font-size:13px;font-weight:800;color:#5a6b77}
.tr-pv .msg{font-weight:800;min-height:1.2em;color:#166534}
.tr-pv .msg.bad{color:#b3261e}
@media (prefers-reduced-motion:no-preference){.tr-ticket{animation:trIn .45s cubic-bezier(.2,1.5,.4,1) both}@keyframes trIn{0%{transform:scale(.6) rotate(-6deg);opacity:0}100%{transform:none;opacity:1}}}`;
    document.head.appendChild(st);
  }

  function modal(html, cls) {
    style();
    const m = document.createElement('div');
    m.className = 'tr-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="${cls}">${html}</div>`;
    m.addEventListener('click', e => { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
    return m;
  }

  /* the treat ticket: a big card with the treat, the child's name and the date, to show a parent */
  function showTicket(k, { fresh = false } = {}) {
    const name = R.KIDS[k.kid] || k.kid;
    const m = modal(`<span class="tag">🎟️ Treat ticket</span><div class="ic" aria-hidden="true">${k.icon}</div><h2 id="trTicketName">${esc(k.name)}</h2>
<p class="for">for <b>${esc(name)}</b></p><p class="dt">${esc(R.dateText(k.ts))}</p><p class="pd">Paid with ⭐ ${k.price} stars</p>
<p class="show">${fresh ? 'Well done! ' : ''}Show this ticket to a grown-up.</p><button type="button" class="tr-b go tr-ok">OK</button>`, 'tr-ticket ' + k.kid);
    m.querySelector('.tr-ticket').setAttribute('aria-labelledby', 'trTicketName');
    m.id = 'trTicket';
    m.querySelector('.tr-ok').onclick = () => m.remove();
    setTimeout(() => m.querySelector('.tr-ok').focus(), 30);
    return m;
  }

  /* a child buys a treat: check, spend the stars (stars.js), then keep the ticket */
  function buy(u, treatId) {
    const D = stars();
    if (!D || !D.spendTreat) return { ok: false, why: 'nostars' };
    const r = R.ticketFor(R.load(store), u, treatId, balanceOf(u));
    if (!r.ok) return r;
    const k = r.ticket;
    const s = D.spendTreat(u, k.price, k.id, 'Treat: ' + k.name);
    if (!s.ok) return s;
    R.update(store, st => { R.addTicket(st, k); });
    changed();
    return { ok: true, ticket: k };
  }
  /* a parent closes a ticket; a cancel gives the stars back (once: only a pending ticket can close) */
  function closeTicket(id, how) {
    const k = R.update(store, st => (how === 'done' ? R.markDone(st, id) : R.cancel(st, id)) || null);
    if (k && how === 'cancel' && stars() && stars().refundTreat) stars().refundTreat(k.kid, k.id, k.price, 'Treat cancelled: ' + k.name);
    changed();
    return k;
  }

  function confirmBuy(u, t, done) {
    const bal = balanceOf(u);
    const m = modal(`<div class="ic" aria-hidden="true">${t.icon}</div><h2>${esc(t.name)}</h2>
<p>Spend ⭐ ${t.price} of your ${bal} stars on this treat?</p>
<button type="button" class="tr-b go tr-yes">Yes, get my ticket!</button><button type="button" class="tr-b soft tr-no">Not now</button>`, 'tr-ask');
    m.id = 'trAsk';
    m.querySelector('.tr-no').onclick = () => m.remove();
    m.querySelector('.tr-yes').onclick = () => {
      const r = buy(u, t.id);
      m.remove();
      if (r.ok) showTicket(r.ticket, { fresh: true });
      else modal(`<h2>Not this time</h2><p>${r.why === 'short' ? 'You need a few more stars for this one.' : 'That treat could not be bought. Ask a grown-up.'}</p><button type="button" class="tr-b soft tr-x">OK</button>`, 'tr-ask').querySelector('.tr-x').onclick = e => e.target.closest('.tr-modal').remove();
      done();
    };
    setTimeout(() => m.querySelector('.tr-yes').focus(), 30);
  }

  /* the Star Bank's "Family treats" section (child side) */
  function bankSection(el) {
    style();
    el.classList.add('tr-sec');
    function render() {
      const u = who(), kid = R.canBuy(u), st = R.load(store), bal = kid ? balanceOf(u) : 0;
      const line = kid ? `${R.KIDS[u]} has ⭐ ${bal}. Pick a treat to enjoy with the family!`
        : 'Treats are for Willis and Megan. Pick who is learning on the home page.';
      const cards = st.list.map(t => {
        const can = kid && bal >= t.price;
        return `<button type="button" class="tr-treat ${can ? 'can' : 'cant'}" data-id="${esc(t.id)}" ${can ? '' : 'aria-disabled="true"'}>
<span class="ic" aria-hidden="true">${t.icon}</span><span class="nm">${esc(t.name)}</span>${kid && !can ? `<span class="more">${t.price - bal} more to go</span>` : ''}<span class="pr">⭐ ${t.price}</span></button>`;
      }).join('');
      const tix = kid ? R.pending(st, u) : [];
      el.innerHTML = `<h2 class="sec" id="hTreats">🎁 Family treats</h2><p class="tr-who" role="status">${esc(line)}</p>
<div class="tr-grid">${cards || '<p class="tr-empty">No treats yet. Ask a grown-up to add some.</p>'}</div>
${kid ? `<h3 class="tr-sub">🎟️ ${R.KIDS[u]}'s treat tickets</h3><div class="tr-tix">${tix.length ? tix.map(k => `<button type="button" class="tr-mini" data-tk="${esc(k.id)}"><span class="ic" aria-hidden="true">${k.icon}</span>${esc(k.name)}</button>`).join('') : '<p class="tr-empty">No tickets waiting. Pick a treat when you have enough stars!</p>'}</div>` : ''}
<button type="button" class="tr-grown">Grown-ups: treats and tickets</button>`;
      el.querySelectorAll('.tr-treat.can').forEach(b => { b.onclick = () => { const t = R.load(store).list.find(x => x.id === b.dataset.id); if (t) confirmBuy(u, t, render); }; });
      el.querySelectorAll('.tr-mini').forEach(b => { b.onclick = () => { const k = R.load(store).tickets.find(x => x.id === b.dataset.tk); if (k) showTicket(k); }; });
      el.querySelector('.tr-grown').onclick = () => { if (window.DenIslandUI) window.DenIslandUI.parentPanel({ kid: u, view: 'treats', onChange: render }); };
    }
    subs.push(render);
    if (stars() && stars().onChange) stars().onChange(() => render());
    addEventListener('storage', e => { if (!e.key || e.key === R.KEY || /^denStars:|^denUser$/.test(e.key)) render(); });
    render();
    return { render };
  }

  /* the parents' view in the PIN panel: tickets waiting (done / cancel and give the stars back), then the treat list */
  function parentView(box, { onBack = () => {}, onDone = () => {}, onChange = () => {} } = {}) {
    style();
    let msg = '', bad = false, draft = null;
    const opts = cur => R.ICONS.map(i => `<option value="${i}"${i === cur ? ' selected' : ''}>${i}</option>`).join('');
    function readRows() {
      return [...box.querySelectorAll('.tr-pv .row')].map(r => ({ id: r.dataset.id, icon: r.querySelector('select').value, name: r.querySelector('.nm').value, price: r.querySelector('.pr').value }));
    }
    function render() {
      const st = R.load(store), list = draft || st.list, tix = R.pending(st);
      box.innerHTML = `<div class="tr-pv"><h2>Parents: family treats</h2>
<h3>🎟️ Tickets waiting</h3>
${tix.length ? tix.map(k => `<div class="tk" data-tk="${esc(k.id)}"><span class="ic" aria-hidden="true">${k.icon}</span><span class="tx"><b>${esc(R.KIDS[k.kid])}</b>: ${esc(k.name)}</span>
<span class="tx" style="font-weight:600;font-size:13px">${esc(R.dateText(k.ts))} · ⭐ ${k.price}</span>
<span class="ac"><button type="button" class="dn">Done ✓</button><button type="button" class="cx">Cancel, give ⭐ ${k.price} back</button></span></div>`).join('') : '<p class="it-note">No tickets waiting.</p>'}
<h3>🎁 The treat list</h3>
<p class="it-note">Choose a picture, a name and a price in stars. A lesson gives about 10 to 20 stars.</p>
<div class="hd"><span>Picture</span><span>Treat</span><span>Stars</span><span></span></div>
${list.map(t => `<div class="row" data-id="${esc(t.id)}"><select aria-label="Picture">${opts(t.icon)}</select><input class="nm" type="text" maxlength="40" value="${esc(t.name)}" aria-label="Treat name">
<input class="pr" type="number" min="1" max="${R.MAX_PRICE}" value="${esc(t.price)}" aria-label="Stars"><button type="button" class="rm" aria-label="Remove ${esc(t.name)}">✕</button></div>`).join('')}
${list.length < R.MAX_TREATS ? '<button type="button" class="it-btn soft tr-add">+ Add a treat</button>' : ''}
<p class="msg${bad ? ' bad' : ''}" role="status">${esc(msg)}</p>
<button type="button" class="it-btn go tr-save">Save the treat list</button>
<button type="button" class="it-btn soft tr-reset">Go back to the starting list</button>
<button type="button" class="it-btn soft tr-back">Back to island time</button>
<button type="button" class="it-btn soft tr-done">Done</button></div>`;
      msg = ''; bad = false;
      box.querySelectorAll('.tk').forEach(row => {
        row.querySelector('.dn').onclick = () => { const k = closeTicket(row.dataset.tk, 'done'); msg = k ? `Marked done: ${k.name}.` : ''; render(); onChange(); };
        row.querySelector('.cx').onclick = () => { const k = closeTicket(row.dataset.tk, 'cancel'); msg = k ? `Cancelled. ${R.KIDS[k.kid]} got ⭐ ${k.price} back.` : ''; render(); onChange(); };
      });
      box.querySelectorAll('.row .rm').forEach(b => { b.onclick = () => { const id = b.closest('.row').dataset.id; draft = readRows().filter(t => t.id !== id); msg = 'Removed. Save the list to keep this.'; render(); }; });
      const add = box.querySelector('.tr-add');
      if (add) add.onclick = () => { draft = readRows().concat([{ id: 'n' + Date.now().toString(36), icon: '⭐', name: '', price: 20 }]); render(); const n = box.querySelectorAll('.row .nm'); n[n.length - 1].focus(); };
      box.querySelector('.tr-save').onclick = () => {
        const rows = readRows(), kept = R.update(store, st => R.setList(st, rows));
        draft = null; msg = kept === rows.length ? 'Saved.' : `Saved ${kept} treats. Rows without a name or a price from 1 to ${R.MAX_PRICE} were left out.`; bad = kept !== rows.length;
        render(); onChange(); changed();
      };
      box.querySelector('.tr-reset').onclick = () => { R.update(store, st => { R.resetList(st); }); draft = null; msg = 'The starting list is back.'; render(); onChange(); changed(); };
      box.querySelector('.tr-back').onclick = onBack;
      box.querySelector('.tr-done').onclick = onDone;
    }
    render();
  }

  window.DenTreatsUI = { bankSection, parentView, showTicket, buy, closeTicket, onChange: f => subs.push(f) };
})();
