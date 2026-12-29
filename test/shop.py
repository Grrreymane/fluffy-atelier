# The shop from the first customer to the last, the way a player meets it: reactions, hidden wishes, being unsure,
# the tea running out, taking things off, the mirror, closing time, the photo wall, asking someone back, reloading in
# the middle, damaged saves, going to free dressing and back; then a few hundred random taps.
# usage: python3 test/shop.py [seed] [--quick]   (quick: without the random taps)
import json, os, random, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist/game.html')
KEY, FREE = 'fluffy-atelier-v1-shop', 'fluffy-atelier-v1'
seed = next((int(a) for a in sys.argv[1:] if a.isdigit()), 7)
fails = []; checks = 0
def ok(cond, what):
    global checks; checks += 1
    if not cond: fails.append(what); print('  FAIL', what)

# one good outfit per customer (all wishes, the extra line and the name for the look), in the order it is put on
BEST = {'ahui': ['fisherman', 'chinos', 'loafer', 'bouquet'], 'buding': ['lolita', 'bigbow', 'maryjane'], 'keke': ['ocbd', 'bowtie', 'brogue', 'newsboy'],
        'tuanzi': ['teadress', 'capelet', 'ballet', 'wand'], 'xiaoli': ['ocbd', 'tweed', 'round', 'books', 'watch', 'canvas'], 'dafu': ['-sunnies', '-a2', 'hoodie', 'overalls', 'balloon']}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    errs, asked = [], []
    def page(save=None, w=390, h=844, q='', free=None, motion='no-preference'):
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 900, reduced_motion=motion); pg = ctx.new_page()
        pg.route('http*://**', lambda r: (asked.append(r.request.url), r.abort()))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        pg.goto(URL + '?lang=zh' + q)
        if save is not None or free is not None:
            pg.evaluate('([k, a, f, c]) => { if (a !== null) localStorage.setItem(k, a); if (c !== null) localStorage.setItem(f, c); Storage.prototype.setItem = () => {}; }',   # (the page being left must not save over it)
                        [KEY, save if isinstance(save, str) or save is None else json.dumps(save), FREE, None if free is None else json.dumps(free)]); pg.reload()
        return pg
    st = lambda pg: pg.evaluate("(() => { const s = SHOP_UI.state; return { phase: s.phase, busy: s.busy, guest: s.guest, wear: s.S && s.S.wear, day: s.P.day, i: s.P.i, shots: s.P.shots, tried: s.tried, found: s.found }; })()")
    ready = lambda pg: pg.wait_for_function("SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy", timeout=8000)
    line = lambda pg: pg.inner_text('#shLine')
    def door(pg): pg.wait_for_timeout(650); pg.click('[data-open]', force=True); ready(pg)                        # the sign swings down first, and sways
    def tap(pg, id):
        el = pg.locator(f'.ware[data-i="{id}"]'); el.scroll_into_view_if_needed(); el.click(); pg.wait_for_function("!SHOP_UI.state.busy || SHOP_UI.state.phase !== 'try'")
    data = lambda pg, g: pg.evaluate("id => { const g = GUESTS.find(x => x.id === id); return { hello: g.hello, tea: g.tea, say: g.say, off: g.off || {}, wants: g.wants.map(w => [w.id, !!w.open, w.lie || '', w.yes || '', w.no || '']), extra: g.extra.text, look: g.look.name }; }", g)

    # ---------- both days, everyone happy ----------
    pg = page(); days = pg.evaluate('DAYS')
    ok(pg.is_visible('[data-open]') and st(pg)['phase'] == 'sign', 'the shop opens with its sign')
    ok(not pg.is_visible('#shWallBtn'), 'no photo button before the first photo')
    for d, ids in enumerate(days):
        door(pg)
        for i, g in enumerate(ids):
            ready(pg); G = data(pg, g); s = st(pg)
            ok(s['guest'] == g and s['day'] == d and s['i'] == i, f'{g} is the customer of day {d + 1}, number {i + 1}')
            ok(line(pg) == G['hello'], f'{g} says hello')
            ok(set(s['found']) == {w[0] for w in G['wants'] if w[1]}, f'{g}: only the spoken wishes are on the slip')
            for id in BEST[g]:
                off = id[0] == '-'; id = id.lstrip('-'); tap(pg, id); L = (G['off'] if off else G['say'])[id]
                ok(line(pg) == L['t'], f'{g} answers to {id}'); cls = pg.get_attribute('#shGuest', 'class')
                ok('m-' + L['m'] in cls, f'{g}: {id} shows as {L["m"]}')
                if L['m'] == 'waver':
                    ok(L['k'] not in st(pg)['found'] or L['k'] in [w[0] for w in G['wants'] if w[1]], f'{g}: unsure about {id}, nothing given away yet')
                    pg.wait_for_function('t => document.querySelector("#shLine").textContent === t', arg=L['then'], timeout=7000)
                if L.get('k'): ok(L['k'] in st(pg)['found'], f'{g}: {id} hints at {L["k"]}')
            pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); shot = st(pg)['shots'][g]
            ok(all(shot['hearts']) and shot['extra'] and shot['look'], f'{g}: every wish met, {shot}')
            pg.wait_for_selector('#shSheet .photo.in'); said = pg.eval_on_selector_all('#shSheet li span', 'e => e.map(x => x.textContent)')
            ok(said == [w[3] for w in G['wants'] if not w[2]] + [G['extra']], f'{g}: how it went')
            ok(G['look'] in pg.inner_text('#shSheet .photo em'), f'{g}: the look has its stamp')
            pg.click('[data-next]')
        pg.wait_for_selector('.closing'); ok('全收到了' in pg.inner_text('.closing p'), f'day {d + 1} closes with every heart')
        ok(st(pg)['day'] == d + 1 and st(pg)['i'] == 0, f'day {d + 1} is over')
        if d + 1 < len(days): pg.click('[data-morning]')
    pg.click('[data-wall]'); ok(pg.locator('#shNight [data-shot]').count() == 6, 'six photos on the wall')
    pg.click('[data-shot=keke]'); ok(pg.locator('#shAbout li').count() == 4, 'the wall retells how it went')
    # asking someone back: a worse outfit does not replace the photo
    pg.click('[data-invite=keke]'); ready(pg); ok(st(pg)['guest'] == 'keke' and pg.inner_text('#shDay') == '', 'keke comes back')
    tap(pg, 'overalls'); pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'")
    ok(all(st(pg)['shots']['keke']['hearts']), 'the better photo stays'); pg.click('[data-next]'); pg.wait_for_selector('.wall')
    pg.click('[data-back]'); ok(pg.is_visible('.sh-sign [data-wall]'), 'after the last day the sign leads to the photos')
    pg.reload(); ok(st(pg)['day'] == 2 and len(st(pg)['shots']) == 6, 'everything is there after a reload'); pg.context.close()

    # ---------- nobody listens to them ----------
    pg = page(); door(pg); ok(pg.is_visible('#shTip') and not pg.is_visible('#shMirror'), 'advice first; the mirror comes with the first piece')
    tap(pg, 'harrington'); tap(pg, 'harrington'); pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); s = st(pg)
    ok(s['shots']['ahui']['hearts'] == [False, True, False], f'straight to the mirror: {s["shots"]["ahui"]["hearts"]}')
    pg.click('[data-again]'); ready(pg); ok(st(pg)['guest'] == 'ahui' and st(pg)['i'] == 0, 'try again brings the same customer')
    # taking off, putting on again; a dress replaces top and bottom; what they came in comes back
    was = st(pg)['wear']; tap(pg, 'blazer'); tap(pg, 'blazer'); ok(st(pg)['wear'] == was, 'taking a jacket off restores what they came in')
    tap(pg, 'ocbd'); tap(pg, 'fisherman'); ok(st(pg)['wear']['top']['id'] == 'fisherman', 'one top at a time'); tap(pg, 'fisherman'); ok(st(pg)['wear'] == was, 'their own sweatshirt is back')
    # the tea: eight new pieces, then it is time
    n = len(st(pg)['tried'])
    for id in ['tweed', 'harrington', 'chinos', 'trousers', 'hoodie', 'loafer', 'mocboot']:
        if st(pg)['phase'] != 'try' or st(pg)['busy']: break
        tap(pg, id)
    ok(len([t for t in st(pg)['tried'] if t]) == 8, f'eight sips of tea: {st(pg)["tried"]}')
    pg.wait_for_function("SHOP_UI.state.phase === 'result'", timeout=9000); ok(True, 'the tea is gone, the customer decides'); pg.context.close()

    # ---------- a dress ----------
    pg = page({'v': 1, 'day': 0, 'i': 1, 'shots': {}}); door(pg); was = st(pg)['wear']
    tap(pg, 'lolita'); w = st(pg)['wear']; ok('dress' in w and 'top' not in w and 'bottom' not in w, 'a dress replaces top and skirt')
    tap(pg, 'blouse'); w = st(pg)['wear']; ok('dress' not in w and w['top']['id'] == 'blouse' and w['bottom'] == was['bottom'], 'a blouse takes the dress off, the own skirt is back')
    tap(pg, 'lolita'); tap(pg, 'lolita'); ok(st(pg)['wear'] == was, 'without the dress: as she came'); pg.context.close()

    # ---------- tapping what the customer is wearing ----------
    pg = page({'v': 1, 'day': 1, 'i': 2, 'shots': {}}); door(pg); G = data(pg, 'dafu'); was = st(pg)['wear']
    def poke(x, y):   # character units
        r = pg.evaluate("(() => { const r = document.querySelector('#shBody svg').getBoundingClientRect(); return [r.left, r.top, r.width / 400]; })()"); pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2]); pg.wait_for_function("!SHOP_UI.state.busy")
    poke(172, 208); ok('glasses' not in st(pg)['wear'] and line(pg) == G['off']['sunnies']['t'], 'a tap on the sunglasses takes them off')
    poke(200, 380); ok('outer' not in st(pg)['wear'] and line(pg) == G['off']['a2']['t'], 'a tap on the jacket takes it off')
    n = st(pg)['wear']; poke(200, 380); poke(200, 560); poke(200, 120); ok(st(pg)['wear'] == n, 'their own clothes stay on, whatever is tapped')
    tap(pg, 'overalls'); poke(178, 560); ok(st(pg)['wear']['bottom'] == was['bottom'], 'overalls off again, own trousers back'); tap(pg, 'breton'); poke(200, 380); ok(st(pg)['wear']['top'] == was['top'], 'striped top off again')
    pg.click('#shSay'); ok(line(pg) == G['hello'], 'a tap on the bubble repeats the request'); pg.context.close()

    # ---------- unsure, and taken off too early ----------
    pg = page({'v': 1, 'day': 1, 'i': 0, 'shots': {}}); door(pg)
    tap(pg, 'capelet'); tap(pg, 'capelet'); pg.wait_for_timeout(5000); ok('shine' not in st(pg)['found'], 'taken off too early: she keeps it to herself')
    tap(pg, 'capelet'); pg.wait_for_function("SHOP_UI.state.found.includes('shine')", timeout=7000); ok(True, 'left on, she warms to it')
    # the wall stops the clock, and gives the visit back
    before = st(pg)['wear']; pg.evaluate("localStorage.setItem('x', 1)"); pg.click('#shFree'); ok(pg.is_visible('#app') and not pg.is_visible('#shop'), 'to free dressing')
    pg.click('#btnShop'); ok(pg.is_visible('#shop') and st(pg)['wear'] == before and st(pg)['guest'] == 'tuanzi', 'back in the shop, she is still there'); tap(pg, 'ballet')
    ok(st(pg)['wear']['shoes']['id'] == 'ballet', 'and goes on trying'); pg.context.close()
    shot = {'wear': {'top': {'id': 'ocbd'}}, 'pose': 'stand', 'hearts': [True, True, False]}
    pg = page({'v': 1, 'day': 1, 'i': 0, 'shots': {'ahui': shot}}); door(pg); tap(pg, 'teadress')
    pg.click('#shWallBtn'); ok(pg.is_visible('.wall'), 'the wall opens during a visit'); pg.keyboard.press('Escape'); ok(st(pg)['phase'] == 'try' and st(pg)['wear']['dress']['id'] == 'teadress', 'the visit goes on where it was')
    pg.reload(); ok(st(pg)['day'] == 1 and st(pg)['i'] == 0 and '第 2 天' in pg.inner_text('.plank'), 'reloading keeps the day'); pg.context.close()

    # ---------- free dressing keeps its own save ----------
    old = {'v': 1, 'species': 'fox', 'palIdx': 0, 'fur': {'main': '#f08a3a'}, 'body': 'boy', 'pose': 'stand', 'expr': 'smile', 'name': '橘子', 'eyes': {'style': 'boy', 'color': '#43a4e5'},
           'hair': {'id': 'none', 'color': '#f08a3a'}, 'backHair': {'id': 'none'}, 'wear': {'top': {'id': 'fisherman'}, 'bottom': {'id': 'cord'}}, 'bg': 'campus'}
    pg = page(free=old); pg.click('.sh-side', force=True); ok(pg.is_visible('#app'), 'the sign leads to free dressing'); got = json.loads(pg.evaluate(f"localStorage.getItem('{FREE}')"))
    ok(got['species'] == 'fox' and got['wear']['top']['id'] == 'fisherman' and got['wear']['bottom']['id'] == 'cord', 'an outfit saved before the shop existed is still there'); pg.context.close()

    # ---------- damaged saves ----------
    for name, bad in {'not json': '{', 'a number': '5', 'null': 'null', 'an array': '[]', 'far day': {'v': 1, 'day': 99, 'i': 4, 'shots': {}}, 'negative': {'day': -3, 'i': 'x', 'shots': 7},
                      'end of a day': {'v': 1, 'day': 0, 'i': 3, 'shots': {}}, 'odd photos': {'v': 1, 'day': 1, 'i': 1, 'shots': {'ahui': {'wear': {'top': {'id': 'nope'}, 'zzz': 1, 'hat': None}, 'hearts': 'abc', 'pose': 'x'}, 'nobody': {}, 'buding': None, 'keke': {'wear': 3}}}}.items():
        n0 = len(errs); pg = page(bad); ok(pg.is_visible('.sh-sign button.sh-cta') and len(errs) == n0, f'save "{name}": the sign is there')
        if pg.locator('[data-open]').count(): door(pg); ok(st(pg)['phase'] == 'try', f'save "{name}": customers come in')
        if name == 'odd photos': pg.click('#shWallBtn'); pg.click('[data-shot=ahui]'); ok(pg.locator('#shNight [data-shot]').count() == 1, 'only the photo that makes sense is kept')
        pg.context.close()

    # ---------- choosing a language ----------
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True); pg = ctx.new_page(); pg.route('http*://**', lambda r: r.abort()); pg.on('pageerror', lambda e: errs.append(str(e)))
    lang = lambda: pg.evaluate('LANG'); start = lambda: pg.inner_text('.sh-sign .sh-cta'); pg.goto(URL); ok(lang() == 'zh' and start() == '开门', 'Chinese to begin with')
    pg.click('#shLang'); ok(pg.locator('#shLangs [data-lang]').count() == 5 and pg.locator('#shLangs [aria-pressed=true]').inner_text() == '中文', 'five languages, the current one marked')
    pg.mouse.click(20, 500); ok(not pg.is_visible('#shLangs'), 'a tap elsewhere closes the list')
    with pg.expect_navigation(): pg.click('#shLang'); pg.click('[data-lang=en]')
    pg.wait_for_selector('.sh-sign .sh-cta'); ok(lang() == 'en' and start() == 'Open up', 'English after picking it'); pg.reload(); ok(lang() == 'en', 'and it stays'); pg.goto(URL + '?mode=free'); ok(lang() == 'en', 'in free dressing too')
    pg.goto(URL + '?lang=ja'); ok(lang() == 'ja', 'a link that names a language wins')
    with pg.expect_navigation(): pg.click('#shLang'); pg.click('[data-lang=ko]')
    pg.wait_for_selector('.sh-sign .sh-cta'); ok(lang() == 'ko', 'but the player has the last word on that same link'); pg.goto(URL); ok(lang() == 'ko', 'and everywhere else'); pg.evaluate("localStorage.setItem('fluffy-atelier-lang', '{')"); pg.reload(); ok(lang() == 'zh', 'a damaged choice is ignored'); ctx.close()

    # ---------- random taps ----------
    rnd = random.Random(seed)
    if '--quick' in sys.argv: SIZES = []
    else: SIZES = [(390, 844), (1280, 800), (740, 360)]
    for w, h in SIZES:
        pg = page(w=w, h=h, motion='reduce'); seen = set(); stuck = 0
        for n in range(140):
            btns = pg.evaluate("""() => [...document.querySelectorAll('#shop button, #btnShop')].filter(b => { const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') return false;
              b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = b.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return t && b.contains(t); }).map(b => { b.dataset.k = b.dataset.k || Math.random().toString(36).slice(2); return b.dataset.k; })""")
            if not btns: stuck += 1; pg.wait_for_timeout(300); ok(stuck < 30, f'{w}x{h}: stuck in {st(pg)["phase"]}'); continue
            stuck = 0; k = rnd.choice(btns); pg.evaluate("k => { const b = document.querySelector(`[data-k=\"${k}\"]`); if (b) b.click(); }", k); seen.add(st(pg)['phase']); pg.wait_for_timeout(rnd.choice([0, 20, 120, 420, 900]))
            if rnd.random() < .04: pg.set_viewport_size({'width': w + rnd.randint(-60, 200), 'height': h + rnd.randint(-40, 160)})
            junk = pg.evaluate("() => { const h = document.querySelector('#shop').innerHTML.replace(/data:image[^\"]*/g, ''), m = h.match(/.{50}(NaN|undefined|Infinity|\\[object).{30}/); return m && m[0]; }")
            if junk: ok(False, f'{w}x{h}: {junk}'); break
        pg.wait_for_timeout(3500); pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(300)
        ok(pg.evaluate("[...document.querySelectorAll('#shop button, #btnShop')].some(b => b.getBoundingClientRect().width)"), f'{w}x{h}: there is always something to do'); print(f'  {w}x{h}: phases seen {sorted(seen)}, now {st(pg)["phase"]} day {st(pg)["day"] + 1}'); pg.context.close()
    b.close()
hosts = {u.split('/')[2] for u in asked}
ok(hosts <= {'fonts.googleapis.com', 'fonts.gstatic.com'}, f'asks for nothing but the web font: {hosts}')
ok(not errs, f'page errors: {errs[:5]}')
print(checks, 'checks,', len(fails), 'failed'); raise SystemExit(1 if fails else 0)
