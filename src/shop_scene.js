/* ===== shop_scene.js — the atelier the customers walk into (viewBox 0 0 900 780) =====
   Drawn in the same hand as the characters: a warm ink line, flat colour, hard lilac shadows multiplied on, one light
   from the upper left (here: the window). Its line is thinner and its contrast weaker than a character's, so the
   customer stays in front. A phone held upright shows the middle 530 units.
   SHOP_DAY has ink; SHOP_NIGHT is the same room after closing: no ink line, one lamp, lit windows across the street. */
const SHOP = { w: 900, h: 780, floor: 590, vx: 450, vy: 330 };
const SHOP_DAY = {
  ink: '#7a5442', lw: 1.6,
  wall: ['#f0e4ca', '#e6d6b6'], stripe: '#dccaa4', motif: '#cdb78c', mould: '#f8f0df', pool: ['#fffdf2', '#fff6dc'],
  dado: '#7d9a89', dadoIn: '#728f7e', dadoHi: '#97b1a1', dadoSh: '#5d7a6a', skirting: '#5f7c6c', rail: '#a87750',
  wood: '#a06d48', woodHi: '#bd8a62', woodSh: '#7f5238', floor: ['#d2a878', '#c99d6c', '#dab384', '#cda271'], floorLn: '#a87a52',
  brass: '#dcb055', brassHi: '#f6dc97', brassSh: '#b0812f',
  red: '#9c3f45', cream: '#f5ead3', navy: '#37486a', green: '#5f7f63', mustard: '#dba94a', terra: ['#c9784f', '#d68a60'], brick: '#b9654f',
  glass: ['#e6f1ec', '#bcd3d0'], sky: ['#cfe5ea', '#f8f1da'], town: ['#cdd8d2', '#dcd9c8', '#c0cec9'], street: '#e9e0c6', pane: '#fffbe6',
  leaf: '#a9c49c', leafSh: '#8fb089', fern: ['#5f8560', '#73996c', '#86ab7a'], light: '#fff0bf',
};
const SHOP_NIGHT = Object.assign({}, SHOP_DAY, {
  ink: null, night: true,
  wall: ['#a98a63', '#7d6650'], stripe: '#8d7255', motif: '#c0a072', mould: '#c9b08a', pool: ['#ffe2a4', '#f6c57c'],
  dado: '#4c6a62', dadoIn: '#426058', dadoHi: '#6c8a7d', dadoSh: '#2f4a46', skirting: '#37534e', rail: '#7a5038',
  wood: '#80523a', woodHi: '#a87650', woodSh: '#5a3727', floor: ['#9c7250', '#936a49', '#a67b56', '#977050'], floorLn: '#6d4a33',
  brass: '#e0ad58', brassHi: '#ffe6a6', brassSh: '#9a6c2c',
  red: '#8c3640', cream: '#e6d3b0', navy: '#2c3c60', green: '#4a6a54', mustard: '#cf9a45',
  glass: ['#8fa3b0', '#4d6076'], sky: ['#23305c', '#d98a6a'], town: ['#2f3a62', '#3b3f66', '#28335a'], street: '#2a2f52', pane: '#ffd68a',
  leaf: '#3d5566', leafSh: '#334a5c', light: '#ffdf9a',
});
/* o: viewBox, par (preserveAspectRatio), wh [width, height], light: false for no sunbeams */
function shopScene(P, T = SHOP_DAY, o = {}) {
  const ctx = makeCtx(P);
  const I = T.ink, W = SHOP.w, H = SHOP.h, F = SHOP.floor;
  const K = (w = T.lw) => I ? { stroke: I, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } : {};
  const p = (d, fill, w, x = {}) => path(d, Object.assign({ fill }, K(w), x));
  const nl = (d, fill, x = {}) => path(d, Object.assign({ fill }, x));                     // no line
  const l = (d, w = 1.2, op = .7, c = I) => c ? ln(d, c, w, { opacity: op }) : '';
  const box = (x, y, w, h, fill, lw, e = {}) => p(`M${x},${y}h${w}v${h}h${-w}Z`, fill, lw, e);
  const sh = (d, depth = .1, x = {}) => path(d, shadowFill(depth, x));
  /* a shape with its shadow side: everything of `inner` is clipped to d, then the line goes on top */
  const cel = (d, fill, inner = '', w) => g(nl(d, fill) + inner, { 'clip-path': ctx.clip(d) }) + (I ? ln(d, I, w || T.lw) : '');
  const grad = (k, stops, x2 = 0, y2 = 1) => { ctx.def(k, `<linearGradient id="__ID__" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([a, c, q]) => `<stop offset="${a}" stop-color="${c}"${q !== undefined ? ` stop-opacity="${q}"` : ''}/>`).join('')}</linearGradient>`); return ctx.url(k); };
  const rad = (k, stops, e = '') => { ctx.def(k, `<radialGradient id="__ID__" ${e}>${stops.map(([a, c, q]) => `<stop offset="${a}" stop-color="${c}"${q !== undefined ? ` stop-opacity="${q}"` : ''}/>`).join('')}</radialGradient>`); return ctx.url(k); };
  let s = '';

  /* ---- wall ---- */
  s += nl(`M0,0H${W}V${F}H0Z`, grad('wall', [[0, T.wall[1]], [.55, T.wall[0]], [1, T.wall[0]]]));
  ctx.def('paper', `<pattern id="__ID__" width="52" height="60" patternUnits="userSpaceOnUse" x="450"><rect x="-6" width="12" height="60" fill="${T.stripe}" opacity=".5"/><rect x="46" width="12" height="60" fill="${T.stripe}" opacity=".5"/><path d="M9.5,0V60M42.5,0V60" stroke="${T.stripe}" stroke-width="1.2" opacity=".7"/><path d="M26,21c3,3 3,6 0,10c-3,-4 -3,-7 0,-10zM26,31c-4,-4 -8,-4 -10,-1c2,3 6,3 10,1zM26,31c4,-4 8,-4 10,-1c-2,3 -6,3 -10,1zM26,31v7" fill="${T.motif}" stroke="${T.motif}" stroke-width=".8" opacity=".55"/></pattern>`);
  s += nl(`M0,0H${W}V430H0Z`, ctx.url('paper'));
  // light pooling behind the customer keeps the silhouette clear
  s += ell(450, 300, 250, 290, { fill: rad('pool', [[0, T.pool[0], .87], [.55, T.pool[1], .45], [1, T.pool[1], 0]]) });

  /* ---- panelling ---- */
  const dy = 436;
  s += nl(`M0,${dy}H${W}V${F}H0Z`, T.dado);
  for (let i = -4; i <= 4; i++) {
    const x = 450 + i * 124 - 50, y = dy + 26, w = 100, h = F - dy - 62;
    s += box(x, y, w, h, T.dadoIn, 1.3);
    s += nl(`M${x},${y}h${w}l-7,7h${-w + 14}v${h - 14}l-7,7z`, T.dadoSh, { opacity: .55 }) + nl(`M${x + w},${y + h}h${-w}l7,-7h${w - 14}v${-h + 14}l7,-7z`, T.dadoHi, { opacity: .8 });
    s += l(`M${x + 7},${y + 7}h${w - 14}v${h - 14}h${-w + 14}Z`, 1, .55);
  }
  s += box(-5, dy - 12, W + 10, 16, T.rail) + l(`M0,${dy - 7}H${W}`, 1, .4) + sh(`M0,${dy + 4}H${W}V${dy + 11}H0Z`, .1);
  s += box(-5, F - 22, W + 10, 24, T.skirting) + l(`M0,${F - 16}H${W}`, 1, .5);
  // cornice
  s += box(-5, -5, W + 10, 22, T.mould) + l(`M0,7H${W}`, 1, .45) + sh(`M0,17H${W}V25H0Z`, .08);

  /* ---- floor: boards running to the vanishing point ---- */
  const at = (x, y) => SHOP.vx + (x - SHOP.vx) * (y - SHOP.vy) / (F - SHOP.vy);
  const r = rng(11);
  s += nl(`M0,${F}H${W}V${H}H0Z`, T.floor[0]);
  let fl = '', gaps = '';
  for (let i = -16, x = 450 - 16 * 46; i < 18; i++, x += 46) {
    fl += nl(`M${r1(at(x, F))},${F}L${r1(at(x + 46, F))},${F}L${r1(at(x + 46, H))},${H}L${r1(at(x, H))},${H}Z`, T.floor[(i * 7 + 70) % 4]);
    gaps += `M${r1(at(x, F))},${F}L${r1(at(x, H))},${H}`;
    let y = F + 8 + r() * 60;
    while (y < H) { gaps += `M${r1(at(x, y))},${r1(y)}H${r1(at(x + 46, y))}`; y += 60 + r() * 90; }
    if (r() > .45) { const gy = F + 20 + r() * 90, gx = x + 12 + r() * 18; fl += ln(`M${r1(at(gx, gy))},${r1(gy)}Q${r1(at(gx + 5, gy + 20))},${r1(gy + 20)} ${r1(at(gx - 1, gy + 44))},${r1(gy + 44)}`, T.floorLn, 1.1, { opacity: .35 }); }
  }
  s += fl + ln(gaps, T.floorLn, 1.3, { opacity: .75 }) + sh(`M0,${F}H${W}V${F + 9}H0Z`, .12);

  /* ---- shop window ---- */
  s += shopWindow(82, 84, 212, 330);

  /* ---- shelf with boxes and knitwear ---- */
  s += shopShelf(566, 206, 262);

  /* ---- pendant lamp ---- */
  s += l(`M372,17V46`, 2.2, 1) + lampShade(372, 46);

  /* ---- rug and tailor's podium ---- */
  const rug = (rx, ry) => ellD(450, 706, rx, ry);
  s += sh(ellD(458, 712, 318, 64), .1);
  s += cel(rug(312, 62), T.red, nl(ringD(450, 706, 292, 56, 276, 52), T.cream) + nl(ringD(450, 706, 262, 48.5, 257, 47.3), T.cream, { opacity: .7 }) + rugDots(450, 706, 284, 54, T.red));
  if (!T.night) s += floorLight();
  // the mirror stands on the edge of the rug
  s += shopMirror(660, 246, 116, 372);
  s += podium(450, 700, 150, 27, 20);

  /* ---- side table with the customer's tea ---- */
  s += sideTable(234, 584);

  if (o.light !== false && !T.night) s += lightShafts();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.viewBox || `0 0 ${W} ${H}`}" preserveAspectRatio="${o.par || 'xMidYMax slice'}"${o.wh ? ` width="${o.wh[0]}" height="${o.wh[1]}"` : ''}><defs>${ctx.defsMarkup()}</defs>${s}</svg>`;

  /* ---------- parts ---------- */
  function ellD(cx, cy, rx, ry) { return `M${cx - rx},${cy}A${rx},${ry} 0 0,1 ${cx + rx},${cy}A${rx},${ry} 0 0,1 ${cx - rx},${cy}Z`; }
  function ringD(cx, cy, rx, ry, qx, qy) { return `M${cx - rx},${cy}A${rx},${ry} 0 0,1 ${cx + rx},${cy}A${rx},${ry} 0 0,1 ${cx - rx},${cy}ZM${cx - qx},${cy}A${qx},${qy} 0 0,0 ${cx + qx},${cy}A${qx},${qy} 0 0,0 ${cx - qx},${cy}Z`; }
  function rugDots(cx, cy, rx, ry, col) { let q = ''; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; q += ell(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 3.4, 1.9, { fill: col }); } return q; }

  function podium(cx, cy, rx, ry, h) {
    const top = ellD(cx, cy, rx, ry), side = `M${cx - rx},${cy}V${cy + h}A${rx},${ry} 0 0,0 ${cx + rx},${cy + h}V${cy}A${rx},${ry} 0 0,1 ${cx - rx},${cy}Z`;
    let q = sh(ellD(cx + 14, cy + h + 7, rx + 10, ry + 3), .16);
    q += cel(side, T.wood, sh(`M${cx + 30},${cy - 40}H${cx + rx + 5}V${cy + h + 40}H${cx + 58}Z`, .1) + nl(`M${cx - rx + 12},${cy - 10}h26v80h-26z`, T.woodHi, { opacity: .5 }));
    q += ln(`M${cx - rx},${cy + 8}A${rx},${ry} 0 0,0 ${cx + rx},${cy + 8}`, T.brassSh, 4.6) + ln(`M${cx - rx + 1},${cy + 7.4}A${rx},${ry} 0 0,0 ${cx + rx - 1},${cy + 7.4}`, T.brass, 3);
    q += cel(top, T.woodHi, nl(ringD(cx, cy, rx - 14, ry - 3.4, rx - 18, ry - 4.6), T.woodSh, { opacity: .5 }) + [-80, -40, 0, 40, 80].map(x => l(`M${cx + x},${cy - 30}L${cx + x * 1.08},${cy + 30}`, 1, .22)).join(''));
    return q;
  }

  function lampShade(cx, y) {
    const d = `M${cx - 9},${y}h18q4,16 20,22q14,6 15,18h-88q1,-12 15,-18q16,-6 20,-22z`;
    return ell(cx, y + 62, 92, 74, { fill: rad('glow', [[0, '#fff3c0', .75], [1, '#fff3c0', 0]]) })
      + ell(cx, y + 41, 15, 8, { fill: '#fff8dc' })
      + cel(d, T.green, sh(`M${cx + 14},${y - 4}h60v50h-40q-4,-24 -20,-50z`, .12) + nl(`M${cx - 30},${y + 30}q8,-10 18,-14l3,4q-10,4 -16,12z`, '#fff', { opacity: .35 }))
      + box(cx - 8, y - 8, 16, 9, T.brass, 1.3);
  }

  function shopWindow(x, y, w, h) {
    const f = 13, arch = 26;
    const open = `M${x},${y + arch}Q${x + w / 2},${y - arch} ${x + w},${y + arch}V${y + h}H${x}Z`;
    let v = nl(`M${x - 5},${y - 40}h${w + 10}v${h + 50}h${-w - 10}z`, grad('sky', [[0, T.sky[0]], [.75, T.sky[1]]]));
    // the street outside: no lines, pale (far away)
    const hb = y + h;
    v += nl(`M${x - 5},${hb - 150}h46v-34h12v-10h10v10h16v184h-90z`, T.town[0]) + nl(`M${x + 76},${hb - 118}l34,-30l34,30v150h-68z`, T.town[1]) + nl(`M${x + 140},${hb - 176}h52v-14h26v220h-78z`, T.town[2]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) v += nl(`M${x + 6 + i * 22},${hb - 134 + j * 28}h11v15h-11z`, T.pane, { opacity: .65 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) v += nl(`M${x + 150 + i * 20},${hb - 158 + j * 28}h10v15h-10z`, T.pane, { opacity: .6 });
    v += nl(`M${x + 98},${hb - 96}h24v26h-24z`, T.pane, { opacity: .7 });
    v += nl(`M${x - 5},${hb - 26}h${w + 10}v40h${-w - 10}z`, T.street);
    const tree = (tx, ty, k) => nl(`M${tx - 3 * k},${hb}V${ty}h${6 * k}V${hb}z`, '#b8a184') + circ(tx, ty - 10 * k, 27 * k, { fill: T.leaf }) + circ(tx - 20 * k, ty + 4 * k, 19 * k, { fill: T.leaf }) + circ(tx + 21 * k, ty + 2 * k, 20 * k, { fill: T.leafSh }) + circ(tx + 4 * k, ty - 26 * k, 17 * k, { fill: T.leaf });
    v += tree(x + 120, hb - 62, 1.1);
    let q = sh(`M${x - f + 8},${y + arch - 10}h${w + 2 * f}v${h - arch + 34}h${-w - 2 * f}z`, .1);
    q += p(`M${x - f},${y + arch - 6}Q${x + w / 2},${y - arch - 20} ${x + w + f},${y + arch - 6}V${y + h + f}H${x - f}Z`, T.wood);
    q += nl(`M${x - f + 4},${y + arch}V${y + h + f - 4}`, 'none', { stroke: T.woodHi, 'stroke-width': 3, opacity: .7 });
    // glazing bars; the shadow of the frame falls on them and on the view alike, so all of it is one group
    const bars = [1, 2].map(i => `M${x + w * i / 3},${y - 10}V${y + h}`).join('') + [.27, .52, .77].map(k => `M${x},${r1(y + h * k)}H${x + w}`).join('');
    q += g(v + (I ? ln(bars, I, 8.4) : '') + ln(bars, T.mould, I ? 5.4 : 6) + sh(open + `M${x + 8},${y + arch + 9}Q${x + w / 2},${y - arch + 12} ${x + w + 8},${y + arch + 9}V${y + h}H${x + 8}Z`, .1, { 'fill-rule': 'evenodd' }), { 'clip-path': ctx.clip(open) });
    q += I ? ln(open, I, 1.8) : '';
    // sill with a fern and a stack of books
    q += box(x - f - 10, y + h + f - 4, w + 2 * f + 20, 13, T.woodHi) + sh(`M${x - f - 4},${y + h + f + 9}h${w + 2 * f + 14}v7h${-w - 2 * f - 14}z`, .14);
    const sy = y + h + f - 4;
    q += fern(x + w - 34, sy) + books(x + 92, sy);
    // linen drapes held back, scalloped pelmet
    q += drape(x - f - 12, y - 8, 46, h + 8, 1) + drape(x + w + f + 12, y - 8, 46, h + 8, -1);
    q += pelmet(x - f - 22, y - 34, w + 2 * f + 44);
    return q;
  }
  function drape(x, y, w, h, s) {
    const X = d => r1(x + s * d), ty = y + h * .62;
    const d = `M${X(0)},${y}H${X(w * 1.5)}C${X(w * 1.42)},${y + h * .3} ${X(w * .8)},${ty - 40} ${X(w * .34)},${ty}C${X(w * .62)},${ty + 40} ${X(w * .78)},${y + h * .86} ${X(w * .74)},${y + h}H${X(0)}Z`;
    const folds = l(`M${X(w * .3)},${y}C${X(w * .32)},${y + h * .3} ${X(w * .2)},${ty - 30} ${X(w * .14)},${ty}M${X(w * .7)},${y}C${X(w * .7)},${y + h * .28} ${X(w * .42)},${ty - 34} ${X(w * .22)},${ty}M${X(w * 1.1)},${y}C${X(w * 1.05)},${y + h * .28} ${X(w * .6)},${ty - 36} ${X(w * .3)},${ty}M${X(w * .16)},${ty + 8}C${X(w * .24)},${ty + 50} ${X(w * .28)},${y + h * .88} ${X(w * .26)},${y + h}M${X(w * .3)},${ty + 8}C${X(w * .46)},${ty + 46} ${X(w * .54)},${y + h * .88} ${X(w * .5)},${y + h}`, 1.1, .5);
    const shade = sh(`M${X(w * 1.5)},${y}C${X(w * 1.42)},${y + h * .3} ${X(w * .8)},${ty - 40} ${X(w * .34)},${ty}L${X(w * .2)},${ty}C${X(w * .5)},${ty - 50} ${X(w * 1.0)},${y + h * .3} ${X(w * 1.18)},${y}ZM${X(w * .42)},${y}C${X(w * .42)},${y + h * .3} ${X(w * .3)},${ty - 34} ${X(w * .16)},${ty}L${X(w * .1)},${ty}C${X(w * .18)},${ty - 36} ${X(w * .2)},${y + h * .3} ${X(w * .22)},${y}Z`, .1)
      + sh(`M${X(w * .34)},${ty}C${X(w * .62)},${ty + 40} ${X(w * .78)},${y + h * .86} ${X(w * .74)},${y + h}H${X(w * .56)}C${X(w * .6)},${y + h * .86} ${X(w * .46)},${ty + 44} ${X(w * .24)},${ty}Z`, .1);
    return cel(d, T.cream, shade + folds) + p(`M${X(-2)},${ty - 7}Q${X(w * .2)},${ty + 3} ${X(w * .42)},${ty - 8}V${ty + 4}Q${X(w * .2)},${ty + 14} ${X(-2)},${ty + 5}Z`, T.red, 1.4) + circ(X(w * .38), ty - 1, 3, Object.assign({ fill: T.brass }, K(1.1)));
  }
  function pelmet(x, y, w) {
    const n = 7, u = w / n; let e = `M${r1(x)},${y}H${r1(x + w)}V${y + 26}`;
    for (let i = n; i > 0; i--) e += `Q${r1(x + u * (i - .5))},${y + 46} ${r1(x + u * (i - 1))},${y + 26}`;
    e += 'Z';
    let st = ''; for (let i = 0; i < n; i++) if (i % 2) st += nl(`M${r1(x + u * i)},${y}h${r1(u)}v50h${r1(-u)}z`, T.cream);
    const cut = e.replace(/M[^Q]*/, `M${r1(x + w)},${y + 26}`).replace('Z', '');
    return sh(e.replace(/(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g, (m, a, b) => `${a},${r1(+b + 6)}`), .12) + cel(e, T.red, st + sh(`M${x},${y}h${w}v5h${-w}z`, .08) + Array.from({ length: n + 1 }, (_, i) => l(`M${r1(x + u * i)},${y}V${y + 27}`, 1, .5)).join('')) + ln(cut, T.brass, 2.6) + box(x - 4, y - 7, w + 8, 9, T.wood, 1.4);
  }
  function fern(x, y) {
    let q = '';
    const leaf = (a, len, c) => { let d = ''; const n = 9; for (let i = 1; i <= n; i++) { const t = i / n, cx = x + Math.cos(a) * len * t, cy = y - 34 + Math.sin(a) * len * t + 26 * t * t, w = 9 * Math.sin(Math.PI * Math.min(1, t * .9 + .12)); d += `M${r1(cx)},${r1(cy)}l${r1(-w * Math.sin(a) - 3)},${r1(w * Math.cos(a) - 5)}M${r1(cx)},${r1(cy)}l${r1(w * Math.sin(a) + 3)},${r1(-w * Math.cos(a) - 2)}`; } const st = `M${x},${y - 32}Q${r1(x + Math.cos(a) * len * .5)},${r1(y - 34 + Math.sin(a) * len * .62)} ${r1(x + Math.cos(a) * len)},${r1(y - 8 + Math.sin(a) * len)}`; return ln(d, c, 5.2) + ln(st, c, 2.4); };
    for (const [a, len, c] of [[-2.6, 46, T.fern[0]], [-.55, 46, T.fern[0]], [-2.15, 56, T.fern[1]], [-1.0, 56, T.fern[1]], [-1.57, 58, T.fern[2]]]) q += leaf(a, len, c);
    const pot = `M${x - 17},${y - 32}h34l-4,32h-26z`;
    return q + cel(pot, T.terra[0], sh(`M${x + 5},${y - 32}h14v32h-16z`, .12)) + box(x - 20, y - 38, 40, 9, T.terra[1], 1.4);
  }
  function books(x, y) {
    return box(x - 24, y - 9, 46, 9, T.navy, 1.3) + box(x - 20, y - 17, 40, 8, T.mustard, 1.3) + box(x - 22, y - 26, 42, 9, T.red, 1.3) + l(`M${x - 18},${y - 4.5}h30M${x - 16},${y - 21.5}h28`, 1, .5, T.cream || I);
  }

  function shopShelf(x, y, w) {
    let q = sh(`M${x + 6},${y + 10}h${w}v12h${-w}z`, .12);
    q += hatBox(x + 44, y, 31, 40) + knits(x + 90, y) + clock(x + 206, y) ;
    q += box(x, y, w, 11, T.wood) + l(`M${x + 4},${y + 4}h${w - 8}`, 1, .35);
    for (const bx of [x + 22, x + w - 22]) q += p(`M${bx - 4},${y + 11}h8v18q0,10 -9,12q3,-6 1,-12z`, T.brass, 1.3);
    return q;
  }
  function hatBox(cx, y, r, h) {
    const d = `M${cx - r},${y - h}V${y - 5}Q${cx},${y + 5} ${cx + r},${y - 5}V${y - h}Z`;
    let st = ''; for (let i = 0; i < 9; i += 2) { const a = -1 + i / 4.5, b = a + .22; st += nl(`M${r1(cx + r * Math.sin(a * 1.5))},${y - h}H${r1(cx + r * Math.sin(b * 1.5))}V${y + 5}H${r1(cx + r * Math.sin(a * 1.5))}Z`, T.navy); }
    return cel(d, T.cream, st + sh(`M${cx + r * .45},${y - h - 5}H${cx + r + 2}V${y + 6}H${cx + r * .55}Z`, .12))
      + cel(`M${cx - r - 3},${y - h - 12}V${y - h}Q${cx},${y - h + 9} ${cx + r + 3},${y - h}V${y - h - 12}Q${cx},${y - h - 21} ${cx - r - 3},${y - h - 12}Z`, T.navy, sh(`M${cx + r * .5},${y - h - 24}h30v40h-26z`, .12) + ln(`M${cx - r - 3},${y - h - 12}Q${cx},${y - h - 3} ${cx + r + 3},${y - h - 12}`, T.cream, 1.2, { opacity: .5 }))
      + p(`M${cx},${y - h - 16}c-10,-12 -20,-8 -16,0c2,4 10,3 16,0c10,-12 20,-8 16,0c-2,4 -10,3 -16,0z`, T.red, 1.3);
  }
  function knits(x, y) {
    let q = '', yy = y; const cols = [[T.navy, 0], [T.cream, 1], [T.mustard, 0], [T.green, 1], [T.brick, 0]];
    cols.forEach(([c, rib], i) => {
      const w = 74 - i * 2.4, h = 13.5, xx = x + (i % 2 ? 2.5 : 0) + i * .7; yy -= h;
      const d = `M${r1(xx + 5)},${r1(yy)}H${r1(xx + w - 3)}q6,${h / 2} 0,${h}H${r1(xx + 5)}q-6,${-h / 2} 0,${-h}Z`;
      q += cel(d, c, sh(`M${xx},${r1(yy + h - 4)}h${w + 6}v6h${-w - 6}z`, .1) + (rib ? l(Array.from({ length: 12 }, (_, k) => `M${r1(xx + 8 + k * 5.6)},${r1(yy + 2)}v${h - 4}`).join(''), .9, .35) : ''), 1.4) + l(`M${r1(xx + 8)},${r1(yy + h / 2)}H${r1(xx + w - 6)}`, 1, .4);
    });
    return q;
  }
  function clock(cx, y) {
    const c = I || T.woodSh, mark = i => { const a = i * Math.PI / 6, k = Math.cos(a), n = Math.sin(a); return `M${r1(cx + k * 16)},${r1(y - 31 + n * 16)}L${r1(cx + k * 17.6)},${r1(y - 31 + n * 17.6)}`; };
    return p(`M${cx - 15},${y}l5,-9h20l5,9z`, T.wood, 1.4) + circ(cx, y - 31, 25, Object.assign({ fill: T.wood }, K())) + circ(cx, y - 31, 19.5, Object.assign({ fill: T.mould }, K(1.2)))
      + l(`M${cx},${y - 31}V${y - 44}M${cx},${y - 31}l9,5`, 2, 1, c) + l(Array.from({ length: 12 }, (_, i) => mark(i)).join(''), 1.2, .8, c);
  }

  function shopMirror(cx, y, w, h) {
    const fr = 11, x = cx - w / 2, top = y + 30, foot = y + h + 54;
    const arch = (e) => `M${x - e},${top}C${x - e},${y - e * 1.1 - 8} ${cx - w * .3},${y - e - 4} ${cx},${y - e - 4}C${cx + w * .3},${y - e - 4} ${x + w + e},${y - e * 1.1 - 8} ${x + w + e},${top}V${y + h + e}H${x - e}Z`;
    let q = sh(ellD(cx + 16, foot + 1, w * .74, 9), .16);
    // stand: two turned posts, a stretcher and curled feet
    for (const s2 of [-1, 1]) {
      const px = cx + s2 * (w / 2 + 24);
      q += p(`M${px - 4},${foot - 6}Q${px - s2 * 22},${foot - 16} ${px - s2 * 26},${foot}q${s2 * 2},5 ${s2 * 9},4Q${px - s2 * 2},${foot - 5} ${px},${foot - 6}Q${px + s2 * 6},${foot - 4} ${px + s2 * 16},${foot + 4}q${s2 * 8},1 ${s2 * 9},-5Q${px + s2 * 18},${foot - 18} ${px + 4},${foot - 22}Z`, T.wood);
      q += box(px - 4.5, y + 96, 9, foot - y - 112, T.wood) + nl(`M${px - 3},${y + 98}h2.4V${foot - 20}h-2.4z`, T.woodHi) + circ(px, y + 90, 7.5, Object.assign({ fill: T.brass }, K(1.3))) + circ(px - 2, y + 87.5, 2, { fill: T.brassHi });
      q += box(px - 7, y + 150, 14, 9, T.woodSh, 1.3) + ln(`M${px},${y + 172}H${cx + s2 * (w / 2 + fr)}`, T.brassSh, 5) + ln(`M${px},${y + 171}H${cx + s2 * (w / 2 + fr)}`, T.brass, 2.6);
    }
    q += box(cx - w / 2 - 22, foot - 40, w + 44, 8, T.wood, 1.4);
    q += cel(arch(fr), T.wood, ln(arch(fr - 3), T.woodHi, 2, { opacity: .8, transform: 'translate(1.2,1.2)' }));
    const gl = arch(0);
    let refl = nl(gl, grad('glass', [[0, T.glass[0]], [1, T.glass[1]]], .4, 1));
    // the window mirrored in the glass, then two hard bands of shine
    refl += nl(`M${x + 14},${y + 74}l36,-9v112l-36,7z`, '#fffbe4', { opacity: .75 }) + ln(`M${x + 26},${y + 71}v113M${x + 38},${y + 68}v112M${x + 14},${y + 104}l36,-8M${x + 14},${y + 142}l36,-7`, T.glass[1], 2.2);
    refl += nl(`M${x},${y + h - 66}h${w}v90h${-w}z`, T.floor[0], { opacity: .45 }) + nl(`M${x},${y + h - 116}h${w}v50h${-w}z`, T.dado, { opacity: .4 });
    refl += nl(`M${x + w * .52},${y - 20}h26L${x + w * .2},${y + h + 10}h-26z`, '#fff', { opacity: .42 }) + nl(`M${x + w * .86},${y - 20}h9L${x + w * .55},${y + h + 10}h-9z`, '#fff', { opacity: .36 });
    refl += sh(gl + `M${x + 7},${top + 6}C${x + 7},${y + 2} ${cx - w * .3 + 6},${y + 4} ${cx + 6},${y + 4}C${cx + w * .3 + 6},${y + 4} ${x + w + 8},${y + 2} ${x + w + 8},${top + 6}V${y + h + 8}H${x + 7}Z`, .1, { 'fill-rule': 'evenodd' });
    q += g(refl, { 'clip-path': ctx.clip(gl) }) + (I ? ln(gl, I, 1.6) : '');
    q += p(`M${cx - 15},${y - fr - 3}q3,-15 15,-15q12,0 15,15z`, T.brass, 1.4) + circ(cx, y - fr - 9, 3, { fill: T.brassHi });
    return q;
  }

  function sideTable(cx, y) {
    const base = y + 108;
    let q = sh(ellD(cx + 14, base + 6, 50, 10), .16);
    for (const [dx, k] of [[-34, 1], [34, 1]]) q += p(`M${cx - 4},${base - 34}Q${cx + dx * .8},${base - 28} ${cx + dx},${base + 4}q${dx > 0 ? -5 : 5},3 ${dx > 0 ? -9 : 9},0Q${cx + dx * .5},${base - 18} ${cx + (dx > 0 ? 4 : -4)},${base - 14}Z`, T.woodSh);
    q += cel(`M${cx - 6},${y + 10}C${cx - 5},${y + 40} ${cx - 12},${y + 48} ${cx - 8},${y + 60}C${cx - 4},${y + 72} ${cx - 7},${y + 84} ${cx - 6},${base - 10}H${cx + 6}C${cx + 7},${y + 84} ${cx + 4},${y + 72} ${cx + 8},${y + 60}C${cx + 12},${y + 48} ${cx + 5},${y + 40} ${cx + 6},${y + 10}Z`, T.wood, sh(`M${cx + 1},${y}h20v140h-20z`, .12));
    q += p(`M${cx - 8},${base - 16}h16l2,14q-10,5 -20,0z`, T.wood, 1.4);
    q += cel(`M${cx - 52},${y}V${y + 7}A52,12 0 0,0 ${cx + 52},${y + 7}V${y}Z`, T.woodSh) + cel(ellD(cx, y, 52, 12), T.woodHi, nl(ringD(cx, y, 45, 10, 42, 9.2), T.woodSh, { opacity: .45 }));
    // a doily; the cup on it belongs to the game (its tea level shows how patient the customer still is)
    q += nl(ellD(cx - 2, y, 33, 7.4), '#fffaf0', { opacity: .9 });
    return q;
  }

  /* the window's panes thrown on the floor and the rug */
  function floorLight() {
    let q = '';
    const X = (u, v) => 330 + u * 86 + v * 92, Yv = v => 606 + v * 44;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = .07, u0 = i + a, u1 = i + 1 - a, v0 = j + a * 1.4, v1 = j + 1 - a * 1.4; q += `M${r1(X(u0, v0))},${r1(Yv(v0))}L${r1(X(u1, v0))},${r1(Yv(v0))}L${r1(X(u1, v1))},${r1(Yv(v1))}L${r1(X(u0, v1))},${r1(Yv(v1))}Z`; }
    return nl(q, T.light, { opacity: .5, style: 'mix-blend-mode:soft-light' }) + nl(q, T.light, { opacity: .16 });
  }

  /* sunbeams from the three window bays, fading out over the floor */
  function lightShafts() {
    let q = '';
    for (let i = 0; i < 3; i++) {
      const a = 82 + 212 * i / 3 + 6, c = 82 + 212 * (i + 1) / 3 - 6;
      q += nl(`M${r1(a)},116L${r1(c)},116L${r1(c + 330)},${H}L${r1(a + 330)},${H}L${r1(a)},410Z`, T.light);
    }
    const G = grad('shaft', [[0, '#fff', 0], [.16, '#fff', .55], [.62, '#fff', .32], [1, '#fff', .05]], .75, 1);
    ctx.def('shm', `<mask id="__ID__" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${G}"/></mask>`);
    return g(q, { mask: ctx.url('shm'), style: 'mix-blend-mode:soft-light', opacity: .95 });
  }
}
