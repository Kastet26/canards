"""Pièces à conviction et armes, photographiées sur un plateau de velours."""
import sys;sys.path.insert(0,'.')
from kit import *
quoi=sys.argv[1];W=int(sys.argv[2]);SPP=int(sys.argv[3])
vide();R.seed(3)
OR=mat('or','#e0aa48',.18,1);AC=mat('ac','#c0c6ce',.2,1);V=mat('verre','#f4faf8',.02,trans=1);IV=mat('iv','#f2e8d0',.35,sss=.2);P=mat('porc','#f6f2ea',.12,coat=.7);BO=bois('bo','#3a1c0e','#7a4422',.35,.5);CL=bois('cl','#a87440','#d0a066',.5,.2);FT=mat('fonte','#1c1c20',.4,.8)
SOL=bois('sol','#1c0d07','#40200f',.22,.7,.7)
box(0,0,-.1,9,9,.1,SOL,0);box(0,0,0,2.5,2.5,.05,mat('vel','#0f3a34',.95,sheen=.7,bump=.15,bs=80),.02)
for a in(-1,1):box(a*1.25,0,0,.09,2.59,.09,OR,.02);box(0,a*1.25,0,2.59,.09,.09,OR,.02)
lampe(-2.4,1.6,3.4,230,'#ffdcb0',type='AREA',taille=1.1,cible=(0,0,.2));lampe(2.8,2.2,1.8,90,'#9cc0ff',type='AREA',taille=1.2,cible=(0,0,.2));lampe(.5,-3.4,2.4,40,'#ffd0a0',type='AREA',taille=1.6,cible=(0,0,.2));ciel('#3a4458',.2)
camera((0,-3.7,4.3),(0,.02,.22),lens=80)
PILE.append(Matrix.Translation((0,0,.05)))
def gant(s,m):
    c=PILE[-1].copy();PILE.append(c@Matrix.Rotation(math.radians(-s*12),4,'Z')@Matrix.Diagonal((s,1,1,1)))
    coussin(0,-.12,.0,.62,.66,.17,m,e=.45)
    for x,l,a in((-.24,.44,9),(-.085,.55,3),(.08,.52,-3),(.23,.4,-10)):tube([(x,.1,.085),(x-math.sin(math.radians(a))*l*.55,.16+l*.55,.1),(x-math.sin(math.radians(a))*l,.16+l,.075)],.083,m,rs=[1,1,.82]);boule(x-math.sin(math.radians(a))*l,.16+l,.075,.068,m)
    tube([(.2,-.3,.08),(.42,-.12,.1),(.52,.14,.075)],.092,m,rs=[1.1,1,.8]);boule(.52,.14,.075,.074,m)
    box(0,-.62,.0,.56,.36,.17,m,.07);tube([(-.29,-.46,.09),(-.1,-.47,.175),(.1,-.47,.175),(.29,-.46,.09)],.014,OR)
    for x in(-.14,0,.14):tube([(x,-.1,.176),(x*1.05,.12,.182)],.01,mat('cou','#1a0c08',.5))
    PILE.pop()
def pas(genre,x,y,a,s):
    m=mat('boue','#5a3a1e',.55,coat=.35,bump=.7,bs=22,var=.3) if genre!='p' else mat('pout','#e8dcc4',.9,sheen=.5,bump=.4,bs=30)
    def ov(cx,cy,rx,ry,co=.0):return [(cx+rx*math.cos(t)*(1+co*math.sin(t)),cy+ry*math.sin(t)) for t in[i/40*2*PI for i in range(40)]]
    with at(x,y,a):
        PILE[-1]=PILE[-1]@Matrix.Diagonal((s,1,1,1))
        if genre=='b':
            for i in range(9):
                yy=-.02+i*.092;w=.2*math.sqrt(max(.1,1-((yy-.36)/.5)**2))+.02;[box(k*w*.55+.02,yy,0,w*.85,.052,.045,m,.018,(0,0,k*24)) for k in(-1,1)]
            [box(0,-.5+i*.085,0,.32-.05*abs(i-1.5)*.6,.052,.045,m,.018) for i in range(4)]
            tour([(.232,0),(.262,0),(.262,.035),(.232,.035)],.02,.36,0,m,48,ech=(1,2.0,1));tour([(.19,0),(.22,0),(.22,.035),(.19,.035)],0,-.38,0,m,40,ech=(1,1.15,1))
        elif genre=='v':forme(ov(.03,.28,.2,.42,.12),.03,m,bev=.012);forme([(-.15,-.62),(.15,-.62),(.16,-.36),(-.16,-.36)],.03,m,bev=.012);tour([(0,0),(.05,.0),(.05,.012),(0,.012)],0,-.49,.03,m)
        else:
            ro=mat('chaus','#a8324a',.9,sheen=.8,bump=.25,bs=50);forme([(-.17,-.55),(-.08,-.62),(.08,-.62),(.17,-.55),(.19,-.2),(.2,.1),(.24,.4),(.16,.62),(.02,.68),(-.12,.6),(-.2,.38),(-.18,.1)],.06,m,bev=.02);boule(.02,.32,.05,.27,ro,(.92,1.32,.85));boule(.02,.02,.09,.17,mat('inte','#4a1420',.95),(.9,.75,.6));tube([(-.19,-.02,.08),(-.13,.0,.2),(.03,.01,.25),(.18,.0,.2),(.24,-.02,.08)],.045,m);[boule(.02+.07*math.cos(i*2.4),.3+.07*math.sin(i*2.4),.3+.03*(i%3),.05,m,n=10) for i in range(14)]
def corde(pts,r,m1,m2):
    # torsade autour d'un chemin
    n=len(pts)
    for k in range(3):
        q=[]
        for i in range(n):
            p=Vector(pts[i]);t=(Vector(pts[min(n-1,i+1)])-Vector(pts[max(0,i-1)])).normalized();a=t.cross(Vector((0,0,1))).normalized();b=t.cross(a);w=i*.75+k*2*PI/3;q.append(tuple(p+a*r*.62*math.cos(w)+b*r*.62*math.sin(w)))
        tube(q,r*.62,m1 if k else m2,res=4)
if quoi=='gauche':gant(1,mat('cg','#8a2a1c',.4,coat=.3,bump=.25,bs=40)) # paume cachée, pouce à droite
if quoi=='droite':gant(-1,mat('cg','#1f3a5a',.4,coat=.3,bump=.25,bs=40))
if quoi=='violette':
    box(-.18,.1,0,.62,.32,.6,V,.07);box(-.18,.1,.04,.52,.23,.42,mat('par','#8a4ad8',.05,coat=.5,em=.2),.05);cyl(-.18,.1,.6,.09,.09,OR);boule(-.18,.1,.8,.13,mat('bou','#a06af0',.03,trans=.6,coat=1));box(-.18,-.066,.2,.3,.01,.2,IV,.004)
    vi=mat('vio','#6a2ac8',.6,sheen=.8);ve=mat('ve','#2f6a2c',.5,var=.3,bs=10)
    for j,(x,y,s) in enumerate(((.42,-.25,1),(.68,.02,.85),(.2,-.55,.9),(.62,-.55,.75),(-.35,-.55,.8))):
        for i in range(5):a=i*2*PI/5+j;boule(x+.1*s*math.cos(a),y+.1*s*math.sin(a),.09,.085*s,vi,(1,1,.35))
        boule(x,y,.12,.032*s,mat('ja','#f0c020',.5));tube([(x,y,.06),(x+.15,y-.12,.03),(x+.2,y-.38,.03)],.014,ve)
if quoi=='tabac':
    br=bois('bruy','#4a1a0a','#8a3c18',.2,.9);tour([(0,0),(.16,.02),(.24,.16),(.25,.34),(.21,.44),(.15,.44),(.15,.2),(0,.18)],-.4,-.1,0,br);tube([(-.25,-.06,.12),(.05,.02,.16),(.4,.14,.24)],.07,br,rs=[1.2,.9,.75]);tube([(.4,.14,.24),(.7,.26,.3),(.95,.36,.26)],.05,mat('eb','#0c0a0a',.12,coat=1),rs=[1.0,.9,.8]);tour([(.062,0),(.066,.08)],.36,.125,.23,OR,rot=(0,75,18))
    ta=mat('ta','#7a4a1c',.95,bump=.8);[tube([(a:=R.uniform(-.75,.6),b:=R.uniform(-.85,-.35),.02),(a+R.uniform(-.1,.1),b+R.uniform(-.1,.1),.06),(a+R.uniform(-.14,.14),b+R.uniform(-.14,.14),.02)],.011,ta) for i in range(110)];cyl(-.4,-.1,.38,.145,.04,mat('br','#ff5a18',.8,em=3,var=.8,bs=14))
if quoi=='menthe':
    ve=mat('ve','#3a9a4a',.45,coat=.2,bump=.35,bs=18,var=.25)
    def f(x,y,z,l,az,inc):
        n=10;VV=[];F=[]
        for i in range(n+1):
            t=i/n;w=l*.33*math.sin(PI*min(1,t**.8*.98+.01))*(1+.1*(i%2));X=l*t;Z=l*(math.sin(inc)*t-.35*t*t);VV+=[(X,-w,Z+w*.3),(X,0,Z),(X,w,Z+w*.3)]
            if i:k=i*3;F+=[(k-3,k,k+1,k-2),(k-2,k+1,k+2,k-1)]
        o=objet('f',VV,F);o.matrix_basis=Matrix.Translation((x,y,z))@Matrix.Rotation(az,4,'Z');q=o.modifiers.new('e','SOLIDIFY');q.thickness=.012;pose(o,ve,0,True,1)
    for (x0,y0_,a0) in((-.75,-.35,.45),(-.55,.35,-.15)):
        for i in range(6):
            x=x0+math.cos(a0)*i*.2;y=y0_+math.sin(a0)*i*.2;[f(x,y,.07,.36-.035*i,a0+s*1.05,.45) for s in(-1,1)]
        tube([(x0-.1,y0_-.02,.05),(x0+math.cos(a0)*.6,y0_+math.sin(a0)*.6,.09),(x0+math.cos(a0)*1.15,y0_+math.sin(a0)*1.15,.07)],.02,ve);f(x,y,.08,.2,a0,.5)
    for i,(x,y) in enumerate(((.55,-.5),(.8,-.2),(.25,-.72))):
        tour([(0,0),(.12,.0),(.15,.05),(.12,.1),(0,.1)],x,y,.0,P);[tube([(x+.02*math.cos(a),y+.02*math.sin(a),.105),(x+.08*math.cos(a+.5),y+.08*math.sin(a+.5),.104),(x+.14*math.cos(a+1),y+.14*math.sin(a+1),.07)],.014,mat('ro','#2ab06a',.3)) for a in[k*PI/3 for k in range(6)]]
if quoi in('bottes','vernis','pantoufles'):
    g={'bottes':'b','vernis':'v','pantoufles':'p'}[quoi];pas(g,-.36,-.18,8,1);pas(g,.38,.22,-8,-1)
if quoi=='porto':
    vin=mat('vin','#8a0c20',.05,coat=1,em=.12);tour([(0,0),(.27,0),(.27,.015),(.04,.05),(.03,.42),(.1,.5),(.22,.66),(.23,.9),(.19,1.08),(.18,1.08),(.215,.9),(.205,.67),(.09,.52),(0,.5)],.1,.1,0,V,64);tour([(0,.0),(.085,.02),(.2,.17),(.208,.3),(0,.3)],.1,.1,.505,vin,64)
    cyl(-.6,-.35,.0,.09,.2,CL,rot=(90,0,30),r2=.075);[boule(x,y,.0,r,vin,(1,1,.25)) for x,y,r in((.5,-.5,.13),(.68,-.36,.05),(.36,-.66,.06))]
if quoi=='champagne':
    ch=mat('cha','#e8b848',.05,coat=1,em=.25);tour([(0,0),(.25,0),(.25,.015),(.03,.05),(.022,.45),(.06,.55),(.12,.75),(.13,1.15),(.115,1.35),(.105,1.35),(.118,1.15),(.108,.76),(0,.58)],.15,.1,0,V,64);tour([(0,0),(.1,.18),(.115,.55),(0,.55)],.15,.1,.585,ch,64);[boule(.15+R.uniform(-.07,.07),.1+R.uniform(-.07,.07),R.uniform(.7,1.13),.011,V,n=10) for i in range(30)]
    m=CL;tour([(0,0),(.09,0),(.095,.14),(.08,.18),(.13,.24),(.13,.32),(.06,.37),(0,.37)],-.55,-.45,.12,m,40,(90,0,35));[tube([(-.2+.12*math.cos(i/12*2*PI),-.62+.12*math.sin(i/12*2*PI),.03+.05*(i%2)) for i in range(12)],.01,AC,True)]
if quoi=='tisane':
    tour([(0,0),(.42,0),(.56,.06),(.57,.075),(.4,.04),(0,.03)],0,.05,0,P,64);tour([(0,0),(.16,0),(.17,.03),(.3,.2),(.36,.42),(.345,.42),(.285,.21),(.14,.05),(0,.05)],0,.05,.04,P,64);cyl(0,.05,.38,.335,.012,mat('tis','#c08a2a',.04,trans=.3,coat=1),n=64);tube([(.33,.05,.4),(.52,.03,.4),(.5,.02,.22),(.28,.04,.18)],.03,P);tour([(.355,0),(.362,.012),(.35,.012)],0,.05,.45,OR,64)
    [tube([(-.1,-.27,.44),(-.18,-.4,.36),(-.22,-.6,.06),(-.3,-.75,.04)],.007,IV)];box(-.34,-.84,.0,.17,.2,.012,mat('eti','#2f7a4a',.7),.004,(0,0,20));fl=mat('cam','#fbf8ee',.7)
    for x,y in((.7,-.5),(.45,-.72),(.86,-.2)):[boule(x+.07*math.cos(k*PI/5),y+.07*math.sin(k*PI/5),.05,.04,fl,(1,1,.3),n=12) for k in range(10)];boule(x,y,.07,.045,mat('ja','#f0b818',.7,bump=.6),n=16)
if quoi=='chandelier':
    with at(0,.1,28):
        with at(-.75,0,0,.2):
            pass
        PILE[-1]=PILE[-1]@Matrix.Translation((-.8,0,.24))@Matrix.Rotation(PI/2,4,'Y')
        tour([(0,0),(.26,0),(.26,.03),(.18,.08),(.07,.13),(.05,.2),(.1,.27),(.05,.34),(.04,.6),(.085,.7),(.05,.78),(.05,.9),(.15,.97),(.16,1.0),(.06,1.0),(.06,1.1),(.045,1.1),(0,1.05)],0,0,0,OR,64);cyl(0,0,1.02,.045,.55,IV)
if quoi=='tisonnier':
    with at(0,0,35):tube([(-1.1,0,.06),(0,0,.07),(.95,0,.06)],.032,FT);tube([(.95,0,.06),(1.12,0,.06),(1.16,.16,.06),(1.05,.24,.06)],.03,FT,rs=[1,1,.9,.3]);tube([(-1.1,0,.06),(-1.28,.1,.06),(-1.32,-.08,.06),(-1.12,-.02,.06)],.03,OR);[tour([(.0,0),(.06,.02),(.06,.05),(0,.07)],-1.02+i*.12,0,.06,OR,rot=(0,90,0)) for i in(0,3)]
    [boule(R.uniform(.4,.95),R.uniform(-.1,.35),.0,R.uniform(.02,.06),mat('cen','#2a2624',.95,bump=1),(1,1,.5),n=10) for i in range(16)]
if quoi=='rouleau':
    with at(0,.05,28):PILE[-1]=PILE[-1]@Matrix.Translation((-.62,0,.18))@Matrix.Rotation(PI/2,4,'Y');cyl(0,0,0,.17,1.24,CL,bev=.03,n=64);[tour([(0,0),(.05,0),(.045,.08),(.075,.24),(.06,.34),(0,.37)],0,0,z,mat('poi','#a02a20',.3,coat=.6),32,(r,0,0)) for z,r in((1.24,0),(0,180))]
    [boule(R.gauss(.1,.45),R.gauss(-.55,.16),0,R.uniform(.02,.05),mat('far','#faf6ea',1),(1,1,.3),n=10) for i in range(50)]
if quoi=='poison':
    ve=mat('fla','#1a6a4a',.03,trans=.8,coat=.4);tour([(0,0),(.3,0),(.34,.05),(.34,.45),(.2,.62),(.1,.68),(.1,.85),(.14,.88),(.14,.93),(.08,.93),(.08,.66),(.3,.44),(.3,.05),(0,.04)],.05,.1,0,ve,64);tour([(0,0),(.29,0),(.29,.3),(0,.3)],.05,.1,.05,mat('ve2','#5ad03a',.05,em=.5,trans=.3),64);cyl(.05,.1,.86,.085,.2,CL,r2=.1)
    a=IV;forme([(-.17,-.13),(.17,-.13),(.17,.15),(-.17,.15)],.008,a,.05,-.262,.24,.002,(90,0,0));n=mat('nr','#141010',.7);boule(.05,-.27,.27,.062,n,(1,.2,1));box(.05,-.272,.185,.07,.01,.05,n,.01);[boule(.05+k*.024,-.283,.265,.017,a,(1,.3,1),n=14) for k in(-1,1)];[tube([(.05-s*.1,-.275,.15),(.05+s*.1,-.275,.2)],.011,n) for s in(-1,1)]
    [boule(x,y,0,r,MATS['ve2'],(1,1,.3)) for x,y,r in((-.55,-.45,.1),(-.72,-.3,.045),(-.4,-.62,.05))]
if quoi=='corde':
    m1=mat('c1','#8a1424',.6,sheen=.8);m2=OR;pts=[]
    for i in range(150):t=i/149;a=t*2*PI*2.6;r=.32+.3*t;pts.append((r*math.cos(a)-.05,r*math.sin(a)*.86+.12,.08+.05*math.sin(a*1.6)+.03*t))
    corde(pts,.075,m1,m2);x,y,z=pts[-1];boule(x,y-.04,z,.13,m2);[tube([(x+.09*math.cos(i*2.4)*.5,y-.1,z),(x+.16*math.cos(i*2.4),y-.3,.05+.05*(i%3)),(x+.24*math.cos(i*2.4),y-.58,.03+.03*(i%3))],.014,m1 if i%3 else m2) for i in range(36)]
if quoi=='billard':
    ch=mat('cha','#c83a2a',.95,sheen=.6,bump=.8,bs=60);tube([(-.95,.42,.14),(-.6,.4,.16),(-.25,.22,.17),(.05,-.05,.22),(.25,-.18,.26)],.17,ch,rs=[.95,1.05,.95,1.2,1.75]);[tube([(-.95+i*.055,.42+.17*math.cos(k/10*PI)*-1,.14+.17*math.sin(k/10*PI)*1.02) for k in range(11)],.02,IV) for i in range(3)];boule(.45,-.32,.29,.29,mat('bn','#101012',.05,coat=1));boule(.45-.05,-.32-.14,.29+.235,.12,IV,(1,1,.2),(26,-10,0))
    tube([(.40+.04*math.cos(i/12*2*PI),-.50+.035*math.sin(i/12*2*PI)+.0,.548+.0) for i in range(12)],.011,FT,True)
if quoi=='saucisson':
    s=mat('sau','#8a4a38',.75,bump=1,bs=14,var=.45);tube([(-.9,.35,.2),(-.5,.2,.22),(0,.0,.22),(.4,-.14,.21)],.21,s,rs=[.35,1.05,1.05,1]);
    with at(.44,-.155,-19):
        PILE[-1]=PILE[-1]@Matrix.Translation((0,0,.21))@Matrix.Rotation(PI/2,4,'Y')
        cu=mat('cou','#a83238',.35,coat=.4);cyl(0,0,0,.207,.015,cu);[cyl(.185*math.sqrt(i/30)*math.cos(i*2.4),.185*math.sqrt(i/30)*math.sin(i*2.4),.012,R.uniform(.012,.026),.006,mat('gras','#f2d8cc',.4),n=10) for i in range(30)]
    for i in range(3):cyl(.62+i*.17,-.42-i*.08,.02+i*.035,.2,.035,MATS['cou'],rot=(10*i,8,0));[cyl(.62+i*.17+.17*math.sqrt(k/18)*math.cos(k*2.4),-.42-i*.08+.17*math.sqrt(k/18)*math.sin(k*2.4),.052+i*.035,.018,.006,MATS['gras'],n=10,rot=(10*i,8,0)) for k in range(18)]
    fi=mat('fi','#e8dcc0',.9);[tube([(x+.0+.225*math.cos(a/12*2*PI)*.35,.2-(x+.5)*.4+.225*math.cos(a/12*2*PI)*.93,.21+.225*math.sin(a/12*2*PI)) for a in range(12)],.012,fi,True) for x in(-.55,-.2,.15)];tube([(-.9,.35,.2),(-1.02,.42,.1),(-1.1,.3,.03),(-1.0,.22,.03)],.014,fi)
if quoi=='cle':
    with at(0,0,33):
        m=mat('acu','#8e98a4',.28,1,bump=.1,bs=30);ro=mat('rou','#a02018',.35,coat=.6);box(-.25,0,.03,1.5,.17,.1,ro,.035);box(-.25,0,.045,1.3,.08,.1,m,.02);cyl(-1.0,0,.03,.12,.1,ro)
        forme([(.45,-.1),(.72,-.24),(.95,-.24),(1.08,-.16),(1.08,-.07),(.8,-.05),(.8,.1),(.62,.16),(.45,.1)],.15,m,bev=.02);forme([(.66,.14),(.86,.1),(1.1,.1),(1.1,.2),(.92,.33),(.7,.33)],.13,m,0,0,.01,.02);cyl(.6,-.0,.04,.075,.12,OR,rot=(0,0,0))
    [boule(R.uniform(-.9,.9),R.uniform(-.8,-.4),0,.03,mat('hui','#14100c',.05,coat=1),(1.4,1,.2),n=12) for i in range(9)]
for o in bpy.context.scene.objects:
    if o.type=='MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name in('verre','par','fla','bou'):o.visible_shadow=False
bpy.context.scene.cycles.transmission_bounces=24
rend('/home/user/manoir3d/e_'+quoi+'.png',W,W,SPP,expo=.3)
