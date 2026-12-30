"""Adoucit le relief des ciels : la pente reste assez faible pour que le décalage du regard ne plie jamais l'image. -> out/ciel_*_r.webp"""
import numpy as np,cv2,glob
from PIL import Image
for f in sorted(glob.glob('avant/ciel_*_r.webp')):
    a=np.asarray(Image.open(f).convert('L')).astype(np.float32)/255;s=6.
    while 1:
        b=cv2.GaussianBlur(a,(0,0),s);gx=np.gradient(b,axis=1)*b.shape[1];gy=np.gradient(b,axis=0)*b.shape[0]/.4818;g=np.hypot(gx,gy);m=np.percentile(g,99.9)
        if m<11 or s>60:break
        s*=1.15
    print(f,round(s,1),m,b.min(),b.max());Image.fromarray((b*255+.5).astype(np.uint8)).convert('RGB').save(f.replace('avant','out'),quality=92,method=6)
