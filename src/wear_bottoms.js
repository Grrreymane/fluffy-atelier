/* ===== wear_bottoms.js — bottoms & one-pieces ===== */
/* waistband: it curves round the body, belt loops and a button on top of it */
function waistband(K, col, o = {}) {
  const e = o.ease ?? 3, y = o.y ?? 410, h = o.h ?? 12, lc = lineOf(col), bow = o.bow ?? 2.4;
  const w = Math.max(K.wa, torsoHalfAt(K, y + h * .5)) + e;
  const yAt = x => bow * (1 - (x / w) * (x / w));
  const band = smooth([[CX - w, y + .6, 1], [CX - w * .5, y + yAt(w * .5)], [CX, y + bow], [CX + w * .5, y + yAt(w * .5)], [CX + w, y + .6, 1], [CX + w + .8, y + h, 1], [CX + w * .5, y + h + yAt(w * .5)], [CX, y + h + bow], [CX - w * .5, y + h + yAt(w * .5)], [CX - w - .8, y + h, 1]]);
  let s = (o.cast === false ? '' : path(band, shadowFill(.12, { transform: 'translate(.8,2.8)' }))) + flat(band, shadeOf(col, .04), lc, 2.2, { light: .7 });
  if (o.stitch !== false) { const c = o.stitch || lighten(col, .34), op = { opacity: o.stitch ? .95 : .7 }; s += stitch(smooth([[CX - w + 2, y + h - 2.6], [CX, y + h - 2.6 + bow], [CX + w - 2, y + h - 2.6]], false), c, .85, op) + (o.stitch ? stitch(smooth([[CX - w + 2, y + 3], [CX, y + 3 + bow], [CX + w - 2, y + 3]], false), c, .85, op) : ''); }
  // the overlap in front ends in an edge of its own
  if (o.lap) s += ln(`M${CX + o.lap},${r1(y + bow)}V${r1(y + h + bow)}`, lc, 1.5, { opacity: .75, pen: false });
  if (o.loops) K.loops = { col, at: [-w + 8, -20, 20, w - 8] };   // a belt goes under them
  if (o.loops) for (const x of [-w + 8, -20, 20, w - 8]) { const d = `M${CX + x - 2.3},${r1(y - .8 + yAt(x))}h4.6v${h + 3}h-4.6z`; s += path(d, shadowFill(.14, { transform: 'translate(1,1.4)' })) + flat(d, col, lc, 1.5, { light: .9 }); }
  if (o.button) s += circ(CX + .5, y + h / 2 + bow + .7, 3.1, { fill: lineOf(o.button) }) + circ(CX, y + h / 2 + bow, 3.1, { fill: o.button, stroke: lineOf(o.button), 'stroke-width': 1.3 }) + path(`M${CX - 1.7},${r1(y + h / 2 + bow - .3)}A1.8,1.8 0 0 1 ${CX + .1},${r1(y + h / 2 + bow - 1.8)}`, { fill: 'none', stroke: '#fff', 'stroke-width': .9, 'stroke-linecap': 'round', opacity: .8 });
  return s;
}
/* outer (o) and inner (i) edge of a trouser leg at height y */
function legAt(K, o = {}) {
  const e = o.ease ?? 6, hem = o.hem ?? 640, fl = o.flare ?? 4, cy = o.crotch ?? Y.crotch + 6, f = y => clamp((y - 480) / (hem - 480), 0, 1);
  return y => { const a = legEdgeAt(K, y); return { o: a.o + e + fl * f(y), i: Math.max(lerp(1.4, o.notch ?? 7, clamp((y - cy) / Math.max(1, hem - cy), 0, 1)), a.i - e * .6 - fl * .5 * f(y)) }; };
}
/* shade down the side of each leg that is away from the light: nothing at the top, widening towards the hem */
function legShade(K, o = {}) {
  const at = legAt(K, o), hem = o.hem ?? 640, cy = o.crotch ?? Y.crotch + 6, out = y => CX + at(y).o, inn = y => CX - at(y).i;
  const strip = (edge, y0, w) => { const L = [], R = []; for (let y = y0; y <= hem + 6; y += 26) { const k = clamp((y - y0) / 74, 0, 1); R.push([edge(y) + 3, y]); L.push([edge(y) - w * k * k * (3 - 2 * k) + (k ? 0 : 1), y]); } R.push([edge(hem) + 3, hem + 8]); L.push([edge(hem) - w, hem + 8]); return smooth([...R, ...L.reverse()]); };
  return path(strip(out, 424, 7.4), shadowFill(.13)) + path(strip(inn, cy - 2, 7), shadowFill(.13));
}
/* everything drawn inside a pair of trousers: fly, pockets, creases and the folds where the cloth bends.
   o.pockets: 'slant' (chinos), 'jeans' (scooped, riveted) or false; o.stitch: thread for topstitching */
function pantsDetails(K, it, o = {}) {
  const lc = lineOf(it.c1), hem = o.hem ?? 640, cy = o.crotch ?? Y.crotch + 6, wy = (o.bandY ?? 410) + 10, at = legAt(K, o), out = y => at(y).o, inn = y => at(y).i, th = o.stitch;
  let s = '';
  // centre seam and the curved topstitch of the fly
  if (o.fly !== false) s += ln(`M${CX},${wy + 2}V${cy}`, lc, 1.7, { opacity: .75 }) + ln(`M${CX + 9},${wy + 3}V${wy + 29}Q${CX + 8.4},${wy + 41} ${CX},${wy + 46}`, lc, 1.4, { opacity: .62 }) + (th ? stitch(`M${CX + 12},${wy + 3}V${wy + 30}Q${CX + 10.6},${wy + 45} ${CX + 1.4},${wy + 50}`, th, 1) : '');
  if (o.pockets === 'jeans') for (const s2 of [-1, 1]) {
    // scooped pockets, the thread running beside the edge, a coin pocket peeping out of one, rivets at the ends
    const X = d => X_(s2, d), a = K.wa - 8, b = out(wy + 20) + 1, y1 = wy + 25, d = `M${X(a)},${wy}C${X(a + .6)},${wy + 12} ${X(a + 7)},${y1 - 2} ${X(b)},${y1}`;
    s += path(`${d}V${y1 - 8}C${X(a + 12)},${y1 - 9} ${X(a + 5)},${wy + 8} ${X(a + 4.6)},${wy}Z`, shadowFill(.12)) + (s2 < 0 ? ln(`M${X(a + 6)},${wy + 11}L${X(b)},${wy + 12}`, lc, 1.3, { opacity: .6, pen: false }) + stitch(`M${X(a + 6)},${wy + 13.4}L${X(b)},${wy + 14.4}`, th || lighten(it.c1, .34), .85) : '') + ln(d, lc, 2, { opacity: .92, pen: false })
      + stitch(`M${X(a - 3)},${wy}C${X(a - 2.4)},${wy + 14} ${X(a + 5.4)},${y1 + 1.4} ${X(b)},${y1 + 3.2}`, th || lighten(it.c1, .34), .95) + (o.rivets === false ? '' : studs([[CX + s2 * (a + 1.4), wy + 5.4], [CX + s2 * (b - 5.4), y1 - 1]], '#c98f4a', 1.5));
  } else if (o.pockets !== false) {
    // slanted pockets: the mouth lies open a little, a shadow in it
    for (const s2 of [-1, 1]) { const X = d => r1(CX + s2 * d), a = K.wa - 5, b = out(449) + 1;
      s += path(`M${X(a)},${wy + 1}Q${X(a + 7)},437 ${X(b)},449L${X(b)},441Q${X(a + 9)},433 ${X(a + 4)},${wy + 1}Z`, shadowFill(.11)) + ln(`M${X(a)},${wy}Q${X(a + 7)},437 ${X(b)},449`, lc, 1.9, { opacity: .85, pen: false }) + stitch(`M${X(a - 3)},${wy + 1}Q${X(a + 4)},440 ${X(b)},452.6`, th || lighten(it.c1, .34), .85, { opacity: th ? .9 : .6 }); }
  }
  // folds fanning out from the crotch: a lens of shade with a line along it
  if (o.folds !== false) for (const [s2, k] of [[-1, .55], [1, 1]]) { const X = d => r1(CX + s2 * d), r = 18 + 11 * k;
    s += path(`M${X(1)},${cy - 1}Q${X(r * .42)},${cy - 13} ${X(r)},${cy - 9 - 8 * k}Q${X(r * .5)},${cy - 7} ${X(3)},${cy + 6}Z`, shadowFill(.085 * k)) + ln(`M${X(2)},${cy - 2}Q${X(r * .42)},${cy - 13} ${X(r)},${cy - 9.4 - 8 * k}${s2 > 0 ? `M${X(3)},${cy + 9}Q${X(9)},${cy + 2} ${X(17)},${cy + 1}` : ''}`, lc, 1.3, { opacity: .4 }); }
  // pressed crease down the front of each leg, bending a touch at the knee
  if (o.crease) for (const s2 of [-1, 1]) { const m = y => r1(CX + s2 * (out(y) + inn(y)) / 2), y0 = o.creaseY ?? 474; s += ln(`M${m(y0)},${y0}C${m(520)},520 ${r1(m(575) + s2 * 1.4)},575 ${m(hem - 20)},${hem - 20}L${m(hem)},${hem}`, lc, 1.6, { opacity: .55 }); }
  // the cloth hangs in from the knee: a soft diagonal shade on the side away from the light, a crease at the back of the knee
  if (o.knee !== false && hem > 575) for (const s2 of [-1, 1]) {
    const y1 = hem - 14, y0 = hem - 74, right = s2 > 0 ? out : inn, m = y => (out(y) + inn(y)) / 2, X = (d, y) => `${r1(CX + s2 * d)},${r1(y)}`, by = hem + 8;
    s += path(`M${X(right(y0) + 2, y0)}Q${X(lerp(right(y0), m(y0), .4), y0 + 30)} ${X(m(y1) + .6, y1 - 8)}L${X(m(hem) + .6, by)}L${X(right(hem) + 3, by)}Z`, shadowFill(.075))
      + ln(`M${X(inn(568), 568)}Q${X(lerp(inn(568), m(568), .6), 571)} ${X(m(568) + 1, 578)}M${X(out(584), 584)}Q${X(lerp(out(584), m(584), .5), 584)} ${X(lerp(out(584), m(584), .8), 588)}`, lc, 1.3, { opacity: .38 });
  }
  // it breaks a little above the hem
  if (o.brk !== false && hem > 600) for (const s2 of [-1, 1]) { const y = hem - (o.cuff ? 24 : 13), X = d => r1(CX + s2 * d); s += ln(`M${X(out(y))},${y - 3}Q${X(out(y) - 6)},${y} ${X(out(y) - 13)},${y - 1}M${X(inn(y))},${y - 8}Q${X(inn(y) + 5)},${y - 5} ${X(inn(y) + 11)},${y - 6}`, lc, 1.3, { opacity: .42 }); }
  // a plain hem is stitched
  if (o.hemStitch) for (const s2 of [-1, 1]) { const y = hem - 5.6, a = out(y) + 2, b = inn(y) - 2, d = smooth([[CX + s2 * a, y - .8], [CX + s2 * (a + b) / 2, y + 2.2], [CX + s2 * b, y - .6]], false); s += th ? stitch(d, th, .95) : path(d, { fill: 'none', stroke: lc, 'stroke-width': 1, opacity: .4 }); }
  return s;
}
/* a turn-up round one trouser leg between y0 and y1: a soft roll of cloth, wider than the leg, curving round it.
   o: ease, flare, hem of the leg, grow, pat, inner(d(k, y)): what is drawn on it */
function turnUp(ctx, K, s, y0, y1, col, o = {}) {
  const at = legAt(K, o), X = d => CX + s * d, a = at(y0), b = at(y1), g0 = o.grow ?? 1.9;
  const oa = a.o + g0, ob = b.o + g0, ia = Math.max(1.2, a.i - g0), ib = Math.max(1.2, b.i - g0), m = (oa + ia) / 2, mb = (ob + ib) / 2, h = y1 - y0;
  const d = smooth([[X(oa - 1.8), y0], [X(m), y0 + 2.9], [X(ia + 1.8), y0], [X(ia - .4), y0 + 2.2], [X(ib - .8), y0 + h * .6], [X(ib - .2), y1 - 1.6], [X(ib + 1.8), y1 + .6], [X(mb), y1 + 3.1], [X(ob - 1.8), y1 + .6], [X(ob + .3), y1 - 1.6], [X(ob + .9), y0 + h * .6], [X(oa + .4), y0 + 2.2]]);
  // it shades the leg (or sock) that comes out of it, and the trouser leg where it is folded up
  const below = legEdgeAt(K, y1 + 3), so = below.o + 1, si = below.i - .6, ms = (so + si) / 2, up = oa - g0 - 1.2, ui = ia + g0 + 1.2, right = s > 0 ? ob : ib, left = s > 0 ? ib : ob;
  return path(smooth([[X(so), y1 - 2, 1], [X(so), y1 + 3.6, 1], [X(ms), y1 + 7], [X(si), y1 + 3.6, 1], [X(si), y1 - 2, 1]]), shadowFill(.15)) + path(smooth([[X(up), y0 - 2.6, 1], [X(m), y0 + .2], [X(ui), y0 - 2.6, 1], [X(ui), y0 + 3, 1], [X(up), y0 + 3, 1]]), shadowFill(.09))
    + paint(ctx, d, col, { pat: o.pat, sw: 2.3, shade: false, edge: .85, noMask: true, extra: path(`M${r1(X(lerp(left, right, .62)))},${y0 - 2}L${r1(X(lerp(left, right, .48)))},${y1 + 6}H${r1(X(right) + 6)}V${y0 - 2}Z`, shadowFill(.085)) + (o.inner ? o.inner({ o: ob, i: ib }) : '') });
}
/* a whole pair: legs, turn-ups (o.cuff: height, o.cuffCol) and waistband (o.band: its options, or false) */
function pants(env, it, o = {}) {
  const { K, ctx } = env, m = { ease: o.ease ?? 6, flare: o.flare ?? 4, hem: o.hem, notch: o.notch ?? 7, crotch: o.crotch }, by = o.band === false ? o.bandY : (o.band && o.band.y);
  const main = garment(env, it, pantsRight(K, { ...m, waist: o.waist ?? by }), { shade: false, extra: (o.under || '') + legShade(K, m) + pantsDetails(K, it, { ...o, ...m, bandY: by }) + (o.extra || '') });
  const cuffs = o.cuff ? both(s => turnUp(ctx, K, s, o.hem - o.cuff, o.hem + 1, o.cuffCol || darken(it.c1, .04), { ...m, grow: o.grow, pat: o.cuffPat ? it.patUrl : null, inner: o.cuffInner && (q => o.cuffInner(s, q)) })) : '';
  return main + cuffs + (o.on || '') + (o.band === false ? '' : waistband(K, it.c1, { ease: m.ease, loops: true, stitch: o.stitch, ...(o.band || {}) }));
}
/* the bleached front of worn denim */
const fade = (ctx, K, o, y = 528, h = 62, op = .34) => { ctx.def('fade', `<radialGradient id="__ID__"><stop offset="0" stop-color="#dfeaf8" stop-opacity="1"/><stop offset=".5" stop-color="#dfeaf8" stop-opacity=".5"/><stop offset="1" stop-color="#dfeaf8" stop-opacity="0"/></radialGradient>`); const a = legAt(K, o)(y), m = (a.o + a.i) / 2; return both(s => ell(CX + s * m - 1.5, y, (a.o - a.i) * .36, h, { fill: ctx.url('fade'), opacity: op })); };

/* ---------- skirts ---------- */
/* half the width of a skirt at height y. o: waist, hem, ease, flare */
function skirtHalf(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 530, fl = o.flare ?? 20, hip = Math.max(K.hi, K.wa) + e;
  const P = [[wY, seamHalf(K, wY) + e], [Math.max(wY + 14, 438), lerp(K.wa, hip, .74) + e * .4 + fl * .08], [468, hip + fl * .35], [hem, hip + fl]];
  return y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const t = clamp((y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1); return lerp(P[i - 1][1], P[i][1], t); } return P[3][1]; };
}
/* its outline: hem with soft corners, hanging lower in front (o.drop) */
function skirtRight(K, o = {}) {
  const wY = o.waist ?? 410, hem = o.hem ?? 530, half = skirtHalf(K, o), hx = half(hem), drop = o.drop ?? 6, y1 = Math.max(wY + 14, 438);
  return [[CX, wY], [CX + half(wY), wY, 1], [CX + half(y1), y1], [CX + half(468), 468], ...(hem > 560 ? [[CX + half(lerp(468, hem, .55)), lerp(468, hem, .55)]] : []), [CX + hx, hem - 2.4, 1], [CX + hx - 2, hem + .3, 1], [CX + hx * .55, hem + drop * .72], [CX, hem + drop]];
}
const skirtPath = (K, o) => S(skirtRight(K, o));
/* shade on a plain skirt: the far side, and under the band */
const skirtShade = (K, o) => { const h = skirtHalf(K, o), hem = o.hem, wY = o.waist ?? 410; return path(`M${CX + h(wY) - 9},${wY - 4}C${r1(CX + h(468) - 15)},450 ${r1(CX + h(468) - 13)},478 ${r1(CX + h(hem) - 19)},${hem + 12}H${CX + h(hem) + 20}V${wY - 4}Z`, shadowFill(.13)); };
/* pleats, each one a panel lying over the next with the dark of the fold beside it. The cloth of every panel hangs its own
   way, so checks break at the folds as they do in life. o: hem, fl, wY, n (how many), drop, col, pat (false: plain) */
function pleatSkirt(ctx, K, it, o) {
  const { hem, fl, wY } = o, n = o.n ?? 7, col = o.col || it.c1, m = { hem, flare: fl, waist: wY }, half = skirtHalf(K, m), drop = o.drop ?? 7, has = o.pat !== false && it.pat && it.pat !== 'none', lc = lineOf(col);
  const X = (t, y) => CX + (2 * t - 1) * half(y), low = t => hem + drop * (1 - (2 * t - 1) * (2 * t - 1)), ys = [wY, Math.max(wY + 14, 438), 468, ...(hem > 560 ? [lerp(468, hem, .5)] : [])];
  // the inside of the folds: the whole skirt, a step shorter and in shade
  const inside = smooth([[X(0, wY), wY, 1], [X(1, wY), wY, 1], ...ys.slice(1).map(y => [X(1, y), y]), [X(1, hem) - 1, hem - 2.6, 1], [X(.75, hem), low(.75) - 2.6], [CX, low(.5) - 2.6], [X(.25, hem), low(.25) - 2.6], [X(0, hem) + 1, hem - 2.6, 1], ...ys.slice(1).reverse().map(y => [X(0, y), y])]);
  let s = paint(ctx, inside, col, { shade: false, light: false, sw: 2.6, pat: has ? ctx.pattern(it.pat, it.pc, it.c1, 0, 0, wY) : null, extra: path(inside, shadowFill(.3)) + path(inside, shadowFill(.12)) });
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + .8) / n, bt = (i + .9) / n, tm = (a + b) / 2, dx = X(tm, hem) - X(tm, wY), turn = Math.atan2(-dx, hem - wY) * 180 / Math.PI;
    const d = smooth([[X(a, wY), wY, 1], [X(bt, wY), wY, 1], ...ys.slice(1).map((y, k) => [X(lerp(bt, b, (k + 1) / ys.length), y), y]), [X(b, hem) - .4, low(b) - .6, 1], [X(tm, hem), low(tm) + 1.6], [X(a, hem) + .4, low(a) + .8, 1], ...ys.slice(1).reverse().map(y => [X(a, y), y])]);
    const f = has ? ctx.pattern(it.pat, it.pc, it.c1, turn, X(tm, wY) + (i % 2 ? 9 : -4), wY) : null;
    s += paint(ctx, d, col, { pat: f, shade: false, sw: 1.7, edge: 0, extra: i > n * .6 ? path(d, shadowFill(.055 + .05 * (i / n - .6) * 2.5)) : '' });
    s += path(`M${r1(X(a, wY + 12) + 1.4)},${wY + 14}Q${r1(X(a, 468) + 1.6)},468 ${r1(X(a, hem) + 1.8)},${r1(low(a) - 2)}`, { fill: 'none', stroke: litOf(col), 'stroke-width': 1, opacity: .55, 'stroke-linecap': 'round' });
  }
  return s + path(`M${CX - half(wY) - 2},${wY}H${CX + half(wY) + 2}V${wY + 17}Q${CX},${wY + 24} ${CX - half(wY) - 2},${wY + 17}Z`, shadowFill(.12));
}
/* a frill: gathered along its top edge, waving along the bottom. half(y): its half width, o: n waves, amp, seed, up (how far
   the gathers run up), pat, dots */
function frill(ctx, y0, hem, half, col, o = {}) {
  const n = o.n ?? 9, amp = o.amp ?? 6, r = rng(o.seed ?? 5), drop = o.drop ?? 6, lc = lineOf(col), top = o.top ?? 0, hw = half(hem), pts = [], val = [];
  for (let i = 0; i <= n; i++) { const t = i / n, k = 2 * t - 1, x = CX + k * hw, y = hem + drop * (1 - k * k); if (i < n) { const w = hw * 2 / n, a = amp * (.75 + r() * .5); pts.push([x + w * .06, y - a * .5, 1], [x + w * .28, y + a * .42], [x + w * .56, y + a * .62], [x + w * .84, y + a * .1]); val.push([x + w, i]); } else pts.push([x, y - amp * .4, 1]); }
  const m1 = lerp(y0, hem, .4), m2 = lerp(y0, hem, .75), L = [[CX - half(y0), y0, 1]], d = smooth([[CX - half(y0), y0, 1], [CX + half(y0), y0, 1], [CX + half(m1), m1], [CX + half(m2), m2], ...pts.slice().reverse(), [CX - half(m2), m2], [CX - half(m1), m1]]);
  let f = '', sh = ''; for (let i = 1; i < n; i++) { const k = 2 * i / n - 1, xb = CX + k * hw, yb = hem + drop * (1 - k * k) - amp * .4, xt = CX + k * half(y0) * (.96), up = lerp(yb, y0, (o.up ?? .8) * (.7 + r() * .3)), xu = lerp(xb, xt, (yb - up) / (yb - y0));
    f += `M${r1(xb)},${r1(yb)}Q${r1(lerp(xb, xu, .5) + k * 2)},${r1((yb + up) / 2)} ${r1(xu)},${r1(up)}`; sh += `M${r1(xb + 1)},${r1(yb + 3)}Q${r1(lerp(xb, xu, .5) + k * 2 + 5)},${r1((yb + up) / 2)} ${r1(xu)},${r1(up)}Q${r1(lerp(xb, xu, .5) + k * 2)},${r1((yb + up) / 2)} ${r1(xb)},${r1(yb)}Z`; }
  const gath = o.gather === false ? '' : gathersD(Array.from({ length: n + 1 }, (_, i) => (2 * i / (n) - 1) * .94 + r() * .06), half(y0), y0 - 5, 9);
  return path(d, shadowFill(.15, { transform: 'translate(1,3.4)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: o.sw ?? 2.1, edge: .35, noMask: true, extra: path(sh, shadowFill(.11)) + ln(f, lc, 1.35, { opacity: .42 }) + (gath ? ln(gath, lc, 1.2, { opacity: .45 }) : '') + (o.extra || '') + path(`M${r1(CX + hw - 14)},${y0 - 4}L${r1(CX + hw - 20)},${hem + 16}H${r1(CX + hw + 20)}V${y0 - 4}Z`, shadowFill(.1)) });
}
/* a row of lace scallops along a curve: at(k) for k from -1 to 1 */
function laceRow(at, n, r, col = '#fffdfb', line = '#8a6a78') { let a = '', b = ''; for (let i = 0; i < n; i++) { const [x, y] = at((2 * i + 1) / n - 1); a += disc(x, y, r); b += disc(x, y + r * .25, r * .26); } return path(a, { fill: col, stroke: line, 'stroke-width': .9, 'stroke-opacity': .6 }) + path(b, { fill: line, opacity: .5 }); }

/* the bib of dungarees: front panel, straps with their buckles, a pocket. top: y of its upper edge */
function bibFront(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 6, w = Math.min(K.ch - 9, 34), wd = K.wa + e, st = o.stitch, lc = lineOf(it.c1), y0 = o.top ?? 342, brass = '#dcbf74';
  const d = S([[CX, y0 + .8], [CX + w - 3, y0], [CX + w, y0 + 1.6, 1], [CX + w + .8, y0 + 24], [CX + lerp(w, wd, .34), 386], [CX + wd + .6, 405, 1], [CX + wd + .6, 414, 1], [CX, 416]]);
  const strap = s => { const X = q => X_(s, q), t = `M${X(w - 10.4)},${y0 + 5}L${X(w - .4)},${y0 + 5}L${X(K.sh - 9)},303.6L${X(K.sh - 19)},298.4Z`;
    return paint(ctx, t, it.c1, { pat: it.patUrl, shade: false, sw: 2, edge: .7, noMask: true, extra: st ? stitch(`M${X(w - 7.8)},${y0 + 5}L${X(K.sh - 16.6)},300M${X(w - 3)},${y0 + 5}L${X(K.sh - 11.4)},303`, st, .9) : '' }); };
  // the buckle: a wire loop hung over a button, and the slider the strap runs through
  const buckle = s => { const x = CX + s * (w - 5.4), l = lineOf(brass), hook = `M${r1(x - 4.4)},${y0 - 6}h8.8l-1.4,10a3.6,3.8 0 1 1 -6,0z`, slide = `M${r1(x - 6 + s * 2)},${y0 - 15}h12v6.4h-12z`;
    return path(hook, { fill: 'none', stroke: l, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }) + path(hook, { fill: 'none', stroke: brass, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + studs([[r1(x), y0 + 7.6]], brass, 3.2) + path(slide, { fill: 'none', stroke: l, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }) + path(slide, { fill: 'none', stroke: brass, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }); };
  const extra = (st ? stitch(`M${CX - w + 1},${y0 + 3.6}H${CX + w - 1}`, st, .95) + stitch(sideD([[w - 2.4, y0 + 4], [w - 1.6, y0 + 24], [lerp(w, wd, .34) - 2.4, 388]], 1, false) + sideD([[w - 2.4, y0 + 4], [w - 1.6, y0 + 24], [lerp(w, wd, .34) - 2.4, 388]], -1, false), st, .95) : '') + path(`M${CX + w - 8},${y0 - 3}h60v80h-50Z`, shadowFill(.12)) + crease(CX - w + 2, 396, CX - 8, 402, 4, 1, .08);
  return path(d, shadowFill(.15, { transform: 'translate(1.2,2.8)' })) + both(strap) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.4, edge: .5, noMask: true, extra }) + (o.pocket || '') + both(buckle);
}

ITEMS.bottom.push(
  { id: 'pleated', waistY: 398, name: '百褶短裙', c1: '#b9233b', pat: 'tartan', pc: '#20294f', tags: ['preppy', 'cute', 'sweet'],
    draw: (env, it) => {
      const { K, ctx } = env, wY = 398, band = it.pc && it.pat !== 'none' ? it.pc : shadeOf(it.c1, .12);
      return pleatSkirt(ctx, K, it, { hem: 528, fl: 30, wY, n: 7 }) + waistband(K, band, { h: 13, y: wY, stitch: false });
    } },
  { id: 'aline', name: 'A字半身裙', c1: '#c9a27c', pat: 'none', pc: '#ffffff', tags: ['elegant', 'vintage', 'office', 'classic'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 566, flare: 28, waist: 410 }, half = skirtHalf(K, m), st = darken(it.c1, .28), pw = 25, bt = '#6b4328';
      const pk = s => patch(ctx, s > 0 ? CX + 15 : CX - 15 - pw, 446, pw, 28, it.c1, { r: 9, pat: it.patUrl, stitch: st });
      return paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(480) * .62, -half(566) * .72, 8, .08], [half(480) * .7, half(566) * .74, 9, .09]], 470, 570, lc) + longFolds([[-9, -15, 6, .06]], 478, 570, lc) + buttonBand(420, 580, it.c1, { w0: 5.6, w1: 6.4 }) + stitch(acrossD([[0, 566], [40, 564.4], [half(566) + 2, 560.6]]), st, .95, { opacity: .85 }) })
        + pk(-1) + pk(1) + btns(spaced(434, 548, 6, CX + .4), bt, 3) + waistband(K, it.c1, { button: bt, stitch: st, h: 13 });
    } },
  { id: 'tutu', name: '蓬蓬纱裙', c1: '#ffc2dc', pat: 'none', pc: '#ffffff', tags: ['cute', 'fantasy', 'sweet', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, r = rng(7), h3 = skirtHalf(K, { hem: 478, flare: 36, waist: 410 }), hip = Math.max(K.hi, K.wa);
      // every layer comes out from under the one above it
      const from = (h, y0, w, y1) => y => lerp(h(y0) - 4, w, Math.pow(clamp((y - y0) / (y1 - y0), 0, 1), .8)), h2 = from(h3, 444, hip + 50, 499), h1 = from(h2, 466, hip + 57, 518); let sp = '', st = '';
      for (let i = 0; i < 20; i++) { const u = r() * 2 - 1, y = 430 + r() * 84, w = (y < 470 ? h3(y) : h1(y)) - 9; sp += disc(CX + u * w, y, .8 + r() * 1.2); if (i % 5 === 0) st += starD(CX + u * w * .8, y, 3.4, .4, 4); }
      return frill(ctx, 466, 518, h1, lighten(it.c1, .1), { n: 11, amp: 8, seed: 3, up: .7, gather: false }) + frill(ctx, 444, 499, h2, lighten(it.c1, .28), { n: 10, amp: 7.4, seed: 9, up: .7, gather: false }) + frill(ctx, 412, 476, h3, lighten(it.c1, .46), { n: 9, amp: 6.6, seed: 14, up: .8 })
        + path(sp, { fill: '#fff', opacity: .95 }) + path(st, { fill: '#fff' }) + waistband(K, darken(it.c1, .1), { h: 11, stitch: false }) + ribbonBow(ctx, CX - K.wa * .5, 421, .52, darken(it.c1, .1), { sw: 1.7, tail: 1.2 });
    } },
  { id: 'denimshorts', waistY: 414, name: '牛仔短裤', c1: '#77a1d6', pat: 'none', pc: '#ffffff', tags: ['casual', 'summer', 'street'],
    draw: (env, it) => pants(env, it, { hem: 507, ease: 6, flare: 5, crotch: 488, cuff: 15.5, grow: 3.2, cuffCol: lighten(it.c1, .3), pockets: 'jeans', stitch: lighten(it.c1, .5), knee: false, under: fade(env.ctx, env.K, { hem: 507, flare: 5 }, 466, 28, .3), band: { y: 414, button: '#c9965a', stitch: lighten(it.c1, .5) } }) },
  { id: 'chinos', name: '卡其裤', c1: '#d6b988', pat: 'none', pc: '#ffffff', tags: ['preppy', 'classic', 'casual', 'office'],
    draw: (env, it) => pants(env, it, { hem: 628, ease: 6, flare: 5, cuff: 18, crease: true, band: { button: '#5a4632' } }) },
  { id: 'jeans', name: '复古赤耳牛仔裤', c1: '#2f4a7a', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'casual', 'street'],
    draw: (env, it) => {
      const { ctx } = env, st = '#e2a94a', hem = 632;
      // turned up they show the pale inside, and at the seam the white edge of the cloth with its red thread
      const edge = (s, q) => { const X = d => X_(s, d), y0 = hem - 22, y1 = hem + 8; return path(`M${X(q.o - 9.4)},${y0}L${X(q.o - 8.4)},${y1}L${X(q.o - 2)},${y1}L${X(q.o - 3)},${y0}Z`, { fill: '#f7f2e8' }) + path(`M${X(q.o - 6.6)},${y0}L${X(q.o - 5.6)},${y1}`, { fill: 'none', stroke: '#d63b45', 'stroke-width': 1.5 }) + ln(`M${X(q.o - 9.4)},${y0}L${X(q.o - 8.4)},${y1}`, lineOf(it.c1), 1, { opacity: .5, pen: false }); };
      return pants(env, it, { hem, ease: 6, flare: 5, cuff: 19, grow: 2.6, cuffCol: mix(lighten(it.c1, .46), '#a9bccd', .4), cuffInner: edge, pockets: 'jeans', stitch: st, under: fade(ctx, env.K, { hem, flare: 5 }), band: { button: '#c98f4a', stitch: st } });
    } },
  { id: 'overalls', name: '背带工装裤', c1: '#2c3b5e', pat: 'pin', pc: '#eeebe2', forceTuck: true, tags: ['workwear', 'vintage', 'casual', 'cute'],
    draw: (env, it) => {
      const { K, ctx } = env, st = '#e2b45c', hem = 648, e = 6, lc = lineOf(it.c1), at = legAt(K, { hem, flare: 3 }), brass = '#dcbf74';
      // doubled knees, a loop for the hammer, a long pocket for the rule
      const knees = both(s => { const y0 = 520, y1 = 596, d = [y0, y1].map(y => { const a = at(y); return smooth([[CX + s * (a.o + 2), y - 1], [CX + s * (a.o + a.i) / 2, y + 2], [CX + s * (a.i - 2), y - .6]], false); }).join(''); return ln(d, lc, 1.5, { opacity: .8, pen: false }) + stitch(d.replace(/,(\d+(\.\d+)?)/g, (m, v) => ',' + r1(+v + 2.6)), st, .95); });
      const pocket = patch(ctx, CX - 14.6, 356, 29, 28, it.c1, { pat: it.patUrl, stitch: st, r: 4 }) + stitch(`M${CX - 5.6},356.6V382`, st, .95) + path(`M${CX - 1.4},364h11.6v8.4h-11.6z`, { fill: '#fbf5e6', stroke: '#8a4a3a', 'stroke-width': 1.1 }) + pawMark(CX + 4.4, 368.4, 2.1, '#a8343c');
      const legs = pants(env, it, { hem, ease: e, flare: 3, waist: 404, cuff: 13, cuffPat: false, cuffCol: lighten(it.c1, .12), pockets: 'jeans', rivets: false, stitch: st, extra: knees, band: false, bandY: 400 });
      return { main: legs, bib: bibFront(env, it, { stitch: st, pocket }) + studs([-1, 1].flatMap(s => [[CX + s * (K.wa + e - 3), 415], [CX + s * (K.wa + e - .6), 427]]), brass, 2.3) + stitch(acrossD([[0, 413.6], [K.wa + e, 412]]), st, .95) };
    } },
  { id: 'trousers', name: '西装裤', c1: '#565b6b', pat: 'none', pc: '#8a8fa0', tags: ['classic', 'office', 'elegant', 'vintage'],
    draw: (env, it) => {
      const { K } = env, lc = lineOf(it.c1), hem = 670, m = legAt(K, { ease: 4.6, hem, flare: 2 })(474), c = (m.o + m.i) / 2;
      // two pleats either side run into the pressed crease
      const pl = both(s => ln(`M${X_(s, c - 3)},422Q${X_(s, c - 1.4)},446 ${X_(s, c)},476M${X_(s, c + 5)},422L${X_(s, c + 4)},441`, lc, 1.5, { opacity: .6 }) + path(`M${X_(s, c - 3)},422Q${X_(s, c - 1.4)},446 ${X_(s, c)},476Q${X_(s, c + 2.4)},446 ${X_(s, c + 2)},422Z`, shadowFill(.09)));
      return pants(env, it, { hem, ease: 4.6, flare: 2, crease: true, creaseY: 470, extra: pl, band: { button: '#3a3a44', loops: false, lap: 11, stitch: false } });
    } },
  { id: 'cord', name: '灯芯绒裤', c1: '#8a5a3c', pat: 'cord', pc: '#5c3a26', tags: ['vintage', 'casual', 'autumn', 'preppy'],
    draw: (env, it) => pants(env, it, { hem: 662, ease: 6, flare: 6, hemStitch: true, pockets: 'jeans', rivets: false, band: { button: '#d9b45c' } }) },
  { id: 'bermuda', name: '百慕大短裤', c1: '#f2c14e', pat: 'plaid', pc: '#3567b0', tags: ['preppy', 'summer', 'casual', 'vintage'],
    draw: (env, it) => pants(env, it, { hem: 556, ease: 6.4, flare: 5, crease: true, cuff: 12, cuffPat: true, cuffCol: it.c1, band: { button: '#fdf6e6' } }) },
  { id: 'wide', waistY: 398, name: '高腰阔腿裤', c1: '#f3ece0', pat: 'none', pc: '#c9bfa6', tags: ['elegant', 'vintage', 'office', 'classic'],
    draw: (env, it) => {
      const { K } = env, lc = lineOf(it.c1), hem = 674, m = legAt(K, { hem, flare: 24 }), c = y => (m(y).o + m(y).i) / 2;
      const f = both(s => ln(`M${X_(s, c(440) - 6)},414Q${X_(s, c(440) - 3)},440 ${X_(s, c(476))},476`, lc, 1.5, { opacity: .55 })) + longFolds([[-c(560) + 6, -c(674) + 1, 9, .07], [c(560) + 6, c(674) + 13, 11, .08], [-c(560) - 12, -c(674) - 15, 6, .06]], 552, hem, lc);
      return pants(env, it, { hem, ease: 6, flare: 24, crease: true, knee: false, pockets: false, hemStitch: true, extra: f, band: { y: 398, h: 17, button: false, loops: false, stitch: false } }) + btns([[CX - 6, 405.6], [CX - 6, 411.8], [CX + 6, 405.6], [CX + 6, 411.8]].filter((q, i) => i > 1 || true), '#6b5a48', 2.1);
    } },
  { id: 'cargo', name: '军绿工装裤', c1: '#6b7448', pat: 'none', pc: '#ffffff', tags: ['workwear', 'street', 'cool', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), st = lighten(it.c1, .34), hem = 656, m = { hem, flare: 4, ease: 7 }, at = legAt(K, m), w = 25;
      const pk = s => patch(ctx, s > 0 ? CX + at(536).o + 2.4 - w : CX - at(536).o - 2.4, 514, w, 38, it.c1, { flap: 'square', fh: 11, pleat: true, btn: '#3a3a30', br: 2.4, stitch: st, pat: it.patUrl });
      // darts at the knee, a drawcord in the hem
      const dart = both(s => ln(`M${X_(s, at(574).o)},574L${X_(s, at(574).o - 9)},577M${X_(s, at(590).o)},591L${X_(s, at(590).o - 10)},588M${X_(s, at(574).i)},576L${X_(s, at(574).i + 7)},578`, lc, 1.5, { opacity: .6 }));
      const cord = both(s => { const x = CX + s * (at(hem).o - 5), d = `M${r1(x)},${hem - 4}q${s * 6},4 ${s * 5},13M${r1(x)},${hem - 4}q${s * 2},6 ${s * -1},12`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: lighten(it.c1, .5), 'stroke-width': 1.4, 'stroke-linecap': 'round' }); });
      return pants(env, it, { ...m, hemStitch: true, stitch: st, extra: dart, on: pk(-1) + pk(1) + cord, band: { button: '#3a3a30', stitch: st } });
    } },
  { id: 'denimskirt', waistY: 414, name: '牛仔半身裙', c1: '#5b82b8', pat: 'none', pc: '#ffffff', tags: ['casual', 'street', 'vintage', 'summer'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), st = '#e8b95c', wY = 414, m = { hem: 516, flare: 17, waist: wY }, half = skirtHalf(K, m), wy = wY + 10;
      const pk = both(s => { const X = d => X_(s, d), a = K.wa - 8, b = half(wy + 25) + 2, y1 = wy + 25, d = `M${X(a)},${wy}C${X(a + .6)},${wy + 12} ${X(a + 7)},${y1 - 2} ${X(b)},${y1}`; return path(`${d}V${y1 - 8}C${X(a + 12)},${y1 - 9} ${X(a + 5)},${wy + 8} ${X(a + 4.6)},${wy}Z`, shadowFill(.12)) + ln(d, lc, 2, { opacity: .92, pen: false }) + stitch(`M${X(a - 3)},${wy}C${X(a - 2.4)},${wy + 14} ${X(a + 5.4)},${y1 + 1.4} ${X(b)},${y1 + 3.2}`, st, .95) + studs([[CX + s * (a + 1.4), wy + 5.4], [CX + s * (half(y1) - 5.4), y1 - 1]], '#c98f4a', 1.5); });
      // the edge is cut off and left to fray
      const r = rng(4); let fr = ''; for (let k = -.97; k < .98; k += .034) { const x = CX + k * (half(516) - 2), y = 516 + 6 * (1 - k * k) - 1; fr += `M${r1(x)},${r1(y)}l${r1((r() - .5) * 2.4)},${r1(3 + r() * 3.4)}`; }
      ctx.def('fade2', `<radialGradient id="__ID__"><stop offset="0" stop-color="#dfeaf8" stop-opacity=".9"/><stop offset="1" stop-color="#dfeaf8" stop-opacity="0"/></radialGradient>`);
      return evenLine(fr, lineOf('#e8eef6'), 2, { opacity: .55 }) + evenLine(fr, '#eef3f9', 1.1, {}) + paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: both(s => ell(CX + s * half(480) * .46, 480, 17, 30, { fill: ctx.url('fade2'), opacity: .34 })) + skirtShade(K, m) + pk + buttonBand(wY + 10, 530, it.c1, { w0: 6, w1: 6.6, stitch: st }) + longFolds([[-half(470) * .66, -half(516) * .74, 6, .07], [half(470) * .7, half(516) * .76, 7, .08]], 462, 520, lc) + stitch(acrossD([[0, 516.4], [30, 515], [half(516) + 2, 510.8]]), st, .95) })
        + studs(spaced(438, 502, 4, CX + .3), '#c98f4a', 2.7) + waistband(K, it.c1, { y: wY, h: 12, loops: true, button: '#c98f4a', stitch: st });
    } },
  { id: 'maxipleat', waistY: 402, name: '百褶长裙', c1: '#c6a982', pat: 'none', pc: '#ffffff', tags: ['elegant', 'vintage', 'classic', 'autumn'],
    draw: (env, it) => { const { K, ctx } = env, wY = 402; return pleatSkirt(ctx, K, it, { hem: 646, fl: 42, wY, n: 11, drop: 8 }) + waistband(K, shadeOf(it.c1, .08), { h: 13, y: wY, stitch: false }) + btns([[CX + K.wa * .56, 409.4]], '#6b4a34', 2.6); } },
  { id: 'cargoshorts', name: '工装短裤', c1: '#a8976b', pat: 'none', pc: '#ffffff', tags: ['workwear', 'casual', 'summer', 'street'],
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .4), hem = 548, m = { hem, flare: 5, ease: 7 }, at = legAt(K, m), w = 23;
      const pk = s => patch(ctx, s > 0 ? CX + at(516).o + 2 - w : CX - at(516).o - 2, 494, w, 33, it.c1, { flap: 'square', fh: 10, pleat: true, btn: '#4a4434', br: 2.2, stitch: st, pat: it.patUrl });
      return pants(env, it, { ...m, knee: false, stitch: st, cuff: 11, on: pk(-1) + pk(1), band: { button: '#4a4434', stitch: st } });
    } },
  { id: 'shortalls', name: '背带短裤', c1: '#6f93c4', pat: 'none', pc: '#ffffff', forceTuck: true, tags: ['cute', 'casual', 'summer', 'workwear'],
    draw: (env, it) => {
      const { K, ctx } = env, st = '#f0c674', hem = 512, e = 6, brass = '#dcbf74';
      const pocket = patch(ctx, CX - 14, 357, 28, 27, it.c1, { pat: it.patUrl, stitch: st, point: true }) + path(heartD(CX, 371, 4.6), { fill: '#e8596f', stroke: lineOf('#e8596f'), 'stroke-width': 1.2 });
      const legs = pants(env, it, { hem, ease: e, flare: 5, waist: 404, crotch: 488, cuff: 14, grow: 3, cuffCol: lighten(it.c1, .3), pockets: 'jeans', stitch: st, fly: false, knee: false, under: fade(ctx, K, { hem, flare: 5 }, 472, 26, .3), band: false, bandY: 400 });
      return { main: legs, bib: bibFront(env, it, { stitch: st, pocket }) + studs([-1, 1].flatMap(s => [[CX + s * (K.wa + e - 3), 415], [CX + s * (K.wa + e - .6), 427]]), brass, 2.3) + stitch(acrossD([[0, 413.6], [K.wa + e, 412]]), st, .95) };
    } },
);

/* ---------- one-pieces ---------- */
/* the upper part of a dress, seamed to the skirt at the waist */
function bodice(env, it, o = {}) {
  const { K } = env, hem = o.hem ?? 422, e = o.ease ?? 3;
  return garment(env, it, topRight(K, Object.assign({ hem, ease: e, fit: 'fitted', seam: true }, o)), { ...o, shade: false, extra: (o.extra || '') + bodyShade(K, hem, { a: K.ch + e + .6 }) + gathers([[-K.wa * .7, .8, 2], [-K.wa * .4, .6, 1.2], [K.wa * .46, .7, -1.2], [K.wa * .76, .9, -2]], hem + 1, 11, lineOf(o.col || it.c1), .42) });
}
/* shade on a dress cut in one piece: under both arms, then all down the far side, in at the waist and out over the hip */
const onePieceShade = (K, a, hip, hx, hem) => path(`M${CX - a - 3},348C${CX - a + 3},366 ${CX - a + 8},384 ${CX - K.wa + 5},404Q${CX - K.wa - 1},410 ${CX - K.wa - 8},400L${CX - a - 12},386Z`, shadowFill(.08))
  + path(smooth([[CX + a + 2, 340, 1], [CX + a - 7, 372], [CX + K.wa - 8, 408], [CX + hip - 14, 456], [CX + lerp(hip, hx, .5) - 13, (456 + hem) / 2], [CX + hx - 15, hem + 12, 1], [CX + hx + 20, hem + 12, 1], [CX + hip + 24, 340, 1]]), shadowFill(.13));
/* a belt with a buckle, round the waist */
function dressBelt(ctx, K, col, y, h, o = {}) {
  const w = K.wa + (o.ease ?? 4), lc = lineOf(col), d = bandD([[0, y + 2.4], [w * .6, y + 1.6], [w, y, 1]], [[0, y + h + 2.4], [w * .6, y + h + 1.6], [w + .6, y + h, 1]]), x = CX + (o.x ?? 0), m = o.metal || '#e0c070', ml = lineOf(m), b = `M${x - 6.6},${y - .6}h13.2q1.6,0 1.6,1.6v${h + 3.2}q0,1.6 -1.6,1.6h-13.2q-1.6,0 -1.6,-1.6v${-h - 3.2}q0,-1.6 1.6,-1.6z`;
  return path(d, shadowFill(.15, { transform: 'translate(.8,3)' })) + paint(ctx, d, col, { shade: false, sw: 2, edge: .8, noMask: true, pat: o.pat, extra: (o.stitch ? stitch(acrossD([[0, y + 5], [w * .6, y + 4.2], [w, y + 2.6]]), o.stitch, .85) + stitch(acrossD([[0, y + h], [w * .6, y + h - .8], [w, y + h - 2.6]]), o.stitch, .85) : '') + path(`M${CX + w - 8},${y - 4}h20v${h + 12}h-22z`, shadowFill(.12)) })
    + (o.buckle === false ? '' : path(b, { fill: 'none', stroke: ml, 'stroke-width': 4 }) + path(b, { fill: 'none', stroke: m, 'stroke-width': 2.1 }) + path(`M${x - 6},${r1(y + h / 2 + 2.6)}h11.4`, { stroke: ml, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
}

ITEMS.dress.push(
  { id: 'ballgown', name: '公主蓬蓬裙', c1: '#ffb3cf', c2: '#fff0f6', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'party', 'elegant', 'cute'],
    sleeve: { len: .22, ease: 3, puff: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 688, wd = seamHalf(K, 420) + 3, big = Math.max(K.hi, K.wa) + 92;
      const half = y => { const t = clamp((y - 418) / (hem - 418), 0, 1); return lerp(wd, big, 1 - Math.pow(1 - t, 1.9)); };
      const r = rng(11), st = []; for (let i = 0; i < 26; i++) { const u = r() * 2 - 1, y = 450 + r() * 210; st.push([CX + u * (half(y) - 10), y, 1.8 + r() * 2.6]); }
      // an underskirt with lace, the satin over it caught up in swags with little bows
      const under = frill(ctx, 430, hem + 4, y => half(y) + 1, it.c2, { n: 13, amp: 6, seed: 4, gather: false, up: .3 });
      const lace = laceRow(k => [CX + k * (half(hem - 14) - 4), hem - 12 + 6 * (1 - k * k)], 21, 5.2, it.c2, lc);
      const sw = 5, top = [], n = 40; for (let i = 0; i <= n; i++) { const k = 2 * i / n - 1, f = (i / n * sw) % 1, y = hem - 40 + 9 * (1 - k * k) + Math.sin(Math.PI * (i === n ? 1 : f)) * 17; top.push([CX + k * (half(hem - 40) + 1), y, Math.abs(f) < .01 || i === n ? 1 : 0]); }
      const mid = lerp(418, hem - 40, .35), mid2 = lerp(418, hem - 40, .7), d = smooth([[CX - wd, 418, 1], [CX + wd, 418, 1], [CX + half(mid), mid], [CX + half(mid2), mid2], ...top.slice().reverse(), [CX - half(mid2), mid2], [CX - half(mid), mid]]);
      let folds = '', sh = ''; for (let i = 0; i <= sw; i++) { const k = 2 * i / sw - 1, x1 = CX + k * half(hem - 40), y1 = hem - 40 + 9 * (1 - k * k); if (i && i < sw) { folds += `M${r1(CX + k * wd)},424Q${r1(CX + k * half(500) * .98)},500 ${r1(x1)},${r1(y1)}`; sh += `M${r1(CX + k * wd)},424Q${r1(CX + k * half(500) * .98)},500 ${r1(x1)},${r1(y1)}L${r1(x1 + 12)},${r1(y1 + 6)}Q${r1(CX + k * half(500) * .98 + 9)},510 ${r1(CX + k * wd)},424Z`; }
        if (i < sw) for (const q of [.3, .62]) { const k2 = 2 * (i + q) / sw - 1; folds += `M${r1(CX + k2 * half(hem - 44))},${r1(hem - 33 + 9 * (1 - k2 * k2))}q${r1(-k2 * 5)},-26 ${r1(-k2 * 14)},${-46 - q * 20}`; } }
      const over = path(d, shadowFill(.16, { transform: 'translate(1,4)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.6, edge: .3, extra: path(sh, shadowFill(.1)) + ln(folds, lc, 1.5, { opacity: .42 }) + path(`M${CX + wd - 6},414Q${r1(CX + half(520) - 24)},500 ${r1(CX + big - 38)},${hem + 10}H${CX + big + 30}V414Z`, shadowFill(.12)) + path(smooth([[CX - wd * .5, 430, 1], [CX - half(500) * .62, 510], [CX - half(620) * .66, 622, 1], [CX - half(500) * .5, 520]]), { fill: '#fff', opacity: .32 }) });
      const bows = Array.from({ length: sw - 1 }, (_, i) => { const k = 2 * (i + 1) / sw - 1; return ribbonBow(ctx, CX + k * half(hem - 40), hem - 41 + 9 * (1 - k * k), .42, it.c2, { sw: 1.6, tail: 1 }); }).join('');
      const body = bodice(env, it, { neck: 'scoop', hem: 421, extra: ln(`M${CX - 15},330Q${CX - 11},380 ${CX - 8},421M${CX + 15},330Q${CX + 11},380 ${CX + 8},421`, lc, 1.3, { opacity: .5 }) });
      const nk = K.neck, trim = laceRow(k => { const a = Math.abs(k), x = k * (nk + 9.6); return [CX + x, a < .55 ? lerp(321, 316, a / .55) : lerp(316, 298, (a - .55) / .45)]; }, 11, 3.4, it.c2, lc);
      return under + lace + over + bows + glitter(st) + body + trim + dressBelt(ctx, K, it.c2, 414, 10, { ease: 3.6, buckle: false }) + ribbonBow(ctx, CX, 420, .86, it.c2, { tail: 1.5 }) + circ(CX, 420, 3.6, { fill: '#ffe08a', stroke: lineOf('#ffe08a'), 'stroke-width': 1.3 }) + circ(CX - 1, 419, 1, { fill: '#fff' });
    } },
  { id: 'lolita', name: '洛丽塔', c1: '#f9c9d9', c2: '#ffffff', pat: 'none', pc: '#ffffff', tags: ['sweet', 'cute', 'fantasy', 'vintage'],
    sleeve: { len: .27, ease: 3, puff: true, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa), wd = seamHalf(K, 420) + 3, half = b => y => { const t = clamp((y - 416) / (568 - 416), 0, 1.1); return lerp(wd, hip + b, 1 - Math.pow(1 - Math.min(1, t), 1.7)) + Math.max(0, t - 1) * 60; };
      const A = half(56), n = K.neck;
      const skirt = frill(ctx, 540, 580, y => A(y) - 1, it.c2, { n: 13, amp: 6, seed: 8, gather: false, up: .7 }) + frill(ctx, 418, 560, A, it.c1, { n: 11, amp: 6.4, seed: 3, up: .5, pat: it.patUrl }) + laceRow(k => [CX + k * (A(536) - 1), 532 + 6 * (1 - k * k)], 19, 4.6, it.c2, lc) + path(acrossD([[0, 533], [A(530) * .55, 531], [A(530), 526.4]]), { fill: 'none', stroke: lineOf(it.c1), 'stroke-width': 5, opacity: .8 }) + path(acrossD([[0, 533], [A(530) * .55, 531], [A(530), 526.4]]), { fill: 'none', stroke: darken(it.c1, .14), 'stroke-width': 3 })
        // the apron in front
        + (() => { const w0 = wd * .56, w1 = A(505) * .5, d = smooth([[CX - w0, 420, 1], [CX + w0, 420, 1], [CX + w1, 486], [CX + w1 * .8, 508], [CX, 516], [CX - w1 * .8, 508], [CX - w1, 486]]); return laceRow(k => { const a = Math.PI * (.5 + k * .52); return [CX - Math.cos(a) * -(w1 + 1), 486 + Math.sin(a) * 28]; }, 15, 4.4, it.c2, lc) + path(d, shadowFill(.12, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c2, { shade: false, sw: 1.9, noMask: true, extra: ln(`M${CX - w0 * .4},424Q${CX - w1 * .3},460 ${CX - w1 * .36},496M${CX + w0 * .4},424Q${CX + w1 * .3},460 ${CX + w1 * .4},494M${CX},424V470`, lc, 1.2, { opacity: .35 }) + path(`M${CX + w1 * .4},420Q${CX + w1 * .5},480 ${CX + w1 * .2},520H${CX + w1 + 10}V420Z`, shadowFill(.09)) }); })();
      const body = bodice(env, it, { neck: 'collar', hem: 422, extra: both(s => path(sideD([[7, 306], [13, 340], [9, 424, 1], [0, 424, 1], [0, 306, 1]], s), { fill: it.c2 })) + both(s => laceRow(k => [CX + s * lerp(10, 12.6, 1 - Math.abs(k)), 366 + k * 56], 15, 2.6, it.c2, lc)) + ln(Array.from({ length: 5 }, (_, i) => `M${CX - 8},${350 + i * 14}L${CX + 8},${360 + i * 14}M${CX + 8},${350 + i * 14}L${CX - 8},${360 + i * 14}`).join(''), darken(it.c1, .25), 1.5, { opacity: .85, pen: false }) });
      const pp = s => { const d = sideD([[1, 301, 1], [n * .6, 295], [n + 1.4, 286.4, 1], [n + 9, 288], [n + 17, 298], [n + 14, 312], [n + 1, 320], [5, 314], [1, 306, 1]], s); return laceRow(k => { const a = lerp(-.35, 2.35, (k + 1) / 2); return [CX + s * (n * .55 + Math.cos(a) * (n * .55 + 14)), 303 + Math.sin(a) * 15]; }, 8, 3.4, it.c2, lc) + path(d, shadowFill(.15, { transform: 'translate(1.2,2.6)' })) + paint(ctx, d, it.c2, { shade: false, sw: 2, noMask: true }); };
      return skirt + body + both(pp) + dressBelt(ctx, K, darken(it.c1, .14), 414, 9, { ease: 3.6, buckle: false }) + ribbonBow(ctx, CX, 317, .6, darken(it.c1, .2), { sw: 1.8, tail: 1.1 }) + ribbonBow(ctx, CX - wd * .74, 419, .5, darken(it.c1, .2), { sw: 1.7, tail: 1.3 });
    } },
  { id: 'slip', name: '吊带长裙', c1: '#c4b0f0', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'summer'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa) + 3.4, a = K.ch + 3.4, sx = Math.min(27, K.ch - 11), hem = 682;
      const R = [[0, 342], [9, 336], [sx, 325.6, 1], [a * .88, 336], [a, 347, 1], [a + .4, 360], [K.ch + 2.6, 380], [K.wa + 4, 412], [hip + 1, 456], [hip + 8, 560], [hip + 16.6, hem - 2.4, 1], [hip + 14.6, hem + .4, 1], [hip * .6, hem + 5], [0, hem + 7]].map(([d, y, c]) => [CX + d, y, c]);
      const strap = both(s => { const d = `M${X_(s, sx - .6)},327C${X_(s, sx + 1)},318 ${X_(s, K.neck + 11)},308 ${X_(s, K.neck + 9)},297`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 4 }) + path(d, { fill: 'none', stroke: it.c1, 'stroke-width': 1.7 }); });
      // satin: long soft lights beside the folds, the cowl of the neck falling in rings
      const cowl = ln(`M${CX - 21},332Q${CX},352 ${CX + 21},332M${CX - 27},334Q${CX},366 ${CX + 27},334`, lc, 1.4, { opacity: .45 }) + path(`M${CX - 21},332Q${CX},352 ${CX + 21},332Q${CX},344 ${CX - 21},332Z`, shadowFill(.12));
      const light = sheen([[CX - hip * .55, 446, CX - hip * .66, 660, 7], [CX - 5, 470, CX - 9, 640, 4.4], [CX + hip * .34, 480, CX + hip * .5, 650, 5]], .34);
      return strap + paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: longFolds([[-hip * .36, -hip * .5, 9, .09], [hip * .14, hip * .2, 8, .08], [hip * .62, hip * .86, 11, .1]], 452, hem, lc) + light + crease(CX + K.wa, 404, CX - 14, 420, 6, 2, .1) + crease(CX - K.wa, 400, CX + 4, 412, 5, -2, .08) + onePieceShade(K, K.ch + 3, hip, hip + 17, hem) + cowl });
    } },
  { id: 'pinafore', name: '背带裙', c1: '#3a5a8c', pat: 'plaid', pc: '#e8c547', overTop: true, tags: ['preppy', 'cute', 'vintage', 'sweet'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), w = Math.min(K.ch - 10, 31), wY = 410, btn = '#f0d38a';
      const bib = S([[CX, 346.8], [CX + w - 2, 346], [CX + w, 348, 1], [CX + w + 1, 372], [CX + w + 4, 400], [CX + w + 5, 416, 1], [CX, 418]]);
      const strap = s => { const X = q => X_(s, q), d = sideD([[w - 10, 350, 1], [w, 350, 1], [K.sh - 9.4, 303.4, 1], [K.sh - 19.4, 298.2, 1]], s); return path(d, shadowFill(.15, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2, edge: .7, noMask: true }); };
      return pleatSkirt(ctx, K, it, { hem: 546, fl: 32, wY, n: 7 }) + path(bib, shadowFill(.15, { transform: 'translate(1,2.6)' })) + both(strap) + paint(ctx, bib, it.c1, { pat: it.patUrl, shade: false, sw: 2.3, edge: .5, noMask: true, extra: path(`M${CX + w - 7},340h30v90h-28z`, shadowFill(.12)) + stitch(`M${CX - w + 3},350.4H${CX + w - 3}`, lighten(it.c1, .5), .9) }) + studs([[CX - w + 5.2, 355], [CX + w - 5.2, 355]], btn, 3) + waistband(K, it.c1, { y: wY, h: 12, stitch: false }) + patch(ctx, CX - 9, 372, 18, 18, it.c1, { pat: it.patUrl, r: 5 });
    } },
  { id: 'qipao', name: '旗袍', c1: '#c8102e', pat: 'none', pc: '#f2c75c', tags: ['chinese', 'elegant', 'party', 'vintage'],
    sleeve: { len: .17, ease: 3 },
    draw: (env, it) => {
      const { K, ctx } = env, gold = '#f2c75c', gl = lineOf(gold), lc = lineOf(it.c1), hx = Math.max(K.hi, K.wa) + 3, hem = 618, n = K.neck, slit = 540;
      const R = [...topRight(K, { neck: 'turtle', chest: true, ease: 3 }), [CX + K.wa + 3.4, 411], [CX + hx + 1.4, 455], [CX + hx, 520], [CX + hx - 4, hem - 2.4, 1], [CX + hx - 6, hem + .4, 1], [CX + hx * .5, hem + 4], [CX, hem + 5]];
      const pipe = (d, w2 = 1.9) => path(d, { fill: 'none', stroke: gl, 'stroke-width': w2 + 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': w2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
      // embroidery: a plum branch climbing from the hem, blossoms and buds on it
      const br = `M${CX + hx - 12},${hem - 6}C${CX + hx - 24},${hem - 46} ${CX + 12},${hem - 60} ${CX + 6},${hem - 104}C${CX + 2},${hem - 132} ${CX - 16},${hem - 150} ${CX - 27},${hem - 158}`, tw = `M${CX + 14},${hem - 62}C${CX + 26},${hem - 78} ${CX + 28},${hem - 96} ${CX + 34},${hem - 104}M${CX + 5},${hem - 106}C${CX + 14},${hem - 122} ${CX + 18},${hem - 132} ${CX + 17},${hem - 146}M${CX + hx - 22},${hem - 38}C${CX + 6},${hem - 40} ${CX - 6},${hem - 34} ${CX - 14},${hem - 40}`;
      const plum = (x, y, r, c = '#ffd9df') => { let p = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; p += disc(x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, r * .56); } let q = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - .95; q += `M${r1(x)},${r1(y)}L${r1(x + Math.cos(a) * r * .62)},${r1(y + Math.sin(a) * r * .62)}`; } return path(p, { fill: c, stroke: gl, 'stroke-width': .9 }) + path(p, { fill: c }) + path(q, { stroke: '#d9476a', 'stroke-width': .9, fill: 'none' }) + circ(x, y, r * .2, { fill: gold }); };
      const emb = path(br, { fill: 'none', stroke: gl, 'stroke-width': 4, 'stroke-linecap': 'round' }) + path(br, { fill: 'none', stroke: '#d9a63a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }) + path(tw, { fill: 'none', stroke: '#d9a63a', 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + plum(CX - 27, hem - 160, 7.4) + plum(CX + 34, hem - 106, 6.6) + plum(CX + 6, hem - 100, 8.4) + plum(CX + 18, hem - 148, 6) + plum(CX - 15, hem - 40, 7) + plum(CX + 18, hem - 58, 6) + path([[CX - 10, hem - 146], [CX + 26, hem - 90], [CX + 2, hem - 38], [CX - 34, hem - 150]].map(([x, y]) => disc(x, y, 2.2)).join(''), { fill: '#ffb9c6', stroke: gl, 'stroke-width': .8 });
      const w = n + 4.4, cd = bandD([[0, 281], [w * .6, 279.4], [w - .4, 272, 1]], [[0, 302], [w * .6, 299.8], [w + 1.4, 292.4, 1]]);
      const collar = path(cd, shadowFill(.15, { transform: 'translate(1,2.4)' })) + paint(ctx, cd, it.c1, { shade: false, sw: 2.3, noMask: true, extra: path(`M${CX - 50},270H${CX + 50}V286Q${CX},295 ${CX - 50},286Z`, shadowFill(.13)) }) + pipe(acrossD([[0, 301.6], [w * .6, 299.4], [w + 1.2, 292]]), 1.7);
      const open = `M${CX},302C${CX + 10},318 ${CX + 26},318 ${CX + K.ch - 8},330C${CX + K.ch},336 ${CX + K.ch + 2},346 ${CX + K.ch + 4},354`;
      const frog = (x, y, a) => { const d = 'M-9,0C-12,-4 -6,-5.4 -5,-1.6M-9,0C-12,4 -6,5.4 -5,1.6M-5,-1.4H5M-5,1.4H5M9,0C12,-4 6,-5.4 5,-1.6M9,0C12,4 6,5.4 5,1.6'; return g(path(d, { fill: 'none', stroke: gl, 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': 1.6, 'stroke-linecap': 'round' }) + circ(0, 0, 2.6, { fill: gold, stroke: gl, 'stroke-width': 1.1 }), { transform: `translate(${r1(x)},${r1(y)}) rotate(${a})` }); };
      const edge = both(s => path(`M${X_(s, hx - .4)},${slit}L${X_(s, hx - 7)},${hem + 8}H${X_(s, hx + 9)}V${slit}Z`, shadowFill(.18)) + pipe(`M${X_(s, hx - 1.4)},${slit}Q${X_(s, hx - 4)},580 ${X_(s, hx - 7.4)},${hem + 2}`, 1.6));
      return paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: (it.pat === 'none' ? emb : '') + onePieceShade(K, K.ch + 3, hx, hx - 3, hem) + crease(CX - K.wa, 404, CX + 2, 416, 5, -2, .1) + crease(CX + K.wa, 402, CX + 8, 418, 6, 2, .1) + pipe(acrossD([[0, hem + 1.4], [hx * .5, hem + .4], [hx - 4, hem - 3.4]]), 1.6) + edge }) + pipe(open, 1.8) + frog(CX + 8.6, 313.6, 42) + frog(CX + K.ch - 9, 329.4, 24) + collar;
    } },
  { id: 'magical', name: '魔法少女裙', c1: '#ff9ecf', c2: '#ffffff', pat: 'none', pc: '#ffe066', tags: ['fantasy', 'cute', 'party', 'sweet'],
    sleeve: { len: .22, ease: 3, puff: true, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), wd = seamHalf(K, 420) + 3, hip = Math.max(K.hi, K.wa), n = K.neck, half = (b, h) => y => { const t = clamp((y - 416) / (h - 416), 0, 1); return lerp(wd, hip + b, 1 - Math.pow(1 - t, 1.6)); };
      const A = half(64, 540), B = half(56, 520), C = half(42, 492);
      // petals: the top layer is cut into long pointed leaves of cloth
      const petals = (() => { const m = 7; let s = ''; for (const i of [0, 6, 1, 5, 2, 4, 3]) { const a = 2 * i / m - 1, b = 2 * (i + 1) / m - 1, k = (a + b) / 2, y1 = 500 + 10 * (1 - k * k), d = smooth([[CX + a * wd, 418, 1], [CX + b * wd, 418, 1], [CX + b * C(468) * 1.05, 470], [CX + k * C(500) * 1.06 + (b - a) * 9, y1 - 12], [CX + k * C(500) * 1.1, y1 + 5, 1], [CX + k * C(500) * 1.06 - (b - a) * 9, y1 - 12], [CX + a * C(468) * 1.05, 470]]); s += path(d, shadowFill(.14, { transform: 'translate(1,3)' })) + paint(ctx, d, lighten(it.c1, .2), { shade: false, sw: 2, edge: .7, noMask: true, extra: ln(`M${r1(CX + k * wd)},422Q${r1(CX + k * C(468))},470 ${r1(CX + k * C(500) * 1.08)},${r1(y1)}`, lc, 1.3, { opacity: .4 }) + (k > .2 ? path(d, shadowFill(.08)) : '') }); } return s; })();
      const sk = frill(ctx, 424, 538, A, it.c2, { n: 12, amp: 7, seed: 5, gather: false, up: .4 }) + frill(ctx, 420, 520, B, it.c1, { n: 10, amp: 7, seed: 2, gather: false, up: .5, pat: it.patUrl }) + path(acrossD([[0, 516], [B(510) * .55, 514], [B(510) + 2, 508]]), { fill: 'none', stroke: it.pc, 'stroke-width': 2.2, opacity: .95 }) + petals;
      const col = s => { const d = sideD([[.6, 350, 1], [n - 4, 318], [n + 1.4, 294], [n + 5, 287, 1], [n + 12, 289.4], [K.sh - 2, 303], [K.sh + 1, 330, 1], [K.sh * .6, 337], [5, 356, 1]], s); return path(d, shadowFill(.16, { transform: 'translate(1.2,3)' })) + paint(ctx, d, it.c2, { shade: false, sw: 2.2, noMask: true, extra: path(sideD([[K.sh - 6, 306], [K.sh - 3.4, 326.4, 1], [K.sh * .56, 333], [3, 350]], s, false), { fill: 'none', stroke: it.c1, 'stroke-width': 2.1, 'stroke-linejoin': 'round' }) }); };
      const heart = (x, y, r, c) => { const l = lineOf(c); return path(heartD(x + .6, y + 1, r + .8), { fill: l }) + path(heartD(x, y, r), { fill: c, stroke: l, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + path(heartD(x + r * .1, y + r * .12, r * .62), { fill: lighten(c, .22) }) + path(`M${r1(x - r * .7)},${r1(y - r * .3)}Q${r1(x - r * .66)},${r1(y - r * .8)} ${r1(x - r * .26)},${r1(y - r * .76)}`, { fill: 'none', stroke: '#fff', 'stroke-width': r2(r * .2), 'stroke-linecap': 'round' }); };
      return sk + bodice(env, it, { neck: 'v', vDepth: 350, hem: 422, extra: ln(`M${CX - 11},360Q${CX - 9},392 ${CX - 8},422M${CX + 11},360Q${CX + 9},392 ${CX + 8},422`, lc, 1.3, { opacity: .5 }) }) + both(col) + dressBelt(ctx, K, it.pc, 413, 10, { ease: 3.8, buckle: false }) + ribbonBow(ctx, CX, 354, .92, darken(it.c1, .14), { tail: 1.4 }) + heart(CX, 354, 8.4, '#ff4f8b') + heart(CX, 420, 6, '#ffb52e') + glitter([[CX - 40, 470, 3.6], [CX + 47, 488, 3], [CX + 16, 508, 2.6], [CX - 61, 512, 2.8], [CX - 14, 484, 2.2]]);
    } },
  { id: 'boiler', name: '连体工装服', c1: '#3e4f6e', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'cool', 'street'],
    sleeve: { len: .62, ease: 6, roll: true },
    draw: (env, it) => {
      const { K, ctx } = env, e = 6, hem = 650, lc = lineOf(it.c1), st = '#e2b45c', w = Math.min(27, K.ch - 15), x = Math.max(9 + w / 2, K.ch - 21);
      const legs = pants(env, it, { hem, ease: e, flare: 3, waist: 406, crotch: 494, cuff: 13, cuffCol: lighten(it.c1, .16), stitch: st, fly: false, pockets: 'slant', band: false, bandY: 408, extra: ln(`M${CX},412V494`, lc, 1.8, { opacity: .8 }) + stitch(`M${CX + 4.6},414V470Q${CX + 4},482 ${CX},486`, st, .95) });
      const pk = s => patch(ctx, CX + s * x - w / 2 + (s > 0 ? 1 : 0), 340, w, 28, it.c1, { flap: 'point', btn: '#cf9a4c', stitch: st, pat: it.patUrl }) ;
      const top = garment(env, it, topRight(K, { neck: 'open', vDepth: 316, hem: 419, ease: e, seam: true }), { shade: false, behind: innerTee(K, 316), extra: bodyShade(K, 420, { a: K.ch + e }) + stitch(`M${CX + 5.4},320V424M${CX - 5.4},322V424`, st, .95) + both(pk) });
      return legs + top + zip(CX, 318, 421, { c: '#cdb27a', tape: lc }) + dressBelt(ctx, K, it.c1, 411, 11, { ease: e + .8, stitch: st, metal: '#c9b26a' }) + openCollar(ctx, K, it.c1, { v: 316, t: 2, stitch: st, pat: it.patUrl });
    } },
  { id: 'shirtdress', name: '衬衫连衣裙', c1: '#9cc3e6', pat: 'gingham', pc: '#ffffff', tags: ['vintage', 'casual', 'preppy', 'summer'],
    sleeve: { len: .42, ease: 4.6, roll: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 560, flare: 27, waist: 414 }, half = skirtHalf(K, m), pw = 22;
      const skirt = paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(450) * .6, -half(560) * .66, 8, .08], [-half(450) * .3, -half(560) * .36, 6, .06], [half(450) * .4, half(560) * .44, 7, .07], [half(450) * .74, half(560) * .8, 8, .08]], 424, 566, lc) + gathers([[-26, 1, -3], [-18, 1.2, -2], [18, 1.1, 2], [27, 1, 3]], 424, -26, lc, .4) + buttonBand(420, 574, it.c1, { w0: 5.2, w1: 6 }) + stitch(acrossD([[0, 560], [40, 558.4], [half(560) + 2, 554.4]]), lc, .9, { opacity: .5 }) }) + btns(spaced(440, 540, 5, CX + .4), '#fdf6ea', 2.6) + both(s => patch(ctx, s > 0 ? CX + half(470) - 8 - pw : CX - half(470) + 8, 452, pw, 25, it.c1, { pat: it.patUrl, r: 6 }));
      const top = bodice(env, it, { neck: 'collar', hem: 418, ease: 4, extra: yokeSeam(K, lc) + buttonBand(306, 424, it.c1, { w0: 5.2, w1: 6 }) + btns(spaced(322, 398, 4, CX + .4), '#fdf6ea', 2.5) });
      return skirt + top + dressBelt(ctx, K, '#8a5a36', 410, 11, { ease: 4.6, stitch: '#d9a873' }) + shirtCollar(ctx, K, '#fdf8ef', {});
    } },
  { id: 'teadress', name: '碎花茶歇裙', c1: '#fbe6cf', pat: 'flower', pc: '#e4596b', tags: ['vintage', 'sweet', 'summer', 'elegant'],
    sleeve: { len: .25, ease: 3, puff: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 592, m = { hem, flare: 40, waist: 420 }, half = skirtHalf(K, m);
      const skirt = frill(ctx, 556, hem + 6, y => half(Math.min(y, hem)) + (y - 556) * .16, it.c1, { n: 12, amp: 5, seed: 6, pat: it.patUrl, up: .8 }) + paint(ctx, skirtPath(K, { ...m, hem: 558, flare: 34 }), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(460) * .66, -half(558) * .72, 9, .08], [-9, -14, 7, .06], [half(460) * .46, half(558) * .5, 8, .07], [half(460) * .8, half(558) * .84, 8, .08]], 428, 562, lc) + gathers([[-27, 1, -3], [-17, 1.2, -2], [-7, .9, -1], [9, 1, 1], [20, 1.2, 2], [29, 1, 3]], 428, -22, lc, .42) });
      const n = K.neck, v = 344, body = bodice(env, it, { neck: 'v', vDepth: v, hem: 422, ease: 3.6, extra: buttonBand(v + 2, 430, it.c1, { w0: 5, w1: 5.6 }) + btns(spaced(358, 404, 3, CX + .3), '#fff8ec', 2.5) });
      const wing = s => { const d = sideD([[.6, v, 1], [n - 5, 312], [n + 1.6, 287, 1], [n + 9, 288.4], [n + 19, 301], [n + 14, 320], [9, v + 1]], s); return path(d, shadowFill(.15, { transform: 'translate(1.2,2.8)' })) + paint(ctx, d, '#fffaf0', { shade: false, sw: 2, noMask: true, extra: path(d, { fill: 'none', stroke: it.pc, 'stroke-width': 4.6, opacity: .85 }) + path(d, { fill: 'none', stroke: lineOf('#fffaf0'), 'stroke-width': 2 }) }); };
      return skirt + body + both(wing) + dressBelt(ctx, K, it.pc, 414, 9, { ease: 4, buckle: false }) + ribbonBow(ctx, CX - K.wa * .56, 420, .62, it.pc, { sw: 1.8, tail: 1.6 });
    } },
  { id: 'sundress', name: '格子吊带裙', c1: '#d94a5c', pat: 'gingham', pc: '#ffffff', tags: ['summer', 'cute', 'sweet', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 524, flare: 32, waist: 422 }, half = skirtHalf(K, m), a = K.ch + 3.2, sx = Math.min(25, K.ch - 12), hem = 548;
      const skirt = frill(ctx, 518, hem, y => half(524) + (y - 518) * .34, it.c1, { n: 12, amp: 5.4, seed: 3, pat: it.patUrl, up: .85 }) + paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(460) * .62, -half(524) * .68, 8, .08], [half(460) * .5, half(524) * .54, 8, .08]], 430, 528, lc) + gathers([[-27, 1, -3], [-18, 1.2, -2], [-8, .9, -1], [9, 1, 1], [19, 1.2, 2], [28, 1, 3]], 429, -20, lc, .45) });
      // the bodice is shirred: rows of elastic with the cloth puckered between them
      const w0 = seamHalf(K, 424) + 3.6, d = S([[CX, 333], [CX + sx * .6, 331], [CX + sx + 3, 328.6, 1], [CX + a, 344, 1], [CX + a + .4, 358], [CX + w0 - .4, 404], [CX + w0, 424, 1], [CX, 427.5]]), rows = [346, 358, 370, 382, 394, 406, 417];
      let pk = ''; const r = rng(3); for (const y of rows) for (let x = -K.ch; x < K.ch; x += 5.4) pk += `M${r1(CX + x + r() * 2)},${y}q.6,${r1(2.4 + r() * 2)} 0,${r1(4 + r() * 2.4)}`;
      const strap = both(s => { const q = `M${X_(s, sx)},331C${X_(s, sx + 2)},320 ${X_(s, K.neck + 12)},308 ${X_(s, K.neck + 9.4)},296.6`; return path(q, { fill: 'none', stroke: lc, 'stroke-width': 7.4 }) + path(q, { fill: 'none', stroke: it.c1, 'stroke-width': 4.4 }); });
      const top = strap + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.5, edge: .4, extra: evenLine(rows.map(y => `M${CX - 70},${y}Q${CX},${y + 3} ${CX + 70},${y}`).join(''), lc, 1, { opacity: .3 }) + evenLine(pk, lc, 1, { opacity: .32 }) + bodyShade(K, 424, { a: K.ch + 3 }) });
      const ruff = frill(ctx, 330, 340, y => sx + 4, it.c1, { n: 9, amp: 2.6, drop: 3, pat: it.patUrl, gather: false, sw: 1.7, up: .9 });
      return skirt + top + ruff + both(s => ribbonBow(ctx, CX + s * sx, 329, .32, '#fff6f0', { sw: 1.4, tail: 1.3 }));
    } },
  { id: 'sweaterdress', name: '毛衣连衣裙', c1: '#c79a72', pat: 'none', pc: '#ffffff', tags: ['winter', 'elegant', 'casual', 'classic'],
    sleeve: { len: .96, ease: 5, cuff: 'rib' },
    sleeveDeco: (ctx, sl, P, arm, K, G) => { const len = P.body - 32; return len > 24 ? cableOn(alongSleeve(G, 5.4, 22), len, P.col, { h: 12 }) : ''; },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa) + 6, y0 = 546, hem = 562;
      const R = [...topRight(K, { neck: 'turtle', chest: true, ease: 5 }), [CX + K.wa + 7, 411], [CX + hip + 1, 455], [CX + hip + 4, 505], [CX + hip + 4.6, y0 - 4], [CX + hip + 2, y0 + 2], [CX + hip * .55, y0 + 4.6], [CX, y0 + 5.6]];
      const band = ribHem(ctx, K, it.c1, y0, hem, hip + 2.4), cx = Math.min(27, K.ch - 12);
      const ribs = both(s => evenLine([K.ch * .98, K.ch * 1.14, K.ch * 1.3].map(d => `M${X_(s, d - 5)},318C${X_(s, d - 5)},380 ${X_(s, d - 8)},400 ${X_(s, d - 6)},420S${X_(s, d + 3)},470 ${X_(s, d + 4)},${y0}`).join(''), lc, 1.1, { opacity: .3 }));
      const knit = paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: cable(CX, 316, y0 + 2, 8, it.c1, { h: 17, lw: 1.35 }) + cable(CX - cx, 318, y0 + 2, 5.4, it.c1) + cable(CX + cx, 318, y0 + 2, 5.4, it.c1) + ribs + onePieceShade(K, K.ch + 5, hip, hip + 4, hem) + crease(CX - K.wa - 2, 404, CX - 5, 418, 6, -2, .1) + crease(CX + K.wa + 2, 402, CX + 11, 420, 6, 2, .1) });
      return band.s + knit + rollNeck(ctx, K, it.c1, { pat: it.patUrl });
    } },
  { id: 'sailordress', name: '水手领连衣裙', c1: '#ffffff', c2: '#22345e', pat: 'none', pc: '#9fb7e8', tags: ['cute', 'preppy', 'sweet', 'summer'],
    sleeve: { len: .3, ease: 5, flare: 1.5, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, wY = 420;
      return pleatSkirt(ctx, K, it, { hem: 540, fl: 32, wY, n: 8, col: it.c2, pat: false }) + bodice(env, it, { neck: 'v', vDepth: 352, hem: 423, ease: 4.6 }) + waistband(K, it.c2, { h: 11, y: wY - 1, stitch: false, ease: 4 }) + sailorCollar(ctx, K, it.c2, it.c1);
    } },
);
