"""Ni oui ni non : conversion des lumières du bureau calculées par bureau.py.
   python mixe.py apercu dossier sortie.jpg [lampe 0..1] [alerte 0..1]   : mélange, pour juger un rendu
   python mixe.py images dossier ../img                                 : nuit.webp (la pièce, lampe éteinte), lampe.webp (ce que la lampe
                                                                          ajoute), alerte.webp (niveaux de gris), bobine-<g|d>-<nuit|lampe>.webp, bureau.js
   L'écran pose nuit (un peu assombrie quand la lampe est allumée : K), puis ajoute lampe et alerte (mélange « écran »), chacune à la force du moment."""
import sys,json,numpy as np,OpenEXR
from PIL import Image
def lit(f,alpha=False):
    p=OpenEXR.File(f).channels()
    if 'RGBA' in p:a=p['RGBA'].pixels
    elif 'RGB' in p:a=p['RGB'].pixels
    else:a=np.stack([p[c].pixels for c in('RGBA' if 'A' in p else 'RGB')],-1)
    a=a.astype('f4');return a if alpha else a[...,:3]
def ton(t):return np.clip((t*(2.51*t+.03))/(t*(2.43*t+.59)+.14),0,1)**(1/2.2)
EXPO={'amb':1.0,'lampe':1.0,'alerte':1.3};OEIL=.3;K=.55
def ecran_(a,b):return 1-(1-a)*(1-b)
def images(d):
    amb=lit(f'{d}/bureau_amb.exr')*EXPO['amb'];lam=lit(f'{d}/bureau_lampe.exr')*EXPO['lampe'];al=lit(f'{d}/bureau_alerte.exr').mean(-1)*EXPO['alerte']
    nuit=ton(amb);jour=ton(amb*OEIL+lam)
    # lampe allumée, l'œil s'habitue : la nuit est posée à K de sa force, et « lampe » est ce qui manque pour retrouver l'image allumée
    lampe=np.clip(1-(1-jour)/np.maximum(1-nuit*K,1e-4),0,1)
    return nuit,lampe,ton(al),jour
def u8(a):return (np.clip(a,0,1)*255+.5).astype('u1')
def bobine(d,n,e):
    r=lit(f'{d}/bobine_{n}_{e}.exr',True);rgb=ton(r[...,:3]/np.maximum(r[...,3:],1e-4)*EXPO[e]);return Image.fromarray(u8(np.dstack([rgb,r[...,3]])),'RGBA')
if sys.argv[1]=='apercu':
    d,s=sys.argv[2:4];fl=float(sys.argv[4]) if len(sys.argv)>4 else 1;fa=float(sys.argv[5]) if len(sys.argv)>5 else 0
    nuit,lampe,al,jour=images(d);t=ecran_(nuit*(1-(1-K)*fl),lampe*fl);t=ecran_(t,al[...,None]*np.array([1,.1,.06],'f4')*fa)
    im=Image.fromarray(u8(t))
    # les bobines reposées à leur place
    info=json.load(open(f'{d}/bureau.json'));W,H=im.size
    for n,b in zip('gd',info['bobines']):
        c=bobine(d,n,'lampe' if fl>.5 else 'amb')
        im.paste(c,(round((b['x']-b['r'])/info['LV']*W+W/2),round(H/2-(b['y']+b['r'])/info['HV']*H)),c)
    im.save(s,quality=90)
else:
    d,s=sys.argv[2:4];nuit,lampe,al,jour=images(d);info=json.load(open(f'{d}/bureau.json'))
    Image.fromarray(u8(nuit)).save(f'{s}/nuit.webp',quality=86,method=6)
    Image.fromarray(u8(lampe)).save(f'{s}/lampe.webp',quality=86,method=6)
    Image.fromarray(u8(al)).resize((960,640),Image.LANCZOS).save(f'{s}/alerte.webp',quality=80,method=6)
    for n in 'gd':
        for e,nom in(('amb','nuit'),('lampe','lampe')):bobine(d,n,e).save(f'{s}/bobine-{n}-{nom}.webp',quality=90,method=6)
    info['im']=[nuit.shape[1],nuit.shape[0]];info['K']=K
    open(f'{s}/bureau.js','w').write('/* La place de chaque objet du bureau dans l\'image (en mètres, centre de l\'image = 0 ; écrite par outils/mixe.py) */\nwindow.BUREAU='+json.dumps(info,separators=(',',':'))+';\n');print(info)
