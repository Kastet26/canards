"""Range les calculs de Blender dans img/ : python images.py <machine> <articles> <spires>     écrit aussi places.js (la place de chaque chose, en fractions de l'image)
   Ordre complet : etiquettes.mjs → articles.py (chute grand) → machine.py L puis P (fond touches trappe nuit) → spire.py → images.py"""
import sys,os,json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
MAC,ART,SPI=sys.argv[1:4];ICI=os.path.dirname(os.path.abspath(__file__));IMG=os.path.join(ICI,'../img');os.makedirs(IMG,exist_ok=True)
CLES='calin courage mystere silence danse dignite compliment excuse chaussette caillou sansgene canard'.split();C=300
def sauve(i,nom,q):i.save(f'{IMG}/{nom}.webp',quality=q,method=6);print(nom,i.size,os.path.getsize(f'{IMG}/{nom}.webp')//1024,'Ko')
a=Image.new('RGBA',(C*12,C*5))
for i,k in enumerate(CLES):
    for j,p in enumerate((0,22,48,75,105)):a.paste(Image.open(f'{ART}/c_{k}_{p}.png').convert('RGBA').resize((C,C),Image.LANCZOS),(i*C,j*C))
    g=Image.open(f'{ART}/g_{k}.png').convert('RGBA');b=g.getbbox();m=10;b=(max(0,b[0]-m),max(0,b[1]-m),min(g.width,b[2]+m),min(g.height,b[3]+m));g=g.crop(b);s=640/max(g.size);sauve(g.resize((round(g.width*s),round(g.height*s)),Image.LANCZOS),'g_'+k,86)
sauve(a,'articles',88)
s=Image.new('RGBA',(8*240,240))
for i in range(8):s.paste(Image.open(f'{SPI}/spire_{i}.png').convert('RGBA').resize((240,240),Image.LANCZOS),(i*240,0))
sauve(s,'spires',88)
P={}
for f,cw in(('L',(11.2-.55)/4),('P',(9.45-.55)/4)):
    if not os.path.exists(f'{MAC}/machine_{f}.json'):continue
    J=json.load(open(f'{MAC}/machine_{f}.json'))
    for n,q in(('fond',86),('touches',84),('trappe',84),('nuit',80)):
        c=f'{MAC}/{n}_{f}.png'
        if os.path.exists(c):
            i=Image.open(c).convert('RGB');sauve(i,f'{n}_{f}',q)
            if n=='fond':J['ar']=round(i.width/i.height,5)
    J['cw']=round(cw,4);P[f]=J
# les reflets de la vitre : deux grandes lames de lumière en biais, et les lampes floues de la fête dans le dos
W,H=900,560;R=np.random.default_rng(4);v=Image.new('L',(W,H),0);d=ImageDraw.Draw(v)
for x,w,q in((40,150,40),(215,34,30),(620,210,26),(850,26,22)):d.polygon([(x+190,0),(x+190+w,0),(x+w-60,H),(x-60,H)],fill=q)
v=v.filter(ImageFilter.GaussianBlur(5));g=np.linspace(1,.15,H)[:,None];al=np.asarray(v).astype(float)*g;rgb=np.ones((H,W,3))*np.array([255,250,240])
bo=np.zeros((H,W));co=np.zeros((H,W,3));yy,xx=np.mgrid[0:H,0:W]
for _ in range(26):
    x,y,r=R.uniform(0,W),R.uniform(0,H*.75),R.uniform(9,30);t=np.clip((r-np.hypot(xx-x,yy-y))/2.5,0,1)*(.55+.45*np.clip(np.hypot(xx-x,yy-y)/r,0,1)**3)*R.uniform(10,34);c=np.array([(255,196,110),(255,150,120),(150,190,255),(255,226,170)][R.integers(4)]);bo+=t;co+=t[...,None]*c
tot=al+bo;rgb=(rgb*al[...,None]+co)/np.maximum(tot,1e-6)[...,None];o=np.dstack([np.clip(rgb,0,255),np.clip(tot,0,120)]).astype('uint8');sauve(Image.fromarray(o,'RGBA'),'vitre',70)
open(os.path.join(ICI,'../places.js'),'w').write("/* La place de chaque chose sur l'image de la machine, en fractions [gauche, haut, largeur, hauteur]. Écrit par outils/images.py. */\n'use strict';\nconst PLACES="+json.dumps(P,separators=(',',':'))+';\n')
