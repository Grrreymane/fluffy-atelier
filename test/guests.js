// node test/guests.js — every customer can be read and pleased, whatever hangs on the rail that day:
// all pieces exist and have a line, every hint points at a wish, all wishes can be met at once in more than one way
// within the cup of tea, nobody is already happy with what they came in, and every named look can be reached.
// The regulars come back in whatever you dressed them in, so they are tried in hundreds of outfits.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const core = read('dist/core.js').replace(/\nif \(typeof module[\s\S]*$/, '\n');
const X = vm.runInNewContext(core + read('src/guests.js') + read('src/crates.js') + ';({ GUESTS, DAYS, CRATES, COURIER, OPTIONAL, visitor, ITEM_INDEX, SPECIES, POSES })', { console });
const { GUESTS, DAYS, CRATES, COURIER, OPTIONAL, visitor, ITEM_INDEX, SPECIES } = X;
let bad = 0; const fail = (...a) => { bad++; console.log('  FAIL', ...a); };
const MOODS = ['like', 'love', 'meh', 'bad', 'wow', 'waver'], split = s => s.split(' ').filter(Boolean).map(q => q.split(':'));
const dayOf = id => DAYS.findIndex(d => d.includes(id)), cratesFor = id => { const q = CRATES.filter(c => c.day === dayOf(id)); return q.length ? q : [null]; };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* walk through outfits of up to `max` new pieces, own pieces taken off along the way; see(w, n) returning true stops */
function walk(G, max, see) {
  const bySlot = {}; for (const [s, i] of split(G.rail + ' ' + G.shelf)) (bySlot[s] = bySlot[s] || []).push(i);
  const slots = Object.keys(bySlot), onRack = (s, i) => (bySlot[s] || []).includes(i), had = (s, i) => G.start[s] && G.start[s].id === i;
  const own = s => G.wear[s] && !onRack(s, G.wear[s].id) ? G.wear[s] : null;
  const go = (k, w, n) => {
    if (k === slots.length) return see(w, n);
    const s = slots[k];
    if (go(k + 1, w, n)) return true;
    if (w[s] && had(s, w[s].id) && onRack(s, w[s].id)) { const o = { ...w }; delete o[s]; if (go(k + 1, o, n)) return true; }
    if (n < max) for (const i of bySlot[s]) if (!had(s, i)) {
      const o = { ...w, [s]: { id: i } };
      if (s === 'dress') { delete o.top; delete o.bottom; } else if ((s === 'top' || s === 'bottom') && w.dress) { if (!had('dress', w.dress.id)) continue; delete o.dress; const t = s === 'top' ? 'bottom' : 'top', q = own(t); if (q && !o[t]) o[t] = q; }
      if (go(k + 1, o, n + 1)) return true;
    }
  };
  go(0, G.start, 0);
}
const happyIn = G => { const real = G.wants.filter(w => !w.lie); return w => real.every(q => q.ok(w)); };

for (const id of DAYS.flat()) if (!GUESTS.find(g => g.id === id)) fail('no such customer', id);
for (const [s, w] of Object.entries(COURIER.wear)) if (!ITEM_INDEX[s] || !ITEM_INDEX[s][w.id]) fail('the driver wears', s, w.id);
for (let d = 1; d < DAYS.length; d++) if (CRATES.filter(c => c.day === d).length !== 3) fail('not three crates for day', d + 1);
for (const c of CRATES) {
  if (!MOODS.includes(c.m)) fail(c.id, 'mood', c.m);
  if (Object.keys(c.say).sort().join() !== [...DAYS[c.day]].sort().join() || Object.keys(c.looks).sort().join() !== [...DAYS[c.day]].sort().join()) fail(c.id, 'speaks to the wrong customers');
  if (split(c.rail + ' ' + c.shelf).length !== 4) fail(c.id, 'does not hold four pieces');
}
let looksAll = 0;
for (const g of GUESTS) {
  for (const [s, w] of Object.entries(g.wear || {})) if (!ITEM_INDEX[s][w.id]) fail(g.id, 'unknown own piece', s, w.id);
  if (!SPECIES[g.species].pals[g.pal]) fail(g.id, 'fur');
  for (const k of ['cup', 'glad', 'thanks', 'peek', 'hello', 'tip']) if (!g[k]) fail(g.id, 'has nothing to say for', k);
  const real = g.wants.filter(w => !w.lie), ids = real.map(w => w.id);
  if (g.of) for (const k of ['all', ...GUESTS.find(q => q.id === g.of).wants.filter(w => !w.lie).map(w => w.id)]) if (!g.back[k]) fail(g.id, 'does not say how it went:', k);
  for (const c of cratesFor(g.id)) {
    const G = visitor(g.id, c && c.id), tag = g.id + (c ? '+' + c.id : ''), rack = split(G.rail + ' ' + G.shelf);
    if (new Set(rack.map(q => q.join(':'))).size !== rack.length) fail(tag, 'the same piece twice');
    for (const [s, i] of rack) { if (!ITEM_INDEX[s] || !ITEM_INDEX[s][i]) fail(tag, 'unknown piece', s, i); else if (!G.say[i] && !(G.brought && G.brought.has(s + ':' + i))) fail(tag, 'no line for', i); }
    for (const [i, l] of [...Object.entries(G.say), ...Object.entries(G.off || {})]) {
      if (!rack.some(q => q[1] === i) && !Object.values(G.start).some(q => q.id === i)) fail(tag, 'line for a piece not laid out', i);
      if (!MOODS.includes(l.m)) fail(tag, 'mood', l.m); if (l.m === 'waver' && !l.then) fail(tag, i, 'wavers for ever');
      if (l.k && !g.wants.find(w => w.id === l.k)) fail(tag, i, 'hints at nothing', l.k);
    }
    for (const w of real.filter(w => !w.open)) if (!Object.values(G.say).some(l => l.k === w.id)) fail(tag, 'nothing gives away', w.id);
    // a first visit: all the ways to please them; a regular in the clothes they wear every day: the same
    const happy = happyIn(G); let ways = 0, least = 99, extra = 0, all = 0; const looks = {}; for (const [k] of G.looks) looks[k] = 0;
    if (happy(G.start)) fail(tag, 'is already happy');
    walk(G, 5, (w, n) => { all++; if (happy(w)) { ways++; least = Math.min(least, n); if (g.extra.ok(w)) extra++; for (const [k, q] of G.looks) if (q.ok(w)) looks[k]++; } });
    if (ways < 12) fail(tag, 'too few ways', ways); if (least > g.tea - 3) fail(tag, 'not enough tea', least, g.tea); if (!extra) fail(tag, 'the extra is out of reach');
    for (const k in looks) if (!looks[k]) fail(tag, 'the look and all wishes exclude each other:', G.looks.find(q => q[0] === k)[1].name);
    looksAll += Object.keys(looks).length - (c && c !== cratesFor(g.id)[0] ? 1 : 0);
    console.log(tag.padEnd(16), `${String(rack.length).padStart(2)} pieces, ${ways} of ${all} outfits please (from ${least} pieces), looks ${Object.values(looks).join(' / ')}, extra ${extra}`);
    if (!g.of) continue;
    // a regular in what they were given last time: every single piece, then all kinds of heaps
    const first = GUESTS.find(q => q.id === g.of), worn0 = []; let quick = 0, longest = 0;
    for (const c0 of cratesFor(first.id)) {
      const F = visitor(first.id, c0 && c0.id), pieces = split(F.rail + ' ' + F.shelf);
      const put = list => { const w = JSON.parse(JSON.stringify(F.start)); for (const [s, i] of list) { if (s === 'dress') { delete w.top; delete w.bottom; } if ((s === 'top' || s === 'bottom') && w.dress) { delete w.dress; Object.assign(w, { top: w.top || first.wear.top, bottom: w.bottom || first.wear.bottom }); } w[s] = { id: i }; } return w; };
      for (const q of pieces) worn0.push(put([q]));
      for (let n = 0; n < 40; n++) worn0.push(put(Array.from({ length: 2 + Math.floor(rnd() * 6) }, () => pieces[Math.floor(rnd() * pieces.length)])));
    }
    for (const wear of worn0) {
      const V = visitor(g.id, c && c.id, { wear }), say = () => Object.values(wear).map(q => q.id).join(' '), ok = happyIn(V); let got = 99;
      for (const [s, i] of split(V.rail + ' ' + V.shelf)) if (!V.say[i] && !V.brought.has(s + ':' + i)) fail(tag, 'no line for', i, 'when wearing', say());
      if (ok(V.start)) { fail(tag, 'already happy in', say()); continue; }
      for (let m = 1; m <= 5 && got > 5; m++) walk(V, m, w => ok(w) && (got = m, true));
      if (got > g.tea - 3) fail(tag, 'cannot be pleased when wearing', say()); if (got === 1) quick++; longest = Math.max(longest, got);
      if (!V.start.dress && !(V.start.top && V.start.bottom)) fail(tag, 'comes in half dressed', say());
    }
    console.log(' '.repeat(16), `   back in ${worn0.length} different outfits: pleased with 1 to ${longest} pieces (one piece is enough in ${quick})`);
  }
}
console.log(bad ? bad + ' problems' : `${GUESTS.length} visits, ${CRATES.length} crates, ${looksAll} looks, 0 problems`); process.exit(bad ? 1 : 0);
