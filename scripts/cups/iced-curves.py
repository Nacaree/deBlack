"""Redraw an iced drink's cup body from curves.

    python iced-curves.py <cup.webp> <out.webp>

The cup body (below the lid rim) is a tapered plastic cup: its sides become smooth
curves that keep the steps of its bottom rings, and its base an ellipse, each measured from the cut-out. The lid or topping above
the rim keeps its own outline: fitting ellipses to lids turned flat lids into domes
(tried 14 Dec 2026). make-cup.sh runs this for every cup that isn't hot-*.
"""
import sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter1d

src, out = sys.argv[1:3]
im = np.asarray(Image.open(src).convert('RGBA'))
a = im[:, :, 3]; b = a > 128; H, W = b.shape
rows = np.where(b.any(1))[0]; top, bot = rows[0], rows[-1]; ch = bot - top
L = np.full(H, np.nan); R = np.full(H, np.nan)
L[rows] = b[rows].argmax(1); R[rows] = W - 1 - b[rows, ::-1].argmax(1)

# Lid rim (or cup rim on a frappe): the widest row in the top half.
up = rows[rows < top + .5 * ch]
yr = up[np.argmax(R[up] - L[up])]

# Sides: gentle curves (quadratic) through the body, refitted without outliers. A cup's
# side is nearly straight but flares a little under the lid; a ruler line left a notch.
body = rows[(rows > yr + .06 * ch) & (rows < top + .74 * ch)]
def side(x):
  y = body.astype(float); keep = np.ones(len(y), bool)
  for _ in range(3):
    p = np.polyfit(y[keep], x[body][keep], 2)
    r = np.abs(x[body] - np.polyval(p, y)); keep = r < max(2, np.percentile(r, 80))
  return lambda yy: np.polyval(p, yy)
fl, fr = side(L), side(R)

# Rings: near the bottom the cup steps inward at its moulded rings. Keep those steps:
# take how far the real edge sits inside the curve, force it to only ever move inward
# going down (so bulges and lumps drop out, steps stay), then round the step corners.
def pava(v):
  # Non-decreasing least-squares fit (pool adjacent violators).
  vals, wts = [], []
  for x in v:
    vals.append(x); wts.append(1)
    while len(vals) > 1 and vals[-2] > vals[-1]:
      w = wts[-2] + wts[-1]; vals[-2] = (vals[-2] * wts[-2] + vals[-1] * wts[-1]) / w
      wts[-2] = w; vals.pop(); wts.pop()
  return np.repeat(vals, wts)
yy = np.arange(int(yr + .06 * ch), bot + 1)
def stepped(x, f, sign):
  r = sign * (np.nan_to_num(x[yy], nan=f(yy[-1])) - f(yy))
  d = gaussian_filter1d(np.maximum(pava(r), 0), 2.5)
  full = np.zeros(H); full[yy] = sign * d; full[bot + 1:] = sign * d[-1]
  return lambda q: f(q) + np.interp(q, np.arange(H), full)
fl, fr = stepped(L, fl, 1), stepped(R, fr, -1)

# Base: the ellipse that best follows the bottom edge.
ybot = np.where(b.any(0), H - 1 - b[::-1].argmax(0), np.nan)
best = None
for yb in range(int(top + .75 * ch), bot):
  xl, xr = fl(yb), fr(yb); xcb = (xl + xr) / 2; Ab = (xr - xl) / 2
  cc = np.arange(int(xl + Ab * .15), int(xr - Ab * .15)); sb = np.sqrt(np.clip(1 - ((cc - xcb) / Ab) ** 2, 0, 1))
  ok = ~np.isnan(ybot[cc]) & (sb > .3)
  if ok.sum() < 10: continue
  Bb = np.median((ybot[cc][ok] - yb) / sb[ok])
  if Bb <= 0: continue
  err = np.mean(np.abs(ybot[cc][ok] - (yb + Bb * sb[ok])))
  if best is None or err < best[0]: best = (err, yb, xcb, Ab, Bb)
_, yb, xcb, Ab, Bb = best

S = 4
def draw(fn):
  c = np.zeros((H * S, W * S), np.uint8); fn(c)
  return cv2.resize(c.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) / 255

# Body: from just under the rim down to the base. Over the first BLEND rows the edge
# moves gradually from the cut-out's own edge to the curve, so there is no step.
yj = int(yr + .05 * ch); BLEND = max(8, int(.06 * ch))
ys = np.arange(yj, int(yb) + 1).astype(float)
w = np.clip((ys - yj) / BLEND, 0, 1); w = w * w * (3 - 2 * w)
xl = (1 - w) * np.nan_to_num(L[yj:int(yb) + 1], nan=fl(yj)) + w * fl(ys)
xr = (1 - w) * np.nan_to_num(R[yj:int(yb) + 1], nan=fr(yj)) + w * fr(ys)
outline = np.concatenate([np.stack([xl, ys], 1), np.stack([xr, ys], 1)[::-1]])
body_a = draw(lambda c: (
  cv2.fillPoly(c, [np.round(outline * S * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4),
  cv2.ellipse(c, (int(xcb * S), int(yb * S)), (int(Ab * S), int(Bb * S)), 0, 0, 360, 255, -1, cv2.LINE_AA)))
body_a[:yj] = 0

# Top (lid or topping): the cut-out as it is.
top_a = a.astype(np.float32) / 255; top_a[yj:] = 0

na = np.maximum(top_a, body_a)

# Colour for any pixel the new outline adds: the nearest well-inside cup pixel.
inside = distance_transform_edt(b)
solid = (a > 250) & (inside > 3)
_, idx = distance_transform_edt(~solid, return_indices=True)
rgb = np.where(solid[..., None], im[:, :, :3], im[:, :, :3][idx[0], idx[1]])
res = np.dstack([rgb, (np.clip(na, 0, 1) * 255 + .5).astype(np.uint8)])
Image.fromarray(res).save(out, 'WEBP', quality=90, method=6)
print(f'{out}: body redrawn from curves')
