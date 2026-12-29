/* ===== wear_acc.js — neckwear, accessories, held items, back items ===== */
const bowShape = (x, y, w, h, col) => flat(smooth([[x, y], [x - w * .55, y - h * .5], [x - w, y - h * .45], [x - w * .95, y + h * .4], [x - w * .5, y + h * .45], [x, y + 1], [x + w * .5, y + h * .45], [x + w * .95, y + h * .4], [x + w, y - h * .45], [x + w * .55, y - h * .5]]), col, lineOf(col), 2)
  + flat(`M${x - 4.5},${y - h * .3}h9v${h * .6}h-9z`, shadeOf(col, .08), lineOf(col), 1.6);

ITEMS.neck.push(
  { id: 'ribbon', name: '缎带蝴蝶结', c1: '#e8485f', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'preppy'],
    draw: (env, it) => bowShape(CX, 306, 26, 22, it.c1) + flat(`M${CX - 4},312L${CX - 14},344L${CX - 6},340L${CX - 1},346ZM${CX + 4},312L${CX + 14},344L${CX + 6},340L${CX + 1},346Z`, it.c1, lineOf(it.c1), 1.8) },
  { id: 'tie', name: '斜纹领带', c1: '#b8293e', pat: 'repp', pc: '#22305a', underJacket: true, tags: ['preppy', 'classic', 'office', 'vintage'],
    draw: (env, it) => {
      const knot = `M${CX - 8.5},297Q${CX},295.4 ${CX + 8.5},297L${CX + 5},311Q${CX},312.6 ${CX - 5},311Z`;
      const blade = smooth([[CX - 5, 310, 1], [CX + 5, 310, 1], [CX + 9.5, 338], [CX + 12.5, 380], [CX + 13.5, 404, 1], [CX, 417, 1], [CX - 13.5, 404, 1], [CX - 12.5, 380], [CX - 9.5, 338]]);
      const dimple = ln(`M${CX - 1},311.5Q${CX + .5},318 ${CX + 2.5},323`, lineOf(it.c1), 1.2, { opacity: .55 });
      return paint(env.ctx, blade, it.c1, { pat: it.patUrl, shade: 'lr', sw: 2.2, extra: dimple }) + path(knot, shadowFill(.2, { transform: 'translate(1.2,2)' }))
        + paint(env.ctx, knot, it.c1, { pat: it.patUrl, shade: 'lr', sw: 2.2 });
    } },
  { id: 'bowtie', name: '绅士领结', c1: '#c9374b', pat: 'dot', pc: '#ffffff', tags: ['classic', 'party', 'vintage', 'cute'],
    draw: (env, it) => { const d = `M${CX},304L${CX - 20},293L${CX - 22},317ZM${CX},304L${CX + 20},293L${CX + 22},317Z`; return paint(env.ctx, d, it.c1, { pat: it.patUrl, sw: 2 }) + circ(CX, 305, 5, { fill: shadeOf(it.c1, .1), stroke: lineOf(it.c1), 'stroke-width': 1.8 }); } },
  { id: 'scarf', name: '格纹围巾', c1: '#b8322a', pat: 'plaid', pc: '#e8d9a8', tags: ['winter', 'classic', 'preppy', 'cute'],
    draw: (env, it) => {
      const { K, ctx } = env;
      const wrap = `M${CX - K.neck - 14},282Q${CX},296 ${CX + K.neck + 14},282L${CX + K.neck + 18},306Q${CX},324 ${CX - K.neck - 18},306Z`;
      const tail = `M${CX + 8},300L${CX + 30},302L${CX + 34},418L${CX + 12},420Z`;
      const tail2 = `M${CX + 2},302L${CX + 20},304L${CX + 14},392L${CX - 4},388Z`;
      let fringe = '';
      for (let x = CX + 13; x < CX + 34; x += 4) fringe += `M${x},420v8`;
      return paint(ctx, tail2, shadeOf(it.c1, .08), { pat: it.patUrl, sw: 2.2 }) + paint(ctx, tail, it.c1, { pat: it.patUrl, sw: 2.2 }) + ln(fringe, it.c1, 2) + paint(ctx, wrap, it.c1, { pat: it.patUrl, sw: 2.4 });
    } },
  { id: 'pearls', name: '珍珠项链', c1: '#fbf6ee', pat: 'none', pc: '#ffffff', tags: ['elegant', 'classic', 'party', 'vintage'],
    draw: (env, it) => {
      const { K } = env;
      let s = '';
      const sp = sampleBezier({ x: CX - K.neck - 4, y: 296 }, { x: CX - K.neck, y: 330 }, { x: CX + K.neck, y: 330 }, { x: CX + K.neck + 4, y: 296 }, 13);
      for (const p of sp) s += circ(p.x, p.y, 3.6, { fill: it.c1, stroke: '#c9bfd6', 'stroke-width': 1.1 }) + circ(p.x - 1.1, p.y - 1.2, 1.1, { fill: '#fff' });
      return s;
    } },
  { id: 'bell', name: '铃铛项圈', c1: '#e8485f', c2: '#f2c75c', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'fantasy'],
    draw: (env, it) => {
      const { K } = env;
      return flat(`M${CX - K.neck - 2},290Q${CX},300 ${CX + K.neck + 2},290L${CX + K.neck + 2},299Q${CX},309 ${CX - K.neck - 2},299Z`, it.c1, lineOf(it.c1), 2)
        + circ(CX, 312, 8, { fill: it.c2, stroke: lineOf(it.c2), 'stroke-width': 2 }) + ln(`M${CX - 7.5},311H${CX + 7.5}`, lineOf(it.c2), 1.4) + circ(CX, 315, 1.8, { fill: lineOf(it.c2) }) + circ(CX - 3, 308, 1.8, { fill: '#fff', opacity: .7 });
    } },
  { id: 'neckerchief', name: '牛仔方巾', c1: '#c8243c', pat: 'dot', pc: '#ffffff', tags: ['workwear', 'vintage', 'street', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env;
      const w = K.neck + 11, lc = lineOf(it.c1);
      const tri = smooth([[CX - w, 291, 1], [CX, 303], [CX + w, 291, 1], [CX + w - 8, 315], [CX + 13, 337], [CX + 1.5, 354, 1], [CX - 12, 338], [CX - w + 8, 315]]);
      const edge = ln(smooth([[CX - w + 5, 299], [CX - w + 13, 316], [CX - 9, 336], [CX + 1.5, 348, 1], [CX + 10, 335], [CX + w - 13, 316], [CX + w - 5, 299]], false), it.pc && it.pat !== 'none' ? it.pc : lighten(it.c1, .5), 1.6, { opacity: .85 });
      const folds = path(`M${CX - w + 4},297Q${CX - 10},312 ${CX - 2},326Q${CX - 14},314 ${CX - w + 4},297ZM${CX + w - 4},297Q${CX + 12},310 ${CX + 6},322Q${CX + 15},308 ${CX + w - 4},297Z`, shadowFill(.14));
      // the rolled top edge goes round the neck; it is knotted at the back
      const roll = smooth([[CX - w - 1.5, 283, 1], [CX, 293], [CX + w + 1.5, 283, 1], [CX + w + 2, 293, 1], [CX, 305], [CX - w - 2, 293, 1]]);
      return paint(ctx, tri, it.c1, { pat: it.patUrl, sw: 2.2, extra: edge + folds }) + paint(ctx, roll, it.c1, { pat: it.patUrl, sw: 2.2, extra: ln(`M${CX - w},287Q${CX - 6},296 ${CX + 8},297M${CX + w},287Q${CX + 12},294 ${CX - 4},301`, lc, 1.2, { opacity: .5 }) });
    } },
  { id: 'pendant', name: '宝石吊坠', c1: '#d8b45a', c2: '#5bc0eb', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'fantasy'],
    draw: (env, it) => {
      const { K } = env;
      return ln(`M${CX - K.neck - 3},294Q${CX},346 ${CX + K.neck + 3},294`, it.c1, 1.4) + path(`M${CX},328l7,8l-7,10l-7,-10z`, { fill: it.c2, stroke: lineOf(it.c2), 'stroke-width': 1.6 }) + ln(`M${CX - 2},333l2,-2`, '#fff', 1.4);
    } },
);

ITEMS.acc.push(
  { id: 'suspenders', name: '复古背带', c1: '#7a2a32', pat: 'none', pc: '#ffffff', layer: 'accMid', tags: ['vintage', 'workwear', 'classic', 'preppy'],
    draw: (env, it) => {
      const { K } = env;
      const lc = lineOf(it.c1);
      const strap = s => { const X = d => CX + s * d; return flat(`M${X(18)},420L${X(28)},420L${X(K.sh - 12)},306L${X(K.sh - 21)},304Z`, it.c1, lc, 2) + path(`M${X(16)},414h${s * 14}v10h${-s * 14}z`, { fill: '#c9c4bd', stroke: '#6a6670', 'stroke-width': 1.2 }); };
      return strap(-1) + strap(1);
    } },
  { id: 'belt', name: '复古皮带', c1: '#6b3f26', c2: '#d8b45a', pat: 'none', pc: '#ffffff', layer: 'belt', tags: ['vintage', 'workwear', 'classic', 'casual'],
    draw: (env, it) => {
      const { K } = env;
      const w = K.wa + 5;
      return flat(`M${CX - w},410H${CX + w}V421H${CX - w}Z`, it.c1, lineOf(it.c1), 2) + path(`M${CX - 9},407h18v17h-18z`, { fill: 'none', stroke: it.c2, 'stroke-width': 2.6 }) + ln(`M${CX},409V422`, it.c2, 2) + stitch(`M${CX - w + 2},413H${CX - 12}M${CX + 12},413H${CX + w - 2}`, lighten(it.c1, .4), 1);
    } },
  { id: 'watch', name: '复古腕表', c1: '#d8b45a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', layer: 'accMid', tags: ['classic', 'vintage', 'office', 'preppy'], draw: () => '' },
  { id: 'crossbody', name: '帆布斜挎包', c1: '#c08a4a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', layer: 'accTop', tags: ['workwear', 'casual', 'vintage', 'street'],
    draw: (env, it) => {
      const { K, ctx } = env;
      const sd = `M${CX + K.sh - 13},297Q${CX + 8},${368} ${CX - K.hi - 8},456`, strap = onBody(env, ln(sd, lineOf(it.c2), 9) + ln(sd, it.c2, 5.6) + stitch(sd, lighten(it.c2, .35), 1));
      const bx = CX - K.hi - 30, by = 440;
      const bag = paint(ctx, `M${bx},${by}h48q4,0 4,4v34q0,6 -6,6h-40q-6,0 -6,-6v-34q0,-4 4,-4z`, it.c1, { pat: it.patUrl })
        + flat(`M${bx - 1},${by}h50v18q-25,6 -50,0z`, shadeOf(it.c1, .08), lineOf(it.c1), 2) + path(`M${bx + 20},${by + 12}h10v10h-10z`, { fill: it.c2 });
      return strap + bag;
    } },
  { id: 'pins', name: '徽章别针', c1: '#ff6f91', pat: 'none', pc: '#ffffff', layer: 'accTop', tags: ['cute', 'street', 'casual'],
    draw: (env, it) => {
      const { K } = env;
      const x = CX + K.ch - 14;
      return circ(x, 352, 8, { fill: '#ffd166', stroke: lineOf('#ffd166'), 'stroke-width': 1.6 }) + path(`M${x - 3},350h.1M${x + 3},350h.1`, { stroke: '#3a2a26', 'stroke-width': 2.4, 'stroke-linecap': 'round' }) + ln(`M${x - 4},354Q${x},358 ${x + 4},354`, '#3a2a26', 1.4)
        + path(heartD(x - 14, 372, 6), { fill: it.c1, stroke: lineOf(it.c1), 'stroke-width': 1.4 }) + path(starD(x + 4, 380, 7, .45), { fill: '#7ec4ff', stroke: lineOf('#7ec4ff'), 'stroke-width': 1.4, 'stroke-linejoin': 'round' });
    } },
);

/* ---------- held items: draw(env, it, at, arm) — at = paw center ----------
   The paw is drawn over them, so everything is built around the fist: fistR is how far it covers above and below the
   grip (and to the sides), and the part one recognises a thing by has to lie outside of that (test/held.py). */
const fistR = K => (K.arm + 1.6) * 1.32;
/* one ball of ice cream: a dome whose lower edge melts over what it sits on */
function scoopD(x, y, r) {
  const p = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * .96, k === 0 || k === 8]); }
  for (const [u, v, c] of [[.86, .4], [.58, .24, 1], [.3, .52], [0, .26, 1], [-.32, .44], [-.6, .22, 1], [-.88, .36]]) p.push([x + u * r, y + v * r, c]);
  return smooth(p);
}
ITEMS.held.push(
  { id: 'icecream', name: '双球冰淇淋', c1: '#ffb3c8', c2: '#bfe8d6', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['cute', 'summer', 'sweet'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), rim = y - r - 9, tip = y + r + 10, w = 13.5;
      let grid = '';
      for (let i = -6; i <= 6; i++) grid += `M${x + i * 6 - 16},${rim}L${x + i * 6 + 16},${tip}M${x + i * 6 + 16},${rim}L${x + i * 6 - 16},${tip}`;
      const cone = paint(ctx, `M${x - w},${rim}L${x + w},${rim}L${x + 2.4},${tip - 1.5}Q${x},${tip + 1.5} ${x - 2.4},${tip - 1.5}Z`, '#eab765', { sw: 2.2, extra: ln(grid, '#b77c36', 1.1, { opacity: .75 }) });
      const lip = paint(ctx, `M${x - w - 1.6},${rim - 3}L${x + w + 1.6},${rim - 3}L${x + w},${rim + 4}L${x - w},${rim + 4}Z`, '#f3cb84', { sw: 2 });
      const ball = (cy, q, col, bits) => paint(ctx, scoopD(x, cy, q), col, { sw: 2.2, shade: 'rad', extra: bits + ell(x - q * .42, cy - q * .5, q * .26, q * .17, { fill: '#fff', opacity: .75, transform: `rotate(-32 ${r1(x - q * .42)} ${r1(cy - q * .5)})` }) });
      const chips = [[-5, -3], [4, -7], [7, 1], [-1, 2], [-8, 2.5]].map(([a, b]) => path(`M${x + a},${rim - 8 + b}l2.4,-1.2l.8,1.6l-2.4,1.2z`, { fill: '#5b3a2c' })).join('');
      return cone + ball(rim - 6, 14, it.c2, chips) + lip + ball(rim - 24, 12.5, it.c1, '')
        + ln(`M${x + 1},${rim - 41}Q${x + 2},${rim - 48} ${x + 8},${rim - 50}`, '#3a7a3a', 1.6) + circ(x, rim - 38.5, 4.6, { fill: '#e63946', stroke: '#7a1822', 'stroke-width': 1.6 }) + circ(x - 1.5, rim - 40, 1.3, { fill: '#fff', opacity: .85 });
    } },
  { id: 'boba', name: '珍珠奶茶', c1: '#e8c9a8', c2: '#ff8fab', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['cute', 'casual', 'sweet', 'street'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), t = y - r - 17, b = y + r + 11, w = 15.5, v = 12.5;
      let pearls = '';
      for (const [i, [a, d]] of [[-8.6, 4.6], [-3, 4], [2.8, 4.8], [8.4, 4], [-6, 9.4], [0, 9.6], [5.8, 9.2]].entries()) pearls += circ(x + a, b - d - (i > 3 ? .6 : 0), 3, { fill: '#3a2522' }) + circ(x + a - 1, b - d - 1.4, .8, { fill: '#fff', opacity: .55 });
      const cup = paint(ctx, `M${x - w},${t}L${x + w},${t}L${x + v},${b - 3}Q${x + v - .4},${b} ${x + v - 3.6},${b}L${x - v + 3.6},${b}Q${x - v + .4},${b} ${x - v},${b - 3}Z`, it.c1, { sw: 2.2,
        extra: path(`M${x - 20},${t}H${x + 20}V${t + 6}Q${x + 7},${t + 9} ${x},${t + 6.5}T${x - 20},${t + 7}Z`, { fill: lighten(it.c1, .55) }) + pearls + path(`M${x - w + 3},${t + 2}L${x - w + 6.4},${t + 2}L${x - v + 5},${b - 4}L${x - v + 3},${b - 4}Z`, { fill: '#fff', opacity: .4 }) });
      const straw = ln(`M${x + 2},${t - 4}L${x + 8.5},${t - 31}`, lineOf(it.c2), 7.4, { 'stroke-linecap': 'butt' }) + ln(`M${x + 2},${t - 4}L${x + 8.2},${t - 29.7}`, it.c2, 4.6, { 'stroke-linecap': 'butt' }) + ln(`M${x + 1.2},${t - 5}L${x + 7},${t - 29}`, '#fff', 1.1, { opacity: .6 });
      const dome = path(`M${x - w + .5},${t}C${x - w + 1},${t - 15} ${x + w - 1},${t - 15} ${x + w - .5},${t}Z`, { fill: '#fff', opacity: .62 }) + path(`M${x - w + .5},${t}C${x - w + 1},${t - 15} ${x + w - 1},${t - 15} ${x + w - .5},${t}Z`, { fill: 'none', stroke: lineOf('#fffaf2'), 'stroke-width': 2, 'stroke-linejoin': 'round' })
        + ln(`M${x - w + 5},${t - 4}Q${x - w + 7},${t - 8.5} ${x - 5},${t - 9.6}`, '#fff', 1.8);
      return straw + dome + cup + flat(`M${x - w - 1.8},${t - 2}H${x + w + 1.8}V${t + 2}H${x - w - 1.8}Z`, '#fffaf2', lineOf('#fffaf2'), 1.8);
    } },
  { id: 'coffee', name: '外带咖啡', c1: '#fffaf2', c2: '#8a5a3c', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['casual', 'office', 'classic', 'autumn'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), t = y - r - 18, b = y + r + 11, w = 14.5, v = 10.5, X = (q, s) => r1(x + s * lerp(w, v, (q - t) / (b - t)));
      const s0 = y - r - 3, s1 = y + r - 5;
      const cup = paint(ctx, `M${x - w},${t}L${x + w},${t}L${x + v},${b - 1.6}Q${x},${b + 1.4} ${x - v},${b - 1.6}Z`, it.c1, { sw: 2.2 });
      const wrap = paint(ctx, `M${X(s0, -1) - .8},${s0}Q${x},${s0 + 2.6} ${X(s0, 1) + .8},${s0}L${X(s1, 1) + .8},${s1}Q${x},${s1 + 2.6} ${X(s1, -1) - .8},${s1}Z`, it.c2, { sw: 1.9 });
      const lid = paint(ctx, `M${x - w - 2},${t + 1.5}L${x - w - 2},${t - 3}L${x - w + 1.4},${t - 4.4}L${x - w + 2.4},${t - 9}Q${x},${t - 11} ${x + w - 2.4},${t - 9}L${x + w - 1.4},${t - 4.4}L${x + w + 2},${t - 3}L${x + w + 2},${t + 1.5}Q${x},${t + 4} ${x - w - 2},${t + 1.5}Z`, '#f6f0e6', { sw: 2.1, extra: ln(`M${x - w + 1},${t - 4}Q${x},${t - 1.6} ${x + w - 1},${t - 4}`, lineOf('#f6f0e6'), 1.2, { opacity: .55 }) + ell(x + 5, t - 8.2, 2.4, .9, { fill: lineOf('#f6f0e6') }) });
      return ln(`M${x - 3},${t - 15}q4.4,-5 .4,-10.5q-3,-4 .6,-7.5M${x + 5},${t - 16}q3.6,-4 .3,-8.5q-2.4,-3.2 .5,-6`, '#fffaf2', 2.6, { opacity: .9 }) + ln(`M${x - 3},${t - 15}q4.4,-5 .4,-10.5q-3,-4 .6,-7.5M${x + 5},${t - 16}q3.6,-4 .3,-8.5q-2.4,-3.2 .5,-6`, '#b9a9c4', 1.2, { opacity: .8 }) + cup + wrap + lid;
    } },
  { id: 'camera', name: '复古相机', c1: '#2b2a30', c2: '#d9d2c4', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['vintage', 'casual', 'street'],
    draw: (env, it, at) => {
      const { ctx, K } = env, r = fistR(K), x = at.x - r - 13, y = at.y - 4, lc = lineOf(it.c1);   // held by its right end, the lens clear of the fingers
      const body = paint(ctx, smooth([[x - 26, y - 15, 1], [x - 12, y - 15.6, 1], [x - 9, y - 22, 1], [x + 7, y - 22, 1], [x + 10, y - 15.6, 1], [x + 26, y - 15, 1], [x + 27.5, y], [x + 26, y + 16, 1], [x, y + 17], [x - 26, y + 16, 1], [x - 27.5, y]]), it.c2, { sw: 2.3,
        extra: path(`M${x - 30},${y - 8}H${x + 30}V${y + 10}H${x - 30}Z`, { fill: it.c1 }) + stitch(`M${x - 26},${y - 5.4}H${x + 26}M${x - 26},${y + 7.4}H${x + 26}`, lighten(it.c1, .3), .8) + ln(`M${x - 30},${y - 8}H${x + 30}M${x - 30},${y + 10}H${x + 30}`, lc, 1.3) });
      const dial = flat(`M${x - 22},${y - 19}h8v4h-8z`, mix(it.c2, '#8d8578', .35), lc, 1.4) + flat(`M${x + 14},${y - 18.4}h6v3.4h-6z`, '#c8374b', lc, 1.3);
      const lens = circ(x - 1, y + 1, 12.4, { fill: mix(it.c2, '#ffffff', .25), stroke: lc, 'stroke-width': 2 }) + circ(x - 1, y + 1, 9, { fill: '#26262e', stroke: lc, 'stroke-width': 1.2 }) + circ(x - 1, y + 1, 5.6, { fill: '#4d6690' }) + path(`M${x - 5.4},${y - .4}A5,5 0 0 1 ${x - .6},${y - 4}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: .85 }) + circ(x + 1.8, y + 3.6, 1.1, { fill: '#fff', opacity: .6 });
      return ln(`M${x - 26},${y - 12}q-7,1 -6,9q1,9 -3,15`, lineOf('#7a4a2a'), 4.4) + ln(`M${x - 26},${y - 12}q-7,1 -6,9q1,9 -3,15`, '#8a5636', 2.2) + dial + body + path(`M${x - 5},${y - 19.6}h10v3.6h-10z`, { fill: '#5b6c8a', stroke: lc, 'stroke-width': 1.1 }) + lens;
    } },
  { id: 'balloon', name: '爱心气球', c1: '#ff4f8b', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['cute', 'party', 'sweet'],
    draw: (env, it, { x, y }) => {
      const { ctx } = env, bx = Math.min(x + 34, 370), by = 120, line = `M${x + 1},${y + 24}C${x - 5},${y + 12} ${x + 4},${y + 2} ${x + 4},${y - 6}C${x + 22},${y - 90} ${bx - 18},${by + 160} ${bx},${by + 36}`;
      const heart = heartD(bx, by, 32);
      return ln(line, '#fffaf2', 2.6, { opacity: .55 }) + ln(line, '#7d6f8c', 1.3) + flat(`M${bx - 4.6},${by + 36}Q${bx - 1.4},${by + 31} ${bx - 1.2},${by + 28}H${bx + 1.2}Q${bx + 1.4},${by + 31} ${bx + 4.6},${by + 36}Q${bx},${by + 34} ${bx - 4.6},${by + 36}Z`, it.c1, lineOf(it.c1), 1.7)
        + paint(ctx, heart, it.c1, { sw: 2.5, shade: 'rad', extra: ell(bx - 14, by - 12, 6.6, 10, { fill: '#fff', opacity: .5, transform: `rotate(38 ${bx - 14} ${by - 12})` }) + ell(bx - 21.5, by + 3.5, 2.2, 3, { fill: '#fff', opacity: .45 }) + ln(`M${bx + 24},${by - 3}Q${bx + 19},${by + 11} ${bx + 7},${by + 21}`, '#fff', 2, { opacity: .3 }) });
    } },
  { id: 'bouquet', name: '花束', c1: '#ff8fab', c2: '#fff6e6', grip: 'front', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'nature', 'party'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), T = y - r - 24, lcW = lineOf(it.c2);
      // stems and paper meet in the paws; the flowers stand clear above them
      const leaf = (lx, ly, a, L = 15, c = '#6fae62') => path(`M0,0Q${L * .45},${-L * .36} ${L},0Q${L * .45},${L * .36} 0,0Z`, { fill: c, stroke: lineOf(c), 'stroke-width': 1.3, 'stroke-linejoin': 'round', transform: `translate(${r1(lx)},${r1(ly)}) rotate(${a})` }) + ln(`M0,0L${L * .8},0`, lineOf(c), .9, { opacity: .6, transform: `translate(${r1(lx)},${r1(ly)}) rotate(${a})` });
      const rose = (fx, fy, c, q) => { let s = ''; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .4; s += circ(r1(fx + Math.cos(a) * q * .56), r1(fy + Math.sin(a) * q * .52), r1(q * .5), { fill: k % 2 ? c : shadeOf(c, .05), stroke: lineOf(c), 'stroke-width': 1.3 }); }
        return s + circ(fx, fy, r1(q * .52), { fill: lighten(c, .12), stroke: lineOf(c), 'stroke-width': 1.2 }) + ln(`M${r1(fx - q * .26)},${r1(fy + q * .04)}Q${r1(fx - q * .1)},${r1(fy - q * .34)} ${r1(fx + q * .2)},${r1(fy - q * .12)}Q${r1(fx + q * .3)},${r1(fy + q * .2)} ${fx},${r1(fy + q * .2)}`, lineOf(c), 1.1, { opacity: .8 }); };
      const daisy = (fx, fy, q) => { let s = ''; for (let k = 0; k < 9; k++) { const a = k * 40; s += path(`M0,0Q${q * .5},${-q * .34} ${q},0Q${q * .5},${q * .34} 0,0Z`, { fill: '#fffdf6', stroke: '#7d6a78', 'stroke-width': 1, transform: `translate(${r1(fx)},${r1(fy)}) rotate(${a})` }); } return s + circ(fx, fy, r1(q * .33), { fill: '#ffcf4d', stroke: '#a8742a', 'stroke-width': 1.1 }); };
      const sheet = paint(ctx, smooth([[x - 7, y + 8, 1], [x - 26, T + 14], [x - 39, T - 2, 1], [x - 27, T - 5], [x - 17, T - 12, 1], [x, T - 7], [x + 18, T - 13, 1], [x + 27, T - 5], [x + 40, T - 1, 1], [x + 26, T + 14], [x + 7, y + 8, 1]]), shadeOf(it.c2, .07), { sw: 2.2, pat: it.patUrl });
      const fold = paint(ctx, smooth([[x - 7, y + 10, 1], [x - 24, T + 18], [x - 34, T + 5, 1], [x - 16, T + 15], [x + 3, T + 20, 1], [x + 18, T + 14], [x + 35, T + 6, 1], [x + 24, T + 18], [x + 7, y + 10, 1]]), it.c2, { sw: 2.2, pat: it.patUrl, extra: ln(`M${x + 3},${T + 20}L${x + 1},${y + 6}M${x - 15},${T + 17}L${x - 5},${y + 4}M${x + 20},${T + 15}L${x + 6},${y + 4}`, lcW, 1.1, { opacity: .4 }) });
      const tails = flat(`M${x - 3},${y + r - 4}Q${x - 12},${y + r + 8} ${x - 9},${y + r + 22}L${x - 4},${y + r + 17}L${x - 1},${y + r + 21}Q${x - 2},${y + r + 8} ${x},${y + r - 2}Z`, '#ff6f91', lineOf('#ff6f91'), 1.7) + flat(`M${x + 1},${y + r - 3}Q${x + 11},${y + r + 6} ${x + 13},${y + r + 18}L${x + 8},${y + r + 15}L${x + 5},${y + r + 20}Q${x + 3},${y + r + 8} ${x - 1},${y + r - 1}Z`, '#ff6f91', lineOf('#ff6f91'), 1.7);
      return tails + sheet + leaf(x - 20, T, 208) + leaf(x + 21, T - 1, -26) + leaf(x - 9, T - 14, 250, 14, '#86bf74') + leaf(x + 9, T - 15, -72, 15, '#86bf74')
        + rose(x - 20, T - 7, it.c1, 13) + rose(x + 20, T - 8, lighten(it.c1, .34), 13) + daisy(x + 1, T - 20, 13) + rose(x, T + 1, darken(it.c1, .1), 14.5) + daisy(x - 18, T + 9, 8.5) + daisy(x + 19, T + 9, 8.5) + fold;
    } },
  { id: 'wand', name: '星星魔法棒', c1: '#ffd166', c2: '#ff8fc8', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cute', 'party'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), a = `M${x - 3.4},${y + r + 9}L${x + 7},${y - r - 32}`, sx = x + 9, sy = y - r - 44;
      const ribbon = d => ln(d, lineOf(it.c2), 4.4) + ln(d, it.c2, 2.2);
      return ln(a, lineOf('#fff4fa'), 6.6) + ln(a, '#fff4fa', 3.6) + ln(`M${x - 1.6},${y + r + 1}L${x + 6.4},${y - r - 27}`, it.c2, 3.4, { 'stroke-dasharray': '4 5' }) + circ(x - 3.6, y + r + 10, 4, { fill: it.c1, stroke: lineOf(it.c1), 'stroke-width': 1.6 })
        + ribbon(`M${sx - 2},${sy + 14}Q${sx - 20},${sy + 17} ${sx - 17},${sy + 28}Q${sx - 14},${sy + 34} ${sx - 21},${sy + 38}`) + ribbon(`M${sx - 1},${sy + 14}Q${sx + 14},${sy + 18} ${sx + 12},${sy + 28}Q${sx + 11},${sy + 35} ${sx + 17},${sy + 38}`)
        + paint(ctx, starD(sx, sy, 17, .5), it.c1, { sw: 2.4, shade: 'rad', extra: ln(`M${sx - 8.5},${sy - 2}L${sx - 3},${sy - 3.6}L${sx - 1},${sy - 9.5}`, '#fff', 2, { opacity: .8 }) }) + path(starD(sx - 24, sy - 8, 4.4, .36, 4), { fill: '#fff' }) + path(starD(sx + 22, sy - 11, 3.4, .36, 4), { fill: '#fff' }) + path(starD(sx + 25, sy + 9, 2.6, .36, 4), { fill: '#fff' });
    } },
  { id: 'briefcase', name: '复古公文包', c1: '#7a4428', pat: 'none', pc: '#ffffff', grip: 'down', tags: ['classic', 'office', 'vintage', 'preppy'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 4, lc = lineOf(it.c1), brass = '#dcb95c', bl = lineOf(brass);
      const grip = `M${x - 20},${t + 1}Q${x - 21},${t - 12} ${x - 12},${t - 14}H${x + 12}Q${x + 21},${t - 12} ${x + 20},${t + 1}`;
      const box = `M${x - 34},${t}H${x + 34}Q${x + 39},${t} ${x + 39},${t + 5}V${t + 47}Q${x + 39},${t + 52} ${x + 34},${t + 52}H${x - 34}Q${x - 39},${t + 52} ${x - 39},${t + 47}V${t + 5}Q${x - 39},${t} ${x - 34},${t}Z`;
      const corner = (sx, sy, a) => path('M0,0H11Q10,9 0,10Z', { fill: darken(it.c1, .26), transform: `translate(${sx},${sy}) scale(${a})` });
      const lock = s => flat(`M${x + s * 21 - 4},${t + 12}h8v9q0,2 -2,2h-4q-2,0 -2,-2z`, brass, bl, 1.4) + circ(x + s * 21, t + 18.6, 1.1, { fill: bl });
      return ln(grip, lc, 7) + ln(grip, darken(it.c1, .12), 3.8) + [-1, 1].map(s => circ(x + s * 20, t + 1, 3.2, { fill: brass, stroke: bl, 'stroke-width': 1.4 })).join('')
        + paint(ctx, box, it.c1, { sw: 2.6, extra: corner(x - 40, t - 1, '1,1') + corner(x + 40, t - 1, '-1,1') + corner(x - 40, t + 53, '1,-1') + corner(x + 40, t + 53, '-1,-1')
          + path(`M${x - 40},${t - 1}H${x + 40}V${t + 15}Q${x},${t + 19} ${x - 40},${t + 15}Z`, { fill: shadeOf(it.c1, -.1) }) + ln(`M${x - 40},${t + 15}Q${x},${t + 19} ${x + 40},${t + 15}`, lc, 1.7)
          + stitch(`M${x - 35},${t + 4}H${x + 35}M${x - 36},${t + 11.6}Q${x},${t + 15.4} ${x + 36},${t + 11.6}M${x - 35},${t + 48}H${x + 35}`, lighten(it.c1, .34), 1) }) + lock(-1) + lock(1);
    } },
  { id: 'books', name: '皮带书本', c1: '#2f4e8a', c2: '#a23b4a', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['preppy', 'vintage', 'classic', 'cute'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 1, belt = '#7a4a2a';
      // spines towards us, pages just showing at the right end; the pile is a little untidy
      const book = (dy, w, h, c, dx) => { const l = x - w + dx, rr = x + w + dx, yy = t + dy;
        return paint(ctx, `M${l + 2.5},${yy}H${rr}V${yy + h}H${l + 2.5}Q${l},${yy + h} ${l},${yy + h / 2}Q${l},${yy} ${l + 2.5},${yy}Z`, c, { sw: 2.2, shade: 'tb', extra: path(`M${rr - 7},${yy + 2.2}H${rr + 2}V${yy + h - 2.2}H${rr - 7}Z`, { fill: '#f6eedb' }) + ln(`M${rr - 7},${yy + h * .4}H${rr}M${rr - 7},${yy + h * .62}H${rr}`, '#b9a98c', .8) + ln(`M${l + 7},${yy}v${h}M${l + 10},${yy}v${h}`, lighten(c, .42), 1, { opacity: .8 }) + ln(`M${l + 5},${yy + 2.6}H${rr - 10}`, '#fff', 1, { opacity: .22 }) }); };
      const loop = `M${x - 6},${t + 2}Q${x - 9},${t - 10} ${x},${t - 15}Q${x + 9},${t - 10} ${x + 6},${t + 2}`;
      return ln(loop, lineOf(belt), 5.4) + ln(loop, belt, 3) + book(0, 27, 12, it.c1, 0) + book(12, 24, 11, it.c2, 1.5) + book(23, 28, 13, '#3f6b4a', -.5)
        + flat(`M${x - 4},${t - 1}h7.4v39h-7.4z`, belt, lineOf(belt), 1.7) + path(`M${x - 6},${t + 15}h11.4v8h-11.4z`, { fill: 'none', stroke: lineOf('#dcb95c'), 'stroke-width': 3.6 }) + path(`M${x - 6},${t + 15}h11.4v8h-11.4z`, { fill: 'none', stroke: '#dcb95c', 'stroke-width': 1.9 }) + ln(`M${x - .4},${t + 16}v5`, '#dcb95c', 1.5);
    } },
  { id: 'racket', name: '木网球拍', c1: '#c9955a', c2: '#f6f0e1', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['preppy', 'sporty', 'vintage', 'summer'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), hx = x + 12, hy = y + r + 62, lc = lineOf(it.c1), rx = 23, ry = 32;
      let str = '';
      for (let i = -4; i <= 4; i++) str += `M${hx + i * 5},${hy - 34}V${hy + 34}M${hx - 25},${hy + i * 7}H${hx + 25}`;
      const oval = k => `M${hx - rx - k},${hy}A${rx + k},${ry + k} 0 1 0 ${hx + rx + k},${hy}A${rx + k},${ry + k} 0 1 0 ${hx - rx - k},${hy}Z`;
      const shaft = `M${x - 3},${y - 8}L${hx - 3.4},${hy - ry - 9}`;
      return ln(shaft, lc, 9.6, { 'stroke-linecap': 'butt' }) + ln(shaft, '#8a5532', 6, { 'stroke-linecap': 'butt' }) + ln(`M${x + 1.6},${y + r - 6}L${hx - 5},${hy - ry - 11}`, lighten('#8a5532', .3), 1.2, { 'stroke-dasharray': '1.4 3.6' })
        + path(oval(0), { fill: '#fffaf0', opacity: .28 }) + g(ln(str, lineOf(it.c2), 1.5, { opacity: .3, transform: 'translate(.8,1)' }) + ln(str, it.c2, 1.1), { 'clip-path': ctx.clip(oval(0)) })
        + path(`M${hx - 3.4},${hy - ry - 10}L${hx - 15},${hy - ry + 8}M${hx - 3.4},${hy - ry - 10}L${hx + 9},${hy - ry + 6}`, { fill: 'none', stroke: lc, 'stroke-width': 6.4, 'stroke-linecap': 'round' }) + path(`M${hx - 3.4},${hy - ry - 10}L${hx - 15},${hy - ry + 8}M${hx - 3.4},${hy - ry - 10}L${hx + 9},${hy - ry + 6}`, { fill: 'none', stroke: it.c1, 'stroke-width': 3, 'stroke-linecap': 'round' })
        + path(oval(0), { fill: 'none', stroke: lc, 'stroke-width': 7.6 }) + path(oval(0), { fill: 'none', stroke: it.c1, 'stroke-width': 4 }) + path(`M${hx - rx},${hy - 4}A${rx},${ry} 0 0 1 ${hx - 6},${hy - ry + 1}`, { fill: 'none', stroke: lighten(it.c1, .5), 'stroke-width': 1.4, 'stroke-linecap': 'round' })
        + path(`M${hx + 14},${hy + 25}A${rx},${ry} 0 0 1 ${hx - 14},${hy + 25}`, { fill: 'none', stroke: '#fbf3e2', 'stroke-width': 4 });
    } },
  { id: 'umbrella', name: '绅士长柄伞', c1: '#2a2733', pat: 'none', pc: '#ffffff', grip: 'down', tags: ['classic', 'office', 'vintage', 'elegant'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), lc = lineOf(it.c1), wood = '#8a5532', wl = lineOf(wood), t = y + r + 13, e = 694;
      // the paw holds the crook: its curled end comes out beside the fist, the shaft below it
      const crook = `M${x + 5},${t + 2}L${x + 3},${y + 4}C${x + 2},${y - 10} ${x - r - 7},${y - 12} ${x - r - 6},${y + 3}Q${x - r - 5.6},${y + 8} ${x - r - 3},${y + 11}`;
      const cloth = smooth([[x - 1, t, 1], [x + 11, t, 1], [x + 15.5, t + 26], [x + 15, t + 92], [x + 11.4, e - 26], [x + 9.6, e - 9, 1], [x + 6.8, e - 9, 1], [x + 3.4, e - 26], [x - 2, t + 92], [x - 4, t + 26]]);
      return ln(crook, wl, 8) + ln(crook, wood, 4.8) + ln(`M${x - r - 7},${y}Q${x - r - 5},${y - 5} ${x - r},${y - 7}`, lighten(wood, .5), 1.3) + ln(`M${x + 8.2},${e - 10}L${x + 8.6},${e}`, wl, 3.4) + ln(`M${x + 8.2},${e - 10}L${x + 8.6},${e - 1}`, '#c9c2d2', 1.6)
        + paint(ctx, cloth, it.c1, { pat: it.patUrl, sw: 2.4, extra: ln(`M${x + 2},${t}Q${x - .5},${t + 70} ${x + 6},${e - 12}M${x + 8},${t}Q${x + 11},${t + 60} ${x + 9},${e - 14}`, lc, 1.4, { opacity: .8 }) + path(`M${x + .5},${t + 6}Q${x - 2},${t + 60} ${x + 3},${e - 40}Q${x + 1},${t + 60} ${x + 3.4},${t + 6}Z`, { fill: lighten(it.c1, .35), opacity: .55 }) })
        + flat(`M${x - 4.6},${t + 34}Q${x + 6},${t + 39} ${x + 16},${t + 34}V${t + 39}Q${x + 6},${t + 44} ${x - 4.6},${t + 39}Z`, shadeOf(it.c1, .1), lc, 1.5) + circ(x + 6, t + 40.4, 1.9, { fill: '#dcb95c', stroke: lineOf('#dcb95c'), 'stroke-width': 1 }) + flat(`M${x - .6},${t - 5}H${x + 10.4}V${t + 2}H${x - .6}Z`, '#dcb95c', lineOf('#dcb95c'), 1.5);
    } },
  { id: 'fan', name: '团扇', c1: '#fff6ec', c2: '#ff6f91', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['chinese', 'elegant', 'summer', 'vintage'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), cx = x + 3, cy = y - r - 35, wood = '#8a5a3a', wl = lineOf(wood), q = 27;
      const face = `M${cx - q},${cy}A${q},${q} 0 1 1 ${cx + q},${cy}A${q},${q} 0 1 1 ${cx - q},${cy}Z`;
      const bloom = (bx, by, k) => { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.3; s += circ(r1(bx + Math.cos(a) * k * .72), r1(by + Math.sin(a) * k * .72), r1(k * .54), { fill: i % 2 ? it.c2 : lighten(it.c2, .22), stroke: lineOf(it.c2), 'stroke-width': .7 }); } return s + circ(bx, by, r1(k * .3), { fill: '#ffe066' }); };
      const handle = `M${x - 1},${y + r + 8}L${cx},${cy + q - 2}`;
      return ln(handle, wl, 6) + ln(handle, wood, 3.2) + ln(`M${x - 1},${y + r + 9}Q${x - 6},${y + r + 18} ${x - 4},${y + r + 30}M${x - 1},${y + r + 9}Q${x + 3},${y + r + 20} ${x},${y + r + 32}M${x - 1},${y + r + 9}Q${x - 1},${y + r + 20} ${x - 2},${y + r + 31}`, it.c2, 1.8) + circ(x - 1, y + r + 10, 3, { fill: it.c2, stroke: lineOf(it.c2), 'stroke-width': 1.3 })
        + paint(ctx, face, it.c1, { sw: 1, shade: 'rad', extra: ln(`M${cx + 19},${cy + 17}Q${cx + 5},${cy + 13} ${cx - 2},${cy + 1}Q${cx - 6},${cy - 8} ${cx - 14},${cy - 12}M${cx - 1},${cy + 3}Q${cx + 6},${cy - 5} ${cx + 9},${cy - 14}`, '#6b4a3a', 2) + bloom(cx - 9, cy - 8, 6) + bloom(cx + 9, cy - 13, 4.8) + bloom(cx + 4, cy + 9, 5.4) + circ(cx - 15, cy - 13, 2, { fill: it.c2 }) + circ(cx + 14, cy + 13.6, 2, { fill: it.c2 }) + ln(`M${cx},${cy + 27}V${cy + 14}`, wood, 1.4, { opacity: .5 }) })
        + path(face, { fill: 'none', stroke: wl, 'stroke-width': 5.4 }) + path(face, { fill: 'none', stroke: wood, 'stroke-width': 2.8 });
    } },
  { id: 'lantern', name: '红灯笼', c1: '#e0242f', c2: '#f2c75c', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['chinese', 'party', 'fantasy'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 9, cy = t + 30, gl = lineOf(it.c2), lc = lineOf(it.c1);
      const cap = yy => flat(`M${x - 12},${yy}Q${x},${yy + 2} ${x + 12},${yy}V${yy + 6}Q${x},${yy + 8.4} ${x - 12},${yy + 6}Z`, it.c2, gl, 1.7);
      const body = `M${x - 11},${cy - 25}C${x - 40},${cy - 20} ${x - 40},${cy + 20} ${x - 11},${cy + 25}Q${x},${cy + 27} ${x + 11},${cy + 25}C${x + 40},${cy + 20} ${x + 40},${cy - 20} ${x + 11},${cy - 25}Q${x},${cy - 23} ${x - 11},${cy - 25}Z`;
      const glow = ctx.def('lantern', '<radialGradient id="__ID__" cx=".44" cy=".5" r=".55"><stop offset="0" stop-color="#ffd76a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>');
      return ln(`M${x},${y + 4}L${x},${t}`, gl, 3.4) + ln(`M${x},${y + 4}L${x},${t}`, it.c2, 1.7) + paint(ctx, body, it.c1, { sw: 2.4, extra: ell(x - 3, cy, 26, 24, { fill: `url(#${glow})` }) + ln(`M${x - 6},${cy - 26}C${x - 23},${cy - 14} ${x - 23},${cy + 14} ${x - 6},${cy + 26}M${x},${cy - 26}V${cy + 27}M${x + 6},${cy - 26}C${x + 23},${cy - 14} ${x + 23},${cy + 14} ${x + 6},${cy + 26}`, lc, 1.4, { opacity: .5 }) + ell(x - 19, cy - 8, 3, 8, { fill: '#fff', opacity: .32, transform: `rotate(14 ${x - 19} ${cy - 8})` }) })
        + cap(t - 1) + cap(cy + 23) + ln(`M${x - 6},${cy + 31}v13M${x - 2},${cy + 31}v16M${x + 2},${cy + 31}v16M${x + 6},${cy + 31}v13`, gl, 2.8) + ln(`M${x - 6},${cy + 31}v13M${x - 2},${cy + 31}v16M${x + 2},${cy + 31}v16M${x + 6},${cy + 31}v13`, it.c2, 1.5);
    } },
  { id: 'handbag', name: '小方包', c1: '#ffd1dc', c2: '#ff6f91', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'party', 'cute'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, f = y + fistR(K), t = f + 14, lc = lineOf(it.c1), gold = '#e6c266';
      const loop = `M${x - 14},${t + 3}Q${x - 13},${f - 2} ${x - 4},${f - 9}H${x + 4}Q${x + 13},${f - 2} ${x + 14},${t + 3}`;
      return ln(loop, lineOf(it.c2), 6) + ln(loop, it.c2, 3.4)
        + paint(ctx, `M${x - 21},${t}H${x + 21}Q${x + 24},${t} ${x + 24.4},${t + 4}L${x + 26},${t + 33}Q${x + 26},${t + 38} ${x + 21},${t + 38}H${x - 21}Q${x - 26},${t + 38} ${x - 26},${t + 33}L${x - 24.4},${t + 4}Q${x - 24},${t} ${x - 21},${t}Z`, it.c1, { pat: it.patUrl, sw: 2.4,
          extra: path(`M${x - 26},${t - 1}H${x + 26}L${x + 24},${t + 13}Q${x},${t + 25} ${x - 24},${t + 13}Z`, shadowFill(.12, { transform: 'translate(.8,2.6)' })) + path(`M${x - 26},${t - 1}H${x + 26}L${x + 24.6},${t + 13}Q${x},${t + 25} ${x - 24.6},${t + 13}Z`, { fill: lighten(it.c1, .22) }) + ln(`M${x - 25},${t + 13}Q${x},${t + 25} ${x + 25},${t + 13}`, lc, 1.6) + stitch(`M${x - 22},${t + 10.6}Q${x},${t + 21} ${x + 22},${t + 10.6}`, it.c2, .9) })
        + [-1, 1].map(s => circ(x + s * 14, t + 4, 2.4, { fill: gold, stroke: lineOf(gold), 'stroke-width': 1.2 })).join('') + bowShape(x, t + 19, 10, 9, it.c2);
    } },
);

/* ---------- back items ---------- */
function wing(s, kind, col) {
  const X = x => s > 0 ? x : mirX(x);
  if (kind === 'angel') {
    let out = '';
    const lc = mix(lineOf(col), '#b9a6d9', .5);
    const feather = (ax, ay, ang, L, w, c) => {
      const d = `M0,${-w / 2}Q${L * .62},${-w * .72} ${L},0Q${L * .62},${w * .72} 0,${w / 2}Z`;
      return path(d, { fill: c, stroke: lc, 'stroke-width': 1.6, 'stroke-linejoin': 'round', transform: `translate(${r1(X(ax))},${ay}) rotate(${s > 0 ? ang : 180 - ang})` });
    };
    const rows = [[-52, 34, 8, 132, 30, '#efe8fb'], [-44, 26, 7, 96, 32, '#f8f4ff'], [-36, 16, 6, 60, 34, '#ffffff']];
    rows.forEach(([a0, a1, n, L, w, c], ri) => {
      for (let i = 0; i < n; i++) { const t = i / (n - 1); out += feather(236 + ri * 6, 312 + ri * 4 + t * 26, lerp(a0, a1, t), L * (1 - .22 * t), w, mix(c, col, .5)); }
    });
    return out;
  }
  if (kind === 'devil') {
    const pts = [[X(236), 310], [X(300), 250, 1], [X(372), 232, 1], [X(356), 286, 1], [X(338), 272], [X(330), 322, 1], [X(310), 306], [X(296), 352, 1], [X(278), 334], [X(250), 370]];
    return flat(smooth(pts), col, lineOf(col), 2.4) + ln(`M${X(300)},252L${X(338)},272M${X(300)},252L${X(310)},306M${X(300)},252L${X(278)},334`, lighten(col, .3), 1.6, { opacity: .7 });
  }
  if (kind === 'fairy') {
    const up = [[X(232), 320], [X(276), 236], [X(340), 214], [X(368), 250], [X(340), 300], [X(268), 330]];
    const lo = [[X(232), 336], [X(300), 352], [X(330), 396], [X(300), 424], [X(262), 398]];
    const fill = `url(#fairy-${s > 0 ? 'r' : 'l'})`;
    return flat(smooth(up), col, lineOf(col), 2, { 'fill-opacity': .62 }) + flat(smooth(lo), lighten(col, .2), lineOf(col), 2, { 'fill-opacity': .62 })
      + ln(`M${X(240)},322Q${X(300)},270 ${X(344)},234M${X(240)},330Q${X(300)},300 ${X(352)},284M${X(240)},340Q${X(290)},370 ${X(312)},404`, '#fff', 1.4, { opacity: .7 })
      + circ(X(330), 250, 5, { fill: '#fff', opacity: .6 }) + circ(X(306), 390, 4, { fill: '#fff', opacity: .6 });
  }
  return '';
}
ITEMS.back.push(
  { id: 'angel', name: '天使翅膀', c1: '#ffffff', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'sweet', 'party', 'elegant'],
    draw: (env, it) => ({ bgBack: wing(-1, 'angel', it.c1) + wing(1, 'angel', it.c1) }) },
  { id: 'devil', name: '小恶魔翅膀', c1: '#4a2a5e', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cool', 'party'],
    draw: (env, it) => ({ bgBack: wing(-1, 'devil', it.c1) + wing(1, 'devil', it.c1) }) },
  { id: 'fairy', name: '精灵翅膀', c1: '#9fe3ff', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'nature', 'sweet', 'cute'],
    draw: (env, it) => ({ bgBack: wing(-1, 'fairy', it.c1) + wing(1, 'fairy', it.c1) }) },
  { id: 'rucksack', name: '帆布双肩包', c1: '#6b7448', c2: '#6b3f26', pat: 'none', pc: '#ffffff', tags: ['workwear', 'casual', 'vintage', 'nature'],
    draw: (env, it) => {
      const { K, ctx } = env;
      const w = Math.max(K.ch, K.sh) + 14;
      const body = paint(ctx, `M${CX - w},316Q${CX - w},300 ${CX - w + 16},298H${CX + w - 16}Q${CX + w},300 ${CX + w},316V440Q${CX + w},452 ${CX + w - 12},452H${CX - w + 12}Q${CX - w},452 ${CX - w},440Z`, it.c1, { shade: 'lr' });
      // over the shoulder, down the front of the chest and round under the arm
      const strap = s => {
        const X = d => CX + s * d, t = K.sh - 24, lc = lineOf(it.c2), brass = '#d8bc72';
        const d = smooth([[X(t), 296, 1], [X(t + 13), 296, 1], [X(t + 14), 326], [X(t + 17), 356], [X(K.ch + 22), 397, 1], [X(K.ch + 22), 413, 1], [X(t + 9), 377], [X(t + 1), 336]]);
        const y = 352, x = t + 9.6;
        return paint(ctx, d, it.c2, { shade: s > 0 ? 'lr' : false, sw: 2, noMask: true, extra: stitch(smooth([[X(t + 3), 296], [X(t + 4), 334], [X(t + 12), 374], [X(K.ch + 22), 408]], false), lighten(it.c2, .35), .9) + stitch(smooth([[X(t + 10), 296], [X(t + 11), 328], [X(t + 14), 358], [X(K.ch + 22), 401]], false), lighten(it.c2, .35), .9) })
          + g(path(`M${X(x) - 8},${y - 5}h16v10h-16z`, { fill: 'none', stroke: lineOf(brass), 'stroke-width': 3.8, 'stroke-linejoin': 'round' }) + path(`M${X(x) - 8},${y - 5}h16v10h-16z`, { fill: 'none', stroke: brass, 'stroke-width': 2, 'stroke-linejoin': 'round' }), { transform: `rotate(${s * -8} ${X(x)} ${y})` });
      };
      return { bgBack: body, accTop: onBody(env, strap(-1) + strap(1)) };
    } },
  { id: 'guitar', name: '木吉他', c1: '#d9a05a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', tags: ['vintage', 'casual', 'street', 'party'],
    draw: (env, it) => {
      const { K } = env;
      const body = g(flat('M0,-58C24,-58 30,-36 22,-18C40,-6 42,30 24,48C10,62 -10,62 -24,48C-42,30 -40,-6 -22,-18C-30,-36 -24,-58 0,-58Z', it.c1, lineOf(it.c1), 2.4)
        + circ(0, 0, 11, { fill: '#2a1a14' }) + circ(0, 0, 14, { fill: 'none', stroke: lighten(it.c1, .3), 'stroke-width': 1.6 }) + path('M-12,24h24v6h-24z', { fill: it.c2 })
        + flat('M-5,-56L-6,-236L6,-236L5,-56Z', it.c2, lineOf(it.c2), 1.8) + ln('M0,-60V-232', '#e8e0cc', .8, { opacity: .8 }) + flat('M-8,-236h16v-30h-16z', it.c2, lineOf(it.c2), 1.8) + [-262, -252, -242].map(y => circ(-10, y, 2, { fill: '#e8e0cc' }) + circ(10, y, 2, { fill: '#e8e0cc' })).join(''), { transform: `translate(${CX - 80},468) rotate(46)` });
      const sd = `M${CX - K.sh + 12},296Q${CX - 6},${366} ${CX + K.hi + 14},${446}`;
      return { bgBack: body, accTop: onBody(env, ln(sd, lineOf('#4a332c'), 9) + ln(sd, '#4a332c', 6) + ln(sd, '#c9374b', 2.4) + ln(sd, '#f2c75c', 1, { 'stroke-dasharray': '3 4' })) };
    } },
  { id: 'cape', name: '骑士斗篷', c1: '#8a1f3d', c2: '#f2c75c', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'elegant', 'cool', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env;
      const back = paint(ctx, S([[CX, 290], [CX + K.sh + 8, 304], [CX + K.sh + 30, 380], [CX + K.sh + 46, 560], [CX + K.sh + 50, 664, 1], [CX, 676]]), it.c1, { shade: 'skirt' });
      const front = flat(`M${CX - K.neck - 8},290Q${CX},304 ${CX + K.neck + 8},290L${CX + K.neck + 6},300Q${CX},314 ${CX - K.neck - 6},300Z`, it.c1, lineOf(it.c1), 2) + circ(CX - K.neck - 4, 300, 5, { fill: it.c2, stroke: lineOf(it.c2), 'stroke-width': 1.6 }) + circ(CX + K.neck + 4, 300, 5, { fill: it.c2, stroke: lineOf(it.c2), 'stroke-width': 1.6 }) + ln(`M${CX - K.neck - 4},300Q${CX},310 ${CX + K.neck + 4},300`, it.c2, 1.6);
      return { bgBack: back, accTop: front };
    } },
  { id: 'backbow', name: '后腰大蝴蝶结', c1: '#ff8fab', pat: 'none', pc: '#ffffff', tags: ['sweet', 'cute', 'elegant', 'party'],
    draw: (env, it) => {
      const { K } = env;
      const { ctx } = env, w = Math.max(K.hi, K.ch) + 82, h = K.hi, lc = lineOf(it.c1);
      const one = s => {
        const X = d => CX + s * d;
        const loop = smooth([[X(8), 420, 1], [X(h + 16), 376], [X(w * .8), 346], [X(w - 4), 352], [X(w + 1), 388], [X(w - 9), 432], [X(w * .74), 446], [X(h + 12), 436], [X(8), 430, 1]]);
        const tail = smooth([[X(12), 430, 1], [X(h + 10), 470], [X(h + 34), 520], [X(h + 44), 566, 1], [X(h + 25), 556], [X(h + 10), 574, 1], [X(h - 2), 520], [X(4), 440, 1]]);
        const inside = smooth([[X(w * .8), 356, 1], [X(w - 7), 362], [X(w - 5), 390], [X(w - 13), 424], [X(w * .76), 436, 1], [X(w * .83), 396]]);
        return paint(ctx, tail, it.c1, { shade: false, extra: path(tail, shadowFill(.1)) + ln(`M${X(14)},440Q${X(h + 2)},490 ${X(h + 24)},552`, lc, 1.4, { opacity: .45 }) })
          + paint(ctx, loop, it.c1, { pat: it.patUrl, shade: 'rad', extra: path(inside, { fill: shadeOf(it.c1, .2) }) + ln(`M${X(w * .8)},355Q${X(w * .85)},396 ${X(w * .76)},437`, lc, 1.8) + ln(`M${X(14)},422Q${X(h + 26)},398 ${X(w * .72)},384M${X(14)},427Q${X(h + 24)},418 ${X(w * .66)},414`, lc, 1.4, { opacity: .5 }) });
      };
      return { bgBack: one(-1) + one(1) };
    } },
);
