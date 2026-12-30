"""La forêt géante, vue à hauteur de souris : troncs, racines, fougères, champignons qui luisent. Trois lumières séparées : soleil rasant, ciel, champignons."""
from kit import *
LARG=int(sys.argv[1]);SPP=int(sys.argv[2]);OUT=sys.argv[3];rg=np.random.default_rng(8);SOL=-1.72
def feuillu(nom,c0,c1,transl=.45,rough=.5):
    m=M(nom,rough,.35);h=m.hasard();v=m.bruit(9,4,m.obj);c=m.melange(h,c0,c1);c=m.melange(m.rampe(v,(.35,0.),(.7,.55)),c,tuple(x*.45 for x in c0));m.e('Base Color',c);t=m.N.new('ShaderNodeBsdfTranslucent');m.L.new(m.melange(1.,c,(1.5,1.5,.6),'MULTIPLY'),t.inputs[0]);x=m.N.new('ShaderNodeMixShader');x.inputs[0].default_value=transl;m.L.new(m.b.outputs[0],x.inputs[1]);m.L.new(t.outputs[0],x.inputs[2]);o=next(n for n in m.N if n.type=='OUTPUT_MATERIAL');m.L.new(x.outputs[0],o.inputs[0]);return m.m
FO=feuillu('fougere',(.055,.16,.025),(.13,.26,.04));FE=feuillu('feuille',(.05,.14,.03),(.16,.24,.045),.5);HE=feuillu('herbe',(.06,.13,.02),(.16,.22,.05),.4)
def ecorce():
    m=M('ecorce',.85,.25);u=m.att('mousse');b=m.bruit(3.2,10,m.etire(1,1,.35),.68);c=m.rampe(b,(.28,(.018,.012,.009)),(.5,(.085,.058,.040)),(.75,(.20,.15,.11)));mo=m.rampe(m.bruit(14,8),(.3,(.018,.045,.008)),(.7,(.095,.17,.025)));k=m.rampe(m.math('ADD',u,m.math('MULTIPLY',m.math('SUBTRACT',m.bruit(2.4,8),.5),1.2)),(.42,0.),(.60,1.));m.e('Base Color',m.melange(k,c,mo))
    return m.bosse(m.math('ADD',m.math('MULTIPLY',m.bruit(8,10,m.etire(1,1,.25),.7),1.),m.math('MULTIPLY',m.bruit(60,4),m.math('MULTIPLY',k,.5))),.8,.07).m
EC=ecorce()
def solmat():
    m=M('sol',.95,.2);b=m.bruit(1.6,9,rug=.65);c=m.rampe(b,(.36,(.030,.020,.012)),(.5,(.028,.055,.012)),(.72,(.085,.15,.028)));m.e('Base Color',c);return m.bosse(m.math('ADD',m.bruit(18,8,rug=.7),m.math('MULTIPLY',m.bruit(70,3),.4)),.9,.05).m
haut=lambda x,y:SOL+.20*fbm(x*.42,y*.42,1.5,4)+.35*ss(2.2,7,np.abs(x-.2))*(.6+fbm(x*.2,y*.2,9,3))-.10*np.exp(-((x-.35-.5*np.sin(y*.5))/.5)**2)+.012*(y-4)
x=np.sign(np.linspace(-1,1,760))*np.abs(np.linspace(-1,1,760))**1.7*30;y=3.9+76*np.linspace(0,1,700)**2.1;X,Y=np.meshgrid(x,y);sol=nappe('sol',np.stack([X,Y,haut(X,Y)+.03*fbm(X*5,Y*5,0,3)],-1),solmat());dit('sol')
def tronc(nom,cx,cy,R,n=520,m=460,H=13,s=0,pen=0,rac=7):
    v=np.linspace(0,1,n)**1.5*H;t=np.linspace(0,2*np.pi,m,endpoint=False);V,T=np.meshgrid(v,t,indexing='ij');k=R
    rng=np.random.default_rng(s);ph=np.sort(rng.uniform(0,2*np.pi,rac)+0);lob=0
    for p in ph:d=np.angle(np.exp(1j*(T-p+.25*np.sin(V*1.1+p))));lob=lob+np.exp(-(d/.24)**2)*rng.uniform(.6,1.25)
    ev=np.exp(-V/(.85*R));r=R*(1-.022*V)*(1+.24*ev)+R*1.05*lob*np.exp(-V/(.55*R))
    q=T*R*2.6;r=r+R*.10*(cretes(np.cos(T)*R*3.1+s,np.sin(T)*R*3.1,V*.42/max(R,.6)**.5,5)-1.1)+R*.10*fbm(np.cos(T)*1.6+s,np.sin(T)*1.6,V*.3,3)
    P=np.stack([cx+np.cos(T)*r+pen*V+.05*R*np.sin(V*.7+s),cy+np.sin(T)*r,V+float(haut(np.array(cx),np.array(cy)))-.12],-1);mo=.95*np.exp(-V/(1.25))+.35*np.clip(-np.cos(T-2.2),0,1)*np.exp(-V/5)+.05
    return nappe(nom,P[:, ::-1],EC,True,{'mousse':mo[:, ::-1]})
for i,(a,b,r,p) in enumerate([(-2.35,8.2,.92,.012),(3.15,9.6,1.12,-.01),(-.55,17.5,1.05,.004),(5.7,16,1.3,0),(-5.6,14.5,1.4,.01),(2.2,24,1.15,-.006),(-3.6,26,1.2,0),(8.4,27,1.5,0),(-9.5,25,1.5,0),(.4,36,1.3,0),(5.2,38,1.5,.004),(-6.2,39,1.5,0),(-2.2,50,1.5,0),(3.0,54,1.6,0),(10.5,44,1.7,0),(-12,46,1.7,0),(7.4,62,1.7,0),(-8.4,64,1.7,0),(-.2,70,1.7,0)]):
    f=1 if b<18 else .55 if b<40 else .35;tronc(f't{i}',a,b,r,int(520*f),int(460*f),13 if b<18 else 24,i*3+1,p)
dit('troncs')
# un arbre couché, moussu
t=np.linspace(0,1,320);C=np.stack([-4.2+4.1*t,8.6+3.4*t,SOL+.30+.30*np.sin(t*3)+.05*t],1);tube('couche',C,.40-.12*t,EC,220,lambda P,a,u:.075*(cretes(P[...,0]*.7,P[...,1]*3.2,P[...,2]*3.2,5)-1.1),{'mousse':np.clip(.15+1.0*np.repeat(np.sin(np.linspace(0,2*np.pi,220,endpoint=False)-.0)[None],320,0),0,1)})
# ---------- fougères : 3 modèles
def fronde(L,cour,n=30):
    """une fronde le long de +x, qui retombe"""
    V,F=[],[];s=np.linspace(0,1,n);an=1.05-cour*s;px=np.cumsum(np.cos(an))*L/n;pz=np.cumsum(np.sin(an))*L/n;w=.007*L
    for i in range(n-1):
        a=len(V);V+=[(px[i],-w*(1-s[i]*.8),pz[i]),(px[i],w*(1-s[i]*.8),pz[i]),(px[i+1],w*(1-s[i+1]*.8),pz[i+1]),(px[i+1],-w*(1-s[i+1]*.8),pz[i+1])];F.append((a,a+1,a+2,a+3))
    for i in range(3,n-1):
        l=L*.27*np.sin(np.pi*min(1,(s[i]*.93+.07))**.75)**.9;la=L/n*.62;d=np.array([np.cos(an[i]),0,np.sin(an[i])]);no=np.array([-np.sin(an[i]),0,np.cos(an[i])])
        for c in(-1,1):
            K=9;pr=None
            for k in range(K):
                u=k/(K-1);o=np.array([px[i],0,pz[i]])+d*(l*u*.34)+np.array([0,c*l*u,0])-no*(l*.32*u*u);de=(1-u)**.7*(1+.42*(k%2))*la*.5+.0004;q=[o-d*de,o+d*de];a=len(V);V+=[tuple(q[0]),tuple(q[1])]
                if k:F.append((a-2,a-1,a+1,a))
    return np.array(V),np.array(F)
def fougere(nom,s,n=13):
    r=np.random.default_rng(s);Vs,Fs,o=[],[],0
    for i in range(n):
        V,F=fronde(r.uniform(.75,1.15),r.uniform(1.35,2.1));a=i*2*np.pi/n+r.normal(0,.2);b=r.normal(0,.12);R=np.array(Matrix.Rotation(a,3,'Z')@Matrix.Rotation(b,3,'Y'));V=V@R.T;Vs.append(V);Fs.append(F+o);o+=len(V)
    ob=maille(nom,np.concatenate(Vs),np.concatenate(Fs),FO);ob.location=(0,-50,0);return ob
FG=[fougere(f'f{i}',i) for i in range(3)]
def seme(L,n,yr,xr,e,evite=.0):
    k=0
    while k<n:
        y=rg.uniform(*yr);x=rg.uniform(*xr)*y/6
        if abs(x-.35-.5*np.sin(y*.5))<evite*(y/6):continue
        o=L[rg.integers(len(L))];z=float(haut(np.array(x),np.array(y)));copie(o,pose(x,y,z-.02,rg.uniform(0,6.28),rg.uniform(*e),rg.normal(0,.12)));k+=1
seme(FG,30,(5.6,8.8),(-2.3,2.6),(.75,1.35),1.0);seme(FG,70,(9,18),(-3.4,3.4),(.9,1.7),.6);seme(FG,60,(18,40),(-3,3),(.9,1.8),.2)
# ---------- herbe et trèfles près de l'oeil
def touffe(nom,s,n=26):
    r=np.random.default_rng(s);V,F=[],[]
    for i in range(n):
        a=r.uniform(0,6.28);L=r.uniform(.10,.26);c=r.uniform(.4,1.6);w=.0045;p=np.array([r.normal(0,.05),r.normal(0,.05),0]);d=np.array([np.cos(a),np.sin(a),0]);t=np.array([-d[1],d[0],0])
        for k in range(6):
            u=k/5;q=p+d*(L*c*.5*u*u)+np.array([0,0,L*(u-.25*c*u*u)]);b=len(V);V+=[tuple(q-t*w*(1-u*.9)),tuple(q+t*w*(1-u*.9))]
            if k:F.append((b-2,b-1,b+1,b))
    o=maille(nom,V,F,HE);o.location=(0,-50,0);return o
HB=[touffe(f'h{i}',i) for i in range(4)];seme(HB,1500,(4.6,11),(-2.4,2.6),(.6,1.5));dit('plantes')
# ---------- champignons
def champ(nom,coul,R=.5,H=.75,bomb=.62,s=0):
    m=M('ch'+nom,.38,.5,coul);k=m.att('strie');ha=m.att('haut');cc=m.melange(m.math('MULTIPLY',k,.75),coul,tuple(v*.38 for v in coul));cc=m.melange(m.rampe(ha,(.0,0.),(.55,.85)),cc,(coul[0]*.35,coul[1]*.22,coul[2]*.16));m.e('Base Color',cc);m.bosse(m.math('ADD',m.bruit(26,6,m.obj),m.math('MULTIPLY',k,.7)),.45,.02);tr=m.N.new('ShaderNodeBsdfTranslucent');m.L.new(cc,tr.inputs[0]);x=m.N.new('ShaderNodeMixShader');x.inputs[0].default_value=.45;m.L.new(m.b.outputs[0],x.inputs[1]);m.L.new(tr.outputs[0],x.inputs[2]);m.L.new(x.outputs[0],next(n for n in m.N if n.type=='OUTPUT_MATERIAL').inputs[0])
    t=np.linspace(0,2*np.pi,240,endpoint=False);u=np.linspace(0,1,60);am=np.pi*.56;rr=R*np.sin(u*am)**(.92)/np.sin(am)**.92;zz=H+R*bomb*np.cos(u*am)+R*.16*np.exp(-(u/.16)**2);U,T=np.meshgrid(u,t,indexing='ij');bo=1+.05*np.sin(T*3+s)*U**3+.035*np.sin(T*7+s*2)*U**5+.018*np.sin(T*19+s)*U**8;ve=np.clip(perlin(np.cos(T)*rr[:,None]/R*7+s*5,np.sin(T)*rr[:,None]/R*7,s*1.7)*2.2-.75,0,1)*.045*R*(1-U**3);st=(.5+.5*np.sin(T*46+2*perlin(np.cos(T)*3,np.sin(T)*3,s)))*ss(.25,.9,U)
    a=nappe(nom+'c',np.stack([np.cos(T)*rr[:,None]*bo,np.sin(T)*rr[:,None]*bo,np.repeat(zz[:,None],240,1)-.06*R*U**6*np.cos(T*5+s)+ve-.012*R*st],-1),m.m,True,{'strie':st,'haut':1-U})
    ze=zz[-1];v=np.linspace(0,1,14);V,T=np.meshgrid(v,np.linspace(0,2*np.pi,360,endpoint=False),indexing='ij');r2=R*(.995-.86*V)*(1+.05*np.sin(T*3+s)*(1-V)**3);z2=ze+.005+R*.13*np.sin(V*np.pi*.5)-.030*R*np.abs(np.sin(T*45))*np.sin(np.pi*np.clip(V*.9+.1,0,1))
    g=bpy.data.materials.new('la'+nom);g.use_nodes=True;b=nappe(nom+'l',np.stack([np.cos(T)*r2,np.sin(T)*r2,z2],-1),g,True)
    q=np.linspace(0,1,30);C=np.stack([.10*R*np.sin(q*2.4+s),.08*R*np.cos(q*2+s)-.08*R,q*(ze+.05)],1);p=M('pi'+nom,.6,.3,(.62,.58,.48)).bosse(M('x').bruit(3),.0).m if False else M('pi'+nom,.6,.3,(.60,.56,.46)).m;c=tube(nom+'p',C,R*(.17+.10*(1-q)**3+.03*np.exp(-((q-.75)/.05)**2)),p,40)
    return a,b,c,g
GR=[];nca=0
def groupe(x,y,L,lum):
    global nca
    for dx,dy,R,H,rot in L:
        a,b,c,g=champ(f'k{nca}',CO[nca%len(CO)],R,H,rg.uniform(.5,.8),nca);b.data.materials[0]=lum;z=float(haut(np.array(x+dx),np.array(y+dy)));Mt=pose(x+dx,y+dy,z-.05,rg.uniform(0,6.28),1,rg.normal(0,.09),rg.normal(0,.09));nca+=1
        for o in(a,b,c):o.matrix_world=Mt
        l=lampe('POINT',f'lk{nca}',(x+dx,y+dy,z+H*.80),(x+dx,y+dy,0),COL_L[lum.name],R*R*FORCE,.10);GR.append(l)
CO=[(.55,.34,.20),(.62,.44,.28),(.42,.38,.40),(.50,.26,.18)];COL_L={'lc':(.12,.85,1.),'lv':(.45,1.,.35)};FORCE=46
LC=lueur('lc',(.10,.80,1.),3.6);LVx=lueur('lv',(.35,1.,.25),3.0)
groupe(1.35,6.3,[(0,0,.36,.74,0),(.42,.30,.24,.50,0),(-.34,.22,.17,.34,0),(.14,-.42,.12,.22,0)],LC)
groupe(-1.05,6.0,[(0,0,.25,.50,0),(-.30,.26,.32,.72,0),(.24,-.2,.12,.24,0)],LC)
groupe(2.35,7.7,[(0,0,.45,1.0,0),(.5,-.3,.22,.45,0)],LC);groupe(.15,10.5,[(0,0,.42,.72,0),(.55,.2,.3,.5,0),(-.4,.5,.24,.4,0)],LVx);groupe(-3.0,12.5,[(0,0,.55,1.1,0),(.7,-.2,.3,.6,0)],LVx);groupe(3.9,15,[(0,0,.6,1.1,0),(-.8,.3,.4,.7,0)],LC);groupe(1.15,15.5,[(0,0,.62,1.1,0),(.95,.2,.42,.8,0)],LC)
dit('champignons',nca)
# ---------- branches feuillues qui pendent, tout près, en haut
def feuille():
    n=9;u=np.linspace(0,1,n);w=.23*np.sin(np.pi*u**.8)**.9;V,F=[],[]
    for i in range(n):V+=[(u[i],-w[i],-.18*u[i]**2+.05),(u[i],0,-.18*u[i]**2),(u[i],w[i],-.18*u[i]**2+.05)]
    for i in range(n-1):a=i*3;F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    o=maille('feu',V,F,FE);o.location=(0,-50,0);return o
FEU=feuille()
def branche(P,n,e,s):
    r=np.random.default_rng(s);P=np.array(P,float);u=np.linspace(0,1,60)[:,None];C=(1-u)**2*P[0]+2*u*(1-u)*P[1]+u*u*P[2]+.03*np.sin(u*9+s);tube(f'b{s}',C,.028*(1-.8*u[:,0]),EC,10,att={'mousse':np.zeros((60,10))})
    for i in range(n):
        k=r.uniform(.12,1);c=C[int(k*59)]+r.normal(0,.03,3);copie(FEU,pose(*c,r.uniform(0,6.28),e*r.uniform(.6,1.25),r.normal(0,.6),r.uniform(.2,1.1)))
branche([(-2.6,5.6,1.5),(-1.7,5.4,1.15),(-1.0,5.2,.42)],70,.20,1);branche([(-2.9,6.4,1.0),(-2.2,6.1,.9),(-1.55,5.8,.1)],60,.19,2);branche([(2.9,5.8,1.5),(2.1,5.5,1.2),(1.35,5.2,.55)],70,.20,3);branche([(1.9,6.2,1.7),(1.0,6.0,1.25),(.35,5.8,.72)],55,.17,4);branche([(3.0,6.5,.9),(2.4,6.2,.7),(1.9,6.,.0)],60,.19,5)
# lianes
for i,(x,y,z) in enumerate([(-.9,9,0.1),(.9,12,.4),(1.9,8.2,-.2),(-.2,14,.9),(-1.5,7.6,-.4)]):
    u=np.linspace(0,1,120);C=np.stack([x+.16*np.sin(u*5+i),y+.10*np.cos(u*4+i),3.2+(z-3.2)*u],1);tube(f'li{i}',C,.022+.006*np.sin(u*60),EC,8,att={'mousse':np.full((120,8),.45)})
dit('branches')
camera(LARG);fond=ciel((.10,.32,.55),1.)
# soleil rasant, venu du fond à gauche, tamisé par un feuillage (pochoir)
so=lampe('SUN','soleil',(-14,34,13),(0,7,-1.4),(1.,.66,.30),46,angle=.012)
g=bpy.data.materials.new('gobo');g.use_nodes=True;N=g.node_tree.nodes;L=g.node_tree.links;N.clear();tc=N.new('ShaderNodeNewGeometry');no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=.42;no.inputs['Detail'].default_value=5;r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.455;r.color_ramp.elements[1].position=.53;a=N.new('ShaderNodeBsdfDiffuse');a.inputs[0].default_value=(0,0,0,1);b=N.new('ShaderNodeBsdfTransparent');mi=N.new('ShaderNodeMixShader');o=N.new('ShaderNodeOutputMaterial');L.new(tc.outputs['Position'],no.inputs[0]);L.new(no.outputs[0],r.inputs[0]);L.new(r.outputs[0],mi.inputs[0]);L.new(a.outputs[0],mi.inputs[1]);L.new(b.outputs[0],mi.inputs[2]);L.new(mi.outputs[0],o.inputs[0])
d=(Vector((-14,34,13))-Vector((0,7,-1.4))).normalized();gp=maille('gobo',[(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],g);gp.matrix_world=Matrix.Translation(Vector((0,12,0))+d*46)@d.to_track_quat('Z','Y').to_matrix().to_4x4();gp.visible_camera=False
def allume(q):
    so.hide_render=q!='a';fond.inputs[1].default_value={'b':.85}.get(q,0)
    gp.hide_render=q!='a'
    for l in GR:l.hide_render=q!='c'
    for m,f in((LC,3.6),(LVx,3.0)):next(n for n in m.node_tree.nodes if n.type=='EMISSION').inputs[1].default_value=f if q=='c' else 0
R={}
for q in 'abc':
    allume(q);R[q]=rend(f'{OUT}/foret_{q}.exr',LARG,SPP,4)[...,:3].astype(np.float16)
gp.hide_render=True;d=disparite(f'{OUT}/foret_d.exr',LARG);np.savez_compressed(f'{OUT}/foret.npz',d=d.astype(np.float32),**R);dit('fini')
