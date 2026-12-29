/* ===== scene_kit.js — what the painted backgrounds are made of (viewBox 0 0 400 500) =====
   The same hand as the shop (shop_scene.js): a thin warm line, flat colour, lilac shade multiplied on, one light from the
   upper left. Three depths: far things pale and without a line, the middle lined and detailed, a few things close by at
   the edges. The middle of the picture stays quiet and light: that is where the character stands.
   Many small things of one colour go into one path (leaves, bricks, grass), so a picture stays a few hundred elements. */
function sceneKit(P, o = {}) {
  // ink: null draws without lines (the shop after dark)
  const ctx = makeCtx(P), I = o.ink === null ? null : o.ink || '#6a483c', lw = o.lw || 1.3;
  const nl = (d, fill, x = {}) => path(d, { fill, ...x });
  const line = (w = lw) => I ? { stroke: I, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } : {};
  const p = (d, fill, w = lw, x = {}) => path(d, { fill, ...line(w), ...x });
  const l = (d, w = 1, op = .7, c = I) => c ? ln(d, c, w, { opacity: op, pen: false }) : '';
  const pen = (d, w = 1.4, op = .6, c = I) => c ? ln(d, c, w, { opacity: op }) : '';
  const sh = (d, depth = .1, x = {}) => path(d, shadowFill(depth, x));
  /* shade that stops at the edge of `d`, for things already drawn (a clipped group of shade alone would show as lilac) */
  const shIn = (d, e, depth = .1) => sh(e, depth, { 'clip-path': ctx.clip(d) });
  const within = (d, inner) => g(inner, { 'clip-path': ctx.clip(d) });
  /* a filled shape with everything of `inner` kept inside it and the line on top */
  const cel = (d, fill, inner = '', w = lw) => g(nl(d, fill) + inner, { 'clip-path': ctx.clip(d) }) + (w && I ? path(d, { fill: 'none', ...line(w) }) : '');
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

  /* ---- free shapes ---- */
  /* a gradient between two points of the picture */
  const lin = (k, x1, y1, x2, y2, q) => { ctx.def(k, `<linearGradient id="__ID__" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(q)}</linearGradient>`); return ctx.url(k); };
  /* a pool of light */
  const glow = (x, y, rx, ry, c, a = .8, mid = .4) => ell(x, y, rx, ry, { fill: rad(`gl${c.slice(1)}${Math.round(a * 100)}_${Math.round(mid * 100)}`, [[0, c, a], [.5, c, r2(a * mid)], [1, c, 0]]) });
  const curve = (pts, closed = true) => smooth(pts, closed);
  const ellPath = (x, y, rx, ry) => `M${r1(x - rx)},${r1(y)}a${r1(rx)},${r1(ry)} 0 1 0 ${r1(2 * rx)},0a${r1(rx)},${r1(ry)} 0 1 0 ${r1(-2 * rx)},0Z`;
  /* a line of hills, a shore, a snow bank: the curve through pts, closed along the bottom */
  const land = (pts, y = 502) => `${smooth(pts, false)}V${y}H${r1(pts[0][0])}Z`;
  /* evenly spaced points along the curve through pts; a trunk, a bough, a rope of changing thickness along it */
  const spine = (P, n = 20) => { const q = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); q.push({ x: f(0), y: f(1) }); }
    const e = P[P.length - 1]; q.push({ x: e[0], y: e[1] }); return resample(q, n); };
  const limb = (pts, w0, w1, n = 16) => tube(spine(pts, n), t => lerp(w0, w1, t), 'flat', 'round');
  /* a cord hanging between two points: its points, for whatever hangs on it */
  const sag = (x0, y0, x1, y1, drop, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(x0, x1, t), lerp(y0, y1, t) + drop * 4 * t * (1 - t)]; });
  const cord = (pts, c = I, w = 1.2) => path(smooth(pts, false), { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  /* a heaped cloud on a flat base (x, y: middle of the base): white top, lilac belly, no line */
  const heapD = (x, y, w, h, seed, n = 7) => { const r = rng(seed), q = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), e = !i || i === n; q.push([x + Math.cos(a) * w / 2 * (e ? 1 : .9 + r() * .1), e ? y : y - Math.pow(Math.sin(a), .8) * h * (.76 + r() * .3)]); }
    return `M${r1(q[0][0])},${r1(q[0][1])}` + q.slice(1).map((b, i) => { const c = r1(Math.hypot(b[0] - q[i][0], b[1] - q[i][1]) * .56); return `A${c},${c} 0 0 1 ${r1(b[0])},${r1(b[1])}`; }).join('') + 'Z'; };
  const heap = (x, y, w, h, seed, [hi, base, belly], op = 1, n = 7) => { const d = heapD(x, y, w, h, seed, n);
    return g(nl(d, base) + within(d, nl(heapD(x - w * .1, y - h * .16, w * .84, h * .9, seed + 1, n), hi) + nl(heapD(x + w * .2, y + h * .05, w * .66, h * .56, seed + 2, n - 2), base) + nl(heapD(x - w * .06, y + h * .12, w * 1.04, h * .4, seed + 3, n + 1), belly, { opacity: .85 })), op < 1 ? { opacity: op } : {}); };

  /* ---- wood ---- */
  /* boards side by side inside a rectangle, upright or (lying) across: a few tones, joints, grain and a knot here and there */
  const planks = (x, y, w, h, bw, tones, c, seed, o = {}) => { const r = rng(seed), q = pile(), lie = o.lie, W = lie ? h : w, L = lie ? w : h, R = (u, v, a, b) => lie ? rect(x + v, y + u, b, a) : rect(x + u, y + v, a, b), M = (u, v) => lie ? `${r1(x + v)},${r1(y + u)}` : `${r1(x + u)},${r1(y + v)}`; let j = '', gr = '';
    for (let u = 0, i = 0; u < W - .5; i++) { const b = Math.min(W - u, bw * (o.even ? 1 : .86 + r() * .28)); q.add(tones[Math.floor(r() * tones.length)], R(u, 0, b, L)); if (u) j += `M${M(u, 0)}L${M(u, L)}`;
      if (o.ends) { let v = r() * o.ends; while (v < L) { j += `M${M(u, v)}L${M(u + b, v)}`; v += o.ends * (.7 + r() * .6); } }
      const n = o.grain ?? 2; for (let k = 0; k < n; k++) { const a = u + b * (.2 + r() * .6), v = r() * L * .7, e = L * (.12 + r() * .22), t = (r() - .5) * b * .3; gr += `M${M(a, v)}Q${M(a + t, v + e / 2)} ${M(a, v + e)}`; }
      if (r() < (o.knots ?? .3)) { const a = u + b * .5, v = L * (.12 + r() * .76), k = b * .14; gr += `M${M(a - k * .8, v)}Q${M(a, v - k * 2.2)} ${M(a + k * .8, v)}Q${M(a, v + k * 2.2)} ${M(a - k * .8, v)}M${M(a - k * 2, v - k * 3)}Q${M(a - k * 1.4, v)} ${M(a - k * 2, v + k * 3)}`; }
      u += b; }
    return q.out() + path(j, { fill: 'none', stroke: c, 'stroke-width': o.w || 1.1, opacity: o.op ?? .75 }) + path(gr, { fill: 'none', stroke: c, 'stroke-width': .8, 'stroke-linecap': 'round', opacity: (o.op ?? .75) * .55 }); };
  /* a floor of boards running to the vanishing point */
  const deck = (vx, vy, y0, y1, bw, tones, c, seed, o = {}) => { const r = rng(seed), q = pile(), at = (x, y) => vx + (x - vx) * (y - vy) / (y0 - vy), P = (x, y) => `${r1(at(x, y))},${r1(y)}`; let j = '', gr = ''; const n = Math.ceil((vx + 20) / bw) + 1;
    for (let i = -n; i < n; i++) { const x = vx + i * bw; q.add(tones[Math.floor(r() * tones.length)], `M${P(x, y0)}L${P(x + bw, y0)}L${P(x + bw, y1)}L${P(x, y1)}Z`); j += `M${P(x, y0)}L${P(x, y1)}`;
      let y = y0 + r() * 40; while (y < y1) { j += `M${P(x, y)}L${P(x + bw, y)}`; y += (o.len || 46) * (.7 + r() * .8); }
      for (let k = 0; k < 2; k++) { const u = x + bw * (.2 + r() * .6), v = y0 + 6 + r() * (y1 - y0) * .7; gr += `M${P(u, v)}Q${P(u + bw * .1, v + 9)} ${P(u, v + 20)}`; } }
    return q.out() + path(j, { fill: 'none', stroke: c, 'stroke-width': 1.1, opacity: .7 }) + path(gr, { fill: 'none', stroke: c, 'stroke-width': .8, opacity: .35, 'stroke-linecap': 'round' }); };

  /* ---- flowers, firs, stones ---- */
  /* five notched petals (cherry, plum) in one path */
  const blossom = (x, y, s, a = 0, round = 0) => { let d = ''; for (let k = 0; k < 5; k++) { const c = Math.cos(a + k * 1.2566) * s, n = Math.sin(a + k * 1.2566) * s, q = (u, v) => `${r1(x + u * c - v * n)},${r1(y + u * n + v * c)}`; d += `${k ? 'L' : 'M'}${q(-.2, -.27)}Q${q(-.74, -.86)} ${round ? q(0, -1.06) : q(-.17, -1)}${round ? '' : `L${q(0, -.8)}L${q(.17, -1)}`}Q${q(.74, -.86)} ${q(.2, -.27)}`; } return d + 'Z'; };
  /* a feathered leaf (palm, fern): a rib that starts at angle `a` and bends, narrow leaflets on both sides that hang a little */
  const frond = (x, y, len, a, bend, n, [lit, dk], o = {}) => { const at = t => { const m = a + bend * t * .5; return [x + Math.cos(m) * len * t, y + Math.sin(m) * len * t, a + bend * t]; }, r = rng(Math.round(len + a * 50 + 90)), W = o.leaf || .36, F = o.fat || .13; let up = '', lo = '';
    for (let i = 1; i <= n; i++) { const t = .1 + i / n * .88, [u, v, b] = at(t), L = len * W * Math.pow(Math.sin(Math.PI * Math.min(1, t * .8 + .16)), .8) * (.86 + r() * .2); for (const k of [-1, 1]) { const c = b + k * lerp(1.12, .4, t), gx = Math.cos(c) * L, gy = Math.sin(c) * L + L * (o.hang ?? .26), e = Math.cos(b) * L * F, f = Math.sin(b) * L * F, d = `M${r1(u - e)},${r1(v - f)}Q${r1(u + gx * .46 + e)},${r1(v + gy * .3 + f)} ${r1(u + gx)},${r1(v + gy)}Q${r1(u + gx * .3 - e)},${r1(v + gy * .52 - f)} ${r1(u - e)},${r1(v - f)}Z`; if (k * Math.cos(b) < 0) up += d; else lo += d; } }
    const m = at(.5), e = at(1), q = { stroke: o.ink || '#3f6a4a', 'stroke-width': o.w || .8, 'stroke-linejoin': 'round' }; return nl(lo, dk, q) + nl(up, lit, q) + ln(`M${r1(x)},${r1(y)}Q${r1(2 * m[0] - (x + e[0]) / 2)},${r1(2 * m[1] - (y + e[1]) / 2)} ${r1(e[0])},${r1(e[1])}`, o.rib || '#cddc86', (o.w || .8) * 2.2, { pen: false }); };
  const dots = (pts, r) => pts.map(([x, y]) => disc(x, y, r)).join('');
  /* a fir: tiers of drooping boughs with ragged edges, the lower ones behind; snow: lies on every tier */
  const fir = (x, y, w, h, seed, [c, hi, dk], o = {}) => { const r = rng(seed), n = o.tiers || 5; let s = o.trunk ? cel(rect(x - w * .06, y - h * .1, w * .12, h * .12), o.trunk, sh(rect(x, y - h * .1, w * .1, h * .12), .14), o.w ?? lw) : '';
    for (let i = n - 1; i >= 0; i--) { const t0 = i / n, top = y - h * (1 - t0 * .8), W = w / 2 * (.3 + .7 * (i + 1) / n), low = y - h * (1 - (i + 1) / n * .8) + h * .06, m = 3 + Math.min(3, i), e = [];
      for (let k = 0; k <= m * 2; k++) { const u = k / (m * 2) * 2 - 1, out = k % 2 === 0; e.push([x + u * W * (out ? 1 : .96), low - Math.abs(u) * h * .035 + (out ? h * .03 * (1 + r() * .5) : -h * .02)]); }
      const up = i ? .16 : 0, d = `M${r1(x)},${r1(top)}Q${r1(x - W * (.34 + up))},${r1(lerp(top, low, .62))} ${e[0].map(r1)}` + e.slice(1).map((q, k) => `Q${r1((q[0] + e[k][0]) / 2)},${r1((q[1] + e[k][1]) / 2 + (k % 2 ? 1.6 : 2.4))} ${q.map(r1)}`).join('') + `Q${r1(x + W * (.34 + up))},${r1(lerp(top, low, .62))} ${r1(x)},${r1(top)}Z`;
      let nd = ''; for (let k = 0; k < 6 + i * 2; k++) { const u = (r() * 1.6 - .9) * (.4 + r() * .5), v = lerp(top, low, .35 + r() * .5), L = h * .022; nd += `M${r1(x + u * W)},${r1(v)}q${r1(u * L * 2)},${r1(L * .6)} ${r1(u * L * 3)},${r1(L * 1.7)}`; }
      let sn = ''; if (o.snow) { const a = lerp(top, low, .1), k = W * .92; sn = nl(`M${r1(x)},${r1(top - 2)}Q${r1(x - W * (.34 + up))},${r1(lerp(top, low, .6) - 1)} ${r1(x - k)},${r1(low - h * .034)}Q${r1(x - k * .84)},${r1(low - h * .075)} ${r1(x - k * .66)},${r1(low - h * .03)}Q${r1(x - k * .5)},${r1(low - h * .11)} ${r1(x - k * .26)},${r1(low - h * .062)}Q${r1(x - k * .06)},${r1(low - h * .13)} ${r1(x + k * .2)},${r1(low - h * .07)}Q${r1(x + k * .4)},${r1(low - h * .1)} ${r1(x + k * .56)},${r1(low - h * .04)}Q${r1(x + k * .78)},${r1(low - h * .07)} ${r1(x + k)},${r1(low - h * .034)}Q${r1(x + W * (.34 + up))},${r1(lerp(top, low, .6) - 1)} ${r1(x)},${r1(top - 2)}Z`, o.snow); }
      s += cel(d, c, (i ? sh(`M${r1(x - W)},${r1(top)}H${r1(x + W)}V${r1(top + h * .8 / n + h * .055)}Q${r1(x)},${r1(top + h * .8 / n + h * .09)} ${r1(x - W)},${r1(top + h * .8 / n + h * .055)}Z`, .13) : '') + (o.snow ? '' : nl(`M${r1(x)},${r1(top)}Q${r1(x - W * .4)},${r1(lerp(top, low, .6))} ${r1(x - W)},${r1(low)}L${r1(x - W * .5)},${r1(low)}Q${r1(x - W * .16)},${r1(lerp(top, low, .7))} ${r1(x)},${r1(top)}Z`, hi, { opacity: .55 })) + path(nd, { fill: 'none', stroke: dk, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .55 }) + sn + sh(`M${r1(x + W * .06)},${r1(top)}Q${r1(x + W * .3)},${r1(lerp(top, low, .6))} ${r1(x + W * .5)},${r1(low + h * .05)}H${r1(x + W * 1.1)}V${r1(top)}Z`, .12), o.w ?? lw); }
    return s; };
  /* paving in perspective: rows of slabs between a left and a right edge (functions of y) */
  const paving = (y0, y1, left, right, seed, tones, joint, o = {}) => { const r = rng(seed), q = pile(); let j = '', y = y0, h = o.h || 9, i = 0;
    while (y < y1) { const y2 = Math.min(y1, y + h), n = o.n || 4, cut = [0]; for (let k = 1; k < n; k++) cut.push((k + (i % 2 ? .5 : 0) + (r() - .5) * (o.wild ?? .3)) / n); cut.push(1); j += `M${r1(left(y))},${r1(y)}H${r1(right(y))}`;
      for (let k = 0; k < n; k++) { const a = cut[k], b = cut[k + 1], X = (u, v) => r1(lerp(left(v), right(v), u)); q.add(tones[Math.floor(r() * tones.length)], `M${X(a, y)},${r1(y)}L${X(b, y)},${r1(y)}L${X(b, y2)},${r1(y2)}L${X(a, y2)},${r1(y2)}Z`); if (k) j += `M${X(a, y)},${r1(y)}L${X(a, y2)},${r1(y2)}`; }
      y += h; h *= o.grow || 1.2; i++; }
    return q.out() + path(j, { fill: 'none', stroke: joint, 'stroke-width': o.w || 1.2, opacity: .85 }) + (o.lit ? path(j, { fill: 'none', stroke: o.lit, 'stroke-width': .8, opacity: .7, transform: 'translate(.9,1)' }) : ''); };
  /* a loose stone: flat on the ground, light on top */
  const rock = (x, y, w, h, seed, [c, hi], ww = 1.1) => { const r = rng(seed), q = []; for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; q.push([x + Math.cos(a) * w / 2 * (.9 + r() * .14), y + Math.sin(a) * h * (.86 + r() * .2)]); } const d = curve([...q, [x + w * .34, y + h * .1], [x - w * .32, y + h * .1]]);
    return cel(d, c, nl(curve([[x - w * .5, y - h * .4], [x - w * .2, y - h * 1.2], [x + w * .3, y - h * 1.1], [x + w * .12, y - h * .66], [x - w * .24, y - h * .5]]), hi, { opacity: .8 }) + sh(curve([[x + w * .1, y + h * .2], [x + w * .24, y - h * .5], [x + w * .6, y - h], [x + w * .6, y + h * .2]]), .13), ww); };
  /* moving things (o: live) are drawn as a layer of their own, so the still picture under them never has to be painted again */
  const done = (still, live = '') => ({ still: `<defs>${ctx.defsMarkup()}</defs>${still}`, live, liveDefs: `<defs>${ctx.defsMarkup(live)}</defs>` });
  return { ctx, I, lw, nl, p, l, pen, sh, shIn, cel, within, grad, rad, lin, glow, rect, pile, place, curve, ellPath, land, spine, limb, sag, cord, heap, heapD, planks, deck, ivyLeaf, mapleLeaf, mapleVeins, oval, blossom, frond, dots, foliage, clump, clumpD, tufts, fir, rock, paving, bricks, arch, quoins, blades, cloud, done };
}
