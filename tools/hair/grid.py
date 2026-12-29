# A hairstyle of the reference sheet enlarged, with a grid in our head coordinates over it.
# usage: SHEET=sheet.png python3 tools/hair/grid.py curtain|swirl|sweep|shag|swept|cloud out.png [x0 y0 x1 y1] [zoom]
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
im = Image.open(os.environ['SHEET']).convert('RGB')
cells = {'curtain': (40, 0, 500, 415), 'swirl': (550, 0, 1000, 415), 'sweep': (1040, 0, 1500, 415), 'shag': (40, 500, 500, 915), 'swept': (550, 500, 1000, 915), 'cloud': (1040, 500, 1500, 915)}
def eyes(name):
    x0, y0, x1, y1 = cells[name]; a = np.asarray(im.crop((x0, y0, x1, y1))).astype(int)
    m = (a[:, :, 2] > 130) & (a[:, :, 0] < 90); ys, xs = np.nonzero(m); mid = (xs.min() + xs.max()) / 2
    L, R = xs[xs < mid], xs[xs >= mid]
    return x0 + (L.min() + L.max()) / 2, x0 + (R.min() + R.max()) / 2, y0 + (ys.min() + ys.max()) / 2
def mapping(name):
    l, r, cy = eyes(name); s = 95 / (r - l) * .86; cx = (l + r) / 2
    return (lambda X, Y: (cx + (X - 200) / s, cy + (Y - 224) / s)), s
if __name__ == '__main__':
    name, out = sys.argv[1:3]; X0, Y0, X1, Y1 = map(float, sys.argv[3:7]) if len(sys.argv) > 6 else (40, 60, 360, 270); Z = float(sys.argv[7]) if len(sys.argv) > 7 else 6.6
    f, s = mapping(name); a, b = f(X0, Y0), f(X1, Y1)
    W, H = int((X1 - X0) * Z), int((Y1 - Y0) * Z); P = im.crop((a[0], a[1], b[0], b[1])).resize((W, H), Image.LANCZOS); d = ImageDraw.Draw(P, 'RGBA')
    fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    for X in range(int(X0 // 10 * 10), int(X1) + 1, 10): u = (X - X0) * Z; d.line([(u, 0), (u, H)], fill=(0, 90, 255, 150 if X % 50 == 0 else 60), width=1)
    for Y in range(int(Y0 // 10 * 10), int(Y1) + 1, 10): v = (Y - Y0) * Z; d.line([(0, v), (W, v)], fill=(0, 90, 255, 150 if Y % 50 == 0 else 60), width=1)
    for X in range(int(X0 // 20 * 20), int(X1) + 1, 20):
        for Y in range(int(Y0 // 20 * 20), int(Y1) + 1, 40): d.text(((X - X0) * Z + 2, (Y - Y0) * Z + 1), f'{X},{Y}', fill=(0, 40, 160, 230), font=fn)
    P.save(out); print(name, P.size, round(s, 4))
