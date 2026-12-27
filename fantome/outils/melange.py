"""Les lumières d'une pièce, de Blender au jeu.
   python melange.py apercu dossier piece sortie.jpg [lune feu g0 g1 g2]   : un mélange coloré, pour juger un rendu (forces facultatives)
   python melange.py images dossier piece ../img                            : une image webp par groupe de lumières (valeur = (x/(1+x))^(1/2,2), x = lumière / échelle), les silhouettes des cachettes,
                                                                              une vignette par cachette (pour les téléphones) et piece_web.json"""
import sys,json,os,numpy as np,OpenEXR
from PIL import Image,ImageFilter
GROUPES=['lune','feu','g0','g1','g2']
T={'lune':(.34,.5,1.),'feu':(1.,.46,.13),'g0':(.45,.95,1.),'g1':(.45,.95,1.),'g2':(.45,.95,1.)}
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else 'RGBA' if 'RGBA' in p else next(iter(p));a=p[k].pixels
    return (a[...,:3] if a.ndim==3 else np.stack([a]*3,-1)).astype('f4')
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
def melange(d,piece,doses):
    t=0
    for g in GROUPES:
        if doses[g]:t=t+lit(f'{d}/{piece}_{g}.exr')*np.array(T[g],'f4')*doses[g]
    return t
if __name__!="__main__":pass
elif sys.argv[1]=="apercu":
    d,piece,s=sys.argv[2:5];v=[float(x) for x in sys.argv[5:10]] or [1,1,0,.5,0];t=melange(d,piece,dict(zip(GROUPES,v)))
    Image.fromarray((ton(t)*255).astype('u1')).save(s,quality=90)
else:
    d,piece,s=sys.argv[2:5];info=json.load(open(f'{d}/{piece}.json'));info['ech']={}
    for g in GROUPES:
        a=lit(f'{d}/{piece}_{g}.exr');m=float(max(.02,np.percentile(a.max(-1),99.6)));info['ech'][g]=round(m,4)
        x=a/m;Image.fromarray(((x/(1+x))**(1/2.2)*255+.5).astype('u1')).save(f'{s}/{piece}-{g}.webp',quality=82,method=6)
    # les silhouettes : l'indice de la cachette (0 = rien) × 40, sans lissage (le jeu les lit au pixel près)
    i=np.rint(lit(f'{d}/{piece}_id.exr')[...,0]).astype('u1');Image.fromarray((i*40).astype('u1')).save(f'{s}/{piece}-id.png',optimize=True)
    # une vignette carrée par cachette, bien éclairée
    t=ton(melange(d,piece,dict(lune=2.2,feu=1.3,g0=.5,g1=.5,g2=.5))*1.5);im=Image.fromarray((t*255).astype('u1'));Wi,Hi=im.size
    for o in info['o']:
        x0,y0,x1,y1=o['r'];cx,cy=(x0+x1)/2*Wi,(y0+y1)/2*Hi;c=max((x1-x0)*Wi,(y1-y0)*Hi)*.56+10;c=min(c,Hi*.5)
        cy=min(max(cy,c),Hi-c);im.crop((int(cx-c),int(cy-c),int(cx+c),int(cy+c))).resize((220,220),Image.LANCZOS).save(f"{s}/{piece}-{o['k']}.webp",quality=80,method=6)
    json.dump(info,open(f'{d}/{piece}_web.json','w'),ensure_ascii=False);print(piece,info['ech'])
