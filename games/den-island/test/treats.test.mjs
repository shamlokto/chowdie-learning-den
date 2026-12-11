import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const R = require('../../../treats.js');
const ROOT = new URL('../../../', import.meta.url);

const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m }; };

/* stars.js in a bare context: no deck, no network (the sync timer never fires) */
function starsWith(books = {}) {
  const ls = mem(Object.fromEntries(Object.entries(books).map(([u, b]) => ['denStars:' + u, JSON.stringify(b)])));
  const ctx = { localStorage: ls, setTimeout: () => 0, addEventListener: () => {}, dispatchEvent: () => {}, fetch: () => new Promise(() => {}) };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL('stars.js', ROOT), 'utf8'), ctx);
  return { D: ctx.DenStars, ls };
}
const earned = n => ({ log: [{ id: 'a', ts: Date.now(), type: 'bonus', key: 'bonus:x', stars: n, synced: false }] });

test('the starting list: eight family treats with sensible prices', () => {
  const st = R.normalize(null);
  assert.equal(st.list.length, 8);
  assert.ok(st.list.some(t => /park/.test(t.name)) && st.list.some(t => /Baking with Mommy/.test(t.name)) && st.list.some(t => /board game with Daddy/.test(t.name)));
  for (const t of st.list) { assert.ok(t.price >= 10 && t.price <= 100, t.name); assert.ok(R.ICONS.includes(t.icon)); }
  assert.deepEqual(R.normalize({ list: [] }).list, [], 'a parent can empty the list');
});

test('a parent edits the list: bad rows are dropped, icons come from the set', () => {
  const st = R.normalize(null);
  const kept = R.setList(st, [{ name: '  Swim  at the pool ', icon: '🏊', price: '35' }, { name: '', icon: '🎲', price: 5 }, { name: 'Free', icon: '🎲', price: 0 },
    { name: 'Huge', icon: '🎲', price: 9999 }, { name: 'Odd icon', icon: '💣', price: 10.4 }]);
  assert.equal(kept, 2);
  assert.deepEqual(st.list.map(t => [t.name, t.icon, t.price]), [['Swim at the pool', '🏊', 35], ['Odd icon', '⭐', 10]]);
  R.resetList(st); assert.equal(st.list.length, 8);
});

test('afford: enough stars, not enough, guests', () => {
  const st = R.normalize(null), park = st.list.find(t => t.id === 'park');
  assert.equal(R.check(st, 'willis', 'park', 30).ok, true);
  assert.deepEqual([R.check(st, 'megan', 'park', 29).why, R.check(st, 'megan', 'park', 29).need], ['short', 1]);
  for (const u of [null, 'guest', 'daddy', 'mommy']) assert.equal(R.check(st, u, 'park', 999).why, 'guest');
  assert.equal(R.check(st, 'willis', 'nope', 999).why, 'gone');
  assert.equal(R.after(30, park.price), 0); assert.equal(R.after(10, park.price), 0, 'never below zero');
});

test('tickets: pending until done or cancelled, closed only once', () => {
  const st = R.normalize(null);
  const k = R.ticketFor(st, 'megan', 'picnic', 60).ticket;
  assert.equal(R.ticketFor(st, 'megan', 'picnic', 49).ok, false);
  R.addTicket(st, k);
  assert.equal(R.pending(st, 'megan').length, 1); assert.equal(R.pending(st, 'willis').length, 0);
  assert.equal(R.markDone(st, k.id).status, 'done');
  assert.equal(R.cancel(st, k.id), null, 'a done ticket cannot be cancelled (no refund)');
  const k2 = R.addTicket(st, R.ticketFor(st, 'willis', 'story', 20).ticket);
  assert.equal(R.cancel(st, k2.id).status, 'cancelled'); assert.equal(R.cancel(st, k2.id), null, 'refunded once');
  const again = R.normalize(JSON.parse(JSON.stringify(st)));
  assert.equal(again.tickets.length, 2); assert.equal(again.tickets[0].kid, 'megan');
  assert.equal(R.normalize({ tickets: [{ id: 'x', kid: 'guest', name: 'A', price: 5 }] }).tickets.length, 0);
});

test('stars: spending a treat lowers the balance, never below zero; guests cannot spend', () => {
  const { D } = starsWith({ willis: earned(40) });
  assert.equal(D.totals('willis').balance, 40);
  assert.equal(D.spendTreat('willis', 50, 't1').why, 'short');
  assert.deepEqual({ ...D.spendTreat('willis', 30, 't1', 'Treat: park') }, { ok: true, stars: -30 });
  assert.equal(D.spendTreat('willis', 1, 't1').why, 'dup', 'one spend per ticket');
  assert.deepEqual({ ...D.totals('willis') }, { balance: 10, lifetime: 40, spent: 30 });
  assert.equal(D.spendTreat('willis', 11, 't2').why, 'short');
  assert.equal(D.spendTreat('willis', 10, 't2').ok, true);
  assert.equal(D.totals('willis').balance, 0);
  assert.equal(D.spendTreat('willis', 1, 't3').why, 'short');
  for (const u of ['daddy', 'mommy', 'guest', null]) assert.equal(D.spendTreat(u, 1, 'g').why, 'guest');
});

test('stars: a refund gives the spend back once, and does not count as stars earned', () => {
  const { D } = starsWith({ megan: earned(60) });
  D.spendTreat('megan', 50, 't1');
  assert.equal(D.refundTreat('megan', 't1', 999).stars, 50, 'the spend decides the refund, not the ticket');
  assert.equal(D.refundTreat('megan', 't1', 50).why, 'dup');
  assert.deepEqual({ ...D.totals('megan') }, { balance: 60, lifetime: 60, spent: 0 });
  assert.equal(D.refundTreat('megan', 'never-bought', 0).stars, 0);
});

test('stars with the Sheet: pending spends and refunds count on top of the synced totals', () => {
  const { D } = starsWith({ willis: { srv: { balance: 45, lifetime: 70, spent: 25 }, log: [] } });
  D.spendTreat('willis', 40, 't1');
  assert.deepEqual({ ...D.totals('willis') }, { balance: 5, lifetime: 70, spent: 65 });
  D.refundTreat('willis', 't1');
  assert.deepEqual({ ...D.totals('willis') }, { balance: 45, lifetime: 70, spent: 25 });
  // the Sheet answered: the spend is synced into srv, no double count
  const { D: D2 } = starsWith({ willis: { srv: { balance: 5, lifetime: 70, spent: 65 }, log: [{ id: 'x', type: 'treat', key: 'treat:t1', stars: -40, synced: true, ts: Date.now() }] } });
  assert.equal(D2.totals('willis').balance, 5);
  assert.equal(D2.refundTreat('willis', 't1').stars, 40);
  assert.equal(D2.totals('willis').balance, 45);
});

/* the Sheet backend (stars-backend/Code.gs) on a pretend sheet */
function sheetBackend() {
  const grid = [];
  const sh = { getLastRow: () => grid.length, appendRow: r => grid.push(r), setFrozenRows: () => {},
    getRange: (r, c, n, m) => ({ getValues: () => grid.slice(r - 1, r - 1 + n).map(x => x.slice(0, m)), setValues: v => { v.forEach((x, k) => { grid[r - 1 + k] = x; }); } }) };
  const ctx = { SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => (grid.length ? sh : null), insertSheet: () => sh }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, ContentService: { createTextOutput: s => s, MimeType: {} } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL('stars-backend/Code.gs', ROOT), 'utf8'), ctx);
  return { sync: (user, events) => JSON.parse(JSON.stringify(ctx.handle({ op: 'sync', user, events }))), bank: () => JSON.parse(JSON.stringify(ctx.handle({ op: 'bank' }))), grid };
}

test('the Sheet: treats spend, refunds pay back once, never below zero, guests refused', () => {
  const B = sheetBackend();
  B.sync('willis', [{ id: 'b1', type: 'bonus', kind: 'boss', key: 'bonus:a' }, { id: 'b2', type: 'bonus', kind: 'daddy', key: 'bonus:b' }]);   // 15 stars
  let r = B.sync('willis', [{ id: 's1', type: 'treat', key: 'treat:t1', value: 30 }]);
  assert.equal(r.results[0].kind, 'short'); assert.equal(r.state.balance, 15);
  r = B.sync('willis', [{ id: 's2', type: 'treat', key: 'treat:t2', value: 12 }, { id: 's2', type: 'treat', key: 'treat:t2', value: 12 }]);
  assert.equal(r.results[0].stars, -12); assert.equal(r.results[1].kind, 'dup'); assert.equal(r.state.balance, 3);
  r = B.sync('willis', [{ id: 'r1', type: 'refund', key: 'refund:t2', value: 500 }, { id: 'r2', type: 'refund', key: 'refund:t2', value: 12 }, { id: 'r3', type: 'refund', key: 'refund:t9', value: 9 }]);
  assert.deepEqual(r.results.map(x => x.stars), [12, 0, 0]);
  assert.deepEqual([r.state.balance, r.state.lifetime, r.state.spent], [15, 15, 0]);
  r = B.sync('daddy', [{ id: 'b3', type: 'bonus', kind: 'daddy', key: 'bonus:c' }, { id: 'd1', type: 'treat', key: 'treat:t3', value: 5 }]);
  assert.equal(r.results[1].stars, 0); assert.equal(r.state.balance, 10);
  const bank = B.bank();
  assert.deepEqual(bank.users.willis, { balance: 15, lifetime: 15, spent: 0 });
  assert.ok(bank.recent.some(x => x.type === 'treat' && x.stars === -12) && bank.recent.some(x => x.type === 'refund' && x.stars === 12));
});
