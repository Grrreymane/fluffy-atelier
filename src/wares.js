/* ===== wares.js — the clothes as goods: on a hanger, on a shelf, on a peg =====
   Every piece is the game's own drawing without an animal in it (renderCharacter with ghost). WARE_BOX, measured by
   tools/ware_boxes.py, says how much room each one takes, so nothing is cropped and everything stands on the shelf. */
const WARE_BODY = 'boy';
const HUNG = new Set(['top', 'outer', 'dress', 'bottom']);
const BIBS = new Set(['overalls', 'shortalls']);   // trousers with a bib hang by their straps, not from clips
const WARE_FIT = { 'held:balloon': [282, 93, 72, 118] };   // only a little of the balloon's long string
const wareBox = (slot, id) => {
  const b = WARE_FIT[slot + ':' + id] || WARE_BOX[slot + ':' + id] || [92, 230, 216, 262];
  return slot === 'face' ? [b[0] - 12, b[1] - 24, b[2] + 24, b[3] + 34] : b;   // stickers come on a little card
};
/* jackets that hang open show their lining down to this height */
const LINING = { blazer: 446, tweed: 470, chore: 486, denimjk: 462, varsity: 466, cardigan: 470, waistcoat: 440, waxed: 500 };
function hangerArt(slot, id) {
  const wood = '#b98a5e', ink = '#7a5442', wire = '#c99a3f';
  const hook = (x, y) => { const d = `M${x},${y}v-12Q${x},${y - 20} ${x + 6},${y - 22}Q${x + 13},${y - 25} ${x + 10},${y - 33}Q${x + 6},${y - 41} ${x - 3},${y - 37}`; return ln(d, ink, 5.2) + ln(d, wire, 2.8); };
  if (slot === 'bottom' && !BIBS.has(id)) return hook(200, 404) + path('M156,399h88a4,4 0 0,1 0,8h-88a4,4 0 0,1 0,-8z', { fill: wood, stroke: ink, 'stroke-width': 2 })
    + [166, 234].map(x => path(`M${x - 6},402h12v13h-12z`, { fill: wire, stroke: ink, 'stroke-width': 1.8, 'stroke-linejoin': 'round' })).join('');
  return hook(200, 274) + path('M200,271C214,276 240,292 252,303Q256,309 248,310Q222,300 200,298Q178,300 152,310Q144,309 148,303C160,292 186,276 200,271Z', { fill: wood, stroke: ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' })
    + ln('M198,275C184,280 164,293 153,304', '#d8ae84', 2.4);
}
function wareState(slot, w) {
  const p = SPECIES.fox.pals[0];
  return { species: 'fox', fur: Object.assign({}, p), body: WARE_BODY, pose: 'stand', expr: 'smile', eyes: { style: 'boy', color: p.eye }, hair: { id: 'none' }, wear: { [slot]: w } };
}
let wareN = 0;
/* { svg, w, h }: the drawing and the room it needs, in the character's own units */
function wareSVG(slot, w) {
  const box = wareBox(slot, w.id);
  let svg = renderCharacter(wareState(slot, w), { id: 'w' + (++wareN), noAnim: true, ghost: true, viewBox: box.join(' ') });
  if (HUNG.has(slot)) {
    const it = itemOf(slot, w), K = BODIES[WARE_BODY], lin = darken(it.c1, .42), lc = lineOf(it.c1), hem = slot === 'outer' && LINING[w.id];
    let back = hangerArt(slot, w.id);
    if (BIBS.has(w.id)) back += [-1, 1].map(d => ln(`M${CX + d * 24},334L${CX + d * 30},296`, lc, 11) + ln(`M${CX + d * 24},334L${CX + d * 30},296`, it.c1, 6.5)).join('');
    else if (slot === 'bottom') back += path(`M${CX - K.wa - 2},411Q${CX},419 ${CX + K.wa + 2},411Q${CX},404 ${CX - K.wa - 2},411Z`, { fill: lin });
    else {
      // the inside of the back, seen through the neck and between the open fronts
      back += path(`M${CX - K.neck - 8},297Q${CX},280 ${CX + K.neck + 8},297Q${CX},322 ${CX - K.neck - 8},297Z`, { fill: lin, stroke: lc, 'stroke-width': 2.2 });
      if (hem) back += path(`M${CX - K.neck - 4},296L${CX - 34},330V${hem}H${CX + 34}V330L${CX + K.neck + 4},296Q${CX},306 ${CX - K.neck - 4},296Z`, { fill: lin, stroke: lc, 'stroke-width': 2 }) + ln(`M${CX - 24},352V${hem - 40}M${CX + 24},352V${hem - 40}`, lighten(lin, .12), 1.4, { opacity: .5 });
    }
    svg = svg.replace('</defs>', '</defs>' + back);
  } else if (slot === 'face') {
    const [x, y, cw, ch] = box, mid = x + cw / 2;
    svg = svg.replace('</defs>', '</defs>' + path(`M${x + 4},${y + 1.5}h${cw - 8}a3,3 0 0,1 3,3v${ch - 9}a3,3 0 0,1 -3,3h${8 - cw}a-3,3 0 0,1 -3,-3v${9 - ch}a3,3 0 0,1 3,-3z`, { fill: '#fbf3e1', stroke: '#7a5442', 'stroke-width': 1.8 }) + circ(mid, y + 8, 2.6, { fill: '#744a32', stroke: '#7a5442', 'stroke-width': 1.2 }));
  }
  return { svg, w: box[2], h: box[3] };
}
/* the bare hanger left on the rail while its garment is being worn; same box, so it hangs in the same place */
function bareHanger(slot, id) {
  const box = wareBox(slot, id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}">${hangerArt(slot, id)}</svg>`;
}
