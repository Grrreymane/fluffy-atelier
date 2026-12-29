/* ===== music.js — background music, synthesized live with Web Audio (no audio files) =====
   Track 0, the shop's own: a bossa nova, 16 bars at 126 bpm (~30 s): electric piano comping the classic bossa rhythm, a
   plucked melody that varies from one pass to the next, bass on root and fifth, shaker, rim clicks on the bossa clave and
   a soft kick. Tracks 1 and 2 are the two sides of the rabbit's tape: a waltz she hums over a guitar, and a slow tune
   hummed in the bathroom, echo and dripping tap included. BGM.track(n) changes the tape.
   BGM.start(ac) begins (or resumes) playback on a shared AudioContext; BGM.stop() fades out; BGM.duck() dips the
   music for a moment (photo, results). The scheduler looks ahead ~0.25 s on a timer, so tabs in the background
   keep time; when the page is hidden the music fades out and picks up again when it is shown. */
const BGM = (() => {
  const BPM = 126, BEAT = 60 / BPM, BAR = BEAT * 4, VOL = .5;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // chords as MIDI notes: bass root, then a close voicing for the piano (F major, a ii-V tour)
  const CH = {   // rootless voicings (the bass has the root), so chords ring soft instead of muddy
    Fmaj7: [41, [64, 67, 69, 72]], G7: [43, [65, 69, 71, 76]], Gm7: [43, [65, 69, 70, 74]], C7: [48, [64, 67, 70, 74]],
    Am7: [45, [64, 67, 69, 72]], D7: [50, [66, 69, 72, 76]], Bbmaj7: [46, [65, 69, 72, 74]], Bbm6: [46, [65, 67, 70, 73]],
    Em7b5: [40, [62, 64, 67, 70]], A7: [45, [61, 64, 67, 71]], Dm7: [50, [65, 69, 72, 76]],
  };
  // two chords per bar where a bar is split
  const PROG = [['Fmaj7'], ['Fmaj7'], ['G7'], ['G7'], ['Gm7'], ['C7'], ['Fmaj7'], ['Em7b5', 'A7'],
    ['Dm7'], ['D7'], ['Gm7'], ['C7'], ['Bbmaj7'], ['Bbm6'], ['Am7', 'D7'], ['Gm7', 'C7']];
  const SCALE = [0, 2, 4, 5, 7, 9, 11].map(x => x + 65);   // F major from F4
  // bossa comping (in beats): pushes on the "and"s, as on a nylon guitar
  const COMP = [[0, .45], [1.5, .4], [2.5, .4], [3.5, .45]];
  const CLAVE = [[0, 0], [0, 1.5], [0, 3], [1, 1], [1, 2.5]];        // 3-2 clave over two bars: [bar parity, beat]

  let ac = null, out = null, bus = null, room = null, cur = 0, swap = 0, on = false, timer = null, next = 0, step = 0, pass = 0, noiseBuf = null;

  function graph() {
    out = ac.createGain(); out.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    const warm = ac.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200;
    bus = ac.createGain(); bus.gain.value = 1;
    bus.connect(warm).connect(comp).connect(out).connect(ac.destination);
    // a small room: two short feedback delays, low in the mix
    for (const [t, fb] of [[.113, .28], [.171, .22]]) {
      const d = ac.createDelay(1), g = ac.createGain(), w = ac.createGain(), lp = ac.createBiquadFilter();
      d.delayTime.value = t; g.gain.value = fb; w.gain.value = .14; lp.type = 'lowpass'; lp.frequency.value = 2400;
      bus.connect(d); d.connect(lp).connect(g).connect(d); lp.connect(w).connect(warm);
    }
    // a tiled bathroom, for whoever sings in it
    const len = Math.round(ac.sampleRate * 1.7), ir = ac.createBuffer(2, len, ac.sampleRate), rv = ac.createConvolver(), wet = ac.createGain(), cut = ac.createBiquadFilter(), rnd = seeded(77);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    room = ac.createGain(); rv.buffer = ir; wet.gain.value = .5; cut.type = 'lowpass'; cut.frequency.value = 3200; room.connect(rv).connect(cut).connect(wet).connect(warm);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dec, sus = 0) {
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(.0001, sus || .0001), t + a + dec);
  }
  // electric piano: sine carrier with a decaying FM bark, a touch of tremolo-free warmth
  function epiano(m, t, dur, vel) {
    const f = mtof(m), c = ac.createOscillator(), mo = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; mo.frequency.value = f * 2;
    mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * .08, t + .35);
    mo.connect(mg).connect(c.frequency); c.connect(g).connect(bus);
    env(g, t, .006, .055 * vel, dur, 0);
    c.start(t); mo.start(t); c.stop(t + dur + .1); mo.stop(t + dur + .1);
  }
  // plucked melody: triangle through a closing lowpass
  function pluck(m, t, dur, vel) {
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur);
    o.connect(lp).connect(g).connect(bus);
    env(g, t, .004, .09 * vel, dur, 0);
    o.start(t); o.stop(t + dur + .05);
  }
  function bass(m, t, dur) {
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m);
    lp.type = 'lowpass'; lp.frequency.value = 420;
    o.connect(lp).connect(g).connect(bus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.setTargetAtTime(.0001, t + dur * .7, .08);
    o.start(t); o.stop(t + dur + .4);
  }
  function hit(t, freq, q, vol, dur) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    s.connect(f).connect(g).connect(bus);
    env(g, t, .002, vol, dur);
    s.start(t); s.stop(t + dur + .02);
  }
  function kick(t) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + .12);
    o.connect(g).connect(bus); env(g, t, .003, .2, .22);
    o.start(t); o.stop(t + .26);
  }
  // a seeded melody for one bar: chord tones on strong beats, scale steps between, with rests
  function melodyBar(bar, chord, rnd) {
    const tones = chord[1].map(m => m + 12 * (m < 67 ? 1 : 0));
    const rhythms = [[0, 1, 1.5, 2.5, 3], [0, .5, 1.5, 2, 3.5], [.5, 1.5, 2.5], [0, 1.5, 3], [0, 1, 2, 2.5, 3.5]];
    const r = rhythms[Math.floor(rnd() * rhythms.length)];
    let cur = tones[Math.floor(rnd() * tones.length)];
    const notes = [];
    for (let i = 0; i < r.length; i++) {
      const strong = r[i] % 1 === 0;
      if (strong) cur = tones.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
      else { const k = SCALE.findIndex(s => (s % 12) === (cur % 12)); const dir = rnd() < .5 ? -1 : 1; const s2 = SCALE[(k + dir + 7) % 7]; cur = s2 + 12 * Math.round((cur - s2) / 12); }
      const len = (i + 1 < r.length ? r[i + 1] : 4) - r[i];
      notes.push([r[i], cur, Math.min(len, 1.2)]);
    }
    return notes;
  }
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  function scheduleBar(t, bar) {
    const parts = PROG[bar], half = parts.length > 1;
    const chordAt = beat => CH[parts[half && beat >= 2 ? 1 : 0]];
    // piano comping
    for (const [b, len] of COMP) { const ch = chordAt(b); for (const m of ch[1]) epiano(m, t + b * BEAT, len * BEAT + .25, .8 + (b === 0 ? .2 : 0)); }
    // bass: root (dotted quarter), fifth, fifth, root pickup
    for (const [b, d, iv] of [[0, 1.5, 0], [1.5, .5, 7], [2, 1.5, 7], [3.5, .5, 0]]) { const ch = chordAt(b); bass(ch[0] + (half && b >= 2 ? 0 : iv) - (iv && ch[0] + iv > 52 ? 12 : 0), t + b * BEAT, d * BEAT); }
    // shaker on every eighth (accents on the "and"s), clave, kick on 1 and 3
    for (let e = 0; e < 8; e++) hit(t + e * BEAT / 2, 7000, 1.2, e % 2 ? .05 : .028, .06);
    for (const [p, b] of CLAVE) if (bar % 2 === p) hit(t + b * BEAT, 1800, 8, .09, .05);
    kick(t); kick(t + 2 * BEAT);
    // melody: first pass full, second pass a variation, third pass sparse (room for the piano), then again
    const mode = pass % 3;
    if (mode === 2 && bar % 2) return;
    const rnd = seeded(1 + bar * 97 + (mode === 1 ? 5003 : 0) + Math.floor(pass / 3) * 131);
    for (const [b, m, len] of melodyBar(bar, chordAt(0), rnd)) pluck(m, t + b * BEAT + (rnd() - .5) * .012, len * BEAT, .8 + rnd() * .3);
  }
  /* ---- the rabbit's tape ---- */
  /* humming: a soft tone that slides into the note and starts to waver when it is held; echo: how much of the bathroom */
  function hum(m, t, dur, vel, from, echo = 0) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g2 = ac.createGain(), lp = ac.createBiquadFilter(), g = ac.createGain(), f = mtof(m), end = t + dur;
    o.type = 'triangle'; o2.type = 'sine'; g2.gain.value = .35; lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = .4;
    for (const [q, k] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(mtof(from || m) * k, t); q.frequency.exponentialRampToValueAtTime(f * k, t + .07); vg.connect(q.detune); }
    v.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + Math.min(.28, dur * .5)); vg.gain.linearRampToValueAtTime(15, t + Math.max(.3, dur * .8)); v.connect(vg);
    o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(bus); if (echo) { const e = ac.createGain(); e.gain.value = echo; g.connect(e).connect(room); }
    const p = .1 * vel; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + .06); g.gain.linearRampToValueAtTime(p * .8, t + dur * .6); g.gain.linearRampToValueAtTime(.0001, end + .1);
    for (const q of [o, o2, v]) { q.start(t); q.stop(end + .15); }
  }
  const WALTZ = { beat: .6, bars: 32, chords: 'C G/B Am Em F C/E Dm7 G7 C G/B Am Em F C/E Dm7,G7 C Am Em F C Dm7 G Am G7 C G/B Am Em F C/E Dm7,G7 C'.split(' '),
    // bass, then three strings for the picking hand
    v: { C: [48, 64, 67, 72], 'G/B': [47, 62, 67, 71], Am: [45, 64, 69, 72], Em: [40, 64, 67, 71], F: [41, 65, 69, 72], 'C/E': [40, 64, 67, 72], Dm7: [50, 65, 69, 72], G7: [43, 65, 67, 71], G: [43, 62, 67, 71] },
    // [beat, note, beats] for every bar
    tune: [[[0, 67, 1], [1, 72, 1.5], [2.5, 71, .5]], [[0, 71, 1], [1, 67, 2]], [[0, 69, 1], [1, 72, 1.5], [2.5, 71, .5]], [[0, 67, 2.6]], [[0, 65, 1], [1, 69, 1], [2, 72, 1]], [[0, 76, 2], [2, 72, 1]], [[0, 74, 1.5], [1.5, 72, .5], [2, 69, 1]], [[0, 71, 2.6]],
      [[0, 67, 1], [1, 72, 1.5], [2.5, 71, .5]], [[0, 71, 1], [1, 67, 2]], [[0, 69, 1], [1, 72, 1.5], [2.5, 71, .5]], [[0, 67, 2.6]], [[0, 65, 1], [1, 69, 1], [2, 72, 1]], [[0, 67, 1], [1, 72, 1], [2, 76, 1]], [[0, 74, 1], [1, 72, 1], [2, 71, 1]], [[0, 72, 2.5]],
      [[0, 76, 2], [2, 74, 1]], [[0, 71, 2], [2, 67, 1]], [[0, 72, 1], [1, 74, 1], [2, 76, 1]], [[0, 79, 2], [2, 76, 1]], [[0, 77, 1], [1, 76, 1], [2, 74, 1]], [[0, 74, 1.5], [1.5, 72, .5], [2, 71, 1]], [[0, 72, 2], [2, 69, 1]], [[0, 71, 1], [1, 74, 1.7]]] };
  WALTZ.tune.push(...WALTZ.tune.slice(8, 16));
  function waltzBar(t, bar) {
    const B = WALTZ.beat, two = WALTZ.chords[bar].split(','), at = b => WALTZ.v[two[b >= 2 && two[1] ? 1 : 0]], rnd = seeded(9 + bar * 31 + pass * 7);
    bass(at(0)[0], t, B * (two[1] ? 1.8 : 2.6)); if (two[1]) bass(at(2)[0], t + 2 * B, B * .9);
    [1, 3, 2, 3, 1, 2].forEach((k, i) => pluck(at(i / 2)[k], t + i * B / 2 + rnd() * .012, B * 1.3, i ? .42 : .55));
    // every third time round she leaves the guitar to itself for the first half
    if (pass % 3 === 2 && bar < 16) return;
    let last = 0; for (const [b, m, len] of WALTZ.tune[bar]) { hum(m, t + b * B + .01, len * B * .93, .95, last || m - 1); last = m; }
  }
  const BATH = { beat: 60 / 92, bars: 16, chords: 'Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7,A7 Dm7,G7 Cmaj7 Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7,A7 Dm7,G7 Cmaj7'.split(' '),
    v: { Fmaj7: [41, 64, 67, 69, 72], Em7: [40, 62, 64, 67, 71], Dm7: [38, 60, 64, 65, 69], Cmaj7: [36, 59, 62, 64, 67], A7: [45, 61, 64, 67, 71], G7: [43, 59, 62, 65, 69] },
    tune: [[[0, 76, 1.5], [1.5, 74, .5], [2, 72, 2]], [[0, 71, 1], [1, 74, 1], [2, 67, 1.8]], [[.5, 69, .5], [1, 72, 1], [2, 74, 1], [3, 77, 1]], [[0, 76, 3]], [[0, 81, 1.5], [1.5, 79, .5], [2, 76, 1.8]], [[0, 74, 1], [1, 76, 1], [2, 73, 1.8]], [[0, 74, 1], [1, 72, .5], [1.5, 74, .5], [2, 71, 1.8]], [[0, 72, 3.2]],
      [[0, 72, .5], [.5, 76, .5], [1, 77, 1], [2, 76, 1], [3, 74, 1]], [[0, 74, 1.5], [1.5, 71, .5], [2, 67, 1.8]], [[0, 69, 1], [1, 72, .5], [1.5, 74, .5], [2, 77, 1], [3, 76, 1]], [[0, 74, 1], [1, 72, 2.6]], [[0, 81, 1], [1, 79, 1], [2, 76, 1], [3, 72, 1]], [[0, 74, 1], [1, 76, 1], [2, 73, 1.8]], [[0, 77, 1], [1, 74, 1], [2, 71, 1], [3, 74, 1]], [[0, 72, 3.4]]] };
  function drip(t, k) { const o = ac.createOscillator(), g = ac.createGain(), e = ac.createGain(); o.frequency.setValueAtTime(900 * k, t); o.frequency.exponentialRampToValueAtTime(2100 * k, t + .05); e.gain.value = .9; o.connect(g); g.connect(bus); g.connect(e).connect(room); env(g, t, .003, .035, .08); o.start(t); o.stop(t + .12); }
  function bathBar(t, bar) {
    const B = BATH.beat, two = BATH.chords[bar].split(','), at = b => BATH.v[two[b >= 2 && two[1] ? 1 : 0]], rnd = seeded(5 + bar * 41 + pass * 13);
    for (const [b, len] of [[0, 1.4], [2.5, 1.1]]) for (const m of at(b).slice(1)) epiano(m, t + b * B + rnd() * .01, len * B + .3, b ? .62 : .8);
    bass(at(0)[0] + (at(0)[0] < 40 ? 12 : 0), t, B * 1.6); bass(at(2)[0] + (at(2)[0] < 40 ? 12 : 0), t + 2 * B, B * 1.5);
    kick(t); kick(t + 2.5 * B); for (const b of [1, 3]) hit(t + b * B, 2300, 3, .075, .07); for (let e = 0; e < 8; e++) hit(t + e * B / 2 + (e % 2 ? .035 : 0), 8200, 1.4, e % 2 ? .018 : .03, .045);
    if (rnd() < .55) drip(t + (rnd() * 7 | 0) * B / 2 + .02, .8 + rnd() * .5);
    if (pass % 3 === 2 && bar < 8) return;
    let last = 0; for (const [b, m, len] of BATH.tune[bar]) { hum(m, t + b * B + .012, len * B * .92, .85, last || m - 2, .8); last = m; }
  }
  const TRACKS = [{ len: BAR, bars: 16, play: scheduleBar }, { len: WALTZ.beat * 3, bars: WALTZ.bars, play: waltzBar }, { len: BATH.beat * 4, bars: BATH.bars, play: bathBar }];
  function lay() { const T = TRACKS[cur]; T.play(next, step); next += T.len; step++; if (step >= T.bars) { step = 0; pass++; } }
  function tick() { while (next < ac.currentTime + .3) lay(); }
  /* another tape: this one fades, the next starts from its first bar */
  function track(n) {
    if (n === cur || !TRACKS[n]) return; cur = n; step = pass = 0; clearTimeout(swap); if (!on || !ac) return;
    fade(0, .3); next = ac.currentTime + .55; swap = setTimeout(() => { if (on) fade(VOL, .3); }, 400);
  }
  function fade(to, sec) {
    if (!out) return;
    const t = ac.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(to, t + sec);
  }
  function start(a) {
    if (!a) return;
    if (!ac) { ac = a; graph(); ac.addEventListener && ac.addEventListener('statechange', () => { if (on && ac.state === 'running') { next = Math.max(next, ac.currentTime + .05); fade(VOL, .8); } }); }
    if (on) return;
    on = true;
    next = Math.max(next, ac.currentTime + .1);
    if (!timer) timer = setInterval(tick, 90);
    tick(); fade(VOL, 1.2);
  }
  function stop() {
    if (!on) return;
    on = false; fade(0, .5);
    setTimeout(() => { if (!on && timer) { clearInterval(timer); timer = null; } }, 600);
  }
  // dip the music for a moment (photo, results), then bring it back
  function duck(sec = 2.2) {
    if (!on || !out) return;
    const t = ac.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(VOL * .3, t + .15); out.gain.setValueAtTime(VOL * .3, t + sec); out.gain.linearRampToValueAtTime(VOL, t + sec + .8);
  }
  // render whole passes into an OfflineAudioContext (tests, exporting a clip)
  function renderTo(offline, sec, n = 0) {
    ac = offline; graph(); out.gain.value = VOL; cur = n; next = .05; step = 0; pass = 0;
    while (next < sec) lay();
    return offline.startRendering();
  }
  return { start, stop, duck, track, renderTo, get playing() { return on; }, get current() { return cur; }, get context() { return ac; } };
})();
