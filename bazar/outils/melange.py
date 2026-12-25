"""Le bazar de minuit : conversion des rendus de la boutique.
   python melange.py apercu rendus/ essai.jpg [amb spot lune ens]   mélange des quatre lumières, pour juger un rendu (forces de 0 à 2)
   python melange.py images rendus/ ../img                           boutique-amb.webp, -spot, -lune, -ens (en couleurs) et scene.js (repères)
   Les images gardent la lumière « linéaire » jusqu'à 4 fois le blanc, en gamma 2,2 : la page les additionne puis applique la même courbe que ton()."""
import sys,json,numpy as np,OpenEXR
from PIL import Image
GROUPES=['amb','spot','lune','ens'];EXPO={'amb':1.0,'spot':1.0,'lune':1.0,'ens':1.0};PLAFOND=4.0
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return (a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)).astype('f4')[...,:3]
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
def code(t):return np.clip(t/PLAFOND,0,1)**(1/2.2)
def groupes(d):return{g:lit(f'{d}/boutique_{g}.exr')*EXPO[g] for g in GROUPES}
if __name__=='__main__':
    if sys.argv[1]=='apercu':
        d,s=sys.argv[2:4];f=[float(x) for x in sys.argv[4:8]] or [1,1,1,.5];G=groupes(d);t=sum(G[g]*f[i] for i,g in enumerate(GROUPES))
        Image.fromarray((ton(t)*255+.5).astype('u1')).save(s,quality=90)
    else:
        d,s=sys.argv[2:4];G=groupes(d);info=json.load(open(f'{d}/boutique.json'))
        for g in GROUPES:Image.fromarray((code(G[g])*255+.5).astype('u1')).save(f'{s}/boutique-{g}.webp',quality=86,method=6)
        info['plafond']=PLAFOND;open(f'{s}/scene.js','w').write('/* Repères du présentoir dans l\'image de la boutique, écrits par outils/melange.py */\nwindow.SCENE='+json.dumps(info,separators=(',',':'))+';\n');print(info)
