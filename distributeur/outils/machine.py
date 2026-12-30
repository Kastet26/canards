"""La machine du distributeur, calculée avec Blender : python machine.py <sortie> <L|P> [fond] [nuit] [touches] [trappe]     ECH=96, ECHELLE=1
   L : tablette couchée (16 × 10 utiles), le clavier à droite de la vitrine ; P : debout (10 × 16), le clavier dessous.
   Le plan de la façade est y = 0, la vitrine s'enfonce vers +y. machine_<L|P>.json donne la place, en fractions de l'image, de tout ce que la page anime."""
import sys,os,math,json
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector,Matrix
from kit import*
import kit
OUT=os.path.abspath(sys.argv[1]);F=sys.argv[2];QUOI=sys.argv[3:] or['fond'];ECH=int(os.environ.get('ECH',96));K=float(os.environ.get('ECHELLE',1));POL=os.environ.get('POLICES','/tmp/w')
L_=F=='L'
# ---------- les cotes : utile = ce qui doit toujours se voir ; vue = toute l'image, avec de la marge pour les autres formats d'écran
if L_:
    UT=(16,10);VUE=(18.4,13.6);VIT=(.55,1.95,11.2,8.62);PAN=(11.75,.55,15.55,8.62);ENS=(.55,8.95,15.55,9.85);TRA=(3.2,.38,8.55,1.52);COL,RAN=4,3
else:
    UT=(10,16);VUE=(13.6,18.4);VIT=(.55,7.35,9.45,14.4);PAN=(.55,.45,9.45,5.35);ENS=(.55,14.75,9.45,15.8);TRA=(2.3,5.72,7.7,6.92);COL,RAN=4,3
CX,CZ=UT[0]/2,UT[1]/2;PROF=3.1
def texte(s,x,z,t,m,y=0,pol='bebas',e=.02,al='CENTER',b=.004):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=t;c.align_x=al;c.align_y='CENTER';c.extrude=e;c.bevel_depth=b;c.font=bpy.data.fonts.load(f'{POL}/{pol}.ttf',check_existing=True);o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m)
    o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(PI/2,4,'X');return o
def lum(nom,c,f):
    m=bpy.data.materials.new(nom);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'].inputs;b['Base Color'].default_value=lin(c);b['Emission Color'].default_value=lin(c);b['Emission Strength'].default_value=f;b['Roughness'].default_value=.4;return m
def email(nom,c,ru=.24,grain=.35):
    """la tôle laquée : de fines rayures et des traces de doigts dans le brillant"""
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.3;n.inputs['Detail'].default_value=10;n.inputs['Roughness'].default_value=.7;L.new(co.outputs['Object'],n.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.35;r.inputs[2].default_value=.75;r.inputs[3].default_value=ru*.55;r.inputs[4].default_value=ru+grain*.5;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
        v=N.new('ShaderNodeTexNoise');v.inputs['Scale'].default_value=5;v.inputs['Detail'].default_value=14;v.inputs['Roughness'].default_value=.78;L.new(co.outputs['Object'],v.inputs[0]);q=N.new('ShaderNodeMapRange');q.inputs[1].default_value=.66;q.inputs[2].default_value=.74;q.inputs[4].default_value=.55;L.new(v.outputs[0],q.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=lin(c);x.inputs[7].default_value=(.05,.045,.04,1);L.new(q.outputs[0],x.inputs[0]);L.new(x.outputs[2],b.inputs['Base Color'])
        w=N.new('ShaderNodeTexNoise');w.inputs['Scale'].default_value=.6;L.new(co.outputs['Object'],w.inputs[0]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.12;u.inputs['Distance'].default_value=.12;L.new(w.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c,ru,coat=.6,tex=f)
def brosse(nom,c='#aeb2b8',ru=.3):
    def f(N,L,b,co):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.5,60,60);L.new(co.outputs['Object'],mp.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2;n.inputs['Detail'].default_value=8;L.new(mp.outputs[0],n.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[3].default_value=ru*.6;r.inputs[4].default_value=ru*1.6;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.08;u.inputs['Distance'].default_value=.01;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c,ru,1,tex=f)
def cadre(x0,z0,x1,z1,e,m,y=-.10,p=.22,bev=.05):
    """un encadrement en saillie autour d'un trou"""
    box((x0+x1)/2,y+p/2,z1,x1-x0+2*e,p,e,m,bev);box((x0+x1)/2,y+p/2,z0-e,x1-x0+2*e,p,e,m,bev);box(x0-e/2,y+p/2,z0-e*.5,e,p,z1-z0+e,m,bev);box(x1+e/2,y+p/2,z0-e*.5,e,p,z1-z0+e,m,bev)
def tole(trous,m,x0,z0,x1,z1):
    """la façade percée : une grille de panneaux, sauf dans les trous"""
    X=sorted({x0,x1,*[t[0] for t in trous],*[t[2] for t in trous]});Z=sorted({z0,z1,*[t[1] for t in trous],*[t[3] for t in trous]});V=[];FA=[];n=len(X)
    for z in Z:
        for x in X:V.append((x,0,z))
    for j in range(len(Z)-1):
        for i in range(n-1):
            a,b=(X[i]+X[i+1])/2,(Z[j]+Z[j+1])/2
            if any(t[0]<a<t[2] and t[1]<b<t[3] for t in trous):continue
            FA.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
    o=objet('tole',V,FA);o.data.materials.append(m);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.09;return o
REP={}
def repere(nom,x0,z0,x1,z1,y=0):REP[nom]=[(x0,y,z1),(x1,y,z0)]
def cellules():
    x0,z0,x1,z1=VIT;w=(x1-x0)/COL;h=(z1-z0)/RAN
    for r in range(RAN):
        for c in range(COL):yield r,c,x0+w*(c+.5),z1-h*(r+1),w,h
def ressort(x,z,r,m,prof=2.8,pas=.62):
    P=[];n=int(prof/pas*24)
    for i in range(n+1):a=i/24*2*PI;P.append((x+r*math.sin(a),.12+prof*i/n,z+r*.80*(1-math.cos(a))+.05))
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=.028;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(P)-1)
    for i,p in enumerate(P):s.points[i].co=(*p,1)
    o=bpy.data.objects.new('r',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m);return o
def batis(jour=True,touche=False,ouvre=False):
    vide();kit.R.seed(3);k=1. if jour else 0.
    corps=email('corps','#0c5a5e');creme=email('creme','#efe3c8',.3);chrome=mat('chrome','#e2e4e8',.12,1);inox=brosse('inox');noir=mat('noir','#0b0c0e',.45);cao=mat('cao','#141416',.75,bump=.2,bs=60);int_=mat('int','#d9d4c6' if jour else '#d9d4c6',.55,var=.06,bs=2)
    x0,z0,x1,z1=VIT;tole([VIT,TRA],corps,-6,-6,UT[0]+6,UT[1]+6)
    # ---------- la vitrine
    P=PROF;box((x0+x1)/2,P,z0-.4,x1-x0+.6,.12,z1-z0+.8,int_,.01)
    for x in(x0-.1,x1+.1):box(x,P/2,z0-.4,.16,P,z1-z0+.8,int_,.01)
    box((x0+x1)/2,P/2,z1+.05,x1-x0+.4,P,.12,int_,.01);box((x0+x1)/2,P/2,z0-.35,x1-x0+.4,P,.12,noir,.01)
    cadre(x0,z0,x1,z1,.17,chrome,-.12,.30,.07);cadre(x0+.05,z0+.05,x1-.05,z1-.05,.07,cao,-.02,.2,.02)
    led=lum('led','#fff3df',17*k+.0);
    for x in(x0+.10,x1-.10):box(x,.34,z0+.1,.09,.10,z1-z0-.2,led,.02)
    h=(z1-z0)/RAN;tray=mat('tray','#c5c8cc',.35,1);rail=mat('rail','#16181b',.4,coat=.3)
    for r in range(RAN):
        z=z1-h*(r+1);box((x0+x1)/2,P/2+.12,z+.30,x1-x0,P-.2,.05,tray,.01);box((x0+x1)/2,.13,z+.02,x1-x0,.07,.34,rail,.02);box((x0+x1)/2,.42,z+.255,x1-x0-.3,.10,.045,led,.01)
        for i in range(COL-1):box(x0+(x1-x0)*(i+1)/COL,P/2+.2,z+.35,.03,P-.5,.40,tray,.01)
    for r,c,x,z,w,h in cellules():
        ressort(x,z+.36,min(.80,w*.37),chrome,PROF-.4);box(x,.085,z+.055,w*.60,.03,.27,lum('et','#fff6e4' if jour else '#8a8478',1.15*k+.02),.012)
        repere(f'e{r+1}{c+1}',x-w*.30,z+.06,x+w*.30,z+.32,.07);repere(f'c{r+1}{c+1}',x-w/2,z+.35,x+w/2,z+h,.75)
    repere('vitrine',*VIT)
    # ---------- la trappe
    a,b,c,d=TRA;box((a+c)/2,1.3,b-.1,c-a+.2,.1,d-b+.2,noir,.01);box((a+c)/2,.7,b-.12,c-a+.2,1.3,.1,mat('fond','#2a2c30',.6),.01);box((a+c)/2,.7,d+.04,c-a+.2,1.3,.1,noir,.01)
    for x in(a-.05,c+.05):box(x,.7,b-.1,.1,1.3,d-b+.2,noir,.01)
    cadre(a,b,c,d,.13,chrome,-.10,.26,.06)
    if ouvre:
        lampe((a+c)/2,.55,d-.1,60,'#ffe3b0',type='AREA',taille=1.4,cible=((a+c)/2,.7,b))
        with at((a+c)/2,.12,0,d-.03):box(0,.45,-.52,c-a-.06,.06,.5,inox,.02,(62,0,0))
    else:
        box((a+c)/2,.05,b+.02,c-a-.05,.07,d-b-.04,inox,.03);texte('POUSSEZ',(a+c)/2,(b+d)/2+.04,.46,mat('pz','#f4ecd8',.5),.008,'bebas',.006);box((a+c)/2,-.02,b+.05,c-a-.5,.10,.09,chrome,.03)
    repere('trappe',*TRA)
    # ---------- l'enseigne
    a,b,c,d=ENS;box((a+c)/2,.0,b,c-a,.34,d-b,lum('ens','#ffe9bd',2.3*k+.03),.10);cadre(a,b,c,d,.09,chrome,-.20,.34,.05)
    rouge=mat('rouge','#c8201c',.4) if not jour else lum('rougeL','#c01410',.35);vt=mat('vt','#0c4a4e',.4)
    t=d-b
    if L_:texte('N’IMPORTE QUOI',a+.5,(b+d)/2+.02,t*.98,rouge,-.19,'lilita',.03,'LEFT');texte('FRAIS  ·  24 H SUR 24  ·  REMBOURSÉ JAMAIS',c-.45,(b+d)/2,t*.44,vt,-.18,'bebas',.02,'RIGHT')
    else:texte('N’IMPORTE QUOI',(a+c)/2,(b+d)/2+.02,t*1.0,rouge,-.19,'lilita',.03)
    repere('enseigne',*ENS,-.17)
    # ---------- le panneau : afficheur, clavier, monnaie
    a,b,c,d=PAN;box((a+c)/2,-.01,b,c-a,.12,d-b,inox,.05);cadre(a+.02,b+.02,c-.02,d-.02,.07,chrome,-.09,.14,.03)
    if L_:AF=(a+.28,d-1.62,c-.28,d-.30);CL=(a+.36,2.42,c-.36,d-1.92);MO=((a+c)/2,1.42)
    else:AF=(a+.3,d-1.62,a+4.35,d-.32);CL=(a+4.75,b+.28,c-.28,d-.28);MO=(a+2.3,b+1.55)
    cadre(*AF,.09,chrome,-.16,.14,.03);box((AF[0]+AF[2])/2,-.075,AF[1],AF[2]-AF[0],.05,AF[3]-AF[1],mat('ecran','#040506',.09,coat=1),.01);repere('ecran',*AF,-.10)
    T=['1','2','3','4','5','6','7','8','9','C','0','OK'];w=(CL[2]-CL[0])/3;h=(CL[3]-CL[1])/4
    for i,t in enumerate(T):
        x=CL[0]+w*(i%3+.5);z=CL[3]-h*(i//3+.5);cm='#c8201c' if t=='C' else'#1e8a4a' if t=='OK' else'#f4ecd8';y=-.10 if touche else -.24;box(x,y+.12,z-h*.43,w*.86,.24,h*.86,noir if False else mat('tc'+t,cm,.35,coat=.5) if not touche else lum('tl'+t,cm,1.1 if t not in('C','OK') else 1.6),.07)
        texte(t,x,z+.015,h*(.62 if t!='OK' else .5),mat('enc','#101214',.5) if t not in('C','OK') else mat('encb','#ffffff',.5),y-.003,'barlow',.008);repere('t'+t,x-w*.47,z-h*.47,x+w*.47,z+h*.47,-.2)
    mx,mz=MO;box(mx-.92,-.09,mz-.34,1.15,.10,.70,chrome,.05);box(mx-.92,-.145,mz-.02,.62,.05,.075,noir,.01);texte('PIÈCES, BISES, BOUTONS',mx-.92,mz-.52,.155,noir,-.075,'barlow',.004)
    box(mx+.86,-.09,mz-.34,1.30,.10,.70,noir,.05);box(mx+.86,-.12,mz-.24,1.1,.10,.36,mat('fd','#26282c',.5),.04);texte('MONNAIE',mx+.86,mz+.235,.17,mat('mb','#e8e2d0',.5),-.145,'barlow',.004);repere('monnaie',mx+.2,mz-.34,mx+1.52,mz+.36,-.1)
    # un autocollant de travers, comme sur toutes les vraies machines
    s=mat('st','#ffd23a',.55);sx,sz=((a+c)/2,.82) if L_ else(a+2.3,b+.52)
    o=box(0,-.078,-.21,3.0,.012,.42,s,.004);g=[o,texte('ÇA COINCE ? TAPE SUR LA VITRE.',0,.003,.255,noir,-.086,'barlow',.002)]
    for q in g:q.matrix_world=Matrix.Translation((sx,0,sz))@Matrix.Rotation(math.radians(-2.2),4,'Y')@q.matrix_world
    # des vis
    for x,z in((a+.17,b+.17),(c-.17,b+.17),(a+.17,d-.17),(c-.17,d-.17)):cyl(x,-.06,z,.075,.05,chrome,rot=(90,0,0),n=24);box(x,-.115,z-.012,.11,.01,.022,noir,.002,(0,35,0))
    for x in(-.32,UT[0]+.32):box(x,-.02,-5,.09,.10,UT[1]+10,chrome,.03)
    for x in(-.95,UT[0]+.95):
        for i in range(12):cyl(x,-.0,-1.6+i*1.9,.085,.05,chrome,rot=(90,0,0),n=24)
    # ---------- la pièce autour : ce que le métal reflète
    f=1. if jour else .22;w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;bg=N['Background'];bg.inputs[1].default_value=1.15*f
    co=N.new('ShaderNodeTexCoord');se=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Generated'],se.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.4;n.inputs['Detail'].default_value=2;L.new(co.outputs['Generated'],n.inputs[0]);a_=N.new('ShaderNodeMath');a_.operation='MULTIPLY_ADD';a_.inputs[1].default_value=.55;L.new(se.outputs['X'],a_.inputs[0]);L.new(n.outputs[0],a_.inputs[2]);r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.12;e[0].color=lin('#d9925a');e[1].position=.9;e[1].color=lin('#5a78c8');q=e.new(.42);q.color=lin('#3a2a2c');q=e.new(.6);q.color=lin('#141a28');L.new(a_.outputs[0],r.inputs[0]);L.new(r.outputs[0],bg.inputs[0])
    for q in(lampe(CX-9,-12,CZ+9,2600*f,'#ffdcb4',type='AREA',taille=5,cible=(CX,0,CZ)),lampe(CX+11,-14,CZ+5,1500*f,'#b4ccff',type='AREA',taille=5,cible=(CX,0,CZ)),lampe(CX,-16,CZ-8,420*f,'#ffa87a',type='AREA',taille=6,cible=(CX,0,CZ))):q.visible_glossy=False
    # deux longues réglettes : un filet de lumière droit sur la laque et le chrome
    for x,c,p in((CX-UT[0]*.95,'#ffe6c8',340),(CX+UT[0]*1.0,'#c4d8ff',300)):q=lampe(x,-9,CZ,p*f,c,type='AREA',taille=1,cible=(CX,0,CZ));q.data.shape='RECTANGLE';q.data.size=.5;q.data.size_y=UT[1]*1.3
    if jour:
        for r in range(RAN):z=z1-(z1-z0)/RAN*r-.12;o=lampe((x0+x1)/2,.75,z,90*(x1-x0)/10.6,'#fff0d8',type='AREA',taille=1);o.data.shape='RECTANGLE';o.data.size=x1-x0-.4;o.data.size_y=.5
def cam():
    D=30;o=camera((CX,-D,CZ+.55),(CX,0,CZ+.55),lens=50);c=o.data;c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=36*D/VUE[0];c.shift_y=-.55/VUE[0];return o
def reperes(o):
    s=bpy.context.scene;R={};s.render.resolution_x=1840;s.render.resolution_y=round(1840*VUE[1]/VUE[0])
    for k,(a,b) in REP.items():
        p,q=[world_to_camera_view(s,o,Vector(v)) for v in(a,b)];R[k]=[round(v,5) for v in(p.x,1-p.y,q.x-p.x,p.y-q.y)]
    u=[world_to_camera_view(s,o,Vector(v)) for v in((0,0,UT[1]),(UT[0],0,0))];R['utile']=[round(v,5) for v in(u[0].x,1-u[0].y,u[1].x-u[0].x,u[0].y-u[1].y)];json.dump(R,open(f'{OUT}/machine_{F}.json','w'))
def prend(nom,e,bord=None,k=1):
    s=bpy.context.scene;W=int((2000 if L_ else 1478)*K*k);H=round(W*VUE[1]/VUE[0]);s.render.resolution_x=W;s.render.resolution_y=H
    s.render.engine='CYCLES';c=s.cycles;c.samples=e;c.use_denoising=True;c.max_bounces=9;c.sample_clamp_indirect=5;c.adaptive_threshold=.03;c.caustics_reflective=c.caustics_refractive=False
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.15;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    s.render.use_border=bool(bord);s.render.use_crop_to_border=bool(bord)
    if bord:
        r=REP;P=[world_to_camera_view(s,s.camera,Vector(v)) for n in bord for v in r[n]];m=.012;s.render.border_min_x=min(p.x for p in P)-m;s.render.border_max_x=max(p.x for p in P)+m;s.render.border_min_y=min(p.y for p in P)-m;s.render.border_max_y=max(p.y for p in P)+m
        J=json.load(open(f'{OUT}/machine_{F}.json'));J['i_'+nom]=[round(v,5) for v in(s.render.border_min_x,1-s.render.border_max_y,s.render.border_max_x-s.render.border_min_x,s.render.border_max_y-s.render.border_min_y)];json.dump(J,open(f'{OUT}/machine_{F}.json','w'))
    s.render.filepath=f'{OUT}/{nom}_{F}.png';bpy.ops.render.render(write_still=True);print('fait',nom,F,flush=True)
if 'fond' in QUOI:batis();o=cam();reperes(o);prend('fond',ECH)
if 'touches' in QUOI:batis(touche=True);o=cam();prend('touches',ECH,['t1','tOK'])
if 'trappe' in QUOI:batis(ouvre=True);o=cam();prend('trappe',ECH,['trappe'])
if 'nuit' in QUOI:batis(False);o=cam();prend('nuit',ECH//2,None,.6)
