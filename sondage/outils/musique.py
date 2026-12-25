"""Le sondage en or massif : toute la musique et tous les sons, composés ici (partitions MIDI écrites en Python, jouées par
   FluidSynth avec la banque FluidR3 GM, licence MIT) ; applaudissements, lingots et pièces calculés avec numpy.
   Les boucles sont rendues trois fois de suite et on garde le tour du milieu : la reprise s'entend comme une continuité.
   python musique.py dossier_de_sortie [noms…]"""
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
KICK,SNARE,CLAP,CH,OH,CRASH,RIDE,TOMB,TOMM,TOMH,TAMB,COW,STICK,SHAK=36,38,39,42,46,49,51,43,47,50,54,56,37,70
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

# ---------- petites briques d'arrangement ----------
def accord(r,q):r=h(r);return[r+x for x in {'M':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'9':(0,4,7,10,14),'m9':(0,3,7,10,14),'s4':(0,5,7),'d':(0,3,6),'6':(0,4,7,9)}[q]]
RIDE,BRUSH,WOODH,WOODL=51,44,76,77
def lead(m,c,t,L,v=108,tr=0):
    for a,x,d in L:m.n(c,t+a,h(x)+tr,d,v)
def marche(m,c,t,L,v=98):          # la contrebasse qui marche : une note par temps
    for i,x in enumerate(L):m.n(c,t+i,x,.85,v if i%2==0 else v-8)
def swing(m,t,mes,v=70,caisse=True):  # la batterie de cabaret : cymbale ride ternaire, charleston au pied sur 2 et 4
    for j in range(mes*4):
        m.b(t+j,RIDE,v if j%2 else v-10)
        if j%2:m.b(t+j+.66,RIDE,v-22);m.b(t+j,BRUSH,62)
        if caisse and j%4==3:m.b(t+j+.66,SNARE,46)
def applau(d,force=1.0):
    n=int(d*SR);o=np.zeros((n,2),np.float32);MAINS=[]
    for i in range(40):
        u=T(.032);f=rng.uniform(750,2100);x=rng.standard_normal(len(u))*np.exp(-u*rng.uniform(130,300));x=sosfilt(butter(2,(f*.62,f*1.5),'band',fs=SR,output='sos'),x);MAINS.append((x/np.abs(x).max()).astype(np.float32))
    for p in range(110):
        r=rng.uniform(3.2,5.6);k=rng.random();v=rng.uniform(.25,1)**1.5;t=rng.random()/r+rng.uniform(0,.35);m=MAINS[rng.integers(40)]
        while t<d-.05:
            j=int(t*SR);q=min(len(m),n-j);g=v*rng.uniform(.7,1);o[j:j+q,0]+=m[:q]*g*(1-k);o[j:j+q,1]+=m[:q]*g*k;t+=1/r*rng.uniform(.88,1.12)
    t=T(d);env=np.minimum(1,t*5)*np.minimum(1,np.maximum(0,(d-t))/(d*.55))**1.4;a=salle(o,.9,.5)[:n]*env[:,None];return a/(np.abs(a).max()+1e-9)*.5*force

S={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
# Le thème de l'émission (original), en sol majeur : un appel de trompette qui grimpe par bonds et retombe sur la tonique
THEME=[(0,'D5',.4),(.5,'E5',.4),(1,'G5',.9),(2,'B5',.9),(3,'A5',.4),(3.5,'G5',.4),(4,'E5',.9),(5,'G5',.4),(5.5,'A5',.4),(6,'B5',1.5),(8,'D6',.4),(8.5,'B5',.4),(9,'G5',.9),(10,'A5',.9),(11,'F#5',.9)]
@son
def generique():
    m=Morceau(172,16,.14);tp=m.voix(56,120,54,45);cu=m.voix(61,112,70,45);sx=m.voix(66,96,40,40);ba=m.voix(32,118,64,15);pn=m.voix(0,84,64,40)
    lead(m,tp,0,THEME,114);lead(m,sx,0,[(a,x,d) for a,x,d in THEME if a<8],84,-12)
    for t,r,q in((0,'G3','6'),(4,'E3','7'),(8,'A3','m7'),(10,'D3','7')):
        A=accord(r,q);m.n(cu,t+.5,[x+12 for x in A],.2,96);m.n(cu,t+2.5 if t<8 else t+1.5,[x+12 for x in A],.2,100);m.n(pn,t,[x+12 for x in A],.5,70)
    marche(m,ba,0,['G2','B2','D3','E3','E2','G#2','B2','D3','A2','C3','D3','F#2']);swing(m,0,3,74)
    for a in(12,13.5):m.n(cu,a,['B4','D5','G5'],.25,118);m.n(tp,a,'G5',.25,118);m.b(a,KICK,110);m.b(a,SNARE,96);m.n(ba,a,'G2',.3,112)
    m.n(cu,14,['D5','G5','B5','D6'],1.8,122);m.n(tp,14,'G6',1.8,122);m.n(ba,14,'G1',1.8,118);m.b(14,CRASH,112);m.b(14,KICK,118);[m.b(14+i*.08,SNARE,60+i*5) for i in range(6)]
    return fondu(norme(m.rend(1,1.4),.9,.16),.8)
@son
def annonce():
    m=Morceau(150,4);cu=m.voix(61,116,64,45);tb=m.voix(57,104,50,40);g=m.voix(9,96,76,60)
    for t,x,d in((0,['D4','G4','B4'],.3),(.5,['D4','G4','B4'],.3),(1,['E4','A4','C#5'],.3),(1.5,['F#4','B4','D5'],1.6)):m.n(cu,t,x,d,112);m.n(tb,t,h(x[0])-12,d,100)
    [m.n(g,1.5+i*.12,x,.5,88) for i,x in enumerate(('B5','D6','F#6','B6'))];m.b(1.5,CRASH,84);return fondu(norme(m.rend(1,.9),.86,.14),.7)
@son
def roulement():
    m=Morceau(100,3.9);[m.b(i*.0555,SNARE,int(30+i*1.25)) for i in range(64)];ti=m.voix(47,118,64,40);[m.n(ti,i*.111,'G2',.12,40+i*2) for i in range(32)];st=m.voix(44,104,64,60);m.n(st,0,['G3','Db4','G4'],3.6,92);return fondu(norme(m.rend(1,.05),.85),.12)
def lingot_(f=1.0,d=1.6):          # un lingot qu'on heurte : une barre de métal lourde, quelques partiels inharmoniques
    t=T(d);F=[(523*f,1,1.2),(1410*f,.7,.9),(2710*f,.5,.6),(4380*f,.3,.35),(6200*f,.2,.2)];a=sum(v*np.sin(2*np.pi*q*t+rng.uniform(0,6))*np.exp(-t/dd*3) for q,v,dd in F);n=filtre(bruit(d),(1800,7000),'band')[:,0]*np.exp(-t*60)*.6;return np.stack([a+n,a+n],1)
@son
def bon():
    m=Morceau(150,4);cu=m.voix(61,118,60,45);g=m.voix(9,104,74,60);cl=m.voix(14,110,50,60);ba=m.voix(32,112,64,10);m.b(0,CRASH,100);m.b(0,KICK,112)
    for t,x in((0,['B3','D4','G4']),(.5,['D4','G4','B4']),(1,['G4','B4','D5','G5'])):m.n(cu,t,x,.28 if t<1 else 1.5,116);m.n(ba,t,'G2',.3 if t<1 else 1.4,108)
    m.n(cl,0,'G4',1.5,108);[m.n(g,1+i*.11,x,.5,94) for i,x in enumerate(('G5','B5','D6','G6','B6','D7'))]
    a=m.rend(1,1.1);b=lingot_(1.0);return fondu(norme(mix((0,a),(.02,b*.5),(.35,applau(2.3,.55))),.9,.16),.8)
@son
def toc():           # du plomb : un choc sourd, puis le trombone bouché qui glisse
    m=Morceau(112,4);tb=m.voix(57,124,56,40);mt=m.voix(59,108,72,40)
    for i,x in enumerate(('E3','Eb3')):m.n(tb,.25+i*.55,x,.48,112);m.n(mt,.25+i*.55,h(x)+12,.48,92)
    m.n(tb,1.35,'D3',1.5,118);m.n(mt,1.35,'D4',1.5,96)
    for i in range(24):
        w=np.sin(i*.9)*.1-max(0,i-8)/16*.9;m.bend(tb,1.45+i*.055,w);m.bend(mt,1.45+i*.055,w)
    t=T(.5);p=(np.sin(2*np.pi*(95*t-60*t*t))*np.exp(-t*11)+.5*np.sin(2*np.pi*236*t)*np.exp(-t*30))[:,None]*np.ones((1,2))+filtre(bruit(.5),600)*np.exp(-t*40)[:,None]*.5
    return fondu(norme(mix((0,p*1.3),(0,m.rend(1,.4))),.88,.15),.5)
@son
def piege():
    t=T(2.6);b=bruit(2.6);a=filtre(b,(40,220),'band')*np.exp(-t*2.2)[:,None]*2.2+filtre(b,(300,3200),'band')*np.exp(-t*7)[:,None]*.9;s=np.sin(2*np.pi*(70*t-12*t*t))*np.exp(-t*2.5);a=np.tanh((a+s[:,None]*1.2)*1.6)
    m=Morceau(100,4);cu=m.voix(61,120,64,50);ti=m.voix(47,120,64,40);m.n(cu,.05,['Eb3','E3','Bb3','B3'],2.2,118);[m.n(ti,.1+i*.16,h('G2')-i,.2,112-i*6) for i in range(8)]
    return fondu(norme(mix((0,a),(0,m.rend(1,.3)*.8)),.9,.17),.6)
@son
def clac():          # un lingot qui se retourne : un claquement, puis le métal qui sonne
    t=T(.1);c=(filtre(bruit(.1),(900,5000),'band')*np.exp(-t*90)[:,None]);return fondu(norme(mix((0,c*1.2),(.03,lingot_(1.12,.9)*.7)),.8),.3)
@son
def pose():          # un lingot qui tombe à sa place
    t=T(.35);a=np.sin(2*np.pi*(130*t-90*t*t))*np.exp(-t*16);return fondu(norme(mix((0,np.stack([a,a],1)),(0,lingot_(.82,.6)*.45)),.75),.2)
@son
def piece():         # une réponse arrive : une pièce d'or
    t=T(.55);a=np.sin(2*np.pi*2637*t)*np.exp(-t*9)+.6*np.sin(2*np.pi*3951*t)*np.exp(-t*12)+.3*np.sin(2*np.pi*5274*t)*np.exp(-t*20);a*=np.minimum(1,t*900);return norme(np.stack([a,a],1),.55)
@son
def tic():t=T(.06);a=np.sin(2*np.pi*1450*t)*np.exp(-t*110)+.4*np.sin(2*np.pi*2900*t)*np.exp(-t*160);return norme(np.stack([a,a],1),.6)
@son
def entree():
    m=Morceau(160,2);v=m.voix(11,112,64,50);m.n(v,0,'G5',.3,100);m.n(v,.33,'D6',.7,104);return fondu(norme(m.rend(1,.7),.7),.5)
@son
def tour():          # « à toi » : trois notes de trompette bouchée
    m=Morceau(160,2);v=m.voix(59,116,64,40);[m.n(v,i*.33,x,.3 if i<2 else .7,108) for i,x in enumerate(('D5','G5','B5'))];return fondu(norme(m.rend(1,.5),.7),.4)
@son
def gong():
    t=T(3.4);F=[(62,1,3),(97,.8,2.4),(131,.9,2),(174,.7,1.8),(229,.6,1.5),(311,.5,1.2),(402,.36,1),(547,.3,.7),(731,.22,.5),(983,.16,.4)]
    a=sum(v*np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t/d)*(1-.5*np.exp(-t*9)*(f>200)) for f,v,d in F);n=filtre(bruit(3.4),2600)*(np.exp(-t*4)*np.minimum(1,t*30))[:,None]*.35;return fondu(norme(np.stack([a,a],1)*.4+n,.88),.8)
@son
def victoire():
    m=Morceau(160,24,.14);tp=m.voix(56,122,54,45);cu=m.voix(61,114,70,45);ba=m.voix(32,118,64,15);g=m.voix(9,96,76,60)
    lead(m,tp,0,THEME,116);lead(m,cu,0,THEME,96,-12);marche(m,ba,0,['G2','B2','D3','E3','E2','G#2','B2','D3','A2','C3','D3','F#2']);swing(m,0,3,78)
    for a,x in((12,['B4','D5','G5']),(13,['C5','E5','A5']),(14,['D5','F#5','B5'])):m.n(cu,a,x,.8,116);m.n(tp,a,x[2],.8,116);m.n(ba,a,h(x[0])-24,.8,112);m.b(a,KICK,108);m.b(a,CRASH if a==12 else SNARE,96)
    m.n(cu,15,['D5','G5','B5','D6'],4,124);m.n(tp,15,'G6',4,124);m.n(ba,15,'G1',4,120);m.b(15,CRASH,118);m.b(15,KICK,120);[m.n(g,15+i*.14,x,.6,92) for i,x in enumerate(('G5','B5','D6','G6','B6','D7','G7'))]
    return fondu(norme(mix((0,m.rend(1,1.5)),(1.5,applau(8.5,.9))),.9,.16),1.5)

B={}
def boucle(f):B[f.__name__]=f;return f
@boucle
def attente():      # le salon : swing de cabaret, contrebasse qui marche, vibraphone, trompette bouchée
    m=Morceau(116,32,.16);ba=m.voix(32,116,64,12);vb=m.voix(11,84,44,55);gt=m.voix(26,70,88,30);mt=m.voix(59,82,60,45);pn=m.voix(0,62,70,40)
    G=[('G2','M7',['G2','B2','D3','F#3']),('E2','m7',['E2','G2','B2','D3']),('A2','m7',['A2','C3','E3','G3']),('D2','7',['D3','C3','A2','F#2']),('G2','M7',['G2','A2','B2','D3']),('E2','7',['E2','G#2','B2','D3']),('A2','m7',['A2','C3','D3','F#3']),('G2','6',['G2','D3','B2','D2'])]
    for i,(r,q,W) in enumerate(G):
        t=i*4;marche(m,ba,t,W,100);A=[x+24 for x in accord(r,q)]
        for a in(.66,2.66):m.n(gt,t+a,A[:4],.18,66)
        m.n(pn,t+1,A,.3,56);m.n(vb,t,[A[1],A[2]+0],1.6,62)
    swing(m,0,8,62)
    lead(m,mt,0,[(1,'D5',.4),(1.66,'E5',.3),(2,'G5',1.2),(5,'B5',.4),(5.66,'A5',.3),(6,'G5',1.2),(9,'E5',.4),(9.66,'G5',.3),(10,'A5',.8),(11,'C6',.6),(12,'B5',.4),(12.66,'A5',.3),(13,'F#5',1.4)],84)
    lead(m,vb,16,[(1,'G5',.4),(1.66,'B5',.3),(2,'D6',1.2),(4.66,'D6',.3),(5,'B5',.4),(5.66,'G#5',.3),(6,'E5',1.2),(9,'C6',.4),(9.66,'A5',.3),(10,'G5',.5),(11,'F#5',.5),(12,'G5',.4),(13,'B5',.4),(14,'G5',1.2)],92)
    return m
@boucle
def sondage():      # on réfléchit : cordes pincées, tic-tac de bois, contrebasse
    m=Morceau(100,16);pz=m.voix(45,104,40,45);ba=m.voix(32,108,64,12);vb=m.voix(11,76,84,60);st=m.voix(48,52,64,70)
    for i,(r,N) in enumerate((('D2',['D4','F4','A4','F4']),('Bb1',['D4','F4','Bb4','F4']),('G1',['D4','G4','Bb4','G4']),('A1',['C#4','E4','A4','E4']))):
        t=i*4;m.n(ba,t,r,1.4,100);m.n(ba,t+2.5,r,.4,84);m.n(ba,t+3,h(r)+7,.8,90)
        for j in range(8):m.n(pz,t+j*.5,N[j%4],.2,78 if j%2==0 else 62)
        for j in range(4):m.b(t+j,WOODH,62);m.b(t+j+.5,WOODL,48)
        m.n(st,t,[h(N[0])-12,h(N[2])-12],3.8,54)
    lead(m,vb,0,[(1.5,'A5',.4),(2,'F5',1),(5.5,'Bb5',.4),(6,'F5',1),(9.5,'G5',.4),(10,'D5',1),(13,'E5',.4),(13.5,'G5',.4),(14,'A5',1.2)],74);return m
@boucle
def jeu():           # le tableau : pas de loup, claquements de doigts, trompette bouchée
    m=Morceau(108,32,.15);ba=m.voix(32,118,64,12);mt=m.voix(59,86,70,45);vb=m.voix(11,76,40,55);pn=m.voix(0,60,60,40)
    for k in range(8):
        t=k*4;R=('D2','D2','G2','G2','D2','D2','A2','A2')[k];r=h(R)
        for a,x,d in((0,0,.8),(1,0,.3),(1.66,3,.3),(2,5,.8),(3,7,.4),(3.66,10,.3)):m.n(ba,t+a,r+x,d,102)
        for j in(1,3):m.b(t+j,CLAP,58);m.b(t+j,BRUSH,60)
        for j in range(4):m.b(t+j,RIDE,54);m.b(t+j+.66,RIDE,34)
        if k%2:m.n(pn,t+2.66,[r+27,r+31,r+34],.2,60);m.n(pn,t+3.66,[r+27,r+31,r+34],.2,56)
    lead(m,mt,0,[(2.66,'A4',.3),(3,'D5',.3),(3.66,'F5',1),(10.66,'D5',.3),(11,'G5',.3),(11.66,'Bb5',1),(18.66,'A5',.3),(19,'F5',.3),(19.66,'D5',1),(26.66,'E5',.3),(27,'G5',.3),(27.66,'A5',.6),(29,'C#5',.3),(29.66,'E5',.8)],86)
    lead(m,vb,0,[(6,'F5',.3),(6.66,'D5',.6),(14,'Bb5',.3),(14.66,'G5',.6),(22,'D6',.3),(22.66,'A5',.6)],70);return m
@boucle
def finale():        # la minute d'or : tout s'accélère
    m=Morceau(150,32,.13);ba=m.voix(32,120,64,12);cu=m.voix(61,92,66,45);sx=m.voix(66,84,44,40);pn=m.voix(0,70,60,40)
    W=[['A2','C3','E3','G3'],['F2','A2','C3','E3'],['D3','F3','A3','C3'],['E3','G#2','B2','D3']]*2
    for i,w in enumerate(W):
        t=i*4;marche(m,ba,t,w,110);r=h(w[0]);A=[r+24,r+27 if i%4!=1 and i%4!=3 else r+28,r+31,r+34]
        m.n(cu,t+.66,A,.16,94);m.n(cu,t+2,A,.16,98);m.n(pn,t+3.66,A,.2,66)
        for j in range(4):
            m.b(t+j,RIDE,74);m.b(t+j+.66,RIDE,50)
            if j%2:m.b(t+j,SNARE,60);m.b(t+j,BRUSH,66)
        m.b(t,KICK,96);m.b(t+2.66,KICK,80)
    lead(m,sx,0,[(0,'E5',.3),(.66,'G5',.3),(1,'A5',.6),(2,'C6',.3),(2.66,'A5',.3),(3,'G5',.6),(4,'A5',.3),(4.66,'F5',.3),(5,'C5',1),(8,'F5',.3),(8.66,'A5',.3),(9,'D6',.6),(10,'C6',.3),(10.66,'A5',.3),(11,'F5',.6),(12,'E5',.3),(12.66,'G#5',.3),(13,'B5',1.4)],90)
    lead(m,sx,16,[(0,'A5',.3),(.66,'C6',.3),(1,'E6',.6),(2,'D6',.3),(2.66,'C6',.3),(3,'A5',.6),(4,'C6',.3),(4.66,'A5',.3),(5,'F5',1),(8,'D6',.3),(8.66,'C6',.3),(9,'A5',.6),(10,'F5',.3),(10.66,'D5',.3),(11,'F5',.6),(12,'E5',.6),(13,'G#5',.6),(14,'B5',.6),(15,'E6',.6)],92)
    return m
if __name__=='__main__':
    D=sys.argv[1];V=sys.argv[2:];os.makedirs(D,exist_ok=True);cale={}
    def ecrit(nom,a,k=96):
        with tempfile.TemporaryDirectory() as q:
            wavfile.write(q+'/a.wav',SR,(np.clip(a,-1,1)*32767).astype(np.int16));subprocess.run(['ffmpeg','-v','error','-y','-i',q+'/a.wav','-c:a','libmp3lame','-b:a',str(k)+'k',D+'/'+nom+'.mp3'],check=True)
        print(nom,round(len(a)/SR,3),'s',os.path.getsize(D+'/'+nom+'.mp3')//1024,'ko',flush=True)
    for nom,f in S.items():
        if not V or nom in V:ecrit(nom,f())
    for nom,f in B.items():
        if V and nom not in V:continue
        m=f();n=round(m.temps*60/m.bpm*SR);a=m.rend(3,1);a=norme(a,.86,.13);M=int(.12*SR);F=int(.04*SR)
        # la fin du tour glisse vers ce qui précède son début : la reprise est exactement continue
        a=a[n-M:2*n+M].copy();w=np.linspace(0,1,F)[:,None];a[M+n-F:M+n]=a[M+n-F:M+n]*(1-w)+a[M-F:M]*w;a[M+n:]=a[M:2*M]
        ecrit('b_'+nom,a);print('   boucle',nom,n/SR)
