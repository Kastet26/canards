"""Une lune couverte de cratères : relief et teinte calculés -> out/lune.webp (teinte, pente est, pente nord)"""
import numpy as np,cv2
from PIL import Image
rg=np.random.default_rng(11);W,H=1024,512;lo=(np.arange(W)+.5)/W*2*np.pi;la=np.pi/2-(np.arange(H)+.5)/H*np.pi;LO,LA=np.meshgrid(lo,la);P=np.stack([np.cos(LA)*np.cos(LO),np.cos(LA)*np.sin(LO),np.sin(LA)],-1).astype(np.float32)
def br(f,n=5,s=0):
    r=np.random.default_rng(s);o=0;a=1.
    for k in range(n):
        for _ in range(10): d=r.standard_normal(3);d/=np.linalg.norm(d);o=o+a*np.sin(P@d.astype(np.float32)*f*r.uniform(.7,1.4)+r.uniform(0,6.3))/3.2
        f*=2.;a*=.55
    return o
h=.010*br(3,6,1);mer=br(2.2,3,5);mer=np.clip((mer-.25)/.5,0,1);alb=.62+.05*br(6,5,2)
R=np.sort(.0085*(rg.pareto(1.75,2600)+1))[::-1];R=np.minimum(R,.26)
for r in R:
    u=rg.standard_normal(3);u/=np.linalg.norm(u);d=np.arccos(np.clip(P@u.astype(np.float32),-1,1))/r;m=d<3.2
    if not m.any(): continue
    x=d[m];jeune=rg.random();p=(.24 if r<.05 else .13)*r;bol=np.where(x<1,p*(x**(2.2 if r<.05 else 4)-1),0);reb=p*.42*np.exp(-((x-1)/.16)**2);ej=p*.20*np.clip(3-x,0,3)/2*(x>1)
    if r>.06: bol=bol+p*.55*np.exp(-(x/.16)**2)
    q=np.exp(-np.maximum(x-.9,0)*1.2);h[m]=h[m]*(1-.75*(x<1))+(h[m][x<1].mean() if (x<1).any() else 0)*(.75*(x<1))+(bol+reb+ej)*(.5+.5*jeune)
    if jeune>.86:
        t=np.exp(-np.maximum(x-1,0)*1.1);alb[m]+=.20*t
h=np.where(mer>0,h*(1-.7*mer)-.010*mer,h);alb=alb-.26*mer;c=np.cos(LA)
hx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*2*np.pi/W)/np.maximum(c,.12);hy=-np.gradient(h,axis=0)/(np.pi/H);k=2.2;im=np.stack([np.clip(alb,0,1),np.clip(hx*k*.5+.5,0,1),np.clip(hy*k*.5+.5,0,1)],-1)
Image.fromarray((im*255).astype(np.uint8)).save('out/lune.webp',quality=88,method=6)
# aperçu
n=300;yy,xx=np.mgrid[-1:1:n*1j,-1:1:n*1j];z=np.sqrt(np.clip(1-xx**2-yy**2,0,1));lo=(np.arctan2(xx,z)%(2*np.pi))/(2*np.pi)*W;la=(np.pi/2-np.arcsin(-yy))/np.pi*H;s=cv2.remap(np.hstack([im,im[:,:4]]).astype(np.float32),lo.astype(np.float32),la.astype(np.float32),1)
E=np.stack([z,0*z,-xx],-1);E/=np.linalg.norm(E,axis=-1,keepdims=True)+1e-6;N0=np.stack([xx,yy,z],-1);No=np.cross(N0,E);No*=np.sign(-No[...,1:2]);nn=N0-(s[...,1:2]-.5)/k*2*E*1.6-(s[...,2:3]-.5)/k*2*No*1.6;nn/=np.linalg.norm(nn,axis=-1,keepdims=True);S=np.array([-.7,-.4,.45]);S/=np.linalg.norm(S);I=np.clip((nn*S).sum(-1),0,1)*s[...,0]*(xx**2+yy**2<1);cv2.imwrite('v_lune.png',(np.clip(I*1.05,0,1)**.45*255).astype(np.uint8))
