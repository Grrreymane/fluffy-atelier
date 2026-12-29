/* ===== wear_head.js — hats, glasses, face stickers ===== */
/* ---------- fitting hats to the head ----------
   Every species has its own cranium (TOON_HEADS), so hats are built from that outline instead of fixed numbers.
   Light comes from the upper left like everywhere else: cel shadow on the right and under edges, a lighter tone
   (never white) on matte tops, white specular only on shiny bits such as a metal buckle. */
function hatFit(st) {
  const kind = headKindOf(st);
  return { kind, T: TOON_HEADS[kind].right[0][1] - .8, W: y => craniumX(kind, y) - 200, arc: (y0, t) => craniumArc(kind, y0, t), headD: toonHeadPath(kind, '_hat', []) };
}
/* closed shape from an arc (left end -> right end) and the points of its lower edge (right -> left) */
const arcShape = (arc, lower = []) => smooth([[...arc[0], 1], ...arc.slice(1, -1), [...arc[arc.length - 1], 1], ...lower]);
/* meridian (a seam or knit rib) over a dome: the right half of its arc squeezed towards the centre line */
const meridianPts = (arc, u) => arc.slice((arc.length - 1) / 2).map(([x, y]) => [r1(200 + (x - 200) * u), y]);
const meridian = (arc, u) => smooth(meridianPts(arc, u), false);
/* the panel of a crown between two meridians */
const gore = (arc, u0, u1) => smooth([...meridianPts(arc, u0).map((p, i, a) => i && i < a.length - 1 ? p : [...p, 1]), ...meridianPts(arc, u1).reverse().map((p, i, a) => i && i < a.length - 1 ? p : [...p, 1])]);
/* one hat part: fill (+ pattern), details and light clipped inside, then the light along its edge and the ink line */
function hatPart(ctx, d, col, o = {}) {
  const sid = ctx.shape(d), lc = o.line || lineOf(col), sw = o.sw ?? 2.6;
  let s = use(sid, { fill: softFill(ctx, col) }) + (o.pat ? use(sid, { fill: o.pat }) : '') + (o.extra || '');
  if (o.lit) s += celLit(ctx, d, ...o.lit);
  if (o.shade !== false) s += celShade(ctx, d, ...(o.shade || []));
  return underInk(sid, lc, sw) + g(s + (o.after || ''), { 'clip-path': ctx.clipUse(sid) }) + (o.edge === false ? '' : edgeLight(d, col, { sw, h: 1, all: o.edge ?? 0, op: o.edge ? .85 : .6 })) + use(sid, { fill: 'none', stroke: lc, 'stroke-width': sw, 'stroke-linejoin': 'round' });
}
/* soft shadow the hat casts on the face, just under its front edge (edge points left -> right), kept inside the head.
   Under a brim that ends on the forehead (short: true) it is a crescent that thins out towards the ends */
function browShadow(ctx, H, edge, depth = 7, op = .13, short = false) {
  if (ctx.ghost) return '';   // no forehead under it
  const lo = edge.map(([x, y], i) => [x + 2, y + depth * (short ? Math.sqrt(Math.sin(Math.PI * i / (edge.length - 1))) : 1)]).reverse();
  const d = smooth([[...edge[0], 1], ...edge.slice(1, -1), [...edge[edge.length - 1], 1], [...lo[0], 1], ...lo.slice(1, -1), [...lo[lo.length - 1], 1]]);
  return path(d, shadowFill(op, { 'clip-path': ctx.clip(H.headD) }));
}
/* an edge that bows by `bow` at the centre between x0 and x1 (bow < 0: the centre is higher) */
const bowEdge = (x0, x1, y, bow, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, x = lerp(x0, x1, u), v = (u - .5) * 2; return [r1(x), r1(y + bow * (1 - v * v))]; });
/* flat brim seen slightly from above: back edge, rounded ends, front edge dipping by `dip` */
function brimPts(cx, y, w, back, front, endDrop = 2) {
  return [[cx - w, y + endDrop], [cx - w * .72, y - back * .72], [cx, y - back], [cx + w * .72, y - back * .72], [cx + w, y + endDrop],
    [cx + w * .74, y + front * .62], [cx, y + front], [cx - w * .74, y + front * .62]];
}
/* a hat ribbon round the foot of a crown of half width cw, from y - h to y */
const hatBand = (cw, y, h, bow = 6) => smooth([[200 - cw - .6, y - h, 1], [200 - cw * .5, y - h + bow * .74], [200, y - h + bow], [200 + cw * .5, y - h + bow * .74], [200 + cw + .6, y - h, 1], [200 + cw + .8, y, 1], [200 + cw * .5, y + bow * .74], [200, y + bow], [200 - cw * .5, y + bow * .74], [200 - cw - .8, y, 1]]);
/* the button on top of a cap, covered in the same cloth */
const hatButton = (x, y, c, pat) => ell(x + .4, y + .8, 5.6, 4.2, { fill: lineOf(c) }) + ell(x, y, 5.2, 3.8, { fill: c, stroke: lineOf(c), 'stroke-width': 1.8 }) + (pat ? ell(x, y, 4.6, 3.2, { fill: pat }) : '') + path(`M${x - 3},${r1(y - .6)}Q${x - 1.6},${r1(y - 2.4)} ${x + .8},${r1(y - 2.3)}`, { fill: 'none', stroke: litOf(c), 'stroke-width': 1.1, 'stroke-linecap': 'round' });

ITEMS.hat.push(
  { id: 'beret', covers: true, name: '贝雷帽', c1: '#c4223f', pat: 'none', pc: '#ffffff', tags: ['cute', 'vintage', 'elegant', 'preppy'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(166), T = H.T, L = 200 - w - 19, R = 200 + w + 25;
      // a soft disc worn tilted to the right: wider than the head, its rim arching over the forehead
      const top = [[L - 4.5, 161], [L + 4, 139], [200 - w * .66, T - 6], [200 - w * .32, T - 19], [202, T - 23], [200 + w * .4, T - 20], [200 + w * .77, T - 6]];
      const d = smooth([[L, 173, 1], ...top, [R - 1, T + 18], [R + 3.5, 164], [R, 178, 1], [200 + w * .5, 166], [200, 163.5], [200 - w * .5, 166]]);
      // the top of it lies in the light, a wave of shade runs along the rim and up round the far end; a glint on the near slope
      const face = smooth([[L - 6, 160], ...top.slice(1).map(([x, y]) => [x - 1, y - 2]), [R - 15, T + 14], [R - 8, T + 34], [R - 11, 152], [R - 24, 155], [200 + w * .56, 150.4], [200 + w * .2, 144.4], [200 - w * .12, 145], [200 - w * .52, 153.6], [L + 13, 165], [L + 1, 168]]);
      const glint = smooth([[L + 3, 160, 1], [L + 6, 144], [200 - w * .66, T + 2], [200 - w * .3, T - 12], [200 + 4, T - 17.6, 1], [200 - w * .08, T - 8], [200 - w * .24, T + 7, 1], [200 - w * .2, T - 2.6, 1], [200 - w * .52, T + 13], [L + 24, 148], [L + 8, 160]]);
      const sx = 200 + w * .3, sy = T - 19, sd = smooth([[sx - 5, sy + 6, 1], [sx - 5.4, sy - 5], [sx + .6, sy - 18], [sx + 10.6, sy - 25.6], [sx + 17, sy - 22], [sx + 15.4, sy - 11], [sx + 6, sy + 1.6], [sx + 5, sy + 7, 1]]);
      const stem = hatPart(ctx, sd, shadeOf(c, .04), { sw: 2.4, shade: [3, 2, .12], after: path(smooth([[sx - .6, sy - 7], [sx + 4, sy - 16], [sx + 11, sy - 21], [sx + 9, sy - 15], [sx + 3.4, sy - 7]]), { fill: '#fff', opacity: .2 }) });
      return browShadow(ctx, H, bowEdge(L + 4, R - 4, 167.5, -4).map(([x, y], i, a) => [x, y + (i / (a.length - 1)) * 6]), 6, .09) + stem
        + hatPart(ctx, d, darken(c, .2), { line: lc, pat: it.patUrl, shade: false, edge: false, sw: 2.8, extra: path(face, { fill: c }) + (it.patUrl ? path(face, { fill: it.patUrl }) : '') + path(glint, { fill: '#fff', opacity: .15 })
          + ln(`M${r1(200 + w * .5)},${r1(T - 5)}Q${r1(R - 10)},${r1(T + 11)} ${r1(R - 11)},${r1(150)}M${r1(200 + w * .28)},${r1(T - 2)}Q${r1(200 + w * .56)},${r1(T + 8)} ${r1(200 + w * .62)},${r1(T + 26)}`, darken(c, .34), 1.5, { opacity: .5 }) + path(smooth([[L, 170.6], [200 - w * .5, 163.4], [200, 161], [200 + w * .5, 163.4], [R, 175.4]], false), { fill: 'none', stroke: lighten(c, .1), 'stroke-width': 1.1, opacity: .5 }) });
    } },
  { id: 'cap', covers: true, name: '棒球帽', c1: '#23396b', c2: '#f3ead6', pat: 'none', pc: '#ffffff', tags: ['sporty', 'street', 'casual', 'preppy'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(164), th = lighten(c, .38);
      // six-panel crown hugging the head: taped seams with a row of stitches either side, eyelets, button on top
      const arc = H.arc(168, k => 8 + 9 * k), crown = arcShape(arc), top = arc[(arc.length - 1) / 2];
      const seam = u => ln(meridian(arc, u), lc, 1.6, { opacity: .75 }) + stitch(meridian(arc, u + .055) + meridian(arc, u - .055), th, .85, { opacity: .7 });
      const eye = [-1, 1].flatMap(s => [[200 + s * w * .36, top[1] + 17]]), eyelets = path(eye.map(([x, y]) => disc(x, y, 2.5)).join(''), { fill: c, stroke: th, 'stroke-width': 1.1 }) + path(eye.map(([x, y]) => disc(x, y, 1)).join(''), { fill: lc });
      const vw = w + 6, visor = smooth([[200 - vw, 168, 1], [200 - vw * .55, 160.5], [200, 158.5], [200 + vw * .55, 160.5], [200 + vw, 168, 1], [200 + vw * .54, 179], [200, 182.6], [200 - vw * .54, 179]]);
      const rows = [[4, 178.6, 0], [10, 174.4, .4], [16, 170.4, .8]].map(([dx, y]) => stitch(smooth([[200 - vw + dx + 2, 168.6 - dx * .06], [200, y], [200 + vw - dx - 2, 168.6 - dx * .06]], false), th, .9, { opacity: .7 })).join('');
      return browShadow(ctx, H, bowEdge(200 - vw + 2, 200 + vw - 2, 170, 12.4), 9, .16)
        + hatPart(ctx, crown, c, { pat: it.patUrl, lit: [7, 8, .1], shade: [10, 3, .15], after: path(gore(arc, .62, 1.02), shadowFill(.05)) + seam(.02) + seam(.62) + seam(-.62) + eyelets + path(smooth([[200 - vw, 170, 1], [200 - vw * .55, 162], [200, 160], [200 + vw * .55, 162], [200 + vw, 170, 1], [200 + vw, 156, 1], [200, 152.6], [200 - vw, 156, 1]]), shadowFill(.09)) })
        + hatButton(200, r1(top[1] + 1), c, it.patUrl) + blockText('F', 200, r1(top[1] + 29), 1.28, it.c2, darken(c, .3), { sw: 2.6 })
        + hatPart(ctx, visor, shadeOf(c, .03), { pat: it.patUrl, lit: [4, 6, .1], shade: [6, 3, .16], edge: .3, after: rows + path(smooth([[200 - vw, 170, 1], [200 - vw * .54, 179.6], [200, 183], [200 + vw * .54, 179.6], [200 + vw, 170, 1], [200 + vw * .54, 176.6], [200, 179.8], [200 - vw * .54, 176.6]]), { fill: lc, opacity: .3 }) });
    } },
  { id: 'newsboy', covers: true, name: '报童帽', c1: '#7a6a55', pat: 'herring', pc: '#4e4233', tags: ['vintage', 'workwear', 'classic', 'autumn'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(162);
      // eight soft panels puffing out over a short brim; the front panel overhangs it
      const arc = H.arc(162, k => 15 + 10 * k), top = arc[(arc.length - 1) / 2], bw = w * .78;
      const crown = arcShape(arc, [[200 + w * .8, 166.4], [200 + w * .46, 163.6], [200 + w * .2, 166.6], [200, 165], [200 - w * .2, 166.6], [200 - w * .46, 163.6], [200 - w * .8, 166.4]]);
      const U = [0, .4, -.4, .78, -.78], seams = ln(U.map(u => meridian(arc, u)).join(''), lc, 1.6, { opacity: .7 }) + evenLine(U.map(u => meridian(arc, u + .022)).join(''), litOf(c), .9, { opacity: .4 });
      const folds = both(s => crease(200 + s * w * .62, 158, 200 + s * w * .3, 128, 6, s * 3, .09)) + ln([-1, 1].map(s => `M${r1(200 + s * w * .54)},162Q${r1(200 + s * w * .52)},154 ${r1(200 + s * w * .44)},147M${r1(200 + s * w * .16)},164Q${r1(200 + s * w * .17)},156 ${r1(200 + s * w * .13)},150`).join(''), lc, 1.4, { opacity: .5 });
      const brim = smooth([[200 - bw, 162, 1], [200, 159], [200 + bw, 162, 1], [200 + bw * .56, 176], [200, 179.8], [200 - bw * .56, 176]]);
      return browShadow(ctx, H, bowEdge(200 - bw - 1, 200 + bw + 1, 164, 15.6), 8, .15, true)
        + hatPart(ctx, brim, shadeOf(c, .05), { pat: it.patUrl, shade: [5, -5, .16], edge: .3, after: stitch(smooth([[200 - bw + 7, 166], [200, 176], [200 + bw - 7, 166]], false), lighten(c, .4), 1) + stitch(smooth([[200 - bw + 12, 164.6], [200, 172], [200 + bw - 12, 164.6]], false), lighten(c, .4), .9, { opacity: .7 }) })
        + hatPart(ctx, crown, c, { pat: it.patUrl, lit: [8, 9, .12], shade: [10, 5, .15], after: path(gore(arc, .4, .78) + gore(arc, -.4, 0), shadowFill(.045)) + folds + seams }) + hatButton(200, r1(top[1] + 1), c, it.patUrl);
    } },
  { id: 'railroad', covers: true, name: '铁路工帽', c1: '#2c3b5e', pat: 'pin', pc: '#eeebe2', tags: ['workwear', 'vintage', 'cute'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(160), th = '#e2b45c';
      // engineer cap: a tall crown gathered in pleats into a stitched band, a short stiff visor
      const arc = H.arc(158, k => 9 + 20 * k * k), crown = arcShape(arc), bw = w + 8, vw = w * .84;
      const pl = [-.86, -.64, -.42, -.2, .2, .42, .64, .86], pleats = pl.map(u => path(gore(arc, u, u + .07), shadowFill(.12))).join('') + ln(pl.map(u => meridian(arc, u)).join(''), lc, 1.5, { opacity: .55 });
      const band = smooth([[200 - bw, 156, 1], [200, 145], [200 + bw, 156, 1], [200 + bw + .6, 168, 1], [200, 158.6], [200 - bw - .6, 168, 1]]);
      const visor = smooth([[200 - vw, 163.6, 1], [200, 157], [200 + vw, 163.6, 1], [200 + vw * .56, 173.4], [200, 177.2], [200 - vw * .56, 173.4]]);
      return browShadow(ctx, H, bowEdge(200 - vw - 1, 200 + vw + 1, 164, 13), 8, .15, true)
        + hatPart(ctx, crown, c, { pat: it.patUrl, lit: [8, 9, .12], shade: [10, 5, .15], after: pleats + path(smooth([[200 - bw, 158, 1], [200, 147], [200 + bw, 158, 1], [200 + bw, 146, 1], [200, 137], [200 - bw, 146, 1]]), shadowFill(.1)) })
        + hatPart(ctx, visor, darken(c, .1), { shade: [6, 3, .18], lit: [4, 5, .1], edge: .4, after: stitch(smooth([[200 - vw + 7, 166], [200, 173.4], [200 + vw - 7, 166]], false), th, 1) + stitch(smooth([[200 - vw + 13, 164.6], [200, 169.8], [200 + vw - 13, 164.6]], false), th, .9, { opacity: .7 }) })
        + hatPart(ctx, band, c, { pat: it.patUrl, shade: [6, 2, .12], edge: .6, after: stitch(smooth([[200 - bw + 3, 158.6], [200, 148.4], [200 + bw - 3, 158.6]], false) + smooth([[200 - bw + 3, 164.6], [200, 155.4], [200 + bw - 3, 164.6]], false), th, 1) }) + studs([[200 - bw * .74, 159], [200 + bw * .74, 159]], '#dcbf74', 2.3);
    } },
  { id: 'beanie', covers: true, name: '针织毛线帽', c1: '#c8433a', pat: 'none', pc: '#ffffff', tags: ['workwear', 'street', 'winter', 'casual'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(166), wc = w + 20, yT = 135, yB = 173, drop = 15, a = wc - 6, cy = yT + 15, b = cy - (H.T - 31);
      // ribbed dome, fuller than the head, sitting in a wide folded cuff that covers the ear roots
      const arc = Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (1 + i / 12); return [r1(200 + Math.cos(t) * a), r1(cy + Math.sin(t) * b)]; }), dome = arcShape(arc);
      const us = [-.94, -.82, -.67, -.5, -.32, -.14, .04, .22, .4, .57, .73, .87], ribs = evenLine(us.map(u => meridian(arc, u)).join(''), lc, 1.6, { opacity: .72 }) + evenLine(us.map(u => meridian(arc, u + .02)).join(''), litOf(c), 1, { opacity: .5 });
      const top = bowEdge(200 - wc + 2, 200 + wc - 2, yT + drop, -drop), bot = bowEdge(200 + wc - 2, 200 - wc + 2, yB + drop, -drop);
      const cuff = smooth([...top, [200 + wc + 1.8, yT + drop + 5], [200 + wc + 2.4, yB + drop - 6], ...bot, [200 - wc - 2.4, yB + drop - 6], [200 - wc - 1.8, yT + drop + 5]]);
      const yAt = (x, y) => y + drop - drop * (1 - Math.pow((x - 200) / wc, 2)); let r1d = '', r2d = ''; for (let i = -7; i <= 7; i++) { const x = 200 + wc * Math.sin(i * .205) * 1.005, q = `M${r1(x)},${r1(yAt(x, yT) - 3)}L${r1(200 + (x - 200) * 1.012)},${r1(yAt(x, yB) + 3)}`; r1d += q; r2d += q.replace(/([ML])(-?[\d.]+)/g, (m, k, v) => k + r1(+v + 1.4)); }
      const lx = 200 + wc * .55, ly = yAt(lx, yT) + 11, tilt = 11;
      const label = g(path('M-13.6,-1h27.2v17h-27.2z', shadowFill(.16, { transform: 'translate(.6,2)' })) + path('M-13.6,-1h27.2v17h-27.2z', { fill: '#f8efdc', stroke: lc, 'stroke-width': 2, 'stroke-linejoin': 'round' }) + stitch('M-11,1.4H11M-11,13.6H11', '#b3a07c', .9) + pawMark(0, 7.8, 2.7, '#b5543f'), { transform: `translate(${r1(lx)},${r1(ly)}) rotate(${tilt})` });
      return browShadow(ctx, H, bot.slice().reverse(), 6, .09)
        + hatPart(ctx, dome, c, { pat: it.patUrl, lit: [9, 11, .12], shade: [12, 5, .15], after: ribs + path(smooth([[200 - wc, yT + drop - 4], [200, yT - 6], [200 + wc, yT + drop - 4], [200 + wc, yT + drop + 8], [200, yT + 8], [200 - wc, yT + drop + 8]]), shadowFill(.12)) })
        + hatPart(ctx, cuff, shadeOf(c, .03), { pat: it.patUrl, shade: [8, 5, .16], edge: .6, after: evenLine(r1d, lc, 1.6, { opacity: .66 }) + evenLine(r2d, litOf(c), 1, { opacity: .45 }), sw: 2.8 }) + label;
    } },
  { id: 'fedora', covers: true, name: '软呢帽', c1: '#4c433b', c2: '#2a2420', pat: 'none', pc: '#ffffff', tags: ['classic', 'vintage', 'elegant', 'cool'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(160), yb = 153, Wb = w + 40, cw = w * .9, ch = 59;
      // teardrop crown with a soft dip and two pinches, a brim bound at the edge, turned up a little at the sides
      const bp = brimPts(200, yb, Wb, 12, 15), brim = smooth(bp);
      const crown = smooth([[200 - cw, yb + 2, 1], [200 - cw * .97, yb - ch * .42], [200 - cw * .85, yb - ch * .8], [200 - cw * .56, yb - ch], [200 - cw * .2, yb - ch * .98], [200 + cw * .02, yb - ch * .85],
        [200 + cw * .24, yb - ch * .98], [200 + cw * .58, yb - ch * .99], [200 + cw * .85, yb - ch * .79], [200 + cw * .97, yb - ch * .42], [200 + cw, yb + 2, 1], [200 + cw * .5, yb + 6], [200, yb + 7], [200 - cw * .5, yb + 6]]);
      const X = k => r1(200 + cw * k), Yy = k => r1(yb - ch * k);
      const pinch = path(`M${X(-.44)},${Yy(.92)}Q${X(-.2)},${Yy(.66)} ${X(-.3)},${Yy(.34)}Q${X(-.38)},${Yy(.62)} ${X(-.44)},${Yy(.92)}ZM${X(.46)},${Yy(.92)}Q${X(.22)},${Yy(.66)} ${X(.32)},${Yy(.34)}Q${X(.38)},${Yy(.62)} ${X(.46)},${Yy(.92)}ZM${X(-.2)},${Yy(1)}Q${X(.02)},${Yy(.74)} ${X(.24)},${Yy(1)}Q${X(.02)},${Yy(.6)} ${X(-.2)},${Yy(1)}Z`, shadowFill(.2))
        + ln(`M${X(-.44)},${Yy(.92)}Q${X(-.2)},${Yy(.66)} ${X(-.3)},${Yy(.34)}M${X(.46)},${Yy(.92)}Q${X(.22)},${Yy(.66)} ${X(.32)},${Yy(.34)}M${X(.02)},${Yy(.85)}V${Yy(.64)}`, lc, 1.8, { opacity: .7 });
      const bx = 200 - cw + 11, l2 = lineOf(it.c2), k2 = { sw: 1.7, edge: .5, shade: [2, 1.4, .16] };
      const bow = hatPart(ctx, smooth([[bx, yb - 7, 1], [bx - 8, yb - 12.6], [bx - 12.6, yb - 10.6, 1], [bx - 11.6, yb - 1.6, 1], [bx - 6, yb - .6]]), it.c2, k2) + hatPart(ctx, smooth([[bx, yb - 7, 1], [bx + 7, yb - 11], [bx + 10.6, yb - 8, 1], [bx + 9.4, yb + .4, 1], [bx + 4, yb]]), it.c2, k2) + path(`M${bx - 2.6},${yb - 9.4}h5v9.6h-5z`, { fill: lighten(it.c2, .08), stroke: l2, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
      // a small pheasant feather stuck in the ribbon
      const fe = '#c98a4a', fl = lineOf(fe), feather = g(path('M0,2C-6,-8 -7,-22 -1,-36C5,-24 6,-9 0,2Z', { fill: fe, stroke: fl, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + path('M-1,-36C2.6,-28 3.6,-22 3.4,-17L-5,-20C-4.8,-26 -3.4,-31 -1,-36Z', { fill: '#5f8a7a' }) + path('M-4.6,-15L3.6,-12M-4,-8.6L2.8,-6', { stroke: fl, 'stroke-width': 1.3, opacity: .55, fill: 'none' }) + path('M0,4L-.8,-32', { stroke: '#fff3dc', 'stroke-width': 1.1, fill: 'none' }), { transform: `translate(${bx + 6},${yb - 6}) rotate(-7) scale(.92)` });
      return browShadow(ctx, H, [[200 - Wb + 8, yb + 6], [200 - Wb * .6, yb + 11], [200, yb + 15], [200 + Wb * .6, yb + 11], [200 + Wb - 8, yb + 6]], 8, .15)
        + hatPart(ctx, brim, c, { pat: it.patUrl, lit: [10, 6, .1], shade: [10, 3, .17], after: path(smooth(brimPts(200, yb, Wb - 4, 9.4, 12)), { fill: 'none', stroke: lighten(c, .24), 'stroke-width': 1.1, opacity: .7 }) + ell(200, yb + 4, cw + 6, 9, shadowFill(.13)) })
        + hatPart(ctx, crown, c, { pat: it.patUrl, lit: [8, 9, .13], shade: [10, 4, .16], after: pinch }) + feather + hatPart(ctx, hatBand(cw, yb + 2, 12), it.c2, { shade: [6, 2, .2], sw: 2, edge: .4 }) + bow;
    } },
  { id: 'boater', covers: true, name: '硬草帽', c1: '#efd38a', c2: '#23396b', pat: 'none', pc: '#ffffff', tags: ['preppy', 'vintage', 'summer', 'classic'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(158), yb = 152, Wb = w + 36, cw = w * .87, ch = 38, wv = darken(c, .3);
      // plaited straw: rows of braid, each one a string of slanting stitches
      const braid = (pts, up) => { let d = '', t = ''; const run = pathRuns(pathCubics(smooth(pts, false))[0], 4); for (const r of run) for (let i = 0; i < r.length - 1; i++) { const p = r[i], q = r[i + 1]; t += `M${r1(p.x)},${r1(p.y + (i % 2 ? up : 0))}L${r1(q.x)},${r1(q.y + (i % 2 ? 0 : up))}`; } return smooth(pts, false) + d + t; };
      const bp = brimPts(200, yb, Wb, 9, 13, 1); let rows = '';
      for (const k of [.95, .84, .73]) { const q = brimPts(200, yb, Wb * k, 9 * k, 13 * k, 1); rows += braid([q[0], q[7], q[6], q[5], q[4]], -2.6) + smooth([q[0], q[1], q[2], q[3], q[4]], false); }
      let cr = ''; for (let y = yb - ch + 9; y < yb - 11; y += 5) cr += braid([[200 - cw, y], [200 - cw * .5, y + 3.8], [200, y + 5], [200 + cw * .5, y + 3.8], [200 + cw, y]], -3);
      const crown = smooth([[200 - cw, yb + 2, 1], [200 - cw, yb - ch, 1], [200 - cw * .5, yb - ch + 4], [200, yb - ch + 5], [200 + cw * .5, yb - ch + 4], [200 + cw, yb - ch, 1], [200 + cw, yb + 2, 1], [200 + cw * .5, yb + 5.5], [200, yb + 6.5], [200 - cw * .5, yb + 5.5]]);
      const oval = k => `M${r1(200 - cw * k)},${yb - ch}a${r1(cw * k)},${r1(5.8 * k)} 0 1,0 ${r1(2 * cw * k)},0a${r1(cw * k)},${r1(5.8 * k)} 0 1,0 ${r1(-2 * cw * k)},0Z`;
      const stripe = (a, h, f) => path(smooth([[200 - cw - 2, yb + 2 - a, 1], [200, yb + 8 - a], [200 + cw + 2, yb + 2 - a, 1], [200 + cw + 2, yb + 2 - a + h, 1], [200, yb + 8 - a + h], [200 - cw - 2, yb + 2 - a + h, 1]]), { fill: f }), bx = 200 - cw + 13, k2 = { sw: 1.7, edge: .5, shade: [2, 1.4, .16] };
      const bow = hatPart(ctx, smooth([[bx, yb - 7, 1], [bx - 9, yb - 13], [bx - 13.6, yb - 10.6, 1], [bx - 12.6, yb - 1, 1], [bx - 6, yb]]), it.c2, k2) + hatPart(ctx, smooth([[bx, yb - 7, 1], [bx + 8, yb - 11.6], [bx + 12, yb - 8.6, 1], [bx + 10.6, yb + .8, 1], [bx + 4, yb + .4]]), it.c2, k2) + path(`M${bx - 2.6},${yb - 9.8}h5.2v10.4h-5.2z`, { fill: '#c9374b', stroke: lineOf('#c9374b'), 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
      return browShadow(ctx, H, [[200 - Wb + 8, yb + 5], [200 - Wb * .6, yb + 9.5], [200, yb + 13], [200 + Wb * .6, yb + 9.5], [200 + Wb - 8, yb + 5]], 8, .14)
        + hatPart(ctx, smooth(bp), c, { pat: it.patUrl, extra: evenLine(rows, wv, .9, { opacity: .5 }), lit: [10, 5, .14], shade: [10, 3, .14], after: ell(200, yb + 4, cw + 6, 8, shadowFill(.12)) })
        + hatPart(ctx, crown, c, { pat: it.patUrl, extra: evenLine(cr, wv, .9, { opacity: .5 }), shade: [11, 0, .15] }) + hatPart(ctx, oval(1), lighten(c, .16), { shade: [8, 2, .1], sw: 2.2, after: evenLine(oval(.8) + oval(.56) + oval(.3), wv, .9, { opacity: .45 }) })
        + hatPart(ctx, hatBand(cw, yb + 2, 14), it.c2, { extra: stripe(9.4, 4.6, '#c9374b') + stripe(10.4, 1, '#f7efdc') + stripe(4.8, 1, '#f7efdc'), shade: [7, 0, .17], sw: 2, edge: .3 }) + bow;
    } },
  { id: 'sunhat', covers: true, name: '遮阳大草帽', c1: '#f4ddb0', c2: '#ff8fab', pat: 'none', pc: '#ffffff', tags: ['summer', 'sweet', 'nature', 'elegant'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, w = H.W(156), yb = 151, Wb = w + 64, cw = w * .88, wv = darken(c, .28), pc = it.c2;
      // wide floppy brim: it waves, the sides and the front drooping
      const rim = k => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, s = Math.sin(a), co = Math.cos(a); return [r1(200 + co * Wb * k * (1 + .024 * Math.cos(a * 9))), r1(yb + (s > 0 ? s * 25 : s * 15) * k + 7 * co * co * k + Math.sin(a * 6 + .6) * 1.5 * k)]; });
      let weave = ''; for (const k of [.93, .85, .77, .69]) weave += smooth(rim(k));
      let tick = ''; for (const k of [.97, .89, .81, .73]) rim(k).forEach(([x, y], i, A) => { const [u, v] = A[(i + 1) % A.length]; for (let t = 0; t < 1; t += .25) tick += `M${r1(lerp(x, u, t))},${r1(lerp(y, v, t))}l1.8,-1.4`; });
      const crown = smooth([[200 - cw, yb + 3, 1], [200 - cw * .98, yb - 21], [200 - cw * .8, yb - 39], [200 - cw * .45, yb - 48], [200, yb - 50], [200 + cw * .45, yb - 48], [200 + cw * .8, yb - 39], [200 + cw * .98, yb - 21], [200 + cw, yb + 3, 1], [200 + cw * .5, yb + 7], [200, yb + 8], [200 - cw * .5, yb + 7]]);
      let rows = ''; for (let y = yb - 42; y < yb - 10; y += 5.4) rows += smooth([[200 - cw, y + 2], [200, y + 6], [200 + cw, y + 2]], false);
      const bx = 200 + cw * .62, by = yb - 1, flowers = leafAt(bx - 8, by + 2, 196, 15) + leafAt(bx + 12, by - 1, -14, 15) + leafAt(bx + 3, by + 5, 70, 12, '#86bf74') + roseAt(bx + 9, by - 3, 9.4, pc) + daisyAt(bx - 6, by - 1, 9.4) + daisyAt(bx + 2.4, by + 6.4, 6.6);
      return browShadow(ctx, H, [[200 - Wb * .5, yb + 18], [200, yb + 25], [200 + Wb * .5, yb + 18]], 10, .14)
        + hatPart(ctx, smooth(rim(1)), c, { pat: it.patUrl, extra: evenLine(weave, wv, .9, { opacity: .42 }) + evenLine(tick, wv, .8, { opacity: .32 }), lit: [12, 6, .12], shade: [12, 4, .14], after: ell(200, yb + 6, cw + 9, 11, shadowFill(.12)) })
        + hatPart(ctx, crown, c, { pat: it.patUrl, extra: evenLine(rows, wv, .9, { opacity: .42 }), lit: [8, 8, .12], shade: [10, 4, .15] })
        + hatPart(ctx, hatBand(cw, yb + 3, 12), pc, { shade: [6, 0, .15], sw: 1.9, edge: .5, after: ln(`M${200 - cw * .5},${yb - 3}Q${200 - cw * .3},${yb} ${200 - cw * .1},${yb}`, lineOf(pc), 1.1, { opacity: .4 }) }) + flowers;
    } },
  { id: 'witch', covers: true, name: '巫师帽', c1: '#3a2a62', c2: '#ffd166', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'party', 'cool'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), gd = it.c2, gl = lineOf(gd), w = H.W(158), yb = 152, Wb = w + 46, cw = w * .84;
      // a tall cone that has been sat on more than once: it buckles halfway and its tip flops over to the right
      const cone = smooth([[200 - cw, yb + 2, 1], [200 - cw * .74, yb - 30], [200 - cw * .46, yb - 56], [200 - cw * .4, yb - 66], [200 - 4, yb - 92], [200 + 20, yb - 112], [200 + 52, yb - 118, 1], [200 + 37, yb - 103], [200 + 27, yb - 88], [200 + 25, yb - 78, 1], [200 + cw * .48, yb - 52], [200 + cw * .78, yb - 22], [200 + cw, yb + 2, 1], [200 + cw * .5, yb + 6], [200, yb + 7], [200 - cw * .5, yb + 6]]);
      const wr = path(`M${200 - cw * .42},${yb - 61}Q${200 - 2},${yb - 58} ${200 + 14},${yb - 68}Q${200 + 2},${yb - 48} ${200 - cw * .42},${yb - 61}ZM${200 + 25},${yb - 78}Q${200 + 12},${yb - 78} ${200 + 2},${yb - 87}Q${200 + 14},${yb - 70} ${200 + 25},${yb - 78}Z`, shadowFill(.2)) + ln(`M${200 - cw * .42},${yb - 61}Q${200 - 2},${yb - 58} ${200 + 14},${yb - 68}M${200 + 25},${yb - 78}Q${200 + 12},${yb - 78} ${200 + 2},${yb - 87}M${200 + 30},${yb - 103}Q${200 + 26},${yb - 100} ${200 + 19},${yb - 101}M${200 + cw * .7},${yb - 26}Q${200 + cw * .5},${yb - 24} ${200 + cw * .36},${yb - 32}`, lc, 1.7, { opacity: .75 });
      const patch2 = g(path('M-9,-8L8,-9L10,7L-8,9Z', { fill: lighten(c, .16), stroke: lc, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + ln('M-12,-5L-6,-6M-12,1L-6,.4M-11.6,6L-5.6,6M4,-12L4.6,-6M-3,-12L-2.6,-6M7,-3L13,-3.6M7,3L13,2.6M-4,5.4L-4.4,12M3,5L3.4,11.4', gd, 1.3, { pen: false }), { transform: `translate(${r1(200 - cw * .42)},${yb - 27}) rotate(-10)` });
      const stars = path(starD(212, yb - 40, 7.4, .45) + starD(231, yb - 24, 4.4, .45) + starD(196, yb - 62, 3.8, .45) + starD(207, yb - 88, 2.8, .45), { fill: gd, stroke: gl, 'stroke-width': .8, 'stroke-linejoin': 'round' });
      // a moon hanging from the tip
      const tx = 252, ty = yb - 117, charm = `M${tx},${ty}q3,10 1,19`, moon = path(`M${tx + 4},${ty + 20}a8,8 0 1 0 4,12.4a6.4,6.4 0 1 1 -4,-12.4z`, { fill: gd, stroke: gl, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
      const bk = `M190,${yb - 9}h20q1.4,0 1.4,1.4v13q0,1.4 -1.4,1.4h-20q-1.4,0 -1.4,-1.4v-13q0,-1.4 1.4,-1.4z`;
      return browShadow(ctx, H, [[200 - Wb + 10, yb + 6], [200 - Wb * .6, yb + 13], [200, yb + 18], [200 + Wb * .6, yb + 13], [200 + Wb - 10, yb + 6]], 8, .16)
        + hatPart(ctx, smooth(brimPts(200, yb, Wb, 12, 18, -1)), c, { pat: it.patUrl, lit: [10, 6, .1], shade: [10, 3, .18], after: path(smooth(brimPts(200, yb, Wb - 5, 9, 14.4, -1)), { fill: 'none', stroke: lighten(c, .24), 'stroke-width': 1.1, 'stroke-dasharray': '3.4 3', opacity: .8 }) + ell(200, yb + 5, cw + 7, 10, shadowFill(.15)) })
        + ln(charm, gl, 1.3, { pen: false }) + moon + hatPart(ctx, cone, c, { pat: it.patUrl, extra: stars, lit: [7, 8, .1], shade: [9, 4, .18], after: wr }) + patch2
        + hatPart(ctx, hatBand(cw * .985, yb + 2, 14), darken(gd, .06), { shade: [6, 0, .16], sw: 2, edge: .5 }) + path(bk, { fill: 'none', stroke: gl, 'stroke-width': 5.4 }) + path(bk, { fill: 'none', stroke: '#fff0b8', 'stroke-width': 2.8 }) + ln(`M192,${yb - 8}h7`, '#fff', 1.5, { pen: false });
    } },
  { id: 'bandana', covers: true, name: '复古头巾', c1: '#c8243c', pat: 'dot', pc: '#ffffff', tags: ['workwear', 'vintage', 'street', 'summer'],
    draw: (env, it) => {
      const { ctx } = env, H = hatFit(env.st), c = it.c1, lc = lineOf(c), w = H.W(168), pale = it.pat !== 'none' ? it.pc : lighten(c, .5);
      // kerchief tied snug over the head: rolled hem across the forehead, knot and ears of cloth on the right
      const arc = H.arc(172, k => 3.5 + 5 * k), a0 = arc[0], a1 = arc[arc.length - 1], hem = bowEdge(a1[0], a0[0], 172, -10), d = arcShape(arc, hem.slice(1, -1));
      const roll = smooth([...bowEdge(a0[0] - 1.4, a1[0] + 1.4, 166.4, -9.4), ...bowEdge(a1[0] + 1.8, a0[0] - 1.8, 176, -10.4)]), kx = 200 + w + 5, ky = 162;
      const folds = [[.8, 26, -.16, 10, 6], [.62, 34, -.3, 26, 5], [.86, 12, .2, 2, 5]].map(([u, y0, v, y1, q]) => crease(200 + w * v, H.T + y1, 200 + w * u, H.T + y0, q, -3, .11)).join('') + ln(`M${kx - 8},${ky - 6}Q${200 + w * .45},${H.T + 16} ${200 - w * .1},${H.T + 9}M${kx - 7},${ky - 1}Q${200 + w * .4},${ky - 22} ${200 - w * .24},${ky - 24}`, lc, 1.5, { opacity: .5 });
      const ear = (pts, x) => { const q = smooth(pts); return hatPart(ctx, q, c, { pat: it.patUrl, shade: [4, 3, .18], sw: 2.1, edge: .5, after: path(q, { fill: 'none', stroke: pale, 'stroke-width': 1.3, transform: `translate(${r1(kx * .14)},${r1(ky * .14)}) scale(.86)`, opacity: .9 }) + ln(x, lc, 1.3, { opacity: .55 }) }); };
      const tails = ear([[kx - 2, ky - 4, 1], [kx + 11, ky - 16], [kx + 25, ky - 19, 1], [kx + 23, ky - 6], [kx + 17, ky + 2, 1], [kx + 3, ky + 3, 1]], `M${kx + 2},${ky - 1}Q${kx + 10},${ky - 9} ${kx + 18},${ky - 12}`) + ear([[kx - 1, ky + 2, 1], [kx + 10, ky + 8], [kx + 19, ky + 24, 1], [kx + 9, ky + 26], [kx, ky + 23, 1], [kx - 4, ky + 6, 1]], `M${kx},${ky + 5}Q${kx + 6},${ky + 12} ${kx + 9},${ky + 21}`);
      const knot = hatPart(ctx, smooth([[kx - 7, ky - 5], [kx, ky - 9.6], [kx + 6.4, ky - 5], [kx + 7.4, ky + 2], [kx + 1, ky + 7.4], [kx - 6, ky + 5]]), shadeOf(c, .04), { pat: it.patUrl, shade: [3, 2.4, .2], sw: 2.1, edge: .6, after: ln(`M${kx - 4},${ky - 6}Q${kx - 1},${ky} ${kx - 3},${ky + 5}`, lc, 1.3, { opacity: .6 }) });
      return browShadow(ctx, H, bowEdge(a0[0] + 4, a1[0] - 4, 174, -10), 6, .12) + tails
        + hatPart(ctx, d, c, { pat: it.patUrl, lit: [7, 8, .12], shade: [10, 4, .15], after: folds }) + hatPart(ctx, roll, shadeOf(c, .02), { pat: it.patUrl, shade: [7, 3, .14], sw: 2.1, edge: .5, after: ln([-.7, -.36, .04, .42, .74].map(k => `M${r1(200 + w * k)},${r1(161 + 9 * k * k)}q4,3 ${k < 0 ? 5 : 7},8`).join(''), lc, 1.3, { opacity: .42 }) }) + knot;
    } },
  { id: 'crown', name: '小皇冠', c1: '#f2c75c', c2: '#ff4f8b', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'party', 'elegant'],
    draw: (env, it) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c), d = smooth([[153, 111, 1], [150, 92], [145, 70, 1], [156, 84], [165, 91], [172, 78], [176, 60, 1], [183, 78], [190, 86], [196, 72], [200, 50, 1], [204, 72], [210, 86], [217, 78], [224, 60, 1], [228, 78], [235, 91], [244, 84], [255, 70, 1], [250, 92], [247, 111, 1], [225, 116.4], [200, 118], [175, 116.4]]);
      const tips = [[145, 69], [176, 59], [200, 49], [224, 59], [255, 69]], ball = tips.map(([x, y], i) => { const r = i === 2 ? 5 : 4.2; return circ(x + .5, y + .8, r + .4, { fill: lc }) + circ(x, y, r, { fill: lighten(c, .12), stroke: lc, 'stroke-width': 1.6 }) + circ(x - r * .3, y - r * .34, r * .3, { fill: '#fff' }); }).join('');
      const back = g(path(d, { fill: darken(c, .34), stroke: lc, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }), { transform: 'translate(200,103) scale(.9,.92) translate(-200,-112)' });
      const rail = (y, w2) => path(smooth([[148, y], [175, y + 5.4], [200, y + 7], [225, y + 5.4], [252, y]], false), { fill: 'none', stroke: lc, 'stroke-width': w2, opacity: .7 }) + path(smooth([[148, y - 1.4], [175, y + 4], [200, y + 5.6], [225, y + 4], [252, y - 1.4]], false), { fill: 'none', stroke: lighten(c, .6), 'stroke-width': 1.1, opacity: .9 });
      let pearls = ''; for (let k = -.92; k < .95; k += .184) pearls += disc(200 + k * 48, 113.4 + 4.4 * (1 - k * k) - 2.6, 1.9);
      return back + hatPart(ctx, d, c, { lit: [4, 5, .3], shade: [7, 4, .16], after: rail(97, 1.5) + path(smooth([[158, 88], [165, 96], [172, 88]], false) + smooth([[184, 84], [190, 92], [196, 84]], false) + smooth([[204, 84], [210, 92], [216, 84]], false) + smooth([[228, 88], [235, 96], [242, 88]], false), { fill: 'none', stroke: lc, 'stroke-width': 1.2, opacity: .5 }) + path(pearls, { fill: '#fffaf0', stroke: lc, 'stroke-width': .9 }) + sheen([[162, 100, 158, 84, 2], [186, 100, 180, 74, 2.4]], .5) })
        + ball + gem(200, 95.6, 6.6, it.c2, { d: heartD(200, 95.6, 7) }) + gem(174, 95.6, 4, '#5bc0eb') + gem(226, 95.6, 4, '#5bc0eb') + gem(155.6, 92, 2.8, '#7ed99a') + gem(244.4, 92, 2.8, '#7ed99a');
    } },
  { id: 'flowercrown', name: '花环', c1: '#ffb3c8', c2: '#fff3a8', pat: 'none', pc: '#ffffff', tags: ['nature', 'sweet', 'fantasy', 'summer'],
    draw: (env, it) => {
      const P = [[118, 146], [130, 131], [146, 119.6], [164, 111], [183, 106], [203, 104.6], [223, 106.6], [242, 112], [259, 121], [273, 133], [283, 147]], c = it.c1, l2 = '#86bf74';
      let s = ln(smooth(P, false), '#4f7d46', 5, { pen: false }) + ln(smooth(P.map(([x, y]) => [x, y - 1]), false), '#79b068', 2.6, { pen: false });
      P.forEach(([x, y], i) => { const a = -168 + i * 15.6; s += leafAt(x, y, a - 32, 17, i % 2 ? l2 : '#6fae62') + leafAt(x, y, a + 196, 16, i % 2 ? '#6fae62' : l2); });
      const kind = ['b', 'd', 'r', 'b', 'd', 'R', 'b', 'r', 'd', 'b', 'd'];
      P.forEach(([x, y], i) => { const k = kind[i]; s += k === 'r' ? roseAt(x, y, 11.6, i === 7 ? lighten(c, .4) : c) : k === 'R' ? roseAt(x, y - 1, 14, darken(c, .08)) : k === 'd' ? daisyAt(x, y, 10.4, '#fffdf6', darken(it.c2, .12)) : [[-3, 2], [3, -1], [0, 5]].map(([a, b]) => circ(x + a * 1.2, y + b * 1.2, 3.5, { fill: '#e2566f', stroke: lineOf('#e2566f'), 'stroke-width': 1.1 }) + circ(x + a * 1.2 - 1, y + b * 1.2 - 1.2, 1, { fill: '#fff', opacity: .85 })).join(''); });
      return s;
    } },
  { id: 'bigbow', name: '大蝴蝶结', c1: '#ff6f91', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'party'],
    draw: (env, it) => g(ribbonBow(env.ctx, 238, 106, 1.72, it.c1, { sw: 2.6, tail: .72, pat: it.patUrl }) + sheen([[214, 92, 196, 90, -3], [262, 90, 280, 92, 3]], .3), { transform: 'rotate(7 238 106)' }) },
  { id: 'halo', name: '天使光环', c1: '#ffe27a', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cute', 'sweet'],
    draw: (env, it) => { const c = it.c1, r = (w, col, o = {}) => ell(200, 64, 54, 13, { fill: 'none', stroke: col, 'stroke-width': w, ...o }); return r(26, c, { opacity: .14 }) + r(18, c, { opacity: .2 }) + r(9, lineOf(c)) + r(6.2, darken(c, .1)) + r(4, c) + path('M150,60C158,52.6 178,50.6 202,50.8', { fill: 'none', stroke: '#fffdf0', 'stroke-width': 2, 'stroke-linecap': 'round' }) + path('M222,76.6C236,75 248,71 252,66', { fill: 'none', stroke: '#fffdf0', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .7 }) + glitter([[141, 50, 5], [262, 78, 4], [252, 44, 3], [150, 82, 2.6]], '#fffbe0', 1); } },
  { id: 'horns', name: '小恶魔角', c1: '#7a2a4a', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cool', 'party'],
    draw: (env, it) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c), h = s => { const X = x => s > 0 ? x : mirX(x), d = smooth([[X(213), 121, 1], [X(214.6), 106], [X(223), 88], [X(238), 72], [X(253), 63, 1], [X(249), 80], [X(241), 98], [X(234.6), 112], [X(233.6), 122, 1], [X(223), 125]]);
        const ridge = [[214, 112, 234, 114], [216, 102, 237.6, 105], [221, 92, 242, 95], [228, 83, 245.6, 86], [236, 75, 249, 77]].map(([x0, y0, x1, y1]) => `M${X(x0)},${y0}Q${X((x0 + x1) / 2)},${(y0 + y1) / 2 + 4.6} ${X(x1)},${y1}`).join('');
        return hatPart(ctx, d, c, { shade: [5, 2, .18], lit: [3, 3, .12], after: ln(ridge, lc, 1.7, { opacity: .7 }) + path(ridge, { fill: 'none', stroke: lighten(c, .3), 'stroke-width': 1, opacity: .5, transform: 'translate(0,1.6)' }) + sheen([[X(218), 112, X(236), 78, s * 2]], .3) }); };
      return h(-1) + h(1);
    } },
  { id: 'hairpin', name: '流苏发簪', c1: '#f2c75c', c2: '#e0242f', pat: 'none', pc: '#ffffff', tags: ['chinese', 'elegant', 'party'],
    draw: (env, it) => {
      const c = it.c1, lc = lineOf(c), red = it.c2, rl = lineOf(red), jade = '#7ecba0';
      const strand = (x, y, len, i) => { const e = y + len; return ln(`M${x},${y}V${e}`, lc, 2.2, { pen: false }) + ln(`M${x},${y}V${e}`, c, 1.1, { pen: false }) + circ(x, y + len * .34, 2.3, { fill: '#fffaf0', stroke: '#a99a86', 'stroke-width': .9 }) + circ(x, y + len * .62, 2.5, { fill: i === 1 ? red : jade, stroke: lineOf(i === 1 ? red : jade), 'stroke-width': 1 }) + path(`M${x - 2.4},${e}h4.8l1.6,12q-4,1.8 -8,0z`, { fill: red, stroke: rl, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }) + path(`M${x - 2.6},${e - 1.6}h5.2v2.8h-5.2z`, { fill: c, stroke: lc, 'stroke-width': .9 }) + ln(`M${x - 1.4},${e + 3}v8M${x + 1.2},${e + 3}v8`, rl, .8, { opacity: .5, pen: false }); };
      const plum = (x, y, r, col) => { const l = lineOf(col); let p = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; p += disc(x + Math.cos(a) * r * .66, y + Math.sin(a) * r * .66, r * .52); } let q = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - .94; q += `M${r1(x)},${r1(y)}L${r1(x + Math.cos(a) * r * .66)},${r1(y + Math.sin(a) * r * .66)}`; } return path(p, { fill: col, stroke: l, 'stroke-width': 2 }) + path(p, { fill: col }) + path(q, { fill: 'none', stroke: c, 'stroke-width': 1.1 }) + circ(x, y, r * .24, { fill: c, stroke: lc, 'stroke-width': .9 }) + circ(x - r * .5, y - r * .56, r * .14, { fill: '#fff', opacity: .7 }); };
      const pin = 'M222,93L291,142';
      return ln(pin, lc, 6, { pen: false }) + ln(pin, c, 3.6, { pen: false }) + ln('M224,93.4L288,138.8', lighten(c, .6), 1.1, { pen: false }) + circ(292, 142.6, 4, { fill: red, stroke: rl, 'stroke-width': 1.5 }) + circ(291, 141.4, 1.2, { fill: '#fff', opacity: .8 })
        + strand(254, 128, 25, 0) + strand(263, 131, 33, 1) + strand(272, 134, 25, 2) + leafAt(250, 110, 200, 13, jade) + leafAt(276, 124, 24, 13, jade) + plum(270, 121, 8, lighten(red, .24)) + plum(259, 113, 11.4, red);
    } },
  { id: 'tophat', name: '迷你礼帽', c1: '#2a2733', c2: '#c9374b', pat: 'none', pc: '#ffffff', tags: ['classic', 'party', 'vintage', 'elegant'],
    draw: (env, it) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c), r2c = it.c2;
      const brim = smooth([[186, 104], [196, 97.6], [236, 95], [276, 97.6], [286, 104], [282, 111], [262, 116.6], [236, 118], [210, 116.6], [190, 111]]), crown = smooth([[205, 106, 1], [204, 84], [201.4, 54, 1], [216, 57.6], [236, 58.8], [256, 57.6], [270.6, 54, 1], [268, 84], [267, 106, 1], [252, 110.4], [236, 111.6], [220, 110.4]]);
      const oval = 'M201.4,54a34.6,6.6 0 1,0 69.2,0a34.6,6.6 0 1,0 -69.2,0Z', band = smooth([[204.6, 92, 1], [220, 96.4], [236, 97.6], [252, 96.4], [267.4, 92, 1], [267, 106, 1], [252, 110.4], [236, 111.6], [220, 110.4], [205, 106, 1]]);
      const fe = lighten(c, .3), feather = g(path('M0,0C-9,-10 -13,-26 -6,-46C2,-40 9,-22 0,0Z', { fill: fe, stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + path('M0,0Q-4,-22 -6,-42M-2,-14L-8,-19M-2.6,-14L3,-19.6M-3.6,-24L-9,-29M-3.6,-24L2,-29M-4.6,-33L-8.6,-37', { fill: 'none', stroke: lc, 'stroke-width': 1.1, opacity: .6 }), { transform: 'translate(258,98) rotate(28)' });
      return g(hatPart(ctx, brim, c, { shade: [6, 3, .18], lit: [5, 4, .12], edge: .5, after: ell(236, 107, 35, 7, shadowFill(.16)) }) + feather + hatPart(ctx, crown, c, { pat: it.patUrl, shade: [9, 0, .18], after: sheen([[212, 62, 215, 92, 3.4], [221, 64, 222, 88, 1.6]], .26) }) + hatPart(ctx, oval, lighten(c, .12), { shade: [6, 2, .14], sw: 2.1 })
        + hatPart(ctx, band, r2c, { shade: [7, 0, .16], sw: 1.9, edge: .5 }) + leafAt(250, 104, 150, 11) + leafAt(262, 106, 30, 11) + roseAt(256, 102, 9, r2c === '#c9374b' ? '#f3a6b4' : lighten(r2c, .5)), { transform: 'rotate(-12 236 100)' });
    } },
);

/* head-top accessories (crown, bows, halo…) were drawn on the old, taller fox cranium: move them onto the wearer's
   head, and up onto the hair when a front style makes the head taller */
for (const id of ['crown', 'flowercrown', 'bigbow', 'halo', 'horns', 'hairpin', 'tophat']) {
  const it = ITEMS.hat.find(h => h.id === id), draw = it.draw;
  it.draw = (env, x) => {
    const hair = env.st.hair && HAIR_STYLES[env.st.hair.id], lift = hair ? hair.lift : 0;
    return g(draw(env, x), { transform: `translate(0,${r1(18 + hatFit(env.st).T - hatFit({ species: 'fox' }).T - lift)})` });
  };
}

/* ---------- glasses ---------- */
const EYE_L = [152.5, 222], EYE_R = [247.5, 222];
const lensPair = fn => fn(EYE_L[0], EYE_L[1], -1) + fn(EYE_R[0], EYE_R[1], 1);
/* the frame: ink, the colour of the material over it, and a light along its upper edge */
const rimLine = (d, c, w, o = {}) => path(d, { fill: 'none', stroke: lineOf(c), 'stroke-width': w + 1.9, 'stroke-linecap': o.cap || 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': o.cap || 'round', 'stroke-linejoin': 'round' }) + (o.hi ? path(o.hi, { fill: 'none', stroke: lighten(c, o.k ?? .55), 'stroke-width': r2(Math.max(.9, w * .3)), 'stroke-linecap': 'round', opacity: .9 }) : '');
/* window light on a lens: two slanting bars, kept inside it */
const lensGlare = (ctx, d, x, y, k = 1, op = .3) => g(path(`M${r1(x - 20 * k)},${r1(y + 14 * k)}L${r1(x + 2 * k)},${r1(y - 28 * k)}h${r1(9 * k)}L${r1(x - 11 * k)},${r1(y + 26 * k)}ZM${r1(x - 6 * k)},${r1(y + 28 * k)}L${r1(x + 17 * k)},${r1(y - 22 * k)}h${r1(3.6 * k)}L${r1(x - 2 * k)},${r1(y + 30 * k)}Z`, { fill: '#fff', opacity: op }), { 'clip-path': ctx.clip(d) });
/* the arm of the glasses going back to the ear, and the hinge it starts from */
const temple = (x, y, s, c, w, dx, x1 = 55, dy = -6) => rimLine(`M${x + s * dx},${y}L${x + s * x1},${y + dy}`, c, w, { cap: 'butt' });
const rivets = (x, y, s, dx, c = '#e6e0d4') => path(disc(x + s * dx, y, 1.15) + disc(x + s * (dx - 3.6), y + .5, 1.15), { fill: c, stroke: '#4a3a34', 'stroke-width': .6 });
/* the shade the frame throws on the fur */
const glassShade = d => path(d, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 4, opacity: shadowAt(.11), style: MULTIPLY, transform: 'translate(1.4,2.8)' });
/* tortoiseshell: honey with darker blots */
function tortoise(ctx, c) { const k = 'tort-' + c.slice(1), a = lighten(mix(c, '#c07a34', .5), .06), r = rng(9); let b = ''; for (let i = 0; i < 9; i++) b += `<ellipse cx="${r1(r() * 22)}" cy="${r1(r() * 22)}" rx="${r1(2 + r() * 3.4)}" ry="${r1(1.6 + r() * 2.4)}" fill="${i % 3 ? c : darken(c, .3)}" opacity="${i % 3 ? .85 : .7}"/>`; ctx.def(k, `<pattern id="__ID__" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="${a}"/>${b}</pattern>`); return ctx.url(k); }
ITEMS.glasses.push(
  { id: 'round', name: '复古圆框', c1: '#3e2622', pat: 'none', pc: '#ffffff', tags: ['vintage', 'preppy', 'classic', 'cute'],
    draw: (env, it) => {
      const c = it.c1, { ctx } = env, bridge = `M${EYE_L[0] + 29},220Q200,209.6 ${EYE_R[0] - 29},220`;
      return glassShade(lensPair((x, y) => disc(x, y + 2, 29.5)) + bridge) + lensPair((x, y, s) => { const d = disc(x, y + 2, 29.5); return path(d, { fill: '#e4f3ff', opacity: .08 }) + lensGlare(ctx, d, x, y + 2, 1, .15) + temple(x, y - 8, s, c, 3.4, 27, 56, -5) + path(d, { fill: 'none', stroke: c, 'stroke-width': 3.6 }) + path(`M${x - 25.6},${y - 10}A29,29 0 0 1 ${x - 5},${y - 26.6}`, { fill: 'none', stroke: lighten(c, .5), 'stroke-width': 1.1, 'stroke-linecap': 'round' }) + path(`M${x + s * 26 - 3.6},${y - 13}h7.2v7.4h-7.2z`, { fill: c, stroke: lineOf(c), 'stroke-width': 1.2, 'stroke-linejoin': 'round' }); }) + rimLine(bridge, c, 2, { hi: `M190,214.4Q196,211.6 201,211.7` });
    } },
  { id: 'horn', name: '学院粗框', c1: '#3a2620', pat: 'none', pc: '#ffffff', tags: ['preppy', 'classic', 'vintage', 'office'],
    draw: (env, it) => {
      const c = it.c1, { ctx } = env, lc = lineOf(c), sh = tortoise(ctx, c), S2 = (x, y, s, k) => smooth([[x - s * 27 - s * k, y - 14 - k * .4], [x - s * 14, y - 18.6 - k], [x + s * 12, y - 19.4 - k], [x + s * 30 + s * k, y - 19 - k, 1], [x + s * 30 + s * k, y - 6], [x + s * 24 + s * k * .8, y + 14 + k * .6], [x + s * 10, y + 22 + k], [x - s * 10, y + 22 + k], [x - s * 24 - s * k * .8, y + 13 + k * .6]]);
      const br = 'M178.5,205.4Q189,198.6 200,198.6T221.5,205.4L222.6,215.4Q212,205.6 200,205.6T177.4,215.4Z';
      return glassShade(lensPair((x, y, s) => S2(x, y, s, 1.6)) + br) + lensPair((x, y, s) => temple(x, y - 14.6, s, c, 5.4, 31, 56, -4)) + path(br, { fill: sh, stroke: lc, 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
        + lensPair((x, y, s) => { const out = S2(x, y, s, 3.8), inn = S2(x, y, s, -1.4); return path(inn, { fill: '#e4f3ff', opacity: .08 }) + lensGlare(ctx, inn, x, y + 1, .84, .15) + path(out + inn, { fill: sh, 'fill-rule': 'evenodd', stroke: lc, 'stroke-width': 1.9, 'stroke-linejoin': 'round' }) + path(`M${x - 25},${y - 14}Q${x - 14},${y - 20.4} ${x + 8},${y - 21}`, { fill: 'none', stroke: '#ffe2b8', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .8 }) + rivets(x, y - 16.6, s, 30); });
    } },
  { id: 'browline', name: '眉线眼镜', c1: '#2b2228', c2: '#c9a24a', pat: 'none', pc: '#ffffff', tags: ['vintage', 'classic', 'office', 'cool'],
    draw: (env, it) => {
      const c = it.c1, m = it.c2, { ctx } = env, rim = (x, y) => `M${x - 28},${y - 14}Q${x},${y - 21} ${x + 28},${y - 14}Q${x + 28.6},${y + 24} ${x},${y + 26.6}Q${x - 28.6},${y + 24} ${x - 28},${y - 14}Z`, br = `M${EYE_L[0] + 28},208Q200,200 ${EYE_R[0] - 28},208`;
      const brow = (x, y, s) => smooth([[x - s * 29.6, y - 8, 1], [x - s * 29.4, y - 16], [x - s * 14, y - 23], [x + s * 10, y - 25], [x + s * 32.4, y - 24, 1], [x + s * 33.4, y - 14, 1], [x + s * 26, y - 12.6], [x, y - 17], [x - s * 20, y - 13]]);
      return glassShade(lensPair(rim) + br) + lensPair((x, y, s) => temple(x, y - 18, s, c, 4.4, 31, 56, -3)) + rimLine(br, m, 2.4, { hi: `M188,204Q194,201.4 200,201.2` })
        + lensPair((x, y, s) => { const d = rim(x, y); return path(d, { fill: '#e4f3ff', opacity: .08 }) + lensGlare(ctx, d, x, y + 3, .84, .15) + rimLine(d, m, 1.6, { hi: `M${x - 24},${y + 8}Q${x - 21},${y + 18} ${x - 10},${y + 22.4}` }) + hatPart(ctx, brow(x, y, s), c, { sw: 1.8, shade: [3, 2, .16], edge: .5 }) + path(`M${x - 22},${y - 18}Q${x - 6},${y - 23.4} ${x + 12},${y - 22.8}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .5 }) + rivets(x, y - 18.8, s, 28.6, m); });
    } },
  { id: 'aviator', name: '飞行员墨镜', c1: '#5a4632', c2: '#d8b45a', pat: 'none', pc: '#ffffff', tags: ['cool', 'vintage', 'summer', 'street'],
    draw: (env, it) => {
      const c = it.c1, m = it.c2, { ctx } = env, gid = ctx.def('avi-' + c.slice(1), `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${darken(c, .3)}" stop-opacity=".97"/><stop offset=".5" stop-color="${c}" stop-opacity=".86"/><stop offset="1" stop-color="${lighten(c, .34)}" stop-opacity=".62"/></linearGradient>`);
      const lens = (x, y, s) => smooth([[x - s * 28, y - 13], [x - s * 14, y - 17.4], [x + s * 10, y - 17], [x + s * 26, y - 12.6], [x + s * 29.6, y + 1], [x + s * 21, y + 18], [x + s * 5, y + 27.4], [x - s * 13, y + 23], [x - s * 25, y + 8]]);
      const top = `M${EYE_L[0] + 20},206.6Q200,197.6 ${EYE_R[0] - 20},206.6`, low = `M${EYE_L[0] + 28},215Q200,210.4 ${EYE_R[0] - 28},215`;
      return glassShade(lensPair(lens) + top) + lensPair((x, y, s) => temple(x, y - 12, s, m, 2.2, 27, 56, -4)) + rimLine(low, m, 1.8) + rimLine(top, m, 2.6, { hi: 'M186,203.4Q194,200.2 202,199.9' })
        + lensPair((x, y, s) => { const d = lens(x, y, s); return path(d, { fill: `url(#${gid})` }) + lensGlare(ctx, d, x - 3, y + 2, .92, .26) + g(path(`M${x - 34},${y - 20}H${x + 34}V${y - 8}Q${x},${y - 13} ${x - 34},${y - 6}Z`, { fill: '#1a120c', opacity: .28 }), { 'clip-path': ctx.clip(d) }) + rimLine(d, m, 2, { hi: `M${x - 23},${y - 14}Q${x - 6},${y - 17.6} ${x + 10},${y - 16.6}` }); });
    } },
  { id: 'sunnies', name: '方框墨镜', c1: '#1e1a22', pat: 'none', pc: '#ffffff', tags: ['cool', 'street', 'summer', 'vintage'],
    draw: (env, it) => {
      const c = it.c1, lc = lineOf(c), { ctx } = env, F = (x, y, s, k) => smooth([[x - s * 27 - s * k, y - 13 - k * .5], [x - s * 10, y - 17.4 - k], [x + s * 14, y - 18.6 - k], [x + s * 32 + s * k, y - 19 - k * .8, 1], [x + s * 31 + s * k * .9, y - 8], [x + s * 25 + s * k * .8, y + 13], [x + s * 13, y + 21.6 + k], [x - s * 9, y + 21 + k], [x - s * 23 - s * k * .7, y + 12]]);
      const gid = ctx.def('sun-lens', '<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#17141f"/><stop offset="1" stop-color="#4d4762"/></linearGradient>'), br = 'M180,205Q190,200 200,200T220,205L221.6,213.6Q211,206 200,206T178.4,213.6Z';
      return glassShade(lensPair((x, y, s) => F(x, y, s, 2)) + br) + lensPair((x, y, s) => temple(x, y - 14.6, s, c, 5.6, 32, 57, -4)) + path(br, { fill: c, stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' })
        + lensPair((x, y, s) => { const out = F(x, y, s, 3.4), inn = F(x, y, s, -1); return path(out, { fill: c, stroke: lc, 'stroke-width': 1.9, 'stroke-linejoin': 'round' }) + path(inn, { fill: `url(#${gid})` }) + lensGlare(ctx, inn, x - 2, y + 1, .92, .3) + path(`M${x - 26},${y - 14.6}Q${x - 8},${y - 20.6} ${x + 18},${y - 21}`, { fill: 'none', stroke: lighten(c, .6), 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .85 }) + rivets(x, y - 16, s, 31.6); });
    } },
  { id: 'heart', name: '爱心墨镜', c1: '#ff4f8b', pat: 'none', pc: '#ffffff', tags: ['cute', 'party', 'summer', 'sweet'],
    draw: (env, it) => {
      const c = it.c1, { ctx } = env, gid = ctx.def('hl-' + c.slice(1), `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${darken(c, .1)}" stop-opacity=".92"/><stop offset="1" stop-color="${lighten(c, .6)}" stop-opacity=".78"/></linearGradient>`), br = `M${EYE_L[0] + 24},209Q200,200.6 ${EYE_R[0] - 24},209`;
      return glassShade(lensPair((x, y) => heartD(x, y + 4, 29)) + br) + lensPair((x, y, s) => temple(x, y - 9, s, c, 3.6, 26, 56, -5)) + rimLine(br, c, 3.4, { hi: 'M186,205Q193,202.6 200,202.4' })
        + lensPair((x, y) => { const d = heartD(x, y + 4, 28.6); return path(d, { fill: `url(#${gid})` }) + lensGlare(ctx, d, x - 1, y, .96, .3) + rimLine(d, c, 3.8) + path(`M${x - 27.4},${y - 8}Q${x - 25.6},${y - 18.6} ${x - 14.6},${y - 19.2}M${x + 8.6},${y - 16.8}Q${x + 13},${y - 19.8} ${x + 18},${y - 18.8}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: .8 }); });
    } },
  { id: 'star', name: '星星派对镜', c1: '#ffcf3a', pat: 'none', pc: '#ffffff', tags: ['party', 'fantasy', 'cute'],
    draw: (env, it) => {
      const c = it.c1, { ctx } = env, br = `M${EYE_L[0] + 27},211Q200,203.4 ${EYE_R[0] - 27},211`, gid = ctx.def('st-' + c.slice(1), `<linearGradient id="__ID__" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".62"/><stop offset=".5" stop-color="#ffb4d8" stop-opacity=".5"/><stop offset="1" stop-color="#a9d8ff" stop-opacity=".55"/></linearGradient>`);
      return glassShade(lensPair((x, y) => starD(x, y + 2, 33, .64)) + br) + lensPair((x, y, s) => temple(x, y - 6, s, c, 3.4, 30, 56, -7)) + rimLine(br, c, 3.2, { hi: 'M187,207.4Q194,205.4 200,205.2' })
        + lensPair((x, y) => { const d = starD(x, y + 2, 33, .64); return path(d, { fill: `url(#${gid})` }) + lensGlare(ctx, d, x, y + 2, .86, .3) + rimLine(d, c, 4, { hi: `M${x - 6},${y - 14}L${x - 1},${y - 27}M${x - 27},${y - 8}L${x - 12},${y - 10}` }) + glitter([[x - 20, y + 20, 3.4], [x + 24, y - 14, 3]], '#fff', 1); });
    } },
  { id: 'monocle', name: '绅士单片镜', c1: '#c9a24a', pat: 'none', pc: '#ffffff', tags: ['classic', 'vintage', 'elegant'],
    draw: (env, it) => {
      const c = it.c1, { ctx } = env, x = EYE_R[0], y = EYE_R[1] + 2, d = disc(x, y, 27), ch = `M${x + 18},${y + 22}C${x + 34},${y + 48} ${x + 30},${y + 84} ${x + 10},${y + 108}`; let kn = ''; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; kn += `M${r1(x + Math.cos(a) * 27.8)},${r1(y + Math.sin(a) * 27.8)}L${r1(x + Math.cos(a) * 29.6)},${r1(y + Math.sin(a) * 29.6)}`; }
      return glassShade(d) + path(ch, { fill: 'none', stroke: lineOf(c), 'stroke-width': 3, 'stroke-linecap': 'round' }) + path(ch, { fill: 'none', stroke: c, 'stroke-width': 1.7, 'stroke-dasharray': '3 1.7' }) + path(d, { fill: '#e4f3ff', opacity: .2 }) + lensGlare(ctx, d, x, y, .96, .28) + rimLine(d, c, 3.6, { hi: `M${x - 22},${y - 15}A27,27 0 0 1 ${x + 2},${y - 27}` }) + evenLine(kn, lineOf(c), .8, { opacity: .6 }) + circ(x + 18.6, y + 21.4, 2.6, { fill: c, stroke: lineOf(c), 'stroke-width': 1.2 });
    } },
);

/* ---------- face stickers ---------- */
/* a die-cut sticker: a white border round it, its edge lifting a little off the fur */
const sticker = (d, c, x, y, o = {}) => path(d, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 6, 'stroke-linejoin': 'round', opacity: shadowAt(.14), style: MULTIPLY, transform: 'translate(1,1.8)' }) + path(d, { fill: '#fffdf8', stroke: '#fffdf8', 'stroke-width': 5, 'stroke-linejoin': 'round' }) + path(d, { fill: c, stroke: darken(c, .18), 'stroke-width': .9, 'stroke-linejoin': 'round' }) + path(`M${x - 3.6},${y - .6}Q${x - 3.4},${y - 3.6} ${x - .8},${y - 4}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: .85 }) + (o.on || '');
ITEMS.face.push(
  { id: 'freckles', name: '小雀斑', c1: '#b5653a', pat: 'none', pc: '#ffffff', tags: ['cute', 'nature', 'casual'],
    draw: (env, it) => path([[127, 262, 1.8], [135, 267.6, 2.1], [143.6, 262, 1.7], [134, 256.4, 1.6], [142, 270, 1.3], [272.6, 262, 1.8], [264.6, 267.6, 2.1], [256, 261.6, 1.7], [265.6, 256.4, 1.6], [257.6, 270, 1.3]].map(([x, y, r]) => disc(x, y, r)).join(''), { fill: it.c1, opacity: .72 }) },
  { id: 'bandaid', name: '创可贴', c1: '#f3c9a6', pat: 'none', pc: '#ffffff', tags: ['cute', 'street', 'sporty'],
    draw: (env, it) => { const c = it.c1, l = lineOf(c), d = 'M-11,-6.4H11Q17,-6.4 17,0T11,6.4H-11Q-17,6.4 -17,0T-11,-6.4Z'; return g(path(d, shadowFill(.14, { transform: 'translate(.8,1.8)' })) + path(d, { fill: c, stroke: l, 'stroke-width': 1.7 }) + path('M-5.8,-5.4H5.8V5.4H-5.8Z', { fill: lighten(c, .42), stroke: darken(c, .24), 'stroke-width': .8 }) + path([-12.6, -9, 9, 12.6].flatMap(x => [-2.6, 1.8].map(y => disc(x, y, .8))).join(''), { fill: darken(c, .34) }) + path('M-13,-3.6Q-9,-5 -7,-4.8', { fill: 'none', stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: .8 }) + path(heartD(0, .4, 3), { fill: '#f0788f' }), { transform: 'translate(266,268) rotate(-24)' }); } },
  { id: 'starsticker', name: '星星贴纸', c1: '#ffcf3a', pat: 'none', pc: '#ffffff', tags: ['cute', 'party', 'fantasy'],
    draw: (env, it) => sticker(starD(136, 268, 7.4, .5), it.c1, 136, 268) + sticker(starD(120.6, 254.6, 4, .5), lighten(it.c1, .3), 120.6, 256) },
  { id: 'heartsticker', name: '爱心贴纸', c1: '#ff4f8b', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'party'],
    draw: (env, it) => sticker(heartD(265, 268, 6.6), it.c1, 264, 268) + sticker(heartD(280, 256, 3.6), lighten(it.c1, .34), 279.6, 257.4) },
  { id: 'mustache', name: '绅士小胡子', c1: '#3a2a26', pat: 'none', pc: '#ffffff', tags: ['classic', 'vintage', 'party'],
    draw: (env, it) => { const c = it.c1, d = 'M200,254C192,246.4 178,246 171,254C167,260 159.6,261 155,252.6C156.6,266.6 176,270 186.4,261.6C192,257.4 196,257 200,259.6C204,257 208,257.4 213.6,261.6C224,270 243.4,266.6 245,252.6C240.4,261 233,260 229,254C222,246 208,246.4 200,254Z'; return g(path(d, shadowFill(.13, { transform: 'translate(.8,2.2)' })) + hatPart(env.ctx, d, c, { sw: 1.7, shade: [2, 2, .16], after: ln('M196,255Q186,250 176,254M194,258Q184,256 174,261M204,255Q214,250 224,254M206,258Q216,256 226,261M166,261Q162,261 159,258M234,261Q238,261 241,258', lighten(c, .3), 1.2, { opacity: .8 }) }), { transform: 'translate(0,5)' }); } },
  { id: 'mole', name: '泪痣', c1: '#4a3036', pat: 'none', pc: '#ffffff', tags: ['elegant', 'cool'],
    draw: (env, it) => circ(268, 258, 2.3, { fill: it.c1 }) + circ(267.3, 257.3, .7, { fill: '#fff', opacity: .5 }) },
  { id: 'glitter', name: '闪闪眼妆', c1: '#ffffff', pat: 'none', pc: '#ffffff', tags: ['party', 'fantasy', 'elegant'],
    draw: (env, it) => { const P = both(s => glitter([[200 + s * 82, 203, 5.4], [200 + s * 87, 222, 3.4], [200 + s * 72, 189, 2.8], [200 + s * 90, 211, 2.2], [200 + s * 62, 184, 2]], it.c1, 1)); return path([-1, 1].map(s => [[80, 212, 1.3], [84, 230, 1.2], [76, 195, 1.1], [66, 190, 1], [92, 218, 1], [79, 236, .9]].map(([d, y, r]) => disc(200 + s * d, y, r)).join('')).join(''), { fill: '#ffb6dc' }) + g(P, { stroke: '#f49ac4', 'stroke-width': .9, 'stroke-linejoin': 'round' }); } },
);
