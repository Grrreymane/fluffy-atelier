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
