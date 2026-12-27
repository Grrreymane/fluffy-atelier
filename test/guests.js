// node test/guests.js — every customer can be read and pleased:
// all pieces exist and have a line, every hint points at a wish, all wishes can be met at once in more than one way
// within the cup of tea, and nobody is already happy with what they came in
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const core = fs.readFileSync(path.join(ROOT, 'dist/core.js'), 'utf8').replace(/\nif \(typeof module[\s\S]*$/, '\n');
const { GUESTS, DAYS, ITEM_INDEX, SPECIES, POSES } = vm.runInNewContext(core + fs.readFileSync(path.join(ROOT, 'src/guests.js'), 'utf8') + ';({ GUESTS, DAYS, ITEM_INDEX, SPECIES, POSES })', { console });
let bad = 0; const fail = (...a) => { bad++; console.log('  FAIL', ...a); };
const MOODS = ['like', 'love', 'meh', 'bad', 'wow', 'waver'];
for (const id of DAYS.flat()) if (!GUESTS.find(g => g.id === id)) fail('no such customer', id);
for (const g of GUESTS) {
  const rack = (g.rail + ' ' + g.shelf).split(' ').map(q => q.split(':'));
  const own = Object.entries(g.wear).map(([s, w]) => s + ':' + w.id);
  for (const [s, i] of rack) { if (!ITEM_INDEX[s] || !ITEM_INDEX[s][i]) fail(g.id, 'unknown piece', s, i); if (!g.say[i]) fail(g.id, 'no line for', i); }
  for (const [s, w] of Object.entries(g.wear)) if (!ITEM_INDEX[s][w.id]) fail(g.id, 'unknown own piece', s, w.id);
  if (!SPECIES[g.species].pals[g.pal]) fail(g.id, 'fur');
  for (const [i, l] of [...Object.entries(g.say), ...Object.entries(g.off || {})]) {
    if (!rack.some(q => q[1] === i)) fail(g.id, 'line for a piece not laid out', i);
    if (!MOODS.includes(l.m)) fail(g.id, 'mood', l.m); if (l.m === 'waver' && !l.then) fail(g.id, i, 'wavers for ever');
    if (l.k && !g.wants.find(w => w.id === l.k)) fail(g.id, i, 'hints at nothing', l.k);
  }
  const real = g.wants.filter(w => !w.lie), hidden = real.filter(w => !w.open);
  for (const w of hidden) if (!Object.values(g.say).some(l => l.k === w.id)) fail(g.id, 'nothing gives away', w.id);
  const happy = w => real.every(q => q.ok(w));
  if (happy(g.wear)) fail(g.id, 'is already happy');
  // walk through every outfit that can be made in up to 5 new pieces, own pieces taken off along the way
  const bySlot = {}; for (const [s, i] of rack) (bySlot[s] = bySlot[s] || []).push(i);
  const slots = Object.keys(bySlot); let ways = 0, least = 99, looks = 0, extra = 0, all = 0;
  const go = (k, w, n) => {
    if (n > 5) return;
    if (k === slots.length) { all++; if (w.dress && (w.top !== undefined || w.bottom !== undefined) && (w.top || w.bottom)) return; if (happy(w)) { ways++; least = Math.min(least, n); if (g.look.ok(w)) looks++; if (g.extra.ok(w)) extra++; } return; }
    const s = slots[k];
    go(k + 1, w, n);                                                     // leave the slot as it is
    if (g.wear[s] && bySlot[s].includes(g.wear[s].id)) { const o = { ...w }; delete o[s]; go(k + 1, o, n); }   // take their own piece off
    for (const i of bySlot[s]) if (!(g.wear[s] && g.wear[s].id === i)) { const o = { ...w, [s]: { id: i } }; if (s === 'dress') { delete o.top; delete o.bottom; } go(k + 1, o, n + 1); }
  };
  go(0, { ...g.wear }, 0);
  if (ways < 12) fail(g.id, 'too few ways', ways); if (least > g.tea - 3) fail(g.id, 'not enough tea', least, g.tea);
  if (!looks) fail(g.id, 'the named look and all wishes exclude each other'); if (!extra) fail(g.id, 'the extra is out of reach');
  console.log(g.id.padEnd(8), `${rack.length} pieces, ${ways} of ${all} outfits please (from ${least} pieces), with the look ${looks}, with the extra ${extra}; rail ${g.rail.split(' ').length}, own ${own.join(' ')}`);
}
console.log(bad ? bad + ' problems' : GUESTS.length + ' customers, 0 problems'); process.exit(bad ? 1 : 0);
