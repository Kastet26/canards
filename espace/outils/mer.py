"""Le fond de l'océan : un temple englouti, des rochers, des coraux. Trois lumières séparées : le jour d'en haut (la page y pose les reflets de l'eau), l'ambiance bleue, les coraux qui luisent."""
from kit import *
LARG=int(sys.argv[1]);SPP=int(sys.argv[2]);OUT=sys.argv[3];rg=np.random.default_rng(21);SOL=-1.75
haut=lambda x,y:SOL+.16*fbm(x*.35,y*.35,2.5,3)+.55*ss(2.0,7.5,np.abs(x-.15*y*.12))*(.7+.6*fbm(x*.25,y*.25,4,3))+.006*(y-4)
def matsol():
    m=M('sable',.9,.25);b=m.bruit(1.2,8);m.e('Base Color',m.rampe(b,(.3,(.30,.25,.17)),(.7,(.52,.45,.33))));return m.bosse(m.math('ADD',m.bruit(40,6,rug=.7),m.bruit(4,3)),.35,.02).m
x=np.sign(np.linspace(-1,1,800))*np.abs(np.linspace(-1,1,800))**1.7*34;y=3.9+80*np.linspace(0,1,900)**2.2;X,Y=np.meshgrid(x,y)
rid=.018*np.sin((Y*7.5+1.3*fbm(X*.5,Y*.5,0,3)*3+X*.8))*np.exp(-Y/22);nappe('sol',np.stack([X,Y,haut(X,Y)+rid],-1),matsol())
def pierre(nom,cl,vert=.6):
    m=M(nom,.85,.3);b=m.bruit(2.6,10,rug=.68);c=m.rampe(b,(.3,(.13*cl,.12*cl,.10*cl)),(.55,(.40*cl,.37*cl,.30*cl)),(.75,(.62*cl,.58*cl,.48*cl)));k=m.rampe(m.math('ADD',m.math('MULTIPLY',m.nz,.28),m.bruit(3.4,8)),(.52,0.),(.70,vert));al=m.rampe(m.bruit(7,5),(.35,(.05,.11,.05)),(.6,(.20,.17,.07)),(.75,(.30,.10,.12)));m.e('Base Color',m.melange(k,c,al));return m.bosse(m.math('ADD',m.bruit(11,10,rug=.72),m.math('MULTIPLY',m.voro(16),.25)),.75,.06).m
MA=pierre('marbre',1.15);RO=pierre('rocher',.55,.85)
# ---------- colonnes cannelées, chapiteaux, entablements
def colonne(cx,cy,R,H,casse=0,s=0,inc=0,az=0):
    n=260;m=192;v=np.linspace(0,H,n);t=np.linspace(0,2*np.pi,m,endpoint=False);V,T=np.meshgrid(v,t,indexing='ij');u=V/H;r=R*(1-.14*u-.03*np.sin(np.pi*u)*0);can=np.abs(np.sin(T*10));fu=ss(.045,.075,u)*(1-ss(.93,.955,u) if not casse else 1)
    r=r*(1-.075*fu*can**.7);r=r+R*.34*(1-ss(.028,.034,u))+R*.16*(ss(.034,.036,u)*(1-ss(.05,.055,u)));joi=np.abs((V/ (R*1.9))%1-.5)*2;r=r-R*.035*ss(.965,1,joi)
    if not casse:r=r+R*.40*ss(.955,.985,u)
    us=fbm(np.cos(T)*3+s,np.sin(T)*3,V*2.2/R*.4,5);r=r-R*.13*np.clip(us-.28,0,1);Z=V.copy()
    if casse:Z=np.minimum(V,H*(1-.0)-R*1.1*np.clip(.5+.5*np.sin(T+s)+.5*perlin(np.cos(T)*2+s,np.sin(T)*2,s),0,1.4))
    P=np.stack([np.cos(T)*r,np.sin(T)*r,Z],-1);P=np.concatenate([P,np.stack([np.cos(T[-1:])*R*.01,np.sin(T[-1:])*R*.01,Z[-1:]*0+Z[-1].mean()],-1)]);o=nappe(f'col{s}',P[:, ::-1],MA,True);z=float(haut(np.array(cx),np.array(cy)));o.matrix_world=pose(cx,cy,z-.18,s*.7+az,1,inc,inc*.6);return z-.18+H
def bloc(cx,cy,cz,lx,ly,lz,s,rz=0,rx=0,ry=0,mat=None,ab=.05):
    """une pierre taillée, usée"""
    k=70;L=[]
    for ax in range(3):
        for sg in(-1,1):
            a,b=np.meshgrid(np.linspace(-1,1,k),np.linspace(-1,1,k),indexing='ij');q=[None]*3;q[ax]=np.full_like(a,sg);q[(ax+1)%3]=a*sg;q[(ax+2)%3]=b;P=np.stack(q,-1);n=np.abs(P)**14;P=P/((n.sum(-1)**(1/14))[...,None]);P=P*np.array([lx,ly,lz])/2;d=ab*np.clip(cretes(P[...,0]*2+s,P[...,1]*2,P[...,2]*2,5)-1.25,-1,1)+ab*.6*fbm(P[...,0]*5+s,P[...,1]*5,P[...,2]*5,3);P=P+P/np.linalg.norm(P,axis=-1,keepdims=True)*d[...,None];L.append(nappe(f'b{s}{ax}{sg}',P,mat or MA))
    o=reunit(L,f'bloc{s}');o.matrix_world=pose(cx,cy,cz,rz,1,rx,ry);return o
AZ=.32;ax=lambda i:(-1.0+i*1.0,0)
pts=[(-2.35,8.6),(-1.55,10.8),(-.85,13.0),(-.2,15.2),(.4,17.4)]
for i,(a,b) in enumerate(pts):h=colonne(a,b,.40,3.9 if i!=1 else 2.35,i==1,i)
pt2=[(2.35,9.4),(2.75,11.8),(3.15,14.2),(3.55,16.6)]
for i,(a,b) in enumerate(pt2):colonne(a,b,.40,[1.55,3.9,3.9,3.9][i],i==0,i+7)
# entablements : fond, et un morceau encore posé
bloc(2.95,13.0,2.42,.95,3.1,.62,40,-.165);bloc(3.4,15.6,2.42,.95,2.5,.62,41,-.165);bloc(-.52,14.1,2.42,.95,2.7,.62,42,-.285);bloc(.1,16.4,2.42,.95,2.6,.62,43,-.285)
# tout au fond, un fronton
for i in range(6):colonne(-3.4+i*1.75,27+.25*i,.55,5.2,0,i+20)
bloc(1.0,27.8,3.95,11.6,1.6,.85,44,.14,ab=.09)
V=[(-6,-.8,0),(6,-.8,0),(0,-.8,2.1),(-6,.8,0),(6,.8,0),(0,.8,2.1)];F=[(0,1,2,2),(3,5,4,4),(0,2,5,3),(1,4,5,2)];o=maille('fronton',V,F,MA,False);o.matrix_world=pose(1.0,27.8,4.35,.14)
# au sol : tambours tombés, dalles, marches
def tambour(x,y,R,l,s,rz):
    t=np.linspace(0,2*np.pi,160,endpoint=False);v=np.concatenate([[0,0],np.linspace(0,1,60),[1,1]]);V,T=np.meshgrid(v,t,indexing='ij');r=R*(1-.07*np.abs(np.sin(T*10))**.7)*np.ones_like(V);r[0]=.01;r[-1]=.01;r=r-R*.12*np.clip(fbm(np.cos(T)*3+s,np.sin(T)*3,V*3,4)-.2,0,1)*(r>.05);P=np.stack([(V-.5)*l,np.cos(T)*r,np.sin(T)*r],-1);o=nappe(f'ta{s}',P,MA,True);o.matrix_world=pose(x,y,float(haut(np.array(x),np.array(y)))+R*.72,rz,1,rg.uniform(0,3))
tambour(.95,7.6,.37,.75,1,.5);tambour(-.35,9.2,.38,1.0,2,-.7);tambour(1.55,10.9,.38,1.2,3,1.25)
bloc(1.7,6.5,SOL+.12,.9,.55,.34,50,.6,.12,.1);bloc(-.75,6.7,SOL+.10,.75,.6,.3,51,-.4,-.1,.16);bloc(.35,12.2,SOL+.15,1.3,.8,.4,52,.2,.05,.1)
dit('temple')
# ---------- rochers
def rocher(x,y,e,s):
    n,m=150,220;v=np.linspace(.0,np.pi,n);t=np.linspace(0,2*np.pi,m,endpoint=False);V,T=np.meshgrid(v,t,indexing='ij');D=np.stack([np.sin(V)*np.cos(T),np.sin(V)*np.sin(T),np.cos(V)],-1);r=1+.42*(cretes(D[...,0]*1.1+s,D[...,1]*1.1,D[...,2]*1.1,6)-1.1)+.25*fbm(D[...,0]*1.5+s,D[...,1]*1.5,D[...,2]*1.5,3);o=nappe(f'r{s}',(D*r[...,None]*np.array(e))[:, ::-1],RO,True);o.matrix_world=pose(x,y,float(haut(np.array(x),np.array(y)))+e[2]*.15,s);return o
ROC=[(-2.6,6.6,(1.25,.9,.85),1),(3.05,7.2,(1.15,.95,1.0),2),(-4.2,10.5,(1.9,1.5,1.7),3),(5.2,11.8,(1.9,1.5,1.9),4),(-1.7,7.6,(.55,.5,.4),5),(2.15,6.1,(.45,.4,.30),6),(.0,20.5,(2.2,1.4,.9),7),(-6.5,20,(3,2.4,3.4),8),(8,22,(3.2,2.6,3.4),9),(-9,34,(5,4,6),10),(11,36,(5,4,6),11)]
RR=[rocher(*r) for r in ROC];dit('rochers')
# ---------- coraux
def corail_mat(nom,c,lum=0):
    m=M(nom,.6,.4,c);m.e('Base Color',m.melange(m.rampe(m.bruit(14,5,m.obj),(.35,0.),(.7,.6)),c,tuple(min(1,v*1.9+.08) for v in c)));m.bosse(m.voro(60,m.obj),.4,.01);return m.m
CM=[corail_mat('co0',(.55,.09,.07)),corail_mat('co1',(.62,.26,.08)),corail_mat('co2',(.34,.10,.36)),corail_mat('co3',(.55,.43,.17)),corail_mat('co4',(.66,.22,.30))]
def branchu(nom,s,mat,prof=5,ep=.030,eventail=False):
    r=np.random.default_rng(s);L=[]
    def pousse(p,d,l,e,k):
        n=8;C=[p];q=p.copy();dd=d.copy()
        for i in range(n):dd=dd+r.normal(0,.10,3)*(np.array([1,.15,1]) if eventail else 1)+np.array([0,0,.05]);dd/=np.linalg.norm(dd);q=q+dd*l/n;C.append(q.copy())
        L.append(tube(nom+str(len(L)),C,np.linspace(e,e*.72,n+1) if k else np.concatenate([np.linspace(e,e*.8,n),[e*.35]]),mat,9))
        if k:
            for _ in range(r.integers(2,4)):nd=dd+r.normal(0,.62,3)*(np.array([1,.12,1]) if eventail else 1);nd[2]=abs(nd[2])*.8+.12;pousse(q,nd/np.linalg.norm(nd),l*r.uniform(.68,.92),e*.74,k-1)
    for _ in range(3 if not eventail else 2):d=np.array([r.normal(0,.5),r.normal(0,.12 if eventail else .5),1.]);pousse(np.zeros(3),d/np.linalg.norm(d),.17,ep,prof)
    o=reunit(L,nom);o.location=(0,-60,0);return o
def cerveau(nom,s,mat):
    n,m=130,260;v=np.linspace(0,np.pi*.62,n);t=np.linspace(0,2*np.pi,m,endpoint=False);V,T=np.meshgrid(v,t,indexing='ij');D=np.stack([np.sin(V)*np.cos(T),np.sin(V)*np.sin(T),np.cos(V)],-1);g=np.abs(perlin(D[...,0]*6+s,D[...,1]*6,D[...,2]*6)+.4*perlin(D[...,0]*12+s,D[...,1]*12,D[...,2]*12));r=.30*(1+.12*fbm(D[...,0]*2+s,D[...,1]*2,D[...,2]*2,3)-.09*np.exp(-(g/.07)**2));o=nappe(nom,(D*r[...,None]*np.array([1,1,.8]))[:, ::-1],mat,True);o.location=(0,-60,0);return o
def tubes(nom,s,mat):
    r=np.random.default_rng(s);L=[]
    for i in range(11):
        h=r.uniform(.18,.48);a=r.normal(0,.09,2);d=r.normal(0,.10,2);u=np.linspace(0,1,14);C=np.stack([a[0]+d[0]*u*2,a[1]+d[1]*u*2,h*u],1);C=np.concatenate([C,C[::-1][:6]]);R=np.concatenate([.030+.016*u,(.030+.016*u[::-1][:6])*.72]);L.append(tube(nom+str(i),C,R,mat,16))
    o=reunit(L,nom);o.location=(0,-60,0);return o
CO=[branchu('br0',1,CM[0]),branchu('br1',2,CM[1]),branchu('ev0',3,CM[2],5,.022,True),branchu('ev1',5,CM[4],5,.022,True),cerveau('ce0',4,CM[3]),tubes('tu0',6,CM[2]),tubes('tu1',7,CM[1])];dit('coraux')
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
def tombe(x,y):
    h,p,n,_,o,_=S.ray_cast(dg,Vector((x,y,9)),Vector((0,0,-1)));return (p,n,o) if h else (None,None,None)
k=0
while k<150:
    q=ROC[rg.integers(0,7)] if rg.random()<.72 else None
    x,y=(q[0]+rg.normal(0,.55)*q[2][0],q[1]-abs(rg.normal(0,.55))*q[2][1]) if q else (rg.uniform(-2.6,2.9),rg.uniform(5.6,12))
    p,n,o=tombe(x,y)
    if p is None or p.z>1.0 or n.z<.25:continue
    if q is None and abs(x-.35)<.75:continue
    c=CO[rg.integers(len(CO))];e=rg.uniform(.42,1.0)*(1+.03*y);copie(c,pose(p.x,p.y,p.z-.03,rg.uniform(-.7,.7),e,rg.normal(0,.12),n.x*.4));k+=1
# anémones et coraux luisants
LU=[lueur('l0',(.10,.95,.80),2.2),lueur('l1',(1.,.25,.62),2.2),lueur('l2',(.35,.55,1.),2.6)];PL=[]
def anemone(nom,s,mat):
    r=np.random.default_rng(s);L=[]
    for i in range(46):
        a=r.uniform(0,6.28);d=r.uniform(.1,.9);u=np.linspace(0,1,9);l=r.uniform(.16,.27);C=np.stack([np.cos(a)*(.05*d+l*d*np.sin(u*1.3)*.8),np.sin(a)*(.05*d+l*d*np.sin(u*1.3)*.8),l*u*(1-.35*d*u)+.02*np.sin(u*8+i)],1);L.append(tube(nom+str(i),C,np.linspace(.011,.006,9)+np.array([0]*8+[.004]),mat,7))
    o=reunit(L,nom);o.location=(0,-60,0);return o
AN=[anemone(f'an{i}',i,LU[i]) for i in range(3)]
for x,y,i,e in[(-2.0,6.0,0,1.),(-1.55,7.1,1,.9),(2.55,6.5,1,1.1),(1.95,5.9,0,.8),(-2.9,6.1,2,1.),(3.3,6.6,0,1.),(.75,7.2,2,.8),(-.1,8.8,1,.8),(1.3,10.5,0,1.2),(-3.4,9.4,1,1.6),(4.3,10.7,2,1.7),(-.9,6.3,2,.7),(2.35,9.2,0,1.2),(.1,19.2,0,2.4),(-1.2,20,1,2.2),(1.2,19.6,2,2.2)]:
    p,n,o=tombe(x,y)
    if p is None:continue
    copie(AN[i],pose(p.x,p.y,p.z-.02,rg.uniform(0,6),e));PL.append(lampe('POINT',f'pl{len(PL)}',(p.x,p.y-.05,p.z+.28*e),(p.x,p.y,0),[(.10,.95,.80),(1.,.25,.62),(.35,.55,1.)][i],5.5*e*e,.12))
dit('vie');camera(LARG);fond=ciel((.10,.42,.70),1.);so=lampe('SUN','jour',(-6,2,30),(0,12,0),(1.,.98,.90),7,angle=.10)
def allume(q):
    so.hide_render=q!='a';fond.inputs[1].default_value=.75 if q=='b' else 0
    for l in PL:l.hide_render=q!='c'
    for m in LU:next(n for n in m.node_tree.nodes if n.type=='EMISSION').inputs[1].default_value=1.9 if q=='c' else 0
R={}
for q in 'abc':allume(q);R[q]=rend(f'{OUT}/mer_{q}.exr',LARG,SPP,4)[...,:3].astype(np.float16)
d=disparite(f'{OUT}/mer_d.exr',LARG);np.savez_compressed(f'{OUT}/mer.npz',d=d.astype(np.float32),**R);dit('fini')
