"""Les objets du téléphone, calculés avec Blender (Cycles) : roue du treuil, fourche de la catapulte, cinq munitions.
   python3 objets.py nom taille échantillons dossier   (noms : roue fourche boulet baril grappe meule ruche)"""
import bpy,sys,math,os
nom,T,S,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];IMG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;TAU=math.tau
def matiere(n,img=None,ech=1,teinte=(1,1,1),rug=.75,metal=0,relief=.4,sat=1,bruit=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=metal
    co=N.new('ShaderNodeTexCoord');ma=N.new('ShaderNodeMapping');ma.inputs['Scale'].default_value=(ech,)*3;L.new(co.outputs['Object'],ma.inputs[0])
    if img:
        t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.join(IMG,img+'.jpg'));t.projection='BOX';t.projection_blend=.25;L.new(ma.outputs[0],t.inputs[0])
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;L.new(t.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*teinte,1);L.new(mx.outputs[2],b.inputs['Base Color']);h=t.outputs[0]
    else:
        t=N.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=7*ech;t.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],t.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*[c*.45 for c in teinte],1);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].color=(*teinte,1);r.color_ramp.elements[1].position=.7;L.new(t.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color']);h=t.outputs[0]
    bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=relief;bu.inputs['Distance'].default_value=.03;L.new(h,bu.inputs['Height']);L.new(bu.outputs[0],b.inputs['Normal']);return m
BOIS=matiere('bois','bois',.9,(1.5,1.2,.95),.7);SOMBRE=matiere('sombre','bois',1.1,(.8,.6,.45),.8);FER=matiere('fer',None,1.4,(.17,.165,.16),.42,.9,.25);PIERRE=matiere('pierre','pierre',.55,(1.15,1.08,1),.9,0,.8);CORDE=matiere('corde',None,3,(.62,.46,.27),.95,0,.8);PAILLE=matiere('paille',None,5,(.78,.5,.16),.9,0,1);NOIR=matiere('noir',None,1,(.02,.015,.01),1)
def fini(o,m,b=.02,lisse=True):
    o.data.materials.clear();o.data.materials.append(m)
    if b:d=o.modifiers.new('b','BEVEL');d.width=b;d.segments=3;d.limit_method='ANGLE'
    if lisse:
        for p in o.data.polygons:p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=False
    return o
def boite(l,m,rot=(0,0,0),e=(1,1,1),b=.02):bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=rot);o=bpy.context.object;o.scale=e;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fini(o,m,b)
def cyl(l,m,r,h,rot=(0,0,0),b=.02,n=48):bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=l,rotation=rot);return fini(bpy.context.object,m,b)
def tore(l,m,R,r,rot=(0,0,0)):bpy.ops.mesh.primitive_torus_add(location=l,rotation=rot,major_radius=R,minor_radius=r,major_segments=72,minor_segments=14);return fini(bpy.context.object,m,0)
def tour(prof,m,l=(0,0,0),rot=(0,0,0),n=64):
    """solide de révolution autour de Z ; prof = [(rayon,z)…]"""
    V=[];F=[]
    for i in range(n):
        a=i*TAU/n
        for r,z in prof:V.append((r*math.cos(a),r*math.sin(a),z))
    k=len(prof)
    for i in range(n):
        for j in range(k-1):F.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1))
    me=bpy.data.meshes.new('t');me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new('t',me);sc.collection.objects.link(o);o.location=l;o.rotation_euler=rot;return fini(o,m,0)
def clou(x,z,y,r=.028):bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,z),segments=20,ring_count=12);fini(bpy.context.object,FER,0)
X90=(math.pi/2,0,0);cadre=2.6;haut=0
if nom=='roue':
    for i in range(8):# jante en huit pièces de bois
        a=i*TAU/8;n=10;V=[];F=[];e=.004
        for k in range(n+1):
            q=a+e+(TAU/8-2*e)*k/n
            for r in(.70,.90):
                for y in(-.11,.11):V.append((r*math.cos(q),y,r*math.sin(q)))
        for k in range(n):
            c=k*4;d=c+4;F+=[(c,c+1,d+1,d),(c+2,d+2,d+3,c+3),(c,d,d+2,c+2),(c+1,c+3,d+3,d+1)]
        F+=[(0,2,3,1),(n*4,n*4+1,n*4+3,n*4+2)];me=bpy.data.meshes.new('j');me.from_pydata(V,[],F);me.validate();me.update();o=bpy.data.objects.new('j',me);sc.collection.objects.link(o);fini(o,BOIS if i%2 else SOMBRE,.018)
    for i in range(4):
        a=i*TAU/4;d=lambda r:(r*math.cos(a),0,r*math.sin(a));r=(0,-a,0)
        boite((d(.45)[0],-.02,d(.45)[2]),BOIS,r,(.72,.13,.15),.03)
        tour([(.0,.0),(.062,.0),(.062,.05),(.045,.08),(.07,.16),(.082,.25),(.07,.34),(.045,.40),(.055,.43),(.03,.46),(0,.465)],BOIS,(.9*math.cos(a),0,.9*math.sin(a)),(0,math.pi/2-a,0),32)
        boite((d(.80)[0],-.115,d(.80)[2]),FER,r,(.30,.03,.19),.01)
        for k in(-.1,.1):
            for w in(-.055,.055):clou(math.cos(a)*(.80+k)-math.sin(a)*w,math.sin(a)*(.80+k)+math.cos(a)*w,-.135,.02)
    cyl((0,-.03,0),SOMBRE,.27,.42,X90,.04);tore((0,-.2,0),FER,.265,.028,X90);cyl((0,-.25,0),FER,.13,.1,X90,.03);cyl((0,-.31,0),FER,.07,.06,(math.pi/2,0,0),.02,6)
    for i in range(6):clou(.2*math.cos(i*TAU/6+.5),.2*math.sin(i*TAU/6+.5),-.245,.024)
    cadre=2.86
elif nom=='fourche':# deux montants en V sur un fût cerclé de fer, ligatures de corde
    boite((0,0,.75),BOIS,(0,0,0),(.27,.27,1.7),.04);boite((-.47,.12,.36),SOMBRE,(0,.62,0),(.17,.17,1.15),.03);boite((.47,.12,.36),SOMBRE,(0,-.62,0),(.17,.17,1.15),.03)
    for s in(-1,1):
        boite((s*.235,0,1.86),BOIS,(0,s*.33,0),(.19,.2,1.02),.035);x=s*.385
        tour([(0,0),(.12,0),(.135,.03),(.135,.10),(.11,.14),(0,.17)],FER,(x,0,2.29),(0,s*.33,0),40)
        for k in range(5):tore((s*(.322+k*.0125),0,2.08+k*.036),CORDE,.128,.024,(0,s*.33,0))
    for k in range(9):tore((0,0,1.36+k*.043),CORDE,.186,.028)
    for z in(.32,1.24):boite((0,0,z),FER,(0,0,0),(.30,.30,.11),.012);clou(-.09,z,-.16);clou(.09,z,-.16)
    boite((0,-.02,.06),SOMBRE,(0,0,0),(1.5,.34,.2),.04);cadre=2.7;haut=1.21
elif nom=='boulet':
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=1);o=bpy.context.object;fini(o,PIERRE,0);t=bpy.data.textures.new('n','VORONOI');t.noise_scale=.75;d=o.modifiers.new('d','DISPLACE');d.texture=t;d.strength=.16;cadre=2.3
elif nom=='baril':
    o=tour([(0,-.95),(.70,-.95),(.70,-.9),(.80,-.55),(.86,0),(.80,.55),(.70,.95),(.64,.95),(.64,.88),(0,.88)],BOIS)
    for z,r in((-.78,.755),(-.36,.845),(.36,.845),(.78,.755)):tour([(r-.01,z-.075),(r+.018,z-.075),(r+.018,z+.075),(r-.01,z+.075)],FER)
    for i in range(18):
        a=i*TAU/18;boite((.862*math.cos(a),.862*math.sin(a),0),NOIR,(0,0,a),(.02,.012,.5),0)
    c=bpy.data.curves.new('m','CURVE');c.dimensions='3D';c.bevel_depth=.045;s=c.splines.new('BEZIER');s.bezier_points.add(2)
    for p,q in zip(s.bezier_points,((.1,-.1,.88),(.25,-.25,1.2),(.62,-.3,1.22))):p.co=q;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new('m',c);sc.collection.objects.link(o);c.materials.append(CORDE);e=bpy.data.materials.new('e');e.use_nodes=True;e.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.35,.05,1);e.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=9;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=.1,location=(.65,-.3,1.22));fini(bpy.context.object,e,0);cadre=2.75;haut=.13
elif nom=='grappe':
    for i,(x,y,z,r) in enumerate(((-.52,0,-.35,.5),(.5,.05,-.42,.47),(.02,-.12,.42,.52),(-.02,.6,-.05,.45),(.62,.35,.36,.34),(-.62,.3,.42,.36))):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=r,location=(x,y,z),rotation=(i,i*2,0));o=bpy.context.object;fini(o,PIERRE,0);t=bpy.data.textures.new('n%d'%i,'VORONOI');t.noise_scale=.4;d=o.modifiers.new('d','DISPLACE');d.texture=t;d.strength=.1
    cadre=2.3
elif nom=='meule':
    tour([(.2,-.24),(.93,-.24),(1,-.17),(1,.17),(.93,.24),(.2,.24),(.2,-.24)],PIERRE,(0,0,0),(math.pi/2,0,.55))
    for i in range(12):
        a=i*TAU/12;o=boite((0,0,0),matiere('r%d'%i,'pierre',.6,(.3,.27,.24),1),(0,0,0),(.62,.03,.03),.0);o.parent=None
        import mathutils as M;R=M.Euler((0,0,.55)).to_matrix()@M.Euler((math.pi/2,0,0)).to_matrix();v=R@M.Vector((.58*math.cos(a),.58*math.sin(a),.24));o.location=v;o.rotation_euler=(R@M.Euler((0,0,a+.35)).to_matrix()).to_euler()
    cadre=2.3
elif nom=='ruche':
    P=[(0,-.95),(.8,-.95)];n=9
    for k in range(n):
        z=-.95+k*.2;r=.86*math.sqrt(max(0.02,1-((k+.2)/n)**2.4));tore((0,0,z+.1),PAILLE,max(.02,r-.02),.115);P.append((r,z+.1))
    P.append((0,.95));tour(P,PAILLE);cyl((0,-.84,-.62),NOIR,.17,.3,X90,.02);tore((0,-.96,-.62),PAILLE,.19,.05,X90);cadre=2.35;haut=-.03
# caméra, lumière, fond transparent
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.type='PERSP';cam.lens=85
D=cadre/2/math.tan(cam.angle/2);el=0 if nom in('roue','fourche') else .32
co.location=(0,-D*math.cos(el),haut+D*math.sin(el));co.rotation_euler=(math.pi/2-el,0,0)
def lampe(l,e,t,c):
    d=bpy.data.lights.new('l','AREA');d.energy=e;d.size=t;d.color=c;o=bpy.data.objects.new('l',d);sc.collection.objects.link(o);o.location=l;import mathutils as M;o.rotation_euler=(M.Vector((0,0,haut))-M.Vector(l)).to_track_quat('-Z','Y').to_euler()
if nom=='roue':lampe((-1,-6,3),420,5,(1,.95,.86));lampe((2,-5,-3),160,5,(.8,.9,1))
else:lampe((-3.5,-4.5,4.5),520,2.2,(1,.93,.82));lampe((4.5,-3,1),130,4,(.7,.84,1));lampe((1,4,4),300,3,(1,.9,.75))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.7,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
sc.render.engine='CYCLES';sc.cycles.samples=S;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.render.resolution_x=T;sc.render.resolution_y=T;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.25;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.filepath=os.path.join(OUT,nom+'.png');bpy.ops.render.render(write_still=True)
