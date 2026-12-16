"""Give a frappe or smoothie another cup's rim, with its own drink in it.

    python rim-swap.py <donor.webp> <in.webp> <out.webp> [--tint]

The Blueberry Smoothie's clear rim is a thin, clean ring with the smoothie right up to
it; the other frappes showed a frosted white band and white backdrop inside the rim.
This lays the Blueberry's rim plastic (its light, colourless pixels: the ring and the
front lip) over a fill of this cup's own drink colour, keeps this cup's own topping
above the lip, keeps this cup's outline from the rim down, and drops bits of white
backdrop left above the rim beside a coloured topping. A white topping (Vanilla) is
kept by shape instead of colour. Runs on finished 720 px cut-outs; make-cup.sh calls it
for cups in rim-swaps.txt. Made 17 Dec 2026 (the user's pick of the Blueberry as model).

--tint (the Red Tea Frappe as donor, the user's pick for the Chocolate and Matcha
Frappes and the Passion Smoothie, 17 Dec 2026): instead of laying white plastic over a
fill, take the donor's rim as it is and swap its drink's colour for this cup's, keeping
each pixel's lightness (so the rim's band is drink-coloured, like the Red Tea's). Pale
toppings are also kept by their tint, glints high on the topping aren't taken for
backdrop, and the colour steps into this cup's own drink over the band's last 20 rows.
The outline under the rim is the donor's too, so the rim overhangs the body like the Red
Tea's (the user's call: the Matcha's and Passion's rims barely stuck out on the left).
The rim's clear plastic loses the Red Tea's orange cast too (it showed as an orange residue).
"""
import sys, numpy as np, cv2
from PIL import Image
donor_p, src, out = sys.argv[1:4]
TINT = '--tint' in sys.argv[4:]
KF = .6    # --tint: a donor pixel with this much of the donor drink's tint counts as all drink
UP, DOWN, FADE = 75, 72, 10
def load(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
    al=a[...,3]>128; H,W=al.shape
    L=al.argmax(1); R=W-1-al[:,::-1].argmax(1); w=np.where(al.any(1),R-L,0)
    yw=int(np.argmax(w[:H//2])); return a, yw, (L[yw]+R[yw])/2, w[yw]/2
d,ywd,cd,Ad=load(donor_p); t,ywt,ct,At=load(src)
W=t.shape[1]; N=UP+DOWN
db=d[ywd-UP:ywd+DOWN]; tb=t[ywt-UP:ywt+DOWN].copy()
X=np.arange(W)[None].astype(np.float32); Y=np.arange(N)[:,None].astype(np.float32)
u=np.clip((X-ct)/At,-1,1); sq=np.sqrt(1-u**2)
# plastic from the Blueberry: how much of each pixel is NOT the purple drink
Cs=np.median(d[ywd+100:ywd+130,int(cd)-150:int(cd)+150,:3].reshape(-1,3),0)
hs=Cs-Cs.mean(); p=db[...,:3]; ch=p-p.mean(2,keepdims=True)
k=np.clip((ch*hs).sum(2)/(hs*hs).sum(),0,1)
k=cv2.GaussianBlur(k,(0,0),.8)
lumd=p.mean(2)
plastic=(1-k)*np.clip((lumd-110)/60,0,1)       # clear plastic is light and colourless
white=np.clip(p.mean(2,keepdims=True)*np.array([1,1,1.01]),0,255)
# this cup's drink under the rim: its own colour just below the band, lighter toward the rim
row=t[ywt+DOWN+4:ywt+DOWN+14,:,:3]; okr=t[ywt+DOWN+4:ywt+DOWN+14,:,3:]>128
col=(row*okr).sum(0)/np.maximum(okr.sum(0),1)
good=okr.sum(0)[:,0]>5
for j in range(3): col[:,j]=np.interp(np.arange(W),np.where(good)[0],col[good,j])
col=cv2.GaussianBlur(col.reshape(1,W,3),(0,0),10).reshape(W,3)
lift=np.clip((DOWN-(Y-UP))/90,0,1)[...,None]*.22
fill=col[None]*(1-lift)+255*lift
# this cup's own topping, kept above the Blueberry's lip
Ct=col[int(ct)]
Wh=np.array([238,238,240],np.float32)
lipTop=UP+40*sq
above=(Y<lipTop)
topcol=np.median(tb[:10,int(ct)-60:int(ct)+60,:3].reshape(-1,3),0)
if np.linalg.norm(topcol-Wh)>45:      # a coloured topping: keep what isn't backdrop white
    tp=(np.linalg.norm(tb[...,:3]-Wh,axis=2)>30)
    if TINT:   # pale toppings: also keep what carries the drink's tint
        ht=Ct-Ct.mean(); q=tb[...,:3]-tb[...,:3].mean(2,keepdims=True)
        tp|=((q*ht).sum(2)/(ht*ht).sum())>0.25
    tp=tp&(tb[...,3]>128)&above
    m=cv2.morphologyEx(tp.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    n,lab=cv2.connectedComponents(m)
    m=np.isin(lab,[l for l in set(lab[0]) if l>0]).astype(np.uint8)
    # fill holes (white glints inside the topping)
    inv=(1-m).astype(np.uint8); ff=inv.copy(); h,w=ff.shape
    msk=np.zeros((h+2,w+2),np.uint8)
    for x0 in range(0,w,8):
        if ff[h-1,x0]: cv2.floodFill(ff,msk,(x0,h-1),2)
    for y0 in range(h):
        for x0 in (0,w-1):
            if ff[y0,x0]==1: cv2.floodFill(ff,msk,(x0,y0),2)
    keep=((m==1)|(ff==1)).astype(np.float32)*above
else:   # white topping on a white backdrop: keep the middle, inside the rim
    inner=((X-ct)/(At-45))**2+((Y-UP)/50)**2
    keep=(((inner<=1)|(Y<UP-45))&above&(tb[...,3]>128)).astype(np.float32)
keep=cv2.GaussianBlur(keep,(0,0),1.2)
keep=keep[...,None]
base=tb[...,:3]*keep+fill*(1-keep)
# the plastic only where the rim is: the outer ring and the front lip, never over the topping
ring=((X-ct)/(At-22))**2+((Y-UP)/(.195*At-12))**2>1
lip=(Y>=lipTop-4)
plastic=(plastic*(ring|lip))
plastic=cv2.GaussianBlur(plastic.astype(np.float32),(0,0),.8)[...,None]
if TINT:
    # the donor's rim as it is, its drink tint swapped for this cup's drink
    kk=np.clip((ch*hs).sum(2)/(hs*hs).sum()/KF,0,1)[...,None]
    # keep each pixel's lightness relative to the donor's drink, in this cup's drink colour
    lp=p.mean(2,keepdims=True); ls=Cs.mean(); lt=Ct.mean()
    dark=Ct*(lp/ls)
    light=Ct+(255-Ct)*np.clip((lp-ls)/(255-ls),0,1)
    mapped=np.where(lp<=ls,dark,light)
    # the rest (plastic) loses the donor drink's tint too, or it keeps a faint orange cast
    kr=np.clip((ch*hs).sum(2)/(hs*hs).sum(),0,None)[...,None]
    neutral=p-kr*hs
    recol=np.clip(neutral*(1-kk)+mapped*kk,0,255)
    rgb=tb[...,:3]*keep+recol*(1-keep)
else:
    rgb=base*(1-plastic)+white*plastic
# where the Blueberry's topping was, the plastic map is ~0, so the base shows
alpha=np.maximum(db[...,3:], tb[...,3:]*keep)
# from the rim's widest row down, keep this cup's own outline; widen the Blueberry's pixels to it
alpha[UP:]=db[UP:,:,3:] if TINT else tb[UP:,:,3:]   # --tint: the donor's outline under the rim too (its lip steps in)
xx=np.arange(W)
for y in range(UP,N):
    ins=np.where(db[y,:,3]>128)[0]
    near=np.clip(xx,ins[0],ins[-1]); rgb[y]=rgb[y,near]
if TINT:   # step the colour from the new rim into this cup's own drink below it
    for i in range(1,21):
        m=(21-i)/21; rgb[N-i]=rgb[N-i]*(1-m)+tb[N-i,:,:3]*m
nb=np.concatenate([rgb,alpha],2)
res=t.copy(); res[ywt-UP:ywt+DOWN]=nb
if np.linalg.norm(topcol-Wh)>45:
    # backdrop white left behind a coloured topping, above the rim (bits of the old rim's back)
    up=res[:ywt-UP]
    sat=up[...,:3].max(2)-up[...,:3].min(2)
    wb=((up[...,:3].mean(2)>200)&(sat<22)&(up[...,3]>0)).astype(np.uint8)
    n,lab=cv2.connectedComponents(wb)
    bgd=cv2.dilate((up[...,3]<10).astype(np.uint8),np.ones((5,5),np.uint8))>0
    for l in range(1,n):
        cc=lab==l
        if not (cc&bgd).any(): continue      # touches the outside: backdrop, not topping
        if TINT and np.nonzero(cc)[0].max()<ywt-UP-25: continue   # far above the rim: a glint on the topping
        up[...,3][cc]=0
    up[...,3]=cv2.GaussianBlur(up[...,3],(0,0),.6)
# smooth the outline across the bottom join
j=ywt+DOWN; Nn=12
al=res[...,3]>128; Lr=al.argmax(1); Rr=W-1-al[:,::-1].argmax(1)
xx=np.arange(W)
for y in range(j-Nn+1,j+Nn):
    f=(y-(j-Nn))/(2*Nn); l=Lr[j-Nn]*(1-f)+Lr[j+Nn]*f; r=Rr[j-Nn]*(1-f)+Rr[j+Nn]*f
    rowp=res[y]; inside=rowp[:,3]>128; xi=np.where(inside)[0]
    near=np.clip(xx,xi[0],xi[-1])
    rowp[:,:3]=np.where(inside[:,None],rowp[:,:3],rowp[near,:3])
    rowp[:,3]=np.clip(np.minimum(xx-l+.5,r-xx+.5),0,1)*255
Image.fromarray(np.clip(res,0,255).astype(np.uint8)).save(out,'WEBP',quality=90,method=6)
print(out,'drink',Ct.round())
