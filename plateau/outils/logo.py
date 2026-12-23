"""Le logo en relief de l'émission, or et bleu nuit, sur fond transparent. python logo.py police.ttf sortie.png"""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from mathutils import Matrix;from kit import *
vide();S=bpy.context.scene;F=bpy.data.fonts.load(sys.argv[1]);W=int(os.environ.get('L','1800'));SPP=int(os.environ.get('SPP','96'))
or_=mat('or','#f0a92c',.2,me=1);cote=mat('cote','#0b1f6e',.25,me=.4,coat=1);blanc=mat('blanc','#f3f6ff',.18,me=.0,coat=1);liser=mat('liser','#ffd98a',.12,me=1)
def texte(t,x,y,z,taille,ep,bi,front,side,larg=None):
    out=[]
    for off,e,b,m,zz in((.0,ep,bi,front,z),):
        c=bpy.data.curves.new('t','FONT');c.body=t;c.font=F;c.size=taille;c.extrude=e;c.bevel_depth=b;c.bevel_resolution=4;c.align_x='CENTER';c.space_character=.97;c.materials.append(m);c.materials.append(side)
        o=bpy.data.objects.new('t',c);S.collection.objects.link(o);o.matrix_world=Matrix.Translation((x,y,zz))
        bpy.context.view_layer.update();d=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();
        me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);n=bpy.data.objects.new('m',me);S.collection.objects.link(n);n.matrix_world=Matrix.Translation((x,y,zz))
        me.materials.clear();me.materials.append(m);me.materials.append(side)
        for p in me.polygons:
            nz=p.normal.z;p.material_index=0 if nz>.35 else 1;p.use_smooth=False
        out.append(n)
    return out
# contour bleu nuit épais derrière, lettres d'or devant
texte('PLATEAU',0,-1.02,-.22,2.5,.10,.13,cote,cote);texte('PLATEAU',0,-1.02,.10,2.5,.16,.035,or_,liser)
texte('LE GRAND',-.9,.80,-.16,1.24,.08,.09,cote,cote);texte('LE GRAND',-.9,.80,.08,1.24,.11,.02,blanc,liser)
ciel('#8fa8ff',.25)
def sb(x,y,z,l,h,w,col):
    o=lampe(x,y,z,w,col,type='AREA',cible=(0,0,0));o.data.shape='RECTANGLE';o.data.size=l;o.data.size_y=h
sb(0,6,5,14,1.6,900,'#fff2d8');sb(0,-6,4,14,1.0,420,'#ffd59a');sb(-8,1,5,1.5,7,500,'#ffffff');sb(8,2,4,1.2,7,420,'#9db8ff');sb(0,1.5,11,9,1.2,260,'#ffffff')
c=camera((0,-3.2,12.5),(0,-.05,0),58);S.camera=c;rend(sys.argv[2],W,int(W*.46),SPP,0.25,alpha=True)
