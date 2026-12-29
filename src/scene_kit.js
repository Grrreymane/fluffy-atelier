/* ===== scene_kit.js — what the painted backgrounds are made of (viewBox 0 0 400 500) =====
   The same hand as the shop (shop_scene.js): a thin warm line, flat colour, lilac shade multiplied on, one light from the
   upper left. Three depths: far things pale and without a line, the middle lined and detailed, a few things close by at
   the edges. The middle of the picture stays quiet and light: that is where the character stands.
   Many small things of one colour go into one path (leaves, bricks, grass), so a picture stays a few hundred elements. */
function sceneKit(P, o = {}) {
  const ctx = makeCtx(P), I = o.ink || '#6a483c', lw = o.lw || 1.3;
  const nl = (d, fill, x = {}) => path(d, { fill, ...x });
  const line = (w = lw) => ({ stroke: I, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const p = (d, fill, w = lw, x = {}) => path(d, { fill, ...line(w), ...x });
  const l = (d, w = 1, op = .7, c = I) => ln(d, c, w, { opacity: op, pen: false });
  const pen = (d, w = 1.4, op = .6, c = I) => ln(d, c, w, { opacity: op });
  const sh = (d, depth = .1, x = {}) => path(d, shadowFill(depth, x));
  const within = (d, inner) => g(inner, { 'clip-path': ctx.clip(d) });
  /* a filled shape with everything of `inner` kept inside it and the line on top */
  const cel = (d, fill, inner = '', w = lw) => g(nl(d, fill) + inner, { 'clip-path': ctx.clip(d) }) + (w ? path(d, { fill: 'none', ...line(w) }) : '');
  const stops = q => q.map(([a, c, t]) => `<stop offset="${a}" stop-color="${c}"${t !== undefined ? ` stop-opacity="${t}"` : ''}/>`).join('');
  const grad = (k, q, x2 = 0, y2 = 1) => { ctx.def(k, `<linearGradient id="__ID__" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(q)}</linearGradient>`); return ctx.url(k); };
  const rad = (k, q, e = '') => { ctx.def(k, `<radialGradient id="__ID__" ${e}>${stops(q)}</radialGradient>`); return ctx.url(k); };
  const rect = (x, y, w, h) => `M${r1(x)},${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
  /* a list of things by colour -> one path per colour */
  const pile = () => { const m = new Map(); return { add(c, d) { m.set(c, (m.get(c) || '') + d); }, out: (x = {}) => [...m].map(([c, d]) => path(d, { fill: c, ...x })).join('') }; };
  const place = (pts, x, y, s, a) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; return pts.map(([u, v]) => `${r1(x + u * c - v * n)},${r1(y + u * n + v * c)}`); };

  /* ---- leaves ---- */
  const IVY = [[0, -1.1], [.3, -.6], [.5, -.42], [1, -.52], [.78, -.1], [.62, .1], [.72, .62], [.3, .44], [0, .3], [-.3, .44], [-.72, .62], [-.62, .1], [-.78, -.1], [-1, -.52], [-.5, -.42], [-.3, -.6]];
  const ivyLeaf = (x, y, s, a) => { const q = place(IVY, x, y, s, a); return `M${q[0]}Q${q[1]} ${q[2]}Q${q[3]} ${q[4]}Q${q[5]} ${q[6]}Q${q[7]} ${q[8]}Q${q[9]} ${q[10]}Q${q[11]} ${q[12]}Q${q[13]} ${q[14]}Q${q[15]} ${q[0]}Z`; };
  const HALF = [[.25, -.8], [.2, -.42], [.6, -.66], [1.05, -.56], [.8, -.2], [.4, .02], [.68, .12], [.86, .44], [.42, .42], [.05, .38]];
  const MAPLE = [[0, -1.25], ...HALF, [.09, 1.05], [-.04, 1.08], ...HALF.map(([u, v]) => [-u, v]).reverse()];
  const mapleLeaf = (x, y, s, a) => 'M' + place(MAPLE, x, y, s, a).join('L') + 'Z';
  const mapleVeins = (x, y, s, a) => { const q = place([[0, .4], [0, -.86], [.7, -.36], [-.7, -.36], [.5, .3], [-.5, .3]], x, y, s, a); return `M${q[1]}L${q[0]}L${q[2]}M${q[3]}L${q[0]}L${q[4]}M${q[0]}L${q[5]}`; };
  const oval = (x, y, s, a) => { const q = place([[0, -1], [.62, -.1], [0, 1], [-.62, -.1]], x, y, s, a); return `M${q[0]}Q${q[1]} ${q[2]}Q${q[3]} ${q[0]}Z`; };
  /* leaves in layers, each darker one under a lighter one, so they overlap as leaves do. spots: [x, y, size, angle] */
  const foliage = (spots, tones, shape = ivyLeaf, ink = I, w = .8) => {
    const n = tones.length, L = tones.map(() => pile());
    spots.forEach(([x, y, s, a], i) => { const k = i % n, c = tones[k]; L[k].add(Array.isArray(c) ? c[(i * 7) % c.length] : c, shape(x, y, s, a)); });
    return L.map(q => q.out({ stroke: ink, 'stroke-width': w, 'stroke-linejoin': 'round' })).join('');
  };
  /* a rounded clump (tree crown, bush): scalloped outline, light tufts up left, shade down right */
  const clumpD = (x, y, rx, ry, seed = 1, n = 11) => { const r = rng(seed), q = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .28, k = .93 + r() * .14; q.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    return 'M' + q[0].map(r1) + q.map((a, i) => { const b = q[(i + 1) % n], c = Math.hypot(b[0] - a[0], b[1] - a[1]) * .58; return `A${r1(c)},${r1(c)} 0 0 1 ${r1(b[0])},${r1(b[1])}`; }).join('') + 'Z'; };
  const tufts = (x, y, rx, ry, seed, n, w = 5) => { const r = rng(seed); let d = ''; for (let i = 0; i < n; i++) { const a = r() * 6.283, k = Math.sqrt(r()) * .8, u = x + Math.cos(a) * rx * k, v = y + Math.sin(a) * ry * k, s = w * (.7 + r() * .6); d += `M${r1(u - s)},${r1(v)}Q${r1(u - s * .5)},${r1(v - s * .9)} ${r1(u)},${r1(v - s * .1)}Q${r1(u + s * .5)},${r1(v - s * .9)} ${r1(u + s)},${r1(v + s * .1)}`; } return d; };
  const clump = (x, y, rx, ry, seed, [base, lit, dark], w = lw) => { const d = clumpD(x, y, rx, ry, seed);
    return cel(d, base, sh(clumpD(x + rx * .3, y + ry * .42, rx * .95, ry * .85, seed + 2), .12) + nl(clumpD(x - rx * .26, y - ry * .34, rx * .62, ry * .52, seed + 3), lit, { opacity: .75 }) + ln(tufts(x - rx * .1, y - ry * .1, rx, ry, seed + 4, Math.round(rx * ry / 60) + 3, Math.min(5, rx * .2)), dark, 1.1, { opacity: .6, pen: false }), w); };

  /* ---- masonry ---- */
  /* brick courses inside a rectangle: a few bricks lighter or darker, a pale joint */
  const bricks = (x, y, w, h, seed, tones, joint, bw = 19, bh = 8) => { const r = rng(seed), q = pile(); let j = '';
    for (let row = 0, v = y; v < y + h; row++, v += bh) { j += `M${x},${r1(v)}h${w}`; for (let u = x - (row % 2 ? bw / 2 : 0); u < x + w; u += bw) { j += `M${r1(u)},${r1(v)}v${bh}`; const k = r(); if (k < .3) q.add(tones[Math.floor(r() * tones.length)], rect(u + .5, v + .5, bw - 1, bh - 1)); } }
    return q.out({ opacity: .8 }) + path(j, { fill: 'none', stroke: joint, 'stroke-width': .9, opacity: .55 }); };
  /* pointed arch, springing at y + rise */
  const arch = (x, y, w, h, rise = w * .62) => `M${r1(x)},${r1(y + h)}V${r1(y + rise)}C${r1(x)},${r1(y + rise * .42)} ${r1(x + w * .24)},${r1(y + rise * .16)} ${r1(x + w / 2)},${r1(y)}C${r1(x + w * .76)},${r1(y + rise * .16)} ${r1(x + w)},${r1(y + rise * .42)} ${r1(x + w)},${r1(y + rise)}V${r1(y + h)}Z`;
  /* blocks of dressed stone down one side of an opening, long and short by turns */
  const quoins = (x, y0, y1, s, c, a = 9, b = 5.4, h = 13) => { let d = '', i = 0; for (let y = y0; y < y1 - 2; y += h, i++) d += rect(s > 0 ? x : x - (i % 2 ? a : b), y, i % 2 ? a : b, Math.min(h, y1 - y)); return p(d, c, .9); };

  /* ---- ground ---- */
  const blades = (x0, x1, y, h, seed, n) => { const r = rng(seed); let d = ''; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), v = y + r() * 3, k = h * (.6 + r() * .7), a = (r() - .5) * 5; d += `M${r1(x - 1.3)},${r1(v)}Q${r1(x + a * .3)},${r1(v - k * .6)} ${r1(x + a)},${r1(v - k)}Q${r1(x + a * .3 + 1)},${r1(v - k * .5)} ${r1(x + 1.3)},${r1(v)}Z`; } return d; };
  const cloud = (x, y, s, op = 1) => { const d = `M${x - 30 * s},${y}C${x - 40 * s},${y} ${x - 40 * s},${y - 13 * s} ${x - 28 * s},${y - 13 * s}C${x - 27 * s},${y - 24 * s} ${x - 11 * s},${y - 27 * s} ${x - 6 * s},${y - 19 * s}C${x + 1 * s},${y - 32 * s} ${x + 21 * s},${y - 28 * s} ${x + 21 * s},${y - 14 * s}C${x + 33 * s},${y - 17 * s} ${x + 38 * s},${y} ${x + 27 * s},${y}Z`.replace(/-?\d+\.\d+/g, v => r1(+v));
    return g(nl(d, '#ffffff') + within(d, nl(`M${r1(x - 40 * s)},${r1(y + 2)}V${r1(y - 5 * s)}Q${r1(x - 20 * s)},${r1(y - 9 * s)} ${r1(x - 4 * s)},${r1(y - 5 * s)}T${r1(x + 40 * s)},${r1(y - 7 * s)}V${r1(y + 2)}Z`, '#e4dff0', { opacity: .75 })), { opacity: op }); };
  const done = s => `<defs>${ctx.defsMarkup()}</defs>${s}`;
  return { ctx, I, lw, nl, p, l, pen, sh, cel, within, grad, rad, rect, pile, ivyLeaf, mapleLeaf, mapleVeins, oval, foliage, clump, clumpD, tufts, bricks, arch, quoins, blades, cloud, done };
}
