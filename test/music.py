# background music: render each of the three songs offline in Chrome (~61 s: two passes of the first one) and check that
# it is audible, never clips, has no silent gaps and no denormal / NaN output, that no two of them are the same, and that
# they are about equally loud, so changing the tape is no jolt. Writes test/out/music0.wav … music2.wav to listen to.
# usage: python3 test/music.py
import os, wave, struct, math
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, SEC = 44100, 61
SONGS = 3
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.join(ROOT, 'dist/game.html') + '?mode=free'); pg.wait_for_timeout(800)
    songs = [pg.evaluate(f"""async () => {{
      const off = new OfflineAudioContext(2, {SR * SEC}, {SR});
      const buf = await BGM.renderTo(off, {SEC - 1}, {n});
      const L = buf.getChannelData(0), out = new Array(Math.ceil(L.length / 441));
      // per 10 ms block: peak and rms
      for (let i = 0; i < out.length; i++) {{ let pk = 0, ss = 0, n = 0; for (let j = i * 441; j < Math.min(L.length, (i + 1) * 441); j++) {{ const v = L[j]; if (!isFinite(v)) return 'nan'; pk = Math.max(pk, Math.abs(v)); ss += v * v; n++; }} out[i] = [pk, Math.sqrt(ss / n)]; }}
      const pcm = Array.from(L.filter((_, i) => i % 2 === 0), v => Math.round(Math.max(-1, Math.min(1, v)) * 32767));
      return {{ blocks: out, pcm }};
    }}""") for n in range(SONGS)]
    b.close()
os.makedirs(os.path.join(ROOT, 'test', 'out'), exist_ok=True); ok = not errs; level = []
for n, data in enumerate(songs):
    assert data != 'nan', f'NaN in the output of song {n}'
    blocks = data['blocks']
    peak = max(p for p, r in blocks); rms = math.sqrt(sum(r * r for p, r in blocks) / len(blocks)); level.append(20 * math.log10(rms))
    run = longest = 0
    for p_, r in blocks[100:-100]:
        run = run + 1 if r < .003 else 0; longest = max(longest, run)
    w = wave.open(os.path.join(ROOT, 'test', 'out', f'music{n}.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR // 2)
    w.writeframes(struct.pack('<%dh' % len(data['pcm']), *[int(v) for v in data['pcm']])); w.close()
    fine = .2 < peak < .98 and .03 < rms < .3 and longest < 400; ok = ok and fine
    print(f'song {n}: peak {peak:.3f}  rms {rms:.3f} ({level[-1]:.1f} dB)  longest near-silence {longest * 10} ms', '' if fine else '  PROBLEM')
same = [(i, j) for i in range(SONGS) for j in range(i) if songs[i]['pcm'][20000:60000] == songs[j]['pcm'][20000:60000]]
if same: ok = False; print('the same song twice:', same)
if max(level) - min(level) > 6: ok = False; print(f'one is much louder than another: {max(level) - min(level):.1f} dB')
print('page errors', errs); print('OK' if ok else 'PROBLEM'); raise SystemExit(0 if ok else 1)
