"""Give a cup the Iced Green Tea's (or Red Tea's) dome lid.

    python lid-swap.py <donor.webp> <in.webp> <out.webp>

Some dome-lid photos have a wet lid with pointed rim ends (the Lemon Teas, the Passion
Soda). This takes the donor cup's whole lid, down to just under its rim, and puts it on
this cup's body: the two meet at the row where both cups are the same width, the outline
is smoothed across the join, and the drink seen through the donor's rim is recoloured to
this cup's drink (its tint swapped for this drink's). Both files are finished 720 px
cut-outs; the cup gets a few px taller or shorter. make-cup.sh calls it for cups in
lid-swaps.txt. First used 17 Dec 2026.
"""
import sys, numpy as np, cv2
from PIL import Image
donor_p, src, out = sys.argv[1:4]
DK = 40     # the donor's lid ends 40 px under its rim's widest row; this cup is cut where it is as wide
FADE = 14   # rows over which the colour steps from lid to body
def load(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
    al=a[...,3]>128; H,W=al.shape
    L=al.argmax(1); R=W-1-al[:,::-1].argmax(1); w=np.where(al.any(1),R-L,0)
    return a, int(np.argmax(w[:H//2])), (L,R)
d, ywd, (Ld,Rd) = load(donor_p)
t, ywt, (Lt,Rt) = load(src)
wd=Rd[ywd+DK]-Ld[ywd+DK]
TK=next(r for r in range(10,80) if Rt[ywt+r]-Lt[ywt+r]<=wd+2)
assert d.shape[1]==t.shape[1]
c=360
Cs=np.median(d[ywd+50:ywd+70, c-150:c+150, :3].reshape(-1,3),0)
Ct=np.median(t[ywt+30:ywt+50, c-150:c+150, :3].reshape(-1,3),0)
Wh=np.array([240,240,242],np.float32)
lid=d[:ywd+DK].copy()
p=lid[...,:3]; v=Cs-Wh
hs=Cs-Cs.mean()                       # the donor drink's tint (colour minus grey)
ch=p-p.mean(2,keepdims=True)
k=np.clip((ch*hs).sum(2)/(hs*hs).sum(),0,1)   # how much of that tint each pixel carries
k=k[...,None]
lid[...,:3]=np.clip(p+k*(Ct-Cs),0,255)
body=t[ywt+TK:].copy()
# soften the colour step across the join (alpha stays the donor's)
for i in range(1,FADE+1):
    r=lid.shape[0]-i; s=ywt+TK-i
    m=(FADE+1-i)/(FADE+1)
    lid[r,:,:3]=lid[r,:,:3]*(1-m*.85)+t[s,:,:3]*(m*.85)*(t[s,:,3:]>128)+lid[r,:,:3]*(m*.85)*(t[s,:,3:]<=128)
res=np.concatenate([lid,body],0)
# smooth the outline across the join: each row's ends move onto a straight line between
# the outline 12 rows above and 12 rows below
j=lid.shape[0]; N=12
al=res[...,3]>128
Lr=al.argmax(1); Rr=res.shape[1]-1-al[:,::-1].argmax(1)
for y in range(j-N+1,j+N):
    f=(y-(j-N))/(2*N)
    l=Lr[j-N]*(1-f)+Lr[j+N]*f; r=Rr[j-N]*(1-f)+Rr[j+N]*f
    x=np.arange(res.shape[1])
    a=np.clip(np.minimum(x-l+.5,r-x+.5),0,1)*255
    row=res[y]; inside=row[:,3]>128
    xi=np.where(inside)[0]
    if len(xi)==0: continue
    near=np.clip(x,xi[0],xi[-1])
    row[:,:3]=np.where(inside[:,None],row[:,:3],row[near,:3])
    row[:,3]=a
Image.fromarray(res.astype(np.uint8)).save(out,'WEBP',quality=90,method=6)
print(out, res.shape[1],'x',res.shape[0], 'Cs',Cs.round(),'Ct',Ct.round())
