"""Enregistre les cassettes de « La disparue du lac » (lac/son/*.mp3).
   Voix de synthèse Piper (pip install piper-tts scipy) : siwis, et upmc (jessica, pierre), à télécharger avant ;
   puis bande magnétique simulée : souffle, pleurage, bande passante réduite, bruits de touches, ambiance.
   python3 cassettes.py <dossier des voix> <dossier de sortie> [identifiant…]"""
import sys,os,wave,subprocess,tempfile,json
import numpy as np
from scipy import signal
from piper import PiperVoice,SynthesisConfig
VOIX=sys.argv[1];SORTIE=sys.argv[2];SEULS=sys.argv[3:];SR=22050;R=np.random.default_rng(1996)
_v={}
def voix(nom):
    if nom not in _v:
        f={'siwis':'vits-piper-fr_FR-siwis-medium/fr_FR-siwis-medium.onnx','upmc':'vits-piper-fr_FR-upmc-medium/fr_FR-upmc-medium.onnx'}[nom];_v[nom]=PiperVoice.load(os.path.join(VOIX,f))
    return _v[nom]
# les personnages : (modèle, locuteur, hauteur, vitesse, expressivité)
QUI={'solene':('upmc',0,1.0,1.04,.72),'solene53':('upmc',0,.96,1.1,.66),'yann':('upmc',1,1.0,1.14,.6),'chef':('upmc',1,.92,1.12,.7),'radio':('siwis',0,1.03,.93,.8),'machine':('siwis',0,.97,1.12,.3)}
def dit(qui,texte):
    m,loc,haut,vit,expr=QUI[qui];d=tempfile.mkdtemp();f=os.path.join(d,'a.wav')
    with wave.open(f,'wb') as w:voix(m).synthesize_wav(texte,w,syn_config=SynthesisConfig(speaker_id=loc,length_scale=vit,noise_scale=expr,noise_w_scale=.85))
    g=os.path.join(d,'b.wav');af=f'rubberband=pitch={haut}:formant=shifted,' if haut!=1 else ''
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af',af+'aresample=%d'%SR,'-ac','1',g],check=True)
    w=wave.open(g);a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
    # on rogne les silences du début et de la fin
    e=np.abs(a)>.012;i=np.argmax(e);j=len(a)-np.argmax(e[::-1]);a=a[max(0,i-400):j+1200];return a/max(.05,np.abs(a).max())*.8
sil=lambda s:np.zeros(int(s*SR),np.float32)
def bip(f=1000,d=.4,v=.35):
    t=np.arange(int(d*SR))/SR;e=np.minimum(1,np.minimum(t,d-t)/.01);return (np.sin(2*np.pi*f*t)*e*v).astype(np.float32)
def clac(v=.6):
    n=int(.09*SR);t=np.arange(n)/SR;b=R.standard_normal(n)*np.exp(-t/.012)+.9*np.sin(2*np.pi*90*t)*np.exp(-t/.03);b=signal.lfilter(*signal.butter(2,2500/(SR/2)),b);return (b/np.abs(b).max()*v).astype(np.float32)
def bruit(n,fc,ordre=1):
    return signal.lfilter(*signal.butter(ordre,fc/(SR/2)),R.standard_normal(n)).astype(np.float32)
def grillons(n,v=.011):
    t=np.arange(n)/SR;s=np.zeros(n,np.float32)
    for f,per,ph in[(4300,.47,0),(4750,.61,.2),(3950,.83,.5)]:
        env=np.zeros(n,np.float32);k=((t+ph)%per)
        for i in range(3):env+=np.exp(-((k-.03-i*.045)/.011)**2)
        s+=np.sin(2*np.pi*f*t)*env
    return s*v
def mer(n,v=.05):
    t=np.arange(n)/SR;b=bruit(n,900,2);e=.35+.65*(.5+.5*np.sin(2*np.pi*t/6.5-1))**2;return (b/np.abs(b).max()*e*v).astype(np.float32)
def indicatif():
    s=np.zeros(int(1.7*SR),np.float32)
    for i,f in enumerate([523.25,659.25,783.99,1046.5]):
        d=1.7-i*.16;t=np.arange(int(d*SR))/SR;x=(np.sin(2*np.pi*f*t+1.6*np.sin(2*np.pi*f*2*t)*np.exp(-t/.25))*np.exp(-t/.45)*.2).astype(np.float32);s[int(i*.16*SR):int(i*.16*SR)+len(x)]+=x
    return s
def fusees(n,v=.5,debut=0):
    s=np.zeros(n,np.float32);t=debut
    while t<n/SR-1.2:
        k=int(t*SR);d=int(1.1*SR);tt=np.arange(d)/SR;boum=bruit(d,220,2)*np.exp(-tt/.28);boum/=np.abs(boum).max();cr=R.standard_normal(d)*(R.random(d)>.985)*np.exp(-np.maximum(0,tt-.25)/.3)*(tt>.25)*.5
        cr=signal.lfilter(*signal.butter(1,3000/(SR/2),'high'),cr);x=(boum*R.uniform(.5,1)+cr*.7)[:n-k];s[k:k+len(x)]+=x*v;t+=R.uniform(1.1,2.4)
    return s
def pose(parts):
    return np.concatenate(parts).astype(np.float32)
def melange(voix_,fond):
    n=max(len(voix_),len(fond));o=np.zeros(n,np.float32);o[:len(voix_)]+=voix_;o[:len(fond)]+=fond;return o
def bande(a,bas,haut,souffle,pleurage=.05,sat=1.6,nom='x'):
    """repasse le tout sur une bande d'époque et écrit le mp3"""
    a=a+bruit(len(a),6000)*souffle;a=np.tanh(a*sat)/np.tanh(sat);d=tempfile.mkdtemp();f=os.path.join(d,'a.wav')
    with wave.open(f,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(a,-1,1)*32000).astype(np.int16).tobytes())
    af=f'highpass=f={bas},lowpass=f={haut}'+(f',vibrato=f=0.6:d={pleurage},vibrato=f=6.5:d={pleurage/4}' if pleurage else '')+',acompressor=threshold=-18dB:ratio=3:makeup=2,alimiter=limit=0.89,afade=t=in:d=0.03'
    os.makedirs(SORTIE,exist_ok=True);subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af',af,'-ar',str(SR),'-ac','1','-c:a','libmp3lame','-b:a','56k',os.path.join(SORTIE,nom+'.mp3')],check=True)

CONT=['des jerricans','des bidons','deux gros fûts','trois petits fûts']
EAU=["l'eau faisait des reflets arc-en-ciel, et ça sentait le garage.","il y avait une nappe jaune, et ça sentait la frite froide. Je te jure, la frite.","l'eau était devenue bleu-vert, et ça sentait le cuir mouillé.","il y avait une pellicule épaisse, sans aucune odeur, et des poissons le ventre en l'air."]
def journal(parts):
    v=pose([sil(.5)]+parts+[sil(.6)]);return pose([clac(),melange(v,grillons(len(v))),clac(.5)])
def fais(nom):
    if nom=='c1_repondeur':
        v=pose([sil(.3),dit('machine','Vous avez, un, nouveau message.'),sil(.25),dit('machine',"Aujourd'hui, à vingt-deux heures cinquante."),sil(.3),bip(),sil(.35),dit('yann',"Solène, c'est Yann."),sil(.3),dit('yann',"Je t'ai vue filer du bal, avec ton ciré jaune. Tu vas retrouver qui, à cette heure-ci ?"),sil(.9),dit('yann','Bon.'),sil(.3),dit('yann','Je suis au hangar à bateaux. Je range les pédalos.'),sil(.3),dit('yann','Rappelle-moi.'),sil(.3),clac(.5),bip(440,.9,.25),sil(.2)])
        bande(v,240,4300,.007,.012,1.25,nom)
    elif nom=='c1_radio':
        v=pose([indicatif(),dit('radio','Radio Brumeval, quatre-vingt-quatorze point six !'),sil(.25),dit('radio',"Il est vingt-deux heures trente, et la fête du lac bat son plein."),sil(.3),dit('radio','Une dédicace de Yann, pour Solène : reviens, j’ai changé.'),sil(.3),dit('radio','Allez, tout le monde sur la piste, chez Mado !'),sil(.2),indicatif()[:int(.9*SR)]])
        bande(v,180,4600,.008,.03,1.8,nom)
    elif nom.startswith('c2_journal'):
        k=int(nom[-1]);bande(journal([dit('solene','Journal de bord, trois août.'),sil(.4),dit('solene',"Cette nuit, je suis sortie en barque. Près de l'île, il y avait une autre barque, tous feux éteints."),sil(.35),dit('solene',f"Quelqu'un a fait basculer {CONT[k]} par-dessus bord."),sil(.5),dit('solene','Ce matin, au même endroit, '+EAU[k]),sil(.45),dit('solene',"J'ai pris une photo, et j'ai rempli une fiole. Je veux savoir.")]),160,6000,.008,.035,1.3,nom)
    elif nom.startswith('c3_radio'):
        ok=nom.endswith('ok');P=[dit('radio','En direct de la digue, pour Radio Brumeval !'),sil(.25)]
        if ok:P+=[dit('radio',"Il est vingt-trois heures trente pile, et c'est monsieur le maire en personne qui allume la première fusée."),sil(.3),dit('radio','Bravo, monsieur Lantier !')]
        else:P+=[dit('radio','Il est vingt-trois heures trente.'),sil(.2),dit('radio',"On attendait monsieur le maire pour donner le signal, mais monsieur Lantier reste introuvable."),sil(.3),dit('radio',"Tant pis ! C'est le chef artificier qui allume la première fusée.")]
        n0=sum(len(p) for p in P);P+=[sil(1.3),dit('radio','Oh ! La belle bleue !'),sil(1.6)];v=pose([indicatif()[:int(1.0*SR)]]+P);f=fusees(len(v),.33,debut=(n0+int(1.0*SR))/SR+.1)+bruit(len(v),1200)*.012
        bande(melange(v,f),180,4600,.008,.03,1.8,nom)
    elif nom=='c4_journal':
        bande(journal([dit('solene','Journal de bord, quinze août, vingt-deux heures.'),sil(.5),dit('solene',"Je n'irai pas au ponton."),sil(.4),dit('solene',"Mes preuves sont dans le bidon. Je le coule près de l'île. Là, personne n'ira chercher."),sil(.45),dit('solene','Mamie Louise a tout préparé. Il faut que tout le monde y croie.'),sil(.5),dit('solene','Même Yann.'),sil(.6),dit('solene','Pardon.')]),160,6000,.008,.035,1.3,nom)
    elif nom=='c4_gare':
        v=pose([clac(),sil(.5),dit('chef','Le seize août, au matin, pour le train de cinq heures quarante-sept, j’ai vendu un billet à une jeune femme.'),sil(.35),dit('chef','Les cheveux courts, coupés n’importe comment, et encore mouillés.'),sil(.3),dit('chef','Elle portait un sac de marin. Elle a payé en pièces de dix francs.'),sil(.6),dit('chef','Est-ce que c’était votre disparue ?'),sil(.3),dit('chef','Ah non.'),sil(.25),dit('chef','Sur votre photo, elle a les cheveux longs.'),sil(.5),clac(.5)])
        bande(melange(v,bruit(len(v),500)*.008),170,5200,.009,.03,1.3,nom)
    elif nom=='appel':
        v=pose([sil(.5),dit('solene53','Allô ?'),sil(.5),dit('solene53','Ici Solène Aubry.'),sil(.35),dit('solene53','Oui. La disparue du lac.'),sil(.6),dit('solene53','Il paraît que vous avez vidé le lac, et trouvé mon bidon.'),sil(.4),dit('solene53','Trente ans que j’attends ce coup de fil.'),sil(.6),dit('solene53','J’apprends la voile aux enfants, sur une île.'),sil(.2),dit('solene53','En Bretagne.'),sil(.35),dit('solene53','Mon bateau s’appelle toujours La Libellule.'),sil(.6),dit('solene53','Merci, les enquêteurs.'),sil(.4),dit('solene53','Et dites à Brumeval,'),sil(.45),dit('solene53','que je rentre.'),sil(1.0)])
        bande(pose([clac(.3),melange(v,mer(len(v),.06)),bip(440,.5,.2),sil(.25),bip(440,.5,.2)]),260,3700,.003,0,1.3,nom)
TOUS=['c1_repondeur','c1_radio','c2_journal0','c2_journal1','c2_journal2','c2_journal3','c3_radio_ok','c3_radio_ko','c4_journal','c4_gare','appel']
for n in SEULS or TOUS:fais(n);print(n,'ok',flush=True)
