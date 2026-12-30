"""Le givre de la vitre : des fougères de glace qui poussent des bords vers le milieu, calculées une fois pour toutes.
     python3 baguette/outils/givre.py      → baguette/img/givre.webp (le dessin) et baguette/img/givre-temps.png (quand la glace arrive en chaque point)
Chaque pointe de cristal avance en se courbant, lance des branches de côté tous les quelques pas, et s'arrête où la place est prise :
c'est ce qui donne au vrai givre ses plumes serrées qui ne se croisent jamais."""
import heapq,math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=np.random.default_rng(11);W,H=1280,720;S=2
pris=np.zeros((H,W),np.int32);temps=np.full((H,W),np.nan,np.float32);traits=[];file=[];n=0
def pousse(x,y,a,force,courbe,gen,t,pere):
    global n;n+=1;heapq.heappush(file,(t,n,x,y,a,force,courbe,gen,pere,0,n))
# des graines tout le long des bords, plus serrées dans les coins
for k in range(230):
    c=R.integers(4);u=R.beta(.55,.55) if R.random()<.7 else R.random()
    x,y,a={0:(u*W,0,90),1:(u*W,H-1,-90),2:(0,u*H,0),3:(W-1,u*H,180)}[int(c)]
    pousse(x,y,math.radians(a+R.normal(0,38)),R.uniform(150,640)*(.6+.9*abs(2*u-1)),R.normal(0,.006),0,R.uniform(0,90),0)
while file:
    t,_,x,y,a,force,courbe,gen,pere,pas,ident=heapq.heappop(file)
    if force<=0:continue
    v=3.0;nx,ny=x+math.cos(a)*v,y+math.sin(a)*v
    if not(0<=nx<W and 0<=ny<H):continue
    # la place est-elle libre un peu plus loin ? (sa propre tige et celle d'où elle part ne comptent pas)
    bute=False
    for q_ in(1.6,3.2,4.6):
        for e in(-.45,0,.45):
            lx,ly=int(x+math.cos(a+e)*q_),int(y+math.sin(a+e)*q_)
            if 0<=lx<W and 0<=ly<H:
                q=pris[ly,lx]
                if q and q!=ident and not(q==pere and pas<3):bute=True
    if bute:continue
    traits.append((x,y,nx,ny,gen,force,t));ix,iy=int(nx),int(ny)
    for q_ in(0,.35,.7,1):
        jx,jy=int(x+(nx-x)*q_),int(y+(ny-y)*q_);pris[max(0,jy-1):jy+1,max(0,jx-1):jx+1]=ident
    if math.isnan(temps[iy,ix]):temps[iy,ix]=t
    pas+=1
    cad=(5,4,4,99)[min(gen,3)]
    if gen<3 and pas%cad==0:
        for s in(-1,1):
            if R.random()<.94:pousse(nx,ny,a+s*math.radians(R.normal(57,4)),min(force*.46,(190,46,15)[gen])*R.uniform(.7,1.15),-s*R.uniform(0,.004),gen+1,t+v*1.5,ident)
    heapq.heappush(file,(t+v*(1+.22*gen),_,nx,ny,a+courbe*v+R.normal(0,.012),force-v,courbe+R.normal(0,.0004),gen,pere,pas,ident))
print(len(traits),'traits')
im=Image.new('F',(W*S,H*S),0);im=np.zeros((H*S,W*S),np.float32)
def calque(sel,larg,val):
    c=Image.new('L',(W*S,H*S),0);d=ImageDraw.Draw(c)
    for x,y,nx,ny,g,f,t in sel:d.line((x*S,y*S,nx*S,ny*S),fill=val,width=larg)
    return np.asarray(c,np.float32)/255
G=[[q for q in traits if q[4]==g] for g in range(4)]
for g,larg,val in((3,1,120),(2,2,165),(1,3,215),(0,5,255)):im=np.maximum(im,calque(G[g],larg,val))
im=np.asarray(Image.fromarray((im*255).astype(np.uint8)).resize((W,H),Image.LANCZOS),np.float32)/255
flou=lambda a,r:np.asarray(Image.fromarray(np.clip(a*255,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
# du relief : chaque plume accroche la lumière d'un côté, sur une buée plus pâle
h=im*.7+flou(im,2)*.8;gy,gx=np.gradient(h);lum=np.clip(.5+(-gx*.8-gy*1.0)*2.2,0,1)
plein=np.clip(flou(np.clip(im*1.5,0,1),5)*2.1,0,1);large=np.clip(flou(np.clip(im*1.5,0,1),22)*1.9,0,1);grain=R.random((H,W)).astype(np.float32)
nue=flou(R.random((H,W)).astype(np.float32),1.2);nue=(nue-nue.min())/(nue.max()-nue.min())
d=np.clip(im*(.30+.80*lum)+plein*(.26+.22*nue)+large*.14+(grain>.9965)*plein*.55,0,1)
Image.fromarray((d*255).astype(np.uint8)).save('/home/user/canards/baguette/img/givre.webp',quality=80,method=6)
# le temps d'arrivée, étendu aux creux entre les plumes
T=temps;m=~np.isnan(T);A=np.where(m,T,0).astype(np.float32);P=m.astype(np.float32);from numpy.fft import rfft2,irfft2
def gros(a,s):
    y=np.fft.fftfreq(H)[:,None];x=np.fft.rfftfreq(W)[None];return irfft2(rfft2(a)*np.exp(-2*(math.pi*s)**2*(x*x+y*y)),s=(H,W))
B=gros(A,7)/np.maximum(1e-4,gros(P,7));loin=gros(P,7)<.01;B[loin]=np.nanmax(T);B=np.clip(B/np.nanpercentile(T,99.5),0,1)
Image.fromarray((B*255).astype(np.uint8)).resize((320,180),Image.BICUBIC).save('/home/user/canards/baguette/img/givre-temps.png',optimize=True)
fond=np.zeros((H,W,3),np.float32)+np.array([.10,.16,.24]);a=d[...,None]*.95;Image.fromarray(((fond*(1-a)+np.array([.86,.94,1])*a)*255).astype(np.uint8)).save('/tmp/givre-vue.png')
