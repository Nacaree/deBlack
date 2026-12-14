"""Rebuild a paper hot cup's outline from curves.

    python hot-curves.py <cup.webp> <out.webp>

White paper cups on a white backdrop give the cut-out a lumpy rim. A hot cup is a
simple shape, so its outline is redrawn as: rim = ellipse, sides = straight lines,
base = ellipse, each measured from the cut-out. make-cup.sh runs this for hot-* cups.
"""
import sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt
src, out = sys.argv[1:3]
im = np.asarray(Image.open(src).convert('RGBA'))
a = im[:,:,3]; b = a > 128; H, W = b.shape
rows = np.where(b.any(1))[0]; top, bot = rows[0], rows[-1]; ch = bot - top
L = np.full(H, np.nan); R = np.full(H, np.nan)
L[rows] = b[rows].argmax(1); R[rows] = W-1-b[rows, ::-1].argmax(1)
# Rim: widest row in the top 35% of the cup.
up = rows[rows < top + .35*ch]
wid = R[up]-L[up]; yr = up[np.argmax(wid)]
xc = (L[yr]+R[yr])/2; A = (R[yr]-L[yr])/2
# Top arc: first cup row per column, fit the ellipse height B.
cols = np.arange(int(xc-A*.9), int(xc+A*.9))
ytop = b[:, cols].argmax(0).astype(float)
s = np.sqrt(np.clip(1-((cols-xc)/A)**2, 0, 1))
B = np.median((yr-ytop)[s > .5] / s[s > .5])
# Sides: straight lines through the body rows (robust refit).
body = rows[(rows > yr + .12*ch) & (rows < top + .85*ch)]
def line(x):
  y = body.astype(float); keep = np.ones(len(y), bool)
  for _ in range(3):
    k, c = np.polyfit(y[keep], x[body][keep], 1); r = np.abs(x[body] - (k*y + c)); keep = r < max(2, np.percentile(r, 80))
  return k, c
kl, cl = line(L); kr, cr = line(R)
# Base: try base heights; ellipse half-width from the side lines there; height Bb fitted to the bottom edge.
cols2 = np.arange(W)
ybot = np.where(b.any(0), H-1-b[::-1].argmax(0), np.nan)
best = None
for yb in range(int(top+.75*ch), bot):
  xl, xr = kl*yb+cl, kr*yb+cr; xcb = (xl+xr)/2; Ab = (xr-xl)/2
  cc = np.arange(int(xl+Ab*.15), int(xr-Ab*.15)); sb = np.sqrt(np.clip(1-((cc-xcb)/Ab)**2, 0, 1))
  ok = ~np.isnan(ybot[cc]) & (sb > .3)
  Bb = np.median((ybot[cc][ok]-yb)/sb[ok])
  if Bb <= 0: continue
  err = np.mean(np.abs(ybot[cc][ok] - (yb + Bb*sb[ok])))
  if best is None or err < best[0]: best = (err, yb, xcb, Ab, Bb)
_, yb, xcb, Ab, Bb = best
# Draw at 4x and shrink, for smooth antialiased edges.
S = 4; c = np.zeros((H*S, W*S), np.uint8)
cv2.ellipse(c, (int(xc*S), int(yr*S)), (int(A*S), int(B*S)), 0, 0, 360, 255, -1, cv2.LINE_AA)
cv2.ellipse(c, (int(xcb*S), int(yb*S)), (int(Ab*S), int(Bb*S)), 0, 0, 360, 255, -1, cv2.LINE_AA)
poly = np.array([[kl*yr+cl, yr], [kr*yr+cr, yr], [kr*yb+cr, yb], [kl*yb+cl, yb]]) * S
cv2.fillPoly(c, [poly.astype(np.int32)], 255, cv2.LINE_AA)
na = cv2.resize(c.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)
# Colour: every pixel takes the nearest well-inside cup pixel's colour where needed.
inside = distance_transform_edt(b)
solid = (a > 250) & (inside > 3)
_, idx = distance_transform_edt(~solid, return_indices=True)
rgb = im[:,:,:3][idx[0], idx[1]]
rgb = np.where((solid)[...,None], im[:,:,:3], rgb)
res = np.dstack([rgb, np.clip(na, 0, 255).astype(np.uint8)])
Image.fromarray(res).save(out, 'WEBP', quality=90, method=6)
print(out, f'rim A={A:.0f} B={B:.0f}  base Ab={Ab:.0f} Bb={Bb:.0f}')
