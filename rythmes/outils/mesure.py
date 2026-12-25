"""Mesures d'un fichier WAV du banc du son : crête, niveau par section, part du grave, et une image du spectre."""
import sys,json,wave,numpy as np
from PIL import Image
f=sys.argv[1];w=wave.open(f);fe=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).reshape(-1,2).astype(np.float32)/32768
J=json.load(open(f.replace('.wav','.json')));m=x.mean(1);pas=J['pas'];mes=16*pas
db=lambda v:20*np.log10(max(v,1e-6))
print(f.split('/')[-1],'| crête',round(db(np.abs(x).max()),1),'dB | moyenne',round(db(np.sqrt((m**2).mean())),1),'dB | écrêtés',int((np.abs(x)>=.999).sum()),'| gauche/droite',round(db(np.sqrt((x[:,0]**2).mean())),1),round(db(np.sqrt((x[:,1]**2).mean())),1))
for c,m0,n in J['sections']:
    a=int((.3+m0*mes)*fe);b=int((.3+(m0+n)*mes)*fe);s=m[a:b]
    if len(s)<100:continue
    S=np.abs(np.fft.rfft(s*np.hanning(len(s))))**2;fr=np.fft.rfftfreq(len(s),1/fe);tot=S.sum()+1e-12
    print('  %-8s %2d mes. niveau %6.1f dB | grave<120 %4.0f%% | 120-500 %4.0f%% | 500-2k %4.0f%% | 2k-6k %4.0f%% | >6k %4.0f%%'%(c,n,db(np.sqrt((s**2).mean())),*[100*S[(fr>=lo)&(fr<hi)].sum()/tot for lo,hi in[(0,120),(120,500),(500,2000),(2000,6000),(6000,30000)]]))
if len(sys.argv)>2:
    n=2048;h=fe//50;T=(len(m)-n)//h;F=np.array([np.abs(np.fft.rfft(m[i*h:i*h+n]*np.hanning(n))) for i in range(T)]).T
    L=20*np.log10(F+1e-5);L=np.clip((L+70)/75,0,1)[:n//4][::-1];im=Image.fromarray((L*255).astype(np.uint8));im=im.resize((1600,400));im.save(sys.argv[2])
