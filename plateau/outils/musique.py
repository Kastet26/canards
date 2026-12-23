"""Le grand plateau télé : toute la musique et tous les sons, composés ici (partitions MIDI écrites en Python, jouées par
   FluidSynth avec la banque FluidR3 GM, licence MIT) ; applaudissements, explosion et souffles calculés avec numpy.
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
def basse_octave(m,c,t,r,d=1,v=100):          # la basse disco : grave, aigu, grave, aigu
    r=h(r)
    for i in range(int(d*2)):m.n(c,t+i*.5,r+12*(i%2),.38,v if i%2==0 else v-14)
def disco(m,t0,mes,v=96,ouvert=True):
    for i in range(mes*4):
        t=t0+i;m.b(t,KICK,v+8)
        if i%2:m.b(t,SNARE,v);m.b(t,CLAP,v-20)
        m.b(t,CH,v-34);m.b(t+.5,OH if ouvert else CH,v-26);m.b(t+.25,CH,v-46);m.b(t+.75,CH,v-44)
def accord(r,q):r=h(r);return[r+x for x in {'M':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'9':(0,4,7,10,14),'m9':(0,3,7,10,14),'s4':(0,5,7),'d':(0,3,6),'6':(0,4,7,9)}[q]]
# Le thème de l'émission (original), en fa majeur : un appel de cuivres qui monte et retombe sur ses pieds
THEME=[(0,'C5',.4),(.5,'F5',.4),(1,'A5',.4),(1.5,'C6',.9),(2.5,'Bb5',.4),(3,'A5',.4),(3.5,'G5',1.3),(5,'F5',.4),(5.5,'G5',.4),(6,'A5',.9),(7,'C6',.9)]
def cuivres(m,c,t,L,v=112,tr=0,oct=0):
    for a,x,d in L:m.n(c,t+a,h(x)+tr+oct,d,v)

S={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
@son
def generique():
    m=Morceau(132,14);br=m.voix(61,118,58,45);tp=m.voix(56,108,72,45);st=m.voix(48,86,64,70);ba=m.voix(38,112,64,10);gt=m.voix(28,80,96,25);or_=m.voix(55,104,64,50);gl=m.voix(9,78,40,60)
    disco(m,1,2,104);[m.b(.5+i*.125,SNARE,60+i*14) for i in range(4)];m.b(1,CRASH,118);m.n(or_,1,['F3','F4'],.4,118)
    cuivres(m,br,1,THEME,116);cuivres(m,tp,1,THEME,108);cuivres(m,gl,1,THEME,86,0,12)
    for t,r,q in((1,'F2','M'),(3,'D2','m'),(5,'Bb1','M'),(7,'C2','s4')):
        basse_octave(m,ba,t,r,2,108);m.n(st,t,accord(h(r)+24,q),1.95,82)
        for k in(.5,1.25,1.5):m.n(gt,t+k,accord(h(r)+36,q),.16,84)
    [m.b(8+i*.25,x,100+i*5) for i,x in enumerate((TOMH,TOMH,TOMM,TOMB))]
    m.b(9,CRASH,122);m.b(9,KICK,120);m.n(or_,9,['F3','F4','A4'],.5,122);m.n(br,9,['F4','A4','C5','F5'],2.6,120);m.n(tp,9,['C5','F5','A5'],2.6,112);m.n(st,9,['F3','C4','A4','F5'],3,100);m.n(ba,9,'F1',2.6,120);m.n(gl,9,['F5','A5','C6','F6'],1,90,.12)
    return fondu(norme(m.rend(1,1.2),.9,.17),1.2)
@son
def annonce():
    m=Morceau(132,6);br=m.voix(61,120,60,45);ti=m.voix(47,120,64,40);st=m.voix(48,96,64,60);r=m.voix(119,96,64,30);ba=m.voix(38,112,64,10)
    m.n(r,0,'C4',.9,100);m.b(1,CRASH,118);m.b(1,KICK,120)
    for t,x in((1,['F4','A4','C5']),(1.5,['F4','A4','C5']),(2,['G4','Bb4','D5']),(2.75,['A4','C5','F5'])):m.n(br,t,x,.3 if t<2.7 else 2,118);m.n(ba,t,'F1',.3 if t<2.7 else 2,116);m.b(t,KICK,112)
    m.n(ti,1,'F2',.5,118);[m.n(ti,2+i*.125,'C2',.12,70+i*7) for i in range(6)];m.n(ti,2.75,'F2',1.2,122);m.b(2.75,CRASH,120);m.n(st,2.75,['F4','A4','C5','F5'],2.2,100)
    return fondu(norme(m.rend(1,1),.9,.17),1)
@son
def question():
    m=Morceau(120,2);v=m.voix(11,112,64,70);g=m.voix(9,84,64,70);m.n(v,0,'C5',.4,100);m.n(v,.25,'F5',.4,104);m.n(v,.5,'C6',1.4,110);m.n(g,.5,'C6',1,90);return fondu(norme(m.rend(1,.6),.6),.6)
@son
def attente():      # le petit suspense avant la réponse
    m=Morceau(100,2);ti=m.voix(47,124,64,40);st=m.voix(44,118,64,60);[m.n(ti,i*.0833,'C2',.1,50+i*4) for i in range(18)];m.n(st,0,['C4','Eb4','Gb4','C5'],1.7,104);return fondu(norme(m.rend(1,.2),.8),.35)
@son
def roulement():
    m=Morceau(100,3.3);[m.b(i*.0555,SNARE,int(34+i*1.35)) for i in range(57)];st=m.voix(44,110,64,60);m.n(st,0,['C3','Gb3','C4'],3.1,96);return fondu(norme(m.rend(1,.1),.85),.15)
@son
def bon():
    m=Morceau(140,3);br=m.voix(61,118,58,45);g=m.voix(9,104,72,60);ba=m.voix(38,108,64,10);m.b(0,CRASH,96);m.b(0,KICK,112)
    for t,x in((0,['A4','C5','F5']),(.5,['Bb4','D5','F5']),(1,['C5','F5','A5'])):m.n(br,t,x,.28 if t<1 else 1.3,116);m.n(ba,t,'F2',.3 if t<1 else 1.2,108)
    [m.n(g,1+i*.125,x,.5,92) for i,x in enumerate(('F5','A5','C6','F6','A6','C7'))];return fondu(norme(m.rend(1,.8),.88,.15),.7)
@son
def perdu():         # le trombone bouché, qui glisse
    m=Morceau(112,5);tb=m.voix(57,124,56,40);mt=m.voix(59,112,72,40)
    for i,x in enumerate(('Bb3','A3','Ab3')):m.n(tb,i*.62,x,.52,112);m.n(mt,i*.62,h(x)+12,.52,96)
    m.n(tb,1.86,'G3',1.7,118);m.n(mt,1.86,'G4',1.7,100)
    for i in range(28):
        w=np.sin(i*.9)*.12-max(0,i-12)/16*.9;m.bend(tb,1.95+i*.055,w);m.bend(mt,1.95+i*.055,w)
    return fondu(norme(m.rend(1,.4),.85),.5)
@son
def faux():
    t=T(.75);s=sum(np.sign(np.sin(2*np.pi*f*t))*.3 for f in(98,103.8,196.5));a=filtre(np.stack([s,s],1),1900)*np.minimum(1,(.75-t)*14)[:,None];return norme(salle(a,.5,.2),.75)
@son
def jackpot():
    m=Morceau(150,8);g=m.voix(9,112,50,60);c=m.voix(14,92,78,60);br=m.voix(61,116,64,45)
    for i in range(28):m.n(g,i*.2,h('F5')+[0,4,7,12][i%4]+(12 if i%8>3 else 0),.3,104);m.b(i*.2,COW,58)
    m.n(br,0,['F4','A4','C5'],.4,116);m.n(br,.6,['G4','Bb4','D5'],.4,116);m.n(br,1.2,['A4','C5','F5'],3,120);m.b(0,CRASH,110);m.b(1.2,CRASH,120);m.n(c,1.2,'F4',4,100);return fondu(norme(m.rend(1,.6),.9,.15),1.1)
@son
def montee():       # 3,1 s pendant que l'aiguille part vers la réponse
    m=Morceau(120,6.6);st=m.voix(44,120,64,55);ti=m.voix(47,120,64,40);[m.n(st,i*.5,[h('C4')+i,h('G4')+i],.55,66+i*4) for i in range(13)];[m.n(ti,i*.125,'C2',.1,30+int(i*1.8)) for i in range(50)];[m.b(4.4+i*.0625*1.5,SNARE,40+i*3) for i in range(20)]
    x=m.rend(1,.1);t=T(3.1);f=300*2**(t*1.0);w=np.sin(2*np.pi*np.cumsum(f)/SR)*(t/3.1)**2*.07;return fondu(norme(mix((0,x),(0,w)),.88),.12)
@son
def depart():
    m=Morceau(150,3);o=m.voix(55,122,64,40);m.n(o,0,['D3','D4','A4'],.6,122);m.b(0,CRASH,122);m.b(0,KICK,122);return fondu(norme(m.rend(1,.6),.85),.8)
@son
def gong():
    t=T(3.4);F=[(62,1,3),(97,.8,2.4),(131,.9,2),(174,.7,1.8),(229,.6,1.5),(311,.5,1.2),(402,.36,1),(547,.3,.7),(731,.22,.5),(983,.16,.4)]
    a=sum(v*np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t/d)*(1-.5*np.exp(-t*9)*(f>200)) for f,v,d in F);n=filtre(bruit(3.4),2600)*(np.exp(-t*4)*np.minimum(1,t*30))[:,None]*.35;return fondu(norme(np.stack([a,a],1)*.4+n,.88),.8)
@son
def finale():
    m=Morceau(104,10);ti=m.voix(47,124,64,45);st=m.voix(48,108,64,70);br=m.voix(61,118,64,50);ch=m.voix(52,104,64,80);r=m.voix(119,96,64,30);or_=m.voix(55,116,64,50)
    m.n(r,0,'C4',.95,96)
    for t,ro,ac in((1,'D2',['D4','F4','A4']),(3,'Bb1',['D4','F4','Bb4']),(5,'G1',['D4','G4','Bb4']),(7,'A1',['C#4','E4','A4','A5'])):
        m.b(t,CRASH if t in(1,7) else KICK,112);m.n(ti,t,ro,1,122);m.n(ti,t+.75,ro,.25,96);m.n(ti,t+1.5,ro,.25,100);m.n(st,t,ac+[h(ac[0])-12],1.95,104);m.n(ch,t,ac,1.95,96);m.n(br,t,ac,.4,114);m.n(br,t+.75,ac,.9,116)
    m.n(or_,1,['D3','D4'],.5,120);[m.n(ti,8.2+i*.09,'A1',.1,66+i*6) for i in range(9)];m.b(9,CRASH,124);m.n(br,9,['D4','F4','A4','D5'],1.4,122);m.n(or_,9,['D3','D4'],.5,122);m.n(ti,9,'D2',1,124);m.n(st,9,['D3','D4','A4','F5'],1.6,112);return fondu(norme(m.rend(1,1.2),.92,.17),1.2)
@son
def victoire():
    m=Morceau(126,20);br=m.voix(61,120,58,45);tp=m.voix(56,112,72,45);st=m.voix(48,92,64,70);ba=m.voix(38,112,64,10);gt=m.voix(28,80,96,25);gl=m.voix(9,88,40,60);ch=m.voix(52,92,64,80);c=m.voix(14,84,70,60)
    [m.b(i*.125,SNARE,60+i*8) for i in range(8)];m.b(1,CRASH,122);disco(m,1,4,106);cuivres(m,br,1,THEME,118);cuivres(m,tp,1,THEME,112);cuivres(m,br,9,THEME[:8],118,2);cuivres(m,tp,9,THEME[:8],114,2,0);cuivres(m,gl,9,THEME[:8],90,2,12)
    for t,r,q in((1,'F2','M'),(3,'D2','m'),(5,'Bb1','M'),(7,'C2','M'),(9,'G2','M'),(11,'E2','m'),(13,'C2','M'),(15,'D2','M')):
        basse_octave(m,ba,t,r,2,108);m.n(st,t,accord(h(r)+24,q),1.95,88);m.n(ch,t,accord(h(r)+24,q),1.95,78);[m.n(gt,t+k,accord(h(r)+36,q),.16,84) for k in(.5,1.25,1.5)]
    m.b(17,CRASH,124);m.b(17,KICK,122);m.n(br,17,['G4','B4','D5','G5'],2.6,122);m.n(tp,17,['D5','G5','B5'],2.6,118);m.n(st,17,['G3','D4','B4','G5'],2.8,104);m.n(ch,17,['G4','B4','D5'],2.8,96);m.n(ba,17,'G1',2.4,120);m.n(c,17,'G4',2.5,100);m.n(gl,17,['G5','B5','D6','G6'],1,96,.12);return fondu(norme(m.rend(1,1.4),.92,.17),1.6)
@son
def explosion():
    d=3.2;t=T(d);b=filtre(bruit(d),np.array(240));b=b/np.abs(b).max()*np.exp(-t*2.1)[:,None];cr=bruit(d);cr/=np.abs(cr).max();cr=filtre(cr,2600)*np.exp(-t*7)[:,None]
    f=95*np.exp(-t*5)+30;s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.4);p=np.zeros((len(t),2))       # la pluie d'éclats : verre et gouttes
    for i in range(260):
        q=.12+rng.gamma(2,.42)
        if q>d-.3:continue
        u=T(.05+rng.random()*.12);f=rng.uniform(1700,6800);g=np.sin(2*np.pi*f*u)*np.exp(-u*rng.uniform(22,60))*rng.uniform(.02,.11);j=int(q*SR);k=rng.random();p[j:j+len(u),0]+=g*k;p[j:j+len(u),1]+=g*(1-k)
    ea=filtre(bruit(d),(700,3800),'band');ea*=(np.minimum(1,t*3)*np.exp(-t*1.6)*.30)[:,None]
    return fondu(norme(np.tanh(salle(b*1.7+cr*1.1+s[:,None]*1.3+p+ea,1.3,.3)*1.3)[:int(3.6*SR)],.98),.8)
@son
def pompe():         # la pression monte : le liquide est poussé dans la cuve
    d=1.5;t=T(d);n=filtre(bruit(d),(280,1500),'band')*(np.sin(np.pi*np.minimum(1,t/d))**.7*.5)[:,None];o=np.zeros((len(t),2))
    for i in range(34):
        j=int((.06+i*.038+rng.random()*.03)*SR);u=T(.09);f=170+i*15+rng.uniform(-30,60);g=np.sin(2*np.pi*(f*u+f*3.2*u*u))*np.exp(-u*34)*rng.uniform(.3,.8);e=min(len(o),j+len(u));k=rng.uniform(.3,.7);o[j:e,0]+=g[:e-j]*k;o[j:e,1]+=g[:e-j]*(1-k)
    cl=np.sin(2*np.pi*70*t)*np.exp(-t*16)*.9;return fondu(norme(salle(o+n+cl[:,None],.5,.2),.85),.4)
@son
def entree():
    m=Morceau(120,1.2);g=m.voix(9,104,64,60);v=m.voix(11,104,64,60);m.n(v,0,'F5',.4,100);m.n(g,.2,'C6',.8,100);return fondu(norme(m.rend(1,.4),.6),.4)
@son
def photo():
    t=T(.32);a=np.zeros((len(t),2))
    for q,v in((0,1),(.11,.7)):j=int(q*SR);u=T(.06);a[j:j+len(u)]+=filtre(bruit(.06),(1500,9000),'band')*np.exp(-u*90)[:,None]*v
    w=np.sin(2*np.pi*np.cumsum(2600+t*4200)/SR)*np.exp(-t*7)*.10;return fondu(norme(a+w[:,None],.7),.1)
@son
def tic():t=T(.06);a=np.sin(2*np.pi*1450*t)*np.exp(-t*110)+.4*np.sin(2*np.pi*2900*t)*np.exp(-t*160);return norme(np.stack([a,a],1),.6)
@son
def tac():           # le compte à rebours : un bloc de bois net
    t=T(.16);a=np.sin(2*np.pi*960*t)*np.exp(-t*48)+.6*np.sin(2*np.pi*1560*t)*np.exp(-t*70);return norme(salle(np.stack([a,a],1),.3,.12),.75)
@son
def pose():
    t=T(.2);a=np.sin(2*np.pi*(330*t+500*t*t))*np.exp(-t*26)+.5*np.sin(2*np.pi*990*t)*np.exp(-t*40);return norme(salle(np.stack([a,a],1),.4,.18),.6)
@son
def jeton():
    o=np.zeros((int(.7*SR),2))
    for i in range(7):
        j=int((i*.055+rng.random()*.015)*SR);u=T(.12);g=sum(np.sin(2*np.pi*f*u+i)*np.exp(-u*q) for f,q in((2350+i*70,60),(4100+i*90,80),(6300,110)))*(.5+rng.random()*.5);k=.35+.3*rng.random();o[j:j+len(u),0]+=g*k;o[j:j+len(u),1]+=g*(1-k)
    return norme(salle(o,.4,.15),.6)
@son
def givre():
    d=1.3;t=T(d);v=filtre(bruit(d),(2400,9000),'band')*(np.sin(np.pi*np.minimum(1,t/d*1.2).clip(0,1))**1.4*.28)[:,None];o=np.zeros((len(t),2))
    for i in range(46):
        j=int((.05+rng.random()*.95)*SR);u=T(.16);f=rng.choice([2093,2489,2794,3136,3729,4186,4978]);g=np.sin(2*np.pi*f*u)*np.exp(-u*rng.uniform(18,42))*rng.uniform(.04,.22);e=min(len(o),j+len(u));k=rng.random();o[j:e,0]+=g[:e-j]*k;o[j:e,1]+=g[:e-j]*(1-k)
    return fondu(norme(salle(o+v,.8,.35),.7),.5)
@son
def joker():
    m=Morceau(150,2.4);g=m.voix(8,112,64,70);p=m.voix(46,112,64,70);[m.n(p,i*.1,h('F4')+x,.6,96) for i,x in enumerate((0,4,7,11,14,18,21))];m.n(g,.7,['E6','B6'],1,100);return fondu(norme(m.rend(1,.4),.7),.5)
@son
def volet():d=.5;t=T(d);n=bruit(d);a=sum(filtre(n,(f,f*1.8),'band')*np.exp(-((t-c)/.09)**2)[:,None] for f,c in((400,.12),(900,.22),(1800,.32)));return fondu(norme(a,.6),.1)
@son
def indice():
    m=Morceau(120,1.6);p=m.voix(45,120,64,60);b=m.voix(11,92,64,70);m.n(p,0,['D4','A4'],.3,112);m.n(b,.25,'F5',.9,92);return fondu(norme(m.rend(1,.5),.65),.5)

# ---------- les boucles (rendues trois fois, on garde le tour du milieu) ----------
B={}
def boucle(f):B[f.__name__]=f;return f
@boucle
def salle_():        # l'attente : funk tranquille, basse ronde et guitare
    m=Morceau(108,32);ba=m.voix(33,116,64,12);ep=m.voix(4,92,50,45,30);gt=m.voix(28,76,92,25);cv=m.voix(61,74,64,45);vb=m.voix(11,80,40,60)
    for k in range(2):
        for i,(r,q) in enumerate((('F2','m9'),('Bb1','9'),('Eb2','M7'),('C2','7'))):
            t=k*16+i*4;R=h(r)
            for a,x,d in((0,0,.6),(.75,0,.2),(1.5,7,.4),(2,10 if q!='M7' else 11,.4),(2.75,12,.2),(3.25,7,.3)):m.n(ba,t+a,R+x,d,104)
            A=[x for x in accord(R+24,q)];m.n(ep,t,A,1.3,78);m.n(ep,t+1.5,A,.3,70);m.n(ep,t+2.5,A,1.2,74)
            for a in(.5,.75,1.5,2.5,2.75,3.5):m.n(gt,t+a,[x+12 for x in A[1:4]],.09,78)
            for j in range(4):
                m.b(t+j,CH,66);m.b(t+j+.5,CH,58);m.b(t+j+.25,CH,38);m.b(t+j+.75,CH,40)
                if j%2:m.b(t+j,SNARE,84)
            m.b(t,KICK,104);m.b(t+1.5,KICK,86);m.b(t+2.5,KICK,96);m.b(t+3.75,KICK,60)
        for a,x,d in((1,'C5',.3),(1.5,'Eb5',.3),(2,'F5',1),(5,'D5',.3),(5.5,'F5',.3),(6,'Ab5',1),(9,'G5',.3),(9.5,'Bb5',.3),(10,'G5',1.2),(12.5,'E5',.4),(13,'G5',.4),(13.5,'Bb5',1.4)):m.n(vb,k*16+a,x,d,86)
    for a in(15,15.5):m.n(cv,16+a,['E4','Bb4','C5'],.2,92)
    return m
@boucle
def reflexion():    # la réflexion : cordes pincées serrées, marimba, tic-tac
    m=Morceau(116,32);pz=m.voix(45,112,50,45);mb=m.voix(12,98,80,45);st=m.voix(48,66,64,70);cb=m.voix(43,104,64,30);bl=m.voix(115,70,90,40)
    for i,(r,q) in enumerate((('D3','m'),('D3','m'),('Bb2','M'),('A2','7'),('D3','m'),('G2','m'),('E3','d'),('A2','7'))):
        t=i*4;A=accord(h(r)+12,q);mot=[0,2,1,2,0,2,1,2]
        for j,x in enumerate(mot):m.n(pz,t+j*.5,A[x],.2,92 if j%4==0 else 74);m.n(mb,t+j*.5+.25,A[(x+1)%3]+12,.15,58)
        m.n(cb,t,h(r)-12,.5,104);m.n(cb,t+2,h(r)-12+(7 if q!='d' else 6),.4,84);m.n(cb,t+3.5,h(r)-12,.3,78);m.n(st,t,[A[0],A[1]+12],3.9,54+i*2)
        for j in range(4):m.n(bl,t+j,'C5' if j%2==0 else 'G4',.1,74);m.b(t+j+.5,SHAK,36)
        if i%2:m.b(t+3.5,STICK,60)
    return m
@boucle
def indices():      # les énigmes : pas de loup, contrebasse et vibraphone
    m=Morceau(104,32,.16);cb=m.voix(32,122,60,25);vb=m.voix(11,92,44,65);pz=m.voix(45,104,84,50);cl=m.voix(71,80,70,50)
    W=['D2','F2','G2','G#2','A2','C3','A2','G#2','G2','A#2','D3','A#2','A2','G2','F2','E2'];
    for k in range(2):
        for i,x in enumerate(W):m.n(cb,k*16+i,x,.8,106);(i%4==3) and m.n(cb,k*16+i+.5,x,.2,70)
        for i in range(16):
            t=k*16+i;m.b(t,RIDE,58)
            if i%2:m.b(t+.5,RIDE,46);m.b(t,44,64);m.b(t,STICK,50)
        for a,x in((1,['F4','A4','C5']),(3.5,['F4','A4','C5']),(9,['F4','Bb4','D5']),(11.5,['F4','Bb4','D5']),(13,['G4','C#5','E5'])):m.n(vb,k*16+a,x,.5,80)
        for a in(6,6.5,7,7.5):m.n(pz,k*16+a,['A4','C5','D5','F5'][int((a-6)*2)],.2,92)
    for a,x,d in((0,'D5',.7),(1,'F5',.3),(1.5,'E5',.3),(2,'D5',1.4),(8,'G5',.7),(9,'F5',.3),(9.5,'D5',.3),(10,'Bb4',1.4),(12,'A4',.4),(12.5,'C#5',.4),(13,'E5',.4),(13.5,'G5',1.2)):m.n(cl,16+a,x,d,88)
    return m
@boucle
def eclair():        # la minute éclair : tout va très vite
    m=Morceau(156,32);ba=m.voix(38,116,64,8);ar=m.voix(81,66,44,30,30);st=m.voix(50,72,64,50);br=m.voix(62,92,80,35);x8=m.voix(87,58,84,20)
    for i,(r,q) in enumerate((('E2','m'),('E2','m'),('C2','M'),('D2','M'),('E2','m'),('G2','M'),('A2','m'),('B1','7'))):
        t=i*4;R=h(r);A=accord(R+36,q)
        for j in range(8):m.n(ba,t+j*.5,R+(12 if j%4==3 else 0),.3,112 if j%2==0 else 92)
        for j in range(16):m.n(ar,t+j*.25,A[[0,1,2,1,2,0,1,2][j%8]]+(12 if j%8>4 else 0),.18,82)
        m.n(st,t,[x-12 for x in A[:3]],3.8,70);m.n(br,t,A[:3],.2,104);m.n(br,t+1.5,A[:3],.2,96)
        for j in range(4):m.b(t+j,KICK,112);m.b(t+j+.5,OH,72);m.b(t+j+.25,CH,48);m.b(t+j+.75,CH,52);j%2 and (m.b(t+j,SNARE,104),m.b(t+j,CLAP,76))
        if i%4==0:m.b(t,CRASH,96)
    [m.b(30+j*.25,TOMH if j<3 else TOMM if j<6 else TOMB,92+j*3) for j in range(8)]
    return m
@boucle
def mise():          # le tapis vert : bossa de casino
    m=Morceau(116,32);ba=m.voix(32,118,60,20);ep=m.voix(4,88,46,45,30);gt=m.voix(24,92,84,35);sx=m.voix(66,86,64,50);vb=m.voix(11,72,40,60)
    for k in range(2):
        for i,(r,q) in enumerate((('A2','m9'),('D2','9'),('G2','M7'),('E2','7'))):
            t=k*16+i*4;R=h(r);A=accord(R+(24 if R<43 else 12),q)
            for a,x,d in((0,0,1.3),(1.5,7,.4),(2,7,1.3),(3.5,0,.4)):m.n(ba,t+a,R+x,d,102)
            for a in(0,1,1.5,2.5,3.5):m.n(gt,t+a,A[1:],.3,78)
            m.n(ep,t,A,3.6,60)
            for j in range(8):m.b(t+j*.5,SHAK,50 if j%2 else 64)
            for a in(0,1.5,3):m.b(t+a,STICK,74)
            m.b(t,KICK,78);m.b(t+1.5,KICK,52);m.b(t+2,KICK,74);m.b(t+3.5,KICK,52)
    for a,x,d in((.5,'E4',.4),(1,'A4',.4),(1.5,'C5',1.8),(4,'B4',.4),(4.5,'A4',.4),(5,'F#4',1.7),(8.5,'D4',.4),(9,'G4',.4),(9.5,'B4',1.8),(12,'G#4',.8),(13,'B4',.8),(14,'D5',1.5),(16.5,'E5',.4),(17,'D5',.4),(17.5,'C5',1.8),(20,'B4',.4),(20.5,'C5',.4),(21,'E5',1.7),(24.5,'D5',.4),(25,'B4',.4),(25.5,'G4',1.8),(28,'E4',.8),(29,'F4',.8),(30,'G#4',1.5)):m.n(sx,a,x,d,88)
    return m
@boucle
def classement():  # le tableau des scores : disco à cuivres, le thème en clin d'œil
    m=Morceau(122,32);ba=m.voix(38,112,64,10);br=m.voix(61,104,58,40);gt=m.voix(28,80,96,25);st=m.voix(48,76,64,60);gl=m.voix(9,66,40,60);disco(m,0,8,96)
    for i,(r,q) in enumerate((('F2','M'),('D2','m'),('Bb1','M'),('C2','7'),('A1','m'),('D2','m'),('G2','m7'),('C2','7'))):
        t=i*4;R=h(r);basse_octave(m,ba,t,r,4,104);A=accord(R+(24 if R<44 else 12),q);m.n(st,t,A[:3],3.9,72);[m.n(gt,t+k+j*2,[x+12 for x in A[:3]],.12,80) for k in(.5,.75,1.5) for j in(0,1)]
    cuivres(m,br,0,THEME[:7],104);cuivres(m,br,8,[(0,'D5',.4),(.5,'F5',.4),(1,'Bb5',.9),(2,'A5',.4),(2.5,'G5',.4),(3,'F5',.9),(4,'E5',.4),(4.5,'G5',.4),(5,'C6',1.6)],104)
    for a in(16,17.5,20,21.5,24,25.5):m.n(br,a,accord(['A3','D4','G4'][int((a-16)//4)],'m'),.25,102)
    for i in range(8):m.n(gl,28+i*.5,['C5','E5','G5','Bb5','C6','G5','E5','C5'][i],.4,80)
    m.b(0,CRASH,84);return m
def _pression(bpm,tr,alarme):   # la finale : ostinato de cordes et timbales
    m=Morceau(bpm,32);st=m.voix(48,116,50,45);vc=m.voix(42,112,78,40);ti=m.voix(47,118,64,35);sy=m.voix(38,104,64,8);br=m.voix(61,88,64,45);ch=m.voix(52,80,64,75);al=m.voix(80,46,84,40)
    for i,(r,ac) in enumerate((('D2',(0,3,7)),('D2',(0,3,8)),('Bb1',(0,4,7)),('A1',(0,4,7)),('D2',(0,3,7)),('G1',(0,3,7)),('E2',(0,3,6)),('A1',(0,4,10)))):
        t=i*4;R=h(r)+tr;A=[R+36+x if R+36+x<77 else R+24+x for x in ac]
        for j in range(16):m.n(st,t+j*.25,A[[0,0,1,0,2,0,1,0][j%8]],.16,104 if j%4==0 else 80)
        for j in range(8):m.n(vc,t+j*.5,R+12,.3,100 if j%4==0 else 82);m.n(sy,t+j*.5,R,.32,106 if j%2==0 else 84)
        m.n(ti,t,R,.6,118);m.n(ti,t+1.5,R,.3,92);m.n(ti,t+3,R,.3,100);m.n(ti,t+3.5,R,.3,106);m.n(ch,t,[x-12 for x in A],3.9,66+i*3)
        for j in range(4):m.b(t+j,KICK,104);m.b(t+j+.5,CH,60);j%2 and m.b(t+j,SNARE,80 if not alarme else 100)
        if i%2:m.n(br,t+3,A,.3,104);m.n(br,t+3.5,A,.3,110)
        if alarme:
            for j in range(4):m.n(al,t+j,h('A5')+tr,.24,82);m.n(al,t+j+.5,h('Eb5')+tr,.24,82)
    m.b(0,CRASH,90);[m.b(30+j*.25,SNARE,60+j*7) for j in range(8)];return m
@boucle
def pression():return _pression(126,0,False)
@boucle
def pression2():return _pression(144,2,True)
@boucle
def fin():            # le générique de fin : le thème en version fête
    m=Morceau(118,32);ba=m.voix(33,116,64,10);br=m.voix(61,104,58,40);pn=m.voix(1,88,80,35);gt=m.voix(28,78,96,25);st=m.voix(48,72,64,60);gl=m.voix(9,66,40,60);disco(m,0,8,92)
    for i,(r,q) in enumerate((('F2','M'),('D2','m7'),('Bb1','M7'),('C2','7'),('F2','M'),('A1','m7'),('Bb1','M7'),('C2','7'))):
        t=i*4;R=h(r);A=accord(R+(24 if R<44 else 12),q)
        for a,x,d in((0,0,.4),(.75,0,.2),(1,12,.3),(1.75,7,.2),(2,0,.4),(2.5,7,.3),(3,10 if q in('7','m7') else 7,.3),(3.5,12,.3)):m.n(ba,t+a,R+x,d,104)
        for a in(0,.75,1.5,2.5,3.25):m.n(pn,t+a,[x+12 for x in A[:3]],.25,86)
        m.n(st,t,A[:3],3.9,68);[m.n(gt,t+k+j*2,[x+12 for x in A[:3]],.12,78) for k in(.5,1.25,1.5) for j in(0,1)]
    cuivres(m,br,0,THEME,102);cuivres(m,br,16,THEME,104);cuivres(m,gl,16,THEME,78,0,12);cuivres(m,gl,8,[(0,'D5',.4),(.5,'F5',.4),(1,'A5',.4),(1.5,'D6',1.2),(4,'Bb4',.4),(4.5,'E5',.4),(5,'G5',.4),(5.5,'C6',1.2)],84)
    for a in(24,25.5,28,29,30,31):m.n(br,a,(['Bb4','D5','F5'] if a<27 else ['C5','E5','G5']),.25,104)
    m.b(0,CRASH,84);return m
# ---------- le public : des centaines de paires de mains, et quelques cris ----------
def public(d=9.0):
    n=int(d*SR);o=np.zeros((n,2),np.float32);MAINS=[]
    for i in range(46):
        u=T(.032);f=rng.uniform(750,2100);x=rng.standard_normal(len(u))*np.exp(-u*rng.uniform(130,300));x=sosfilt(butter(2,(f*.62,f*1.5),'band',fs=SR,output='sos'),x);MAINS.append((x/np.abs(x).max()).astype(np.float32))
    for p in range(150):
        r=rng.uniform(3.2,5.6);k=rng.random();v=rng.uniform(.25,1)**1.5;t=rng.random()/r;m=MAINS[rng.integers(46)]
        while t<d:
            j=int(t*SR)%n;q=min(len(m),n-j);g=v*rng.uniform(.7,1);o[j:j+q,0]+=m[:q]*g*(1-k);o[j:j+q,1]+=m[:q]*g*k
            if q<len(m):o[:len(m)-q,0]+=m[q:]*g*(1-k);o[:len(m)-q,1]+=m[q:]*g*k
            t+=1/r*rng.uniform(.88,1.12)
    # la réverbération est calculée en boucle, elle aussi, pour que la reprise ne s'entende pas
    L=int(1.0*SR);ir=rng.standard_normal((L,2))*np.exp(-np.arange(L)/SR*6)[:,None];ir=filtre(ir,4200);ir/=np.sqrt((ir**2).sum(0));w=np.stack([np.fft.irfft(np.fft.rfft(o[:,i])*np.fft.rfft(ir[:,i],n),n) for i in(0,1)],1)
    # un fond de salle : murmure grave et cris lointains (bandes de voix)
    cr=np.zeros((n,2))
    for i in range(16):
        u=T(rng.uniform(.5,1.1));f=rng.uniform(330,720)*(1+.18*np.sin(np.pi*u/u[-1])+.012*np.sin(2*np.pi*6*u));ph=2*np.pi*np.cumsum(f)/SR;s=sum(np.sin(ph*q)/q**.8 for q in range(1,9));s=sosfilt(butter(2,(700,1300),'band',fs=SR,output='sos'),s)+.5*sosfilt(butter(2,(2000,2900),'band',fs=SR,output='sos'),s);s*=np.sin(np.pi*u/u[-1])**.6
        j=rng.integers(0,n-len(u));k=rng.random();cr[j:j+len(u),0]+=s*k;cr[j:j+len(u),1]+=s*(1-k)
    cr=np.stack([np.fft.irfft(np.fft.rfft(cr[:,i])*np.fft.rfft(ir[:,i],n),n) for i in(0,1)],1)
    a=o*.55+w*.8;a/=np.sqrt((a**2).mean());cr/=np.abs(cr).max()+1e-9;return norme(np.tanh((a*.17+cr*.12)*1.2),.9)
if __name__=='__main__':
    D=sys.argv[1];V=sys.argv[2:];os.makedirs(D,exist_ok=True);cale={}
    def ecrit(nom,a,k=96):
        with tempfile.TemporaryDirectory() as q:
            wavfile.write(q+'/a.wav',SR,(np.clip(a,-1,1)*32767).astype(np.int16));subprocess.run(['ffmpeg','-v','error','-y','-i',q+'/a.wav','-c:a','libmp3lame','-b:a',str(k)+'k',D+'/'+nom+'.mp3'],check=True)
        print(nom,round(len(a)/SR,3),'s',os.path.getsize(D+'/'+nom+'.mp3')//1024,'ko',flush=True)
    for nom,f in S.items():
        if not V or nom in V:ecrit(nom,f())
    for nom,f in B.items():
        nom=nom.rstrip('_')
        if V and nom not in V:continue
        m=f();n=round(m.temps*60/m.bpm*SR);a=m.rend(3,1);a=norme(a,.86,.13);M=int(.12*SR);F=int(.04*SR)
        # la fin du tour glisse vers ce qui précède son début : la reprise est exactement continue
        a=a[n-M:2*n+M].copy();w=np.linspace(0,1,F)[:,None];a[M+n-F:M+n]=a[M+n-F:M+n]*(1-w)+a[M-F:M]*w;a[M+n:]=a[M:2*M]
        ecrit('b_'+nom,a);print('   boucle',nom,n/SR)
    if not V or 'public' in V:
        a=public();M=int(.12*SR);ecrit('b_public',np.concatenate([a[-M:],a,a[:M]]))
