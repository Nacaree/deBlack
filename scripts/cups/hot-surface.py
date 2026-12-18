"""Put a hot drink's surface into the Americano's cup, so every hot cup is the same cup.

    python hot-surface.py <drink-cup.webp> <out.webp> <cx> <cy> <a> <b>

<drink-cup.webp> is the drink's own cut-out (as cut.py and hot-curves.py leave it);
cx cy a b is the drink's surface in it: an ellipse, centre and half-axes in pixels of
that 720 px file (listed per cup in hot-surfaces.txt). The surface is mapped onto the
Americano's coffee surface, feathered at the edge, with a faint shadow where it meets
the rim, and laid into a copy of the Americano cup (scripts/cups/full/hot-americano.webp,
only read). The cup, its print and its angle are the Americano's for every hot drink:
the user's call, 16 Dec 2026, for a consistent menu.
"""
import sys, os
import numpy as np, cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, '..', '..', 'src', 'img', 'cups', 'hot-americano.webp')
TARGET = (362, 139, 322, 100)  # the Americano's coffee surface in hot-americano.webp
INSET = .96                    # take the drink's surface a little inside its edge (no rim paper)
FEATHER = 3.0                  # px, softness of the surface's edge
SHADOW = .16                   # how much darker the surface gets right at the rim
SHADOW_W = 16                  # px, how far in that shadow fades

src, out = sys.argv[1:3]
cx, cy, a, b = map(float, sys.argv[3:7])
base = np.asarray(Image.open(BASE).convert('RGBA')).astype(np.float32)
drink = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W = base.shape[:2]
tx, ty, ta, tb = TARGET

# Map the drink's surface ellipse (slightly inset) onto the Americano's.
sx, sy = ta / (a * INSET), tb / (b * INSET)
M = np.float32([[sx, 0, tx - cx * sx], [0, sy, ty - cy * sy]])
warped = cv2.warpAffine(drink, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

S = 4
big = np.zeros((H * S, W * S), np.uint8)
cv2.ellipse(big, (int(tx * S), int(ty * S)), (int(ta * S), int(tb * S)), 0, 0, 360, 255, -1, cv2.LINE_AA)
m = cv2.resize(big.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) / 255
m = cv2.GaussianBlur(m, (0, 0), FEATHER)

# Shadow: darker near the surface's edge, as the rim shades the drink in the Americano photo.
inside = (m > .5).astype(np.uint8)
dist = cv2.distanceTransform(inside, cv2.DIST_L2, 5)
shade = 1 - SHADOW * np.clip(1 - dist / SHADOW_W, 0, 1)
warped *= shade[..., None]

rgb = base[:, :, :3] * (1 - m[..., None]) + warped * m[..., None]
res = np.dstack([rgb, base[:, :, 3]])
Image.fromarray(np.clip(res + .5, 0, 255).astype(np.uint8)).save(out, 'WEBP', quality=90, method=6)
print(f'{out}: surface laid into the Americano cup')
