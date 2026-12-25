"""Aperçu et conversion des lumières du décor.
   python melange.py apercu rendus/ essai.jpg     : mélange coloré, pour juger un rendu
   python melange.py images rendus/ ../img        : une image webp en couleurs par groupe de lumières, et img/scene.js (mesures et échelles)"""
import sys,json,numpy as np,OpenEXR
from PIL import Image
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)
T={'amb':(.25,.3,.6),'rid':(.12,.2,.75),'or':(1,.86,.62),'tab':(1,.8,.5),'g':(1,.12,.16),'d':(.12,.4,1),'sol':(1,.9,.7)}
D={'amb':.5,'rid':.8,'or':1.,'tab':.7,'g':1.,'d':1.,'sol':.5}
d=sys.argv[2];info=json.load(open(d+'/decor.json'))
if sys.argv[1]=='apercu':
    t=0
    for g in info['groupes']:t=t+lit(f'{d}/decor_{g}.exr').astype('f4')[...,:3]*np.array(T[g],'f4')*D[g]
    t=np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2);Image.fromarray((t*255).astype('u1')).save(sys.argv[3],quality=90)
else:
    s=sys.argv[3];info['ech']={}
    for g in info['groupes']:
        a=np.maximum(lit(f'{d}/decor_{g}.exr').astype('f4')[...,:3],0);m=float(max(.05,np.percentile(a.max(-1),99.8)));info['ech'][g]=round(m,4)
        Image.fromarray((np.clip(a/m,0,1)**(1/2.2)*255+.5).astype('u1')).save(f'{s}/decor-{g}.webp',quality=86,method=6)
    open(s+'/scene.js','w').write('/* mesures du décor et force de chaque groupe de lumières : écrit par outils/melange.py */\nwindow.SCENE='+json.dumps(info,separators=(',',':'))+';\n');print(info['ech'])
