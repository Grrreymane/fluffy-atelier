# The shop on every kind of screen, in every language, with every customer: the ears never end up behind the speech
# bubble, everything a customer says fits the bubble without moving it, the order slip stays clear of the face and the
# teacup, names on the shelves do not run into each other, and the result sheet stays clear of the face. Then the van
# with its three evenings of crates, six parcels at once, every letter, the children's drawing and the handbook.
# usage: python3 test/shop_layout.py [lang ...] [width x height ...]   e.g. en 320x568   (test/out/shop_layout.json lists every problem)
import json, multiprocessing, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist/game.html')
SIZES = [(390, 844), (430, 932), (375, 667), (360, 640), (320, 568), (844, 390), (667, 375), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)]
ASKED = [tuple(map(int, a.split('x'))) for a in sys.argv[1:] if 'x' in a]; SIZES = ASKED or SIZES
LANGS = [a for a in sys.argv[1:] if 'x' not in a] or ['zh', 'en', 'ja', 'ko', 'es']

CHECK = r"""() => {
  const $ = q => document.querySelector(q), R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const st = SHOP_UI.state, first = (GUESTS.find(x => x.id === st.guest) || {}).of, g = first === undefined && st.guest === 'juzi' ? { hello: '', cup: '', glad: '', thanks: '', peek: '', say: { a: { t: '' } }, wants: [] } : visitor(st.guest, st.crate, first && st.P.shots[first]), out = [], bad = (what, n) => out.push([what, Math.round(n)]);
  const stage = R($('#shStage')), say = $('#shSay'), S = R(say), body = $('#shBody svg');
  // (an ear's outline: what is drawn inside it is clipped, but still counts in the box of the whole group)
  const ears = [...body.querySelectorAll('.ear')].map(e => R([...e.querySelectorAll('use,path')].filter(q => q.getAttribute('fill') === 'none').sort((a, b) => R(b).w * R(b).h - R(a).w * R(a).h)[0] || e)), top = Math.min(...ears.map(r => r.t));
  if (top < S.b) bad('ears behind the bubble', S.b - top);
  if (S.l < stage.l - .5 || S.r > stage.r + .5) bad('bubble off the stage', Math.max(stage.l - S.l, S.r - stage.r));
  // every line this customer has
  const line = $('#shLine'), keep = line.textContent, all = [g.hello, g.cup, g.glad, g.thanks, g.peek, g.drop || '', g.keep || '', ...Object.values(g.back || {}), ...[g.say, g.off || {}].flatMap(o => Object.values(o).flatMap(l => [l.t, l.then || '']))];
  const tall = say.offsetHeight; let most = 0;
  for (const t of all) { line.textContent = t; most = Math.max(most, say.offsetHeight); if (line.scrollWidth > line.clientWidth + 1) bad('line too wide: ' + t, line.scrollWidth - line.clientWidth); }
  line.textContent = keep; if (most > tall) bad('bubble grows', most - tall);
  // the slip once every wish is on it
  const ol = $('#shSlip ol'), was = ol.innerHTML;
  ol.innerHTML = g.wants.map(w => `<li><i></i><span>${w.text}</span></li>`).join('');
  const slip = R($('#shSlip')), cup = R($('#shCup')), head = { l: Math.min(...ears.map(r => r.l)), r: Math.max(...ears.map(r => r.r)) };
  const k = R(body).h / 720, face = { l: R(body).l + 108 * k, t: R(body).t + 120 * k, b: R(body).t + 300 * k };
  if (slip.l < stage.l) bad('slip off the stage', stage.l - slip.l);
  if (slip.r > face.l && slip.b > face.t && slip.t < face.b) bad('slip over the face', slip.r - face.l);
  const over = Math.max(...ears.map(r => Math.min(slip.r, r.r) - Math.max(slip.l, r.l) > 0 && Math.min(slip.b, r.b) - Math.max(slip.t, r.t) > 0 ? Math.min(slip.r, r.r) - Math.max(slip.l, r.l) : 0));
  if (over > 10) bad('slip over an ear', over);
  // the steam may go behind it, the tea may not; phones as small as 320px have no room for both
  const tea = cup.t + cup.h * .3; if (slip.b > tea + 1 && slip.r > cup.l && slip.l < cup.r) bad((innerWidth < 340 ? '(small phone) ' : '') + 'slip over the cup', slip.b - tea);
  ol.innerHTML = was;
  const tip = R($('#shTip')); if (tip.l < stage.l || tip.r > stage.r || tip.t < face.b) bad('tip over the face', face.b - tip.t);
  // shelf names
  for (const s of document.querySelectorAll('#shInner .board span')) { const w = s.scrollWidth - s.clientWidth; if (w > 0) bad('shelf name too long: ' + s.textContent, w); }
  const rack = R($('#shScroll')), inner = $('#shInner'); if (inner.scrollHeight > $('#shScroll').clientHeight + 1) bad('(rack scrolls)', inner.scrollHeight - $('#shScroll').clientHeight);
  for (const w of document.querySelectorAll('#shInner .ware')) { const r = R(w); if (r.w < 40 || r.h < 40) bad('ware too small to tap: ' + w.dataset.i, Math.min(r.w, r.h)); }
  return out;
}"""
SHEET = r"""() => {
  const $ = q => document.querySelector(q), R = e => e.getBoundingClientRect(), out = [];
  document.getAnimations().forEach(a => a.cancel());   // measure where things end up, not where they are popping in
  const sh = $('#shSheet'), body = R($('#shBody svg')), k = body.height / 720, wide = R($('#shRack')).left > 10;
  if (!wide && R(sh).top < body.top + 300 * k) out.push(['sheet over the face', Math.round(body.top + 300 * k - R(sh).top)]);
  if (wide && sh.scrollHeight > sh.clientHeight + 1) out.push(['(sheet scrolls)', sh.scrollHeight - sh.clientHeight]);
  if (R($('#shMirror')).width) out.push(['mirror button over the result', 1]);
  const ul = R(sh.querySelector('ul')), ft = R(sh.querySelector('.foot')); if (ul.bottom > ft.top + 1) out.push(['sheet text over its buttons', Math.round(ul.bottom - ft.top)]);
  if (!wide) { const ph = R(sh.querySelector('.photo')); for (const li of sh.querySelectorAll('li span')) { const r = R(li); if (r.right > ph.left + 4 && r.top < ph.bottom && r.bottom > ph.top) out.push(['sheet text under the photo', Math.round(r.right - ph.left)]); } }
  for (const b of sh.querySelectorAll('button')) if (R(b).right > innerWidth + 1 || R(b).bottom > innerHeight + 1 && !wide) out.push(['sheet button cut off', 1]);
  return out;
}"""
VAN = r"""() => {
  const $ = q => document.querySelector(q), R = e => e.getBoundingClientRect(), out = [], bad = (what, n) => out.push([what, Math.round(n)]);
  const stage = R($('#shStage')), S = R($('#shSay')), body = $('#shBody svg'), line = $('#shLine'), keep = line.textContent, tall = $('#shSay').offsetHeight;
  const ears = [...body.querySelectorAll('.ear')].map(e => R([...e.querySelectorAll('use,path')].filter(q => q.getAttribute('fill') === 'none').sort((a, b) => R(b).width * R(b).height - R(a).width * R(a).height)[0] || e)), top = Math.min(...ears.map(r => r.top));
  if (top < S.bottom) bad("van: ears behind the bubble", S.bottom - top);
  for (const t of [...COURIER.hello, ...COURIER.bye].map(q => q.t).concat(CRATES.map(c => c.by))) { line.textContent = t; if ($('#shSay').offsetHeight > tall && CRATES.some(c => c.by === t && c.day === SHOP_UI.state.P.day)) bad('van: bubble grows', $('#shSay').offsetHeight - tall); } line.textContent = keep;
  const k = R(body).height / 720, slip = R($('#shSlip')), face = { l: R(body).left + 108 * k, t: R(body).top + 120 * k, b: R(body).top + 300 * k };
  if (slip.left < stage.left) bad('van: list off the stage', stage.left - slip.left); if (slip.right > face.l && slip.bottom > face.t && slip.top < face.b) bad('van: list over the face', slip.right - face.l);
  if (slip.bottom > stage.bottom - 1) bad('van: list cut off', slip.bottom - stage.bottom);
  const load = $('#shLoad'); if (load.scrollHeight > load.clientHeight + 1) bad('van: panel overflows', load.scrollHeight - load.clientHeight); if (load.scrollWidth > load.clientWidth + 1) bad('van: panel too wide', load.scrollWidth - load.clientWidth);
  for (const b of document.querySelectorAll('.box')) { const n = R(b.querySelector('b')), a = R(b.querySelector('svg')); if (b.querySelector('b').scrollWidth > b.clientWidth + 8) bad('van: crate name too long: ' + b.textContent, b.querySelector('b').scrollWidth - b.clientWidth); if (a.height < 40) bad('van: crates too small', a.height); if (n.bottom > R($('#shBill')).top + 2) bad('van: crate name under the note', n.bottom - R($('#shBill')).top); }
  const cta = R($('#shBill .sh-cta')), bill = R($('#shBill')); if (cta.bottom > bill.bottom || cta.right > bill.right || cta.bottom > innerHeight) bad('van: button cut off', cta.bottom - bill.bottom);
  for (const q of document.querySelectorAll('.sets b')) { const r = R(q); if (r.right > cta.left + 1 && r.bottom > cta.top && r.top < cta.bottom || r.right > bill.right) bad('van: look names under the button: ' + q.textContent, r.right - cta.left); }
  return out;
}"""
CARD = r"""() => {
  const $ = q => document.querySelector(q), R = e => e.getBoundingClientRect(), out = [], c = $('#shCard'), p = R($('.sh-paper')), b = R($('.sh-paper .sh-cta, .sh-paper [data-page]:last-of-type'));
  if (p.right > innerWidth + 1 || p.left < -1) out.push(['paper too wide', Math.round(p.right - innerWidth)]);
  if (c.scrollHeight > c.clientHeight + 1) out.push(['(paper scrolls)', c.scrollHeight - c.clientHeight]);
  if (b.right > p.right || b.left < p.left) out.push(['paper: button outside', 1]);
  for (const e of document.querySelectorAll('.sh-paper p, .sh-paper h2')) if (e.scrollWidth > e.clientWidth + 1) out.push(['paper: text too wide: ' + e.textContent.slice(0, 30), e.scrollWidth - e.clientWidth]);
  return out;
}"""
DOOR = r"""() => {
  const R = e => e.getBoundingClientRect(), out = [], cta = R(document.querySelector('.sh-sign .sh-cta')), st = R(document.querySelector('#shStage'));
  const span = document.querySelector('.plank span'); if (span.scrollWidth > span.clientWidth + 1) out.push(['sign text too wide', span.scrollWidth - span.clientWidth]);
  for (const p of document.querySelectorAll('.parcel')) { const r = R(p); if (r.left < st.left || r.right > st.right) out.push(['parcel off the stage: ' + p.dataset.parcel, 1]); const y = r.bottom - Math.min(26, r.height * .4); if (cta.bottom > y && cta.left < r.right && cta.right > r.left) out.push(['parcel hidden by the sign: ' + p.dataset.parcel, Math.round(cta.bottom - y)]); }
  return out;
}"""
# what the regulars come back in: plenty of things that can come off, so the rail is at its longest
W = lambda q: {s: {'id': i} for s, i in (x.split(':') for x in q.split())}
WORN = {'ahui': 'top:fisherman bottom:chinos shoes:loafer hat:beanie neck:scarf held:bouquet glasses:heart outer:tweed', 'buding': 'dress:lolita hat:bigbow neck:ribbon glasses:sunnies held:coffee shoes:maryjane outer:a2', 'keke': 'top:ocbd bottom:cord outer:chore neck:bowtie hat:newsboy glasses:horn held:bouquet shoes:brogue',
        'tuanzi': 'dress:teadress outer:capelet neck:pendant hat:beret held:wand face:starsticker shoes:ballet', 'xiaoli': 'top:ocbd outer:tweed bottom:chinos glasses:round held:books acc:watch shoes:canvas hat:boater', 'dafu': 'top:hoodie bottom:overalls acc:pins hat:bigbow held:balloon face:bandaid glasses:heart shoes:sneaker'}
SHOTS = {g: {'wear': W(q), 'pose': 'stand', 'hearts': [True] * (2 if g == 'buding' else 3), 'extra': True, 'look': 'base'} for g, q in WORN.items()}
GIFTS = list(WORN); VISITS = GIFTS + [g + '2' for g in ['ahui', 'buding', 'tuanzi', 'xiaoli', 'keke', 'dafu']]
def visit(lang):
    found, n = [], 0; press = lambda pg, q: pg.evaluate("q => document.querySelector(q).click()", q)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for size, (w, h) in enumerate(SIZES):
            def page(save):
                ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 900, reduced_motion='reduce'); pg = ctx.new_page()
                pg.add_init_script("localStorage.setItem('fluffy-atelier-v1-shop', %s)" % json.dumps(json.dumps(save)))
                pg.route('http*://**', lambda r: r.abort()); pg.on('pageerror', lambda e: found.append([lang, w, h, '', 'page error ' + str(e), 1]))
                pg.goto(URL + '?lang=' + lang); pg.wait_for_function("document.fonts.status === 'loaded'"); return pg
            pg = page({'v': 1, 'day': 4, 'i': 0, 'shots': SHOTS, 'gifts': GIFTS})
            for i, g in enumerate(VISITS):   # over the sizes every customer meets every crate
                pg.evaluate("([g, n]) => { const q = CRATES.filter(c => c.say[g]), b = document.createElement('button'); b.dataset.invite = g; if (q.length) b.dataset.with = q[n % 3].id; document.querySelector('#shop').appendChild(b); b.click(); b.remove(); }", [g, size + i])
                pg.wait_for_function("SHOP_UI.state.phase === 'greet' || SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy"); press(pg, '#shSay'); pg.wait_for_function("SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy"); pg.wait_for_timeout(50)
                n += 1; found += [[lang, w, h, g, *q] for q in pg.evaluate(CHECK)]
                press(pg, '#shInner .ware'); pg.wait_for_function("!SHOP_UI.state.busy"); press(pg, '#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); pg.wait_for_timeout(420)
                found += [[lang, w, h, g, *q] for q in pg.evaluate(SHEET)]
            pg.context.close(); pg = page({'v': 1, 'day': 4, 'i': 0, 'shots': SHOTS, 'gifts': GIFTS})
            for g in GIFTS:
                if g in ('tuanzi', 'buding'): continue
                for k in range(5 if g in ('xiaoli', 'dafu') else 1):
                    if not k: press(pg, f'[data-gift={g}]')
                    elif g == 'dafu': press(pg, '[data-kid]')
                    else: pg.evaluate("() => { const q = document.querySelectorAll('[data-page]'); q[q.length - 1].click(); }")
                    pg.wait_for_timeout(40); n += 1; found += [[lang, w, h, g, *q] for q in pg.evaluate(CARD)]
                press(pg, '[data-shut]')
            pg.context.close(); pg = page({'v': 1, 'day': 4, 'i': 0, 'shots': SHOTS}); found += [[lang, w, h, 'door', *q] for q in pg.evaluate(DOOR)]
            for g in GIFTS:
                press(pg, f'[data-parcel={g}]'); pg.wait_for_timeout(60); n += 1; found += [[lang, w, h, g, *q] for q in pg.evaluate(CARD)]; press(pg, '[data-place]'); found += [[lang, w, h, 'door', *q] for q in pg.evaluate(DOOR)]
            pg.context.close()
            for d in (1, 2, 3):
                pg = page({'v': 1, 'day': d, 'i': 0, 'shots': SHOTS, 'gifts': GIFTS}); press(pg, '[data-truck]'); pg.wait_for_function("SHOP_UI.state.phase === 'truck' && !SHOP_UI.state.busy")
                for k in range(3): pg.evaluate("k => document.querySelectorAll('[data-crate]')[k].click()", k); pg.wait_for_timeout(330); n += 1; found += [[lang, w, h, f'van {d}', *q] for q in pg.evaluate(VAN)]
                pg.context.close()
        b.close()
    print(lang, 'done,', len(found), 'findings', flush=True)
    return n, found
with multiprocessing.Pool(2) as pool: parts = pool.map(visit, LANGS, chunksize=1)
n = sum(q[0] for q in parts); found = [f for q in parts for f in q[1]]
os.makedirs(os.path.join(ROOT, 'test/out'), exist_ok=True)
json.dump(found, open(os.path.join(ROOT, 'test/out/shop_layout.json'), 'w'), ensure_ascii=False, indent=0)
kinds = {}
for f in found:
    k = f[4].split(':')[0]; kinds.setdefault(k, []).append(f)
for k, v in kinds.items():
    worst = max(v, key=lambda f: f[5]); print(f'{k}: {len(v)}, worst {worst[5]}px at {worst[0]} {worst[1]}x{worst[2]} {worst[3]} {worst[4].partition(":")[2]}')
real = [f for f in found if not f[4].startswith('(')]
print(n, 'screens,', len(real), 'problems'); raise SystemExit(1 if real else 0)
