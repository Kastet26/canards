"""La console du scanner corporel, calculée avec Blender : python console.py <sortie> <L|P> [fond] [vert] [rouge] [ambre]     ECH=48 ECHELLE=1 POLICES=/tmp/w
   L : tablette couchée, le moniteur à gauche et la plaque à droite ; P : debout, le moniteur en haut. vert, rouge, ambre : la même plaque, son anneau d'une autre couleur (recadrée)."""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
from kit import*
import kit
from facade import*
F=sys.argv[2];QUOI=sys.argv[3:] or['fond'];ECH=int(os.environ.get('ECH',48));L_=F=='L'
f=Facade(sys.argv[1],F,(16,10) if L_ else(10,16),(18.4,13.6) if L_ else(13.6,18.4),int((2000 if L_ else 1478)*float(os.environ.get('ECHELLE',1))))
if L_:ECR=(.75,1.95,9.95,8.35);TIT=(.75,8.95,9.95);PLA=(10.95,2.35,15.25,8.85);BAS=(.75,.5,9.95,1.25);FEN=(11.35,.72,14.85,1.12)
else:ECR=(.75,8.75,9.25,14.55);TIT=(.75,15.05,9.25);PLA=(2.55,.85,7.45,6.95);BAS=(.75,7.65,9.25,8.25);FEN=None
COUL=dict(bleu='#0a6cff',vert='#00e03c',rouge='#ff1408',ambre='#ff8a00')
def batis(anneau_='bleu'):
    vide();kit.R.seed(4);U=f.U;blanc=email('blanc','#e6e5dc',.42,.25,.30,(.25,.22,.17,1),.35);noir=mat('noir','#0b0c0e',.42);mou=mat('mou','#101113',.7,bump=.2,bs=70);chrome=mat('chrome','#e2e4e8',.14,1);inox=brosse('inox');orange=email('orange','#e2571a',.4,.2,.35,(.2,.1,.05,1),.3);encre=mat('encre','#17191c',.5);verre=mat('verre','#020304',.05,coat=1)
    a,b,c,d=ECR;p,q,r,s=PLA;tole([(a-.1,b-.1,c+.1,d+.1),(p-.1,q-.1,r+.1,s+.1)]+([FEN] if FEN else []),blanc,-6,-6,U[0]+6,U[1]+6)
    # les rainures entre les panneaux
    for z in((-.35,U[1]+.35)):box(U[0]/2,-.004,z,40,.012,.05,encre,.002)
    for x in(-.35,U[0]+.35)+((10.45,) if L_ else()):box(x,-.004,-6 if x!=10.45 else -.35,.05,.012,U[1]+12 if x!=10.45 else U[1]+.7,encre,.002)
    if not L_:box(U[0]/2,-.004,7.38,U[0]+.7,.012,.05,encre,.002)
    # une bande orange, comme sur le matériel de labo
    if L_:box(U[0]/2,-.008,-.86,40,.016,.30,orange,.004);box(U[0]/2,-.008,U[1]+.62,40,.016,.30,orange,.004)
    else:box(U[0]/2,-.008,-.90,40,.016,.30,orange,.004);box(U[0]/2,-.008,U[1]+.62,40,.016,.30,orange,.004)
    # ---------- le moniteur : un gros cadre noir aux coins ronds, l'écran un peu en retrait
    anneau(a,b,c,d,.32,.30,noir,-.26,.5,.07);anneau(a-.30,b-.30,c+.30,d+.30,.62,.07,chrome,-.10,.2,.03);anneau(a+.0,b+.0,c-.0,d-.0,.32,.05,mou,-.12,.3,.02);plaque(a-.1,b-.1,c+.1,d+.1,.34,verre,.02,.06,0,False);f.repere('ecran',a,b,c,d,.02)
    # ---------- la plaque : anneau lumineux, caoutchouc, verre noir
    li=lum('li',COUL[anneau_],2.1);anneau(p,q,r,s,.42,.09,mou,-.13,.4,.03);anneau(p-.09,q-.09,r+.09,s+.09,.51,.10,li,-.10,.3,.03);anneau(p-.19,q-.19,r+.19,s+.19,.61,.22,inox,-.16,.4,.05);plaque(p-.1,q-.1,r+.1,s+.1,.44,verre,-.02,.06,0,False);f.repere('plaque',p,q,r,s,-.02);f.repere('halo',p-1.0,q-.9,r+1.0,s+.9,0)
    for x in(p-.30,r+.30):
        for z in(q-.30,s+.30):vis(x+(.0),z,chrome,noir,-.17,.07,25+kit.R.random()*90)
    # ---------- le nom
    texte('VÉRITOMÈTRE 3000',TIT[0],TIT[1]+.34,.86 if L_ else .80,encre,-.01,'bebas',.025,'LEFT',.006,1.04);x=TIT[2];texte('SCANNER CORPOREL',x,TIT[1]+.50,.30,encre,-.004,'barlow',.006,'RIGHT',.001);texte('HOMOLOGUÉ PAR PERSONNE',x,TIT[1]+.18,.24,orange,-.004,'barlow',.006,'RIGHT',.001)
    # ---------- sous le moniteur : aérations, voyants
    x0,z0,x1,z1=BAS;n=15 if L_ else 11;w=.2
    for i in range(n):box(x0+.1+i*w*1.25,-.0,z0+.08,.12,.05,z1-z0-.16,mou,.05)
    V=[('CŒUR','#12c850',1.7),('HUMOUR','#ff9c10',1.9),('HONNÊTETÉ','#ff1a10',2.4)];g=(x1-x0)/(4.1 if L_ else 3.6)/1.0
    for i,(t,co,em) in enumerate(V):
        x=x1-(2-i)*(1.62 if L_ else 1.75)-.62;z=(z0+z1)/2+.13;cyl(x,.0,z,.15,.09,chrome,rot=(90,0,0),n=36);boule(x,-.10,z,.105,lum('v'+t,co,em),(1,.6,1));texte(t,x,z-.36,.21,encre,-.006,'barlow',.005,b=.001)
    # ---------- l'autocollant et la fente
    jaune=mat('st','#ffd23a',.55)
    if L_:
        a_,b_,c_,d_=FEN;box((a_+c_)/2,.35,b_-.1,c_-a_+.2,.06,d_-b_+.2,mou,.01);cadre(a_,b_,c_,d_,.09,inox,-.10,.22,.03);box((a_+c_)/2,.10,b_+.05,c_-a_-.1,.03,.10,mat('pap','#f3efe2',.8),.002);sx,sz,sw=13.1,1.52,4.0
        texte('POSE TA MAIN',(p+r)/2,s+.70,.44,encre,-.006,'bebas',.012,b=.002,esp=1.05)
    else:sx,sz,sw=1.18,3.6,3.6;texte('POSE TA MAIN',8.86,3.9,.62,encre,-.006,'bebas',.012,b=.002,esp=1.05).matrix_world=Matrix.Translation((8.86,-.006,3.9))@Matrix.Rotation(PI/2,4,'Y')@Matrix.Rotation(PI/2,4,'X')
    G=[box(0,-.006,-.19,sw,.012,.38,jaune,.003),texte('NE PAS LÉCHER LA VITRE',0,.0,.27,encre,-.013,'barlow',.002,b=.001)]
    for q_ in G:q_.matrix_world=Matrix.Translation((sx,-.002,sz))@Matrix.Rotation(math.radians(1.6) if L_ else math.radians(-91.5),4,'Y')@q_.matrix_world
    if not L_:
        for i in range(9):box(1.18-.55+i*.0,.0,0,.0001,.0001,.0001,mou,0)
        for i in range(7):box(8.86,-.0,.95+i*.17,1.0,.05,.09,mou,.04)
        for i in range(5):box(1.18,-.0,.95+i*.17,1.0,.05,.09,mou,.04)
    for x in(-.62,U[0]+.62):
        for z in(.2,U[1]/2,U[1]-.2):vis(x,z,chrome,noir,-.0,.10,kit.R.random()*180)
    piece(U,.95,fort=.85);f.vue3d()
for q in QUOI:
    if q=='fond':batis('bleu');f.prend('fond',ECH,rebonds=7,expo=.4)
    else:batis(q);f.prend(q,max(12,ECH*2//3),['halo'],1,marge=0,rebonds=6,expo=.4)
