"""Le « tirage » des images calculées : grain et couleurs d'un tirage des années 1990, date incrustée, feu d'artifice de l'image du jeu,
   puis conversion en WebP dans lac/img/."""
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageEnhance
import numpy as np,math,random,os,sys
BASE=os.environ.get('LAC3D',os.path.expanduser('~/lac3d'))+'/'
ICI=os.path.dirname(os.path.abspath(__file__))
SRC=BASE+'out/';DST=sys.argv[1] if len(sys.argv)>1 else os.path.join(ICI,'..','img','');os.makedirs(DST,exist_ok=True)
SEG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abfgcd',"'":'q',' ':''}
def date(im,texte,ech=1.):
    """la date orange des appareils photo d'époque, en bas à droite"""
    w=int(26*ech);h=int(46*ech);e=max(3,int(6*ech));L=Image.new('L',im.size,0);d=ImageDraw.Draw(L);x=im.width-int(40*ech)-len(texte)*int(w*1.45);y=im.height-int(44*ech)-h
    for ch in texte:
        s=SEG[ch];P={'a':(x,y,x+w,y+e),'g':(x,y+h//2-e//2,x+w,y+h//2+e//2),'d':(x,y+h-e,x+w,y+h),'f':(x,y,x+e,y+h//2),'b':(x+w-e,y,x+w,y+h//2),'e':(x,y+h//2,x+e,y+h),'c':(x+w-e,y+h//2,x+w,y+h),'q':(x+w//2,y,x+w//2+e,y+h//4)}
        for k in s:d.rectangle(P[k],fill=255)
        x+=int(w*1.45)
    halo=L.filter(ImageFilter.GaussianBlur(5*ech));o=Image.new('RGB',im.size,(255,120,20));im=Image.composite(o,im,halo.point(lambda v:int(v*.55)));o2=Image.new('RGB',im.size,(255,190,90));return Image.composite(o2,im,L.filter(ImageFilter.GaussianBlur(.8)))
def argentique(im,chaud=1.,grain=9,vignette=.5,seed=1,fane=.06):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255
    # halo des hautes lumières
    b=np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(im.width/90))).astype(np.float32)/255;a=1-(1-a)*(1-b*.22)
    # noirs relevés, légère dominante
    a=fane+a*(1-fane-.02);a[...,0]*=1+.045*chaud;a[...,2]*=1-.06*chaud;a[...,1]*=1+.01
    h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];r=np.hypot((xx-w/2)/(w/2),(yy-h/2)/(h/2));a*=(1-vignette*np.clip(r-.55,0,1)**2)[...,None]
    g=np.random.default_rng(seed).normal(0,grain/255,(h,w)).astype(np.float32);g=np.asarray(Image.fromarray(((g+.5)*255).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)/255-.5
    a+=g[...,None]*1.6;return Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.45))
def brume(im,haut=.0,bas=.6,col=(205,210,214),force=.75):
    h=im.height;m=Image.new('L',(1,h));m.putdata([int(255*force*max(0,min(1,1-(y/h-haut)/(bas-haut)))**1.5) for y in range(h)]);m=m.resize(im.size);return Image.composite(Image.new('RGB',im.size,col),im,m)
def feu(im,bouquets,horizon,seed=3):
    R=random.Random(seed);W,H=im.size;c=Image.new('RGB',(W,H),(0,0,0));d=ImageDraw.Draw(c)
    for cx,cy,ray,col in bouquets:
        n=int(70*ray/150)+30
        for i in range(n):
            a=R.uniform(0,2*math.pi);L=ray*R.uniform(.55,1.05);pts=[];k=14
            for j in range(k+1):
                t=j/k;x=cx+math.cos(a)*L*t;y=cy+math.sin(a)*L*t+ray*.22*t*t;pts.append((x,y))
            for j in range(k):
                t=j/k;v=(t**.6)*(1-.25*t);d.line([pts[j],pts[j+1]],fill=tuple(int(q*v) for q in col),width=2 if t<.8 else 3)
            x,y=pts[-1];d.ellipse((x-2.5,y-2.5,x+2.5,y+2.5),fill=(255,255,235))
        d.ellipse((cx-6,cy-6,cx+6,cy+6),fill=(255,250,230))
    halo=c.filter(ImageFilter.GaussianBlur(14));c=ImageChops.add(c,halo);c=ImageChops.add(c,c.filter(ImageFilter.GaussianBlur(3)))
    ciel=Image.new('L',(W,H),0);ImageDraw.Draw(ciel).rectangle((0,0,W,horizon),fill=255);haut=Image.composite(c,Image.new('RGB',(W,H)),ciel)
    # le reflet sur l'eau : le ciel retourné, étiré et flouté
    refl=haut.crop((0,0,W,horizon)).transpose(Image.FLIP_TOP_BOTTOM).resize((W,int(horizon*1.25))).filter(ImageFilter.GaussianBlur(9));bas=Image.new('RGB',(W,H));bas.paste(refl,(0,horizon));g=Image.new('L',(1,H));g.putdata([0 if y<horizon else int(150*max(0,1-(y-horizon)/(H*.3))**1.4) for y in range(H)]);bas=Image.composite(bas,Image.new('RGB',(W,H)),g.resize((W,H)))
    lueur=Image.new('RGB',(W,H));dl=ImageDraw.Draw(lueur)
    for cx,cy,ray,col in bouquets:dl.ellipse((cx-ray*2.2,cy-ray*2.2,cx+ray*2.2,cy+ray*2.2),fill=tuple(int(q*.16) for q in col))
    lueur=lueur.filter(ImageFilter.GaussianBlur(120))
    return ImageChops.add(ImageChops.add(ImageChops.add(im.convert('RGB'),lueur),bas),haut)
def webp(im,nom,q=80,taille=None):
    if taille:im=im.resize(taille,Image.LANCZOS)
    im.save(DST+nom+'.webp',quality=q,method=6);print(nom,im.size,os.path.getsize(DST+nom+'.webp')//1024,'ko')
o=lambda n:Image.open(SRC+n+'.png').convert('RGB')

if __name__=='__main__':
    # les photos de 1996
    webp(date(argentique(o('affiche'),seed=1),"15  8 '96"),'affiche',82)
    webp(date(argentique(o('ponton'),seed=2,vignette=.7),"16  8 '96"),'ponton',80)
    for x in range(4):webp(date(argentique(o(f'futs-{x}'),seed=3+x,vignette=.9,grain=12)," 2  8 '96"),f'futs-{x}',80)
    webp(date(argentique(brume(o('barque'),0,.55),seed=8,chaud=.4,vignette=.4),"16  8 '96"),'barque',80)
    webp(date(argentique(o('salle'),seed=9,vignette=.6),"17  8 '96"),'salle',80)
    # 2026 : net, sans date
    b=o('bidon');webp(ImageEnhance.Contrast(b).enhance(1.06),'bidon',80)
    for s in('yann','mado','gerard','bruno'):webp(argentique(o('objet-'+s),chaud=.5,grain=5,vignette=.35,seed=11),'objet-'+s,80,(560,560))
    # l'image du jeu
    s=o('solene');W,H=s.size;hz=int(H*.385)
    s=feu(s,[(int(W*.25),int(H*.13),int(W*.14),(255,120,90)),(int(W*.71),int(H*.1),int(W*.17),(130,190,255)),(int(W*.88),int(H*.24),int(W*.085),(255,215,120)),(int(W*.08),int(H*.25),int(W*.07),(160,255,170))],hz)
    s=argentique(s,chaud=.3,grain=6,vignette=.6,seed=21,fane=.03);webp(s,'solene',84)
    ap=s.resize((640,480),Image.LANCZOS);ap.save(os.path.join(ICI,'..','..','apercus','lac.jpg'),quality=86)
    # les deux grandes images du lac
    n=o('lac-nuit');a=np.asarray(n).astype(np.float32)/255;a=a**.86*1.06;n=Image.fromarray((a.clip(0,1)*255).astype(np.uint8));webp(n,'lac-nuit',84)
    webp(o('lac-vide'),'lac-vide',80)
