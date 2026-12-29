/* ===== wear_acc.js — neckwear, accessories, held items, back items ===== */
/* a small piece laid on top of the clothes: its edges catch the light, no shade of its own */
const bit = (ctx, d, col, o = {}) => paint(ctx, d, col, { shade: false, noMask: true, sw: 2, edge: .6, ...o });
/* a cord, strap or tube along a line: ink, colour, and a light along its upper side */
const cord = (d, col, w, o = {}) => evenLine(d, o.line || lineOf(col), w + (o.ink ?? 2.6), { 'stroke-linecap': o.cap || 'round' }) + evenLine(d, col, w, { 'stroke-linecap': o.cap || 'round' }) + (o.hi === false ? '' : evenLine(d, litOf(col), r2(Math.max(.8, w * .24)), { opacity: .75, transform: `translate(${r2(-w * .2)},${r2(-w * .24)})`, 'stroke-linecap': 'butt' }));
/* a rectangular buckle: frame, bar */
const buckle = (x, y, w, h, c = '#dcb95c', o = {}) => { const d = `M${r1(x - w / 2 + 1.4)},${r1(y - h / 2)}h${r1(w - 2.8)}q1.4,0 1.4,1.4v${r1(h - 2.8)}q0,1.4 -1.4,1.4h${r1(2.8 - w)}q-1.4,0 -1.4,-1.4v${r1(2.8 - h)}q0,-1.4 1.4,-1.4Z`, l = lineOf(c); const s = path(d, { fill: 'none', stroke: l, 'stroke-width': (o.sw ?? 2) + 2 }) + path(d, { fill: 'none', stroke: c, 'stroke-width': o.sw ?? 2 }) + path(`M${r1(x - w / 2 + .4)},${r1(y + h * .2)}V${r1(y - h / 2 + 1)}H${r1(x + w * .2)}`, { fill: 'none', stroke: '#fff6d8', 'stroke-width': .9, 'stroke-linecap': 'round', opacity: .9 }) + (o.bar === false ? '' : evenLine(o.bar === 'v' ? `M${x},${r1(y - h / 2)}V${r1(y + h / 2)}` : `M${r1(x - w / 2)},${y}H${r1(x + w / 2)}`, l, (o.sw ?? 2) + 1.2) + evenLine(o.bar === 'v' ? `M${x},${r1(y - h / 2)}V${r1(y + h / 2)}` : `M${r1(x - w / 2)},${y}H${r1(x + w / 2)}`, c, (o.sw ?? 2) - .5)); return o.turn ? g(s, { transform: `rotate(${o.turn} ${r1(x)} ${r1(y)})` }) : s; };
const patOn = (ctx, it, turn = 0, dx = 0, dy = 0) => it.pat && it.pat !== 'none' ? ctx.pattern(it.pat, it.pc, it.c1, turn, dx, dy) : null;

ITEMS.neck.push(
  { id: 'ribbon', name: '缎带蝴蝶结', c1: '#e8485f', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'preppy'],
    draw: (env, it) => ribbonBow(env.ctx, CX, 306, .86, it.c1, { sw: 2.2, pat: it.patUrl }) + sheen([[CX - 9, 299, CX - 21, 299.6, -1.6], [CX + 10, 299.4, CX + 21, 300.6, 1.8], [CX - 10, 324, CX - 14, 333, 1]], .42) },
  { id: 'tie', name: '斜纹领带', c1: '#b8293e', pat: 'repp', pc: '#22305a', underJacket: true, tags: ['preppy', 'classic', 'office', 'vintage'],
    draw: (env, it) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c);
      const knot = smooth([[CX - 9, 297.4, 1], [CX, 295.6], [CX + 8.6, 297, 1], [CX + 7.6, 303], [CX + 5, 311.4, 1], [CX, 313], [CX - 5.4, 311.4, 1], [CX - 8, 304]]);
      const blade = smooth([[CX - 5.4, 310, 1], [CX + 5, 310, 1], [CX + 7, 322], [CX + 10, 344], [CX + 12.8, 380], [CX + 13.8, 404, 1], [CX + .4, 418, 1], [CX - 13.4, 404.4, 1], [CX - 12.6, 380], [CX - 10, 344], [CX - 7.4, 322]]);
      const tail = smooth([[CX - 4, 312, 1], [CX + 3, 312, 1], [CX - 4, 360], [CX - 8, 396, 1], [CX - 13, 401, 1], [CX - 17.4, 394.6, 1], [CX - 13, 356]]);
      const inner = path(`M${CX + 1.4},311Q${CX + 6},322 ${CX + 3},334Q${CX + 9},326 ${CX + 9},311Z`, shadowFill(.12)) + path(smooth([[CX + 7, 318, 1], [CX + 6, 350], [CX + 7.6, 384], [CX + 5, 414, 1], [CX + 20, 408, 1], [CX + 18, 318, 1]]), shadowFill(.1))
        + path(smooth([[CX - 9, 311, 1], [CX, 315], [CX + 9, 311, 1], [CX + 9, 316], [CX, 321], [CX - 9, 316]]), shadowFill(.14)) + ln(`M${CX - 1.6},312Q${CX + .6},322 ${CX + 3.6},332M${CX - 4.4},313Q${CX - 5.4},324 ${CX - 7},336`, lc, 1.4, { opacity: .6 }) + stitch(`M${CX - 9.6},402.6L${CX + .4},413.4L${CX + 10},402.4`, litOf(c), .9, { opacity: .8 });
      // a slim bar holds it to the shirt
      const barY = 352, bar = path(`M${CX - 10.6},${barY - 1.8}h17l1.6,1.8l-1.6,1.8h-17z`, { fill: '#e6c266', stroke: lineOf('#e6c266'), 'stroke-width': 1.4, 'stroke-linejoin': 'round' }) + evenLine(`M${CX - 9},${barY - .8}h14`, '#fff7dc', .8);
      return bit(ctx, tail, shadeOf(c, .1), { pat: patOn(ctx, it, 76), sw: 1.9, edge: .3 }) + bit(ctx, blade, c, { pat: it.patUrl, sw: 2.2, edge: .6, extra: inner }) + path(`M${CX - 10},${barY + 1}h17v3h-17z`, shadowFill(.13)) + bar
        + bit(ctx, knot, c, { pat: patOn(ctx, it, 76, 3, 5), sw: 2.2, edge: .8, extra: path(`M${CX + 2.4},294L${CX + 1},313L${CX + 11},313L${CX + 11},294Z`, shadowFill(.1)) + ln(`M${CX - 6},298.6Q${CX - 3},306 ${CX - 3.4},311`, lc, 1.2, { opacity: .45 }) });
    } },
  { id: 'bowtie', name: '绅士领结', c1: '#c9374b', pat: 'dot', pc: '#ffffff', tags: ['classic', 'party', 'vintage', 'cute'],
    draw: (env, it) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c), y = 305, P = (pts, s) => smooth(pts.map(([a, b, k]) => [CX + s * a, y + b, k]));
      const back = s => P([[3, -2.6, 1], [14, -7.4], [25.6, -9.8, 1], [23.8, 0], [25.4, 10.6, 1], [14, 8.4], [3, 3.4, 1]], s), wing = s => P([[3, -3.4, 1], [9, -8], [17, -12.4], [22.6, -12, 1], [21.4, 0], [22.4, 12.8, 1], [16.4, 13], [9, 8.4], [3, 4, 1]], s);
      return both(s => bit(ctx, back(s), shadeOf(c, .12), { pat: patOn(ctx, it, s * 14), sw: 1.9, edge: .3 })) + both(s => bit(ctx, wing(s), c, { pat: patOn(ctx, it, s * -8), sw: 2.2, edge: .7, extra: path(P([[3, 4, 1], [10, 4], [22, 6], [25, 15], [9, 14]], s), shadowFill(.12)) + path(P([[4, -1.6], [10, -4.6], [15.4, -5], [10.4, -.6]], s) + P([[4, 1.8], [9.6, 2], [14.4, 5.4], [9, 4.6]], s), shadowFill(.13)) + ln(`M${CX + s * 4},${y - 1.6}Q${CX + s * 9},${y - 5.4} ${CX + s * 15},${y - 5.4}M${CX + s * 4},${y + 2}Q${CX + s * 9},${y + 3.4} ${CX + s * 14},${y + 6.4}`, lc, 1.3, { opacity: .6 }) }))
        + bit(ctx, P([[-4.8, -5.4, 1], [0, -6.4], [4.8, -5.4, 1], [5.4, .4], [4.6, 6.6, 1], [0, 7.4], [-4.6, 6.6, 1], [-5.4, .4]], 1), shadeOf(c, .03), { pat: patOn(ctx, it, 8, 4, 2), sw: 2, edge: .8, extra: path(`M${CX + 1.6},${y - 8}h8v18h-7z`, shadowFill(.13)) });
    } },
  { id: 'scarf', name: '格纹围巾', c1: '#b8322a', pat: 'plaid', pc: '#e8d9a8', tags: ['winter', 'classic', 'preppy', 'cute'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, c = it.c1, lc = lineOf(c), pale = it.pat !== 'none' ? mix(it.pc, c, .25) : lighten(c, .3);
      // fringe: strands twisted together, every third one in the light colour of the check
      const fringe = (x0, x1, y) => { let a = '', b = ''; const m = 7; for (let i = 0; i < m; i++) { const x = lerp(x0 + 2.4, x1 - 2.4, i / (m - 1)), q = i % 2 ? .8 : -.6, d = `M${r1(x - 1.8)},${y - 1}L${r1(x - 2 + q)},${y + 9.6}Q${r1(x + q)},${y + 12.2} ${r1(x + 1.8 + q)},${y + 9.6}L${r1(x + 1.8)},${y - 1}Z`; if (i % 3 === 1) b += d; else a += d; } const k = { stroke: lc, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }; return path(a, { fill: c, ...k }) + path(b, { fill: pale, ...k }); };
      const tail = (x0, x1, y0, y1, lean, col, turn, folds) => { const m = t => lerp(y0, y1, t), d = smooth([[x0, y0, 1], [x1, y0, 1], [x1 + lean * .5 + 1.8, m(.34)], [x1 + lean * .6, m(.7)], [x1 + lean + .8, y1, 1], [(x0 + x1) / 2 + lean, y1 + 2.4], [x0 + lean, y1, 1], [x0 + lean * .5 - 1.4, m(.66)], [x0 + lean * .3 + .6, m(.3)]]);
        return fringe(x0 + lean, x1 + lean, y1) + path(d, shadowFill(.13, { transform: 'translate(1.6,2.4)' })) + bit(ctx, d, col, { pat: patOn(ctx, it, turn, x0, 0), sw: 2.3, edge: .5, extra: path(smooth([[x1 - 7, y0, 1], [x1 - 5, m(.4)], [x1 + lean - 7, y1 + 4, 1], [x1 + lean + 8, y1 + 4, 1], [x1 + 8, y0, 1]]), shadowFill(.12)) + folds }); };
      const w = n + 1, A = smooth([[CX - w - 8, 279, 1], [CX - w * .5, 285], [CX, 286.6], [CX + w * .5, 285], [CX + w + 8, 278, 1], [CX + w + 14.4, 288], [CX + w + 10, 303], [CX + 9, 312.6], [CX - w * .4, 311], [CX - w - 9, 303], [CX - w - 14, 290]]);
      const B = smooth([[CX - w - 13, 292, 1], [CX - w * .3, 304], [CX + w * .6, 303], [CX + w + 13, 288, 1], [CX + w + 18.6, 299], [CX + w + 14, 314], [CX + w * .5, 325.6], [CX - w * .3, 327], [CX - w - 13, 317.6], [CX - w - 18, 304]]);
      const fold = (a, b) => ln(a, lc, 1.5, { opacity: .5 }) + path(b, shadowFill(.12));
      const inB = fold(`M${CX - w - 14},303Q${CX - w * .5},318 ${CX + 6},318M${CX - w - 9},297Q${CX - w * .4},308 ${CX + 2},310M${CX + w + 15},298Q${CX + w * .8},312 ${CX + w * .3},317`, `M${CX - w - 20},309Q${CX - w * .3},325 ${CX + w + 18},306V330H${CX - w - 20}ZM${CX - w - 14},293Q${CX},310 ${CX + w + 14},288V297Q${CX},318 ${CX - w - 14},301Z`);
      const inA = fold(`M${CX - w - 9},287Q${CX - w * .4},297 ${CX + 4},298M${CX + w + 9},286Q${CX + w * .6},297 ${CX + w * .1},303`, `M${CX - w - 9},277H${CX + w + 9}V283Q${CX},296 ${CX - w - 9},284ZM${CX - w - 12},300Q${CX},318 ${CX + w + 13},296V316H${CX - w - 14}Z`);
      return tail(CX - 13, CX + 11, 306, 390, -4, shadeOf(c, .09), 4, ln(`M${CX - 5},318Q${CX - 8},350 ${CX - 8},386`, lc, 1.4, { opacity: .42 })) + path(B, shadowFill(.15, { transform: 'translate(1.2,3)' })) + bit(ctx, B, shadeOf(c, .03), { pat: patOn(ctx, it, 9), sw: 2.4, edge: .5, extra: inB })
        + tail(CX + 5, CX + 31, 296, 418, 3, c, -3, ln(`M${CX + 14},306Q${CX + 13},350 ${CX + 17},414M${CX + 24},308Q${CX + 25},336 ${CX + 23},358`, lc, 1.4, { opacity: .42 }) + path(`M${CX - 6},294H${CX + 40}V313Q${CX + 20},322 ${CX - 6},318Z`, shadowFill(.13)))
        + path(A, shadowFill(.15, { transform: 'translate(.8,2.8)' })) + bit(ctx, A, c, { pat: patOn(ctx, it, -8, 4, 6), sw: 2.4, edge: .5, extra: inA });
    } },
  { id: 'pearls', name: '珍珠项链', c1: '#fbf6ee', pat: 'none', pc: '#ffffff', tags: ['elegant', 'classic', 'party', 'vintage'],
    draw: (env, it) => {
      const n = env.K.neck, c = it.c1, l = mix(lineOf(c), '#a597bd', .66), sp = sampleBezier({ x: CX, y: 323 }, { x: CX + n * .64, y: 323 }, { x: CX + n + .6, y: 312 }, { x: CX + n + 3, y: 290 }, 40); let L = 0; const cum = sp.map((p, i) => (i && (L += Math.hypot(p.x - sp[i - 1].x, p.y - sp[i - 1].y)), L));
      const at = s => { let i = 1; while (i < sp.length - 1 && cum[i] < s) i++; const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [lerp(sp[i - 1].x, sp[i].x, k), lerp(sp[i - 1].y, sp[i].y, k)]; };
      // graduated: the largest in front, smaller towards the clasp
      const P = []; for (let s = 0, r = 4.5; s < L; ) { const [x, y] = at(s); P.push([x, y, r]); if (s) P.push([2 * CX - x, y, r]); const q = Math.max(2.3, r * .94); s += (r + q) * .97; r = q; }
      const all = f => P.map(f).join(''), drop = `M${CX},${328}C${CX + 2},332 ${CX + 4.4},334 ${CX + 4.4},337.6A4.4,4.4 0 1 1 ${CX - 4.4},337.6C${CX - 4.4},334 ${CX - 2},332 ${CX},328Z`;
      return path(all(([x, y, r]) => disc(x + 1, y + 2.4, r)), shadowFill(.16)) + path(all(([x, y, r]) => disc(x, y, r)), { fill: c, stroke: l, 'stroke-width': 1.2 }) + path(all(([x, y, r]) => `M${r1(x + r * .82)},${r1(y - r * .2)}A${r1(r * .84)},${r1(r * .84)} 0 0 1 ${r1(x - r * .5)},${r1(y + r * .68)}Q${r1(x + r * .5)},${r1(y + r * .5)} ${r1(x + r * .82)},${r1(y - r * .2)}Z`), { fill: '#d8c6dc' }) + path(all(([x, y, r]) => disc(x - r * .32, y - r * .36, r * .26)), { fill: '#fff' })
        + path(drop, { fill: lighten(c, .3), stroke: l, 'stroke-width': 1.3 }) + path(`M${CX + 3.6},336A3.8,3.8 0 0 1 ${CX - 2},341Q${CX + 2.4},340 ${CX + 3.6},336Z`, { fill: '#d8c6dc' }) + circ(CX - 1.5, 336, 1.1, { fill: '#fff' }) + path(`M${CX - 2},327h4l-.8,3.4h-2.4z`, { fill: '#e6c266', stroke: lineOf('#e6c266'), 'stroke-width': 1 });
    } },
  { id: 'bell', name: '铃铛项圈', c1: '#e8485f', c2: '#f2c75c', pat: 'none', pc: '#ffffff', tags: ['cute', 'sweet', 'fantasy'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, c = it.c1, m = it.c2, ml = lineOf(m), y = 317.4, R = (a, d) => [[0, a], [n * .7, a - 2], [n + d, a - 9, 1]];
      const bell = disc(CX, y, 9.4);
      return path(bandD(R(298, 2.4), R(308, 4.4)), shadowFill(.14, { transform: 'translate(.8,2.4)' })) + bit(ctx, bandD(R(297.6, 2.4), R(307.4, 4.6)), c, { sw: 2.1, edge: .7, extra: stitch(acrossD(R(300, 3)) + acrossD(R(304.8, 4)), lighten(c, .55), .95) + path(`M${CX + n * .5},280h30v30h-34z`, shadowFill(.1)) }) + studs([[CX - n * .72, 301], [CX + n * .72, 301]], m, 2)
        + path(disc(CX + 1, y + 2.4, 9.6), shadowFill(.16)) + rimLine(disc(CX, 308.6, 3), m, 1.5) + bit(ctx, bell, m, { sw: 2.1, edge: .2, extra: path(`${disc(CX, y, 11)}${disc(CX - 2.8, y - 3, 9.6)}`, shadowFill(.17, { 'fill-rule': 'evenodd' })) + path(`M${CX - 11},${y - 1.4}Q${CX},${y + 2} ${CX + 11},${y - 1.4}V${y + 1.8}Q${CX},${y + 5.2} ${CX - 11},${y + 1.8}Z`, { fill: lighten(m, .3), stroke: ml, 'stroke-width': 1.1 }) })
        + evenLine(`M${CX},${y + 6}V${y + 9}`, ml, 1.7) + circ(CX, y + 5.6, 1.7, { fill: ml }) + ell(CX - 3.4, y - 4.6, 2.5, 1.7, { fill: '#fff', opacity: .92, transform: `rotate(-34 ${CX - 3.4} ${y - 4.6})` });
    } },
  { id: 'neckerchief', name: '牛仔方巾', c1: '#c8243c', pat: 'dot', pc: '#ffffff', tags: ['workwear', 'vintage', 'street', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, w = K.neck + 11, lc = lineOf(c), pale = it.pat !== 'none' ? it.pc : lighten(c, .55), Y0 = 291;
      const tri = smooth([[CX - w, Y0, 1], [CX, 303], [CX + w, Y0, 1], [CX + w - 4.4, 307], [CX + w - 13, 322], [CX + 11, 340], [CX + 1.4, 355, 1], [CX - 10, 341], [CX - w + 13, 323], [CX - w + 4.4, 307]]);
      const edge = k => smooth([[CX - w + 2 + k, 300], [CX - w + 7 + k, 312], [CX - 11 + k * .5, 338 - k * .9], [CX + 1.4, 355 - k * 1.7, 1], [CX + 11.6 - k * .5, 337 - k * .9], [CX + w - 7 - k, 311], [CX + w - 2 - k, 300]], false);
      // a bandana's border: two lines and a row of little squares between them,
      const print = evenLine(edge(3.4), pale, 1.3) + path(edge(6.6), { fill: 'none', stroke: pale, 'stroke-width': 2, 'stroke-dasharray': '2 3.2', opacity: .85 }) + evenLine(edge(9.6), pale, .9, { opacity: .85 });
      const folds = path(`M${CX - w + 4},297Q${CX - 12},314 ${CX - 3},332Q${CX - 17},318 ${CX - w + 4},297ZM${CX + w - 4},297Q${CX + 14},312 ${CX + 8},328Q${CX + 19},314 ${CX + w - 4},297ZM${CX - w},290H${CX + w}V297Q${CX},314 ${CX - w},297Z`, shadowFill(.14)) + ln(`M${CX - w + 7},301Q${CX - 13},314 ${CX - 5},329M${CX + w - 7},301Q${CX + 15},312 ${CX + 9},326`, lc, 1.4, { opacity: .5 }) + path(`M${CX + 5},352Q${CX + 20},330 ${CX + w - 6},306L${CX + w + 6},306V360H${CX}Z`, shadowFill(.08));
      // the rolled top edge goes round the neck; it is knotted at the back
      const roll = smooth([[CX - w - 1.5, 282, 1], [CX - w * .5, 289], [CX, 292], [CX + w * .5, 289], [CX + w + 1.5, 282, 1], [CX + w + 2.6, 292, 1], [CX + w * .5, 302], [CX, 306], [CX - w * .5, 302], [CX - w - 2.6, 292, 1]]);
      return path(tri, shadowFill(.14, { transform: 'translate(1.2,2.6)' })) + bit(ctx, tri, c, { pat: it.patUrl, sw: 2.2, edge: .4, extra: print + folds })
        + bit(ctx, roll, c, { pat: patOn(ctx, it, 6, 3, 2), sw: 2.2, edge: .7, extra: path(`M${CX - w - 4},290Q${CX},308 ${CX + w + 4},290V308H${CX - w - 4}Z`, shadowFill(.13)) + ln(`M${CX - w},285.6Q${CX - 9},296 ${CX + 7},296.6M${CX + w},285.6Q${CX + 14},294 ${CX - 2},301M${CX - w + 1},290Q${CX - 16},299 ${CX - 7},302`, lc, 1.4, { opacity: .55 }) });
    } },
  { id: 'pendant', name: '宝石吊坠', c1: '#d8b45a', c2: '#5bc0eb', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'fantasy'],
    draw: (env, it) => {
      const n = env.K.neck, m = it.c1, ml = lineOf(m), c = it.c2, y = 330, ch = `M${CX - n - 2.6},290C${CX - n + 1},306 ${CX - 7},313 ${CX},316C${CX + 7},313 ${CX + n - 1},306 ${CX + n + 2.6},290`;
      const drop = (r, q) => `M${CX},${r1(y - r * 1.7)}C${r1(CX + r * .36)},${r1(y - r * 1.02)} ${r1(CX + r)},${r1(y - r * .6)} ${r1(CX + r)},${r1(y + q)}A${r},${r} 0 1 1 ${r1(CX - r)},${r1(y + q)}C${r1(CX - r)},${r1(y - r * .6)} ${r1(CX - r * .36)},${r1(y - r * 1.02)} ${CX},${r1(y - r * 1.7)}Z`, d = drop(7.2, 0);
      return path(ch, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 3, opacity: shadowAt(.12), style: MULTIPLY, transform: 'translate(.6,2)' }) + evenLine(ch, ml, 2.9) + path(ch, { fill: 'none', stroke: m, 'stroke-width': 1.6, 'stroke-dasharray': '2.6 1.1' }) + path(drop(9.6, .4), shadowFill(.16, { transform: 'translate(1,2.4)' }))
        + rimLine(disc(CX, 314.6, 1.9), m, 1.2) + path(drop(9.8, .2), { fill: m, stroke: ml, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + path(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 3.6 - .23; return disc(CX + Math.cos(a) * 8.6, y + .3 + Math.sin(a) * 8.6, .72); }).join(''), { fill: '#fff4cc' })
        + path(d, { fill: c, stroke: lineOf(c), 'stroke-width': 1.3 }) + g(path(`M${CX},${y - 13}L${CX - 3.4},${y - 2}L${CX - 8},${y - 1}ZM${CX - 3.4},${y - 2}L${CX + 3.4},${y - 2}L${CX},${y - 13}Z`, { fill: lighten(c, .5) }) + path(`M${CX + 3.4},${y - 2}L${CX + 8},${y - 1}L${CX + 4},${y + 8}L${CX},${y + 4.4}Z`, { fill: darken(c, .22) }) + path(`M${CX - 8},${y - 1}L${CX - 3.4},${y - 2}L${CX},${y + 4.4}L${CX - 4},${y + 8}Z`, { fill: lighten(c, .16) }) + evenLine(`M${CX - 8},${y - 1}L${CX - 3.4},${y - 2}H${CX + 3.4}L${CX + 8},${y - 1}M${CX - 3.4},${y - 2}L${CX},${y + 4.4}L${CX + 3.4},${y - 2}`, lineOf(c), .7, { opacity: .5 }), { 'clip-path': env.ctx.clip(d) }) + circ(CX - 3, y - 4.4, 1.3, { fill: '#fff' }) + glitter([[CX + 9, y - 8, 4]], '#fff', .95);
    } },
);

ITEMS.acc.push(
  { id: 'suspenders', name: '复古背带', c1: '#7a2a32', pat: 'none', pc: '#ffffff', layer: 'accMid', tags: ['vintage', 'workwear', 'classic', 'preppy'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, lc = lineOf(c), th = lighten(c, .5), hide = '#8a5632', brass = '#dcb95c', a = K.sh - 23.6, b = K.sh - 12.4, X = (s, d) => X_(s, d);
      const strap = s => {
        const at = y => { const k = clamp((y - 299) / 99, 0, 1); return [lerp(a, 20.8, k), lerp(b, 32, k)]; }, m = y => (at(y)[0] + at(y)[1]) / 2, lean = s * (m(300) - m(400)) / 100 * 57.3 * -1;
        const d = sideD([[a, 297.6, 1], [b, 300.8, 1], [at(346)[1] + .8, 346], [32, 398, 1], [20.8, 398, 1], [at(346)[0] + .8, 346]], s);
        const row = q => `M${X(s, lerp(...at(302), q))},302Q${X(s, lerp(...at(346), q) + .8)},346 ${X(s, lerp(...at(396), q))},396`;
        // leather ends that split in two and button onto the waistband
        const tab = sideD([[18.4, 390, 1], [26.4, 393.6], [34.4, 390, 1], [34, 398], [36.6, 412], [35.8, 420], [32.4, 421.4], [29.8, 417], [27.8, 405, 1], [25, 405, 1], [23, 417], [20.4, 421.4], [17, 420], [16.2, 412], [18.8, 398]], s);
        return path(d, shadowFill(.15, { transform: 'translate(1.6,2)' })) + bit(ctx, d, c, { pat: it.patUrl, sw: 2.1, edge: .6, extra: path(sideD([[at(300)[1] - 3.4, 296, 1], [29, 400, 1], [40, 400, 1], [b + 9, 296, 1]], s), shadowFill(s > 0 ? .11 : .05)) + evenLine(row(.5), th, 1.5, { opacity: .55 }) + stitch(row(.17) + row(.83), th, .85, { opacity: .8 }) })
          + path(tab, shadowFill(.15, { transform: 'translate(1,2)' })) + bit(ctx, tab, hide, { sw: 1.9, edge: .7, extra: stitch(sideD([[20.6, 393], [21, 400], [19.4, 412]], s, false) + sideD([[32.2, 393], [32, 400], [33.6, 412]], s, false), '#f0cf96', .9) }) + btns([[X(s, 19.8), 416], [X(s, 33), 416]], '#4a2f22', 2.5)
          + buckle(X(s, m(352) + .6), 352, 14.4, 8.4, brass, { turn: r1(lean), sw: 1.6 }) + buckle(X(s, 26.4), 389.6, 14.4, 4, brass, { bar: false, sw: 1.3 });
      };
      return both(strap);
    } },
  { id: 'belt', name: '复古皮带', c1: '#6b3f26', c2: '#d8b45a', pat: 'none', pc: '#ffffff', layer: 'belt', tags: ['vintage', 'workwear', 'classic', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, m = it.c2, lc = lineOf(c), th = lighten(c, .5), w = Math.max(K.wa, torsoHalfAt(K, 416)) + 3.8, R = (y, dx = 0) => [[0, y + 2.4], [w * .5, y + 1.8], [w + dx, y + .3, 1]], yA = x => 2.4 * (1 - (x / w) ** 2), L = K.loops;
      const band = bandD(R(410), R(421.8, .7)), row = (y, a, b) => `M${r1(CX + a)},${r1(y + yA(a))}Q${r1(CX + (a + b) / 2)},${r1(y + yA((a + b) / 2) + .6)} ${r1(CX + b)},${r1(y + yA(b))}`;
      // the end comes out of the buckle, runs through its loop and stops short of the side
      const tip = smooth([[CX + 8, 411.6 + yA(8), 1], [CX + 26, 411.3 + yA(26)], [CX + 33, 414.6 + yA(33)], [CX + 33.4, 418 + yA(33)], [CX + 26, 421 + yA(26)], [CX + 8, 421.4 + yA(8), 1]]);
      const loop = x => { const y = 408.6 + yA(x), d = `M${r1(CX + x - 2.4)},${r1(y)}h4.8v15.4h-4.8z`; return path(d, shadowFill(.15, { transform: 'translate(1.2,1)' })) + flat(d, L.col, lineOf(L.col), 1.5, { light: .9 }); };
      return path(band, shadowFill(.15, { transform: 'translate(.8,3.2)' })) + bit(ctx, band, c, { sw: 2.2, edge: .7, extra: stitch(row(412.4, -w, -11) + row(419.6, -w, -11) + row(412.4, 11, w) + row(419.6, 11, w), th, .9) + path(`M${CX + w - 9},404h16v26h-18z`, shadowFill(.12)) + sheen([[CX - w * .8, 414.6, CX - w * .42, 416, 1.2]], .3) })
        + path(tip, shadowFill(.15, { transform: 'translate(1.4,1.6)' })) + bit(ctx, tip, lighten(c, .04), { sw: 1.8, edge: .8, extra: stitch(`M${CX + 9},${413.6 + yA(9)}L${CX + 26},${413.2 + yA(26)}Q${CX + 31.4},${415} ${CX + 31.4},${417.6}Q${CX + 31},${419.4} ${CX + 26},${419.4 + yA(26)}L${CX + 9},${419.6 + yA(9)}`, th, .85) + path(disc(CX + 15, 416.5 + yA(15), 1.05) + disc(CX + 27, 416.3 + yA(27), 1.05), { fill: lc }) })
        + (L ? L.at.filter(x => Math.abs(x) > 14).map(loop).join('') : path(`M${CX + 18.6},409.8h5v14.4h-5z`, shadowFill(.15, { transform: 'translate(1,1)' })) + flat(`M${CX + 18.6},409.8h5v14.4h-5z`, c, lc, 1.6, { light: .9 }))
        + buckle(CX, 418, 19, 15.6, m, { sw: 2.7, bar: false }) + evenLine(`M${CX - 8.6},418.2H${CX + 10.4}`, lineOf(m), 4) + evenLine(`M${CX - 8.6},418.2H${CX + 10.4}`, m, 2) + evenLine(`M${CX - 8},417.6H${CX + 9}`, '#fff6d8', .8);
    } },
  { id: 'watch', name: '复古腕表', c1: '#d8b45a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', layer: 'accMid', tags: ['classic', 'vintage', 'office', 'preppy'], draw: () => '' },
  { id: 'crossbody', name: '帆布斜挎包', c1: '#c08a4a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', layer: 'accTop', tags: ['workwear', 'casual', 'vintage', 'street'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, h = it.c2, lc = lineOf(c), hl = lineOf(h), th = lighten(h, .5), brass = '#dcb95c', bx = CX - K.hi - 33, by = 437, W = 57, ex = bx + W - 5;
      const sd = `M${CX + K.sh - 14},296Q${CX + 6},366 ${ex},${by - 2}`, web = mix(h, c, .22);
      const strap = onBody(env, path(sd, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 9, opacity: shadowAt(.15), style: MULTIPLY, transform: 'translate(2.4,2.4)' }) + evenLine(sd, lineOf(web), 10.4, { 'stroke-linecap': 'butt' }) + evenLine(sd, web, 7.6, { 'stroke-linecap': 'butt' }) + path(sd, { fill: 'none', stroke: lighten(web, .22), 'stroke-width': 5, 'stroke-dasharray': '1.1 2.3', opacity: .7 }) + evenLine(sd, lighten(web, .34), 1, { transform: 'translate(-2.6,-1.6)', opacity: .7 }));
      const body = smooth([[bx + 2, by, 1], [bx + W - 2, by, 1], [bx + W + .8, by + 20], [bx + W, by + 42], [bx + W - 5, by + 47], [bx + W / 2, by + 48.4], [bx + 5, by + 47], [bx, by + 42], [bx - .8, by + 20]]);
      const flap = smooth([[bx - .6, by - 2.4, 1], [bx + W / 2, by - 4], [bx + W + .6, by - 2.4, 1], [bx + W + 1.4, by + 12], [bx + W, by + 24], [bx + W - 6, by + 28], [bx + W / 2, by + 30], [bx + 6, by + 28], [bx, by + 24], [bx - 1.4, by + 12]]);
      const latch = x => { const d = `M${x - 3.6},${by - 2.6}h7.2v32l-3.6,3.6l-3.6,-3.6z`; return path(d, shadowFill(.15, { transform: 'translate(1,1.6)' })) + bit(ctx, d, h, { sw: 1.7, edge: .8, extra: stitch(`M${x - 1.9},${by}v28M${x + 1.9},${by}v28`, th, .8) }) + buckle(x, by + 21.6, 10, 7.6, brass, { sw: 1.7 }); };
      return strap + rimLine(disc(ex, by - 1, 4.2), brass, 1.8) + path(body, shadowFill(.16, { transform: 'translate(2.4,3)' })) + bit(ctx, body, shadeOf(c, .06), { sw: 2.3, edge: .3, extra: path(`M${bx - 4},${by + 26}Q${bx + W / 2},${by + 37} ${bx + W + 4},${by + 26}V${by + 34}Q${bx + W / 2},${by + 41} ${bx - 4},${by + 34}Z`, shadowFill(.14)) + stitch(`M${bx + 3.4},${by + 24}V${by + 40}Q${bx + 4},${by + 43.6} ${bx + 8},${by + 44}Q${bx + W / 2},${by + 45.4} ${bx + W - 8},${by + 44}Q${bx + W - 4},${by + 43.6} ${bx + W - 3.4},${by + 40}V${by + 24}`, lighten(c, .5), .95) + path(`M${bx + W - 9},${by}h14v52h-19q6,-26 5,-52Z`, shadowFill(.11)) })
        + bit(ctx, flap, c, { pat: it.patUrl, sw: 2.3, edge: .5, extra: path(`M${bx + W - 8},${by - 6}h14v38h-17q4,-18 3,-38Z`, shadowFill(.11)) + crease(bx + 8, by + 3, bx + 25, by + 12, 5, -2, .08) }) + evenLine(smooth([[bx + W + .2, by + 15], [bx + W - .6, by + 23], [bx + W - 6, by + 27.4], [bx + W / 2, by + 29.4], [bx + 6, by + 27.4], [bx + .6, by + 23], [bx - .2, by + 15]], false), h, 2.6) + stitch(smooth([[bx + W - 4, by + 6], [bx + W - 4.6, by + 20], [bx + W - 8, by + 23.6], [bx + W / 2, by + 25.6], [bx + 8, by + 23.6], [bx + 4.6, by + 20], [bx + 4, by + 6]], false), lighten(c, .5), .95)
        + latch(bx + 13.6) + latch(bx + W - 13.6) + pawMark(bx + W / 2, by + 11.6, 3.6, h);
    } },
  { id: 'pins', name: '徽章别针', c1: '#ff6f91', pat: 'none', pc: '#ffffff', layer: 'accTop', tags: ['cute', 'street', 'casual'],
    draw: (env, it) => {
      const { K } = env, x = CX - K.ch + 15, gold = '#dcb95c', gl = lineOf(gold);
      // enamel in a metal rim: the rim, the colour, a gloss across the top
      const pin = (d, c, on = '', gx = 0, gy = 0) => path(d, shadowFill(.18, { transform: 'translate(1,2)' })) + path(d, { fill: gold, stroke: gl, 'stroke-width': 4.4, 'stroke-linejoin': 'round' }) + path(d, { fill: c, stroke: gold, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + on + path(`M${r1(gx - 4)},${r1(gy - .6)}Q${r1(gx - 3.4)},${r1(gy - 4)} ${r1(gx + .4)},${r1(gy - 4.2)}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .9 });
      const a = [x, 348], b = [x + 16, 360.4], q = [x - 1, 371.4];
      return pin(disc(...a, 8), '#ffd45e', circ(a[0] - 2.7, a[1] - .8, 1.25, { fill: '#3a2a26' }) + circ(a[0] + 2.7, a[1] - .8, 1.25, { fill: '#3a2a26' }) + evenLine(`M${a[0] - 3.6},${a[1] + 2.4}Q${a[0]},${a[1] + 6} ${a[0] + 3.6},${a[1] + 2.4}`, '#3a2a26', 1.3) + circ(a[0] - 4.8, a[1] + 2.2, 1.1, { fill: '#ff9b7a', opacity: .8 }) + circ(a[0] + 4.8, a[1] + 2.2, 1.1, { fill: '#ff9b7a', opacity: .8 }), a[0] - 1, a[1] - 2.4)
        + pin(heartD(b[0], b[1], 7), it.c1, '', b[0] - .8, b[1]) + pin(starD(q[0], q[1], 9, .58), '#5fb4ff', '', q[0], q[1] + .8);
    } },
);

/* ---------- held items: draw(env, it, at, arm) — at = paw center ----------
   The paw is drawn over them, so everything is built around the fist: fistR is how far it covers above and below the
   grip (and to the sides), and the part one recognises a thing by has to lie outside of that (test/held.py). */
const fistR = K => (K.arm + 1.6) * 1.4;
/* one ball of ice cream: a dome whose lower edge melts over what it sits on */
function scoopD(x, y, r) {
  const p = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * .96, k === 0 || k === 8]); }
  for (const [u, v, c] of [[.86, .4], [.58, .24, 1], [.3, .52], [0, .26, 1], [-.32, .44], [-.6, .22, 1], [-.88, .36]]) p.push([x + u * r, y + v * r, c]);
  return smooth(p);
}
/* shade on something round: a crescent on the side away from the light */
const roundShade = (x, y, r, k = .14) => path(`${disc(x, y, r * 1.12)}${disc(x - r * .26, y - r * .26, r * .98)}`, shadowFill(k, { 'fill-rule': 'evenodd' }));
/* the glint on it */
const glint = (x, y, r, op = .8, a = -34) => ell(x - r * .42, y - r * .48, r * .27, r * .16, { fill: '#fff', opacity: op, transform: `rotate(${a} ${r1(x - r * .42)} ${r1(y - r * .48)})` }) + circ(x - r * .68, y - r * .12, r * .07, { fill: '#fff', opacity: op * .8 });
/* wood: a few long lines of grain */
const grain = (d, c) => evenLine(d, darken(c, .3), .8, { opacity: .5 });
ITEMS.held.push(
  { id: 'icecream', name: '双球冰淇淋', c1: '#ffb3c8', c2: '#bfe8d6', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['cute', 'summer', 'sweet'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), rim = y - r - 9, tip = y + r + 11, w = 13.8, cw = '#eab765', cl = lineOf(cw); let gr = '', lt = '';
      for (let i = -6; i <= 6; i++) { gr += `M${x + i * 6 - 16},${rim}L${x + i * 6 + 16},${tip}M${x + i * 6 + 16},${rim}L${x + i * 6 - 16},${tip}`; lt += `M${x + i * 6 - 14.8},${rim}L${x + i * 6 + 17.2},${tip}`; }
      const cone = bit(ctx, `M${x - w},${rim}L${x + w},${rim}L${x + 2.4},${tip - 1.5}Q${x},${tip + 1.5} ${x - 2.4},${tip - 1.5}Z`, cw, { sw: 2.2, edge: .3, extra: evenLine(lt, '#ffe2a6', 1, { opacity: .7 }) + evenLine(gr, '#a76a2c', 1.1, { opacity: .8 }) + path(`M${x + w * .3},${rim}H${x + w + 3}L${x},${tip + 3}Z`, shadowFill(.12)) });
      const lip = bit(ctx, `M${x - w - 1.8},${rim - 3.4}Q${x},${rim - 1} ${x + w + 1.8},${rim - 3.4}L${x + w + .4},${rim + 4}Q${x},${rim + 6.4} ${x - w - .4},${rim + 4}Z`, '#f3cb84', { sw: 2, edge: .8, extra: evenLine(Array.from({ length: 9 }, (_, i) => `M${r1(x - w + i * 3.45)},${rim - 4}l1,12`).join(''), '#b9803a', .9, { opacity: .6 }) });
      const ball = (cy, q, col, bits) => bit(ctx, scoopD(x, cy, q), col, { sw: 2.2, edge: .1, extra: bits + roundShade(x, cy, q, .14) + ln(`M${x - q * .5},${r1(cy + q * .05)}q${r1(q * .2)},${r1(q * .16)} ${r1(q * .44)},${r1(q * .04)}M${r1(x + q * .1)},${r1(cy - q * .5)}q${r1(q * .22)},${r1(q * .12)} ${r1(q * .4)},${r1(q * .04)}`, lineOf(col), 1.1, { opacity: .32 }) + glint(x, cy, q) });
      const chips = path([[-6, -3.4], [3, -8], [7, .4], [-1.4, 2], [-9, 2], [4.4, -2.4]].map(([a, b]) => `M${r1(x + a)},${r1(rim - 8 + b)}l2.8,-1.4l1,1.9l-2.8,1.4z`).join(''), { fill: '#5b3a2c' });
      const spr = [['#fff3a8', -6, -3, 40], ['#7ecbe8', -1, -7.4, -20], ['#ffffff', 5, -4, 60], ['#a5dd9b', 1.4, -.6, 10], ['#ff7d9d', 8, .6, -50], ['#7ecbe8', -8.4, 1.6, -10]].map(([c, a, b, t]) => `<rect x="-2.1" y="-.8" width="4.2" height="1.6" rx=".8" fill="${c}" stroke="${lineOf(c)}" stroke-width=".5" transform="translate(${r1(x + a)},${r1(rim - 25 + b)}) rotate(${t})"/>`).join('');
      const wf = '#dc9f58', wl = lineOf(wf), wafer = g(path('M-3.2,-15h6.4v30h-6.4z', { fill: wf, stroke: wl, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + evenLine('M-3,-8L3,-12M-3,-2L3,-6M-3,4L3,0M-3,10L3,6', '#8a5226', 1.3) + ell(0, -15, 3.2, 1.5, { fill: '#8a5226', stroke: wl, 'stroke-width': 1.2 }), { transform: `translate(${x + 13.6},${rim - 33}) rotate(27)` });
      return cone + wafer + ball(rim - 6, 14.2, it.c2, chips) + lip + ball(rim - 24.4, 12.8, it.c1, spr) + ln(`M${x + .6},${rim - 42}Q${x + 1.6},${rim - 49} ${x + 8},${rim - 52}`, '#3a7a3a', 1.9) + circ(x - .4, rim - 39.6, 4.9, { fill: '#e63946', stroke: '#6b1420', 'stroke-width': 1.7 }) + path(`M${x + 3.6},${rim - 41}A4,4 0 0 1 ${x - 1.6},${rim - 35.8}Q${x + 2.6},${rim - 37} ${x + 3.6},${rim - 41}Z`, { fill: '#b31f30' }) + circ(x - 2, rim - 41.2, 1.4, { fill: '#fff', opacity: .9 });
    } },
  { id: 'boba', name: '珍珠奶茶', c1: '#e8c9a8', c2: '#ff8fab', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['cute', 'casual', 'sweet', 'street'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), big = Math.max(0, r - 20) * .5, t = y - r - 18 - big, b = y + r + 12 + big * .6, w = 16 + big * .3, v = 12.6 + big * .3, c = it.c1, lid = '#fffaf2', ll = lineOf(lid), P = [[-8.8, 4.4], [-3, 3.8], [2.8, 4.6], [8.6, 3.9], [-6, 9], [0, 9.4], [5.8, 8.8], [-9.4, 11.6], [9.2, 11]];
      const pearls = path(P.map(([a, d]) => disc(x + a, b - d, 3.05)).join(''), { fill: '#3a2220', stroke: '#1f1012', 'stroke-width': .8 }) + path(P.map(([a, d]) => disc(x + a - 1, b - d - 1.1, .85)).join(''), { fill: '#fff', opacity: .65 });
      // syrup running down inside the cup
      const syrup = path(`M${x - 17},${t + 7}Q${x - 13},${t + 12} ${x - 12.6},${t + 26}Q${x - 11},${t + 16} ${x - 8.6},${t + 9}Q${x - 5},${t + 12} ${x - 4.4},${t + 20}Q${x - 3},${t + 12} ${x},${t + 8.6}Q${x + 5},${t + 12} ${x + 5.4},${t + 24}Q${x + 7},${t + 13} ${x + 9.6},${t + 9}Q${x + 13},${t + 14} ${x + 12.4},${t + 30}L${x + 18},${t + 30}V${t + 5}H${x - 17}Z`, { fill: '#8a4f2c', opacity: .5 });
      const cup = bit(ctx, `M${x - w},${t}L${x + w},${t}L${x + v},${b - 3}Q${x + v - .4},${b} ${x + v - 3.6},${b}L${x - v + 3.6},${b}Q${x - v + .4},${b} ${x - v},${b - 3}Z`, c, { sw: 2.2, edge: .2, extra: syrup + path(`M${x - 20},${t}H${x + 20}V${t + 6}Q${x + 13},${t + 10} ${x + 7},${t + 7}T${x - 5},${t + 7}T${x - 20},${t + 7}Z`, { fill: lighten(c, .7) }) + pearls + path(`M${x + w * .5},${t}H${x + w + 4}V${b + 2}H${x + v * .5}Z`, shadowFill(.11)) + path(`M${x - w + 3},${t + 2}L${x - w + 6.4},${t + 2}L${x - v + 5},${b - 4}L${x - v + 3},${b - 4}Z`, { fill: '#fff', opacity: .5 }) });
      const sx = [x + 2, t - 4], ex = [x + 9, t - 33], sc = it.c2, straw = cord(`M${sx}L${ex}`, sc, 5, { cap: 'butt', hi: false }) + path(Array.from({ length: 5 }, (_, i) => { const k = .1 + i * .19, a = [lerp(sx[0], ex[0], k), lerp(sx[1], ex[1], k)]; return `M${r1(a[0] - 2.6)},${r1(a[1] + 1.2)}l5,-1.4l.6,2.6l-5,1.4z`; }).join(''), { fill: '#fff', opacity: .85 }) + evenLine(`M${sx[0] - 1.4},${sx[1]}L${ex[0] - 1.4},${ex[1] + 1}`, '#fff', 1, { opacity: .6 }) + ell(ex[0], ex[1], 2.6, 1.2, { fill: darken(sc, .3), stroke: lineOf(sc), 'stroke-width': 1.2, transform: `rotate(14 ${ex})` });
      const dm = `M${x - w + .5},${t}C${x - w + 1},${t - 16} ${x + w - 1},${t - 16} ${x + w - .5},${t}Z`, foam = path(smooth([[x - 12, t, 1], [x - 11, t - 5], [x - 6, t - 5.6], [x - 3, t - 8.6], [x + 3, t - 8], [x + 6, t - 5.6], [x + 11, t - 5], [x + 12, t, 1]]), { fill: '#fffaf0', stroke: '#b9a48c', 'stroke-width': 1 });
      return straw + path(dm, { fill: '#fff', opacity: .55 }) + foam + path(dm, { fill: 'none', stroke: ll, 'stroke-width': 2, 'stroke-linejoin': 'round' }) + ln(`M${x - w + 4.6},${t - 3.6}Q${x - w + 6.6},${t - 9.4} ${x - 5},${t - 10.6}`, '#fff', 1.9) + cup + flat(`M${x - w - 2},${t - 2.4}H${x + w + 2}V${t + 2.2}H${x - w - 2}Z`, lid, ll, 1.8);
    } },
  { id: 'coffee', name: '外带咖啡', c1: '#fffaf2', c2: '#8a5a3c', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['casual', 'office', 'classic', 'autumn'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), big = Math.max(0, r - 20) * .6, t = y - r - 19 - big, b = y + r + 12 + big * .6, w = 14.8 + big * .3, v = 10.6 + big * .3, X = (q, s) => r1(x + s * lerp(w, v, (q - t) / (b - t))), s0 = y - r - 3, s1 = y + r - 4, kc = it.c2, lc2 = '#f6f0e6', ll = lineOf(lc2);
      const cup = bit(ctx, `M${x - w},${t}L${x + w},${t}L${x + v},${b - 1.6}Q${x},${b + 1.4} ${x - v},${b - 1.6}Z`, it.c1, { sw: 2.2, edge: .2, pat: it.patUrl, extra: path(`M${x + w * .46},${t}H${x + w + 4}V${b + 3}H${x + v * .4}Z`, shadowFill(.13)) + path(`M${x - w - 2},${t}H${x + w + 2}V${t + 4}Q${x},${t + 7.6} ${x - w - 2},${t + 4}Z`, shadowFill(.13)) + pawMark(x - 5.4, b - 5, 2, kc) + pawMark(x + 4.4, b - 5, 2, kc) });
      const wrap = bit(ctx, `M${X(s0, -1) - .8},${s0}Q${x},${s0 + 2.6} ${X(s0, 1) + .8},${s0}L${X(s1, 1) + .8},${s1}Q${x},${s1 + 2.6} ${X(s1, -1) - .8},${s1}Z`, kc, { sw: 1.9, edge: .8, extra: evenLine(Array.from({ length: 9 }, (_, i) => { const k = -1 + i * .25; return `M${r1(x + k * w)},${s0 - 1}L${r1(x + k * (v + 1.4))},${s1 + 3}`; }).join(''), darken(kc, .3), .9, { opacity: .5 }) + path(`M${x + w * .4},${s0}H${x + w + 4}V${s1 + 4}H${x + v * .4}Z`, shadowFill(.13)) });
      const lid = bit(ctx, `M${x - w - 2.4},${t + 1.8}L${x - w - 2.4},${t - 3}L${x - w + 1.2},${t - 4.6}L${x - w + 2.4},${t - 9.6}Q${x},${t - 12} ${x + w - 2.4},${t - 9.6}L${x + w - 1.2},${t - 4.6}L${x + w + 2.4},${t - 3}L${x + w + 2.4},${t + 1.8}Q${x},${t + 4.6} ${x - w - 2.4},${t + 1.8}Z`, lc2, { sw: 2.1, edge: .4, extra: path(`M${x + w * .4},${t - 13}H${x + w + 5}V${t + 6}H${x + w * .3}Z`, shadowFill(.12)) + ln(`M${x - w + 1},${t - 4.4}Q${x},${t - 1.8} ${x + w - 1},${t - 4.4}`, ll, 1.5, { opacity: .65 }) + evenLine(`M${x - w - 2},${t - 1}Q${x},${t + 2} ${x + w + 2},${t - 1}`, ll, .8, { opacity: .35 }) + ell(x + 5, t - 8.6, 2.6, 1, { fill: ll }) });
      const st = `M${x - 4},${t - 16}q5,-5 .6,-11q-3.6,-5 1,-9.6M${x + 5},${t - 17}q4,-4.6 .4,-9.4q-2.8,-4 .8,-7.6`;
      return evenLine(st, '#fffaf2', 3.4, { opacity: .85 }) + ln(st, '#b3a3c2', 1.6, { opacity: .85 }) + cup + wrap + lid;
    } },
  { id: 'camera', name: '复古相机', c1: '#2b2a30', c2: '#d9d2c4', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['vintage', 'casual', 'street'],
    draw: (env, it, at) => {
      const { ctx, K } = env, r = fistR(K), x = at.x - r - 14, y = at.y - 4, c = it.c1, m = it.c2, lc = lineOf(c), lx = x - 1, ly = y + 1.4;   // held by its right end, the lens clear of the fingers
      const hide = path(`M${x - 32},${y - 8.4}H${x + 32}V${y + 11}H${x - 32}Z`, { fill: c }) + path((() => { let d = ''; for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) d += `M${r1(x - 29 + i * 3 + (j % 2) * 1.5)},${r1(y - 6 + j * 2.7)}h.01`; return d; })(), { fill: 'none', stroke: lighten(c, .3), 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: .65 });
      const body = bit(ctx, smooth([[x - 27, y - 15, 1], [x - 12.6, y - 15.6, 1], [x - 9, y - 23, 1], [x + 7, y - 23, 1], [x + 10.6, y - 15.6, 1], [x + 27, y - 15, 1], [x + 28.6, y], [x + 27, y + 17, 1], [x, y + 18], [x - 27, y + 17, 1], [x - 28.6, y]]), m, { sw: 2.3, edge: .5, extra: hide + evenLine(`M${x - 32},${y - 8.4}H${x + 32}M${x - 32},${y + 11}H${x + 32}`, lc, 1.3) + path(`M${x + 12},${y - 26}h20v48h-24q6,-24 4,-48Z`, shadowFill(.11)) });
      const dial = (dx, w, h, col, n) => flat(`M${x + dx},${y - 15 - h}h${w}v${h + .6}h${-w}z`, col, lc, 1.5) + evenLine(Array.from({ length: n }, (_, i) => `M${r1(x + dx + (i + 1) * w / (n + 1))},${y - 14 - h}v${h - 1}`).join(''), lc, .7, { opacity: .6 });
      const lens = path(disc(lx + 1.4, ly + 2, 13.4), shadowFill(.18)) + circ(lx, ly, 13.2, { fill: mix(m, '#ffffff', .3), stroke: lc, 'stroke-width': 2.1 }) + path(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.283; return `M${r1(lx + Math.cos(a) * 10.8)},${r1(ly + Math.sin(a) * 10.8)}L${r1(lx + Math.cos(a) * 12.4)},${r1(ly + Math.sin(a) * 12.4)}`; }).join(''), { fill: 'none', stroke: lc, 'stroke-width': .8, opacity: .55 }) + circ(lx, ly, 9.6, { fill: '#26262e', stroke: lc, 'stroke-width': 1.2 }) + circ(lx, ly, 6.8, { fill: '#3f5a86', stroke: '#14141b', 'stroke-width': 1 }) + path(`M${lx - 6},${ly + 2}A6.4,6.4 0 0 0 ${lx + 5.6},${ly + 3}Q${lx},${ly + 6} ${lx - 6},${ly + 2}Z`, { fill: '#8a6fb0', opacity: .8 }) + circ(lx, ly, 3, { fill: '#1c2438' }) + path(`M${lx - 5.4},${ly - 1.4}A5.6,5.6 0 0 1 ${lx - .4},${ly - 5.4}`, { fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: .9 }) + circ(lx + 2.8, ly + 2.8, 1.1, { fill: '#fff', opacity: .75 });
      const st = `M${x - 26.4},${y - 12}q-8,2 -7,11q1,8 -3.6,16q-4,8 2,14`;
      return cord(st, '#8a5636', 3.6) + dial(-24, 10, 5.6, mix(m, '#8d8578', .35), 5) + dial(14, 6.6, 4, '#c8374b', 2) + body + bit(ctx, `M${x - 5.6},${y - 20.6}h10.4v4.4h-10.4z`, '#6b7fa3', { sw: 1.3, edge: .3 }) + circ(x + 20, y - 11.8, 1.7, { fill: '#2a2a33', stroke: lc, 'stroke-width': .9 }) + studs([[x - 26.4, y - 11.6]], m, 1.9) + lens;
    } },
  { id: 'balloon', name: '爱心气球', c1: '#ff4f8b', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['cute', 'party', 'sweet'],
    draw: (env, it, { x, y }) => {
      const { ctx } = env, c = it.c1, lc = lineOf(c), bx = Math.min(x + 34, 366), by = 120, line = `M${x + 1},${y + 24}C${x - 5},${y + 12} ${x + 4},${y + 2} ${x + 4},${y - 6}C${x + 22},${y - 90} ${bx - 18},${by + 160} ${bx},${by + 37}`, heart = heartD(bx, by, 33);
      return evenLine(line, '#fffaf2', 2.8, { opacity: .6 }) + evenLine(line, '#7d6f8c', 1.3) + flat(`M${bx - 5},${by + 37}Q${bx - 1.4},${by + 31} ${bx - 1.2},${by + 28}H${bx + 1.2}Q${bx + 1.4},${by + 31} ${bx + 5},${by + 37}Q${bx},${by + 34.6} ${bx - 5},${by + 37}Z`, c, lc, 1.7)
        + bit(ctx, heart, c, { sw: 2.5, edge: .1, extra: path(`${heart}${shiftPath(heart, -6, -6)}`, shadowFill(.15, { 'fill-rule': 'evenodd' })) + path(smooth([[bx - 21, by + 2], [bx - 23, by - 10], [bx - 16, by - 18], [bx - 9, by - 18.4], [bx - 14, by - 13], [bx - 17, by - 6]]), { fill: '#fff', opacity: .62 }) + ell(bx - 19, by + 8, 2, 3, { fill: '#fff', opacity: .5, transform: `rotate(-24 ${bx - 19} ${by + 8})` }) + path(`M${bx + 8},${by + 20}Q${bx + 21},${by + 10} ${bx + 25},${by - 5}Q${bx + 27},${by + 10} ${bx + 10},${by + 23}Z`, { fill: '#fff', opacity: .28 }) + ln(`M${bx},${by - 14}Q${bx - .6},${by - 8} ${bx - 2},${by - 5}`, lc, 1.5, { opacity: .5 }) }) + ribbonBow(ctx, bx, by + 40, .36, '#fff3f7', { sw: 1.5, tail: .8 });
    } },
  { id: 'bouquet', name: '花束', c1: '#ff8fab', c2: '#fff6e6', grip: 'front', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'nature', 'party'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), T = y - r - 24, c = it.c1, p = it.c2, pl = lineOf(p), rb = '#ff6f91', l2 = '#86bf74';
      // stems and paper meet in the paws; the flowers stand clear above them
      const sheet = bit(ctx, smooth([[x - 7, y + 8, 1], [x - 26, T + 14], [x - 40, T - 3, 1], [x - 28, T - 5], [x - 18, T - 13, 1], [x, T - 7], [x + 18, T - 14, 1], [x + 28, T - 5], [x + 41, T - 2, 1], [x + 26, T + 14], [x + 7, y + 8, 1]]), shadeOf(p, .08), { sw: 2.2, edge: .4, pat: it.patUrl });
      const fold = bit(ctx, smooth([[x - 7, y + 10, 1], [x - 24, T + 18], [x - 35, T + 5, 1], [x - 16, T + 15], [x + 3, T + 20, 1], [x + 18, T + 14], [x + 36, T + 6, 1], [x + 24, T + 18], [x + 7, y + 10, 1]]), p, { sw: 2.2, edge: .7, pat: it.patUrl, extra: path(`M${x + 3},${T + 20}L${x + 1},${y + 8}L${x + 9},${y + 10}L${x + 40},${T + 4}Z`, shadowFill(.09)) + ln(`M${x + 3},${T + 20}L${x + 1},${y + 6}M${x - 15},${T + 17}L${x - 5},${y + 4}M${x - 24},${T + 16}L${x - 6},${y + 6}M${x + 20},${T + 15}L${x + 6},${y + 4}`, pl, 1.4, { opacity: .5 }) + evenLine(`M${x - 34},${T + 8}Q${x - 14},${T + 19} ${x + 3},${T + 23.4}Q${x + 20},${T + 18} ${x + 35},${T + 9}`, c, 1.3, { opacity: .55 }) });
      const tail = (s, L) => bit(ctx, smooth([[x + s * 1, y + r - 5, 1], [x + s * 8, y + r + 6], [x + s * 13, y + r + L, 1], [x + s * 8, y + r + L - 4, 1], [x + s * 5, y + r + L + 2, 1], [x + s * 1.4, y + r + 8], [x - s * 1.4, y + r - 3, 1]]), rb, { sw: 1.8, edge: .6 });
      const mist = (mx, my) => { const q = [[0, 0], [-4, -5], [3, -6], [7, -1], [-7, 1], [0, -10]]; return evenLine(q.slice(1).map(([a, b]) => `M${mx},${my + 6}L${mx + a},${my + b}`).join(''), '#7fa56f', .9) + path(q.map(([a, b]) => disc(mx + a, my + b, 1.9)).join(''), { fill: '#fffdf6', stroke: '#9c8fa8', 'stroke-width': .8 }); };
      return tail(-1, 22) + tail(1, 19) + sheet + mist(x - 27, T - 12) + mist(x + 30, T - 12) + mist(x + 11, T - 27) + leafAt(x - 22, T, 208) + leafAt(x + 23, T - 1, -26) + leafAt(x - 10, T - 16, 246, 16, l2) + leafAt(x + 10, T - 16, -66, 16, l2) + leafAt(x - 31, T + 4, 186, 13, l2) + leafAt(x + 31, T + 4, -4, 13, l2)
        + roseAt(x - 20, T - 8, 12, c) + roseAt(x + 21, T - 9, 12, lighten(c, .4)) + daisyAt(x + 1, T - 21, 11.4) + roseAt(x, T, 14, darken(c, .08)) + daisyAt(x - 18, T + 9, 7.6) + daisyAt(x + 19, T + 9, 7.6) + fold;
    } },
  { id: 'wand', name: '星星魔法棒', c1: '#ffd166', c2: '#ff8fc8', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cute', 'party'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), c = it.c1, q = it.c2, stick = '#fff4fa', a = `M${x - 3.4},${y + r + 9}L${x + 7},${y - r - 32}`, sx = x + 9, sy = y - r - 45;
      const ribbon = d => cord(d, q, 2.8, { ink: 2.2 });
      const spiral = path(Array.from({ length: 9 }, (_, i) => { const k = .06 + i * .105, px = lerp(x - 3.4, x + 7, k), py = lerp(y + r + 9, y - r - 32, k); return `M${r1(px - 2.2)},${r1(py + 1.6)}l4.2,-2.6l.4,2.8l-4.2,2.6z`; }).join(''), { fill: q });
      const star = starD(sx, sy, 18.4, .54), wing = s => bit(ctx, smooth([[sx + s * 12, sy + 4, 1], [sx + s * 19, sy - 4], [sx + s * 28, sy - 6.6, 1], [sx + s * 26.6, sy - .6], [sx + s * 24.6, sy + 1.6, 1], [sx + s * 24.6, sy + 5.4], [sx + s * 21, sy + 6.4, 1], [sx + s * 17.6, sy + 9.4], [sx + s * 11, sy + 8, 1]]), '#fffdf8', { sw: 1.7, edge: .1, extra: ln(`M${sx + s * 14},${sy + 4}Q${sx + s * 19},${sy - .6} ${sx + s * 24},${sy - 2}M${sx + s * 14},${sy + 6.4}Q${sx + s * 18},${sy + 4} ${sx + s * 21.6},${sy + 4}`, '#9c8fc0', 1.1, { opacity: .7 }) });
      return evenLine(a, lineOf(stick), 6.8) + evenLine(a, stick, 4) + spiral + evenLine(`M${x - 4.4},${y + r + 7}L${x + 5.8},${y - r - 31}`, '#fff', 1, { opacity: .8 }) + gem(x - 3.6, y + r + 11, 4.6, q)
        + ribbon(`M${sx - 2},${sy + 14}Q${sx - 20},${sy + 17} ${sx - 17},${sy + 28}Q${sx - 14},${sy + 34} ${sx - 21},${sy + 39}`) + ribbon(`M${sx - 1},${sy + 14}Q${sx + 14},${sy + 18} ${sx + 12},${sy + 28}Q${sx + 11},${sy + 35} ${sx + 17},${sy + 39}`) + wing(-1) + wing(1)
        + bit(ctx, star, c, { sw: 2.4, edge: .3, extra: path(`${star}${shiftPath(star, -3.6, -3.6)}`, shadowFill(.15, { 'fill-rule': 'evenodd' })) + evenLine(starD(sx, sy, 13, .54), lighten(c, .6), 1.2, { opacity: .9 }) + path(`M${sx - 10},${sy - 3.4}L${sx - 3.6},${sy - 5}L${sx - 1},${sy - 11.4}`, { fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .85 }) }) + gem(sx, sy + 1, 4.8, q, { d: heartD(sx, sy + 1.4, 5) }) + glitter([[sx - 25, sy - 12, 4.6], [sx + 25, sy - 15, 3.6], [sx + 30, sy + 14, 2.8], [sx - 31, sy + 8, 2.6], [sx + 2, sy - 27, 2.6]], '#fff', 1);
    } },
  { id: 'briefcase', name: '复古公文包', c1: '#7a4428', pat: 'none', pc: '#ffffff', grip: 'down', tags: ['classic', 'office', 'vintage', 'preppy'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 4, c = it.c1, lc = lineOf(c), brass = '#dcb95c', bl = lineOf(brass), th = lighten(c, .42), dk = darken(c, .2);
      const grip = `M${x - 20},${t + 1}Q${x - 21},${t - 12} ${x - 12},${t - 14}H${x + 12}Q${x + 21},${t - 12} ${x + 20},${t + 1}`;
      const box = smooth([[x - 35, t, 1], [x, t - 1], [x + 35, t, 1], [x + 39.6, t + 4], [x + 40.4, t + 26], [x + 39.6, t + 48], [x + 35, t + 52.6], [x, t + 53.6], [x - 35, t + 52.6], [x - 39.6, t + 48], [x - 40.4, t + 26], [x - 39.6, t + 4]]);
      const flap = smooth([[x - 41, t - 3, 1], [x + 41, t - 3, 1], [x + 41.4, t + 20], [x + 36, t + 25.4], [x, t + 28], [x - 36, t + 25.4], [x - 41.4, t + 20]]);
      const corner = (sx, sy) => { const X = x + sx * 40, Yc = t + (sy > 0 ? 53 : -1), d = `M${X},${Yc}h${-sx * 12}Q${X - sx * 11},${Yc - sy * 9} ${X},${Yc - sy * 11}Z`; return path(d, { fill: dk, stroke: lc, 'stroke-width': 1.2 }); };
      const strap = s => { const X = x + s * 21, d = `M${X - 4},${t - 2}h8v34q0,1.6 -1.4,2.4l-2.6,2l-2.6,-2q-1.4,-.8 -1.4,-2.4z`; return path(d, shadowFill(.15, { transform: 'translate(1.2,1.6)' })) + bit(ctx, d, dk, { sw: 1.7, edge: .9, extra: stitch(`M${X - 2},${t}v31M${X + 2},${t}v31`, th, .8) }) + buckle(X, t + 23, 11.4, 8.6, brass, { sw: 1.8 }) + circ(X, t + 29.4, .9, { fill: lc }); };
      return cord(grip, dk, 4.6) + stitch(`M${x - 11},${t - 14}H${x + 11}`, th, .9) + both(s => rimLine(disc(x + s * 20, t + 1.4, 3.2), brass, 1.8)) + bit(ctx, box, c, { sw: 2.6, edge: .4, extra: corner(-1, 1) + corner(1, 1) + path(`M${x - 44},${t + 20}Q${x},${t + 34} ${x + 44},${t + 20}V${t + 27}Q${x},${t + 38} ${x - 44},${t + 27}Z`, shadowFill(.15)) + stitch(`M${x - 24},${t + 49.4}H${x + 24}M${x - 37},${t + 28}V${t + 39}M${x + 37},${t + 28}V${t + 39}`, th, .95) + path(`M${x + 28},${t - 4}h18v62h-24q8,-28 6,-62Z`, shadowFill(.12)) + sheen([[x - 34, t + 34, x - 28, t + 48, 1.6]], .22) })
        + bit(ctx, flap, shadeOf(c, -.06), { sw: 2.2, edge: .6, extra: stitch(smooth([[x - 38, t + 1], [x - 37.6, t + 18], [x - 34, t + 22], [x, t + 24.6], [x + 34, t + 22], [x + 37.6, t + 18], [x + 38, t + 1]], false), th, .95) + path(`M${x + 29},${t - 6}h18v36h-22q5,-16 4,-36Z`, shadowFill(.12)) + sheen([[x - 33, t + 6, x - 8, t + 4, 2], [x - 31, t + 11, x - 16, t + 10, 1.2]], .26) }) + both(strap)
        + flat(`M${x - 5},${t + 21}h10v9.4q0,2 -2,2h-6q-2,0 -2,-2z`, brass, bl, 1.5) + circ(x, t + 25.4, 1.3, { fill: bl }) + evenLine(`M${x},${t + 25.4}v3`, bl, 1.3);
    } },
  { id: 'books', name: '皮带书本', c1: '#2f4e8a', c2: '#a23b4a', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['preppy', 'vintage', 'classic', 'cute'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 1, belt = '#7a4a2a', gold = '#e6c266', paper = '#f6eedb';
      // spines towards us, pages just showing at the right end; the pile is a little untidy
      const book = (dy, w, h, c, dx, deco) => { const l = x - w + dx, rr = x + w + dx, yy = t + dy, m = yy + h / 2;
        return bit(ctx, `M${l + 3},${yy}H${rr - 1}Q${rr},${yy} ${rr},${yy + 1}V${yy + h - 1}Q${rr},${yy + h} ${rr - 1},${yy + h}H${l + 3}Q${l - .6},${yy + h * .8} ${l - .6},${m}Q${l - .6},${yy + h * .2} ${l + 3},${yy}Z`, c, { sw: 2.2, edge: .4, extra: path(`M${rr - 8},${yy + 2.4}H${rr + 2}V${yy + h - 2.4}H${rr - 8}Z`, { fill: paper, stroke: lineOf(c), 'stroke-width': 1.1 }) + evenLine(`M${rr - 8},${r1(yy + h * .36)}H${rr}M${rr - 8},${r1(yy + h * .5)}H${rr}M${rr - 8},${r1(yy + h * .64)}H${rr}`, '#b9a37e', .7) + path(`M${l - 2},${m + 1}H${rr}V${yy + h + 1}H${l - 2}Z`, shadowFill(.1)) + evenLine(`M${l + 6},${yy + .6}v${h - 1.2}M${l + 9.4},${yy + .6}v${h - 1.2}M${rr - 13},${yy + .6}v${h - 1.2}`, gold, 1.1) + deco(l, rr, m) }); };
      const loop = `M${x - 6},${t + 2}Q${x - 9},${t - 10} ${x},${t - 15}Q${x + 9},${t - 10} ${x + 6},${t + 2}`;
      const strap = `M${x - 4.4},${t - 1}h8.4v41h-8.4z`;
      return cord(loop, belt, 3.4) + path(`M${x + 14},${t + 24}q3,10 -1,20l4,-2.4l3,3.4q3,-11 0,-21z`, { fill: '#e2566f', stroke: lineOf('#e2566f'), 'stroke-width': 1.5, 'stroke-linejoin': 'round' })
        + book(0, 28, 13, it.c1, 0, (l, rr, m) => path(starD(l + 15, m, 2.6, .5), { fill: gold })) + book(13, 25, 12, it.c2, 1.5, (l, rr, m) => path(disc(l + 14.6, m, 1.5), { fill: gold })) + book(25, 29, 14, '#3f6b4a', -.5, (l, rr, m) => path(`M${l + 15},${m - 3}l3,3l-3,3l-3,-3z`, { fill: gold }))
        + path(strap, shadowFill(.17, { transform: 'translate(1.6,1)' })) + bit(ctx, strap, belt, { sw: 1.8, edge: .8, extra: stitch(`M${x - 2.4},${t}v39M${x + 2},${t}v39`, lighten(belt, .5), .85) }) + buckle(x - .2, t + 19, 13, 9.4, gold, { sw: 2 });
    } },
  { id: 'racket', name: '木网球拍', c1: '#c9955a', c2: '#f6f0e1', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['preppy', 'sporty', 'vintage', 'summer'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), hx = x + 12, hy = y + r + 62, c = it.c1, lc = lineOf(c), rx = 23.4, ry = 32.4, wrap = '#8a5532', nv = '#23396b'; let str = '';
      for (let i = -4; i <= 4; i++) str += `M${hx + i * 5},${hy - 34}V${hy + 34}M${hx - 25},${hy + i * 7}H${hx + 25}`;
      const oval = k => `M${hx - rx - k},${hy}A${rx + k},${ry + k} 0 1 0 ${hx + rx + k},${hy}A${rx + k},${ry + k} 0 1 0 ${hx - rx - k},${hy}Z`, end = [hx - 3.4, hy - ry - 9], shaft = `M${x - 3},${y - 8}L${end}`, turn = Array.from({ length: 9 }, (_, i) => { const k = i / 9, px = lerp(x - 3, end[0], k), py = lerp(y - 8, end[1], k); return `M${r1(px - 3.4)},${r1(py + 2)}l6.6,-3.4`; }).join('');
      const neck = `M${hx - 3.4},${hy - ry - 11}L${hx - 15},${hy - ry + 8}M${hx - 3.4},${hy - ry - 11}L${hx + 9.4},${hy - ry + 2.6}`;
      return evenLine(shaft, lineOf(wrap), 9.8, { 'stroke-linecap': 'butt' }) + evenLine(shaft, wrap, 6.6, { 'stroke-linecap': 'butt' }) + evenLine(turn, lineOf(wrap), 1.2, { opacity: .7 }) + evenLine(turn, lighten(wrap, .4), .9, { opacity: .6, transform: 'translate(0,1.4)' })
        + path(oval(0), { fill: '#fffaf0', opacity: .3 }) + g(evenLine(str, lineOf(it.c2), 1.6, { opacity: .32, transform: 'translate(.8,1)' }) + evenLine(str, it.c2, 1.2), { 'clip-path': ctx.clip(oval(0)) }) + evenLine(neck, lc, 7.4) + evenLine(neck, c, 4.4) + evenLine(neck, lighten(c, .45), 1.1, { transform: 'translate(-1.1,-.4)' }) + evenLine(`M${hx - 11},${hy - ry + 3}Q${hx - 3},${hy - ry + 8} ${hx + 6},${hy - ry + 2}`, lc, 4.4) + evenLine(`M${hx - 11},${hy - ry + 3}Q${hx - 3},${hy - ry + 8} ${hx + 6},${hy - ry + 2}`, nv, 2)
        + path(oval(0), { fill: 'none', stroke: lc, 'stroke-width': 8.6 }) + path(oval(0), { fill: 'none', stroke: c, 'stroke-width': 5.2 }) + path(oval(1.1), { fill: 'none', stroke: darken(c, .24), 'stroke-width': .8, opacity: .7 }) + path(oval(-1.1), { fill: 'none', stroke: darken(c, .24), 'stroke-width': .7, opacity: .5 }) + path(`M${hx - rx - .8},${hy - 2}A${rx + 1},${ry + 1} 0 0 1 ${hx - 5},${hy - ry}`, { fill: 'none', stroke: lighten(c, .6), 'stroke-width': 1.4, 'stroke-linecap': 'round' })
        + [-1, 1].map(s => { const q = u => [r1(hx + s * Math.cos(u) * rx), r1(hy + Math.sin(u) * ry)], p0 = q(.62), p1 = q(1.02); return path(`M${p0}A${rx},${ry} 0 0 ${s > 0 ? 1 : 0} ${p1}`, { fill: 'none', stroke: '#fbf3e2', 'stroke-width': 5 }) + path(`M${q(.74)}A${rx},${ry} 0 0 ${s > 0 ? 1 : 0} ${q(.9)}`, { fill: 'none', stroke: '#c9374b', 'stroke-width': 5 }); }).join('');
    } },
  { id: 'umbrella', name: '绅士长柄伞', c1: '#2a2733', pat: 'none', pc: '#ffffff', grip: 'down', tags: ['classic', 'office', 'vintage', 'elegant'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), c = it.c1, lc = lineOf(c), wood = '#9a5f36', wl = lineOf(wood), gold = '#dcb95c', t = y + r + 13, e = 694;
      // the paw holds the crook: its curled end comes out beside the fist, the shaft below it
      const crook = `M${x + 5},${t + 2}L${x + 3},${y + 4}C${x + 2},${y - 10} ${x - r - 7},${y - 12} ${x - r - 6},${y + 3}Q${x - r - 5.6},${y + 8} ${x - r - 3},${y + 11}`;
      const cloth = smooth([[x - 1, t, 1], [x + 11, t, 1], [x + 16.4, t + 26], [x + 15.4, t + 92], [x + 11.4, e - 26], [x + 9.6, e - 9, 1], [x + 6.8, e - 9, 1], [x + 3.4, e - 26], [x - 2.4, t + 92], [x - 5, t + 26]]);
      // the furled cloth wraps round the stick, one fold over the next
      const folds = [[-1, 4, 0], [5, 12, 26], [9, 17, 60], [2, 14, 92], [4, 13, 126]].map(([a, b, dy]) => `M${x + a - 3},${t + dy}Q${x + 4},${t + dy + 34} ${x + b},${t + dy + 62}`).join(''), s1 = `M${x + 1},${t + 2}Q${x + 1},${t + 40} ${x + 9},${t + 80}Q${x + 11},${t + 130} ${x + 8},${e - 10}L${x + 20},${e - 10}V${t}Z`;
      return evenLine(crook, wl, 8.6) + evenLine(crook, wood, 5.4) + evenLine(crook, darken(wood, .22), .9, { opacity: .6, transform: 'translate(1.2,.8)' }) + evenLine(`M${x - r - 7.4},${y + 1}Q${x - r - 5.4},${y - 6} ${x - r},${y - 7.4}`, lighten(wood, .6), 1.4) + rimLine(disc(x - r - 3.2, y + 10.4, 2.6), gold, 1.6) + evenLine(`M${x + 8.2},${e - 10}L${x + 8.6},${e}`, wl, 3.8) + evenLine(`M${x + 8.2},${e - 10}L${x + 8.6},${e - 1}`, '#d5cedd', 1.8)
        + bit(ctx, cloth, c, { pat: it.patUrl, sw: 2.4, edge: .3, extra: path(s1, shadowFill(.13)) + ln(folds, lc, 1.9, { opacity: .9 }) + evenLine(folds, lighten(c, .3), .9, { opacity: .5, transform: 'translate(-1.4,.4)' }) + sheen([[x, t + 8, x + 1, t + 60, 1.6], [x + 2, t + 78, x + 4.6, t + 128, 1.2]], .3) })
        + bit(ctx, smooth([[x - 5.6, t + 33, 1], [x + 6, t + 38], [x + 17.4, t + 33, 1], [x + 17.6, t + 39.4, 1], [x + 6, t + 44.6], [x - 5.4, t + 39.4, 1]]), shadeOf(c, .06), { sw: 1.7, edge: .9 }) + studs([[x + 6, t + 41.2]], gold, 2.1) + bit(ctx, `M${x - 1.2},${t - 6}H${x + 11}V${t + 3}H${x - 1.2}Z`, gold, { sw: 1.6, edge: .7, extra: evenLine(`M${x - 2},${t - 3.4}h14M${x - 2},${t + .2}h14`, lineOf(gold), .8, { opacity: .6 }) });
    } },
  { id: 'fan', name: '团扇', c1: '#fff6ec', c2: '#ff6f91', grip: 'cup', pat: 'none', pc: '#ffffff', tags: ['chinese', 'elegant', 'summer', 'vintage'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, r = fistR(K), cx = x + 3, cy = y - r - 36, wood = '#8a5a3a', wl = lineOf(wood), q = 28, c = it.c1, f = it.c2, fl = lineOf(f), bark = '#5f4136', jade = '#7ecba0';
      const face = `M${cx - q},${cy}A${q},${q} 0 1 1 ${cx + q},${cy}A${q},${q} 0 1 1 ${cx - q},${cy}Z`;
      const plum = (bx, by, k, a0 = 0) => { let p = '', st = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57 + a0; p += disc(bx + Math.cos(a) * k * .68, by + Math.sin(a) * k * .68, k * .5); st += `M${r1(bx)},${r1(by)}L${r1(bx + Math.cos(a + .63) * k * .72)},${r1(by + Math.sin(a + .63) * k * .72)}`; } return path(p, { fill: f, stroke: fl, 'stroke-width': 1.3 }) + path(p, { fill: lighten(f, .24) }) + path(disc(bx, by, k * .46), { fill: f, opacity: .75 }) + evenLine(st, '#ffe9a0', .8) + circ(bx, by, k * .2, { fill: '#ffd84f' }); };
      // the branch in one brush stroke, thick at the rim and thin at its twigs
      const br = penStroke(`M${cx + 24},${cy + 17}Q${cx + 10},${cy + 14} ${cx + 2},${cy + 3}Q${cx - 4},${cy - 7} ${cx - 17},${cy - 13}`, 4.4, { a: 0, b: 40 }) + penStroke(`M${cx + 5},${cy + 7}Q${cx + 9},${cy - 4} ${cx + 11},${cy - 17}`, 2.6, { a: 0, b: 22 }) + penStroke(`M${cx - 3},${cy - 5}Q${cx - 11},${cy - 3} ${cx - 17},${cy + 3}`, 2, { a: 0, b: 14 });
      const buds = [[-18, -14], [11.6, -18.6], [-18, 4], [15.6, 11]].map(([a, b]) => circ(cx + a, cy + b, 2, { fill: f, stroke: fl, 'stroke-width': .8 })).join('');
      const handle = `M${x - 1},${y + r + 8}L${cx},${cy + q - 2}`, ty = y + r + 12;
      const tassel = cord(`M${x - 1},${ty - 3}v7`, f, 1.4, { hi: false, ink: 1.6 }) + circ(x - 1, ty + 6, 3, { fill: jade, stroke: lineOf(jade), 'stroke-width': 1.3 }) + circ(x - 1.9, ty + 5.2, .8, { fill: '#fff', opacity: .8 }) + path(`M${x - 3.8},${ty + 9}h5.6l1.8,18q-4.6,2.4 -9.2,0z`, { fill: f, stroke: fl, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }) + evenLine(`M${x - 2.6},${ty + 13}l-.8,13M${x - 1},${ty + 13}v14M${x + .6},${ty + 13}l.8,13`, fl, .8, { opacity: .6 }) + path(`M${x - 4},${ty + 8.4}h6v3.4h-6z`, { fill: '#e6c266', stroke: lineOf('#e6c266'), 'stroke-width': 1 });
      return tassel + cord(handle, wood, 3.8) + bit(ctx, face, c, { sw: 1, edge: 0, extra: roundShade(cx, cy, q, .09) + path(face, { fill: 'none', stroke: lighten(f, .55), 'stroke-width': 9, opacity: .5 }) + path(br, { fill: bark }) + buds + plum(cx - 10, cy - 8, 7.4) + plum(cx + 9.6, cy - 10, 5.6, .5) + plum(cx + 5, cy + 9, 6.6, .3) + path(disc(cx - 14, cy + 13, 1.6) + disc(cx - 5, cy + 18, 1.3), { fill: lighten(f, .24) }) })
        + path(face, { fill: 'none', stroke: wl, 'stroke-width': 6 }) + path(face, { fill: 'none', stroke: wood, 'stroke-width': 3.4 }) + path(`M${cx - q - .6},${cy + 4}A${q + .6},${q + .6} 0 0 1 ${cx + 4},${cy - q - .6}`, { fill: 'none', stroke: lighten(wood, .5), 'stroke-width': 1.1, 'stroke-linecap': 'round' }) + bit(ctx, `M${cx - 4.4},${cy + q - 7}h8.4l-1,10h-6.4z`, wood, { sw: 1.5, edge: .8 }) + circ(cx - .2, cy + q - 3, 1.3, { fill: '#e6c266' });
    } },
  { id: 'lantern', name: '红灯笼', c1: '#e0242f', c2: '#f2c75c', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['chinese', 'party', 'fantasy'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, t = y + fistR(K) + 9, cy = t + 31, c = it.c1, m = it.c2, gl = lineOf(m), lc = lineOf(c);
      const cap = (yy, up) => bit(ctx, `M${x - 13},${yy}Q${x},${yy + 2} ${x + 13},${yy}V${yy + 7}Q${x},${yy + 9.4} ${x - 13},${yy + 7}Z`, m, { sw: 1.8, edge: .7, extra: evenLine(`M${x - 14},${yy + 3.4}Q${x},${yy + 5.8} ${x + 14},${yy + 3.4}`, gl, .9, { opacity: .7 }) + evenLine(Array.from({ length: 7 }, (_, i) => `M${x - 10.4 + i * 3.4},${yy + (up ? 4 : .4)}v3`).join(''), gl, .8, { opacity: .5 }) + path(`M${x + 6},${yy - 2}h10v14h-11z`, shadowFill(.13)) });
      const body = `M${x - 11},${cy - 26}C${x - 41},${cy - 21} ${x - 41},${cy + 21} ${x - 11},${cy + 26}Q${x},${cy + 28} ${x + 11},${cy + 26}C${x + 41},${cy + 21} ${x + 41},${cy - 21} ${x + 11},${cy - 26}Q${x},${cy - 24} ${x - 11},${cy - 26}Z`;
      const glow = ctx.def('lantern', '<radialGradient id="__ID__" cx=".44" cy=".5" r=".55"><stop offset="0" stop-color="#ffe48a" stop-opacity=".85"/><stop offset=".55" stop-color="#ffc25e" stop-opacity=".32"/><stop offset="1" stop-color="#ffb74d" stop-opacity="0"/></radialGradient>');
      const rib = [6, 14].map(k => `M${x - k},${cy - 27}C${x - k * 3.1},${cy - 14} ${x - k * 3.1},${cy + 14} ${x - k},${cy + 27}M${x + k},${cy - 27}C${x + k * 3.1},${cy - 14} ${x + k * 3.1},${cy + 14} ${x + k},${cy + 27}`).join('') + `M${x},${cy - 27}V${cy + 28}`;
      // a plum flower painted on in gold
      const plum = Array.from({ length: 5 }, (_, i) => disc(x + Math.cos(i * 1.2566 - 1.57) * 6.2, cy + Math.sin(i * 1.2566 - 1.57) * 6.2, 4.4)).join('');
      const tas = path(`M${x - 7},${cy + 40}h14l2.4,22q-9.4,4 -18.8,0z`, { fill: m, stroke: gl, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }) + evenLine(`M${x - 5},${cy + 43}l-1.2,19M${x - 2},${cy + 43}l-.4,20.6M${x + 1},${cy + 43}l.4,20.6M${x + 4},${cy + 43}l1.2,19`, gl, .9, { opacity: .6 }) + bit(ctx, `M${x - 7.6},${cy + 36}h15.2v5h-15.2z`, c, { sw: 1.5, edge: .7 });
      return evenLine(`M${x},${y + 4}V${t}M${x},${cy + 28}V${cy + 38}`, gl, 3.6) + evenLine(`M${x},${y + 4}V${t}M${x},${cy + 28}V${cy + 38}`, m, 1.8) + tas + bit(ctx, body, c, { sw: 2.4, edge: .1, extra: ell(x - 3, cy, 27, 25, { fill: `url(#${glow})` }) + path(`${body}${shiftPath(body, -7, -3)}`, shadowFill(.13, { 'fill-rule': 'evenodd' })) + evenLine(rib, lc, 1.4, { opacity: .55 }) + evenLine(rib, '#fff', .7, { opacity: .25, transform: 'translate(1.4,0)' }) + path(plum, { fill: m, stroke: gl, 'stroke-width': 2 }) + path(plum, { fill: m }) + path(Array.from({ length: 5 }, (_, i) => `M${x},${cy}L${r1(x + Math.cos(i * 1.2566 - .94) * 6)},${r1(cy + Math.sin(i * 1.2566 - .94) * 6)}`).join(''), { stroke: gl, 'stroke-width': 1, fill: 'none', opacity: .7 }) + circ(x, cy, 1.8, { fill: c }) + path(smooth([[x - 21, cy + 4], [x - 22, cy - 8], [x - 16, cy - 17], [x - 17.4, cy - 7], [x - 18, cy + 3]]), { fill: '#fff', opacity: .45 }) }) + cap(t - 2, true) + cap(cy + 23.4, false);
    } },
  { id: 'handbag', name: '小方包', c1: '#ffd1dc', c2: '#ff6f91', grip: 'down', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'party', 'cute'],
    draw: (env, it, { x, y }) => {
      const { ctx, K } = env, f = y + fistR(K), t = f + 14, c = it.c1, q = it.c2, lc = lineOf(c), gold = '#e6c266';
      const loop = `M${x - 15},${t + 3}Q${x - 14},${f - 2} ${x - 4},${f - 9}H${x + 4}Q${x + 14},${f - 2} ${x + 15},${t + 3}`;
      const body = smooth([[x - 22, t, 1], [x, t - .8], [x + 22, t, 1], [x + 25.6, t + 4], [x + 27.4, t + 20], [x + 28, t + 36], [x + 23, t + 41], [x, t + 42], [x - 23, t + 41], [x - 28, t + 36], [x - 27.4, t + 20], [x - 25.6, t + 4]]);
      const flap = smooth([[x - 26, t - 2.6, 1], [x, t - 3.6], [x + 26, t - 2.6, 1], [x + 27.4, t + 8], [x + 24, t + 15.6], [x + 12, t + 21.6], [x, t + 23.4], [x - 12, t + 21.6], [x - 24, t + 15.6], [x - 27.4, t + 8]]);
      let quilt = ''; for (let i = -8; i <= 8; i++) quilt += `M${x + i * 8 - 24},${t + 44}l48,-48M${x + i * 8 - 24},${t - 4}l48,48`;
      return cord(loop, q, 4) + both(s => rimLine(disc(x + s * 15, t + 2.4, 3), gold, 1.7)) + bit(ctx, body, c, { pat: it.patUrl, sw: 2.4, edge: .3, extra: evenLine(quilt, lc, .9, { opacity: .3 }) + path(`M${x - 30},${t + 14}Q${x},${t + 34} ${x + 30},${t + 14}V${t + 21}Q${x},${t + 38} ${x - 30},${t + 21}Z`, shadowFill(.13)) + path(`M${x + 18},${t - 4}h14v50h-19q7,-24 5,-50Z`, shadowFill(.12)) })
        + bit(ctx, flap, lighten(c, .2), { sw: 2.1, edge: .6, extra: stitch(smooth([[x - 23.6, t + 1], [x - 24, t + 8], [x - 21, t + 13], [x, t + 20], [x + 21, t + 13], [x + 24, t + 8], [x + 23.6, t + 1]], false), q, .95) + path(`M${x + 17},${t - 6}h14v32h-18q5,-14 4,-32Z`, shadowFill(.11)) + sheen([[x - 20, t + 3, x - 4, t + 1.6, 1.4]], .6) }) + ribbonBow(ctx, x, t + 21, .42, q, { sw: 1.6, tail: .6 });
    } },
);

/* ---------- back items ---------- */
/* one feather from a to b, w wide, with its shaft; the side away from the light in shade */
function plume(a, b, w, c, lc, k = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], P = (t, u) => [a[0] + dx * t + n[0] * u * w, a[1] + dy * t + n[1] * u * w];
  const d = smooth([P(0, -.24), P(.3, -.42), P(.66, -.54), P(.88, -.42), [...P(1, .04), 1], P(.9, .4), P(.68, .5), P(.32, .4), P(0, .24)]), side = n[0] * .55 + n[1] * .84 > 0 ? 1 : -1;
  return path(d, { fill: c, stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + path(smooth([P(.1, 0), P(.5, side * .1), P(.96, 0, 1), P(.78, side * .44), P(.4, side * .36)]), { fill: '#cbb9e2', opacity: .55 * k }) + evenLine(`M${P(.06, 0).map(r1)}L${P(.84, 0).map(r1)}`, lc, .9, { opacity: .45 });
}
function angelWing(s, col) {
  const X = d => CX + s * d, lc = mix(lineOf(col), '#8577b4', .55), top = [[22, 330], [44, 292], [72, 254], [104, 232], [132, 232], [152, 246]];
  const at = t => { const k = t * (top.length - 1), i = Math.min(top.length - 2, Math.floor(k)); return [lerp(top[i][0], top[i + 1][0], k - i), lerp(top[i][1], top[i + 1][1], k - i)]; };
  // long flight feathers fan out from the wrist, shorter ones lie over their roots, down along the arm
  const rows = [[[.98, 172, 272], [.93, 173, 300], [.87, 168, 328], [.8, 158, 353], [.72, 143, 374], [.63, 125, 390], [.53, 105, 400], [.42, 84, 404], [.31, 64, 402]], [[.95, 156, 270], [.87, 153, 294], [.78, 143, 317], [.68, 128, 336], [.56, 110, 350], [.44, 91, 358], [.32, 71, 360], [.2, 53, 358]], [[.9, 139, 262], [.79, 130, 282], [.67, 115, 299], [.54, 98, 311], [.41, 80, 319], [.28, 62, 324], [.15, 46, 328]]];
  const tone = [mix(col, '#e6dcf5', .5), mix(col, '#f1eafb', .45), col], wd = [23, 22, 20];
  const fe = rows.map((R, i) => R.map(([t, x, y]) => { const a = at(t); return plume([X(a[0]), a[1] + 4], [X(x), y], wd[i], tone[i], lc, i === 2 ? .8 : 1); }).join('')).join('');
  const arm = smooth([[X(14), 338], [X(30), 306], [X(56), 266], [X(86), 236], [X(112), 222], [X(138), 223], [X(156), 236], [X(158), 248], [X(148), 250, 1], [X(141), 259], [X(130), 253, 1], [X(121), 266], [X(109), 260, 1], [X(98), 276], [X(86), 272, 1], [X(76), 290], [X(65), 288, 1], [X(55), 306], [X(45), 306, 1], [X(36), 326], [X(26), 330, 1], [X(20), 344]]);
  return fe + path(arm, { fill: col, stroke: lc, 'stroke-width': 2, 'stroke-linejoin': 'round' }) + ln([[60, 276, 70, 262], [84, 254, 95, 243], [110, 243, 122, 236], [44, 300, 52, 287], [130, 242, 141, 240]].map(([a, b, c, d]) => `M${r1(X(a))},${b}Q${r1(X((a + c) / 2 + 2))},${(b + d) / 2 - 3} ${r1(X(c))},${d}`).join(''), lc, 1.4, { opacity: .5 });
}
function batWing(ctx, s, col) {
  const X = d => r1(CX + s * d), lc = lineOf(col), W = [122, 236], tips = [[186, 238], [180, 304], [152, 356], [106, 388]], root = [26, 322];
  const mem = smooth([[X(18), 318, 1], [X(46), 288], [X(84), 254], [X(W[0]), W[1], 1], [X(154), 226], [X(186), 238, 1], [X(168), 258], [X(164), 282], [X(180), 304, 1], [X(158), 310], [X(146), 330], [X(152), 356, 1], [X(128), 346], [X(111), 360], [X(106), 388, 1], [X(88), 358], [X(60), 346], [X(24), 352, 1]]);
  const bone = tips.map(([a, b], i) => penStroke(`M${X(W[0])},${W[1]}Q${X(lerp(W[0], a, .5) + [2, 14, 12, 6][i])},${r1(lerp(W[1], b, .5) - [10, 6, 0, 0][i])} ${X(a)},${b}`, 6.4, { a: 0, b: 60, tip: .16 })).join('') + penStroke(`M${X(root[0])},${root[1]}Q${X(70)},262 ${X(W[0])},${W[1]}`, 9.4, { a: 14, b: 0, tip: .6 });
  const skin = tips.slice(0, 3).map(([a, b], i) => { const [c, d] = tips[i + 1]; return path(`M${X(W[0])},${W[1] + 2}Q${X(lerp(W[0], a, .5) + [2, 14, 12][i])},${r1(lerp(W[1], b, .5) - [10, 6, 0][i])} ${X(a)},${b}Q${X(lerp(a, c, .4) - 6)},${r1(lerp(b, d, .4) - 4)} ${X(lerp(W[0], lerp(a, c, .4), .7))},${r1(lerp(W[1], lerp(b, d, .4), .7))}Z`, { fill: '#fff', opacity: .07 }) + path(`M${X(W[0])},${W[1]}L${X(c)},${d}Q${X(lerp(a, c, .74) - 4)},${r1(lerp(b, d, .74) - 6)} ${X(lerp(W[0], lerp(a, c, .7), .8))},${r1(lerp(W[1], lerp(b, d, .7), .8))}Z`, shadowFill(.13)); }).join('');
  const veins = ln([[146, 256, 160, 262], [138, 276, 152, 296], [126, 290, 134, 322], [104, 290, 100, 332], [78, 290, 68, 324], [142, 266, 156, 280]].map(([a, b, c, d]) => `M${X(a)},${b}Q${X((a + c) / 2 + 4)},${(b + d) / 2} ${X(c)},${d}`).join(''), lc, 1.4, { opacity: .5 });
  const claw2 = smooth([[X(117), 239, 1], [X(119), 228], [X(128), 215, 1], [X(129.6), 227], [X(127.6), 237, 1]]);
  return bit(ctx, mem, col, { sw: 2.5, edge: .3, extra: skin + veins + path(`M${X(14)},310L${X(60)},290L${X(70)},356L${X(20)},356Z`, shadowFill(.16)) }) + path(bone, { fill: lighten(col, .16), stroke: lc, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) + bit(ctx, claw2, mix('#e9dfd0', col, .3), { sw: 1.6, edge: .4 }) + sheen([[+X(50), 292, +X(98), 250, s * 2]], .3);
}
function fairyWing(ctx, s, col) {
  const X = d => r1(CX + s * d), lc = lineOf(col), up = smooth([[X(24), 322, 1], [X(44), 282], [X(84), 234], [X(128), 206], [X(160), 208], [X(172), 238], [X(162), 276], [X(128), 306], [X(76), 326]]), lo = smooth([[X(24), 330, 1], [X(66), 336], [X(108), 350], [X(134), 378], [X(130), 410], [X(106), 428], [X(80), 418], [X(56), 384], [X(36), 350]]);
  const gid = ctx.def('fw-' + col.slice(1) + (s > 0 ? 'r' : 'l'), `<radialGradient id="__ID__" gradientUnits="userSpaceOnUse" cx="${X(20)}" cy="326" r="176"><stop offset="0" stop-color="${lighten(col, .75)}" stop-opacity=".85"/><stop offset=".42" stop-color="${col}" stop-opacity=".62"/><stop offset=".74" stop-color="${mix(col, '#d7a8ff', .5)}" stop-opacity=".6"/><stop offset="1" stop-color="${mix(col, '#ff9fd6', .6)}" stop-opacity=".78"/></radialGradient>`);
  const vein = [[60, 262, 120, 218], [70, 270, 148, 224], [74, 282, 160, 250], [76, 296, 146, 284], [72, 308, 118, 306]].map(([a, b, c, d]) => `M${X(26)},322Q${X(a)},${b} ${X(c)},${d}`).join('') + [[62, 350, 118, 368], [62, 366, 122, 402], [54, 372, 98, 418], [44, 364, 72, 402]].map(([a, b, c, d]) => `M${X(26)},332Q${X(a)},${b} ${X(c)},${d}`).join('');
  const cells = `M${X(97)},240Q${X(108)},252 ${X(106)},276M${X(124)},226Q${X(136)},244 ${X(133)},264M${X(88)},264Q${X(92)},284 ${X(86)},300M${X(92)},358Q${X(88)},376 ${X(76)},388M${X(110)},368Q${X(108)},390 ${X(92)},404`;
  const dots = [[140, 220, 4], [156, 230, 5], [160, 252, 4.4], [150, 270, 3.4], [120, 384, 4], [118, 402, 4.6], [102, 415, 3.6]];
  const one = d => path(d, { fill: `url(#${gid})` }) + path(d, { fill: 'none', stroke: lc, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  return one(lo) + one(up) + evenLine(vein, lighten(col, .7), 1.6, { opacity: .95 }) + evenLine(cells, lighten(col, .7), 1.1, { opacity: .85 }) + edgeLight(up, col, { sw: 2.2, h: 1.6, all: .5, op: .8, col: '#ffffff' }) + edgeLight(lo, col, { sw: 2.2, h: 1.4, all: .5, op: .8, col: '#ffffff' }) + path(dots.map(([a, b, r]) => disc(+X(a), b, r)).join(''), { fill: '#fff', opacity: .72 }) + glitter([[+X(112), 200, 6], [+X(176), 214, 4.4], [+X(140), 330, 4], [+X(146), 424, 5], [+X(64), 428, 3.4]], '#fff', .95);
}
ITEMS.back.push(
  { id: 'angel', name: '天使翅膀', c1: '#ffffff', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'sweet', 'party', 'elegant'],
    draw: (env, it) => ({ bgBack: both(s => angelWing(s, it.c1)) }) },
  { id: 'devil', name: '小恶魔翅膀', c1: '#4a2a5e', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'cool', 'party'],
    draw: (env, it) => ({ bgBack: both(s => batWing(env.ctx, s, it.c1)) }) },
  { id: 'fairy', name: '精灵翅膀', c1: '#9fe3ff', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'nature', 'sweet', 'cute'],
    draw: (env, it) => ({ bgBack: both(s => fairyWing(env.ctx, s, it.c1)) }) },
  { id: 'rucksack', name: '帆布双肩包', c1: '#6b7448', c2: '#6b3f26', pat: 'none', pc: '#ffffff', tags: ['workwear', 'casual', 'vintage', 'nature'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, h = it.c2, lc = lineOf(c), th = lighten(c, .42), brass = '#d8bc72', w = Math.max(K.ch, K.sh) + 15, X = (s, d) => X_(s, d);
      const roll = '#b8563f', rl = lineOf(roll), body = smooth([[CX - w + 8, 292, 1], [CX + w - 8, 292, 1], [CX + w, 306], [CX + w + 3, 360], [CX + w + 1, 440], [CX + w - 8, 453], [CX, 456], [CX - w + 8, 453], [CX - w - 1, 440], [CX - w - 3, 360], [CX - w, 306]]);
      const side = s => { const d = sideD([[w - 6, 384, 1], [w + 9, 386], [w + 13, 398], [w + 13, 432], [w + 8, 442], [w - 6, 442, 1]], s); return bit(ctx, d, shadeOf(c, .03), { sw: 2.2, edge: .5, extra: stitch(sideD([[w - 2, 388], [w + 7, 390], [w + 9.6, 400], [w + 9.6, 430], [w + 6, 438], [w - 2, 438.4]], s, false), th, .9) }) + bit(ctx, sideD([[w - 6, 380, 1], [w + 11, 382], [w + 15, 392], [w + 14, 402, 1], [w + 4, 404.6], [w - 6, 403, 1]], s), shadeOf(c, .06), { sw: 2, edge: .8 }) + buckle(X(s, w + 4), 403, 7, 8, brass, { sw: 1.5 }); };
      const strapOver = s => { const d = `M${X(s, w - 5)},300V446`; return cord(d, h, 5.4, { cap: 'butt' }) + buckle(X(s, w - 5), 338, 10, 8, brass, { sw: 1.7 }); };
      // a rolled blanket strapped on top, its ends showing beside the neck
      const rollD = smooth([[CX - w - 2, 276, 1], [CX + w + 2, 276, 1], [CX + w + 7, 284], [CX + w + 2, 294, 1], [CX - w - 2, 294, 1], [CX - w - 7, 284]]);
      const pack = both(side) + bit(ctx, body, c, { pat: it.patUrl, sw: 2.6, edge: .4, extra: path(bandD([[0, 330], [w + 6, 326, 1]], [[0, 342], [w + 6, 336, 1]]), shadowFill(.14)) + stitch(acrossD([[0, 326], [w + 6, 322]]), th, .95) + path(`M${CX + w - 13},286h22v176h-28q12,-90 6,-176Z`, shadowFill(.13)) + ln([-1, 1].map(s => `M${X(s, w + 2)},346Q${X(s, w - 8)},352 ${X(s, w - 16)},350M${X(s, w + 2)},372Q${X(s, w - 7)},374 ${X(s, w - 13)},380`).join(''), lc, 1.5, { opacity: .5 }) }) + both(strapOver)
        + bit(ctx, rollD, roll, { sw: 2.3, edge: .4, extra: evenLine(both(s => `M${X(s, w - 12)},272V298M${X(s, w - 17)},272V298`), '#f4e3bd', 2.6) + evenLine(both(s => `M${X(s, w - 14.5)},272V298`), '#23396b', 1.6) }) + both(s => ell(X(s, w + 2), 285, 4.4, 8.6, { fill: lighten(roll, .12), stroke: rl, 'stroke-width': 1.8 }) + path(`M${X(s, w + 2)},279.6a2.8,5.6 0 1 ${s > 0 ? 1 : 0} ${s * -2},4.4a1.6,3 0 1 ${s > 0 ? 0 : 1} ${s * 2},-1`, { fill: 'none', stroke: rl, 'stroke-width': 1.1 }));
      // over the shoulder, down the front of the chest and round under the arm
      const strap = s => {
        const t = K.sh - 24, d = sideD([[t, 296, 1], [t + 13, 296, 1], [t + 14, 326], [t + 17, 356], [K.ch + 22, 397, 1], [K.ch + 22, 413, 1], [t + 9, 377], [t + 1, 336]], s), y = 352, x = t + 9.6, ltr = lighten(h, .5);
        const end = sideD([[t + 5.4, 356, 1], [t + 13, 354.6, 1], [t + 14, 372], [t + 11.4, 377, 1], [t + 7.4, 373]], s);
        return path(d, shadowFill(.15, { transform: 'translate(1.4,2.2)' })) + bit(ctx, d, h, { sw: 2, edge: .6, extra: stitch(sideD([[t + 3, 296], [t + 4, 334], [t + 12, 374], [K.ch + 22, 408]], s, false) + sideD([[t + 10, 296], [t + 11, 328], [t + 14, 358], [K.ch + 22, 401]], s, false), ltr, .9) + (s > 0 ? path(sideD([[t + 9.6, 294, 1], [t + 10.6, 330], [t + 14, 362], [K.ch + 24, 404, 1], [K.ch + 24, 380, 1], [t + 20, 294, 1]], s), shadowFill(.11)) : '') })
          + path(end, shadowFill(.15, { transform: 'translate(1,1.6)' })) + bit(ctx, end, h, { sw: 1.6, edge: .8 }) + buckle(X(s, x), y, 16.4, 11, brass, { turn: s * -8, sw: 2.1 }) + rimLine(disc(X(s, t + 7), 316, 2.6), brass, 1.3);
      };
      return { bgBack: pack, accTop: onBody(env, both(strap)) };
    } },
  { id: 'guitar', name: '木吉他', c1: '#d9a05a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', tags: ['vintage', 'casual', 'street', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, n = it.c2, lc = lineOf(c), nl = lineOf(n), top = 'M0,-58C24,-58 30,-36 22,-18C40,-6 42,30 24,48C10,62 -10,62 -24,48C-42,30 -40,-6 -22,-18C-30,-36 -24,-58 0,-58Z', bone = '#f3ead6';
      const frets = Array.from({ length: 13 }, (_, i) => { const y = -232 + 170 * (1 - Math.pow(.935, i * 1.35)); return `M-5.4,${r1(y)}H5.4`; }).join('');
      const peg = [-262, -252, -242].flatMap(y => [-1, 1].map(s => evenLine(`M${s * 7},${y}H${s * 11}`, nl, 2) + ell(s * 13.4, y, 3, 2.3, { fill: bone, stroke: nl, 'stroke-width': 1.2 }))).join('');
      const body = g(bit(ctx, top, c, { sw: 2.6, edge: .2, extra: path(top, { fill: 'none', stroke: darken(c, .34), 'stroke-width': 13, opacity: .32 }) + grain('M-14,-54Q-10,0 -14,58M-4,-58Q-1,0 -4,60M7,-58Q9,0 6,60M16,-50Q19,4 15,56', c) + path(top, { fill: 'none', stroke: bone, 'stroke-width': 6 }) + path(`${top}${shiftPath(top, -6, -3)}`, shadowFill(.13, { 'fill-rule': 'evenodd' })) + path('M8,6Q24,2 22,22Q14,28 9,18Z', { fill: '#3a2018', opacity: .82 }) })
        + circ(0, 0, 14.4, { fill: 'none', stroke: nl, 'stroke-width': 3.2 }) + path(disc(0, 0, 14.4), { fill: 'none', stroke: bone, 'stroke-width': 1.6, 'stroke-dasharray': '2.4 1.6' }) + circ(0, 0, 11, { fill: '#2a1712', stroke: nl, 'stroke-width': 1 }) + bit(ctx, 'M-13,25Q0,21 13,25L15,31Q0,28 -15,31Z', n, { sw: 1.7, edge: .6 }) + evenLine('M-8,26.6H8', bone, 1.1)
        + bit(ctx, 'M-5.4,-52L-6.2,-236L6.2,-236L5.4,-52Z', n, { sw: 2, edge: .4, extra: evenLine(frets, '#d9d2c4', .9) + path(disc(0, -196, 1.4) + disc(0, -166, 1.4) + disc(0, -142, 1.4), { fill: bone }) }) + evenLine('M-3,26V-234M-1,26V-234M1,26V-234M3,26V-234', '#fff7e2', .55, { opacity: .85 })
        + peg + bit(ctx, smooth([[-6.4, -235, 1], [-9, -244], [-8, -266, 1], [-3, -270], [0, -267], [3, -270], [8, -266, 1], [9, -244], [6.4, -235, 1]]), n, { sw: 2, edge: .7 }) + path(disc(-4, -262, 1.2) + disc(4, -262, 1.2) + disc(-4, -252, 1.2) + disc(4, -252, 1.2) + disc(-4, -242, 1.2) + disc(4, -242, 1.2), { fill: '#d9d2c4', stroke: nl, 'stroke-width': .6 }) + path('M-6.4,-237.4h12.8v3h-12.8z', { fill: bone, stroke: nl, 'stroke-width': 1 }), { transform: `translate(${CX - 80},468) rotate(46)` });
      // a woven strap: red ground, little diamonds
      const sd = `M${CX - K.sh + 12},296Q${CX - 6},366 ${CX + K.hi + 14},446`, wv = '#b93247';
      const strap = path(sd, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 10, opacity: shadowAt(.15), style: MULTIPLY, transform: 'translate(-.6,3.4)' }) + evenLine(sd, lineOf('#4a332c'), 11.6, { 'stroke-linecap': 'butt' }) + evenLine(sd, '#4a332c', 9, { 'stroke-linecap': 'butt' }) + evenLine(sd, wv, 6, { 'stroke-linecap': 'butt' }) + path(sd, { fill: 'none', stroke: '#f2c75c', 'stroke-width': 3.6, 'stroke-dasharray': '3 6' }) + path(sd, { fill: 'none', stroke: '#fbf1dc', 'stroke-width': 1.7, 'stroke-dasharray': '1.6 7.4', 'stroke-dashoffset': '-.7' }) + stitch(sd, lighten('#4a332c', .5), .8, { transform: 'translate(2,-3.2)' }) + stitch(sd, lighten('#4a332c', .5), .8, { transform: 'translate(-2,3.2)' });
      return { bgBack: body, accTop: onBody(env, strap) };
    } },
  { id: 'cape', name: '骑士斗篷', c1: '#8a1f3d', c2: '#f2c75c', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'elegant', 'cool', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, m = it.c2, lc = lineOf(c), ml = lineOf(m), sh = K.sh, n = K.neck;
      const hem = [[-1, 662, 1], [-.82, 674], [-.62, 664], [-.42, 676], [-.2, 667], [0, 677], [.22, 667], [.44, 676], [.64, 664], [.84, 674], [1, 660, 1]].map(([k, y, q]) => [CX + k * (sh + 52), y, q]), up = y => hem.map(([x, yy, q]) => [x, yy - y, q]);
      const back = smooth([[CX - n - 6, 288, 1], [CX, 294], [CX + n + 6, 288, 1], [CX + sh + 6, 303], [CX + sh + 27, 372], [CX + sh + 43, 540], ...hem.slice().reverse(), [CX - sh - 43, 540], [CX - sh - 27, 372], [CX - sh - 6, 303]]);
      // deep folds falling from the shoulders to the waves of the hem
      const fold = (x0, y0, x1, w) => `M${r1(CX + x0)},${y0}Q${r1(CX + lerp(x0, x1, .4))},${r1(lerp(y0, 670, .5))} ${r1(CX + x1)},672L${r1(CX + x1 + w)},672Q${r1(CX + lerp(x0, x1, .5) + w * .5)},${r1(lerp(y0, 670, .5))} ${r1(CX + x0)},${y0}Z`, k = sh + 52;
      const dark = [[-sh * .9, 330, -k * .84, 13], [-sh * .5, 360, -k * .44, 14], [sh * .1, 380, k * .02, 13], [sh * .5, 356, k * .44, 15], [sh * .95, 326, k * .82, 17]].map(a => fold(...a)).join(''), pale = [[-sh * .7, 340, -k * .64, 9], [-sh * .2, 380, -k * .22, 8], [sh * .3, 372, k * .22, 8], [sh * .7, 344, k * .62, 9]].map(a => fold(...a)).join('');
      const trim = path(smooth(up(13), false) + smooth(up(5), false), { fill: 'none', stroke: m, 'stroke-width': 1.8 }) + path(up(9).map(([x, y]) => starD(x, y, 3, .46, 4)).join(''), { fill: m });
      const bk = bit(ctx, back, c, { pat: it.patUrl, sw: 2.6, edge: .1, extra: path(pale, { fill: '#fff', opacity: .09 }) + path(dark, shadowFill(.16)) + ln(dark.split('Z').filter(Boolean).map(q => q.split('L')[0]).join(''), lc, 1.8, { opacity: .6 }) + trim + path(`M${CX - sh},284H${CX + sh}V330H${CX - sh}Z`, shadowFill(.14)) });
      const col = bandD([[0, 293], [n * .6, 291], [n + 8, 283, 1]], [[0, 304], [n * .7, 301.4], [n + 9.6, 296, 1]]), yb = 299.4, xb = n + 5;
      const front = path(col, shadowFill(.15, { transform: 'translate(.8,2.6)' })) + bit(ctx, col, c, { sw: 2.2, edge: .6, extra: evenLine(acrossD([[0, 301.4], [n * .7, 299], [n + 9, 293.4]]), m, 1.5) })
        + [[-xb, 316], [-xb + 3, 324]].map(([a, d]) => { const ch = `M${CX + a},${yb + 2}Q${CX},${d + 5} ${CX - a},${yb + 2}`; return evenLine(ch, ml, 2.6) + path(ch, { fill: 'none', stroke: m, 'stroke-width': 1.4, 'stroke-dasharray': '2.6 1.2' }); }).join('')
        + both(s => path(disc(CX + s * xb + .8, yb + 1.8, 7), shadowFill(.18)) + circ(CX + s * xb, yb, 6.6, { fill: m, stroke: ml, 'stroke-width': 1.8 }) + path(Array.from({ length: 10 }, (_, i) => disc(CX + s * xb + Math.cos(i * .628) * 5, yb + Math.sin(i * .628) * 5, .7)).join(''), { fill: '#fff4cc' }) + gem(CX + s * xb, yb, 3.4, '#c9374b', { sw: 1.1 }));
      return { bgBack: bk, accTop: front };
    } },
  { id: 'backbow', name: '后腰大蝴蝶结', c1: '#ff8fab', pat: 'none', pc: '#ffffff', tags: ['sweet', 'cute', 'elegant', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, c = it.c1, w = Math.max(K.hi, K.ch) + 82, h = K.hi, lc = lineOf(c);
      const one = s => {
        const X = d => r1(CX + s * d), P = pts => sideD(pts, s);
        const loop = P([[8, 420, 1], [h + 14, 378], [w * .76, 346], [w - 6, 345], [w + 3, 362], [w, 396], [w - 9, 432], [w * .78, 446], [h + 12, 438], [8, 431, 1]]), hole = P([[w * .77, 356, 1], [w - 9, 353], [w - 3, 366], [w - 5, 394], [w - 13, 424], [w * .77, 435, 1], [w * .82, 396]]);
        const tail = P([[12, 430, 1], [h + 10, 466], [h + 34, 516], [h + 50, 570, 1], [h + 30, 562, 1], [h + 13, 580, 1], [h, 524], [4, 440, 1]]);
        return path(tail, shadowFill(.1, { transform: 'translate(2,3)' })) + bit(ctx, tail, shadeOf(c, .07), { sw: 2.5, edge: .4, extra: path(P([[14, 440, 1], [h + 2, 486], [h + 16, 566, 1], [h + 4, 580, 1], [h - 10, 520]]), shadowFill(.12)) + ln(`M${X(14)},440Q${X(h + 6)},490 ${X(h + 30)},554M${X(18)},438Q${X(h + 14)},482 ${X(h + 38)},548`, lc, 1.7, { opacity: .5 }) + sheen([[X(h + 6), 476, X(h + 32), 542, s * 2.6]], .32) })
          + bit(ctx, loop, c, { pat: it.patUrl, sw: 2.7, edge: .4, extra: path(P([[8, 430, 1], [h + 26, 424], [w * .74, 428], [w - 6, 420], [w - 8, 460], [h, 450]]), shadowFill(.13)) + path(hole, { fill: shadeOf(c, .24) }) + path(P([[w * .8, 360, 1], [w - 9, 362], [w - 6, 384], [w * .84, 390]]), shadowFill(.12)) + evenLine(sideD([[w * .77, 355], [w * .82, 396], [w * .77, 436]], s, false), lc, 2.1)
            + path(P([[12, 424, 1], [h + 20, 401], [w * .68, 392], [h + 24, 408]]) + P([[12, 428, 1], [h + 18, 420], [w * .62, 422], [h + 18, 426]]), shadowFill(.13)) + ln(`M${X(12)},423Q${X(h + 22)},399 ${X(w * .7)},388M${X(12)},428Q${X(h + 20)},418 ${X(w * .64)},417M${X(h + 8)},404Q${X(h + 24)},384 ${X(w * .66)},372`, lc, 1.7, { opacity: .55 }) + sheen([[X(h + 24), 388, X(w * .72), 361, s * -3], [X(h + 34), 408, X(w * .7), 402, s * -2]], .36) });
      };
      return { bgBack: both(one) };
    } },
);
