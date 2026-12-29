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
