"""L'image cachée : le générique, les jingles, les bruitages et les ambiances, composés ici (partitions MIDI écrites en Python, jouées par
   FluidSynth avec la banque FluidR3 GM, licence MIT) ; les petits bruits du mur d'images (case, pixel, pièce qui glisse) sont calculés avec numpy.
   Les boucles sont rendues trois fois de suite et on garde le tour du milieu : la reprise s'entend comme une continuité.
   apt install fluidsynth fluid-soundfont-gm ; pip install mido scipy numpy ; python musique.py dossier_de_sortie [noms…]"""
import sys,os,subprocess,tempfile
import numpy as np,mido
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;SF='/usr/share/sounds/sf2/FluidR3_GM.sf2';rng=np.random.default_rng(7)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def h(x):
    if isinstance(x,int):return x
    n=N[x[0]];i=1
    while x[i] in '#b':n+=1 if x[i]=='#' else -1;i+=1
    return n+12*(int(x[i:])+1)
KICK,SNARE,CLAP,CH,OH,CRASH,RIDE,TOMB,TOMM,TOMH,TAMB,COW,STICK,SHAK,BOISH,BOISB=36,38,39,42,46,49,51,43,47,50,54,56,37,70,76,77
class Morceau:
    def __init__(s,bpm,temps,swing=0):s.bpm=bpm;s.temps=temps;s.E=[];s.swing=swing;s.ch={};s.next=0
    def voix(s,prog,vol=100,pan=64,rev=40,cho=0):
        c=s.next;s.next+=1
        if c>=9:c+=1
        s.E+=[(-1,'cc',c,7,vol),(-1,'cc',c,10,pan),(-1,'cc',c,91,rev),(-1,'cc',c,93,cho),(-1,'prog',c,prog)];return c
    def n(s,c,t,notes,d,v=96,arp=0):
        if s.swing and abs(t*2%2-1)<.01:t+=s.swing
        for i,x in enumerate(notes if isinstance(notes,(list,tuple)) else [notes]):
            s.E.append((t+i*arp,'on',c,h(x),int(np.clip(v+rng.integers(-5,6),1,127))));s.E.append((t+i*arp+d,'off',c,h(x)))
    def b(s,t,x,v=100):s.n(9,t,x,.1,v)
    def bend(s,c,t,v):s.E.append((t,'bend',c,int(v*8191)))
    def cc(s,c,t,k,v):s.E.append((t,'cc',c,k,int(v)))
    def rend(s,tours=1,queue=2.5,gain=.55):
        m=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();m.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        ev=[(9999 if 0 else -1,'cc',9,91,30)]
        for k in range(tours):
            for e in s.E:
                if e[0]<0:
                    if k==0:ev.append(e)
                else:ev.append((e[0]+k*s.temps,)+e[1:])
        ordre={'cc':0,'prog':0,'bend':1,'off':2,'on':3};ev.sort(key=lambda e:(e[0],ordre[e[1]]));last=0
        for e in ev:
            T=max(0,round((e[0]+.0)*480)) if e[0]>=0 else 0;d=T-last;last=T
            if e[1]=='on':tr.append(mido.Message('note_on',channel=e[2],note=e[3],velocity=e[4],time=d))
            elif e[1]=='off':tr.append(mido.Message('note_off',channel=e[2],note=e[3],time=d))
            elif e[1]=='cc':tr.append(mido.Message('control_change',channel=e[2],control=e[3],value=e[4],time=d))
            elif e[1]=='prog':tr.append(mido.Message('program_change',channel=e[2],program=e[3],time=d))
            else:tr.append(mido.Message('pitchwheel',channel=e[2],pitch=e[3],time=d))
        with tempfile.TemporaryDirectory() as D:
            m.save(D+'/a.mid');subprocess.run(['fluidsynth','-ni','-q','-g',str(gain),'-r',str(SR),'-o','synth.reverb.room-size=0.5','-o','synth.reverb.level=0.6','-F',D+'/a.wav',SF,D+'/a.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            a=wavfile.read(D+'/a.wav')[1].astype(np.float32)/32768
        L=int(SR*(tours*s.temps*60/s.bpm+queue));return np.pad(a,((0,max(0,L-len(a))),(0,0)))[:L]
def norme(a,crete=.89,rms=None):
    if rms:a=np.tanh(a*rms/(np.sqrt((a**2).mean())+1e-9)*1.15)/1.05
    p=np.abs(a).max()+1e-9;return a*min(1,crete/p) if rms else a*crete/p
def fondu(a,d=.4,e=.002):
    n=int(d*SR);a=a.copy();a[-n:]*=np.linspace(1,0,n)[:,None]**1.5;m=int(e*SR);a[:m]*=np.linspace(0,1,m)[:,None];return a
def filtre(x,f,t='low',o=2):return sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def bruit(d):return rng.standard_normal((int(d*SR),2)).astype(np.float32)
T=lambda d:np.arange(int(d*SR))/SR
def mix(*L):
    n=max(int(t*SR)+len(a) for t,a in L);o=np.zeros((n,2),np.float32)
    for t,a in L:i=int(t*SR);o[i:i+len(a)]+=a if a.ndim==2 else a[:,None]
    return o
def salle(a,d=1.1,k=.25):
    n=int(d*SR);r=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*6.5/d)[:,None];r=filtre(r,5200);r/=np.sqrt((r**2).sum(0))
    w=np.stack([fftconvolve(np.pad(a[:,i],(0,n)),r[:,i])[:len(a)+n] for i in(0,1)],1);return np.pad(a,((0,n),(0,0)))+w*k

def accord(r,q):r=h(r);return[r+x for x in {'M':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'s4':(0,5,7)}[q]]
def souffle(d=.6,f0=500,f1=5000):
    t=T(d);n=bruit(d);o=np.zeros_like(n)
    for k in range(8):
        f=f0*(f1/f0)**((k+.5)/8);o+=filtre(n,(f*.8,f*1.25),'band')*np.exp(-((t/d-(k+.5)/8)/.16)**2)[:,None]
    return o/np.abs(o).max()
S={};B={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
def boucle(f):B[f.__name__.rstrip('_')]=f;return f
def coupe(a,d,f=.05):
    a=a[:int(d*SR)].copy();n=int(f*SR);a[-n:]*=np.linspace(1,0,n)[:,None];return a
# Le motif du jeu (original), en la mineur : cinq notes qui montent et restent en suspens sur le si, comme une question.
# La bonne réponse le referme sur le do.
MOTIF=[(0,'E5',.45),(.5,'G5',.45),(1,'A5',.9),(2,'C6',.45),(2.5,'B5',1.3)]
@son
def generique():
    m=Morceau(126,8);br=m.voix(61,118,56,50);vb=m.voix(11,110,76,60);st=m.voix(48,100,64,60);ba=m.voix(33,112,64,10);ti=m.voix(47,116,64,40);gl=m.voix(9,98,64,70)
    for a,x,d in MOTIF[:4]+[(2.5,'B5',.45),(3,'A5',.45),(3.5,'B5',.45),(4,'C6',2.6)]:m.n(br,a,x,d,116);m.n(vb,a,h(x)+12,min(d,.9),98)
    for a,r,q,d in((0,'A2','m',2),(2,'F2','M',1),(3,'G2','M',1),(4,'C2','M',2.8)):m.n(st,a,accord(h(r)+24,q),d*.97,96);m.n(ba,a,r,d*.9,108)
    for i in range(4):
        m.b(i,KICK,100);m.b(i+.5,CH,60)
        if i%2:m.b(i,SNARE,90)
    [m.b(3.5+i*.125,SNARE,62+i*12) for i in range(4)]
    m.b(4,CRASH,120);m.b(4,KICK,118);m.n(ti,4,'C2',1.5,120);m.n(gl,4,['C6','E6','G6','C7'],2,98,.08);m.n(br,4,['E4','G4','C5'],2.6,110)
    return fondu(norme(m.rend(1,1.6,.5),.9,.16),1.3)
@son
def annonce():       # une nouvelle manche : trois accords qui montent, le dernier reste ouvert
    m=Morceau(132,4);br=m.voix(61,116,56,50);st=m.voix(48,104,64,60);vb=m.voix(11,104,76,60);ba=m.voix(33,110,64,10);ti=m.voix(47,112,64,40)
    for a,r,q,d in((0,'F2','M',.42),(.5,'G2','M',.42),(1,'A2','m',2.4)):m.n(br,a,accord(h(r)+24,q),d,114);m.n(st,a,accord(h(r)+36,q),d,98);m.n(ba,a,r,d,108)
    m.n(ti,1,'A1',1.2,112);m.b(1,CRASH,96);m.n(vb,1,['E5','A5','C6','E6'],1.6,96,.09)
    return fondu(norme(m.rend(1,1.0,.5),.84,.14),1.0)
@son
def bon():           # trouvé : le motif se referme sur le do, en majeur
    m=Morceau(138,4);br=m.voix(61,120,56,50);gl=m.voix(9,104,70,70);st=m.voix(48,104,64,60);ba=m.voix(33,112,64,10);ti=m.voix(47,116,64,40)
    for a,x in((0,'G5'),(.33,'A5'),(.66,'B5')):m.n(br,a,x,.3,112);m.n(gl,a,h(x)+12,.3,96)
    m.n(br,1,['E5','G5','C6'],2.2,122);m.n(st,1,['C4','E4','G4','C5'],2.3,104);m.n(ba,1,'C2',2.2,114);m.n(ti,1,'C2',1.2,118);m.b(1,CRASH,112);m.n(gl,1,['C6','E6','G6','C7'],1.5,100,.07)
    return fondu(norme(m.rend(1,1.2,.5),.9,.16),1.1)
@son
def perdu():         # personne n'a trouvé : le vibraphone redescend l'escalier
    m=Morceau(112,4);vb=m.voix(11,112,64,60);st=m.voix(48,92,64,70);ba=m.voix(32,108,64,20);ti=m.voix(47,104,64,40)
    for i,x in enumerate(('C6','A5','F5','D5')):m.n(vb,i*.4,x,.5,104-i*4);m.n(vb,i*.4,h(x)-12,.5,86)
    m.n(st,1.6,['D3','A3','D4','F4'],2,90);m.n(ba,1.6,'D2',1.8,104);m.n(ti,1.6,'D2',1,100);m.n(vb,1.6,['D4','F4','A4'],1.6,90,.05)
    return fondu(norme(m.rend(1,1.2,.5),.82,.13),1.2)
@son
def faux():          # mauvaise réponse : deux cuivres graves qui frottent, un coup de tom
    m=Morceau(120,2);tb=m.voix(57,124,54,30);tu=m.voix(58,124,74,30);ti=m.voix(47,112,64,30)
    m.n(tb,0,['E2','F2'],.24,120);m.n(tb,.5,['Eb2','E2'],1.1,124);m.n(tu,0,'E1',.24,118);m.n(tu,.5,'Eb1',1.1,122);m.b(0,TOMB,108);m.b(.5,TOMB,116);m.b(.5,KICK,112);m.n(ti,.5,'E1',.8,108)
    for i in range(10):m.bend(tb,.9+i*.06,-i/10*.5);m.bend(tu,.9+i*.06,-i/10*.5)
    return fondu(norme(m.rend(1,.4,.6),.86,.16),.4)
@son
def victoire():      # le vainqueur : le motif en do majeur, en fanfare, et l'accord final
    m=Morceau(132,12);br=m.voix(61,122,56,50);tp=m.voix(56,114,74,50);st=m.voix(48,104,64,60);ba=m.voix(33,112,64,10);ti=m.voix(47,118,64,40);gl=m.voix(9,100,64,70)
    TH=[(0,'E5',.45),(.5,'G5',.45),(1,'C6',.9),(2,'D6',.45),(2.5,'E6',1.3),(4,'F6',.45),(4.5,'E6',.45),(5,'D6',.9),(6,'G5',.45),(6.5,'B5',.45),(7,'D6',.9),(8,'C6',3.6)]
    for a,x,d in TH:m.n(br,a,x,d,118);m.n(tp,a,x,d,110);m.n(gl,a,h(x)+12,.4,88)
    for a,r,q,d in((0,'C2','M',2),(2,'A1','m',2),(4,'F2','M',2),(6,'G2','M',2),(8,'C2','M',3.8)):
        m.n(st,a,accord(h(r)+24,q),d*.97,94)
        for i in range(int(d*2) if a<8 else 1):m.n(ba,a+i*.5,h(r)+12*(i%2),.4 if a<8 else 3.6,106)
    for i in range(8):
        m.b(i,KICK,104);m.b(i+.5,OH,58)
        if i%2:m.b(i,SNARE,96);m.b(i,CLAP,74)
    [m.b(7.5+i*.125,SNARE,64+i*12) for i in range(4)]
    m.b(8,CRASH,124);m.b(8,KICK,120);m.n(ti,8,'C2',2,122);m.b(0,CRASH,108);m.n(br,8,['E4','G4','C5','E5'],3.6,114);m.n(gl,8,['C6','E6','G6','C7'],2.5,100,.1)
    return fondu(norme(m.rend(1,1.6,.5),.9,.16),1.5)
@son
def tension():       # quelqu'un a la main : neuf secondes, le cœur qui bat de plus en plus vite sous un trémolo de cordes
    m=Morceau(120,20);tr=m.voix(44,90,64,70);vc=m.voix(42,100,54,60);ti=m.voix(47,110,64,40);pz=m.voix(45,100,74,50)
    m.n(tr,0,['A3','E4'],12,84);m.n(tr,8,['A3','E4','A4'],6,90);m.n(tr,12,['Bb3','E4','Bb4'],4,96);m.n(tr,16,['B3','F4','B4'],4,104);m.n(vc,0,'A1',19.5,92)
    for i in range(40):m.cc(tr,i*.5,11,50+i*1.9);m.cc(vc,i*.5,11,60+i*1.6)
    t=0;pas=2.0
    while t<19.6:
        m.b(t,KICK,92+int(t*1.4));m.b(t+min(.3,pas*.3),KICK,70+int(t*1.4));m.n(ti,t,'A1',.4,70+int(t*2));t+=pas;pas=max(.5,pas*.86)
    for i in range(20):m.b(i,BOISH if i%2 else BOISB,70+i*2);m.n(pz,i,'E5' if i<12 else 'F5' if i<16 else 'F#5',.2,64+i*2)
    return coupe(fondu(norme(m.rend(1,.6,.5),.86,.13),.5),10.2)
@son
def roulement():     # la réponse est donnée : roulement de caisse claire qui enfle
    m=Morceau(120,6)
    for i in range(72):m.b(i/12,SNARE,int(38+i*.95))
    for i in range(6):m.b(i,TOMB,50+i*8)
    return coupe(fondu(norme(m.rend(1,.3,.5),.8,.14),.25),3.1)
@son
def entree():        # un joueur entre
    m=Morceau(150,1);vb=m.voix(11,112,64,50);m.n(vb,0,'E5',.2,100);m.n(vb,.25,'A5',.5,108)
    return fondu(norme(m.rend(1,.5,.5),.7),.4)
@son
def tic():
    m=Morceau(120,1);m.b(0,BOISH,112);return coupe(norme(m.rend(1,.2,.6),.62),.16,.06)
@son
def pose():          # une réponse posée
    m=Morceau(120,1);m.b(0,STICK,118);m.b(0,TOMB,84);m.b(.12,BOISB,96);return coupe(norme(m.rend(1,.4,.6),.78),.4,.12)
@son
def jeton():         # un pari
    m=Morceau(160,1);gl=m.voix(9,110,64,40);m.n(gl,0,'E6',.12,100);m.n(gl,.2,'A6',.3,108);m.b(0,SHAK,80);return coupe(norme(m.rend(1,.5,.5),.66),.55,.2)
@son
def joker():         # le moitié-moitié : la harpe qui monte, deux réponses qui restent
    m=Morceau(120,3);hp=m.voix(46,116,64,60);gl=m.voix(9,104,64,70)
    G=['A3','C4','D4','E4','G4','A4','C5','D5','E5','G5','A5','C6','D6','E6']
    for i,x in enumerate(G):m.n(hp,i*.06,x,.5,84+i*2)
    m.n(gl,.95,['A5','E6'],.9,104,.12);m.b(.95,CRASH,60)
    return fondu(norme(m.rend(1,.8,.5),.8),.7)
@son
def case():          # une case qui se retourne : un souffle court et un claquement de carton
    t=T(.2);s=filtre(bruit(.2),(900,5200),'band')*(np.exp(-((t-.07)/.035)**2))[:,None]*.5
    c=filtre(bruit(.05),(1400,3800),'band')*np.exp(-T(.05)*110)[:,None];b=np.sin(2*np.pi*150*T(.07))*np.exp(-T(.07)*60)
    return norme(mix((0,s),(.105,c*1.1),(.105,b*.6)),.6)
@son
def pixel():         # les carrés qui s'affinent : deux notes de vieil ordinateur
    def car(f,d):
        t=T(d);a=np.sign(np.sin(2*np.pi*f*t))*.5+np.sin(2*np.pi*f*t)*.5;return filtre(a*np.minimum(1,np.minimum(t,d-t)*300),4200)
    return norme(mix((0,car(660,.075)),(.085,car(990,.075)),(.17,car(1320,.13)*np.exp(-T(.13)*14))),.5)
@son
def glisse():        # une pièce du puzzle qui glisse et se cale
    t=T(.2);s=filtre(bruit(.2),(500,2600),'band')*(np.minimum(1,t*30)*np.exp(-t*9))[:,None]*.5
    k=np.sin(2*np.pi*210*T(.06))*np.exp(-T(.06)*70);c=filtre(bruit(.03),(1800,5000),'band')*np.exp(-T(.03)*160)[:,None]
    return norme(mix((0,s),(.17,k*.9),(.17,c*.7)),.55)
@boucle
def salle():         # l'accueil : un salon feutré, piano électrique, contrebasse et balais, le motif au vibraphone
    m=Morceau(100,32,.05);ep=m.voix(4,96,50,50,30);ba=m.voix(32,108,64,10);vb=m.voix(11,92,80,60);pad=m.voix(89,62,64,70)
    G=[('A1','m7'),('A1','m7'),('D2','m7'),('D2','m7'),('F2','M'),('G2','M'),('A1','m7'),('E2','7')]
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+36,q);m.n(pad,t0,A[:3],3.95,60)
        for x in(.5,1.5,2.75,3.5):m.n(ep,t0+x,A,.32,72)
        m.n(ba,t0,r,.9,102);m.n(ba,t0+1.5,h(r)+7,.4,88);m.n(ba,t0+2,h(r)+12,.9,96);m.n(ba,t0+3.5,h(r)+(10 if q!='M' else 7),.4,86)
        for i in range(8):m.b(t0+i*.5,CH,46 if i%2 else 58)
        m.b(t0,KICK,88);m.b(t0+2.5,KICK,76);m.b(t0+1,STICK,74);m.b(t0+3,STICK,78)
    for t0 in(0,16):
        for a,x,d in MOTIF:m.n(vb,t0+a,x,d,88)
    for a,x,d in((8,'A5',.9),(9,'F5',.45),(9.5,'D5',1.4),(12,'F5',.45),(12.5,'A5',.45),(13,'D6',1.8),(24,'C6',.45),(24.5,'A5',.45),(25,'E5',1.8),(28,'G#5',.45),(28.5,'B5',.45),(29,'E6',1.8)):m.n(vb,a,x,d,84)
    return m
@boucle
def suspense():      # la photo se dévoile : pizzicati serrés, tic-tac de bois, la basse qui marche
    m=Morceau(96,32);pz=m.voix(45,108,44,50);ba=m.voix(32,106,64,10);mr=m.voix(12,96,84,50);pad=m.voix(48,66,64,70);ce=m.voix(8,90,64,60)
    G=[('A1','m'),('A1','m'),('F1','M'),('F1','M'),('D2','m'),('D2','m'),('E2','M'),('E2','M')]
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+36,q);m.n(pad,t0,[A[0]-12,A[2]-12,A[1]],3.95,62)
        for i in range(8):m.n(pz,t0+i*.5,A[(0,2,1,2,0,2,1,2)[i]]+(12 if i==4 else 0),.2,78+(10 if i%4==0 else 0))
        m.n(ba,t0,r,1.8,100);m.n(ba,t0+2,h(r)+7,1.3,90);m.n(ba,t0+3.5,h(r)+(3 if q=='m' else 4),.4,84)
        for i in range(4):m.b(t0+i,BOISB,74);m.b(t0+i+.5,BOISH,58)
        for i in range(16):m.b(t0+i*.25,SHAK,30 if i%2 else 40)
        if k%2:
            for i,x in enumerate((1,1.75,2.5)):m.n(mr,t0+x,A[(i+k)%3]+24,.3,80)
    for a,x,d in MOTIF:m.n(ce,24+a,h(x)-1 if x=='G5' else x,d,84)   # sur mi majeur : sol dièse
    return m
@boucle
def sprint():        # la finale : cordes en croches, grosse caisse sur tous les temps, les cuivres relancent
    m=Morceau(152,32);st=m.voix(48,108,64,50);ba=m.voix(38,110,64,10);br=m.voix(61,112,56,50);ti=m.voix(47,112,64,40);pz=m.voix(45,100,80,50)
    G=[('A1','m'),('A1','m'),('F1','M'),('G1','M'),('A1','m'),('A1','m'),('F1','M'),('E1','M')]
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+36,q)
        for i in range(8):
            m.n(st,t0+i*.5,[A[0],A[2]] if i%2==0 else [A[1],A[2]],.2,92+(10 if i%4==0 else 0));m.n(ba,t0+i*.5,h(r)+12*(i%2),.22,104 if i%2==0 else 90);m.n(pz,t0+i*.5+.25,A[i%3]+12,.12,62)
        for i in range(4):
            m.b(t0+i,KICK,106);m.b(t0+i+.5,OH if i==3 else CH,62)
            if i%2:m.b(t0+i,SNARE,98)
        m.n(ti,t0,r,.6,108)
        if k%4==3:
            m.n(br,t0,A,.4,112);m.n(br,t0+1.5,A,.4,112);m.n(br,t0+2.5,[x+(1 if q=='M' and k==7 else 0)*0 for x in A],1.3,116);[m.b(t0+3+i*.25,SNARE,70+i*12) for i in range(4)]
        elif k%4==1:m.n(br,t0+2,[A[0]+12,A[2]+12],.4,104);m.n(br,t0+3,[A[1]+12,A[2]+12],.8,108)
    m.b(0,CRASH,104);m.b(16,CRASH,100)
    return m
@boucle
def classement():    # le classement : basse qui rebondit, piano électrique à contretemps, le motif résolu aux cuivres
    m=Morceau(120,32);ep=m.voix(4,98,48,40,20);ba=m.voix(33,110,64,10);br=m.voix(61,104,58,50);gl=m.voix(9,88,84,60);gt=m.voix(27,84,82,30)
    G=[('C2','M'),('A1','m'),('F1','M'),('G1','M'),('C2','M'),('A1','m'),('D2','m'),('G1','M')]
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+36,q)
        for x in(.5,1.5,2.5,3.5):m.n(ep,t0+x,A,.28,80);m.n(gt,t0+x-.25,[A[1]+12,A[2]+12],.1,56)
        for i,x in enumerate((0,.75,1.5,2,2.75,3.5)):m.n(ba,t0+x,h(r)+(0,12,0,7,12,10 if q=='m' else 9)[i],.3,104 if i in(0,3) else 88)
        for i in range(4):
            m.b(t0+i,KICK,100);m.b(t0+i+.5,CH,60);m.b(t0+i+.75,SHAK,40)
            if i%2:m.b(t0+i,SNARE,92);m.b(t0+i,CLAP,70)
    for t0 in(0,16):
        for a,x,d in((0,'E5',.45),(.5,'G5',.45),(1,'C6',.9),(2,'D6',.45),(2.5,'E6',1.2),(8,'F5',.45),(8.5,'A5',.45),(9,'C6',.9),(10,'B5',.45),(10.5,'D6',1.2)):m.n(br,t0+a,x,d,100);m.n(gl,t0+a,h(x)+12,.3,80)
    return m
@boucle
def fin():           # le palmarès : la fête retombe, piano électrique et vibraphone, tambourin
    m=Morceau(112,32,.04);ep=m.voix(4,98,50,50,30);ba=m.voix(33,106,64,10);vb=m.voix(11,96,78,60);pad=m.voix(48,64,64,70)
    G=[('F1','M'),('G1','M'),('E1','m'),('A1','m'),('F1','M'),('G1','M'),('C2','M'),('C2','M')]
    MEL=[(0,'A5',.9),(1,'C6',.45),(1.5,'A5',.45),(2,'F5',1.8),(4,'B5',.9),(5,'D6',.45),(5.5,'B5',.45),(6,'G5',1.8),(8,'G5',.9),(9,'B5',.45),(9.5,'E6',.45),(10,'D6',.9),(11,'B5',.9),(12,'C6',.9),(13,'A5',.45),(13.5,'E5',.45),(14,'A5',1.8),
         (16,'A5',.9),(17,'C6',.45),(17.5,'F6',.45),(18,'E6',1.8),(20,'D6',.9),(21,'B5',.45),(21.5,'G5',.45),(22,'D6',1.8),(24,'E6',.45),(24.5,'D6',.45),(25,'C6',.9),(26,'G5',.45),(26.5,'A5',.45),(27,'C6',.9),(28,'C6',2.6)]
    for a,x,d in MEL:m.n(vb,a,x,d,90)
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+36,q);m.n(pad,t0,A,3.95,60)
        for x in(0,1.5,2.5):m.n(ep,t0+x,A,.6 if x==0 else .3,74)
        m.n(ba,t0,r,1.3,102);m.n(ba,t0+1.5,h(r)+7,.4,86);m.n(ba,t0+2,h(r)+12,.9,94);m.n(ba,t0+3,h(r)+7,.8,88)
        for i in range(4):
            m.b(t0+i,KICK if i%2==0 else STICK,82);m.b(t0+i+.5,TAMB,56);m.b(t0+i,CH,44)
    return m
if __name__=='__main__':
    D=sys.argv[1];V=sys.argv[2:];os.makedirs(D,exist_ok=True)
    def ecrit(nom,a):
        a=np.clip(a,-1,1);w=D+'/'+nom+'.wav';wavfile.write(w,SR,(a*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-codec:a','libmp3lame','-q:a','4',D+'/'+nom+'.mp3'],check=True);os.remove(w)
        print(nom,round(len(a)/SR,3),'s',os.path.getsize(D+'/'+nom+'.mp3')//1024,'ko',flush=True)
    for nom,f in S.items():
        if not V or nom in V:ecrit(nom,f())
    for nom,f in B.items():
        if V and nom not in V:continue
        m=f();n=round(m.temps*60/m.bpm*SR);a=m.rend(3,1);a=norme(a,.86,.12);M=int(.12*SR);F=int(.04*SR)
        # la fin du tour glisse vers ce qui précède son début : la reprise est exactement continue
        a=a[n-M:2*n+M].copy();w=np.linspace(0,1,F)[:,None];a[M+n-F:M+n]=a[M+n-F:M+n]*(1-w)+a[M-F:M]*w;a[M+n:]=a[M:2*M]
        ecrit('b_'+nom,a);print('   boucle',nom,n/SR)
