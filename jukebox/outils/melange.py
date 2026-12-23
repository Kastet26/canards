"""python melange.py essai rendus/ 16x9 sortie.jpg   montre un mélange des lumières ; python melange.py images rendus/ ../img   écrit les images du jeu"""
import sys,json,os,numpy as np,OpenEXR,Imath
from PIL import Image
G=['base','montants','arche','disque']
def lit(f):
    e=OpenEXR.InputFile(f);d=e.header()['dataWindow'];w,h=d.max.x-d.min.x+1,d.max.y-d.min.y+1;c=e.header()['channels'].keys();n=lambda k:[x for x in c if x==k or x.endswith('.'+k)][0]
    return np.stack([np.frombuffer(e.channel(n(k),Imath.PixelType(Imath.PixelType.FLOAT)),np.float32).reshape(h,w) for k in'RGB'],-1)
def ton(x):x=np.maximum(x,0);return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2)
if sys.argv[1]=='essai':
    r,f=sys.argv[2:4];I=[lit(f'{r}/{f}-{g}.exr') for g in G];C=[(1,1,1),(1,.28,.12),(.25,.45,1),(1,.95,.9)];I[1]=np.minimum(I[1],1.2);I[2]=np.minimum(I[2],1.2)
    print([(g,float(np.percentile(i,50)),float(np.percentile(i,99))) for g,i in zip(G,I)])
    Image.fromarray((ton(sum(i*np.array(c,np.float32) for i,c in zip(I,C)))*255).astype('uint8')).save(sys.argv[4],quality=92)
else:
    r,o=sys.argv[2:4];P={}
    for f in('16x9','4x3'):
        if not os.path.exists(f'{r}/{f}.json'):continue
        P[f]=json.load(open(f'{r}/{f}.json'));ech=[]
        for g in G:
            i=lit(f'{r}/{f}-{g}.exr');gris=g in('montants','arche');m=float(np.percentile(i,99.7)) if not gris else .8;m=min(max(m,.05),2.2);ech.append(round(m,4))
            v=np.clip(i/m,0,1)**(1/2.2);Image.fromarray((v*255+.5).astype('uint8')).save(f'{o}/{f}-{g}.webp',quality=88 if g=='base' else 82,method=6)
        P[f]['ech']=ech
    open(o+'/place.js','w').write('/* fabriqué par outils/melange.py : la place de chaque élément du juke-box (hauteur de l\'image = 1, origine au centre, y vers le haut) */\nconst PLACE='+json.dumps(P,separators=(',',':'))+';\n')
