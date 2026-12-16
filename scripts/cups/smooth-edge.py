"""Smooth a bumpy outline on a cup's dome lid.

    python smooth-edge.py <in.webp> <out.webp> [top-rows]

The Vision cut-out leaves small bumps along a clear lid's edge (the Iced Green Lemon Tea's
right side, from the Iced Green Tea's lid). This takes the outline above `top-rows`
(default: the dome, down to just above the rim's shoulder), smooths it along its length,
and redraws the cup's edge there with soft (anti-aliased) alpha. Pixels newly inside
take the colour of the nearest pixel that was already inside. The rest of the cup is
left as it was. make-cup.sh calls it for cups in smooth-edges.txt. First used 17 Dec 2026.
"""
import sys, numpy as np, cv2
from PIL import Image
src, out = sys.argv[1:3]
SIGMA = 18   # px along the outline: larger = smoother
SS = 4       # supersampling for the redrawn edge

a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
H, W = a.shape[:2]
al = a[..., 3] > 127
if len(sys.argv) > 3:
    TOP = int(sys.argv[3])
else:
    # the dome ends where the outline jumps out to the rim's shoulder
    L = al.argmax(1); R = W - 1 - al[:, ::-1].argmax(1); w = R - L
    TOP = next(y for y in range(H // 8, H // 3) if w[y + 3] - w[y] >= 5) - 3

cs, _ = cv2.findContours(al.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cs, key=len)[:, 0, :].astype(np.float64)
n = len(c)
# smooth the closed outline (Gaussian along its length)
k = int(SIGMA * 3)
g = np.exp(-0.5 * (np.arange(-k, k + 1) / SIGMA) ** 2); g /= g.sum()
pad = np.concatenate([c[-k:], c, c[:k]])
sm = np.stack([np.convolve(pad[:, i], g, 'valid') for i in range(2)], 1)
# use the smoothed outline only above TOP, fading back to the original over 12 rows
w = np.clip((TOP - c[:, 1]) / 12, 0, 1)[:, None]
new = c * (1 - w) + sm * w

# draw it with soft edges
m = np.zeros((H * SS, W * SS), np.uint8)
cv2.fillPoly(m, [np.round((new + .5) * SS - .5).astype(np.int32)], 255, cv2.LINE_8)
alpha = cv2.resize(m.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)

# colour for pixels that were outside: nearest pixel that was inside
inside = (a[..., 3] > 200).astype(np.uint8)
_, lab = cv2.distanceTransformWithLabels(1 - inside, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
ys, xs = np.nonzero(inside)
src_idx = np.zeros(lab.max() + 1, np.int64)
lbl_in = lab[ys, xs]
src_idx[lbl_in] = ys * W + xs
flat = a[..., :3].reshape(-1, 3)
fill = flat[src_idx[lab]].reshape(H, W, 3)

res = a.copy()
zone = np.zeros((H, W), bool); zone[:TOP + 2] = True
res[..., :3] = np.where((zone & (inside == 0))[..., None], fill, a[..., :3])
res[..., 3] = np.where(zone, alpha, a[..., 3])
Image.fromarray(res.round().astype(np.uint8)).save(out, 'WEBP', quality=90, method=6)
print(out, 'smoothed rows 0 -', TOP)
