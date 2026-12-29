# Held things must be recognisable in the hand: at least half of every item shows (the fist and the arms cover the rest),
# on every body. usage: python3 test/held.py [--list]
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = r'''
const C = require(process.argv[1] + '/dist/core.js'), out = [];
const p = C.SPECIES.fox.pals[0];
for (const def of C.ITEMS.held) for (const body of Object.keys(C.BODIES)) {
  const st = { species: 'fox', fur: p, body, pose: 'stand', expr: 'smile', eyes: { style: 'boy', color: p.eye }, hair: { id: 'none' }, backHair: { id: 'none' }, wear: { top: { id: 'tee', c1: '#5fa8a0' }, bottom: { id: 'chinos' }, held: { id: def.id } } };
  const draw = def.draw; let own = '';
  def.draw = (...a) => (own = draw(...a)); const all = C.renderCharacter(st, { id: 'a', noAnim: true });
  def.draw = () => ''; const none = C.renderCharacter(st, { id: 'a', noAnim: true }); def.draw = draw;
  out.push({ id: def.id, body, all, none, own: all.replace(/<\/defs>[^]*<\/svg>$/, '</defs>' + own + '</svg>') });
}
console.log(JSON.stringify(out));
'''
rows = json.loads(subprocess.run(['node', '-e', JS, ROOT], capture_output=True, text=True, check=True).stdout)
fails = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page()
    pg.evaluate('''() => { window.px = async s => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', '<svg width="400" height="720" ')); await i.decode(); const c = document.createElement('canvas'); c.width = 400; c.height = 720; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, 400, 720).data; };
      window.cmp = async r => { const [a, n, o] = [await px(r.all), await px(r.none), await px(r.own)]; let seen = 0, full = 0; for (let i = 0; i < a.length; i += 4) { if (o[i + 3] > 120) { full++; if (Math.abs(a[i] - n[i]) + Math.abs(a[i + 1] - n[i + 1]) + Math.abs(a[i + 2] - n[i + 2]) > 12 || a[i + 3] !== n[i + 3]) seen++; } } return [seen, full]; }; }''')
    for r in rows:
        seen, full = pg.evaluate('r => cmp(r)', r); k = seen / full
        if '--list' in sys.argv: print(f"{r['id']:10} {r['body']:5} {k:.2f} of {full}")
        if k < .5: fails += 1; print('FAIL', r['id'], r['body'], f'only {k:.0%} shows')
    b.close()
print(f'{len(rows)} checks, {fails} failed'); sys.exit(1 if fails else 0)
