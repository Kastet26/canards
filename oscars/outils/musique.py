"""Les Oscars de la soirée : la musique de la cérémonie, composée ici (partitions MIDI écrites en Python, jouées par FluidSynth
   avec la banque FluidR3 GM, licence MIT) ; applaudissements calculés avec numpy. Les briques (Morceau, norme, fondu, public…)
   sont celles du grand plateau télé : plateau/outils/musique.py.
   python3 musique.py dossier_de_sortie [noms…]          (apt install fluidsynth fluid-soundfont-gm ; pip install mido scipy numpy)"""
import sys,os,subprocess,tempfile
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','plateau','outils'))
import numpy as np
from scipy.io import wavfile
from musique import Morceau,norme,fondu,filtre,bruit,mix,salle,accord,public,h,T,SR,KICK,SNARE,CRASH,RIDE,TOMB,TOMM,TOMH,CH
TRI=81
# Le thème (original), en ré majeur : une phrase qui monte, large, à l'ancienne, et sa réponse qui se pose
A=[(0,'A4',.5),(.5,'D5',.5),(1,'F#5',1),(2,'A5',1.5),(3.5,'G5',.5),(4,'F#5',1),(5,'E5',.5),(5.5,'F#5',.5),(6,'G5',1),(7,'B5',1)]
B=[(8,'A5',1),(9,'B5',.5),(9.5,'C#6',.5),(10,'D6',1.5),(11.5,'C#6',.5),(12,'B5',1),(13,'A5',.5),(13.5,'F#5',.5),(14,'E5',1),(15,'A5',1)]
HA=[(0,'D2','M'),(2,'F#2','M'),(4,'B1','m'),(6,'G1','M'),(7,'A1','7')];HB=[(8,'D2','M'),(10,'G1','M'),(12,'E2','m'),(14,'A1','7')]
def chant(m,c,t,L,v=110,oct=0,cresc=0):
    for a,x,d in L:m.n(c,t+a,h(x)+oct,d*.96,int(v+cresc*a))
def tapis(m,t,H,st,ba,ti=None,v=92,ha=None):
    """cordes tenues, basse, timbale sur les temps forts, harpe en arpège"""
    for i,(a,r,q) in enumerate(H):
        d=(H[i+1][0] if i+1<len(H) else a+(1 if q=='7' else 2))-a;ro=h(r)-(4 if r=='F#2' else 0);ac=accord(ro+24,q)
        m.n(st,t+a,ac+[ac[0]+12],d*.98,v);m.n(ba,t+a,h(r),d*.95,v+12)
        if ti is not None and a%4==0:m.n(ti,t+a,h('D2') if q!='7' else h('A1'),.8,v+16)
        if ha is not None:
            for k in range(int(d*2)):m.n(ha,t+a+k*.5,ac[k%len(ac)]+12*(1+k//len(ac)),.6,v-12)
def roule(m,ti,t,d,note='D2',v0=40,v1=120,pas=.085):
    n=int(d/pas)
    for i in range(n):m.n(ti,t+i*pas,note,pas,int(v0+(v1-v0)*(i/max(1,n-1))**1.4))
def gliss(m,ha,t,d,bas='D3',n=22,v=78):
    G=[0,2,4,7,9];b=h(bas)
    for i in range(n):m.n(ha,t+d*i/n,b+12*(i//5)+G[i%5],.5,v+i)

S={}
def son(f):S[f.__name__.rstrip('_')]=f;return f
@son
def ouverture():      # roulement, appel de trompettes, puis le thème en grand
    m=Morceau(112,18);tp=m.voix(56,116,74,50);br=m.voix(61,120,54,50);co=m.voix(60,104,40,60);st=m.voix(48,104,64,75);ba=m.voix(58,110,64,30);ti=m.voix(47,124,64,45);ha=m.voix(46,96,84,60);gl=m.voix(9,84,44,60);r=m.voix(119,96,64,30)
    roule(m,ti,0,1,'A1',44,118);m.n(r,.05,'C4',.95,104);m.b(1,CRASH,120)
    for t,x in((1,('D4','F#4','A4','D5')),(3,('F#4','A4','D5','F#5'))):      # « ta-ta-ta taa »
        for i in range(3):m.n(tp,t+i/3,x[i],.28,112);m.n(br,t+i/3,h(x[i])-12,.28,104)
        m.n(tp,t+1,x[3],.9,120);m.n(br,t+1,[h(x[1]),h(x[2]),h(x[3])-12],.9,112);m.n(ti,t+1,'D2',.6,118);m.n(co,t,['D3','A3'],1.9,96)
    gliss(m,ha,4.2,.8);m.b(5,CRASH,122)
    chant(m,tp,5,A,112);chant(m,st,5,A,104,12);chant(m,co,5,A,92,-12);chant(m,gl,5,A,84,12);tapis(m,5,HA,st,ba,ti,92,ha)
    for t,x in((6,'D4'),(8,'F#4'),(10,'D4'),(12,'G4')):m.n(br,5+t-6+1,accord(h(x)-12,'M' if x!='D4' or t!=10 else 'M'),.5,96)
    roule(m,ti,12.2,.8,'A1',70,122);m.b(13,CRASH,126);m.b(13,KICK,124)
    m.n(tp,13,['A4','D5','F#5','A5'],3.2,122);m.n(br,13,['D4','F#4','A4','D5'],3.2,120);m.n(co,13,['D3','A3','F#4'],3.2,106);m.n(st,13,['D3','A3','F#4','D5','A5','D6'],3.4,110);m.n(ba,13,'D1',3.2,122);roule(m,ti,13,2.6,'D2',118,70);gliss(m,ha,13,1.2,'D4',20,86);m.n(gl,13,['D6','F#6','A6'],1.5,96,.1)
    return fondu(norme(m.rend(1,1.6),.92,.17),1.6)
@son
def categorie():      # une harpe qui monte, un accord de cors, une clochette : « et maintenant… »
    m=Morceau(100,6);ha=m.voix(46,112,80,65);co=m.voix(60,108,50,60);st=m.voix(48,92,64,75);gl=m.voix(9,92,44,65);ba=m.voix(32,100,64,20)
    gliss(m,ha,0,1.1,'A2',20,70);m.b(1.2,TRI,90)
    for t,x,d in((1.2,['D3','A3','F#4','A4'],1),(2.2,['G3','B3','D4','G4'],.9),(3.1,['D3','A3','F#4','D5'],2.4)):m.n(co,t,x,d,104);m.n(st,t,[h(k)+12 for k in x],d,84)
    m.n(ba,1.2,'D2',1.8,100);m.n(ba,3.1,'D2',2.2,104);[m.n(gl,3.1+i*.14,x,.8,96) for i,x in enumerate(('A5','D6','F#6','A6'))]
    return fondu(norme(m.rend(1,1.2),.8,.13),1.2)
@son
def nomme():          # un nom s'allume
    m=Morceau(120,1.5);ha=m.voix(46,116,64,60);gl=m.voix(9,88,64,60);m.n(ha,0,['D4','A4','D5'],.8,104,.045);m.n(gl,.14,'A5',.9,92);m.b(0,TRI,64);return fondu(norme(m.rend(1,.7),.62),.6)
@son
def egalite():        # coup de théâtre
    m=Morceau(100,5);ti=m.voix(47,124,64,45);st=m.voix(44,118,64,60);br=m.voix(61,116,64,45);ba=m.voix(58,112,64,30)
    m.n(ti,0,'D2',.9,124);m.b(0,CRASH,112);m.n(br,0,['D4','F4','Ab4','B4'],.5,118);m.n(st,0,['D3','Ab3','B3','F4','D5'],3.6,108);m.n(ba,0,'D1',3.2,116)
    for i,x in enumerate(('B4','Ab4','F4')):m.n(br,1+i*.5,[h(x),h(x)-6],.42,108-i*6)
    roule(m,ti,2.5,1.2,'D2',60,112);return fondu(norme(m.rend(1,.3),.88,.16),.5)
@son
def roulement():      # 6,15 s : caisse claire qui monte, cordes qui grimpent, et l'on s'arrête net (l'enveloppe s'ouvre)
    m=Morceau(100,10.25);st=m.voix(44,120,64,55);ti=m.voix(47,120,64,40);co=m.voix(60,96,64,60)
    for i in range(185):m.b(i*.0555,SNARE,int(30+i*.5))
    for i in range(10):m.n(st,i,[h('A3')+i,h('E4')+i],1.05,64+i*5)
    m.n(co,0,['A2','E3'],6,70);m.n(co,6,['Bb2','F3'],4.2,92);roule(m,ti,6.2,4,'A1',40,122)
    a=m.rend(1,.1)[:int(6.15*SR)];t=T(6.15);return fondu(norme(a*(0.55+.45*(t/6.15)**1.5)[:,None],.9),.07)
@son
def gagnant():        # roulé de toms, puis tout l'orchestre à 0,8 s, quand le nom sort de l'enveloppe
    m=Morceau(120,14);tp=m.voix(56,118,74,50);br=m.voix(61,122,54,50);co=m.voix(60,104,40,60);st=m.voix(48,104,64,75);ba=m.voix(58,112,64,30);ti=m.voix(47,124,64,45);ha=m.voix(46,96,84,60);gl=m.voix(9,92,44,60)
    for i,x in enumerate((TOMH,TOMH,TOMM,TOMM,TOMB,TOMB)):m.b(.1+i*.25,x,92+i*6)
    z=1.6;m.b(z,CRASH,127);m.b(z,KICK,124);gliss(m,ha,z,1,'D4',20,88)
    for t,x,d in((0,['D4','F#4','A4','D5'],.9),(1,['D4','G4','B4','D5'],.9),(2,['E4','A4','C#5','E5'],.9),(3,['F#4','A4','D5','F#5'],1.4),(4.5,['G4','B4','D5','G5'],.45),(5,['A4','D5','F#5','A5'],4)):
        m.n(br,z+t,[h(k)-12 for k in x[:3]]+[h(x[3])-12],d,118);m.n(tp,z+t,x[1:],d,116);m.n(st,z+t,[h(k)+12 for k in x]+[h(x[0])-12],d,104);m.n(co,z+t,[h(x[0])-12,h(x[2])-12],d,98)
    for t,x in((0,'D2'),(1,'G1'),(2,'A1'),(3,'D2'),(4.5,'G1'),(5,'D1')):m.n(ba,z+t,x,.9 if t<5 else 3.8,118);m.n(ti,z+t,'D2' if x[0]=='D' else 'A1',.7,120)
    roule(m,ti,z+5,3.4,'D2',120,60);m.b(z+5,CRASH,127);[m.n(gl,z+5+i*.12,x,.9,98) for i,x in enumerate(('D6','F#6','A6','D7'))]
    return fondu(norme(m.rend(1,1.6),.93,.18),1.6)
@son
def bravo():          # la salle applaudit : monte d'un coup, tient, retombe
    d=8.5;a=public(d);t=T(d);e=np.minimum(1,t/.35)*np.where(t<4.2,1,np.exp(-(t-4.2)/1.5));return fondu(norme(a*e[:,None],.82),.8,.01)
@son
def sortie():         # l'orchestre reprend : le discours est terminé
    m=Morceau(104,9);st=m.voix(48,112,64,75);co=m.voix(60,104,44,60);ba=m.voix(58,108,64,30);ti=m.voix(47,120,64,45);ha=m.voix(46,96,84,60);tp=m.voix(56,112,72,50)
    chant(m,st,0,A[:8],78,12,6);chant(m,co,0,A[:8],70,0,6);tapis(m,0,HA[:3],st,ba,None,74,ha);roule(m,ti,4,2,'A1',50,120)
    m.b(6,CRASH,122);m.n(tp,6,['A4','D5','F#5'],1.6,118);m.n(st,6,['D3','A3','F#4','D5','A5'],1.8,110);m.n(co,6,['D3','A3'],1.8,104);m.n(ba,6,'D1',1.6,118);m.n(ti,6,'D2',1,122)
    return fondu(norme(m.rend(1,1.2),.86,.15),1.2)
@son
def final():          # le thème en entier, et la grande fin
    m=Morceau(112,26);tp=m.voix(56,116,74,50);br=m.voix(61,120,54,50);co=m.voix(60,104,40,60);st=m.voix(48,106,64,75);ba=m.voix(58,110,64,30);ti=m.voix(47,124,64,45);ha=m.voix(46,96,84,60);gl=m.voix(9,88,44,60);ch=m.voix(52,96,64,80)
    roule(m,ti,0,1,'A1',50,120);m.b(1,CRASH,124)
    for L,H in((A,HA),(B,HB)):chant(m,tp,1,L,114);chant(m,st,1,L,106,12);chant(m,co,1,L,94,-12);chant(m,gl,1,L,86,12);tapis(m,1,H,st,ba,ti,94,ha)
    for a,r,q in HA+HB:m.n(ch,1+a,accord(h(r)+24-(4 if r=='F#2' else 0),q),.95,84);m.n(br,1+a,accord(h(r)+24-(4 if r=='F#2' else 0),q),.5,98)
    m.b(9,CRASH,118);roule(m,ti,16.2,.8,'A1',70,124);z=17;m.b(z,CRASH,127);m.b(z,KICK,124)
    for t,x,d in((0,['D5','F#5','A5','D6'],1.4),(1.5,['G4','B4','D5','G5'],.45),(2,['A4','C#5','E5','A5'],.9),(3,['A4','D5','F#5','A5','D6'],4.6)):
        m.n(tp,z+t,x[-3:],d,122);m.n(br,z+t,[h(k)-12 for k in x[:4]],d,120);m.n(st,z+t,x+[h(x[0])-24],d,110);m.n(ch,z+t,x[:3],d,100);m.n(co,z+t,[h(x[0])-12,h(x[2])-12],d,104)
    for t,x in((0,'D2'),(1.5,'G1'),(2,'A1'),(3,'D1')):m.n(ba,z+t,x,.9 if t<3 else 4.4,120);m.n(ti,z+t,'D2' if x[0]=='D' else 'A1',.6,122)
    m.b(z+3,CRASH,127);roule(m,ti,z+3,4,'D2',122,54);gliss(m,ha,z+3,1.4,'D3',25,84);[m.n(gl,z+3+i*.12,x,1,98) for i,x in enumerate(('D6','F#6','A6','D7'))]
    return fondu(norme(m.rend(1,1.8),.93,.18),1.8)
@son
def tic():t=T(.07);a=np.sin(2*np.pi*1250*t)*np.exp(-t*90)+.4*np.sin(2*np.pi*2500*t)*np.exp(-t*140);return norme(np.stack([a,a],1),.55)
@son
def ting():           # une clochette : il se passe quelque chose à l'écran
    m=Morceau(120,2);gl=m.voix(9,104,64,70);ha=m.voix(46,92,64,60);m.n(gl,0,'A5',.6,92);m.n(gl,.22,'D6',1.2,100);m.n(ha,0,['D4','A4'],.8,80,.04);m.b(.22,TRI,58);return fondu(norme(m.rend(1,.9),.5),.8)
def discours():       # boucle : un trio de bar, pour patienter sans couvrir celui qui parle
    m=Morceau(96,16,.16);pi=m.voix(0,92,56,45);cb=m.voix(32,108,64,15);vi=m.voix(11,74,84,55);m.E.append((-1,'prog',9,40))
    for i,(r,q) in enumerate((('D3','M7'),('B2','m7'),('E3','m7'),('A2','7'))):
        t=i*4;ac=accord(r,q);m.n(pi,t,[ac[1]+12,ac[2]+12,ac[3]+12],1.3,70);m.n(pi,t+1.5,[ac[1]+12,ac[3]+12,ac[0]+24],.35,62);m.n(pi,t+2.5,[ac[2]+12,ac[3]+12,ac[1]+24],1.2,66)
        for k,x in enumerate((0,ac[1]-ac[0],ac[2]-ac[0],ac[2]-ac[0]+2 if i<3 else -1)):m.n(cb,t+k,h(r)-12+x,.85,96 if k%2==0 else 86)
        for k in range(4):m.b(t+k,RIDE,56 if k%2==0 else 66);m.b(t+k+.5,RIDE,40) if k%2 else None;m.b(t+k,CH,44) if k%2 else None
    for t,x,d in((2,'F#5',.5),(2.5,'A5',1.2),(6.5,'D5',.5),(7,'F#5',.9),(10,'G5',.5),(10.5,'B5',.5),(11,'A5',.9),(14.5,'E5',.5),(15,'C#5',.8)):m.n(vi,t,x,d,72)
    return m

if __name__=='__main__':
    D=sys.argv[1];V=sys.argv[2:];os.makedirs(D,exist_ok=True)
    def ecrit(nom,a,k=96):
        with tempfile.TemporaryDirectory() as q:
            wavfile.write(q+'/a.wav',SR,(np.clip(a,-1,1)*32767).astype(np.int16));subprocess.run(['ffmpeg','-v','error','-y','-i',q+'/a.wav','-c:a','libmp3lame','-b:a',str(k)+'k',D+'/'+nom+'.mp3'],check=True)
        print(nom,round(len(a)/SR,3),'s',os.path.getsize(D+'/'+nom+'.mp3')//1024,'ko','rms',round(float(np.sqrt((a**2).mean())),3),flush=True)
    for nom,f in S.items():
        if not V or nom in V:ecrit(nom,f())
    if not V or 'discours' in V:
        # la boucle est rendue trois fois de suite et on garde le tour du milieu, avec 0,12 s de chaque voisin : la reprise ne s'entend pas
        m=discours();n=round(m.temps*60/m.bpm*SR);a=norme(m.rend(3,1),.8,.1);M=int(.12*SR);F=int(.04*SR)
        a=a[n-M:2*n+M].copy();w=np.linspace(0,1,F)[:,None];a[M+n-F:M+n]=a[M+n-F:M+n]*(1-w)+a[M-F:M]*w;a[M+n:]=a[M:2*M]
        ecrit('b_discours',a);print('   tour de la boucle :',n/SR,'s')
