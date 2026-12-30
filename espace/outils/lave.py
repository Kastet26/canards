"""La caverne de lave : orgues basaltiques, voûte, arche, deux chutes. Le lac et les chutes sont repeints en direct par la page (masque)."""
from kit import *
LARG=int(sys.argv[1]);SPP=int(sys.argv[2]);OUT=sys.argv[3];LAC=-1.62
rg=np.random.default_rng(5)
# matière du basalte
def roche(nom,cl=1.):
    m=M(nom,.62,.45);b=m.bruit(1.7,10,rug=.68);v=m.voro(5.5);c=m.rampe(b,(.30,(.010*cl,.009*cl,.010*cl)),(.52,(.045*cl,.038*cl,.036*cl)),(.72,(.11*cl,.085*cl,.075*cl)));m.e('Base Color',c);m.e('Roughness',m.rampe(m.bruit(6,6),(.3,.38),(.7,.85)))
    h=m.math('ADD',m.math('MULTIPLY',m.bruit(9,10,rug=.7),.8),m.math('MULTIPLY',v,.35));return m.bosse(h,.75,.09).m
RO=roche('roche');OR=roche('orgues',1.25);LV=lueur('lave',(1.,.21,.018),7.5);LF=lueur('chute',(1.,.26,.03),15)
# la voûte : une galerie qui se resserre puis s'ouvre
def galerie():
    n,m=620,760;y=4.2*np.exp(np.linspace(0,1,n)**1.05*np.log(62/4.2));t=np.linspace(-.62,np.pi+.62,m);Y,T=np.meshgrid(y,t,indexing='ij')
    lar=np.interp(Y,[4,7,11,16,24,38,62],[2.3,2.9,3.3,4.7,7.6,11,14]);hau=np.interp(Y,[4,7,11,16,24,38,62],[1.55,1.75,2.4,4.2,8.5,13,16]);cx=np.interp(Y,[4,10,18,30,62],[.05,.1,.5,1.6,3.0])
    X=cx+lar*np.cos(T);Z=hau*np.sin(T)-.4;k=np.clip(Y/12,.45,2.4)
    r=.55*(cretes(X/k*.55,Y/k*.42,Z/k*.55,6)-1.0)+.40*fbm(X/k*.30+4,Y/k*.28,Z/k*.30,3)+.05*fbm(X*4,Y*4,Z*4,4)
    st=np.clip(perlin(X/k*1.15+31,Y/k*.75,3.3)*1.7-.38,0,1)**1.3*ss(.35,.9,np.sin(T))   # stalactites
    P=np.stack([X-np.cos(T)*r*k*.95,Y,Z-np.sin(T)*r*k*.95-st*1.9*k*(1+.25*fbm(X*2,Y*2,0,3))],-1);return nappe('galerie',P[:, ::-1],RO)
galerie();dit('galerie')
# les orgues : prismes à six pans
def orgues(nom,cx,cy,lx,ly,f,r=.21,seuil=LAC-.2):
    V,F=[],[];n=0
    for j in range(int(-ly/(r*1.5))-1,int(ly/(r*1.5))+2):
        for i in range(int(-lx/(r*1.732))-1,int(lx/(r*1.732))+2):
            x=(i+.5*(j%2))*r*1.732;y=j*r*1.5;h=f(x,y)
            if h is None:continue
            h+=rg.normal(0,.055)+.42*float(perlin(x*1.9+cx,y*1.9+cy,.5));
            if h<seuil:continue
            a=np.arange(6)*np.pi/3+np.pi/6;rr=r*.975*(1+rg.normal(0,.045,6));bi=.026;px=cx+x+np.cos(a)*rr;py=cy+y+np.sin(a)*rr;inc=rg.normal(0,.05,2);zt=h+(np.cos(a)*inc[0]+np.sin(a)*inc[1])*r
            q=1-bi/r;V+=[*zip(px,py,[LAC-1.2]*6),*zip(px,py,zt-bi),*zip(cx+x+np.cos(a)*rr*q,cy+y+np.sin(a)*rr*q,zt)]
            for k in range(6):F+=[(n+k,n+(k+1)%6,n+6+(k+1)%6,n+6+k),(n+6+k,n+6+(k+1)%6,n+12+(k+1)%6,n+12+k)]
            F+=[(n+12,n+13,n+14,n+15),(n+12,n+15,n+16,n+17)];n+=18
    return maille(nom,V,F,OR,lisse=False)
butte=lambda lx,ly,b,p=1.6:lambda x,y:(LAC-.5+(b-LAC+.5)*max(0,1-(abs(x/lx)**p+abs(y/ly)**p))**.75) if abs(x/lx)**p+abs(y/ly)**p<1 else None
orgues('o1',-1.75,6.9,1.45,1.5,butte(1.45,1.5,.15),.135);orgues('o2',2.55,7.6,1.45,1.7,butte(1.45,1.7,.62),.15);orgues('o3',.55,10.4,1.15,1.0,butte(1.15,1.0,-.62),.15);orgues('o4',-3.4,12.5,2.0,2.2,butte(2.0,2.2,1.5),.21);orgues('o5',4.6,15,2.2,2.4,butte(2.2,2.4,1.9),.23);orgues('o6',-.9,18.5,1.4,1.2,butte(1.4,1.2,-.15),.23);orgues('o7',.85,5.6,.55,.42,butte(.55,.42,-1.22),.11);orgues('o8',-.55,8.2,.5,.42,butte(.5,.42,-1.18),.12);dit('orgues')
# une arche de pierre au loin
t=np.linspace(0,1,170);C=np.stack([-6.2+14.4*t,21.5+1.2*np.sin(t*5),-2.4+7.6*np.sin(np.pi*np.clip(t*.98+.01,0,1))**.62],1)
tube('arche',C,1.15+.55*(np.abs(t-.5)*2)**2,RO,110,lambda P,a,u:.55*(cretes(P[...,0]*.55,P[...,1]*.55,P[...,2]*.55,5)-1.05)+.10*fbm(P[...,0]*2.5,P[...,1]*2.5,P[...,2]*2.5,4))
# le lac et les chutes
lac=maille('lac',[(-40,3.5,LAC),(40,3.5,LAC),(40,90,LAC),(-40,90,LAC)],[(0,1,2,3)],LV)
def chute(nom,cx,y,l,z1):
    u=np.linspace(-1,1,60);v=np.linspace(0,1,120);V,U=np.meshgrid(v,u,indexing='ij');la=l*(.72+.28*V**.6)*(1+.10*fbm(U*0+3,V*4,cx,3));P=np.stack([cx+U*la+.10*np.sin(V*7+cx),y-.35*l*(1-U*U)-.5*V**2,z1+(LAC-z1)*V],-1);return nappe(nom,P,LF)
ch=[chute('c1',2.35,29,1.55,9.5),chute('c2',-3.05,15.2,.34,3.6)]
camera(LARG)
bleu=[lampe('AREA','trou',(-2.2,22,6.4),(.6,14,-1.6),(.30,.55,1.),5200,1.6),lampe('AREA','av',(-1.3,2.4,.9),(1.2,9,-.5),(.28,.5,1.),130,.8),lampe('AREA','lim',(2.6,17.5,3.4),(1.4,6,-.3),(.25,.6,1.),900,1.2)]
ciel((.05,.05,.08),0)
def allume(lave,froid):
    for o in[lac,*ch]:o.visible_diffuse=o.visible_glossy=lave;o.visible_camera=True
    for o in bleu:o.hide_render=not froid
    for m in(LV,LF):
        e=next(n for n in m.node_tree.nodes if n.type=='EMISSION');e.inputs[1].default_value=(7.5 if m is LV else 15) if lave else 0
Q=sys.argv[4] if len(sys.argv)>4 else 'tout'
allume(True,False);a=rend(f'{OUT}/lave_a.exr',LARG,SPP)
allume(False,True);b=rend(f'{OUT}/lave_b.exr',LARG,SPP)
d=disparite(f'{OUT}/lave_d.exr',LARG)
# masque : 1 pour le lac, .5 pour les chutes
for o in S.objects:
    if o.type=='MESH':o.data.materials.clear();o.data.materials.append(bpy.data.materials.get('noir') or lueur('noir',(0,0,0),0))
lac.data.materials[0]=lueur('m1',(1,0,0),1)
for o in ch:o.data.materials[0]=lueur('m2',(0,1,0),1)
for o in[lac,*ch]:o.visible_camera=True
S.cycles.use_denoising=False;S.cycles.samples=16;S.render.filepath=f'{OUT}/lave_m.exr';bpy.ops.render.render(write_still=True);m=lit(f'{OUT}/lave_m.exr')
np.savez_compressed(f'{OUT}/lave.npz',a=a[...,:3].astype(np.float16),b=b[...,:3].astype(np.float16),d=d.astype(np.float32),m=m[...,:2].astype(np.float16));dit('fini')
