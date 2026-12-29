/* ===== shop.js — the shop: customers (guests.js) come in one at a time, get dressed from the rail, leave with a photo =====
   A visit: enter -> try pieces on, reading the ears and tail (body language: shop.css) -> mirror -> how it went.
   The cup of tea on the side table is the customer's patience: one sip per new piece.
   A day: parcels on the podium (gifts.js) -> three customers -> closing time -> the van with three crates, one of them for
   tomorrow's rail (crates.js). On the later days the customers are regulars, in what you dressed them in last time.
   Progress is kept apart from the dress-up save: { v, day, i, shots: { visit: { wear, pose, hearts, extra, look } },
   gifts: [unpacked], crates: { day: crate }, tape, last: the visit the children draw }.
   ui.js starts it with SHOP_UI.init(api) and switches between the shop and free dressing with show() / hide(). */
const SHOP_UI = (() => {
  const $ = q => document.querySelector(q), copy = o => JSON.parse(JSON.stringify(o));
  const KEY = 'fluffy-atelier-v1-shop', INK = '#4a2e26';
  const TICK = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2,7.5L5.5,11.5L13,1.5" fill="none" stroke="#9c3f45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const heart = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12,21C4,15 2,11 2,7.6C2,4.6 4.4,2.6 7,2.6C9.2,2.6 11,3.8 12,6C13,3.8 14.8,2.6 17,2.6C19.6,2.6 22,4.6 22,7.6C22,11 20,15 12,21Z" fill="${on ? '#d8505a' : '#efe2c8'}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const wide = window.matchMedia ? matchMedia('(min-width:900px),(min-width:560px) and (max-height:560px)') : { matches: false };
  const large = window.matchMedia ? matchMedia('(min-width:900px) and (min-height:561px)') : { matches: false };
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let api = {}, P = null;                    // what ui.js lends us (sounds, music, toast…); progress
  let G = null, S = null;                    // the customer, and the character being drawn
  let tried, found, warmed, busy = true, replay = false, phase = 'sign', seq = 0;
  let moodT = 0, waverT = 0, waverOf = '', timers = [], teased = false, tagsOf = {}, choice = '', kid = -1;
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const stopAll = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(moodT); clearTimeout(waverT); };
  const guest = id => GUESTS.find(g => g.id === id);
  const nameOf = g => DEFAULT_NAMES[g.species];

  /* ---------- progress ---------- */
  const dayOf = id => DAYS.findIndex(d => d.includes(id)), cratesOf = d => CRATES.filter(c => c.day === d), wishes = g => g.wants.filter(w => !w.lie);
  const has = id => P.gifts.includes(id), happy = q => !!q && q.hearts.every(Boolean);
  /* the thank-you parcels that have come: every wish of a first visit met, and a night gone by */
  const waiting = () => GIFTS.filter(q => !has(q.id) && happy(P.shots[q.id]) && P.day > dayOf(q.id));
  const lookOf = (id, key) => key === 'base' ? guest(id).look : (CRATES.find(c => c.id === key && c.looks[id]) || { looks: {} }).looks[id];
  function load() {
    const fresh = { v: 1, day: 0, i: 0, shots: {}, gifts: [], crates: {}, tape: 0, last: '' };
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!p || typeof p !== 'object') return fresh;
      const n = v => Number.isInteger(v) && v >= 0 ? v : 0;
      const out = Object.assign(fresh, { day: Math.min(n(p.day), DAYS.length), i: n(p.i) });
      if (out.day < DAYS.length && out.i >= DAYS[out.day].length) { out.day++; out.i = 0; }
      for (const g of GUESTS) {
        const q = p.shots && p.shots[g.id]; if (!q || !q.wear || typeof q.wear !== 'object') continue;
        const wear = {};
        for (const s in q.wear) { const w = q.wear[s]; if (ITEM_INDEX[s] && w && ITEM_INDEX[s][w.id]) wear[s] = Object.assign({ id: w.id }, /^#[0-9a-f]{6}$/i.test(w.c1) ? { c1: w.c1 } : {}); }
        const look = q.look === true ? 'base' : typeof q.look === 'string' && lookOf(g.id, q.look) ? q.look : '';   // (at first there was one look per customer)
        out.shots[g.id] = { wear, pose: POSES.some(x => x.id === q.pose) ? q.pose : 'stand', hearts: wishes(g).map((w, i) => !!(q.hearts && q.hearts[i])), extra: !!q.extra, look };
      }
      if (Array.isArray(p.gifts)) out.gifts = GIFTS.map(q => q.id).filter(id => p.gifts.includes(id));
      for (const c of CRATES) if (p.crates && p.crates[c.day] === c.id) out.crates[c.day] = c.id;
      if (out.gifts.includes('tuanzi') && SONGS[p.tape]) out.tape = +p.tape;
      out.last = out.shots[p.last] ? p.last : DAYS.flat().filter(id => out.shots[id]).pop() || '';
      return out;
    } catch (e) { return fresh; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* storage unavailable: play on without saving */ } }
  const score = q => q ? q.hearts.filter(Boolean).length * 10 + (q.extra ? 1 : 0) + (q.look ? 1 : 0) : -1;

  /* ---------- the room ---------- */
  let geo = null;
  function layout() {
    const st = $('#shStage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return;
    const k = Math.max(w / SHOP.w, h / SHOP.h), x0 = (w - SHOP.w * k) / 2, y0 = h - SHOP.h * k;
    // ears are half the story: a customer is never drawn so tall that they end up behind the speech bubble
    const say = $('#shSay'), under = say.offsetTop + Math.max(72, say.offsetHeight) + 20;
    const gs = clamp((y0 + 696 * k - under) / (702 * k), .3, .79);
    geo = { w, h, k, x0, y0, gs };
    // the order slip hangs in the space left of the customer: five characters wide in Chinese, as wide as fits in the others
    const side = w / 2 - 137 * gs * k, five = Math.ceil(5 * parseFloat(getComputedStyle($('#shSlip')).fontSize) + 45);
    const sw = Math.round(LANG === 'zh' ? (large.matches ? 146 : five) : clamp(side - 20, 116, large.matches ? 168 : wide.matches ? 150 : 128)), sl = Math.round(Math.max(large.matches ? 12 : 7, side - sw - 20));
    for (const [n, v] of [['--k', k], ['--x0', x0 + 'px'], ['--y0', y0 + 'px'], ['--gs', gs.toFixed(4)], ['--under', under + 'px'], ['--sw', sw + 'px'], ['--sl', sl + 'px']]) st.style.setProperty(n, v);
  }
  /* the room, or the alley behind it, stays as it is for a while: it is drawn once into a bitmap the size of the stage */
  let setKey = '';
  /* the wood of the wardrobe, once */
  function panel() { for (const k of ['back', 'grain', 'lie', 'crest']) $('#shop').style.setProperty('--w-' + k, `url("${svgURL(woodTile(k))}")`); }
  const outside = () => $('#shop').classList.contains('alley');
  function paintSet() {
    if (!geo) return;
    const { w, h, k, x0, y0 } = geo, dpr = Math.min(window.devicePixelRatio || 1, 2.5), key = [outside(), w, h, dpr].join();
    if (key === setKey) return; setKey = key;
    const box = [-x0 / k, -y0 / k, w / k, h / k].map(r1).join(' ');
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    paintOnce(outside() ? alleyScene('aly', { viewBox: box, wh: [W, H] }) : shopScene('shp', SHOP_DAY, { viewBox: box, wh: [W, H] }), W, H, el => { if (key === setKey) $('#shSet').replaceChildren(el); });
  }
  const at = ([x, y]) => { const q = geo.gs; return [450 + (x - 200) * q, 698 - 712 * q + y * q]; };            // character units -> room units
  const px = p => { const [x, y] = at(p); return [geo.x0 + x * geo.k, geo.y0 + y * geo.k]; };                     // -> stage pixels

  /* ---------- the customer ---------- */
  const SPOT = { hat: [200, 90], glasses: [200, 214], face: [200, 240], neck: [200, 312], top: [200, 370], outer: [200, 380], acc: [200, 400], dress: [200, 460], bottom: [200, 520], shoes: [200, 690], held: [262, 430], back: [200, 360] };
  /* where the tail goes in a mood */
  const tailIn = (sp, m) => { const fam = FAMILY[sp]; return (fam === 'feline' && (m === 'like' || m === 'love')) || (fam === 'deer' && m === 'bad') ? 'up' : fam === 'deer' && (m === 'like' || m === 'love') ? 'out' : ''; };
  const withFeel = (st, feel, tail) => { const f = feel ? FEELS[feel] : null; Object.assign(st, { feel: f, tailUp: tail === 'up', tailOut: tail === 'out' }); if (f && f.eyes) st.eyes.style = f.eyes; return st; };
  const bodyOf = (g, wear) => { const p = SPECIES[g.species].pals[g.pal]; return { species: g.species, fur: copy(p), body: g.body, pose: 'stand', expr: 'smile', eyes: { style: g.eyes, color: p.eye }, hair: { id: 'none', color: p.hair }, backHair: { id: 'none' }, wear: copy(wear), tail: '' }; };
  function paintGuest(feel) { $('#shBody').innerHTML = renderCharacter(withFeel(copy(S), feel, S.tail), { id: 'sg' + (seq++ % 2) }); }
  /* small comic marks beside the ears, tail or feet, so the body language reads at a glance; character units */
  const arc = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const drop = '<path d="M318,138C326,150 331,158 331,166A13,13 0 0,1 305,166C305,158 310,150 318,138Z" fill="#cfe6ee" stroke="#4a2e26" stroke-width="2.6" stroke-linejoin="round"/><path d="M311,166Q312,173 318,174" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>';
  const quiz = (x, y) => arc(`M${x},${y}q-2,-15 12,-15q14,1 12,14q-1,9 -12,13v9`, 4) + `<circle cx="${x + 12}" cy="${y + 34}" r="3.2" fill="${INK}"/>`;
  const puff = (x, y, k) => `<path d="M${x},${y}c${-4 * k},${-7 * k} ${7 * k},${-11 * k} ${10 * k},${-5 * k}c${6 * k},${-5 * k} ${14 * k},${2 * k} ${9 * k},${7 * k}c${3 * k},${6 * k} ${-8 * k},${9 * k} ${-11 * k},${4 * k}c${-4 * k},${3 * k} ${-11 * k},0 ${-8 * k},${-6 * k}z" fill="#fffaf0" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const MARKS = {
    dog: { like: arc('M66,664Q48,652 40,630') + arc('M44,560Q40,546 44,530'), love: arc('M72,676Q48,664 36,636') + arc('M58,692Q32,678 18,646', 2.8) + arc('M34,556Q28,536 34,516') + arc('M18,560Q10,536 18,512', 2.8) },
    feline: { love: arc('M66,300Q60,290 66,280') + arc('M54,304Q46,290 54,276', 2.8) + arc('M106,286Q112,276 106,266') + arc('M118,290Q126,276 118,262', 2.8), bad: arc('M38,470Q28,452 32,432') + arc('M24,476Q12,452 18,426', 2.8) + arc('M66,556Q50,552 40,540') },
    tiger: { love: puff(270, 272, 1.05) + puff(300, 254, .75), waver: quiz(312, 96) },
    bunny: { bad: arc('M120,700L100,706') + arc('M118,686L96,682') + arc('M124,714L112,726'), love: arc('M112,560Q100,548 102,530') + arc('M288,560Q300,548 298,530') + arc('M96,566Q80,548 84,524', 2.8) + arc('M304,566Q320,548 316,524', 2.8), waver: quiz(338, 40) },
    deer: { bad: arc('M60,372L46,356') + arc('M52,398L32,394') + arc('M84,360L80,340'), like: arc('M70,502Q62,512 64,526') + arc('M112,544Q104,552 94,552'), love: arc('M72,496Q62,508 64,526') + arc('M58,490Q46,508 50,530', 2.8) + arc('M116,542Q106,553 92,552') + arc('M120,556Q106,569 88,566', 2.8) },
    bear: { like: arc('M98,60Q92,50 98,40') + arc('M302,60Q308,50 302,40'), love: arc('M94,66Q84,50 94,34') + arc('M80,70Q68,50 80,30', 2.8) + arc('M306,66Q316,50 306,34') + arc('M320,70Q332,50 320,30', 2.8) },
    any: { bad: drop, wow: arc('M200,-2V-26', 4.4) + arc('M160,6L148,-14', 4) + arc('M240,6L252,-14', 4) },
  };
  function marksIn(sp, m) {
    const fam = MARKS[FAMILY[sp]] || {}, own = MARKS[sp] || {}, stressed = m === 'bad' && ['dog', 'bear'].includes(FAMILY[sp]);
    const q = (fam[m] || '') + (own !== fam && own[m] || '') + (m === 'wow' || stressed ? MARKS.any[m] : '');
    return q ? `<svg viewBox="0 0 400 720" aria-hidden="true">${q}</svg>` : '';
  }
  const MOOD_TEXT = () => ({ like: L('有点喜欢'), love: L('喜欢得不得了'), meh: L('没什么反应'), bad: L('不太自在'), wow: L('吓了一跳'), waver: L('拿不定主意') });
  const bodyClass = (sp, m) => `f-${FAMILY[sp]} s-${sp} m-${m}`;
  /* m: a mood of FEELS; the family decides what the body does with it. stay: hold it instead of calming down */
  function mood(m, stay) {
    const el = $('#shGuest'), swap = G.face && G.face[m]; S.tail = tailIn(G.species, m);
    paintGuest(m === 'idle' ? '' : swap || m);
    el.className = 'at sh-guest ' + bodyClass(G.species, m);
    $('#shMarks').innerHTML = marksIn(G.species, m); $('#shMood').textContent = m === 'idle' ? '' : '（' + MOOD_TEXT()[m] + '）';
    clearTimeout(moodT);
    if (!stay && m !== 'idle') moodT = setTimeout(() => mood('idle'), m === 'waver' ? 9000 : 5600);
  }
  function sparkle([x, y], n) {
    if (calm()) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div'), a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 44;
      el.className = 'spark'; el.style.cssText = `left:${x}px;top:${y}px;--dx:${r1(Math.cos(a) * d)}px;--dy:${r1(Math.sin(a) * d)}px`;
      el.innerHTML = `<svg viewBox="0 0 20 20"><path d="${starD(10, 10, 10, .3, 4)}" fill="${['#ffd97a', '#ffffff', '#e98a8a'][i % 3]}"/></svg>`;
      $('#shStage').appendChild(el); setTimeout(() => el.remove(), 900);
    }
  }
  function nudge() { const b = $('#shBody'); b.classList.remove('put'); void b.offsetWidth; b.classList.add('put'); }
  function say(t) { $('#shLine').textContent = t; }

  /* ---------- order slip, tea ---------- */
  function slip(fresh) {
    $('#shSlip ol').innerHTML = G.wants.map(w => {
      const known = w.open || found.has(w.id), lie = w.lie && found.has(w.lie), ok = known && !w.lie && tried.size && w.ok(S.wear);
      return `<li class="${known ? '' : 'q'}${lie ? ' lie' : ''}${w.id === fresh ? ' new' : ''}"><i>${ok ? TICK : ''}</i><span>${known ? esc(w.text) : '……'}</span></li>`;
    }).join('');
  }
  const sips = () => G.tea + (has('keke') ? 2 : 0);            // with a stool to sit on, a cup lasts longer
  function cup(sip) {
    const left = Math.max(0, sips() - tried.size) / sips(), y = r1(19 + (1 - left) * 29), line = SHOP_DAY.ink;
    const body = 'M10,19H47Q47,44 36,50H21Q10,44 10,19Z';
    $('#shCup').innerHTML = `<svg viewBox="0 0 58 60" role="img" aria-label="${L('还剩 {0} 口茶', Math.max(0, sips() - tried.size))}">${left > .2 ? '<g class="steam"><path d="M22,12c-5,-5 4,-7 0,-12M33,12c-5,-5 4,-7 0,-12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>' : ''}
      <path d="M4,53Q29,62 54,53Q52,48 29,48Q6,48 4,53Z" fill="#fffaf0" stroke="${line}" stroke-width="1.8"/><path d="M45,26q11,-2 10,7q-1,8 -13,8" fill="none" stroke="${line}" stroke-width="6"/><path d="M45,26q11,-2 10,7q-1,8 -13,8" fill="none" stroke="#fffaf0" stroke-width="2.6"/>
      <clipPath id="shCupC"><path d="${body}"/></clipPath><path d="${body}" fill="#fffaf0"/>
      <g clip-path="url(#shCupC)"><rect x="6" y="${y}" width="46" height="40" fill="#c9743c"/><rect x="6" y="${y}" width="46" height="4" fill="#e39a5c"/><path d="M38,16H52V52H33Z" fill="${SHADOW_TINT}" style="${MULTIPLY}"/></g><path d="${body}" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round"/></svg>`;
    if (sip) { const c = $('#shCup'); c.classList.remove('sip'); void c.offsetWidth; c.classList.add('sip'); }
  }

  /* ---------- the wardrobe ---------- */
  const LAID = { shoes: .54, hat: .44, neck: .72, glasses: .4, held: .74, acc: .74, face: .9, back: .3 };
  let ruler = null;
  const textW = t => { ruler = ruler || document.createElement('canvas').getContext('2d'); ruler.font = (large.matches ? 12.5 : 11) + 'px "PingFang SC","Noto Sans SC",sans-serif'; return ruler.measureText(t).width; };
  const pieces = str => str.split(' ').map(q => q.split(':'));
  function ware([slot, id], hung, u) {
    const r = wareSVG(slot, { id }), name = ITEM_INDEX[slot][id].name, peg = slot === 'neck';
    const k = hung ? Math.min((slot === 'dress' ? .77 : 1) * u, 320 * u / r.h) : Math.min(LAID[slot] * u / .435, (peg ? 128 : 143) * u / r.h);
    const w = Math.round(r.w * k), h = Math.round(r.h * k), size = `<svg width="${w}" height="${h}" `;
    const cls = (peg ? ' peg' : '') + (G.fresh.has(slot + ':' + id) ? ' fresh' : '');
    return { slot, id, name, w: Math.max(hung ? 186 * u : 156 * u, w + (hung ? -4 : 12), textW(name) + 10),
      html: cw => `<button class="ware${cls}" style="width:${r1(cw)}px" data-s="${slot}" data-i="${id}" aria-pressed="false" aria-label="${esc(name)}"><span class="on">${r.svg.replace('<svg ', size)}</span>${hung ? `<span class="off">${bareHanger(slot, id).replace('<svg ', size)}</span>` : ''}</button>` };
  }
  /* one long rail and one long shelf to swipe along (phones), or as many rows as fit the wall (wide screens) */
  let rackKey = '';
  function buildRack() {
    const el = $('#shRack'), W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const key = [G.id, G.rail, G.shelf, wide.matches, W, H].join(); if (key === rackKey) { sync(); return; }
    rackKey = key;
    const A = pieces(G.rail), B = pieces(G.shelf), LINE = 17, BAR = 13;
    const fill = (cells, max) => { const rows = [[]]; let x = 0; for (const c of cells) { if (x + c.w > max && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(c); x += c.w; } return rows; };
    // as few rows as possible, all about equally full
    const wrap = (cells, max) => { let rows = fill(cells, max); for (let m = max - 8, q; m > 0 && (q = fill(cells, m)).length === rows.length; m -= 8) rows = q; return rows; };
    let u, a, b, hang, lay;
    const measure = v => { u = v; hang = Math.round(320 * u + 14); lay = Math.round(170 * u); };
    if (wide.matches) {
      for (measure(.78); ; measure(u - .03)) {
        a = wrap(A.map(q => ware(q, true, u)), W - 24); b = wrap(B.map(q => ware(q, false, u)), W - 24);
        if (u < .37 || BAR + a.length * (hang + LINE) + b.length * (lay + LINE + 2) <= H) break;
      }
    } else {
      measure((H - BAR - LINE * 2 - 2 - 14) / 490);
      a = [A.map(q => ware(q, true, u))]; b = [B.map(q => ware(q, false, u))];
    }
    const total = r => r.reduce((x, c) => x + c.w, 0);
    let broad = Math.max(...[...a, ...b].map(total), W - 24);
    // a row to swipe along ends in the middle of a piece, so it is plain that there is more of it
    if (!wide.matches && broad > W) {
      const cut = (r, to) => { const add = (to - total(r)) / r.length; let x = 0; for (const c of r) { if (x + c.w + add > W - 12) return (W - 12 - x) / (c.w + add); x += c.w + add; } return 1; };
      const off = f => Math.max(0, .42 - f, f - .74), cost = e => off(cut(a[0], broad + e)) + off(cut(b[0], broad + e)) + e * .0004;
      let best = 0; for (let e = 4; e <= 240; e += 4) if (cost(e) < cost(best)) best = e;
      broad += best;
    }
    const spread = rows => rows.forEach(r => { const add = (broad - total(r)) / r.length; if (rows.length === 1 || r === rows[0] || add < 60 * u) r.forEach(c => { c.w += add; }); });
    spread(a); spread(b);
    const labels = r => r.map(c => `<span data-n="${c.slot}:${c.id}" style="width:${r1(c.w)}px">${esc(c.name)}</span>`).join('');
    const inner = $('#shInner');
    inner.style.setProperty('--hang', hang + 'px'); inner.style.setProperty('--lay', lay + 'px');
    inner.innerHTML = a.map(r => `<div class="hung"><div class="pole"></div>${r.map(c => c.html(c.w)).join('')}</div><div class="board">${labels(r)}</div>`).join('')
      + b.map(r => `<div class="laid">${r.map(c => c.html(c.w)).join('')}</div><div class="board low">${labels(r)}</div>`).join('');
    // what is left of a tall wardrobe is drawers
    const rest = H - BAR - a.length * (hang + LINE) - b.length * (lay + LINE + 2);
    if (wide.matches && rest > 54) inner.insertAdjacentHTML('beforeend', `<div class="chest" style="height:${Math.floor(rest)}px" aria-hidden="true">${'<i></i>'.repeat(rest > 150 ? 4 : 2)}</div>`);
    $('#shScroll').scrollLeft = 0; $('#shScroll').scrollTop = 0;
    sync();
  }
  const wearing = (slot, id) => !!(S.wear[slot] && S.wear[slot].id === id);
  function sync() {
    document.querySelectorAll('#shInner .ware').forEach(b => {
      const on = wearing(b.dataset.s, b.dataset.i), tag = has('ahui') && tagsOf[G.id] && tagsOf[G.id][b.dataset.s + ':' + b.dataset.i] || ''; b.setAttribute('aria-pressed', on);
      if ((b.dataset.tag || '') !== tag) { b.dataset.tag = tag; const old = b.querySelector('.wool'); if (old) old.remove(); if (tag) b.insertAdjacentHTML('beforeend', `<span class="wool"><svg viewBox="-13 -21 26 34" role="img" aria-label="${tag === 'yes' ? L('有点喜欢') : tag === 'no' ? L('不太自在') : L('没什么反应')}">${woolTag(tag)}</svg></span>`); }
      const t = document.querySelector(`#shInner [data-n="${b.dataset.s}:${b.dataset.i}"]`); if (t) t.classList.toggle('sel', on);
    });
  }

  /* ---------- trying on ---------- */
  /* what they thought of a piece stays on its hanger, once there are tags for it (the wolf's grandmother knits them) */
  const TAG = { like: 'yes', love: 'yes', meh: 'so', wow: 'so', bad: 'no' };
  const note1 = (key, m) => { if (TAG[m] && !key.endsWith(':off')) (tagsOf[G.id] = tagsOf[G.id] || {})[key] = TAG[m]; };
  function react(line, key) {
    clearTimeout(waverT); waverOf = ''; note1(key, line.m);
    say(line.t); mood(line.m);
    api.play({ like: 'happy', love: 'love', bad: 'sad', wow: 'huh', waver: 'hmm', meh: 'tap' }[line.m]); api.buzz();
    if (line.m === 'waver' && !warmed.has(key)) { waverOf = key; waverT = setTimeout(() => warm(line, key), 4600); }
    else learn(line.k);
  }
  /* she could not decide; the piece stayed on, and now she can */
  function warm(line, key) {
    waverOf = ''; warmed.add(key); if (phase !== 'try' || busy) return;
    const [slot, id, off] = key.split(':'); if (off ? S.wear[slot] : !wearing(slot, id)) return;
    note1(key, 'love'); sync(); say(line.then); mood(G.species === 'tiger' ? 'like' : 'love'); api.play('love'); learn(line.k);
    sparkle(px(SPOT[slot] || [200, 360]), 10);
  }
  function learn(k) {
    if (!k) { slip(); return; }
    const w = G.wants.find(q => q.id === k), fresh = !found.has(k) && !w.open; found.add(k); slip(fresh ? k : '');
    if (fresh) api.play('ding');
  }
  /* what they came in stays with them unless it is laid out on the rail too */
  const onRack = (slot, id) => (' ' + G.rail + ' ' + G.shelf + ' ').includes(` ${slot}:${id} `);
  const own = slot => G.wear[slot] && !onRack(slot, G.wear[slot].id) ? copy(G.wear[slot]) : null;
  const giveBack = slot => { const w = own(slot); if (w) S.wear[slot] = w; else delete S.wear[slot]; };
  function takeOff(slot, id) {
    giveBack(slot);
    if (slot === 'dress') { giveBack('top'); giveBack('bottom'); }
    if (waverOf === slot + ':' + id) { clearTimeout(waverT); waverOf = ''; }
    const line = G.off && G.off[id] || (G.brought && G.brought.has(slot + ':' + id) ? { m: 'meh', t: G.drop } : null); api.play('swish'); sync(); nudge();
    if (line) react(line, `${slot}:${id}:off`); else { mood('idle'); slip(); }
  }
  function putOn(slot, id) {
    const before = waverOf;
    if (slot === 'dress') { delete S.wear.top; delete S.wear.bottom; }
    if ((slot === 'top' || slot === 'bottom') && S.wear.dress) { delete S.wear.dress; giveBack('top'); giveBack('bottom'); }
    S.wear[slot] = { id };
    const key = slot + ':' + id, fresh = !tried.has(key) && !(G.start[slot] && G.start[slot].id === id); if (fresh) tried.add(key);
    // a piece she was still unsure about has had its moment by now
    if (before) { const [s, i, off] = before.split(':'), l = (off ? G.off : G.say)[i]; if (off ? !S.wear[s] : wearing(s, i)) { warmed.add(before); found.add(l.k); } }
    const known = G.say[id] || { m: 'like', t: G.keep }, line = known.m === 'waver' && warmed.has(key) ? { m: 'love', t: known.then, k: known.k } : known;
    react(line, key); sync(); nudge(); sparkle(px(SPOT[slot] || [200, 360]), line.m === 'love' ? 14 : 6);
    if (fresh) {
      cup(true);
      const left = sips() - tried.size;
      if (left === 2) api.toast(L('茶没剩几口了'));
      if (left <= 0) { busy = true; later(() => { mood('idle'); say(G.cup); later(mirror, 1200); }, line.m === 'waver' ? 3200 : 2000); }
    }
  }
  /* tapping something on the customer takes it off, just like tapping its empty hanger; their own clothes stay on */
  const ON = { hat: ['hat'], glasses: ['glasses'], faceDeco: ['face'], neck: ['neck'], accMid: ['acc', 'neck'], accTop: ['acc', 'back'], bgBack: ['back'], beltLow: ['acc'], bib: ['acc', 'bottom', 'top'], shoes: ['shoes'], outer: ['outer'], dress: ['dress'], armsBack: ['outer', 'dress', 'top'], armsFront: ['outer', 'dress', 'top'] };
  function pluck(e) {
    const g = e.target.closest('[data-l]'), r = $('#shBody svg').getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 720;
    const slots = !g ? [] : ['under', 'over1'].includes(g.dataset.l) ? [y < 430 ? 'top' : 'bottom'] : ON[g.dataset.l] || [];
    const slot = slots.find(k => S.wear[k]), id = slot && S.wear[slot].id; if (!slot || !onRack(slot, id)) return;
    tap(document.querySelector(`#shInner .ware[data-s="${slot}"][data-i="${id}"]`));
  }
  /* the piece flies from the rail to the customer, then goes on */
  function tap(b) {
    if (busy || phase !== 'try') return;
    const slot = b.dataset.s, id = b.dataset.i;
    $('#shTip').classList.add('gone'); $('#shMirror').hidden = false;                   // the first piece: the advice has done its job
    if (wearing(slot, id)) { takeOff(slot, id); return; }
    const art = b.querySelector('.on svg'), r = art.getBoundingClientRect(), st = $('#shStage').getBoundingClientRect(), [x, y] = px(SPOT[slot] || [200, 360]);
    if (!art.animate || calm()) { putOn(slot, id); return; }
    const f = art.cloneNode(true), dx = st.left + x - (r.left + r.width / 2), dy = st.top + y - (r.top + r.height / 2), G0 = G;
    f.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;z-index:30;pointer-events:none;overflow:visible`; $('#shop').appendChild(f);
    busy = true; api.play('swish');
    const done = () => { f.remove(); if (G !== G0 || phase !== 'try') return; busy = false; putOn(slot, id); };
    f.animate([{ transform: 'none' }, { transform: `translate(${dx * .6}px,${dy * .78 - 30}px) scale(1.25) rotate(-6deg)`, offset: .62 }, { transform: `translate(${dx}px,${dy}px) scale(1.5)`, opacity: .9 }], { duration: 250, easing: 'cubic-bezier(.3,.6,.4,1)' }).onfinish = done;
  }

  /* ---------- a visit ---------- */
  /* crate: whose clothes hang on the rail besides the customer's own selection (asked back later, any of that day's three) */
  function enter(id, again, crate, quick) {
    stopAll(); indoors(); closeCard();
    const first = guest(id).of; G = visitor(id, crate || P.crates[dayOf(id)], first && P.shots[first]); replay = !!again; phase = 'enter'; busy = true;
    tried = new Set(); warmed = new Set(); teased = false; found = new Set(G.wants.filter(w => w.open).map(w => w.id)); S = bodyOf(G, G.start);
    $('#shName').textContent = nameOf(G); $('#shTip').textContent = G.tip; $('#shTip').classList.remove('gone');
    $('#shSheet').classList.remove('show'); $('#shDim').classList.remove('on'); $('#shMirror').hidden = true;
    $('#shop').classList.remove('closed', 'resting'); dayText();
    // a regular first says how it went
    const shot = first && P.shots[first], failed = shot ? wishes(guest(first)).findIndex((w, i) => !shot.hearts[i]) : -1, back = first && !quick && (failed < 0 ? G.back.all : G.back[wishes(guest(first))[failed].id]);
    room([G.hello, back || '', G.cup, G.glad, G.thanks, G.drop || '', G.keep || '', G.peek, ...[...Object.values(G.say), ...Object.values(G.off || {})].flatMap(l => [l.t, l.then || ''])]);
    say('……'); layout(); paintSet(); buildRack(); mood('idle'); slip(); cup(); drawGifts();
    if (!wide.matches && !calm()) { const el = $('#shScroll'); el.scrollLeft = 150; later(() => el.scrollTo({ left: 0, behavior: 'smooth' }), 650); }   // the rail glides in: it can be swiped
    $('#shStage').dataset.time = replay ? 'am' : ['am', 'noon', 'pm'][DAYS[P.day].indexOf(id)] || 'am';
    walkIn(() => { if (!back) return begin(); phase = 'greet'; say(back); mood(failed < 0 ? 'love' : 'bad'); api.play(failed < 0 ? 'love' : 'sad'); later(begin, calm() ? 900 : 4200); });
  }
  function walkIn(then) { const g = $('#shBody'); g.classList.remove('leave', 'enter'); void g.offsetWidth; g.classList.add('enter'); api.play('bell'); later(() => { g.classList.remove('enter'); then(); }, calm() ? 300 : 1500); }
  /* the request; a tap while a regular is still telling how it went gets there sooner */
  function begin() { stopAll(); say(G.hello); mood('idle'); phase = 'try'; busy = false; }
  /* room for the longest thing somebody will say, so nothing moves while they talk */
  function room(all) {
    const el = $('#shSay'); el.hidden = false; el.style.minHeight = ''; let tall = 0;
    for (const t of all.sort((a, b) => b.length - a.length).slice(0, 6)) { say(t); tall = Math.max(tall, el.offsetHeight); }
    el.style.minHeight = tall + 'px';
  }
  function mirror() {
    if (phase !== 'try') return;
    clearTimeout(waverT); if (waverOf) { const [, i, off] = waverOf.split(':'); found.add((off ? G.off : G.say)[i].k); waverOf = ''; }
    phase = 'mirror'; busy = true; $('#shMirror').hidden = true; $('#shTip').classList.add('gone'); $('#shDim').classList.add('on'); api.play('ding');
    const real = wishes(G), hearts = real.map(w => !!w.ok(S.wear)), n = hearts.filter(Boolean).length, all = n === real.length;
    const look = all ? (G.looks.slice().reverse().find(q => q[1].ok(S.wear)) || [''])[0] : '';                          // the crate's look is the rarer one
    const shot = { wear: copy(S.wear), pose: S.wear.held || S.wear.back ? 'stand' : all ? 'hips' : 'stand', hearts, extra: !!G.extra.ok(S.wear), look };
    G.wants.forEach(w => found.add(w.id)); tried.add('');
    later(() => {
      S.pose = shot.pose; slip(); mood(all ? 'love' : n ? 'like' : 'bad', true); if (all) paintGuest('glad'); nudge();
      sparkle(px([200, 250]), all ? 20 : 6); say(all ? G.glad : G.thanks);
      // how it went afterwards
      const rows = real.map((w, i) => [hearts[i], hearts[i] ? w.yes : w.no]); if (shot.extra) rows.push([true, G.extra.text]);
      const last = !replay && P.i >= DAYS[P.day].length - 1;
      $('#shSheet').innerHTML = `<div class="photo">${photo(G, shot)}</div><h2>${L('后来')}</h2><ul>${rows.map(([ok, t]) => `<li data-ok="${ok ? 1 : 0}">${heart(ok)}<span>${esc(t)}</span></li>`).join('')}</ul>
        <div class="foot">${all && look ? '<span></span>' : `<button class="link" data-again="1">${all ? L('再凑一套') : L('重来一次')}</button>`}<button class="sh-cta" data-next="1">${replay ? L('回照片墙') : last ? L('打烊') : L('下一位')}</button></div>`;
      $('#shSheet').classList.add('show'); phase = 'result';
      if (!P.shots[G.id] || score(shot) >= score(P.shots[G.id])) P.shots[G.id] = shot;
      P.last = G.id; kid = -1; save(); drawGifts();
      const li = [...document.querySelectorAll('#shSheet li')];
      li.forEach((x, i) => later(() => { x.classList.add('in'); api.play(x.dataset.ok === '1' ? 'pop' : 'tap'); }, 450 + i * 620));
      later(() => { $('#shSheet .photo').classList.add('in'); api.play(all ? 'fanfare' : 'shutter'); if (all) api.confetti(36); }, 550 + li.length * 620);
    }, 550);
  }
  function next() {
    if (phase !== 'result') return;
    stopAll(); phase = 'leaving'; $('#shSheet').classList.remove('show'); $('#shBody').classList.add('leave'); api.play('swish');
    if (replay) { later(() => wall(), 700); return; }
    P.i++; const over = P.i >= DAYS[P.day].length, today = P.day; if (over) { P.day++; P.i = 0; } save();
    later(() => { if (over) closing(today); else enter(DAYS[P.day][P.i]); }, 1100);
  }

  /* ---------- photos ---------- */
  let paused = false;
  function photo(g, q) {
    const st = Object.assign(bodyOf(g, q.wear), { pose: q.pose, expr: 'grin' });
    return `<span class="pv">${pic('shop', (w, h) => shopScene('phs', SHOP_DAY, { viewBox: '250 96 400 430', par: 'xMidYMid slice', wh: [w, h] }), 400, 430)}${renderCharacter(st, { id: 'ph' + (seq++), noAnim: true, viewBox: '30 -4 340 430' })}</span><b>${esc(nameOf(g))}</b><span class="hs">${q.hearts.map(heart).join('')}</span>${q.look ? `<em><small>${L('成套')}</small>${esc(lookOf(g.id, q.look).name)}</em>` : ''}`;
  }
  /* closing time, and the wall of photos: the room after dark */
  function night(html, cls) {
    paused = cls === 'wall' && (paused || phase === 'try' && !busy);
    stopAll(); phase = 'night'; busy = true;
    const el = $('#shNight');
    el.innerHTML = `<img class="dark" alt="" src="${svgURL(shopScene('ngt', SHOP_NIGHT, { wh: [900, 780] }))}">${html}`;
    el.className = 'sh-night ' + cls; el.hidden = false; el.scrollTop = 0;
  }
  const strung = (ids, pick) => `<div class="string">${ids.map(id => { const q = P.shots[id]; return q ? `<${pick ? `button data-shot="${id}" aria-label="${esc(nameOf(guest(id)))}"` : 'div'} class="photo in">${photo(guest(id), q)}</${pick ? 'button' : 'div'}>` : '<i class="peg"></i>'; }).join('')}</div>`;
  function closing(d) {
    const ids = DAYS[d], sum = f => ids.reduce((n, id) => n + f(id), 0), got = sum(id => P.shots[id] ? P.shots[id].hearts.filter(Boolean).length : 0), of = sum(id => wishes(guest(id)).length);   // (a damaged save may have lost a photo)
    night(`<h2>${L('第 {0} 天，打烊', d + 1)}</h2>${strung(ids, false)}<p>${got === of ? L('{0} 颗心，全收到了', of) : L('收到 {0} 颗心，还差 {1} 颗', got, of - got)}</p>
      <div class="acts">${P.day < DAYS.length ? `<button class="sh-cta" data-truck="1">${L('收货去')}</button>` : `<button class="sh-cta" data-morning="1">${L('关灯')}</button>`}</div>`, 'closing');
    api.play('bell');
  }
  function wall() {
    night(`<header><h2>${L('照片墙')}</h2><button class="sh-round" data-back="1" aria-label="${L('回店里')}">${api.icon('close')}</button></header>
      ${DAYS.map((ids, d) => ids.some(id => P.shots[id]) ? `<h3>${L('第 {0} 天', d + 1)}</h3>${strung(ids, true)}` : '').join('')}
      <div class="about" id="shAbout"><p>${L('点一张照片，看看后来怎么样了')}</p></div>`, 'wall');
    api.play('swish');
  }
  function about(id, crate) {
    const g = guest(id), q = P.shots[id], real = wishes(g), box = cratesOf(dayOf(id)), on = crate || P.crates[dayOf(id)] || (box[0] || {}).id || '';
    document.querySelectorAll('#shNight [data-shot]').forEach(b => b.classList.toggle('sel', b.dataset.shot === id));
    // any of that day's crates can hang on the rail when they come again
    $('#shAbout').innerHTML = `<ul>${real.map((w, i) => `<li>${heart(q.hearts[i])}<span>${esc(q.hearts[i] ? w.yes : w.no)}</span></li>`).join('')}${q.extra ? `<li>${heart(true)}<span>${esc(g.extra.text)}</span></li>` : ''}</ul>
      ${box.length ? `<div class="stock" role="group" aria-label="${L('挂哪箱货')}"><span>${L('挂哪箱货')}</span>${box.map(c => `<button data-stock="${c.id}" data-of="${id}" aria-pressed="${c.id === on}">${esc(c.name)}</button>`).join('')}</div>` : ''}<button class="sh-cta" data-invite="${id}" data-with="${on}">${L('请回来再搭一次')}</button>`;
    api.play('tap');
  }
  function dawn() { const el = $('#shNight'); el.hidden = true; el.innerHTML = ''; paused = false; }

  /* ---------- the sign on the door ---------- */
  function sign() {
    stopAll(); phase = 'sign'; busy = true; dawn(); indoors(); closeCard();
    const shop = $('#shop'), rest = P.day >= DAYS.length, post = waiting().length, stock = !rest && P.day > 0 && P.i === 0 && !P.crates[P.day];
    shop.classList.add('closed'); shop.classList.toggle('resting', rest);
    for (const id of ['#shSay', '#shMirror']) $(id).hidden = true;
    $('#shBody').innerHTML = ''; $('#shMarks').innerHTML = ''; $('#shCup').innerHTML = ''; $('#shSheet').classList.remove('show'); $('#shDim').classList.remove('on'); $('#shTip').classList.add('gone'); $('#shStage').dataset.time = 'am';
    // first things first: what lies on the doorstep, what there is to sell, and then the door
    const [act, label] = post ? ['unpack', L('拆包裹')] : stock ? ['truck', L('收货去')] : rest ? ['wall', L('看照片墙')] : ['open', L('开门')];
    $('#shSign').innerHTML = `<div class="plank"><strong>${L('绒绒时装屋')}</strong><span>${post ? L('门口有 {0} 个包裹', post) : rest ? L('今天没有新客人') : L('第 {0} 天', P.day + 1)}</span></div>
      <div class="hang"><button class="sh-cta" data-${act}="1" data-focus="1">${label}</button></div>${post ? '' : `<button class="sh-side" data-free="1">${L('自由搭配')}</button>`}`;
    dayText(); layout(); paintSet(); drawGifts(); drawParcels();
  }
  function dayText() { $('#shWallBtn').hidden = !Object.keys(P.shots).length;
    $('#shDay').textContent = P.day >= DAYS.length || phase === 'sign' ? '' : replay ? '' : L('第 {0} 天', P.day + 1) + (LANG === 'zh' || LANG === 'ja' ? '　' : '   ') + (P.i + 1) + ' / ' + DAYS[P.day].length;
  }
  const openDoor = () => enter(DAYS[P.day][P.i]);

  /* ---------- the presents: parcels in the morning, then a place in the room ---------- */
  const HEAD = ['ears', 'head', 'face', 'brows'], gift = id => GIFTS.find(q => q.id === id);
  /* somebody's face on a tag or a list */
  const head = g => pic('head-' + g.species, (w, h) => renderCharacter(bodyOf(g, {}), { id: 'hd' + g.species, viewBox: g.species === 'bunny' ? '56 2 288 288' : '56 14 288 288', noAnim: true, lite: true, only: HEAD }).replace(/<svg ([^>]*)>/, `<svg width="${w}" height="${h}" $1><rect x="0" y="-60" width="400" height="420" fill="#f1d9ac"/>`), 96, 96);
  const sized = (svg, w, h) => svg.replace('<svg ', `<svg width="${w}" height="${h}" `);
  const placed = (x, y, [w, h]) => `--x:${r1(x)};--y:${r1(y)};--w:${w};--h:${h}`;
  /* the last customer, as the children see them; every look at the drawing shows another child's */
  const drawn = () => { const id = P.last || 'dafu', g = guest(id), n = DAYS.flat().indexOf(id) + Math.max(0, kid); return { v: { species: g.species, main: SPECIES[g.species].pals[g.pal].main, wear: P.shots[id] ? P.shots[id].wear : g.wear }, k: KIDS[(n + 4) % KIDS.length], key: id + n }; };
  let giftKey = '';
  function drawGifts() {
    const key = P.gifts.join() + '/' + (has('dafu') ? drawn().key : ''); $('#shGifts').classList.toggle('playing', !api.muted()); if (key === giftKey) return; giftKey = key;
    for (const front of [false, true]) $(front ? '#shFront' : '#shGifts').innerHTML = P.gifts.filter(id => !!GIFT_AT[id].front === front).map(id => `<button class="at gift g-${id}" data-gift="${id}" aria-label="${esc(gift(id).name)}" style="${placed(GIFT_AT[id].x, GIFT_AT[id].y, GIFT_BOX[id])}">${id === 'dafu' ? '' : giftArt(id, 'gf' + id)}</button>`).join('');
    if (has('dafu')) { const q = drawn(), [w, h] = GIFT_BOX.dafu, k = 2.4; paintOnce(sized(kidSheet('kd', q.v, q.k.d), w * k, h * k), w * k, h * k, el => { const b = $('.g-dafu'); if (b && key === giftKey) b.replaceChildren(el); }); }
  }
  /* up to three in front, the rest behind them */
  function drawParcels() {
    const ids = waiting().map(q => q.id), row = (list, y) => { const W = list.reduce((a, id) => a + PARCEL_BOX[id][0], 0) + 10 * (list.length - 1); let x = 450 - W / 2; return list.map(id => { const [w, h] = PARCEL_BOX[id], q = `<button class="at parcel" data-parcel="${id}" style="${placed(x, y - h, [w, h])};--d:${r1((x * 7 % 23) / 10)}s" aria-label="${L('{0} 送来的包裹', esc(nameOf(guest(id))))}">${parcelArt(id, 'pc' + id)}<i>${head(guest(id))}</i></button>`; x += w + 10; return q; }).join(''); };
    $('#shParcels').innerHTML = row(ids.slice(3), 684) + row(ids.slice(0, 3), 722);
  }
  /* a sheet of paper over the shop: the letter in a parcel, the children's drawing, the handbook */
  function card(html, cls, label) {
    const el = $('#shCard'); el.innerHTML = `<div class="sh-paper ${cls}">${html}</div>`; el.setAttribute('aria-label', label); el.hidden = false;
    const f = el.querySelector('[data-focus]'); if (f) f.focus({ preventScroll: true });
  }
  function closeCard() { const el = $('#shCard'); if (el.hidden) return; el.hidden = true; el.innerHTML = ''; }
  const letter = g => `<div class="note"><p>${esc(g.letter)}</p><b><i>${head(guest(g.id))}</i>${esc(nameOf(guest(g.id)))}</b></div><p class="does">${esc(g.does)}</p>`;
  const art = id => { if (id !== 'dafu') return giftArt(id, 'big'); const q = drawn(); return kidSheet('big', q.v, q.k.d); };
  function unwrap(id) {
    const g = gift(id); if (!g || has(id)) return;
    card(`<div class="unbox"><div class="wrapped">${parcelArt(id, 'wr')}</div><div class="present">${art(id)}</div></div><h2>${esc(g.name)}</h2>${letter(g)}<button class="sh-cta" data-place="${id}" data-focus="1">${L('摆上')}</button>`, 'gift-card', g.name);
    const paper = $('#shCard .sh-paper'), open = () => { paper.classList.add('open'); api.play('pop'); api.confetti(26); later(() => api.play('happy'), 260); };
    if (calm()) return open(); api.play('paper'); later(() => api.play('paper'), 420); later(open, 950);
  }
  /* it flies from the letter to its place in the room */
  function settle(id) {
    if (has(id)) return; const was = $('#shCard .present').getBoundingClientRect();
    P.gifts = GIFTS.map(q => q.id).filter(q => q === id || has(q)); if (id === 'tuanzi') { P.tape = 1; api.song(1); } save(); sign();
    const el = document.querySelector(`[data-gift="${id}"]`), to = el.getBoundingClientRect(), st = $('#shStage').getBoundingClientRect(), [w, h] = [to.left - st.left + to.width / 2, to.top - st.top + to.height / 2], end = () => { api.play('ding'); sparkle([w, h], 12); };
    if (!el.animate || calm()) return end();
    const k = Math.max(1, was.width / to.width), dx = was.left + was.width / 2 - to.left - to.width / 2, dy = was.top + was.height / 2 - to.top - to.height / 2; el.style.zIndex = 9; api.play('swish');
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${k})` }, { transform: `translate(${dx * .4}px,${dy * .5 - 40}px) scale(${1 + (k - 1) * .5}) rotate(-6deg)`, offset: .55 }, { transform: 'scale(1.12)', offset: .9 }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.4,.1,.3,1)' }).onfinish = () => { el.style.zIndex = ''; end(); };
  }
  const shake = id => { const el = document.querySelector(`[data-gift="${id}"]`); el.classList.remove('touched'); void el.offsetWidth; el.classList.add('touched'); };
  function use(id) {
    shake(id);
    if (id === 'tuanzi') { P.tape = (P.tape + 1) % SONGS.length; save(); api.play('tape'); if (api.muted()) api.mute(); api.song(P.tape); return api.toast(SONGS[P.tape].name); }
    if (id === 'buding') return tease();
    api.play('tap'); if (id === 'xiaoli') return book(Math.max(0, BOOK.findIndex(q => phase !== 'sign' && G && q.who.includes(G.species))));
    if (id === 'dafu') { kid++; drawGifts(); return drawing(); }
    card(`<div class="unbox"><div class="present">${art(id)}</div></div><h2>${esc(gift(id).name)}</h2>${letter(gift(id))}<button class="sh-cta" data-shut="1" data-focus="1">${L('放回去')}</button>`, 'gift-card open', gift(id).name);
  }
  function drawing() {
    const q = drawn(); card(`<div class="unbox"><div class="present">${art('dafu')}</div></div><div class="note kid"><p>${esc(q.k.t)}</p><b>${esc(q.k.n)}</b></div><div class="acts"><button class="link" data-kid="1">${L('看别的孩子画的')}</button><button class="sh-cta" data-shut="1" data-focus="1">${L('贴回去')}</button></div>`, 'gift-card open', gift('dafu').name);
  }
  /* the handbook: the animals themselves show what their ears and tails mean */
  function book(n) {
    const page = BOOK[n], arrow = (k, d, t) => `<button class="sh-round turn" data-page="${k}" ${BOOK[k] ? '' : 'disabled'} aria-label="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const face = (sp, m) => { const g = GUESTS.find(q => q.species === sp) || Object.assign({}, COURIER, { species: sp }), swap = g.face && g.face[m]; return `<span class="peek ${bodyClass(sp, m)}">${renderCharacter(withFeel(bodyOf(g, { top: { id: 'tee' }, bottom: { id: 'jeans' } }), swap || m, tailIn(sp, m)), { id: 'bk' + sp + m, viewBox: '0 -40 400 760', lite: true })}${marksIn(sp, m).replace('0 0 400 720', '0 -40 400 760')}</span>`; };
    card(`<button class="sh-round shut" data-shut="1" aria-label="${L('合上')}">${api.icon('close')}</button><h2>${esc(page.name)}</h2><ul>${page.notes.map(q => `<li>${face(q.of || page.who[0], q.m)}<p>${esc(q.t)}</p></li>`).join('')}</ul><div class="acts">${arrow(n - 1, 'M15 5L8 12L15 19', L('上一页'))}<span>${n + 1} / ${BOOK.length}</span>${arrow(n + 1, 'M9 5L16 12L9 19', L('下一页'))}</div>`, 'book', gift('xiaoli').name);
  }
  /* once per customer: whatever they secretly want, their eyes go to it */
  function tease() {
    api.play('jingle'); if (phase !== 'try' || busy) return phase === 'sign' && api.toast(L('等客人来了再晃')); if (teased) return api.toast(L('晃第二次就不灵了'));
    const open = k => { const w = G.wants.find(q => q.id === k); return w && !w.lie && !w.ok(S.wear); };
    const rank = ([s, i]) => { const l = G.say[i], d = l && ['love', 'waver', 'like'].indexOf(l.m); return !l || d < 0 || wearing(s, i) || tried.has(s + ':' + i) ? 99 : (open(l.k) ? found.has(l.k) ? 10 : 0 : 20) + d; };
    const best = pieces(G.rail + ' ' + G.shelf).sort((a, b) => rank(a) - rank(b))[0]; if (rank(best) > 98) return api.toast(L('眼睛哪儿也没瞟'));
    teased = true; say(G.peek); mood('like'); const el = document.querySelector(`#shInner .ware[data-s="${best[0]}"][data-i="${best[1]}"]`);
    el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); el.classList.add('want'); later(() => el.classList.remove('want'), 6000);
  }

  /* ---------- the van: three crates, room for one ---------- */
  function fade(then) { const el = $('#shFade'); if (calm()) return then(); el.classList.add('on'); setTimeout(() => { then(); setTimeout(() => el.classList.remove('on'), 120); }, 460); }
  function indoors() { const el = $('#shop'); if (!outside()) return; el.classList.remove('alley'); $('#shLoad').innerHTML = ''; $('#shSlip').classList.remove('who'); }
  function truck() {
    stopAll(); dawn(); closeCard(); phase = 'truck'; busy = true; choice = ''; const d = P.day, box = cratesOf(d), met = Math.min(COURIER.hello.length - 1, Object.keys(P.crates).length);
    $('#shop').classList.remove('closed', 'resting'); $('#shop').classList.add('alley'); $('#shStage').dataset.time = 'night'; $('#shParcels').innerHTML = '';
    G = Object.assign({}, COURIER, { wants: [], say: {}, met }); S = bodyOf(G, G.wear);
    $('#shName').textContent = nameOf(G); $('#shTip').classList.add('gone'); $('#shMirror').hidden = true; $('#shSheet').classList.remove('show'); $('#shDim').classList.remove('on'); $('#shCup').innerHTML = ''; $('#shDay').textContent = '';
    // who is coming tomorrow, so the choice can be a good one
    $('#shSlip').classList.add('who'); $('#shSlip ol').innerHTML = `<li><b>${L('明天来的')}</b></li>` + DAYS[d].map(id => `<li><i>${head(guest(id))}</i><span>${esc(nameOf(guest(id)))}<small>${esc(guest(id).about)}</small></span></li>`).join('');
    $('#shLoad').innerHTML = `<div class="bay" role="group" aria-label="${L('三箱挑一箱')}">${box.map((c, i) => `<button class="box" data-crate="${c.id}" aria-pressed="false">${crateArt(c.id, 'cr' + i)}<b>${esc(c.name)}</b></button>`).join('')}</div><div class="bill" id="shBill"><p>${L('点开看看，店里只放得下一箱')}</p></div>`;
    room([...COURIER.hello, ...COURIER.bye].map(q => q.t).concat(box.map(c => c.by))); say('……'); layout(); paintSet(); mood('idle'); api.play('truck');
    walkIn(() => { say(COURIER.hello[met].t); mood('like'); busy = false; });
  }
  function openCrate(id) {
    if (busy || phase !== 'truck') return; const c = CRATES.find(q => q.id === id); choice = id; api.play('thud');
    document.querySelectorAll('#shLoad .box').forEach(b => b.setAttribute('aria-pressed', b.dataset.crate === id));
    say(c.by); mood(c.m);
    $('#shBill').innerHTML = `<div class="goods">${pieces((c.rail + ' ' + c.shelf).trim()).map(([s, i]) => `<span>${wareSVG(s, { id: i }).svg}<em>${esc(ITEM_INDEX[s][i].name)}</em></span>`).join('')}</div><div class="sets"><span>${L('能凑成')}</span>${DAYS[c.day].map(q => `<b><i>${head(guest(q))}</i>${esc(c.looks[q].name)}</b>`).join('')}</div><button class="sh-cta" data-take="${id}">${L('就要这箱')}</button>`;
  }
  function takeCrate(id) {
    if (busy || phase !== 'truck') return; busy = true; P.crates[P.day] = id; save();
    $('#shLoad').classList.add('sold'); $('#shLoad .box[data-crate="' + id + '"]').classList.add('mine'); api.play('love'); say(COURIER.bye[G.met].t); mood('love', true);
    later(() => fade(() => { $('#shLoad').classList.remove('sold'); sign(); }), calm() ? 1200 : 2900);
  }

  /* ---------- wiring ---------- */
  function click(e) {
    const q = s => e.target.closest(s); let b;
    if (!$('#shCard').hidden) {
      if ((b = q('[data-place]')) || (e.target.id === 'shCard' && (b = $('#shCard [data-place]')))) return settle(b.dataset.place);
      if ((b = q('[data-page]'))) { api.play('paper'); return book(+b.dataset.page); }
      if (q('[data-kid]')) { api.play('paper'); kid++; drawGifts(); return drawing(); }
      if (q('[data-shut]') || e.target.id === 'shCard') { api.play('tap'); closeCard(); }
      return;
    }
    if (phase === 'greet' && !q('.sh-btns')) return begin();
    if ((b = q('.ware'))) return tap(b);
    if (q('#shMirror')) return !busy && mirror();
    if ((b = q('[data-gift]'))) return use(b.dataset.gift);
    if ((b = q('[data-parcel]'))) return unwrap(b.dataset.parcel);
    if (q('[data-unpack]')) return unwrap(waiting()[0].id);
    if (q('[data-truck]')) { api.play('tap'); return fade(truck); }
    if ((b = q('[data-crate]'))) return openCrate(b.dataset.crate);
    if ((b = q('[data-take]'))) return takeCrate(b.dataset.take);
    if (phase === 'try' && !busy) { if (q('#shBody')) return pluck(e); if (q('#shSay')) return say(G.hello); }   // the bubble: what was it again?
    if (q('[data-open]')) return openDoor();
    if (q('[data-next]')) return next();
    if (q('[data-again]')) { if (phase === 'result') enter(G.id, replay, G.crate && G.crate.id, true); return; }
    if (q('[data-morning]')) { api.play('tap'); return sign(); }
    if (q('[data-wall]') || q('#shWallBtn')) return wall();
    if ((b = q('[data-shot]'))) return about(b.dataset.shot);
    if ((b = q('[data-stock]'))) return about(b.dataset.of, b.dataset.stock);
    if ((b = q('[data-invite]'))) { const id = b.dataset.invite, c = b.dataset.with; dawn(); return enter(id, true, c); }
    if (q('[data-back]')) return back();
    if (q('#shFree') || q('[data-free]')) { api.play('tap'); return api.free(); }
    if (q('#shNote')) return api.mute();
  }
  /* leaving the wall: back to the customer who is still trying things on, or to the sign */
  function back() { if (!paused) return sign(); dawn(); phase = 'try'; busy = false; mood('idle'); }
  let sizeT = 0;
  function resized() { if ($('#shop').hidden) return; layout(); clearTimeout(sizeT); sizeT = setTimeout(() => { layout(); paintSet(); if (G && ['try', 'enter'].includes(phase)) buildRack(); }, 160); }

  function init(a) {
    api = a; P = load(); panel(); api.song(P.tape);
    $('#shop').addEventListener('click', click);
    $('#shFree').innerHTML = api.icon('jacket'); $('#shWallBtn').innerHTML = api.icon('frames'); note();
    $('#shScroll').addEventListener('wheel', e => { const el = e.currentTarget; if (el.scrollWidth > el.clientWidth && !e.deltaX && e.deltaY) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    document.addEventListener('keydown', e => { if (e.key !== 'Escape' || $('#shop').hidden) return; if (!$('#shCard').hidden) { if (!$('#shCard [data-place]')) closeCard(); } else if (!$('#shNight').hidden && $('#shNight').classList.contains('wall')) back(); });
    addEventListener('resize', resized);
  }
  function note() { const b = $('#shNote'); b.innerHTML = api.icon(api.muted() ? 'musicOff' : 'musicOn'); b.setAttribute('aria-pressed', !api.muted()); $('#shGifts').classList.toggle('playing', !api.muted()); }
  function show() {
    $('#shop').hidden = false; document.body.dataset.mode = 'shop'; note();
    if (phase === 'try' && G) { layout(); paintSet(); buildRack(); } else sign();
    const f = $('#shSign [data-focus]'); if (f && phase === 'sign') setTimeout(() => f.focus({ preventScroll: true }), 50);
  }
  function hide() { if (!$('#shNight').hidden) { if (paused) back(); else dawn(); } if (phase !== 'try') { stopAll(); phase = 'sign'; } $('#shop').hidden = true; document.body.dataset.mode = 'free'; }
  /* the texts changed (translations edited on the platform arrived) */
  function relabel() { if (!$('#shop').hidden && phase === 'sign') sign(); }
  return { init, show, hide, note, relabel, get state() { return { phase, busy, guest: G && G.id, crate: G && G.crate && G.crate.id, choice, card: !$('#shCard').hidden, S, P, tried: tried && [...tried], found: found && [...found] }; } };
})();
