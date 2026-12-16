"""Make a saved mask whose cup rim is a clean ellipse (for frappes and smoothies).

    python rim-ellipse.py <mask-tool> <upscaled-photo.png> <out-mask.png>

Where a topping meets a clear cup rim, Vision's cut-out turns the rim's ends up into
little horns. This finds the rim (the widest row in the top half of the cup), draws it
as an ellipse across that width, and keeps Vision's outline for the topping (the middle
of those rows) and for everything below the rim. Save the result as masks/<cup-name>.png
and make-cup.sh uses it. First used for the Blueberry Smoothie (16 Dec 2026).
"""
import subprocess, sys, tempfile, os
import numpy as np, cv2
from PIL import Image

DEPTH = 0.195    # the rim ellipse's height as a share of its width (measured on the Blueberry Smoothie)
TOPPING = 0.76   # the topping is kept within this share of the rim's half-width

tool, src, out = sys.argv[1:4]
with tempfile.TemporaryDirectory() as tmp:
  mp = os.path.join(tmp, 'mask.png')
  subprocess.run([tool, src, mp], check=True, capture_output=True)
  W, H = Image.open(src).size
  m = np.asarray(Image.open(mp).convert('L').resize((W, H))).astype(np.float32)

b = m > 128
rows = np.where(b.any(1))[0]; top, bot = rows[0], rows[-1]
L = b.argmax(1); R = W - 1 - b[:, ::-1].argmax(1)
up = rows[rows < top + .5 * (bot - top)]
yw = up[np.argmax((R - L)[up])]
A = (R[yw] - L[yw]) / 2; c = (R[yw] + L[yw]) / 2; B = DEPTH * A

S = 4
big = np.zeros((H * S, W * S), np.uint8)
cv2.ellipse(big, (int(c * S), int(yw * S)), (int(A * S), int(B * S)), 0, 0, 360, 255, -1, cv2.LINE_AA)
ell = cv2.resize(big.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)
band = np.zeros(W, np.float32); band[int(c - TOPPING * A):int(c + TOPPING * A)] = 1

a0 = int(yw - B)
res = m.copy()
res[a0:yw] = np.maximum(ell[a0:yw], m[a0:yw] * band)
Image.fromarray(res.astype(np.uint8)).save(out)
print(f'{out}: rim at row {yw}, {2 * A:.0f} px wide, drawn as an ellipse')
