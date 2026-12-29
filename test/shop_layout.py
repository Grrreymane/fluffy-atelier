# The shop on every kind of screen, in every language, with every customer: the ears never end up behind the speech
# bubble, everything a customer says fits the bubble without moving it, the order slip stays clear of the face and the
# teacup, names on the shelves do not run into each other, and the result sheet stays clear of the face.
# usage: python3 test/shop_layout.py [lang ...]   (test/out/shop_layout.json lists every problem)
import json, multiprocessing, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist/game.html')
SIZES = [(390, 844), (430, 932), (375, 667), (360, 640), (320, 568), (844, 390), (667, 375), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)]
LANGS = sys.argv[1:] or ['zh', 'en', 'ja', 'ko', 'es']

CHECK = r"""() => {
  const $ = q => document.querySelector(q), R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const st = SHOP_UI.state, g = GUESTS.find(x => x.id === st.guest), out = [], bad = (what, n) => out.push([what, Math.round(n)]);
  const stage = R($('#shStage')), say = $('#shSay'), S = R(say), body = $('#shBody svg');
  // (an ear's outline: what is drawn inside it is clipped, but still counts in the box of the whole group)
  const ears = [...body.querySelectorAll('.ear')].map(e => R([...e.querySelectorAll('use,path')].filter(q => q.getAttribute('fill') === 'none').sort((a, b) => R(b).w * R(b).h - R(a).w * R(a).h)[0] || e)), top = Math.min(...ears.map(r => r.t));
  if (top < S.b) bad('ears behind the bubble', S.b - top);
  if (S.l < stage.l - .5 || S.r > stage.r + .5) bad('bubble off the stage', Math.max(stage.l - S.l, S.r - stage.r));
  // every line this customer has
  const line = $('#shLine'), keep = line.textContent, all = [g.hello, ...[g.say, g.off || {}].flatMap(o => Object.values(o).flatMap(l => [l.t, l.then || ''])), L('茶喝完了。就这一身吧。'), L('……就它了。'), L('嗯，谢谢你。')];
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
def visit(lang):
    found, n = [], 0; press = lambda pg, q: pg.evaluate("q => document.querySelector(q).click()", q)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h in SIZES:
            ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 900, reduced_motion='reduce'); pg = ctx.new_page()
            pg.route('http*://**', lambda r: r.abort())
            pg.on('pageerror', lambda e: found.append([lang, w, h, '', 'page error ' + str(e), 1]))
            pg.goto(URL + '?lang=' + lang); pg.wait_for_function("document.fonts.status === 'loaded'")
            for g in ['ahui', 'buding', 'keke', 'tuanzi', 'xiaoli', 'dafu']:
                pg.evaluate("g => { const b = document.createElement('button'); b.dataset.invite = g; document.querySelector('#shop').appendChild(b); b.click(); b.remove(); }", g)
                pg.wait_for_function("SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy"); pg.wait_for_timeout(50)
                n += 1; found += [[lang, w, h, g, *q] for q in pg.evaluate(CHECK)]
                press(pg, '#shInner .ware'); pg.wait_for_function("!SHOP_UI.state.busy"); press(pg, '#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); pg.wait_for_timeout(420)
                found += [[lang, w, h, g, *q] for q in pg.evaluate(SHEET)]
            ctx.close()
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
print(n, 'visits,', len(real), 'problems'); raise SystemExit(1 if real else 0)
