"""La table du devin : boule de verre sur son pied de bronze, velours brodé, bougies, calculés avec Blender.
   python decor.py <sortie> L|P fond|lueur|bougie     ECH=48 ECHELLE=1
   L'unité est le rayon de la boule, son centre est l'origine : boule.js sait donc où dessiner l'intérieur. Le ciel reste transparent.
   fond : éclairé par les bougies ; lueur : éclairé par la seule boule (blanche, la page la teinte) ; bougie : une flamme seule."""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy,random
from mathutils import Vector,Matrix
from kit import*
OUT=os.path.abspath(sys.argv[1]);V=sys.argv[2];PASSE=sys.argv[3];ECH=int(os.environ.get('ECH',48));KE=float(os.environ.get('ECHELLE',1));os.makedirs(OUT,exist_ok=True)
CADRE={'L':(6.8,3.9,1.86,320),'P':(2.92,5.1,1.86,440)}[V]   # largeur, hauteur, hauteur au-dessus du centre, pixels par rayon
vide();ciel('#000000',0);R_=random.Random(4);ZT=-1.40
# ---------- matières
def patine(nom,c,fonce,ru=.34,use=.5):
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=10;n.inputs['Roughness'].default_value=.7;L.new(co.outputs['Object'],n.inputs[0])
        ao=N.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.09;ao.samples=6;r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.45;r.inputs[2].default_value=.95;L.new(ao.outputs['AO'],r.inputs[0])
        m=N.new('ShaderNodeMath');m.operation='MULTIPLY_ADD';m.inputs[1].default_value=use;m.inputs[2].default_value=-use*.5;L.new(n.outputs[0],m.inputs[0]);a=N.new('ShaderNodeMath');a.operation='ADD';a.use_clamp=True;L.new(r.outputs[0],a.inputs[0]);L.new(m.outputs[0],a.inputs[1])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=lin(fonce);x.inputs[7].default_value=lin(c);L.new(a.outputs[0],x.inputs[0]);L.new(x.outputs[2],b.inputs['Base Color'])
        q=N.new('ShaderNodeMapRange');q.inputs[3].default_value=ru*1.7;q.inputs[4].default_value=ru*.6;L.new(a.outputs[0],q.inputs[0]);L.new(q.outputs[0],b.inputs['Roughness'])
        u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.22;u.inputs['Distance'].default_value=.02;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c,ru,1,tex=f)
bronze=patine('bronze','#c08a45','#2a1609');or_=patine('or','#e3b259','#5a3510',.28,.3)
def velours(N,L,b,co):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;n.inputs['Detail'].default_value=6;L.new(co.outputs['Object'],n.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.72;r.color_ramp.elements[0].color=lin('#3a0a28');r.color_ramp.elements[1].color=lin('#74163f');L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    f=N.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=240;L.new(co.outputs['Object'],f.inputs[0]);w=N.new('ShaderNodeTexNoise');w.inputs['Scale'].default_value=2.6;w.inputs['Detail'].default_value=3;L.new(co.outputs['Object'],w.inputs[0]);k=N.new('ShaderNodeMath');k.operation='MULTIPLY_ADD';k.inputs[1].default_value=.02;L.new(f.outputs[0],k.inputs[0]);L.new(w.outputs[0],k.inputs[2]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.5;u.inputs['Distance'].default_value=.10;L.new(k.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    b.inputs['Sheen Tint'].default_value=lin('#ff8fb4');b.inputs['Sheen Roughness'].default_value=.35
vel=mat('velours','#3a0824',.95,sheen=.8,tex=velours)
cire=mat('cire','#efe2c4',.45,sss=.6,bump=.12,bs=6)
# ---------- la table et sa nappe : un grand rond, puis des plis qui tombent
RT=3.35;n=360;prof=[0,.4,.8,1.2,1.6,2.0,2.4,2.8,3.1];VV=[(0,0,ZT)];F=[]
def pli(a,t):return .13*t*math.sin(a*17+.7*math.sin(a*5))+.06*t*math.sin(a*41+2)
for r in prof[1:]:
    for i in range(n):
        a=i/n*2*PI;VV.append((r*math.cos(a),r*math.sin(a),ZT+.006*math.sin(a*3+r*2.3)))
chute=[(0,0),(.05,.012),(.09,.04),(.115,.09),(.125,.16),(.13,.3),(.14,.55),(.15,.9),(.16,1.4),(.17,2.0),(.18,2.7),(.19,3.6)]
for e,h in chute:
    for i in range(n):
        a=i/n*2*PI;r=RT-.12+e+pli(a,min(1,h/.9));VV.append((r*math.cos(a),r*math.sin(a),ZT-h))
nr=len(prof)-1+len(chute)
for i in range(n):F.append((0,1+i,1+(i+1)%n))
for k in range(nr-1):
    for i in range(n):a=1+k*n+i;b=1+k*n+(i+1)%n;F.append((a,a+n,b+n,b))
o=objet('nappe',VV,F);o.data.materials.append(vel)
for p in o.data.polygons:p.use_smooth=True
q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=1
def fil(pts,r,m=or_,ferme=True):return tube(pts,r,m,ferme,res=4)
def rond(r,e,z=ZT+.012,n=72):return fil([(r*math.cos(i/n*2*PI),r*math.sin(i/n*2*PI),z) for i in range(n)],e)
for r,e in((1.22,.014),(1.30,.006),(1.78,.006),(1.86,.014),(2.98,.02),(3.06,.008)):rond(r,e)
def etoile(x,y,r,k,rot=0,e=.02,creux=.42):
    P=[]
    for i in range(2*k):a=rot+i*PI/k;q=r if i%2==0 else r*creux;P.append((q*math.cos(a),q*math.sin(a)))
    return forme(P,e,or_,x,y,ZT+.004,bev=.004)
for i in range(12):
    a=(i+.5)/12*2*PI;etoile(1.54*math.cos(a),1.54*math.sin(a),.11,(8,5,6,4)[i%4],a,.02,(.4,.4,.5,.3)[i%4]);b=i/12*2*PI;fil([(1.34*math.cos(b),1.34*math.sin(b),ZT+.012),(1.74*math.cos(b),1.74*math.sin(b),ZT+.012)],.007,ferme=False)
for i in range(70):
    a=R_.random()*2*PI;r=R_.uniform(1.98,2.88);etoile(r*math.cos(a),r*math.sin(a),R_.choice((.03,.04,.05,.075)),R_.choice((4,4,5)),R_.random()*3,.014,.35)
# le galon doré et ses franges au bord
N_=150
for i in range(N_):
    a=i/N_*2*PI
    if math.sin(a)>.35:continue
    r=RT+.035+pli(a,.16/.9);boule(r*math.cos(a),r*math.sin(a),ZT-.20,.034,or_,n=12)
# ---------- le pied
tour([(0,0),(.86,0),(.90,.02),(.90,.06),(.86,.085),(.80,.09),(.78,.115),(.70,.13),(.52,.17),(.40,.22),(.36,.26),(.40,.285),(.40,.31),(.35,.33),(.36,.38),(.48,.44),(.60,.50),(.655,.545),(.66,.58),(.63,.60),(.585,.60),(.56,.575),(.0,.45)],0,0,ZT,bronze,96)
for r,z,g,k in((.655,ZT+.565,.022,56),(.845,ZT+.09,.020,64),(.40,ZT+.297,.017,36)):
    for i in range(k):a=i/k*2*PI;boule(r*math.cos(a),r*math.sin(a),z,g,or_,n=10)
for i in range(6):   # les griffes qui tiennent la boule
    a=i/6*2*PI;P=[]
    for t in range(9):
        la=math.radians(-54+t*(4.6 if i%3==0 else 3.0));q=1.018+.035*math.sin(t/8*PI);P.append((q*math.cos(la)*math.cos(a),q*math.cos(la)*math.sin(a),q*math.sin(la)))
    tube(P,.040,bronze,rs=[1.5,1.45,1.3,1.15,1.0,.85,.7,.55,.35]);x=P[-1];boule(x[0]*1.012,x[1]*1.012,x[2]+.01,.034,or_,n=14)
    for s in(-1,1):
        Q=[]
        for t in range(6):
            la=math.radians(-53+t*3.2);b=a+s*.055*t*(1.1-.10*t);q=1.02+.02*math.sin(t/5*PI);Q.append((q*math.cos(la)*math.cos(b),q*math.cos(la)*math.sin(b),q*math.sin(la)))
        tube(Q,.026,bronze,rs=[1.3,1.1,.95,.8,.6,.4])
for i in range(4):   # quatre pattes de lion
    a=(i+.5)/4*2*PI;c,s=math.cos(a),math.sin(a);boule(.86*c,.86*s,ZT+.055,.105,bronze,(1.25,1,.75),(0,0,math.degrees(a)),24)
    for d in(-.3,-.1,.1,.3):boule(.965*c-d*.21*s,.965*s+d*.21*c,ZT+.03,.034,bronze,(1.5,1,1),(0,0,math.degrees(a)),12)
# ---------- la boule : on ne rend que ses reflets
verre=bpy.data.materials.new('verre');verre.use_nodes=True;N=verre.node_tree.nodes;L=verre.node_tree.links;N.clear();so=N.new('ShaderNodeOutputMaterial');t=N.new('ShaderNodeBsdfTransparent');g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.02;f=N.new('ShaderNodeFresnel');f.inputs[0].default_value=1.42;x=N.new('ShaderNodeMixShader');ge=N.new('ShaderNodeNewGeometry');mu=N.new('ShaderNodeMath');mu.operation='SUBTRACT';mu.use_clamp=True;L.new(f.outputs[0],mu.inputs[0]);L.new(ge.outputs['Backfacing'],mu.inputs[1]);L.new(mu.outputs[0],x.inputs[0]);L.new(t.outputs[0],x.inputs[1]);L.new(g.outputs[0],x.inputs[2]);L.new(x.outputs[0],so.inputs[0])
bo=boule(0,0,0,1,verre,n=128)
q=bo.modifiers.new('s','SUBSURF');q.levels=q.render_levels=2
bo.visible_shadow=False;bo.visible_diffuse=False
# ---------- les bougies, un vieux livre, des cartes
FL=[]
def bougie(x,y,r,h,seed,plat=True):
    q=random.Random(seed)
    if plat:tour([(0,0),(.30,0),(.34,.02),(.36,.05),(.34,.055),(.26,.035),(.0,.03)],x,y,ZT,bronze,48);tour([(r+.05,.03),(r+.06,.10),(r+.03,.115),(r+.015,.05)],x,y,ZT,bronze,40)
    H=ZT+.03+h;tour([(0,0),(r,0),(r*.99,h*.5),(r*.97,h-.05),(r*1.0,h-.01),(r*.90,h),(r*.72,h-.035),(0,h-.055)],x,y,ZT+.03,cire,40)
    for i in range(13):
        a=q.random()*2*PI;l=q.choice((.10,.16,.22,.3,.5))*h*q.uniform(.8,1.1);rr=q.uniform(.010,.019);tube([(x+(r*.93)*math.cos(a),y+(r*.93)*math.sin(a),H-.012),(x+(r+.006)*math.cos(a),y+(r+.006)*math.sin(a),H-.05),(x+(r+.008)*math.cos(a+.03),y+(r+.008)*math.sin(a+.03),H-l*.6),(x+(r+.008)*math.cos(a+.02),y+(r+.008)*math.sin(a+.02),H-l)],rr,cire,rs=[.7,.9,.9,1.5])
    tube([(x,y,H-.05),(x+.004,y,H+.02),(x+.018,y,H+.05)],.010,mat('meche','#120b06',.9));FL.append((x+.012,y,H+.03))
if V=='L':
    bougie(-2.24,.42,.145,1.02,1);bougie(-1.86,-.62,.13,.72,2);bougie(2.36,.15,.145,1.15,3);bougie(1.98,-.75,.13,.52,4);bougie(-2.70,-.35,.12,.66,5);bougie(2.74,-.38,.12,1.50,6)
else:bougie(-1.16,-1.02,.105,.42,2);bougie(1.18,-1.0,.105,.60,3)
fl=bpy.data.materials.new('fl');fl.use_nodes=True;N=fl.node_tree.nodes;L=fl.node_tree.links;N.clear();so=N.new('ShaderNodeOutputMaterial');em=N.new('ShaderNodeEmission');co=N.new('ShaderNodeTexCoord');se=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Generated'],se.inputs[0]);cr=N.new('ShaderNodeValToRGB');E_=cr.color_ramp.elements;E_[0].position=.0;E_[0].color=(.05,.09,.5,1);E_[1].position=1;E_[1].color=(1,.30,.03,1)
for p_,c_ in((.16,(1,.42,.10,1)),(.45,(1,.72,.28,1)),(.75,(1,.55,.13,1))):e_=E_.new(p_);e_.color=c_
L.new(se.outputs[2],cr.inputs[0]);L.new(cr.outputs[0],em.inputs[0]);em.inputs[1].default_value=9 if PASSE!='lueur' else 0;L.new(em.outputs[0],so.inputs[0])
for i,(x,y,z) in enumerate(FL):
    f=tour([(0,0),(.030,.02),(.045,.07),(.042,.13),(.026,.21),(.010,.28),(0,.32)],x,y,z,fl,24);f.visible_shadow=False;f.visible_diffuse=False
    if PASSE!='lueur':l=lampe(x,y,z+.13,{'L':20,'P':9}[V],'#ff9a45',.05)
def carte(x,y,a,k=0):
    with at(x,y,a,ZT+.012+k*.008):
        box(0,0,0,.40,.66,.006,mat('carte','#171a3d',.5),.002)
        for u,v,w,h in((0,.29,.34,.008),(0,-.29,.34,.008),(-.166,0,.008,.58),(.166,0,.008,.58)):box(u,v,.006,w,h,.002,or_,.0005)
        forme([(.085*(1 if i%2==0 else .38)*math.cos(i*PI/8),.085*(1 if i%2==0 else .38)*math.sin(i*PI/8)) for i in range(16)],.003,or_,0,0,.006,bev=.0005)
if V=='L':
    for k in range(5):carte(-1.28-.10*k+.02*k*k,-1.55+.05*k,34-15*k,k)
    cuir=mat('cuir','#2b1a10',.5,bump=.5,bs=26);pap=mat('papier','#cdb68a',.9,bump=.3,bs=60)
    with at(1.42,-1.62,-24,ZT+.01):box(0,0,0,.92,.66,.03,cuir,.012);box(.015,0,.03,.86,.60,.12,pap,.01);box(0,0,.15,.92,.66,.03,cuir,.012);box(-.44,0,.0,.05,.66,.18,cuir,.02);forme([(.13*(1 if i%2==0 else .4)*math.cos(i*PI/7),.13*(1 if i%2==0 else .4)*math.sin(i*PI/7)) for i in range(14)],.006,or_,0,0,.18,bev=.001)
    with at(1.62,-1.50,10,ZT+.20):
        rond_=lambda r,e:tube([(r*math.cos(i/24*2*PI),r*math.sin(i/24*2*PI),.02) for i in range(24)],e,or_,True,4)
        rond_(.10,.018);tube([(.10,0,.02),(.50,0,.02)],.016,or_);box(.45,-.045,0,.03,.09,.035,or_,.004);box(.38,-.035,0,.03,.07,.035,or_,.004)
# ---------- la lumière
if PASSE=='lueur':lampe(0,0,-.1,150,'#ffffff',.75)
else:
    lampe(-3.2,-5.5,4.6,210,'#8fa6ff',.5,'AREA',1.6,(0,0,-.6));lampe(3.6,3.2,3.4,260,'#7a86ff',.5,'AREA',1.6,(0,0,-1));lampe(-3.4,3.6,2.6,80,'#ff9d5a',.5,'AREA',1.2,(0,0,-1))
    lampe(0,-8,-1.2,170,'#a98bff',.5,'AREA',2.5,(0,0,-2.6));lampe(-2.1,-3.2,2.9,26,'#dfe6ff',.5,'AREA',.55,(0,0,0),cam=False)
W,H,HA,PX=CADRE;d=16.;el=math.radians(9.5);c=camera((0,-d*math.cos(el),d*math.sin(el)),(0,0,0),lens=36*d/max(W,H));c.data.sensor_width=c.data.sensor_height=36;c.data.sensor_fit='AUTO';c.data.shift_y=(HA-H/2)/max(W,H)
if __name__=='__main__':
    look='AgX - Medium High Contrast';s=bpy.context.scene
    rend(f'{OUT}/{PASSE}_{V}.png',round(W*PX*KE/2)*2,round(H*PX*KE/2)*2,ECH,.35 if PASSE!='lueur' else 0,look,alpha=PASSE!='lueur');print('fait',PASSE,V,flush=True)
