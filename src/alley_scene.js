/* ===== alley_scene.js — behind the shop after closing time, when the van comes (viewBox 0 0 900 780, floor and feet as in shop_scene.js) =====
   Night, but the lamp over the back door and the van's lights are warm: the middle, where the driver stands, is lit. A phone
   shows about x 120 to 780; the bins on the left and the front of the van on the right are for wide screens. */
function alleyScene(P, o = {}) {
  const I = '#3a2a40', K = sceneKit(P, { ink: I, lw: 1.6 }), { ctx, nl, p, l, pen, sh, shIn, cel, within, grad, rad, glow, rect, curve, ellPath, limb, dots, ivyLeaf, foliage, frond, clumpD, paving, blades, sag, cord } = K;
  const W = SHOP.w, H = SHOP.h, F = SHOP.floor, C = {
    sky: ['#2b3560', '#6a5a86', '#b07a86'], brick: '#8a5f63', brickT: ['#9b6d6b', '#7c5259', '#a67870', '#744c57'], joint: '#5c4152', stone: '#b7a3a6', stoneHi: '#d8c5bf', stoneLo: '#8b7a88',
    door: '#4f7d72', doorHi: '#7fab9b', doorLo: '#345a54', brass: '#dcb055', brassHi: '#f6dc97', wood: '#8f6146', woodHi: '#b88560', woodLo: '#694431', iron: '#4a4658', ironHi: '#7f7a90', cob: ['#7d7288', '#8a7e92', '#716680', '#96899a'], cobJ: '#554a66', lamp: '#ffdf9a',
    van: '#e8a24a', vanHi: '#f8cf8c', vanLo: '#bd7a34', cream: '#f8ecd2', red: '#b8434c', redHi: '#dd8a86', leaf: ['#4c7060', '#5f8670', '#7fa384'], tyre: '#3a3542',
  };
  const box = (x, y, w, h, c, hi, k = 1.6) => cel(rect(x, y, w, h), c, hi ? nl(rect(x, y, w, Math.min(3, h * .3)), hi) : '', k);
  const rod = (d, c, w, hi) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': r1(w * .32), 'stroke-linecap': 'round', transform: `translate(${r1(-w * .2)},${r1(-w * .22)})` }) : '');
  let s = '';

  /* ---- sky and the backs of other houses ---- */
  s += nl(rect(0, 0, W, 260), grad('sky', [[0, C.sky[0]], [.6, C.sky[1]], [1, C.sky[2]]])) + glow(128, 62, 60, 60, '#fff0c8', .5) + nl('M128,38a24,24 0 1 0 22,33a19,19 0 1 1 -22,-33z', '#fff0cc');
  const rs = rng(6); s += nl(Array.from({ length: 34 }, () => { const x = rs() * 900, y = 4 + rs() * 112; return Math.hypot(x - 128, y - 62) < 44 ? '' : starD(x, y, 1.6 + rs() * 2.6, .3, 4); }).join(''), '#fff6dc', { opacity: .8 });
  s += nl('M0,170V120h70v-16h20v16h40l30,-28l34,28v20h90v-34h26v-14h14v14h50v48h120v-30l40,-26l40,26v18h130v-44h60v-12h16v12h60v70h60v60H0z', '#4a4a78', { opacity: .8 }) + nl([[22, 132], [44, 132], [152, 118], [292, 116], [330, 116], [516, 128], [716, 104], [740, 104], [790, 120]].map(([x, y]) => rect(x, y, 9, 13)).join(''), '#ffd68a', { opacity: .85 });

  /* ---- the wall ---- */
  const top = 168;
  s += cel(rect(-5, top, W + 10, F - top + 4), C.brick, K.bricks(-5, top, W + 10, F - top + 4, 8, C.brickT, C.joint, 34, 14), 1.6);
  // the lamp warms the wall; further off it is evening
  s += ell(330, 380, 330, 270, { fill: rad('warm', [[0, C.lamp, .62], [.45, '#ffc98a', .3], [1, '#ffc98a', 0]]) });
  s += sh(rect(-5, F - 60, W + 10, 64), .06) + sh(`M560,${top}H905V${F + 4}H640Z`, .1);
  s += box(-5, top - 16, W + 10, 20, C.stone, C.stoneHi) + sh(rect(-5, top + 4, W + 10, 9), .14) + l(`M0,${top - 4}H${W}`, 1, .4) + l([90, 210, 350, 470, 610, 740, 850].map(x => `M${x},${top - 16}v20`).join(''), 1, .5);
  s += box(-5, F - 26, W + 10, 30, C.stoneLo, C.stone) + l([40, 160, 300, 420, 520, 660, 790].map(x => `M${x},${F - 26}v30`).join('') + `M0,${F - 12}H${W}`, 1, .4);
  // repaired brickwork, a bricked-up window, chalk marks at a child's height
  s += pen('M700,214q12,18 4,36t10,34M62,300q-8,14 2,28t-6,26', 1.6, .45, C.joint) + p(rect(716, 214, 96, 104), '#7f565c', 1.5) + within(rect(716, 214, 96, 104), K.bricks(716, 214, 96, 104, 31, C.brickT, C.joint, 32, 13)) + box(708, 316, 112, 11, C.stone, C.stoneHi, 1.4) + p('M712,214q52,-22 104,0v-13q-52,-22 -104,0z', C.stone, 1.4);

  /* ---- back door, open: the shop's light falls out ---- */
  const dx = 166, dw = 116, dy = 296;
  s += p(rect(dx - 15, dy - 17, dw + 30, F - dy + 19), C.stone, 1.6) + nl(rect(dx - 15, dy - 17, 5, F - dy + 19), C.stoneHi) + l([330, 370, 412, 456, 500, 544].map(y => `M${dx - 15},${y}h15M${dx + dw},${y - 14}h15`).join(''), 1, .5);
  s += cel(rect(dx, dy, dw, F - dy), grad('in', [[0, '#f6cf8c'], [.6, '#ffe6b0'], [1, '#e8b878']]), nl(rect(dx, dy + 150, dw, 160), '#c98f5e', { opacity: .55 }) + nl(rect(dx, dy + 148, dw, 4), '#a56d46', { opacity: .7 })
    // a rail of clothes and a shelf inside, just shapes
    + nl(rect(dx + 34, dy + 40, 90, 3), '#a56d46') + [[47, '#c46a66', 50], [64, '#8a94b4', 64], [80, '#8ba58a', 44], [95, '#d6a868', 58], [110, '#a87a94', 50]].map(([a, c, h]) => l(`M${dx + a},${dy + 42}v6`, 1.4, .8, '#a56d46') + nl(`M${dx + a},${dy + 47}l9,6l1.4,${h}h-20.8l1.4,${-h}z`, c, { opacity: .85 }) + nl(`M${dx + a - 9},${dy + 53}l4,-3l-1,${h + 3}h-4.4z`, '#ffffff', { opacity: .25 })).join('')
    + nl([[40, '#c46a66'], [66, '#e0c48a'], [92, '#8a94b4']].map(([a]) => rect(dx + a, dy + 126, 20, 22)).join(''), '#c79a6e') + nl([[40], [66], [92]].map(([a]) => rect(dx + a, dy + 126, 20, 5)).join(''), '#a5673c', { opacity: .7 }) + sh(`M${dx + dw - 26},${dy}h30v300h-60z`, .06), 1.8);
  // the door leaf, swung in to the left, with a round window
  s += cel(`M${dx},${dy}L${dx + 36},${dy + 12}V${F + 6}L${dx},${F}Z`, C.door, nl(`M${dx},${dy}l5,2V${F}h-5z`, C.doorHi) + sh(`M${dx + 24},${dy}h16v300h-16z`, .1) + l(`M${dx + 8},${dy + 128}l20,3V${F - 18}l-20,-5zM${dx + 8},${dy + 118}`, 1.2, .7) + pen(`M${dx + 14},${dy + 150}v70`, 1, .5, C.doorHi), 1.6) + p(ellPath(dx + 18, dy + 72, 10, 22), '#ffe9b8', 1.5) + l(`M${dx + 18},${dy + 50}v44M${dx + 8},${dy + 72}h20`, 1.4, .9) + p(disc(dx + 30, dy + 176, 3.4), C.brass, 1.1);
  s += cel(`M${dx - 24},${F}H${dx + dw + 24}L${dx + dw + 34},${F + 17}H${dx - 34}Z`, C.stoneHi, nl(`M${dx - 34},${F + 13}H${dx + dw + 34}v5H${dx - 34}z`, C.stoneLo), 1.5);
  // a striped awning over it, and a hanging sign: a hanger with ears
  const aw = (x, y, w, h, n) => { let q = ''; for (let i = 0; i < n; i++) { const u = w / n; q += nl(`M${r1(x + 10 + i * (w - 20) / n)},${y}h${r1((w - 20) / n)}L${r1(x + (i + 1) * u)},${y + h}q${r1(-u / 2)},13 ${r1(-u)},0z`, i % 2 ? C.cream : C.red); } let e = `M${x + 10},${y}H${x + w - 10}L${x + w},${y + h}`; for (let i = 0; i < n; i++) e += `q${r1(-w / n / 2)},13 ${r1(-w / n)},0`; return sh(rect(x + 6, y + h, w - 8, 18), .16) + cel(e + 'Z', C.red, q + nl(rect(x, y, w, 4), '#ffffff', { opacity: .35 }) + sh(`M${x + w * .6},${y}H${x + w + 4}v${h + 16}H${x + w * .66}Z`, .1), 1.6); };
  s += aw(dx - 28, dy - 50, dw + 56, 34, 9);
  s += rod('M334,236h44', C.iron, 3.4, C.ironHi) + rod('M338,250q14,-2 18,-13', C.iron, 2) + rod('M352,238v10M372,238v10', C.brass, 1.4) + cel(curve([[340, 250, 1], [384, 250, 1], [386, 288], [362, 300], [338, 288]]), C.door, nl(curve([[340, 250, 1], [346, 250, 1], [345, 288], [352, 296], [338, 288]]), C.doorHi) + sh(rect(370, 248, 20, 54), .1), 1.5) + path('M362,262q-5,-1 -4,-5t6,-2t0,6v5l-15,11q-2,3 2,3h22q4,0 2,-3l-13,-11', { fill: 'none', stroke: C.brassHi, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  /* ---- the lamp ---- */
  s += rod('M306,262V240Q306,226 292,226', C.iron, 3.6, C.ironHi) + glow(306, 286, 78, 74, '#fff0b8', .9, .45) + p('M291,268q2,-13 15,-14t15,14z', C.doorLo, 1.5) + cel('M294,268h24l-4,20q-8,5 -16,0z', '#fff3c4', nl('M298,268h6l-1,21q-3,0 -4,-1z', '#ffffff'), 1.4) + l('M306,268v22', 1.1, .5);
  /* ---- drainpipe with ivy; an electricity box ---- */
  s += rod(`M428,${top + 6}V${F - 14}q0,10 10,12`, C.stoneLo, 9, C.stoneHi) + [236, 360, 480].map(y => box(420, y, 16, 7, C.iron, C.ironHi, 1.2)).join('');
  { const r = rng(12), lv = []; for (const [n, x0, y0, x1, y1, m] of [[22, 430, 330, 424, 176, 13], [16, 428, 260, 456, 188, 10], [16, 426, 250, 398, 184, 9], [12, 456, 186, 520, 178, 8], [10, 398, 182, 356, 176, 7]]) for (let i = 0; i < n; i++) { const t = (i + .5) / n; lv.push([lerp(x0, x1, t) + (r() - .5) * m * 2, lerp(y0, y1, t) + (r() - .5) * m, 7 + r() * 4, r() * 6]); } s += foliage(lv, C.leaf, ivyLeaf, I, .8); }
  s += cel(rect(476, 300, 44, 56), C.stoneLo, nl(rect(476, 300, 5, 56), C.stoneHi) + sh(rect(506, 300, 16, 56), .12), 1.5) + p(ellPath(498, 318, 11, 10), '#e9f1ec', 1.2) + l('M498,318l6,-5M490,313l2,1M498,310v2', 1.2, .8) + p('M494,338l6,-9l-1,7h5l-7,10l1,-8z', C.brass, 1) + rod(`M484,356V${F - 30}`, C.iron, 2.4);

  /* ---- ground: cobbles, wet from the afternoon ---- */
  s += paving(F, H + 6, () => -10, () => W + 10, 5, C.cob, C.cobJ, { h: 11, grow: 1.13, n: 22, w: 1.5, wild: .5, lit: '#a99bb0' });
  s += nl(`M${dx + 30},${F + 4}H${dx + dw + 6}L${dx + dw + 150},${H}H${dx + 40}Z`, C.lamp, { opacity: .34, style: 'mix-blend-mode:soft-light' }) + ell(430, 700, 300, 82, { fill: rad('floorlight', [[0, C.lamp, .5], [.6, C.lamp, .2], [1, C.lamp, 0]]) }) + sh(rect(0, F, W, 10), .16);
  const pud = curve([[300, 752], [336, 740], [392, 742], [420, 752], [398, 764], [344, 768], [308, 764]]);
  s += cel(pud, '#5d6a94', nl('M326,744h46v26h-60z', '#ffdf9a', { opacity: .55 }) + nl(curve([[306, 756], [340, 746], [388, 748], [350, 754]]), '#a9b8d8', { opacity: .7 }), 1.1) + pen('M330,760q20,3 44,-1', 1.2, .7, '#d6dff0');

  /* ---- the van ---- */
  s += van(532, 676);

  /* ---- left: bins, a broom, flattened cartons ---- */
  s += sh(ellPath(84, 650, 84, 10), .2);
  s += g(cel('M0,0L56,-8L74,120L16,128Z', '#c99c68', nl('M0,0L56,-8l1,7L1,7z', '#e3be8d') + l('M28,-4L44,124', 1.1, .5) + sh('M40,-8H80V130H56Z', .1), 1.5), { transform: 'translate(104,512) rotate(5)' });
  const bin = (x, y, w, h, c, hi, lo, open) => { let q = cel(`M${x},${y}H${x + w}L${x + w - 6},${y + h}Q${x + w / 2},${y + h + 7} ${x + 6},${y + h}Z`, c, [.2, .4, .6, .8].map(t => nl(`M${r1(x + w * t)},${y}h4l${r1((.5 - t) * 10)},${h + 6}h-4z`, lo)).join('') + nl(`M${x},${y}h8l5,${h + 5}h-7z`, hi, { opacity: .8 }) + sh(`M${x + w * .66},${y}h${w * .4}v${h + 8}h${-w * .46}z`, .13), 1.6) + rod(`M${x - 1},${y + 12}q-9,7 0,15M${x + w + 1},${y + 12}q9,7 0,15`, lo, 2.4); return q + g(cel(`M${x - 5},${y + 1}Q${x + w / 2},${y - 25} ${x + w + 5},${y + 1}Q${x + w / 2},${y + 10} ${x - 5},${y + 1}Z`, c, nl(`M${x},${y - 2}Q${x + w * .3},${y - 18} ${x + w * .56},${y - 14}Q${x + w * .3},${y - 8} ${x + 6},${y + 2}Z`, hi) + sh(`M${x + w * .6},${y - 26}h${w * .5}v40h${-w * .4}z`, .12), 1.6) + rod(`M${x + w / 2 - 8},${y - 13}q8,-9 16,0`, lo, 2.6), open ? { transform: `rotate(-11 ${x} ${y})` } : {}); };
  s += bin(4, 560, 74, 88, '#7f8a9c', '#b4c0cd', '#5d677a', 1) + bin(70, 584, 66, 72, '#8b7a88', '#bba9b4', '#66586a');
  s += p('M20,556l10,-20l7,3l-5,18z', '#e6d6bd', 1.1) + p('M44,552q-4,-14 6,-16t9,14z', '#8cb08a', 1.1);
  s += rod('M150,640L138,468', C.wood, 3.4, C.woodHi) + cel('M138,628h26l6,30h-38z', C.brass, l('M143,634l-4,24M149,634l-1,24M155,634l2,24M160,634l5,22', 1, .6), 1.4) + rod('M139,632h24', C.red, 2.6);

  /* ---- overhead: a string of bulbs from the wall to a pole out of sight ---- */
  { const a = sag(-20, 118, 470, 132, 26, 11), b = sag(470, 132, 930, 96, 30, 10); s += cord(a, I, 1.6) + cord(b, I, 1.6); for (const [x, y] of [...a.slice(1, -1), ...b.slice(1, -1)]) s += glow(x, y + 13, 24, 24, '#ffe6a0', .85, .4) + p(rect(x - 2.4, y, 4.8, 5), C.iron, .9) + p(ellPath(x, y + 11, 5.4, 6.6), '#fff1bd', 1.1); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.viewBox || `0 0 ${W} ${H}`}" preserveAspectRatio="${o.par || 'xMidYMax slice'}"${o.wh ? ` width="${o.wh[0]}" height="${o.wh[1]}"` : ''}><defs>${ctx.defsMarkup()}</defs>${s}</svg>`;

  /* a three-wheeled van seen from the side: the open bed on the left, the cab on the right, an orange painted on the door */
  function van(x, y) {
    let q = sh(ellPath(x + 172, y + 16, 196, 15), .26);
    const wheel = (cx, cy, r) => circ(cx, cy, r, { fill: C.tyre, stroke: I, 'stroke-width': 2 }) + circ(cx, cy, r * .8, { fill: 'none', stroke: '#5f586c', 'stroke-width': 1.6 }) + circ(cx, cy, r * .56, { fill: C.cream, stroke: I, 'stroke-width': 1.4 }) + circ(cx, cy, r * .56, { fill: 'none', stroke: C.brass, 'stroke-width': 1.6 }) + circ(cx, cy, r * .2, { fill: C.brass, stroke: I, 'stroke-width': 1.2 }) + dots([0, 1, 2, 3, 4].map(i => [cx + Math.cos(i * 1.257) * r * .37, cy + Math.sin(i * 1.257) * r * .37]), 1.5) .replace(/^/, '<path d="') + `" fill="${I}"/>` + path(`M${r1(cx - r * .84)},${r1(cy - r * .3)}A${r1(r * .9)},${r1(r * .9)} 0 0 1 ${r1(cx - r * .2)},${r1(cy - r * .87)}`, { fill: 'none', stroke: '#8b8398', 'stroke-width': 2, 'stroke-linecap': 'round' });
    // chassis, inside of the bed with what is left of the day's load
    q += p(rect(x + 8, y - 34, 330, 14), C.iron, 1.5) + wheel(x + 74, y - 14, 31);
    q += cel(`M${x},${y - 214}H${x + 196}V${y - 40}H${x}Z`, '#6b4b52', nl(rect(x, y - 214, 200, 34), '#4f3645') + K.planks(x, y - 180, 196, 142, 24, ['#7d5a56', '#6f4f50', '#886358'], '#4a3340', 4, { op: .6 }) + sh(`M${x + 100},${y - 214}h100v180h-70z`, .12), 1.6);
    const load = (a, b, w, h, c, hi) => cel(rect(x + a, y - b - h, w, h), c, nl(rect(x + a, y - b - h, w, 3), hi) + nl(rect(x + a, y - b - h, 4, h), hi) + l(`M${x + a},${y - b - h * .5}h${w}`, 1, .5) + sh(rect(x + a + w * .66, y - b - h, w * .4, h), .12), 1.4);
    q += load(92, 84, 64, 34, '#c99c68', '#e3be8d') + load(16, 84, 60, 26, '#a9815a', '#cda77c') + load(24, 110, 44, 28, '#8fb0ad', '#c4d9d3') + load(100, 118, 44, 24, '#d9a0a6', '#f3cdd0') + p(`M${x + 162},${y - 82}q-7,-40 4,-48t18,10t2,38z`, '#cdb68a', 1.4) + rod(`M${x + 159},${y - 120}q12,6 25,-2`, C.red, 2);
    // canvas cover on hoops, rolled up at the back
    q += cel(`M${x - 8},${y - 200}Q${x - 6},${y - 262} ${x + 34},${y - 270}H${x + 170}Q${x + 204},${y - 264} ${x + 206},${y - 200}Z`, C.cream, Array.from({ length: 5 }, (_, i) => nl(`M${x + 14 + i * 40},${y - 276}h20l${(i - 2) * 1.6 + 2},80h-22z`, '#d98a52')).join('') + nl(`M${x - 8},${y - 200}Q${x - 6},${y - 262} ${x + 34},${y - 270}h20Q${x + 12},${y - 262} ${x + 8},${y - 200}Z`, '#ffffff', { opacity: .35 }) + sh(`M${x + 130},${y - 276}h80v80h-60z`, .12) + pen(`M${x + 50},${y - 266}q-4,30 -2,60M${x + 100},${y - 268}q-3,30 -1,62M${x + 150},${y - 266}q2,30 2,60`, 1.4, .35), 1.8);
    let sc = `M${x - 8},${y - 200}H${x + 206}`; for (let i = 0; i < 11; i++) sc += `q${r1(-214 / 22)},13 ${r1(-214 / 11)},0`; q += sh(rect(x, y - 194, 200, 14), .14) + cel(sc + 'Z', '#d98a52', nl(rect(x - 8, y - 200, 214, 3), '#f0b988'), 1.5);
    q += rod(`M${x + 6},${y - 190}V${y - 74}M${x + 192},${y - 190}V${y - 74}`, C.iron, 3, C.ironHi) + g(cel(ellPath(0, 0, 9, 9), '#e6d3b0', path('M-5,0a5,5 0 1 1 5,5a3.4,3.4 0 1 1 -2,-6', { fill: 'none', stroke: I, 'stroke-width': 1.1 }), 1.3), { transform: `translate(${x - 4},${y - 194})` });
    // the side of the bed, and the tailboard let down
    q += cel(rect(x - 2, y - 86, 200, 50), C.van, nl(rect(x - 2, y - 86, 200, 5), C.vanHi) + nl(rect(x - 2, y - 44, 200, 10), C.vanLo) + [0, 1, 2, 3].map(i => path(rect(x + 8 + i * 47, y - 76, 38, 28), { fill: 'none', stroke: C.vanLo, 'stroke-width': 2 }) + path(rect(x + 9 + i * 47, y - 75, 38, 28), { fill: 'none', stroke: C.vanHi, 'stroke-width': 1, opacity: .8 })).join('') + sh(rect(x + 140, y - 90, 64, 60), .1), 1.8);
    q += cel(`M${x - 2},${y - 42}L${x - 46},${y - 34}V${y - 28}L${x - 2},${y - 35}Z`, C.vanHi, '', 1.5) + rod(`M${x},${y - 78}L${x - 40},${y - 35}`, C.iron, 1.4) + p(rect(x - 6, y - 70, 7, 14), C.red, 1.2) + glow(x - 3, y - 63, 20, 20, '#ff9a80', .6);
    q += p(`M${x + 40},${y - 36}Q${x + 44},${y - 58} ${x + 74},${y - 58}T${x + 108},${y - 36}Z`, C.vanLo, 1.6) + wheel(x + 74, y - 14, 31) + path(`M${x + 38},${y - 34}Q${x + 44},${y - 56} ${x + 74},${y - 56}T${x + 110},${y - 34}`, { fill: 'none', stroke: I, 'stroke-width': 6 }) + path(`M${x + 38},${y - 34}Q${x + 44},${y - 56} ${x + 74},${y - 56}T${x + 110},${y - 34}`, { fill: 'none', stroke: C.van, 'stroke-width': 3 });
    // cab
    const cab = `M${x + 202},${y - 22}V${y - 196}Q${x + 204},${y - 214} ${x + 224},${y - 214}H${x + 278}Q${x + 296},${y - 214} ${x + 304},${y - 196}L${x + 326},${y - 128}Q${x + 344},${y - 118} ${x + 346},${y - 92}V${y - 40}Q${x + 346},${y - 24} ${x + 332},${y - 22}Z`;
    q += wheel(x + 300, y - 10, 27);
    q += cel(cab, C.van, nl(`M${x + 202},${y - 196}Q${x + 204},${y - 214} ${x + 224},${y - 214}H${x + 278}Q${x + 292},${y - 214} ${x + 300},${y - 204}H${x + 226}Q${x + 210},${y - 202} ${x + 209},${y - 186}V${y - 22}h-7z`, C.vanHi) + nl(`M${x + 200},${y - 52}h150v34h-150z`, C.cream) + nl(`M${x + 200},${y - 56}h150v4h-150z`, C.red) + sh(`M${x + 316},${y - 150}h40v140h-60q34,-60 20,-140z`, .13), 1.9);
    q += cel(`M${x + 218},${y - 126}V${y - 188}Q${x + 220},${y - 198} ${x + 230},${y - 198}H${x + 270}Q${x + 282},${y - 198} ${x + 287},${y - 188}L${x + 304},${y - 126}Z`, '#8fb7c9', nl(`M${x + 218},${y - 126}L${x + 262},${y - 200}h16L${x + 240},${y - 126}Z`, '#d6ebef', { opacity: .8 }) + nl(`M${x + 262},${y - 126}q2,-22 16,-24t18,24z`, '#5b6f86', { opacity: .7 }), 1.6);
    q += l(`M${x + 212},${y - 120}V${y - 26}M${x + 296},${y - 120}Q${x + 300},${y - 70} ${x + 270},${y - 30}`, 1.4, .8) + rod(`M${x + 222},${y - 108}h15`, C.brass, 3, C.brassHi);
    // the sign: an orange, his name
    q += g(cel(ellPath(0, 0, 19, 18), '#f08c3a', nl(ellPath(-6, -6, 9, 7), '#ffc07a') + sh('M4,-22H24V24H-8Q14,6 4,-22Z', .13) + dots([[-3, 6], [5, 9], [9, 0], [-10, 5], [2, 2]], 1).replace(/^/, '<path d="') + '" fill="#c9652a"/>', 1.6) + p('M0,-17q4,-9 15,-8q-2,10 -14,10z', '#6f9a5a', 1.3) + l('M1,-17q6,-5 13,-7', 1, .7) + rod('M0,-17q-2,-4 -5,-5', C.wood, 1.6), { transform: `translate(${x + 256},${y - 84})` });
    // light, mirror, bumper
    q += rod(`M${x + 306},${y - 156}l12,-10`, C.iron, 2) + p(`M${x + 314},${y - 178}h10v18h-10z`, C.iron, 1.2) + glow(x + 350, y - 82, 60, 46, '#fff0b4', .9, .45) + p(ellPath(x + 343, y - 82, 8, 13), '#fff6cf', 1.6) + path(ellPath(x + 343, y - 82, 8, 13), { fill: 'none', stroke: C.brass, 'stroke-width': 1.6 }) + cel(`M${x + 322},${y - 30}H${x + 352}Q${x + 356},${y - 24} ${x + 350},${y - 18}H${x + 322}Z`, C.stone, nl(rect(x + 320, y - 30, 36, 3), C.stoneHi), 1.4) + cel(`M${x + 268},${y - 22}Q${x + 272},${y - 46} ${x + 300},${y - 46}T${x + 334},${y - 22}L${x + 326},${y - 20}Q${x + 322},${y - 36} ${x + 300},${y - 36}T${x + 276},${y - 20}Z`, C.van, '', 1.5);
    // a paper fox and a pine-tree freshener in the window; a scratch
    return q + p(`M${x + 236},${y - 198}v10M${x + 236},${y - 188}l-6,12h12z`, '#5f8a5a', 1) + pen(`M${x + 150},${y - 66}l20,6M${x + 154},${y - 60}l10,3`, 1.2, .5);
  }
}
