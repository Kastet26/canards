import os,glob
from PIL import Image
D='/home/user/canards/manoir/img/'
def f(*L):return next((p for p in L if os.path.exists(p)),None)
for s,n in(('a','jour'),('b','nuit')):
    im=Image.open(f(f'final_{s}.png',f'manoir_{s}.png')).convert('RGB');im=im.resize((2880,1620),Image.LANCZOS) if im.width!=2880 else im;im.save(D+f'manoir-{n}.webp',quality=86,method=6)
for p in glob.glob('p_*.png'):q=f('hd/'+p,p);Image.open(q).convert('RGB').save(D+p[:-3]+'webp',quality=86,method=6)
for p in glob.glob('e_*.png'):q=f('hd/'+p,p);Image.open(q).convert('RGB').save(D+p[:-3]+'webp',quality=84,method=6)
