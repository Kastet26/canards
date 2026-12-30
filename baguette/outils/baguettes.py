"""Les quatre baguettes du téléphone, en Blender (module Python : pip install bpy, Cycles sur le processeur, une minute environ chacune).
     python baguettes.py <dossier de sortie> [numéro 0 à 3] [échantillons]      puis python3 images.py <ce dossier>
La baguette est debout, la pointe en haut, le manche en bas, avec une pierre là où le pouce se pose. La pierre est rendue claire : c'est la page
qui l'allume. Chaque baguette est un tour de bois dont le rayon, la torsion et la courbure sont des fonctions de la hauteur."""
import sys,math,os,random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../manoir/outils'))
from kit import *
SORTIE=sys.argv[1];QUI=int(sys.argv[2]) if len(sys.argv)>2 else 0;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 96;os.makedirs(SORTIE,exist_ok=True)
L=10.0;LARG,HAUT=460,1840;vide();A=random.Random(40+QUI)
def bosses(z,B):return sum(h*math.exp(-((z-c)/w)**2) for c,w,h in B)
def corps(z0,z1,rayon,m,centre=lambda z:(0,0),n=160,k=700,nom='bois'):
    V=[];F=[];U=[]
    for j in range(k+1):
        z=z0+(z1-z0)*j/k;cx,cy=centre(z)
        for i in range(n):
            a=i/n*2*PI;r=max(.002,rayon(a,z));V.append((cx+r*math.cos(a),z,cy+r*math.sin(a)))
    for j in range(k):
        for i in range(n):q=(i+1)%n;F.append((j*n+i,(j+1)*n+i,(j+1)*n+q,j*n+q))
    b=len(V);cx,cy=centre(z0);V.append((cx,z0,cy));cx,cy=centre(z1);V.append((cx,z1+rayon(0,z1)*.12,cy))
    for i in range(n):q=(i+1)%n;F.append((b,i,q));F.append((b+1,k*n+q,k*n+i))
    o=objet(nom,V,F);return pose(o,m)
def bague(z,r,h,m,centre=(0,0),n=96):
    """un anneau de métal arrondi, autour de l'axe y"""
    return corps(z-h/2,z+h/2,lambda a,y:r*(.80+.20*math.sqrt(max(0,1-((y-z)/(h/2))**2))) ,m,lambda y:centre,n,24,'bague')
laiton=mat('laiton','#c9993f',.24,me=1,bump=.05,bs=60);argent=mat('argent','#c9ced6',.2,me=1,bump=.05,bs=70);cuivre=mat('cuivre','#b86a43',.27,me=1,bump=.06,bs=60);fer=mat('fer','#5b5650',.42,me=1,bump=.18,bs=40)
noyer=bois('noyer','#2c150a','#74431f',.34,.5,.9,1);ebene=bois('ebene','#0b0908','#2b211c',.22,.75,1.1,1);racine=bois('racine','#6b5236','#b7976b',.62,.08,1.3,1);prune=bois('prune','#3d0f12','#86332a',.28,.65,1,1)
droit=lambda z:(0,0);PIERRE=1.72                                           # hauteur de la pierre (de 0, le bas, à 10, la pointe)
def fuseau(z,b,h):t=max(0,min(1,(z-3.1)/(L-3.1)));return b+(h-b)*t**.8
if QUI==0:   # noyer et laiton : manche tourné, une torsade qui se perd vers la pointe
    B=[(.16,.12,.16),(.55,.16,.10),(2.75,.16,.13),(3.05,.07,.07)]
    def ray(a,z):
        r=.40+.10*math.sin((z-.6)/2.1*PI) if z<3 else fuseau(z,.36,.085)
        if z<3.15:r+=bosses(z,B)
        t=max(0,min(1,(z-3.3)/.5))*max(0,1-(z-3.3)/4.6);return r*(1-.17*t*(.5+.5*math.cos(3*a+z*3.1))**2)
    corps(0,L,ray,noyer);boule(0,0,0,.088,noyer,ech=(1,1.1,1)).location.y=L;bague(.36,.58,.13,laiton);bague(2.52,.60,.13,laiton);bague(3.17,.47,.10,laiton);bague(6.1,.262,.075,laiton);cen=droit;met=laiton
elif QUI==1: # ébène et argent : facettes au manche, cannelures fines, bout d'argent
    def ray(a,z):
        if z<2.9:
            r=.47+.05*math.sin(z/2.9*PI);f=PI/4;d=(a%f)-f/2;return r*math.cos(f/2)/math.cos(d)*(1-.10*math.exp(-((z-2.9)/.18)**2))*(1-.10*math.exp(-((z-0)/.18)**2))
        t=max(0,min(1,(z-3.35)/.3))*max(0,min(1,(9.0-z)/.6));return fuseau(z,.34,.075)*(1-.085*t*(.5+.5*math.cos(8*a+math.sin(z*1.1)*.6)))
    corps(0,L,ray,ebene);bague(.10,.52,.22,argent);bague(2.90,.52,.16,argent);bague(3.12,.43,.09,argent);bague(5.2,.297,.06,argent);bague(5.36,.292,.06,argent);cen=droit;met=argent
    corps(9.05,L+.03,lambda a,z:fuseau(z,.34,.075)*1.13,argent)
elif QUI==2: # racine tordue : du bois flotté, tenu par du fil de fer
    def cen(z):t=max(0,(z-2.6)/7.4);return(.30*math.sin(z*.92+.4)*t*(1-.75*t)*1.5+.09*math.sin(z*2.3)*t*(1-t),.18*math.sin(z*.8+2)*t*(1-t))
    N=[(3.7,.20,.12,.8),(4.9,.17,.10,3.6),(6.35,.16,.085,1.6),(7.7,.13,.06,4.6),(.8,.3,.08,5.2)]
    def ray(a,z):
        r=(.47+.035*math.sin(z*2.1)) if z<2.8 else .47-(.47-.33)*min(1,(z-2.8)/.8) if z<3.6 else fuseau(z,.37,.075)
        r*=1+.085*math.sin(2*a+z*1.5)+.05*math.sin(5*a-z*2.2)+.028*math.sin(9*a+z*3.7)
        for c,w,h,q in N:r+=h*math.exp(-((z-c)/w)**2)*(.35+.65*max(0,math.cos(a-q))**2)
        return r
    corps(0,L,ray,racine,cen);met=fer
    for z0 in(.22,2.62):
        pts=[((.545+.0*k)*math.cos(k*.42),z0+k*.0105,(.545)*math.sin(k*.42)) for k in range(66)];tube(pts,.026,fer,rs=[1]*66)
else:        # prunier et cuivre : manche en olive, une plume de cuivre qui s'enroule
    B=[(.14,.12,.12),(2.95,.12,.12)]
    def ray(a,z):
        r=.31+.21*math.sin(max(0,min(1,z/2.95))*PI)**.9 if z<2.95 else fuseau(z,.33,.08)
        return r+bosses(z,B)+(.022*math.sin(z*17) if 3.35<z<4.15 else 0)
    corps(0,L,ray,prune);cen=droit;met=cuivre;bague(.34,.44,.10,cuivre);bague(2.68,.47,.10,cuivre);bague(3.24,.42,.08,cuivre);bague(4.27,.335,.07,cuivre)
    pts=[];rs=[]
    for k in range(150):z=4.35+k*.0285;t=k/149;r=ray(0,z)+.012;a=.4+k*.105;pts.append((r*math.cos(a),z,r*math.sin(a)));rs.append(1-.72*t)
    tube(pts,.034,cuivre,rs=rs)
# la pierre : un cabochon dans sa sertissure, tourné vers nous (z vers la caméra)
cx,cy=cen(PIERRE);zf=cy+.47
verre=mat('verre','#eef4ff',.03,trans=1,ior=1.62);fondp=mat('fondp','#aab4c4',.35,me=.6)
corps(-.05,.0,lambda a,z:.01,noyer,n=8,k=2)
import bmesh
def disque(r0,r1,z,h,m,e=1.22):
    bpy.ops.mesh.primitive_torus_add(major_radius=(r0+r1)/2,minor_radius=(r1-r0)/2,major_segments=96,minor_segments=24);o=bpy.context.object;o.matrix_basis=Matrix.Translation((cx,PIERRE,z))@Matrix.Diagonal((1,e,h,1));return pose(o,m)
disque(.35,.47,zf-.03,1.25,met);disque(.32,.37,zf+.02,.8,met)
o=boule(0,0,0,.36,verre,n=96);o.matrix_world=Matrix.Translation((cx,PIERRE,zf-.02))@Matrix.Diagonal((1,1.22,.62,1))
o=boule(0,0,0,.34,fondp,n=64);o.matrix_world=Matrix.Translation((cx,PIERRE,zf-.10))@Matrix.Diagonal((1,1.22,.25,1))
for k in range(4 if QUI!=1 else 6):
    a=PI/4+k*2*PI/(4 if QUI!=1 else 6);b=boule(0,0,0,.062,met,n=24);b.matrix_world=Matrix.Translation((cx+.40*math.cos(a),PIERRE+.40*1.22*math.sin(a),zf+.05))
# la lumière : une grande fenêtre froide à gauche, un feu à droite, un filet de lune derrière
ciel('#28324a',.55)
lampe(-5,6,6,560,'#dfe9ff',type='AREA',taille=3.2,cible=(0,5,0));lampe(5.2,2.0,3.2,330,'#ffb268',type='AREA',taille=2.2,cible=(0,4,0));lampe(4.5,8,-4.5,420,'#9fc0ff',type='AREA',taille=2.2,cible=(0,5.5,0));lampe(-4.5,1,-4,300,'#ffd9a8',type='AREA',taille=2,cible=(0,2.5,0));lampe(0,-3,7,120,'#fff2e0',type='AREA',taille=3,cible=(0,1.7,0))
lampe(-3.5,9.5,5,260,'#eaf0ff',type='AREA',taille=1.6,cible=(0,9.3,0));lampe(3,10.5,4,150,'#ffd2a0',type='AREA',taille=1.2,cible=(0,9.3,0))
HV=11.0;c=camera((0,5.0,30),(0,5.0,0),lens=100);c.data.sensor_fit='VERTICAL';c.data.sensor_height=24;c.data.lens=24*30/HV
rend(SORTIE+'/baguette%d.png'%QUI,LARG,HAUT,SPP,.35,alpha=True)
