"""Les pièces hantées du manoir : une par écran de la maison (salon, bibliothèque, chambre ; la cave est vue du dessus, pour l'image au sol).

   Chaque pièce est calculée une seule fois, mais ses lumières sont séparées en groupes : la lune par la fenêtre, le feu et les bougies,
   et trois lueurs de fantôme (à gauche, au centre, à droite). Le jeu les additionne en direct, chacune avec sa couleur et sa force :
   le feu vacille, l'éclair claque, et la pièce s'éclaire vraiment là où passe le fantôme.
   Six objets par pièce servent de cachettes : leur silhouette part dans une image à part (indices 1 à 6).

   PIECE=salon|biblio|chambre|cave ECH=1 SPP=160 python piece.py dossier_de_sortie      (APERCU=1 : une seule image mélangée, vite faite)"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import tapis as TAPIS
from PIL import Image,ImageDraw,ImageFilter
PIECE=os.environ.get('PIECE','salon');ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',160));APERCU=os.environ.get('APERCU')=='1';SORTIE=sys.argv[-1]
SOL=PIECE=='cave'
W,H=(int(2560*ECH)//2*2,int(1072*ECH)//2*2) if not SOL else (int(1920*ECH)//2*2,int(1080*ECH)//2*2)
os.makedirs(SORTIE,exist_ok=True);TMP=SORTIE+'/tex';os.makedirs(TMP,exist_ok=True)
vide();S=bpy.context.scene;VL=S.view_layers[0];Rg=random.Random(11)
GROUPES=['lune','feu','g0','g1','g2']
for g in GROUPES:VL.lightgroups.add(name=g)
TEINTE={'lune':(.42,.58,1.),'feu':(1.,.5,.16),'g0':(.5,.95,1.),'g1':(.5,.95,1.),'g2':(.5,.95,1.)}
DOSE={'lune':1.,'feu':1.,'g0':0.,'g1':.55,'g2':0.}
def gr(o,g):
    """range une lampe ou un objet lumineux dans son groupe ; pour l'aperçu, la lampe prend la couleur du groupe"""
    o.lightgroup=g
    if APERCU and o.type=='LIGHT':o.data.color=TEINTE[g];o.data.energy*=DOSE[g]
    return o
CACHETTES={}
@contextmanager
def cachette(nom,titre,pt):
    """tout ce qui est construit dans ce bloc forme une cachette ; pt : le point où le fantôme entre (repère du monde)"""
    avant=set(bpy.data.objects);yield
    i=len(CACHETTES)+1;objs=[o for o in bpy.data.objects if o not in avant and o.type in('MESH','CURVE')]
    for o in objs:o.pass_index=i
    CACHETTES[nom]={'i':i,'t':titre,'objs':objs,'pt':pt}

# ---------- matières communes ----------
PL=[bois('pl'+str(i),a,b,ru=.42,coat=.25,ech=.7,axe=1) for i,(a,b) in enumerate([('#3a2416','#553622'),('#33200f','#4d301c'),('#422a19','#5e3c25'),('#2e1c10','#4a2e1a')])]
noyer=bois('noyer','#2c1a10','#4a2c18',ru=.32,coat=.5,ech=1.3);noyerV=bois('noyerV','#2c1a10','#4a2c18',ru=.32,coat=.5,ech=1.3,axe=1)
acajou=bois('acajou','#3d1610','#5e2416',ru=.25,coat=.7,ech=1.5);acajouV=bois('acajouV','#3d1610','#5e2416',ru=.25,coat=.7,ech=1.5,axe=1)
chene=bois('chene','#4a3520','#6b4e2e',ru=.5,coat=.15,ech=1.1);cheneV=bois('cheneV','#4a3520','#6b4e2e',ru=.5,coat=.15,ech=1.1,axe=1)
ebene=mat('ebene','#0c0a0a',ru=.18,coat=.8)
laiton=mat('laiton','#b8923e',ru=.3,me=1);laitonV=mat('laitonV','#8a7a3a',ru=.5,me=1,var=.3,bs=30)
dore=mat('dore','#c9a24a',ru=.38,me=1,bump=.25,bs=55)
fer=mat('fer','#16171a',ru=.5,me=.9);acier=mat('acier','#8f969e',ru=.32,me=1,var=.25,bs=40)
ivoire=mat('ivoire','#e9e0c8',ru=.4);cire=mat('cire','#e9dcb6',ru=.5,sss=.5)
noir=mat('noir','#040405',ru=.95);suie=mat('suie','#0a0908',ru=1)
platre=mat('platre','#b9b2a2',ru=.9,var=.08,bs=5)
cristal=mat('cristal','#e4edf5',ru=.04,me=.85)
braise=mat('braise','#ffffff',em=5);flamme=mat('flamme','#ffffff',em=60);ciel_m=mat('ciel','#ffffff',em=.22);lune_m=mat('lune','#ffffff',em=30)
def velours(nom,col):return mat(nom,col,ru=.9,sheen=.22,bump=.1,bs=260)
def toile(nom,fichier,ru=.6):return image(nom,fichier,ru=ru,bump=.06)

# ---------- la coque de la pièce ----------
YF=3.0;XM=5.2;ZP=3.5                                    # mur du fond, murs de côté, plafond
def parquet(mats=PL,l=.16):
    n=int(2*XM/l)+2
    for i in range(n):
        x=-XM+i*l;box(x,-3.4,-.05,l-.004,12.9,.05,mats[(i*7+i//3)%len(mats)],bev=.003)
def mur_fond(papier,trous=(),soub=None,hs=1.0):
    """le mur du fond, percé de fenêtres [(x0,x1,z0,z1)…], avec son soubassement de boiseries"""
    X=sorted([-XM]+[v for t in trous for v in t[:2]]+[XM])
    for a,b in zip(X[::2],X[1::2]):box((a+b)/2,YF+.1,0,b-a,.2,ZP,papier,bev=0)
    for x0,x1,z0,z1 in trous:
        box((x0+x1)/2,YF+.1,0,x1-x0,.2,z0,papier,bev=0);box((x0+x1)/2,YF+.1,z1,x1-x0,.2,ZP-z1,papier,bev=0)
    if soub:
        def plein(a,b):
            box((a+b)/2,YF-.012,0,b-a,.024,hs,soub,bev=0);box((a+b)/2,YF-.03,0,b-a,.036,.16,soub,bev=.008);box((a+b)/2,YF-.035,hs-.02,b-a,.07,.06,soub,bev=.012)
            n=max(1,round((b-a)/.92));p=(b-a)/n
            for k in range(n):
                cx=a+p*(k+.5)
                for dx in(-p/2+.09,p/2-.09):box(cx+dx,YF-.03,.2,.07,.02,hs-.3,soub,bev=.006)
                for z in(.2,hs-.17):box(cx,YF-.03,z,p-.11,.02,.07,soub,bev=.006)
        for a,b in zip(X[::2],X[1::2]):plein(a,b)
        for x0,x1,z0,z1 in trous:
            if z0>=hs:plein(x0,x1)
    box(0,YF-.02,2.52,2*XM,.03,.05,soub or papier,bev=.01)                                # cimaise
def coque(papier,cote=None):
    cote=cote or papier
    for s in(-1,1):box(s*(XM+.1),-3.4,0,.2,13,ZP,cote,bev=0)
    box(0,-10,0,2*XM+.4,.2,ZP,cote,bev=0);box(0,-3.4,ZP,2*XM+.4,13.2,.2,platre,bev=0)
def rideau(x,z0,z1,l,m,sens=1,y=None):
    """un rideau lourd, tiré sur le côté : plis serrés en haut, qui s'ouvrent vers le bas"""
    y=YF-.16 if y is None else y
    def f(u,v):
        k=.75+.25*v;xx=x+sens*(u*l*k);return(xx,y-.05*math.sin(u*9*PI+v*.6)*(.55+.45*(1-v))-.02*math.sin(u*23),z0+(z1-z0)*v)
    return grille(46,10,f,m,ep=.012)
def fenetre(x,z0,z1,l,bois_m,rid=None,ciel_h=1.):
    """une haute fenêtre à petits carreaux ; derrière : le ciel de nuit, la lune, et la lumière qui entre"""
    e=.07;box(x,YF+.1,z0-.05,l+.24,.34,.06,bois_m,bev=.01)                               # appui
    for s in(-1,1):box(x+s*(l/2-e/2),YF+.12,z0,e,.1,z1-z0,bois_m,bev=.008)
    box(x,YF+.12,z1-e,l,.1,e,bois_m,bev=.008);box(x,YF+.12,z0,l,.1,e,bois_m,bev=.008)
    box(x,YF+.12,z0,.045,.07,z1-z0,bois_m,bev=.006)
    nb=max(2,round((z1-z0)/.5))
    for k in range(1,nb):box(x,YF+.12,z0+(z1-z0)*k/nb-.02,l,.06,.04,bois_m,bev=.006)
    # encadrement, côté pièce
    for s in(-1,1):box(x+s*(l/2+.07),YF-.03,z0-.1,.14,.05,z1-z0+.2,bois_m,bev=.012)
    box(x,YF-.03,z1,l+.28,.05,.16,bois_m,bev=.012)
    if rid:
        rideau(x-l/2-.34,z0-.9 if z0>.9 else .03,z1+.22,.5,rid,1);rideau(x+l/2+.34,z0-.9 if z0>.9 else .03,z1+.22,.5,rid,-1)
        tube([(x-l/2-.5,YF-.14,z1+.24),(x+l/2+.5,YF-.14,z1+.24)],.02,laiton)
        for s in(-1,1):boule(x+s*(l/2+.52),YF-.14,z1+.24,.045,laiton,n=16)
    # dehors : le ciel, et un grand panneau de lumière douce derrière la fenêtre
    o=gr(plan(x,YF+2.4,(z0+z1)/2+.4,l+5,6,ciel_m,rot=0),'lune');o.matrix_world=Matrix.Translation((x,YF+2.4,(z0+z1)/2+.4))@Matrix.Rotation(PI/2,4,'X');o.visible_shadow=False
    gr(lampe(x,YF+.5,(z0+z1)/2,26*ciel_h*l*(z1-z0),'#ffffff',type='AREA',taille=1.2,cible=(x,YF-3,(z0+z1)/2-1.2)),'lune')
def lune(direction=(.36,-.78,-.52),force=4.2):
    """la lune : un soleil froid, très dur, qui dessine les carreaux sur le parquet"""
    d=Vector(direction).normalized();o=lampe(0,0,8,force,'#ffffff',type='SUN',taille=.9,cible=tuple(Vector((0,0,8))+d));gr(o,'lune')
def veilleuse(force=38):
    """un rien de lumière partout, pour qu'on devine les formes dans le noir (rangée avec la lune)"""
    o=gr(lampe(0,-5.5,3.2,force,'#ffffff',type='AREA',taille=5,cible=(0,2,.8)),'lune');o.visible_glossy=PIECE=='salon'
def fantomes(y=.9,z=1.75,x=2.5,force=260):
    for i,g in enumerate(('g0','g1','g2')):gr(lampe((i-1)*x,y,z,force,'#ffffff',r=.3),g)
def bougie(x,y,z,h=.2,r=.014,allume=True,force=14,pied=True):
    if pied:tour([(0,0),(.05,0),(.055,.012),(.018,.03),(.014,.07),(.03,.085),(.034,.1),(0,.1)],x,y,z,laiton,n=20);z+=.1
    cyl(x,y,z,r,h,cire,n=14,bev=.003);cyl(x,y,z+h,.0015,.012,noir,n=6,bev=0)
    if allume:
        gr(tour([(0,0),(.007,.008),(.009,.02),(.005,.04),(0,.055)],x,y,z+h+.01,flamme,n=10),'feu');gr(lampe(x,y,z+h+.06,force,'#ffffff',r=.02),'feu')
def cadre(x,z,l,h,img=None,m=None,ep=.06,y=None):
    """un tableau accroché au mur du fond : cadre doré mouluré, toile peinte"""
    y=YF-.02 if y is None else y;m=m or dore
    box(x,y-.02,z-h/2-ep,l+2*ep,.035,h+2*ep,noyer,bev=.004)
    for s in(-1,1):box(x+s*(l/2+ep/2),y-.045,z-h/2-ep,ep,.05,h+2*ep,m,bev=.016);box(x,y-.045,z+s*(h/2+ep/2)-ep/2,l+2*ep,.05,ep,m,bev=.016)
    o=plan(x,y-.042,z,l,h,img or noir);o.matrix_world=PILE[-1]@Matrix.Translation((x,y-.042,z))@Matrix.Rotation(PI/2,4,'X');return o
def tapis(x,y,l,p,nom,*coul,rot=0,seed=3):
    f=TMP+'/tapis_'+nom+'.png';TAPIS.tapis(f,900,int(900*p/l),*coul,seed);m=image('tapis_'+nom,f,ru=.95,sheen=0,bump=.3)
    o=box(x,y,0,l,p,.014,m,bev=.004,rot=(0,0,rot))
    u=o.data.uv_layers.new()
    for poly in o.data.polygons:
        for li in poly.loop_indices:
            v=o.data.vertices[o.data.loops[li].vertex_index].co;u.data[li].uv=(v.x/l+.5,v.y/p+.5)
    return o

# ---------- peintures (PIL) : portraits et paysages sombres, pour les cadres ----------
def peint_portrait(f,seed=1,femme=False):
    r=random.Random(seed);Wp,Hp=480,600;im=Image.new('RGB',(Wp,Hp),(22,16,12));d=ImageDraw.Draw(im)
    for k in range(60):
        x=r.uniform(0,Wp);y=r.uniform(0,Hp);s=r.uniform(40,160);c=r.choice([(38,26,18),(30,22,20),(46,34,22),(20,18,22)]);d.ellipse([x-s,y-s,x+s,y+s],fill=c)
    im=im.filter(ImageFilter.GaussianBlur(26));d=ImageDraw.Draw(im)
    cx=Wp/2+r.uniform(-12,12)
    d.polygon([(cx-190,Hp),(cx-150,430),(cx-70,372),(cx+70,372),(cx+150,430),(cx+190,Hp)],fill=(14,12,14) if not femme else (40,14,18))   # épaules
    d.polygon([(cx-46,372),(cx,470),(cx+46,372)],fill=(206,198,180))                                    # plastron
    d.polygon([(cx-10,392),(cx,378),(cx+10,392),(cx,470)],fill=(60,14,16))                               # cravate
    d.rectangle([cx-30,318,cx+30,385],fill=(150,112,86))                                                # cou
    d.ellipse([cx-76,150,cx+76,352],fill=(176,134,104))                                                 # visage
    d.ellipse([cx-76,150,cx+10,352],fill=(150,110,84))                                                  # joue dans l'ombre
    if femme:
        d.ellipse([cx-104,92,cx+104,260],fill=(24,16,12));d.ellipse([cx-70,150,cx+70,330],fill=(182,140,110));d.ellipse([cx-62,60,cx+62,150],fill=(24,16,12))
    else:
        d.pieslice([cx-84,128,cx+84,300],180,360,fill=(40,34,32));d.rectangle([cx-84,206,cx-66,270],fill=(40,34,32));d.rectangle([cx+66,206,cx+84,270],fill=(40,34,32))
        d.polygon([(cx-52,300),(cx,286),(cx+52,300),(cx+30,322),(cx-30,322)],fill=(52,44,40))            # moustache
    for s in(-1,1):
        d.ellipse([cx+s*32-17,232,cx+s*32+17,252],fill=(60,40,32));d.ellipse([cx+s*32-9,236,cx+s*32+9,250],fill=(170,160,140));d.ellipse([cx+s*32-5,238,cx+s*32+5,250],fill=(16,12,10))
        d.line([cx+s*14,222,cx+s*52,216],fill=(40,30,26),width=7)
    d.polygon([(cx-6,250),(cx+12,296),(cx-10,300)],fill=(140,100,78));d.line([cx-24,332,cx+24,332],fill=(96,50,44),width=6)
    im=im.filter(ImageFilter.GaussianBlur(4.2))
    g=Image.effect_noise((Wp,Hp),18).convert('L').filter(ImageFilter.GaussianBlur(.8));im=Image.composite(im,Image.eval(im,lambda v:int(v*.8)),g.point(lambda v:min(255,int(v*1.5))))
    v=Image.new('L',(Wp,Hp),0);ImageDraw.Draw(v).ellipse([-60,-40,Wp+60,Hp+120],fill=255);v=v.filter(ImageFilter.GaussianBlur(70));im=Image.composite(im,Image.eval(im,lambda x:int(x*.35)),v)
    im.save(f);return f
def peint_paysage(f,seed=1):
    r=random.Random(seed);Wp,Hp=600,400;im=Image.new('RGB',(Wp,Hp),(30,34,40));d=ImageDraw.Draw(im)
    for y in range(Hp):
        k=y/Hp;d.line([0,y,Wp,y],fill=(int(40+50*k),int(44+40*k),int(56+10*k)))
    hz=Hp*.62
    for k in range(5):
        P=[(0,Hp)];y=hz-r.uniform(10,70)*(1-k/6)
        for x in range(0,Wp+1,30):y+=r.uniform(-14,14);P.append((x,y+k*22))
        P.append((Wp,Hp));c=20+k*5;d.polygon(P,fill=(c,c+6,c-2))
    for k in range(7):
        x=r.uniform(20,Wp-20);h=r.uniform(60,150);d.ellipse([x-h*.3,hz-h,x+h*.3,hz+10],fill=(14,22,14));d.rectangle([x-3,hz-10,x+3,hz+30],fill=(18,14,10))
    d.ellipse([Wp*.68,40,Wp*.68+46,86],fill=(206,200,170))
    im=im.filter(ImageFilter.GaussianBlur(2.6));im.save(f);return f

# =====================================================================================================================
#                                                        LE SALON
# =====================================================================================================================
def salon():
    papier=raye('papier','#1d3330','#27423c',.11);boiserie=bois('boiserie','#24150d','#3a2314',ru=.4,coat=.35,ech=.9,axe=1)
    vel_r=velours('vel_r','#4a0f14');vel_v=velours('vel_v','#16352a');marb=marbre('marb','#121214','#3a3936',ech=2.6);marbC=marbre('marbC','#6e695e','#2c2b28',ech=5)
    parquet();coque(papier);mur_fond(papier,[(-1.8,-.5,1.5,3.2),(3.55,4.75,.95,3.2)],boiserie)
    fenetre(-1.15,1.5,3.2,1.3,boiserie,vel_r);fenetre(4.15,.95,3.2,1.2,boiserie,vel_r)
    lune();veilleuse();fantomes()
    tapis(.25,.2,4.6,3.1,'salon','#571018','#1c0e1a','#b08a45','#d6c296',seed=3)
    # petits tableaux
    cadre(-3.75,1.9,.62,.46,toile('pay1',peint_paysage(TMP+'/pay1.png',2)),ep=.05);cadre(2.72,1.95,.5,.64,toile('por2',peint_portrait(TMP+'/por2.png',5,True)),ep=.05)
    # ---- l'horloge comtoise ----
    with cachette('horloge','L’horloge',(-2.6,2.5,1.86)):
        with at(-2.6,2.66):
            box(0,0,0,.6,.38,.12,noyer,bev=.02);box(0,0,.12,.54,.34,.42,noyerV);box(0,-.005,.54,.6,.39,.05,noyer,bev=.016)
            box(0,0,.59,.4,.27,1.0,noyerV);box(0,-.14,.68,.26,.02,.8,ebene,bev=.004)                           # gaine et sa vitre
            tube([(0,-.135,1.52),(0,-.135,.92)],.006,laiton);cyl(0,-.15,.86,.085,.014,laiton,rot=(90,0,0),n=36)   # balancier
            box(0,-.005,1.59,.6,.39,.05,noyer,bev=.016);box(0,0,1.64,.54,.34,.56,noyerV)
            cyl(0,-.175,1.9,.2,.012,ivoire,rot=(90,0,0),n=56,bev=.002);tore(0,-.19,1.9,.2,.016,laiton,rot=(90,0,0))
            for k in range(12):
                a=k/12*2*PI;box(.165*math.sin(a),-.192,1.9+.165*math.cos(a)-.014,.012,.004,.028,noir,bev=0,rot=(0,math.degrees(a),0))
            box(0,-.196,1.9,.014,.004,.125,noir,bev=0,rot=(0,-6,0));box(.0,-.196,1.9,.016,.004,.085,noir,bev=0,rot=(0,62,0));cyl(0,-.2,1.9,.014,.008,laiton,rot=(90,0,0),n=12)
            box(0,-.005,2.2,.62,.4,.05,noyer,bev=.016)
            tour([(.27,0),(.27,.04),(.2,.11),(.1,.15),(0,.16)],0,0,2.25,noyer,n=40,ech=(1,.62,1))
            for s in(-1,1):boule(s*.26,-.12,2.3,.035,laiton,n=16);cyl(s*.26,-.12,2.25,.016,.03,laiton,n=10)
            boule(0,-.1,2.44,.04,laiton,n=16)
    # ---- le piano droit ----
    with cachette('piano','Le piano',(-1.15,2.25,1.02)):
        with at(-1.15,2.62):
            box(0,0,0,1.52,.34,1.24,ebene,bev=.012);box(0,-.02,1.24,1.58,.42,.035,ebene,bev=.012)                # caisse, couvercle
            box(0,-.3,.66,1.52,.3,.09,ebene,bev=.012)                                                          # plateau du clavier
            box(0,-.31,.75,1.38,.15,.022,ivoire,bev=.004)
            for k in range(52):box(-.69+1.38*(k+.5)/52,-.31,.7725,.0005,.15,.001,noir,bev=0)
            for k in range(51):
                if k%7 in(0,1,3,4,5):box(-.69+1.38*(k+1)/52,-.27,.772,.014,.09,.012,noir,bev=.002)
            for s in(-1,1):
                box(s*.73,-.3,.56,.06,.3,.2,ebene,bev=.012);tour([(.045,0),(.05,.08),(.03,.14),(.045,.3),(.035,.5),(.05,.56)],s*.69,-.4,0,ebene,n=20)
                tube([(s*.5,-.18,1.0),(s*.5,-.27,1.0),(s*.5,-.3,1.04)],.007,laiton);bougie(s*.5,-.3,1.04,h=.13,allume=False,pied=False);cyl(s*.5,-.3,1.03,.024,.012,laiton,n=14)
            box(0,-.19,.84,1.42,.02,.36,ebene,bev=.006);box(0,-.2,.86,1.1,.015,.3,noyerV,bev=.004)             # panneau du haut
            box(0,-.235,.86,.6,.012,.26,ebene,bev=.004,rot=(-14,0,0));o=plan(0,-.25,1.0,.4,.24,mat('papier_m','#e8e2d0',ru=.7));o.matrix_world=PILE[-1]@Matrix.Translation((0,-.262,.995))@Matrix.Rotation(math.radians(76),4,'X')
            for k,x in enumerate((-.06,.0,.06)):cyl(x,-.36,.03,.008,.1,laiton,rot=(90,0,0),n=8);box(x,-.42,.022,.03,.06,.012,laiton,bev=.004)
            # sur le couvercle : un métronome, un cadre photo
            tour([(.06,0),(.06,.01),(.02,.2),(0,.2)],.5,-.02,1.275,noyer,n=4,rot=(0,0,45));box(-.45,.02,1.275,.16,.02,.2,laiton,bev=.006,rot=(-12,0,10))
        tour([(.17,0),(.17,.03),(.05,.06),(.045,.42),(.19,.46),(.19,.5),(0,.5)],-1.15,1.95,0,ebene,n=32)       # tabouret
        cyl(-1.15,1.95,.5,.18,.05,vel_r,n=32,bev=.02)
    # ---- le lustre ----
    with cachette('lustre','Le lustre',(-.05,1.9,2.2)):
        with at(-.05,1.9):
            tube([(0,0,3.5),(0,0,2.75)],.012,laitonV)
            tour([(0,0),(.03,.0),(.05,.04),(.02,.1),(.07,.2),(.09,.3),(.03,.4),(.05,.52),(.02,.62),(.015,.86),(0,.86)],0,0,1.92,laiton,n=28)
            boule(0,0,1.88,.05,cristal,n=20,ech=(1,1,1.5))
            for k in range(8):
                a=k/8*2*PI+.2;c,s=math.cos(a),math.sin(a)
                tube([(.05*c,.05*s,2.12),(.28*c,.28*s,1.98),(.5*c,.5*s,2.06),(.56*c,.56*s,2.2)],.011,laiton)
                tour([(0,0),(.04,.005),(.05,.03),(.016,.04),(0,.04)],.56*c,.56*s,2.2,laiton,n=14);cyl(.56*c,.56*s,2.24,.012,.1,cire,n=10,bev=.002)
                boule(.42*c,.42*s,1.93,.02,cristal,n=10,ech=(1,1,1.8));boule(.56*c,.56*s,2.12,.016,cristal,n=10,ech=(1,1,1.8))
                tube([(.07*c,.07*s,2.5),(.3*c,.3*s,2.36),(.5*c,.5*s,2.14)],.004,cristal)
            tore(0,0,2.17,.3,.008,laiton)
    # ---- la cheminée et le portrait ----
    CX=1.05
    with cachette('cheminee','La cheminée',(CX,2.55,.5)):
        with at(CX,2.98):
            for s in(-1,1):box(s*.84,-.17,0,.32,.34,.95,marb,bev=.014);box(s*.84,-.19,0,.38,.4,.14,marb,bev=.014);box(s*.84,-.19,.83,.38,.4,.12,marb,bev=.014)
            box(0,-.17,.95,2.0,.34,.24,marb,bev=.014);box(0,-.22,1.19,2.24,.46,.07,marb,bev=.02);box(0,-.345,1.01,.5,.02,.12,marbC,bev=.01)
            box(0,-.02,0,1.36,.04,.95,suie,bev=0)
            for s in(-1,1):box(s*.66,-.2,0,.04,.36,.95,suie,bev=0)
            box(0,-.45,0,2.3,.75,.035,marbC,bev=.012)                                                          # âtre
            for s in(-1,1):
                tube([(s*.36,-.46,.0),(s*.36,-.46,.32)],.014,fer);boule(s*.36,-.46,.36,.045,laiton,n=16);box(s*.36,-.26,.07,.03,.42,.03,fer,bev=.004)
            for (x,y,z,l,a) in((-.05,-.22,.1,.72,6),(.08,-.33,.1,.62,-8),(-.02,-.27,.2,.6,-3)):cyl(x-l/2*math.cos(math.radians(a)),y,z,.06,l,mat('buche','#120c08',ru=1,bump=.5,bs=18),rot=(0,90,a),n=14,bev=.01)
            for k in range(90):
                gr(boule(Rg.gauss(0,.2),-.27+Rg.gauss(0,.07),Rg.uniform(.012,.05),Rg.uniform(.01,.026),braise,n=6,ech=(1.5,1.1,.5),rot=(Rg.uniform(0,90),0,Rg.uniform(0,180))),'feu')
            for k in range(9):gr(boule(Rg.uniform(-.3,.3),-.27+Rg.uniform(-.06,.06),.085,Rg.uniform(.02,.035),braise,n=6,ech=(2.2,.8,.5),rot=(0,0,Rg.uniform(-20,20))),'feu')
            gr(lampe(0,-.26,.2,150,'#ffffff',r=.16),'feu')
            # sur la tablette
            bougie(-.86,-.2,1.26,h=.24);bougie(.9,-.22,1.26,h=.17)
            tour([(0,0),(.05,0),(.055,.02),(.03,.04),(.07,.12),(.075,.2),(.045,.27),(.05,.3),(0,.3)],.5,-.2,1.26,mat('urne','#243a4a',ru=.2,coat=1),n=28)
            for k in range(3):box(-.5+k*.004,-.2,1.26+k*.036,.2,.14,.034,mat('lv'+str(k),['#3a1414','#14263a','#2a2a14'][k],ru=.6),bev=.006,rot=(0,0,Rg.uniform(-8,8)))
    with cachette('portrait','Le portrait',(CX,2.9,2.08)):
        cadre(CX,2.0,.8,.98,toile('por1',peint_portrait(TMP+'/por1.png',3)),ep=.1)
    # ---- le fauteuil ----
    with cachette('fauteuil','Le fauteuil',(1.82,.7,.8)):
        with at(1.86,.74,-152):
            for sx in(-1,1):
                for sy in(-1,1):tour([(.03,0),(.036,.02),(.022,.06),(.04,.14),(.045,.17)],sx*.36,sy*.33,0,noyer,n=14)
            box(0,0,.17,.86,.8,.2,vel_v,bev=.05);coussin(0,-.03,.36,.62,.68,.15,vel_v,e=.42)
            coussin(0,.34,.3,.72,.2,.92,vel_v,rot=(-9,0,0),e=.4)                                               # dossier
            for s in(-1,1):
                coussin(s*.36,0,.3,.17,.76,.36,vel_v,e=.45);cyl(s*.36,-.4,.66,.095,.78,vel_v,rot=(-90,0,0),n=20,bev=.03)
                coussin(s*.33,.24,.62,.13,.34,.58,vel_v,rot=(-9,0,s*-12),e=.45)                               # oreilles
            for k in range(3):
                for j in range(2):boule(-.2+k*.2,.245-j*.045,.74+j*.3,.016,laiton,n=8)
    # un guéridon, avec une carafe et un livre
    with at(2.75,1.25):
        cyl(0,0,.6,.27,.03,acajou,n=40);tour([(.04,0),(.05,.08),(.025,.3),(.045,.5),(.03,.6)],0,0,.03,acajou,n=20)
        for k in range(3):a=k*2*PI/3+.5;tube([(0,0,.12),(.14*math.cos(a),.14*math.sin(a),.07),(.24*math.cos(a),.24*math.sin(a),0)],.018,acajou)
        tour([(0,0),(.06,0),(.07,.03),(.07,.11),(.02,.17),(.018,.23),(.03,.24),(0,.24)],-.07,.03,.63,cristal,n=24);box(.1,-.05,.63,.19,.13,.03,mat('lvr','#3a1414',ru=.6),bev=.006,rot=(0,0,24))
    return dict(cam=(0,-6,1.7),lens=35,shift=-.092)

# =====================================================================================================================
#                                                     LA BIBLIOTHÈQUE
# =====================================================================================================================
def carte_globe(f):
    r=random.Random(4);Wp,Hp=1024,512;im=Image.new('RGB',(Wp,Hp),(168,146,92));d=ImageDraw.Draw(im)
    for k in range(34):
        x=r.uniform(0,Wp);y=r.uniform(60,Hp-60);s=r.uniform(30,110)
        for j in range(9):
            a=r.uniform(0,6.28);q=r.uniform(.3,1)*s;d.ellipse([x+math.cos(a)*q-s*.5,y+math.sin(a)*q*.6-s*.4,x+math.cos(a)*q+s*.5,y+math.sin(a)*q*.6+s*.4],fill=(52,66,36) if k%3 else (110,62,28))
    im=im.filter(ImageFilter.GaussianBlur(3));d=ImageDraw.Draw(im)
    for k in range(12):d.line([k*Wp/12,0,k*Wp/12,Hp],fill=(60,48,30),width=2)
    for k in range(1,6):d.line([0,k*Hp/6,Wp,k*Hp/6],fill=(60,48,30),width=2)
    im.save(f);return f
def biblio():
    papier=raye('papierB','#2a1b14','#33221a',.1);vel_b=velours('vel_b','#1a2440');cuir=mat('cuir','#3a1a12',ru=.45,bump=.25,bs=70,var=.2);cuirV=mat('cuirV','#12301f',ru=.5,bump=.2,bs=90)
    marbB=marbre('marbB','#b9b4a6','#7d7a70',ru=.3,ech=4);fond=mat('fondB','#0f0a07',ru=.9)
    parquet();coque(papier);mur_fond(papier,[(-.75,.55,1.0,3.2),(3.55,4.75,.95,3.2)],None)
    fenetre(-.1,1.0,3.2,1.3,chene,vel_b);fenetre(4.15,.95,3.2,1.2,chene,vel_b)
    lune((.3,-.8,-.52));veilleuse();fantomes()
    tapis(.2,.3,4.4,3.0,'biblio','#16283f','#3a1218','#b08a45','#cfc09a',seed=5)
    # ---- les rayonnages et leurs livres ----
    LIV=[mat('lv%d'%i,c,ru=.55,var=.12,bs=30) for i,c in enumerate(['#4a1512','#122a3c','#16301f','#3a2a12','#2a1230','#501f10','#1b1b20','#3d3324','#5a4a2a','#10262a','#40101e','#26341a'])]
    def baie(x0,x1):
        l=x1-x0;cx=(x0+x1)/2;P=.36
        box(cx,YF-.015,0,l,.03,ZP,fond,bev=0);box(cx,YF-P/2-.02,0,l,P+.04,.5,cheneV,bev=.01);box(cx,YF-P-.045,.07,l-.2,.012,.36,chene,bev=.008)
        for x in(x0,x1):box(x,YF-P/2,0,.07,P+.02,ZP,cheneV,bev=.008)
        z=.5
        while z<3.0:
            box(cx,YF-P/2,z,l-.06,P,.035,chene,bev=.006);x=x0+.055
            while x<x1-.07:
                q=Rg.random();t=Rg.uniform(.026,.06);h=Rg.uniform(.2,.31);d=Rg.uniform(.17,.24)
                if q<.07:x+=Rg.uniform(.08,.22);continue
                if q<.12 and x<x1-.36:                                                    # une pile couchée
                    n=Rg.randint(2,4);zz=z+.035
                    for k in range(n):tt=Rg.uniform(.03,.055);box(x+.13,YF-.2,zz,.25,.18,tt,Rg.choice(LIV),bev=0,rot=(0,0,Rg.uniform(-6,6)));zz+=tt
                    x+=.29;continue
                if x+t>x1-.05:break
                pen=Rg.uniform(-9,9) if q>.9 else 0
                box(x+t/2,YF-.07-d/2,z+.035,t,d,h,Rg.choice(LIV),bev=0,rot=(0,pen,0))
                if q>.55:box(x+t/2,YF-.07-d-.001,z+.035+h*.72,t*.8,.002,.022,dore,bev=0,rot=(0,pen,0))
                x+=t+.002+abs(pen)*.004
            z+=.385
    for a,b in zip([-5.2,-4.13,-3.05,-1.98],[-4.13,-3.05,-1.98,-.9]):baie(a,b)
    for a,b in zip([.7,1.6,2.5],[1.6,2.5,3.4]):baie(a,b)
    box(-3.05,YF-.2,2.9,4.4,.44,.1,chene,bev=.02);box(2.05,YF-.2,2.9,2.8,.44,.1,chene,bev=.02)
    # l'échelle, appuyée à droite
    sa,ca=math.sin(math.radians(14)),math.cos(math.radians(14))
    with at(3.02,1.86):
        for s in(-1,1):tube([(s*.2,0,0),(s*.2,3.0*sa,3.0*ca)],.022,chene)
        for k in range(9):h=.28+k*.31;tube([(-.2,h*sa,h*ca),(.2,h*sa,h*ca)],.016,chene)
    # ---- l'armure ----
    with cachette('armure','L’armure',(-2.55,2.2,1.4)):
        with at(-2.55,2.3):
            box(0,0,0,.6,.5,.1,noyer,bev=.02)
            for s in(-1,1):
                box(s*.11,-.05,.1,.11,.26,.07,acier,bev=.03);tube([(s*.11,0,.17),(s*.11,0,.52)],.055,acier,rs=[.9,1.1]);boule(s*.11,-.02,.56,.07,acier,n=16)
                tube([(s*.115,0,.6),(s*.12,0,.95)],.07,acier,rs=[.9,1.15])
                boule(s*.27,0,1.5,.11,acier,n=20,ech=(1,1,.8));tube([(s*.3,0,1.45),(s*.33,-.04,1.2)],.05,acier);boule(s*.33,-.05,1.17,.058,acier,n=14)
                tube([(s*.33,-.06,1.15),(s*.14,-.22,1.02)],.045,acier,rs=[1,.85]);boule(s*.08,-.24,1.0,.06,acier,n=14,ech=(1.1,1,.8))
            tour([(.2,0),(.24,.02),(.21,.2),(.17,.3)],0,0,.9,acier,n=28,ech=(1,.72,1))                         # tassettes
            boule(0,0,1.32,.24,acier,n=32,ech=(1,.74,1.12));tour([(.1,0),(.13,.03),(.1,.1),(.09,.12)],0,0,1.53,acier,n=24)
            tour([(0,0),(.095,0),(.115,.07),(.12,.17),(.1,.25),(.05,.3),(0,.31)],0,0,1.63,acier,n=28)               # heaume
            box(0,-.105,1.79,.16,.02,.016,noir,bev=0);box(0,-.115,1.7,.012,.02,.1,noir,bev=0)
            tube([(0,.02,1.93),(0,.12,2.05),(0,.24,1.98),(0,.3,1.82)],.03,mat('plumet','#6a1216',ru=.9,sheen=.5),rs=[.6,1.2,1.1,.5])
            box(0,-.25,.12,.045,.012,.86,acier,bev=.004);box(0,-.25,.98,.3,.03,.03,laiton,bev=.008);cyl(0,-.25,1.0,.016,.13,cuir,n=10);boule(0,-.25,1.15,.028,laiton,n=12)
    # ---- le buste ----
    with cachette('buste','Le buste',(-1.42,2.2,1.5)):
        with at(-1.42,2.3):
            tour([(.2,0),(.2,.06),(.15,.1),(.13,.14),(.125,1.0),(.15,1.04),(.19,1.08),(.19,1.14),(0,1.14)],0,0,0,marbre('marbN','#101012','#34322f',ech=4),n=36)
            tour([(.07,0),(.1,.02),(.11,.06),(.06,.1)],0,0,1.14,marbB,n=24)
            boule(0,0,1.36,.2,marbB,n=28,ech=(1.05,.62,.72));tour([(.055,0),(.05,.12)],0,0,1.44,marbB,n=18)
            boule(0,-.005,1.66,.1,marbB,n=28,ech=(.9,1,1.18));boule(0,.02,1.71,.105,marbB,n=24,ech=(.95,1,.9));boule(0,-.098,1.65,.018,marbB,n=10,ech=(.8,1,1.6))
            for s in(-1,1):boule(s*.036,-.085,1.69,.013,mat('orbite','#6b675e',ru=.6),n=8,ech=(1.2,.5,.7));boule(s*.092,0,1.65,.02,marbB,n=8,ech=(.5,1,1.4))
    # ---- le hibou, sur son perchoir ----
    with cachette('hibou','Le hibou',(.95,2.35,2.18)):
        with at(.95,2.45):
            plume=mat('plumeH','#4a3a2a',ru=.9,sheen=.4,bump=.5,bs=120,var=.3);clair=mat('clairH','#a89674',ru=.9,bump=.3,bs=140)
            cyl(0,0,0,.2,.04,noyer,n=32);tube([(0,0,.04),(0,0,1.95)],.022,noyer);tube([(-.2,0,1.95),(.2,0,1.95)],.02,noyer);boule(0,0,1.95,.035,laiton,n=12)
            boule(0,0,2.14,.115,plume,n=24,ech=(1,.9,1.45));boule(0,-.04,2.12,.085,clair,n=20,ech=(.95,.7,1.4));boule(0,-.01,2.33,.098,plume,n=24,ech=(1.08,.95,.9))
            for s in(-1,1):
                cyl(s*.042,-.085,2.345,.036,.012,clair,rot=(90,0,0),n=20,bev=.003);boule(s*.042,-.094,2.345,.019,mat('oeilH','#d8a018',ru=.1,coat=1),n=12);boule(s*.042,-.108,2.345,.009,noir,n=8)
                tour([(.025,0),(0,.07)],s*.07,0,2.39,plume,n=8,rot=(0,s*18,0));boule(s*.105,.01,2.13,.05,plume,n=14,ech=(.5,.9,2.2),rot=(0,s*-8,0))
                for k in(-1,1):tube([(s*.04+k*.012,-.03,1.99),(s*.04+k*.014,-.06,1.975)],.006,mat('patte','#3a3020',ru=.6))
            tour([(.012,0),(0,.03)],0,-.1,2.325,mat('bec','#2a2418',ru=.4),n=8,rot=(150,0,0))
    # ---- le globe ----
    with cachette('globe','Le globe',(-.35,.9,.9)):
        with at(-.35,.9,20):
            def fg(N,L,b,co):
                i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(carte_globe(TMP+'/globe.png'));i.projection='SPHERE';L.new(co.outputs['Object'],i.inputs['Vector']);L.new(i.outputs[0],b.inputs['Base Color'])
            for k in range(3):
                a=k*2*PI/3+.3;c,s2=math.cos(a),math.sin(a);tube([(.36*c,.36*s2,0),(.3*c,.3*s2,.3),(.36*c,.36*s2,.82)],.022,acajou);tube([(.3*c,.3*s2,.3),(0,0,.34)],.016,acajou)
            tore(0,0,.84,.37,.028,acajou,ech=(1,1,.8));tore(0,0,.88,.345,.012,laiton,rot=(0,90,0));cyl(0,0,.3,.06,.08,acajou,n=16)
            o=boule(0,0,.88,.32,mat('globe','#8a7a50',ru=.35,coat=.4,tex=fg),n=48,rot=(0,23,0))
            for z in(.535,1.225):cyl(0,0,z-.01,.012,.03,laiton,n=10)
    # ---- le bureau ----
    with cachette('bureau','Le bureau',(1.35,1.0,.95)):
        with at(1.38,1.32,-4):
            box(0,0,.74,1.62,.82,.045,acajou,bev=.012);box(0,0,.785,1.3,.56,.004,cuirV,bev=0)
            for s in(-1,1):
                box(s*.56,0,.08,.44,.72,.66,acajou,bev=.01);box(s*.56,0,0,.46,.74,.08,acajou,bev=.01)
                for k in range(3):box(s*.56,-.365,.12+k*.205,.36,.012,.17,acajouV,bev=.008)
            box(0,-.3,.36,.7,.02,.38,acajouV,bev=.008)
            # le fauteuil de cuir, derrière
            box(0,.72,.42,.6,.56,.1,cuir,bev=.04);box(0,.98,.5,.62,.1,.86,cuir,bev=.04,rot=(-6,0,0))
            for sx in(-1,1):
                box(sx*.3,.74,.5,.07,.5,.22,cuir,bev=.03)
                for sy in(.5,.96):cyl(sx*.26,sy,0,.025,.42,noyer,n=10)
            for k in range(4):
                for j in range(3):boule(-.2+k*.133,.925-j*.03,.75+j*.24,.012,laiton,n=6)
            # la lampe de banquier
            cyl(.52,.12,.785,.085,.02,laiton,n=28);tube([(.52,.12,.8),(.52,.12,1.06),(.52,.04,1.13)],.011,laiton)
            o=cyl(.52,.02,1.105,.055,.3,mat('opaline','#0f5a34',ru=.15,coat=1,em=.0),rot=(0,90,0),n=24,bev=.02);o.matrix_world=PILE[-1]@Matrix.Translation((.37,.02,1.13))@Matrix.Rotation(PI/2,4,'Y')
            gr(lampe(.52,.0,1.06,22,'#ffffff',r=.03),'feu');gr(box(.52,.02,1.085,.2,.04,.006,mat('ampoule','#ffffff',em=6),bev=0),'feu')
            # le grand livre ouvert, l'encrier, la plume, le sablier, des livres
            for s in(-1,1):box(-.12+s*.125,-.1,.79,.24,.34,.03,mat('pages','#d9cfb4',ru=.8),bev=.012,rot=(0,s*-5,0))
            box(-.12,-.1,.787,.52,.36,.012,cuir,bev=.004)
            tour([(0,0),(.04,0),(.045,.03),(.03,.05),(.02,.06),(0,.06)],.22,-.2,.79,mat('encre','#0a0a14',ru=.1,coat=1),n=16)
            grille(2,8,lambda u,v:(.22+.01*u+.16*v,-.2-.02*u*math.sin(v*PI)*3+.02*v,.84+.22*v+.012*math.sin(v*PI)),mat('plume_o','#d8d2c4',ru=.8),ep=.002)
            for k in range(3):box(-.6+k*.006,.14,.79+k*.045,.26,.19,.043,LIV[k*3],bev=.005,rot=(0,0,Rg.uniform(-9,9)))
            for z in(.79,.93):cyl(-.6,-.18,z,.04,.012,laiton,n=16)
            tour([(.032,0),(.004,.065),(.032,.13)],-.6,-.18,.8,cristal,n=16)
            bougie(.15,.22,.79,h=.12)
    # ---- la longue-vue ----
    with cachette('longuevue','La longue-vue',(2.42,1.9,1.3)):
        with at(2.45,1.95,0):
            for k in range(3):a=k*2*PI/3+.5;tube([(0,0,1.16),(.42*math.cos(a),.42*math.sin(a),0)],.02,noyer)
            cyl(0,0,1.14,.045,.07,laiton,n=16)
            with at(0,0,-58,z=1.25):
                for(x0,x1,r) in((-.52,-.1,.062),(-.1,.32,.05),(.32,.6,.04)):
                    o=cyl(0,0,0,r,x1-x0,laiton,n=28);o.matrix_world=PILE[-1]@Matrix.Rotation(math.radians(-24),4,'Y')@Matrix.Translation((x0,0,0))@Matrix.Rotation(PI/2,4,'Y')
                for x in(-.52,-.1,.32):
                    o=cyl(0,0,0,.068 if x<-.2 else .056 if x<.2 else .046,.03,dore,n=28);o.matrix_world=PILE[-1]@Matrix.Rotation(math.radians(-24),4,'Y')@Matrix.Translation((x,0,0))@Matrix.Rotation(PI/2,4,'Y')
    # des piles de livres par terre, tout à gauche et à droite
    for (x,y,n) in((-3.6,1.6,7),(-3.25,1.2,4),(3.5,.9,6)):
        z=0
        for k in range(n):t=Rg.uniform(.035,.06);box(x+Rg.uniform(-.02,.02),y,z,.27,.2,t,Rg.choice(LIV),bev=0,rot=(0,0,Rg.uniform(-20,20)));z+=t
    return dict(cam=(0,-6,1.7),lens=35,shift=-.092)

# =====================================================================================================================
#                                                       LA CHAMBRE
# =====================================================================================================================
def chambre():
    papier=raye('papierC','#2b2030','#3a2b40',.09);boiserie=bois('boiserieC','#2a1a14','#402a1e',ru=.45,coat=.3,ech=.9,axe=1)
    vel_p=velours('vel_p','#3a1530');drap=mat('drap','#b9b2a4',ru=.85,sheen=.2,bump=.15,bs=140);edredon=mat('edredon','#4a1220',ru=.8,sheen=.3,bump=.5,bs=9)
    miroir=mat('miroir','#ffffff',ru=.02,me=1);creme=mat('creme','#b8ae9a',ru=.4,coat=.3,var=.12,bs=14);rougeS=mat('rougeS','#7a1418',ru=.5,coat=.3);crin=mat('crin','#1a1410',ru=.9,sheen=.4)
    parquet();coque(papier);mur_fond(papier,[(-1.45,-.25,1.0,3.2),(3.55,4.75,.95,3.2)],boiserie)
    fenetre(-.85,1.0,3.2,1.2,boiserie,vel_p);fenetre(4.15,.95,3.2,1.2,boiserie,vel_p)
    lune((.33,-.8,-.5));veilleuse();fantomes()
    tapis(0,.05,4.3,2.9,'chambre','#1f3a2e','#2a1420','#a8884a','#cdbf98',seed=8)
    cadre(2.6,2.05,.4,.52,toile('por3',peint_portrait(TMP+'/por3.png',9,True)),ep=.045);cadre(-3.9,2.0,.6,.44,toile('pay2',peint_paysage(TMP+'/pay2.png',7)),ep=.05)
    # ---- l'armoire ----
    with cachette('armoire','L’armoire',(-2.3,2.3,1.25)):
        with at(-2.32,2.66):
            for sx in(-1,1):
                for sy in(-1,1):boule(sx*.6,sy*.24,.06,.06,noyer,n=14,ech=(1,1,1))
            box(0,0,.1,1.36,.62,.3,noyerV,bev=.012);box(0,-.315,.15,1.2,.012,.2,noyer,bev=.01)
            for s in(-1,1):boule(s*.3,-.335,.25,.018,laiton,n=10)
            box(0,0,.4,1.36,.62,1.8,noyerV,bev=.012);box(0,-.3,.44,1.24,.03,1.72,suie,bev=0)
            box(0,0,2.2,1.46,.7,.07,noyer,bev=.02);box(0,0,2.27,1.38,.64,.05,noyer,bev=.02)
            tour([(.6,0),(.6,.03),(.3,.12),(0,.14)],0,-.26,2.32,noyer,n=40,ech=(1,.12,1))
            def porte(sens,ang):
                with at(sens*.63,-.315,ang):
                    box(-sens*.31,-.016,.44,.6,.03,1.72,noyerV,bev=.008)
                    for z,h in((.52,.62),(1.22,.86)):box(-sens*.31,-.036,z,.44,.014,h,noyer,bev=.012)
                    tour([(0,0),(.016,0),(.02,.03),(0,.03)],-sens*.56,-.05,1.2,laiton,n=10,rot=(90,0,0));tube([(-sens*.56,-.06,1.16),(-sens*.56,-.075,1.1),(-sens*.56,-.06,1.04)],.005,laiton)
            porte(1,0);porte(-1,-17)
    # ---- le miroir (une psyché) ----
    with cachette('miroir','Le miroir',(-.98,1.85,1.2)):
        with at(-.98,1.9,6):
            for s in(-1,1):
                tour([(.03,0),(.04,.05),(.022,.2),(.035,.5),(.024,.9),(.035,1.3),(.02,1.52),(.035,1.56),(0,1.6)],s*.43,0,.04,acajou,n=16)
                box(s*.43,0,0,.07,.62,.05,acajou,bev=.02);boule(s*.43,0,1.66,.03,laiton,n=10)
            box(0,0,.16,.86,.04,.05,acajou,bev=.012)
            tour([(0,0),(.36,0),(.36,.012),(0,.012)],0,-.01,1.14,miroir,n=64,rot=(84,0,0),ech=(1,1.62,1))
            tore(0,-.012,1.14,.375,.034,acajou,rot=(84,0,0),ech=(1,1.59,1),n=64);tore(0,-.03,1.14,.345,.008,dore,rot=(84,0,0),ech=(1,1.66,1),n=64)
            for s in(-1,1):cyl(s*.4,0,1.14,.02,.05,laiton,rot=(0,s*90,0),n=10)
    # ---- le lit à baldaquin ----
    LX=1.22;HT=2.86;PD=.82
    with cachette('lit','Le lit',(LX,1.5,.75)):
        with at(LX,0):
            for sx in(-1,1):
                for y in(HT,PD):tour([(.06,0),(.06,.3),(.04,.34),(.055,.5),(.035,.8),(.05,1.2),(.032,1.7),(.045,2.16),(.06,2.2),(.06,2.26),(0,2.26)],sx*.82,y,0,acajou,n=18)
                box(sx*.82,(HT+PD)/2,.36,.05,HT-PD,.16,acajou,bev=.012);box(sx*.82,(HT+PD)/2,2.2,.05,HT-PD,.07,acajou,bev=.012)
            for y in(HT,PD):box(0,y,2.2,1.64,.05,.07,acajou,bev=.012)
            box(0,HT+.01,.3,1.64,.05,1.25,acajouV,bev=.012);box(0,HT-.02,.62,1.3,.02,.76,acajou,bev=.014)
            tour([(.82,0),(.82,.04),(.4,.2),(0,.24)],0,HT,1.55,acajou,n=40,ech=(1,.04,1))
            box(0,PD-.01,.3,1.64,.05,.5,acajouV,bev=.012);box(0,PD-.04,.36,1.3,.02,.36,acajou,bev=.014)
            box(0,(HT+PD)/2,.36,1.58,HT-PD-.06,.26,drap,bev=.06)
            coussin(0,(HT+PD)/2-.22,.56,1.62,HT-PD-.5,.17,edredon,e=.45);box(0,(HT+PD)/2-.28,.5,1.7,HT-PD-.62,.16,edredon,bev=.05)
            for s in(-1,1):coussin(s*.38,HT-.3,.6,.64,.4,.17,drap,rot=(-18,0,s*4),e=.45)
            # le ciel de lit et ses pentes
            box(0,(HT+PD)/2,2.27,1.7,HT-PD+.06,.02,vel_p,bev=0)
            def pente(p0,p1):
                dx,dy=p1[0]-p0[0],p1[1]-p0[1];L=math.hypot(dx,dy);n=max(8,int(L/.045))
                def f(u,v):
                    w=.016*math.sin(u*L/.11*2*PI);return(p0[0]+dx*u-dy/L*w,p0[1]+dy*u+dx/L*w,2.27-v*(.26+.05*abs(math.sin(u*L/.42*PI))))
                grille(n,3,f,vel_p,ep=.008)
            pente((-.85,PD-.03),(.85,PD-.03));pente((-.85,PD-.03),(-.85,HT));pente((.85,PD-.03),(.85,HT))
            for s in(-1,1):
                def f(u,v,s=s):
                    k=.35+.65*abs(v-.42)**1.3*1.6;return(s*(.86-.02*math.sin(u*7*PI))-s*0,HT-.06-u*.34*min(1,k)-.0,.2+v*2.0)
                grille(30,12,f,vel_p,ep=.01)
                tore(s*.86,HT-.12,1.05,.06,.012,dore,rot=(0,0,0),ech=(.5,1.6,1))
    # la table de chevet, sa bougie
    with at(.02,2.72):
        box(0,0,0,.42,.36,.6,noyerV,bev=.012);box(0,0,.6,.48,.42,.03,noyer,bev=.012);box(0,-.185,.36,.34,.012,.18,noyer,bev=.008);boule(0,-.2,.45,.016,laiton,n=10)
        bougie(-.08,-.02,.63,h=.15,force=26);box(.1,.0,.63,.16,.12,.03,mat('lvC','#1d2a3a',ru=.6),bev=.005,rot=(0,0,18))
    # ---- la cage à oiseaux ----
    with cachette('cage','La cage',(2.5,2.15,1.36)):
        with at(2.5,2.25):
            cyl(0,.3,0,.2,.03,fer,n=28);tube([(0,.3,.03),(0,.3,1.9),(0,.22,2.04),(0,.05,2.06),(0,0,1.95)],.015,fer)
            tore(0,0,1.92,.024,.006,laitonV,rot=(90,0,0));cyl(0,0,.98,.25,.04,laitonV,n=36)
            for k in range(20):
                a=k/20*2*PI;c,s2=math.cos(a),math.sin(a);tube([(.235*c,.235*s2,1.02),(.235*c,.235*s2,1.5),(.2*c,.2*s2,1.68),(.09*c,.09*s2,1.82),(0,0,1.86)],.0045,laitonV)
            for z in(1.2,1.5):tore(0,0,z,.235,.006,laitonV)
            boule(0,0,1.88,.022,laitonV,n=10);tube([(-.2,0,1.2),(.2,0,1.2)],.007,noyer)
            tube([(-.06,0,1.8),(-.06,0,1.42)],.0025,laitonV);tube([(.06,0,1.8),(.06,0,1.42)],.0025,laitonV);tube([(-.075,0,1.42),(.075,0,1.42)],.006,noyer)
    # ---- le cheval à bascule ----
    with cachette('cheval','Le cheval à bascule',(.08,.35,.72)):
        with at(.08,.35,-158):
            for s in(-1,1):
                tube([(1.15*math.sin(t),s*.19,1.15*(1-math.cos(t))+.025) for t in(-.62,-.4,-.2,0,.2,.4,.62)],.026,rougeS)
                for sx,x1 in((-1,-.24),(1,.26)):tube([(sx*.38,s*.19,.11),(x1,s*.1,.56)],.032,creme,rs=[.8,1.2])
            for x in(-.45,.45):box(x,0,.1,.05,.4,.025,rougeS,bev=.008)
            boule(0,0,.66,.17,creme,n=28,ech=(2.15,.92,1));tube([(.26,0,.7),(.4,0,.9),(.47,0,1.02)],.085,creme,rs=[1.25,1,.8])
            boule(.56,0,1.0,.075,creme,n=20,ech=(1.95,.82,1),rot=(0,38,0))
            for s in(-1,1):tour([(.022,0),(0,.06)],.46,s*.04,1.085,creme,n=8,rot=(0,-12,0));boule(.56,s*.058,1.03,.012,noir,n=8)
            tube([(.3,0,.86),(.38,0,1.0),(.45,0,1.1)],.024,crin,rs=[1.6,1.3,.8]);tube([(-.36,0,.72),(-.5,0,.66),(-.56,0,.42)],.03,crin,rs=[.8,1.2,.5])
            coussin(-.02,0,.79,.24,.27,.05,rougeS,e=.45);tube([(.5,-.12,.99),(.5,.12,.99)],.012,noyer);tube([(.63,-.065,.94),(.63,0,.925),(.63,.065,.94)],.006,rougeS)
    # ---- le berceau ----
    with cachette('berceau','Le berceau',(-1.78,.55,.6)):
        blanc=mat('blancB','#a9a290',ru=.5,coat=.2,var=.14,bs=20);dentelle=mat('dentelle','#c9c2b2',ru=.9,sheen=.4)
        with at(-1.78,.55,-9):
            for x in(-.4,.4):
                tube([(x,.52*math.sin(t),.52*(1-math.cos(t))+.024) for t in(-.8,-.55,-.28,0,.28,.55,.8)],.024,blanc)
                for s in(-1,1):tube([(x,s*.2,.06),(x,s*.25,.34)],.022,blanc)
            box(0,0,.3,1.0,.5,.04,blanc,bev=.012)
            for s in(-1,1):box(0,s*.25,.32,1.0,.022,.3,blanc,bev=.008);box(0,s*.262,.4,.8,.006,.14,dentelle,bev=.004)
            box(.5,0,.32,.022,.52,.3,blanc,bev=.008);box(-.5,0,.32,.022,.52,.34,blanc,bev=.008)
            grille(16,7,lambda u,v:(-.5+.4*v,-.26*math.cos(PI*u),.62+.3*math.sin(PI*u)*(1-.08*v)),blanc,ep=.016)
            grille(18,6,lambda u,v:(-.1-.02*v,-.27*math.cos(PI*u)*(1+.05*v),.6+(.31*math.sin(PI*u))*(1-.5*v)-.03*v+.012*math.sin(u*40)),dentelle,ep=.004)
            coussin(.12,0,.35,.7,.44,.12,drap,e=.45);coussin(-.3,0,.44,.2,.3,.08,drap,e=.48)
            grille(16,8,lambda u,v:(.05+.42*u,.21+.07*math.sin(v*PI*.5),.63-.34*v*v+.012*math.sin(u*9)),mat('lange','#7a4a5a',ru=.9,sheen=.3),ep=.006)
    # une commode, tout à gauche, avec une lampe à pétrole éteinte
    with at(-3.95,2.68):
        box(0,0,0,1.0,.5,.86,noyerV,bev=.012);box(0,0,.86,1.06,.56,.035,noyer,bev=.012)
        for k in range(3):
            box(0,-.255,.08+k*.26,.9,.012,.22,noyer,bev=.01)
            for s in(-1,1):boule(s*.26,-.275,.19+k*.26,.016,laiton,n=10)
        tour([(.06,0),(.065,.02),(.03,.05),(.05,.1),(.06,.16),(.025,.2),(.02,.22)],.22,0,.895,laiton,n=20);tour([(.022,0),(.05,.06),(.045,.14),(.025,.24)],.22,0,1.115,cristal,n=16)
    return dict(cam=(0,-6,1.7),lens=35,shift=-.092)

# =====================================================================================================================
#                                    LA CAVE : vue de dessus, pour l'image projetée au sol
# =====================================================================================================================
def cave():
    """On regarde la cave par le plafond : le sol dallé au milieu de l'image, les quatre murs qui montent vers nous autour.
    La lune entre par le soupirail du mur du haut ; le feu, c'est la braise sous le chaudron, la lanterne et deux bougies.
    L'image est en 16/9, comme celle d'un vidéoprojecteur. Le jeu écrit en haut de l'image et rappelle le titre en bas, à l'envers :
    les six cachettes tiennent donc entre 21 % et 88 % de la hauteur, sur deux rangs serrés, et les murs du haut et du bas passent sous les textes.
    Le dedans de la cave va de -IX à +IX et de YB à YH ; les murs, épais de 50 cm, sont posés autour."""
    IX,YH,YB,HM,EP=2.85,1.25,-1.6,2.6,.48
    hx,y1,y0=IX+EP,YH+EP,YB-EP
    dalles=[mat('dalle'+str(i),c,ru=.86,var=.2,bs=9,bump=.4) for i,c in enumerate(['#5c574e','#4d4a44','#665f54','#544d44','#48453f'])]
    blocs=[mat('bloc'+str(i),c,ru=.92,var=.22,bs=6,bump=.6) for i,c in enumerate(['#4a463f','#3f3c37','#544e45','#38352f'])]
    terre=mat('terre','#14110e',ru=1);plan(0,(y0+y1)/2,-.012,2*hx+2,y1-y0+2,terre)
    nx,ny=12,8;dx,dy=2*hx/nx,(y1-y0)/ny
    for j in range(ny):
        for i in range(-1,nx+1):
            x=-hx+dx*(i+.5)+(dx/2 if j%2 else 0);box(x+Rg.uniform(-.01,.01),y0+dy*(j+.5),-.07+Rg.uniform(0,.014),dx-.02,dy-.02,.07,Rg.choice(dalles),bev=.014,rot=(Rg.uniform(-.5,.5),Rg.uniform(-.5,.5),Rg.uniform(-.8,.8)))
    SX=-.92   # le soupirail et ses barreaux : sa tache de lune tombe sur les dalles, entre la caisse de bouteilles et le puits
    def mur(x0,y0,x1,y1,trou=None):
        """un mur de gros blocs, de (x0,y0) à (x1,y1), épais vers sa droite (donc vers le dedans, les murs étant donnés dans le sens des aiguilles d'une montre) ;
        trou=(a,b,z0,z1) : ouverture entre a et b le long du mur"""
        Lm=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/Lm,(y1-y0)/Lm;nxm,nym=uy,-ux;ang=math.degrees(math.atan2(uy,ux));hc=.44;n=round(Lm/.72)
        for c in range(int(HM/hc)+1):
            z=c*hc;dec=.36 if c%2 else 0;k=-1
            while k<=n:
                a=k*Lm/n+dec;b=a+Lm/n;k+=1;a=max(a,-.3);b=min(b,Lm+.3)
                if b-a<.05:continue
                if trou and z+hc>trou[2] and z<trou[3] and b>trou[0] and a<trou[1]:
                    if a<trou[0]-.05:b=trou[0]
                    elif b>trou[1]+.05:a=trou[1]
                    else:continue
                m=(a+b)/2;e=.5+Rg.uniform(-.035,.035)
                box(x0+ux*m+nxm*(e/2-.02),y0+uy*m+nym*(e/2-.02),z,b-a-.014,e,hc-.014,Rg.choice(blocs),bev=.022,rot=(0,0,ang))
    mur(-hx,y1,hx,y1,trou=(hx+SX-.5,hx+SX+.5,1.33,2.19));mur(hx,y1,hx,y0);mur(hx,y0,-hx,y0);mur(-hx,y0,-hx,y1)
    for i in range(4):cyl(SX-.36+i*.24,y1-EP/2,1.3,.02,.92,fer,n=10,bev=0)
    # le plafond : la caméra regarde à travers, mais il arrête la lune, qui n'entre que par le soupirail (il s'arrête donc au ras du mur du haut)
    o=plan(0,(y0-3+y1+.03)/2,HM+.08,2*hx+3,y1+.03-(y0-3),mat('plafond','#2a2622',ru=1));o.visible_camera=False
    gr(lampe(0,0,9,5.2,'#ffffff',type='SUN',taille=.8,cible=(-.05,-10.8,0)),'lune')
    gr(lampe(0,0,HM-.15,34,'#ffffff',type='AREA',taille=4.5,cible=(0,0,0)),'lune')
    for i,g in enumerate(('g0','g1','g2')):gr(lampe((i-1)*2.0,-.15,1.05,170,'#ffffff',r=.3),g)
    chB=bois('chB','#4a3520','#6b4e2e',ru=.55,coat=.1,ech=1.2,axe=2);vieux=bois('vieux','#3a2c1c','#5a442c',ru=.7,coat=0,ech=1.6);vieuxV=bois('vieuxV','#3a2c1c','#5a442c',ru=.7,coat=0,ech=1.6,axe=1)
    rouille=mat('rouille','#3a2a20',ru=.6,me=.8,var=.4,bs=25);fonte=mat('fonte','#0e0e10',ru=.55,me=.6,bump=.2,bs=40)
    corde=mat('corde','#a08a5a',ru=.9,bump=.5,bs=120)
    # ---------- 1. le tonneau, couché sur ses cales ----------
    X,Y=-1.95,.68
    with cachette('tonneau','Le tonneau',(X,Y,1.0)):
        tour([(0,-.56),(.33,-.56),(.36,-.54),(.415,-.3),(.44,0),(.415,.3),(.36,.54),(.33,.56),(0,.56)],X,Y,.52,chB,n=40,rot=(0,90,0))
        for h,R in((-.47,.378),(-.24,.428),(.24,.428),(.47,.378)):tore(X+h,Y,.52,R,.016,rouille,rot=(0,90,0),n=40,k=8)
        for sx in(-.3,.3):
            for sy in(-1,1):box(X+sx,Y+sy*.3,0,.14,.2,.16,vieux,bev=.02,rot=(sy*28,0,0))
        cyl(X,Y,.95,.035,.05,vieux,n=14);cyl(X-.6,Y,.34,.022,.1,laiton,n=12,rot=(0,-90,0));cyl(X-.68,Y,.3,.012,.08,laiton,n=10)
    # ---------- 2. le coffre, ouvert sur son or ----------
    X,Y=1.95,.42
    with cachette('coffre','Le coffre',(X,Y,.6)):
        rubis=mat('rubis','#b01020',ru=.08,coat=1);emeraude=mat('emeraude','#0f8a3a',ru=.08,coat=1);perle=mat('perle','#e8e2d4',ru=.25,coat=.6)
        with at(X,Y,-10):
            box(0,0,0,1.0,.62,.05,vieux,bev=.006)
            for sy in(-1,1):box(0,sy*.295,0,1.0,.035,.4,vieux,bev=.006)
            for sx in(-1,1):box(sx*.483,0,0,.035,.62,.4,vieuxV,bev=.006)
            for sx in(-.4,0,.4):
                for sy in(-1,1):box(sx,sy*.315,0,.07,.012,.4,rouille,bev=.003)
            box(0,-.325,.24,.13,.03,.14,laiton,bev=.01)
            # le couvercle, ouvert, renversé vers l'arrière : on voit son dedans
            box(0,.31+.2,.36,1.0,.06,.46,vieux,bev=.01,rot=(-24,0,0))
            for sx in(-.4,0,.4):box(sx,.31+.185,.375,.07,.07,.46,rouille,bev=.003,rot=(-24,0,0))
            boule(0,0,.2,.4,dore,ech=(1.12,.64,.42),n=32)
            for k in range(90):
                a=Rg.uniform(0,2*PI);r=math.sqrt(Rg.uniform(0,1))*.4;px,py=r*math.cos(a)*1.08,r*math.sin(a)*.6;cyl(px,py,.2+.165*math.sqrt(max(0,1-(r/.42)**2))+Rg.uniform(0,.012),.032,.007,dore,n=14,bev=.002,rot=(Rg.uniform(-30,30),Rg.uniform(-30,30),0))
            for k,(px,py) in enumerate(((.2,.08),(-.24,-.06),(.02,-.14),(-.08,.13),(.33,-.1))):boule(px,py,.37-.1*abs(px),.035,(rubis,emeraude)[k%2],ech=(1,1,.7),n=10)
            for k in range(16):
                a=k*2*PI/16;boule(-.2+.13*math.cos(a),.02+.09*math.sin(a),.345,.014,perle,n=8)
            for k in range(7):cyl(.62+Rg.uniform(-.12,.12),-.42+Rg.uniform(-.1,.1),0+k*.001,.032,.007,dore,n=14,bev=.002)
    # ---------- 3. le chaudron, sur sa braise ----------
    X,Y=.1,.7
    with cachette('chaudron','Le chaudron',(X,Y,.95)):
        tour([(0,.05),(.26,.07),(.4,.2),(.45,.36),(.42,.5),(.455,.55),(.43,.58),(.39,.52),(.41,.36),(.37,.22),(.24,.12),(0,.1)],X,Y,.26,fonte,n=44)
        soupe=mat('soupe','#4f8a1c',ru=.12,bump=.5,bs=14,sss=.3);cyl(X,Y,.26+.44,.4,.03,soupe,n=40,bev=.004)
        for bx,by,br in((.12,.1,.05),(-.16,.05,.035),(.02,-.2,.045),(-.08,.22,.03),(.24,-.08,.028)):boule(X+bx,Y+by,.26+.465,br,soupe,ech=(1,1,.6))
        for k in range(3):
            a=k*2*PI/3+.5;tube([(X+.5*math.cos(a),Y+.5*math.sin(a),0),(X+.36*math.cos(a),Y+.36*math.sin(a),.4),(X+.3*math.cos(a),Y+.3*math.sin(a),.56)],.018,fonte)
        tube([(X+.1,Y-.1,.72),(X+.3,Y-.34,.86),(X+.52,Y-.6,.98)],.012,vieux);boule(X+.1,Y-.1,.72,.05,fonte,ech=(1,1,.5))
        for k in range(22):
            a=Rg.uniform(0,2*PI);r=Rg.uniform(0,.26);gr(boule(X+r*math.cos(a),Y+r*math.sin(a),.03,Rg.uniform(.02,.04),braise,ech=(1,1,.5),n=10),'feu')
        for k in range(4):
            a=k*PI/2+.3;cyl(X+.3*math.cos(a),Y+.3*math.sin(a),.02,.04,.42,suie,n=10,rot=(0,90,math.degrees(a)+90))
        gr(lampe(X,Y,.16,34,'#ffffff',r=.12),'feu')
    # ---------- 4. la caisse de bouteilles ----------
    X,Y=-1.95,-.95
    with cachette('bouteilles','Les bouteilles',(X,Y,.55)):
        verre=mat('verreB','#0d2c16',ru=.07,coat=1,me=.2);liege=mat('liege','#a8885a',ru=.9)
        with at(X,Y,8):
            box(0,0,0,.86,.62,.03,vieux,bev=.004)
            for sy in(-1,1):box(0,sy*.3,0,.86,.025,.3,vieux,bev=.004)
            for sx in(-1,1):box(sx*.42,0,0,.025,.62,.3,vieuxV,bev=.004)
            for i in range(4):
                for j in range(3):
                    if (i,j)==(2,1):continue
                    bx,by=-.3+i*.2,-.19+j*.19;cyl(bx,by,.03,.075,.25,verre,n=20,bev=.02);cyl(bx,by,.27,.075,.07,verre,r2=.026,n=20,bev=.002);cyl(bx,by,.34,.026,.09,verre,n=14,bev=.003);cyl(bx,by,.43,.02,.025,liege,n=10,bev=.003)
            cyl(.62,-.2,.076,.075,.25,verre,n=20,bev=.02,rot=(0,90,70));
    # ---------- 5. le puits ----------
    X,Y=.05,-.86
    with cachette('puits','Le puits',(X,Y,.7)):
        for k in range(12):
            a=k*2*PI/12;box(X+.5*math.cos(a),Y+.5*math.sin(a),0,.2,.27,.5+Rg.uniform(-.02,.02),Rg.choice(blocs),bev=.03,rot=(0,0,math.degrees(a)))
        cyl(X,Y,.0,.42,.22,mat('eau','#03070a',ru=.03,coat=1),n=40,bev=.002)
        for sx in(-1,1):box(X+sx*.66,Y,0,.09,.09,1.15,vieux,bev=.01)
        cyl(X-.7,Y,1.06,.045,1.4,vieuxV,n=16,rot=(0,90,0))
        for k in range(7):tore(X-.12+k*.04,Y,1.06,.06,.014,corde,rot=(0,90,0),n=20,k=8)
        tube([(X+.14,Y,1.0),(X+.15,Y+.02,.6),(X+.14,Y,.3)],.013,corde);tube([(X+.74,Y,1.06),(X+.84,Y,1.06),(X+.84,Y-.16,1.06),(X+.92,Y-.16,1.06)],.016,rouille)
    # ---------- 6. la brouette de citrouilles ----------
    X,Y=1.95,-.92
    with cachette('brouette','La brouette',(X,Y,.75)):
        orange=mat('citrouille','#d2691a',ru=.5,sss=.15,bump=.15,bs=30);tige=mat('tige','#3c4a1e',ru=.8)
        with at(X,Y,24):
            box(0,0,.3,.9,.56,.03,vieux,bev=.004)
            for sy in(-1,1):box(0,sy*.28,.3,.92,.03,.24,vieux,bev=.004,rot=(sy*-12,0,0))
            box(.45,0,.3,.03,.56,.26,vieuxV,bev=.004,rot=(0,14,0));box(-.45,0,.3,.03,.56,.2,vieuxV,bev=.004)
            cyl(.72,.035,.2,.2,.07,vieuxV,n=28,rot=(90,0,0),bev=.01);tore(.72,0,.2,.2,.018,rouille,rot=(90,0,0),n=28,k=8)
            for sy in(-1,1):
                tube([(.72,sy*.07,.2),(.3,sy*.2,.3),(-.5,sy*.26,.34),(-1.0,sy*.3,.44)],.022,vieux);box(-.3,sy*.22,0,.05,.05,.3,vieux,bev=.006)
            for px,py,pr in((.14,.04,.2),(-.2,-.08,.16),(-.12,.16,.13)):
                for k in range(9):
                    a=k*2*PI/9;boule(px+pr*.3*math.cos(a),py+pr*.3*math.sin(a),.33+pr*.72,pr*.8,orange,ech=(1,1,.86),n=20)
                cyl(px,py,.33+pr*1.38,pr*.1,pr*.3,tige,n=8,bev=.004)
    # ---------- le reste de la cave ----------
    # la lanterne posée par terre, et deux bougies
    X,Y=2.58,-.15;cyl(X,Y,0,.09,.03,fer,n=20);cyl(X,Y,.03,.06,.16,mat('vitre','#e8d9a8',ru=.2,trans=.7),n=20,bev=.004);cyl(X,Y,.19,.08,.05,fer,r2=.02,n=20);tore(X,Y,.28,.04,.006,fer,rot=(90,0,0),n=16,k=6)
    gr(boule(X,Y,.1,.022,flamme,ech=(1,1,1.6),n=12),'feu');gr(lampe(X,Y,.12,16,'#ffffff',r=.03),'feu')
    bougie(-2.6,-.12,0,h=.12,force=7,pied=False);bougie(-.72,-1.4,0,h=.08,force=6,pied=False)
    # le tas de charbon et sa pelle, des planches, un rouleau de corde
    for k in range(46):
        a=Rg.uniform(0,2*PI);r=abs(Rg.gauss(0,.2));boule(1.05+r*math.cos(a),1.0+r*math.sin(a)*.8,max(0,.2-r*.7)+Rg.uniform(0,.03),Rg.uniform(.035,.07),suie,ech=(1,Rg.uniform(.7,1),Rg.uniform(.6,.9)),rot=(Rg.uniform(0,90),0,Rg.uniform(0,180)),n=8)
    tube([(1.3,.27,.03),(1.18,.6,.12),(1.06,.93,.4)],.018,vieux);box(1.32,.18,.0,.2,.24,.02,rouille,bev=.004,rot=(0,0,-20))
    for k,(px,py,pa) in enumerate(((-2.7,-.92,84),(-2.55,-.97,78),(-2.78,-.72,88))):box(px,py,.0+k*.012,.16,1.3,.035,vieuxV,bev=.004,rot=(0,0,pa-90))
    # une toile d'araignée dans le coin du haut, à gauche
    soie=mat('soie','#c9cdd2',ru=.6);cx,cy,cz=-IX+.02,YH-.02,1.7;P=[]
    for k in range(6):
        a=-k*PI/10;e=(cx+1.25*math.cos(a),cy+1.25*math.sin(a),cz+.05*math.sin(k*2.1));P.append(e);tube([(cx,cy,cz),e],.004,soie)
    for r in(.3,.52,.74,.96,1.15):tube([(cx+(p[0]-cx)*r/1.25,cy+(p[1]-cy)*r/1.25,cz+(.02 if i%2 else -.02)) for i,p in enumerate(P)],.003,soie)
    return dict(cam=(0,0,7.2),lens=35)

# =====================================================================================================================
#                                                        LE RENDU
# =====================================================================================================================
info=dict(salon=salon,biblio=biblio,chambre=chambre,cave=cave)[PIECE]()
c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam;c.sensor_width=36;c.lens=info['lens'];c.sensor_fit='HORIZONTAL';c.shift_y=info.get('shift',0)
if SOL:cam.matrix_world=Matrix.Translation(info['cam'])
else:cam.matrix_world=Matrix.Translation(info['cam'])@Matrix.Rotation(PI/2,4,'X')
ciel('#000000',0);S.render.resolution_x=W;S.render.resolution_y=H;S.render.resolution_percentage=100
bpy.context.view_layer.update()
# les cachettes, vues par la caméra : rectangle [x0,y0,x1,y1] et point d'entrée, en parts de l'image
geo={'l':W,'h':H,'o':[]}
for nom,q in CACHETTES.items():
    x,y,l,h=boite_ecran(q['objs'],W,H,0);p=point_ecran(q['pt'],W,H)
    geo['o'].append({'k':nom,'t':q['t'],'r':[round(x/W,4),round(y/H,4),round((x+l)/W,4),round((y+h)/H,4)],'p':[round(p[0]/W,4),round(p[1]/H,4)]})
json.dump(geo,open(f'{SORTIE}/{PIECE}.json','w'),ensure_ascii=False);print(json.dumps(geo,ensure_ascii=False))
q=S.cycles;S.render.engine='CYCLES';q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.max_bounces=10;q.diffuse_bounces=4;q.glossy_bounces=4;q.transmission_bounces=6;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
S.render.use_persistent_data=False
if APERCU:
    q.use_denoising=True;q.denoiser='OPENIMAGEDENOISE';S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=float(os.environ.get('EXPO',1.5))
    S.render.image_settings.file_format='PNG';S.render.filepath=f'{SORTIE}/{PIECE}_apercu.png';bpy.ops.render.render(write_still=True);sys.exit()
q.use_denoising=False;VL.cycles.denoising_store_passes=True;VL.use_pass_object_index=True;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True;S.render.compositor_device='CPU'
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name=PIECE+'_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
si=next(o for o in rl.outputs if 'Index' in o.name and 'Object' in o.name or o.name=='IndexOB');fo.file_output_items.new('RGBA','id');nt.links.new(si,fo.inputs['id'])
S.render.filepath=f'{SORTIE}/{PIECE}_tout.png';bpy.ops.render.render(write_still=True)
