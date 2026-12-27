"""Outils communs de modélisation (Blender en module Python, rendu Cycles)."""
import bpy,math,random
from mathutils import Matrix,Vector
from contextlib import contextmanager
R=random.Random(7);PI=math.pi
def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear();PILE[:]=[Matrix()]
MATS={};PILE=[Matrix()]
@contextmanager
def at(x=0,y=0,rot=0,z=0,s=1):
    PILE.append(PILE[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rot),4,'Z')@Matrix.Scale(s,4));yield;PILE.pop()
def lin(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple((v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4) for v in c)+(1,)
def mat(nom,col='#888888',ru=.5,me=0,em=0,trans=0,coat=0,sheen=0,bump=0,bs=40,tex=None,ior=1.45,var=0,sss=0):
    if nom in MATS:return MATS[nom]
    m=bpy.data.materials.new(nom);MATS[nom]=m
    m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=lin(col);I['Roughness'].default_value=ru;I['Metallic'].default_value=me;I['IOR'].default_value=ior
    I['Transmission Weight'].default_value=trans;I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.08;I['Sheen Weight'].default_value=sheen
    if sss:I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(.12,.05,.03);I['Subsurface Scale'].default_value=.6
    if em:I['Emission Color'].default_value=lin(col);I['Emission Strength'].default_value=em
    co=N.new('ShaderNodeTexCoord')
    if bump or var:
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=bs;n.inputs['Detail'].default_value=6;L.new(co.outputs['Object'],n.inputs['Vector'])
        if bump:
            u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.02;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],I['Normal'])
        if var:
            r=N.new('ShaderNodeValToRGB');c=lin(col);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7
            r.color_ramp.elements[0].color=tuple(v*(1-var) for v in c[:3])+(1,);r.color_ramp.elements[1].color=tuple(min(1,v*(1+var)) for v in c[:3])+(1,);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],I['Base Color'])
    if tex:tex(N,L,b,co)
    return m
def bois(nom,c1,c2,ru=.35,coat=.4,ech=1,axe=0):
    """bois veiné, fil le long de l'axe x (0) ou y (1)"""
    def f(N,L,b,co):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2*ech,14*ech,14*ech) if axe==0 else(14*ech,1.2*ech,14*ech);L.new(co.outputs['Object'],mp.inputs['Vector'])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.6;n.inputs['Detail'].default_value=8;n.inputs['Distortion'].default_value=1.2;L.new(mp.outputs[0],n.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.68
        L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.12;u.inputs['Distance'].default_value=.01;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c1,ru,coat=coat,tex=f)
def image(nom,fichier,ru=.8,sheen=0,bump=.1):
    def f(N,L,b,co):
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(fichier);L.new(co.outputs['UV'],i.inputs['Vector']);L.new(i.outputs[0],b.inputs['Base Color'])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=160;L.new(co.outputs['Object'],n.inputs['Vector']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.01;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,'#888888',ru,sheen=sheen,tex=f)
def pose(ob,m,bev=0,lisse=True,sub=0,seg=3):
    ob.matrix_world=PILE[-1]@ob.matrix_basis
    if m:ob.data.materials.clear();ob.data.materials.append(m)
    if bev:
        q=ob.modifiers.new('b','BEVEL');q.width=bev;q.segments=seg;q.limit_method='ANGLE'
    if sub:q=ob.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    if lisse:
        for p in ob.data.polygons:p.use_smooth=True
        if bev:ob.modifiers.new('n','WEIGHTED_NORMAL').keep_sharp=True
    return ob
def objet(nom,verts,faces):
    me=bpy.data.meshes.new(nom);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(nom,me);bpy.context.scene.collection.objects.link(o);return o
def box(x,y,z,w,d,h,m,bev=.015,rot=(0,0,0),lisse=True,sub=0):
    """z = bas de la boîte"""
    a,b,c=w/2,d/2,h/2;V=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
    o=objet('box',V,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    o.matrix_basis=Matrix.Translation((x,y,z+c))@Matrix.Rotation(math.radians(rot[2]),4,'Z')@Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X')
    return pose(o,m,min(bev,min(w,d,h)*.49),lisse,sub)
def coussin(x,y,z,w,d,h,m,rot=(0,0,0),e=.32):
    return pose_c(box(x,y,z,w,d,h,m,min(w,d,h)*e,rot))
def pose_c(o):
    o.modifiers['b'].segments=5;return o
def tour(profil,x,y,z,m,n=48,rot=(0,0,0),ech=(1,1,1),sub=0):
    """solide de révolution : profil = [(rayon, hauteur)…]"""
    V=[];F=[];k=len(profil)
    for i in range(n):
        a=i/n*2*PI
        for r,h in profil:V.append((r*math.cos(a),r*math.sin(a),h))
    for i in range(n):
        j=(i+1)%n
        for q in range(k-1):F.append((i*k+q,j*k+q,j*k+q+1,i*k+q+1))
    o=objet('tour',V,F);bpy.context.view_layer.objects.active=o
    import bmesh;bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
    from mathutils import Euler
    o.matrix_basis=Matrix.LocRotScale(Vector((x,y,z)),Euler([math.radians(v) for v in rot]),Vector(ech))
    for p in o.data.polygons:p.use_smooth=True
    o.data.set_sharp_from_angle(angle=math.radians(38));return pose(o,m,0,False,sub)
def cyl(x,y,z,r,h,m,r2=None,n=40,bev=.01,rot=(0,0,0)):
    r2=r if r2 is None else r2;b=min(bev,h*.4,max(r,r2)*.4);return tour([(0,0),(max(0,r-b),0),(r,b),(r2,h-b),(max(0,r2-b),h),(0,h)],x,y,z,m,n,rot)
def boule(x,y,z,r,m,ech=(1,1,1),rot=(0,0,0),n=40):
    return tour([(r*math.sin(i/20*PI),-r*math.cos(i/20*PI)) for i in range(21)],x,y,z,m,n,rot,ech)
def tube(pts,r,m,ferme=False,res=8,rs=None):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.resolution_u=res;c.use_fill_caps=True;s=c.splines.new('NURBS' if len(pts)>2 else 'POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=rs[i] if rs else 1
    if len(pts)>2:s.order_u=min(4,len(pts));s.use_endpoint_u=not ferme
    s.use_cyclic_u=ferme
    o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);o.matrix_world=PILE[-1].copy();c.materials.append(m);return o
def plan(x,y,z,w,d,m,rot=0):
    a,b=w/2,d/2;o=objet('plan',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0)],[(0,1,2,3)]);u=o.data.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):u.data[i].uv=q
    o.matrix_basis=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rot),4,'Z');return pose(o,m,0,False)
def forme(pts,h,m,x=0,y=0,z=0,bev=.02,rot=(0,0,0)):
    """contour plat extrudé"""
    n=len(pts);V=[(a,b,0) for a,b in pts]+[(a,b,h) for a,b in pts];F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    o=objet('forme',V,F);from_=Matrix.Rotation;o.matrix_basis=Matrix.Translation((x,y,z))@from_(math.radians(rot[2]),4,'Z')@from_(math.radians(rot[1]),4,'Y')@from_(math.radians(rot[0]),4,'X');return pose(o,m,bev)
def lampe(x,y,z,w,col='#ffb468',r=.15,type='POINT',taille=1,cible=None,cam=False):
    l=bpy.data.lights.new('l',type);l.energy=w;l.color=lin(col)[:3]
    if type=='AREA':l.shape='DISK';l.size=taille
    elif type=='SUN':l.angle=math.radians(taille)
    else:l.shadow_soft_size=r
    o=bpy.data.objects.new('l',l);bpy.context.scene.collection.objects.link(o);o.matrix_world=PILE[-1]@Matrix.Translation((x,y,z))
    if cible is not None:
        p=o.matrix_world.translation;o.matrix_world=Matrix.Translation(p)@(Vector(cible)-p).to_track_quat('-Z','Y').to_matrix().to_4x4()
    o.visible_camera=cam;return o
def ciel(col,f):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=lin(col);b.inputs[1].default_value=f
def camera(p,cible,lens=50,ortho=None,haut='Y'):
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);bpy.context.scene.collection.objects.link(o)
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    o.matrix_world=Matrix.Translation(p)@(Vector(cible)-Vector(p)).to_track_quat('-Z','Y').to_matrix().to_4x4();bpy.context.scene.camera=o;return o
def rend(f,w,h,spp=64,expo=0,look='AgX - Medium High Contrast',alpha=False,fmt=None):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=spp;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=24;c.diffuse_bounces=5;c.glossy_bounces=5;c.transparent_max_bounces=16;c.adaptive_threshold=.02;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False
    s.render.resolution_x=w;s.render.resolution_y=h;s.view_settings.view_transform='AgX';s.view_settings.look=look;s.view_settings.exposure=expo;s.render.film_transparent=alpha
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if alpha else 'RGB';s.render.filepath=f;s.render.use_persistent_data=True;bpy.ops.render.render(write_still=True)

# ---------- ajouts pour le karaoké des bruitages : calques découpés et repères ----------
import json,os
from bpy_extras.object_utils import world_to_camera_view
def boite_ecran(objs,W,H,marge=10):
    """rectangle en pixels (x, y depuis le haut, l, h) qui contient les objets vus par la caméra"""
    s=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get();xs=[];ys=[]
    for o in objs:
        e=o.evaluated_get(dg)
        try:me=e.to_mesh()
        except Exception:me=None
        P=[e.matrix_world@v.co for v in me.vertices] if me and len(me.vertices) else [e.matrix_world@Vector(c) for c in e.bound_box]
        for p in P:
            c=world_to_camera_view(s,s.camera,p);xs.append(c.x);ys.append(c.y)
        if me:e.to_mesh_clear()
    x0=max(0,int(min(xs)*W)-marge);x1=min(W,int(max(xs)*W)+marge+1);y0=max(0,int((1-max(ys))*H)-marge);y1=min(H,int((1-min(ys))*H)+marge+1)
    return x0,y0,x1-x0,y1-y0
def point_ecran(p,W,H):
    s=bpy.context.scene;c=world_to_camera_view(s,s.camera,Vector(p));return [round(c.x*W,1),round((1-c.y)*H,1)]
def visibles():
    return [o for o in bpy.context.scene.objects if o.type in('MESH','CURVE')]
def rend_fond(f,W,H,caches,spp=128,expo=0,look='AgX - Medium High Contrast',ombres=()):
    """le décor sans les calques ; ceux de « ombres » restent là pour leur ombre, sans être vus"""
    for o in caches:o.visible_camera=False;o.hide_render=o not in ombres
    s=bpy.context.scene;s.render.use_border=False
    rend(f,W,H,spp,expo,look)
    for o in caches:o.visible_camera=True;o.hide_render=False
def rend_calque(f,W,H,objs,spp=96,expo=0,look='AgX - Medium High Contrast',marge=10,sans=()):
    """un calque : seuls « objs » sont vus, le reste éclaire et fait de l'ombre ; rend le rectangle [x,y,l,h]"""
    T=visibles();avant={o:(o.visible_camera,o.hide_render) for o in T}
    for o in T:o.visible_camera=o in objs
    for o in sans:o.hide_render=True
    x,y,l,h=boite_ecran(objs,W,H,marge);s=bpy.context.scene;r=s.render
    r.use_border=True;r.use_crop_to_border=True;r.border_min_x=x/W;r.border_max_x=(x+l)/W;r.border_min_y=1-(y+h)/H;r.border_max_y=1-y/H
    rend(f,W,H,spp,expo,look,alpha=True)
    r.use_border=False
    for o,(a,b) in avant.items():o.visible_camera=a;o.hide_render=b
    return [x,y,l,h]
def deforme(o,force=.05,taille=.5,graine=0):
    """bosses douces, pour la neige et tout ce qui n'est pas parfait"""
    t=bpy.data.textures.new('bosses','CLOUDS');t.noise_scale=taille;t.noise_depth=2
    m=o.modifiers.new('d','DISPLACE');m.texture=t;m.strength=force;m.texture_coords='GLOBAL';m.mid_level=.5;return o

# ---------- ajouts pour Le fantôme de la maison ----------
def tore(x,y,z,R,r,m,rot=(0,0,0),n=48,k=14,ech=(1,1,1)):
    """anneau d'axe z"""
    from mathutils import Euler
    V=[];F=[]
    for i in range(n):
        a=i/n*2*PI
        for j in range(k):
            b=j/k*2*PI;V.append(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b)))
    for i in range(n):
        i2=(i+1)%n
        for j in range(k):F.append((i*k+j,i2*k+j,i2*k+(j+1)%k,i*k+(j+1)%k))
    o=objet('tore',V,F);o.matrix_basis=Matrix.LocRotScale(Vector((x,y,z)),Euler([math.radians(v) for v in rot]),Vector(ech))
    for p in o.data.polygons:p.use_smooth=True
    return pose(o,m,0,False)
def grille(nx,ny,f,m,lisse=True,ep=0):
    """surface : f(u,v) -> (x,y,z), u et v de 0 à 1 ; ep : épaisseur (tissu)"""
    V=[f(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)];F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    o=pose(objet('grille',V,F),m,0,lisse)
    if ep:q=o.modifiers.new('e','SOLIDIFY');q.thickness=ep
    return o
def raye(nom,c1,c2,larg=.12,ru=.85,axe=0):
    """papier peint à rayures verticales, avec un grain"""
    def f(N,L,b,co):
        w=N.new('ShaderNodeTexWave');w.wave_type='BANDS';w.bands_direction='X' if axe==0 else 'Y';w.inputs['Scale'].default_value=1/larg/2;w.inputs['Distortion'].default_value=0;L.new(co.outputs['Object'],w.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.44;r.color_ramp.elements[1].position=.56;r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);L.new(w.outputs[0],r.inputs[0])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector'])
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.55;L.new(r.outputs[0],mx.inputs[6]);L.new(n.outputs[0],mx.inputs[7]);L.new(mx.outputs[2],b.inputs['Base Color'])
    return mat(nom,c1,ru,tex=f)
def marbre(nom,c1,c2,ru=.18,ech=3):
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=ech;n.inputs['Detail'].default_value=10;n.inputs['Distortion'].default_value=2.4;L.new(co.outputs['Object'],n.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.42;r.color_ramp.elements[1].position=.6;r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return mat(nom,c1,ru,coat=.6,tex=f)
