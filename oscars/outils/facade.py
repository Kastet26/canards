"""Façades de machines pour les tablettes (scanner/, ascenseur/) : tôle percée, cadres, textes en relief, repères de chaque pièce pour la page.
   Le plan de la façade est y = 0, on la regarde depuis -y. Une image déborde de sa zone utile, pour les autres formats d'écran.
     f=Facade(sortie,'L',utile=(16,10),vue=(18.4,13.6))   f.repere('nom',x0,z0,x1,z1,y)   f.vue3d()   f.prend('fond',ech)   f.prend('voyant',ech,['nom'])"""
import bpy,json,math,os
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector,Matrix
from kit import*
POL=os.environ.get('POLICES','/tmp/w')
def texte(s,x,z,t,m,y=0,pol='bebas',e=.02,al='CENTER',b=.004,esp=1):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=t;c.align_x=al;c.align_y='CENTER';c.extrude=e;c.bevel_depth=b;c.space_character=esp;c.font=bpy.data.fonts.load(f'{POL}/{pol}.ttf',check_existing=True);o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m)
    o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(PI/2,4,'X');return o
def lum(nom,c,f):
    m=bpy.data.materials.new(nom);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'].inputs;b['Base Color'].default_value=lin(c);b['Emission Color'].default_value=lin(c);b['Emission Strength'].default_value=f;b['Roughness'].default_value=.4;return m
def email(nom,c,ru=.24,grain=.35,use=.55,sale=(.05,.045,.04,1),grenu=0):
    """la tôle laquée : traces dans le brillant, usure, et une peau légèrement grenue"""
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.3;n.inputs['Detail'].default_value=10;n.inputs['Roughness'].default_value=.7;L.new(co.outputs['Object'],n.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.35;r.inputs[2].default_value=.75;r.inputs[3].default_value=ru*.55;r.inputs[4].default_value=ru+grain*.5;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
        v=N.new('ShaderNodeTexNoise');v.inputs['Scale'].default_value=5;v.inputs['Detail'].default_value=14;v.inputs['Roughness'].default_value=.78;L.new(co.outputs['Object'],v.inputs[0]);q=N.new('ShaderNodeMapRange');q.inputs[1].default_value=.66;q.inputs[2].default_value=.74;q.inputs[4].default_value=use;L.new(v.outputs[0],q.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=lin(c);x.inputs[7].default_value=sale;L.new(q.outputs[0],x.inputs[0]);L.new(x.outputs[2],b.inputs['Base Color'])
        w=N.new('ShaderNodeTexNoise');w.inputs['Scale'].default_value=60 if grenu else .6;L.new(co.outputs['Object'],w.inputs[0]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=grenu or .12;u.inputs['Distance'].default_value=.008 if grenu else .12;L.new(w.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c,ru,coat=0 if grenu else .6,tex=f)
def brosse(nom,c='#aeb2b8',ru=.3,vertical=False,force=.08):
    def f(N,L,b,co):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(60,60,1.5) if vertical else(1.5,60,60);L.new(co.outputs['Object'],mp.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2;n.inputs['Detail'].default_value=8;L.new(mp.outputs[0],n.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[3].default_value=ru*.6;r.inputs[4].default_value=ru*1.6;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=force;u.inputs['Distance'].default_value=.01;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c,ru,1,tex=f)
def cadre(x0,z0,x1,z1,e,m,y=-.10,p=.22,bev=.05):
    """un encadrement en saillie autour d'un trou"""
    box((x0+x1)/2,y+p/2,z1,x1-x0+2*e,p,e,m,bev);box((x0+x1)/2,y+p/2,z0-e,x1-x0+2*e,p,e,m,bev);box(x0-e/2,y+p/2,z0-e*.5,e,p,z1-z0+e,m,bev);box(x1+e/2,y+p/2,z0-e*.5,e,p,z1-z0+e,m,bev)
def arrondi(x0,z0,x1,z1,r,n=10):
    P=[]
    for cx,cz,a0 in((x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180),(x1-r,z0+r,270)):
        for i in range(n+1):a=math.radians(a0+90*i/n);P.append((cx+r*math.cos(a),cz+r*math.sin(a)))
    return P
def anneau(x0,z0,x1,z1,r,e,m,y=-.1,p=.2,bev=.03):
    """un cadre aux coins arrondis : l'intérieur a pour rayon r, l'épaisseur est e"""
    A=arrondi(x0,z0,x1,z1,r);B=arrondi(x0-e,z0-e,x1+e,z1+e,r+e);n=len(A);V=[(a,0,b) for a,b in A]+[(a,0,b) for a,b in B]+[(a,p,b) for a,b in A]+[(a,p,b) for a,b in B];F=[]
    for i in range(n):j=(i+1)%n;F+=[(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),(n+i,n+j,3*n+j,3*n+i),(i,2*n+i,2*n+j,j)]
    o=objet('anneau',V,F);import bmesh as bm_;b=bm_.new();b.from_mesh(o.data);bm_.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free();o.matrix_basis=Matrix.Translation((0,y,0));return pose(o,m,bev)
def plaque(x0,z0,x1,z1,r,m,y=0,p=.05,bev=.01,lisse=True):
    """une plaque aux coins arrondis, sa face avant en y"""
    A=arrondi(x0,z0,x1,z1,r);n=len(A);o=objet('plaque',[(a,0,b) for a,b in A]+[(a,p,b) for a,b in A],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]);import bmesh as bm_;b=bm_.new();b.from_mesh(o.data);bm_.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free();o.matrix_basis=Matrix.Translation((0,y,0));return pose(o,m,bev,lisse)
def tole(trous,m,x0,z0,x1,z1,ep=.09):
    """la façade percée : une grille de panneaux, sauf dans les trous (rectangles)"""
    X=sorted({x0,x1,*[t[0] for t in trous],*[t[2] for t in trous]});Z=sorted({z0,z1,*[t[1] for t in trous],*[t[3] for t in trous]});n=len(X);V=[(x,0,z) for z in Z for x in X];F=[]
    for j in range(len(Z)-1):
        for i in range(n-1):
            a,b=(X[i]+X[i+1])/2,(Z[j]+Z[j+1])/2
            if not any(t[0]<a<t[2] and t[1]<b<t[3] for t in trous):F.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
    o=objet('tole',V,F);o.data.materials.append(m);q=o.modifiers.new('s','SOLIDIFY');q.thickness=ep;return o
def vis(x,z,m,noir,y=-.05,r=.08,a=35):cyl(x,y,z,r,.05,m,rot=(90,0,0),n=24);box(x,y-.055,z-.012,r*1.45,.01,.024,noir,.002,(0,a,0))
def piece(utile,f=1.,chaud='#d9925a',froid='#5a78c8',fort=1.):
    """la pièce autour, que le métal reflète : chaude d'un côté, froide de l'autre"""
    CX,CZ=utile[0]/2,utile[1]/2;w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;bg=N['Background'];bg.inputs[1].default_value=1.15*f
    co=N.new('ShaderNodeTexCoord');se=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Generated'],se.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.4;n.inputs['Detail'].default_value=2;L.new(co.outputs['Generated'],n.inputs[0]);a=N.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=.55;L.new(se.outputs['X'],a.inputs[0]);L.new(n.outputs[0],a.inputs[2]);r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.12;e[0].color=lin(chaud);e[1].position=.9;e[1].color=lin(froid);q=e.new(.42);q.color=lin('#3a2a2c');q=e.new(.6);q.color=lin('#141a28');L.new(a.outputs[0],r.inputs[0]);L.new(r.outputs[0],bg.inputs[0])
    for q in(lampe(CX-9,-12,CZ+9,2600*f*fort,'#ffdcb4',type='AREA',taille=5,cible=(CX,0,CZ)),lampe(CX+11,-14,CZ+5,1500*f*fort,'#b4ccff',type='AREA',taille=5,cible=(CX,0,CZ)),lampe(CX,-16,CZ-8,420*f*fort,'#ffa87a',type='AREA',taille=6,cible=(CX,0,CZ))):q.visible_glossy=False
    for x,c,p in((CX-utile[0]*.95,'#ffe6c8',340),(CX+utile[0]*1.0,'#c4d8ff',300)):q=lampe(x,-9,CZ,p*f*fort,c,type='AREA',taille=1,cible=(CX,0,CZ));q.data.shape='RECTANGLE';q.data.size=.5;q.data.size_y=utile[1]*1.3
class Facade:
    def __init__(s,sortie,format,utile,vue,larg=2000):
        s.OUT=os.path.abspath(sortie);os.makedirs(s.OUT,exist_ok=True);s.F=format;s.U=utile;s.V=vue;s.W=larg;s.R={}
    def repere(s,nom,x0,z0,x1,z1,y=0):s.R[nom]=[(x0,y,z1),(x1,y,z0)]
    def vue3d(s,D=30,dz=.55):
        CX,CZ=s.U[0]/2,s.U[1]/2;o=camera((CX,-D,CZ+dz),(CX,0,CZ+dz));c=o.data;c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=36*D/s.V[0];c.shift_y=-dz/s.V[0];s.cam=o
        b=bpy.context.scene;b.render.resolution_x=s.W;b.render.resolution_y=round(s.W*s.V[1]/s.V[0]);bpy.context.view_layer.update();J=s.lis()
        for k,(p,q) in s.R.items():
            p,q=[world_to_camera_view(b,o,Vector(v)) for v in(p,q)];J[k]=[round(v,5) for v in(p.x,1-p.y,q.x-p.x,p.y-q.y)]
        p,q=[world_to_camera_view(b,o,Vector(v)) for v in((0,0,s.U[1]),(s.U[0],0,0))];J['utile']=[round(v,5) for v in(p.x,1-p.y,q.x-p.x,p.y-q.y)];J['ar']=round(s.V[0]/s.V[1],5);s.ecris(J)
    def lis(s):
        p=f'{s.OUT}/places_{s.F}.json';return json.load(open(p)) if os.path.exists(p) else {}
    def ecris(s,J):json.dump(J,open(f'{s.OUT}/places_{s.F}.json','w'))
    def prend(s,nom,ech,bord=None,k=1,expo=.15,marge=.012,rebonds=9):
        b=bpy.context.scene;W=int(s.W*k);b.render.resolution_x=W;b.render.resolution_y=round(W*s.V[1]/s.V[0]);b.render.engine='CYCLES';c=b.cycles;c.samples=ech;c.use_denoising=True;c.max_bounces=rebonds;c.sample_clamp_indirect=5;c.adaptive_threshold=.03;c.caustics_reflective=c.caustics_refractive=False
        b.view_settings.view_transform='AgX';b.view_settings.look='AgX - Medium High Contrast';b.view_settings.exposure=expo;b.render.image_settings.file_format='PNG';b.render.image_settings.color_mode='RGB';b.render.use_border=bool(bord);b.render.use_crop_to_border=bool(bord)
        if bord:
            P=[world_to_camera_view(b,s.cam,Vector(v)) for n in bord for v in s.R[n]];x0,x1,y0,y1=min(p.x for p in P)-marge,max(p.x for p in P)+marge,min(p.y for p in P)-marge,max(p.y for p in P)+marge;b.render.border_min_x,b.render.border_max_x,b.render.border_min_y,b.render.border_max_y=x0,x1,y0,y1
            J=s.lis();J['i_'+nom]=[round(v,5) for v in(x0,1-y1,x1-x0,y1-y0)];s.ecris(J)
        b.render.filepath=f'{s.OUT}/{nom}_{s.F}.png';bpy.ops.render.render(write_still=True);print('fait',nom,s.F,flush=True)
