"""Aperçu et conversion des lumières de la scène des Oscars.
   python melange.py apercu dossier sortie.jpg [ambiance]  : mélange coloré, pour juger un rendu
   python melange.py images dossier ../img                 : une image webp par groupe + les échelles, dans ../img/scene.js"""
import sys,json,numpy as np,OpenEXR
from PIL import Image
G=['amb','rideau','cle','gauche','droite','contre','guirl']
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return (a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)).astype('f4')
# ambiances d'essai : couleur et force de chaque groupe (les vraies sont dans scene.js)
A={'soiree':{'amb':((1,.9,.8),.5),'rideau':((1,.55,.45),.5),'cle':((1,.93,.8),.85),'gauche':((1,.8,.55),.5),'droite':((1,.9,.75),.35),'contre':((1,.85,.6),.5),'guirl':((1,.8,.5),1)},
   'suspense':{'amb':((.5,.6,1),.25),'rideau':((.35,.3,1),.16),'cle':((.8,.85,1),.3),'gauche':((.5,.6,1),.25),'droite':((.5,.6,1),.2),'contre':((.7,.8,1),.8),'guirl':((.6,.7,1),.25)},
   'triomphe':{'amb':((1,.9,.8),.8),'rideau':((1,.6,.4),.9),'cle':((1,.95,.85),1.3),'gauche':((1,.8,.5),.9),'droite':((1,.85,.6),.8),'contre':((1,.9,.6),1.1),'guirl':((1,.85,.5),1.6)}}
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
if sys.argv[1]=='apercu':
    d,s=sys.argv[2:4];a=A[sys.argv[4] if len(sys.argv)>4 else 'soiree'];t=0
    for g in G:t=t+lit(f'{d}/scene_{g}.exr')*np.array(a[g][0],'f4')*a[g][1]
    Image.fromarray((ton(t)*255).astype('u1')).save(s,quality=92)
else:
    d,s=sys.argv[2:4];info=json.load(open(f'{d}/scene.json'));info['ech']={}
    for g in G:
        a=lit(f'{d}/scene_{g}.exr');m=float(max(.05,np.percentile(a,99.9)));info['ech'][g]=round(m,4)
        Image.fromarray((np.clip(a/m,0,1)**(1/2.2)*255+.5).astype('u1')).save(f'{s}/scene-{g}.webp',quality=86,method=6)
    open(s+'/scene.js','w').write('/* Géométrie et échelles de la scène, écrites par outils/melange.py */\nwindow.OSCARS_SCENE='+json.dumps(info,separators=(',',':'))+';\n');print(info)
