"""La Terre : morceau de l'image du satellite GOES-19, remis à plat autour des Caraïbes (projection azimutale équidistante)"""
import numpy as np,cv2
from PIL import Image
d=np.load('goes_rgb.npz');R,B,V=d['R'],d['B'],d['V'];lon0=float(d['lon'][0]) if d['lon'].shape else float(d['lon'])
LA,LO=np.radians(15.),np.radians(-69.);X0,X1,Y0,Y1=-36,36,-24,30     # degrés : vers l'est, vers le nord
W,H=2560,1920;x=np.radians(np.linspace(X0,X1,W));y=np.radians(np.linspace(Y1,Y0,H));x,y=np.meshgrid(x,y);c=np.hypot(x,y)+1e-9
la=np.arcsin(np.cos(c)*np.sin(LA)+y*np.sin(c)*np.cos(LA)/c);lo=LO+np.arctan2(x*np.sin(c),c*np.cos(LA)*np.cos(c)-y*np.sin(LA)*np.sin(c))
re,rp,Hh,e=6378137.,6356752.31414,42164160.,.0818191910435;L0=np.radians(lon0)
pc=np.arctan((rp/re)**2*np.tan(la));rc=rp/np.sqrt(1-(e*np.cos(pc))**2);sx=Hh-rc*np.cos(pc)*np.cos(lo-L0);sy=-rc*np.cos(pc)*np.sin(lo-L0);sz=rc*np.sin(pc)
yy=np.arctan(sz/sx);xx=np.arcsin(-sy/np.sqrt(sx*sx+sy*sy+sz*sz));gx=(xx-d['x'][0])/(d['x'][1]-d['x'][0]);gy=(yy-d['y'][0])/(d['y'][1]-d['y'][0])
mv=np.clip(np.cos(la)*np.cos(lo-L0),.25,1)
r,b,v=[cv2.remap(a,gx.astype(np.float32),gy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE) for a in(R,B,V)]
# la brume de l'air, plus épaisse vers le bord : elle sera remise par la page
ai=1/mv;b=b-.040-.034*ai;r=r-.014-.010*ai;v=v-.005*ai;g=.46*r+.14*v+.40*b+.004
o=np.stack([r,g,b],-1);l=o.mean(-1,keepdims=True);nu=np.clip((l-.16)/.25,0,1);o=l+(o-l)*(1.32-.32*nu);oc=np.clip((r-v)*30+.6,0,1)[...,None]*(1-np.clip((l-.05)/.10,0,1));o=o*(1-.55*oc)+oc*np.array([.006,.030,.085]);o=np.clip(o*1.22,0,None);o=o/(1+.28*np.clip(o-.55,0,None));
o=np.clip(o,0,1)**.5;Image.fromarray((o*255).astype(np.uint8)).save('out/terre.webp',quality=72,method=6);cv2.imwrite('v_terre.jpg',cv2.resize((o[...,::-1]*255).astype(np.uint8),None,fx=.45,fy=.45,interpolation=3))
