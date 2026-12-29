/* ===== scenes.js — backgrounds (viewBox 0 0 400 500) ===== */
const SCENES = [];
function sceneDef(id, name, tags, draw) { SCENES.push({ id, name, tags, draw }); }
const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const rg = (id, stops, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
function renderScene(id, P = 'bg', o = {}) {
  const sc = SCENES.find(s => s.id === id) || SCENES[0];
  const vb = o.viewBox || '0 0 400 500';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid slice"${o.wh ? ` width="${o.wh[0]}" height="${o.wh[1]}"` : ''}${o.noAnim ? '' : ' class="scene"'}>${sc.draw(P + '-' + sc.id)}</svg>`;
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
const ground = (y, col, line) => path(`M0,${y}Q200,${y - 14} 400,${y}V500H0Z`, { fill: col }) + (line ? ln(`M0,${y}Q200,${y - 14} 400,${y}`, line, 2, { opacity: .5 }) : '');
const floorGlow = P => `<defs>${rg(P + 'fg', [[0, '#fff', .55], [1, '#fff', 0]])}</defs>` + ell(200, 452, 110, 22, { fill: `url(#${P}fg)` });

sceneDef('dreamy', '梦幻粉', ['cute', 'sweet', 'party', 'fantasy'], P => {
  let s = `<defs>${lg(P + 'g', [[0, '#cbb6ff'], [.55, '#ffc6e0'], [1, '#ffe8d6']])}</defs><rect width="400" height="500" fill="url(#${P}g)"/>`;
  const r = rng(3);
  for (let i = 0; i < 14; i++) s += circ(r() * 400, r() * 380, 16 + r() * 46, { fill: '#fff', opacity: (.08 + r() * .18).toFixed(2), class: 'flt', style: `animation-delay:${(r() * 5).toFixed(1)}s` });
  s += path('M60,500V250Q60,140 200,140Q340,140 340,250V500', { fill: '#fff', opacity: .22 }) + path('M80,500V256Q80,160 200,160Q320,160 320,256V500', { fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .5 });
  return s + sparkles(26, 9, [0, 0, 400, 420]) + floorGlow(P);
});
sceneDef('sakura', '樱花公园', ['nature', 'sweet', 'cute', 'casual', 'summer'], P => {
  let s = `<defs>${lg(P + 'sky', [[0, '#9fd8ff'], [.7, '#ffe1ee'], [1, '#fff3e8']])}</defs><rect width="400" height="500" fill="url(#${P}sky)"/>`;
  s += path('M0,360Q90,300 180,350Q280,290 400,340V500H0Z', { fill: '#bfe3c0' }) + path('M0,390Q120,350 240,385Q330,360 400,380V500H0Z', { fill: '#a6d6a6' });
  const tree = (x, y, sc) => { let t = path(`M${x - 6 * sc},${y}L${x - 3 * sc},${y - 70 * sc}Q${x - 20 * sc},${y - 100 * sc} ${x - 34 * sc},${y - 110 * sc}M${x},${y - 60 * sc}Q${x + 16 * sc},${y - 90 * sc} ${x + 30 * sc},${y - 104 * sc}`, { fill: 'none', stroke: '#8a5a4a', 'stroke-width': 7 * sc, 'stroke-linecap': 'round' }) + path(`M${x - 7 * sc},${y}L${x - 4 * sc},${y - 70 * sc}L${x + 4 * sc},${y - 70 * sc}L${x + 7 * sc},${y}Z`, { fill: '#8a5a4a' }); const r = rng(Math.round(x)); for (let i = 0; i < 9; i++) t += circ(x + (r() - .5) * 110 * sc, y - 110 * sc + (r() - .5) * 60 * sc, (22 + r() * 18) * sc, { fill: i % 3 ? '#ffb7cf' : '#ffd1e1' }); return t; };
  s += tree(40, 380, 1.1) + tree(370, 370, 1.2) + tree(300, 350, .7);
  s += ground(440, '#95cf95', '#6aa86a');
  return s + falling(22, 21, () => path('M0,0q4,-6 8,0q-4,6 -8,0z', { fill: '#ffb7cf' })) + floorGlow(P);
});
sceneDef('starry', '星空之夜', ['fantasy', 'cool', 'elegant', 'party', 'winter'], P => {
  let s = `<defs>${lg(P + 'n', [[0, '#141a46'], [.6, '#3a2f7a'], [1, '#7a4f9e']])}${rg(P + 'm', [[0, '#fff7d6'], [1, '#fff7d6', 0]])}</defs><rect width="400" height="500" fill="url(#${P}n)"/>`;
  const r = rng(5);
  for (let i = 0; i < 70; i++) s += circ(r() * 400, r() * 380, .6 + r() * 1.4, { fill: '#fff', class: 'tw', style: `animation-delay:${(r() * 4).toFixed(1)}s` });
  s += circ(318, 92, 60, { fill: `url(#${P}m)`, opacity: .6 }) + circ(318, 92, 30, { fill: '#fff4c4' }) + circ(330, 84, 26, { fill: '#2a2a66' });
  s += path('M0,400Q80,340 170,380Q250,330 400,370V500H0Z', { fill: '#2a2457' }) + ground(440, '#1d1a40');
  return s + sparkles(10, 3, [0, 0, 400, 300], '#fff6c9') + floorGlow(P);
});
sceneDef('beach', '夏日海滩', ['summer', 'casual', 'sporty', 'nature'], P => {
  let s = `<defs>${lg(P + 's', [[0, '#5cc8f2'], [.6, '#bdeeff'], [1, '#fff4d6']])}</defs><rect width="400" height="500" fill="url(#${P}s)"/>`;
  s += circ(80, 90, 34, { fill: '#fff3a8' }) + circ(80, 90, 50, { fill: '#fff3a8', opacity: .3 });
  s += path('M0,300H400V400H0Z', { fill: '#3bb3d6' }) + path('M0,300H400V312H0Z', { fill: '#7fd6ee' });
  for (let y = 322; y < 390; y += 16) s += ln(`M${(y * 7) % 40},${y}q12,-6 24,0t24,0M${(y * 7) % 40 + 140},${y}q12,-6 24,0t24,0M${(y * 7) % 40 + 280},${y}q12,-6 24,0t24,0`, '#fff', 2, { opacity: .6 });
  s += path('M0,392Q200,370 400,392V500H0Z', { fill: '#f6dfa8' }) + path('M0,392Q100,384 200,390Q300,382 400,392', { fill: 'none', stroke: '#fff', 'stroke-width': 4, opacity: .8 });
  const palm = `M352,420Q346,340 360,280`;
  s += ln(palm, '#8a5a3a', 9) + [[-60, 20], [-20, -30], [30, -26], [60, 16], [0, 36]].map(([dx, dy]) => path(`M360,280Q${360 + dx / 2},${280 + dy / 2 - 20} ${360 + dx},${280 + dy}Q${360 + dx / 2},${280 + dy / 2} 360,282Z`, { fill: '#3fa34d', stroke: '#2a7a35', 'stroke-width': 2 })).join('');
  s += path('M40,412L44,380L90,372L86,404Z', { fill: '#ff6f91', opacity: .9 }) + ln('M60,390L64,440', '#fff', 3);
  return s + floorGlow(P);
});
sceneDef('room', '温馨卧室', ['cute', 'casual', 'sweet', 'winter'], P => {
  let s = `<defs>${lg(P + 'w', [[0, '#ffe9e1'], [1, '#ffd9cf']])}</defs><rect width="400" height="500" fill="url(#${P}w)"/>`;
  for (let x = 0; x < 400; x += 28) s += path(`M${x},0h12v380h-12z`, { fill: '#fff', opacity: .35 });
  s += path('M240,70h120v150h-120z', { fill: '#b8e4ff', stroke: '#fff', 'stroke-width': 8 }) + ln('M300,70V220M240,145H360', '#fff', 5) + circ(330, 110, 12, { fill: '#fff', opacity: .8 });
  s += path('M226,60Q244,140 230,236L252,236Q246,140 256,60Z', { fill: '#ff9fb6' }) + path('M374,60Q356,140 370,236L348,236Q354,140 344,60Z', { fill: '#ff9fb6' }) + ln('M220,60H380', '#c97a8a', 4);
  s += path('M40,90h70v56h-70z', { fill: '#fff', stroke: '#e8a7b4', 'stroke-width': 5 }) + circ(75, 118, 14, { fill: '#ffd166' }) + path('M52,138l16,-16l14,10l12,-14l12,20z', { fill: '#7cc37a' });
  s += path('M0,380H400V500H0Z', { fill: '#d9a77c' }); for (let x = -20; x < 400; x += 46) s += ln(`M${x},380L${x - 30},500`, '#c08a5c', 2);
  s += ell(200, 455, 150, 30, { fill: '#c7b8ff' }) + ell(200, 455, 130, 22, { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '6 5' });
  s += path('M24,380V300q0,-12 14,-12h20q14,0 14,12v80z', { fill: '#8bd17c', stroke: '#5a9a50', 'stroke-width': 2 }) + path('M30,380h36l-4,-34h-28z', { fill: '#e8a07a' });
  return s + sparkles(8, 4, [0, 0, 400, 300], '#fff');
});
sceneDef('city', '霓虹都市', ['street', 'cool', 'party', 'sporty'], P => {
  let s = `<defs>${lg(P + 'd', [[0, '#2b1a5a'], [.55, '#8a3fa0'], [1, '#ff9a76']])}</defs><rect width="400" height="500" fill="url(#${P}d)"/>`;
  const r = rng(8);
  const bld = (x, w, h, c) => { let b = path(`M${x},${400 - h}h${w}V400h${-w}z`, { fill: c }); for (let yy = 400 - h + 12; yy < 390; yy += 16) for (let xx = x + 6; xx < x + w - 8; xx += 12) if (r() > .45) b += path(`M${xx},${yy}h6v8h-6z`, { fill: r() > .5 ? '#ffe28a' : '#8af3ff', opacity: .85 }); return b; };
  s += bld(-10, 70, 230, '#2a1f4f') + bld(66, 60, 290, '#33275e') + bld(130, 70, 200, '#271d4a') + bld(206, 54, 260, '#33275e') + bld(266, 80, 210, '#2a1f4f') + bld(350, 60, 300, '#33275e');
  s += path('M80,170h40v18h-40z', { fill: 'none', stroke: '#ff5fa2', 'stroke-width': 3 }) + circ(230, 190, 12, { fill: 'none', stroke: '#5ff3ff', 'stroke-width': 3 }) + path('M290,230l10,-16l10,16z', { fill: 'none', stroke: '#ffe85f', 'stroke-width': 3 });
  s += path('M0,400H400V500H0Z', { fill: '#1f1838' }) + ln('M0,450H400', '#ff5fa2', 2, { opacity: .4 }) + ln('M0,470H400', '#5ff3ff', 2, { opacity: .3 });
  return s + floorGlow(P);
});
sceneDef('forest', '魔法森林', ['nature', 'fantasy', 'cute', 'autumn'], P => {
  let s = `<defs>${lg(P + 'f', [[0, '#2f6f6a'], [.6, '#5fa88a'], [1, '#c8e8b0']])}${rg(P + 'ff', [[0, '#fffbb0'], [1, '#fffbb0', 0]])}</defs><rect width="400" height="500" fill="url(#${P}f)"/>`;
  const tree = (x, h, w, c) => path(`M${x - 5},400V${400 - h * .4}h10V400z`, { fill: '#5a3e2e' }) + path(`M${x},${400 - h}L${x + w},${400 - h * .35}H${x - w}Z`, { fill: c }) + path(`M${x},${400 - h * .8}L${x + w * 1.2},${400 - h * .15}H${x - w * 1.2}Z`, { fill: c });
  s += tree(30, 300, 40, '#2a5a4e') + tree(120, 240, 34, '#336b58') + tree(300, 280, 38, '#2a5a4e') + tree(380, 250, 36, '#336b58');
  s += ground(420, '#7cbf6a', '#4f9a4a');
  const shroom = (x, y, sc, c) => path(`M${x - 4 * sc},${y}v${-12 * sc}h${8 * sc}v${12 * sc}z`, { fill: '#fff4e0' }) + path(`M${x - 14 * sc},${y - 10 * sc}Q${x},${y - 30 * sc} ${x + 14 * sc},${y - 10 * sc}Z`, { fill: c }) + circ(x - 5 * sc, y - 16 * sc, 2 * sc, { fill: '#fff' }) + circ(x + 5 * sc, y - 18 * sc, 1.6 * sc, { fill: '#fff' });
  s += shroom(60, 440, 1.4, '#e8485f') + shroom(84, 446, 1, '#ff8fab') + shroom(340, 444, 1.3, '#9b6ff0');
  const r = rng(12);
  for (let i = 0; i < 16; i++) { const x = r() * 400, y = 120 + r() * 300; s += circ(x, y, 9, { fill: `url(#${P}ff)`, class: 'flt', style: `animation-delay:${(r() * 4).toFixed(1)}s` }) + circ(x, y, 2, { fill: '#fffbb0', class: 'tw', style: `animation-delay:${(r() * 3).toFixed(1)}s` }); }
  return s + floorGlow(P);
});
sceneDef('runway', '时装T台', ['elegant', 'party', 'cool', 'classic'], P => {
  let s = `<defs>${lg(P + 'c', [[0, '#5a0f2a'], [1, '#2a0716']])}${lg(P + 'sp', [[0, '#fff6d6', .55], [1, '#fff6d6', 0]])}</defs><rect width="400" height="500" fill="url(#${P}c)"/>`;
  for (let x = 0; x < 400; x += 26) s += path(`M${x},0Q${x + 13},200 ${x},420`, { fill: 'none', stroke: '#7a1a3c', 'stroke-width': 10, opacity: .6 });
  s += path('M0,0H400V40Q200,70 0,40Z', { fill: '#8a1f3d' }) + ln('M0,40Q200,70 400,40', '#f2c75c', 3);
  s += path('M130,0L60,440H340L270,0Z', { fill: `url(#${P}sp)`, opacity: .8 });
  s += path('M0,400H400V500H0Z', { fill: '#1a0610' }) + path('M120,400H280L340,500H60Z', { fill: '#2e2a33' }) + ln('M120,400L60,500M280,400L340,500', '#f2c75c', 2);
  for (let i = 0; i < 6; i++) { s += circ(120 - i * 11, 410 + i * 18, 2.4, { fill: '#fff6c9', class: 'tw', style: `animation-delay:${i * .3}s` }) + circ(280 + i * 11, 410 + i * 18, 2.4, { fill: '#fff6c9', class: 'tw', style: `animation-delay:${i * .3 + .15}s` }); }
  return s + sparkles(14, 7, [0, 60, 400, 300], '#ffe9a8');
});
sceneDef('snow', '冬日雪景', ['winter', 'cute', 'nature', 'classic'], P => {
  let s = `<defs>${lg(P + 'w', [[0, '#a9c9f0'], [.7, '#e6f0ff'], [1, '#ffffff']])}</defs><rect width="400" height="500" fill="url(#${P}w)"/>`;
  const pine = (x, y, sc) => path(`M${x},${y - 120 * sc}L${x + 34 * sc},${y - 60 * sc}H${x + 18 * sc}L${x + 46 * sc},${y}H${x - 46 * sc}L${x - 18 * sc},${y - 60 * sc}H${x - 34 * sc}Z`, { fill: '#3f7a6a' }) + path(`M${x},${y - 120 * sc}L${x + 16 * sc},${y - 92 * sc}Q${x},${y - 84 * sc} ${x - 16 * sc},${y - 92 * sc}Z`, { fill: '#fff' }) + path(`M${x - 4 * sc},${y}h${8 * sc}v${14 * sc}h${-8 * sc}z`, { fill: '#6b4a3a' });
  s += path('M0,330Q100,290 220,320Q320,290 400,310V500H0Z', { fill: '#dbe8f8' });
  s += pine(46, 380, 1.3) + pine(110, 360, .8) + pine(330, 370, 1.1) + pine(386, 386, .9);
  s += ground(420, '#ffffff', '#c6d6ee');
  return s + falling(40, 31, r => circ(0, 0, 1.4 + r() * 2.6, { fill: '#fff' }), 'fall snowf') + floorGlow(P);
});
sceneDef('candy', '糖果乐园', ['cute', 'sweet', 'fantasy', 'party'], P => {
  let s = `<defs>${lg(P + 'c', [[0, '#bfefff'], [.6, '#ffe0f4'], [1, '#fff3c9']])}</defs><rect width="400" height="500" fill="url(#${P}c)"/>`;
  const rb = ['#ff9aa2', '#ffcf8a', '#fff2a0', '#b5ead7', '#a0c4ff', '#cdb4ff'];
  rb.forEach((c, i) => s += path(`M${-20 + i * 9},380A${220 - i * 9},${220 - i * 9} 0 0,1 ${420 - i * 9},380`, { fill: 'none', stroke: c, 'stroke-width': 9, opacity: .7 }));
  const cloud = (x, y, sc) => g(circ(0, 0, 22) + circ(24, -8, 26) + circ(50, 0, 20) + path('M-22,0h72v16h-72z'), { fill: '#fff', transform: `translate(${x},${y}) scale(${sc})`, class: 'drift' });
  s += cloud(40, 90, 1) + cloud(270, 60, .8);
  const lolly = (x, y, c) => ln(`M${x},${y}V${y + 120}`, '#fff', 5) + circ(x, y, 26, { fill: c, stroke: '#fff', 'stroke-width': 4 }) + path(`M${x},${y}m-18,0a18,18 0 0,1 18,-18a12,12 0 0,1 12,12a8,8 0 0,1 -8,8`, { fill: 'none', stroke: '#fff', 'stroke-width': 4 });
  s += lolly(54, 300, '#ff8fab') + lolly(350, 290, '#7ec4ff') + lolly(310, 340, '#ffd166');
  s += ground(420, '#ffd1e6', '#ff9fc8');
  return s + sparkles(16, 6, [0, 0, 400, 380], '#fff') + floorGlow(P);
});
sceneDef('campus', '常春藤校园', ['preppy', 'classic', 'vintage', 'autumn', 'office'], P => {
  const { ctx, nl, p, l, pen, sh, cel, within, grad, rad, rect, pile, ivyLeaf, mapleLeaf, mapleVeins, foliage, clump, clumpD, bricks, arch, quoins, blades, cloud, done } = sceneKit(P);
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
  s += falling(9, 41, r => path(mapleLeaf(0, 0, 4.6 + r() * 2, 0), { fill: ['#e08a3a', '#c95d34', '#eab04c'][Math.floor(r() * 3)], stroke: '#8a4a30', 'stroke-width': .6 }));
  return done(s);
});
sceneDef('workshop', '复古工坊', ['workwear', 'vintage', 'casual', 'cool'], P => {
  let s = `<defs>${lg(P + 'w', [[0, '#7a5232'], [1, '#5a3a24']])}${rg(P + 'l', [[0, '#ffe9b0', .7], [1, '#ffe9b0', 0]])}</defs><rect width="400" height="500" fill="url(#${P}w)"/>`;
  for (let x = 0; x < 400; x += 40) s += ln(`M${x},0V380`, '#4a2e1c', 2, { opacity: .6 });
  s += path('M40,60h130v100h-130z', { fill: '#c9a87a', stroke: '#4a2e1c', 'stroke-width': 3 });
  let peg = ''; for (let x = 50; x < 170; x += 14) for (let y = 70; y < 160; y += 14) peg += circ(x, y, 1.4, { fill: '#7a5a3a' }); s += peg;
  s += ln('M70,80V140M66,80h8', '#8a8f99', 4) + path('M100,78h12v40h-12z', { fill: '#c8433a' }) + ln('M140,76l10,60', '#8a8f99', 4) + circ(150, 140, 7, { fill: 'none', stroke: '#8a8f99', 'stroke-width': 3 });
  s += path('M240,60h120v70h-120z', { fill: '#2f4e8a', stroke: '#e8d9b8', 'stroke-width': 4 }) + path('M256,84h88M256,100h60', { stroke: '#e8d9b8', 'stroke-width': 5 }) + circ(330, 104, 10, { fill: '#c8433a', stroke: '#e8d9b8', 'stroke-width': 3 });
  s += circ(200, 30, 90, { fill: `url(#${P}l)` }) + ln('M200,0V24', '#2a1a10', 2) + path('M188,24h24l6,14h-36z', { fill: '#3a4a3a' }) + circ(200, 42, 6, { fill: '#fff3c4' });
  s += path('M0,380H400V500H0Z', { fill: '#6b5a48' }) + path('M260,300h130v80h-130z', { fill: '#a8774a', stroke: '#4a2e1c', 'stroke-width': 3 }) + path('M250,292h150v12h-150z', { fill: '#c08a5a', stroke: '#4a2e1c', 'stroke-width': 3 });
  s += path('M20,320h60v60h-60z', { fill: '#c8433a', stroke: '#4a2e1c', 'stroke-width': 3 }) + path('M30,306h40v14h-40z', { fill: '#a33', stroke: '#4a2e1c', 'stroke-width': 3 });
  return s + floorGlow(P);
});
sceneDef('newyear', '新春庙会', ['chinese', 'party', 'winter', 'fantasy'], P => {
  let s = `<defs>${lg(P + 'r', [[0, '#7a0e1c'], [.6, '#c41f30'], [1, '#ff8a5c']])}</defs><rect width="400" height="500" fill="url(#${P}r)"/>`;
  const fw = (x, y, c) => { let f = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; f += ln(`M${x + Math.cos(a) * 8},${y + Math.sin(a) * 8}L${x + Math.cos(a) * 30},${y + Math.sin(a) * 30}`, c, 2.4); } return g(f, { class: 'tw' }); };
  s += fw(80, 90, '#ffd166') + fw(320, 70, '#ffb3c8') + fw(240, 150, '#fff3c4');
  s += path('M0,40Q200,90 400,40', { fill: 'none', stroke: '#3a1a10', 'stroke-width': 2 });
  for (const [x, y] of [[40, 58], [120, 72], [200, 78], [280, 72], [360, 58]]) s += ln(`M${x},${y - 6}V${y + 6}`, '#3a1a10', 2) + ell(x, y + 26, 20, 18, { fill: '#e0242f', stroke: '#8a1018', 'stroke-width': 2 }) + path(`M${x - 10},${y + 6}h20v4h-20zM${x - 10},${y + 42}h20v4h-20z`, { fill: '#f2c75c' }) + ln(`M${x},${y + 46}v12`, '#f2c75c', 2);
  s += path('M0,380H400V500H0Z', { fill: '#8a1a24' }) + path('M0,380H400V392H0Z', { fill: '#f2c75c', opacity: .8 });
  return s + sparkles(20, 17, [0, 0, 400, 360], '#ffe9a8') + floorGlow(P);
});
