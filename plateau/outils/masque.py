"""Les montants et cerclages en métal devant les cuves de la finale : un masque blanc sur noir, pour que le liquide passe derrière. python masque.py sortie.png"""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy;from mathutils import Matrix;from kit import *
vide();S=bpy.context.scene;m=mat('b','#ffffff',.5,em=1);XC,YC,RC,ZC0,ZC1=4.92,1.0,.92,1.12,4.86
def arc(r,l,h,z):
    n=60;V=[];F=[]
    for i in range(n+1):
        a=PI+PI*i/n;c,s=math.cos(a),math.sin(a)
        for rr,zz in((r-l/2,z),(r+l/2,z),(r+l/2,z+h),(r-l/2,z+h)):V.append((rr*c,rr*s,zz))
    for i in range(n):
        for q in range(4):F.append((i*4+q,i*4+(q+1)%4,(i+1)*4+(q+1)%4,(i+1)*4+q))
    pose(objet('arc',V,F),m,0,False)
for s in(-1,1):
    with at(s*XC,YC):
        arc(1.01,.18,.12,.98);arc(.99,.14,.16,ZC1-.02)
        for q in(2,3):a=q/4*2*PI+PI/4;cyl(math.cos(a)*1.0,math.sin(a)*1.0,1.05,.032,ZC1-1.03,m,n=14)
        for z in(2.05,2.99,3.93):arc(RC+.012,.03,.045,z)
        for q in range(12):
            a=q/12*2*PI
            if math.sin(a)<=.01:cyl(math.cos(a)*1.02,math.sin(a)*1.02,1.09,.035,.05,m,n=10)
yc,zc,LV,HAUT=-11.0,2.6,17.5,6.95;D=5.5-yc;c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.matrix_world=Matrix.Translation((0,yc,zc))@Matrix.Rotation(PI/2,4,'X');c.sensor_width=36;c.lens=36*D/LV;c.sensor_fit='HORIZONTAL';c.shift_y=(HAUT-LV*9/16/2-zc)/LV
ciel('#000000',0);q=S.cycles;S.render.engine='CYCLES';q.samples=24;S.view_settings.view_transform='Raw';S.render.resolution_x=2048;S.render.resolution_y=1536;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='BW';S.render.filepath=sys.argv[1];bpy.ops.render.render(write_still=True)
