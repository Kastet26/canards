"""Les six suspects de « La scène de crime » : bustes de mannequins devant la toise du commissariat.
   suspects.py <qui> <largeur> <échantillons>   (image 5:6)"""
import sys,os;ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ICI);os.chdir(ICI)
from pers_base import *
from PIL import Image,ImageDraw,ImageFont
import bpy
YM=1.15;ZC=.6;K=(6.2+YM)/6.2
def toise():
    f=ICI+'/toise.png'
    if not os.path.exists(f):
        S=1600;im=Image.new('RGB',(S,S),'#c8c2b4');d=ImageDraw.Draw(im)
        try:fo=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',44)
        except Exception:fo=ImageFont.load_default()
        # le mur fait 4 unités de côté, centré sur ZC ; le haut du crâne (z=1,05) vaut 1,75 m ; 10 cm = 0,326 unité
        for h in range(130,215,5):
            z=1.05+(h-175)/10*.326;zb=ZC+(z-ZC)*K;y=S/2-(zb-ZC)/4*S
            if h%10==0:
                d.rectangle([0,y-4,S,y+4],fill='#2a2a2c')
                for x in(S*.35,S*.65):d.text((x,y-30),str(h),font=fo,fill='#2a2a2c',anchor='mm')
            else:d.rectangle([S*.43,y-2,S*.57,y+2],fill='#6a6a6c')
        im.save(f)
    return f
def studio2():
    vide()
    m=image('toise',toise(),.9,0,.05);o=objet('mur',[(-2,YM,ZC-2),(2,YM,ZC-2),(2,YM,ZC+2),(-2,YM,ZC+2)],[(0,1,2,3)]);u=o.data.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):u.data[i].uv=q
    pose(o,m,0,False)
    lampe(-1.6,-4.6,2.2,300,'#fff4e6',type='AREA',taille=1.1,cible=(0,0,.4));lampe(2.4,-3.2,1.2,90,'#dfe8ff',type='AREA',taille=1.4,cible=(0,0,.4));lampe(0,-1,3.2,60,'#ffffff',type='AREA',taille=1.5,cible=(0,.4,.6))
    ciel('#50545c',.3);camera((0,-6.2,.62),(0,0,.5),lens=104)
def verre():   # verre de lunettes clair : on voit le visage au travers, avec un léger reflet
    m=bpy.data.materials.new('verre');m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links
    for n in list(N):N.remove(n)
    o=N.new('ShaderNodeOutputMaterial');tr=N.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.93,.97,1,1);g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.04;mx=N.new('ShaderNodeMixShader');mx.inputs[0].default_value=.1
    L.new(tr.outputs[0],mx.inputs[1]);L.new(g.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o.inputs['Surface']);return m
def revers(rev,dessous,large=.17):   # veste ouverte sur un maillot, sans col de chemise
    drap([(.0,-.10,.10),(-.1,-.15,.15),(-.25,-.12,.12),(-.45,-.07,.07),(-.62,-.01,.01)],dessous,.012)
    for s in(-1,1):
        c=[(.02,.11,.17),(-.1,.15,.15+large*.75),(-.2,.135,.15+large),(-.3,.105,.13+large*.7),(-.45,.06,.1+large*.3),(-.62,.0,.03)]
        drap([(h,min(s*a,s*b),max(s*a,s*b)) for h,a,b in c],rev,.03,.022)
def go():
    OR=lambda:mat('or','#e0aa48',.2,1);BL=lambda:T('blanc','#f1ece2',sheen=.2);NO=lambda:T('noir','#141418');PERLE=lambda:mat('perle','#f6eee2',.15,coat=1);VL=verre
    studio2()
    if quoi=='bruno':   # le neveu : veste de cuir, chemise ouverte, chaîne en or, cheveux en bataille
        cu=mat('cuirn','#1c1a1c',.42,coat=.3,bump=.08,bs=90);buste('c',cu,1.02);revers(cu,T('chem','#8a1c2c',.7),.2)
        c=chev('#3a2414');calotte(c,.64,.02,1.08,-12)
        for i in range(70):
            a=R.uniform(-PI*.92,PI*.08) if i<26 else R.uniform(-.2,PI+.2);z=R.uniform(.9,1.02) if i<26 else R.uniform(.7,1.0);r=.31*math.sqrt(max(.05,1-((z-.62)/.42)**2));x=math.cos(a)*r;y=math.sin(a)*r*1.1+.05;q=R.uniform(.1,.2);tube([(x,y,z),(x*1.05+R.uniform(-.05,.05),y-.03,z+q*.7),(x*.9+R.uniform(-.08,.08),y-.08,z+q)],.04,c,rs=[1,1,.2])
        sourcils(c,.02);tube([(-.2,surf(-.2,-.1,.03),-.08),(-.1,surf(-.1,-.3,.04),-.3),(0,surf(0,-.38,.04),-.38),(.1,surf(.1,-.3,.04),-.3),(.2,surf(.2,-.1,.03),-.08)],.011,OR())
        barbe(mat('barbe3','#3a2414',.7,bump=.4,bs=30),.17)
    if quoi=='clarisse':   # l'ex-épouse : carré blond, col roulé noir, foulard rouge, perles
        buste('p',NO(),.95,True);tour([(.14,0),(.165,.05),(.16,.2),(.14,.24)],0,.03,.0,NO(),48,(6,0,0),(1.05,1.15,1))
        c=chev('#d9b56a');calotte(c,.64,.02,1.08,-12)
        for s in(-1,1):
            for i in range(6):tube([(s*(.1+.03*i),-.22+.03*i,.98),(s*.33,-.16+.045*i,.76),(s*.345,-.12+.05*i,.52),(s*.3,-.16+.05*i,.36)],.05,c,rs=[.8,1.1,1,.5])
        for i in range(11):tube([((i-5)*.035,-.3,.94),((i-5)*.05,-.33,.86),((i-5)*.055-.02,-.335,.8)],.024,c,rs=[1,1,.6])
        sourcils(c);f=T('foul','#c01c2c',.55,sheen=.9);tour([(.17,0),(.22,.03),(.21,.09),(.17,.11)],0,.03,-.1,f,48,(12,0,0),(1.1,1.2,1));[tube([(.05,-.25,-.08),(s*.04+.08,surf(.1,-.25,.06),-.25),(s*.09+.1,surf(.15,-.42,.05),-.42)],.04,f,rs=[.8,1.1,.4]) for s in(-1,1)]
        for s in(-1,1):boule(s*.325,-.02,.47,.04,PERLE())
    if quoi=='igor':   # le chauffeur : casquette, uniforme gris, cravate noire, moustache
        h=T('unif','#3a4048');buste('r',h,1.1);costume(T('unif2','#30353c'),BL(),NO());c=chev('#5a5a5c');calotte(c,.6,.03,1.03,-16);moustache(c,.2,.045,.0);sourcils(c,.024)
        k=T('casq','#2a2e34');tour([(.345,0),(.35,.1),(.4,.2),(.41,.23),(.36,.26),(0,.27)],0,.03,.86,k,64,(-7,0,0),(1,1.12,1));ruban(.87,.352,NO(),.03,.07,.03,(-7,0,0));forme([(-.33,0),(-.2,-.13),(0,-.18),(.2,-.13),(.33,0),(.2,.05),(-.2,.05)],.02,mat('visiere','#0c0c0e',.1,coat=1),0,-.3,.88,.008,(16,0,0));tour([(0,0),(.04,0),(.035,.02),(0,.03)],0,-.37,.98,OR(),24,(84,0,0))
        boutons(OR(),[-.5,-.68],.16,.022);boutons(OR(),[-.5,-.68],-.16,.022)
    if quoi=='jade':   # la commissaire-priseuse : frange noire, veste verte, lunettes rectangulaires, collier d'or
        v=T('veste','#1f6a4a',.6);buste('m',v,.96,True);revers(T('veste2','#195a3e',.6),T('blouse','#f1ece2',.6),.16)
        c=chev('#0e0a0a');calotte(c,.64,.02,1.08,-12);[tube([(s*(.18-.03*i),-.27+.015*i,.92),(s*.3,-.22+.04*i,.74),(s*.32,-.2+.05*i,.5),(s*.3,-.12+.04*i,.2),(s*.27,-.1+.04*i,-.05)],.048,c,rs=[.8,1.1,1,1,.4]) for s in(-1,1) for i in range(4)];[tube([((i-8)*.024,-.27,.96),((i-8)*.03,-.318,.85),((i-8)*.03,-.328,.775)],.027,c,rs=[1,1,.75]) for i in range(17)]
        sourcils(c,.012);lunettes(mat('ec','#b01c2a',.2,coat=1),VL(),.08,False);tube([(-.14,surf(-.14,-.12,.03),-.1),(-.07,surf(-.07,-.24,.04),-.24),(0,surf(0,-.28,.04),-.28),(.07,surf(.07,-.24,.04),-.24),(.14,surf(.14,-.12,.03),-.1)],.012,OR());boule(0,surf(0,-.3,.05),-.31,.03,OR())
    if quoi=='octave':   # l'associé : cheveux blancs, grosse moustache, tweed, nœud papillon bordeaux, lunettes rondes
        tw=T('tweed','#7a5a36',bump=.5,bs=45,var=.2);buste('f',tw,.98);costume(T('tweed2','#6a4c2c',bump=.5,bs=45,var=.2),BL(),T('pap','#7a1426',.6),'papillon');c=chev('#eeeae2');calotte(c,.6,.05,1.03,-20)
        meches(c,lambda t:([(-.28+t*.5,-.22+abs(t-.4)*.3,.9),(-.2+t*.46,-.1,1.05),(-.08+t*.34,.12,1.08)],[.6,1,.7]),8,.055);moustache(c,.2,.05,-.02);sourcils(c,.024,.016);lunettes(OR(),VL(),.09)
        box(.33,surf(.33,-.3,.05),-.36,.13,.02,.09,T('poch','#c8a23a',.6),.01,(0,-8,0))
    if quoi=='solange':   # la gouvernante : chignon gris, gilet lilas, col blanc, petites lunettes
        g=T('gilet','#8a6a9a',.9,bump=.5,bs=30);buste('p',g,.97,True);c=chev('#b8b4b0');calotte(c,.63,.02,1.07,-15);meches(c,lambda t:([((t-.5)*.1,-.2,.98),((t-.5)*.66,-.2+abs(t-.5)*.3,.86),((t-.5)*.72,.0,.68)],[.8,1.1,.7]),8,.06);chignon(c,0,.2,1.12,.16);sourcils(c)
        b=BL()
        for s in(-1,1):drap([(.03,min(s*.02,s*.17),max(s*.02,s*.17)),(-.06,min(s*.02,s*.26),max(s*.02,s*.26)),(-.13,min(s*.05,s*.19),max(s*.05,s*.19))],b,.03,.02)
        drap([(-.12,-.06,.06),(-.4,-.1,.1),(-.9,-.12,.12)],b,.02,.02);boutons(PERLE(),[-.26,-.4,-.54],0,.018);lunettes(mat('arg','#b8bec6',.2,1),VL(),.07);perles(PERLE(),-.16,.17,.02,19,.14)
go();rend(ICI+'/p_'+quoi+'.png',W,round(W*1.2),SPP,expo=.2)
