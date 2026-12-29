# Shadows are multiplied on (mix-blend-mode: multiply). A shadow inside a clipped / masked / faded group that does
# not also hold the fill under it multiplies with nothing and shows as a flat lilac patch. This test renders ~190
# characters twice from the built core, with the shadow colour swapped for white (multiplying by white must change
# nothing) and with the shadows switched off, in Chrome, and reports any cell where the two differ. It also checks
# every garment on its hanger or shelf (no animal inside, so nothing for a cast shadow to fall on), the shop's
# interior by day and night, the alley behind it, the presents, parcels, crates and children's drawings, all the backgrounds,
# the live game with its idle animations frozen at three moments, all twelve visits, the doorstep and the van.
# usage: python3 test/shadow_iso.py
import json, os, subprocess, io, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = tempfile.mkdtemp(prefix='shadow_iso_')
core = open(os.path.join(ROOT, 'dist/core.js'), encoding='utf8').read()
game = open(os.path.join(ROOT, 'dist/game.html'), encoding='utf8').read()
TINT = "const SHADOW_TINT = '#d9c8e0', SHADOW_GAIN = 7.3,"
assert core.count(TINT) == 1 and game.count(TINT) == 1, 'shadow constants not found'
# white: shadows multiply white (no visible change if they blend with what is under them); none: no shadows.
# Both use a white tint so the back hair (multiplied by hand) is the same in both.
VARIANTS = {'white': "const SHADOW_TINT = '#ffffff', SHADOW_GAIN = 7.3,", 'none': "const SHADOW_TINT = '#ffffff', SHADOW_GAIN = 0,"}
for k, v in VARIANTS.items():
    open(f'{TMP}/core_{k}.js', 'w', encoding='utf8').write(core.replace(TINT, v))
    open(f'{TMP}/game_{k}.html', 'w', encoding='utf8').write(game.replace(TINT, v))

GEN = r"""
const fs = require('fs');
const [, , coreFile, out] = process.argv;
const C = require(coreFile);
const states = [];
const base = { top: { id: 'tee' }, bottom: { id: 'jeans' } };
const mk = (sp, body, pose, wear, hair = 'none', back = 'none', pal = 0) => { const p = C.SPECIES[sp].pals[pal % C.SPECIES[sp].pals.length]; return { species: sp, fur: Object.assign({}, p), body, pose, expr: 'smile', eyes: { style: 'sparkle', color: p.eye }, hair: { id: hair }, backHair: { id: back }, wear }; };
let k = 0;
for (const slot of Object.keys(C.ITEMS)) for (const it of C.ITEMS[slot]) {
  const w = Object.assign({}, base); if (slot === 'dress') { delete w.top; delete w.bottom; } w[slot] = { id: it.id };
  k++;
  states.push([slot + ':' + it.id, mk(C.SPECIES_ORDER[k % 7], ['girl', 'boy', 'chub'][k % 3], slot === 'held' ? 'stand' : C.POSES[k % C.POSES.length].id, w)]);
}
for (const sp of C.SPECIES_ORDER) for (const body of ['girl', 'boy', 'chub']) states.push([sp + '/' + body, mk(sp, body, 'stand', {}, 'none', 'none', 1)]);
for (const pose of C.POSES.map(p => p.id)) for (const body of ['girl', 'boy', 'chub']) states.push(['pose ' + pose + '/' + body, mk('tiger', body, pose, { top: { id: 'ocbd', pat: 'gingham' }, bottom: { id: 'pleated', pat: 'tartan' }, outer: { id: 'tweed' } })]);
for (const h of C.HAIRS.map(x => x.id)) states.push(['hair ' + h, mk('bunny', 'girl', 'stand', base, h, h === 'none' ? 'none' : 'wavy', 1)]);
for (const pat of C.PATTERNS.map(p => p.id)) states.push(['pattern ' + pat, mk('cat', 'boy', 'stand', { top: { id: 'flannel', pat }, bottom: { id: 'cord', pat }, outer: { id: 'chore', pat } })]);
let n = 0;
fs.writeFileSync(out + '.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#fff;width:1500px;display:grid;grid-template-columns:repeat(10,150px)}svg{width:150px;height:270px;display:block}</style>${states.map(([t, s]) => C.renderCharacter(s, { id: 'q' + (++n), noAnim: true })).join('')}`);
fs.writeFileSync(out + '.json', JSON.stringify(states.map(s => s[0])));
const goods = Object.keys(C.WARE_BOX), room = L => C.shopScene('r' + (++n), L, { wh: [450, 390] });
fs.writeFileSync(out + '_goods.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#744a32;width:1500px}div{display:grid;grid-template-columns:repeat(10,150px)}span{height:180px;display:grid;place-items:center}span svg{width:146px;height:176px}</style><div>${goods.map(q => `<span>${C.wareSVG(q.split(':')[0], { id: q.split(':')[1] }).svg}</span>`).join('')}</div>${room(C.SHOP_DAY)}${room(C.SHOP_NIGHT)}`);
fs.writeFileSync(out + '_goods.json', JSON.stringify(goods));
const bits = [], put = (name, [w, h], art) => bits.push([name, w, h, art]), kids = [['wolf', { top: { id: 'fisherman' }, bottom: { id: 'chinos' } }], ['cat', { dress: { id: 'lolita' }, hat: { id: 'bigbow' } }], ['bear', { top: { id: 'ocbd' }, outer: { id: 'chore' }, bottom: { id: 'cord' } }], ['bunny', { dress: { id: 'teadress' } }], ['deer', { outer: { id: 'tweed' }, bottom: { id: 'jeans' }, glasses: { id: 'round' } }]];
for (const id in C.GIFT_BOX) if (id !== 'dafu') put('present ' + id, C.GIFT_BOX[id], C.giftArt(id, 'g' + (++n)));
for (const id in C.PARCEL_BOX) put('parcel ' + id, C.PARCEL_BOX[id], C.parcelArt(id, 'g' + (++n)));
for (const id in C.CRATE_LAY) put('crate ' + id, [1, 1], C.crateArt(id, 'g' + (++n)));
['green', 'tail', 'grin', 'shoes', 'me'].forEach((how, i) => put('drawing ' + how, [98, 80], C.kidSheet('g' + (++n), { species: kids[i][0], main: C.SPECIES[kids[i][0]].pals[0].main, wear: kids[i][1] }, how)));
for (const k of ['yes', 'so', 'no']) put('tag ' + k, [1, 1], `<svg viewBox="-13 -21 26 34">${C.woolTag(k)}</svg>`);
fs.writeFileSync(out + '_bits.html', `<!doctype html><meta charset=utf-8><style>*{animation:none!important}body{margin:0;background:#a8744d;width:1500px}div{display:grid;grid-template-columns:repeat(6,250px)}span{height:250px;display:grid;place-items:center}span svg{width:230px;height:230px;overflow:visible}</style><div>${bits.map(q => `<span>${q[3]}</span>`).join('')}</div>${C.alleyScene('aly', { wh: [900, 780] })}`);
fs.writeFileSync(out + '_bits.json', JSON.stringify(bits.map(q => q[0])));
fs.writeFileSync(out + '_scenes.html', `<!doctype html><meta charset=utf-8><style>*{animation:none!important}body{margin:0;width:1600px;display:grid;grid-template-columns:repeat(4,400px)}svg{width:400px;height:500px;display:block}</style>${C.SCENES.map((q, i) => C.renderScene(q.id, 'bg' + i, { noAnim: true })).join('')}`);
fs.writeFileSync(out + '_scenes.json', JSON.stringify(C.SCENES.map(q => q.id)));
"""
open(f'{TMP}/gen.js', 'w').write(GEN)
for k in VARIANTS: subprocess.run(['node', f'{TMP}/gen.js', f'{TMP}/core_{k}.js', f'{TMP}/sheet_{k}'], check=True)
labels = json.load(open(f'{TMP}/sheet_white.json')); goods = json.load(open(f'{TMP}/sheet_white_goods.json')); places = json.load(open(f'{TMP}/sheet_white_scenes.json')); bits = json.load(open(f'{TMP}/sheet_white_bits.json'))

def blobs(a, b):
    # differences that survive a 1px erosion (anti-aliasing slivers along clip edges do not count)
    return ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 10 else 0).filter(ImageFilter.MinFilter(3))

LIVE = {"species": "fox", "body": "girl", "pose": "wave", "hair": {"id": "curtain"}, "backHair": {"id": "straight"},
        "wear": {"top": {"id": "blouse"}, "bottom": {"id": "pleated", "pat": "tartan"}, "outer": {"id": "cardigan"}, "hat": {"id": "beret"},
                 "socks": {"id": "knee"}, "shoes": {"id": "maryjane"}, "held": {"id": "boba"}}}
BEST = {'ahui': ['fisherman', 'chinos', 'loafer', 'bouquet'], 'buding': ['lolita', 'bigbow', 'maryjane'], 'keke': ['ocbd', 'cord', 'bowtie', 'newsboy'],
        'tuanzi': ['teadress', 'capelet', 'ballet', 'wand'], 'xiaoli': ['tweed', 'round', 'books', 'watch'], 'dafu': ['hoodie', 'overalls', 'balloon', 'pins']}
# the regulars, each with a different crate on the rail; every present is in the room by then
AGAIN = {'ahui2': 'gala', 'buding2': 'prof', 'tuanzi2': 'gym', 'xiaoli2': 'dance', 'keke2': 'farm', 'dafu2': 'lost'}
SAVE = {'v': 1, 'day': 4, 'i': 0, 'crates': {}, 'gifts': list(BEST), 'last': 'dafu', 'shots': {g: {'wear': {}, 'pose': 'stand', 'hearts': [True] * 3, 'extra': True, 'look': ''} for g in BEST}}
INIT = lambda save: "localStorage.setItem('fluffy-atelier-v1-shop', %s)" % json.dumps(json.dumps(save))
STILL = "document.getAnimations().forEach(a => { if (a.effect.getComputedTiming().iterations === Infinity) { a.pause(); a.currentTime = 300; } else a.finish(); })"
shots, live, rack, guest, land, small = {}, {}, {}, {}, {}, {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1500, 'height': 900})
    for k in VARIANTS:
        pg.goto(f'file://{TMP}/sheet_{k}.html'); pg.wait_for_timeout(1200)
        shots[k] = Image.open(io.BytesIO(pg.screenshot(full_page=True))).convert('RGB')
        pg.goto(f'file://{TMP}/sheet_{k}_goods.html'); pg.wait_for_timeout(1200); rack[k] = Image.open(io.BytesIO(pg.screenshot(full_page=True))).convert('RGB')
        pg.goto(f'file://{TMP}/sheet_{k}_bits.html'); pg.wait_for_timeout(1200); small[k] = Image.open(io.BytesIO(pg.screenshot(full_page=True))).convert('RGB')
        pg.set_viewport_size({'width': 1600, 'height': 900}); pg.goto(f'file://{TMP}/sheet_{k}_scenes.html'); pg.wait_for_timeout(1500); land[k] = Image.open(io.BytesIO(pg.screenshot(full_page=True))).convert('RGB'); pg.set_viewport_size({'width': 1500, 'height': 900})
    for k in VARIANTS:
        ctx = b.new_context(viewport={'width': 1280, 'height': 800}); g = ctx.new_page()
        g.goto(f'file://{TMP}/game_{k}.html?mode=free'); g.wait_for_timeout(1000)
        g.evaluate("(patch) => { const s = JSON.parse(localStorage.getItem('fluffy-atelier-v1')); Object.assign(s, patch); localStorage.setItem('fluffy-atelier-v1', JSON.stringify(s)); }", LIVE)
        g.reload(); g.wait_for_selector('#curtain.gone', state='attached'); g.wait_for_timeout(700)
        for t in (300, 900, 1700):
            g.evaluate(f"document.getAnimations().forEach(a => {{ a.pause(); a.currentTime = {t}; }})"); g.wait_for_timeout(120)
            live[(k, t)] = Image.open(io.BytesIO(g.screenshot(clip={'x': 0, 'y': 50, 'width': 768, 'height': 750}))).convert('RGB')
        ctx.close()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); ctx.add_init_script(INIT(SAVE)); g = ctx.new_page(); g.goto(f'file://{TMP}/game_{k}.html?lang=zh')
        def keep(name):   # idle animations stop at the same moment in both builds, one-off ones are over (else they differ by how fast the page was)
            g.wait_for_timeout(500); g.evaluate(STILL); g.wait_for_timeout(120); guest[(k, name)] = Image.open(io.BytesIO(g.screenshot())).convert('RGB')
        for who in list(BEST) + list(AGAIN):
            g.evaluate("([g, c]) => { const b = document.createElement('button'); b.dataset.invite = g; if (c) b.dataset.with = c; document.querySelector('#shop').appendChild(b); b.click(); b.remove(); }", [who, AGAIN.get(who)])
            g.wait_for_function("SHOP_UI.state.phase === 'greet' || SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy"); g.evaluate("document.querySelector('#shSay').click()")
            # one of everything: the last piece of each kind on the rail
            wear = BEST.get(who) or g.evaluate("() => { const q = {}; for (const b of document.querySelectorAll('#shInner .ware')) q[b.dataset.s] = b.dataset.i; if (q.dress) { delete q.top; delete q.bottom; } return Object.values(q).slice(0, 7); }")
            for id in wear: g.wait_for_function("SHOP_UI.state.phase === 'try' && !SHOP_UI.state.busy"); g.evaluate("id => { const b = document.querySelector(`.ware[data-i=${id}]`); if (b.getAttribute('aria-pressed') === 'false') b.click(); }", id)
            keep(who)
        ctx.close()
        for name, save in {'doorstep': {**SAVE, 'gifts': []}, 'alley': {**SAVE, 'day': 1}}.items():
            # with everything moving: what hops or is picked up is painted apart from the room behind it
            ctx = b.new_context(viewport={'width': 390, 'height': 844}); ctx.add_init_script(INIT(save)); g = ctx.new_page(); g.goto(f'file://{TMP}/game_{k}.html?lang=zh'); g.wait_for_timeout(500)
            if name == 'alley': g.evaluate("document.querySelector('[data-truck]').click()"); g.wait_for_function("!SHOP_UI.state.busy"); g.evaluate("document.querySelector('[data-crate]').click()")
            keep(name); ctx.close()
    b.close()

d = blobs(shots['white'], shots['none'])
bad = []
for i, lab in enumerate(labels):
    x, y = (i % 10) * 150, (i // 10) * 270
    cell = d.crop((x, y, x + 150, y + 270))
    if cell.getbbox(): bad.append((lab, sum(cell.histogram()[255:]), cell.getbbox()))
live_bad = [t for t in (300, 900, 1700) if blobs(live[('white', t)], live[('none', t)]).getbbox()]
print(f'{len(labels)} characters checked, {len(bad)} with shadows cut off from their fill', bad[:10])
print(f'live game (3 animation moments): {len(live_bad)} with problems', live_bad)
d = blobs(rack['white'], rack['none']); rows = (len(goods) + 9) // 10
rack_bad = [q for i, q in enumerate(goods) if d.crop((i % 10 * 150, i // 10 * 180, i % 10 * 150 + 150, i // 10 * 180 + 180)).getbbox()]
room_bad = d.crop((0, rows * 180, 1500, d.height)).getbbox()
print(f'{len(goods)} garments without an animal in them: {len(rack_bad)} with problems', rack_bad[:12], '; interior', room_bad or 'fine')
d = blobs(small['white'], small['none']); rows = (len(bits) + 5) // 6
bits_bad = [q for i, q in enumerate(bits) if d.crop((i % 6 * 250, i // 6 * 250, i % 6 * 250 + 250, i // 6 * 250 + 250)).getbbox()]; alley_bad = d.crop((0, rows * 250, 1500, d.height)).getbbox()
print(f'{len(bits)} presents, parcels, crates, drawings and tags: {len(bits_bad)} with problems', bits_bad, '; alley', alley_bad or 'fine')
d = blobs(land['white'], land['none']); land_bad = []
for i, q in enumerate(places):
    e = d.crop((i % 4 * 400, i // 4 * 500, i % 4 * 400 + 400, i // 4 * 500 + 500))
    if e.getbbox(): land_bad.append((q, e.histogram()[255], e.getbbox()))
print(f'{len(places)} backgrounds: {len(land_bad)} with problems', land_bad)
guest_bad = []
seen = [name for k, name in guest if k == 'white']
for g in seen:   # the page scales the guest to fractions of a pixel, so a handful of edge pixels may differ between two loads
    e = blobs(guest[('white', g)], guest[('none', g)])
    if e.histogram()[255] > 12: guest_bad.append((g, e.getbbox()))
print(f'{len(seen)} moments in the shop ({len(BEST) + len(AGAIN)} visits, the doorstep, the van): {len(guest_bad)} with problems', guest_bad)
raise SystemExit(1 if bad or live_bad or rack_bad or room_bad or bits_bad or alley_bad or land_bad or guest_bad else 0)
