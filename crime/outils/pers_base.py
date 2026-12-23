"""Bustes de mannequins sans regard : les fonctions de « Meurtre au manoir » (peau, costumes, coiffures, lunettes), reprises pour les six suspects."""
import sys,os;sys.path.insert(1,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','manoir','outils'))
from kit import *
quoi=sys.argv[1];W=int(sys.argv[2]) if len(sys.argv)>2 else 320;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 24
PEAU={'c':'#e2b192','r':'#d99a78','m':'#a8714c','f':'#6a4028','p':'#ecc7ad'}
def studio(fond):
    vide()
    f=mat('fond',fond,.9);box(0,2.6,-3,14,.1,9,f)
    lampe(-2.3,-2.6,2.9,190,'#ffdcb4',type='AREA',taille=1.3,cible=(0,0,.35));lampe(2.6,1.2,1.7,210,'#a8c4ff',type='AREA',taille=1,cible=(0,0,.3));lampe(-2.2,1.6,1.6,70,'#ffb070',type='AREA',taille=.8,cible=(0,0,.4))
    lampe(0,1.2,.3,34,fond,type='AREA',taille=1.2,cible=(0,2.6,.7));ciel('#404a5a',.22);camera((0,-6.2,.62),(0,0,.52),lens=108)
def buste(peau,habit,epaules=1,femme=False,cou=None):
    P=mat('peau',PEAU[peau],.42,sss=.12,coat=.12)
    # tête : ovoïde sculpté, arête du nez, arcades, menton
    n=56;k=44;V=[];F=[]
    for i in range(k+1):
        v=i/k;ph=PI*v;z=-math.cos(ph);r=math.sin(ph)
        lar=.315*(1-.24*max(0,-z)**1.25+.02*z)*(.93 if femme else 1);
        for j in range(n):
            a=j/n*2*PI;x=math.cos(a)*r*lar;y=math.sin(a)*r*(.355 if y0(a) else .335);zz=z*.43
            if y<0:
                fx=x/.3;d=math.exp(-(fx/.17)**2)
                y-=d*.075*math.exp(-((zz+.055)/.055)**2)+d*.034*math.exp(-((zz-.02)/.08)**2) # nez
                y+=.026*(math.exp(-((abs(x)-.115)/.06)**2)*math.exp(-((zz-.045)/.05)**2)) # orbites
                y-=.012*math.exp(-((zz-.115)/.035)**2)*math.exp(-(x/.2)**2) # arcade
                y-=.017*math.exp(-(x/.075)**2)*math.exp(-((zz+.175)/.028)**2) # lèvres
                y-=.024*math.exp(-(x/.09)**2)*math.exp(-((zz+.31)/.05)**2) # menton
                y+=.010*math.exp(-(x/.1)**2)*math.exp(-((zz+.235)/.022)**2)
                y-=.012*math.exp(-((abs(x)-.17)/.06)**2)*math.exp(-((zz+.06)/.07)**2) # pommettes
            V.append((x,y,zz+.62))
    for i in range(k):
        for j in range(n):F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    pose(objet('tete',V,F),P,0,True,1)
    for s in(-1,1):boule(s*.3*(.95 if femme else 1),.03,.6,.075,P,(.4,.8,1.1),(0,0,s*18))
    if femme:
        l=mat('levres','#a81c30',.25,coat=.5)
        for h,rx,rz in((.452,.062,.017),(.43,.05,.019)):boule(0,-.325 if h>.44 else -.322,h,1,l,(rx,.022,rz))
    tour([(.13,-.2),(.125,.0),(.135,.18),(.16,.3)],0,.03,.02,P)
    # torse
    n=64;V=[];F=[];pr=[(.0,.17,.15),(-.06,.25,.19),(-.12,.42,.24),(-.19,.57,.28),(-.29,.64,.31),(-.45,.66,.34),(-.8,.62,.36),(-1.3,.6,.36)]
    for h,rx,ry in pr:
        rx=(rx if h>-.05 else rx*epaules*(.86 if femme else 1))
        for j in range(n):a=j/n*2*PI;q=2.4;c,s=math.cos(a),math.sin(a);V.append((rx*abs(c)**(2/q)*(1 if c>0 else -1),.05+ry*abs(s)**(2/q)*(1 if s>0 else -1),h+.02))
    for i in range(len(pr)-1):
        for j in range(n):F.append(((i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n,i*n+j))
    o=pose(objet('torse',V,F),habit if not cou else cou,0,True,2);return P
def y0(a):return math.sin(a)>0
def surf(x,h,e=.0):
    """profondeur du torse (devant) en x, à la hauteur h"""
    pr=[(.0,.17,.15),(-.12,.42,.24),(-.19,.57,.28),(-.29,.64,.31),(-.45,.66,.34),(-.8,.62,.36),(-1.3,.6,.36)]
    h-=.02
    for (a,rx,ry),(b,sx,sy) in zip(pr,pr[1:]):
        if b<=h<=a:t=(a-h)/(a-b);X=rx+(sx-rx)*t;Y=ry+(sy-ry)*t;break
    else:X,Y=.6,.36
    q=min(.98,abs(x)/X);return .05-Y*(1-q**2.4)**(1/2.4)-e
def drap(cont,m,e=.012,ep=.02,n=14):
    """pièce de tissu posée sur le torse : cont = [(h, x gauche, x droit)…]"""
    V=[];F=[]
    for h,a,b in cont:
        for i in range(n+1):x=a+(b-a)*i/n;V.append((x,surf(x,h,e),h))
    for i in range(len(cont)-1):
        for j in range(n):k=i*(n+1)+j;F.append((k,k+n+1,k+n+2,k+1))
    o=objet('drap',V,F);q=o.modifiers.new('e','SOLIDIFY');q.thickness=ep;q.offset=1;pose(o,m,0,True,1);return o
def costume(rev,chem,noeud,g='cravate',large=.17):
    drap([(.0,-.10,.10),(-.1,-.15,.15),(-.25,-.12,.12),(-.45,-.07,.07),(-.62,-.01,.01)],chem,.012)
    for s in(-1,1):
        c=[(.02,.11,.17),(-.1,.15,.15+large*.75),(-.2,.135,.15+large),(-.3,.105,.13+large*.7),(-.45,.06,.1+large*.3),(-.62,.0,.03)]
        drap([(h,min(s*a,s*b),max(s*a,s*b)) for h,a,b in c],rev,.03,.022)
        with at(s*.07,-.16,s*-14,.01):box(0,0,0,.15,.03,.1,chem,.012,(18,s*18,0)) # col
    if g=='cravate':box(0,surf(0,-.06,.05),-.09,.085,.05,.075,noeud,.02);drap([(-.07,-.03,.03),(-.3,-.055,.055),(-.6,-.06,.06)],noeud,.035,.02)
    if g=='papillon':papillon(0,-.045,noeud)
def papillon(x,h,m,s=1):
    y=surf(0,h,.06)
    for k in(-1,1):o=coussin(x+k*.075*s,y,h-.045*s,.13*s,.05,.1*s,m,(0,k*6,0),.4)
    boule(x,y-.015,h,.034*s,m)
def boutons(m,hs,x=0,r=.02):
    for h in hs:boule(x,surf(x,h,.035),h,r,m,(1,.5,1))
def moustache(m,l=.19,e=.04,monte=.05,h=.485):
    for s in(-1,1):tube([(0,-.35,h),(s*l*.4,-.355,h-.012),(s*l*.8,-.31,h-.005),(s*l*1.08,-.275,h+monte)],e,m,rs=[.75,1.15,.7,.12])
def barbe(m,l=.2):
    for i in range(13):
        x=(i-6)/6*.17;tube([(x*1.35,-.2+abs(x)*.5,.47),(x*1.1,-.31+abs(x)*.8,.33),(x*.6,-.3+abs(x)*.5,.33-l*(1-abs(x)*2.6))],.045,m,rs=[.6,1.1,.3])
def sourcils(m,e=.014,inc=.012):
    f='levres' in MATS;pe=[c for c in MATS if c=='peau'][0];cil=mat('cil','#1c100c',.4)
    for s in(-1,1):
        tube([(s*.05,-.352,.742),(s*.115,-.345,.757+inc),(s*.19,-.292,.735)],e*1.1,m,rs=[.8,1.1,.3])
        boule(s*.118,-.283,.662,.05,MATS[pe],(1.15,.75,.72))
        pts=[(s*(.062+i*.0195),-.318-.012*math.sin(i/6*PI)+.0052*i,.655-.014*math.sin(i/6*PI)) for i in range(7)];tube(pts,.0065 if f else .0045,cil,rs=[.6,1,1.1,1.1,1.1,1,.7])
        if f:[tube([(s*(.12+k*.017),-.326+k*.006,.645),(s*(.125+k*.025),-.348+k*.009,.632+k*.002)],.0035,cil,rs=[1,.3]) for k in(-1,0,1,2,3)]
def meches(m,f,n,r=.05):
    for i in range(n):p,q=f(i/(n-1 if n>1 else 1));tube(p,r,m,rs=q)
def calotte(m,haut=.62,recul=.0,e=1.07,inc=-14):
    """chevelure plaquée"""
    pr=[(.335*e*math.cos(t),.45*math.sin(t)) for t in [i/16*PI/2 for i in range(17)]];tour(pr,0,.045+recul,haut,m,64,(inc,0,0),(1,1.12,1))
def chignon(m,x=0,y=.2,z=1.06,r=.15):boule(x,y,z,r,m,(1.1,1,.85));[tube([(x+r*math.cos(a)*1.05,y+r*.4*math.sin(a),z-r*.5),(x+r*.8*math.cos(a+.6),y-r*.5,z+r*.2),(x+r*.2*math.cos(a+1.4),y,z+r*.85)],.022,m) for a in[i*PI/5 for i in range(10)]]
def lunettes(m,verre,r=.085,rond=True):
    for s in(-1,1):
        tube([(s*.115+r*math.cos(i/16*2*PI),-.355+abs(math.cos(i/16*2*PI)*r+s*0)*.0+max(0,s*math.cos(i/16*2*PI))*.03,.655+r*math.sin(i/16*2*PI)*(1 if rond else .7)) for i in range(16)],.011,m,True)
        cyl(s*.115,-.345,.655,r*.97,.006,verre,rot=(90,0,s*9));tube([(s*(.115+r),-.33,.665),(s*.29,-.2,.67),(s*.31,.0,.64)],.009,m)
    tube([(-.032,-.36,.665),(0,-.385,.68),(.032,-.36,.665)],.01,m)
def perles(m,h=-.1,x=.2,r=.027,n=19,ch=.17):
    for i in range(n):t=i/(n-1)*2-1;X=t*x;H=h+.12*t*t*1.0-(ch-.1)*(1-t*t);boule(X,surf(X,min(H,-.0),.02+r*.6),H,r,m,n=16)
def ruban(z,r,m,e=.035,h=.07,y=0,rot=(0,0,0)):tour([(r,0),(r+e*.4,0),(r+e*.4,h),(r,h)],0,y,z,m,64,rot,(1,1.12,1))
def T(n,c,ru=.85,**k):return mat(n,c,ru,**{**dict(sheen=.5,bump=.18,bs=70),**k})
def chev(c):return mat('chev',c,.38,coat=.25,bump=.35,bs=26)
