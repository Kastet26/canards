"""Textures du jeu, calculées avec numpy : pierre (couleur, puis relief + fissures + rugosité), bois, ardoise, ciels, fumées.
   python3 textures.py <dossier img>"""
import sys,numpy as np
from PIL import Image,ImageFilter
D=sys.argv[1];rg=np.random.default_rng(4)
def bruit(h,w,beta,sx=1,sy=1,seed=None,bas=0):
    """bruit fractal qui se raccorde sur les bords (spectre en 1/f^beta), entre 0 et 1"""
    r=np.random.default_rng(seed) if seed is not None else rg;f=np.fft.rfft2(r.standard_normal((h,w)));fy=np.fft.fftfreq(h)[:,None]*h*sy;fx=np.fft.rfftfreq(w)[None]*w*sx;k=np.hypot(fx,fy);k[0,0]=1;a=k**(-beta/2);a[k<bas]=0;a[0,0]=0;n=np.fft.irfft2(f*a,s=(h,w));n=(n-n.mean())/n.std();return n
def u(n,a=-2.2,b=2.2):return np.clip((n-a)/(b-a),0,1)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*t[...,None]
def C(h):return np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
def sauve(a,nom,q=86):Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{D}/{nom}',quality=q)
def voronoi(n,pts,seed):
    """distance au bord des cellules, raccordée"""
    r=np.random.default_rng(seed);P=r.random((pts,2));y,x=np.mgrid[0:n,0:n]/n;d1=np.full((n,n),9.);d2=np.full((n,n),9.)
    wx=.05*bruit(n,n,3.7,seed=seed+1);wy=.05*bruit(n,n,3.7,seed=seed+2)
    for px,py in P:
        dx=np.abs(x+wx-px)%1;dx=np.minimum(dx,1-dx);dy=np.abs(y+wy-py)%1;dy=np.minimum(dy,1-dy);d=np.hypot(dx,dy);d2=np.where(d<d1,d1,np.minimum(d2,d));d1=np.minimum(d1,d)
    return d2-d1
n=512
# pierre calcaire taillée : grain, traces d'outil, trous, taches
g1,g2,g3=bruit(n,n,2.6),bruit(n,n,1.6),bruit(n,n,.6);trous=ss(1.35,2.3,bruit(n,n,1.7,bas=10));outil=bruit(n,n,1.8,sx=.35,sy=1.8,bas=6)
h=.5+.10*g1+.07*g2+.035*g3+.05*outil-.26*trous;c=mix(np.broadcast_to(C('#a99f8c'),(n,n,3)),C('#cfc5af'),u(g1));c=mix(c,C('#8d8371'),.55*u(g2)**2);c=mix(c,C('#b39a72'),.35*ss(.4,1.8,bruit(n,n,2.9)));c=c*(1+.045*g3[...,None])*(1-.45*trous[...,None]);sauve(c,'pierre.jpg')
fis=1-ss(0,.026,voronoi(n,10,3));fis2=1-ss(0,.018,voronoi(n,30,8));ordre=u(bruit(n,n,3,seed=5))
sauve(np.stack([np.clip(h,0,1),np.clip(np.maximum(fis,fis2*.8)*(.45+.55*ordre),0,1),np.clip(.82+.05*g2+.1*trous,0,1)],2),'pierre_r.jpg',90)
# bois : fil le long de x
f=bruit(n,n,1.9,sx=6,sy=.55);ond=bruit(n,n,3,seed=9);yy=np.arange(n)[:,None]/n;cernes=.5+.5*np.sin((yy*14+ond*.55)*2*np.pi);h=.5+.12*f-.16*cernes**6;fente=ss(1.9,2.6,bruit(n,n,1.6,sx=9,sy=.5,seed=12))
c=mix(np.broadcast_to(C('#7d5c3b'),(n,n,3)),C('#a98258'),u(f));c=mix(c,C('#4e3722'),.5*cernes**3);c=c*(1-.6*fente[...,None])*(1+.05*bruit(n,n,.8)[...,None]);sauve(c,'bois.jpg');sauve(np.stack([np.clip(h-.3*fente,0,1),fente,np.clip(.72+.06*f,0,1)],2),'bois_r.jpg',90)
# ardoise : grise, teintée ensuite aux couleurs du camp
g=bruit(n,n,2.2,sx=.8);c=np.repeat((.60+.10*g+.05*bruit(n,n,1))[...,None],3,2);sauve(c,'ardoise.jpg')
# fumées : quatre volutes dans une planche 2 x 2, éclairées d'en haut (R = lumière, A = densité)
z=256;pl=np.zeros((2*z,2*z,4))
for i in range(4):
    y,x=np.mgrid[-1:1:z*1j,-1:1:z*1j];b=bruit(z,z,3.6,seed=20+i,bas=2);b2=bruit(z,z,3.0,seed=40+i,bas=5);r=np.hypot(x,y)+.15*b+.09*b2;d=ss(.84,.30,r)*ss(1,.82,np.hypot(x,y));haut=np.roll(d,-14,0);lum=np.clip(.62+.55*(d-np.roll(d,16,0))-.18*y+.13*b2,0,1);j,k=divmod(i,2);pl[j*z:(j+1)*z,k*z:(k+1)*z]=np.stack([lum,lum,lum,d*np.clip(.75+.25*b2,0,1)],2)
Image.fromarray((np.clip(pl,0,1)*255).astype(np.uint8)).save(f'{D}/fumee.webp',quality=82,method=6)
# ciels : 2048 x 720, raccordés à gauche et à droite (ils dérivent lentement)
W,H=2048,720;t=np.linspace(0,1,H)[:,None]
def nuages(seed,seuil,doux,ech=1.0):
    b=bruit(H*2,W,3.5,sx=1.25*ech,sy=.8*ech,seed=seed)[:H];d=bruit(H*2,W,2.5,sx=1.3,sy=.9,seed=seed+1,bas=5)[:H];b=b+.34*d
    return b,ss(seuil,seuil+doux,b)
def ciel(nom,degrade,seed,seuil,doux,clair,ombre,dens,soleil,ech=1.0,cirrus=0):
    c=np.zeros((H,W,3));P=[p for p,_ in degrade]
    for k in range(3):c[...,k]=np.interp(t,P,[C(h)[k] for _,h in degrade])
    if cirrus:
        q=ss(.3,2.2,bruit(H,W,3.0,sx=4.2,sy=.5,seed=seed+9));c=mix(c,C(clair),q*cirrus)
    b,d=nuages(seed,seuil,doux,ech);dy=int(16*soleil[1]);dx=int(22*soleil[0]);lum=np.clip(.55+.75*(b-np.roll(np.roll(b,dy,0),dx,1))+.35*(1-d),0,1);col=C(ombre)+(C(clair)-C(ombre))*lum[...,None];a=(d*dens*ss(1.02,.62,t))[...,None];sauve(c*(1-a)+col*a,nom,84)
ciel('ciel-midi.jpg',[(0,'#2f6cb8'),(.45,'#6ea6dc'),(1,'#c4dcee')],61,.55,1.0,'#ffffff','#9fb4cb',.96,(-.6,1),1.25,.25)
ciel('ciel-vent.jpg',[(0,'#5a6f97'),(.4,'#a59aa6'),(.75,'#e6bd92'),(1,'#f3cf9f')],77,-.15,1.5,'#ffe2ba','#75697c',.9,(-1,.5),1.0,.45)
ciel('ciel-neige.jpg',[(0,'#070d1d'),(.5,'#101c36'),(1,'#22365a')],93,.25,1.6,'#4a5f86','#131e36',.7,(.7,.8),1.0,.0)
# les étoiles et la lune de la nuit
im=np.asarray(Image.open(f'{D}/ciel-neige.jpg')).astype(float)/255;r=np.random.default_rng(3)
for _ in range(900):
    y,x=int(r.random()**1.3*H*.8),r.integers(0,W);v=r.random()**4*.9+.12;fond=im[y,x].mean();im[y,x]=np.minimum(1,im[y,x]+v*max(0,1-fond*4)*np.array([.9,.95,1]))
sauve(im,'ciel-neige.jpg',88)
