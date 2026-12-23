"""Les douze suspects : bustes de mannequins sans regard, costumes des années 1920, éclairage de studio."""
import sys;sys.path.insert(0,'.')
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
def go():
    OR=lambda:mat('or','#e0aa48',.2,1);BL=lambda:T('blanc','#f1ece2',sheen=.2);NO=lambda:T('noir','#121216')
    PERLE=lambda:mat('perle','#f6eee2',.15,coat=1)
    if quoi=='comtesse':
        studio('#4a1f4e');buste('p',T('robe','#5a2466',.5,sheen=1),femme=True,cou=mat('peau',PEAU['p'],.42,sss=.12,coat=.12));r=T('robe','#5a2466',.5,sheen=1);drap([(-.27,-.54,.54),(-.34,-.545,.545),(-.6,-.55,.55),(-1.1,-.5,.5)],r,.02,.05,40)
        c=chev('#c9c4c4');calotte(c,.66,.02,1.08,-10);meches(c,lambda t:([(-.3+t*.6,-.2+abs(t-.5)*.5,.8),(-.2+t*.4,-.1,1.02+.05*math.sin(t*3)),((t-.5)*.24,.12,1.12)],[.9,1.1,.6]),9,.06);chignon(c,0,.1,1.17,.17);sourcils(c)
        for s in(-1,1):boule(s*.325,-.02,.48,.035,OR());boule(s*.325,-.02,.41,.028,mat('amet','#8a3ad0',.05,coat=1,em=.15),(1,1,1.4))
        perles(PERLE(),-.02,.2,.026,21,.14);perles(PERLE(),-.08,.28,.028,27,.2)
        for i in range(9):a=(i-4)*.17;tube([(math.sin(a)*.27,-.23*math.cos(a)+.02,.97-abs(a)*.12),(math.sin(a)*.29,-.25*math.cos(a)+.02,1.03+.1*(1-abs(a)*1.2))],.012,OR(),rs=[1,.3]);boule(math.sin(a)*.29,-.25*math.cos(a)+.02,1.05+.1*(1-abs(a)*1.2),.022,PERLE())
        tube([(math.sin(a)*.275,-.24*math.cos(a)+.02,.97-abs(a)*.12) for a in[(i-6)*.13 for i in range(13)]],.018,OR())
        f=T('plume','#7a3a90',.8,sheen=1)
        for i in range(60):t=i/59;x=(t*2-1)*.63;boule(x,surf(x*.95,-.26+.1*abs(x),.0),-.24+.14*abs(x)+.02*math.sin(i*5),.075+.02*math.sin(i*3),f,n=12)
    if quoi=='colonel':
        studio('#3a4a2c');h=T('unif','#5a6238');buste('r',h,1.06);costume(T('unif2','#4c5430'),BL(),T('crav','#2c2a1c'))
        c=chev('#b8b0a4');calotte(c,.6,.03,1.03,-16);moustache(c,.23,.052,.09);sourcils(c,.024)
        k=T('kepi','#4a5230');tour([(.345,0),(.35,.12),(.4,.24),(.41,.27),(.36,.3),(0,.31)],0,.03,.86,k,64,(-7,0,0),(1,1.12,1));ruban(.87,.352,T('rouge','#8a1a1e'),.03,.08,.03,(-7,0,0));forme([(-.33,0),(-.2,-.13),(0,-.18),(.2,-.13),(.33,0),(.2,.05),(-.2,.05)],.02,mat('visiere','#0c0c0e',.1,coat=1),0,-.3,.88,.008,(16,0,0));tour([(0,0),(.05,0),(.045,.02),(0,.03)],0,-.37,1.0,OR(),24,(84,0,0))
        for s in(-1,1):box(s*.5,-.02,-.13,.24,.2,.035,OR(),.015,(0,s*24,0));boutons(OR(),[-.5,-.68],s*.16,.025)
        for i,co in enumerate(['#b01c24','#1f4a9a','#d8a020','#2a7a4a']):x=.27+i*.068;box(x,surf(x,-.36,.045),-.4,.058,.02,.06,mat('rb%d'%i,co,.8),.004);tour([(0,0),(.032,0),(.03,.012),(0,.018)],x,surf(x,-.45,.05),-.45,OR(),20,(88,0,0))
    if quoi=='docteur':
        studio('#1f4a4e');buste('c',T('gilet','#2a5a60'));costume(T('veste','#1c3f46'),BL(),T('cr','#c07a2a',.6),'papillon');c=chev('#4a2f1e');barbe(c,.2);moustache(c,.13,.036,-.03);sourcils(c,.018);calotte(c,.62,.03,1.06,-20)
        meches(c,lambda t:([(-.28+t*.5,-.24+abs(t-.4)*.3,.88),(-.22+t*.48,-.12,1.03),(-.1+t*.36,.1,1.07)],[.6,1,.7]),8,.055);lunettes(OR(),mat('vl','#e8f4f8',.02,trans=1))
        n=mat('caou','#15181a',.35);m=mat('acier','#c4ccd4',.18,1);tube([(-.2,.1,.02),(-.25,-.2,-.05),(-.2,surf(-.2,-.3,.06),-.3),(-.05,surf(0,-.5,.07),-.5),(.1,surf(.1,-.6,.07),-.62)],.02,n);tube([(.2,.1,.02),(.25,-.2,-.05),(.2,surf(.2,-.3,.06),-.3),(.05,surf(0,-.5,.07),-.5)],.02,n);cyl(.13,surf(.13,-.62,.06),-.62,.07,.03,m,rot=(90,0,0))
    if quoi=='gouvernante':
        studio('#3d3f4c');buste('p',NO(),.96,True);c=chev('#8a3a1c');calotte(c,.63,.02,1.07,-15);meches(c,lambda t:([((t-.5)*.1,-.2,.98),((t-.5)*.66,-.2+abs(t-.5)*.3,.86),((t-.5)*.72,.0,.68)],[.8,1.1,.7]),8,.06);chignon(c,0,.26,.98,.17);sourcils(c)
        b=BL();[boule((i-5)*.058,-.17+abs(i-5)*.022,1.0-abs(i-5)*.018,.045,b,(1,.6,1.3),n=14) for i in range(11)];tube([(-.3,-.05,.9),(0,-.19,.98),(.3,-.05,.9)],.028,b)
        for s in(-1,1):drap([(.03,min(s*.02,s*.17),max(s*.02,s*.17)),(-.06,min(s*.02,s*.27),max(s*.02,s*.27)),(-.13,min(s*.05,s*.2),max(s*.05,s*.2))],b,.03,.02);[boule(s*(.2+i*.012),surf(s*(.2+i*.012),-.2-i*.07,.04),-.2-i*.07,.052,b,n=14) for i in range(11)]
        drap([(-.24,-.2,.2),(-.6,-.26,.26),(-1.1,-.3,.3)],b,.025,.02);papillon(0,-.07,NO(),.7);boutons(PERLE(),[-.32,-.44,-.56],0,.016)
        with at(.47,-.42,0,-.42):cyl(0,0,-.3,.018,.62,mat('mch','#7a4a24',.4),rot=(0,14,0));[tube([(.08,0,.3),(.08+.13*math.cos(i*2.4),.13*math.sin(i*2.4),.42+.1*(i/40)),(.08+.17*math.cos(i*2.4),.17*math.sin(i*2.4),.34+.26*(i/40))],.03,T('plu',['#d8a860','#c08a48'][i%2]),rs=[.4,1,.6]) for i in range(40)]
    if quoi=='notaire':
        studio('#4a4034');buste('c',T('v','#2c2c34'),.98);costume(T('rv','#22222a'),BL(),T('cr','#6a1c28',.6));drap([(-.2,-.0,.0),(-.3,-.1,.1)],T('v','#2c2c34'),.02);c=chev('#8a8880');[tube([(s*.28,-.12,.7),(s*.335,.02,.74-i*.05),(s*.3,.2,.72-i*.05)],.05,c) for s in(-1,1) for i in range(5)];[tube([(s*.29,-.15,.66),(s*.31,-.14,.56),(s*.27,-.17,.47)],.032,c,rs=[1,1.2,.4]) for s in(-1,1)];sourcils(c,.022,.004)
        meches(c,lambda t:([(-.27,.0+t*.16,.93-t*.02),(-.05,-.07+t*.2,1.075),(.22,-.02+t*.2,.98)],[.5,.8,.4]),6,.018);lunettes(mat('ec','#1a120c',.2,coat=1),mat('vl','#e8f4f8',.02,trans=1),.078,False)
        tube([(-.05,surf(0,-.5,.05),-.52),(.12,surf(.12,-.6,.06),-.6),(.3,surf(.3,-.48,.05),-.46)],.011,OR());box(.33,surf(.33,-.3,.05),-.36,.13,.02,.1,BL(),.01,(0,-8,0))
    if quoi=='voyante':
        studio('#1f2a5a');v=T('chale','#2a3a8a',.6,sheen=1);buste('m',v,femme=True);t=T('turb','#c8881e',.6,sheen=1)
        for i in range(8):tour([(.0,-.07),(.31+.03*math.sin(i),-.055),(.35-.018*i,0),(.3-.02*i,.06),(0,.07)],0,.04,.88+i*.042,t,64,(-14+3*math.sin(i*2),11*math.cos(i*1.7),0),(1,1.12,1))
        tour([(0,0),(.075,.01),(.08,.03),(0,.06)],0,-.36,1.0,OR(),32,(78,0,0));boule(0,-.41,1.0,.05,mat('saph','#1a4ad0',.04,coat=1,em=.25),(1,.6,1));[tube([(k*.02,-.3,1.05),(k*.06,-.26,1.28),(k*.13,-.2,1.42-abs(k)*.05)],.02,T('plm','#2a8a8a',.7,sheen=1),rs=[.4,1.6,.4]) for k in range(-3,4)]
        c=chev('#1a1012');[tube([(s*.29,-.1,.8),(s*(.35+.02*i),.03*i-.06,.5),(s*(.36+.03*i),.03*i-.1,.2),(s*(.33+.02*i),-.16,-.08)],.055,c,rs=[.7,1.1,1,.3]) for s in(-1,1) for i in range(4)];sourcils(c,.016)
        [tube([(s*.31+.055*math.cos(i/14*2*PI),-.07,.43+.055*math.sin(i/14*2*PI)) for i in range(14)],.009,OR(),True) for s in(-1,1)];[[boule((i-9)*.024*k,surf((i-9)*.024*k,-.02,.03),-.0-.19*k*(1-((i-9)/9)**2),.021,mat('q%d'%(i%3),['#c02a3a','#e0aa48','#1a9a8a'][i%3],.12,coat=1),n=12) for i in range(19)] for k in(1,1.5)]
        [tube([(x,surf(x,-.42-.1*(1-abs(x)),.03),-.42-.1*(1-abs(x))),(x,surf(x,-.6,.05),-.62-.1*(1-abs(x)))],.012,t) for x in[(i-14)*.04 for i in range(29)]]
    if quoi=='chef':
        studio('#6a3a22');b=T('veste','#f3efe6',.85,sheen=.2);buste('r',b,1.08);t=T('toque','#faf7f0',.9,sheen=.2);tour([(.345,0),(.352,.24)],0,.03,.83,t,72,(-8,0,0),(1,1.12,1))
        for i in range(16):a=i/16*2*PI;boule(.25*math.cos(a),.0+.27*math.sin(a),1.2+.03*math.sin(i*2.3),.155,t,(1,1,1.05),n=24)
        boule(0,.0,1.26,.27,t,(1,1,.62));c=chev('#2a1810');moustache(c,.21,.045,.075);sourcils(c,.024);[tube([(s*.3,-.1,.76),(s*.325,.05,.7),(s*.29,.2,.68)],.05,c) for s in(-1,1)]
        f=T('foul','#b8202a',.6);tour([(.15,0),(.21,.03),(.2,.1),(.15,.13)],0,.02,-.045,f,48,(12,0,0),(1.1,1.2,1));boule(0,-.23,-.03,.055,f);[tube([(0,-.24,-.04),(s*.06,surf(.06,-.14,.06),-.14),(s*.09,surf(.09,-.24,.05),-.25)],.04,f,rs=[.8,1.1,.5]) for s in(-1,1)]
        [boutons(mat('bn','#1a1a1e',.2,coat=1),[-.3,-.46,-.62],s*.14,.03) for s in(-1,1)];drap([(-.1,-.03,.33),(-.25,-.1,.27),(-.7,-.1,.24)],b,.03,.022)
    if quoi=='aviatrice':
        studio('#5a3a20');cu=mat('cuir','#6a3a1c',.38,coat=.3,bump=.35,bs=30);buste('c',cu,1.0,True);fo=T('mout','#e6d4b0',.95,sheen=1,bump=.8,bs=30);[boule(x,surf(x,-.03-abs(x)*.25,-.0),-.03-abs(x)*.5+.02*math.sin(i*4),.085,fo,n=14) for i,x in enumerate([(j-13)*.021 for j in range(27)])]
        ca=mat('casque','#54290f',.35,coat=.35,bump=.3,bs=30);calotte(ca,.62,.02,1.09,-11);[boule(s*.325,.03,.58,.13,ca,(.4,.95,1.25)) for s in(-1,1)];[tube([(s*.3,-.06,.5),(s*.24,-.16,.33),(s*.1,-.22,.2)],.022,ca) for s in(-1,1)]
        for s in(-1,1):
            with at(s*.125,-.33,s*14,.94):cyl(0,.03,0,.105,.06,mat('ac','#c8b080',.2,1),rot=(80,0,0));cyl(0,-.035,.012,.085,.012,mat('vg','#5a8a90',.03,coat=1),rot=(80,0,0))
        tube([(-.34,-.0,.94),(-.24,-.26,.95),(0,-.36,.95),(.24,-.26,.95),(.34,.0,.94)],.028,mat('sg','#1a120c',.5));c=chev('#d8a050');[tube([(s*.2,-.27,.86),(s*.275,-.22,.76),(s*.28,-.18,.66)],.035,c,rs=[.6,1,.3]) for s in(-1,1)];sourcils(c)
        fo2=T('ech','#f4efe4',.8);tour([(.15,0),(.23,.04),(.21,.12),(.15,.14)],0,.02,-.03,fo2,48,(10,0,0),(1.1,1.2,1));boutons(mat('ac','#c8b080',.2,1),[-.35,-.5,-.65],.05,.022)
    if quoi=='professeur':
        studio('#3a4436');buste('c',T('v','#7a6a4a',bump=.4,bs=50),.96);costume(T('rv','#6a5a3c',bump=.4,bs=50),BL(),T('cr','#2a6a4a',.6),'papillon');c=chev('#ece8e0');calotte(c,.6,.05,1.02,-22)
        for i in range(90):
            a=R.uniform(-.25,PI+.25);z=R.uniform(.62,.98);r=.3*math.sqrt(max(.05,1-((z-.62)/.42)**2));x=math.cos(a)*r;y=math.sin(a)*r*1.1+.06;d=Vector((x,y,(z-.55)*.9)).normalized();q=R.uniform(.14,.3);tube([(x,y,z),(x+d.x*q*.6,y+d.y*q*.6,z+d.z*q*.6+.03),(x+d.x*q+R.uniform(-.06,.06),y+d.y*q,z+d.z*q+R.uniform(-.05,.08))],.034,c,rs=[1,1,.15])
        moustache(c,.15,.045,-.05);sourcils(c,.026,.02);lunettes(mat('cu','#c4683a',.2,1),mat('vl','#e8f4f8',.02,trans=1),.095);[tube([(.27+i*.04,surf(.3,-.36,.05),-.42),(.27+i*.045,surf(.3,-.3,.06),-.24-.02*i)],.013,m) for i,m in enumerate([mat('ac','#c8d0d8',.2,1),mat('jau','#e0b020',.4),mat('rg','#c0302a',.4)])]
    if quoi=='baron':
        studio('#5a1c22');buste('p',NO());costume(mat('satin','#0c0c10',.25,sheen=.3),BL(),BL(),'papillon');c=chev('#1c1614');calotte(c,.6,.03,1.04,-18);moustache(c,.17,.026,.07);barbe_=tube([(0,-.33,.36),(0,-.345,.29),(0,-.33,.2)],.045,c,rs=[.5,1.1,.2]);sourcils(c,.015,.02)
        h=mat('hdf','#101014',.22,coat=.4,sheen=.6);tour([(.335,0),(.34,.12),(.335,.35),(.37,.58),(.36,.6),(0,.6)],0,.02,.9,h,72,(-6,4,0),(1,1.1,1));tour([(.32,.02),(.44,.0),(.5,.03),(.505,.045),(.44,.02),(.32,.04)],0,.02,.89,h,72,(-6,4,0),(1.0,1.05,1));ruban(.92,.342,mat('rb','#6a1420',.35),.02,.1,.02,(-6,4,0))
        tube([(.115+.09*math.cos(i/16*2*PI),-.35,.655+.09*math.sin(i/16*2*PI)) for i in range(16)],.012,OR(),True);cyl(.115,-.345,.655,.088,.006,mat('vl','#e8f4f8',.02,trans=1),rot=(90,0,0));tube([(.2,-.34,.63),(.27,-.3,.4),(.24,surf(.24,-.1,.06),-.1),(.3,surf(.3,-.35,.05),-.36)],.006,OR())
        with at(-.3,surf(-.3,-.3,.05),0,-.3):[boule(.045*math.cos(i*2.4)*math.sqrt(i/12),-.02,.045*math.sin(i*2.4)*math.sqrt(i/12),.032,T('oei','#c01c2c',.7),n=12) for i in range(13)]
    if quoi=='danseuse':
        studio('#7a2348');buste('f',mat('peau',PEAU['f'],.42),.94,True,cou=mat('peau',PEAU['f'],.36,sss=.1,coat=.2));r=mat('pail','#e0b04a',.16,.9,bump=.9,bs=60);drap([(-.29,-.3,-.02),(-.4,-.46,-.0),(-.6,-.5,0),(-1.1,-.5,0)],r,.012,.02,20);drap([(-.29,.02,.3),(-.4,.0,.46),(-.6,0,.5),(-1.1,0,.5)],r,.012,.02,20);[tube([(s*.26,surf(.26,-.31,.03),-.31),(s*.27,surf(.27,-.12,.03),-.12),(s*.26,.1,.0)],.016,r) for s in(-1,1)]
        c=chev('#0e0a0a');calotte(c,.62,.02,1.09,-8);[tube([(s*(.18-.03*i),-.27+.015*i,.92),(s*.3,-.22+.04*i,.74),(s*.31,-.2+.05*i,.56),(s*.2,-.3+.04*i,.555)],.045,c,rs=[.8,1.1,1,.25]) for s in(-1,1) for i in range(4)];[tube([((i-6)*.03,-.285,.93),((i-6)*.036,-.315,.83),((i-6)*.036,-.325,.775)],.026,c,rs=[1,1,.7]) for i in range(13)]
        ruban(.86,.352,r,.03,.06,.02,(-8,0,0));boule(.22,-.27,.92,.05,mat('rub','#e01a4a',.05,coat=1,em=.2),(1,.6,1.2))
        p=T('pl','#e84a7a',.8,sheen=1)
        for k in range(3):
            for i in range(26):
                t=i/25;b=Vector((.26+.1*k*t+.05*t,-.2+.06*k,.95+.62*t-.18*k*t*t));l=.13*math.sin(PI*min(1,t*.9+.1))
                for s in(-1,1):tube([tuple(b),(b.x+s*l*.7,b.y,b.z+.05),(b.x+s*l,b.y,b.z+.0)],.011,p,rs=[1,1,.3])
        [boule(s*.31,-.05,.46-j*.055,.026-.003*j,PERLE()) for s in(-1,1) for j in range(4)];[perles(PERLE(),-.03-.05*k,.19+.05*k,.021,23,.16+.07*k) for k in range(3)]
    if quoi=='jardinier':
        studio('#2c5236');ch=T('chem','#c8b48c',.9);buste('r',ch,1.04);v=T('salo','#3a5a78',.9,bump=.4);drap([(-.36,-.33,.33),(-.6,-.36,.36),(-1.1,-.4,.4)],v,.025,.03);[drap([(-.02,min(s*.2,s*.3),max(s*.2,s*.3)),(-.2,min(s*.22,s*.32),max(s*.22,s*.32)),(-.42,min(s*.21,s*.31),max(s*.21,s*.31))],v,.03,.022) for s in(-1,1)];boutons(OR(),[-.4],-.26,.032);boutons(OR(),[-.4],.26,.032)
        [drap([(.03,min(s*.02,s*.14),max(s*.02,s*.14)),(-.1,min(s*.04,s*.2),max(s*.04,s*.2)),(-.15,min(s*.14,s*.16),max(s*.14,s*.16))],ch,.035,.02) for s in(-1,1)]
        c=chev('#a8562a');barbe(c,.13);moustache(c,.14,.045,-.03);sourcils(c,.022);[tube([(s*.3,-.1,.78),(s*.33,.03,.7),(s*.28,.2,.62)],.055,c) for s in(-1,1)]
        pa=mat('paille','#d8b468',.8,bump=.9,bs=40,var=.18)
        for i in range(17):r=.32+i*.0175;tour([(r,0),(r+.012,.012),(r+.018,0),(r+.008,-.01)],0,.0,.9-.055*(i/16)**1.5+.02*(i/16)**3,pa,72,(-9,0,0),(1,1.06,1))
        for i in range(13):r=.33*math.cos(i/13*PI/2*.92)**.55;tour([(max(.0,r-.02),0),(r,.012),(max(0,r-.03),.032)],0,.02,.9+i*.022,pa,72,(-9,0,0),(1,1.08,1))
        ruban(.93,.335,T('rbn','#a8302a',.7),.03,.07,.02,(-9,0,0));boule(.29,-.25,1.0,.05,T('fl','#f4efe4',.8),(1,.5,1));boule(.29,-.28,1.0,.022,OR())
go();o=sys.argv[4] if len(sys.argv)>4 else 'p_'+quoi+'.png';rend('/home/user/manoir3d/'+o,W,round(W*1.2),SPP,expo=.25)
