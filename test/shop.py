# The shop from the first customer to the last, the way a player meets it: reactions, hidden wishes, being unsure,
# the tea running out, taking things off, the mirror, closing time, the van and its crates, parcels and what the presents
# do, the regulars, the photo wall, asking someone back, reloading in the middle, saves of earlier versions, damaged
# saves, going to free dressing and back; then a few hundred random taps.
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

# one good outfit per visit (all wishes, the extra line, a named look), in the order it is put on, and the crate behind it
BEST = {'ahui': ['fisherman', 'chinos', 'loafer', 'bouquet'], 'buding': ['lolita', 'bigbow', 'maryjane'], 'keke': ['ocbd', 'bowtie', 'brogue', 'newsboy'],
        'tuanzi': ['teadress', 'halo', 'ballet', 'wand'], 'xiaoli': ['ocbd', 'round', 'books', 'cape', 'canvas', 'watch'], 'dafu': ['-sunnies', '-a2', 'overalls', 'cape', 'pins', 'balloon'],
        'ahui2': ['waxed', 'flowercrown', 'sneaker', 'coffee'], 'buding2': ['qipao', 'flowercrown', 'backbow', 'handbag'], 'tuanzi2': ['denimjk', 'guitar', 'flowercrown', 'mocboot'],
        'xiaoli2': ['shirtdress', 'sunhat', 'mocboot', 'handbag'], 'keke2': ['overalls', 'sunhat', 'mocboot', 'round', 'boba'], 'dafu2': ['polo', 'jeans', 'sunhat', 'books']}
CRATE = {1: 'gala', 2: 'wed', 3: 'farm'}
GIFTS = ['ahui', 'buding', 'keke', 'tuanzi', 'xiaoli', 'dafu']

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
    st = lambda pg: pg.evaluate("(() => { const s = SHOP_UI.state; return { phase: s.phase, busy: s.busy, guest: s.guest, crate: s.crate || '', card: s.card, wear: s.S && s.S.wear, day: s.P.day, i: s.P.i, shots: s.P.shots, gifts: s.P.gifts, crates: s.P.crates, tape: s.P.tape, song: BGM.current, last: s.P.last, tried: s.tried, found: s.found }; })()")
    def ready(pg):   # a regular tells how it went first; a tap gets to the point
        pg.wait_for_function("['try', 'greet'].includes(SHOP_UI.state.phase) && (SHOP_UI.state.phase === 'greet' || !SHOP_UI.state.busy)", timeout=8000)
        if st(pg)['phase'] == 'greet': pg.click('#shSay')
        ok(st(pg)['phase'] == 'try' and not st(pg)['busy'], 'the visit begins')
    def gone(pg, q, t=6000): pg.wait_for_function('q => !document.querySelector(q)', arg=q, timeout=t)
    def unpack(pg, id):
        pg.click(f'[data-parcel={id}]' if pg.locator(f'[data-parcel={id}]').count() else '[data-unpack]', force=True); g = pg.evaluate("id => { const g = GIFTS.find(x => x.id === id); return [g.name, g.letter, g.does]; }", id)
        pg.wait_for_selector('.sh-paper.open [data-place]'); t = pg.inner_text('#shCard'); ok(all(x in t for x in g), f'the letter that came with {g[0]}'); pg.wait_for_timeout(700)
        pg.click('[data-place]'); ok(id in st(pg)['gifts'] and pg.locator(f'[data-gift={id}]').count() == 1 and not pg.locator(f'[data-parcel={id}]').count(), f'{g[0]} has its place'); pg.wait_for_timeout(750)
    def van(pg, crate, d):
        pg.click('[data-truck]', force=True); pg.wait_for_function("SHOP_UI.state.phase === 'truck' && !SHOP_UI.state.busy", timeout=8000)
        ok([b.get_attribute('data-crate') for b in pg.locator('[data-crate]').all()] == pg.evaluate('d => CRATES.filter(c => c.day === d).map(c => c.id)', d), f'three crates for day {d + 1}')
        ok(pg.locator('#shSlip.who li').count() == 4 and all(n in pg.inner_text('#shSlip') for n in pg.evaluate('d => DAYS[d].map(id => GUESTS.find(g => g.id === id).about)', d)), 'and a list of who is coming')
        for id in ['', *[b.get_attribute('data-crate') for b in pg.locator('[data-crate]').all() if b.get_attribute('data-crate') != crate], crate]:
            if not id: ok(not pg.locator('[data-take]').count(), 'nothing to take before a crate is open'); continue
            pg.click(f'[data-crate={id}]'); c = pg.evaluate("id => { const c = CRATES.find(x => x.id === id); return { by: c.by, m: c.m, looks: Object.values(c.looks).map(l => l.name) }; }", id)
            ok(line(pg) == c['by'] and 'm-' + c['m'] in pg.get_attribute('#shGuest', 'class'), f'the driver on {id}'); ok(pg.locator('#shBill .goods span').count() == 4 and all(n in pg.inner_text('#shBill') for n in c['looks']), f'{id}: four pieces, three looks')
        pg.click('[data-take]'); ok(st(pg)['crates'].get(str(d)) == crate, f'{crate} is taken'); pg.wait_for_function("SHOP_UI.state.phase === 'sign'", timeout=9000); pg.wait_for_timeout(700)
    line = lambda pg: pg.inner_text('#shLine')
    def door(pg): pg.wait_for_timeout(650); pg.click('[data-open]', force=True); ready(pg)                        # the sign swings down first, and sways
    def tap(pg, id):
        el = pg.locator(f'.ware[data-i="{id}"]'); el.scroll_into_view_if_needed(); el.click(); pg.wait_for_function("!SHOP_UI.state.busy || SHOP_UI.state.phase !== 'try'")
    data = lambda pg, g: pg.evaluate("id => { const g = GUESTS.find(x => x.id === id); return { hello: g.hello, tea: g.tea, say: Object.assign({}, g.say, ...CRATES.filter(c => c.say[id]).map(c => c.say[id])), off: g.off || {}, back: g.back || null, drop: g.drop, keep: g.keep, cup: g.cup, glad: g.glad, peek: g.peek, wants: g.wants.map(w => [w.id, !!w.open, w.lie || '', w.yes || '', w.no || '']), extra: g.extra.text, look: g.look.name, looks: Object.fromEntries(CRATES.filter(c => c.looks[id]).map(c => [c.id, c.looks[id].name])) }; }", g)

    # ---------- all four days, everyone happy ----------
    pg = page(); days = pg.evaluate('DAYS')
    ok(pg.is_visible('[data-open]') and st(pg)['phase'] == 'sign', 'the shop opens with its sign')
    ok(not pg.is_visible('#shWallBtn'), 'no photo button before the first photo')
    for d, ids in enumerate(days):
        if d:   # the presents of the first visits come the morning after
            due = days[d - 1] if d < 3 else []; ok([b.get_attribute('data-parcel') for b in pg.locator('[data-parcel]').all()] == due, f'morning of day {d + 1}: parcels from {due}')
            for id in due: unpack(pg, id)
        door(pg) if d < 2 else (pg.wait_for_timeout(650), pg.click('[data-open]', force=True))
        for i, g in enumerate(ids):
            G = data(pg, g)
            if G['back']:
                pg.wait_for_function("SHOP_UI.state.phase === 'greet'", timeout=8000); ok(line(pg) == G['back']['all'] and 'm-love' in pg.get_attribute('#shGuest', 'class'), f'{g} first says how it went')
                last = st(pg)['shots'][g[:-1]]['wear']; ok(st(pg)['wear'] == last, f'{g} comes back in {[w["id"] for w in last.values()]}')
                if i == 0: pg.wait_for_function("SHOP_UI.state.phase === 'try'", timeout=7000)   # (and then comes to the point without being asked)
            ready(pg); s = st(pg)
            ok(s['guest'] == g and s['day'] == d and s['i'] == i and s['crate'] == CRATE.get(d, ''), f'{g} is the customer of day {d + 1}, number {i + 1}, with {CRATE.get(d, "no")} crate')
            ok(line(pg) == G['hello'], f'{g} says hello'); ok(pg.locator('.ware.fresh').count() == (4 - (g == 'keke2') if d else 0), f'{g}: what came with the van is marked')   # (he has jeans like those on)
            ok(set(s['found']) == {w[0] for w in G['wants'] if w[1]}, f'{g}: only the spoken wishes are on the slip')
            left = G['tea'] + (2 if d else 0); ok(str(left) in pg.locator('#shCup svg').get_attribute('aria-label'), f'{g}: {left} sips of tea, two more with the stool')
            if d == 1 and i == 0:   # the cat teaser
                pg.click('[data-gift=buding]'); ok(line(pg) == G['peek'] and pg.locator('.ware.want').count() == 1, f'{g} is caught looking at {pg.locator(".ware.want").get_attribute("data-i")}')
                ok(G['say'][pg.locator('.ware.want').get_attribute('data-i')].get('k') in [w[0] for w in G['wants'] if not w[1]], 'and that gives a hidden wish away'); pg.click('[data-gift=buding]'); ok('灵' in pg.inner_text('#toast'), 'it works once'); pg.wait_for_timeout(300)
            for id in BEST[g]:
                off = id[0] == '-'; id = id.lstrip('-'); tap(pg, id); L = (G['off'] if off else G['say'])[id]
                ok(line(pg) == L['t'], f'{g} answers to {id}'); cls = pg.get_attribute('#shGuest', 'class')
                ok('m-' + L['m'] in cls, f'{g}: {id} shows as {L["m"]}')
                if L['m'] == 'waver':
                    ok(L['k'] not in st(pg)['found'] or L['k'] in [w[0] for w in G['wants'] if w[1]], f'{g}: unsure about {id}, nothing given away yet')
                    pg.wait_for_function('t => document.querySelector("#shLine").textContent === t', arg=L['then'], timeout=7000)
                if L.get('k'): ok(L['k'] in st(pg)['found'], f'{g}: {id} hints at {L["k"]}')
                if not off: ok(pg.locator(f'.ware[data-i="{id}"] .wool').count() == (1 if d else 0) and pg.locator(f'.ware[data-i="{id}"]').evaluate('b => b.dataset.tag || ""') == (('yes' if L['m'] in ('like', 'love', 'waver') else 'no' if L['m'] == 'bad' else 'so') if d else ''), f'{g}: a wool tag for {id}')
            pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); shot = st(pg)['shots'][g]
            ok(all(shot['hearts']) and shot['extra'] and shot['look'] == CRATE.get(d, 'base') and line(pg) == G['glad'], f'{g}: every wish met, {shot}')
            pg.wait_for_selector('#shSheet .photo.in'); said = pg.eval_on_selector_all('#shSheet li span', 'e => e.map(x => x.textContent)')
            ok(said == [w[3] for w in G['wants'] if not w[2]] + [G['extra']], f'{g}: how it went')
            ok((G['looks'][CRATE[d]] if d else G['look']) in pg.inner_text('#shSheet .photo em'), f'{g}: the look has its stamp'); ok(st(pg)['last'] == g, f'the children draw {g}')
            pg.click('[data-next]')
        pg.wait_for_selector('.closing'); ok('全收到了' in pg.inner_text('.closing p'), f'day {d + 1} closes with every heart')
        ok(st(pg)['day'] == d + 1 and st(pg)['i'] == 0, f'day {d + 1} is over')
        if d + 1 < len(days): van(pg, CRATE[d + 1], d + 1)
    ok(not pg.locator('[data-truck]').count(), 'no van after the last day'); pg.click('[data-morning]'); ok(pg.is_visible('.sh-sign [data-wall]') and st(pg)['gifts'] == GIFTS, 'the sign leads to the photos, all six presents are in the shop')
    # what the presents do
    pg.click('[data-gift=tuanzi]'); a = st(pg); ok(a['tape'] == 2 and a['song'] == 2 and 'B面' in pg.inner_text('#toast'), 'the tape turns over'); pg.click('[data-gift=tuanzi]'); ok(st(pg)['song'] == 0, 'then the old song'); pg.click('[data-gift=tuanzi]'); ok(st(pg)['song'] == 1, 'and side A again')
    pg.click('[data-gift=xiaoli]'); ok(st(pg)['card'] and pg.locator('.book li').count() == 2 and pg.locator('[data-page]').first.is_disabled(), 'the handbook opens')
    for n in range(1, 5): pg.locator('[data-page]').last.click(); ok(pg.evaluate('n => BOOK[n].notes.every(q => document.querySelector("#shCard").innerText.includes(q.t))', n), f'page {n + 1}')
    ok(pg.locator('[data-page]').last.is_disabled(), 'and ends'); pg.keyboard.press('Escape'); ok(not st(pg)['card'], 'escape closes it')
    seen = set(); pg.click('[data-gift=dafu]')
    for _ in range(5): seen.add(pg.inner_text('.note.kid p')); pg.click('[data-kid]')
    ok(len(seen) == 5, 'five children, five drawings'); pg.mouse.click(195, 8); ok(not st(pg)['card'], 'a tap beside the paper closes it')
    for id in ['keke', 'ahui']: pg.click(f'[data-gift={id}]'); ok(pg.evaluate('id => document.querySelector("#shCard").innerText.includes(GIFTS.find(g => g.id === id).letter)', id), f'the letter of {id} can be read again'); pg.click('[data-shut]')
    pg.click('[data-gift=buding]'); ok('客人' in pg.inner_text('#toast'), 'the teaser needs a customer')
    pg.click('.sh-sign [data-wall]', force=True); ok(pg.locator('#shNight [data-shot]').count() == 12, 'twelve photos on the wall')
    pg.click('[data-shot=keke]'); ok(pg.locator('#shAbout li').count() == 4 and not pg.locator('[data-stock]').count(), 'the wall retells how it went')
    # asking someone back: a worse outfit does not replace the photo
    pg.click('[data-invite=keke]'); ready(pg); ok(st(pg)['guest'] == 'keke' and pg.inner_text('#shDay') == '', 'keke comes back')
    tap(pg, 'overalls'); pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'")
    ok(all(st(pg)['shots']['keke']['hearts']), 'the better photo stays'); pg.click('[data-next]'); pg.wait_for_selector('.wall')
    # and with another of that day's crates on the rail
    pg.click('[data-shot=xiaoli]'); ok(pg.locator('[data-stock][aria-pressed=true]').get_attribute('data-stock') == 'gala', "that day's crate is marked"); pg.click('[data-stock=prof]'); pg.click('[data-invite=xiaoli]'); ready(pg)
    ok(st(pg)['crate'] == 'prof' and pg.locator('.ware.fresh').count() == 4, 'xiaoli comes again, with the professor\'s things on the rail')
    for id in ['tweed', 'browline', 'briefcase', 'canvas', 'watch']: tap(pg, id)
    pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); ok(st(pg)['shots']['xiaoli']['look'] == 'prof', f'another look: {st(pg)["shots"]["xiaoli"]}'); pg.click('[data-next]'); pg.wait_for_selector('.wall'); ok('老馆长' in pg.inner_text('[data-shot=xiaoli]'), 'stamped on the wall')
    pg.click('[data-back]'); ok(pg.is_visible('.sh-sign [data-wall]'), 'after the last day the sign leads to the photos'); was = st(pg)
    pg.reload(); s = st(pg); ok(all(s[k] == was[k] for k in ['day', 'shots', 'gifts', 'crates', 'tape', 'last']) and s['song'] == s['tape'], 'everything is there after a reload'); pg.context.close()

    # ---------- it did not go well the first time ----------
    bad = {'wear': {'socks': {'id': 'crew'}, 'top': {'id': 'hoodie'}, 'bottom': {'id': 'trousers'}, 'shoes': {'id': 'mocboot'}, 'neck': {'id': 'tie'}, 'glasses': {'id': 'heart'}}, 'pose': 'stand', 'hearts': [True, False, False], 'extra': False, 'look': ''}
    good = {'wear': {'dress': {'id': 'lolita'}, 'hat': {'id': 'bigbow'}, 'shoes': {'id': 'maryjane'}}, 'pose': 'hips', 'hearts': [True, True], 'extra': True, 'look': 'base'}
    rest = {k: {'wear': {'top': {'id': 'tee'}, 'bottom': {'id': 'jeans'}}, 'pose': 'stand', 'hearts': [False] * 3} for k in ['keke', 'tuanzi', 'xiaoli', 'dafu']}
    pg = page({'v': 1, 'day': 2, 'i': 0, 'shots': {'ahui': bad, 'buding': good, **rest}, 'gifts': [], 'crates': {'1': 'gym', '2': 'lake'}})
    ok([b.get_attribute('data-parcel') for b in pg.locator('[data-parcel]').all()] == ['buding'], 'only the happy one sends something'); unpack(pg, 'buding'); pg.click('[data-open]', force=True); G = data(pg, 'ahui2')
    pg.wait_for_function("SHOP_UI.state.phase === 'greet'"); ok(line(pg) == G['back']['job'] and 'm-bad' in pg.get_attribute('#shGuest', 'class'), 'he brings up the first thing that went wrong'); ready(pg); s = st(pg)
    ok({k: v['id'] for k, v in s['wear'].items()} == {k: v['id'] for k, v in bad['wear'].items()}, 'in what he was given'); racked = pg.eval_on_selector_all('.ware[aria-pressed=true]', 'e => e.map(x => x.dataset.i)'); ok(set(racked) == {'tie', 'heart'}, f'what can come off has an empty place on the rail: {racked}')
    tap(pg, 'tie'); ok('neck' not in st(pg)['wear'] and line(pg) == G['drop'], 'the tie comes off'); tap(pg, 'tie'); ok(st(pg)['wear']['neck']['id'] == 'tie' and line(pg) == G['keep'], 'and goes back on'); ok(st(pg)['tried'] == [], 'neither costs any tea')
    def poke(x, y):   # character units
        r = pg.evaluate("(() => { const r = document.querySelector('#shBody svg').getBoundingClientRect(); return [r.left, r.top, r.width / 400]; })()"); pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2]); pg.wait_for_function("!SHOP_UI.state.busy")
    poke(172, 208); ok('glasses' not in st(pg)['wear'], 'a tap on the glasses takes them off'); n = st(pg)['wear']; poke(164, 400); poke(180, 560); ok(st(pg)['wear'] == n, 'shirt and trousers stay on')
    tap(pg, 'turtle'); tap(pg, 'turtle'); ok(st(pg)['wear'] == n, 'taking the new sweater off gives him his own top back'); pg.click('#shWallBtn')
    # pleasing him after all, from the wall: the parcel is there the next time the sign is
    pg.click('[data-shot=ahui]'); pg.click('[data-invite=ahui]'); ready(pg)
    for id in BEST['ahui']: tap(pg, id)
    pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); pg.click('[data-next]'); pg.wait_for_selector('.wall'); pg.click('[data-back]'); ok(pg.locator('[data-parcel=ahui]').count() == 1, 'better late than never'); pg.context.close()

    # ---------- saves from before the van came ----------
    older = lambda ids: {k: {'wear': {'top': {'id': 'ocbd'}, 'bottom': {'id': 'chinos'}}, 'pose': 'stand', 'hearts': [True] * (2 if k == 'buding' else 3), 'extra': True, 'look': True} for k in ids}
    pg = page({'v': 1, 'day': 2, 'i': 0, 'shots': older(GIFTS)}); s = st(pg); ok(s['day'] == 2 and all(q['look'] == 'base' for q in s['shots'].values()) and s['gifts'] == [], 'both days done in the old version'); ok(pg.locator('[data-parcel]').count() == 6, 'six parcels at once')
    for id in GIFTS: unpack(pg, id)
    ok(st(pg)['song'] == 1, 'the tape starts to play'); van(pg, 'vinyl', 2); pg.reload(); ok(pg.is_visible('[data-open]') and st(pg)['crates'] == {'2': 'vinyl'}, 'the crate is there after a reload'); door(pg); ok(st(pg)['guest'] == 'ahui2' and st(pg)['crate'] == 'vinyl', 'day 3 begins'); pg.context.close()
    pg = page({'v': 1, 'day': 1, 'i': 1, 'shots': older(['ahui', 'buding', 'keke', 'tuanzi'])}); ok(pg.locator('[data-parcel]').count() == 3, 'in the middle of day 2: three parcels')
    for id in GIFTS[:3]: unpack(pg, id)
    ok(pg.is_visible('[data-open]'), 'but no van: the day has begun'); door(pg); ok(st(pg)['guest'] == 'xiaoli' and st(pg)['crate'] == '' and not pg.locator('.ware.fresh').count(), 'it goes on without a crate'); pg.context.close()
    # leaving in the middle of the delivery
    pg = page({'v': 1, 'day': 1, 'i': 0, 'shots': {}}); ok(pg.is_visible('[data-truck]'), 'no crate chosen yet: the sign says so'); pg.click('[data-truck]', force=True); pg.wait_for_function("SHOP_UI.state.phase === 'truck' && !SHOP_UI.state.busy"); pg.click('[data-crate=gym]')
    pg.click('#shFree'); pg.click('#btnShop'); ok(st(pg)['phase'] == 'sign' and pg.is_visible('[data-truck]') and not pg.locator('.shop.alley').count(), 'to free dressing and back: the van is still waiting'); pg.click('[data-truck]', force=True); pg.wait_for_function("SHOP_UI.state.phase === 'truck' && !SHOP_UI.state.busy")
    pg.click('#shWallBtn') if pg.is_visible('#shWallBtn') else None; pg.context.close()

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
    poke(172, 208); ok('glasses' not in st(pg)['wear'] and line(pg) == G['off']['sunnies']['t'], 'a tap on the sunglasses takes them off')
    poke(200, 380); ok('outer' not in st(pg)['wear'] and line(pg) == G['off']['a2']['t'], 'a tap on the jacket takes it off')
    n = st(pg)['wear']; poke(200, 380); poke(200, 560); poke(200, 120); ok(st(pg)['wear'] == n, 'their own clothes stay on, whatever is tapped')
    tap(pg, 'overalls'); poke(178, 560); ok(st(pg)['wear']['bottom'] == was['bottom'], 'overalls off again, own trousers back'); tap(pg, 'breton'); poke(200, 380); ok(st(pg)['wear']['top'] == was['top'], 'striped top off again')
    pg.click('#shSay'); ok(line(pg) == G['hello'], 'a tap on the bubble repeats the request'); pg.context.close()

    # ---------- unsure, and taken off too early ----------
    pg = page({'v': 1, 'day': 1, 'i': 0, 'shots': {}, 'crates': {'1': 'gym'}}); door(pg)
    tap(pg, 'capelet'); tap(pg, 'capelet'); pg.wait_for_timeout(5000); ok('shine' not in st(pg)['found'], 'taken off too early: she keeps it to herself')
    tap(pg, 'capelet'); pg.wait_for_function("SHOP_UI.state.found.includes('shine')", timeout=7000); ok(True, 'left on, she warms to it')
    # the wall stops the clock, and gives the visit back
    before = st(pg)['wear']; pg.evaluate("localStorage.setItem('x', 1)"); pg.click('#shFree'); ok(pg.is_visible('#app') and not pg.is_visible('#shop'), 'to free dressing')
    pg.click('#btnShop'); ok(pg.is_visible('#shop') and st(pg)['wear'] == before and st(pg)['guest'] == 'tuanzi', 'back in the shop, she is still there'); tap(pg, 'ballet')
    ok(st(pg)['wear']['shoes']['id'] == 'ballet', 'and goes on trying'); pg.context.close()
    shot = {'wear': {'top': {'id': 'ocbd'}}, 'pose': 'stand', 'hearts': [True, True, False]}
    pg = page({'v': 1, 'day': 1, 'i': 0, 'shots': {'ahui': shot}, 'crates': {'1': 'prof'}}); door(pg); tap(pg, 'teadress')
    pg.click('#shWallBtn'); ok(pg.is_visible('.wall'), 'the wall opens during a visit'); pg.keyboard.press('Escape'); ok(st(pg)['phase'] == 'try' and st(pg)['wear']['dress']['id'] == 'teadress', 'the visit goes on where it was')
    pg.reload(); ok(st(pg)['day'] == 1 and st(pg)['i'] == 0 and '第 2 天' in pg.inner_text('.plank'), 'reloading keeps the day'); pg.context.close()

    # ---------- free dressing keeps its own save ----------
    old = {'v': 1, 'species': 'fox', 'palIdx': 0, 'fur': {'main': '#f08a3a'}, 'body': 'boy', 'pose': 'stand', 'expr': 'smile', 'name': '橘子', 'eyes': {'style': 'boy', 'color': '#43a4e5'},
           'hair': {'id': 'none', 'color': '#f08a3a'}, 'backHair': {'id': 'none'}, 'wear': {'top': {'id': 'fisherman'}, 'bottom': {'id': 'cord'}}, 'bg': 'campus'}
    pg = page(free=old); pg.click('.sh-side', force=True); ok(pg.is_visible('#app'), 'the sign leads to free dressing'); got = json.loads(pg.evaluate(f"localStorage.getItem('{FREE}')"))
    ok(got['species'] == 'fox' and got['wear']['top']['id'] == 'fisherman' and got['wear']['bottom']['id'] == 'cord', 'an outfit saved before the shop existed is still there'); pg.context.close()

    # ---------- damaged saves ----------
    for name, bad in {'not json': '{', 'a number': '5', 'null': 'null', 'an array': '[]', 'far day': {'v': 1, 'day': 99, 'i': 4, 'shots': {}}, 'negative': {'day': -3, 'i': 'x', 'shots': 7},
                      'end of a day': {'v': 1, 'day': 0, 'i': 3, 'shots': {}}, 'odd presents': {'v': 1, 'day': 1, 'i': 1, 'shots': {}, 'gifts': ['ahui', 'nope', 7, None], 'crates': {'1': 'farm', '9': 'x', '2': 5}, 'tape': 'loud', 'last': 'nobody'}, 'presents of another kind': {'v': 1, 'day': 2, 'i': 1, 'shots': {}, 'gifts': 'all', 'crates': [1, 2], 'tape': 99}, 'odd photos': {'v': 1, 'day': 1, 'i': 1, 'shots': {'ahui': {'wear': {'top': {'id': 'nope'}, 'zzz': 1, 'hat': None}, 'hearts': 'abc', 'pose': 'x'}, 'nobody': {}, 'buding': None, 'keke': {'wear': 3}}}}.items():
        n0 = len(errs); pg = page(bad); ok(pg.is_visible('.sh-sign button.sh-cta') and len(errs) == n0, f'save "{name}": the sign is there')
        if pg.locator('[data-open]').count(): door(pg); ok(st(pg)['phase'] == 'try', f'save "{name}": customers come in')
        if name == 'odd presents': ok(st(pg)['gifts'] == ['ahui'] and st(pg)['crates'] == {} and st(pg)['tape'] == 0, 'only the present that makes sense is kept')
        if name == 'odd photos': pg.click('#shWallBtn'); pg.click('[data-shot=ahui]'); ok(pg.locator('#shNight [data-shot]').count() == 1, 'only the photo that makes sense is kept')
        pg.context.close()

    # two photos of the day got lost: it still ends, and counts what is there
    pg = page({'v': 1, 'day': 0, 'i': 2, 'shots': {}}, motion='reduce'); door(pg); tap(pg, 'ocbd'); pg.click('#shMirror'); pg.wait_for_function("SHOP_UI.state.phase === 'result'"); pg.click('[data-next]')
    pg.wait_for_timeout(1500); ok(pg.locator('.closing .photo').count() == 1 and pg.locator('.closing .peg').count() == 2 and '还差' in pg.inner_text('#shNight'), 'a day with lost photos closes'); pg.context.close()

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
    else: SIZES = [(390, 844), (1280, 800), (375, 667), (740, 360)]
    for (w, h), start in zip(SIZES, [None, {'v': 1, 'day': 1, 'i': 0, 'shots': older(GIFTS[:3])}, {'v': 1, 'day': 2, 'i': 0, 'shots': older(GIFTS)}, {'v': 1, 'day': 3, 'i': 2, 'shots': older(GIFTS), 'gifts': GIFTS, 'crates': {'3': 'lost'}}]):
        pg = page(start, w=w, h=h, motion='reduce'); seen = set(); stuck = 0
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
