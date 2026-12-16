import sys, numpy as np, cv2
from PIL import Image
cur_p, base_p, out = sys.argv[1:4]
TARGET = (362, 139, 322, 100); FEATHER=3.0; SHADOW=.16; SHADOW_W=16
cur = np.asarray(Image.open(cur_p).convert('RGBA')).astype(np.float32)
base = np.asarray(Image.open(base_p).convert('RGBA')).astype(np.float32)
H, W = cur.shape[:2]; tx, ty, ta, tb = TARGET
S=4; big=np.zeros((H*S,W*S),np.uint8)
cv2.ellipse(big,(int(tx*S),int(ty*S)),(int(ta*S),int(tb*S)),0,0,360,255,-1,cv2.LINE_AA)
m=cv2.resize(big.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)/255
m=cv2.GaussianBlur(m,(0,0),FEATHER)
ins=(m>.5).astype(np.uint8); dist=cv2.distanceTransform(ins,cv2.DIST_L2,5)
shade=1-SHADOW*np.clip(1-dist/SHADOW_W,0,1)
surf=(cur[...,:3]-base[...,:3]*(1-m[...,None]))/np.maximum(m,1e-3)[...,None]/shade[...,None]
# the milk's own edge, inset a little, carried out to the ellipse: no dark photo edge
X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
inner=(dist>7).astype(np.uint8)
_,lab=cv2.distanceTransformWithLabels(1-inner,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
iy,ix=np.nonzero(inner); idx=np.zeros(lab.max()+1,np.int64); idx[lab[iy,ix]]=iy*W+ix
near=surf.reshape(-1,3)[idx[lab]].reshape(H,W,3)
edge=np.clip((7-dist)/4,0,1)[...,None]
surf2=surf*(1-edge)+near*edge
# rim behind the feather: the base a few px further out (below), not the coffee inside it
rim=cv2.remap(base[...,:3],X,np.clip(Y+6,0,H-1),cv2.INTER_LINEAR)
front=np.clip((Y-ty)/30,0,1)                        # 0 above the middle, 1 at the front
sh2=1-(1-shade)*(1-front)                            # no shadow at the front
rgb=(base[...,:3]*(1-front[...,None])+rim*front[...,None])*(1-m[...,None])+surf2*sh2[...,None]*m[...,None]
f=(front>0)&(m>0.002)
res=cur.copy(); res[...,:3]=np.where(f[...,None],rgb,cur[...,:3])
Image.fromarray(np.clip(res+.5,0,255).astype(np.uint8)).save(out,'WEBP',quality=90,method=6)
