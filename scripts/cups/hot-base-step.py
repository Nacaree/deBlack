"""Give a hot paper cup a stepped base, like the Caramel Frappe's paper cup.

    python hot-base-step.py <in.webp> <out.webp>

A paper cup's bottom is a separate band, a little narrower than the body, with a crisp
line where the body overhangs it. The Americano's cup (every hot cup) only showed a faint
line there, and its bottom was rounded like a bowl. This redraws the lower cup the way the
Caramel Frappe's cup looks: the body's straight sides (fitted higher up), a line across
the cup (an ellipse SEAM px above the bottom in the middle, a little wider than the cup so
it meets each side at an angle), the outline stepping in STEP px where the line meets the
sides, the band's straight sides, and a bottom edge as curved as the line, with corners
rounded ROUND px.
The band's content is narrowed to match, the line is shaded (light edge above, shadow
below), and pixels newly inside take the colour of the nearest pixel inside the old
outline. Run once on a cup (make-cup.sh runs it on the Hot Americano; the other hot cups
take the Americano's cup, base included). First used 17 Dec 2026, the user's call; the
straight-sided version replaced a rounded one the same day ("make it the same").
"""
import sys, numpy as np, cv2
from PIL import Image
src, out = sys.argv[1:3]
SEAM = 76      # px from the bottom up to the line, in the middle
SIDE = 186     # px from the bottom up to where the line meets the sides
STEP = 5       # px the band is narrower than the body, each side
SHADE = .10    # darkest shadow just under the line
SHADE_W = 7    # px the shadow fades over
BEVEL = 4      # px under the line over which the band narrows (a rounded step)
CORNER = 4     # px over which the outline steps in at the line
ROUND = 9      # px radius the corners are rounded to (5, then "a bit more": 9)
WIDEN = 30     # px the line's (and the bottom's) ellipse is wider than the cup: corners
LIGHT = .04    # light edge just above the line


a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
H, W = a.shape[:2]; al = a[..., 3] > 128
xs = np.arange(W); has = al.any(0)
ybot = np.array([np.where(al[:, x])[0][-1] if has[x] else -1 for x in xs], float)
L = al.argmax(1).astype(float); R = (W-1-al[:, ::-1].argmax(1)).astype(float)
bot = int(np.where(al.any(1))[0][-1])
B = SIDE - SEAM
# the body's sides: straight lines fitted well above the bottom
yc = int(bot - SIDE)
yy = np.arange(yc-200, yc-20)
kl, cl = np.polyfit(yy, L[yy], 1); kr, cr = np.polyfit(yy, R[yy], 1)
xc = (kl*yc+cl + kr*yc+cr)/2; A = (kr*yc+cr - (kl*yc+cl))/2
# the line: an ellipse SEAM px above the bottom in the middle, a little wider than the cup so
# it meets each side at an angle (a corner, as on the Caramel Frappe's cup), not tangent
As = A + WIDEN; ycs = bot - SEAM - B
X, Y = np.meshgrid(xs.astype(np.float32), np.arange(H, dtype=np.float32))
seam = ycs + B*np.sqrt(np.clip(1-((X-xc)/As)**2, 0, 1))
def meets(k, c):            # the row where the line crosses a side line
    y = np.arange(ycs, bot, .25); x = k*y+c
    f = ycs + B*np.sqrt(np.clip(1-((x-xc)/As)**2, 0, 1)) - y
    return y[np.argmax(f <= 0)]
yl, yr = meets(kl, cl+STEP), meets(kr, cr-STEP)   # where the line reaches the band's sides
# the band's content: narrowed toward the middle by STEP each side, easing in over BEVEL px
d = Y - seam
e = np.clip(d/BEVEL, 0, 1); step = STEP*e*e*(3-2*e)
sx = (xc + (X-xc)*A/(A-step)).astype(np.float32)
res = cv2.remap(a, sx, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
# shading, anti-aliased across the line: light edge above, shadow below
below = np.clip((d+.75)/1.5, 0, 1)
shade = 1 - SHADE*below*np.clip(1-d/SHADE_W, 0, 1) + LIGHT*(1-below)*np.clip(1+d/2.5, 0, 1)
res[..., :3] *= shade[..., None]
# the outline, redrawn from shapes like the Caramel Frappe's paper cup: the body's straight
# sides, stepping in STEP px where the line meets them, the band's straight sides, and a
# bottom edge as curved as the line (a band of even height, with corners); soft edges
Yr = np.arange(H, dtype=np.float64)
def inset(y0):
    e = np.clip((Yr-y0+CORNER)/CORNER, 0, 1); return STEP*e*e*(3-2*e)   # done by the line
Ls = kl*Yr+cl+inset(yl); Rs = kr*Yr+cr-inset(yr)
ycb = bot - B
Ab = (Rs[ycb]-Ls[ycb])/2 + WIDEN
SS = 4
ys_, xs_ = np.mgrid[0:H*SS, 0:W*SS].astype(np.float32)
ys_ = (ys_+.5)/SS-.5; xs_ = (xs_+.5)/SS-.5
yi = np.clip(np.round(ys_).astype(int), 0, H-1)
inside = (xs_ > Ls[yi]) & (xs_ < Rs[yi]) & ((ys_ <= ycb) | (((xs_-xc)/Ab)**2+((ys_-ycb)/B)**2 <= 1))
# round the corners a little: opening rounds the outer ones (bottom, top of the step),
# closing the inner one (where the step meets the band)
disk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*ROUND*SS+1, 2*ROUND*SS+1))
# with a margin of empty rows around it: the cup's bottom is ~3 px from the image's edge,
# and without room below, closing flattened the bottom of the curve
pd = 3*ROUND*SS
inside = np.pad(inside.astype(np.uint8), pd)
inside = cv2.morphologyEx(inside, cv2.MORPH_OPEN, disk)
inside = cv2.morphologyEx(inside, cv2.MORPH_CLOSE, disk)[pd:-pd, pd:-pd]
alpha = cv2.resize(inside.astype(np.float32)*255, (W, H), interpolation=cv2.INTER_AREA)
# new pixels take the colour of the nearest pixel a little inside the old outline (a fallback:
# rows the old cup doesn't reach)
was = cv2.erode((res[..., 3] > 200).astype(np.uint8), np.ones((5, 5), np.uint8))
_, lab = cv2.distanceTransformWithLabels(1-was, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
iy, ix = np.nonzero(was); idx = np.zeros(lab.max()+1, np.int64); idx[lab[iy, ix]] = iy*W+ix
fill = res[..., :3].reshape(-1, 3)[idx[lab]].reshape(H, W, 3)
y0 = yc-200
zone = np.zeros((H, W), np.float32); zone[y0:] = 1; zone[y0:y0+40] = np.linspace(0, 1, 40)[:, None]
res[..., :3] = np.where(((zone > 0) & (was == 0))[..., None], fill, res[..., :3])
# where a row has both outlines, stretch its edges instead, old outline to new, over the
# outer EDGE px: the shading along the side (light at the edge, shadow on the curve) keeps
# its width, where the nearest colour smeared the light edge into a wide pale triangle
EDGE = 70
def ends(m):
    on = m > 127; has = on.any(1)
    return has, on.argmax(1).astype(np.float32), (W-1-on[:, ::-1].argmax(1)).astype(np.float32)
ho, Lo, Ro = ends(res[..., 3]); hn, Ln, Rn = ends(alpha)
mx = X.copy()
for y in range(y0, H):
    if not (ho[y] and hn[y]) or Ro[y]-Lo[y] < 3*EDGE: continue
    Lo_, Ro_ = Lo[y]+1.5, Ro[y]-1.5   # just inside the old edge: its own colour, not the fringe
    xl, xr = Ln[y]+EDGE, Rn[y]-EDGE
    r = X[y]
    mx[y] = np.where(r < xl, Lo_ + (r-Ln[y])*(xl-Lo_)/EDGE,
            np.where(r > xr, Ro_ - (Rn[y]-r)*(Ro_-xr)/EDGE, r))
mx = np.clip(mx, np.minimum(Lo, Ro)[:, None]+1.5, np.maximum(Ro, Lo)[:, None]-1.5).astype(np.float32)
st = cv2.remap(res[..., :3], mx, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
use = (zone > 0) & ho[:, None] & hn[:, None]
res[..., :3] = np.where(use[..., None], st*zone[..., None] + res[..., :3]*(1-zone[..., None]), res[..., :3])
res[..., 3] = res[..., 3]*(1-zone) + alpha*zone
Image.fromarray(np.clip(res, 0, 255).round().astype(np.uint8)).save(out, 'WEBP', quality=90, method=6)
print(out, 'line meets the sides at', round(yl), round(yr), 'middle', bot-SEAM)
