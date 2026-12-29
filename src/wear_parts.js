/* ===== wear_parts.js — what clothes are made of =====
   Necks, collars, button bands, pockets, knitting and the folds in the cloth, each drawn once by hand and fitted to the
   body it is worn on. d is a distance from the middle of the body, s the side (-1: the viewer's left). */
const X_ = (s, d) => r1(CX + s * d);
const both = f => f(-1) + f(1);
const disc = (x, y, r) => `M${r1(x - r)},${r1(y)}a${r2(r)},${r2(r)} 0 1 0 ${r2(2 * r)},0a${r2(r)},${r2(r)} 0 1 0 ${r2(-2 * r)},0Z`;
/* an edge that runs across the body, given as its right half from the middle outwards: open line, or the shape between two */
const wide = R => [...R.slice(1).reverse().map(([d, y, c]) => [CX - d, y, c]), ...R.map(([d, y, c]) => [CX + d, y, c])];
const acrossD = R => smooth(wide(R), false);
const bandD = (top, bot) => smooth([...wide(top), ...wide(bot).reverse()]);
/* one side of something symmetrical */
const sideD = (pts, s, closed = true) => smooth(pts.map(([d, y, c]) => [CX + s * d, y, c]), closed);

/* ---------- folds and shade ---------- */
/* a crease: a leaf of shade, blunt where it starts and running out to a point; bow: how far it bends to its left */
function crease(x0, y0, x1, y1, w = 6, bow = 0, depth = .1) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const P = (t, k) => { const o = k * w + bow * 4 * t * (1 - t); return [x0 + dx * t + nx * o, y0 + dy * t + ny * o]; };
  return path(smooth([P(-.02, .1), P(.08, .44), P(.34, .52), P(.7, .24), [x1, y1, 1], P(.7, -.18), P(.34, -.44), P(.08, -.42), P(-.02, -.14)]), shadowFill(depth));
}
/* the body of a top: under each arm the cloth falls in towards the waist; the side away from the light stays in shade
   all the way down. a: half width of the garment under the arm */
function bodyShade(K, hem, o = {}) {
  const a = o.a ?? K.ch + 5, k = o.k ?? 1, w = o.waist ?? 402, X = (s, d) => X_(s, d);
  return path(`M${X(-1, a + 3)},348C${X(-1, a - 3)},366 ${X(-1, a - 8)},384 ${X(-1, a - 14)},${w}Q${X(-1, a - 8)},${w + 5} ${X(-1, a - 2)},${w - 4}L${X(-1, a + 12)},${w - 16}Z`, shadowFill(.08 * k))
    + path(`M${X(1, a + 2)},340C${X(1, a - 5)},364 ${X(1, a - 9)},384 ${X(1, a - 14)},${w}C${X(1, a - 16)},${w + 9} ${X(1, a - 9)},${r1(lerp(w, hem, .55))} ${X(1, a - 5)},${hem + 10}L${X(1, a + 40)},${hem + 10}L${X(1, a + 40)},340Z`, shadowFill(.13 * k));
}
/* small pleats where cloth is gathered into a seam: short pen strokes rising from the line y (or hanging from it) */
const gathers = (xs, y, h, lc, op = .5) => ln(xs.map(([x, k = 1, lean = 0]) => `M${r1(CX + x)},${r1(typeof y === 'function' ? y(x) : y)}q${r1(lean * .3)},${r1(-h * k * .55)} ${r1(lean)},${r1(-h * k)}`).join(''), lc, 1.4, { opacity: op });

/* ---------- buttons ----------
   all buttons of one kind in a few paths: their shade on the cloth, the discs, the holes, a glint */
function btns(at, c = '#f7f0e3', r = 2.6, o = {}) {
  const l = lineOf(c), all = f => at.map(f).join('');
  return path(all(([x, y]) => disc(x + .5, y + 1, r + .5)), shadowFill(.2)) + path(all(([x, y]) => disc(x, y, r)), { fill: c, stroke: o.line || mix(l, c, .18), 'stroke-width': o.sw ?? (r > 2.9 ? 1.4 : 1.15) })
    + (o.holes === false || r < 2.1 ? '' : path(all(([x, y]) => `M${r1(x - r * .3)},${r1(y + .1)}h.01M${r1(x + r * .3)},${r1(y + .1)}h.01`), { fill: 'none', stroke: l, 'stroke-width': r2(r * .3), 'stroke-linecap': 'round', opacity: .75 }))
    + (toHsl(c)[2] > .86 ? '' : path(all(([x, y]) => `M${r1(x - r * .55)},${r1(y - r * .1)}A${r2(r * .58)},${r2(r * .58)} 0 0 1 ${r1(x + r * .05)},${r1(y - r * .58)}`), { fill: 'none', stroke: '#fff', 'stroke-width': r2(r * .26), 'stroke-linecap': 'round', opacity: .7 }));
}
const spaced = (y0, y1, n, x = CX) => Array.from({ length: n }, (_, i) => [x, r1(lerp(y0, y1, n > 1 ? i / (n - 1) : 0))]);
/* the front of a shirt: the wearer's left side lies over the right one, so that edge is a real edge, dark and catching
   the light; the far side of the band is only stitched down */
function buttonBand(y0, y1, col, o = {}) {
  const lc = lineOf(col), a = CX - (o.w0 ?? 4.6), b = CX + (o.w1 ?? 6), bow = o.bow ?? 0, l = toHsl(col)[2];
  return path(`M${a},${y0}Q${a - bow},${(y0 + y1) / 2} ${a},${y1}`, { fill: 'none', stroke: lc, 'stroke-width': o.sw ?? 2, 'stroke-linecap': 'round' })
    + (l > .93 ? '' : path(`M${a + 1.7},${y0 + 1}Q${a + 1.7 - bow},${(y0 + y1) / 2} ${a + 1.7},${y1}`, { fill: 'none', stroke: litOf(col), 'stroke-width': .95, opacity: .8 }))
    + (o.stitch ? stitch(`M${b},${y0}V${y1}`, o.stitch, .95) + stitch(`M${a + 3.4},${y0 + 1}V${y1}`, o.stitch, .95) : ln(`M${b},${y0}V${y1}`, lc, 1.25, { opacity: .5, pen: false }));
}

/* ---------- pockets ---------- */
/* a patch pocket, sewn on by hand: its sides are never quite straight. o.point: pointed at the bottom, o.flap:
   'point' | 'round' | 'square', o.pleat, o.stitch: thread, o.btn: button on the flap, o.pat: pattern */
function patch(ctx, x, y, w, h, col, o = {}) {
  const lc = lineOf(col), r = o.r ?? Math.min(5, w * .18), m = x + w / 2, sw = o.sw ?? 2, k = .55;
  const d = o.point ? `M${x},${y}L${r1(x + w)},${y}L${r1(x + w - k)},${r1(y + h * .72)}Q${r1(x + w - k)},${r1(y + h * .8)} ${r1(x + w - k - 2)},${r1(y + h * .84)}L${r1(m)},${r1(y + h)}L${r1(x + k + 2)},${r1(y + h * .84)}Q${r1(x + k)},${r1(y + h * .8)} ${r1(x + k)},${r1(y + h * .72)}Z`
    : `M${x},${y}L${r1(x + w)},${y}L${r1(x + w - k)},${r1(y + h - r)}Q${r1(x + w - k)},${r1(y + h)} ${r1(x + w - k - r)},${r1(y + h + .3)}Q${r1(m)},${r1(y + h + 1)} ${r1(x + k + r)},${r1(y + h + .3)}Q${r1(x + k)},${r1(y + h)} ${r1(x + k)},${r1(y + h - r)}Z`;
  const base = { noMask: true, shade: false };
  let s = path(d, shadowFill(.13, { transform: 'translate(1.1,2.2)' }));
  let inner = path(`M${r1(x + w * .8)},${y}L${r1(x + w + 2)},${y}V${r1(y + h + 3)}H${r1(x + w * .62)}Q${r1(x + w * .82)},${r1(y + h * .7)} ${r1(x + w * .8)},${y}Z`, shadowFill(.06));
  if (o.pleat) inner += ln(`M${r1(m - 2.6)},${y}V${r1(y + h)}M${r1(m + 2.6)},${y}V${r1(y + h)}`, lc, 1.2, { opacity: .5, pen: false });
  if (o.stitch) inner += stitch(`M${r1(x + 2.7)},${r1(y + (o.flap ? 0 : 5.4))}V${r1(y + (o.point ? h * .78 : h - r))}${o.point ? `L${r1(m)},${r1(y + h - 3.4)}L${r1(x + w - 2.9)},${r1(y + h * .78)}` : `Q${r1(x + 2.9)},${r1(y + h - 2.4)} ${r1(x + r + 2)},${r1(y + h - 2.4)}H${r1(x + w - r - 2)}Q${r1(x + w - 3)},${r1(y + h - 2.4)} ${r1(x + w - 3)},${r1(y + h - r)}`}V${r1(y + (o.flap ? 0 : 5.4))}`, o.stitch, .95);
  if (!o.flap) inner += o.stitch ? stitch(`M${x + 1},${r1(y + 5.2)}H${r1(x + w - 1)}`, o.stitch, .95) : ln(`M${x},${r1(y + 5)}H${r1(x + w)}`, lc, 1.1, { opacity: .45, pen: false });
  s += paint(ctx, d, col, { ...base, sw, edge: o.flap ? .3 : .75, pat: o.pat, extra: inner });
  if (o.flap) {
    const f = o.fh ?? Math.max(8.6, h * .3), p = o.flap === 'point' ? f * .42 : o.flap === 'round' ? 2.4 : .8, g0 = 1.5;
    const e = o.flap === 'point' ? `M${r1(x - g0)},${r1(y - 1.8)}L${r1(x + w + g0)},${r1(y - 1.8)}L${r1(x + w + g0 - .3)},${r1(y + f)}L${r1(m)},${r1(y + f + p)}L${r1(x - g0 + .3)},${r1(y + f)}Z`
      : `M${r1(x - g0)},${r1(y - 1.8)}L${r1(x + w + g0)},${r1(y - 1.8)}L${r1(x + w + g0 - .2)},${r1(y + f - 1.8)}Q${r1(x + w + g0 - .4)},${r1(y + f + .2)} ${r1(x + w - 1)},${r1(y + f + .4)}Q${r1(m)},${r1(y + f + p * 2)} ${r1(x + 1)},${r1(y + f + .4)}Q${r1(x - g0 + .4)},${r1(y + f + .2)} ${r1(x - g0 + .2)},${r1(y + f - 1.8)}Z`;
    s += path(e, shadowFill(.17, { transform: 'translate(1,2.6)', 'clip-path': ctx.clip(d) })) + paint(ctx, e, o.flapFill || col, { ...base, sw, edge: .9, pat: o.pat, extra: o.stitch ? stitch(o.flap === 'point' ? `M${r1(x + 1.4)},${r1(y)}V${r1(y + f - 1.8)}L${r1(m)},${r1(y + f + p - 2.5)}L${r1(x + w - 1.4)},${r1(y + f - 1.8)}V${r1(y)}` : `M${r1(x + 1.4)},${r1(y + f - 2.2)}Q${r1(m)},${r1(y + f + p * 2 - 3.4)} ${r1(x + w - 1.4)},${r1(y + f - 2.2)}`, o.stitch, .95) : '' });
    if (o.btn !== false) s += btns([[m, r1(y + f + (o.flap === 'point' ? p * .1 : 0) - 3.2)]], o.btn || lighten(col, .55), o.br ?? 2.4);
  }
  return s;
}

/* ---------- necks ---------- */
/* where the shoulder line runs, d from the middle */
const shoulderY = (K, d) => lerp(290.5, 303.5, clamp((d - K.neck - 4.6) / (K.sh - 16.6 - K.neck), 0, 1.4));
/* the neck opening of a pullover: the edge itself and the lower edge of its band, right halves */
function crewEdge(K, o = {}) {
  const n = K.neck, w = o.w ?? 9, dy = o.dy ?? 0, out = n + 4.6 + w * .78;
  return { top: [[0, 304 + dy], [8.4, 302.4 + dy], [n + 1.4, 296 + dy * .4], [n + 4.6, 290.5, 1]], bot: [[0, 304 + dy + w], [11.6, 301.6 + dy + w], [n + 7.4, 296.5 + dy * .5 + w * .55], [out, shoulderY(K, out), 1]] };
}
/* the band sewn round it. o.rib: knitted ribs, o.col: its own colour (ringer tee, baseball shirt) */
function crewBand(ctx, K, col, o = {}) {
  const E = crewEdge(K, o), c = o.col || (o.rib ? shadeOf(col, .07) : col), lc = lineOf(c), d = bandD(E.top, E.bot);
  let s = path(acrossD(E.bot) , { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 4.4, opacity: shadowAt(.11), style: MULTIPLY, transform: 'translate(.5,1.4)' });
  s += path(d, { fill: c });
  if (o.rib) { const f = (R, t) => { const P = wide(R), k = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
    let r = ''; for (let t = .05; t < .97; t += .064) { const a = f(E.top, t), b = f(E.bot, t); r += `M${r1(a[0])},${r1(a[1] + 1)}L${r1(b[0])},${r1(b[1] - .6)}`; } s += evenLine(r, lc, 1, { opacity: .32 }); }
  return s + path(acrossD(E.bot), { fill: 'none', stroke: lc, 'stroke-width': o.sw ?? 1.6, opacity: o.op ?? .62, 'stroke-linecap': 'round' }) + (toHsl(c)[2] > .93 ? '' : path(acrossD(E.bot), { fill: 'none', stroke: litOf(c), 'stroke-width': .9, opacity: .6, transform: 'translate(0,-1.3)' }));
}
/* a rolled or standing knitted collar */
function rollNeck(ctx, K, col, o = {}) {
  const w = K.neck + 5.4, lc = lineOf(col), y0 = o.y0 ?? 268, y1 = o.y1 ?? 300;
  const d = smooth([[CX - w + .6, y0, 1], [CX, y0 + 6], [CX + w - .6, y0, 1], [CX + w + .8, y0 + 12], [CX + w + 2.6, y1 - 4], [CX + w + 1, y1 + 1.4], [CX + w * .5, y1 + 7.4], [CX, y1 + 9.4], [CX - w * .5, y1 + 7.4], [CX - w - 1, y1 + 1.4], [CX - w - 2.6, y1 - 4], [CX - w - .8, y0 + 12]]);
  let ribs = ''; for (let k = -.9; k < .95; k += .15) ribs += `M${r1(CX + k * w)},${y0}Q${r1(CX + k * (w + 1.4))},${y0 + 18} ${r1(CX + k * (w + 2.4))},${r1(y1 + 9 * (1 - k * k))}`;
  return path(d, shadowFill(.15, { transform: 'translate(1,3)' })) + paint(ctx, d, col, { noMask: true, shade: false, sw: 2.6, edge: .25, pat: o.pat, extra: evenLine(ribs, lc, 1.15, { opacity: .38 }) + path(`M${CX - 60},${y0 - 4}H${CX + 60}V${y0 + 20}Q${CX},${y0 + 28} ${CX - 60},${y0 + 18}Z`, shadowFill(.13)) + path(`M${CX + w * .62},${y0}Q${CX + w * .8},${y0 + 18} ${CX + w * .6},${y1 + 9}H${CX + w + 9}V${y0}Z`, shadowFill(.12)) });
}

/* ---------- knitting ---------- */
/* a ribbed hem that grips the hips under a body that blouses over it. Returns the band's shape and drawing */
function ribHem(ctx, K, col, y0, y1, hw, o = {}) {
  const d = bandD([[0, y0 + 4.4], [hw * .55, y0 + 3], [hw - 1.4, y0 - 1, 1]], [[0, y1 + 5.4], [hw * .55, y1 + 3.9], [hw - 2, y1 + .3], [hw - .8, y1 - 2.4]]), c = o.col || shadeOf(col, .07), lc = lineOf(c);
  let ribs = ''; const n = Math.round(hw / 2.7); for (let i = -n; i <= n; i++) { const k = i / n; ribs += `M${r1(CX + k * (hw - .4))},${r1(y0 + 4.4 * (1 - k * k))}L${r1(CX + k * (hw - 1.4))},${r1(y1 + 5 * (1 - k * k))}`; }
  return { d, s: paint(ctx, d, c, { shade: false, sw: 2.5, edge: .2, noMask: true, extra: (o.under || '') + evenLine(ribs, lc, 1.1, { opacity: .34 }) + path(bandD([[0, y0], [hw, y0 - 5, 1]], [[0, y0 + 9], [hw * .55, y0 + 7.4], [hw, y0 + 3.4, 1]]), shadowFill(.15)) + path(`M${CX + hw - 8},${y0 - 6}H${CX + hw + 6}V${y1 + 8}H${CX + hw - 10}Z`, shadowFill(.11)) }) };
}
/* a cable: two strands twisted round each other, at every crossing one lying over the other. at(u, y): the point u
   half-widths to the side and y along it, so a cable can run down a body or along a sleeve */
function cableOn(at, len, col, o = {}) {
  const lc = lineOf(col), n = Math.max(1, Math.round(len / (o.h ?? 11))), h = len / n, q = (u, y) => { const p = at(u, y); return r1(p[0]) + ',' + r1(p[1]); };
  let over = '', line = '', shade = '';
  for (let i = 0; i < n; i++) { const y = i * h, c = (a, b, f, t) => `C${q(a, y + h * lerp(f, t, .5))} ${q(b, y + h * lerp(f, t, .5))} ${q(b, y + h * t)}`;
    over += `M${q(-1, y)}${c(-1, 0, 0, 1)}L${q(1, y + h)}C${q(1, y + h * .5)} ${q(0, y + h * .5)} ${q(0, y)}Z`;
    line += `M${q(-1, y)}${c(-1, 0, 0, 1)}M${q(0, y)}${c(0, 1, 0, 1)}M${q(1, y)}C${q(1, y + h * .2)} ${q(.96, y + h * .3)} ${q(.8, y + h * .42)}M${q(-.8, y + h * .58)}C${q(-.96, y + h * .7)} ${q(-1, y + h * .8)} ${q(-1, y + h)}`;
    shade += `M${q(0, y)}${c(0, 1, 0, 1)}L${q(1, y + h * .4)}Q${q(.9, y + h * .1)} ${q(0, y)}ZM${q(-1, y + h * .1)}C${q(-1, y + h * .5)} ${q(0, y + h * .5)} ${q(0, y + h)}L${q(-.6, y + h)}Q${q(-1.1, y + h * .7)} ${q(-1, y + h * .1)}Z`; }
  return path(shade, shadowFill(.1)) + path(over, { fill: lighten(col, .2), opacity: .5 }) + evenLine(line, lc, o.lw ?? 1.15, { opacity: o.op ?? .46 }) + evenLine(`M${q(-1.5, 0)}${Array.from({ length: 6 }, (_, i) => 'L' + q(-1.5, len * (i + 1) / 6)).join('')}M${q(1.5, 0)}${Array.from({ length: 6 }, (_, i) => 'L' + q(1.5, len * (i + 1) / 6)).join('')}`, lc, .9, { opacity: .24 });
}
const cable = (x, y0, y1, w, col, o) => cableOn((u, y) => [x + u * w, y0 + y], y1 - y0, col, o);
/* the middle line of a sleeve as such a frame: 0 at the shoulder end */
const alongSleeve = (G, w, from) => { const sp = G.sp, N = G.N || (G.N = normals(sp)); return (u, y) => { const s = from + y; let i = 1; while (i < sp.length - 1 && sp[i].s < s) i++; const k = (s - sp[i - 1].s) / ((sp[i].s - sp[i - 1].s) || 1), a = sp[i - 1], b = sp[i], n = N[i]; return [lerp(a.x, b.x, k) - n.x * u * w, lerp(a.y, b.y, k) - n.y * u * w]; }; };
/* a tiny embroidered paw */
const pawMark = (x, y, s, fill) => path(`M${r1(x - s)},${r1(y + s * .5)}C${r1(x - s)},${r1(y - s * .1)} ${r1(x - s * .5)},${r1(y - s * .3)} ${r1(x)},${r1(y - s * .3)}C${r1(x + s * .5)},${r1(y - s * .3)} ${r1(x + s)},${r1(y - s * .1)} ${r1(x + s)},${r1(y + s * .5)}C${r1(x + s)},${r1(y + s * 1.1)} ${r1(x + s * .4)},${r1(y + s * .8)} ${r1(x)},${r1(y + s * .8)}C${r1(x - s * .4)},${r1(y + s * .8)} ${r1(x - s)},${r1(y + s * 1.1)} ${r1(x - s)},${r1(y + s * .5)}Z`
  + [[-1.25, -.35], [-.45, -1], [.45, -1], [1.25, -.35]].map(([a, b]) => disc(x + a * s, y + b * s, s * .36)).join(''), { fill });
/* block letters with slab feet, for sports clothes. Each letter is drawn in a 10 x 14 box */
const BLOCK = { I: 'M1,0H9V3.4H6.8V10.6H9V14H1V10.6H3.2V3.4H1Z', V: 'M-.4,0H4.6V3H3.9L5.2,8.2L6.5,3H5.8V0H10.8V3H9.7L6.9,14H3.5L.7,3H-.4Z', Y: 'M-.4,0H4.6V3H4L5.2,5.4L6.4,3H5.8V0H10.8V3H9.9L7,8.4V11H8.6V14H1.8V11H3.4V8.4L.5,3H-.4Z', F: 'M0,0H10V4.4H7.2V3.4H4.4V5.6H7.4V8.8H4.4V10.8H6V14H0V10.8H1.2V3.4H0Z' };
function blockText(text, x, y, k, col, edge, o = {}) {
  const n = text.length, step = (o.step ?? 11.6) * k, r = o.arc ?? 0; let s = '';
  [...text].forEach((c, i) => { const u = i - (n - 1) / 2, a = r ? u * step / r : 0, cx = r ? x + Math.sin(a) * r : x + u * step, cy = r ? y + r - Math.cos(a) * r : y;
    s += path(BLOCK[c], { fill: col, stroke: edge, 'stroke-width': r2((o.sw ?? 2) / k), 'stroke-linejoin': 'round', 'paint-order': 'stroke', transform: `translate(${r1(cx)},${r1(cy)}) rotate(${r1(a * 57.3)}) scale(${k}) translate(-5,-7)` }); });
  return s;
}

/* waxed cotton, leather and nylon shine: long pale streaks where they turn to the light */
const sheen = (list, op = .16) => path(list.map(([x0, y0, x1, y1, w]) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; return `M${r1(x0)},${r1(y0)}Q${r1((x0 + x1) / 2 + nx)},${r1((y0 + y1) / 2 + ny)} ${r1(x1)},${r1(y1)}Q${r1((x0 + x1) / 2 - nx * .3)},${r1((y0 + y1) / 2 - ny * .3)} ${r1(x0)},${r1(y0)}Z`; }).join(''), { fill: '#fff', opacity: op });
/* four-pointed sparkles: [x, y, size] */
const glitter = (list, col = '#fff', op = .9) => path(list.map(([x, y, r]) => starD(x, y, r, .36, 4)).join(''), { fill: col, opacity: op });

/* ---------- flowers ---------- */
/* a leaf with its vein, growing from (x, y) at angle a (degrees) */
const leafAt = (x, y, a, L = 15, c = '#6fae62') => { const l = lineOf(c); return g(path(`M0,0Q${r1(L * .38)},${r1(-L * .42)} ${L},0Q${r1(L * .45)},${r1(L * .32)} 0,0Z`, { fill: c, stroke: l, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) + path(`M${r1(L * .08)},0L${r1(L * .84)},0L${L},0Q${r1(L * .45)},${r1(L * .32)} 0,0Z`, { fill: shadeOf(c, .1) }) + path(`M${r1(L * .06)},0H${r1(L * .8)}M${r1(L * .34)},0l${r1(L * .13)},${r1(-L * .13)}M${r1(L * .5)},0l${r1(L * .13)},${r1(L * .1)}`, { fill: 'none', stroke: l, 'stroke-width': .8, opacity: .6 }), { transform: `translate(${r1(x)},${r1(y)}) rotate(${a})` }); };
/* a rose: outer petals folding back one over another, the heart rolled up tight */
function roseAt(x, y, q, c) {
  const l = lineOf(c), P = (a, r) => `${r1(x + Math.cos(a) * r * q)},${r1(y + Math.sin(a) * r * q * .94)}`; let s = '';
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .5; s += path(`M${P(a - .78, .5)}C${P(a - .74, 1.02)} ${P(a - .2, 1.12)} ${P(a, .98)}C${P(a + .3, 1.12)} ${P(a + .74, 1)} ${P(a + .78, .5)}Z`, { fill: k % 2 ? c : shadeOf(c, .06), stroke: l, 'stroke-width': 1.25, 'stroke-linejoin': 'round' }); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 1.3; s += path(`M${P(a - 1.05, .3)}C${P(a - .9, .72)} ${P(a + .9, .72)} ${P(a + 1.05, .3)}Z`, { fill: lighten(c, .1), stroke: l, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }); }
  return s + circ(x, y, q * .32, { fill: lighten(c, .2), stroke: l, 'stroke-width': 1 }) + path(`M${P(3.5, .22)}Q${P(4.7, .34)} ${P(5.9, .2)}Q${P(.6, .24)} ${P(1.7, .12)}`, { fill: 'none', stroke: l, 'stroke-width': 1, 'stroke-linecap': 'round' }) + path(`M${P(3.6, .86)}Q${P(4, .98)} ${P(4.4, .9)}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: .6 });
}
function daisyAt(x, y, q, c = '#fffdf6', eye = '#ffcf4d') {
  let d = '', v = ''; for (let k = 0; k < 9; k++) { const a = k * .698 + .2, C = Math.cos(a), S2 = Math.sin(a) * .95, w = q * .24; d += `M${r1(x - S2 * w * .5)},${r1(y + C * w * .5)}Q${r1(x + C * q * .7 - S2 * w * 1.2)},${r1(y + S2 * q * .7 + C * w * 1.2)} ${r1(x + C * q)},${r1(y + S2 * q)}Q${r1(x + C * q * .7 + S2 * w * 1.2)},${r1(y + S2 * q * .7 - C * w * 1.2)} ${r1(x + S2 * w * .5)},${r1(y - C * w * .5)}Z`; v += `M${r1(x + C * q * .4)},${r1(y + S2 * q * .4)}L${r1(x + C * q * .74)},${r1(y + S2 * q * .74)}`; }
  const l = mix(lineOf(c), '#7d6a78', .5); return path(d, { fill: c, stroke: l, 'stroke-width': 1.05, 'stroke-linejoin': 'round' }) + path(v, { fill: 'none', stroke: l, 'stroke-width': .7, opacity: .4 }) + circ(x + .3, y + .5, q * .34, { fill: darken(eye, .3) }) + circ(x, y, q * .31, { fill: eye, stroke: lineOf(eye), 'stroke-width': 1 }) + circ(x - q * .1, y - q * .11, q * .08, { fill: '#fff', opacity: .8 });
}
/* a cut stone with a glint */
function gem(x, y, r, c, o = {}) {
  const l = lineOf(c), d = o.d || disc(x, y, r); return path(d, { fill: c, stroke: l, 'stroke-width': o.sw ?? 1.5, 'stroke-linejoin': 'round' }) + path(`M${r1(x - r * .56)},${r1(y - r * .1)}L${r1(x - r * .1)},${r1(y - r * .6)}L${r1(x + r * .46)},${r1(y - r * .3)}L${r1(x + r * .1)},${r1(y + r * .1)}Z`, { fill: lighten(c, .42) }) + path(`M${r1(x - r * .4)},${r1(y + r * .5)}L${r1(x + r * .1)},${r1(y + r * .1)}L${r1(x + r * .56)},${r1(y + r * .3)}L${r1(x + r * .1)},${r1(y + r * .72)}Z`, { fill: darken(c, .2), opacity: .7 }) + circ(x - r * .34, y - r * .38, r * .17, { fill: '#fff' });
}
