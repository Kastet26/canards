"""Range un décor rendu (.npz) pour la page : trois éclairages en WebP (racine carrée, échelle dans gains.json), la profondeur en 16 bits à demi-taille, le masque de la lave.
   python range.py nom fichier.npz dossier_img [largeur]"""
import sys,json,os,numpy as np
from PIL import Image
nom,f,D=sys.argv[1:4];L=int(sys.argv[4]) if len(sys.argv)>4 else 1536;z=np.load(f);H=round(L*.62/.84)
def taille(a,w,h):
    return np.dstack([np.asarray(Image.fromarray(a[...,i].astype(np.float32)).resize((w,h),Image.LANCZOS if w<a.shape[1] else Image.BICUBIC)) for i in range(a.shape[2])])
G=[];p={}
m=z['m'].astype(np.float32) if 'm' in z else None
for n in 'abc':
    if n not in z:continue
    a=np.nan_to_num(z[n].astype(np.float32));
    if m is not None:   # la lave elle-même est repeinte par la page : on l'efface pour garder la précision sur la roche
        k=np.clip(m.sum(-1,keepdims=True),0,1);a=np.where(k>.5,0,a/np.maximum(1-k,.3));a=np.minimum(a,3)
    a=taille(a,L,H);g=float(np.percentile(a.max(-1),99.85));G.append(round(g,4));a=np.sqrt(np.clip(a/g,0,1));a=a*255+np.random.default_rng(1).uniform(-.5,.5,a.shape);Image.fromarray(np.clip(a+.5,0,255).astype('uint8')).save(f'{D}/{nom}_{n}.webp',quality=90,method=6)
d=z['d'].astype(np.float32)[...,None];w,h=L//2,H//2;d=taille(d,w,h)[...,0];(np.clip(d/.4,0,1)*65535+.5).astype('<u2').tofile(f'{D}/{nom}_d.bin')
if m is not None:M=taille(m,L,H);Image.fromarray(np.clip(np.dstack([M[...,0],M[...,1],M[...,0]*0])*255+.5,0,255).astype('uint8')).save(f'{D}/{nom}_m.webp',lossless=True,method=6)
j=f'{D}/gains.json';o=json.load(open(j)) if os.path.exists(j) else {};
while len(G)<3:G.append(1.)
o[nom]={'g':G,'d':[w,h]};json.dump(o,open(j,'w'));print(nom,G,[(x,os.path.getsize(f'{D}/{x}')//1024) for x in sorted(os.listdir(D)) if x.startswith(nom)])
