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
