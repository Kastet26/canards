"""Le bazar de minuit : toute la musique et tous les bruitages de la boutique, composés ici (partitions MIDI écrites en Python,
   jouées par FluidSynth avec la banque FluidR3 GM, licence MIT) ; timbre de la caisse, clochette de la porte, imprimante à tickets
   et souffles calculés avec numpy. Les boucles sont rendues trois fois de suite et on garde le tour du milieu.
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


# ---------- petites briques ----------
def accord(r,q):r=h(r);return[r+x for x in {'M':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'6':(0,4,7,9),'m6':(0,3,7,9),'m7b5':(0,3,6,10),'d':(0,3,6)}[q]]
def phrase(m,c,t,L,v=100,tr=0,k=1):
    for a,x,d in L:m.n(c,t+a*k,h(x)+tr,d*k,v)
def cloche(f,d,v=.5,part=((1,1,1),(2.76,.5,.6),(5.4,.25,.35),(8.9,.12,.2))):
    t=T(d);a=sum(np.sin(2*np.pi*f*k*t)*am*np.exp(-t*5/(d*e)) for k,am,e in part if f*k<SR/2.3);a=a*np.minimum(1,t/.002);return (np.stack([a,a],1)*v).astype(np.float32)
WOODH,WOODL,PEDAL=76,77,44
# Le thème de la boutique (original), en ré mineur : quatre notes qui montent sur la pointe des pieds et redescendent
THEME=[(0,'A4',.5),(.5,'D5',.5),(1,'F5',.5),(1.5,'E5',1),(2.5,'D5',.5),(3,'A4',1),(4,'Bb4',.5),(4.5,'D5',.5),(5,'F5',.5),(5.5,'E5',1),(6.5,'C#5',.5),(7,'D5',1)]
THEME2=[(0,'A4',.5),(.5,'D5',.5),(1,'F5',.5),(1.5,'A5',1),(2.5,'G5',.5),(3,'F5',1),(4,'Ab5',.5),(4.5,'F5',.5),(5,'D5',.5),(5.5,'Bb4',1),(6.5,'D5',.5),(7,'F5',1)]
THEME_MAJ=[(0,'A4',.5),(.5,'D5',.5),(1,'F#5',.5),(1.5,'E5',1),(2.5,'D5',.5),(3,'A4',1),(4,'B4',.5),(4.5,'D5',.5),(5,'F#5',.5),(5.5,'E5',1),(6.5,'C#5',.5),(7,'D5',1)]

S={};B={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
def boucle(f):B[f.__name__]=f;return f

# ---------- jingles ----------
@son
def entree():          # la clochette de la porte de la boutique
    a=mix((0,cloche(1568,.9,.42)),(.11,cloche(1976,1.0,.36)),(.2,cloche(1568,.7,.2)),(.3,cloche(1976,.8,.16)));return fondu(norme(salle(a,.7,.2),.8),.3)
@son
def generique():
    m=Morceau(132,10,.13);cl=m.voix(71,112,74,45);vb=m.voix(11,100,44,55);pz=m.voix(45,104,60,35);ba=m.voix(32,116,64,15);gl=m.voix(9,84,90,60);st=m.voix(48,84,56,60)
    L=[(0,'A4',.5),(.5,'D5',.5),(1,'F5',.5),(1.5,'E5',1),(2.5,'D5',.5),(3,'A4',1),(4,'Bb4',.5),(4.5,'D5',.5),(5,'F5',.5),(5.5,'A5',1),(6.5,'C#6',.5),(7,'D6',2.4)]
    phrase(m,cl,0,L,110);phrase(m,vb,0,L,92);phrase(m,pz,0,L[:11],96,-12)
    for t,x in((0,'D2'),(1,'F2'),(2,'A2'),(3,'D3'),(4,'Bb1'),(5,'D2'),(6,'A1'),(6.5,'A2'),(7,'D2')):m.n(ba,t,x,.8 if t<7 else 2.2,108)
    for k in range(7):m.b(k,RIDE,60);m.b(k,KICK if k%2==0 else STICK,70)
    [m.b(6+i*.25,SNARE,60+i*14) for i in range(4)];m.b(7,CRASH,112);m.b(7,KICK,112)
    m.n(st,7,['D4','F#4','A4','D5'],2.4,92);m.n(gl,7,['D6','F#6','A6','D7'],1.4,84,.09);m.n(vb,7,['F#4','A4','D5'],2,84)
    return fondu(norme(mix((0,m.rend(1,1.4)),(0,entree()*.5)),.9,.16),1.2)
@son
def annonce():
    m=Morceau(126,6);br=m.voix(61,116,60,45);ti=m.voix(47,116,64,40);st=m.voix(48,96,64,60);ba=m.voix(32,112,64,10);gl=m.voix(9,80,90,60)
    [m.n(ti,i*.125,'D2',.12,58+i*7) for i in range(8)];m.b(1,CRASH,104);m.b(1,KICK,112)
    for t,x,b,d in((1,['D4','F4','A4'],'D2',.35),(1.75,['D4','G4','Bb4'],'G1',.35),(2.5,['E4','A4','C#5'],'A1',.35),(3.25,['F#4','A4','D5'],'D2',2.2)):m.n(br,t,x,d,114);m.n(ba,t,b,d,112);m.n(ti,t,b,d,110);m.b(t,KICK,104)
    m.b(3.25,CRASH,116);m.n(st,3.25,['D4','F#4','A4','D5'],2.2,96);m.n(gl,3.25,['A5','D6','F#6'],1,84,.1)
    return fondu(norme(m.rend(1,1.1),.9,.17),1)
@son
def apparition():      # l'objet sort de l'ombre : une harpe qui monte, une cymbale qui gonfle, un carillon
    m=Morceau(120,4);hp=m.voix(46,112,64,60);tb=m.voix(14,96,64,70);st=m.voix(48,70,64,70)
    G=['D3','F3','A3','D4','E4','F4','A4','Bb4','D5','E5','F5','A5','D6'];[m.n(hp,i*.07,x,1.2,70+i*3) for i,x in enumerate(G)]
    m.n(tb,1,['D5','A5'],2.2,92);m.n(st,.2,['D4','A4','F5'],2.2,70)
    a=m.rend(1,1.6);n=bruit(1.1);e=(T(1.1)/1.1)**2.2;cy=filtre(n*e[:,None],(3500,11000),'band')*.16;return fondu(norme(mix((0,a),(0,fondu(cy,.5))),.86,.14),1)
@son
def montee():          # le prix monte : 4,6 secondes de cordes qui grimpent, coupées net pour laisser sonner la caisse
    m=Morceau(120,9.2);st=m.voix(44,104,50,45);vc=m.voix(44,100,78,45);ti=m.voix(47,108,64,35);ba=m.voix(43,100,64,30)
    for i in range(9):m.n(st,i,[62+i,65+i,69+i],1.02,66+i*6);m.n(vc,i,[50+i],1.02,70+i*5)
    m.n(ba,0,'D2',9.2,84);[m.n(ti,i*.25,'D2' if i%2==0 else 'A2',.2,44+i*2) for i in range(37)]
    [m.b(4+i*.125,SNARE,34+i*2) for i in range(42)]
    a=m.rend(1,.2)[:int(4.6*SR)];return fondu(norme(a,.9,.17),.04)
@son
def roulement():       # un court roulement avant le verdict de la course
    m=Morceau(120,3.4);ti=m.voix(47,108,64,35);[m.b(i*.125,SNARE,48+i*3) for i in range(27)];[m.n(ti,i*.25,'A2',.2,60+i*4) for i in range(13)]
    return fondu(norme(m.rend(1,.2)[:int(1.7*SR)],.85,.15),.04)
@son
def caisse():          # la caisse enregistreuse : le clac de la manivelle, le tiroir qui s'ouvre, le timbre
    clac=filtre(bruit(.035)*np.exp(-T(.035)*150)[:,None],(900,4200),'band')*.9;u=T(.24);tiroir=filtre(bruit(.24)*(np.sin(np.pi*u/.24)**2)[:,None],(110,650),'band')*.7
    a=mix((0,clac),(.03,tiroir),(.08,cloche(2093,1.2,.5)),(.17,cloche(2794,1.5,.46)),(.2,clac*.4));return fondu(norme(salle(a,.9,.22),.88),.3)
@son
def bon():
    m=Morceau(132,3);gl=m.voix(9,104,80,55);vb=m.voix(11,96,48,50);pz=m.voix(45,104,64,35);[m.n(gl,i*.25,x,.6,92+i*5) for i,x in enumerate(('D5','F#5','A5','D6'))];m.n(vb,1,['F#4','A4','D5'],1.6,88);m.n(pz,0,['D3','A3'],.3,100);m.n(pz,1,['D3','A3','F#4'],.3,104)
    return fondu(norme(m.rend(1,1),.84,.14),.8)
@son
def pile():            # le prix exact : carillon et fanfare
    m=Morceau(138,8);gl=m.voix(9,108,84,60);tb=m.voix(14,104,40,70);br=m.voix(61,116,60,45);ba=m.voix(32,112,64,10);st=m.voix(48,92,64,60)
    A=['D5','F#5','A5','D6','F#6','A6','D7'];[m.n(gl,i*.125,x,.5,84+i*5) for i,x in enumerate(A)];[m.n(gl,1+i*.125,x,.5,90+i*4) for i,x in enumerate(A)]
    for t,x,d in((2,['D4','F#4','A4'],.3),(2.5,['D4','F#4','A4'],.3),(3,['G4','B4','D5'],.45),(3.75,['A4','D5','F#5'],2.6)):m.n(br,t,x,d,116);m.n(ba,t,'D2' if t!=3 else 'G1',d,112);m.b(t,KICK,108)
    m.b(3.75,CRASH,120);m.n(tb,3.75,['D5','A5'],2.5,104);m.n(st,3.75,['D4','A4','F#5'],2.6,96);[m.n(gl,3.75+i*.25,x,.4,88) for i,x in enumerate(('A6','F#6','A6','D7','A6','D7'))]
    return fondu(norme(m.rend(1,1.3),.9,.17),1.2)
@son
def trop():            # trop cher : le trombone qui dégringole
    m=Morceau(108,4);tb=m.voix(57,120,60,35);tu=m.voix(58,112,70,30);ti=m.voix(47,104,64,30)
    for i,x in enumerate(('F3','E3','Eb3')):m.n(tb,i*.5,x,.42,108)
    m.n(tb,1.5,'D3',1.5,112);m.bend(tb,1.5,0);[m.bend(tb,2+i*.1,-.12*(i+1)) for i in range(8)];m.n(tu,1.5,'D2',1.4,104);m.n(ti,1.5,'D2',.6,96);m.b(1.5,TOMB,96)
    return fondu(norme(m.rend(1,.8),.86,.15),.6)
@son
def trouve():          # prix trouvé pendant la course
    a=mix((0,cloche(1760,.5,.4)),(.08,cloche(2217,.5,.4)),(.16,cloche(2637,.9,.45)));return fondu(norme(salle(a,.5,.15),.8),.25)
@son
def vendu():           # deux coups de marteau sur le comptoir, et le timbre
    def coup(v):
        u=T(.12);x=np.sin(2*np.pi*(170*np.exp(-u*9))*u)*np.exp(-u*38)+filtre(bruit(.12)[:,0]*np.exp(-u*90),(600,2600),'band')*.6;return np.stack([x,x],1)*v
    a=mix((0,coup(.9)),(.16,coup(.7)),(.3,cloche(2349,.9,.3)));return fondu(norme(salle(a,.5,.16),.86),.25)
@son
def etiquette():       # une étiquette qui vole : froissement de papier et petit pincement de corde
    u=T(.26);p=filtre(bruit(.26)*(np.sin(np.pi*u/.26)**1.5)[:,None],(1800,7000),'band')*.5;v=T(.5);f=880;c=sum(np.sin(2*np.pi*f*k*v)/k for k in(1,2,3))*np.exp(-v*11);return fondu(norme(mix((0,p),(.16,np.stack([c,c],1)*.3)),.75),.15)
@son
def ticket():          # l'imprimante de la caisse : une ligne de ticket
    n=int(.5*SR);a=np.zeros((n,2),np.float32)
    for i in range(13):
        u=T(.016);x=filtre(bruit(.016)*np.exp(-u*260)[:,None],(2200,6500),'band')*rng.uniform(.6,1);j=int((.02+i*.033+rng.uniform(-.003,.003))*SR);a[j:j+len(x)]+=x
    u=T(.5);hum=np.sin(2*np.pi*140*u)*.05*(np.sin(np.pi*u/.5)**.5);a+=hum[:,None];return fondu(norme(a,.6),.05)
@son
def depart():          # le timbre du comptoir : les soldes commencent
    return fondu(norme(salle(mix((0,cloche(1319,1.3,.6)),(0,cloche(1976,1.0,.3))),.9,.22),.88),.3)
@son
def pose():            # un prix posé sur le comptoir
    u=T(.16);x=np.sin(2*np.pi*(120*np.exp(-u*10))*u)*np.exp(-u*30)*.8+filtre(bruit(.16)[:,0]*np.exp(-u*120),(900,3800),'band')*.35;return fondu(norme(np.stack([x,x],1),.7),.04)
@son
def tic():
    u=T(.07);x=np.sin(2*np.pi*1900*u)*np.exp(-u*90)+.4*np.sin(2*np.pi*3100*u)*np.exp(-u*130);return norme(np.stack([x,x],1),.5)
@son
def tac():             # le balancier de la pendule : les dernières secondes
    u=T(.11);x=np.sin(2*np.pi*820*u)*np.exp(-u*60)+.5*np.sin(2*np.pi*1240*u)*np.exp(-u*80)+filtre(bruit(.11)[:,0]*np.exp(-u*200),(1500,5000),'band')*.3;return norme(np.stack([x,x],1),.62)
@son
def victoire():
    m=Morceau(126,14,.1);cl=m.voix(71,108,74,45);br=m.voix(61,112,56,45);gl=m.voix(9,92,90,60);ba=m.voix(32,116,64,12);pn=m.voix(0,92,80,30);st=m.voix(48,84,60,60);tb=m.voix(14,92,40,70)
    phrase(m,br,0,THEME_MAJ,112);phrase(m,cl,0,THEME_MAJ,104,12);phrase(m,gl,0,THEME_MAJ,84,24)
    for t,r,q in((0,'D2','6'),(2,'B1','m7'),(4,'G1','M7'),(6,'A1','7')):
        for k in range(4):m.n(ba,t+k*.5,h(r)+(12 if k%2 else 0),.4,104)
        for k in(.5,1.5):m.n(pn,t+k,accord(h(r)+36,q),.25,88)
        m.n(st,t,accord(h(r)+24,q)[:3],1.95,72)
    for k in range(8):m.b(k,KICK if k%2==0 else SNARE,96);m.b(k+.5,CH,60);m.b(k,CH,50)
    [m.b(7+i*.25,x,96+i*5) for i,x in enumerate((TOMH,TOMH,TOMM,TOMB))];m.b(8,CRASH,122);m.b(8,KICK,118)
    m.n(br,8,['D4','F#4','A4','D5'],3,118);m.n(cl,8,'A5',3,104);m.n(st,8,['D4','A4','F#5'],3.2,100);m.n(ba,8,'D2',3,116);m.n(tb,8,['D5','A5'],3,100);[m.n(gl,8+i*.125,x,.5,88) for i,x in enumerate(('D6','F#6','A6','D7','A6','F#6','A6','D7'))]
    return fondu(norme(m.rend(1,1.6),.9,.17),1.4)

# ---------- boucles ----------
@boucle
def boutique():        # la boutique, la nuit : contrebasse qui marche, vibraphone, clarinette
    m=Morceau(92,32,.15);ba=m.voix(32,112,64,20);vb=m.voix(11,84,44,55);cl=m.voix(71,94,76,45);ce=m.voix(8,84,96,60);pz=m.voix(45,80,30,40)
    PROG=[('D2','m6'),('D2','m6'),('G2','m7'),('A2','7'),('D2','m6'),('Bb1','7'),('E2','m7b5'),('A2','7')]
    WALK=[['D2','F2','A2','B2'],['D3','C3','A2','F2'],['G2','Bb2','D3','F3'],['A2','C#3','E3','G2'],['D2','F2','A2','D3'],['Bb1','D2','F2','Ab2'],['E2','G2','Bb2','D3'],['A2','G2','E2','C#2']]
    for i,(r,q) in enumerate(PROG):
        t=i*4;A=accord(h(r)+24,q)
        for k,x in enumerate(WALK[i]):m.n(ba,t+k,x,.9,100 if k%2==0 else 90)
        m.n(vb,t+1.5,A,1.2,68,.02);m.n(vb,t+3.5,A,.45,60,.02)
        for k in range(4):
            m.b(t+k,RIDE,56 if k%2==0 else 66)
            if k%2:m.b(t+k+.5,RIDE,42);m.b(t+k,PEDAL,50)
        m.b(t,KICK,46);m.b(t+3,STICK,48)
    phrase(m,cl,0,THEME,94);phrase(m,cl,16,THEME2,96)
    phrase(m,ce,8,[(0,'Bb5',.5),(.5,'D6',.5),(1,'G6',1),(2.5,'F6',.5),(3,'D6',1),(4,'E6',.5),(4.5,'C#6',.5),(5,'A5',1.5)],80)
    phrase(m,ce,24,[(0,'G5',.5),(.5,'Bb5',.5),(1,'D6',1),(2.5,'E6',.5),(3,'G6',1),(4,'F6',.5),(4.5,'E6',.5),(5,'C#6',.5),(5.5,'A5',1.5)],80)
    for t in(7,15,23,31):m.n(pz,t,['A3','D4'],.3,70)
    return m
@boucle
def reflexion():       # on réfléchit : pizzicati en croches, marimba, tic-tac de pendule
    m=Morceau(104,32);pz=m.voix(45,104,50,35);pb=m.voix(45,96,78,35);ma=m.voix(12,88,84,40);ba=m.voix(32,104,64,15);ce=m.voix(8,70,30,55)
    for i,(r,q) in enumerate((('D','m'),('D','m'),('Bb','M'),('Bb','M'),('G','m'),('G','m'),('A','7'),('A','7'))):
        t=i*4;R=h(r+'3');A=accord(R,q)
        for k,x in enumerate([A[0],A[2],A[0]+12,A[2],A[1],A[2],A[0]+12,A[2]]):m.n(pz,t+k*.5,x,.3,88 if k%2==0 else 70)
        m.n(ba,t,R-12,1.8,96);m.n(ba,t+2.5,R-5,.4,80);m.n(ba,t+3,R-12,.9,88)
        m.n(pb,t+1,[x+12 for x in A[:3]],.25,68);m.n(pb,t+3,[x+12 for x in A[:3]],.25,72)
        for k in range(4):m.b(t+k,WOODH if k%2==0 else WOODL,58)
        for k in range(8):m.b(t+k*.5,SHAK,32 if k%2 else 44)
    phrase(m,ma,0,[(0,'D5',.5),(.5,'F5',.5),(1,'A5',1),(2.5,'G5',.5),(3,'F5',.5),(3.5,'E5',.5),(4,'D5',1.5),(6,'A4',.5),(6.5,'D5',.5),(7,'E5',1)],84)
    phrase(m,ma,8,[(0,'D5',.5),(.5,'F5',.5),(1,'Bb5',1),(2.5,'A5',.5),(3,'G5',.5),(3.5,'F5',.5),(4,'D5',2)],84)
    phrase(m,ma,16,[(0,'G5',.5),(.5,'Bb5',.5),(1,'D6',1),(2.5,'C6',.5),(3,'Bb5',.5),(3.5,'A5',.5),(4,'G5',1.5),(6,'Bb5',.5),(6.5,'A5',.5),(7,'G5',1)],86)
    phrase(m,ma,24,[(0,'E5',.5),(.5,'G5',.5),(1,'C#6',1),(2.5,'Bb5',.5),(3,'A5',.5),(3.5,'G5',.5),(4,'E5',1),(5,'C#5',1),(6,'A4',1.5)],86)
    for t,x in((14,['F6','D6']),(22,['D6','Bb5']),(30,['E6','C#6'])):m.n(ce,t,x,.8,64,.25)
    return m
@boucle
def course():          # la course au prix : basse en croches, xylophone pressé
    m=Morceau(138,32);ba=m.voix(32,116,64,10);xy=m.voix(13,96,80,30);st=m.voix(48,78,48,45);pz=m.voix(45,100,40,30)
    PROG=(('D','m'),('D','m'),('F','M'),('F','M'),('G','m'),('G','m'),('A','7'),('A','7'))
    for i,(r,q) in enumerate(PROG):
        t=i*4;R=h(r+'2');A=accord(R+24,q);X=accord(h(r+'5'),q)
        for k in range(8):m.n(ba,t+k*.5,R+(12 if k%4==3 else 7 if k%4==2 else 0),.3,104 if k%2==0 else 88)
        for k in range(4):m.b(t+k,KICK,92);m.b(t+k+.5,CH,66);m.b(t+k+.25,CH,44);m.b(t+k+.75,CH,48)
        m.b(t+1,SNARE,80);m.b(t+3,SNARE,84)
        if i%2:m.b(t+3.75,SNARE,58)
        for k in(.5,1.5,2.5,3.5):m.n(pz,t+k,A[:3],.2,80)
        m.n(st,t,A[:3],3.8,56)
        if i%2==0:
            for k in range(8):m.n(xy,t+k*.25,[X[0],X[1],X[2],X[0]+12,X[2],X[1]][k%6],.2,84)
            m.n(xy,t+2,X[0]+12,.4,94);m.n(xy,t+3,X[2],.4,86)
        else:
            for k,x in enumerate([X[0]+12,X[2],X[1],X[0]]):m.n(xy,t+k*.5,x,.3,88)
            for k in range(4):m.n(xy,t+2+k*.25,X[0]+k*(2 if i==7 else 1),.2,82+k*5)
            m.n(xy,t+3,X[0]+(7 if i<7 else 9),.5,96)
    return m
@boucle
def baisse():          # les soldes : la basse descend marche après marche, la gamme dégringole
    m=Morceau(120,32);st=m.voix(44,92,54,50);ba=m.voix(32,112,64,10);ti=m.voix(47,100,64,35);gl=m.voix(9,76,90,50);pn=m.voix(0,84,74,30)
    BAS=['D2','C2','Bb1','A1','G1','F1','E1','A1'];RAC=['D','D','Bb','A','G','G','E','A'];Q=['m','m','M','7','m','m','7','7']
    SC=[h(x) for x in('D6','C6','Bb5','A5','G5','F5','E5','D5','C5','Bb4','A4','G4','F4','E4','D4','C#4')]
    for i in range(8):
        t=i*4;R=h(BAS[i]);A=accord(h(RAC[i]+'4'),Q[i])
        m.n(ba,t,R,.9,104);m.n(ba,t+1.5,R,.4,84);m.n(ba,t+2,R+12,.9,92);m.n(ba,t+3.5,R+12,.4,80)
        m.n(st,t,A[:3],3.95,70);m.n(ti,t,R+24,.5,90);m.n(ti,t+3,R+24,.2,66);m.n(ti,t+3.5,R+24,.2,78)
        for k in range(8):m.n(pn,t+k*.5,SC[i+k],.4,78-k*2);m.n(gl,t+k*.5,SC[i+k]+12,.4,60) if k%2==0 else None
        for k in range(4):m.b(t+k,KICK,80);m.b(t+k+.5,CH,54)
        m.b(t+2,SNARE,64)
    return m
@boucle
def lot():             # le grand lot : violoncelles obstinés, harpe, cors qui chantent le thème au ralenti
    m=Morceau(112,32);st=m.voix(48,90,56,60);vc=m.voix(42,100,70,45);hp=m.voix(46,92,84,50);ho=m.voix(60,100,50,55);ti=m.voix(47,104,64,40);ba=m.voix(43,104,64,30)
    for i,(r,q) in enumerate((('D','m'),('Bb','M'),('G','m'),('A','7'),('D','m'),('Bb','M'),('E','d'),('A','7'))):
        t=i*4;R=h(r+'2');A=accord(h(r+'3'),q)
        for k in range(8):m.n(vc,t+k*.5,[A[0],A[2],A[1],A[2]][k%4],.35,84 if k%2==0 else 68)
        m.n(ba,t,R,3.8,90);m.n(st,t,[x+12 for x in A[:3]],3.95,64)
        for k,x in enumerate([A[0]+12,A[1]+12,A[2]+12,A[0]+24,A[1]+24,A[2]+24]):m.n(hp,t+2+k*.25,x,.8,70+k*3)
        m.n(ti,t,R+12,.6,86);m.b(t,KICK,78);m.b(t+.5,KICK,56);m.b(t+2,KICK,72);m.b(t+2.5,KICK,52)
    phrase(m,ho,0,THEME,96,-12,2);phrase(m,ho,16,THEME2,100,-12,2)
    return m
@boucle
def classement():      # le classement : le thème passé au soleil, en ré majeur
    m=Morceau(118,32,.12);ba=m.voix(32,114,64,12);pn=m.voix(0,90,84,30);cl=m.voix(71,100,70,40);gl=m.voix(9,76,96,55);vb=m.voix(11,78,40,50)
    for i,(r,q) in enumerate((('D2','6'),('B1','m7'),('G1','M7'),('A1','7'),('D2','6'),('B1','m7'),('E2','m7'),('A1','7'))):
        t=i*4;R=h(r);A=accord(R+36 if R<45 else R+24,q)
        m.n(ba,t,R,.9,104);m.n(ba,t+1.5,R+7,.4,84);m.n(ba,t+2,R+12 if R<43 else R,.9,96);m.n(ba,t+3,R+7,.45,88);m.n(ba,t+3.5,R+(11 if q in('6','M7') else 10),.4,80)
        for k in(.5,1.5,2.5,3.5):m.n(pn,t+k,A[:4],.22,80)
        m.n(vb,t,A[:3],1.8,60)
        for k in range(4):
            m.b(t+k,RIDE,58);m.b(t+k,KICK if k%2==0 else PEDAL,70 if k%2==0 else 58)
            if k%2:m.b(t+k,STICK,60);m.b(t+k+.5,RIDE,42)
    phrase(m,cl,0,THEME_MAJ,100);phrase(m,cl,16,THEME_MAJ,100);phrase(m,gl,16,THEME_MAJ,74,24)
    phrase(m,gl,8,[(0,'B5',.5),(.5,'D6',.5),(1,'F#6',1),(2.5,'E6',.5),(3,'D6',1),(4,'C#6',.5),(4.5,'E6',.5),(5,'A6',1.5)],78)
    phrase(m,cl,24,[(0,'G5',.5),(.5,'B5',.5),(1,'E5',1),(2.5,'F#5',.5),(3,'G5',1),(4,'A5',.5),(4.5,'G5',.5),(5,'E5',.5),(5.5,'C#5',1.5)],98)
    return m

if __name__=='__main__':
    D=sys.argv[1];V=sys.argv[2:];os.makedirs(D,exist_ok=True)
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
