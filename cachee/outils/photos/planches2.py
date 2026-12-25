"""Planches de candidats : une ligne par sujet, six vignettes au cadrage final (3:2 autour du sujet).
   python planches.py  ->  <OI>/planches2/pNN.jpg et <OI>/cadres2.json"""
import os;OI=os.environ.get('OI','oi')   # dossier de travail (métadonnées d'Open Images, photos brutes, planches)
import json,os,sys
from PIL import Image,ImageDraw,ImageFont,ImageOps
T2=json.load(open(OI+'/tour2.json'));D={'box':T2,'img':{}};BRUT=OI+'/brut/'
GARDE=list(T2)
TW,TH,NC,NL,MG=168,112,7,14,118
def cadre(w,h,b):
    """fenêtre 3:2 la plus grande possible, centrée sur le sujet ; None si le sujet n'y tient pas"""
    if w/h<1.18:return None
    if w/h>=1.5:ch=h;cw=round(h*1.5)
    else:cw=w;ch=round(w/1.5)
    if cw<880:return None
    cx,cy=(.5,.5) if not b else((b[0]+b[1])/2,(b[2]+b[3])/2)
    x=min(max(0,round(cx*w-cw/2)),w-cw);y=min(max(0,round(cy*h-ch/2)),h-ch)
    if b:
        if b[0]*w<x-.03*w or b[1]*w>x+cw+.03*w or b[2]*h<y-.04*h or b[3]*h>y+ch+.04*h:return None
    return[x,y,cw,ch]
try:F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
except Exception:F=ImageFont.load_default()
os.makedirs(OI+'/planches2',exist_ok=True);rows=[];cadres={}
for k in GARDE:
    L=D['box'].get(k) or D['img'].get(k) or [];R=[]
    for c in L:
        f=BRUT+c['id']+'.jpg'
        if not os.path.exists(f):continue
        try:
            im=Image.open(f);w,h=im.size
        except Exception:continue
        q=cadre(w,h,c['b'])
        if not q:continue
        R.append((c,q,f))
        if len(R)>=NC:break
    if R:rows.append((k,R))
    else:print('rien pour',k)
print(len(rows),'sujets')
for p in range(0,len(rows),NL):
    S=Image.new('RGB',(MG+NC*(TW+3),NL*(TH+3)),(20,20,24));d=ImageDraw.Draw(S)
    for j,(k,R) in enumerate(rows[p:p+NL]):
        y=j*(TH+3);n=300+p+j
        d.text((4,y+6),str(n),fill=(255,210,80),font=F)
        for t,mot in enumerate(k.replace('(','').replace(')','').split()[:4]):d.text((4,y+28+t*18),mot[:12],fill=(255,255,255),font=F)
        for i,(c,q,f) in enumerate(R):
            im=Image.open(f).convert('RGB').crop((q[0],q[1],q[0]+q[2],q[1]+q[3])).resize((TW,TH),Image.LANCZOS);x=MG+i*(TW+3);S.paste(im,(x,y))
            d.rectangle((x,y,x+17,y+19),fill=(0,0,0));d.text((x+4,y+1),'abcdefg'[i],fill=(255,255,0),font=F)
            cadres[f'{n}{"abcdefg"[i]}']={'k':k,'q':q,**c}
    S.save(f'{OI}/planches2/p{p//NL:02d}.jpg',quality=80)
json.dump(cadres,open(OI+'/cadres2.json','w'));print(len(cadres),'vignettes')
