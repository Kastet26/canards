"""Textures dessinées pour les photos de « La disparue du lac » : affiche de la fête, panneaux, étiquettes."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random,math,os
BASE=os.environ.get('LAC3D',os.path.expanduser('~/lac3d'))+'/'
D=BASE+'tex/';P=BASE+'polices/';os.makedirs(D,exist_ok=True)  # polices/ : les .ttf d'origine (voir LISEZMOI.md)
F=lambda n,s:ImageFont.truetype(P+n+'.ttf',s)
def centre(d,y,t,f,col,W,esp=0):
    w=d.textlength(t,font=f);d.text(((W-w)/2,y),t,font=f,fill=col);return y+f.size*1.12+esp
def grain(im,k=10,seed=1):
    r=random.Random(seed);px=im.load()
    for _ in range(im.width*im.height//6):
        x=r.randrange(im.width);y=r.randrange(im.height);c=px[x,y];v=r.randint(-k,k);px[x,y]=tuple(max(0,min(255,q+v)) for q in c[:3])
    return im
def affiche():
    W,H=1000,1414;im=Image.new('RGB',(W,H),'#efe4c4');d=ImageDraw.Draw(im);R='#c2281f';B='#1d3f7a'
    d.rectangle((28,28,W-28,H-28),outline=B,width=10);d.rectangle((48,48,W-48,H-48),outline=R,width=3)
    for i in range(13):   # rayons de soleil derrière le titre
        a=math.pi*(i/12);d.polygon([(W/2,330),(W/2+900*math.cos(a-.045),330-900*math.sin(a-.045)),(W/2+900*math.cos(a+.045),330-900*math.sin(a+.045))],fill='#f1d98f')
    d.rectangle((0,0,W,60),fill='#efe4c4');d.rectangle((0,330,W,360),fill='#efe4c4');d.rectangle((28,28,W-28,H-28),outline=B,width=10);d.rectangle((48,48,W-48,H-48),outline=R,width=3)
    centre(d,70,'COMITÉ DES FÊTES DE BRUMEVAL',F('oswald700',44),B,W)
    centre(d,128,'FÊTE',F('alfa',170),R,W);centre(d,300,'DU LAC',F('alfa',150),B,W)
    y=490;y=centre(d,y,'Jeudi 15 août 1996',F('pacifico',72),R,W,30)
    L=[('14 h','Concours de pédalos'),('17 h','Régate des barques'),('21 h','GRAND BAL chez Mado'),('23 h 30','FEU D’ARTIFICE'),('','tiré depuis la digue du barrage'),('Minuit','Reprise du bal')]
    y=650
    for h,t in L:
        gros=h=='23 h 30';f1=F('anton',78 if gros else 58);f2=F('oswald700',70 if gros else 50) if t!='tiré depuis la digue du barrage' else F('oswald500',40)
        if gros:d.rectangle((70,y-8,W-70,y+100),fill=R);c1=c2='#fff3d0'
        else:c1,c2=R,B
        if h:d.text((96,y),h,font=f1,fill=c1)
        d.text((340,y+(4 if h else -6)),t,font=f2,fill=c2);y+=112 if gros else (64 if not h else 84)
    y+=10;d.line((120,y,W-120,y),fill=B,width=4);y+=22
    y=centre(d,y,'Buvette  ·  Friture du lac  ·  Tombola',F('oswald700',46),B,W,8)
    centre(d,y,'Entrée libre — Venez nombreux !',F('pacifico',50),R,W)
    im=grain(im,9);im=im.filter(ImageFilter.GaussianBlur(.6));im.save(D+'affiche.png')
def annonce():
    W,H=600,420;im=Image.new('RGB',(W,H),'#f4f1e6');d=ImageDraw.Draw(im)
    y=26;y=centre(d,y,'COURS DE VOILE',F('marker',62),'#1b4f8a',W,4);y=centre(d,y,'enfants et adultes',F('caveat700',52),'#222',W);y=centre(d,y,'Demandez Solène',F('caveat700',64),'#b3261e',W);centre(d,y,'à la base nautique',F('caveat500',50),'#222',W)
    for i in range(8):d.line((40+i*68,H-70,40+i*68,H),fill='#888',width=2)
    grain(im,8,3).save(D+'annonce.png')
    im=Image.new('RGB',(500,330),'#e8e0c8');d=ImageDraw.Draw(im);y=20;y=centre(d,y,'PERDU',F('anton',90),'#111',500);y=centre(d,y,'canard en plastique jaune',F('caveat700',46),'#111',500);centre(d,y,'Récompense : une limonade',F('caveat500',42),'#111',500);grain(im,8,4).save(D+'perdu.png')
def panneau():
    W,H=900,620;im=Image.new('RGB',(W,H),'#e9e2cf');d=ImageDraw.Draw(im);d.rectangle((14,14,W-14,H-14),outline='#1d3f7a',width=12)
    y=40;y=centre(d,y,'PONTON',F('alfa',150),'#1d3f7a',W,10);y=centre(d,y,'Barques LE GOFF',F('anton',96),'#b3261e',W,12);centre(d,y,'Location à l’heure · 20 F',F('oswald700',66),'#1d3f7a',W)
    grain(im,14,5).filter(ImageFilter.GaussianBlur(.7)).save(D+'panneau.png')
def numero(n,nom=None):
    W,H=(900,300) if nom else (300,300);im=Image.new('RGB',(W,H),'#e9e4d6');d=ImageDraw.Draw(im)
    if nom:d.text((40,30),str(n),font=F('alfa',200),fill='#1d3f7a');d.text((250,70),nom,font=F('caveat700',150),fill='#b3261e')
    else:centre(d,20,str(n),F('alfa',220),'#1d3f7a',W)
    grain(im,12,n).save(D+f'num{n}.png')
def eclair():
    S=512;im=Image.new('RGB',(S,S),'#8d9197');d=ImageDraw.Draw(im);d.polygon([(256,50),(470,430),(42,430)],fill='#111');d.polygon([(256,96),(430,406),(82,406)],fill='#f2c200')
    d.polygon([(275,150),(205,290),(255,290),(225,385),(320,250),(268,250),(300,150)],fill='#111');grain(im,10,7).save(D+'eclair.png')
def nom_barque():
    im=Image.new('RGB',(1000,220),'#e9e6dc');d=ImageDraw.Draw(im);centre(d,20,'La Libellule',F('pacifico',130),'#1d5f8a',1000);grain(im,8,9).save(D+'libellule.png')
def vichy():
    S=512;im=Image.new('RGB',(S,S),'#f3efe6');d=ImageDraw.Draw(im);c=32
    for i in range(0,S,c*2):d.rectangle((i,0,i+c,S),fill='#e59a94')
    ov=Image.new('RGB',(S,S),'#f3efe6');d2=ImageDraw.Draw(ov)
    for i in range(0,S,c*2):d2.rectangle((0,i,S,i+c),fill='#e59a94')
    im=Image.blend(im,ov,.5);px=im.load()
    for x in range(0,S,c*2):
        for y in range(0,S,c*2):ImageDraw.Draw(im).rectangle((x,y,x+c,y+c),fill='#c2352c')
    im.save(D+'vichy.png')
def echarpe():
    im=Image.new('RGB',(600,200));d=ImageDraw.Draw(im);d.rectangle((0,0,200,200),fill='#1f3f94');d.rectangle((200,0,400,200),fill='#f1efe8');d.rectangle((400,0,600,200),fill='#c8202c');im=im.rotate(90,expand=True);grain(im,8,2).save(D+'echarpe.png')
def tampon():
    S=512;im=Image.new('RGB',(S,S),'#f2efe4');d=ImageDraw.Draw(im);c='#3c3f9a';d.ellipse((30,30,S-30,S-30),outline=c,width=12);d.ellipse((70,70,S-70,S-70),outline=c,width=5)
    centre(d,150,'MAIRIE',F('oswald700',84),c,S);centre(d,236,'DE',F('oswald700',50),c,S);centre(d,290,'BRUMEVAL',F('oswald700',76),c,S);grain(im,8,6).save(D+'tampon.png')
def marque(n):
    S=256;im=Image.new('RGB',(S,S),'#f2c200');d=ImageDraw.Draw(im);centre(d,10,str(n),F('anton',190),'#111',S);im.save(D+f'marque{n}.png')
def etiq(t,nom,f='caveat700',col='#1b2a5a',fond='#f3efe2',W=600,H=200,taille=96):
    im=Image.new('RGB',(W,H),fond);d=ImageDraw.Draw(im);fo=F(f,taille);w=d.textlength(t,font=fo);d.text(((W-w)/2,(H-taille*1.2)/2),t,font=fo,fill=col);grain(im,6,len(t)).save(D+nom+'.png')
if __name__=='__main__':
    affiche();annonce();panneau();[numero(i) for i in(1,2,4,5)];numero(3,'La Libellule');eclair();nom_barque();vichy();echarpe();tampon();[marque(i) for i in(1,2,3,4)]
    etiq('Journal de bord','k7a');etiq('Solène · été 96','k7b',taille=84);etiq('Preuves','k7c','marker','#b3261e');etiq('Chez Mado','mado','pacifico','#b3261e','#f6efdd',taille=92)
    print('textures ok')
