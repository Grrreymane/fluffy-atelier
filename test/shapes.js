// Shapes that must hold on every body: the bodice of a dress ends in one even seam at the waist (no corners hanging over
// the hips), one-piece dresses have no step at the waist, scattered sparkles stay on the skirt, and the paw drawn over a
// held item is outlined all the way up to where its fill ends (otherwise the arm's outline breaks at the wrist).
// usage: node test/shapes.js [dist/core.js]
const fs = require('fs'), vm = require('vm');
const sb = { module: {}, console };
vm.createContext(sb);
vm.runInContext(fs.readFileSync(process.argv[2] || __dirname + '/../dist/core.js', 'utf8') + '\n;this.T = { buildGeom, armShape, ITEMS, ITEM_INDEX, BODIES, POSES, renderCharacter, SPECIES };', sb);
const { buildGeom, armShape, ITEMS, ITEM_INDEX, BODIES, POSES, renderCharacter, SPECIES } = sb.T;
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails <= 25) console.log('FAIL', msg); } };
/* anchor points of a path written with absolute M L C Q Z */
function anchors(d) {
  const out = [];
  for (const m of d.matchAll(/([MLCQ])([^MLCQZ]*)/g)) {
    const v = (m[2].match(/-?\d+(?:\.\d+)?/g) || []).map(Number), n = { M: 2, L: 2, C: 6, Q: 4 }[m[1]];
    for (let i = 0; i + n <= v.length; i += n) out.push([v[i + n - 2], v[i + n - 1]]);
  }
  return out;
}
const inside = (P, [x, y]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const look = (body, wear, o = {}) => { const p = SPECIES.fox.pals[0]; return Object.assign({ species: 'fox', fur: JSON.parse(JSON.stringify(p)), body, pose: 'stand', expr: 'smile', eyes: { style: 'boy', color: p.eye }, hair: { id: 'none' }, backHair: { id: 'none' }, wear }, o); };
let n = 0;
const svg = (body, wear, o) => renderCharacter(look(body, wear, o), { id: 't' + (++n), noAnim: true });

for (const body of Object.keys(BODIES)) {
  for (const def of ITEMS.dress) {
    const s = svg(body, { dress: { id: def.id } }), tag = `${def.id}/${body}`;
    for (const d of new Set([...s.matchAll(/\bd="(M[^"]*Z)"/g)].map(m => m[1]))) {
      const A = anchors(d), xs = A.map(p => p[0]), ys = A.map(p => p[1]);
      if (Math.abs(Math.min(...xs) + Math.max(...xs) - 400) > 1.5 || Math.max(...xs) < 230 || Math.min(...ys) > 335) continue;   // symmetrical shapes that start at the shoulders
      const low = Math.max(...A.filter(p => Math.abs(p[0] - 200) < 3).map(p => p[1]));
      if (low > 402 && low < 475) ok(Math.max(...ys) <= low + 6, `${tag}: the bodice hangs ${(Math.max(...ys) - low).toFixed(1)} below its seam at the sides`);
      if (Math.max(...ys) > 500) for (let i = 1; i < A.length; i++) {
        const [ax, ay] = A[i - 1], [bx, by] = A[i];
        if (Math.min(ay, by) > 390 && Math.max(ay, by) < 445 && Math.abs(ax - 200) > 25) ok(!(Math.abs(ay - by) < 3 && Math.abs(ax - bx) > 1.2), `${tag}: a step of ${Math.abs(ax - bx).toFixed(1)} in the side at y ${ay}`);
      }
    }
  }
  // sparkles sit on the skirt
  for (const id of ['tutu']) {
    const s = svg(body, { bottom: { id } });
    const outlines = [...new Set([...s.matchAll(/\bd="(M[^"]*Z)"/g)].map(m => m[1]))].map(anchors).filter(A => { const xs = A.map(p => p[0]), ys = A.map(p => p[1]); return Math.min(...ys) > 400 && Math.max(...ys) > 480 && Math.abs(Math.min(...xs) + Math.max(...xs) - 400) < 1.5 && Math.max(...xs) > 240; });
    // (many small circles in one path: "M left,y a r,r …")
    const dots = [...s.matchAll(/<path d="((?:M[\d.]+,[\d.]+a[^MZ]*Z)+)"[^>]*fill="#fff"/g)].flatMap(m => [...m[1].matchAll(/M([\d.]+),([\d.]+)a([\d.]+),/g)]).map(m => [+m[1] + +m[3], +m[2], +m[3]]).filter(p => p[1] > 430 && p[1] < 640);
    ok(dots.length > 8, `${id}/${body}: only ${dots.length} sparkles`);
    for (const [x, y, r] of dots) ok(outlines.some(P => inside(P, [x - r, y]) && inside(P, [x + r, y])), `${id}/${body}: a sparkle at ${x.toFixed(0)},${y.toFixed(0)} is off the skirt`);
  }
  // the paw drawn again on top: fill and outline end at the same place on both sides of the forearm
  for (const pose of POSES.map(p => p.id)) for (const held of [null, 'coffee', 'briefcase', 'bouquet']) {
    const K = buildGeom(look(body, held ? { held: { id: held } } : {}, { pose }));
    for (const arm of [K.armL, K.armR]) {
      const A = armShape(arm, K), f = anchors(A.pawFill), l = anchors(A.pawLine), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const ends = [l[0], l[l.length - 1]];
      const shut = f[f.length - 1][0] === f[0][0] && f[f.length - 1][1] === f[0][1] ? f.slice(0, -1) : f;
      ok(Math.max(...[shut[0], shut[shut.length - 1]].map(p => Math.min(d(p, ends[0]), d(p, ends[1])))) < 1.5, `${body}/${pose}/${held}: the paw's fill runs ${Math.max(...[shut[0], shut[shut.length - 1]].map(p => Math.min(d(p, ends[0]), d(p, ends[1])))).toFixed(1)} past its outline (${arm.cfg})`);
    }
  }
}
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
