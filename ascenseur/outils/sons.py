"""L'ascenseur : la musique de la cabine et l'ambiance de chaque étage.   python sons.py <dossier de sortie> [noms…]
   Les musiques sont des partitions écrites ici, jouées par FluidSynth avec la banque FluidR3 GM (licence MIT) ; les bêtes, l'eau, le vent et les machines sont calculés avec numpy.
   apt install fluidsynth fluid-soundfont-gm ; pip install mido scipy numpy. La boîte à outils (Morceau, filtre, salle…) est celle de plateau/outils/musique.py."""
import os,sys,subprocess,tempfile
ICI=os.path.dirname(os.path.abspath(__file__));src=open(os.path.join(ICI,'../../plateau/outils/musique.py')).read();exec(src[:src.index("# Le thème de l'émission")])
from scipy.signal import lfilter,sosfilt_zi
S={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
def st(a):return a if a.ndim==2 else np.stack([a,a],1)
def env(d,P):return np.interp(T(d),[p[0] for p in P],[p[1] for p in P])
def lisse(a,s):n=max(1,int(s*SR));k=np.hanning(n+2)[1:-1];return fftconvolve(a,k/k.sum(),'same') if n>60 else np.convolve(a,k/k.sum(),'same')
def alea(d,hz,amp=1):x=np.arange(0,d+2/hz,1/hz);return np.interp(T(d),x,rng.standard_normal(len(x))*amp)
def glotte(f0,souffle=.05,rug=0,rf=30):
    """une corde vocale : dents de scie adoucies, un peu de souffle, et une rugosité (rug) qui hache la voix"""
    d=(len(f0)+.5)/SR;ph=np.cumsum(f0*(1+.012*alea(d,18)))/SR;a=2*(ph%1)-1;a=a-np.roll(a,1)*.0;a=lisse(a,.00025)
    if rug:a=a*(1-rug*(.5+.5*np.sin(2*np.pi*np.cumsum(rf*(1+.2*alea(d,9)))/SR)))
    return a+rng.standard_normal(len(a))*souffle
def bouche(a,F,pas=.012):
    """le conduit vocal : F = liste de (fréquences, largeurs, force), chaque fréquence peut bouger avec le temps"""
    n=int(pas*SR);o=np.zeros(len(a))
    for f,bw,g in F:
        f=np.broadcast_to(f,len(a));z=np.zeros(2);y=np.zeros(len(a))
        for i in range(0,len(a),n):
            c=float(f[i]);r=np.exp(-np.pi*bw/SR);b1,b2=2*r*np.cos(2*np.pi*c/SR),-r*r;y[i:i+n],z=lfilter([(1-r)*1.6],[1,-b1,-b2],a[i:i+n],zi=z)
        o+=y*g
    return o
def meuh(d=2.4,h_=1):
    f=env(d,[(0,88),(.35,128),(d*.55,142),(d*.85,118),(d,84)])*h_;o=env(d,[(0,0),(.35,0),(.75,1),(d*.8,.9),(d,.3)])
    a=bouche(glotte(f,.05,.22,24),[(230+330*o,90,1.3),(620+480*o,140,.7),(2300,320,.16),(3300,420,.06)]);return a*env(d,[(0,0),(.18,.6),(.7,1),(d*.8,.8),(d,0)])
def barrit(d=1.6,h_=1):
    f=env(d,[(0,330),(.12,560),(.45,690),(d*.7,610),(d*.9,430),(d,300)])*h_*(1+.02*np.sin(2*np.pi*9*T(d)))
    a=glotte(f,.22,.55,74);a=np.tanh(bouche(a,[(780,240,1),(1500,360,1),(2700,600,.8),(4100,800,.35)])*5);return a*env(d,[(0,0),(.06,.8),(.4,1),(d*.75,.8),(d,0)])
def manchot(d=1.1,h_=1):
    t=T(d);s=.5+.5*np.sign(np.sin(2*np.pi*7.5*t+1))*np.abs(np.sin(2*np.pi*7.5*t+1))**.3;f=env(d,[(0,360),(.2,430),(d*.7,400),(d,300)])*h_
    a=glotte(f,.1,.3,48)+glotte(f*1.09,.1);a=np.tanh(bouche(a,[(900,200,1),(1900,300,.8),(3000,500,.4)])*3.5);return a*lisse(s,.012)*env(d,[(0,0),(.05,1),(d*.8,.8),(d,0)])
def ouaf(h_=1):
    d=.24;f=env(d,[(0,210),(.05,430),(.12,330),(d,170)])*h_;a=np.tanh(bouche(glotte(f,.35,.4,60),[(620,160,1.2),(1250,260,.8),(2500,500,.3)])*4);return a*env(d,[(0,0),(.012,1),(.10,.75),(d,0)])
def grogne(d=.5,h_=1):
    f=env(d,[(0,70),(.12,96),(d,62)])*h_;a=bouche(glotte(f,.25,.5,32),[(330,110,1.4),(760,180,.7),(2100,500,.12)]);return a*env(d,[(0,0),(.05,1),(d*.6,.7),(d,0)])
def rugis(d=2.8):
    f=env(d,[(0,58),(.25,104),(.8,92),(d*.7,66),(d,40)]);a=bouche(glotte(f,.7,.75,27),[(420,160,1.5),(900,260,1),(1700,500,.6),(3000,900,.35)])
    g=env(d,[(0,240),(.2,520),(.7,430),(d*.6,300),(d,160)]);b=bouche(glotte(g,.6,.8,41),[(1100,350,1),(2300,600,.8),(3600,900,.4)])
    e=env(d,[(0,0),(.04,.9),(.4,1),(d*.6,.65),(d,0)]);return np.tanh((a*1.1+b*.55*env(d,[(0,0),(.1,1),(d*.5,.4),(d,0)]))*7)*e
def chut(d=1.0):
    n=rng.standard_normal(int(d*SR));a=filtre(n,(2300,6800),'band')+.7*filtre(n,(2700,3900),'band');return a*env(d,[(0,0),(.05,1),(d*.7,.8),(d,0)])
def vent(d,f0=420,prof=.5,vit=.35,siffle=.5):
    n=bruit(d);o=np.zeros((int(d*SR),2))
    for c in(0,1):
        m=np.clip(.55+.45*lisse(alea(d,vit*2),.4)*prof*1.6,.08,1.5);x=filtre(n[:,c],(120,f0*2),'band');s=bouche(n[:,c],[(f0*(1.1+.5*m),70,siffle),(f0*2.1*(1+.3*m),120,siffle*.4)]);o[:,c]=(x*.9+s*1.3)*m
    return o
def goutte(f=500,d=.09):t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+2.4*(t/d)**1.5))/SR)*np.sin(np.pi*np.minimum(1,t/d))**.6*np.exp(-t*14)
def bulles(d,n,g=(260,900)):
    L=[]
    for _ in range(n):p=rng.random();b_=goutte(rng.uniform(*g),rng.uniform(.05,.13))*rng.uniform(.2,.9);L.append((rng.uniform(0,d-.2),np.stack([b_*(1-p),b_*p],1)))
    return mix(*L)
def choc(d=.6,f=62,k=9):t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+1.6*np.exp(-t*26)))/SR)*np.exp(-t*k)+filtre(rng.standard_normal(len(t)),700)*np.exp(-t*34)*.6
def tenu(a,d,e=.4,s=1.4):   # une ambiance : elle entre, elle s'en va
    a=st(a)[:int(d*SR)];a=np.pad(a,((0,max(0,int(d*SR)-len(a))),(0,0))).copy();n=int(e*SR);m=int(s*SR);a[:n]*=np.linspace(0,1,n)[:,None];a[-m:]*=np.linspace(1,0,m)[:,None]**1.4;return a
D=10.5
# ---------- la musique d'ascenseur : une bossa sage, seize mesures (originale), rendue en boucle ----------
@son
def musique():
    m=Morceau(126,64);gu=m.voix(24,92,44,55);ba=m.voix(32,104,64,20);fl=m.voix(73,92,76,70);vi=m.voix(11,72,90,70);ep=m.voix(4,64,52,60,30)
    G=['FM7','D9','Gm9','C9','Am7','D9','Gm9','C9','FM7','FM7','BbM7','BbM7','Am7','D9','Gm9','C9']
    Q={'FM7':('F',[52,57,60,64]),'D9':('D',[54,57,60,64]),'Gm9':('G',[53,58,62,69-12]),'C9':('C',[52,58,62,67]),'Am7':('A',[52,55,60,64]),'BbM7':('Bb',[53,57,62,65])}
    for i,g in enumerate(G):
        t=i*4;r,A=Q[g];b0=h(r+'2') if h(r+'2')<46 else h(r+'1');q=b0+7 if b0+7<47 else b0-5
        for x,n_,d in((0,b0,1.3),(1.5,b0,.45),(2,q,1.3),(3.5,q,.45)):m.n(ba,t+x,n_,d,92)
        for x in((0,1,1.5,2.5,3.5) if i%2==0 else(.5,1.5,2,3)):m.n(gu,t+x,sorted(A),.34,74 if x%1 else 82,.012)
        m.n(ep,t,sorted(a+12 for a in A[1:]),3.6,42,.02)
        for k in range(8):m.b(t+k*.5,SHAK,46 if k%2 else 60)
        for x in((0,1.5,3) if i%2==0 else(1,2.5)):m.b(t+x,STICK,70)
        m.b(t,KICK,62);m.b(t+2,KICK,56);m.b(t+1.5,KICK,40)
    M=[(0,'A5',1.4),(1.5,'G5',.45),(2,'E5',1.9),(4,'F#5',1.4),(5.5,'E5',.45),(6,'C5',1.9),(8,'D5',.9),(9,'F5',.9),(10,'A5',.9),(11,'Bb5',.9),(12,'A5',1.4),(13.5,'G5',.45),(14,'E5',1.8),
       (16,'G5',1.4),(17.5,'A5',.45),(18,'C6',1.9),(20,'Bb5',.9),(21,'A5',.9),(22,'F#5',1.8),(24,'F5',1.4),(25.5,'D5',.45),(26,'Bb4',1.9),(28,'E5',.9),(29,'D5',.9),(30,'C5',1.8)]
    for t,x,d in M:m.n(fl,t,x,d,78)
    M2=[(32,'A5',.45),(32.5,'C6',.45),(33,'E6',1.8),(36,'D6',.45),(36.5,'C6',.45),(37,'A5',1.8),(40,'Bb5',.45),(40.5,'D6',.45),(41,'F6',1.8),(44,'E6',.45),(44.5,'D6',.45),(45,'Bb5',1.8),(48,'C6',1.4),(49.5,'B5',.45),(50,'A5',1.8),(52,'C6',1.4),(53.5,'Bb5',.45),(54,'F#5',1.8),(56,'A5',.9),(57,'G5',.9),(58,'F5',.9),(59,'D5',.9),(60,'E5',2.8)]
    for t,x,d in M2:m.n(vi,t,h(x)-12,d,86)
    for t,x,d in M2[3:6]+M2[9:12]:m.n(fl,t+2.0,h(x)-5,min(d,.8),52)
    a=m.rend(3,1);L=int(64*60/126*SR);a=a[L:2*L].copy();return filtre(norme(a,.8,.12),7200)
# ---------- les étages ----------
@son
def lave():
    r=filtre(bruit(D),90)*7*(.7+.3*alea(D,3))[:,None];g=bulles(D,34,(50,120))*1.2;c=[(rng.uniform(0,D-.1),filtre(rng.standard_normal(int(.02*SR)),2500,'high')*np.exp(-np.arange(int(.02*SR))/SR*280)*rng.uniform(.1,.5)) for _ in range(90)]
    e=[(t,filtre(bruit(1.6),900)*np.exp(-T(1.6)*2.6)[:,None]*2.2) for t in(.9,4.2,7.4)];return tenu(norme(mix((0,r),(0,g),*c,*e),.9),D,.15)
@son
def buanderie():
    t=T(D);w=filtre(bruit(D),(300,1500),'band')*(.35+.3*np.sin(2*np.pi*.9*t)**4)[:,None]*.7;m=(np.sin(2*np.pi*50*t)+.5*np.sin(2*np.pi*100*t+1))*.10;L=[(0,w),(0,st(m))]+[(k*.555,choc(.3,74,16)*.7) for k in range(18)]
    L+=[(x,ouaf(g)*.95) for x,g in((1.5,1),(1.85,1.05),(4.6,.95),(5.9,1.1),(6.2,1.0),(6.5,1.02))];return tenu(norme(salle(mix(*L),.5,.3),.85),D,.15)
@son
def fete():
    m=Morceau(122,24);ba=m.voix(38,112,64,10);st_=m.voix(50,84,64,60);pi=m.voix(1,96,64,30)
    disco(m,0,5,104)
    for i,(r,q) in enumerate((('A1','m7'),('F1','M7'),('C2','M'),('G1','M'),('A1','m7'))):basse_octave(m,ba,i*4,r,4,106);m.n(st_,i*4,accord(h(r)+36,q),3.9,72);[m.n(pi,i*4+k,accord(h(r)+36,q),.2,96) for k in(0,.75,1.5,2.5,3.25)]
    a=norme(m.rend(1,.6),.8,.18);f=Morceau(100,17);g=f.voix(126,110,64,30);[f.n(g,k,['C4','E4','G4','C5'],4.6,84) for k in(0,4,8,12)];b=norme(f.rend(1,.5),.5)
    ouh=[(x,filtre(bouche(glotte(env(1.3,[(0,300),(.5,620),(1.3,520)])*k,.3),[(700,200,1),(1300,300,.8),(2700,500,.3)]),4000)*env(1.3,[(0,0),(.2,1),(1,.7),(1.3,0)])*.22) for x,k in((.7,1),(.8,1.13),(.75,.84),(5.2,1.05),(5.3,.9))]
    return tenu(norme(mix((0,a[:int(D*SR)]),(0,b[:int(D*SR)]*.55),*ouh),.9),D,.08)
@son
def plage():
    t=T(D);o=np.zeros((len(t),2));n=bruit(D)
    for c,ph in((0,0),(1,.5)):
        v=np.clip(np.sin(2*np.pi*.19*t+ph*.6-.4),0,1)**1.6;o[:,c]=filtre(n[:,c],(90,1100),'band')*(.25+v)*.7+filtre(n[:,c],2600,'high')*np.roll(v,int(.35*SR))*.28
    m=Morceau(108,18);u=m.voix(25,88,56,60);sd=m.voix(114,86,78,70)
    for i,A in enumerate((['C4','E4','G4','C5'],['F4','A4','C5','F5'],['G4','B4','D5','G5'],['C4','E4','G4','C5'])):[m.n(u,i*4+k,A,.35,74,.02) for k in(0,1,1.5,2.5,3,3.5)]
    for x,k,d in((0,'E5',.5),(.5,'G5',.5),(1,'C6',1),(2.5,'A5',.5),(3,'G5',1),(4,'F5',.5),(4.5,'A5',.5),(5,'C6',1),(6.5,'D6',.5),(7,'C6',1),(8,'B5',.5),(8.5,'D6',.5),(9,'G5',1),(10.5,'A5',.5),(11,'B5',1),(12,'C6',2.5)):m.n(sd,x,k,d,88)
    def mouette(q=1):d=.42;f=env(d,[(0,900),(.08,1500),(.2,1350),(d,850)])*q;return bouche(glotte(f,.08,.2,60),[(1500,300,1),(2900,500,.7),(4300,700,.3)])*env(d,[(0,0),(.03,1),(.25,.7),(d,0)])
    mo=[(x,mouette(q)*.16) for x,q in((1.2,1),(1.7,.98),(2.15,.95),(6.6,1.04),(7.0,1))];return tenu(norme(mix((0,o*1.6),(0,norme(m.rend(1,1),.42)[:int(D*SR)]),*mo),.85),D,.3)
@son
def mariage():       # Mendelssohn, Marche nuptiale (1842), à l'orgue
    m=Morceau(116,20);tp=m.voix(56,96,64,80);o1=m.voix(19,112,64,90);o2=m.voix(19,104,56,90);pd=m.voix(19,112,64,60)
    for t,d in((0,.3),(.333,.3),(.667,.3),(1,1.6)):m.n(tp,t,'C5',d,104);m.n(o2,t,['C4','C5'],d,92)
    for t,d in((3,.3),(3.333,.3),(3.667,.3),(4,1.6)):m.n(tp,t,['C5','E5'],d,108);m.n(o2,t,['C4','E4','C5','E5'],d,98)
    for t,x,A,b_,d in((6,'C6',['F#4','A4','C5','E5'],'A2',1.9),(8,'B5',['F#4','A4','B4','D#5'],'B2',1.4),(9.5,'F#5',['F#4','B4','D#5'],'B2',.5),(10,'A5',['E4','A4','C5'],'F2',.95),(11,'G5',['E4','G4','C5'],'C3',.5),(11.5,'F5',['D4','A4'],'D3',.5),(12,'E5',['D4','G4','B4'],'G2',.95)):m.n(o1,t,[x,h(x)-12],d,108);m.n(o2,t,A,d,90);m.n(pd,t,b_,d,104)
    m.n(o1,13,['D5','D4'],.95,104);m.n(o2,13,['F4','G4','B4'],.95,90);m.n(pd,13,'G2',.95,100);m.n(o1,14,['C5','C4','E5','G5'],3,112);m.n(o2,14,['E4','G4','C5'],3,100);m.n(pd,14,'C2',3,110)
    cl=m.voix(14,92,64,90);[m.n(cl,6+k*1.0,x,1.6,80) for k,x in enumerate(('C5','G4','E4','C4','C5','G4','E4','C4','C5','G4'))];return tenu(norme(salle(m.rend(1,2),1.8,.35),.9,.2),D,.02,1.6)
@son
def vache():
    t=T(D);n=filtre(bruit(D),(3800,7000),'band')*(.5+.5*np.sin(2*np.pi*13*t)*np.sin(2*np.pi*.7*t))[:,None]*.05;cl=lambda f:sum(np.sin(2*np.pi*f*k*T(.5))*np.exp(-T(.5)*(9+4*i))*g for i,(k,g) in enumerate(((1,1),(1.53,.7),(2.41,.5),(3.9,.25))))
    L=[(0,n),(.9,meuh(2.5)*1.1),(5.4,meuh(1.9,1.12)*.95),(8.0,meuh(1.6,.8)*.3)]+[(x,cl(620)*.12) for x in(.3,.62,3.9,4.2,4.6,7.7,8.2)];return tenu(norme(salle(mix(*L),.5,.12),.9),D,.2)
@son
def banquise():
    L=[(0,vent(D,520,.6,.4,.6)*.5)]+[(x,manchot(d,q)*g) for x,d,q,g in((1.0,1.1,1,.5),(2.6,.8,1.15,.38),(4.4,1.3,.92,.5),(6.3,.6,1.2,.35),(7.0,.9,1,.45))];return tenu(norme(salle(mix(*L),.7,.15),.85),D,.2)
@son
def mammouth():
    L=[(0,vent(D,360,.8,.5,.7)*.55),(1.3,barrit(1.7)*.75),(5.6,barrit(1.3,1.1)*.6)]+[(x,choc(.9,46,6)*1.2) for x in(.5,3.4,4.1,4.8,7.4,8.2)];return tenu(norme(salle(mix(*L),1.2,.3),.92),D,.15)
@son
def biblio():
    tic=lambda f:np.sin(2*np.pi*f*T(.05))*np.exp(-T(.05)*120);L=[(0,filtre(bruit(D),400)*.03)]+[(k*.8+.2,tic(1900 if k%2 else 1500)*.14) for k in range(12)]+[(1.3,chut(1.1)*.6),(4.9,chut(.5)*.5),(5.55,chut(1.5)*.75)];return tenu(norme(salle(mix(*L),1.3,.3),.6),D,.1)
@son
def toilettes():
    b_=bulles(D,150);t=T(3.6);c=filtre(bruit(3.6),(250,2600),'band')*(env(3.6,[(0,0),(.15,1),(1.6,.8),(2.8,.35),(3.6,0)])*(1+.35*np.sin(2*np.pi*np.cumsum(3+3.4*t)/SR)))[:,None];g=[(4.3+k*.11,goutte(170+k*14,.12)*1.5) for k in range(9)]
    return tenu(norme(mix((0,filtre(b_,1900)*1.0),(1.4,c*.75),*g,(0,filtre(bruit(D),240)*.5)),.85),D,.2)
@son
def coiffeur():
    t=T(D);f=env(D,[(0,120),(.7,372),(7.6,372),(8.6,150),(D,60)]);ph=np.cumsum(f)/SR;m=(np.sin(2*np.pi*ph)+.4*np.sin(2*np.pi*3*ph)+.25*np.sin(2*np.pi*7*ph))*.10*env(D,[(0,0),(.4,1),(7.6,1),(8.8,0),(D,0)]);n=filtre(bruit(D),(700,6000),'band')*(env(D,[(0,0),(.7,1),(7.6,1),(8.7,0),(D,0)])*.42)[:,None]
    ci=lambda:np.concatenate([filtre(rng.standard_normal(int(.035*SR)),4200,'high')*np.exp(-T(.035)*70),np.zeros(int(.05*SR)),filtre(rng.standard_normal(int(.03*SR)),5200,'high')*np.exp(-T(.03)*90)]);return tenu(norme(mix((0,st(m)),(0,n),*[(x,ci()*.5) for x in(2,2.35,2.7,3.6,3.95,5.4,5.75,6.1,8.9,9.2)]),.75),D,.1)
@son
def direction():
    L=[(0,filtre(bruit(D),(2500,5000),'band')*.02)]+[(x,grogne(d,q)*1.3) for x,d,q in((.7,.6,1),(1.5,.4,1.15),(2.1,.8,.9),(6.2,.5,1.1),(7.0,.9,.85))]+[(3.6+k*.105,choc(.22,118+(k%2)*16,22)*(.6+.05*k)) for k in range(15)]+[(8.4+k*.11,choc(.2,120,22)*.4) for k in range(6)];return tenu(norme(salle(mix(*L),.7,.25),.92),D,.1)
@son
def trone():
    m=Morceau(104,18);tp=m.voix(56,116,54,70);t2=m.voix(56,104,76,70);tb=m.voix(57,108,64,70);ti=m.voix(47,120,64,60);or_=m.voix(48,84,64,80)
    A=[(0,'G4',.3),(.5,'C5',.3),(.75,'C5',.2),(1,'C5',.8),(2,'E5',.3),(2.5,'G5',1.3),(4,'E5',.4),(4.5,'C5',.4),(5,'D5',.4),(5.5,'E5',.4),(6,'D5',1.7),(8,'G4',.3),(8.5,'C5',.3),(8.75,'C5',.2),(9,'C5',.8),(10,'E5',.3),(10.5,'G5',1.3),(12,'A5',.9),(13,'G5',.45),(13.5,'D5',.45),(14,'C5',3)]
    for t,x,d in A:m.n(tp,t,x,d,112);m.n(t2,t,h(x)-(4 if x[0] in 'EB' else 5 if x[0] in 'CA' else 3),d,96)
    for t,c in((0,['C3','G3','E4']),(4,['A2','E3','C4']),(6,['G2','D3','B3']),(8,['C3','G3','E4']),(12,['F2','C3','A3']),(13,['G2','D3','B3']),(14,['C2','C3','G3','E4'])):m.n(tb,t,c[:2],1.6,100);m.n(or_,t,c,2,84)
    for t in(0,1,2.5,4,6,7,7.5,8,9,10.5,12,13,14):m.n(ti,t,'C2' if t not in(6,7,7.5,13) else 'G1',.6,112)
    return tenu(norme(salle(m.rend(1,1.5),1.4,.25),.9,.18),D,.01,1.4)
@son
def nuages():
    m=Morceau(72,12);c=m.voix(52,96,64,90);hp=m.voix(46,100,64,80);m.n(c,0,['C4','G4','C5','E5'],5.8,84);m.n(c,6,['F4','A4','C5','F5'],6,84);[m.n(hp,.4+i*.11,h('C4')+x,1.4,80) for i,x in enumerate((0,4,7,9,12,16,19,21,24,28,31,33,36))];[m.n(hp,6.2+i*.11,h('F4')+x,1.4,74) for i,x in enumerate((0,4,7,9,12,16,19,21,24,28))]
    return tenu(norme(mix((0,vent(D,640,.5,.3,.35)*.30),(0,norme(m.rend(1,1.5),.62)[:int(D*SR)])),.85),D,.25)
@son
def espace():
    asp=filtre(bruit(1.9),(200,5200),'band')*(env(1.9,[(0,.1),(.25,1),(1.2,.7),(1.9,0)]))[:,None];t=T(D);dr=sum(np.sin(2*np.pi*f*t+p)*g for f,p,g in((41,0,.30),(61.7,1,.16),(82.4,2,.10)))*env(D,[(0,0),(1.6,0),(3,1),(D,1)]);L=[(0,asp*1.1),(0,st(dr)*.8)]
    for x in(3.2,4.6,6.0,7.4):L.append((x,np.sin(2*np.pi*1020*T(.32))*env(.32,[(0,0),(.01,1),(.3,1),(.32,0)])*.16))
    return tenu(norme(mix(*L),.8),D,.02)
# ---------- l'étage 13 ----------
@son
def souffle():
    L=[(0,filtre(bruit(9),70)*4)]
    for k in range(4):L.append((.5+k*2.1,filtre(bruit(1.0),(300,1500),'band')*(env(1,[(0,0),(.4,.7),(1,0)])*.7)[:,None]));L.append((1.45+k*2.1,filtre(bruit(1.1),(140,800),'band')*(env(1.1,[(0,0),(.25,1),(1.1,0)])*1.2)[:,None]))
    for k in range(9):L+=[(.3+k*.95,choc(.3,54,14)*.9),(.56+k*.95,choc(.25,48,16)*.6)]
    return tenu(norme(mix(*L),.75),9,.3,.3)
@son
def rugissement():return fondu(norme(salle(st(rugis(2.8)),1.4,.35),.98),.8)
@son
def chute():
    d=5.2;a=vent(d,300,.3,1,1)*env(d,[(0,.2),(1,.8),(d,1.6)])[:,None];t=T(d);s=np.sin(2*np.pi*np.cumsum(env(d,[(0,900),(d,210)]))/SR)*.10;g=filtre(bruit(d),(1500,4200),'band')*(.5+.5*np.sign(np.sin(2*np.pi*np.cumsum(env(d,[(0,6),(d,19)]))/SR)))[:,None]*.10;return norme(mix((0,a),(0,st(s)),(0,g)),.85)
@son
def arrivee():
    t=T(1.6);a=choc(1.6,40,3.4)*1.3+filtre(rng.standard_normal(len(t)),(500,3000),'band')*np.exp(-t*9)*.5;r=[(.25+k*.16,np.sin(2*np.pi*(330-20*k)*T(.12))*np.exp(-T(.12)*24)*.18) for k in range(4)];return fondu(norme(salle(mix((0,a),*r),.8,.3),.95),.5)
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
for n in sys.argv[2:] or S:
    a=S[n]();a=st(np.asarray(a,np.float32));p=np.abs(a).max();a=a/max(1,p/.97)
    with tempfile.TemporaryDirectory() as X:
        wavfile.write(X+'/a.wav',SR,(a*32767).astype(np.int16));b='112k' if n=='musique' else '96k';subprocess.run(['ffmpeg','-y','-loglevel','error','-i',X+'/a.wav','-c:a','libmp3lame','-b:a',b,f'{OUT}/{n}.mp3'],check=True)
    print(n,round(len(a)/SR,2),'s',os.path.getsize(f'{OUT}/{n}.mp3')//1024,'Ko','rms',round(float(np.sqrt((a**2).mean())),3),flush=True)
