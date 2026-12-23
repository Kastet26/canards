"""Aperçu et conversion des lumières du studio.
   python melange.py apercu dossier plan sortie.jpg   : mélange coloré, pour juger un rendu
   python melange.py images dossier plan ../img       : une image webp en niveaux de gris par groupe + les échelles dans plan.json"""
import sys,json,numpy as np,OpenEXR
from PIL import Image
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)
def groupes(plan):return['amb','led','mur','dos','face']+(['cuveG','cuveD'] if plan=='finale' else['pub'])
T={'amb':(.10,.16,.42),'led':(1,.62,.18),'mur':(.25,.4,1),'dos':(.55,.6,1),'face':(1,.82,.55),'pub':(.8,.5,.25),'cuveG':(1,.12,.05),'cuveD':(.1,.35,1)}
D={'amb':1.,'led':.5,'mur':.55,'dos':1.,'face':.8,'pub':.35,'cuveG':.35,'cuveD':.35}
if sys.argv[1]=='apercu':
    _,_,d,plan,s=sys.argv;t=0
    for g in groupes(plan):t=t+lit(f'{d}/{plan}_{g}.exr').astype('f4').mean(-1,keepdims=True)*np.array(T[g],'f4')*D[g]
    t=np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2);Image.fromarray((t*255).astype('u1')).save(s,quality=90)
else:
    _,_,d,plan,s=sys.argv;info=json.load(open(f'{d}/{plan}.json'));info['ech']={}
    for g in groupes(plan):
        a=lit(f'{d}/{plan}_{g}.exr').astype('f4').mean(-1);m=float(max(.05,np.percentile(a,99.7)));info['ech'][g]=round(m,4);Image.fromarray((np.clip(a/m,0,1)**(1/2.2)*255+.5).astype('u1')).save(f'{s}/{plan}-{g}.webp',quality=84,method=6)
    json.dump(info,open(f'{d}/{plan}_web.json','w'));print(plan,info['ech'])
