"""Range un décor rendu (.npz) pour la page : trois éclairages en WebP (racine carrée, échelle dans gains.json), la profondeur sur 12 bits (différences entre voisins, compressées), le masque de la lave.
   python range.py nom fichier.npz dossier_img [largeur]"""
import sys,json,os,zlib,cv2,numpy as np
from PIL import Image
nom,f,D=sys.argv[1:4];L=int(sys.argv[4]) if len(sys.argv)>4 else 2144;z=np.load(f);H=round(L*.62/.84)
def taille(a,w,h):
    return np.dstack([np.asarray(Image.fromarray(a[...,i].astype(np.float32)).resize((w,h),Image.LANCZOS if w<a.shape[1] else Image.BICUBIC)) for i in range(a.shape[2])])
G=[];p={}
m=z['m'].astype(np.float32) if 'm' in z else None
for n in 'abc':
    if n not in z:continue
    a=np.nan_to_num(z[n].astype(np.float32));
    if m is not None:   # la lave elle-même est repeinte par la page : on l'efface pour garder la précision sur la roche
        # au contour, un point mêle roche et lave : on y met la roche voisine, sinon des points clairs soulignent chaque rocher
        k=(cv2.dilate(m.sum(-1),np.ones((3,3)))>.004).astype(np.uint8);_,q=cv2.distanceTransformWithLabels(k,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);loin=cv2.distanceTransform(k,cv2.DIST_L2,5)
        r=np.zeros((q.max()+1,a.shape[2]),np.float32);r[q[k==0]]=a[k==0];a=np.minimum(r[q]*np.clip((24-loin)/12,0,1)[...,None],3)
    a=taille(a,L,H);g=float(np.percentile(a.max(-1),99.85));G.append(round(g,4));a=np.sqrt(np.clip(a/g,0,1));a=a*255+np.random.default_rng(1).uniform(-.5,.5,a.shape);Image.fromarray(np.clip(a+.5,0,255).astype('uint8')).save(f'{D}/{nom}_{n}.webp',quality=90,method=6)
d=z['d'].astype(np.float32);w,h=L,H
if d.shape!=(h,w):d=taille(d[...,None],w,h)[...,0]
v=(np.clip(d/.4,0,1)*4095+.5).astype(np.int32);e=np.zeros((h+1,w+1),np.int32);e[1:,1:]=v;r=((e[1:,1:]-e[1:,:-1]-e[:-1,1:]+e[:-1,:-1])&4095).astype('<u2');open(f'{D}/{nom}_d.zz','wb').write(zlib.compress((r&255).astype('u1').tobytes()+(r>>8).astype('u1').tobytes(),9))
if m is not None:M=taille(m,L,H);Image.fromarray(np.clip(np.dstack([M[...,0],M[...,1],M[...,0]*0])*255+.5,0,255).astype('uint8')).save(f'{D}/{nom}_m.webp',lossless=True,method=6)
j=f'{D}/gains.json';o=json.load(open(j)) if os.path.exists(j) else {};
while len(G)<3:G.append(1.)
o[nom]={'g':G,'d':[w,h]};json.dump(o,open(j,'w'));print(nom,G,[(x,os.path.getsize(f'{D}/{x}')//1024) for x in sorted(os.listdir(D)) if x.startswith(nom)])
