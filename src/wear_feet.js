/* ===== wear_feet.js — socks & shoes =====
   Front view, light from the upper left (same as the cel shadows on clothes): every shoe gets its shadow on the
   right and its highlight on the upper left of the toe — the same side on both feet, never mirrored. */

/* ---------- socks ---------- */
/* scale an absolute path (as smooth() writes it) about a point; patterns stay in register with the leg */
function scalePath(d, cx, cy, k) {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${r1(cx + (x - cx) * k)},${r1(cy + (y - cy) * k)}`);
}
/* the foot of a sock is the paw itself, a little bigger, so the bare paw never peeks out around it */
function sockFoot(K, sd) {
  const f = toonFoot(K, sd), cx = CX + sd * (K.ac + 1);
  return { d: scalePath(f.d, cx, 680, 1.05), toes: scalePath(f.toes, cx, 680, 1.05) };
}
const isShod = st => !!(st.wear && st.wear.shoes);
/* the shade down the side of a leg away from the light: it follows the leg and, on a bare or stockinged foot, runs on
   round the ankle and the paw */
function legSide(K, sd, y0, y1, o = {}) {
  const add = o.add ?? 0, w = o.w ?? 7, right = y => { const e = legEdgeAt(K, y, add); return sd > 0 ? CX + e.o : CX - e.i; }, L = [], R = [];
  for (let y = y0; y <= y1; y += 14) { const k = clamp((y - y0) / 60, .55, 1); L.push([right(y) - w * k * (1 + .16 * Math.sin((y - y0) / 23)), y]); R.push([right(y) + 5, y]); }
  if (o.foot) { const x = CX + sd * (K.ac + 1), f = K.aw; L.push([x + f * .52, 664], [x + f * .74, 682], [x + f * .62, 698], [x + f * .2, 714]); R.push([x + f + 24, 660], [x + f + 34, 690], [x + f + 20, 720]); }
  return smooth([...L.map((p, i) => i ? p : [...p, 1]), ...R.reverse()]);
}
function sockShape(env, it, y0, o = {}) {
  const { K, ctx, st } = env, shod = isShod(st), col = it.c1, lc = lineOf(col), add = o.add ?? 1.5, ribH = o.ribH || 9;
  let s = '';
  for (const sd of [-1, 1]) {
    const X = dx => CX + sd * dx, y1 = shod ? 682 : 672, e0 = legEdgeAt(K, y0, add), m0 = (e0.i + e0.o) / 2, bow = 2.2;
    // the top edge goes round the leg
    const ys = []; for (let y = y0 + 12; y < y1; y += 14) ys.push(y); ys.push(y1);
    const bd = smooth([[X(e0.i), y0, 1], [X(m0), y0 + bow], [X(e0.o), y0, 1], ...ys.map(y => [X(legEdgeAt(K, y, add).o), y, y === y1 ? 1 : 0]), ...ys.slice().reverse().map(y => [X(legEdgeAt(K, y, add).i), y, y === y1 ? 1 : 0])]), sid = ctx.shape(bd);
    const F = shod ? null : sockFoot(K, sd), fid = F ? ctx.shape(F.d) : null;
    const ring = (y, h, c, op) => path(smooth([[X(e0.i - 4), y - .6, 1], [X(m0), y + bow], [X(e0.o + 4), y - .6, 1], [X(e0.o + 4), y + h - .6, 1], [X(m0), y + h + bow], [X(e0.i - 4), y + h - .6, 1]]), { fill: c, opacity: op });
    let ex = o.inner ? o.inner(sd) : '';
    if (o.rib !== false) { let r = ''; for (let k = .07; k < 1; k += .105) { const x = X(lerp(e0.i, e0.o, k)), q = 1 - (2 * k - 1) * (2 * k - 1); r += `M${r1(x)},${r1(y0 + bow * q + 1)}V${r1(y0 + ribH + bow * q)}`; }
      ex += ring(y0, ribH, shadeOf(col, .07)) + (o.stripes ? '' : evenLine(r, lc, 1, { opacity: .38 })) + path(smooth([[X(e0.i - 4), y0 + ribH, 1], [X(m0), y0 + ribH + bow + .6], [X(e0.o + 4), y0 + ribH, 1]], false), { fill: 'none', stroke: lc, 'stroke-width': 1.2, opacity: .5 }); if (o.stripes) ex += o.stripes.map(([dy, c, h]) => ring(y0 + dy, h || 4, c)).join('') + evenLine(r, lc, 1, { opacity: .3 }); }
    // the long ribs of the knit, the wrinkles where it bends at the ankle
    if (o.knit !== false) { const at = (k, y) => { const e = legEdgeAt(K, y, add); return X(lerp(e.i, e.o, k)); }; let r = ''; for (const k of [.24, .5, .76]) r += `M${r1(at(k, y0 + ribH + 3))},${y0 + ribH + 4}L${r1(at(k, 640))},${Math.max(y0 + ribH + 6, 640)}L${r1(at(k, 664))},664`; if (y0 < 630) ex += evenLine(r, lc, 1, { opacity: .16 }); }
    if (o.wrinkle !== false && y0 < 652) { const e = legEdgeAt(K, 658, add); ex += ln(`M${X(e.i - 1)},653Q${X(e.i + 6)},658 ${X(e.i + 12)},657M${X(e.o + 1)},660Q${X(e.o - 7)},665 ${X(e.o - 14)},663M${X(e.i)},664Q${X(e.i + 4)},667 ${X(e.i + 8)},667`, lc, 1.25, { opacity: .42 }); }
    ex += path(legSide(K, sd, y0 - 3, y1 + 6, { add, foot: !!F }), shadowFill(.12)) + path(smooth([[X(e0.i - 4), y0 - 6, 1], [X(e0.o + 4), y0 - 6, 1], [X(e0.o + 4), y0 + 1.4, 1], [X(m0), y0 + bow + 1.8], [X(e0.i - 4), y0 + 1.4, 1]]), { fill: litOf(col), opacity: toHsl(col)[2] > .93 ? 0 : .6 });
    const fill = id => use(id, { fill: F ? col : softFill(ctx, col) }) + (it.patUrl ? use(id, { fill: it.patUrl }) : '');
    // it grips the leg a little: the fur is in shade along its edge
    s += path(smooth([[X(e0.i + .6), y0 - 4, 1], [X(m0), y0 - 2.4], [X(e0.o - .6), y0 - 4, 1], [X(e0.o - .6), y0 + 1, 1], [X(e0.i + .6), y0 + 1, 1]]), shadowFill(.13));
    if (F) {
      // over a bare paw the sock is one silhouette: both outlines under both fills, the cuff part in front of the foot
      s += use(sid, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' }) + use(fid, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' })
        + g(fill(fid) + fill(sid) + ex, { 'clip-path': ctx.clipAll([bd, F.d]) })
        + ln(F.toes, lc, 1.7, { opacity: .5 }) + path(smooth([[X(e0.i - .8), y0 - .6], [X(m0), y0 + bow - .6], [X(e0.o + .8), y0 - .6]], false), { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linecap': 'round' });
    } else s += g(fill(sid) + ex, { 'clip-path': ctx.clipUse(sid) }) + use(sid, { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
  }
  return s;
}
/* argyle, laid out on each leg: one column of diamonds down the middle, halves at the sides, fine lines crossing them */
function argyle(env, it, y0) {
  if (it.pat !== 'argyle') return sockShape(env, it, y0);
  const { K } = env, plain = Object.assign({}, it, { patUrl: null }), line = lighten(it.c1, .72);
  const inner = sd => { const e = legEdgeAt(K, 640), m = CX + sd * (e.i + e.o) / 2, w = (e.o - e.i) * .42, h = w * 1.36; let s = '', l = '';
    for (let y = y0 + 9 + h; y < 706; y += h * 2) { for (const dx of [0, -2 * w, 2 * w]) s += `M${r1(m + dx)},${r1(y - h)}L${r1(m + dx + w)},${r1(y)}L${r1(m + dx)},${r1(y + h)}L${r1(m + dx - w)},${r1(y)}Z`; }
    for (let y = y0 + 9 - h; y < 712; y += h * 2) for (const dx of [-w, w]) l += `M${r1(m + dx - w)},${r1(y)}L${r1(m + dx + w)},${r1(y + 2 * h)}M${r1(m + dx + w)},${r1(y)}L${r1(m + dx - w)},${r1(y + 2 * h)}`;
    return path(s, { fill: it.pc }) + ln(l, line, .95, { opacity: .9, pen: false }); };
  return sockShape(env, plain, y0, { inner, knit: false });
}
ITEMS.socks.push(
  { id: 'ankle', name: '短袜', c1: '#ffffff', pat: 'none', pc: '#ff8fab', tags: ['casual', 'sporty', 'cute', 'summer'], draw: (env, it) => sockShape(env, it, 638, { ribH: 8 }) },
  { id: 'crew', name: '中筒袜', c1: '#f4efe6', pat: 'none', pc: '#ffffff', tags: ['casual', 'preppy', 'workwear'], draw: (env, it) => sockShape(env, it, 612, { ribH: 12 }) },
  { id: 'argyle', name: '菱格袜', c1: '#2f3d66', pat: 'argyle', pc: '#c9374b', tags: ['preppy', 'classic', 'vintage'], draw: (env, it) => argyle(env, it, 610) },
  { id: 'tube', name: '运动长筒袜', c1: '#ffffff', c2: '#c9374b', pat: 'none', pc: '#ffffff', tags: ['sporty', 'vintage', 'street'],
    draw: (env, it) => sockShape(env, it, 566, { ribH: 27, stripes: [[6, it.c2, 4.4], [14, '#23396b', 4.4]] }) },
  { id: 'knee', name: '及膝袜', c1: '#2b2733', pat: 'none', pc: '#ffffff', tags: ['preppy', 'cute', 'sweet', 'classic'], draw: (env, it) => sockShape(env, it, 564, { ribH: 10 }) },
  { id: 'thigh', name: '过膝袜', c1: '#f7f2fb', pat: 'none', pc: '#ff8fab', tags: ['cute', 'sweet', 'fantasy'],
    draw: (env, it) => {
      const { K, ctx } = env, e = legEdgeAt(K, 512, 1.5), lc = lineOf(it.c1);
      // a frill of lace round the top, a ribbon threaded through it
      const top = both(s => laceRow(k => [X_(s, lerp(e.i, e.o, (k + 1) / 2)), 509 + 2 * (1 - k * k)], 8, 3.4, '#fffdfb', lc)), band = both(s => path(smooth([[X_(s, e.i - .4), 514.6], [X_(s, (e.i + e.o) / 2), 516.8], [X_(s, e.o + .4), 514.6]], false), { fill: 'none', stroke: lineOf('#ff7a9c'), 'stroke-width': 5 }) + path(smooth([[X_(s, e.i - .4), 514.6], [X_(s, (e.i + e.o) / 2), 516.8], [X_(s, e.o + .4), 514.6]], false), { fill: 'none', stroke: '#ff7a9c', 'stroke-width': 3 }));
      return top + sockShape(env, it, 512, { ribH: 8, rib: false }) + band + both(s => ribbonBow(ctx, X_(s, e.o - 9), 516, .38, '#ff7a9c', { sw: 1.5, tail: 1.3 }));
    } },
  { id: 'tights', name: '连裤袜', c1: '#2b2733', pat: 'none', pc: '#ffffff', tags: ['elegant', 'classic', 'winter', 'office'],
    draw: (env, it) => {
      const { K, ctx } = env, shod = isShod(env.st), lc = lineOf(it.c1); let s = '';
      for (const sd of [-1, 1]) {
        // leg and foot are painted opaque and then made sheer together, so their overlap doesn't double up
        const parts = [legPath(K, sd, { top: .6, thigh: .6, knee: .6, calf: .6, ankle: .6 }, shod ? 684 : 676)];
        if (!shod) parts.push(sockFoot(K, sd).d);
        s += g(parts.map(d => path(d, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' })).join('') + parts.map(d => path(d, { fill: it.c1 })).join('') + g(path(legSide(K, sd, 470, 688, { foot: !shod, w: 9 }), { fill: lc, opacity: .38 }), { 'clip-path': ctx.clipAll(parts) }), { opacity: .88 });
        if (!shod) s += ln(sockFoot(K, sd).toes, lc, 1.7, { opacity: .7 });
      }
      // sheer sheen down the thigh and the shin, on the lit (left) side of each leg
      const at = (sd, y, k) => { const e = legEdgeAt(K, y); return sd < 0 ? CX - lerp(e.o, e.i, k) : CX + lerp(e.i, e.o, k); };
      return s + sheen([-1, 1].flatMap(sd => [[at(sd, 500, .2), 500, at(sd, 572, .26), 572, 3], [at(sd, 588, .22), 588, at(sd, 652, .3), 652, 2.6]]), .22);
    } },
  { id: 'loose', name: '泡泡袜', c1: '#ffffff', pat: 'none', pc: '#ffd1dc', tags: ['cute', 'street', 'vintage'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), shod = isShod(env.st);
      // slouched rolls stacked round the ankle, each one lying over the next
      const Ys = [598, 613, 628, 643, 658, 673], one = sd => Ys.slice(0, -1).map((_, i) => 4 - i).map(i => { const y0 = Ys[i], y1 = Ys[i + 1], e = legEdgeAt(K, (y0 + y1) / 2), fat = 6 + i * 1.2, a = e.i - fat, b = e.o + fat, m = (a + b) / 2, X = d => CX + sd * d, sl = (i % 2 ? 1.6 : -1.2);
        const d = smooth([[X(a + 4), y0 + sl], [X(m), y0 + 3.4], [X(b - 4), y0 - sl], [X(b), y0 + 7], [X(b - 2.6), y1 + 1.6 - sl], [X(m), y1 + 6], [X(a + 2.6), y1 + 1.6 + sl], [X(a), y0 + 7]]), r = Math.max(X(a), X(b)), l = Math.min(X(a), X(b));
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.1, noMask: true, extra: path(`M${r - 9},${y0 - 4}h20v${y1 - y0 + 16}h-24z`, shadowFill(.12)) + path(smooth([[l - 3, y1 - 4], [X(m), y1 + 1], [r + 3, y1 - 5], [r + 3, y1 + 9], [l - 3, y1 + 9]]), shadowFill(.08)) + ln(`M${r1(lerp(l, r, .2))},${y0 + 5}q3,4 1,8M${r1(lerp(l, r, .46))},${y0 + 7}q-2,4 1,8M${r1(lerp(l, r, .7))},${y0 + 5}q2,4 -1,9`, lc, 1.1, { opacity: .34 }) }); }).join('');
      return (shod ? '' : sockShape(env, it, 650, { rib: false, knit: false, wrinkle: false })) + one(-1) + one(1);
    } },
);

/* ---------- shoes ---------- */
/* Frame of one shoe: centred on the paw, wide enough to hold it, but always leaving a gap between the two shoes.
   o(d): x of an offset d from the centre line on this side (mirrors with the foot) — for construction lines.
   L(u): screen x relative to the shoe centre (does NOT mirror) — for light: highlights and shadows. */
function shoeFrame(K, sd) {
  const a = K.ac, c = a + 1, hw = Math.min(c - 2, K.aw + 13), cx = CX + sd * c;
  // P: a shape from points given relative to the shoe's centre line, mirrored with the foot. LP: the same, not mirrored
  const P = (pts, closed = true) => smooth(pts.map(([x, y, k]) => [cx + sd * x, y, k]), closed), LP = (pts, closed = true) => smooth(pts.map(([x, y, k]) => [cx + x, y, k]), closed);
  return { sd, K, a, c, hw, aw: K.aw, cx, o: d => CX + sd * d, L: u => cx + u, P, LP };
}
const FLOOR = 712.8;
/* where the shaft of a boot ends round the leg: it stands off it a little, but stays inside trousers worn over it */
function shaftAt(F, top, flare) {
  const { K, c } = F, e = legEdgeAt(K, top), under = K.legs && K.legs.hem > top + 14, fl = under ? Math.min(flare, K.legs.ease * .6 - 1.4) : flare;
  return { l: e.i - fl - c, r: e.o + fl - c };
}
/* a sole seen from in front: a thick band that curves round the toe. h: height, wide: how far it stands out */
function shoeSole(ctx, F, h, col, o = {}) {
  const { hw, P, LP } = F, w = o.wide ?? .8, T = FLOOR - h, lc = o.line || lineOf(col);
  const d = P([[-hw - w, T, 1], [-hw * .5, T + 2.2], [0, T + 3], [hw * .5, T + 2.2], [hw + w, T, 1], [hw + w + .9, T + h * .45], [hw + w - 1.4, FLOOR - 2.4], [hw * .5, FLOOR - .5], [0, FLOOR], [-hw * .5, FLOOR - .5], [-hw - w + 1.4, FLOOR - 2.4], [-hw - w - .9, T + h * .45]]);
  return paint(ctx, d, col, { sw: 2.3, shade: false, noMask: true, line: lc, edge: o.edge ?? .5, light: o.light, extra: path(LP([[hw * .5, T - 3, 1], [hw * .3, FLOOR + 4, 1], [hw + 8, FLOOR + 4, 1], [hw + 8, T - 3, 1]]), shadowFill(.13)) + path(LP([[-hw - 4, FLOOR - h * .3], [0, FLOOR - h * .16], [hw + 4, FLOOR - h * .34], [hw + 4, FLOOR + 5], [-hw - 4, FLOOR + 5]]), shadowFill(.1)) + (o.extra || '') });
}
/* the upper of a shoe: a dome lit from the upper left. inner: what is drawn on it, o.lit: strength of the light */
function shoeUpper(ctx, F, d, col, inner = '', o = {}) {
  const { hw, L } = F, lc = o.line || lineOf(col), k = 'shoe-' + col.slice(1), id = ctx.shape(d), lit = o.lit ?? 1;
  ctx.def(k, `<radialGradient id="__ID__" cx=".36" cy=".52" r=".66"><stop offset="0" stop-color="${lighten(col, .17 * lit)}"/><stop offset=".55" stop-color="${lighten(col, .06 * lit)}"/><stop offset="1" stop-color="${col}"/></radialGradient>`);
  const y = o.low ?? 694, toe = path(`M${L(-hw - 3)},${y}Q${L(-hw * .3)},${y + 8} ${L(hw * .5)},${y + 3.6}Q${L(hw * .82)},${y} ${L(hw + 3)},${y - 10}V720H${L(-hw - 3)}Z`, shadowFill(.13)) + path(`M${L(hw * .5)},600Q${L(hw * .46)},676 ${L(hw * .7)},712H${L(hw + 9)}V600Z`, shadowFill(.13));
  return underInk(id, lc, 2.4) + g(use(id, { fill: o.flat ? softFill(ctx, col) : ctx.url(k) }) + (o.pat ? use(id, { fill: o.pat }) : '') + toe + inner, { 'clip-path': ctx.clipUse(id) }) + edgeLight(d, col, { sw: 2.4, op: .6 }) + use(id, { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
}
/* the light on a polished toe, as in the reference: a soft oval left of the middle on both shoes, a small glint beside it */
function toeLight(F, y, col, kind = 'polished') {
  const { hw, LP, L } = F, c = kind === 'patent' ? mix(col, '#ffffff', .86) : kind === 'polished' ? mix(col, '#ffffff', .7) : kind === 'satin' ? '#ffffff' : lighten(col, .36), op = kind === 'satin' ? .5 : kind === 'leather' ? .85 : .95;
  return path(LP([[-hw * .64, y + .8], [-hw * .5, y - 2.1], [-hw * .26, y - 2.4], [-hw * .1, y - .4], [-hw * .22, y + 1.9], [-hw * .5, y + 2.6]]), { fill: c, opacity: op }) + (kind === 'leather' ? '' : ell(L(hw * .1), y + .5, 2, .85, { fill: c, opacity: op * .7 }));
}
/* the rounded crown of the toe catches more light than its sides */
const crown = (F, y0, y1, col, k = .13) => path(F.LP([[-F.hw * .74, y0], [-F.hw * .68, lerp(y0, y1, .6)], [-F.hw * .34, y1 - .6], [F.hw * .08, y1], [F.hw * .44, y1 - 2.4], [F.hw * .62, lerp(y0, y1, .5)], [F.hw * .64, y0], [0, y0 - 4]]), { fill: lighten(col, k) });
/* crossed laces between two rows of holes. rows of [y, half width], c: their colour */
function laces(F, rows, c, o = {}) {
  const { L } = F, l = mix(lineOf(c), '#7a4a34', .45), w = o.w ?? 3.1, seg = [];
  for (let i = 0; i < rows.length - 1; i++) { const [y0, a] = rows[i], [y1, b] = rows[i + 1], A = `M${r1(L(-a))},${r1(y0)}L${r1(L(b))},${r1(y1)}`, B = `M${r1(L(a))},${r1(y0)}L${r1(L(-b))},${r1(y1)}`; seg.push(...(i % 2 ? [A, B] : [B, A])); }
  const strand = d => path(d, { fill: 'none', stroke: l, 'stroke-width': w + 1.7, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  const holes = o.eyelet ? path(rows.map(([y, a]) => disc(L(-a), y, 2.1) + disc(L(a), y, 2.1)).join(''), { fill: o.eyelet, stroke: lineOf(o.eyelet), 'stroke-width': 1 }) : '';
  return path(seg.join(''), { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': w + 1.4, 'stroke-linecap': 'round', opacity: shadowAt(.16), style: MULTIPLY, transform: 'translate(.6,1.7)' }) + holes + seg.map(strand).join('');
}
/* a tied bow at the top of the lacing */
function laceBow(F, y, c, k = 1) {
  const { L } = F, l = mix(lineOf(c), '#7a4a34', .45), d = `M${L(0)},${y}C${L(-5 * k)},${y - 6 * k} ${L(-12 * k)},${y - 4 * k} ${L(-10 * k)},${y + 1.6 * k}C${L(-8.6 * k)},${y + 4.4 * k} ${L(-3 * k)},${y + 2 * k} ${L(0)},${y}C${L(5 * k)},${y - 6 * k} ${L(12 * k)},${y - 4 * k} ${L(10 * k)},${y + 1.6 * k}C${L(8.6 * k)},${y + 4.4 * k} ${L(3 * k)},${y + 2 * k} ${L(0)},${y}M${L(-.6)},${y}Q${L(-4 * k)},${y + 5 * k} ${L(-6.4 * k)},${y + 9 * k}M${L(.6)},${y}Q${L(4 * k)},${y + 5 * k} ${L(5.6 * k)},${y + 9.6 * k}`;
  return path(d, { fill: 'none', stroke: l, 'stroke-width': 3.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
}
/* one pair: floor shadows first, then each shoe (drawn by fn) */
function shoePair(env, it, fn) {
  const { K } = env; let s = '';
  for (const sd of [-1, 1]) { const F = shoeFrame(K, sd); s += ell(F.cx + 1, 712.4, F.hw + 4, 3.4, { fill: '#3b1a1f', opacity: .17 }); }
  for (const sd of [-1, 1]) s += fn(shoeFrame(K, sd));
  return s;
}
/* what shows inside a low-cut shoe's opening: the sock if one is worn, otherwise the paw. d: the shape of the opening */
function instep(env, d, shoe) {
  const { st, ctx } = env, sk = st.wear && st.wear.socks ? itemOf('socks', st.wear.socks) : null, col = sk ? sk.c1 : furColors(st).foot, ys = d.match(/,(\d+(\.\d+)?)/g).map(v => +v.slice(1)), y0 = Math.min(...ys);
  // an empty shoe: the back of its opening, with an edge of its own, and the dark inside
  if (ctx.ghost) return path(d, { fill: 'none', stroke: lineOf(shoe), 'stroke-width': 7.4, 'stroke-linejoin': 'round' }) + path(d, { fill: mix(darken(shoe, .62), '#2c1d1f', .45), stroke: shadeOf(shoe, .1), 'stroke-width': 3.4, 'stroke-linejoin': 'round' });
  return path(d, { fill: col }) + path(d, shadowFill(.13)) + path(`${d}`, shadowFill(.12, { 'clip-path': ctx.clip(`M0,${y0 - 9}H400V${r1(y0 + 5.4)}H0Z`) }));
}
/* outline of a low shoe: from the ankle round the dome of the toe down to the sole. top: height at the ankle, T: upper edge of the sole */
const lowUpper = (F, top, T, throat, o = {}) => { const { aw, hw, P } = F, k = o.ankle ?? 2.8; return P([[-aw - k, top, 1], [-aw - k - 2.6, top + 9], [-hw + 2.2, 681], [-hw, 691], [-hw + .4, T - 2], [-hw + 1, T + 1.6, 1], [0, T + 4.4], [hw - 1, T + 1.6, 1], [hw - .4, T - 2], [hw, 691], [hw - 2.2, 681], [aw + k + 2.6, top + 9], [aw + k, top, 1], ...throat]); };
/* outline of a boot: shaft, ankle, toe */
const bootUpper = (F, top, T, o = {}) => { const { aw, hw, P } = F, s = shaftAt(F, top, o.flare ?? 4), m = (s.l + s.r) / 2, dip = o.dip ?? 2.4; return { ...s, d: P([[s.l, top, 1], [s.l + .3, lerp(top, 656, .5)], [-aw - (o.ankle ?? 3.4), 658], [-hw + 3.6, 676], [-hw, 690], [-hw + .4, T - 2], [-hw + 1, T + 1.6, 1], [0, T + 4.4], [hw - 1, T + 1.6, 1], [hw - .4, T - 2], [hw, 690], [hw - 3.6, 676], [aw + (o.ankle ?? 3.4), 658], [s.r - .3, lerp(top, 656, .5)], [s.r, top, 1], [m, top + dip]]) }; };

ITEMS.shoes.push(
  { id: 'maryjane', name: '玛丽珍鞋', c1: '#231e26', pat: 'none', pc: '#ffffff', tags: ['cute', 'preppy', 'sweet', 'classic'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, sd, L } = F, col = it.c1, lc = lineOf(col), up = lighten(col, .1), T = 700;
      const hole = P([[-aw + 1.6, 664], [0, 661], [aw - 1.6, 664], [aw - .4, 673], [aw - 5, 680.6], [0, 682.4], [-aw + 5, 680.6], [-aw + .4, 673]]);
      const upper = lowUpper(F, 656, T, [[aw - 1, 659], [0, 662], [-aw + 1, 659]]);
      // the strap over the instep, its end run through a buckle on the outer side
      const strap = P([[-aw - 3.6, 658.6, 1], [-aw * .4, 654.6], [aw * .4, 654.4], [aw + 3.4, 658, 1], [aw + 6, 667.6, 1], [aw * .4, 663.4], [-aw * .4, 663.4], [-aw - 5.4, 667.4, 1]]);
      const bx = F.o(F.a + aw + 1.6), metal = '#e6ddd2', bk = 'M-3.9,-5.4h7.8v10.8h-7.8z', tf = { transform: `translate(${r1(bx)},662.4) rotate(${sd * 14})` };
      return shoeSole(ctx, F, 13, darken(col, .12), { extra: ln(LP([[-hw, T + 3.4], [0, T + 6], [hw, T + 3.4]], false), mix(col, '#ffffff', .55), 1.2, { pen: false, opacity: .8 }) })
        + shoeUpper(ctx, F, upper, col, crown(F, 676, 694, col, .14) + toeLight(F, 688.6, col, 'patent'), { pat: it.patUrl }) + instep(env, hole, it.c1) + path(hole, { fill: 'none', stroke: lc, 'stroke-width': 2.1 }) + ln(P([[-aw + 5.4, 683], [0, 684.8], [aw - 5.4, 683]], false), lighten(col, .34), 1.2, { opacity: .7 })
        + path(strap, shadowFill(.18, { transform: 'translate(.6,2.4)' })) + paint(ctx, strap, up, { sw: 2, edge: .4, shade: false, noMask: true, pat: it.patUrl }) + ln(LP([[-aw * .9, 658], [-aw * .3, 656.6], [aw * .4, 656.8]], false), mix(col, '#ffffff', .75), 1.4, { opacity: .8 })
        + g(path(bk, { fill: 'none', stroke: lineOf('#8a8078'), 'stroke-width': 4.2, 'stroke-linejoin': 'round' }) + path(bk, { fill: col, stroke: metal, 'stroke-width': 2.3, 'stroke-linejoin': 'round' }) + path('M-3.4,0H2', { stroke: metal, 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + path('M-3.8,3.4V-5.2H1.6', { fill: 'none', stroke: '#fff', 'stroke-width': .9, opacity: .9 }), tf);
    }) },
  { id: 'canvas', name: '高帮帆布鞋', c1: '#2a252c', c2: '#fbf5ea', pat: 'none', pc: '#ffffff', tags: ['street', 'casual', 'vintage', 'sporty'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, P, LP, L } = F, col = it.c1, lc = lineOf(col), rub = it.c2, rl = mix(lineOf(rub), '#6a3a2c', .35), T = 700, U = bootUpper(F, 630, T, { flare: 4.4 }), top = 630, dk = shadeOf(col, .24);
      const cap = LP([[-hw + 1.4, T + 1, 1], [-hw + 2.4, 694], [-hw * .56, 687.4], [0, 685], [hw * .56, 687.4], [hw - 2.4, 694], [hw - 1.4, T + 1, 1], [0, T + 4]]);
      // the tongue stands up behind the laces, the two facings run down either side of it
      const tongue = LP([[-7.4, top + 8, 1], [-7.6, top - 1], [-5, top - 4.4], [0, top - 5.4], [5, top - 4.4], [7.6, top - 1], [7.4, top + 8, 1], [5.6, 686, 1], [-5.6, 686, 1]]);
      const fac = s => ln(`M${L(s * 8.4)},${top + 1}Q${L(s * 7.4)},${top + 26} ${L(s * 7)},684`, lc, 1.7, { opacity: .85, pen: false }) + stitch(`M${L(s * 15)},${top + 3}Q${L(s * 13)},${top + 28} ${L(s * 13.4)},682`, lighten(col, .34), .9, { opacity: .7 });
      return shoeSole(ctx, F, 13, rub, { line: rl, extra: path(LP([[-hw - 2, T + 5.4], [0, T + 8], [hw + 2, T + 5.4]], false), { fill: 'none', stroke: it.c1, 'stroke-width': 1.5, opacity: .85 }) })
        + shoeUpper(ctx, F, U.d, col, fac(-1) + fac(1) + ln(LP([[U.l * 1.1, top + 5], [0, top + 7.4], [U.r * 1.1, top + 5]], false), lighten(col, .3), 1, { opacity: .5, pen: false }), { flat: true, pat: it.patUrl, low: 708 })
        + paint(ctx, tongue, dk, { sw: 1.9, edge: .6, shade: false, noMask: true, extra: path(LP([[-10, top - 1], [0, top + 3], [10, top - 1], [10, top + 9], [-10, top + 9]]), shadowFill(.14)) })
        + laces(F, [[top + 6, 9.4], [top + 17.6, 9], [top + 29, 9], [top + 40.4, 9], [top + 51, 8.6]], '#fbf5ea', { eyelet: '#c9c2b6' })
        + g(path(cap, { fill: rub }) + path(LP([[hw * .5, 684], [hw * .62, 706], [hw + 4, 706], [hw + 4, 684]]), shadowFill(.07)) + path(LP([[-hw, 697.6], [0, 701.6], [hw, 697.6], [hw, 708], [-hw, 708]]), shadowFill(.09)), { 'clip-path': ctx.clip(cap) }) + path(cap, { fill: 'none', stroke: rl, 'stroke-width': 2, 'stroke-linejoin': 'round' });
    }) },
  { id: 'loafer', name: '便士乐福鞋', c1: '#7e2229', pat: 'none', pc: '#ffffff', tags: ['preppy', 'classic', 'office', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP } = F, col = it.c1, lc = lineOf(col), up = lighten(col, .13), T = 700.8;
      const upper = lowUpper(F, 657, T, [[aw - 1, 668.4], [0, 672], [-aw + 1, 668.4]]);
      // tongue standing up over the instep, the plug below it with its raised seam, and the strap across both
      const tongue = P([[-aw + .4, 670, 1], [-aw * .62, 661.6], [0, 657.6], [aw * .62, 661.6], [aw - .4, 670, 1], [aw * .5, 674], [-aw * .5, 674]]);
      const plug = [[-hw + 9, 673, 1], [-hw + 8.4, 681], [-hw * .42, 688.4], [0, 690.6], [hw * .42, 688.4], [hw - 8.4, 681], [hw - 9, 673, 1]], pd = P([...plug, [0, 670]]);
      const strap = P([[-hw + 5, 669.6, 1], [0, 665.8], [hw - 5, 669.6, 1], [hw - 3.4, 678.4, 1], [0, 675], [-hw + 3.4, 678.4, 1]]);
      const slot = P([[-6.6, 669.6], [-3.4, 670.8], [0, 670.4], [3.4, 670.8], [6.6, 669.6], [7, 673.6], [3.4, 672.8], [0, 672.6], [-3.4, 672.8], [-7, 673.6]]);
      return instep(env, P([[-aw - 1, 657], [0, 653], [aw + 1, 657], [aw - 2, 676], [0, 680], [-aw + 2, 676]]), it.c1) + shoeSole(ctx, F, 12, darken(mix(col, '#4a2c22', .5), .3), { extra: ln(P([[-hw, T + 2.4], [0, T + 5], [hw, T + 2.4]], false), lighten(col, .2), 1.2, { pen: false, opacity: .8 }) + stitch(P([[-hw + 1, T + 7], [0, T + 9.2], [hw - 1, T + 7]], false), lighten(col, .3), .8, { opacity: .55 }) })
        + shoeUpper(ctx, F, upper, col, path(pd, shadowFill(.12, { transform: 'translate(.6,1.8)' })) + path(pd, { fill: lighten(col, .05) }) + ln(P(plug, false), lc, 1.6, { pen: false }) + stitch(P([[-hw + 11, 676], [-hw + 10.4, 680.6], [-hw * .38, 686.4], [0, 688.4], [hw * .38, 686.4], [hw - 10.4, 680.6], [hw - 11, 676]], false), lighten(col, .36), .9) + toeLight(F, 694.4, col), { pat: it.patUrl })
        + paint(ctx, tongue, up, { sw: 1.8, edge: .5, shade: false, extra: path(P([[-aw, 668], [0, 664.6], [aw, 668], [aw, 676], [-aw, 676]]), shadowFill(.13)) }) + ln(P([[-aw * .5, 662.3], [0, 660.4], [aw * .5, 662.3]], false), lighten(col, .52), 1.3, { opacity: .9 })
        + path(strap, shadowFill(.18, { transform: 'translate(.7,2.4)', 'clip-path': ctx.clip(upper) })) + paint(ctx, strap, col, { sw: 1.8, edge: .85, shade: false, extra: path(LP([[-hw * .56, 665], [-hw * .44, 665], [-hw * .4, 680], [-hw * .54, 680]]), { fill: '#fff', opacity: .32 }) + path(LP([[hw * .34, 665], [hw * .42, 665], [hw * .46, 680], [hw * .36, 680]]), { fill: '#fff', opacity: .16 }) }) + path(slot, { fill: mix(lc, '#000000', .3) }) + ln(P([[-6.4, 674.4], [0, 673.6], [6.4, 674.4]], false), lighten(col, .4), 1, { opacity: .7 });
    }) },
  { id: 'mocboot', name: '复古工装靴', c1: '#c8863c', c2: '#f4e6c8', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'street', 'autumn'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, P, LP, L } = F, col = it.c1, lc = lineOf(col), top = 622, T = 699, U = bootUpper(F, top, T, { flare: 5.6, ankle: 5 }), th = lighten(col, .5), wedge = it.c2;
      // the moccasin toe: a raised seam round the plug, thick thread over it
      const moc = [[-hw * .78, 692], [-hw * .74, 681], [-hw * .4, 675.4], [0, 674], [hw * .4, 675.4], [hw * .74, 681], [hw * .78, 692]];
      const tongue = LP([[-7.6, top + 10, 1], [-8, top - 1], [-5, top - 4.6], [0, top - 5.6], [5, top - 4.6], [8, top - 1], [7.6, top + 10, 1], [6, 676, 1], [-6, 676, 1]]);
      const fac = s => ln(`M${L(s * 8.6)},${top + 1}Q${L(s * 7.6)},${top + 30} ${L(s * 8)},672L${L(s * 13)},677`, lc, 1.8, { opacity: .85, pen: false }) + stitch(`M${L(s * 15.4)},${top + 3}Q${L(s * 14.4)},${top + 30} ${L(s * 15)},670`, th, 1);
      const pad = path(LP([[U.l - 2, top - 3], [0, top], [U.r + 2, top - 3], [U.r + 2, top + 7.4], [0, top + 10.6], [U.l - 2, top + 7.4]]), { fill: darken(col, .2) }) + ln(LP([[U.l - 1, top + 7.6], [0, top + 10.6], [U.r + 1, top + 7.6]], false), lc, 1.6, { pen: false, opacity: .8 });
      return shoeSole(ctx, F, 13.6, wedge, { line: mix(lineOf(wedge), lc, .5), wide: 1.4, extra: stitch(LP([[-hw - 1, T + 2.6], [0, T + 5.4], [hw + 1, T + 2.6]], false), darken(wedge, .4), 1) + ln(LP([[-hw, T + 8.4], [0, T + 11], [hw, T + 8.4]], false), darken(wedge, .3), 1, { opacity: .5, pen: false }) })
        + shoeUpper(ctx, F, U.d, col, pad + crown(F, 682, 694, col, .14) + fac(-1) + fac(1) + ln(P(moc, false), lc, 2, { pen: false, opacity: .9 }) + stitch(P(moc.map(([x, y]) => [x * 1.13, y - 2.2]), false), th, 1.2) + toeLight(F, 687.4, col, 'leather'), { pat: it.patUrl })
        + paint(ctx, tongue, mix(col, '#7a4a1c', .34), { sw: 1.9, edge: .6, shade: false, noMask: true, extra: path(LP([[-10, top], [0, top + 4], [10, top], [10, top + 10], [-10, top + 10]]), shadowFill(.14)) })
        + laces(F, [[top + 8, 9.8], [top + 19.4, 9.6], [top + 30.8, 9.4], [top + 42, 9.2], [top + 52, 8.6]], '#fbf3e2', { eyelet: '#c99a3a', w: 3.2 });
    }) },
  { id: 'brogue', name: '布洛克牛津鞋', c1: '#8a5230', pat: 'none', pc: '#ffffff', tags: ['classic', 'office', 'preppy', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), pin = mix(lc, col, .12), T = 702, dk = darken(col, .24);
      const upper = lowUpper(F, 658, T, [[aw - 2, 656.4], [0, 660], [-aw + 2, 656.4]]);
      // wing tip: the cap runs back along both sides in a point; its pinked edge and the punched holes beside it
      const W = [[-hw - 2, 684], [-hw * .62, 688.6], [-hw * .3, 685], [0, 678.6, 1], [hw * .3, 685], [hw * .62, 688.6], [hw + 2, 684]], wd = P([...W, [hw + 3, 710, 1], [-hw - 3, 710, 1]]);
      const holes = (dy, r, st) => { let d = ''; const cu = pathRuns(pathCubics(P(W, false))[0], 3); for (const run of cu) for (let i = 0; i < run.length; i++) { const p = run[i]; if (i % st === 0) d += disc(p.x, p.y + dy, r); } return d; };
      let med = ''; for (const [x, y] of [[0, 0], [-3.2, 1.6], [3.2, 1.6], [-5, 4.8], [5, 4.8], [0, 4], [-2.4, 6.8], [2.4, 6.8]]) med += disc(L(x), 688 + y, .95);
      const facing = P([[-7, 657], [-6.4, 668], [-4.6, 677.4, 1], [4.6, 677.4, 1], [6.4, 668], [7, 657], [0, 658]]);
      return instep(env, P([[-aw - 1, 656], [0, 652], [aw + 1, 656], [aw - 3, 664], [0, 667], [-aw + 3, 664]]), it.c1) + shoeSole(ctx, F, 10.6, '#4a2e24', { extra: stitch(LP([[-hw - 1, T + 2.8], [0, T + 5.4], [hw + 1, T + 2.8]], false), '#d9a873', 1) })
        + shoeUpper(ctx, F, upper, col, path(wd, shadowFill(.13, { transform: 'translate(0,-1.8)' })) + path(wd, { fill: darken(col, .07) }) + crown(F, 690, 698, col, .1) + ln(P(W, false), lc, 1.8, { pen: false }) + path(holes(3.4, .78, 1), { fill: pin }) + path(med, { fill: pin }) + toeLight(F, 696, col, 'polished')
          + both(s => ln(`M${L(s * (hw - 5))},664Q${L(s * (hw - 10))},676 ${L(s * (hw - 3))},684`, lc, 1.4, { opacity: .6, pen: false })), { pat: it.patUrl })
        + path(facing, { fill: dk, stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + evenLine([661.4, 666, 670.6].map(y => `M${L(-5.6)},${y}H${L(5.6)}`).join(''), lineOf('#5a3a26'), 3.2, {}) + evenLine([661.4, 666, 670.6].map(y => `M${L(-5.4)},${y}H${L(5.4)}`).join(''), '#6b4630', 1.7, {}) + laceBow(F, 658, '#6b4630', .78);
    }) },
  { id: 'chelsea', name: '切尔西靴', c1: '#3e2c26', pat: 'none', pc: '#ffffff', tags: ['classic', 'cool', 'street', 'winter'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), top = 622, T = 702, U = bootUpper(F, top, T, { flare: 4.2, ankle: 3, dip: 3 });
      // elastic let in at both sides of the shaft, a tape loop standing up in front
      const gus = s => { const a = s < 0 ? U.l : U.r, w = s * 9.4, d = LP2([[a + s * 2, top - 2, 1], [a - w, top + .6, 1], [a - w * .92, top + 18], [a * .86 - s * .6, 656], [a + s * 3, 648], [a + s * 3, top + 10]]); let r = ''; for (let k = 1; k < 6; k++) { const q = a - w * (k / 5.4); r += `M${r1(X2(q))},${top + 1}Q${r1(X2(q + s * .4))},${top + 20} ${r1(X2(lerp(q, a * .86, .7)))},${651 - k * .6}`; } return path(d, { fill: darken(col, .42), stroke: lc, 'stroke-width': 1.7 }) + evenLine(r, lighten(col, .1), .9, { opacity: .5 }); };
      const X2 = u => F.cx + F.sd * u, LP2 = pts => smooth(pts.map(([x, y, k]) => [X2(x), y, k])), m = (U.l + U.r) / 2, tape = LP2([[m - 4, top + 7, 1], [m - 4, top - 7], [m - 2.4, top - 9.6], [m + 2.4, top - 9.6], [m + 4, top - 7], [m + 4, top + 7, 1]]);
      return shoeSole(ctx, F, 10.6, darken(col, .4), { extra: ln(LP([[-hw, T + 2.8], [0, T + 5.4], [hw, T + 2.8]], false), lighten(col, .3), 1.1, { pen: false, opacity: .7 }) })
        + path(tape, { fill: shadeOf(col, .1), stroke: lc, 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
        + shoeUpper(ctx, F, U.d, col, gus(-1) + gus(1) + crown(F, 682, 697, col, .12) + ln(LP([[-hw + 5, 672], [-hw * .4, 667], [0, 669.4], [hw * .4, 667], [hw - 5, 672]], false), lc, 1.4, { opacity: .5 }) + sheen([[L(-9), 634, L(-11), 662, 2.4]], .2) + toeLight(F, 690, col), { pat: it.patUrl })
        + evenLine(`M${X2(m - 2)},${top - 7}V${top + 5}M${X2(m + 2)},${top - 7}V${top + 5}`, lighten(col, .3), .9, { opacity: .6 });
    }) },
  { id: 'heels', name: '尖头高跟鞋', c1: '#e8456b', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'office'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), w = hw - 3;
      // from in front the heel hides behind the foot: a low throat with its lining, a long almond toe, a thin sole under it
      const upper = P([[-aw - 1.4, 670, 1], [-w + .6, 683], [-w - .4, 693], [-w + 3, 703], [-w * .5, 710], [0, 714.6, 1], [w * .5, 710], [w - 3, 703], [w + .4, 693], [w - .6, 683], [aw + 1.4, 670, 1], [aw * .62, 681.6], [0, 687], [-aw * .62, 681.6]]);
      const sole = P([[-w + 3.4, 703.6], [-w * .5, 711], [0, 716, 1], [w * .5, 711], [w - 3.4, 703.6]], false), th = [[-aw + 1.4, 672.6], [-aw * .56, 682.6], [0, 688.6], [aw * .56, 682.6], [aw - 1.4, 672.6]];
      const strap = P([[-aw - 1, 655.4, 1], [0, 658.4], [aw + 1, 655.4, 1], [aw + 1.2, 660.6, 1], [0, 663.8], [-aw - 1.2, 660.6, 1]]);
      return instep(env, P([[-aw - .6, 668], [0, 664], [aw + .6, 668], [aw * .7, 684], [0, 691], [-aw * .7, 684]]), it.c1) + path(sole, { fill: 'none', stroke: lc, 'stroke-width': 4.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(sole, { fill: 'none', stroke: darken(col, .4), 'stroke-width': 1.8, 'stroke-linecap': 'round' })
        + shoeUpper(ctx, F, upper, col, crown(F, 690, 700, col, .13) + toeLight(F, 696, col, 'patent') + ln(`M${L(0)},691Q${L(.8)},702 ${L(0)},711`, lc, 1.1, { opacity: .3 }), { pat: it.patUrl, low: 700 })
        + path(P(th, false), { fill: 'none', stroke: lighten(col, .4), 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .9 })
        + (env.ctx.ghost ? '' : path(strap, shadowFill(.15, { transform: 'translate(.4,2)' })) + paint(ctx, strap, col, { sw: 1.8, edge: .7, shade: false, noMask: true }) + studs([[F.o(F.a + aw - 1.4), 659.6]], '#f2d27a', 2.1));
    }) },
  { id: 'sneaker', name: '老爹运动鞋', c1: '#fbfbfd', c2: '#7ec4ff', pat: 'none', pc: '#ffffff', tags: ['sporty', 'street', 'casual'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), ac = it.c2, al = lineOf(ac), T = 697, mid = '#f4f2f8';
      const upper = lowUpper(F, 653, T, [[aw - 2, 650.6], [0, 654], [-aw + 2, 650.6]], { ankle: 4.6 });
      // overlays: a padded collar, side panels in the accent colour, a bumper round the toe; mesh shows between them
      const side = s => P([[s * (aw + 6), 658, 1], [s * (aw + 1), 664], [s * (aw - 2.6), 678], [s * (hw * .74), 690], [s * (hw + 3), 692, 1], [s * (hw + 3), 672]]);
      const bump = P([[-hw - 2, 689], [-hw * .7, 690.6], [-hw * .44, 685.4], [0, 683], [hw * .44, 685.4], [hw * .7, 690.6], [hw + 2, 689], [hw + 2, 706], [-hw - 2, 706]]);
      let mesh = ''; for (let y = 676; y < 688; y += 3) for (let x = -10; x <= 10; x += 3) mesh += `M${r1(L(x + (y % 2)))},${y}h.01`;
      const tongue = LP([[-7.6, 664, 1], [-8.4, 650], [-5.6, 645], [0, 643.6], [5.6, 645], [8.4, 650], [7.6, 664, 1], [6, 680, 1], [-6, 680, 1]]);
      const wave = P([[-hw - 3, T + 6], [-hw * .55, T + 4.4], [-hw * .1, T + 8.4], [hw * .4, T + 10], [hw + 3, T + 5.4], [hw + 3, T + 9], [hw * .4, T + 13.4], [-hw * .1, T + 11.6], [-hw * .55, T + 7.6], [-hw - 3, T + 9.4]]);
      let tread = ''; for (let k = -.86; k < .9; k += .19) tread += `M${r1(L(k * hw))},${FLOOR - 3}v4`;
      return instep(env, P([[-aw - 1, 651], [0, 647], [aw + 1, 651], [aw - 3, 660], [0, 663], [-aw + 3, 660]]), it.c1) + shoeSole(ctx, F, 15.6, mid, { line: mix(lc, '#5a5270', .4), wide: 2, extra: path(wave, { fill: ac }) + evenLine(tread, '#8a84a0', 1.3, { opacity: .7 }) })
        + shoeUpper(ctx, F, upper, col, evenLine(mesh, lc, 1.1, { opacity: .3 }) + both(s => path(side(s), { fill: lighten(ac, .3), stroke: al, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + stitch(P([[s * (aw + 3.4), 664.6], [s * (aw + .2), 678.6], [s * (hw * .78), 687]], false), al, .8, { opacity: .5 })) + path(bump, { fill: '#e9e6f0', stroke: lc, 'stroke-width': 1.7 }) + path(LP([[-hw * .6, 691.6], [-hw * .34, 688.6], [-hw * .06, 689], [-hw * .3, 692]]), { fill: '#fff' }), { pat: it.patUrl, flat: true, low: 700 })
        + paint(ctx, tongue, mix(col, ac, .22), { sw: 1.9, edge: .5, shade: false, noMask: true, extra: path(LP([[-10, 652], [0, 655], [10, 652], [10, 660], [-10, 660]]), shadowFill(.13)) }) + pawMark(L(0), 649.4, 2, darken(ac, .2))
        + laces(F, [[659, 8.6], [666, 8.6], [673, 8.6], [680, 8.2]], '#ffffff', { eyelet: '#d9d5e4', w: 2.9 });
    }) },
  { id: 'ballet', name: '芭蕾绑带鞋', c1: '#ffc2d4', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'cute', 'fantasy'],
    draw: (env, it) => {
      const { K, ctx } = env, col = it.c1, lc = lineOf(col), dk = darken(col, .13);
      // satin ribbons cross over the ankle and are tied behind; each turn lies over the last
      const rib = ctx.ghost ? '' : both(s => { let o = ''; for (let y = 602; y < 660; y += 17) { const a = legEdgeAt(K, y), b = legEdgeAt(K, y + 17), m = q => r1(CX + s * q), one = (x0, y0, x1, y1) => { const d = `M${m(x0)},${y0}Q${m((x0 + x1) / 2)},${(y0 + y1) / 2 + 2.6} ${m(x1)},${y1}`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 5.8 }) + path(d, { fill: 'none', stroke: col, 'stroke-width': 3.7 }) + path(d, { fill: 'none', stroke: lighten(col, .5), 'stroke-width': 1, opacity: .8, transform: 'translate(-.4,-1)' }); }; o += one(a.i - .6, y, b.o + .6, y + 17) + one(a.o + .6, y, b.i - .6, y + 17); } return o; }) + both(s => ribbonBow(ctx, X_(s, legEdgeAt(K, 602).o - 2), 602, .3, col, { sw: 1.4, tail: 1.5 }));
      return rib + shoePair(env, it, F => {
        const { hw, aw, P, LP, L } = F, w = hw - .6;
        const upper = P([[-aw - 1.6, 672, 1], [-w + 1, 683], [-w, 693], [-w + 1.6, 702], [-w + 5, 707.6], [0, 710], [w - 5, 707.6], [w - 1.6, 702], [w, 693], [w - 1, 683], [aw + 1.6, 672, 1], [aw * .7, 680], [0, 683.4], [-aw * .7, 680]]);
        const sole = P([[-w + 1.6, 702.6], [-w + 6, 709.6], [0, 712.6], [w - 6, 709.6], [w - 1.6, 702.6]], false);
        let pl = ''; for (let k = -.7; k < .75; k += .2) pl += `M${r1(L(k * w * 1.02))},709Q${r1(L(k * w * .9))},702 ${r1(L(k * w * .72))},${r1(697 + Math.abs(k) * 3)}`;
        return instep(env, P([[-aw - .6, 670], [0, 666], [aw + .6, 670], [aw * .7, 684], [0, 688], [-aw * .7, 684]]), it.c1) + path(sole, { fill: 'none', stroke: lc, 'stroke-width': 5, 'stroke-linecap': 'round' }) + path(sole, { fill: 'none', stroke: mix(dk, '#d9b48a', .5), 'stroke-width': 2.4, 'stroke-linecap': 'round' })
          + shoeUpper(ctx, F, upper, col, crown(F, 688, 699, col, .4) + ln(pl, lc, 1.2, { opacity: .42 }) + toeLight(F, 694, col, 'satin'), { pat: it.patUrl, low: 698 })
          + path(P([[-aw + .2, 675], [-aw * .6, 681.6], [0, 685], [aw * .6, 681.6], [aw - .2, 675]], false), { fill: 'none', stroke: dk, 'stroke-width': 2.2, 'stroke-linecap': 'round' }) + ribbonBow(ctx, F.cx, 685.6, .24, dk, { sw: 1.3, tail: 1.2 });
      });
    } },
  { id: 'embroidered', name: '绣花布鞋', c1: '#2b2530', c2: '#ff6f91', pat: 'none', pc: '#ffffff', tags: ['chinese', 'vintage', 'cute'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), T = 701, gold = '#f0c860', fl = it.c2, cloth = '#f6f1e6', th = [[aw - 1.4, 676], [aw * .5, 680.4], [0, 681.8], [-aw * .5, 680.4], [-aw + 1.4, 676]];
      const upper = lowUpper(F, 664, T, th, { ankle: 2 });
      // a peony on the toe with its leaves, silk thread shading every petal
      const petal = (n, r, len, w, c, off = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + off, x = L(0) + Math.cos(a) * r, y = 691 + Math.sin(a) * r * .82, cs = Math.cos(a), sn = Math.sin(a) * .86; d += `M${r1(x - sn * w)},${r1(y + cs * w)}Q${r1(x + cs * len - sn * w)},${r1(y + sn * len + cs * w)} ${r1(x + cs * len)},${r1(y + sn * len)}Q${r1(x + cs * len + sn * w)},${r1(y + sn * len - cs * w)} ${r1(x + sn * w)},${r1(y - cs * w)}Z`; } return path(d, { fill: c, stroke: darken(fl, .34), 'stroke-width': .8, 'stroke-linejoin': 'round' }); };
      const leaf = s => path(`M${L(s * 7)},693Q${L(s * 12)},686 ${L(s * 18.4)},690Q${L(s * 13)},697 ${L(s * 7)},693Z`, { fill: '#6fb37a', stroke: '#2f5c42', 'stroke-width': .9 }) + ln(`M${L(s * 8)},692.6L${L(s * 16)},690.4`, '#2f5c42', .8, { opacity: .7, pen: false }) + path(disc(L(s * 13.4), 684.4, 1.7), { fill: lighten(fl, .3), stroke: darken(fl, .34), 'stroke-width': .7 });
      let st = ''; for (let k = -.94; k < .96; k += .075) st += `M${r1(L(k * hw))},${r1(T + 5.4 + 2.4 * (1 - k * k))}v1.5M${r1(L((k + .037) * hw))},${r1(T + 8.4 + 2.2 * (1 - k * k))}v1.5`;
      return instep(env, P([[-aw - 1, 662], [0, 658], [aw + 1, 662], [aw * .8, 680], [0, 685], [-aw * .8, 680]]), it.c1) + shoeSole(ctx, F, 11.8, cloth, { line: mix(lineOf(cloth), '#5a4a3a', .4), extra: evenLine(st, '#b3a68c', 1, {}) })
        + shoeUpper(ctx, F, upper, col, leaf(-1) + leaf(1) + petal(7, 3.4, 5.4, 2.6, lighten(fl, .28), .2) + petal(6, 1.8, 4, 2.2, fl, .6) + circ(L(0), 691, 1.9, { fill: gold, stroke: darken(gold, .4), 'stroke-width': .7 }), { pat: it.patUrl, flat: true, low: 700 })
        + path(P([[-aw - 1.6, 667], [-aw + 1, 676.4], [-aw * .5, 682], [0, 683.6], [aw * .5, 682], [aw - 1, 676.4], [aw + 1.6, 667]], false), { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    }) },
  { id: 'boat', name: '复古船鞋', c1: '#9c6a3c', pat: 'none', pc: '#ffffff', tags: ['preppy', 'summer', 'casual', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), raw = '#ecd9b0', T = 701.4, sole = '#f8f2e4';
      const upper = lowUpper(F, 658, T, [[aw - 2, 664], [0, 667], [-aw + 2, 664]]);
      // hand-sewn: a plug set in with thick rawhide stitches, a lace of the same threaded round the collar and tied in front
      const plug = [[-hw + 9.6, 670, 1], [-hw + 7, 681], [-hw * .5, 691], [0, 694], [hw * .5, 691], [hw - 7, 681], [hw - 9.6, 670, 1]], run = pathRuns(pathCubics(P(plug, false))[0], 3.4); let st = '';
      for (const r of run) for (let i = 1; i < r.length - 1; i += 1) { const p = r[i]; st += `M${r1(p.x - p.ty * 2)},${r1(p.y + p.tx * 2)}L${r1(p.x + p.ty * 2)},${r1(p.y - p.tx * 2)}`; }
      const flap = P([[-aw + 2, 662, 1], [-aw * .5, 657.4], [0, 655.4], [aw * .5, 657.4], [aw - 2, 662, 1], [7.4, 678], [0, 680.6], [-7.4, 678]]);
      const cord = d => path(d, { fill: 'none', stroke: lineOf(raw), 'stroke-width': 3.6, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: raw, 'stroke-width': 2, 'stroke-linecap': 'round' });
      return instep(env, P([[-aw - 1, 656], [0, 651], [aw + 1, 656], [aw - 3, 668], [0, 672], [-aw + 3, 668]]), it.c1) + shoeSole(ctx, F, 11.4, sole, { line: mix(lineOf(sole), lc, .4), extra: ln(LP([[-hw - 1, T + 5.6], [0, T + 8.2], [hw + 1, T + 5.6]], false), darken(sole, .34), 1.1, { pen: false }) + evenLine(Array.from({ length: 13 }, (_, i) => `M${r1(L(-hw + 2 + i * (hw * 2 - 4) / 12))},${FLOOR - 3}v3`).join(''), darken(sole, .45), 1.1, { opacity: .7 }) })
        + shoeUpper(ctx, F, upper, col, path(P([...plug, [0, 667]]), { fill: lighten(col, .08) }) + ln(P(plug, false), lc, 1.8, { pen: false }) + evenLine(st, lineOf(raw), 2.4, { opacity: .8 }) + evenLine(st, raw, 1.4, {}) + toeLight(F, 697, col, 'leather') + both(s => cord(`M${L(s * (aw + 6))},669Q${L(s * (aw + 2))},665.6 ${L(s * (aw - 1.4))},664.4`)), { pat: it.patUrl })
        + paint(ctx, flap, lighten(col, .06), { sw: 1.9, edge: .7, shade: false, noMask: true }) + circ(L(-5), 668, 1.8, { fill: '#caa24e', stroke: lineOf('#caa24e'), 'stroke-width': 1 }) + circ(L(5), 668, 1.8, { fill: '#caa24e', stroke: lineOf('#caa24e'), 'stroke-width': 1 }) + cord(`M${L(-5)},668L${L(5)},668`) + laceBow(F, 669.4, raw, .86);
    }) },
);
