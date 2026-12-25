"""Le bazar de minuit : conversion des rendus de la boutique.
   python melange.py apercu rendus/ essai.jpg [amb spot lune ens]   mélange des quatre lumières, pour juger un rendu (forces de 0 à 2)
   python melange.py images rendus/ ../img                           boutique-amb.webp, -spot, -lune, -ens (en couleurs) et scene.js (repères)
   python melange.py objets rendus_objets/ ../img [planche.jpg]       img/o/<id>.webp (l'objet détouré, avec son ombre), img/v/<id>.webp (vignette
                                                                     carrée pour les téléphones), et les repères ajoutés à scene.js ; planche = toutes les vignettes
   Les images gardent la lumière « linéaire » jusqu'à 4 fois le blanc, en gamma 2,2 : la page les additionne puis applique la même courbe que ton()."""
import sys,json,numpy as np,OpenEXR
from PIL import Image
GROUPES=['amb','spot','lune','ens'];TV=448;EXPO={'amb':1.0,'spot':1.0,'lune':1.0,'ens':1.0};PLAFOND=4.0
def lit(f):
    p=OpenEXR.File(f).channels();k='RGB' if 'RGB' in p else next(iter(p));a=p[k].pixels;return (a if a.ndim==3 else np.stack([p[c].pixels for c in'RGB'],-1)).astype('f4')[...,:3]
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
def code(t):return np.clip(t/PLAFOND,0,1)**(1/2.2)
def groupes(d):
    import os;G={g:lit(f'{d}/boutique_{g}.exr')*EXPO[g] for g in GROUPES}
    if os.path.exists(f'{d}/zone/zone.json'):   # un rectangle recalculé après coup (ZONE=… de boutique.py), fondu sur 6 pixels
        x0,y0,x1,y1=json.load(open(f'{d}/zone/zone.json'))['zone'];h,w=y1-y0,x1-x0;yy,xx=np.mgrid[0:h,0:w];m=np.clip(np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy))/6,0,1)[...,None]
        for g in GROUPES:z=lit(f'{d}/zone/boutique_{g}.exr')*EXPO[g];assert z.shape[:2]==(h,w),z.shape;G[g][y0:y1,x0:x1]=G[g][y0:y1,x0:x1]*(1-m)+z*m
    return G
def lit4(f):
    p=OpenEXR.File(f).channels();a=p['RGBA'].pixels if 'RGBA' in p else np.stack([p[c].pixels for c in'RGBA'],-1);return a.astype('f4')
def detoure(f):
    """rendu à fond transparent (couleurs déjà multipliées par l'opacité) -> image 8 bits à la courbe de la page, opacité à part"""
    a=lit4(f);al=np.clip(a[...,3:],0,1);c=ton(a[...,:3]/np.maximum(al,1e-4));return np.dstack([c,al])
def boite(im):
    """le rectangle qui contient l'objet (sans son ombre, qui déborde), en parts de l'image"""
    m=(im[...,3]>.5)&(im[...,:3].max(-1)>.03);m|=im[...,3]>.985;ys,xs=np.where(m);h,w=m.shape
    return [0,0,1,1] if not len(xs) else [round(float(min(1,max(0,v))),4) for v in(xs.min()/w-.03,ys.min()/h-.03,(xs.max()+1)/w+.03,(ys.max()+1)/h+.045)]
def objets(d,s,planche=None):
    import glob,os;os.makedirs(f'{s}/o',exist_ok=True);os.makedirs(f'{s}/v',exist_ok=True);B={};V=[]
    for f in sorted(glob.glob(f'{d}/*.exr')):
        nom=os.path.basename(f)[:-4];im=detoure(f);B[nom]=b=boite(im);h,w=im.shape[:2];I=Image.fromarray((im*255+.5).astype('u1'),'RGBA')
        if not planche:I.save(f'{s}/o/{nom}.webp',quality=88,method=6)
        # la vignette : l'objet seul dans un carré ; loin de l'objet, l'ombre large du présentoir s'efface (elle ferait une plaque sombre sur les cartes)
        ob=np.clip(im[...,:3].max(-1)/.08,0,1);al=im[...,3];om=np.clip((al-.35)/.5,0,1);om=om*om*(3-2*om);v4=im.copy();v4[...,3]=al*(ob+(1-ob)*om)
        x0,y0,x1,y1=[int(round(v*k)) for v,k in zip(b,(w,h,w,h))];c=Image.fromarray((v4*255+.5).astype('u1'),'RGBA').crop((x0,y0,x1,y1));k=max(c.size);k2=int(k*1.04);v=Image.new('RGBA',(k2,k2),(0,0,0,0));v.paste(c,((k2-c.size[0])//2,(k2-c.size[1])//2));v=v.resize((TV,TV),Image.LANCZOS)
        if not planche:v.save(f'{s}/v/{nom}.webp',quality=86,method=6)
        V.append((nom,v))
    if planche:
        from PIL import ImageDraw;n=len(V);co=min(8,n);li=-(-n//co);P=Image.new('RGB',(co*256,li*276),(38,30,24));D=ImageDraw.Draw(P)
        for i,(nom,v) in enumerate(V):x,y=i%co*256,i//co*276;v=v.resize((256,256),Image.LANCZOS);P.paste(v,(x,y),v);D.text((x+6,y+258),nom,fill=(240,220,180))
        P.save(planche,quality=88);return
    t=open(f'{s}/scene.js').read();info=json.loads(t[t.index('{'):t.rindex('}')+1]);info['rect']=json.load(open(f'{d}/objets.json'))['rect'];info['boites']=B
    open(f'{s}/scene.js','w').write('/* Repères du présentoir dans l\'image de la boutique, écrits par outils/melange.py */\nwindow.SCENE='+json.dumps(info,separators=(',',':'))+';\n');print(len(B),'objets')
if __name__=='__main__':
    if sys.argv[1]=='objets':objets(*sys.argv[2:5])
    elif sys.argv[1]=='apercu':
        d,s=sys.argv[2:4];f=[float(x) for x in sys.argv[4:8]] or [1,1,1,.5];G=groupes(d);t=sum(G[g]*f[i] for i,g in enumerate(GROUPES))
        Image.fromarray((ton(t)*255+.5).astype('u1')).save(s,quality=90)
    else:
        d,s=sys.argv[2:4];G=groupes(d);info=json.load(open(f'{d}/boutique.json'))
        for g in GROUPES:Image.fromarray((code(G[g])*255+.5).astype('u1')).save(f'{s}/boutique-{g}.webp',quality=86,method=6)
        info['plafond']=PLAFOND;open(f'{s}/scene.js','w').write('/* Repères du présentoir dans l\'image de la boutique, écrits par outils/melange.py */\nwindow.SCENE='+json.dumps(info,separators=(',',':'))+';\n');print(info)
