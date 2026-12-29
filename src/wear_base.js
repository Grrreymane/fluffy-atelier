/* ===== wear_base.js — garment shape helpers + base underlayers ===== */
/* torso garment (right half points). o: neck ('crew'|'v'|'scoop'|'square'|'turtle'|'wide'|'collar'), hem, ease, sleeveless, flare, vDepth,
   seam (the bodice of a dress), chest (stop above the waist: the caller draws the rest of a one-piece itself),
   drop (how far the hem hangs lower in the middle), tail (a shirt tail: the hem rises that much at the sides) */
function topRight(K, o = {}) {
  const e = Math.min(o.ease ?? 3, K.layered ? 4 : 99), hem = o.hem ?? 462, fl = o.flare ?? 0;
  const pts = [];
  K.pitX = K.ch + e + .6;
  switch (o.neck || 'crew') {
    case 'crew': pts.push(...crewEdge(K, { dy: o.neckDrop }).top.map(([d, y, c]) => [CX + d, y, c])); break;
    case 'v': pts.push([CX, o.vDepth || 340, 1], [CX + K.neck + 5, 291, 1]); break;
    case 'scoop': pts.push([CX, 320], [CX + 13, 316.4], [CX + K.neck + 7, 305], [CX + K.neck + 10.4, 296.4, 1]); break;
    case 'square': pts.push([CX, 326, 1], [CX + 22, 326, 1], [CX + 24, 304, 1]); break;
    case 'turtle': pts.push([CX, 296], [CX + K.neck + 4, 292]); break;
    case 'wide': pts.push([CX, 310.5], [CX + 14, 308], [CX + K.neck + 9, 301.4], [CX + K.neck + 13.6, 296.6, 1]); break;
    case 'collar': pts.push([CX, 296, 1], [CX + K.neck + 3, 292]); break;
    case 'open': pts.push([CX, o.vDepth || 312, 1], [CX + 9, 301], [CX + K.neck + 1.6, 288.5, 1]); break;
  }
  if (o.sleeveless) {
    const strap = o.strap ?? 10;
    const sx = Math.min(CX + K.sh - 14, pts[pts.length - 1][0] + strap);
    pts.push([sx, 302, 1], [CX + K.sh - 7, 306, 1], [CX + K.sh - 10, 330], [CX + K.ch + e - 1, 362]);
  } else {
    // shoulder line runs out to the shoulder point; the armhole below it is covered by the set-in sleeve
    // (a straight line to a corner: the sleeve's own edge carries on from there. Below it the cloth covers the shoulder)
    pts.push([CX + K.sh - 12, 303.5], [CX + K.sh - 1, 309.8, 1], [CX + K.sh + .7, 314.6], [CX + K.sh - .8, 328], [CX + K.ch + e + 1, 349], [CX + K.ch + e, 370]);
  }
  if (o.chest) return pts;
  // an untucked top hangs over the trousers, so it is never narrower than the waistband / hips under it;
  // a tucked top or a dress bodice may follow the waist
  const fitted = o.fit === 'fitted' || K.tucked, cover = y => fitted ? 0 : hipCover(K, y);
  const wideAt = (y, x) => Math.max(x, cover(y)), at = (y, x) => [CX + wideAt(y, x), y];
  // the bodice of a dress ends in a seam at the waist, exactly as wide as the skirt sewn on there
  if (o.seam) { const w = seamHalf(K, hem) + e + .6; pts.push([CX + w - .4, lerp(370, hem, .72)], [CX + w, hem, 1], [CX, hem + 3.5]); return pts; }
  // the hem hangs round the body: soft corners, lower in the middle; a shirt tail sweeps up to the side seams
  const drop = o.drop ?? 5.4, tail = o.tail || 0;
  // (a corner is cut off short: with the round joins of the ink that reads as soft)
  const end = x => tail ? [[CX + x, hem - tail - 2], [CX + x - 1.4, hem - tail + 1.2], [CX + x * .8, hem - tail * .28], [CX + x * .46, hem + 2.6], [CX, hem + 3.4]]
    : [[CX + x, hem - 2.4, 1], [CX + x - 2, hem + .4, 1], [CX + x * .56, hem + drop * .72], [CX, hem + drop]];
  if (o.boxy) { pts.push(at(404, K.ch + e + fl * .25 - 1), ...end(wideAt(hem, K.ch + e + fl + 1))); return pts; }
  // tucked in: the cloth blouses a little over the waistband before it goes under it
  if (K.tucked && o.fit !== 'fitted') { const y = K.waistY, k = clamp((y - 410) / 40, 0, 1), w = lerp(lerp(K.wa, K.ch, .35), Math.max(K.hi, K.wa), k * 1.6) + e; if (k > .2) pts.push([CX + lerp(K.wa, K.ch, .4) + e, 406]); pts.push([CX + w + 1.4, y - 14], [CX + w + 1.2, y - 4], [CX + w - 1.6, y + 1.6], [CX + w - 1.6, y + 30, 1], [CX, y + 30]); return pts; }
  const waist = fitted ? lerp(K.wa, K.ch, .35) : lerp(K.wa, K.ch, .85), hips = Math.max(K.hi, waist);
  pts.push(at(410, waist + e + fl * .3));
  // a short top stops where its hem is: the side never runs on below it
  if (hem - tail < 452) pts.push(...end(wideAt(hem - tail, lerp(waist, hips, clamp((hem - tail - 412) / 40, 0, 1)) + e + fl)));
  else pts.push(at(450, hips + e + fl * .7), ...end(wideAt(hem, hips + e + fl + 1)));
  return pts;
}
/* how wide clothes must be at height y to go over the waistband and hips of what is worn under them */
const hipCover = (K, y) => y < 400 ? 0 : Math.max(torsoHalfAt(K, Math.min(y, 452)), y >= 452 ? K.hi : 0) + (K.layered ? 6.2 : 7.5);
/* half width of a skirt's top edge at height y (shared by bodices, skirts and one-piece dresses) */
const seamHalf = (K, y) => Math.max(K.wa, torsoHalfAt(K, y));
/* bottoms: pants/shorts outline. o: waist(y), hem(y), ease, flare(extra half width at hem), cuff */
function pantsRight(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 668, fl = o.flare ?? 0;
  K.legs = { hem, ease: e };   // boots worn under them stay inside (upperD)
  const pts = [[CX, wY], [CX + K.wa + e, wY, 1], [CX + lerp(K.wa, K.hi, .5) + e, 432], [CX + K.hi + e, 452]];
  const ys = [490, 530, 570, 610, 650].filter(y => y < hem - 8);
  const fAt = y => fl * clamp((y - 480) / (hem - 480), 0, 1);
  for (const y of ys) pts.push([CX + legEdgeAt(K, y).o + e + fAt(y), y]);
  const eh = legEdgeAt(K, hem);
  const cy = o.crotch ?? Y.crotch + 6;
  // the two legs part below the crotch: inner edge never closer to the centre than this V
  const nIn = o.notch ?? 4;
  const minIn = y => lerp(1.2, nIn, clamp((y - cy) / Math.max(1, hem - cy), 0, 1));
  // the hem curves round the leg, with soft corners
  const xo = CX + eh.o + e + fl, xi = CX + Math.max(minIn(hem), eh.i - e * .6 - fl * .5);
  pts.push([xo, hem - 2], [xo - 1.7, hem + .4], [(xo + xi) / 2, hem + 3], [xi + 1.7, hem + .8], [xi, hem - 1.6]);
  for (const y of ys.slice().reverse()) if (y > cy + 6) pts.push([CX + Math.max(minIn(y), legEdgeAt(K, y).i - e * .6 - fAt(y) * .5), y]);
  pts.push([CX + 1.2, cy, 1], [CX, cy]);
  return pts;
}
/* skirt outline. o: waist, hem, ease, flare (hem half width beyond hip) */
function skirtRight(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 530, fl = o.flare ?? 20;
  const hipW = Math.max(K.hi, K.wa) + e;
  const wW = seamHalf(K, wY);
  return [[CX, wY], [CX + wW + e, wY, 1], [CX + lerp(K.wa, hipW, .7) + e * .3, 436], [CX + hipW + fl * .35, 466], [CX + hipW + fl, hem, 1], [CX, hem + 4]];
}
/* paint a symmetric garment */
function garment(env, it, right, o = {}) {
  const d = S(right), sailor = it.pat === 'stripe' && !o.noPat && it.def.slot === 'top';   // stripes go round the body: they are drawn, not printed
  // an untucked top shades the trousers / skirt just under its hem
  const cast = it.def.slot === 'top' && !env.K.tucked && env.castOnHips ? dropShadow(d + (o.castD || ''), env.castOnHips, .16, 1.4, 4.2) : '';
  return cast + (o.behind || '') + paint(env.ctx, d, o.col || it.c1, { pat: o.noPat || sailor ? null : it.patUrl, shade: o.shade, extra: (sailor ? roundStripes(env.K, it.pc) : '') + (o.extra || ''), sw: o.sw, edge: o.edge });
}
function roundStripes(K, col, y0 = 292, y1 = 500, step = 13.4, th = 5.4) {
  const w = Math.max(K.sh, K.hi, K.wa) + 26; let d = '';
  for (let y = y0; y < y1; y += step) { const b = clamp((y - 296) / 150, 0, 1) * 6 - 1; d += bandD([[0, y + b], [w * .5, y + b * .74], [w, y, 1]], [[0, y + b + th], [w * .5, y + b * .74 + th], [w, y + th, 1]]); }
  return path(d, { fill: col });
}
/* a knitted pullover or cardigan body: it blouses over a ribbed hem that grips the hips.
   o: neck, vDepth, ease, hem (lower edge of the rib), rib (its height), extra (what is knitted into it), ribUnder (stripes in the rib) */
function knitTop(env, it, o = {}) {
  const { K, ctx } = env, e = Math.min(o.ease ?? 5, K.layered ? 4 : 99), hem = o.hem ?? 470, rib = o.rib ?? 13, y0 = hem - rib, col = o.col || it.c1;
  const hw = K.layered ? hipCover(K, 452) + .8 : Math.max(K.hi + e + 3, hipCover(K, 452) + 2.6, K.ch + e + 1), R = topRight(K, { ...o, ease: e, chest: true }), lc = lineOf(col);
  R.push([CX + Math.max(lerp(K.wa, K.ch, .85) + e + 1, hipCover(K, 410)), 408], [CX + hw + .6, y0 - 13], [CX + hw + .8, y0 - 3], [CX + hw - 1.8, y0 + 2.4], [CX + hw * .55, y0 + 5.2], [CX, y0 + 6.4]);
  const band = ribHem(ctx, K, col, y0, hem, hw - 1.4, { under: o.ribUnder, col: o.ribCol });
  const pull = gathers([[-hw * .74, .8, 2], [-hw * .46, 1, 1.4], [-hw * .14, .7, .5], [hw * .2, .9, -.6], [hw * .5, 1.1, -1.6], [hw * .78, .8, -2.4]], x => y0 + 5.6 - 5 * (x / hw) * (x / hw), 9, lc, .42);
  return garment(env, it, R, { shade: false, castD: band.d, behind: band.s, col: o.col, edge: o.edge, extra: (o.extra || '') + bodyShade(K, y0 + 4, { a: K.ch + e + 1, k: o.shadeK ?? 1 }) + pull });
}
/* shirt collar, as in the reference: a stand (band) round the neck that closes on the top button, and two wings
   folded over it that lie flat and spread out over the collarbones. Right wing; the left one is its mirror.
   o.wide: wider spread, o.point: narrow point collar (shows inside a jacket's lapels), o.long: longer points */
function collarWing(K, o = {}) {
  const w = K.neck, d = (w - 17) * .6;
  if (o.point) return [[CX + 2.5, 303, 1], [CX + w + 1.5, 288], [CX + w + 4, 296], [CX + 15.5 + d, o.long ? 328 : 323, 1], [CX + 4.5, 309.5, 1]];
  const py = o.long ? 330 : 324, px = w + (o.wide ? 12 : 9.4);
  return [[CX + 2.5, 303, 1], [CX + w * .62, 296], [CX + w + 1.6, 286.4, 1], [CX + w + 8, 288.4], [CX + w + 14.6, 297, 1], [CX + px, py, 1], [CX + px * .52, 314.6], [CX + 4.6, 309.6, 1]];
}
/* o.pat: fabric pattern, o.buttonDown: little buttons under the points, o.stitch: topstitch colour, o.tip: a coloured line along the edge */
function shirtCollar(ctx, K, col, o = {}) {
  const w = K.neck, lc = lineOf(col), R = collarWing(K, o);
  const band = smooth([[CX - w - 2, 283.5, 1], [CX - w * .45, 292.5], [CX, 297], [CX + w * .45, 292.5], [CX + w + 2, 283.5, 1], [CX + w + 3.5, 291, 1], [CX + w * .5, 300], [CX, 305],
    [CX - w * .5, 300], [CX - w - 3.5, 291, 1]]);
  // topstitch: the wing outline pulled in towards its middle
  const inset = (pts, k = .84) => { const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; return smooth(pts.map(([x, y, c]) => [r1(mx + (x - mx) * k), r1(my + (y - my) * k), c])); };
  let s = paint(ctx, band, shadeOf(col, .06), { pat: o.pat, shade: false, sw: 2.2, noMask: true, extra: path(`M${CX - 40},280H${CX + 40}V291Q${CX},303 ${CX - 40},288Z`, shadowFill(.13)) }) + btns([[CX, 300.6]], o.btn || lighten(col, .5), 2.1);
  const L = R.map(([x, y, c]) => [mirX(x), y, c]);
  for (const pts of [L, R]) {
    const d = smooth(pts);
    // the wing lies on the shirt: a thin cast shadow down-right of it (light from the upper left)
    s += path(d, shadowFill(.16, { transform: 'translate(1.4,2.8)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.3, edge: .85, noMask: true,
      extra: o.tip ? path(inset(pts, .8), { fill: 'none', stroke: o.tip, 'stroke-width': 1.5 }) : o.point ? '' : stitch(inset(pts), o.stitch || lc, .8, { opacity: o.stitch ? .9 : .35 }) });
  }
  if (o.buttonDown) s += btns([R[3], L[3]].map(p => [r1(lerp(p[0], CX, .13)), p[1] - 4.5]), lighten(col, .5), 1.7);
  return s;
}
/* a collar worn open: the wings fall back from a V, the inside of the stand showing beside the neck. v: the point of the V */
function openCollar(ctx, K, col, o = {}) {
  const n = K.neck, v = o.v ?? 312, lc = lineOf(col), t = o.t ?? 0;
  const W = [[.4, v, 1], [8.6, v - 12.4], [n - .8, 290], [n + 1.8, 284.4, 1], [n + 7.8, 287.4], [n + 14.6 + t, 297, 1], [n + 10 + t, 322 + t * .6, 1], [n - 1.6, 313.4 + t * .3], [9.6, v - 1.4]];
  const inn = s => path(sideD([[.4, v - .4, 1], [6, v - 13], [n - 4.6, 290.6], [n - .4, 282, 1], [n + 5, 285, 1], [n - .4, 293], [9, v - 8]], s), { fill: shadeOf(col, .2), stroke: lc, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  const st = W.map(([d, y]) => [d, y]), mx = st.reduce((a, p) => a + p[0], 0) / st.length, my = st.reduce((a, p) => a + p[1], 0) / st.length;
  const wing = s => { const d = sideD(W, s);
    return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.3, edge: .9, noMask: true, extra: o.stitch ? stitch(sideD([[lerp(W[5][0], mx, .16), lerp(W[5][1], my, .16), 1], [lerp(W[6][0], mx, .2), lerp(W[6][1], my, .22), 1], [n - 1.4, 310.6 + t * .3], [12, v - 4]], s, false), o.stitch, .95) : '' }); };
  return both(inn) + both(wing);
}
function hoodBack(ctx, K, col) {
  const d = S([[CX, 262], [CX + 26, 263], [CX + 44, 270], [CX + K.neck + 36, 284], [CX + K.neck + 40, 300], [CX + K.neck + 30, 314], [CX, 316]]);
  const fold = S([[CX, 280], [CX + K.neck + 10, 280], [CX + K.neck + 24, 288], [CX + K.neck + 26, 300], [CX, 300]]);
  return paint(ctx, d, col, { shade: false, extra: path(fold, { fill: shadeOf(col, .14) }) + ln(`M${CX + K.neck + 30},286Q${CX + K.neck + 34},296 ${CX + K.neck + 31},306M${CX - K.neck - 30},286Q${CX - K.neck - 34},296 ${CX - K.neck - 31},306`, lineOf(col), 1.3, { opacity: .5 }) });
}
/* soft fold shadows on a woven top, as in the reference: crescents running from under the arms down towards the
   waist, deeper on the right (away from the light); multiplied on like every shadow (pass inside the garment's extra) */
function sideFolds(K, hem = 466, k = 1) {
  const one = (s, depth) => {
    const X = x => r1(CX + s * x), a = K.ch - 1, b = K.ch + 2;
    return path(`M${X(a)},356Q${X(a - 13)},384 ${X(a - 20)},${416}Q${X(a - 9)},388 ${X(a)},356Z`, shadowFill(depth * k))
      + path(`M${X(b)},402Q${X(b - 16)},${(402 + hem) / 2 + 4} ${X(b - 30)},${hem - 6}Q${X(b - 12)},${(402 + hem) / 2 - 2} ${X(b)},402Z`, shadowFill(depth * .9 * k));
  };
  return one(1, .1) + one(-1, .06);
}
function buttons(xs, ys, col, r = 2.6) {
  let s = '';
  for (const y of ys) for (const x of xs) s += circ(x, y, r, { fill: col, stroke: lineOf(col), 'stroke-width': 1.2 });
  return s;
}
function pocket(x, y, w, h, col, o = {}) {
  const lc = lineOf(col);
  let s = path(`M${x},${y}h${w}v${h - 4}q0,4 -4,4h${-(w - 8)}q-4,0 -4,-4z`, { fill: o.fill || 'none', stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  if (o.pleat) s += ln(`M${x + w / 2 - 3},${y + 6}V${y + h - 1}M${x + w / 2 + 3},${y + 6}V${y + h - 1}`, lc, 1.1, { opacity: .45 });
  // the flap lies on the pocket: a thin cast shadow under it
  if (o.flap) s += path(`M${x - 1},${y - 1}h${w + 2}v7q-${(w + 2) / 2},5 -${w + 2},0z`, shadowFill(.14, { transform: 'translate(1,2.2)' }))
    + path(`M${x - 1},${y - 1}h${w + 2}v7q-${(w + 2) / 2},5 -${w + 2},0z`, { fill: o.flapFill || col, stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' })
    + (o.flapButton ? circ(x + w / 2, y + 6.5, 2.8, { fill: o.flapButton, stroke: lineOf(o.flapButton), 'stroke-width': 1.1 }) : circ(x + w / 2, y + 6, 1.6, { fill: lc }));
  if (o.stitch) s += stitch(`M${x + 2.5},${y + 2.5}v${h - 6}M${x + w - 2.5},${y + 2.5}v${h - 6}`, o.stitch, 1.1);
  return s;
}

/* ---- base layers, used when slots are empty ---- */
BASE_ITEMS.push(
  { id: 'basetank', name: '打底背心', c1: '#fdf5e9', tags: [], draw: (env, it) => garment(env, it, topRight(env.K, { neck: 'scoop', sleeveless: true, hem: 458, strap: 9 })) },
  { id: 'baseshorts', name: '打底短裤', c1: '#cbbfb5', tags: [], draw: (env, it) => garment(env, it, pantsRight(env.K, { hem: 500, ease: 2.5 })) },
);
