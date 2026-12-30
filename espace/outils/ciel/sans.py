"""Sépare les étoiles du gaz : sans.py cible -> n_gaz.npy (6 canaux, linéaire) et n_et.npy (x,y,flux par canal)"""
import numpy as np,cv2,sys,time
cv2.setNumThreads(2)
n=sys.argv[1]
G={'cliffs':dict(x0=0,y0=560,w=7065),'pil':dict(x0=0,y0=300,w=7065),'tar':dict(x0=0,y0=350,w=7063),'ori':dict(x0=60,y0=4300,w=7100)}[n]
F={'ori':['f335m','f360m','f277w','f212n','f187n','f140m']}.get(n,['f444w','f335m','f470n','f200w','f187n','f090w'])
W,H=3072,1480;k=W/G['w'];hh=int(H/k)
def lit(f):
    a=np.load(f'{n}_{f}.npy',mmap_mode='r');Y=a.shape[0];y0=G['y0'];a=np.array(a[max(0,Y-y0-hh):Y-y0][::-1,G['x0']:G['x0']+G['w']])   # le haut du ciel est en fin de fichier
    m=~np.isfinite(a);a[m]=0
    b=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA);p=cv2.resize((~m).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA);c=np.where(p>.05,b/np.maximum(p,.05),np.nan);return c
A=[lit(f) for f in F];S=[]
for a in A:
    v=a[np.isfinite(a)];lo=np.percentile(v,1);sg=np.percentile(v,30)-lo+1e-6;S.append((lo,sg))
def lg(a,s): return np.arcsinh(np.nan_to_num((a-s[0])/s[1],nan=60.)*.5)
Lg=[lg(a,s) for a,s in zip(A,S)]
def etoiles(L,seuil):
    d=L-cv2.medianBlur(L.astype(np.float32),5) if 0 else L-cv2.GaussianBlur(L,(0,0),6)
    g=cv2.GaussianBlur(L,(0,0),.7);mx=cv2.dilate(g,np.ones((5,5)));pk=(g>=mx)&(d>seuil);y,x=np.nonzero(pk)
    ok=(x>8)&(y>8)&(x<W-9)&(y<H-9);x,y=x[ok],y[ok];c=g[y,x];q=[]
    for i in range(8):
        t=i*np.pi/4;q.append(g[np.round(y+4*np.sin(t)).astype(int),np.round(x+4*np.cos(t)).astype(int)])
    q=np.stack(q);med=np.median(q,0);ma=q.max(0);ch=c-med;ro=(c-ma)>.45*ch;k=(ch>seuil)&ro;return x[k],y[k],ch[k]
M=np.zeros((H,W),np.uint8);cat={}
for j,L in enumerate(Lg):
    for x,y,c in zip(*etoiles(L,.16)):
        cle=(x//4,y//4);o=cat.get(cle)
        if o is None or c>o[2]: cat[cle]=(x,y,c)
P=sorted(cat.values(),key=lambda e:-e[2]);print(n,len(P),'etoiles')
# le flux : somme sur une petite ouverture, au-dessus du fond
fl=[];fond=[cv2.medianBlur(np.nan_to_num(a,nan=float(np.nanmax(a[::4,::4]))).astype(np.float32),5) for a in A]
large=[cv2.resize(cv2.erode(cv2.resize(np.nan_to_num(a,nan=1e4).astype(np.float32),(W//4,H//4),interpolation=cv2.INTER_AREA),np.ones((5,5))),(W,H),interpolation=cv2.INTER_LINEAR) for a in A]
for x,y,c in P:
    r=slice(max(0,y-3),y+4),slice(max(0,x-3),x+4);fl.append([float(np.nansum(np.clip(np.nan_to_num(a[r],nan=np.nanmax(a[r]) if np.isfinite(a[r]).any() else 0)-lb[r],0,None))) for a,lb in zip(A,large)])
fl=np.array(fl);T=np.array([[x,y,c] for x,y,c in P],float);tot=(fl/np.array([s[1] for s in S])).sum(1)
# masque : rayon et aigrettes selon l'éclat ; aigrettes du télescope à 90, 30, 150 degrés, et une petite à 0
for (x,y,c),t in zip(P,tot):
    r=1.25+1.05*np.log10(1+t/6)+.55*max(0,np.log10(1+t/300));L=0
    if t>2500: r+=2.2*(t/2500)**.35;L=16*(t/2500)**.55
    cv2.circle(M,(int(x),int(y)),int(round(r)),255,-1)
    if L>8:
        for an,q in((90,1.),(30,1.),(150,1.),(0,.35)):
            dx,dy=np.cos(np.radians(an))*L*q,np.sin(np.radians(an))*L*q;cv2.line(M,(int(x-dx),int(y-dy)),(int(x+dx),int(y+dy)),255,int(3+min(5,L/60)))
for a in A: M[~np.isfinite(a)&(cv2.boxFilter(np.isfinite(a).astype(np.float32),-1,(41,41))>.2)]=255
def comble(L,m):
    """remplit les trous par moyenne pondérée, du plus grossier au plus fin"""
    w=(m==0).astype(np.float32);P=[(L*w,w)]
    while min(P[-1][0].shape)>8: a,b=P[-1];P.append((cv2.pyrDown(a),cv2.pyrDown(b)))
    r=P[-1][0]/np.maximum(P[-1][1],1e-4)
    for a,b in P[-2::-1]:
        u=cv2.pyrUp(r,dstsize=(a.shape[1],a.shape[0]));b1=np.clip(b*1.5,0,1);r=np.where(b>1e-4,a/np.maximum(b,1e-4),0)*b1+u*(1-b1)
    return np.where(w>0,L,cv2.GaussianBlur(r,(0,0),1.))
R=[]
for a,s,L in zip(A,S,Lg):
    f=comble(L.astype(np.float32),M)
    # deuxième passage : les petites restantes
    x,y,c=etoiles(f,.07);m=np.zeros_like(M)
    for u,v in zip(x,y): cv2.circle(m,(int(u),int(v)),4,255,-1)
    f=comble(f,m);R.append(np.sinh(f)*2*s[1]+s[0])
np.save(f'{n}_gaz.npy',np.stack(R).astype(np.float32));np.save(f'{n}_avec.npy',np.stack([np.nan_to_num(a) for a in A]).astype(np.float32));np.save(f'{n}_et.npy',np.concatenate([T,tot[:,None],fl],1));print(n,'fait',M.mean()/255,[s for s in S])
