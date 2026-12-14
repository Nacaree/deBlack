"""Cut a cup out of an (upscaled) photo and save it for the menu.

    python cut.py <mask-tool> <photo> <out.webp>

Steps: macOS Vision finds the cup (the mask tool built from mask.swift), the cup is
straightened if it leans more than 0.3 degrees (measured on its centre line), cropped
with a small margin and shrunk to 720 px wide. Pixels on the soft edge take the colour
of the nearest solid cup pixel, so the white backdrop doesn't show as a light halo
on the dark page.
"""
import subprocess, sys, tempfile, os
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt

WIDTH = 720          # every menu cup is this wide (sharp on phones and when zoomed)
PAD = 6              # margin around the cup, in upscaled pixels
MAX_LEAN = 0.3       # degrees; below this the cup is left as it is
BLUR = float(os.environ.get('CUP_BLUR', 6))     # upscaled px; see the blur step below
INSET = float(os.environ.get('CUP_INSET', 10))  # upscaled px (~3 px in the 720 px file) recoloured
EDGE = float(os.environ.get('CUP_EDGE', 0.12))  # edge fade: Vision's mask fades over ~25 upscaled px,
                     # which looks fuzzy on the dark page. Keep only mask values 0.5 +/- EDGE as the
                     # fade (same outline, narrower fade): ~1 px after shrinking. 0.5 = untouched.

tool, src, out = sys.argv[1:4]

with tempfile.TemporaryDirectory() as tmp:
  mask_path = os.path.join(tmp, 'mask.png')
  subprocess.run([tool, src, mask_path], check=True, capture_output=True)
  m = np.asarray(Image.open(mask_path).convert('L'))
I = np.asarray(Image.open(src).convert('RGB'))

# Lean: fit a line through the middle of each row of the cup body (below the lid).
b = m > 128
rows = np.where(b.any(1))[0]
left = b.argmax(1).astype(float)
right = (b.shape[1] - 1 - b[:, ::-1].argmax(1)).astype(float)
body = rows[int(len(rows) * .35):int(len(rows) * .9)]
k, c0 = np.polyfit(body, (left[body] + right[body]) / 2, 1)
lean = np.degrees(np.arctan(k))

# Vision works out the cut-out at a low resolution and stretches it, so its outline is
# a staircase of tiny steps. A light blur at the upscaled size melts the steps before the
# edge is sharpened below; it works at the scale of the steps, so the outline stays put.
if BLUR:
  m = np.clip(cv2.GaussianBlur(m.astype(np.float32), (0, 0), BLUR), 0, 255).astype(np.uint8)
if EDGE < 0.5:
  t = np.clip((m / 255.0 - (0.5 - EDGE)) / (2 * EDGE), 0, 1)
  m = (t * t * (3 - 2 * t) * 255 + .5).astype(np.uint8)

rgba = np.dstack([I, m])
if abs(lean) > MAX_LEAN:
  h, w = b.shape
  R = cv2.getRotationMatrix2D((c0 + k * h / 2, h / 2), -lean, 1)
  rgba = cv2.warpAffine(rgba, R, (w, h), flags=cv2.INTER_CUBIC)

ys, xs = np.where(rgba[:, :, 3] > 128)
y0, y1 = max(ys.min() - PAD, 0), ys.max() + PAD + 1
x0, x1 = max(xs.min() - PAD, 0), xs.max() + PAD + 1
crop = rgba[y0:y1, x0:x1].copy()

# The photo's own edge pixels are a blend of cup and white backdrop (camera blur, JPEG),
# which shows as a thin white line on the dark page. So the colour of the outer INSET
# upscaled px of the cup is taken from further in, too. The outline doesn't move.
inside = distance_transform_edt(crop[:, :, 3] > 128)
solid = (crop[:, :, 3] > 250) & (inside > INSET)
_, idx = distance_transform_edt(~solid, return_indices=True)
crop[:, :, :3] = crop[:, :, :3][idx[0], idx[1]]

height = round(crop.shape[0] * WIDTH / crop.shape[1])
small = cv2.resize(crop, (WIDTH, height), interpolation=cv2.INTER_AREA)
Image.fromarray(small).save(out, 'WEBP', quality=90, method=6)
print(f'{out}: {WIDTH} x {height} (straightened {lean:.2f} deg)' if abs(lean) > MAX_LEAN
      else f'{out}: {WIDTH} x {height}')
