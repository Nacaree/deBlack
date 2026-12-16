import sys, numpy as np, cv2
from PIL import Image
src,out=sys.argv[1:3]
a=np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
H,W=a.shape[:2]; rgb=a[...,:3]; lum=rgb.mean(2)
warm=rgb[...,0]-rgb[...,2]
m=np.clip((warm-12)/10,0,1)*np.clip((242-lum)/14,0,1)*(a[...,3]>128)
Y=np.arange(H)[:,None]; m=m*np.clip((130-Y)/20,0,1)          # only the top of the cup (inside wall)
m=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),3)*1.4,0,1)*(a[...,3]>128)
nl=lum*.45+232*.55
new=np.stack([nl+1.5,nl+.5,nl-2],-1)
res=a.copy(); res[...,:3]=rgb*(1-m[...,None])+new*m[...,None]
Image.fromarray(np.clip(res+.5,0,255).astype(np.uint8)).save(out,'WEBP',quality=90,method=6)
