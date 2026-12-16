"""Straighten a cup's body under its rim.

    python center-body.py <in.webp> <out.webp>

Some photos' bodies lean a few px to one side of the rim (the Matcha Frappe's and Passion
Smoothie's, to the left, so their rims overhung less on that side). Each row from 60 px
under the rim's widest row down is shifted sideways so its middle lines up with the rim's,
easing in over 30 rows. make-cup.sh calls it, after the rim swap, for cups in
center-bodies.txt. First used 17 Dec 2026, the user's call.
"""
import sys, numpy as np, cv2
from PIL import Image
from scipy.ndimage import median_filter, gaussian_filter1d
src,out=sys.argv[1:3]
a=np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
H,W=a.shape[:2]; al=a[...,3]>128
L=al.argmax(1).astype(float); R=(W-1-al[:,::-1].argmax(1)).astype(float); w=np.where(al.any(1),R-L,0)
yw=int(np.argmax(w[:H//2])); c0=(L[yw]+R[yw])/2
mid=(L+R)/2
y1=yw+60
off=np.zeros(H)
rows=np.arange(y1,H); ok=al[y1:].any(1)
o=mid[y1:]-c0
o=gaussian_filter1d(median_filter(np.where(ok,o,0),41),15)
off[y1:]=o
ramp=np.clip((np.arange(H)-(yw+60))/30,0,1)    # none under the rim, full 30 rows further down
off=off*ramp
X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
mx=(X+off[:,None]).astype(np.float32)
res=cv2.remap(a,mx,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
Image.fromarray(np.clip(res,0,255).round().astype(np.uint8)).save(out,'WEBP',quality=90,method=6)
print(out,'rim centre',c0,'max shift',round(float(np.abs(off).max()),1))
