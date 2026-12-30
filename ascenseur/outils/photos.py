"""Les photos des étages : python photos.py <dossier des originaux> <listes csv d'Open Images…>     écrit img/etages/*.webp, img/AUTEURS.md et auteurs.js
   Les originaux (1024 points au plus) viennent de s3.amazonaws.com/open-images-dataset/<partie>/<identifiant>.jpg ; auteurs et licences, des tables d'Open Images."""
import sys,os,csv,json,re,html
import numpy as np
from PIL import Image,ImageEnhance,ImageFilter
SRC,CSV=sys.argv[1],sys.argv[2:];ICI=os.path.dirname(os.path.abspath(__file__));D=os.path.join(ICI,'../img/etages');os.makedirs(D,exist_ok=True)
L=dict(lave='952a07646ba14f4b',buanderie='da4cb892ea555210',fete='88a1197cdd0471e7',plage='01fd359059ed77fe',mariage='bbb779d6d6407e72',vache='57c9a9bfaf74d71d',banquise='4ce31d38bcf1b812',mammouth='2709c365ca958120',
       biblio='0387148dce96d788',toilettes='c37631511fccd4ad',coiffeur='d50c20716d6c7885',direction='a958b87623d9df44',trone='9676935a510cd518',nuages='f663c82c16f90282',rex='21c7107e78c6c69a')
def f(i):return np.asarray(i.convert('RGB'),np.float32)/255
def im(a):return Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'))
def ton(i,c=1.,s=1.,l=1.):return ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(i).enhance(l)).enhance(c)).enhance(s)
def grille(i):h,w=i.height,i.width;return np.mgrid[0:h,0:w][1]/w,np.mgrid[0:h,0:w][0]/h
def rampe(v,a,b):t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def mammouth(i):
    """le parc s'efface dans la neige : le ciel et la clôture blanchissent, la bête garde son noir"""
    a=f(i);x,y=grille(i);lu=a.mean(2);bete=np.zeros(i.size[::-1],np.float32)
    from PIL import ImageDraw
    m=Image.new('L',i.size,0);P=[(0,.10),(.10,.03),(.30,.03),(.42,.10),(.45,.25),(.475,.40),(.60,.42),(.66,.36),(.69,.40),(.64,.50),(.52,.53),(.50,.62),(.535,.76),(.545,.86),(.46,.88),(.42,.80),(.42,.62),(.36,.60),(.32,.72),(.31,.96),(.26,1),(.14,1),(.16,.80),(.10,.74),(0,.70)]
    ImageDraw.Draw(m).polygon([(p*i.width,q*i.height) for p,q in P],fill=255);bete=np.asarray(m.filter(ImageFilter.GaussianBlur(9)),np.float32)/255
    brume=(1-bete)*(.55+.42*rampe(y,.30,.62)*(1-rampe(y,.80,.98)))*(1-.35*rampe(y,.86,1));c=np.array([.80,.86,.93]);a=a*(1-brume[...,None])+c*brume[...,None];a=a*np.array([.93,.98,1.06]);return ton(im(a),1.12,.9,.96)
def rex(i):
    """le squelette du musée devient une ombre dans un brouillard rouge"""
    a=f(i.crop((230,0,1024,620)));lu=a@np.array([.3,.59,.11],np.float32);x,y=grille(Image.new('L',(a.shape[1],a.shape[0])));bl=np.asarray(im(np.repeat(lu[...,None],3,2)).filter(ImageFilter.GaussianBlur(1)).convert('L'),np.float32)/255
    mur=rampe(bl,.34,.62);jaune=np.clip((a[...,0]-a[...,2])*3.2-.35,0,1);fond=mur*np.maximum(jaune,.0);halo=np.exp(-(((x-.62)/.46)**2+((y-.40)/.52)**2));o=np.zeros_like(a)
    o[...,0]=fond*(.10+.80*halo)+(1-fond)*lu**1.25*1.05;o[...,1]=fond*(.012+.10*halo)+(1-fond)*lu**1.6*.50;o[...,2]=fond*(.008+.03*halo)+(1-fond)*lu**1.8*.36
    o*=(1-rampe(y,.80,1)*.9)[...,None]*(rampe(x,-.02,.16))[...,None];return im(o)
R=dict(lave=lambda i:ton(i,1.08,1.05,1.05),buanderie=lambda i:ton(i,1.06,1.05,1.22),fete=lambda i:ton(i,1.05,1.12,1.18),plage=lambda i:ton(i,1.04,1.08),mariage=lambda i:ton(i,1.04,1.06,1.04),vache=lambda i:ton(i,1.05,1.06,1.10),banquise=lambda i:ton(i,1.12,1.10,1.06),mammouth=mammouth,
       biblio=lambda i:ton(i,1.10,1.05,1.0),toilettes=lambda i:ton(i,1.14,1.18,1.18),coiffeur=lambda i:ton(i.crop((0,0,1024,1016)),1.08,1.10,1.02),direction=lambda i:ton(i,1.08,1.05,1.05),trone=lambda i:ton(i.crop((96,0,928,875)),1.04,1.0,.98),nuages=lambda i:ton(i,1.10,1.12,1.02),rex=rex)
for n,k in L.items():
    i=R[n](Image.open(f'{SRC}/{k}.jpg').convert('RGB'));i=i.filter(ImageFilter.UnsharpMask(1.6,45,2));p=f'{D}/{n}.webp';i.save(p,quality=82,method=6);print(n,i.size,os.path.getsize(p)//1024,'Ko')
inv={k:n for n,k in L.items()};T={}
for c in CSV:
    for r in csv.DictReader(open(c,encoding='utf8',errors='replace'),fieldnames=None if open(c).readline().startswith('ImageID') else 'ImageID,Subset,OriginalURL,OriginalLandingURL,License,AuthorProfileURL,Author,Title,OriginalSize,OriginalMD5,Thumbnail300KURL,Rotation'.split(',')):
        if r['ImageID'] in inv:T[inv[r['ImageID']]]=r
assert len(T)==len(L),set(L)-set(T);N=lambda s:re.sub(r'\s+',' ',html.unescape(s)).strip()
with open(os.path.join(ICI,'../img/AUTEURS.md'),'w') as o:
    o.write("# Les photos des étages\n\nPubliées sur Flickr par leurs auteurs sous licence [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), retrouvées par le jeu de données Open Images (https://storage.googleapis.com/openimages/web/index.html). Elles ont été réduites, recadrées et leurs couleurs retouchées ; la page les déforme en direct pour les faire bouger. Pour deux d'entre elles la retouche est forte : le parc autour du mammouth est noyé dans la brume, le squelette de tyrannosaure est passé en rouge et noir.\n\n| Image | Titre | Auteur | Page d'origine | Licence |\n| --- | --- | --- | --- | --- |\n")
    for n in L:r=T[n];o.write(f"| `{n}.webp` | {N(r['Title']).replace('|','/')} | [{N(r['Author'])}]({r['AuthorProfileURL']}) | {r['OriginalLandingURL']} | {r['License']} |\n")
open(os.path.join(ICI,'../auteurs.js'),'w').write("/* Les auteurs des photos (CC BY 2.0), écrit par outils/photos.py */\n'use strict';\nconst AUTEURS="+json.dumps([N(T[n]['Author']) for n in L],ensure_ascii=False)+";\n")
