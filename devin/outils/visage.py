"""Le visage de fumée : un vieil homme calculé avec Blender à partir du corps de MakeHuman (CC0), sous plusieurs expressions.
   python visage.py <dossier data du paquet Python « anny »> <sortie>      ECH=24  L=480
   Rend des images en niveaux de gris ; la page les tord et les noie dans la fumée (boule.js) :
   neutre, doute, joie, surprise = la lumière sur la peau ; ferme = la même, paupières closes ; seuil = à quel point il faut fermer la paupière pour cacher chaque point de l'œil."""
import sys,os,gzip
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy,json
import numpy as np
from mathutils import Vector,Matrix
from kit import*
D,OUT=[os.path.abspath(a) for a in sys.argv[1:3]];QUOI=sys.argv[3:];ECH=int(os.environ.get('ECH',24));L=int(os.environ.get('L',480));HT=L*5//4;os.makedirs(OUT,exist_ok=True)
M=D+'/mpfb2/targets/';U=D+'/faceunits01/targets/faceunits/'
V=[];G={};g=None
for l in open(D+'/mpfb2/3dobjs/base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f '):G.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V)
def cible(f,p=1.):
    """une déformation : numéro de point, dx dy dz"""
    d=np.zeros_like(V);o=gzip.open(f,'rt') if f.endswith('.gz') else open(f)
    for l in o:
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]+=[float(x) for x in a[1:4]]
    return d*p
m=lambda n,p=1.:cible(M+n+'.target.gz',p)
u=lambda n,p=1.:sum(cible(U+n+s+'.target',p) for s in(('Left','Right') if os.path.exists(U+n+'Left.target') else('',)))
B=V+m('macrodetails/caucasian-male-old')+m('macrodetails/universal-male-old-averagemuscle-minweight',.9)+m('head/head-age-incr',.9)+m('head/head-scale-vert-incr',.35)+m('head/head-fat-decr',.8)
B=B+m('nose/nose-hump-incr',.75)+m('nose/nose-point-down',.55)+m('nose/nose-scale-vert-incr',.35)+m('nose/nose-scale-depth-incr',.35)+m('nose/nose-point-width-decr',.2)+m('eyebrows/eyebrows-trans-forward',.8)
for c in'lr':B=B+m(f'cheek/{c}-cheek-bones-incr',.8)+m(f'cheek/{c}-cheek-volume-decr',.6)+m(f'eyes/{c}-eye-bag-incr',.7)+m(f'eyes/{c}-eye-scale-incr',1.)+m(f'eyes/{c}-eye-height1-incr',.5)+m(f'eyes/{c}-eye-height2-incr',.7)+m(f'eyes/{c}-eye-height3-incr',.5)+m(f'eyes/{c}-eye-push1-in',.3)
EXP={'neutre':0,'doute':u('browDown',1.)+u('mouthFrown',.45)+u('mouthPress',.7)+u('mouthLeft',.35)+u('noseSneer',.25)+cible(U+'browOuterUpLeft.target',1.3),'joie':u('mouthSmile',.95)+u('cheekSquint',.55)+u('mouthDimple',.4)+u('browOuterUp',.35)+u('mouthUpperUp',.12),
     'surprise':u('browInnerUp',.9)+u('browOuterUp',1.)+u('jawOpen',.42)+u('mouthFunnel',.35)}
blink=u('eyeBlink');wide=u('eyeWide')
tete=B[sorted({i for f in G['body'] for i in f})];haut=tete[:,1].max();yeux=[B[sorted({i for f in G[f'helper-{c}-eye'] for i in f})] for c in'lr'];cy=(yeux[0].mean(0)+yeux[1].mean(0))/2
print('sommet',haut,'yeux',yeux[0].mean(0),yeux[1].mean(0),flush=True)
K=.1;P=lambda W:np.stack([W[:,0],-W[:,2],W[:,1]],1)*K  # dm → m, z en haut, le visage regarde vers -y
def maille(nom,W,gr,mt,sub):
    F=[f for q in gr for f in G[q]];ids=sorted({i for f in F for i in f if W[i,1]>haut-4.4});ok=set(ids);F=[f for f in F if all(i in ok for i in f)];n={a:i for i,a in enumerate(ids)}
    o=objet(nom,P(W[ids]).tolist(),[[n[i] for i in f] for f in F]);o.data.materials.append(mt)
    for p in o.data.polygons:p.use_smooth=True
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
def peau():
    def f(N,Li,b,co):
        a=N.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=38;a.inputs['Detail'].default_value=9;a.inputs['Roughness'].default_value=.62;Li.new(co.outputs['Object'],a.inputs['Vector'])
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(16,16,60);Li.new(co.outputs['Object'],mp.inputs[0]);w=N.new('ShaderNodeTexNoise');w.inputs['Scale'].default_value=1.6;w.inputs['Detail'].default_value=5;w.inputs['Distortion'].default_value=2.2;Li.new(mp.outputs[0],w.inputs['Vector'])
        x=N.new('ShaderNodeMath');x.operation='MULTIPLY_ADD';x.inputs[1].default_value=.55;Li.new(w.outputs[0],x.inputs[0]);Li.new(a.outputs[0],x.inputs[2]);q=N.new('ShaderNodeBump');q.inputs['Strength'].default_value=.55;q.inputs['Distance'].default_value=.0026;Li.new(x.outputs[0],q.inputs['Height']);Li.new(q.outputs[0],b.inputs['Normal'])
    return mat('peau','#c9c9c9',.5,tex=f)
W0=.215;CZ=(cy[1]-.30)*K
def scene(W,yeux=True,masque=False):
    vide();ciel('#000000',0);noir=mat('noir','#000000',1)
    if masque:
        e=bpy.data.materials.new('e');e.use_nodes=True;b=e.node_tree.nodes['Principled BSDF'].inputs;b['Base Color'].default_value=(0,0,0,1);b['Emission Color'].default_value=(1,1,1,1);b['Emission Strength'].default_value=1
        maille('tete',W,['body'],noir,2);maille('yeux',W,['helper-l-eye','helper-r-eye'],e,2)
    else:
        maille('tete',W,['body'],peau(),3);maille('yeux',W,['helper-l-eye','helper-r-eye'],noir,1)
        z=cy[1]*K;f=(0,-.07,z-.02);lampe(-.30,-.34,z+.22,.62,'#ffffff',.05,'AREA',.07,f);lampe(.40,-.02,z+.05,.42,'#ffffff',.05,'AREA',.07,f);lampe(-.42,.05,z-.02,.20,'#ffffff',.05,'AREA',.07,f);lampe(.02,-.30,z-.42,.17,'#ffffff',.05,'AREA',.12,f)
    c=camera((0,-3,CZ),(0,0,CZ),ortho=W0*HT/L);return c
def rendu(f,spp,brut=False):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=spp;c.use_denoising=not brut;c.max_bounces=3;s.render.resolution_x=L;s.render.resolution_y=HT;s.view_settings.view_transform='Raw' if brut else'Standard';s.view_settings.look='None';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='BW';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.filepath=f'{OUT}/{f}.png';bpy.ops.render.render(write_still=True);print('fait',f,flush=True)
def voulu(n):return not QUOI or n in QUOI
for n,d in EXP.items():
    if voulu(n):scene(B+d);rendu(n,ECH)
if voulu('ferme'):scene(B+blink);rendu('ferme',ECH)
if voulu('seuil'):
    for i,(a,b) in enumerate([(1,0),(0,0),(0,.2),(0,.4),(0,.6),(0,.8),(0,.93)]):scene(B+wide*a*.9+blink*b,masque=True);rendu(f's{i}',12,True)
json.dump({'yeux':[[float((e.mean(0)[0]*K)/W0+.5),float(.5-(e.mean(0)[1]*K-CZ)/(W0*HT/L))] for e in yeux],'rayon':float((yeux[0][:,0].max()-yeux[0][:,0].min())/2*K/W0)},open(OUT+'/yeux.json','w'));print(open(OUT+'/yeux.json').read())

if voulu('atlas'):
    from PIL import Image,ImageFilter
    TX,TY=384,480;A=Image.new('L',(TX*4,TY*2));g=lambda n:np.asarray(Image.open(f'{OUT}/{n}.png').convert('L')).astype(float)/255
    lum=lambda n:np.clip((g(n)-.03)/.62,0,1)**1.35
    seuil=sum(g(f's{i}') for i in range(7))/7
    for i,a in enumerate([lum('neutre'),lum('doute'),lum('joie'),lum('surprise'),lum('ferme'),seuil]):
        A.paste(Image.fromarray((a*255).astype('uint8')).resize((TX,TY),Image.LANCZOS),(i%4*TX,i//4*TY))
    A.save(OUT+'/visage.webp',quality=88,method=6);print('visage.webp',os.path.getsize(OUT+'/visage.webp')//1024,'Ko')
