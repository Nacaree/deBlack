"""Make a saved mask whose lid rim has the Iced Latte's rounded profile.

    python lid-rim.py <mask-tool> <upscaled-photo.png> <out-mask.png>

Some dome lids come out with the rim's ends sticking out like pointed wings: the rim
is widest at its bottom edge and then steps straight in to the cup. The Iced Latte's
rim is widest in the middle of its band and rounds off underneath. This finds the rim
(the widest row in the top half of the cup) and redraws the rows around it with the
Latte's profile, scaled to this cup and joined to its own dome above and body below.
Save the result as masks/<cup-name>.png and make-cup.sh uses it. First used for the
Iced Green Tea, Iced Red Tea and Iced Fresh Milk (16 Dec 2026).
"""
import subprocess, sys, tempfile, os
import numpy as np, cv2
from PIL import Image
from scipy.interpolate import PchipInterpolator

# The Iced Latte's rim (ice-latte.webp, 720 px wide): half-width as a share of the
# widest, at rows above (-) and below (+) the widest row, in 720-px-file pixels.
LATTE = [(-60, .911), (-45, .963), (-30, .976), (-15, .987), (0, 1.0), (15, .951)]
FROM, TO = -75, 30   # rows redrawn, in the same units; the ends join this cup's own outline

tool, src, out = sys.argv[1:4]
with tempfile.TemporaryDirectory() as tmp:
  mp = os.path.join(tmp, 'mask.png')
  subprocess.run([tool, src, mp], check=True, capture_output=True)
  W, H = Image.open(src).size
  m = np.asarray(Image.open(mp).convert('L').resize((W, H))).astype(np.float32)

b = m > 128
rows = np.where(b.any(1))[0]; top, bot = rows[0], rows[-1]
L = b.argmax(1).astype(float); R = (W - 1 - b[:, ::-1].argmax(1)).astype(float)
up = rows[rows < top + .5 * (bot - top)]
yw = up[np.argmax((R - L)[up])]
A = (R[yw] - L[yw]) / 2; c = (R[yw] + L[yw]) / 2
s = A / 354                      # this photo's pixels per 720-px-file pixel at the rim
y0, y1 = int(yw + FROM * s), int(yw + TO * s)

# The ends take this cup's own half-width (measured about its rim centre), so the new
# rim joins the dome above and the body below without a step.
hw0 = max(c - L[y0], R[y0] - c); hw1 = max(c - L[y1], R[y1] - c)
pts = [(y0, hw0)] + [(yw + dy * s, A * r) for dy, r in LATTE] + [(y1, hw1)]
f = PchipInterpolator([p[0] for p in pts], [p[1] for p in pts])
ys = np.arange(y0, y1 + .01, .25); hw = f(ys)
poly = np.array([(c - h, y) for y, h in zip(ys, hw)] + [(c + h, y) for y, h in zip(ys[::-1], hw[::-1])])
S = 4
big = np.zeros((H * S, W * S), np.uint8)
cv2.fillPoly(big, [np.round(poly * S * 16).astype(np.int32)], 255, cv2.LINE_AA, shift=4)
rim = cv2.resize(big.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)

res = m.copy()
res[y0 + 1:y1] = rim[y0 + 1:y1]
Image.fromarray(res.astype(np.uint8)).save(out)
print(f'{out}: rim at row {yw}, {2 * A:.0f} px wide, rows {y0}-{y1} redrawn')
