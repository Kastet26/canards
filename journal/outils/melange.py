"""Conversion des lumières du plateau du journal.
   python melange.py apercu dossier sortie.jpg [couleur du mur] [alerte 0..1] : mélange, pour juger un rendu
   python melange.py images dossier ../img                                    : fond.webp (couleurs), mur.webp et alerte.webp (niveaux de gris), plateau.js"""
import sys,json,numpy as np,OpenEXR
from PIL import Image
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return (a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)).astype('f4')
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
EXPO={'amb':1.15,'mur':.8,'alerte':2.6}
def images(d):
    a=ton(lit(f'{d}/plateau_amb.exr')*EXPO['amb']);m=ton(lit(f'{d}/plateau_mur.exr').mean(-1)*EXPO['mur']);r=ton(lit(f'{d}/plateau_alerte.exr').mean(-1)*EXPO['alerte']);return a,m,r
def ecran_(a,b):return 1-(1-a)*(1-b)
if sys.argv[1]=='apercu':
    d,s=sys.argv[2:4];col=sys.argv[4] if len(sys.argv)>4 else '#2a6cff';al=float(sys.argv[5]) if len(sys.argv)>5 else 0
    c=np.array([int(col[i:i+2],16)/255 for i in(1,3,5)],'f4');a,m,r=images(d);t=ecran_(a,m[...,None]*c);t=ecran_(t,r[...,None]*np.array([1,.12,.08],'f4')*al)
    Image.fromarray((t*255+.5).astype('u1')).save(s,quality=90)
else:
    d,s=sys.argv[2:4];a,m,r=images(d);info=json.load(open(f'{d}/plateau.json'))
    Image.fromarray((a*255+.5).astype('u1')).save(f'{s}/fond.webp',quality=88,method=6)
    Image.fromarray((m*255+.5).astype('u1')).save(f'{s}/mur.webp',quality=86,method=6)
    Image.fromarray((r*255+.5).astype('u1')).save(f'{s}/alerte.webp',quality=82,method=6)
    open(f'{s}/plateau.js','w').write('/* Place du mur d\'images et du bandeau du bureau dans l\'image du plateau, écrite par outils/melange.py */\nwindow.PLATEAU='+json.dumps(info,separators=(',',':'))+';\n');print(info)
