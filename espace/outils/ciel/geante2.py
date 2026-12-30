"""Suite de geante.py : grande tache, bandes, puis out/geante.webp (R teinte, G détail, B tempêtes) et out/geante_v.png (vitesses, .5 = 0)."""
import numpy as np,cv2
from PIL import Image
d=np.load('geante_brut.npz');T,z,u,v=d['T'],d['z'],d['u'],d['v'];TY,TX=T.shape;P=2*np.pi
no=lambda a,p=(.3,99.7):np.clip((a-np.percentile(a,p[0]))/(np.percentile(a,p[1])-np.percentile(a,p[0])),0,1)
X,Y=np.meshgrid((np.arange(TX,dtype=np.float32)+.5)*P/TX,(np.arange(TY,dtype=np.float32)+.5)*np.pi/TY-np.pi/2)
taches=[(4.05,-.40,.235,.120,1,7.),(1.2,.66,.075,.045,0,5.),(5.35,-.66,.060,.040,0,5.),(5.60,-.665,.052,.036,0,5.),(5.83,-.66,.050,.034,0,5.),(2.35,-.655,.055,.036,0,5.)]
sx,sy=X.copy(),Y.copy();sp=np.zeros_like(X);inte=np.zeros_like(X);uu=np.zeros_like(X);vv=np.zeros_like(X)
rg=np.random.default_rng(5);fil=np.tile(rg.standard_normal((64,512)).astype(np.float32),(1,3));fil=cv2.GaussianBlur(fil,(0,0),1.4)[:,512:1024].copy();fil/=fil.std()
for x0,y0,a,b,gr,tw in taches:
    dx=(X-x0+np.pi)%P-np.pi;dy=Y-y0;ex,ey=dx/a,dy/b;r=np.sqrt(ex**2+ey**2)+1e-6
    k=np.where(r>1,np.sqrt(np.maximum(r*r-1,0))/r,0);w=np.exp(-np.maximum(r-1,0)**2*.55)  # les courants contournent la tache
    k=1-(1-k)*w;th=np.exp(-np.maximum(r-1,0)*1.7)*.75*(r>.0)
    c,s=np.cos(th),np.sin(th);nx,ny=(ex*c-ey*s)*k,(ex*s+ey*c)*k
    m=np.clip((3.2-r)/1.2,0,1);m=m*m*(3-2*m);sx+=(nx*a-dx)*m;sy+=(ny*b-dy)*m
    an=np.arctan2(ey,ex)+tw*r;sf=cv2.remap(cv2.copyMakeBorder(fil,2,2,4,4,cv2.BORDER_WRAP),((an/P)%1*512+4).astype(np.float32),(np.clip(r,0,1.2)*34+2).astype(np.float32),cv2.INTER_CUBIC)
    q=np.clip((1.04-r)/.10,0,1);q=q*q*(3-2*q);sp=np.maximum(sp,q*(1. if gr else 0));inte+=q*(sf*(.055 if gr else .03)+.13*np.sin(r*13)*(.6 if gr else .3));
    if not gr: sp=np.maximum(sp,0);inte+=q*.55
    vt=np.exp(-((r-.85)/.45)**2)*1.5;uu+=-ey*vt/np.maximum(r,.3)*1.;vv+=ex*vt/np.maximum(r,.3)*b/a
mx=(sx/P*TX-.5)%TX;my=np.clip((sy+np.pi/2)/np.pi*TY-.5,0,TY-1);PAD=8;ad=lambda A:cv2.remap(cv2.copyMakeBorder(A.astype(np.float32),0,0,PAD,PAD,cv2.BORDER_WRAP),(mx+PAD).astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC)
T=no(ad(T));B=.40*T+.60*(.5+.5*np.sin(T*13.5+.6));B=no(B+.10*no(T-cv2.GaussianBlur(T,(0,0),5),(1,99)))
la=np.abs(Y);pol=np.clip((la-1.05)/.35,0,1);B=B*(1-.6*pol)+.38*.6*pol
hf=T-cv2.GaussianBlur(T,(0,0),7);D=no(hf/(cv2.GaussianBlur(np.abs(hf),(0,0),40)+.006),(1.,99.))
mt=np.maximum(sp,0);R=np.clip(B*(1-mt)+mt*(.42+inte),0,1);pe=np.clip(inte,0,1)*(1-mt)*(inte>.3);R=np.clip(np.where(inte>.3,np.maximum(R,.8+.4*(inte-.55)),R),0,1);D=np.clip(D*(1-mt)+mt*(.5+inte*2.2),0,1)
zt=cv2.resize(z,(TX,TY),interpolation=cv2.INTER_CUBIC);zt=no(ad(zt),(2,98));Bz=np.clip(.12+.62*zt,0,1);Bz=np.maximum(Bz*(1-mt),mt)
im=(np.stack([R,D,Bz],-1)*255).astype(np.uint8);Image.fromarray(im).save('out/geante.webp',quality=88,method=6);cv2.imwrite('v_geante.png',im[...,::-1])
f=lambda A:cv2.resize(A,(512,256),interpolation=cv2.INTER_AREA);U=f(ad(cv2.resize(u,(TX,TY))));V=f(ad(cv2.resize(v,(TX,TY))));U=U*(1-f(mt))+f(uu);V=V*(1-f(mt))+f(vv);m=2.05
q=np.clip(np.stack([U,V],-1)/m,-1,1)*.5+.5;Image.fromarray((np.dstack([q,q[...,:1]*0+.5])*255+.5).astype(np.uint8)).save('out/geante_v.png')
pal=np.array([[.42,.23,.11],[.70,.46,.26],[.90,.74,.52],[.99,.94,.84]]);c=np.stack([np.interp(R,[.02,.35,.62,.95],pal[:,i]) for i in range(3)],-1)*(.80+.42*D[...,None]);c=np.where(Bz[...,None]>.86,np.array([.68,.27,.14])*(.8+.5*D[...,None]),c);cv2.imwrite('w_g.jpg',cv2.resize((np.clip(c,0,1)*255).astype(np.uint8)[...,::-1],(1600,800),interpolation=3))
