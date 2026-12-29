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
