"""Conversion des lumières de la salle du sommet (Le traducteur en direct).
   python melange.py apercu dossier sortie.jpg [couleur du mur] [pupitre 0..1] [cabine 0..1] [flash 0..1] : mélange, pour juger un rendu
   python melange.py images dossier ../img : fond.webp (couleurs), mur.webp et flash.webp (niveaux de gris), pupitre.webp et cabine.webp (couleurs), salle.js"""
import sys,json,numpy as np,OpenEXR
from PIL import Image
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return (a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)).astype('f4')
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
EXPO={'amb':1.2,'mur':.75,'pupitre':1.0,'cabine':1.25,'flash':1.0}
def images(d):
    a=ton(lit(f'{d}/salle_amb.exr')*EXPO['amb']);m=ton(lit(f'{d}/salle_mur.exr').mean(-1)*EXPO['mur']);p=ton(lit(f'{d}/salle_pupitre.exr')*EXPO['pupitre'])
    c=ton(lit(f'{d}/salle_cabine.exr')*EXPO['cabine']);f=ton(lit(f'{d}/salle_flash.exr').mean(-1)*EXPO['flash']);return a,m,p,c,f
def ecran_(a,b):return 1-(1-a)*(1-b)
def u8(a):return (np.clip(a,0,1)*255+.5).astype('u1')
if sys.argv[1]=='apercu':
    d,s=sys.argv[2:4];col=sys.argv[4] if len(sys.argv)>4 else '#2a6cff';k=[float(v) for v in sys.argv[5:8]]+[0,0,0]
    c3=np.array([int(col[i:i+2],16)/255 for i in(1,3,5)],'f4');a,m,p,c,f=images(d);t=ecran_(a,m[...,None]*c3);t=ecran_(t,p*k[0]);t=ecran_(t,c*k[1]);t=ecran_(t,f[...,None]*k[2])
    Image.fromarray(u8(t)).save(s,quality=90)
else:
    d,s=sys.argv[2:4];a,m,p,c,f=images(d);info=json.load(open(f'{d}/salle.json'))
    Image.fromarray(u8(a)).save(f'{s}/fond.webp',quality=88,method=6)
    Image.fromarray(u8(m)).save(f'{s}/mur.webp',quality=84,method=6)
    Image.fromarray(u8(p)).save(f'{s}/pupitre.webp',quality=84,method=6)
    Image.fromarray(u8(c)).save(f'{s}/cabine.webp',quality=84,method=6)
    Image.fromarray(u8(f)).save(f'{s}/flash.webp',quality=80,method=6)
    open(f'{s}/salle.js','w').write('/* Place du mur d\'images, de l\'enseigne et de la vitre de la cabine dans l\'image de la salle, écrite par outils/melange.py */\nwindow.SALLE='+json.dumps(info,separators=(',',':'))+';\n');print(info)
