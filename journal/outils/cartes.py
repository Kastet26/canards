"""Les cartes absurdes de la météo mimée : un pays en forme de chaussette, de canard, de théière… en relief, comme sur une vraie carte.
   Chaque pays est un contour (PIL), sa côte est grignotée par du bruit, son relief est du bruit fractal éclairé de biais, ses couleurs vont du littoral à la neige.
   python cartes.py dossier_de_sortie   (pip install numpy scipy pillow) ; écrit carte0.webp… et cartes.js (noms et places des régions)"""
import sys,json,math,os
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates,zoom
W,H,S=1400,684,2
def bruit(w,h,ech,oct,g,cr=False):
    r=np.random.default_rng(g);o=np.zeros((h,w),np.float32);a=1;t=0
    for k in range(oct):
        n=max(2,int(math.ceil(w/ech))+3);m=max(2,int(math.ceil(h/ech))+3);q=r.standard_normal((m,n)).astype(np.float32)
        y,x=np.mgrid[0:h,0:w].astype(np.float32);v=map_coordinates(q,[y/ech+1,x/ech+1],order=3,mode='reflect')
        if cr:v=1-np.abs(v)*1.3
        o+=a*v;t+=a;a*=.52;ech/=2
        if ech<1.5:break
    return o/t
def spl(P,n=24):
    """courbe fermée lisse par les points (Catmull-Rom)"""
    o=[];k=len(P)
    for i in range(k):
        a,b,c,d=(np.array(P[(i+j-1)%k],float) for j in range(4))
        for t in np.linspace(0,1,n,endpoint=False):o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o
# contours dans un repère 0..100 (x) sur 0..100 (y), plus des trous (lacs) et des îles
F=[
 dict(nom='chaussette',P=[[(38,5),(64,5),(66,10),(64,40),(66,56),(84,66),(93,77),(90,90),(76,95),(56,92),(42,84),(34,70),(35,45),(35,12)]],I=[(18,30,4),(22,38,2.4),(88,30,3)],L=[(50,62,4)],
  z=[["Sur la Côte de l'Élastique","Côte de l'Élastique",.50,.10],["Dans le massif du Talon","Massif du Talon",.40,.74],["Au bout des Orteils","Les Orteils",.82,.80],["Dans la vallée du Mollet","Vallée du Mollet",.50,.42]]),
 dict(nom='canard',P=[[(24,30),(20,20),(26,9),(37,6),(46,12),(48,24),(45,35),(56,42),(72,41),(84,34),(95,32),(92,46),(88,62),(78,78),(60,87),(40,85),(27,74),(22,60),(28,46),(27,37),(14,37),(7,32),(14,27)]],I=[(8,70,3),(12,76,2)],L=[(34,17,2.2)],
  z=[["À la pointe du Bec","Pointe du Bec",.12,.33],["Sur le plateau de la Tête","Plateau de la Tête",.36,.17],["Dans les monts du Croupion","Monts du Croupion",.86,.45],["Dans la plaine du Ventre","Plaine du Ventre",.52,.68]]),
 dict(nom='théière',P=[[(40,18),(46,14),(47,8),(53,8),(54,14),(60,18),(70,30),(76,36),(84,26),(93,18),(97,22),(90,40),(80,60),(72,76),(64,88),(36,88),(26,74),(15,66),(7,50),(9,33),(18,27),(28,31)]],I=[(88,75,4),(94,68,2)],L=[(18,47,6.5)],
  z=[["Au pays du Bec verseur","Bec verseur",.90,.26],["Sur le mont Couvercle","Mont Couvercle",.50,.15],["Dans l'Anse du Milieu","Anse du Milieu",.12,.66],["Au Fond de la théière","Fond de la théière",.50,.74]]),
 dict(nom='teckel',P=[[(8,36),(12,24),(20,20),(29,22),(33,32),(38,38),(60,38),(80,38),(87,30),(93,16),(97,18),(94,34),(90,46),(90,60),(91,78),(84,80),(82,64),(74,62),(50,63),(38,63),(37,79),(29,80),(28,62),(25,50),(22,46),(12,45),(5,42)]],I=[(55,14,3),(61,18,2),(52,86,4)],L=[],
  z=[["Sur la presqu'île du Museau","Museau",.11,.36],["Le long du Dos","Le grand Dos",.58,.49],["À la frontière de la Queue","La Queue",.92,.22],["Dans les terres des Pattes","Terres des Pattes",.33,.74]]),
 dict(nom='pantoufle',P=[[(10,48),(12,30),(24,20),(34,24),(42,38),(58,38),(76,46),(90,58),(95,72),(88,82),(60,85),(30,85),(12,82),(7,66)]],I=[(78,20,6),(87,26,3),(70,14,2)],L=[(25,38,5)],
  z=[["Dans le golfe du Talon","Golfe du Talon",.13,.62],["Sur la Semelle","La Semelle",.52,.78],["Au cap du Gros Orteil","Cap du Gros Orteil",.87,.70],["Sur l'archipel du Pompon","Archipel du Pompon",.79,.20]]),
 dict(nom='moustache',P=[[(50,34),(58,26),(70,28),(80,40),(88,44),(94,34),(93,24),(98,30),(98,48),(90,62),(76,68),(62,62),(50,50),(38,62),(24,68),(10,62),(2,48),(2,30),(7,24),(6,34),(12,44),(20,40),(30,28),(42,26)]],I=[(50,78,5),(43,84,2),(57,85,2.4)],L=[],
  z=[["Sur la Pointe gauche","Pointe gauche",.08,.44],["Dans la passe du Milieu","Passe du Milieu",.50,.42],["Sur la Pointe droite","Pointe droite",.92,.46],["Sur l'île du Menton","Île du Menton",.50,.79]]),
]
def carte(k,f):
    w,h=W*S//2,H*S//2;Im=Image.new('L',(w*2,h*2),0);d=ImageDraw.Draw(Im)
    # le pays occupe la partie droite de l'image : la phrase du bulletin se pose à gauche
    X0,X1,Y0,Y1=.445,.985,.21,.80
    def px(x,y):return((X0+(X1-X0)*x/100)*w*2,(Y0+(Y1-Y0)*y/100)*h*2)
    for P in f['P']:d.polygon([px(*q) for q in spl(P)],fill=255)
    for x,y,r in f['I']:
        a,b=px(x,y);r=r/100*(Y1-Y0)*h*2;d.ellipse((a-r*1.3,b-r,a+r*1.3,b+r),fill=255)
    for x,y,r in f['L']:
        a,b=px(x,y);r=r/100*(Y1-Y0)*h*2;d.ellipse((a-r*1.15,b-r,a+r*1.15,b+r),fill=0)
    m=np.asarray(Im.resize((w,h),Image.LANCZOS),np.float32)/255
    m=gaussian_filter(m,2);y,x=np.mgrid[0:h,0:w].astype(np.float32);am=h*.017
    m=map_coordinates(m,[y+am*bruit(w,h,h*.09,5,k*9+1)*1.5,x+am*bruit(w,h,h*.09,5,k*9+2)*1.5],order=1,mode='nearest');T=m>.5
    dt=distance_transform_edt(T)/h;de=distance_transform_edt(~T)/h
    rid=bruit(w,h,h*.30,7,k*9+3,True);fin=bruit(w,h,h*.10,6,k*9+4);pl=bruit(w,h,h*.5,3,k*9+5)
    base=1-np.exp(-dt/.055);z=base*(.16+.62*np.clip(rid*.9+.12+.35*pl,0,1.4)**2.1+.07*fin);z=np.where(T,np.maximum(z,.012),0)
    fz=gaussian_filter(z,1.1);gy,gx=np.gradient(fz*h*.17);n=np.sqrt(gx*gx+gy*gy+1);lum=(-gx*-.55*-1+-gy*-.6*-1)/n
    lum=((gx*.56+gy*.60)*1+.62)/n;amb=gaussian_filter(fz,h*.03)-fz                                              # soleil au nord-ouest, creux assombris
    e=np.clip(z/.62,0,1);C=np.array([[.0,.80,.76,.52],[.05,.52,.64,.32],[.22,.36,.54,.25],[.42,.58,.56,.33],[.62,.56,.44,.29],[.80,.62,.56,.50],[.93,.97,.97,.99],[1,1,1,1]])
    sol=np.stack([np.interp(e+fin*.035,C[:,0],C[:,i]) for i in(1,2,3)],-1)
    sec=np.clip(bruit(w,h,h*.4,3,k*9+6)*.5+.35,0,1)[...,None]*np.clip(1-e*1.6,0,1)[...,None];sol=sol*(1-sec*.55)+np.array([.80,.68,.42])*sec*.55
    sol*=np.clip(.40+.95*lum,.25,1.6)[...,None]*np.clip(1-amb*2.2,.6,1.12)[...,None]
    pr=np.exp(-de/.035)[...,None];pr2=np.exp(-de/.16)[...,None];mer=np.array([.018,.085,.20])*(1-pr2)+np.array([.03,.24,.40])*pr2;mer=mer*(1-pr*.75)+np.array([.20,.62,.68])*pr*.75
    vag=bruit(w,h,h*.05,4,k*9+7);mer*=(1+vag*.07)[...,None];mer*=np.clip(1-.35*np.exp(-(de/.012)**2)*0,0,1)[...,None]
    im=np.where(T[...,None],sol,mer);ec=np.exp(-(de/.0035)**2)*(~T);im=im*(1-ec[...,None]*.75)+ec[...,None]*.75
    # ombre portée du pays sur la mer, graticule, vignette
    om=gaussian_filter(np.roll(np.roll(T.astype(np.float32),int(h*.012),0),int(h*.010),1),h*.006)*(~T);im*=(1-.38*om)[...,None]
    g=np.zeros((h,w),np.float32)
    for i in range(1,12):
        xx=(i/12*w+(y-h/2)*(i/12-.5)*.22);g=np.maximum(g,np.exp(-((x-xx)/.7)**2))
    for i in range(1,6):
        yy=i/6*h+((x-w/2)/w)**2*h*.10;g=np.maximum(g,np.exp(-((y-yy)/.7)**2))
    im+=(g*.11*(~T))[...,None];v=1-.30*(((x/w-.6)/.7)**2+((y/h-.5)/.75)**2);im*=np.clip(v,.4,1)[...,None]
    im=np.clip(im,0,1);im=im**(1/1.12);Image.fromarray((im*255+.5).astype(np.uint8)).resize((W,H),Image.LANCZOS).save(f'{D}/carte{k}.webp',quality=82,method=6)
    return dict(n=f['nom'],z=[[a,b,round(X0+(X1-X0)*x,4),round(Y0+(Y1-Y0)*yy,4)] for a,b,x,yy in f['z']])
if __name__=='__main__':
    D=sys.argv[1];from concurrent.futures import ProcessPoolExecutor as E
    with E(4) as ex:L=list(ex.map(carte,range(len(F)),F))
    open(D+'/cartes.js','w',encoding='utf-8').write('/* écrit par outils/cartes.py : les pays de la météo. z = [phrase de lieu, nom sur la carte, x, y] (places de 0 à 1 dans l\'image) */\nwindow.CARTES='+json.dumps(L,ensure_ascii=False)+';\n')
