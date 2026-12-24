from PIL import Image,ImageDraw,ImageFilter
D=Image.open('../img/disque.webp').convert('RGBA')
def icone(n,marge,coin):
    N=1024;im=Image.new('RGBA',(N,N),(0,0,0,0));fond=Image.new('RGBA',(N,N))
    px=ImageDraw.Draw(fond)
    for y in range(N):
        k=y/N;px.line((0,y,N,y),fill=tuple(int(a+(b-a)*k) for a,b in zip((122,58,96),(52,24,42)))+(255,))
    d=int(N*(1-2*marge));disc=Image.new('RGBA',(d,d));q=ImageDraw.Draw(disc);q.ellipse((3,3,d-4,d-4),fill=(240,102,44,255));disc.alpha_composite(D.resize((d,d),Image.LANCZOS))
    q=ImageDraw.Draw(disc);c=d/2;rr=d*.19
    big=Image.new('RGBA',(d*2,d*2));b=ImageDraw.Draw(big);b.ellipse((d-2*rr,d-2*rr,d+2*rr,d+2*rr),fill=(255,246,230,255));b.ellipse((d-rr*.24,d-rr*.24,d+rr*.24,d+rr*.24),fill=(59,31,58,255))
    # une note, dessinée sur l'étiquette
    s=rr*2;x0,y0=d,d;enc=(59,31,58,255)
    disc.alpha_composite(big.resize((d,d),Image.LANCZOS))
    o=Image.new('RGBA',(N,N));p=(N-d)//2;sh=Image.new('RGBA',(N,N));ImageDraw.Draw(sh).ellipse((p+14,p+34,p+d+14,p+d+34),fill=(0,0,0,150));fond.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)));fond.alpha_composite(disc,(p,p))
    if coin:
        m=Image.new('L',(N*2,N*2));ImageDraw.Draw(m).rounded_rectangle((0,0,N*2-1,N*2-1),coin*2,fill=255);im.paste(fond,(0,0),m.resize((N,N),Image.LANCZOS))
    else:im=fond
    return im.resize((n,n),Image.LANCZOS)
import os;o='../icones/';os.makedirs(o,exist_ok=True)
a=icone(512,.09,220);a.save(o+'jukebox-512.png',optimize=True);icone(192,.09,220).save(o+'jukebox-192.png',optimize=True);icone(512,.17,0).convert('RGB').save(o+'jukebox-masque-512.png',optimize=True)
