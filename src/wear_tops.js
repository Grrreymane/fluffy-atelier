/* ===== wear_tops.js — tops ===== */
/* the V of a knitted neck: a ribbed band with stripes running round in it. v: the point of the V */
function vBand(ctx, K, v, col, stripes = [], o = {}) {
  const n = K.neck, w = o.w ?? 10.4, lc = lineOf(col), c = shadeOf(col, .05), out = n + 5 + w * .82;
  const e = t => [[0, v + w * 1.12 * t, 1], [lerp(n + 5, out, t), lerp(291, shoulderY(K, out), t), 1]], d = bandD(e(0), e(1));
  let ribs = ''; for (let t = .05; t < .98; t += .075) { const a = e(0), b = e(1), P = q => [lerp(q[0][0], q[1][0], t), lerp(q[0][1], q[1][1], t)], p = P(a), q = P(b); ribs += [-1, 1].map(s => `M${X_(s, p[0])},${r1(p[1])}L${X_(s, q[0] + .6)},${r1(q[1] + .4)}`).join(''); }
  const line = (t, c2, sw) => path(acrossD(e(t)), { fill: 'none', stroke: c2, 'stroke-width': sw, 'stroke-linejoin': 'miter' });
  return path(d, shadowFill(.15, { transform: 'translate(1,2.6)' })) + paint(ctx, d, c, { shade: false, sw: 2.3, noMask: true, extra: evenLine(ribs, lc, .95, { opacity: .3 }) + stripes.map(([t, c2, sw]) => line(t, c2, sw)).join('') });
}
/* a bow of ribbon: two loops with the dark of their inside, the knot, and two tails cut on the slant */
function ribbonBow(ctx, x, y, k, col, o = {}) {
  const lc = lineOf(col), P = (pts, s) => smooth(pts.map(([a, b, c]) => [x + s * a * k, y + b * k, c])), sw = o.sw ?? 2.1, tl = o.tail ?? 1;
  const tail = s => paint(ctx, P([[2, 5, 1], [7, 19 * tl], [11.4, 34 * tl, 1], [30.6, 21.4 * tl, 1], [22, 12.6]], s), shadeOf(col, .07), { sw, shade: false, edge: .4, noMask: true, extra: path(P([[4, 6], [15, 17 * tl], [22, 30 * tl], [30, 14]], s), shadowFill(.12)) });
  const loop = s => paint(ctx, P([[4.4, -5, 1], [13, -9.4], [26, -10.8], [31, -7.6], [30, 3.4], [26.4, 14.6], [18.4, 15.6], [4.4, 7.4, 1]], s), col, { sw, shade: false, edge: .7, noMask: true, pat: o.pat,
    extra: path(P([[4.4, 6, 1], [16, 9.4], [30, 6], [27, 17], [15, 17]], s), shadowFill(.12)) }) + path(P([[4.6, .6, 1], [10.4, -2.9], [16.6, -1.7], [16.8, 1.5], [11, 2.9]], s), { fill: mix(col, lc, .3) })
    + ln(`M${r1(x + s * 5 * k)},${r1(y - 3.4 * k)}Q${r1(x + s * 11 * k)},${r1(y - 7 * k)} ${r1(x + s * 18 * k)},${r1(y - 7.4 * k)}M${r1(x + s * 5 * k)},${r1(y + 5 * k)}Q${r1(x + s * 12 * k)},${r1(y + 9 * k)} ${r1(x + s * 19 * k)},${r1(y + 11 * k)}`, lc, 1.25, { opacity: .55 });
  return (o.noTail ? '' : both(tail)) + both(loop) + paint(ctx, P([[-4.6, -6, 1], [0, -7], [4.6, -6, 1], [5.2, .6], [4.4, 8, 1], [0, 8.8], [-4.4, 8, 1], [-5.2, .6]], 1), col, { sw, shade: false, edge: .8, noMask: true, extra: path(`M${r1(x + 1.4 * k)},${r1(y - 8 * k)}h${8 * k}v${18 * k}h${-7 * k}z`, shadowFill(.13)) });
}
/* a white T-shirt showing in an open collar */
const innerTee = (K, v) => { const d = sideD([[0, 303, 1], [-9, 301.6], [-K.neck - 1, 294, 1], [-K.neck - 2, 304, 1], [0, v + 5, 1], [K.neck + 2, 304, 1], [K.neck + 1, 294, 1], [9, 301.6]], 1); return path(d, { fill: '#fdf8ef', stroke: lineOf('#fdf8ef'), 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + ln(`M${CX - 12},${304.6}Q${CX},${309} ${CX + 12},304.6`, lineOf('#fdf8ef'), 1, { opacity: .4 }); };
/* the seam that sits just in front of the shoulder line, with its stitches */
const yokeSeam = (K, lc, th) => both(s => ln(`M${X_(s, K.neck + 13)},${r1(shoulderY(K, K.neck + 13) + 5.6)}Q${X_(s, K.sh - 14)},${r1(308)} ${X_(s, K.sh - 1)},315.4`, lc, 1.2, { opacity: .55, pen: false }) + (th ? stitch(`M${X_(s, K.neck + 13)},${r1(shoulderY(K, K.neck + 13) + 8)}Q${X_(s, K.sh - 14)},310.6 ${X_(s, K.sh - 1)},317.8`, th, .9) : ''));
/* a stitched hem line running along inside the lower edge */
const hemStitch = (hw, y, drop, lc, op = .45) => path(acrossD([[0, y + drop], [hw * .56, y + drop * .72], [hw, y]]), { fill: 'none', stroke: lc, 'stroke-width': 1.05, opacity: op });
/* the little pleats a tucked-in shirt makes over the waistband, and the shade it throws there */
const tuckPleats = (K, lc) => !K.tucked ? '' : gathers([[-K.wa * .82, 1, 3], [-K.wa * .5, .7, 1.6], [-K.wa * .24, .5, 1], [K.wa * .3, .6, -1], [K.wa * .56, 1, -2.4], [K.wa * .86, .8, -3]], K.waistY + 2, 14, lc, .5) + path(`M${CX - 90},${K.waistY - 6}Q${CX},${K.waistY + 2} ${CX + 90},${K.waistY - 7}V${K.waistY + 10}H${CX - 90}Z`, shadowFill(.09));

ITEMS.top.push(
  { id: 'tee', name: '基础T恤', c1: '#f8f1e6', pat: 'none', pc: '#ff6f91', tags: ['casual', 'street', 'summer', 'sporty'],
    sleeve: { len: .3, ease: 6.5, flare: 3, fold: 6.4 },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 445;
      return garment(env, it, topRight(K, { neck: 'crew', hem, ease: 5, boxy: true, flare: 2.4, drop: 6 }), { shade: false,
        extra: bodyShade(K, hem, { a: K.ch + 6 }) + crease(CX - 27, 398, CX + 15, 360, 8.6, 2.4, .09) + crease(CX + 30, 404, CX - 28, 425, 10.5, -3.4, .08) + hemStitch(K.ch + 14, hem - 5.4, 6, lc, .34) + crewBand(ctx, K, it.c1) });
    } },

  { id: 'ocbd', name: '牛津纺衬衫', c1: '#fbf8f1', pat: 'none', pc: '#a9c8ec', tuck: true, tags: ['preppy', 'classic', 'vintage', 'office'],
    sleeve: { len: .97, ease: 3.5, cuff: 'band' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 472;
      return garment(env, it, topRight(K, { neck: 'collar', hem, tail: 12 }), { shade: false,
        extra: bodyShade(K, hem) + crease(CX + K.ch - 6, 384, CX + 12, 410, 5, -2, .08) + crease(CX - K.ch + 4, 378, CX - 14, 404, 4.4, 2, .06) + yokeSeam(K, lc) + buttonBand(306, hem + 6, it.c1) + btns(spaced(320, 446, 5, CX + .7), lighten(it.c1, .5), 2.3)
          + patch(ctx, CX + 13.5, 336, 21, 24.5, it.c1, { point: true, pat: it.patUrl, sw: 1.7 }) + tuckPleats(K, lc) })
        + shirtCollar(ctx, K, it.c1, { buttonDown: true, point: true, pat: it.patUrl });
    } },

  { id: 'flannel', name: '法兰绒格子衬衫', c1: '#b8322a', pat: 'plaid', pc: '#26222e', tags: ['workwear', 'vintage', 'casual', 'autumn'],
    sleeve: { len: .96, ease: 5, cuff: 'band' },
    draw: (env, it) => {
      const { K, ctx } = env, hem = 480, w = Math.min(27, K.ch - 16), x = Math.max(10 + w / 2, K.ch - 22);
      const pk = s => patch(ctx, CX + s * x - w / 2 + (s > 0 ? 1.2 : 0), 338, w, 28, it.c1, { flap: 'point', pat: it.patUrl, btn: '#efe3cf', sw: 1.9 });
      return garment(env, it, topRight(K, { neck: 'open', vDepth: 313, hem, ease: 5, tail: 15 }), { shade: false, behind: innerTee(K, 313),
        extra: bodyShade(K, hem, { a: K.ch + 6 }) + crease(CX + 34, 428, CX + 10, 452, 6, -2, .08) + crease(CX - 36, 408, CX - 13, 436, 5, 2, .06) + buttonBand(316, hem + 6, it.c1) + btns(spaced(328, 462, 5, CX + .7), '#efe3cf', 2.5) + both(pk) })
        + openCollar(ctx, K, it.c1, { pat: it.patUrl, t: 1.4 });
    } },

  { id: 'chambray', name: '丹宁工装衬衫', c1: '#7fa3c9', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'casual', 'summer'],
    sleeve: { len: .38, ease: 6, roll: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 466, st = lighten(it.c1, .42), w = Math.min(28.8, K.ch - 14.4), x = Math.max(9.6 + w / 2, K.ch - 21.5);
      const pk = s => patch(ctx, CX + s * x - w / 2 + (s > 0 ? 1.4 : 0), 334, w, 32, it.c1, { flap: 'point', fh: 10.6, pat: it.patUrl, btn: '#f4ead6', br: 2.8, sw: 2, stitch: st }) + ln(`M${r1(CX + s * x + w * .16)},349V365`, lc, 1.1, { opacity: .5, pen: false });
      return garment(env, it, topRight(K, { neck: 'open', vDepth: 312, hem, ease: 6, boxy: true, flare: 4, drop: 7 }), { shade: false, behind: innerTee(K, 312),
        extra: bodyShade(K, hem, { a: K.ch + 7, k: 1.1 }) + crease(CX + 28, 420, CX + 10, 436, 5, -1, .08) + yokeSeam(K, lc, st) + buttonBand(315, hem + 9, it.c1, { w0: 4.4, w1: 7 }) + btns(spaced(325, 447, 5, CX + 1.3), '#f4ead6', 2.9) + both(pk)
          + path(acrossD([[0, hem + 3.4], [K.ch * .6, hem + 1.4], [K.ch + 12, hem - 3.6]]), { fill: 'none', stroke: st, 'stroke-width': 1, 'stroke-dasharray': '3.2 2.6', 'stroke-linecap': 'round' }) })
        + openCollar(ctx, K, it.c1, { pat: it.patUrl, stitch: st });
    } },

  { id: 'henley', name: '亨利衫', c1: '#efe5d2', pat: 'none', pc: '#bfae8f', tags: ['workwear', 'casual', 'vintage', 'autumn'],
    sleeve: { len: .96, ease: 4, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 466;
      // the button tab: a strip of the same knit, boxed in with stitches at the end
      const tab = `M${CX - 5.4},305V349.6Q${CX - 5.2},352.4 ${CX - 2.6},352.6H${CX + 3.6}Q${CX + 6},352.4 ${CX + 6.2},349.6V305Z`;
      return garment(env, it, topRight(K, { neck: 'crew', hem, ease: 4.4, neckDrop: 1 }), { shade: false,
        extra: bodyShade(K, hem) + crease(CX - 26, 412, CX + 14, 380, 7, 2, .08) + crease(CX + 30, 420, CX - 22, 438, 8, -3, .07) + crewBand(ctx, K, it.c1, { rib: true, w: 7.4, dy: 1 })
          + path(tab, shadowFill(.12, { transform: 'translate(1,2)' })) + path(tab, { fill: lighten(it.c1, .25), stroke: lc, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + ln(`M${CX - 5},344.4H${CX + 6}`, lc, 1, { opacity: .45, pen: false }) + btns(spaced(312, 338, 3, CX + .4), '#d9c8a6', 2.3) + hemStitch(K.hi + 6, hem - 6, 5, lc) + hemStitch(K.hi + 6, hem - 3.6, 5, lc, .28) });
    } },

  { id: 'polo', name: '网球Polo衫', c1: '#2f6f4e', c2: '#ffffff', pat: 'none', pc: '#ffffff', tuck: false, tags: ['preppy', 'sporty', 'summer', 'classic'],
    sleeve: { len: .29, ease: 4, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 462, hw = hipCover(K, hem) + 1;
      const vent = both(s => path(`M${X_(s, hw + 4)},${hem - 13}Q${X_(s, hw - 5)},${hem - 6} ${X_(s, hw - 6.4)},${hem + 5}L${X_(s, hw + 4)},${hem + 5}Z`, shadowFill(.16)) + ln(`M${X_(s, hw - 1)},${hem - 13}Q${X_(s, hw - 5)},${hem - 6} ${X_(s, hw - 6)},${hem + 4}`, lc, 1.5, { opacity: .8 }));
      return garment(env, it, topRight(K, { neck: 'open', vDepth: 318, hem }), { shade: false,
        extra: bodyShade(K, hem) + crease(CX - 25, 408, CX + 13, 374, 7.4, 2, .08) + crease(CX + 30, 420, CX - 22, 436, 8, -3, .07) + buttonBand(320, 350, it.c1, { w0: 4.6, w1: 5.4 }) + ln(`M${CX - 4.6},350H${CX + 5.4}`, lc, 1.5, { opacity: .7, pen: false }) + btns([[CX + .4, 327.6], [CX + .4, 341.6]], lighten(it.c2, .2), 2.2)
          + pawMark(CX - K.ch + 15, 344, 3.1, it.c2) + vent + hemStitch(K.hi + 6, hem - 5, 5, lc) })
        + openCollar(ctx, K, it.c1, { v: 318 }) + both(s => path(sideD([[K.neck + 14, 299], [K.neck + 9.6, 318.6, 1], [K.neck - .6, 311.4]], s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 1.5, 'stroke-linejoin': 'round', opacity: .92 }));
    } },

  { id: 'cricket', name: '板球毛衣', c1: '#f4eedf', c2: '#23396b', pat: 'none', pc: '#c9bfa6', tags: ['preppy', 'classic', 'vintage', 'winter'],
    sleeve: { len: .96, ease: 5, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, v = 346, red = '#a23b4a', y1 = 462;
      const c = [cable(CX, v + 17, y1, 5.2, it.c1), cable(CX - 23, 322, y1, 5.2, it.c1), cable(CX + 23, 322, y1, 5.2, it.c1)]; if (K.ch > 42) c.push(cable(CX - 45, 330, y1, 5.2, it.c1), cable(CX + 45, 330, y1, 5.2, it.c1));
      const bar = (y, col, w) => path(bandD([[0, y + 4], [K.hi * .55, y + 2.8], [K.hi + 14, y - 1]], [[0, y + 4 + w], [K.hi * .55, y + 2.8 + w], [K.hi + 14, y - 1 + w]]), { fill: col });
      return knitTop(env, it, { neck: 'v', vDepth: v, hem: 473, rib: 15, ease: 5, extra: c.join(''), ribUnder: bar(460.6, it.c2, 3.6) + bar(466.6, red, 2.6) })
        + vBand(ctx, K, v, it.c1, [[.32, it.c2, 2.8], [.66, red, 2.1]]);
    },
    sleeveDeco: (ctx, sl, P, arm, K, G) => { const bar = (a, b, c) => path(sleeveBand(G.across(-b, 3), G.across(-a, 3)), { fill: c }), len = P.body - 40; return (len > 24 ? cableOn(alongSleeve(G, 5, 22), len, P.col) : '') + bar(6, 9.4, sl.c2) + bar(11.6, 13.8, '#a23b4a'); } },

  { id: 'turtle', name: '高领毛衣', c1: '#2e2b36', pat: 'none', pc: '#55505f', tags: ['classic', 'cool', 'winter', 'elegant'],
    sleeve: { len: .96, ease: 4.6, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1);
      return knitTop(env, it, { neck: 'turtle', hem: 469, rib: 13, ease: 4.6, extra: ribBody(K, 296, 462, lc) + crease(CX - 28, 410, CX + 14, 374, 8, 2, .1) }) + rollNeck(ctx, K, it.c1, { pat: it.patUrl });
    } },

  { id: 'hoodie', name: '连帽卫衣', c1: '#f4a6c0', c2: '#fff4f8', pat: 'none', pc: '#ffffff', tags: ['street', 'casual', 'sporty', 'cute'],
    sleeve: { len: .96, ease: 6, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), n = K.neck, y0 = 411, y1 = 456, w0 = 27, w1 = 41;
      // the pouch: a wide pocket with slanting hand openings
      const pouch = `M${CX - w0},${y0}Q${CX},${y0 + 2.4} ${CX + w0},${y0}Q${CX + w0 + 6},${y0 + 14} ${CX + w1},${y1 - 17}L${CX + w1 + 1},${y1 + 1}Q${CX},${y1 + 7} ${CX - w1 - 1},${y1 + 1}L${CX - w1},${y1 - 17}Q${CX - w0 - 6},${y0 + 14} ${CX - w0},${y0}Z`;
      const mouth = both(s => ln(`M${X_(s, w0 - 3.4)},${y0 + 2}Q${X_(s, w0 + 3)},${y0 + 15} ${X_(s, w1 - 3.2)},${y1 - 15}`, lc, 1.05, { opacity: .5, pen: false }) + path(`M${X_(s, w0)},${y0}Q${X_(s, w0 + 6)},${y0 + 14} ${X_(s, w1)},${y1 - 17}L${X_(s, w1 + 9)},${y1 - 22}Q${X_(s, w0 + 14)},${y0 + 8} ${X_(s, w0 + 5)},${y0 - 3}Z`, shadowFill(.14)));
      return {
        hood: hoodBack(ctx, K, it.c1),
        main: knitTop(env, it, { neck: 'crew', neckDrop: 9, hem: 480, rib: 15, ease: 6, extra: crease(CX - 26, 392, CX + 10, 362, 7, 2, .08) + mouth + paint(ctx, pouch, it.c1, { pat: it.patUrl, sw: 2, shade: false, edge: .4, noMask: true, extra: hemStitch(w0, y0 + 3.4, 2, lc, .5) + path(`M${CX + 12},${y0 - 3}H${CX + 60}V${y1 + 9}H${CX + 6}Q${CX + 24},${y1 - 14} ${CX + 12},${y0 - 3}Z`, shadowFill(.06)) }) }) + hoodFront(ctx, K, it.c1, it.c2),
      };
    } },

  { id: 'sailor', name: '水手服', c1: '#ffffff', c2: '#22345e', pat: 'none', pc: '#9fb7e8', tags: ['cute', 'preppy', 'summer', 'sweet'],
    sleeve: { len: .3, ease: 5, flare: 1.5, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 452;
      return garment(env, it, topRight(K, { neck: 'v', vDepth: 352, hem, ease: 5 }), { shade: false, extra: bodyShade(K, hem, { a: K.ch + 6 }) + crease(CX - 26, 416, CX + 6, 390, 7, 2, .08) + crease(CX + 30, 412, CX - 14, 432, 8, -3, .07) + hemStitch(K.hi + 6, hem - 6, 5, it.c2, .85) }) + sailorCollar(ctx, K, it.c2, it.c1);
    },
    sleeveDeco: (ctx, sl, P, arm, K, G) => '' },
  { id: 'blouse', name: '泡泡袖衬衫', c1: '#fbf8f2', c2: '#c8303f', pat: 'none', pc: '#ffd1dc', tuck: true, tags: ['sweet', 'cute', 'elegant', 'vintage'],
    sleeve: { len: .27, ease: 3, puff: true, cuff: 'band' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 466;
      return garment(env, it, topRight(K, { neck: 'collar', hem, ease: 4 }), { shade: false, extra: bodyShade(K, hem) + yokeSeam(K, lc) + buttonBand(312, hem + 6, it.c1, { w0: 5.6, w1: 6 }) + btns([[CX + .2, 352], [CX + .2, 376], [CX + .2, 400], [CX + .2, 432], [CX + .2, 456]], lighten(it.c1, .5), 2.5)
          + gathers([[-26, 1, -1.6], [-20, .8, -1], [-14, .6, -.6], [15, .6, .6], [21, .8, 1], [27, 1, 1.6]], 340, -18, lc, .3) + tuckPleats(K, lc) })
        + shirtCollar(ctx, K, it.c1, { pat: it.patUrl }) + ribbonBow(ctx, CX, 318, .98, it.c2);
    } },

  { id: 'cami', name: '吊带背心', c1: '#ffd3e2', pat: 'none', pc: '#ffffff', tags: ['summer', 'sweet', 'elegant', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), a = K.ch + 3.4, hem = 456, sx = Math.min(27, K.ch - 11);
      const edge = [[0, 336.4, 1], [sx * .46, 328.6], [sx, 326.4, 1], [a * .86, 334], [a, 345.4, 1]];
      const full = topRight(K, { neck: 'crew', hem, ease: 3 }).map(([x, y, c]) => [x - CX, y, c]).filter(q => q[1] > 360), R = [...edge, [a + .4, 356], ...full].map(([d, y, c]) => [CX + d, y, c]);
      // lace sewn along the top edge: little scallops with a hole in each
      const T = edge.map(([d, y]) => [d, y]), sam = []; for (let i = 0; i < T.length - 1; i++) { const l = Math.hypot(T[i + 1][0] - T[i][0], T[i + 1][1] - T[i][1]), n = Math.max(1, Math.round(l / 6.4)); for (let k = 0; k < n; k++) sam.push([lerp(T[i][0], T[i + 1][0], (k + .5) / n), lerp(T[i][1], T[i + 1][1], (k + .5) / n)]); }
      const lace = both(s => path(sam.map(([d, y]) => disc(CX + s * d, y + 2.4, 3.5)).join(''), { fill: '#fffdfb', stroke: lc, 'stroke-width': .9, 'stroke-opacity': .55 }) + path(sam.map(([d, y]) => disc(CX + s * d, y + 3.2, .9)).join(''), { fill: shadeOf(it.c1, .12) }));
      const strap = both(s => { const d = `M${X_(s, sx - 1)},328C${X_(s, sx + 1)},318 ${X_(s, K.neck + 11)},308 ${X_(s, K.neck + 9)},297`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 4.4, 'stroke-linecap': 'butt' }) + path(d, { fill: 'none', stroke: it.c1, 'stroke-width': 2 }); });
      return strap + garment(env, it, R, { shade: false, extra: lace + bodyShade(K, hem, { a: K.ch + 4 }) + crease(CX - 24, 408, CX + 12, 378, 7, 2, .08) + crease(CX + 28, 418, CX - 20, 436, 8, -3, .07) + hemStitch(K.hi + 6, hem - 5, 5, lc, .4) }) + ribbonBow(ctx, CX, 340.6, .24, it.pc === '#ffffff' ? darken(it.c1, .12) : it.pc, { sw: 1.4 });
    } },

  { id: 'raglan', name: '棒球T恤', c1: '#fdfbf6', c2: '#23396b', pat: 'none', pc: '#ffffff', tags: ['sporty', 'casual', 'street', 'vintage'],
    noSeam: true, sleeve: { len: .62, ease: 4.4, color: 'c2', cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, c2 = it.c2, lc = lineOf(it.c1), hem = 465, out = K.neck + 11.6;
      // raglan sleeves run up to the neck: everything above the slanting seam belongs to them (clipped to the body by garment())
      const seam = s => `M${X_(s, out - 5)},${r1(shoulderY(K, out) - 6)}Q${X_(s, lerp(out, K.ch + 4, .42))},318 ${X_(s, K.ch + 5.4)},351`;
      const rag = s => path(`${seam(s)}L${X_(s, K.sh + 40)},351V280H${X_(s, out - 5)}Z`, { fill: c2 }) + path(seam(s), shadowFill(.0)) + path(seam(s), { fill: 'none', stroke: lineOf(c2), 'stroke-width': 2, 'stroke-linecap': 'round' }) + stitch(`M${X_(s, out - 8)},${r1(shoulderY(K, out) - 3)}Q${X_(s, lerp(out, K.ch + 4, .42) - 3.4)},320 ${X_(s, K.ch + 1.6)},352`, lc, .9, { opacity: .4 });
      return garment(env, it, topRight(K, { neck: 'crew', hem, ease: 4.4 }), { shade: false, extra: bodyShade(K, hem) + crease(CX - 26, 408, CX + 13, 374, 7.6, 2, .08) + crease(CX + 30, 418, CX - 24, 437, 9, -3, .07) + both(rag) + hemStitch(K.hi + 6, hem - 5.4, 5, lc) + crewBand(ctx, K, it.c1, { rib: true, col: c2, w: 7.6, op: 1, sw: 1.9 }) });
    } },
  { id: 'aloha', name: '夏威夷衬衫', c1: '#2f8f8a', pat: 'flower', pc: '#fff1c2', tags: ['summer', 'casual', 'vintage', 'street'],
    sleeve: { len: .3, ease: 6.5, flare: 2, fold: 6 },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 462, n = K.neck, v = 344;
      // a camp collar lies open and flat: collar and lapel in one, with a notch between them
      const C = [[.4, v, 1], [n - 5, 303], [n + 1.4, 284.6, 1], [n + 8, 287.6], [n + 17, 300, 1], [n + 14.6, 314.6, 1], [n + 7.4, 311, 1], [n + 10.6, 321.6, 1], [n - 1, 334], [.4, v + 2.4, 1]];
      const wing = s => { const d = sideD(C, s); return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.3, edge: .85, noMask: true, extra: ln(`M${X_(s, n + 7.4)},311L${X_(s, n - 3)},304.4`, lc, 1.5, { opacity: .75, pen: false }) }); };
      return garment(env, it, topRight(K, { neck: 'open', vDepth: v, hem, ease: 6.5, boxy: true, flare: 3.4 }), { shade: false,
        extra: bodyShade(K, hem, { a: K.ch + 7, k: 1.15 }) + crease(CX - 30, 412, CX - 6, 380, 6, 2, .1) + buttonBand(v + 2, hem + 8, it.c1) + btns(spaced(v + 14, 446, 4, CX + .7), '#f4ead0', 2.6) + patch(ctx, CX + 13, 350, 23, 25, it.c1, { pat: it.patUrl, sw: 1.8 }) + hemStitch(K.ch + 16, hem - 5, 5, lc, .5) }) + both(wing);
    } },

  { id: 'breton', name: '法式海魂衫', c1: '#fbf8f1', pat: 'stripe', pc: '#23396b', tags: ['classic', 'casual', 'vintage', 'summer'],
    sleeve: { len: .88, ease: 4 },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), n = K.neck, hem = 463;
      // boat neck: the stripes stop under a plain facing that runs from shoulder to shoulder
      const face = bandD([[0, 309], [14, 306.6], [n + 9, 300], [n + 13.6, 295, 1]], [[0, 321], [16, 318], [n + 12, 310.6], [K.sh - 6, 304, 1]]);
      return garment(env, it, topRight(K, { neck: 'wide', hem, ease: 4.4 }), { shade: false, extra: path(face, { fill: it.c1 }) + path(acrossD([[0, 321], [16, 318], [n + 12, 310.6], [K.sh - 6, 304]]), { fill: 'none', stroke: lc, 'stroke-width': 1.3, opacity: .5 }) + bodyShade(K, hem) + crease(CX - 26, 408, CX + 13, 374, 7.6, 2, .09) + crease(CX + 30, 419, CX - 24, 438, 9, -3, .08)
        + both(s => path(`M${X_(s, hipCover(K, hem) + 3)},${hem - 12}Q${X_(s, hipCover(K, hem) - 4)},${hem - 6} ${X_(s, hipCover(K, hem) - 5)},${hem + 5}`, { fill: 'none', stroke: lc, 'stroke-width': 1.4, opacity: .6 })) });
    } },

  { id: 'fisherman', name: '渔夫麻花毛衣', c1: '#eee4cf', pat: 'none', pc: '#c9bfa6', tags: ['winter', 'vintage', 'classic', 'workwear'],
    sleeve: { len: .96, ease: 6.4, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), top = 322, bot = 462;
      // aran knit: crossing travelling stitches make diamonds down the middle, a thick cable on either side, moss stitch in between
      let dia = '', fill = '', lit = ''; const h = 23.3, w = 11.4;
      for (let y = top; y < bot - 4; y += h) { dia += `M${CX},${r1(y)}C${CX + 4},${r1(y + 5)} ${CX + w},${r1(y + 7)} ${CX + w},${r1(y + h / 2)}S${CX + 4},${r1(y + h - 5)} ${CX},${r1(y + h)}S${CX - w},${r1(y + h - 7)} ${CX - w},${r1(y + h / 2)}S${CX - 4},${r1(y + 5)} ${CX},${r1(y)}Z`;
        for (const [a, b] of [[0, -4.6], [-4.4, 0], [4.4, 0], [0, 4.6], [-2.4, -2.4], [2.4, 2.4], [2.4, -2.4], [-2.4, 2.4]]) fill += `M${r1(CX + a - .9)},${r1(y + h / 2 + b)}h1.8`; }
      const x = Math.min(27, K.ch - 12), cabs = [cable(CX - x, top - 4, bot, 6.4, it.c1, { h: 13 }), cable(CX + x, top - 4, bot, 6.4, it.c1, { h: 13 })];
      let moss = ''; for (const s of [-1, 1]) for (let y = top - 2, i = 0; y < bot; y += 4.6, i++) for (let d = x + 12.4 + (i % 2) * 2.6; d < K.ch + 14; d += 5.2) moss += `M${X_(s, d)},${r1(y)}h1.7`;
      return knitTop(env, it, { neck: 'crew', hem: 474, rib: 14, ease: 6.4, extra: path(dia, shadowFill(.06)) + evenLine(dia, lc, 2.6, { opacity: .3 }) + evenLine(dia, lighten(it.c1, .3), 1.1, { opacity: .8 }) + evenLine(fill, lc, 1.2, { opacity: .36 }) + cabs.join('') + evenLine(moss, lc, 1.15, { opacity: .3 }) + crewBand(ctx, K, it.c1, { rib: true, w: 9.6 }) });
    },
    sleeveDeco: (ctx, sl, P, arm, K, G) => { const len = P.body - 30; return len > 24 ? cableOn(alongSleeve(G, 6, 20), len, P.col, { h: 13 }) : ''; } },

  { id: 'sweat', name: '学院圆领卫衣', c1: '#b9bdc6', c2: '#23396b', pat: 'none', pc: '#ffffff', tags: ['preppy', 'sporty', 'casual', 'vintage'],
    sleeve: { len: .96, ease: 6, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1);
      // the V-shaped rib insert under the neckband, a classic of old gym sweatshirts
      const gd = `M${CX - 8.6},311Q${CX},315 ${CX + 8.6},311Q${CX + 4},321 ${CX},327Q${CX - 4},321 ${CX - 8.6},311Z`;
      return knitTop(env, it, { neck: 'crew', hem: 474, rib: 14, ease: 6, extra: crease(CX - 28, 424, CX + 6, 394, 8, 2, .08) + crease(CX + 32, 432, CX - 10, 448, 8, -3, .07)
        + path(gd, { fill: shadeOf(it.c1, .1), stroke: lc, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + evenLine(`M${CX - 4.6},313.6L${CX - 1.6},322M${CX},314.4V325M${CX + 4.6},313.6L${CX + 1.6},322`, lc, .95, { opacity: .4 }) + crewBand(ctx, K, it.c1, { rib: true, w: 8 }) + blockText('IVY', CX, 358, 1.36, it.c2, '#fdf8ee', { arc: 84, sw: 3.4, step: 13.6 }) });
    } },
);
/* knitted ribs running down the whole body, following its shape */
function ribBody(K, y0, y1, lc, step = 6.4, op = .3) {
  const a = K.ch + 5, b = Math.max(K.hi, K.wa) + 10, w = lerp(K.wa, K.ch, .85) + 6, n = Math.round(b / step); let d = '';
  for (let i = -n; i <= n; i++) { const k = i / n; d += `M${r1(CX + k * a)},${y0}C${r1(CX + k * a)},370 ${r1(CX + k * w)},392 ${r1(CX + k * w)},412S${r1(CX + k * b)},440 ${r1(CX + k * b)},${y1}`; }
  return evenLine(d, lc, 1.15, { opacity: op });
}
/* a hood lying on the shoulders. Its back rises behind the neck with the lining showing; in front its two edges cross
   under the throat, a cord coming out of an eyelet on each side */
function hoodBack(ctx, K, col, o = {}) {
  const n = K.neck, lin = o.lining || shadeOf(col, .22), inner = both(s => { const d = sideD([[0, 262, 1], [n + 6, 262], [n + 15, 274], [n + 18, 290], [n + 10, 306], [0, 314, 1]], s); return path(d, { fill: lin }) + (o.pat ? path(d, { fill: o.pat }) : ''); });
  return paint(ctx, bandD([[0, 258], [n + 14, 260, 1]], [[0, 320], [n + 18, 312], [n + 29, 303], [n + 33, 288], [n + 28, 272], [n + 14, 260, 1]]), shadeOf(col, .04), { shade: false, noMask: true, edge: .3,
    extra: inner + both(s => ln(`M${X_(s, n + 24)},270Q${X_(s, n + 30)},288 ${X_(s, n + 22)},306`, lineOf(col), 1.4, { opacity: .45 })) + path(`M${CX + n + 20},262Q${CX + n + 30},288 ${CX + n + 14},316L${CX + n + 60},316V262Z`, shadowFill(.12)) });
}
function hoodFront(ctx, K, col, cord) {
  const n = K.neck, lc = lineOf(col);
  // each edge comes over the shoulder as a thick soft roll and runs down to the middle; the wearer's left lies on top
  const roll = (s, x) => sideD([[n + 15, 281, 1], [n + 23, 283.6], [n + 25.4, 293], [n + 19.6, 307], [17, 322], [x, 335], [x - 7, 331.4], [x - 5.4, 322], [7, 314], [n - 2, 303], [n + 7.4, 291]], s);
  const seam = (s, x) => ln(sideD([[n + 18.6, 285], [n + 17, 297], [n + 5, 311], [13, 319.6], [x - .6, 328.6]], s, false), lc, 1.15, { opacity: .5, pen: false });
  const one = (s, x) => { const d = roll(s, x); return path(d, shadowFill(.17, { transform: 'translate(1,3.4)' })) + paint(ctx, d, col, { shade: false, edge: .5, sw: 2.4, noMask: true, extra: path(sideD([[n + 26, 290], [n + 19.6, 308], [16, 324], [x - 6, 338], [x - 9, 330], [10, 320], [n + 6, 305], [n + 16, 290]], s), shadowFill(s > 0 ? .12 : .07)) }) + seam(s, x); };
  const str = (x, y, dx, len) => { const d = `M${x},${y}C${x + dx * .2},${y + len * .3} ${x + dx * 1.3},${y + len * .6} ${x + dx},${y + len}`; return path(d, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 3.4, 'stroke-linecap': 'round', opacity: shadowAt(.14), style: MULTIPLY, transform: 'translate(1.4,1.8)' }) + path(d, { fill: 'none', stroke: lineOf(cord), 'stroke-width': 4, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: cord, 'stroke-width': 2.2, 'stroke-linecap': 'round' })
    + path(`M${r1(x + dx - 1.7)},${y + len - 1}h3.4l-.3,6.4h-2.8z`, { fill: '#e9e2ea', stroke: lineOf(cord), 'stroke-width': 1.2, 'stroke-linejoin': 'round' }); };
  const eye = (x, y) => circ(x, y, 2.7, { fill: '#f2ecf2', stroke: lineOf('#d8d2da'), 'stroke-width': 1.2 }) + circ(x, y, 1, { fill: lc });
  if (!cord) return one(1, 3) + one(-1, 5);
  return one(1, 3) + one(-1, 5) + eye(CX - 11.4, 322.4) + eye(CX + 12.4, 320.6) + str(CX - 11.4, 323, -2.4, 47) + str(CX + 12.4, 321.4, 2.8, 41);
}
/* sailor collar: a square flap over the back that comes down in front as two pointed wings with white tapes, and a scarf
   knotted where they meet. c2: collar, c1: tapes */
function sailorCollar(ctx, K, c2, c1 = '#ffffff', scarf = '#e8485f') {
  const n = K.neck, v = 354, W = [[.6, v, 1], [10, 330], [n + 1, 300], [n + 5.4, 288.4, 1], [n + 13, 291.4], [K.sh - 3, 305, 1], [K.sh - 3.6, 331, 1], [K.sh * .52, 344], [6, v + 7, 1]];
  const tape = (t, sw) => s => path(sideD([[lerp(K.sh - 3, n + 6, t), lerp(305, 303, t), 1], [lerp(K.sh - 3.6, n + 4, t * .84), lerp(331, 321, t), 1], [lerp(K.sh * .52, 14, t * .6), lerp(344, 334, t), 0], [lerp(6, 3, t), lerp(v + 7, v - 7, t), 1]], s, false), { fill: 'none', stroke: c1, 'stroke-width': sw, 'stroke-linejoin': 'round' });
  const wing = s => { const d = sideD(W, s); return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, c2, { shade: false, sw: 2.4, edge: .5, noMask: true, extra: tape(.2, 1.7)(s) + tape(.36, 1.1)(s) + (s > 0 ? path(`M${CX + K.sh * .6},286H${CX + K.sh + 9}V350H${CX + K.sh * .44}Z`, shadowFill(.1)) : '') }); };
  const lc = lineOf(scarf), T = (pts, s) => smooth(pts.map(([a, b, c]) => [CX + s * a, v + 2 + b, c])), k = { shade: false, sw: 2.1, noMask: true, edge: .5 };
  const tail = s => paint(ctx, T([[1.4, 5, 1], [9, 16], [s < 0 ? 15 : 13, s < 0 ? 41 : 36, 1], [s < 0 ? 25 : 22, s < 0 ? 34 : 29, 1], [16, 14], [6, 3]], s), scarf, { ...k, extra: path(T([[3, 5], [12, 20], [17, 40], [9, 40], [4, 18]], s), shadowFill(.13)) + ln(T([[5, 8], [13, 19], [18, 33]], s).replace(/Z$/, ''), lc, 1.1, { opacity: .4 }) });
  const loop = s => paint(ctx, T([[3, -4, 1], [13, -10], [22, -9.4], [23.6, -2], [17, 5.4], [3, 5, 1]], s), scarf, { ...k, extra: path(T([[3, 3, 1], [13, 3.4], [24, -4], [20, 8], [5, 8]], s), shadowFill(.13)) + ln(`M${X_(s, 5)},${v + 1}Q${X_(s, 12)},${v - 3} ${X_(s, 17)},${v - 3}`, lc, 1.2, { opacity: .5 }) });
  return both(wing) + both(tail) + both(loop) + paint(ctx, T([[-4.8, -5.4], [0, -6.4], [4.8, -5.4], [5.6, 1], [4, 7], [0, 8], [-4, 7], [-5.6, 1]], 1), scarf, { ...k, edge: .8 });
}
