/* ---- util.js ---- */
/* ===== util.js — geometry, color and SVG helpers (pure, no DOM) ===== */
const CX = 200;
const r1 = n => Math.round(n * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- color ---------- */
function hex2rgb(h) {
  h = String(h).replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgb2hex(r, g, b) {
  return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
const toHsl = hex => rgb2hsl(...hex2rgb(hex));
const fromHsl = (h, s, l) => rgb2hex(...hsl2rgb(h, clamp(s, 0, 1), clamp(l, 0, 1)));
/* change lightness while keeping chroma (avoids pale colors turning neon when darkened) */
function withL(hex, l2, hueShift = 0, satMul = 1) {
  const [h, s, l] = toHsl(hex);
  const c = s * (1 - Math.abs(2 * l - 1)) * satMul;
  l2 = clamp(l2, 0, 1);
  const den = 1 - Math.abs(2 * l2 - 1);
  return fromHsl(h + hueShift, den > 0.001 ? clamp(c / den, 0, 1) : 0, l2);
}
function lighten(hex, a) { const l = toHsl(hex)[2]; return withL(hex, l + (1 - l) * a); }
function darken(hex, a) { const l = toHsl(hex)[2]; return withL(hex, l * (1 - a)); }
function mix(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/* a colour multiplied by another (正片叠底) */
function multiplyHex(a, b) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0] * B[0] / 255, A[1] * B[1] / 255, A[2] * B[2] / 255); }
function hueToward(h, target, k) { const dh = ((target - h + 540) % 360) - 180; return h + dh * k; }
/* the ink a colour is outlined with: its own hue, nearly black, the way the reference does it (navy: blue-black, tan:
   olive brown, orange and red fur: maroon). White and cream have no hue to speak of: they get the maroon of the fur */
const INK_LINE = '#3b1a1f', LINES = new Map();
function lineOf(hex) {
  let r = LINES.get(hex); if (r) return r;
  const [h, s, l] = toHsl(hex), chroma = s * (1 - Math.abs(2 * l - 1));
  const hue = h < 32 ? h * .4 : h < 48 ? h - 4 : h > 300 ? hueToward(h, 350, .4) : h;
  const own = fromHsl(hue, clamp(.4 + chroma, .4, .74), .095 + .075 * l);
  r = mix(own, l > .5 ? '#35110c' : '#17131f', clamp((.16 - chroma) / .12, 0, 1) * .85);
  if (LINES.size > 3000) LINES.clear(); LINES.set(hex, r);
  return r;
}
/* soft shadow tone: darker, and the deeper it is the more it leans towards violet (a faint one keeps its colour) */
function shadeOf(hex, k = 0.18) {
  const [h, , l] = toHsl(hex), v = clamp(k / 0.18, 0, 1);
  return withL(hex, l * (1 - k), hueToward(h, 280, 0.1 * v) - h, 1 + 0.08 * v);
}
const isLight = hex => toHsl(hex)[2] > 0.62;

/* ---------- points & paths ---------- */
const pt = a => Array.isArray(a) ? { x: a[0], y: a[1], c: !!a[2] } : a;
const mirX = x => 2 * CX - x;
const mirPt = p => ({ x: mirX(p.x), y: p.y, c: p.c });
function same(a, b) { return Math.abs(a.x - b.x) < 0.05 && Math.abs(a.y - b.y) < 0.05; }

/* Mirror a right-half contour (top -> right side -> bottom) into a full loop */
function sym(right) {
  const R = right.map(pt);
  const L = R.slice().reverse().map(mirPt);
  const out = R.slice();
  for (const q of L) if (!same(q, out[out.length - 1])) out.push(q);
  if (out.length > 2 && same(out[0], out[out.length - 1])) out.pop();
  return out;
}
/* Catmull-Rom -> cubic Bezier. Points flagged c=true are sharp corners. */
function smooth(points, closed = true, t = 1) {
  const P = points.map(pt), n = P.length;
  if (n < 2) return '';
  const get = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  let d = `M${r1(P[0].x)},${r1(P[0].y)}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p1 = get(i), p2 = get(i + 1);
    const a = (p1.c || (!closed && i === 0)) ? p1 : get(i - 1);
    const b = (p2.c || (!closed && i + 1 === n - 1)) ? p2 : get(i + 2);
    const c1x = p1.x + (p2.x - a.x) / 6 * t, c1y = p1.y + (p2.y - a.y) / 6 * t;
    const c2x = p2.x - (b.x - p1.x) / 6 * t, c2y = p2.y - (b.y - p1.y) / 6 * t;
    d += `C${r1(c1x)},${r1(c1y)} ${r1(c2x)},${r1(c2y)} ${r1(p2.x)},${r1(p2.y)}`;
  }
  return closed ? d + 'Z' : d;
}
/* a closed curve through many close points (an arm, a sleeve), written with as few cubics as stay within tol of them */
function fitted(points, tol = .1) {
  const P = points.map(pt).filter((p, i, A) => !i || p.c || Math.abs(p.x - A[i - 1].x) + Math.abs(p.y - A[i - 1].y) > .05), n = P.length, at = i => P[(i % n + n) % n];
  if (n < 6) return smooth(points);
  const s0 = Math.max(0, P.findIndex(p => p.c)), dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  // direction of travel at a point; at a corner as it is left (d > 0) or reached
  const tan = (i, d) => { const p = at(i), a = p.c && d > 0 ? p : at(i - 1), b = p.c && d < 0 ? p : at(i + 1), l = dist(a, b) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
  const piece = (i, j) => {
    const p = at(i), q = at(j), s = [0]; for (let k = i + 1; k <= j; k++) s.push(s[s.length - 1] + dist(at(k - 1), at(k)));
    const L = s[s.length - 1], h = L / 3, u = tan(i, 1), v = tan(j, -1), c = [p.x + u[0] * h, p.y + u[1] * h, q.x - v[0] * h, q.y - v[1] * h]; let err = 0;
    for (let k = 1; k < s.length - 1; k++) { const t = s[k] / L, m = 1 - t, a = m * m * m, b = 3 * m * m * t, e = 3 * m * t * t, f = t * t * t, g = at(i + k);
      const dx = m * m * (c[0] - p.x) + 2 * m * t * (c[2] - c[0]) + t * t * (q.x - c[2]), dy = m * m * (c[1] - p.y) + 2 * m * t * (c[3] - c[1]) + t * t * (q.y - c[3]), l = Math.hypot(dx, dy) || 1;
      err = Math.max(err, Math.abs((a * p.x + b * c[0] + e * c[2] + f * q.x - g.x) * dy - (a * p.y + b * c[1] + e * c[3] + f * q.y - g.y) * dx) / l); }
    return { c, err };
  };
  let d = `M${r1(at(s0).x)},${r1(at(s0).y)}`;
  for (let i = s0; i < s0 + n;) {
    let j = i + 1, best = piece(i, j); while (j < s0 + n && !at(j).c) { const more = piece(i, j + 1); if (more.err > tol) break; best = more; j++; }
    const q = at(j); d += `C${best.c.slice(0, 2).map(r1)} ${best.c.slice(2).map(r1)} ${r1(q.x)},${r1(q.y)}`; i = j;
  }
  return d + 'Z';
}
const S = (right, t) => smooth(sym(right), true, t);         // symmetric closed shape
const poly = pts => 'M' + pts.map(p => { p = pt(p); return r1(p.x) + ',' + r1(p.y); }).join('L');
/* mirror / rotate a list of points */
const mirAll = pts => pts.map(p => mirPt(pt(p)));
function rot(pts, ang, ox = 0, oy = 0) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return pts.map(p => { p = pt(p); const x = p.x - ox, y = p.y - oy; return { x: ox + x * c - y * s, y: oy + x * s + y * c, c: p.c }; });
}

/* ---------- spine sampling (for limbs, tails, hair strands) ---------- */
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
           y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y };
}
/* sample a polyline with rounded joints into evenly spaced points */
function samplePolyline(pts, step = 7, round = 14) {
  const P = pts.map(pt);
  let path = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i];
    if (i < P.length - 1) {
      const c = P[i + 1];
      const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y);
      const r = Math.min(round, l1 / 3, l2 / 3);
      const pA = { x: b.x - (b.x - a.x) / l1 * r, y: b.y - (b.y - a.y) / l1 * r };
      const pB = { x: b.x + (c.x - b.x) / l2 * r, y: b.y + (c.y - b.y) / l2 * r };
      path.push(pA);
      for (let k = 1; k < 6; k++) {
        const t = k / 6, u = 1 - t;
        path.push({ x: u * u * pA.x + 2 * u * t * b.x + t * t * pB.x, y: u * u * pA.y + 2 * u * t * b.y + t * t * pB.y });
      }
      path.push(pB);
    } else path.push(b);
  }
  // resample by arc length
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const L = cum[cum.length - 1];
  const n = Math.max(2, Math.ceil(L / step));
  const out = [];
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const s = L * k / n;
    while (j < cum.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
    out.push({ x: lerp(path[j - 1].x, path[j].x, t), y: lerp(path[j - 1].y, path[j].y, t), s });
  }
  out.L = L;
  return out;
}
function sampleBezier(p0, p1, p2, p3, n = 24) {
  const raw = [];
  for (let i = 0; i <= 80; i++) raw.push(bez(pt(p0), pt(p1), pt(p2), pt(p3), i / 80));
  return resample(raw, n);
}
function resample(raw, n) {
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
  const L = cum[cum.length - 1], out = [];
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const s = L * k / n;
    while (j < cum.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
    out.push({ x: lerp(raw[j - 1].x, raw[j].x, t), y: lerp(raw[j - 1].y, raw[j].y, t), s });
  }
  out.L = L;
  return out;
}
/* normals for a sampled spine */
function normals(sp) {
  return sp.map((p, i) => {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l, tx: dx / l, ty: dy / l };
  });
}
/* segment intersection (proper crossing only) */
function segX(a, b, c, d) {
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6 ? { x: a.x + t * rx, y: a.y + t * ry } : null;
}
/* cut the little loops an offset curve makes on the inside of a tight bend; the crossing becomes a sharp crease */
function deloop(P, win = 40) {
  const out = P.slice();
  for (let i = 0; i < out.length - 3; i++) {
    for (let j = Math.min(out.length - 2, i + win); j > i + 1; j--) {
      const X = segX(out[i], out[i + 1], out[j], out[j + 1]);
      if (X) { out.splice(i + 1, j - i, { x: X.x, y: X.y, c: true }); break; }
    }
  }
  return out;
}
/* Thick tube around a sampled spine. width(t) gives half-width for t in [0,1].
   caps: 'round' | 'flat'. fuzz(i,t) -> [addLeft, addRight] makes fluffy spikes (marked as corners). */
function tubePts(sp, width, capStart = 'round', capEnd = 'round', fuzz = null) {
  const N = normals(sp), n = sp.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const w = width(t);
    let fl = 0, fr = 0;
    if (fuzz) { const f = fuzz(i, t); fl = f[0]; fr = f[1]; }
    left.push({ x: sp[i].x + N[i].x * (w + fl), y: sp[i].y + N[i].y * (w + fl), c: fl > 0 });
    right.push({ x: sp[i].x - N[i].x * (w + fr), y: sp[i].y - N[i].y * (w + fr), c: fr > 0 });
  }
  const cap = (p, nn, w, dir) => {
    const out = [];
    for (let k = 1; k < 6; k++) {
      const a = Math.PI * k / 6, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ x: p.x + nn.x * w * ca + nn.tx * dir * w * sa, y: p.y + nn.y * w * ca + nn.ty * dir * w * sa });
    }
    return out;
  };
  if (capStart === 'flat') { left[0].c = true; right[0].c = true; }
  if (capEnd === 'flat') { left[n - 1].c = true; right[n - 1].c = true; }
  const L2 = deloop(left), R2 = deloop(right);
  left.length = 0; left.push(...L2); right.length = 0; right.push(...R2);
  const endCap = capEnd === 'round' ? cap(sp[n - 1], N[n - 1], width(1), 1) : [];
  const nn = N[0];
  const startCap = capStart === 'round' ? cap(sp[0], { x: -nn.x, y: -nn.y, tx: nn.tx, ty: nn.ty }, width(0), -1) : [];
  return { body: [...left, ...endCap, ...right.slice().reverse()], start: startCap };
}
function tube(sp, width, capStart = 'round', capEnd = 'round', fuzz = null) {
  const t = tubePts(sp, width, capStart, capEnd, fuzz);
  return smooth([...t.body, ...t.start], true);
}
/* open outline of a tube (no line across the flat start) */
function tubeOpen(sp, width, capEnd = 'round') {
  return smooth(tubePts(sp, width, 'flat', capEnd).body, false);
}


/* 2-bone IK. bend: +1 / -1 picks elbow side. Returns elbow & (clamped) wrist */
function ik(S0, T, L1, L2, bend) {
  const dx = T.x - S0.x, dy = T.y - S0.y;
  let d = Math.hypot(dx, dy);
  d = clamp(d, Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);
  const a = Math.atan2(dy, dx);
  const A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const ang = a + bend * A;
  return { E: { x: S0.x + Math.cos(ang) * L1, y: S0.y + Math.sin(ang) * L1 }, W: { x: S0.x + Math.cos(a) * d, y: S0.y + Math.sin(a) * d } };
}
/* sub-polyline from start up to arc length s */
function cutPolyline(pts, s) {
  const out = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    if (acc + l >= s) { const t = (s - acc) / l; out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }); return out; }
    acc += l; out.push(b);
  }
  return out;
}
const plen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return L; };

/* ---------- SVG snippets ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const attrs = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => `${k}="${v}"`).join(' ');
const path = (d, o = {}) => `<path d="${d}" ${attrs(o)}/>`;
const circ = (x, y, r, o = {}) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" ${attrs(o)}/>`;
const ell = (x, y, rx, ry, o = {}) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" ${attrs(o)}/>`;
const g = (inner, o = {}) => `<g ${attrs(o)}>${inner}</g>`;
/* a small picture (a card in the wardrobe) leaves out what cannot be seen at its size: light along edges, the thickening
   of the ink, thread. Set by renderCharacter while it draws one (opts.lite) */
let LITE = false;
/* line-art stroke. Fine lines (folds, seams, creases) are drawn with a pen that runs out thin at both ends */
const ln = (d, col, w = 2, o = {}) => {
  const { pen, ...at } = o;
  if (!LITE && (pen || w <= 1.95) && !o['stroke-dasharray'] && pen !== false && (d.match(/M/gi) || []).length <= 12) { const p = penStroke(d, w * 1.12); if (p) return path(p, { fill: col, ...at }); }
  return evenLine(d, col, w, at);
};
const evenLine = (d, col, w, o) => path(d, { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
/* stitch line (dashed) */
const stitch = (d, col, w = 1.4, o = {}) => LITE ? '' : path(d, { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-dasharray': '3.2 2.6', 'stroke-linecap': 'round', ...o });

/* deterministic pseudo random (for sparkles etc.) */
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

/* ---- ink.js ---- */
/* ===== ink.js — drawing like a pen instead of a plotter =====
   A path becomes points with tangents once; out of those come strokes that swell and run out thin, and the light that
   catches the edges of a piece of cloth. All of it is plain filled paths, no masks or filters, so it is cheap to paint. */
const r2 = n => Math.round(n * 100) / 100;

/* a closed polygon in as few characters as possible: from its first point on in small steps, in hundredths */
function polyD(P) {
  const h = v => { const a = Math.abs(v), i = Math.floor(a / 100), f = a % 100; return (v < 0 ? '-' : '') + (i || !f ? i : '') + (f ? '.' + (f < 10 ? '0' + f : f % 10 ? f : f / 10) : ''); };
  let x = Math.round(P[0][0] * 100), y = Math.round(P[0][1] * 100), d = 'M' + h(x) + (y < 0 ? '' : ' ') + h(y) + 'l', first = true;
  for (let i = 1; i < P.length; i++) { const X = Math.round(P[i][0] * 100), Y = Math.round(P[i][1] * 100), a = X - x, b = Y - y; if (!a && !b) continue; d += (first || a < 0 ? '' : ' ') + h(a) + (b < 0 ? '' : ' ') + h(b); x = X; y = Y; first = false; }
  return d + 'z';
}
/* results of the two functions below: most of a picture stays as it is from one drawing to the next */
const INKED = new Map(), remember = (k, v) => { if (INKED.size > 5000) INKED.clear(); INKED.set(k, v); return v; };

/* path data as absolute cubic segments: [{ closed, segs: [[x0,y0, x1,y1, x2,y2, x3,y3, straight], …] }] */
const CUBICS = new Map();
function pathCubics(d) {
  const hit = CUBICS.get(d); if (hit) return hit;
  const out = []; let sub = null, x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, prev = '';
  const need = () => { if (!sub) { sub = { closed: false, segs: [] }; out.push(sub); sx = x; sy = y; } return sub; };
  const line = (X, Y) => { if (Math.abs(X - x) + Math.abs(Y - y) > .02) need().segs.push([x, y, lerp(x, X, 1 / 3), lerp(y, Y, 1 / 3), lerp(x, X, 2 / 3), lerp(y, Y, 2 / 3), X, Y, 1]); x = X; y = Y; };
  const cubic = (a, b, c, e, X, Y) => { need().segs.push([x, y, a, b, c, e, X, Y, 0]); x = X; y = Y; };
  for (const m of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = m[1].toUpperCase(), rel = m[1] !== C, v = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number);
    if (C === 'Z') { if (sub) { line(sx, sy); sub.closed = true; } sub = null; prev = C; continue; }
    const n = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7 }[C]; if (!n) continue;
    for (let i = 0; i + n <= v.length; i += n) {
      const ox = rel ? x : 0, oy = rel ? y : 0, q = v.slice(i, i + n);
      if (C === 'M' && i === 0) { x = ox + q[0]; y = oy + q[1]; sub = null; need(); }
      else if (C === 'M' || C === 'L') line(ox + q[0], oy + q[1]);
      else if (C === 'H') line(ox + q[0], y);
      else if (C === 'V') line(x, oy + q[0]);
      else if (C === 'C') { cx = ox + q[2]; cy = oy + q[3]; cubic(ox + q[0], oy + q[1], cx, cy, ox + q[4], oy + q[5]); }
      else if (C === 'S') { const a = prev === 'C' || prev === 'S' ? 2 * x - cx : x, b = prev === 'C' || prev === 'S' ? 2 * y - cy : y; cx = ox + q[0]; cy = oy + q[1]; cubic(a, b, cx, cy, ox + q[2], oy + q[3]); }
      else if (C === 'Q' || C === 'T') {
        if (C === 'Q') { cx = ox + q[0]; cy = oy + q[1]; } else if (prev === 'Q' || prev === 'T') { cx = 2 * x - cx; cy = 2 * y - cy; } else { cx = x; cy = y; }
        const X = ox + q[n - 2], Y = oy + q[n - 1];
        cubic(lerp(x, cx, 2 / 3), lerp(y, cy, 2 / 3), lerp(X, cx, 2 / 3), lerp(Y, cy, 2 / 3), X, Y);
      } else if (C === 'A') arcCubics(x, y, q[0], q[1], q[2], q[3], q[4], ox + q[5], oy + q[6]).forEach(s => cubic(...s));
      prev = C;
    }
  }
  if (CUBICS.size > 6000) CUBICS.clear();
  CUBICS.set(d, out);
  return out;
}
/* an elliptical arc as cubics (control points and ends) */
function arcCubics(x1, y1, rx, ry, rot, large, sweep, x2, y2) {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || (x1 === x2 && y1 === y2)) return [];
  const p = rot * Math.PI / 180, co = Math.cos(p), si = Math.sin(p), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = co * dx + si * dy, yp = -si * dx + co * dy;
  const l = xp * xp / (rx * rx) + yp * yp / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp))) * (!!large === !!sweep ? -1 : 1);
  const cxp = k * rx * yp / ry, cyp = -k * ry * xp / rx, cx = co * cxp - si * cyp + (x1 + x2) / 2, cy = si * cxp + co * cyp + (y1 + y2) / 2;
  const a0 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx); let da = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - a0;
  if (sweep && da < 0) da += 2 * Math.PI; if (!sweep && da > 0) da -= 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-6)), st = da / n, t = 4 / 3 * Math.tan(st / 4), out = [];
  const pt2 = (c, s) => [cx + co * rx * c - si * ry * s, cy + si * rx * c + co * ry * s];
  for (let i = 0; i < n; i++) {
    const a = a0 + i * st, b = a + st, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    out.push([...pt2(ca - t * sa, sa + t * ca), ...pt2(cb + t * sb, sb - t * cb), ...pt2(cb, sb)]);
  }
  return out;
}
/* one subpath as smooth runs between its corners: [[{x, y, tx, ty, s}, …], …], finer where it bends */
function pathRuns(sub, maxStep = 16) {
  const dir = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay); return l > .01 ? [(bx - ax) / l, (by - ay) / l] : null; };
  const runs = []; let run = null, last = null;
  for (const q of sub.segs) {
    const d0 = dir(q[0], q[1], q[2], q[3]) || dir(q[0], q[1], q[4], q[5]) || dir(q[0], q[1], q[6], q[7]), d1 = dir(q[4], q[5], q[6], q[7]) || dir(q[2], q[3], q[6], q[7]) || d0;
    if (!d0) continue;
    if (!run || last[0] * d0[0] + last[1] * d0[1] < .87) { run = [{ x: q[0], y: q[1], tx: d0[0], ty: d0[1] }]; runs.push(run); }
    const len = Math.hypot(q[2] - q[0], q[3] - q[1]) + Math.hypot(q[4] - q[2], q[5] - q[3]) + Math.hypot(q[6] - q[4], q[7] - q[5]);
    const mid = dir(q[2], q[3], q[4], q[5]) || d0, ang = (a, b) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1));
    const n = Math.max(1, Math.ceil(len / maxStep), q[8] ? 1 : Math.ceil((ang(d0, mid) + ang(mid, d1)) / .2));
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
      const X = a * q[0] + b * q[2] + c * q[4] + e * q[6], Y = a * q[1] + b * q[3] + c * q[5] + e * q[7];
      let tx = u * u * (q[2] - q[0]) + 2 * u * t * (q[4] - q[2]) + t * t * (q[6] - q[4]), ty = u * u * (q[3] - q[1]) + 2 * u * t * (q[5] - q[3]) + t * t * (q[7] - q[5]);
      const l = Math.hypot(tx, ty); if (i === n || l < .01) { tx = d1[0]; ty = d1[1]; } else { tx /= l; ty /= l; }
      run.push({ x: X, y: Y, tx, ty });
    }
    last = d1;
  }
  for (const r of runs) { r[0].s = 0; for (let i = 1; i < r.length; i++) r[i].s = r[i - 1].s + Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); }
  return runs;
}

/* ---------- pen strokes ----------
   An open line drawn with a pen: full in the middle and running out thin. a, b: how far the thin ends reach (0: blunt).
   Closed shapes come back as null (they keep an even stroke). */
function penStroke(d, w, o = {}) {
  const key = d + '|' + w + '|' + (o.a ?? '') + '|' + (o.b ?? '') + '|' + (o.tip ?? ''), hit = INKED.get(key); if (hit !== undefined) return hit;
  let out = '';
  for (const sub of pathCubics(d)) {
    if (!sub.segs.length) continue;
    if (sub.closed) return remember(key, null);
    const pts = [].concat(...pathRuns(sub, 5).map((r, i) => { const b = i ? 1 : 0; return r.slice(b ? 0 : 0); }));
    let L = 0; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].at = L; } pts[0].at = 0;
    if (L < .5) continue;
    const a = o.a ?? Math.min(16, L * .42), b = o.b ?? Math.min(16, L * .42), tip = o.tip ?? .22;
    const wide = s => w / 2 * Math.min(1, a ? tip + (1 - tip) * Math.sqrt(clamp(s / a, 0, 1)) : 1, b ? tip + (1 - tip) * Math.sqrt(clamp((L - s) / b, 0, 1)) : 1);
    const l = [], r = [];
    for (const p of pts) { const h = wide(p.at); l.push([p.x + p.ty * h, p.y - p.tx * h]); r.push([p.x - p.ty * h, p.y + p.tx * h]); }
    out += polyD(l.concat(r.reverse()));
  }
  return remember(key, out);
}

/* ---------- light along the edges ----------
   Cloth has a thickness, and its edge catches the light: a thin paler line just inside the contour, broadest where the
   edge faces the light from the upper left. all: how much of it goes right round (collars, flaps, cuffs, lapels). */
const LIGHT = [-.53, -.85];
function litOf(hex) {
  const l = toHsl(hex)[2], k = lerp(.2, .46, clamp((l - .2) / .4, 0, 1));
  return withL(hex, l + (1 - l) * k);
}
function edgeLight(d, col, o = {}) {
  if (LITE) return '';
  const l = toHsl(col)[2]; if (l > .955) return '';
  const h = o.h ?? 1, all = o.all ?? 0, i0 = (o.sw ?? 2.6) / 2 - .2, key = d + '|' + h + '|' + all + '|' + i0, hit = INKED.get(key), paintIt = q => q ? path(q, Object.assign({ fill: o.col || litOf(col), opacity: o.op ?? .85 }, o.attrs || {})) : '';
  if (hit !== undefined) return paintIt(hit);
  let out = '';
  for (const sub of pathCubics(d)) {
    if (!sub.closed || sub.segs.length < 2) continue;
    const runs = pathRuns(sub, 22), P = [].concat(...runs);
    let area = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a.x * b.y - b.x * a.y; x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); }
    if (Math.min(x1 - x0, y1 - y0) < 7) continue;
    const sg = area > 0 ? 1 : -1, nOf = p => [p.ty * sg, -p.tx * sg];   // outward
    // how far the light reaches in at an edge facing n
    const depth = n => { const f = n[0] * LIGHT[0] + n[1] * LIGHT[1], t = clamp((f - .05) / .7, 0, 1); return h * (all + (1 - all) * t * t * (3 - 2 * t)); };
    runs.forEach((r, ri) => {
      const before = runs[(ri + runs.length - 1) % runs.length], after = runs[(ri + 1) % runs.length];
      const L = r[r.length - 1].s, one = runs.length === 1;
      // where the run meets the next one at a corner that sticks out, the strips are mitred and stop short of each other
      const miter = (n, m, e) => { const c = n[0] * m[0] + n[1] * m[1], k = 1 / Math.max(.3, 1 + c); return [(n[0] + m[0]) * k * e, (n[1] + m[1]) * k * e]; };
      const end = (p, q, last) => { const n = nOf(p), m = nOf(q), turn = (last ? p.tx * q.ty - p.ty * q.tx : q.tx * p.ty - q.ty * p.tx) * sg; return { n, m, out: turn > 0, t: Math.tan(Math.acos(clamp(n[0] * m[0] + n[1] * m[1], -1, 1)) / 2) }; };
      const A = one ? null : end(r[0], before[before.length - 1], false), B = one ? null : end(r[r.length - 1], after[0], true);
      let lo = [], hi = [], was = null;
      const flush = () => { if (lo.length > 1) out += polyD(lo.concat(hi.reverse())); lo = []; hi = []; };
      r.forEach((p, i) => {
        const n = nOf(p), k = depth(n), e = i0 + k;
        if (k < .12) { if (lo.length) { lo.push([p.x - n[0] * i0, p.y - n[1] * i0]); hi.push([p.x - n[0] * (i0 + .05), p.y - n[1] * (i0 + .05)]); } flush(); return; }
        const first = i === 0, last = i === r.length - 1;
        if (!first && !last && ((A && A.out && p.s < e * A.t) || (B && B.out && L - p.s < e * B.t))) return;
        const M = first && A && A.out ? miter(A.n, A.m, 1) : last && B && B.out ? miter(B.n, B.m, 1) : n;
        // round a corner tighter than the strip is wide its inner side would run backwards: leave those points out
        const hx = p.x - M[0] * e, hy = p.y - M[1] * e;
        if (hi.length && !last) { if ((hx - was[0]) * p.tx + (hy - was[1]) * p.ty < .05) return; }
        was = [hx, hy];
        lo.push([p.x - M[0] * i0, p.y - M[1] * i0]); hi.push([p.x - M[0] * e, p.y - M[1] * e]);
      });
      flush();
    });
  }
  return paintIt(remember(key, out));
}

/* ---- defs.js ---- */
/* ===== defs.js — render context, paint helper, fabric patterns ===== */
function makeCtx(id) {
  const defs = new Map(), shapes = new Map(), clips = new Map();
  let uid = 0;
  const ctx = {
    id,
    def(key, markup) { if (!defs.has(key)) defs.set(key, markup.replace(/__ID__/g, `${id}-${key}`)); return `${id}-${key}`; },
    url(key) { return `url(#${id}-${key})`; },
    next(p = 'u') { return `${id}-${p}${++uid}`; },
    /* all definitions, or only those the drawing `s` makes use of */
    defsMarkup(s) {
      if (s === undefined) return [...defs.values()].join('');
      const by = new Map([...defs].map(([k, m]) => [k.startsWith(id + '-') ? k : `${id}-${k}`, m])), out = new Map();
      const look = q => { for (const [, r] of q.matchAll(/#([\w-]+)["')]/g)) if (by.has(r) && !out.has(r)) { out.set(r, by.get(r)); look(by.get(r)); } };
      look(s); return [...out.values()].join('');
    },
    /* register a path in defs and return its id, so it can be reused by <use>: the same path is kept once */
    shape(d) { let k = shapes.get(d); if (!k) { k = ctx.next('s'); shapes.set(d, k); defs.set(k, `<path id="${k}" d="${d}"/>`); } return k; },
    clip(d) { return ctx.clipUse(ctx.shape(d)); },
    /* union of several paths as one clip region */
    clipAll(ds) { const k = ctx.next('c'); defs.set(k, `<clipPath id="${k}">${ds.map(d => `<use href="#${ctx.shape(d)}"/>`).join('')}</clipPath>`); return `url(#${k})`; },
    clipUse(sid) { let k = clips.get(sid); if (!k) { k = ctx.next('c'); clips.set(sid, k); defs.set(k, `<clipPath id="${k}"><use href="#${sid}"/></clipPath>`); } return `url(#${k})`; },
    shade(kind = 'lr') {
      const G = {
        lr: `<linearGradient id="__ID__" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".78" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".78" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.12)}"/><stop offset="1" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.12)}"/></linearGradient>`,
        tb: `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".74" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".74" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.14)}"/><stop offset="1" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.14)}"/></linearGradient>`,
        rad: `<radialGradient id="__ID__" cx=".4" cy=".34" r=".78"><stop offset="0" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".86" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".86" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.12)}"/><stop offset="1" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.12)}"/></radialGradient>`,
        skirt: `<linearGradient id="__ID__" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".72" stop-color="${SHADOW_TINT}" stop-opacity="0"/><stop offset=".72" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.15)}"/><stop offset="1" stop-color="${SHADOW_TINT}" stop-opacity="${shadowAt(.15)}"/></linearGradient>`,
        gloss: `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
      };
      ctx.def('g-' + kind, G[kind]);
      return ctx.url('g-' + kind);
    },
    /* turn: degrees the cloth is turned (a sleeve is cut along the arm, so its checks and stripes follow the arm), dx, dy: moved */
    pattern(type, col, base, turn = 0, dx = 0, dy = 0) {
      if (!type || type === 'none') return null;
      turn = Math.round(turn); dx = Math.round(dx); dy = Math.round(dy);
      const key = `p-${type}-${col.replace('#', '')}-${(base || '').replace('#', '')}${turn || dx || dy ? `-t${turn}x${dx}y${dy}`.replace(/-(?=\d)/g, 'm') : ''}`;
      ctx.def(key, patternMarkup(type, col, base, turn, dx, dy));
      return ctx.url(key);
    },
  };
  return ctx;
}
const use = (sid, o = {}) => `<use href="#${sid}" ${attrs(o)}/>`;

/* paint a garment shape: fill + optional pattern + shading + outline */
/* set by renderCharacter while a sleeved garment draws itself (see armholeMasks) */
let PAINT_MASK = null;
function paint(ctx, d, fill, o = {}) {
  const sid = ctx.shape(d);
  if (ctx.painted) ctx.painted.push([sid, d]);
  const lc = o.line || lineOf(fill);
  const sw = o.sw ?? 2.8, hide = PAINT_MASK && !o.noMask ? PAINT_MASK.hide : null;
  // the line is heavier on the side away from the light: ink showing from under the piece, a little down to the right
  let s = sw > 1.6 && !LITE ? use(sid, { fill: lc, stroke: lc, 'stroke-width': r2(sw * .86), 'stroke-linejoin': 'round', transform: `translate(${r2(sw * .2)},${r2(sw * .27)})`, mask: hide }) : '';
  s += use(sid, { fill: o.flat ? fill : softFill(ctx, fill) });
  if (o.pat) s += use(sid, { fill: o.pat });
  if (o.extra) s = g(s + o.extra, { 'clip-path': ctx.clipUse(sid) });
  if (o.shade !== false) {
    const k = o.shade || 'lr';
    s += k === 'lr' || k === 'skirt' ? rimShade(ctx, d) : use(sid, { fill: ctx.shade(k), style: MULTIPLY });
  }
  if (o.light !== false) s += edgeLight(d, fill, { sw, h: o.edge ? 1.05 : .95, all: o.edge ?? 0, op: o.edge ? .85 : .6 });
  if (PAINT_MASK && !o.noMask) {
    s += use(sid, { fill: 'none', stroke: lc, 'stroke-width': sw, 'stroke-linejoin': 'round', mask: PAINT_MASK.hide });
    if (PAINT_MASK.seam) s += use(sid, { fill: 'none', stroke: lc, 'stroke-width': 1.5, 'stroke-linejoin': 'round', opacity: .7, mask: PAINT_MASK.seam });
  } else s += use(sid, { fill: 'none', stroke: lc, 'stroke-width': sw, 'stroke-linejoin': 'round' });
  return s;
}
/* fill only + outline (no shading): the small parts laid on top, their edges catching the light all round */
const flat = (d, fill, line, sw = 2.6, o = {}) => {
  const { light, ...at } = o, s = path(d, { fill, stroke: line || lineOf(fill), 'stroke-width': sw, 'stroke-linejoin': 'round', ...at });
  if (light === false || sw < 1.5 || !/^#/.test(fill) || at['fill-opacity']) return s;
  return s + edgeLight(d, fill, { sw, h: .9, all: light ?? .55, op: .8, attrs: at.transform || at['clip-path'] ? { transform: at.transform, 'clip-path': at['clip-path'] } : null });
};
/* a fill that is not dead even: a breath lighter towards the light, a breath deeper away from it */
function softFill(ctx, col) {
  const k = 'sf-' + col.slice(1), l = toHsl(col)[2];
  ctx.def(k, `<linearGradient id="__ID__" x1=".1" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${withL(col, l + (1 - l) * .07)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${shadeOf(col, .07)}"/></linearGradient>`);
  return ctx.url(k);
}

/* ---------- fabric patterns ---------- */
const PATTERNS = [
  { id: 'none', name: '纯色' },
  { id: 'stripe', name: '海魂条' },
  { id: 'pin', name: '细条纹' },
  { id: 'dot', name: '波点' },
  { id: 'gingham', name: '格子' },
  { id: 'plaid', name: '格纹' },
  { id: 'tartan', name: '大格纹' },
  { id: 'houndstooth', name: '千鸟格' },
  { id: 'argyle', name: '菱格' },
  { id: 'herring', name: '人字纹' },
  { id: 'repp', name: '斜条' },
  { id: 'heart', name: '爱心' },
  { id: 'star', name: '星星' },
  { id: 'flower', name: '小花' },
  { id: 'cord', name: '灯芯绒' },
];
function patternMarkup(type, c, base, turn = 0, dx = 0, dy = 0) {
  const P = (w, h, inner, slant = 0) => `<pattern id="__ID__" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${slant + turn || dx || dy ? ` patternTransform="translate(${dx},${dy}) rotate(${slant + turn})"` : ''}>${inner}</pattern>`;
  const heart = (x, y, s) => `<path d="M${x},${y + s * .9}C${x - s * 1.6},${y - s * .2} ${x - s * .7},${y - s * 1.3} ${x},${y - s * .35}C${x + s * .7},${y - s * 1.3} ${x + s * 1.6},${y - s * .2} ${x},${y + s * .9}Z" fill="${c}"/>`;
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * rr) + ',' + r1(y + Math.sin(a) * rr); } return `<path d="${d}Z" fill="${c}"/>`; };
  switch (type) {
    case 'stripe': return P(14, 14, `<rect width="14" height="5.5" fill="${c}"/>`);
    case 'pin': return P(7.6, 9, `<rect width="1.5" height="9" fill="${c}"/>`);
    case 'dot': return P(16, 16, `<circle cx="4" cy="4" r="2.7" fill="${c}"/><circle cx="12" cy="12" r="2.7" fill="${c}"/>`);
    case 'gingham': return P(14, 14, `<rect width="7" height="14" fill="${c}" opacity=".42"/><rect width="14" height="7" fill="${c}" opacity=".42"/>`);
    case 'plaid': return P(28, 28, `<rect width="10" height="28" fill="${c}" opacity=".38"/><rect width="28" height="10" fill="${c}" opacity=".38"/><rect x="16" width="2" height="28" fill="${c}" opacity=".75"/><rect y="16" width="28" height="2" fill="${c}" opacity=".75"/><rect x="22" width="1" height="28" fill="${base ? lighten(base, .6) : '#fff'}" opacity=".5"/><rect y="22" width="28" height="1" fill="${base ? lighten(base, .6) : '#fff'}" opacity=".5"/>`);
    case 'tartan': return P(50, 50, `<rect width="22" height="50" fill="${c}" opacity=".78"/><rect width="50" height="22" fill="${c}" opacity=".6"/><rect x="35" width="2.2" height="50" fill="#170c14" opacity=".45"/><rect y="35" width="50" height="2.2" fill="#170c14" opacity=".45"/><rect x="10.5" width="1.3" height="50" fill="${base ? lighten(base, .5) : '#fff'}" opacity=".4"/><rect y="10.5" width="50" height="1.3" fill="${base ? lighten(base, .5) : '#fff'}" opacity=".4"/>`);
    case 'houndstooth': return P(12, 12, `<path d="M0,0H6V6H0ZM6,0H9L12,3V6ZM0,6H3L6,9V12Z" fill="${c}"/>`);
    case 'argyle': return P(22, 30, `<path d="M11,0L22,15L11,30L0,15Z" fill="${c}" opacity=".55"/><path d="M0,0L22,30M22,0L0,30" stroke="${base ? lighten(base, .55) : '#fff'}" stroke-width="1" stroke-dasharray="2.5 2" opacity=".8"/>`);
    case 'herring': return P(12, 12, `<path d="M0,3L6,-3M0,9L6,3M0,15L6,9M6,-3L12,3M6,3L12,9M6,9L12,15" stroke="${c}" stroke-width="1.7" opacity=".7"/>`);
    case 'repp': return P(22, 22, `<rect y="1" width="22" height="9.6" fill="${c}"/><rect y=".2" width="22" height="1.1" fill="#fff4e2" opacity=".85"/><rect y="10.4" width="22" height="1.1" fill="#fff4e2" opacity=".85"/>`, -38);
    case 'heart': return P(20, 20, heart(5, 5, 3.2) + heart(15, 15, 3.2));
    case 'star': return P(22, 22, star(5.5, 5.5, 4) + star(16.5, 16.5, 4));
    case 'flower': {
      const f = (x, y) => { let s = ''; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; s += `<circle cx="${r1(x + Math.cos(a) * 2.6)}" cy="${r1(y + Math.sin(a) * 2.6)}" r="2.1" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="1.5" fill="#fff6c9"/>`; };
      return P(22, 22, f(5.5, 5.5) + f(16.5, 16.5));
    }
    case 'cord': return P(4.8, 7, `<rect width="1.7" height="7" fill="${c}" opacity=".5"/>`);
  }
  return P(10, 10, '');
}

/* ---------- shadows ----------
   Shadows are painted the way illustrators paint them: one light lilac multiplied over whatever is underneath
   (正片叠底 / Multiply). That darkens a colour but keeps its hue and saturation; a dark colour laid over it with
   normal blending greys it and looks dirty. depth is on the scale the art was tuned with (.07 a faint crease, .22
   a deep shadow) and SHADOW_GAIN turns it into the lilac's opacity: from about .14 up a shadow is the full lilac.
   A multiplied shape only darkens what was drawn before it in the same group, and a group that is clipped, masked
   or faded is drawn on its own first: inside such a group, the fill a shadow falls on must be in the group too. */
const SHADOW_TINT = '#d9c8e0', SHADOW_GAIN = 7.3, MULTIPLY = 'mix-blend-mode:multiply';
const shadowAt = depth => +Math.min(1, depth * SHADOW_GAIN).toFixed(3);
const shadowFill = (depth, o = {}) => Object.assign({ fill: SHADOW_TINT, opacity: shadowAt(depth), style: MULTIPLY }, o);

/* side shadow that follows a piece's own outline (light from the upper left): the shape minus itself nudged
   up-left leaves a strip along its right and lower edges; narrow pieces get a narrower strip */
function rimShade(ctx, d, depth = .15, o = {}) {
  const key = d + '|rim|' + (o.dx ?? '') + '|' + (o.dy ?? '');
  let strip = INKED.get(key);
  // the shape and its shifted copy filled even-odd, clipped to the shape, is the strip (much cheaper to draw than a mask)
  if (!strip) { const w = pathWidth(d), dx = clamp(w * .16, 2, o.dx ?? 9), dy = o.dy ?? r1(Math.min(3, dx * .3)); strip = remember(key, d + shiftPath(d, -dx, -dy)); }
  return path(strip, shadowFill(depth, { 'fill-rule': 'evenodd', 'clip-path': o.clip || ctx.clip(d) }));
}
/* how wide a path is, near enough: absolute x coordinates, relative ones added up */
function pathWidth(d) {
  let x = 0, lo = Infinity, hi = -Infinity;
  const see = v => { if (v < lo) lo = v; if (v > hi) hi = v; };
  for (const m of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const c = m[1], C = c.toUpperCase(), rel = c !== C, v = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number);
    const n = { M: 2, L: 2, T: 2, C: 6, Q: 4, S: 4, H: 1, A: 7 }[C];
    if (!n) continue;
    for (let i = 0; i + n <= v.length; i += n) {
      const x0 = x, ends = C === 'H' ? [0] : C === 'A' ? [5] : Array.from({ length: n / 2 }, (_, k) => k * 2);
      for (const k of ends) see(rel ? x0 + v[i + k] : v[i + k]);
      x = (rel ? x0 : 0) + v[i + ends[ends.length - 1]];
    }
  }
  return lo < hi ? hi - lo : 40;
}
/* move a path: absolute coordinates shift, relative ones stay as they are */
function shiftPath(d, dx, dy) {
  return d.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (m, c, nums) => {
    if (c === c.toLowerCase() || c === 'Z') return m;
    let i = 0;
    const move = c === 'H' ? () => dx : c === 'V' ? () => dy : c === 'A' ? k => (k % 7 === 5 ? dx : k % 7 === 6 ? dy : 0) : k => (k % 2 ? dy : dx);
    return c + nums.replace(/-?\d*\.?\d+/g, v => { const k = i++, s = move(k); return s ? r1(+v + s) : v; });
  });
}
/* the shadow a shape casts on whatever it lies on: the shape nudged down-right, multiplied in under it, kept inside
   clip (the fabric known to be underneath, so it never falls on the background) */
const dropShadow = (d, clip, depth = .14, dx = 1.6, dy = 2.6) =>
  g(path(d, { fill: SHADOW_TINT, opacity: shadowAt(depth), transform: `translate(${dx},${dy})` }), { 'clip-path': clip, style: MULTIPLY });
/* the same for a whole drawn part (any markup): its silhouette through a filter. Costlier: small parts only */
function castShadow(ctx, markup, clip, depth = .14, dx = 1.6, dy = 2.6) {
  const k = `cast-${dx}-${dy}-${shadowAt(depth)}`;
  ctx.def(k, `<filter id="__ID__" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx="${dx}" dy="${dy}" result="o"/><feFlood flood-color="${SHADOW_TINT}" flood-opacity="${shadowAt(depth)}"/><feComposite in2="o" operator="in"/></filter>`);
  return g(g(markup, { filter: ctx.url(k) }), { 'clip-path': clip, style: MULTIPLY });
}

/* cel light inside a shape: shadow where the shape nudged up-left no longer covers it (the lower-right rim),
   and a lighter tone where the shape nudged down-right no longer covers it (the upper-left rim) */
function shiftMask(ctx, d, dx, dy) {
  const k = ctx.next('hm');
  ctx.def(k, `<mask id="__ID__" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1000" height="1000"><rect x="-300" y="-300" width="1000" height="1000" fill="#fff"/><path d="${d}" fill="#000" transform="translate(${dx},${dy})"/></mask>`);
  return ctx.url(k);
}
const celShade = (ctx, d, dx = 9, dy = 6, op = .16) => path(d, shadowFill(op, { mask: shiftMask(ctx, d, -dx, -dy) }));
const celLit = (ctx, d, dx = 8, dy = 8, op = .16) => path(d, { fill: '#fff', opacity: op, mask: shiftMask(ctx, d, dx, dy) });


/* ---- body.js ---- */
/* ===== body.js — parametric body, poses (IK arms), limbs, paws ===== */
const BODIES = {
  girl: { name: '少女', fx: 3, sh: 49, ch: 39, wa: 32, hi: 47, neck: 17, arm: 13, L1: 66, L2: 62, gap: 1.5,
          kc: 24.5, kw: 17, cc: 25.5, cw: 17.6, ac: 28, aw: 14.1 },
  boy:  { name: '少年', fx: 3, sh: 58, ch: 46, wa: 42, hi: 45, neck: 18.5, arm: 14, L1: 64, L2: 60, gap: 2,
          kc: 25, kw: 17.6, cc: 26, cw: 18, ac: 28.5, aw: 14.5 },
  chub: { name: '圆滚滚', fx: 3, sh: 61, ch: 63, wa: 63, hi: 61, neck: 20, arm: 16, L1: 66, L2: 62, gap: 1.5,
          kc: 30.5, kw: 21, cc: 31.5, cw: 21.6, ac: 33.5, aw: 16.5 },
};
const Y = { neck: 292, sh: 324, chest: 368, waist: 412, hip: 452, crotch: 488, knee: 582, calf: 618, ankle: 668, sole: 704 };

const POSES = [
  { id: 'stand', name: '站立', L: 'down', R: 'down' },
  { id: 'wave', name: '挥手', L: 'wave', R: 'down' },
  { id: 'hips', name: '叉腰', L: 'hip', R: 'hip' },
  { id: 'cheer', name: '欢呼', L: 'up', R: 'up' },
  { id: 'hold', name: '捧手', L: 'front', R: 'front' },
];

/* compute geometry for the current state */
function buildGeom(st) {
  const p = BODIES[st.body] || BODIES.girl;
  const K = Object.assign({}, p);
  const pose = POSES.find(q => q.id === st.pose) || POSES[0];
  let cfgL = pose.L, cfgR = pose.R;
  const held = st.wear && st.wear.held ? ITEM_INDEX.held[st.wear.held.id] : null;
  if (held) {
    if (held.grip === 'front') { cfgL = 'front'; cfgR = 'front'; }
    else { cfgR = held.grip; if (cfgL === 'front') cfgL = 'down'; }
  }
  // under a coat clothes lie closer (they must not show past its sides); a cape only covers the shoulders
  const coat = st.wear && st.wear.outer && ITEM_INDEX.outer[st.wear.outer.id]; K.layered = !!coat && !coat.coversArms;
  const bulk = armBulk(st); K.bulkBody = bulk.body; K.bulkArm = bulk.sleeve; K.bulk = bulk.body + bulk.sleeve + 2;
  K.armR = armGeom(K, cfgR, 1);
  K.armL = armGeom(K, cfgL, -1);
  K.itemArm = held ? K.armR : null;
  return K;
}

/* how far an arm held in front ('front': 捧手 / 捧花) must stand off the side of the body at the elbow, beyond the
   fur: the garment body's ease (more for a coat) plus the ease of any sleeve long enough to reach the elbow */
function armBulk(st) {
  const W = st.wear || {};
  let body = 2.5, sleeve = 0;
  for (const s of ['top', 'dress', 'outer']) {
    const def = W[s] && ITEM_INDEX[s] && ITEM_INDEX[s][W[s].id];
    if (!def) continue;
    if (s === 'outer') body = Math.max(body, (def.sleeve ? def.sleeve.ease : 4) + 2);
    if (def.sleeve && def.sleeve.len > .45) sleeve = Math.max(sleeve, def.sleeve.ease + (def.sleeve.flare || 0));
  }
  return { body, sleeve };
}
function armGeom(K, cfg, side) {
  const Sx = CX + K.sh - 3, Sy = 327;
  const S0 = { x: Sx, y: Sy };
  let T, bend = -1, L2 = K.L2, hand = 'fist', frontFrom = 0.56;
  switch (cfg) {
    case 'down': {   // nearly straight arm hanging slightly outward (reference pose)
      const tx = CX + Math.max(K.hi, K.ch) + K.arm + 24 - Sx, ty = K.L1 + K.L2 - 6, dl = Math.hypot(tx, ty), reach = K.L1 + K.L2 - 2.5;
      T = { x: Sx + tx / dl * reach, y: Sy + ty / dl * reach }; break;
    }
    case 'hip': T = { x: CX + K.wa + 9, y: 419 }; break;
    case 'wave': T = { x: Math.max(Sx + 92, CX + 148), y: Sy - 58 }; bend = 1; hand = 'open'; frontFrom = 0; break;
    case 'up': T = { x: Math.max(Sx + 74, CX + 134), y: Sy - 104 }; bend = 1; hand = 'open'; frontFrom = 0; break;
    case 'cup': hand = 'grip'; frontFrom = 0.5; break;
    case 'front': T = { x: CX + 13, y: 440 }; hand = 'grip'; frontFrom = 0.5; break;
    default: T = { x: Sx + 19, y: Sy + 140 };
  }
  let r;
  if (cfg === 'cup') {
    /* holding something up in front of the tummy: the upper arm hangs at the side and the forearm comes straight
       across. The elbow swings out just far enough for its crook to clear the side of the body and the clothes. */
    const w = K.arm - .9 + K.bulkArm, side = y => CX + torsoHalfAt(K, y) + K.bulkBody + 1.5;
    const W = { x: side(378) - 24, y: Sy + 63 };
    let E = null;
    for (let k = 10; k <= 100; k++) {
      const th = k * .01, u1 = { x: Math.sin(th), y: Math.cos(th) };
      E = { x: Sx + u1.x * K.L1, y: Sy + u1.y * K.L1 };
      const l = Math.hypot(W.x - E.x, W.y - E.y), u2 = { x: (W.x - E.x) / l, y: (W.y - E.y) / l };
      const bx = u2.x - u1.x, by = u2.y - u1.y, bl = Math.hypot(bx, by), sin = Math.sqrt((1 + u1.x * u2.x + u1.y * u2.y) / 2) || 1;
      const half = Math.sqrt(1 - sin * sin);   // sine of half the inside angle
      const c = { x: E.x + bx / bl * w / half, y: E.y + by / bl * w / half };
      if (c.x >= side(c.y)) break;
    }
    r = { E, W };
  } else if (cfg === 'front') {
    /* hands together in front: the upper arm hangs down the side of the body like a hanging arm, its elbow just
       clear of the body and the clothes, so the shoulder and armpit are drawn exactly as when standing; only the
       forearm comes round in front. A forearm that can't reach the middle points at it (a round body in a thick
       coat rests its paws on the tummy). */
    const w = K.arm - .9, need = y => CX + torsoHalfAt(K, y) + w + K.bulk;
    let E = null;
    for (let k = 0; k <= 70; k++) {
      const th = k * .01;
      E = { x: Sx + Math.sin(th) * K.L1, y: Sy + Math.cos(th) * K.L1 };
      if (E.x >= need(E.y)) break;
    }
    const d = Math.hypot(T.x - E.x, T.y - E.y);
    r = { E, W: d > L2 ? { x: E.x + (T.x - E.x) / d * L2, y: E.y + (T.y - E.y) / d * L2 } : T };
  } else r = ik(S0, T, K.L1, L2, bend);
  let pts = [S0, r.E, r.W];
  if (side < 0) pts = pts.map(q => ({ x: mirX(q.x), y: q.y }));
  const [S, E, W] = pts;
  const dir = { x: W.x - E.x, y: W.y - E.y }; const dl = Math.hypot(dir.x, dir.y); dir.x /= dl; dir.y /= dl;
  return { cfg, side, S, E, W, pts, len: plen(pts), dir, hand, frontFrom };
}

/* ---------- torso ---------- */
function torsoRight(K) {
  return [[CX, 256], [CX + K.neck, 256], [CX + K.neck, 288], [CX + K.neck + 7, 298], [CX + K.sh - 12, 304],
    [CX + K.sh - 1, 313], [CX + K.sh - 4, 328], [CX + K.ch + 1, 350], [CX + K.ch, 371], [CX + K.wa, 412], [CX + K.hi, 452],
    [CX + K.hi - 5, 478], [CX + K.hi * 0.5, 492], [CX, 494]];
}
function torsoHalfAt(K, y) {
  const P = torsoRight(K);
  for (let i = 1; i < P.length; i++) if (P[i][1] >= y && P[i - 1][1] <= y) {
    const t = (y - P[i - 1][1]) / Math.max(1e-6, P[i][1] - P[i - 1][1]);
    return lerp(P[i - 1][0], P[i][0], t) - CX;
  }
  return K.wa;
}
/* one leg outline (s = -1 viewer-left, +1 viewer-right). add: extra half-widths for garments */
function legPts(K, s, add = {}, hemY = null) {
  const X = dx => CX + s * dx;
  const a = Object.assign({ top: 0, thigh: 0, knee: 0, calf: 0, ankle: 0, inner: 0 }, add);
  const outer = [
    [X(K.hi + a.top - 0.5), 446], [X(lerp(K.hi, K.kc + K.kw, 0.5) + 1 + a.thigh), 526],
    [X(K.kc + K.kw + a.knee), Y.knee], [X(K.cc + K.cw + a.calf), Y.calf], [X(K.ac + K.aw + a.ankle), Y.ankle]];
  const inner = [
    [X(K.ac - K.aw - a.ankle * 0.5 - a.inner), Y.ankle], [X(K.cc - K.cw + 1 - a.calf * 0.5 - a.inner), Y.calf + 2],
    [X(K.kc - K.kw - a.knee * 0.5 - a.inner), Y.knee], [X(K.gap + 1 + (K.kc - K.kw - K.gap) * 0.32 - a.thigh * 0.3 - a.inner), 526],
    [X(Math.max(0, K.gap - a.inner)), Y.crotch]];
  return { outer, inner };
}
/* x of the outer leg edge at height y (rough, for hems) */
function legEdgeAt(K, y, add = 0) {
  const ys = [446, 526, Y.knee, Y.calf, Y.ankle], xo = [K.hi, lerp(K.hi, K.kc + K.kw, .5) + 1, K.kc + K.kw, K.cc + K.cw, K.ac + K.aw];
  const xi = [K.gap, K.gap + 1 + (K.kc - K.kw - K.gap) * .32, K.kc - K.kw, K.cc - K.cw + 1, K.ac - K.aw];
  for (let i = 1; i < ys.length; i++) if (y <= ys[i]) { const t = (y - ys[i - 1]) / (ys[i] - ys[i - 1]); return { o: lerp(xo[i - 1], xo[i], t) + add, i: lerp(xi[i - 1], xi[i], t) - add * .5 }; }
  return { o: xo[4] + add, i: xi[4] - add * .5 };
}
function legPath(K, s, add, cut = 682) {
  const { outer, inner } = legPts(K, s, add);
  const X = dx => CX + s * dx;
  const pts = [[X(K.gap), 444, 1], ...outer, [outer[4][0], cut, 1], [inner[0][0], cut, 1], ...inner, [X(K.gap), Y.crotch, 1]];
  return smooth(pts);
}
/* region of one leg between y0 and y1 (used for socks); add = looseness */
function legBand(K, s, y0, y1, add = 1.2, topRound = 0) {
  const X = dx => CX + s * dx;
  const ys = [];
  for (let y = y0; y < y1; y += 14) ys.push(y);
  ys.push(y1);
  const out = ys.map(y => { const e = legEdgeAt(K, y, add); return [X(e.o), y]; });
  const inn = ys.slice().reverse().map(y => { const e = legEdgeAt(K, y, add); return [X(e.i), y]; });
  out[0][2] = 1; inn[inn.length - 1][2] = 1; out[out.length - 1][2] = 1; inn[0][2] = 1;
  if (topRound) { out[0][1] += topRound * 0.2; }
  return smooth([...out, ...inn]);
}

/* ---------- paws ---------- */
function footPts(K, s) {
  const X = dx => CX + s * dx;
  return [[X(K.ac - K.aw), 660], [X(K.ac + K.aw), 660], [X(K.ac + K.aw + 6), 678], [X(K.ac + K.aw + 9), 693], [X(K.ac + K.aw + 4), 704],
    [X(K.ac + 1), 707], [X(K.ac - K.aw - 5), 704], [X(K.ac - K.aw - 7), 692], [X(K.ac - K.aw - 4), 676]];
}
/* big round bare paw (reference style); returns outline + toe creases for one side */
function toonFoot(K, sd) {
  const X = dx => CX + sd * dx;
  const a = K.ac, w = K.aw;
  // (the sole dips in a little between the toes, where the creases start)
  const d = smooth([[X(a - w + 1), 646], [X(a - w - 3.4), 664], [X(a - w - 9), 681], [X(a - w - 9.4), 695], [X(a - w - 5), 706], [X(a - w + 3), 709.6], [X(a - 6.4), 708.6], [X(a + 1), 711.6], [X(a + 8), 709], [X(a + w - .5), 710.4], [X(a + w + 7.4), 707],
    [X(a + w + 11.6), 697], [X(a + w + 11.4), 681], [X(a + w + 5), 664], [X(a + w - 1), 646]]);
  const toes = `M${X(a - 6.4)},708.6C${X(a - 8.2)},702 ${X(a - 7.6)},694 ${X(a - 4.4)},688M${X(a + 8)},709C${X(a + 9.8)},702 ${X(a + 9)},694 ${X(a + 6)},688`;
  return { d, toes };
}
function drawFeet(ctx, K, col) {
  const lc = lineOf(col);
  let s = '';
  for (const sd of [-1, 1]) {
    const X = dx => CX + sd * dx;
    s += flat(smooth(footPts(K, sd)), col, lc, 2.6);
    s += ln(`M${X(K.ac - 4)},706Q${X(K.ac - 4)},700 ${X(K.ac - 3)},696M${X(K.ac + 5)},706Q${X(K.ac + 6)},700 ${X(K.ac + 6)},696`, lc, 1.8, { opacity: .7 });
  }
  return s;
}
/* point where a held item attaches (center of the paw) */
function gripPoint(arm, K) {
  const r = K.arm + 1.6;
  return { x: arm.W.x + arm.dir.x * r * 1.05, y: arm.W.y + arm.dir.y * r * 1.05 };
}

/* ---------- one-piece arm: shoulder, upper arm, elbow, forearm, wrist and paw share a single outline ---------- */
/* fur half-width along the arm: starts slim (hidden in the shoulder), upper arm, slimmer elbow, forearm, wrist */
function armFurWidth(K) {
  const a = K.arm;
  return t => t < .5 ? lerp(a + .8, a - .9, t / .5)
      : t < .72 ? lerp(a - .9, a - .2, Math.sin((t - .5) / .22 * Math.PI / 2))
        : lerp(a - .2, a - 2.4, (t - .72) / .28);
}
/* paw outlines in the wrist frame for a right arm (x < 0 = thumb side for a fist), from the left
   wrist edge to the right one. u/v are in paw units; the first/last points are replaced by the wrist. */
const PAW_FIST = [[-1, 0], [-1, .16, 'w'], [-1.03, .46], [-1.17, .84], [-1.18, 1.24], [-1.04, 1.58], [-.82, 1.77], [-.62, 1.8, 1], [-.5, 1.99], [-.3, 2.11], [-.09, 2.1, 1], [.15, 2.17], [.39, 2.08, 1],
  [.6, 2.02], [.78, 1.85, 1], [.97, 1.62], [1.13, 1.18], [1.1, .72], [1.03, .38], [1, .16, 'w'], [1, 0]];
const PAW_OPEN = [[-1, 0], [-1, .25, 'w'], [-1.15, 1.0], [-1.05, 1.75, 1], [-.62, 2.05], [-.3, 2.2, 1], [0, 2.28], [.3, 2.2, 1], [.62, 2.05], [1.05, 1.75, 1], [1.25, 1.1],
  [1.65, .55], [1.1, .25], [1, .1, 'w'], [1, 0]];
function armShape(arm, K) {
  if (arm._shape) return arm._shape;
  const sp = samplePolyline(arm.pts, 5, 12);
  const N = normals(sp), n = sp.length;
  const wf = armFurWidth(K);
  let L = [], Rt = [];
  for (let i = 0; i < n; i++) {
    const w = wf(i / (n - 1));
    L.push({ x: sp[i].x + N[i].x * w, y: sp[i].y + N[i].y * w });
    Rt.push({ x: sp[i].x - N[i].x * w, y: sp[i].y - N[i].y * w });
  }
  L = deloop(L); Rt = deloop(Rt);
  // wrist frame: x across (left edge = -ww), y along the forearm
  const W = sp[n - 1], d = { x: N[n - 1].tx, y: N[n - 1].ty }, ww = wf(1);
  const toS = (x, y) => ({ x: W.x + x * d.y + y * d.x, y: W.y - x * d.x + y * d.y });
  const open = arm.hand === 'open';
  const U = (K.arm + 1.6) * (open ? 1.2 : 1.26);
  const mir = arm.side < 0;
  const local = (pts) => {
    let q = pts.map(([u, v, c]) => {
      let x = c === 'w' ? Math.sign(u) * (ww + U * .07) : u * U;
      if (Math.abs(u) === 1 && v === 0 && c === undefined) x = Math.sign(u) * ww;
      return [x, v * U, c === 1];
    });
    if (mir) q = q.map(([x, y, c]) => [-x, y, c]).reverse();
    return q;
  };
  const paw = local(open ? PAW_OPEN : PAW_FIST).slice(1, -1).map(([x, y, c]) => Object.assign(toS(x, y), { c }));
  // shoulder: small round cap tucked inside the torso
  const w0 = wf(0), n0 = N[0], cap = [];
  for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6; cap.push({ x: sp[0].x - n0.x * w0 * Math.cos(a) - n0.tx * w0 * Math.sin(a), y: sp[0].y - n0.y * w0 * Math.cos(a) - n0.ty * w0 * Math.sin(a) }); }
  const d0 = fitted([...L, ...paw, ...Rt.slice().reverse(), ...cap]);
  // paw on its own (drawn again on top of held items / in front of the head): fill and outline both run a little way up
  // the forearm along the arm's own edges, so the ink there is never half covered by the fill
  const m = L.length - 1, mr = Rt.length - 1, back = Math.min(3, m, mr);
  const contour = [L[m], ...paw, Rt[mr]];
  // the closing points up the forearm are corners: smoothed, the fill bulged out past the forearm's outline at the wrist
  const corner = q => Object.assign({}, q, { c: true });
  const edge = [corner(L[m - back]), ...L.slice(m - back + 1), ...paw, ...Rt.slice(mr - back + 1).reverse(), corner(Rt[mr - back])];
  const pawFill = smooth(edge, true), pawLine = smooth(edge, false);
  const cx = contour.reduce((a, p) => a + p.x, 0) / contour.length, cy = contour.reduce((a, p) => a + p.y, 0) / contour.length;
  const grow = q => { const dx = q.x - cx, dy = q.y - cy, l = Math.hypot(dx, dy) || 1; return [q.x + dx / l * 5, q.y + dy / l * 5]; };
  const pawClip = poly([[L[m - back].x, L[m - back].y], ...contour.map(grow), [Rt[mr - back].x, Rt[mr - back].y]]) + 'Z';
  // paw details in screen space
  const P = (u, v) => { const x = (mir ? -u : u) * U; const p = toS(x, v * U); return `${r1(p.x)},${r1(p.y)}`; };
  let creases = '', pads = '', shade = '', lit = null;
  if (open) {
    const palm = [[-.45, .78], [0, .62], [.45, .78], [.32, 1.18], [0, 1.28], [-.32, 1.18]].map(([u, v]) => toS((mir ? -u : u) * U, v * U));
    pads = smooth(palm);
    pads = { palm: pads, toes: [[-.6, 1.62], [-.2, 1.8], [.2, 1.8], [.6, 1.62]].map(([u, v]) => toS((mir ? -u : u) * U, v * U)), r: U * .19 };
  } else {
    // fingers curled under, the thumb lying in front of them: lines start full at the knuckles and run out up the paw
    const at = (u, v) => toS((mir ? -u : u) * U, v * U), cr = pts => smooth(pts.map(q => at(...q)), false);
    creases = penStroke(cr([[-.09, 2.1], [-.05, 1.82], [.03, 1.55]]), 2.3, { a: 0, b: U * .5, tip: .14 }) + penStroke(cr([[.39, 2.08], [.4, 1.82], [.37, 1.54]]), 2.3, { a: 0, b: U * .5, tip: .14 })
      + penStroke(cr([[.78, 1.85], [.74, 1.64], [.66, 1.45]]), 2, { a: 0, b: U * .4, tip: .14 }) + penStroke(cr([[-.62, 1.8], [-.42, 1.68], [-.35, 1.4], [-.4, 1.08]]), 2.5, { a: 0, b: U * .55, tip: .14 });
    shade = smooth([[-.4, 1.1, 1], [-.33, 1.4], [-.4, 1.68], [-.6, 1.82, 1], [-.44, 2.0], [-.2, 1.86], [-.12, 1.6], [-.2, 1.34]].map(([u, v, c]) => Object.assign(at(u, v), { c })));
    lit = { thumb: at(-.8, 1.28), knuckles: at(.36, 1.34), a: Math.atan2(d.y, d.x) * 180 / Math.PI };
  }
  return (arm._shape = { d: d0, sp, wf, U, L, R: Rt, creases, shade, lit, pads, pawFill, pawLine, pawClip });
}

/* ---------- arm & sleeve tubes ---------- */
function armWidth(K) { return t => lerp(K.arm + 0.6, K.arm - 2.3, t); }
/* tube along arm polyline from arc-length a to b. returns {d, open} (open = outline without the start edge) */
function armTube(arm, K, a, b, wf, capA = 'round', capB = 'round', flare = 0) {
  let pts = cutPolyline(arm.pts, Math.min(b, arm.len));
  if (a > 0.5) pts = cutPolyline(pts.slice().reverse(), plen(pts) - a).reverse();
  const sp = samplePolyline(pts, 6, 12);
  const width = t => {
    const tt = (a + t * sp.L) / arm.len;
    return wf(tt) + (flare && t > 0.55 ? flare * Math.pow((t - 0.55) / 0.45, 1.6) : 0);
  };
  return { d: tube(sp, width, capA, capB), open: tubeOpen(sp, width, capB), sp, width };
}

/* ---- species.js ---- */
/* ===== species.js — 7 anthro species: colourways, derived colours, tails, torso and legs (heads/ears live in toon.js) ===== */
const SPECIES = {
  fox: { name: '狐狸', ears: 'fox', tail: 'fox', nose: 'tri', paws: true, chest: true,
    pals: [
      { n: '赤狐', main: '#f7863a', sub: '#fee8cb', acc: '#7a3d30', inner: '#ffeacc', nose: '#4a211d', hair: '#f7863a', eye: '#43a4e5' },
      { n: '北极狐', main: '#f2f4fa', sub: '#ffffff', acc: '#9aa2c2', inner: '#ffffff', nose: '#4a4560', hair: '#e6eaf6', eye: '#4fc3f7' },
      { n: '银狐', main: '#8f98ad', sub: '#f2f3f8', acc: '#2f3142', inner: '#e9ebf2', nose: '#2f3142', hair: '#c3c9d8', eye: '#ffc23a' },
      { n: '耳廓狐', main: '#f1d09d', sub: '#fff9ef', acc: '#c48a52', inner: '#ffe9d6', nose: '#5a3a2e', hair: '#f6dcae', eye: '#8a5a2a' },
      { n: '樱花狐', main: '#ff9fc8', sub: '#fff2f8', acc: '#8b5cf6', inner: '#fff2f8', nose: '#6b3a73', hair: '#ffcfe5', eye: '#8b5cf6' },
      { n: '星夜狐', main: '#5d6fd8', sub: '#e9edff', acc: '#1e1b4b', inner: '#e9edff', nose: '#1e1b4b', hair: '#9fb1ff', eye: '#ffcf4a' },
    ] },
  bunny: { name: '兔兔', ears: 'bunny', tail: 'bunny', nose: 'pink', teeth: true, chest: false,
    pals: [
      { n: '雪团兔', main: '#fbf7f3', sub: '#ffffff', acc: '#ffb3c6', inner: '#ffc4d6', nose: '#ff8fab', hair: '#fff0e4', eye: '#e2577f' },
      { n: '奶茶兔', main: '#e8cdab', sub: '#fff7ec', acc: '#c9946a', inner: '#ffc9c0', nose: '#ff8f9f', hair: '#f3dcbf', eye: '#8a5a3a' },
      { n: '灰灰兔', main: '#b8b3c6', sub: '#f1eff6', acc: '#8e88a0', inner: '#ffc6d8', nose: '#ff8fab', hair: '#d9d5e3', eye: '#5a6acf' },
      { n: '可可兔', main: '#8d6248', sub: '#f2dcc8', acc: '#5e3f2d', inner: '#f9c0bd', nose: '#ff8f9f', hair: '#a77a5c', eye: '#e9a23b' },
      { n: '薰衣草兔', main: '#cbb8ff', sub: '#f7f2ff', acc: '#9a83e6', inner: '#ffc4e3', nose: '#ff6fb0', hair: '#e6dbff', eye: '#7b5cf0' },
      { n: '薄荷兔', main: '#a6e3cc', sub: '#f2fff9', acc: '#6cc2a3', inner: '#ffc9d6', nose: '#ff8fab', hair: '#d4f5e8', eye: '#23928a' },
    ] },
  cat: { name: '猫咪', ears: 'cat', tail: 'cat', nose: 'pink', whiskers: true, chest: true,
    pals: [
      { n: '橘猫', main: '#f5b065', sub: '#fff5e9', acc: '#d9772a', inner: '#ffbfcf', nose: '#ff8fa3', hair: '#f8c48a', eye: '#62b83f', stripes: true },
      { n: '黑猫', main: '#3c3746', sub: '#57505f', acc: '#25212c', inner: '#ff9fb6', nose: '#2a2530', hair: '#4a4456', eye: '#ffcf3a' },
      { n: '暹罗猫', main: '#f2e6d4', sub: '#fffaf2', acc: '#5e4639', inner: '#d9a7a0', nose: '#4a3630', hair: '#e9dccb', eye: '#3f92ec', points: true },
      { n: '灰虎斑', main: '#a8afbd', sub: '#f3f4f7', acc: '#636a7a', inner: '#ffb6c8', nose: '#ff8fa3', hair: '#c4cad4', eye: '#6fbe44', stripes: true },
      { n: '糖果猫', main: '#ffc4dd', sub: '#fff4fa', acc: '#ff86bb', inner: '#ff9fc8', nose: '#ff6fa8', hair: '#ffe0ee', eye: '#2bb5b5', stripes: true },
      { n: '雪绒猫', main: '#fdfdfd', sub: '#ffffff', acc: '#d4cfe3', inner: '#ffc0d0', nose: '#ff9fb3', hair: '#f0eef6', eye: '#3f9cf5' },
    ] },
  wolf: { name: '狼', ears: 'wolf', tail: 'wolf', nose: 'tri', chest: true,
    pals: [
      { n: '灰狼', main: '#8e98a9', sub: '#eef1f6', acc: '#4b5263', inner: '#e6e9f0', nose: '#2c2f3a', hair: '#aab3c2', eye: '#f2b632' },
      { n: '雪狼', main: '#eef2f8', sub: '#ffffff', acc: '#a9b3c8', inner: '#ffffff', nose: '#3a3f50', hair: '#ffffff', eye: '#4cb2ff' },
      { n: '黑狼', main: '#3d4150', sub: '#8f95a6', acc: '#22242e', inner: '#6b7080', nose: '#1d1f27', hair: '#555a6c', eye: '#ff6060' },
      { n: '赤狼', main: '#b9764c', sub: '#f3e2cf', acc: '#5e3a28', inner: '#f1dcc6', nose: '#2e211c', hair: '#cf9064', eye: '#94cf45' },
      { n: '星紫狼', main: '#8a7ad8', sub: '#eae6ff', acc: '#3b2f80', inner: '#eae6ff', nose: '#2a2160', hair: '#b8adf5', eye: '#6ff0dc' },
      { n: '冰蓝狼', main: '#6aa8e8', sub: '#eaf5ff', acc: '#24508a', inner: '#eaf5ff', nose: '#1d3557', hair: '#a8d0f5', eye: '#f6d743' },
    ] },
  bear: { name: '小熊', ears: 'bear', tail: 'bear', nose: 'big', chest: false,
    pals: [
      { n: '棕熊', main: '#a46f4b', sub: '#f1dcc3', acc: '#6b4630', inner: '#d9ab88', nose: '#3a2620', hair: '#b88560', eye: '#3a2620' },
      { n: '蜂蜜熊', main: '#e7ae62', sub: '#fff2dc', acc: '#b77a35', inner: '#f8d29e', nose: '#4a2f20', hair: '#f0c27e', eye: '#5a3a20' },
      { n: '北极熊', main: '#f7f6f2', sub: '#ffffff', acc: '#cfcabe', inner: '#ece6da', nose: '#2a2a33', hair: '#ffffff', eye: '#2a2a33' },
      { n: '熊猫', main: '#f8f7f5', sub: '#ffffff', acc: '#2b2a33', inner: '#4a4852', nose: '#2b2a33', hair: '#ffffff', eye: '#2b2a33', panda: true },
      { n: '草莓熊', main: '#ff9ab8', sub: '#fff0f5', acc: '#e05b8a', inner: '#ffc5d6', nose: '#8a2d52', hair: '#ffc2d5', eye: '#8a2d52' },
      { n: '月牙熊', main: '#3a3540', sub: '#f2ece4', acc: '#221f26', inner: '#5a5462', nose: '#1a181e', hair: '#4a4452', eye: '#c08a3e', moon: true },
    ] },
  deer: { name: '小鹿', ears: 'deer', tail: 'deer', nose: 'tri', antlers: true, chest: true,
    pals: [
      { n: '梅花鹿', main: '#c98b55', sub: '#fff4e4', acc: '#5a3a29', inner: '#f2c9a6', nose: '#2e211c', antler: '#f0dcc0', hair: '#d9a06d', eye: '#6b3e26', spots: true },
      { n: '驯鹿', main: '#9b7a63', sub: '#f2e6da', acc: '#4a3a30', inner: '#d9c0ae', nose: '#e63946', antler: '#e8d5b5', hair: '#b8977e', eye: '#4a3a30' },
      { n: '白鹿', main: '#f4efe7', sub: '#ffffff', acc: '#c9b79c', inner: '#f6dfd0', nose: '#6b5a4a', antler: '#f2c75c', hair: '#fffaf2', eye: '#b07cff' },
      { n: '樱花鹿', main: '#f7b8c8', sub: '#fff4f7', acc: '#b5577a', inner: '#ffd6e2', nose: '#8a3a5a', antler: '#fff0f5', hair: '#ffd9e4', eye: '#e2577f', spots: true },
      { n: '月光鹿', main: '#7d8fd9', sub: '#eef1ff', acc: '#2c3470', inner: '#c9d1ff', nose: '#2c3470', antler: '#dfe6ff', hair: '#b3c0f5', eye: '#ffcf4a', spots: true },
    ] },
  tiger: { name: '老虎', ears: 'tiger', tail: 'tiger', nose: 'pinktri', stripes: true, chest: true,
    pals: [
      { n: '孟加拉虎', main: '#f39a38', sub: '#fff6ea', acc: '#2c2230', inner: '#fff6ea', nose: '#e8798f', hair: '#f7ad55', eye: '#8fcb40' },
      { n: '白虎', main: '#f6f4f1', sub: '#ffffff', acc: '#3a3946', inner: '#ffffff', nose: '#f08ca0', hair: '#ffffff', eye: '#4cb2ff' },
      { n: '金虎', main: '#f2c66e', sub: '#fff8ea', acc: '#a8682e', inner: '#fff8ea', nose: '#d9776a', hair: '#f7d68f', eye: '#23928a' },
      { n: '暗夜虎', main: '#4a4560', sub: '#d8d3e8', acc: '#16141f', inner: '#d8d3e8', nose: '#ff6f91', hair: '#6a6485', eye: '#ff9f1c' },
      { n: '霓虹虎', main: '#ff8ad8', sub: '#fff0fb', acc: '#5b2a86', inner: '#fff0fb', nose: '#5b2a86', hair: '#ffc2ec', eye: '#30d5c8' },
    ] },
};
const SPECIES_ORDER = ['fox', 'bunny', 'cat', 'wolf', 'bear', 'deer', 'tiger'];
const DEFAULT_NAMES = { fox: '橘子', bunny: '团子', cat: '布丁', wolf: '阿灰', bear: '可可', deer: '小栗', tiger: '大福' };

/* derived fur colors used across the renderer */
function furColors(st) {
  const sp = SPECIES[st.species], f = st.fur;
  const limb = f.panda ? f.acc : f.main;
  return {
    main: f.main, sub: f.sub, acc: f.acc, inner: f.inner || f.sub, nose: f.nose, antler: f.antler || '#f0dcc0',
    line: lineOf(f.main), limb, limbLine: lineOf(limb),
    hand: (sp.paws || f.points || f.panda) ? f.acc : f.main,
    foot: (sp.paws || f.points || f.panda) ? f.acc : f.main,
    pad: isLight(f.main) ? '#ff9fb6' : '#ffb0c4',
  };
}

/* ---------- head & ears: reference-style parts in toon.js ---------- */
function drawEars(ctx, st, F) { return drawToonEars(ctx, st, F); }
function drawHead(ctx, st, F) { return drawToonHead(ctx, st, F); }

/* ---------- tails ---------- */
function tailAnchor(K) { return { x: CX - K.hi + 16, y: 462 }; }
function drawTail(ctx, st, F, K) {
  const sp = SPECIES[st.species];
  const A = tailAnchor(K);
  if (TOON_TAILS[sp.tail]) return drawToonTail(ctx, st, F, A);
  if (sp.tail === 'cat' || sp.tail === 'tiger') return drawToonLongTail(ctx, st, F, A);
  // short tails show beside the hip, in the gap between the paw and the leg
  const lc = F.line;
  let s = '';
  switch (sp.tail) {
    case 'bunny': {   // a cotton puff: round tufts, uneven, with notches between them
      const at = [0, .75, 1.62, 2.3, 3.1, 3.75, 4.55, 5.2, 5.75].map(a => [r1(-24 + Math.cos(a) * 16), r1(26 + Math.sin(a) * 16)]);
      const puff = `M${at[0]}` + at.map((p, i) => { const q = at[(i + 1) % at.length], c = r1(Math.hypot(q[0] - p[0], q[1] - p[1]) * .56); return `A${c},${c} 0 0 1 ${q}`; }).join('') + 'Z';
      s += paint(ctx, puff, F.sub, { shade: 'rad', sw: 2.6 }) + ln('M-37,22Q-33.5,18.5 -30,21.4M-32,33Q-28.5,29.6 -25,32.6', lineOf(F.sub), 1.4, { opacity: .45 });
      break;
    }
    case 'deer':
      // st.tailUp: the alarm flag, flipped up beside the arm so the white underside shows
      if (st.tailUp) {
        s += flat(smooth([[4, 12], [-16, 19], [-44, 14], [-71, -4], [-92, -32], [-103, -66], [-99, -86, 1], [-88, -74], [-82, -84, 1], [-73, -64], [-64, -70, 1], [-54, -46], [-38, -26], [-16, -14], [2, -10]]), F.sub, lineOf(F.sub), 2.6)
          + path(smooth([[4, 10], [-16, 17], [-44, 12], [-70, -5], [-90, -33], [-101, -66], [-99, -80, 1], [-92, -56], [-79, -30], [-58, -10], [-34, 2], [-10, 5], [4, 3]]), { fill: F.main })
          + ln('M-82,-70Q-78,-52 -68,-38M-66,-56Q-60,-42 -50,-30', lineOf(F.sub), 1.5, { opacity: .5 });
        break;
      }
      // st.tailOut: let down past the hand, where a happy flick can be seen
      if (st.tailOut) {
        s += flat(smooth([[4, -8], [-18, 0], [-44, 14], [-66, 36], [-78, 60, 1], [-66, 56], [-60, 66, 1], [-50, 52], [-42, 56, 1], [-34, 38], [-16, 24], [2, 10]]), F.sub, lineOf(F.sub), 2.6)
          + path(smooth([[4, -7], [-18, 1], [-44, 15], [-64, 37], [-72, 52, 1], [-54, 42], [-32, 24], [-12, 12], [2, 4]]), { fill: F.main });
        break;
      }
      s += flat(smooth([[4, -8], [-14, -5], [-30, 6], [-39, 23], [-40, 34, 1], [-32, 30], [-28, 35, 1], [-20, 26], [-8, 16], [4, 10]]), F.sub, lineOf(F.sub), 2.6)
        + path(smooth([[4, -7], [-14, -4], [-29, 7], [-37, 24], [-38.6, 30, 1], [-24, 21], [-8, 9], [4, 4]]), { fill: F.main });
      break;
    case 'bear': {
      const c = st.fur.panda ? F.acc : F.main, a = 13.5;
      s += paint(ctx, `M${-21 - a},26A${a},${a} 0 1 1 ${-21 + a},26A${a},${a} 0 1 1 ${-21 - a},26Z`, c, { shade: 'rad', sw: 2.6 });
      break;
    }
  }
  return g(g(s, { transform: `translate(${A.x},${A.y})` }), { class: 'tail', style: `transform-origin:${A.x}px ${A.y}px` });
}

/* ---------- torso fur + markings ---------- */
function drawTorso(ctx, st, F, K, lineMask) {
  const sp = SPECIES[st.species], pal = st.fur;
  const d = S(torsoRight(K));
  const sid = ctx.shape(d);
  let m = '';
  if (sp.chest || pal.moon) {
    const c = F.sub;
    if (pal.moon) m += path('M168,318Q200,346 232,318Q226,336 200,340Q174,336 168,318Z', { fill: c });
    else m += path(S([[200, 286], [214, 292], [224, 310, 1], [216, 316], [222, 332, 1], [212, 334], [208, 350, 1], [200, 344]]), { fill: c });
  }
  if (sp.tail === 'bear' && !pal.moon && !pal.panda) m += ell(200, 418, K.wa - 6, 50, { fill: F.sub, opacity: .9 });
  if (pal.panda) m += path(S([[200, 300], [CX + K.neck + 4, 300], [CX + K.sh + 10, 316], [CX + K.sh + 10, 360], [CX + K.ch - 6, 368], [200, 352]]), { fill: F.acc });
  // the head throws its shade on the neck
  m += path(`M${CX - 40},250H${CX + 40}V284Q${CX + 22},297 ${CX + 2},298Q${CX - 16},297 ${CX - 40},282Z`, shadowFill(.2));
  let s = g(use(sid, { fill: softFill(ctx, F.main) }) + m + rimShade(ctx, d), { 'clip-path': ctx.clipUse(sid) }) + edgeLight(d, F.main, { sw: 2.8, op: .5 });
  s += use(sid, Object.assign({ fill: 'none', stroke: F.line, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, lineMask ? { mask: lineMask } : {}));
  return s;
}
function drawLegs(ctx, st, F, K, bare = false) {
  const sp = SPECIES[st.species];
  let s = '';
  for (const sd of [-1, 1]) {
    const X = dx => CX + sd * dx, d = legPath(K, sd, {}), sid = ctx.shape(d), foot = bare ? toonFoot(K, sd) : null;
    let m = '';
    // stripes come in from the outer edge and run out to a point
    if (sp.stripes) m += path([508, 540, 572, 604, 634].map((y, i) => { const e = legEdgeAt(K, y); return claw(X(e.o + 2), y - 2, X(lerp(e.o, e.i, i % 2 ? .52 : .7)), y + 3, 8.4, sd * 2.4); }).join(''), { fill: F.acc });
    if (sp.paws) m += path(sockD(K, sd, 604), { fill: F.acc });
    // shade down the far side; in the hollow of the ankle on both
    const e = legEdgeAt(K, 648), hollow = c => `M${X(c * 1)},634Q${X(c + (c > K.ac ? -5 : 5))},650 ${X(c + (c > K.ac ? -5.6 : 5.6))},658Q${X(c + (c > K.ac ? 1 : -1))},664 ${X(c + (c > K.ac ? 8 : -8))},666V634Z`;
    m += path(legSide(K, sd, 446, bare ? 676 : 690, { w: 8, foot: bare }), shadowFill(.13));
    if (foot) {
      const fid = ctx.shape(foot.d), fl = lineOf(F.foot), clip = ctx.clipAll([d, foot.d]);
      const lit = 'footlit'; ctx.def(lit, `<radialGradient id="__ID__"><stop offset="0" stop-color="${lighten(F.foot, .2)}" stop-opacity=".9"/><stop offset="1" stop-color="${lighten(F.foot, .14)}" stop-opacity="0"/></radialGradient>`);
      s += use(sid, { fill: F.limbLine, stroke: F.limbLine, 'stroke-width': 4.8, 'stroke-linejoin': 'round', transform: 'translate(.4,.5)' }) + use(fid, { fill: fl, stroke: fl, 'stroke-width': 4.8, 'stroke-linejoin': 'round', transform: 'translate(.4,.6)' })
        + use(sid, { fill: 'none', stroke: F.limbLine, 'stroke-width': 5.4, 'stroke-linejoin': 'round' }) + use(fid, { fill: 'none', stroke: fl, 'stroke-width': 5.4, 'stroke-linejoin': 'round' })
        + g(use(sid, { fill: F.limb }) + use(fid, { fill: F.foot }) + (F.foot === F.limb || sp.paws ? '' : path(sockD(K, sd, 640), { fill: F.foot })) + m + path(hollow(e.o + .5) + hollow(e.i - .5), shadowFill(.1))
          + ell(X(K.ac - 1) - 3, 690, K.aw * 1.1, 15, { fill: ctx.url(lit) }), { 'clip-path': clip })
        + path(penStroke(foot.toes, 2.7, { a: 0, b: 9, tip: .4 }), { fill: fl });
      continue;
    }
    s += underInk(sid, F.limbLine, 2.6) + g(use(sid, { fill: F.limb }) + m, { 'clip-path': ctx.clipUse(sid) }) + edgeLight(d, F.limb, { sw: 2.7, op: .45 }) + use(sid, { fill: 'none', stroke: F.limbLine, 'stroke-width': 2.7, 'stroke-linejoin': 'round' });
  }
  return s;
}

/* ---- toon.js ---- */
/* ===== toon.js — reference-style anthro parts: head silhouette, face mask, big ears, plush tail,
   fur "gloves" and "socks". Everything is flat colour + one dark ink line + a few hard shadow blocks. ===== */

/* mirror a list of [x,y,flag] around the centre line */
const mirList = pts => pts.map(p => [mirX(p[0]), p[1], p[2]]);

/* ---------- head silhouettes (right half, top -> bottom) + the default tuft on top ---------- */
/* Every head shares the same eye line (y 224), brow line, nose and chin (~y 290) so faces, hats and glasses fit all. */
const TOON_HEADS = {
  /* fox: traced from the reference at 0.48 scale */
  fox: {
    right: [[212, 120.5], [223.5, 122.7], [242, 132], [259.5, 145.8], [272, 157.3], [280.6, 168.8], [286.9, 180.3], [295, 189.4], [301.4, 199.5], [302.2, 205],
      [298.8, 210.5], [297.4, 215], [300.2, 219.4], [305, 223.6], [316, 227.6], [324.3, 230.7, 1], [316.6, 236.6], [311.2, 242], [304.2, 247, 1], [311.6, 251],
      [316.6, 253.3, 1], [309.6, 257], [301.8, 262.4, 1], [292.4, 266], [288.6, 270.4], [288.8, 279.2, 1], [282.8, 275.6, 1], [266.2, 276.8], [256.6, 280.6], [236, 285.4],
      [215.8, 289.3], [200, 290.2]],
    tuft: [[176, 126.4], [183.4, 124.4], [194, 118], [206.8, 112.4, 1], [202.6, 119.8, 1]],
  },
  /* wolf: like the fox but squarer, with long swept cheek tufts */
  wolf: {
    right: [[212, 120], [225, 122.5], [244, 131], [262, 144.5], [275, 156.5], [284, 168.5], [291, 180.5], [299, 191], [305, 202], [306.5, 208],
      [303, 213], [305, 219], [319, 224], [336, 229, 1], [320, 236], [313, 243, 1], [326, 249], [333, 254, 1], [317, 258], [305, 264, 1], [312, 274, 1], [297, 273],
      [287, 279], [267, 283], [247, 287], [226, 290], [210, 291.5], [200, 292]],
    tuft: [[172, 127], [180, 120], [185, 108, 1], [192, 117, 1], [199, 104, 1], [203, 115, 1], [207, 118]],
  },
  /* tiger: big round head with a wide cheek ruff */
  tiger: {
    right: [[212, 117.5], [231, 120.5], [251, 129], [268, 141], [282, 155], [292, 171], [299, 189], [304, 207], [306, 215], [313, 221], [329, 227, 1], [317, 234],
      [325, 243, 1], [313, 249], [321, 259, 1], [305, 262], [308, 273, 1], [293, 272], [283, 280], [263, 285], [241, 289.5], [219, 291.5], [200, 292]],
    tuft: [[180, 121], [190, 116], [198, 108, 1], [203, 115, 1]],
  },
  /* cat: round face, two small cheek fluffs */
  cat: {
    right: [[212, 119], [228, 121.5], [247, 129.5], [264, 141], [278, 155], [288, 171], [295, 189], [299, 207], [301, 220], [308, 229], [319, 235, 1], [307, 241],
      [313, 250, 1], [299, 256], [291, 266], [278, 276], [258, 283.5], [237, 288.5], [217, 291], [200, 291.5]],
    tuft: [[181, 122], [190, 118], [196, 110, 1], [200, 117, 1], [205, 112, 1], [207, 119]],
  },
  /* bunny: soft round head and chubby cheeks */
  bunny: {
    right: [[212, 116.5], [230, 119.5], [250, 127.5], [268, 139.5], [282, 154.5], [291, 171.5], [297, 191], [300, 212], [300, 231], [299, 246], [305, 256, 1],
      [294, 262], [285, 272], [270, 282], [251, 288], [231, 291.5], [213, 293], [200, 293.5]],
    tuft: [[176, 121], [183, 115.4], [188, 106, 1], [193, 113, 1], [201.6, 101.4, 1], [203, 112, 1], [211, 107, 1], [208.6, 115.4]],
  },
  /* bear: wide round head, no spikes */
  bear: {
    right: [[212, 116], [232, 118.5], [254, 126], [272, 138], [286, 153], [296, 172], [302, 194], [305, 216], [305, 234], [309.6, 243, 1], [302, 246], [304.4, 257, 1], [294, 262], [276, 279],
      [256, 287], [233, 291.5], [214, 293.5], [200, 294]],
    tuft: [[178, 119.6], [185, 115], [191, 106.6, 1], [195.6, 112.4, 1], [203, 103, 1], [204.4, 112, 1], [208, 114]],
  },
  /* deer: rounded head, one small cheek fluff */
  deer: {
    right: [[212, 118.5], [228, 121], [247, 129], [264, 141], [277, 155], [287, 171], [293, 189], [296, 207], [297, 222], [303, 232], [313, 239, 1], [301, 245],
      [296, 255], [288, 267], [274, 277], [255, 284], [235, 289], [216, 291.5], [200, 292]],
    tuft: [[179, 122.6], [186, 117.4], [192, 108.6, 1], [196.4, 115, 1], [204.6, 105, 1], [205.4, 114.6, 1]],
  },
};
/* ---------- fitting things to each species' head (hats, hair) ---------- */
const headKindOf = st => TOON_HEADS[st.species] ? st.species : 'fox';
/* x of the right side of the cranium at height y */
function craniumX(kind, y) {
  const R = TOON_HEADS[kind].right;
  if (y <= R[0][1]) return R[0][0];
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1];
    if (a[1] <= y && b[1] >= y && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
  }
  return R[R.length - 1][0];
}
/* cranium outline from the left side at y0, over the top, down to the right side at y0, pushed outwards by
   t (a number, or t(k) with k = 0 at y0 and 1 at the crown, so a hat can be fuller on top) */
function craniumArc(kind, y0, t) {
  const R = TOON_HEADS[kind].right, top = R[0][1] - .8;
  const right = [];
  for (const p of R) { if (p[1] >= y0) break; right.push({ x: p[0], y: p[1] }); }
  right.push({ x: craniumX(kind, y0), y: y0 });
  const P = [...right.map(p => ({ x: 400 - p.x, y: p.y })).reverse(), { x: 200, y: top }, ...right];
  const N = normals(P);
  return P.map((p, i) => {
    let nx = N[i].x, ny = N[i].y;
    if (nx * (p.x - 200) + ny * (p.y - y0 - 30) < 0) { nx = -nx; ny = -ny; }
    const k = clamp((y0 - p.y) / (y0 - top), 0, 1), d = typeof t === 'function' ? t(k) : t;
    return [r1(p.x + nx * d), r1(p.y + ny * d)];
  });
}
/* the skull without its cheek fluff: below the temples the head side is held at the temple width, then follows the jaw */
function skullX(kind, y) {
  const top = craniumX(kind, Math.min(y, 200));
  return y <= 200 ? top : Math.min(craniumX(kind, y), top + 4);
}

function toonHeadPts(kind, tuft) {
  const H = TOON_HEADS[kind] || TOON_HEADS.fox;
  const R = H.right;
  const left = mirList(R.slice(1, -1)).reverse();
  return [...(tuft || H.tuft), ...R, ...left];
}
const TOON_CACHE = {};
function toonHeadPath(kind, tuftId, tuft) {
  const k = kind + ':' + (tuftId || '');
  return TOON_CACHE[k] || (TOON_CACHE[k] = smooth(toonHeadPts(kind, tuft)));
}

/* face markings, drawn inside the head silhouette */
const foxMask = [[200, 237.2], [207.6, 238.4], [213.8, 241.4, 1], [219, 237.6], [225, 232], [244, 226], [266, 241.6, 1], [274, 241.4], [287, 236.8], [304, 228], [316, 221], [340, 212], [340, 330], [200, 330]];
/* a mark in fur: broad where it leaves the edge, curving to a point. bow: how far it bends to its left */
function claw(x0, y0, x1, y1, w, bow = 0) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bow, my = (y0 + y1) / 2 + ny * bow;
  return `M${r1(x0 + nx * w / 2)},${r1(y0 + ny * w / 2)}Q${r1(mx + nx * w * .44)},${r1(my + ny * w * .44)} ${r1(x1)},${r1(y1)}Q${r1(mx - nx * w * .36)},${r1(my - ny * w * .36)} ${r1(x0 - nx * w / 2)},${r1(y0 - ny * w / 2)}Z`;
}
/* the same marks on both sides of the face; d: distance from the middle */
const claws = L => L.map(([d0, y0, d1, y1, w, bow]) => [-1, 1].map(s => claw(CX + s * d0, y0, CX + s * d1, y1, w, s * bow)).join('')).join('');
/* a muzzle: its fur a tone of its own, round in the light, shade gathering along its lower right side */
const muzzle = (ctx, F, d, o = {}) => g(path(d, { fill: o.fill || F.sub }) + path(d + shiftPath(d, -3.4, -4.6), shadowFill(.075, { 'fill-rule': 'evenodd' })), { 'clip-path': ctx.clip(d) });
/* cat / bunny muzzle: a small bump under the nose and the two wide whisker pads below it, where the mouth sits */
const muzzlePuffs = (ctx, F, k = 1, o) => muzzle(ctx, F, S([[200, 240.6 + (1 - k) * 11], [200 + 10 * k, 243.4 + (1 - k) * 8], [200 + 15 * k, 251.4], [200 + 17 * k, 255.4], [200 + 26 * k, 257.4], [200 + 30 * k, 266], [200 + 25 * k, 275.6 - (1 - k) * 6], [200 + 13 * k, 279.6 - (1 - k) * 8], [200 + 4 * k, 278 - (1 - k) * 8], [200, 276.4 - (1 - k) * 8]]), o);
/* the roots of the whiskers */
const whiskerDots = (F, k = 1, y = 263) => path([[13, 0], [19, -2.4], [18, 4]].flatMap(([d, e]) => [-1, 1].map(s => disc(CX + s * d * k, y + e, .95))).join(''), { fill: isLight(F.sub) ? mix(F.line, F.sub, .35) : lighten(F.sub, .4), opacity: .8 });
const TOON_FACE = {
  fox: (ctx, st, F) => path(S(foxMask), { fill: F.sub }),
  wolf: (ctx, st, F) => {
    const mask = S([[200, 252], [208, 246], [213, 239, 1], [220, 234], [238, 231.4], [257, 233], [265, 242, 1], [270, 237.4], [279, 244, 1], [283, 238], [290, 231.4, 1], [297, 234.4], [306, 226], [340, 216], [340, 330], [200, 330]]);
    // a dark blaze down the forehead, its edges broken up by the lie of the fur
    const blaze = S([[200, 110, 1], [214, 112], [221, 122], [217.6, 133, 1], [220, 136], [214.6, 150, 1], [215.4, 154], [209, 168, 1], [208.6, 174], [200, 197, 1]]), c = mix(F.main, F.acc, .45);
    return path(mask, { fill: F.sub }) + path(blaze, { fill: c }) + ln('M192,128Q190,142 193,156M208,128Q210,142 207,156M200,140V170', mix(F.main, F.acc, .75), 1.5, { opacity: .5 }) + path(claws([[96, 150, 74, 158, 8, 3], [101, 171, 80, 176, 7, 2]]), { fill: c, opacity: .75 });
  },
  tiger: (ctx, st, F) => {
    const mask = S([[200, 250], [209, 244], [217, 237, 1], [236, 232.4], [258, 233.4], [272, 245, 1], [280, 238.4], [292, 234, 1], [304, 226], [340, 216], [340, 330], [200, 330]]);
    // the crown carries the old 王 of the tiger: a stroke down the middle, curved bars falling away either side
    const marks = claw(200, 108, 200, 164, 10, 0) + claws([[13, 113, 18, 148, 8, 3], [31, 117, 40, 147, 9, 4], [53, 126, 60, 149, 8, 4], [3, 152, 21, 163, 5.4, -3], [94, 158, 70, 168, 9.6, 5], [102, 180, 76, 187, 9.6, 4], [106, 202, 87, 205, 7.6, 3]]);
    const cheek = claws([[132, 229, 100, 240, 8, 4], [126, 247, 98, 254, 7.4, 3], [116, 267, 94, 267, 7, 2]]);
    return path(mask, { fill: F.sub }) + path(marks + cheek, { fill: F.acc }) + whiskerDots(F, 1.1, 262);
  },
  cat: (ctx, st, F) => {
    const pal = st.fur, a = F.acc;
    let m = '';
    if (pal.points) m += path(S([[200, 214], [214, 217], [232, 229], [244, 245], [246, 262], [236, 279], [216, 290], [200, 292]]), { fill: a, opacity: .9 });
    if (pal.stripes) m += path(claw(200, 111, 200, 157, 7.6, 0) + claws([[11, 116, 14, 146, 6.4, 2], [23, 119, 30, 141, 5.6, 3], [98, 178, 76, 184, 7.4, 4], [102, 199, 84, 202, 6.4, 3], [119, 232, 94, 238, 7, 4], [113, 249, 92, 253, 6, 2]]), { fill: a, opacity: .92 });
    return m + muzzlePuffs(ctx, F, pal.points ? .85 : 1) + whiskerDots(F, pal.points ? .85 : 1, 265);
  },
  bunny: (ctx, st, F) => muzzlePuffs(ctx, F, .92) + path(S([[200, 118], [207, 122], [209, 138], [205, 156], [200, 164, 1]]), { fill: lighten(F.main, .4), opacity: .4 }),
  bear: (ctx, st, F) => {
    const pal = st.fur;
    let m = '';
    // a panda's patches slant down and out from the eyes
    if (pal.panda) for (const s of [-1, 1]) m += path(smooth([[21, 208], [38, 190], [58, 191], [73, 209], [80, 232], [73, 252], [57, 257], [40, 248], [24, 232]].map(([d, y]) => [CX + s * d, y])), { fill: F.acc });
    return m + muzzle(ctx, F, S([[200, 233], [219, 235.6], [233, 245], [239.6, 260], [236, 276], [222, 288], [200, 292]]));
  },
  deer: (ctx, st, F) => {
    const pal = st.fur, dk = mix(F.main, F.acc, .3);
    // a darker bridge from the forehead to the nose, cream round the inner corners of the eyes
    let m = path(S([[200, 126, 1], [205, 140], [207.6, 164], [210, 196], [211, 224], [208, 242], [200, 246]]), { fill: dk, opacity: .62 });
    m += path([-1, 1].map(s => smooth([[13, 214, 1], [18, 203], [27, 197], [19, 212], [18, 226], [22, 240, 1], [14, 232]].map(([d, y, c]) => [CX + s * d, y, c]))).join(''), { fill: F.sub, opacity: .85 });
    m += muzzle(ctx, F, S([[200, 238], [214, 240], [227, 249], [233, 262], [230, 277], [218, 287.6], [200, 291]]));
    if (pal.spots) m += path([[24, 137, 3.2], [36, 147, 4.2], [51, 151, 3.4], [21, 152, 2.6], [44, 163, 2.6], [63, 163, 2.8], [33, 166, 2]].flatMap(([d, y, r]) => [-1, 1].map(s => disc(CX + s * d, y + (s > 0 ? .8 : 0), r))).join(''), { fill: lighten(F.sub, .3) });
    return m;
  },
};

/* the soft brown (or, on dark fur, pale) line that fur is drawn with inside its contour */
const furLine = c => { const [h, s, l] = toHsl(c); return l > .55 ? mix(withL(c, l * .72), '#a0643c', .4) : lighten(c, .3); };
/* ink showing from under a shape on the side away from the light (what paint() does for clothes) */
const underInk = (sid, lc, sw, o = {}) => LITE ? '' : use(sid, { fill: lc, stroke: lc, 'stroke-width': r2(sw * .86), 'stroke-linejoin': 'round', transform: `translate(${r2(sw * .2)},${r2(sw * .27)})`, ...o });
function drawToonHead(ctx, st, F) {
  const sp = SPECIES[st.species];
  const kind = TOON_HEADS[st.species] ? st.species : 'fox';
  const tuft = toonTuft(st, kind);
  const d = toonHeadPath(kind, tuft.id, tuft.pts);
  const sid = ctx.shape(d);
  let m = TOON_FACE[kind] ? TOON_FACE[kind](ctx, st, F) : '';
  // shade: a crescent under the jaw, deeper on the right where the cheek turns away, and a nick under every tuft
  m += rimShade(ctx, d, .1, { dx: 5, dy: 4.6 }) + path(S([[200, 281.5], [226, 280.5], [250, 276], [272, 269], [290, 262], [312, 262], [312, 330], [200, 330]]), shadowFill(.055));
  let s = underInk(sid, F.line, 2.7) + g(use(sid, { fill: softFill(ctx, F.main) }) + m, { 'clip-path': ctx.clipUse(sid) });
  s += edgeLight(d, F.main, { sw: 2.7, h: 1.1, op: .5 }) + use(sid, { fill: 'none', stroke: F.line, 'stroke-width': 2.7, 'stroke-linejoin': 'round' });
  // little fur flicks on spiky cheeks; whiskers
  if (['fox', 'wolf', 'tiger'].includes(kind)) s += ln('M274,246.5Q283,247 291,250.5M126,246.5Q117,247 109,250.5M281,254.5Q287,255 293,257.5M119,254.5Q113,255 107,257.5', furLine(F.sub), 1.7);
  else s += ln({ cat: 'M280,239Q288,240 294,244M284,247Q290,248.6 294,251.6', bunny: 'M282,246Q288,249 291,254M276,254Q281,257 283,261', bear: 'M286,238Q292,242 294,248M281,248Q286,252 287,257', deer: 'M277,241Q285,241 291,244M276,250Q282,251.6 285,255' }[kind].replace(/M[^M]+/g, q => q + q.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, x, y) => r1(400 - x) + ',' + y)), darken(F.main, .22), 1.7, { opacity: .6 });
  // a few hairs lying over the forehead
  s += ln('M226,136Q234,141 239,149M238,133Q247,139 252,147M174,136Q166,141 161,149M162,133Q153,139 148,147', darken(F.main, .16), 1.5, { opacity: kind === 'tiger' || st.fur.stripes || st.fur.spots ? 0 : .4 });
  if (sp.whiskers) {
    const wc = isLight(F.sub) ? F.line : lighten(F.sub, .4);
    let w = '';
    for (const s2 of [-1, 1]) {
      const X = x => CX + s2 * (x - CX);
      w += `M${X(230)},257L${X(266)},250M${X(231)},263L${X(269)},264M${X(229)},269L${X(263)},278`;
    }
    s += ln(w, wc, 1.3, { opacity: .55 });
  }
  return s + (tuft.over ? tuft.over(ctx, st, F, sid) : '');
}
/* tuft on top of the head: the species default, or a fur-tuft style the player picked (see hair.js) */
function toonTuft(st, kind) {
  const hat = st.wear && st.wear.hat && ITEM_INDEX.hat[st.wear.hat.id];
  if (hat && hat.covers) return { id: '_hat', pts: [], over: null };   // no top tuft under a hat
  if (st.hair && HAIR_STYLES[st.hair.id]) return { id: '_hat', pts: [], over: null };   // the hairstyle covers the top of the head
  return { id: '', pts: null, over: null };
}

/* ---------- ears (drawn in head coordinates; left ear = mirror) ---------- */
const circlePts = (cx, cy, r, n = 16, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
/* outline, inner: the ear and its hollow. fold: the near edge of the hollow, curling over it. fluff: tufts of fur growing out
   of the hollow, their tips pointing up and out. cap: a dark tip, back: marks on the back of the ear showing at the rim */
const TOON_EARS = {
  fox: {
    outline: [[281.4, 42.6], [290.4, 46], [299.8, 60], [307.4, 80], [313, 104], [316.4, 128], [316.8, 146], [314, 166], [307.4, 188], [300, 206], [276, 212], [240, 190], [223, 146], [223.6, 122], [225.6, 105.4, 1],
      [240.2, 83.4], [256.4, 63.6], [271.6, 48]],
    cap: [[214, 81], [237.4, 90.8], [258.6, 100.2], [270, 118], [300.4, 127.8], [314.6, 134.4], [340, 146], [340, 0], [214, 0]],
    inner: [[281.4, 65.6, 1], [290.6, 84], [297, 106], [300.6, 128], [301.4, 151], [299.8, 172], [295, 192], [268, 200], [248, 170], [249.4, 140], [255.2, 112], [266.4, 86]],
    fold: [[281.4, 65.6], [266.4, 86], [255.2, 112], [249.4, 140], [248, 170]],
    fluff: [[253, 121], [263, 110], [278.4, 101.6, 1], [277.4, 114], [270.4, 125.6, 1], [281, 126], [293.4, 131.4, 1], [289, 141], [280.4, 149, 1], [290, 152.6], [298.6, 161, 1], [293, 168], [286, 174, 1], [292, 184], [294, 194, 1], [262, 204, 1], [244, 172, 1]],
    pivot: [266, 160], scale: 1,
  },
  wolf: {
    outline: [[268, 60], [272.5, 57, 1], [277, 61], [287, 80], [296, 103], [303, 128], [307, 152], [305, 175], [292, 192], [264, 183], [244, 152], [240, 126], [247, 103], [257, 81]],
    cap: [[226, 90], [256, 94], [274, 102], [287, 113], [299, 132], [311, 142], [340, 148], [340, 0], [226, 0]],
    inner: [[272, 76, 1], [280, 96], [287, 119], [292, 143], [293, 166], [286, 184], [268, 182], [255, 151], [255, 124], [262, 99]],
    fold: [[271, 78], [264, 96], [258, 117], [255, 140]],
    fluff: [[256, 124], [262, 114], [273.6, 105, 1], [273, 117], [268, 127, 1], [277, 127], [286.6, 132.6, 1], [282.4, 142], [276, 148.6, 1], [284, 152], [291, 160.6, 1], [286, 166.6], [281, 172, 1], [285, 182, 1], [262, 186, 1], [250, 152, 1]],
    pivot: [270, 160], scale: 1.04,
  },
  tiger: {
    outline: [[248, 150], [252, 124], [261, 105], [276, 94], [293, 93], [306, 102], [313, 119], [312, 141], [303, 162], [282, 172], [260, 166]],
    inner: [[262, 150], [266, 128], [275, 113], [288, 108], [299, 115], [302, 130], [299, 148], [287, 160], [271, 158]],
    fluff: [[262, 136], [270, 126], [281.6, 119.4, 1], [281, 129.6], [276.4, 137.6, 1], [285, 137], [296, 141.6, 1], [291, 149], [284, 154.6, 1], [290, 160, 1], [270, 168, 1], [256, 152, 1]],
    back: 'M300,96Q312,106 314,124L306.4,122Q304,108 295,101ZM262,106Q270,98 280,94.6L281,100Q272,103 266,111Z',
    pivot: [276, 150], scale: 1,
  },
  cat: {
    outline: [[236, 152], [242, 125], [252, 101], [264, 81], [273, 66, 1], [282, 82], [291, 105], [298, 131], [302, 158], [295, 178], [268, 170], [247, 162]],
    inner: [[250, 150], [256, 125], [264, 105], [272, 88, 1], [279, 106], [286, 130], [290, 156], [281, 168], [261, 162]],
    fold: [[272, 88], [264, 105], [256, 125], [250, 150]],
    fluff: [[251, 142], [256, 131], [267, 121.4, 1], [267.4, 132], [264, 141, 1], [272, 140], [282, 146, 1], [277.4, 153], [271, 158, 1], [279, 163, 1], [262, 172, 1], [244, 154, 1]],
    pivot: [268, 160], scale: 1,
  },
  bunny: {
    outline: [[222, 152], [219, 112], [220, 74], [226, 42], [236, 20], [249, 12], [261, 20], [268, 42], [271, 75], [269, 112], [263, 148], [246, 162]],
    inner: [[233, 148], [231, 112], [232, 78], [237, 49], [244, 31], [251, 29], [256, 46], [258, 78], [257, 112], [252, 146]],
    fold: [[245, 30], [237.4, 49], [232.4, 78], [231.4, 112], [233, 146]],
    fluff: [[229, 122], [234, 112], [242.6, 103, 1], [243.6, 113], [241.4, 121, 1], [248, 118], [257, 120, 1], [254, 128], [249, 134, 1], [256, 138, 1], [250, 156, 1], [232, 156, 1]],
    veins: 'M250,44Q247,64 247.6,84M243,60Q240,76 240.4,92',
    pivot: [244, 150], scale: 1,
  },
  bear: {
    outline: [[252, 130], [252.6, 116], [259, 104.6], [270, 98.6], [283, 98.4], [295, 104], [302.6, 114.6], [304.8, 128], [301, 141], [291, 150], [277, 153], [262, 146]],
    inner: [[264.6, 134], [266, 122], [273, 114.4], [283, 113.4], [292, 119], [295.4, 129.4], [292, 140], [282, 146], [271, 143.6]],
    fluff: [[263, 133], [268, 126], [277, 122.6, 1], [277.4, 130], [274.4, 135.6, 1], [281, 134], [289, 137, 1], [285, 143, 1], [276, 152, 1], [262, 146, 1]],
    pivot: [278, 140], scale: 1, round: true,
  },
  deer: {
    outline: [[286, 182], [299, 169], [317, 162], [335, 163], [350, 171, 1], [335, 187], [316, 196], [298, 198]],
    inner: [[297, 182], [311, 174], [327, 171], [341, 174, 1], [328, 183], [313, 189], [299, 189]],
    fluff: [[293, 176], [304, 173.6], [317, 174.6, 1], [311, 178], [308, 181.4, 1], [316, 181.6], [323.6, 184.4, 1], [314, 187.4], [304, 192, 1], [290, 192, 1]],
    cap: [[333, 140], [336, 164], [333, 172], [338, 180], [331, 196], [370, 200], [370, 140]],
    pivot: [296, 186], scale: 1,
  },
};
function drawToonEars(ctx, st, F) {
  const sp = SPECIES[st.species], pal = st.fur;
  const key = TOON_EARS[st.species] ? st.species : 'fox';
  const E = TOON_EARS[key];
  const sid = ctx.shape(smooth(E.outline));
  const lc = F.line;
  const earCol = pal.panda || pal.points ? F.acc : F.main;
  const innerCol = pal.panda ? lighten(F.acc, .14) : F.inner;
  const hollow = smooth(E.inner), deepen = shiftPath(hollow, 5.4, 4.6);
  let inner = E.cap ? path(key === 'deer' ? smooth(E.cap) : poly(E.cap) + 'Z', { fill: key === 'deer' ? mix(F.main, F.acc, .55) : F.acc }) : '';
  if (E.back) inner += path(E.back, { fill: F.acc });
  // the hollow is deepest behind the edge that curls over it
  inner += g(path(hollow, { fill: softFill(ctx, innerCol) }) + path(hollow + deepen, shadowFill(.13, { 'fill-rule': 'evenodd' })) + (E.veins ? ln(E.veins, shadeOf(innerCol, .2), 1.6, { opacity: .6 }) : ''), { 'clip-path': ctx.clip(hollow) });
  if (E.fluff) { const c = key === 'bunny' || key === 'cat' || key === 'bear' && !pal.panda ? lighten(mix(F.sub, F.main, .12), .2) : key === 'deer' ? F.sub : lighten(innerCol, .35), f = smooth(E.fluff); inner += path(f, shadowFill(.12, { transform: 'translate(1,1.6)' })) + path(f, { fill: c }) + ln(smooth(E.fluff.slice(0, -2), false), furLine(c), 1.8); }
  if (E.fold) inner += ln(smooth(E.fold, false), lc, 2.2, { pen: false });
  const [px, py] = E.pivot, k = E.scale || 1;
  const one = g(underInk(sid, lineOf(earCol), 2.7) + g(use(sid, { fill: earCol }) + inner, { 'clip-path': ctx.clipUse(sid) }) + edgeLight(smooth(E.outline), E.cap ? F.acc : earCol, { sw: 2.7, op: .5 }) + use(sid, { fill: 'none', stroke: lineOf(earCol), 'stroke-width': 2.7, 'stroke-linejoin': 'round' }),
    { transform: `translate(${px},${py}) scale(${k}) translate(${-px},${-py})` });
  let s = g(one, { class: 'ear earR', style: `transform-origin:${px}px ${py}px` })
    + g(g(one, { transform: `translate(${2 * CX},0) scale(-1,1)` }), { class: 'ear earL', style: `transform-origin:${mirX(px)}px ${py}px` });
  if (sp.antlers) s = toonAntlers(F, ctx) + s;
  return s;
}
/* antlers behind the head: a curved beam and three tines, each tapering to a pale tip; velvet still dark at the root */
function toonAntlers(F, ctx) {
  const c = F.antler, lc = lineOf(c), root = mix(c, '#7a5234', .42);
  const B = [[[230.6, 137], [230, 110], [245, 92], [251, 55], 5.4, 1.9], [[234.6, 107], [245, 104], [264, 100], [273, 77], 4, 1.4], [[246, 84], [239, 76], [233, 66], [232, 47], 3.5, 1.3], [[250, 71], [258, 66], [265, 58], [267, 43], 3, 1.2]];
  const spn = B.map(([a, b, d, e]) => sampleBezier(a, b, d, e, 14)), D = B.map(([, , , , w0, w1], i) => tube(spn[i], t => lerp(w0, w1, t * t * .5 + t * .5), 'round', 'round')).join('');
  ctx.def('antler', `<linearGradient id="__ID__" gradientUnits="userSpaceOnUse" x1="0" y1="134" x2="0" y2="46"><stop offset="0" stop-color="${root}"/><stop offset=".38" stop-color="${c}"/><stop offset="1" stop-color="${lighten(c, .45)}"/></linearGradient>`);
  const id = ctx.shape(D), side = spn.map((P, i) => { const N = normals(P), w = B[i][4]; return smooth(P.map((p, k) => [p.x - N[k].x * w * .5 * (N[k].x < 0 ? -1 : 1) * -1, p.y - N[k].y * w * .5 * (N[k].x < 0 ? -1 : 1) * -1]), false); }).join('');
  const one = use(id, { fill: lc, stroke: lc, 'stroke-width': 5.2, 'stroke-linejoin': 'round' }) + g(use(id, { fill: ctx.url('antler') }) + path(side, { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': 3, opacity: shadowAt(.12), style: MULTIPLY }) + ln('M231,128Q231,112 236,102M243,88Q247,76 248.6,64', lighten(c, .7), 1.5, { opacity: .85 }) + ln('M226,126Q231,128 236,126M228,119Q232,121 237,118.6', darken(root, .25), 1.4, { opacity: .7 }), { 'clip-path': ctx.clipUse(id) });
  return one + g(one, { transform: `translate(${2 * CX},0) scale(-1,1)` });
}

/* ---------- plush tail with a layered cream tip (silhouette traced from the reference) ---------- */
const TOON_TAILS = {
  /* measured on the outfit reference: a teardrop leaning right, tip up at elbow height, tufts breaking the outline;
     cream above and shade below, both ending in curved flames of fur (points marked 1 are their tips) */
  fox: {
    shape: [[-69.7, -57.6, 1], [-86.7, -46.8], [-100.2, -34.2], [-106.4, -25], [-110.2, -14.6, 1], [-109.6, -27, 1], [-117, -17.6], [-123.2, -4], [-126.8, 10], [-127.4, 25], [-123.6, 41], [-115, 57], [-102.6, 72.6], [-90, 82.8],
      [-76, 88, 1], [-86, 90, 1], [-70.6, 95.6], [-54.4, 98], [-36.4, 95], [-20.2, 87.4], [2, 72], [12, 40], [6, 6], [-16, 4], [-29, 7], [-48, -5], [-63.4, -21], [-69.6, -33.4], [-72.4, -46]],
    cream: [[-150, 14], [-125.4, 22.5], [-118.6, 33.6], [-105.6, 45.6, 1], [-107, 32], [-102, 19.2, 1], [-93.4, 28.6], [-79.4, 36, 1], [-83, 19], [-80.4, 1, 1], [-71.4, 12.4], [-59.6, 27.4, 1], [-60.4, 12], [-54.4, -1.6, 1], [-47.6, 6],
      [-39, 11.6, 1], [-39.6, 2], [-34, -9, 1], [-30, -120, 1], [-150, -120, 1]],
    shade: [[-150, 30, 1], [-120.4, 50.4], [-106.6, 65.8], [-86.8, 74.6], [-65.6, 76, 1], [-71, 67.2], [-73.4, 56.4, 1], [-63.4, 60], [-50.4, 61, 1], [-43.8, 53], [-32.6, 45.6], [-22, 34.4], [12, 14, 1], [30, 14, 1], [30, 140, 1], [-150, 140, 1]],
    hairs: [['c', 'M-84,-38Q-95,-27 -101,-15M-79,-26Q-88,-16 -92,-5M-112,3Q-117,13 -117,23M-73,-14Q-78,-8 -80,-1'], ['m', 'M-112,48Q-106,57 -98,62.6M-92,45Q-88,54 -80,59.6M-68,38Q-66,46 -58,51.4M-44,24Q-42,32 -35,36.6']],
    soft: true,
  },
  /* wolf: bushy brush held low, curling out at the dark tip */
  wolf: {
    shape: [[12, -14], [-14, -18], [-40, -10], [-64, 8], [-82, 30], [-88, 38, 1], [-86, 44, 1], [-97, 62], [-104, 88], [-103, 104, 1], [-99, 110, 1], [-100, 128],
      [-95, 146], [-86, 163], [-76, 178, 1], [-70, 160], [-60, 138], [-56, 132, 1], [-50, 128, 1], [-42, 106], [-28, 80], [-12, 54], [2, 32], [16, 12]],
    tip: [[-140, 108, 1], [-108, 107], [-101.6, 128, 1], [-97, 113], [-88, 101, 1], [-83.6, 116], [-77, 131, 1], [-72.6, 114], [-65, 103, 1], [-61, 116], [-55, 126, 1], [-48, 112], [-30, 106, 1], [-30, 220, 1], [-140, 220, 1]],
    shade: [[0, 40, 1], [-10, 54], [-24, 66, 1], [-22, 76], [-38, 94, 1], [-38, 104], [-52, 126, 1], [-56, 142], [-74, 178, 1], [-30, 190, 1], [40, 140, 1], [40, 20, 1]],
    hairs: [['m', 'M-86,52Q-94,68 -95,82M-73,38Q-80,52 -82,66M-58,30Q-64,44 -66,58M-44,40Q-50,54 -56,64M-70,74Q-74,84 -75,94'], ['t', 'M-90,122Q-90,138 -84,150M-74,136Q-76,150 -73,160']],
    soft: true,
  },
};
function drawToonTail(ctx, st, F, A) {
  const sp = SPECIES[st.species];
  const T = TOON_TAILS[sp.tail] || TOON_TAILS.fox;
  const d = smooth(T.shape), sid = ctx.shape(d), area = P => T.soft ? smooth(P) : poly(P) + 'Z';
  let m = path(area(T.shade), shadowFill(.15));
  // where the cream begins the coat lightens first: a thin pale rim under its edge
  if (T.cream) m += path(area(T.cream), { fill: 'none', stroke: lighten(F.main, .34), 'stroke-width': 3.2, 'stroke-linejoin': 'round' }) + path(area(T.cream), { fill: F.sub });
  if (T.tip) m += path(area(T.tip), { fill: 'none', stroke: mix(F.main, F.acc, .3), 'stroke-width': 3.4, 'stroke-linejoin': 'round' }) + path(area(T.tip), { fill: mix(F.main, F.acc, .65) });
  for (const [k, h] of T.hairs || []) m += ln(h, k === 'c' ? furLine(F.sub) : k === 't' ? lighten(mix(F.main, F.acc, .65), .2) : darken(F.main, .2), 1.6, { opacity: k === 'c' ? .75 : .55 });
  let s = underInk(sid, F.line, 2.7) + g(use(sid, { fill: softFill(ctx, F.main) }) + m + rimShade(ctx, d, .1, { dx: 4.4, dy: 4 }), { 'clip-path': ctx.clipUse(sid) }) + edgeLight(d, T.cream ? F.sub : F.main, { sw: 2.7, op: .6, col: T.cream ? '#fffaf0' : null });
  s += use(sid, { fill: 'none', stroke: F.line, 'stroke-width': 2.7, 'stroke-linejoin': 'round' });
  return g(g(s, { transform: `translate(${A.x},${A.y})` }), { class: 'tail', style: `transform-origin:${A.x}px ${A.y}px` });
}

/* ---------- long thin tails (cat, tiger): S-curve rising beside the body, rings drawn as chevron bands ---------- */
function drawToonLongTail(ctx, st, F, A) {
  const sp = SPECIES[st.species], pal = st.fur;
  const tiger = sp.tail === 'tiger';
  const w = tiger ? 11.5 : 10;
  // st.tailUp: held straight up with the tip hooked over, the way a pleased cat carries it
  const spn = st.tailUp ? sampleBezier({ x: 2, y: 4 }, { x: -92, y: 40 }, { x: -92, y: -70 }, { x: -76, y: -158 }, 40)
    : sampleBezier({ x: 2, y: 4 }, { x: -78, y: 44 }, { x: -132, y: -12 }, { x: -112, y: -104 }, 40);
  const wf = t => t < .1 ? lerp(w * .8, w, t / .1) : t > .86 ? w * Math.sqrt(Math.max(0, 1 - Math.pow((t - .86) / .14, 2))) * .9 + w * .1 : w;
  const d = tube(spn, wf, 'round', 'round');
  const sid = ctx.shape(d);
  const N = normals(spn), n = spn.length - 1;
  // band across the tail from t0 to t1, its edges bent into a shallow chevron pointing at the root
  const band = (t0, t1) => {
    const i0 = Math.round(t0 * n), i1 = Math.min(n, Math.round(t1 * n));
    const edge = (i, k) => { const W = w + 6; return [[spn[i].x + N[i].x * W, spn[i].y + N[i].y * W], [spn[i].x - N[i].tx * k, spn[i].y - N[i].ty * k], [spn[i].x - N[i].x * W, spn[i].y - N[i].y * W]]; };
    const mid = []; for (let i = i0 + 1; i < i1; i++) mid.push(i);   // along the bend, or a long band would cut straight across it
    const a = edge(i0, 4), b = i1 >= n ? [[spn[n].x + N[n].x * 30 + N[n].tx * 30, spn[n].y + N[n].y * 30 + N[n].ty * 30], [spn[n].x - N[n].x * 30 + N[n].tx * 30, spn[n].y - N[n].y * 30 + N[n].ty * 30]] : edge(i1, 4).reverse();
    const side = (i, k) => [spn[i].x + N[i].x * (w + 6) * k, spn[i].y + N[i].y * (w + 6) * k];
    return poly([...a, ...mid.map(i => side(i, -1)), ...b, ...mid.reverse().map(i => side(i, 1))]) + 'Z';
  };
  let m = '';
  // hard shadow on the inner side
  const sh = [];
  for (let i = 0; i <= n; i++) sh.push([spn[i].x - N[i].x * w * .35, spn[i].y - N[i].y * w * .35]);
  for (let i = n; i >= 0; i--) sh.push([spn[i].x - N[i].x * (w + 8), spn[i].y - N[i].y * (w + 8)]);
  if (tiger) { for (const t of [.2, .34, .48, .62, .74]) m += path(band(t, t + .055), { fill: F.acc }); m += path(band(.86, 1), { fill: F.acc }); }
  else if (pal.points) m += path(band(.52, 1), { fill: F.acc });
  else if (pal.stripes) for (const t of [.3, .48, .66, .84]) m += path(band(t, t + .07), { fill: F.acc, opacity: .9 });
  m += path(poly(sh) + 'Z', shadowFill(.13));
  let s = underInk(sid, F.line, 2.7) + g(use(sid, { fill: F.main }) + m, { 'clip-path': ctx.clipUse(sid) }) + edgeLight(d, F.main, { sw: 2.7, op: .5 }) + use(sid, { fill: 'none', stroke: F.line, 'stroke-width': 2.7, 'stroke-linejoin': 'round' });
  return g(g(s, { transform: `translate(${A.x},${A.y})` }), { class: 'tail', style: `transform-origin:${A.x}px ${A.y}px` });
}

/* ---------- fur gloves / socks with a zigzag edge ---------- */
function armUpperD(arm, K, a, wf) {
  const T = armTube(arm, K, 0, a, t => wf(t) + 4, 'round', 'flat');
  const sp = T.sp, N = normals(sp), n = sp.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) { const w = T.width(i / (n - 1)); left.push([sp[i].x + N[i].x * w, sp[i].y + N[i].y * w]); right.push([sp[i].x - N[i].x * w, sp[i].y - N[i].y * w]); }
  // fur teeth pointing down the arm: 3 full teeth spanning exactly the arm, plus overshoot past the outline
  const e = sp[n - 1], Ne = N[n - 1], we = T.width(1), wa = wf(a / arm.len), teeth = 4, depth = 7, zig = [];
  zig.push([e.x + Ne.x * we, e.y + Ne.y * we]);
  for (let k = 0; k <= teeth * 2; k++) {
    const off = lerp(wa, -wa, k / (teeth * 2)), fwd = k % 2 ? depth : 0;
    zig.push([e.x + Ne.x * off + Ne.tx * fwd, e.y + Ne.y * off + Ne.ty * fwd]);
  }
  zig.push([e.x - Ne.x * we, e.y - Ne.y * we]);
  const w0 = T.width(0), n0 = N[0], cap = [];
  for (let k = 1; k < 6; k++) { const q = Math.PI * k / 6; cap.push([sp[0].x - n0.x * w0 * Math.cos(q) - n0.tx * w0 * Math.sin(q), sp[0].y - n0.y * w0 * Math.cos(q) - n0.ty * w0 * Math.sin(q)]); }
  return poly([...left, ...zig, ...right.reverse(), ...cap]) + 'Z';
}
function sockD(K, s, y0) {
  const X = dx => CX + s * dx;
  const e = legEdgeAt(K, y0, 2);
  const pts = [];
  const teeth = 3, depth = 9;
  for (let k = 0; k <= teeth * 2; k++) {
    const f = k / (teeth * 2);
    pts.push([X(lerp(e.i - 2, e.o, f)), y0 - (k % 2 ? depth : 0)]);
  }
  return poly([...pts, [X(e.o + 30), y0], [X(e.o + 30), 760], [X(e.i - 30), 760], [X(e.i - 30), y0]]) + 'Z';
}

/* ---- face.js ---- */
/* ===== face.js — eyes, brow spots, nose, mouth, blush ===== */
const EYE_STYLES = [
  { id: 'sparkle', name: '圆圆眼' },
  { id: 'boy', name: '少年' },
  { id: 'round', name: '豆豆眼' },
  { id: 'cat', name: '猫瞳' },
  { id: 'star', name: '星星眼' },
  { id: 'heart', name: '爱心眼' },
  { id: 'sleepy', name: '慵懒' },
  { id: 'happy', name: '眯眯眼' },
];
const EYE_COLORS = ['#43a4e5', '#4fc3f7', '#23928a', '#62b83f', '#c9a227', '#e9a23b', '#8a5a2a', '#e2577f', '#b07cff', '#7b5cf0', '#ff5b5b', '#3a3346'];
const EXPRESSIONS = [
  { id: 'smile', name: '微笑', mouth: 'smile', brow: 'soft', blush: 0 },
  { id: 'grin', name: '开心', mouth: 'grin', brow: 'up', blush: 1 },
  { id: 'fang', name: '得意', mouth: 'fang', brow: 'soft', blush: 0 },
  { id: 'shy', name: '害羞', mouth: 'shy', brow: 'worry', blush: 2 },
  { id: 'cool', name: '酷', mouth: 'smirk', brow: 'sharp', blush: 0 },
  { id: 'wow', name: '惊讶', mouth: 'o', brow: 'high', blush: 0 },
  { id: 'tongue', name: '调皮', mouth: 'tongue', brow: 'up', blush: 1 },
  { id: 'pout', name: '嘟嘴', mouth: 'pout', brow: 'worry', blush: 1 },
];
/* the face to draw: a passing mood { mouth, brow, blush } (customers reacting in the shop) or the chosen expression */
const faceOf = st => st.feel || EXPRESSIONS.find(e => e.id === st.expr) || EXPRESSIONS[0];
const EYE_C = { L: [152.5, 224], R: [247.5, 224] };
const INK = '#2c1418';

function drawEyes(ctx, st, F) {
  const style = st.eyes.style, col = st.eyes.color;
  return eyeOne(ctx, style, col, -1, F) + eyeOne(ctx, style, col, 1, F);
}
/* Eye in the reference style: tall rounded opening, iris pushed toward the nose,
   heavy upper lid with a small outer flick, thin full outline, one big highlight.
   Local coords: +x = outward (away from the nose), +y = down. */
function eyeOne(ctx, style, col, side, F) {
  const [ex, ey] = side > 0 ? EYE_C.R : EYE_C.L;
  const X = x => r1(ex + x * side), Yy = y => r1(ey + y);
  const P = pts => pts.map(p => [ex + p[0] * side, ey + p[1], p[2]]);
  const ink = INK;
  let s = '';
  if (style === 'happy') {
    s += ln(`M${X(-19)},${Yy(6)}Q${X(0)},${Yy(-15)} ${X(20)},${Yy(5)}`, ink, 5.4);
    s += ln(`M${X(20)},${Yy(5)}L${X(26)},${Yy(1)}`, ink, 3.2);
    return g(s, { class: 'eye' });
  }
  if (style === 'round') {
    s += ell(ex - 2 * side, ey + 4, 12.5, 15, { fill: ink });
    s += ell(ex - 5 * side, ey - 2, 4.6, 5.6, { fill: '#fff' }) + circ(ex + 2 * side, ey + 10, 2.2, { fill: '#fff' });
    return g(s, { class: 'eye' });
  }
  const boy = style === 'boy';
  const k = boy ? .9 : 1;                           // boys: a bit shorter, flatter lid
  const sy = y => y < 0 ? y * k : y * (boy ? .9 : 1);
  const open = [[22.5, -19.5], [1.5, -24.5], [-20.5, -18], [-22.8, 1.5], [-15, 20.5], [0, 24.5], [15, 18], [22, -1]].map(p => [p[0], sy(p[1])]);
  const scId = ctx.shape(smooth(P(open)));
  const clip = ctx.clipUse(scId);
  const deep = darken(col, .62), dark = darken(col, .42), light = lighten(col, .38), glow = lighten(col, .66);
  const icx = ex - 7 * side, icy = ey + (boy ? 1.2 : 1);
  const irx = boy ? 14.2 : 15.2, iry = boy ? 20.2 : 23;
  // iris: dark above under the lid, clear below, the two meeting in a soft wave; a pale rim of light along the bottom
  const gid = ctx.def('iris3-' + col.slice(1), `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${deep}"/><stop offset=".5" stop-color="${dark}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`)
    , gl = ctx.def('iris4-' + col.slice(1), `<linearGradient id="__ID__" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${glow}"/></linearGradient>`);
  const E = (u, v) => `${r1(icx + u * irx * side)},${r1(icy + v * iry)}`, iid = ctx.shape(`M${r1(icx - irx)},${icy}A${irx},${iry} 0 1 1 ${r1(icx + irx)},${icy}A${irx},${iry} 0 1 1 ${r1(icx - irx)},${icy}Z`);
  let iris = use(iid, { fill: `url(#${gid})` })
    + g(path(`M${E(-1.2, .06)}C${E(-.6, .2)} ${E(-.35, -.06)} ${E(.1, .02)}C${E(.5, .1)} ${E(.7, .02)} ${E(1.2, -.06)}L${E(1.2, 1.2)}L${E(-1.2, 1.2)}Z`, { fill: `url(#${gl})` })
      + path(`M${E(.5, .24)}L${E(.86, .16)}L${E(.66, .62)}L${E(.44, .56)}ZM${E(-.86, .3)}L${E(-.62, .34)}L${E(-.4, .7)}L${E(-.56, .74)}Z`, { fill: glow, opacity: .42 })
      + path(`M${E(-.62, .78)}Q${E(0, 1.06)} ${E(.62, .78)}Q${E(0, .92)} ${E(-.62, .78)}Z`, { fill: '#fff', opacity: .5 }), { 'clip-path': ctx.clipUse(iid) })
    + use(iid, { fill: 'none', stroke: darken(col, .74), 'stroke-width': 1.9 });
  const pcx = ex - 9 * side, pcy = ey - 1;
  const pupil = darken(col, .82);
  if (style === 'cat') iris += path(`M${r1(pcx)},${r1(pcy - 15)}Q${r1(pcx + 4.6)},${r1(pcy)} ${r1(pcx)},${r1(pcy + 15)}Q${r1(pcx - 4.6)},${r1(pcy)} ${r1(pcx)},${r1(pcy - 15)}Z`, { fill: pupil });
  else if (style === 'heart') iris += path(heartD(pcx, pcy + 1, 8.5), { fill: '#fff', opacity: .95 });
  else if (style === 'star') iris += path(starD(pcx, pcy + 1, 11, .45), { fill: '#fff' });
  else iris += ell(pcx, pcy + 1, boy ? 5.2 : 5.8, boy ? 10.2 : 12.2, { fill: pupil });
  // highlights sit toward the nose, like the reference: a big oval one, a small one across from it
  if (style !== 'heart' && style !== 'star') { const hx = ex - 12.2 * side, hy = ey - (boy ? 8.4 : 10.2); iris += ell(hx, hy, boy ? 3.6 : 4.2, boy ? 4.4 : 5.1, { fill: '#fff', transform: `rotate(${12 * side} ${r1(hx)} ${r1(hy)})` }) + circ(ex - 2.2 * side, ey + (boy ? 8.4 : 11), 1.7, { fill: '#fff', opacity: .9 }); }
  if (style === 'star') iris += path(starD(ex - 12 * side, ey - 11, 3.2, .4, 4), { fill: '#fff' });
  // the lid's shadow on the eyeball: a broad soft tone and a narrow deeper one right under the lashes
  const under = (dy, o) => path(smooth(P([[30, -40], [-30, -40], [-30, sy(-13) + dy], [-12, sy(-19) + dy], [6, sy(-20) + dy], [30, sy(-12) + dy]])), o);
  let shade = under(4.2, { fill: '#c9a9b4', opacity: .3 }) + under(.8, { fill: '#7a4152', opacity: .26 });
  if (style === 'sleepy') shade = path(`M${X(-32)},${Yy(-34)}L${X(32)},${Yy(-34)}L${X(32)},${Yy(-2)}Q${X(0)},${Yy(-7)} ${X(-32)},${Yy(-1)}Z`, { fill: F.main });
  s += use(scId, { fill: '#fffdfa' }) + g(iris + shade, { 'clip-path': clip });
  s += use(scId, { fill: 'none', stroke: ink, 'stroke-width': 1.7, 'stroke-linejoin': 'round' });
  // heavy upper lid (filled crescent) with the outer flick, its upper edge warmer where the light gets to it
  const ld = style === 'sleepy' ? 15 : 0;
  const lid = boy
    ? [[-22.6, -15.6], [-13, -21.6], [1.5, -24.6], [15.5, -21.8], [24.5, -18], [31.6, -16.2, 1], [24.4, -14.4], [15.8, -16.8], [1.5, -19.9], [-11, -17.9], [-21.8, -12.6, 1]]
    : [[-22, -18.5], [-11, -25.5], [1.5, -28], [16, -25], [25.5, -21.5], [32, -19.5, 1], [24.5, -17.5], [16, -20.5], [1.5, -23.5], [-10, -22], [-21, -16.5, 1]];
  const at = p => [p[0], p[1] + ld * (p[1] < -10 ? 1 : 0), p[2]];
  s += path(smooth(P(lid.map(at))), { fill: ink }) + ln(smooth(P(lid.slice(1, 5).map(at).map(p => [p[0], p[1] + 1.1])), false), '#7a3b34', 1.5, { opacity: .75 });
  // a lash at the outer corner
  if (!boy && style !== 'sleepy') s += path(smooth(P([[24.6, -21, 1], [28.6, -24.4], [33.4, -26, 1], [29.6, -22], [26.6, -19, 1]])), { fill: ink });
  // soft crease above the inner half of the lid
  if (style !== 'sleepy') s += ln(boy ? `M${X(-3)},${Yy(-29.6)}Q${X(-15)},${Yy(-28.4)} ${X(-22)},${Yy(-20.6)}` : `M${X(-4)},${Yy(-32.8)}Q${X(-16)},${Yy(-31.4)} ${X(-22)},${Yy(-23.6)}`, darken(F.main, .42), 1.6, { opacity: .75 });
  return g(g(s, { transform: `translate(${ex},${ey}) scale(1.15,1.12) translate(${-ex},${-ey})` }), { class: 'eye' });
}
function heartD(x, y, s) {
  return `M${r1(x)},${r1(y + s * .95)}C${r1(x - s * 1.7)},${r1(y - s * .15)} ${r1(x - s * .75)},${r1(y - s * 1.35)} ${r1(x)},${r1(y - s * .35)}C${r1(x + s * .75)},${r1(y - s * 1.35)} ${r1(x + s * 1.7)},${r1(y - s * .15)} ${r1(x)},${r1(y + s * .95)}Z`;
}
function starD(x, y, r, inner = .45, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * inner : r; d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * rr) + ',' + r1(y + Math.sin(a) * rr); }
  return d + 'Z';
}

/* brows are soft fur spots (like the reference), tilted by expression */
function drawBrows(st, F) {
  const ex = faceOf(st);
  const lumGap = Math.abs(toHsl(F.sub)[2] - toHsl(F.main)[2]);
  const c = lumGap > .08 ? F.sub : shadeOf(F.main, .16);
  let tilt = 12, dy = 0;
  if (ex.brow === 'up') { dy = -3; tilt = 14; }
  if (ex.brow === 'high') { dy = -7; tilt = 6; }
  if (ex.brow === 'sharp') { tilt = -14; dy = 3; }
  if (ex.brow === 'worry') { tilt = 26; dy = -1; }
  const one = side => {
    const [x0, y0] = side > 0 ? EYE_C.R : EYE_C.L;
    const cx = x0 - 6 * side, cy = y0 - 48 + dy;
    // an oval spot, a little fuller at the inner end
    const d = 'M-13.2,1.2C-12.4,-3.8 -4,-7.4 4,-7.1C10.6,-6.8 14,-3.4 13.6,.6C13.1,5 7,7.6 -.6,7.2C-8,6.8 -13.8,5 -13.2,1.2Z';
    return path(d, { fill: c, transform: `translate(${r1(cx)},${r1(cy)}) rotate(${tilt * side}) scale(${-side},1)` });
  };
  return one(-1) + one(1);
}

function noseInfo(st) {
  const sp = SPECIES[st.species];
  return sp.nose === 'big' ? { d: `M187,246Q200,240 213,246Q213,253 206,258Q200,262 194,258Q187,253 187,246Z`, my: 260, hx: 195, hy: 246 }
    : sp.nose === 'pink' ? { d: `M193,247Q200,244.5 207,247Q206.5,252 200,255Q193.5,252 193,247Z`, my: 255, hx: 197, hy: 247.5 }
      : { d: `M191.5,245Q200,242 208.5,245Q210,247.5 206.5,251.2Q202.4,255.6 200,255.6Q197.6,255.6 193.5,251.2Q190,247.5 191.5,245Z`, my: 255.5, hx: 196.4, hy: 246.2 };
}
function drawMouth(st, F) {
  const sp = SPECIES[st.species];
  const ex = faceOf(st);
  const N = noseInfo(st), my = N.my;
  const lc = INK;
  let s = '';
  const c = my + 6;     // centre cusp of the ω
  const omega = `M183,${c - .5}Q186.5,${c + 7} 191.5,${c + 7}Q197,${c + 7} 200,${c}Q203,${c + 7} 208.5,${c + 7}Q213.5,${c + 7} 217,${c - .5}`;
  const MOUTH_IN = '#7d2b45';
  switch (ex.mouth) {
    case 'smile': s += ln(omega, lc, 2.4);
      if (sp.teeth) s += path(`M195.6,${c + 5.2}h4.2v4.6q0,2 -2.1,2q-2.1,0 -2.1,-2zM200.2,${c + 5.2}h4.2v4.6q0,2 -2.1,2q-2.1,0 -2.1,-2z`, { fill: '#fff', stroke: lc, 'stroke-width': 1.1, 'stroke-linejoin': 'round' });
      break;
    case 'grin':
      s += path(`M185,${c - 1}Q192,${c + 5} 200,${c}Q208,${c + 5} 215,${c - 1}Q213,${c + 16} 200,${c + 18}Q187,${c + 16} 185,${c - 1}Z`, { fill: MOUTH_IN, stroke: lc, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
      s += path(`M191,${c + 13}Q200,${c + 6.5} 209,${c + 13}Q205,${c + 17.4} 200,${c + 17.4}Q195,${c + 17.4} 191,${c + 13}Z`, { fill: '#ff8aa5' });
      if (sp.teeth) s += path(`M196,${c + 1.6}h3.8v4.2h-3.8zM200.2,${c + 1.6}h3.8v4.2h-3.8z`, { fill: '#fff' });
      break;
    case 'fang': s += ln(omega, lc, 2.4) + path(`M204.4,${c + 5.6}L209.4,${c + 6.2}L206.6,${c + 11.6}Z`, { fill: '#fff', stroke: lc, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }); break;
    case 'shy': s += ln(`M189,${c + 3}Q191.6,${c} 194.4,${c + 3}Q197.2,${c + 6} 200,${c + 3}Q202.8,${c} 205.6,${c + 3}Q208.4,${c + 6} 211,${c + 3}`, lc, 2.2); break;
    case 'smirk': s += ln(`M186,${c + 3}Q193,${c + 7} 200,${c + 2}Q206,${c + 6} 214,${c - 3}`, lc, 2.4); break;
    case 'o': s += ell(200, c + 6, 5, 6.2, { fill: MOUTH_IN, stroke: lc, 'stroke-width': 2 }); break;
    case 'tongue': {
      // hangs from the right lobe of the ω: its top edge is that lobe (the mouth line covers it), only the hanging part is outlined
      const hang = `M213.1,${c + 5.1}Q213.6,${c + 15} 208.4,${c + 16}Q203.3,${c + 16} 203.6,${c + 5.25}`;
      s += path(`M203.6,${c + 5.25}Q205.75,${c + 7} 208.5,${c + 7}Q211,${c + 7} 213.1,${c + 5.1}` + hang.replace('M', 'L') + 'Z', { fill: '#ff8aa5' })
        + ln(hang, lc, 1.7) + ln(`M208.4,${c + 8.5}L208.6,${c + 12.5}`, '#e05a7d', 1.3) + ln(omega, lc, 2.4);
      break;
    }
    case 'pout': s += ln(`M197,${c}Q203.5,${c + 1} 200,${c + 4}Q203.5,${c + 7} 197,${c + 8}`, lc, 2.4); break;
  }
  return s;
}
function drawNose(st, F) {
  const N = noseInfo(st);
  const c = st.fur.nose || '#532521';
  // lit from above: a paler top, a soft glint left of the middle
  return path(N.d, { fill: c, stroke: INK, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + ell(200, N.hy - .1, (200 - N.hx) * 1.75, 1.7, { fill: lighten(c, .26), opacity: .8 }) + ell(N.hx + .4, N.hy + .5, 2.5, 1.25, { fill: '#fff', opacity: .72 });
}
function drawBlush(ctx, st) {
  const ex = faceOf(st);
  if (!ex.blush) return '';
  const gid = ctx.def('blush', `<radialGradient id="__ID__"><stop offset="0" stop-color="#ff6f9a" stop-opacity=".5"/><stop offset="1" stop-color="#ff6f9a" stop-opacity="0"/></radialGradient>`);
  let s = ell(146, 256, 15, 8, { fill: `url(#${gid})` }) + ell(254, 256, 15, 8, { fill: `url(#${gid})` });
  if (ex.blush > 1) {
    s += ell(146, 256, 14, 7, { fill: `url(#${gid})` }) + ell(254, 256, 14, 7, { fill: `url(#${gid})` });
    for (const x of [138, 146, 154, 246, 254, 262]) s += ln(`M${x + 2},251L${x - 2},260`, '#f0507d', 1.6, { opacity: .8 });
  }
  return s;
}

/* ---- hair_data.js ---- */
/* ===== hair_data.js — the hairstyles, in fox head coordinates =====
   HAIR_LOCKS: the six front styles, drawn by hand after the hairstyle reference sheet as locks lying one over the
   other, the furthest first. Points are [x, y] or [x, y, 1] for a corner. Of each lock:
     d     its shape
     o     the ink: runs of outline [how far it thins out at its start, at its end, points]; where a lock grows out of
           the fur there is none. Without o the whole outline is inked
     s     shade, t  thin strands [width, points], k  ink lines inside, like o
     dark  1: the inside of the hair, all of it in shade
   HAIR_BACK: the three long styles behind the head and body: d their outline, k strands running up from where locks
   part. Both tables are written by tools/hair/locks.py. ===== */
const HAIR_LOCKS = {
  // 慵懒中分
  curtain: [
    {"d":[[182.1,151.2,1],[186.3,139.4],[190.4,130.8],[196.7,127.2],[203.6,130.3],[209.3,137.2],[213.5,145.7],[214.6,154.2,1],[205.7,151.5],[193.2,148.8]],"dark":1,"o":[[0,10,[[182.1,149.7],[193.2,148.5],[205.4,151.5]]]],"t":[[1.5,[[187.0,140.1],[196.7,142.2],[205.4,150.8]]]]},
    {"d":[[213.5,154.2,1],[217.7,144.3],[224.6,136.7],[232.1,133.9],[239.1,138.6],[243.2,147.1],[244.9,155.0,1],[233.5,150.7],[223.1,151.9]],"dark":1,"o":[[10,0,[[222.4,152.1],[233.5,150.4],[244.9,154.6]]]],"t":[[1.5,[[223.1,151.4],[230.7,145.1],[240.7,143.6]]]]},
    {"d":[[187.4,83.2,1],[198.1,82.8],[209.9,87.8],[218.9,95.4],[224.5,104.7,1],[230.7,101.1],[240.4,99.2],[254.3,101.4],[268.2,109.2],[280.7,120.3],[290.4,134.2],[298.8,151.9],[307.1,166.1],[314.8,175.1],[323.8,180.1],[331.8,180.7],[338.8,177.9,1],[335.6,185.3],[328.6,190.8],[321.7,193.3],[313.4,194.3,1],[321.0,200.6],[329.3,204.0],[337.7,203.3],[345.3,199.2,1],[341.8,209.6],[330.7,220.0],[318.2,226.9],[304.3,228.8],[287.7,224.9],[273.8,217.2],[262.7,204.7],[255.4,190.8],[250.2,176.9],[246.0,160.3],[242.5,147.8],[238.4,139.4],[232.1,135.0],[225.2,137.6],[218.2,145.0],[214.1,153.8,1],[212.7,146.4],[208.8,138.1],[203.2,131.1],[196.7,128.3],[190.7,131.4],[186.3,140.1],[182.8,149.9],[176.6,164.4],[169.6,176.9],[159.9,189.4],[151.6,197.8],[143.2,204.0],[132.1,210.3],[119.6,215.1],[107.1,217.2],[93.2,216.1],[82.1,213.3],[72.4,211.7],[64.8,215.1],[60.4,221.4],[59.2,228.1,1],[53.8,220.7],[51.3,210.3],[55.2,200.6],[63.4,193.3],[74.5,190.6,1],[66.8,182.8],[59.9,173.5],[55.7,164.7,1],[61.3,168.9],[69.6,170.3],[80.7,167.5],[91.8,160.6],[101.6,151.9],[111.3,139.4],[119.6,125.6],[129.3,113.1],[141.8,101.9],[154.3,95.0],[166.8,90.8],[177.9,89.4],[189.1,90.3],[197.4,93.1,1],[193.5,88.1]],"s":[[[194.6,96.1,1],[202.9,98.5],[207.8,102.6],[212.0,110.3],[213.8,115.8],[215.2,104.7],[214.3,95.0,1],[218.6,99.9],[224.2,106.4,1],[230.7,104.0],[238.4,102.2,1],[227.9,109.6],[221.7,118.6],[218.2,128.3],[215.7,139.4,1],[213.4,128.3],[209.9,118.6],[204.3,108.9],[198.8,100.8]],[[57.1,169.3,1],[73.8,181.1],[91.8,181.8],[111.3,173.5],[129.3,160.3],[148.1,140.1,1],[141.8,157.5],[129.3,172.8],[121.0,180.4],[105.7,189.7],[87.7,193.6],[75.2,190.8],[62.7,181.1]],[[95.7,199.2,1],[115.4,200.3],[132.1,197.1],[143.2,188.1],[152.7,176.2,1],[148.1,185.3],[144.1,191.9],[157.1,188.1],[169.1,177.6,1],[159.9,190.8],[143.2,205.4],[129.3,211.4],[119.6,209.6],[107.1,206.4]],[[53.2,203.3,1],[64.1,207.2],[75.2,206.1],[90.4,210.6],[105.7,213.3],[121.0,210.8],[136.3,206.8,1],[132.1,211.0],[119.6,215.8],[107.1,218.1],[93.2,216.9],[82.1,214.2],[72.4,212.2],[65.4,215.1],[61.0,221.4],[59.2,228.3,1],[52.9,220.0],[50.7,210.3]],[[261.6,186.0,1],[268.2,197.8],[282.1,208.9],[298.8,214.4],[318.2,215.1],[332.1,210.3],[344.6,199.4,1],[341.8,210.3],[330.7,221.4],[318.2,228.3],[304.3,230.0],[287.7,226.2],[273.8,218.6],[262.7,206.1],[256.0,192.2]],[[280.0,153.3,1],[289.1,167.2],[300.2,179.7],[314.1,186.0],[330.7,184.6],[338.4,178.3,1],[334.9,186.7],[327.9,192.2],[321.7,193.9],[309.9,193.6],[298.8,186.0],[287.7,170.3]]],"t":[[2,[[151.6,134.2],[164.1,118.6],[175.2,109.6],[189.1,106.1],[200.2,110.3],[208.5,120.0],[213.2,129.7]]],[2,[[219.1,127.8],[227.9,118.6],[239.1,115.1],[250.2,118.6],[261.6,128.3]]],[1.9,[[129.3,172.1],[115.4,185.3],[95.7,199.2],[107.1,206.1],[119.6,209.6],[136.3,207.2]]]],"k":[[0,12,[[73.8,190.6],[80.0,191.9],[87.7,192.4]]],[0,10,[[314.3,194.4],[308.5,193.3],[302.2,189.2]]],[0,9,[[197.4,93.1],[202.7,96.7],[206.0,99.7]]],[0,8,[[224.5,104.7],[223.8,108.3]]]]},
  ],
  // 奶油旋卷
  swirl: [
    {"d":[[287.7,129.7,1],[292.5,131.8],[301.6,139.4],[308.5,151.9],[312.7,165.8],[315.2,179.3,1],[321.0,183.9],[328.6,184.4],[334.6,181.1,1],[332.9,190.8],[327.9,198.5],[320.7,203.6,1],[320.2,211.0],[314.9,219.3],[307.4,224.6,1],[300.2,217.2],[296.0,203.3],[291.8,192.2],[286.3,183.2],[280.7,174.9],[268.2,158.9],[254.3,153.3,1]],"o":[[0,16,[[291.8,131.4],[301.6,139.4],[308.5,151.9],[312.7,165.8],[315.2,179.3,1],[321.0,183.9],[328.6,184.4],[334.6,181.1,1],[332.9,190.8],[327.9,198.5],[320.7,203.6,1],[320.2,211.0],[314.9,219.3],[307.4,224.6,1],[300.2,217.2],[296.0,203.3],[291.8,192.2],[287.0,183.2]]]],"s":[[[280.7,174.9,1],[294.6,188.8],[309.9,194.7],[323.8,191.1],[333.5,181.9,1],[332.1,190.8],[326.6,199.9],[314.8,204.4],[302.9,197.8],[290.4,188.1]],[[291.8,191.1,1],[298.8,203.3],[307.1,208.9],[316.8,206.8],[320.7,203.6,1],[320.2,211.0],[314.9,219.3],[307.4,224.6,1],[300.2,217.2],[296.0,203.3]]],"k":[[14,0,[[280.7,174.4],[290.4,188.1],[302.9,198.5],[313.4,203.9],[320.7,203.6]]]],"t":[[2,[[268.8,159.2],[282.1,164.4],[296.0,169.4]]],[1.6,[[275.2,165.8],[282.1,169.3],[287.9,175.8]]],[1.7,[[300.4,168.3],[307.1,174.2],[313.4,179.0]]]]},
    {"d":[[268.2,104.7,1],[279.3,111.7],[287.7,120.0],[292.5,131.1],[291.1,140.8],[285.6,149.2],[273.8,154.7],[262.7,154.0],[254.1,153.1,1],[259.9,135.3],[266.8,120.0]],"o":[[0,14,[[269.6,106.1],[279.3,111.7],[287.7,120.0],[292.5,131.1],[291.1,140.8],[285.6,149.2],[273.8,154.7],[262.7,154.0],[254.1,153.1]]]],"s":[[[291.0,131.1,1],[287.7,142.2],[279.3,148.5],[268.2,151.2],[258.5,153.1,1],[273.8,155.3],[286.0,149.7],[292.1,141.1]],[[269.9,111.7,1],[275.2,115.8],[275.2,129.7],[268.2,143.6],[259.9,153.3,1],[254.3,153.3,1],[265.4,135.3]]]},
    {"d":[[87.7,161.0,1],[81.4,167.2],[79.8,179.7],[82.8,191.7,1],[91.8,190.8],[104.3,181.1,1],[96.0,167.2]],"o":[[0,0,[[86.6,161.7],[81.4,167.2],[79.8,179.7],[82.8,191.7]]]],"s":[[[82.4,182.8,1],[87.7,188.9],[94.9,187.5,1],[90.4,192.8],[82.4,192.8]]]},
    {"d":[[67.1,180.8,1],[70.7,187.5],[76.8,191.9],[83.2,193.2],[91.8,190.8],[107.1,185.3,1],[108.5,199.2],[103.6,213.1,1],[100.2,220.0],[93.9,225.0,1],[84.9,220.0],[76.6,213.1],[70.3,203.3],[66.8,190.8]],"o":[[14,0,[[94.9,188.1],[89.1,192.2],[83.2,193.2],[76.8,191.9],[70.7,187.5],[67.1,180.8,1],[66.8,190.8],[70.3,203.3],[76.6,213.1],[84.9,220.0],[93.9,225.0,1],[100.2,220.0],[103.6,213.1]]]],"s":[[[67.7,192.2,1],[76.6,204.7],[87.7,211.0],[104.1,211.9,1],[101.6,218.6],[93.9,225.0,1],[84.9,220.0],[76.6,213.1],[70.3,203.3]]],"t":[[1.8,[[110.2,188.1],[107.1,197.8],[103.2,205.4],[102.9,211.7]]]]},
    {"d":[[161.3,75.8],[155.7,89.4],[150.2,99.2],[141.8,107.5],[130.7,114.2],[121.0,117.9],[109.9,121.4],[100.2,127.6],[91.8,136.0],[86.3,147.8],[85.3,160.3],[87.7,170.0],[94.6,179.7],[105.7,186.0],[119.9,187.8,1],[129.3,192.9],[142.1,196.0,1],[136.3,186.7],[135.6,176.9],[138.4,167.2],[144.6,159.6],[154.3,155.0],[166.8,154.0],[176.6,156.1],[189.1,160.3],[202.9,163.3],[216.8,164.2],[230.7,161.7],[244.6,156.1],[257.1,147.1],[265.4,135.3],[269.9,121.4],[269.9,106.4],[266.8,96.4],[260.6,85.3],[251.6,76.9],[241.1,71.9,1],[240.3,73.0],[231.1,67.1],[217.9,61.2],[202.1,58.8],[186.3,60.5],[173.2,66.4],[161.3,76.9]],"s":[[[121.7,119.6,1],[134.9,117.2],[148.8,109.6],[157.1,102.6],[161.3,95.0],[168.2,85.3],[177.9,78.3],[190.4,75.6],[200.2,79.7],[204.3,88.1],[202.9,97.8],[197.4,105.4],[186.3,112.4],[171.0,116.9],[154.3,117.9],[134.9,120.3]],[[251.0,106.4,1],[248.8,120.0],[240.4,131.1],[225.2,141.5],[205.7,148.5],[179.3,150.6],[164.1,150.3],[150.2,149.2],[137.7,151.9],[126.6,160.3],[120.3,170.0],[119.6,179.7],[125.2,188.1],[142.1,196.0,1],[136.3,186.7],[135.6,176.9],[138.4,167.2],[144.6,159.6],[154.3,155.0],[166.8,154.0],[176.6,156.1],[189.1,160.3],[202.9,163.3],[216.8,164.2],[230.7,161.7],[244.6,156.1],[257.1,147.1],[265.4,135.3],[270.2,117.2,1],[264.1,133.9],[251.6,145.0],[232.1,150.8,1],[240.4,142.2],[247.4,128.3]],[[114.6,137.5,1],[105.7,145.0],[98.8,156.1],[97.1,167.2],[99.5,176.9],[105.7,184.4],[119.9,188.1,1],[112.7,175.6],[109.2,160.3],[110.6,147.8]],[[121.7,127.6,1],[132.1,120.8],[145.4,117.5,1],[136.3,123.5],[127.9,128.3]]],"k":[[0,26,[[241.1,71.9],[246.6,82.5],[250.2,92.2],[251.0,101.7]]],[60,0,[[186.3,114.7],[171.0,117.2],[157.1,118.3],[143.2,121.0],[129.3,128.3],[118.2,138.1],[111.3,150.6],[109.2,161.7],[111.3,172.8],[116.8,183.9],[125.2,190.6],[142.1,196.0]]],[10,0,[[105.7,186.0],[119.9,187.8]]]],"t":[[2.3,[[134.9,118.9],[148.8,110.3],[157.8,101.9],[162.0,93.6],[168.9,84.6],[178.6,78.1],[190.4,75.8],[200.4,80.0],[204.6,88.3],[202.9,97.8],[197.4,105.4],[186.3,112.8],[171.0,117.2]]],[1.9,[[164.8,115.6],[175.2,106.1],[182.8,95.0],[190.4,90.1],[198.8,88.8],[204.3,91.9]]],[1.4,[[187.1,98.6],[194.6,96.4],[201.3,98.1]]]]},
  ],
  // 轻盈侧扫
  sweep: [
    {"d":[[279.3,202.6,1],[290.4,213.1],[302.9,219.3],[318.2,221.0],[334.9,217.2],[348.5,205.8,1],[339.1,209.3],[327.9,207.5],[317.5,201.1,1],[296.0,199.2]],"o":[[12,0,[[279.9,203.6],[290.4,213.1],[302.9,219.3],[318.2,221.0],[334.9,217.2],[348.5,205.8,1],[339.1,209.3],[327.9,207.5],[317.5,201.1]]]],"s":[[[277.9,200.6,1],[319.6,199.2,1],[325.2,208.9],[341.8,211.9,1],[332.1,220.0],[318.2,222.8],[302.9,220.7],[290.4,214.4]]]},
    {"d":[[149.5,111.7,1],[146.3,111.7],[136.3,115.8],[125.2,123.5],[115.4,130.4],[104.3,139.4],[94.6,150.6],[89.1,161.7],[87.0,172.8],[85.7,180.7,1],[77.9,182.2],[71.3,179.7],[66.8,173.9,1],[66.8,183.9],[69.9,192.2],[77.9,200.6,1],[77.4,204.0],[79.6,211.7],[85.2,218.6],[93.9,224.6,1],[101.6,215.8],[104.3,203.3],[107.1,195.0],[112.0,184.2,1],[123.8,181.1,1],[137.7,164.4],[151.6,147.8],[155.7,131.1,1]],"o":[[0,30,[[148.1,111.1],[136.3,115.8],[125.2,123.5],[115.4,130.4],[104.3,139.4],[94.6,150.6],[89.1,161.7],[87.0,172.8],[85.7,180.7,1],[77.9,182.2],[71.3,179.7],[66.8,173.9,1],[66.8,183.9],[69.9,192.2],[77.9,200.6,1],[77.4,204.0],[79.6,211.7],[85.2,218.6],[93.9,224.6,1],[101.6,215.8],[104.3,203.3],[107.1,195.0],[112.0,184.2],[116.1,175.6]]]],"s":[[[67.9,184.6,1],[77.9,192.9],[87.7,195.3],[97.4,194.4],[111.3,179.7],[120.3,165.1,1],[112.7,181.1],[101.6,193.6],[91.8,200.8],[77.9,201.9],[71.8,195.0]],[[78.2,203.6,1],[87.7,206.8],[97.4,204.2],[106.6,194.3,1],[104.3,203.3],[101.6,215.8],[93.9,224.6,1],[84.9,218.6],[78.6,210.3]],[[121.0,126.7,1],[134.9,123.3],[149.1,117.8,1],[150.4,131.1,1],[140.4,127.6],[129.3,127.5]],[[123.8,140.4,1],[132.1,133.9],[149.6,129.4,1],[141.8,134.6],[134.9,138.1]],[[86.3,179.7,1],[93.2,172.8],[102.7,164.4,1],[97.4,174.4]]],"k":[[0,14,[[77.9,200.6],[84.2,202.2],[92.5,199.7]]]],"t":[[2.1,[[91.8,200.3],[101.6,191.1],[111.3,179.7],[119.6,165.8],[126.6,153.3],[136.3,142.2],[150.2,131.4]]]]},
    {"d":[[148.1,118.6,1],[146.3,114.2],[149.5,106.8],[157.1,100.6],[168.2,94.3],[184.9,88.8],[204.3,86.4],[223.8,88.1],[240.4,92.9],[257.1,99.9],[273.8,113.1],[287.7,129.7],[300.2,149.2],[308.5,163.1],[316.1,172.1],[325.2,175.6],[336.3,176.2],[344.6,174.2],[350.9,169.7,1],[347.4,179.7],[337.7,190.8],[325.2,199.9],[314.1,202.9],[297.4,203.9],[282.1,203.3],[268.2,200.8],[251.6,197.5],[234.9,192.9],[218.2,187.1],[198.8,178.1],[180.7,166.2],[166.8,153.3],[155.7,139.4],[149.9,128.3]],"s":[[[201.6,151.9,1],[216.8,165.8],[233.5,176.9],[254.3,188.1],[275.2,195.7],[296.0,199.2],[312.7,198.5],[322.4,200.3,1],[314.1,203.6],[297.4,204.7],[282.1,204.2],[268.2,201.7],[251.6,196.1],[237.7,185.6],[219.6,170.3]],[[287.0,183.6,1],[298.8,187.8],[315.4,188.1],[332.1,183.2],[348.8,173.5,1],[347.1,180.4],[337.7,190.8],[325.2,199.9],[314.1,198.5],[298.8,191.5]],[[275.2,144.3,1],[290.4,154.7],[311.6,163.3],[314.8,171.4,1],[298.8,164.7]],[[149.9,118.9,1],[155.7,113.1],[165.2,108.3,1],[157.9,117.5]]],"t":[[2.6,[[151.1,118.6],[159.9,111.7],[171.0,106.4],[189.1,104.2],[209.9,107.2],[229.3,115.1],[246.0,124.9],[262.7,135.3],[276.6,146.4],[293.2,158.9],[312.0,167.9]]],[1.9,[[151.1,118.1],[164.1,120.0],[175.2,127.6],[189.1,139.4],[202.9,154.7],[216.8,168.6],[230.7,182.2],[250.9,195.0]]]]},
  ],
  // 层叠短绒
  shag: [
    {"d":[[61.6,184.2,1],[66.8,189.7],[73.8,192.5],[79.1,190.8,1],[75.4,197.8],[68.2,204.0],[59.2,207.1],[50.4,207.5,1],[57.1,214.4],[66.8,218.6],[77.9,220.3],[88.8,218.1,1],[85.6,224.2],[83.2,229.0,1],[93.2,225.6],[103.6,214.4],[118.2,203.3],[121.0,193.6,1],[101.6,178.3],[84.9,181.1],[75.9,183.2],[68.2,185.6]],"o":[[12,14,[[87.7,181.1],[75.9,183.5],[68.2,185.6],[61.6,184.2,1],[66.8,189.7],[73.8,192.5],[79.1,190.8,1],[75.4,197.8],[68.2,204.0],[59.2,207.1],[50.4,207.5,1],[57.1,214.4],[66.8,218.6],[77.9,220.3],[88.8,218.1,1],[85.6,224.2],[83.2,229.0]]]],"s":[[[52.9,208.6,1],[69.6,210.6],[84.9,206.8],[101.6,197.8,1],[103.6,214.4],[93.2,220.0],[87.7,218.3],[77.9,220.8],[66.8,219.2],[57.1,214.7]],[[75.7,189.7,1],[82.4,183.2],[101.6,181.1],[111.3,193.6,1],[91.8,195.0]]]},
    {"d":[[98.1,195.0,1],[99.9,206.1],[105.7,215.8],[114.1,222.1],[124.1,223.8,1],[119.1,214.4],[117.9,203.3],[122.1,192.2,1],[108.5,192.2]],"o":[[14,16,[[99.3,202.6],[101.0,208.2],[105.7,215.8],[114.1,222.1],[124.1,223.8,1],[119.1,214.4],[117.9,203.3],[122.1,192.2]]]],"s":[[[97.4,195.0,1],[112.7,204.4],[116.1,213.1,1],[119.1,214.4],[117.9,203.3],[122.4,192.2,1]]]},
    {"d":[[109.2,128.3,1],[101.6,138.1],[91.8,147.8],[80.7,153.6],[68.2,156.0],[60.2,154.4],[53.6,150.6,1],[56.4,161.7],[62.7,172.8],[71.0,180.4],[80.7,183.2,1],[87.7,186.0],[82.5,191.9,1],[93.2,195.7],[107.1,196.2],[123.8,192.2],[140.4,181.1],[154.3,168.6],[164.1,154.7],[172.4,145.0,1],[143.2,135.3]],"o":[[0,12,[[109.2,128.3],[101.6,138.1],[91.8,147.8],[80.7,153.6],[68.2,156.0],[60.2,154.4],[53.6,150.6,1],[56.4,161.7],[62.7,172.8],[71.0,180.4],[80.7,182.8]]],[40,0,[[114.3,157.8],[105.7,172.8],[93.2,185.3],[82.5,191.9,1],[93.2,195.7],[107.1,196.2],[123.8,192.2],[140.4,181.1],[154.3,168.6],[164.1,154.7],[171.7,145.7]]]],"s":[[[56.3,157.8,1],[66.8,167.2],[83.5,172.5],[105.7,168.9],[114.6,157.5,1],[105.7,173.1],[93.2,186.7],[82.5,191.9,1],[82.4,183.2],[71.0,180.4],[62.4,172.5]],[[110.7,134.7,1],[123.8,143.6],[143.2,147.1],[172.4,145.0,1],[158.8,156.1],[143.2,154.7],[127.9,150.6],[115.4,143.6]]]},
    {"d":[[104.3,122.1,1],[113.4,124.4,1],[123.1,113.8],[132.8,106.1],[143.2,100.7],[164.1,90.8],[196.0,83.2],[225.2,93.6],[241.8,110.3,1],[218.2,110.3],[204.3,117.9],[196.0,128.3],[189.9,139.2,1],[182.1,142.5],[168.2,146.5],[151.6,147.5],[136.3,145.7],[122.4,140.1],[111.3,131.8]],"o":[[0,0,[[143.9,100.4],[132.8,106.1],[123.1,113.8],[113.4,124.4,1],[104.3,122.1,1],[111.3,131.8],[122.4,140.1],[136.3,145.7],[151.6,147.5],[168.2,146.5],[182.1,142.5],[189.9,139.2]]]],"s":[[[134.3,144.7,1],[154.3,142.2],[171.0,138.1],[184.9,129.7],[205.7,116.5,1],[196.0,128.3],[189.9,139.4,1],[182.1,142.8],[168.2,146.8],[151.6,147.8]],[[137.0,103.3,1],[144.9,100.0],[159.2,103.1,1],[149.5,108.6]]],"t":[[2,[[113.8,124.7],[129.3,121.7],[143.2,112.8],[158.5,102.6],[173.8,95.0]]]]},
    {"d":[[124.7,76.3,1],[130.5,79],[138,79.6],[147,78.5],[158,74.6],[170,70.6],[182,68.6],[191,68.4],[201,70],[209.6,73.2,1],[205,66.6],[200,61,1],[210,63],[221,67.6],[231,74.6],[239,83],[245,92],[248,102.6,1],[244,112],[236,110,1],[222,98],[210,92],[198,90.4],[188,91],[176,94],[168,97.2],[158,102,1],[148,100.6],[140,96.6],[132,89.6],[127,82]],"o":[[0,22,[[158,102],[148,100.6],[140,96.6],[132,89.6],[127,82],[124.7,76.3,1],[130.5,79],[138,79.6],[147,78.5],[158,74.6],[170,70.6],[182,68.6],[191,68.4],[201,70],[209.6,73.2],[216,78],[223,84.6]]],[0,8,[[209.6,73.2],[205,66.6],[200,61,1],[210,63],[221,67.6],[231,74.6],[239,83],[245,92],[248,102.6],[244.6,109]]]],"s":[[[129,82.6,1],[138,88.6],[150,93],[165,94.6],[177,93.8,1],[166,98],[158,102.4,1],[148,101],[140,97],[133,90.6]],[[208,69,1],[213,74],[223.6,85,1],[215,79],[209.6,73.4]]],"t":[[2.6,[[160,101.4],[168,97.4],[176,94.4],[188,91.6],[198,90.8],[210,92.6],[222,98.4],[231,105],[236.4,110.4]]],[1.9,[[228,90.6],[233,98],[235.4,104],[236.4,110.4]]]]},
    {"d":[[236,111,1],[248,102.6,1],[257,101.3],[268,104.7],[281,113],[293,125.6],[304,139.4],[314,149],[322,154.7],[332,159.2],[340.5,158.6,1],[333,167.6],[325,172.4],[316,173.4,1],[324,184],[333,189.4],[345.5,191,1],[338,200.6],[325,206.4],[313.6,207.4,1],[320,215],[335,219.8,1],[325,225],[311,226.4,1],[302,218],[296,211.5,1],[270,170],[244,132,1]],"o":[[0,10,[[248,102.6],[257,101.3],[268,104.7],[281,113],[293,125.6],[304,139.4],[314,149],[322,154.7],[332,159.2],[340.5,158.6,1],[333,167.6],[325,172.4],[316,173.4,1],[324,184],[333,189.4],[345.5,191,1],[338,200.6],[325,206.4],[313.6,207.4,1],[320,215],[335,219.8,1],[325,225],[311,226.4],[303,219.6],[297,212]]]],"s":[[[301,191,1],[318,198.6],[330,196.4],[345,191.2,1],[338,200.6],[325,206.4],[313.6,207.4,1],[320,215],[335,219.8,1],[325,225],[311,226.4,1],[302,218],[296,211.5,1],[301,203]],[[296,148.5,1],[304.6,160],[318,165],[331,162.4],[340,158.8,1],[333,167.6],[325,172.4],[316,173.4,1],[308,166]]],"k":[[24,0,[[296,149],[302,158],[309,166.6],[316,173.4]]]],"t":[[2.2,[[241.4,115.8],[249,113],[258,115.5],[270,123],[286.4,135]]]]},
    {"d":[[240,116,1],[243.6,131],[245.4,142,1],[258.5,150.6],[269.6,164.4],[278,179.7],[281.6,193.6],[281.4,207.5],[277.3,224.2,1],[289,219.3],[298.8,208.9],[302.6,193.6],[301,180],[290,152],[270,126],[255,115]],"o":[[0,22,[[245,141],[258.5,150.6],[269.6,164.4],[278,179.7],[281.6,193.6],[281.4,207.5],[277.3,224.2,1],[289,219.3],[298.8,208.9],[302.6,193.6],[302,184]]]],"s":[[[267,146,1],[275.4,162],[282,181],[283,198,1],[278,180],[270.6,165]]]},
    {"d":[[238,108.6,1],[241.6,117],[244,131],[243.4,145],[240.4,159],[233.5,173],[223.8,185.4],[212.7,195],[203,203.3],[200.6,210.4],[199,220.4,1],[191.8,210.3],[185.6,195],[182.8,178.3],[182.8,161.7],[185.6,147.8],[190.4,138],[196,128.3],[203,118.6],[212.7,110.6],[225.2,107]],"o":[[46,20,[[235.6,109.6],[225.2,107],[212.7,110.6],[203,118.6],[196,128.3],[190.4,138],[185.6,147.8],[182.8,161.7],[182.8,178.3],[185.6,195],[191.8,210.3],[199,220.4,1],[200.6,210.4],[203,203.3],[212.7,195],[223.8,185.4],[233.5,173],[240.4,159],[243.4,145],[244,131],[241.6,117]]]],"s":[[[222.6,158.4,1],[217,178.3],[213.6,193.4,1],[203,203.6],[200.4,210.4],[199,220.4,1],[196.4,209],[202,196],[212.4,177]]]},
  ],
  // 疾风后掠
  swept: [
    {"d":[[88.4,174.8,1],[80.7,176.8],[74,174],[68.6,169.3,1],[70.3,180],[73.8,188.4],[79.3,195.4,1],[79.4,202],[83.5,210.7],[94.6,222.5,1],[102.3,216.2],[103.6,205],[106.4,194],[112,184],[126,164,1],[108,158]],"o":[[0,24,[[88.4,174.8],[80.7,176.8],[74,174],[68.6,169.3,1],[70.3,180],[73.8,188.4],[79.3,195.4,1],[79.4,202],[83.5,210.7],[94.6,222.5,1],[102.3,216.2],[103.6,205],[106.4,194],[111,185]]]],"s":[[[70,177,1],[82,187.8],[97,191],[107,184],[117,175,1],[108,188],[95,196.4],[80,197],[73,189]],[[79,197,1],[88,203],[96,204.6],[105,198,1],[103.6,205],[102.3,216.2],[94.6,222.5,1],[83.5,210.7]],[[88,175,1],[92,171],[98,168.4,1],[94,173.6]]],"k":[[0,9,[[79.3,195.6],[83.6,197.4],[88.6,197.2]]]],"t":[[1.9,[[96,191.4],[106,184.6],[114,176],[121.6,166.8]]]]},
    {"d":[[87,175.6,1],[87.7,162],[91,149.6],[99.6,140,1],[112,150],[134,160,1],[110,174]],"o":[[0,0,[[87,175.2],[87.7,162],[91,149.6],[99.6,140]]]]},
    {"d":[[124,106.8,1],[115.4,110],[107,116.2],[101.6,124.6],[98.9,134.3],[99.7,143],[103,151],[111.3,159],[121,162.6],[137,159.4,1],[130,145],[124,128]],"o":[[0,18,[[124,106.8],[115.4,110],[107,116.2],[101.6,124.6],[98.9,134.3],[99.7,143],[103,151],[111.3,159],[121,162.6],[137,159.4]]]],"s":[[[115.4,109,1],[114.6,128],[120,140],[130,152],[137,159.6,1],[128,144],[121.6,128],[121.4,108,1]]]},
    {"d":[[166,76,1],[152,82.4],[140,90.4],[132,97.5],[125.2,105],[121,116.2],[120.3,127.3],[123,137],[129.3,145.4],[140.4,152.3],[165,156,1],[172,140],[160,92,1]],"o":[[0,30,[[162,78],[152,82.4],[140,90.4],[132,97.5],[125.2,105],[121,116.2],[120.3,127.3],[123,137],[129.3,145.4],[140.4,152.3],[165,156]]]],"s":[[[152,82,1],[146,100],[144.6,118],[149,134],[160,148],[175,157,1],[158,142],[150.6,126],[150,106],[156,84,1]],[[125,143.6,1],[140,148.8],[165,156,1],[140.4,152.8],[129.3,146]]]},
    {"d":[[226,136,1],[262,132],[292,146],[306,156],[308.5,166.2],[318.2,172],[329.3,175.3],[338.5,171,1],[336.3,181.5],[329.3,191.2],[319.6,196.8,1],[319.8,206.5],[314,214.8],[305,222.5,1],[298,214.8],[294.6,199.6],[290.4,188.4],[284,178],[268,166],[240,158,1]],"o":[[10,24,[[300,161],[308.5,166.2],[318.2,172],[329.3,175.3],[338.5,171,1],[336.3,181.5],[329.3,191.2],[319.6,196.8,1],[319.8,206.5],[314,214.8],[305,222.5,1],[298,214.8],[294.6,199.6],[290.4,188.4],[286,181]]]],"s":[[[274,167.4,1],[284,178],[298,185],[312,186],[328,180],[338,171.6,1],[336.3,181.5],[329.3,191.2],[319.6,197.2,1],[308,196],[294,189]],[[285,179.6,1],[296,194],[308,203.6],[319.6,197,1],[319.8,206.5],[314,214.8],[305,222.5,1],[298,214.8],[294.6,199.6]]],"k":[[14,0,[[305,193.4],[312,197.2],[319.6,196.8]]]],"t":[[2,[[203.6,156.2],[214,150],[228,147.6],[244,150.4],[258,156],[270,162],[281,168]]],[2,[[275,168],[284,178],[292,185]]]]},
    {"d":[[262,136,1],[290,148],[311,150.8],[318,153.6],[323.6,152.4],[328.8,147.4,1],[328,158],[322.6,167],[318.4,172,1],[306,165],[286,154]],"o":[[10,0,[[308,150.6],[318,153.8],[323.6,152.4],[328.8,147.4,1],[328,158],[322.6,167],[318.4,172]]]],"s":[[[262,136,1],[290,148],[311,150.8],[317,154,1],[327,160.6,1],[322.6,167],[318.4,172,1],[306,165],[286,154]]]},
    {"d":[[187.5,160.4,1],[174,155],[163,146],[155,134],[151,120],[150.2,106],[151.6,94],[156,82],[164,70],[174,60],[186,51.4],[200,45],[214,41.4],[225.5,40.4,1],[219,45.6],[212,53.4],[206.8,63.8,1],[214,62],[224,59.4],[236,58],[250,59.4],[264,63],[276,67.4],[285,69.8,1],[277,74],[266,77],[256,80.6],[247,86],[238,92.4,1],[220,110],[200,130]],"o":[[34,0,[[187.5,160.4],[174,155],[163,146],[155,134],[151,120],[150.2,106],[151.6,94],[156,82],[164,70],[174,60],[186,51.4],[200,45],[214,41.4],[225.5,40.4,1],[219,45.6],[212,53.4],[207,63],[201.4,70.6]]],[4,0,[[201.4,70.6],[207,65.4],[214,62],[224,59.4],[236,58],[250,59.4],[264,63],[276,67.4],[285,69.8,1],[277,74],[266,77],[256,80.6],[247,86],[238,92.4]]]],"s":[[[222,43,1],[206,54],[194,68],[183,84],[174,109,1],[182,92],[192,78.6],[201.4,70.6],[207,62]],[[280,71.6,1],[262,75],[246,79],[230,86.4],[214,98],[200,114],[190,133],[186.6,150],[187.5,160.4,1],[200,130],[220,110],[238,92.4],[247,86],[256,80.6],[266,77]]],"t":[[2,[[201,71],[192,78.6],[182,92],[173.6,110]]]]},
    {"d":[[187.5,160.4,1],[188,142],[193,125],[203,110],[216,100],[228,94.6],[240,91.4],[252,90.8],[264,92.6],[276,97.4],[290,103],[300,105.6],[310,106],[318,104.4],[323.5,101.4,1],[318.6,106.4],[310,112.6],[301,115.4,1],[312,119],[324,120],[332.4,117.4],[339,112.8,1],[337.4,127],[331,138.4],[321,146.8],[311,150.8],[302,150.8],[289,147.5],[275,139.8],[258.5,132.2],[240.4,129.4],[222.4,131.5],[207,138.4],[196,148.2]],"o":[[22,0,[[222,97.2],[230,94],[240,91.4],[252,90.8],[264,92.6],[276,97.4],[290,103],[300,105.6],[310,106],[318,104.4],[323.5,101.4,1],[318.6,106.4],[310,112.6],[301,115.4,1],[312,119],[324,120],[332.4,117.4],[339,112.8,1],[337.4,127],[331,138.4],[321,146.8],[311,150.8],[302,150.8],[289,147.5]]],[0,10,[[187.5,160.4],[196,148.2],[207,138.4],[222.4,131.5],[240.4,129.4],[258.5,132.2],[275,139.8],[289,147.5]]]],"s":[[[287,110.8,1],[298,112.4],[310,111],[321,103.4,1],[314,111],[301,115.6]],[[238,129.6,1],[262,133],[282,139.6],[305,140],[322,134],[334,122],[339,113,1],[337.4,127],[331,138.4],[321,146.8],[311,150.8],[302,150.8],[289,147.5],[275,139.8],[258.5,132.2]]],"t":[[2.4,[[187.6,159],[188,142],[193,125],[203,110],[216,100],[230,94]]]]},
  ],
  // 云朵刘海
  cloud: [
    {"d":[[112,122,1],[100.2,135.3],[90.4,145.7],[82,152],[73.8,153.4],[65.4,149.2,1],[67.5,158.9],[76.6,169.3,1],[69.6,179.7],[66.8,190.8],[69,202],[76.6,213],[88,218],[94,222.6,1],[100,217.4],[110,220.8],[119.8,220,1],[114.8,211.7],[113.4,202],[114,193.6,1],[140,160]],"o":[[0,14,[[112,122],[100.2,135.3],[90.4,145.7],[82,152],[73.8,153.4],[65.4,149.2,1],[67.5,158.9],[76.6,169.3,1],[69.6,179.7],[66.8,190.8],[69,202],[76.6,213],[88,218],[94,222.6]]],[30,8,[[88,184.6],[87.7,197.8],[91.8,208.9],[100,217.4],[110,220.8],[119.8,220,1],[114.8,211.7],[113.4,202],[114.4,192]]]],"s":[[[66,156,1],[74.5,164.4],[87,165,1],[77.2,169.3,1],[70,164]],[[67,191,1],[75.2,200.6],[80.6,206,1],[80.7,197.8],[83.5,190.8],[88,184.6,1],[87.4,197.8],[91.8,209],[100,217.6,1],[89,218.6],[76.6,213],[69,202]],[[96,164,1],[99,182],[105.7,197.8],[113.4,202.6,1],[116,193,1],[105.7,185.3],[100.9,175]]],"k":[[0,14,[[76.6,169.3],[80.6,167],[87,165]]]]},
    {"d":[[266,118,1],[298,125.4,1],[306,135.3],[314,147.8],[322.4,153.6],[332,158],[340.4,156.8],[346.8,154,1],[344.6,165.8],[337.7,174.9],[328,180.4,1],[331,189],[330,199.4],[323.8,210.4],[312.7,218.8],[309.2,223.6,1],[303,219],[298,213.6],[297.6,205],[290.4,193,1],[279.3,192.6],[264,188],[254.3,178.3],[248.6,165,1],[262,150]],"o":[[0,14,[[297,125],[306,135.3],[314,147.8],[322.4,153.6],[332,158],[340.4,156.8],[346.8,154,1],[344.6,165.8],[337.7,174.9],[328,180.4,1],[331,189],[330,199.4],[323.8,210.4],[312.7,218.8],[309.2,223.6,1],[303,219],[298,213.6],[297.6,205],[290.6,194]]],[8,14,[[248.6,164],[254.3,178.3],[264,188],[279.3,192.6],[290.4,192.6],[301.6,195],[308,202]]]],"s":[[[313,166,1],[322,171],[334,167.6],[346.6,155,1],[344.6,165.8],[337.7,174.9],[328,180.6,1],[321.7,173]],[[305.7,183.4,1],[311.6,194],[314.4,206.6,1],[323,200.4],[330.8,188.6,1],[330,199.4],[323.8,210.4],[312.7,218.8],[309.2,223.6,1],[303,219],[298,213.6],[297.6,205],[290.4,193,1],[301.6,195],[308,202.6,1]],[[268,150,1],[286,139],[297,126,1],[294,142],[282,152.4],[271,162],[251.6,173],[248.6,165,1],[262,160]]],"k":[[16,0,[[314,166.6],[322.4,172.4],[328,180.4]]]],"t":[[1.8,[[282,152],[288,155],[293.6,160.6]]]]},
    {"d":[[106,132,1],[111.3,122.8],[119.6,113],[129.3,106],[141.8,100.8],[151.6,99.5],[159.4,99.8,1],[163,92.8],[171,84.6],[184.9,77.6],[200.2,74.4],[215.4,76.2],[229.2,79.4,1],[220.4,83.8,1],[228,84.4],[240.4,88],[253,95],[262.7,104.7],[269.6,113],[282,118.6],[291.8,119.7],[300.8,116.2,1],[297.6,126],[290.4,135.3],[282,141.5],[269.9,145.8,1],[266.8,153.3],[258.5,161],[247.4,165.6],[236.3,166],[223.8,163.2],[212.7,157.2,1],[214.8,167.2],[221,177.6],[233,184.3,1],[222.4,190],[209.9,192.2],[197.4,189.4],[184.9,181],[175.2,168.6,1],[173,176],[176.6,185.4],[186.2,194,1],[176.6,197.2],[165.4,196.6],[154.3,192.2],[143.2,182.6],[136.3,172.8,1],[132.8,181],[137.2,193.2,1],[129.3,195.8],[121,195],[112.7,191.6],[104.3,184],[99.6,172.8],[98,160.3],[100.6,144]],"o":[[0,8,[[110,124.6],[119.6,113],[129.3,106],[141.8,100.8],[151.6,99.5],[159.4,99.8]]],[0,0,[[159,100.6],[163,92.8],[171,84.6],[184.9,77.6],[200.2,74.4],[215.4,76.2],[229.2,79.4,1],[220.4,83.8,1],[228,84.4],[240.4,88],[253,95],[262.7,104.7],[269.6,113],[282,118.6],[291.8,119.7],[300.8,116.2,1],[297.6,126]]],[30,22,[[296,128],[290.4,135.3],[282,141.5],[269.9,145.8,1],[266.8,153.3],[258.5,161],[247.4,165.6],[236.3,166],[223.8,163.2],[212.7,157.2],[204.4,145.4]]],[0,30,[[212.7,157.2],[214.8,167.2],[221,177.6],[233,184.3,1],[222.4,190],[209.9,192.2],[197.4,189.4],[184.9,181],[175.2,168.6],[171.6,158.9],[172.4,147.8],[176.5,137]]],[0,30,[[174.4,167.4],[173,176],[176.6,185.4],[186.2,194,1],[176.6,197.2],[165.4,196.6],[154.3,192.2],[143.2,182.6],[136.3,172.8],[133.7,163],[135.6,152],[141,141]]],[0,46,[[135.8,172],[132.8,181],[137.2,193.2,1],[129.3,195.8],[121,195],[112.7,191.6],[104.3,184],[99.6,172.8],[98,160.3],[100.6,144],[106,132]]]],"s":[[[242,130,1],[254,138.6],[268,141],[284,136.6],[298,125,1],[290.4,135.3],[282,141.5],[269.9,145.8,1],[258,143.6]],[[204.4,145.4,1],[214,155],[228,160.6],[246,160],[260,153],[269.9,145.8,1],[266.8,153.3],[258.5,161],[247.4,165.6],[236.3,166],[223.8,163.2],[212.7,157.2]],[[176.5,137,1],[168.6,152],[168,168],[172,182],[180,192],[186.2,194,1],[176.6,185.4],[173,176],[175.2,168.6,1],[171.6,158.9],[172.4,147.8]],[[141,141,1],[131,156],[128.6,172],[131,186],[137.2,193.2,1],[132.8,181],[136.3,172.8,1],[133.7,163],[135.6,152]],[[190,181.6,1],[204,186.4],[220,185],[233,184.3,1],[222.4,190],[209.9,192.2],[197.4,189.4]],[[146,183,1],[158,191],[172,193.4],[186.2,194,1],[176.6,197.2],[165.4,196.6],[154.3,192.2]],[[212,85.4,1],[222,80.4],[229.2,79.4,1],[220.4,83.8]],[[159.4,99.8,1],[170,102.6],[181.4,115.6,1],[184,106],[194,95],[213,85.8,1],[196,97.6],[187,108],[199.6,107.4,1],[189,111.6],[181.4,117,1],[172,106]]],"k":[[0,26,[[269.9,145.8],[259.9,143.6],[251.6,138],[242,130]]]],"t":[[2.2,[[158,99.8],[168.2,102.6],[176.6,109],[181.6,116]]],[2,[[181.6,116],[184,106],[192,95.8],[212,86]]],[1.7,[[182,115],[189,108.6],[200,107.6]]],[2,[[260.6,111.6],[273.8,118.8],[287.7,121.8],[297,117.6]]]]},
  ],
};
const HAIR_BACK = {
  straight: {"d":[[82,203,1],[84,232],[84.4,260],[80,292],[74,326],[66,366],[57,406],[49,440],[45.6,466],[48.6,491],[58,509],[78,523,1],[69.6,503],[66.8,482],[69.4,461,1],[75,492],[87,515],[103,529],[122,538,1],[115.6,522],[112,504],[112.6,488,1],[121,502],[133,511],[148,515,1],[145,502],[147,488,1],[170,478],[200,476],[230,478],[253,486,1],[256,500],[254,511,1],[266,508],[278,499],[287,484,1],[289,500],[287,517],[282,534,1],[294,528],[312,512],[323,488],[328,456,1],[331.4,478],[332,500],[326,520,1],[340,512],[350,494],[354,468],[350.4,440],[343,406],[334,366],[326,326],[320,292],[315.6,260],[316,232],[318,203,1]],"k":[[[69.4,461],[66,430],[70,392],[76,356]],[[112.6,488],[103,455],[99,418]],[[328,456],[332,424],[328,388],[322,350]],[[287,484],[296,450],[299,414]]]},
  wavy: {"d":[[66,203,1],[66,222],[76,244],[68,266],[50,282],[41.6,302],[46,320],[58,333],[61,347],[51,360],[42,374],[41.6,391],[49.6,406],[62,416],[65,429],[57,443],[48.6,459],[50,476],[59,491],[74,500,1],[67,487],[66.6,472],[72.6,458,1],[76,480],[86,500],[101,514],[121,523,1],[110,508],[104.6,490],[108,472,1],[116,488],[128,498],[144,502,1],[138,490],[141,476,1],[170,470],[200,468],[230,470],[260,474,1],[264,487],[259,498,1],[274,494],[287,484],[296,468,1],[300.4,486],[297,503],[288,519,1],[306,509],[320,494],[329,474],[331.4,452,1],[336,470],[332,487,1],[344,475],[352.4,460],[354.4,442],[350,425],[335.4,412],[327,398],[334,381],[350,360],[357.4,343],[357,325],[346,306],[330,286],[322,266],[330,246],[340,224],[341.4,203,1]],"k":[[[72.6,458],[70,436],[80,412],[76,390]],[[108,472],[98,448],[103,424]],[[331.4,452],[332,430],[320,408],[318,386]],[[296,468],[304,444],[298,420]]]},
  wolf: {"d":[[92,203,1],[93,226],[88,242],[73,257.6,1],[88,264],[101,265,1],[98,290],[86,312],[73,323],[58.6,328,1],[75,333],[91,330,1],[84,351],[71,373],[56,386],[42,391,1],[57,396.6],[74,392.6,1],[63,411],[56,431],[57,452],[63.6,471],[74,492,1],[71.6,472],[75,450,1],[78,474],[86,492],[99,506,1],[96,486],[101,466,1],[110,482],[124,492,1],[122,480],[128,468,1],[150,464],[200,462],[250,464],[271,468,1],[276,478],[274,488,1],[288,479],[297,464,1],[301,483],[297,501,1],[310,490],[319,472],[323,448,1],[326,470],[322,489,1],[334,473],[341.4,453],[343,430],[336,410],[325,390.6,1],[341,394.6],[355,388.6,1],[342,384],[327,371],[315,350],[308,328,1],[323,331],[338,325.6,1],[325,321],[313,311],[301,290],[298,264,1],[310,264.6],[325,259,1],[313,243],[307,226],[308,203,1]],"k":[[[75,450],[72,426],[82,402]],[[101,466],[94,438],[98,410]],[[91,330],[100,310],[104,290]],[[323,448],[326,424],[316,400]],[[297,464],[304,436],[300,408]],[[308,328],[299,308],[295,288]]]},
};

/* ---- hair.js ---- */
/* ===== hair.js — 前发 / 后发 (front hair and back hair) =====
   前发 (front hair): '天然' keeps the species' own little tuft; the six short styles are drawn by hand after the
   hairstyle reference sheet (hair_data.js) on the fox head and moved onto the wearer's skull (TOON_HEADS), so one
   drawing fits all seven species. They are drawn over the face and brows (layer hairFront).
   后发 (back hair): long hair hanging behind the head, body and arms (layer hairBack, in head coordinates and bobbing
   with the head): one shape, darkest behind the body, with a few strands where its locks part. A back style can only
   be worn together with a front style.
   Look: locks lying over one another in the fur colour, ink that thins out where a lock grows out of the fur, a few
   strands and cel shadow inside, no white shine, and a shadow on the forehead under the fringe. */
const HAIRS = [];
const HAIR_INDEX = {};
const HAIR_STYLES = {};
function hairDef(id, name, tags, o = {}) {
  const h = { id, name, tags, lift: o.lift || 0 };
  HAIRS.push(h); HAIR_INDEX[id] = h;
  if (o.draw) HAIR_STYLES[id] = Object.assign(h, { draw: o.draw });
}
const BACK_HAIRS = [];
const BACK_INDEX = {};
function backDef(id, name, tags, draw) { const h = { id, name, tags, draw }; BACK_HAIRS.push(h); BACK_INDEX[id] = h; }
/* under a hat that covers the head, hair above this line (head coordinates) is tucked inside the hat */
const HAIR_CUT = 150;

/* the wearer's head, for hair: skull top T, and conversions from body coordinates (for long hair) */
function hairFit(st, K) {
  const kind = headKindOf(st);
  return { kind, K, T: TOON_HEADS[kind].right[0][1] };
}
const hairInk = F => mix(F.main, F.line, .62);

/* move a point drawn on the fox head onto the wearer's skull: first up or down, so the crown sits on the crown; then
   sideways, offsets inside the skull scaled with its width there, hair beyond the skull keeping its overhang */
function warpTo(H) {
  if (H.kind === 'fox') return p => p;
  const Tf = TOON_HEADS.fox.right[0][1], dT = H.T - Tf;
  return ([x, y, c]) => {
    const ny = y < 224 ? y + dT * clamp((224 - y) / (224 - Tf), 0, 1.3) : y;
    const sf = skullX('fox', clamp(y, Tf, 290)) - 200, sk = skullX(H.kind, clamp(ny, H.T, 290)) - 200, d = x - 200, ad = Math.abs(d);
    const nd = ad <= sf ? ad * sk / sf : sk + (ad - sf);
    return [r1(200 + Math.sign(d) * nd), r1(ny), c];
  };
}
/* x of the left- or rightmost crossing of the polygons at height y (null if none) */
function polyEdgeX(polys, y, side) {
  let best = null;
  for (const P of polys) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
    if (best === null || (side < 0 ? x < best : x > best)) best = x;
  }
  return best;
}
/* fur filling the gap between the hair and the side of the skull, on both sides, down to the temples */
function gapFill(H, polys, F) {
  const T = TOON_HEADS[H.kind].right[0][1] + 6;
  let d = '';
  for (const side of [-1, 1]) {
    const outer = [], inner = [];
    for (let y = T; y <= 208; y += 3) {
      const hx = polyEdgeX(polys, y, side), sk = 200 + side * (skullX(H.kind, y) - 200);
      // a tuft flaring far out from the head leaves a gap open to the background: filling it drew a flat patch of fur
      // with no outline, so only narrow gaps (hair lying close along the skull) are filled
      const gap = hx === null ? 0 : side * (hx - sk);
      if (gap <= 1.5 || gap > 12) { if (outer.length) break; continue; }
      outer.push([r1(hx - side * 1.6), y]); inner.push([r1(sk - side * 3), y]);
    }
    if (outer.length > 2) d += smooth([...outer, ...inner.reverse()].map(([x, y], i, a) => [x, y, i === 0 || i === a.length - 1 || i === outer.length - 1 || i === outer.length ? 1 : 0]));
  }
  return d ? path(d, { fill: F.main }) : '';
}

/* ---------- 前发 ---------- */
/* a front style: its locks (HAIR_LOCKS), the furthest first. Each has its fill with the shade and strands inside it,
   then its ink; the next lock covers the ink of the one below. o.fillGap: see gapFill */
function drawLocks(ctx, F, H, parts, o = {}, cut = null) {
  const w = warpTo(H), P = L => L.map(w), line = L => smooth(P(L), false), shape = L => smooth(P(L)), lc = F.line, soft = mix(F.main, F.line, .52);
  // hair is one flat colour, so its shade is worked out here: the shadow lilac multiplied in once and a half
  const s1 = multiplyHex(F.main, SHADOW_TINT), deep = mix(s1, multiplyHex(s1, SHADOW_TINT), .55);
  // a run of ink: full in the middle, thinning out over a, b units where it dies away in the hair; heavier on its lower right
  const run = ([a, b, pts], sw) => { const d = penStroke(line(pts), sw - .7, { a, b, tip: .12 }); return path(d, { fill: lc, stroke: lc, 'stroke-width': .5, 'stroke-linejoin': 'round', transform: 'translate(.45,.65)' }) + path(d, { fill: lc, stroke: lc, 'stroke-width': .7, 'stroke-linejoin': 'round' }); };
  const shapes = parts.map(q => shape(q.d));
  const under = o.fillGap === false ? '' : gapFill(H, parts.map(q => P(q.d)), F);
  const cast = g(g(g(shapes.map(d => path(d, { fill: SHADOW_TINT, transform: 'translate(1.4,6)' })).join(''), { 'clip-path': cut }), { opacity: shadowAt(.13) }), { 'clip-path': ctx.clip(toonHeadPath(H.kind, '_hat', [])), style: MULTIPLY });
  return { cast, front: under + parts.map((q, i) => {
    const sid = ctx.shape(shapes[i]);
    let s = use(sid, { fill: q.dark ? deep : F.main });
    if (q.s) s += path(q.s.map(shape).join(''), { fill: deep });
    if (q.t) s += path(q.t.map(([sw, L]) => penStroke(line(L), sw * 1.4, { tip: .1, a: 24, b: 24 })).join(''), { fill: q.dark ? lc : soft });
    s = g(s + (q.k || []).map(r => run(r, 2.2)).join(''), { 'clip-path': ctx.clipUse(sid) });
    return s + (q.o ? q.o.map(r => run(r, q.dark ? 2 : 2.6)).join('') : use(sid, { fill: 'none', stroke: lc, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
  }).join('') };
}

hairDef('none', '天然', []);
const frontStyle = (key, o) => (ctx, st, F, H, cut) => drawLocks(ctx, F, H, HAIR_LOCKS[key], o, cut);
hairDef('curtain', '慵懒中分', ['casual', 'vintage', 'street', 'cool'], { lift: 10, draw: frontStyle('curtain', { fillGap: false }) });
hairDef('swirl', '奶油旋卷', ['vintage', 'classic', 'elegant', 'preppy'], { lift: 16, draw: frontStyle('swirl') });
hairDef('sweep', '轻盈侧扫', ['preppy', 'casual', 'office', 'sweet'], { lift: 8, draw: frontStyle('sweep') });
hairDef('shag', '层叠短绒', ['street', 'casual', 'cool', 'sporty'], { lift: 10, draw: frontStyle('shag') });
hairDef('swept', '疾风后掠', ['cool', 'street', 'sporty', 'party'], { lift: 22, draw: frontStyle('swept') });
hairDef('cloud', '云朵刘海', ['cute', 'sweet', 'fantasy', 'casual'], { lift: 10, draw: frontStyle('cloud') });

/* ---------- 后发 ---------- */
/* drawn (fox, girl) coordinates -> the wearer: around the head follow the skull, below the neck follow the body width */
function warpBack(H) {
  const sk = warpTo(H), K = H.K;
  const kBody = (Math.max(K.hi, K.ch) + K.arm + 24) / 84;           // how far out the hanging arms are, vs the girl body
  return ([x, y, c]) => {
    const a = sk([x, y, c]), wHead = clamp((250 - y) / 40, 0, 1);
    const f = lerp(1, kBody, clamp((y - 240) / 80, 0, 1));
    return [r1(lerp(200 + (x - 200) * f, a[0], wHead)), r1(lerp(y, a[1], wHead)), c];
  };
}
/* the skull cap of the back hair: a dome behind the head that meets the sheet of hair where the sheet's (cut-off)
   top begins, exactly as wide as the sheet there, its sides running down into the sheet */
const BACK_TOP = 205, BACK_JOIN = 212;
function backCap(H, polys, hat) {
  const T = TOON_HEADS[H.kind].right[0][1] - 7;
  let half = 0;
  for (const y of [BACK_TOP + 1, (BACK_TOP + BACK_JOIN) / 2, BACK_JOIN]) for (const sd of [-1, 1]) { const x = polyEdgeX(polys, y, sd); if (x !== null) half = Math.max(half, Math.abs(x - 200)); }
  half = Math.max(half, skullX(H.kind, BACK_JOIN) - 200 + 8);
  // the dome is as wide as the sheet gets just below its top (per side), and each side runs straight down until it
  // meets the sheet: narrower, the hair's outer edge would curve in to the cheek under the front hair
  const side = sd => { let w = half, yMeet = BACK_JOIN + 12;
    for (let y = BACK_JOIN; y <= 236; y += 3) { const x = polyEdgeX(polys, y, sd); if (x === null) continue; const ww = Math.abs(x - 200);
      if (ww > w) { w = ww; yMeet = y + 4; } }
    return { w, yMeet }; };
  const L = side(-1), R = side(1);
  if (hat) {   // held together by the hat: it comes out under its edge and spreads to its full width
    const y0 = HAIR_CUT + 14, w = skullX(H.kind, y0) - 200, run = (q, sd) => [[w - 4, y0 - 14, 1], [lerp(w, half, .62), lerp(y0, BACK_TOP, .46)], [half + .8, BACK_TOP], [q.w, q.yMeet, 1]].map(([a, y, c]) => [r1(200 + sd * a), r1(y), c]);
    return smooth([...run(L, -1).reverse(), ...run(R, 1), [r1(200 + R.w - 14), R.yMeet + 10, 1], [r1(200 - L.w + 14), L.yMeet + 10, 1]]);
  }
  const b = BACK_JOIN - T, pts = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, w = i < 8 ? L.w : i > 8 ? R.w : (L.w + R.w) / 2; pts.push([r1(200 - Math.cos(a) * w), r1(BACK_JOIN - Math.sin(a) * b)]); }
  return smooth([[r1(200 - L.w), L.yMeet, 1], ...pts, [r1(200 + R.w), R.yMeet, 1], [r1(200 + R.w - 14), R.yMeet + 10, 1], [r1(200 - L.w + 14), L.yMeet + 10, 1]]);
}

/* the back hair: the sheet (its flat cut-off top hidden under the skull cap) and the cap, filled as one shape
   (outlines under the fills, so no seam shows). It is behind the head and body, so all of it is in shadow: the
   colour multiplied by the shadow lilac once (worked out here, as the hair is one flat colour); towards the
   middle, behind the body, it deepens to a second multiply:
   darkest in the middle, lighter towards the outer edges */
function drawBack(ctx, F, H, D, hat) {
  const w = warpBack(H);
  const polys = [D.d.map(w)];
  const sheet = polys.map(p => smooth(p)), cap = backCap(H, polys, hat);
  const half = r1(Math.max(...polys.flat().map(p => Math.abs(p[0] - 200))));
  const s1 = multiplyHex(F.main, SHADOW_TINT), s2 = multiplyHex(s1, SHADOW_TINT);
  const gid = ctx.def(`bhg-${half}-${s1.slice(1)}`, `<linearGradient id="__ID__" gradientUnits="userSpaceOnUse" x1="${200 - half}" y1="0" x2="${200 + half}" y2="0"><stop offset="0" stop-color="${s1}"/><stop offset=".5" stop-color="${s2}"/><stop offset="1" stop-color="${s1}"/></linearGradient>`);
  const ink = d => path(d, { fill: 'none', stroke: F.line, 'stroke-width': 5.2, 'stroke-linejoin': 'round' });
  const fill = d => path(d, { fill: `url(#${gid})` });
  const below = ctx.clip(`M-300,${BACK_TOP}H700V1400H-300Z`);
  const strands = path(D.k.map(L => penStroke(smooth(L.map(w), false), 2.2, { a: 0, b: 60, tip: .1 })).join(''), { fill: mix(s2, F.line, .5), opacity: .75 });
  return ink(cap) + g(sheet.map(ink).join(''), { 'clip-path': below }) + fill(cap) + g(sheet.map(fill).join(''), { 'clip-path': below }) + strands;
}
const backStyle = key => (ctx, st, F, H, hat) => drawBack(ctx, F, H, HAIR_BACK[key], hat);
backDef('none', '无', []);
backDef('straight', '柔顺长直', ['elegant', 'sweet', 'classic', 'preppy'], backStyle('straight'));
backDef('wavy', '蓬松长卷', ['sweet', 'elegant', 'vintage', 'party'], backStyle('wavy'));
backDef('wolf', '层次狼尾', ['cool', 'street', 'casual', 'sporty'], backStyle('wolf'));

/* ---------- drawing ---------- */
/* is a back style worn? (only together with a front style) */
const wearsBackHair = st => !!(st.hair && HAIR_STYLES[st.hair.id] && st.backHair && BACK_INDEX[st.backHair.id] && BACK_INDEX[st.backHair.id].draw);
function drawHair(env, add) {
  const { ctx, st, F, K } = env;
  const S = st.hair && HAIR_STYLES[st.hair.id];
  if (!S) return;
  const H = hairFit(st, K);
  const hat = st.wear && st.wear.hat && ITEM_INDEX.hat[st.wear.hat.id], covered = !!(hat && hat.covers);
  // under a hat that covers the head the top of the hair is tucked inside it. The cut runs level across the skull
  // under the hat, then slopes down and out past the skull's sides, so the side tufts tuck up under the hat's edge
  // instead of poking out beside it with a flat top; where the cut crosses the hair it gets the hair's ink line
  let cut = null, cutInk = '';
  if (covered) {
    const y0 = HAIR_CUT + 14, w = skullX(H.kind, y0) - 200 + 1;
    const edge = `M${r1(200 - w - 34)},${y0 + 90}L${r1(200 - w)},${y0}L${r1(200 + w)},${y0}L${r1(200 + w + 34)},${y0 + 90}`;
    cut = ctx.clip(edge + 'L700,1400L-300,1400Z');
    const D = HAIR_LOCKS[st.hair.id];
    if (D) { const wp = warpTo(H); cutInk = g(ln(edge, F.line, 5.2), { 'clip-path': ctx.clipAll(D.map(q => smooth(q.d.map(wp)))) }); }
  }
  const { front, cast } = S.draw(ctx, st, F, H, cut);
  const keep = (s, ink = '') => cut ? g(s + ink, { 'clip-path': cut }) : s;
  if (wearsBackHair(st)) add('hairBack', `<g class="headgrp"><g transform="${HEAD_TF}">${BACK_INDEX[st.backHair.id].draw(ctx, st, F, H, covered)}</g></g>`);
  let f = front;
  // round bear ears and the deer's side ears would vanish into the hair: they grow out through it, so draw them
  // again over the hair, except where the skull covers them
  if (['bear', 'deer'].includes(headKindOf(st))) {
    const k = ctx.next('em');
    ctx.def(k, `<mask id="__ID__" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600"><rect x="-100" y="-100" width="600" height="600" fill="#fff"/><path d="${toonHeadPath(headKindOf(st), '_hat', [])}" fill="#000"/></mask>`);
    f += g(drawEars(ctx, st, F), { mask: ctx.url(k) });
  }
  add('hairFront', cast + keep(f, cutInk));
}

/* ---- render.js ---- */
/* ===== render.js — compose the character SVG from layers ===== */
const SLOTS = ['top', 'bottom', 'dress', 'outer', 'socks', 'shoes', 'hat', 'glasses', 'neck', 'acc', 'held', 'back', 'face'];
const ITEMS = {}; SLOTS.forEach(s => ITEMS[s] = []);
const ITEM_INDEX = {};
function indexItems() { for (const k of SLOTS) { ITEM_INDEX[k] = {}; for (const it of ITEMS[k]) { it.slot = k; ITEM_INDEX[k][it.id] = it; } } ITEM_INDEX.base = {}; for (const it of BASE_ITEMS) ITEM_INDEX.base[it.id] = it; }
const BASE_ITEMS = [];

const LAYERS = ['bgBack', 'tail', 'hairBack', 'hood', 'armsBack', 'legs', 'socks', 'shoes', 'torso', 'under', 'beltLow', 'over1', 'bib', 'dress', 'accMid',
  'outer', 'accTop', 'neck', 'armsFront', 'ears', 'head', 'face', 'faceDeco', 'brows', 'hairFront', 'glasses', 'hat', 'top'];
/* the whole head (with hats/glasses) is drawn a little larger, pivoting on the chin */
const HEAD_SCALE = 0.94, HEAD_Y = 283, HEAD_TF = `translate(200,${HEAD_Y}) scale(${HEAD_SCALE}) translate(-200,-290)`;
const GLOVE_AT = .55, GLOVE_BENT = .68;     // where the dark fur glove starts along the arm (0 = shoulder); on a bent arm below the elbow
const BODY_SLOTS = new Set(['top', 'dress', 'outer', undefined]);   // undefined: the base vest
const HEAD_LAYERS = new Set(['ears', 'head', 'face', 'faceDeco', 'hairFront', 'brows', 'glasses', 'hat']);

/* resolve an equipped item into a full "it" object with colors */
function itemOf(slot, w) {
  if (!w) return null;
  const def = (ITEM_INDEX[slot] || {})[w.id] || (ITEM_INDEX.base || {})[w.id];
  if (!def) return null;
  return { def, id: w.id, c1: w.c1 || def.c1, c2: w.c2 || def.c2 || def.c1, pat: w.pat ?? def.pat ?? 'none', pc: w.pc || def.pc || '#ffffff', tuck: w.tuck ?? def.tuck ?? false };
}

function renderCharacter(st, opts = {}) {
  LITE = !!opts.lite;
  try { return drawCharacter(st, opts); } finally { LITE = false; }
}
function drawCharacter(st, opts) {
  const ctx = makeCtx(opts.id || 'm');
  const ghost = ctx.ghost = !!opts.ghost;   // only the clothes, no animal in them (for hanging them up, see wares.js)
  const K = buildGeom(st);
  const F = furColors(st);
  const L = {};
  const add = (k, s) => { if (s) (L[k] = L[k] || []).push(s); };
  const W = st.wear || {};
  const I = {}; for (const s of SLOTS) I[s] = itemOf(s, W[s]);
  const dress = I.dress;
  const top = I.top && (!dress || dress.def.overTop) ? I.top : null;
  const bottom = I.bottom && !dress ? I.bottom : null;
  const effTop = top || ((!dress || dress.def.overTop) && !ghost ? itemOf('base', { id: 'basetank' }) : null);
  const effBottom = bottom || (!dress && !ghost ? itemOf('base', { id: 'baseshorts' }) : null);
  const env = { ctx, K, F, st, coverArms: !!(I.outer && I.outer.def.coversArms) };
  env.bodyShapes = [];   // what the clothes on the body are painted with (see crossCut)
  const sleeveList = [effTop, dress, I.outer].filter(it => it && it.def.sleeve);
  env.sleeveSets = new Map([K.armL, K.armR].map(arm => [arm, visibleSleeves(arm, K, sleeveList)]));
  const masks = new Map();
  for (const it of sleeveList) masks.set(it, armholeMasks(ctx, K, it, [K.armL, K.armR].map(arm => {
    const v = env.sleeveSets.get(arm).find(x => x && x.it === it);
    return v ? v.G : null;
  })));

  // run item draws
  const put = (it, defLayer) => {
    if (!it) return;
    it.pc = it.pc || '#fff';
    it.patUrl = it.pat && it.pat !== 'none' ? ctx.pattern(it.pat, it.pc, it.c1) : null;
    PAINT_MASK = masks.get(it) || null;
    const own = ctx.painted = [];
    let r = it.def.draw(env, it) || '';
    PAINT_MASK = ctx.painted = null;
    if (BODY_SLOTS.has(it.def.slot)) env.bodyShapes.push(...own);
    if (it.def.coversArms) env.cape = own.map(q => q[0]);
    if (it.def.slot !== 'outer') env.under.push(...own.map(q => q[0]));
    if (it === effBottom || it === dress) env.lower.push(...own.map(q => q[0]));
    if (typeof r === 'string') r = { [defLayer]: r };
    if (it.def.slot === 'neck' && !ghost) for (const k of ['main', defLayer]) if (r[k]) r[k] = castShadow(ctx, r[k], ctx.clip(chest)) + r[k];
    for (const k in r) add(k === 'main' ? defLayer : k, r[k]);
  };
  /* where a garment's cast shadow may fall: only on fabric known to be under it, never on the background.
     An untucked top and a jacket shade the hips of the trousers / skirt under their hem (garment(), jacket());
     a jacket also shades the shirt in its opening, and neckwear the shirt it lies on. */
  const chest = S(topRight(K, { neck: 'crew', ease: 4, hem: 470 }));
  env.under = []; env.lower = [];   // ids of what the clothes put on so far / the trousers or skirt are painted with
  const painted = (k, ids) => { if (ghost || !ids.length) return ''; const c = `on-${k}-${ids.length}`; ctx.def(c, `<clipPath id="__ID__">${ids.map(id => `<use href="#${id}"/>`).join('')}</clipPath>`); return ctx.url(c); };
  Object.defineProperties(env, { castOnHips: { get: () => painted('hips', env.lower) }, castOnTop: { get: () => painted('top', env.under) } });
  const tucked = effTop && effBottom && !effBottom.def.noTuck && (effTop.tuck || effBottom.def.forceTuck);
  K.tucked = !!tucked; K.waistY = effBottom && effBottom.def.waistY || 410;
  if (effBottom) put(effBottom, tucked ? 'over1' : 'under');
  if (effTop) put(effTop, tucked ? 'under' : 'over1');
  put(dress, 'dress');
  put(I.outer, 'outer');
  put(I.socks, 'socks');
  put(I.shoes, 'shoes');
  put(I.hat, 'hat');
  put(I.glasses, 'glasses');
  put(I.neck, I.neck && I.neck.def.underJacket && I.outer ? 'accMid' : 'neck');
  if (I.acc) put(I.acc, I.acc.def.layer === 'belt' ? (tucked || !effTop ? 'bib' : 'beltLow') : (I.acc.def.layer || 'accMid'));
  put(I.back, 'bgBack');
  put(I.face, 'faceDeco');

  // body
  if (!ghost) add('tail', drawTail(ctx, st, F, K));
  const barePaws = !I.shoes;
  if (!ghost) add('legs', drawLegs(ctx, st, F, K, barePaws) + (barePaws ? '' : drawFeet(ctx, K, F.foot)));
  // where a bare arm meets the body the two share one outline: hide the torso outline over the shoulder caps
  const zx = K.sh - 16, box = 'x="-60" y="-60" width="520" height="840"';
  const ax = K.ch + 1, zone = ctx.def('tzone', `<clipPath id="__ID__" clipPathUnits="userSpaceOnUse"><path d="M-60,-60H${CX - zx}V350H${CX - ax + 1.8}L${CX - ax - 1.8},368H-60ZM${CX + zx},-60H460V368H${CX + ax + 1.8}L${CX + ax - 1.8},350H${CX + zx}Z"/></clipPath>`);
  const caps = [K.armL, K.armR].map(a => `<path d="${armShape(a, K).d}" fill="#000"/>`).join('');
  const tmask = ctx.def('tmask-' + ctx.next('t'), `<mask id="__ID__" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/><g clip-path="url(#${zone})">${caps}</g></mask>`);
  if (!ghost) add('torso', drawTorso(ctx, st, F, K, `url(#${tmask})`));
  // arms
  const sleeves = [];
  for (const it of [effTop, dress, I.outer]) if (it && it.def.sleeve) sleeves.push(it);
  const heldIt = I.held;
  if (heldIt && heldIt.def.grip === 'front') add('armsFront', drawHeld(env, heldIt, K.armR));
  for (const arm of [K.armL, K.armR]) drawArm(env, arm, sleeves, heldIt, add);
  // head
  if (!ghost) {
    add('ears', drawEars(ctx, st, F));
    add('head', drawHead(ctx, st, F));
    add('face', drawEyes(ctx, st, F) + drawNose(st, F) + drawMouth(st, F) + drawBlush(ctx, st));
    add('brows', drawBrows(st, F));
    drawHair(env, add);
  }

  // assemble
  const only = opts.only ? new Set(opts.only) : null;
  let body = '', head = '';
  for (const k of LAYERS) {
    if (only && !only.has(k)) continue;
    const s = (L[k] || []).join('');
    if (!s) continue;
    if (HEAD_LAYERS.has(k)) head += `<g data-l="${k}">${s}</g>`;
    else body += `<g data-l="${k}">${s}</g>`;
  }
  // split: everything before 'ears' is body; head group goes after armsFront
  const vb = opts.viewBox || '0 0 400 720';
  const cls = opts.noAnim ? '' : ' class="char"';
  const extra = opts.wh ? ` width="${opts.wh[0]}" height="${opts.wh[1]}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${cls}${extra} preserveAspectRatio="xMidYMid meet"><defs>${ctx.defsMarkup()}</defs>${body}<g class="headgrp"><g transform="${HEAD_TF}">${head}</g></g></svg>`;
}

/* ---------- set-in sleeves ---------- */
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function sleeveParts(arm, K, sl) {
  const fur = armFurWidth(K);
  const sp = sl.def.sleeve, len = Math.min(arm.len - 2, arm.len * sp.len);
  const ease = sp.ease ?? 3;
  const col = sp.color === 'c2' ? sl.c2 : sl.c1;
  const sw = t => fur(t) + ease + (sp.taper ? (1 - t) * sp.taper : 0);
  // a ribbed cuff grips the wrist and the sleeve blouses over it: the sleeve proper ends where the rib begins
  const rib = sp.cuff === 'rib' && !sp.puff && len > arm.len * .55 ? 8.5 : 0;
  return { sp, len, body: len - rib, rib, col, sw, ease };
}
/* Every sleeved garment shares these armhole anchors (right side; mirrored for the left):
   SH_IN sits just under the shoulder line, SH_PT just outside the shoulder point, ARMPIT just inside the side seam. */
function armhole(K, side, outer) {
  const X = dx => CX + side * dx;
  // the same shoulder line as the garment outline (topRight / jacketPanel), so the sleeve continues it exactly
  return outer
    ? { shIn: { x: X(K.sh - 11), y: 301 }, shPt: { x: X(K.sh + 2), y: 309.5 }, pit: { x: X(K.ch + 3), y: 351 }, pitIn: { x: X(K.ch - 6), y: 346 } }
    : { shIn: { x: X(K.sh - 12), y: 303.5 }, shPt: { x: X(K.sh + 1), y: 311 }, pit: { x: X(K.ch + 2), y: 351 }, pitIn: { x: X(K.ch - 6), y: 346 } };
}
/* Outline of a set-in sleeve. Its top edge carries on from the garment's shoulder line, its under edge starts at
   the armpit, and the root lies inside the garment (which is painted over it). wMax: width of a sleeve worn over this one. */
/* bend at the elbow: u1/u2 = upper arm / forearm directions, theta = inside angle (PI = straight),
   n = unit vector into the crook of the elbow */
function armBend(arm) {
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
  const { S, E, W } = arm;
  const u1 = unit(E.x - S.x, E.y - S.y), u2 = unit(W.x - E.x, W.y - E.y);
  const theta = Math.PI - Math.acos(clamp(u1.x * u2.x + u1.y * u2.y, -1, 1));
  let n = { x: u2.x - u1.x, y: u2.y - u1.y };
  if (Math.hypot(n.x, n.y) < .08) n = { x: CX - E.x, y: 0 };
  const u = unit(u1.x + u2.x, u1.y + u2.y), dt = n.x * u.x + n.y * u.y;
  return { u1, u2, u, n: unit(n.x - u.x * dt, n.y - u.y * dt), theta };
}
/* widest the inside of a bent sleeve may be: its two inner edges must meet before the sleeve ends,
   or the inner outline folds over itself (a spike). Infinity when the bend is gentle or the sleeve is short. */
function bendCap(arm, K, P) {
  const Lf = P.len - K.L1, B = armBend(arm);
  if (Lf < 6 || B.theta > 2.6) return Infinity;
  return Math.max(6, .8 * Lf * Math.tan(B.theta / 2));
}
function sleeveGeom(arm, K, P, wMax, outer) {
  const side = arm.side;
  const sp = samplePolyline(cutPolyline(arm.pts, P.body), 3, 12);
  const N = normals(sp), n = sp.length, L = sp[n - 1].s || 1;
  const flare = P.sp.flare || 0, puff = !!P.sp.puff;
  const O = [], I = [];
  // inside of a sharp elbow: squeeze that side near the bend (fabric bunches in the crook)
  const cap = bendCap(arm, K, P);
  let capI = false, reachUp = 0;
  if (cap < Infinity) {
    const B = armBend(arm), ie = Math.min(n - 1, Math.max(0, sp.findIndex(q => q.s >= K.L1)));
    capI = side * N[ie].x * B.n.x + side * N[ie].y * B.n.y > 0;   // the I edge lies inside the bend
    reachUp = cap / Math.tan(B.theta / 2) + 6;                     // how far up the upper arm the squeeze runs
  }
  const squeeze = (s, w) => cap === Infinity ? w : Math.min(w, cap + Math.max(0, K.L1 - reachUp - s) * .45);
  for (let i = 0; i < n; i++) {
    const s = sp[i].s, u = s / L;
    let w = P.sw(s / arm.len);
    if (wMax) w = Math.min(w, wMax(s / arm.len));
    let wo = w, wi = w;
    if (puff) {   // balloon that rises from the shoulder and is gathered into the cuff
      const b = Math.sin(Math.PI * Math.min(1, (u + .14) / .94));
      wo += 12 * b; wi += 5 * b;
    } else {
      const fl = flare * Math.pow(Math.max(0, (u - .4) / .6), 1.4);
      wo += fl; wi += fl * .6;
    }
    if (cap < Infinity) { if (capI) wi = squeeze(s, wi); else wo = squeeze(s, wo); }
    const ux = -side * N[i].x, uy = -side * N[i].y;   // towards the shoulder side of the arm
    O.push({ x: sp[i].x + ux * wo, y: sp[i].y + uy * wo });
    I.push({ x: sp[i].x - ux * wi, y: sp[i].y - uy * wi });
  }
  const e = n - 1, lastW = [Math.hypot(O[e].x - sp[e].x, O[e].y - sp[e].y), Math.hypot(I[e].x - sp[e].x, I[e].y - sp[e].y)], T = { x: N[e].tx, y: N[e].ty }, U = { x: -side * N[e].x, y: -side * N[e].y };
  /* a line across the sleeve d past its end (negative: before it), wider by grow on each side, bowed towards the hand */
  const across = (d, grow = 0, bow = 2.3) => {
    let c = { x: sp[e].x + T.x * d, y: sp[e].y + T.y * d }, u = U, w = lastW, t = T;
    if (d < 0) { let i = e; while (i > 0 && sp[e].s - sp[i].s < -d) i--; const k = clamp((sp[e].s + d - sp[i].s) / ((sp[i + 1] || sp[i]).s - sp[i].s || 1), 0, 1), j = Math.min(e, i + 1);
      c = { x: lerp(sp[i].x, sp[j].x, k), y: lerp(sp[i].y, sp[j].y, k) }; u = { x: -side * N[i].x, y: -side * N[i].y }; t = { x: N[i].tx, y: N[i].ty };
      w = [Math.hypot(O0[i].x - sp[i].x, O0[i].y - sp[i].y), Math.hypot(I0[i].x - sp[i].x, I0[i].y - sp[i].y)]; }
    const o = { x: c.x + u.x * (w[0] + grow), y: c.y + u.y * (w[0] + grow) }, q = { x: c.x - u.x * (w[1] + grow), y: c.y - u.y * (w[1] + grow) };
    const m = { x: (o.x + q.x) / 2 + t.x * bow * 2, y: (o.y + q.y) / 2 + t.y * bow * 2 };
    return k => { const v = 1 - k; return { x: v * v * o.x + 2 * v * k * m.x + k * k * q.x, y: v * v * o.y + 2 * v * k * m.y + k * k * q.y }; };   // 0: outer edge, 1: inner edge
  };
  const O0 = O.slice(), I0 = I.slice();
  // armhole anchors join in only where they lie behind the shoulder joint (arm hanging down); on a raised arm
  // the upper edge instead grows straight out of the shoulder line at the shoulder seam
  const H = armhole(K, side, outer), S0 = sp[0], t0 = { x: N[0].tx, y: N[0].ty };
  const behind = q => (q.x - S0.x) * t0.x + (q.y - S0.y) * t0.y < 0;
  let top = [H.shIn, H.shPt].filter(behind);
  const raised = !top.length;
  if (raised) top = [H.shIn];
  const shIn = Object.assign({}, H.shIn, { c: true });   // the garment's shoulder line runs straight into the sleeve here
  let rounded = false;
  if (!raised && !puff) {
    // hanging arm: the shoulder line curves down into the sleeve's outer edge (one quadratic, tangent to both)
    let j = 0; while (j < n - 2 && sp[j].s < 14) j++;
    const Q = O[j], m = (H.shPt.y - H.shIn.y) / (H.shPt.x - H.shIn.x);
    // control point = where the shoulder line meets the sleeve edge extended upwards, so both ends are tangent
    const R2 = O[Math.min(n - 1, j + 3)], dx = Q.x - R2.x, dy = Q.y - R2.y;
    let C = { x: Q.x, y: H.shIn.y + (Q.x - H.shIn.x) * m };
    const den = dy - m * dx;
    if (Math.abs(den) > 1e-6) {
      const u = (H.shIn.y + (Q.x - H.shIn.x) * m - Q.y) / den;   // Q + u*(dx,dy) lies on the shoulder line
      if (u > 0 && u < 40) C = { x: Q.x + u * dx, y: Q.y + u * dy };
    }
    const curve = [];
    for (let k = 1; k < 7; k++) { const t = k / 7, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; curve.push({ x: a * H.shIn.x + b * C.x + c * Q.x, y: a * H.shIn.y + b * C.y + c * Q.y }); }
    O.splice(0, j, ...curve);
    top = [];
    rounded = true;
  }
  if (puff) {
    // the outside of a puff is one round curve from the shoulder point to the cuff, fullest just above the cuff
    const Pt = top.length ? top[top.length - 1] : O[0], Q = O[n - 1];
    const C = { x: Q.x + U.x * 22 - T.x * 18, y: Q.y + U.y * 22 - T.y * 18 };
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      O[i] = { x: a * Pt.x + b * C.x + c * Q.x, y: a * Pt.y + b * C.y + c * Q.y };
    }
  }
  let Oc = deloop(O), Ic = deloop(I);   // the inside of a bent elbow folds into a crease instead of a loop
  if (raised && !puff) {
    const a = H.shIn, b = H.shPt, slope = (b.y - a.y) / (b.x - a.x);
    const under = q => q.y > a.y + (q.x - a.x) * slope - 1;
    let k = 0; while (k < Oc.length - 3 && under(Oc[k])) k++;
    Oc = Oc.slice(k);
  }
  const head = rounded ? [shIn] : [shIn, ...top.slice(1)];
  // the end: soft corners and a hem that curves round the arm
  const end = across(0), back = P => { const a = P[P.length - 1], b = P[P.length - 2] || a, l = Math.hypot(a.x - b.x, a.y - b.y) || 1, k = Math.min(1, 1.7 / l); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
  const hem = [.05, .28, .5, .72, .95].map(end);
  const pts = [...head, ...Oc.slice(0, -1), back(Oc), ...hem, back(Ic), ...Ic.slice(0, -1).reverse(), H.pit, H.pitIn];
  return { d: fitted(pts), sp, O: Oc, I: Ic, L, across, cap: smooth([shIn, ...(rounded ? [] : top.slice(1)), ...Oc.slice(0, 9)], false) };
}
/* the side line of a garment where it leaves the armhole: [d, y, 0..1 on the way down], from its points at the shoulder,
   the armpit and below it (topRight, jacketPanel) */
function armpitLine(K, p) {
  const A = [K.sh - 3, 312], B = [K.sh - 1, 328], C = [p + .4, 349], D = [p - .6, 370], out = [];
  const seg = (a, b, c, d, t) => { const u = 1 - t, q = i => { const c1 = b[i] + (c[i] - a[i]) / 6, c2 = c[i] - (d[i] - b[i]) / 6; return u * u * u * b[i] + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * c[i]; }; return [q(0), q(1)]; };
  for (const t of [.62, .8, 1]) out.push(seg(A, B, C, D, t)); for (const t of [.2, .42]) out.push(seg(B, C, D, [p - .6, 392], t));
  const y0 = out[0][1], y1 = out[out.length - 1][1];
  return out.map(([d, y]) => [d, r1(y), (y - y0) / (y1 - y0)]);
}
/* Mask pair used while painting a sleeved garment: 'hide' removes the garment outline where its own sleeves
   cover the armhole, 'seam' draws a thin armhole seam there instead. Only above the armpit and away from the collar. */
function armholeMasks(ctx, K, it, geoms) {
  const Gs = geoms.filter(Boolean), ds = Gs.map(G => G.d);
  if (!ds.length) return null;
  const zx = K.sh - 16, box = 'x="-60" y="-60" width="520" height="840"';
  // K.pitX: where the garment's own side line runs at the armpit; known once it has worked out its outline, so the
  // masks are made when it first paints
  const make = kind => {
    // (the zone's lower edge crosses the line at a slant, following it, so the line starts in a point)
    const p = K.pitX ?? K.ch + 4, edge = armpitLine(K, p), side = s => edge.map(([d, y, k]) => `${X_(s, d + lerp(-1.9, 1.9, k))},${y}`).join('L');
    const zone = ctx.def(`azone-${zx}-${r1(p)}`, `<clipPath id="__ID__" clipPathUnits="userSpaceOnUse"><path d="M-60,-60H${CX - zx}V${edge[0][1]}L${side(-1)}H-60ZM${CX + zx},-60V${edge[0][1]}L${side(1)}H460V-60Z"/></clipPath>`);
    const shapes = c => `<g clip-path="url(#${zone})">${ds.map(d => `<path d="${d}" fill="${c}"/>`).join('')}</g>`;
    return `url(#${ctx.def(kind + '-' + ctx.next('h'), `<mask id="__ID__" maskUnits="userSpaceOnUse" ${box}>${kind === 'hide' ? `<rect ${box} fill="#fff"/>${shapes('#000')}${Gs.map(G => `<path d="${G.cap}" fill="none" stroke="#fff" stroke-width="3.4"/>`).join('')}` : shapes('#fff')}</mask>`)})`;
  };
  let hide, seam;
  return { get hide() { return hide || (hide = make('hide')); }, get seam() { return it.def.noSeam ? null : seam || (seam = make('seam')); } };
}
/* which sleeves actually show on an arm: a sleeve is hidden by a longer one worn over it, and never pokes out
   around a shorter one worn over it (it is clamped to that sleeve's width) */
function visibleSleeves(arm, K, sleeves) {
  const Ps = sleeves.map(it => sleeveParts(arm, K, it));
  return sleeves.map((it, i) => {
    const P = Ps[i];
    if (P.len < 6) return null;
    const over = Ps.slice(i + 1).filter(q => q.len >= 6);
    if (over.some(q => q.len >= P.len - 2)) return null;
    const wMax = over.length ? t => Math.min(...over.map(q => q.sw(t))) - .5 : null;
    return { it, P, G: sleeveGeom(arm, K, P, wMax, ITEM_INDEX.outer[it.def.id] === it.def) };
  });
}

/* draw one arm: fur, sleeves (top/dress/outer), held item, paw. Splits into back/front passes.
   The arm (shoulder to paw) is ONE silhouette; the front pass is a clipped copy of the same drawing,
   so there is no seam at the elbow and no separate hand blob. */
function drawArm(env, arm, sleeves, heldIt, add) {
  const { ctx, K, F, st } = env;
  const spc = SPECIES[st.species];
  const isItemArm = heldIt && K.itemArm === arm;
  const ff = arm.frontFrom;
  const front = ff > 0;
  const A = armShape(arm, K);
  const aid = ctx.shape(A.d);
  const glove = !!spc.paws;
  // a gloved arm is filled dark and the fur-coloured upper arm is laid on top (one edge only: the zigzag)
  const pawCol = glove ? F.acc : F.hand;
  const pawInk = pawCol !== F.limb ? lineOf(pawCol) : F.limbLine;
  let mark = '';
  const cuff = glove ? (arm.cfg === 'down' ? GLOVE_AT : GLOVE_BENT) : F.hand !== F.limb ? .8 : 0;
  if (cuff) mark = path(armUpperD(arm, K, arm.len * cuff, A.wf), { fill: F.limb });
  const furFill = use(aid, { fill: cuff ? pawCol : F.limb });
  // the paw: warm light on the thumb and the knuckles, shade in the fold beside the thumb
  let pawDeco = '', pawTone = '';
  if (A.lit) {
    const k = 'pawlit-' + pawCol.slice(1); ctx.def(k, `<radialGradient id="__ID__"><stop offset="0" stop-color="${lighten(pawCol, .2)}" stop-opacity=".95"/><stop offset="1" stop-color="${lighten(pawCol, .16)}" stop-opacity="0"/></radialGradient>`);
    const { thumb, knuckles, a } = A.lit;
    pawTone = ell(knuckles.x, knuckles.y, A.U * .62, A.U * .74, { fill: ctx.url(k), transform: `rotate(${r1(a)} ${r1(knuckles.x)} ${r1(knuckles.y)})` }) + ell(thumb.x, thumb.y, A.U * .4, A.U * .34, { fill: ctx.url(k), transform: `rotate(${r1(a)} ${r1(thumb.x)} ${r1(thumb.y)})` }) + path(A.shade, shadowFill(.16));
    pawDeco = path(A.creases, { fill: pawInk });
  } else if (A.pads) pawDeco = [[A.pads.palm, 0], ...A.pads.toes.map(p => [`M${r1(p.x - A.pads.r)},${r1(p.y)}A${r1(A.pads.r)},${r1(A.pads.r)} 0 1 1 ${r1(p.x + A.pads.r)},${r1(p.y)}A${r1(A.pads.r)},${r1(A.pads.r)} 0 1 1 ${r1(p.x - A.pads.r)},${r1(p.y)}Z`, 1])]
    .map(([d, toe]) => path(d, { fill: F.pad }) + path(d, shadowFill(.1, { 'clip-path': ctx.clip(d), transform: 'translate(0,0)', mask: shiftMask(ctx, d, -.9, -1.1) }))).join('');
  // the shade down one side and the light along the other belong to the whole arm: the paw drawn again on top takes the same
  const armTone = rimShade(ctx, A.d, .13, { dx: 5 }) + edgeLight(A.d, glove ? F.acc : F.limb, { sw: 2.7, h: 1, op: .5 });
  let fur = underInk(aid, F.limbLine, 2.6) + g(furFill + mark + (spc.stripes ? armStripes(ctx, arm, K, F, A.d) : '') + pawTone + armTone, { 'clip-path': ctx.clipUse(aid) }) + use(aid, { fill: 'none', stroke: F.limbLine, 'stroke-width': 2.7, 'stroke-linejoin': 'round' }) + pawDeco;
  if (ctx.ghost) fur = '';
  let sl = '';
  const vis = (env.sleeveSets.get(arm) || []).filter(Boolean);
  let below = [A.d];
  for (const v of vis) {
    // each sleeve shades what comes out of it: the paw, or the shirt cuff under a jacket
    if (!ctx.ghost || below.length > 1) sl += g(path(sleeveBand(v.G.across(v.P.rib - 3, 1), v.G.across(v.P.rib + 3.4, 1, 2.9)), { fill: SHADOW_TINT, opacity: shadowAt(.13) }), { 'clip-path': ctx.clipAll(below), style: MULTIPLY });
    sl += sleevePaint(ctx, v.G.d, v.it, v.P, arm, K, v.G); below = [A.d, v.G.d];
  }

  if (vis.length && fur) {
    const hem = Math.max(...vis.map(v => v.P.len)) - 4;
    if (hem < arm.len - 8) fur = g(fur, { 'clip-path': ctx.clipAll([armTube(arm, K, hem, arm.len, t => A.wf(t) + 14, 'flat', 'round').d, A.pawClip]) });
    else fur = g(fur, { 'clip-path': ctx.clip(A.pawClip) });
  }
  let pawOver = g(path(A.pawFill, { fill: pawCol }) + pawTone + armTone, { 'clip-path': ctx.clip(A.pawFill) }) + path(A.pawLine, { fill: 'none', stroke: pawInk, 'stroke-width': 2.7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) + pawDeco;
  if (vis.length) {
    const k = ctx.next('pm');
    ctx.def(k, `<mask id="__ID__" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1000" height="1400"><rect x="-300" y="-300" width="1000" height="1400" fill="#fff"/>${vis.map(v => `<path d="${v.G.d}" fill="#000" stroke="#000" stroke-width="2.6"/>`).join('')}</mask>`);
    pawOver = g(pawOver, { mask: ctx.url(k) });
  }
  if (ctx.ghost) pawOver = '';
  const watch = st.wear && st.wear.acc && st.wear.acc.id === 'watch' && arm.side < 0 ? drawWatch(env, arm) : '';
  let back = fur + sl;
  if (!front) {
    if (isItemArm && heldIt.def.grip !== 'front') back += drawHeld(env, heldIt, arm) + pawOver;
    if (arm.hand === 'open') add('top', pawOver);
    add('armsBack', back + watch);
    return;
  }
  add('armsBack', back);
  // front pass: the same drawing again, cut where the arm comes in front of the clothes
  let foreClip, tie = '';
  if (arm.cfg === 'cup' || arm.cfg === 'front') ({ clip: foreClip, tie } = crossCut(env, arm, A, vis, fur));
  else {
    // the clip must be wider than the widest sleeve, or the sleeve edge gets cut off where it meets the torso
    const reach = Math.max(9, ...sleeves.map(it => { const P = sleeveParts(arm, K, it); return (P.sp.ease ?? 3) + (P.sp.flare || 0) + (P.sp.puff ? 14 : 0) + 5; }));
    foreClip = ctx.clipAll([armTube(arm, K, arm.len * ff, arm.len, t => A.wf(t) + reach, 'flat', 'round').d, A.pawClip]);
  }
  let fr = g(g(fur + sl, { opacity: .999 }), { 'clip-path': foreClip }) + tie;
  if (env.cape) { const m = ctx.def('cape', `<mask id="__ID__" maskUnits="userSpaceOnUse" x="-300" y="-300" width="1000" height="1400"><rect x="-300" y="-300" width="1000" height="1400" fill="#fff"/>${env.cape.map(id => `<use href="#${id}" fill="#000" stroke="#000" stroke-width="2.6"/>`).join('')}</mask>`); fr = g(fr, { mask: `url(#${m})` }); }
  if (isItemArm && heldIt.def.grip !== 'front') fr += drawHeld(env, heldIt, arm) + pawOver;
  add('armsFront', fr + watch);
}
/* An arm that crosses the body (拿杯子, 捧手, 捧花): the upper arm hangs at the side, half behind the body; the forearm
   comes across in front of it. In front is everything on the forearm's side of its own upper edge, with that edge
   carried on past the crook of the elbow. Where it still runs over the body it is inked, so the side line of the
   clothes ends on the edge of the forearm, as in a drawing, and there is no cut to see. */
/* the inner edge of a sleeve to the end of its ribbed cuff, and the point on it where the elbow folds */
const foreEdge = v => v.P.rib ? [...v.G.I, v.G.across(v.P.rib)(1)] : v.G.I;
function crookOf(I, dir) { let j = I.length - 1; while (j > 0) { const dx = I[j].x - I[j - 1].x, dy = I[j].y - I[j - 1].y; if ((dx * dir.x + dy * dir.y) / (Math.hypot(dx, dy) || 1) < .94) break; j--; } return j; }
function crossCut(env, arm, A, vis, fur) {
  const { ctx, K, F } = env;
  // the piece that shows at the elbow: the outermost sleeve that reaches past it, or else the fur
  const top = vis.filter(v => v.P.len > K.L1 + 6).pop();
  const I = top ? foreEdge(top) : arm.side > 0 ? A.L : A.R, n = I.length;
  const dirOf = (a, b) => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
  // the forearm's upper edge, followed back from the cuff to the crook (it runs along the forearm but for a little taper)
  const Q = I[crookOf(I, arm.dir)], f = Math.hypot(I[n - 1].x - Q.x, I[n - 1].y - Q.y) > 4 ? dirOf(Q, I[n - 1]) : arm.dir;
  // n: from the arm outwards over that edge (up, towards the upper arm)
  let u = { x: f.y, y: -f.x }; if (u.x * (arm.S.x - Q.x) + u.y * (arm.S.y - Q.y) < 0) u = { x: -u.x, y: -u.y };
  const at = (a, b) => `${r1(Q.x + f.x * a + u.x * b)},${r1(Q.y + f.y * a + u.y * b)}`;
  // (past the crook the cut stays just clear of the edge's own ink, and leaves room for a cuff that flares; the paw is whole)
  const len = Math.hypot(I[n - 1].x - Q.x, I[n - 1].y - Q.y), rise = 2.2 + (top ? (top.P.sp.flare || 0) * .7 : 0);
  const clip = ctx.clipAll([`M${at(0, 0)}L${at(-600, 0)}L${at(-600, -600)}L${at(600, -600)}L${at(600, rise)}L${at(len, rise)}L${at(len * .5, 1.5)}L${at(0, 1.5)}Z`, A.pawClip]);
  const line = top ? lineOf(top.P.col) : F.limbLine, on = bodyClip(env);
  if (!on || ctx.ghost && !top) return { clip, tie: '' };
  return { clip, tie: g(path(`M${at(1.5, 0)}L${at(-46, 0)}`, { fill: 'none', stroke: line, 'stroke-width': top ? 2.6 : 2.7 }), { 'clip-path': on }) };
}
/* the outline of the clothes on the body as a clip: lines and straps that go round the body end where it does */
function bodyClip(env) {
  if (env.bodyClip === undefined) {
    const { ctx } = env;
    const ids = env.bodyShapes.filter(([, d]) => { const ys = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number).filter((v, i) => i % 2); return Math.min(...ys) < 350 && Math.max(...ys) > 395; }).map(q => q[0]);
    const k = 'body-clip'; if (ids.length) ctx.def(k, `<clipPath id="__ID__">${ids.map(id => `<use href="#${id}"/>`).join('')}</clipPath>`);
    env.bodyClip = ids.length ? ctx.url(k) : '';
  }
  return env.bodyClip;
}
/* a strap that comes over a shoulder and goes on round the body: drawn past the edges, cut off by them */
const onBody = (env, s) => bodyClip(env) ? g(s, { 'clip-path': bodyClip(env) }) : s;
/* a band round the sleeve between two lines across it: a cuff or a turn-up, with soft corners */
function sleeveBand(a, b) {
  const L = [.05, .28, .5, .72, .95], side = (k, t) => { const p = a(k), q = b(k); return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) }; };
  return smooth([...L.map(a), side(1, .22), side(1, .78), ...L.slice().reverse().map(b), side(0, .78), side(0, .22)]);
}
const lineAcross = f => { const p = [0, .25, .5, .75, 1].map(f); return smooth(p, false); };
function sleevePaint(ctx, d, sl, P, arm, K, G) {
  // the cloth is cut along the arm: a pattern is turned with the upper arm, and past a bent elbow with the forearm
  const turned = (a, b) => Math.atan2(-(b.x - a.x), b.y - a.y) * 180 / Math.PI, has = sl.patUrl && P.sp.color !== 'c2', t1 = has ? turned(arm.S, arm.E) : 0, t2 = has ? turned(arm.E, arm.W) : 0;
  const cloth = t => has ? ctx.pattern(sl.pat, sl.pc, sl.c1, t) : null, bent = has && P.len > K.L1 + 8 && Math.abs(((t2 - t1 + 540) % 360) - 180) > 9, pat = cloth(t1), patEnd = cloth(P.len > K.L1 + 8 ? t2 : t1);
  const col = P.col, lc = lineOf(col), kind = P.sp.cuff && (P.len > arm.len * .55 || P.sp.puff) ? P.sp.cuff : null;
  let extra = '', under = '', over = '';
  if (bent) { const { u } = armBend(arm), E = arm.E, q = (a, b) => `${r1(E.x + u.x * a - u.y * b)},${r1(E.y + u.y * a + u.x * b)}`;
    extra += g(path(d, { fill: softFill(ctx, col) }) + path(d, { fill: patEnd }), { 'clip-path': ctx.clip(`M${q(0, -60)}L${q(0, 60)}L${q(200, 60)}L${q(200, -60)}Z`) }); }
  if (P.sp.puff) {   // gathers running into the cuff + a soft shadow on the underside
    const at = (u, k) => {
      const o = G.O[Math.round(u * (G.O.length - 1))], q = G.I[Math.round(u * (G.I.length - 1))];
      return { x: lerp(q.x, o.x, k), y: lerp(q.y, o.y, k) };
    };
    let gd = '';
    for (const k of [.16, .38, .6, .82]) {
      const a = at(.94, .5 + (k - .5) * .8), m = at(.6, k + (k - .5) * .3), b = at(.34, k + (k - .5) * .1);
      gd += `M${r1(a.x)},${r1(a.y)}Q${r1(m.x)},${r1(m.y)} ${r1(b.x)},${r1(b.y)}`;
    }
    for (const k of [.4, .62, .82]) { const a = at(.03, k), b = at(.24, k + .06); gd += `M${r1(a.x)},${r1(a.y)}L${r1(b.x)},${r1(b.y)}`; }
    extra += ln(gd, lc, 1.5, { opacity: .5 });
    const sh = [at(.1, 0), at(.4, .14), at(.78, .1), at(.78, 0)];
    extra += path(`M${r1(sh[0].x)},${r1(sh[0].y)}Q${r1(sh[1].x)},${r1(sh[1].y)} ${r1(sh[2].x)},${r1(sh[2].y)}L${r1(sh[3].x)},${r1(sh[3].y)}Z`, shadowFill(.1));
  }
  const X = (a, b, k = 0) => { const p = a(k), q = b(k); return { x: lerp(p.x, q.x, .5), y: lerp(p.y, q.y, .5) }; };
  if (P.rib) {   // the ribbed cuff, drawn first: the sleeve blouses over its top edge
    const cc = shadeOf(col, .1), a = G.across(-2.5, -2), b = G.across(P.rib, -2.2);
    let ribs = ''; for (let k = .06; k < 1; k += .11) { const p = a(k), q = b(k); ribs += `M${r1(p.x)},${r1(p.y)}L${r1(q.x)},${r1(q.y)}`; }
    under = paint(ctx, sleeveBand(a, b), cc, { sw: 2.4, edge: .3, extra: evenLine(ribs, lineOf(cc), 1.1, { opacity: .45 }) + path(sleeveBand(G.across(-1), G.across(3.6)), shadowFill(.14)) });
    const p1 = G.across(-1), p2 = G.across(-9); let fd = '';   // cloth gathering into the rib
    for (const [k, k2] of [[.2, .26], [.44, .42], [.7, .64], [.86, .76]]) { const p = p1(k), q = p2(k2); fd += `M${r1(p.x)},${r1(p.y)}L${r1(q.x)},${r1(q.y)}`; }
    extra += ln(fd, lc, 1.4, { opacity: .5 });
  } else if (kind) {   // a shirt cuff, or a facing in another colour, laid over the end of the sleeve
    const cc = kind === 'c2' ? sl.c2 : kind === 'band' || kind === 'rib' ? (kind === 'rib' ? shadeOf(col, .08) : col) : kind, w = P.sp.puff ? 7 : 9.5, grow = kind === 'band' ? .3 : .9;
    const a = G.across(-w, grow), b = G.across(.4, grow), bd = sleeveBand(a, b);
    over = path(sleeveBand(G.across(-w - 2.6), G.across(-w + 1)), shadowFill(.1)) + paint(ctx, bd, cc, { sw: 2.3, edge: .75, pat: kind === 'band' || kind === 'rib' ? patEnd : null,
      extra: kind === 'band' && !P.sp.puff ? stitch(lineAcross(G.across(-w + 2.4, 0)), lighten(lc, .35), .8, { opacity: .55 }) : kind === 'rib' ? evenLine(Array.from({ length: 9 }, (_, i) => { const p = a(.08 + i * .105), q = b(.08 + i * .105); return `M${r1(p.x)},${r1(p.y)}L${r1(q.x)},${r1(q.y)}`; }).join(''), lineOf(cc), 1, { opacity: .35 }) : '' });
    if (kind === 'band' && !P.sp.puff) { const q = X(a, b, arm.side > 0 ? .8 : .8); over += circ(q.x, q.y, 1.9, { fill: lighten(col, .5), stroke: lc, 'stroke-width': 1 }); }
  }
  if (P.sp.fold) extra += ln(lineAcross(G.across(-P.sp.fold, 1.5)), lc, 1.7, { opacity: .8, pen: false }) + stitch(lineAcross(G.across(-P.sp.fold - 2, 1.5)), lc, .8, { opacity: .4 });
  if (P.sp.roll) {   // turned up: a band of its own standing off the sleeve
    const w = 12; over = path(sleeveBand(G.across(-w - 3), G.across(-w + 1)), shadowFill(.13)) + paint(ctx, sleeveBand(G.across(-w, 1.7), G.across(.8, 1.7)), lighten(col, .07), { sw: 2.5, edge: .9, pat: patEnd, extra: path(sleeveBand(G.across(-w * .42, 3), G.across(1.4, 3)), shadowFill(.05)) });
  }
  // long sleeves bunch into creases on the inside of the elbow
  if (!P.sp.puff && P.len > K.L1 + 14) extra += elbowCrease(arm, K, P, lc);
  // a short sleeve is in shade where it hangs against the body, the far one along its outer edge too
  const short = P.len < K.L1 && !P.sp.puff;
  if (short) { const n = G.I.length, a = G.I[0], m = G.I[Math.round(n * .5)], q = G.across(-1)(.7), z = G.across(5, 1)(.66), c = G.across(5, 6)(1);
    extra += path(`M${r1(a.x)},${r1(a.y - 4)}Q${r1(lerp(m.x, q.x, .4))},${r1(lerp(m.y, q.y, .3))} ${r1(q.x)},${r1(q.y)}L${r1(z.x)},${r1(z.y)}L${r1(c.x)},${r1(c.y)}L${r1(m.x + (CX - m.x) * .4)},${r1(m.y)}Z`, shadowFill(.12)) + (arm.side > 0 ? rimShade(ctx, d, .1, { dx: 2.6, dy: .6 }) : ''); }
  return under + paint(ctx, d, col, { pat, sw: 2.6, shade: short ? false : undefined, extra: extra + (sl.def.sleeveDeco ? sl.def.sleeveDeco(ctx, sl, P, arm, K, G) : '') }) + over + (sl.def.sleeveOver ? sl.def.sleeveOver(ctx, sl, P, arm, K, G) : '');
}
function elbowCrease(arm, K, P, lc) {
  const { E } = arm, { u, n, theta } = armBend(arm);
  const w = Math.min(P.sw(K.L1 / arm.len), bendCap(arm, K, P));
  // the crook corner: where the two inner edges meet (on a straight arm, simply the inner edge)
  const dc = Math.min(w / Math.max(Math.sin(theta / 2), .3), w * 2.4);
  const at = (a, b) => ({ x: r1(E.x + n.x * a + u.x * b), y: r1(E.y + n.y * a + u.y * b) });
  const sharp = dc > w * 1.3, k1 = sharp ? .42 : .06, k2 = sharp ? .52 : .16;   // a deep crook gets shorter creases
  const a1 = at(dc + 1, -7), m1 = at(lerp(dc, dc * k1, .55), -3), e1 = at(dc * k1, 0), a2 = at(dc + 1, 5.5), m2 = at(lerp(dc, dc * k2, .55), 3.4), e2 = at(dc * k2, 1.8);
  return path(`M${a1.x},${a1.y}Q${m1.x},${m1.y} ${e1.x},${e1.y}Q${m2.x},${m2.y} ${a2.x},${a2.y}Z`, shadowFill(.07))
    + ln(`M${a1.x},${a1.y}Q${m1.x},${m1.y} ${e1.x},${e1.y}M${a2.x},${a2.y}Q${m2.x},${m2.y} ${e2.x},${e2.y}`, lc, 1.2, { opacity: .36 });
}
function ribLines(sp, wf, col) {
  let s = '';
  const N = normals(sp);
  for (let i = 0; i < sp.length; i += 1) {
    const w = wf(i / (sp.length - 1)) + 1;
    s += `M${r1(sp[i].x + N[i].x * w)},${r1(sp[i].y + N[i].y * w)}L${r1(sp[i].x - N[i].x * w)},${r1(sp[i].y - N[i].y * w)}`;
  }
  return ln(s, col, 1, { opacity: .45 });
}
function armStripes(ctx, arm, K, F, d, from = 0) {
  let s = '';
  for (const [f, w, inn] of [[.3, 7, .1], [.44, 6.4, -.1], [.6, 7, .05], [.74, 6.4, -.12], [.87, 5.4, .1]]) {
    const sAt = arm.len * f; if (sAt < from) continue;
    const p = cutPolyline(arm.pts, sAt), q = p[p.length - 1], q0 = p[p.length - 2];
    const dx = q.x - q0.x, dy = q.y - q0.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * arm.side, ny = dx / l * arm.side, r = K.arm + 2.4;
    s += claw(q.x + nx * r, q.y + ny * r, q.x + nx * r * inn + dx / l * 4, q.y + ny * r * inn + dy / l * 4, w, arm.side * 2.4);
  }
  return path(s, { fill: F.acc, 'clip-path': ctx.clip(d) });
}
function drawHeld(env, it, arm) {
  const { K } = env;
  let at = gripPoint(arm, K);
  if (it.def.grip === 'front') {
    const o = gripPoint(K.armL, K), p = gripPoint(K.armR, K);
    at = { x: (o.x + p.x) / 2, y: (o.y + p.y) / 2 };
  }
  return it.def.draw(env, it, at, arm) || '';
}
function drawWatch(env, arm) {
  const { ctx, K, st } = env;
  const it = itemOf('acc', st.wear.acc);
  const p = cutPolyline(arm.pts, arm.len - 9);
  const q = p[p.length - 1], q0 = p[p.length - 2];
  const ang = Math.atan2(q.y - q0.y, q.x - q0.x) * 180 / Math.PI;
  // a leather strap with its keeper, a round case with lugs and crown, ticks, hands, a small second dial
  const w = K.arm - .4, c = it.c1, h = it.c2, cl = lineOf(c), hl = lineOf(h), th = lighten(h, .5);
  const strap = smooth([[-5.6, -w - 1.6, 1], [0, -w - 2.8], [5.6, -w - 1.6, 1], [6, 0], [5.6, w + 1.6, 1], [0, w + 2.8], [-5.6, w + 1.6, 1], [-6, 0]]);
  const hour = a => [r2(Math.cos(a) * 4.9), r2(Math.sin(a) * 4.9), r2(Math.cos(a) * 5.9), r2(Math.sin(a) * 5.9)];
  const ticks = Array.from({ length: 12 }, (_, i) => { const [a, b, x, y] = hour(i * Math.PI / 6); return `M${a},${b}L${x},${y}`; }).join('');
  return g(bit(ctx, strap, h, { sw: 1.9, edge: .7, extra: stitch(`M-3.6,${-w - 1}V-9M3.6,${-w - 1}V-9M-3.6,9V${w + 1}M3.6,9V${w + 1}`, th, .85) + path(`M-9,${w * .5}H9V${w + 5}H-9Z`, shadowFill(.12)) })
    + path('M-5.4,-9.6h3v4h-3zM2.4,-9.6h3v4h-3zM-5.4,5.6h3v4h-3zM2.4,5.6h3v4h-3z', { fill: c, stroke: cl, 'stroke-width': 1.1 }) + path('M7.6,-1.9h3.4v3.8h-3.4z', { fill: c, stroke: cl, 'stroke-width': 1.2 })
    + circ(.6, .9, 9, { fill: cl }) + circ(0, 0, 8.6, { fill: c, stroke: cl, 'stroke-width': 1.6 }) + path('M-7.4,-1.6A7.6,7.6 0 0 1 .4,-7.5', { fill: 'none', stroke: '#fff4cc', 'stroke-width': 1.3, 'stroke-linecap': 'round' }) + circ(0, 0, 6.6, { fill: '#fffaf0', stroke: cl, 'stroke-width': .9 })
    + evenLine(ticks, '#4a3a3a', .7) + circ(-2.6, 0, 1.6, { fill: 'none', stroke: '#b8a98f', 'stroke-width': .6 }) + evenLine('M0,0L2.2,-2.6', '#2a2233', 1.3) + evenLine('M0,0L4.4,1.4', '#2a2233', .9) + circ(0, 0, .9, { fill: '#c9374b' }) + path('M-4.6,-2.6Q-3.4,-4.8 -.8,-5.2L-3.6,1Z', { fill: '#fff', opacity: .6 }),
    { transform: `translate(${r1(q.x)},${r1(q.y)}) rotate(${r1(ang)})` });
}

/* ---- wear_parts.js ---- */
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

/* ---- wear_base.js ---- */
/* ===== wear_base.js — garment shape helpers + base underlayers ===== */
/* torso garment (right half points). o: neck ('crew'|'v'|'scoop'|'square'|'turtle'|'wide'|'collar'), hem, ease, sleeveless, flare, vDepth,
   seam (the bodice of a dress), chest (stop above the waist: the caller draws the rest of a one-piece itself),
   drop (how far the hem hangs lower in the middle), tail (a shirt tail: the hem rises that much at the sides) */
function topRight(K, o = {}) {
  const e = Math.min(o.ease ?? 3, K.layered ? 4 : 99), hem = o.hem ?? 462, fl = o.flare ?? 0;
  const pts = [];
  K.pitX = K.ch + e + .6;
  switch (o.neck || 'crew') {
    case 'crew': pts.push(...crewEdge(K, { dy: o.neckDrop }).top.map(([d, y, c]) => [CX + d, y, c])); break;
    case 'v': pts.push([CX, o.vDepth || 340, 1], [CX + K.neck + 5, 291, 1]); break;
    case 'scoop': pts.push([CX, 320], [CX + 13, 316.4], [CX + K.neck + 7, 305], [CX + K.neck + 10.4, 296.4, 1]); break;
    case 'square': pts.push([CX, 326, 1], [CX + 22, 326, 1], [CX + 24, 304, 1]); break;
    case 'turtle': pts.push([CX, 296], [CX + K.neck + 4, 292]); break;
    case 'wide': pts.push([CX, 310.5], [CX + 14, 308], [CX + K.neck + 9, 301.4], [CX + K.neck + 13.6, 296.6, 1]); break;
    case 'collar': pts.push([CX, 296, 1], [CX + K.neck + 3, 292]); break;
    case 'open': pts.push([CX, o.vDepth || 312, 1], [CX + 9, 301], [CX + K.neck + 1.6, 288.5, 1]); break;
  }
  if (o.sleeveless) {
    const strap = o.strap ?? 10;
    const sx = Math.min(CX + K.sh - 14, pts[pts.length - 1][0] + strap);
    pts.push([sx, 302, 1], [CX + K.sh - 7, 306, 1], [CX + K.sh - 10, 330], [CX + K.ch + e - 1, 362]);
  } else {
    // shoulder line runs out to the shoulder point; the armhole below it is covered by the set-in sleeve
    // (a straight line to a corner: the sleeve's own edge carries on from there. Below it the cloth covers the shoulder)
    pts.push([CX + K.sh - 12, 303.5], [CX + K.sh - 1, 309.8, 1], [CX + K.sh + .7, 314.6], [CX + K.sh - .8, 328], [CX + K.ch + e + 1, 349], [CX + K.ch + e, 370]);
  }
  if (o.chest) return pts;
  // an untucked top hangs over the trousers, so it is never narrower than the waistband / hips under it;
  // a tucked top or a dress bodice may follow the waist
  const fitted = o.fit === 'fitted' || K.tucked, cover = y => fitted ? 0 : hipCover(K, y);
  const wideAt = (y, x) => Math.max(x, cover(y)), at = (y, x) => [CX + wideAt(y, x), y];
  // the bodice of a dress ends in a seam at the waist, exactly as wide as the skirt sewn on there
  if (o.seam) { const w = seamHalf(K, hem) + e + .6; pts.push([CX + w - .4, lerp(370, hem, .72)], [CX + w, hem, 1], [CX, hem + 3.5]); return pts; }
  // the hem hangs round the body: soft corners, lower in the middle; a shirt tail sweeps up to the side seams
  const drop = o.drop ?? 5.4, tail = o.tail || 0;
  // (a corner is cut off short: with the round joins of the ink that reads as soft)
  const end = x => tail ? [[CX + x, hem - tail - 2], [CX + x - 1.4, hem - tail + 1.2], [CX + x * .8, hem - tail * .28], [CX + x * .46, hem + 2.6], [CX, hem + 3.4]]
    : [[CX + x, hem - 2.4, 1], [CX + x - 2, hem + .4, 1], [CX + x * .56, hem + drop * .72], [CX, hem + drop]];
  if (o.boxy) { pts.push(at(404, K.ch + e + fl * .25 - 1), ...end(wideAt(hem, K.ch + e + fl + 1))); return pts; }
  // tucked in: the cloth blouses a little over the waistband before it goes under it
  if (K.tucked && o.fit !== 'fitted') { const y = K.waistY, k = clamp((y - 410) / 40, 0, 1), w = lerp(lerp(K.wa, K.ch, .35), Math.max(K.hi, K.wa), k * 1.6) + e; if (k > .2) pts.push([CX + lerp(K.wa, K.ch, .4) + e, 406]); pts.push([CX + w + 1.4, y - 14], [CX + w + 1.2, y - 4], [CX + w - 1.6, y + 1.6], [CX + w - 1.6, y + 30, 1], [CX, y + 30]); return pts; }
  const waist = fitted ? lerp(K.wa, K.ch, .35) : lerp(K.wa, K.ch, .85), hips = Math.max(K.hi, waist);
  pts.push(at(410, waist + e + fl * .3));
  // a short top stops where its hem is: the side never runs on below it
  if (hem - tail < 452) pts.push(...end(wideAt(hem - tail, lerp(waist, hips, clamp((hem - tail - 412) / 40, 0, 1)) + e + fl)));
  else pts.push(at(450, hips + e + fl * .7), ...end(wideAt(hem, hips + e + fl + 1)));
  return pts;
}
/* how wide clothes must be at height y to go over the waistband and hips of what is worn under them */
const hipCover = (K, y) => y < 400 ? 0 : Math.max(torsoHalfAt(K, Math.min(y, 452)), y >= 452 ? K.hi : 0) + (K.layered ? 6.2 : 7.5);
/* half width of a skirt's top edge at height y (shared by bodices, skirts and one-piece dresses) */
const seamHalf = (K, y) => Math.max(K.wa, torsoHalfAt(K, y));
/* bottoms: pants/shorts outline. o: waist(y), hem(y), ease, flare(extra half width at hem), cuff */
function pantsRight(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 668, fl = o.flare ?? 0;
  K.legs = { hem, ease: e };   // boots worn under them stay inside (upperD)
  const pts = [[CX, wY], [CX + K.wa + e, wY, 1], [CX + lerp(K.wa, K.hi, .5) + e, 432], [CX + K.hi + e, 452]];
  const ys = [490, 530, 570, 610, 650].filter(y => y < hem - 8);
  const fAt = y => fl * clamp((y - 480) / (hem - 480), 0, 1);
  for (const y of ys) pts.push([CX + legEdgeAt(K, y).o + e + fAt(y), y]);
  const eh = legEdgeAt(K, hem);
  const cy = o.crotch ?? Y.crotch + 6;
  // the two legs part below the crotch: inner edge never closer to the centre than this V
  const nIn = o.notch ?? 4;
  const minIn = y => lerp(1.2, nIn, clamp((y - cy) / Math.max(1, hem - cy), 0, 1));
  // the hem curves round the leg, with soft corners
  const xo = CX + eh.o + e + fl, xi = CX + Math.max(minIn(hem), eh.i - e * .6 - fl * .5);
  pts.push([xo, hem - 2], [xo - 1.7, hem + .4], [(xo + xi) / 2, hem + 3], [xi + 1.7, hem + .8], [xi, hem - 1.6]);
  for (const y of ys.slice().reverse()) if (y > cy + 6) pts.push([CX + Math.max(minIn(y), legEdgeAt(K, y).i - e * .6 - fAt(y) * .5), y]);
  pts.push([CX + 1.2, cy, 1], [CX, cy]);
  return pts;
}
/* skirt outline. o: waist, hem, ease, flare (hem half width beyond hip) */
function skirtRight(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 530, fl = o.flare ?? 20;
  const hipW = Math.max(K.hi, K.wa) + e;
  const wW = seamHalf(K, wY);
  return [[CX, wY], [CX + wW + e, wY, 1], [CX + lerp(K.wa, hipW, .7) + e * .3, 436], [CX + hipW + fl * .35, 466], [CX + hipW + fl, hem, 1], [CX, hem + 4]];
}
/* paint a symmetric garment */
function garment(env, it, right, o = {}) {
  const d = S(right), sailor = it.pat === 'stripe' && !o.noPat && it.def.slot === 'top';   // stripes go round the body: they are drawn, not printed
  // an untucked top shades the trousers / skirt just under its hem
  const cast = it.def.slot === 'top' && !env.K.tucked && env.castOnHips ? dropShadow(d + (o.castD || ''), env.castOnHips, .16, 1.4, 4.2) : '';
  return cast + (o.behind || '') + paint(env.ctx, d, o.col || it.c1, { pat: o.noPat || sailor ? null : it.patUrl, shade: o.shade, extra: (sailor ? roundStripes(env.K, it.pc) : '') + (o.extra || ''), sw: o.sw, edge: o.edge });
}
function roundStripes(K, col, y0 = 292, y1 = 500, step = 13.4, th = 5.4) {
  const w = Math.max(K.sh, K.hi, K.wa) + 26; let d = '';
  for (let y = y0; y < y1; y += step) { const b = clamp((y - 296) / 150, 0, 1) * 6 - 1; d += bandD([[0, y + b], [w * .5, y + b * .74], [w, y, 1]], [[0, y + b + th], [w * .5, y + b * .74 + th], [w, y + th, 1]]); }
  return path(d, { fill: col });
}
/* a knitted pullover or cardigan body: it blouses over a ribbed hem that grips the hips.
   o: neck, vDepth, ease, hem (lower edge of the rib), rib (its height), extra (what is knitted into it), ribUnder (stripes in the rib) */
function knitTop(env, it, o = {}) {
  const { K, ctx } = env, e = Math.min(o.ease ?? 5, K.layered ? 4 : 99), hem = o.hem ?? 470, rib = o.rib ?? 13, y0 = hem - rib, col = o.col || it.c1;
  const hw = K.layered ? hipCover(K, 452) + .8 : Math.max(K.hi + e + 3, hipCover(K, 452) + 2.6, K.ch + e + 1), R = topRight(K, { ...o, ease: e, chest: true }), lc = lineOf(col);
  R.push([CX + Math.max(lerp(K.wa, K.ch, .85) + e + 1, hipCover(K, 410)), 408], [CX + hw + .6, y0 - 13], [CX + hw + .8, y0 - 3], [CX + hw - 1.8, y0 + 2.4], [CX + hw * .55, y0 + 5.2], [CX, y0 + 6.4]);
  const band = ribHem(ctx, K, col, y0, hem, hw - 1.4, { under: o.ribUnder, col: o.ribCol });
  const pull = gathers([[-hw * .74, .8, 2], [-hw * .46, 1, 1.4], [-hw * .14, .7, .5], [hw * .2, .9, -.6], [hw * .5, 1.1, -1.6], [hw * .78, .8, -2.4]], x => y0 + 5.6 - 5 * (x / hw) * (x / hw), 9, lc, .42);
  return garment(env, it, R, { shade: false, castD: band.d, behind: band.s, col: o.col, edge: o.edge, extra: (o.extra || '') + bodyShade(K, y0 + 4, { a: K.ch + e + 1, k: o.shadeK ?? 1 }) + pull });
}
/* shirt collar, as in the reference: a stand (band) round the neck that closes on the top button, and two wings
   folded over it that lie flat and spread out over the collarbones. Right wing; the left one is its mirror.
   o.wide: wider spread, o.point: narrow point collar (shows inside a jacket's lapels), o.long: longer points */
function collarWing(K, o = {}) {
  const w = K.neck, d = (w - 17) * .6;
  if (o.point) return [[CX + 2.5, 303, 1], [CX + w + 1.5, 288], [CX + w + 4, 296], [CX + 15.5 + d, o.long ? 328 : 323, 1], [CX + 4.5, 309.5, 1]];
  const py = o.long ? 330 : 324, px = w + (o.wide ? 12 : 9.4);
  return [[CX + 2.5, 303, 1], [CX + w * .62, 296], [CX + w + 1.6, 286.4, 1], [CX + w + 8, 288.4], [CX + w + 14.6, 297, 1], [CX + px, py, 1], [CX + px * .52, 314.6], [CX + 4.6, 309.6, 1]];
}
/* o.pat: fabric pattern, o.buttonDown: little buttons under the points, o.stitch: topstitch colour, o.tip: a coloured line along the edge */
function shirtCollar(ctx, K, col, o = {}) {
  const w = K.neck, lc = lineOf(col), R = collarWing(K, o);
  const band = smooth([[CX - w - 2, 283.5, 1], [CX - w * .45, 292.5], [CX, 297], [CX + w * .45, 292.5], [CX + w + 2, 283.5, 1], [CX + w + 3.5, 291, 1], [CX + w * .5, 300], [CX, 305],
    [CX - w * .5, 300], [CX - w - 3.5, 291, 1]]);
  // topstitch: the wing outline pulled in towards its middle
  const inset = (pts, k = .84) => { const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; return smooth(pts.map(([x, y, c]) => [r1(mx + (x - mx) * k), r1(my + (y - my) * k), c])); };
  let s = paint(ctx, band, shadeOf(col, .06), { pat: o.pat, shade: false, sw: 2.2, noMask: true, extra: path(`M${CX - 40},280H${CX + 40}V291Q${CX},303 ${CX - 40},288Z`, shadowFill(.13)) }) + btns([[CX, 300.6]], o.btn || lighten(col, .5), 2.1);
  const L = R.map(([x, y, c]) => [mirX(x), y, c]);
  for (const pts of [L, R]) {
    const d = smooth(pts);
    // the wing lies on the shirt: a thin cast shadow down-right of it (light from the upper left)
    s += path(d, shadowFill(.16, { transform: 'translate(1.4,2.8)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.3, edge: .85, noMask: true,
      extra: o.tip ? path(inset(pts, .8), { fill: 'none', stroke: o.tip, 'stroke-width': 1.5 }) : o.point ? '' : stitch(inset(pts), o.stitch || lc, .8, { opacity: o.stitch ? .9 : .35 }) });
  }
  if (o.buttonDown) s += btns([R[3], L[3]].map(p => [r1(lerp(p[0], CX, .13)), p[1] - 4.5]), lighten(col, .5), 1.7);
  return s;
}
/* a collar worn open: the wings fall back from a V, the inside of the stand showing beside the neck. v: the point of the V */
function openCollar(ctx, K, col, o = {}) {
  const n = K.neck, v = o.v ?? 312, lc = lineOf(col), t = o.t ?? 0;
  const W = [[.4, v, 1], [8.6, v - 12.4], [n - .8, 290], [n + 1.8, 284.4, 1], [n + 7.8, 287.4], [n + 14.6 + t, 297, 1], [n + 10 + t, 322 + t * .6, 1], [n - 1.6, 313.4 + t * .3], [9.6, v - 1.4]];
  const inn = s => path(sideD([[.4, v - .4, 1], [6, v - 13], [n - 4.6, 290.6], [n - .4, 282, 1], [n + 5, 285, 1], [n - .4, 293], [9, v - 8]], s), { fill: shadeOf(col, .2), stroke: lc, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  const st = W.map(([d, y]) => [d, y]), mx = st.reduce((a, p) => a + p[0], 0) / st.length, my = st.reduce((a, p) => a + p[1], 0) / st.length;
  const wing = s => { const d = sideD(W, s);
    return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.3, edge: .9, noMask: true, extra: o.stitch ? stitch(sideD([[lerp(W[5][0], mx, .16), lerp(W[5][1], my, .16), 1], [lerp(W[6][0], mx, .2), lerp(W[6][1], my, .22), 1], [n - 1.4, 310.6 + t * .3], [12, v - 4]], s, false), o.stitch, .95) : '' }); };
  return both(inn) + both(wing);
}
function hoodBack(ctx, K, col) {
  const d = S([[CX, 262], [CX + 26, 263], [CX + 44, 270], [CX + K.neck + 36, 284], [CX + K.neck + 40, 300], [CX + K.neck + 30, 314], [CX, 316]]);
  const fold = S([[CX, 280], [CX + K.neck + 10, 280], [CX + K.neck + 24, 288], [CX + K.neck + 26, 300], [CX, 300]]);
  return paint(ctx, d, col, { shade: false, extra: path(fold, { fill: shadeOf(col, .14) }) + ln(`M${CX + K.neck + 30},286Q${CX + K.neck + 34},296 ${CX + K.neck + 31},306M${CX - K.neck - 30},286Q${CX - K.neck - 34},296 ${CX - K.neck - 31},306`, lineOf(col), 1.3, { opacity: .5 }) });
}
/* soft fold shadows on a woven top, as in the reference: crescents running from under the arms down towards the
   waist, deeper on the right (away from the light); multiplied on like every shadow (pass inside the garment's extra) */
function sideFolds(K, hem = 466, k = 1) {
  const one = (s, depth) => {
    const X = x => r1(CX + s * x), a = K.ch - 1, b = K.ch + 2;
    return path(`M${X(a)},356Q${X(a - 13)},384 ${X(a - 20)},${416}Q${X(a - 9)},388 ${X(a)},356Z`, shadowFill(depth * k))
      + path(`M${X(b)},402Q${X(b - 16)},${(402 + hem) / 2 + 4} ${X(b - 30)},${hem - 6}Q${X(b - 12)},${(402 + hem) / 2 - 2} ${X(b)},402Z`, shadowFill(depth * .9 * k));
  };
  return one(1, .1) + one(-1, .06);
}
function buttons(xs, ys, col, r = 2.6) {
  let s = '';
  for (const y of ys) for (const x of xs) s += circ(x, y, r, { fill: col, stroke: lineOf(col), 'stroke-width': 1.2 });
  return s;
}
function pocket(x, y, w, h, col, o = {}) {
  const lc = lineOf(col);
  let s = path(`M${x},${y}h${w}v${h - 4}q0,4 -4,4h${-(w - 8)}q-4,0 -4,-4z`, { fill: o.fill || 'none', stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  if (o.pleat) s += ln(`M${x + w / 2 - 3},${y + 6}V${y + h - 1}M${x + w / 2 + 3},${y + 6}V${y + h - 1}`, lc, 1.1, { opacity: .45 });
  // the flap lies on the pocket: a thin cast shadow under it
  if (o.flap) s += path(`M${x - 1},${y - 1}h${w + 2}v7q-${(w + 2) / 2},5 -${w + 2},0z`, shadowFill(.14, { transform: 'translate(1,2.2)' }))
    + path(`M${x - 1},${y - 1}h${w + 2}v7q-${(w + 2) / 2},5 -${w + 2},0z`, { fill: o.flapFill || col, stroke: lc, 'stroke-width': 1.8, 'stroke-linejoin': 'round' })
    + (o.flapButton ? circ(x + w / 2, y + 6.5, 2.8, { fill: o.flapButton, stroke: lineOf(o.flapButton), 'stroke-width': 1.1 }) : circ(x + w / 2, y + 6, 1.6, { fill: lc }));
  if (o.stitch) s += stitch(`M${x + 2.5},${y + 2.5}v${h - 6}M${x + w - 2.5},${y + 2.5}v${h - 6}`, o.stitch, 1.1);
  return s;
}

/* ---- base layers, used when slots are empty ---- */
BASE_ITEMS.push(
  { id: 'basetank', name: '打底背心', c1: '#fdf5e9', tags: [], draw: (env, it) => garment(env, it, topRight(env.K, { neck: 'scoop', sleeveless: true, hem: 458, strap: 9 })) },
  { id: 'baseshorts', name: '打底短裤', c1: '#cbbfb5', tags: [], draw: (env, it) => garment(env, it, pantsRight(env.K, { hem: 500, ease: 2.5 })) },
);

/* ---- wear_tops.js ---- */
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

/* ---- wear_bottoms.js ---- */
/* ===== wear_bottoms.js — bottoms & one-pieces ===== */
/* waistband: it curves round the body, belt loops and a button on top of it */
function waistband(K, col, o = {}) {
  const e = o.ease ?? 3, y = o.y ?? 410, h = o.h ?? 12, lc = lineOf(col), bow = o.bow ?? 2.4;
  const w = Math.max(K.wa, torsoHalfAt(K, y + h * .5)) + e;
  const yAt = x => bow * (1 - (x / w) * (x / w));
  const band = smooth([[CX - w, y + .6, 1], [CX - w * .5, y + yAt(w * .5)], [CX, y + bow], [CX + w * .5, y + yAt(w * .5)], [CX + w, y + .6, 1], [CX + w + .8, y + h, 1], [CX + w * .5, y + h + yAt(w * .5)], [CX, y + h + bow], [CX - w * .5, y + h + yAt(w * .5)], [CX - w - .8, y + h, 1]]);
  let s = (o.cast === false ? '' : path(band, shadowFill(.12, { transform: 'translate(.8,2.8)' }))) + flat(band, shadeOf(col, .04), lc, 2.2, { light: .7 });
  if (o.stitch !== false) { const c = o.stitch || lighten(col, .34), op = { opacity: o.stitch ? .95 : .7 }; s += stitch(smooth([[CX - w + 2, y + h - 2.6], [CX, y + h - 2.6 + bow], [CX + w - 2, y + h - 2.6]], false), c, .85, op) + (o.stitch ? stitch(smooth([[CX - w + 2, y + 3], [CX, y + 3 + bow], [CX + w - 2, y + 3]], false), c, .85, op) : ''); }
  // the overlap in front ends in an edge of its own
  if (o.lap) s += ln(`M${CX + o.lap},${r1(y + bow)}V${r1(y + h + bow)}`, lc, 1.5, { opacity: .75, pen: false });
  if (o.loops) K.loops = { col, at: [-w + 8, -20, 20, w - 8] };   // a belt goes under them
  if (o.loops) for (const x of [-w + 8, -20, 20, w - 8]) { const d = `M${CX + x - 2.3},${r1(y - .8 + yAt(x))}h4.6v${h + 3}h-4.6z`; s += path(d, shadowFill(.14, { transform: 'translate(1,1.4)' })) + flat(d, col, lc, 1.5, { light: .9 }); }
  if (o.button) s += circ(CX + .5, y + h / 2 + bow + .7, 3.1, { fill: lineOf(o.button) }) + circ(CX, y + h / 2 + bow, 3.1, { fill: o.button, stroke: lineOf(o.button), 'stroke-width': 1.3 }) + path(`M${CX - 1.7},${r1(y + h / 2 + bow - .3)}A1.8,1.8 0 0 1 ${CX + .1},${r1(y + h / 2 + bow - 1.8)}`, { fill: 'none', stroke: '#fff', 'stroke-width': .9, 'stroke-linecap': 'round', opacity: .8 });
  return s;
}
/* outer (o) and inner (i) edge of a trouser leg at height y */
function legAt(K, o = {}) {
  const e = o.ease ?? 6, hem = o.hem ?? 640, fl = o.flare ?? 4, cy = o.crotch ?? Y.crotch + 6, f = y => clamp((y - 480) / (hem - 480), 0, 1);
  return y => { const a = legEdgeAt(K, y); return { o: a.o + e + fl * f(y), i: Math.max(lerp(1.4, o.notch ?? 7, clamp((y - cy) / Math.max(1, hem - cy), 0, 1)), a.i - e * .6 - fl * .5 * f(y)) }; };
}
/* shade down the side of each leg that is away from the light: nothing at the top, widening towards the hem */
function legShade(K, o = {}) {
  const at = legAt(K, o), hem = o.hem ?? 640, cy = o.crotch ?? Y.crotch + 6, out = y => CX + at(y).o, inn = y => CX - at(y).i;
  const strip = (edge, y0, w) => { const L = [], R = []; for (let y = y0; y <= hem + 6; y += 26) { const k = clamp((y - y0) / 74, 0, 1); R.push([edge(y) + 3, y]); L.push([edge(y) - w * k * k * (3 - 2 * k) + (k ? 0 : 1), y]); } R.push([edge(hem) + 3, hem + 8]); L.push([edge(hem) - w, hem + 8]); return smooth([...R, ...L.reverse()]); };
  return path(strip(out, 424, 7.4), shadowFill(.13)) + path(strip(inn, cy - 2, 7), shadowFill(.13));
}
/* everything drawn inside a pair of trousers: fly, pockets, creases and the folds where the cloth bends.
   o.pockets: 'slant' (chinos), 'jeans' (scooped, riveted) or false; o.stitch: thread for topstitching */
function pantsDetails(K, it, o = {}) {
  const lc = lineOf(it.c1), hem = o.hem ?? 640, cy = o.crotch ?? Y.crotch + 6, wy = (o.bandY ?? 410) + 10, at = legAt(K, o), out = y => at(y).o, inn = y => at(y).i, th = o.stitch;
  let s = '';
  // centre seam and the curved topstitch of the fly
  if (o.fly !== false) s += ln(`M${CX},${wy + 2}V${cy}`, lc, 1.7, { opacity: .75 }) + ln(`M${CX + 9},${wy + 3}V${wy + 29}Q${CX + 8.4},${wy + 41} ${CX},${wy + 46}`, lc, 1.4, { opacity: .62 }) + (th ? stitch(`M${CX + 12},${wy + 3}V${wy + 30}Q${CX + 10.6},${wy + 45} ${CX + 1.4},${wy + 50}`, th, 1) : '');
  if (o.pockets === 'jeans') for (const s2 of [-1, 1]) {
    // scooped pockets, the thread running beside the edge, a coin pocket peeping out of one, rivets at the ends
    const X = d => X_(s2, d), a = K.wa - 8, b = out(wy + 20) + 1, y1 = wy + 25, d = `M${X(a)},${wy}C${X(a + .6)},${wy + 12} ${X(a + 7)},${y1 - 2} ${X(b)},${y1}`;
    s += path(`${d}V${y1 - 8}C${X(a + 12)},${y1 - 9} ${X(a + 5)},${wy + 8} ${X(a + 4.6)},${wy}Z`, shadowFill(.12)) + (s2 < 0 ? ln(`M${X(a + 6)},${wy + 11}L${X(b)},${wy + 12}`, lc, 1.3, { opacity: .6, pen: false }) + stitch(`M${X(a + 6)},${wy + 13.4}L${X(b)},${wy + 14.4}`, th || lighten(it.c1, .34), .85) : '') + ln(d, lc, 2, { opacity: .92, pen: false })
      + stitch(`M${X(a - 3)},${wy}C${X(a - 2.4)},${wy + 14} ${X(a + 5.4)},${y1 + 1.4} ${X(b)},${y1 + 3.2}`, th || lighten(it.c1, .34), .95) + (o.rivets === false ? '' : studs([[CX + s2 * (a + 1.4), wy + 5.4], [CX + s2 * (b - 5.4), y1 - 1]], '#c98f4a', 1.5));
  } else if (o.pockets !== false) {
    // slanted pockets: the mouth lies open a little, a shadow in it
    for (const s2 of [-1, 1]) { const X = d => r1(CX + s2 * d), a = K.wa - 5, b = out(449) + 1;
      s += path(`M${X(a)},${wy + 1}Q${X(a + 7)},437 ${X(b)},449L${X(b)},441Q${X(a + 9)},433 ${X(a + 4)},${wy + 1}Z`, shadowFill(.11)) + ln(`M${X(a)},${wy}Q${X(a + 7)},437 ${X(b)},449`, lc, 1.9, { opacity: .85, pen: false }) + stitch(`M${X(a - 3)},${wy + 1}Q${X(a + 4)},440 ${X(b)},452.6`, th || lighten(it.c1, .34), .85, { opacity: th ? .9 : .6 }); }
  }
  // folds fanning out from the crotch: a lens of shade with a line along it
  if (o.folds !== false) for (const [s2, k] of [[-1, .55], [1, 1]]) { const X = d => r1(CX + s2 * d), r = 18 + 11 * k;
    s += path(`M${X(1)},${cy - 1}Q${X(r * .42)},${cy - 13} ${X(r)},${cy - 9 - 8 * k}Q${X(r * .5)},${cy - 7} ${X(3)},${cy + 6}Z`, shadowFill(.085 * k)) + ln(`M${X(2)},${cy - 2}Q${X(r * .42)},${cy - 13} ${X(r)},${cy - 9.4 - 8 * k}${s2 > 0 ? `M${X(3)},${cy + 9}Q${X(9)},${cy + 2} ${X(17)},${cy + 1}` : ''}`, lc, 1.3, { opacity: .4 }); }
  // pressed crease down the front of each leg, bending a touch at the knee
  if (o.crease) for (const s2 of [-1, 1]) { const m = y => r1(CX + s2 * (out(y) + inn(y)) / 2), y0 = o.creaseY ?? 474; s += ln(`M${m(y0)},${y0}C${m(520)},520 ${r1(m(575) + s2 * 1.4)},575 ${m(hem - 20)},${hem - 20}L${m(hem)},${hem}`, lc, 1.6, { opacity: .55 }); }
  // the cloth hangs in from the knee: a soft diagonal shade on the side away from the light, a crease at the back of the knee
  if (o.knee !== false && hem > 575) for (const s2 of [-1, 1]) {
    const y1 = hem - 14, y0 = hem - 74, right = s2 > 0 ? out : inn, m = y => (out(y) + inn(y)) / 2, X = (d, y) => `${r1(CX + s2 * d)},${r1(y)}`, by = hem + 8;
    s += path(`M${X(right(y0) + 2, y0)}Q${X(lerp(right(y0), m(y0), .4), y0 + 30)} ${X(m(y1) + .6, y1 - 8)}L${X(m(hem) + .6, by)}L${X(right(hem) + 3, by)}Z`, shadowFill(.075))
      + ln(`M${X(inn(568), 568)}Q${X(lerp(inn(568), m(568), .6), 571)} ${X(m(568) + 1, 578)}M${X(out(584), 584)}Q${X(lerp(out(584), m(584), .5), 584)} ${X(lerp(out(584), m(584), .8), 588)}`, lc, 1.3, { opacity: .38 });
  }
  // it breaks a little above the hem
  if (o.brk !== false && hem > 600) for (const s2 of [-1, 1]) { const y = hem - (o.cuff ? 24 : 13), X = d => r1(CX + s2 * d); s += ln(`M${X(out(y))},${y - 3}Q${X(out(y) - 6)},${y} ${X(out(y) - 13)},${y - 1}M${X(inn(y))},${y - 8}Q${X(inn(y) + 5)},${y - 5} ${X(inn(y) + 11)},${y - 6}`, lc, 1.3, { opacity: .42 }); }
  // a plain hem is stitched
  if (o.hemStitch) for (const s2 of [-1, 1]) { const y = hem - 5.6, a = out(y) + 2, b = inn(y) - 2, d = smooth([[CX + s2 * a, y - .8], [CX + s2 * (a + b) / 2, y + 2.2], [CX + s2 * b, y - .6]], false); s += th ? stitch(d, th, .95) : path(d, { fill: 'none', stroke: lc, 'stroke-width': 1, opacity: .4 }); }
  return s;
}
/* a turn-up round one trouser leg between y0 and y1: a soft roll of cloth, wider than the leg, curving round it.
   o: ease, flare, hem of the leg, grow, pat, inner(d(k, y)): what is drawn on it */
function turnUp(ctx, K, s, y0, y1, col, o = {}) {
  const at = legAt(K, o), X = d => CX + s * d, a = at(y0), b = at(y1), g0 = o.grow ?? 1.9;
  const oa = a.o + g0, ob = b.o + g0, ia = Math.max(1.2, a.i - g0), ib = Math.max(1.2, b.i - g0), m = (oa + ia) / 2, mb = (ob + ib) / 2, h = y1 - y0;
  const d = smooth([[X(oa - 1.8), y0], [X(m), y0 + 2.9], [X(ia + 1.8), y0], [X(ia - .4), y0 + 2.2], [X(ib - .8), y0 + h * .6], [X(ib - .2), y1 - 1.6], [X(ib + 1.8), y1 + .6], [X(mb), y1 + 3.1], [X(ob - 1.8), y1 + .6], [X(ob + .3), y1 - 1.6], [X(ob + .9), y0 + h * .6], [X(oa + .4), y0 + 2.2]]);
  // it shades the leg (or sock) that comes out of it, and the trouser leg where it is folded up
  const below = legEdgeAt(K, y1 + 3), so = below.o + 1, si = below.i - .6, ms = (so + si) / 2, up = oa - g0 - 1.2, ui = ia + g0 + 1.2, right = s > 0 ? ob : ib, left = s > 0 ? ib : ob;
  return path(smooth([[X(so), y1 - 2, 1], [X(so), y1 + 3.6, 1], [X(ms), y1 + 7], [X(si), y1 + 3.6, 1], [X(si), y1 - 2, 1]]), shadowFill(.15)) + path(smooth([[X(up), y0 - 2.6, 1], [X(m), y0 + .2], [X(ui), y0 - 2.6, 1], [X(ui), y0 + 3, 1], [X(up), y0 + 3, 1]]), shadowFill(.09))
    + paint(ctx, d, col, { pat: o.pat, sw: 2.3, shade: false, edge: .85, noMask: true, extra: path(`M${r1(X(lerp(left, right, .62)))},${y0 - 2}L${r1(X(lerp(left, right, .48)))},${y1 + 6}H${r1(X(right) + 6)}V${y0 - 2}Z`, shadowFill(.085)) + (o.inner ? o.inner({ o: ob, i: ib }) : '') });
}
/* a whole pair: legs, turn-ups (o.cuff: height, o.cuffCol) and waistband (o.band: its options, or false) */
function pants(env, it, o = {}) {
  const { K, ctx } = env, m = { ease: o.ease ?? 6, flare: o.flare ?? 4, hem: o.hem, notch: o.notch ?? 7, crotch: o.crotch }, by = o.band === false ? o.bandY : (o.band && o.band.y);
  const main = garment(env, it, pantsRight(K, { ...m, waist: o.waist ?? by }), { shade: false, extra: (o.under || '') + legShade(K, m) + pantsDetails(K, it, { ...o, ...m, bandY: by }) + (o.extra || '') });
  const cuffs = o.cuff ? both(s => turnUp(ctx, K, s, o.hem - o.cuff, o.hem + 1, o.cuffCol || darken(it.c1, .04), { ...m, grow: o.grow, pat: o.cuffPat ? it.patUrl : null, inner: o.cuffInner && (q => o.cuffInner(s, q)) })) : '';
  return main + cuffs + (o.on || '') + (o.band === false ? '' : waistband(K, it.c1, { ease: m.ease, loops: true, stitch: o.stitch, ...(o.band || {}) }));
}
/* the bleached front of worn denim */
const fade = (ctx, K, o, y = 528, h = 62, op = .34) => { ctx.def('fade', `<radialGradient id="__ID__"><stop offset="0" stop-color="#dfeaf8" stop-opacity="1"/><stop offset=".5" stop-color="#dfeaf8" stop-opacity=".5"/><stop offset="1" stop-color="#dfeaf8" stop-opacity="0"/></radialGradient>`); const a = legAt(K, o)(y), m = (a.o + a.i) / 2; return both(s => ell(CX + s * m - 1.5, y, (a.o - a.i) * .36, h, { fill: ctx.url('fade'), opacity: op })); };

/* ---------- skirts ---------- */
/* half the width of a skirt at height y. o: waist, hem, ease, flare */
function skirtHalf(K, o = {}) {
  const e = o.ease ?? 3, wY = o.waist ?? 410, hem = o.hem ?? 530, fl = o.flare ?? 20, hip = Math.max(K.hi, K.wa) + e;
  const P = [[wY, seamHalf(K, wY) + e], [Math.max(wY + 14, 438), lerp(K.wa, hip, .74) + e * .4 + fl * .08], [468, hip + fl * .35], [hem, hip + fl]];
  return y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const t = clamp((y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1); return lerp(P[i - 1][1], P[i][1], t); } return P[3][1]; };
}
/* its outline: hem with soft corners, hanging lower in front (o.drop) */
function skirtRight(K, o = {}) {
  const wY = o.waist ?? 410, hem = o.hem ?? 530, half = skirtHalf(K, o), hx = half(hem), drop = o.drop ?? 6, y1 = Math.max(wY + 14, 438);
  return [[CX, wY], [CX + half(wY), wY, 1], [CX + half(y1), y1], [CX + half(468), 468], ...(hem > 560 ? [[CX + half(lerp(468, hem, .55)), lerp(468, hem, .55)]] : []), [CX + hx, hem - 2.4, 1], [CX + hx - 2, hem + .3, 1], [CX + hx * .55, hem + drop * .72], [CX, hem + drop]];
}
const skirtPath = (K, o) => S(skirtRight(K, o));
/* shade on a plain skirt: the far side, and under the band */
const skirtShade = (K, o) => { const h = skirtHalf(K, o), hem = o.hem, wY = o.waist ?? 410; return path(`M${CX + h(wY) - 9},${wY - 4}C${r1(CX + h(468) - 15)},450 ${r1(CX + h(468) - 13)},478 ${r1(CX + h(hem) - 19)},${hem + 12}H${CX + h(hem) + 20}V${wY - 4}Z`, shadowFill(.13)); };
/* pleats, each one a panel lying over the next with the dark of the fold beside it. The cloth of every panel hangs its own
   way, so checks break at the folds as they do in life. o: hem, fl, wY, n (how many), drop, col, pat (false: plain) */
function pleatSkirt(ctx, K, it, o) {
  const { hem, fl, wY } = o, n = o.n ?? 7, col = o.col || it.c1, m = { hem, flare: fl, waist: wY }, half = skirtHalf(K, m), drop = o.drop ?? 7, has = o.pat !== false && it.pat && it.pat !== 'none', lc = lineOf(col);
  const X = (t, y) => CX + (2 * t - 1) * half(y), low = t => hem + drop * (1 - (2 * t - 1) * (2 * t - 1)), ys = [wY, Math.max(wY + 14, 438), 468, ...(hem > 560 ? [lerp(468, hem, .5)] : [])];
  // the inside of the folds: the whole skirt, a step shorter and in shade
  const inside = smooth([[X(0, wY), wY, 1], [X(1, wY), wY, 1], ...ys.slice(1).map(y => [X(1, y), y]), [X(1, hem) - 1, hem - 2.6, 1], [X(.75, hem), low(.75) - 2.6], [CX, low(.5) - 2.6], [X(.25, hem), low(.25) - 2.6], [X(0, hem) + 1, hem - 2.6, 1], ...ys.slice(1).reverse().map(y => [X(0, y), y])]);
  let s = paint(ctx, inside, col, { shade: false, light: false, sw: 2.6, pat: has ? ctx.pattern(it.pat, it.pc, it.c1, 0, 0, wY) : null, extra: path(inside, shadowFill(.3)) + path(inside, shadowFill(.12)) });
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + .8) / n, bt = (i + .9) / n, tm = (a + b) / 2, dx = X(tm, hem) - X(tm, wY), turn = Math.atan2(-dx, hem - wY) * 180 / Math.PI;
    const d = smooth([[X(a, wY), wY, 1], [X(bt, wY), wY, 1], ...ys.slice(1).map((y, k) => [X(lerp(bt, b, (k + 1) / ys.length), y), y]), [X(b, hem) - .4, low(b) - .6, 1], [X(tm, hem), low(tm) + 1.6], [X(a, hem) + .4, low(a) + .8, 1], ...ys.slice(1).reverse().map(y => [X(a, y), y])]);
    const f = has ? ctx.pattern(it.pat, it.pc, it.c1, turn, X(tm, wY) + (i % 2 ? 9 : -4), wY) : null;
    s += paint(ctx, d, col, { pat: f, shade: false, sw: 1.7, edge: 0, extra: i > n * .6 ? path(d, shadowFill(.055 + .05 * (i / n - .6) * 2.5)) : '' });
    s += path(`M${r1(X(a, wY + 12) + 1.4)},${wY + 14}Q${r1(X(a, 468) + 1.6)},468 ${r1(X(a, hem) + 1.8)},${r1(low(a) - 2)}`, { fill: 'none', stroke: litOf(col), 'stroke-width': 1, opacity: .55, 'stroke-linecap': 'round' });
  }
  return s + path(`M${CX - half(wY) - 2},${wY}H${CX + half(wY) + 2}V${wY + 17}Q${CX},${wY + 24} ${CX - half(wY) - 2},${wY + 17}Z`, shadowFill(.12));
}
/* a frill: gathered along its top edge, waving along the bottom. half(y): its half width, o: n waves, amp, seed, up (how far
   the gathers run up), pat, dots */
function frill(ctx, y0, hem, half, col, o = {}) {
  const n = o.n ?? 9, amp = o.amp ?? 6, r = rng(o.seed ?? 5), drop = o.drop ?? 6, lc = lineOf(col), top = o.top ?? 0, hw = half(hem), pts = [], val = [];
  for (let i = 0; i <= n; i++) { const t = i / n, k = 2 * t - 1, x = CX + k * hw, y = hem + drop * (1 - k * k); if (i < n) { const w = hw * 2 / n, a = amp * (.75 + r() * .5); pts.push([x + w * .06, y - a * .5, 1], [x + w * .28, y + a * .42], [x + w * .56, y + a * .62], [x + w * .84, y + a * .1]); val.push([x + w, i]); } else pts.push([x, y - amp * .4, 1]); }
  const m1 = lerp(y0, hem, .4), m2 = lerp(y0, hem, .75), L = [[CX - half(y0), y0, 1]], d = smooth([[CX - half(y0), y0, 1], [CX + half(y0), y0, 1], [CX + half(m1), m1], [CX + half(m2), m2], ...pts.slice().reverse(), [CX - half(m2), m2], [CX - half(m1), m1]]);
  let f = '', sh = ''; for (let i = 1; i < n; i++) { const k = 2 * i / n - 1, xb = CX + k * hw, yb = hem + drop * (1 - k * k) - amp * .4, xt = CX + k * half(y0) * (.96), up = lerp(yb, y0, (o.up ?? .8) * (.7 + r() * .3)), xu = lerp(xb, xt, (yb - up) / (yb - y0));
    f += `M${r1(xb)},${r1(yb)}Q${r1(lerp(xb, xu, .5) + k * 2)},${r1((yb + up) / 2)} ${r1(xu)},${r1(up)}`; sh += `M${r1(xb + 1)},${r1(yb + 3)}Q${r1(lerp(xb, xu, .5) + k * 2 + 5)},${r1((yb + up) / 2)} ${r1(xu)},${r1(up)}Q${r1(lerp(xb, xu, .5) + k * 2)},${r1((yb + up) / 2)} ${r1(xb)},${r1(yb)}Z`; }
  const gath = o.gather === false ? '' : gathersD(Array.from({ length: n + 1 }, (_, i) => (2 * i / (n) - 1) * .94 + r() * .06), half(y0), y0 - 5, 9);
  return path(d, shadowFill(.15, { transform: 'translate(1,3.4)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: o.sw ?? 2.1, edge: .35, noMask: true, extra: path(sh, shadowFill(.11)) + ln(f, lc, 1.35, { opacity: .42 }) + (gath ? ln(gath, lc, 1.2, { opacity: .45 }) : '') + (o.extra || '') + path(`M${r1(CX + hw - 14)},${y0 - 4}L${r1(CX + hw - 20)},${hem + 16}H${r1(CX + hw + 20)}V${y0 - 4}Z`, shadowFill(.1)) });
}
/* a row of lace scallops along a curve: at(k) for k from -1 to 1 */
function laceRow(at, n, r, col = '#fffdfb', line = '#8a6a78') { let a = '', b = ''; for (let i = 0; i < n; i++) { const [x, y] = at((2 * i + 1) / n - 1); a += disc(x, y, r); b += disc(x, y + r * .25, r * .26); } return path(a, { fill: col, stroke: line, 'stroke-width': .9, 'stroke-opacity': .6 }) + path(b, { fill: line, opacity: .5 }); }

/* the bib of dungarees: front panel, straps with their buckles, a pocket. top: y of its upper edge */
function bibFront(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 6, w = Math.min(K.ch - 9, 34), wd = K.wa + e, st = o.stitch, lc = lineOf(it.c1), y0 = o.top ?? 342, brass = '#dcbf74';
  const d = S([[CX, y0 + .8], [CX + w - 3, y0], [CX + w, y0 + 1.6, 1], [CX + w + .8, y0 + 24], [CX + lerp(w, wd, .34), 386], [CX + wd + .6, 405, 1], [CX + wd + .6, 414, 1], [CX, 416]]);
  const strap = s => { const X = q => X_(s, q), t = `M${X(w - 10.4)},${y0 + 5}L${X(w - .4)},${y0 + 5}L${X(K.sh - 9)},303.6L${X(K.sh - 19)},298.4Z`;
    return paint(ctx, t, it.c1, { pat: it.patUrl, shade: false, sw: 2, edge: .7, noMask: true, extra: st ? stitch(`M${X(w - 7.8)},${y0 + 5}L${X(K.sh - 16.6)},300M${X(w - 3)},${y0 + 5}L${X(K.sh - 11.4)},303`, st, .9) : '' }); };
  // the buckle: a wire loop hung over a button, and the slider the strap runs through
  const buckle = s => { const x = CX + s * (w - 5.4), l = lineOf(brass), hook = `M${r1(x - 4.4)},${y0 - 6}h8.8l-1.4,10a3.6,3.8 0 1 1 -6,0z`, slide = `M${r1(x - 6 + s * 2)},${y0 - 15}h12v6.4h-12z`;
    return path(hook, { fill: 'none', stroke: l, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }) + path(hook, { fill: 'none', stroke: brass, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + studs([[r1(x), y0 + 7.6]], brass, 3.2) + path(slide, { fill: 'none', stroke: l, 'stroke-width': 3.2, 'stroke-linejoin': 'round' }) + path(slide, { fill: 'none', stroke: brass, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }); };
  const extra = (st ? stitch(`M${CX - w + 1},${y0 + 3.6}H${CX + w - 1}`, st, .95) + stitch(sideD([[w - 2.4, y0 + 4], [w - 1.6, y0 + 24], [lerp(w, wd, .34) - 2.4, 388]], 1, false) + sideD([[w - 2.4, y0 + 4], [w - 1.6, y0 + 24], [lerp(w, wd, .34) - 2.4, 388]], -1, false), st, .95) : '') + path(`M${CX + w - 8},${y0 - 3}h60v80h-50Z`, shadowFill(.12)) + crease(CX - w + 2, 396, CX - 8, 402, 4, 1, .08);
  return path(d, shadowFill(.15, { transform: 'translate(1.2,2.8)' })) + both(strap) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.4, edge: .5, noMask: true, extra }) + (o.pocket || '') + both(buckle);
}

ITEMS.bottom.push(
  { id: 'pleated', waistY: 398, name: '百褶短裙', c1: '#b9233b', pat: 'tartan', pc: '#20294f', tags: ['preppy', 'cute', 'sweet'],
    draw: (env, it) => {
      const { K, ctx } = env, wY = 398, band = it.pc && it.pat !== 'none' ? it.pc : shadeOf(it.c1, .12);
      return pleatSkirt(ctx, K, it, { hem: 528, fl: 30, wY, n: 7 }) + waistband(K, band, { h: 13, y: wY, stitch: false });
    } },
  { id: 'aline', name: 'A字半身裙', c1: '#c9a27c', pat: 'none', pc: '#ffffff', tags: ['elegant', 'vintage', 'office', 'classic'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 566, flare: 28, waist: 410 }, half = skirtHalf(K, m), st = darken(it.c1, .28), pw = 25, bt = '#6b4328';
      const pk = s => patch(ctx, s > 0 ? CX + 15 : CX - 15 - pw, 446, pw, 28, it.c1, { r: 9, pat: it.patUrl, stitch: st });
      return paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(480) * .62, -half(566) * .72, 8, .08], [half(480) * .7, half(566) * .74, 9, .09]], 470, 570, lc) + longFolds([[-9, -15, 6, .06]], 478, 570, lc) + buttonBand(420, 580, it.c1, { w0: 5.6, w1: 6.4 }) + stitch(acrossD([[0, 566], [40, 564.4], [half(566) + 2, 560.6]]), st, .95, { opacity: .85 }) })
        + pk(-1) + pk(1) + btns(spaced(434, 548, 6, CX + .4), bt, 3) + waistband(K, it.c1, { button: bt, stitch: st, h: 13 });
    } },
  { id: 'tutu', name: '蓬蓬纱裙', c1: '#ffc2dc', pat: 'none', pc: '#ffffff', tags: ['cute', 'fantasy', 'sweet', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, r = rng(7), h3 = skirtHalf(K, { hem: 478, flare: 36, waist: 410 }), hip = Math.max(K.hi, K.wa);
      // every layer comes out from under the one above it
      const from = (h, y0, w, y1) => y => lerp(h(y0) - 4, w, Math.pow(clamp((y - y0) / (y1 - y0), 0, 1), .8)), h2 = from(h3, 444, hip + 50, 499), h1 = from(h2, 466, hip + 57, 518); let sp = '', st = '';
      for (let i = 0; i < 20; i++) { const u = r() * 2 - 1, y = 430 + r() * 84, w = (y < 470 ? h3(y) : h1(y)) - 9; sp += disc(CX + u * w, y, .8 + r() * 1.2); if (i % 5 === 0) st += starD(CX + u * w * .8, y, 3.4, .4, 4); }
      return frill(ctx, 466, 518, h1, lighten(it.c1, .1), { n: 11, amp: 8, seed: 3, up: .7, gather: false }) + frill(ctx, 444, 499, h2, lighten(it.c1, .28), { n: 10, amp: 7.4, seed: 9, up: .7, gather: false }) + frill(ctx, 412, 476, h3, lighten(it.c1, .46), { n: 9, amp: 6.6, seed: 14, up: .8 })
        + path(sp, { fill: '#fff', opacity: .95 }) + path(st, { fill: '#fff' }) + waistband(K, darken(it.c1, .1), { h: 11, stitch: false }) + ribbonBow(ctx, CX - K.wa * .5, 421, .52, darken(it.c1, .1), { sw: 1.7, tail: 1.2 });
    } },
  { id: 'denimshorts', waistY: 414, name: '牛仔短裤', c1: '#77a1d6', pat: 'none', pc: '#ffffff', tags: ['casual', 'summer', 'street'],
    draw: (env, it) => pants(env, it, { hem: 507, ease: 6, flare: 5, crotch: 488, cuff: 15.5, grow: 3.2, cuffCol: lighten(it.c1, .3), pockets: 'jeans', stitch: lighten(it.c1, .5), knee: false, under: fade(env.ctx, env.K, { hem: 507, flare: 5 }, 466, 28, .3), band: { y: 414, button: '#c9965a', stitch: lighten(it.c1, .5) } }) },
  { id: 'chinos', name: '卡其裤', c1: '#d6b988', pat: 'none', pc: '#ffffff', tags: ['preppy', 'classic', 'casual', 'office'],
    draw: (env, it) => pants(env, it, { hem: 628, ease: 6, flare: 5, cuff: 18, crease: true, band: { button: '#5a4632' } }) },
  { id: 'jeans', name: '复古赤耳牛仔裤', c1: '#2f4a7a', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'casual', 'street'],
    draw: (env, it) => {
      const { ctx } = env, st = '#e2a94a', hem = 632;
      // turned up they show the pale inside, and at the seam the white edge of the cloth with its red thread
      const edge = (s, q) => { const X = d => X_(s, d), y0 = hem - 22, y1 = hem + 8; return path(`M${X(q.o - 9.4)},${y0}L${X(q.o - 8.4)},${y1}L${X(q.o - 2)},${y1}L${X(q.o - 3)},${y0}Z`, { fill: '#f7f2e8' }) + path(`M${X(q.o - 6.6)},${y0}L${X(q.o - 5.6)},${y1}`, { fill: 'none', stroke: '#d63b45', 'stroke-width': 1.5 }) + ln(`M${X(q.o - 9.4)},${y0}L${X(q.o - 8.4)},${y1}`, lineOf(it.c1), 1, { opacity: .5, pen: false }); };
      return pants(env, it, { hem, ease: 6, flare: 5, cuff: 19, grow: 2.6, cuffCol: mix(lighten(it.c1, .46), '#a9bccd', .4), cuffInner: edge, pockets: 'jeans', stitch: st, under: fade(ctx, env.K, { hem, flare: 5 }), band: { button: '#c98f4a', stitch: st } });
    } },
  { id: 'overalls', name: '背带工装裤', c1: '#2c3b5e', pat: 'pin', pc: '#eeebe2', forceTuck: true, tags: ['workwear', 'vintage', 'casual', 'cute'],
    draw: (env, it) => {
      const { K, ctx } = env, st = '#e2b45c', hem = 648, e = 6, lc = lineOf(it.c1), at = legAt(K, { hem, flare: 3 }), brass = '#dcbf74';
      // doubled knees, a loop for the hammer, a long pocket for the rule
      const knees = both(s => { const y0 = 520, y1 = 596, d = [y0, y1].map(y => { const a = at(y); return smooth([[CX + s * (a.o + 2), y - 1], [CX + s * (a.o + a.i) / 2, y + 2], [CX + s * (a.i - 2), y - .6]], false); }).join(''); return ln(d, lc, 1.5, { opacity: .8, pen: false }) + stitch(d.replace(/,(\d+(\.\d+)?)/g, (m, v) => ',' + r1(+v + 2.6)), st, .95); });
      const pocket = patch(ctx, CX - 14.6, 356, 29, 28, it.c1, { pat: it.patUrl, stitch: st, r: 4 }) + stitch(`M${CX - 5.6},356.6V382`, st, .95) + path(`M${CX - 1.4},364h11.6v8.4h-11.6z`, { fill: '#fbf5e6', stroke: '#8a4a3a', 'stroke-width': 1.1 }) + pawMark(CX + 4.4, 368.4, 2.1, '#a8343c');
      const legs = pants(env, it, { hem, ease: e, flare: 3, waist: 404, cuff: 13, cuffPat: false, cuffCol: lighten(it.c1, .12), pockets: 'jeans', rivets: false, stitch: st, extra: knees, band: false, bandY: 400 });
      return { main: legs, bib: bibFront(env, it, { stitch: st, pocket }) + studs([-1, 1].flatMap(s => [[CX + s * (K.wa + e - 3), 415], [CX + s * (K.wa + e - .6), 427]]), brass, 2.3) + stitch(acrossD([[0, 413.6], [K.wa + e, 412]]), st, .95) };
    } },
  { id: 'trousers', name: '西装裤', c1: '#565b6b', pat: 'none', pc: '#8a8fa0', tags: ['classic', 'office', 'elegant', 'vintage'],
    draw: (env, it) => {
      const { K } = env, lc = lineOf(it.c1), hem = 670, m = legAt(K, { ease: 4.6, hem, flare: 2 })(474), c = (m.o + m.i) / 2;
      // two pleats either side run into the pressed crease
      const pl = both(s => ln(`M${X_(s, c - 3)},422Q${X_(s, c - 1.4)},446 ${X_(s, c)},476M${X_(s, c + 5)},422L${X_(s, c + 4)},441`, lc, 1.5, { opacity: .6 }) + path(`M${X_(s, c - 3)},422Q${X_(s, c - 1.4)},446 ${X_(s, c)},476Q${X_(s, c + 2.4)},446 ${X_(s, c + 2)},422Z`, shadowFill(.09)));
      return pants(env, it, { hem, ease: 4.6, flare: 2, crease: true, creaseY: 470, extra: pl, band: { button: '#3a3a44', loops: false, lap: 11, stitch: false } });
    } },
  { id: 'cord', name: '灯芯绒裤', c1: '#8a5a3c', pat: 'cord', pc: '#5c3a26', tags: ['vintage', 'casual', 'autumn', 'preppy'],
    draw: (env, it) => pants(env, it, { hem: 662, ease: 6, flare: 6, hemStitch: true, pockets: 'jeans', rivets: false, band: { button: '#d9b45c' } }) },
  { id: 'bermuda', name: '百慕大短裤', c1: '#f2c14e', pat: 'plaid', pc: '#3567b0', tags: ['preppy', 'summer', 'casual', 'vintage'],
    draw: (env, it) => pants(env, it, { hem: 556, ease: 6.4, flare: 5, crease: true, cuff: 12, cuffPat: true, cuffCol: it.c1, band: { button: '#fdf6e6' } }) },
  { id: 'wide', waistY: 398, name: '高腰阔腿裤', c1: '#f3ece0', pat: 'none', pc: '#c9bfa6', tags: ['elegant', 'vintage', 'office', 'classic'],
    draw: (env, it) => {
      const { K } = env, lc = lineOf(it.c1), hem = 674, m = legAt(K, { hem, flare: 24 }), c = y => (m(y).o + m(y).i) / 2;
      const f = both(s => ln(`M${X_(s, c(440) - 6)},414Q${X_(s, c(440) - 3)},440 ${X_(s, c(476))},476`, lc, 1.5, { opacity: .55 })) + longFolds([[-c(560) + 6, -c(674) + 1, 9, .07], [c(560) + 6, c(674) + 13, 11, .08], [-c(560) - 12, -c(674) - 15, 6, .06]], 552, hem, lc);
      return pants(env, it, { hem, ease: 6, flare: 24, crease: true, knee: false, pockets: false, hemStitch: true, extra: f, band: { y: 398, h: 17, button: false, loops: false, stitch: false } }) + btns([[CX - 6, 405.6], [CX - 6, 411.8], [CX + 6, 405.6], [CX + 6, 411.8]].filter((q, i) => i > 1 || true), '#6b5a48', 2.1);
    } },
  { id: 'cargo', name: '军绿工装裤', c1: '#6b7448', pat: 'none', pc: '#ffffff', tags: ['workwear', 'street', 'cool', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), st = lighten(it.c1, .34), hem = 656, m = { hem, flare: 4, ease: 7 }, at = legAt(K, m), w = 25;
      const pk = s => patch(ctx, s > 0 ? CX + at(536).o + 2.4 - w : CX - at(536).o - 2.4, 514, w, 38, it.c1, { flap: 'square', fh: 11, pleat: true, btn: '#3a3a30', br: 2.4, stitch: st, pat: it.patUrl });
      // darts at the knee, a drawcord in the hem
      const dart = both(s => ln(`M${X_(s, at(574).o)},574L${X_(s, at(574).o - 9)},577M${X_(s, at(590).o)},591L${X_(s, at(590).o - 10)},588M${X_(s, at(574).i)},576L${X_(s, at(574).i + 7)},578`, lc, 1.5, { opacity: .6 }));
      const cord = both(s => { const x = CX + s * (at(hem).o - 5), d = `M${r1(x)},${hem - 4}q${s * 6},4 ${s * 5},13M${r1(x)},${hem - 4}q${s * 2},6 ${s * -1},12`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: lighten(it.c1, .5), 'stroke-width': 1.4, 'stroke-linecap': 'round' }); });
      return pants(env, it, { ...m, hemStitch: true, stitch: st, extra: dart, on: pk(-1) + pk(1) + cord, band: { button: '#3a3a30', stitch: st } });
    } },
  { id: 'denimskirt', waistY: 414, name: '牛仔半身裙', c1: '#5b82b8', pat: 'none', pc: '#ffffff', tags: ['casual', 'street', 'vintage', 'summer'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), st = '#e8b95c', wY = 414, m = { hem: 516, flare: 17, waist: wY }, half = skirtHalf(K, m), wy = wY + 10;
      const pk = both(s => { const X = d => X_(s, d), a = K.wa - 8, b = half(wy + 25) + 2, y1 = wy + 25, d = `M${X(a)},${wy}C${X(a + .6)},${wy + 12} ${X(a + 7)},${y1 - 2} ${X(b)},${y1}`; return path(`${d}V${y1 - 8}C${X(a + 12)},${y1 - 9} ${X(a + 5)},${wy + 8} ${X(a + 4.6)},${wy}Z`, shadowFill(.12)) + ln(d, lc, 2, { opacity: .92, pen: false }) + stitch(`M${X(a - 3)},${wy}C${X(a - 2.4)},${wy + 14} ${X(a + 5.4)},${y1 + 1.4} ${X(b)},${y1 + 3.2}`, st, .95) + studs([[CX + s * (a + 1.4), wy + 5.4], [CX + s * (half(y1) - 5.4), y1 - 1]], '#c98f4a', 1.5); });
      // the edge is cut off and left to fray
      const r = rng(4); let fr = ''; for (let k = -.97; k < .98; k += .034) { const x = CX + k * (half(516) - 2), y = 516 + 6 * (1 - k * k) - 1; fr += `M${r1(x)},${r1(y)}l${r1((r() - .5) * 2.4)},${r1(3 + r() * 3.4)}`; }
      ctx.def('fade2', `<radialGradient id="__ID__"><stop offset="0" stop-color="#dfeaf8" stop-opacity=".9"/><stop offset="1" stop-color="#dfeaf8" stop-opacity="0"/></radialGradient>`);
      return evenLine(fr, lineOf('#e8eef6'), 2, { opacity: .55 }) + evenLine(fr, '#eef3f9', 1.1, {}) + paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: both(s => ell(CX + s * half(480) * .46, 480, 17, 30, { fill: ctx.url('fade2'), opacity: .34 })) + skirtShade(K, m) + pk + buttonBand(wY + 10, 530, it.c1, { w0: 6, w1: 6.6, stitch: st }) + longFolds([[-half(470) * .66, -half(516) * .74, 6, .07], [half(470) * .7, half(516) * .76, 7, .08]], 462, 520, lc) + stitch(acrossD([[0, 516.4], [30, 515], [half(516) + 2, 510.8]]), st, .95) })
        + studs(spaced(438, 502, 4, CX + .3), '#c98f4a', 2.7) + waistband(K, it.c1, { y: wY, h: 12, loops: true, button: '#c98f4a', stitch: st });
    } },
  { id: 'maxipleat', waistY: 402, name: '百褶长裙', c1: '#c6a982', pat: 'none', pc: '#ffffff', tags: ['elegant', 'vintage', 'classic', 'autumn'],
    draw: (env, it) => { const { K, ctx } = env, wY = 402; return pleatSkirt(ctx, K, it, { hem: 646, fl: 42, wY, n: 11, drop: 8 }) + waistband(K, shadeOf(it.c1, .08), { h: 13, y: wY, stitch: false }) + btns([[CX + K.wa * .56, 409.4]], '#6b4a34', 2.6); } },
  { id: 'cargoshorts', name: '工装短裤', c1: '#a8976b', pat: 'none', pc: '#ffffff', tags: ['workwear', 'casual', 'summer', 'street'],
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .4), hem = 548, m = { hem, flare: 5, ease: 7 }, at = legAt(K, m), w = 23;
      const pk = s => patch(ctx, s > 0 ? CX + at(516).o + 2 - w : CX - at(516).o - 2, 494, w, 33, it.c1, { flap: 'square', fh: 10, pleat: true, btn: '#4a4434', br: 2.2, stitch: st, pat: it.patUrl });
      return pants(env, it, { ...m, knee: false, stitch: st, cuff: 11, on: pk(-1) + pk(1), band: { button: '#4a4434', stitch: st } });
    } },
  { id: 'shortalls', name: '背带短裤', c1: '#6f93c4', pat: 'none', pc: '#ffffff', forceTuck: true, tags: ['cute', 'casual', 'summer', 'workwear'],
    draw: (env, it) => {
      const { K, ctx } = env, st = '#f0c674', hem = 512, e = 6, brass = '#dcbf74';
      const pocket = patch(ctx, CX - 14, 357, 28, 27, it.c1, { pat: it.patUrl, stitch: st, point: true }) + path(heartD(CX, 371, 4.6), { fill: '#e8596f', stroke: lineOf('#e8596f'), 'stroke-width': 1.2 });
      const legs = pants(env, it, { hem, ease: e, flare: 5, waist: 404, crotch: 488, cuff: 14, grow: 3, cuffCol: lighten(it.c1, .3), pockets: 'jeans', stitch: st, fly: false, knee: false, under: fade(ctx, K, { hem, flare: 5 }, 472, 26, .3), band: false, bandY: 400 });
      return { main: legs, bib: bibFront(env, it, { stitch: st, pocket }) + studs([-1, 1].flatMap(s => [[CX + s * (K.wa + e - 3), 415], [CX + s * (K.wa + e - .6), 427]]), brass, 2.3) + stitch(acrossD([[0, 413.6], [K.wa + e, 412]]), st, .95) };
    } },
);

/* ---------- one-pieces ---------- */
/* the upper part of a dress, seamed to the skirt at the waist */
function bodice(env, it, o = {}) {
  const { K } = env, hem = o.hem ?? 422, e = o.ease ?? 3;
  return garment(env, it, topRight(K, Object.assign({ hem, ease: e, fit: 'fitted', seam: true }, o)), { ...o, shade: false, extra: (o.extra || '') + bodyShade(K, hem, { a: K.ch + e + .6 }) + gathers([[-K.wa * .7, .8, 2], [-K.wa * .4, .6, 1.2], [K.wa * .46, .7, -1.2], [K.wa * .76, .9, -2]], hem + 1, 11, lineOf(o.col || it.c1), .42) });
}
/* shade on a dress cut in one piece: under both arms, then all down the far side, in at the waist and out over the hip */
const onePieceShade = (K, a, hip, hx, hem) => path(`M${CX - a - 3},348C${CX - a + 3},366 ${CX - a + 8},384 ${CX - K.wa + 5},404Q${CX - K.wa - 1},410 ${CX - K.wa - 8},400L${CX - a - 12},386Z`, shadowFill(.08))
  + path(smooth([[CX + a + 2, 340, 1], [CX + a - 7, 372], [CX + K.wa - 8, 408], [CX + hip - 14, 456], [CX + lerp(hip, hx, .5) - 13, (456 + hem) / 2], [CX + hx - 15, hem + 12, 1], [CX + hx + 20, hem + 12, 1], [CX + hip + 24, 340, 1]]), shadowFill(.13));
/* a belt with a buckle, round the waist */
function dressBelt(ctx, K, col, y, h, o = {}) {
  const w = K.wa + (o.ease ?? 4), lc = lineOf(col), d = bandD([[0, y + 2.4], [w * .6, y + 1.6], [w, y, 1]], [[0, y + h + 2.4], [w * .6, y + h + 1.6], [w + .6, y + h, 1]]), x = CX + (o.x ?? 0), m = o.metal || '#e0c070', ml = lineOf(m), b = `M${x - 6.6},${y - .6}h13.2q1.6,0 1.6,1.6v${h + 3.2}q0,1.6 -1.6,1.6h-13.2q-1.6,0 -1.6,-1.6v${-h - 3.2}q0,-1.6 1.6,-1.6z`;
  return path(d, shadowFill(.15, { transform: 'translate(.8,3)' })) + paint(ctx, d, col, { shade: false, sw: 2, edge: .8, noMask: true, pat: o.pat, extra: (o.stitch ? stitch(acrossD([[0, y + 5], [w * .6, y + 4.2], [w, y + 2.6]]), o.stitch, .85) + stitch(acrossD([[0, y + h], [w * .6, y + h - .8], [w, y + h - 2.6]]), o.stitch, .85) : '') + path(`M${CX + w - 8},${y - 4}h20v${h + 12}h-22z`, shadowFill(.12)) })
    + (o.buckle === false ? '' : path(b, { fill: 'none', stroke: ml, 'stroke-width': 4 }) + path(b, { fill: 'none', stroke: m, 'stroke-width': 2.1 }) + path(`M${x - 6},${r1(y + h / 2 + 2.6)}h11.4`, { stroke: ml, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
}

ITEMS.dress.push(
  { id: 'ballgown', name: '公主蓬蓬裙', c1: '#ffb3cf', c2: '#fff0f6', pat: 'none', pc: '#ffffff', tags: ['fantasy', 'party', 'elegant', 'cute'],
    sleeve: { len: .22, ease: 3, puff: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 688, wd = seamHalf(K, 420) + 3, big = Math.max(K.hi, K.wa) + 92;
      const half = y => { const t = clamp((y - 418) / (hem - 418), 0, 1); return lerp(wd, big, 1 - Math.pow(1 - t, 1.9)); };
      const r = rng(11), st = []; for (let i = 0; i < 26; i++) { const u = r() * 2 - 1, y = 450 + r() * 210; st.push([CX + u * (half(y) - 10), y, 1.8 + r() * 2.6]); }
      // an underskirt with lace, the satin over it caught up in swags with little bows
      const under = frill(ctx, 430, hem + 4, y => half(y) + 1, it.c2, { n: 13, amp: 6, seed: 4, gather: false, up: .3 });
      const lace = laceRow(k => [CX + k * (half(hem - 14) - 4), hem - 12 + 6 * (1 - k * k)], 21, 5.2, it.c2, lc);
      const sw = 5, top = [], n = 40; for (let i = 0; i <= n; i++) { const k = 2 * i / n - 1, f = (i / n * sw) % 1, y = hem - 40 + 9 * (1 - k * k) + Math.sin(Math.PI * (i === n ? 1 : f)) * 17; top.push([CX + k * (half(hem - 40) + 1), y, Math.abs(f) < .01 || i === n ? 1 : 0]); }
      const mid = lerp(418, hem - 40, .35), mid2 = lerp(418, hem - 40, .7), d = smooth([[CX - wd, 418, 1], [CX + wd, 418, 1], [CX + half(mid), mid], [CX + half(mid2), mid2], ...top.slice().reverse(), [CX - half(mid2), mid2], [CX - half(mid), mid]]);
      let folds = '', sh = ''; for (let i = 0; i <= sw; i++) { const k = 2 * i / sw - 1, x1 = CX + k * half(hem - 40), y1 = hem - 40 + 9 * (1 - k * k); if (i && i < sw) { folds += `M${r1(CX + k * wd)},424Q${r1(CX + k * half(500) * .98)},500 ${r1(x1)},${r1(y1)}`; sh += `M${r1(CX + k * wd)},424Q${r1(CX + k * half(500) * .98)},500 ${r1(x1)},${r1(y1)}L${r1(x1 + 12)},${r1(y1 + 6)}Q${r1(CX + k * half(500) * .98 + 9)},510 ${r1(CX + k * wd)},424Z`; }
        if (i < sw) for (const q of [.3, .62]) { const k2 = 2 * (i + q) / sw - 1; folds += `M${r1(CX + k2 * half(hem - 44))},${r1(hem - 33 + 9 * (1 - k2 * k2))}q${r1(-k2 * 5)},-26 ${r1(-k2 * 14)},${-46 - q * 20}`; } }
      const over = path(d, shadowFill(.16, { transform: 'translate(1,4)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.6, edge: .3, extra: path(sh, shadowFill(.1)) + ln(folds, lc, 1.5, { opacity: .42 }) + path(`M${CX + wd - 6},414Q${r1(CX + half(520) - 24)},500 ${r1(CX + big - 38)},${hem + 10}H${CX + big + 30}V414Z`, shadowFill(.12)) + path(smooth([[CX - wd * .5, 430, 1], [CX - half(500) * .62, 510], [CX - half(620) * .66, 622, 1], [CX - half(500) * .5, 520]]), { fill: '#fff', opacity: .32 }) });
      const bows = Array.from({ length: sw - 1 }, (_, i) => { const k = 2 * (i + 1) / sw - 1; return ribbonBow(ctx, CX + k * half(hem - 40), hem - 41 + 9 * (1 - k * k), .42, it.c2, { sw: 1.6, tail: 1 }); }).join('');
      const body = bodice(env, it, { neck: 'scoop', hem: 421, extra: ln(`M${CX - 15},330Q${CX - 11},380 ${CX - 8},421M${CX + 15},330Q${CX + 11},380 ${CX + 8},421`, lc, 1.3, { opacity: .5 }) });
      const nk = K.neck, trim = laceRow(k => { const a = Math.abs(k), x = k * (nk + 9.6); return [CX + x, a < .55 ? lerp(321, 316, a / .55) : lerp(316, 298, (a - .55) / .45)]; }, 11, 3.4, it.c2, lc);
      return under + lace + over + bows + glitter(st) + body + trim + dressBelt(ctx, K, it.c2, 414, 10, { ease: 3.6, buckle: false }) + ribbonBow(ctx, CX, 420, .86, it.c2, { tail: 1.5 }) + circ(CX, 420, 3.6, { fill: '#ffe08a', stroke: lineOf('#ffe08a'), 'stroke-width': 1.3 }) + circ(CX - 1, 419, 1, { fill: '#fff' });
    } },
  { id: 'lolita', name: '洛丽塔', c1: '#f9c9d9', c2: '#ffffff', pat: 'none', pc: '#ffffff', tags: ['sweet', 'cute', 'fantasy', 'vintage'],
    sleeve: { len: .27, ease: 3, puff: true, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa), wd = seamHalf(K, 420) + 3, half = b => y => { const t = clamp((y - 416) / (568 - 416), 0, 1.1); return lerp(wd, hip + b, 1 - Math.pow(1 - Math.min(1, t), 1.7)) + Math.max(0, t - 1) * 60; };
      const A = half(56), n = K.neck;
      const skirt = frill(ctx, 540, 580, y => A(y) - 1, it.c2, { n: 13, amp: 6, seed: 8, gather: false, up: .7 }) + frill(ctx, 418, 560, A, it.c1, { n: 11, amp: 6.4, seed: 3, up: .5, pat: it.patUrl }) + laceRow(k => [CX + k * (A(536) - 1), 532 + 6 * (1 - k * k)], 19, 4.6, it.c2, lc) + path(acrossD([[0, 533], [A(530) * .55, 531], [A(530), 526.4]]), { fill: 'none', stroke: lineOf(it.c1), 'stroke-width': 5, opacity: .8 }) + path(acrossD([[0, 533], [A(530) * .55, 531], [A(530), 526.4]]), { fill: 'none', stroke: darken(it.c1, .14), 'stroke-width': 3 })
        // the apron in front
        + (() => { const w0 = wd * .56, w1 = A(505) * .5, d = smooth([[CX - w0, 420, 1], [CX + w0, 420, 1], [CX + w1, 486], [CX + w1 * .8, 508], [CX, 516], [CX - w1 * .8, 508], [CX - w1, 486]]); return laceRow(k => { const a = Math.PI * (.5 + k * .52); return [CX - Math.cos(a) * -(w1 + 1), 486 + Math.sin(a) * 28]; }, 15, 4.4, it.c2, lc) + path(d, shadowFill(.12, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c2, { shade: false, sw: 1.9, noMask: true, extra: ln(`M${CX - w0 * .4},424Q${CX - w1 * .3},460 ${CX - w1 * .36},496M${CX + w0 * .4},424Q${CX + w1 * .3},460 ${CX + w1 * .4},494M${CX},424V470`, lc, 1.2, { opacity: .35 }) + path(`M${CX + w1 * .4},420Q${CX + w1 * .5},480 ${CX + w1 * .2},520H${CX + w1 + 10}V420Z`, shadowFill(.09)) }); })();
      const body = bodice(env, it, { neck: 'collar', hem: 422, extra: both(s => path(sideD([[7, 306], [13, 340], [9, 424, 1], [0, 424, 1], [0, 306, 1]], s), { fill: it.c2 })) + both(s => laceRow(k => [CX + s * lerp(10, 12.6, 1 - Math.abs(k)), 366 + k * 56], 15, 2.6, it.c2, lc)) + ln(Array.from({ length: 5 }, (_, i) => `M${CX - 8},${350 + i * 14}L${CX + 8},${360 + i * 14}M${CX + 8},${350 + i * 14}L${CX - 8},${360 + i * 14}`).join(''), darken(it.c1, .25), 1.5, { opacity: .85, pen: false }) });
      const pp = s => { const d = sideD([[1, 301, 1], [n * .6, 295], [n + 1.4, 286.4, 1], [n + 9, 288], [n + 17, 298], [n + 14, 312], [n + 1, 320], [5, 314], [1, 306, 1]], s); return laceRow(k => { const a = lerp(-.35, 2.35, (k + 1) / 2); return [CX + s * (n * .55 + Math.cos(a) * (n * .55 + 14)), 303 + Math.sin(a) * 15]; }, 8, 3.4, it.c2, lc) + path(d, shadowFill(.15, { transform: 'translate(1.2,2.6)' })) + paint(ctx, d, it.c2, { shade: false, sw: 2, noMask: true }); };
      return skirt + body + both(pp) + dressBelt(ctx, K, darken(it.c1, .14), 414, 9, { ease: 3.6, buckle: false }) + ribbonBow(ctx, CX, 317, .6, darken(it.c1, .2), { sw: 1.8, tail: 1.1 }) + ribbonBow(ctx, CX - wd * .74, 419, .5, darken(it.c1, .2), { sw: 1.7, tail: 1.3 });
    } },
  { id: 'slip', name: '吊带长裙', c1: '#c4b0f0', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'summer'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa) + 3.4, a = K.ch + 3.4, sx = Math.min(27, K.ch - 11), hem = 682;
      const R = [[0, 342], [9, 336], [sx, 325.6, 1], [a * .88, 336], [a, 347, 1], [a + .4, 360], [K.ch + 2.6, 380], [K.wa + 4, 412], [hip + 1, 456], [hip + 8, 560], [hip + 16.6, hem - 2.4, 1], [hip + 14.6, hem + .4, 1], [hip * .6, hem + 5], [0, hem + 7]].map(([d, y, c]) => [CX + d, y, c]);
      const strap = both(s => { const d = `M${X_(s, sx - .6)},327C${X_(s, sx + 1)},318 ${X_(s, K.neck + 11)},308 ${X_(s, K.neck + 9)},297`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 4 }) + path(d, { fill: 'none', stroke: it.c1, 'stroke-width': 1.7 }); });
      // satin: long soft lights beside the folds, the cowl of the neck falling in rings
      const cowl = ln(`M${CX - 21},332Q${CX},352 ${CX + 21},332M${CX - 27},334Q${CX},366 ${CX + 27},334`, lc, 1.4, { opacity: .45 }) + path(`M${CX - 21},332Q${CX},352 ${CX + 21},332Q${CX},344 ${CX - 21},332Z`, shadowFill(.12));
      const light = sheen([[CX - hip * .55, 446, CX - hip * .66, 660, 7], [CX - 5, 470, CX - 9, 640, 4.4], [CX + hip * .34, 480, CX + hip * .5, 650, 5]], .34);
      return strap + paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: longFolds([[-hip * .36, -hip * .5, 9, .09], [hip * .14, hip * .2, 8, .08], [hip * .62, hip * .86, 11, .1]], 452, hem, lc) + light + crease(CX + K.wa, 404, CX - 14, 420, 6, 2, .1) + crease(CX - K.wa, 400, CX + 4, 412, 5, -2, .08) + onePieceShade(K, K.ch + 3, hip, hip + 17, hem) + cowl });
    } },
  { id: 'pinafore', name: '背带裙', c1: '#3a5a8c', pat: 'plaid', pc: '#e8c547', overTop: true, tags: ['preppy', 'cute', 'vintage', 'sweet'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), w = Math.min(K.ch - 10, 31), wY = 410, btn = '#f0d38a';
      const bib = S([[CX, 346.8], [CX + w - 2, 346], [CX + w, 348, 1], [CX + w + 1, 372], [CX + w + 4, 400], [CX + w + 5, 416, 1], [CX, 418]]);
      const strap = s => { const X = q => X_(s, q), d = sideD([[w - 10, 350, 1], [w, 350, 1], [K.sh - 9.4, 303.4, 1], [K.sh - 19.4, 298.2, 1]], s); return path(d, shadowFill(.15, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2, edge: .7, noMask: true }); };
      return pleatSkirt(ctx, K, it, { hem: 546, fl: 32, wY, n: 7 }) + path(bib, shadowFill(.15, { transform: 'translate(1,2.6)' })) + both(strap) + paint(ctx, bib, it.c1, { pat: it.patUrl, shade: false, sw: 2.3, edge: .5, noMask: true, extra: path(`M${CX + w - 7},340h30v90h-28z`, shadowFill(.12)) + stitch(`M${CX - w + 3},350.4H${CX + w - 3}`, lighten(it.c1, .5), .9) }) + studs([[CX - w + 5.2, 355], [CX + w - 5.2, 355]], btn, 3) + waistband(K, it.c1, { y: wY, h: 12, stitch: false }) + patch(ctx, CX - 9, 372, 18, 18, it.c1, { pat: it.patUrl, r: 5 });
    } },
  { id: 'qipao', name: '旗袍', c1: '#c8102e', pat: 'none', pc: '#f2c75c', tags: ['chinese', 'elegant', 'party', 'vintage'],
    sleeve: { len: .17, ease: 3 },
    draw: (env, it) => {
      const { K, ctx } = env, gold = '#f2c75c', gl = lineOf(gold), lc = lineOf(it.c1), hx = Math.max(K.hi, K.wa) + 3, hem = 618, n = K.neck, slit = 540;
      const R = [...topRight(K, { neck: 'turtle', chest: true, ease: 3 }), [CX + K.wa + 3.4, 411], [CX + hx + 1.4, 455], [CX + hx, 520], [CX + hx - 4, hem - 2.4, 1], [CX + hx - 6, hem + .4, 1], [CX + hx * .5, hem + 4], [CX, hem + 5]];
      const pipe = (d, w2 = 1.9) => path(d, { fill: 'none', stroke: gl, 'stroke-width': w2 + 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': w2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
      // embroidery: a plum branch climbing from the hem, blossoms and buds on it
      const br = `M${CX + hx - 12},${hem - 6}C${CX + hx - 24},${hem - 46} ${CX + 12},${hem - 60} ${CX + 6},${hem - 104}C${CX + 2},${hem - 132} ${CX - 16},${hem - 150} ${CX - 27},${hem - 158}`, tw = `M${CX + 14},${hem - 62}C${CX + 26},${hem - 78} ${CX + 28},${hem - 96} ${CX + 34},${hem - 104}M${CX + 5},${hem - 106}C${CX + 14},${hem - 122} ${CX + 18},${hem - 132} ${CX + 17},${hem - 146}M${CX + hx - 22},${hem - 38}C${CX + 6},${hem - 40} ${CX - 6},${hem - 34} ${CX - 14},${hem - 40}`;
      const plum = (x, y, r, c = '#ffd9df') => { let p = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; p += disc(x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, r * .56); } let q = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - .95; q += `M${r1(x)},${r1(y)}L${r1(x + Math.cos(a) * r * .62)},${r1(y + Math.sin(a) * r * .62)}`; } return path(p, { fill: c, stroke: gl, 'stroke-width': .9 }) + path(p, { fill: c }) + path(q, { stroke: '#d9476a', 'stroke-width': .9, fill: 'none' }) + circ(x, y, r * .2, { fill: gold }); };
      const emb = path(br, { fill: 'none', stroke: gl, 'stroke-width': 4, 'stroke-linecap': 'round' }) + path(br, { fill: 'none', stroke: '#d9a63a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }) + path(tw, { fill: 'none', stroke: '#d9a63a', 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + plum(CX - 27, hem - 160, 7.4) + plum(CX + 34, hem - 106, 6.6) + plum(CX + 6, hem - 100, 8.4) + plum(CX + 18, hem - 148, 6) + plum(CX - 15, hem - 40, 7) + plum(CX + 18, hem - 58, 6) + path([[CX - 10, hem - 146], [CX + 26, hem - 90], [CX + 2, hem - 38], [CX - 34, hem - 150]].map(([x, y]) => disc(x, y, 2.2)).join(''), { fill: '#ffb9c6', stroke: gl, 'stroke-width': .8 });
      const w = n + 4.4, cd = bandD([[0, 281], [w * .6, 279.4], [w - .4, 272, 1]], [[0, 302], [w * .6, 299.8], [w + 1.4, 292.4, 1]]);
      const collar = path(cd, shadowFill(.15, { transform: 'translate(1,2.4)' })) + paint(ctx, cd, it.c1, { shade: false, sw: 2.3, noMask: true, extra: path(`M${CX - 50},270H${CX + 50}V286Q${CX},295 ${CX - 50},286Z`, shadowFill(.13)) }) + pipe(acrossD([[0, 301.6], [w * .6, 299.4], [w + 1.2, 292]]), 1.7);
      const open = `M${CX},302C${CX + 10},318 ${CX + 26},318 ${CX + K.ch - 8},330C${CX + K.ch},336 ${CX + K.ch + 2},346 ${CX + K.ch + 4},354`;
      const frog = (x, y, a) => { const d = 'M-9,0C-12,-4 -6,-5.4 -5,-1.6M-9,0C-12,4 -6,5.4 -5,1.6M-5,-1.4H5M-5,1.4H5M9,0C12,-4 6,-5.4 5,-1.6M9,0C12,4 6,5.4 5,1.6'; return g(path(d, { fill: 'none', stroke: gl, 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': 1.6, 'stroke-linecap': 'round' }) + circ(0, 0, 2.6, { fill: gold, stroke: gl, 'stroke-width': 1.1 }), { transform: `translate(${r1(x)},${r1(y)}) rotate(${a})` }); };
      const edge = both(s => path(`M${X_(s, hx - .4)},${slit}L${X_(s, hx - 7)},${hem + 8}H${X_(s, hx + 9)}V${slit}Z`, shadowFill(.18)) + pipe(`M${X_(s, hx - 1.4)},${slit}Q${X_(s, hx - 4)},580 ${X_(s, hx - 7.4)},${hem + 2}`, 1.6));
      return paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: (it.pat === 'none' ? emb : '') + onePieceShade(K, K.ch + 3, hx, hx - 3, hem) + crease(CX - K.wa, 404, CX + 2, 416, 5, -2, .1) + crease(CX + K.wa, 402, CX + 8, 418, 6, 2, .1) + pipe(acrossD([[0, hem + 1.4], [hx * .5, hem + .4], [hx - 4, hem - 3.4]]), 1.6) + edge }) + pipe(open, 1.8) + frog(CX + 8.6, 313.6, 42) + frog(CX + K.ch - 9, 329.4, 24) + collar;
    } },
  { id: 'magical', name: '魔法少女裙', c1: '#ff9ecf', c2: '#ffffff', pat: 'none', pc: '#ffe066', tags: ['fantasy', 'cute', 'party', 'sweet'],
    sleeve: { len: .22, ease: 3, puff: true, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), wd = seamHalf(K, 420) + 3, hip = Math.max(K.hi, K.wa), n = K.neck, half = (b, h) => y => { const t = clamp((y - 416) / (h - 416), 0, 1); return lerp(wd, hip + b, 1 - Math.pow(1 - t, 1.6)); };
      const A = half(64, 540), B = half(56, 520), C = half(42, 492);
      // petals: the top layer is cut into long pointed leaves of cloth
      const petals = (() => { const m = 7; let s = ''; for (const i of [0, 6, 1, 5, 2, 4, 3]) { const a = 2 * i / m - 1, b = 2 * (i + 1) / m - 1, k = (a + b) / 2, y1 = 500 + 10 * (1 - k * k), d = smooth([[CX + a * wd, 418, 1], [CX + b * wd, 418, 1], [CX + b * C(468) * 1.05, 470], [CX + k * C(500) * 1.06 + (b - a) * 9, y1 - 12], [CX + k * C(500) * 1.1, y1 + 5, 1], [CX + k * C(500) * 1.06 - (b - a) * 9, y1 - 12], [CX + a * C(468) * 1.05, 470]]); s += path(d, shadowFill(.14, { transform: 'translate(1,3)' })) + paint(ctx, d, lighten(it.c1, .2), { shade: false, sw: 2, edge: .7, noMask: true, extra: ln(`M${r1(CX + k * wd)},422Q${r1(CX + k * C(468))},470 ${r1(CX + k * C(500) * 1.08)},${r1(y1)}`, lc, 1.3, { opacity: .4 }) + (k > .2 ? path(d, shadowFill(.08)) : '') }); } return s; })();
      const sk = frill(ctx, 424, 538, A, it.c2, { n: 12, amp: 7, seed: 5, gather: false, up: .4 }) + frill(ctx, 420, 520, B, it.c1, { n: 10, amp: 7, seed: 2, gather: false, up: .5, pat: it.patUrl }) + path(acrossD([[0, 516], [B(510) * .55, 514], [B(510) + 2, 508]]), { fill: 'none', stroke: it.pc, 'stroke-width': 2.2, opacity: .95 }) + petals;
      const col = s => { const d = sideD([[.6, 350, 1], [n - 4, 318], [n + 1.4, 294], [n + 5, 287, 1], [n + 12, 289.4], [K.sh - 2, 303], [K.sh + 1, 330, 1], [K.sh * .6, 337], [5, 356, 1]], s); return path(d, shadowFill(.16, { transform: 'translate(1.2,3)' })) + paint(ctx, d, it.c2, { shade: false, sw: 2.2, noMask: true, extra: path(sideD([[K.sh - 6, 306], [K.sh - 3.4, 326.4, 1], [K.sh * .56, 333], [3, 350]], s, false), { fill: 'none', stroke: it.c1, 'stroke-width': 2.1, 'stroke-linejoin': 'round' }) }); };
      const heart = (x, y, r, c) => { const l = lineOf(c); return path(heartD(x + .6, y + 1, r + .8), { fill: l }) + path(heartD(x, y, r), { fill: c, stroke: l, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + path(heartD(x + r * .1, y + r * .12, r * .62), { fill: lighten(c, .22) }) + path(`M${r1(x - r * .7)},${r1(y - r * .3)}Q${r1(x - r * .66)},${r1(y - r * .8)} ${r1(x - r * .26)},${r1(y - r * .76)}`, { fill: 'none', stroke: '#fff', 'stroke-width': r2(r * .2), 'stroke-linecap': 'round' }); };
      return sk + bodice(env, it, { neck: 'v', vDepth: 350, hem: 422, extra: ln(`M${CX - 11},360Q${CX - 9},392 ${CX - 8},422M${CX + 11},360Q${CX + 9},392 ${CX + 8},422`, lc, 1.3, { opacity: .5 }) }) + both(col) + dressBelt(ctx, K, it.pc, 413, 10, { ease: 3.8, buckle: false }) + ribbonBow(ctx, CX, 354, .92, darken(it.c1, .14), { tail: 1.4 }) + heart(CX, 354, 8.4, '#ff4f8b') + heart(CX, 420, 6, '#ffb52e') + glitter([[CX - 40, 470, 3.6], [CX + 47, 488, 3], [CX + 16, 508, 2.6], [CX - 61, 512, 2.8], [CX - 14, 484, 2.2]]);
    } },
  { id: 'boiler', name: '连体工装服', c1: '#3e4f6e', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'cool', 'street'],
    sleeve: { len: .62, ease: 6, roll: true },
    draw: (env, it) => {
      const { K, ctx } = env, e = 6, hem = 650, lc = lineOf(it.c1), st = '#e2b45c', w = Math.min(27, K.ch - 15), x = Math.max(9 + w / 2, K.ch - 21);
      const legs = pants(env, it, { hem, ease: e, flare: 3, waist: 406, crotch: 494, cuff: 13, cuffCol: lighten(it.c1, .16), stitch: st, fly: false, pockets: 'slant', band: false, bandY: 408, extra: ln(`M${CX},412V494`, lc, 1.8, { opacity: .8 }) + stitch(`M${CX + 4.6},414V470Q${CX + 4},482 ${CX},486`, st, .95) });
      const pk = s => patch(ctx, CX + s * x - w / 2 + (s > 0 ? 1 : 0), 340, w, 28, it.c1, { flap: 'point', btn: '#cf9a4c', stitch: st, pat: it.patUrl }) ;
      const top = garment(env, it, topRight(K, { neck: 'open', vDepth: 316, hem: 419, ease: e, seam: true }), { shade: false, behind: innerTee(K, 316), extra: bodyShade(K, 420, { a: K.ch + e }) + stitch(`M${CX + 5.4},320V424M${CX - 5.4},322V424`, st, .95) + both(pk) });
      return legs + top + zip(CX, 318, 421, { c: '#cdb27a', tape: lc }) + dressBelt(ctx, K, it.c1, 411, 11, { ease: e + .8, stitch: st, metal: '#c9b26a' }) + openCollar(ctx, K, it.c1, { v: 316, t: 2, stitch: st, pat: it.patUrl });
    } },
  { id: 'shirtdress', name: '衬衫连衣裙', c1: '#9cc3e6', pat: 'gingham', pc: '#ffffff', tags: ['vintage', 'casual', 'preppy', 'summer'],
    sleeve: { len: .42, ease: 4.6, roll: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 560, flare: 27, waist: 414 }, half = skirtHalf(K, m), pw = 22;
      const skirt = paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(450) * .6, -half(560) * .66, 8, .08], [-half(450) * .3, -half(560) * .36, 6, .06], [half(450) * .4, half(560) * .44, 7, .07], [half(450) * .74, half(560) * .8, 8, .08]], 424, 566, lc) + gathers([[-26, 1, -3], [-18, 1.2, -2], [18, 1.1, 2], [27, 1, 3]], 424, -26, lc, .4) + buttonBand(420, 574, it.c1, { w0: 5.2, w1: 6 }) + stitch(acrossD([[0, 560], [40, 558.4], [half(560) + 2, 554.4]]), lc, .9, { opacity: .5 }) }) + btns(spaced(440, 540, 5, CX + .4), '#fdf6ea', 2.6) + both(s => patch(ctx, s > 0 ? CX + half(470) - 8 - pw : CX - half(470) + 8, 452, pw, 25, it.c1, { pat: it.patUrl, r: 6 }));
      const top = bodice(env, it, { neck: 'collar', hem: 418, ease: 4, extra: yokeSeam(K, lc) + buttonBand(306, 424, it.c1, { w0: 5.2, w1: 6 }) + btns(spaced(322, 398, 4, CX + .4), '#fdf6ea', 2.5) });
      return skirt + top + dressBelt(ctx, K, '#8a5a36', 410, 11, { ease: 4.6, stitch: '#d9a873' }) + shirtCollar(ctx, K, '#fdf8ef', {});
    } },
  { id: 'teadress', name: '碎花茶歇裙', c1: '#fbe6cf', pat: 'flower', pc: '#e4596b', tags: ['vintage', 'sweet', 'summer', 'elegant'],
    sleeve: { len: .25, ease: 3, puff: true },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 592, m = { hem, flare: 40, waist: 420 }, half = skirtHalf(K, m);
      const skirt = frill(ctx, 556, hem + 6, y => half(Math.min(y, hem)) + (y - 556) * .16, it.c1, { n: 12, amp: 5, seed: 6, pat: it.patUrl, up: .8 }) + paint(ctx, skirtPath(K, { ...m, hem: 558, flare: 34 }), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(460) * .66, -half(558) * .72, 9, .08], [-9, -14, 7, .06], [half(460) * .46, half(558) * .5, 8, .07], [half(460) * .8, half(558) * .84, 8, .08]], 428, 562, lc) + gathers([[-27, 1, -3], [-17, 1.2, -2], [-7, .9, -1], [9, 1, 1], [20, 1.2, 2], [29, 1, 3]], 428, -22, lc, .42) });
      const n = K.neck, v = 344, body = bodice(env, it, { neck: 'v', vDepth: v, hem: 422, ease: 3.6, extra: buttonBand(v + 2, 430, it.c1, { w0: 5, w1: 5.6 }) + btns(spaced(358, 404, 3, CX + .3), '#fff8ec', 2.5) });
      const wing = s => { const d = sideD([[.6, v, 1], [n - 5, 312], [n + 1.6, 287, 1], [n + 9, 288.4], [n + 19, 301], [n + 14, 320], [9, v + 1]], s); return path(d, shadowFill(.15, { transform: 'translate(1.2,2.8)' })) + paint(ctx, d, '#fffaf0', { shade: false, sw: 2, noMask: true, extra: path(d, { fill: 'none', stroke: it.pc, 'stroke-width': 4.6, opacity: .85 }) + path(d, { fill: 'none', stroke: lineOf('#fffaf0'), 'stroke-width': 2 }) }); };
      return skirt + body + both(wing) + dressBelt(ctx, K, it.pc, 414, 9, { ease: 4, buckle: false }) + ribbonBow(ctx, CX - K.wa * .56, 420, .62, it.pc, { sw: 1.8, tail: 1.6 });
    } },
  { id: 'sundress', name: '格子吊带裙', c1: '#d94a5c', pat: 'gingham', pc: '#ffffff', tags: ['summer', 'cute', 'sweet', 'casual'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), m = { hem: 524, flare: 32, waist: 422 }, half = skirtHalf(K, m), a = K.ch + 3.2, sx = Math.min(25, K.ch - 12), hem = 548;
      const skirt = frill(ctx, 518, hem, y => half(524) + (y - 518) * .34, it.c1, { n: 12, amp: 5.4, seed: 3, pat: it.patUrl, up: .85 }) + paint(ctx, skirtPath(K, m), it.c1, { pat: it.patUrl, shade: false, extra: skirtShade(K, m) + longFolds([[-half(460) * .62, -half(524) * .68, 8, .08], [half(460) * .5, half(524) * .54, 8, .08]], 430, 528, lc) + gathers([[-27, 1, -3], [-18, 1.2, -2], [-8, .9, -1], [9, 1, 1], [19, 1.2, 2], [28, 1, 3]], 429, -20, lc, .45) });
      // the bodice is shirred: rows of elastic with the cloth puckered between them
      const w0 = seamHalf(K, 424) + 3.6, d = S([[CX, 333], [CX + sx * .6, 331], [CX + sx + 3, 328.6, 1], [CX + a, 344, 1], [CX + a + .4, 358], [CX + w0 - .4, 404], [CX + w0, 424, 1], [CX, 427.5]]), rows = [346, 358, 370, 382, 394, 406, 417];
      let pk = ''; const r = rng(3); for (const y of rows) for (let x = -K.ch; x < K.ch; x += 5.4) pk += `M${r1(CX + x + r() * 2)},${y}q.6,${r1(2.4 + r() * 2)} 0,${r1(4 + r() * 2.4)}`;
      const strap = both(s => { const q = `M${X_(s, sx)},331C${X_(s, sx + 2)},320 ${X_(s, K.neck + 12)},308 ${X_(s, K.neck + 9.4)},296.6`; return path(q, { fill: 'none', stroke: lc, 'stroke-width': 7.4 }) + path(q, { fill: 'none', stroke: it.c1, 'stroke-width': 4.4 }); });
      const top = strap + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.5, edge: .4, extra: evenLine(rows.map(y => `M${CX - 70},${y}Q${CX},${y + 3} ${CX + 70},${y}`).join(''), lc, 1, { opacity: .3 }) + evenLine(pk, lc, 1, { opacity: .32 }) + bodyShade(K, 424, { a: K.ch + 3 }) });
      const ruff = frill(ctx, 330, 340, y => sx + 4, it.c1, { n: 9, amp: 2.6, drop: 3, pat: it.patUrl, gather: false, sw: 1.7, up: .9 });
      return skirt + top + ruff + both(s => ribbonBow(ctx, CX + s * sx, 329, .32, '#fff6f0', { sw: 1.4, tail: 1.3 }));
    } },
  { id: 'sweaterdress', name: '毛衣连衣裙', c1: '#c79a72', pat: 'none', pc: '#ffffff', tags: ['winter', 'elegant', 'casual', 'classic'],
    sleeve: { len: .96, ease: 5, cuff: 'rib' },
    sleeveDeco: (ctx, sl, P, arm, K, G) => { const len = P.body - 32; return len > 24 ? cableOn(alongSleeve(G, 5.4, 22), len, P.col, { h: 12 }) : ''; },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hip = Math.max(K.hi, K.wa) + 6, y0 = 546, hem = 562;
      const R = [...topRight(K, { neck: 'turtle', chest: true, ease: 5 }), [CX + K.wa + 7, 411], [CX + hip + 1, 455], [CX + hip + 4, 505], [CX + hip + 4.6, y0 - 4], [CX + hip + 2, y0 + 2], [CX + hip * .55, y0 + 4.6], [CX, y0 + 5.6]];
      const band = ribHem(ctx, K, it.c1, y0, hem, hip + 2.4), cx = Math.min(27, K.ch - 12);
      const ribs = both(s => evenLine([K.ch * .98, K.ch * 1.14, K.ch * 1.3].map(d => `M${X_(s, d - 5)},318C${X_(s, d - 5)},380 ${X_(s, d - 8)},400 ${X_(s, d - 6)},420S${X_(s, d + 3)},470 ${X_(s, d + 4)},${y0}`).join(''), lc, 1.1, { opacity: .3 }));
      const knit = paint(ctx, S(R), it.c1, { pat: it.patUrl, shade: false, extra: cable(CX, 316, y0 + 2, 8, it.c1, { h: 17, lw: 1.35 }) + cable(CX - cx, 318, y0 + 2, 5.4, it.c1) + cable(CX + cx, 318, y0 + 2, 5.4, it.c1) + ribs + onePieceShade(K, K.ch + 5, hip, hip + 4, hem) + crease(CX - K.wa - 2, 404, CX - 5, 418, 6, -2, .1) + crease(CX + K.wa + 2, 402, CX + 11, 420, 6, 2, .1) });
      return band.s + knit + rollNeck(ctx, K, it.c1, { pat: it.patUrl });
    } },
  { id: 'sailordress', name: '水手领连衣裙', c1: '#ffffff', c2: '#22345e', pat: 'none', pc: '#9fb7e8', tags: ['cute', 'preppy', 'sweet', 'summer'],
    sleeve: { len: .3, ease: 5, flare: 1.5, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, wY = 420;
      return pleatSkirt(ctx, K, it, { hem: 540, fl: 32, wY, n: 8, col: it.c2, pat: false }) + bodice(env, it, { neck: 'v', vDepth: 352, hem: 423, ease: 4.6 }) + waistband(K, it.c2, { h: 11, y: wY - 1, stitch: false, ease: 4 }) + sailorCollar(ctx, K, it.c2, it.c1);
    } },
);

/* ---- wear_outer.js ---- */
/* ===== wear_outer.js — outerwear (layered over tops) ===== */
/* one front of a coat or jacket, right side: over the shoulder, down the side, round the hem and up the front edge.
   o: ease, hem, flare, drop (how much lower the hem hangs in front), loose (0: follows the waist, 1: hangs straight),
   belt (y of a belt that pulls it in), neckY, edge: the front edge from the hem up to the neck */
function frontPanel(K, o = {}) {
  const e = o.ease ?? 7, hem = o.hem ?? 474, fl = o.flare ?? 0, drop = o.drop ?? 5, hip = Math.max(K.hi, K.wa) + e + 1.6, hx = hip + fl;
  const waist = lerp(Math.max(K.wa, K.ch - 6) + e + 1, Math.max(K.ch + e, hip - 3), o.loose ?? .3), wy = o.belt ?? 410;
  K.pitX = K.ch + e + .6;
  const R = [[K.neck + 5, o.neckY ?? 290, 1], [K.sh - 11, 301], [K.sh, 308.2, 1], [K.sh + 1.8, 313.4], [K.sh, 328], [K.ch + e + 1, 350], [K.ch + e, 372], [waist, wy]];
  if (hem > 464) R.push([hip, 451]);
  if (hem > 505) R.push([lerp(hip, hx, .42), lerp(451, hem, .45)]);
  const E = o.edge, f = E[0]; R.push([hx, hem - 2.4, 1], [hx - 2, hem + .4, 1], [lerp(hx, f[0], .48), hem + drop * .7], ...E);
  return R;
}
/* both fronts painted, the wearer's left (on our right) over the right one. o.inside(s): what is drawn on the cloth and kept
   within it, o.on(s): what is sewn on top; o.left: other measures for the front underneath */
function fronts(env, it, o = {}) {
  const { K, ctx } = env, col = o.col || it.c1, pat = o.pat === undefined ? it.patUrl : o.pat, e = o.ease ?? 7, hem = o.hem ?? 474;
  const dR = sideD(frontPanel(K, o), 1), dL = sideD(frontPanel(K, { ...o, ...(o.left || {}) }), -1), a = K.ch + e + 1, x1 = Math.max(K.hi, K.wa) + e + 1.6 + (o.flare ?? 0);
  const cast = env.castOnTop ? dropShadow(dR + dL + (o.castD || ''), env.castOnTop, .16, 1.8, 4.2) : '', sh = s => o.shade === false ? '' : coatShade(K, a, x1, hem, s, o.belt);
  const one = (s, d) => paint(ctx, d, col, { pat, shade: false, sw: o.sw, extra: (o.inside ? o.inside(s) : '') + sh(s) }) + (o.on ? o.on(s) : '');
  return cast + (o.behind || '') + one(-1, dL) + one(1, dR);
}
/* the shade on a coat: in from under the arm on the lit side, all down the other side, following the flare of the skirts */
function coatShade(K, a, x1, hem, s, belt) {
  const w = belt ?? 404, X = d => X_(s, d);
  return s < 0 ? path(`M${X(a + 3)},346C${X(a - 3)},366 ${X(a - 8)},384 ${X(a - 14)},${w}Q${X(a - 8)},${w + 5} ${X(a - 2)},${w - 4}L${X(a + 12)},${w - 16}Z`, shadowFill(.08))
    : path(`M${X(a + 2)},338C${X(a - 5)},364 ${X(a - 9)},384 ${X(a - 14)},${w}C${X(a - 16)},${w + 9} ${X(lerp(a, x1, .55) - 11)},${r1(lerp(w, hem, .5))} ${X(x1 - 12)},${hem + 12}H${X(x1 + 30)}V338Z`, shadowFill(.13));
}
/* half of a hem band (ribbed, or cut from the cloth) under a blouson that is worn open; g: distance of its front end from the middle */
function bandPiece(ctx, col, y0, y1, hw, g, s, o = {}) {
  const lc = lineOf(col), d = sideD([[g, y0 + 3.4, 1], [hw * .6, y0 + 2.4], [hw - 1.4, y0 - 1.4, 1], [hw - .8, y1 - 2.4], [hw - 2, y1 + .3], [hw * .6, y1 + 3.8], [g + 1.4, y1 + 5], [g, y1 + 3.6]], s);
  let ribs = ''; if (o.ribs !== false) for (let x = g + 2.4; x < hw - 1; x += 2.8) ribs += `M${X_(s, x)},${y0 - 2}V${y1 + 6}`;
  return { d, s: paint(ctx, d, col, { shade: false, sw: 2.4, edge: o.ribs === false ? .7 : .2, noMask: true, extra: (o.under || '') + evenLine(ribs, lc, 1.1, { opacity: .34 }) + path(sideD([[g - 4, y0 + 7], [hw * .6, y0 + 6], [hw + 4, y0 + 1.6], [hw + 4, y0 - 8, 1], [g - 4, y0 - 8, 1]], s), shadowFill(.15)) + (s > 0 ? path(`M${CX + hw - 9},${y0 - 6}h20v${y1 - y0 + 14}h-22z`, shadowFill(.11)) : '') }) };
}
/* a blouson: its body blouses over a band at the hips. g: gap of the open front (0: closed), y0, y1: the band */
function blouson(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 7, y0 = o.y0 ?? 456, y1 = o.y1 ?? 470, g0 = o.g ?? 0, hw = Math.max(K.hi, K.wa) + e + 2.4, bc = o.band || shadeOf(it.c1, .07);
  const edge = g0 ? [[g0 + 1, y0 + 5], [g0 - .4, y0 + 3], [g0 - .6, 400], ...(o.lapel || [[g0 - .8, 340]])] : [[-(o.over ?? 0), y0 + 5.4, 1], [-(o.over ?? 0), o.v ?? 300, 1]];
  const R = { ...o, ease: e, hem: y0 + 2, flare: .8, drop: 4, loose: o.loose ?? .5, edge };
  const bands = g0 ? [-1, 1].map(s => bandPiece(ctx, bc, y0, y1, hw - .6, g0, s, { ribs: o.ribs, under: o.under && o.under(s) })) : [ribHem(ctx, K, null, y0, y1, hw - .6, { col: bc, under: o.under && o.under(0) })];
  const pull = s => gathers([[s * hw * .34, .8, -s], [s * hw * .58, 1, -s * 1.6], [s * hw * .8, .8, -s * 2.4]], x => y0 + 4 - 4 * (x / hw) * (x / hw), 9, lineOf(it.c1), .4);
  return fronts(env, it, { ...R, castD: bands.map(b => b.d).join(''), behind: bands.map(b => b.s).join(''), inside: s => (o.inside ? o.inside(s) : '') + pull(s) });
}
/* a collar on a coat: two wings that fall open from the neck to the front edges at (x, v). t: size, o.cord: corduroy */
function coatCollar(ctx, K, col, o = {}) {
  const n = K.neck, x = o.x ?? 0, v = o.v ?? 316, t = o.t ?? 0, lc = lineOf(col), low = o.tip ?? 327;
  const W = [[x + .4, v, 1], [lerp(x, n, .52), lerp(v, 290, .46)], [n + 1, 292], [n + 3.2, 284.4, 1], [n + 10, 287], [n + 18.6 + t, 298.4, 1], [n + 14.4 + t, low, 1], [n + 2 + t * .5, lerp(v, low, .45) - 3], [x + 7.6, v + .8]];
  const inn = s => path(sideD([[x, v - .6, 1], [lerp(x, n, .4), lerp(v, 290, .42)], [n - 3.4, 291], [n + .6, 282, 1], [n + 6, 285, 1], [n, 296], [x + 6, v - 2]], s), { fill: o.lining || shadeOf(col, .2), stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' });
  const mx = W.reduce((a, p) => a + p[0], 0) / W.length, my = W.reduce((a, p) => a + p[1], 0) / W.length, inn2 = (i, k = .2) => [lerp(W[i][0], mx, k), lerp(W[i][1], my, k), 1];
  let cd = ''; if (o.cord) for (let y = 280; y < low + 6; y += 2.7) cd += `M${CX - 60},${r1(y)}H${CX + 60}`;
  const wing = s => { const d = sideD(W, s); return path(d, shadowFill(.18, { transform: 'translate(1.6,3.4)' })) + paint(ctx, d, col, { pat: o.pat, shade: false, sw: 2.4, edge: .85, noMask: true,
    extra: (cd ? evenLine(cd, lc, 1, { opacity: .3, transform: `rotate(${s * 24} ${CX + s * n} 300)` }) : '') + (o.stitch ? stitch(sideD([inn2(5, .13), inn2(6, .17), [n + 2 + t * .5, lerp(v, low, .45) - 5.6], [x + 9.4, v - 2]], s, false), o.stitch, .95) : '') + (s > 0 ? path(sideD([W[5], W[6], [n + 8, low - 8], [n + 11, 300]], 1), shadowFill(.1)) : '') }); };
  return both(inn) + both(wing);
}
/* press studs and metal buttons: a dome with a rim and a glint */
const studs = (at, c = '#d9dde4', r = 2.6) => { const l = lineOf(c), all = f => at.map(f).join(''); return path(all(([x, y]) => disc(x + .5, y + .9, r + .5)), shadowFill(.2)) + path(all(([x, y]) => disc(x, y, r)), { fill: c, stroke: l, 'stroke-width': 1.2 }) + path(all(([x, y]) => disc(x, y, r * .52)), { fill: 'none', stroke: l, 'stroke-width': .7, opacity: .5 }) + path(all(([x, y]) => disc(x - r * .34, y - r * .36, r * .24)), { fill: '#fff', opacity: .9 }); };
/* a zip: tape, teeth and slider */
function zip(x, y0, y1, o = {}) {
  const m = o.c || '#cdbd90', l = lineOf(m); let s = path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: o.tape || l, 'stroke-width': 5, 'stroke-linecap': 'butt' }) + path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: m, 'stroke-width': 2.8 }) + path(`M${x},${y0}V${y1}`, { fill: 'none', stroke: l, 'stroke-width': 2.8, 'stroke-dasharray': '.9 1.7', opacity: .75 });
  if (o.slider !== false) s += path(`M${x - 2.6},${y0 - 1}h5.2l-.7,6h-3.8z`, { fill: m, stroke: l, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }) + path(`M${x - 1.5},${y0 + 5}h3l.6,8q-2.1,1.4 -4.2,0z`, { fill: o.pull || m, stroke: l, 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
  return s;
}
/* a pocket mouth cut on the slant: a narrow welt, or a flap with a button. (x, y): its upper inner end, l: length, h: height, a: slant */
function slant(ctx, s, x, y, l, h, a, col, o = {}) {
  const c = Math.cos(a), n = Math.sin(a), P = (u, v, k) => [x + u * c - v * n * .9, y + u * n + v * c, k], d = sideD([P(0, 0, 1), P(l, 0, 1), P(l + .6, h - 1.6), P(l - 1, h + .3), P(l / 2, h + (o.sag ?? .8)), P(1, h + .3), P(-.4, h - 1.6)], s);
  return path(d, shadowFill(.17, { transform: 'translate(1,2.6)' })) + paint(ctx, d, col, { shade: false, noMask: true, sw: o.sw ?? 1.9, edge: .9, pat: o.pat, extra: o.stitch ? stitch(sideD([P(1.6, 1.8), P(l - 1.6, 1.8), P(l - 1.6, h - 1.8), P(1.6, h - 1.8), P(1.6, 1.8)], s, false), o.stitch, .9) : '' })
    + (o.btn ? btns([[CX + s * P(l * .5, h * .56)[0], P(l * .5, h * .56)[1]]], o.btn, o.br ?? 2.1) : '');
}
/* the strap on a shoulder */
function epaulette(ctx, K, s, col, o = {}) {
  const n = K.neck, y = d => lerp(301, 308.2, (d - K.sh + 11) / 11), a = n + (o.from ?? 9), d = sideD([[a, y(a) + 2.4], [K.sh - .6, y(K.sh) + 2.6, 1], [K.sh - 1.2, y(K.sh) + 10.4, 1], [a + 2, y(a) + 9.4], [a - 1.6, y(a) + 5.4, 1]], s);
  return path(d, shadowFill(.16, { transform: 'translate(.8,2.4)' })) + paint(ctx, d, col, { shade: false, sw: 1.9, edge: .9, noMask: true }) + (o.btn ? btns([[CX + s * (a + 4.4), y(a) + 6.6]], o.btn, 2.1) : '');
}
/* long folds falling from the waist of a coat to its hem */
const longFolds = (list, y0, y1, lc) => list.map(([x0, x1, w = 6, dep = .09]) => { const a = CX + x0, b = CX + x1, s = Math.sign(x0) || 1, m = r1((y0 + y1) / 2);
  return path(`M${r1(a)},${y0}C${r1(lerp(a, b, .2))},${m - 20} ${r1(lerp(a, b, .7))},${m + 20} ${r1(b)},${y1 + 8}H${r1(b + w)}C${r1(lerp(a, b, .7) + w * .7)},${m + 20} ${r1(lerp(a, b, .3) + w * .3)},${m - 10} ${r1(a)},${y0}Z`, shadowFill(dep)) + ln(`M${r1(a)},${y0}C${r1(lerp(a, b, .2))},${m - 20} ${r1(lerp(a, b, .7))},${m + 20} ${r1(b)},${y1 + 4}`, lc, 1.5, { opacity: .45 }); }).join('');
/* ---------- a tailored jacket ----------
   Drawn the way it is worn: the wearer's right front and lapel first, the left one buttoned over it. o: ease, hem,
   open (how far apart the fronts fall below the last button), vee (where the lapels cross), lw (lapel width). */
function tailored(env, it, o = {}) {
  const { K, ctx } = env, e = o.ease ?? 6, hem = o.hem ?? 467, vee = o.vee ?? 400, open = o.open ?? 0, lw = o.lw ?? clamp(K.sh - 11.5, 36.5, 47), lc = lineOf(it.c1), pat = it.patUrl;
  const hip = Math.max(K.hi, K.wa) + 8.6, waist = Math.max(K.wa, K.ch - 5) + e + 1;
  K.pitX = K.ch + e + .6;
  const side = [[K.ch + e + 1, 350], [K.ch + e, 372], [waist, 408], [hip - 1.6, 446], [hip + .6, hem - 4]];
  const sideAt = y => { for (let i = 1; i < side.length; i++) if (y <= side[i][1]) return lerp(side[i - 1][0], side[i][0], clamp((y - side[i - 1][1]) / (side[i][1] - side[i - 1][1]), 0, 1)); return hip; };
  const rollX = y => lerp(K.neck + 3.4, -2.6, (y - 287.5) / (vee - 287.5));
  const front = [[K.neck + 3.4, 288, 1], [K.sh - 11, 301], [K.sh, 308.2, 1], [K.sh + 1.8, 313.4], [K.sh, 328], ...side, [hip - 1.8, hem + .8], [hip * .58, hem + 4.4], [13 + open, hem + 5.4], [7.6 + open * .8, hem + 2.6], [4.8 + open * .6, hem - 5],
    [1.6 + open * .3, hem - 17], [-3.2, Math.max(vee + 14, hem - 36)], [-3.8, vee + 8], [-2.6, vee, 1]];
  const P = (pts, s) => smooth(pts.map(([x, y, c]) => [CX + s * x, y, c])), dR = P(front, 1), dL = P(front, -1);
  // folds: the cloth nips in at the waist and pulls a little towards the button
  const fold = s => { const X = d => r1(CX + s * d), w = sideAt(406);
    return path(`M${X(sideAt(378) + 1)},378Q${X(w - 6)},394 ${X(w - 17)},403Q${X(w - 7)},409 ${X(sideAt(430) + 1)},430Q${X(w + 1)},404 ${X(sideAt(378) + 1)},378Z`, shadowFill(s > 0 ? .1 : .07))
      + ln(`M${X(w - 2)},398Q${X(w - 9)},403 ${X(w - 19)},403.4M${X(9)},${vee + 3}Q${X(16)},${vee - 1} ${X(24)},${vee - 6}M${X(9)},${vee + 7}Q${X(15)},${vee + 8} ${X(21)},${vee + 12}`, lc, 1.3, { opacity: .55 })
      + ln(`M${X(lw * .6)},368Q${X(lw * .58)},392 ${X(lw * .62)},414`, lc, 1.1, { opacity: .4 }); };
  // hip flaps: they follow the side and stand a little proud of it
  const flap = s => { const y = o.flapY ?? 416, h = o.flapH ?? 17, X = d => CX + s * d, x0 = sideAt(y) - 26, d = smooth([[X(x0), y + 1.6, 1], [X(sideAt(y) + 1.2), y - .6, 1], [X(sideAt(y + h) + 2), y + h - 1, 1], [X(lerp(x0, sideAt(y + h), .5)), y + h + 2], [X(x0 + 1.4), y + h + 1, 1]]);
    return path(d, shadowFill(.16, { transform: 'translate(1.2,2.8)' })) + paint(ctx, d, it.c1, { pat, sw: 2.2, edge: .9, shade: false }); };
  const collar = s => P([[K.neck + 3.4, 287, 1], [K.neck + 10, 290.4], [lw - 9, 300.5], [lw - 3.4, 311, 1], [lw - 12.4, 316.6, 1], [rollX(306), 306, 1]], s);
  const lapel = s => P([[rollX(305.6), 305.6, 1], [lw - 12.4, 316.6, 1], [lw + .2, 324.6, 1], [lw - 1.6, 334], [lw * .74, 354], [lw * .36, 378], [-2.4, vee + 1, 1]], s);
  const up = lighten(it.c1, .035);
  const turned = s => path(lapel(s) + collar(s), shadowFill(.2, { transform: 'translate(1.6,3)', 'clip-path': ctx.clip(s > 0 ? dR : dL) })) + paint(ctx, lapel(s), up, { pat, sw: 2.4, edge: 1, noMask: true, shade: s > 0 ? 'lr' : false, extra: ln(`M${CX + s * (lw - 13)},318Q${CX + s * (lw * .52)},344 ${CX + s * 4},${vee - 12}`, lc, 1, { opacity: .16 }) })
    + paint(ctx, collar(s), o.collar || up, { pat: o.collar ? null : pat, sw: 2.4, edge: 1, noMask: true, shade: false });
  const seam = s => path(`M${CX + s * (sideAt(hem - 8) - 1)},${hem - 6}Q${CX + s * hip * .5},${hem + 1.6} ${CX + s * (12 + open)},${hem + 1.4}`, { fill: 'none', stroke: lc, 'stroke-width': .9, opacity: .35, 'stroke-linecap': 'round' });
  const cast = env.castOnTop ? dropShadow(dR + dL, env.castOnTop, .16, 1.6, 4.6) : '';
  return cast + paint(ctx, dL, it.c1, { pat, extra: fold(-1) + seam(-1) }) + (o.under ? o.under(-1, { lw, sideAt }) : '') + (o.pocket || flap)(-1, { lw, sideAt }) + turned(-1)
    + paint(ctx, dR, it.c1, { pat, extra: path(dR, shadowFill(0)) + fold(1) + seam(1) }) + (o.under ? o.under(1, { lw, sideAt }) : '') + (o.pocket || flap)(1, { lw, sideAt }) + turned(1);
}
/* a metal button: rim, dish and a glint */
function brassButton(x, y, r, c = '#e6b84a') {
  const l = lineOf(c);
  return circ(x + .6, y + 1, r + .5, { fill: l }) + circ(x, y, r, { fill: c, stroke: l, 'stroke-width': 1.5 }) + circ(x, y, r * .6, { fill: 'none', stroke: darken(c, .24), 'stroke-width': 1, opacity: .75 })
    + path(`M${r1(x - r * .62)},${r1(y + r * .1)}A${r1(r * .64)},${r1(r * .64)} 0 0 1 ${r1(x + r * .12)},${r1(y - r * .62)}`, { fill: 'none', stroke: '#fff7dc', 'stroke-width': r1(r * .3), 'stroke-linecap': 'round', opacity: .95 });
}
/* small buttons up the back of a sleeve, above the hem */
const cuffButtons = (n, c, r = 1.9) => (ctx, sl, P, arm, K, G) => Array.from({ length: n }, (_, i) => { const p = G.across(-5.4 - i * 4.7, 0, 0)(.11); return circ(p.x, p.y, r, { fill: c, stroke: lineOf(c), 'stroke-width': 1 }) + circ(p.x - .5, p.y - .6, r * .32, { fill: '#fff', opacity: .8 }); }).join('');
/* wide lapels with a collar above them, for the big coats. lw: how far they reach, vee: where the fronts cross */
function wideLapels(ctx, K, col, o = {}) {
  const n = K.neck, lw = o.lw, v = o.vee, x0 = o.x0 ?? -3, y = o.gorge ?? 313, lc = lineOf(col), up = lighten(col, .035), roll = q => lerp(n + 3.4, x0, (q - 287.5) / (v - 287.5));
  const lapel = s => sideD([[roll(y - 9), y - 9, 1], [lw - 11, y + 2.6, 1], [lw + 2.6, y + 8.6, 1], [lw - .4, y + 20], [lw * .74, lerp(y + 20, v, .5)], [lw * .32, v - 8], [x0, v + 1.6, 1]], s);
  const coll = s => sideD([[n + 3.2, 284.6, 1], [n + 11, 287.4], [lw - 5, 299.6], [lw + 2.4, y - 2, 1], [lw - 10.6, y + 4.2, 1], [roll(y - 8), y - 8, 1]], s), k = { pat: o.pat, sw: 2.4, edge: 1, noMask: true, shade: false };
  return [-1, 1].map(s => path(lapel(s) + coll(s), shadowFill(.18, { transform: 'translate(1.6,3.4)' })) + paint(ctx, lapel(s), up, { ...k, extra: ln(`M${X_(s, lw - 13)},${y + 4}Q${X_(s, lw * .5)},${r1(lerp(y, v, .55))} ${X_(s, 4)},${v - 12}`, lc, 1, { opacity: .16 }) + (s > 0 ? path(sideD([[lw + 4, y + 6], [lw * .5, lerp(y, v, .72)], [6, v], [lw + 6, v]], 1), shadowFill(.12)) : '') + (o.stitch ? stitch(sideD([[lw - 10, y + 5], [lw - 1.6, y + 9.4, 1], [lw - 4, y + 20], [lw * .68, lerp(y + 20, v, .5)], [lw * .28, v - 10]], s, false), o.stitch, .95) : '') })
    + paint(ctx, coll(s), o.collar || up, { ...k, pat: o.collar ? null : o.pat, extra: o.stitch ? stitch(sideD([[n + 12, 291], [lw - 6.4, 302.6], [lw - 1, y - 2.8, 1], [lw - 11, y + 1.4]], s, false), o.stitch, .95) : '' })).join('');
}
/* a plaited leather button */
const footballs = (at, r = 3.4, c = '#7a4a28') => { const l = lineOf(c); return btns(at, c, r, { holes: false }) + evenLine(at.map(([x, y]) => `M${r1(x - r * .7)},${r1(y - r * .2)}Q${x},${r1(y - r * .5)} ${r1(x + r * .7)},${r1(y + r * .2)}M${r1(x - r * .5)},${r1(y + r * .5)}Q${x},${r1(y + r * .1)} ${r1(x + r * .3)},${r1(y - r * .7)}M${r1(x - r * .1)},${r1(y + r * .8)}Q${r1(x + r * .3)},${r1(y + r * .2)} ${r1(x + r * .7)},${r1(y - r * .4)}`).join(''), l, .9, { opacity: .6 }); };
/* suede on the elbows, sewn on by hand */
function elbowPatch(ctx, sl, P, arm, K) {
  const p = cutPolyline(arm.pts, K.L1 + 3), q = p[p.length - 1], q0 = p[p.length - 2], a = r1(Math.atan2(q.y - q0.y, q.x - q0.x) * 180 / Math.PI), w = K.arm * .84, c = '#8a5c3a', tf = { transform: `translate(${r1(q.x + arm.side * 2.4)},${r1(q.y)}) rotate(${a})` };
  const d = `M-14,-1C-14,${r1(-w * .9)} -6,${r1(-w)} 1,${r1(-w)}C10,${r1(-w)} 15,${r1(-w * .6)} 14.6,0C15,${r1(w * .7)} 9,${r1(w)} 0,${r1(w)}C-8,${r1(w)} -14,${r1(w * .8)} -14,-1Z`;
  return g(path(d, shadowFill(.14, { transform: 'translate(1,1.6)' })) + path(d, { fill: c, stroke: lineOf(c), 'stroke-width': 1.8 }) + path(d, { fill: 'none', stroke: lighten(c, .5), 'stroke-width': 1.1, 'stroke-dasharray': '2.2 2', transform: 'scale(.78)' }), tf);
}
const sleeveSheen = (op, u = -.42) => (ctx, sl, P, arm, K, G) => { const at = alongSleeve(G, K.arm + 4, 0), s = arm.side > 0 ? -u : u, a = at(s, 12), b = at(s * 1.1, P.body * .44), c = at(s, P.body * .52), d = at(s * 1.05, P.body * .86); return sheen([[...a, ...b, 2.6], [...c, ...d, 2.2]], op); };
/* small knitted v's here and there, enough to say that the cloth is knitted */
const knitMarks = (spots, lc, op = .3) => evenLine(spots.map(([x, y]) => [[0, 0], [5.4, 0], [2.7, 4.4]].map(([a, b]) => `M${r1(CX + x + a - 1.8)},${r1(y + b - 1.4)}l1.8,2.4l1.8,-2.4`).join('')).join(''), lc, 1.05, { opacity: op });

ITEMS.outer.push(
  { id: 'blazer', name: '藏青西装外套', c1: '#2a3458', pat: 'none', pc: '#8d9bbd', tags: ['preppy', 'classic', 'office', 'elegant'],
    sleeve: { len: .9, ease: 6 }, sleeveDeco: cuffButtons(3, '#e6b84a'),
    draw: (env, it) => {
      const { ctx } = env, vee = 400;
      return tailored(env, it, { vee, under: (s, m) => s > 0 ? breastPocket(ctx, it, m, '#fdf8ee') : '' }) + brassButton(CX + 1, vee + 4.5, 5.3) + brassButton(CX + 1, vee + 31, 5.3);
    } },
  { id: 'tweed', name: '粗花呢夹克', c1: '#7f6e55', pat: 'herring', pc: '#4e4233', tags: ['preppy', 'classic', 'vintage', 'autumn'],
    sleeve: { len: .92, ease: 6 }, sleeveDeco: (ctx, sl, P, arm, K, G) => elbowPatch(ctx, sl, P, arm, K) + cuffButtons(3, '#7a4a28', 2.1)(ctx, sl, P, arm, K, G),
    draw: (env, it) => {
      const { ctx } = env, vee = 398, w = 26;
      const pocket = (s, m) => patch(ctx, s > 0 ? CX + m.sideAt(440) - 3.4 - w : CX - m.sideAt(440) + 3.4, 423, w, 31, it.c1, { flap: 'round', fh: 9.6, pat: it.patUrl, btn: '#7a4a28', br: 2.3 });
      return tailored(env, it, { vee, hem: 474, open: 2, pocket, under: (s, m) => s > 0 ? breastPocket(ctx, it, m, '#c8693a') : '' }) + footballs([[CX + 1, vee + 5], [CX + 1, vee + 32]], 4.4);
    } },
  { id: 'varsity', name: '学院棒球夹克', c1: '#2f4e8a', c2: '#f3ead6', pat: 'none', pc: '#ffffff', tags: ['preppy', 'sporty', 'street', 'vintage'],
    sleeve: { len: .95, ease: 7, color: 'c2', cuff: 'rib' }, sleeveDeco: sleeveSheen(.5),
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, g = 9, lc = lineOf(it.c1), y0 = 455, y1 = 470;
      const bars = s => [5.6, 10.2].map(k => path(sideD([[0, y0 + k + 3.4], [40, y0 + k + 2], [80, y0 + k - 3.4]], s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 2.2 })).join('');
      const body = blouson(env, it, { g, ease: 7, y0, y1, band: it.c1, under: bars, lapel: [[g - .8, 346], [g - .6, 334, 1]],
        inside: s => crease(X_(s, 38), 434, X_(s, 17), s > 0 ? 404 : 412, 6, s * 2, .08), on: s => slant(ctx, s, K.wa - 13, 400, 23, 6.6, 1.02, it.c2, { stitch: darken(it.c2, .3) }) });
      // the ribbed collar runs round the neck and down to the first stud, two stripes in it
      const E = t => [[lerp(g - 1.6, g + 7, t), lerp(332, 338.6, t)], [lerp(n - 4, n + 3.4, t), lerp(307, 315, t)], [lerp(n + .8, n + 8, t), lerp(293, 299, t)], [lerp(n + 1.8, n + 10.4, t), lerp(284, 287.6, t)]];
      const collar = s => { const a = E(0), b = E(1), d = smooth([...a.map(([d2, y], i) => [CX + s * d2, y, i === 0 || i === 3 ? 1 : 0]), ...b.slice().reverse().map(([d2, y], i) => [CX + s * d2, y, i === 0 || i === 3 ? 1 : 0])]); const at = (P, t) => { const k = t * 3, i = Math.min(2, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
        let r = ''; for (let t = .03; t < 1; t += .06) { const p = at(a, t), q = at(b, t); r += `M${X_(s, p[0])},${r1(p[1])}L${X_(s, q[0])},${r1(q[1])}`; }
        return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2.3, noMask: true, edge: .3, extra: evenLine(r, lc, 1, { opacity: .4 }) + [.36, .68].map(t => path(sideD(E(t), s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 1.9 })).join('') }); };
      const ys = spaced(352, 446, 5).map(q => q[1]);
      return body + both(collar) + studs(ys.map(y => [CX + g + 4.4, y]), '#e9e4d6', 2.8) + studs(ys.map(y => [CX - g - 4.2, y]), '#b9bdc6', 1.9) + blockText('F', CX + (g + K.ch + 11) / 2, 366, 1.42, it.c2, '#c9374b', { sw: 4.2 });
    } },
  { id: 'chore', name: '复古工装夹克', c1: '#c08a4a', c2: '#5a3a28', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'casual', 'autumn'],
    sleeve: { len: .94, ease: 7.4, fold: 9 },
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .42), lc = lineOf(it.c1), hem = 490, e = 7.4, side = Math.max(K.hi, K.wa) + e, pw = 27, cw = clamp(K.ch - 18, 19, 24);
      const seams = s => stitch(`M${X_(s, 13)},338Q${X_(s, 14.6)},420 ${X_(s, 16)},${hem + 5}M${X_(s, 15.6)},338Q${X_(s, 17.2)},420 ${X_(s, 18.6)},${hem + 5}`, st, .95) + stitch(sideD([[10, hem - 2.4], [side * .5, hem - 4], [side + 8, hem - 8]], s, false), st, .95) + crease(X_(s, side - 2), 404, X_(s, 22), s > 0 ? 422 : 416, 6, -s * 3, .09);
      const pk = s => patch(ctx, s > 0 ? CX + side - 4 - pw : CX - side + 4, 430, pw, 33, it.c1, { stitch: st, pat: it.patUrl, r: 6 });
      const px = CX + (K.ch + 23) / 2 - cw / 2, pencil = g(path('M-1.7,0V-11.5L0,-15.5L1.7,-11.5V0Z', { fill: '#f0c34a', stroke: lineOf('#f0c34a'), 'stroke-width': 1.2, 'stroke-linejoin': 'round' }) + path('M-1,-13.2L0,-15.5L1,-13.2Z', { fill: '#3a2a2a' }), { transform: `translate(${r1(px + cw * .34)},352) rotate(-7)` });
      return fronts(env, it, { ease: e, hem, loose: .75, drop: 5.4, edge: [[14, hem + 4.6], [12, hem + 2], [10.6, 430], [9.6, 336, 1]], inside: seams, on: s => pk(s) + (s > 0 ? pencil + patch(ctx, px, 349, cw, 24, it.c1, { stitch: st, pat: it.patUrl }) : '') })
        + coatCollar(ctx, K, it.c2, { x: 9.4, v: 331, tip: 331, t: 1.4, cord: true }) + btns(spaced(350, 452, 4).map(([, y], i) => [CX + 14.6 + i * .7, y]), '#4a4048', 3.2);
    } },
  { id: 'denimjk', name: '牛仔夹克', c1: '#5677a8', pat: 'none', pc: '#ffffff', tags: ['workwear', 'street', 'casual', 'vintage'],
    sleeve: { len: .95, ease: 6.6, cuff: 'band' },
    draw: (env, it) => {
      const { K, ctx } = env, st = '#e8b95c', lc = lineOf(it.c1), g = 10, m = (g + K.ch) / 2 + 3.4, y0 = 452, y1 = 466;
      // the yoke comes down to a point over each pocket, two seams run together from there to the waistband
      const seams = s => { const X = d => X_(s, d), yoke = `M${X(K.ch + 12)},341L${X(m)},350.6L${X(g - 2)},344`, v1 = `M${X(m + 10)},358L${X(m + 3.6)},${y0 + 4}`, v2 = `M${X(m - 9.6)},358L${X(m - 5.4)},${y0 + 4}`;
        return path(`M${X(m - 7)},366Q${X(m - 1)},410 ${X(m - 2)},446Q${X(m + 6)},410 ${X(m + 6)},366Z`, { fill: lighten(it.c1, .3), opacity: .3 }) + ln(yoke + v1 + v2, lc, 1.7, { opacity: .8, pen: false }) + stitch(`M${X(K.ch + 12)},343.4L${X(m)},353L${X(g - 2)},346.4M${X(m + 12)},358L${X(m + 5.6)},${y0 + 4}M${X(m - 7.6)},358L${X(m - 3.4)},${y0 + 4}M${X(g + 3)},346V${y0 + 6}`, st, 1); };
      const flap = s => { const w = Math.min(25, K.ch - 17), x = CX + s * m - w / 2, y = 352, d = `M${r1(x)},${y}L${r1(x + w)},${y}L${r1(x + w - .4)},${y + 9.4}L${r1(x + w / 2)},${y + 14}L${r1(x + .4)},${y + 9.4}Z`;
        return path(d, shadowFill(.18, { transform: 'translate(1,2.8)' })) + paint(ctx, d, it.c1, { shade: false, noMask: true, sw: 2, edge: .9, pat: it.patUrl, extra: stitch(`M${r1(x + 2.2)},${y}V${y + 8}L${r1(x + w / 2)},${y + 11.8}L${r1(x + w - 2.2)},${y + 8}V${y}`, st, 1) }) + studs([[r1(x + w / 2), y + 8]], '#cf9a4c', 2.5); };
      return blouson(env, it, { g, ribs: false, band: it.c1, ease: 6.8, y0, y1, lapel: [[g - .6, 332, 1]], inside: seams, on: flap, under: s => stitch(sideD([[g, y1 + 1.4], [30, y1 - .4], [70, y1 - 6]], s, false) + sideD([[g, y0 + 7], [30, y0 + 6], [70, y0]], s, false), st, 1) })
        + coatCollar(ctx, K, it.c1, { x: g - 1, v: 328, tip: 330, t: 1, stitch: st, pat: it.patUrl }) + studs([[0, 350], [0, 374], [0, 398], [0, 422], [0, 443], [0, y0 + 11.6]].map(([, y]) => [CX + g + 4.6, y]), '#cf9a4c', 2.7);
    } },
  { id: 'a2', name: 'A-2飞行夹克', c1: '#6b4130', c2: '#3a2722', pat: 'none', pc: '#ffffff', tags: ['vintage', 'cool', 'workwear', 'classic'],
    sleeve: { len: .95, ease: 7, cuff: 'rib' }, sleeveDeco: sleeveSheen(.2),
    draw: (env, it) => {
      const { K, ctx } = env, st = lighten(it.c1, .24), v = 324, y0 = 454, pw = clamp(K.wa - 6, 25, 30), px = Math.max(8.4, K.wa - 23);
      const pk = s => patch(ctx, s > 0 ? CX + px : CX - px - pw, 408, pw, 29, it.c1, { flap: 'point', fh: 10, btn: '#2c1a14', br: 2.4, stitch: st });
      const shine = s => (s < 0 ? sheen([[CX - K.ch - 1, 344, CX - K.ch + 2, 396, 4], [CX - 21, 356, CX - 25, 398, 2.6]], .2) : sheen([[CX + 14, 344, CX + 17, 392, 2.4]], .13)) + ln(`M${X_(s, 6)},${v + 8}V${y0 + 4}`, lineOf(it.c1), 1.1, { opacity: .5, pen: false }) + crease(X_(s, K.ch + 4), 392, X_(s, 16), 402, 5, -s * 2, .1);
      return blouson(env, it, { ease: 7, y0, y1: 469, band: it.c2, v, inside: shine, on: s => epaulette(ctx, K, s, it.c1, { btn: '#2c1a14', from: 12 }) + pk(s) })
        + zip(CX, v + 3, 472, { c: '#cdb27a', tape: '#24140f', pull: '#8a5a34' }) + coatCollar(ctx, K, it.c1, { x: 0, v, tip: 331, t: 1.8, stitch: st, lining: '#7d3a26' }) + studs([[CX - K.neck - 13.4, 326], [CX + K.neck + 13.4, 326]], '#2c1a14', 2);
    } },
  { id: 'trench', name: '经典风衣', c1: '#cfb47f', pat: 'none', pc: '#ffffff', tags: ['classic', 'elegant', 'office', 'autumn'],
    sleeve: { len: .95, ease: 7.4 },
    sleeveOver: (ctx, sl, P, arm, K, G) => { const d = sleeveBand(G.across(-19, 1), G.across(-12.6, 1)), p = G.across(-15.8, 0, 0)(arm.side > 0 ? .3 : .3), b = '#7a5634'; return path(d, shadowFill(.13, { transform: 'translate(.6,1.8)' })) + paint(ctx, d, P.col, { shade: false, sw: 1.9, edge: .8 }) + path(`M${r1(p.x - 3)},${r1(p.y - 4)}h6.4v8h-6.4z`, { fill: 'none', stroke: lineOf(b), 'stroke-width': 3 }) + path(`M${r1(p.x - 3)},${r1(p.y - 4)}h6.4v8h-6.4z`, { fill: 'none', stroke: b, 'stroke-width': 1.5 }); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 600, bY = 418, e = 8, v = 350, lw = clamp(K.sh - 9, 39, 50), st = darken(it.c1, .24);
      const hip = Math.max(K.hi, K.wa) + e + 1.6, bw = lerp(Math.max(K.wa, K.ch - 6) + e + 1, Math.max(K.ch + e, hip - 3), .1) + 1.6;
      const inside = s => (s < 0 ? longFolds([[-31, -43, 7, .08], [-22, -27, 5, .07]], bY, hem, lc) : longFolds([[7, 12, 6, .09], [30, 45, 8, .1]], bY, hem, lc)) + stitch(sideD([[-30, hem + 1.6], [20, hem], [90, hem - 7]], s, false), st, .95, { opacity: .8 }) + (s > 0 ? stitch(`M${CX - 13.6},${v}V${hem + 6}`, st, .95, { opacity: .8 }) : '');
      const flapS = sideD([[K.neck + 8, 294, 1], [K.sh - 1, 308.8, 1], [K.sh - 1.4, 326], [K.ch + 4, 346], [K.ch - 8, 360], [17, 354.6, 1]], -1);
      const gun = path(flapS, shadowFill(.16, { transform: 'translate(1.4,3)' })) + paint(ctx, flapS, it.c1, { shade: false, sw: 2, edge: .7, pat: it.patUrl, extra: stitch(sideD([[K.sh - 5, 311], [K.sh - 5.4, 326], [K.ch, 343], [K.ch - 9.6, 356], [19, 351.4]], -1, false), st, .95, { opacity: .8 }) });
      const body = fronts(env, it, { ease: e, hem, flare: 17, drop: 6, belt: bY, loose: .1, edge: [[-17, hem + 5, 1], [-17.6, 500], [-17, v - 2, 1]], inside, on: s => (s < 0 ? gun : '') + epaulette(ctx, K, s, it.c1, { btn: '#5a4028', from: 14 }) + slant(ctx, s, K.wa - 4, 440, 31, 7.4, 1.16, it.c1, { btn: '#5a4028', br: 2.2, stitch: st }) });
      const bd = bandD([[0, bY - 4], [bw * .6, bY - 5], [bw, bY - 7.4]], [[0, bY + 9.4], [bw * .6, bY + 8.2], [bw + .6, bY + 5]]), lb = '#7a5634';
      // the belt: buckled in the middle, its end pushed through and falling
      const tail = smooth([[CX + 5, bY - 3, 1], [CX + 22, bY - 1], [CX + 30, bY + 12], [CX + 33, bY + 36, 1], [CX + 28, bY + 39.6, 1], [CX + 22, bY + 36.6, 1], [CX + 20, bY + 16], [CX + 5, bY + 9, 1]]);
      const belt = path(bd, shadowFill(.16, { transform: 'translate(1,3.4)' })) + paint(ctx, bd, it.c1, { shade: false, sw: 2.2, edge: .8, noMask: true, extra: stitch(acrossD([[0, bY - 1.6], [bw * .6, bY - 2.6], [bw, bY - 5]]), st, .9, { opacity: .8 }) + stitch(acrossD([[0, bY + 7], [bw * .6, bY + 5.8], [bw, bY + 2.6]]), st, .9, { opacity: .8 }) + path(`M${CX + bw * .7},${bY - 10}h60v24h-64z`, shadowFill(.12)) })
        + both(s => paint(ctx, `M${r1(CX + s * bw * .66 - 2.6)},${bY - 7.6}h5.2v17h-5.2z`, it.c1, { shade: false, sw: 1.7, edge: .8, noMask: true })) + path(tail, shadowFill(.16, { transform: 'translate(1.2,3)' })) + paint(ctx, tail, it.c1, { shade: false, sw: 2, edge: .8, noMask: true, extra: path(`M${CX + 26},${bY}h14v44h-10z`, shadowFill(.1)) })
        + path(`M${CX - 7},${bY - 8}h15q1.6,0 1.6,1.6v18.4q0,1.6 -1.6,1.6h-15q-1.6,0 -1.6,-1.6v-18.4q0,-1.6 1.6,-1.6z`, { fill: 'none', stroke: lineOf(lb), 'stroke-width': 5 }) + path(`M${CX - 7},${bY - 8}h15q1.6,0 1.6,1.6v18.4q0,1.6 -1.6,1.6h-15q-1.6,0 -1.6,-1.6v-18.4q0,-1.6 1.6,-1.6z`, { fill: 'none', stroke: lb, 'stroke-width': 2.8 }) + path(`M${CX - 8},${bY + 2.6}h13`, { stroke: lineOf(lb), 'stroke-width': 2.4, 'stroke-linecap': 'round' });
      return body + btns([362, 390, 450, 478].flatMap(y => [[CX - 11, y], [CX + 14, y]]), '#5a4028', 3.5) + wideLapels(ctx, K, it.c1, { lw, vee: v, x0: -4, stitch: st, pat: it.patUrl }) + belt;
    } },
  { id: 'cardigan', name: '学院开衫', c1: '#7b8f5c', pat: 'none', pc: '#ffffff', tags: ['preppy', 'casual', 'vintage', 'autumn'],
    sleeve: { len: .95, ease: 6, cuff: 'rib' },
    // two stripes round one arm, as on a letterman's
    sleeveDeco: (ctx, sl, P, arm, K, G) => arm.side < 0 ? '' : [34, 43].map(q => path(sleeveBand(G.across(q - P.body, 3), G.across(q + 5.4 - P.body, 3)), { fill: '#f2e8d0' })).join(''),
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), c = shadeOf(it.c1, .08), v = 372, y1 = 476, pw = 24, px = Math.max(10.4, K.wa - 18);
      const pk = s => { const x = s > 0 ? CX + px : CX - px - pw, y = 421; let r = ''; for (let i = 2; i < pw - 1; i += 2.8) r += `M${r1(x + i)},${y}v6.6`; return patch(ctx, x, y, pw, 28, it.c1, { r: 6, pat: it.patUrl }) + path(`M${x},${y}h${pw}v6.6h${-pw}z`, { fill: c, stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + evenLine(r, lc, 1, { opacity: .4 }); };
      const body = blouson(env, it, { ease: 6, y0: 462, y1, v, loose: .5, inside: s => knitMarks(s < 0 ? [[-34, 352], [-22, 398], [-46, 440]] : [[26, 378], [15, 400], [40, 446]], lc) + crease(X_(s, K.ch + 2), 396, X_(s, 17), s > 0 ? 410 : 405, 6, -s * 2, .09), on: pk });
      // the ribbed button band runs round the neck and down the front
      const band = s => { const A = [[n + 1.4, 284.4], [n + 1, 296], [n - 5, 322], [-3.6, 372], [-5.4, 392], [-5.4, 440], [-5.4, y1 + 5]], B = [[n + 9.8, 287.4], [n + 9.4, 300], [n + 3.4, 326], [6.6, 374], [5.8, 394], [5.8, 440], [5.8, y1 + 5]], cor = (q, i, l) => [CX + s * q[0], q[1], i === 0 || i === l - 1 ? 1 : 0];
        const d = smooth([...A.map((q, i) => cor(q, i, 7)), ...B.slice().reverse().map((q, i) => cor(q, i, 7))]); let r = ''; const at = (P, t) => { const k = t * 6, i = Math.min(5, Math.floor(k)); return [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)]; };
        for (let t = .02; t < 1; t += t < .5 ? .032 : .024) { const p = at(A, t), q = at(B, t); r += `M${X_(s, p[0])},${r1(p[1])}L${X_(s, q[0])},${r1(q[1])}`; }
        return path(d, shadowFill(.14, { transform: 'translate(1.2,2)' })) + paint(ctx, d, c, { shade: false, sw: 2.1, noMask: true, edge: .3, extra: evenLine(r, lc, .95, { opacity: .32 }) }); };
      return body + band(-1) + band(1) + footballs(spaced(384, 466, 5, CX + .3), 3.2, '#8a5a34');
    } },
  { id: 'vest', name: '菱格毛衣背心', c1: '#efe6d2', pat: 'argyle', pc: '#355690', tags: ['preppy', 'classic', 'vintage', 'office'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), v = 368, e = 5, y0 = 455, y1 = 469, hw = Math.max(K.hi + e + 2, K.ch + e + 1), rc = shadeOf(it.c1, .07);
      const R = [[0, v, 1], [n + 5, 291, 1], [K.sh - 13, 302.2], [K.sh - 5.6, 306.4, 1], [K.sh - 9.4, 326], [K.ch, 345], [K.ch + e + .8, 360], [K.ch + e, 374], [lerp(K.wa, K.ch, .8) + e + 1, 409], [hw + .4, y0 - 13], [hw + .6, y0 - 3], [hw - 1.8, y0 + 2.4], [hw * .55, y0 + 5.2], [0, y0 + 6.4]].map(([d, y, c]) => [CX + d, y, c]);
      const d = S(R), band = ribHem(ctx, K, it.c1, y0, y1, hw - 1.4, {});
      const arm = s => { const a = [[K.sh - 5.6, 306.4], [K.sh - 9.4, 326], [K.ch, 345], [K.ch + e + .8, 361]], b = [[K.sh - 12.6, 303], [K.sh - 16.4, 325], [K.ch - 7.4, 349], [K.ch - 2, 366]], q = smooth([...a.map(([x, y], i) => [CX + s * x, y, i % 3 === 0]), ...b.slice().reverse().map(([x, y], i) => [CX + s * x, y, i % 3 === 0])]); let r = ''; for (let t = .04; t < 1; t += .07) { const k = t * 3, i = Math.min(2, Math.floor(k)); r += `M${X_(s, lerp(a[i][0], a[i + 1][0], k - i))},${r1(lerp(a[i][1], a[i + 1][1], k - i))}L${X_(s, lerp(b[i][0], b[i + 1][0], k - i))},${r1(lerp(b[i][1], b[i + 1][1], k - i))}`; } return path(q, { fill: rc, stroke: lc, 'stroke-width': 1.3, 'stroke-opacity': .6 }) + evenLine(r, lc, .95, { opacity: .32 }); };
      const cast = env.castOnTop ? dropShadow(d + band.d, env.castOnTop, .16, 1.6, 4) : '';
      return cast + band.s + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, extra: both(arm) + bodyShade(K, y0 + 4, { a: K.ch + e }) + crease(CX - 26, 420, CX + 10, 392, 7, 2, .08) }) + vBand(ctx, K, v, it.c1, it.pat === 'argyle' ? [[.52, it.pc, 2.2]] : []);
    } },
  { id: 'waistcoat', name: '西装马甲', c1: '#5a5f70', pat: 'none', pc: '#8a8fa0', tags: ['classic', 'office', 'vintage', 'elegant'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), v = 364, hw = Math.max(K.wa + 5, K.hi) + 4, gold = '#e0b85a', gl = lineOf(gold);
      const F = [[n + 5.4, 290.8, 1], [K.sh - 15, 302.6, 1], [K.sh - 14, 326], [K.ch - 2, 350], [K.ch + 4, 370], [Math.max(K.wa, K.ch - 6) + 5.4, 410], [hw, 446, 1], [hw * .62, 460], [15, 476, 1], [6, 465], [-3, 458, 1], [-3.4, 400], [-3, v, 1], [n - 4, 322]];
      const front = s => { const d = sideD(F, s), X = q => X_(s, q);
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, extra: (s < 0 ? path(`M${X(K.ch + 6)},340Q${X(K.ch - 8)},384 ${X(K.wa - 7)},410Q${X(K.wa)},414 ${X(K.wa + 12)},404Z`, shadowFill(.08)) : path(`M${X(K.sh)},306L${X(K.sh - 24)},306Q${X(K.ch - 10)},370 ${X(K.wa - 7)},412Q${X(K.wa - 8)},440 ${X(hw - 14)},480H${X(hw + 20)}V306Z`, shadowFill(.13)))
          + ln(`M${X(K.wa * .56)},376Q${X(K.wa * .5)},404 ${X(K.wa * .56)},428`, lc, 1.3, { opacity: .5 }) + crease(X(K.wa + 5), 398, X(9), s > 0 ? 408 : 403, 5, -s * 2, .09) + stitch(sideD([[-.4, v + 3], [n - 1.6, 323], [n + 8, 294]], s, false), lc, .8, { opacity: .35 }) })
          + slant(ctx, s, 11, 424 + (s > 0 ? 1 : 0), Math.min(23, K.wa - 8), 6.4, -.1, it.c1, { pat: it.patUrl }) + slant(ctx, s, Math.max(13, K.ch - 25), 383, 17, 5.4, -.1, it.c1, { pat: it.patUrl, sw: 1.7 }); };
      const cast = env.castOnTop ? dropShadow(sideD(F, 1) + sideD(F, -1), env.castOnTop, .16, 1.6, 4) : '';
      // a watch chain from a buttonhole to the pocket, a little medal hanging from it
      const ch = `M${CX},402C${CX + 5},420 ${CX + 15},424 ${CX + 21},423.4`, chain = path(ch, shadowFill(.0)) + path(ch, { fill: 'none', stroke: gl, 'stroke-width': 3.4, 'stroke-linecap': 'round' }) + path(ch, { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-dasharray': '2.3 1.1' }) + path(`M${CX},402q-1.4,7 .4,12`, { fill: 'none', stroke: gl, 'stroke-width': 3 }) + path(`M${CX},402q-1.4,7 .4,12`, { fill: 'none', stroke: gold, 'stroke-width': 1.6, 'stroke-dasharray': '2 1' }) + circ(CX + .8, 417, 3, { fill: gold, stroke: gl, 'stroke-width': 1.2 });
      return cast + front(-1) + front(1) + btns(spaced(374, 446, 6, CX), '#3a3a44', 2.7) + chain;
    } },
  { id: 'duffle', name: '牛角扣大衣', c1: '#c79a5c', pat: 'none', pc: '#ffffff', tags: ['classic', 'preppy', 'winter', 'cute'],
    sleeve: { len: .95, ease: 8 },
    sleeveOver: (ctx, sl, P, arm, K, G) => { const d = sleeveBand(G.across(-17, .9), G.across(-11, .9)), p = G.across(-14, 0, 0)(.24); return path(d, shadowFill(.12, { transform: 'translate(.6,1.8)' })) + paint(ctx, d, P.col, { shade: false, sw: 1.8, edge: .8 }) + btns([[r1(p.x), r1(p.y)]], '#5a3a26', 2.2); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 548, e = 8.4, side = Math.max(K.hi, K.wa) + e + 1, st = darken(it.c1, .26), pw = 29;
      const yoke = s => { const d = sideD([[s > 0 ? -5 : 0, 300, 1], [K.neck + 5, 290.6, 1], [K.sh - 11, 301.6], [K.sh, 308.8, 1], [K.sh + 1.2, 322], [K.sh - 1, 339, 1], [K.sh * .55, 349], [s > 0 ? -5 : 0, 351, 1]], s); return path(d, shadowFill(.15, { transform: 'translate(.8,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2, edge: .6, pat: it.patUrl, extra: stitch(sideD([[-6, 347.6], [K.sh * .55, 345.6], [K.sh - 3, 336]], s, false), st, .95, { opacity: .8 }) + (s > 0 ? path(`M${CX + K.sh - 9},296h30v60h-34z`, shadowFill(.12)) : '') }); };
      const pk = s => patch(ctx, s > 0 ? CX + side - 3 - pw : CX - side + 3, 462, pw, 35, it.c1, { flap: 'round', fh: 11, r: 5, btn: false, stitch: st, pat: it.patUrl });
      const body = fronts(env, it, { ease: e, hem, flare: 11, loose: .8, drop: 6, edge: [[-5, hem + 5.6, 1], [-5, 300, 1]], inside: s => (s < 0 ? longFolds([[-28, -36, 7, .07]], 424, hem, lc) : longFolds([[25, 32, 8, .08]], 430, hem, lc) + stitch(`M${CX - 1.6},352V${hem + 6}`, st, .95, { opacity: .7 })) + crease(X_(s, K.ch + 4), 392, X_(s, 24), s > 0 ? 410 : 404, 6, -s * 2, .08) + stitch(sideD([[-6, hem + .6], [side * .5, hem - 1.6], [side + 16, hem - 7]], s, false), st, .95, { opacity: .8 }), on: s => yoke(s) + pk(s) });
      // horn toggles: leather tabs, a doubled cord, the toggle lying across the edge
      const tg = y => { const lt = '#6b4328', ll = lineOf(lt), rope = '#efe3c6', rl = lineOf(rope), horn = '#ead9b4', hl = '#6a4a2c';
        const tab = s => paint(ctx, smooth([[CX + s * 15.6 - (s > 0 ? 1.4 : 1.4), y - 5.4, 1], [CX + s * 25 - 1, y - 2.6], [CX + s * 26.4 - 1, y], [CX + s * 25 - 1, y + 2.6], [CX + s * 15.6 - 1.4, y + 5.4, 1]]), lt, { shade: false, sw: 1.6, noMask: true, edge: .7 });
        const cord = `M${CX - 17},${y - 2}Q${CX - 6},${y - 3.6} ${CX + 5},${y - 2.6}M${CX - 17},${y + 2}Q${CX - 6},${y + 3.6} ${CX + 5},${y + 2.6}M${CX + 14},${y}H${CX + 2}`;
        const h = `M${CX - 8},${y - 2.4}Q${CX},${y - 4.6} ${CX + 9},${y - 2.6}Q${CX + 11.4},${y} ${CX + 9},${y + 2.6}Q${CX},${y + 4.4} ${CX - 8},${y + 2.4}Q${CX - 9.6},${y} ${CX - 8},${y - 2.4}Z`;
        return both(tab) + path(cord, { fill: 'none', stroke: rl, 'stroke-width': 3.4, 'stroke-linecap': 'round' }) + path(cord, { fill: 'none', stroke: rope, 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + path(h, shadowFill(.2, { transform: 'translate(.8,2)' })) + path(h, { fill: horn, stroke: hl, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }) + path(`M${CX + 4},${y - 3.2}Q${CX + 11},${y - 2.4} ${CX + 9.6},${y + 1.6}Q${CX + 6},${y + 2.8} ${CX + 3.4},${y + 2.8}Q${CX + 6},${y} ${CX + 4},${y - 3.2}Z`, { fill: '#b98a56', opacity: .7 }) + ln(`M${CX - 1},${y - 3}V${y + 3}`, hl, 1.5, { opacity: .7, pen: false }) + path(`M${CX - 6.4},${y - 1.6}Q${CX - 2},${y - 2.8} ${CX + 3},${y - 2.2}`, { fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .8 }); };
      return { hood: hoodBack(ctx, K, it.c1, { lining: '#a8343c', pat: ctx.pattern('tartan', '#1f3a34', '#a8343c') }), main: body + [368, 402, 436].map(tg).join('') + hoodFront(ctx, K, it.c1) };
    } },
  { id: 'tang', name: '盘扣唐装', c1: '#b8202e', c2: '#f2c75c', pat: 'none', pc: '#d9a63a', tags: ['chinese', 'classic', 'party', 'winter'],
    sleeve: { len: .95, ease: 7, cuff: 'c2' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), gold = it.c2, gl = lineOf(gold), n = K.neck, hem = 480, e = 7, side = Math.max(K.hi, K.wa) + e + 2;
      // woven medallions, tone on tone: four clouds curling round a blossom
      const tuan = (x, y, r) => { let d = disc(x, y, r) + disc(x, y, r * .84); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, X = (k, b) => `${r1(x + Math.cos(a + b) * r * k)},${r1(y + Math.sin(a + b) * r * k)}`; d += `M${X(.72, -.5)}C${X(.86, 0)} ${X(.6, .62)} ${X(.42, .3)}C${X(.36, .02)} ${X(.62, -.02)} ${X(.6, .16)}`; } for (let i = 0; i < 5; i++) { const a = i * 1.2566; d += disc(x + Math.cos(a) * r * .17, y + Math.sin(a) * r * .17, r * .1); } return d; };
      const w = [[-31, 344, 11], [-20, 398, 11.5], [-42, 436, 11], [-14, 458, 10], [30, 366, 11.5], [21, 420, 11], [44, 456, 11], [48, 396, 10], [-46, 384, 9.5]], brocade = it.pat === 'none' ? path(w.map(([x, y, r]) => tuan(CX + x, y, r)).join(''), { fill: 'none', stroke: lighten(it.c1, .24), 'stroke-width': 1.25, opacity: .62 }) : '';
      const pipe = (d, w2 = 2.1) => path(d, { fill: 'none', stroke: gl, 'stroke-width': w2 + 1.6, 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': w2, 'stroke-linejoin': 'round' });
      const body = fronts(env, it, { ease: e, hem, loose: .6, drop: 5, edge: [[0, hem + 5, 1], [0, 298, 1]], inside: s => brocade + crease(X_(s, K.ch + 3), 394, X_(s, 12), s > 0 ? 408 : 402, 6, -s * 2, .1) + pipe(sideD([[0, hem + .6], [side * .5, hem - 1.2], [side + 8, hem - 6.6]], s, false), 1.7) + path(`M${X_(s, side + 5)},${hem - 25}L${X_(s, side - 6)},${hem + 6}H${X_(s, side + 8)}Z`, shadowFill(.16)) + ln(`M${X_(s, side - .4)},${hem - 25}L${X_(s, side - 5.6)},${hem + 4}`, lc, 1.6, { opacity: .8 }) });
      const nk = n + 5.4, cd = bandD([[0, 281.6], [nk * .6, 279.6], [nk - .4, 273, 1]], [[0, 303], [nk * .6, 300.6], [nk + 2, 292.6, 1]]);
      const collar = path(cd, shadowFill(.15, { transform: 'translate(1,2.6)' })) + paint(ctx, cd, it.c1, { shade: false, sw: 2.4, noMask: true, edge: .3, extra: path(`M${CX - 50},270H${CX + 50}V287Q${CX},296 ${CX - 50},287Z`, shadowFill(.13)) }) + pipe(acrossD([[0, 302.4], [nk * .6, 300], [nk + 1.8, 292.2]]), 1.8);
      // a frog: cord doubled back on itself, a clover of loops at either end, a knot in the middle
      const frog = y => { const arm = s => `M${X_(s, 2.6)},${y - 1.5}H${X_(s, 11)}M${X_(s, 2.6)},${y + 1.5}H${X_(s, 11)}M${X_(s, 11)},${y - 1.5}c${s * .6},-4.6 ${s * 6},-4.6 ${s * 5.6},-.6c${s * 5.4},-1.2 ${s * 5.4},5.4 0,4.2c${s * .4},4 ${s * -5},4 ${s * -5.6},-.6`; const d = arm(-1) + arm(1);
        return path(d, { fill: 'none', stroke: gl, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + circ(CX, y, 3.5, { fill: gold, stroke: gl, 'stroke-width': 1.4 }) + path(`M${CX - 2.2},${y - .6}Q${CX},${y - 3} ${CX + 2.2},${y - .4}M${CX - 1.6},${y + 1.6}Q${CX},${y} ${CX + 2},${y + 1.4}`, { fill: 'none', stroke: gl, 'stroke-width': .8 }); };
      return body + pipe(`M${CX},302V${hem + 4}`, 1.8) + collar + [318, 348, 378, 408, 438].map(frog).join('');
    } },
  { id: 'puffer', name: '面包羽绒服', c1: '#ffd36e', pat: 'none', pc: '#ffffff', tags: ['winter', 'street', 'cute', 'sporty'],
    sleeve: { len: .95, ease: 10, cuff: 'rib' },
    // the sleeve is quilted too: one plump ring after another, the upper ones lying over the lower. On a bent arm the
    // rings would cut through each other at the elbow: there only their seams are drawn, fanning out from the crook
    sleeveOver: (ctx, sl, P, arm, K, G) => { const lc = lineOf(P.col), th = armBend(arm).theta; let s = '';
      if (th > 2.5) { const n = 5, h = (P.body - 9) / n; for (let i = n - 1; i >= 0; i--) { const a = -P.body + 9 + i * h, b = a + h + (i < n - 1 ? 1.6 : 0); s += paint(ctx, sleeveBand(G.across(a, i ? 1 : -.6, 2.4), G.across(Math.min(b, -.2), 1, 2.4)), P.col, { sw: 2.2, edge: .5, shade: 'lr', extra: path(sleeveBand(G.across(b - h * .34, 3, 2.4), G.across(b + 3, 3, 2.4)), shadowFill(.1)) }); } return s; }
      const I = foreEdge({ P, G }), Q = I[crookOf(I, arm.dir)], w = P.sw(.5), free = K.L1 - w / Math.tan(th / 2), at = (q, k) => G.across(q - P.body, .6)(k), clip = ctx.clip(G.d);
      const seams = [[free * .44, 0], [free * .9, 0], [K.L1 - 4, 1], [K.L1 + 17, 1]].map(([q, fan]) => { const o = at(q, 0), p = fan ? Q : at(q, 1), dx = o.x - p.x, dy = o.y - p.y, l = Math.hypot(dx, dy) || 1, b = fan ? 2 : 4.4, dn = arm.side > 0 ? 1 : -1; return { o, p, l, n: { x: -dy / l * dn, y: dx / l * dn }, m: { x: (o.x + p.x) / 2 - dy / l * b * dn, y: (o.y + p.y) / 2 + dx / l * b * dn }, fan }; });
      const d = (q, k = 0) => `M${r1(q.p.x + q.n.x * k)},${r1(q.p.y + q.n.y * k)}Q${r1(q.m.x + q.n.x * k)},${r1(q.m.y + q.n.y * k)} ${r1(q.o.x + q.n.x * k)},${r1(q.o.y + q.n.y * k)}`;
      let sh = '';   // (the shade is multiplied over the sleeve, so it stays out of the clipped group)
      for (const q of seams) { const tk = [.34, .56, .78].map(k => { const x = lerp(q.p.x, q.o.x, k) + q.n.x * 3, y = lerp(q.p.y, q.o.y, k) + q.n.y * 3; return `M${r1(x)},${r1(y)}l${r1(-q.n.x * 5)},${r1(-q.n.y * 5)}`; }).join('');
        sh += path(q.fan ? `${d(q)}L${r1(q.o.x - q.n.x * 9)},${r1(q.o.y - q.n.y * 9)}Q${r1(q.m.x - q.n.x * 5)},${r1(q.m.y - q.n.y * 5)} ${r1(q.p.x)},${r1(q.p.y)}Z` : `${d(q)}L${d(q, -7).slice(1).replace(/^([^Q]*)Q(\S+) (.*)$/, '$3Q$2 $1')}Z`, shadowFill(.12, { 'clip-path': clip }));
        s += (q.fan ? ln(d(q), lc, 1.9, { pen: true }) : evenLine(d(q), lc, 2.1)) + evenLine(d(q, 1.6), litOf(P.col), .95, { opacity: .7 }) + ln(tk, lc, 1.2, { opacity: .42 }); }
      return sh + g(s, { 'clip-path': clip }); },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), e = 11, n = K.neck, hip = Math.max(K.hi, K.wa) + e + 2; K.pitX = K.ch + e + .6;
      const side = y => { const P = [[312, K.sh + 2], [330, K.sh + 1], [350, K.ch + e + 1], [380, K.ch + e], [410, lerp(Math.max(K.wa, K.ch - 6) + e + 1, hip - 2, .55)], [446, hip], [482, hip - 1]]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return lerp(P[i - 1][1], P[i][1], clamp((y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1)); return hip; };
      const ys = [330, 357, 384, 411, 438, 465, 484];
      const row = (s, i) => { const a = i ? ys[i - 1] : 298, b = ys[i], m = (a + b) / 2, h = b - a, last = i === ys.length - 1;
        const top = i ? [[.4, a + 2.4, 1], [side(a) * .5, a + 1.4], [side(a) - 1.6, a - 1.6]] : [[.4, 300, 1], [n + 5, 290.6, 1], [K.sh - 11, 301], [K.sh, 308.4, 1], [K.sh + 2, 314]];
        const d = sideD([...top, [side(m) + (i ? 2.8 : 1), m], [side(b) - 1, b - 2.2], [side(b) * .5, b + 3], [.4, b + (last ? 3.4 : 4), 1]], s), X = q => X_(s, q);
        // puckers along the seams, a shine on the crown of each roll and shade under it
        let pk = ''; for (const [k, l] of [[.22, 5], [.42, 7], [.63, 5], [.84, 6]]) pk += `M${X(side(a) * k)},${r1(a + 2)}q${s * 1.4},${l * .5} ${s * .4},${l}M${X(side(b) * (k + .06))},${r1(b + 2.4)}q${-s},${-l * .4} ${s * .4},${-l * .9}`;
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.3, edge: .35, extra: path(sideD([[-2, b - h * .22], [side(b) * .5, b - h * .3], [side(b) + 9, b - h * .5], [side(b) + 9, b + 9], [-2, b + 9]], s), shadowFill(.12)) + (s > 0 ? path(`M${CX + side(m) - 11},${a - 12}h40v${h + 24}h-44z`, shadowFill(.11)) : '')
          + path(sideD([[side(m) * .2, a + h * .36, 1], [side(m) * .45, a + h * .22], [side(m) * .72, a + h * .2, 1], [side(m) * .45, a + h * .36]], s), { fill: '#fff', opacity: s < 0 ? .5 : .32 }) + ln(pk, lc, 1.25, { opacity: .42 }) }); };
      const rows = s => ys.map((_, i) => row(s, ys.length - 1 - i)).join('');
      const w = n + 12, ring = (y0, y1, a, b) => { const d = bandD([[0, y0 + 8], [a * .55, y0 + 6], [a, y0]], [[0, y1 + 9.4], [b * .55, y1 + 7], [b + 1.4, y1 - 1], [b + 2, (y0 + y1) / 2]]); return path(d, shadowFill(.14, { transform: 'translate(1,2.6)' })) + paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.4, edge: .4, noMask: true, extra: path(bandD([[0, y1 + 3], [b, y1 - 6]], [[0, y1 + 16], [b + 6, y1 + 12]]), shadowFill(.12)) + ln(gathersD([-.7, -.4, -.1, .24, .52, .8], a, y0 + 1, 6), lc, 1.2, { opacity: .4 }) }); };
      const cast = env.castOnTop ? dropShadow(`M${CX - hip},330H${CX + hip}V482Q${CX},490 ${CX - hip},482Z`, env.castOnTop, .16, 1.8, 4.2) : '';
      return cast + rows(-1) + rows(1) + zip(CX, 306, 486, { c: '#f4ecd6', tape: lc, pull: '#e2574c' }) + ring(281, 300, w - .6, w + 1) + ring(266, 283, w - 3, w);
    } },
  { id: 'capelet', coversArms: true, name: '魔法披肩', c1: '#6f52c9', c2: '#ffd166', pat: 'star', pc: '#ffe9a8', tags: ['fantasy', 'elegant', 'winter', 'party'],
    draw: (env, it) => {
      const { K, ctx } = env, n = K.neck, lc = lineOf(it.c1), gl = lineOf(it.c2), w = K.sh + 42 + (K.arm - 13) * 3;
      // the hem waves where the cloth folds
      const H = [[w, 392], [w - 7, 399], [w - 17, 401], [w - 26, 395], [w - 38, 399], [w - 50, 405], [w - 61, 399.6], [24, 401], [10, 397]], up = (q, k) => q.map(([d, y]) => [d - (d > w - 9 ? k * .5 : 0), y - k]);
      const half = s => { const d = sideD([[1, 303, 1], [n + 2, 293], [n + 7, 290.4], [K.sh - 4, 302], [K.sh + 15, 319.6], [w - 8, 356], [w, 392, 1], ...H.slice(1, -1), [10, 397, 1], [6, 352]], s), X = q => X_(s, q);
        const stars = it.pat === 'star' ? path([[-14, 330, 4.6], [-34, 318, 3.2], [-31, 352, 5.6], [-52, 336, 4.2], [-55, 368, 5], [-74, 360, 3.6], [-18, 372, 4], [-41, 385, 3.4], [-70, 384, 3], [-62, 352, 2.2], [-24, 344, 2], [-44, 362, 2]].map(([x, y, r]) => starD(X(-x * (w / 91)), y + (s > 0 ? (x * 3) % 7 : 0), r, .44)).join(''), { fill: it.pc }) + path([[-22, 322], [-44, 346], [-64, 372], [-28, 386], [-12, 352], [-79, 374]].map(([x, y]) => disc(X(-x * (w / 91)), y, 1)).join(''), { fill: it.pc, opacity: .8 }) : '';
        const folds = [[K.neck + 13, 300, w - 26, 394], [K.neck + 9, 304, w - 61, 398], [K.sh - 1, 308, w - 9, 380]].map(([a, y0, b, y1], i) => path(`M${X(a)},${y0}Q${X(lerp(a, b, .62))},${r1(lerp(y0, y1, .4))} ${X(b)},${y1 + 8}L${X(b + (s > 0 ? 11 : -9))},${y1 + 10}Q${X(lerp(a, b, .7) + (s > 0 ? 4 : -3))},${r1(lerp(y0, y1, .5))} ${X(a)},${y0}Z`, shadowFill(s > 0 ? .11 : .08)) + ln(`M${X(a)},${y0 + 8}Q${X(lerp(a, b, .62))},${r1(lerp(y0, y1, .4))} ${X(b)},${y1}`, lc, 1.5, { opacity: .5 })).join('');
        return paint(ctx, d, it.c1, { pat: it.pat === 'star' ? null : it.patUrl, shade: false, sw: 2.6, edge: .2, extra: stars + folds + (s > 0 ? path(`M${X(w - 24)},306L${X(w - 12)},410h40V306Z`, shadowFill(.11)) : '') + path(sideD(up(H, 4.4), s, false), { fill: 'none', stroke: gl, 'stroke-width': 4.4, opacity: .7 }) + path(sideD(up(H, 4.4), s, false), { fill: 'none', stroke: it.c2, 'stroke-width': 2.8 }) }); };
      const cast = env.castOnTop ? dropShadow(sideD([[0, 300, 1], [w - 8, 356], [w, 392, 1], [40, 404], [10, 397, 1]], 1) + sideD([[0, 300, 1], [w - 8, 356], [w, 392, 1], [40, 404], [10, 397, 1]], -1), env.castOnTop, .17, 1.8, 5) : '';
      const wing = s => { const d = sideD([[.6, 305, 1], [9, 296], [n + 1, 288], [n + 2.6, 283.6, 1], [n + 11, 287], [n + 20, 298, 1], [n + 11, 313], [12, 316], [1, 308, 1]], s); return path(d, shadowFill(.17, { transform: 'translate(1.4,3)' })) + paint(ctx, d, it.c1, { shade: false, sw: 2.3, edge: .3, noMask: true, extra: path(d, { fill: 'none', stroke: it.c2, 'stroke-width': 7.4 }) + path(d, { fill: 'none', stroke: gl, 'stroke-width': 4.6, opacity: .0 }) }); };
      return cast + both(half) + both(wing) + circ(CX + .6, 308.4, 8.4, { fill: gl }) + circ(CX, 307, 7.8, { fill: it.c2, stroke: gl, 'stroke-width': 1.9 }) + path(starD(CX, 307, 5.6, .46), { fill: '#fffbe8', stroke: gl, 'stroke-width': 1, 'stroke-linejoin': 'round' }) + path(`M${CX - 5.4},${304.4}A6,6 0 0 1 ${CX - 1.6},301.4`, { fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
    } },
  { id: 'waxed', name: '油蜡猎装夹克', c1: '#4f5a3c', c2: '#6b4a2e', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'classic', 'autumn'],
    sleeve: { len: .95, ease: 7.4, fold: 9 }, sleeveDeco: sleeveSheen(.15),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 494, e = 7.8, v = 320, side = Math.max(K.hi, K.wa) + e + 1, st = lighten(it.c1, .24), pw = 28, brass = '#d7b25c';
      const inside = s => stitch(sideD([[-9, hem - .6], [side * .5, hem - 2.6], [side + 10, hem - 8]], s, false), st, .95) + (s > 0 ? stitch(`M${CX - 3.4},${v + 2}V${hem + 6}M${CX + 7.4},${v}V${hem + 6}`, st, .95) + ln(`M${CX + 9.4},${v}V${hem + 6}`, lc, 1.1, { opacity: .5, pen: false }) + sheen([[CX + 18, 344, CX + 21, 398, 3], [CX + 26, 418, CX + 24, 440, 2]], .1) : sheen([[CX - K.ch, 340, CX - K.ch + 4, 398, 4.4], [CX - 23, 352, CX - 27, 404, 2.8]], .17)) + crease(X_(s, K.ch + 4), 394, X_(s, 16), s > 0 ? 410 : 404, 6, -s * 2, .1);
      const pk = s => slant(ctx, s, K.wa - 9, 392, 26, 6, 1.24, it.c1, { stitch: st }) + patch(ctx, s > 0 ? CX + side - 1.6 - pw : CX - side + 1.6, 438, pw, 35, it.c1, { flap: 'round', fh: 11.4, btn: false, stitch: st }) + studs([[r1(CX + s * (side - 1.6 - pw / 2)), 445.6]], brass, 2.3);
      const tartan = ctx.pattern('tartan', '#2d3a2a', '#b99a52');
      return fronts(env, it, { ease: e, hem, flare: 2, loose: .6, drop: 5.6, edge: [[-7, hem + 5.4, 1], [-7, v + 4, 1], [-1, v - 1, 1]], left: { edge: [[2, hem + 5.4, 1], [0, v, 1]] }, inside, on: pk })
        + ['#b99a52', tartan].map(f => path(both(s => sideD([[0, v + 4, 1], [6, v - 10], [K.neck + 1, 294], [K.neck + 5, 288, 1], [K.neck + 12, 290], [8, v + 2]], s)), { fill: f })).join('')
        + coatCollar(ctx, K, it.c2, { x: 4.6, v: v + 2, tip: 332, t: 1.8, cord: true, lining: '#b99a52' }) + studs(spaced(338, 464, 5, CX + 1.6), brass, 2.7);
    } },
  { id: 'harrington', name: '哈灵顿夹克', c1: '#d9c8a0', c2: '#b8233a', pat: 'none', pc: '#ffffff', tags: ['classic', 'preppy', 'vintage', 'casual'],
    sleeve: { len: .95, ease: 6.6, cuff: 'rib' },
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), n = K.neck, v = 330, st = darken(it.c1, .26), tartan = ctx.pattern('tartan', '#1f2f4a', it.c2);
      const body = blouson(env, it, { ease: 6.6, y0: 453, y1: 468, v, loose: .55, inside: s => crease(X_(s, K.ch + 3), 390, X_(s, 14), s > 0 ? 404 : 398, 6, -s * 2, .1) + stitch(`M${X_(s, 5)},${v + 6}V462`, st, .95, { opacity: .8 }), on: s => slant(ctx, s, Math.max(10, K.wa - 21), 400, 28, 9.4, .7, it.c1, { btn: '#4a3826', br: 2.3, stitch: st }) });
      // the stand-up collar left open: its tartan lining turned out beside the neck
      const L = [[.4, v, 1], [8, v - 19], [n - 3, 298], [n - .6, 280, 1], [n + 5, 281.6], [n + 8.6, 295], [n + 1, 312], [7, v - 2]], C = [[7, v - 2, 1], [n + 1, 312], [n + 8.4, 295], [n + 4.6, 281.4, 1], [n + 12, 284.4], [n + 15.6, 297], [n + 9.6, 313], [15, v + 1.4, 1]];
      const wing = s => { const a = sideD(L, s), b = sideD(C, s); return path(b, shadowFill(.17, { transform: 'translate(1.4,3)' })) + path(a, { fill: it.c2 }) + path(a, { fill: tartan }) + path(a, { fill: 'none', stroke: lineOf(it.c2), 'stroke-width': 1.9, 'stroke-linejoin': 'round' }) + paint(ctx, b, it.c1, { shade: false, sw: 2.3, edge: .8, noMask: true, pat: it.patUrl, extra: stitch(sideD([[n + 11.6, 287], [n + 12.8, 297], [n + 7.6, 311], [15, v - 2]], s, false), st, .95, { opacity: .8 }) }); };
      return body + zip(CX, v + 2, 472, { c: '#cdb27a', tape: '#5a4a30' }) + both(wing) + btns([[CX + n + 8.6, 307.6], [CX + n + 11.6, 298.4]], '#4a3826', 2.1);
    } },
  { id: 'peacoat', name: '海军双排扣呢大衣', c1: '#1f2a44', pat: 'none', pc: '#ffffff', tags: ['classic', 'winter', 'preppy', 'cool'],
    sleeve: { len: .95, ease: 7.6 }, sleeveDeco: cuffButtons(1, '#2b2b35', 2.8),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 520, v = 354, lw = clamp(K.sh - 5, 43, 54), c = '#30303c';
      const body = fronts(env, it, { ease: 8, hem, flare: 6, loose: .5, drop: 5.6, edge: [[-20, hem + 4.8, 1], [-20.6, 440], [-20, v - 4, 1]], inside: s => crease(X_(s, K.ch + 5), 392, X_(s, 24), s > 0 ? 412 : 404, 7, -s * 3, .1) + (s < 0 ? longFolds([[-34, -40, 7, .08]], 440, hem, lc) : longFolds([[33, 40, 8, .09]], 446, hem, lc) + ln(`M${CX - 14},${v}Q${CX - 14.6},440 ${CX - 14},${hem + 6}`, lc, 1.1, { opacity: .45, pen: false })), on: s => slant(ctx, s, K.wa + 2, 420, 33, 6.6, 1.42, it.c1, {}) });
      const at = [374, 406, 438].flatMap(y => [[CX - 12, y], [CX + 16, y]]);
      return body + btns(at, c, 5, { holes: false }) + evenLine(at.map(([x, y]) => `M${x},${y - 2.4}V${y + 2.4}M${x - 1.3},${y - 1.2}H${x + 1.3}M${x - 2.4},${y + .6}Q${x - 1.8},${y + 2.6} ${x},${y + 2.6}Q${x + 1.8},${y + 2.6} ${x + 2.4},${y + .6}`).join(''), '#a9aec0', .9) + wideLapels(ctx, K, it.c1, { lw, vee: v, x0: -5, pat: it.patUrl, gorge: 314 });
    } },
  { id: 'coach', name: '教练夹克', c1: '#2b2f3a', pat: 'none', pc: '#ffffff', tags: ['street', 'sporty', 'cool', 'casual'],
    sleeve: { len: .95, ease: 7.4, cuff: 'band' }, sleeveDeco: sleeveSheen(.13),
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), hem = 472, e = 7.8, v = 316, side = Math.max(K.hi, K.wa) + e + 1, st = lighten(it.c1, .26), ink = '#eceaf0';
      const inside = s => ln(sideD([[-8, hem - 3.4], [side * .5, hem - 5.4], [side + 8, hem - 11]], s, false), st, 1.2, { opacity: .7, pen: false }) + (s > 0 ? stitch(`M${CX + 6.4},${v}V${hem + 6}`, st, .95) + sheen([[CX + 20, 392, CX + 24, 446, 3]], .09) : sheen([[CX - K.ch, 340, CX - K.ch + 3, 396, 4], [CX - 21, 380, CX - 27, 440, 3]], .15)) + crease(X_(s, K.ch + 4), 396, X_(s, 14), s > 0 ? 410 : 404, 6, -s * 2, .1) + gathers([[s * side * .4, .8, -s], [s * side * .64, 1, -s * 1.4], [s * side * .86, .8, -s * 2]], hem - 6, 9, st, .35);
      const cord = s => { const x = CX + s * (side - 12), d = `M${r1(x)},${hem - 3}q${s * -3},9 ${s * 1},16M${r1(x)},${hem - 3}q${s * 5},8 ${s * 6},14`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 3.6, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: ink, 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + path(`M${r1(x - 3)},${hem - 8}h6.4q1.4,0 1.4,1.4v5q0,1.4 -1.4,1.4h-6.4q-1.4,0 -1.4,-1.4v-5q0,-1.4 1.4,-1.4z`, { fill: '#c9ccd6', stroke: lineOf('#c9ccd6'), 'stroke-width': 1.3 }); };
      const px = CX + (K.ch + 8) / 2 + 3, print = circ(px, 356, 9, { fill: 'none', stroke: ink, 'stroke-width': 1.7 }) + pawMark(px, 356.6, 3.5, ink);
      return fronts(env, it, { ease: e, hem, loose: .75, drop: 5.6, edge: [[-5, hem + 5.4, 1], [-5, v + 3, 1], [0, v - 1, 1]], left: { edge: [[2, hem + 5.4, 1], [0, v, 1]] }, inside }) + both(cord) + print + coatCollar(ctx, K, it.c1, { x: 2.6, v: v + 1, tip: 329, t: .6, stitch: st }) + studs(spaced(334, 456, 5, CX + .6), '#d8dce4', 2.6);
    } },
);
/* the breast pocket of a tailored jacket with a folded square in it, tucked under the edge of the lapel */
function breastPocket(ctx, it, m, sq) {
  const y = 357, x1 = m.sideAt(y + 4) - 4.4, x0 = m.lw * .55;
  return path(`M${CX + x0},${y + 1}L${CX + x1},${y - 1.4}L${CX + x1 + .6},${y + 5}L${CX + x0 + .4},${y + 7.4}Z`, shadowFill(.18, { transform: 'translate(1,2.2)' }))
    + paint(ctx, smooth([[CX + x1 - 13.5, y + 3, 1], [CX + x1 - 11.4, y - 6.4], [CX + x1 - 7.6, y - 10.4, 1], [CX + x1 - 4.8, y - 7], [CX + x1 - 2, y - 9, 1], [CX + x1 - .8, y + 2, 1]]), sq, { sw: 1.7, noMask: true, shade: false, extra: path(`M${CX + x1 - 4.8},${y - 7}L${CX + x1 - 6.4},${y + 3}L${CX + x1},${y + 3}L${CX + x1},${y - 10}Z`, shadowFill(.1)) })
    + paint(ctx, `M${CX + x0},${y}L${CX + x1},${y - 2.4}L${CX + x1 + .6},${y + 4}L${CX + x0 + .4},${y + 6.4}Z`, it.c1, { pat: it.patUrl, sw: 1.9, edge: .9, noMask: true, shade: false });
}
/* gathers along a curved edge of half width a: the path data only */
const gathersD = (ks, a, y, h) => ks.map(k => `M${r1(CX + k * a)},${r1(y + 6 * (1 - k * k))}q${r1(k)},${r1(h * .5)} ${r1(k * .4)},${h}`).join('');

/* ---- wear_feet.js ---- */
/* ===== wear_feet.js — socks & shoes =====
   Front view, light from the upper left (same as the cel shadows on clothes): every shoe gets its shadow on the
   right and its highlight on the upper left of the toe — the same side on both feet, never mirrored. */

/* ---------- socks ---------- */
/* scale an absolute path (as smooth() writes it) about a point; patterns stay in register with the leg */
function scalePath(d, cx, cy, k) {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${r1(cx + (x - cx) * k)},${r1(cy + (y - cy) * k)}`);
}
/* the foot of a sock is the paw itself, a little bigger, so the bare paw never peeks out around it */
function sockFoot(K, sd) {
  const f = toonFoot(K, sd), cx = CX + sd * (K.ac + 1);
  return { d: scalePath(f.d, cx, 680, 1.05), toes: scalePath(f.toes, cx, 680, 1.05) };
}
const isShod = st => !!(st.wear && st.wear.shoes);
/* the shade down the side of a leg away from the light: it follows the leg and, on a bare or stockinged foot, runs on
   round the ankle and the paw */
function legSide(K, sd, y0, y1, o = {}) {
  const add = o.add ?? 0, w = o.w ?? 7, right = y => { const e = legEdgeAt(K, y, add); return sd > 0 ? CX + e.o : CX - e.i; }, L = [], R = [];
  for (let y = y0; y <= y1; y += 14) { const k = clamp((y - y0) / 60, .55, 1); L.push([right(y) - w * k * (1 + .16 * Math.sin((y - y0) / 23)), y]); R.push([right(y) + 5, y]); }
  if (o.foot) { const x = CX + sd * (K.ac + 1), f = K.aw; L.push([x + f * .52, 664], [x + f * .74, 682], [x + f * .62, 698], [x + f * .2, 714]); R.push([x + f + 24, 660], [x + f + 34, 690], [x + f + 20, 720]); }
  return smooth([...L.map((p, i) => i ? p : [...p, 1]), ...R.reverse()]);
}
function sockShape(env, it, y0, o = {}) {
  const { K, ctx, st } = env, shod = isShod(st), col = it.c1, lc = lineOf(col), add = o.add ?? 1.5, ribH = o.ribH || 9;
  let s = '';
  for (const sd of [-1, 1]) {
    const X = dx => CX + sd * dx, y1 = shod ? 682 : 672, e0 = legEdgeAt(K, y0, add), m0 = (e0.i + e0.o) / 2, bow = 2.2;
    // the top edge goes round the leg
    const ys = []; for (let y = y0 + 12; y < y1; y += 14) ys.push(y); ys.push(y1);
    const bd = smooth([[X(e0.i), y0, 1], [X(m0), y0 + bow], [X(e0.o), y0, 1], ...ys.map(y => [X(legEdgeAt(K, y, add).o), y, y === y1 ? 1 : 0]), ...ys.slice().reverse().map(y => [X(legEdgeAt(K, y, add).i), y, y === y1 ? 1 : 0])]), sid = ctx.shape(bd);
    const F = shod ? null : sockFoot(K, sd), fid = F ? ctx.shape(F.d) : null;
    const ring = (y, h, c, op) => path(smooth([[X(e0.i - 4), y - .6, 1], [X(m0), y + bow], [X(e0.o + 4), y - .6, 1], [X(e0.o + 4), y + h - .6, 1], [X(m0), y + h + bow], [X(e0.i - 4), y + h - .6, 1]]), { fill: c, opacity: op });
    let ex = o.inner ? o.inner(sd) : '';
    if (o.rib !== false) { let r = ''; for (let k = .07; k < 1; k += .105) { const x = X(lerp(e0.i, e0.o, k)), q = 1 - (2 * k - 1) * (2 * k - 1); r += `M${r1(x)},${r1(y0 + bow * q + 1)}V${r1(y0 + ribH + bow * q)}`; }
      ex += ring(y0, ribH, shadeOf(col, .07)) + (o.stripes ? '' : evenLine(r, lc, 1, { opacity: .38 })) + path(smooth([[X(e0.i - 4), y0 + ribH, 1], [X(m0), y0 + ribH + bow + .6], [X(e0.o + 4), y0 + ribH, 1]], false), { fill: 'none', stroke: lc, 'stroke-width': 1.2, opacity: .5 }); if (o.stripes) ex += o.stripes.map(([dy, c, h]) => ring(y0 + dy, h || 4, c)).join('') + evenLine(r, lc, 1, { opacity: .3 }); }
    // the long ribs of the knit, the wrinkles where it bends at the ankle
    if (o.knit !== false) { const at = (k, y) => { const e = legEdgeAt(K, y, add); return X(lerp(e.i, e.o, k)); }; let r = ''; for (const k of [.24, .5, .76]) r += `M${r1(at(k, y0 + ribH + 3))},${y0 + ribH + 4}L${r1(at(k, 640))},${Math.max(y0 + ribH + 6, 640)}L${r1(at(k, 664))},664`; if (y0 < 630) ex += evenLine(r, lc, 1, { opacity: .16 }); }
    if (o.wrinkle !== false && y0 < 652) { const e = legEdgeAt(K, 658, add); ex += ln(`M${X(e.i - 1)},653Q${X(e.i + 6)},658 ${X(e.i + 12)},657M${X(e.o + 1)},660Q${X(e.o - 7)},665 ${X(e.o - 14)},663M${X(e.i)},664Q${X(e.i + 4)},667 ${X(e.i + 8)},667`, lc, 1.25, { opacity: .42 }); }
    ex += path(legSide(K, sd, y0 - 3, y1 + 6, { add, foot: !!F }), shadowFill(.12)) + path(smooth([[X(e0.i - 4), y0 - 6, 1], [X(e0.o + 4), y0 - 6, 1], [X(e0.o + 4), y0 + 1.4, 1], [X(m0), y0 + bow + 1.8], [X(e0.i - 4), y0 + 1.4, 1]]), { fill: litOf(col), opacity: toHsl(col)[2] > .93 ? 0 : .6 });
    const fill = id => use(id, { fill: F ? col : softFill(ctx, col) }) + (it.patUrl ? use(id, { fill: it.patUrl }) : '');
    // it grips the leg a little: the fur is in shade along its edge
    s += path(smooth([[X(e0.i + .6), y0 - 4, 1], [X(m0), y0 - 2.4], [X(e0.o - .6), y0 - 4, 1], [X(e0.o - .6), y0 + 1, 1], [X(e0.i + .6), y0 + 1, 1]]), shadowFill(.13));
    if (F) {
      // over a bare paw the sock is one silhouette: both outlines under both fills, the cuff part in front of the foot
      s += use(sid, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' }) + use(fid, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' })
        + g(fill(fid) + fill(sid) + ex, { 'clip-path': ctx.clipAll([bd, F.d]) })
        + ln(F.toes, lc, 1.7, { opacity: .5 }) + path(smooth([[X(e0.i - .8), y0 - .6], [X(m0), y0 + bow - .6], [X(e0.o + .8), y0 - .6]], false), { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linecap': 'round' });
    } else s += g(fill(sid) + ex, { 'clip-path': ctx.clipUse(sid) }) + use(sid, { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
  }
  return s;
}
/* argyle, laid out on each leg: one column of diamonds down the middle, halves at the sides, fine lines crossing them */
function argyle(env, it, y0) {
  if (it.pat !== 'argyle') return sockShape(env, it, y0);
  const { K } = env, plain = Object.assign({}, it, { patUrl: null }), line = lighten(it.c1, .72);
  const inner = sd => { const e = legEdgeAt(K, 640), m = CX + sd * (e.i + e.o) / 2, w = (e.o - e.i) * .42, h = w * 1.36; let s = '', l = '';
    for (let y = y0 + 9 + h; y < 706; y += h * 2) { for (const dx of [0, -2 * w, 2 * w]) s += `M${r1(m + dx)},${r1(y - h)}L${r1(m + dx + w)},${r1(y)}L${r1(m + dx)},${r1(y + h)}L${r1(m + dx - w)},${r1(y)}Z`; }
    for (let y = y0 + 9 - h; y < 712; y += h * 2) for (const dx of [-w, w]) l += `M${r1(m + dx - w)},${r1(y)}L${r1(m + dx + w)},${r1(y + 2 * h)}M${r1(m + dx + w)},${r1(y)}L${r1(m + dx - w)},${r1(y + 2 * h)}`;
    return path(s, { fill: it.pc }) + ln(l, line, .95, { opacity: .9, pen: false }); };
  return sockShape(env, plain, y0, { inner, knit: false });
}
ITEMS.socks.push(
  { id: 'ankle', name: '短袜', c1: '#ffffff', pat: 'none', pc: '#ff8fab', tags: ['casual', 'sporty', 'cute', 'summer'], draw: (env, it) => sockShape(env, it, 638, { ribH: 8 }) },
  { id: 'crew', name: '中筒袜', c1: '#f4efe6', pat: 'none', pc: '#ffffff', tags: ['casual', 'preppy', 'workwear'], draw: (env, it) => sockShape(env, it, 612, { ribH: 12 }) },
  { id: 'argyle', name: '菱格袜', c1: '#2f3d66', pat: 'argyle', pc: '#c9374b', tags: ['preppy', 'classic', 'vintage'], draw: (env, it) => argyle(env, it, 610) },
  { id: 'tube', name: '运动长筒袜', c1: '#ffffff', c2: '#c9374b', pat: 'none', pc: '#ffffff', tags: ['sporty', 'vintage', 'street'],
    draw: (env, it) => sockShape(env, it, 566, { ribH: 27, stripes: [[6, it.c2, 4.4], [14, '#23396b', 4.4]] }) },
  { id: 'knee', name: '及膝袜', c1: '#2b2733', pat: 'none', pc: '#ffffff', tags: ['preppy', 'cute', 'sweet', 'classic'], draw: (env, it) => sockShape(env, it, 564, { ribH: 10 }) },
  { id: 'thigh', name: '过膝袜', c1: '#f7f2fb', pat: 'none', pc: '#ff8fab', tags: ['cute', 'sweet', 'fantasy'],
    draw: (env, it) => {
      const { K, ctx } = env, e = legEdgeAt(K, 512, 1.5), lc = lineOf(it.c1);
      // a frill of lace round the top, a ribbon threaded through it
      const top = both(s => laceRow(k => [X_(s, lerp(e.i, e.o, (k + 1) / 2)), 509 + 2 * (1 - k * k)], 8, 3.4, '#fffdfb', lc)), band = both(s => path(smooth([[X_(s, e.i - .4), 514.6], [X_(s, (e.i + e.o) / 2), 516.8], [X_(s, e.o + .4), 514.6]], false), { fill: 'none', stroke: lineOf('#ff7a9c'), 'stroke-width': 5 }) + path(smooth([[X_(s, e.i - .4), 514.6], [X_(s, (e.i + e.o) / 2), 516.8], [X_(s, e.o + .4), 514.6]], false), { fill: 'none', stroke: '#ff7a9c', 'stroke-width': 3 }));
      return top + sockShape(env, it, 512, { ribH: 8, rib: false }) + band + both(s => ribbonBow(ctx, X_(s, e.o - 9), 516, .38, '#ff7a9c', { sw: 1.5, tail: 1.3 }));
    } },
  { id: 'tights', name: '连裤袜', c1: '#2b2733', pat: 'none', pc: '#ffffff', tags: ['elegant', 'classic', 'winter', 'office'],
    draw: (env, it) => {
      const { K, ctx } = env, shod = isShod(env.st), lc = lineOf(it.c1); let s = '';
      for (const sd of [-1, 1]) {
        // leg and foot are painted opaque and then made sheer together, so their overlap doesn't double up
        const parts = [legPath(K, sd, { top: .6, thigh: .6, knee: .6, calf: .6, ankle: .6 }, shod ? 684 : 676)];
        if (!shod) parts.push(sockFoot(K, sd).d);
        s += g(parts.map(d => path(d, { fill: 'none', stroke: lc, 'stroke-width': 4.6, 'stroke-linejoin': 'round' })).join('') + parts.map(d => path(d, { fill: it.c1 })).join('') + g(path(legSide(K, sd, 470, 688, { foot: !shod, w: 9 }), { fill: lc, opacity: .38 }), { 'clip-path': ctx.clipAll(parts) }), { opacity: .88 });
        if (!shod) s += ln(sockFoot(K, sd).toes, lc, 1.7, { opacity: .7 });
      }
      // sheer sheen down the thigh and the shin, on the lit (left) side of each leg
      const at = (sd, y, k) => { const e = legEdgeAt(K, y); return sd < 0 ? CX - lerp(e.o, e.i, k) : CX + lerp(e.i, e.o, k); };
      return s + sheen([-1, 1].flatMap(sd => [[at(sd, 500, .2), 500, at(sd, 572, .26), 572, 3], [at(sd, 588, .22), 588, at(sd, 652, .3), 652, 2.6]]), .22);
    } },
  { id: 'loose', name: '泡泡袜', c1: '#ffffff', pat: 'none', pc: '#ffd1dc', tags: ['cute', 'street', 'vintage'],
    draw: (env, it) => {
      const { K, ctx } = env, lc = lineOf(it.c1), shod = isShod(env.st);
      // slouched rolls stacked round the ankle, each one lying over the next
      const Ys = [598, 613, 628, 643, 658, 673], one = sd => Ys.slice(0, -1).map((_, i) => 4 - i).map(i => { const y0 = Ys[i], y1 = Ys[i + 1], e = legEdgeAt(K, (y0 + y1) / 2), fat = 6 + i * 1.2, a = e.i - fat, b = e.o + fat, m = (a + b) / 2, X = d => CX + sd * d, sl = (i % 2 ? 1.6 : -1.2);
        const d = smooth([[X(a + 4), y0 + sl], [X(m), y0 + 3.4], [X(b - 4), y0 - sl], [X(b), y0 + 7], [X(b - 2.6), y1 + 1.6 - sl], [X(m), y1 + 6], [X(a + 2.6), y1 + 1.6 + sl], [X(a), y0 + 7]]), r = Math.max(X(a), X(b)), l = Math.min(X(a), X(b));
        return paint(ctx, d, it.c1, { pat: it.patUrl, shade: false, sw: 2.1, noMask: true, extra: path(`M${r - 9},${y0 - 4}h20v${y1 - y0 + 16}h-24z`, shadowFill(.12)) + path(smooth([[l - 3, y1 - 4], [X(m), y1 + 1], [r + 3, y1 - 5], [r + 3, y1 + 9], [l - 3, y1 + 9]]), shadowFill(.08)) + ln(`M${r1(lerp(l, r, .2))},${y0 + 5}q3,4 1,8M${r1(lerp(l, r, .46))},${y0 + 7}q-2,4 1,8M${r1(lerp(l, r, .7))},${y0 + 5}q2,4 -1,9`, lc, 1.1, { opacity: .34 }) }); }).join('');
      return (shod ? '' : sockShape(env, it, 650, { rib: false, knit: false, wrinkle: false })) + one(-1) + one(1);
    } },
);

/* ---------- shoes ---------- */
/* Frame of one shoe: centred on the paw, wide enough to hold it, but always leaving a gap between the two shoes.
   o(d): x of an offset d from the centre line on this side (mirrors with the foot) — for construction lines.
   L(u): screen x relative to the shoe centre (does NOT mirror) — for light: highlights and shadows. */
function shoeFrame(K, sd) {
  const a = K.ac, c = a + 1, hw = Math.min(c - 2, K.aw + 13), cx = CX + sd * c;
  // P: a shape from points given relative to the shoe's centre line, mirrored with the foot. LP: the same, not mirrored
  const P = (pts, closed = true) => smooth(pts.map(([x, y, k]) => [cx + sd * x, y, k]), closed), LP = (pts, closed = true) => smooth(pts.map(([x, y, k]) => [cx + x, y, k]), closed);
  return { sd, K, a, c, hw, aw: K.aw, cx, o: d => CX + sd * d, L: u => cx + u, P, LP };
}
const FLOOR = 712.8;
/* where the shaft of a boot ends round the leg: it stands off it a little, but stays inside trousers worn over it */
function shaftAt(F, top, flare) {
  const { K, c } = F, e = legEdgeAt(K, top), under = K.legs && K.legs.hem > top + 14, fl = under ? Math.min(flare, K.legs.ease * .6 - 1.4) : flare;
  return { l: e.i - fl - c, r: e.o + fl - c };
}
/* a sole seen from in front: a thick band that curves round the toe. h: height, wide: how far it stands out */
function shoeSole(ctx, F, h, col, o = {}) {
  const { hw, P, LP } = F, w = o.wide ?? .8, T = FLOOR - h, lc = o.line || lineOf(col);
  const d = P([[-hw - w, T, 1], [-hw * .5, T + 2.2], [0, T + 3], [hw * .5, T + 2.2], [hw + w, T, 1], [hw + w + .9, T + h * .45], [hw + w - 1.4, FLOOR - 2.4], [hw * .5, FLOOR - .5], [0, FLOOR], [-hw * .5, FLOOR - .5], [-hw - w + 1.4, FLOOR - 2.4], [-hw - w - .9, T + h * .45]]);
  return paint(ctx, d, col, { sw: 2.3, shade: false, noMask: true, line: lc, edge: o.edge ?? .5, light: o.light, extra: path(LP([[hw * .5, T - 3, 1], [hw * .3, FLOOR + 4, 1], [hw + 8, FLOOR + 4, 1], [hw + 8, T - 3, 1]]), shadowFill(.13)) + path(LP([[-hw - 4, FLOOR - h * .3], [0, FLOOR - h * .16], [hw + 4, FLOOR - h * .34], [hw + 4, FLOOR + 5], [-hw - 4, FLOOR + 5]]), shadowFill(.1)) + (o.extra || '') });
}
/* the upper of a shoe: a dome lit from the upper left. inner: what is drawn on it, o.lit: strength of the light */
function shoeUpper(ctx, F, d, col, inner = '', o = {}) {
  const { hw, L } = F, lc = o.line || lineOf(col), k = 'shoe-' + col.slice(1), id = ctx.shape(d), lit = o.lit ?? 1;
  ctx.def(k, `<radialGradient id="__ID__" cx=".36" cy=".52" r=".66"><stop offset="0" stop-color="${lighten(col, .17 * lit)}"/><stop offset=".55" stop-color="${lighten(col, .06 * lit)}"/><stop offset="1" stop-color="${col}"/></radialGradient>`);
  const y = o.low ?? 694, toe = path(`M${L(-hw - 3)},${y}Q${L(-hw * .3)},${y + 8} ${L(hw * .5)},${y + 3.6}Q${L(hw * .82)},${y} ${L(hw + 3)},${y - 10}V720H${L(-hw - 3)}Z`, shadowFill(.13)) + path(`M${L(hw * .5)},600Q${L(hw * .46)},676 ${L(hw * .7)},712H${L(hw + 9)}V600Z`, shadowFill(.13));
  return underInk(id, lc, 2.4) + g(use(id, { fill: o.flat ? softFill(ctx, col) : ctx.url(k) }) + (o.pat ? use(id, { fill: o.pat }) : '') + toe + inner, { 'clip-path': ctx.clipUse(id) }) + edgeLight(d, col, { sw: 2.4, op: .6 }) + use(id, { fill: 'none', stroke: lc, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
}
/* the light on a polished toe, as in the reference: a soft oval left of the middle on both shoes, a small glint beside it */
function toeLight(F, y, col, kind = 'polished') {
  const { hw, LP, L } = F, c = kind === 'patent' ? mix(col, '#ffffff', .86) : kind === 'polished' ? mix(col, '#ffffff', .7) : kind === 'satin' ? '#ffffff' : lighten(col, .36), op = kind === 'satin' ? .5 : kind === 'leather' ? .85 : .95;
  return path(LP([[-hw * .64, y + .8], [-hw * .5, y - 2.1], [-hw * .26, y - 2.4], [-hw * .1, y - .4], [-hw * .22, y + 1.9], [-hw * .5, y + 2.6]]), { fill: c, opacity: op }) + (kind === 'leather' ? '' : ell(L(hw * .1), y + .5, 2, .85, { fill: c, opacity: op * .7 }));
}
/* the rounded crown of the toe catches more light than its sides */
const crown = (F, y0, y1, col, k = .13) => path(F.LP([[-F.hw * .74, y0], [-F.hw * .68, lerp(y0, y1, .6)], [-F.hw * .34, y1 - .6], [F.hw * .08, y1], [F.hw * .44, y1 - 2.4], [F.hw * .62, lerp(y0, y1, .5)], [F.hw * .64, y0], [0, y0 - 4]]), { fill: lighten(col, k) });
/* crossed laces between two rows of holes. rows of [y, half width], c: their colour */
function laces(F, rows, c, o = {}) {
  const { L } = F, l = mix(lineOf(c), '#7a4a34', .45), w = o.w ?? 3.1, seg = [];
  for (let i = 0; i < rows.length - 1; i++) { const [y0, a] = rows[i], [y1, b] = rows[i + 1], A = `M${r1(L(-a))},${r1(y0)}L${r1(L(b))},${r1(y1)}`, B = `M${r1(L(a))},${r1(y0)}L${r1(L(-b))},${r1(y1)}`; seg.push(...(i % 2 ? [A, B] : [B, A])); }
  const strand = d => path(d, { fill: 'none', stroke: l, 'stroke-width': w + 1.7, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  const holes = o.eyelet ? path(rows.map(([y, a]) => disc(L(-a), y, 2.1) + disc(L(a), y, 2.1)).join(''), { fill: o.eyelet, stroke: lineOf(o.eyelet), 'stroke-width': 1 }) : '';
  return path(seg.join(''), { fill: 'none', stroke: SHADOW_TINT, 'stroke-width': w + 1.4, 'stroke-linecap': 'round', opacity: shadowAt(.16), style: MULTIPLY, transform: 'translate(.6,1.7)' }) + holes + seg.map(strand).join('');
}
/* a tied bow at the top of the lacing */
function laceBow(F, y, c, k = 1) {
  const { L } = F, l = mix(lineOf(c), '#7a4a34', .45), d = `M${L(0)},${y}C${L(-5 * k)},${y - 6 * k} ${L(-12 * k)},${y - 4 * k} ${L(-10 * k)},${y + 1.6 * k}C${L(-8.6 * k)},${y + 4.4 * k} ${L(-3 * k)},${y + 2 * k} ${L(0)},${y}C${L(5 * k)},${y - 6 * k} ${L(12 * k)},${y - 4 * k} ${L(10 * k)},${y + 1.6 * k}C${L(8.6 * k)},${y + 4.4 * k} ${L(3 * k)},${y + 2 * k} ${L(0)},${y}M${L(-.6)},${y}Q${L(-4 * k)},${y + 5 * k} ${L(-6.4 * k)},${y + 9 * k}M${L(.6)},${y}Q${L(4 * k)},${y + 5 * k} ${L(5.6 * k)},${y + 9.6 * k}`;
  return path(d, { fill: 'none', stroke: l, 'stroke-width': 3.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
}
/* one pair: floor shadows first, then each shoe (drawn by fn) */
function shoePair(env, it, fn) {
  const { K } = env; let s = '';
  for (const sd of [-1, 1]) { const F = shoeFrame(K, sd); s += ell(F.cx + 1, 712.4, F.hw + 4, 3.4, { fill: '#3b1a1f', opacity: .17 }); }
  for (const sd of [-1, 1]) s += fn(shoeFrame(K, sd));
  return s;
}
/* what shows inside a low-cut shoe's opening: the sock if one is worn, otherwise the paw. d: the shape of the opening */
function instep(env, d, shoe) {
  const { st, ctx } = env, sk = st.wear && st.wear.socks ? itemOf('socks', st.wear.socks) : null, col = sk ? sk.c1 : furColors(st).foot, ys = d.match(/,(\d+(\.\d+)?)/g).map(v => +v.slice(1)), y0 = Math.min(...ys);
  // an empty shoe: the back of its opening, with an edge of its own, and the dark inside
  if (ctx.ghost) return path(d, { fill: 'none', stroke: lineOf(shoe), 'stroke-width': 7.4, 'stroke-linejoin': 'round' }) + path(d, { fill: mix(darken(shoe, .62), '#2c1d1f', .45), stroke: shadeOf(shoe, .1), 'stroke-width': 3.4, 'stroke-linejoin': 'round' });
  return path(d, { fill: col }) + path(d, shadowFill(.13)) + path(`${d}`, shadowFill(.12, { 'clip-path': ctx.clip(`M0,${y0 - 9}H400V${r1(y0 + 5.4)}H0Z`) }));
}
/* outline of a low shoe: from the ankle round the dome of the toe down to the sole. top: height at the ankle, T: upper edge of the sole */
const lowUpper = (F, top, T, throat, o = {}) => { const { aw, hw, P } = F, k = o.ankle ?? 2.8; return P([[-aw - k, top, 1], [-aw - k - 2.6, top + 9], [-hw + 2.2, 681], [-hw, 691], [-hw + .4, T - 2], [-hw + 1, T + 1.6, 1], [0, T + 4.4], [hw - 1, T + 1.6, 1], [hw - .4, T - 2], [hw, 691], [hw - 2.2, 681], [aw + k + 2.6, top + 9], [aw + k, top, 1], ...throat]); };
/* outline of a boot: shaft, ankle, toe */
const bootUpper = (F, top, T, o = {}) => { const { aw, hw, P } = F, s = shaftAt(F, top, o.flare ?? 4), m = (s.l + s.r) / 2, dip = o.dip ?? 2.4; return { ...s, d: P([[s.l, top, 1], [s.l + .3, lerp(top, 656, .5)], [-aw - (o.ankle ?? 3.4), 658], [-hw + 3.6, 676], [-hw, 690], [-hw + .4, T - 2], [-hw + 1, T + 1.6, 1], [0, T + 4.4], [hw - 1, T + 1.6, 1], [hw - .4, T - 2], [hw, 690], [hw - 3.6, 676], [aw + (o.ankle ?? 3.4), 658], [s.r - .3, lerp(top, 656, .5)], [s.r, top, 1], [m, top + dip]]) }; };

ITEMS.shoes.push(
  { id: 'maryjane', name: '玛丽珍鞋', c1: '#231e26', pat: 'none', pc: '#ffffff', tags: ['cute', 'preppy', 'sweet', 'classic'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, sd, L } = F, col = it.c1, lc = lineOf(col), up = lighten(col, .1), T = 700;
      const hole = P([[-aw + 1.6, 664], [0, 661], [aw - 1.6, 664], [aw - .4, 673], [aw - 5, 680.6], [0, 682.4], [-aw + 5, 680.6], [-aw + .4, 673]]);
      const upper = lowUpper(F, 656, T, [[aw - 1, 659], [0, 662], [-aw + 1, 659]]);
      // the strap over the instep, its end run through a buckle on the outer side
      const strap = P([[-aw - 3.6, 658.6, 1], [-aw * .4, 654.6], [aw * .4, 654.4], [aw + 3.4, 658, 1], [aw + 6, 667.6, 1], [aw * .4, 663.4], [-aw * .4, 663.4], [-aw - 5.4, 667.4, 1]]);
      const bx = F.o(F.a + aw + 1.6), metal = '#e6ddd2', bk = 'M-3.9,-5.4h7.8v10.8h-7.8z', tf = { transform: `translate(${r1(bx)},662.4) rotate(${sd * 14})` };
      return shoeSole(ctx, F, 13, darken(col, .12), { extra: ln(LP([[-hw, T + 3.4], [0, T + 6], [hw, T + 3.4]], false), mix(col, '#ffffff', .55), 1.2, { pen: false, opacity: .8 }) })
        + shoeUpper(ctx, F, upper, col, crown(F, 676, 694, col, .14) + toeLight(F, 688.6, col, 'patent'), { pat: it.patUrl }) + instep(env, hole, it.c1) + path(hole, { fill: 'none', stroke: lc, 'stroke-width': 2.1 }) + ln(P([[-aw + 5.4, 683], [0, 684.8], [aw - 5.4, 683]], false), lighten(col, .34), 1.2, { opacity: .7 })
        + path(strap, shadowFill(.18, { transform: 'translate(.6,2.4)' })) + paint(ctx, strap, up, { sw: 2, edge: .4, shade: false, noMask: true, pat: it.patUrl }) + ln(LP([[-aw * .9, 658], [-aw * .3, 656.6], [aw * .4, 656.8]], false), mix(col, '#ffffff', .75), 1.4, { opacity: .8 })
        + g(path(bk, { fill: 'none', stroke: lineOf('#8a8078'), 'stroke-width': 4.2, 'stroke-linejoin': 'round' }) + path(bk, { fill: col, stroke: metal, 'stroke-width': 2.3, 'stroke-linejoin': 'round' }) + path('M-3.4,0H2', { stroke: metal, 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + path('M-3.8,3.4V-5.2H1.6', { fill: 'none', stroke: '#fff', 'stroke-width': .9, opacity: .9 }), tf);
    }) },
  { id: 'canvas', name: '高帮帆布鞋', c1: '#2a252c', c2: '#fbf5ea', pat: 'none', pc: '#ffffff', tags: ['street', 'casual', 'vintage', 'sporty'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, P, LP, L } = F, col = it.c1, lc = lineOf(col), rub = it.c2, rl = mix(lineOf(rub), '#6a3a2c', .35), T = 700, U = bootUpper(F, 630, T, { flare: 4.4 }), top = 630, dk = shadeOf(col, .24);
      const cap = LP([[-hw + 1.4, T + 1, 1], [-hw + 2.4, 694], [-hw * .56, 687.4], [0, 685], [hw * .56, 687.4], [hw - 2.4, 694], [hw - 1.4, T + 1, 1], [0, T + 4]]);
      // the tongue stands up behind the laces, the two facings run down either side of it
      const tongue = LP([[-7.4, top + 8, 1], [-7.6, top - 1], [-5, top - 4.4], [0, top - 5.4], [5, top - 4.4], [7.6, top - 1], [7.4, top + 8, 1], [5.6, 686, 1], [-5.6, 686, 1]]);
      const fac = s => ln(`M${L(s * 8.4)},${top + 1}Q${L(s * 7.4)},${top + 26} ${L(s * 7)},684`, lc, 1.7, { opacity: .85, pen: false }) + stitch(`M${L(s * 15)},${top + 3}Q${L(s * 13)},${top + 28} ${L(s * 13.4)},682`, lighten(col, .34), .9, { opacity: .7 });
      return shoeSole(ctx, F, 13, rub, { line: rl, extra: path(LP([[-hw - 2, T + 5.4], [0, T + 8], [hw + 2, T + 5.4]], false), { fill: 'none', stroke: it.c1, 'stroke-width': 1.5, opacity: .85 }) })
        + shoeUpper(ctx, F, U.d, col, fac(-1) + fac(1) + ln(LP([[U.l * 1.1, top + 5], [0, top + 7.4], [U.r * 1.1, top + 5]], false), lighten(col, .3), 1, { opacity: .5, pen: false }), { flat: true, pat: it.patUrl, low: 708 })
        + paint(ctx, tongue, dk, { sw: 1.9, edge: .6, shade: false, noMask: true, extra: path(LP([[-10, top - 1], [0, top + 3], [10, top - 1], [10, top + 9], [-10, top + 9]]), shadowFill(.14)) })
        + laces(F, [[top + 6, 9.4], [top + 17.6, 9], [top + 29, 9], [top + 40.4, 9], [top + 51, 8.6]], '#fbf5ea', { eyelet: '#c9c2b6' })
        + g(path(cap, { fill: rub }) + path(LP([[hw * .5, 684], [hw * .62, 706], [hw + 4, 706], [hw + 4, 684]]), shadowFill(.07)) + path(LP([[-hw, 697.6], [0, 701.6], [hw, 697.6], [hw, 708], [-hw, 708]]), shadowFill(.09)), { 'clip-path': ctx.clip(cap) }) + path(cap, { fill: 'none', stroke: rl, 'stroke-width': 2, 'stroke-linejoin': 'round' });
    }) },
  { id: 'loafer', name: '便士乐福鞋', c1: '#7e2229', pat: 'none', pc: '#ffffff', tags: ['preppy', 'classic', 'office', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP } = F, col = it.c1, lc = lineOf(col), up = lighten(col, .13), T = 700.8;
      const upper = lowUpper(F, 657, T, [[aw - 1, 668.4], [0, 672], [-aw + 1, 668.4]]);
      // tongue standing up over the instep, the plug below it with its raised seam, and the strap across both
      const tongue = P([[-aw + .4, 670, 1], [-aw * .62, 661.6], [0, 657.6], [aw * .62, 661.6], [aw - .4, 670, 1], [aw * .5, 674], [-aw * .5, 674]]);
      const plug = [[-hw + 9, 673, 1], [-hw + 8.4, 681], [-hw * .42, 688.4], [0, 690.6], [hw * .42, 688.4], [hw - 8.4, 681], [hw - 9, 673, 1]], pd = P([...plug, [0, 670]]);
      const strap = P([[-hw + 5, 669.6, 1], [0, 665.8], [hw - 5, 669.6, 1], [hw - 3.4, 678.4, 1], [0, 675], [-hw + 3.4, 678.4, 1]]);
      const slot = P([[-6.6, 669.6], [-3.4, 670.8], [0, 670.4], [3.4, 670.8], [6.6, 669.6], [7, 673.6], [3.4, 672.8], [0, 672.6], [-3.4, 672.8], [-7, 673.6]]);
      return instep(env, P([[-aw - 1, 657], [0, 653], [aw + 1, 657], [aw - 2, 676], [0, 680], [-aw + 2, 676]]), it.c1) + shoeSole(ctx, F, 12, darken(mix(col, '#4a2c22', .5), .3), { extra: ln(P([[-hw, T + 2.4], [0, T + 5], [hw, T + 2.4]], false), lighten(col, .2), 1.2, { pen: false, opacity: .8 }) + stitch(P([[-hw + 1, T + 7], [0, T + 9.2], [hw - 1, T + 7]], false), lighten(col, .3), .8, { opacity: .55 }) })
        + shoeUpper(ctx, F, upper, col, path(pd, shadowFill(.12, { transform: 'translate(.6,1.8)' })) + path(pd, { fill: lighten(col, .05) }) + ln(P(plug, false), lc, 1.6, { pen: false }) + stitch(P([[-hw + 11, 676], [-hw + 10.4, 680.6], [-hw * .38, 686.4], [0, 688.4], [hw * .38, 686.4], [hw - 10.4, 680.6], [hw - 11, 676]], false), lighten(col, .36), .9) + toeLight(F, 694.4, col), { pat: it.patUrl })
        + paint(ctx, tongue, up, { sw: 1.8, edge: .5, shade: false, extra: path(P([[-aw, 668], [0, 664.6], [aw, 668], [aw, 676], [-aw, 676]]), shadowFill(.13)) }) + ln(P([[-aw * .5, 662.3], [0, 660.4], [aw * .5, 662.3]], false), lighten(col, .52), 1.3, { opacity: .9 })
        + path(strap, shadowFill(.18, { transform: 'translate(.7,2.4)', 'clip-path': ctx.clip(upper) })) + paint(ctx, strap, col, { sw: 1.8, edge: .85, shade: false, extra: path(LP([[-hw * .56, 665], [-hw * .44, 665], [-hw * .4, 680], [-hw * .54, 680]]), { fill: '#fff', opacity: .32 }) + path(LP([[hw * .34, 665], [hw * .42, 665], [hw * .46, 680], [hw * .36, 680]]), { fill: '#fff', opacity: .16 }) }) + path(slot, { fill: mix(lc, '#000000', .3) }) + ln(P([[-6.4, 674.4], [0, 673.6], [6.4, 674.4]], false), lighten(col, .4), 1, { opacity: .7 });
    }) },
  { id: 'mocboot', name: '复古工装靴', c1: '#c8863c', c2: '#f4e6c8', pat: 'none', pc: '#ffffff', tags: ['workwear', 'vintage', 'street', 'autumn'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, P, LP, L } = F, col = it.c1, lc = lineOf(col), top = 622, T = 699, U = bootUpper(F, top, T, { flare: 5.6, ankle: 5 }), th = lighten(col, .5), wedge = it.c2;
      // the moccasin toe: a raised seam round the plug, thick thread over it
      const moc = [[-hw * .78, 692], [-hw * .74, 681], [-hw * .4, 675.4], [0, 674], [hw * .4, 675.4], [hw * .74, 681], [hw * .78, 692]];
      const tongue = LP([[-7.6, top + 10, 1], [-8, top - 1], [-5, top - 4.6], [0, top - 5.6], [5, top - 4.6], [8, top - 1], [7.6, top + 10, 1], [6, 676, 1], [-6, 676, 1]]);
      const fac = s => ln(`M${L(s * 8.6)},${top + 1}Q${L(s * 7.6)},${top + 30} ${L(s * 8)},672L${L(s * 13)},677`, lc, 1.8, { opacity: .85, pen: false }) + stitch(`M${L(s * 15.4)},${top + 3}Q${L(s * 14.4)},${top + 30} ${L(s * 15)},670`, th, 1);
      const pad = path(LP([[U.l - 2, top - 3], [0, top], [U.r + 2, top - 3], [U.r + 2, top + 7.4], [0, top + 10.6], [U.l - 2, top + 7.4]]), { fill: darken(col, .2) }) + ln(LP([[U.l - 1, top + 7.6], [0, top + 10.6], [U.r + 1, top + 7.6]], false), lc, 1.6, { pen: false, opacity: .8 });
      return shoeSole(ctx, F, 13.6, wedge, { line: mix(lineOf(wedge), lc, .5), wide: 1.4, extra: stitch(LP([[-hw - 1, T + 2.6], [0, T + 5.4], [hw + 1, T + 2.6]], false), darken(wedge, .4), 1) + ln(LP([[-hw, T + 8.4], [0, T + 11], [hw, T + 8.4]], false), darken(wedge, .3), 1, { opacity: .5, pen: false }) })
        + shoeUpper(ctx, F, U.d, col, pad + crown(F, 682, 694, col, .14) + fac(-1) + fac(1) + ln(P(moc, false), lc, 2, { pen: false, opacity: .9 }) + stitch(P(moc.map(([x, y]) => [x * 1.13, y - 2.2]), false), th, 1.2) + toeLight(F, 687.4, col, 'leather'), { pat: it.patUrl })
        + paint(ctx, tongue, mix(col, '#7a4a1c', .34), { sw: 1.9, edge: .6, shade: false, noMask: true, extra: path(LP([[-10, top], [0, top + 4], [10, top], [10, top + 10], [-10, top + 10]]), shadowFill(.14)) })
        + laces(F, [[top + 8, 9.8], [top + 19.4, 9.6], [top + 30.8, 9.4], [top + 42, 9.2], [top + 52, 8.6]], '#fbf3e2', { eyelet: '#c99a3a', w: 3.2 });
    }) },
  { id: 'brogue', name: '布洛克牛津鞋', c1: '#8a5230', pat: 'none', pc: '#ffffff', tags: ['classic', 'office', 'preppy', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), pin = mix(lc, col, .12), T = 702, dk = darken(col, .24);
      const upper = lowUpper(F, 658, T, [[aw - 2, 656.4], [0, 660], [-aw + 2, 656.4]]);
      // wing tip: the cap runs back along both sides in a point; its pinked edge and the punched holes beside it
      const W = [[-hw - 2, 684], [-hw * .62, 688.6], [-hw * .3, 685], [0, 678.6, 1], [hw * .3, 685], [hw * .62, 688.6], [hw + 2, 684]], wd = P([...W, [hw + 3, 710, 1], [-hw - 3, 710, 1]]);
      const holes = (dy, r, st) => { let d = ''; const cu = pathRuns(pathCubics(P(W, false))[0], 3); for (const run of cu) for (let i = 0; i < run.length; i++) { const p = run[i]; if (i % st === 0) d += disc(p.x, p.y + dy, r); } return d; };
      let med = ''; for (const [x, y] of [[0, 0], [-3.2, 1.6], [3.2, 1.6], [-5, 4.8], [5, 4.8], [0, 4], [-2.4, 6.8], [2.4, 6.8]]) med += disc(L(x), 688 + y, .95);
      const facing = P([[-7, 657], [-6.4, 668], [-4.6, 677.4, 1], [4.6, 677.4, 1], [6.4, 668], [7, 657], [0, 658]]);
      return instep(env, P([[-aw - 1, 656], [0, 652], [aw + 1, 656], [aw - 3, 664], [0, 667], [-aw + 3, 664]]), it.c1) + shoeSole(ctx, F, 10.6, '#4a2e24', { extra: stitch(LP([[-hw - 1, T + 2.8], [0, T + 5.4], [hw + 1, T + 2.8]], false), '#d9a873', 1) })
        + shoeUpper(ctx, F, upper, col, path(wd, shadowFill(.13, { transform: 'translate(0,-1.8)' })) + path(wd, { fill: darken(col, .07) }) + crown(F, 690, 698, col, .1) + ln(P(W, false), lc, 1.8, { pen: false }) + path(holes(3.4, .78, 1), { fill: pin }) + path(med, { fill: pin }) + toeLight(F, 696, col, 'polished')
          + both(s => ln(`M${L(s * (hw - 5))},664Q${L(s * (hw - 10))},676 ${L(s * (hw - 3))},684`, lc, 1.4, { opacity: .6, pen: false })), { pat: it.patUrl })
        + path(facing, { fill: dk, stroke: lc, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + evenLine([661.4, 666, 670.6].map(y => `M${L(-5.6)},${y}H${L(5.6)}`).join(''), lineOf('#5a3a26'), 3.2, {}) + evenLine([661.4, 666, 670.6].map(y => `M${L(-5.4)},${y}H${L(5.4)}`).join(''), '#6b4630', 1.7, {}) + laceBow(F, 658, '#6b4630', .78);
    }) },
  { id: 'chelsea', name: '切尔西靴', c1: '#3e2c26', pat: 'none', pc: '#ffffff', tags: ['classic', 'cool', 'street', 'winter'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), top = 622, T = 702, U = bootUpper(F, top, T, { flare: 4.2, ankle: 3, dip: 3 });
      // elastic let in at both sides of the shaft, a tape loop standing up in front
      const gus = s => { const a = s < 0 ? U.l : U.r, w = s * 9.4, d = LP2([[a + s * 2, top - 2, 1], [a - w, top + .6, 1], [a - w * .92, top + 18], [a * .86 - s * .6, 656], [a + s * 3, 648], [a + s * 3, top + 10]]); let r = ''; for (let k = 1; k < 6; k++) { const q = a - w * (k / 5.4); r += `M${r1(X2(q))},${top + 1}Q${r1(X2(q + s * .4))},${top + 20} ${r1(X2(lerp(q, a * .86, .7)))},${651 - k * .6}`; } return path(d, { fill: darken(col, .42), stroke: lc, 'stroke-width': 1.7 }) + evenLine(r, lighten(col, .1), .9, { opacity: .5 }); };
      const X2 = u => F.cx + F.sd * u, LP2 = pts => smooth(pts.map(([x, y, k]) => [X2(x), y, k])), m = (U.l + U.r) / 2, tape = LP2([[m - 4, top + 7, 1], [m - 4, top - 7], [m - 2.4, top - 9.6], [m + 2.4, top - 9.6], [m + 4, top - 7], [m + 4, top + 7, 1]]);
      return shoeSole(ctx, F, 10.6, darken(col, .4), { extra: ln(LP([[-hw, T + 2.8], [0, T + 5.4], [hw, T + 2.8]], false), lighten(col, .3), 1.1, { pen: false, opacity: .7 }) })
        + path(tape, { fill: shadeOf(col, .1), stroke: lc, 'stroke-width': 1.9, 'stroke-linejoin': 'round' })
        + shoeUpper(ctx, F, U.d, col, gus(-1) + gus(1) + crown(F, 682, 697, col, .12) + ln(LP([[-hw + 5, 672], [-hw * .4, 667], [0, 669.4], [hw * .4, 667], [hw - 5, 672]], false), lc, 1.4, { opacity: .5 }) + sheen([[L(-9), 634, L(-11), 662, 2.4]], .2) + toeLight(F, 690, col), { pat: it.patUrl })
        + evenLine(`M${X2(m - 2)},${top - 7}V${top + 5}M${X2(m + 2)},${top - 7}V${top + 5}`, lighten(col, .3), .9, { opacity: .6 });
    }) },
  { id: 'heels', name: '尖头高跟鞋', c1: '#e8456b', pat: 'none', pc: '#ffffff', tags: ['elegant', 'party', 'office'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), w = hw - 3;
      // from in front the heel hides behind the foot: a low throat with its lining, a long almond toe, a thin sole under it
      const upper = P([[-aw - 1.4, 670, 1], [-w + .6, 683], [-w - .4, 693], [-w + 3, 703], [-w * .5, 710], [0, 714.6, 1], [w * .5, 710], [w - 3, 703], [w + .4, 693], [w - .6, 683], [aw + 1.4, 670, 1], [aw * .62, 681.6], [0, 687], [-aw * .62, 681.6]]);
      const sole = P([[-w + 3.4, 703.6], [-w * .5, 711], [0, 716, 1], [w * .5, 711], [w - 3.4, 703.6]], false), th = [[-aw + 1.4, 672.6], [-aw * .56, 682.6], [0, 688.6], [aw * .56, 682.6], [aw - 1.4, 672.6]];
      const strap = P([[-aw - 1, 655.4, 1], [0, 658.4], [aw + 1, 655.4, 1], [aw + 1.2, 660.6, 1], [0, 663.8], [-aw - 1.2, 660.6, 1]]);
      return instep(env, P([[-aw - .6, 668], [0, 664], [aw + .6, 668], [aw * .7, 684], [0, 691], [-aw * .7, 684]]), it.c1) + path(sole, { fill: 'none', stroke: lc, 'stroke-width': 4.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(sole, { fill: 'none', stroke: darken(col, .4), 'stroke-width': 1.8, 'stroke-linecap': 'round' })
        + shoeUpper(ctx, F, upper, col, crown(F, 690, 700, col, .13) + toeLight(F, 696, col, 'patent') + ln(`M${L(0)},691Q${L(.8)},702 ${L(0)},711`, lc, 1.1, { opacity: .3 }), { pat: it.patUrl, low: 700 })
        + path(P(th, false), { fill: 'none', stroke: lighten(col, .4), 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .9 })
        + (env.ctx.ghost ? '' : path(strap, shadowFill(.15, { transform: 'translate(.4,2)' })) + paint(ctx, strap, col, { sw: 1.8, edge: .7, shade: false, noMask: true }) + studs([[F.o(F.a + aw - 1.4), 659.6]], '#f2d27a', 2.1));
    }) },
  { id: 'sneaker', name: '老爹运动鞋', c1: '#fbfbfd', c2: '#7ec4ff', pat: 'none', pc: '#ffffff', tags: ['sporty', 'street', 'casual'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), ac = it.c2, al = lineOf(ac), T = 697, mid = '#f4f2f8';
      const upper = lowUpper(F, 653, T, [[aw - 2, 650.6], [0, 654], [-aw + 2, 650.6]], { ankle: 4.6 });
      // overlays: a padded collar, side panels in the accent colour, a bumper round the toe; mesh shows between them
      const side = s => P([[s * (aw + 6), 658, 1], [s * (aw + 1), 664], [s * (aw - 2.6), 678], [s * (hw * .74), 690], [s * (hw + 3), 692, 1], [s * (hw + 3), 672]]);
      const bump = P([[-hw - 2, 689], [-hw * .7, 690.6], [-hw * .44, 685.4], [0, 683], [hw * .44, 685.4], [hw * .7, 690.6], [hw + 2, 689], [hw + 2, 706], [-hw - 2, 706]]);
      let mesh = ''; for (let y = 676; y < 688; y += 3) for (let x = -10; x <= 10; x += 3) mesh += `M${r1(L(x + (y % 2)))},${y}h.01`;
      const tongue = LP([[-7.6, 664, 1], [-8.4, 650], [-5.6, 645], [0, 643.6], [5.6, 645], [8.4, 650], [7.6, 664, 1], [6, 680, 1], [-6, 680, 1]]);
      const wave = P([[-hw - 3, T + 6], [-hw * .55, T + 4.4], [-hw * .1, T + 8.4], [hw * .4, T + 10], [hw + 3, T + 5.4], [hw + 3, T + 9], [hw * .4, T + 13.4], [-hw * .1, T + 11.6], [-hw * .55, T + 7.6], [-hw - 3, T + 9.4]]);
      let tread = ''; for (let k = -.86; k < .9; k += .19) tread += `M${r1(L(k * hw))},${FLOOR - 3}v4`;
      return instep(env, P([[-aw - 1, 651], [0, 647], [aw + 1, 651], [aw - 3, 660], [0, 663], [-aw + 3, 660]]), it.c1) + shoeSole(ctx, F, 15.6, mid, { line: mix(lc, '#5a5270', .4), wide: 2, extra: path(wave, { fill: ac }) + evenLine(tread, '#8a84a0', 1.3, { opacity: .7 }) })
        + shoeUpper(ctx, F, upper, col, evenLine(mesh, lc, 1.1, { opacity: .3 }) + both(s => path(side(s), { fill: lighten(ac, .3), stroke: al, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }) + stitch(P([[s * (aw + 3.4), 664.6], [s * (aw + .2), 678.6], [s * (hw * .78), 687]], false), al, .8, { opacity: .5 })) + path(bump, { fill: '#e9e6f0', stroke: lc, 'stroke-width': 1.7 }) + path(LP([[-hw * .6, 691.6], [-hw * .34, 688.6], [-hw * .06, 689], [-hw * .3, 692]]), { fill: '#fff' }), { pat: it.patUrl, flat: true, low: 700 })
        + paint(ctx, tongue, mix(col, ac, .22), { sw: 1.9, edge: .5, shade: false, noMask: true, extra: path(LP([[-10, 652], [0, 655], [10, 652], [10, 660], [-10, 660]]), shadowFill(.13)) }) + pawMark(L(0), 649.4, 2, darken(ac, .2))
        + laces(F, [[659, 8.6], [666, 8.6], [673, 8.6], [680, 8.2]], '#ffffff', { eyelet: '#d9d5e4', w: 2.9 });
    }) },
  { id: 'ballet', name: '芭蕾绑带鞋', c1: '#ffc2d4', pat: 'none', pc: '#ffffff', tags: ['sweet', 'elegant', 'cute', 'fantasy'],
    draw: (env, it) => {
      const { K, ctx } = env, col = it.c1, lc = lineOf(col), dk = darken(col, .13);
      // satin ribbons cross over the ankle and are tied behind; each turn lies over the last
      const rib = ctx.ghost ? '' : both(s => { let o = ''; for (let y = 602; y < 660; y += 17) { const a = legEdgeAt(K, y), b = legEdgeAt(K, y + 17), m = q => r1(CX + s * q), one = (x0, y0, x1, y1) => { const d = `M${m(x0)},${y0}Q${m((x0 + x1) / 2)},${(y0 + y1) / 2 + 2.6} ${m(x1)},${y1}`; return path(d, { fill: 'none', stroke: lc, 'stroke-width': 5.8 }) + path(d, { fill: 'none', stroke: col, 'stroke-width': 3.7 }) + path(d, { fill: 'none', stroke: lighten(col, .5), 'stroke-width': 1, opacity: .8, transform: 'translate(-.4,-1)' }); }; o += one(a.i - .6, y, b.o + .6, y + 17) + one(a.o + .6, y, b.i - .6, y + 17); } return o; }) + both(s => ribbonBow(ctx, X_(s, legEdgeAt(K, 602).o - 2), 602, .3, col, { sw: 1.4, tail: 1.5 }));
      return rib + shoePair(env, it, F => {
        const { hw, aw, P, LP, L } = F, w = hw - .6;
        const upper = P([[-aw - 1.6, 672, 1], [-w + 1, 683], [-w, 693], [-w + 1.6, 702], [-w + 5, 707.6], [0, 710], [w - 5, 707.6], [w - 1.6, 702], [w, 693], [w - 1, 683], [aw + 1.6, 672, 1], [aw * .7, 680], [0, 683.4], [-aw * .7, 680]]);
        const sole = P([[-w + 1.6, 702.6], [-w + 6, 709.6], [0, 712.6], [w - 6, 709.6], [w - 1.6, 702.6]], false);
        let pl = ''; for (let k = -.7; k < .75; k += .2) pl += `M${r1(L(k * w * 1.02))},709Q${r1(L(k * w * .9))},702 ${r1(L(k * w * .72))},${r1(697 + Math.abs(k) * 3)}`;
        return instep(env, P([[-aw - .6, 670], [0, 666], [aw + .6, 670], [aw * .7, 684], [0, 688], [-aw * .7, 684]]), it.c1) + path(sole, { fill: 'none', stroke: lc, 'stroke-width': 5, 'stroke-linecap': 'round' }) + path(sole, { fill: 'none', stroke: mix(dk, '#d9b48a', .5), 'stroke-width': 2.4, 'stroke-linecap': 'round' })
          + shoeUpper(ctx, F, upper, col, crown(F, 688, 699, col, .4) + ln(pl, lc, 1.2, { opacity: .42 }) + toeLight(F, 694, col, 'satin'), { pat: it.patUrl, low: 698 })
          + path(P([[-aw + .2, 675], [-aw * .6, 681.6], [0, 685], [aw * .6, 681.6], [aw - .2, 675]], false), { fill: 'none', stroke: dk, 'stroke-width': 2.2, 'stroke-linecap': 'round' }) + ribbonBow(ctx, F.cx, 685.6, .24, dk, { sw: 1.3, tail: 1.2 });
      });
    } },
  { id: 'embroidered', name: '绣花布鞋', c1: '#2b2530', c2: '#ff6f91', pat: 'none', pc: '#ffffff', tags: ['chinese', 'vintage', 'cute'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), T = 701, gold = '#f0c860', fl = it.c2, cloth = '#f6f1e6', th = [[aw - 1.4, 676], [aw * .5, 680.4], [0, 681.8], [-aw * .5, 680.4], [-aw + 1.4, 676]];
      const upper = lowUpper(F, 664, T, th, { ankle: 2 });
      // a peony on the toe with its leaves, silk thread shading every petal
      const petal = (n, r, len, w, c, off = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + off, x = L(0) + Math.cos(a) * r, y = 691 + Math.sin(a) * r * .82, cs = Math.cos(a), sn = Math.sin(a) * .86; d += `M${r1(x - sn * w)},${r1(y + cs * w)}Q${r1(x + cs * len - sn * w)},${r1(y + sn * len + cs * w)} ${r1(x + cs * len)},${r1(y + sn * len)}Q${r1(x + cs * len + sn * w)},${r1(y + sn * len - cs * w)} ${r1(x + sn * w)},${r1(y - cs * w)}Z`; } return path(d, { fill: c, stroke: darken(fl, .34), 'stroke-width': .8, 'stroke-linejoin': 'round' }); };
      const leaf = s => path(`M${L(s * 7)},693Q${L(s * 12)},686 ${L(s * 18.4)},690Q${L(s * 13)},697 ${L(s * 7)},693Z`, { fill: '#6fb37a', stroke: '#2f5c42', 'stroke-width': .9 }) + ln(`M${L(s * 8)},692.6L${L(s * 16)},690.4`, '#2f5c42', .8, { opacity: .7, pen: false }) + path(disc(L(s * 13.4), 684.4, 1.7), { fill: lighten(fl, .3), stroke: darken(fl, .34), 'stroke-width': .7 });
      let st = ''; for (let k = -.94; k < .96; k += .075) st += `M${r1(L(k * hw))},${r1(T + 5.4 + 2.4 * (1 - k * k))}v1.5M${r1(L((k + .037) * hw))},${r1(T + 8.4 + 2.2 * (1 - k * k))}v1.5`;
      return instep(env, P([[-aw - 1, 662], [0, 658], [aw + 1, 662], [aw * .8, 680], [0, 685], [-aw * .8, 680]]), it.c1) + shoeSole(ctx, F, 11.8, cloth, { line: mix(lineOf(cloth), '#5a4a3a', .4), extra: evenLine(st, '#b3a68c', 1, {}) })
        + shoeUpper(ctx, F, upper, col, leaf(-1) + leaf(1) + petal(7, 3.4, 5.4, 2.6, lighten(fl, .28), .2) + petal(6, 1.8, 4, 2.2, fl, .6) + circ(L(0), 691, 1.9, { fill: gold, stroke: darken(gold, .4), 'stroke-width': .7 }), { pat: it.patUrl, flat: true, low: 700 })
        + path(P([[-aw - 1.6, 667], [-aw + 1, 676.4], [-aw * .5, 682], [0, 683.6], [aw * .5, 682], [aw - 1, 676.4], [aw + 1.6, 667]], false), { fill: 'none', stroke: gold, 'stroke-width': 1.9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    }) },
  { id: 'boat', name: '复古船鞋', c1: '#9c6a3c', pat: 'none', pc: '#ffffff', tags: ['preppy', 'summer', 'casual', 'vintage'],
    draw: (env, it) => shoePair(env, it, F => {
      const { ctx } = env, { hw, aw, P, LP, L } = F, col = it.c1, lc = lineOf(col), raw = '#ecd9b0', T = 701.4, sole = '#f8f2e4';
      const upper = lowUpper(F, 658, T, [[aw - 2, 664], [0, 667], [-aw + 2, 664]]);
      // hand-sewn: a plug set in with thick rawhide stitches, a lace of the same threaded round the collar and tied in front
      const plug = [[-hw + 9.6, 670, 1], [-hw + 7, 681], [-hw * .5, 691], [0, 694], [hw * .5, 691], [hw - 7, 681], [hw - 9.6, 670, 1]], run = pathRuns(pathCubics(P(plug, false))[0], 3.4); let st = '';
      for (const r of run) for (let i = 1; i < r.length - 1; i += 1) { const p = r[i]; st += `M${r1(p.x - p.ty * 2)},${r1(p.y + p.tx * 2)}L${r1(p.x + p.ty * 2)},${r1(p.y - p.tx * 2)}`; }
      const flap = P([[-aw + 2, 662, 1], [-aw * .5, 657.4], [0, 655.4], [aw * .5, 657.4], [aw - 2, 662, 1], [7.4, 678], [0, 680.6], [-7.4, 678]]);
      const cord = d => path(d, { fill: 'none', stroke: lineOf(raw), 'stroke-width': 3.6, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: raw, 'stroke-width': 2, 'stroke-linecap': 'round' });
      return instep(env, P([[-aw - 1, 656], [0, 651], [aw + 1, 656], [aw - 3, 668], [0, 672], [-aw + 3, 668]]), it.c1) + shoeSole(ctx, F, 11.4, sole, { line: mix(lineOf(sole), lc, .4), extra: ln(LP([[-hw - 1, T + 5.6], [0, T + 8.2], [hw + 1, T + 5.6]], false), darken(sole, .34), 1.1, { pen: false }) + evenLine(Array.from({ length: 13 }, (_, i) => `M${r1(L(-hw + 2 + i * (hw * 2 - 4) / 12))},${FLOOR - 3}v3`).join(''), darken(sole, .45), 1.1, { opacity: .7 }) })
        + shoeUpper(ctx, F, upper, col, path(P([...plug, [0, 667]]), { fill: lighten(col, .08) }) + ln(P(plug, false), lc, 1.8, { pen: false }) + evenLine(st, lineOf(raw), 2.4, { opacity: .8 }) + evenLine(st, raw, 1.4, {}) + toeLight(F, 697, col, 'leather') + both(s => cord(`M${L(s * (aw + 6))},669Q${L(s * (aw + 2))},665.6 ${L(s * (aw - 1.4))},664.4`)), { pat: it.patUrl })
        + paint(ctx, flap, lighten(col, .06), { sw: 1.9, edge: .7, shade: false, noMask: true }) + circ(L(-5), 668, 1.8, { fill: '#caa24e', stroke: lineOf('#caa24e'), 'stroke-width': 1 }) + circ(L(5), 668, 1.8, { fill: '#caa24e', stroke: lineOf('#caa24e'), 'stroke-width': 1 }) + cord(`M${L(-5)},668L${L(5)},668`) + laceBow(F, 669.4, raw, .86);
    }) },
);

/* ---- wear_head.js ---- */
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

/* ---- wear_acc.js ---- */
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

/* ---- scene_kit.js ---- */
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

/* ---- scenes.js ---- */
/* ===== scenes.js — backgrounds (viewBox 0 0 400 500) ===== */
const SCENES = [], SCENE_ORDER = ['dreamy', 'sakura', 'starry', 'beach', 'room', 'city', 'forest', 'runway', 'snow', 'candy', 'campus', 'workshop', 'newyear'];
function sceneDef(id, name, tags, draw) { SCENES.push({ id, name, tags, draw }); SCENES.sort((a, b) => SCENE_ORDER.indexOf(a.id) - SCENE_ORDER.indexOf(b.id)); }
/* o.part: 'still' (the painting) or 'live' (what moves over it); both together if left out */
function renderScene(id, P = 'bg', o = {}) {
  const sc = SCENES.find(s => s.id === id) || SCENES[0];
  const vb = o.viewBox || '0 0 400 500', q = sc.draw(P + '-' + sc.id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid slice"${o.wh ? ` width="${o.wh[0]}" height="${o.wh[1]}"` : ''}${o.noAnim ? '' : ' class="scene"'}>${o.part === 'still' ? q.still : o.part === 'live' ? q.liveDefs + q.live : q.still + q.live}</svg>`;
}
function sparkles(n, seed, area, col = '#fff', cls = 'tw') {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = area[0] + r() * area[2], y = area[1] + r() * area[3], sz = 1.5 + r() * 3.5;
    s += path(starD(x, y, sz, .35, 4), { fill: col, class: cls, style: `animation-delay:${(r() * 3).toFixed(2)}s` });
  }
  return s;
}
function falling(n, seed, shape, cls = 'fall') {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = r() * 400, y = r() * 480, d = (6 + r() * 7).toFixed(1), dl = (-r() * 12).toFixed(1);
    s += `<g class="${cls}" style="animation-duration:${d}s;animation-delay:${dl}s"><g transform="translate(${r1(x)},${r1(y)}) rotate(${Math.round(r() * 360)})">${shape(r)}</g></g>`;
  }
  return s;
}

/* ---- scenes_park.js ---- */
/* ===== scenes_park.js — backgrounds out of doors: cherry park, campus ===== */
sceneDef('campus', '常春藤校园', ['preppy', 'classic', 'vintage', 'autumn', 'office'], P => {
  const { nl, p, l, pen, sh, cel, within, grad, rad, rect, pile, ivyLeaf, mapleLeaf, mapleVeins, foliage, clump, clumpD, bricks, arch, quoins, blades, cloud, done } = sceneKit(P);
  const stone = '#eadfc9', stoneHi = '#f8f1e1', stoneSh = '#cdbfa8', brick = '#c08773', brickT = ['#b67a68', '#cb9580', '#b98271', '#d3a18b'], joint = '#ecd3bf', green = ['#5e8a55', '#6f9b5c', '#86ad68', '#9bbd74'];
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#b4dcee'], [.16, '#dceff0'], [.3, '#fdf3dd']]));
  s += cloud(214, 52, 1.05) + cloud(116, 26, .62, .8) + cloud(376, 40, .7, .85);
  /* ---- far: the clock tower and the park behind the hall, pale, no line ---- */
  s += nl('M284,120V46L303,14L322,46V120Z', '#dccdc4') + nl('M303,14L322,46V120H304Z', '#cfbfc0', { opacity: .7 }) + nl('M281,46H325V51H281ZM284,72H322V75H284Z', '#c6b5b2') + nl('M302.2,4h1.6v12h-1.6z', '#c6b5b2')
    + circ(303, 61, 7.6, { fill: '#fdf8ea', stroke: '#b7a5a4', 'stroke-width': 1.4 }) + ln('M303,61V56.4M303,61L306.4,62.6', '#8f7d80', 1.2, { pen: false }) + nl('M298,82q5,-7 10,0v16h-10z', '#b7a5a8');
  s += nl(clumpD(356, 96, 34, 26, 4), '#c3d3ab') + nl(clumpD(392, 88, 30, 30, 5), '#b3c79f') + nl(clumpD(250, 104, 34, 20, 6), '#c9d8b2') + nl(clumpD(170, 100, 30, 26, 8), '#bfd0a8');
  /* ---- the hall: a gabled wing on the left, the long side with its slate roof on the right ---- */
  const roof = 'M140,112L156,76H410V112Z', main = rect(140, 110, 270, 300), wing = 'M-10,410V112L67,38L144,112V410Z';
  let slate = ''; for (let y = 82, i = 0; y < 112; y += 7, i++) { slate += `M140,${y}H410`; for (let x = 140 + (i % 2) * 7; x < 410; x += 14) slate += `M${x},${y - 7}v7`; }
  s += cel(roof, '#8e98a8', nl(rect(140, 76, 270, 9), '#a6afbc', { opacity: .7 }) + path(slate, { fill: 'none', stroke: '#6f7888', 'stroke-width': .9, opacity: .6 }) + sh('M140,112L156,76H176L160,112Z', .14));
  s += cel(main, grad('wall', [[0, '#c9917c'], [.5, brick], [1, '#b57d6b']]), bricks(140, 110, 270, 292, 5, brickT, joint) + ell(214, 262, 150, 190, { fill: rad('pool', [[0, '#fff3dc', .62], [.6, '#fff0d8', .26], [1, '#fff0d8', 0]]) }) + sh('M140,110H172L160,150V410H140Z', .13));
  s += p(rect(138, 107, 272, 8), stone, 1.1) + nl(rect(138, 107.6, 272, 2.6), stoneHi) + sh(rect(140, 115, 270, 4), .13);
  s += p(rect(140, 306, 270, 6), stone, 1) + nl(rect(140, 306.4, 270, 1.8), stoneHi) + sh(rect(140, 312, 270, 3), .11);
  s += cel(wing, grad('wing', [[0, '#cf9a84'], [.6, '#c38a75'], [1, '#b7806d']]), bricks(-10, 38, 156, 366, 9, brickT, joint) + sh('M110,79L144,112V410H124V112Z', .07));
  // coping stones up the gable, a finial, the string course
  s += p('M-14,118L67,36L148,118L142,124L67,50L-8,124Z', stone, 1.2) + nl('M-12,117L67,38L74,45L67,41.4L-9,120Z', stoneHi) + l('M8,96l5,6M28,76l5,6M48,56l5,6M86,56l-5,6M106,76l-5,6M126,96l-5,6', .9, .5) + p('M62,40V30q5,-10 10,0V40Z', stone, 1.1) + sh('M-8,124L67,50L142,124L142,131L67,57L-8,131Z', .12);
  s += p(rect(-10, 336, 156, 7), stone, 1) + nl(rect(-10, 336.4, 156, 2), stoneHi) + sh(rect(-10, 343, 154, 3.4), .12);
  /* ---- the library window: tracery, leaded lights, shelves and a lamp inside ---- */
  const wx = 25, ww = 84, wy = 108, wh = 214, glass = arch(wx, wy, ww, wh);
  s += sh(arch(wx - 6, wy - 6, ww + 18, wh + 12), .13) + p(arch(wx - 9, wy - 12, ww + 18, wh + 16), stone, 1.2) + quoins(wx - 8, 190, 326, -1, stone) + quoins(wx + ww + 8, 190, 326, 1, stone) + nl(arch(wx - 6.4, wy - 8.6, ww + 9, wh + 9), stoneHi, { opacity: .8 });
  let lead = ''; for (let k = -8; k < 30; k++) lead += `M${wx},${wy + k * 13}l${ww},${ww * .72}M${wx + ww},${wy + k * 13}l${-ww},${ww * .72}`;
  let shelf = '', books = pile(); const rb = rng(8), spine = ['#b8604f', '#4f6b8e', '#6f9063', '#d8a75a', '#8a5a7c', '#e4d3b0'];
  for (let y = 222; y < 326; y += 26) { shelf += rect(wx, y, ww, 2.6); for (let x = wx + 2; x < wx + ww - 3;) { const w = 3 + rb() * 3.4, h = 13 + rb() * 7; if (rb() > .13) books.add(spine[Math.floor(rb() * 6)], rect(x, y - h, w, h)); x += w + .5; } }
  s += cel(glass, grad('glass', [[0, '#7fa6b4'], [.42, '#9fb9b4'], [.62, '#d9b98a'], [1, '#b98a63']]), books.out({ opacity: .72 }) + nl(shelf, '#8a5f45') + circ(68, 232, 46, { fill: rad('lamp', [[0, '#ffeeb4', .95], [.35, '#ffe08e', .5], [1, '#ffd98a', 0]]) })
    + nl('M56,236h24l-5,-13h-14z', '#7da07a') + nl('M66.6,236h2.8v14h-2.8z', '#a5764e') + nl(rect(56, 249, 24, 3), '#8a5f45') + nl(`M${wx},${wy + 20}L${wx + 62},${wy - 8}L${wx + 26},${wy + wh}H${wx - 6}Z`, '#ffffff', { opacity: .2 }) + nl(`M${wx + 70},${wy}L${wx + 80},${wy}L${wx + 46},${wy + wh}H${wx + 38}Z`, '#ffffff', { opacity: .16 }) + path(lead, { fill: 'none', stroke: '#5d6a6a', 'stroke-width': .7, opacity: .5 }) + sh(arch(wx, wy, ww, wh) + arch(wx + 4, wy + 6, ww + 10, wh + 10), .3, { 'fill-rule': 'evenodd' }), 1.1);
  const mull = d => path(d, { fill: 'none', stroke: '#6a483c', 'stroke-width': 7, 'stroke-linecap': 'butt' }) + path(d, { fill: 'none', stroke: stone, 'stroke-width': 4.8, 'stroke-linecap': 'butt' }) + path(d, { fill: 'none', stroke: stoneHi, 'stroke-width': 1.5, transform: 'translate(-1.2,0)' });
  s += within(glass, mull(`M53,322V170C53,150 60,140 67,130C74,140 81,150 81,170V322`) + mull('M53,172C53,150 44,138 22,124M81,172C81,150 90,138 112,124') + mull('M25,206H109M25,268H109') + circ(67, 141, 8, { fill: '#a9c4c4', stroke: '#6a483c', 'stroke-width': 6 })
    + circ(67, 141, 8, { fill: 'none', stroke: stone, 'stroke-width': 4 }) + circ(66.2, 140.4, 8.6, { fill: 'none', stroke: stoneHi, 'stroke-width': 1.2 }) + pen('M67,135.6V146.4M61.6,141H72.4', 1.1, .7));
  s += p(rect(12, 321, 110, 8), stone, 1.2) + nl(rect(12, 321.4, 110, 2.6), stoneHi) + sh('M14,329h106l-3,4h-100z', .13);
  /* ---- the door: oak leaves, iron hinges, a lantern beside it and the college shield above ---- */
  const dx = 304, dw = 74, dy = 196, dh = 196, oak = arch(dx, dy, dw, dh);
  s += sh(arch(dx - 6, dy - 7, dw + 20, dh + 8), .13) + p(arch(dx - 10, dy - 13, dw + 20, dh + 13), stone, 1.2) + quoins(dx - 9, 272, 390, -1, stone) + quoins(dx + dw + 9, 272, 390, 1, stone) + nl(arch(dx - 7, dy - 9.4, dw + 11, dh + 9), stoneHi, { opacity: .8 });
  let boards = ''; for (let x = dx + 9.4; x < dx + dw; x += 9.2) boards += `M${r1(x)},${dy}V${dy + dh}`;
  const hinge = (y, s2) => { const x = s2 > 0 ? dx : dx + dw, X = d => x + s2 * d; return path(`M${X(0)},${y - 2.6}H${X(15)}Q${X(20)},${y - 9} ${X(25)},${y - 5}Q${X(22)},${y - 1} ${X(29)},${y}Q${X(22)},${y + 1} ${X(25)},${y + 5}Q${X(20)},${y + 9} ${X(15)},${y + 2.6}H${X(0)}Z`, { fill: '#4a3f42' }) + circ(X(6), y, .9, { fill: '#a89a92' }) + circ(X(13), y, .9, { fill: '#a89a92' }); };
  s += cel(oak, grad('oak', [[0, '#8a5d42'], [1, '#a06d4c']]), l(boards, 1.1, .5, '#5a3a2a') + nl(`M${dx},${dy}h9v${dh}h-9z`, '#b98560', { opacity: .4 }) + pen(`M${dx + 14},300Q${dx + 16},320 ${dx + 14},340M${dx + 51},330Q${dx + 49},350 ${dx + 52},372M${dx + 23},352Q${dx + 25},364 ${dx + 23},378`, 1.1, .4, '#5a3a2a') + hinge(286, 1) + hinge(286, -1) + hinge(356, 1) + hinge(356, -1)
    + l(`M${dx + dw / 2},${dy}V${dy + dh}`, 2, .9, '#4a2f24') + sh(oak + arch(dx + 5, dy + 8, dw + 10, dh + 10), .18, { 'fill-rule': 'evenodd' }));
  s += [-1, 1].map(k => circ(dx + dw / 2 + k * 7, 322, 4, { fill: 'none', stroke: '#6b4a1e', 'stroke-width': 2.6 }) + circ(dx + dw / 2 + k * 7, 322, 4, { fill: 'none', stroke: '#e0b45a', 'stroke-width': 1.3 })).join('');
  s += cel('M326,146H356V163Q356,175 341,182Q326,175 326,163Z', '#33466f', nl('M341,146H356V182H341Z', '#a33a45') + nl('M326,155.6H356V159.6H326Z', '#f0d9a2') + sh('M350,146h8v40h-20z', .14), 1.2) + g(ell(341, 170, 3.6, 3, { fill: '#fff6e0' }) + circ(336.6, 166, 1.5, { fill: '#fff6e0' }) + circ(339.6, 163.8, 1.6, { fill: '#fff6e0' }) + circ(342.8, 163.8, 1.6, { fill: '#fff6e0' }) + circ(345.6, 166, 1.5, { fill: '#fff6e0' }));
  // steps down to the path
  for (const [i, y] of [[0, 388], [1, 397], [2, 406]]) s += p(rect(dx - 12 - i * 7, y, dw + 24 + i * 14, 9.4), i ? stone : stoneSh, 1.1) + nl(rect(dx - 11.4 - i * 7, y + .6, dw + 22.8 + i * 14, 2.6), stoneHi) + sh(rect(dx - 12 - i * 7, y + 6.4, dw + 24 + i * 14, 3), .1);
  // lantern on its bracket
  s += circ(284, 252, 30, { fill: rad('glow', [[0, '#ffeaa6', .85], [1, '#ffeaa6', 0]]) }) + path('M294,232H286Q280,232 280,238', { fill: 'none', stroke: '#3f3739', 'stroke-width': 2.4, 'stroke-linecap': 'round' }) + p('M275,246L278,240H288L291,246Z', '#4a4245', 1) + p('M276.4,246H289.6L287.6,264H278.4Z', '#ffe9a0', 1.2) + l('M283,246V264M277.4,254H288.6', 1, .8, '#3f3739') + p('M278,264H288L286,268H280Z', '#4a4245', 1) + ell(283, 257, 2, 3.6, { fill: '#fffbe2' });
  /* ---- ivy: up the corner between wing and hall, along the coping, round the window and the door ---- */
  const rv = rng(21), spots = [], vine = (pts, n, w, a, b) => { for (let i = 0; i < n; i++) { const t = (i + rv() * .8) / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, u = i / n, sp = lerp(a, b, u) * w; spots.push([lerp(pts[k][0], pts[k + 1][0], f) + (rv() - .5) * 2 * sp, lerp(pts[k][1], pts[k + 1][1], f) + (rv() - .5) * 1.5 * sp, 4.6 + rv() * 3.6, Math.PI + (rv() - .5) * 1.9]); } };
  vine([[148, 410], [146, 330], [150, 250], [144, 180], [150, 128], [178, 112]], 150, 13, 1.5, .5); vine([[140, 190], [128, 140], [104, 90], [80, 66]], 62, 9, 1, .45); vine([[146, 290], [132, 262], [126, 214]], 28, 8, 1, .4);
  vine([[160, 116], [206, 110], [262, 114], [300, 112]], 58, 8, 1.1, .4); vine([[404, 410], [398, 320], [402, 230], [392, 150], [404, 112]], 96, 12, 1.4, .8); vine([[396, 214], [378, 190], [360, 184]], 24, 7, 1, .4); vine([[-4, 400], [2, 330], [-2, 240], [6, 170], [22, 118]], 70, 10, 1.3, .5);
  s += sh(spots.filter((q, i) => i % 3 === 0).map(([x, y, z, a]) => ivyLeaf(x + 3, y + 4, z, a)).join(''), .12) + foliage(spots, [green[0], [green[0], green[1]], [green[1], '#7a9d52'], [green[2], green[1], '#b5744a'], [green[3], green[2], '#c98a52', green[3]]], ivyLeaf, '#3f5c40', .7);
  /* ---- along the wall: box hedge with asters, a bicycle against it ---- */
  s += nl(rect(-10, 400, 300, 20), '#94805e') + sh('M-10,400H290V408H-10Z', .12);
  for (const [x, y, rx, ry, q] of [[4, 392, 26, 22, 31], [48, 394, 28, 20, 32], [96, 393, 27, 21, 33], [140, 395, 25, 19, 34], [184, 397, 26, 17, 35], [228, 397, 25, 18, 36], [262, 398, 18, 15, 37]]) s += clump(x, y, rx, ry, q, ['#7fa565', '#a3c17c', '#4d7248'], 1.1);
  const as = rng(12), fl = pile(); let eyes = ''; for (let i = 0; i < 38; i++) { const x = as() * 270 - 4, y = 386 + as() * 20, z = 2.1 + as() * 1; for (let k = 0; k < 5; k++) { const a = k * 1.257 + as(); fl.add(['#e9dcf4', '#fff8ef', '#c9a9d9'][i % 3], `M${r1(x + Math.cos(a) * z + 1.3)},${r1(y + Math.sin(a) * z)}a1.3,1.3 0 1,0 -2.6,0a1.3,1.3 0 1,0 2.6,0z`); } eyes += `M${r1(x + 1)},${r1(y)}a1,1 0 1,0 -2,0a1,1 0 1,0 2,0z`; }
  s += fl.out() + nl(eyes, '#eab84e');
  const wheel = (x, y) => { let q = ''; for (let i = 0; i < 12; i++) { const a = i * .5236; q += `M${x},${y}L${r1(x + Math.cos(a) * 23)},${r1(y + Math.sin(a) * 23)}`; } return path(q, { stroke: '#8f8a8a', 'stroke-width': .7, fill: 'none' }) + circ(x, y, 24, { fill: 'none', stroke: '#3a3033', 'stroke-width': 4 }) + circ(x, y, 21.4, { fill: 'none', stroke: '#d8d2c8', 'stroke-width': 1.2 }) + circ(x, y, 3, { fill: '#c9c2b8', stroke: '#3a3033', 'stroke-width': 1.1 }); };
  const tube = (d, c = '#3f6a66', w = 3) => path(d, { fill: 'none', stroke: '#2b2f33', 'stroke-width': w + 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: '#fff', 'stroke-width': .8, 'stroke-linecap': 'round', opacity: .4, transform: 'translate(-.6,-.7)' });
  /* ---- lawn, flagstones, fallen leaves ---- */
  const lawn = 'M0,420Q100,412 200,414T400,416V500H0Z';
  s += nl(lawn, grad('lawn', [[0, '#a7c577'], [.5, '#93b768'], [1, '#7fa65c']])) + path(blades(0, 400, 424, 7, 3, 90), { fill: '#8bb062' }) + path(blades(0, 400, 452, 8, 4, 60) + blades(0, 400, 480, 9, 6, 60), { fill: '#769d55', opacity: .8 }) + path(blades(0, 400, 440, 6, 7, 50) + blades(0, 400, 468, 7, 8, 50), { fill: '#b7d187', opacity: .8 });
  const walk = 'M150,412H252Q286,454 322,500H84Q118,452 150,412Z', X = (u, y) => lerp(201 - 51 - (y - 412) * .78, 201 + 51 + (y - 412) * .8, u), slabs = pile(), rs = rng(17); let gaps = '';
  for (let y = 412, h = 8.6, i = 0; y < 500; y += h, h *= 1.24, i++) {
    const y2 = Math.min(502, y + h), cuts = i % 2 ? [0, .16, .44, .7, 1] : [0, .3, .58, .84, 1]; gaps += `M${r1(X(0, y))},${r1(y)}H${r1(X(1, y))}`;
    for (let k = 0; k < cuts.length - 1; k++) { const a = cuts[k] + (k ? (rs() - .5) * .05 : 0), b = cuts[k + 1]; cuts[k] = a; slabs.add(['#efe4cd', '#e7dabf', '#f3ead7', '#e2d3b8', '#eadfca'][Math.floor(rs() * 5)], `M${r1(X(a, y))},${r1(y)}L${r1(X(b, y))},${r1(y)}L${r1(X(b, y2))},${r1(y2)}L${r1(X(a, y2))},${r1(y2)}Z`); if (k) gaps += `M${r1(X(a, y))},${r1(y)}L${r1(X(a, y2))},${r1(y2)}`; }
  }
  const edge = (u0, seed) => { const r = rng(seed); let d = ''; for (let y = 416; y < 502; y += 3 + r() * 5) d += blades(X(u0, y) - 3, X(u0, y) + 3, y, 4 + (y - 412) * .05, Math.floor(r() * 999), 3); return d; };
  s += cel(walk, '#eadcc2', slabs.out() + path(gaps, { fill: 'none', stroke: '#b9a385', 'stroke-width': 1.3, opacity: .85 }) + path(gaps, { fill: 'none', stroke: '#fffaf0', 'stroke-width': .8, opacity: .8, transform: 'translate(.9,1.1)' }) + pen('M176,452l8,5l3,7M236,470l7,3l9,-1M206,430l5,4', 1, .35, '#9a8468'), 0) + l('M150,412Q118,452 84,500M252,412Q286,454 322,500', 1.2, .55)
    + path(blades(148, 254, 415, 5, 14, 26) + edge(0, 61) + edge(1, 62), { fill: '#84a95c' }) + path(edge(0, 63) + edge(1, 64), { fill: '#a5c678' });
  s += g(sh('M-10,437Q50,431 124,439Q60,446 -10,437Z', .17) + wheel(16, 412) + wheel(88, 412) + tube('M16,412L38,412L31,382M38,412L74,384L31,386L16,412M88,412L72,374') + tube('M72,374L70,368Q76,364 82,368', '#c9c2b8', 2.2) + p('M22,378Q31,373 41,378Q40,383 31,382.4Q23,383 22,378Z', '#8a5636', 1.1) + circ(38, 412, 5.4, { fill: '#c9c2b8', stroke: '#2b2f33', 'stroke-width': 1.3 }) + l('M38,412l5,6M41,418h5', 1.6, 1, '#2b2f33')
    + p('M80,372H106L102,390H84Z', '#c99860', 1.2) + within('M80,372H106L102,390H84Z', l('M80,378H106M81,384H105M87,372L89,390M93,372V390M99,372L97,390', .9, .6)) + p('M84,372V364H92V372Z', '#a33a45', 1) + p('M92,372V361H98V372Z', '#33466f', 1) + p('M98,372L101,363L106,365L103,372Z', '#eadcb8', 1), { transform: 'translate(2,14)' });
  s += ell(201, 470, 92, 17, { fill: rad('spot', [[0, '#fffbe9', .8], [1, '#fffbe9', 0]]) });
  const fallen = [], rf = rng(33); for (let i = 0; i < 30; i++) { const y = 424 + Math.pow(rf(), .8) * 72; fallen.push([rf() * 400, y, 3 + (y - 420) * .045, rf() * 6.28]); }
  s += sh(fallen.map(([x, y, z, a]) => mapleLeaf(x + 1.4, y + 1.8, z, a)).join(''), .16) + foliage(fallen, [['#d9853f', '#c45c37'], ['#e8a94c', '#d9853f'], ['#b9503a', '#eab85a']], mapleLeaf, '#8a4a30', .7);
  /* ---- light: shafts from the upper left, and the shade of the bough scattered over the grass ---- */
  const beam = rad('beam', [[0, '#fff3cf', .5], [.55, '#fff3cf', .22], [1, '#fff3cf', 0]]), shade = [], rl = rng(77);
  for (let i = 0; i < 46; i++) { const y = 446 + rl() * 56; shade.push(mapleLeaf(-6 + rl() * rl() * 150, y, 7 + rl() * 8, rl() * 6.28)); }
  s += ell(96, 200, 46, 330, { fill: beam, transform: 'rotate(11 96 200)' }) + ell(212, 170, 34, 300, { fill: beam, opacity: .8, transform: 'rotate(11 212 170)' }) + sh(shade.join(''), .07);
  /* ---- close by: a maple bough reaching in over the corner ---- */
  const bough = [], rm = rng(52); for (const [x, y, n, q] of [[6, 14, 20, 30], [52, 8, 18, 24], [94, 10, 12, 18], [16, 50, 12, 18], [128, 2, 7, 12]]) for (let i = 0; i < n; i++) bough.push([x + (rm() - .5) * q * 2, y + (rm() - .5) * q * 1.2, 8 + rm() * 4.6, 2.4 + rm() * 1.5]);
  s += path('M-6,-2Q40,14 84,6T150,-4', { fill: 'none', stroke: '#5b3a2e', 'stroke-width': 4.4, 'stroke-linecap': 'round' }) + path('M10,4Q18,28 14,54', { fill: 'none', stroke: '#5b3a2e', 'stroke-width': 2.4, 'stroke-linecap': 'round' }) + foliage(bough, ['#a8442f', ['#c2562f', '#b84b33'], ['#d9772f', '#cf6530'], ['#e8983e', '#dc8234'], ['#f1b454', '#e8983e']], mapleLeaf, '#7a3424', .9) + path(bough.filter((q, i) => i % 5 === 4).map(q => mapleVeins(...q)).join(''), { fill: 'none', stroke: '#a8602c', 'stroke-width': .7, opacity: .8, 'stroke-linecap': 'round' });
  return done(s, falling(9, 41, r => path(mapleLeaf(0, 0, 4.6 + r() * 2, 0), { fill: ['#e08a3a', '#c95d34', '#eab04c'][Math.floor(r() * 3)], stroke: '#8a4a30', 'stroke-width': .6 })));
});
sceneDef('sakura', '樱花公园', ['nature', 'sweet', 'cute', 'casual', 'summer'], P => {
  const K = sceneKit(P), { nl, p, l, ellPath, pen, sh, cel, grad, glow, rect, pile, curve, land, limb, sag, cord, heap, blossom, dots, foliage, clumpD, rock, blades, oval, done } = K;
  const red = '#cb5a50', redHi = '#e58a76', redSh = '#a34343', ink2 = '#a65f74', pinks = [['#f3b4c6', '#f7c0cf'], ['#f9cad7', '#fbd6e0'], ['#fde4ea', '#fff0f3']];
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#b7ddef'], [.3, '#e0f0ef'], [.52, '#fdeee4']]));
  s += heap(292, 140, 190, 50, 3, ['#ffffff', '#f7f2f6', '#e6e0ee'], .9) + heap(62, 176, 150, 36, 8, ['#ffffff', '#f7f2f6', '#e9e2ee'], .85);
  /* ---- far: hills, a pagoda, trees in bloom across the water; pale, no line ---- */
  s += nl(land([[-10, 238], [40, 214], [96, 224], [160, 190], [222, 212], [300, 186], [360, 206], [410, 194]], 272), '#cfe0e3') + nl(land([[-10, 250], [60, 230], [140, 242], [230, 222], [320, 238], [410, 220]], 280), '#bfd7cc');
  let pag = nl('M65.2,92h1.6v24h-1.6zM62.6,98h6.8v1.6h-6.8zM63,102h6v1.6h-6zM63.4,106h5.2v1.6h-5.2z', '#b3a0b2');
  for (let i = 0; i < 5; i++) { const w = 17 + i * 3.6, y = 124 + i * 23; pag += nl(rect(66 - w * .56, y, w * 1.12, 16), '#e2d3d6') + nl(rect(66 - w * .4, y + 4, w * .2, 9) + rect(66 - w * .1, y + 4, w * .2, 9) + rect(66 + w * .2, y + 4, w * .2, 9), '#c3adba') + nl(`M${66 - w - 2},${y + 1}Q${66 - w * .6},${y - 2} ${66 - w * .42},${y - 10}H${66 + w * .42}Q${66 + w * .6},${y - 2} ${66 + w + 2},${y + 1}Q66,${y + 5} ${66 - w - 2},${y + 1}Z`, '#b5a2b4'); }
  s += pag;
  const far = pile(), rt = rng(4); for (let i = 0, x = -8; x < 412; i++, x += 19 + rt() * 8) far.add(['#f3cfd8', '#f8dfe4', '#efc4d0', '#fae9eb'][i % 4], clumpD(x, 244 - rt() * 12 - (i % 3) * 5, 19 + rt() * 8, 13 + rt() * 7, i + 2, 9));
  s += far.out() + nl(land([[-10, 260], [120, 256], [260, 259], [410, 255]], 275), '#b9d09a') + nl(rect(0, 262, 400, 5), '#8fab86', { opacity: .5 });
  /* ---- the pond, with the pink of the far bank in it ---- */
  s += nl(rect(0, 265, 400, 140), grad('water', [[0, '#ecd5da'], [.22, '#cfe0e0'], [.6, '#a9d3d8'], [1, '#86bfca']]));
  const mir = pile(), rm = rng(9); for (let i = 0; i < 22; i++) { const x = rm() * 400, y = 267 + rm() * 20, w = 14 + rm() * 30; mir.add(i % 2 ? '#f4cbd6' : '#e7b9c8', `M${r1(x - w)},${r1(y)}Q${r1(x)},${r1(y - 2.4)} ${r1(x + w)},${r1(y)}Q${r1(x)},${r1(y + 2.4)} ${r1(x - w)},${r1(y)}Z`); }
  s += mir.out({ opacity: .55 });
  /* ---- the red bridge: far rail, planked deck, near beam and rail with bronze caps ---- */
  const Y = x => 326 - 54 * (1 - ((x - 200) / 224) ** 2), band = (a, b) => { const q = [], t = []; for (let x = -20; x <= 420; x += 22) { q.push([x, Y(x) + a]); t.unshift([x, Y(x) + b]); } q[0][2] = q[q.length - 1][2] = t[0][2] = t[t.length - 1][2] = 1; return curve([...q, ...t]); }, post = (x, w, a, b) => rect(x - w / 2, Y(x) + a, w, b - a);
  for (const x of [84, 316]) s += nl(`M${x - 9},366q9,-3 18,0t18,0v5q-9,3 -18,0t-18,0z`, '#7fb3be', { opacity: .7 }) + p(rect(x - 9, Y(x), 6, 368 - Y(x)) + rect(x + 5, Y(x), 6, 368 - Y(x)), redSh, 1.1) + p(rect(x - 14, Y(x) + 22, 30, 5), redSh, 1.1);
  s += nl('M70,370q3,7 -1,12q5,6 0,12h9q4,-6 -1,-12q3,-6 0,-12zM86,370q3,7 -1,12q5,6 0,12h9q4,-6 -1,-12q3,-6 0,-12zM302,370q3,7 -1,12q5,6 0,12h9q4,-6 -1,-12q3,-6 0,-12zM318,370q3,7 -1,12q5,6 0,12h9q4,-6 -1,-12q3,-6 0,-12z', '#b5706f', { opacity: .45 }) + sh('M-20,346Q200,318 420,346V354Q200,332 -20,354Z', .08);
  let back = '', front = '', caps = ''; for (let x = -4; x < 420; x += 24) back += post(x, 2.6, -36, -6); for (let x = -16; x < 420; x += 24) front += post(x, 4, -36, 2);
  s += p(back, '#bb6660', .9) + p(band(-37, -33.6), '#c4706a', .9) + p(band(-6, 1), '#dcb097', 1) + l(Array.from({ length: 70 }, (_, i) => `M${i * 6 - 8},${r1(Y(i * 6 - 8) - 6)}l1.4,7`).join(''), .8, .4);
  s += cel(band(0, 11), red, nl(band(0, 2.6), redHi) + sh(band(7, 12), .14), 1.2) + p(front, red, 1.1) + nl(front.replace(/h4v/g, 'h1.2v').replace(/h-4Z/g, 'h-1.2Z'), redHi) + cel(band(-17, -13), red, nl(band(-17, -15.8), redHi), 1.1) + cel(band(-41, -35), red, nl(band(-41, -39), redHi) + sh(band(-37, -34), .12), 1.2);
  for (const x of [20, 104, 296, 380]) { const y = Y(x); caps += cel(rect(x - 4.6, y - 47, 9.2, 62), red, nl(rect(x - 4.6, y - 47, 2.6, 62), redHi) + sh(rect(x + 1.6, y - 47, 4, 62), .13), 1.2) + p(`M${x - 5.4},${y - 47}h10.8v-3.4h-10.8zM${x - 3.2},${y - 50.4}C${x - 8},${y - 55} ${x - 3.6},${y - 60} ${x},${y - 64.5}C${x + 3.6},${y - 60} ${x + 8},${y - 55} ${x + 3.2},${y - 50.4}Z`, '#8a9a7c', 1.1) + nl(`M${x - 3.4},${y - 53}q-1,-3 1.6,-6q-.4,3 .2,6z`, '#c4cfae'); }
  s += caps;
  // ripples and petals adrift
  s += pen('M8,352q14,-3 30,0M52,340q10,-2 22,0M120,356q18,-3 40,0M240,350q16,-3 34,0M300,340q12,-2 26,0M344,356q16,-3 40,0M170,338q12,-2 24,0', 1.5, .75, '#f4fbfa') + pen('M20,362q16,3 36,0M214,362q18,3 40,0M330,366q12,2 30,0', 1.3, .4, '#5f9aa6');
  const koi = (x, y, k, a, c1, c2) => g(nl('M-13,4Q0,11 14,5L24,10L20,3Z', '#5f9fac', { opacity: .55 }) + nl('M-15,0C-13,-6 -2,-7 8,-3L15,-1L23,-6Q21,0 23,5L15,1.4L8,3.4C-2,7 -13,6 -15,0Z', c1) + nl('M-5,-5l-3,-5q6,0 9,4.4zM-5,5l-3,5q6,0 9,-4.4z', c1, { opacity: .85 }) + nl('M-12,-2q3,-4 8,-3q1,4 -3,6q-4,1 -5,-3zM1,-4.6q5,0 8,2q-2,4 -6,4q-3,-2 -2,-6z', c2) + nl(dots([[-12.4, -2.4], [-12.4, 2.2]], .7), '#5a3b3b'), { transform: `translate(${x},${y}) scale(${k},${r2(k * .56)}) rotate(${a})`, opacity: .8 });
  s += koi(84, 350, .95, -24, '#fff3e6', '#e9764a') + koi(124, 364, .85, 160, '#ef8a55', '#fff3e6') + koi(258, 364, .95, 14, '#fff3e6', '#e9764a') + ln('M66,346a20,5 0 1,0 34,-2M238,366a22,5 0 1,0 40,-3', '#f4fbfa', 1.1, { opacity: .55, pen: false });
  const adrift = [], rp = rng(15); for (let i = 0; i < 46; i++) adrift.push([rp() * 400, 332 + rp() * 42, 1.7 + rp() * .9, 1.3 + rp() * .6]);
  s += nl(adrift.map(q => oval(...q)).join(''), '#fbd9e2');
  /* ---- near bank: grass, a stone edge, irises, stepping stones ---- */
  const bank = land([[-10, 382], [36, 376], [92, 384], [160, 392], [236, 391], [300, 383], [352, 376], [410, 380]]);
  s += sh(land([[-10, 388], [36, 382], [92, 390], [160, 398], [236, 397], [300, 389], [352, 382], [410, 386]], 396), .1);
  for (const [x, y, w, h, q] of [[10, 384, 34, 9, 1], [44, 381, 30, 8, 2], [76, 385, 32, 9, 3], [108, 389, 28, 8, 4], [136, 393, 30, 8, 5], [168, 395, 32, 8, 6], [232, 394, 34, 8, 7], [264, 391, 28, 8, 8], [292, 388, 32, 9, 9], [326, 384, 34, 9, 10], [360, 381, 30, 8, 11], [392, 383, 30, 9, 12]]) s += rock(x, y, w, h, q, ['#cfc7bd', '#ebe5da']);
  s += nl(bank, grad('grass', [[0, '#c4d98f'], [.4, '#a5c878'], [1, '#86b061']])) + nl(blades(0, 400, 392, 6, 3, 70), '#a3c474') + nl(blades(0, 400, 424, 7, 4, 60) + blades(0, 400, 456, 9, 6, 60) + blades(0, 400, 488, 10, 8, 50), '#7fa95a', { opacity: .75 }) + nl(blades(0, 400, 408, 6, 7, 50) + blades(0, 400, 440, 7, 9, 50) + blades(0, 400, 474, 8, 11, 50), '#cfe39d', { opacity: .85 });
  const step = (x, y, w, h, k) => { const q = [], r = rng(k); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; q.push([x + Math.cos(a) * w * (.92 + r() * .14), y + Math.sin(a) * h * (.9 + r() * .16)]); } const d = curve(q); return sh(curve(q.map(([u, v]) => [u + 2, v + h * .34])), .16) + cel(d, '#d6cec4', nl(curve(q.map(([u, v]) => [x + (u - x) * .86 - w * .06, y + (v - y) * .74 - h * .16])), '#ece6db') + l(`M${r1(x - w * .3)},${r1(y - h * .1)}q${r1(w * .2)},${r1(h * .3)} ${r1(w * .16)},${r1(h * .7)}M${r1(x + w * .3)},${r1(y - h * .5)}q${r1(w * .16)},${r1(h * .2)} ${r1(w * .3)},${r1(h * .1)}`, 1, .35), 1.1) + nl(blades(x - w, x + w, y + h * 1.05, 5 + h * .3, k + 40, 12), '#8ab265'); };
  s += step(207, 404, 22, 4.6, 21) + step(186, 421, 28, 6, 22) + step(214, 442, 36, 8, 23) + step(182, 468, 44, 10, 24) + step(224, 494, 50, 12, 25);
  const iris = (x, y, h, c) => pen(`M${x},${y}Q${x - 2},${y - h * .5} ${x + 1},${y - h}`, 1.7, 1, '#6f9a55') + p(`M${x + 1},${y - h}c-7,-3 -9,3 -7,7c4,-1 6,-3 7,-7c1,4 3,6 7,7c2,-4 0,-10 -7,-7c3,-5 2,-9 0,-11c-3,2 -3,6 0,11z`, c, .8) + nl(`M${x - 3.4},${y - h + 3.4}l2.4,-2.4l.6,1.6zM${x + 5.4},${y - h + 3.4}l-2.4,-2.4l-.6,1.6z`, '#f6cf5f');
  s += nl(blades(96, 134, 398, 30, 12, 15), '#86ac5c') + nl(blades(92, 130, 399, 22, 14, 10), '#a7c973') + iris(100, 398, 36, '#8f7cc4') + iris(114, 400, 28, '#a996d8') + iris(127, 399, 34, '#8f7cc4');
  /* ---- stone lantern ---- */
  const stone = '#cdc7bb', sHi = '#e9e4d8', lx = 45;
  s += sh(ellPath(lx + 9, 418, 30, 6), .17) + cel(`M${lx - 19},408H${lx + 19}L${lx + 22},418H${lx - 22}Z`, stone, nl(rect(lx - 22, 408, 44, 3), sHi) + sh(rect(lx + 6, 408, 20, 12), .13)) + cel(`M${lx - 6.6},356Q${lx - 5},384 ${lx - 9},408H${lx + 9}Q${lx + 5},384 ${lx + 6.6},356Z`, stone, nl(rect(lx - 6, 356, 3.4, 52), sHi) + sh(rect(lx + 2, 356, 10, 52), .13) + nl(`M${lx - 9},402q6,-7 11,-2q4,-3 8,2v8h-19z`, '#a9ba7e'));
  s += cel(`M${lx - 15},350H${lx + 15}L${lx + 10},357.4H${lx - 10}Z`, stone, nl(rect(lx - 15, 350, 30, 2), sHi) + sh(rect(lx + 4, 350, 14, 8), .13)) + glow(lx, 338, 34, 30, '#ffe7a4', .75) + cel(rect(lx - 11, 330, 22, 20), stone, nl(rect(lx - 6.4, 333, 12.8, 14), '#ffedb4') + nl(ellPath(lx, 342, 4, 5), '#fffbe4') + l(`M${lx},333V347M${lx - 6.4},340H${lx + 6.4}`, 1, .7) + path(rect(lx - 6.4, 333, 12.8, 14), { fill: 'none', stroke: '#6a483c', 'stroke-width': 1 }) + sh(rect(lx + 7, 330, 5, 20), .13));
  s += cel(`M${lx - 25},330Q${lx - 13},328 ${lx - 8},315H${lx + 8}Q${lx + 13},328 ${lx + 25},330Q${lx + 24},335 ${lx + 20},334.6H${lx - 20}Q${lx - 24},335 ${lx - 25},330Z`, stone, nl(`M${lx - 25},330Q${lx - 13},328 ${lx - 8},315h5q-3,12 -13,17z`, sHi) + sh(`M${lx + 2},314h10l16,18v4h-22z`, .13) + nl(`M${lx - 12},326q4,-6 9,-3q3,-5 7,-2q-1,6 -6,6q-5,3 -10,-1z`, '#a9ba7e')) + p(`M${lx - 5},315C${lx - 8},310 ${lx - 3},306 ${lx},301C${lx + 3},306 ${lx + 8},310 ${lx + 5},315Z`, stone, 1.1);
  /* ---- a bench with red felt, dango and tea ---- */
  const tree = [[338, 40], [346, 100], [358, 158], [372, 214], [376, 270], [370, 336], [374, 392], [364, 424], [336, 441, 1], [352, 442], [366, 440], [378, 452, 1], [392, 444], [412, 454, 1], [430, 440], [426, 336], [424, 256], [408, 194], [386, 134], [372, 90], [362, 40]], trunk = curve(tree);
  const bough = (pts, a, b) => limb(pts, a, b, 12), boughs = [bough([[268, 116], [244, 74], [250, 30]], 4, 1.6), bough([[212, 90], [196, 60], [200, 30]], 3, 1.2), bough([[370, 150], [342, 84], [346, 16]], 7, 4), bough([[386, 176], [396, 110], [420, 76]], 9, 6), bough([[396, 280], [360, 230], [330, 212]], 7, 1.6), bough([[392, 226], [336, 156], [268, 112], [196, 86], [128, 74]], 9.6, 1.8), bough([[40, 52], [70, 36], [104, 38]], 3, 1), bough([[-12, 34], [34, 48], [84, 76], [120, 110]], 7, 1.2)];
  s += boughs.map(d => p(d, '#8a6258', 1.3)).join('') + sh(ellPath(392, 448, 62, 9), .16) + cel(trunk, '#8d655a', nl(curve([[340, 40], [350, 100], [362, 158], [376, 214], [380, 270], [374, 336], [378, 392], [368, 424], [344, 440], [370, 436], [388, 398], [386, 336], [392, 270], [386, 214], [370, 156], [356, 100], [350, 40]]), '#b18a78', { opacity: .7 }) + sh(curve([[366, 40], [380, 100], [398, 160], [412, 214], [412, 270], [406, 336], [408, 398], [402, 452], [440, 452], [440, 40]]), .16)
    + pen('M382,412q8,3 17,1M386,388q7,3 13,0M378,354q9,3 16,1M384,334q6,2 12,-1M382,300q8,3 15,1M388,278q7,2 13,0M384,244q7,3 13,0M378,220q6,2 12,0M366,194q7,2 11,-1M394,424q8,3 15,0M392,366q5,2 9,0M356,150q6,2 10,-1', 1.5, .55, '#5a3a36') + pen('M362,438Q378,428 380,410M386,446Q392,434 391,420', 1.6, .6, '#5a3a36') + p(ellPath(392, 312, 5, 7.4), '#6e4a42', 1) + pen('M384,311q3,-9 9,-9.6', 1.2, .5, '#5a3a36'), 1.5);
  s += nl(blades(334, 412, 446, 8, 19, 26), '#8fb866') + nl(blades(330, 400, 449, 6, 20, 16), '#c4dc92');
  s += sh('M270,424L374,416V430L280,436Z', .17) + p(rect(276, 398, 6, 28) + rect(344, 395, 6, 26), '#9a6a4c', 1.1) + cel('M266,388L362,384.6V396L268,401Z', '#b98560', nl('M266,388L362,384.6V387.4L266,391Z', '#d6a67e')) + cel('M260,381L280,372L366,369V385L262,389Z', red, nl('M260,381L280,372L366,369V376Z', '#dd7365') + sh('M260,381L366,376V388L260,392Z', .1)) + cel('M262,384L316,382V402L263,404.6Z', red, sh('M302,380h16v26h-16z', .1) + l('M276,384v20M290,383v20', 1, .3) + nl('M262,398.6L316,396V398.6L262,401.4Z', '#f2d8a0'), 1.2);
  s += p('M298,377q13,4 28,0q-2,5.4 -14,5.8q-12,0 -14,-5.8z', '#f5ecd9', 1.1) + l('M294,374.6L300,374M327,372.4L336,371.6', 1.5, .9, '#b48450') + [['#f3a9bd', 0], ['#fff6e6', 1], ['#a9c47c', 2]].map(([c, i]) => circ(305 + i * 8, 373.4 - i * .5, 4.6, { fill: c, stroke: '#6a483c', 'stroke-width': 1 }) + circ(303.6 + i * 8, 371.8 - i * .5, 1.3, { fill: '#fff', opacity: .8 })).join('') + cel('M342,361h14l-1.8,12.4h-10.4z', '#7fa39a', nl('M342,361h4.4v13h-4.4z', '#a9c6bd') + nl('M342,361h14v2.6h-14z', '#c8dc94'), 1.1) + pen('M346,356q-2,-4 1,-7M352,356q-2,-4 1,-7', 1.2, .5, '#ffffff');
  /* ---- blossom: masses, then single flowers along their edges ---- */
  const dab = (L, n, seed) => { const r = rng(seed), q = pile(), t = ['#fbd5df', '#f6bccc', '#fdeaef', '#eea9bd', '#fff4f6']; for (const [x, y, rx, ry] of L) for (let i = 0; i < n * rx * ry / 1000; i++) { const a = r() * 6.283, k = Math.sqrt(r()) * .94, v = Math.sin(a) * k; q.add(t[Math.floor((v * .4 + .5) * 2.2 + r() * 1.9) % 5 === 4 && v > .2 ? 3 : Math.floor((v * .4 + .5) * 2.2 + r() * 1.9) % 5], oval(x + Math.cos(a) * k * rx, y + v * ry, 2.4 + r() * 2.2, r() * 3.14)); } return q.out({ opacity: .9 }); };
  const mass = (L, k) => L.map(([x, y, rx, ry], i) => { const d = clumpD(x, y, rx, ry, k + i); return g(nl(d, '#f7c5d2') + nl(clumpD(x - rx * .2, y - ry * .3, rx * .74, ry * .64, k + i + 3), '#fcdde5') + sh(clumpD(x + rx * .3, y + ry * .66, rx * .9, ry * .6, k + i + 7), .1), { 'clip-path': K.ctx.clip(d) }); }).join('');
  const behind = [[372, 46, 62, 46], [300, 40, 60, 34], [236, 28, 58, 26], [170, 18, 52, 20], [398, 122, 34, 42], [26, 14, 66, 30], [-4, 60, 32, 34], [104, 14, 42, 18]], fore = [[386, 34, 52, 40], [322, 26, 52, 30], [256, 18, 52, 24], [190, 8, 52, 20], [402, 104, 28, 34], [30, 4, 62, 26], [-8, 48, 32, 28], [122, 2, 48, 15], [350, 78, 34, 21], [292, 58, 32, 17], [338, 204, 24, 13], [232, 76, 24, 12], [84, 66, 25, 14], [150, 72, 24, 11], [114, 106, 14, 8], [98, 34, 22, 11]];
  s += nl(behind.map(([x, y, rx, ry], i) => clumpD(x + 5, y + 9, rx, ry, 60 + i)).join(''), '#e9a6bb', { opacity: .92 }) + dab(behind.map(([x, y, rx, ry]) => [x + 3, y + 14, rx, ry]), 16, 5) + mass(fore, 80) + dab(fore, 30, 7);
  const rb = rng(23), fl = []; for (const [x, y, n, a, b] of [[354, 90, 12, 40, 18], [296, 68, 10, 36, 14], [396, 146, 7, 18, 18], [234, 82, 9, 32, 9], [160, 76, 9, 34, 8], [338, 208, 8, 26, 9], [86, 74, 9, 28, 11], [114, 108, 4, 12, 6], [16, 40, 9, 40, 10], [6, 82, 9, 22, 14], [54, 54, 5, 20, 8], [100, 36, 5, 22, 8], [188, 28, 7, 46, 8], [330, 40, 8, 52, 16], [260, 40, 6, 40, 9]]) for (let i = 0; i < n; i++) fl.push([x + (rb() - .5) * 2 * a, y + (rb() - .5) * 2 * b, 5.4 + rb() * 4, rb() * 6.28]);
  const heart = fl.map(([x, y]) => [x, y]);
  s += sh(fl.filter((q, i) => i % 2).map(([x, y, z, a]) => blossom(x + 1.6, y + 2.6, z, a)).join(''), .12) + foliage(fl, pinks, blossom, '#c07f95', .7) + path(heart.map(([x, y], i) => [0, 1, 2, 3, 4].map(k => { const a = i + k * 1.257; return `M${r1(x)},${r1(y)}l${r1(Math.cos(a) * 2.6)},${r1(Math.sin(a) * 2.6)}`; }).join('')).join(''), { fill: 'none', stroke: '#e79db1', 'stroke-width': .6 }) + nl(dots(heart, 1.3), '#de7f9a');
  /* ---- paper lanterns on a cord ---- */
  const at = sag(-10, 118, 334, 152, 26, 12); s += cord(at, '#7a4a46', 1.3);
  for (const [i, c] of [[1, '#fbe4e0'], [3, '#f6b9c4'], [10, '#fbe4e0']]) { const [x, y0] = at[i], y = y0 + 6, d = `M${r1(x - 6)},${r1(y)}C${r1(x - 15)},${r1(y + 5)} ${r1(x - 15)},${r1(y + 21)} ${r1(x - 6)},${r1(y + 26)}H${r1(x + 6)}C${r1(x + 15)},${r1(y + 21)} ${r1(x + 15)},${r1(y + 5)} ${r1(x + 6)},${r1(y)}Z`; s += l(`M${r1(x)},${r1(y0)}V${r1(y)}`, 1.2, 1) + glow(x, y + 13, 30, 28, '#fff0c4', .7) + cel(d, c, nl(ellPath(x - 3, y + 13, 7, 10), '#fffaf0', { opacity: .8 }) + l([4, 9, 14, 19, 23].map(k => `M${r1(x - 14)},${r1(y + k)}q14,3 28,0`).join(''), .8, .35) + sh(rect(x + 5, y - 2, 12, 32), .1), 1.2) + p(rect(x - 6.6, y - 2.6, 13.2, 3.6) + rect(x - 6.6, y + 25, 13.2, 3.6), redSh, 1) + nl(blossom(x, y + 13.5, 5, i), red) + l(`M${r1(x)},${r1(y + 28.6)}v9`, 1.6, .9, red); }
  /* ---- petals on the grass, the shade of the boughs ---- */
  const lie = [], rl = rng(31); for (let i = 0; i < 70; i++) { const y = 392 + Math.pow(rl(), .8) * 106; lie.push([rl() * 400, y, 1.9 + (y - 390) * .016, rl() * 3.14]); }
  s += nl(lie.map(q => oval(...q)).join(''), '#fbd3de', { stroke: '#dc9bb0', 'stroke-width': .5 }) + sh(curve([[250, 470], [268, 446], [306, 440], [338, 426], [410, 420], [410, 506], [236, 506], [262, 490]]) + Array.from({ length: 34 }, () => clumpD(262 + rl() * 140, 436 + rl() * 64, 4 + rl() * 9, 1.6 + rl() * 3, Math.floor(rl() * 99), 6)).join(''), .08, { 'fill-rule': 'evenodd' });
  s += nl(dots([[86, 428], [22, 444], [104, 462], [60, 474], [292, 474], [136, 446], [322, 490], [14, 484]], 2.6), '#f7d35c', { stroke: '#a88a2e', 'stroke-width': .7 }) + nl(dots([[30, 430], [70, 446], [118, 484], [270, 456], [88, 494], [250, 484]].flatMap(([x, y]) => [[x - 1.8, y], [x + 1.8, y], [x, y - 1.8], [x, y + 1.8]]), 1.4), '#fffdf6') + nl(dots([[30, 430], [70, 446], [118, 484], [270, 456], [88, 494], [250, 484]], 1), '#f0c04a');
  s += glow(200, 462, 100, 18, '#fffbe9', .7, .5) + glow(70, 120, 150, 260, '#fff6da', .34, .5);
  return done(s, falling(20, 21, r => path(oval(0, 0, 3 + r() * 1.4, 0), { fill: r() > .5 ? '#fbc9d6' : '#fde3ea', stroke: '#d98aa4', 'stroke-width': .5 })));
});
sceneDef('beach', '夏日海滩', ['summer', 'casual', 'sporty', 'nature'], P => {
  const K = sceneKit(P), { nl, p, l, ellPath, pen, sh, shIn, cel, grad, glow, rect, curve, land, limb, heap, blossom, dots, rock, done } = K;
  const wood = '#b98457', woodHi = '#d9aa7c', red = '#d9604f', cream = '#fbf0da', navy = '#3d5a86';
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#69c3ea'], [.26, '#aee0f3'], [.43, '#fdf0dc']]));
  /* ---- far: sun, heaped clouds, a headland with a lighthouse ---- */
  s += glow(64, 86, 170, 170, '#fffaf0', .95, .42) + circ(64, 86, 24, { fill: '#fff6d2' }) + circ(64, 86, 19, { fill: '#fffdf2' });
  s += heap(318, 216, 230, 104, 5, ['#ffffff', '#f4f7fc', '#d5e2f1']) + heap(214, 216, 150, 50, 12, ['#ffffff', '#f2f5fb', '#dbe6f2']) + heap(40, 216, 190, 60, 7, ['#fffdf6', '#f7f4f5', '#e2e2ee']) + heap(250, 70, 90, 17, 9, ['#ffffff', '#ffffff', '#e8f1f8'], .75) + heap(148, 40, 70, 13, 10, ['#ffffff', '#ffffff', '#e8f1f8'], .7);
  s += nl('M-10,217V190Q14,182 30,186T70,196Q96,202 118,214L122,217Z', '#a8cdb6') + nl('M-10,217V198Q20,194 44,202T96,214V217Z', '#8fbba6') + nl('M30,217q3,-9 12,-10q6,-6 14,1q9,0 12,9zM84,217q4,-6 10,-5q6,0 8,5z', '#c9b9a4');
  s += nl('M43.6,190L46,146H56L58.4,190Z', '#fffaf0') + nl('M45.4,157H56.6L57.2,168H44.8ZM44.2,179H57.8L58.4,190H43.6Z', '#e08c7e') + nl('M52.6,146H56L58.4,190H53.4Z', '#b9a9b8', { opacity: .4 }) + nl(rect(44, 143, 14, 3.4), '#9a8f98') + nl(rect(47, 134, 8, 9), '#fff2b8') + nl('M46,134.4L51,128L56,134.4Z', '#d8796c') + nl('M62,190h16v-11l-8,-6l-8,6z', '#f4e6d4') + nl('M60.4,180l9.6,-8l9.6,8l-1.4,1.6l-8.2,-6.6l-8.2,6.6z', '#c98678') + glow(51, 138, 17, 14, '#fff3b6', .8);
  /* ---- the sea: deep at the horizon, glass green by the shore ---- */
  s += nl(rect(0, 216, 400, 150), grad('sea', [[0, '#3fa3cc'], [.22, '#56bcd6'], [.6, '#7fd6db'], [1, '#c0efe6']])) + nl(rect(0, 215.4, 400, 1.6), '#eef9f8', { opacity: .7 });
  const wv = rng(6); let w1 = '', w2 = ''; for (let i = 0; i < 46; i++) { const y = 221 + Math.pow(wv(), 1.5) * 84, k = (y - 214) / 60, x = wv() * 400, L = 9 + k * 24; const d = `M${r1(x - L)},${r1(y)}q${r1(L * .5)},${r1(-1.6 * k - .6)} ${r1(L)},0t${r1(L)},0q${r1(-L * .5)},${r1(1.8 * k + .5)} ${r1(-L)},${r1(.6 * k)}t${r1(-L)},${r1(-.6 * k)}Z`; if (i % 3) w1 += d; else w2 += d; }
  s += nl(w1, '#d9f6f4', { opacity: .75 }) + nl(w2, '#2f8fb9', { opacity: .4 });
  let glit = ''; for (let i = 0; i < 30; i++) { const y = 219 + i * 2.7, h = 5 + wv() * 12 + i * .5; glit += `M${r1(66 - h + (wv() - .5) * 18)},${r1(y)}h${r1(h * 1.6)}v1.1h${r1(-h * 1.6)}z`; } s += nl(glit, '#fffbe4', { opacity: .8 });
  // sails
  s += nl('M300,232q18,4 36,0l-3,5q-15,3 -30,0z', '#2f8fb9', { opacity: .4 }) + p('M302,226H334L329,232.6H307Z', cream, 1) + nl('M303,228.4h30l-.8,1.6h-28.4z', red) + l('M317,226V178', 1.6, 1) + p('M319,181C332,194 337,208 338,222H319Z', cream, 1) + p('M315,186C308,198 303,210 301,222H315Z', red, 1) + l('M319,196q6,2 11,1M319,209q9,2 16,1', .8, .5) + sh('M330,199Q336,210 338,222H331Q333,210 330,199Z', .1);
  s += nl('M262,219h11l-2,3h-7zM267,200v18h7q-1,-10 -7,-18zM266,204q-4,6 -5,14h5z', '#fbfaf6', { opacity: .95 });
  /* ---- surf ---- */
  const foam = (y, a, seed, h) => { const r = rng(seed), t = [], b = []; for (let x = -12; x <= 414; x += 18) { const v = y + Math.sin(x * .021 + seed) * a + Math.sin(x * .057 + seed * 2) * a * .4; t.push([x, v + (r() - .5) * 1.6]); b.unshift([x, v + h * (.6 + r() * .9)]); } return curve([...t, ...b]); };
  s += nl(foam(281, 3.4, 3, 9), '#4fb7cc', { opacity: .55 }) + nl(foam(277, 3.4, 3, 5), '#f6fdfb') + nl(foam(311, 5, 1.4, 13), '#5fc0c9', { opacity: .55 }) + sh(foam(308, 5, 1.4, 12), .06) + nl(foam(304, 5, 1.4, 8), '#fbfffd');
  const shore = [[-12, 348], [40, 341], [96, 346], [150, 340], [206, 344], [262, 337], [318, 343], [370, 338], [412, 342]], sand = land(shore);
  s += nl(land(shore.map(([x, y]) => [x, y - 14 + Math.sin(x * .05) * 2])), '#e2f8ef') + nl(land(shore.map(([x, y]) => [x, y - 8 + Math.sin(x * .05 + 1) * 2.4])), '#ffffff') + nl(sand, '#d6b67f') + nl(land(shore.map(([x, y]) => [x, y + 3.4 + Math.sin(x * .05 + .6) * 2])), '#dfc08a') + nl(land(shore.map(([x, y]) => [x, y + 11 + Math.sin(x * .031) * 4])), grad('sand', [[0, '#f0d9a6'], [.4, '#f7e4b8'], [1, '#e9c98d']]));
  let bub = ''; for (let i = 0; i < 40; i++) bub += disc(wv() * 400, 331 + wv() * 10, .7 + wv() * 1.6); s += nl(bub, '#ffffff', { opacity: .8 });
  let rip = ''; for (let i = 0; i < 26; i++) { const y = 368 + Math.pow(wv(), .8) * 126, x = wv() * 390, L = 12 + (y - 360) * .16; rip += `M${r1(x)},${r1(y)}q${r1(L * .5)},${r1(-L * .13)} ${r1(L)},0t${r1(L)},0`; } s += path(rip, { fill: 'none', stroke: '#c99f62', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: .5 }) + path(rip, { fill: 'none', stroke: '#fff7dd', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: .8, transform: 'translate(1,1.6)' });
  let grit = ''; for (let i = 0; i < 90; i++) { const y = 362 + wv() * 136; grit += disc(wv() * 400, y, .5 + (y - 360) * .004); } s += nl(grit, '#b98d55', { opacity: .55 });
  /* ---- parasol, deck chair, cool box ---- */
  s += sh('M8,438Q60,424 132,432Q168,440 120,450Q56,458 10,450Z', .16);
  s += p('M66,446L87,262L91,262.6L71,447Z', cream, 1.1) + sh('M70,446L89.4,262L91,262.6L71,447Z', .14);
  const X = (a, b) => `M${a[0]},${a[1]}L${b[0]},${b[1]}`, bar = (a, b, w = 5, c = wood) => path(X(a, b), { stroke: '#6a483c', 'stroke-width': w + 2.2, 'stroke-linecap': 'round' }) + path(X(a, b), { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' }) + path(X([a[0] - .8, a[1] - 1], [b[0] - .8, b[1] - 1]), { stroke: woodHi, 'stroke-width': 1.3, 'stroke-linecap': 'round' });
  s += bar([70, 346], [122, 430], 4.4, '#a87248') + bar([112, 402], [66, 434], 4.4, '#a87248');
  const Le = t => [lerp(lerp(14, 22, t), lerp(22, 60, t), t), lerp(lerp(352, 402, t), lerp(402, 416, t), t)], Ri = t => [lerp(lerp(68, 78, t), lerp(78, 114, t), t), lerp(lerp(346, 394, t), lerp(394, 406, t), t)], strip = (u, v) => { const a = [], b = []; for (let i = 0; i <= 8; i++) { const A = Le(i / 8), B = Ri(i / 8); a.push([lerp(A[0], B[0], u), lerp(A[1], B[1], u)]); b.unshift([lerp(A[0], B[0], v), lerp(A[1], B[1], v)]); } a[0][2] = a[8][2] = b[0][2] = b[8][2] = 1; return curve([...a, ...b]); };
  s += cel(strip(0, 1), cream, [0, 2, 4, 6].map(i => nl(strip(i / 7, (i + 1) / 7), navy)).join('') + nl(strip(0, .1), '#fff', { opacity: .25 }) + sh('M8,392Q52,428 122,396V430H8Z', .12) + sh('M8,344H76L78,352L10,360Z', .1), 1.3);
  s += bar([12, 352], [70, 345.6]) + bar([14, 350], [64, 438]) + bar([60, 415], [10, 446]) + bar([56, 416], [118, 405]) + bar([10, 446], [68, 434], 3.6);
  s += sh('M100,442h46l8,6h-46z', .14) + cel('M96,408H140V442H100Q96,442 96,438Z', '#7cc4b6', nl(rect(96, 408, 5, 36), '#a9dfd2') + sh(rect(126, 406, 16, 40), .12) + nl(rect(96, 424, 44, 3), cream)) + cel('M93,398Q93,395 96,395H140Q143,395 143,398V409H93Z', cream, sh('M93,405H143V410H93ZM130,394h14v16h-14z', .1)) + path('M104,396Q104,386 118,386T132,396', { fill: 'none', stroke: '#6a483c', 'stroke-width': 4.6 }) + path('M104,396Q104,386 118,386T132,396', { fill: 'none', stroke: '#e6ded0', 'stroke-width': 2.4 }) + p(rect(114, 406, 9, 6), '#d8cdb8', .9);
  const can = (i, n) => { const t = i / n * 2 - 1; return [t * 78, 8 - (1 - t * t) * 3]; }, ribs = 7; let pan = '';
  for (let i = 0; i < ribs; i++) { const a = can(i, ribs), b = can(i + 1, ribs), m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 9]; pan += p(`M0,-50C${r1(a[0] * .62)},-46 ${r1(a[0] * .98)},-20 ${r1(a[0])},${r1(a[1])}Q${r1(m[0])},${r1(m[1])} ${r1(b[0])},${r1(b[1])}C${r1(b[0] * .98)},-20 ${r1(b[0] * .62)},-46 0,-50Z`, i % 2 ? cream : red, 1.2); }
  const dome = 'M0,-50C-48,-46 -76,-20 -78,8Q0,30 78,8C76,-20 48,-46 0,-50Z';
  s += g(p('M-78,8Q0,-10 78,8Q0,24 -78,8Z', '#a34a44', 1.2) + sh('M-78,8Q0,-10 78,8Q0,24 -78,8Z', .1) + l('M0,-10L-60,8M0,-10L-30,14M0,-10L30,14M0,-10L60,8', 1.2, .8) + pan + shIn(dome, 'M14,-54C46,-40 58,-14 56,20H84V-54Z', .13) + nl('M-6,-47C-36,-41 -58,-22 -64,1L-55,3C-51,-18 -33,-38 -6,-47Z', '#ffffff', { opacity: .35 }) + p('M-3,-50Q0,-60 3,-50Z', cream, 1.1), { transform: 'translate(88,270) rotate(-13)' });
  /* ---- a palm leaning in from the right ---- */
  const tk = [[404, 470], [392, 400], [376, 320], [364, 236], [362, 160], [372, 84]], trunk = limb(tk, 13, 6.4, 18), sp = K.spine(tk, 26); let ring = '';
  sp.forEach((q, i) => { if (i > 25) return; const w = lerp(13, 6.4, i / 26); ring += `M${r1(q.x - w)},${r1(q.y - 2)}q${r1(w)},${r1(w * .55)} ${r1(w * 2)},1`; });
  s += sh('M330,462Q370,452 412,456V474H350Z', .16) + cel(trunk, '#b48a63', nl(limb(tk.map(([x, y]) => [x - 5, y]), 5, 2.4, 14), '#d8b48c', { opacity: .8 }) + path(ring, { fill: 'none', stroke: '#7d583c', 'stroke-width': 1.3, opacity: .75 }) + sh(limb(tk.map(([x, y]) => [x + 9, y]), 8, 4, 14), .16), 1.4);
  /* ---- two boards stuck in the sand ---- */
  const board = 'M0,-118C9,-104 17,-60 17.4,-8C17.6,44 13,84 7,112H-7C-13,84 -17.6,44 -17.4,-8C-17,-60 -9,-104 0,-118Z';
  s += sh('M286,446L352,438L372,446L304,456Z', .16);
  s += g(cel(board, '#6fbcb4', nl('M-20,-46Q0,-58 20,-46V-26Q0,-38 -20,-26Z', cream) + nl(blossom(-4, 24, 12, .3, 1) + blossom(8, 54, 9, 1, 1) + blossom(-7, 74, 7, 2, 1), '#f7f3e4', { opacity: .95 }) + nl(dots([[-4, 24], [8, 54], [-7, 74]], 2), '#e9b14c') + sh('M6,-120C15,-60 15,40 6,114H20V-120Z', .13) + nl('M-9,-86C-14,-50 -14.6,20 -11,70L-9,70C-12,20 -11,-50 -9,-86Z', '#fff', { opacity: .6 }) + l('M0,-117V112', .9, .45)), { transform: 'translate(344,326) rotate(7)' });
  s += g(cel(board, cream, nl('M-11,-120h5v240h-5z', red) + nl('M-4,-120h3v240h-3z', navy) + nl('M-20,60Q0,70 20,60V120H-20Z', navy) + nl('M-20,54Q0,64 20,54V58Q0,68 -20,58Z', red) + sh('M6,-120C15,-60 15,40 6,114H20V-120Z', .12) + nl('M9,-84C14,-50 14,0 12,40L10,40C12,0 11,-50 9,-84Z', '#fff', { opacity: .9 }) + pawMark(6, -58, 5.4, red)), { transform: 'translate(308,334) rotate(-5) scale(.98)' });
  s += nl(curve([[290, 452], [298, 438], [312, 434], [326, 439], [340, 432], [356, 436], [370, 450], [340, 458]]), '#f2dcaa') + pen('M294,448Q302,438 314,437M332,440Q344,434 356,440', 1.2, .5, '#c99f62');
  /* ---- fronds ---- */
  const frond = (x, y, len, a, bend, n, [lit, dk], w = 1) => { const at = t => { const b = a + bend * t; const m = a + bend * t * .5; return [x + Math.cos(m) * len * t, y + Math.sin(m) * len * t, b]; }; let up = '', lo = ''; const r = rng(Math.round(len + a * 50 + 90));
    for (let i = 1; i <= n; i++) { const t = .1 + i / n * .88, [u, v, b] = at(t), L = len * .36 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .8 + .16)), .8) * (.86 + r() * .2); for (const k of [-1, 1]) { const c = b + k * lerp(1.12, .4, t), gx = Math.cos(c) * L, gy = Math.sin(c) * L + L * .26, e = Math.cos(b) * L * .13, f = Math.sin(b) * L * .13, d = `M${r1(u - e)},${r1(v - f)}Q${r1(u + gx * .46 + e)},${r1(v + gy * .3 + f)} ${r1(u + gx)},${r1(v + gy)}Q${r1(u + gx * .3 - e)},${r1(v + gy * .52 - f)} ${r1(u - e)},${r1(v - f)}Z`; if (k * Math.cos(b) < 0) up += d; else lo += d; } }
    const m = at(.5), e = at(1), o = { stroke: '#3f6a4a', 'stroke-width': .8 * w, 'stroke-linejoin': 'round' }; return nl(lo, dk, o) + nl(up, lit, o) + ln(`M${x},${y}Q${r1(2 * m[0] - (x + e[0]) / 2)},${r1(2 * m[1] - (y + e[1]) / 2)} ${r1(e[0])},${r1(e[1])}`, '#cddc86', 1.8 * w, { pen: false }); };
  const cx = 373, cy = 78, G = ['#7fbf68', '#569a57'], G2 = ['#66a85c', '#437f4d'];
  s += frond(cx, cy, 118, -1.1, -1.0, 15, G2) + frond(cx, cy, 100, -.5, .9, 13, G2) + frond(cx, cy, 132, -2.2, -.9, 16, G2) + frond(cx, cy, 104, 2.5, -.9, 14, G2) + frond(cx, cy, 96, .5, .9, 12, G2);
  s += [[364, 88], [378, 92], [371, 97]].map(([x, y]) => cel(ellPath(x, y, 7, 7.6), '#9a6a42', nl(ellPath(x - 2.4, y - 2.6, 3, 2.6), '#c69766') + sh(rect(x + 2, y - 9, 8, 18), .15), 1.1)).join('');
  s += frond(cx, cy, 136, 3.3, -.75, 17, G) + frond(cx, cy, 126, -2.62, -1.05, 17, G) + frond(cx, cy, 110, -1.7, -.7, 14, G) + frond(cx, cy, 108, 2.1, -.5, 14, G) + frond(cx, cy, 90, -.9, 1.2, 12, G);
  /* ---- small things in the sand ---- */
  const star5 = (x, y, z, a, c) => { const q = []; for (let i = 0; i < 10; i++) { const b = a + i * .6283, k = i % 2 ? .46 : 1; q.push([x + Math.cos(b) * z * k, y + Math.sin(b) * z * k * .74]); } const d = curve(q); return sh(curve(q.map(([u, v]) => [u + 1.6, v + 2])), .16) + p(d, c, 1.1) + nl(dots([0, 1, 2, 3, 4].flatMap(i => [.3, .56].map(k => [x + Math.cos(a + i * 1.2566) * z * k, y + Math.sin(a + i * 1.2566) * z * k * .74])), .9), '#fff1d6'); };
  const shell = (x, y, z, c) => sh(ellPath(x + 1.6, y + z * .5, z, z * .3), .15) + cel(`M${x},${y + z * .7}L${r1(x - z)},${r1(y - z * .1)}Q${r1(x - z * .9)},${r1(y - z * .8)} ${x},${r1(y - z * .86)}Q${r1(x + z * .9)},${r1(y - z * .8)} ${r1(x + z)},${r1(y - z * .1)}Z`, c, l([-.66, -.34, 0, .34, .66].map(k => `M${x},${r1(y + z * .7)}L${r1(x + z * k)},${r1(y - z * .8)}`).join(''), .8, .55) + nl(ellPath(x - z * .4, y - z * .4, z * .36, z * .3), '#fff', { opacity: .4 }), 1);
  s += star5(116, 474, 11, .3, '#e88f5f') + shell(142, 490, 8, '#f6c9bd') + shell(34, 474, 8.6, '#f8e2c0') + shell(352, 486, 6.4, '#e9d3e2') + rock(74, 488, 9, 4, 3, ['#cdbfb0', '#ece2d3'], .9) + rock(86, 491, 6, 3, 4, ['#b9aca4', '#ded3c8'], .9);
  // a sandcastle with a flag
  s += g(sh('M78,476Q120,466 160,474Q150,484 90,484Z', .15) + cel('M84,478Q86,460 94,458L96,440H106V452H114L115,430H129L130,452H136V442H146L147,460Q154,466 154,478Z', '#e9c88c', sh('M122,428H160V482H126Q130,456 122,452Z', .11) + nl('M84,478Q86,460 94,458L96,440h3l-1,22q-6,4 -7,16zM115,430h3v22h-3z', '#fbeac0', { opacity: .9 }) + nl('M117,452v-6q4,-5 8,0v6zM99,476v-8q5,-6 10,0v8z', '#a87d4c'), 1.2) + p('M96,440v-5h3v3h4v-3h3v5zM115,430v-5h3.6v3h7v-3h3.4v5zM136,442v-5h3v3h4v-3h3v5z', '#e9c88c', 1.1) + l('M122,425V407', 1.3, 1) + p('M122,407L135,411L122,415.4Z', red, 1) + nl(dots([[90, 470], [141, 468], [147, 473], [131, 474]], 1.2), '#c79f63'), { transform: 'translate(176,2)' });
  s += glow(200, 462, 104, 18, '#fffbe9', .75, .5);
  const gull = (x, y, k, d) => g(g(p('M-16,-3Q-8,-9 -1,-1Q7,-10 17,-5Q8,-5 2,2.6Q0,4 -2,2.4Q-8,-4 -16,-3Z', '#ffffff', 1) + nl('M-16,-3Q-13,-5 -10,-4.8L-12,-3.4ZM17,-5Q13,-7 10,-6.2L13,-5Z', '#6b7280'), { transform: `translate(${x},${y}) scale(${k})` }), { class: 'drift', style: `animation-delay:${d}s` });
  return done(s, gull(226, 112, .9, 0) + gull(196, 138, .6, -4) + gull(116, 124, .7, -8) + sparkles(9, 9, [170, 224, 104, 52], '#ffffff') + sparkles(4, 4, [0, 222, 30, 30], '#ffffff'));
});
sceneDef('forest', '魔法森林', ['nature', 'fantasy', 'cute', 'autumn'], P => {
  const K = sceneKit(P, { ink: '#4a3a3c' }), { I, nl, p, l, ellPath, pen, sh, cel, grad, lin, glow, rect, curve, land, limb, cord, frond, blossom, dots, oval, ivyLeaf, foliage, clump, clumpD, rock, blades, done } = K;
  const bark = '#93705a', barkHi = '#b99072', cream = '#fbf0dc', amber = '#ffd98a';
  let s = nl(rect(0, 0, 400, 500), grad('air', [[0, '#5f9f93'], [.3, '#93c9ae'], [.62, '#d8edbd'], [1, '#a9cf8f']])) + glow(206, 214, 210, 230, '#fdfbd6', .95, .5);
  /* ---- far: trunks standing in the light, pale, without a line ---- */
  const tk = (x, w, c, lean = 0) => nl(`M${x - w},410Q${x - w * .6},380 ${x - w * .5 + lean * .5},250T${x - w * .4 + lean},-4H${x + w * .4 + lean}Q${x + w * .5 + lean * .5},130 ${x + w * .5},260T${x + w},410Z`, c);
  s += [[128, 11, 5], [166, 7, -4], [232, 9, 6], [262, 13, -6], [318, 9, 4]].map(([x, w, q]) => tk(x, w, '#b5dbbd', q)).join('') + nl([[120, 20, 60, 34], [200, 6, 70, 24], [280, 22, 60, 34], [160, 372, 50, 16], [250, 374, 60, 18]].map((q, i) => clumpD(...q, 40 + i)).join(''), '#a9d4b2') + [[108, 14, 8], [288, 15, 8], [348, 18, -8]].map(([x, w, q]) => tk(x, w, '#8fc2a6', q)).join('') + nl(limb([[290, 140], [262, 104], [240, 90]], 4, 1.4) + limb([[112, 170], [140, 138], [158, 130]], 3.6, 1.2) + limb([[346, 210], [318, 176], [300, 170]], 4, 1.4), '#8fc2a6');
  s += nl([[90, 382, 44, 20], [150, 392, 40, 12], [300, 386, 52, 20], [360, 376, 44, 28], [236, 394, 40, 10]].map((q, i) => clumpD(...q, 50 + i)).join(''), '#7fb592') + [[136, 396, 40, -1.9, .5], [142, 396, 34, -1.3, .6], [268, 396, 40, -1.8, -.5], [262, 396, 34, -1.2, .8]].map(([x, y, L, a, b]) => frond(x, y, L, a, b, 9, ['#8fc59a', '#7db48f'], { ink: '#7db48f', w: .4, rib: '#a9d6ab', hang: .1 })).join('');
  /* ---- ground: moss, a worn path from the door to the ring ---- */
  s += nl(land([[-10, 404], [80, 400], [160, 396], [240, 396], [320, 402], [410, 396]]), grad('moss', [[0, '#b9d67c'], [.35, '#8fbb67'], [1, '#5b9159']])) + nl('M44,416Q96,414 128,428T206,440Q250,446 262,462T214,494Q170,506 128,488T96,450Q74,432 44,430Z', '#d9d59a', { opacity: .55 });
  s += nl(blades(0, 400, 408, 6, 3, 60), '#c9e08d') + nl(blades(0, 400, 426, 7, 5, 60) + blades(0, 400, 462, 9, 8, 50) + blades(0, 400, 490, 10, 9, 50), '#5f9a57', { opacity: .7 }) + nl(blades(0, 400, 444, 7, 4, 46) + blades(0, 400, 478, 8, 7, 46), '#c3dd8c', { opacity: .8 });
  /* ---- right: an old trunk with shelf fungi, giant toadstools before it ---- */
  const old = curve([[372, -10, 1], [366, 80], [372, 180], [364, 280], [360, 360], [344, 408], [330, 420, 1], [420, 424, 1], [420, -10, 1]]);
  s += cel(old, '#77604f', nl(curve([[374, -10], [368, 80], [374, 180], [366, 280], [362, 360], [346, 412], [358, 408], [372, 360], [376, 280], [384, 180], [378, 80], [384, -10]]), '#9c806a', { opacity: .7 }) + pen('M388,20Q382,90 390,150M396,60Q392,130 398,200M384,210Q378,290 382,350M394,250Q388,330 394,392M378,120Q376,140 380,160', 1.6, .5, '#3f3133'), 1.3);
  const shelf = (x, y, w, c) => cel(`M${x},${y}Q${x - w * .2},${y - w * .5} ${x - w},${y - w * .1}Q${x - w * 1.06},${y + w * .12} ${x - w * .7},${y + w * .14}Q${x - w * .2},${y + w * .22} ${x},${y + w * .1}Z`, c, nl(`M${x},${y + w * .02}Q${x - w * .4},${y - w * .1} ${x - w},${y - w * .02}Q${x - w * 1.06},${y + w * .12} ${x - w * .7},${y + w * .14}Q${x - w * .2},${y + w * .22} ${x},${y + w * .1}Z`, cream) + pen(`M${x - w * .2},${y - w * .26}Q${x - w * .6},${y - w * .3} ${x - w * .86},${y - w * .1}`, 1, .5), 1.1);
  s += shelf(374, 150, 26, '#e3a26a') + shelf(372, 168, 18, '#d98f5e') + shelf(370, 238, 20, '#e3a26a');
  const toad = (x, y, w, h, c, hi, o = {}) => { const t = y - h, sw = w * (o.stem || .15), cap = `M${r1(x - w)},${r1(t + h * .34)}C${r1(x - w * 1.02)},${r1(t + h * .1)} ${r1(x - w * .62)},${r1(t - h * .1)} ${x},${r1(t - h * .1)}C${r1(x + w * .62)},${r1(t - h * .1)} ${r1(x + w * 1.02)},${r1(t + h * .1)} ${r1(x + w)},${r1(t + h * .34)}Q${r1(x + w * .5)},${r1(t + h * .43)} ${x},${r1(t + h * .43)}T${r1(x - w)},${r1(t + h * .34)}Z`;
    const stem = curve([[x - sw, t + h * .3, 1], [x - sw * 1.04, y - h * .34], [x - sw * 1.5, y - h * .06], [x - sw * 1.2, y + 2, 1], [x + sw * 1.2, y + 2, 1], [x + sw * 1.5, y - h * .06], [x + sw * 1.04, y - h * .34], [x + sw, t + h * .3, 1]]);
    let gill = ''; for (let i = -7; i <= 7; i++) gill += `M${r1(x + i * w * .024)},${r1(t + h * .34)}L${r1(x + i * w * .128)},${r1(t + h * (.42 - Math.abs(i) * .006))}`;
    return sh(ellPath(x + w * .24, y + 2, w * .74, Math.max(3, h * .045)), .17) + cel(stem, cream, sh(rect(x + sw * .3, t, sw * 2, h * 1.1), .13) + sh(rect(x - sw * 2, t + h * .3, sw * 4, h * .18), .13) + pen(`M${r1(x - sw * .5)},${r1(y - h * .1)}V${r1(y - h * .32)}M${r1(x)},${r1(y - h * .04)}V${r1(y - h * .2)}`, 1, .4), o.w || 1.2)
      + (o.ring ? cel(`M${r1(x - sw * 1.1)},${r1(t + h * .54)}Q${x},${r1(t + h * .5)} ${r1(x + sw * 1.1)},${r1(t + h * .54)}L${r1(x + sw * 1.9)},${r1(t + h * .62)}Q${r1(x + sw)},${r1(t + h * .6)} ${r1(x + sw * .7)},${r1(t + h * .645)}Q${x},${r1(t + h * .61)} ${r1(x - sw * .7)},${r1(t + h * .645)}Q${r1(x - sw)},${r1(t + h * .6)} ${r1(x - sw * 1.9)},${r1(t + h * .62)}Z`, '#fff8ea', sh(rect(x + sw * .3, t + h * .4, sw * 2, h * .3), .12), 1.1) : '')
      + cel(`M${r1(x - w)},${r1(t + h * .34)}Q${x},${r1(t + h * .24)} ${r1(x + w)},${r1(t + h * .34)}Q${r1(x + w * .5)},${r1(t + h * .43)} ${x},${r1(t + h * .43)}T${r1(x - w)},${r1(t + h * .34)}Z`, '#f3dcc0', l(gill, .9, .5) + sh(`M${r1(x + w * .2)},${r1(t + h * .2)}H${r1(x + w)}V${r1(t + h * .5)}H${r1(x + w * .1)}Z`, .12), o.w || 1.2)
      + cel(cap.replace(/Q.*Z$/, `Q${x},${r1(t + h * .25)} ${r1(x - w)},${r1(t + h * .34)}Z`), c, nl(`M${r1(x - w * .9)},${r1(t + h * .26)}C${r1(x - w * .84)},${r1(t + h * .06)} ${r1(x - w * .5)},${r1(t - h * .06)} ${r1(x - w * .1)},${r1(t - h * .07)}C${r1(x - w * .4)},${r1(t)} ${r1(x - w * .66)},${r1(t + h * .1)} ${r1(x - w * .72)},${r1(t + h * .25)}Z`, hi, { opacity: .75 }) + (o.spots || []).map(([u, v, q]) => nl(ellPath(x + u * w, t + v * h, q * w, q * w * .74), cream) + pen(`M${r1(x + (u - q * .7) * w)},${r1(t + v * h + q * w * .5)}q${r1(q * w * .7)},${r1(q * w * .34)} ${r1(q * w * 1.4)},0`, .9, .4)).join('') + sh(`M${r1(x + w * .3)},${r1(t - h * .2)}Q${r1(x + w * .74)},${r1(t + h * .08)} ${r1(x + w * .58)},${r1(t + h * .4)}H${r1(x + w * 1.1)}V${r1(t - h * .2)}Z`, .14), o.w || 1.3); };
  const S1 = [[-.52, .1, .13], [-.08, .02, .15], [.4, .1, .13], [-.76, .24, .08], [-.2, .2, .1], [.18, .19, .07], [.7, .2, .09], [.52, .25, .05]], S2 = [[-.4, .1, .15], [.12, .04, .16], [.6, .16, .13], [-.12, .2, .08], [-.72, .22, .08], [.32, .21, .06]];
  s += toad(346, 432, 60, 216, '#d8574b', '#ef8b72', { ring: 1, spots: S1, w: 1.4 }) + toad(378, 440, 26, 84, '#e08a4a', '#f3b377', { spots: S2, w: 1.1 }) + toad(298, 438, 32, 96, '#d8574b', '#ef8b72', { ring: 1, spots: S2 }) + toad(320, 446, 14, 40, '#e9a55c', '#f7ca8d', { spots: S2, w: 1 });
  // a snail on the big one
  s += p('M326,204q-6,-1 -9,2q8,2 16,1.4q14,1 24,-1q-2,-3 -8,-3zM318,205q-5,-4 -6,-9M320,204.6q-2,-5 -1,-9', '#f4dcb6', 1) + circ(312, 195.6, 1.2, { fill: I }) + circ(319, 195.4, 1.2, { fill: I }) + cel(ellPath(340, 196, 10, 9.4), '#c98a5c', nl(ellPath(337, 192.6, 6, 4.6), '#e6b98a') + ln('M340,196q3,-2 3,1.4t-5,2.4t-4.6,-5t7,-5t8,8', I, 1.2, { pen: false, opacity: .8 }) + sh(rect(344, 186, 8, 20), .14), 1.1);
  /* ---- left: the tree somebody lives in ---- */
  const tree = [[-20, -10, 1], [92, -10, 1], [90, 50], [96, 120], [100, 200], [96, 280], [102, 344], [122, 396], [156, 424, 1], [128, 424], [110, 442, 1], [88, 430], [64, 432], [38, 448, 1], [20, 430], [-20, 436, 1]], T = curve(tree);
  s += sh(curve([[20, 438], [110, 436], [182, 424], [200, 432], [120, 456], [20, 456]]), .16);
  s += p(limb([[96, 170], [114, 160], [116, 142]], 6, 6, 8), '#8d8a88', 1.2) + p('M106,143L109,134H124L127,143Z', '#a9a5a2', 1.1) + nl([[122, 122, 8, 6], [130, 106, 10, 8], [126, 88, 7, 6]].map((q, i) => clumpD(...q, 70 + i, 7)).join(''), '#ffffff', { opacity: .55 });
  s += p(limb([[60, 92], [138, 52], [222, 46], [306, 28], [412, 36]], 17, 5, 18), bark, 1.4);
  s += cel(T, bark, nl(curve([[-20, -10], [36, -10], [30, 80], [40, 200], [30, 300], [36, 380], [-20, 420]]), barkHi, { opacity: .55 }) + sh(curve([[66, -10], [64, 60], [74, 130], [78, 200], [72, 290], [80, 350], [100, 400], [160, 440], [180, 380], [130, -10]]), .16)
    + pen('M22,-6Q14,60 24,120M52,0Q48,50 56,100T52,150M78,10Q72,70 80,130M12,150Q18,230 8,300M86,190Q80,250 86,310M66,300Q62,350 74,400M10,330Q16,380 6,420M94,352Q100,386 126,412M20,60Q22,80 18,100M70,170Q66,190 72,210', 1.8, .5, '#4f3a34') + pen('M6,30Q-2,90 8,140M36,150Q30,170 36,196M90,60Q86,90 90,110', 1.3, .4, '#4f3a34'), 1.6);
  // windows
  const pane = (x, y, r, k) => glow(x, y, r * 2.4, r * 2.2, '#ffe3a0', .75) + circ(x, y, r + 4, { fill: '#b98a5c', stroke: I, 'stroke-width': 1.3 }) + g(circ(x, y, r, { fill: rad2(k) }) + (r > 13 ? nl(`M${x - r},${y - r}h${r * .9}q-1,${r * .9} -${r * .9},${r * 1.2}zM${x + r},${y - r}h${-r * .9}q1,${r * .9} ${r * .9},${r * 1.2}z`, '#f3e6cf') + l(`M${x - r * .6},${y - r}q0,${r * .5} -${r * .3},${r * .8}M${x + r * .6},${y - r}q0,${r * .5} ${r * .3},${r * .8}`, .9, .5) + nl(`M${x - 5},${y + r}v-7q0,-4 5,-4t5,4v7zM${x - 6},${y + r - 10}l1,-5l3,3h4l3,-3l1,5z`, '#8a6a55') : '') + sh(ellPath(x, y, r, r) + ellPath(x + 3, y + 4, r, r), .22, { 'fill-rule': 'evenodd' }), { 'clip-path': K.ctx.clip(ellPath(x, y, r, r)) }) + l(`M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}`, 2.6, 1) + path(`M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}`, { stroke: '#d6a876', 'stroke-width': 1.3 }) + circ(x, y, r, { fill: 'none', stroke: I, 'stroke-width': 1.2 });
  const rad2 = k => K.rad('pane' + k, [[0, '#fff6cc'], [.6, '#ffe08a'], [1, '#f1b45a']]);
  s += pane(60, 254, 19, 1) + pane(28, 164, 11, 1);
  s += cel('M36,276H86L82,290H40Z', '#a8734c', nl('M36,276H86V279.4H36Z', '#cf9a6c') + l('M52,280L53,290M69,280L68,290', 1, .5), 1.2) + foliage([[40, 274, 5, 2.6], [48, 272, 5, 3.6], [57, 273, 5, 2.9], [66, 272, 5, 3.4], [75, 273, 5, 2.8], [82, 275, 5, 3.8], [44, 281, 5, 3.3], [70, 282, 5, 3]], ['#6fa35c', '#8dbb68'], ivyLeaf, '#3f5c40', .7) + [[43, 268], [53, 266.6], [63, 267.6], [72, 266], [80, 269]].map(([x, y], i) => nl(blossom(x, y, 4.6, i, 1), ['#f3a4b4', '#fff3e6', '#f7c65f'][i % 3], { stroke: '#8a5a55', 'stroke-width': .7 }) + circ(x, y, 1.1, { fill: '#e0903f' })).join('');
  // the door, its lantern, two steps
  const door = 'M34,420V360C34,336 44,326 56,326S78,336 78,360V420Z';
  s += p('M27,421V358C27,330 40,318 56,318S85,330 85,358V421Z', '#c79a68', 1.4) + l('M28,348l7,3M34,330l6,5M48,320l3,7M64,320l-3,7M78,330l-6,5M84,348l-7,3M27,372h7M27,396h7M85,372h-7M85,396h-7', 1, .5);
  s += cel(door, '#5f9b95', nl('M34,326h7v96h-7z', '#8fc3b8', { opacity: .8 }) + l('M45,322V421M56,322V421M67,322V421', 1.1, .5) + sh('M34,420V360C34,336 44,326 56,326S78,336 78,360V420ZM39,424V366C39,342 48,332 60,332S82,342 82,366V424Z', .2, { 'fill-rule': 'evenodd' }) + nl('M34,362h14q4,0 4,2t-4,2H34zM34,398h14q4,0 4,2t-4,2H34z', '#4a3f42'), 1.3) + circ(56, 350, 7, { fill: '#ffe08a', stroke: I, 'stroke-width': 1.4 }) + l('M56,343V357M49,350H63', 1.2, .9) + circ(71, 382, 2.6, { fill: '#e6b85c', stroke: I, 'stroke-width': 1 });
  s += cel('M22,420H92L96,429H20Z', '#cbbfae', nl('M22,420H92L93,422.6H21.4Z', '#ebe2d2') + sh(rect(20, 426, 80, 4), .1), 1.2) + cel('M14,429H102L108,440H10Z', '#bfb3a3', nl('M14,429H102L103.4,431.8H12.8Z', '#e4dac9') + sh(rect(10, 437, 100, 4), .1), 1.2);
  s += p('M85,346Q96,340 100,346V352', 'none', 1.8) + glow(100, 364, 32, 32, '#ffe6a0', .9) + p('M93,356L96,351H104L107,356Z', '#4f4448', 1) + p('M94.4,356H105.6L104,372H96Z', '#ffe9a6', 1.1) + l('M100,356V372', 1, .7) + p('M95.6,372H104.4L103,376H97Z', '#4f4448', 1);
  // shelf fungi up the trunk like stairs, moss, a sleeping nook of toadstools at the root
  s += g(shelf(92, 0, 20, '#e3b06f'), { transform: 'translate(190,316) scale(-1,1)' }) + g(shelf(94, 0, 18, '#e3b06f'), { transform: 'translate(192,292) scale(-1,1)' }) + g(shelf(94, 0, 16, '#e3b06f'), { transform: 'translate(191,270) scale(-1,1)' });
  s += toad(126, 432, 11, 30, '#d8574b', '#ef8b72', { spots: S2, w: 1 }) + toad(142, 436, 8, 20, '#e9a55c', '#f7ca8d', { spots: S2, w: 1 }) + toad(6, 444, 14, 40, '#d8574b', '#ef8b72', { spots: S2, w: 1.1 });
  /* ---- canopy: leaves, vines, jars of light hung from the bough ---- */
  s += nl([[20, 4, 70, 34], [110, -2, 60, 26], [190, 0, 60, 24], [280, -6, 70, 26], [370, 0, 60, 34]].map((q, i) => clumpD(...q, 20 + i)).join(''), '#3f7d6b') + [[4, 0, 56, 26, 1], [78, -6, 52, 24, 2], [146, -8, 50, 20, 3], [214, -10, 54, 20, 4], [300, -12, 56, 22, 5], [376, -4, 48, 28, 6]].map(([x, y, a, b, q]) => clump(x, y, a, b, q + 30, ['#5a9a72', '#7fb87c', '#2f6a5a'], 0)).join('');
  const rv = rng(41), lv = []; for (const [x, y, n, a, b] of [[10, 28, 24, 44, 12], [84, 20, 20, 44, 10], [150, 14, 16, 40, 8], [222, 12, 16, 44, 8], [304, 12, 20, 50, 10], [378, 24, 20, 36, 14], [150, 46, 9, 30, 5], [250, 38, 9, 40, 5], [340, 34, 8, 40, 5]]) for (let i = 0; i < n; i++) lv.push([x + (rv() - .5) * 2 * a, y + (rv() - .5) * 2 * b, 5.4 + rv() * 3.4, 2.4 + rv() * 1.6]);
  s += foliage(lv, [['#3f8063', '#4b8c69'], ['#5a9c6c', '#6bab70'], ['#86bf77', '#74b270'], ['#a9d487', '#e6c35f', '#97c97f']], (x, y, z, a) => oval(x, y, z, a), '#2f5a4c', .8);
  const vine = (x, y, h, seed) => { const r = rng(seed), pts = [[x, y], [x + 4, y + h * .35], [x - 3, y + h * .7], [x + 2, y + h]], q = []; for (let i = 1; i < h / 7; i++) { const t = i / (h / 7); q.push([x + Math.sin(t * 5) * 3 + (i % 2 ? 4 : -4), y + h * t, 3.6 + r() * 1.4, i % 2 ? 2.2 : 4]); } return cord(pts, '#4b8c69', 1.4) + foliage(q, ['#6bab70', '#8fc77c'], ivyLeaf, '#2f5a4c', .7); };
  s += vine(118, 56, 60, 1) + vine(300, 30, 88, 2) + vine(386, 34, 70, 3) + vine(176, 50, 34, 4) + vine(236, 44, 46, 5);
  const jar = (x, y0, y, k) => { const d = `M${x - 6},${y}C${x - 12},${y + 3} ${x - 12},${y + 8} ${x - 12},${y + 14}V${y + 22}Q${x - 12},${y + 28} ${x - 6},${y + 28}H${x + 6}Q${x + 12},${y + 28} ${x + 12},${y + 22}V${y + 14}C${x + 12},${y + 8} ${x + 12},${y + 3} ${x + 6},${y}Z`; return l(`M${x},${y0}V${y - 6}`, 1.3, .9) + glow(x, y + 15, 40, 38, '#fff0a8', .9) + cel(d, '#dff3e4', nl(ellPath(x, y + 17, 9, 9), '#fff2ae') + nl(dots([[x - 4, y + 12], [x + 3, y + 18], [x - 1, y + 22], [x + 5, y + 9]], 1.7), '#fffef0', { stroke: '#e6b64c', 'stroke-width': .7 }) + nl(`M${x - 9},${y + 6}q-1,8 0,15l2,0q-1,-8 0,-15z`, '#ffffff', { opacity: .9 }), 1.2) + p(rect(x - 7, y - 5, 14, 5.4), '#b98a5c', 1.1) + l(`M${x - 6},${y - 5}Q${x},${y - 13} ${x + 6},${y - 5}`, 1.2, .9); };
  s += jar(150, 50, 92, 1) + jar(268, 36, 74, 2) + jar(336, 30, 126, 3);
  /* ---- the ring of little toadstools round the visitor ---- */
  const ring = []; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + .2; ring.push([200 + Math.cos(a) * 104, 460 + Math.sin(a) * 25, i]); } ring.sort((a, b) => a[1] - b[1]);
  s += glow(200, 462, 118, 32, '#fdffd8', .85, .55) + ring.map(([x, y, i]) => { const k = .7 + (y - 435) * .011; return toad(r1(x), r1(y), 6.4 * k, 15 * k * (i % 3 ? 1 : 1.3), ['#f6dfc0', '#f0b98f', '#e98f7c'][i % 3], '#fff6e4', { w: .9, stem: .22, spots: i % 3 === 2 ? S2.slice(0, 3) : [] }); }).join('');
  s += rock(258, 418, 20, 8, 4, ['#a9b7a0', '#d3dcc4']) + rock(276, 422, 12, 6, 7, ['#9aa995', '#c6d2ba']) + nl(dots([[232, 416], [98, 470], [300, 470], [52, 468], [342, 474], [118, 488]].flatMap(([x, y]) => [[x - 2, y], [x + 2, y], [x, y - 2], [x, y + 2]]), 1.6), '#e8f0ff') + nl(dots([[232, 416], [98, 470], [300, 470], [52, 468], [342, 474], [118, 488]], 1.1), '#f4cc5a');
  /* ---- shafts of light; ferns close by in the corners ---- */
  const ray = lin('ray', 120, 0, 230, 420, [[0, '#fffbd8', .5], [.6, '#fffbd8', .2], [1, '#fffbd8', 0]]);
  s += nl('M128,-4H166L262,430H176ZM196,-4H214L322,420H270Z', ray);
  const F1 = ['#6fae66', '#4a8a5a'], fo = { ink: '#2f5a4c', w: .9, rib: '#c3dc8a', hang: .16, leaf: .3, fat: .17 };
  s += [[-6, 506, 92, -1.0, .9], [4, 510, 110, -1.5, .7], [-8, 500, 70, -.5, .7], [406, 508, 104, -2.1, -.8], [396, 512, 116, -1.6, -.7], [410, 500, 76, -2.6, -.6]].map(([x, y, L, a, b], i) => frond(x, y, L, a, b, 15, i % 2 ? F1 : ['#5a9a62', '#3f7d57'], fo)).join('');
  const r = rng(12); let fly = ''; for (let i = 0; i < 16; i++) { const x = 20 + r() * 360, y = 110 + r() * 300, k = (r() * 4).toFixed(1); fly += g(glow(x, y, 10, 10, '#fffbb0', .9, .4) + circ(x, y, 1.9, { fill: '#fffde0', class: 'tw', style: `animation-delay:${k}s` }), { class: 'flt', style: `animation-delay:-${k}s` }); }
  return done(s, fly);
});
sceneDef('snow', '冬日雪景', ['winter', 'cute', 'nature', 'classic'], P => {
  const K = sceneKit(P, { ink: '#5a4650' }), { I, nl, p, l, ellPath, pen, sh, shIn, cel, grad, glow, rect, curve, land, sag, cord, heap, dots, fir, clumpD, planks, frond, done } = K;
  const W = '#fbfcff', Ws = '#d3dcf0', Wd = '#b7c6e3', log = ['#a87552', '#b48060', '#9c6a49'], red = '#b9434a', green = '#4f7f6c', brass = '#dcb055';
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#8fb2de'], [.3, '#bcd0ee'], [.52, '#f0e2ea'], [.6, '#fde8d8']])) + glow(150, 292, 260, 90, '#ffeed6', .8, .5);
  s += heap(300, 120, 200, 30, 5, ['#f3f6fd', '#e6ecf8', '#cfdaee'], .75) + heap(110, 84, 160, 24, 9, ['#f3f6fd', '#e6ecf8', '#cfdaee'], .6);
  /* ---- far: mountains, the village across the ice; pale, no line ---- */
  s += nl('M-10,300L34,236L58,258L104,196L148,250L176,228L226,286L262,240L300,268L346,206L410,280V330H-10Z', '#b9cae6') + nl('M104,196L148,250L136,250L126,240L114,252L102,236L88,248L80,228ZM346,206L382,248L368,246L356,234L346,250L334,232L318,244ZM34,236L58,258L44,256L34,248L22,256ZM262,240L284,256L268,254L258,250L246,256Z', '#f2f6fe') + nl('M104,196L148,250L176,300H110L118,250ZM346,206L410,280V310H350L356,250Z', '#a3b7da', { opacity: .45 });
  const pines = (y, h, n, c, seed) => { const r = rng(seed); let d = ''; for (let i = 0; i < n; i++) { const x = i / n * 420 - 10 + r() * 10, k = h * (.6 + r() * .6); d += `M${r1(x)},${r1(y - k)}l${r1(k * .13)},${r1(k * .36)}h${r1(-k * .05)}l${r1(k * .13)},${r1(k * .3)}h${r1(-k * .05)}l${r1(k * .12)},${r1(k * .4)}h${r1(-k * .56)}l${r1(k * .12)},${r1(-k * .4)}h${r1(-k * .05)}l${r1(k * .13)},${r1(-k * .3)}h${r1(-k * .05)}z`; } return nl(d, c); };
  s += pines(314, 44, 44, '#9db7d2', 3) + nl(land([[-10, 312], [80, 306], [200, 310], [320, 304], [410, 310]]), '#e4ecf9');
  const hut = (x, y, w, h, c, r2c) => nl(rect(x, y - h, w, h), c) + nl(`M${x - 4},${y - h}L${x + w / 2},${y - h - w * .42}L${x + w + 4},${y - h}Z`, r2c) + nl(rect(x + w * .18, y - h * .72, w * .2, h * .34) + rect(x + w * .62, y - h * .72, w * .2, h * .34), '#ffe2a0');
  s += hut(226, 316, 24, 15, '#cdb8bd', '#f5f8ff') + hut(316, 318, 26, 17, '#d5bfb8', '#f5f8ff') + hut(344, 322, 30, 19, '#c4b0ba', '#f5f8ff') + hut(376, 319, 26, 16, '#d5bfb8', '#f5f8ff') + nl('M282,318V276L291,240L300,276V318Z', '#c7b4c0') + nl('M280,277L291,236L302,277Q291,272 280,277Z', '#f5f8ff') + nl('M290.2,226h1.6v12h-1.6zM287.6,229.4h6.8v1.5h-6.8z', '#a893a6') + nl('M288,292q3,-5 6,0v8h-6z', '#ffe2a0') + nl(rect(262, 300, 22, 18), '#d5c2c6') + nl('M259,301L264,292H285V301Z', '#f5f8ff');
  s += pines(332, 34, 30, '#88a6c4', 8) + nl(land([[-10, 330], [100, 324], [200, 330], [300, 322], [410, 330]]), '#eef3fc');
  /* ---- the frozen pond ---- */
  s += nl('M96,346Q180,328 300,338Q356,346 330,364Q250,388 150,378Q80,368 96,346Z', Wd) + nl('M102,349Q182,332 298,342Q346,349 322,364Q246,384 152,375Q90,366 102,349Z', grad('ice', [[0, '#dcecf7'], [1, '#b8d6ec']])) + nl('M150,342L176,340L140,372L124,369ZM240,339L252,339L212,379L200,379Z', '#ffffff', { opacity: .55 }) + pen('M132,354q34,12 70,2t66,8M180,346q26,14 60,8t48,-8M150,366q40,6 80,-4', 1.1, .7, '#ffffff');
  /* ---- right: firs under snow, a rail fence, the lamp ---- */
  const T = ['#4d8372', '#6fa58c', '#2f5d54'];
  s += sh(ellPath(300, 392, 50, 8), .1) + fir(276, 388, 62, 118, 5, ['#6b9a8c', '#8fb6a4', '#4a7a70'], { snow: '#f2f6ff', trunk: '#8a6456', w: 1 }) + sh(ellPath(392, 428, 90, 14), .13) + fir(374, 424, 140, 268, 7, T, { snow: W, trunk: '#7d5648', tiers: 6 });
  const rail = (x0, y0, x1, y1) => p(`M${x0},${y0}L${x1},${y1}V${y1 + 6}L${x0},${y0 + 6}Z`, '#a87d62', 1.1) + nl(`M${x0},${y0 + .6}Q${lerp(x0, x1, .3)},${lerp(y0, y1, .3) - 5} ${lerp(x0, x1, .5)},${lerp(y0, y1, .5) - 2.4}T${x1},${y1 + .6}Z`, W);
  s += rail(262, 388, 412, 398) + rail(262, 404, 412, 416); for (const [x, y] of [[272, 378], [320, 380], [384, 386]]) s += cel(rect(x - 4, y, 8, 44), '#b48a6c', nl(rect(x - 4, y, 2.6, 44), '#cfa988') + sh(rect(x + 1, y, 4, 44), .13), 1.1) + p(`M${x - 6.6},${y + 1}Q${x - 6},${y - 7} ${x},${y - 7.4}Q${x + 6.4},${y - 7} ${x + 6.6},${y + 1}Q${x + 3},${y + 3} ${x},${y + 1}T${x - 6.6},${y + 1}Z`, W, 1);
  const lx = 306, iron = '#434a5c', ironHi = '#75809a';
  s += glow(lx, 196, 84, 84, '#ffe7ab', .95, .45) + sh(ellPath(lx + 12, 430, 26, 5), .15) + cel(`M${lx - 3},226H${lx + 3}L${lx + 4},400H${lx + 8}L${lx + 10},428H${lx - 10}L${lx - 8},400H${lx - 4}Z`, iron, nl(rect(lx - 3, 220, 1.8, 212), ironHi), 1.1) + p(rect(lx - 6, 394, 12, 5) + rect(lx - 5, 330, 10, 4) + rect(lx - 6, 224, 12, 5), iron, 1) + p(`M${lx - 9},224L${lx - 13},184H${lx + 13}L${lx + 9},224Z`, '#fff0b8', 1.3) + nl(ellPath(lx, 208, 5, 9), '#ffffff') + l(`M${lx - 4.6},184L${lx - 3.4},224M${lx + 4.6},184L${lx + 3.4},224`, 1.3, 1, iron) + p(`M${lx - 17},184L${lx - 8},170H${lx + 8}L${lx + 17},184Z`, iron, 1.1) + p(`M${lx - 3},170q0,-8 3,-9q3,1 3,9z`, iron, 1) + p(`M${lx - 18},184Q${lx - 12},168 ${lx},166Q${lx + 12},168 ${lx + 18},184Q${lx + 12},180 ${lx + 7},183T${lx - 5},182T${lx - 18},184Z`, W, 1) + shIn(`M${lx - 18},184Q${lx - 12},168 ${lx},166Q${lx + 12},168 ${lx + 18},184Q${lx + 12},180 ${lx + 7},183T${lx - 5},182T${lx - 18},184Z`, rect(lx + 4, 164, 16, 22), .1);
  // a garland wound round the post, a red bow
  let gar = '', ber = []; const rg2 = rng(8); for (let i = 0; i < 26; i++) { const y = 244 + i * 6, x = lx + Math.sin(i * .75) * 6; for (let k = 0; k < 6; k++) { const a = rg2() * 6.283; gar += `M${r1(x)},${r1(y)}l${r1(Math.cos(a) * 6.4)},${r1(Math.sin(a) * 5)}`; } if (i % 4 === 1) ber.push([x + 2, y]); }
  s += path(gar, { stroke: '#2f5d54', 'stroke-width': 2.6, 'stroke-linecap': 'round' }) + path(gar, { stroke: '#5f9a80', 'stroke-width': 1.3, 'stroke-linecap': 'round' }) + nl(dots(ber, 2.4), red, { stroke: I, 'stroke-width': .8 });
  s += p(`M${lx},238C${lx - 8},226 ${lx - 21},228 ${lx - 17},238C${lx - 20},247 ${lx - 8},248 ${lx},240C${lx + 8},248 ${lx + 20},247 ${lx + 17},238C${lx + 21},228 ${lx + 8},226 ${lx},238Z`, red, 1.2) + p(`M${lx - 2},241L${lx - 11},262L${lx - 5},259L${lx - 2},264L${lx + 1},243ZM${lx + 2},241L${lx + 10},260L${lx + 5},258L${lx + 2},262L${lx - 1},243Z`, '#a63a42', 1.1) + p(ellPath(lx, 239, 3.6, 4), '#d4646a', 1) + nl(`M${lx - 14},234q5,-4 10,1q-6,-1 -10,-1zM${lx + 5},235q5,-5 9,-1q-4,0 -9,1z`, '#e58a88');
  /* ---- left: the log cabin ---- */
  const wall = 'M-14,262H112V410H-14Z', gable = 'M48,196L118,264H-24Z';
  s += p(rect(84, 160, 20, 60), '#a59aa0', 1.2) + shIn(rect(84, 160, 20, 60), rect(95, 160, 12, 60), .13) + l('M84,172h20M84,184h20M84,196h20M92,160v12M98,172v12M90,184v12', .9, .5) + p('M80,162Q80,150 94,150T108,162Q102,166 97,162.6T86,163T80,162Z', W, 1.1);
  s += cel(gable, '#a87552', planks(-24, 190, 144, 76, 11, log, '#6f4636', 5, { grain: 1, knots: .1 }) + sh('M48,196L118,264H100L48,214L-4,264H-24Z', .16), 1.3) + glow(48, 238, 26, 24, '#ffe3a0', .7) + circ(48, 238, 13, { fill: '#c99a72', stroke: I, 'stroke-width': 1.2 }) + circ(48, 238, 9.6, { fill: '#ffe39a', stroke: I, 'stroke-width': 1 }) + l('M48,228.4V247.6M38.4,238H57.6', 1.6, 1);
  let logs = ''; const rl = rng(17); for (let y = 262, i = 0; y < 410; y += 14.8, i++) logs += cel(`M-20,${r1(y)}H110Q117,${r1(y + 7)} 110,${r1(y + 14.8)}H-20Z`, log[i % 3], nl(rect(-20, y + 1.4, 134, 3), '#d1a27e', { opacity: .8 }) + sh(rect(-20, y + 10.4, 134, 5), .14) + pen(`M${r1(rl() * 90)},${r1(y + 6.6)}q14,1.6 26,0M${r1(rl() * 90)},${r1(y + 9)}q9,-1 18,.4`, 1, .4), 1.1) + (i % 2 ? p(ellPath(113, y + 7.4, 7, 7), '#e0b88e', 1.1) + l(ellPath(113, y + 7.4, 3.6, 3.6), .8, .6) : '');
  s += logs + shIn(wall, 'M-14,258H112V276H-14Z', .15) + shIn(wall, 'M94,262h20v150h-20z', .08);
  // window with shutters and a candle
  s += glow(28, 332, 60, 52, '#ffe09a', .75) + p(rect(-12, 306, 14, 50) + rect(54, 306, 14, 50), green, 1.2) + l('M-9,314h8M-9,322h8M-9,330h8M-9,338h8M-9,346h8M57,314h8M57,322h8M57,330h8M57,338h8M57,346h8', 1, .5) + p(rect(2, 304, 52, 54), '#e3c39c', 1.2) + g(nl(rect(7, 309, 42, 44), grad('lit', [[0, '#ffefb6'], [1, '#ffcf7e']])) + nl('M7,309h16q-1,20 -16,28zM49,309h-16q1,20 16,28z', '#fff8e8', { opacity: .9 }) + l('M17,309q-1,14 -10,22M39,309q1,14 10,22', .9, .4) + nl('M25,353v-11h6v11z', '#fffaf0') + nl('M28,341q-3.4,-4 0,-9q3.4,5 0,9z', '#f39a4a') + sh(rect(7, 309, 42, 44) + rect(10, 313, 42, 44), .18, { 'fill-rule': 'evenodd' }), { 'clip-path': K.ctx.clip(rect(7, 309, 42, 44)) }) + l('M28,309V353M7,330H49', 3, 1) + path('M28,309V353M7,330H49', { stroke: '#e3c39c', 'stroke-width': 1.6 }) + path(rect(7, 309, 42, 44), { fill: 'none', stroke: I, 'stroke-width': 1.1 });
  s += p('M-3,358H59V363H-3Z', '#c99a72', 1.1) + p('M-5,359Q-4,349 10,350Q20,345 32,349Q46,346 54,351Q62,352 61,359Q44,363 28,359T-5,359Z', W, 1.1);
  // door, wreath, lantern
  const dr = rect(72, 316, 34, 90);
  s += p(rect(68, 311, 42, 96), '#d9b48c', 1.2) + cel(dr, red, nl(rect(72, 316, 4, 90), '#d9736f') + l('M83,316V406M95,316V406', 1.1, .5) + sh(rect(72, 316, 34, 90) + rect(76, 321, 34, 90), .16, { 'fill-rule': 'evenodd' }), 1.2) + circ(101, 366, 2.4, { fill: brass, stroke: I, 'stroke-width': .9 });
  let wr = ''; for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283, k = 9.6 + (i % 3) * 1.4; wr += `M${r1(89 + Math.cos(a) * k)},${r1(342 + Math.sin(a) * k)}l${r1(Math.cos(a + 1.1) * 5.6)},${r1(Math.sin(a + 1.1) * 5.6)}`; }
  s += path(wr, { stroke: '#2f5d54', 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path(wr, { stroke: '#6fa58c', 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + nl(dots([[81, 334], [98, 336], [100, 347], [79, 346], [91, 330.6]], 2), '#d9545a', { stroke: I, 'stroke-width': .7 }) + p('M89,353c-5,-5 -11,-3 -9,1c-1,4 5,4 9,0.6c4,3.4 10,3.4 9,-.6c2,-4 -4,-6 -9,-1zM88,355l-4,8l4,-1.6zM90,355l4,8l-4,-1.6z', '#e8c37a', .9);
  s += p('M64,404H114L118,414H60Z', '#c2b8b4', 1.1) + p('M58,414Q62,403 74,407Q88,401 102,406Q116,403 120,414Z', W, 1.1);
  // roof: fascia, thick snow, icicles, coloured lights
  s += cel('M48,180L144,272L136,284L48,200L-40,284L-48,272Z', '#8f6148', nl('M48,180L144,272L141,276.6L48,187.6L-45,276.6L-48,272Z', '#c08d68'), 1.3) + shIn(wall + gable, 'M48,200L136,284L130,292L48,214L-34,292L-40,284Z', .15);
  let ice = ''; for (const [t, h] of [[.12, 12], [.2, 7], [.3, 15], [.38, 9], [.5, 12], [.58, 18], [.68, 8], [.76, 14], [.86, 10], [.94, 16]]) { const x = lerp(48, 136, t), y = lerp(200, 284, t); ice += `M${r1(x - 2.6)},${r1(y - 2.6)}L${r1(x)},${r1(y + h)}L${r1(x + 2.6)},${r1(y + 2.4)}Z`; } s += nl(ice, '#e6f3fd', { stroke: '#7f9fc4', 'stroke-width': .9, 'stroke-linejoin': 'round' });
  const snowR = 'M48,164C54,164 60,169 68,176L148,254C156,262 154,272 146,274C138,276 134,268 126,264C120,268 112,262 108,252C100,254 94,246 90,236C82,238 76,230 72,220C64,220 58,212 54,204Q48,198 42,204C38,212 32,220 24,220C20,230 14,238 6,236C2,246 -4,254 -12,252C-16,262 -24,268 -30,264L-60,264V250L28,176C36,169 42,164 48,164Z';
  s += cel(snowR, W, nl('M48,176C58,184 140,262 146,274L156,280V250L70,170Z', Ws, { opacity: 0 }) + sh('M126,264C120,268 112,262 108,252C100,254 94,246 90,236C82,238 76,230 72,220C64,220 58,212 54,204Q48,198 42,204L42,196Q48,190 56,196C62,206 68,212 76,212C80,222 86,230 94,228C98,238 104,246 112,244C116,254 122,260 130,257C138,262 142,268 150,264L148,280L130,274Z', .13) + nl('M48,168C54,168 60,174 66,180L104,217L100,219L62,184Q54,175 48,173Z', '#ffffff'), 1.3);
  const bulbs = sag(56, 212, 138, 288, 6, 10); s += cord(bulbs, '#3f5a52', 1.1) + bulbs.slice(1).map(([x, y], i) => { const c = ['#f2c14e', '#e0605e', '#6fb3d9', '#8cc47c'][i % 4]; return glow(x, y + 4, 9, 9, c, .7, .4) + p(`M${r1(x - 1.4)},${r1(y)}h2.8q2.4,4 -1.4,8q-3.8,-4 -1.4,-8z`, c, .8); }).join('');
  // firewood and a sledge by the wall
  for (const [x, y] of [[128, 402], [142, 402], [135, 390], [121, 390.6]]) s += p(ellPath(x, y, 7, 6.6), '#e2bd94', 1.1) + l(ellPath(x, y, 3.8, 3.4), .8, .55) + l(ellPath(x, y, 1.2, 1), .8, .55);
  s += p('M112,390Q114,381 124,382Q132,377 140,381Q146,382 145,388Q138,391 132,386T112,390Z', W, 1.1);
  /* ---- snow in front ---- */
  const drift = land([[-10, 408], [40, 412], [90, 410], [150, 402], [220, 398], [290, 410], [350, 416], [410, 408]]);
  s += nl(drift, grad('snow', [[0, '#ffffff'], [.4, '#f1f5fd'], [1, '#dbe4f5']])) + sh(curve([[-10, 420], [60, 424], [130, 418], [190, 408], [150, 424], [70, 434], [-10, 434]]), .07) + sh(curve([[230, 408], [300, 418], [410, 422], [410, 436], [330, 432], [270, 422]]), .07) + sh(curve([[-10, 470], [70, 462], [160, 476], [110, 488], [-10, 496]]), .06) + sh(curve([[250, 480], [330, 462], [410, 466], [410, 492], [330, 496]]), .06) + nl(curve([[10, 446], [70, 440], [124, 450], [70, 456]]) + curve([[270, 452], [330, 444], [384, 452], [330, 460]]), '#ffffff', { opacity: .9 });
  // tracks from the door to where the visitor stands
  let foot = ''; for (const [x, y, k] of [[108, 426, .7], [122, 432, .74], [130, 442, .8], [146, 446, .86], [152, 458, .94], [170, 462, 1]]) foot += [ellPath(x, y, 5 * k, 2.8 * k), ellPath(x - 4.6 * k, y - 3.4 * k, 1.5 * k, 1.1 * k), ellPath(x - 1.5 * k, y - 4.6 * k, 1.5 * k, 1.1 * k), ellPath(x + 1.7 * k, y - 4.6 * k, 1.5 * k, 1.1 * k), ellPath(x + 4.8 * k, y - 3.4 * k, 1.5 * k, 1.1 * k)].join(''); s += nl(foot, '#a9badd') + nl(foot, '#ffffff', { opacity: .8, transform: 'translate(.8,1.4)' }) + nl(foot, '#c2cfe9');
  /* ---- a snowman ---- */
  const mx = 352, ball = (y, rx, ry) => cel(ellPath(mx, y, rx, ry), W, sh(curve([[mx + rx * .3, y - ry * 1.1], [mx + rx * .62, y - ry * .1], [mx + rx * .1, y + ry * .7], [mx - rx * .8, y + ry * .74], [mx - rx * .3, y + ry * 1.2], [mx + rx * 1.2, y + ry], [mx + rx * 1.2, y - ry]]), .1), 1.3);
  s += sh(ellPath(mx + 16, 444, 42, 7), .16) + l(`M${mx + 18},386L${mx + 40},366M${mx + 34},372l8,3M${mx + 33},372l1,-9M${mx - 18},386L${mx - 38},370M${mx - 32},375l-8,1M${mx - 31},374l-1,-8`, 2.4, 1, '#7d5a48') + ball(420, 31, 27) + ball(384, 23, 20) + ball(352, 17.4, 16.4);
  s += nl(dots([[mx - 1, 384], [mx - 2, 394], [mx - 1, 410]], 2.4), '#4a4048') + nl(dots([[mx - 7, 348], [mx + 5, 348]], 2.1), '#3b3038') + nl(dots([[mx - 8, 357], [mx - 4.6, 359.6], [mx - .8, 360.4], [mx + 3, 359.6], [mx + 6, 357]], 1.1), '#3b3038') + p(`M${mx - 2},351L${mx - 19},355L${mx - 2},355.4Z`, '#e88b45', 1) + nl(ellPath(mx - 11, 354.6, 2.8, 1.7) + ellPath(mx + 9, 354.6, 2.8, 1.7), '#f3b7bb', { opacity: .8 });
  s += cel(`M${mx - 17},364Q${mx},374 ${mx + 17},364L${mx + 18},372Q${mx},383 ${mx - 18},372Z`, red, l(`M${mx - 10},367l-1,9M${mx - 2},370l0,9M${mx + 7},369l1,9`, 2.4, .9, '#f0d9a2') + sh(rect(mx + 6, 360, 16, 24), .13), 1.2) + cel(`M${mx + 5},373L${mx + 16},372L${mx + 20},402L${mx + 8},404Z`, red, l(`M${mx + 6},382l12,-1M${mx + 7},392l12,-1`, 2.4, .9, '#f0d9a2') + sh(rect(mx + 13, 370, 12, 40), .13), 1.2) + l(`M${mx + 9},404v4M${mx + 12.4},403.6v4M${mx + 16},403v4M${mx + 19},402.6v4`, 1.3, .9, red);
  s += cel(`M${mx - 13},340L${mx - 11},318Q${mx},314 ${mx + 11},318L${mx + 13},340Z`, '#4a5578', nl(`M${mx - 13},340L${mx - 11},318h5l-1,22z`, '#7280a6') + nl(`M${mx - 13},332H${mx + 13}V339H${mx - 13}Z`, red) + sh(rect(mx + 5, 312, 12, 30), .15), 1.2) + p(`M${mx - 21},339Q${mx},332 ${mx + 21},339Q${mx + 20},344 ${mx + 14},343Q${mx},338 ${mx - 14},343Q${mx - 20},344 ${mx - 21},339Z`, '#4a5578', 1.2) + p(`M${mx - 12},319Q${mx - 10},311 ${mx},312Q${mx + 10},311 ${mx + 12},319Q${mx + 5},321 ${mx},318T${mx - 12},319Z`, W, 1) + p(`M${mx + 4},334q6,-7 11,-3q-3,6 -11,3zM${mx + 3},335q2,6 9,5q-2,-6 -9,-5z`, '#5f9a80', .9) + nl(dots([[mx + 3, 333.6], [mx + 5.4, 336.4]], 1.7), '#e05a5e', { stroke: I, 'stroke-width': .7 });
  /* ---- close by: a fir bough with cones and a bauble in the corner, holly in the snow ---- */
  const N = ['#5f9a80', '#3f7566'], fo = { ink: '#2f5148', w: .8, rib: '#8a6a52', leaf: .22, fat: .1, hang: .05 };
  s += frond(412, 6, 150, 2.86, -.3, 30, ['#4d8372', '#356458'], fo) + frond(408, -6, 118, 2.4, .2, 24, N, fo) + frond(410, 30, 84, 2.7, -.6, 18, N, fo) + frond(372, 14, 58, 2.1, -.2, 14, N, fo);
  s += [[292, 33, 25, 6.4, -10, 3], [334, 19, 24, 7.6, -16, 4], [372, 8, 24, 8, -12, 5], [404, -1, 18, 8, 0, 6], [352, 45, 13, 5, -34, 7], [369, 31, 11, 5, -38, 8], [394, 38, 12, 5, 24, 9]].map(([x, y, a, b, k, q]) => { const d = clumpD(0, 0, a, b, q, 8); return g(cel(d, W, sh(clumpD(a * .1, b * .9, a, b, q + 9, 8), .1), 1), { transform: `translate(${x},${y}) rotate(${k})` }); }).join('');
  const cone = (x, y, k) => { let d = ''; for (let i = 0; i < 5; i++) for (let j = 0; j <= 2 + (i > 0 && i < 4); j++) d += `M${r1(x - (2 + (i > 0 && i < 4)) * 2.3 + j * 4.6 - 2.6)},${r1(y + 3 + i * 4.6)}q2.6,5.4 5.2,0`; return g(cel(`M${x},${y}C${x + 9},${y + 2} ${x + 10},${y + 16} ${x},${y + 27}C${x - 10},${y + 16} ${x - 9},${y + 2} ${x},${y}Z`, '#a3714f', path(d, { fill: '#c08f68', stroke: I, 'stroke-width': .8 }) + sh(rect(x + 2, y, 10, 30), .13), 1.1) + nl(`M${x - 5},${y + 3}q5,-5 10,0q-5,2 -10,0z`, W), { transform: `rotate(${k} ${x} ${y})` }); };
  s += cone(330, 34, 10) + cone(343, 32, -8) + l('M384,40V62', 1.1, .9, brass) + cel(ellPath(384, 74, 11.6, 11.6), red, nl(ellPath(380, 70, 4, 5), '#f0a39a') + sh(curve([[388, 60], [391, 74], [382, 88], [402, 90], [402, 60]]), .15) + nl('M370,76Q384,82 398,76V79Q384,85 370,79Z', '#f0d9a2'), 1.2) + p(rect(381, 60, 6, 4), brass, .9);
  s += [[24, 480, 0], [38, 486, .8], [14, 490, -.7]].map(([x, y, a]) => g(p('M0,0C3,-5 7,-3 9,-8C13,-5 16,-9 21,-6C20,-1 23,2 19,5C14,3 12,7 8,4C5,6 2,3 0,0Z', '#4d8a6c', 1) + l('M1,0Q10,-2 18,-1', .9, .5), { transform: `translate(${x},${y}) rotate(${r1(a * 57)})` })).join('') + nl(dots([[24, 480], [28, 484], [21, 485]], 2.8), '#d9545a', { stroke: I, 'stroke-width': .9 });
  s += glow(200, 462, 104, 18, '#fffaf0', .9, .5);
  const flake = r => circ(0, 0, 1.3 + r() * 2.5, { fill: '#fff', opacity: r1(.7 + r() * .3) });
  return done(s, [[98, 138, 9, 0], [108, 118, 12, -2], [100, 92, 15, -4]].map(([x, y, q, d]) => g(nl(clumpD(x, y, q, q * .72, q, 7), '#ffffff', { opacity: .7 }), { class: 'flt', style: `animation-delay:${d}s` })).join('') + falling(44, 31, flake, 'fall snowf'));
});

/* ---- scenes_night.js ---- */
/* ===== scenes_night.js — backgrounds after dark: observatory terrace, neon street, temple fair ===== */
sceneDef('starry', '星空之夜', ['fantasy', 'cool', 'elegant', 'party', 'winter'], P => {
  const K = sceneKit(P, { ink: '#1f1c42' }), { I, nl, p, l, ellPath, pen, cel, grad, lin, glow, rect, pile, curve, land, limb, blossom, dots, ivyLeaf, foliage, paving, done } = K;
  const stone = '#7f82b4', sHi = '#b3b8e0', sLo = '#5b5d92', brass = '#d8a650', bHi = '#ffe4a2', bLo = '#9c6d34', wood = '#7a5570', wHi = '#a47a90';
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#11143f'], [.26, '#25276a'], [.46, '#4a3f8f'], [.6, '#8562ab'], [.68, '#c58cb4']]));
  /* ---- the milky way: soft light, a dark lane in it, dust ---- */
  const soft = (x, y, rx, ry, a, c, o) => g(glow(0, 0, rx, ry, c, o, .5), { transform: `translate(${x},${y}) rotate(${a})` });
  const rm = rng(63); for (let i = 0; i < 15; i++) { const t = i / 14; s += soft(r1(44 + t * 330 + Math.sin(i * 1.9) * 15), r1(330 - t * 372 + Math.cos(i * 2.3) * 13), r1(48 + rm() * 34), r1(28 + rm() * 24), -50 + Math.round(rm() * 30 - 15), ['#8c84de', '#a78ee8', '#7f8be0', '#d9a9de'][i % 4], .42); }
  for (let i = 0; i < 9; i++) { const t = .16 + i / 11; s += soft(r1(54 + t * 330 + Math.sin(i * 1.3) * 10), r1(334 - t * 372 + Math.cos(i * 1.7) * 9), r1(22 + rm() * 16), r1(5 + rm() * 5), -48 + Math.round(rm() * 40 - 20), '#29296c', .5); }
  s += glow(200, 250, 170, 130, '#c9b4f0', .36, .5);
  const r = rng(5), sky = pile(); for (let i = 0; i < 300; i++) { const band = i % 5 < 3, t = r(), q = (r() + r() + r() - 1.5) * 46, x = band ? 40 + t * 330 + q * .8 : r() * 400, y = band ? 366 - t * 420 + q * .6 : r() * 270; if (y < 292 && Math.hypot(x - 74, y - 126) > 42) sky.add(['#ffffff', '#dfe4ff', '#ffe9c4', '#f4cdea'][Math.floor(r() * 4)], disc(x, y, .35 + Math.pow(r(), 3) * 1.15)); }
  s += sky.out({ opacity: .9 });
  /* ---- constellations: the fox, the needle and thread ---- */
  const cons = (pts, d, w = 1) => path(d, { fill: 'none', stroke: '#cfd8ff', 'stroke-width': w, opacity: .55, 'stroke-dasharray': '4 2.4' }) + pts.map(([x, y, z]) => glow(x, y, z * 3.4, z * 3.4, '#dfe6ff', .7, .4) + path(starD(x, y, z, .3, 4), { fill: '#ffffff' })).join('');
  s += cons([[286, 66, 4], [303, 94, 3], [331, 94, 3], [349, 64, 4.4], [346, 112, 3.2], [318, 140, 4], [290, 112, 3.2], [306, 113, 2], [330, 113, 2]], 'M286,66L303,94H331L349,64L346,112L318,140L290,112ZM290,112L306,113M330,113L346,112');
  s += cons([[150, 58, 3], [176, 42, 4], [203, 47, 3], [226, 36, 3.6], [246, 52, 3], [262, 40, 2.6]], 'M150,58L176,42L203,47L226,36L246,52L262,40');
  /* ---- moon ---- */
  s += glow(74, 126, 130, 130, '#d9d2ff', .5, .4) + glow(74, 126, 56, 56, '#fff3d8', .5, .5) + circ(74, 126, 50, { fill: 'none', stroke: '#fff3cf', 'stroke-width': 1, opacity: .25 }) + circ(74, 126, 32, { fill: '#4b4a8e' });
  const cres = 'M88,97.2A32,32 0 1 0 98,147A27,27 0 1 1 88,97.2Z';
  s += cel(cres, '#fff2c6', nl(ellPath(54, 118, 7, 6) + ellPath(60, 142, 5, 4) + ellPath(50, 134, 3, 2.6) + ellPath(68, 104, 3.4, 2.4) + ellPath(76, 152, 3.6, 2.4), '#ecd69a', { opacity: .85 }) + pen('M49,115q5,-4 9,-1M57,140q3,-2.4 6,0', 1, .4, '#b59a5c'), 0);
  /* ---- far: mountains, the observatory, the lake; no line ---- */
  s += nl('M-10,300L30,256L52,272L92,226L128,262L150,248L196,292L234,252L268,276L306,234L352,282L380,262L410,286V340H-10Z', '#5d5299') + nl('M92,226L128,262L114,260L104,252L94,262L84,250L72,256ZM306,234L352,282L334,276L320,262L308,274L294,256L282,262ZM30,256L52,272L38,270L30,264L18,270ZM234,252L254,266L240,266L232,262L222,266Z', '#d4c3ea', { opacity: .75 });
  s += nl(land([[-10, 306], [50, 290], [110, 304], [170, 298], [240, 308], [320, 284], [410, 300]]), '#453f86');
  s += nl(rect(-4, 312, 408, 60), grad('lake', [[0, '#8f6fb4'], [.4, '#5b559f'], [1, '#3a3c80']]));
  let gl = ''; for (let i = 0; i < 16; i++) { const w = 5 + r() * 15 + i * .8; gl += `M${r1(74 - w + (r() - .5) * 9)},${r1(314 + i * 2.5)}h${r1(w * 2)}v1.2h${r1(-w * 2)}z`; } s += nl(gl, '#fff0c2', { opacity: .75 }) + pen('M120,322q20,2 44,0M230,326q26,2 50,0M300,318q20,2 40,0M150,334q30,2 60,0', 1.2, .4, '#d5c8f2');
  const pines = (y, h, x0, x1, n, c, seed) => { const q = rng(seed); let d = ''; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)) + q() * 8, k = h * (.55 + q() * .7); d += `M${r1(x)},${r1(y - k)}l${r1(k * .12)},${r1(k * .34)}h${r1(-k * .04)}l${r1(k * .12)},${r1(k * .3)}h${r1(-k * .04)}l${r1(k * .13)},${r1(k * .42)}h${r1(-k * .58)}l${r1(k * .13)},${r1(-k * .42)}h${r1(-k * .04)}l${r1(k * .12)},${r1(-k * .3)}h${r1(-k * .04)}z`; } return nl(d, c); };
  s += pines(346, 78, -10, 122, 11, '#2c2b68', 3) + pines(348, 84, 270, 410, 11, '#2c2b68', 6) + pines(356, 50, -10, 410, 34, '#232356', 9);
  /* ---- terrace: balustrade ---- */
  s += nl(rect(-4, 352, 408, 60), '#2a2a62', { opacity: .55 });
  let bal = '', bl = '', bs = ''; for (let x = 11; x < 400; x += 21) { bal += `M${x - 4},354h8v3.4l-1.6,2.6C${x + 7},368 ${x + 7.4},380 ${x + 2.6},388l1.8,3.4v7h-8.8v-7l1.8,-3.4C${x - 7.4},380 ${x - 7},368 ${x - 2.4},360l-1.6,-2.6z`; bl += `M${x - 4.4},370q-1.4,8 2,16l1.4,0q-3,-8 -1.6,-17z`; bs += `M${x + 1},354h3.6v44h-2.4q4,-24 -1.2,-44z`; }
  s += p(bal, stone, 1.1) + nl(bl, sHi) + nl(bs, sLo, { opacity: .7 });
  s += cel(rect(-6, 397, 412, 13), stone, nl(rect(-6, 397, 412, 3), sHi) + nl(rect(-6, 406, 412, 5), sLo, { opacity: .7 }), 1.2) + cel(rect(-6, 341, 412, 13), stone, nl(rect(-6, 341, 412, 4), sHi) + nl(rect(-6, 350, 412, 5), sLo, { opacity: .7 }), 1.2) + l('M58,342v11M142,342v11M258,342v11M330,342v11', 1, .5);
  const pier = x => cel(rect(x - 17, 334, 34, 80), stone, nl(rect(x - 17, 334, 6, 80), sHi) + nl(rect(x + 7, 334, 12, 80), sLo, { opacity: .7 }) + path(rect(x - 9, 352, 18, 46), { fill: sLo, opacity: .55 }) + path(`M${x - 9},398V352H${x + 9}`, { fill: 'none', stroke: I, 'stroke-width': 1, opacity: .6 }), 1.2) + cel(rect(x - 21, 326, 42, 10), stone, nl(rect(x - 21, 326, 42, 3), sHi), 1.2) + path(starD(x, 375, 7, .42, 5), { fill: brass, stroke: I, 'stroke-width': .9 });
  s += pier(128) + pier(272);
  /* ---- floor: slabs, a compass star of brass let into them ---- */
  const L = y => 200 - (y - 300) * 2.6, R = y => 200 + (y - 300) * 2.6;
  s += nl(rect(-4, 408, 408, 96), '#6b6ea6') + paving(409, 502, L, R, 7, ['#6d70a9', '#7679b1', '#656899', '#7f82b8'], '#3b3b78', { h: 11, n: 9, grow: 1.32, wild: .1, w: 1.1, lit: '#a5a9d8' }) + nl(rect(-4, 408, 408, 8), '#2f2f69', { opacity: .4 });
  const E = (a, k) => [200 + Math.cos(a) * 118 * k, 460 + Math.sin(a) * 32 * k]; let rose = '', half = '';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, k = i % 2 ? .6 : .92, A = E(a, k), b = E(a - .39, .27), c = E(a + .39, .27); rose += `M${b.map(r1)}L${A.map(r1)}L${c.map(r1)}L200,460Z`; half += `M200,460L${A.map(r1)}L${c.map(r1)}Z`; }
  const ringE = (k0, k1) => ellPath(200, 460, 118 * k0, 32 * k0) + ellPath(200, 460, 118 * k1, 32 * k1); let tick = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, A = E(a, 1.02), B = E(a, i % 4 ? 1.07 : 1.12); tick += `M${A.map(r1)}L${B.map(r1)}`; }
  s += nl(ellPath(200, 460, 140, 38), '#4d4f8d') + path(ringE(1.18, 1.14), { fill: brass, 'fill-rule': 'evenodd', stroke: I, 'stroke-width': .8 }) + path(ringE(1, .965), { fill: brass, 'fill-rule': 'evenodd', stroke: I, 'stroke-width': .8 }) + path(tick, { stroke: bHi, 'stroke-width': 1.2, opacity: .85 }) + p(rose, bHi, .9) + nl(half, bLo, { opacity: .75 }) + p(ellPath(200, 460, 9, 2.8), bHi, .9);
  s += glow(200, 460, 112, 26, '#fff4d8', .55, .5);
  /* ---- right: telescope on its tripod, looking at the moon ---- */
  const leg = (x0, y0, x1, y1) => cel(limb([[x0, y0], [x1, y1]], 4.4, 3, 6), wood, nl(limb([[x0 - 1.6, y0], [x1 - 1.4, y1]], 1.2, .8, 6), wHi), 1.2) + p(`M${x1 - 4},${y1 - 6}l8,-1l.6,8l-8,1z`, brass, 1);
  s += nl(ellPath(346, 452, 58, 9), '#24245a', { opacity: .5 }) + leg(344, 300, 354, 456) + leg(338, 300, 300, 446) + leg(350, 300, 394, 442) + path('M318,382L377,382L350,396Z', { fill: 'none', stroke: I, 'stroke-width': 4.4, 'stroke-linejoin': 'round' }) + path('M318,382L377,382L350,396Z', { fill: 'none', stroke: brass, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
  s += p('M334,286h20l5,17h-30z', brass, 1.2) + nl('M336,288h5l-3,14h-6z', bHi);
  // the tube lies along x, then is turned; the lens end is on the left
  const tube = cel(rect(-78, -13, 26, 26), brass, nl(rect(-78, -13, 26, 7), bHi) + nl(rect(-78, 5, 26, 9), bLo, { opacity: .75 }), 1.3) + cel(rect(-52, -10.6, 78, 21.2), '#3d4a8a', nl(rect(-52, -10.6, 78, 5), '#8a98d6') + nl(rect(-52, 4.4, 78, 7), '#272c62', { opacity: .8 }), 1.3) + [-52, -14, 22].map(x => cel(rect(x - 3, -12, 6.6, 24), brass, nl(rect(x - 3, -12, 6.6, 6), bHi) + nl(rect(x - 3, 5, 6.6, 8), bLo, { opacity: .75 }), 1.1)).join('') + cel(rect(26, -7, 24, 14), brass, nl(rect(26, -7, 24, 4), bHi) + nl(rect(26, 3, 24, 5), bLo, { opacity: .75 }), 1.2) + cel(rect(50, -5, 14, 10), '#3d4a8a', nl(rect(50, -5, 14, 3), '#8a98d6'), 1.1) + p(rect(64, -6.4, 5, 12.8), brass, 1.1)
    + p('M-81,-14.6h5v29h-5z', bHi, 1.2) + p(rect(-30, -22, 44, 7), brass, 1.1) + nl(rect(-30, -22, 44, 2.4), bHi) + p(rect(-34, -23, 5, 9), bHi, 1) + p('M-22,-15v5M6,-15v5', 'none', 2) + circ(38, 12, 4, { fill: bHi, stroke: I, 'stroke-width': 1.1 });
  s += g(tube, { transform: 'translate(344,280) rotate(38)' }) + circ(344, 283, 5, { fill: bHi, stroke: I, 'stroke-width': 1.2 });
  /* ---- left: a table with a star globe, a chart, a lantern ---- */
  s += nl(ellPath(56, 452, 48, 8), '#24245a', { opacity: .5 }) + p('M50,376H62L60,430Q74,436 86,450H76Q64,440 56,438Q48,440 36,450H26Q38,436 52,430Z', wood, 1.3) + nl('M51,378h3.4l-1,52l-14,12q8,-8 12.6,-12z', wHi);
  s += cel('M4,372V379A52,10 0 0 0 108,379V372Z', wood, nl(rect(4, 372, 26, 18), wHi, { opacity: .7 }), 1.3) + cel(ellPath(56, 372, 52, 10), wHi, nl(ellPath(56, 372, 46, 8.2) + ellPath(56, 372, 43.6, 7.6), wood, { 'fill-rule': 'evenodd', opacity: .8 }) + glow(94, 370, 50, 12, '#ffd98a', .7), 1.3);
  s += p('M22,372L66,366L82,375L36,381Z', '#efe3c8', 1.1) + l('M34,374l24,-3.4M38,377l28,-4', 1, .4) + path('M46,376L54,371L62,374L70,371.6', { fill: 'none', stroke: '#6a6ab0', 'stroke-width': 1 }) + nl(dots([[46, 376], [54, 371], [62, 374], [70, 371.6]], 1.2), '#b0603c');
  s += p('M36,366Q40,358 46,357V351H52V357Q58,358 62,366Q49,371 36,366Z', brass, 1.2) + nl('M39,365Q42,359 47,358V352H49V358Q45,360 43,366Z', bHi) + glow(49, 322, 46, 46, '#cfd8ff', .35);
  const belt = (f, c, c2) => g(path(`M14,322A35,9 0 0 ${f} 84,322`, { fill: 'none', stroke: I, 'stroke-width': 4.8 }) + path(`M14,322A35,9 0 0 ${f} 84,322`, { fill: 'none', stroke: c, 'stroke-width': 3 }) + path(`M14,321A35,9 0 0 ${f} 84,321`, { fill: 'none', stroke: c2, 'stroke-width': .9 }), { transform: 'rotate(-14 49 322)' });
  s += belt(1, bLo, brass) + cel(ellPath(49, 322, 18, 18), '#4a59a8', nl(ellPath(43, 315, 10, 9), '#7f90d8', { opacity: .7 }) + path('M36,316L46,310L56,318L62,312M42,330L54,326L60,334', { fill: 'none', stroke: '#e6ecff', 'stroke-width': .8, opacity: .8 }) + nl(dots([[36, 316], [46, 310], [56, 318], [62, 312], [42, 330], [54, 326], [60, 334]], 1.3), '#ffffff') + nl(curve([[56, 302], [62, 322], [46, 340], [70, 344], [74, 304]]), '#272c62', { opacity: .55 }), 1.2);
  const hoop = (rx, ry, a, w = 3) => { const t = { transform: `rotate(${a} 49 322)` }; return ell(49, 322, rx, ry, { fill: 'none', stroke: I, 'stroke-width': w + 1.8, ...t }) + ell(49, 322, rx, ry, { fill: 'none', stroke: brass, 'stroke-width': w, ...t }) + ell(48.4, 321.2, rx, ry, { fill: 'none', stroke: bHi, 'stroke-width': .9, ...t }); };
  s += hoop(28, 28, 0) + belt(0, brass, bHi) + path('M34,298Q26,330 60,346', { fill: 'none', stroke: I, 'stroke-width': 4 }) + path('M34,298Q26,330 60,346', { fill: 'none', stroke: bHi, 'stroke-width': 2.2 }) + p('M46,295h6v-5q-3,-4 -6,0z', brass, 1.1);
  s += glow(94, 344, 62, 58, '#ffd98a', .95, .45) + p('M84,372L82,342H106L104,372Z', '#ffefb8', 1.3) + nl(ellPath(94, 358, 4, 9), '#ffffff') + nl('M94,346q-5,7 0,13q5,-6 0,-13z', '#ffb14a') + l('M90,342V372M98.6,342V372', 1.2, 1) + p(rect(80, 370, 28, 5), brass, 1.1) + p('M79,343L88,331H100L109,343Z', brass, 1.2) + nl('M81,342L89,332H93L87,342Z', bHi) + path('M88,331q0,-13 6,-13t6,13', { fill: 'none', stroke: I, 'stroke-width': 1.8 });
  /* ---- night flowers over the right-hand pier and rail ---- */
  const lv = [], fv = [], rv = rng(27); for (const [x, y, n, a, b] of [[272, 326, 16, 24, 7], [300, 342, 10, 22, 6], [252, 344, 7, 14, 6], [286, 362, 8, 8, 16], [386, 340, 12, 18, 8]]) for (let i = 0; i < n; i++) { const u = x + (rv() - .5) * 2 * a, v = y + (rv() - .5) * 2 * b; lv.push([u, v, 4.6 + rv() * 2.6, 2.2 + rv() * 2]); if (i % 4 === 0) fv.push([u + 2, v - 2, 5 + rv() * 2, rv() * 6]); }
  s += foliage(lv, ['#3a5a86', ['#4a7296', '#41668e'], ['#6a94ae', '#5a84a4']], ivyLeaf, I, .8) + nl(fv.map(q => blossom(...q, 1)).join(''), '#eef1ff', { stroke: '#6a6ab0', 'stroke-width': .8 }) + nl(dots(fv, 1.4), '#ffe08a') + fv.map(([x, y]) => glow(x, y, 13, 13, '#dfe6ff', .4)).join('');
  const rt = rng(77); let tw = ''; for (let i = 0; i < 26; i++) { const x = rt() * 400, y = 14 + rt() * 250; if (Math.hypot(x - 74, y - 126) > 48) tw += path(starD(x, y, 1.8 + rt() * 3, .28, 4), { fill: ['#ffffff', '#fff0c8', '#dfe6ff'][i % 3], class: 'tw', style: `animation-delay:${(rt() * 3).toFixed(2)}s` }); }
  const shoot = lin('shoot', 252, 196, 300, 160, [[0, '#ffffff', 0], [1, '#ffffff', .95]]);
  return done(s + nl('M252,196L299,159.4L301,161.6Z', shoot) + path(starD(301, 160, 4.6, .3, 4), { fill: '#ffffff' }), tw);
});
sceneDef('city', '霓虹都市', ['street', 'cool', 'party', 'sporty'], P => {
  const K = sceneKit(P, { ink: '#1a1338' }), { I, nl, p, l, ellPath, pen, cel, grad, glow, rect, pile, curve, sag, cord, dots, bricks, done } = K;
  const pink = '#ff74b4', cyan = '#74eef2', amber = '#ffd06a', lime = '#9dffb4', vio = '#b79bff', cream = '#fff3dc', at = (x, y, k, a = 0) => ({ transform: `translate(${x},${y})${a ? ` rotate(${a})` : ''} scale(${k})` });
  /* a bent glass tube: glow, colour, a white core */
  const neon = (d, c, w = 2.6) => [[w * 3.6, .16], [w * 2.1, .34], [w, 1]].map(([q, o]) => path(d, { fill: 'none', stroke: c, 'stroke-width': r1(q), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o })).join('') + path(d, { fill: 'none', stroke: '#ffffff', 'stroke-width': r1(w * .36), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .95 });
  const box = (x, y, w, h, c, lit, dk, lw = 1.2, a = 4, b = 6) => cel(rect(x, y, w, h), c, nl(rect(x, y, a, h), lit) + nl(rect(x + w - b, y, b, h), dk, { opacity: .7 }), lw);
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#1d1650'], [.24, '#43247a'], [.44, '#9a4498'], [.56, '#f07f96'], [.64, '#ffbd86']])) + glow(200, 300, 220, 130, '#ffd3a0', .75, .45);
  s += [[236, 196, 150, 15, 3], [130, 160, 110, 11, 6], [262, 132, 90, 9, 9]].map(([x, y, w, h, q]) => nl(K.heapD(x, y, w, h, q, 8), '#e58ab4', { opacity: .28 })).join('');
  /* ---- far: towers in the haze ---- */
  const r = rng(8), tower = (x, w, h, c, W, q) => { let d = rect(x, 330 - h, w, h) + (q === 1 ? rect(x + w * .3, 330 - h - 10, w * .4, 10) + rect(x + w * .48, 330 - h - 30, 1.6, 20) : q === 2 ? `M${x},${330 - h}L${x + w / 2},${330 - h - 24}L${x + w},${330 - h}Z` + rect(x + w / 2 - .7, 330 - h - 40, 1.4, 20) : q === 3 ? rect(x + 4, 330 - h - 14, 3, 14) + rect(x + 13, 330 - h - 14, 3, 14) + rect(x + 1, 330 - h - 26, 18, 13) : ''); const win = pile(); for (let v = 330 - h + 8; v < 316; v += 9) for (let u = x + 4; u < x + w - 5; u += 7) if (r() > .46) win.add(W[Math.floor(r() * W.length)], rect(u, v, 3.4, 4.6)); return nl(d, c) + win.out({ opacity: .8 }); };
  s += [[96, 30, 150, 2], [130, 26, 110, 0], [160, 34, 186, 1], [198, 26, 128, 0], [228, 32, 160, 3], [264, 28, 120, 0], [288, 26, 176, 1]].map(([x, w, h, q]) => tower(x, w, h, '#a2519f', ['#ffd9a0', '#f7a3c0'], q)).join('') + nl(rect(90, 270, 230, 62), grad('hz', [[0, '#ffb58c', 0], [1, '#ffb58c', .55]]));
  s += [[104, 26, 86, 3], [134, 22, 62, 0], [176, 24, 74, 0], [214, 28, 92, 2], [250, 26, 66, 0], [276, 30, 100, 3]].map(([x, w, h, q]) => tower(x, w, h, '#6a3a90', ['#ffe0a0', '#8fe6ee', '#ffb0cc'], q)).join('');
  /* ---- the elevated line with a lit train ---- */
  s += nl(rect(120, 292, 7, 60) + rect(273, 292, 7, 60) + rect(196, 292, 6, 44), '#36265f') + nl(rect(90, 282, 230, 11), '#3f2c70') + nl(rect(90, 282, 230, 2.4), '#8a5cae');
  s += cel('M96,262H286Q298,262 302,272L304,282H96Z', '#dcd9ee', nl(rect(90, 262, 220, 3.4), '#ffffff') + nl(rect(90, 276, 220, 3), '#e2607f') + nl(rect(90, 279, 220, 4), '#9a94bf'), 1.1) + nl([102, 116, 130, 152, 166, 180, 202, 216, 230, 252, 266].map(x => rect(x, 266, 11, 7)).join(''), '#ffe9ad', { stroke: I, 'stroke-width': .7 }) + p('M284,266h9q4,3 5,7h-14z', '#7fd9e6', .9) + l('M146,263V282M196,263V282M246,263V282', 1, .7) + circ(300, 278, 1.8, { fill: '#fff6cc' }) + glow(306, 278, 18, 9, '#fff0b8', .8);
  // the street running away under it: shop windows on both sides, tail lights, lamps
  s += nl(rect(90, 293, 230, 112), '#3a2868') + nl('M168,293H232V334H168Z', '#e98aa0') + nl('M176,334V306h10v-8h12v14h10v-10h12v32z', '#8a4a94') + nl('M104,404L170,333H230L296,404Z', '#54387f');
  const wallX = (sd, t) => 200 + sd * lerp(94, 30, t), top = t => lerp(296, 321, t), bot = t => lerp(404, 334, t), quad = (sd, t0, t1, a, b) => `M${[[t0, a], [t1, a], [t1, b], [t0, b]].map(([t, v]) => r1(wallX(sd, t)) + ',' + r1(lerp(top(t), bot(t), v))).join('L')}Z`;
  for (const sd of [-1, 1]) { s += nl(quad(sd, 0, 1, 0, 1), sd < 0 ? '#4a3278' : '#573a80'); [[.02, .26, amber, pink], [.32, .52, pink, cyan], [.57, .74, cyan, amber], [.78, .93, amber, vio]].forEach(([a, b, c, d], k) => { s += nl(quad(sd, a, b, .5, .92), sd < 0 ? c : d, { opacity: .85 }) + nl(quad(sd, a, b, .32, .44), sd < 0 ? d : c, { opacity: .95 }) + nl(quad(sd, lerp(a, b, .47), lerp(a, b, .53), .5, .92), '#4a3278'); }); }
  s += [[-1, .14], [-1, .5], [1, .2], [1, .56]].map(([sd, t]) => glow(200 + sd * lerp(66, 26, t), lerp(396, 336, t), lerp(30, 12, t), lerp(12, 5, t), sd < 0 ? '#ffb87a' : '#ff9ad0', .7)).join('') + glow(200, 352, 80, 30, '#ff9f9a', .45) + [[186, 345], [214, 340]].map(([x, y], k) => nl(rect(x - 7, y - 6, 14, 7), '#2f2158') + nl(rect(x - 5, y - 9, 10, 4), '#6a4a98') + nl(dots([[x - 5, y - 2.6], [x + 5, y - 2.6]], 1.5), k ? '#fff3c4' : '#ff5a6a') + glow(x, y - 2, 14, 7, k ? '#fff3c4' : '#ff5a6a', .7)).join('');
  /* ---- left: a house with a noodle bar on the ground floor ---- */
  const LW = rect(-10, 0, 112, 236);
  s += cel(LW, grad('lw', [[0, '#3a2c68'], [1, '#5a3a78']]), bricks(-10, 0, 112, 236, 4, ['#4a3678', '#33275e', '#5c4084'], '#2a1f50', 17, 8) + nl(rect(92, 0, 12, 236), '#ff8fb0', { opacity: .22 }), 1.4) + cel(rect(-10, -4, 118, 12), '#6d4a8e', nl(rect(-10, -4, 118, 3), '#9a72b8'), 1.2);
  const win = (x, y, w, h, on, inner = '') => (on ? glow(x + w / 2, y + h / 2, w, h * .9, amber, .4) : '') + p(rect(x - 3, y - 3, w + 6, h + 6), '#7b5896', 1.1) + cel(rect(x, y, w, h), on ? '#ffdf94' : '#2c2560', inner + (on ? '' : nl(`M${x},${y + h * .6}L${x + w * .7},${y}h${w * .24}L${x},${y + h}Z`, '#5a55a0', { opacity: .6 })), 1) + l(`M${x + w / 2},${y}V${y + h}M${x},${y + h * .42}H${x + w}`, 1.8, 1) + p(rect(x - 5, y + h + 2, w + 10, 5), '#9a72b8', 1.1);
  s += win(8, 26, 30, 42, 1, nl(rect(8, 26, 9, 42), '#f7b7a0') + nl(rect(29, 26, 9, 42), '#f7b7a0')) + win(56, 26, 30, 42, 0) + win(8, 98, 30, 42, 0) + win(56, 98, 30, 42, 1, nl('M60,140v-8h8v8zM64,132q-7,-4 -5,-11q5,2 5,8q0,-8 6,-10q0,8 -6,13z', '#5f7a5a') + nl('M72,140v-14h12v14z', '#b4704f'));
  s += p('M12,140V146H34V140M54,146H90', 'none', 1) + box(10, 150, 30, 22, '#c9c3da', '#ece8f6', '#8f88b0', 1.1) + circ(21, 161, 8, { fill: '#8f88b0', stroke: I, 'stroke-width': 1 }) + l('M21,153V169M13,161H29M15.4,155.4L26.6,166.6M26.6,155.4L15.4,166.6', .9, .8) + l('M33,155v12M36,155v12', 1, .6) + path('M96,8V228', { stroke: I, 'stroke-width': 6 }) + path('M96,8V228', { stroke: '#8a6aa8', 'stroke-width': 3.6 }) + p(rect(92, 70, 8, 4) + rect(92, 150, 8, 4), '#6d4a8e', .9);
  // signboard, awning, lanterns, curtain, counter
  const inside = rect(-10, 252, 108, 96);
  s += cel(inside, grad('in', [[0, '#ffcf7c'], [.7, '#f79a56'], [1, '#d9704a']]), nl(rect(-10, 304, 108, 3), '#a5503c') + nl([[2, 292, 6, 12], [10, 288, 5, 16], [17, 294, 7, 10], [52, 290, 6, 14], [60, 294, 6, 10], [68, 288, 5, 16], [76, 293, 7, 11]].map(q => rect(...q)).join(''), '#c25a3f') + nl(rect(26, 296, 20, 8), '#8f4236') + glow(44, 300, 60, 40, '#fff2c0', .6), 1.2);
  s += box(-10, 344, 114, 9, '#a8674a', '#d6966c', '#7a4540', 1.2, 0, 0) + cel(rect(-10, 353, 110, 52), '#7a4a56', K.planks(-10, 353, 110, 52, 12, ['#7a4a56', '#86525c', '#6d4250'], '#452a44', 5, { grain: 1, knots: 0 }) + nl(rect(-10, 353, 110, 5), '#45284a', { opacity: .5 }) + glow(44, 404, 70, 30, '#ff9f5c', .4), 1.2) + box(92, 246, 12, 159, '#8a5560', '#b97f7a', '#5a3448', 1.2, 3, 4);
  s += [[14, 336], [62, 337]].map(([x, y]) => p(`M${x - 11},${y}H${x + 11}Q${x + 9},${y + 8} ${x + 4},${y + 9}H${x - 4}Q${x - 9},${y + 8} ${x - 11},${y}Z`, cream, 1.1) + nl(`M${x - 10},${y + 2.4}h20l-.6,2h-18.8z`, '#d9544f') + nl(ellPath(x, y, 9, 2), '#ffcf7c') + pen(`M${x - 4},${y - 4}q-3,-6 1,-11q3,-5 0,-10M${x + 4},${y - 4}q-3,-5 1,-10`, 1.6, .7, '#ffffff')).join('');
  for (let i = 0; i < 4; i++) { const x = -8 + i * 25.4; s += cel(`M${r1(x)},256h23.4v${36 + (i % 2) * 3}q-11,4 -23.4,0z`, '#d9544f', nl(rect(x, 256, 5, 46), '#f08373', { opacity: .8 }) + nl(rect(x + 17, 256, 7, 46), '#a83c4c', { opacity: .7 }), 1.1); }
  s += nl('M26,270h34q-1,13 -10,15h-14q-9,-2 -10,-15z', cream) + nl('M30,274h26v2h-26z', '#d9544f') + ln('M34,268q-2,-3 0,-6M43,268q-2,-3 0,-6M52,268q-2,-3 0,-6', cream, 1.6, { pen: false }) + path('M-10,256H94', { stroke: I, 'stroke-width': 4.6 }) + path('M-10,256H94', { stroke: '#c98d5c', 'stroke-width': 2.6 });
  s += cel('M-10,226H98L110,250H-10Z', '#4f7f8c', [0, 2, 4, 6, 8].map(i => nl(`M${-10 + i * 12},226h12l${i * 1.3 + .6},24h-13z`, cream)).join('') + nl('M-10,243H110V250H-10Z', I, { opacity: .25 }), 1.3) + p('M-10,250H110q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8q-3,8 -7.5,8t-7.5,-8z', '#4f7f8c', 1.1);
  const lan = (x, y) => l(`M${x},${y - 14}V${y - 8}`, 1.2, 1) + glow(x, y + 3, 28, 26, '#ff9a6a', .75) + cel(`M${x - 5},${y - 7}C${x - 12},${y - 3} ${x - 12},${y + 9} ${x - 5},${y + 13}H${x + 5}C${x + 12},${y + 9} ${x + 12},${y - 3} ${x + 5},${y - 7}Z`, '#e8584f', nl(ellPath(x - 1, y + 3, 6, 8), '#ffb07a', { opacity: .85 }) + l(`M${x - 11},${y - 1}h22M${x - 12},${y + 3}h24M${x - 11},${y + 7}h22`, .8, .45), 1.1) + p(rect(x - 5, y - 8.6, 10, 2.4) + rect(x - 5, y + 12, 10, 2.4), '#3a2a50', .9);
  s += lan(6, 272) + lan(84, 272) + [[20, 372], [66, 374]].map(([x, y]) => p(`M${x - 2.4},${y + 3}h4.8v28h-4.8z`, '#b9b3cf', 1) + p(`M${x - 11},${y + 33}Q${x},${y + 27} ${x + 11},${y + 33}Z`, '#8f88b0', 1) + cel(`M${x - 13},${y - 2}a13,4.4 0 0 1 26,0v3a13,4.4 0 0 1 -26,0z`, '#d9544f', nl(ellPath(x, y - 2, 13, 4.4), '#f08373'), 1.1)).join('');
  // the neon bowl over the awning, the upright sign on its bracket
  s += p('M4,186H84V224H4Z', '#241a48', 1.3) + neon('M20,204H68Q66,217 54,218H34Q22,217 20,204ZM16,204H72', pink, 2.4) + neon('M50,203L70,190M44,203L62,188', amber, 1.8) + neon('M30,200q-3,-4 0,-7M38,200q-3,-4 0,-7', cyan, 1.7);
  s += l('M100,72H112M100,188H112', 3, 1, '#8a6aa8') + box(108, 62, 26, 136, '#2a1f54', '#5c4a94', '#1c143e', 1.3, 3, 4) + neon('M112,66h18v128h-18z', vio, 1.7) + neon('M121,91a5.2,4.4 0 1 0 .1,0M114.6,85.6v.1M118.6,81v.1M123.6,81v.1M127.4,85.6v.1', pink, 2.6) + neon('M121,103l2.4,5.6l6,.5l-4.6,3.8l1.5,5.9l-5.3,-3.2l-5.3,3.2l1.5,-5.9l-4.6,-3.8l6,-.5z', amber, 1.6) + neon('M115,130h10v6q0,6 -5,6t-5,-6zM125,132q5,0 5,3.6t-5,3.4M117,126v-3M122,126v-3', cyan, 1.7) + neon('M121,154V178M114,171L121,179L128,171', lime, 2.2);
  /* ---- right: brick house with a fire escape, a sneaker and record shop ---- */
  s += cel(rect(300, 0, 112, 236), grad('rw', [[0, '#4a2b62'], [1, '#7a3f78']]), bricks(300, 0, 112, 236, 11, ['#5c3570', '#432858', '#8a4a80'], '#33204c', 17, 8) + nl(rect(300, 0, 9, 236), '#ff9fb0', { opacity: .28 }), 1.4) + cel(rect(294, -4, 118, 12), '#8a5290', nl(rect(294, -4, 118, 3), '#c07fb4'), 1.2);
  s += win(330, 30, 28, 44, 0) + win(376, 30, 28, 44, 1, nl(rect(376, 30, 28, 8), '#e08a6a')) + win(330, 116, 28, 44, 1, nl('M330,116h9v44h-9zM349,116h9v44h-9z', '#c9a0d8')) + win(376, 116, 28, 44, 0);
  const iron = '#6f6590', bar = (d, w = 2) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: iron, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  for (const y of [86, 172]) { let q = ''; for (let x = 322; x < 412; x += 8) q += `M${x},${y - 20}V${y}`; s += bar(q, 1) + bar(`M320,${y - 20}H412M320,${y}V${y - 20}`, 1.8) + p(rect(318, y, 94, 5), iron, 1.1); }
  s += bar('M328,172L372,90M338,172L382,90M331.6,165h10M336.6,156h10M341.4,147h10M346.2,138h10M351,129h10M355.8,120h10M360.6,111h10M365.6,102h10', 1.4) + bar('M326,177V214M336,177V214M326,184h10M326,192h10M326,200h10M326,208h10', 1.3);
  s += p(rect(304, 188, 106, 44), '#241a48', 1.3) + neon('M318,222H372Q380,221 378,214Q374,209 364,208Q354,206 348,198L340,203Q330,207 322,200Q317,206 318,222ZM318,216H377M346,201l-5,5M351,205l-5,5', cyan, 2.2) + neon('M382,212Q396,210 402,197M381,206Q392,203 396,193M380,200Q387,198 390,190', pink, 1.9);
  s += cel(rect(300, 232, 112, 173), '#54346e', nl(rect(300, 232, 4, 173), '#8a5a9c') + nl(rect(300, 232, 112, 8), I, { opacity: .3 }), 1.3) + glow(368, 316, 80, 70, '#ff9fd0', .5) + cel(rect(330, 248, 78, 128), grad('shop', [[0, '#ffc4dc'], [.6, '#f58fc0'], [1, '#b765b8']]), nl(rect(330, 306, 80, 4) + rect(330, 346, 80, 4), '#7a3f86') + nl(rect(330, 306, 80, 1.4) + rect(330, 346, 80, 1.4), '#ffe3ee'), 1.2);
  const kick = (x, y, c, c2, k = 1) => g(p('M0,0H24Q27,-1 26,-5Q24,-8 18,-9Q14,-10 11,-15L7,-12.6Q4,-11 1,-14Q-1,-8 0,0Z', c, 1.1) + nl('M0,-3H26.4Q27,0 24,0H0Z', '#ffffff', { stroke: I, 'stroke-width': .9 }) + l('M9,-13l-2.6,3M12.4,-11l-2.6,3M15.4,-9.6l-2.4,2.6', 1, .9, c2), at(x, y, k));
  s += kick(336, 305, '#e2564f', cream) + kick(370, 305, '#4f8fd0', cream) + kick(338, 345, '#f2b13f', I) + kick(372, 345, '#f7f3ea', pink);
  s += [[348, 274], [384, 268]].map(([x, y], i) => circ(x, y, 14 - i * 2, { fill: '#2a1f48', stroke: I, 'stroke-width': 1.2 }) + circ(x, y, 10 - i * 1.6, { fill: 'none', stroke: '#5a4a80', 'stroke-width': .9 }) + circ(x, y, 7 - i, { fill: 'none', stroke: '#5a4a80', 'stroke-width': .9 }) + circ(x, y, 4, { fill: [amber, cyan][i], stroke: I, 'stroke-width': .8 }) + circ(x, y, .9, { fill: I })).join('') + nl('M332,376L370,248H384L346,376ZM352,376L390,248H394L356,376Z', '#ffffff', { opacity: .26 }) + path(rect(330, 248, 78, 128), { fill: 'none', stroke: I, 'stroke-width': 1.3 }) + p(rect(326, 376, 86, 6), '#8a5a9c', 1.1);
  s += neon('M326,244H410', amber, 1.8);
  /* ---- a vending machine ---- */
  s += glow(308, 352, 66, 70, cyan, .55) + nl('M288,406h44l8,5h-48z', I, { opacity: .4 }) + box(286, 306, 40, 100, '#e7edf7', '#ffffff', '#9fb0d0', 1.4, 4, 6) + cel(rect(290, 311, 26, 60), '#c7f7f4', nl(rect(290, 329, 26, 2.4) + rect(290, 348, 26, 2.4) + rect(290, 367, 26, 4), '#7fa8c4') + [0, 1, 2].map(i => [0, 1, 2, 3].map(k => nl(rect(292 + k * 6, 317 + i * 19 - (k % 2) * 2, 4.2, 12 + (k % 2) * 2), ['#e2564f', '#f2b13f', '#5fae7f', '#4f8fd0', '#b765b8'][(i * 2 + k) % 5]) + nl(rect(292.6 + k * 6, 319 + i * 19 - (k % 2) * 2, 1.1, 8), '#ffffff', { opacity: .8 })).join('')).join('') + nl('M290,371L306,311h7L297,371Z', '#ffffff', { opacity: .35 }), 1.1) + p(rect(318.4, 316, 5, 12), '#3a2f5c', .9) + nl(dots([[320.9, 319], [320.9, 323]], 1), lime) + p(rect(318.6, 334, 4.6, 8), '#c0cbe0', .8) + p(rect(293, 380, 20, 12), '#3a2f5c', 1) + nl(rect(293, 380, 20, 3), '#1a1338') + p(rect(288, 404, 7, 4) + rect(317, 404, 7, 4), '#3a2f5c', .9);
  /* ---- wires and lanterns strung over the street ---- */
  s += cord(sag(100, 26, 306, 44, 20), I, 1.6) + cord(sag(100, 40, 306, 22, 26), I, 1.3) + cord(sag(134, 118, 300, 104, 12), I, 1.2); const st = sag(134, 118, 300, 104, 12, 12); s += st.slice(1, -1).map(([x, y], i) => glow(x, y + 5, 11, 11, i % 2 ? amber : '#ffb0c8', .75) + p(`M${r1(x - 1.6)},${r1(y)}h3.2v2q2.4,2 2,4.6a3.6,3.6 0 0 1 -7.2,0q-.4,-2.6 2,-4.6z`, i % 2 ? '#ffe6a0' : '#ffd0de', .8)).join('');
  /* ---- the wet street ---- */
  s += nl(rect(-4, 404, 408, 100), grad('road', [[0, '#4a3478'], [.3, '#33265f'], [1, '#1f1846']]));
  s += [[44, 424, 58, 42, '#ff9a5c', .75], [44, 470, 40, 40, '#ff9a5c', .4], [122, 440, 26, 60, pink, .6], [200, 424, 90, 34, '#ffb08c', .55], [306, 436, 30, 54, cyan, .7], [366, 430, 54, 48, '#ff86c4', .7], [366, 478, 40, 34, vio, .5], [170, 480, 60, 30, vio, .35], [250, 474, 50, 30, pink, .3]].map(([x, y, a, b, c, o]) => glow(x, y, a, b, c, o, .5)).join('');
  let zeb = ''; for (let i = 0; i < 9; i++) { const X = (u, y) => 200 + (u - 200) * (y - 300) / 130, a = 62 + i * 32; zeb += `M${r1(X(a, 432))},432L${r1(X(a + 17, 432))},432L${r1(X(a + 17, 484))},484L${r1(X(a, 484))},484Z`; } s += nl(zeb, '#d9cdf0', { opacity: .62 });
  const rp = rng(29); let ripA = '', ripB = ''; for (let i = 0; i < 70; i++) { const y = 409 + rp() * 90, x = rp() * 400, L = 6 + rp() * 20; const d = `M${r1(x)},${r1(y)}q${r1(L / 2)},${r1(-.8 - rp())} ${r1(L)},0q${r1(-L / 2)},${r1(1 + rp())} ${r1(-L)},0Z`; if (i % 2) ripA += d; else ripB += d; } s += nl(ripA, '#1a1338', { opacity: .5 }) + nl(ripB, '#ffd9ec', { opacity: .42 });
  // puddles that hold the signs
  const pud = (x, y, a, b, k, inner) => { const d = curve([[x - a, y + b * .1], [x - a * .56, y - b * .7], [x - a * .1, y - b * .5], [x + a * .4, y - b], [x + a, y - b * .3], [x + a * .74, y + b * .5], [x + a * .2, y + b * .6], [x - a * .3, y + b], [x - a * .8, y + b * .7]]); return path(d, { fill: '#1a1338', opacity: .35, transform: 'translate(0,1.4)' }) + g(nl(d, '#5a3f92') + inner, { 'clip-path': K.ctx.clip(d) }) + path(d, { fill: 'none', stroke: '#c9a6ea', 'stroke-width': .8, opacity: .5 }); };
  s += pud(76, 488, 44, 8, 3, glow(60, 488, 30, 12, pink, .9) + nl('M50,484q10,3 24,0t24,0M44,490q14,-3 30,0', 'none', { stroke: '#ffd0e4', 'stroke-width': 1.4 })) + pud(334, 476, 40, 7, 5, glow(320, 476, 26, 12, cyan, .95) + nl('M306,474q10,2 22,0t22,1M312,479q10,-2 26,0', 'none', { stroke: '#e6ffff', 'stroke-width': 1.3 }));
  s += box(-6, 403, 118, 7, '#8a74b0', '#8a74b0', '#8a74b0', 1.1, 0, 0) + nl(rect(-6, 403, 118, 2), '#c9b4e6') + box(282, 403, 124, 7, '#8a74b0', '#8a74b0', '#8a74b0', 1.1, 0, 0) + nl(rect(282, 403, 124, 2), '#c9b4e6');
  // hydrant
  s += nl(ellPath(118, 418, 15, 3.4), I, { opacity: .45 }) + cel('M110,416V396Q110,386 118,385Q126,386 126,396V416Z', '#d9544f', nl(rect(110, 384, 4, 34), '#f58a76') + nl(rect(121, 384, 6, 34), '#9c3550', { opacity: .8 }), 1.2) + p('M107,415h22v4h-22z M108,395h20v3.6h-20z M115,385v-3.6h6v3.6z', '#d9544f', 1.1) + p(ellPath(107.6, 404, 3, 3.6) + ellPath(128.4, 404, 3, 3.6), '#f58a76', 1) + circ(118, 405, 3, { fill: '#f2d6b0', stroke: I, 'stroke-width': 1 });
  s += glow(200, 462, 100, 18, '#ffe6f2', .6, .5);
  const wink = (x, y, a, b, c, d) => g(glow(x, y, a, b, c, .5, .4), { class: 'tw', style: `animation-delay:${d}s` });
  return done(s, wink(44, 206, 60, 34, pink, 0) + wink(121, 110, 30, 60, vio, .8) + wink(350, 212, 66, 34, cyan, 1.4) + wink(368, 310, 60, 60, '#ffb0dc', .4) + st.slice(1, -1).map(([x, y], i) => i % 3 ? '' : g(glow(x, y + 5, 14, 14, '#ffe6b0', .8, .4), { class: 'tw', style: `animation-delay:${(i * .37).toFixed(2)}s` })).join(''));
});
sceneDef('newyear', '新春庙会', ['chinese', 'party', 'winter', 'fantasy'], P => {
  const K = sceneKit(P, { ink: '#421a28' }), { I, nl, p, l, ellPath, pen, sh, cel, grad, glow, rect, pile, curve, land, limb, blossom, dots, clumpD, paving, done } = K;
  const red = '#c93a3c', rHi = '#ea6a56', rLo = '#96283a', gold = '#e9b650', gHi = '#ffe6a0', gLo = '#b37a2c', jade = '#4a9a84', jHi = '#86cdb0', jLo = '#2d6a62', blue = '#3f6a9e', snow = '#fbfbff', cream = '#fdf0dc';
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#2b1c52'], [.3, '#64296a'], [.52, '#c24a68'], [.68, '#f5a06c'], [.74, '#ffcf8f']])) + glow(200, 330, 260, 150, '#ffd592', .7, .5);
  /* ---- fireworks: sparks that run out thin ---- */
  const burst = (x, y, R, n, c, c2, k = 0) => { let a1 = '', b1 = '', e = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k, q = R * (i % 2 ? 1 : .72), w = .055, u = Math.cos(a), v = Math.sin(a), d = `M${r1(x + Math.cos(a - w) * R * .22)},${r1(y + Math.sin(a - w) * R * .22)}Q${r1(x + u * q * .7)},${r1(y + v * q * .7)} ${r1(x + u * q)},${r1(y + v * q + R * .08)}Q${r1(x + u * q * .66)},${r1(y + v * q * .66)} ${r1(x + Math.cos(a + w) * R * .22)},${r1(y + Math.sin(a + w) * R * .22)}Z`; if (i % 2) a1 += d; else b1 += d; e += disc(x + u * q * 1.1, y + v * q * 1.1 + R * .1, i % 2 ? 1.5 : 1.1); } return glow(x, y, R * 1.25, R * 1.25, c, .34, .5) + glow(x, y, R * .34, R * .34, '#fff6dc', .95, .5) + nl(a1, c) + nl(b1, c2) + nl(e, '#fff6dc'); };
  const rs = rng(3); s += nl(Array.from({ length: 60 }, () => disc(rs() * 400, rs() * 150, .4 + rs() * .8)).join(''), '#ffe9d6', { opacity: .75 });
  s += burst(78, 74, 50, 26, '#ffd070', '#ff9a5c') + burst(330, 62, 44, 24, '#ff9ac0', '#ffd9a0', .1) + burst(204, 34, 26, 18, '#9fe6e0', '#e6fff4', .2);
  /* ---- far: temple roofs on the hill, a pagoda; pale, no line ---- */
  const hall = (x, y, w, c, c2) => nl(`M${x - w},${y}Q${x - w * .7},${y - 3} ${x - w * .56},${y - w * .34}H${x + w * .56}Q${x + w * .7},${y - 3} ${x + w},${y}Q${x},${y - 4} ${x - w},${y}Z`, c) + nl(rect(x - w * .66, y - 2, w * 1.32, w * .5), c2) + nl([-.5, -.22, .06, .34].map(k => rect(x + k * w, y + 2, w * .15, w * .3)).join(''), '#ffe0a0');
  s += nl(land([[-10, 300], [60, 276], [130, 296], [220, 286], [300, 262], [410, 290]]), '#a8466c', { opacity: .8 }); for (let i = 0; i < 5; i++) { const w = 13 + i * 2.6, y = 196 + i * 18; s += nl(rect(322 - w * .5, y, w, 14), '#e08a7a') + nl(rect(322 - 2, y + 4, 4, 7), '#ffe0a0') + nl(`M${322 - w - 2},${y + 1}Q${322 - w * .6},${y - 2} ${322 - w * .4},${y - 8}H${322 + w * .4}Q${322 + w * .6},${y - 2} ${322 + w + 2},${y + 1}Q322,${y - 2} ${322 - w - 2},${y + 1}Z`, '#8a3a68'); } s += nl(rect(321.3, 176, 1.4, 14), '#8a3a68');
  s += hall(70, 288, 44, '#8a3a68', '#d9796f') + hall(140, 306, 36, '#9a4470', '#e08a74') + hall(246, 304, 40, '#9a4470', '#e08a74') + hall(372, 296, 42, '#8a3a68', '#d9796f') + nl(land([[-10, 326], [100, 318], [200, 324], [300, 316], [410, 324]]), '#b5506a');
  const rc = rng(14); let crowd = ''; for (let i = 0; i < 34; i++) { const x = rc() * 410 - 5, y = 372 + rc() * 14, z = 8 + rc() * 4; crowd += `M${r1(x - z)},410V${r1(y + 6)}Q${r1(x - z)},${r1(y - 1)} ${r1(x - z * .5)},${r1(y - 2)}l${r1(-z * .34)},${r1(-z * .9)}l${r1(z * .5)},${r1(z * .3)}Q${r1(x)},${r1(y - z * 1.1)} ${r1(x + z * .34)},${r1(y - 2 - z * .6)}l${r1(z * .5)},${r1(-z * .3)}l${r1(-z * .34)},${r1(z * .9)}Q${r1(x + z)},${r1(y - 1)} ${r1(x + z)},${r1(y + 6)}V410Z`; }
  s += nl(crowd, '#8f3a5e', { opacity: .75 }) + glow(200, 372, 190, 40, '#ffc37c', .7);
  /* ---- the gate: glazed roofs with snow, painted beams, red posts ---- */
  const roof = (cx, y, w, h, n) => { const W = w / 2, e = (k, v) => `${r1(cx + k * W)},${r1(y + v * h)}`, d = `M${e(-.66, 0)}H${r1(cx + W * .66)}C${e(.72, .42)} ${e(.84, .76)} ${e(1.08, .5)}C${e(1.05, .84)} ${e(.97, 1)} ${e(.86, 1.02)}Q${e(0, .94)} ${e(-.86, 1.02)}C${e(-.97, 1)} ${e(-1.05, .84)} ${e(-1.08, .5)}C${e(-.84, .76)} ${e(-.72, .42)} ${e(-.66, 0)}Z`;
    let rib = '', lit = '', caps = ''; for (let i = -n; i <= n; i++) { const u = i / n, a = `M${e(u * .64, 0)}Q${e(u * .7, .5)} ${e(u * .9, .96 + Math.abs(u) * .02)}`; rib += a; if (i < n) lit += `M${e((u + .4 / n) * .64, .06)}Q${e((u + .4 / n) * .7, .5)} ${e((u + .4 / n) * .9, .9)}`; caps += disc(cx + u * .9 * W, y + h * (.985 + Math.abs(u) * .03), W * .9 / n * .36); }
    const sn = `M${e(-.7, -.02)}H${r1(cx + W * .7)}C${e(.72, .16)} ${e(.68, .3)} ${e(.6, .22)}Q${e(.54, .5)} ${e(.44, .26)}Q${e(.34, .36)} ${e(.26, .2)}Q${e(.18, .46)} ${e(.06, .24)}Q${e(-.04, .34)} ${e(-.14, .2)}Q${e(-.24, .5)} ${e(-.36, .26)}Q${e(-.46, .4)} ${e(-.54, .2)}Q${e(-.64, .42)} ${e(-.72, .2)}Z`;
    return cel(d, jade, path(lit, { fill: 'none', stroke: jHi, 'stroke-width': 1.8, opacity: .8 }) + path(rib, { fill: 'none', stroke: jLo, 'stroke-width': 1.3 }) + nl(`M${e(.3, 0)}H${r1(cx + W * 1.2)}V${r1(y + h * 1.2)}H${r1(cx + W * .56)}Z`, jLo, { opacity: .3 }) + nl(sn, '#cdbfe2', { transform: 'translate(0,2)' }) + nl(sn, snow), 1.4) + p(caps, gold, .9)
      + cel(rect(cx - W * .7, y - 7, W * 1.4, 8), jade, nl(rect(cx - W * .7, y - 7, W * 1.4, 2.6), jHi), 1.2) + [-1, 1].map(k => { const q = (u, v) => `${r1(cx + k * (W * .7 + u))},${r1(y + v)}`; return p(`M${q(-4, 1)}L${q(-3, -9)}C${q(-1, -17)} ${q(9, -18)} ${q(9, -11)}C${q(9, -7)} ${q(4, -7)} ${q(4, -10)}C${q(2, -6)} ${q(5, -3)} ${q(4, 1)}Z`, gold, 1.1); }).join('') + p(`M${r1(cx - W * .7)},${y - 6}Q${r1(cx - W * .5)},${y - 12} ${r1(cx - W * .3)},${y - 9}Q${cx},${y - 15} ${r1(cx + W * .32)},${y - 9}Q${r1(cx + W * .5)},${y - 12} ${r1(cx + W * .7)},${y - 6}Q${cx},${y - 3} ${r1(cx - W * .7)},${y - 6}Z`, snow, 1); };
  const beam = (x, y, w, h, c) => { let q = ''; const n = Math.round(w / 22), u = w / n; for (let i = 0; i < n; i++) { const X = x + u * (i + .5), Y = y + h / 2; q += `M${r1(X - u * .34)},${r1(Y + 1)}q${r1(u * .08)},${r1(-h * .34)} ${r1(u * .2)},${r1(-h * .16)}q${r1(u * .14)},${r1(-h * .3)} ${r1(u * .26)},0q${r1(u * .16)},${r1(-h * .06)} ${r1(u * .22)},${r1(h * .2)}`; } return cel(rect(x, y, w, h), c, nl(rect(x, y, w, 2.4) + rect(x, y + h - 2.4, w, 2.4), gold) + path(q, { fill: 'none', stroke: gHi, 'stroke-width': 1.3, 'stroke-linecap': 'round' }) + nl(rect(x, y, w, h * .34), I, { opacity: .16 }), 1.3); };
  const brackets = (x0, x1, y, h) => { let a = '', b = ''; const n = Math.round((x1 - x0) / 11), u = (x1 - x0) / n; for (let i = 0; i < n; i++) { const d = `M${r1(x0 + i * u + 1)},${y}h${r1(u - 2)}l-2,${r1(h * .4)}h${r1(-u + 6)}zM${r1(x0 + i * u + u * .3)},${r1(y + h * .4)}h${r1(u * .4)}v${r1(h * .6)}h${r1(-u * .4)}z`; if (i % 2) a += d; else b += d; } return nl(rect(x0, y, x1 - x0, h), rLo) + p(a, blue, .8) + p(b, jade, .8); };
  s += brackets(-10, 116, 166, 12) + brackets(284, 410, 166, 12) + beam(-10, 178, 122, 17, blue) + beam(288, 178, 122, 17, blue) + roof(48, 138, 150, 30, 12) + roof(352, 138, 150, 30, 12);
  s += brackets(112, 288, 128, 13) + cel(rect(100, 141, 200, 38), red, nl(rect(100, 141, 200, 7), I, { opacity: .18 }), 1.4) + beam(100, 179, 200, 19, jade) + roof(200, 92, 236, 38, 17);
  s += cel(rect(160, 138, 80, 38), '#3d4f86', path(rect(163, 141, 74, 32), { fill: 'none', stroke: gold, 'stroke-width': 2.4 }) + path(rect(167, 145, 66, 24), { fill: 'none', stroke: gHi, 'stroke-width': .8 }) + pawMark(200, 158, 8, gHi) + [[178, 1], [222, -1]].map(([x, k]) => path(`M${x - k * 7},162q${k * 2},-8 ${k * 7},-4q${k * 6},-7 ${k * 9},1q${k * 4},0 ${k * 4},4`, { fill: 'none', stroke: gHi, 'stroke-width': 1.5, 'stroke-linecap': 'round' })).join(''), 1.5) + [116, 134, 266, 284].map(x => p(starD(x, 160, 6.6, .5, 4), gold, 1)).join('');
  const post = (x, w, y0) => cel(rect(x - w / 2, y0, w, 404 - y0), red, nl(rect(x - w / 2 + 1.6, y0, w * .22, 404 - y0), rHi) + nl(rect(x + w * .2, y0, w * .34, 404 - y0), rLo, { opacity: .7 }) + nl(rect(x - w / 2, y0, w, 5) + rect(x - w / 2, y0 + 9, w, 2.4), gold), 1.4) + cel(`M${x - w * .8},404V396Q${x - w * .95},388 ${x - w * .7},382H${x + w * .7}Q${x + w * .95},388 ${x + w * .8},396V404Z`, '#b9aab4', nl(`M${x - w * .8},404V396Q${x - w * .95},388 ${x - w * .7},382h${w * .3}q-4,8 -2,22z`, '#e4d8dc') + nl(rect(x - w, 390, w * 2, 3), '#8f7f90', { opacity: .7 }), 1.2);
  s += post(4, 16, 195) + post(396, 16, 195) + post(106, 18, 198) + post(294, 18, 198);
  // couplets on the two inner posts: red paper, gold knots
  s += [106, 294].map(x => cel(rect(x - 7, 218, 14, 92), '#e2483f', path(rect(x - 5, 220.4, 10, 87), { fill: 'none', stroke: gHi, 'stroke-width': .8 }) + [232, 250, 268, 286, 300].map((y, i) => i % 2 ? nl(blossom(x, y, 4.2, i, 1), gHi) : path(`M${x},${y - 5}L${x + 4},${y}L${x},${y + 5}L${x - 4},${y}Z`, { fill: 'none', stroke: gHi, 'stroke-width': 1.3 })).join(''), 1.1)).join('');
  /* ---- strings of firecrackers beside the posts ---- */
  const crack = (x, y, n) => { let a = '', b = '', c = ''; for (let i = 0; i < n; i++) { const v = y + i * 6.6, k = i % 2 ? 1 : -1; a += `M${x + k * 1},${r1(v)}l${k * 8},3l${-k * 1.6},4.6l${-k * 8},-3z`; b += `M${x + k * 6.6},${r1(v + 2.1)}l${k * 2.4},.9l${-k * 1.6},4.6l${-k * 2.4},-.9z`; c += `M${x - k * 1},${r1(v + 1)}l${-k * 6},4l${k * 2},3l${k * 5},-4z`; } return l(`M${x},${y - 12}V${y + n * 6.6}`, 1.4, 1) + p(c, rLo, .9) + p(a, '#e2483f', .9) + nl(b, gold) + p(`M${x - 7},${y - 12}h14l-3,9h-8z`, gold, 1); };
  s += crack(128, 212, 12) + crack(272, 212, 12);
  /* ---- big lanterns ---- */
  const lan = (x, y, k, top) => { const W = 25 * k, H = 20 * k; return l(`M${x},${top}V${r1(y - H - 5 * k)}`, 1.6, 1) + glow(x, y, W * 2, H * 2.2, '#ffb36a', .8, .45) + cel(`M${r1(x - W * .5)},${r1(y - H)}C${r1(x - W * 1.18)},${r1(y - H * .7)} ${r1(x - W * 1.18)},${r1(y + H * .7)} ${r1(x - W * .5)},${r1(y + H)}H${r1(x + W * .5)}C${r1(x + W * 1.18)},${r1(y + H * .7)} ${r1(x + W * 1.18)},${r1(y - H * .7)} ${r1(x + W * .5)},${r1(y - H)}Z`, '#e2463c', nl(ellPath(x - W * .06, y, W * .62, H * .86), '#ff8a54') + nl(ellPath(x - W * .1, y - H * .04, W * .34, H * .6), '#ffc46e') + nl(`M${r1(x + W * .5)},${r1(y - H * 1.1)}Q${r1(x + W * .86)},${y} ${r1(x + W * .4)},${r1(y + H * 1.1)}H${x + W * 1.2}V${y - H * 1.1}Z`, rLo, { opacity: .45 }) + l([-.78, -.42, 0, .42, .78].map(u => `M${r1(x + u * W * .5)},${r1(y - H)}Q${r1(x + u * W * 1.24)},${y} ${r1(x + u * W * .5)},${r1(y + H)}`).join(''), 1, .5, '#8a1f34') + nl(blossom(x, y, 7.4 * k, .3, 1), gHi, { opacity: .95 }) + nl(disc(x, y, 1.8 * k), '#e2463c'), 1.4)
    + cel(rect(x - W * .56, y - H - 4 * k, W * 1.12, 5.4 * k), gold, nl(rect(x - W * .56, y - H - 4 * k, W * .4, 5.4 * k), gHi), 1.1) + cel(rect(x - W * .56, y + H - 1.4 * k, W * 1.12, 5.4 * k), gold, nl(rect(x - W * .56, y + H - 1.4 * k, W * .4, 5.4 * k), gHi), 1.1) + l(`M${x},${y + H + 4 * k}V${y + H + 11 * k}`, 1.4, 1, gold) + p(disc(x, y + H + 11 * k, 2.8 * k), jade, .9) + cel(`M${x - 3.4 * k},${y + H + 13 * k}H${x + 3.4 * k}L${x + 5 * k},${y + H + 31 * k}H${x - 5 * k}Z`, gold, l([-2.4, 0, 2.4].map(u => `M${r1(x + u * k)},${r1(y + H + 14 * k)}l${r1(u * .4 * k)},${r1(16 * k)}`).join(''), .9, .5) + nl(rect(x - 5 * k, y + H + 13 * k, 3.4 * k, 20 * k), gHi), 1); };
  s += lan(40, 228, 1, 195) + lan(360, 228, 1, 195) + lan(158, 222, .62, 197) + lan(242, 222, .62, 197);
  /* ---- ground: old slabs, light on them, red scraps ---- */
  s += nl(rect(-4, 402, 408, 100), '#8f5a66') + paving(403, 502, y => 200 - (y - 270) * 1.9, y => 200 + (y - 270) * 1.9, 9, ['#96606a', '#a06a70', '#8a5562', '#a87478'], '#5a2c42', { h: 11, n: 8, grow: 1.28, wild: .3, lit: '#cf9a90' }) + nl(rect(-4, 402, 408, 9), I, { opacity: .3 }) + glow(200, 440, 220, 60, '#ffb878', .6, .5);
  /* ---- left: a straw pole of candied haws, pinwheels behind it ---- */
  const wheel = (x, y, R, cs, a) => { let q = ''; for (let i = 0; i < 8; i++) { const b = a + i * .7854, u = (k, t) => `${r1(x + Math.cos(b + t) * R * k)},${r1(y + Math.sin(b + t) * R * k)}`; q += p(`M${x},${y}L${u(1, 0)}Q${u(.98, .4)} ${u(.62, .62)}Z`, cs[i % cs.length], .8); } return q + circ(x, y, R * .16, { fill: gold, stroke: I, 'stroke-width': .9 }); };
  s += path('M96,404V262M84,300H110', { stroke: I, 'stroke-width': 4 }) + path('M96,404V262M84,300H110', { stroke: '#c08a5c', 'stroke-width': 2.2 }) + wheel(96, 262, 17, ['#e2463c', gHi, jade, '#ff9ac0'], .2) + wheel(80, 298, 13, [gHi, '#e2463c', '#6fb3d9'], .6) + wheel(112, 300, 12, ['#ff9ac0', jade, gHi], .1);
  s += nl(ellPath(48, 446, 40, 7), I, { opacity: .3 }) + path('M46,440L42,300', { stroke: I, 'stroke-width': 7 }) + path('M46,440L42,300', { stroke: '#a9744c', 'stroke-width': 4.6 }) + p('M24,444L44,426L70,444L62,446L45,434L32,447Z', '#a9744c', 1.2);
  const skewer = (x, y, a, n = 5, c = '#e0302f') => { const u = Math.cos(a), v = Math.sin(a), at = i => [x + u * (9 + i * 7.6), y + v * (9 + i * 7.6)]; return path(`M${x},${y}L${r1(x + u * (n * 7.6 + 11))},${r1(y + v * (n * 7.6 + 11))}`, { stroke: '#8a5a3c', 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + p(Array.from({ length: n }, (_, i) => disc(...at(i), 4.6)).join(''), c, 1) + nl(Array.from({ length: n }, (_, i) => { const q = at(i); return ellPath(q[0] - 1.5, q[1] - 1.7, 1.5, 1.1); }).join(''), '#ffffff', { opacity: .9 }); };
  s += [[40, 300, -2.7], [40, 322, -2.9], [38, 346, 3.0]].map(q => skewer(...q)).join('') + cel('M30,292Q30,284 42,284T55,292L57,360Q44,366 32,360Z', '#e3bd72', nl('M30,292Q30,284 40,284L42,364L32,360Z', '#f6dc9a') + l('M31,304q12,4 25,0M31,320q12,4 25,0M32,336q12,4 25,0M32,350q12,4 25,0', 2, .5, '#a5713a') + pen('M37,290l1,10M46,290l0,10M50,308l1,8M36,324l1,8M44,324l0,9M50,340l0,7M38,340l0,7', 1, .5, '#a5713a'), 1.2) + [[44, 296, -.62], [46, 314, -.3], [47, 334, -.05], [46, 352, .16], [34, 300, -1.9], [44, 288, -1.35]].map(([x, y, a], i) => skewer(x, y, a, i === 4 ? 4 : 5, i === 2 ? '#f0a030' : '#e0302f')).join('');
  /* ---- right: a lion for the dance, resting on its drum ---- */
  s += nl(ellPath(354, 450, 56, 8), I, { opacity: .32 }) + cel('M314,398H394Q402,422 392,448H316Q306,422 314,398Z', red, nl('M314,398h16q-9,24 -2,50h-12q-10,-26 -2,-50z', rHi, { opacity: .85 }) + nl('M376,398h20q8,24 -2,50h-20q10,-24 2,-50z', rLo, { opacity: .7 }) + path('M306,428q22,7 48,7t48,-7', { fill: 'none', stroke: gold, 'stroke-width': 2 }), 1.4) + p(dots([318, 330, 342, 354, 366, 378, 390].map(x => [x, 442]), 2.4) + dots([317, 329, 341, 354, 367, 379, 391].map(x => [x, 404]), 2.4), gHi, .8) + circ(354, 424, 6, { fill: 'none', stroke: I, 'stroke-width': 4.4 }) + circ(354, 424, 6, { fill: 'none', stroke: gold, 'stroke-width': 2.4 });
  const tuft = (pts, c, hi) => { let d = '', h2 = ''; pts.forEach(([x, y, a, z]) => { const u = Math.cos(a), v = Math.sin(a), q = (f, t) => `${r1(x + u * f * z - v * t * z)},${r1(y + v * f * z + u * t * z)}`; d += `M${q(-.2, -.7)}Q${q(.5, -.8)} ${q(1.1, -.3)}Q${q(.8, -.1)} ${q(1.2, .1)}Q${q(.7, .2)} ${q(1, .6)}Q${q(.4, .8)} ${q(-.2, .7)}Z`; h2 += `M${q(0, -.4)}L${q(.8, -.24)}M${q(0, .1)}L${q(.8, .1)}`; }); return p(d, c, 1) + path(h2, { fill: 'none', stroke: hi, 'stroke-width': 1.2, 'stroke-linecap': 'round' }); };
  const ring = (cx, cy, rx, ry, a0, a1, n, z) => Array.from({ length: n }, (_, i) => { const a = lerp(a0, a1, i / (n - 1)); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, a, z]; });
  s += tuft(ring(354, 352, 41, 38, -3.6, .46, 19, 11), '#fdf3e4', '#e5b97a') + [-1, 1].map(k => cel(curve([[354 + k * 26, 318], [354 + k * 44, 304], [354 + k * 52, 318], [354 + k * 38, 334]]), red, nl(curve([[354 + k * 32, 319], [354 + k * 43, 311], [354 + k * 46, 319], [354 + k * 38, 327]]), gHi), 1.2)).join('');
  s += cel(curve([[354, 306], [384, 316], [396, 344], [392, 376], [372, 394], [336, 394], [316, 376], [312, 344], [324, 316]]), red, nl(curve([[330, 316], [318, 344], [320, 374], [332, 386], [326, 356], [336, 326]]), rHi) + nl(curve([[384, 316], [398, 344], [392, 382], [376, 394], [386, 360], [380, 330]]), rLo, { opacity: .7 }) + nl(dots([[324, 366], [330, 372], [384, 366], [378, 372]], 2), gHi), 1.5);
  s += circ(354, 322, 9.4, { fill: gold, stroke: I, 'stroke-width': 1.2 }) + circ(354, 322, 6.2, { fill: '#cfeaf2', stroke: I, 'stroke-width': .9 }) + nl('M349.6,321q1,-3.6 4.4,-4l-3.4,6z', '#ffffff') + [-1, 1].map(k => tuft(ring(354 + k * 19, 342, 13, 9, k > 0 ? -2.8 : -2.9, k > 0 ? -.2 : -.34, 6, 5.6), '#fdf3e4', '#e5b97a') + p(ellPath(354 + k * 19, 347, 11.6, 10.4), '#fffaf0', 1.3) + p(ellPath(354 + k * 17.6, 348, 6.6, 7.4), '#3a2030', 1) + nl(ellPath(354 + k * 17.6 - 2, 345, 2.3, 2.6) + ellPath(354 + k * 17.6 + 2.4, 351, 1.1, 1.2), '#ffffff') + path(`M${354 + k * 8},${341}Q${354 + k * 19},331 ${354 + k * 31},341`, { fill: 'none', stroke: I, 'stroke-width': 2.4, 'stroke-linecap': 'round' })).join('');
  s += p('M346,362Q344,354 354,354T362,362Q366,368 354,368.4T346,362Z', gold, 1.2) + nl(ellPath(350.6, 363.6, 1.7, 1.3) + ellPath(357.6, 363.6, 1.7, 1.3), I) + cel('M324,372Q354,362 384,372Q386,392 370,396H338Q322,392 324,372Z', '#8a2436', nl('M334,384Q354,376 374,384V398H334Z', '#ff9a9a') + nl('M326,371q28,-8 56,0l-1,5l-7,3l-7,-3l-7,3l-7,-3l-7,3l-7,-3l-7,3l-7,-3z', '#fffaf0', { stroke: I, 'stroke-width': .8 }), 1.3) + tuft(ring(354, 380, 33, 17, .24, 2.9, 11, 8.6), '#fdf3e4', '#e5b97a') + p(dots([[320, 334], [388, 334]], 3) + dots([[336, 308], [372, 308]], 2.8), jade, .9);
  /* ---- red scraps, snow in the corners, a plum bough over the edge ---- */
  const rf = rng(19), bits = pile(); for (let i = 0; i < 90; i++) { const y = 408 + Math.pow(rf(), .8) * 90, z = 1.6 + (y - 400) * .02, a = rf() * 3.14, x = rf() * 400; if (x < 306 || y > 454) bits.add([red, '#e2483f', '#f08a6a', gold][Math.floor(rf() * 3.3)], 'M' + K.place([[-1, -.4], [1, -.5], [.9, .5], [-.9, .4]], x, y, z, a).join('L') + 'Z'); } s += bits.out({ stroke: '#6a1f34', 'stroke-width': .4 });
  const bank = pts => { const d = curve([...pts, [pts[pts.length - 1][0], 508, 1], [pts[0][0], 508, 1]]); return cel(d, snow, sh(curve([...pts.map(([x, y], i) => [x + (pts[0][0] < 100 ? 2 : -2), y + 7 + (i % 2) * 3]), [pts[pts.length - 1][0], 516], [pts[0][0], 516]]), .12) + nl(dots(pts.slice(1, -1).map(([x, y]) => [x - 3, y + 5]), 1.1), '#ffffff'), 1.2); };
  s += bank([[-10, 452, 1], [6, 454], [22, 464], [40, 466], [56, 476], [76, 482], [92, 494], [100, 508]]) + bank([[410, 458, 1], [396, 458], [380, 468], [362, 470], [346, 481], [324, 486], [306, 497], [298, 508]]);
  s += K.limb([[408, 74], [372, 86], [344, 70], [306, 84]], 5, 1.4, 14).replace(/^(.*)$/, d => p(d, '#6a4048', 1.2)) + p(limb([[372, 86], [356, 106], [334, 112]], 3, 1, 8) + limb([[390, 80], [384, 52], [368, 34]], 3, 1, 8) + limb([[346, 72], [336, 56], [340, 44]], 2, .8, 6), '#6a4048', 1.1) + [[352, 70, 13, 4, 22, 3], [379, 78, 11, 4, -14, 5], [401, 70, 9, 4, -20, 6], [318, 76, 9, 3, -26, 7]].map(([x, y, a, b, k, q]) => g(p(clumpD(0, 0, a, b, q, 7), snow, .9), { transform: `translate(${x},${y}) rotate(${k})` })).join('');
  const pl = [[306, 84, 6.4], [322, 77, 5.4], [335, 112, 6.6], [350, 104, 5], [364, 94, 6.6], [368, 35, 6], [380, 46, 7], [340, 45, 6], [336, 58, 5], [392, 60, 5.4], [396, 84, 6.6], [382, 90, 5]].map(([x, y, z], i) => [x, y, z, i * 1.3]); s += nl(pl.map(q => blossom(...q, 1)).join(''), '#ff8fae', { stroke: '#a8324e', 'stroke-width': .9 }) + nl(pl.map(([x, y, z, a]) => blossom(x - .5, y - .5, z * .6, a, 1)).join(''), '#ffc6d2') + nl(dots(pl, 1.3), gHi) + p(dots([[314, 88], [328, 71], [345, 110], [374, 30], [350, 62], [356, 98]], 2.2), '#e2506e', .8);
  s += glow(200, 462, 104, 18, '#fff0d0', .75, .5);
  const spark = (x, y, R, n, c, c2, k, d) => g(burst(x, y, R, n, c, c2, k), { class: 'tw', style: `animation-delay:${d}s` });
  return done(s, spark(150, 40, 24, 16, '#ffb0c8', '#fff0d8', .3, .8) + spark(268, 92, 22, 16, '#ffd070', '#fff0c0', .1, 1.7) + sparkles(12, 17, [0, 0, 400, 130], '#ffe9a8') + falling(12, 27, r => path('M-2,-1.4L2,-1.8L1.8,1.6L-1.8,1.4Z', { fill: [gold, '#ff8f6a', gHi][Math.floor(r() * 3)] })));
});

/* ---- scenes_home.js ---- */
/* ===== scenes_home.js — backgrounds under a roof: bedroom, workshop, catwalk ===== */
sceneDef('room', '温馨卧室', ['cute', 'casual', 'sweet', 'winter'], P => {
  const K = sceneKit(P, { ink: '#6b463e' }), { I, nl, p, l, ellPath, sh, cel, grad, glow, rect, curve, land, sag, cord, blossom, dots, oval, ivyLeaf, foliage, fir, heap, deck, done } = K;
  const wood = '#c48d5e', wHi = '#e2b485', wLo = '#9a6844', pink = '#e8a3a4', pHi = '#f7cbc8', pLo = '#c77a80', sage = '#9fb996', sLo = '#7a9877', cream = '#fdf5e6', must = '#e6b761', navy = '#5f7099';
  let s = nl(rect(0, 0, 400, 396), grad('wall', [[0, '#f3d9c6'], [.5, '#fbeadb'], [1, '#f7dfcd']]));
  /* ---- wallpaper: sprigs in half-drop, a panelled dado ---- */
  let sp1 = '', sp2 = '', sp3 = ''; for (let i = 0, x = 12; x < 410; i++, x += 25) for (let y = 26 + (i % 2) * 17; y < 300; y += 34) { sp1 += `M${x},${y + 7}q-1,-5 0,-9`; sp2 += oval(x - 3.4, y + 1, 2.8, -1) + oval(x + 3.4, y - 1, 2.8, 1); sp3 += blossom(x, y - 5, 3.3, i, 1); }
  s += path(sp1, { fill: 'none', stroke: '#c9b48c', 'stroke-width': 1, opacity: .7 }) + nl(sp2, '#c5c9a2', { opacity: .75 }) + nl(sp3, '#efb6ac', { opacity: .8 }) + glow(196, 200, 170, 190, '#fff6e6', .8, .5);
  s += cel(rect(-4, 300, 408, 96), '#fbf1e2', nl(rect(-4, 300, 408, 4), '#fffaf0') + [-8, 58, 124, 190, 256, 322, 388].map(x => path(rect(x + 6, 314, 54, 60), { fill: '#f5e6d2', stroke: '#c9a98c', 'stroke-width': 1 }) + nl(`M${x + 6},314h54l-5,5h-44v50l-5,5z`, '#e3ccb2', { opacity: .8 }) + nl(`M${x + 60},374h-54l5,-5h44v-50l5,-5z`, '#ffffff', { opacity: .8 })).join(''), 1.2) + p(rect(-4, 296, 408, 7), cream, 1.1) + sh(rect(-4, 303, 408, 4), .09) + p(rect(-4, 384, 408, 14), '#fbf1e2', 1.1) + l('M-4,388H404', .9, .4) + p(rect(-4, -4, 408, 14), cream, 1.1) + sh(rect(-4, 10, 408, 5), .08);
  /* ---- floor ---- */
  s += deck(200, 240, 396, 502, 30, ['#d9a673', '#cf9a66', '#e0b07e', '#c9925f'], '#9a6844', 5, { len: 40 }) + sh(rect(-4, 398, 408, 8), .12);
  /* ---- window on a snowy evening, curtains, the seat below it ---- */
  const wx = 276, wy = 70, ww = 104, wh = 164;
  s += p(rect(wx - 10, wy - 10, ww + 20, wh + 18), cream, 1.4) + sh(rect(wx - 10, wy + wh + 8, ww + 20, 5), .12);
  const hills = nl(land([[wx - 5, 190], [300, 180], [330, 190], [360, 178], [390, 188]], 240), '#a9bfe0') + [[286, 196, 14, 30], [302, 200, 16, 38], [372, 198, 18, 40]].map(([x, y, w, h], i) => fir(x, y, w, h, i + 3, ['#6f93b0', '#8fb0c8', '#567a98'], { snow: '#eaf2fc', w: 0, tiers: 3 })).join('') + nl(land([[wx - 5, 204], [310, 198], [350, 204], [390, 196]], 240), '#e6eefb') + nl('M326,206V192L338,182L350,192V206Z', '#8a7090') + nl('M322,193L338,179L354,193L351,195L338,184L325,195Z', '#f4f8ff') + nl(rect(331, 195, 5, 6) + rect(340, 195, 5, 6), '#ffd98a') + glow(338, 198, 24, 18, '#ffd98a', .7) + nl(land([[wx - 5, 214], [320, 208], [390, 214]], 240), '#f6f9ff');
  s += cel(rect(wx, wy, ww, wh), grad('dusk', [[0, '#6f8fc6'], [.5, '#b4c4e6'], [.8, '#f0d9de']]), glow(306, 104, 34, 34, '#ffffff', .8) + circ(306, 104, 9, { fill: '#fffaf0' }) + heap(352, 132, 60, 14, 4, ['#e6edf9', '#d6e0f3', '#c3d0ea'], .8) + hills + nl(`M${wx},${wy + 70}L${wx + 60},${wy}h22L${wx},${wy + 98}ZM${wx + 30},${wy + wh}L${wx + ww},${wy + 80}v14L${wx + 46},${wy + wh}Z`, '#ffffff', { opacity: .16 }) + sh(rect(wx, wy, ww, wh) + rect(wx + 5, wy + 6, ww, wh), .2, { 'fill-rule': 'evenodd' }), 1.2);
  const mun = `M${wx + ww / 2},${wy}V${wy + wh}M${wx},${wy + 56}H${wx + ww}M${wx},${wy + 112}H${wx + ww}`; s += path(mun, { stroke: I, 'stroke-width': 6.4 }) + path(mun, { stroke: cream, 'stroke-width': 4.2 });
  // frost and a little snow on the bars
  s += nl(`M${wx},${wy + wh}V${wy + wh - 7}Q${wx + 14},${wy + wh - 11} ${wx + 26},${wy + wh - 5}T${wx + ww / 2 - 3},${wy + wh - 4}V${wy + wh}ZM${wx + ww / 2 + 3},${wy + wh}V${wy + wh - 5}Q${wx + 70},${wy + wh - 10} ${wx + 84},${wy + wh - 5}T${wx + ww},${wy + wh - 8}V${wy + wh}Z`, '#ffffff', { opacity: .95 });
  s += p(rect(wx - 16, wy + wh + 2, ww + 32, 9), cream, 1.2) + sh(rect(wx - 14, wy + wh + 11, ww + 28, 5), .12);
  const drape = (x, k) => { const X = d => r1(x + k * d), d = `M${X(-4)},58H${X(38)}C${X(37)},110 ${X(24)},150 ${X(14)},176C${X(24)},196 ${X(26)},220 ${X(24)},246Q${X(18)},250 ${X(12)},246T${X(2)},247T${X(-6)},245Z`; return sh(`M${X(6)},62H${X(44)}C${X(42)},112 ${X(30)},152 ${X(20)},178C${X(30)},198 ${X(31)},222 ${X(30)},248H${X(6)}Z`, .1) + cel(d, pink, nl(`M${X(2)},58C${X(4)},110 ${X(2)},150 ${X(1)},176h${k * 4}C${X(8)},150 ${X(12)},110 ${X(12)},58ZM${X(22)},58C${X(22)},104 ${X(14)},146 ${X(8)},176h${k * 3}C${X(20)},146 ${X(30)},108 ${X(30)},58Z`, pHi, { opacity: .8 }) + sh(`M${X(14)},58C${X(14)},108 ${X(8)},150 ${X(4)},176h${k * 3}C${X(14)},146 ${X(21)},106 ${X(20)},58ZM${X(32)},58C${X(31)},108 ${X(20)},150 ${X(11)},176h${k * 4}C${X(26)},150 ${X(40)},108 ${X(40)},58ZM${X(6)},186C${X(12)},206 ${X(12)},226 ${X(10)},250h${k * 5}C${X(18)},226 ${X(16)},204 ${X(8)},184Z`, .13) + nl(dots([[4, 80], [16, 92], [28, 78], [8, 112], [20, 124], [3, 140], [12, 152], [5, 208], [14, 222], [4, 236], [20, 238], [32, 100]].map(([u, v]) => [X(u), v]), 1.5), cream, { opacity: .9 }) + l(`M${X(12)},58C${X(12)},108 ${X(6)},150 ${X(4)},176M${X(22)},58C${X(22)},108 ${X(12)},150 ${X(8)},176M${X(30)},58C${X(30)},106 ${X(18)},150 ${X(11)},176M${X(6)},186Q${X(12)},214 ${X(10)},246M${X(12)},186Q${X(20)},216 ${X(18)},247`, .9, .45), 1.3) + cel(`M${X(-6)},172Q${X(4)},180 ${X(17)},172V181Q${X(4)},190 ${X(-6)},181Z`, cream, '', 1.1); };
  s += drape(262, 1) + drape(394, -1);
  let val = 'M254,48H402V66'; for (let i = 0; i < 9; i++) val += `Q${r1(402 - 16.4 * (i + .5))},82 ${r1(402 - 16.4 * (i + 1))},66`; val += 'Z'; s += sh(val.replace(/M254,48/, 'M254,54').replace(/,66/g, ',72').replace(/,82/g, ',88'), .1) + cel(val, pink, nl(rect(254, 48, 150, 5), pHi) + l(Array.from({ length: 8 }, (_, i) => `M${r1(270.4 + i * 16.4)},52V68`).join(''), 1, .4) + nl(dots(Array.from({ length: 9 }, (_, i) => [262 + i * 16.4, 62]), 1.6), cream), 1.3) + p(rect(248, 43, 160, 7), wood, 1.2) + nl(rect(248, 43, 160, 2.2), wHi);
  // seat: cushion, drawers with baskets
  s += cel(rect(258, 290, 152, 106), cream, sh(rect(258, 290, 152, 8), .1) + sh(rect(258, 290, 5, 106), .05), 1.3); for (const x of [266, 340]) { let wk = ''; for (let y = 316, i = 0; y < 384; y += 6, i++) for (let u = x + 2 + (i % 2) * 6; u < x + 62; u += 12) wk += `M${u},${y}q3,-3.6 6,0`; s += p(rect(x, 304, 66, 84), '#8d6b52', 1.1) + cel(rect(x + 3, 314, 60, 72), '#d3a473', nl(rect(x + 3, 314, 60, 6), '#e9c598') + path(wk, { fill: 'none', stroke: '#a97a4c', 'stroke-width': 1.3, 'stroke-linecap': 'round' }) + sh(rect(x + 3, 314, 60, 10), .12) + sh(rect(x + 48, 314, 16, 74), .1), 1.2) + p(rect(x + 24, 324, 18, 7), '#8d6b52', 1); }
  let strp = ''; for (let i = 0; i < 9; i++) strp += `M${256 + i * 18},276h8v18h-8z`; s += cel('M254,281Q254,275 260,275H412V294H260Q254,294 254,288Z', cream, nl(strp, must) + nl(rect(254, 275, 160, 3.4), '#ffffff', { opacity: .5 }) + sh(rect(254, 288, 160, 8), .12), 1.3);
  const cush = (x, y, w, h, a, c, inner) => g(sh(curve([[x - w * .44, y + h * .5], [x + w * .5, y + h * .5], [x + w * .4, y + h * .64], [x - w * .4, y + h * .62]]), .14) + cel(curve([[x - w / 2, y - h / 2, 1], [x, y - h * .44], [x + w / 2, y - h / 2, 1], [x + w * .45, y], [x + w / 2, y + h / 2, 1], [x, y + h * .46], [x - w / 2, y + h / 2, 1], [x - w * .45, y]]), c, inner + sh(curve([[x + w * .16, y - h * .6], [x + w * .24, y], [x - w * .3, y + h * .34], [x - w * .5, y + h * .7], [x + w * .7, y + h * .7], [x + w * .7, y - h * .6]]), .1), 1.3), { transform: `rotate(${a} ${x} ${y})` });
  const heartD = (x, y, z) => `M${x},${r1(y + z)}C${r1(x - z * 1.5)},${y} ${r1(x - z * .9)},${r1(y - z)} ${x},${r1(y - z * .3)}C${r1(x + z * .9)},${r1(y - z)} ${r1(x + z * 1.5)},${y} ${x},${r1(y + z)}Z`;
  s += cush(382, 254, 42, 38, 9, sage, l('M362,240H402M362,248H402M362,256H402M362,264H402M368,234V276M376,234V276M384,234V276M392,234V276', 1.1, .5, cream)) + cush(352, 258, 34, 32, -8, pink, nl(heartD(352, 257, 7), cream));
  // a plush bear with a book
  const fur = '#c99a6c', fHi = '#e6c094'; s += sh(ellPath(302, 276, 25, 5), .14) + cel(ellPath(303, 260, 15, 16), fur, nl(ellPath(302, 263, 8.6, 10), fHi) + sh(rect(308, 240, 14, 40), .12), 1.2) + cel(ellPath(291, 272, 8, 6.4), fur, nl(ellPath(289, 272, 4.4, 4), fHi), 1.1) + cel(ellPath(315, 272, 8, 6.4), fur, nl(ellPath(315, 272, 4.4, 4), fHi), 1.1) + p(ellPath(291.6, 227, 6, 6) + ellPath(313, 227, 6, 6), fur, 1.2) + nl(ellPath(291.6, 227.6, 3.2, 3.2) + ellPath(313, 227.6, 3.2, 3.2), pHi) + cel(ellPath(302, 237, 15, 13), fur, nl(ellPath(302, 242, 7, 5.4), fHi) + sh(curve([[309, 222], [313, 238], [304, 251], [322, 252], [322, 222]]), .12), 1.2) + nl(dots([[296.4, 235], [307.6, 235]], 1.6), I) + p(ellPath(302, 239.4, 2.2, 1.6), I, .6) + l('M302,241v2.4q-2.4,2.4 -4,.4M302,243.4q2.4,2.4 4,.4', .9, .9) + p('M302,250c-4,-4 -9,-3 -8,1c0,4 5,3 8,0c3,3 8,4 8,0c1,-4 -4,-5 -8,-1z', '#c65d5f', 1);
  s += cel('M286,257L302,261L318,257L317,271L302,275L287,271Z', navy, nl('M288,257.6L302,261V273L289,269.6Z', '#fffaf0') + nl('M316,257.6L302,261V273L315,269.6Z', '#f4ead6') + l('M290.4,261l9,2.2M290.4,264.6l9,2.2M313.6,261l-9,2.2M313.6,264.6l-9,2.2', .8, .4), 1.1);
  /* ---- left: shelf, fairy lights with photographs ---- */
  const wire = sag(-8, 52, 252, 40, 26, 16); s += cord(wire, '#8a6f58', 1.1);
  wire.slice(1, 15).forEach(([x, y], i) => { if (i % 2) { const a = (i % 4 - 2) * 4, c = [['#a9cbe0', '#8fb890'], ['#f3c4a8', '#c98a7a'], ['#cdbbe0', '#8f86b8'], ['#f2dc9c', '#9dbb86']][(i >> 1) % 4]; s += g(sh(rect(-9, 5.6, 21, 25), .12) + p(rect(-10.4, 3, 21, 25), '#fffdf8', 1) + cel(rect(-8, 5.4, 16.2, 15), c[0], nl(land([[-10, 16], [-3, 12], [4, 15], [10, 11]], 24), c[1]) + circ(3.6, 9.6, 2, { fill: '#fff6d8' }), .8) + p(rect(-1.7, -2.6, 3.4, 8), '#c98d5c', .8), { transform: `translate(${r1(x)},${r1(y)}) rotate(${a})` }); } else s += glow(x, y + 3, 15, 15, '#ffd98a', .85, .4) + p(`M${r1(x - 1.4)},${r1(y)}h2.8q2.6,4 -1.4,7.6q-4,-3.6 -1.4,-7.6z`, '#fff0b8', .8); });
  const bk = (x, y, w, h, c, a = 0) => g(cel(rect(x, y - h, w, h), c, nl(rect(x, y - h, 1.6, h), '#ffffff', { opacity: .35 }) + nl(rect(x, y - h + 4, w, 1.6) + rect(x, y - 6, w, 1.6), '#fff3d8', { opacity: .8 }), 1), a ? { transform: `rotate(${a} ${x} ${y})` } : {});
  s += sh('M8,206H122V213H8Z', .12) + bk(10, 196, 8, 34, '#b8605c') + bk(18.6, 196, 7, 29, navy) + bk(26, 196, 9, 37, sLo) + bk(35.6, 196, 6.4, 31, must) + bk(42.6, 196, 8, 35, '#8f6f9e') + bk(53, 196, 7, 31, '#c98a6a', 13);
  s += cel(ellPath(84, 178, 13.6, 13.6), '#dceaf6', nl(ellPath(84, 188, 14, 7), '#ffffff') + fir(84, 188, 12, 18, 4, ['#6fa58c', '#8fc2a6', '#4f8570'], { snow: '#ffffff', w: .7, tiers: 3 }) + nl(dots([[76, 172], [80, 168], [90, 170], [93, 178], [75, 180], [88, 166]], .9), '#ffffff') + nl('M76,170q3,-5 8,-5.6q-4,3 -5.6,7z', '#ffffff', { opacity: .9 }), 1.2) + p('M72,189H96L99,196H69Z', wood, 1.2);
  s += foliage([[108, 176, 5.6, 2.6], [103, 182, 5, 1.8], [114, 180, 5.4, 3.6], [107, 170, 5, 3], [113, 172, 5, 3.9], [118, 188, 5, 4], [120, 196, 5, 3.4], [121, 204, 4.6, 3.2], [119, 212, 4, 3.4], [101, 176, 4.4, 1.5]], ['#7fa86c', '#a3c486', '#8fb878'], ivyLeaf, '#4f6b4c', .7) + cel('M101,184H117L115,196H103Z', '#d98d6c', sh(rect(110, 182, 10, 16), .12) + nl(rect(100, 184, 18, 3), '#efb493'), 1.1);
  s += cel(rect(2, 196, 124, 9), wood, nl(rect(2, 196, 124, 2.6), wHi), 1.2) + p('M14,205h6v10q0,6 -6,8zM108,205h6v10q0,6 -6,8z', wLo, 1.1);
  /* ---- bed: headboard, pillows, patchwork quilt, a plush rabbit ---- */
  s += sh('M-10,434H146V446H-10Z', .16) + cel('M-16,420V268Q-16,246 6,246H12Q22,246 22,258V420Z', wood, nl('M-16,268Q-16,250 6,250H12v4H6Q-10,254 -10,270V420h-6z', wHi) + sh(rect(14, 246, 10, 180), .13) + l('M4,262V412', 1, .4), 1.4) + p(rect(-10, 412, 150, 16), wood, 1.3) + nl(rect(-10, 412, 150, 4), wHi) + p(rect(118, 426, 10, 14) + rect(-6, 426, 10, 14), wLo, 1.2);
  s += cush(30, 298, 52, 40, -14, cream, l('M10,284q20,6 40,0', 1, .3) + nl(dots([[16, 294], [28, 288], [40, 292], [20, 306], [34, 302], [44, 308]], 1.5), pink)) + cush(48, 312, 50, 34, -4, pHi, nl(blossom(44, 310, 6, .4, 1) + blossom(60, 318, 4.4, 1, 1) + blossom(34, 320, 4, 2, 1), '#ffffff', { stroke: pLo, 'stroke-width': .6 }));
  const q0 = 'M14,330Q50,318 92,322T140,330Q148,372 144,412Q136,424 124,416T100,418T76,416T52,419T28,416T4,418T-14,416V336Z', cells = []; const cols = [[pink, 0], [cream, 1], [sage, 2], [must, 3], ['#c9b3d6', 1], [cream, 4], [navy, 3], [pHi, 2]];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const x = -16 + i * 23.4 + j * .8, y = 318 + j * 21.4, [c, t] = cols[(i * 3 + j * 5) % 8], ic = c === cream ? pink : cream; cells.push(nl(rect(x, y, 23.4, 21.4), c) + (t === 1 ? nl(dots([[x + 6, y + 6], [x + 17, y + 6], [x + 11.6, y + 11], [x + 6, y + 16], [x + 17, y + 16]], 1.6), ic, { opacity: .9 }) : t === 2 ? path(`M${r1(x)},${r1(y + 5)}h23M${r1(x)},${r1(y + 11)}h23M${r1(x)},${r1(y + 17)}h23M${r1(x + 6)},${r1(y)}v21M${r1(x + 12)},${r1(y)}v21M${r1(x + 18)},${r1(y)}v21`, { stroke: ic, 'stroke-width': 1.6, opacity: .6 }) : t === 3 ? nl(blossom(x + 11.6, y + 10.6, 6, 0, 1), ic, { opacity: .95 }) + circ(x + 11.6, y + 10.6, 1.6, { fill: c === must ? '#c65d5f' : must }) : t === 4 ? nl(heartD(r1(x + 11.6), r1(y + 10), 5), '#e07f86') : '')); }
  let seams = ''; for (let i = 0; i < 8; i++) seams += `M${r1(-16 + i * 23.4)},316l4,110`; for (let j = 1; j < 5; j++) seams += `M-16,${r1(318 + j * 21.4)}H148`;
  s += sh('M18,338Q60,326 150,336Q156,380 150,424L20,428Z', .12) + cel(q0, cream, cells.join('') + path(seams, { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-dasharray': '3 2.4', opacity: .85 }) + sh('M118,318Q126,370 118,424H152V318ZM30,346Q44,380 36,424h9Q52,380 38,344ZM76,350Q86,384 80,424h8Q94,384 84,348Z', .11) + nl('M14,330Q50,320 92,324T140,331L141,338Q90,330 50,329T12,340Z', '#ffffff', { opacity: .4 }), 1.4);
  s += cel('M8,331Q50,317 92,321T141,329L143,342Q94,332 50,331T8,346Z', '#fffaf0', nl(dots(Array.from({ length: 11 }, (_, i) => [16 + i * 12, 336 - Math.sin(i / 10 * 3) * 6]), 1.5), pink) + sh('M8,341Q50,327 92,330T143,338V346H8Z', .1), 1.2);
  // the rabbit
  const rb = '#f6ede2'; s += sh(ellPath(84, 326, 24, 5), .14) + cel(curve([[72, 264], [64, 246], [66, 230], [74, 232], [80, 258]]), rb, nl(curve([[72, 258], [68, 244], [70, 236], [75, 254]]), pHi), 1.2) + cel(curve([[88, 260], [92, 238], [100, 228], [105, 236], [98, 264]]), rb, nl(curve([[93, 258], [96, 242], [100, 236], [98, 256]]), pHi), 1.2) + cel(ellPath(84, 308, 16, 18), rb, sh(rect(90, 286, 16, 44), .11), 1.2) + p('M70,300Q60,306 60,316Q66,320 74,312ZM98,300Q108,306 108,316Q102,320 94,312Z', rb, 1.1) + cel(ellPath(84, 274, 19, 16.6), rb, sh(curve([[92, 256], [98, 274], [86, 292], [110, 292], [110, 256]]), .11), 1.3) + nl(dots([[77, 273], [92, 273]], 2), I) + nl(ellPath(72, 280, 3.4, 2.2) + ellPath(96, 280, 3.4, 2.2), pHi) + p('M82.4,277h4l-2,2.4z', pLo, .7) + l('M84.4,279.4v2.2q-2.6,2.4 -4,.2M84.4,281.6q2.6,2.4 4,.2', .9, .9) + p('M84,292c-6,-6 -13,-4 -11,1c-2,6 6,5 11,1c5,4 13,5 11,-1c2,-5 -5,-7 -11,-1z', sage, 1.1) + p(ellPath(72, 324, 8, 5.4) + ellPath(96, 324, 8, 5.4), rb, 1.1) + nl(ellPath(71, 324.4, 3.6, 2.6) + ellPath(95, 324.4, 3.6, 2.6), pHi);
  /* ---- bedside table and lamp ---- */
  s += glow(158, 296, 90, 84, '#ffdd9a', .8, .42) + sh(ellPath(166, 436, 24, 5), .14) + p('M146,362L141,434H147L152,362ZM170,362L175,434H169L164,362Z', wLo, 1.2) + cel(rect(138, 348, 40, 24), wood, nl(rect(138, 348, 40, 3), wHi) + sh(rect(168, 348, 12, 24), .12), 1.3) + circ(158, 361, 2.6, { fill: must, stroke: I, 'stroke-width': 1 }) + p(rect(133, 342, 50, 7), wHi, 1.2);
  s += cel('M151,342Q147,330 153,322H163Q169,330 165,342Z', '#e9ddcf', nl('M152,342Q149,331 155,322h2q-5,9 -2,20z', '#ffffff') + nl(blossom(160, 334, 3.6, 0, 1), pink), 1.2) + p(rect(155.6, 314, 5, 9), must, 1) + cel('M145,284H171L181,316H135Z', '#ffeec4', nl('M145,284h7L143,316h-8z', '#fffbe8') + l('M152,284L146,316M158,284V316M164,284L170,316', .9, .35) + sh('M166,284h6L181,316h-8z', .09), 1.3) + p('M134,314H182V318H134Z', pink, 1) + p('M144,282H172V286H144Z', pink, 1);
  /* ---- rug, slippers, knitting ---- */
  const R = k => ellPath(200, 458, 142 * k, 37 * k); let tas = ''; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, x = 200 + Math.cos(a) * 141, y = 458 + Math.sin(a) * 36.6; tas += `M${r1(x)},${r1(y)}l${r1(Math.cos(a) * 7)},${r1(Math.sin(a) * 5 + 2)}`; }
  s += sh(ellPath(204, 463, 150, 39), .13) + path(tas, { stroke: I, 'stroke-width': 3, 'stroke-linecap': 'round' }) + path(tas, { stroke: cream, 'stroke-width': 1.7, 'stroke-linecap': 'round' }) + p(R(1), cream, 1.3) + nl(R(.93) + R(.8), pink, { 'fill-rule': 'evenodd' }) + nl(R(.7) + R(.6), sage, { 'fill-rule': 'evenodd' }) + nl(R(.5) + R(.44), must, { 'fill-rule': 'evenodd' }) + [.97, .865, .75, .65, .55, .3].map(k => path(R(k), { fill: 'none', stroke: '#c39a86', 'stroke-width': 1, 'stroke-dasharray': '4 3', opacity: .7 })).join('') + sh('M180,494Q300,496 340,462Q338,440 300,430Q330,460 270,478T180,494Z', .06);
  s += glow(200, 458, 110, 24, '#fffaf0', .6, .5);
  const slip = (x, y, a) => g(sh(ellPath(2, 4, 13, 6), .15) + cel(curve([[-13, 0], [-6, -6.4], [6, -6.6], [13, -1], [7, 5], [-6, 5.4]]), pHi, nl(curve([[-10, 0], [-5, -4], [2, -4], [1, 3], [-5, 3.4]]), pLo), 1.1) + cel(curve([[1, -7], [8, -7], [14, -1], [8, 6], [1, 6]]), pink, nl(ellPath(8, -1, 2.4, 2), cream), 1.1), { transform: `translate(${x},${y}) rotate(${a})` });
  s += slip(42, 462, -14) + slip(54, 476, -8);
  const yarn = (x, y, r0, c, hi) => cel(ellPath(x, y, r0, r0), c, path(`M${x - r0},${y - r0 * .3}Q${x},${y - r0 * .9} ${x + r0},${y}M${x - r0},${y + r0 * .3}Q${x},${y - r0 * .3} ${x + r0},${y + r0 * .6}M${x - r0 * .6},${y + r0}Q${x + r0 * .1},${y} ${x + r0 * .7},${y - r0}M${x - r0},${y + r0 * .1}Q${x - r0 * .2},${y + r0 * .3} ${x + r0 * .2},${y + r0}`, { fill: 'none', stroke: hi, 'stroke-width': 1.3 }) + sh(rect(x + r0 * .3, y - r0, r0, r0 * 2), .12), 1.1);
  s += sh(ellPath(346, 466, 40, 7), .15) + l('M334,436L318,402M350,434L372,400', 2.4, 1, '#b98a5c') + circ(317.6, 401, 2.6, { fill: '#c65d5f', stroke: I, 'stroke-width': 1 }) + circ(372.6, 399, 2.6, { fill: '#c65d5f', stroke: I, 'stroke-width': 1 }) + yarn(330, 432, 11, '#d98088', pHi) + yarn(362, 432, 11, sage, '#c9dcbe') + yarn(346, 427, 12.6, must, '#f7dc9c');
  let bw = ''; for (let y = 442, i = 0; y < 466; y += 6, i++) for (let x = 312 + (i % 2) * 6; x < 384; x += 12) bw += `M${x},${y}q3,-4 6,0`; s += cel('M310,436H382L376,466Q346,472 316,466Z', '#d3a473', path(bw, { fill: 'none', stroke: '#a97a4c', 'stroke-width': 1.4 }) + sh(rect(362, 430, 24, 44), .12), 1.3) + p('M306,433H386V441H306Z', '#e2b985', 1.2) + l('M312,433l4,8M322,433l4,8M332,433l4,8M342,433l4,8M352,433l4,8M362,433l4,8M372,433l4,8', 1, .45);
  const tw = wire.slice(1, 15).filter((q, i) => i % 2 === 0).map(([x, y], i) => g(glow(x, y + 3, 20, 20, '#ffe6a8', .8, .4), { class: 'tw', style: `animation-delay:${(i * .53).toFixed(2)}s` })).join('');
  const rd = rng(4); let fl = ''; for (let i = 0; i < 12; i++) fl += g(circ(wx + 6 + rd() * (ww - 12), wy + 10 + rd() * 110, .9 + rd() * 1.1, { fill: '#ffffff' }), { class: 'flt', style: `animation-delay:-${(rd() * 6).toFixed(1)}s` });
  return done(s, fl + tw);
});
sceneDef('workshop', '复古工坊', ['workwear', 'vintage', 'casual', 'cool'], P => {
  const K = sceneKit(P, { ink: '#4b3530' }), { I, nl, p, l, ellPath, pen, sh, cel, within, grad, lin, glow, rect, curve, dots, bricks, planks, paving, done } = K;
  const wood = '#b07c50', wHi = '#d6a473', wLo = '#85593a', red = '#b5453f', rHi = '#dd7462', rLo = '#7f2f34', cream = '#f3e6c8', green = '#5c7a69', gHi = '#86a391', gLo = '#42594f', steel = '#b9b7b2', sHi = '#e6e3dc', sLo = '#7f7c7e', dark = '#4a4446', brass = '#d3a24c', bHi = '#f6dc98', navy = '#3c4d6d', must = '#d9a441';
  const box = (x, y, w, h, c, lit, dk, lw = 1.3, a = 4, b = 6) => cel(rect(x, y, w, h), c, nl(rect(x, y, a, h), lit) + nl(rect(x + w - b, y, b, h), dk, { opacity: .7 }), lw), tubeL = (d, c, w, hi) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': w * .3, 'stroke-linecap': 'round', transform: `translate(${-w * .2},${-w * .24})` }) : '');
  /* ---- wall: brick under old cream paint, green to the height of a man, a line between ---- */
  let s = nl(rect(0, 0, 400, 400), grad('wall', [[0, '#cdb48f'], [.5, '#e6d3ae'], [1, '#dcc49c']])) + bricks(-2, 18, 404, 230, 7, ['#ddc7a0', '#efdfbd', '#d3ba92'], '#b79b76', 22, 10);
  // where the paint has come off, brick by brick
  const bare = [[13, 6, 8], [14, 6.5, 8.5], [15, 6, 9], [16, 6.5, 8.5], [17, 7, 8], [19, 11, 12], [20, 10.5, 12.5], [21, 11, 13], [1, 12, 13], [2, 11.5, 13.5], [3, 12, 13]].map(([r, a, b]) => rect(-2 + a * 22, 18 + r * 10, (b - a) * 22, 10)).join(''), bm = ['#bd7a64', '#a9604c', '#c98a72'];
  s += path(bare, { fill: '#b06c56', stroke: '#a88b66', 'stroke-width': 2 }) + within(bare, bricks(-2, 18, 404, 230, 12, bm, '#e6cda6', 22, 10) + nl([13, 19, 1].map((r, i) => rect(-2 + [6, 11, 12, 9][i] * 22, 18 + r * 10, [44, 22, 22, 22][i], 2)).join(''), '#7f4436', { opacity: .4 }));
  s += nl(rect(-2, 248, 404, 152), grad('dado', [[0, '#6b8a78'], [1, '#56725f']])) + bricks(-2, 248, 404, 152, 9, ['#7c9a87', '#5f7d6c', '#719080'], '#4a6355', 22, 10) + p(rect(-4, 243, 408, 6), '#b5453f', 1) + nl(rect(-4, 238, 408, 3), '#b5453f', { opacity: .75 }) + glow(204, 214, 160, 190, '#fff1cf', .72, .5);
  // a sign painted on the wall long ago: a winged wheel
  s += g(nl('M150,96C170,84 186,86 196,94L190,99C176,94 164,96 154,104ZM154,107C170,98 182,99 191,103L188,108C176,104 166,106 158,112ZM250,96C230,84 214,86 204,94L210,99C224,94 236,96 246,104ZM246,107C230,98 218,99 209,103L212,108C224,104 234,106 242,112Z', '#a9554a') + circ(200, 104, 14, { fill: 'none', stroke: '#a9554a', 'stroke-width': 4 }) + path('M200,92V116M188,104H212M191.6,95.6L208.4,112.4M208.4,95.6L191.6,112.4', { stroke: '#a9554a', 'stroke-width': 1.8 }) + nl(rect(160, 126, 80, 3) + rect(172, 132, 56, 2), '#a9554a'), { opacity: .4 });
  /* ---- steel beam, hoist, pendant lamp ---- */
  s += cel(rect(-4, -4, 408, 24), '#77807f', nl(rect(-4, -4, 408, 7), '#a4adab') + nl(rect(-4, 13, 408, 8), '#59615f'), 1.4) + nl(dots(Array.from({ length: 17 }, (_, i) => [12 + i * 24, 8]), 1.9), '#c9cfcb', { stroke: I, 'stroke-width': .7 }) + sh(rect(-4, 20, 408, 6), .13);
  s += box(252, 14, 20, 16, must, '#f2cd7c', '#a87a2c', 1.2) + (() => { let q = ''; for (let i = 0; i < 8; i++) q += i % 2 ? `M262,${30 + i * 7}v8` : ellPath(262, 34 + i * 7, 2.6, 4); return path(q, { fill: 'none', stroke: I, 'stroke-width': 3 }) + path(q, { fill: 'none', stroke: steel, 'stroke-width': 1.5 }); })() + p(rect(258, 86, 8, 7), must, 1.1) + tubeL('M262,93V98Q270,101 268,108Q264,115 257,110', steel, 2.8, sHi);
  s += l('M146,20V44', 2, 1) + glow(146, 84, 110, 90, '#fff0b8', .75, .4) + p('M141,42h10v8h-10z', brass, 1.1) + ell(146, 72, 11, 7, { fill: '#fffbe4' }) + cel('M141,50H151C154,58 168,60 174,72Q146,79 118,72C124,60 138,58 141,50Z', green, nl('M141,50h3C142,60 130,62 123,72l-5,0C124,60 138,58 141,50Z', gHi) + sh('M152,48C156,58 166,62 168,76H180V48Z', .15) + nl('M118,70Q146,77 174,70V74Q146,81 118,74Z', cream), 1.3);
  /* ---- the factory window ---- */
  const wx = 8, wy = 46, ww = 108, wh = 190;
  s += sh(rect(wx - 4, wy - 2, ww + 16, wh + 12), .13) + p(rect(wx - 7, wy - 7, ww + 14, wh + 14), '#c9b08a', 1.3) + cel(rect(wx, wy, ww, wh), grad('sky', [[0, '#cfe6ea'], [.6, '#fbf2d6'], [1, '#f6dcae']]), nl('M4,236V176h22v-30h8v-14h5v44h16l14,-12l14,12h30v60z', '#c9c3b4') + nl('M34,132h5l1,-5h-7zM60,236v-48l10,-9l10,9v48zM92,236v-64h20v64z', '#b9b4aa') + nl([[14, 184], [14, 200], [64, 196], [74, 196], [97, 180], [106, 180], [97, 196], [106, 196]].map(([x, y]) => rect(x, y, 5, 8)).join(''), '#fff2c4') + nl('M36,126q-8,-8 0,-14q-4,-12 9,-14q8,-10 17,-3q12,-1 10,9q6,9 -5,11q-8,8 -16,3q-7,5 -15,8z', '#ffffff', { opacity: .7 }) + nl(rect(8, 46, 36, 38) + rect(80, 160, 36, 38), '#e9b65a', { opacity: .5 }) + nl(rect(44, 122, 36, 38), '#6fb0a6', { opacity: .4 }) + nl('M8,150L70,46H92L8,190ZM50,236L116,122V146L64,236Z', '#ffffff', { opacity: .3 }) + sh(rect(wx, wy, ww, wh) + rect(wx + 5, wy + 6, ww, wh), .2, { 'fill-rule': 'evenodd' }), 1.2);
  let mu = ''; for (let i = 1; i < 3; i++) mu += `M${wx + i * 36},${wy}V${wy + wh}`; for (let i = 1; i < 5; i++) mu += `M${wx},${wy + i * 38}H${wx + ww}`; s += path(mu, { stroke: I, 'stroke-width': 5 }) + path(mu, { stroke: '#6b7674', 'stroke-width': 3.2 }) + path(mu, { stroke: '#a4adab', 'stroke-width': 1, transform: 'translate(-.9,-.9)' }) + path(rect(wx, wy, ww, wh), { fill: 'none', stroke: I, 'stroke-width': 5 }) + path(rect(wx, wy, ww, wh), { fill: 'none', stroke: '#6b7674', 'stroke-width': 3 }) + tubeL(`M${wx + 72},${wy + 114}l12,7`, '#8a9492', 2.2) + p(rect(wx - 11, wy + wh + 5, ww + 22, 9), '#d9c39c', 1.2) + sh(rect(wx - 9, wy + wh + 14, ww + 18, 4), .14);
  // on the sill: a tin of brushes, a cactus
  s += l('M24,234l-5,-18M28,234l1,-22M32,234l6,-17', 2.2, 1, '#c79a63') + p('M15,218l5,-9l3,8zM26,213l3,-10l3,9zM35,218l5,-8l1,9z', '#e9dcc0', 1) + cel('M19,226H37V241H19Z', steel, nl(rect(19, 226, 5, 16), sHi) + nl(rect(19, 230, 18, 6), red) + sh(rect(31, 226, 8, 16), .14), 1.1) + cel(curve([[92, 230], [87, 216], [92, 204], [100, 204], [105, 216], [100, 230]]), '#7fa06c', l('M92,208v20M96,204v26M100,208v20', 1, .5) + nl(curve([[92, 228], [88, 216], [93, 206], [93, 216]]), '#a8c48c'), 1.1) + nl(dots([[90, 212], [98, 209], [102, 219], [93, 221]], .8), cream) + p(ellPath(96, 202.6, 3.4, 2.6), '#e58a7a', .9) + cel('M86,228H106L103,241H89Z', '#c9805c', nl('M86,228h20v3.4h-20z', '#e3a27e') + sh(rect(99, 226, 9, 16), .13), 1.1);
  /* ---- pegboard ---- */
  const px = 284, py = 56, pw = 108, ph = 122; let hole = ''; for (let y = py + 8; y < py + ph; y += 9) for (let x = px + 8; x < px + pw; x += 9) hole += disc(x, y, .85);
  s += sh(rect(px + 4, py + 5, pw, ph), .14) + cel(rect(px, py, pw, ph), '#cfa673', nl(hole, '#9a734a') + nl(rect(px, py, 3, ph), '#e6c596') + sh(rect(px, py, pw, 4), .1), 1.4) + path(rect(px - 1, py - 1, pw + 2, ph + 2), { fill: 'none', stroke: wLo, 'stroke-width': 3.4 }) + path(rect(px - 2.6, py - 2.6, pw + 5.2, ph + 5.2), { fill: 'none', stroke: I, 'stroke-width': 1.1 });
  const wrench = (x, y, L, k) => { const w = L * .075, d = `M${r1(x - w)},${r1(y + L * .2)}C${r1(x - L * .17)},${r1(y + L * .16)} ${r1(x - L * .16)},${r1(y)} ${r1(x - L * .07)},${r1(y - L * .02)}L${r1(x - L * .055)},${r1(y + L * .08)}H${r1(x + L * .055)}L${r1(x + L * .07)},${r1(y - L * .02)}C${r1(x + L * .16)},${r1(y)} ${r1(x + L * .17)},${r1(y + L * .16)} ${r1(x + w)},${r1(y + L * .2)}V${r1(y + L * .84)}A${r1(L * .11)},${r1(L * .11)} 0 1 1 ${r1(x - w)},${r1(y + L * .84)}Z`; return g(sh(d, .16, { transform: 'translate(2,2.4)' }) + cel(d, steel, nl(rect(x - w, y, w * .7, L * 1.1), sHi) + sh(rect(x + w * .3, y - 5, L * .2, L * 1.2), .13), 1.1) + p(ellPath(x, y + L * .93, L * .05, L * .05), '#9a734a', .9), k ? { transform: `rotate(${k} ${x} ${y})` } : {}); };
  s += wrench(296, 66, 50) + wrench(310, 66, 42) + wrench(323, 66, 35) + wrench(334, 66, 28);
  // hammer, saw, pliers, screwdrivers
  s += sh('M356,66h26v10h-10v44h-6V76h-10z', .15, { transform: 'translate(2.4,3)' }) + cel('M365,76H372L373.6,122Q369,125 364,122Z', '#c9925c', nl(rect(364, 76, 3, 48), '#e6b985'), 1.1) + cel('M354,66Q360,62 364,65H378Q384,65 385,70V73Q384,78 378,78H364Q360,75 354,73Z', '#6f7276', nl('M356,66.6Q361,64 365,66.6H380v2.6H356z', '#a7abae'), 1.1);
  s += sh('M294,132L346,128L348,138L306,160H294Z', .15, { transform: 'translate(2.4,3)' }) + cel('M308,133L352,129L353,136L312,158Z', '#d5d4d0', nl('M308,133L352,129V131L309,137Z', '#f3f2ee'), 1.1) + path('M313,157.6L352.4,136.4', { stroke: I, 'stroke-width': 1.6, 'stroke-dasharray': '1.4 1.8' }) + cel('M292,128Q302,126 311,131L314,158Q306,166 296,163Q288,160 292,150Q296,146 291,142Q287,134 292,128Z', wood, nl(ellPath(301, 146, 5, 8), '#cfa673') + path(ellPath(301, 146, 5, 8), { fill: 'none', stroke: I, 'stroke-width': 1 }) + nl('M293,129q8,-2 16,2l.6,3q-9,-4 -17,-1z', wHi), 1.2);
  s += [[364, 134, red, rHi], [374, 134, navy, '#7086ab'], [384, 134, must, '#f2cd7c']].map(([x, y, c, h], i) => sh(rect(x - 1, y + 3, 6, 34), .14) + p(rect(x - 1, y + 13, 2, 22 - i * 3), sHi, .8) + cel(`M${x - 3.4},${y + 2}q3.4,-4 6.8,0v10q-3.4,4 -6.8,0z`, c, nl(rect(x - 2.6, y, 1.6, 14), h), 1)).join('');
  s += tubeL('M340,142Q336,154 341,164M348,142Q352,154 347,164', red, 3.2, rHi) + p('M340,143L338,131Q344,126 350,131L348,143Q344,146 340,143Z', steel, 1.1) + circ(344, 141, 1.8, { fill: dark });
  /* ---- shelf: oil cans, tins, a wireless ---- */
  s += sh(rect(276, 233, 128, 8), .14) + p('M286,227h7v9q0,8 -7,11zM386,227h7v9q0,8 -7,11z', dark, 1.1);
  const can = (x, y, c, h) => cel(`M${x},${y - 20}H${x + 17}V${y}H${x}Z`, c, nl(rect(x, y - 20, 4, 20), h) + nl(rect(x, y - 14, 17, 8), cream) + nl(K.place([[-3.4, 0], [0, -3], [3.4, 0], [0, 3]], x + 8.5, y - 10, 1, 0).length ? `M${x + 5.4},${y - 10}l3,-2.8l3,2.8l-3,2.8z` : '', c) + sh(rect(x + 12, y - 20, 6, 20), .13), 1.1) + p(ellPath(x + 8.5, y - 20, 8.5, 2.2), sHi, 1);
  s += can(284, 219, red, rHi) + can(303, 219, green, gHi) + cel('M325,219V205Q325,200 330,199L335,193V187L352,180L353,183L339,190V193L344,199Q349,200 349,205V219Z', brass, nl('M325,219V205Q325,200 330,199L333,195.6Q331,206 331,219Z', bHi) + sh(rect(342, 196, 10, 24), .13), 1.2) + tubeL('M349,205q8,0 7,6t-7,5', brass, 1.8);
  s += cel('M362,219V197Q362,189 370,189H390Q398,189 398,197V219Z', '#8f5a3c', nl('M362,219V197Q362,189 370,189H376Q367,191 367,199V219Z', '#c08a62') + nl(rect(368, 196, 12, 18), '#e9d3a6') + l('M369,199h10M369,202.4h10M369,205.8h10M369,209.2h10', 1, .5) + sh(rect(390, 188, 10, 32), .13), 1.3) + circ(389, 201, 5, { fill: '#ffe6a4', stroke: I, 'stroke-width': 1.1 }) + l('M389,201l2.6,-3', 1.1, 1, red) + circ(389, 212, 2.2, { fill: cream, stroke: I, 'stroke-width': .9 }) + cel(rect(276, 219, 128, 9), wood, nl(rect(276, 219, 128, 2.6), wHi) + l('M300,224h30M350,225h24', .9, .4), 1.3);
  /* ---- floor: concrete with a crack, a yellow line, oil ---- */
  s += p(rect(-4, 392, 408, 10), '#6b6a66', 1.1) + nl(rect(-4, 392, 408, 3), '#8f8d86') + nl(rect(-4, 401, 408, 102), grad('floor', [[0, '#a59a8c'], [.5, '#bbaf9e'], [1, '#a89c8c']])) + paving(402, 502, y => 200 - (y - 290) * 2.3, y => 200 + (y - 290) * 2.3, 4, ['#b3a797', '#bdb1a1', '#aca090', '#c2b7a6'], '#8a7e72', { h: 26, n: 4, grow: 1.5, wild: 0, w: 1.4, lit: '#d9cfbf' }) + sh(rect(-4, 401, 408, 8), .16);
  s += nl('M-10,474L410,474L410,484L-10,484Z', '#e2b04a', { opacity: .75 }) + nl('M30,474l6,5l-3,5h12l4,-6l-5,-4zM150,474l10,4l-6,6h16l8,-10zM268,474l-5,6l9,4h9l3,-10zM340,474l4,4l-8,6h20l-3,-10z', '#b8ac9b') + pen('M118,414L128,424L124,434L140,444L136,452M128,424L146,421M262,440L278,448L300,446', 1.2, .55, '#6f6358') + nl(ellPath(322, 455, 28, 5) + ellPath(300, 459, 10, 2.4), '#5a4d50', { opacity: .5 }) + nl(ellPath(316, 454, 14, 2), '#a9b4c9', { opacity: .5 });
  const spk = rng(6); s += nl(Array.from({ length: 70 }, () => disc(spk() * 400, 408 + spk() * 92, .5 + spk() * .8)).join(''), '#8a7e72', { opacity: .6 });
  /* ---- the bench under the window: vice, plane, mug; tool chest below ---- */
  s += sh('M-10,436H134L142,444H-10Z', .18) + p(rect(102, 338, 13, 100), wLo, 1.3) + nl(rect(102, 338, 4, 100), wood) + sh(rect(-10, 338, 125, 9), .13) + p(rect(-10, 408, 118, 8), wLo, 1.2) + nl(rect(-10, 408, 118, 2.4), wood);
  s += cel('M66,384H100V408H66Z', wood, planks(66, 384, 34, 24, 8, [wood, '#bd8a5c', '#a5734a'], wLo, 3, { lie: 1, grain: 1, knots: 0 }), 1.2) + p('M72,384v-8q0,-6 7,-6h9q7,0 7,6v8z', '#7a86a0', 1.1) + l('M76,384v-7q0,-3 4,-3M84,374v10M90,376v8', .9, .5);
  const dr = (y, h) => cel(rect(6, y, 52, h), red, nl(rect(6, y, 52, 2), rHi), 1.1) + p(rect(22, y + h / 2 - 1.6, 20, 3.6), steel, .9); s += cel(rect(0, 354, 64, 82), red, nl(rect(0, 354, 4, 82), rHi) + nl(rect(56, 354, 10, 82), rLo, { opacity: .7 }), 1.4) + dr(360, 11) + dr(374, 11) + dr(388, 15) + dr(406, 22) + p('M2,436h8v5h-8zM54,436h8v5h-8z', dark, 1.1);
  s += cel(rect(-10, 324, 138, 15), wood, planks(-10, 324, 138, 15, 7.5, [wood, '#bd8a5c', '#a5734a'], wLo, 8, { lie: 1, ends: 60, grain: 2, knots: 0 }) + nl(rect(-10, 324, 138, 2.6), wHi), 1.4);
  s += sh(ellPath(108, 324, 20, 3), .15) + cel('M94,324L97,312H116L120,324Z', '#53708a', nl('M94,324L97,312h4l-3,12z', '#8aa6be'), 1.2) + cel('M88,300H104V313H92Q88,313 88,308Z', '#53708a', nl(rect(88, 300, 16, 4), '#8aa6be'), 1.2) + cel('M108,300H122Q126,300 126,306V313H108Z', '#53708a', nl(rect(108, 300, 18, 4), '#8aa6be') + sh(rect(118, 298, 10, 18), .13), 1.2) + p(rect(103, 297, 6, 9), sHi, 1) + tubeL('M126,307H139', steel, 3, sHi) + tubeL('M139,298V316', steel, 2.2, sHi) + circ(139, 297, 2, { fill: steel, stroke: I, 'stroke-width': .9 }) + circ(139, 317, 2, { fill: steel, stroke: I, 'stroke-width': .9 });
  s += sh(ellPath(44, 324, 28, 3), .15) + cel('M16,324V316H72V324Z', '#c9925c', nl(rect(16, 316, 56, 2.6), wHi), 1.2) + cel('M30,316L38,300L48,304L44,316Z', '#8a919a', nl('M30,316L38,300l3,1.2L34,316z', '#c3c8ce'), 1.1) + cel('M54,316Q52,302 60,298Q69,298 66,306Q63,311 65,316Z', wLo, nl('M55.4,314Q54,303 60,300l2,.4Q57,306 59,316z', wood), 1.1) + circ(22, 311, 5.6, { fill: '#c9925c', stroke: I, 'stroke-width': 1.1 }) + path('M76,322q6,-9 12,-3t-3,5M80,323q-2,-6 4,-8M70,323q-5,-5 1,-9q6,-1 5,4', { fill: 'none', stroke: '#e9c795', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
  s += sh(ellPath(0, 324, 12, 2.4), .15) + cel('M-8,306H9V320Q9,324 5,324H-8Z', cream, nl(rect(-8, 306, 18, 2.6), navy) + sh(rect(3, 306, 8, 20), .12), 1.2) + path('M9,310q7,0 6,5t-7,5', { fill: 'none', stroke: I, 'stroke-width': 3.4 }) + path('M9,310q7,0 6,5t-7,5', { fill: 'none', stroke: cream, 'stroke-width': 1.6 }) + pen('M0,302q-3,-5 1,-9q3,-5 0,-9M5,302q-2,-4 1,-8', 1.6, .6, '#ffffff');
  /* ---- the motorcycle ---- */
  const wheel = (x, y) => { let q = ''; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = a + (i % 2 ? .5 : -.5); q += `M${r1(x + Math.cos(b) * 5)},${r1(y + Math.sin(b) * 5)}L${r1(x + Math.cos(a) * 24)},${r1(y + Math.sin(a) * 24)}`; } let tr = ''; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; tr += `M${r1(x + Math.cos(a) * 31)},${r1(y + Math.sin(a) * 31)}L${r1(x + Math.cos(a + .05) * 34)},${r1(y + Math.sin(a + .05) * 34)}`; } return path(q, { stroke: '#8f8b88', 'stroke-width': .9 }) + circ(x, y, 29.4, { fill: 'none', stroke: I, 'stroke-width': 11.6 }) + circ(x, y, 29.4, { fill: 'none', stroke: '#544b4c', 'stroke-width': 9 }) + path(tr, { stroke: I, 'stroke-width': 1.2, opacity: .8 }) + circ(x, y, 28, { fill: 'none', stroke: '#e6dcc6', 'stroke-width': 2.6 }) + circ(x, y, 23.6, { fill: 'none', stroke: I, 'stroke-width': 3.2 }) + circ(x, y, 23.6, { fill: 'none', stroke: sHi, 'stroke-width': 1.6 }) + circ(x, y, 6.4, { fill: steel, stroke: I, 'stroke-width': 1.3 }) + circ(x, y, 2.4, { fill: sHi, stroke: I, 'stroke-width': .9 }); };
  const F = [298, 412], R = [392, 412];
  s += sh('M262,440Q340,432 412,440V452Q340,458 268,450Z', .2) + wheel(...R) + wheel(...F);
  s += tubeL('M322,346L330,414H372L388,374M330,414L392,412M322,346L378,370', '#3f3a3e', 4.4, '#7a7278');
  // engine: crankcase, two finned cylinders, carburettor
  const cyl = (x, y, a) => g(cel(rect(-8.4, -30, 16.8, 30), steel, [0, 1, 2, 3, 4, 5].map(i => p(rect(-10, -28 + i * 4.4, 20, 2.6), i % 2 ? sHi : steel, .8)).join('') + sh(rect(3, -32, 10, 34), .14), 1.1) + p('M-8,-30Q-8,-37 0,-37T8,-30Z', sHi, 1.1), { transform: `translate(${x},${y}) rotate(${a})` });
  s += cyl(344, 402, -24) + cyl(356, 402, 20) + cel('M331,404Q332,394 344,393H360Q372,394 373,405Q373,421 356,423H346Q332,421 331,404Z', steel, nl('M333,404Q334,396 345,395h5q-9,5 -8,26q-9,-4 -9,-17z', sHi) + sh(rect(362, 390, 14, 36), .14), 1.3) + circ(350, 408, 8, { fill: sHi, stroke: I, 'stroke-width': 1.2 }) + nl(dots([[350, 402.4], [355, 405.6], [355, 411], [350, 413.6], [345, 411], [345, 405.6]], 1), sLo) + pawMark(350, 409, 3, sLo) + p(ellPath(372, 398, 5, 5), brass, 1.1);
  s += tubeL('M336,374Q326,392 336,420Q344,430 366,430H412', sHi, 5, '#ffffff') + tubeL('M364,374Q378,388 376,410Q376,422 390,424H412', '#d9d3ca', 4.4, '#ffffff');
  // fork, fenders, tank, saddle, bars, lamp
  s += tubeL('M298,412L318,338M303,413L322,342', steel, 2.8, sHi) + p('M268,396Q276,372 300,371Q320,372 328,392L322,394Q314,379 299,378.6Q281,379 274,398Z', red, 1.3) + nl('M270,394Q278,374 300,373Q288,377 280,384T272,396Z', rHi) + p('M362,396Q370,370 394,369Q408,369 416,376V383Q406,376 394,376.4Q376,377 368,398Z', red, 1.3) + nl('M364,394Q372,372 394,371Q380,376 374,383T366,396Z', rHi);
  s += cel('M318,354C318,342 334,336 350,338C364,340 374,350 379,362C366,370 344,372 328,368C320,366 318,360 318,354Z', red, nl('M320,354C320,344 334,338 350,340C340,341 328,346 325,357Z', rHi) + nl('M332,358C334,348 350,345 364,353C356,363 340,366 332,358Z', cream) + path('M332,358C334,348 350,345 364,353C356,363 340,366 332,358Z', { fill: 'none', stroke: must, 'stroke-width': 1.4 }) + pawMark(347, 357, 4.4, red) + sh('M364,336Q372,352 362,376H384V336Z', .13), 1.5) + p(ellPath(340, 338.6, 4.6, 2), sHi, 1);
  s += tubeL('M384,374L388,360M396,376L398,362', steel, 2, sHi) + cel('M370,358Q376,348 390,351Q406,348 414,352V362Q398,368 384,365Q372,366 370,358Z', '#8a5636', nl('M372,357Q377,350 390,353Q402,351 412,353L411,356Q396,353 384,357T372,357Z', '#bd8259') + sh('M370,360Q390,368 416,360V370H370Z', .13) + path('M374,362Q388,366 412,360', { fill: 'none', stroke: '#e6c08e', 'stroke-width': 1, 'stroke-dasharray': '2.4 2' }), 1.3);
  s += tubeL('M320,340L322,328Q330,320 346,326', steel, 3, sHi) + tubeL('M334,322.6L348,327', '#5a4a44', 4.6, '#8f7a6c') + tubeL('M321,331Q312,320 300,324', steel, 2.6, sHi) + tubeL('M308,321.6L298,325', '#5a4a44', 4.2, '#8f7a6c');
  s += glow(302, 348, 28, 24, '#fff0b8', .7) + cel('M314,338Q322,342 321,350T312,358L303,360Q297,348 303,337Z', '#3f3a3e', nl('M314,339Q306,337 304,339L303,343Q310,341 318,343Z', '#7a7278'), 1.2) + p(ellPath(302, 348.4, 5, 11), '#fff6d2', 1.3) + nl(ellPath(301, 345, 2, 4), '#ffffff') + tubeL('M354,424L346,444', '#3f3a3e', 3) + p('M340,443h12v4h-12z', '#3f3a3e', 1);
  /* ---- crates of odds and ends at the back, a rope on its hook ---- */
  s += circ(266, 268, 2.4, { fill: dark }) + [[15, 21], [12, 18], [9, 14]].map(([a, b], i) => path(ellPath(266, 270 + b, a, b), { fill: 'none', stroke: I, 'stroke-width': 4.8 }) + path(ellPath(266, 270 + b, a, b), { fill: 'none', stroke: ['#d9b880', '#cda869', '#e3c692'][i], 'stroke-width': 3 })).join('') + tubeL('M260,292Q266,296 273,291', '#d9b880', 3);
  /* ---- light ---- */
  const ray = lin('ray', 60, 60, 250, 470, [[0, '#fff3c8', .06], [.3, '#fff3c8', .4], [.65, '#fff3c8', .22], [1, '#fff3c8', 0]]);
  s += nl('M12,50H42L236,470H168ZM48,50H78L310,470H254ZM84,50H112L384,470H328Z', ray) + glow(200, 462, 104, 18, '#fffaf0', .75, .5);
  const rd = rng(21); let dust = ''; for (let i = 0; i < 22; i++) { const t = rd(), y = 110 + t * 320; dust += g(circ(40 + t * 190 + (rd() - .3) * 130, y, .8 + rd() * 1.3, { fill: '#fffbe6', class: 'tw', style: `animation-delay:${(rd() * 3).toFixed(1)}s` }), { class: 'flt', style: `animation-delay:-${(rd() * 6).toFixed(1)}s` }); }
  return done(s, dust);
});
sceneDef('runway', '时装T台', ['elegant', 'party', 'cool', 'classic'], P => {
  const K = sceneKit(P, { ink: '#3f1626' }), { I, nl, p, l, ellPath, pen, sh, cel, grad, lin, glow, rect, sag, dots, oval, foliage, done } = K;
  const wine = '#9c3148', wHi = '#cf6272', wMd = '#b54458', wLo = '#6d1d35', wDk = '#4a1129', gold = '#dfae55', gHi = '#ffe7ac', gLo = '#a8742f', cream = '#fdf1df';
  let s = nl(rect(0, 0, 400, 500), grad('hall', [[0, '#3b1126'], [.6, '#54182f'], [1, '#2a0c1d']]));
  /* ---- the arch at the back: a fan of light inside a frame of bulbs ---- */
  const ax = 200, r0 = 92, ay = 178, arc = k => `M${ax - r0 - k},392V${ay}A${r0 + k},${r0 + k} 0 0 1 ${ax + r0 + k},${ay}V392Z`;
  s += nl(rect(60, 0, 280, 396), '#6d2036') + nl([78, 96, 304, 322].map(x => rect(x, 60, 1.6, 340)).join(''), '#8f3247') + glow(200, 220, 190, 240, '#ffcf9a', .75, .5);
  let fan = ''; for (let i = 0; i < 26; i += 2) { const a = Math.PI + i / 26 * Math.PI, b = Math.PI + (i + 1) / 26 * Math.PI; fan += `M200,330L${r1(200 + Math.cos(a) * 330)},${r1(330 + Math.sin(a) * 330)}L${r1(200 + Math.cos(b) * 330)},${r1(330 + Math.sin(b) * 330)}Z`; }
  s += cel(arc(0), grad('fan', [[0, '#f7c9a4'], [.45, '#ffe9cf'], [1, '#fff6e6']]), nl(fan, '#ffffff', { opacity: .5 }) + glow(200, 300, 110, 150, '#ffffff', .85, .5) + nl(rect(100, 330, 200, 2), '#e9b98c') + sh(arc(0) + arc(-7).replace(/392/g, '400'), .16, { 'fill-rule': 'evenodd' }), 0);
  const frame = arc(14) + arc(0); s += path(frame, { fill: wine, 'fill-rule': 'evenodd', stroke: I, 'stroke-width': 1.4 }) + path(arc(14).replace('Z', ''), { fill: 'none', stroke: gold, 'stroke-width': 3 }) + path(arc(14).replace('Z', ''), { fill: 'none', stroke: gHi, 'stroke-width': 1 }) + path(arc(0).replace('Z', ''), { fill: 'none', stroke: gold, 'stroke-width': 2.6 }) + path(arc(17).replace('Z', ''), { fill: 'none', stroke: I, 'stroke-width': 1.2 });
  const bulbs = []; for (let y = 384; y > ay; y -= 15) bulbs.push([ax - r0 - 7, y], [ax + r0 + 7, y]); for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI; bulbs.push([ax + Math.cos(a) * (r0 + 7), ay + Math.sin(a) * (r0 + 7)]); }
  s += bulbs.map(([x, y]) => glow(x, y, 9, 9, '#ffe2a0', .75, .45)).join('') + nl(dots(bulbs, 2.9), '#fff4d0', { stroke: gLo, 'stroke-width': .9 });
  // keystone: a paw in a cartouche, a ribbon on either side
  s += p('M182,84Q176,64 200,60Q224,64 218,84Q212,96 200,98Q188,96 182,84Z', gold, 1.3) + p('M187,82Q183,69 200,66Q217,69 213,82Q209,91 200,92Q191,91 187,82Z', wine, 1) + pawMark(200, 81, 7, gHi) + p('M181,80C166,70 156,76 150,86C160,84 164,90 172,92Q178,90 183,88ZM219,80C234,70 244,76 250,86C240,84 236,90 228,92Q222,90 217,88Z', gold, 1.1) + pen('M176,82q-10,-4 -18,1M224,82q10,-4 18,1', 1.2, .6, gLo);
  /* ---- steps ---- */
  for (const [i, y] of [[0, 372], [1, 380], [2, 389]]) s += p(rect(104 - i * 12, y, 192 + i * 24, 10), ['#f3d9c0', '#f9e6d2', cream][i], 1.1) + nl(rect(104 - i * 12, y, 192 + i * 24, 2.6), '#ffffff', { opacity: .8 }) + sh(rect(104 - i * 12, y + 7, 192 + i * 24, 3), .1);
  /* ---- urns of roses on pedestals ---- */
  const rose = (x, y, z, c, hi, lo) => p(clumpR(x, y, z), c, 1) + nl(ellPath(x - z * .22, y - z * .26, z * .5, z * .42), hi, { opacity: .8 }) + path(`M${r1(x - z * .4)},${r1(y)}q${r1(z * .1)},${r1(-z * .5)} ${r1(z * .46)},${r1(-z * .36)}t${r1(-z * .02)},${r1(z * .56)}t${r1(-z * .62)},${r1(z * .1)}M${r1(x + z * .3)},${r1(y - z * .5)}q${r1(z * .56)},${r1(z * .34)} ${r1(z * .2)},${r1(z * .84)}M${r1(x - z * .7)},${r1(y + z * .1)}q${r1(z * .2)},${r1(z * .64)} ${r1(z * .84)},${r1(z * .58)}`, { fill: 'none', stroke: lo, 'stroke-width': 1, 'stroke-linecap': 'round' }), clumpR = (x, y, z) => K.clumpD(x, y, z, z * .94, Math.round(x + y), 7);
  const urn = x => { let q = sh(ellPath(x + 6, 398, 24, 5), .2) + cel(`M${x - 13},318H${x + 13}L${x + 16},394H${x - 16}Z`, cream, nl(rect(x - 16, 316, 7, 80), '#ffffff') + sh(rect(x + 4, 316, 14, 80), .13) + l(`M${x - 6},326V388M${x},326V388M${x + 6},326V388`, 1, .3), 1.2) + p(rect(x - 17, 312, 34, 7) + rect(x - 19, 391, 38, 8), cream, 1.1) + cel(`M${x - 13},288H${x + 13}Q${x + 12},304 ${x + 5},308L${x + 8},313H${x - 8}L${x - 5},308Q${x - 12},304 ${x - 13},288Z`, gold, nl(`M${x - 13},288h6q1,14 5,20h-3Q${x - 12},304 ${x - 13},288Z`, gHi) + sh(rect(x + 3, 286, 12, 30), .15), 1.1); const lv = [], rl = rng(x); for (let i = 0; i < 20; i++) { const a = Math.PI * (1 + rl()), k = .7 + rl() * .5; lv.push([x + Math.cos(a) * 25 * k, 276 + Math.sin(a) * 25 * k, 6 + rl() * 2.4, a + 1.57]); } q += foliage(lv, ['#4f7a5c', '#6b9670', '#86ad80'], oval, I, .8);
    return q + [[-13, 281, 8.4, 0], [12, 282, 8.4, 1], [0, 286, 8, 2], [-7, 268, 9, 1], [9, 267, 9.4, 0], [1, 255, 8, 2], [-18, 269, 6.4, 2], [20, 270, 6.4, 0], [1, 273, 9, 0]].map(([dx, y, z, c]) => rose(x + dx, y, z, ...[['#fff4ea', '#ffffff', '#d3a398'], ['#f4b9bd', '#fbd9d6', '#c4727f'], ['#d9606f', '#ec8f92', '#9a3148']][c])).join(''); };
  s += urn(74) + urn(326);
  /* ---- floor and the catwalk ---- */
  s += nl(rect(-4, 398, 408, 106), grad('floor', [[0, '#4a162c'], [1, '#230919']])) + nl(rect(-4, 398, 408, 5), I, { opacity: .5 });
  const run = 'M148,399H252L352,502H48Z';
  s += nl('M148,399L48,502H26L140,399ZM252,399L352,502H374L260,399Z', '#2f0d20') + cel(run, grad('run', [[0, '#fff3e2'], [.5, '#fbe4d3'], [1, '#f2d0c4']]), nl('M178,399H222L252,502H148Z', '#ffffff', { opacity: .6 }) + nl('M158,399h8L96,502H82ZM234,399h8L318,502H304Z', '#ffffff', { opacity: .35 }) + l('M140.5,407H259.5M129,419H271M113,435H287M93,456H307M66,484H334', 1, .22) + glow(200, 462, 110, 22, '#ffffff', .95, .55), 1.4);
  s += path('M148,399L48,502M252,399L352,502', { stroke: I, 'stroke-width': 5.4 }) + path('M148,399L48,502M252,399L352,502', { stroke: gold, 'stroke-width': 3.4 }) + path('M147.4,398.6L47,501.6M251.4,398.6L351.4,501.6', { stroke: gHi, 'stroke-width': 1 });
  const foot = []; for (let i = 0, y = 404; y < 500; i++, y += 7 + i * 1.7) foot.push([148 - (y - 399) * .97 - 7 - i * .3, y, 2.1 + i * .22], [252 + (y - 399) * .97 + 7 + i * .3, y, 2.1 + i * .22]);
  s += foot.map(([x, y, z]) => glow(x, y, z * 4.4, z * 3.6, '#ffe2a0', .85, .45) + p(ellPath(x, y, z, z * .9), '#fff6d6', .8)).join('');
  /* ---- the house: velvet drapes held back, swags with gold fringe ---- */
  const drape = (X, seed) => { const top = u => lerp(-12, 126, u), tie = u => lerp(-10, 26, Math.pow(u, .9)), bot = u => lerp(-14, 62, u), side = (u, back) => { const a = top(u), b = tie(u), c = bot(u); return back ? `L${X(c)},400C${X(c)},352 ${X(b)},334 ${X(b)},300C${X(b)},236 ${X(a)},170 ${X(a)},-6` : `M${X(a)},-6C${X(a)},170 ${X(b)},236 ${X(b)},300C${X(b)},334 ${X(c)},352 ${X(c)},400`; }, strip = (u, v) => side(u) + side(v, 1) + 'Z';
    const F = [0, .07, .13, .2, .28, .34, .42, .5, .57, .65, .74, .81, .9, 1], C = [wLo, wine, wMd, wHi, wMd, wLo, wine, wHi, wMd, wLo, wine, wHi, wMd]; let q = ''; F.slice(0, -1).forEach((u, i) => { q += nl(strip(u, F[i + 1] + .004), C[i]); });
    return sh(strip(0, 1), .2, { transform: `translate(${X(9) > X(0) ? 8 : -8},4)` }) + q + path(F.slice(1, -1).map(u => side(u)).join(''), { fill: 'none', stroke: I, 'stroke-width': .9, opacity: .45 }) + path(side(1), { fill: 'none', stroke: I, 'stroke-width': 4.6 }) + path(side(1), { fill: 'none', stroke: gold, 'stroke-width': 2.8 }) + path(side(0) + side(1, 1) + 'Z', { fill: 'none', stroke: I, 'stroke-width': 1.3 })
      + cel(`M${X(-12)},288Q${X(8)},302 ${X(30)},290V303Q${X(8)},316 ${X(-12)},301Z`, gold, nl(`M${X(-12)},288Q${X(8)},302 ${X(30)},290V294Q${X(8)},306 ${X(-12)},292Z`, gHi) + l([-6, 0, 6, 12, 18, 24].map(u => `M${X(u)},292l${X(3) - X(0)},12`).join(''), 1, .4), 1.2) + tassel(X(28), 302, 1.15); };
  const tassel = (x, y, k) => p(disc(x, y, 4 * k), gold, 1) + cel(`M${r1(x - 4 * k)},${r1(y + 4 * k)}H${r1(x + 4 * k)}L${r1(x + 6.4 * k)},${r1(y + 25 * k)}H${r1(x - 6.4 * k)}Z`, gold, nl(rect(x - 7 * k, y, 4.4 * k, 30 * k), gHi) + l([-3, -1, 1, 3].map(u => `M${r1(x + u * k)},${r1(y + 5 * k)}l${r1(u * .5 * k)},${r1(19 * k)}`).join(''), .9, .5), 1) + p(rect(x - 4.6 * k, y + 3 * k, 9.2 * k, 3 * k), gLo, .9);
  s += drape(u => r1(u), 1) + drape(u => r1(400 - u), 2);
  const swag = (x0, x1, y, d) => { const m = (x0 + x1) / 2, w = x1 - x0, f = (k, t) => `M${r1(x0 + k * w)},${y}Q${r1(m)},${r1(y + d * t)} ${r1(x1 - k * w)},${y}`, D = `M${x0},${y}H${x1}Q${m},${y + d * 2} ${x0},${y}Z`; let fr = ''; for (let i = 0; i <= 30; i++) { const t = i / 30, px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * m + t * t * x1, py = y + 2 * t * (1 - t) * d * 2; fr += `M${r1(px)},${r1(py - 1)}v9`; }
    return sh(`M${x0},${y + 4}H${x1}Q${m},${y + d * 2 + 14} ${x0},${y + 4}Z`, .16) + path(fr, { stroke: I, 'stroke-width': 3.6 }) + path(fr, { stroke: gold, 'stroke-width': 2.2 }) + cel(D, wine, [[.1, 1.62, wMd], [.17, 1.3, wHi], [.24, 1.08, wine], [.3, .8, wLo], [.36, .56, wMd]].map(([k, t, c]) => nl(f(k, t) + 'Z', c)).join('') + path([[.05, 1.8], [.1, 1.62], [.17, 1.3], [.24, 1.08], [.3, .8]].map(q => f(...q)).join(''), { fill: 'none', stroke: I, 'stroke-width': .9, opacity: .5 }), 1.3) + path(`M${x0},${y}Q${m},${y + d * 2} ${x1},${y}`, { fill: 'none', stroke: I, 'stroke-width': 4 }) + path(`M${x0},${y}Q${m},${y + d * 2} ${x1},${y}`, { fill: 'none', stroke: gHi, 'stroke-width': 2 }); };
  s += swag(-34, 102, 12, 30) + swag(298, 434, 12, 30) + swag(92, 308, 12, 25);
  const tail = x => cel(`M${x - 13},6H${x + 13}L${x + 9},52L${x},64L${x - 9},52Z`, wine, nl(`M${x - 13},6h6l2,50l-4,-4zM${x + 1},6h5l-2,52h-3z`, wHi) + nl(`M${x + 8},6h6l-4,48h-4z`, wLo), 1.2) + path(`M${x - 9},52L${x},64L${x + 9},52`, { fill: 'none', stroke: gold, 'stroke-width': 2.4 }) + tassel(x, 66, .8); s += tail(97) + tail(303);
  s += cel(rect(-4, -4, 408, 18), gold, nl(rect(-4, -4, 408, 6), gHi) + nl(rect(-4, 10, 408, 5), gLo), 1.3) + p(Array.from({ length: 21 }, (_, i) => `M${i * 20 - 6},4q6,-5 12,0q-6,5 -12,0z`).join(''), wine, .9);
  /* ---- chandeliers ---- */
  const chan = x => { let q = l(`M${x},14V74`, 2, 1) + glow(x, 112, 74, 66, '#ffe6b0', .85, .42), arms = '', arm2 = '', drops = '', cand = ''; for (const [d, y, h] of [[31, 112, 20], [18, 104, 17], [-18, 104, 17], [-31, 112, 20]]) { const a = `M${x},124Q${x + d * .5},${y + 24} ${x + d},${y + 4}`; arms += a; arm2 += a; cand += p(rect(x + d - 2.4, y - 9, 4.8, 12), cream, .9) + p(`M${x + d - 5},${y + 2}h10l-2.4,4h-5.2z`, gold, .9) + `<g class="fl">${nl(`M${x + d},${y - 20}q5,7 0,11q-5,-4 0,-11z`, '#ffcf6a') + nl(`M${x + d},${y - 16}q2.6,4 0,7q-2.6,-3 0,-7z`, '#ffffff')}</g>`; for (let k = 0; k < 3; k++) drops += K.oval(x + d * (.36 + k * .24), y + 19 - k * 2.6 + (k === 1 ? 3 : 0), 3.4, 0); }
    q += path(arms, { fill: 'none', stroke: I, 'stroke-width': 4.4, 'stroke-linecap': 'round' }) + path(arm2, { fill: 'none', stroke: gold, 'stroke-width': 2.6, 'stroke-linecap': 'round' }) + cel(`M${x - 5},72H${x + 5}Q${x + 3},84 ${x + 8},92Q${x + 10},106 ${x + 4},114Q${x + 8},122 ${x},134Q${x - 8},122 ${x - 4},114Q${x - 10},106 ${x - 8},92Q${x - 3},84 ${x - 5},72Z`, gold, nl(`M${x - 5},72h4Q${x - 1},84 ${x - 5},94t1,20t2,14Q${x - 8},122 ${x - 4},114Q${x - 10},106 ${x - 8},92Q${x - 3},84 ${x - 5},72Z`, gHi), 1.2) + cand;
    const st = sag(x - 31, 114, x - 8, 92, 6, 6).concat(sag(x + 8, 92, x + 31, 114, 6, 6)); q += nl(dots(st, 1.7), '#ffffff', { stroke: '#c9a27a', 'stroke-width': .6 }) + p(drops + K.oval(x, 141, 5.4, 0) + K.oval(x - 10, 128, 3.6, 0) + K.oval(x + 10, 128, 3.6, 0), '#eaf6ff', .8); return q; };
  s += chan(66) + chan(334);
  /* ---- the audience in the dark, lit along the edge that faces the stage ---- */
  const EAR = { fox: 'M-13,-9L-15,-27L-3,-16ZM13,-9L15,-27L3,-16Z', cat: 'M-13,-10L-12,-23L-3,-15ZM13,-10L12,-23L3,-15Z', bun: 'M-9,-12Q-15,-38 -8,-40Q-2,-36 -3,-14ZM9,-12Q15,-38 8,-40Q2,-36 3,-14Z', bear: `${disc(-11, -13, 6)}${disc(11, -13, 6)}` };
  const guest = (x, y, k, ear, hat, d) => { const body = 'M-25,44Q-26,18 -9,14Q-15,8 -15,-3Q-14,-17 0,-17T15,-3Q15,8 9,14Q26,18 25,44Z', c = '#4f1a30', e = '#e58a80'; const rim = d > 0 ? 'M9,14Q26,18 25,44h-4Q21,22 6,16ZM15,-3Q15,8 9,14L6,14Q12,7 12,-3Q12,-12 5,-16Q14,-13 15,-3Z' : 'M-9,14Q-26,18 -25,44h4Q-21,22 -6,16ZM-15,-3Q-15,8 -9,14L-6,14Q-12,7 -12,-3Q-12,-12 -5,-16Q-14,-13 -15,-3Z';
    return g(p(EAR[ear], c, 1.3) + p(body, c, 1.3) + nl(rim, e) + (hat === 'beret' ? cel('M-17,-10Q-20,-24 0,-25T18,-12Q8,-7 0,-8T-17,-10Z', '#8a3a52', nl(d > 0 ? 'M8,-24Q20,-20 18,-12l-4,2Q14,-18 8,-24Z' : 'M-8,-24Q-20,-20 -17,-10l4,1Q-14,-18 -8,-24Z', e), 1.1) : hat === 'brim' ? p('M-22,-9Q0,-3 22,-9Q20,-14 13,-14L11,-25H-11L-13,-14Q-20,-14 -22,-9Z', '#6b2a44', 1.1) + nl(d > 0 ? 'M13,-14L11,-25h-4l2,11q8,0 11,4q1,0 2,1q-2,-5 -9,-5z' : 'M-13,-14L-11,-25h4l-2,11q-8,0 -11,4l-2,1q2,-5 9,-5z', e) : hat === 'bow' ? p('M0,-17c-10,-9 -16,-3 -14,2c0,6 8,5 14,0c6,5 14,6 14,0c2,-5 -4,-11 -14,-2z', '#c95a70', 1) : ''), { transform: `translate(${x},${y}) scale(${k})` }); };
  const cam = (x, y, k) => g(p('M-10,-6h6l2,-3h6l2,3h4v13h-20z', '#2a1020', 1) + circ(1, 1, 4.4, { fill: '#7a8fb8', stroke: I, 'stroke-width': 1 }) + circ(0, 0, 1.4, { fill: '#fff' }), { transform: `translate(${x},${y}) scale(${k})` });
  s += nl(rect(-4, 396, 100, 6) + rect(304, 396, 100, 6), '#7a2b42') + [[6, 392, .72, 'cat', ''], [36, 388, .74, 'bun', ''], [66, 394, .7, 'bear', 'beret']].map(q => guest(...q, 1)).join('') + [[394, 392, .72, 'fox', ''], [364, 389, .74, 'cat', 'brim'], [334, 395, .7, 'bun', 'bow']].map(q => guest(...q, -1)).join('') + [[-2, 440, 1.06, 'fox', 'brim'], [46, 446, 1, 'cat', 'bow']].map(q => guest(...q, 1)).join('') + [[402, 440, 1.06, 'bear', ''], [354, 446, 1, 'fox', 'beret']].map(q => guest(...q, -1)).join('') + cam(76, 418, 1) + cam(320, 420, 1) + guest(14, 494, 1.3, 'bun', '', 1) + guest(386, 496, 1.3, 'cat', '', -1);
  /* ---- spotlights ---- */
  const L1 = lin('sp1', 96, 20, 210, 460, [[0, '#fff3d2', .5], [.6, '#fff3d2', .2], [1, '#fff3d2', .04]]), L2 = lin('sp2', 304, 20, 190, 460, [[0, '#fff3d2', .5], [.6, '#fff3d2', .2], [1, '#fff3d2', .04]]);
  s += nl('M104,20L118,16L280,470H150Z', L1) + nl('M296,20L282,16L120,470H250Z', L2);
  const flash = (x, y, k, d) => g(glow(x, y, 30 * k, 30 * k, '#ffffff', .95, .5) + path(starD(x, y, 13 * k, .16, 4), { fill: '#ffffff' }), { class: 'tw', style: `animation-delay:${d}s` });
  return done(s, flash(76, 416, 1, .4) + flash(322, 418, 1, 1.5) + flash(20, 384, .7, 2.2) + flash(380, 386, .7, .9) + bulbs.filter((q, i) => i % 3 === 0).map(([x, y], i) => g(glow(x, y, 14, 14, '#fff0c0', .9, .45), { class: 'tw', style: `animation-delay:${(i % 6 * .45).toFixed(2)}s` })).join('') + falling(10, 15, r => path('M-2.4,-1L2.4,-1.4L2,1.4L-2,1.2Z', { fill: [gHi, '#ffb9b0', '#ffffff'][Math.floor(r() * 3)] })));
});

/* ---- scenes_dream.js ---- */
/* ===== scenes_dream.js — backgrounds nobody has been to: rose arch above the clouds, candy land ===== */
sceneDef('candy', '糖果乐园', ['cute', 'sweet', 'fantasy', 'party'], P => {
  const K = sceneKit(P, { ink: '#8a4a5a' }), { I, nl, p, l, ellPath, pen, sh, shIn, cel, within, grad, glow, rect, pile, curve, land, heap, heapD, dots, oval, clump, clumpD, done } = K;
  const cook = '#d59a63', cHi = '#efc08c', cLo = '#b0764a', choc = '#8a5644', chHi = '#b57f64', ice = '#fff9f5', pink = '#ff9fc0', pHi = '#ffcfde', pLo = '#ec7ba4', mint = '#9fdcc4', lemon = '#ffe08a', sky2 = '#8fd0ee', vio = '#c9b0ee', berry = '#e8587c';
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#a9def2'], [.34, '#d9ecf6'], [.6, '#ffe6ee'], [.8, '#fff3d6']])) + glow(70, 90, 130, 120, '#fffbe6', .8, .5);
  /* ---- far: a rainbow, mountains of ice cream, a castle; pale, no line ---- */
  ['#ff9fae', '#ffc792', '#fff0a2', '#b2e6c4', '#a5d0f6', '#cdb8f6'].forEach((c, i) => { s += path(`M${6 + i * 8},350A${194 - i * 8},${206 - i * 8} 0 0 1 ${394 - i * 8},350`, { fill: 'none', stroke: c, 'stroke-width': 8.4, opacity: .55 }); });
  s += heap(210, 70, 120, 26, 4, ['#ffffff', '#fff6fa', '#f3e2f2'], .9) + heap(48, 176, 130, 32, 6, ['#ffffff', '#fff6fa', '#f3e2f2'], .85) + heap(356, 118, 120, 30, 8, ['#ffffff', '#fff6fa', '#f3e2f2'], .9);
  // each scoop: light along the upper left, sauce running down from the top
  const scoop = (x, y, w, h, c, hi, lo, sauce) => { const d = `M${x - w},${y}Q${x - w * .92},${y - h} ${x},${y - h}T${x + w},${y}Z`, q = (u, v) => `${r1(x + u * w)},${r1(y - v * h)}`; return nl(d, c) + within(d, nl(`M${q(-.96, .1)}Q${q(-.84, .92)} ${q(0, .94)}Q${q(-.5, .8)} ${q(-.62, .4)}T${q(-.74, 0)}Z`, hi) + nl(`M${q(.4, 1)}Q${q(.82, .5)} ${q(.6, 0)}H${r1(x + w * 1.1)}V${r1(y - h)}Z`, lo, { opacity: .55 }) + path(`M${q(-.4, .3)}q${r1(w * .1)},${r1(h * .05)} ${r1(w * .2)},0M${q(.1, .2)}q${r1(w * .1)},${r1(h * .05)} ${r1(w * .22)},0M${q(-.7, .12)}q${r1(w * .1)},${r1(h * .05)} ${r1(w * .2)},0`, { fill: 'none', stroke: lo, 'stroke-width': 1.6, 'stroke-linecap': 'round' }) + (sauce ? nl(`M${q(-.72, .62)}Q${q(-.5, 1.06)} ${q(0, 1.08)}T${q(.74, .62)}Q${q(.72, .44)} ${q(.62, .56)}Q${q(.54, .72)} ${q(.46, .5)}Q${q(.38, .28)} ${q(.3, .5)}Q${q(.2, .74)} ${q(.1, .56)}Q${q(.02, .38)} ${q(-.08, .58)}Q${q(-.18, .76)} ${q(-.28, .5)}Q${q(-.36, .3)} ${q(-.44, .52)}Q${q(-.54, .7)} ${q(-.62, .5)}Q${q(-.7, .42)} ${q(-.72, .62)}Z`, sauce) + nl(`M${q(-.5, .74)}Q${q(-.3, .94)} ${q(0, .96)}Q${q(-.24, .84)} ${q(-.4, .7)}Z`, '#ffffff', { opacity: .5 }) : nl(Array.from({ length: 14 }, (_, i) => ellPath(x - w * .6 + (i * 47 % 100) / 100 * w * 1.2, y - h * (.2 + (i * 29 % 100) / 100 * .6), 2.6, 1.8)).join(''), '#a99a8c', { opacity: .55 }))); };
  s += scoop(128, 356, 58, 96, '#d3efe2', '#ecfaf3', '#a9d6c4') + nl('M252,262l24,-42l9,5l-22,42z', '#f0cfa2') + nl('M258,250l18,9M263,241l18,9M268,232l18,9M273,224l12,34', 'none', { stroke: '#d9ac78', 'stroke-width': 1.2 }) + scoop(268, 356, 62, 108, '#ffdbe6', '#fff0f4', '#f2b4c8', '#d9ada0') + scoop(198, 358, 48, 74, '#fff0cc', '#fffaea', '#ecd096', '#f7b9c8') + nl(disc(196, 278, 8), '#f28aa4') + nl(ellPath(193, 275, 2.4, 1.8), '#ffffff') + nl('M197,271q3,-10 10,-13', 'none', { stroke: '#c9a0a8', 'stroke-width': 1.6 });
  s += nl(land([[-10, 356], [70, 346], [150, 356], [240, 348], [330, 356], [410, 346]]), '#ffd9e6') + nl(Array.from({ length: 16 }, (_, i) => clumpD(6 + i * 26, 358 + (i % 3) * 3, 14 + (i * 5) % 7, 10 + (i * 3) % 5, i + 2, 8)).join(''), '#f4c4e2') + nl(Array.from({ length: 13 }, (_, i) => clumpD(18 + i * 31, 366 + (i % 2) * 4, 12 + (i * 5) % 6, 8 + (i * 3) % 4, i + 30, 8)).join(''), '#d9c6f4');
  /* ---- ground: icing with sprinkles, a brook of strawberry milk ---- */
  s += nl(land([[-10, 382], [80, 374], [170, 380], [260, 374], [340, 380], [410, 372]]), grad('icing', [[0, '#ffe3ec'], [.4, '#ffd0e0'], [1, '#ffb9d2']]));
  s += p('M228,374Q256,384 246,396T284,414T404,420V446Q330,446 262,430T214,400T206,377Z', '#fff6f2', 1.2) + nl('M230,376Q250,385 241,397T284,417T404,424V441Q332,441 268,427T221,399T212,378Z', grad('milk', [[0, '#ffc2d4'], [1, '#ff9dbc']])) + pen('M232,388q10,3 6,10M252,412q24,10 50,10M300,430q30,4 58,2M336,424q24,3 50,2', 1.5, .9, '#fff0f4');
  const sp = pile(), rs = rng(11); for (let i = 0; i < 120; i++) { const y = 388 + Math.pow(rs(), .8) * 110, x = rs() * 400, z = 1.6 + (y - 380) * .018; if (x > 215 && y < 446) continue; sp.add([berry, lemon, mint, sky2, vio, '#ffffff'][Math.floor(rs() * 6)], 'M' + K.place([[-1.7, -.6], [1.7, -.6], [2.1, 0], [1.7, .6], [-1.7, .6], [-2.1, 0]], x, y, z, rs() * 3.14).join('L') + 'Z'); } s += sp.out({ stroke: '#d98aa6', 'stroke-width': .5 });
  /* ---- lollipops on the right, a candyfloss tree behind them ---- */
  const lolly = (x, y, r0, base, cs, a, w = 5) => { let q = '', n = cs.length * 3; for (let i = 0; i < n; i++) { const t = a + i / n * 6.283, u = t + 6.283 / n, k = .95, P1 = b => `${r1(x + Math.cos(b) * r0)},${r1(y + Math.sin(b) * r0)}`, C1 = b => `${r1(x + Math.cos(b - k) * r0 * .62)},${r1(y + Math.sin(b - k) * r0 * .62)}`; q += nl(`M${x},${y}Q${C1(t)} ${P1(t)}A${r0},${r0} 0 0 1 ${P1(u)}Q${C1(u)} ${x},${y}Z`, cs[i % cs.length]); }
    return sh(ellPath(x + 8, base + 1, r0 * .6, 4), .15) + cel(rect(x - w / 2, y + r0 - 4, w, base - y - r0 + 4), ice, nl(rect(x - w / 2, y, w * .4, base - y), '#ffffff') + sh(rect(x + w * .14, y, w, base - y), .12) + sh(rect(x - w, y + r0 - 4, w * 2, 9), .14), 1.2) + cel(ellPath(x, y, r0, r0), '#ffffff', q + sh(ellPath(x, y, r0, r0) + ellPath(x - r0 * .12, y - r0 * .14, r0 * .98, r0 * .98), .16, { 'fill-rule': 'evenodd' }) + path(`M${r1(x - r0 * .74)},${r1(y - r0 * .3)}A${r1(r0 * .8)},${r1(r0 * .8)} 0 0 1 ${r1(x - r0 * .1)},${r1(y - r0 * .8)}`, { fill: 'none', stroke: '#ffffff', 'stroke-width': r0 * .13, 'stroke-linecap': 'round', opacity: .9 }), 1.5); };
  const bow = (x, y, k, c, hi) => g(p('M-1,2L-9,20L-3,17L1,22L3,3ZM1,2L9,19L4,17L1,21L-2,3Z', c, 1.1) + p('M0,0C-8,-11 -21,-8 -17,1C-20,9 -8,10 0,2C8,10 20,9 17,1C21,-8 8,-11 0,0Z', c, 1.2) + nl('M-14,-3q5,-4 10,1q-6,-1 -10,-1zM5,-2q5,-5 9,-1q-4,0 -9,1z', hi) + p(ellPath(0, 1, 3.6, 4), hi, 1), { transform: `translate(${x},${y}) scale(${k})` });
  s += sh(ellPath(392, 414, 24, 4), .14) + p('M383,300h7v112h-7z', ice, 1.2) + clump(388, 262, 42, 40, 5, [vio, '#e9dcfb', '#a88ad6'], 1.3) + clump(364, 288, 24, 20, 7, [vio, '#e9dcfb', '#a88ad6'], 1.2);
  s += lolly(300, 264, 23, 402, [pink, '#ffffff'], .3, 4.4) + bow(300, 294, .7, mint, '#d4f3e6') + lolly(344, 196, 40, 418, [berry, '#ffffff', lemon], .1, 6.4) + bow(344, 246, 1.05, pink, pHi) + lolly(380, 330, 25, 430, [sky2, '#ffffff'], .6, 4.8) + bow(380, 362, .72, lemon, '#fff3c4');
  /* ---- the gingerbread house ---- */
  s += sh('M-10,410H122L140,418H-10Z', .15) + cel('M86,250V196H108V268Z', cook, K.bricks(84, 194, 26, 80, 3, [cHi, cLo], '#fff3e4', 11, 7), 1.3) + p('M81,198Q80,188 88,188Q92,182 98,187Q106,184 108,190Q114,190 113,198Q109,203 105,199T97,201T89,200T81,198Z', ice, 1.2) + heapPuff(100, 172, 1) + heapPuff(108, 152, .8);
  function heapPuff(x, y, k) { return p(clumpD(x, y, 11 * k, 8 * k, Math.round(y), 7), '#fff4f8', 1); }
  const wall = 'M0,290L52,214L106,290V410H0Z';
  s += cel(wall, cook, nl(dots([[12, 300], [30, 392], [88, 304], [96, 380], [20, 360], [84, 356], [46, 244], [62, 252], [8, 380], [98, 330], [36, 300], [70, 300]], 1.2), cLo) + nl(rect(0, 214, 8, 200), cHi, { opacity: .7 }) + sh('M52,214L106,290V306L52,230L0,306V290Z', .15) + sh(rect(90, 280, 18, 132), .1), 1.5);
  s += path('M4,404V300M102,404V300M8,408H98', { fill: 'none', stroke: ice, 'stroke-width': 3.2, 'stroke-linecap': 'round', 'stroke-dasharray': '.1 5.6' });
  const win = x => p(rect(x - 2, 318, 26, 34), ice, 1.1) + cel(rect(x + 1, 321, 20, 28), '#ffe6a4', nl(`M${x + 1},340L${x + 16},321h6L${x + 1},349Z`, '#fffbe4', { opacity: .8 }) + l(`M${x + 11},321V349M${x + 1},334H${x + 21}`, 2.6, 1, ice), 1) + p(`M${x - 5},351q3,-3 7,-1t8,0t8,0t8,1q1,6 -4,6t-7,-1t-7,1t-7,-1t-6,-5z`, ice, 1) + nl(dots([[x + 1, 354.6], [x + 11, 355], [x + 21, 354.6]], 1.6), berry); s += win(7) + win(77);
  s += circ(52, 262, 14, { fill: ice, stroke: I, 'stroke-width': 1.2 }) + nl(Array.from({ length: 10 }, (_, i) => disc(52 + Math.cos(i * .628) * 13.4, 262 + Math.sin(i * .628) * 13.4, 3.4)).join(''), ice, { stroke: I, 'stroke-width': .9 }) + circ(52, 262, 11, { fill: '#ffd6e2', stroke: I, 'stroke-width': 1 }) + pawMark(52, 263.6, 5.6, berry);
  // the chocolate door between two canes
  s += cel('M36,410V354C36,338 44,332 53,332S70,338 70,354V410Z', choc, [0, 1, 2, 3].map(j => [0, 1].map(i => { const x = 40 + i * 14, y = 350 + j * 14; return nl(rect(x, y, 11.6, 11.6), chHi) + nl(rect(x + 2, y + 2, 9.6, 9.6), '#a26d56') + nl(`M${x},${y + 11.6}l2,-2h9.6v-9.6l0,0v11.6z`, '#6f4236', { opacity: .7 }); }).join('')).join('') + sh('M36,410V354C36,338 44,332 53,332S70,338 70,354V410ZM40,414V358C40,342 48,337 56,337S74,342 74,358V414Z', .18, { 'fill-rule': 'evenodd' }), 1.3) + circ(64, 378, 2.6, { fill: lemon, stroke: I, 'stroke-width': 1 });
  const cane = (d, w) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.4, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: '#ffffff', 'stroke-width': w, 'stroke-linecap': 'round' }) + path(d, { fill: 'none', stroke: berry, 'stroke-width': w, 'stroke-dasharray': '4.6 5.2' }) + path(d, { fill: 'none', stroke: '#ffffff', 'stroke-width': w * .22, 'stroke-linecap': 'round', opacity: .75, transform: `translate(${-w * .22},-.6)` });
  s += cane('M31,410V352Q31,336 42,330', 6) + cane('M75,410V352Q75,336 64,330', 6);
  // roof: biscuit edge, thick icing, sweets along it
  s += cel('M52,190L128,294L117,304L52,214L-12,304L-24,294Z', cLo, nl('M52,190L128,294L125,297L52,197L-20,298L-24,294Z', cHi), 1.4);
  const drip = 'M52,176C60,176 66,181 72,189L132,270C139,280 137,290 130,292C126,304 118,300 118,290C113,292 108,287 108,280C104,292 95,288 96,274C91,274 88,270 88,262C82,270 75,264 77,250C72,250 69,246 69,240C64,242 60,236 60,228Q52,218 44,228C44,236 40,242 35,240C35,246 32,250 27,250C29,264 22,270 16,262C16,270 13,274 8,274C9,288 0,292 -4,280C-4,287 -9,292 -14,290C-14,300 -22,304 -26,292H-60V270L32,189C38,181 44,176 52,176Z';
  s += cel(drip, ice, sh('M118,290C113,292 108,287 108,280C104,292 95,288 96,274C91,274 88,270 88,262C82,270 75,264 77,250C72,250 69,246 69,240C64,242 60,236 60,228Q52,218 44,228L44,219Q52,210 62,220C63,229 67,234 72,232C73,239 77,243 81,241C80,253 84,259 90,253C91,262 95,266 100,264C100,276 105,282 111,272C112,279 117,283 122,281C123,290 128,292 131,284L136,300H112Z', .14), 1.5);
  s += [[52, 194, berry], [66, 206, lemon], [79, 223, mint], [92, 241, vio], [105, 258, sky2], [118, 276, berry], [38, 206, sky2], [25, 223, berry], [12, 241, lemon], [-1, 258, mint]].map(([x, y, c]) => cel(ellPath(x, y, 6.6, 6.2), c, nl(ellPath(x - 2, y - 2.4, 2.4, 1.8), '#ffffff', { opacity: .9 }) + sh(rect(x + 2, y - 8, 8, 16), .13), 1.1)).join('');
  /* ---- gumdrop hedge, a cupcake, a doughnut, macaroons ---- */
  const gum = (x, y, w, h, c, hi) => cel(`M${x - w},${y}Q${x - w * .96},${y - h} ${x},${y - h}T${x + w},${y}Q${x},${y + h * .16} ${x - w},${y}Z`, c, nl(ellPath(x - w * .36, y - h * .62, w * .3, h * .22), hi) + sh(curve([[x + w * .3, y - h * 1.1], [x + w * .5, y - h * .4], [x + w * .2, y + h * .2], [x + w * 1.1, y + h * .2], [x + w * 1.1, y - h]]), .12) + nl(dots(Array.from({ length: 12 }, (_, i) => [x - w * .8 + (i * 37 % 100) / 100 * w * 1.6, y - h * .1 - (i * 53 % 100) / 100 * h * .7]), .9), '#ffffff'), 1.2);
  s += gum(118, 412, 13, 20, mint, '#dff6ec') + gum(136, 416, 10, 14, pink, pHi) + gum(-2, 416, 14, 20, lemon, '#fff6d0') + gum(20, 420, 11, 15, vio, '#e9dcfb');
  s += sh(ellPath(332, 466, 74, 9), .15);
  // doughnut, leaning
  s += g(cel(ellPath(0, 0, 38, 36), cook, nl(ellPath(-5, -6, 34, 32), cHi) + sh(ellPath(0, 0, 38, 36) + ellPath(-5, -5, 37, 35), .16, { 'fill-rule': 'evenodd' }), 1.5) + cel(curve([[-33, -4], [-28, -20], [-14, -31], [4, -33], [22, -27], [32, -12], [33, 3], [28, 8], [25, 17], [16, 18], [10, 27], [0, 23], [-10, 28], [-17, 20], [-26, 19], [-28, 8]]), pink, nl(curve([[-28, -4], [-22, -18], [-8, -27], [4, -28], [-6, -20], [-18, -8], [-22, 4]]), pHi) + sh(curve([[14, -34], [24, -14], [20, 8], [6, 24], [20, 40], [44, 20], [44, -20]]), .1), 1.3) + p(ellPath(0, -2, 11, 10), '#ffe9ee', 1.3) + nl(ellPath(1.4, -.4, 9, 8.4), '#d38aa0', { opacity: .55 }) + nl(ellPath(3, 2, 8, 7), '#ffd9e4'), { transform: 'translate(360,420) rotate(8)' }) + [[340, 402, lemon, .5], [352, 394, mint, 1.4], [368, 392, '#ffffff', .2], [380, 402, sky2, 2.2], [386, 416, lemon, .9], [378, 432, '#ffffff', 2.6], [342, 432, sky2, .3], [334, 418, '#ffffff', 1.8], [356, 444, mint, .2], [366, 440, berry, 1.2], [345, 412, berry, 2.4], [374, 420, vio, .1]].map(([x, y, c, a]) => p('M' + K.place([[-3.4, -1.1], [3.4, -1.1], [4, 0], [3.4, 1.1], [-3.4, 1.1], [-4, 0]], x, y, 1, a).join('L') + 'Z', c, .8)).join('');
  const mac = (x, y, w, c, hi) => { const h = w * .36, half = (y0, k) => `M${x - w},${y0}Q${x - w},${y0 - k * h * 1.5} ${x},${y0 - k * h * 1.5}T${x + w},${y0}Z`; return p(half(y + h * .5, -.9), c, 1.2) + shIn(half(y + h * .5, -.9), rect(x - w, y + h * .5, w * 2, h * 2), .1) + cel(`M${x - w * .94},${y - h * .3}H${x + w * .94}V${y + h * .5}H${x - w * .94}Z`, ice, sh(rect(x - w, y - h * .3, w * 2, h * .24), .13), 1.1) + p(Array.from({ length: 9 }, (_, i) => disc(x - w * .9 + i * w * .225, y - h * .3, w * .13)).join('') + Array.from({ length: 9 }, (_, i) => disc(x - w * .9 + i * w * .225, y + h * .52, w * .13)).join(''), c, .9) + cel(half(y - h * .3, 1), c, nl(ellPath(x - w * .36, y - h * 1.24, w * .34, h * .3), hi) + sh(rect(x + w * .4, y - h * 2, w, h * 2), .12), 1.2); };
  s += mac(306, 452, 21, mint, '#dff6ec') + mac(309, 433, 20, lemon, '#fff6d0') + mac(305, 414.6, 19, '#f7a6c4', pHi) + gum(394, 464, 14, 18, sky2, '#dcf1fb') + gum(336, 470, 10, 12, berry, '#f7a6bb');
  // wrapped sweets and a strawberry
  const wrap = (x, y, a, c, hi) => g(sh(ellPath(2, 8, 17, 4), .14) + p('M-9,0L-20,-8L-17,0L-20,8ZM9,0L20,-8L17,0L20,8Z', hi, 1.1) + cel(ellPath(0, 0, 10.6, 8.6), c, nl('M-6,-9q5,8 0,18h4q5,-10 0,-18zM3,-9q5,8 0,18h4q5,-10 0,-18z', hi) + nl(ellPath(-4, -4, 3, 1.8), '#ffffff', { opacity: .9 }), 1.2), { transform: `translate(${x},${y}) rotate(${a})` });
  s += wrap(58, 452, -18, berry, '#ffd3de') + wrap(104, 482, 14, sky2, '#e2f4fd') + sh(ellPath(30, 482, 14, 4), .14) + cel(curve([[30, 482, 1], [18, 468], [18, 458], [30, 456], [42, 458], [42, 468]]), berry, nl(ellPath(24, 463, 4, 3), '#ff9fb4') + nl([[26, 470], [33, 465], [36, 472], [30, 476], [22, 465], [38, 463]].map(([x, y]) => oval(x, y, 1.7, .2)).join(''), '#ffe9a8') + sh(rect(34, 454, 12, 30), .12), 1.2) + p('M30,458L20,460L25,454L21,450L29,452L30,446L32,452L39,450L35,455L40,460Z', '#8cc47c', 1);
  /* ---- biscuits to walk on ---- */
  const bis = (x, y, w, h, k) => sh(ellPath(x + 3, y + h * .4, w, h), .15) + cel(ellPath(x, y, w, h), cook, nl(ellPath(x - w * .08, y - h * .16, w * .9, h * .82), cHi), 1.2) + path(ellPath(x, y, w * .86, h * .84), { fill: 'none', stroke: cLo, 'stroke-width': 1, 'stroke-dasharray': '1.4 3', opacity: .8 }) + nl([[-.5, -.2], [.1, -.5], [.5, .1], [-.1, .3], [-.44, .46], [.36, -.36], [.62, -.24], [.2, .56]].map(([u, v], i) => ellPath(x + u * w, y + v * h, w * (.07 + (i + k) % 3 * .018), h * (.13 + (i % 2) * .04))).join(''), choc);
  s += bis(196, 396, 22, 4.6, 1) + bis(180, 414, 30, 6.4, 2) + bis(206, 436, 38, 8.6, 3) + bis(178, 464, 46, 11, 4) + bis(222, 492, 54, 12, 5) + glow(200, 462, 104, 18, '#fffdf4', .7, .5);
  const drift = (x, y, k, d, t) => g(g(cel(heapD(0, 0, 90, 30, 3), t[0], nl(heapD(-8, -4, 70, 26, 5), '#ffffff', { opacity: .7 }) + nl(heapD(6, 6, 96, 13, 7, 8), t[1], { opacity: .8 }), 0), { transform: `translate(${x},${y}) scale(${k})` }), { class: 'drift', style: `animation-delay:${d}s` });
  return done(s, drift(150, 122, .9, 0, ['#ffe3ef', '#f8bdd6']) + drift(262, 170, .66, -6, ['#e6f0ff', '#bcd4f4']) + sparkles(13, 6, [0, 20, 400, 300], '#ffffff'));
});
sceneDef('dreamy', '梦幻粉', ['cute', 'sweet', 'party', 'fantasy'], P => {
  const K = sceneKit(P, { ink: '#7d5a80' }), { I, nl, p, l, ellPath, pen, sh, cel, grad, lin, glow, rect, pile, curve, heap, dots, oval, foliage, clumpD, done } = K;
  const ivory = '#fff7f2', iLo = '#ead9e6', gold = '#eac27c', gHi = '#fff0c4', gLo = '#c1925a', pink = '#f8a9c4', pHi = '#ffd7e4', pLo = '#dc7f9f', lil = '#cdb7f0', lHi = '#ebe0fc', lLo = '#a78cd6', sky2 = '#a9d3f2';
  const heartD = (x, y, z) => `M${r1(x)},${r1(y + z)}C${r1(x - z * 1.5)},${r1(y)} ${r1(x - z * .9)},${r1(y - z)} ${r1(x)},${r1(y - z * .3)}C${r1(x + z * .9)},${r1(y - z)} ${r1(x + z * 1.5)},${r1(y)} ${r1(x)},${r1(y + z)}Z`;
  let s = nl(rect(0, 0, 400, 500), grad('sky', [[0, '#b9a9ee'], [.28, '#dcbdf0'], [.5, '#ffcbdf'], [.72, '#ffe4d2'], [1, '#fff3e4']]));
  /* ---- far: a big pale moon, bands of cloud, a castle on an island of cloud; no line ---- */
  s += glow(200, 214, 190, 190, '#fff6ec', .95, .5) + circ(200, 206, 112, { fill: '#fff3ea', opacity: .75 }) + nl('M142,150q14,-10 26,0q-4,12 -16,10q-10,0 -10,-10zM226,130q12,-6 20,4q-2,10 -12,9q-10,-2 -8,-13zM246,238q10,-8 20,0q0,10 -11,10q-9,-2 -9,-10zM136,236q8,-5 14,1q0,8 -8,7q-6,-2 -6,-8z', '#fbdde0', { opacity: .7 });
  s += heap(66, 116, 150, 30, 3, ['#f6edff', '#ecdffb', '#d4c2ef'], .85) + heap(346, 84, 130, 26, 5, ['#f6edff', '#ecdffb', '#d4c2ef'], .85) + heap(30, 232, 130, 34, 7, ['#fff3f8', '#fbe0ee', '#eec3dd'], .9);
  const T = (x, y, w, h, c, r0) => nl(rect(x - w / 2, y - h, w, h), c) + nl(`M${x - w * .72},${y - h}L${x},${y - h - w * 1.9}L${x + w * .72},${y - h}Z`, r0) + nl(`M${x - w * .16},${y - h + w * .9}v${-w * .3}q${w * .16},${-w * .24} ${w * .32},0v${w * .3}z`, '#fff2c8') + nl(`M${x - .5},${y - h - w * 1.9}v-8h7l-2.4,2.4l2.4,2.4h-6v3z`, '#f59ab8');
  s += heap(346, 262, 130, 30, 9, ['#fff6fa', '#fbe2ee', '#ecc8e2']) + T(318, 246, 12, 26, '#e3cff2', '#b69ae0') + T(372, 246, 13, 30, '#e3cff2', '#b69ae0') + T(332, 248, 14, 44, '#eddcf7', '#c3a8ea') + T(360, 248, 14, 40, '#eddcf7', '#c3a8ea') + T(346, 250, 20, 58, '#f5e8fb', '#d7a6d4') + nl(rect(312, 236, 68, 20), '#f0e0f8') + nl('M340,256v-10q6,-8 12,0v10z', '#c9aee6') + nl([314, 322, 330, 356, 364, 372].map(x => rect(x, 232, 4.4, 4.4)).join(''), '#f0e0f8') + heap(346, 270, 150, 20, 12, ['#ffffff', '#ffeaf3', '#f3cfe4']);
  /* ---- the sea of cloud ---- */
  const far = ['#fff6fa', '#ffe9f1', '#f9d6e6'], near = ['#ffffff', '#fff1f6', '#f4cfe2'];
  s += heap(74, 346, 250, 74, 14, far, 1, 5) + heap(334, 350, 260, 82, 15, far, 1, 5) + heap(206, 358, 230, 50, 16, far, 1, 5) + nl(rect(-4, 344, 408, 160), grad('sea', [[0, '#ffe4ee'], [.4, '#ffdfe9'], [1, '#f7cfe2']])) + heap(268, 392, 290, 58, 26, ['#fffafc', '#ffedf4', '#fadbe8'], 1, 6) + heap(112, 398, 280, 60, 27, ['#fffafc', '#ffedf4', '#fadbe8'], 1, 5) + heap(214, 416, 250, 40, 28, near, 1, 5) + heap(40, 420, 230, 50, 29, near, 1, 5) + heap(366, 422, 230, 52, 30, near, 1, 5);
  /* ---- a round terrace of pale marble, three steps, a star let into it ---- */
  const E = (k, y = 452, rx = 156, ry = 42) => ellPath(200, y, rx * k, ry * k); s += sh(E(1.04, 476), .14);
  for (const [y, k] of [[470, 1.06], [461, 1.0]]) s += cel(`M${200 - 156 * k},${y - 8}A${156 * k},${42 * k} 0 0 0 ${200 + 156 * k},${y - 8}V${y}A${156 * k},${42 * k} 0 0 1 ${200 - 156 * k},${y}Z`, ivory, nl(rect(20, y - 10, 90, 70), '#ffffff', { opacity: .7 }) + sh('M250,400H400V520H230Q300,480 250,400Z', .11), 1.2) + p(E(k, y - 8), ivory, 1.2) + path(`M${200 - 156 * k},${y - 8}A${156 * k},${42 * k} 0 0 0 ${200 + 156 * k},${y - 8}`, { fill: 'none', stroke: gold, 'stroke-width': 2.2 });
  s += cel(E(.95, 450), '#fdeef2', glow(170, 440, 130, 34, '#ffffff', .9, .5) + pen('M80,446q30,-10 50,2t44,-4M240,430q30,8 56,-2M150,478q40,-8 70,2t50,-6M96,466q20,4 30,-4', 1.4, .5, '#e3c3d6'), 1.2) + path(E(.86, 450) + E(.82, 450), { fill: gold, 'fill-rule': 'evenodd', stroke: gLo, 'stroke-width': .7 });
  let st = '', sh2 = ''; const P5 = (a, k) => [200 + Math.cos(a) * 112 * k, 450 + Math.sin(a) * 30 * k]; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566, A = P5(a, 1), b = P5(a - .628, .44), c = P5(a + .628, .44); st += `${i ? 'L' : 'M'}${b.map(r1)}L${A.map(r1)}`; sh2 += `M200,450L${A.map(r1)}L${c.map(r1)}Z`; } s += p(st + 'Z', pHi, 1) + nl(sh2, pink, { opacity: .55 }) + nl([0, 1, 2, 3, 4].map(i => { const q = P5(-Math.PI / 2 + i * 1.2566 + .628, .72); return `M${q.map(r1)}m-6,0q6,-2.4 12,0q-6,2.4 -12,0z`; }).join(''), gold);
  s += glow(200, 456, 104, 22, '#ffffff', .85, .5);
  /* ---- the arch: white iron, a heart at the top, scrolls between its two rails ---- */
  const iron = (d, w, c = ivory) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), A = (k, y0 = 404) => `M${88 - k},${y0}V178A${112 + k},${112 + k} 0 0 1 ${312 + k},178V${y0}`;
  let scr = ''; for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI, u = Math.cos(a), v = Math.sin(a); scr += `M${r1(200 + u * 112)},${r1(178 + v * 112)}Q${r1(200 + Math.cos(a + .06) * 119)},${r1(178 + Math.sin(a + .06) * 119)} ${r1(200 + u * 126)},${r1(178 + v * 126)}`; } for (let y = 196; y < 400; y += 26) for (const [x, k] of [[88, -1], [312, 1]]) scr += `M${x},${y}Q${x + k * 7},${y - 12} ${x + k * 14},${y}M${x},${y}Q${x + k * 7},${y + 12} ${x + k * 14},${y}`;
  s += iron(scr, 1.5) + iron(A(14), 3.4) + iron(A(0), 3.4) + path(A(14), { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.2, transform: 'translate(-.6,-.6)' });
  for (const x of [81, 319]) s += cel(rect(x - 15, 396, 30, 22), ivory, nl(rect(x - 15, 396, 6, 24), '#ffffff') + sh(rect(x + 5, 396, 12, 24), .12), 1.2) + p(rect(x - 18, 392, 36, 6) + rect(x - 18, 416, 36, 6), ivory, 1.1) + p(heartD(x, 406, 5), pink, .9);
  /* ---- sheer curtains tied to the posts ---- */
  const veil = (X, id) => { const d = `M${X(200)},58C${X(150)},86 ${X(112)},130 ${X(100)},196C${X(94)},236 ${X(88)},262 ${X(80)},284C${X(86)},320 ${X(104)},360 ${X(112)},402H${X(60)}C${X(66)},360 ${X(72)},320 ${X(72)},284C${X(78)},230 ${X(80)},180 ${X(96)},138C${X(116)},92 ${X(156)},64 ${X(200)},50Z`; return path(d, { fill: '#ffffff', opacity: .62 }) + path(d, { fill: lin('veil' + id, X(60), 300, X(120), 200, [[0, '#e6cdf0', .55], [1, '#ffffff', 0]]) }) + path(`M${X(192)},56C${X(144)},84 ${X(108)},130 ${X(97)},196C${X(91)},236 ${X(85)},262 ${X(78)},284M${X(180)},58C${X(134)},86 ${X(102)},130 ${X(92)},192C${X(88)},234 ${X(82)},262 ${X(76)},284M${X(78)},290C${X(84)},324 ${X(98)},362 ${X(104)},402M${X(76)},290C${X(80)},324 ${X(88)},362 ${X(90)},402M${X(74)},290C${X(74)},324 ${X(74)},362 ${X(72)},402`, { fill: 'none', stroke: '#c9a6d9', 'stroke-width': 1, opacity: .7 }) + path(d, { fill: 'none', stroke: '#b792cc', 'stroke-width': 1.1, opacity: .8 }); };
  s += veil(u => r1(u), 1) + veil(u => r1(400 - u), 2);
  /* ---- roses along the arch, leaves behind them ---- */
  const rose = (x, y, z, c, hi, lo) => p(clumpD(x, y, z, z * .94, Math.round(x * 3 + y), 7), c, 1) + nl(ellPath(x - z * .22, y - z * .26, z * .5, z * .42), hi, { opacity: .85 }) + path(`M${r1(x - z * .4)},${r1(y)}q${r1(z * .1)},${r1(-z * .5)} ${r1(z * .46)},${r1(-z * .36)}t${r1(-z * .02)},${r1(z * .56)}t${r1(-z * .62)},${r1(z * .1)}M${r1(x + z * .3)},${r1(y - z * .5)}q${r1(z * .56)},${r1(z * .34)} ${r1(z * .2)},${r1(z * .84)}M${r1(x - z * .7)},${r1(y + z * .1)}q${r1(z * .2)},${r1(z * .64)} ${r1(z * .84)},${r1(z * .58)}`, { fill: 'none', stroke: lo, 'stroke-width': 1, 'stroke-linecap': 'round' }), tones = [[pink, pHi, pLo], ['#fff6f1', '#ffffff', '#d9b3c0'], ['#f6c6d8', '#ffe6ee', '#d98fae'], [lil, lHi, lLo]];
  const at = t => { const L = 226, H = 119 * Math.PI, S = t * (2 * L + H); return S < L ? [81, 404 - S] : S < L + H ? [200 - Math.cos((S - L) / 119) * 119, 178 - Math.sin((S - L) / 119) * 119] : [319, 178 + S - L - H]; };
  const rr = rng(18), lv = [], rs = []; for (let i = 0; i < 150; i++) { const t = .13 + i / 150 * .74 + (rr() - .5) * .01, thick = .55 + .9 * Math.abs(Math.sin(t * 9.4)), [x, y] = at(t); lv.push([x + (rr() - .5) * 19 * thick, y + (rr() - .5) * 19 * thick, 5 + rr() * 2.6, rr() * 6.28]); }
  for (const [t, dx, dy, z, c] of [[.15, -3, 0, 8, 0], [.18, 6, 2, 6.4, 1], [.205, -6, 0, 7, 2], [.25, 4, 0, 8.4, 1], [.27, -5, 0, 7.4, 0], [.3, 5, 2, 6, 3], [.335, -3, 0, 9.4, 0], [.355, 6, 6, 7, 2], [.375, -7, 3, 7, 1], [.4, 3, 0, 8.6, 2], [.425, 0, -7, 7, 3], [.445, 2, 5, 9, 0], [.47, 0, -4, 7.4, 1], [.53, 0, -4, 7.4, 1], [.555, -2, 5, 9, 0], [.575, 0, -7, 7, 3], [.6, -3, 0, 8.6, 2], [.625, 7, 3, 7, 1], [.645, -6, 6, 7, 2], [.665, 3, 0, 9.4, 0], [.7, -5, 2, 6, 3], [.73, 5, 0, 7.4, 0], [.75, -4, 0, 8.4, 1], [.795, 6, 0, 7, 2], [.82, -6, 2, 6.4, 1], [.85, 3, 0, 8, 0]]) { const [x, y] = at(t); rs.push([x + dx, y + dy, z, c]); }
  s += sh(rs.map(([x, y, z]) => disc(x + 2.4, y + 4, z)).join(''), .13) + foliage(lv, ['#86b594', ['#a3c9a4', '#96bf9c'], ['#c2dfb8', '#afd2ac']], oval, '#5f7f78', .8) + rs.map(([x, y, z, c]) => rose(r1(x), r1(y), z, ...tones[c])).join('');
  s += p(heartD(200, 50, 17), pink, 1.5) + nl(heartD(197, 47, 10), pHi) + nl(ellPath(190, 44, 4, 2.8), '#ffffff') + path(heartD(200, 50, 17), { fill: 'none', stroke: gold, 'stroke-width': 1.4 });
  /* ---- stars, hearts and pearls on threads ---- */
  const hang = (x, y0, y, d) => l(`M${x},${y0}V${y}`, 1, .7, gLo) + nl(dots([[x, lerp(y0, y, .35)], [x, lerp(y0, y, .62)]], 1.8), '#ffffff', { stroke: '#cba8c9', 'stroke-width': .7 }) + d;
  const star = (x, y, z, c = gold, hi = gHi) => glow(x, y, z * 2.2, z * 2.2, '#fff3cc', .8, .4) + cel(starD(x, y, z, .5, 5), c, nl(`M${x},${y - z}L${x - z * .3},${y - z * .36}L${x - z},${y - z * .3}L${x - z * .46},${y + z * .16}L${x},${y}Z`, hi), 1.1);
  s += hang(122, 92, 142, star(122, 150, 10)) + hang(146, 74, 112, p(heartD(146, 119, 7), pink, 1.1) + nl(heartD(144.6, 117.4, 3.6), pHi)) + hang(278, 92, 134, star(278, 142, 10)) + hang(254, 74, 120, p(heartD(254, 127, 7), lil, 1.1) + nl(heartD(252.6, 125.4, 3.6), lHi)) + hang(108, 114, 196, p('M112,190a10,10 0 1 0 6,16a8,8 0 1 1 -6,-16z', gHi, 1.1)) + hang(292, 114, 190, p('M296,184a10,10 0 1 0 6,16a8,8 0 1 1 -6,-16z', gHi, 1.1));
  /* ---- left: balloons tied to a pile of presents ---- */
  const bal = (x, y, k, c, hi, kind) => { const d = kind === 'h' ? heartD(x, y, 19 * k) : kind === 's' ? starD(x, y, 23 * k, .56, 5) : `M${x},${r1(y + 22 * k)}C${r1(x - 12 * k)},${r1(y + 14 * k)} ${r1(x - 19 * k)},${r1(y + 4 * k)} ${r1(x - 18 * k)},${r1(y - 7 * k)}A${r1(18 * k)},${r1(18 * k)} 0 0 1 ${r1(x + 18 * k)},${r1(y - 7 * k)}C${r1(x + 19 * k)},${r1(y + 4 * k)} ${r1(x + 12 * k)},${r1(y + 14 * k)} ${x},${r1(y + 22 * k)}Z`, by = kind === 's' ? 13 : kind === 'h' ? 18 : 21; return path(`M${x},${r1(y + by * k)}Q${r1(lerp(x, 40, .3) - 6)},${r1(lerp(y, 378, .5))} 40,378`, { fill: 'none', stroke: '#b08fb8', 'stroke-width': 1.1 }) + p(`M${x},${r1(y + by * k)}l-3.4,5h6.8z`, c, 1) + cel(d, c, nl(ellPath(x - 7 * k, y - 10 * k, 5.4 * k, 7 * k), hi) + sh(curve([[x + 6 * k, y - 28 * k], [x + 12 * k, y - 4 * k], [x, y + 18 * k], [x - 12 * k, y + 14 * k], [x, y + 34 * k], [x + 34 * k, y + 20 * k], [x + 30 * k, y - 28 * k]]), .11), 1.3); };
  s += bal(14, 214, .92, lil, lHi, 'o') + bal(60, 196, .9, sky2, '#dff0fc', 'o') + bal(36, 172, 1, pink, pHi, 'h') + bal(18, 262, .8, gHi, '#fffbe6', 's') + bal(56, 246, .92, pink, '#ffe6ee', 'o');
  const gift = (x, y, w, h, c, hi, rb, dots2) => sh(ellPath(x + w / 2 + 4, y + h, w * .6, 5), .13) + cel(rect(x, y, w, h), c, nl(rect(x, y, w * .16, h), hi) + (dots2 ? nl(dots(Array.from({ length: 18 }, (_, i) => [x + 5 + (i % 6) * w / 6, y + 13 + Math.floor(i / 6) * 11]), 1.5), '#ffffff', { opacity: .9 }) : '') + sh(rect(x + w * .8, y, w, h), .12) + nl(rect(x + w * .42, y, w * .16, h), rb) + sh(rect(x, y + 7, w, 4), .1), 1.3) + cel(rect(x - 3, y - 3, w + 6, 10), c, nl(rect(x - 3, y - 3, w + 6, 3), hi) + nl(rect(x + w * .42, y - 3, w * .16, 10), rb), 1.2) + p(`M${x + w / 2},${y - 3}c-7,-13 -21,-11 -17,-2c3,6 11,5 17,2c6,3 14,4 17,-2c4,-9 -10,-11 -17,2z`, rb, 1.1) + p(ellPath(x + w / 2, y - 4, 3.6, 3), rb, 1);
  s += gift(8, 396, 58, 36, lil, lHi, gold, 1) + gift(20, 366, 40, 26, pHi, '#fff0f5', pLo, 0) + gift(58, 412, 32, 24, '#fff3ea', '#ffffff', sky2, 0);
  /* ---- right: a dressing table with an oval glass ---- */
  s += sh(ellPath(366, 440, 48, 7), .13) + p('M332,366Q326,400 334,436H340Q338,400 344,366ZM396,366Q402,400 394,438H400Q404,400 408,366Z', ivory, 1.2) + cel('M322,348H412V374H402Q392,386 380,376Q367,388 354,376Q342,386 332,374H322Z', ivory, nl(rect(322, 348, 8, 30), '#ffffff') + path('M340,356h24v12h-24zM372,356h28v12h-28z', { fill: 'none', stroke: gold, 'stroke-width': 1.4 }) + sh('M322,370H412V390H322Z', .1), 1.3) + p(dots([[352, 362], [386, 362]], 2), gold, .9);
  s += p(ellPath(368, 286, 38, 50), gold, 1.4) + path(ellPath(368, 286, 35.6, 47.6), { fill: 'none', stroke: gHi, 'stroke-width': 1.6 }) + cel(ellPath(368, 286, 31, 43), grad('glass', [[0, '#d9cdf6'], [.6, '#ffe0ec'], [1, '#fff3e6']]), nl('M340,320L380,236h14L352,330ZM360,334L400,250v16L372,336Z', '#ffffff', { opacity: .6 }) + sh(ellPath(368, 286, 31, 43) + ellPath(371, 290, 30, 42), .15, { 'fill-rule': 'evenodd' }), 1.2) + p('M368,231C356,220 344,226 350,235C356,241 364,238 368,236C372,238 380,241 386,235C392,226 380,220 368,231Z', gold, 1.1) + p(heartD(368, 230, 6), pink, 1) + p('M352,334H384L388,350H348Z', gold, 1.2) + nl('M352,334h6l-4,16h-6z', gHi);
  s += p(rect(318, 344, 98, 7), ivory, 1.2) + nl(rect(318, 344, 98, 2.4), '#ffffff');
  s += cel('M327,344V330Q327,325 332,325H342Q347,325 347,330V344Z', '#f9c3d5', nl(rect(329, 328, 4, 15), '#ffffff', { opacity: .8 }) + nl(rect(327, 335, 20, 10), pink, { opacity: .7 }), 1.1) + p('M334,325v-4h6v4z', gold, .9) + p(starD(337, 316, 6, .5, 5), gHi, 1) + cel('M393,344L390,331H406L403,344Z', lil, nl('M393,344L390,331h4l2,13z', lHi), 1.1) + rose(398, 326, 7, ...tones[0]);
  /* ---- clouds lapping round the terrace, close by ---- */
  s += heap(6, 474, 130, 40, 22, ['#ffffff', '#fff4f8', '#efcfe4']) + heap(396, 478, 140, 42, 23, ['#ffffff', '#fff4f8', '#efcfe4']) + heap(60, 502, 170, 30, 24, ['#ffffff', '#fff7fa', '#f3d8e8']) + heap(338, 504, 170, 32, 25, ['#ffffff', '#fff7fa', '#f3d8e8']);
  const rd = rng(9); let fl = ''; for (let i = 0; i < 11; i++) { const x = 20 + rd() * 360, y = 60 + rd() * 330, z = 3 + rd() * 5; fl += g(i % 3 ? circ(x, y, z, { fill: '#ffffff', opacity: .34, stroke: '#ffffff', 'stroke-width': 1 }) + circ(x - z * .34, y - z * .36, z * .24, { fill: '#ffffff' }) : nl(heartD(x, y, z), '#ff9dbd', { opacity: .75 }) + nl(ellPath(x - z * .4, y - z * .3, z * .22, z * .18), '#ffffff'), { class: 'flt', style: `animation-delay:-${(rd() * 6).toFixed(1)}s` }); }
  return done(s, fl + sparkles(20, 9, [0, 0, 400, 400]));
});

/* ---- shop_scene.js ---- */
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

/* ---- alley_scene.js ---- */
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

/* ---- gift_art.js ---- */
/* ===== gift_art.js — the presents in the shop, the parcels they come in, and what the children draw =====
   Same hand and light as the room they stand in (shop_scene.js). Each picture has a box of its own, in the room's units;
   GIFT_AT says where in the room its upper left corner goes (front: it stands before the customer). */
const GIFT_BOX = { tuanzi: [92, 72], dafu: [98, 80], keke: [100, 76], ahui: [72, 54], xiaoli: [54, 88], buding: [74, 206] };
const GIFT_AT = { tuanzi: { x: 186, y: 353 }, dafu: { x: 184, y: 441 }, keke: { x: 186, y: 702, front: 1 }, ahui: { x: 306, y: 684, front: 1 }, xiaoli: { x: 553, y: 334 }, buding: { x: 548, y: 494 } };
/* the shadow a thing throws on the floor or the wall behind it. Everything here hops, wobbles or lights up by itself, and a
   moving thing is painted apart from the room: a multiplied shadow would have nothing under it. So this one is plain and dark. */
const floorShade = d => path(d, { fill: '#4a2440', opacity: .22 });
function giftArt(id, P, o = {}) {
  const T = SHOP_DAY, K = sceneKit(P, { ink: T.ink, lw: 1.5 }), { ctx, nl, p, l, pen, sh, cel, rect, curve, ellPath, limb } = K, I = T.ink;
  const rr = (x, y, w, h, r) => `M${r1(x + r)},${r1(y)}h${r1(w - 2 * r)}q${r},0 ${r},${r}v${r1(h - 2 * r)}q0,${r} ${-r},${r}h${r1(2 * r - w)}q${-r},0 ${-r},${-r}v${r1(2 * r - h)}q0,${-r} ${r},${-r}Z`;
  const rod = (d, c, w, hi) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': r1(w * .32), 'stroke-linecap': 'round', transform: `translate(${r1(-w * .2)},${r1(-w * .22)})` }) : '');
  const [W, H] = GIFT_BOX[id]; let s = '';

  if (id === 'tuanzi') {   // a cassette recorder, well travelled: scuffed corners, a rabbit sticker, one key that is not the original
    const reel = (x, y) => g(circ(x, y, 5.4, { fill: '#fffaf0', stroke: I, 'stroke-width': 1 }) + path([0, 1, 2].map(i => { const a = i * 2.094; return `M${r1(x + Math.cos(a) * 2)},${r1(y + Math.sin(a) * 2)}L${r1(x + Math.cos(a) * 4.6)},${r1(y + Math.sin(a) * 4.6)}`; }).join(''), { stroke: I, 'stroke-width': 1.5 }) + circ(x, y, 1.7, { fill: T.ink }), { class: 'reel', style: `transform-origin:${x}px ${y}px` });
    s += floorShade(ellPath(49, 69, 43, 3)) + rod('M72,24L87,5', T.ironHi, 1.4) + p(disc(87.4, 4.4, 2.2), T.brass, 1) + rod('M20,25V16Q20,11 25,11H63Q68,11 68,16V25', T.iron, 3.6, T.ironHi);
    s += cel(rr(5, 23, 82, 45, 6), '#8fb0ad', nl(rr(5, 23, 82, 45, 6) + rr(8, 25.4, 79, 45, 5), '#c4d9d3', { 'fill-rule': 'evenodd' }) + nl(rect(5, 23, 82, 10), T.red) + nl(rect(5, 23, 82, 2.4), T.redHi) + l('M5,33.4H87', 1.1, .8) + sh('M66,20H92V72H74Q80,46 66,20Z', .1) + sh(rect(5, 63, 82, 8), .1), 1.6);
    // keys: rewind, stop, play (pressed), forward, and a red one from another machine
    s += [38, 46, 54, 62, 70].map((x, i) => p(rr(x, i === 2 ? 24.4 : 22, 6.6, i === 2 ? 5 : 7.4, 1.2), i === 4 ? T.mustard : '#fffaf0', 1)).join('') + l('M40,26.4h2.6M56.4,26.4l2.4,1.4l-2.4,1.4z', .9, .8);
    s += p(ellPath(23.5, 50, 14, 14), '#5f6f75', 1.4) + path(ellPath(23.5, 50, 12, 12), { fill: 'none', stroke: T.brass, 'stroke-width': 1.6 }) + nl([[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [3.6, 3.6], [-3.6, 3.6], [3.6, -3.6], [-3.6, -3.6], [9, 0], [-9, 0], [0, 9], [0, -9], [6.4, 6.4], [-6.4, 6.4], [6.4, -6.4], [-6.4, -6.4]].map(([x, y]) => disc(23.5 + x, 50 + y, 1.15)).join(''), '#2f3a42') + pen('M13,44q3,-6 9,-7', 1.6, .7, '#b9c8c8');
    s += cel(rr(42, 38, 41, 21, 2.6), '#46525a', nl(rr(45, 40.4, 35, 16, 1.6), T.mustard) + nl(rect(45, 40.4, 35, 5), T.cream) + l('M49,42.8h14', 1, .6) + nl(rr(48, 46, 29, 9, 4.4), '#5a4038') + nl('M44,58L58,38h7L51,58z', '#ffffff', { opacity: .16 }), 1.3) + reel(54.5, 50.4) + reel(70.5, 50.4) + nl('M61,48.6h3.2v3.6h-3.2z', '#8a6a58');
    s += p('M37,64.6l1.2,-2.6M78.6,62.4h-20M78.6,65h-14', 'none', 1) + p(rr(76, 60.8, 5, 4.4, 1.4), T.brass, .9);
    // the rabbit is a sticker, a bit crooked
    s += g(p('M-5,4C-7,0 -5,-3.4 -2.6,-3.6C-4.4,-9 -3,-11 -1.6,-10.6S0,-7 -.2,-4C.6,-4 .8,-4 1.4,-3.8C2,-8.6 3.6,-10.8 4.8,-10S4.8,-5.6 3.4,-3.2C5.8,-2 6.2,1.2 5,4Q0,6.6 -5,4Z', '#ffffff', 1) + nl(disc(-1.8, 1, .8) + disc(2.4, 1, .8), I) + nl(disc(-3.2, 2.6, 1) + disc(3.8, 2.6, 1), '#f2a6b4'), { transform: 'translate(12.6,32.4) rotate(-14) scale(.86)' });
  } else if (id === 'dafu') {   // the children's drawing, stuck to the panelling with tape
    const d = curve([[9, 9, 1], [50, 7.6], [90, 8.4, 1], [91.4, 40], [90.6, 72, 1], [50, 73.6], [8, 72.4, 1], [7.4, 40]]);
    s += floorShade(curve([[12, 13, 1], [92, 12, 1], [94.6, 77, 1], [11, 77.4, 1]])) + cel(d, '#fffdf6', (o.inner || '') + sh('M78,74L92,60V76H76Z', .1), 1.3) + p('M90.6,72L79,73.2Q86,69 90.8,60.4Z', '#efe6d2', 1.1);
    for (const [x, y, a, c] of [[12, 9, -38, '#f3d98a'], [88, 8.6, 34, '#e9b9b0'], [9, 71, 36, '#bfd8d2']]) s += g(cel('M-9,-3.6L-7.6,-2.4L-9,-1L-7.6,.6L-9,2L-7.8,3.6H8L9,2L7.8,.6L9,-1L7.6,-2.4L9,-3.6Z', c, nl('M-9,-3.6h18v1.6h-18z', '#ffffff', { opacity: .5 }), .9), { transform: `translate(${x},${y}) rotate(${a})`, opacity: .92 });
  } else if (id === 'keke') {   // an elm stool: wedged tenons show in the seat, the paw on the apron is a little crooked
    const seat = curve([[7, 20, 1], [13, 9], [30, 6, 1], [84, 6, 1], [92, 9], [95, 20, 1], [92, 24], [84, 26, 1], [16, 26, 1], [9, 24]]);
    const leg = (x0, y0, x1, w, back) => cel(`M${x0 - w},${y0}L${x1 - w * .8},71Q${x1},73.6 ${x1 + w * .8},71L${x0 + w},${y0}Z`, back ? T.woodSh : T.wood, (back ? '' : nl(`M${x0 - w},${y0}L${x1 - w * .8},72h${w * .7}L${x0 - w * .2},${y0}Z`, T.woodHi) + sh(`M${x0 + w * .3},${y0}L${x1 + w * .2},74h${w * 2}L${x0 + w * 2},${y0}Z`, .12)), 1.4);
    s += floorShade(ellPath(54, 71, 45, 5)) + leg(30, 24, 23, 4, 1) + leg(74, 24, 80, 4, 1) + p('M27,54H77V59H26.4Z', T.woodSh, 1.2) + leg(17, 24, 8, 5) + leg(86, 24, 92, 5) + cel('M13,24H89L87,42Q50,37 15,42Z', T.wood, nl('M13,24H89V27H13Z', T.woodSh, { opacity: .5 }) + pen('M19,33q9,-2 17,-2M64,32q10,0 19,3M20,38q8,-2 14,-2', 1, .45), 1.4);
    s += g(g(pawMark(0, 0, 4.4, '#e2b88c'), { transform: 'translate(.9,1.1)' }) + pawMark(0, 0, 4.4, '#5a3423'), { transform: 'translate(50,34.4) rotate(19)' });
    let gr = ''; for (const [x, y, w] of [[22, 11, 26], [16, 15, 34], [58, 10, 22], [56, 17, 30], [20, 20, 22], [50, 22, 34]]) gr += `M${x},${y}q${w / 2},${(x % 3) - 1.4} ${w},0`;
    s += cel(seat, T.woodHi, nl(curve([[8, 17], [14, 9], [30, 7], [80, 7], [70, 10], [30, 11], [14, 15]]), '#d6a67c', { opacity: .9 }) + pen(gr, 1.1, .5, T.woodSh) + pen('M66,13q6,-3 11,0q-5,3 -11,0zM62,13q10,-7 20,0q-9,7 -20,0', .9, .6, T.woodSh) + sh('M70,4H99V28H84Q88,16 70,4Z', .1) + nl('M7,20.6Q9,24 16,26.4H84Q92,25 95,20.6L94,27H8Z', T.wood), 1.6);
    s += [[21, 12.6], [77, 12.6], [20, 19.6], [81, 19.6]].map(([x, y]) => p(ellPath(x, y, 3.6, 1.9), T.wood, .9) + l(`M${x - 2.6},${y - .8}l5.2,1.6`, 1.2, .9, T.creamHi)).join('');
  } else if (id === 'ahui') {   // a basket of wool, needles stuck in it, a few finished tags over the edge
    const ball = (x, y, r, c, hi, a) => g(cel(ellPath(0, 0, r, r), c, path(`M${-r},${-r * .2}Q0,${-r * 1.3} ${r},${-r * .1}M${-r},${r * .3}Q0,${-r * .8} ${r},${r * .4}M${-r * .9},${r * .7}Q0,${-r * .2} ${r * .9},${r * .8}`, { fill: 'none', stroke: hi, 'stroke-width': 1.5 }) + path(`M${-r * .7},${-r * .8}Q${-r * .1},0 ${-r * .5},${r}M${-r * .1},${-r}Q${r * .5},0 ${r * .1},${r}`, { fill: 'none', stroke: darken(c, .28), 'stroke-width': 1.1, opacity: .8 }) + sh(`M${r * .1},${-r * 1.2}Q${r * .7},${r * .2} ${-r * .4},${r * 1.2}H${r * 1.4}V${-r * 1.2}Z`, .12), 1.4), { transform: `translate(${x},${y}) rotate(${a})` });
    const tag = (x, y, a, k) => g(woolTag(k, ctx), { transform: `translate(${x},${y}) rotate(${a}) scale(.62)` });
    s += floorShade(ellPath(38, 50, 30, 3.6)) + rod('M44,22L60,4', T.woodHi, 1.8, '#e8c79c') + p(disc(60.6, 3.4, 2.5), T.red, 1) + rod('M36,20L45,2', T.woodHi, 1.8, '#e8c79c') + p(disc(45.4, 1.9 + 1, 2.5), T.red, 1);
    s += ball(22, 21, 11.5, T.navy, '#7f95bd', 12) + ball(50, 22, 11, T.mustard, '#f3d796', -30) + ball(35.5, 17, 12, T.red, '#dd8a86', 40);
    let wk = ''; for (let v = 28, i = 0; v < 52; v += 6.4, i++) for (let u = 5 + (i % 2) * 5; u < 66; u += 10) wk += `M${u},${v}q2.5,-3.4 5,0`;
    s += cel('M8,26H64L58,48Q36,53.4 14,48Z', T.wicker[0], path(wk, { fill: 'none', stroke: T.wicker[1], 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + nl('M8,26h7l5,24h-6z', '#ecd09c', { opacity: .5 }) + sh('M46,24H70V54H40Q52,40 46,24Z', .12), 1.5) + rod('M7,26.4Q36,29.6 65,26.4', T.wicker[0], 4, T.brassHi);
    s += tag(15, 36, -12, 'yes') + tag(30, 39, 7, 'so') + path('M58,27Q68,34 62,44T70,50', { fill: 'none', stroke: I, 'stroke-width': 3.2, 'stroke-linecap': 'round' }) + path('M58,27Q68,34 62,44T70,50', { fill: 'none', stroke: T.red, 'stroke-width': 1.7, 'stroke-linecap': 'round' });
  } else if (id === 'xiaoli') {   // a hand-sewn booklet on a ribbon, full of slips of paper
    let b = path('M23,2C15,9 15,18 21,26M23,2C31,9 31,18 25,26', { fill: 'none', stroke: I, 'stroke-width': 4 }) + path('M23,2C15,9 15,18 21,26M23,2C31,9 31,18 25,26', { fill: 'none', stroke: T.red, 'stroke-width': 2.2 });
    b += g(floorShade(rect(8, 30, 36, 54)) + p('M39,27l3.4,2V79l-3.4,2z', '#fffaf0', 1.1) + l('M40.4,29v50M41.4,30v48', .7, .5) + p('M40,34h6v5h-6zM40,46h5v4h-5z', T.mustard, .9) + p('M40,57h6.4v5h-6.4z', '#e9b9b0', .9)
      + cel(rr(3, 26, 37, 55, 2.4), T.green, nl(rect(3, 26, 2.6, 55), '#93ad93') + nl(rect(7, 26, 1.6, 55), '#4a6650', { opacity: .7 }) + nl('M40,26h-9l9,9zM40,81h-9l9,-9z', T.brass) + l('M31,26l9,9M31,81l9,-9', 1, .7) + sh('M28,24H44V84H34Q38,54 28,24Z', .1) + pen('M12,31h12M12,77h14', 1, .4, '#93ad93'), 1.6)
      + p(rr(10.6, 38, 22, 24, 1.6), '#fffaf0', 1.1) + path(rr(12.4, 39.8, 18.4, 20.4, 1), { fill: 'none', stroke: T.red, 'stroke-width': .8 }) + p('M16,55C15,49 17,44.6 18.6,44.6S21,48 21.6,50.4C22.2,48 23.4,44.6 25.2,44.6S28,49 27,55Z', '#d9a877', 1.1) + nl('M17.4,53C17,50 17.8,47.4 18.7,47.4S20,49.6 20.2,52ZM23,52C23.2,49.6 24,47.4 24.8,47.4S26.2,50 25.6,53Z', '#f3cdb4') + path('M15,57.4q6.6,2 13.4,0', { fill: 'none', stroke: I, 'stroke-width': 1, 'stroke-linecap': 'round' })
      + rod('M3,30Q-1,44 5,55', '#d9cdb8', .9) + g(cel('M-1.8,0h3.6v15l-1.8,4l-1.8,-4z', T.mustard, nl('M-1.8,0h1.2v15h-1.2z', T.brassHi) + nl('M-1.8,15h3.6l-1.8,4z', '#f1dcc0'), 1), { transform: 'translate(5.6,55) rotate(9)' }), { transform: 'rotate(4 23 26)' });
    s += g(b, { transform: 'translate(4,0)' });
  } else if (id === 'buding') {   // a cat teaser in a brass stand: feathers, a bell and, as if by accident, a pink bow
    s += floorShade(ellPath(26, 201, 21, 4)) + p(ellPath(21, 160, 12, 2.8), T.brassSh, 1.3) + rod('M21,190L45,14', T.woodHi, 3, '#e8c79c') + path('M25.6,156.4L28.6,134.4', { stroke: T.red, 'stroke-width': 3 }) + l('M24.3,156.2l3,.4M26.8,134l3.4,.6', 1.1, .9)
      + cel('M9,160Q21,165 33,160L30,199Q21,203 12,199Z', T.brass, nl('M9,160Q12,162 16,162.8L16,201Q13,200.6 12,199Z', T.brassHi) + sh('M25,158H36V204H22Q29,182 25,158Z', .13) + l('M9.6,167Q21,171.6 32.4,167M11.8,193Q21,197 30.4,193', 1, .6), 1.5);
    const feather = (x, y, a, c, hi, k) => g(cel('M0,0C-7,8 -7,22 0,34C7,22 7,8 0,0Z', c, nl('M0,0C-7,8 -7,22 0,34L0,0Z', hi, { opacity: .7 }) + l('M0,0V32M0,9l-4,5M0,9l4,5M0,16l-4.6,5M0,16l4.6,5M0,23l-3,4M0,23l3,4', .8, .5), 1.2), { transform: `translate(${x},${y}) rotate(${a}) scale(${k})` });
    s += g(path('M45,14Q56,30 47,52T50,82', { fill: 'none', stroke: I, 'stroke-width': 1.5 }) + feather(50, 88, 26, '#7fb0a8', '#b6d6cf', .84) + feather(50, 88, -24, T.mustard, '#f3d796', .84) + feather(50, 88, 1, T.red, '#dd8a86', 1)
      + p('M50,86C44,79 37,80 39,86S46,91 50,87C54,91 61,92 61,86S56,79 50,86Z', '#f2a6b4', 1.2) + p(disc(50, 86.6, 2.4), '#e98a9c', 1) + p(disc(50, 95, 4), T.brass, 1.1) + l('M47,95.6h6M50,96v2', .9, .9) + nl(disc(48.6, 93.6, 1.1), T.brassHi), { class: 'lure', style: 'transform-origin:45px 14px' });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${ctx.defsMarkup()}</defs>${s}</svg>`;
}
/* a knitted square on a loop: heart for liked, dash for no opinion, cross for no. Drawn round (0, 0), about 22 units wide */
const WOOL = { yes: ['#b8434c', '#de8a86'], so: ['#d9a441', '#f3d796'], no: ['#4f6a97', '#9db2d6'] };
function woolTag(kind, ctx) {
  const [c, hi] = WOOL[kind], I = '#4a2e26', d = 'M-10,-9Q0,-10.6 10,-9Q11.2,0 10,9.6Q0,11 -10,9.6Q-11.2,0 -10,-9Z';
  let k = ''; for (let y = -7; y < 9; y += 3.6) for (let x = -8.6; x < 9; x += 3.5) k += `M${r1(x - 1.4)},${r1(y - 1)}L${r1(x)},${r1(y + 1)}L${r1(x + 1.4)},${r1(y - 1)}`;
  const mark = { yes: 'M0,6.4C-6,2.4 -6.6,-.6 -6.2,-2.6C-5.6,-5 -2.2,-5.4 0,-2.2C2.2,-5.4 5.6,-5 6.2,-2.6C6.6,-.6 6,2.4 0,6.4Z', so: 'M-5.6,-1.4h11.2v3.4h-11.2z', no: 'M-5.4,-3.4l2,-2l3.4,3.4l3.4,-3.4l2,2l-3.4,3.4l3.4,3.4l-2,2l-3.4,-3.4l-3.4,3.4l-2,-2l3.4,-3.4z' }[kind];
  return path('M0,-9C-5,-14 -3,-19 0,-19S5,-14 0,-9', { fill: 'none', stroke: I, 'stroke-width': 3 }) + path('M0,-9C-5,-14 -3,-19 0,-19S5,-14 0,-9', { fill: 'none', stroke: hi, 'stroke-width': 1.4 })
    + path(d, { fill: c, stroke: I, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + path(k, { fill: 'none', stroke: hi, 'stroke-width': .9, opacity: .55 }) + path(mark, { fill: '#fffaf0', stroke: I, 'stroke-width': 1, 'stroke-linejoin': 'round' });
}
/* ---------- the children's drawing: whoever was in the shop last, in wax crayon ----------
   v: { species, main (fur), wear }, how: 'green' | 'tail' | 'grin' | 'shoes' | 'me'. Drawn on 240 x 186; colours are the
   nearest of twelve crayons, everything is coloured in with one wobbly zigzag, and the outline goes round twice */
const CRAYONS = { red: '#d9473f', orange: '#ee8a3a', yellow: '#f2c53d', lime: '#8cc152', green: '#3f8f57', sky: '#6db7dc', blue: '#3d62b0', violet: '#8762b8', pink: '#ee8fb0', brown: '#99643c', tan: '#d9ac74', grey: '#9a9aa6', black: '#3a3540' };
function crayonOf(hex) {
  const [h, s, l] = toHsl(hex), C = CRAYONS; if (l > .9 || (l > .8 && s < .35)) return '';
  if (l < .17 || (s < .16 && l < .42)) return s > .3 && h > 200 && h < 260 ? C.blue : C.black; if (s < .16) return C.grey;
  if (h < 14 || h >= 338) return l > .68 ? C.pink : s < .5 && l < .4 ? C.brown : C.red; if (h < 46) return l > .62 ? C.tan : s > .7 && l > .5 ? C.orange : C.brown;
  if (h < 66) return s < .45 ? C.tan : C.yellow; if (h < 100) return C.lime; if (h < 170) return C.green; if (h < 205) return C.sky; if (h < 262) return l > .6 ? C.sky : C.blue; return h < 305 ? C.violet : C.pink;
}
function kidArt(P, v, how) {
  const ctx = makeCtx(P), r = rng({ green: 5, tail: 8, grin: 3, shoes: 14, me: 21 }[how] || 2), w = v.wear || {}, C = CRAYONS, ink = { green: C.black, tail: C.brown, grin: C.black, shoes: C.violet, me: C.black }[how];
  const j = a => (r() - .5) * a, colour = slot => w[slot] ? crayonOf(itemOf(slot, w[slot]).c1 || '#ffffff') : '';
  const stroke = (d, c, k, op = .92) => path(d, { fill: 'none', stroke: c, 'stroke-width': k, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: op });
  const oval = (x, y, a, b, n = 12) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; });
  /* one zigzag across the shape, a little over the edge here and there */
  const fill = (pts, c, a = -.5, gap = 4.6) => { if (!c) return ''; const co = Math.cos(a), si = Math.sin(a), Q = pts.map(([x, y]) => [x * co + y * si, -x * si + y * co]), y0 = Math.min(...Q.map(q => q[1])), y1 = Math.max(...Q.map(q => q[1])), out = []; let k = 0;
    for (let y = y0 + gap * .5; y < y1; y += gap * (.8 + r() * .35), k++) { const X = []; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if (p[1] <= y !== q[1] <= y) X.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }); if (X.length < 2) continue; const m = Math.min(...X) - 1 + j(4), n = Math.max(...X) + 1 + j(4), row = k % 2 ? [[n, y], [m, y + gap * .4]] : [[m, y], [n, y + gap * .4]]; out.push(...row); }
    return stroke('M' + out.map(([x, y]) => `${r1(x * co - y * si)},${r1(x * si + y * co)}`).join('L'), c, gap * .98, .86); };
  const outline = (pts, c = ink, k = 2.5, closed = true) => [0, 1].map(i => stroke(smooth(pts.map(([x, y]) => [x + j(i ? 2.6 : 1.4), y + j(i ? 2.6 : 1.4)]), closed), c, i ? k * .7 : k, i ? .6 : .92)).join('');
  const shape = (pts, c, a, gap) => path(smooth(pts), { fill: '#fffdf6' }) + fill(pts, c, a, gap) + outline(pts);
  const line = (pts, c = ink, k = 2.6) => outline(pts, c, k, false);
  const sp = v.species, fam = FAMILY_EARS[sp], fur = crayonOf(v.main || '#d9a877') || '', me = how === 'me', X = me ? 86 : how === 'tail' ? 104 : 118, H = { x: X, y: 66, r: 31 }; let s = '';
  // the sun in its corner, grass, a flower
  s += fill(oval(222, 14, 24, 23), C.yellow, .4, 5.4) + outline(oval(222, 14, 25, 24), C.orange, 2.4) + [2.35, 2.75, 3.15, 1.95, 1.55].map(a => line([[222 + Math.cos(a) * 32, 14 + Math.sin(a) * 31], [222 + Math.cos(a) * 46, 14 + Math.sin(a) * 45]], C.orange, 2.8)).join('');
  s += stroke('M4,176' + Array.from({ length: 34 }, (_, i) => `L${r1(4 + i * 7)},${r1((i % 2 ? 168 : 180) + j(5))}`).join(''), C.lime, 4.4, .85) + stroke('M6,180' + Array.from({ length: 20 }, (_, i) => `L${r1(10 + i * 12)},${r1((i % 2 ? 173 : 184) + j(4))}`).join(''), C.green, 3, .7);
  { const fx = me ? 22 : 30; s += line([[fx, 172], [fx + 1, 152], [fx, 138]], C.green, 3) + fill(oval(fx, 130, 11, 11), C.pink, .2, 4) + outline(oval(fx, 130, 11.6, 11.4, 9), C.red, 2.2) + fill(oval(fx, 130, 4, 4), C.yellow, 0, 3); }
  // tail (one child ran out of paper and put it next to the sun)
  const tail = (x, y, k) => { const P1 = { dog: () => shape([[x, y], [x + 16 * k, y - 12], [x + 34 * k, y - 34], [x + 44 * k, y - 26], [x + 38 * k, y - 4], [x + 20 * k, y + 8]], fur, .6), feline: () => line([[x, y], [x + 22 * k, y - 2], [x + 30 * k, y - 22], [x + 24 * k, y - 40]], fur || ink, 7) + (sp === 'tiger' ? [[14, -3], [27, -10], [29, -24]].map(([a, b]) => line([[x + (a - 4) * k, y + b - 4], [x + (a + 4) * k, y + b + 4]], C.black, 2.4)).join('') : ''), round: () => shape(oval(x + 8 * k, y, 9, 9, 8), sp === 'bunny' ? '' : fur, .3, 4) }; return P1[fam === 'dog' ? 'dog' : fam === 'feline' ? 'feline' : 'round'](); };
  if (how === 'tail') s += tail(166, 62, 1); else s += tail(X + 18, 136, 1);
  if (w.back) { const c = colour('back') || C.sky, wing = /angel|devil|fairy/.test(w.back.id); if (wing) for (const k of [-1, 1]) s += shape([[X + k * 12, 104], [X + k * 34, 84], [X + k * 50, 92], [X + k * 42, 114], [X + k * 18, 124]], c, .5 * k); else if (w.back.id === 'guitar') s += shape(oval(X - 30, 128, 14, 17, 10), C.brown, .3) + line([[X - 22, 114], [X + 2, 84], [X + 30, 66]], C.brown, 6); else if (w.back.id === 'cape') s += shape([[X - 16, 98], [X + 16, 98], [X + 42, 156], [X, 164], [X - 42, 156]], c, .3, 5.4); else s += shape([[X - 24, 102], [X + 24, 102], [X + 28, 132], [X - 28, 132]], c, .2); }
  // legs, trousers or a skirt
  const skirt = w.dress && w.dress.id !== 'boiler' || w.bottom && /pleated|aline|tutu|denimskirt|maxipleat/.test(w.bottom.id), long = w.dress ? !/lolita|magical|pinafore|sailordress|sundress/.test(w.dress.id) : w.bottom && /maxipleat/.test(w.bottom.id), low = how === 'green' ? C.lime : w.dress ? colour('dress') : colour('bottom');
  for (const k of [-1, 1]) s += line([[X + k * 11, 138], [X + k * 13, 168]], fur || ink, 6);
  if (skirt) s += shape([[X - 15, 122], [X + 15, 122], [X + (long ? 30 : 34), long ? 162 : 148], [X, long ? 166 : 152], [X - (long ? 30 : 34), long ? 162 : 148]], low, .9, 5.2);
  else if (w.bottom || w.dress) { const sh2 = w.bottom && /short|bermuda/.test(w.bottom.id); for (const k of [-1, 1]) s += shape([[X + k * 1, 126], [X + k * 19, 126], [X + k * 21, sh2 ? 146 : 164], [X + k * 5, sh2 ? 147 : 165]], low, .1 + k * .1, 5); }
  if (how !== 'shoes') for (const k of [-1, 1]) s += shape([[X + k * 5, 164], [X + k * 16, 162], [X + k * 29, 169], [X + k * 24, 175], [X + k * 6, 174]], colour('shoes') || C.brown, .1, 4);
  else for (const k of [-1, 1]) s += line([[X + k * 13, 166], [X + k * 24, 170]], fur || ink, 3) + line([[X + k * 13, 167], [X + k * 21, 175]], fur || ink, 3);
  // arms straight out, five sticks for fingers
  const over = colour('outer') || (w.outer ? '' : null), up = over !== null ? over : w.dress ? colour('dress') : colour('top'), AY = how === 'grin' ? -20 : 4;
  for (const k of [-1, 1]) { const hx = X + k * 50, hy = 112 + (k < 0 && how === 'tail' ? 10 : AY); s += line([[X + k * 14, 106], [X + k * 32, 107 + AY * .5], [hx, hy]], up || ink, 7) + [-.9, -.3, .3, .9].map(a => line([[hx, hy], [hx + k * Math.cos(a) * 10, hy + Math.sin(a) * 9]], fur || ink, 2.4)).join(''); }
  s += shape([[X - 15, 94], [X + 15, 94], [X + 21, 128], [X, 131], [X - 21, 128]], up, -.7) + (over !== null ? line([[X, 96], [X + 1, 130]]) + stroke(disc(X + 5, 108, 1.3) + disc(X + 5, 119, 1.3), ink, 2) : /breton|sailor/.test((w.top || {}).id) && !w.dress ? [104, 113, 122].map(y => line([[X - 17, y], [X + 17, y + 1]], C.blue, 3)).join('') : '');
  // head and ears
  const ear = k => ({ dog: [[H.x + k * 27, H.y - 14], [H.x + k * 31, H.y - 48], [H.x + k * 7, H.y - 29]], feline: sp === 'tiger' ? oval(H.x + k * 24, H.y - 27, 11, 11, 8) : [[H.x + k * 28, H.y - 13], [H.x + k * 27, H.y - 44], [H.x + k * 6, H.y - 29]], long: oval(H.x + k * 13, H.y - 46, 8, 23, 9), side: oval(H.x + k * 37, H.y - 16, 13, 7, 8), round: oval(H.x + k * 25, H.y - 25, 11.5, 11.5, 8) })[fam];
  if (sp === 'deer') for (const k of [-1, 1]) s += line([[H.x + k * 11, H.y - 28], [H.x + k * 17, H.y - 46], [H.x + k * 15, H.y - 60]], C.brown, 3.4) + line([[H.x + k * 17, H.y - 46], [H.x + k * 28, H.y - 55]], C.brown, 3.2);
  for (const k of [-1, 1]) s += shape(ear(k), sp === 'bunny' ? '' : fur, .5 * k, 4.2) + (fam === 'long' ? fill(oval(H.x + k * 13, H.y - 45, 3.4, 15, 7), C.pink, 1.4, 3.4) : '');
  s += shape(oval(H.x, H.y, H.r + 4, H.r, 14), sp === 'bunny' ? '' : fur, -.45, 5);
  if (sp === 'tiger') s += [[-9, -28, -8, -17], [0, -30, 0, -17], [9, -28, 8, -17], [-34, -2, -23, 0], [34, -2, 23, 0]].map(([a, b, c, d]) => line([[H.x + a, H.y + b], [H.x + c, H.y + d]], C.black, 3)).join('');
  if (sp === 'deer') s += [[-10, -20], [0, -24], [10, -20]].map(([a, b]) => stroke(disc(H.x + a, H.y + b, 1), '#fffdf6', 3)).join('');
  // the face
  s += path(smooth(oval(H.x, H.y + 13, 15, 11, 10)), { fill: '#fffdf6', opacity: .9 }) + stroke(disc(H.x, H.y + 5.5, 1.8), ink, 3.6);
  if (how === 'grin') { const m = [[H.x - 20, H.y + 9], [H.x, H.y + 13], [H.x + 20, H.y + 9], [H.x + 12, H.y + 24], [H.x, H.y + 28], [H.x - 12, H.y + 24]]; s += shape(m, '', 0) + outline(m, C.red, 3) + [-12, -6, 0, 6, 12].map(a => line([[H.x + a, H.y + 12], [H.x + a, H.y + 25]], ink, 1.4)).join(''); }
  else s += line([[H.x - 11, H.y + 11], [H.x, H.y + 19], [H.x + 11, H.y + 11]], C.red, 3);
  const shades = w.glasses && !/round|horn|browline|monocle/.test(w.glasses.id), gc = shades ? colour('glasses') || C.black : ink;
  for (const k of [-1, 1]) s += (shades ? '' : stroke(disc(H.x + k * 14, H.y - 5, 1.7), ink, 4.6)) + (w.glasses ? (shades ? shape(oval(H.x + k * 14, H.y - 5, 9.5, 8, 8), /heart/.test(w.glasses.id) ? C.pink : /star/.test(w.glasses.id) ? C.yellow : C.black, .4, 4) : outline(oval(H.x + k * 14, H.y - 5, 9.5, 9, 9), gc, 2.2)) : '') + fill(oval(H.x + k * 25, H.y + 7, 5, 4, 7), C.pink, 0, 3);
  if (w.glasses) s += line([[H.x - 5, H.y - 6], [H.x + 5, H.y - 6]], gc, 2.4);
  // what they wear on the head and round the neck
  const hat = w.hat && w.hat.id, hc = colour('hat'), hy = H.y - 27, bow = (x, y, k, c) => shape([[x, y], [x - 17 * k, y - 11 * k], [x - 18 * k, y + 11 * k]], c, .4, 4.4) + shape([[x, y], [x + 17 * k, y - 11 * k], [x + 18 * k, y + 11 * k]], c, -.4, 4.4) + shape(oval(x, y, 4 * k, 4.6 * k, 7), c, 0, 3);
  if (hat) s += hat === 'bigbow' ? bow(H.x, hy - 6, 1.15, hc || C.pink) : hat === 'crown' ? shape([[H.x - 17, hy + 2], [H.x - 19, hy - 17], [H.x - 8, hy - 8], [H.x, hy - 21], [H.x + 8, hy - 8], [H.x + 19, hy - 17], [H.x + 17, hy + 2]], C.yellow, .3) : hat === 'halo' ? outline(oval(H.x, hy - 20, 22, 7), C.yellow, 4) : hat === 'horns' ? [-1, 1].map(k => shape([[H.x + k * 8, hy], [H.x + k * 17, hy + 3], [H.x + k * 20, hy - 18]], C.red, .4)).join('') : hat === 'flowercrown' ? [-24, -12, 0, 12, 24].map((a, i) => shape(oval(H.x + a, hy + Math.abs(a) * .2, 6.6, 6.6, 7), [C.pink, C.yellow, C.red, C.sky, C.pink][i], .3, 3.6)).join('') : hat === 'witch' ? shape([[H.x - 20, hy + 1], [H.x + 4, hy - 44], [H.x + 20, hy + 1]], hc || C.violet, .3) + line([[H.x - 38, hy + 4], [H.x, hy + 1], [H.x + 38, hy + 4]], hc || C.violet, 6) : /sunhat|boater|fedora|tophat/.test(hat) ? shape([[H.x - 17, hy + 1], [H.x - 15, hy - (hat === 'tophat' ? 30 : 17)], [H.x + 15, hy - (hat === 'tophat' ? 30 : 17)], [H.x + 17, hy + 1]], hc || C.tan, .3) + line([[H.x - (hat === 'sunhat' ? 44 : 30), hy + 4], [H.x, hy + 1], [H.x + (hat === 'sunhat' ? 44 : 30), hy + 4]], hc || C.tan, 6) : hat === 'hairpin' ? line([[H.x + 8, hy - 2], [H.x + 26, hy - 12]], C.yellow, 4) + stroke(disc(H.x + 27, hy - 12, 2), C.red, 6) : shape([[H.x - 27, hy + 8], [H.x - 20, hy - 10], [H.x, hy - 16], [H.x + 20, hy - 10], [H.x + 27, hy + 8], [H.x, hy + 3]], hc, .3);
  const nk = w.neck && w.neck.id, nc = colour('neck') || C.red; if (nk) s += /ribbon|bowtie/.test(nk) ? bow(X, 98, .6, nc) : nk === 'tie' ? shape([[X - 4, 97], [X + 4, 97], [X + 6, 120], [X, 126], [X - 6, 120]], nc, .2, 3.6) : /scarf|neckerchief/.test(nk) ? line([[X - 17, 95], [X, 100], [X + 17, 95]], nc, 8) + line([[X + 9, 99], [X + 11, 118]], nc, 7) : outline(oval(X, 100, 11, 9, 9), nk === 'pearls' ? C.grey : C.yellow, 2.6);
  // in the hand
  const held = w.held && w.held.id, hx = X + 50, hy2 = 112 + AY; if (held) s += held === 'balloon' ? line([[hx + 6, hy2], [hx + 12, 80], [hx + 8, 60]], ink, 2) + shape(oval(hx + 8, 44, 15, 17, 10), C.red, .4) : held === 'bouquet' ? line([[hx + 5, hy2 + 8], [hx + 7, hy2 - 10]], C.green, 3.4) + [[0, -16], [12, -14], [6, -24]].map(([a, b], i) => shape(oval(hx + a, hy2 + b, 6.4, 6.4, 7), [C.pink, C.yellow, C.red][i], .3, 3.4)).join('') : held === 'wand' ? line([[hx + 2, hy2 + 6], [hx + 14, hy2 - 22]], C.yellow, 3.4) + path(starD(hx + 16, hy2 - 28, 10), { fill: C.yellow, stroke: C.orange, 'stroke-width': 2 }) : /umbrella|racket|lantern|fan/.test(held) ? line([[hx + 4, hy2 + 14], [hx + 6, hy2 - 14]], C.brown, 3.4) + shape(oval(hx + 6, hy2 - 24, 13, 12, 9), colour('held') || C.sky, .4) : shape([[hx - 2, hy2 - 8], [hx + 18, hy2 - 9], [hx + 19, hy2 + 13], [hx - 1, hy2 + 14]], colour('held') || C.brown, .3);
  // the artist, larger than life
  if (me) { const Y = 74, A = 186; s += line([[A - 9, 150], [A - 10, 176]], C.pink, 7) + line([[A + 9, 150], [A + 10, 176]], C.pink, 7) + line([[A - 14, 112], [A - 34, 104], [A - 44, 88]], C.pink, 7) + line([[A + 14, 112], [A + 32, 100], [A + 40, 80]], C.pink, 7) + shape([[A - 14, 100], [A + 14, 100], [A + 34, 156], [A, 160], [A - 34, 156]], C.red, .5, 5.4) + [-1, 1].map(k => shape(oval(A + k * 26, Y - 32, 12, 12, 8), C.tan, .3)).join('') + shape(oval(A, Y, 40, 35, 14), C.tan, -.4, 5.4) + [-1, 1].map(k => stroke(disc(A + k * 14, Y - 5, 2), ink, 5) + fill(oval(A + k * 27, Y + 8, 6, 5, 7), C.pink, 0, 3.4)).join('') + line([[A - 18, Y + 9], [A, Y + 22], [A + 18, Y + 9]], C.red, 3.4) + bow(A, Y - 40, .9, C.yellow); }
  ctx.def('wax', `<filter id="__ID__" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -3.4 0 0 2.5" result="g"/><feComposite in="SourceGraphic" in2="g" operator="in"/></filter>`);
  return `<defs>${ctx.defsMarkup()}</defs>` + g(s, { filter: ctx.url('wax') });
}
const FAMILY_EARS = { fox: 'dog', wolf: 'dog', cat: 'feline', tiger: 'feline', bunny: 'long', deer: 'side', bear: 'round' };
/* the sheet on the wall (or, larger, in your hands) with the drawing on it */
const kidSheet = (P, v, how) => giftArt('dafu', P, { inner: g(kidArt(P + 'k', v, how), { transform: 'translate(9.6,10) scale(.335)' }) });
/* ---------- parcels: wrapped by whoever sent them, so the shape gives most of them away ---------- */
const PARCEL_BOX = { ahui: [96, 74], buding: [56, 168], keke: [112, 92], tuanzi: [84, 76], xiaoli: [84, 70], dafu: [128, 50] };
function parcelArt(id, P) {
  const T = SHOP_DAY, K = sceneKit(P, { ink: T.ink, lw: 1.5 }), { ctx, nl, p, l, pen, sh, cel, rect, curve, ellPath } = K, I = T.ink, [W, H] = PARCEL_BOX[id], kraft = '#c99c68', kHi = '#e3be8d', kLo = '#a87b4c';
  const rod = (d, c, w, hi) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': r1(w * .34), 'stroke-linecap': 'round', transform: 'translate(-.4,-.5)' }) : '');
  const bow = (x, y, k, c, hi) => p(`M${x},${y}c${-11 * k},${-13 * k} ${-24 * k},${-8 * k} ${-18 * k},0c${3 * k},${5 * k} ${11 * k},${4 * k} ${18 * k},0c${11 * k},${-13 * k} ${24 * k},${-8 * k} ${18 * k},0c${-3 * k},${5 * k} ${-11 * k},${4 * k} ${-18 * k},0z`, c, 1.3) + nl(`M${x - 15 * k},${y - 4 * k}q${6 * k},${-5 * k} ${12 * k},${1 * k}q${-7 * k},${-1 * k} ${-12 * k},${-1 * k}zM${x + 4 * k},${y - 3 * k}q${6 * k},${-6 * k} ${11 * k},${-1 * k}q${-5 * k},0 ${-11 * k},${1 * k}z`, hi) + p(ellPath(x, y - k, 3.2 * k, 3.4 * k), hi, 1.1);
  let s = '';
  if (id === 'ahui') {   // soft, tied up with the end of a ball of wool
    const d = curve([[8, 58], [5, 38], [16, 20], [34, 17], [48, 13], [66, 16], [84, 22], [91, 42], [88, 60], [70, 69], [44, 70], [20, 68]]);
    s += floorShade(ellPath(52, 69, 43, 4)) + cel(d, kraft, nl(curve([[8, 52], [9, 36], [20, 23], [40, 19], [30, 30], [17, 40]]), kHi, { opacity: .9 }) + sh(curve([[60, 10], [74, 40], [58, 74], [98, 74], [98, 10]]), .12) + pen('M46,42Q30,30 20,27M46,42Q34,48 16,60M50,42Q66,30 78,28M50,43Q64,52 80,62M44,50Q40,60 42,68M56,50q6,10 8,17', 1.3, .55, '#8a6038') + pen('M26,36q8,4 14,5M70,36q-8,5 -14,5', 1, .5, kHi), 1.6);
    s += rod('M6,46Q26,40 48,42T91,40M44,14Q42,30 48,42T50,70', T.red, 3, '#dd8a86') + rod('M48,42Q36,50 38,60M48,42Q60,50 64,58', T.red, 2.4, '#dd8a86') + bow(48, 41, .95, T.red, '#dd8a86');
  } else if (id === 'buding') {   // an office carton, taped by somebody in a hurry
    s += floorShade(ellPath(32, 164, 22, 4)) + g(p('M12,4H42V160H12Z', kraft, 1.6) + cel('M6,8H36V164H6Z', kraft, nl(rect(6, 8, 7, 156), kHi, { opacity: .85 }) + sh(rect(27, 8, 12, 158), .1) + nl(rect(6, 44, 30, 10) + rect(6, 118, 30, 10), '#e9dcc0', { opacity: .95 }) + l('M6,44h30M6,54h30M6,118h30M6,128h30', .9, .45) + pen('M10,70v30M31,74v20', 1, .4, kLo), 1.6) + p('M6,8L12,4H42L36,8Z', kHi, 1.3) + p('M36,8L42,4V160L36,164Z', kLo, 1.3) + nl('M36,44l6,-4v10l-6,4zM36,118l6,-4v10l-6,4z', '#d8c8a6')
      + g(cel('M-9,-9H9V9H-9Z', '#f3d98a', nl('M-9,-9H9V-6H-9Z', '#e4c05e') + path('M-5,-1L5,-1.6M-5,2.4L3,2', { stroke: '#7a5442', 'stroke-width': 1.1, 'stroke-linecap': 'round' }), 1.1), { transform: 'translate(21,84) rotate(-7)' }) + pawMark(21, 146, 4, '#8a6038'), { transform: 'rotate(4 28 164)' });
  } else if (id === 'keke') {   // nobody can wrap a stool
    const leg = (x0, x1) => cel(`M${x0 - 7},36L${x1 - 6},82H${x1 + 6}L${x0 + 7},36Z`, kraft, nl(`M${x0 - 7},36L${x1 - 6},82h4L${x0 - 3},36Z`, kHi) + sh(`M${x0 + 2},36L${x1 + 1},84h9V36Z`, .12) + pen(`M${x0 - 5},52l9,4M${x0 - 4},66l8,-3`, 1, .5, '#8a6038'), 1.4) + p(`M${x1 - 4},82h8l1,5q-5,2 -10,0z`, T.wood, 1.2);
    s += floorShade(ellPath(58, 87, 48, 4)) + leg(34, 28) + leg(82, 88) + leg(20, 12) + leg(94, 102) + cel(curve([[6, 26, 1], [14, 12], [36, 7], [76, 8], [98, 11], [107, 26, 1], [104, 40], [84, 45], [28, 45], [9, 40]]), kraft, nl(curve([[8, 24], [15, 13], [36, 9], [70, 10], [50, 16], [22, 20]]), kHi) + sh(curve([[78, 4], [90, 24], [82, 48], [112, 48], [112, 4]]), .12) + pen('M54,26Q36,20 20,18M54,28Q34,34 14,36M60,26Q76,18 94,18M60,28Q80,34 100,36M50,32L46,44M64,32l5,12', 1.3, .55, '#8a6038'), 1.6);
    s += rod('M7,30Q56,24 106,30M56,7Q54,26 57,45', '#e9dcc0', 2, '#fffaf0') + bow(56, 26, .62, '#e9dcc0', '#fffaf0');
  } else if (id === 'tuanzi') {   // a small box that was not sure one ribbon would do
    s += floorShade(ellPath(44, 72, 36, 4)) + cel('M8,32H78V70H8Z', '#fbeef0', nl([[16, 42], [30, 56], [18, 62], [46, 44], [60, 60], [70, 44], [44, 64], [72, 64]].map(([x, y]) => starD(x, y, 3.4, .45)).join(''), '#f0b7c1') + nl(rect(8, 32, 8, 40), '#ffffff', { opacity: .8 }) + sh('M58,30H82V74H50Q64,54 58,30Z', .1), 1.6) + cel('M4,22H82V34H4Z', '#f6d3d9', nl('M4,22H82V25H4Z', '#fdeaee') + sh(rect(62, 20, 22, 16), .1) + sh(rect(4, 31, 80, 4), .08), 1.5);
    s += p('M25,22h7V70h-7z', '#8fb0ad', 1.1) + p('M54,22h7V70h-7z', T.mustard, 1.1) + nl('M25,22h2.4V70h-2.4z', '#c4d9d3') + nl('M54,22h2.4V70h-2.4z', T.brassHi) + bow(29, 21, .78, '#8fb0ad', '#c4d9d3') + bow(58, 20, .7, T.mustard, T.brassHi) + bow(43, 17, .92, '#e98a9c', '#f7c1cb');
  } else if (id === 'xiaoli') {   // a book in yesterday's paper, with a library pencil under the string
    const d = 'M8,18L70,8L78,58L15,68Z'; let tx = ''; for (let i = 0; i < 7; i++) for (const [a, b] of [[.06, .44], [.52, .94]]) { const t = .1 + i * .125, P2 = (u, v) => `${r1(8 + 62 * u + 7.4 * v)},${r1(18 - 10 * u + 50 * v)}`; if (a > .5 && i > 1 && i < 5) continue; tx += `M${P2(a, t)}L${P2(b - (i % 3) * .05, t)}`; }
    s += floorShade(ellPath(48, 67, 34, 3.4)) + p('M70,8l6,2.6l8,50l-6,-2.6z', '#cfc4b4', 1.2) + p('M15,68L78,58l6,2.6L22,70z', '#b9ad9d', 1.2) + cel(d, '#efe7d8', nl('M8,18L70,8l.6,4L8.6,22z', '#fffdf6') + path(tx, { stroke: '#8d8494', 'stroke-width': 1.5, opacity: .75 }) + p('M44.6,24.4l18,-2.9l2.3,14.8l-18,2.9z', '#bdb4c0', .8) + nl('M46.4,35.4l5,-6l4,3.6l3.4,-5.4l5,6.4l.3,2.2l-17.4,2.8z', '#8d8494') + sh('M58,4L84,4V64L62,64Z', .1), 1.6);
    s += rod('M10.6,45Q42,36 74.6,33M37,13.4Q42,38 46,63', '#e9dcc0', 1.7, '#fffaf0') + bow(41.6, 38, .5, '#e9dcc0', '#fffaf0') + g(p('M-14,-2h24v4h-24z', T.mustard, 1) + nl('M-14,-2h24v1.3h-24z', T.brassHi) + p('M10,-2l6,2l-6,2z', '#f1dcc0', 1) + p('M-18,-2h4v4h-4z', '#e98a9c', 1), { transform: 'translate(43,52) rotate(-9)' });
  } else {   // a rolled-up sheet; the stickers ran out before the children did
    const sticker = (x, y, d, c, k = 1) => g(path(d, { fill: '#ffffff', stroke: '#ffffff', 'stroke-width': 3.4, 'stroke-linejoin': 'round' }) + path(d, { fill: c, stroke: I, 'stroke-width': .9, 'stroke-linejoin': 'round' }), { transform: `translate(${x},${y}) scale(${k}) rotate(${(x * 7) % 40 - 20})` });
    s += floorShade(ellPath(66, 45, 56, 4)) + cel('M12,12H112V42H12Q4,27 12,12Z', '#8fb7c9', nl(rect(4, 12, 110, 5), '#c6dde6') + sh(rect(4, 34, 110, 10), .13) + nl('M26,12h7l-8,30h-7zM52,12h7l-8,30h-7zM78,12h7l-8,30h-7zM104,12h7l-8,30h-7z', '#a9cad8', { opacity: .8 }), 1.6) + p(ellPath(112, 27, 8, 15), '#e9f1f3', 1.5) + path(ellPath(112.6, 27, 4.6, 9.6), { fill: '#7b6a78', stroke: I, 'stroke-width': 1.1 }) + path('M112,20q3.4,4 .6,9t1.4,8', { fill: 'none', stroke: '#fffdf6', 'stroke-width': 1.6 });
    s += sticker(24, 25, starD(0, 0, 8, .5), T.mustard) + sticker(44, 31, 'M0,7C-7,2 -7,-3 -5,-5C-3,-7 -1,-5 0,-3C1,-5 3,-7 5,-5C7,-3 7,2 0,7Z', '#e98a9c') + sticker(62, 22, disc(0, 0, 7), '#f3d98a') + path('M59.6,20.6v1.6M64.4,20.6v1.6M58.8,24.6q3.2,3 6.4,0', { fill: 'none', stroke: I, 'stroke-width': 1.2, 'stroke-linecap': 'round' }) + sticker(82, 30, 'M-7,2Q-6,-7 0,-7T7,2L4,5L0,3L-4,5Z', '#8cc152', .9) + sticker(97, 20, starD(0, 0, 6.4, .5), '#e07a5a') + sticker(74, 17, 'M0,5C-5,1 -5,-2 -3.4,-3.6C-2,-5 -.6,-3.6 0,-2C.6,-3.6 2,-5 3.4,-3.6C5,-2 5,1 0,5Z', T.red, .9);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${ctx.defsMarkup()}</defs>${s}</svg>`;
}

/* ---- ware_boxes.js ---- */
/* generated by tools/ware_boxes.py — do not edit: [x, y, width, height] of every garment on its own */
const WARE_BOX = {
  'top:tee': [106,230,188,225], 'top:ocbd': [96,230,208,249], 'top:flannel': [95,230,210,257], 'top:chambray': [103,230,194,247], 'top:henley': [96,230,208,245], 'top:polo': [111,230,178,241],
  'top:cricket': [95,230,210,252], 'top:turtle': [95,230,210,248], 'top:hoodie': [94,230,212,259], 'top:sailor': [108,230,184,231], 'top:blouse': [109,230,182,245], 'top:cami': [142,230,116,235],
  'top:raglan': [97,230,206,244], 'top:aloha': [107,230,186,241], 'top:breton': [96,230,208,242], 'top:fisherman': [93,230,214,253], 'top:sweat': [94,230,212,253], 'outer:blazer': [94,230,212,246],
  'outer:tweed': [94,230,212,253], 'outer:varsity': [93,230,214,249], 'outer:chore': [92,230,216,271], 'outer:denimjk': [93,230,214,245], 'outer:a2': [93,230,214,248], 'outer:trench': [92,230,217,379],
  'outer:cardigan': [94,230,212,255], 'outer:vest': [142,230,116,248], 'outer:waistcoat': [142,230,116,250], 'outer:duffle': [91,230,218,327], 'outer:tang': [92,230,216,259], 'outer:puffer': [89,230,222,261],
  'outer:capelet': [94,230,212,178], 'outer:waxed': [92,230,216,273], 'outer:harrington': [93,230,214,247], 'outer:peacoat': [92,230,216,298], 'outer:coach': [92,230,216,259], 'dress:ballgown': [60,230,281,477],
  'dress:lolita': [93,230,215,366], 'dress:slip': [131,230,137,463], 'dress:pinafore': [117,230,165,328], 'dress:qipao': [118,230,164,397], 'dress:magical': [89,230,223,324], 'dress:boiler': [93,230,214,430],
  'dress:shirtdress': [102,230,196,340], 'dress:teadress': [103,230,195,383], 'dress:sundress': [108,230,185,333], 'dress:sweaterdress': [95,230,210,341], 'dress:sailordress': [108,230,184,322], 'bottom:pleated': [119,360,161,180],
  'bottom:aline': [120,360,159,216], 'bottom:tutu': [96,360,209,175], 'bottom:denimshorts': [137,360,126,157], 'bottom:chinos': [139,360,122,278], 'bottom:jeans': [138,360,123,282], 'bottom:overalls': [142,230,116,428],
  'bottom:trousers': [146,360,108,317], 'bottom:cord': [141,360,118,309], 'bottom:bermuda': [139,360,122,206], 'bottom:wide': [122,360,156,321], 'bottom:cargo': [140,360,120,309], 'bottom:denimskirt': [132,360,136,170],
  'bottom:maxipleat': [107,360,185,299], 'bottom:cargoshorts': [138,360,124,198], 'bottom:shortalls': [137,230,126,292], 'shoes:maryjane': [138,651,124,65], 'shoes:canvas': [138,622,124,94], 'shoes:loafer': [138,647,124,69],
  'shoes:mocboot': [137,613,126,103], 'shoes:brogue': [138,646,124,70], 'shoes:chelsea': [138,609,124,107], 'shoes:heels': [142,658,116,62], 'shoes:sneaker': [137,641,126,75], 'shoes:ballet': [140,660,120,57],
  'shoes:embroidered': [138,652,124,64], 'shoes:boat': [138,645,124,71], 'socks:ankle': [139,632,122,86], 'socks:crew': [139,606,122,112], 'socks:argyle': [139,604,122,114], 'socks:tube': [139,560,122,158],
  'socks:knee': [139,558,122,160], 'socks:thigh': [139,504,122,214], 'socks:tights': [139,435,122,283], 'socks:loose': [139,594,122,124], 'hat:beret': [101,78,204,104], 'hat:cap': [116,101,169,85],
  'hat:newsboy': [114,94,172,89], 'hat:railroad': [119,92,162,89], 'hat:beanie': [101,90,198,101], 'hat:fedora': [90,95,221,77], 'hat:boater': [95,109,210,60], 'hat:sunhat': [72,102,261,78],
  'hat:witch': [85,39,230,135], 'hat:bandana': [112,112,195,79], 'hat:crown': [142,66,117,76], 'hat:flowercrown': [106,109,186,68], 'hat:bigbow': [180,101,110,71], 'hat:halo': [138,64,125,44],
  'hat:horns': [147,83,106,66], 'hat:hairpin': [216,110,77,86], 'hat:tophat': [185,67,100,79], 'glasses:round': [100,189,200,66], 'glasses:horn': [100,194,200,55], 'glasses:browline': [100,193,200,58],
  'glasses:aviator': [100,196,200,56], 'glasses:sunnies': [99,195,202,54], 'glasses:heart': [100,198,200,58], 'glasses:star': [100,185,200,68], 'glasses:monocle': [214,191,61,135], 'neck:ribbon': [170,293,60,45],
  'neck:tie': [180,292,37,129], 'neck:bowtie': [171,289,58,32], 'neck:scarf': [159,275,83,157], 'neck:pearls': [173,290,54,55], 'neck:bell': [174,285,52,47], 'neck:neckerchief': [165,279,70,80],
  'neck:pendant': [175,286,50,59], 'acc:suspenders': [151,294,98,132], 'acc:belt': [150,406,100,24], 'acc:watch': [97,424,39,26], 'acc:crossbody': [117,292,135,199], 'acc:pins': [155,336,41,47],
  'held:icecream': [190,305,45,121], 'held:boba': [188,312,42,115], 'held:coffee': [188,308,42,119], 'held:camera': [129,360,76,60], 'held:balloon': [280,93,73,396], 'held:bouquet': [153,358,94,136],
  'held:wand': [183,292,69,138], 'held:briefcase': [240,467,89,77], 'held:books': [251,464,65,68], 'held:racket': [267,449,59,135], 'held:umbrella': [250,448,55,250], 'held:fan': [179,299,66,156],
  'held:lantern': [248,461,73,129], 'held:handbag': [253,469,63,74], 'back:angel': [19,217,362,190], 'back:devil': [11,212,378,179], 'back:fairy': [19,193,362,239], 'back:rucksack': [109,273,182,186],
  'back:guitar': [65,271,258,251], 'back:cape': [87,280,226,400], 'back:backbow': [65,339,270,246], 'face:freckles': [128,248,144,19], 'face:bandaid': [244,249,37,27], 'face:starsticker': [117,241,35,34],
  'face:heartsticker': [251,244,33,31], 'face:mustache': [155,245,90,24], 'face:mole': [260,249,8,8], 'face:glitter': [111,179,178,56],
};

/* ---- wares.js ---- */
/* ===== wares.js — the clothes as goods: on a hanger, on a shelf, on a peg =====
   Every piece is the game's own drawing without an animal in it (renderCharacter with ghost). WARE_BOX, measured by
   tools/ware_boxes.py, says how much room each one takes, so nothing is cropped and everything stands on the shelf. */
const WARE_BODY = 'boy';
const HUNG = new Set(['top', 'outer', 'dress', 'bottom']);
const BIBS = new Set(['overalls', 'shortalls']);   // trousers with a bib hang by their straps, not from clips
const WARE_FIT = { 'held:balloon': [282, 93, 72, 118] };   // only a little of the balloon's long string
const wareBox = (slot, id) => {
  const b = WARE_FIT[slot + ':' + id] || WARE_BOX[slot + ':' + id] || [92, 230, 216, 262];
  return slot === 'face' ? [b[0] - 12, b[1] - 24, b[2] + 24, b[3] + 34] : b;   // stickers come on a little card
};
/* jackets that hang open show their lining down to this height */
const LINING = { blazer: 446, tweed: 470, chore: 486, denimjk: 462, varsity: 466, cardigan: 470, waistcoat: 440, waxed: 500 };
function hangerArt(slot, id) {
  const wood = '#b98a5e', ink = '#7a5442', wire = '#c99a3f';
  const hook = (x, y) => { const d = `M${x},${y}v-12Q${x},${y - 20} ${x + 6},${y - 22}Q${x + 13},${y - 25} ${x + 10},${y - 33}Q${x + 6},${y - 41} ${x - 3},${y - 37}`; return ln(d, ink, 5.2) + ln(d, wire, 2.8); };
  if (slot === 'bottom' && !BIBS.has(id)) return hook(200, 404) + path('M156,399h88a4,4 0 0,1 0,8h-88a4,4 0 0,1 0,-8z', { fill: wood, stroke: ink, 'stroke-width': 2 })
    + [166, 234].map(x => path(`M${x - 6},402h12v13h-12z`, { fill: wire, stroke: ink, 'stroke-width': 1.8, 'stroke-linejoin': 'round' })).join('');
  return hook(200, 274) + path('M200,271C214,276 240,292 252,303Q256,309 248,310Q222,300 200,298Q178,300 152,310Q144,309 148,303C160,292 186,276 200,271Z', { fill: wood, stroke: ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' })
    + ln('M198,275C184,280 164,293 153,304', '#d8ae84', 2.4);
}
function wareState(slot, w) {
  const p = SPECIES.fox.pals[0];
  return { species: 'fox', fur: Object.assign({}, p), body: WARE_BODY, pose: 'stand', expr: 'smile', eyes: { style: 'boy', color: p.eye }, hair: { id: 'none' }, wear: { [slot]: w } };
}
let wareN = 0;
/* { svg, w, h }: the drawing and the room it needs, in the character's own units */
function wareSVG(slot, w) {
  const box = wareBox(slot, w.id);
  let svg = renderCharacter(wareState(slot, w), { id: 'w' + (++wareN), noAnim: true, ghost: true, viewBox: box.join(' ') });
  if (HUNG.has(slot)) {
    const it = itemOf(slot, w), K = BODIES[WARE_BODY], lin = darken(it.c1, .42), lc = lineOf(it.c1), hem = slot === 'outer' && LINING[w.id];
    let back = hangerArt(slot, w.id);
    if (BIBS.has(w.id)) back += [-1, 1].map(d => ln(`M${CX + d * 24},334L${CX + d * 30},296`, lc, 11) + ln(`M${CX + d * 24},334L${CX + d * 30},296`, it.c1, 6.5)).join('');
    else if (slot === 'bottom') back += path(`M${CX - K.wa - 2},411Q${CX},419 ${CX + K.wa + 2},411Q${CX},404 ${CX - K.wa - 2},411Z`, { fill: lin });
    else {
      // the inside of the back, seen through the neck and between the open fronts
      back += path(`M${CX - K.neck - 8},297Q${CX},280 ${CX + K.neck + 8},297Q${CX},322 ${CX - K.neck - 8},297Z`, { fill: lin, stroke: lc, 'stroke-width': 2.2 });
      if (hem) back += path(`M${CX - K.neck - 4},296L${CX - 34},330V${hem}H${CX + 34}V330L${CX + K.neck + 4},296Q${CX},306 ${CX - K.neck - 4},296Z`, { fill: lin, stroke: lc, 'stroke-width': 2 }) + ln(`M${CX - 24},352V${hem - 40}M${CX + 24},352V${hem - 40}`, lighten(lin, .12), 1.4, { opacity: .5 });
    }
    svg = svg.replace('</defs>', '</defs>' + back);
  } else if (slot === 'face') {
    const [x, y, cw, ch] = box, mid = x + cw / 2;
    svg = svg.replace('</defs>', '</defs>' + path(`M${x + 4},${y + 1.5}h${cw - 8}a3,3 0 0,1 3,3v${ch - 9}a3,3 0 0,1 -3,3h${8 - cw}a-3,3 0 0,1 -3,-3v${9 - ch}a3,3 0 0,1 3,-3z`, { fill: '#fbf3e1', stroke: '#7a5442', 'stroke-width': 1.8 }) + circ(mid, y + 8, 2.6, { fill: '#744a32', stroke: '#7a5442', 'stroke-width': 1.2 }));
  }
  return { svg, w: box[2], h: box[3] };
}
/* the bare hanger left on the rail while its garment is being worn; same box, so it hangs in the same place */
function bareHanger(slot, id) {
  const box = wareBox(slot, id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}">${hangerArt(slot, id)}</svg>`;
}

/* ---- crate_art.js ---- */
/* ===== crate_art.js — what the driver has on his van: nine boxes, each packed by somebody else =====
   viewBox 0 0 170 172. The clothes stick out of the top: they are the goods themselves (wares.js), so what you see is what
   will hang on the rail. A crate is drawn in three layers: its back and lid, the clothes, its front. */
/* piece, middle, lower edge, scale, turn; the first ones are furthest back */
const CRATE_LAY = {
  gala: [['back:cape', 84, 128, .32, -4], ['hat:witch', 50, 87, .45, -15], ['hat:halo', 126, 62, .56, 14], ['face:glitter', 118, 98, .36, 9]],
  prof: [['outer:duffle', 88, 142, .4, 5], ['held:briefcase', 38, 98, .62, -11], ['glasses:browline', 118, 68, .3, 12], ['neck:bowtie', 126, 92, .72, -8]],
  gym: [['outer:coach', 104, 146, .43, 9], ['top:raglan', 60, 146, .43, -9], ['held:racket', 142, 116, .62, 17], ['hat:cap', 46, 60, .4, -14]],
  lake: [['held:umbrella', 134, 150, .46, 15], ['outer:puffer', 76, 146, .44, -5], ['hat:sunhat', 56, 56, .4, -9], ['shoes:boat', 122, 92, .42, 6]],
  wed: [['back:backbow', 88, 144, .44, 0], ['outer:waistcoat', 50, 140, .42, -11], ['hat:flowercrown', 112, 62, .46, 11], ['neck:pendant', 132, 100, .7, 8]],
  vinyl: [['top:flannel', 74, 144, .43, -6], ['acc:crossbody', 126, 128, .4, 12], ['hat:beret', 44, 62, .36, -14], ['glasses:heart', 108, 76, .36, 9]],
  farm: [['bottom:jeans', 122, 158, .42, 10], ['outer:chore', 72, 148, .42, -6], ['hat:sunhat', 60, 52, .4, -8], ['shoes:mocboot', 122, 96, .44, -7]],
  dance: [['held:fan', 132, 116, .56, 20], ['outer:tang', 80, 146, .43, -4], ['neck:scarf', 38, 126, .46, -14], ['shoes:embroidered', 112, 96, .42, 7]],
  lost: [['top:aloha', 80, 146, .45, -5], ['hat:boater', 56, 58, .42, -11], ['held:camera', 128, 96, .62, 12], ['glasses:star', 92, 88, .32, 4]],
};
function crateArt(id, P) {
  const T = SHOP_DAY, I = '#4b2f27', K = sceneKit(P, { ink: I, lw: 1.7 }), { ctx, nl, p, l, pen, sh, cel, rect, curve, ellPath, blossom } = K;
  const rod = (d, c, w, hi) => path(d, { fill: 'none', stroke: I, 'stroke-width': w + 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + path(d, { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) + (hi ? path(d, { fill: 'none', stroke: hi, 'stroke-width': r1(w * .32), 'stroke-linecap': 'round', transform: `translate(${r1(-w * .2)},${r1(-w * .22)})` }) : '');
  const goods = CRATE_LAY[id].map(([q, cx, low, k, a]) => { const [slot, i] = q.split(':'), w = wareSVG(slot, { id: i }), W = w.w * k, H = w.h * k; return g(w.svg.replace('<svg ', `<svg x="${r1(cx - W / 2)}" y="${r1(low - H)}" width="${r1(W)}" height="${r1(H)}" `), { transform: `rotate(${a} ${cx} ${low})` }); }).join('');
  const stencil = (d, c, x = 85, y = 128, k = 1, a = 0) => g(nl(d, c), { transform: `translate(${x},${y}) rotate(${a}) scale(${k})` });
  let back = floorShade(ellPath(90, 162, 76, 7)), front = '';
  /* slats nailed to corner posts */
  const slats = (c, hi, lo, n = 3) => { let q = ''; const h = 74 / n; for (let i = 0; i < n; i++) { const y = 88 + i * h; q += cel(rect(12, y, 146, h - 3), c, nl(rect(12, y, 146, 3), hi) + pen(`M${22 + i * 9},${y + h * .5}q18,-3 40,0M${88 + i * 7},${y + h * .62}q20,2 44,-1`, 1.1, .5, lo) + sh(rect(118, y, 42, h), .1), 1.6); }
    for (const x of [10, 144]) q += cel(rect(x, 85, 16, 76), hi, nl(rect(x, 85, 4, 76), '#ffffff', { opacity: .25 }) + (x > 100 ? sh(rect(x + 6, 85, 12, 76), .12) : ''), 1.6) + nl(Array.from({ length: n }, (_, i) => disc(x + 8, 88 + h * (i + .5) - 1, 1.7)).join(''), I); return q; };
  if (id === 'gala') {   // a wardrobe trunk that has seen every town: lid up, brass corners, stickers
    back += cel('M22,88L30,20H140L148,88Z', '#4c3a5c', nl('M28,88L35,26H135L142,88Z', '#8c3a49') + path([48, 66, 84, 102, 120].map(x => `M${x},26L${x + (x - 85) * .1},88`).join(''), { stroke: '#a9535f', 'stroke-width': 2 }) + sh('M20,60H150V92H20Z', .16), 1.7) + p('M22,88L23.4,76L34,78L33,88ZM148,88L146.6,76L136,78L137,88ZM30,20h12l-2,9h-11zM140,20h-12l2,9h11z', T.brass, 1.2);
    front = cel('M12,88H158V160H12Z', '#5b4770', nl(rect(12, 88, 146, 4), '#8d78a4') + nl(rect(12, 88, 6, 72), '#75608c') + sh('M120,84H162V164H108Z', .12) + nl(rect(44, 88, 8, 74) + rect(118, 88, 8, 74), '#c9985e') + nl(rect(44, 88, 2.4, 74) + rect(118, 88, 2.4, 74), '#e6bd86'), 1.8);
    front += p('M12,88h20q-1,17 -20,18zM158,88h-20q1,17 20,18zM12,160h20q-1,-17 -20,-18zM158,160h-20q1,-17 20,-18z', T.brass, 1.3) + nl('M13,89h16q-3,3 -16,4z', T.brassHi) + nl(disc(19, 94, 1.4) + disc(151, 94, 1.4) + disc(19, 154, 1.4) + disc(151, 154, 1.4), I) + p('M77,84h16v15q0,5 -8,5t-8,-5z', T.brass, 1.3) + nl(disc(85, 95, 2) + 'M84,95h2v5h-2z', I) + p('M8,113h6v6h-6zM8,131h6v6h-6zM156,113h6v6h-6zM156,131h6v6h-6z', T.brass, 1.1) + rod('M9,116q-9,9 0,18M161,116q9,9 0,18', '#c9985e', 3);
    // a laughing and a crying mask
    front += g(cel('M-13,-11Q0,-15 13,-11Q14,8 0,15Q-14,8 -13,-11Z', '#fff3dc', sh('M4,-16H18V18H-2Q10,2 4,-16Z', .12), 1.3) + path('M-8,-3q3,-4 6,0M2,-3q3,-4 6,0', { fill: 'none', stroke: I, 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + nl('M-7,3Q0,6 7,3Q5,10 0,10.6Q-5,10 -7,3Z', '#9c3f45'), { transform: 'translate(74,128) rotate(-9)' }) + g(cel('M-13,-11Q0,-15 13,-11Q14,8 0,15Q-14,8 -13,-11Z', '#a9cbd3', sh('M4,-16H18V18H-2Q10,2 4,-16Z', .12), 1.3) + path('M-8,-5q3,4 6,1M2,-4q3,3 6,-1M-6,9Q0,3 6,9', { fill: 'none', stroke: I, 'stroke-width': 1.5, 'stroke-linecap': 'round' }) + nl('M-6,-1q2.6,4 0,5q-2.6,-1 0,-5z', '#4f86a8'), { transform: 'translate(98,133) rotate(11)' }) + path(starD(30, 126, 6) + starD(140, 122, 5), { fill: T.brassHi, stroke: I, 'stroke-width': 1 });
  } else if (id === 'prof') {   // a carton that held printer paper, sums all over it in chalk
    const c = '#c99a64', hi = '#e6c08c';
    back += p('M14,88L30,72H146L158,88Z', '#8f6638', 1.5) + p('M14,88L2,72L22,62L30,72Z', hi, 1.5) + p('M158,88L169,70L150,62L146,72Z', '#b58450', 1.5);
    front = cel('M14,88H158V160H14Z', c, nl(rect(14, 88, 7, 72), hi) + sh('M122,84H162V164H112Z', .11) + nl(rect(78, 88, 15, 30), '#ead9b8', { opacity: .95 }) + l('M78,88v30M93,88v30', .9, .4) + pen('M24,150h20M122,96h22', 1, .4, '#8f6638'), 1.8) + p('M14,88L6,103L74,105L80,88Z', hi, 1.5) + p('M158,88L167,102L100,105L93,88Z', c, 1.5) + sh('M14,88H158V92H14Z', .06);
    front += path('M28,121h12M34,115v12M48,117q8,-5 7,2q-1,5 -8,9h10M64,120h9M64,125h9M28,140l4,9l7,-17h15M44,139l6,8M50,139l-6,8M62,146q5,-14 9,-1t9,-2M112,118l10,17h-20zM112,118v17', { fill: 'none', stroke: '#fffaf0', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .92 });
    front += g(cel('M-24,0L0,-10L24,0L0,10Z', '#3a4a6c', nl('M-24,0L0,-10L6,-7.4L-18,2.4Z', '#6a7ea4'), 1.4) + p('M-12,5.4V14Q0,20 12,14V5.4L0,10Z', '#2f3c5a', 1.4) + rod('M0,0L18,4V15', T.brass, 1.2) + p('M16,14h4l1.4,8h-6.8z', T.brass, 1), { transform: 'translate(128,140) rotate(-6) scale(.8)' }) + g(p('M-13,-2.4H11V2.4H-13Z', '#ffffff', 1.1) + sh('M-13,.4H11V2.4H-13Z', .1), { transform: 'translate(98,99) rotate(-7)' });
  } else if (id === 'gym') {   // the ball bin of a school gym
    const c = '#4f86b8', hi = '#8fbbe0', lo = '#35628c';
    back += cel('M16,92V74Q16,68 22,68H148Q154,68 154,74V92Z', lo, nl('M16,74h138v4h-138z', '#2b4f73'), 1.6);
    const ball = cel(ellPath(26, 82, 21, 21), '#d9763f', sh('M26,56H52V108H18Q40,84 26,56Z', .12) + path('M26,61v42M5,82h42M11,66Q26,80 41,66M11,98Q26,84 41,98', { fill: 'none', stroke: '#6d3420', 'stroke-width': 1.6 }) + nl('M10,72q5,-9 14,-10q-7,4 -11,11z', '#f5b083', { opacity: .9 }), 1.6);
    let holes = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) if (!(r === 1 && i > 2 && i < 6)) holes += rect(20 + i * 14.8, 103 + r * 18, 9.6, 11);
    front = ball + cel('M10,88H160L154,160H16Z', c, nl(rect(10, 88, 152, 4), hi) + nl(holes, lo) + path(holes, { fill: 'none', stroke: hi, 'stroke-width': 1, transform: 'translate(-.8,-.8)', opacity: .7 }) + sh('M122,84H164V164H112Z', .12) + nl('M10,88h6l6,72h-6z', hi, { opacity: .7 }), 1.8) + cel('M6,84H164V95H6Z', c, nl(rect(6, 84, 158, 3), hi) + sh(rect(124, 84, 42, 12), .12), 1.7);
    front += cel('M60,112H110V139H60Z', '#fffaf0', nl(rect(60, 112, 50, 3), '#ffffff'), 1.4) + g(rod('M14,-6Q24,-14 30,-6T44,-2', T.red, 1.6) + p('M-13,-4H6Q15,-4 15,4T6,12Q-1,12 -3,4H-13Z', T.brass, 1.4) + nl('M-13,-4H6v2.4H-13z', T.brassHi) + nl(ellPath(6, 4, 4, 4), I) + nl(rect(-8, -5, 5, 4), I), { transform: 'translate(82,122) scale(.92)' });
  } else if (id === 'lake') {   // it has carried fish for years and will not let you forget it
    back += cel('M14,92V78H156V92Z', '#6b5138', '', 1.6);
    front = slats('#a9815a', '#cda77c', '#6b4a30');
    front += stencil('M-26,0C-18,-13 4,-14 18,-2L30,-12Q26,0 30,12L18,2C4,14 -18,13 -26,0Z', '#2f4a5c', 86, 124, 1.06, -3) + g(circ(-15, -3, 2.4, { fill: '#cda77c' }) + path('M-7,-9q5,9 0,18M2,-6l4,3l-4,3M9,-5l4,3l-4,3', { fill: 'none', stroke: '#cda77c', 'stroke-width': 1.5 }), { transform: 'translate(86,124) rotate(-3) scale(1.06)' });
    front += nl('M40,86q3,18 -2,26q-3,5 -5,-1q3,-12 0,-25zM48,86q1,9 4,14q3,-3 1,-14z', '#5f8a5a') + l('M40,86q3,18 -2,26q-3,5 -5,-1q3,-12 0,-25zM48,86q1,9 4,14q3,-3 1,-14z', 1.2, .8) + nl('M104,161q3,-7 6,0q0,6 -3,6t-3,-6zM60,161q2,-5 4,0q0,4 -2,4t-2,-4z', '#8fc3d6') + l('M104,161q3,-7 6,0q0,6 -3,6t-3,-6z', 1, .7);
    // a small crab nobody has noticed yet
    front += g(path('M-9,3l-6,4M-8,5l-4,6M9,3l6,4M8,5l4,6M-9,-1l-6,-5M9,-1l6,-5', { stroke: I, 'stroke-width': 2, 'stroke-linecap': 'round' }) + p('M-18,-6q-4,-6 1,-9q1,4 4,4q1,4 -5,5zM18,-6q4,-6 -1,-9q-1,4 -4,4q-1,4 5,5z', '#d9623f', 1.2) + cel(ellPath(0, 1, 10, 7), '#d9623f', nl(ellPath(-3, -2, 5, 3), '#f09a78'), 1.4) + circ(-3.4, -7, 2, { fill: '#fff', stroke: I, 'stroke-width': 1 }) + circ(3.4, -7, 2, { fill: '#fff', stroke: I, 'stroke-width': 1 }) + nl(disc(-3.2, -6.8, .9) + disc(3.6, -6.8, .9), I), { transform: 'translate(134,86) scale(.86)' });
  } else if (id === 'wed') {   // white, with more ribbon than box
    back += cel('M16,92V80H154V92Z', '#d8c7cf', '', 1.5) + p('M22,82q6,-9 12,-2t12,-3t13,3t12,-3t13,3t12,-3t13,3t12,-3t13,2t10,3v8H22z', '#ffffff', 1.2);
    front = cel('M12,88H158V160H12Z', '#fdf6f3', nl(rect(12, 88, 8, 72), '#ffffff') + nl([[34, 104], [52, 146], [30, 134], [66, 112], [118, 108], [138, 130], [126, 148], [146, 102], [104, 150]].map(([x, y], i) => i % 2 ? disc(x, y, 2) : starD(x, y, 3.4, .4)).join(''), '#eab7bf') + sh('M122,84H162V164H112Z', .11), 1.8);
    front += p('M78,88h14v72h-14z', T.brass, 1.2) + nl('M78,88h4v72h-4z', T.brassHi) + p('M12,117h146v12H12z', T.brass, 1.2) + nl('M12,117h146v3.4H12z', T.brassHi) + sh('M122,116h36v14h-40z', .12) + g(p('M0,0c-16,-22 -40,-12 -29,2c5,7 18,6 29,-2c16,-22 40,-12 29,2c-5,7 -18,6 -29,-2z', T.brass, 1.5) + nl('M-25,-5q9,-9 19,2q-11,-3 -19,-2zM7,-4q9,-10 18,-2q-8,0 -18,2z', T.brassHi) + p('M-3,3L-17,26l7,-1.6l4,6L2,5zM3,3L17,26l-7,-1.6l-4,6L-2,5z', T.brass, 1.3) + p(ellPath(0, 0, 5, 5.4), T.brassHi, 1.3), { transform: 'translate(85,121)' });
    front += [[-6, 0], [7, 1]].map(([x, y]) => path(ellPath(134 + x, 146 + y, 8.6, 8.6), { fill: 'none', stroke: I, 'stroke-width': 4.6 }) + path(ellPath(134 + x, 146 + y, 8.6, 8.6), { fill: 'none', stroke: T.brass, 'stroke-width': 2.4 })).join('') + p('M125,133l-3.4,-4l2.6,-2.4h4.6l2.4,2.4l-3.2,4z', '#bfe0e6', 1);
  } else if (id === 'vinyl') {   // a milk crate, as every record shop has; two records got left in it
    const c = '#b8434c', hi = '#e08a86', lo = '#8a2e38';
    back += cel('M14,92V74H156V92Z', lo, '', 1.6);
    const rec = (x, y, r, lab) => circ(x, y, r, { fill: '#2f2a35', stroke: I, 'stroke-width': 1.6 }) + [.82, .68, .54].map(k => circ(x, y, r * k, { fill: 'none', stroke: '#6a6274', 'stroke-width': .9 })).join('') + circ(x, y, r * .36, { fill: lab, stroke: I, 'stroke-width': 1 }) + circ(x, y, 1.6, { fill: '#fffaf0' }) + path(`M${x - r * .78},${y - r * .34}A${r * .85},${r * .85} 0 0 1 ${x - r * .3},${y - r * .8}`, { fill: 'none', stroke: '#b9b0c4', 'stroke-width': 1.8, 'stroke-linecap': 'round' });
    front = rec(30, 80, 24, T.mustard) + rec(136, 88, 21, '#8fb0ad'); let grid = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) grid += `M${23 + i * 21.4},${103 + r * 19}h17v14h-17z`;
    const body = 'M12,88H158V160H12Z';
    front += path(body + grid, { fill: c, 'fill-rule': 'evenodd' }) + nl(rect(12, 88, 146, 4), hi) + nl(grid.replace(/h17v14h-17z/g, 'h17v3h-17z'), lo) + path(grid, { fill: 'none', stroke: I, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }) + g(path(body + grid, { fill: c, 'fill-rule': 'evenodd', opacity: 0 }) + '', {}) + path(body, { fill: 'none', stroke: I, 'stroke-width': 1.8 }) + cel('M7,84H163V97H7Z', c, nl(rect(7, 84, 156, 3.4), hi) + sh(rect(124, 84, 42, 14), .12), 1.7) + p('M68,87h34v6H68z', lo, 1.2);
    front += g(cel('M-15,-15H15V15H-15Z', '#f3d98a', nl('M-15,-15H15V-6H-15Z', '#e07a5a') + circ(0, 4, 7, { fill: '#2f2a35' }) + circ(0, 4, 2.6, { fill: '#fffaf0' }), 1.4), { transform: 'translate(85,132) rotate(-7)' });
  } else if (id === 'farm') {   // straw, mud, and an egg the hen would like back
    const straw = (y, n, seed) => { const r = rng(seed); let a = '', b = ''; for (let i = 0; i < n; i++) { const x = 14 + r() * 140, w = 8 + r() * 12, t = (r() - .5) * 12, d = `M${r1(x)},${r1(y + r() * 7)}q${r1(w / 2)},${r1(-5 + t)} ${r1(w)},${r1(t)}`; if (i % 2) a += d; else b += d; } return path(a, { fill: 'none', stroke: I, 'stroke-width': 3.6, 'stroke-linecap': 'round' }) + path(a, { fill: 'none', stroke: '#e6c25e', 'stroke-width': 1.9, 'stroke-linecap': 'round' }) + path(b, { fill: 'none', stroke: '#f6df97', 'stroke-width': 1.7, 'stroke-linecap': 'round' }); };
    back += cel('M14,92V78H156V92Z', '#7b5a3a', '', 1.6) + straw(80, 26, 4);
    front = straw(86, 30, 9) + slats('#c08f5c', '#deb684', '#7d5836') + straw(88, 14, 21);
    const hen = '#8b3f2c'; front += g(nl('M-22,2C-22,-7 -18,-12 -17,-18C-16,-26 -5,-26 -3,-18C-2,-12 4,-8 12,-9C20,-10 26,-16 28,-23C35,-8 30,16 8,21C-10,24 -22,14 -22,2ZM-15,-23q-3,-8 2,-7q1,-6 5,-2q5,-3 4,3q3,3 -2,6zM-17,-20l-9,3.6l9,3zM-17,-12q-4,3 -1,6q4,-1 3,-6z', hen) + nl(disc(-11, -18, 1.6), '#deb684') + path('M-6,3q8,9 20,0M-2,9q6,3 11,0M-4,22v8M5,22v8', { fill: 'none', stroke: '#deb684', 'stroke-width': 1.6, 'stroke-linecap': 'round' }), { transform: 'translate(82,126) scale(.98)' });
    front += p('M136,86Q136,76 143,76T150,86Q150,92 143,92T136,86Z', '#fff6e8', 1.4) + nl('M139,85q0,-6 3.4,-7q-1.6,3 -1.4,8z', '#ffffff') + nl('M22,146q6,-5 13,-2t14,4q2,6 -4,8t-15,1t-8,-11zM118,150q8,-5 16,0q3,6 -4,7t-12,-7z', '#6b4a30', { opacity: .75 });
  } else if (id === 'dance') {   // the bag every aunt owns
    const d = 'M8,98Q10,86 22,86H148Q160,86 162,98L158,154Q157,162 148,162H22Q13,162 12,154Z';
    let v = '', h2 = '', w2 = ''; for (let x = 14; x < 162; x += 25) { v += rect(x, 84, 9, 80); w2 += rect(x + 12, 84, 3.4, 80); } for (let y = 92; y < 162; y += 25) { h2 += rect(6, y, 160, 9); w2 += rect(6, y + 12, 160, 3.4); }
    back += cel('M20,92Q24,72 40,72H130Q146,72 150,92Z', '#a4323c', nl('M26,92Q30,77 42,77H128Q141,77 144,92Z', '#6d2029'), 1.6) + rod('M52,88Q50,50 85,50T118,88', '#d9505a', 4, '#f0a09c');
    front = cel(d, '#fbf3ea', nl(v, '#d9505a', { opacity: .72 }) + nl(h2, '#d9505a', { opacity: .72 }) + nl(w2, '#4f74b0', { opacity: .72 }) + nl('M8,98Q10,86 22,86h8q-9,1 -11,12l2,64h-6z', '#ffffff', { opacity: .45 }) + sh('M124,82H166V166H112Q138,124 124,82Z', .13) + pen('M20,150q10,-16 6,-34M150,150q-9,-14 -4,-30M40,158q20,-7 44,-2', 1.6, .4), 1.9);
    front += path('M14,91Q86,97 156,91', { fill: 'none', stroke: I, 'stroke-width': 5 }) + path('M14,91Q86,97 156,91', { fill: 'none', stroke: '#e9d3a0', 'stroke-width': 2.6, 'stroke-dasharray': '2.6 1.8' }) + p('M126,92l3,9h-7z', T.brass, 1.1) + rod('M50,102Q46,142 84,142T120,102', '#d9505a', 4.4, '#f0a09c') + cel('M44,98h12v14H44zM114,98h12v14h-12z', '#d9505a', '', 1.4) + path('M46,100l8,10M54,100l-8,10M116,100l8,10M124,100l-8,10', { stroke: '#fbf3ea', 'stroke-width': 1.2 });
  } else {   // a suitcase nobody came for: the label is gone, the lock is not what it was
    const c = '#4f8a86', hi = '#8fc0b8', lo = '#35625f';
    back += cel('M20,90L28,24Q29,18 36,18H134Q141,18 142,24L150,90Z', c, nl('M27,90L34,29Q35,25 39,25H131Q135,25 136,29L143,90Z', '#e6c9a8') + path('M40,30L56,88M70,30l4,58M100,30l-4,58M130,30L114,88', { stroke: '#cfa67e', 'stroke-width': 1.4 }) + sh('M18,62H152V94H18Z', .14), 1.8);
    front = cel('M14,88H156Q162,88 162,94V154Q162,162 154,162H16Q8,162 8,154V94Q8,88 14,88Z', c, nl(rect(8, 88, 154, 4), hi) + nl(rect(8, 88, 6, 76), hi, { opacity: .7 }) + nl(rect(36, 88, 9, 76) + rect(125, 88, 9, 76), '#a5673c') + nl(rect(36, 88, 2.6, 76) + rect(125, 88, 2.6, 76), '#cf9465') + sh('M126,84H166V166H114Z', .12), 1.9) + p('M8,144h15q0,18 -8,18q-7,0 -7,-8zM162,144h-15q0,18 8,18q7,0 7,-8z', '#a5673c', 1.3);
    front += rod('M68,98Q68,92 74,92H96Q102,92 102,98', '#a5673c', 4.4, '#cf9465') + p('M62,96h9v7h-9zM99,96h9v7h-9z', T.brass, 1.2);
    // stickers from places, no words
    front += g(cel(ellPath(0, 0, 14, 11), '#f3d98a', nl('M-14,3Q-6,-3 0,3T14,2V12H-14Z', '#5fa0c0') + nl('M-4,2V-7q8,1 8,8z', '#d9623f'), 1.2), { transform: 'translate(62,130) rotate(-12)' }) + g(cel('M-12,-9H12V9H-12Z', '#e98a9c', nl('M-12,9L-3,-4L3,3L7,-1L12,5V9Z', '#8a5a7a') + nl(disc(6, -4, 2.4), '#fff3dc'), 1.2), { transform: 'translate(92,138) rotate(9)' }) + g(path(starD(0, 0, 10, .55, 8), { fill: '#fffaf0', stroke: I, 'stroke-width': 1.2 }) + nl('M-6,1.6L6,-3.4L2.6,2.6L.6,1.6L-1,4.6L-1.6,1.4Z', T.red), { transform: 'translate(24,120)' });
    front += rod('M110,90q12,3 9,16', '#c9985e', 1.6) + g(cel('M-8,-9L0,-14L8,-9V11H-8Z', '#fffaf0', nl('M-8,5H8V11H-8Z', '#d9505a') + path('M-4,-4h8M-4,0h5', { stroke: '#8a6a58', 'stroke-width': 1.4 }), 1.3) + circ(0, -9, 1.6, { fill: I }), { transform: 'translate(119,120) rotate(8)' }) + g(p('M-6,0h12v10h-12z', '#a7abb8', 1.3) + rod('M-3.6,0v-5q0,-4 4,-4t4,3', '#d3d6de', 1.8) + nl(disc(0, 4.6, 1.5), I), { transform: 'translate(85,106) rotate(13)' });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 178 172" aria-hidden="true"><defs>${ctx.defsMarkup()}</defs>${back}${goods}${front}</svg>`;
}

indexItems();

if (typeof module !== "undefined") module.exports = { renderCharacter, ITEMS, ITEM_INDEX, HAIRS, BACK_HAIRS, SPECIES, SPECIES_ORDER, EYE_STYLES, EXPRESSIONS, POSES, BODIES, PATTERNS, SCENES, renderScene, makeCtx, shopScene, woodTile, SHOP_DAY, SHOP_NIGHT, wareSVG, bareHanger, giftArt, GIFT_BOX, GIFT_AT, woolTag, kidSheet, parcelArt, PARCEL_BOX, crateArt, CRATE_LAY, alleyScene, WARE_BOX: typeof WARE_BOX === "undefined" ? {} : WARE_BOX };
