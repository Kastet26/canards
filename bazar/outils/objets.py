"""Le bazar de minuit : les objets absurdes du catalogue, modélisés un par un et posés sur le présentoir de la boutique.
   Chaque objet est calculé dans la boutique entière (mêmes lumières, mêmes reflets) mais seul, sur fond transparent, avec son ombre.
   SPP=128 ECH=1.5 python objets.py rendus/objets [ids…]     écrit un .exr par objet et objets.json (place de l'image dans celle de la boutique)
   Pour ajouter un objet : une fonction décorée par @objet('identifiant', k=taille, rz=tourné, incl=penché vers la caméra), puis sa ligne dans ../catalogue.js."""
import bpy,sys,os,math,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import boutique as B
OBJ={}
def objet(nom,k=1,rz=0,incl=0):
    def d(f):OBJ[nom]=(f,k,rz,incl);return f
    return d
# ---------- matières ----------
def OR():return mat('o_or','#e2a626',.2,me=1)
def LAITON():return mat('o_laiton','#c79a45',.25,me=1)
def CHROME():return mat('o_chrome','#e8e8ea',.06,me=1)
def ACIER():return mat('o_acier','#b4b8bc',.3,me=1)
def FONTE():return mat('o_fonte','#2a2c30',.5,me=1,bump=.3,bs=70)
def VERRE(c='#ffffff'):return mat('o_verre'+c,c,0,trans=1,ior=1.5)
def EAU(c='#dff0f6'):return mat('o_eau'+c,c,0,trans=1,ior=1.33)
def PLAST(c,ru=.3):return mat('o_pl%s%s'%(c,ru),c,ru,coat=.4)
def CERAM(c):return mat('o_ce'+c,c,.12,coat=1)
def MAT(c,ru=.6,**k):return mat('o_m%s%s%s'%(c,ru,sorted(k.items())),c,ru,**k)
def BOISC():return bois('o_bois','#8a5426','#b57e42',.4,.3,ech=5)
def BOISF():return bois('o_boisf','#3a2012','#5c3820',.32,.6,ech=5)
def CUIR(c):return mat('o_cu'+c,c,.42,bump=.3,bs=110)
def KRAFT():return mat('o_kraft','#b98f56',.85,bump=.08,bs=220,var=.08)
def PAPIER(c='#efe6d0'):return mat('o_pa'+c,c,.8,bump=.04,bs=200)
def EMI(c,f):return mat('o_em%s%s'%(c,f),c,.4,em=f)
def CIRE(c):return mat('o_ci'+c,c,.42,sss=.5)
def NOIR():return mat('o_noir','#0c0c0e',.3,coat=.5)
def tronc(x,y,z,w,d,h,w2,d2,m,bev=.006):
    """boîte dont le dessus (w2 × d2) n'a pas la taille du dessous (w × d)"""
    a,b,c,e=w/2,d/2,w2/2,d2/2;o=B_objet('tronc',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-c,-e,h),(c,-e,h),(c,e,h),(-c,e,h)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    o.matrix_basis=Matrix.Translation((x,y,z));return pose(o,m,bev)
from kit import objet as B_objet
def bocal(r,h,m,ep=.004,col=.72):
    """bocal creux : fond, paroi, épaule, col"""
    rc=r*col;return tour([(0,0),(r-.004,0),(r,.006),(r,h*.78),(rc,h*.9),(rc,h),(rc-ep,h),(rc-ep,h*.9),(r-ep,h*.78),(r-ep,ep+.004),(0,ep+.004)],0,0,0,m,n=48)
def etiquette(x,y,z,m,rot=(0,0,0),w=.045,h=.07):
    box(x,y,z,w,.002,h,m,.001,rot=rot)
def ficelle(pts,r=.0012):return tube(pts,r,MAT('#d8c8a0',.9))

# ---------- les objets ----------
@objet('rouleau',k=.9,rz=38)
def _():
    o=mat('o_feuille','#e3a824',.3,me=1,bump=.25,bs=140);R=.062
    tour([(.022,0),(R,0),(R,.11),(.022,.11),(.022,0)],-.055,0,R,o,rot=(0,90,0));tour([(.019,0),(.022,0),(.022,.112),(.019,.112),(.019,0)],-.056,0,R,KRAFT(),rot=(0,90,0))
    def f(u,v):
        x=-.054+.108*u
        if v<.3:a=v/.3*PI/2;return(x,-(R+.001)*math.sin(a),R+(R+.001)*math.cos(a))
        if v<.62:return(x,-R-.001-.004*math.sin((v-.3)/.32*PI),R-(v-.3)/.32*(R-.004))
        return(x,-R-.001-(v-.62)/.38*.085,.004+.006*math.sin((v-.62)/.38*PI*2))
    grille(2,40,f,o)
@objet('marteau',k=1)
def _():
    box(0,0,0,.15,.058,.058,VERRE('#a9dfe6'),.011);cyl(0,0,.014,.0125,.31,BOISC(),n=24,bev=.004);cyl(0,0,.058,.017,.02,LAITON(),n=24,bev=.003)
@objet('tasse',k=.7)
def _():
    c=CERAM('#f2ead8');tour([(0,0),(.04,0),(.046,.006),(.05,.095),(.046,.095),(.042,.012),(0,.012)],0,0,0,c);cyl(0,0,.083,.0455,.002,MAT('#2a1408',.15,coat=1),n=40,bev=0)
    for s in(-1,1):tube([(s*.046,0,.078),(s*.088,0,.082),(s*.094,0,.05),(s*.074,0,.022),(s*.046,0,.024)],.0075,c)
    tour([(.047,0),(.0505,0),(.0505,.012),(.047,.012)],0,0,.06,CERAM('#1f4a8a'))
@objet('reveil',k=.85,rz=-22)
def _():
    r=PLAST('#c8201c',.25);cyl(0,.03,.1,.075,.06,r,rot=(90,0,0),n=56);tore(0,-.03,.1,.07,.006,CHROME(),rot=(90,0,0),k=8);cyl(0,-.028,.1,.066,.003,PAPIER('#f4ecd8'),rot=(90,0,0),n=56,bev=0)
    for i in range(12):a=i/12*2*PI;boule(.055*math.sin(a),-.032,.1+.055*math.cos(a),.004 if i%3 else .006,NOIR(),n=8)
    tube([(0,-.033,.1),(.03,-.033,.125)],.003,NOIR());tube([(0,-.034,.1),(-.012,-.034,.148)],.0022,NOIR());boule(0,-.034,.1,.007,CHROME(),n=12)
    for s in(-1,1):
        tube([(s*.03,0,.165),(s*.045,0,.19)],.004,CHROME());boule(s*.052,0,.2,.033,CHROME(),ech=(1,1,.62),rot=(0,s*28,0))
        for y in(-.025,.025):cyl(s*.05-.007,y,.024,.024,.014,MAT('#141416',.7),rot=(0,90,0),n=24,bev=.004);cyl(s*.05-.008,y,.024,.008,.016,CHROME(),rot=(0,90,0),n=12,bev=.001)
    tube([(-.03,0,.165),(-.02,0,.215),(.02,0,.215),(.03,0,.165)],.004,CHROME());boule(0,0,.19,.009,CHROME(),n=12);tube([(0,0,.172),(0,0,.19)],.003,CHROME())
    for y in(-.025,.025):tube([(-.05,y,.024),(.05,y,.024)],.004,CHROME())
@objet('bocal',k=.8,rz=15)
def _():
    bocal(.055,.15,VERRE());cyl(0,0,.146,.044,.016,LAITON(),n=40,bev=.004);tore(0,0,.134,.041,.0022,MAT('#d8c8a0',.9),k=6)
    ficelle([(.04,-.01,.134),(.062,-.03,.12),(.07,-.04,.1)]);etiquette(.074,-.045,.03,KRAFT(),rot=(0,8,25))
@objet('de',k=.55,rz=32)
def _():
    box(0,0,0,.1,.1,.1,PLAST('#f4f1ea',.2),.014);n=NOIR();P=[(u,v) for u in(-.026,.026) for v in(-.028,0,.028)]+[(0,0)]
    for u,v in P:
        boule(u,v,.1,.0095,n,ech=(1,1,.35),n=14);boule(u,-.05,.05+v,.0095,n,ech=(1,.35,1),n=14);boule(.05,u,.05+v,.0095,n,ech=(.35,1,1),n=14);boule(-.05,u,.05+v,.0095,n,ech=(.35,1,1),n=14)
@objet('boussole',k=.78,incl=62)
def _():
    cyl(0,0,0,.078,.02,LAITON(),n=64,bev=.006);cyl(0,0,.02,.068,.002,PAPIER('#f1e7cc'),n=64,bev=0);tore(0,0,.022,.07,.006,LAITON(),n=64,k=10)
    for i in range(16):a=i/16*2*PI;box(.057*math.sin(a),.057*math.cos(a),.022,.002 if i%4 else .004,.012,.0008,NOIR(),0,rot=(0,0,-math.degrees(a)))
    texte('BUFFET',0,.034,.0222,.015,MAT('#8a1410',.5),rot=(0,0,0),ext=.0005)
    for s,c in((1,'#b8201a'),(-1,'#e8e4dc')):pose(B_objet('aig',[(-.008,0,0),(.008,0,0),(0,s*.05,0),(-.008,0,.002),(.008,0,.002),(0,s*.05,.002)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)] if s>0 else [(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)]),PLAST(c,.3),0,False).matrix_world=Matrix.Translation((0,0,.027))@Matrix.Rotation(math.radians(-24),4,'Z')
    boule(0,0,.029,.006,LAITON(),n=12);boule(0,0,.018,.066,VERRE(),ech=(1,1,.2),n=48)
    cyl(0,.088,.008,.012,.02,LAITON(),rot=(0,90,0),n=16);tore(0,.105,.012,.014,.0035,LAITON(),k=8,n=24)
@objet('passoire',k=1)
def _():
    a=mat('o_inox','#c4c8cc',.24,me=1,bump=.03,bs=300);tour([(.045,0),(.052,0),(.052,.014),(.045,.014)],0,0,0,a)
    P=[(.12*math.sin(i/14*PI/2*.96)+.004,.014+.1*(1-math.cos(i/14*PI/2*.96))) for i in range(2,15)];Q=[(r-.004,h+.004) for r,h in P[::-1]]
    tour([(0,.014),(.03,.014)]+P+[(P[-1][0]+.008,P[-1][1]+.002),(P[-1][0]+.008,P[-1][1]+.006),(Q[0][0],Q[0][1]+.002)]+Q+[(0,.019)],0,0,0,a,n=64)
    for s in(-1,1):tube([(s*.128,-.035,.108),(s*.165,-.03,.112),(s*.172,0,.112),(s*.165,.03,.112),(s*.128,.035,.108)],.006,a)
@objet('telecommande',k=.8,incl=58,rz=-14)
def _():
    box(0,0,0,.055,.19,.02,PLAST('#16161a',.35),.012);cyl(0,.01,.02,.017,.007,PLAST('#d81e1e',.2),n=32,bev=.003);tore(0,.01,.02,.02,.002,CHROME(),k=6,n=32)
    boule(0,.08,.02,.004,EMI('#ff3020',3),n=10);box(0,-.075,.02,.03,.012,.0006,MAT('#3a3a40',.4),0)
@objet('cadenas',k=.72,rz=-18)
def _():
    l=mat('o_laitonb','#c79a45',.33,me=1,bump=.04,bs=260);box(0,0,0,.085,.036,.07,l,.009);box(0,-.0185,.012,.07,.002,.046,LAITON(),.004)
    tore(0,0,.07,.025,.0075,CHROME(),rot=(90,0,0),arc=.5,k=12);cyl(-.025,0,.05,.0075,.022,CHROME(),n=16,bev=.001);cyl(.025,0,.05,.0075,.022,CHROME(),n=16,bev=.001)
@objet('cristal',k=.95)
def _():
    tour([(0,0),(.07,0),(.074,.01),(.05,.022),(.034,.04),(.05,.058),(.047,.064),(0,.058)],0,0,0,LAITON());boule(0,0,.058+.082,.088,VERRE(),n=64)
    boule(.01,0,.15,.018,EMI('#9ad0ff',1.2),ech=(1.4,1,.7),n=16);boule(-.012,.004,.137,.012,EMI('#ffffff',1.5),n=12)
@objet('sablier',k=1)
def _():
    for z in(0,.196):cyl(0,0,z,.062,.014,BOISF(),n=48,bev=.004)
    for i in range(3):a=i/3*2*PI+.5;cyl(.052*math.cos(a),.052*math.sin(a),.014,.0045,.182,LAITON(),n=12,bev=0)
    tour([(0,.014),(.04,.018),(.046,.055),(.022,.092),(.006,.105),(.022,.118),(.046,.155),(.04,.192),(0,.196)],0,0,0,VERRE())
    s=MAT('#d8b070',.9,bump=.2,bs=500);tour([(0,.0165),(.038,.02),(.04,.03),(.02,.045),(0,.058)],0,0,0,s,n=32);tour([(0,.108),(.007,.106),(.02,.121),(.028,.134),(0,.13)],0,0,0,s,n=32);cyl(0,0,.058,.0012,.05,s,n=6,bev=0)
@objet('haltere',k=1,rz=28)
def _():
    m=MAT('#26262a',.95,bump=.5,bs=160);cyl(-.16,0,.085,.012,.32,CHROME(),rot=(0,90,0),n=20,bev=.002)
    for s in(-1,1):
        for j,(r,e) in enumerate(((.085,.034),(.068,.026))):
            x=s*(.085+j*.038);cyl(x-(e/2),0,.085,r,e,m,rot=(0,90,0),n=56,bev=.008)
        cyl(s*.148-.006,0,.085,.02,.012,CHROME(),rot=(0,90,0),n=20,bev=.002)
        texte('100',s*.142,0,.085,.034,PLAST('#f4f1ea'),rot=(90,0,90*s),ext=.0015)
@objet('canard',k=.8,rz=-32)
def _():
    o=OR();boule(0,0,.058,.07,o,ech=(1.3,1,.82));boule(-.062,0,.128,.043,o);boule(.095,0,.085,.03,o,ech=(1.2,.8,.7),rot=(0,-35,0))
    boule(-.108,0,.118,.022,mat('o_bec','#e88a1a',.25,me=1),ech=(1.1,1,.42));boule(-.1,0,.112,.019,mat('o_bec','#e88a1a',.25,me=1),ech=(1,.9,.3))
    for s in(-1,1):boule(-.085,s*.03,.142,.007,NOIR(),n=12);boule(.012,s*.062,.07,.045,o,ech=(1.15,.3,.6),rot=(0,-12,0))
@objet('grillepain',k=1,rz=24)
def _():
    c=CHROME();e=PLAST('#e9e2d0',.25);box(0,0,.012,.27,.15,.165,c,.04);box(0,0,.008,.275,.155,.03,PLAST('#1a1a1c',.4),.012)
    for y in(-.032,.032):box(0,y,.176,.2,.027,.003,NOIR(),.001)
    p=MAT('#d9a860',.85,bump=.4,bs=180);box(-.02,-.032,.12,.105,.013,.105,MAT('#8a5a26',.8,bump=.3,bs=200),.012);box(-.02,-.0335,.125,.094,.011,.095,p,.008);box(-.02,-.0258,.125,.094,.0035,.095,MAT('#14100c',.95,bump=.6,bs=260),.003)
    box(.139,0,.11,.008,.03,.07,NOIR(),.002);box(.15,0,.15,.022,.045,.014,e,.005);cyl(0,-.076,.05,.018,.012,e,rot=(90,0,0),n=24,bev=.003);box(0,-.09,.058,.003,.002,.012,NOIR(),0)
    for x in(-.1,.1):
        for y in(-.05,.05):cyl(x,y,0,.012,.012,NOIR(),n=12,bev=.002)
@objet('lampe',k=.95,rz=-28)
def _():
    j=PLAST('#e8b81a',.3);n=PLAST('#18181a',.45);cyl(-.1,0,.045,.026,.15,j,rot=(0,90,0),n=32,bev=.004);tour([(.026,0),(.045,.05),(.047,.075),(.04,.075),(.024,.01)],.05,0,.045,n,rot=(0,90,0))
    cyl(.118,0,.045,.04,.004,VERRE(),rot=(0,90,0),n=32,bev=.001);boule(.085,0,.045,.016,CHROME(),n=16);cyl(-.112,0,.045,.027,.014,n,rot=(0,90,0),n=32,bev=.004)
    box(-.03,0,.068,.09,.034,.006,n,.002);box(-.03,0,.0745,.082,.028,.0012,mat('o_solaire','#12235a',.12,coat=1),0)
    for i in range(5):box(-.064+i*.017,0,.0758,.0012,.028,.0004,ACIER(),0)
    box(.012,0,.07,.016,.012,.006,PLAST('#d81e1e',.3),.002)
@objet('aimant',k=.82,incl=66)
def _():
    r=PLAST('#c81a1a',.22);R=.06;tore(0,0,.02,R,.02,r,rot=(0,0,180),arc=.5,k=20)
    for s in(-1,1):cyl(s*R,0,.02,.02,.075,r,rot=(-90,0,0),n=24,bev=0);cyl(s*R,.075,.02,.0202,.034,ACIER(),rot=(-90,0,0),n=24,bev=.003)
@objet('trophee',k=1)
def _():
    o=OR();box(0,0,0,.11,.11,.05,CERAM('#141416'),.006);box(0,-.056,.012,.07,.002,.024,LAITON(),.002)
    tour([(0,.05),(.04,.05),(.042,.058),(.02,.066),(.012,.1),(.02,.12),(.012,.13),(.03,.15),(.062,.2),(.072,.27),(.076,.272),(.07,.27),(.058,.2),(.02,.16),(0,.158)],0,0,0,o,n=56)
    for s in(-1,1):tube([(s*.07,0,.255),(s*.115,0,.25),(s*.118,0,.2),(s*.085,0,.165),(s*.052,0,.185)],.0065,o)
@objet('sonnette',k=.75)
def _():
    cyl(0,0,0,.075,.012,NOIR(),n=56,bev=.004);tour([(0,.012),(.066,.012),(.068,.02),(.063,.045),(.045,.066),(.02,.076),(0,.078)],0,0,0,CHROME(),n=64)
    cyl(0,0,.076,.008,.014,LAITON(),n=16,bev=.002);cyl(0,0,.09,.014,.008,NOIR(),n=20,bev=.003)
@objet('bougie',k=.85)
def _():
    cyl(0,0,0,.062,.008,LAITON(),n=48,bev=.003);tour([(0,.008),(.047,.008),(.048,.012),(.048,.112),(.044,.118),(.02,.112),(0,.11)],0,0,0,CIRE('#b9b3a8'),n=48)
    tour([(.0485,0),(.0495,0),(.0495,.042),(.0485,.042)],0,0,.04,KRAFT(),n=48);tube([(0,0,.108),(.001,0,.122),(.003,0,.128)],.0014,NOIR())
    boule(.002,0,.146,.011,EMI('#ffb030',14),ech=(.85,.85,2.1),n=16);boule(.002,0,.139,.006,EMI('#fff0b0',30),ech=(.8,.8,1.6),n=12)
@objet('savon',k=.8,incl=28,rz=-18)
def _():
    box(0,0,0,.2,.15,.004,PAPIER('#e9dcc0'),.001,rot=(0,0,12));box(0,0,.004,.105,.068,.03,CIRE('#f1d9c6'),.014,sub=1)
    tore(0,0,.034,.026,.0022,CIRE('#e3c3ac'),ech=(1.45,.9,1),k=8);texte('1987',0,0,.0338,.014,CIRE('#dcb89e'),rot=(0,0,0),ext=.0008)
    box(.085,-.05,.004,.05,.03,.0015,KRAFT(),0,rot=(0,0,-20))
@objet('lingot',k=.85,rz=27)
def _():
    o=mat('o_dore','#e2aa2c',.28,me=1,bump=.08,bs=40);tronc(0,0,0,.2,.09,.045,.168,.062,o,.005);texte('999,9',0,0,.0452,.022,mat('o_dore2','#c08a1c',.4,me=1),rot=(0,0,0),ext=.0006)
    boule(.092,-.04,.034,.017,MAT('#6a6c70',.7,me=.6,bump=.4,bs=120),ech=(1,1,.8),n=20)
@objet('cactus',k=1)
def _():
    t=MAT('#b5653a',.8,bump=.15,bs=120);tour([(0,0),(.05,0),(.062,.075),(.068,.075),(.068,.09),(.058,.09),(.055,.078),(0,.076)],0,0,0,t,n=48);cyl(0,0,.07,.055,.01,MAT('#3a2a1c',.95,bump=.6,bs=200),n=40,bev=0)
    v=mat('o_cactus','#2f7a3a',.5,coat=.2,var=.12,bs=12)
    def f(u,w):
        a=u*2*PI;h=w*.2;ro=.05*(1 if w<.55 else math.sqrt(max(0,1-((w-.55)/.45)**2)))*(1+.11*math.cos(9*a));return(ro*math.cos(a),ro*math.sin(a),.078+h)
    grille(109,30,f,v)
    for i in range(9):
        a=(i+.0)/9*2*PI
        for j in range(5):boule(.0556*math.cos(a),.0556*math.sin(a),.1+j*.026,.0035,MAT('#f0ead8',.8),n=8)
    boule(.012,-.008,.282,.016,PLAST('#e83a6a',.4),ech=(1,1,.6),n=16)
    for i in range(6):a=i/6*2*PI;boule(.012+.018*math.cos(a),-.008+.018*math.sin(a),.279,.011,PLAST('#f06a90',.4),ech=(1,1,.45),n=12)
@objet('bouee',k=.9,incl=58)
def _():
    for i in range(8):tore(0,0,.04,.1,.04,PLAST('#d81e1e' if i%2 else '#f4f1ea',.35),rot=(0,0,i*45),arc=.125,n=64,k=24)
    for i in range(4):
        a=i*PI/2+PI/4;boule(.1*math.cos(a),.1*math.sin(a),.04,.045,MAT('#1c2a5a',.6),ech=(.35,.35,1.02),rot=(0,0,math.degrees(a)),n=20)
    tore(0,0,.04,.146,.0035,MAT('#e8dcc0',.9),n=64,k=8)
@objet('conserve',k=.72,rz=-12)
def _():
    P=[(0,0),(.05,0),(.052,.004)]+[(.052-.0015*(1-math.cos(i*PI/2)),.01+i*.004) for i in range(26)]+[(.052,.116),(.05,.12),(0,.12)]
    tour(P,0,0,0,ACIER(),n=56);tour([(.0525,0),(.0532,0),(.0532,.074),(.0525,.074)],0,0,.023,PAPIER('#c8302a'),n=56);tour([(.0533,0),(.0537,0),(.0537,.03),(.0533,.03)],0,0,.045,PAPIER('#f1e7cc'),n=56)
    tore(.012,0,.1215,.014,.002,ACIER(),k=6,n=24);box(-.006,0,.1205,.02,.012,.0015,ACIER(),.0005);tore(0,0,.119,.046,.002,ACIER(),k=6)
@objet('loupe',k=.95,incl=66,rz=14)
def _():
    tore(0,.06,.012,.074,.009,LAITON(),n=64,k=14);boule(0,.06,.012,.072,VERRE(),ech=(1,1,.16),n=64)
    cyl(0,-.014,.012,.012,.03,LAITON(),rot=(90,0,0),n=20,bev=.003);tour([(0,0),(.011,0),(.016,.02),(.014,.09),(.017,.115),(.01,.125),(0,.127)],0,-.04,.012,BOISF(),n=28,rot=(90,0,0))
@objet('cle',k=.95,incl=68,rz=-10)
def _():
    o=OR();z=.012
    for a in(90,210,330):tore(.03*math.cos(math.radians(a)),.1+.03*math.sin(math.radians(a)),z,.02,.0075,o,n=32,k=12)
    tore(0,.1,z,.012,.006,o,n=24,k=10);cyl(0,.062,z,.009,.2,o,rot=(90,0,0),n=20,bev=.002)
    for y in(.052,.038,-.07):tore(0,y,z,.011,.004,o,rot=(90,0,0),n=20,k=8)
    box(.022,-.118,z-.006,.036,.012,.012,o,.002);box(.026,-.1,z-.006,.044,.012,.012,o,.002);box(.017,-.082,z-.006,.026,.01,.012,o,.002);boule(0,-.14,z,.011,o,n=16)
@objet('peinture',k=.92,rz=-16)
def _():
    a=ACIER();tour([(0,0),(.07,0),(.072,.004),(.072,.136),(.074,.138),(.074,.146),(.066,.146),(.066,.14),(.0,.14)],0,0,0,a,n=64);tour([(.0725,0),(.0732,0),(.0732,.085),(.0725,.085)],0,0,.025,PAPIER('#f1ece0'),n=64)
    tour([(.0733,0),(.0738,0),(.0738,.022),(.0733,.022)],0,0,.056,PAPIER('#2a6ab0'),n=64);cyl(0,0,.14,.064,.004,a,n=56,bev=.001)
    for s in(-1,1):cyl(s*.074,0,.118,.008,.006,a,rot=(0,s*90,0),n=12,bev=.001)
    tube([(-.078,0,.118),(-.1,0,.17),(-.06,0,.235),(0,0,.25),(.06,0,.235),(.1,0,.17),(.078,0,.118)],.0022,a)
    with at(0,-.01,20,.146):
        cyl(-.02,0,.01,.009,.13,BOISC(),rot=(0,90,0),n=16,bev=.003);box(-.045,0,.0,.035,.05,.02,ACIER(),.003);box(-.093,0,.001,.062,.048,.018,MAT('#e8dcc0',.9,bump=.5,bs=400),.004)
@objet('enclume',k=1,rz=20)
def _():
    P=[(-.09,0),(.09,0),(.09,.028),(.048,.048),(.036,.088),(.075,.108),(.2,.14),(.2,.152),(-.125,.152),(-.125,.108),(-.036,.088),(-.048,.048),(-.09,.028)]
    forme(P,.075,FONTE(),0,.0375,0,.006,rot=(90,0,0));tube([(-.05,0,.152),(-.04,0,.2),(.03,0,.2),(.04,0,.152)],.008,CUIR('#6a3a1a'))
    ficelle([(.04,-.01,.19),(.07,-.045,.17),(.08,-.05,.14)]);etiquette(.084,-.052,.075,KRAFT(),rot=(0,6,20))
@objet('couronne',k=.72)
def _():
    o=OR();tour([(.06,0),(.066,0),(.068,.006),(.066,.012),(.066,.038),(.068,.044),(.06,.044),(.06,0)],0,0,0,o,n=64);boule(0,0,.045,.058,MAT('#7a0c1c',.85,sheen=.4),ech=(1,1,.55),n=40)
    for i in range(8):
        a=i/8*2*PI;x,y=.063*math.cos(a),.063*math.sin(a);tour([(0,0),(.014,0),(.004,.05),(0,.052)],x,y,.042,o,n=4,rot=(0,0,math.degrees(a)+45));boule(x,y,.1,.008,CERAM('#f4f1ea'),n=14)
        boule(.0665*math.cos(a+.39),.0665*math.sin(a+.39),.025,.0085,mat('o_gem%d'%(i%3),['#b01020','#0a7a3a','#1a3ab0'][i%3],.02,coat=1,trans=.6,ior=1.7),ech=(1,1,1.2),n=14)
@objet('balance',k=1,incl=24,rz=-12)
def _():
    box(0,0,.008,.29,.29,.034,PLAST('#e6ede8',.25),.03);box(0,0,0,.27,.27,.01,NOIR(),.004)
    for s in(-1,1):box(s*.07,-.03,.042,.085,.17,.002,MAT('#2a2e32',.8,bump=.4,bs=300),.001)
    cyl(0,.098,.04,.048,.006,CHROME(),n=48,bev=.002);cyl(0,.098,.046,.043,.001,PAPIER('#f4ecd8'),n=48,bev=0);tube([(0,.098,.048),(.02,.126,.048)],.0016,PLAST('#d81e1e'));boule(0,.098,.048,.004,NOIR(),n=10)
    for i in range(9):a=(i-4)/4*1.1;box(.036*math.sin(a),.098+.036*math.cos(a),.047,.0015,.007,.0005,NOIR(),0,rot=(0,0,-math.degrees(a)))
@objet('bouteille',k=1,rz=10)
def _():
    tour([(0,0),(.04,0),(.046,.008),(.046,.13),(.036,.165),(.016,.195),(.0145,.25),(.018,.254),(.018,.262),(0,.262)],0,0,0,VERRE('#d5f0e0'),n=56);cyl(0,0,.25,.0135,.03,MAT('#b08a58',.85,bump=.4,bs=300),n=20,bev=.003)
    cyl(.004,0,.012,.013,.125,PAPIER('#efe2c0'),n=24,bev=.001,rot=(0,7,0));tore(.011,0,.07,.0135,.0022,PLAST('#b8201a'),rot=(0,7,0),k=6,n=24)
@objet('metronome',k=1,rz=-20)
def _():
    b=BOISF();box(0,0,0,.13,.13,.015,b,.004);tronc(0,0,.015,.115,.115,.2,.045,.045,b,.005);box(0,0,.215,.05,.05,.012,b,.003)
    tronc(0,-.0585,.03,.06,.002,.165,.026,.002,LAITON(),.0005).rotation_euler=(math.radians(10),0,0)
    tube([(0,-.062,.04),(.03,-.036,.2)],.0022,ACIER());box(.012,-.056,.095,.03,.012,.03,LAITON(),.004,rot=(8,-12,0))
    for i in range(7):box(0,-.058+i*.0048,.05+i*.022,.02-i*.0015,.001,.0012,NOIR(),0)
@objet('ampoule',k=.8)
def _():
    P=[(.027,.055)]+[(.027+.033*math.sin(i/12*PI*.62),.055+.05*(1-math.cos(i/12*PI*.62))/1.0+.028*i/12) for i in range(1,8)]
    c=(P[-1][0],P[-1][1]);P+=[(c[0]*math.cos(i/8*PI/2)+.0,c[1]+c[0]*.95*math.sin(i/8*PI/2)) for i in range(1,9)]
    tour([(.012,.0)]+[(.026,.05)]+P,0,0,0,mat('o_bulbe','#fffaf0',.02,trans=1,ior=1.12),n=56)
    tour([(0,0),(.008,0),(.014,.008)]+[(.025+.002*math.cos(i*PI),.012+i*.0065) for i in range(7)]+[(.027,.056),(0,.056)],0,0,0,LAITON(),n=40);cyl(0,0,-.004,.008,.006,NOIR(),n=16,bev=.001)
    tube([(-.008,0,.056),(-.012,0,.11)],.0012,ACIER());tube([(.008,0,.056),(.012,0,.11)],.0012,ACIER());tube([(-.012,0,.11),(-.006,0,.118),(0,0,.108),(.006,0,.118),(.012,0,.11)],.0009,MAT('#3a2a1a',.5,me=1))
    tour([(0,.056),(.007,.056),(.005,.095),(0,.1)],0,0,0,VERRE(),n=16)
@objet('tirelire',k=.85,rz=-30)
def _():
    r=CERAM('#f0a8b4');boule(0,0,.085,.075,r,ech=(1.3,1,.95));cyl(-.098,0,.088,.03,.022,r,rot=(0,-90,0),n=28,bev=.006)
    for s in(-1,1):
        boule(-.117,s*.011,.09,.0055,CERAM('#b86878'),ech=(.4,1,1.5),n=10);boule(-.078,s*.04,.118,.0065,NOIR(),n=12)
        tour([(0,0),(.022,0),(.004,.04),(0,.042)],-.055,s*.045,.135,r,n=3,rot=(s*-22,-14,0),ech=(1,.55,1))
        for x in(-.05,.055):cyl(x,s*.04,0,.02,.045,r,r2=.024,n=20,bev=.005)
    box(.01,0,.154,.05,.007,.004,NOIR(),.001);tube([(.095,0,.095),(.112,.01,.108),(.12,0,.12),(.112,-.01,.128),(.108,0,.138)],.0045,r)
@objet('pendule',k=1,rz=12)
def _():
    b=BOISF();box(0,0,0,.24,.09,.025,b,.008);box(0,0,.025,.19,.075,.14,b,.012);cyl(0,.0375,.165,.095,.075,b,rot=(90,0,0),n=64,bev=.01)
    cyl(0,-.038,.15,.076,.003,PAPIER('#f4ecd8'),rot=(90,0,0),n=64,bev=0);tore(0,-.04,.15,.079,.007,LAITON(),rot=(90,0,0),k=10,n=64)
    for i in range(12):a=i/12*2*PI;texte(str(12 if i==0 else 12-i),.06*math.sin(a),-.0412,.15+.06*math.cos(a),.02,NOIR(),ext=.0004)
    tube([(0,-.043,.15),(-.028,-.043,.172)],.003,NOIR());tube([(0,-.044,.15),(.016,-.044,.205)],.0022,NOIR());boule(0,-.044,.15,.006,LAITON(),n=12)
    for x in(-.09,.09):boule(x,-.03,0,.012,LAITON(),ech=(1,1,.6),n=12)
@objet('globe',k=1,rz=-14)
def _():
    cyl(0,0,0,.075,.014,BOISF(),n=48,bev=.005);tour([(0,.014),(.02,.014),(.012,.03),(.016,.05),(.008,.06),(0,.06)],0,0,0,LAITON(),n=24)
    def terre(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=5;L.new(co.outputs['Object'],n.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.5;e[0].color=lin('#1a5a9a');e[1].position=.56;e[1].color=lin('#3a8a3a');x=e.new(.68);x.color=lin('#b89a5a');L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    with at(0,0,0,.165):
        o=cyl(0,.004,0,.092,.008,mat('o_terre','#1a5a9a',.35,coat=.5,tex=terre),rot=(90,0,0),n=64,bev=.002);o.matrix_world=o.matrix_world@Matrix.Rotation(math.radians(-18),4,'Z')
        tore(0,0,0,.102,.0045,LAITON(),rot=(90,-18,0),arc=.5,n=48,k=10).matrix_world@=Matrix.Rotation(-PI/2,4,'Z')
    tube([(0,0,.06),(0,0,.068)],.005,LAITON())
@objet('chewinggum',k=.9)
def _():
    cyl(0,0,0,.085,.016,BOISF(),n=56,bev=.006);boule(0,0,.03,.05,MAT('#143a34',.85,sheen=.4),ech=(1,1,.42),n=32)
    g=mat('o_gum','#f08ab0',.35,coat=.3,bump=.5,bs=45,sss=.3);boule(0,0,.058,.016,g,ech=(1.25,.9,.6),n=24);boule(.009,.004,.064,.009,g,ech=(1.1,1,.7),n=16);boule(-.012,-.003,.06,.007,g,n=14)
    tour([(.074,.016),(.074,.095),(.066,.125),(.045,.148),(.02,.16),(0,.163),(0,.159),(.02,.156),(.043,.144),(.062,.122),(.07,.095),(.07,.016)],0,0,0,VERRE(),n=64);boule(0,0,.172,.011,LAITON(),n=16)
@objet('caillou',k=.9,rz=-20)
def _():
    o=boule(0,0,.045,.07,mat('o_pierre','#7a7872',.85,bump=.5,bs=35,var=.25),ech=(1.3,1,.68),n=56);t=bpy.data.textures.new('c','CLOUDS');t.noise_scale=.09;d=o.modifiers.new('d','DISPLACE');d.texture=t;d.strength=.03;d.texture_coords='GLOBAL'
    tore(-.03,0,.052,.064,.006,CUIR('#b8201a'),rot=(0,72,0),ech=(1,1.05,1),n=48,k=10);boule(-.047,-.064,.05,.007,LAITON(),n=12)
    tube([(-.047,-.066,.046),(-.02,-.12,.008),(.08,-.15,.006),(.16,-.1,.006),(.17,-.04,.006),(.2,-.03,.006),(.21,-.06,.006),(.18,-.075,.006),(.165,-.05,.006)],.0035,CUIR('#b8201a'))
@objet('cornichon',k=.85,rz=14)
def _():
    bocal(.05,.15,VERRE(),col=.78);tour([(0,.009),(.0455,.009),(.0455,.11),(0,.11)],0,0,0,EAU('#d2dc8a'),n=40);cyl(0,0,.146,.043,.016,MAT('#b8201a',.3,me=.6),n=40,bev=.004)
    tube([(.006,0,.016),(-.006,.004,.045),(-.004,0,.075),(.008,-.002,.098)],.012,mat('o_corni','#5a7a22',.4,coat=.3,bump=.6,bs=70),rs=[.6,1,1,.55])
    ficelle([(.04,-.01,.136),(.06,-.03,.12),(.066,-.04,.1)]);etiquette(.07,-.046,.03,KRAFT(),rot=(0,8,24));texte('1998',.0665,-.0475,.064,.013,NOIR(),rot=(90,8,24),ext=.0003)
@objet('poignee',k=.9,rz=22)
def _():
    box(0,.02,0,.17,.035,.25,PLAST('#2c5a4a',.45),.004);box(0,.0015,.03,.13,.004,.19,PLAST('#2c5a4a',.45),.01)
    l=LAITON();cyl(0,.002,.15,.034,.006,l,rot=(90,0,0),n=40,bev=.002);tour([(0,0),(.012,0),(.012,.028),(.03,.04),(.035,.056),(.028,.072),(0,.078)],0,-.004,.15,l,n=40,rot=(90,0,0))
    box(0,-.0005,.055,.026,.004,.05,l,.006);boule(0,-.003,.088,.005,NOIR(),n=10);box(0,-.003,.068,.005,.002,.016,NOIR(),.001)
@objet('interrupteur',k=.72,rz=-20)
def _():
    box(0,.02,0,.16,.03,.18,BOISC(),.006);box(0,0,.045,.085,.012,.085,PLAST('#f4f1ea',.2),.008);box(0,-.008,.063,.034,.012,.05,PLAST('#fbf9f4',.18),.004,rot=(-9,0,0))
    for z in(.053,.123):boule(0,-.0065,z,.0035,ACIER(),n=10)
@objet('medaille',k=.9,incl=64,rz=8)
def _():
    b=mat('o_bronze','#b8782a',.3,me=1,bump=.06,bs=200);cyl(0,-.05,0,.062,.008,b,n=64,bev=.003);tore(0,-.05,.008,.054,.003,b,n=64,k=8)
    S_=[((.045 if i%2==0 else .019)*math.sin(i/10*2*PI),(.045 if i%2==0 else .019)*math.cos(i/10*2*PI)) for i in range(10)];forme(S_[::-1],.004,b,0,-.05,.008,.0015)
    tore(0,.02,.004,.012,.003,b,rot=(90,0,0),n=24,k=8)
    for i,c in enumerate(('#1a3a9a','#f4f1ea','#c81a1a')):
        for s in(-1,1):box(s*(.03+.0)+(i-1)*.017*1,.095,.0+(0 if s<0 else .003),.017,.15,.002,MAT(c,.7,sheen=.3),0,rot=(0,0,s*-16))
@objet('roi',k=1)
def _():
    box(0,0,0,.2,.2,.012,BOISF(),.004)
    for i in range(2):
        for j in range(2):box(-.045+i*.09,-.045+j*.09,.012,.09,.09,.004,CERAM('#e9dcc0') if (i+j)%2 else CERAM('#1c1410'),.001)
    c=CERAM('#efe3c4');tour([(0,0),(.04,0),(.043,.01),(.036,.022),(.022,.036),(.016,.1),(.027,.11),(.027,.118),(.017,.124),(.021,.15),(.027,.164),(.021,.17),(.008,.174),(0,.174)],-.045,.045,.016,c,n=48)
    box(-.045,.045,.19,.008,.008,.04,c,.002);box(-.045,.045,.203,.026,.008,.008,c,.002)
@objet('diamant',k=.8,rz=11)
def _():
    tore(0,0,.012,.034,.01,NOIR(),n=40,k=12);tour([(0,0),(.075,.07),(.05,.098),(0,.098)],0,0,.012,mat('o_diam','#c8ecff',.03,trans=1,ior=1.5,coat=1),n=8)
@objet('gateau',k=.9,rz=22)
def _():
    tour([(0,0),(.06,0),(.11,.012),(.112,.016),(.06,.008),(0,.008)],0,0,0,CERAM('#f4f1ea'),n=56);T=[(-.085,.045),(.075,0),(-.085,-.045)]
    g=MAT('#e2bf7a',.9,bump=.6,bs=300);cr=MAT('#fff3de',.5,bump=.1);z=.009
    for h,m in((.022,g),(.006,cr),(.022,g),(.006,cr),(.022,g),(.007,MAT('#f29ab5',.35,coat=.4))):forme(T,h,m,0,0,z,.002);z+=h
    boule(-.05,0,z+.011,.013,PLAST('#b80f1c',.12),n=20);tube([(-.05,0,z+.022),(-.046,.004,z+.04),(-.04,.006,z+.05)],.001,MAT('#4a3a14',.6))
    boule(-.074,.0,z-.002,.014,cr,ech=(1,1.6,.7),n=14)
@objet('oeuf',k=.95)
def _():
    for i in range(5):tore(0,0,.012+i*.008,.07+.012*math.sin(i*1.3),.012,MAT('#5a4022',.9,bump=.9,bs=70,var=.3),rot=(i*5-9,i*4-7,i*40),n=40,k=8)
    P=[(.072*math.sin(i/24*PI)*(1-.18*i/24),.075*(1-math.cos(i/24*PI))*1.15) for i in range(25)]
    def ecailles(N,L,b,co):
        v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=34;L.new(co.outputs['Object'],v.inputs['Vector']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.7;u.inputs['Distance'].default_value=.02;L.new(v.outputs['Distance'],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin('#0c4a4a');r.color_ramp.elements[1].color=lin('#2aa88a');L.new(v.outputs['Distance'],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    tour(P,0,0,.03,mat('o_oeuf','#147a6a',.25,me=.7,coat=.5,tex=ecailles),n=56)
@objet('fer',k=.85,incl=66)
def _():
    f=mat('o_rouille','#5a4638',.6,me=.8,bump=.6,bs=90,var=.3);tore(0,0,.008,.075,.016,f,rot=(0,0,-18),arc=.6,ech=(1,1.15,.45),n=56,k=12)
    for i in range(7):
        if i==3:continue
        a=math.radians(-18+i/6*216);boule(.075*math.cos(a),.075*1.15*math.sin(a),.0145,.0045,NOIR(),ech=(1,1,.4),n=10)
@objet('boomerang',k=1,incl=62,rz=6)
def _():
    b=BOISC()
    for s in(-1,1):
        with at(0,0,s*38,0):box(s*.085,0,0,.2,.05,.012,b,.006);box(s*.165,0,-.0006,.03,.051,.0132,PLAST('#c81a1a',.4),.006);box(s*.125,0,-.0006,.012,.051,.0132,PLAST('#16161a',.4),.004)
@objet('bilboquet',k=1)
def _():
    cyl(0,0,0,.035,.008,BOISF(),n=32,bev=.003);tour([(0,0),(.013,0),(.017,.022),(.01,.055),(.015,.105),(.024,.125),(.009,.135),(.0065,.17),(0,.172)],0,0,.008,BOISC(),n=40);boule(0,0,.212,.036,PLAST('#c81a1a',.12),n=48)
    ficelle([(.012,0,.14),(.05,-.02,.1),(.06,-.03,.16),(.03,-.015,.2)],.0011)
@objet('cube',k=.6,rz=33)
def _():
    box(0,0,0,.1,.1,.1,CHROME(),.0025)
@objet('coffret',k=1,rz=-22)
def _():
    b=BOISF();l=mat('o_laitonv','#a8843e',.4,me=1,bump=.2,bs=60);box(0,0,0,.22,.14,.085,b,.006);tour([(0,0),(.07,0),(.07,.22),(0,.22)],-.11,0,.085,b,n=48,rot=(0,90,0),ech=(.62,1,1))
    for x in(-.08,.08):box(x,0,0,.018,.144,.088,l,.002);tour([(.0705,0),(.0725,0),(.0725,.018),(.0705,.018)],x-.009,0,.085,l,n=48,rot=(0,90,0),ech=(.62,1,1))
    box(0,-.071,.06,.036,.004,.04,l,.003);tore(0,-.076,.058,.011,.003,ACIER(),rot=(90,0,0),arc=.5,k=8,n=20).matrix_world@=Matrix.Rotation(PI,4,'Z');box(0,-.078,.03,.03,.012,.026,LAITON(),.004)
    for s in(-1,1):tore(s*.112,0,.055,.016,.003,l,rot=(0,90,0),n=20,k=8)
@objet('pieces',k=.62,rz=10)
def _():
    c=mat('o_cuivre','#b8703a',.3,me=1,bump=.05,bs=300);import random;R_=random.Random(3)
    for i in range(26):cyl(R_.uniform(-.0022,.0022),R_.uniform(-.0022,.0022),i*.0034,.021,.0032,c,n=28,bev=.0007)
    for x,y,rr in((.05,-.02,0),(.062,.012,0),(-.05,-.03,0)):cyl(x,y,0,.021,.0032,c,n=28,bev=.0007)
    cyl(.045,-.012,.0034,.021,.0032,c,n=28,bev=.0007,rot=(0,14,0))
@objet('poisson',k=1)
def _():
    R=.09;P=[(R*math.sin(i/20*PI*.84+.12),R*(1-math.cos(i/20*PI*.84+.12))) for i in range(21)];Q=[(r-.004,h+.001) for r,h in P[::-1]]
    tour([(0,P[0][1])]+P+[(P[-1][0]+.006,P[-1][1]+.004),(P[-1][0]+.002,P[-1][1]+.008),(Q[0][0],Q[0][1]+.004)]+Q+[(0,Q[-1][1])],0,0,0,VERRE(),n=64)
    E=[(r-.0045,h+.0012) for r,h in P if h<.118];tour([(0,E[0][1])]+E+[(0,E[-1][1])],0,0,0,EAU('#d8f0f8'),n=48)
    o=mat('o_poisson','#f0661a',.3,coat=.6);boule(-.005,0,.07,.022,o,ech=(1.5,.6,.9),n=20);forme([(0,0),(.035,.022),(.03,0),(.035,-.022)],.003,o,.022,.0015,.07,.001,rot=(90,0,0));boule(-.027,-.011,.075,.004,NOIR(),n=8)
    tube([(.02,0,.03),(.02,0,.262)],.0016,BOISC());tour([(0,.05),(.075,0),(.073,-.002),(0,.045)],.02,0,.2,PAPIER('#e83a6a'),n=8);boule(.02,0,.264,.004,BOISC(),n=8)
@objet('parachute',k=1,rz=-14)
def _():
    P=[(.12*math.sin(i/10*PI/2),.075*math.cos(i/10*PI/2)) for i in range(10,-1,-1)]
    for i in range(8):
        o=tour(P+[(r-.002,h-.002) for r,h in P[::-1]],0,0,.2,PAPIER('#e8601a' if i%2 else '#f4f1ea'),n=64);
    tour(P[:-1]+[(0,.075)],0,0,.2,MAT('#e8601a',.7,sheen=.4),n=8)
    p=MAT('#d9a860',.85,bump=.5,bs=200);box(0,0,.03,.105,.012,.105,MAT('#8a5a26',.8,bump=.3,bs=200),.014,rot=(72,0,12));box(0,-.001,.034,.092,.012,.092,p,.008,rot=(72,0,12));box(0,.0,.045,.03,.03,.008,PLAST('#f4d95a',.3),.004,rot=(72-90,0,12))
    for i in range(8):a=i/8*2*PI+.39;ficelle([(.12*math.cos(a),.12*math.sin(a),.2),(.04*math.cos(a),.02*math.sin(a),.06)],.0008)
@objet('coussin',k=.95,incl=20,rz=-25)
def _():
    c=CUIR('#6a1420');boule(0,0,.022,.1,c,ech=(1,1,.2),n=56);tore(0,0,.022,.097,.004,c,n=64,k=8);tour([(.012,0),(.016,.03),(.026,.055),(.028,.057),(.018,.03),(.014,0)],.09,0,.022,c,n=24,rot=(0,78,0))
    texte('G',0,0,.0425,.05,OR(),rot=(0,0,90),ext=.0008)

# ---------- pose et rendu ----------
LARG,PROF,HAUT_=.50,.46,.46
def pose_objet(nom):
    f,k,rz,incl=OBJ[nom];avant=set(bpy.data.objects);PILE[:]=[Matrix()];f();neufs=[o for o in bpy.data.objects if o not in avant]
    Rm=Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(incl),4,'X')
    for o in neufs:o.matrix_world=Rm@o.matrix_world
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();lo=Vector((1e9,)*3);hi=Vector((-1e9,)*3)
    for o in neufs:
        e=o.evaluated_get(dg)
        if e.type in('CURVE','FONT'):m=e.to_mesh();P=[e.matrix_world@v.co for v in m.vertices];e.to_mesh_clear()   # la boîte d'une courbe n'est pas fiable
        else:P=[e.matrix_world@Vector(c) for c in e.bound_box]
        for p in P:
            for i in range(3):lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i])
    d=hi-lo;s=k/max(d.x/LARG,d.y/PROF,d.z/HAUT_);T=Matrix.Translation((0,B.YP,B.ZP+.001))@Matrix.Scale(s,4)@Matrix.Translation((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z))
    for o in neufs:o.matrix_world=T@o.matrix_world
    return neufs
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if not x.endswith('.py')];SORTIE=os.path.abspath(a[0]);noms=a[1:] or list(OBJ);SPP=int(os.environ.get('SPP',128));ECH=float(os.environ.get('ECH',1.5));os.makedirs(SORTIE,exist_ok=True)
    NOMINAL={'amb':.6,'spot':1,'lune':.6,'ens':0}
    S,VL,PRES=B.construit();B.reglages_rendu(S,SPP);S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.render.use_persistent_data=True
    for o in list(bpy.data.objects):
        if o.type=='LIGHT':o.data.energy*=NOMINAL.get(o.lightgroup,1)
        elif o.type in('MESH','CURVE','FONT'):o.visible_camera=False
    for o in PRES:o.visible_camera=True;o.is_shadow_catcher=True
    S.render.film_transparent=True;S.cycles.film_transparent_glass=True;S.render.resolution_percentage=int(100*ECH)
    C=[B.projette(S,(x,y,z)) for x in(-.37,.37) for y in(B.YP-.3,B.YP+.3) for z in(B.ZP-.09,B.ZP+.52)];x0=min(c[0] for c in C);x1=max(c[0] for c in C);y0=min(c[1] for c in C);y1=max(c[1] for c in C)
    S.render.use_border=True;S.render.use_crop_to_border=True;S.render.border_min_x=x0;S.render.border_max_x=x1;S.render.border_min_y=1-y1;S.render.border_max_y=1-y0
    S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.image_settings.color_depth='16'
    json.dump({'rect':[round(v,5) for v in(x0,y0,x1,y1)]},open(SORTIE+'/objets.json','w'))
    for nom in noms:
        neufs=pose_objet(nom);S.render.filepath=f'{SORTIE}/{nom}.exr';bpy.ops.render.render(write_still=True)
        for o in neufs:bpy.data.objects.remove(o,do_unlink=True)
        print('OBJET',nom,flush=True)
