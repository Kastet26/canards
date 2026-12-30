"""Le journal télévisé fou : le générique, les virgules et les ambiances, composés ici (partitions MIDI écrites en Python, jouées par
   FluidSynth avec la banque FluidR3 GM, licence MIT) ; top horaire, souffle et applaudissements calculés avec numpy.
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

def accord(r,q):r=h(r);return[r+x for x in {'M':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'s4':(0,5,7)}[q]]
def top(f=1000,d=.09,v=.5):
    t=T(d);a=np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t,d-t)*400)*v;return np.stack([a,a],1).astype(np.float32)
def souffle(d=.6,f0=500,f1=5000):
    t=T(d);n=bruit(d);o=np.zeros_like(n)
    for k in range(8):
        f=f0*(f1/f0)**((k+.5)/8);o+=filtre(n,(f*.8,f*1.25),'band')*np.exp(-((t/d-(k+.5)/8)/.16)**2)[:,None]
    return o/np.abs(o).max()
S={};B={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
def boucle(f):B[f.__name__.rstrip('_')]=f;return f
# Le thème de Télé Canapé (original), en ré mineur : trois notes qui montent, une réponse qui redescend, et la porte qui s'ouvre en majeur.
THEME=[(0,'D5',1.4),(1.5,'F5',.45),(2,'A5',1.9),(4,'G5',1.4),(5.5,'F5',.45),(6,'E5',.9),(7,'C#5',.9),(8,'D5',1.4),(9.5,'F5',.45),(10,'A5',.9),(11,'D6',.9),(12,'C6',1.4),(13.5,'Bb5',.45),(14,'A5',1.9)]
HARMO=[(0,'D2','m'),(4,'G2','m'),(6,'A2','M'),(8,'D2','m'),(10,'Bb1','M'),(12,'G2','m'),(14,'A2','M')]
def urgence(m,st,ba,ti,t0,n,v=92):
    """l'ostinato de cordes des journaux télévisés : croches serrées, timbale sur les temps forts"""
    for a,r,q in HARMO:
        if a>=n:break
        fin=min([x[0] for x in HARMO if x[0]>a]+[16,n]);A=accord(h(r)+24,q)
        for i in range(int((fin-a)*2)):
            t=t0+a+i*.5;m.n(st,t,[A[0],A[2]] if i%2==0 else [A[1],A[2]],.22,v+(10 if i%4==0 else 0));m.n(ba,t,r,.3,v+8 if i%2==0 else v-8)
        m.n(ti,t0+a,r,.6,112)
@son
def generique():
    m=Morceau(132,16);st=m.voix(48,104,64,60);ba=m.voix(43,112,64,30);ti=m.voix(47,118,64,40);br=m.voix(61,122,56,50);tp=m.voix(56,112,74,50);co=m.voix(60,100,60,60);gl=m.voix(14,96,64,70)
    urgence(m,st,ba,ti,0,16)
    for a,x,d in THEME:m.n(br,a,x,d,116);m.n(tp,a,x,d,108);m.n(co,a,h(x)-12,d,92)
    for i in range(16):
        m.b(i,KICK,96 if i%2==0 else 70);m.b(i+.5,CH,52)
        if i%4==2:m.b(i,SNARE,74)
    [m.b(15+i*.125,SNARE,54+i*9) for i in range(8)];[m.n(ti,15+i*.125,'A1',.1,60+i*7) for i in range(8)]
    x=m.rend(1,.2,.5)
    f=Morceau(132,4);st=f.voix(48,112,64,70);br=f.voix(61,124,56,50);tp=f.voix(56,116,74,50);ti=f.voix(47,124,64,40);gl=f.voix(14,104,64,70);ba=f.voix(43,118,64,30)
    f.b(0,CRASH,122);f.b(0,KICK,122);f.n(ti,0,'D2',1.5,124);f.n(ba,0,'D1',3.4,120);f.n(st,0,['D3','A3','D4','F#4','A4','D5'],3.6,108);f.n(br,0,['D4','F#4','A4','D5'],3.4,122);f.n(tp,0,['F#5','A5','D6'],3.4,114);f.n(gl,0,['D5','A5','D6'],2.5,100,.14)
    y=f.rend(1,2.6,.5);L=int(16*60/132*SR)
    b=mix((0,top()),(.32,top()),(.64,top()),(.96,top(1000,.42)),(1.55,x[:L]),(1.55+L/SR,y))
    return fondu(norme(b,.9,.16),1.6)
@son
def virgule():       # entre deux dépêches : un souffle, deux notes, une cloche
    m=Morceau(132,3);br=m.voix(61,120,58,50);gl=m.voix(14,104,70,70);ti=m.voix(47,116,64,40);st=m.voix(48,100,64,60)
    m.n(br,0,['A4','D5'],.3,114);m.n(br,.5,['D5','F#5','A5'],1.2,120);m.n(ti,.5,'D2',.8,118);m.n(st,.5,['D4','A4','D5'],1.3,96);m.n(gl,.5,['A5','D6'],1.2,96,.1);m.b(.5,CRASH,96)
    return fondu(norme(mix((0,souffle(.42)*.35),(.3,m.rend(1,.9,.5))),.82),.7)
@son
def rire():          # le fou rire : la trompette bouchée qui dégringole
    m=Morceau(116,5);tb=m.voix(57,124,56,40);mt=m.voix(59,116,72,40)
    for i,x in enumerate(('Bb3','A3','Ab3')):m.n(tb,i*.55,x,.46,114);m.n(mt,i*.55,h(x)+12,.46,100)
    m.n(tb,1.65,'G3',1.5,120);m.n(mt,1.65,'G4',1.5,104)
    for i in range(24):
        w=np.sin(i*.9)*.14-max(0,i-10)/14*.9;m.bend(tb,1.75+i*.055,w);m.bend(mt,1.75+i*.055,w)
    return fondu(norme(m.rend(1,.3),.85),.45)
@son
def fin():           # « rendez l'antenne » : la fin du thème et l'accord en majeur
    m=Morceau(132,4);st=m.voix(48,108,64,60);ba=m.voix(43,112,64,30);ti=m.voix(47,118,64,40);br=m.voix(61,122,56,50);tp=m.voix(56,112,74,50);gl=m.voix(14,100,64,70)
    for a,x,d in((0,'C6',1.4),(1.5,'Bb5',.45),(2,'A5',1.9)):m.n(br,a,x,d,116);m.n(tp,a,x,d,108)
    for i in range(8):m.n(st,i*.5,accord('G4' if i<4 else 'A4','m' if i<4 else 'M')[:2],.22,96);m.n(ba,i*.5,'G2' if i<4 else 'A2',.3,100)
    m.n(ti,0,'G2',.6,112);[m.n(ti,3+i*.125,'A1',.1,60+i*7) for i in range(8)]
    x=m.rend(1,.2,.5);L=int(4*60/132*SR)
    f=Morceau(132,4);st=f.voix(48,112,64,70);br=f.voix(61,124,56,50);tp=f.voix(56,116,74,50);ti=f.voix(47,124,64,40);gl=f.voix(14,104,64,70);ba=f.voix(43,118,64,30)
    f.b(0,CRASH,122);f.n(ti,0,'D2',1.5,124);f.n(ba,0,'D1',3,120);f.n(st,0,['D3','A3','D4','F#4','A4','D5'],3.2,108);f.n(br,0,['D4','F#4','A4','D5'],3,122);f.n(tp,0,['F#5','A5','D6'],3,114);f.n(gl,0,['D5','A5','D6'],2.5,100,.14)
    return fondu(norme(mix((0,x[:L]),(L/SR,f.rend(1,2.4,.5))),.9,.16),1.5)
@son
def podium():        # le classement final : le thème en ré majeur, en fête
    m=Morceau(138,12);st=m.voix(48,104,64,60);ba=m.voix(38,112,64,10);br=m.voix(61,122,56,50);tp=m.voix(56,114,74,50);gl=m.voix(14,100,64,70);ti=m.voix(47,118,64,40)
    TH=[(0,'D5',.9),(1,'F#5',.45),(1.5,'A5',.45),(2,'D6',1.9),(4,'B5',.9),(5,'A5',.45),(5.5,'G5',.45),(6,'A5',1.9),(8,'D6',3.6)]
    for a,x,d in TH:m.n(br,a,x,d,118);m.n(tp,a,x,d,110);m.n(gl,a,h(x)+12,.5,88)
    for a,r,q in((0,'D2','M'),(2,'B1','m'),(4,'G2','M'),(6,'A2','M'),(8,'D2','M')):
        for i in range(4 if a<8 else 2):m.n(ba,a+i*.5,h(r)+12*(i%2),.38,104)
        m.n(st,a,accord(h(r)+24,q),1.95 if a<8 else 3.6,92)
    for i in range(8):
        m.b(i,KICK,104);m.b(i+.5,OH,60)
        if i%2:m.b(i,SNARE,96);m.b(i,CLAP,76)
    m.b(8,CRASH,122);m.b(8,KICK,120);m.n(ti,8,'D2',2,122);m.b(0,CRASH,110)
    return fondu(norme(m.rend(1,1.5,.5),.9,.16),1.4)
@son
def applaudissements(d=5.0):
    n=int(d*SR);o=np.zeros((n,2),np.float32);MAINS=[]
    for i in range(46):
        u=T(.032);f=rng.uniform(750,2100);x=rng.standard_normal(len(u))*np.exp(-u*rng.uniform(130,300));x=sosfilt(butter(2,(f*.62,f*1.5),'band',fs=SR,output='sos'),x);MAINS.append((x/np.abs(x).max()).astype(np.float32))
    for p in range(70):
        r=rng.uniform(3.2,5.6);k=rng.random();v=rng.uniform(.25,1)**1.5;t=rng.random()/r+rng.uniform(0,.5);m=MAINS[rng.integers(46)];stop=d*rng.uniform(.55,.95)
        while t<stop:
            j=int(t*SR);q=min(len(m),n-j);g=v*rng.uniform(.7,1);o[j:j+q,0]+=m[:q]*g*(1-k);o[j:j+q,1]+=m[:q]*g*k;t+=1/r*rng.uniform(.88,1.12)
    a=salle(o,.9,.35);a/=np.sqrt((a**2).mean());return fondu(norme(np.tanh(a*.2),.8),1.2,.25)
# les jingles des grandes rubriques, trois secondes chacun
@son
def sport():         # fanfare de stade : cuivres, orgue de patinoire, mains qui claquent
    m=Morceau(138,6);br=m.voix(61,124,56,50);tp=m.voix(56,118,74,50);og=m.voix(17,96,64,50);ba=m.voix(38,112,64,10);ti=m.voix(47,116,64,40)
    for t,x,d in((0,'C5',.3),(.5,'C5',.3),(1,'F5',.9),(2,'C5',.4),(2.5,'F5',.4),(3,'A5',.9),(4,'G5',.4),(4.5,'A5',.4),(5,'C6',1.6)):m.n(br,t,x,d,120);m.n(tp,t,h(x)+(12 if t>=5 else 0),d,108)
    for t,r,q in((0,'F2','M'),(2,'Bb1','M'),(4,'C2','M'),(5,'F2','M')):m.n(og,t,accord(h(r)+24,q),.9,86);m.n(ba,t,r,.8,110);m.n(ti,t,r,.5,112)
    for t in(0,.5,1,2,2.5,3,4,4.5,5):m.b(t,CLAP,110);m.b(t,KICK,108)
    m.b(5,CRASH,118);return fondu(norme(m.rend(1,1.1,.5),.86,.15),.9)
@son
def meteo():         # la météo : vibraphone et pizzicati, trois gouttes de pluie et un rayon de soleil
    m=Morceau(126,6);vb=m.voix(11,112,64,70);pz=m.voix(45,104,40,50);fl=m.voix(73,92,84,60);gl=m.voix(9,84,90,70);ba=m.voix(32,100,64,10)
    for i,x in enumerate(('G5','E5','C5','D5','E5','G5','A5','C6')):m.n(vb,i*.5,x,.5,108)
    for t,r,q in((0,'C2','M'),(2,'A1','m'),(4,'C2','M')):
        m.n(ba,t,r,.6,100);[m.n(pz,t+.5+k,accord(h(r)+36,q),.2,84) for k in(0,1)]
    m.n(fl,4,'E6',1.6,86);m.n(gl,4,['C6','E6','G6','C7'],.8,86,.12);m.n(vb,4,['C5','E5','G5','C6'],1.8,96);[m.b(k*.5,SHAK,50) for k in range(9)]
    return fondu(norme(m.rend(1,1.2,.55),.84,.13),1)
@son
def debat():         # le débat : cordes graves qui montent, deux coups de timbale, un accord qui grince
    m=Morceau(120,6);st=m.voix(48,112,64,60);ba=m.voix(43,116,64,40);ti=m.voix(47,124,64,50);br=m.voix(61,120,64,50)
    for i in range(8):x=h('D3')+i;m.n(st,i*.25,[x,x+12],.2,84+i*5);m.n(ba,i*.25,h('D2')+i,.2,90)
    for t in(2,2.75):m.n(ti,t,'D2',.6,124);m.n(br,t,['D3','A3','D4','Eb4'],.5,118)
    m.n(st,3.5,['D3','F3','Ab3','D4','F4'],1.9,112);m.n(br,3.5,['D3','Ab3','D4','F4'],1.8,120);m.n(ti,3.5,'D2',1.5,126);m.b(3.5,CRASH,116)
    return fondu(norme(m.rend(1,1,.55),.86,.16),.9)
@son
def rue():           # la rue : accordéon et guitare, trois temps qui dansent
    m=Morceau(176,9);ac=m.voix(21,112,56,50);gt=m.voix(24,104,80,40);ba=m.voix(32,108,64,10)
    for t,x,d in((0,'E5',.9),(1,'A5',.9),(2,'C6',.9),(3,'B5',1.4),(4.5,'A5',.4),(5,'G#5',.9),(6,'A5',2.4)):m.n(ac,t,x,d,110);m.n(ac,t,h(x)-12,d,84)
    for t,r,q in((0,'A1','m'),(3,'E2','7'),(6,'A1','m')):
        m.n(ba,t,r,.7,108);[m.n(gt,t+k,accord(h(r)+24,q),.3,90,.01) for k in(1,2)]
    return fondu(norme(m.rend(1,.9,.55),.84,.14),.8)
@son
def expert():        # l'invité : un clavecin très savant, et sa révérence
    m=Morceau(112,6);cl=m.voix(6,116,56,60);st=m.voix(48,84,72,60);bs=m.voix(70,104,64,40)
    for i,x in enumerate(('D5','E5','F#5','G5','A5','F#5','D5','F#5','G5','E5','C#5','E5')):m.n(cl,i*.25,x,.24,104)
    for t,r,q in((0,'D2','M'),(1,'D2','M'),(2,'A1','7'),(3,'D2','M')):m.n(bs,t,h(r)+12,.4 if t<3 else 1.6,100);m.n(st,t,accord(h(r)+24,q),.9 if t<3 else 1.9,78);m.n(cl,t,h(r)+12,.5,96)
    m.n(cl,3,['D4','F#4','A4','D5','F#5'],1.8,110,.05);return fondu(norme(m.rend(1,1,.55),.84,.13),.9)
@boucle
def tapis():         # l'attente et la préparation : le « tapis » d'un journal, pouls de basse, cordes pincées, pas de mélodie
    m=Morceau(120,32);ba=m.voix(38,104,64,10);pz=m.voix(45,104,44,50);mr=m.voix(12,92,84,50);pad=m.voix(89,74,64,70);st=m.voix(48,70,64,70)
    G=[('D2','m'),('D2','m'),('Bb1','M'),('C2','M'),('D2','m'),('F2','M'),('G2','m'),('A2','M')]
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+24,q);m.n(pad,t0,A,3.95,70);m.n(st,t0,[A[0]+12,A[2]+12],3.95,58)
        for i in range(8):
            m.n(ba,t0+i*.5,r,.3,100 if i%4==0 else 82);m.b(t0+i*.5,CH,38 if i%2 else 50)
        for i in range(16):
            if i%4!=3:m.n(pz,t0+i*.25,A[(i*2)%3]+12*(i%8>4),.15,70+(12 if i%4==0 else 0))
        for i,x in enumerate((0,1.5,2.5,3)):m.n(mr,t0+x,A[(i+k)%3]+24,.3,76)
        for i in range(4):
            m.b(t0+i,KICK,84)
            if i%2:m.b(t0+i,STICK,70)
    return m
@boucle
def vote():          # le vote et le bilan : plus léger, clarinette et pizzicati qui sautillent
    m=Morceau(112,32,.08);ba=m.voix(32,104,64,10);pz=m.voix(45,104,40,50);cl=m.voix(71,96,84,50);mr=m.voix(12,90,64,50);gl=m.voix(9,70,100,60)
    G=[('D2','M'),('B1','m'),('G2','M'),('A2','7'),('D2','M'),('B1','m'),('E2','m'),('A2','7')]
    MEL=[(0,'F#5',.4),(.5,'A5',.4),(1,'D6',.9),(2,'B5',.4),(2.5,'A5',.4),(3,'F#5',.9),(4,'D5',.4),(4.5,'F#5',.4),(5,'B5',.9),(6,'A5',.4),(6.5,'F#5',.4),(7,'D5',.9),(8,'B4',.4),(8.5,'D5',.4),(9,'G5',.9),(10,'F#5',.4),(10.5,'E5',.4),(11,'D5',.9),(12,'E5',.4),(12.5,'G5',.4),(13,'A5',.4),(13.5,'C#6',.4),(14,'E6',1.6)]
    for a,x,d in MEL:m.n(cl,a,x,d,92);m.n(cl,a+16,x,d,92);m.n(gl,a+16,h(x)+12,.3,64)
    for k,(r,q) in enumerate(G):
        t0=k*4;A=accord(h(r)+24,q)
        for i in range(4):m.n(ba,t0+i,h(r)+(7 if i==2 else 0),.5,98);m.n(pz,t0+i+.5,A[:3],.2,74);m.b(t0+i+.5,SHAK,54);m.b(t0+i,STICK if i%2 else KICK,70)
        for i,x in enumerate((0,.5,1.5,2,3)):m.n(mr,t0+x,A[i%3]+12,.25,66)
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
