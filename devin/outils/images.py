"""Met les images à leur place : python images.py <dossier des rendus de decor.py> <sortie de visage.py>
   ciel.webp : la nuit, calculée ici ; table_L, table_P : la table ; lueur_L, lueur_P : là où tombe la lumière de la boule (blanc, plus ou moins transparent)."""
import sys,os
import numpy as np
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img');G,V=sys.argv[1:3];os.makedirs(D,exist_ok=True)
def bruit(h,w,f,g):
    a=g.random((int(f*h/w)+3,f+3));y,x=np.mgrid[0:h,0:w]/w*f;i,j=y.astype(int),x.astype(int);u,v=y-i,x-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(a[i,j]*(1-v)+a[i,j+1]*v)*(1-u)+(a[i+1,j]*(1-v)+a[i+1,j+1]*v)*u
def fbm(h,w,f,g,n=7,k=.55):
    s=0;t=0;a=1
    for _ in range(n):s=s+a*bruit(h,w,f,g);t+=a;a*=k;f*=2
    return s/t
def ciel(w=1600,h=1200):
    g=np.random.default_rng(31);y,x=np.mgrid[0:h,0:w]/w;n=fbm(h,w,3,g);m=fbm(h,w,5,g);d=(y-.52*x*.62-.12-.16*(n-.5)*2);v=np.exp(-(d/.17)**2);ne=np.clip((fbm(h,w,4,g)-.36)/.4,0,1);f=np.clip((fbm(h,w,7,g)-.44)/.3,0,1)*np.exp(-(d/.06)**2)
    c=np.zeros((h,w,3));t=(y/y.max())[...,None];c+=np.array([5,7,24])*(1-t)+np.array([24,24,66])*t
    c+=(v*ne**1.4)[...,None]*np.array([62,58,128])+(v**3*ne**2.2)[...,None]*np.array([95,72,92])+(np.clip(m-.5,0,1)*2*ne)[...,None]*np.array([22,40,84]);c*=1-.62*f[...,None]
    p=g.random((h,w));z=np.where(p>.9992,g.random((h,w))**3,0)+np.where((p>.990)&(v>.35),g.random((h,w))**5*.55,0);c+=z[...,None]*np.array([190,205,255]);Image.fromarray(np.clip(c+g.normal(0,1.1,c.shape),0,255).astype('uint8')).save(D+'/ciel.webp',quality=80,method=6)
if not os.path.exists(D+'/ciel.webp') or os.environ.get('CIEL'):ciel()
for v in'LP':
    if os.path.exists(f'{G}/fond_{v}.png'):Image.open(f'{G}/fond_{v}.png').save(f'{D}/table_{v}.webp',quality=86,alpha_quality=92,method=6)
    if os.path.exists(f'{G}/lueur_{v}.png'):
        i=Image.open(f'{G}/lueur_{v}.png').convert('L');a=np.asarray(i).astype(float)/255;h,w=a.shape;px=w/{'L':6.8,'P':2.92}[v];y,x=np.mgrid[0:h,0:w];r=np.hypot(x-w/2,y-1.86*px)/px;a=np.clip(a*1.1,0,1)**.9*np.clip((r-.985)/.03,0,1)
        o=np.zeros((h//2,w//2,4),'uint8');o[...,:3]=255;o[...,3]=np.asarray(Image.fromarray((a*255).astype('uint8')).resize((w//2,h//2),Image.LANCZOS));Image.fromarray(o,'RGBA').save(f'{D}/lueur_{v}.webp',quality=70,alpha_quality=88,method=6)
for f in sorted(os.listdir(D)):print(f,os.path.getsize(D+'/'+f)//1024,'Ko')
