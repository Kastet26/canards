"""La scène de crime : le bureau d'Hector Magot, antiquaire, vu de dessus, de nuit.
   piece.py <largeur> <échantillons> [fichier]   (image 3:2, la pièce fait 7,5 m sur 5 m, l'image couvre 8,6 m)"""
import sys,os;ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ICI);sys.path.insert(1,os.path.join(ICI,'..','..','manoir','outils'))   # kit.py et tapis.py sont ceux de « Meurtre au manoir »
from base import *
from tapis import tapis
R.seed(21);rad=math.radians
LX,LY=3.75,2.5;HM=1.4;EP=.2;HC=16.0;CADRE=8.6
W=int(sys.argv[1]) if len(sys.argv)>1 else 768;SPP=int(sys.argv[2]) if len(sys.argv)>2 else 12;SORTIE=sys.argv[3] if len(sys.argv)>3 else ICI+'/piece.png'
@contextmanager
def at3(x,y,z,rz=0,rx=0,ry=0):
    PILE.append(PILE[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(rad(rz),4,'Z')@Matrix.Rotation(rad(ry),4,'Y')@Matrix.Rotation(rad(rx),4,'X'));yield;PILE.pop()
# ---------- matières propres à la pièce ----------
PAPV=mat('papv','#27433a',.85,bump=.12,bs=60,var=.12);PAPIER=mat('papier','#f1ecdf',.8);CRAIE=mat('craie','#f4f4ee',.9,em=.55)
ACIERN=mat('aciern','#444c55',.36,.45,bump=.05,bs=80);ALU=mat('alu','#aab2ba',.3,.9);MOUSSE=mat('mousse','#16181b',.95,bump=.4,bs=90)
WHISKY=mat('whisky','#b8641c',.05,trans=.85,coat=1);BANQ=mat('banq','#1f8a5a',.2,coat=1,em=1.6);JAUNE=mat('jaune','#f2c200',.55,em=.25);NOIRM=mat('noirm','#0d0d0f',.6)
RIDEAU=mat('rideau','#4a0e1a',.9,sheen=.35,bump=.2,bs=40);EMAIL=mat('email','#e9e6dc',.3,coat=.5);OR=mat('or','#e0aa48',.22,1,em=.05)
BRONZE=mat('bronze','#6a4a26',.32,.9,bump=.15,bs=50,em=.03);PLAFOND=mat('plafond','#d9d2c2',.9);BLEUP=mat('bleup','#2a4f8a',.2,coat=.6)
BILLET=[mat('bil%d'%i,c,.7) for i,c in enumerate(['#7fae86','#c9a36a','#9a86b8'])];CHAT=mat('chat','#c4712a',.85,sheen=.9,bump=.5,bs=140,var=.35);CHATB=mat('chatb','#f1e4cf',.85,sheen=.9)
PROJ=mat('proj','#fff4dc',.3,em=18);VERTB=mat('vertb','#1d4a2c',.08,trans=.9,coat=1);CIGARE=mat('cigare','#5a3418',.8,bump=.3,bs=120);CENDRE=mat('cendre','#4a4744',.95,bump=.6,bs=80);VOILE=mat('voile','#efeadd',.9,trans=.5,sheen=.3);EAUC=mat('eauc','#d5e8ec',.02,trans=.96,coat=1);MARG=marbre('marbg','#8f897c','#5a5650')
# ---------- sol, tapis ----------
if not os.path.exists(ICI+'/t_bureau.png'):
    tapis(ICI+'/t_bureau.png',1800,1340,'#641420','#1c2a4a','#c4964a','#e8d3a8',4);tapis(ICI+'/t_rond.png',1300,1300,'#1f4034','#3a1a1c','#bf9850','#e2d4ac',9)
pavage(0,0,2*LX,2*LY,[P1,P2,P3],'chevron',.72,.12)
tapisr('bureau',.65,-.45,3.1,2.3,3);tapisr('rond',-1.9,-.6,2.1,2.1,0,True)
# ---------- murs ----------
def bande(a,b,y,sens,trous):
    """mur le long de x (sens 0, à l'ordonnée y) ou de y (sens 1, à l'abscisse y) ; trous = [(centre, largeur, 'f' fenêtre fermée, 'o' ouverte, 'p' porte)]"""
    def B(c,l,z,h,m,e=EP,d=0,bev=.004):
        if sens==0:box(c,y+d,z,l,e,h,m,bev)
        else:box(y+d,c,z,e,l,h,m,bev)
    s=a;cote=-1 if y>0 else 1
    for c,l,g in sorted(trous)+[(b+9,0,'')]:
        q=min(c-l/2,b)
        if q>s:
            B((s+q)/2,q-s,0,HM,PAPV);B((s+q)/2,q-s+.02,HM,.05,CHAPE,EP+.04);B((s+q)/2,q-s,0,.72,LAMB,.03,cote*(EP/2+.012),.008);B((s+q)/2,q-s,.72,.05,LAMB,.05,cote*(EP/2+.02),.012);B((s+q)/2,q-s,0,.12,LAMB,.05,cote*(EP/2+.02),.012)
        if l and c<b+5:
            if g in 'fo':
                B(c,l,0,.5,PAPV);B(c,l,.5,.05,MARN,EP+.1);B(c,l,0,.48,LAMB,.03,cote*(EP/2+.012),.008)
                for k in(-.5,.5):B(c+k*l,.06,.55,HM-.55,EMAIL,.09,0,.01)
                if g=='f':
                    v=box(c,y,.55,l,.02,HM-.55,VERRE,0);v.visible_shadow=False
                    for k in(-.17,.17):B(c+k*l,.04,.55,HM-.55,EMAIL,.06,0,.008)
                    B(c,l,.95,.04,EMAIL,.06,0,.008)
                else:
                    for k in(-1,1):
                        with at(c+k*l/2,y+cote*.06,k*cote*-68 if cote<0 else k*68):
                            for dz in(.55,HM-.05):box(-k*l/4,0,dz,l/2,.04,.05,EMAIL,.008)
                            box(-k*l/2+k*.02,0,.55,.04,.04,HM-.55,EMAIL,.008);box(-k*.02,0,.55,.04,.04,HM-.55,EMAIL,.008);v=box(-k*l/4,0,.6,l/2-.06,.012,HM-.7,VERRE,0);v.visible_shadow=False
            else:
                for k in(-1,1):B(c+k*(l/2+.04),.1,0,HM+.04,NOYER,EP+.1,0,.015)
                B(c,l,0,.025,NOYER,EP+.04)
        s=c+l/2
bande(-LX-EP,LX+EP,LY+EP/2,0,[(-1.9,1.3,'f'),(1.1,1.3,'o')])
bande(-LX-EP,LX+EP,-LY-EP/2,0,[(-.6,1.0,'p')])
bande(-LY,LY,-LX-EP/2,1,[]);bande(-LY,LY,LX+EP/2,1,[])
o=plan(0,0,HM+.06,2*LX+2*EP,2*LY+2*EP,PLAFOND);o.visible_camera=False
# porte entrouverte, ruban de police
with at(-1.07,-LY+.02,78):box(.46,0,.02,.92,.05,HM-.04,NOYER,.012);box(.46,-.035,.2,.6,.02,.45,NOYERy,.01);box(.46,-.035,.78,.6,.02,.45,NOYERy,.01);boule(.82,-.06,.75,.035,LAITON)
for dz,inc in((.95,52),(.55,-48)):
    with at3(-.6,-LY-.02,dz,0,inc):
        box(0,0,0,1.12,.004,.1,JAUNE,.001)
        for i in range(9):box(-.5+i*.125,0,.0,.05,.006,.1,NOIRM,0,(0,28,0))
# rideaux : des plis de velours de chaque côté des fenêtres, l'un s'envole par la fenêtre ouverte
def rideau(x0,sens,vole=0):
    n=30;V=[];F=[]
    for i in range(n+1):
        t=i/n;x=x0+sens*t*.5+vole*sens*t*.25;y=LY-.1-.035*math.sin(t*PI*7)
        for k,z in enumerate((.05,HM-.08)):V.append((x+(vole*sens*.1*t if k==0 else 0),y-vole*(t**1.3)*(.8 if k==0 else .15),z))
    for i in range(n):F.append((2*i,2*i+2,2*i+3,2*i+1))
    o=objet('rideau',V,F);q=o.modifiers.new('e','SOLIDIFY');q.thickness=.04 if not vole else .012;pose(o,VOILE if vole else RIDEAU,0,True,1)
rideau(-2.6,-1);rideau(-1.2,1);rideau(.4,-1);rideau(1.8,1);rideau(1.0,-1,1)
with at(0,0):box(-1.9,LY-.11,HM-.05,1.9,.05,.05,LAITON,.02);box(1.1,LY-.11,HM-.05,1.9,.05,.05,LAITON,.02)
# radiateur en fonte sous la fenêtre fermée
for i in range(16):box(-2.4+i*.066,LY-.13,.08,.04,.14,.56,EMAIL,.015)
box(-1.9,LY-.13,.03,1.1,.03,.03,EMAIL,.01)
# ---------- cheminée (mur ouest), coin salon ----------
def cheminee2(x,y,rot):
    with at(x,y,rot):
        box(-.72,0,0,.32,.42,1.2,MARB);box(.72,0,0,.32,.42,1.2,MARB);box(0,0,.95,1.76,.42,.25,MARB);box(0,-.02,1.2,2,.5,.08,MARG,.03);box(0,.15,0,1.1,.1,.95,FONTE);box(0,-.32,0,1.7,.5,.05,MARN)
        for i in range(3):cyl(-.28+i*.05,-.08+i*.07,.1+i*.05,.055,.6,NOYER,rot=(0,90,0),n=14)
        box(0,-.02,.05,.8,.24,.05,BRAISE,.02)
        for i in range(9):tour([(0,0),(.06,.05),(.045,.18),(0,.42*R.uniform(.6,1.1))],-.32+i*.08,R.uniform(-.1,.08),.1,FEU,10)
        for i in range(16):boule(R.uniform(-.45,.45),R.uniform(-.42,-.2),.05,R.uniform(.015,.035),CENDRE,(1,1,.25),n=10)
        box(-.6,-.02,1.28,.12,.12,.2,LAITON);bougeoir(.6,0,1.28);tour([(0,0),(.1,0),(.13,.1),(.06,.24),(.09,.3),(.08,.3),(0,.2)],.1,.02,1.28,BLEUP,24);box(-.2,-.05,1.28,.22,.03,.16,LAITON,.01,(-15,0,8))
        lampe(0,-.4,.4,46,'#ff7a2a',.2)
        # serviteur : pelle et tisonnier
        cyl(.95,-.3,0,.1,.03,FONTE);cyl(.95,-.3,0,.012,.7,FONTE,n=10);cyl(1.0,-.27,.05,.01,.62,LAITON,n=10,rot=(6,0,0));cyl(.9,-.33,.05,.01,.62,LAITON,n=10,rot=(-5,4,0))
cheminee2(-LX+.21,-.6,90)
fauteuil(-2.1,.55,-14,CUIR);fauteuil(-2.05,-1.72,192,CUIR)
with at(-2.3,-.6): # table basse ronde
    tour([(0,0),(.22,0),(.22,.03),(.04,.07),(.04,.4),(.43,.42),(.43,.46),(0,.46)],0,0,0,ACAJ,56)
    tour([(0,0),(.06,0),(.068,.1),(.03,.16),(.024,.23),(.034,.24),(0,.24)],-.12,.14,.46,VERRE,32);cyl(-.12,.14,.465,.056,.07,WHISKY,n=24,bev=.004);boule(-.12,.14,.73,.03,VERRE)
    V1=[(0,0),(.036,0),(.042,.095),(.038,.095),(.033,.012),(0,.012)];tour(V1,.13,.2,.46,VERRE,28);cyl(.13,.2,.473,.031,.025,WHISKY,n=20,bev=.002)
    tour(V1,.02,-.2,.502,VERRE,28,(0,90,40));tour([(0,0),(.11,0),(.1,.003),(0,.004)],.12,-.25,.461,WHISKY,24,ech=(1.3,.7,1))
    tour([(0,0),(.08,0),(.088,.035),(.07,.035),(.06,.012),(0,.012)],.25,-.08,.46,VERRE,32);cyl(.2,-.08,.5,.012,.11,CIGARE,n=12,rot=(0,82,20));boule(.25,-.08,.475,.03,CENDRE,(1,1,.3),n=12)
    box(-.18,-.12,.46,.16,.11,.012,TON[4],.003,(0,0,30))
with at(-3.3,.62): # lampadaire allumé
    cyl(0,0,0,.17,.04,LAITON);cyl(0,0,.03,.018,1.18,LAITON,n=12);tour([(.25,0),(.16,.3)],0,0,1.03,ABAT);lampe(0,0,1.0,34,'#ffc890',.1)
# le chat, roulé en boule sur le fauteuil du bas
with at(-2.05,-1.66,25):
    boule(0,0,.56,.2,CHAT,(1.1,.92,.5));boule(.15,-.1,.6,.085,CHAT,(1,1,.85));boule(.2,-.13,.585,.04,CHATB,(1,1,.8))
    for k in(-1,1):tour([(0,0),(.03,0),(0,.06)],.15+k*.045,-.1-k*.02,.655,CHAT,10,(0,0,0))
    tube([(-.16,.08,.55),(-.22,-.05,.54),(-.14,-.2,.54),(.02,-.21,.54)],.03,CHAT,rs=[1,1,.9,.5])
# ---------- bureau (à droite), fauteuil renversé ----------
with at(1.9,.4,85):
    table(0,0,1.9,.95,.78,ACAJ);box(0,0,.778,1.6,.68,.006,CUIRV,.003);box(.02,-.12,.786,.62,.42,.007,mat('sousmain','#3a1c12',.4,coat=.3,bump=.2,bs=70),.004)
    for i in range(9):box(R.uniform(-.7,.75),R.uniform(-.3,.36),.787+i*.0016,.21,.297,.0015,PAPIER,.0005,(0,0,R.uniform(0,180)))
    cyl(-.7,.3,.78,.08,.02,LAITON);cyl(-.7,.3,.79,.014,.3,LAITON,n=12);coussin(-.7,.27,1.06,.36,.15,.09,BANQ);lampe(-.7,.2,1.0,30,'#ffd9a0',.05)
    tour([(0,0),(.07,0),(.076,.012),(0,.008)],.6,.26,.781,PORC,28);tour([(0,0),(.03,0),(.043,.06),(.039,.06),(.028,.008),(0,.008)],.6,.26,.789,PORC,28);cyl(.6,.26,.82,.035,.004,mat('cafe','#24120a',.1,coat=1),n=20,bev=.001);tube([(.643,.26,.82),(.672,.26,.835),(.645,.26,.848)],.006,PORC)
    tour([(0,0),(.07,0),(.078,.032),(.062,.032),(.052,.012),(0,.012)],-.3,-.3,.781,VERRE,32);cyl(-.34,-.3,.815,.009,.09,CIGARE,n=12,rot=(0,80,-30))
    box(.82,.3,.781,.14,.02,.19,LAITON,.008,(-18,0,-20));box(.82,.292,.80,.11,.006,.15,mat('photo','#b8a890',.5),.002,(-18,0,-20))
    box(.3,.3,.781,.075,.155,.009,NOIRL,.004,(0,0,-25))
    box(-.25,.25,.781,.24,.17,.03,TON[0],.005,(0,0,12));box(-.24,.26,.811,.22,.16,.025,TON[3],.005,(0,0,-8))
    cyl(.28,-.28,.79,.007,.14,NOIRL,n=10,rot=(0,90,35));tube([(.45+.05*math.cos(i/12*2*PI),-.05+.05*math.sin(i/12*2*PI),.79) for i in range(12)],.006,LAITON,True);cyl(.5,-.05,.79,.008,.12,NOYER,n=10,rot=(0,90,0))
    # tiroir ouvert, côté fauteuil
    box(-.45,-.64,.56,.5,.4,.12,ACAJ,.01);box(-.45,-.64,.665,.44,.34,.004,PAPIER,0,(0,0,4));boule(-.45,-.86,.62,.018,LAITON)
with at3(3.0,.3,.26,104,-90):chaise(0,0,0,CUIR)
with at(3.3,1.05): # corbeille
    tour([(0,0),(.12,0),(.15,.32),(.14,.32),(.11,.012),(0,.012)],0,0,0,FONTE,28)
    for i in range(6):boule(R.uniform(-.06,.06),R.uniform(-.06,.06),.1+i*.035,.045,mat('pb','#e8e2d2',.9,bump=1,bs=30),n=10)
    boule(.3,-.2,.04,.045,MATS['pb'],n=10)
for i in range(12):box(R.uniform(2.3,3.3),R.uniform(-.5,1.5),.002+i*.0016,.21,.297,.0015,PAPIER,.0005,(0,0,R.uniform(0,180)))
# ---------- coffre-fort (angle nord-est) ----------
with at(3.4,1.85):
    box(0,0,0,.62,.62,.98,ACIERN,.02);box(-.3,0,.06,.03,.5,.86,NOIRM,.004)
    with at(-.33,-.3,-112):box(.28,0,.05,.56,.07,.88,ACIERN,.015);cyl(.3,.045,.5,.075,.03,LAITON,rot=(-90,0,0));cyl(.3,.07,.5,.02,.05,ACIER,rot=(-90,0,0));box(.47,.06,.5,.03,.05,.18,ACIER,.01)
    box(.05,.05,.98,.3,.22,.05,TON[6],.006,(0,0,10));box(.05,.05,1.03,.28,.2,.04,TON[1],.006,(0,0,-6))
    for i in range(7):box(R.uniform(-1.05,-.5),R.uniform(-.75,.25),.004+i*.004,.15,.07,.035,BILLET[i%3],.004,(0,0,R.uniform(0,180)))
    for i,(a,b,r) in enumerate([(-.62,.05,30),(-.85,-.42,-50)]):forme([(-.09,-.04),(.09,-.04),(.075,.04),(-.075,.04)],.035,OR,a,b,.002,.006,(0,0,r))
    box(-.72,-.2,.003,.2,.14,.05,VELB,.01,(0,0,20));box(-.82,-.13,.05,.2,.14,.012,VELB,.005,(35,0,20))
# ---------- vitrine brisée (mur sud) ----------
with at(1.7,-LY+.3):
    box(0,0,0,1.5,.52,.55,NOYER,.015);box(0,0,.55,1.52,.54,.03,NOYER,.01);box(0,0,.58,1.4,.44,.012,VELV,.004)
    for a,b,c,d in((0,-.24,1.44,.012),(-.72,0,.012,.48),(.72,0,.012,.48)):box(a,b,.58,c,d,.52,VERRE,.002)
    box(-.36,0,1.1,.74,.5,.012,VERRE,.002);box(-.36,.24,.58,.72,.012,.52,VERRE,.002)
    for k in(-.72,0,.72):
        for q in(-.24,.24):box(k,q,.58,.025,.025,.54,LAITON,.004)
    box(0,0,1.1,1.48,.04,.02,LAITON,.004);box(0,-.24,1.1,1.48,.03,.02,LAITON,.004);box(0,.24,1.1,1.48,.03,.02,LAITON,.004)
    tour([(0,0),(.05,0),(.085,.12),(.05,.24),(.03,.3),(.045,.33),(0,.33)],-.5,0,.592,BLEUP,32);tour([(0,0),(.04,0),(.06,.07),(.03,.15),(.04,.19),(0,.19)],-.2,.08,.592,PORC,32)
    tour([(0,0),(.06,0),(.06,.02),(.02,.04),(.035,.12),(.02,.2),(.04,.26),(0,.3)],-.02,-.08,.592,OR,24)
    coussin(.42,0,.592,.3,.26,.07,VELR);box(.42,-.2,.6,.12,.004,.06,PAPIER,.001,(-60,0,0))
    for i in range(34):
        a=R.uniform(0,2*PI);s=R.uniform(.02,.07);x=R.uniform(-.1,1.0);y=R.uniform(.3,.95) if i>8 else R.uniform(-.15,.15);z=.004 if i>8 else .6
        forme([(s*math.cos(a),s*math.sin(a)),(s*.9*math.cos(a+2.2),s*.7*math.sin(a+2.2)),(s*.6*math.cos(a+4.1),s*1.1*math.sin(a+4.1))],.006,VERRE,x,y,z,.001)
# ---------- bibliothèques, console ----------
biblio(-2.45,-LY+.19,180,2.2,1.3);biblio(LX-.19,-1.25,-90,1.8,1.3)
for i,(x,y,r) in enumerate([(3.0,-1.0,20),(2.85,-1.45,-35),(3.1,-1.7,70),(2.7,-.9,110)]):box(x,y,.003,.16,.23,.035,TON[(i*2)%9],.005,(0,0,r))
with at(-.4,LY-.2):
    box(0,0,0,1.0,.36,.8,NOYER,.015);box(0,0,.8,1.04,.4,.025,MARN,.01);lampetable(-.3,0,.825,1.0);lampe(-.3,-.05,1.15,16,'#ffc890',.08)
    box(.2,.02,.825,.13,.02,.17,LAITON,.008,(-15,0,10));tour([(0,0),(.05,0),(.07,.1),(.035,.2),(.045,.24),(0,.24)],.38,0,.825,BLEUP,28)
# ---------- échiquier ----------
with at(-.5,1.45,12):
    table(0,0,.72,.72,.7,NOYER,pied=.045)
    for i in range(8):
        for j in range(8):box(-.1925+i*.055,-.1925+j*.055,.70,.055,.055,.008,IVOIRE if (i+j)%2 else NOIRL,.001)
    PI_=[(0,0),(.018,0),(.018,.008),(.008,.02),(.01,.04),(0,.052)];RO=[(0,0),(.02,0),(.02,.01),(.009,.025),(.012,.06),(.018,.07),(.008,.078),(0,.095)]
    for k,(i,j,m,pr) in enumerate([(0,0,IVOIRE,RO),(1,1,IVOIRE,PI_),(2,1,IVOIRE,PI_),(4,3,IVOIRE,PI_),(5,1,IVOIRE,PI_),(6,2,IVOIRE,RO),(3,0,IVOIRE,RO),(7,7,NOIRL,RO),(6,6,NOIRL,PI_),(4,4,NOIRL,PI_),(2,6,NOIRL,PI_),(1,5,NOIRL,RO),(3,7,NOIRL,RO),(5,6,NOIRL,PI_)]):tour(pr,-.1925+i*.055,-.1925+j*.055,.708,m,16)
    tour(RO,.02,.06,.728,NOIRL,16,(0,90,40))
    for s in(-1,1):cyl(0,s*.62,0,.17,.42,NOYER,.14,n=28);coussin(0,s*.62,.42,.36,.36,.07,VELV,e=.45)
# ---------- guéridon renversé, vase brisé ----------
with at(-1.55,1.42):
    tour([(0,0),(.2,0),(.2,.025),(.03,.06),(.03,.6),(.26,.62),(.26,.655),(0,.655)],0,0,.26,NOYER,40,(0,90,18))
    tour([(0,0),(.42,0),(.4,.003),(0,.004)],.5,.3,.001,EAUC,40,ech=(1.1,.7,1))
    for i in range(11):
        a=R.uniform(0,2*PI);s=R.uniform(.03,.09);forme([(s*math.cos(a),s*math.sin(a)),(s*math.cos(a+1.6),s*.8*math.sin(a+1.6)),(s*.9*math.cos(a+3.0),s*math.sin(a+3.0)),(s*.7*math.cos(a+4.6),s*.9*math.sin(a+4.6))],.012,BLEUP if i%3 else PORC,.5+R.uniform(-.3,.3),.32+R.uniform(-.22,.22),.003+R.uniform(0,.02),.003,(R.uniform(-25,25),R.uniform(-25,25),0))
    for i in range(6):
        a=-.4+i*.22;l=R.uniform(.35,.5);x0,y0=.42+R.uniform(-.1,.1),.26+R.uniform(-.1,.1);tube([(x0,y0,.012),(x0+l*.5*math.cos(a),y0+l*.5*math.sin(a),.02),(x0+l*math.cos(a),y0+l*math.sin(a),.014)],.006,VERT[1])
        boule(x0+l*math.cos(a),y0+l*math.sin(a),.035,.04,mat('rose%d'%(i%2),['#c81e3a','#f0d8dc'][i%2],.6,sheen=.5),(1,1,.8),n=14)
# ---------- la silhouette à la craie, l'arme ----------
import json;CORPS=json.load(open(ICI+'/corps.json'))
with at(-.05,-.5,38):
    o=tube([(x,y,.036) for x,y in CORPS],.016,CRAIE,True,res=4);o.data.splines[0].order_u=3
tour([(0,0),(.09,0),(.09,.04),(.06,.06),(.075,.14),(.05,.2),(.035,.23),(.06,.28),(.065,.33),(.04,.38),(0,.39)],.95,-1.3,.105,BRONZE,32,(0,90,-25))
# ---------- globe, desserte du bar ----------
with at(-3.25,2.05):
    tour([(0,0),(.22,0),(.22,.03),(.03,.06),(.03,.42),(0,.42)],0,0,0,NOYER);boule(0,0,.72,.3,mat('globe','#5a7a80',.35,coat=.6,bump=.1,bs=3,var=.6));tube([(.335*math.cos(a/14*2*PI),0,.72+.335*math.sin(a/14*2*PI)) for a in range(14)],.014,LAITON,True)
    tube([(.34*math.cos(a/16*2*PI),.34*math.sin(a/16*2*PI),.72) for a in range(16)],.018,NOYER,True)
with at(-3.38,1.25,90):
    box(0,0,.72,.8,.44,.02,VERRE,.004)
    for a in(-1,1):
        for b in(-1,1):cyl(a*.37,b*.19,0,.014,.76,LAITON,n=10)
    box(0,0,.28,.76,.4,.015,NOYER,.005);tube([(-.39,-.21,.76),(.39,-.21,.76),(.39,.21,.76),(-.39,.21,.76)],.01,LAITON,True)
    for i,(x,y,m) in enumerate([(-.28,.08,VERTB),(-.14,-.06,VERRE),(-.02,.1,mat('ambre','#8a4a12',.06,trans=.85,coat=1))]):tour([(0,0),(.04,0),(.042,.17),(.016,.23),(.016,.3),(.02,.31),(0,.31)],x,y,.74,m,24)
    tour(V1,.2,.08,.74,VERRE,28);cyl(.2,.08,.752,.031,.05,mat('tonic','#dff3ff',.05,trans=.9,coat=1),n=20,bev=.002);tour(V1,.3,-.08,.74,VERRE,28)
    tour([(0,0),(.07,0),(.08,.1),(.075,.1),(.065,.012),(0,.012)],.05,-.1,.74,ACIER,28)
# ---------- plantes ----------
plante(2.5,2.18,.8,2);plante(3.32,-2.08,1.05,0)
# ---------- la police : projecteur sur pied, mallette ouverte ----------
with at(.35,-2.02,0):
    for a in(90,210,330):tube([(0,0,.75),(.42*math.cos(rad(a)),.42*math.sin(rad(a)),0)],.014,NOIRM)
    cyl(0,0,.7,.018,.55,NOIRM,n=12)
    with at3(0,0,1.27,-8,-38):box(0,0,0,.3,.07,.2,JAUNE,.012);box(0,.04,.012,.25,.012,.17,PROJ,.004);box(0,-.06,.03,.2,.05,.14,NOIRM,.01)
    lampe(.02,.22,1.22,520,'#fff2dc',.06,'SPOT',cible=(-.45,1.55,0)).data.spot_size=rad(74);tube([(.1,-.1,.02),(.5,-.3,.01),(.9,-.38,.01),(1.25,-.46,.01)],.009,mat('cable','#d85a10',.6))
with at(-1.2,-1.72,-24):
    box(0,0,0,.5,.36,.13,ALU,.012);box(0,0,.125,.46,.32,.012,MOUSSE,.004)
    with at3(0,.19,.13,0,72):box(0,.18,0,.5,.36,.035,ALU,.012);box(0,.18,-.012,.46,.32,.012,MOUSSE,.004)
    cyl(-.16,.05,.14,.016,.17,mat('uvt','#2a1a5a',.3,.6),n=14,rot=(0,90,20));cyl(.04,.08,.14,.035,.012,JAUNE,n=20);cyl(.16,.08,.14,.02,.05,PORC,n=14);cyl(.16,-.02,.14,.02,.05,PORC,n=14)
    cyl(-.12,-.09,.14,.009,.2,NOYER,n=10,rot=(0,90,-10));boule(.1,-.09,.15,.02,NOIRM,(2.2,1,1));box(-.02,-.02,.137,.13,.09,.006,PAPIER,.001,(0,0,15))
box(-.72,-1.3,.004,.3,.03,.004,JAUNE,.001,(0,0,35));box(-.6,-1.36,.004,.03,.2,.004,JAUNE,.001,(0,0,35))
with at(LX-.05,1.25):box(0,0,1.0,.06,.12,.2,LAITON,.02);tour([(.11,0),(.07,.16)],-.09,0,1.05,ABAT);lampe(-.12,0,1.08,24,'#ffc890',.06)
# ---------- lumières ----------
lampe(-6,14,7.6,10,'#cfdcff',type='SUN',taille=1.2,cible=(0,0,0));ciel('#1a2a55',.5)
lampe(0,0,HM-.02,120,'#a8b6e0',type='AREA',taille=7,cible=(0,0,0))
CAM=camera((0,0,HC),(0,0,0),lens=36*HC/CADRE)
if __name__=='__main__':rend(SORTIE,W,round(W*2/3),SPP,expo=.65)
