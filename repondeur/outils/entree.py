"""Le répondeur catastrophe : le décor. Une console d'entrée le soir, un répondeur à cassette, le téléphone, la lampe, et au mur
un tableau de liège où le jeu épingle ses papiers.

    ECH=1 SPP=160 python3 entree.py /chemin/rendus      # deux vues (large, gros plan), les six images de la cassette, reperes.json
    ECH=.4 SPP=24 QUOI=large python3 entree.py /tmp/x   # un essai en une minute ; QUOI=large, pres, bobines

Tout ce qui s'allume ou tourne pendant le jeu (chiffres rouges, voyants, bobines) est ajouté par ecran.js, aux endroits notés
dans reperes.json. Les bobines sont calculées ici : six images du logement de la cassette, une tous les dix degrés."""
import sys,os,math,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from kit import PILE
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',160));W,H=int(1920*ECH),int(1080*ECH);QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1];os.makedirs(SORTIE,exist_ok=True)
vide()
@contextmanager
def repere(M):
    PILE.append(PILE[-1]@M);yield;PILE.pop()
def monde(x,y,z=0):
    return PILE[-1]@Vector((x,y,z))
def alpha(m,a):
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=a;return m

# ---------- matières ----------
def tex_liege(N,L,b,co):
    v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=520;L.new(co.outputs['Object'],v.inputs['Vector'])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=26;n.inputs['Detail'].default_value=5;L.new(co.outputs['Object'],n.inputs['Vector'])
    mx=N.new('ShaderNodeMixRGB');mx.blend_type='MIX';mx.inputs[0].default_value=.45;L.new(v.outputs['Color'],mx.inputs[1]);L.new(n.outputs[0],mx.inputs[2])
    r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.25;e[0].color=lin('#8a5f38');e[1].position=.8;e[1].color=lin('#c99a62');L.new(mx.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.5;u.inputs['Distance'].default_value=.002;L.new(v.outputs['Distance'],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
liege=mat('liege','#b98b5e',ru=.95,tex=tex_liege)
mur=mat('mur','#28525a',ru=.92,bump=.05,bs=420,var=.06)
plinthe=mat('plinthe','#e9e2d2',ru=.5)
noyer=bois('noyer','#4c2f1b','#2c190d',ru=.32,coat=.45,ech=.55)
cadre=bois('cadre','#b88a56','#8f673c',ru=.45,coat=.2,ech=1.3)
noir=mat('noir','#1b1b1e',ru=.42,bump=.03,bs=900)
noir_mat=mat('noir mat','#101012',ru=.7)
gris=mat('gris','#3a3b40',ru=.38)
touche=mat('touche','#bdb9af',ru=.42)
rouge_t=mat('touche rouge','#a3281f',ru=.42)
vert_t=mat('touche verte','#3d7d57',ru=.42)
blanc=mat('blanc','#f1eee6',ru=.45)
papier=mat('papier','#f4efe2',ru=.8)
bande=mat('bande','#2a1a12',ru=.22,coat=.6)
ecran_m=mat('afficheur','#0a0304',ru=.08,coat=1)
segm=mat('segment','#3a0b0b',ru=.3)
led_r=mat('voyant','#5a1010',ru=.15,coat=1)
led_v=mat('voyant vert','#123a1c',ru=.15,coat=1)
capot=alpha(mat('capot','#2a2a2e',ru=.06,coat=1),.3)
coque_p=mat('coque','#2b2c31',ru=.28,coat=.3)
ivoire=mat('ivoire','#dcd0b4',ru=.36,coat=.25)
ivoire2=mat('ivoire sombre','#b9ac8e',ru=.4)
laiton=mat('laiton','#b98f45',ru=.3,me=1)
ceram=mat('ceramique','#c9d4d2',ru=.12,coat=.8)
abat=mat('abat-jour','#d9b070',ru=.9,em=.2)
abat_i=mat('abat-jour dedans','#ffe2a8',ru=.9,em=1.2)
metal=mat('metal','#a8a8ac',ru=.3,me=1)
crayon_m=mat('crayon','#d8a21c',ru=.4)
punaise=[mat('punaise '+c,c,ru=.25,coat=.6) for c in('#c8322a','#2f6fb8','#e8b21c','#3a9a54')]
enveloppe=mat('enveloppe','#e6dcc6',ru=.85)

# ---------- la pièce ----------
plan(0,.30,.6,6,4,mur).matrix_world=PILE[-1]@Matrix.Translation((0,.30,.6))@Matrix.Rotation(math.radians(90),4,'X')
box(0,.07,-.045,1.9,.48,.045,noyer,bev=.012)                                   # le plateau de la console
box(0,.08,-.20,1.8,.42,.155,noyer,bev=.004)                                     # la ceinture, avec un tiroir
box(-.42,-.135,-.185,.62,.012,.125,noyer,bev=.004);box(.42,-.135,-.185,.62,.012,.125,noyer,bev=.004)
for x in(-.42,.42):cyl(x,-.142,-.125,.014,.02,laiton,rot=(90,0,0),n=24,bev=.004)
# le tableau de liège
BX,BZ0,BZ1,BW=0,.205,.765,1.20
box(BX,.292,BZ0,BW,.012,BZ1-BZ0,liege,bev=0)
for z in(BZ0-.02,BZ1-.016):box(BX,.283,z,BW+.036,.03,.036,cadre,bev=.006)
for x in(-BW/2,BW/2):box(BX+x,.283,BZ0+.015,.036,.0296,BZ1-BZ0-.03,cadre,bev=.006)
# quelques punaises qui attendent, dans les coins
for i,(x,z) in enumerate([(-.565,.735),(-.542,.742),(.558,.74),(.57,.71),(-.57,.235),(.545,.232),(.57,.246)]):
    with repere(Matrix.Translation((BX+x,.286,z))@Matrix.Rotation(math.radians(90+R.uniform(-12,12)),4,'X')@Matrix.Rotation(math.radians(R.uniform(-10,10)),4,'Y')):
        tour([(0,0),(.0012,0),(.0012,.006),(.0085,.0075),(.009,.0105),(.006,.0125),(.0065,.016),(.0085,.018),(.007,.0205),(0,.021)],0,0,0,punaise[i%4],n=24)

# ---------- le répondeur ----------
RW,RD,HF,HB=.25,.18,.03,.07                     # largeur, profondeur, hauteur devant et derrière
RY=.015                                          # centre, en profondeur
PENTE=math.atan2(HB-HF,RD);LONG=math.hypot(RD,HB-HF)
REP={}                                           # points à noter pour ecran.js
def dessus():
    """repère posé sur le dessus incliné : x à droite, y vers le fond en suivant la pente, z = sortant"""
    return repere(Matrix.Translation((0,RY,(HF+HB)/2))@Matrix.Rotation(PENTE,4,'X'))
a,b=RW/2,RD/2
corps=objet('corps',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-a,-b,HF),(a,-b,HF),(a,b,HB),(-a,b,HB)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
corps.matrix_basis=Matrix.Translation((0,RY,0))
# le logement de la cassette, creusé dans le dessus
CX,CY,CW,CH,CP=-.058,.012,.112,.074,.013        # centre, taille et profondeur du logement (repère du dessus)
with dessus():
    cut=box(CX,CY,-CP,CW,CH,CP+.02,None,bev=0);cut.hide_render=True;cut.display_type='WIRE'
    AX,AY,AW,AH=.062,.052,.062,.034              # l'afficheur
    cut2=box(AX,AY,-.004,AW,AH,.024,None,bev=0);cut2.hide_render=True
for c in(cut,cut2):
    q=corps.modifiers.new('trou','BOOLEAN');q.operation='DIFFERENCE';q.object=c;q.solver='EXACT'
pose(corps,noir,bev=.006)
box(0,RY,.0135,RW+.0006,RD+.0006,.0012,noir_mat,bev=0)
for x in(-.1,.1):
    for y in(-.07,.07):cyl(x,RY+y,-.0005,.008,.003,noir_mat,n=16,bev=.001)
with dessus():
    box(CX,CY,-CP,CW-.001,CH-.001,.001,noir_mat,bev=0)                           # le fond du logement
    # la cassette
    KW,KH,KE=.1,.0635,.0085
    with repere(Matrix.Translation((CX,CY,-CP+.0012))):
        # la coque : pleine autour d'une fenêtre qui laisse voir les bobines
        box(0,0,0,KW,KH,.0012,coque_p,bev=0)
        for x,y,w,h in((0,.0165,KW,KH/2-.0015+.0),(0,-.0265,KW,.0105),(-.0435,-.0085,.013,.0255),(.0435,-.0085,.013,.0255)):box(x,y,.0012,w,h,KE-.0012,coque_p,bev=.0012)
        box(0,.0135,KE,.088,.03,.0004,papier,bev=0)                                # l'étiquette
        for k in range(3):box(0,.022-k*.0075,KE+.0004,.07,.0005,.0002,mat('ligne','#9db3c9',ru=.8),bev=0)
        box(0,-.0085,KE-.0008,.075,.0255,.0006,alpha(mat('fenetre','#cfd6da',ru=.05,coat=1),.16),bev=0)
        for x,y in((-.045,.027),(.045,.027),(-.045,-.027),(.045,-.027),(0,-.026)):cyl(x,y,KE-.0004,.0018,.0008,metal,n=12,bev=.0002)
        MOYEUX=[]
        for s,rb in((-1,.0185),(1,.0125)):
            cx=s*.0212;cyl(cx,-.0085,.0012,rb,.0052,bande,n=64,bev=.0004)                                  # la bande enroulée
            g=[];c0=PILE[-1]@Matrix.Translation((cx,-.0085,0))
            g.append(tour([(.0052,.0008),(.0052,.0072),(.0098,.0072),(.0098,.0008)],cx,-.0085,0,blanc,n=48))
            for k in range(6):
                an=k/6*2*PI;g.append(box(cx+.0043*math.cos(an),-.0085+.0043*math.sin(an),.001,.0022,.0013,.006,blanc,bev=.0003,rot=(0,0,math.degrees(an))))
            for k in range(3):                                                                              # trois repères sombres : on voit tourner
                an=k/3*2*PI+.5;g.append(cyl(cx+.0076*math.cos(an),-.0085+.0076*math.sin(an),.0072,.0009,.0003,gris,n=10,bev=.0001))
            MOYEUX.append((c0,[(o,o.matrix_world.copy()) for o in g]))
    box(CX,CY,-.0022,CW-.0016,CH-.0016,.0022,capot,bev=.0006)                     # le capot fumé
    box(CX,CY+CH/2+.004,0,.03,.004,.0012,gris,bev=.0006)                           # sa prise pour le doigt
    REP_K=[monde(CX-CW/2-.006,CY-CH/2-.006),monde(CX+CW/2+.006,CY-CH/2-.006),monde(CX+CW/2+.006,CY+CH/2+.008),monde(CX-CW/2-.006,CY+CH/2+.008),monde(CX-CW/2-.006,CY-CH/2-.006,.004),monde(CX+CW/2+.006,CY+CH/2+.008,.004)]
    REP['moyeux']=[monde(CX-.0212,CY-.0085,-CP+.009),monde(CX+.0212,CY-.0085,-CP+.009)]
    # l'afficheur : vitre sombre, deux chiffres à sept segments
    box(AX,AY,-.004,AW-.001,AH-.001,.001,noir_mat,bev=0)
    box(AX,AY,-.0012,AW-.0006,AH-.0006,.0012,alpha(mat('vitre','#14030a',ru=.04,coat=1),.72),bev=.0003)
    DW,DH,DT,INC=.0125,.0225,.0027,math.tan(math.radians(8))
    def segments(ox,oy):
        """les sept segments d'un chiffre, en hexagones : a haut, b c à droite, d bas, e f à gauche, g milieu"""
        w,h,t=DW/2,DH/2,DT/2;S=[]
        def hz(y):return [(-w+t*1.3,y),(-w+t*2.3,y+t),(w-t*2.3,y+t),(w-t*1.3,y),(w-t*2.3,y-t),(-w+t*2.3,y-t)]
        def vt(x,y0,y1):return [(x,y0+t*.5),(x+t,y0+t*1.5),(x+t,y1-t*1.5),(x,y1-t*.5),(x-t,y1-t*1.5),(x-t,y0+t*1.5)]
        for P in(hz(h-t),vt(w-t,0,h),vt(w-t,-h,0),hz(-h+t),vt(-w+t,-h,0),vt(-w+t,0,h),hz(0)):
            S.append([(ox+x+y*INC,oy+y) for x,y in P])
        return S
    REP['chiffres']=[]
    for ox in(AX-.0165,AX+.001):
        D=[]
        for P in segments(ox,AY):
            o=objet('seg',[(x,y,-.0029) for x,y in P],[tuple(range(6))]);pose(o,segm,0,False);D.append([monde(x,y,-.0029) for x,y in P])
        REP['chiffres'].append(D)
    # le voyant « messages », à droite des chiffres
    cyl(AX+.021,AY+.004,-.003,.0036,.0022,led_r,n=24,bev=.0012);REP['voyant']=monde(AX+.021,AY+.004,-.0008)
    cyl(AX+.021,AY-.008,-.003,.0022,.0018,led_v,n=20,bev=.0008);REP['marche']=monde(AX+.021,AY-.008,-.0012)
    # la rampe de niveau : dix petits voyants
    REP['niveau']=[]
    for k in range(10):
        x=AX-.027+k*.006;box(x,AY-.0245,-.0006,.0042,.0055,.0014,led_v if k<7 else led_r,bev=.0005);REP['niveau'].append(monde(x,AY-.0245,.0008))
    # le haut-parleur : des fentes
    trou=mat('trou','#050506',ru=.9)
    for i in range(9):
        for j in range(15):cyl(AX-.0434+j*.0062+(i%2)*.0031,-.0165-i*.0058,-.0002,.00185,.0004,trou,n=10,bev=0)
    # ce qui est imprimé sur la coque
    imprime=mat('imprime','#d8d6cf',ru=.6);argent=mat('argent','#b9bcc2',ru=.3,me=1)
    def texte(t,x,y,h,m=imprime,al='CENTER'):
        c=bpy.data.curves.new('txt','FONT');c.body=t;c.size=h;c.align_x=al;c.align_y='CENTER';o=bpy.data.objects.new('txt',c);bpy.context.scene.collection.objects.link(o);o.matrix_world=PILE[-1]@Matrix.Translation((x,y,.00012));c.materials.append(m);return o
    texte('MESSAGES',AX-.008,AY+.0225,.0036);texte('NIVEAU',AX-.043,AY-.0245,.003,al='LEFT');texte('MICRO',.108,-.0895,.0028)
    cyl(.108,-.0835,-.0002,.0011,.0004,trou,n=10,bev=0)
    texte('ANNONCE',.108,-.0685,.0026);box(.108,-.0755,0,.016,.007,.003,touche,bev=.0012)
    texte('MÉMO-TÉL 90',CX-.02,.062,.0052,argent);texte('RÉPONDEUR À CASSETTE',CX+.03,.062,.0026,al='LEFT')
    # la molette du volume, sur le côté droit
    texte('VOLUME',.108,-.0085,.0026)
    # les touches, sous la cassette
    ty=-.058
    for k,(m,ic) in enumerate([(touche,'rew'),(vert_t,'play'),(touche,'stop'),(touche,'ff'),(rouge_t,'rec')]):
        x=CX-.044+k*.022;box(x,ty,0,.018,.022,.0045,m,bev=.0018)
        with repere(Matrix.Translation((x,ty,.0046))):
            m2=mat('picto','#1c1c1e',ru=.6) if m is touche else mat('picto clair','#f4f1ea',ru=.6);s=.0032
            tri=lambda dx,sg:forme([(dx-sg*s*.55,-s),(dx+sg*s*.55,0),(dx-sg*s*.55,s)],.0002,m2,bev=0)
            if ic=='play':tri(0,1)
            elif ic=='stop':box(0,0,0,s*1.5,s*1.5,.0002,m2,bev=0)
            elif ic=='rew':tri(s*.55,-1);tri(-s*.55,-1)
            elif ic=='ff':tri(-s*.55,1);tri(s*.55,1)
            else:cyl(0,0,0,s*.8,.0002,m2,n=20,bev=0)
# les cordons qui partent derrière
tube([(.07,RY+b-.004,.02),(.07,RY+b+.03,.012),(.09,.2,.004),(.2,.25,.004),(.5,.27,.004)],.0028,noir_mat)
tube([(-.06,RY+b-.004,.02),(-.06,RY+b+.04,.01),(-.15,.22,.004),(-.3,.2,.004)],.0022,ivoire2)

# ---------- le téléphone ----------
with at(-.335,.0,rot=8):
    TW,TD,TF,TB=.2,.215,.028,.066;a,b=TW/2,TD/2
    o=objet('tel',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-a,-b,TF),(a,-b,TF),(a,b,TB),(-a,b,TB)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);pose(o,ivoire,bev=.012)
    pt=math.atan2(TB-TF,TD)
    with repere(Matrix.Translation((0,0,(TF+TB)/2))@Matrix.Rotation(pt,4,'X')):
        # le clavier
        for i in range(4):
            for j in range(3):box(.018+j*.027,.045-i*.027,0,.019,.017,.004,touche,bev=.003)
        box(.045,.082,0,.07,.016,.0006,papier,bev=0)                                # l'étiquette du numéro
        # le berceau et le combiné
        for y in(.07,-.07):box(-.055,y,0,.06,.05,.012,ivoire,bev=.006)
        with repere(Matrix.Translation((-.055,0,.012))):
            box(0,0,.012,.046,.21,.024,ivoire,bev=.011)
            for y in(.078,-.078):coussin(0,y,-.004,.056,.062,.03,ivoire)
            for k in range(3):
                for q in range(3):cyl(-.012+q*.012,.066+k*.011,.026,.0016,.0006,ivoire2,n=8,bev=0)
            BOUT=monde(0,-.112,.01)
    PRISE=monde(-.06,-b+.004,.012)
# le cordon en tire-bouchon, du combiné à la base
P0=Vector(BOUT);P3=Vector(PRISE);P1=P0+Vector((-.11,-.07,-.03));P2=P3+Vector((-.1,-.085,-.008));pts=[];N=330
for i in range(N+1):
    t=i/N;c=(1-t)**3*P0+3*(1-t)**2*t*P1+3*(1-t)*t*t*P2+t**3*P3;d=(-3*(1-t)**2*P0+3*(1-t)**2*P1-6*(1-t)*t*P1+6*(1-t)*t*P2-3*t*t*P2+3*t*t*P3).normalized()
    u=d.cross(Vector((0,0,1))).normalized();v=d.cross(u);an=i*.9;r=.0062*min(1,i/12,(N-i)/12);p=c+u*r*math.cos(an)+v*r*math.sin(an);p.z=max(p.z,.0045+.0*r);pts.append(tuple(p))
tube(pts,.0019,ivoire2,res=3)

# ---------- la lampe ----------
LX,LY=.8,.12
tour([(0,0),(.07,0),(.075,.008),(.07,.016),(.03,.03),(.022,.06),(.04,.1),(.052,.14),(.04,.19),(.018,.22),(.014,.25),(0,.25)],LX,LY,0,ceram,n=64)
cyl(LX,LY,.25,.007,.11,laiton,n=20);cyl(LX,LY,.36,.016,.03,laiton,n=20)
V=[];F=[];n=96
for i in range(n):
    an=i/n*2*PI;V+=[(LX+.15*math.cos(an),LY+.15*math.sin(an),.30),(LX+.105*math.cos(an),LY+.105*math.sin(an),.52)]
for i in range(n):j=(i+1)%n;F.append((2*i,2*j,2*j+1,2*i+1))
o=objet('abat',V,F);pose(o,abat);o.data.materials.append(abat_i)
sol=o.modifiers.new('ep','SOLIDIFY');sol.thickness=.002;sol.material_offset=1;sol.offset=-1
amp=lampe(LX,LY,.40,34,'#ffb45e',r=.03)
# ---------- le bloc-notes, le crayon, le courrier, le vide-poche ----------
with at(.265,-.045,rot=-14):
    box(0,0,0,.085,.12,.011,papier,bev=.0015);box(0,.056,.011,.085,.01,.0012,mat('reliure','#2f4d7a',ru=.5),bev=.0005)
    for k in range(9):tube([(-.036+k*.009,.058,.009),(-.036+k*.009,.064,.013),(-.036+k*.009,.058,.016)],.0007,metal)
with at(.205,-.085,rot=62):
    cyl(0,0,.0045,.0038,.12,crayon_m,n=6,bev=0,rot=(90,0,0));tour([(.0038,0),(.001,.012),(0,.013)],0,-.12,.0045,mat('mine','#d9b78c',ru=.7),n=6,rot=(90,0,0));cyl(0,.012,.0045,.004,.012,mat('gomme','#c9665e',ru=.8),n=12,bev=.001,rot=(90,0,0))
with at(-.68,.05,rot=-20):
    for k in range(3):
        with at(R.uniform(-.006,.006),R.uniform(-.006,.006),rot=R.uniform(-7,7)):box(0,0,k*.0022,.22,.11,.002,enveloppe if k!=1 else papier,bev=.0004)
tour([(0,0),(.05,0),(.075,.02),(.08,.034),(.076,.034),(.07,.021),(.047,.006),(0,.006)],.82,-.02,0,ceram,n=64)

# ---------- la lumière ----------
ciel('#18222b',.18)
lampe(-1.5,-1.9,1.6,70,'#b9cde4',type='AREA',taille=2.2,cible=(0,.1,.3))            # la lueur du couloir, à gauche
lampe(.3,-1.4,1.3,34,'#ffd9a8',type='AREA',taille=1.2,cible=(0,.2,.35))              # un rien de face, pour lire le tableau
lampe(.25,-.5,.62,9,'#ffe2b8',type='AREA',taille=.5,cible=(0,0,.03))                 # un reflet sur le répondeur

VUES={'large':dict(p=(0,-1.78,.60),c=(0,.3,.335),lens=43,f=None),'pres':dict(p=(.03,-.74,.47),c=(.0,.06,.083),lens=57,f=3.2)}
def vue(n):
    for o in list(bpy.data.objects):
        if o.type=='CAMERA':bpy.data.objects.remove(o)
    v=VUES[n];cam=camera(v['p'],v['c'],lens=v['lens'])
    if v['f']:cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(Vector(v['p'])-Vector((0,RY,.05))).length;cam.data.dof.aperture_fstop=v['f']
    bpy.context.view_layer.update();return cam
def tourne(deg):
    for k,(c0,G) in enumerate(MOYEUX):
        for o,m0 in G:o.matrix_world=c0@Matrix.Rotation(math.radians(deg),4,'Z')@c0.inverted()@m0
def reperes(n):
    pe=lambda p:point_ecran(p,1920,1080)
    return {'chiffres':[[[pe(p) for p in S] for S in D] for D in REP['chiffres']],'voyant':pe(REP['voyant']),'marche':pe(REP['marche']),'niveau':[pe(p) for p in REP['niveau']],'moyeux':[pe(p) for p in REP['moyeux']]}
OUT={}
if QUOI in('tout','large'):
    vue('large');OUT['large']=reperes('large');rend(os.path.join(SORTIE,'large.png'),W,H,SPP,expo=.15)
if QUOI in('tout','pres','bobines'):
    vue('pres');OUT['pres']=reperes('pres')
    P=[point_ecran(p,1920,1080) for p in REP_K];x0=int(min(p[0] for p in P))-6;x1=int(max(p[0] for p in P))+6;y0=int(min(p[1] for p in P))-6;y1=int(max(p[1] for p in P))+6
    OUT['pres']['cassette']=[x0,y0,x1-x0,y1-y0]
    if QUOI!='bobines':rend(os.path.join(SORTIE,'pres.png'),W,H,SPP,expo=.15)
    if QUOI in('tout','bobines'):
        r=bpy.context.scene.render;r.use_border=True;r.use_crop_to_border=True;r.border_min_x=x0/1920;r.border_max_x=x1/1920;r.border_min_y=1-y1/1080;r.border_max_y=1-y0/1080
        for k in range(6):
            tourne(-k*10);rend(os.path.join(SORTIE,'bobine%d.png'%k),W,H,SPP,expo=.15)
        r.use_border=False;tourne(0)
f=os.path.join(SORTIE,'reperes.json');ancien=json.load(open(f)) if os.path.exists(f) else {};ancien.update(OUT);json.dump(ancien,open(f,'w'))
print('fini',list(OUT))
