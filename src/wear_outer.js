/* ===== wear_outer.js — outerwear (layered over tops) ===== */
/* one front of a coat or jacket, right side: over the shoulder, down the side, round the hem and up the front edge.
   o: ease, hem, flare, drop (how much lower the hem hangs in front), loose (0: follows the waist, 1: hangs straight),
   belt (y of a belt that pulls it in), neckY, edge: the front edge from the hem up to the neck */
function frontPanel(K, o = {}) {
  const e = o.ease ?? 7, hem = o.hem ?? 474, fl = o.flare ?? 0, drop = o.drop ?? 5, hip = Math.max(K.hi, K.wa) + e + 1.6, hx = hip + fl;
  const waist = lerp(Math.max(K.wa, K.ch - 6) + e + 1, Math.max(K.ch + e, hip - 3), o.loose ?? .3), wy = o.belt ?? 410;
  K.pitX = K.ch + e + .6;
  const R = [[K.neck + 5, o.neckY ?? 290, 1], [K.sh - 11, 301], [K.sh, 308.2, 1], [K.sh + 1.8, 313.4], [K.sh, 328], [K.ch + e + 1, 350], [K.ch + e, 372], [waist, wy]];
  if (hem > 464) R.push([hip, 451]);
  if (hem > 505) R.push([lerp(hip, hx, .42), lerp(451, hem, .45)]);
  const E = o.edge, f = E[0]; R.push([hx, hem - 2.4, 1], [hx - 2, hem + .4, 1], [lerp(hx, f[0], .48), hem + drop * .7], ...E);
  return R;
}
/* both fronts painted, the wearer's left (on our right) over the right one. o.inside(s): what is drawn on the cloth and kept
   within it, o.on(s): what is sewn on top; o.left: other measures for the front underneath */
function fronts(env, it, o = {}) {
  const { K, ctx } = env, col = o.col || it.c1, pat = o.pat === undefined ? it.patUrl : o.pat, e = o.ease ?? 7, hem = o.hem ?? 474;
  const dR = sideD(frontPanel(K, o), 1), dL = sideD(frontPanel(K, { ...o, ...(o.left || {}) }), -1), a = K.ch + e + 1, x1 = Math.max(K.hi, K.wa) + e + 1.6 + (o.flare ?? 0);
  const cast = env.castOnTop ? dropShadow(dR + dL + (o.castD || ''), env.castOnTop, .16, 1.8, 4.2) : '', sh = s => o.shade === false ? '' : coatShade(K, a, x1, hem, s, o.belt);
  const one = (s, d) => paint(ctx, d, col, { pat, shade: false, sw: o.sw, extra: (o.inside ? o.inside(s) : '') + sh(s) }) + (o.on ? o.on(s) : '');
  return cast + (o.behind || '') + one(-1, dL) + one(1, dR);
}
/* the shade on a coat: in from under the arm on the lit side, all down the other side, following the flare of the skirts */
function coatShade(K, a, x1, hem, s, belt) {
  const w = belt ?? 404, X = d => X_(s, d);
  return s < 0 ? path(`M${X(a + 3)},346C${X(a - 3)},366 ${X(a - 8)},384 ${X(a - 14)},${w}Q${X(a - 8)},${w + 5} ${X(a - 2)},${w - 4}L${X(a + 12)},${w - 16}Z`, shadowFill(.08))
    : path(`M${X(a + 2)},338C${X(a - 5)},364 ${X(a - 9)},384 ${X(a - 14)},${w}C${X(a - 16)},${w + 9} ${X(lerp(a, x1, .55) - 11)},${r1(lerp(w, hem, .5))} ${X(x1 - 12)},${hem + 12}H${X(x1 + 30)}V338Z`, shadowFill(.13));
}
/* half of a hem band (ribbed, or cut from the cloth) under a blouson that is worn open; g: distance of its front end from the middle */
function bandPiece(ctx, col, y0, y1, hw, g, s, o = {}) {
  const lc = lineOf(col), d = sideD([[g, y0 + 3.4, 1], [hw * .6, y0 + 2.4], [hw - 1.4, y0 - 1.4, 1], [hw - .8, y1 - 2.4], [hw - 2, y1 + .3], [hw * .6, y1 + 3.8], [g + 1.4, y1 + 5], [g, y1 + 3.6]], s);
  let ribs = ''; if (o.ribs !== false) for (let x = g + 2.4; x < hw - 1; x += 2.8) ribs += `M${X_(s, x)},${y0 - 2}V${y1 + 6}`;
  return { d, s: paint(ctx, d, col, { shade: false, sw: 2.4, edge: o.ribs === false ? .7 : .2, noMask: true, extra: (o.under || '') + evenLine(ribs, lc, 1.1, { opacity: .34 }) + path(sideD([[g - 4, y0 + 7], [hw * .6, y0 + 6], [hw + 4, y0 + 1.6], [hw + 4, y0 - 8, 1], [g - 4, y0 - 8, 1]], s), shadowFill(.15)) + (s > 0 ? path(`M${CX + hw - 9},${y0 - 6}h20v${y1 - y0 + 14}h-22z`, shadowFill(.11)) : '') }) };
}
/* a blouson: its body blouses over a band at the hips. g: gap of the open front (0: closed), y0, y1: the band */
function blouson(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 7, y0 = o.y0 ?? 456, y1 = o.y1 ?? 470, g0 = o.g ?? 0, hw = Math.max(K.hi, K.wa) + e + 2.4, bc = o.band || shadeOf(it.c1, .07);
  const edge = g0 ? [[g0 + 1, y0 + 5], [g0 - .4, y0 + 3], [g0 - .6, 400], ...(o.lapel || [[g0 - .8, 340]])] : [[-(o.over ?? 0), y0 + 5.4, 1], [-(o.over ?? 0), o.v ?? 300, 1]];
  const R = { ...o, ease: e, hem: y0 + 2, flare: .8, drop: 4, loose: o.loose ?? .5, edge };
  const bands = g0 ? [-1, 1].map(s => bandPiece(ctx, bc, y0, y1, hw - .6, g0, s, { ribs: o.ribs, under: o.under && o.under(s) })) : [ribHem(ctx, K, null, y0, y1, hw - .6, { col: bc, under: o.under && o.under(0) })];
  const pull = s => gathers([[s * hw * .34, .8, -s], [s * hw * .58, 1, -s * 1.6], [s * hw * .8, .8, -s * 2.4]], x => y0 + 4 - 4 * (x / hw) * (x / hw), 9, lineOf(it.c1), .4);
  return fronts(env, it, { ...R, castD: bands.map(b => b.d).join(''), behind: bands.map(b => b.s).join(''), inside: s => (o.inside ? o.inside(s) : '') + pull(s) });
}
/* a collar on a coat: two wings that fall open from the neck to the front edges at (x, v). t: size, o.cord: corduroy */
function coatCollar(ctx, K, col, o = {}) {
  const n = K.neck, x = o.x ?? 0, v = o.v ?? 316, t = o.t ?? 0, lc = lineOf(col), low = o.tip ?? 327;
  const W = [[x + .4, v, 1], [lerp(x, n, .52), lerp(v, 290, .46)], [n + 1, 292], [n + 3.2, 284.4, 1], [n + 10, 287], [n + 18.6 + t, 298.4, 1], [n + 14.4 + t, low, 1], [n + 2 + t * .5, lerp(v, low, .45) - 3], [x + 7.6, v + .8]];
  const inn = s => path(sideD([[x, v - .6, 1], [lerp(x, n, .4), lerp(v, 290, .42)], [n - 3.4, 291], [n + .6, 282, 1], [n + 6, 285, 1], [n, 296], [x + 6, v - 2]], s), { fill: o.lining || shadeOf(col, .2), stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' });
  const mx = W.reduce((a, p) => a + p[0], 0) / W.length, my = W.reduce((a, p) => a + p[1], 0) / W.length, inn2 = (i, k = .2) => [lerp(W[i][0], mx, k), lerp(W[i][1], my, k), 1];
  let cd = ''; if (o.cord) for (let y = 280; y < low + 6; y += 2.7) cd += `M${CX - 60},${r1(y)}H${CX + 60}`;
  const wing = s => { const d = sideD(W, s); return path(d, shadowFill(.18, { transform: 'translate(1.6,3.4)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.4, edge: .85, noMask: true,
    extra: (cd ? evenLine(cd, lc, 1, { opacity: .3, transform: `rotate(${s * 24} ${CX + s * n} 300)` }) : '') + (o.stitch ? stitch(sideD([inn2(5, .13), inn2(6, .17), [n + 2 + t * .5, lerp(v, low, .45) - 5.6], [x + 9.4, v - 2]], s, false), o.stitch, .95) : '') + (s > 0 ? path(sideD([W[5], W[6], [n + 8, low - 8], [n + 11, 300]], 1), shadowFill(.1)) : '') }); };
  return both(inn) + both(wing);
}
/* press studs and metal buttons: a dome with a rim and a glint */
const studs = (at, c = '#d9dde4', r = 2.6) => { const l = lineOf(c), all = f => at.map(f).join(''); return path(all(([x, y]) => disc(x + .5, y + .9, r + .5)), shadowFill(.2)) + path(all(([x, y]) => disc(x, y, r)), { fill: c, stroke: l, 'stroke-width': 1.2 }) + path(all(([x, y]) => disc(x, y, r * .52)), { fill: 'none', stroke: l, 'stroke-width': .7, opacity: .5 }) + path(all(([x, y]) => disc(x - r * .34, y - r * .36, r * .24)), { fill: '#fff', opacity: .9 }); };
/* a zip: tape, teeth and slider */
function zip(x, y0, y1, o = {}) {
  const m = o.c || '#cdbd90', l = lineOf(m); let s = path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: o.tape || l, 'stroke-width': 5, 'stroke-linecap': 'butt' }) + path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: m, 'stroke-width': 2.8 }) + path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: l, 'stroke-width': 2.8, 'stroke-dasharray': '.9 1.7', opacity: .75 });
  if (o.slider !== false) s += path(`M${x - 2.6},${y0 - 1}h5.2l-.7,6h-3.8z`, { fill: m, stroke: l, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }) + path(`M${x - 1.5},${y0 + 5}h3l.6,8q-2.1,1.4 -4.2,0z`, { fill: o.pull || m, stroke: l, 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
  return s;
}
/* a pocket mouth cut on the slant: a narrow welt, or a flap with a button. (x, y): its upper inner end, l: length, h: height, a: slant */
function slant(ctx, s, x, y, l, h, a, col, o = {}) {
  const c = Math.cos(a), n = Math.sin(a), P = (u, v, k) => [x + u * c - v * n * .9, y + u * n + v * c, k], d = sideD([P(0, 0, 1), P(l, 0, 1), P(l + .6, h - 1.6), P(l - 1, h + .3), P(l / 2, h + (o.sag ?? .8)), P(1, h + .3), P(-.4, h - 1.6)], s);
  return path(d, shadowFill(.17, { transform: 'translate(1,2.6)' })) + paint(ctx, d, col, { shade: false, noMask: true, sw: o.sw ?? 1.9, edge: .9, pat: o.pat, extra: o.stitch ? stitch(sideD([P(1.6, 1.8), P(l - 1.6, 1.8), P(l - 1.6, h - 1.8), P(1.6, h - 1.8), P(1.6, 1.8)], s, false), o.stitch, .9) : '' })
    + (o.btn ? btns([[CX + s * P(l * .5, h * .56)[0], P(l * .5, h * .56)[1]]], o.btn, o.br ?? 2.1) : '');
}
/* the strap on a shoulder */
function epaulette(ctx, K, s, col, o = {}) {
  const n = K.neck, y = d => lerp(301, 308.2, (d - K.sh + 11) / 11), a = n + (o.from ?? 9), d = sideD([[a, y(a) + 2.4], [K.sh - .6, y(K.sh) + 2.6, 1], [K.sh - 1.2, y(K.sh) + 10.4, 1], [a + 2, y(a) + 9.4], [a - 1.6, y(a) + 5.4, 1]], s);
  return path(d, shadowFill(.16, { transform: 'translate(.8,2.4)' })) + paint(ctx, d, col, { shade: false, sw: 1.9, edge: .9, noMask: true }) + (o.btn ? btns([[CX + s * (a + 4.4), y(a) + 6.6]], o.btn, 2.1) : '');
}
/* long folds falling from the waist of a coat to its hem */
const longFolds = (list, y0, y1, lc) => list.map(([x0, x1, w = 6, dep = .09]) => { const a = CX + x0, b = CX + x1, s = Math.sign(x0) || 1, m = r1((y0 + y1) / 2);
  return path(`M${r1(a)},${y0}C${r1(lerp(a, b, .2))},${m - 20} ${r1(lerp(a, b, .7))},${m + 20} ${r1(b)},${y1 + 8}H${r1(b + w)}C${r1(lerp(a, b, .7) + w * .7)},${m + 20} ${r1(lerp(a, b, .3) + w * .3)},${m - 10} ${r1(a)},${y0}Z`, shadowFill(dep)) + ln(`M${r1(a)},${y0}C${r1(lerp(a, b, .2))},${m - 20} ${r1(lerp(a, b, .7))},${m + 20} ${r1(b)},${y1 + 4}`, lc, 1.5, { opacity: .45 }); }).join('');
/* ---------- a tailored jacket ----------
   Drawn the way it is worn: the wearer's right front and lapel first, the left one buttoned over it. o: ease, hem,
   open (how far apart the fronts fall below the last button), vee (where the lapels cross), lw (lapel width). */
function tailored(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 6, hem = o.hem ?? 467, vee = o.vee ?? 400, open = o.open ?? 0, lw = o.lw ?? clamp(K.sh - 11.5, 36.5, 47), lc = lineOf(it.c1), pat = it.patUrl;
  const hip = Math.max(K.hi, K.wa) + 8.6, waist = Math.max(K.wa, K.ch - 5) + e + 1;
  K.pitX = K.ch + e + .6;
  const side = [[K.ch + e + 1, 350], [K.ch + e, 372], [waist, 408], [hip - 1.6, 446], [hip + .6, hem - 4]];
  const sideAt = y => { for (let i = 1; i < side.length; i++) if (y <= side[i][1]) return lerp(side[i - 1][0], side[i][0], clamp((y - side[i - 1][1]) / (side[i][1] - side[i - 1][1]), 0, 1)); return hip; };
  const rollX = y => lerp(K.neck + 3.4, -2.6, (y - 287.5) / (vee - 287.5));
  const front = [[K.neck + 3.4, 288, 1], [K.sh - 11, 301], [K.sh, 308.2, 1], [K.sh + 1.8, 313.4], [K.sh, 328], ...side, [hip - 1.8, hem + .8], [hip * .58, hem + 4.4], [13 + open, hem + 5.4], [7.6 + open * .8, hem + 2.6], [4.8 + open * .6, hem - 5],
    [1.6 + open * .3, hem - 17], [-3.2, Math.max(vee + 14, hem - 36)], [-3.8, vee + 8], [-2.6, vee, 1]];
  const P = (pts, s) => smooth(pts.map(([x, y, c]) => [CX + s * x, y, c])), dR = P(front, 1), dL = P(front, -1);
  // folds: the cloth nips in at the waist and pulls a little towards the button
  const fold = s => { const X = d => r1(CX + s * d), w = sideAt(406);
    return path(`M${X(sideAt(378) + 1)},378Q${X(w - 6)},394 ${X(w - 17)},403Q${X(w - 7)},409 ${X(sideAt(430) + 1)},430Q${X(w + 1)},404 ${X(sideAt(378) + 1)},378Z`, shadowFill(s > 0 ? .1 : .07))
      + ln(`M${X(w - 2)},398Q${X(w - 9)},403 ${X(w - 19)},403.4M${X(9)},${vee + 3}Q${X(16)},${vee - 1} ${X(24)},${vee - 6}M${X(9)},${vee + 7}Q${X(15)},${vee + 8} ${X(21)},${vee + 12}`, lc, 1.3, { opacity: .55 })
      + ln(`M${X(lw * .6)},368Q${X(lw * .58)},392 ${X(lw * .62)},414`, lc, 1.1, { opacity: .4 }); };
  // hip flaps: they follow the side and stand a little proud of it
  const flap = s => { const y = o.flapY ?? 416, h = o.flapH ?? 17, X = d => CX + s * d, x0 = sideAt(y) - 26, d = smooth([[X(x0), y + 1.6, 1], [X(sideAt(y) + 1.2), y - .6, 1], [X(sideAt(y + h) + 2), y + h - 1, 1], [X(lerp(x0, sideAt(y + h), .5)), y + h + 2], [X(x0 + 1.4), y + h + 1, 1]]);
    return path(d, shadowFill(.16, { transform: 'translate(1.2,2.8)' })) + paint(ctx, d, it.c1, { pat, sw: 2.2, edge: .9, shade: false }); };
  const collar = s => P([[K.neck + 3.4, 287, 1], [K.neck + 10, 290.4], [lw - 9, 300.5], [lw - 3.4, 311, 1], [lw - 12.4, 316.6, 1], [rollX(306), 306, 1]], s);
  const lapel = s => P([[rollX(305.6), 305.6, 1], [lw - 12.4, 316.6, 1], [lw + .2, 324.6, 1], [lw - 1.6, 334], [lw * .74, 354], [lw * .36, 378], [-2.4, vee + 1, 1]], s);
  const up = lighten(it.c1, .035);
  const turned = s => path(lapel(s) + collar(s), shadowFill(.2, { transform: 'translate(1.6,3)', 'clip-path': ctx.clip(s > 0 ? dR : dL) })) + paint(ctx, lapel(s), up, { pat, sw: 2.4, edge: 1, noMask: true, shade: s > 0 ? 'lr' : false, extra: ln(`M${CX + s * (lw - 13)},318Q${CX + s * (lw * .52)},344 ${CX + s * 4},${vee - 12}`, lc, 1, { opacity: .16 }) })
    + paint(ctx, collar(s), o.collar || up, { pat: o.collar ? null : pat, sw: 2.4, edge: 1, noMask: true, shade: false });
  const seam = s => path(`M${CX + s * (sideAt(hem - 8) - 1)},${hem - 6}Q${CX + s * hip * .5},${hem + 1.6} ${CX + s * (12 + open)},${hem + 1.4}`, { fill: 'none', stroke: lc, 'stroke-width': .9, opacity: .35, 'stroke-linecap': 'round' });
  const cast = env.castOnTop ? dropShadow(dR + dL, env.castOnTop, .16, 1.6, 4.6) : '';
  return cast + paint(ctx, dL, it.c1, { pat, extra: fold(-1) + seam(-1) }) + (o.under ? o.under(-1, { lw, sideAt }) : '') + (o.pocket || flap)(-1, { lw, sideAt }) + turned(-1)
    + paint(ctx, dR, it.c1, { pat, extra: path(dR, shadowFill(0)) + fold(1) + seam(1) }) + (o.under ? o.under(1, { lw, sideAt }) : '') + (o.pocket || flap)(1, { lw, sideAt }) + turned(1);
}
/* a metal button: rim, dish and a glint */
function brassButton(x, y, r, c = '#e6b84a') {
  const l = lineOf(c);
  return circ(x + .6, y + 1, r + .5, { fill: l }) + circ(x, y, r, { fill: c, stroke: l, 'stroke-width': 1.5 }) + circ(x, y, r * .6, { fill: 'none', stroke: darken(c, .24), 'stroke-width': 1, opacity: .75 })
    + path(`M${r1(x - r * .62)},${r1(y + r * .1)}A${r1(r * .64)},${r1(r * .64)} 0 0 1 ${r1(x + r * .12)},${r1(y - r * .62)}`, { fill: 'none', stroke: '#fff7dc', 'stroke-width': r1(r * .3), 'stroke-linecap': 'round', opacity: .95 });
}
/* small buttons up the back of a sleeve, above the hem */
const cuffButtons = (n, c, r = 1.9) => (ctx, sl, P, arm, K, G) => Array.from({ length: n }, (_, i) => { const p = G.across(-5.4 - i * 4.7, 0, 0)(.11); return circ(p.x, p.y, r, { fill: c, stroke: lineOf(c), 'stroke-width': 1 }) + circ(p.x - .5, p.y - .6, r * .32, { fill: '#fff', opacity: .8 }); }).join('');
/* wide lapels with a collar above them, for the big coats. lw: how far they reach, vee: where the fronts cross */
function wideLapels(ctx, K, col, o = {}) {
  const n = K.neck, lw = o.lw, v = o.vee, x0 = o.x0 ?? -3, y = o.gorge ?? 313, lc = lineOf(col), up = lighten(col, .035), roll = q => lerp(n + 3.4, x0, (q - 287.5) / (v - 287.5));
  const lapel = s => sideD([[roll(y - 9), y - 9, 1], [lw - 11, y + 2.6, 1], [lw + 2.6, y + 8.6, 1], [lw - .4, y + 20], [lw * .74, lerp(y + 20, v, .5)], [lw * .32, v - 8], [x0, v + 1.6, 1]], s);
  const coll = s => sideD([[n + 3.2, 284.6, 1], [n + 11, 287.4], [lw - 5, 299.6], [lw + 2.4, y - 2, 1], [lw - 10.6, y + 4.2, 1], [roll(y - 8), y - 8, 1]], s), k = { pat: o.pat, sw: 2.4, edge: 1, noMask: true, shade: false };
  return [-1, 1].map(s => path(lapel(s) + coll(s), shadowFill(.18, { transform: 'translate(1.6,3.4)' })) + paint(ctx, lapel(s), up, { ...k, extra: ln(`M${X_(s, lw - 13)},${y + 4}Q${X_(s, lw * .5)},${r1(lerp(y, v, .55))} ${X_(s, 4)},${v - 12}`, lc, 1, { opacity: .16 }) + (s > 0 ? path(sideD([[lw + 4, y + 6], [lw * .5, lerp(y, v, .72)], [6, v], [lw + 6, v]], 1), shadowFill(.12)) : '') + (o.stitch ? stitch(sideD([[lw - 10, y + 5], [lw - 1.6, y + 9.4, 1], [lw - 4, y + 20], [lw * .68, lerp(y + 20, v, .5)], [lw * .28, v - 10]], s, false), o.stitch, .95) : '') })
    + paint(ctx, coll(s), o.collar || up, { ...k, pat: o.collar ? null : o.pat, extra: o.stitch ? stitch(sideD([[n + 12, 291], [lw - 6.4, 302.6], [lw - 1, y - 2.8, 1], [lw - 11, y + 1.4]], s, false), o.stitch, .95) : '' })).join('');
}
/* a plaited leather button */
const footballs = (at, r = 3.4, c = '#7a4a28') => { const l = lineOf(c); return btns(at, c, r, { holes: false }) + evenLine(at.map(([x, y]) => `M${r1(x - r * .7)},${r1(y - r * .2)}Q${x},${r1(y - r * .5)} ${r1(x + r * .7)},${r1(y + r * .2)}M${r1(x - r * .5)},${r1(y + r * .5)}Q${x},${r1(y + r * .1)} ${r1(x + r * .3)},${r1(y - r * .7)}M${r1(x - r * .1)},${r1(y + r * .8)}Q${r1(x + r * .3)},${r1(y + r * .2)} ${r1(x + r * .7)},${r1(y - r * .4)}`).join(''), l, .9, { opacity: .6 }); };
/* suede on the elbows, sewn on by hand */
function elbowPatch(ctx, sl, P, arm, K) {
  const p = cutPolyline(arm.pts, K.L1 + 3), q = p[p.length - 1], q0 = p[p.length - 2], a = r1(Math.atan2(q.y - q0.y, q.x - q0.x) * 180 / Math.PI), w = K.arm * .84, c = '#8a5c3a', tf = { transform: `translate(${r1(q.x + arm.side * 2.4)},${r1(q.y)}) rotate(${a})` };
  const d = `M-14,-1C-14,${r1(-w * .9)} -6,${r1(-w)} 1,${r1(-w)}C10,${r1(-w)} 15,${r1(-w * .6)} 14.6,0C15,${r1(w * .7)} 9,${r1(w)} 0,${r1(w)}C-8,${r1(w)} -14,${r1(w * .8)} -14,-1Z`;
  return g(path(d, shadowFill(.14, { transform: 'translate(1,1.6)' })) + path(d, { fill: c, stroke: lineOf(c), 'stroke-width': 1.8 }) + path(d, { fill: 'none', stroke: lighten(c, .5), 'stroke-width': 1.1, 'stroke-dasharray': '2.2 2', transform: 'scale(.78)' }), tf);
}
const sleeveSheen = (op, u = -.42) => (ctx, sl, P, arm, K, G) => { const at = alongSleeve(G, K.arm + 4, 0), s = arm.side > 0 ? -u : u, a = at(s, 12), b = at(s * 1.1, P.body * .44), c = at(s, P.body * .52), d = at(s * 1.05, P.body * .86); return sheen([[...a, ...b, 2.6], [...c, ...d, 2.2]], op); };
/* small knitted v's here and there, enough to say that the cloth is knitted */
const knitMarks = (spots, lc, op = .3) => evenLine(spots.map(([x, y]) => [[0, 0], [5.4, 0], [2.7, 4.4]].map(([a, b]) => `M${r1(CX + x + a - 1.8)},${r1(y + b - 1.4)}l1.8,2.4l1.8,-2.4`).join('')).join(''), lc, 1.05, { opacity: op });

ITEMS.outer.push(
  { id: 'blazer', name: '藏青西装外套', c1: '#2a3458', pat: 'none', pc: '#8d9bbd', tags: ['preppy', 'classic', 'office', 'elegant'],
    sleeve: { len: .9, ease: 6 }, sleeveDeco: cuffButtons(3, '#e6b84a'),
    draw: (env, it) => {
      const { ctx } = env, vee = 400;
      return tailored(env, it, { vee, under: (s, m) => s > 0 ? breastPocket(ctx, it, m, '#fdf8ee') : '' }) + brassButton(CX + 1, vee + 4.5, 5.3) + brassButton(CX + 1, vee + 31, 5.3);
    } },
  { id: 'tweed', name: '粗花呢夹克', c1: '#7f6e55', pat: 'herring', pc: '#4e4233', tags: ['preppy', 'classic', 'vintage', 'autumn'],
    sleeve: { len: .92, ease: 6 }, sleeveDeco: (ctx, sl, P, arm, K, G) => elbowPatch(ctx, sl, P, arm, K) + cuffButtons(3, '#7a4a28', 2.1)(ctx, sl, P, arm, K, G),
    draw: (env, it) => {
      const { ctx } = env, vee = 398, w = 26;
      const pocket = (s, m) => patch(ctx, s > 0 ? CX + m.sideAt(440) - 3.4 - w : CX - m.sideAt(440) + 3.4, 423, w, 31, it.c1, { flap: 'round', fh: 9.6, pat: it.patUrl, btn: '#7a4a28', br: 2.3 });
      return tailored(env, it, { vee, hem: 474, open: 2, pocket, under: (s, m) => s > 0 ? breastPocket(ctx, it, m, '#c8693a') : '' }) + footballs([[CX + 1, vee + 5], [CX + 1, vee + 32]], 4.4);
    } },
  { id: 'varsity', name: '学院棒球夹克', c1: '#2f4e8a', c2: '#f3ead6', pat: 'none', pc: '#ffffff', tags: ['preppy', 'sporty', 'street', 'vintage'],
    sleeve: { len: .95, ease: 7, color: 'c2', cuff: 'rib' }, sleeveDeco: sleeveSheen(.5),
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, g = 9, lc = lineOf(it.c1), y0 = 455, y1 = 470;
      const bars = s => [5.6, 10.2].map(k => path(sideD([[0, y0 + k + 3.4], [40, y0 + k + 2], [80, y0 + k - 3.4]], s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 2.2 })).join('');
      const body = blouson(env, it, { g, ease: 7, y0, y1, band: it.c1, under: bars, lapel: [[g - .8, 346], [g - .6, 334, 1]],
        inside: s => crease(X_(s, 38), 434, X_(s, 17), s > 0 ? 404 : 412, 6, s * 2, .08), on: s => slant(ctx, s, K.wa - 13, 400, 23, 6.6, 1.02, it.c2, { stitch: darken(it.c2, .3) }) });
      // the ribbed collar runs round the neck and down to the first stud, two stripes in it
      const E = t => [[lerp(g - 1.6, g + 7, t), lerp(332, 338.6, t)], [lerp(n - 4, n + 3.4, t), lerp(307, 315, t)], [lerp(n + .8, n + 8, t), lerp(293, 299, t)], [lerp(n + 1.8, n + 10.4, t), lerp(284, 287.6, t)]];
      const collar = s => { const a = E(0), b = E(1), d = smooth([...a.map(([d2, y], i) => [CX + s * d2, y, i === 0 || i === 3 ? 1 : 0]), ...b.slice().reverse().map(([d2, y], i) => [CX + s * d2, y, i === 0 || i === 3 ? 1 : 0])]); const at = (P, t) => { const k = t * 3, i = Math.min(2, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
        let r = ''; for (let t = .03; t < 1; t += .06) { const p = at(a, t), q = at(b, t); r += `M${X_(s, p[0])},${r1(p[1])}L${X_(s, q[0])},${r1(q[1])}`; }
        return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2.3, noMask: true, edge: .3, extra: evenLine(r, lc, 1, { opacity: .4 }) + [.36, .68].map(t => path(sideD(E(t), s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 1.9 })).join('') }); };
      const ys = spaced(352, 446, 5).map(q => q[1]);
      return body + both(collar) + studs(ys.map(y => [CX + g + 4.4, y]), '#e9e4d6', 2.8) + studs(ys.map(y => [CX - g - 4.2, y]), '#b9bdc6', 1.9) + blockText('F', CX + (g + K.ch + 11) / 2, 366, 1.42, it.c2, '#c9374b', { sw: 4.2 });
    } },
  { id: 'chore', name: '复古工装夹克', c1: '#c08a4a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'casual', 'autumn'],
    sleeve: { len: .94, ease: 7.4, fold: 9 },
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .42), lc = lineOf(it.c1), hem = 490, e = 7.4, side = Math.max(K.hi, K.wa) + e, pw = 27, cw = clamp(K.ch - 18, 19, 24);
      const seams = s => stitch(`M${X_(s, 13)},338Q${X_(s, 14.6)},420 ${X_(s, 16)},${hem + 5}M${X_(s, 15.6)},338Q${X_(s, 17.2)},420 ${X_(s, 18.6)},${hem + 5}`, st, .95) + stitch(sideD([[10, hem - 2.4], [side * .5, hem - 4], [side + 8, hem - 8]], s, false), st, .95) + crease(X_(s, side - 2), 404, X_(s, 22), s > 0 ? 422 : 416, 6, -s * 3, .09);
      const pk = s => patch(ctx, s > 0 ? CX + side - 4 - pw : CX - side + 4, 430, pw, 33, it.c1, { stitch: st, pat: it.patUrl, r: 6 });
      const px = CX + (K.ch + 23) / 2 - cw / 2, pencil = g(path('M-1.7,0V-11.5L0,-15.5L1.7,-11.5V0Z', { fill: '#f0c34a', stroke: lineOf('#f0c34a'), 'stroke-width': 1.2, 'stroke-linejoin': 'round' }) + path('M-1,-13.2L0,-15.5L1,-13.2Z', { fill: '#3a2a2a' }), { transform: `translate(${r1(px + cw * .34)},352) rotate(-7)` });
      return fronts(env, it, { ease: e, hem, loose: .75, drop: 5.4, edge: [[14, hem + 4.6], [12, hem + 2], [10.6, 430], [9.6, 336, 1]], inside: seams, on: s => pk(s) + (s > 0 ? pencil + patch(ctx, px, 349, cw, 24, it.c1, { stitch: st, pat: it.patUrl }) : '') })
        + coatCollar(ctx, K, it.c2, { x: 9.4, v: 331, tip: 331, t: 1.4, cord: true }) + btns(spaced(350, 452, 4).map(([, y], i) => [CX + 14.6 + i * .7, y]), '#4a4048', 3.2);
    } },
  { id: 'denimjk', name: '牛仔夹克', c1: '#5677a8', pat: 'none', pc: '#ffffff', tags: ['workwear', 'street', 'casual', 'vintage'],
    sleeve: { len: .95, ease: 6.6, cuff: 'band' },
    draw: (env, it) => {
      const { K, ctx } = env, st = '#e8b95c', lc = lineOf(it.c1), g = 10, m = (g + K.ch) / 2 + 3.4, y0 = 452, y1 = 466;
      // the yoke comes down to a point over each pocket, two seams run together from there to the waistband
      const seams = s => { const X = d => X_(s, d), yoke = `M${X(K.ch + 12)},341L${X(m)},350.6L${X(g - 2)},344`, v1 = `M${X(m + 10)},358L${X(m + 3.6)},${y0 + 4}`, v2 = `M${X(m - 9.6)},358L${X(m - 5.4)},${y0 + 4}`;
        return path(`M${X(m - 7)},366Q${X(m - 1)},410 ${X(m - 2)},446Q${X(m + 6)},410 ${X(m + 6)},366Z`, { fill: lighten(it.c1, .3), opacity: .3 }) + ln(yoke + v1 + v2, lc, 1.7, { opacity: .8, pen: false }) + stitch(`M${X(K.ch + 12)},343.4L${X(m)},353L${X(g - 2)},346.4M${X(m + 12)},358L${X(m + 5.6)},${y0 + 4}M${X(m - 7.6)},358L${X(m - 3.4)},${y0 + 4}M${X(g + 3)},346V${y0 + 6}`, st, 1); };
      const flap = s => { const w = Math.min(25, K.ch - 17), x = CX + s * m - w / 2, y = 352, d = `M${r1(x)},${y}L${r1(x + w)},${y}L${r1(x + w - .4)},${y + 9.4}L${r1(x + w / 2)},${y + 14}L${r1(x + .4)},${y + 9.4}Z`;
        return path(d, shadowFill(.18, { transform: 'translate(1,2.8)' })) + paint(ctx, d, it.c1, { shade: false, noMask: true, sw: 2, edge: .9, pat: it.patUrl, extra: stitch(`M${r1(x + 2.2)},${y}V${y + 8}L${r1(x + w / 2)},${y + 11.8}L${r1(x + w - 2.2)},${y + 8}V${y}`, st, 1) }) + studs([[r1(x + w / 2), y + 8]], '#cf9a4c', 2.5); };
      return blouson(env, it, { g, ribs: false, band: it.c1, ease: 6.8, y0, y1, lapel: [[g - .6, 332, 1]], inside: seams, on: flap, under: s => stitch(sideD([[g, y1 + 1.4], [30, y1 - .4], [70, y1 - 6]], s, false) + sideD([[g, y0 + 7], [30, y0 + 6], [70, y0]], s, false), st, 1) })
        + coatCollar(ctx, K, it.c1, { x: g - 1, v: 328, tip: 330, t: 1, stitch: st, pat: it.patUrl }) + studs([[0, 350], [0, 374], [0, 398], [0, 422], [0, 443], [0, y0 + 11.6]].map(([, y]) => [CX + g + 4.6, y]), '#cf9a4c', 2.7);
    } },
  { id: 'a2', name: 'A-2飞行夹克', c1: '#6b4130', c2: '#3a2722', pat: 'none', pc: '#ffffff', tags: ['vintage', 'cool', 'workwear', 'classic'],
    sleeve: { len: .95, ease: 7, cuff: 'rib' }, sleeveDeco: sleeveSheen(.2),
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .24), v = 324, y0 = 454, pw = clamp(K.wa - 6, 25, 30), px = Math.max(8.4, K.wa - 23);
      const pk = s => patch(ctx, s > 0 ? CX + px : CX - px - pw, 408, pw, 29, it.c1, { flap: 'point', fh: 10, btn: '#2c1a14', br: 2.4, stitch: st });
      const shine = s => (s < 0 ? sheen([[CX - K.ch - 1, 344, CX - K.ch + 2, 396, 4], [CX - 21, 356, CX - 25, 398, 2.6]], .2) : sheen([[CX + 14, 344, CX + 17, 392, 2.4]], .13)) + ln(`M${X_(s, 6)},${v + 8}V${y0 + 4}`, lineOf(it.c1), 1.1, { opacity: .5, pen: false }) + crease(X_(s, K.ch + 4), 392, X_(s, 16), 402, 5, -s * 2, .1);
      return blouson(env, it, { ease: 7, y0, y1: 469, band: it.c2, v, inside: shine, on: s => epaulette(ctx, K, s, it.c1, { btn: '#2c1a14', from: 12 }) + pk(s) })
        + zip(CX, v + 3, 472, { c: '#cdb27a', tape: '#24140f', pull: '#8a5a34' }) + coatCollar(ctx, K, it.c1, { x: 0, v, tip: 331, t: 1.8, stitch: st, lining: '#7d3a26' }) + studs([[CX - K.neck - 13.4, 326], [CX + K.neck + 13.4, 326]], '#2c1a14', 2);
    } },
  { id: 'trench', name: '经典风衣', c1: '#cfb47f', pat: 'none', pc: '#ffffff', tags: ['classic', 'elegant', 'office', 'autumn'],
    sleeve: { len: .95, ease: 7.4 },
    sleeveOver: (ctx, sl, P, arm, K, G) => { const d = sleeveBand(G.across(-19, 1), G.across(-12.6, 1)), p = G.across(-15.8, 0, 0)(arm.side > 0 ? .3 : .3), b = '#7a5634'; return path(d, shadowFill(.13, { transform: 'translate(.6,1.8)' })) + paint(ctx, d, P.col, { shade: false, sw: 1.9, edge: .8 }) + path(`M${r1(p.x - 3)},${r1(p.y - 4)}h6.4v8h-6.4z`, { fill: 'none', stroke: lineOf(b), 'stroke-width': 3 }) + path(`M${r1(p.x - 3)},${r1(p.y - 4)}h6.4v8h-6.4z`, { fill: 'none', stroke: b, 'stroke-width': 1.5 }); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 600, bY = 418, e = 8, v = 350, lw = clamp(K.sh - 9, 39, 50), st = darken(it.c1, .24);
      const hip = Math.max(K.hi, K.wa) + e + 1.6, bw = lerp(Math.max(K.wa, K.ch - 6) + e + 1, Math.max(K.ch + e, hip - 3), .1) + 1.6;
      const inside = s => (s < 0 ? longFolds([[-31, -43, 7, .08], [-22, -27, 5, .07]], bY, hem, lc) : longFolds([[7, 12, 6, .09], [30, 45, 8, .1]], bY, hem, lc)) + stitch(sideD([[-30, hem + 1.6], [20, hem], [90, hem - 7]], s, false), st, .95, { opacity: .8 }) + (s > 0 ? stitch(`M${CX - 13.6},${v}V${hem + 6}`, st, .95, { opacity: .8 }) : '');
      const flapS = sideD([[K.neck + 8, 294, 1], [K.sh - 1, 308.8, 1], [K.sh - 1.4, 326], [K.ch + 4, 346], [K.ch - 8, 360], [17, 354.6, 1]], -1);
      const gun = path(flapS, shadowFill(.16, { transform: 'translate(1.4,3)' })) + paint(ctx, flapS, it.c1, { shade: false, sw: 2, edge: .7, pat: it.patUrl, extra: stitch(sideD([[K.sh - 5, 311], [K.sh - 5.4, 326], [K.ch, 343], [K.ch - 9.6, 356], [19, 351.4]], -1, false), st, .95, { opacity: .8 }) });
      const body = fronts(env, it, { ease: e, hem, flare: 17, drop: 6, belt: bY, loose: .1, edge: [[-17, hem + 5, 1], [-17.6, 500], [-17, v - 2, 1]], inside, on: s => (s < 0 ? gun : '') + epaulette(ctx, K, s, it.c1, { btn: '#5a4028', from: 14 }) + slant(ctx, s, K.wa - 4, 440, 31, 7.4, 1.16, it.c1, { btn: '#5a4028', br: 2.2, stitch: st }) });
      const bd = bandD([[0, bY - 4], [bw * .6, bY - 5], [bw, bY - 7.4]], [[0, bY + 9.4], [bw * .6, bY + 8.2], [bw + .6, bY + 5]]), lb = '#7a5634';
      // the belt: buckled in the middle, its end pushed through and falling
      const tail = smooth([[CX + 5, bY - 3, 1], [CX + 22, bY - 1], [CX + 30, bY + 12], [CX + 33, bY + 36, 1], [CX + 28, bY + 39.6, 1], [CX + 22, bY + 36.6, 1], [CX + 20, bY + 16], [CX + 5, bY + 9, 1]]);
      const belt = path(bd, shadowFill(.16, { transform: 'translate(1,3.4)' })) + paint(ctx, bd, it.c1, { shade: false, sw: 2.2, edge: .8, noMask: true, extra: stitch(acrossD([[0, bY - 1.6], [bw * .6, bY - 2.6], [bw, bY - 5]]), st, .9, { opacity: .8 }) + stitch(acrossD([[0, bY + 7], [bw * .6, bY + 5.8], [bw, bY + 2.6]]), st, .9, { opacity: .8 }) + path(`M${CX + bw * .7},${bY - 10}h60v24h-64z`, shadowFill(.12)) })
        + both(s => paint(ctx, `M${r1(CX + s * bw * .66 - 2.6)},${bY - 7.6}h5.2v17h-5.2z`, it.c1, { shade: false, sw: 1.7, edge: .8, noMask: true })) + path(tail, shadowFill(.16, { transform: 'translate(1.2,3)' })) + paint(ctx, tail, it.c1, { shade: false, sw: 2, edge: .8, noMask: true, extra: path(`M${CX + 26},${bY}h14v44h-10z`, shadowFill(.1)) })
        + path(`M${CX - 7},${bY - 8}h15q1.6,0 1.6,1.6v18.4q0,1.6 -1.6,1.6h-15q-1.6,0 -1.6,-1.6v-18.4q0,-1.6 1.6,-1.6z`, { fill: 'none', stroke: lineOf(lb), 'stroke-width': 5 }) + path(`M${CX - 7},${bY - 8}h15q1.6,0 1.6,1.6v18.4q0,1.6 -1.6,1.6h-15q-1.6,0 -1.6,-1.6v-18.4q0,-1.6 1.6,-1.6z`, { fill: 'none', stroke: lb, 'stroke-width': 2.8 }) + path(`M${CX - 8},${bY + 2.6}h13`, { stroke: lineOf(lb), 'stroke-width': 2.4, 'stroke-linecap': 'round' });
      return body + btns([362, 390, 450, 478].flatMap(y => [[CX - 11, y], [CX + 14, y]]), '#5a4028', 3.5) + wideLapels(ctx, K, it.c1, { lw, vee: v, x0: -4, stitch: st, pat: it.patUrl }) + belt;
    } },
  { id: 'cardigan', name: '学院开衫', c1: '#7b8f5c', pat: 'none', pc: '#ffffff', tags: ['preppy', 'casual', 'vintage', 'autumn'],
    sleeve: { len: .95, ease: 6, cuff: 'rib' },
    // two stripes round one arm, as on a letterman's
    sleeveDeco: (ctx, sl, P, arm, K, G) => arm.side < 0 ? '' : [34, 43].map(q => path(sleeveBand(G.across(q - P.body, 3), G.across(q + 5.4 - P.body, 3)), { fill: '#f2e8d0' })).join(''),
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), c = shadeOf(it.c1, .08), v = 372, y1 = 476, pw = 24, px = Math.max(10.4, K.wa - 18);
      const pk = s => { const x = s > 0 ? CX + px : CX - px - pw, y = 421; let r = ''; for (let i = 2; i < pw - 1; i += 2.8) r += `M${r1(x + i)},${y}v6.6`; return patch(ctx, x, y, pw, 28, it.c1, { r: 6, pat: it.patUrl }) + path(`M${x},${y}h${pw}v6.6h${-pw}z`, { fill: c, stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + evenLine(r, lc, 1, { opacity: .4 }); };
      const body = blouson(env, it, { ease: 6, y0: 462, y1, v, loose: .5, inside: s => knitMarks(s < 0 ? [[-34, 352], [-22, 398], [-46, 440]] : [[26, 378], [15, 400], [40, 446]], lc) + crease(X_(s, K.ch + 2), 396, X_(s, 17), s > 0 ? 410 : 405, 6, -s * 2, .09), on: pk });
      // the ribbed button band runs round the neck and down the front
      const band = s => { const A = [[n + 1.4, 284.4], [n + 1, 296], [n - 5, 322], [-3.6, 372], [-5.4, 392], [-5.4, 440], [-5.4, y1 + 5]], B = [[n + 9.8, 287.4], [n + 9.4, 300], [n + 3.4, 326], [6.6, 374], [5.8, 394], [5.8, 440], [5.8, y1 + 5]], cor = (q, i, l) => [CX + s * q[0], q[1], i === 0 || i === l - 1 ? 1 : 0];
        const d = smooth([...A.map((q, i) => cor(q, i, 7)), ...B.slice().reverse().map((q, i) => cor(q, i, 7))]); let r = ''; const at = (P, t) => { const k = t * 6, i = Math.min(5, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
        for (let t = .02; t < 1; t += t < .5 ? .032 : .024) { const p = at(A, t), q = at(B, t); r += `M${X_(s, p[0])},${r1(p[1])}L${X_(s, q[0])},${r1(q[1])}`; }
        return path(d, shadowFill(.14, { transform: 'translate(1.2,2)' })) + paint(ctx, d, c, { shade: false, sw: 2.1, noMask: true, edge: .3, extra: evenLine(r, lc, .95, { opacity: .32 }) }); };
      return body + band(-1) + band(1) + footballs(spaced(384, 466, 5, CX + .3), 3.2, '#8a5a34');
    } },
  { id: 'vest', name: '菱格毛衣背心', c1: '#efe6d2', pat: 'argyle', pc: '#355690', tags: ['preppy', 'classic', 'vintage', 'office'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), v = 368, e = 5, y0 = 455, y1 = 469, hw = Math.max(K.hi + e + 2, K.ch + e + 1), rc = shadeOf(it.c1, .07);
      const R = [[0, v, 1], [n + 5, 291, 1], [K.sh - 13, 302.2], [K.sh - 5.6, 306.4, 1], [K.sh - 9.4, 326], [K.ch, 345], [K.ch + e + .8, 360], [K.ch + e, 374], [lerp(K.wa, K.ch, .8) + e + 1, 409], [hw + .4, y0 - 13], [hw + .6, y0 - 3], [hw - 1.8, y0 + 2.4], [hw * .55, y0 + 5.2], [0, y0 + 6.4]].map(([d, y, c]) => [CX + d, y, c]);
      const d = S(R), band = ribHem(ctx, K, it.c1, y0, y1, hw - 1.4, {});
      const arm = s => { const a = [[K.sh - 5.6, 306.4], [K.sh - 9.4, 326], [K.ch, 345], [K.ch + e + .8, 361]], b = [[K.sh - 12.6, 303], [K.sh - 16.4, 325], [K.ch - 7.4, 349], [K.ch - 2, 366]], q = smooth([...a.map(([x, y], i) => [CX + s * x, y, i % 3 === 0]), ...b.slice().reverse().map(([x, y], i) => [CX + s * x, y, i % 3 === 0])]); let r = ''; for (let t = .04; t < 1; t += .07) { const k = t * 3, i = Math.min(2, Math.floor(k)); r += `M${X_(s, lerp(a[i][0], a[i + 1][0], k - i))},${r1(lerp(a[i][1], a[i + 1][1], k - i))}L${X_(s, lerp(b[i][0], b[i + 1][0], k - i))},${r1(lerp(b[i][1], b[i + 1][1], k - i))}`; } return path(q, { fill: rc, stroke: lc, 'stroke-width': 1.3, 'stroke-opacity': .6 }) + evenLine(r, lc, .95, { opacity: .32 }); };
      const cast = env.castOnTop ? dropShadow(d + band.d, env.castOnTop, .16, 1.6, 4) : '';
      return cast + band.s + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, extra: both(arm) + bodyShade(K, y0 + 4, { a: K.ch + e }) + crease(CX - 26, 420, CX + 10, 392, 7, 2, .08) }) + vBand(ctx, K, v, it.c1, it.pat === 'argyle' ? [[.52, it.pc, 2.2]] : []);
    } },
  { id: 'waistcoat', name: '西装马甲', c1: '#5a5f70', pat: 'none', pc: '#8a8fa0', tags: ['classic', 'office', 'vintage', 'elegant'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), v = 364, hw = Math.max(K.wa + 5, K.hi) + 4, gold = '#e0b85a', gl = lineOf(gold);
      const F = [[n + 5.4, 290.8, 1], [K.sh - 15, 302.6, 1], [K.sh - 14, 326], [K.ch - 2, 350], [K.ch + 4, 370], [Math.max(K.wa, K.ch - 6) + 5.4, 410], [hw, 446, 1], [hw * .62, 460], [15, 476, 1], [6, 465], [-3, 458, 1], [-3.4, 400], [-3, v, 1], [n - 4, 322]];
      const front = s => { const d = sideD(F, s), X = q => X_(s, q);
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, extra: (s < 0 ? path(`M${X(K.ch + 6)},340Q${X(K.ch - 8)},384 ${X(K.wa - 7)},410Q${X(K.wa)},414 ${X(K.wa + 12)},404Z`, shadowFill(.08)) : path(`M${X(K.sh)},306L${X(K.sh - 24)},306Q${X(K.ch - 10)},370 ${X(K.wa - 7)},412Q${X(K.wa - 8)},440 ${X(hw - 14)},480H${X(hw + 20)}V306Z`, shadowFill(.13)))
          + ln(`M${X(K.wa * .56)},376Q${X(K.wa * .5)},404 ${X(K.wa * .56)},428`, lc, 1.3, { opacity: .5 }) + crease(X(K.wa + 5), 398, X(9), s > 0 ? 408 : 403, 5, -s * 2, .09) + stitch(sideD([[-.4, v + 3], [n - 1.6, 323], [n + 8, 294]], s, false), lc, .8, { opacity: .35 }) })
          + slant(ctx, s, 11, 424 + (s > 0 ? 1 : 0), Math.min(23, K.wa - 8), 6.4, -.1, it.c1, { pat: it.patUrl }) + slant(ctx, s, Math.max(13, K.ch - 25), 383, 17, 5.4, -.1, it.c1, { pat: it.patUrl, sw: 1.7 }); };
      const cast = env.castOnTop ? dropShadow(sideD(F, 1) + sideD(F, -1), env.castOnTop, .16, 1.6, 4) : '';
      // a watch chain from a buttonhole to the pocket, a little medal hanging from it
      const ch = `M${CX},402C${CX + 5},420 ${CX + 15},424 ${CX + 21},423.4`, chain = path(ch, shadowFill(.0)) + path(ch, { fill: 'none', stroke: gl, 'stroke-width': 3.4, 'stroke-linecap': 'round' }) + path(ch, { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-dasharray': '2.3 1.1' }) + path(`M${CX},402q-1.4,7 .4,12`, { fill: 'none', stroke: gl, 'stroke-width': 3 }) + path(`M${CX},402q-1.4,7 .4,12`, { fill: 'none', stroke: gold, 'stroke-width': 1.6, 'stroke-dasharray': '2 1' }) + circ(CX + .8, 417, 3, { fill: gold, stroke: gl, 'stroke-width': 1.2 });
      return cast + front(-1) + front(1) + btns(spaced(374, 446, 6, CX), '#3a3a44', 2.7) + chain;
    } },
  { id: 'duffle', name: '牛角扣大衣', c1: '#c79a5c', pat: 'none', pc: '#ffffff', tags: ['classic', 'preppy', 'winter', 'cute'],
    sleeve: { len: .95, ease: 8 },
    sleeveOver: (ctx, sl, P, arm, K, G) => { const d = sleeveBand(G.across(-17, .9), G.across(-11, .9)), p = G.across(-14, 0, 0)(.24); return path(d, shadowFill(.12, { transform: 'translate(.6,1.8)' })) + paint(ctx, d, P.col, { shade: false, sw: 1.8, edge: .8 }) + btns([[r1(p.x), r1(p.y)]], '#5a3a26', 2.2); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 548, e = 8.4, side = Math.max(K.hi, K.wa) + e + 1, st = darken(it.c1, .26), pw = 29;
      const yoke = s => { const d = sideD([[s > 0 ? -5 : 0, 300, 1], [K.neck + 5, 290.6, 1], [K.sh - 11, 301.6], [K.sh, 308.8, 1], [K.sh + 1.2, 322], [K.sh - 1, 339, 1], [K.sh * .55, 349], [s > 0 ? -5 : 0, 351, 1]], s); return path(d, shadowFill(.15, { transform: 'translate(.8,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2, edge: .6, pat: it.patUrl, extra: stitch(sideD([[-6, 347.6], [K.sh * .55, 345.6], [K.sh - 3, 336]], s, false), st, .95, { opacity: .8 }) + (s > 0 ? path(`M${CX + K.sh - 9},296h30v60h-34z`, shadowFill(.12)) : '') }); };
      const pk = s => patch(ctx, s > 0 ? CX + side - 3 - pw : CX - side + 3, 462, pw, 35, it.c1, { flap: 'round', fh: 11, r: 5, btn: false, stitch: st, pat: it.patUrl });
      const body = fronts(env, it, { ease: e, hem, flare: 11, loose: .8, drop: 6, edge: [[-5, hem + 5.6, 1], [-5, 300, 1]], inside: s => (s < 0 ? longFolds([[-28, -36, 7, .07]], 424, hem, lc) : longFolds([[25, 32, 8, .08]], 430, hem, lc) + stitch(`M${CX - 1.6},352V${hem + 6}`, st, .95, { opacity: .7 })) + crease(X_(s, K.ch + 4), 392, X_(s, 24), s > 0 ? 410 : 404, 6, -s * 2, .08) + stitch(sideD([[-6, hem + .6], [side * .5, hem - 1.6], [side + 16, hem - 7]], s, false), st, .95, { opacity: .8 }), on: s => yoke(s) + pk(s) });
      // horn toggles: leather tabs, a doubled cord, the toggle lying across the edge
      const tg = y => { const lt = '#6b4328', ll = lineOf(lt), rope = '#efe3c6', rl = lineOf(rope), horn = '#ead9b4', hl = '#6a4a2c';
        const tab = s => paint(ctx, smooth([[CX + s * 15.6 - (s > 0 ? 1.4 : 1.4), y - 5.4, 1], [CX + s * 25 - 1, y - 2.6], [CX + s * 26.4 - 1, y], [CX + s * 25 - 1, y + 2.6], [CX + s * 15.6 - 1.4, y + 5.4, 1]]), lt, { shade: false, sw: 1.6, noMask: true, edge: .7 });
        const cord = `M${CX - 17},${y - 2}Q${CX - 6},${y - 3.6} ${CX + 5},${y - 2.6}M${CX - 17},${y + 2}Q${CX - 6},${y + 3.6} ${CX + 5},${y + 2.6}M${CX + 14},${y}H${CX + 2}`;
        const h = `M${CX - 8},${y - 2.4}Q${CX},${y - 4.6} ${CX + 9},${y - 2.6}Q${CX + 11.4},${y} ${CX + 9},${y + 2.6}Q${CX},${y + 4.4} ${CX - 8},${y + 2.4}Q${CX - 9.6},${y} ${CX - 8},${y - 2.4}Z`;
        return both(tab) + path(cord, { fill: 'none', stroke: rl, 'stroke-width': 3.4, 'stroke-linecap': 'round' }) + path(cord, { fill: 'none', stroke: rope, 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + path(h, shadowFill(.2, { transform: 'translate(.8,2)' })) + path(h, { fill: horn, stroke: hl, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }) + path(`M${CX + 4},${y - 3.2}Q${CX + 11},${y - 2.4} ${CX + 9.6},${y + 1.6}Q${CX + 6},${y + 2.8} ${CX + 3.4},${y + 2.8}Q${CX + 6},${y} ${CX + 4},${y - 3.2}Z`, { fill: '#b98a56', opacity: .7 }) + ln(`M${CX - 1},${y - 3}V${y + 3}`, hl, 1.5, { opacity: .7, pen: false }) + path(`M${CX - 6.4},${y - 1.6}Q${CX - 2},${y - 2.8} ${CX + 3},${y - 2.2}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .8 }); };
      return { hood: hoodBack(ctx, K, it.c1, { lining: '#a8343c', pat: ctx.pattern('tartan', '#1f3a34', '#a8343c') }), main: body + [368, 402, 436].map(tg).join('') + hoodFront(ctx, K, it.c1) };
    } },
  { id: 'tang', name: '盘扣唐装', c1: '#b8202e', c2: '#f2c75c', pat: 'none', pc: '#d9a63a', tags: ['chinese', 'classic', 'party', 'winter'],
    sleeve: { len: .95, ease: 7, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), gold = it.c2, gl = lineOf(gold), n = K.neck, hem = 480, e = 7, side = Math.max(K.hi, K.wa) + e + 2;
      // woven medallions, tone on tone: four clouds curling round a blossom
      const tuan = (x, y, r) => { let d = disc(x, y, r) + disc(x, y, r * .84); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, X = (k, b) => `${r1(x + Math.cos(a + b) * r * k)},${r1(y + Math.sin(a + b) * r * k)}`; d += `M${X(.72, -.5)}C${X(.86, 0)} ${X(.6, .62)} ${X(.42, .3)}C${X(.36, .02)} ${X(.62, -.02)} ${X(.6, .16)}`; } for (let i = 0; i < 5; i++) { const a = i * 1.2566; d += disc(x + Math.cos(a) * r * .17, y + Math.sin(a) * r * .17, r * .1); } return d; };
      const w = [[-31, 344, 11], [-20, 398, 11.5], [-42, 436, 11], [-14, 458, 10], [30, 366, 11.5], [21, 420, 11], [44, 456, 11], [48, 396, 10], [-46, 384, 9.5]], brocade = it.pat === 'none' ? path(w.map(([x, y, r]) => tuan(CX + x, y, r)).join(''), { fill: 'none', stroke: lighten(it.c1, .24), 'stroke-width': 1.25, opacity: .62 }) : '';
      const pipe = (d, w2 = 2.1) => path(d, { fill: 'none', stroke: gl, 'stroke-width': w2 + 1.6, 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': w2, 'stroke-linejoin': 'round' });
      const body = fronts(env, it, { ease: e, hem, loose: .6, drop: 5, edge: [[0, hem + 5, 1], [0, 298, 1]], inside: s => brocade + crease(X_(s, K.ch + 3), 394, X_(s, 12), s > 0 ? 408 : 402, 6, -s * 2, .1) + pipe(sideD([[0, hem + .6], [side * .5, hem - 1.2], [side + 8, hem - 6.6]], s, false), 1.7) + path(`M${X_(s, side + 5)},${hem - 25}L${X_(s, side - 6)},${hem + 6}H${X_(s, side + 8)}Z`, shadowFill(.16)) + ln(`M${X_(s, side - .4)},${hem - 25}L${X_(s, side - 5.6)},${hem + 4}`, lc, 1.6, { opacity: .8 }) });
      const nk = n + 5.4, cd = bandD([[0, 281.6], [nk * .6, 279.6], [nk - .4, 273, 1]], [[0, 303], [nk * .6, 300.6], [nk + 2, 292.6, 1]]);
      const collar = path(cd, shadowFill(.15, { transform: 'translate(1,2.6)' })) + paint(ctx, cd, it.c1, { shade: false, sw: 2.4, noMask: true, edge: .3, extra: path(`M${CX - 50},270H${CX + 50}V287Q${CX},296 ${CX - 50},287Z`, shadowFill(.13)) }) + pipe(acrossD([[0, 302.4], [nk * .6, 300], [nk + 1.8, 292.2]]), 1.8);
      // a frog: cord doubled back on itself, a clover of loops at either end, a knot in the middle
      const frog = y => { const arm = s => `M${X_(s, 2.6)},${y - 1.5}H${X_(s, 11)}M${X_(s, 2.6)},${y + 1.5}H${X_(s, 11)}M${X_(s, 11)},${y - 1.5}c${s * .6},-4.6 ${s * 6},-4.6 ${s * 5.6},-.6c${s * 5.4},-1.2 ${s * 5.4},5.4 0,4.2c${s * .4},4 ${s * -5},4 ${s * -5.6},-.6`; const d = arm(-1) + arm(1);
        return path(d, { fill: 'none', stroke: gl, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + circ(CX, y, 3.5, { fill: gold, stroke: gl, 'stroke-width': 1.4 }) + path(`M${CX - 2.2},${y - .6}Q${CX},${y - 3} ${CX + 2.2},${y - .4}M${CX - 1.6},${y + 1.6}Q${CX},${y} ${CX + 2},${y + 1.4}`, { fill: 'none', stroke: gl, 'stroke-width': .8 }); };
      return body + pipe(`M${CX},302V${hem + 4}`, 1.8) + collar + [318, 348, 378, 408, 438].map(frog).join('');
    } },
  { id: 'puffer', name: '面包羽绒服', c1: '#ffd36e', pat: 'none', pc: '#ffffff', tags: ['winter', 'street', 'cute', 'sporty'],
    sleeve: { len: .95, ease: 10, cuff: 'rib' },
    // the sleeve is quilted too: one plump ring after another, the upper ones lying over the lower. On a bent arm the
    // rings would cut through each other at the elbow: there only their seams are drawn, fanning out from the crook
    sleeveOver: (ctx, sl, P, arm, K, G) => { const lc = lineOf(P.col), th = armBend(arm).theta; let s = '';
      if (th > 2.5) { const n = 5, h = (P.body - 9) / n; for (let i = n - 1; i >= 0; i--) { const a = -P.body + 9 + i * h, b = a + h + (i < n - 1 ? 1.6 : 0); s += paint(ctx, sleeveBand(G.across(a, i ? 1 : -.6, 2.4), G.across(Math.min(b, -.2), 1, 2.4)), P.col, { sw: 2.2, edge: .5, shade: 'lr', extra: path(sleeveBand(G.across(b - h * .34, 3, 2.4), G.across(b + 3, 3, 2.4)), shadowFill(.1)) }); } return s; }
      const I = foreEdge({ P, G }), Q = I[crookOf(I, arm.dir)], w = P.sw(.5), free = K.L1 - w / Math.tan(th / 2), at = (q, k) => G.across(q - P.body, .6)(k), clip = ctx.clip(G.d);
      const seams = [[free * .44, 0], [free * .9, 0], [K.L1 - 4, 1], [K.L1 + 17, 1]].map(([q, fan]) => { const o = at(q, 0), p = fan ? Q : at(q, 1), dx = o.x - p.x, dy = o.y - p.y, l = Math.hypot(dx, dy) || 1, b = fan ? 2 : 4.4, dn = arm.side > 0 ? 1 : -1; return { o, p, l, n: { x: -dy / l * dn, y: dx / l * dn }, m: { x: (o.x + p.x) / 2 - dy / l * b * dn, y: (o.y + p.y) / 2 + dx / l * b * dn }, fan }; });
      const d = (q, k = 0) => `M${r1(q.p.x + q.n.x * k)},${r1(q.p.y + q.n.y * k)}Q${r1(q.m.x + q.n.x * k)},${r1(q.m.y + q.n.y * k)} ${r1(q.o.x + q.n.x * k)},${r1(q.o.y + q.n.y * k)}`;
      let sh = '';   // (the shade is multiplied over the sleeve, so it stays out of the clipped group)
      for (const q of seams) { const tk = [.34, .56, .78].map(k => { const x = lerp(q.p.x, q.o.x, k) + q.n.x * 3, y = lerp(q.p.y, q.o.y, k) + q.n.y * 3; return `M${r1(x)},${r1(y)}l${r1(-q.n.x * 5)},${r1(-q.n.y * 5)}`; }).join('');
        sh += path(q.fan ? `${d(q)}L${r1(q.o.x - q.n.x * 9)},${r1(q.o.y - q.n.y * 9)}Q${r1(q.m.x - q.n.x * 5)},${r1(q.m.y - q.n.y * 5)} ${r1(q.p.x)},${r1(q.p.y)}Z` : `${d(q)}L${d(q, -7).slice(1).replace(/^([^Q]*)Q(\S+) (.*)$/, '$3Q$2 $1')}Z`, shadowFill(.12, { 'clip-path': clip }));
        s += (q.fan ? ln(d(q), lc, 1.9, { pen: true }) : evenLine(d(q), lc, 2.1)) + evenLine(d(q, 1.6), litOf(P.col), .95, { opacity: .7 }) + ln(tk, lc, 1.2, { opacity: .42 }); }
      return sh + g(s, { 'clip-path': clip }); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), e = 11, n = K.neck, hip = Math.max(K.hi, K.wa) + e + 2; K.pitX = K.ch + e + .6;
      const side = y => { const P = [[312, K.sh + 2], [330, K.sh + 1], [350, K.ch + e + 1], [380, K.ch + e], [410, lerp(Math.max(K.wa, K.ch - 6) + e + 1, hip - 2, .55)], [446, hip], [482, hip - 1]]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return lerp(P[i - 1][1], P[i][1], clamp((y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1)); return hip; };
      const ys = [330, 357, 384, 411, 438, 465, 484];
      const row = (s, i) => { const a = i ? ys[i - 1] : 298, b = ys[i], m = (a + b) / 2, h = b - a, last = i === ys.length - 1;
        const top = i ? [[.4, a + 2.4, 1], [side(a) * .5, a + 1.4], [side(a) - 1.6, a - 1.6]] : [[.4, 300, 1], [n + 5, 290.6, 1], [K.sh - 11, 301], [K.sh, 308.4, 1], [K.sh + 2, 314]];
        const d = sideD([...top, [side(m) + (i ? 2.8 : 1), m], [side(b) - 1, b - 2.2], [side(b) * .5, b + 3], [.4, b + (last ? 3.4 : 4), 1]], s), X = q => X_(s, q);
        // puckers along the seams, a shine on the crown of each roll and shade under it
        let pk = ''; for (const [k, l] of [[.22, 5], [.42, 7], [.63, 5], [.84, 6]]) pk += `M${X(side(a) * k)},${r1(a + 2)}q${s * 1.4},${l * .5} ${s * .4},${l}M${X(side(b) * (k + .06))},${r1(b + 2.4)}q${-s},${-l * .4} ${s * .4},${-l * .9}`;
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.3, edge: .35, extra: path(sideD([[-2, b - h * .22], [side(b) * .5, b - h * .3], [side(b) + 9, b - h * .5], [side(b) + 9, b + 9], [-2, b + 9]], s), shadowFill(.12)) + (s > 0 ? path(`M${CX + side(m) - 11},${a - 12}h40v${h + 24}h-44z`, shadowFill(.11)) : '')
          + path(sideD([[side(m) * .2, a + h * .36, 1], [side(m) * .45, a + h * .22], [side(m) * .72, a + h * .2, 1], [side(m) * .45, a + h * .36]], s), { fill: '#fff', opacity: s < 0 ? .5 : .32 }) + ln(pk, lc, 1.25, { opacity: .42 }) }); };
      const rows = s => ys.map((_, i) => row(s, ys.length - 1 - i)).join('');
      const w = n + 12, ring = (y0, y1, a, b) => { const d = bandD([[0, y0 + 8], [a * .55, y0 + 6], [a, y0]], [[0, y1 + 9.4], [b * .55, y1 + 7], [b + 1.4, y1 - 1], [b + 2, (y0 + y1) / 2]]); return path(d, shadowFill(.14, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.4, edge: .4, noMask: true, extra: path(bandD([[0, y1 + 3], [b, y1 - 6]], [[0, y1 + 16], [b + 6, y1 + 12]]), shadowFill(.12)) + ln(gathersD([-.7, -.4, -.1, .24, .52, .8], a, y0 + 1, 6), lc, 1.2, { opacity: .4 }) }); };
      const cast = env.castOnTop ? dropShadow(`M${CX - hip},330H${CX + hip}V482Q${CX},490 ${CX - hip},482Z`, env.castOnTop, .16, 1.8, 4.2) : '';
      return cast + rows(-1) + rows(1) + zip(CX, 306, 486, { c: '#f4ecd6', tape: lc, pull: '#e2574c' }) + ring(281, 300, w - .6, w + 1) + ring(266, 283, w - 3, w);
    } },
  { id: 'capelet', coversArms: true, name: '魔法披肩', c1: '#6f52c9', c2: '#ffd166', pat: 'star', pc: '#ffe9a8', tags: ['fantasy', 'elegant', 'winter', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), gl = lineOf(it.c2), w = K.sh + 42 + (K.arm - 13) * 3;
      // the hem waves where the cloth folds
      const H = [[w, 392], [w - 7, 399], [w - 17, 401], [w - 26, 395], [w - 38, 399], [w - 50, 405], [w - 61, 399.6], [24, 401], [10, 397]], up = (q, k) => q.map(([d, y]) => [d - (d > w - 9 ? k * .5 : 0), y - k]);
      const half = s => { const d = sideD([[1, 303, 1], [n + 2, 293], [n + 7, 290.4], [K.sh - 4, 302], [K.sh + 15, 319.6], [w - 8, 356], [w, 392, 1], ...H.slice(1, -1), [10, 397, 1], [6, 352]], s), X = q => X_(s, q);
        const stars = it.pat === 'star' ? path([[-14, 330, 4.6], [-34, 318, 3.2], [-31, 352, 5.6], [-52, 336, 4.2], [-55, 368, 5], [-74, 360, 3.6], [-18, 372, 4], [-41, 385, 3.4], [-70, 384, 3], [-62, 352, 2.2], [-24, 344, 2], [-44, 362, 2]].map(([x, y, r]) => starD(X(-x * (w / 91)), y + (s > 0 ? (x * 3) % 7 : 0), r, .44)).join(''), { fill: it.pc }) + path([[-22, 322], [-44, 346], [-64, 372], [-28, 386], [-12, 352], [-79, 374]].map(([x, y]) => disc(X(-x * (w / 91)), y, 1)).join(''), { fill: it.pc, opacity: .8 }) : '';
        const folds = [[K.neck + 13, 300, w - 26, 394], [K.neck + 9, 304, w - 61, 398], [K.sh - 1, 308, w - 9, 380]].map(([a, y0, b, y1], i) => path(`M${X(a)},${y0}Q${X(lerp(a, b, .62))},${r1(lerp(y0, y1, .4))} ${X(b)},${y1 + 8}L${X(b + (s > 0 ? 11 : -9))},${y1 + 10}Q${X(lerp(a, b, .7) + (s > 0 ? 4 : -3))},${r1(lerp(y0, y1, .5))} ${X(a)},${y0}Z`, shadowFill(s > 0 ? .11 : .08)) + ln(`M${X(a)},${y0 + 8}Q${X(lerp(a, b, .62))},${r1(lerp(y0, y1, .4))} ${X(b)},${y1}`, lc, 1.5, { opacity: .5 })).join('');
        return paint(ctx, d, it.c1, { pat: it.pat === 'star' ? null : it.patUrl, shade: false, sw: 2.6, edge: .2, extra: stars + folds + (s > 0 ? path(`M${X(w - 24)},306L${X(w - 12)},410h40V306Z`, shadowFill(.11)) : '') + path(sideD(up(H, 4.4), s, false), { fill: 'none', stroke: gl, 'stroke-width': 4.4, opacity: .7 }) + path(sideD(up(H, 4.4), s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 2.8 }) }); };
      const cast = env.castOnTop ? dropShadow(sideD([[0, 300, 1], [w - 8, 356], [w, 392, 1], [40, 404], [10, 397, 1]], 1) + sideD([[0, 300, 1], [w - 8, 356], [w, 392, 1], [40, 404], [10, 397, 1]], -1), env.castOnTop, .17, 1.8, 5) : '';
      const wing = s => { const d = sideD([[.6, 305, 1], [9, 296], [n + 1, 288], [n + 2.6, 283.6, 1], [n + 11, 287], [n + 20, 298, 1], [n + 11, 313], [12, 316], [1, 308, 1]], s); return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2.3, edge: .3, noMask: true, extra: path(d, { fill: 'none', stroke: it.c2, 'stroke-width': 7.4 }) + path(d, { fill: 'none', stroke: gl, 'stroke-width': 4.6, opacity: .0 }) }); };
      return cast + both(half) + both(wing) + circ(CX + .6, 308.4, 8.4, { fill: gl }) + circ(CX, 307, 7.8, { fill: it.c2, stroke: gl, 'stroke-width': 1.9 }) + path(starD(CX, 307, 5.6, .46), { fill: '#fffbe8', stroke: gl, 'stroke-width': 1, 'stroke-linejoin': 'round' }) + path(`M${CX - 5.4},${304.4}A6,6 0 0 1 ${CX - 1.6},301.4`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
    } },
  { id: 'waxed', name: '油蜡猎装夹克', c1: '#4f5a3c', c2: '#6b4a2e', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'classic', 'autumn'],
    sleeve: { len: .95, ease: 7.4, fold: 9 }, sleeveDeco: sleeveSheen(.15),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 494, e = 7.8, v = 320, side = Math.max(K.hi, K.wa) + e + 1, st = lighten(it.c1, .24), pw = 28, brass = '#d7b25c';
      const inside = s => stitch(sideD([[-9, hem - .6], [side * .5, hem - 2.6], [side + 10, hem - 8]], s, false), st, .95) + (s > 0 ? stitch(`M${CX - 3.4},${v + 2}V${hem + 6}M${CX + 7.4},${v}V${hem + 6}`, st, .95) + ln(`M${CX + 9.4},${v}V${hem + 6}`, lc, 1.1, { opacity: .5, pen: false }) + sheen([[CX + 18, 344, CX + 21, 398, 3], [CX + 26, 418, CX + 24, 440, 2]], .1) : sheen([[CX - K.ch, 340, CX - K.ch + 4, 398, 4.4], [CX - 23, 352, CX - 27, 404, 2.8]], .17)) + crease(X_(s, K.ch + 4), 394, X_(s, 16), s > 0 ? 410 : 404, 6, -s * 2, .1);
      const pk = s => slant(ctx, s, K.wa - 9, 392, 26, 6, 1.24, it.c1, { stitch: st }) + patch(ctx, s > 0 ? CX + side - 1.6 - pw : CX - side + 1.6, 438, pw, 35, it.c1, { flap: 'round', fh: 11.4, btn: false, stitch: st }) + studs([[r1(CX + s * (side - 1.6 - pw / 2)), 445.6]], brass, 2.3);
      const tartan = ctx.pattern('tartan', '#2d3a2a', '#b99a52');
      return fronts(env, it, { ease: e, hem, flare: 2, loose: .6, drop: 5.6, edge: [[-7, hem + 5.4, 1], [-7, v + 4, 1], [-1, v - 1, 1]], left: { edge: [[2, hem + 5.4, 1], [0, v, 1]] }, inside, on: pk })
        + ['#b99a52', tartan].map(f => path(both(s => sideD([[0, v + 4, 1], [6, v - 10], [K.neck + 1, 294], [K.neck + 5, 288, 1], [K.neck + 12, 290], [8, v + 2]], s)), { fill: f })).join('')
        + coatCollar(ctx, K, it.c2, { x: 4.6, v: v + 2, tip: 332, t: 1.8, cord: true, lining: '#b99a52' }) + studs(spaced(338, 464, 5, CX + 1.6), brass, 2.7);
    } },
  { id: 'harrington', name: '哈灵顿夹克', c1: '#d9c8a0', c2: '#b8233a', pat: 'none', pc: '#ffffff', tags: ['classic', 'preppy', 'vintage', 'casual'],
    sleeve: { len: .95, ease: 6.6, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), n = K.neck, v = 330, st = darken(it.c1, .26), tartan = ctx.pattern('tartan', '#1f2f4a', it.c2);
      const body = blouson(env, it, { ease: 6.6, y0: 453, y1: 468, v, loose: .55, inside: s => crease(X_(s, K.ch + 3), 390, X_(s, 14), s > 0 ? 404 : 398, 6, -s * 2, .1) + stitch(`M${X_(s, 5)},${v + 6}V462`, st, .95, { opacity: .8 }), on: s => slant(ctx, s, Math.max(10, K.wa - 21), 400, 28, 9.4, .7, it.c1, { btn: '#4a3826', br: 2.3, stitch: st }) });
      // the stand-up collar left open: its tartan lining turned out beside the neck
      const L = [[.4, v, 1], [8, v - 19], [n - 3, 298], [n - .6, 280, 1], [n + 5, 281.6], [n + 8.6, 295], [n + 1, 312], [7, v - 2]], C = [[7, v - 2, 1], [n + 1, 312], [n + 8.4, 295], [n + 4.6, 281.4, 1], [n + 12, 284.4], [n + 15.6, 297], [n + 9.6, 313], [15, v + 1.4, 1]];
      const wing = s => { const a = sideD(L, s), b = sideD(C, s); return path(b, shadowFill(.17, { transform: 'translate(1.4,3)' })) + path(a, { fill: it.c2 }) + path(a, { fill: tartan }) + path(a, { fill: 'none', stroke: lineOf(it.c2), 'stroke-width': 1.9, 'stroke-linejoin': 'round' }) + paint(ctx, b, it.c1, { shade: false, sw: 2.3, edge: .8, noMask: true, pat: it.patUrl, extra: stitch(sideD([[n + 11.6, 287], [n + 12.8, 297], [n + 7.6, 311], [15, v - 2]], s, false), st, .95, { opacity: .8 }) }); };
      return body + zip(CX, v + 2, 472, { c: '#cdb27a', tape: '#5a4a30' }) + both(wing) + btns([[CX + n + 8.6, 307.6], [CX + n + 11.6, 298.4]], '#4a3826', 2.1);
    } },
  { id: 'peacoat', name: '海军双排扣呢大衣', c1: '#1f2a44', pat: 'none', pc: '#ffffff', tags: ['classic', 'winter', 'preppy', 'cool'],
    sleeve: { len: .95, ease: 7.6 }, sleeveDeco: cuffButtons(1, '#2b2b35', 2.8),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 520, v = 354, lw = clamp(K.sh - 5, 43, 54), c = '#30303c';
      const body = fronts(env, it, { ease: 8, hem, flare: 6, loose: .5, drop: 5.6, edge: [[-20, hem + 4.8, 1], [-20.6, 440], [-20, v - 4, 1]], inside: s => crease(X_(s, K.ch + 5), 392, X_(s, 24), s > 0 ? 412 : 404, 7, -s * 3, .1) + (s < 0 ? longFolds([[-34, -40, 7, .08]], 440, hem, lc) : longFolds([[33, 40, 8, .09]], 446, hem, lc) + ln(`M${CX - 14},${v}Q${CX - 14.6},440 ${CX - 14},${hem + 6}`, lc, 1.1, { opacity: .45, pen: false })), on: s => slant(ctx, s, K.wa + 2, 420, 33, 6.6, 1.42, it.c1, {}) });
      const at = [374, 406, 438].flatMap(y => [[CX - 12, y], [CX + 16, y]]);
      return body + btns(at, c, 5, { holes: false }) + evenLine(at.map(([x, y]) => `M${x},${y - 2.4}V${y + 2.4}M${x - 1.3},${y - 1.2}H${x + 1.3}M${x - 2.4},${y + .6}Q${x - 1.8},${y + 2.6} ${x},${y + 2.6}Q${x + 1.8},${y + 2.6} ${x + 2.4},${y + .6}`).join(''), '#a9aec0', .9) + wideLapels(ctx, K, it.c1, { lw, vee: v, x0: -5, pat: it.patUrl, gorge: 314 });
    } },
  { id: 'coach', name: '教练夹克', c1: '#2b2f3a', pat: 'none', pc: '#ffffff', tags: ['street', 'sporty', 'cool', 'casual'],
    sleeve: { len: .95, ease: 7.4, cuff: 'band' }, sleeveDeco: sleeveSheen(.13),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 472, e = 7.8, v = 316, side = Math.max(K.hi, K.wa) + e + 1, st = lighten(it.c1, .26), ink = '#eceaf0';
      const inside = s => ln(sideD([[-8, hem - 3.4], [side * .5, hem - 5.4], [side + 8, hem - 11]], s, false), st, 1.2, { opacity: .7, pen: false }) + (s > 0 ? stitch(`M${CX + 6.4},${v}V${hem + 6}`, st, .95) + sheen([[CX + 20, 392, CX + 24, 446, 3]], .09) : sheen([[CX - K.ch, 340, CX - K.ch + 3, 396, 4], [CX - 21, 380, CX - 27, 440, 3]], .15)) + crease(X_(s, K.ch + 4), 396, X_(s, 14), s > 0 ? 410 : 404, 6, -s * 2, .1) + gathers([[s * side * .4, .8, -s], [s * side * .64, 1, -s * 1.4], [s * side * .86, .8, -s * 2]], hem - 6, 9, st, .35);
      const cord = s => { const x = CX + s * (side - 12), d = `M${r1(x)},${hem - 3}q${s * -3},9 ${s * 1},16M${r1(x)},${hem - 3}q${s * 5},8 ${s * 6},14`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 3.6, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: ink, 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + path(`M${r1(x - 3)},${hem - 8}h6.4q1.4,0 1.4,1.4v5q0,1.4 -1.4,1.4h-6.4q-1.4,0 -1.4,-1.4v-5q0,-1.4 1.4,-1.4z`, { fill: '#c9ccd6', stroke: lineOf('#c9ccd6'), 'stroke-width': 1.3 }); };
      const px = CX + (K.ch + 8) / 2 + 3, print = circ(px, 356, 9, { fill: 'none', stroke: ink, 'stroke-width': 1.7 }) + pawMark(px, 356.6, 3.5, ink);
      return fronts(env, it, { ease: e, hem, loose: .75, drop: 5.6, edge: [[-5, hem + 5.4, 1], [-5, v + 3, 1], [0, v - 1, 1]], left: { edge: [[2, hem + 5.4, 1], [0, v, 1]] }, inside }) + both(cord) + print + coatCollar(ctx, K, it.c1, { x: 2.6, v: v + 1, tip: 329, t: .6, stitch: st }) + studs(spaced(334, 456, 5, CX + .6), '#d8dce4', 2.6);
    } },
);
/* the breast pocket of a tailored jacket with a folded square in it, tucked under the edge of the lapel */
function breastPocket(ctx, it, m, sq) {
  const y = 357, x1 = m.sideAt(y + 4) - 4.4, x0 = m.lw * .55;
  return path(`M${CX + x0},${y + 1}L${CX + x1},${y - 1.4}L${CX + x1 + .6},${y + 5}L${CX + x0 + .4},${y + 7.4}Z`, shadowFill(.18, { transform: 'translate(1,2.2)' }))
    + paint(ctx, smooth([[CX + x1 - 13.5, y + 3, 1], [CX + x1 - 11.4, y - 6.4], [CX + x1 - 7.6, y - 10.4, 1], [CX + x1 - 4.8, y - 7], [CX + x1 - 2, y - 9, 1], [CX + x1 - .8, y + 2, 1]]), sq, { sw: 1.7, noMask: true, shade: false, extra: path(`M${CX + x1 - 4.8},${y - 7}L${CX + x1 - 6.4},${y + 3}L${CX + x1},${y + 3}L${CX + x1},${y - 10}Z`, shadowFill(.1)) })
    + paint(ctx, `M${CX + x0},${y}L${CX + x1},${y - 2.4}L${CX + x1 + .6},${y + 4}L${CX + x0 + .4},${y + 6.4}Z`, it.c1, { pat: it.patUrl, sw: 1.9, edge: .9, noMask: true, shade: false });
}
/* gathers along a curved edge of half width a: the path data only */
const gathersD = (ks, a, y, h) => ks.map(k => `M${r1(CX + k * a)},${r1(y + 6 * (1 - k * k))}q${r1(k)},${r1(h * .5)} ${r1(k * .4)},${h}`).join('');
