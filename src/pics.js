/* ===== pics.js — drawings that do not change are painted once, onto a canvas =====
   A background is some two thousand elements. Kept in the page, thirteen of them on cards would be far too many, and even
   one is a lot to paint again whenever something moves over it. */
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
/* paints an <svg> that has a width and a height; `done` gets a canvas of that size (or the picture itself, if a canvas will not do) */
function paintOnce(svg, w, h, done) {
  const im = new Image(); im.alt = '';
  im.onload = () => { let el = im; try { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); el = c; } catch (e) { /* the picture will do */ } done(el); };
  im.onerror = () => done(im);
  im.src = svgURL(svg);
}
/* an <img> for a card, showing the drawing `draw(w, h)` as soon as it is ready. Each is made once, one after another, with
   a breath for the page in between, and shared by all the cards that want it */
const PICS = new Map(); let picLine = Promise.resolve();
function pic(key, draw, w = 400, h = 500) {
  if (!PICS.has(key)) {
    PICS.set(key, '');
    picLine = picLine.then(() => new Promise(next => paintOnce(draw(w, h), w, h, el => {
      let url = el.src; try { if (el.toDataURL) url = el.toDataURL('image/jpeg', .88); } catch (e) { url = svgURL(draw(w, h)); }
      PICS.set(key, url); document.querySelectorAll(`img[data-pic="${key}"]`).forEach(i => { i.src = url; }); setTimeout(next, 16);
    })));
  }
  const url = PICS.get(key);
  return `<img alt="" data-pic="${key}"${url ? ` src="${url}"` : ''}>`;
}
const scenePic = id => pic('bg-' + id, (w, h) => renderScene(id, 'pic', { noAnim: true, wh: [w, h] }));
