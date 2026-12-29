/* ===== shop_scene.js — the atelier the customers walk into (viewBox 0 0 900 780) =====
   Drawn with the same kit as the backgrounds (scene_kit.js): a warm ink line, flat colour, lilac shade multiplied on,
   one light from the upper left (here: the window). Its contrast is weaker than a character's, so the customer stays in
   front, and the middle of the room is kept quiet. A phone held upright shows the middle 530 units; the sewing machine on
   the left and the dress form on the right are for wide screens.
   SHOP_DAY has ink; SHOP_NIGHT is the same room after closing: no ink line, one lamp, lit windows across the street. */
const SHOP = { w: 900, h: 780, floor: 590, vx: 450, vy: 330 };
const SHOP_DAY = {
  ink: '#7a5442', lw: 1.6,
  wall: ['#f0e4ca', '#e6d6b6'], stripe: '#dccaa4', motif: '#cdb78c', mould: '#f8f0df', pool: ['#fffdf2', '#fff6dc'],
  dado: '#7d9a89', dadoIn: '#728f7e', dadoHi: '#97b1a1', dadoSh: '#5d7a6a', skirting: '#5f7c6c', rail: '#a87750',
  wood: '#a06d48', woodHi: '#bd8a62', woodSh: '#7f5238', floor: ['#d2a878', '#c99d6c', '#dab384', '#cda271'], floorLn: '#a87a52',
  brass: '#dcb055', brassHi: '#f6dc97', brassSh: '#b0812f', iron: '#4b4650', ironHi: '#7d7682',
  red: '#9c3f45', redHi: '#bf6260', cream: '#f5ead3', creamHi: '#fffaf0', creamSh: '#dccfc6', navy: '#37486a', navyHi: '#6a7ea4', green: '#5f7f63', mustard: '#dba94a', terra: ['#c9784f', '#d68a60', '#eab08a'], brick: '#b9654f', wicker: ['#cfa36c', '#a87a48'],
  glass: ['#e6f1ec', '#bcd3d0'], sky: ['#cfe5ea', '#f8f1da'], cloud: '#ffffff', town: ['#cdd8d2', '#dcd9c8', '#c0cec9', '#b3c0bd'], awn: ['#d9a9a0', '#f6ecd9'], street: '#e9e0c6', pane: '#fffbe6',
  leaf: '#a9c49c', leafSh: '#8fb089', fern: ['#5f8560', '#73996c', '#8fb27c'], light: '#fff0bf',
};
const SHOP_NIGHT = Object.assign({}, SHOP_DAY, {
  ink: null, night: true,
  wall: ['#a98a63', '#7d6650'], stripe: '#8d7255', motif: '#c0a072', mould: '#c9b08a', pool: ['#ffe2a4', '#f6c57c'],
  dado: '#4c6a62', dadoIn: '#426058', dadoHi: '#6c8a7d', dadoSh: '#2f4a46', skirting: '#37534e', rail: '#7a5038',
  wood: '#80523a', woodHi: '#a87650', woodSh: '#5a3727', floor: ['#9c7250', '#936a49', '#a67b56', '#977050'], floorLn: '#6d4a33',
  brass: '#e0ad58', brassHi: '#ffe6a6', brassSh: '#9a6c2c', iron: '#2c2a3a', ironHi: '#57546a',
  red: '#8c3640', redHi: '#a8505a', cream: '#e6d3b0', creamHi: '#f4e4c4', creamSh: '#bfa694', navy: '#2c3c60', navyHi: '#4f6490', green: '#4a6a54', mustard: '#cf9a45', terra: ['#a35f42', '#b26c4b', '#c98a64'], wicker: ['#a67c50', '#7a5636'],
  glass: ['#8fa3b0', '#4d6076'], sky: ['#23305c', '#d98a6a'], cloud: '#6a5a86', town: ['#2f3a62', '#3b3f66', '#28335a', '#1f2a4e'], awn: ['#6a3a52', '#8a7a86'], street: '#2a2f52', pane: '#ffd68a',
  leaf: '#3d5566', leafSh: '#334a5c', fern: ['#46654e', '#567a5a', '#6f9468'], light: '#ffdf9a',
});
/* o: viewBox, par (preserveAspectRatio), wh [width, height], light: false for no sunbeams */
function shopScene(P, T = SHOP_DAY, o = {}) {
  const K = sceneKit(P, { ink: T.ink, lw: T.lw }), { ctx, nl, p, l, pen, sh, cel, within, grad, rad, glow, rect, curve, ellPath, limb, blossom, frond, dots, ivyLeaf, foliage, deck, clumpD, heapD } = K;
  const I = T.ink, W = SHOP.w, H = SHOP.h, F = SHOP.floor;
  const box = (x, y, w, h, c, hi, w2 = T.lw) => cel(rect(x, y, w, h), c, hi ? nl(rect(x, y, w, Math.min(3, h * .3)), hi) : '', w2);
  /* a rod, a cord, a band: ink round it, colour, a light along it */
  const rod = (d, c, w, hi) => (I ? path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) : '') + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': r1(w * .32), 'stroke-linecap': 'round', transform: `translate(${r1(-w * .2)},${r1(-w * .22)})` }) : '');
  const ringD = (cx, cy, rx, ry, qx, qy) => ellPath(cx, cy, rx, ry) + ellPath(cx, cy, qx, qy), hole = { 'fill-rule': 'evenodd' };
  let s = '';

  /* ---- wall: papered with a sprig between beaded stripes ---- */
  s += nl(rect(0, 0, W, F), grad('wall', [[0, T.wall[1]], [.55, T.wall[0]], [1, T.wall[0]]]));
  const sprig = (x, y) => `<path d="M${x},${y + 20}C${x - 1},${y + 10} ${x + 1},${y + 4} ${x},${y - 3}" fill="none" stroke="${T.motif}" stroke-width="1.4" stroke-linecap="round"/><path d="M${x},${y + 14}C${x - 10},${y + 12} ${x - 14},${y + 5} ${x - 13},${y - 2}C${x - 6},${y} ${x - 1},${y + 6} ${x},${y + 14}ZM${x},${y + 14}C${x + 10},${y + 12} ${x + 14},${y + 5} ${x + 13},${y - 2}C${x + 6},${y} ${x + 1},${y + 6} ${x},${y + 14}ZM${x},${y - 3}C${x - 8},${y - 6} ${x - 8},${y - 14} ${x - 5},${y - 19}L${x - 2},${y - 14}L${x},${y - 21}L${x + 2},${y - 14}L${x + 5},${y - 19}C${x + 8},${y - 14} ${x + 8},${y - 6} ${x},${y - 3}Z" fill="${T.motif}"/><path d="M${x - 2.4},${y - 13}V${y - 7}M${x + 2.4},${y - 13}V${y - 7}" stroke="${T.wall[0]}" stroke-width=".9" stroke-linecap="round"/><path d="M${x - 9},${y + 8}Q${x - 4},${y + 9} ${x},${y + 13}M${x + 9},${y + 8}Q${x + 4},${y + 9} ${x},${y + 13}" fill="none" stroke="${T.wall[0]}" stroke-width=".8" opacity=".8"/>`;
  ctx.def('paper', `<pattern id="__ID__" width="68" height="92" patternUnits="userSpaceOnUse" x="416" y="6"><path d="M-7,0H7V92H-7ZM61,0H75V92H61Z" fill="${T.stripe}" opacity=".45"/><path d="M8.6,0V92M59.4,0V92" stroke="${T.stripe}" stroke-width="1.1" opacity=".8"/><path d="${Array.from({ length: 8 }, (_, i) => disc(0, 6 + i * 11.5, 1.5) + disc(68, 6 + i * 11.5, 1.5)).join('')}" fill="${T.motif}" opacity=".7"/><g opacity=".52">${sprig(34, 26)}</g><g opacity=".5"><path d="${disc(34, 72, 2.2)}M34,60L38,72L34,84L30,72Z" fill="none" stroke="${T.motif}" stroke-width="1.1"/></g></pattern>`);
  s += nl(rect(0, 0, W, 430), ctx.url('paper'));
  // light pooling behind the customer keeps the silhouette clear
  s += ell(450, 300, 250, 290, { fill: rad('pool', [[0, T.pool[0], .9], [.55, T.pool[1], .5], [1, T.pool[1], 0]]) });

  /* ---- panelling ---- */
  const dy = 436;
  s += nl(rect(0, dy, W, F - dy), T.dado);
  for (let i = -4; i <= 4; i++) {
    const x = 450 + i * 124 - 50, y = dy + 26, w = 100, h = F - dy - 62;
    s += nl(rect(x - 5, y - 5, w + 10, h + 10), T.dadoHi, { opacity: .35 }) + p(rect(x, y, w, h), T.dadoIn, 1.3) + nl(`M${x},${y}h${w}l-7,7h${-w + 14}v${h - 14}l-7,7z`, T.dadoSh, { opacity: .55 }) + nl(`M${x + w},${y + h}h${-w}l7,-7h${w - 14}v${-h + 14}l7,-7z`, T.dadoHi, { opacity: .8 }) + l(rect(x + 7, y + 7, w - 14, h - 14), 1, .55);
    s += path(rect(x + 13, y + 13, w - 26, h - 26), { fill: 'none', stroke: T.dadoHi, 'stroke-width': 1.2, opacity: .55 }) + pen(`M${x + 24},${y + 24}q12,-2 26,1M${x + 60},${y + 48}q10,2 20,0`, 1.1, .5, T.dadoHi);
  }
  s += box(-5, dy - 12, W + 10, 16, T.rail, T.woodHi) + l(`M0,${dy - 5}H${W}`, 1, .4) + sh(rect(0, dy + 4, W, 7), .1);
  s += box(-5, F - 22, W + 10, 24, T.skirting, T.dadoHi) + l(`M0,${F - 15}H${W}`, 1, .5);
  // cornice with a row of dentils
  s += box(-5, -5, W + 10, 28, T.mould) + l(`M0,7H${W}`, 1, .45) + nl(Array.from({ length: 60 }, (_, i) => rect(i * 15.2 - 2, 12, 8, 7)).join(''), T.wall[1], { opacity: .8 }) + sh(rect(0, 23, W, 8), .08);

  /* ---- floor ---- */
  s += deck(SHOP.vx, SHOP.vy, F, H, 46, T.floor, T.floorLn, 11, { len: 74 }) + sh(rect(0, F, W, 9), .12);

  s += shopWindow(82, 84, 212, 330);
  s += shopShelf(566, 206, 262);
  s += lamp(372, 46);
  s += sewingTable(12, 548);

  /* ---- rug and tailor's podium ---- */
  s += rug(450, 706, 312, 62);
  if (!T.night) s += floorLight();
  s += dressForm(812, 352);
  // the mirror stands on the edge of the rug
  s += shopMirror(660, 246, 116, 372);
  s += podium(450, 700, 150, 27, 20);
  /* ---- side table with the customer's tea ---- */
  s += sideTable(234, 584);
  if (o.light !== false && !T.night) s += lightShafts();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.viewBox || `0 0 ${W} ${H}`}" preserveAspectRatio="${o.par || 'xMidYMax slice'}"${o.wh ? ` width="${o.wh[0]}" height="${o.wh[1]}"` : ''}><defs>${ctx.defsMarkup()}</defs>${s}</svg>`;

  /* ---------- parts ---------- */
  /* the rug is drawn as a round one and laid flat */
  function rug(cx, cy, rx, ry) {
    const ring = (a, b, c, q = {}) => nl(ellPath(0, 0, a, a) + ellPath(0, 0, b, b), c, { ...hole, ...q }), at = (i, n, r, off = 0) => { const a = (i + off) / n * 6.2832; return [Math.cos(a) * r, Math.sin(a) * r, a]; };
    let q = nl(ellPath(0, 0, rx, rx), T.red) + ring(rx - 3, rx - 8, T.redHi, { opacity: .7 }) + ring(294, 272, T.cream) + ring(262, 257, T.cream) + ring(184, 178, T.cream) + ring(172, 169, T.mustard, { opacity: .9 });
    for (let r = 176; r < 312; r += 7) q += circ(0, 0, r, { fill: 'none', stroke: T.night ? '#5d1f2c' : '#7f2c36', 'stroke-width': .9, opacity: .22 });
    let dia = '', d2 = '', leaf = '', fl = '', fl2 = '', eye = '', bud = '';
    for (let i = 0; i < 40; i++) { const [x, y, a] = at(i, 40, 283), c = Math.cos(a), n = Math.sin(a), m = (u, v) => `${r1(x + u * c - v * n)},${r1(y + u * n + v * c)}`; dia += `M${m(-9, 0)}L${m(0, -11)}L${m(9, 0)}L${m(0, 11)}Z`; d2 += `M${m(-4, 0)}L${m(0, -5)}L${m(4, 0)}L${m(0, 5)}Z`; }
    for (let i = 0; i < 20; i++) { const [x, y, a] = at(i, 20, 221); if (i % 2) fl += blossom(x, y, 22, a, 1); else fl2 += blossom(x, y, 18, a, 1); eye += disc(x, y, 5.6); const [u, v, b] = at(i, 20, 221, .5); leaf += K.oval(u + Math.cos(b) * 13, v + Math.sin(b) * 13, 16, b + .7) + K.oval(u - Math.cos(b) * 13, v - Math.sin(b) * 13, 16, b - .7); bud += disc(...at(i, 20, 246, .5).slice(0, 2), 4) + disc(...at(i, 20, 196, .5).slice(0, 2), 4); }
    q += nl(dia, T.red) + nl(d2, T.mustard) + nl(leaf, T.green) + nl(fl, T.cream) + nl(fl2, T.redHi) + nl(eye, T.mustard) + nl(bud, T.cream, { opacity: .85 });
    let stitch = ''; for (let i = 0; i < 96; i++) { const a = i / 96 * 6.2832, c = Math.cos(a), n = Math.sin(a); stitch += `M${r1(cx + c * rx)},${r1(cy + n * ry)}L${r1(cx + c * (rx - 6))},${r1(cy + n * (ry - 1.6))}`; }
    return sh(ellPath(cx + 8, cy + 6, rx + 6, ry + 2), .1) + g(q, { transform: `translate(${cx},${cy}) scale(1,${r2(ry / rx * 100) / 100})` }) + path(stitch, { stroke: T.cream, 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: .8 }) + (I ? path(ellPath(cx, cy, rx, ry), { fill: 'none', stroke: I, 'stroke-width': 1.6 }) : '');
  }

  function podium(cx, cy, rx, ry, h) {
    const side = `M${cx - rx},${cy}V${cy + h}A${rx},${ry} 0 0 0 ${cx + rx},${cy + h}V${cy}A${rx},${ry} 0 0 1 ${cx - rx},${cy}Z`, arcL = v => `M${cx - rx},${cy + v}A${rx},${ry} 0 0 0 ${cx + rx},${cy + v}`;
    let q = sh(ellPath(cx + 14, cy + h + 7, rx + 10, ry + 3), .16);
    q += cel(side, T.wood, nl(rect(cx - rx + 12, cy - 10, 26, 80), T.woodHi, { opacity: .5 }) + sh(`M${cx + 30},${cy - 40}H${cx + rx + 5}V${cy + h + 40}H${cx + 58}Z`, .1) + l(arcL(15), 1, .35));
    q += rod(arcL(7.4), T.brass, 4, T.brassHi) + nl(dots(Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (i + .5) / 21; return [cx - Math.cos(a) * rx * .995, cy + 7.6 + Math.sin(a) * ry * .995]; }), 1.1), T.brassSh);
    // parquet: boards fanning out from the middle, a dark ring let in
    let fan = '', seam = '', gr = ''; const R = rng(5); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = (i + 1) / 18 * 6.2832, P1 = (t, k) => `${r1(cx + Math.cos(t) * rx * k)},${r1(cy + Math.sin(t) * ry * k)}`; if (i % 2) fan += `M${cx},${cy}L${P1(a, 1.02)}L${P1(b, 1.02)}Z`; seam += `M${P1(a, .36)}L${P1(a, 1)}`; const t = lerp(a, b, .3 + R() * .4); gr += `M${P1(t, .48)}L${P1(t, .62 + R() * .2)}`; }
    q += cel(ellPath(cx, cy, rx, ry), T.woodHi, nl(fan, T.wood, { opacity: .35 }) + l(seam, 1, .35) + l(gr, .9, .22) + nl(ellPath(cx, cy, rx * .36, ry * .36), T.wood) + nl(ellPath(cx, cy, rx * .31, ry * .31), T.woodHi) + nl(ringD(cx, cy, rx - 14, ry - 3.4, rx - 18, ry - 4.6), T.woodSh, { ...hole, opacity: .6 }) + nl(ringD(cx, cy, rx - 1, ry - .4, rx - 4, ry - 1.2), '#ffffff', { ...hole, opacity: .25 }));
    // a tape measure left on its edge
    const tp = [[322, 690], [340, 703], [350, 716], [349, 734], [336, 746], [318, 748], [312, 740]], sp = K.spine(tp, 30); let tick = ''; sp.forEach((a, i) => { if (!i || i > 29) return; const b = sp[i - 1], u = a.x - b.x, v = a.y - b.y, n = Math.hypot(u, v) || 1, k = i % 5 ? 1.5 : 3; tick += `M${r1(a.x - v / n * 3)},${r1(a.y + u / n * 3)}l${r1(v / n * k)},${r1(-u / n * k)}`; });
    return q + sh(limb(tp.map(([x, y]) => [x + 3, y + 4]), 3.6, 3.6, 24), .16) + p(tube(sp, () => 3.6, 'flat', 'flat'), T.mustard, 1.1) + path(tick, { stroke: T.night ? '#5a3727' : '#7a4a2a', 'stroke-width': .8 }) + p('M319,687.4l5,-3l3,5.4l-5,3z', T.brass, .9);
  }

  function lamp(cx, y) {
    const d = `M${cx - 9},${y}h18q4,16 20,22q14,6 15,18h-88q1,-12 15,-18q16,-6 20,-22z`;
    return rod(`M${cx},22V${y - 8}`, T.brass, 2.4, T.brassHi) + p(`M${cx - 13},22H${cx + 13}Q${cx + 11},30 ${cx + 3},31H${cx - 3}Q${cx - 11},30 ${cx - 13},22Z`, T.brass, 1.3) + ell(cx, y + 62, 96, 78, { fill: rad('glow', [[0, '#fff3c0', .78], [1, '#fff3c0', 0]]) })
      + p(ellPath(cx, y + 40, 44, 6), T.creamSh, 1.4) + ell(cx, y + 43, 14, 8.6, { fill: '#fffbe6' }) + ell(cx, y + 43, 14, 8.6, { fill: 'none', stroke: T.brass, 'stroke-width': 1.2, opacity: .8 })
      + cel(d, T.green, sh(`M${cx + 14},${y - 4}h60v50h-40q-4,-24 -20,-50z`, .13) + nl(`M${cx - 36},${y + 36}q3,-9 14,-14q12,-6 15,-20h3q-1,15 -13,22q-12,5 -14,13z`, '#ffffff', { opacity: .3 }) + nl(`M${cx - 46},${y + 35.6}h92v5h-92z`, T.cream, { opacity: .9 }) + l(`M${cx - 44},${y + 35}h88`, 1, .5))
      + box(cx - 9, y - 9, 18, 10, T.brass, T.brassHi, 1.3) + l(`M${cx - 9},${y - 4}h18`, .9, .5) + rod(`M${cx + 22},${y + 41}V${y + 66}`, T.brass, 1.2) + p(disc(cx + 22, y + 69, 3), T.brass, 1.1);
  }

  function shopWindow(x, y, w, h) {
    const f = 13, arch = 26, hb = y + h, open = `M${x},${y + arch}Q${x + w / 2},${y - arch} ${x + w},${y + arch}V${y + h}H${x}Z`;
    // the street outside: no lines, pale (far away)
    const panes = (x0, y0, nx, ny, dx, dy2, a, b, op = .72) => nl(Array.from({ length: nx * ny }, (_, i) => rect(x0 + (i % nx) * dx, y0 + Math.floor(i / nx) * dy2, a, b)).join(''), T.pane, { opacity: op });
    let v = nl(rect(x - 5, y - 40, w + 10, h + 50), grad('sky', [[0, T.sky[0]], [.75, T.sky[1]]])) + nl(heapD(x + 60, y + 84, 90, 18, 3) + heapD(x + 170, y + 58, 80, 16, 6), T.cloud, { opacity: T.night ? .35 : .8 });
    v += nl(`M${x - 5},${hb - 178}l14,-12v-12h8v6l16,-13l26,22v-10h8v18l24,-18l28,22l22,-16l30,20l18,-14v220h-194z`, T.town[0], { opacity: .8 });
    v += nl(`M${x - 5},${hb - 146}h66v150h-66z`, T.town[1]) + nl(`M${x - 8},${hb - 146}L${x + 6},${hb - 174}H${x + 50}L${x + 64},${hb - 146}Z`, T.town[3]) + nl(rect(x + 12, hb - 188, 9, 18), T.town[3]) + panes(x + 18, hb - 166, 2, 1, 20, 0, 9, 13) + panes(x + 6, hb - 134, 3, 2, 18, 30, 10, 18) + nl(rect(x - 5, hb - 78, 66, 3), T.town[3]);
    v += nl(`M${x + 138},${hb - 176}h82v180h-82z`, T.town[2]) + nl(rect(x + 134, hb - 182, 90, 7) + rect(x + 138, hb - 96, 82, 4), T.town[3]) + nl(rect(x + 176, hb - 206, 10, 26) + rect(x + 196, hb - 198, 8, 18), T.town[3]) + panes(x + 146, hb - 166, 3, 2, 22, 34, 12, 22) + nl(rect(x + 146, hb - 74, 58, 46), T.pane, { opacity: .8 }) + nl(rect(x + 160, hb - 44, 12, 16) + rect(x + 178, hb - 52, 9, 24), T.town[3], { opacity: .8 });
    for (let i = 0; i < 7; i++) v += nl(`M${x + 140 + i * 10},${hb - 88}h10l${1 + i * .3},18h-11z`, T.awn[i % 2]);
    const tr = (cx, cy, k, q) => nl(limb([[cx, hb], [cx - 1, cy + 20 * k], [cx + 2, cy]], 3.4 * k, 2 * k, 8), T.night ? '#3a3350' : '#b8a184') + nl(clumpD(cx + 2, cy - 8 * k, 40 * k, 34 * k, q, 12), T.leafSh) + nl(clumpD(cx - 7 * k, cy - 17 * k, 28 * k, 22 * k, q + 2, 10), T.leaf) + nl(K.tufts(cx, cy - 8 * k, 34 * k, 28 * k, q + 4, 14, 5), 'none', { stroke: T.night ? '#4f6a78' : '#c3d8b2', 'stroke-width': 1.3, 'stroke-linecap': 'round' });
    v += tr(x + 104, hb - 66, 1.1, 5) + nl(rect(x - 5, hb - 26, w + 10, 40), T.street) + nl(rect(x - 5, hb - 26, w + 10, 2.4), T.town[3], { opacity: .7 }) + nl(Array.from({ length: 6 }, (_, i) => clumpD(x + 70 + i * 13, hb - 27, 9, 7, i + 9, 7)).join(''), T.leafSh);
    v += nl(rect(x + 128, hb - 104, 2.6, 80) + rect(x + 124, hb - 28, 10.6, 5) + `M${x + 123},${hb - 104}h12.6l-2,-13h-8.6zM${x + 122},${hb - 117}l7.3,-6l7.3,6z`, T.town[3]) + (T.night ? glow(x + 129, hb - 110, 26, 26, '#ffe0a0', .9) : '');
    if (T.night) v += circ(x + 158, y + 34, 8, { fill: '#fff0cc' }) + glow(x + 158, y + 34, 26, 26, '#fff0cc', .5);
    let q = sh(`M${x - f + 8},${y + arch - 10}h${w + 2 * f}v${h - arch + 34}h${-w - 2 * f}z`, .1);
    q += cel(`M${x - f},${y + arch - 6}Q${x + w / 2},${y - arch - 20} ${x + w + f},${y + arch - 6}V${y + h + f}H${x - f}Z`, T.wood, nl(rect(x - f, y, 4, h + 30), T.woodHi, { opacity: .8 }) + pen(`M${x - 6},${y + 80}q2,40 0,90M${x - 9},${y + 200}q-1,40 1,70M${x + w + 6},${y + 60}q-2,40 0,80M${x + w + 9},${y + 190}q1,40 -1,80`, 1.1, .5));
    // glazing bars; the shadow of the frame falls on them and on the view alike, so all of it is one group
    const bars = [1, 2].map(i => `M${x + w * i / 3},${y - 10}V${y + h}`).join('') + [.27, .52, .77].map(k => `M${x},${r1(y + h * k)}H${x + w}`).join('');
    q += g(v + nl(`M${x},${y + 150}L${x + 120},${y - 20}h34L${x},${y + 210}ZM${x + 60},${y + h}L${x + w},${y + 116}v26L${x + 86},${y + h}Z`, '#ffffff', { opacity: T.night ? .08 : .26 }) + (I ? path(bars, { stroke: I, 'stroke-width': 8.4 }) : '') + path(bars, { stroke: T.mould, 'stroke-width': I ? 5.4 : 6 }) + path(bars, { stroke: '#ffffff', 'stroke-width': 1.2, opacity: T.night ? .25 : .8, transform: 'translate(-1.4,-1.2)' }) + sh(open + `M${x + 8},${y + arch + 9}Q${x + w / 2},${y - arch + 12} ${x + w + 8},${y + arch + 9}V${y + h}H${x + 8}Z`, .1, hole), { 'clip-path': ctx.clip(open) });
    q += I ? path(open, { fill: 'none', stroke: I, 'stroke-width': 1.8 }) : '';
    // sill
    q += box(x - f - 10, y + h + f - 4, w + 2 * f + 20, 13, T.woodHi, T.night ? '#c08a60' : '#d6a67c') + sh(rect(x - f - 4, y + h + f + 9, w + 2 * f + 14, 7), .14) + l(`M${x},${y + h + f + 4}h70M${x + 120},${y + h + f + 5}h60`, .9, .35);
    const sy = y + h + f - 4; q += fern(x + w - 34, sy) + books(x + 86, sy) + can(x + 34, sy);
    q += drape(x - f - 12, y - 8, h + 8, 1) + drape(x + w + f + 12, y - 8, h + 8, -1);
    return q + pelmet(x - f - 22, y - 34, w + 2 * f + 44);
  }
  /* a linen drape: folds that run from the rail to the tie and out again */
  function drape(x, y, h, k) {
    const ty = y + h * .62, X = d => r1(x + k * d), top = u => 66 * u, tie = u => 17 * Math.pow(u, .9), bot = u => 36 * u, side = (u, back) => { const a = X(top(u)), b = X(tie(u)), c = X(bot(u)), y1 = r1(y + h * .3), y2 = r1(ty - 44), y3 = r1(ty + 40), y4 = r1(y + h * .86); return back ? `L${c},${y + h}C${c},${y4} ${b},${y3} ${b},${r1(ty)}C${b},${y2} ${a},${y1} ${a},${y}` : `M${a},${y}C${a},${y1} ${b},${y2} ${b},${r1(ty)}C${b},${y3} ${c},${y4} ${c},${y + h}`; }, strip = (u, v) => side(u) + side(v, 1) + 'Z';
    const F2 = [0, .08, .17, .24, .35, .43, .55, .63, .74, .82, .92, 1], C = [T.creamSh, T.cream, T.creamHi, T.cream, T.creamSh, T.cream, T.creamHi, T.creamSh, T.cream, T.creamHi, T.cream];
    let q = sh(side(0) + side(1, 1) + 'Z', .1, { transform: `translate(${k * 6},5)` }) + g(F2.slice(0, -1).map((u, i) => nl(strip(u, F2[i + 1] + .006), C[i])).join('')) + (I ? path(F2.slice(1, -1).map(u => side(u)).join(''), { fill: 'none', stroke: I, 'stroke-width': .9, opacity: .38 }) : '');
    // a red braid down the free edge
    q += nl(strip(.93, .985), T.red) + (I ? path(strip(0, 1), { fill: 'none', stroke: I, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }) : '');
    q += cel(`M${X(-3)},${ty - 7}Q${X(8)},${ty + 4} ${X(20)},${ty - 8}V${ty + 5}Q${X(8)},${ty + 15} ${X(-3)},${ty + 5}Z`, T.red, nl(`M${X(-3)},${ty - 7}Q${X(8)},${ty + 4} ${X(20)},${ty - 8}v3Q${X(8)},${ty + 8} ${X(-3)},${ty - 3}Z`, T.redHi), 1.4);
    return q + p(disc(X(17), ty - 1, 3.4), T.brass, 1.1) + cel(`M${X(15)},${ty + 6}h${k * 5}l${k * 2},17h${-k * 9}z`, T.brass, l([-1, 1.4, 4].map(u => `M${X(15.6 + u)},${ty + 8}l${k * u * .3},14`).join(''), .8, .5), 1);
  }
  function pelmet(x, y, w) {
    const n = 7, u = w / n; let e = `M${r1(x)},${y}H${r1(x + w)}V${y + 26}`; for (let i = n; i > 0; i--) e += `Q${r1(x + u * (i - .5))},${y + 46} ${r1(x + u * (i - 1))},${y + 26}`; e += 'Z';
    let st = ''; for (let i = 0; i < n; i++) st += nl(rect(x + u * i, y, u, 50), i % 2 ? T.cream : T.red) + nl(rect(x + u * i, y, u * .22, 50), i % 2 ? T.creamHi : T.redHi, { opacity: .7 });
    const cut = e.replace(/M[^Q]*/, `M${r1(x + w)},${y + 26}`).replace('Z', '');
    return sh(e.replace(/(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g, (m, a, b) => `${a},${r1(+b + 6)}`), .12) + cel(e, T.red, st + sh(rect(x, y, w, 6), .1) + l(Array.from({ length: n + 1 }, (_, i) => `M${r1(x + u * i)},${y}V${y + 27}`).join(''), 1, .45)) + rod(cut, T.brass, 2.4, T.brassHi)
      + Array.from({ length: n - 1 }, (_, i) => p(disc(x + u * (i + 1), y + 29, 2.4), T.brass, .9) + p(`M${r1(x + u * (i + 1) - 2)},${y + 31}h4l1,9h-6z`, T.brass, .9)).join('') + box(x - 4, y - 7, w + 8, 9, T.wood, T.woodHi, 1.4);
  }
  function fern(x, y) {
    let q = ''; const fo = { ink: I || T.fern[0], w: I ? .8 : .5, rib: T.fern[2], leaf: .24, fat: .2, hang: .12 };
    for (const [a, len, b, t] of [[-2.75, 52, -.9, 0], [-.4, 52, .9, 0], [-2.35, 60, -.8, 1], [-.8, 60, .8, 1], [-1.95, 60, -.5, 0], [-1.2, 60, .5, 0], [-1.57, 58, .2, 1], [-2.95, 38, -.7, 1], [-.2, 38, .7, 1]]) q += frond(x, y - 34, len, a, b, 13, t ? [T.fern[2], T.fern[1]] : [T.fern[1], T.fern[0]], fo);
    return sh(ellPath(x + 5, y, 22, 3), .14) + q + p(`M${x - 19},${y - 4}H${x + 19}L${x + 15},${y}H${x - 15}Z`, T.terra[1], 1.2) + cel(`M${x - 17},${y - 32}h34l-4,29h-26z`, T.terra[0], nl(`M${x - 17},${y - 32}h7l2,29h-5z`, T.terra[2], { opacity: .7 }) + sh(rect(x + 5, y - 32, 14, 32), .13) + nl(`M${x - 15},${y - 18}h30l-.6,4h-28.8z`, T.cream, { opacity: .5 })) + box(x - 20, y - 38, 40, 9, T.terra[1], T.terra[2], 1.4);
  }
  function books(x, y) {
    const b = (x0, y0, w, h, c, hi) => cel(`M${x0 + 3},${y0}H${x0 + w}V${y0 + h}H${x0 + 3}Q${x0 - 2},${y0 + h / 2} ${x0 + 3},${y0}Z`, c, nl(rect(x0, y0, w + 4, 1.8), hi) + nl(rect(x0 + 6, y0, 2, h) + rect(x0 + w - 9, y0, 2, h), T.cream, { opacity: .85 }) + nl(rect(x0 + 14, y0 + h * .4, w - 28, 1.4), T.cream, { opacity: .7 }), 1.3);
    return sh(rect(x - 22, y - 2, 52, 3), .14) + b(x - 24, y - 9, 48, 9, T.navy, T.navyHi) + b(x - 19, y - 17, 40, 8, T.mustard, T.brassHi) + b(x - 23, y - 26, 43, 9, T.red, T.redHi) + nl(`M${x + 9},${y - 17.4}v8l2.4,-2l2.4,2v-8z`, T.green);
  }
  // a small brass watering can
  function can(x, y) { return sh(ellPath(x + 2, y, 15, 2.6), .14) + rod(`M${x + 9},${y - 8}L${x + 22},${y - 21}`, T.brass, 2.6, T.brassHi) + p(`M${x + 19},${y - 25}l7,5l-3,2.4l-6,-4.6z`, T.brass, 1) + rod(`M${x - 10},${y - 15}q-9,1 -7,8q1,4 7,3`, T.brass, 1.8) + cel(`M${x - 11},${y}L${x - 9},${y - 19}H${x + 9}L${x + 11},${y}Z`, T.brass, nl(`M${x - 11},${y}L${x - 9},${y - 19}h5l-2,19z`, T.brassHi) + sh(rect(x + 4, y - 20, 10, 22), .13) + l(`M${x - 10},${y - 5}H${x + 10}`, .9, .5), 1.2); }

  /* ---- shelf: a hat box, folded knitwear, a clock, ivy ---- */
  function shopShelf(x, y, w) {
    let q = sh(rect(x + 6, y + 10, w, 12), .12);
    q += hatBox(x + 44, y, 31, 40) + knits(x + 88, y) + clock(x + 202, y) + ivy(x + 244, y);
    q += cel(rect(x, y, w, 11), T.wood, nl(rect(x, y, w, 2.6), T.woodHi) + pen(`M${x + 20},${y + 6}h50M${x + 90},${y + 7}h70M${x + 180},${y + 6}h46`, 1, .45));
    for (const bx of [x + 22, x + w - 22]) q += cel(`M${bx - 4},${y + 11}h8v18q0,10 -9,12q3,-6 1,-12z`, T.brass, nl(rect(bx - 4, y + 11, 2.6, 30), T.brassHi), 1.3) + rod(`M${bx + 3},${y + 14}q10,1 9,9q-2,6 -7,3`, T.brass, 1.7, T.brassHi);
    // shears and a tape on hooks under it
    q += l(`M${x + 177.6},${y + 17}L${x + 172},${y + 27}M${x + 177.6},${y + 17}L${x + 183},${y + 27}`, 1.4, 1, T.red) + p(disc(x + 177.6, y + 17, 2.4), T.brass, 1) + rod(`M${x + 172},${y + 27}a5.4,6.6 0 1 0 .1,0M${x + 183},${y + 27}a5.4,6.6 0 1 0 .1,0`, T.red, 2.6, T.redHi) + cel(`M${x + 173},${y + 40}L${x + 181},${y + 46}L${x + 186},${y + 78}L${x + 176},${y + 50}Z`, T.creamHi, sh(rect(x + 181, y + 40, 8, 40), .13), 1.1) + cel(`M${x + 182},${y + 40}L${x + 174},${y + 46}L${x + 169},${y + 78}L${x + 179},${y + 50}Z`, T.creamHi, '', 1.1) + p(disc(x + 177.6, y + 47, 1.6), T.brass, .9);
    return q;
  }
  function hatBox(cx, y, r, h) {
    const d = `M${cx - r},${y - h}V${y - 5}Q${cx},${y + 5} ${cx + r},${y - 5}V${y - h}Z`; let st = ''; for (let i = 0; i < 9; i += 2) { const a = -1 + i / 4.5, b = a + .22; st += rect(cx + r * Math.sin(a * 1.5), y - h, r * (Math.sin(b * 1.5) - Math.sin(a * 1.5)), h + 6); }
    const lid = `M${cx - r - 3},${y - h - 12}V${y - h}Q${cx},${y - h + 9} ${cx + r + 3},${y - h}V${y - h - 12}Q${cx},${y - h - 21} ${cx - r - 3},${y - h - 12}Z`;
    return sh(ellPath(cx + 5, y, r + 4, 3), .12) + cel(d, T.cream, nl(st, T.navy) + nl(rect(cx - r, y - h, 5, h), '#ffffff', { opacity: .3 }) + sh(`M${cx + r * .45},${y - h - 5}H${cx + r + 2}V${y + 6}H${cx + r * .55}Z`, .12)) + p(ellPath(cx, y - 18, 10, 9), T.cream, 1.2) + path(ellPath(cx, y - 18, 7.8, 6.8), { fill: 'none', stroke: T.brass, 'stroke-width': 1 }) + pawMark(cx, y - 17, 3.4, T.red)
      + cel(lid, T.navy, nl(`M${cx - r - 3},${y - h - 12}Q${cx},${y - h - 21} ${cx + r + 3},${y - h - 12}Q${cx},${y - h - 3} ${cx - r - 3},${y - h - 12}Z`, T.navyHi, { opacity: .7 }) + nl(`M${cx - r - 3},${y - h - 4}Q${cx},${y - h + 5} ${cx + r + 3},${y - h - 4}v2.6Q${cx},${y - h + 7.6} ${cx - r - 3},${y - h - 1.4}Z`, T.brass) + sh(`M${cx + r * .5},${y - h - 24}h30v40h-26z`, .12))
      + cel(`M${cx},${y - h - 16}c-10,-12 -20,-8 -16,0c2,4 10,3 16,0c10,-12 20,-8 16,0c-2,4 -10,3 -16,0z`, T.red, nl(`M${cx - 13},${y - h - 19}q5,-4 10,1q-6,-1 -10,-1zM${cx + 5},${y - h - 18}q5,-5 9,-1q-4,0 -9,1z`, T.redHi), 1.3) + p(ellPath(cx, y - h - 15, 3, 3), T.redHi, 1) + p(`M${cx - 2},${y - h - 13}l-8,9l4.6,-.6l1.6,3.6l4,-10zM${cx + 2},${y - h - 13}l8,9l-4.6,-.6l-1.6,3.6l-4,-10z`, T.red, 1);
  }
  function knits(x, y) {
    let q = sh(rect(x + 4, y - 3, 80, 3), .12), yy = y; const cols = [[T.navy, T.navyHi, 'rib'], [T.cream, T.creamHi, 'cable'], [T.mustard, T.brassHi, 'plain'], [T.green, T.dadoHi, 'isle'], [T.brick, T.redHi, 'stripe']];
    cols.forEach(([c, hi, t], i) => {
      const w = 76 - i * 2.4, h = 14, xx = x + (i % 2 ? 2.5 : 0) + i * .7; yy -= h; const X = u => r1(xx + u), Y = v => r1(yy + v), d = `M${X(6)},${Y(0)}H${X(w - 4)}Q${X(w + 4)},${Y(h / 2)} ${X(w - 4)},${Y(h)}H${X(6)}Q${X(-1)},${Y(h * .75)} ${X(4)},${Y(h / 2)}Q${X(-1)},${Y(h * .25)} ${X(6)},${Y(0)}Z`;
      let k = ''; if (t === 'rib') k = l(Array.from({ length: 14 }, (_, j) => `M${X(9 + j * 4.8)},${Y(1)}v${h - 2}`).join(''), 1, .5, hi); else if (t === 'cable') k = l(Array.from({ length: 7 }, (_, j) => `M${X(12 + j * 9)},${Y(1)}q5,3 0,6q-5,3 0,6M${X(16 + j * 9)},${Y(1)}q-5,3 0,6q5,3 0,6`).join(''), 1, .55, I ? I : T.creamSh); else if (t === 'isle') k = nl(Array.from({ length: 8 }, (_, j) => `M${X(9 + j * 8)},${Y(7)}l3,-3.4l3,3.4l-3,3.4z`).join(''), T.cream) + nl(Array.from({ length: 8 }, (_, j) => disc(xx + 16 + j * 8, yy + 7, 1)).join(''), T.mustard) + l(`M${X(5)},${Y(2.4)}H${X(w - 2)}M${X(5)},${Y(11.8)}H${X(w - 2)}`, 1, .7, T.cream); else if (t === 'stripe') k = nl(rect(xx + 4, yy + 3, w - 4, 2) + rect(xx + 4, yy + 9, w - 4, 2), T.cream, { opacity: .85 });
      q += cel(d, c, nl(rect(xx, yy, w + 6, 2.2), hi, { opacity: .8 }) + k + sh(rect(xx, yy + h - 4, w + 6, 5), .1) + sh(rect(xx + w - 12, yy, 20, h), .08), 1.4) + l(`M${X(4)},${Y(h / 2)}H${X(18)}`, 1.1, .5);
    });
    return q + cel(`M${x + 16},${yy + 7}v14l4,3l4,-3v-14z`, T.creamHi, '', 1) + l(`M${x + 18},${yy + 12}h4M${x + 18},${yy + 15}h4`, .8, .6);
  }
  function clock(cx, y) {
    const c = I || T.woodSh; let mk = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = i % 3 ? 16 : 14; mk += `M${r1(cx + Math.cos(a) * r0)},${r1(y - 31 + Math.sin(a) * r0)}L${r1(cx + Math.cos(a) * 17.8)},${r1(y - 31 + Math.sin(a) * 17.8)}`; }
    return sh(ellPath(cx + 5, y, 24, 3), .12) + rod(`M${cx - 14},${y - 9}l-6,8M${cx + 14},${y - 9}l6,8`, T.brass, 3, T.brassHi) + p(`M${cx - 25},${y - 48}a10,8 -38 0 1 16,-9zM${cx + 25},${y - 48}a10,8 38 0 0 -16,-9z`, T.brass, 1.3) + rod(`M${cx},${y - 56}v-7`, T.brass, 2.2) + p(disc(cx, y - 64, 2.6), T.brass, 1)
      + cel(ellPath(cx, y - 31, 25, 25), T.brass, nl(ringD(cx, y - 31, 25, 25, 22, 22), T.brassHi, hole) + sh(`M${cx + 8},${y - 60}h30v60h-34q16,-24 4,-60z`, .13)) + cel(ellPath(cx, y - 31, 19.5, 19.5), T.mould, sh(ringD(cx, y - 31, 20, 20, 19, 19).replace(/M[^M]*$/, '') + ellPath(cx + 2, y - 28.6, 19, 19), .12, hole), 1.2) + path(mk, { stroke: c, 'stroke-width': 1.3, 'stroke-linecap': 'round' }) + path(`M${cx},${y - 31}V${y - 44}M${cx},${y - 31}l9,5`, { stroke: c, 'stroke-width': 2.2, 'stroke-linecap': 'round' }) + nl(disc(cx, y - 31, 2), T.red);
  }
  function ivy(x, y) {
    const r = rng(17), lv = []; for (const [n, x0, y0, x1, y1] of [[9, x, y - 26, x - 14, y - 34], [9, x, y - 26, x + 12, y - 36], [13, x + 4, y - 22, x + 20, y + 40], [7, x - 6, y - 22, x - 14, y + 2]]) for (let i = 0; i < n; i++) { const t = (i + .4) / n; lv.push([lerp(x0, x1, t) + Math.sin(t * 7) * 4, lerp(y0, y1, t) + (r() - .5) * 5, 5.4 + r() * 2, 2.4 + r() * 1.7]); }
    return sh(ellPath(x + 3, y, 14, 2.4), .12) + cel(`M${x - 12},${y - 22}h24l-3,22h-18z`, T.creamHi, nl(rect(x - 12, y - 15, 24, 3) + rect(x - 12, y - 9, 24, 1.6), T.navy) + sh(rect(x + 4, y - 24, 10, 26), .12), 1.3) + foliage(lv, [T.fern[0], T.fern[1], T.fern[2]], ivyLeaf, I || T.fern[0], I ? .8 : .4);
  }

  /* ---- left, for wide screens: a treadle sewing machine with a skirt under the needle ---- */
  function sewingTable(x, y) {
    let q = sh(ellPath(x + 78, 694, 88, 9), .14);
    // cast-iron stand: two sides of scrollwork, the flywheel, the treadle
    const leg = X => rod(`M${X - 12},${y + 24}C${X - 20},${y + 60} ${X + 14},${y + 66} ${X + 2},${y + 96}C${X - 6},${y + 116} ${X - 20},${y + 120} ${X - 20},${y + 142}M${X + 12},${y + 24}C${X + 20},${y + 60} ${X - 14},${y + 66} ${X - 2},${y + 96}C${X + 6},${y + 116} ${X + 20},${y + 120} ${X + 20},${y + 142}M${X - 10},${y + 40}q10,8 20,0M${X - 8},${y + 112}q8,-8 16,0`, T.iron, 3.6, T.ironHi);
    q += rod(`M${x + 30},${y + 126}H${x + 128}`, T.iron, 3.4, T.ironHi) + leg(x + 24) + leg(x + 134) + p(`M${x + 48},${y + 124}h58l8,12h-74z`, T.iron, 1.3) + l(`M${x + 50},${y + 128}h58M${x + 46},${y + 132}h66`, 1, .8, T.ironHi);
    q += path(ellPath(x + 110, y + 84, 24, 24), { fill: 'none', stroke: I || T.iron, 'stroke-width': 6 }) + path(ellPath(x + 110, y + 84, 24, 24), { fill: 'none', stroke: T.iron, 'stroke-width': 3.6 }) + path([0, 1, 2, 3, 4].map(i => `M${x + 110},${y + 84}L${r1(x + 110 + Math.cos(i * 1.2566) * 23)},${r1(y + 84 + Math.sin(i * 1.2566) * 23)}`).join(''), { stroke: T.iron, 'stroke-width': 2.4 }) + p(disc(x + 110, y + 84, 4), T.brass, 1);
    // drawers, top
    for (const X of [x + 4, x + 116]) q += cel(rect(X, y + 8, 36, 30), T.wood, nl(rect(X, y + 8, 4, 30), T.woodHi) + sh(rect(X, y + 8, 36, 5), .12), 1.3) + path(rect(X + 5, y + 14, 26, 19), { fill: 'none', stroke: I || T.woodSh, 'stroke-width': 1, opacity: .6 }) + rod(`M${X + 14},${y + 22}q4,5 8,0`, T.brass, 1.8);
    q += cel(rect(x - 4, y, 164, 10), T.woodHi, nl(rect(x - 4, y, 164, 2.4), T.night ? '#c08a60' : '#d6a67c') + pen(`M${x + 10},${y + 5}h40M${x + 70},${y + 6}h60`, 1, .4));
    // the machine
    const M = y - 14, body = `M${x + 24},${y}V${M}H${x + 90}V${y - 52}Q${x + 90},${y - 56} ${x + 84},${y - 56}H${x + 50}V${y - 24}H${x + 34}V${y - 60}Q${x + 34},${y - 72} ${x + 48},${y - 72}H${x + 96}Q${x + 114},${y - 72} ${x + 114},${y - 54}V${M}H${x + 124}V${y}Z`;
    q += rod(`M${x + 90},${y - 72}v-13`, T.brass, 1.8) + cel(rect(x + 84.6, y - 85, 11, 11), T.red, nl(rect(x + 84.6, y - 85, 3, 11), T.redHi) + l(`M${x + 84},${y - 82}h12M${x + 84},${y - 79}h12M${x + 84},${y - 76}h12`, .8, .5), 1.1) + p(rect(x + 83, y - 87, 14, 3) + rect(x + 83, y - 75, 14, 3), T.woodHi, 1) + l(`M${x + 86},${y - 80}Q${x + 60},${y - 84} ${x + 42},${y - 70}V${y - 20}`, 1, .9, T.red);
    q += cel(body, T.iron, nl(`M${x + 34},${y - 60}Q${x + 34},${y - 72} ${x + 48},${y - 72}H${x + 96}Q${x + 104},${y - 72} ${x + 108},${y - 67}H${x + 50}Q${x + 39},${y - 67} ${x + 39},${y - 56}V${y - 24}H${x + 34}Z`, T.ironHi) + nl(rect(x + 24, M, 100, 2.4), T.ironHi) + path(`M${x + 52},${y - 62}q7,-5 13,0t13,0t13,0M${x + 34},${y - 6}h78M${x + 98},${y - 50}q8,8 0,16t2,16`, { fill: 'none', stroke: T.brass, 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + nl(dots([[x + 58.6, y - 60], [x + 71.6, y - 60], [x + 84.6, y - 60]], 1.1), T.brassHi), 1.5);
    q += circ(x + 121, y - 52, 12, { fill: T.iron, stroke: I || T.iron, 'stroke-width': 1.5 }) + circ(x + 121, y - 52, 7.6, { fill: 'none', stroke: T.brass, 'stroke-width': 1.6 }) + p(disc(x + 121, y - 52, 2.6), T.brass, 1) + rod(`M${x + 42},${y - 24}V${y - 12}`, T.brassHi, 1.8) + p(rect(x + 38, y - 14, 8, 2.6), T.brass, .9);
    const cloth = curve([[x + 30, y - 13, 1], [x + 52, y - 15], [x + 74, y - 13, 1], [x + 66, y + 2], [x + 70, y + 30], [x + 64, y + 58], [x + 50, y + 52], [x + 36, y + 60], [x + 22, y + 52], [x + 26, y + 26], [x + 22, y + 2]]);
    return q + sh(cloth, .13, { transform: 'translate(5,4)' }) + cel(cloth, T.navy, nl(dots(Array.from({ length: 24 }, (_, i) => [x + 28 + (i % 5) * 9.6 + (Math.floor(i / 5) % 2) * 4.6, y - 5 + Math.floor(i / 5) * 12]), 1.5), T.cream) + sh(curve([[x + 34, y + 2], [x + 38, y + 30], [x + 34, y + 60], [x + 42, y + 60], [x + 46, y + 30], [x + 42, y]]) + curve([[x + 56, y], [x + 60, y + 30], [x + 56, y + 60], [x + 72, y + 60], [x + 72, y]]), .13) + nl(curve([[x + 26, y + 4], [x + 30, y + 28], [x + 26, y + 50], [x + 30, y + 50], [x + 34, y + 28], [x + 30, y + 4]]), T.navyHi, { opacity: .5 }), 1.4);
  }

  /* ---- right, for wide screens: a jacket taking shape on a dress form, rolls of cloth in a basket ---- */
  function dressForm(cx, y) {
    let q = sh(ellPath(cx + 14, 696, 44, 8), .15) + rod(`M${cx},${y + 214}V672`, T.wood, 6, T.woodHi) + p(`M${cx - 7},${y + 226}h14v8h-14z`, T.brass, 1.2);
    for (const k of [-1, 1]) q += p(`M${cx - k * 3},668Q${cx + k * 20},668 ${cx + k * 30},692q${k * 5},4 ${k * 9},-1Q${cx + k * 30},656 ${cx + k * 2},654Z`, T.wood, 1.4);
    const T0 = [[cx - 11, y, 1], [cx + 11, y, 1], [cx + 13, y + 16], [cx + 34, y + 26], [cx + 42, y + 44], [cx + 38, y + 76], [cx + 30, y + 112], [cx + 38, y + 158], [cx + 44, y + 196], [cx + 34, y + 214, 1], [cx - 34, y + 214, 1], [cx - 44, y + 196], [cx - 38, y + 158], [cx - 30, y + 112], [cx - 38, y + 76], [cx - 42, y + 44], [cx - 34, y + 26], [cx - 13, y + 16]], torso = curve(T0);
    q += cel(torso, T.cream, nl(curve([[cx - 40, y + 30], [cx - 26, y + 26], [cx - 30, y + 70], [cx - 22, y + 112], [cx - 30, y + 160], [cx - 32, y + 214], [cx - 50, y + 210], [cx - 44, y + 110]]), T.creamHi) + sh(curve([[cx + 14, y + 6], [cx + 26, y + 60], [cx + 16, y + 112], [cx + 26, y + 170], [cx + 20, y + 220], [cx + 60, y + 220], [cx + 60, y]]), .1) + l(`M${cx},${y + 12}V${y + 214}M${cx - 18},${y + 24}Q${cx - 24},${y + 70} ${cx - 16},${y + 112}T${cx - 20},${y + 214}M${cx + 18},${y + 24}Q${cx + 24},${y + 70} ${cx + 16},${y + 112}T${cx + 20},${y + 214}M${cx - 30},${y + 112}Q${cx},${y + 120} ${cx + 30},${y + 112}`, 1, .4));
    // half a jacket, tacked in white thread
    const half = curve([[cx - 2, y + 62, 1], [cx + 12, y + 16, 1], [cx + 35, y + 25], [cx + 44, y + 45], [cx + 40, y + 78], [cx + 33, y + 112], [cx + 42, y + 160], [cx + 48, y + 206, 1], [cx + 20, y + 212], [cx - 4, y + 204, 1], [cx - 3, y + 130]]);
    let tw = ''; for (let v = y + 20; v < y + 220; v += 8) for (let u = cx - 6; u < cx + 52; u += 8) tw += `M${u},${v}l4,-4l4,4`; q += cel(half, T.green, path(tw, { fill: 'none', stroke: T.dadoHi, 'stroke-width': 1.1, opacity: .5 }) + sh(curve([[cx + 28, y + 20], [cx + 34, y + 70], [cx + 26, y + 112], [cx + 34, y + 170], [cx + 30, y + 216], [cx + 56, y + 216], [cx + 56, y + 16]]), .12), 1.5) + cel(`M${cx - 2},${y + 62}L${cx + 12},${y + 16}L${cx + 22},${y + 40}L${cx + 14},${y + 46}L${cx + 18},${y + 54}L${cx + 1},${y + 84}Z`, T.green, nl(`M${cx - 2},${y + 62}L${cx + 12},${y + 16}l3,7L${cx},${y + 68}Z`, T.dadoHi, { opacity: .7 }), 1.3)
      + path(`M${cx + 34},${y + 30}Q${cx + 26},${y + 60} ${cx + 38},${y + 80}M${cx + 6},${y + 150}h26M${cx + 2},${y + 196}Q${cx + 22},${y + 204} ${cx + 42},${y + 198}`, { fill: 'none', stroke: T.creamHi, 'stroke-width': 1.5, 'stroke-dasharray': '4 3.4', 'stroke-linecap': 'round' }) + p(dots([[cx + 3, y + 104], [cx + 3, y + 124]], 2.4), T.wood, .9) + [[cx + 10, y + 90, T.red], [cx + 30, y + 100, T.brassHi], [cx + 36, y + 146, T.red], [cx + 8, y + 176, T.navyHi]].map(([u, v, c]) => l(`M${u},${v}l6,6`, 1.1, .9, T.creamHi) + p(disc(u, v, 2), c, .8)).join('');
    q += cel(`M${cx - 12},${y - 1}Q${cx - 12},${y - 12} ${cx},${y - 13}T${cx + 12},${y - 1}Z`, T.wood, nl(`M${cx - 12},${y - 1}Q${cx - 12},${y - 12} ${cx - 2},${y - 13}Q${cx - 8},${y - 8} ${cx - 7},${y - 1}Z`, T.woodHi), 1.3) + p(disc(cx, y - 17, 4.4), T.brass, 1.2);
    q += rod(`M${cx - 12},${y + 14}Q${cx - 26},${y + 24} ${cx - 25},${y + 60}T${cx - 27},${y + 150}M${cx - 12},${y + 14}Q${cx},${y + 22} ${cx + 12},${y + 14}Q${cx + 17},${y + 20} ${cx + 16},${y + 44}`, T.mustard, 3.8) + path(Array.from({ length: 14 }, (_, i) => `M${cx - 27.4},${y + 36 + i * 8.4}h${i % 3 ? 2 : 3.6}`).join(''), { stroke: I || T.woodSh, 'stroke-width': .8 });
    // the basket
    const bx = 872, roll = (x0, y0, a, c, hi, inner) => g(cel(rect(-7, -92, 14, 96), c, inner + nl(rect(-7, -92, 3.4, 96), hi, { opacity: .7 }) + sh(rect(3, -94, 6, 100), .12), 1.3) + p(ellPath(0, -92, 7, 3), hi, 1.1) + l(ellPath(0, -92, 3.6, 1.5), .9, .6), { transform: `translate(${x0},${y0}) rotate(${a})` });
    q += sh(ellPath(bx + 8, 704, 38, 7), .15) + roll(bx - 14, 650, -10, T.red, T.redHi, nl(rect(-7, -80, 14, 5) + rect(-7, -62, 14, 5) + rect(-7, -44, 14, 5), T.cream, { opacity: .8 })) + roll(bx + 16, 648, 9, T.navy, T.navyHi, nl(dots([[-2, -80], [3, -72], [-2, -64], [3, -56], [-2, -48], [3, -40]], 1.4), T.cream)) + roll(bx + 1, 652, -1, T.mustard, T.brassHi, '');
    let wk = ''; for (let v = 646, i = 0; v < 700; v += 7, i++) for (let u = bx - 34 + (i % 2) * 6; u < bx + 34; u += 12) wk += `M${u},${v}q3,-4 6,0`;
    return q + cel(`M${bx - 32},640H${bx + 32}L${bx + 27},700Q${bx},706 ${bx - 27},700Z`, T.wicker[0], path(wk, { fill: 'none', stroke: T.wicker[1], 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + sh(rect(bx + 14, 636, 24, 74), .12), 1.4) + rod(`M${bx - 33},641H${bx + 33}`, T.wicker[0], 5, T.brassHi);
  }

  function shopMirror(cx, y, w, h) {
    const fr = 11, x = cx - w / 2, top = y + 30, foot = y + h + 54;
    const arch = e => `M${x - e},${top}C${x - e},${y - e * 1.1 - 8} ${cx - w * .3},${y - e - 4} ${cx},${y - e - 4}C${cx + w * .3},${y - e - 4} ${x + w + e},${y - e * 1.1 - 8} ${x + w + e},${top}V${y + h + e}H${x - e}Z`;
    let q = sh(ellPath(cx + 16, foot + 1, w * .74, 9), .16);
    // stand: two turned posts, a stretcher and curled feet
    for (const k of [-1, 1]) {
      const px = cx + k * (w / 2 + 24), bead = (v, r0, h0) => cel(`M${px - r0},${v}Q${px - r0 - 1.6},${v + h0 / 2} ${px - r0},${v + h0}H${px + r0}Q${px + r0 + 1.6},${v + h0 / 2} ${px + r0},${v}Z`, T.wood, nl(rect(px - r0 - 1, v, 3, h0), T.woodHi), 1.2);
      q += cel(`M${px - 4},${foot - 6}Q${px - k * 22},${foot - 16} ${px - k * 26},${foot}q${k * 2},5 ${k * 9},4Q${px - k * 2},${foot - 5} ${px},${foot - 6}Q${px + k * 6},${foot - 4} ${px + k * 16},${foot + 4}q${k * 8},1 ${k * 9},-5Q${px + k * 18},${foot - 18} ${px + 4},${foot - 22}Z`, T.wood, nl(`M${px - k * 24},${foot - 3}Q${px - k * 20},${foot - 13} ${px - 3},${foot - 6}l0,-3Q${px - k * 22},${foot - 17} ${px - k * 26},${foot}Z`, T.woodHi));
      q += cel(rect(px - 4.5, y + 96, 9, foot - y - 112), T.wood, nl(rect(px - 3.4, y + 98, 2.4, foot - y - 116), T.woodHi) + sh(rect(px + 1.6, y + 96, 4, foot - y), .12)) + bead(y + 104, 6, 6) + bead(y + 146, 7, 8) + bead(y + 156, 6, 5) + bead(foot - 86, 6.4, 7) + bead(foot - 32, 7, 8) + circ(px, y + 90, 7.5, { fill: T.brass, ...(I ? { stroke: I, 'stroke-width': 1.3 } : {}) }) + circ(px - 2, y + 87.5, 2.2, { fill: T.brassHi });
      q += rod(`M${px},${y + 171}H${cx + k * (w / 2 + fr)}`, T.brass, 3, T.brassHi) + p(disc(cx + k * (w / 2 + fr + 3), y + 171, 4), T.brass, 1.1);
    }
    q += box(cx - w / 2 - 22, foot - 40, w + 44, 8, T.wood, T.woodHi, 1.4) + cel(arch(fr), T.wood, path(arch(fr - 2.6), { fill: 'none', stroke: T.woodHi, 'stroke-width': 2, opacity: .9 }) + path(arch(4), { fill: 'none', stroke: T.woodSh, 'stroke-width': 1.4, opacity: .7 }) + path(arch(1.6), { fill: 'none', stroke: T.brass, 'stroke-width': 2 }) + sh(rect(cx + w / 2 + 5, y, 10, h + 20), .1));
    // the room in the glass: papered wall, the window with its drape, the lamp, panelling, floor
    const gl = arch(0), gy = y + h; let refl = nl(gl, grad('glass', [[0, T.glass[0]], [1, T.glass[1]]], .4, 1));
    refl += nl(rect(x, gy - 118, w, 52), T.dado, { opacity: .45 }) + nl(rect(x + 6, gy - 108, 30, 32) + rect(x + 44, gy - 108, 30, 32) + rect(x + 82, gy - 108, 30, 32), T.dadoSh, { opacity: .3 }) + nl(rect(x, gy - 121, w, 4), T.rail, { opacity: .5 }) + nl(rect(x, gy - 66, w, 90), T.floor[0], { opacity: .5 }) + l(`M${x + 20},${gy - 66}L${x - 6},${gy}M${x + 52},${gy - 66}L${x + 40},${gy}M${x + 84},${gy - 66}L${x + 90},${gy}`, 1.1, .4, T.floorLn);
    refl += nl(`M${x + 10},${y + 76}l44,-11v124l-44,8z`, T.woodHi, { opacity: .7 }) + nl(`M${x + 14},${y + 80}l36,-9v112l-36,7z`, T.night ? '#e8b27a' : '#fffbe4', { opacity: .85 }) + path(`M${x + 26},${y + 77}v113M${x + 38},${y + 74}v112M${x + 14},${y + 110}l36,-8M${x + 14},${y + 148}l36,-7`, { stroke: T.glass[1], 'stroke-width': 2.2 }) + nl(`M${x + 8},${y + 74}l12,-3q-2,60 -10,76l0,52l-4,1zM${x + 58},${y + 63}l-10,2.6q2,58 6,72l2,50l4,-1z`, T.creamHi, { opacity: .8 }) + nl(`M${x + 86},${y + 26}h10l8,14h-26z`, T.green, { opacity: .5 }) + glow(x + 91, y + 46, 22, 18, '#fff3c0', .6);
    refl += nl(`M${x + w * .52},${y - 20}h26L${x + w * .2},${gy + 10}h-26z`, '#ffffff', { opacity: .4 }) + nl(`M${x + w * .86},${y - 20}h9L${x + w * .55},${gy + 10}h-9z`, '#ffffff', { opacity: .34 }) + path(arch(-4), { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, opacity: .55 });
    refl += sh(gl + `M${x + 7},${top + 6}C${x + 7},${y + 2} ${cx - w * .3 + 6},${y + 4} ${cx + 6},${y + 4}C${cx + w * .3 + 6},${y + 4} ${x + w + 8},${y + 2} ${x + w + 8},${top + 6}V${gy + 8}H${x + 7}Z`, .1, hole);
    q += within(gl, refl) + (I ? path(gl, { fill: 'none', stroke: I, 'stroke-width': 1.6 }) : '');
    // crest: two leaves and a paw
    const cy = y - fr - 6; q += [-1, 1].map(k => cel(`M${cx + k * 8},${cy + 2}C${cx + k * 14},${cy - 15} ${cx + k * 30},${cy - 14} ${cx + k * 38},${cy + 2}C${cx + k * 30},${cy - 3} ${cx + k * 20},${cy + 7} ${cx + k * 8},${cy + 5}Z`, T.brass, nl(`M${cx + k * 9},${cy + 1}C${cx + k * 15},${cy - 12} ${cx + k * 28},${cy - 12} ${cx + k * 36},${cy}C${cx + k * 26},${cy - 7} ${cx + k * 16},${cy - 4} ${cx + k * 9},${cy + 1}Z`, T.brassHi) + l(`M${cx + k * 11},${cy + 2}Q${cx + k * 22},${cy - 5} ${cx + k * 34},${cy}`, .9, .5), 1.3)).join('');
    return q + cel(`M${cx - 14},${cy + 6}C${cx - 18},${cy - 14} ${cx - 8},${cy - 21} ${cx},${cy - 21}S${cx + 18},${cy - 14} ${cx + 14},${cy + 6}Z`, T.brass, nl(`M${cx - 14},${cy + 6}C${cx - 18},${cy - 14} ${cx - 8},${cy - 21} ${cx},${cy - 21}Q${cx - 11},${cy - 14} ${cx - 9},${cy + 6}Z`, T.brassHi), 1.4) + pawMark(cx, cy - 4, 6, T.woodSh);
  }

  function sideTable(cx, y) {
    const base = y + 108; let q = sh(ellPath(cx + 14, base + 6, 50, 10), .16);
    for (const [dx, k] of [[-34, 1], [34, 1]]) q += p(`M${cx - 4},${base - 34}Q${cx + dx * .8},${base - 28} ${cx + dx},${base + 4}q${dx > 0 ? -5 : 5},3 ${dx > 0 ? -9 : 9},0Q${cx + dx * .5},${base - 18} ${cx + (dx > 0 ? 4 : -4)},${base - 14}Z`, T.woodSh);
    q += cel(`M${cx - 6},${y + 10}C${cx - 5},${y + 40} ${cx - 12},${y + 48} ${cx - 8},${y + 60}C${cx - 4},${y + 72} ${cx - 7},${y + 84} ${cx - 6},${base - 10}H${cx + 6}C${cx + 7},${y + 84} ${cx + 4},${y + 72} ${cx + 8},${y + 60}C${cx + 12},${y + 48} ${cx + 5},${y + 40} ${cx + 6},${y + 10}Z`, T.wood, nl(`M${cx - 6},${y + 10}C${cx - 5},${y + 40} ${cx - 12},${y + 48} ${cx - 8},${y + 60}C${cx - 4},${y + 72} ${cx - 7},${y + 84} ${cx - 6},${base - 10}h3C${cx - 4},${y + 84} ${cx - 1},${y + 72} ${cx - 4},${y + 60}C${cx - 8},${y + 48} ${cx - 2},${y + 40} ${cx - 3},${y + 10}Z`, T.woodHi) + sh(rect(cx + 2, y, 20, 140), .12)) + p(`M${cx - 10},${y + 18}h20v5h-20zM${cx - 9},${y + 64}h18v5h-18z`, T.wood, 1.2) + nl(rect(cx - 10, y + 18, 5, 5) + rect(cx - 9, y + 64, 5, 5), T.woodHi);
    q += cel(`M${cx - 8},${base - 16}h16l2,14q-10,5 -20,0z`, T.wood, nl(rect(cx - 9, base - 16, 5, 18), T.woodHi), 1.4);
    q += cel(`M${cx - 52},${y}V${y + 7}A52,12 0 0 0 ${cx + 52},${y + 7}V${y}Z`, T.wood, nl(rect(cx - 52, y, 24, 24), T.woodHi, { opacity: .7 }) + sh(rect(cx + 24, y, 32, 24), .12)) + cel(ellPath(cx, y, 52, 12), T.woodHi, nl(ringD(cx, y, 47, 10.6, 44.6, 10), T.woodSh, { ...hole, opacity: .45 }) + pen(`M${cx - 44},${y + 3}q10,3 20,4M${cx + 26},${y - 6}q10,1 16,4`, 1, .4));
    // a lace doily; the cup on it belongs to the game (its tea level shows how patient the customer still is)
    let sc = '', hl = '', h2 = ''; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832; sc += disc(cx - 2 + Math.cos(a) * 33, y + Math.sin(a) * 7.4, 4.6).replace(/a4\.6,4\.6/g, 'a4.6,1.7').replace(/,([\d.]+)a4\.6/, ',$1a4.6'); hl += ellPath(cx - 2 + Math.cos(a) * 33, y + Math.sin(a) * 7.4, 1.6, .7); const b = a + .143; h2 += ellPath(cx - 2 + Math.cos(b) * 25, y + Math.sin(b) * 5.6, 1.8, .8); }
    return q + nl(sc, '#fffaf0') + nl(ellPath(cx - 2, y, 33, 7.4), '#fffaf0') + nl(hl + h2, T.woodHi, { opacity: .8 }) + path(ellPath(cx - 2, y, 20, 4.4), { fill: 'none', stroke: T.creamSh, 'stroke-width': 1, 'stroke-dasharray': '2 1.6' });
  }

  /* the window's panes thrown on the floor and the rug */
  function floorLight() {
    let q = ''; const X = (u, v) => 330 + u * 86 + v * 92, Yv = v => 606 + v * 44;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = .07, u0 = i + a, u1 = i + 1 - a, v0 = j + a * 1.4, v1 = j + 1 - a * 1.4; q += `M${r1(X(u0, v0))},${r1(Yv(v0))}L${r1(X(u1, v0))},${r1(Yv(v0))}L${r1(X(u1, v1))},${r1(Yv(v1))}L${r1(X(u0, v1))},${r1(Yv(v1))}Z`; }
    return nl(q, T.light, { opacity: .5, style: 'mix-blend-mode:soft-light' }) + nl(q, T.light, { opacity: .16 });
  }

  /* sunbeams from the three window bays, fading out over the floor */
  function lightShafts() {
    let q = ''; for (let i = 0; i < 3; i++) { const a = 82 + 212 * i / 3 + 6, c = 82 + 212 * (i + 1) / 3 - 6; q += nl(`M${r1(a)},116L${r1(c)},116L${r1(c + 330)},${H}L${r1(a + 330)},${H}L${r1(a)},410Z`, T.light); }
    const G = grad('shaft', [[0, '#fff', 0], [.16, '#fff', .55], [.62, '#fff', .32], [1, '#fff', .05]], .75, 1);
    ctx.def('shm', `<mask id="__ID__" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${G}"/></mask>`);
    return g(q, { mask: ctx.url('shm'), style: 'mix-blend-mode:soft-light', opacity: .95 });
  }
}
/* wood for the wardrobe below the room, as tiles that repeat: `back` (three boards side by side), `grain` and `lie`
   (figure only, upright and lying, over whatever brown is under it), and `crest` (the carving on its doors) */
function woodTile(kind) {
  const K = sceneKit('w' + kind, { ink: null }), dk = '#2f1b10', lt = '#ffe2b4', r = rng({ back: 5, grain: 12, lie: 7, crest: 1 }[kind]);
  const wrap = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${K.ctx.defsMarkup()}</defs>${s}</svg>`;
  /* long lines of growth, some of them closing in an arch, a few knots; nothing crosses the edge of the tile */
  const figure = (w, h, n, arches, lie) => { const P1 = (u, v) => lie ? `${r1(v)},${r1(u)}` : `${r1(u)},${r1(v)}`; let a = '', b = '';
    for (let i = 0; i < n; i++) { const u = 3 + (i + r()) / n * (w - 6), L = h * (.14 + r() * r() * .6), v = 3 + r() * (h - L - 6), t = (r() - .5) * 5, d = `M${P1(u, v)}C${P1(u + t, v + L * .3)} ${P1(u - t, v + L * .7)} ${P1(u + t * .4, v + L)}`; if (i % 3) a += d; else b += d; }
    for (const [u, v, k, m] of arches) for (let i = 0; i < m; i++) { const q = k * (.3 + i * .2), H2 = q * 5.2; a += `M${P1(u - q, v + H2)}C${P1(u - q * .9, v + H2 * .3)} ${P1(u - q * .4, v - i * 5)} ${P1(u, v - i * 5)}C${P1(u + q * .4, v - i * 5)} ${P1(u + q * .9, v + H2 * .3)} ${P1(u + q, v + H2)}`; }
    return path(a, { fill: 'none', stroke: dk, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: lie ? .2 : .3 }) + path(b, { fill: 'none', stroke: lt, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .16 }); };
  if (kind === 'back') { const w = 58, h = 340, tone = ['#7b5037', '#744a32', '#80553b']; return wrap(w * 3, h, tone.map((c, i) => path(K.rect(i * w, 0, w, h), { fill: c }) + g(figure(w, h, 11, [[[18, 90, 16, 4]], [[38, 190, 15, 5]], [[24, 40, 13, 4], [40, 230, 12, 3]]][i]) + (i === 1 ? path(K.ellPath(16, 70, 3, 5), { fill: dk, opacity: .45 }) + path(K.ellPath(16, 70, 6, 10) + K.ellPath(16, 70, 9, 15), { fill: 'none', stroke: dk, 'stroke-width': 1, opacity: .28 }) : ''), { transform: `translate(${i * w},0)` }) + path(K.rect(i * w, 0, 1.6, h), { fill: dk, opacity: .62 }) + path(K.rect(i * w + 1.6, 0, 1.2, h), { fill: lt, opacity: .1 })).join('')); }
  if (kind === 'grain') return wrap(190, 420, figure(190, 420, 52, [[52, 60, 26, 6], [140, 210, 22, 5], [70, 270, 20, 4]]));
  if (kind === 'lie') return wrap(420, 40, figure(40, 420, 20, [[14, 60, 7, 4], [27, 240, 6, 4]], 1));
  const cut = (d, x = {}) => path(d, { fill: 'none', stroke: lt, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .3, transform: 'translate(1.2,1.4)', ...x }) + path(d, { fill: 'none', stroke: dk, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .62, ...x });
  const leaf = k => { const X = u => 60 + k * u; return `M${X(20)},34C${X(28)},20 ${X(44)},18 ${X(54)},30C${X(44)},34 ${X(32)},42 ${X(20)},34ZM${X(23)},34Q${X(38)},26 ${X(50)},30M${X(20)},40C${X(30)},50 ${X(42)},50 ${X(48)},40C${X(40)},38 ${X(30)},36 ${X(20)},40Z`; };
  return wrap(120, 72, path(K.ellPath(60, 36, 19, 21), { fill: dk, opacity: .16 }) + cut(K.ellPath(60, 36, 19, 21)) + cut(leaf(1)) + cut(leaf(-1)) + path(`M60,50C52,50 48,44 52,39Q55,35 60,35T68,39C72,44 68,50 60,50Z${disc(50.4, 31.6, 2.9)}${disc(56.6, 27.4, 3)}${disc(63.4, 27.4, 3)}${disc(69.6, 31.6, 2.9)}`, { fill: dk, opacity: .55 }));
}
