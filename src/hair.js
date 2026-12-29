/* ===== hair.js — 前发 / 后发 (front hair and back hair) =====
   前发 (front hair): '天然' keeps the species' own little tuft; the six short styles are drawn by hand after the
   hairstyle reference sheet (hair_data.js) on the fox head and moved onto the wearer's skull (TOON_HEADS), so one
   drawing fits all seven species. They are drawn over the face and brows (layer hairFront).
   后发 (back hair): long hair hanging behind the head, body and arms (layer hairBack, in head coordinates and bobbing
   with the head): one shape, darkest behind the body, with a few strands where its locks part. A back style can only
   be worn together with a front style.
   Look: locks lying over one another in the fur colour, ink that thins out where a lock grows out of the fur, a few
   strands and cel shadow inside, no white shine, and a shadow on the forehead under the fringe. */
const HAIRS = [];
const HAIR_INDEX = {};
const HAIR_STYLES = {};
function hairDef(id, name, tags, o = {}) {
  const h = { id, name, tags, lift: o.lift || 0 };
  HAIRS.push(h); HAIR_INDEX[id] = h;
  if (o.draw) HAIR_STYLES[id] = Object.assign(h, { draw: o.draw });
}
const BACK_HAIRS = [];
const BACK_INDEX = {};
function backDef(id, name, tags, draw) { const h = { id, name, tags, draw }; BACK_HAIRS.push(h); BACK_INDEX[id] = h; }
/* under a hat that covers the head, hair above this line (head coordinates) is tucked inside the hat */
const HAIR_CUT = 150;

/* the wearer's head, for hair: skull top T, and conversions from body coordinates (for long hair) */
function hairFit(st, K) {
  const kind = headKindOf(st);
  return { kind, K, T: TOON_HEADS[kind].right[0][1] };
}
const hairInk = F => mix(F.main, F.line, .62);

/* move a point drawn on the fox head onto the wearer's skull: first up or down, so the crown sits on the crown; then
   sideways, offsets inside the skull scaled with its width there, hair beyond the skull keeping its overhang */
function warpTo(H) {
  if (H.kind === 'fox') return p => p;
  const Tf = TOON_HEADS.fox.right[0][1], dT = H.T - Tf;
  return ([x, y, c]) => {
    const ny = y < 224 ? y + dT * clamp((224 - y) / (224 - Tf), 0, 1.3) : y;
    const sf = skullX('fox', clamp(y, Tf, 290)) - 200, sk = skullX(H.kind, clamp(ny, H.T, 290)) - 200, d = x - 200, ad = Math.abs(d);
    const nd = ad <= sf ? ad * sk / sf : sk + (ad - sf);
    return [r1(200 + Math.sign(d) * nd), r1(ny), c];
  };
}
/* x of the left- or rightmost crossing of the polygons at height y (null if none) */
function polyEdgeX(polys, y, side) {
  let best = null;
  for (const P of polys) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
    if (best === null || (side < 0 ? x < best : x > best)) best = x;
  }
  return best;
}
/* fur filling the gap between the hair and the side of the skull, on both sides, down to the temples */
function gapFill(H, polys, F) {
  const T = TOON_HEADS[H.kind].right[0][1] + 6;
  let d = '';
  for (const side of [-1, 1]) {
    const outer = [], inner = [];
    for (let y = T; y <= 208; y += 3) {
      const hx = polyEdgeX(polys, y, side), sk = 200 + side * (skullX(H.kind, y) - 200);
      // a tuft flaring far out from the head leaves a gap open to the background: filling it drew a flat patch of fur
      // with no outline, so only narrow gaps (hair lying close along the skull) are filled
      const gap = hx === null ? 0 : side * (hx - sk);
      if (gap <= 1.5 || gap > 12) { if (outer.length) break; continue; }
      outer.push([r1(hx - side * 1.6), y]); inner.push([r1(sk - side * 3), y]);
    }
    if (outer.length > 2) d += smooth([...outer, ...inner.reverse()].map(([x, y], i, a) => [x, y, i === 0 || i === a.length - 1 || i === outer.length - 1 || i === outer.length ? 1 : 0]));
  }
  return d ? path(d, { fill: F.main }) : '';
}

/* ---------- 前发 ---------- */
/* a front style: its locks (HAIR_LOCKS), the furthest first. Each has its fill with the shade and strands inside it,
   then its ink; the next lock covers the ink of the one below. o.fillGap: see gapFill */
function drawLocks(ctx, F, H, parts, o = {}, cut = null) {
  const w = warpTo(H), P = L => L.map(w), line = L => smooth(P(L), false), shape = L => smooth(P(L)), lc = F.line, soft = mix(F.main, F.line, .52);
  // hair is one flat colour, so its shade is worked out here: the shadow lilac multiplied in once and a half
  const s1 = multiplyHex(F.main, SHADOW_TINT), deep = mix(s1, multiplyHex(s1, SHADOW_TINT), .55);
  // a run of ink: full in the middle, thinning out over a, b units where it dies away in the hair; heavier on its lower right
  const run = ([a, b, pts], sw) => { const d = penStroke(line(pts), sw - .7, { a, b, tip: .12 }); return path(d, { fill: lc, stroke: lc, 'stroke-width': .5, 'stroke-linejoin': 'round', transform: 'translate(.45,.65)' }) + path(d, { fill: lc, stroke: lc, 'stroke-width': .7, 'stroke-linejoin': 'round' }); };
  const shapes = parts.map(q => shape(q.d));
  const under = o.fillGap === false ? '' : gapFill(H, parts.map(q => P(q.d)), F);
  const cast = g(g(g(shapes.map(d => path(d, { fill: SHADOW_TINT, transform: 'translate(1.4,6)' })).join(''), { 'clip-path': cut }), { opacity: shadowAt(.13) }), { 'clip-path': ctx.clip(toonHeadPath(H.kind, '_hat', [])), style: MULTIPLY });
  return { cast, front: under + parts.map((q, i) => {
    const sid = ctx.shape(shapes[i]);
    let s = use(sid, { fill: q.dark ? deep : F.main });
    if (q.s) s += path(q.s.map(shape).join(''), { fill: deep });
    if (q.t) s += path(q.t.map(([sw, L]) => penStroke(line(L), sw * 1.4, { tip: .1, a: 24, b: 24 })).join(''), { fill: q.dark ? lc : soft });
    s = g(s + (q.k || []).map(r => run(r, 2.2)).join(''), { 'clip-path': ctx.clipUse(sid) });
    return s + (q.o ? q.o.map(r => run(r, q.dark ? 2 : 2.6)).join('') : use(sid, { fill: 'none', stroke: lc, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
  }).join('') };
}

hairDef('none', '天然', []);
const frontStyle = (key, o) => (ctx, st, F, H, cut) => drawLocks(ctx, F, H, HAIR_LOCKS[key], o, cut);
hairDef('curtain', '慵懒中分', ['casual', 'vintage', 'street', 'cool'], { lift: 10, draw: frontStyle('curtain', { fillGap: false }) });
hairDef('swirl', '奶油旋卷', ['vintage', 'classic', 'elegant', 'preppy'], { lift: 16, draw: frontStyle('swirl') });
hairDef('sweep', '轻盈侧扫', ['preppy', 'casual', 'office', 'sweet'], { lift: 8, draw: frontStyle('sweep') });
hairDef('shag', '层叠短绒', ['street', 'casual', 'cool', 'sporty'], { lift: 10, draw: frontStyle('shag') });
hairDef('swept', '疾风后掠', ['cool', 'street', 'sporty', 'party'], { lift: 22, draw: frontStyle('swept') });
hairDef('cloud', '云朵刘海', ['cute', 'sweet', 'fantasy', 'casual'], { lift: 10, draw: frontStyle('cloud') });

/* ---------- 后发 ---------- */
/* drawn (fox, girl) coordinates -> the wearer: around the head follow the skull, below the neck follow the body width */
function warpBack(H) {
  const sk = warpTo(H), K = H.K;
  const kBody = (Math.max(K.hi, K.ch) + K.arm + 24) / 84;           // how far out the hanging arms are, vs the girl body
  return ([x, y, c]) => {
    const a = sk([x, y, c]), wHead = clamp((250 - y) / 40, 0, 1);
    const f = lerp(1, kBody, clamp((y - 240) / 80, 0, 1));
    return [r1(lerp(200 + (x - 200) * f, a[0], wHead)), r1(lerp(y, a[1], wHead)), c];
  };
}
/* the skull cap of the back hair: a dome behind the head that meets the sheet of hair where the sheet's (cut-off)
   top begins, exactly as wide as the sheet there, its sides running down into the sheet */
const BACK_TOP = 205, BACK_JOIN = 212;
function backCap(H, polys, hat) {
  const T = TOON_HEADS[H.kind].right[0][1] - 7;
  let half = 0;
  for (const y of [BACK_TOP + 1, (BACK_TOP + BACK_JOIN) / 2, BACK_JOIN]) for (const sd of [-1, 1]) { const x = polyEdgeX(polys, y, sd); if (x !== null) half = Math.max(half, Math.abs(x - 200)); }
  half = Math.max(half, skullX(H.kind, BACK_JOIN) - 200 + 8);
  // the dome is as wide as the sheet gets just below its top (per side), and each side runs straight down until it
  // meets the sheet: narrower, the hair's outer edge would curve in to the cheek under the front hair
  const side = sd => { let w = half, yMeet = BACK_JOIN + 12;
    for (let y = BACK_JOIN; y <= 236; y += 3) { const x = polyEdgeX(polys, y, sd); if (x === null) continue; const ww = Math.abs(x - 200);
      if (ww > w) { w = ww; yMeet = y + 4; } }
    return { w, yMeet }; };
  const L = side(-1), R = side(1);
  if (hat) {   // held together by the hat: it comes out under its edge and spreads to its full width
    const y0 = HAIR_CUT + 14, w = skullX(H.kind, y0) - 200, run = (q, sd) => [[w - 4, y0 - 14, 1], [lerp(w, half, .62), lerp(y0, BACK_TOP, .46)], [half + .8, BACK_TOP], [q.w, q.yMeet, 1]].map(([a, y, c]) => [r1(200 + sd * a), r1(y), c]);
    return smooth([...run(L, -1).reverse(), ...run(R, 1), [r1(200 + R.w - 14), R.yMeet + 10, 1], [r1(200 - L.w + 14), L.yMeet + 10, 1]]);
  }
  const b = BACK_JOIN - T, pts = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, w = i < 8 ? L.w : i > 8 ? R.w : (L.w + R.w) / 2; pts.push([r1(200 - Math.cos(a) * w), r1(BACK_JOIN - Math.sin(a) * b)]); }
  return smooth([[r1(200 - L.w), L.yMeet, 1], ...pts, [r1(200 + R.w), R.yMeet, 1], [r1(200 + R.w - 14), R.yMeet + 10, 1], [r1(200 - L.w + 14), L.yMeet + 10, 1]]);
}

/* the back hair: the sheet (its flat cut-off top hidden under the skull cap) and the cap, filled as one shape
   (outlines under the fills, so no seam shows). It is behind the head and body, so all of it is in shadow: the
   colour multiplied by the shadow lilac once (worked out here, as the hair is one flat colour); towards the
   middle, behind the body, it deepens to a second multiply:
   darkest in the middle, lighter towards the outer edges */
function drawBack(ctx, F, H, D, hat) {
  const w = warpBack(H);
  const polys = [D.d.map(w)];
  const sheet = polys.map(p => smooth(p)), cap = backCap(H, polys, hat);
  const half = r1(Math.max(...polys.flat().map(p => Math.abs(p[0] - 200))));
  const s1 = multiplyHex(F.main, SHADOW_TINT), s2 = multiplyHex(s1, SHADOW_TINT);
  const gid = ctx.def(`bhg-${half}-${s1.slice(1)}`, `<linearGradient id="__ID__" gradientUnits="userSpaceOnUse" x1="${200 - half}" y1="0" x2="${200 + half}" y2="0"><stop offset="0" stop-color="${s1}"/><stop offset=".5" stop-color="${s2}"/><stop offset="1" stop-color="${s1}"/></linearGradient>`);
  const ink = d => path(d, { fill: 'none', stroke: F.line, 'stroke-width': 5.2, 'stroke-linejoin': 'round' });
  const fill = d => path(d, { fill: `url(#${gid})` });
  const below = ctx.clip(`M-300,${BACK_TOP}H700V1400H-300Z`);
  const strands = path(D.k.map(L => penStroke(smooth(L.map(w), false), 2.2, { a: 0, b: 60, tip: .1 })).join(''), { fill: mix(s2, F.line, .5), opacity: .75 });
  return ink(cap) + g(sheet.map(ink).join(''), { 'clip-path': below }) + fill(cap) + g(sheet.map(fill).join(''), { 'clip-path': below }) + strands;
}
const backStyle = key => (ctx, st, F, H, hat) => drawBack(ctx, F, H, HAIR_BACK[key], hat);
backDef('none', '无', []);
backDef('straight', '柔顺长直', ['elegant', 'sweet', 'classic', 'preppy'], backStyle('straight'));
backDef('wavy', '蓬松长卷', ['sweet', 'elegant', 'vintage', 'party'], backStyle('wavy'));
backDef('wolf', '层次狼尾', ['cool', 'street', 'casual', 'sporty'], backStyle('wolf'));

/* ---------- drawing ---------- */
/* is a back style worn? (only together with a front style) */
const wearsBackHair = st => !!(st.hair && HAIR_STYLES[st.hair.id] && st.backHair && BACK_INDEX[st.backHair.id] && BACK_INDEX[st.backHair.id].draw);
function drawHair(env, add) {
  const { ctx, st, F, K } = env;
  const S = st.hair && HAIR_STYLES[st.hair.id];
  if (!S) return;
  const H = hairFit(st, K);
  const hat = st.wear && st.wear.hat && ITEM_INDEX.hat[st.wear.hat.id], covered = !!(hat && hat.covers);
  // under a hat that covers the head the top of the hair is tucked inside it. The cut runs level across the skull
  // under the hat, then slopes down and out past the skull's sides, so the side tufts tuck up under the hat's edge
  // instead of poking out beside it with a flat top; where the cut crosses the hair it gets the hair's ink line
  let cut = null, cutInk = '';
  if (covered) {
    const y0 = HAIR_CUT + 14, w = skullX(H.kind, y0) - 200 + 1;
    const edge = `M${r1(200 - w - 34)},${y0 + 90}L${r1(200 - w)},${y0}L${r1(200 + w)},${y0}L${r1(200 + w + 34)},${y0 + 90}`;
    cut = ctx.clip(edge + 'L700,1400L-300,1400Z');
    const D = HAIR_LOCKS[st.hair.id];
    if (D) { const wp = warpTo(H); cutInk = g(ln(edge, F.line, 5.2), { 'clip-path': ctx.clipAll(D.map(q => smooth(q.d.map(wp)))) }); }
  }
  const { front, cast } = S.draw(ctx, st, F, H, cut);
  const keep = (s, ink = '') => cut ? g(s + ink, { 'clip-path': cut }) : s;
  if (wearsBackHair(st)) add('hairBack', `<g class="headgrp"><g transform="${HEAD_TF}">${BACK_INDEX[st.backHair.id].draw(ctx, st, F, H, covered)}</g></g>`);
  let f = front;
  // round bear ears and the deer's side ears would vanish into the hair: they grow out through it, so draw them
  // again over the hair, except where the skull covers them
  if (['bear', 'deer'].includes(headKindOf(st))) {
    const k = ctx.next('em');
    ctx.def(k, `<mask id="__ID__" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600"><rect x="-100" y="-100" width="600" height="600" fill="#fff"/><path d="${toonHeadPath(headKindOf(st), '_hat', [])}" fill="#000"/></mask>`);
    f += g(drawEars(ctx, st, F), { mask: ctx.url(k) });
  }
  add('hairFront', cast + keep(f, cutInk));
}
