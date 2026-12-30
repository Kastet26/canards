"""La cabine de l'ascenseur, calculée avec Blender : python cabine.py <sortie> <L|P> [fond] [lueur] [allume] [rouge]     ECH=40 ECHELLE=1 POLICES=/tmp/w
   L : tablette couchée, les portes à gauche et les boutons à droite ; P : debout, les portes en haut.
   fond : la cabine éclairée, portes fermées. lueur : seulement la lumière qui entre par les portes ouvertes (la page la teinte). allume : tous les boutons allumés. rouge : le secours."""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
from kit import*
import kit
from facade import*
F=sys.argv[2];QUOI=sys.argv[3:] or['fond'];ECH=int(os.environ.get('ECH',40));L_=F=='L'
f=Facade(sys.argv[1],F,(16,10) if L_ else(10,16),(18.4,13.6) if L_ else(13.6,18.4),int((2000 if L_ else 1478)*float(os.environ.get('ECHELLE',1))))
if L_:POR=(.80,.98,10.10,8.30);AFF=(1.30,8.94,9.60,9.62);PAN=(10.98,1.02,15.46,9.66);LCD=(11.30,8.20,15.14,9.34);G0=(11.63,7.14);PAS=(1.06,1.14);RB=.435;SER=[(11.88,2.02),(13.22,2.02),(14.56,2.02)];SOL=.62
else:POR=(.62,8.02,9.38,14.62);AFF=(1.05,15.12,8.95,15.72);PAN=(.62,.42,9.38,7.28);LCD=(1.0,6.18,9.0,6.98);G0=(1.62,5.36);PAS=(1.62,1.30);RB=.52;SER=[(8.32,5.02),(8.32,3.40),(8.32,1.78)];SOL=None
RANGS=[['10','11','12','13'],['6','7','8','9'],['2','3','4','5'],['-2','-1','0','1']]
def noyer():
    def t(N,L,b,co):
        def bruit(ech,vec,det,dis=0,rug=.55):
            m=N.new('ShaderNodeMapping');m.inputs['Scale'].default_value=vec;L.new(co.outputs['Object'],m.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=ech;n.inputs['Detail'].default_value=det;n.inputs['Distortion'].default_value=dis;n.inputs['Roughness'].default_value=rug;L.new(m.outputs[0],n.inputs[0]);return n.outputs[0]
        g,q=bruit(1.0,(2.1,1,.13),5,2.6),bruit(2,(60,1,1.2),7,.3,.7)     # les grandes flammes du bois, puis le fil
        a=N.new('ShaderNodeMix');a.data_type='FLOAT';a.inputs[0].default_value=.36;L.new(g,a.inputs[2]);L.new(q,a.inputs[3])
        r=N.new('ShaderNodeValToRGB');E=r.color_ramp.elements;E[0].position=.30;E[0].color=lin('#1d0e07');E[1].position=.70;E[1].color=lin('#8a5530');e=E.new(.50);e.color=lin('#4c2815');L.new(a.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return mat('noyer','#4c2815',.30,coat=.8,tex=t)
def marbre():
    def t(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.30;n.inputs['Detail'].default_value=9;n.inputs['Roughness'].default_value=.58;n.inputs['Distortion'].default_value=1.1;L.new(co.outputs['Object'],n.inputs[0])
        r=N.new('ShaderNodeValToRGB');E=r.color_ramp.elements;E[0].position=.485;E[0].color=lin('#0b0c0d');E[1].position=.512;E[1].color=lin('#0d0f10');e=E.new(.50);e.color=lin('#8f8a80');L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return mat('marbre','#101214',.10,coat=.5,tex=t)
def batis(quoi):
    vide();kit.R.seed(6);U=f.U;bois_=noyer();inox=brosse('inox','#b4b8bd',.27,True,.06);porte=brosse('porte','#c0c4c9',.24,True,.05);laiton=brosse('laiton','#c79a4a',.24);laitonp=mat('laitonp','#d8a94e',.12,1);noir=mat('noir','#0b0c0e',.42);mou=mat('mou','#0d0e10',.75);encre=mat('encre','#15171a',.5);verre=mat('verre','#040506',.06,coat=1);bout=mat('bout','#efe9da',.32,coat=.6)
    a,b,c,d=POR;h,g,i_,j_=AFF;p,q,r,s=PAN
    trous=[(a,b,c,d),(h,g,i_,j_)]
    # ---------- les murs : des panneaux de noyer verni entre des baguettes de laiton
    tole(trous,bois_,-6,-6,U[0]+6,U[1]+6,.12)
    BV=(.0,10.56,16.0) if L_ else(-.02,10.02);BH=(8.62 if L_ else 7.66,)
    for x in BV:box(x,-.01,-6,.07,.05,U[1]+12,laitonp,.012)
    if not L_:
        for z in(7.66,-.06,16.1):box(5,-.01,z-.03,24,.05,.06,laitonp,.012)
    else:
        box(5.4,-.01,9.98,30,.05,.06,laitonp,.012)
    if SOL is not None:
        box(8,-7,SOL-.4,60,14,.4,marbre(),.0);box(8,-.05,SOL,60,.10,.26,laiton,.02)     # le sol poli, la plinthe
    # ---------- l'encadrement des portes, et le seuil
    cadre(a,b,c,d,.26,inox,-.20,.32,.04);cadre(a-.26,b-.26,c+.26,d+.26,.05,laitonp,-.10,.2,.015)
    for x0,x1 in((a-.02,a),(c,c+.02)):box((x0+x1)/2,.25,b,.02,.5,d-b,mou,.002)
    # ---------- les portes : acier brossé, un éventail de laiton incrusté
    m=(a+c)/2;y=.30;w=(c-a)/2
    for cote in(-1,1):
        x0,x1=(a-.4,m-.022) if cote<0 else(m+.022,c+.4);box((x0+x1)/2,y+.06,b-.2,x1-x0,.12,d-b+.5,porte,.018)
        box(m+cote*.045,y-.012,b-.2,.03,.03,d-b+.5,mou,.004)
        R1,R2=1.15,5.75 if L_ else 5.1
        for k in range(9):
            t=math.radians(5+k*10.4);lo=R2*(1 if k%2==0 else .80);X0,Z0=m+cote*(.10+R1*math.sin(t)),b+R1*math.cos(t);X1,Z1=m+cote*(.10+lo*math.sin(t)),b+lo*math.cos(t);l=math.hypot(X1-X0,Z1-Z0)
            q_=box(0,0,-l/2,.050 if k%2==0 else .032,.012,l,laitonp,.004);q_.matrix_world=Matrix.Translation(((X0+X1)/2,y-.006,(Z0+Z1)/2))@Matrix.Rotation(cote*t,4,'Y')
            cyl(X1,y-.004,Z1,.075 if k%2==0 else .05,.012,laitonp,rot=(90,0,0),n=24)
        for rr,e in((R1,.05),(R1*.72,.035),(R1*.44,.035)):
            V=[];n=30
            for k in range(n+1):
                t=math.radians(k*90/n)
                for q0 in(rr-e/2,rr+e/2):V.append((m+cote*(.045+q0*math.sin(t)),y-.013,b+q0*math.cos(t)))
            pose(objet('arc',V,[(2*k,2*k+1,2*k+3,2*k+2) for k in range(n)]),laitonp)
    f.repere('porte',a,b,c,d,y)
    # ---------- l'afficheur au-dessus des portes
    cadre(h,g,i_,j_,.09,laiton,-.10,.2,.025);plaque(h-.05,g-.05,i_+.05,j_+.05,.03,verre,.03,.04,0,False);f.repere('affiche',h,g,i_,j_,.03)
    # ---------- la plaque des boutons
    plaque(p,q,r,s,.16,inox,-.07,.09,.02,False);anneau(p,q,r,s,.16,.05,laitonp,-.09,.12,.015)
    for x in(p+.17,r-.17):
        for z in(q+.17,s-.17):vis(x,z,mat('chrome','#e2e4e8',.14,1),noir,-.085,.055,kit.R.random()*180)
    f.repere('panneau',p,q,r,s,-.1);a,b,c,d=LCD;anneau(a,b,c,d,.08,.06,noir,-.13,.1,.02);plaque(a,b,c,d,.08,verre,-.085,.02,0,False);f.repere('lcd',a,b,c,d,-.085)
    jauneR=mat('jauneR','#f2b705',.5);rouge=mat('rougeb','#b5120c',.3,coat=.7)
    def bouton(x,z,R_,cle,t,face,led,force,te,enc=encre):
        cyl(x,-.10,z,R_*1.17,.06,mat('chr','#d9dce0',.16,1),rot=(90,0,0),n=64);cyl(x,-.140,z,R_*1.06,.05,lum('led'+cle,led,force),rot=(90,0,0),n=64)
        tour([(0,.10),(R_*.5,.098),(R_*.80,.085),(R_*.88,.06),(R_*.90,0)],x,-.13,z,face,n=64,rot=(90,0,0))
        if te:texte(t,x,z-.005*R_,R_*te,enc,-.232,'barlow',.004,b=.001,esp=.95)
        f.repere('b_'+cle,x-R_*1.2,z-R_*1.2,x+R_*1.2,z+R_*1.2,-.12)
    ON=quoi=='allume';allu=lum('allu','#ff8a12',1.0);allu.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=lin('#6a3a10');rallu=lum('rallu','#ff0a02',1.0)
    for i,L in enumerate(RANGS):
        for j,t in enumerate(L):
            x,z=G0[0]+j*PAS[0],G0[1]-i*PAS[1]
            if t=='13':
                e=RB*1.36
                for k in range(16):      # le ruban de chantier autour du 13
                    u=-1+2*(k+.5)/16
                bande=lambda x_,z_,l,rot:[box(x_,-.078,z_,l,.012,.11,jauneR,.002,(0,rot,0))]+[box(x_+(-l/2+.09+k*.18)*(1 if rot==0 else 0),-.0855,z_+(0 if rot==0 else(-l/2+.09+k*.18)),.055,.004,.125,noir,.001,(0,38,0)) for k in range(int(l/.18))]
                bande(x,z+e-.055,2*e,0);bande(x,z-e-.055,2*e,0)
                for xx in(x-e,x+e):
                    box(xx,-.078,z-e,.11,.012,2*e,jauneR,.002)
                    for k in range(int(2*e/.18)):box(xx,-.0855,z-e+.04+k*.18,.125,.004,.055,noir,.001,(0,-38,0))
                bouton(x,z,RB*.96,t,t,rallu if ON else rouge,'#ff2a12' if ON else '#3a0604',3.2 if ON else .25,1.12,mat('blancb','#f4efe4',.5))
            else:bouton(x,z,RB,t,t.replace('-','−'),allu if ON else bout,'#ff7a08' if ON else '#8d959c',1.6 if ON else .10,1.30 if len(t)<2 else 1.14)
    for (x,z),k in zip(SER,('alarme','ouvre','ferme')):
        R_=RB*.86;bouton(x,z,R_,k,'',jauneR if k=='alarme' else allu if ON else bout,'#ff7a08' if ON else '#8d959c',1.6 if ON else .10,0);T=R_*.30
        if k=='alarme':   # une cloche
            q_=tour([(0,.52),(.10,.50),(.20,.40),(.24,.20),(.36,.04),(.36,0),(0,0)],0,0,0,encre,n=28);q_.matrix_world=Matrix.Translation((x,-.226,z-R_*.30))@Matrix.Diagonal((R_*1.1,.02,R_*1.1,1));boule(x,-.226,z-R_*.37,R_*.10,encre,(1,.2,1));continue
        for s_ in(-1,1):   # deux flèches
            o_=1 if k=='ouvre' else -1;X=x+s_*R_*.34;V=[(X+s_*o_*T,-.232,z),(X-s_*o_*T*.55,-.232,z+T*1.05),(X-s_*o_*T*.55,-.232,z-T*1.05)];pose(objet('fl',V,[(0,1,2)]),encre)
        box(x,-.232,z-T*1.2,.03,.004,T*2.4,encre,.0)
    if L_:texte('630 KG   8 PERSONNES   1 VACHE',(p+r)/2,q+.26,.25,encre,-.074,'barlow',.003,b=.0005)
    else:texte('630 KG   8 PERSONNES   1 VACHE',(p+r)/2,q+.22,.27,encre,-.074,'barlow',.003,b=.0005)
    # ---------- la lumière
    a,b,c,d=POR
    if quoi=='lueur':
        w_=bpy.data.worlds.new('w');bpy.context.scene.world=w_;w_.use_nodes=True;w_.node_tree.nodes['Background'].inputs[1].default_value=0
        z_=box((a+c)/2,y-.05,b,c-a,.02,d-b,lum('ouverte','#ffffff',8),.0)
        k_=box(U[0]/2,-9,-4,34,.1,U[1]+12,mat('renvoi','#c9c2b8',.9),.0);k_.visible_camera=False
        if L_:k2=box(U[0]/2,-5,13.4,34,9,.1,mat('renvoi','#c9c2b8',.9),.0);k2.visible_camera=False
    elif quoi=='rouge':
        w_=bpy.data.worlds.new('w');bpy.context.scene.world=w_;w_.use_nodes=True;w_.node_tree.nodes['Background'].inputs[0].default_value=(.10,.004,.002,1);w_.node_tree.nodes['Background'].inputs[1].default_value=.10
        lampe((a+c)/2,-3.2,U[1]+2.2,1300,'#ff1a0a',type='AREA',taille=1.4,cible=((a+c)/2,.0,U[1]*.42));lampe(U[0]*.8,-11,U[1]*.55,420,'#ff2a10',type='AREA',taille=3,cible=(U[0]/2,0,U[1]/2))
    else:
        piece(U,1.55,fort=.55)
        for x in(U[0]*.28,U[0]*.80) if L_ else(U[0]*.5,):lampe(x,-4.4,U[1]+3.6,900,'#fff0d8',type='AREA',taille=2.4,cible=(x,.2,U[1]*.40))
    f.vue3d(26,.35)
for q in QUOI:batis(q);f.prend(q,ECH if q!='lueur' else ECH*2,['panneau'] if q=='allume' else None,{'lueur':.6,'rouge':.7}.get(q,1),marge=0,rebonds=6,expo={'lueur':0,'rouge':.3}.get(q,.45))
