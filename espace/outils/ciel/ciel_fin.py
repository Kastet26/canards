"""Range un ciel pour la page : ciel_fin.py cible -> out/ciel_n.webp (gaz et petites étoiles), out/ciel_n_r.webp (relief), out/ciel_n.bin (étoiles vives : x,y,éclat,r,v,b en octets)"""
import numpy as np,cv2,sys
from PIL import Image
n=sys.argv[1];NE=2400
R=dict(co=[[1.,.10,.02],[1.,.42,.06],[.70,.62,.10],[.10,.80,.30],[.03,.55,.75],[.03,.14,1.]],lo=[14,10,14,25,20,25],hi=[99.7]*6,g=[1,1,.8,.8,.75,.8],nor=[2.2,2.2,1.8],as_=4,ga=1.15,rot=0,x=(24,48),y=(20,14),sat=1.05,fa=.8,near=1.)
R.update({'cliffs':dict(lo=[22,18,22,30,30,30],nor=[2.3,2.25,1.75],ga=1.12),'pil':dict(rot=2,y=(14,20),x=(48,24)),
 'tar':dict(co=[[1.,.16,.10],[1.,.40,.16],[.55,.40,.30],[.10,.62,.50],[.02,.60,.80],[.10,.20,1.]],lo=[18,18,18,25,12,25],nor=[2.3,1.9,1.9],ga=1.2,sat=1.25),
 'ori':dict(co=[[1.,.42,.06],[1.,.10,.02],[.70,.62,.10],[.10,.80,.30],[.03,.55,.75],[.03,.14,1.]],lo=[10]*6,sat=1.15)}[n])
Z,X,E=np.load(f'{n}_gaz.npy'),np.load(f'{n}_avec.npy'),np.load(f'{n}_et.npy');H,W=Z.shape[1:];Q=[np.percentile(z[::4,::4],[a,b]) for z,a,b in zip(Z,R['lo'],R['hi'])]
def couleur(P,mx=8):
    o=0
    for v,c,(a,b),g in zip(P,R['co'],Q,R['g']): o=o+g*(np.arcsinh(np.clip((v-a)/(b-a),0,mx)*R['as_'])/np.arcsinh(R['as_']))[...,None]*np.array(c)
    o=np.clip(o/np.array(R['nor']),0,None);l=o.mean(-1,keepdims=True);return np.clip(l+(o-l)*R['sat'],0,None)**R['ga']
gaz=couleur(Z);tout=couleur(X)
E=E[np.argsort(-E[:,3])];viv=E[:NE];pet=E[NE:]
# les petites étoiles restent dans l'image : seulement autour d'elles
M=np.zeros((H,W),np.float32)
for x,y in pet[:,:2]: cv2.circle(M,(int(x),int(y)),3,1.,-1)
for x,y,c,t in viv[:,:4]: cv2.circle(M,(int(x),int(y)),int(5+4*np.log10(1+t/50)),0.,-1)
M=cv2.GaussianBlur(M,(0,0),.8)[...,None];o=gaz+np.clip(tout-gaz,0,.9)*M*R['fa']
def roule(a): l=a.max(-1,keepdims=True);return np.where(l>.78,a*(.78+.22*(1-np.exp(-(l-.78)/.35)))/np.maximum(l,1e-6),a)
# le relief : la poussière froide est devant, le gaz ionisé derrière
r=sum(np.arcsinh(np.clip((Z[i]-Q[i][0])/(Q[i][1]-Q[i][0]),0,6)*3) for i in(0,1));b=sum(np.arcsinh(np.clip((Z[i]-Q[i][0])/(Q[i][1]-Q[i][0]),0,6)*3) for i in(4,5))
d=cv2.GaussianBlur((r/(r+b+.6)).astype(np.float32),(0,0),14)*.75+cv2.GaussianBlur((r/r.max()).astype(np.float32),(0,0),7)*.6
x0,x1,y0,y1=R['x'][0],W-R['x'][1],R['y'][0],H-R['y'][1]
if R['rot']: o,d=o[::-1,::-1],d[::-1,::-1];viv[:,0]=W-1-viv[:,0];viv[:,1]=H-1-viv[:,1]
o,d=o[y0:y1,x0:x1],d[y0:y1,x0:x1];o=cv2.resize(roule(o).astype(np.float32),(3072,1480),interpolation=cv2.INTER_CUBIC);d=cv2.resize(d,(768,370),interpolation=cv2.INTER_AREA);a,b=np.percentile(d,[1,99]);d=np.clip((d-a)/(b-a),0,1)
im=(np.clip(o,0,1)*255+np.random.default_rng(1).random(o.shape)*.9).clip(0,255).astype(np.uint8);Image.fromarray(im).save(f'out/ciel_{n}.webp',quality=78,method=6);Image.fromarray((d*255).astype(np.uint8)).save(f'out/ciel_{n}_r.webp',quality=85);Image.fromarray(im).save(f'v_{n}.png')
# les étoiles vives
u=(viv[:,0]-x0)/(x1-x0);v=(viv[:,1]-y0)/(y1-y0);k=(u>0)&(u<1)&(v>0)&(v<1);viv,u,v=viv[k],u[k],v[k]
fl=viv[:,4:]/np.array([q[1]-q[0] for q in Q]);c=sum((g*f)[:,None]*np.array(cc) for f,cc,g in zip(fl.T,R['co'],R['g']));c/=np.array(R['nor']);c/=c.max(1,keepdims=True);c=.42+.58*c;t=np.log10(viv[:,3]);e=np.clip((t-np.percentile(t,2))/(t.max()-np.percentile(t,2)),0,1)
b=np.concatenate([np.round(np.stack([u,v],1)*65535).astype('<u2').tobytes() and np.round(np.stack([u,v,e],1)*65535).astype('<u2').view(np.uint8).reshape(-1,6),np.round(c*255).astype(np.uint8)],1).astype(np.uint8);b.tofile(f'out/ciel_{n}.bin');print(n,len(b),b.nbytes)
