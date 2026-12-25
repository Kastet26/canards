"""La boîte à rythmes : la machine, vue de dessus, calculée avec Blender (module Python bpy, rendu Cycles).

    ECH=1 SPP=160 python3 machine.py /chemin/rendus       # tout : environ 15 minutes sur 4 cœurs
    ECH=.5 SPP=32 python3 machine.py /tmp/essai           # un essai en une minute
    QUOI=fond | pads | papier                             # ne refait qu'une partie
    python3 conv.py /chemin/rendus                        # écrit ../img/*.webp et ../img/reperes.js

Le dessin de l'écran (ecran.js) travaille dans un repère de 1920 × 1080 : la machine y tient en entier. L'image calculée fait
1920 × 1440 (180 de bureau en plus en haut et en bas, pour les projecteurs 4:3). Un point (x, y) du repère est à
((x - 960) / 1000, (540 - y) / 1000) dans la scène, et la caméra, juste au-dessus, cadre exactement ce repère au niveau de la façade.
Trois sorties : fond.png (tout éteint), pad-0.png … pad-11.png (un pad allumé seul, lumières éteintes : l'écran les ajoute en
les teintant de la couleur du joueur), papier.png (la feuille du QR code posée sur le haut-parleur de droite), et reperes.json
(où tombe chaque élément dans l'image)."""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from PIL import Image,ImageDraw,ImageFont
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',160));QUOI=os.environ.get('QUOI','tout')
POLICES=os.environ.get('POLICES','/tmp/ry/polices')   # les polices du jeu, converties en .ttf (fontTools)
W,H=int(1920*ECH),int(1440*ECH);SORTIE=sys.argv[-1];os.makedirs(SORTIE,exist_ok=True)
X=lambda px:(px-960)/1000
Y=lambda py:(540-py)/1000
ZF=.074                                   # le dessus de la façade
RA=random.Random(12)

# ---------- le plan de la machine, dans le repère de l'écran ----------
PADS=[(480+164*(i%6),356 if i<6 else 566,140,150) for i in range(12)]          # x, y, l, h
PAS=[(480+60.93*k,784,46,64) for k in range(16)]                                # les seize touches
HP=[(276,520),(1644,520)];RHP=.163                                               # les deux haut-parleurs
TW=[(276,172),(1644,172)];RTW=.06
ECRAN=(480,44,1440,290);ECRAN2=(680,904,1240,1016);TEMPO=(480,904,650,1016)
VU=[(121,772,431,967),(1489,772,1799,967)]
MOL=[(1305,962),(1395,962)]
FEUILLE=(1650,522,396,520,-2.5)                                                 # centre, taille, angle

vide()
def dalle(x0,y0,x1,y1,z,h,m,bev=.004,rot=0,**k):
    return box(X((x0+x1)/2),Y((y0+y1)/2),z,(x1-x0)/1000,(y1-y0)/1000,h,m,bev,rot=(0,0,rot),**k)

# ---------- les matières ----------
bureau=bois('bureau','#150d08','#33200f',ru=.42,coat=.25,ech=.45,axe=0)
joue=bois('joue','#4c2610','#8a4c22',ru=.3,coat=.7,ech=2.2,axe=1)
coque=mat('coque','#0b0b0d',ru=.5,bump=.06,bs=1200)
sombre=mat('sombre','#060607',ru=.6)
chrome=mat('chrome','#e2e2e6',ru=.09,me=1)
alu=mat('alu','#aeb1b8',ru=.28,me=1)
verre=mat('verre','#020203',ru=.035,coat=1)
verre_rouge=mat('verre_rouge','#160203',ru=.04,coat=1)
gomme=mat('gomme','#0d0d0f',ru=.32,coat=.2)
cone=mat('cone','#1d1d21',ru=.62,sheen=.5,bump=.12,bs=420)
cache=mat('cache','#0e0e11',ru=.22,coat=.6)
dome=mat('dome','#34343a',ru=.3,me=.7)
pad_m=mat('pad','#34353a',ru=.42,coat=.15,sss=.2)
touche_a=mat('touche_a','#d6d0c2',ru=.42,coat=.2)
touche_b=mat('touche_b','#5c5e65',ru=.42,coat=.2)
led=mat('led','#2a0707',ru=.12,coat=1)
scotch=mat('scotch','#e6d7a6',ru=.85,bump=.12,bs=700,var=.06)
papier=mat('papier','#f2ede0',ru=.92,bump=.05,bs=300)
vis_m=mat('vis','#7d8087',ru=.3,me=1)
molette=mat('molette','#131316',ru=.48,bump=.2,bs=900)
cable=mat('cable','#0c0c0e',ru=.4)
cable_r=mat('cable_r','#7a1414',ru=.4)

# ---------- les inscriptions de la façade, peintes dans une image puis collées comme une sérigraphie ----------
F0=(86,36,1834,1044);KT=2
def police(nom,z):return ImageFont.truetype(os.path.join(POLICES,nom+'.ttf'),int(z*KT))
def serigraphie():
    im=Image.new('RGBA',(int((F0[2]-F0[0])*KT),int((F0[3]-F0[1])*KT)),(0,0,0,0));d=ImageDraw.Draw(im)
    P=lambda x,y:((x-F0[0])*KT,(y-F0[1])*KT);blanc=(232,228,216,235);gris=(170,172,178,200);ambre=(255,176,58,235)
    def txt(t,x,y,z,col=blanc,f='barlow-condensed-700',anc='mm'):d.text(P(x,y),t,font=police(f,z),fill=col,anchor=anc)
    # les pas : numéros, et un trait par temps
    for k,(x,y,l,h) in enumerate(PAS):
        txt(str(k+1),x+l/2,y+h+17,19,ambre if k%4==0 else gris)
    for g in range(4):
        x0=PAS[g*4][0];x1=PAS[g*4+3][0]+46;d.line([P(x0,872),P(x1,872)],fill=gris,width=2*KT)
    
    # les réglages
    txt('TEMPO',565,890,18,gris);txt('VOLUME',MOL[0][0],890,18,gris);txt('SWING',MOL[1][0],890,18,gris)
    for mx,my in MOL:
        for a in range(-135,136,27):
            r0,r1=47,54;s,c=math.sin(math.radians(a)),math.cos(math.radians(a));d.line([P(mx+s*r0,my-c*r0),P(mx+s*r1,my-c*r1)],fill=gris,width=int(1.5*KT))
    # la marque, sous le vumètre de gauche ; le modèle, sous celui de droite
    txt('POUM·TCHAK',276,1006,46,blanc,'bebas-neue');txt('DOUZE',1644,1006,46,ambre,'bebas-neue')
    txt('GAUCHE',276,752,17,gris);txt('DROITE',1644,752,17,gris)
    # autour de l'écran
    txt('B O Î T E   À   R Y T H M E S   À   B O U C H E S',960,306,14,gris)
    return im
fs=os.path.join(SORTIE,'serigraphie.png');serigraphie().save(fs)
def brosse(N,L,b,co):
    mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(2.5,1100,2.5);L.new(co.outputs['Object'],mp.inputs['Vector'])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1;n.inputs['Detail'].default_value=5;L.new(mp.outputs[0],n.inputs['Vector'])
    u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.1;u.inputs['Distance'].default_value=.002;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=.4;r.inputs[4].default_value=.6;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
    # la sérigraphie : coordonnées de l'objet ramenées de 0 à 1 sur la façade
    w,d=(F0[2]-F0[0])/1000,(F0[3]-F0[1])/1000
    m2=N.new('ShaderNodeMapping');m2.inputs['Location'].default_value=(.5,.5,0);m2.inputs['Scale'].default_value=(1/w,1/d,1);L.new(co.outputs['Object'],m2.inputs['Vector'])
    i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(fs);i.extension='CLIP';L.new(m2.outputs[0],i.inputs['Vector'])
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=lin('#26282c');L.new(i.outputs['Alpha'],mx.inputs[0]);L.new(i.outputs['Color'],mx.inputs[7]);L.new(mx.outputs[2],b.inputs['Base Color'])
    # l'encre n'est pas du métal
    iv=N.new('ShaderNodeMath');iv.operation='SUBTRACT';iv.inputs[0].default_value=.75;L.new(i.outputs['Alpha'],iv.inputs[1]);L.new(iv.outputs[0],b.inputs['Metallic'])
facade=mat('facade','#26282c',ru=.5,me=.75,tex=brosse)

# ---------- le bureau, la coque, les joues en bois, la façade ----------
plan(0,0,0,6,4.4,bureau)
corps=dalle(76,24,1844,1056,0,.07,coque,bev=.012)
dalle(30,20,82,1060,0,.082,joue,bev=.009);dalle(1838,20,1890,1060,0,.082,joue,bev=.009)
fac=dalle(F0[0],F0[1],F0[2],F0[3],.07,.004,facade,bev=.0015)
def perce(objs,x,y,r):
    c=cyl(x,y,.014,r,.2,None,n=128,bev=0);c.hide_render=True;c.visible_camera=False
    for o in objs:
        m=o.modifiers.new('trou','BOOLEAN');m.operation='DIFFERENCE';m.object=c;m.solver='EXACT'
def vis(x,y,a=None):
    a=RA.uniform(0,180) if a is None else a
    cyl(X(x),Y(y),ZF,.0075,.0028,vis_m,n=24,bev=.0012);box(X(x),Y(y),ZF+.0022,.011,.0016,.001,sombre,bev=0,rot=(0,0,a))

# ---------- les haut-parleurs ----------
def haut_parleur(px,py):
    cx,cy,R=X(px),Y(py),RHP;perce([corps,fac],cx,cy,R+.003)
    cyl(cx,cy,.012,R+.006,.004,sombre,n=96,bev=0)                                                            # le fond du puits
    tour([(R*.80+(R*.985-R*.80)*(i/12),.055+.013*math.sin(i/12*PI)) for i in range(13)],cx,cy,0,gomme,n=160)   # la suspension
    tour([(R*.27+(R*.80-R*.27)*t,.024+(.055-.024)*t**1.3) for t in [i/14 for i in range(15)]],cx,cy,0,cone,n=160)   # le cône
    tour([(R*.275*math.sin(i/12*PI/2),.022+.024*math.cos(i/12*PI/2)) for i in range(13)],cx,cy,0,cache,n=96)          # le cache-noyau
    tour([(R+.001,ZF-.004),(R+.003,ZF+.0055),(R+.006,ZF+.007),(R+.019,ZF+.007),(R+.024,ZF+.004),(R+.025,ZF)],cx,cy,0,chrome,n=160)   # le cercle chromé
    for k in range(6):
        a=math.radians(30+k*60);vis(px+(R+.042)*1000*math.cos(a),py-(R+.042)*1000*math.sin(a))
def tweeter(px,py):
    cx,cy,R=X(px),Y(py),RTW;perce([corps,fac],cx,cy,R)
    tour([(R+.001,ZF+.001)]+[(R-(R-.03)*t,ZF-.004-(ZF-.004-.05)*t**.6) for t in [i/10 for i in range(11)]]+[(0,.05)],cx,cy,0,cache,n=96)   # le pavillon
    tour([(.028*math.sin(i/10*PI/2),.05+.016*math.cos(i/10*PI/2)) for i in range(11)],cx,cy,0,dome,n=64)
    tour([(R-.001,ZF-.002),(R+.001,ZF+.004),(R+.009,ZF+.004),(R+.012,ZF)],cx,cy,0,chrome,n=96)
for p in HP:haut_parleur(*p)
for p in TW:tweeter(*p)

# ---------- les deux écrans et la fenêtre du tempo ----------
def vitre(r,m,cadre=6):
    dalle(r[0]-cadre,r[1]-cadre,r[2]+cadre,r[3]+cadre,ZF,.005,alu,bev=.0025);return dalle(r[0],r[1],r[2],r[3],ZF+.002,.0055,m,bev=.002)
vitre(ECRAN,verre);vitre(ECRAN2,verre);vitre(TEMPO,verre_rouge)

# ---------- les douze pads, leur bout de scotch, les seize touches ----------
O_PADS=[];REP_SCOTCH=[]
for i,(x,y,l,h) in enumerate(PADS):
    O_PADS.append(dalle(x,y,x+l,y+h,ZF,.018,pad_m,bev=.011))
    dalle(x-5,y-5,x+l+5,y+h+5,ZF,.0025,sombre,bev=.001)                                                      # le cadre du pad
    a=RA.uniform(-2.2,2.2);dx=RA.uniform(-3,3);lg=RA.uniform(126,138);cx,cy=x+l/2+dx,y-25+RA.uniform(-1.5,1.5)
    box(X(cx),Y(cy),ZF,lg/1000,.03,.0005,scotch,bev=0,rot=(0,0,a));REP_SCOTCH.append([cx,cy,lg,30,a])
O_LED=[]
for k,(x,y,l,h) in enumerate(PAS):
    dalle(x,y,x+l,y+h,ZF,.011,touche_a if (k//4)%2==0 else touche_b,bev=.004)
    cyl(X(x+l/2),Y(y-16),ZF,.0062,.004,led,n=24,bev=.002)
# ---------- les molettes ----------
for px,py in MOL:
    cyl(X(px),Y(py),ZF,.04,.004,sombre,n=64,bev=.001);cyl(X(px),Y(py),ZF+.004,.034,.028,molette,n=64,bev=.003);cyl(X(px),Y(py),ZF+.032,.026,.0015,alu,n=64,bev=.0006)
    a=RA.uniform(-100,100);box(X(px)+.016*math.sin(math.radians(a)),Y(py)+.016*math.cos(math.radians(a)),ZF+.0335,.004,.018,.0008,mat('repere','#f2f2f2',ru=.5),bev=0,rot=(0,0,-a))

# ---------- les vumètres : un cadran éclairé de l'intérieur, sous une vitre ----------
def cadran():
    k=3;l,h=(VU[0][2]-VU[0][0]-28)*k,(VU[0][3]-VU[0][1]-28)*k;im=Image.new('RGB',(l,h),(244,228,186));d=ImageDraw.Draw(im)
    for yy in range(h):                                                      # un peu plus sombre vers le bas
        t=yy/h;d.line([(0,yy),(l,yy)],fill=(int(246-26*t),int(231-34*t),int(190-46*t)))
    px,py,R=l/2,h*1.18,h*.98;noir=(26,20,14);rouge=(186,32,22)
    def pt(a,r):return(px+r*math.sin(math.radians(a)),py-r*math.cos(math.radians(a)))
    d.arc([px-R,py-R,px+R,py+R],-90-40,-90+14,fill=noir,width=4*k//2);d.arc([px-R,py-R,px+R,py+R],-90+14,-90+40,fill=rouge,width=7*k//2)
    f=ImageFont.truetype(os.path.join(POLICES,'barlow-condensed-700.ttf'),13*k)
    for a,t in[(-40,'20'),(-27,'10'),(-17,'7'),(-8,'5'),(2,'3'),(14,'0'),(27,'+2'),(40,'+3')]:
        c=rouge if a>14 else noir;d.line([pt(a,R),pt(a,R+13*k)],fill=c,width=2*k);d.text(pt(a,R+27*k),t,font=f,fill=c,anchor='mm')
    for a in range(-40,41,3):d.line([pt(a,R),pt(a,R+6*k)],fill=noir if a<14 else rouge,width=k)
    d.text((l/2,h*.7),'VU',font=ImageFont.truetype(os.path.join(POLICES,'bebas-neue.ttf'),30*k),fill=noir,anchor='mm')
    return im
fc=os.path.join(SORTIE,'cadran.png');cadran().save(fc)
def lumineux(N,L,b,co):
    i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(fc);L.new(co.outputs['UV'],i.inputs['Vector']);L.new(i.outputs[0],b.inputs['Base Color']);L.new(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.55
m_cadran=mat('cadran','#f4e4ba',ru=.8,tex=lumineux)
vitre_vu=mat('vitre_vu','#ffffff',ru=.02,trans=1,ior=1.45)
REP_VU=[]
for r in VU:
    dalle(r[0],r[1],r[2],r[3],ZF,.014,sombre,bev=.004)
    cx,cy=(r[0]+r[2])/2,(r[1]+r[3])/2;l,h=r[2]-r[0]-28,r[3]-r[1]-28
    plan(X(cx),Y(cy),ZF+.0142,l/1000,h/1000,m_cadran)
    g=dalle(r[0]+12,r[1]+12,r[2]-12,r[3]-12,ZF+.0146,.0025,vitre_vu,bev=.0008);g.visible_shadow=False
    REP_VU.append([r[0]+14,r[1]+14,l,h])

# ---------- les vis de la façade ----------
for x,y in[(108,56),(1812,56),(108,1024),(1812,1024),(462,322),(1458,322),(462,746),(1458,746)]:vis(x,y)

# ---------- sur le bureau, autour (visible seulement sur un écran plus carré que le 16:9) ----------
tube([(X(-200),Y(-90),.012),(X(200),Y(-120),.012),(X(520),Y(-60),.012),(X(700),Y(-110),.012),(X(700),Y(24),.03)],.009,cable)
tube([(X(2100),Y(-140),.012),(X(1700),Y(-80),.012),(X(1340),Y(-130),.012),(X(1220),Y(-70),.012),(X(1220),Y(24),.03)],.009,cable_r)
tube([(X(-200),Y(1190),.012),(X(300),Y(1150),.012),(X(820),Y(1200),.012),(X(1300),Y(1140),.012),(X(2100),Y(1210),.012)],.008,cable)
for px in(700,1220):cyl(X(px),Y(12),.022,.014,.03,alu,n=32,rot=(90,0,0))

# ---------- la feuille du QR code (cachée dans l'image de fond) ----------
fx,fy,fl,fh,fa=FEUILLE;O_FEUILLE=[]
with at(X(fx),Y(fy),fa):
    O_FEUILLE.append(box(0,0,ZF+.011,fl/1000,fh/1000,.0005,papier,bev=0))
    for sx in(-1,1):O_FEUILLE.append(box(sx*(fl/2-22)/1000,(fh/2-6)/1000,ZF+.0116,.085,.03,.0004,scotch,bev=0,rot=(0,0,sx*-38+RA.uniform(-6,6))))

# ---------- la lumière ----------
ciel('#0b0d14',.5)
LAMPES=[lampe(-1.9,1.5,2.5,640,'#ffe0bd',type='AREA',taille=3.2,cible=(0,0,0)),
        lampe(2.3,-1.5,2.8,190,'#b9d2ff',type='AREA',taille=4,cible=(0,0,0)),
        lampe(2.6,1.1,1.5,90,'#ffd0a0',type='AREA',taille=1.6,cible=(.5,0,.05))]
DCAM=4.2;cam=camera((0,0,DCAM),(0,0,0),lens=36*(DCAM-ZF)/1.92)
bpy.context.scene.render.resolution_x=W;bpy.context.scene.render.resolution_y=H      # avant de calculer les repères : ils dépendent du format de l'image

# ---------- les repères, dans l'image (pixels, y vers le bas) ----------
def pe(x,y,z=ZF):return point_ecran((X(x),Y(y),z),1920,1440)
def rect(x0,y0,x1,y1,z=ZF):
    a=pe(x0,y0,z);b=pe(x1,y1,z);return[a[0],a[1],round(b[0]-a[0],1),round(b[1]-a[1],1)]
MARGE=110
rep={'l':1920,'h':1440,'haut':180,
     'pads':[rect(x,y,x+l,y+h,ZF+.018) for x,y,l,h in PADS],
     'scotch':[pe(cx,cy,ZF+.0005)+[lg,hh,a] for cx,cy,lg,hh,a in REP_SCOTCH],
     'pas':[rect(x,y,x+l,y+h,ZF+.011) for x,y,l,h in PAS],
     'led':[pe(x+l/2,y-16,ZF+.004) for x,y,l,h in PAS],
     'hp':[pe(px,py,.05)+[round(RHP*.80*1000*1.0,1),round(RHP*1000,1)] for px,py in HP],
     'ecran':rect(*ECRAN,ZF+.0075),'ecran2':rect(*ECRAN2,ZF+.0075),'tempo':rect(*TEMPO,ZF+.0075),
     'vu':[rect(a,b,a+l,b+h,ZF+.0142) for a,b,l,h in REP_VU],
     'feuille':{'c':pe(fx,fy,ZF+.0115),'l':fl,'h':fh,'a':fa},'marge':MARGE}

# ---------- les rendus ----------
def bordure(x,y,l,h):
    r=bpy.context.scene.render;r.use_border=True;r.use_crop_to_border=True;r.border_min_x=x/1920;r.border_max_x=(x+l)/1920;r.border_min_y=1-(y+h)/1440;r.border_max_y=1-y/1440
if QUOI in('tout','fond'):
    for o in O_FEUILLE:o.hide_render=True
    bpy.context.scene.render.use_border=False;rend(os.path.join(SORTIE,'fond.png'),W,H,SPP,expo=.5)
if QUOI in('tout','papier'):
    for o in O_FEUILLE:o.hide_render=False
    c=rep['feuille']['c'];x,y=int(c[0]-fl/2-46),int(c[1]-fh/2-46);l,h=fl+92,fh+92;rep['feuille']['zone']=[x,y,l,h]
    bordure(x,y,l,h);rend(os.path.join(SORTIE,'papier.png'),W,H,SPP,expo=.5)
    for o in O_FEUILLE:o.hide_render=True
else:
    c=rep['feuille']['c'];rep['feuille']['zone']=[int(c[0]-fl/2-46),int(c[1]-fh/2-46),fl+92,fh+92]
if QUOI in('tout','pads'):
    for l_ in LAMPES:l_.hide_render=True
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=0
    MATS['cadran'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    allume=mat('pad_allume','#ffffff',ru=.42,em=7)
    for i,o in enumerate(O_PADS):
        o.data.materials.clear();o.data.materials.append(allume)
        x,y,l,h=rep['pads'][i];bordure(int(x-MARGE),int(y-MARGE),int(l+2*MARGE),int(h+2*MARGE))
        rend(os.path.join(SORTIE,'pad-%d.png'%i),W,H,max(24,SPP//3),expo=.5)
        o.data.materials.clear();o.data.materials.append(pad_m)
    rep['zones']=[[int(x-MARGE),int(y-MARGE),int(l+2*MARGE),int(h+2*MARGE)] for x,y,l,h in rep['pads']]
else:
    rep['zones']=[[int(x-MARGE),int(y-MARGE),int(l+2*MARGE),int(h+2*MARGE)] for x,y,l,h in rep['pads']]
json.dump(rep,open(os.path.join(SORTIE,'reperes.json'),'w'))
print('fini',SORTIE)
